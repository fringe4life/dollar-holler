import { describe, expect, it } from "bun:test";
import { safeParse } from "valibot";
import { cursorSchema } from "#lib/schemas/cursor-id.ts";
import { createId } from "#lib/server/utils/create-id.ts";

describe("createId", () => {
  it("returns a cursor ULID", () => {
    expect(safeParse(cursorSchema, createId()).success).toBe(true);
  });

  it("returns strictly increasing ids inside one process", () => {
    const ids = Array.from({ length: 200 }, () => createId());
    expect(new Set(ids).size).toBe(ids.length);
    for (let index = 1; index < ids.length; index += 1) {
      expect(ids[index] > ids[index - 1]).toBe(true);
    }
  });
});
