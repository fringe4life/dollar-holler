# Design

**Decisions only.** Panda's API (`css`, `cva`, `cx`, patterns, conditions, token paths) comes from the Panda MCP (`@pandacss/mcp`). Glyphs: [`docs/icon-system.md`](./docs/icon-system.md). Shared UI split: [ADR 0001](./docs/adr/0001-components-primitives-patterns-and-client.md).

Values are not decisions, so they are not written here. The scales are [`theme/tokens.ts`](./theme/tokens.ts), the colour roles are [`theme/semantic-tokens.ts`](./theme/semantic-tokens.ts), and the inventory of both — with the current gate failures — is generated into [`docs/pandacss-strict-tokens.md`](./docs/pandacss-strict-tokens.md) by `bun run strict:report:write`. A value restated in this file goes stale the day it changes; what follows is the reasoning that decides where a new value goes and why.

## CSS pipeline

Styles go through Panda so extract can hash, minify, dedupe, register properties, and feed the MCP: `css()` / `cva` at the call site, feature `styles.ts`, `theme/global-styles.ts` for document rules, `panda.config.ts` `globalVars` for `@property`.

`src/app.css` is the CSS entry for `@layer` plus the body `@font-face`. Other leftover CSS is font faces under `src/lib/fonts/`. Runtime `style:` directives (CSS variables, view-transition names, asset URLs) stay on the element.

`strictTokens` and `strictPropertyValues` are on permanently, and they are TypeScript-only — the gate is `svelte-check`, not `panda build`. See [`docs/pandacss-strict-tokens.md`](./docs/pandacss-strict-tokens.md).

## Sources

| Need | Open |
| --- | --- |
| Panda API | Panda MCP |
| Tokens, conditions, keyframes, global CSS | `theme/` (wired by `panda.config.ts`) |
| The vocabulary as values, and the gate's status | [`docs/pandacss-strict-tokens.md`](./docs/pandacss-strict-tokens.md) — generated, never hand-edited |
| Strict-mode gate | `bun run strict:report` |
| Registered custom properties | `globalVars` in `panda.config.ts` |
| Feature / shared recipes | feature `styles.ts`, [`src/lib/styles.ts`](./src/lib/styles.ts) |
| Glyphs | [`docs/icon-system.md`](./docs/icon-system.md) |
| Fatal page colours | `src/error.html` + `bun run check:tokens` |

## Colour

One role covers both schemes through `light-dark()`, which follows the used `color-scheme` (the OS preference, or `data-theme` on `:root`). A component names a role; it never names a base colour, and a role points at a base colour — never at another role. The one exception is `ThemeControl`, which needs `current/18` for a translucent hairline.

Roles are grouped by what the product calls the surface, so a new role joins a group rather than the palette:

- **Surfaces and structure** — `background`, `surface`, `surfaceMuted`, `surfaceSecondary`, `backdrop`, `inverse`, and the `border` / `borderMuted` / `borderSubtle` steps. Raised, quiet, sunken and structural are distinct roles; `border` is also the form-control border, because the old `input` role was the same colour and was folded in.
- **Text** — `foreground`, `textMuted`, `foregroundInverse`, `outline`, `link`, `linkMuted`. The `syntax*` roles exist only for the markdown islands (Prism token classes): `syntaxCode` folded into `syntaxKeyword`, and `syntaxPunctuation` / `syntaxStrike` into `syntaxMuted`.
- **Actions and identity** — `primary`, `secondary`, `accent`, `ring`, `mutedAction`, `featurePrimary`, `metricLabel`, `navigationSurface` / `navigationForeground`. `navigation*` is its own surface: the rail is not the page.
- **Feedback and status** — `success`, `warning`, `warningForeground`, `destructive`, `destructiveForeground`, the `status*` pair with `statusForeground`, and `skeleton`. A status carries its own foreground because it is a fill, not an ink.
- **Auth and avatars** — `authBackground`, `authForeground`, `authButtonForeground`, `authLabel`, and the `avatar*` set. Deliberately outside the app surface: the login shell and the avatar chips are the two places that do not follow it.

## Scales

Spacing is 2px-fine at the low end and then follows the section rhythm the app actually uses. Every step is a name (`p="4"` is `1rem`), sizes reuse the same numeric steps and add named container widths, and three families carry three voices: sans for UI and prose, mono for anything read as a figure (`money()`), hand for the empty-state and editorial asides. Weights, leading, tracking and radii are names too; the lists live in `theme/tokens.ts`.

## Motion

Two layers: `theme/tokens.ts` holds the arithmetic, `theme/semantic-tokens.ts` the roles. Components write the role, never the number.

| Role      | Use                                                             |
| --------- | --------------------------------------------------------------- |
| `instant` | reduced-motion override — off, not fast                         |
| `tick`    | hover, focus, colour, opacity: anything with no travel          |
| `quick`   | a small element leaving, or a press                             |
| `enter`   | the default surface: dialog, sheet, card menu, view transition  |
| `slow`    | a structural move: a panel collapsing, a large surface arriving |

**An exit takes the step below its entry**: a surface arriving on `enter` leaves on `quick`, one arriving on `quick` leaves on `tick`. `instant` is a real zero rather than the `0.01ms` it replaced — an override should stop motion, and `0.01ms` still runs the transition and still fires `transitionend`. `slow` is the ceiling; ambient cycles are periods in seconds, not durations.

Six curves, all `linear()` point lists traced off the motion board — the drawing is the spec, the stops are read off it rather than tuned:

| Curve | Where |
| --- | --- |
| `arrive` | something entering: a sheet, a row, a count |
| `depart` | the matching exit — `arrive` reversed in both axes, never tuned apart from it |
| `glide` | long travel and scroll-linked moves |
| `anticipate` | a wind-up before the move |
| `squish` | overshoot on a press or a value change |
| `linear` | progress, loops, anything meant to read as constant |

`linear()` needs Safari 17.2, Chrome 113 or Firefox 112. There is no `cubic-bezier` fallback pair and none is needed: an unsupported `animation-timing-function` is dropped and the property falls back to `ease`. The page already depends on newer features (`:active-view-transition-type`, `allow-discrete`, anchor positioning).

Shadows are `xs`, `sm`, `md`, `lg`, plus `colored`, `addInvoice`, `tableRow`, `tableRowHover`. Animations are `spin`, `pulse` and the loader's three `orbit` rates in `theme/tokens.ts`; the keyframes they name live in `theme/keyframes.ts`.

## Tiers

**Widths, not viewports.** A block's arrangement comes from its own width — `@item-row/md`, `@clientTotals/ledger`, `@lineItem/xl` — because the same component renders at unrelated widths in different shells. `panda.config.ts` owns the container names and the tier sizes; a block that needs its own tiers gets its own name instead of borrowing another block's.

Two consequences worth knowing:

- A container query resolves against an **ancestor**, never the element that carries the query — so the container element sits outside the grid it tiers (`LineItemRows` wraps its table for exactly this reason).
- Prefer a rung plus `<name>/<tier>Down` over the `*Only` bands; the impossible bands for custom sizes have burned us.

The five breakpoints (`sm`…`2xl`) exist only for layouts that predate this and are the preset's original values so nothing moved.

## Rules

1. **A value must be a name.** `paddingBlock: "2"`, not `paddingBlock: 2`; `color: "textMuted"`, not `color: "#5a4a6a"`. `svelte-check` fails otherwise, in CI.
2. **Off-scale values use the escape hatch and say why.** `boxShadow: "[inset 0 0 0 1px rgb(255 255 255 / 0.3)]"` is fine for a one-off; `[value]` is emitted verbatim and still resolves `{token}` references inside it. Tint one-offs stay in the component, not in the theme.
3. **A CSS keyword is the other escape hatch, and it stays a keyword.** `animation: "[none]"` turns motion off; there is no token for off, and the brackets keep a name out of the vocabulary. `[inherit]`, `[auto]`, `[hidden]`, `[fit-content]` and the rest of the CSS-wide and keyword set are allowed outright by `check:escapes`. A _name_ that happens to also be a keyword — `none`, `normal` — is read as the keyword, so a token can never be smuggled through by sharing a word with CSS.
4. **Extending the scale is a design decision.** If a step is used three times, give it a name in `theme/tokens.ts`; if it is used once, escape it. The inventory page is generated from those files, so a new step appears there without editing prose — and a value list written by hand anywhere else is already stale.
5. **Colour roles describe the product, not the palette.** Add a role when a new surface or message type appears, and point it at a base colour — never at another role.
6. **Motion is a role, not a number.** `transitionDuration: "tick"`, never `"100"` and never `"[100ms]"`. The role says what the motion is for; the number only says how long. Same for curves: `arrive`, not a `cubic-bezier` argument list. Exits take the step below their entry, and `_motionReduce` resolves to `instant` or `[none]`.
7. **Tiers are the block's own width.** New code reaches for a container condition, not `sm`…`2xl`; a block that needs tiers it cannot share declares its own container name.

## History

This replaced `presetPanda` plus a 100-role colour set. See [`pandacss-strict-tokens.md`](./docs/pandacss-strict-tokens.md) for the migration and the enforcement gate. `docs/design-system.md` was folded into this file and deleted: it was a value inventory under a decisions title, so it duplicated `theme/` and aged out of date between edits.
