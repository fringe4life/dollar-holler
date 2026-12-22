import {
  createInsertSchema,
  createSelectSchema,
  createUpdateSchema,
} from "drizzle-orm/valibot";
import { omit, optional } from "valibot";
import { invoiceIdSchema, lineItemIdSchema } from "#lib/schemas/ids.ts";
import { lineItems } from "#lib/server/db/schema.ts";

export const lineItemInsertSchema = omit(
  createInsertSchema(lineItems, {
    id: () => optional(lineItemIdSchema),
    invoiceId: () => invoiceIdSchema,
  }),
  ["invoiceId", "userId", "createdAt", "updatedAt"]
);

const lineItemSelectSchema = omit(
  createSelectSchema(lineItems, {
    id: () => lineItemIdSchema,
    invoiceId: () => invoiceIdSchema,
  }),
  ["userId", "invoiceId"]
);

/** Invoice edit / detail line-item rows — no timestamps on the wire. */
export const lineItemEditRowSchema = omit(lineItemSelectSchema, [
  "createdAt",
  "updatedAt",
]);

export const lineItemUpdateSchema = omit(
  createUpdateSchema(lineItems, {
    id: () => optional(lineItemIdSchema),
    invoiceId: () => optional(invoiceIdSchema),
  }),
  ["createdAt", "updatedAt", "userId", "invoiceId"]
);
