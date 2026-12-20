import { monotonicFactory } from "ulid";
import type { CursorId } from "#lib/schemas/cursor-id.ts";

const ulid = monotonicFactory();

/** Monotonic ULID for primary keys, cursors, and Better Auth `generateId`. */
export const createId = (): CursorId => ulid() as CursorId;
