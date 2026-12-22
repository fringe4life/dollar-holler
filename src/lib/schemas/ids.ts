import { brand, pipe, regex, string, type InferOutput } from "valibot";
import { ULID_PATTERN } from "#lib/schemas/ulid.ts";

/**
 * Format brand: canonical uppercase Crockford ULID.
 * Valibot's `ulid()` action allows lowercase (`ULID_REGEX`); SQLite binary
 * collation sorts `a` after `Z`, so list cursors keep {@link ULID_PATTERN}.
 */
export const ulidSchema = pipe(
  string(),
  regex(ULID_PATTERN, "Invalid ULID"),
  brand("Ulid")
);

export type Ulid = InferOutput<typeof ulidSchema>;

export const clientIdSchema = pipe(ulidSchema, brand("ClientId"));
export type ClientId = InferOutput<typeof clientIdSchema>;

export const invoiceIdSchema = pipe(ulidSchema, brand("InvoiceId"));
export type InvoiceId = InferOutput<typeof invoiceIdSchema>;

export const lineItemIdSchema = pipe(ulidSchema, brand("LineItemId"));
export type LineItemId = InferOutput<typeof lineItemIdSchema>;

/**
 * Better Auth `user.id`. This app mints it with `generateId: createId(userIdSchema)`,
 * so the ULID predicate is sound. Parse at the session seam — never cast.
 */
export const userIdSchema = pipe(ulidSchema, brand("UserId"));
export type UserId = InferOutput<typeof userIdSchema>;
