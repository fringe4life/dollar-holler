---
name: panda-strict-tokens
description: Strict-token gate for this repo's Panda styles. Use when writing a style value or a `[value]` escape, or when `svelte-check`, `strict:report` or `check:escapes` flags a style.
---

# Panda strict tokens

`strictTokens` and `strictPropertyValues` are on permanently in `panda.config.ts`, with no `presetPanda`: the vocabulary is `theme/` and nothing else. Both switches are **type-only**. `panda build` emits whatever you write; the gate is `svelte-check` (`bun run typecheck`). Panda's API is the `panda-css` skill. Where a new value belongs (escape it, name it, or add a role) is `DESIGN.md` → Values.

## A legal value

Every style value is one of:

- a token from `theme/` — numeric shorthand is a scale index, so `paddingBlock: "2"`, as a string;
- a Panda or CSS keyword;
- `var(--…)`;
- a `[value]` escape, emitted verbatim. `{token}` resolves inside it: `translate: "[{sizes.52} 0]"`.

`strictPropertyValues` narrows each built-in property to Panda's known value list. A newer CSS value outside that list takes the escape: `appearance: "[base-select]"`.

## The escape audit

`[value]` opts out of the type gate, so `bun run check:escapes` (lint job) reads escapes as text. Write the right-hand form first time:

| Kind | Write |
| --- | --- |
| `bracket-token` | `fontSize: "lg"` — `"[lg]"` emits `font-size: lg` and the browser drops it |
| `array-value` | `transitionProperty: "rotate, translate"` — an array is one value per breakpoint |
| `raw-duration` | a duration role (`tick`, `quick`, `enter`, `slow`, `instant`), or `{durations.x}` inside `[...]` |
| `unknown-duration` | one of those five roles — a retired name resolves to an undefined variable |
| `raw-easing` | a named curve, or `{easings.x}` inside `[...]` |
| `rem-line-height` | a unitless leading token (`snug`, `tight`) |

A period in seconds is an ambient cycle, not a duration: the scale is milliseconds, so `31s` passes.

The hints live in `ESCAPE_HINTS` in `scripts/strict-tokens-report.ts`; `check:escapes` prints the matching one beside each finding.

## When the gate fails

- `bun run strict:report` lists violations by category and file. A violation inside a shared style object is reported at the spread site, and the `number` category means a bare numeric shorthand.
- After the fix, `bun run strict:report:write` regenerates `docs/pandacss-strict-tokens.md`, creating it when absent (the page is gitignored). Done when `bun run strict:report` and `bun run check:escapes` report **0** and `bun run typecheck` passes.
