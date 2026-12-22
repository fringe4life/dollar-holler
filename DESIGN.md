# Design

**Decisions only.** Values live in [`theme/`](./theme/) (wired by `panda.config.ts`), and Panda's API and token names come from the Panda MCP (`@pandacss/mcp`), so neither is restated here. Glyphs: [`docs/icon-system.md`](./docs/icon-system.md). Shared UI split: [ADR 0001](./docs/adr/0001-components-primitives-patterns-and-client.md).

## Pipeline

Styles go through Panda so extract can hash, dedupe and feed the MCP: `css()` / `cva` at the call site, feature `styles.ts`, `theme/global-styles.ts` for document rules, `globalVars` for `@property`. `src/app.css` is the `@layer` entry plus the body `@font-face`; the only other CSS is `src/lib/fonts/`. Runtime `style:` directives (CSS variables, view-transition names, asset URLs) stay on the element. Fatal page colours live in `src/error.html`, guarded by `bun run check:tokens`.

`strictTokens` and `strictPropertyValues` are on permanently and type-only: the gate is `svelte-check`, not `panda build`. The rules are the [`panda-strict-tokens`](./.agents/skills/panda-strict-tokens/SKILL.md) skill.

## Values

A value is a name: `paddingBlock: "2"`, `color: "textMuted"`, never `2` or a hex. A one-off takes the `[value]` escape and says why; tints stay in the component. A CSS keyword stays a keyword (`animation: "[none]"`): there is no token for off, and a name that happens to be a keyword is read as the keyword, so a token cannot be smuggled in by sharing a word. Used three times, a step gets a name in `theme/tokens.ts`; used once, escape it.

## Colour

A role covers both schemes through `light-dark()`. A component names a role, never a base colour, and a role points at a base colour, never another role (`ThemeControl`'s `current/18` hairline is the one exception). Roles describe the product, not the palette: a new surface or message type earns a role. A status carries its own foreground because it is a fill, not an ink. `navigation*` is its own surface, the `syntax*` roles exist only for the markdown islands, and the auth shell and avatars deliberately sit outside the app surface.

## Scales

Three families, three voices: sans for UI and prose, mono for anything read as a figure (`money()`), hand for empty-state and editorial asides.

## Motion

Components write a role, never a number or a `cubic-bezier`. An exit takes the step below its entry, and `_motionReduce` resolves to `instant` or `[none]`. `instant` is a real zero, not `0.01ms`, which still fires `transitionend`. `slow` is the ceiling; ambient cycles are periods in seconds, not durations. `depart` is `arrive` reversed in both axes and is never tuned apart from it. Curves are `linear()` lists with no `cubic-bezier` fallback: an unsupported timing function drops to `ease`, which is acceptable.

## Tiers

**Widths, not viewports.** A block's arrangement comes from its own width (`@item-row/md`) because one component renders at unrelated widths in different shells. New code reaches for a container condition, not `sm`…`2xl`, which survive only for layouts that predate this. A block needing tiers it cannot share declares its own container name in `panda.config.ts`.

- A container query resolves against an **ancestor**, never the element carrying it, so the container sits outside the grid it tiers (`LineItemRows` wraps its table for this).
- Prefer a rung plus `<name>/<tier>Down` over the `*Only` bands; the impossible bands for custom sizes have burned us.
