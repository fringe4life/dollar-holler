import { describe, expect, it } from "bun:test";
import { parse } from "valibot";
import { userIdSchema } from "#lib/schemas/ids.ts";
import { andFilters, withUserAndSearch } from "./base-filter";

const userId = parse(userIdSchema, "01ARYZ6S41TSV4RRFFQ69G5FAV");

describe("andFilters", () => {
  it("returns {} when every part is omitted", () => {
    expect(andFilters()).toEqual({});
    expect(andFilters(undefined, undefined)).toEqual({});
  });

  it("returns the sole defined part without wrapping AND", () => {
    const only = { userId: { eq: "u1" } };
    expect(andFilters(undefined, only, undefined)).toEqual(only);
  });

  it("builds a non-empty AND for two or more parts", () => {
    const a = { userId: { eq: "u1" } };
    const b = { clientId: { eq: "c1" } };
    const c = { OR: [{ name: { like: "%x%" } }] };
    expect(andFilters(a, b, c)).toEqual({ AND: [a, b, c] });
  });

  it("skips undefined so optional search never yields AND: []", () => {
    const a = { userId: { eq: "u1" } };
    expect(andFilters(a, undefined)).toEqual(a);
  });
});

describe("withUserAndSearch", () => {
  it("omits search when undefined (no EmptyFilter / empty OR)", () => {
    expect(withUserAndSearch(userId, undefined)).toEqual({
      userId: { eq: userId },
    });
  });

  it("ANDs a non-empty search clause", () => {
    const sw = { OR: [{ name: { like: "%ada%" } }] };
    expect(withUserAndSearch(userId, sw)).toEqual({
      AND: [{ userId: { eq: userId } }, sw],
    });
  });
});
