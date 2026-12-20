import { describe, expect, it } from "bun:test";
import { safeParse } from "valibot";
import { cursorSchema } from "#lib/schemas/cursor-id.ts";

const ULID = "01ARYZ6S41TSV4RRFFQ69G5FAV";

describe("cursorSchema", () => {
  it("accepts a canonical uppercase ULID", () => {
    expect(safeParse(cursorSchema, ULID).success).toBe(true);
  });

  it("rejects lowercase and mixed case", () => {
    expect(safeParse(cursorSchema, ULID.toLowerCase()).success).toBe(false);
    expect(
      safeParse(
        cursorSchema,
        `${ULID.slice(0, 10)}${ULID.slice(10).toLowerCase()}`
      ).success
    ).toBe(false);
  });

  it("rejects a UUIDv7", () => {
    expect(
      safeParse(cursorSchema, "018f0000-0000-7000-8000-000000000001").success
    ).toBe(false);
  });
});
