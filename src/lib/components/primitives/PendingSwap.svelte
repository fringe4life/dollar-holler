<script lang="ts">
  import type { Snippet } from "svelte";
  import { css } from "#styled-system/css/css.js";
  import { cx } from "#styled-system/css/cx.js";
  import Loader from "./Loader.svelte";

  interface Props {
    children: Snippet;
    pending: boolean;
  }

  let { pending, children }: Props = $props();

  /**
   * The label and the spinner share one grid cell, so the control keeps its
   * measured width — nothing on the page moves when the pending state starts.
   *
   * The label is hidden with `opacity` rather than `visibility`: it stays in the
   * accessibility tree, so a button that swaps its text for a spinner keeps its
   * name ("Logout") instead of becoming anonymous at the moment it is busy.
   */
  const swapClass = css({
    display: "inline-grid",
    placeItems: "center",
  });

  const labelClass = css({ gridArea: "1 / 1" });

  const labelPendingClass = css({ opacity: 0 });

  const loaderClass = css({ gridArea: "1 / 1" });
</script>

<span class={swapClass}>
  <span class={cx(labelClass, pending && labelPendingClass)}>
    {@render children()}
  </span>
  {#if pending}
    <span aria-hidden="true" class={loaderClass}>
      <Loader />
    </span>
  {/if}
</span>
