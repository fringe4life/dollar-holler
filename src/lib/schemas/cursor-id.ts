import { brand, pipe, regex, string, type InferOutput } from "valibot";
import { ULID_PATTERN } from "#lib/schemas/ulid.ts";

/** Valibot rule for ULID ids (DB row ids, list cursors, route params). */
export const cursorSchema = pipe(
  string(),
  regex(ULID_PATTERN, "Invalid cursor id"),
  brand("CursorId")
);

export type CursorId = InferOutput<typeof cursorSchema>;
