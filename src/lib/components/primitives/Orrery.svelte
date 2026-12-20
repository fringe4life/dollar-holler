<script lang="ts" module>
  import { css } from "#styled-system/css/css.js";
  import { keyframes } from "#styled-system/css/keyframes.js";

  export type OrrerySize = "sm" | "md" | "lg";

  /**
   * The orrery: one centre, three rates, and a flare at the beat.
   *
   * Drawn at 48 units square and scaled by its box, so every size is the same
   * geometry. Three orbits turn at periods that do not divide into each other
   * (`orbit`, `orbitReverse`, `orbitFast`), which is why the mark never looks
   * like it has restarted. The outer orbit is not a ring with a transparent
   * quarter: it is two unequal arcs whose lengths breathe (34→64 units against
   * a 108-unit circumference), so the gap is always moving and never reads as
   * progress.
   *
   * `sm` is the 20px state inside a control. At that size the breathing arc
   * collapses into a "C" with dots, so the orbit is re-cut as three fixed
   * pieces (34/21/14 with equal gaps) and the hairlines, ripple and second
   * flare drop away. Same mark, read at the size it is shown.
   *
   * The three turns are animation tokens (`theme/tokens.ts`): a constant rate
   * cannot be escaped in a component, because `linear` is both a curve name and
   * a CSS keyword and the escape hatch reads it as the keyword. The one-off
   * loops below stay local and glide.
   *
   * @see DESIGN.md — motion roles, and why a loop may sit outside the 400ms ceiling
   * @see docs/icon-system.md — this is not a glyph; it never takes a hover beat
   */

  /**
   * 108 units of circumference: 34 + 20 + 9 + 45 breathes to 64 + 20 + 9 + 15.
   * Glide, not linear: the dash arrives at each length and leaves it, the way
   * the orbit itself never does.
   */
  const breathe = keyframes({
    "0%, 100%": { strokeDasharray: "34px 20px 9px 45px" },
    "55%": { strokeDasharray: "64px 20px 9px 15px" },
  });

  const ripple = keyframes({
    "0%, 36%": { opacity: 0, transform: "scale(0.66)" },
    "44%": { opacity: 0.5 },
    "100%": { opacity: 0, transform: "scale(1.14)" },
  });

  const flare = keyframes({
    "0%, 34%": { opacity: 0, transform: "translateY(0) scale(0.2)" },
    "46%": { opacity: 1, transform: "translateY(-1.4px) scale(1)" },
    "76%, 100%": { opacity: 0, transform: "translateY(-4.4px) scale(0.5)" },
  });

  const boxBySize = {
    lg: css({ blockSize: "12", inlineSize: "12" }),
    md: css({ blockSize: "8", inlineSize: "8" }),
    sm: css({ blockSize: "5", inlineSize: "5" }),
  } as const satisfies Record<OrrerySize, string>;

  /**
   * No size here. The box comes only from `boxBySize`: a `100%` pair on this
   * class competed with the size map's own `block-size`/`inline-size` as two
   * atomic utilities, and the percentage won — which handed the SVG the
   * button's full width and, through its 1:1 viewBox, an enormous square.
   */
  const svgClass = css({
    display: "block",
    overflow: "visible",
  });

  const orbitClass = css({
    animation: "orbit",
    transformBox: "view-box",
    transformOrigin: "center",
    _motionReduce: { animation: "[none]" },
  });

  const counterOrbitClass = css({
    animation: "orbitReverse",
    transformBox: "view-box",
    transformOrigin: "center",
    _motionReduce: { animation: "[none]" },
  });

  const beadsClass = css({
    animation: "orbitFast",
    fill: "foreground",
    transformBox: "view-box",
    transformOrigin: "center",
    _motionReduce: { animation: "[none]" },
  });

  /**
   * The outer orbit at full size: the long arc and the small one it chases.
   * `fill` is explicit because `theme/global-styles.ts` fills every `svg` with
   * `currentColor`; a stroked circle would otherwise be a disc.
   */
  const ringMajorFull = css({
    animation: `[${breathe} 1.15s {easings.glide} infinite]`,
    fill: "none",
    stroke: "primary",
    strokeDasharray: "34px 20px 9px 45px",
    strokeLinecap: "round",
    strokeWidth: 2.4,
    _dark: { stroke: "warning" },
    _motionReduce: { animation: "[none]" },
  });

  /** The same orbit at 20px: three pieces, so the mass stays even while it turns. */
  const ringMajorSmall = css({
    animation: "[none]",
    fill: "none",
    stroke: "primary",
    strokeDasharray: "34 13 21 13 14 13",
    strokeLinecap: "round",
    strokeWidth: 3.8,
    _dark: { stroke: "warning" },
  });

  const ringMajorBySize = {
    lg: ringMajorFull,
    md: ringMajorFull,
    sm: ringMajorSmall,
  } as const satisfies Record<OrrerySize, string>;

  const ringMinorClass = css({
    fill: "none",
    stroke: "accent",
    strokeDasharray: "1.6 4.4",
    strokeLinecap: "round",
    strokeWidth: 1.5,
  });

  const guideClass = css({
    fill: "none",
    opacity: 0.22,
    stroke: "accent",
    strokeWidth: 1,
  });

  const rippleClass = css({
    animation: `[${ripple} 1.9s {easings.glide} infinite]`,
    fill: "none",
    opacity: 0,
    stroke: "primary",
    strokeWidth: 1.1,
    transformBox: "view-box",
    transformOrigin: "center",
    _dark: { stroke: "warning" },
    _motionReduce: { animation: "[none]" },
  });

  const flareClass = css({
    animation: `[${flare} 1.9s {easings.glide} infinite]`,
    fill: "success",
    opacity: 0,
    transformBox: "fill-box",
    transformOrigin: "center",
    _motionReduce: { animation: "[none]" },
  });

  /**
   * Half a period out of phase, so the two flares never fire together. A
   * negative delay is a phase, not a duration, so it stays in seconds.
   */
  const flareDelayedClass = css({ animationDelay: "[-0.95s]" });
</script>

<script lang="ts">
  import { cx } from "#styled-system/css/cx.js";

  interface Props {
    size?: OrrerySize;
  }

  let { size = "md" }: Props = $props();

  const compact = $derived(size === "sm");
</script>

<svg
  aria-hidden="true"
  class={cx(svgClass, boxBySize[size])}
  fill="none"
  viewBox="0 0 48 48"
  xmlns="http://www.w3.org/2000/svg"
>
  {#if !compact}
    <circle class={rippleClass} cx="24" cy="24" r="18.6"></circle>
  {/if}

  <g class={orbitClass}>
    <circle class={ringMajorBySize[size]} cx="24" cy="24" r="17.2"></circle>
  </g>

  {#if !compact}
    <g class={counterOrbitClass}>
      <circle class={ringMinorClass} cx="24" cy="24" r="12.4"></circle>
    </g>
    <circle class={guideClass} cx="24" cy="24" r="7.6"></circle>
  {/if}

  {#if compact}
    <!-- Two satellites at 20px: the third is a sub-pixel smudge. -->
    <g class={beadsClass}>
      <circle cx="24" cy="16.4" r="2.6"></circle>
      <circle cx="30.6" cy="27.8" r="2.1"></circle>
    </g>
  {:else}
    <g class={beadsClass}>
      <circle cx="24" cy="16.4" r="2"></circle>
      <circle cx="30.6" cy="27.8" r="1.6"></circle>
      <circle cx="17.4" cy="27.8" r="1.3"></circle>
    </g>
  {/if}

  <g transform="rotate(118 24 24)">
    <path
      class={flareClass}
      d="M24 2.4l.72 1.94 1.94.72-1.94.72-.72 1.94-.72-1.94-1.94-.72 1.94-.72z"
    ></path>
  </g>

  {#if !compact}
    <g transform="rotate(-48 24 24)">
      <path
        class={cx(flareClass, flareDelayedClass)}
        d="M24 2.4l.72 1.94 1.94.72-1.94.72-.72 1.94-.72-1.94-1.94-.72 1.94-.72z"
      ></path>
    </g>
  {/if}
</svg>
