import type { User } from "better-auth";
import { safeParse } from "valibot";
import { userIdSchema, type UserId } from "#lib/schemas/ids.ts";

/** Better Auth user after the session seam branded `id`. */
export type SessionUser = Omit<User, "id"> & { id: UserId };

/** Parse `user.id` from Better Auth. Failure means this is not our mint. */
export const toSessionUser = (user: User): SessionUser | undefined => {
  const parsed = safeParse(userIdSchema, user.id);
  if (!parsed.success) {
    return undefined;
  }
  return { ...user, id: parsed.output };
};
