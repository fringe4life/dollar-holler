<script lang="ts">
  import { css } from "#styled-system/css/css.js";
  import { cx } from "#styled-system/css/cx.js";
  import { cq, gridItem } from "#styled-system/patterns/index.js";
  import type { FormEventHandler } from "svelte/elements";
  import type { LineItemRowsProps } from "#features/line-items/types.ts";
  import CircledAmount from "#lib/components/primitives/CircledAmount.svelte";
  import Button from "#lib/components/primitives/button/button.svelte";
  import { money } from "#lib/components/primitives/money/money.ts";
  import { formatDollars, sumLineItems } from "#lib/utils/moneyHelpers.ts";
  import {
    invoiceLineItemDiscount,
    invoiceLineItemDiscountEditable,
    invoiceLineItemHeader,
    invoiceLineItemSubtotal,
    invoiceLineItemSubtotalEditable,
    invoiceLineItemTable,
    invoiceLineItemTableEditable,
    invoiceLineItemTotal,
    LINE_ITEM_TIER,
  } from "../styles";
  import { lineItemFieldRecipe } from "./LineItemRecipe";
  import LineItemRowEdit from "./LineItemRowEdit.svelte";
  import LineItemRowView from "./LineItemRowView.svelte";

  let props: LineItemRowsProps = $props();

  const isEditable = $derived(props.mode !== "view");

  let subTotal = $derived<number>(sumLineItems(props.lineItems));

  let discountAmount = $derived<number>(
    sumLineItems(props.lineItems) * (props.discount ? props.discount / 100 : 0)
  );

  let total = $derived.by<string>(() => {
    let final = Number(subTotal) - Number(discountAmount);
    return formatDollars(final);
  });

  const onDiscountInput: FormEventHandler<HTMLInputElement> = (e) => {
    if (props.mode === "view") {
      return;
    }
    props.setDiscount(Number(e.currentTarget.value));
  };

  /* The table's tier is its own width, so the container sits outside the grid:
     a container query resolves against an ancestor, never the querying element. */
  const lineItemContainer = cq({ name: "lineItem" });

  /* Shown exactly when a row is tabular: same tier, same reason. */
  const lineItemHeaders = css({
    color: "foreground",
    display: { _print: "block", [LINE_ITEM_TIER]: "block", base: "none" },
  });

  const discountStyles = lineItemFieldRecipe({
    align: "right",
    inputType: "number",
  });
</script>

<div class={lineItemContainer}>
  <div class={isEditable ? invoiceLineItemTableEditable : invoiceLineItemTable}>
    <div class={invoiceLineItemHeader}>
      <div class={cx(lineItemHeaders, gridItem({ gridArea: "description" }))}>
        Description
      </div>
      <div
        class={cx(
          lineItemHeaders,
          gridItem({ gridArea: "unitPrice" }),
          css({ textAlign: "right" })
        )}
      >
        Unit price
      </div>
      <div
        class={cx(
          lineItemHeaders,
          gridItem({ gridArea: "quantity" }),
          css({ textAlign: "center" })
        )}
      >
        Qty
      </div>
      <div
        class={cx(
          lineItemHeaders,
          gridItem({ gridArea: "amount" }),
          css({ textAlign: "right" })
        )}
      >
        Amount
      </div>
    </div>

    {#if props.lineItems}
      {#each props.lineItems as lineItem, index (lineItem.id)}
        {#if props.mode === "view"}
          <LineItemRowView {lineItem} />
        {:else}
          <LineItemRowEdit
            canDelete={index !== 0}
            fieldAttrs={props.lineItemFieldAttrs(index)}
            isRequired={index === 0}
            {lineItem}
            removeLineItem={props.removeLineItem}
            updateLineItem={props.updateLineItem}
          />
        {/if}
      {/each}
    {/if}

    <div
      class={isEditable
        ? invoiceLineItemSubtotalEditable
        : invoiceLineItemSubtotal}
    >
      <div
        class={gridItem({
          display: { _print: "none" },
          gridArea: "addLineItem",
        })}
      >
        {#if props.mode !== "view"}
          <Button onclick={props.addLineItem} variant="textOnly">
            + Line Item
          </Button>
        {/if}
      </div>
      <div
        class={gridItem({
          color: "textMuted",
          fontWeight: "bold",
          gridArea: "subtotal",
          paddingBlock: "5",
          textAlign: "right",
        })}
      >
        Subtotal
      </div>
      <div
        class={cx(
          money(),
          gridItem({
            gridArea: "amount",
            paddingBlock: "5",
            textAlign: "right",
          })
        )}
      >
        {formatDollars(subTotal)}
      </div>
    </div>

    <div
      class={isEditable
        ? invoiceLineItemDiscountEditable
        : invoiceLineItemDiscount}
    >
      <p
        class={gridItem({
          color: "textMuted",
          fontWeight: "bold",
          gridArea: "discountLabel",
          paddingBlock: "5",
          textAlign: "right",
        })}
      >
        Discount
      </p>
      <div
        class={gridItem({ gridArea: "discountInput", position: "relative" })}
      >
        <input
          class={cx(discountStyles.input, css({ paddingInlineEnd: "3" }))}
          disabled={!isEditable}
          max="100"
          min="0"
          oninput={props.mode === "view" ? undefined : onDiscountInput}
          {...props.mode === "view"
            ? { name: "discount", type: "number", value: props.discount }
            : {
                ...props.discountAttrs,
                "aria-describedby": props.discountErrorId,
                id: "discount",
              }}
        />
        <span
          class={css({
            insetBlockStart: "2",
            insetInlineEnd: "0",
            position: "absolute",
          })}
        >
          %
        </span>
      </div>
      <div
        class={cx(
          money(),
          gridItem({
            gridArea: "amount",
            paddingBlock: "5",
            textAlign: "right",
          })
        )}
      >
        {formatDollars(discountAmount)}
      </div>
    </div>

    <div class={invoiceLineItemTotal}>
      <div class={gridItem({ gridColumn: "1 / -1" })}>
        <CircledAmount amount={total} label="Total." />
      </div>
    </div>
  </div>
</div>
