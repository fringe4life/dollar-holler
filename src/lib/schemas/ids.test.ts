import { describe, expect, it } from "bun:test";
import { safeParse, ulid as valibotUlid, pipe, string } from "valibot";
import {
  clientIdSchema,
  invoiceIdSchema,
  ulidSchema,
  userIdSchema,
} from "./ids.ts";

const ULID = "01ARYZ6S41TSV4RRFFQ69G5FAV";

describe("ulidSchema", () => {
  it("accepts a canonical uppercase ULID", () => {
    expect(safeParse(ulidSchema, ULID).success).toBe(true);
  });

  it("rejects lowercase and mixed case", () => {
    expect(safeParse(ulidSchema, ULID.toLowerCase()).success).toBe(false);
    expect(
      safeParse(
        ulidSchema,
        `${ULID.slice(0, 10)}${ULID.slice(10).toLowerCase()}`
      ).success
    ).toBe(false);
  });

  it("rejects a UUIDv7", () => {
    expect(
      safeParse(ulidSchema, "018f0000-0000-7000-8000-000000000001").success
    ).toBe(false);
  });
});

describe("valibot ulid() vs ulidSchema", () => {
  it("Valibot's ulid() action accepts lowercase; ours does not", () => {
    const vendor = pipe(string(), valibotUlid());
    expect(safeParse(vendor, ULID.toLowerCase()).success).toBe(true);
    expect(safeParse(ulidSchema, ULID.toLowerCase()).success).toBe(false);
  });
});

describe("entity brands", () => {
  it("share the same ULID predicate", () => {
    expect(safeParse(clientIdSchema, ULID).success).toBe(true);
    expect(safeParse(invoiceIdSchema, ULID).success).toBe(true);
    expect(safeParse(userIdSchema, ULID).success).toBe(true);
  });
});
