import { defineConfig } from "@pandacss/dev";
import presetBase from "@pandacss/preset-base";
import { conditions } from "./theme/conditions";
import { globalCss } from "./theme/global-styles";
import { keyframes } from "./theme/keyframes";
import { between, hoverShadow } from "./theme/patterns";
import { semanticTokens } from "./theme/semantic-tokens";
import { tokens } from "./theme/tokens";

/**
 * No `presetPanda`.
 *
 * The preset is a Tailwind-shaped vocabulary: 24 palette families, 71 spacing
 * steps, 58 sizes, a 14-step type scale. Almost none of it is referenced, but
 * all of it lands in the token types and in the cascade of names a component
 * author has to pick from. `theme/tokens.ts` is the replacement — 100-odd
 * steps, each one used somewhere in `src/`. `presetBase` stays: that is
 * utilities, conditions and patterns, not vocabulary.
 *
 * `strictTokens` and `strictPropertyValues` are therefore on permanently.
 * They are TypeScript-only (raw values still compile to CSS at runtime), so
 * the gate is `svelte-check`: `bun run typecheck` and the CI typecheck job.
 * `bun run strict:report` prints the inventory; `strict:report:write` saves it
 * to the gitignored `docs/pandacss-strict-tokens.md`. Without the preset there is no fallback
 * vocabulary, so a raw value has nowhere to hide.
 */
export default defineConfig({
  conditions,
  // Files to exclude
  exclude: [],
  globalCss,
  globalVars: {
    "--arc-sweep": {
      inherits: false,
      initialValue: "90deg",
      syntax: "<angle>",
    },
    "--rotate-distance": {
      inherits: false,
      initialValue: "0deg",
      syntax: "<angle>",
    },
    "--slide-distance": {
      inherits: false,
      initialValue: "0px",
      syntax: "<length>",
    },
  },
  hash: true,
  // Where to look for your css declarations
  include: ["./src/**/*.svelte", "./src/**/*.ts", "./src/**/*.js"],
  minify: true,
  optimize: {
    // VT keyframe refs live in theme/global-styles.ts (pagination + theme-change)
    // so extract counts them; safe to tree-shake unused theme keyframes.
    removeUnusedKeyframes: true,
    removeUnusedStyles: true,
    removeUnusedTokens: true,
    smartCompoundVariants: true,
    treeshakeDesignSystem: true,
  },
  outdir: "styled-system",
  patterns: {
    extend: {
      between,
      hoverShadow,
    },
  },
  preflight: true,
  presets: [presetBase],
  strictPropertyValues: true,
  strictTokens: true,
  theme: {
    // Container-query tiers come from a block's own width, never the viewport.
    // The breakpoints are kept only because a few layouts still branch on
    // `sm`/`md`/`lg`; they are the preset's original values so nothing moves.
    // New work should use `@<container>/<tier>` conditions instead.
    breakpoints: {
      sm: "40em",
      md: "48em",
      lg: "64em",
      xl: "80em",
      "2xl": "96em",
    },
    containerNames: ["clientTotals", "item-row", "bucketCard", "lineItem"],
    containers: {
      xs: "20ch",
      sm: "24rem",
      md: "28rem",
      xl: "36rem",
      // Beside-ring arrangement starts here (cards still boxed tiles).
      ledger: "36rem",
      // Same arrangement, but the cards have enough width to become ledger rows.
      rows: "40rem",
      "2xl": "42rem",
      "3xl": "48rem",
      "4xl": "56rem",
    },
    keyframes,
    semanticTokens,
    tokens,
  },
});
