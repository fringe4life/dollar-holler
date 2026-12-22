import { error } from "@sveltejs/kit";
import { eq } from "drizzle-orm";
import { db } from "#lib/server/db/index.ts";
import { settings as settingsTable } from "#lib/server/db/schema.ts";
import type { SettingsInsert, SettingsSelect, SettingsUpdate } from "../types";
import type { UserId } from "#lib/schemas/ids.ts";

const omitMeta = (row: typeof settingsTable.$inferSelect): SettingsSelect => {
  const { createdAt: _c, updatedAt: _u, userId: _userId, ...rest } = row;
  return rest;
};

export const fetchSettings = async (
  userId: UserId
): Promise<SettingsSelect | null> => {
  const row = await db.query.settings.findFirst({
    where: { userId: { eq: userId } },
  });
  return row ? omitMeta(row) : null;
};

export const insertSettings = async (
  userId: UserId,
  body: SettingsInsert
): Promise<SettingsSelect> => {
  const [created] = await db
    .insert(settingsTable)
    .values({
      ...body,
      userId,
    })
    .returning();
  if (!created) {
    error(500, "Failed to create settings");
  }
  return omitMeta(created);
};

export const patchSettings = async (
  userId: UserId,
  body: SettingsUpdate
): Promise<SettingsSelect> => {
  const [updated] = await db
    .update(settingsTable)
    .set({
      ...body,
      userId,
    })
    .where(eq(settingsTable.userId, userId))
    .returning();
  if (!updated) {
    error(404, "Not found");
  }
  return omitMeta(updated);
};
