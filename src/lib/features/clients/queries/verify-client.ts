import { db } from "#lib/server/db/index.ts";
import type { ClientId, UserId } from "#lib/schemas/ids.ts";
import type { Maybe } from "#lib/types.ts";

export const verifyClient = async (
  userId: UserId,
  clientId: ClientId
): Promise<Maybe<ClientId>> => {
  const client = await db.query.clients.findFirst({
    columns: { id: true },
    where: { id: { eq: clientId }, userId: { eq: userId } },
  });
  return client?.id;
};
