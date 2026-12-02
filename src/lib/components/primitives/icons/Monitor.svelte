<script lang="ts" module>
  import { css } from "#styled-system/css/css.js";

  /**
   * Screen is a hole in the bezel with a dim panel behind it. Hover lights the
   * panel (`warning`); press settles the stand. Bezel stays ink so the selected
   * system button still reads as a monitor, not a glowing rectangle.
   */
  const panelClass = css({
    fill: "currentColor",
    opacity: 0.28,
    transitionDuration: "normal",
    transitionProperty: "fill, opacity",
    transitionTimingFunction: { base: "anticipate", _supportsLinear: "glide" },
    _focusVisible: { fill: "warning", opacity: 0.86 },
    _groupFocusVisible: { fill: "warning", opacity: 0.86 },
    _groupHoverEnabled: { fill: "warning", opacity: 0.86 },
    _hover: { fill: "warning", opacity: 0.86 },
    ".group:active:not(:disabled) &": { fill: "warning", opacity: 1 },
    _motionReduce: { transitionDuration: "0.01ms" },
  });

  const bezelClass = css({ fill: "currentColor" });

  const standClass = css({
    fill: "currentColor",
    transformBox: "fill-box",
    transformOrigin: "top",
    transitionDuration: "normal",
    transitionProperty: "scale",
    transitionTimingFunction: { base: "anticipate", _supportsLinear: "glide" },
    _focusVisible: { scale: "1 0.92" },
    _groupFocusVisible: { scale: "1 0.92" },
    _groupHoverEnabled: { scale: "1 0.92" },
    _hover: { scale: "1 0.92" },
    ".group:active:not(:disabled) &": { scale: "1 0.78" },
    _motionReduce: { transitionDuration: "0.01ms" },
  });
</script>

<script lang="ts">
  import Icon, { type IconProps } from "#lib/components/primitives/Icon.svelte";

  let props: IconProps = $props();
</script>

<Icon {...props}>
  <rect class={panelClass} height="9.6" rx="1" width="14.6" x="4.7" y="5.2" />
  <path
    class={bezelClass}
    d="M6.6 3.2h10.8a3.4 3.4 0 0 1 3.4 3.4v6.9a3.4 3.4 0 0 1-3.4 3.4H6.6a3.4 3.4 0 0 1-3.4-3.4V6.6a3.4 3.4 0 0 1 3.4-3.4ZM5.2 6.6v6.9c0 0.77 0.63 1.4 1.4 1.4h10.8c0.77 0 1.4-0.63 1.4-1.4V6.6c0-0.77-0.63-1.4-1.4-1.4H6.6c-0.77 0-1.4 0.63-1.4 1.4Z"
    fill-rule="evenodd"
  />
  <g class={standClass}>
    <path d="M10.7 16.9h2.6l1 3.1h-4.6Z" />
    <rect height="1.6" rx="0.8" width="8" x="8" y="19.6" />
  </g>
</Icon>
