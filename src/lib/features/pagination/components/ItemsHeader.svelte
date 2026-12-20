<script lang="ts">
  import { css } from "#styled-system/css/css.js";
  import { flex } from "#styled-system/patterns/index.js";
  import type { Snippet } from "svelte";
  import { page } from "$app/state";
  import Search from "#features/pagination/components/Search.svelte";
  import { canonicalizeListUrl } from "#features/pagination/utils/goto-list.ts";
  import Button from "#lib/components/primitives/button/button.svelte";

  interface ItemsHeaderProps {
    button: Snippet;
    open: () => void;
  }

  let { open, button }: ItemsHeaderProps = $props();

  // Every list page mounts this header. Rewrite non-canonical list keys once.
  $effect(() => {
    canonicalizeListUrl(page);
  });
</script>

<div
  class={flex({
    direction: { base: "column-reverse", md: "row" },
    align: { base: "start", md: "center" },
    justify: "space-between",
    rowGap: { base: "[1.5rem]", md: "4" },
    marginBlockEnd: "[1.5rem]",
    paddingBlock: { base: "2", lg: "3" },
    fontSize: "lg",
  })}
>
  <Search />
  <div
    class={css({
      position: "relative",
      zIndex: 1,
    })}
  >
    <Button class="group" onclick={open} size="lg">{@render button()}</Button>
  </div>
</div>
