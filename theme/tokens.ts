import { defineTokens } from "@pandacss/dev";

/**
 * The whole token vocabulary, hand-authored.
 *
 * `presetPanda` is deliberately not in `panda.config.ts`: it ships 411 colours
 * across 24 palette families (only `gray` is referenced here, and only by the
 * semantic layer and `src/error.html`), 71 spacing steps, 58 sizes, 14 font
 * sizes and most of a Tailwind-shaped type scale — roughly 570 tokens of which
 * the app touches a few dozen. `presetBase` stays, because that is utilities,
 * conditions and patterns rather than vocabulary.
 *
 * Every step below is referenced somewhere in `src/`. Adding one is a design
 * decision: `strictTokens` will not let a raw value stand in for it.
 */
export const tokens = defineTokens({
  // Composite shorthands. Both are *rates*: a loop has a period, not one of the
  // four interface durations, so it is allowed past the 400ms ceiling.
  animations: {
    /**
     * The loader's three orbits share one keyframe set at three unrelated
     * periods, which is why the mark never visibly restarts. They live here
     * rather than in the component because `linear` is both a token name and a
     * CSS keyword: the escape hatch would read it as the keyword and the
     * component could never say "constant speed". Same reason `spin` is here.
     */
    orbit: { value: "spin 2.6s {easings.linear} infinite" },
    orbitFast: { value: "spin 1.12s {easings.linear} infinite" },
    orbitReverse: { value: "spin 3.35s {easings.linear} infinite reverse" },
    pulse: { value: "pulse 2s {easings.glide} infinite" },
    spin: { value: "spin 1s {easings.linear} infinite" },
  },
  aspectRatios: {
    square: { value: "1 / 1" },
  },
  colors: {
    blueGem: { value: "oklch(36.17% 0.199 281.88)" },
    caribbeanGreen: { value: "oklch(74.62% 0.148 169.83)" },
    // `current/18` and friends: the opacity modifier needs a token, not the keyword.
    current: { value: "currentColor" },
    daisyBush: { value: "oklch(38.26% 0.202 288.17)" },
    fog: { value: "oklch(86.6% 0.051 311.45)" },
    gallery: { value: "oklch(94.32% 0.012 313.21)" },
    goldenFizz: { value: "oklch(96.89% 0.195 109.86)" },
    // The only neutral ramp: the semantic layer inverts it between schemes and
    // `src/error.html` inlines 100/950 (checked by `bun run check:tokens`).
    gray: {
      100: { value: "oklch(96.7% 0.003 264.542)" },
      300: { value: "oklch(87.2% 0.01 258.338)" },
      400: { value: "oklch(70.7% 0.022 261.325)" },
      500: { value: "oklch(55.1% 0.027 264.364)" },
      600: { value: "oklch(44.6% 0.03 256.802)" },
      700: { value: "oklch(37.3% 0.034 259.733)" },
      800: { value: "oklch(27.8% 0.033 256.848)" },
      900: { value: "oklch(21% 0.034 264.665)" },
      950: { value: "oklch(13% 0.028 261.692)" },
    },
    lavenderIndigo: { value: "oklch(57.85% 0.2 295.07)" },
    lightGray: { value: "oklch(69.39% 0.034 309.79)" },
    monsoon: { value: "oklch(57.18% 0.001 197.12)" },
    pastelPurple: { value: "oklch(73.19% 0.041 314.06)" },
    purple: { value: "oklch(44.68% 0.228 304.02)" },
    robinEggBlue: { value: "oklch(83.31% 0.159 173.79)" },
    scarlet: { value: "oklch(63.44% 0.231 22.02)" },
    silver: { value: "oklch(80.78% 0 0)" },
    transparent: { value: "transparent" },
    whisper: { value: "oklch(97.24% 0.008 325.64)" },
    white: { value: "oklch(100% 0 0)" },
  },
  /*
   * The motion scale is arithmetic: five steps in milliseconds, nothing else.
   * Roles live one layer up in `semantic-tokens.ts` (`tick`, `quick`, `base`,
   * `slow`, `instant`), which is the vocabulary components write.
   *
   * `0` is a real zero rather than the `0.01ms` that used to stand in for it:
   * a reduced-motion override should switch motion off, and a duration of
   * `0.01ms` still runs a transition and still fires `transitionend`.
   *
   * The 400ms ceiling is a design decision, not an accident — nothing in the
   * interface takes longer. Ambient cycles (the landing orb's drift) are not
   * durations and stay in the component, expressed in seconds.
   */
  durations: {
    "0": { value: "0s" },
    "100": { value: "100ms" },
    "160": { value: "160ms" },
    "250": { value: "250ms" },
    "400": { value: "400ms" },
  },
  /*
   * Six curves, all `linear()`, traced off the motion board rather than picked
   * from a library: the drawing is the spec. Each `linear()` stop is a point on
   * that curve, so the numbers are read, not tuned.
   *
   * `depart` is `arrive` reversed in both axes — the board's rule is that an
   * exit is the entry played backwards, never tuned apart from it.
   *
   * `linear()` is unsupported before Safari 17.2 / Chrome 113 / Firefox 112.
   * There is no cubic-bezier fallback pair any more, and none is needed: an
   * unsupported `animation-timing-function` is dropped and the property falls
   * back to its initial `ease`, which is a sane shape. The page already
   * depends on features far newer than this (`:active-view-transition-type`,
   * `allow-discrete`, anchor positioning).
   */
  easings: {
    // Winds back to -0.038, crosses 1 at 68.6% and settles from 1.048.
    anticipate: {
      value:
        "linear(0, -0.004 5.6%, -0.036 17.6%, -0.038 22.9%, -0.014 29%, 0.044 34.5%, 0.134 39.3%, 0.257 43.8%, 0.659 53.6%, 0.809 58.1%, 0.926 63.2%, 1.003 68.6%, 1.037 73.4%, 1.048 78.7%, 1 100%)",
    },
    arrive: {
      value:
        "linear(0, 0.266 6.25%, 0.381 9.375%, 0.483 12.5%, 0.572 15.625%, 0.648 18.75%, 0.766 25%, 0.829 29.688%, 0.876 34.375%, 0.937 43.75%, 0.98 57.813%, 0.998 78.906%, 1 100%)",
    },
    depart: {
      value:
        "linear(0, 0.002 21.094%, 0.02 42.188%, 0.063 56.25%, 0.124 65.625%, 0.171 70.313%, 0.234 75%, 0.352 81.25%, 0.428 84.375%, 0.517 87.5%, 0.619 90.625%, 0.734 93.75%, 1 100%)",
    },
    glide: {
      value:
        "linear(0, 0.004 3.125%, 0.012 6.25%, 0.024 9.375%, 0.041 12.5%, 0.087 18.75%, 0.15 25%, 0.213 30.272%, 0.284 35.547%, 0.369 41.478%, 0.644 59.278%, 0.756 67.188%, 0.843 74.219%, 0.881 77.734%, 0.915 81.25%, 0.951 85.938%, 0.978 90.625%, 0.994 95.313%, 1 100%)",
    },
    linear: { value: "linear(0, 1)" },
    // Overshoot, peaking at 1.138 on the board's drawing (labelled 1.131).
    squish: {
      value:
        "linear(0, 0.393 8.5%, 0.697 17.4%, 0.918 26.8%, 0.999 31.7%, 1.061 36.8%, 1.099 41.3%, 1.124 46%, 1.137 51%, 1.138 56.3%, 1.115 66%, 1.025 88.8%, 1 100%)",
    },
  },
  fonts: {
    // Fontaine injects `{family} fallback` @font-face (size-adjust / overrides).
    // Panda stacks live on CSS variables, so the fallback name is listed here.
    handwriting: { value: 'Kalam, "Kalam fallback", cursive' },
    mono: { value: '"Space Mono", "Space Mono fallback", monospace' },
    sansserif: {
      value:
        '"Source Sans 3 Variable", "Source Sans 3 Variable fallback", sans-serif',
    },
  },
  fontSizes: {
    "2xl": { value: "1.5rem" },
    "2xs": { value: "0.5rem" },
    "3xl": { value: "1.875rem" },
    "4xl": { value: "2.25rem" },
    "5xl": { value: "3rem" },
    "6xl": { value: "3.75rem" },
    "7xl": { value: "4.5rem" },
    lg: { value: "1.125rem" },
    md: { value: "1rem" },
    sm: { value: "0.875rem" },
    xl: { value: "1.25rem" },
    xs: { value: "0.75rem" },
  },
  fontWeights: {
    black: { value: "900" },
    bold: { value: "700" },
    medium: { value: "500" },
    normal: { value: "400" },
    semibold: { value: "600" },
  },
  letterSpacings: {
    tight: { value: "-0.025em" },
    tighter: { value: "-0.05em" },
    wide: { value: "0.025em" },
    wider: { value: "0.05em" },
    widest: { value: "0.1em" },
  },
  lineHeights: {
    none: { value: "1" },
    normal: { value: "1.5" },
    relaxed: { value: "1.625" },
    snug: { value: "1.375" },
    tight: { value: "1.25" },
  },
  radii: {
    "2xl": { value: "1rem" },
    "3xl": { value: "1.5rem" },
    full: { value: "9999px" },
    lg: { value: "0.5rem" },
    md: { value: "0.375rem" },
    sm: { value: "0.25rem" },
    xl: { value: "0.75rem" },
    xs: { value: "0.125rem" },
  },
  shadows: {
    addInvoice: { value: "-4px 0px 44px oklch(0% 0 none / 0.25)" },
    colored: { value: "0 7px 16px oklch(57.4% 0.189 292 / 0.02)" },
    lg: {
      value:
        "0 10px 15px -3px oklch(0% 0 none / 0.1), 0 4px 6px -4px oklch(0% 0 none / 0.1)",
    },
    md: {
      value:
        "0 4px 6px -1px oklch(0% 0 none / 0.1), 0 2px 4px -2px oklch(0% 0 none / 0.1)",
    },
    sm: {
      value:
        "0 1px 3px 0 oklch(0% 0 none / 0.1), 0 1px 2px -1px oklch(0% 0 none / 0.1)",
    },
    tableRow: { value: "0 0 6px oklch(0% 0 none / 0.16)" },
    tableRowHover: {
      value: "0 4px 14px oklch(38.26% 0.202 288.17 / 0.15)",
    },
    xs: { value: "0 1px 2px 0 oklch(0% 0 none / 0.05)" },
  },
  // Width/height steps mirror `spacing` so `w="4"` and `p="4"` stay 1rem; the
  // named sizes are the few container widths the app lays out against.
  sizes: {
    "0": { value: "0rem" },
    "0.5": { value: "0.125rem" },
    "1": { value: "0.25rem" },
    "10": { value: "2.5rem" },
    "12": { value: "3rem" },
    "14": { value: "3.5rem" },
    "16": { value: "4rem" },
    "1.5": { value: "0.375rem" },
    "2": { value: "0.5rem" },
    "20": { value: "5rem" },
    "2.5": { value: "0.625rem" },
    "24": { value: "6rem" },
    "28": { value: "7rem" },
    "2xl": { value: "42rem" },
    "3": { value: "0.75rem" },
    "32": { value: "8rem" },
    "3.5": { value: "0.875rem" },
    "52": { value: "13rem" },
    "3xl": { value: "48rem" },
    "4": { value: "1rem" },
    "4xl": { value: "56rem" },
    "5": { value: "1.25rem" },
    "5xl": { value: "64rem" },
    "6": { value: "1.5rem" },
    "6xl": { value: "72rem" },
    "7": { value: "1.75rem" },
    "72": { value: "18rem" },
    "8": { value: "2rem" },
    full: { value: "100%" },
    lg: { value: "32rem" },
    md: { value: "28rem" },
    min: { value: "min-content" },
    prose: { value: "60ch" },
    sm: { value: "24rem" },
    xl: { value: "36rem" },
    xs: { value: "20rem" },
  },
  // 2px steps at the low end, then the section rhythm the app actually uses.
  // `0.25rem` increments keep every existing spacing index intact, so `p="4"`
  // is still 1rem and nothing moves.
  spacing: {
    "0": { value: "0rem" },
    "0.5": { value: "0.125rem" },
    "1": { value: "0.25rem" },
    "1.5": { value: "0.375rem" },
    "10": { value: "2.5rem" },
    "12": { value: "3rem" },
    "16": { value: "4rem" },
    "2": { value: "0.5rem" },
    "2.5": { value: "0.625rem" },
    "20": { value: "5rem" },
    "24": { value: "6rem" },
    "28": { value: "7rem" },
    "3": { value: "0.75rem" },
    "3.5": { value: "0.875rem" },
    "32": { value: "8rem" },
    "4": { value: "1rem" },
    "5": { value: "1.25rem" },
    "7": { value: "1.75rem" },
    "8": { value: "2rem" },
  },
});
