import { describe, expect, it } from "bun:test";
import type { CursorId } from "#lib/schemas/cursor-id.ts";
import { resolveCursorListQuery } from "./cursor-list-query.server";
import { tryParseCursorId } from "./parse-cursor-id";

const parsedCursor = tryParseCursorId("01ARYZ6S41TSV4RRFFQ69G5FAV");
if (parsedCursor === false) {
  throw new Error("fixture cursor is not a ULID");
}
const CURSOR: CursorId = parsedCursor;
const BASE = { userId: { eq: "user_1" } };

describe("resolveCursorListQuery", () => {
  it("reads the first page from the top of the list, descending", () => {
    expect(resolveCursorListQuery(BASE, undefined)).toEqual({
      direction: "backward",
      orderBy: { id: "desc" },
      where: BASE,
    });
  });

  it("treats a backward request without a cursor as the first page", () => {
    expect(resolveCursorListQuery(BASE, undefined, "backward")).toEqual(
      resolveCursorListQuery(BASE, undefined, "forward")
    );
  });

  it("reads newer rows forward from the cursor", () => {
    const plan = resolveCursorListQuery(BASE, CURSOR, "forward");

    expect(plan.direction).toBe("forward");
    expect(plan.orderBy).toEqual({ id: "asc" });
    expect(JSON.stringify(plan.where)).toContain(`{"id":{"gt":"${CURSOR}"}}`);
  });

  it("reads older rows backward from the cursor", () => {
    const plan = resolveCursorListQuery(BASE, CURSOR, "backward");

    expect(plan.direction).toBe("backward");
    expect(plan.orderBy).toEqual({ id: "desc" });
    expect(JSON.stringify(plan.where)).toContain(`{"id":{"lt":"${CURSOR}"}}`);
  });
});
