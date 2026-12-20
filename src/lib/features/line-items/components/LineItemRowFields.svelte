<script lang="ts">
  import { cx } from "#styled-system/css/cx.js";
  import { gridItem } from "#styled-system/patterns/index.js";
  import type { Snippet } from "svelte";
  import type { FormEventHandler, HTMLInputAttributes } from "svelte/elements";
  import type { Key } from "#features/line-items/types.ts";
  import { money } from "#lib/components/primitives/money/money.ts";
  import { LINE_ITEM_TIER } from "../styles";
  import { lineItemFieldRecipe } from "./LineItemRecipe";

  interface LineItemRowFieldsProps {
    amountAttrs: HTMLInputAttributes;
    amountReadonly: boolean;
    descriptionAttrs: HTMLInputAttributes;
    descriptionLabelClass: string;
    descriptionOnInput?: FormEventHandler<HTMLInputElement>;
    disabled: boolean;
    hiddenIdAttrs?: HTMLInputAttributes;
    isRequired: boolean;
    lineItemId: Key;
    quantityAttrs: HTMLInputAttributes;
    quantityOnInput?: FormEventHandler<HTMLInputElement>;
    rowClass: string;
    trash?: Snippet;
    unitPriceAttrs: HTMLInputAttributes;
  }

  let {
    amountAttrs,
    amountReadonly,
    descriptionAttrs,
    descriptionLabelClass,
    descriptionOnInput,
    disabled,
    hiddenIdAttrs,
    isRequired,
    lineItemId,
    quantityAttrs,
    quantityOnInput,
    rowClass,
    trash,
    unitPriceAttrs,
  }: LineItemRowFieldsProps = $props();

  const descriptionStyles = lineItemFieldRecipe({
    align: "left",
    inputType: "text",
  });
  const qtyStyles = lineItemFieldRecipe({
    align: "center",
    inputType: "number",
  });
  const priceStyles = lineItemFieldRecipe({
    align: "right",
    inputType: "number",
  });
  const amountStyles = lineItemFieldRecipe({
    align: "right",
    inputType: "text",
  });

  /* Tabular, the cell is the column the table reserved for it. Stacked there is
     no column: it shares the description's area and sits in its first row, which
     is the label line — the label at the start, the action at the far end. It is
     a grid item rather than an absolutely positioned one because insets resolve
     against the row's padding box, which put it a padding step above the line it
     belongs to. */
  const trashCell = gridItem({
    alignSelf: { base: "start", [LINE_ITEM_TIER]: "center" },
    gridArea: { base: "description", [LINE_ITEM_TIER]: "trash" },
    justifySelf: { base: "end", [LINE_ITEM_TIER]: "stretch" },
    /* The description's cell is positioned, so it paints above a static sibling
       and its label — which spans the line — swallowed the click and focused the
       input. A grid item with a z-index of its own paints above it, and stays
       above whatever the cell does later. */
    zIndex: "1",
  });
</script>

<div class={rowClass}>
  {#if hiddenIdAttrs}
    <input {...hiddenIdAttrs} />
  {/if}
  <div class={gridItem({ gridArea: "description", position: "relative" })}>
    <label class={descriptionLabelClass} for="description-{lineItemId}">
      Description
    </label>
    <input
      class={descriptionStyles.input}
      {disabled}
      id="description-{lineItemId}"
      oninput={descriptionOnInput}
      required={isRequired}
      {...descriptionAttrs}
    />
  </div>

  <div class={gridItem({ position: "relative", gridArea: "unitPrice" })}>
    <label class={priceStyles.label} for="unitPrice-{lineItemId}">
      Unit Price
    </label>
    <input
      class={cx(priceStyles.input, money())}
      {disabled}
      id="unitPrice-{lineItemId}"
      required={isRequired}
      {...unitPriceAttrs}
    />
  </div>
  <div class={gridItem({ gridArea: "quantity", position: "relative" })}>
    <label class={qtyStyles.label} for="quantity-{lineItemId}">Qty</label>
    <input
      class={qtyStyles.input}
      {disabled}
      id="quantity-{lineItemId}"
      min="0"
      oninput={quantityOnInput}
      required={isRequired}
      {...quantityAttrs}
    />
  </div>
  <div class={gridItem({ gridArea: "amount" })}>
    <label class={amountStyles.label} for="amount-{lineItemId}">Amount</label>
    <input
      class={cx(amountStyles.input, money())}
      {disabled}
      id="amount-{lineItemId}"
      readonly={amountReadonly}
      {...amountAttrs}
    />
  </div>

  {#if trash}
    <div class={trashCell}>{@render trash()}</div>
  {/if}
</div>
