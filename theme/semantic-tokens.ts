import { defineSemanticTokens } from "@pandacss/dev";

/**
 * The roles: colour, and the duration buckets.
 *
 * Each name here is a decision about the product, so the vocabulary is kept to
 * what the app actually asks for: the previous set had 93 roles, 21 of which
 * nothing referenced and a further dozen that were the same colour under a
 * second name (`input`/`border`, `card`/`popover`/`surface`,
 * `featurePrimary`/`primary`, `featureSuccess`/`success`,
 * `syntaxImportant`/`syntaxTitle`). Folding those left 52 — small enough to
 * hold in your head, wide enough that a component never needs an ad-hoc colour.
 *
 * `light-dark()` follows the used `color-scheme` (OS preference or
 * `data-theme`), so one role covers both schemes and the dark map is not a
 * second vocabulary.
 */

/** Single CSS color; `light-dark()` follows used `color-scheme` (OS or `data-theme`). */
const color = (base: string, dark = base) => ({
  value: dark === base ? base : `light-dark(${base}, ${dark})`,
});

export const semanticTokens = defineSemanticTokens({
  /**
   * The four interface durations, named for when they are used.
   *
   * `theme/tokens.ts` holds the arithmetic (0, 100, 160, 250, 400ms); this is
   * the vocabulary. The pair matters: a role that points at `durations.100`
   * says "this is a hover", a component that writes `100` only says "I picked a
   * number". Same reason colours have roles.
   *
   * The register that keeps the four honest: an exit takes the step below its
   * entry, so a surface arriving on `enter` leaves on `leave`, and one arriving
   * on `leave` leaves on `tick`.
   */
  durations: {
    // Reduced motion. A real 0s, so nothing transitions and nothing animates.
    instant: { value: "{durations.0}" },
    // Hover, focus, colour and opacity — anything with no travel.
    tick: { value: "{durations.100}" },
    // A small element leaving, or a press.
    quick: { value: "{durations.160}" },
    // The default surface: a dialog, a sheet, a card menu, a view transition.
    enter: { value: "{durations.250}" },
    // A structural move: a panel collapsing, a large surface arriving.
    slow: { value: "{durations.400}" },
  },
  colors: {
    // ---- Surfaces and structure
    accent: color("{colors.robinEggBlue}"),
    authBackground: color("{colors.daisyBush}", "{colors.blueGem}"),
    authButtonForeground: color("{colors.daisyBush}", "{colors.gray.950}"),
    authForeground: color("{colors.white}", "{colors.gray.100}"),
    authLabel: color("{colors.goldenFizz}"),
    avatarForeground: color("{colors.white}", "{colors.gray.950}"),
    avatarPrimary: color("{colors.lavenderIndigo}"),
    avatarSecondary: color("{colors.daisyBush}", "{colors.blueGem}"),
    avatarTertiary: color("{colors.blueGem}", "{colors.gray.700}"),
    backdrop: color("{colors.blueGem}", "{colors.gray.950}"),
    background: color("{colors.whisper}", "{colors.gray.950}"),
    border: color("{colors.silver}", "{colors.gray.700}"),
    borderMuted: color("{colors.lightGray}", "{colors.gray.600}"),
    borderSubtle: color("{colors.fog}", "{colors.gray.800}"),
    destructive: color("{colors.scarlet}"),
    destructiveForeground: color("{colors.goldenFizz}", "{colors.gray.950}"),
    featurePrimary: color("{colors.lavenderIndigo}"),
    foreground: color("{colors.daisyBush}", "{colors.gray.100}"),
    foregroundInverse: color("{colors.white}", "{colors.gray.100}"),
    inverse: color("{colors.daisyBush}", "{colors.gray.900}"),
    landingReview: color("{colors.lavenderIndigo}", "{colors.daisyBush}"),
    link: color("{colors.lavenderIndigo}", "{colors.pastelPurple}"),
    linkMuted: color("{colors.gray.600}", "{colors.gray.400}"),
    metricLabel: color("{colors.lightGray}", "{colors.gray.400}"),
    mutedAction: color("{colors.pastelPurple}", "{colors.gray.300}"),
    navigationForeground: color("{colors.white}", "{colors.gray.100}"),
    navigationSurface: color("{colors.daisyBush}", "{colors.gray.900}"),
    outline: color("{colors.daisyBush}", "{colors.gray.100}"),
    primary: color("{colors.lavenderIndigo}"),
    primaryForeground: color("{colors.white}"),
    ring: color("{colors.lavenderIndigo}", "{colors.robinEggBlue}"),
    secondary: color("{colors.gallery}", "{colors.gray.800}"),
    secondaryForeground: color("{colors.blueGem}", "{colors.gray.100}"),
    skeleton: color("{colors.gray.300}", "{colors.gray.700}"),
    // ---- Status
    statusDraft: color("{colors.pastelPurple}"),
    statusForeground: color("{colors.daisyBush}", "{colors.gray.950}"),
    statusLate: color("{colors.scarlet}"),
    statusPaid: color("{colors.pastelPurple}", "{colors.purple}"),
    statusSent: color("{colors.robinEggBlue}"),
    // ---- Feedback
    success: color("{colors.caribbeanGreen}"),
    surface: color("{colors.white}", "{colors.gray.900}"),
    surfaceMuted: color("{colors.whisper}", "{colors.gray.800}"),
    surfaceSecondary: color("{colors.gallery}", "{colors.gray.800}"),
    // ---- Syntax highlighting (markdown islands)
    syntaxComment: color("{colors.pastelPurple}"),
    syntaxImportant: color("{colors.purple}", "{colors.pastelPurple}"),
    syntaxKeyword: color("{colors.caribbeanGreen}"),
    syntaxMuted: color("{colors.lightGray}", "{colors.gray.500}"),
    syntaxString: color("{colors.robinEggBlue}"),
    syntaxText: color("{colors.daisyBush}", "{colors.gray.100}"),
    syntaxTitle: color("{colors.purple}", "{colors.pastelPurple}"),
    syntaxType: color("{colors.lavenderIndigo}", "{colors.pastelPurple}"),
    // ---- Text
    textMuted: color("{colors.monsoon}", "{colors.gray.400}"),
    warning: color("{colors.goldenFizz}"),
    warningForeground: color("{colors.daisyBush}", "{colors.gray.950}"),
  },
});
