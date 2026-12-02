<script lang="ts" module>
  import { css } from "#styled-system/css/css.js";

  /**
   * Rays sit in one group around a still core. Hover turns the corona a few
   * degrees and lights it `warning` — the sun is emitting, not a solid disc.
   * Press continues the same turn. The core stays ink so the silhouette holds
   * at 16px when the button is `aria-pressed`.
   */
  const CENTER = "12px 12px";

  const raysClass = css({
    fill: "currentColor",
    opacity: 0.78,
    transformBox: "view-box",
    transformOrigin: CENTER,
    transitionDuration: "normal",
    transitionProperty: "fill, opacity, rotate, scale",
    transitionTimingFunction: { base: "anticipate", _supportsLinear: "glide" },
    _focusVisible: {
      opacity: 1,
      rotate: "18deg",
      scale: 1.08,
      _dark: { fill: "warning" },
    },
    _groupFocusVisible: {
      opacity: 1,
      rotate: "18deg",
      scale: 1.08,
      _dark: { fill: "warning" },
    },
    _groupHoverEnabled: {
      opacity: 1,
      rotate: "18deg",
      scale: 1.08,
      _dark: { fill: "warning" },
    },
    _hover: {
      opacity: 1,
      rotate: "18deg",
      scale: 1.08,
      _dark: { fill: "warning" },
    },
    ".group:active:not(:disabled) &": {
      opacity: 1,
      rotate: "32deg",
      scale: 1.16,
      _dark: { fill: "warning" },
    },
    _motionReduce: { transitionDuration: "0.01ms" },
  });

  const coreClass = css({ fill: "currentColor" });
</script>

<script lang="ts">
  import Icon, { type IconProps } from "#lib/components/primitives/Icon.svelte";

  let props: IconProps = $props();
</script>

<Icon {...props}>
  <g class={raysClass}>
    <rect height="3.4" rx="0.9" width="1.8" x="11.1" y="1.2" />
    <rect
      height="3.4"
      rx="0.9"
      transform="rotate(45 12 12)"
      width="1.8"
      x="11.1"
      y="1.2"
    />
    <rect
      height="3.4"
      rx="0.9"
      transform="rotate(90 12 12)"
      width="1.8"
      x="11.1"
      y="1.2"
    />
    <rect
      height="3.4"
      rx="0.9"
      transform="rotate(135 12 12)"
      width="1.8"
      x="11.1"
      y="1.2"
    />
    <rect
      height="3.4"
      rx="0.9"
      transform="rotate(180 12 12)"
      width="1.8"
      x="11.1"
      y="1.2"
    />
    <rect
      height="3.4"
      rx="0.9"
      transform="rotate(225 12 12)"
      width="1.8"
      x="11.1"
      y="1.2"
    />
    <rect
      height="3.4"
      rx="0.9"
      transform="rotate(270 12 12)"
      width="1.8"
      x="11.1"
      y="1.2"
    />
    <rect
      height="3.4"
      rx="0.9"
      transform="rotate(315 12 12)"
      width="1.8"
      x="11.1"
      y="1.2"
    />
  </g>
  <circle class={coreClass} cx="12" cy="12" r="4.6" />
</Icon>
