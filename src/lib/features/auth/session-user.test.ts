import { describe, expect, it } from "bun:test";
import type { User } from "better-auth";
import { parse } from "valibot";
import { userIdSchema } from "#lib/schemas/ids.ts";
import { toSessionUser } from "./session-user.ts";

const user = (id: string): User =>
  ({
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    email: "ada@example.com",
    emailVerified: false,
    id,
    name: "Ada",
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  }) as User;

describe("toSessionUser", () => {
  it("brands a ULID user id from Better Auth", () => {
    const session = toSessionUser(user("01ARYZ6S41TSV4RRFFQ69G5FAV"));
    expect(session?.id).toBe(parse(userIdSchema, "01ARYZ6S41TSV4RRFFQ69G5FAV"));
  });

  it("rejects a non-ULID id so the session is unused", () => {
    expect(toSessionUser(user("not-a-ulid"))).toBeUndefined();
    expect(
      toSessionUser(user("018f0000-0000-7000-8000-000000000001"))
    ).toBeUndefined();
  });
});
