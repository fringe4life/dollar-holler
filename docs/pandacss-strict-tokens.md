# Panda strict tokens

`strictTokens` and `strictPropertyValues` are **on unconditionally** in [`panda.config.ts`](../panda.config.ts), and `presetPanda` is no longer loaded. Together that means a raw style value has nothing to resolve against: not a preset scale, not a fallback `AnyString`. The vocabulary in [`theme/`](../theme/) is the whole vocabulary — its decision rules live in [`DESIGN.md`](../DESIGN.md).

This page is the enforcement record: what the switches do, how the migration was driven to zero, and the live inventory (currently empty) that `bun run strict:report` regenerates.

## What the switches do

Nothing at runtime, and nothing in `panda build` — both are silent either way. They only rewrite the generated `styled-system` types, so `svelte-check` is the only place a violation shows up. The gate is therefore the typecheck, not the build.

- `strictTokens` is the broad one. Every style prop loses its `AnyString` / `AnyNumber` fallback, so a value has to resolve to a token, a keyword Panda knows, `var(--…)`, or the `[value]` escape hatch. It owns the built-in properties too — `translate`, `rotate`, `flex` fail under it.
- `strictPropertyValues` only tightens the built-in CSS value lists (`PropertyValueMap`). It catches values Panda's list predates — `appearance: "base-select"` is still the canonical example.

Both keep `WithEscapeHatch`: `boxShadow: "[inset 0 0 0 1px rgb(255 255 255 / 0.3)]"` type-checks, is emitted verbatim, and still resolves `{token}` references inside it, so an escaped composite can stay token-derived: `translate: "[{sizes.52} 0]"` emits `var(--sizes-52) 0`.

The sharp edge is numbers. Panda's numeric shorthand (`paddingBlock: 2`) is an _index_, not a token reference, so the step has to be written as the token itself: `paddingBlock: "2"`.

## Running the measurement

```sh
bun run strict:report                  # inventory to stdout (one check run)
bun run strict:report:write            # regenerate the block below
bun run typecheck                      # the gate: panda:build + svelte-check
```

One `svelte-check` run is enough now that both switches are always on. The report is measured against a clean baseline of **0 errors and 0 warnings across 4486 files**, so anything it shows is new.

## Reading the inventory

Categories are Panda's token categories read out of the generated type aliases — `ConditionalValue<SpacingValue>` resolves through `system.d.ts` to `TokenValue<"spacing">` — not from a hardcoded list. A built-in CSS property has no scale in common with the others, so it is grouped under its own name (`property value (filter)`); that bucket is where the escape hatch applies. `Distinct values` counts the different raw values behind the violations, which is the number that matters for how much work a category really is.

Two things to read carefully: a violation inside a shared style object is reported where that object is spread (`FIELDS_INSIDE` and friends), so the location is authoritative and the property name is only a hint; and `number` means the numeric shorthand, not a missing unit.

<!-- strict-report:start -->

**0** style values in **0** files fail under `strictPropertyValues`.

| Category | Switch | Violations | Distinct values | Tokens available |
| -------- | ------ | ---------- | --------------- | ---------------- |

### By file

| File | Violations | Switch |
| ---- | ---------- | ------ |

<!-- strict-report:end -->

## Escapes

`strictTokens` is a type-level switch, and `[value]` is a deliberate type-level opt-out — so the type gate cannot see the values that matter most in motion. Three kinds of value hide there, and all three are audited as text by the same script:

- **`raw-duration`** — `transitionDuration: "[520ms]"`. Type-checks, and is a raw value in a system that has a duration scale.
- **`raw-easing`** — `"[520ms] cubic-bezier(.48,.07,.42,.94)"`. Type-checks, and is a curve that no longer exists.
- **`bracket-token`** — `fontSize: "[lg]"`. Type-checks, emits `font-size: lg`, and the browser drops the declaration. A token name inside brackets is always a mistake.
- **`array-value`** — `transitionProperty: ["rotate", "translate"]`. Type-checks, and Panda reads an array as one value per breakpoint, so each property applies at a different width and nowhere else.

Seconds are not `raw-duration`: the scale is in milliseconds, and a period in seconds is an ambient cycle (the landing orb's 31s drift). `bun run check:escapes` runs this half alone — it reads `src/` as text, needs no `styled-system`, and is what the lint job gates on.

<!-- escape-report:start -->

**0** escapes. Every bracket escape is a CSS value, every duration and curve is a token, and no style prop holds an array.
<!-- escape-report:end -->

## How the migration went

Measured with the same report, in this order. The count went **up** in the middle: dropping the preset removed the vocabulary that had been quietly absorbing values, which is the honest picture of how much of the old scale the app was leaning on.

| Stage | Violations | What changed |
| --- | --- | --- |
| Start | 947 | both switches behind `PANDA_STRICT`, preset loaded |
| Renames + motion escapes | 695 | easings, aspect ratios, radii, font sizes, 206 motion values |
| Preset dropped, scales hand-authored | 771 | 648 → 247 tokens; the widened count is the preset's coverage disappearing |
| Violation-driven codemod | 379 | 400 numeric values quoted at their diagnostics |
| Conditional + nested values | 75 | nested token objects, multi-line escapes |
| Colour rolls, durations, breakpoints | 82 → 62 | merged roles renamed at call sites, `md:`/`lg:` restored |
| Hand-fixes | 7 | multi-line gradients, shadows, filter, animation names |
| Final | **0** | 33 array-wrapped values (`[4]`) un-wrapped to token strings |

Four things the pass turned up that are worth keeping in mind:

- **The preset was load-bearing.** `spacing`, `sizes` and `fontSizes` violations were not one-offs; they were steps like `"24"`, `"32"`, `"7xl"` that only existed because the preset defined them. They are explicit tokens now.
- **Breakpoints were implicit vocabulary.** A handful of layouts branch on `sm`/`md`/`lg`, so the five breakpoints are declared explicitly with the preset's original values. Nothing moved.
- **`animations.spin` / `animations.pulse` name keyframes the preset used to supply.** They are defined in `theme/keyframes.ts` now; without them the tokens would reference nothing.
- **Arrays were the failure mode of the old codemods.** `paddingBlock: [4]` type-checks as a fallback array and emits wrong CSS silently. Every one of them is a token string or an explicit escape now.

## Adding to the vocabulary

When a new value is genuinely needed:

1. Used once or twice → escape it: `minBlockSize: "[14.375rem]"`, with a comment if the number is not obvious.
2. Used three or more times → name it in `theme/tokens.ts`; this page is regenerated from there, so the value appears without a second edit.
3. A new surface or message type → add a _role_ to `theme/semantic-tokens.ts` that points at a base colour, then place it in the role group it joins in [`DESIGN.md`](../DESIGN.md#colour).

`svelte-check` in CI is what makes those choices deliberate rather than incidental.
