<script lang="ts">
  import { css } from "#styled-system/css/css.js";
  import { cx } from "#styled-system/css/cx.js";
  import { gridItem } from "#styled-system/patterns/index.js";
  import type { FocusEventHandler, FormEventHandler } from "svelte/elements";
  import type {
    LineItemRowProps,
    LineItemUpdate,
  } from "#features/line-items/types.ts";
  import Shredder from "#lib/components/primitives/icons/Shredder.svelte";
  import Button from "#lib/components/primitives/button/button.svelte";
  import { money } from "#lib/components/primitives/money/money.ts";
  import { formatLineItemUnitPrice } from "../utils/line-item-form";
  import { invoiceLineItem } from "../styles";
  import { lineItemFieldRecipe } from "./LineItemRecipe";

  let props: LineItemRowProps = $props();

  const isEditable = $derived(props.mode !== "view");
  const quantity = $derived(props.lineItem.quantity);

  const displayUnitPrice = $derived(
    formatLineItemUnitPrice(props.lineItem.amount, quantity)
  );

  let unitPrice = $derived(
    formatLineItemUnitPrice(props.lineItem.amount, quantity)
  );

  function patch(update: LineItemUpdate) {
    if (props.mode === "view") {
      return;
    }
    props.updateLineItem(props.lineItem.id, update);
  }

  const onDescriptionInput: FormEventHandler<HTMLInputElement> = (e) => {
    patch({ description: e.currentTarget.value });
  };

  const onQuantityInput: FormEventHandler<HTMLInputElement> = (e) => {
    const q = Number(e.currentTarget.value);
    patch({
      amount: q * Number(unitPrice),
      quantity: q,
    });
  };

  const onUnitPriceInput: FormEventHandler<HTMLInputElement> = (e) => {
    unitPrice = e.currentTarget.value;
    patch({
      amount: quantity * Number(unitPrice),
    });
  };

  const formatUnitPrice: FocusEventHandler<HTMLInputElement> = () => {
    unitPrice = Number(unitPrice).toFixed(2);
    patch({
      amount: quantity * Number(unitPrice),
    });
  };

  const lineItemLabel = css({
    display: { _print: "none", base: "block", sm: "none" },
  });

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
</script>

<div
  class={cx(
    invoiceLineItem,
    css({
      borderColor: "borderSubtle",
      borderBottomWidth: 2,
      paddingBlock: { base: 4, sm: 2 },
    })
  )}
>
  {#if props.mode !== "view" && props.fieldAttrs.id}
    <input {...props.fieldAttrs.id} />
  {/if}
  <div class={gridItem({ gridArea: "description", position: "relative" })}>
    <label class={lineItemLabel} for="description-{props.lineItem.id}">
      Description
    </label>
    <input
      class={descriptionStyles.input}
      disabled={!isEditable}
      id="description-{props.lineItem.id}"
      oninput={isEditable ? onDescriptionInput : undefined}
      required={props.isRequired}
      {...props.mode === "view"
        ? {
            name: "description",
            type: "text",
            value: props.lineItem.description,
          }
        : props.fieldAttrs.description}
    />
  </div>

  <div class={gridItem({ position: "relative", gridArea: "unitPrice" })}>
    <label class={priceStyles.label} for="unitPrice-{props.lineItem.id}">
      Unit Price
    </label>
    <input
      class={cx(priceStyles.input, money())}
      disabled={!isEditable}
      id="unitPrice-{props.lineItem.id}"
      min={isEditable ? "0" : undefined}
      onblur={isEditable ? formatUnitPrice : undefined}
      oninput={isEditable ? onUnitPriceInput : undefined}
      required={props.isRequired}
      step={isEditable ? "0.01" : undefined}
      type={isEditable ? "number" : "text"}
      value={isEditable ? unitPrice : displayUnitPrice}
    />
  </div>
  <div class={gridItem({ gridArea: "quantity", position: "relative" })}>
    <label class={qtyStyles.label} for="quantity-{props.lineItem.id}">
      Qty
    </label>
    <input
      class={qtyStyles.input}
      disabled={!isEditable}
      id="quantity-{props.lineItem.id}"
      min="0"
      oninput={isEditable ? onQuantityInput : undefined}
      required={props.isRequired}
      {...props.mode === "view"
        ? {
            name: "quantity",
            type: "number",
            value: props.lineItem.quantity,
          }
        : props.fieldAttrs.quantity}
    />
  </div>
  <div class={gridItem({ gridArea: "amount" })}>
    <label class={amountStyles.label} for="amount-{props.lineItem.id}">
      Amount
    </label>
    <input
      class={cx(amountStyles.input, money())}
      disabled={props.mode === "view"}
      id="amount-{props.lineItem.id}"
      readonly={isEditable}
      {...props.mode === "view"
        ? {
            name: "amount",
            type: "text",
            value: props.lineItem.amount.toFixed(2),
          }
        : props.fieldAttrs.amount}
    />
  </div>

  <div
    class={gridItem({
      gridArea: "trash",
      placeSelf: "center",
      position: { base: "absolute", sm: "static" },
      insetInlineEnd: "0",
      insetBlockStart: "0",
    })}
  >
    {#if props.canDelete && isEditable}
      <Button
        class={cx(
          "group",
          css({
            textAlign: "center",
            blockSize: "10",
            inlineSize: "full",
          })
        )}
        onclick={() => {
          if (props.mode !== "view") {
            props.removeLineItem(props.lineItem.id);
          }
        }}
        variant="ghost"
      >
        <Shredder />
      </Button>
    {/if}
  </div>
</div>
