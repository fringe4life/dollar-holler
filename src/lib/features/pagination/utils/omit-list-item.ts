import type { CursorPaginatedList, CursorRow } from "../types";

export const omitListItem = <T extends CursorRow>(
  list: CursorPaginatedList<T>,
  id: T["id"]
): CursorPaginatedList<T> => ({
  ...list,
  items: list.items.filter((item) => item.id !== id),
});
