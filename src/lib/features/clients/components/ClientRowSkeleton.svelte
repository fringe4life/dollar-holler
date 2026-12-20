<script lang="ts">
  import { css } from "#styled-system/css/css.js";
  import { cx } from "#styled-system/css/cx.js";
  import Skeleton from "#lib/components/primitives/skeleton/skeleton.svelte";
  import {
    rowActionButtonGroup,
    rowActionLabel,
    rowActionRail,
    tableRowBase,
    tableRowFrame,
  } from "#lib/styles.ts";
  import {
    clientBalance,
    clientName,
    clientReceived,
    clientRow,
    clientStatus,
    clientSwipeHint,
  } from "../styles";
</script>

<!-- Same two boxes as `ClientRow`: the subgrid frame, then the card's front. -->
<div class={tableRowFrame}>
  <div class={cx(clientRow, tableRowBase)}>
    <div class={clientName}>
      <Skeleton class={css({ blockSize: "5", inlineSize: "28" })} />
    </div>
    <div class={clientStatus}>
      <Skeleton class={css({ blockSize: "5", inlineSize: "16" })} />
    </div>
    <div class={clientReceived}>
      <Skeleton class={css({ blockSize: "4", inlineSize: "20" })} />
    </div>
    <div class={clientBalance}>
      <Skeleton class={css({ blockSize: "4", inlineSize: "16" })} />
    </div>
    <div class={clientSwipeHint}>
      <Skeleton class={css({ blockSize: "2.5", inlineSize: "28" })} />
      <Skeleton class={css({ blockSize: "2.5", inlineSize: "[4.5rem]" })} />
    </div>
    <div class={cx(rowActionRail, css({ pointerEvents: "none" }))}>
      <span class={rowActionLabel}>Actions</span>
      <div class={rowActionButtonGroup}>
        <Skeleton class={css({ blockSize: "8", inlineSize: "14" })} />
        <Skeleton class={css({ blockSize: "8", inlineSize: "14" })} />
        <Skeleton class={css({ blockSize: "8", inlineSize: "14" })} />
      </div>
    </div>
  </div>
</div>
