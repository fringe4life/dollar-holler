<script lang="ts">
  import { css } from "#styled-system/css/css.js";
  import { cx } from "#styled-system/css/cx.js";
  import { viewTransition } from "#styled-system/css/view-transition.js";
  import {
    circle,
    flex,
    grid,
    gridItem,
  } from "#styled-system/patterns/index.js";
  import type { KeyboardEventHandler } from "svelte/elements";
  /**
   * Search input: shallow `goto` only. List pages re-query from the URL.
   */
  import { page } from "$app/state";
  import { gotoList } from "#features/pagination/utils/goto-list.ts";
  import { readListQuery } from "#features/pagination/utils/list-query.ts";
  import { Toggle } from "#lib/client/runes/Toggle.svelte.ts";
  import Search from "#lib/components/primitives/icons/Search.svelte";

  const searchIconVt = viewTransition({
    group: {
      // The icon morphing into the spinner and back: a surface arriving.
      animationDuration: "enter",
      animationTimingFunction: "arrive",
    },
    old: { mixBlendMode: "normal" },
    new: { mixBlendMode: "normal" },
  });

  const query = $derived(readListQuery(page));

  const loading = new Toggle();

  // svelte-ignore state_referenced_locally
  let search = $state(query.q ?? "");
  // svelte-ignore state_referenced_locally
  let syncedQuery = query.q;

  // Draft stays while typing. Submit and back/forward change the committed `q`.
  $effect(() => {
    if (query.q !== syncedQuery) {
      syncedQuery = query.q;
      search = query.q ?? "";
    }
  });

  const runSearch = async () => {
    loading.toggle();
    try {
      await gotoList(page, { q: search, type: "search" });
    } finally {
      loading.off();
    }
  };

  const handleSearchClick = () => runSearch();

  const handleKeydown: KeyboardEventHandler<
    HTMLInputElement | HTMLButtonElement
  > = (e) => {
    if (e.key === "Enter") {
      runSearch();
    }
  };
</script>

<div
  aria-busy={loading.isOn}
  class={grid({
    inlineSize: "full",
    gridAutoFlow: "column",
    gridTemplateColumns: "24px 1fr",
    alignItems: "baseline",
    columnGap: "2",
  })}
>
  <span
    aria-hidden="true"
    class={cx(
      searchIconVt,
      gridItem({
        color: "mutedAction",
        aspectRatio: "square",
        alignSelf: "center",
        contain: "strict",
      })
    )}
    style:view-transition-name="search-icon-loader"
  >
    {#if loading.isOn}
      <span
        aria-hidden="true"
        class={circle({
          display: "block",
          size: "5",
          animation: "spin",
          borderWidth: 2,
          borderColor: "currentColor",
          borderBottomColor: "transparent",
        })}
      ></span>
    {:else}
      <Search />
    {/if}
  </span>
  <div
    class={flex({
      align: "baseline",
      position: "relative",
      isolation: "isolate",
      inlineSize: "full",
      zIndex: 0,
    })}
  >
    <input
      class={cx(
        "peer",
        css({
          borderBottom: "borderMuted",
          fontFamily: "sansserif",
          borderBottomWidth: 2,
          borderBottomStyle: "dashed",
          backgroundColor: "transparent",
          color: "foreground",
          transitionProperty: "colors",
          transitionDuration: "tick",
          inlineSize: { base: "full", md: "[13rem]", lg: "72" },
          _placeholder: {
            color: "transparent",
          },
          _focus: { outline: "none" },
          fontSize: "xl",
        })
      )}
      id="search"
      name="search"
      onkeydown={handleKeydown}
      placeholder="Search by keyword"
      type="search"
      bind:value={search}
    />
    <span
      aria-hidden="true"
      class={css({
        transitionProperty: "opacity, scale",
        transitionDuration: "quick",
        blockSize: "2",
        inlineSize: { base: "full", md: "[13rem]", lg: "72" },
        ".peer:is(:focus, :not(:placeholder-shown)) ~ &": {
          scale: "[1]",
          opacity: "1",
        },
        transitionTimingFunction: "anticipate",

        position: "absolute",
        insetInlineStart: "0",
        insetBlockEnd: "0",
        scaleX: "0.9",
        opacity: "0",
        borderBottomWidth: 2,
        borderBottomStyle: "solid",
        borderBottomColor: "ring",
        _focus: { outline: "none" },
      })}
    ></span>
    <button
      class={css({
        fontFamily: "sansserif",
        color: {
          base: "mutedAction",
          _peerFocus: "ring",
          _peerHover: "foreground",
        },
        pointerEvents: "none",
        position: "absolute",
        _peerPlaceholderShown: { pointerEvents: "auto" },
        ".peer:is(:focus, :not(:placeholder-shown)) ~ &": {
          pointerEvents: "auto",
          color: "ring",
          insetInlineEnd: { base: "0", md: "auto" },
          translate: {
            base: "[0 100%]",
            md: "[{sizes.52} 0]",
            lg: "[{sizes.72} 0]",
          },
        },
        insetInlineStart: "0",
        fontSize: "xl",
        fontWeight: "black",
        transitionProperty: "translate",
        transitionDuration: "quick",
        // The label travels a long way into its slot: it glides, it does not
        // wind up or overshoot.
        transitionTimingFunction: "glide",
        inlineSize: "[3.75rem]",
        _focus: { outline: "none" },
        _focusVisible: {
          outlineColor: "ring",
          outlineWidth: "2px",
          outlineStyle: "solid",
        },
      })}
      onclick={handleSearchClick}
      onkeydown={handleKeydown}
      type="button"
    >
      Search
    </button>
  </div>
</div>
