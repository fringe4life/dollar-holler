<script lang="ts" module>
  import { css } from "#styled-system/css/css.js";

  /**
   * A solid crescent: the thick limb is the silhouette at 16px. Hover tilts it
   * and a `warning` glow wakes in the bite — light on the dark side. Press tucks
   * further. The path stays ink so `aria-pressed` still reads as the moon, not a
   * yellow blob.
   */
  const glowClass = css({
    fill: "warning",
    opacity: 0,
    transitionDuration: "normal",
    transitionProperty: "opacity",
    transitionTimingFunction: { base: "anticipate", _supportsLinear: "glide" },
    _focusVisible: { opacity: 0.38 },
    _groupFocusVisible: { opacity: 0.38 },
    _groupHoverEnabled: { opacity: 0.38 },
    _hover: { opacity: 0.38 },
    ".group:active:not(:disabled) &": { opacity: 0.55 },
    _motionReduce: { transitionDuration: "0.01ms" },
  });

  const moonClass = css({
    fill: "currentColor",
    transformBox: "fill-box",
    transformOrigin: "center",
    transitionDuration: "normal",
    transitionProperty: "rotate",
    transitionTimingFunction: { base: "anticipate", _supportsLinear: "glide" },
    _focusVisible: { rotate: "-10deg" },
    _groupFocusVisible: { rotate: "-10deg" },
    _groupHoverEnabled: { rotate: "-10deg" },
    _hover: { rotate: "-10deg" },
    ".group:active:not(:disabled) &": { rotate: "-16deg" },
    _motionReduce: { transitionDuration: "0.01ms" },
  });
</script>

<script lang="ts">
  import Icon, { type IconProps } from "#lib/components/primitives/Icon.svelte";

  let props: IconProps = $props();
</script>

<Icon {...props}>
  <circle class={glowClass} cx="14.4" cy="11.2" r="6.2" />
  <path
    class={moonClass}
    d="M20.9 14.4A9 9 0 1 1 10 3.1a7.2 7.2 0 0 0 10.9 11.3Z"
  />
</Icon>
