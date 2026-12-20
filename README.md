# Dolla Holla

<div align="center">

[![SvelteKit](https://img.shields.io/badge/SvelteKit-3.4.1-orange?logo=svelte&logoColor=white)](https://kit.svelte.dev/) [![Svelte](https://img.shields.io/badge/Svelte-5.59.2-red?logo=svelte&logoColor=white)](https://svelte.dev/) [![TypeScript](https://img.shields.io/badge/TypeScript-6.0.2-blue?logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![Drizzle ORM](https://img.shields.io/badge/Drizzle%20ORM-1.0.0--rc.6-green?logo=sqlite&logoColor=white)](https://orm.drizzle.team/) [![Better Auth](https://img.shields.io/badge/Better%20Auth-1.7.29-purple?logo=auth0&logoColor=white)](https://www.better-auth.com/) [![Cloudflare](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/workers/) [![D1](https://img.shields.io/badge/D1-SQLite-F38020?logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/d1/) [![Panda CSS](https://img.shields.io/badge/Panda%20CSS-2.6.0-16A34A?logo=css3&logoColor=white)](https://panda-css.com/) [![Sentry](https://img.shields.io/badge/Sentry-11.20.0-362D59?logo=sentry&logoColor=white)](https://sentry.io/)

</div>

A modern invoice management application built with SvelteKit 3 and Svelte 5, featuring Better Auth authentication, Drizzle ORM on Cloudflare D1 (SQLite), Sentry error monitoring, light/dark/system color mode, and ULID for resilient cursor-friendly IDs.

## Prerequisites

- [Bun](https://bun.sh/) (required)
- [Cloudflare](https://developers.cloudflare.com/) account (Workers + D1) for deploy; local D1 uses Alchemy’s local provider (`.alchemy/local/d1`) without a remote database. Worker name is `dollar-holler`. Alchemy manages exactly one D1, Cloudflare name `dolla-holla` (no adopt, no second D1 named `dollar-holler` / `dollar-hollar`). Custom domain is `dolla-holla.org` (`workersDev` off).

## CI

GitHub Actions proof gates (lint, typecheck, test, dependency audit, production build + BundleWatch / Panda fingerprint) run with `VARLOCK_ENV=test` — no Bitwarden or Cloudflare secrets in Actions. Deploy stays local (`bun run deploy`). Jobs use `ubuntu-24.04-firewall` with Phase 1 egress `mode: log` (see [`.github/workflows/README.md`](./.github/workflows/README.md)). See [docs/ci.md](./docs/ci.md).

## Getting Started

1. **Clone and install dependencies:**

   ```bash
   git clone <repository-url>
   cd dollar-holler
   bun install
   ```

2. **Set up environment variables ([Varlock](https://varlock.dev/)):** The committed [`.env.schema`](./.env.schema) is the source of truth for variable names, validation, and (optional) [Bitwarden Secrets Manager](https://bitwarden.com/products/secrets-manager/) lookups.
   - **Bun:** [`bunfig.toml`](./bunfig.toml) sets `env = false` and `preload = ["varlock/auto-load"]` so Bun does not load `.env` on its own before Varlock (see [Varlock + Bun](https://varlock.dev/integrations/bun/)). Isolated `linker`, 3-day `minimumReleaseAge`; `minimumReleaseAgeExcludes` currently lists `ogygia` / `@ogygia/*` and `vite` until those pins are ≥3 days old (drop `vite` after 2026-12-04+).
   - **Vite / SvelteKit / Cloudflare:** No `@varlock/vite-integration`. Bun preloads `varlock/auto-load`; deploy is `varlock run -- bun ./scripts/alchemy-deploy.ts` (Worker secrets from Varlock; Cloudflare auth from `alchemy profile`). Alchemy binds schema values on the Worker. There is no `__VARLOCK_ENV` blob ([non-Wrangler deploys](https://varlock.dev/integrations/cloudflare/), [varlock#735](https://github.com/dmno-dev/varlock/issues/735)).
   - **Bitwarden:** Install the app deps (already in `package.json`), then in Bitwarden Secrets Manager create a **machine account**, copy its **access token** once, and grant it read access to the secrets you need. Put the token in a **gitignored** file such as `.env.local` as `BITWARDEN_ACCESS_TOKEN=...`. In `.env.schema`, replace the placeholder UUIDs in `bitwarden("...")` with your real secret IDs ([Bitwarden plugin](https://varlock.dev/plugins/bitwarden/)).
   - **Without Bitwarden (e.g. quick local setup):** Set `BETTER_AUTH_SECRET`, `PUBLIC_BASE_URL`, `ORIGIN` (Kit CSRF; same URL as the public site), `OGYGIA_SECRET` (≥16 bytes, stable across deploys for PPR holes), and `SENTRY_AUTH_TOKEN` (Sentry auth token used by the Vite plugin for releases when `mode !== "development"`) in `.env` or `.env.local` with literal values instead of `bitwarden(...)` where applicable. Host and CI variables still override resolved values when set. Do not commit Cloudflare tokens or the Alchemy D1 UUID.
   - **Remote D1 credentials (Varlock / Bitwarden):** `forEnv` cannot mean “remote CLI” (`bun run dev` is still `VARLOCK_ENV=development`). Remote scripts set `CLOUDFLARE_D1_HTTP=true` so the three Cloudflare keys resolve from Bitwarden (`@required=eq($CLOUDFLARE_D1_HTTP, true)`). Local alchemy and `alchemy:deploy` leave the flag false (and the deploy wrapper unsets those keys) so Alchemy uses `alchemy profile` instead of the D1-edit token. Never leftover UUID `08d44dec-3fb0-4ddc-bd6e-9d0b8aa8a185`. Update the vault, not chat:
     1. **`CLOUDFLARE_ACCOUNT_ID`** — already `if(eq($CLOUDFLARE_D1_HTTP, true), bitwarden("5b4a4abc-5174-4f51-b6ac-b482005cc07a"), undefined)`. Leave that `if`; grant the machine account **Can read** if remote CLI resolution is empty.
     2. **`CLOUDFLARE_D1_DATABASE_ID`** — keep `if(eq($CLOUDFLARE_D1_HTTP, true), bitwarden("f31e55fa-53d9-4232-a66f-b4a6002e5581"), undefined)`. In Secrets Manager, edit **that item’s value** to the Alchemy D1 named `dolla-holla` (Cloudflare dashboard → D1 → `dolla-holla` → database ID, or after `bun run alchemy:deploy`). Do not use `08d44dec-3fb0-4ddc-bd6e-9d0b8aa8a185`. Do not commit the new UUID.
     3. **`CLOUDFLARE_API_TOKEN`** — create a Secrets Manager secret (token with D1 edit). Copy the **item UUID** (not the token) into the **true** branch of the existing `if(eq($CLOUDFLARE_D1_HTTP, true), bitwarden("<item-uuid>"), undefined)` line. Do not replace the line with a bare `CLOUDFLARE_API_TOKEN=bitwarden("...")` — that injects the D1-edit token on every `varlock run`, including deploy. Keep the false branch `undefined`. Then `bun run env:typegen` if types change. Grant the machine account **Can read**. `.env.test` keeps a dummy for CI.
   - **Types:** After changing `.env.schema`, run `bun run env:typegen` to refresh [`src/env-varlock.d.ts`](./src/env-varlock.d.ts).

   Drizzle Kit reads `ENV` from `varlock/env` ([`drizzle.config.ts`](./drizzle.config.ts)). Auth reads Effect `Config` from process env ([`src/lib/auth.server.ts`](./src/lib/auth.server.ts)). Runtime D1 uses Alchemy/Kit `platform.env.DB` ([`src/lib/server/db/index.ts`](./src/lib/server/db/index.ts)). Bare `vite dev` does not inject that binding.

3. **Set up the database:** Drizzle Kit generates SQL under `./src/lib/server/db/migrations`; [`scripts/flatten-d1-migrations.ts`](./scripts/flatten-d1-migrations.ts) copies those into numbered files under `./src/lib/server/db/d1`. `bun run db:migrate` reconciles `Cloudflare.D1.Database` locally (Alchemy `migrations:`, persist `.alchemy/local/d1`). Remote apply uses the D1 HTTP API and `CLOUDFLARE_D1_DATABASE_ID` from Varlock, and exits 1 if that id is leftover UUID `08d44dec-3fb0-4ddc-bd6e-9d0b8aa8a185`. Site deploy is Alchemy (`alchemy.run.ts`); one D1 named `dolla-holla` (no adopt). Do not `db:seed:remote` or `db:migrate:remote` that leftover UUID. Empty extra Cloudflare D1s are not in this graph.

   ```bash
   # Generate Drizzle migrations and flatten for Alchemy D1
   bun run db:generate

   # Apply to local D1 (Alchemy persist `.alchemy/local/d1`)
   bun run db:migrate

   # Apply to remote D1 (CLOUDFLARE_D1_DATABASE_ID from Varlock; refuses live UUID)
   bun run db:migrate:remote

   # Optional: drizzle-kit push/studio via D1 HTTP (needs CLOUDFLARE_* vars)
   bun run db:push
   bun run db:studio

   # Seed local D1 via Alchemy platform proxy (create users via Better Auth first)
   bun run db:seed

   # Seed remote Cloudflare D1 over HTTP (Alchemy dolla-holla via Varlock; refuses leftover UUID)
   bun run db:seed:remote
   ```

4. **Start the development server:** `bun run dev` is `panda:build` then `varlock run` → local D1 migrate → `bun x alchemy dev --stage local` ([`scripts/alchemy-dev.ts`](./scripts/alchemy-dev.ts)). Port **5173** (same as local `PUBLIC_BASE_URL` / `ORIGIN`). Alchemy’s emulator binds local D1 on `platform.env.DB`. Local uses Alchemy stage `local` so live `--stage dev` Database state is not opened as the simulator. If Cloudflare credentials are missing, the wrapper writes a local-only profile under `.alchemy/home`. If Alchemy still refuses to start, the script prints that exact command and exits. `bun run db:migrate` is also safe to run on its own if Better Auth tables are missing in `.alchemy/local/d1`.

   ```bash
   bun run db:migrate
   bun run dev
   ```

5. **Optional: Preview production build**
   ```bash
   bun run build && bun run preview
   ```

## Available Scripts

- `bun run dev` - `panda:build` then `bun x varlock run -- bun x alchemy dev --stage local` (local D1; port 5173)
- `bun run build` - Build for production (`svelte-kit sync`, `panda build`, then Vite)
- `bun run analyze` - Production build with `ANALYZE=true` (opens `stats.html` treemap)
- `bun run panda:build` - Sync and `panda build`
- `bun run preview` - Preview production build
- `bun run lint` - Run ESLint
- `bun run lint:fix` - Run ESLint with auto-fix
- `bun run format` - Format with Prettier
- `bun run format:check` - Check Prettier formatting
- `bun run stylelint` - Lint CSS under `src/**/*.css`
- `bun run check` - ESLint, Prettier check, Stylelint, `check:tokens`, `check:brand`, `check:css-pipeline`, then `svelte-check`
- `bun run check:tokens` - Keep `src/error.html` CSS tokens honest vs `theme/tokens.ts`
- `bun run check:brand` - Keep `src/error.html` brand copy honest vs `src/lib/brand.ts`
- `bun run check:css-pipeline` - Allowlist `src/**/*.css` (layout layers + fonts) so styles stay in Panda
- `bun run check:watch` - `svelte-kit sync` then `svelte-check --watch`
- `bun run typecheck` - `panda:build` then `svelte-check` (CI typecheck; generates gitignored `styled-system/`)
- `bun run tsc` - Type-check with native TypeScript 7 preview (`@typescript/native`)
- `bun run tsc6` - Type-check with TypeScript 6
- `bun run test` - Run Bun unit tests (`*.test.ts`); [`bunfig.toml`](./bunfig.toml) `[test].preload` mocks `$app/env` via [`scripts/app-env-preload.ts`](./scripts/app-env-preload.ts)
- `bun run fix` - `lint:fix`, `format`, and Stylelint with `--fix`
- `bun run env:typegen` - Regenerate types from `.env.schema` (Varlock)
- `bun run db:generate` - Generate Drizzle migrations and flatten into Alchemy D1 SQL
- `bun run db:migrate` - Apply D1 migrations locally via Alchemy (`migrations:` on `.alchemy/local/d1`)
- `bun run db:migrate:remote` - Apply D1 migrations remotely (`CLOUDFLARE_D1_HTTP=true`, D1 HTTP)
- `bun run db:seed` - Seed local Alchemy D1 (Varlock `run`)
- `bun run db:seed:remote` - Seed remote D1 (`CLOUDFLARE_D1_HTTP=true`, Varlock `run`)
- `bun run db:studio` - Open Drizzle Studio (`CLOUDFLARE_D1_HTTP=true`)
- `bun run db:push` - Push schema to remote D1 (`CLOUDFLARE_D1_HTTP=true`)
- `bun run bench:sql-list` - Time local D1 invoice and client list SQL (throwaway harness)
- `bun run oracle:sql-list` - Check those SQL shapes against the golden oracle
- `bun run oracle:sql-list:write` - Rewrite the sql-list oracle golden fixture
- `bun run fonts:subset-money` - Rebuild Space Mono 400/700 woff2s (money glyphs only) and `src/lib/fonts/money/money.css`
- `bun run deploy` - `varlock run -- bun ./scripts/alchemy-deploy.ts` (Worker `dollar-holler`, one D1 `dolla-holla`; Cloudflare auth is `alchemy profile`; refuses `prod` and adopt)
- `bun run deploy:project` - same Alchemy deploy
- `bun run alchemy:deploy` - same as `deploy` (`bun run` puts local `varlock` on PATH)
- `bun run alchemy:plan` - Local Alchemy plan with Varlock test env (never applies)
- `bun run audit:deps` - `bun audit --prod --audit-level=moderate` (lint-staged + CI)
- `bun run dedupe` - `bun dedupe` (lint-staged when `package.json` / `bun.lock` staged)
- `bun run dedupe:check` - `bun dedupe --check` (CI; fails if lockfile has removable duplicates)
- `bun run fallow:prepare` - Sync and `panda build` (run before Fallow if you invoke the CLI directly; other `fallow:*` scripts call this automatically)
- `bun run fallow` - Full Fallow analysis (after prepare)
- `bun run fallow:dead-code` - Dead code analysis (after prepare)
- `bun run fallow:boundaries` - List configured boundaries
- `bun run fallow:boundary-violations` - Dead-code with boundary violations
- `bun run fallow:audit` - Fallow `audit --gate new-only` (CI advisory on PRs)
- `bun run fallow:dupes` - Fallow duplicate detection
- `bun run prepare` (auto) - `svelte-kit sync` and Husky after install

## Tech Stack

- **Framework:** SvelteKit 3 (`3.4.1`) with Alchemy’s SvelteKit adapter and Svelte 5 runes (experimental `remoteFunctions`, async compiler; Kit `tracing.server` is off so `@opentelemetry/api` is not a Worker import in [`vite.config.ts`](./vite.config.ts)); [ogygia](https://ogygiajs.dev/) 0.16 islands on landing + auth (prerender/`csr = false`, deferred session holes; dashboard navbar stays Kit so toast context works); list query updates use shallow `goto(..., { shallow: true })` and `page.shallow?.url` via [`visibleListUrl`](./src/lib/features/pagination/utils/url.ts)
- **Observability:** Cloudflare Workers Logs, Traces, and Issues on the Alchemy `Website` Worker (`observability` in [`alchemy.run.ts`](./alchemy.run.ts)). Client [Sentry](https://sentry.io/) remains in [`src/hooks.client.ts`](./src/hooks.client.ts); Vite plugin from `@sentry/sveltekit/vite` in [`vite.config.ts`](./vite.config.ts) uploads **client** source maps when `SENTRY_AUTH_TOKEN` is set (host/build only — not a Worker binding).
- **Data layer:** SvelteKit remote functions (`query` / `command` / `form`) in [`src/lib/features/*/*.remote.ts`](./src/lib/features); pages `await` queries inside `<svelte:boundary>` (see [`docs/remote-functions-migration.md`](./docs/remote-functions-migration.md)). List/detail mutations use `.updates()` for optimistic cache (clients/invoices). Auth forms including logout in [`auth.remote.ts`](./src/lib/features/auth/auth.remote.ts). Better Auth HTTP remains at `/api/auth` (path dispatch in [`src/hooks.server.ts`](./src/hooks.server.ts) so Host twins are not 404’d by `svelteKitHandler` origin compare).
- **Database:** [Cloudflare D1](https://developers.cloudflare.com/d1/) (SQLite at the edge)
- **ORM:** Drizzle ORM 1.0 (rc.6) with `drizzle-orm/d1`; per-request client from Alchemy/Kit `platform.env.DB` ([`src/lib/server/db/index.ts`](./src/lib/server/db/index.ts)); Drizzle Kit `dialect: "sqlite"` + optional `d1-http`
- **Authentication:** Better Auth 1.7 (`1.7.29`) with email/password ([`src/lib/auth.server.ts`](./src/lib/auth.server.ts) isolate-cached Effect `Auth` service (`getAuth()` → `ManagedRuntime.runSync`) so `drizzleAdapter` does not construct at import, Drizzle adapter `provider: "sqlite"`, `advanced.database.joins`, `allowedHosts` for `localhost`, `127.0.0.1`, `*.workers.dev`, `*.pages.dev`, and `dolla-holla.org` (Alchemy/Vite bind `127.0.0.1` while `PUBLIC_BASE_URL` is `localhost`), `@better-auth/drizzle-adapter` relations-v2); login/signup/forgot/reset/change-password/logout via remote forms (logout `redirect`s to login); account rows keyed by `(provider_id, account_id)` (credentials: `provider_id` = `credential`, `account_id` = user id)
- **ID generation:** monotonic ULID via [`ulid`](https://github.com/ulid/javascript), wrapped in [`create-id.ts`](./src/lib/server/utils/create-id.ts) (cursor-friendly IDs, used by Drizzle defaults and Better Auth `generateId`)
- **Rich text:** Notes and terms accept Markdown. The invoice form paints a Prism 1.30 overlay on the editor ([`HighlightedTextarea.svelte`](./src/lib/components/patterns/form/HighlightedTextarea.svelte) loads the highlighter after `onMount`; [`highlight-markdown.ts`](./src/lib/components/patterns/form/highlight-markdown.ts) tokenizes markdown and emits escaped `span.token` only — not `Prism.highlight` / wrap-hook HTML). Persisted HTML is still sanitized server-side with [`@tanstack/markdown`](https://tanstack.com/markdown) (`renderHtml` from `@tanstack/markdown/html`, no jsdom) and [`xss`](https://github.com/leizongmin/js-xss) ([`markdown.server.ts`](./src/lib/utils/markdown.server.ts)) alongside the source in [`invoice_notes_html` / `invoice_terms_html`](./src/lib/server/db/schema.ts). Dummy seed notes/terms are TanStack-valid CommonMark; refresh HTML with local `bun run db:seed` only (do not `db:seed:remote`; D1 is `dolla-holla`, never adopt).
- **Deployment:** Cloudflare Workers via Alchemy (`alchemy.run.ts`). Compatibility date `2026-11-02` (`nodejs_compat` is default-on; the flag is not sent). No `wrangler.jsonc` and no `@sveltejs/adapter-cloudflare`
- **Package manager:** Bun
- **Validation:** Valibot for remote `form()` payloads and shared client/server schemas (Drizzle valibot for DB insert/select)
- **Bundler:** Vite 8.4.1 for dev and production builds (Rolldown); production minify keeps default Oxc mangling and does not drop `console` (Cloudflare Issues). Alchemy’s SvelteKit finishing pass re-bundles the Worker with Rolldown (wrangler-free)
- **Devtools:** [`@vitejs/devtools`](https://devtools.vite.dev/) + [`vite-devtools-svelte`](https://www.npmjs.com/package/vite-devtools-svelte) in [`vite.config.ts`](./vite.config.ts) (Svelte panels + Rolldown build analysis); Chrome workspace mapping via `vite-plugin-devtools-json` (separate from Vite DevTools); optional bundle treemap via `rollup-plugin-visualizer` (`stats.html`)
- **Toasts:** native `popover="manual"` tray with Panda CSS (Figma snackbar styles, top-center)
- **Styling:** [Panda CSS](https://panda-css.com/) 2.6 (`2.6.0`) with generated `styled-system` via `panda build`, plus `@pandacss/vite` (`pandacss({ transform: true })`) for CSS inject and static `css()` / `cva()` / pattern folds in `.ts` and `.svelte` (SFC transform from #3848; avoid keys that silent-bail folds — e.g. invalid `has:{svg}`, [panda#3853](https://github.com/chakra-ui/panda/issues/3853); do not style icons via parent `_icon` / `& svg` — glyphs own their parts and inherit `svg { fill: currentColor }` from [`theme/global-styles.ts`](./theme/global-styles.ts); hashed `cva` runtime tracked in [#109](https://github.com/fringe4life/dollar-holler/issues/109)). Icons are hand-authored filled SVG under [`src/lib/components/primitives/icons/`](./src/lib/components/primitives/icons/) ([ADR 0002](./docs/adr/0002-custom-icon-system.md), [icon-system.md](./docs/icon-system.md)). [`panda.config.ts`](./panda.config.ts) composes `define*` modules under [`theme/`](./theme/) (`tokens`, `semanticTokens`, `conditions`, `keyframes`, `patterns`, `globalCss`). UI colors use semantic tokens (`background`, `foreground`, `surface`, …) as `light-dark()` values that follow used `color-scheme`; `_dark` (non-color) is `[data-theme=dark]` plus `@media (prefers-color-scheme: dark)` on `:root:not([data-theme=light])`. Shared motion recipes `directionalArrow` / `buttonIcon` are `cva` in [`src/lib/styles.ts`](./src/lib/styles.ts); interactive surfaces use a shared `cornerShape` ladder there too. Layouts and forms prefer named `gridTemplateAreas` / `gridArea` (dashboard `nav`/`main`, auth `logo`/`form`, invoice detail, settings, client/invoice forms, line-item summary). Form inputs use `_ariaInvalid` / `_userInvalid`; `_supportsBaseSelect` styles customizable `<select>` (`appearance: base-select`) with native fallback and `_starting` on `selectedcontent` children; search uses Panda `viewTransition()` bags (dashed underline becomes a solid ring bar on focus, no focus outline); typed pagination and theme changes go through [`withViewTransition`](./src/lib/client/view-transition.ts) (`supportsViewTransition` in [`supports.ts`](./src/lib/client/supports.ts) uses `$app/env` `browser`); theme uses `:active-view-transition-type(theme-change)` and `theme-circle-reveal` via `theme/global-styles.ts`; typed pagination VT CSS lives there too so `removeUnusedKeyframes` can stay on. `src/app.css` is `@layer` plus the body `@font-face` only. Fonts: [Source Sans 3 Variable](https://fontsource.org/fonts/source-sans-3) (body, preloaded on every route), [Space Mono](https://fontsource.org/fonts/space-mono) 400/700 money-glyph subset (`bun run fonts:subset-money`; preloaded on invoice/client routes), [Kalam](https://fontsource.org/fonts/kalam) 700 (landing / empty states). [Fontaine](https://github.com/unjs/fontaine) in [`vite.config.ts`](./vite.config.ts) emits metric-matched `{family} fallback` faces; Panda `fonts` tokens list those names because stacks live on CSS variables.
- **Lint/format:** ESLint 10 with TypeScript ESLint, eslint-plugin-svelte (no Svelte `<style>`), and `@pandacss/eslint-plugin` recommended ([`eslint.config.mjs`](./eslint.config.mjs)), Prettier 3 with prettier-plugin-svelte ([`prettier.config.mjs`](./prettier.config.mjs)), Stylelint 18 for leftover CSS ([`stylelint.config.mjs`](./stylelint.config.mjs)), plus `bun run check:css-pipeline` for the CSS file allowlist

## Project Structure

```
scripts/                   # D1 flatten/migrate, Alchemy dev/build, money-font subset
theme/                     # Panda define* modules (tokens, semanticTokens, conditions, keyframes, patterns, globalCss)
src/
├── hooks.server.ts          # Sentry, session, auth guard, theme stamp, font preload, ogygia.handle()
├── hooks.client.ts          # Sentry client init, theme init, handleError
├── params.ts                # Kit 3 matchers (`ulid` via Valibot `cursorSchema`, `defineParams`)
├── lib/
│   ├── auth.server.ts       # Centralized Better Auth configuration (Drizzle adapter, ULID IDs)
│   ├── server/
│   │   ├── db/
│   │   │   ├── index.ts     # Per-request D1 drizzle (`platform.env.DB`, `db` proxy)
│   │   │   ├── create-db.ts # `createDb(d1)` (seed + request path)
│   │   │   ├── schema.ts    # Drizzle sqlite tables (auth + app)
│   │   │   ├── types.ts     # Status unions (client/invoice)
│   │   │   ├── relations.ts # Drizzle relations v2 (`defineRelations`)
│   │   │   ├── seed.ts      # Local D1 seed via Alchemy platform proxy
│   │   │   ├── migrations/  # Drizzle Kit folder migrations
│   │   │   └── d1/          # Flattened SQL for Alchemy D1 `migrations:`
│   │   └── utils/           # create-id (ULID), invoice-notes-terms-html, invoice-status-transitions, errors
│   ├── theme/             # light/dark/system cookie parse, html stamp, persist
│   ├── client/            # Client-only: @attach helpers (dialogController, swipe), CSS.supports (base-select, view transitions), withViewTransition, shared runes (ItemPanel upsert/create-edit, Toggle, etc.)
│   ├── features/          # Domain features: components, remotes, schemas, Drizzle helpers
│   │   ├── auth/          # auth.remote.ts (Kit remote forms including logout), require-user.server.ts
│   │   ├── clients/       # clients.remote.ts, list/write/options queries
│   │   ├── invoices/      # invoices.remote.ts, list/detail/write queries
│   │   ├── landing-page/  # Marketing sections, nav, copy constants
│   │   ├── line-items/    # line-items.remote.ts
│   │   ├── pagination/    # PaginatedList, search, blank states, cursor list-query helpers
│   │   └── settings/      # settings.remote.ts
│   ├── components/        # Shared UI: primitives (TableHeader, TableHeaderItem, select, Textarea, icons/), patterns (form/ FormPanel, Form + FormField, HighlightedTextarea Prism overlay, ThemeControl), RouteError, Modal, navbar/
│   ├── fonts/             # Space Mono money subset + Kalam CSS; Kit preload matrix
│   ├── styles.ts          # Shared class names / cva recipes (`directionalArrow`, `buttonIcon`)
│   └── utils/
├── routes/
│   ├── (auth)/            # Login, signup, forgot/reset password (remote forms; logout is navbar form)
│   ├── (dashboard)/       # Navbar layout; invoice detail uses +layout@.svelte to skip it
│   │   ├── clients/       # List, [id=ulid] detail
│   │   ├── invoices/      # List, thanks, [id=ulid] detail (`+layout@.svelte` reset to root; `paddingBlockEnd` keeps slide-in surface in scroll flow)
│   │   └── settings/
│   ├── +error.svelte      # Shared RouteError (status heading)
│   ├── +layout.svelte
│   └── +page.svelte       # Landing page
├── app.html
└── error.html             # Kit fatal-render fallback (no Panda / hashed assets)
```

## Database Schema

The application uses the following main tables:

- `user` - Better Auth user accounts
- `session` - User sessions
- `account` - Auth provider accounts; identity is `(provider_id, account_id)` (email/password: `provider_id` = `credential`, `account_id` = user id); indexes `(provider_id, account_id)` and `(user_id)`
- `verification` - Email verification tokens
- `clients` - Client information (`client_status`: active, archive); index `(user_id, id)` for cursor lists
- `invoices` - Invoice records (`invoice_status`: draft, sent, paid; optional discount 0–100%; markdown `notes` / `terms` plus precomputed sanitized `notes_html` / `terms_html`); indexes `(user_id, id)` and `(user_id, client_id, id)`
- `line_items` - Invoice line items; index `(invoice_id)` for list subtotal subqueries
- `settings` - User settings (`user_id` primary key)

Primary keys are `text(26)` columns; IDs are ULID strings from [`createId`](./src/lib/server/utils/create-id.ts) (`ulid` package), including Better Auth `generateId` in [`src/lib/auth.server.ts`](./src/lib/auth.server.ts). Domain list indexes match ULID cursor pagination (`user_id` + `id`). Foreign keys use cascade deletes; D1 enables FK enforcement by default. SQLite does not enforce the length.

The application uses Drizzle's relations v2 (`defineRelations`) to simplify nested queries (e.g., `db.query.invoices.findMany({ with: { client: true, lineItems: true } })`) and avoid manual joins in remote helpers.

## Features

- **Error monitoring:** Sentry on server and client with Kit instrumentation
- **Modern Authentication:** Better Auth 1.7 with email/password; isolate-cached auth instance per Worker (not import-time singleton); account identity scoped by `(provider_id, account_id)`
- **Remote functions:** Dashboard lists, detail, settings, and mutations via SvelteKit `query` / `command` / `form`; `.updates()` optimistic cache on client/invoice writes and deletes; auth including logout; pages `await` queries inside `<svelte:boundary>`
- **Type-Safe Database:** Drizzle ORM with full TypeScript support
- **Serverless Ready:** Cloudflare Workers + D1 binding (no outbound DB URL)
- **Resilient IDs:** ULID (`ulid` package) for cursor-based navigation and performance
- **Safe rich text:** Markdown notes/terms with Prism overlay highlighting while editing; sanitized HTML stored alongside source (overlay HTML is never persisted)
- **Recent Data:** Seed script generates realistic data from the last 6 months
- **Multi-User Support:** Data is distributed randomly among users
- **Auth Flows:** Forgot and reset password supported; reset token read from URL and validated; logout remote form redirects to login (no empty `/logout` page)
- **Customizable selects:** Native `<select>` with CSS `appearance: base-select` when supported ([`Select.svelte`](./src/lib/components/primitives/select/Select.svelte)); `selectedcontent` children animate in via `_starting`; fallback is a plain select
- **Grid areas:** Dashboard, auth, invoice detail, settings, and form layouts place regions with named `gridTemplateAreas` / `gridArea` instead of column spans alone
- **Dark mode:** light / dark / system via `theme` cookie; CSS `color-scheme: light dark` plus `light-dark()` (Panda has no built-in emission — values are hand-rolled in [`theme/semantic-tokens.ts`](./theme/semantic-tokens.ts)); `:root:has([data-theme])` / `[data-theme]` overrides OS; SSR stamps `data-theme` on `<html>` in [`hooks.server.ts`](./src/hooks.server.ts); client `init()` syncs the attribute; [`ThemeControl`](./src/lib/components/patterns/ThemeControl.svelte) three-button group on landing and navbar; choice changes run a `theme-change` view transition (circle clip-path from the top-right) via [`withThemeViewTransition`](./src/lib/theme/theme.ts); while that type is active other named view transitions are cleared so the mobile menu is not contested; the reveal CSS applies only under `prefers-reduced-motion: no-preference`
- **Modern UI:** native popover toasts with Panda CSS
- **Svelte 5 Runes:** Uses `@attach` directives and reactive patterns; create/edit forms share `FormPanel` + `ItemPanel` (`attach` prop forwarded as `{@attach}` onto `Modal`)
- **Route matchers:** Client and invoice detail params use `[id=ulid]` (`src/params.ts`, Valibot ULID); invalid ids 404 before load
- **Remote forms:** Shared `Form` / `FormField` / `FieldErrors` with per-field `issues()`; auth, clients, invoices, settings use `save*.fields.*.as()` defaults for edit mode; `LoaderButton` for pending submit width
- **Shared route errors:** `RouteError` used by root and detail `+error.svelte` pages
- **Row menus:** Invoice additional options use the native Popover API with CSS anchor positioning
- **Responsive Design:** Mobile-first with swipe gestures

## Deployment

The application deploys with `bun run alchemy:deploy` (`package.json` uses `varlock run -- bun ./scripts/alchemy-deploy.ts`; `bun run` puts `node_modules/.bin` on PATH, so nested `bun x varlock` is not used). Run `alchemy profile` once so the CLI has Workers credentials. The wrapper unsets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (D1 HTTP only) because Alchemy would otherwise prefer that env and ignore the profile. [`alchemy.run.ts`](./alchemy.run.ts) names the Worker `dollar-holler` and declares one `Cloudflare.D1.Database` with Cloudflare name `dolla-holla`. `Website.env.DB` binds that resource. There is no `AdoptPolicy`, no second D1 named `dollar-holler` or `dollar-hollar`, and leftover UUID `08d44dec-…` is not adopted. Empty extra Cloudflare D1s are out of this graph (delete them in the dashboard if you still have them). Custom domain is `dolla-holla.org`. `PUBLIC_BASE_URL` and `ORIGIN` on the Worker are `Cloudflare.Worker.URL` (that hostname on deploy; Vite URL under `alchemy dev`). Varlock does not upload `__VARLOCK_ENV` on this path.

```bash
bun run alchemy:deploy
```

- **Platform env:** `varlock run` puts resolved schema values in `process.env`. `alchemy-deploy.ts` then drops D1 HTTP Cloudflare keys so deploy auth is the Alchemy CLI profile. Alchemy binds `Config.Redacted` as secrets and `Config.String` as plain vars. The Worker has no in-worker Varlock runtime and no `__VARLOCK_ENV` until [varlock#735](https://github.com/dmno-dev/varlock/issues/735) / [`@varlock/alchemy-integration`](https://github.com/dmno-dev/varlock/pull/1228). `BITWARDEN_ACCESS_TOKEN` stays on the deploy machine. PR CI uses `VARLOCK_ENV=test` + [`.env.test`](./.env.test) only.

## Notes

- Uses Vite 8.4.1 (`vite` in `package.json`) and Varlock 1.25 (`@varlock/bitwarden-plugin` 2.x). Host `varlock run` / Bun `varlock/auto-load`; no Vite Varlock plugin. Production builds use `rolldownOptions` in `vite.config.ts` (`dropConsole`, default Oxc mangling, `devtools: {}` for Rolldown analysis metadata). Alchemy re-bundles the Worker with Rolldown (no Wrangler/esbuild pass). Dev: `svelteDevtools()` (`vite-devtools-svelte` 0.7) before `sveltekit()`, then `DevTools()` from `@vitejs/devtools`. [`vite.config.ts`](./vite.config.ts) loads `ogygia()` then `@ogygia/devtools` (non-production) before `sveltekit()` (landing + `(auth)` islands only; logged-in dashboard is Kit CSR). D1 in `bun run dev` comes from Alchemy’s `platform.env` emulator, not a `cloudflare:workers` Vite stub. Tracked [`.cursor/mcp.json`](./.cursor/mcp.json): Fallow (`fallow-mcp`), Panda CSS (`panda-mcp`), ESLint MCP, and svelte-devtools at `http://localhost:5173/__svelte-devtools/mcp` (`x-svelte-devtools-token` from the token printed when `bun run dev` starts; rotates each restart). Tracked [`.kombai/mcp.json`](./.kombai/mcp.json) exposes the same Panda and Fallow stdio servers for Kombai (relative `node_modules/.bin` paths, Panda `--config ./panda.config.ts`); the rest of `.kombai/` stays gitignored. MCP stdio uses `node` + local bins, not `bun x`, because `bunfig.toml` preloads Varlock. Local D1 persist lives under `.alchemy/local/d1` (gitignored).
- Lint and format run through ESLint, Prettier, and Stylelint (`bun run check`, `bun run fix`). ESLint ignores generated paths (`styled-system/`, `.svelte-kit/`) and defers CSS to Stylelint. Cursor `afterFileEdit` runs `bun run fix`; Fallow gates `git` via `beforeShellExecution` and `stop` ([`.cursor/hooks/`](./.cursor/hooks/)).
- [Fallow](https://docs.fallow.tools) 3.36 resolves `styled-system/*` and `#features/*` via package.json `imports` / tsconfig paths (no `ignoreUnresolvedImports`). Type-aware analysis is `best-effort` in [`.fallowrc.json`](./.fallowrc.json). Feature `*.server.ts` files live in a `features-server` zone so remotes can import `require-user.server.ts` without crossing into `src/lib/server/**`. [`src/lib/theme/**`](./src/lib/theme/) sits in the `shared` zone. Health ignores [`error-message.ts`](./src/lib/utils/error-message.ts). Run `bun run fallow:prepare` (or any `fallow:*` script) so `styled-system/` exists before analysis; the folder is gitignored and is recreated by `panda build`. See [`docs/fallow-cursor-mcp.md`](./docs/fallow-cursor-mcp.md).
- Panda CSS 2.6 (`2.6.0`) generates `styled-system/` via `panda build`. [`vite.config.ts`](./vite.config.ts) loads `@pandacss/vite` with `transform: true` after `sveltekit()` (CSS inject + `.ts`/`.svelte` folds; no `postcss.config`). Dynamic pattern props (e.g. Spinner `center`/`circle` size maps) can still pull style runtime — [#109](https://github.com/fringe4life/dollar-holler/issues/109). [`panda.config.ts`](./panda.config.ts) imports `define*` modules from [`theme/`](./theme/). UI should prefer semantic tokens over raw palette names so `light-dark()` swaps with `color-scheme`. `_dark` is defined in [`theme/conditions.ts`](./theme/conditions.ts) (`[data-theme=dark]`, plus `prefers-color-scheme: dark` when `:root` is not `[data-theme=light]`). Shared keyframes live in [`theme/keyframes.ts`](./theme/keyframes.ts) (`defineKeyframes`, including `theme-circle-reveal`); pagination + theme-change VT rules and media-wrapped `arc-fill` live in [`theme/global-styles.ts`](./theme/global-styles.ts) so `optimize.removeUnusedKeyframes` stays on. Registered properties (`--arc-sweep`, `--rotate-distance`, `--slide-distance`) are `globalVars` in [`panda.config.ts`](./panda.config.ts). [`src/app.css`](./src/app.css) is `@layer` plus the body `@font-face` only. Root [`tsconfig.json`](./tsconfig.json) extends `$app/tsconfig` and declares `paths` for `#lib`, `#features`, and `styled-system` (also in `package.json` `imports` / `exports`); `theme/**/*.ts` is included. [`vite.config.ts`](./vite.config.ts) sets `resolve.tsconfigPaths: true`. [`bunfig.toml`](./bunfig.toml) excludes `ogygia` / `@ogygia/*` from `minimumReleaseAge` while those packages are younger than three days. ESLint loads `@pandacss/eslint-plugin` recommended against `panda.config.ts`.
- SvelteKit 3 uses `$app/env` (not `$app/environment`) for `building` / `dev` in server code. Typed routes use filesystem route IDs with `resolve()` (for example `/(dashboard)/invoices/[id=ulid]`). Matchers live in [`src/params.ts`](./src/params.ts) (`defineParams`). `kit.alias` is deprecated in favor of tsconfig paths / package.json `#` imports. Static assets use `$app/paths` `asset("images/...")` without a leading slash. Shallow list navigations use `goto(url, { shallow: true })` (not deprecated `pushState`).
- The project uses Svelte 5's `@attach` directive for modern component patterns and the Spring class for smooth animations.
- Better Auth is configured in `auth.server.ts` as isolate-cached `getAuth()` so `drizzleAdapter` does not read `db._` at import; ULID (`ulid` package) for user ID generation; session cookie cache enabled. After upgrading to 1.7.4+, apply `0004_purple_fat_cobra` (drop `account_issuer_accountId_uidx`, then drop `issuer`) and `0005_left_squadron_sinister` (non-unique `(provider_id, account_id)` lookup index) under `src/lib/server/db/d1/` if those have not already been applied. Account identity is `(provider_id, account_id)`, matching 1.6.
- Invoice `notes` and `terms` accept Markdown. Editor overlay uses Prism `tokenize` + a local serializer (escaped text + `span.token`); create/update remotes derive sanitized HTML via [`invoice-notes-terms-html.server.ts`](./src/lib/server/utils/invoice-notes-terms-html.server.ts) only after auth / ownership checks. Overlay markup is paint-only — never stored as `notes_html` / `terms_html`.
- SvelteKit configuration lives in the `sveltekit()` Vite plugin in `vite.config.ts` (Alchemy injects its Cloudflare adapter; preprocess, Svelte 5 async compiler option, `experimental.remoteFunctions`; `tracing.server` is false so Kit does not pull `@opentelemetry/api`). Local D1 persist is `.alchemy/local/d1` (`bun run db:migrate`). Invoice detail [`+layout@.svelte`](<./src/routes/(dashboard)/invoices/[id=ulid]/+layout@.svelte>) uses `paddingBlockEnd` so the visually offset surface stays in the document scroll flow (no nested scrollbar).
- Form validation uses Valibot (`valibot` 1.5) for remote `form()` schemas in `src/lib/features/*/schemas.ts`; Drizzle Kit uses `drizzle-orm/valibot` for insert/select/update schemas. Invoice create/edit is a single `InvoiceEditor` with server-side persist in `persist-invoice.server.ts` (no client-side edit snapshots).

## License

MIT
