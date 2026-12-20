import type { CursorId } from "#lib/schemas/cursor-id.ts";
import { andFilters } from "./base-filter";
import type { ListDirection } from "../types";

type CursorListQueryResolved = {
  /** Which way the page extends from its cursor. The first page walks backward. */
  direction: ListDirection;
  orderBy: { id: "asc" | "desc" };
  where: Record<string, unknown>;
};

const mergeBaseAndCursor = (
  baseWhere: Record<string, unknown> | undefined,
  cursor: CursorId,
  direction: "forward" | "backward"
): Record<string, unknown> => {
  const cursorWhere =
    direction === "forward" ? { id: { gt: cursor } } : { id: { lt: cursor } };
  return andFilters(baseWhere, cursorWhere);
};

/**
 * Keyset window over the single monotonic `id` column.
 *
 * Ids are ULIDs, so document order is creation order — that is the whole reason
 * there is no compound `(date, id)` index to sort by a displayed date.
 *
 * `direction` is the direction the page **walks from its cursor**, not the
 * direction the list reads:
 *
 * - `forward` — `id > cursor`, ascending: the rows immediately **newer**.
 * - `backward` — `id < cursor`, descending: the rows immediately **older**.
 * - no cursor — the first page, which is the **newest** rows. It is read
 *   descending from the top of the list, i.e. a backward page with no bound, so
 *   `toPagination` turns it ascending like every other backward page.
 *
 * @param _idColumn — retained for call-site compatibility; the cursor is `id`.
 */
export const resolveCursorListQuery = <TBase extends Record<string, unknown>>(
  baseWhere: TBase | undefined,
  cursor: CursorId | undefined,
  direction: ListDirection | undefined = "forward",
  _idColumn?: unknown
): CursorListQueryResolved => {
  if (cursor === undefined) {
    return {
      direction: "backward",
      orderBy: { id: "desc" },
      where: andFilters(baseWhere),
    };
  }

  if (direction === "backward") {
    return {
      direction: "backward",
      orderBy: { id: "desc" },
      where: mergeBaseAndCursor(baseWhere, cursor, "backward"),
    };
  }

  return {
    direction: "forward",
    orderBy: { id: "asc" },
    where: mergeBaseAndCursor(baseWhere, cursor, "forward"),
  };
};
