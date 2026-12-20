<script lang="ts">
  import type { LineItemRowViewProps } from "#features/line-items/types.ts";
  import { formatLineItemUnitPrice } from "../utils/line-item-form";
  import { invoiceLineItemRow, invoiceLineItemRowLabel } from "../styles";
  import LineItemRowFields from "./LineItemRowFields.svelte";

  let { lineItem }: LineItemRowViewProps = $props();

  const unitPrice = $derived(
    formatLineItemUnitPrice(lineItem.amount, lineItem.quantity)
  );
</script>

<LineItemRowFields
  amountAttrs={{
    name: "amount",
    type: "text",
    value: lineItem.amount.toFixed(2),
  }}
  amountReadonly={false}
  descriptionAttrs={{
    name: "description",
    type: "text",
    value: lineItem.description,
  }}
  descriptionLabelClass={invoiceLineItemRowLabel}
  disabled
  isRequired={false}
  lineItemId={lineItem.id}
  quantityAttrs={{
    name: "quantity",
    type: "number",
    value: lineItem.quantity,
  }}
  rowClass={invoiceLineItemRow}
  unitPriceAttrs={{ type: "text", value: unitPrice }}
/>
