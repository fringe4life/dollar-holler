import { boolean, object, optional, picklist, string } from "valibot";
import { ulidSchema } from "#lib/schemas/ids.ts";

/**
 * Pagination metadata for cursor-paginated lists.
 *
 * `hasNextPage` / `hasPreviousPage` are positions in reading order, and the list
 * reads newest first: the next page holds older rows, the previous page newer
 * ones.
 */
export const paginationMetadataSchema = object({
  hasNextPage: boolean(),
  hasPreviousPage: boolean(),
});

export const listDirectionSchema = picklist(["forward", "backward"]);

/** Normalized list query for remote `query` arguments (numeric `limit`). */
export const listQuerySchema = object({
  cursor: optional(ulidSchema),
  direction: optional(listDirectionSchema),
  limit: picklist([10, 25, 50]),
  q: optional(string()),
});
