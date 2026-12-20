<script generics="T extends CursorRow" lang="ts">
  import { cx } from "#styled-system/css/cx.js";
  import ChevronLeftIcon from "#lib/components/primitives/icons/ChevronLeft.svelte";
  import ChevronRightIcon from "#lib/components/primitives/icons/ChevronRight.svelte";
  import {
    hstack,
    square,
    visuallyHidden,
  } from "#styled-system/patterns/index.js";
  import { page } from "$app/state";
  import type {
    CursorRow,
    PaginationMetadata,
  } from "#features/pagination/types.ts";
  import { gotoList } from "#features/pagination/utils/goto-list.ts";
  import Button from "#lib/components/primitives/button/button.svelte";
  import { directionalArrow } from "#lib/styles.ts";

  interface Props {
    items: T[];
    paginationMetadata: PaginationMetadata;
  }

  let { items, paginationMetadata }: Props = $props();

  const pending = $derived($effect.pending() > 0);

  /** Next page in reading order: older rows, continuing down the list. */
  const handleNext = async () => {
    const oldest = items.at(0);
    if (!oldest) {
      return;
    }
    await gotoList(page, { cursor: oldest.id, type: "next" });
  };

  /** Previous page: newer rows, back towards the top of the list. */
  const handlePrevious = async () => {
    const newest = items.at(-1);
    if (!newest) {
      return;
    }
    await gotoList(page, { cursor: newest.id, type: "previous" });
  };
</script>

<nav aria-busy={pending} aria-label="Pagination" class={hstack({ gap: "2" })}>
  <span aria-atomic="true" aria-live="polite" class={visuallyHidden()}>
    {#if pending}Loading page…{/if}
  </span>
  <Button
    aria-label="Go to previous page"
    class="group"
    disabled={!paginationMetadata.hasPreviousPage || pending}
    onclick={handlePrevious}
    size="default"
    type="button"
    variant="outline"
  >
    <ChevronLeftIcon
      aria-hidden="true"
      class={cx(
        square({ size: "4" }),
        directionalArrow({ direction: "backward" })
      )}
    />
  </Button>
  <Button
    aria-label="Go to next page"
    class="group"
    disabled={!paginationMetadata.hasNextPage || pending}
    onclick={handleNext}
    size="default"
    type="button"
    variant="outline"
  >
    <ChevronRightIcon
      aria-hidden="true"
      class={cx(
        square({ size: "4" }),
        directionalArrow({ direction: "forward" })
      )}
    />
  </Button>
</nav>
