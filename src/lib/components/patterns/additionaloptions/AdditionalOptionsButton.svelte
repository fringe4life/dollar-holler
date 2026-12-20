<script lang="ts">
  import { css } from "#styled-system/css/css.js";
  import ThreeDots from "#lib/components/primitives/icons/ThreeDots.svelte";

  interface Props {
    anchorName: string;
    commandFor: string;
  }

  let { anchorName, commandFor }: Props = $props();
</script>

<button
  class={css({
    color: {
      _groupHover: "foreground/50",
      _hover: "foreground",
    },
    cursor: "pointer",
    transitionDuration: "tick",
    transitionProperty: "colors",
    "& > svg": {
      rotate: "[0deg]",
      transitionDuration: "tick",
      transitionProperty: "rotate",
      transitionTimingFunction: "glide",
    },
    "&:has(+ [popover]:popover-open) > svg": {
      rotate: "[90deg]",
      _starting: {
        rotate: "[0deg]",
      },
    },
  })}
  style:anchor-name={anchorName}
  type="button"
  command="toggle-popover"
  commandfor={commandFor}
  aria-label="additional options"
>
  <ThreeDots />
</button>
