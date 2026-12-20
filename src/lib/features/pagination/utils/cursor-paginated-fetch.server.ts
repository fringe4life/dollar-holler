import type {
  CursorPaginatedList,
  CursorRow,
  PaginationSearchParams,
} from "#features/pagination/types.ts";
import { resolveCursorListQuery } from "#features/pagination/utils/cursor-list-query.server.ts";
import { toPagination } from "#features/pagination/utils/to-pagination.server.ts";

export interface FetchPageArgs {
  limit: number;
  orderBy: { id: "asc" | "desc" };
  where: Record<string, unknown>;
}

interface FetchCursorPaginatedListParams<
  R,
  T extends CursorRow,
  TBase extends Record<string, unknown> = Record<string, unknown>,
> {
  baseWhere: TBase | undefined;
  fetchPage: (args: FetchPageArgs) => Promise<R[]>;
  idColumn?: unknown;
  input: PaginationSearchParams;
  map: (rows: R[]) => T[];
}

/**
 * Resolves the keyset window for the requested page, runs `fetchPage` with
 * `limit + 1` (so "is there another page" needs no second query), then
 * `toPagination`.
 *
 * A page with no cursor is the first page, and the first page is the newest
 * rows: the window walks backward from the top of the list. See
 * `resolveCursorListQuery` for why.
 */
export const fetchCursorPaginatedList = async <
  R,
  T extends CursorRow,
  TBase extends Record<string, unknown> = Record<string, unknown>,
>({
  input,
  baseWhere,
  idColumn,
  map,
  fetchPage,
}: FetchCursorPaginatedListParams<R, T, TBase>): Promise<
  CursorPaginatedList<T>
> => {
  const { cursor, direction, limit } = input;
  const plan = resolveCursorListQuery(baseWhere, cursor, direction, idColumn);

  const rows = await fetchPage({
    limit: limit + 1,
    orderBy: plan.orderBy,
    where: plan.where,
  });

  return toPagination({
    cursor,
    direction: plan.direction,
    limit,
    map,
    rows,
  });
};
