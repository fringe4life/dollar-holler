<script lang="ts">
  import { css } from "#styled-system/css/css.js";
  import { CORNER_SHAPE } from "#lib/styles.ts";
  import type { Option } from "./AdditionalOptionsItem.svelte";
  import AdditionalOptionsItem from "./AdditionalOptionsItem.svelte";

  interface Props {
    anchorName: string;
    options: Option[];
    id: string;
  }

  let { anchorName, options, id }: Props = $props();
</script>

<ul
  aria-label="Additional options"
  class={css({
    bgColor: "surface",
    inset: "auto",
    insetBlockStart: "[anchor(bottom)]",
    insetInlineEnd: "[anchor(right)]",
    cornerShape: CORNER_SHAPE,
    margin: "1",
    opacity: 0,
    overflow: "hidden",
    position: "fixed",
    rounded: "xl",
    shadow: "lg",
    scale: "[0.98]",
    transformOrigin: "top right",
    translate: "[0 -0.25rem]",
    transitionBehavior: "allow-discrete",
    // Closed state is the exit: a menu leaves on depart, a step under its entry.
    transitionDuration: "tick",
    transitionProperty: "opacity, translate, scale, display",
    transitionTimingFunction: "depart",
    positionTryFallbacks: "flip-block flip-inline",

    _open: {
      opacity: 1,
      scale: "[1]",
      translate: "[0 0]",
      transitionDuration: "quick",
      transitionTimingFunction: "arrive",

      _starting: {
        opacity: 0,
        scale: "[0.98]",
        translate: "[0 -0.25rem]",
      },
    },
  })}
  {id}
  popover="auto"
  style:position-anchor={anchorName}
>
  {#each options as option (option.label)}
    <AdditionalOptionsItem {option} commandFor={id} />
  {/each}
</ul>
