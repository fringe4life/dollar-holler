# Panda strict tokens

`strictTokens` and `strictPropertyValues` are on unconditionally in [`panda.config.ts`](../panda.config.ts). No `presetPanda`. The vocabulary is [`theme/`](../theme/); decision rules live in [`DESIGN.md`](../DESIGN.md). This page is the generated inventory plus the escape audit. Never hand-edit the fenced blocks.

The switches do nothing at runtime and nothing in `panda build`. They rewrite `styled-system` types. The gate is `svelte-check` (`bun run typecheck`).

- `strictTokens` drops `AnyString` / `AnyNumber`, so a value must be a token, a Panda keyword, `var(--…)`, or `[value]`.
- `strictPropertyValues` tightens built-in CSS value lists (`appearance: "base-select"` is the usual example).
- `[value]` still type-checks and can nest `{token}` (`translate: "[{sizes.52} 0]"`).
- Numeric shorthand is an index: write `paddingBlock: "2"`, not `2`.

```sh
bun run strict:report
bun run strict:report:write
bun run typecheck
```

A violation inside a shared style object is reported at the spread site; `number` means the numeric shorthand.

<!-- strict-report:start -->

**0** style values in **0** files fail under `strictPropertyValues`.

| Category | Switch | Violations | Distinct values | Tokens available |
| -------- | ------ | ---------- | --------------- | ---------------- |

### By file

| File | Violations | Switch |
| ---- | ---------- | ------ |

<!-- strict-report:end -->

## Escapes

`[value]` is a type-level opt-out, so the type gate cannot see these. `bun run check:escapes` audits them as text (lint job).

- **`raw-duration`** — `transitionDuration: "[520ms]"` against a duration scale.
- **`raw-easing`** — a cubic-bezier that is not a token.
- **`bracket-token`** — `fontSize: "[lg]"` emits `font-size: lg` and the browser drops it.
- **`array-value`** — `transitionProperty: ["rotate", "translate"]` is one value per breakpoint, not a list.

Seconds are not `raw-duration`: the scale is milliseconds; a period in seconds is an ambient cycle.

<!-- escape-report:start -->

**0** escapes. Every bracket escape is a CSS value, every duration and curve is a token, and no style prop holds an array.
<!-- escape-report:end -->

## Adding a value

1. Used once or twice → escape it (`minBlockSize: "[14.375rem]"`).
2. Used three or more times → name it in `theme/tokens.ts`, then regenerate this page.
3. A new surface or message type → add a role in `theme/semantic-tokens.ts` and place it in [`DESIGN.md`](../DESIGN.md#colour).
