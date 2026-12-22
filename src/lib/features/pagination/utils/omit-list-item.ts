import type { Ulid } from "#lib/schemas/ids.ts";
import type { CursorPaginatedList, CursorRow } from "../types";

export const omitListItem = <T extends CursorRow>(
  list: CursorPaginatedList<T>,
  id: Ulid
): CursorPaginatedList<T> => ({
  ...list,
  items: list.items.filter((item) => item.id !== id),
});
