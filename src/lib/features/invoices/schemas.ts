import {
  array,
  boolean,
  check,
  email,
  forward,
  isoDate,
  maxValue,
  minLength,
  minValue,
  number,
  object,
  optional,
  pipe,
  string,
} from "valibot";
import {
  clientIdSchema,
  invoiceIdSchema,
  lineItemIdSchema,
} from "#lib/schemas/ids.ts";
import { optionalZipSchema } from "#lib/utils/zip.ts";
import type { InvoiceFormLineItem } from "./types.ts";

/** One invoice line in the HTML `form()` payload. */
export const invoiceFormLineItemSchema = object({
  amount: number(),
  description: string(),
  id: optional(lineItemIdSchema),
  quantity: number(),
});

const uniquePersistedLineItemIds = check((items: InvoiceFormLineItem[]) => {
  const seen = new Set<string>();
  for (const item of items) {
    if (item.id === undefined) {
      continue;
    }
    if (seen.has(item.id)) {
      return false;
    }
    seen.add(item.id);
  }
  return true;
}, "Duplicate line item");

const invoiceFormObjectSchema = object({
  city: optional(string()),
  clientId: optional(clientIdSchema),
  discount: optional(pipe(number(), minValue(0), maxValue(100)), 0),
  dueDate: pipe(string(), isoDate()),
  email: optional(pipe(string(), email())),
  id: optional(invoiceIdSchema),
  invoiceNumber: pipe(string(), minLength(1, "Invoice number required")),
  isNewClient: optional(boolean(), false),
  issueDate: pipe(string(), isoDate()),
  lineItems: optional(
    pipe(array(invoiceFormLineItemSchema), uniquePersistedLineItemIds),
    []
  ),
  name: optional(string()),
  notes: optional(string()),
  state: optional(string()),
  street: optional(string()),
  subject: string(),
  terms: optional(string()),
  zip: optionalZipSchema,
});

/** HTML `form()` payload for create/edit invoice (strings + coerced numbers). */
export const invoiceFormSchema = pipe(
  invoiceFormObjectSchema,
  forward(
    check(
      (input) => input.isNewClient === true || Boolean(input.clientId),
      "Select a client"
    ),
    ["clientId"]
  ),
  forward(
    check(
      (input) => input.isNewClient !== true || Boolean(input.name?.trim()),
      "Client name required"
    ),
    ["name"]
  ),
  forward(
    check(
      (input) => input.isNewClient !== true || Boolean(input.email?.trim()),
      "Email required"
    ),
    ["email"]
  )
);
