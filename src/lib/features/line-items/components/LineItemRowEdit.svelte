<script lang="ts">
  import { css } from "#styled-system/css/css.js";
  import { cx } from "#styled-system/css/cx.js";
  import type { FocusEventHandler, FormEventHandler } from "svelte/elements";
  import type {
    LineItemRowEditProps,
    LineItemUpdate,
  } from "#features/line-items/types.ts";
  import Shredder from "#lib/components/primitives/icons/Shredder.svelte";
  import Button from "#lib/components/primitives/button/button.svelte";
  import { formatLineItemUnitPrice } from "../utils/line-item-form";
  import {
    invoiceLineItemRowEditable,
    invoiceLineItemRowLabelWithAction,
    LINE_ITEM_TIER,
  } from "../styles";
  import LineItemRowFields from "./LineItemRowFields.svelte";

  let {
    canDelete,
    fieldAttrs,
    isRequired,
    lineItem,
    removeLineItem,
    updateLineItem,
  }: LineItemRowEditProps = $props();

  const quantity = $derived(lineItem.quantity);

  let unitPrice = $derived(formatLineItemUnitPrice(lineItem.amount, quantity));

  function patch(update: LineItemUpdate) {
    updateLineItem(lineItem.id, update);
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

  /* `size="icon"` drops the button's default 20px horizontal padding — with it,
     a 40px cell left the 24px glyph nothing and it collapsed to zero width.
     The target is set with `min-inline-size` rather than `inline-size` because
     the size variant already declares `inline-size`, and two values for one
     property resolve by sheet order, not by class order. It fills the tabular
     column and stays square where the column is the button's own size. */
  const trashButton = css({
    blockSize: "10",
    minInlineSize: { base: "10", [LINE_ITEM_TIER]: "full" },
  });
</script>

{#snippet trash()}
  <Button
    class={cx("group", trashButton)}
    onclick={() => removeLineItem(lineItem.id)}
    size="icon"
    variant="ghost"
  >
    <Shredder />
  </Button>
{/snippet}

<LineItemRowFields
  amountAttrs={fieldAttrs.amount}
  amountReadonly
  descriptionAttrs={fieldAttrs.description}
  descriptionLabelClass={invoiceLineItemRowLabelWithAction}
  descriptionOnInput={onDescriptionInput}
  disabled={false}
  hiddenIdAttrs={fieldAttrs.id}
  {isRequired}
  lineItemId={lineItem.id}
  quantityAttrs={fieldAttrs.quantity}
  quantityOnInput={onQuantityInput}
  rowClass={invoiceLineItemRowEditable}
  trash={canDelete ? trash : undefined}
  unitPriceAttrs={{
    min: "0",
    onblur: formatUnitPrice,
    oninput: onUnitPriceInput,
    step: "0.01",
    type: "number",
    value: unitPrice,
  }}
/>
