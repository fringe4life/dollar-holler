import { safeParse } from "valibot";
import { ulidSchema, type Ulid } from "#lib/schemas/ids.ts";

/** Returns branded `Ulid` when `raw` is a canonical ULID; otherwise `false`. */
export function tryParseUlid(raw: string): Ulid | false {
  const result = safeParse(ulidSchema, raw);
  return result.success ? result.output : false;
}
