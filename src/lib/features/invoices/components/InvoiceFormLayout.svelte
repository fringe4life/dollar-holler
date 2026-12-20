<script lang="ts">
  import { css } from "#styled-system/css/css.js";
  import { cx } from "#styled-system/css/cx.js";
  import { grid, gridItem } from "#styled-system/patterns/index.js";
  import { slide } from "svelte/transition";
  import type {
    ClientInsert,
    ClientPickerOption,
  } from "#features/clients/types.ts";
  import { saveInvoice } from "#features/invoices/invoices.remote.ts";
  import LineItemRows from "#features/line-items/components/LineItemRows.svelte";
  import type {
    Key,
    LineItemEditRow,
    LineItemFormFieldAttrs,
    LineItemUpdate,
    NewLineItemWithId,
  } from "#features/line-items/types.ts";
  import FormField from "#lib/components/patterns/form/FormField.svelte";
  import HighlightedTextarea from "#lib/components/patterns/form/HighlightedTextarea.svelte";
  import States from "#lib/components/patterns/States.svelte";
  import Input from "#lib/components/primitives/input/Input.svelte";
  import type { BitsButton } from "#lib/types.ts";
  import { today } from "#lib/utils/dateHelpers.ts";
  import { zipInputAttrs } from "#lib/utils/zip.ts";
  import type { NewInvoice } from "../types";
  import {
    lineItemFormFieldValues,
    lineItemHiddenIdAttrs,
  } from "../utils/invoice-form-line-items";
  import ClientField from "./ClientField.svelte";

  interface InvoiceFormLayoutProps {
    addLineItem: BitsButton;
    clientOptions: ClientPickerOption[];
    invoice: NewInvoice;
    isNewClient: boolean;
    lineItems: Array<NewLineItemWithId | LineItemEditRow>;
    mode: "create" | "edit";
    newClient: ClientInsert;
  }

  let {
    invoice = $bindable(),
    lineItems = $bindable(),
    isNewClient = $bindable(),
    newClient = $bindable(),
    mode,
    addLineItem,
    clientOptions,
  }: InvoiceFormLayoutProps = $props();

  const removeLineItem = (id: Key) => {
    const index = lineItems.findIndex((item) => item.id === id);
    if (index !== -1) {
      lineItems.splice(index, 1);
    }
  };

  const updateLineItem = (id: Key, patch: LineItemUpdate) => {
    const index = lineItems.findIndex((item) => item.id === id);
    if (index !== -1) {
      lineItems[index] = { ...lineItems[index], ...patch };
    }
  };

  const setDiscount = (value: number) => {
    invoice = { ...invoice, discount: value };
  };

  const lineItemFieldAttrs = (index: number): LineItemFormFieldAttrs => {
    const row = saveInvoice.fields.lineItems[index];
    const values = lineItemFormFieldValues(lineItems[index]);
    return {
      amount: row.amount.as("number", values.amount),
      description: row.description.as("text", values.description),
      quantity: row.quantity.as("number", values.quantity),
      ...lineItemHiddenIdAttrs(values.persistedId, (id) =>
        row.id.as("hidden", id)
      ),
    };
  };
</script>

<div
  class={grid({
    alignItems: "start",
    columns: 6,
    columnGap: { base: "2", md: "5" },
  })}
>
  <ClientField {clientOptions} bind:invoice bind:isNewClient bind:newClient />

  <FormField
    class={gridItem({
      order: { base: -1, sm: 0 },
      gridColumn: { base: "1 / -1", sm: "span 2" },
    })}
    forId="invoiceNumber"
    issues={saveInvoice.fields.invoiceNumber.issues()}
    label="InvoiceNumber"
  >
    {#snippet children({ errorId })}
      <Input
        id="invoiceNumber"
        required
        type="text"
        aria-describedby={errorId}
        {...saveInvoice.fields.invoiceNumber.as("text", invoice.invoiceNumber)}
      />
    {/snippet}
  </FormField>

  {#if isNewClient}
    <div
      class={cx(
        grid({
          alignItems: "start",
          columnGap: { base: "2", md: "5" },
          columns: { base: 1, sm: 3 },
          gridTemplateAreas: {
            base: '"email" "street" "city" "state" "zip"',
            sm: '"email email email" "street street street" "city state zip"',
          },
        }),
        gridItem({ gridColumn: "1 / -1" })
      )}
      transition:slide
    >
      <FormField
        class={gridItem({ gridArea: "email" })}
        forId="email"
        issues={saveInvoice.fields.email.issues()}
        label="Client's Email"
      >
        {#snippet children({ errorId })}
          <Input
            id="email"
            required={isNewClient}
            aria-describedby={errorId}
            {...saveInvoice.fields.email.as("email", newClient.email)}
          />
        {/snippet}
      </FormField>

      <FormField
        class={gridItem({ gridArea: "street" })}
        forId="street"
        issues={saveInvoice.fields.street.issues()}
        label="Street"
      >
        {#snippet children({ errorId })}
          <Input
            id="street"
            type="text"
            aria-describedby={errorId}
            {...saveInvoice.fields.street.as("text", newClient.street)}
          />
        {/snippet}
      </FormField>

      <FormField
        class={gridItem({ gridArea: "city" })}
        forId="city"
        issues={saveInvoice.fields.city.issues()}
        label="City"
      >
        {#snippet children({ errorId })}
          <Input
            id="city"
            type="text"
            aria-describedby={errorId}
            {...saveInvoice.fields.city.as("text", newClient.city)}
          />
        {/snippet}
      </FormField>

      <FormField
        class={gridItem({ gridArea: "state" })}
        forId="state"
        issues={saveInvoice.fields.state.issues()}
        label="State"
      >
        {#snippet children({ errorId })}
          <States
            aria-describedby={errorId}
            {...saveInvoice.fields.state.as("text", newClient.state)}
          />
        {/snippet}
      </FormField>

      <FormField
        class={gridItem({ gridArea: "zip" })}
        forId="zipCode"
        issues={saveInvoice.fields.zip.issues()}
        label="Zip Code"
      >
        {#snippet children({ errorId })}
          <Input
            id="zipCode"
            type="text"
            aria-describedby={errorId}
            {...zipInputAttrs}
            {...saveInvoice.fields.zip.as("text", newClient.zip)}
          />
        {/snippet}
      </FormField>
    </div>
  {/if}

  <FormField
    class={gridItem({ gridColumn: { base: "1 / -1", md: "span 2" } })}
    forId="dueDate"
    issues={saveInvoice.fields.dueDate.issues()}
    label="Due Date"
  >
    {#snippet children({ errorId })}
      <Input
        id="dueDate"
        min={today}
        required
        aria-describedby={errorId}
        {...saveInvoice.fields.dueDate.as("date", invoice.dueDate)}
      />
    {/snippet}
  </FormField>

  <FormField
    class={gridItem({
      gridColumn: { base: "1 / -1", md: "5 / 7" },
    })}
    forId="issueDate"
    issues={saveInvoice.fields.issueDate.issues()}
    label="Issue Date"
  >
    {#snippet children({ errorId })}
      <Input
        id="issueDate"
        min={today}
        aria-describedby={errorId}
        {...saveInvoice.fields.issueDate.as("date", invoice.issueDate)}
      />
    {/snippet}
  </FormField>

  <FormField
    class={gridItem({ gridColumn: "1 / -1" })}
    forId="subject"
    issues={saveInvoice.fields.subject.issues()}
    label="Subject"
  >
    {#snippet children({ errorId })}
      <Input
        id="subject"
        type="text"
        aria-describedby={errorId}
        {...saveInvoice.fields.subject.as("text", invoice.subject)}
      />
    {/snippet}
  </FormField>

  <FormField
    class={gridItem({ gridColumn: "1 / -1" })}
    forId="discount"
    issues={saveInvoice.fields.discount.issues()}
  >
    {#snippet children({ errorId })}
      <LineItemRows
        {addLineItem}
        discount={invoice.discount}
        discountAttrs={saveInvoice.fields.discount.as(
          "number",
          invoice.discount
        )}
        discountErrorId={errorId}
        {lineItemFieldAttrs}
        {lineItems}
        {mode}
        {removeLineItem}
        {setDiscount}
        {updateLineItem}
      />
    {/snippet}
  </FormField>
  <FormField
    class={cx(gridItem({ gridColumn: "1 / -1" }), css({ marginBlockEnd: "0" }))}
    issues={saveInvoice.fields.lineItems.allIssues()}
  />

  <FormField
    class={gridItem({ gridColumn: "1 / -1" })}
    forId="notes"
    issues={saveInvoice.fields.notes.issues()}
    label="Notes"
  >
    {#snippet children({ errorId })}
      <HighlightedTextarea
        id="notes"
        aria-describedby={errorId}
        {...saveInvoice.fields.notes.as("text", invoice.notes ?? "")}
      />
    {/snippet}
    {#snippet hint()}
      <span class={css({ fontWeight: "normal" })}>
        (optional, displayed on invoice)
      </span>
    {/snippet}
  </FormField>

  <FormField
    class={gridItem({ gridColumn: "1 / -1" })}
    forId="terms"
    issues={saveInvoice.fields.terms.issues()}
    label="Terms"
  >
    {#snippet children({ errorId })}
      <HighlightedTextarea
        id="terms"
        aria-describedby={errorId}
        {...saveInvoice.fields.terms.as("text", invoice.terms ?? "")}
      />
    {/snippet}
    {#snippet hint()}
      <p class={css({ fontSize: "xs", color: "textMuted" })}>
        Formatting tips: <strong>**bold**</strong>, <em>*italic*</em>,
        [link](https://example.com)
      </p>
    {/snippet}
  </FormField>
</div>
