import { describe, expect, it } from "bun:test";
import { safeParse } from "valibot";
import { clientIdSchema, ulidSchema } from "#lib/schemas/ids.ts";
import { createId } from "#lib/server/utils/create-id.ts";

describe("createId", () => {
  it("returns a value the brand schema accepts", () => {
    const id = createId(clientIdSchema);
    expect(safeParse(clientIdSchema, id).success).toBe(true);
    expect(safeParse(ulidSchema, id).success).toBe(true);
  });

  it("returns strictly increasing ids inside one process", () => {
    const ids = Array.from({ length: 200 }, () => createId(ulidSchema));
    expect(new Set(ids).size).toBe(ids.length);
    for (let index = 1; index < ids.length; index += 1) {
      expect(ids[index] > ids[index - 1]).toBe(true);
    }
  });
});
