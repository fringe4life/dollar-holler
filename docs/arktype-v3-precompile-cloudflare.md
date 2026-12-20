# ArkType 3 on Cloudflare Workers: precompile, size, and the old `new Function` failure

> **Note:** the measurement harness (`scripts/schema-size/`, `bench:schemas`, `probe:arktype-workerd`) was not committed to this repo; the numbers below are a record, not re-runnable here.

Measured 2026-12-03 on arktype 3.0.1 / @ark/aot 3.0.1, workerd 2026-10-26, Vite 8.4.1, valibot 1.5.0. Comparisons live in `scripts/schema-size/` and are re-runnable with `bun run bench:schemas` and `bun run probe:arktype-workerd`.

## Answers

**Does uncompiled ArkType still throw `Code generation from strings disallowed` on Workers?** No, not in this configuration — and it does not need `configure({ jitless: true })` to survive. On compatibility date `2026-11-02`, workerd allows `new Function`/`eval` during startup and blocks them per request. ArkType probes codegen once at module evaluation (`envHasCsp()` -> `new Function("return false")()`) and wraps every later attempt in `tryJit`, which catches `EvalError`, sets `refusesJit = true` and falls back to the interpreter. A request-time Type creation or the first validation of a module-scope Type costs one swallowed `EvalError`, then runs interpreted.

The practical cost is therefore not a crash but the parser: **440 KB min / 127 KB gzip** for a one-schema bundle, versus 1.03 KB gzip precompiled.

**Has anyone actually compiled ArkType and deployed it to Cloudflare?** Publicly, only ArkType's own documentation claims it: its setup page lists a Cloudflare row (`@cloudflare/vite-plugin` + `precompile.vite()`, or esbuild from Wrangler's `build.command`) and says it was checked against Cloudflare's Vite plugin 1.65 / Wrangler 4.153. We found no independent issue, PR, blog post or discussion reporting a successful v3 AOT deployment.

Locally we did prove the runtime half of that claim: AOT output runs under `workerd` itself, not just in a browser bundle — see the matrix below. A real `alchemy deploy` was not run.

## workerd probe

Both Workers are built with Vite, then served by the `workerd` binary that Alchemy already installs. `2026-11-02` is this project's compatibility date; `2024-09-23` predates `allow_eval_during_startup`.

| Compatibility date | Worker | `new Function` at startup | `new Function` per request | Validation |
| --- | --- | --- | --- | --- |
| 2026-11-02 | dynamic | ok | `EvalError` | ok, module-scope and request-scope |
| 2026-11-02 | AOT | ok | `EvalError` | ok, 16 schemas at startup and per request |
| 2024-09-23 | dynamic | `EvalError` | `EvalError` | ok, module-scope and request-scope |
| 2024-09-23 | AOT | `EvalError` | `EvalError` | ok, 16 schemas at startup and per request |

Two things follow.

1. A precompiled validator never needs codegen. It validates fine on a date that blocks `new Function` entirely.
2. Dynamic ArkType is also not a crash, even there: `tryJit` swallows the `EvalError`. The old workaround in this repo (`jitless: true`, commit `2f642c7`, "workerd blocks `new Function` (ArkType JIT)") was necessary for the ArkType version in use then; with 3.0.1 it is a performance choice, not a correctness one. Commit `3d330fb` later moved validation to Valibot.

Dynamic mode still starts more slowly and ships the whole parser, so it is not a viable Worker deployment on its own.

## What AOT needs, and what broke here

Rules that matter for this repo, taken from the precompile docs and confirmed by building the real schemas:

| Rule | What happened |
| --- | --- |
| Definitions live in `.ts` / `.js` modules | Fine: every schema is already in a module, none in a `.svelte` file. |
| Definitions must be statically analysable | Fine for the wire schemas; they are literal. Values read at runtime need a `// @ark-runtime` island or `runtime: "arktype"`. |
| `.optional()` is a key definition, not a `Type` | `const zip = type(/.../).optional()` fails. Write it at the key, or union with `"undefined"` for a reusable type. |
| A narrowed `Type` cannot be composed into another definition | `const lineItems = item.array().narrow(...)`, then `type({ lineItems })` fails with "a value holding a function". Move the narrow to the root of the outer definition. |
| Non-primitive defaults need a factory | `.default([])` throws a ParseError; use `.default(() => [])`. |
| v3 narrow API takes an object | `ctx.reject({ message: "..." })`, not `ctx.reject("...")`. |
| `@ark/aot` peers on one exact arktype version | Install/bump `arktype` and `@ark/aot` together. |
| Plugin order | After the framework plugin: `plugins: [sveltekit(), precompile.vite()]`. |
| `prune` only exists for Vite/Rollup/Rolldown/esbuild/webpack/Rspack/Rsbuild | `Bun.build` keeps every validator whole. Measuring with Bun.build inflated the wire corpus from 29 KB to 55 KB minified; Vite is the only fair bundler here. |

Two integration unknowns for this repo:

- **Alchemy builds the Worker, not `@cloudflare/vite-plugin`.** Alchemy's `Framework.build` runs the SvelteKit Vite build, so `precompile.vite()` should see the modules, and the adapter only copies the already-precompiled JS. That is reasoning, not a verified build: no arktype schema exists in `src/` to compile yet.
- **`drizzle-orm/arktype` cannot be precompiled, and no flag changes that.** In `drizzle-orm@1.0.0-rc.6`, `arktype/schema.js` does `for (const [key, selected] of Object.entries(columns)) { … columnSchemas[key] = … }` and then calls `type(columnSchemas)`. That is a value built and mutated from runtime column metadata — exactly what AOT refuses ("`shape` is written at …, so its value at the site is not known"). The package has no `"ark"` key, so it does not opt in.
  - Without configuration, the build fails: _"drizzle-orm imports arktype, which a standalone build resolves to arktype/runtime, where defining a Type throws … set "arktype" in place of "aot""_.
  - `dependencies: { "drizzle-orm": "arktype" }` does build (verified), but that mode ships the parser by design. AOT then saves only the wire-schema portion (~7 KB), while the derived schemas cost ~129 KB gzip on their own.
  - Drizzle has no AOT/codegen feature or open PR for one. [drizzle-orm#4303](https://github.com/drizzle-team/drizzle-orm/issues/4303) floats "generate standard schema files" in `drizzle-kit generate`, but it is an open feature request, not shipped. A Drizzle config flag alone cannot fix this: the shape depends on runtime metadata, so it needs codegen (emitted validators), not a switch.
  - ArkType's own docs use `drizzle-arktype` as the canonical `"arktype"` runtime-island example, i.e. ArkType does not expect to precompile it either.

## Bundle size

Vite production build (Rolldown, minified ESM, AOT pruning on). Valibot entries import the app's real modules; ArkType entries are faithful ports of the same 16 wire schemas and export only `run`, so prunable members get dropped.

### What Cloudflare actually counts

Three different sizes get conflated, and they use different metrics:

| Where | Metric that counts | Source |
| --- | --- | --- |
| Worker upload limit | **Uncompressed** (minified) bytes, 64 MiB. "There is no compressed size limit." Wrangler prints `gzip:` only "for reference". | Workers limits, Worker size |
| Worker startup | 1 s of global-scope execution; Cloudflare names "generating or consuming a large schema at the top level" as a common cause of exceeding it | Workers limits, Worker startup time |
| Client chunks to a visitor | gzip, Brotli or zstd depending on plan and `Accept-Encoding`; JavaScript is a compressible type; responses under 48-50 bytes are not compressed | Content compression |

So zstd does **not** change the Worker limit at all: it is uncompressed size there, and this corpus is ~29 KB against a 64 MiB ceiling. It only matters for the client-reachable chunks, where Cloudflare's defaults are **zstd on Free, Brotli on Pro/Business, gzip on Enterprise** (subject to the visitor's `Accept-Encoding`). Cloudflare does not document which zstd level it uses, so both level 3 (zstd's default) and 19 (the small end) are measured.

### Fixed cost, one schema

| Variant | minified | gzip | brotli | zstd -3 | zstd -19 |
| --- | --: | --: | --: | --: | --: |
| valibot | 2.80 KB | 1.12 KB | 1.00 KB | 1.17 KB | 1.11 KB |
| arktype, dynamic | 440.08 KB | 127.47 KB | 106.35 KB | 133.21 KB | 109.55 KB |
| arktype, AOT default | 2.33 KB | 1.03 KB | 0.92 KB | 1.06 KB | 1.02 KB |
| arktype, AOT `"smallest"` | 2.12 KB | 0.99 KB | 0.88 KB | 1.01 KB | 0.97 KB |

### Client-reachable subset (zip, cursor id, theme)

| Variant | minified | gzip | brotli | zstd -3 | zstd -19 | zstd -19 vs valibot |
| --- | --: | --: | --: | --: | --: | --: |
| valibot | 4.66 KB | 1.64 KB | 1.46 KB | 1.69 KB | 1.60 KB | — |
| arktype, dynamic | 440.39 KB | 127.61 KB | 106.55 KB | 133.33 KB | 109.67 KB | +6755% |
| arktype, AOT default | 3.81 KB | 1.43 KB | 1.25 KB | 1.47 KB | 1.40 KB | -12.5% |
| arktype, AOT `"smallest"` | 3.13 KB | 1.28 KB | 1.12 KB | 1.32 KB | 1.26 KB | -21.3% |

### All wire schemas, Worker-side (16 definitions)

| Variant | minified | gzip | brotli | zstd -3 | zstd -19 | zstd -19 vs valibot |
| --- | --: | --: | --: | --: | --: | --: |
| valibot | 14.93 KB | 3.67 KB | 3.21 KB | 3.89 KB | 3.50 KB | — |
| arktype, dynamic | 442.83 KB | 128.30 KB | 107.19 KB | 134.12 KB | 110.33 KB | +3052% |
| arktype, AOT default | 28.98 KB | 7.80 KB | 6.93 KB | 8.46 KB | 7.36 KB | +110.3% |
| arktype, AOT `"smallest"` | 25.47 KB | 8.42 KB | 7.54 KB | 9.05 KB | 7.97 KB | +127.7% |

Reading these:

- **zstd does not change the ranking.** AOT beats Valibot on the client subset and loses on the Worker corpus under gzip, Brotli and both zstd levels identically, within a tenth of a percentage point. There is no compression-specific edge case in these numbers.
- **The zstd level matters more than the algorithm at these sizes.** zstd -3 is _worse_ than gzip on every variant (8.46 KB vs 7.80 KB on the wire corpus), because zstd's entropy tables cost more than its better matching saves on a 15-30 KB file. zstd -19 lands within 5% of Brotli 11 and beats gzip by ~6%. Cloudflare does not document the level it uses, so zstd's real number is somewhere between those two.
- AOT removes almost all of ArkType's fixed cost; one schema is marginally smaller than Valibot.
- On the client-reachable subset, AOT is 12-21% smaller than Valibot under zstd -19 (1.26-1.40 KB vs 1.60 KB), the same gap as under gzip and Brotli. Valibot's `safeParse`/`pipe`/error machinery does not shrink below its per-schema cost.
- On this Worker corpus, AOT is **2.1-2.3x Valibot** compressed (7.36 KB vs 3.50 KB at zstd -19) and 1.7-1.9x uncompressed. That is ~4 KB extra either way, against a 64 MiB limit.
- **The preset winner depends on the corpus and the metric.** On this small, simple wire corpus, `"smallest"` is 12% smaller minified (25.47 KB vs 28.98 KB) but 8% larger compressed (7.97 KB vs 7.36 KB at zstd -19): its shared checkers are repetitive, so they compress worse than per-Type compiled code. On the larger server corpus below, `"smallest"` wins on both (14.35 KB vs 26.00 KB minified, 4.40 KB vs 4.99 KB gzip). Small corpora favour default `optimize`; larger ones repay the shared-checker runtime, as ArkType's own size table claims.
- Dynamic ArkType is 30x Valibot compressed. It is the option to rule out.

These numbers are for comparable schemas, not a performance benchmark. ArkType's own published comparison claims 5.4 KB vs 5.5 KB Valibot at 50 Types with `"smallest"`; our corpus is smaller, older and narrow-heavy, so the preset's shared runtime does not pay off.

### Server schemas: Drizzle-derived vs hand-written

The four `.server.ts` modules derive insert/select/update schemas from Drizzle tables. That is the part that decides whether an ArkType migration is viable, so the harness now measures three routes over the same 16 schemas: keep the Valibot derivation, keep it with ArkType, or hand-write static ArkType definitions (`scripts/schema-size/server/`).

| Variant | minified | gzip | brotli | zstd -3 | zstd -19 |
| --- | --: | --: | --: | --: | --: |
| drizzle tables only · baseline | 43.25 KB | 11.46 KB | 10.17 KB | 12.20 KB | 10.75 KB |
| valibot · drizzle-derived | 66.91 KB | 15.56 KB | 13.77 KB | 16.66 KB | 14.50 KB |
| arktype · drizzle-derived · dynamic | 492.75 KB | 140.88 KB | 117.69 KB | 147.40 KB | 121.20 KB |
| arktype · hand-written · AOT default | 26.00 KB | 4.99 KB | 4.43 KB | 5.63 KB | 4.70 KB |
| arktype · hand-written · AOT smallest | 14.35 KB | 4.40 KB | 3.92 KB | 4.63 KB | 4.20 KB |

The baseline is the shared floor: table definitions, Drizzle core, and the `createId` import chain. At measurement time that chain pulled Valibot via `parse(cursorSchema, uuidv7())`. `createId` now calls `ulid` and does not import Valibot, so this baseline has to be re-measured. Subtracting it gives the marginal schema cost:

| Route | marginal minified | marginal gzip | marginal zstd -19 |
| --- | --: | --: | --: |
| valibot · drizzle-derived | +23.66 KB | +4.10 KB | +3.75 KB |
| arktype · drizzle-derived | +449.50 KB | +129.42 KB | +110.45 KB |
| arktype · hand-written, default | 26.00 KB | 4.99 KB | 4.70 KB |
| arktype · hand-written, `"smallest"` | 14.35 KB | 4.40 KB | 4.20 KB |

- **Keeping the derivation costs ~129 KB gzip, i.e. ~31x the Valibot schema payload**, and there is no configuration that avoids it (see the `drizzle-orm/arktype` note above). AOT would still compile the wire schemas around it, saving ~7 KB of a ~136 KB bill.
- **Hand-writing is not size-neutral once the wire schemas are included.** On the server group alone the marginal cost is comparable (4.40-4.99 KB gzip vs 4.10 KB), but the wire schemas cost ArkType 7.80 KB gzip against Valibot's 3.67 KB, so the combined payload grows 17-24%. See the total table below.
- The hand-written file is ~200 lines and duplicates each shape for insert/select/update, because a standalone build cannot call `.omit()` or `.and()` outside a definition. That duplication, not syntax, is what makes the change "large"; keeping the schemas on Drizzle would keep it small but forfeits the point of AOT.
- On this larger corpus `"smallest"` wins on every metric, unlike the small wire corpus. If you migrate, choose the preset per bundle, not globally.

**The 43.25 KB baseline is not a schema cost.** It is the Drizzle table definitions plus core, plus the `createId` import chain as of this measurement, which pulled Valibot through `parse(cursorSchema, uuidv7())`. `createId` now uses `ulid` and does not import Valibot. Any Worker that queries through Drizzle still pays for the tables and core. The `create*Schema` adapter itself is the +23.66 KB line; the derivation loop is not repeated per request, only once per isolate.

### Total shipped schema payload

| Variant | minified | gzip | brotli | zstd -19 |
| --- | --: | --: | --: | --: |
| valibot · wire + Drizzle-derived server | 74.32 KB | 17.11 KB | 15.09 KB | 15.88 KB |
| arktype · AOT default · wire + server | 91.21 KB | 21.14 KB | 18.60 KB | 19.55 KB |
| arktype · AOT `"smallest"` · wire + server | 75.67 KB | 20.57 KB | 18.28 KB | 19.17 KB |
| arktype · AOT `"smallest"` · `errors: "first"` | 84.30 KB | 20.09 KB | 17.79 KB | 18.68 KB |

`errors: "first"` is the only remaining documented lever that keeps messages, and it buys ~0.5 KB gzip while returning a single issue per validation. For remote functions that surface field errors, that is a UX regression for 3% of a 17 KB payload, so it is not worth taking.

### Derivation cost at startup

`bun run probe:arktype-workerd` now reports how long the 16 `create*Schema` calls take at module evaluation in workerd. Building the full set 8,000 times (500 repetitions) stays under `performance.now()`'s resolution, so **one isolate's derivation is sub-millisecond** — the workers' 1 s startup budget is not at risk from this. The cost of the `create*` pattern is bundle bytes and coupling to Drizzle's metadata, not cold-start CPU.

That is not true of dynamic ArkType: at compatibility date `2026-11-02` startup codegen is allowed, so an uncompiled program parses and JIT-compiles its schema graph during global-scope execution — the case Cloudflare's startup-time docs call out. AOT removes it.

### Was the Drizzle derivation a known issue?

Not as a bug. Drizzle's Valibot docs use `create*Schema` at module scope without any edge-runtime caveat, and its serverless performance page discusses connections and prepared statements only. There is no Drizzle issue or published benchmark about module-scope derivation; [drizzle-orm#4303](https://github.com/drizzle-team/drizzle-orm/issues/4303) is motivated by keeping Drizzle out of _client_ bundles, which is a different boundary. Community reports (Reddit, Nuxt) hand-write validators for the same client-bundle reason. The only shipped codegen path found is third-party ([DRZL](https://github.com/use-drzl/drzl)), which emits standalone Zod/Valibot/ArkType files instead of deriving at runtime — i.e. the shape a fix would take.

So the pattern is fine per request and cheap at startup; it is the deployed bytes and the Drizzle coupling that people object to.

### Other levers in ArkType's migration guide

The guide's Valibot column maps the idioms this repo uses:

| Valibot | ArkType |
| --- | --- |
| `v.safeParse(schema, x)` | `const out = Type(x)`; `out instanceof type.errors` |
| `v.pipe(a, b)` | `.pipe()` / `.to()` |
| `v.brand("CursorId")` | `.brand("CursorId")` |
| `v.picklist([...])` | `type.enumerated(...)` |
| `v.forward(v.partialCheck(...), [...])` | `.narrow((d, ctx) => cond \|\| ctx.reject({ message, relativePath }))` |
| `v.isoDate()` | `"string.date.iso.date"` (tighter than the `"string.date.iso"` this corpus uses) |
| `v.optional(v.pipe(...), default)` | `Type.default(default)` at a key, or `"key?": "T"` |
| `v.transform()` | `.pipe()` |

Precompile options that shrink further, beyond `preset: "smallest"`:

- `errors: "first"` — early exit; measured at +0.5 KB gzip, and it returns one issue, so it breaks multi-field form errors.
- `errors: "none"` — one root issue with `is invalid`, no per-check messages. Cheapest, but unusable for form copy.
- `optimizeErrors: "size"` — shorter generated messages, same issue shape.
- `members` — already pruned by default; set explicitly to drop `assert`, `meta`, `~standard`, `methods`, `withContext` when nothing reads them.
- `prune` — already on for Vite production builds; off for Bun.build.
- `strategies` / `schemas` — choose speed vs size per module, so hot validation can stay compiled while cold schemas go `"smallest"`.
- `jsonInput`, `mutatesInput`, `bakedLimit`, `lazy: false` — narrower gains, each with a behaviour trade.

None of them closes the 17-24% gap to Valibot on this schema set; they only move the ArkType line.

## Guarding the compiled output

BundleWatch's current globs only cover `.svelte-kit/output/client/_app/immutable/**`, so they would never see a Worker-side schema bundle. If the app migrates, watch ArkType AOT directly:

`bun run bench:schemas --check` fails when an AOT variant

- does not look precompiled (no `arktype` import, no `createType`), or
- exceeds its gzip budget (`tiny` 2.5 KB, `client` 3.5 KB, `wire` 12 KB, `server` 7 KB), or
- exceeds its uncompressed budget (`tiny` 3 KB, `client` 5 KB, `wire` 32 KB, `server` 34 KB) — the metric Cloudflare actually enforces, or
- is not at least half the gzip size of the equivalent dynamic bundle.

The third check is the important one: a definition that starts failing AOT silently falls back to shipping the parser, and the bundle jumps from ~8 KB to ~128 KB gzip. The budget constants sit in `scripts/schema-size/measure.ts`; raise them deliberately when schemas are added. Wire it as a step beside `ci:bundlewatch` (after `bun run build`) rather than as a BundleWatch file glob, and let BundleWatch keep owning the client chunks.

## Recommendation

Do not migrate for bundle size. Valibot costs 3.50 KB zstd -19 / 3.67 KB gzip for the wire schemas, and AOT ArkType costs 7.36 KB / 7.80 KB; on the client-reachable subset ArkType saves ~0.2-0.34 KB. The Worker limit is uncompressed 64 MiB, so none of it is near a Cloudflare constraint.

The one real size cliff is keeping the Drizzle derivation: ~129 KB gzip marginal instead of ~4 KB. So:

- **If you want ArkType, hand-write the four `.server.ts` files.** It removes the last AOT blocker and trades ~200 lines of duplicated insert/select/update shapes for a payload that is 17-24% larger than Valibot's, not smaller. Take it for the type inference and syntax, not for bytes.
- **If you want the change to stay small by keeping the derivation, do not migrate.** The parser ships (~129 KB gzip marginal), AOT saves only the ~7 KB wire portion, and the migration buys nothing measurable.
- **Do not plan around a Drizzle flag.** The adapter's shape depends on runtime column metadata, so it needs emitted validators (codegen), not a switch. No such feature or PR exists; ArkType's own docs list Drizzle as a runtime-island case.

If the comparison is not pursued, remove `arktype` and `@ark/aot` from `devDependencies` and drop both names from `minimumReleaseAgeExcludes` in `bunfig.toml`.
