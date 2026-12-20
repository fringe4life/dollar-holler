import { describe, expect, it } from "bun:test";
import type { CursorRow } from "#features/pagination/types.ts";
import type { CursorId } from "#lib/schemas/cursor-id.ts";
import { DEFAULT_PAGINATION_METADATA } from "../constants";
import { tryParseCursorId } from "./parse-cursor-id";
import { toPagination } from "./to-pagination.server";

const BASE_ULID = "01ARYZ6S41TSV4RRFFQ69G5F";

const cursorId = (n: number): CursorId => {
  const parsed = tryParseCursorId(`${BASE_ULID}${String(n).padStart(2, "0")}`);
  if (parsed === false) {
    throw new Error(`fixture cursor ${n} is not a ULID`);
  }
  return parsed;
};

const CURSOR = cursorId(90);

/** `n` stands in for creation order: higher is newer. */
interface Row extends CursorRow {
  n: number;
}

const rows = (ns: number[]): Row[] => ns.map((n) => ({ id: cursorId(n), n }));
const map = (page: Row[]): Row[] => page;
const order = (items: Row[]): number[] => items.map((row) => row.n);

describe("toPagination", () => {
  it("turns the first page ascending, so the newest row is the last item", () => {
    // limit + 1 rows fetched: the window is not the whole list.
    const result = toPagination({
      cursor: undefined,
      direction: "backward",
      limit: 10,
      map,
      rows: rows([20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10]),
    });

    expect(order(result.items)).toEqual([
      11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
    ]);
    expect(result.paginationMetadata).toEqual({
      hasNextPage: true,
      hasPreviousPage: false,
    });
  });

  it("an older page has no next page once the list runs out", () => {
    const result = toPagination({
      cursor: CURSOR,
      direction: "backward",
      limit: 10,
      map,
      rows: rows([9, 8, 7]),
    });

    expect(order(result.items)).toEqual([7, 8, 9]);
    expect(result.paginationMetadata).toEqual({
      hasNextPage: false,
      hasPreviousPage: true,
    });
  });

  it("a newer page keeps ascending order and can walk either way", () => {
    const result = toPagination({
      cursor: CURSOR,
      direction: "forward",
      limit: 2,
      map,
      rows: rows([5, 6, 7]),
    });

    expect(order(result.items)).toEqual([5, 6]);
    expect(result.paginationMetadata).toEqual({
      hasNextPage: true,
      hasPreviousPage: true,
    });
  });

  it("an empty window returns the default metadata", () => {
    expect(
      toPagination({
        cursor: CURSOR,
        direction: "backward",
        limit: 10,
        map,
        rows: [],
      })
    ).toEqual({ items: [], paginationMetadata: DEFAULT_PAGINATION_METADATA });
  });
});
