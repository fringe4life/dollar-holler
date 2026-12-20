import type {
  CursorPaginatedList,
  CursorRow,
} from "#features/pagination/types.ts";
import type { CursorId } from "#lib/schemas/cursor-id.ts";
import { DEFAULT_PAGINATION_METADATA } from "../constants";
import type { ListDirection } from "../types";

interface ToPaginationParams<R, T extends CursorRow> {
  cursor: CursorId | undefined;
  direction: ListDirection;
  limit: number;
  map: (pageRows: R[]) => T[];
  rows: R[];
}

/**
 * Turns a `limit + 1` query result into items plus cursor pagination metadata.
 * Applies slice, reverse for a descending page, then `map`.
 *
 * `items` is always ascending (oldest → newest within the page), whichever way
 * the page was walked, so callers can rely on `items.at(0)` being the oldest row
 * and `items.at(-1)` the newest — the two cursor edges a list needs.
 *
 * `direction` is the direction the page walked from its cursor, not the
 * direction the list reads (see `resolveCursorListQuery`). The list reads newest
 * first, so its **next** page is further back in time: `hasNextPage` counts rows
 * older than the page, `hasPreviousPage` rows newer.
 */
export const toPagination = <R, T extends CursorRow>({
  rows,
  limit,
  cursor,
  direction,
  map,
}: ToPaginationParams<R, T>): CursorPaginatedList<T> => {
  if (rows.length === 0) {
    return {
      items: [],
      paginationMetadata: DEFAULT_PAGINATION_METADATA,
    };
  }

  const hasMoreResults = rows.length > limit;
  const pageRows = rows.slice(0, limit);
  const ordered = direction === "backward" ? [...pageRows].reverse() : pageRows;
  const items = map(ordered);

  const hasNextPage =
    direction === "backward" ? hasMoreResults : Boolean(cursor);
  const hasPreviousPage =
    direction === "backward" ? Boolean(cursor) : hasMoreResults;

  return {
    items,
    paginationMetadata: { hasNextPage, hasPreviousPage },
  };
};
