<script lang="ts">
  import { cx } from "#styled-system/css/cx.js";
  import type { Snippet } from "svelte";
  import { DEFAULT_LIMIT } from "../constants";
  import {
    paginatedListGrid,
    paginatedListRows,
    paginatedListStack,
  } from "../styles";
  import PaginationSkeleton from "./PaginationSkeleton.svelte";

  interface Props {
    class?: string;
    skeleton: Snippet;
    skeletonCount?: number;
    /** The list's column tracks — every row is a `subgrid` item of them. */
    rowGridClass: string;
  }

  let {
    class: extraClass,
    skeleton,
    skeletonCount = DEFAULT_LIMIT,
    rowGridClass,
  }: Props = $props();
</script>

<div
  aria-busy="true"
  aria-label="Loading list"
  class={paginatedListStack}
  role="status"
>
  <div class={cx(paginatedListGrid, extraClass)}>
    <div class={cx(paginatedListRows, rowGridClass)}>
      {#each { length: skeletonCount } as _, i (i)}
        {@render skeleton()}
      {/each}
    </div>
    <PaginationSkeleton />
  </div>
</div>
