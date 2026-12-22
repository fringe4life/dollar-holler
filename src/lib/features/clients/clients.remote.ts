import { command, form, query, requested } from "$app/server";
import { object, optional, string } from "valibot";
import {
  requireUser,
  requireUserMutation,
} from "#features/auth/require-user.server.ts";
import { fetchClientPickerOptions } from "#features/clients/queries/clients-options.server.ts";
import { fetchPaginatedClients } from "#features/clients/queries/clients-list.server.ts";
import {
  deleteClientRow,
  fetchClientById,
  insertClient,
  patchClient,
  patchClientStatus,
} from "#features/clients/queries/clients-write.server.ts";
import {
  clientFormSchema,
  clientStatusSchema,
} from "#features/clients/schemas.ts";
import {
  fetchClientInvoiceSummary,
  fetchPaginatedInvoicesForClient,
} from "#features/invoices/queries/invoices-list.server.ts";
import { listQuerySchema } from "#features/pagination/schemas.ts";
import { clientIdSchema } from "#lib/schemas/ids.ts";

export const listClients = query(listQuerySchema, async (normalized) => {
  const user = requireUser();
  return fetchPaginatedClients(user.id, normalized);
});

export const clientPickerOptions = query(async () => {
  const user = requireUser();
  const options = await fetchClientPickerOptions(user.id);
  return { options };
});

export const getClient = query(clientIdSchema, async (id) => {
  const user = requireUser();
  return fetchClientById(user.id, id);
});

/**
 * Ownership: queries scope `userId`+`clientId` (#122 — no extra verifyClient RTT).
 * Page still 404s via `getClient` when the client is missing.
 */
export const listClientInvoices = query(
  object({
    clientId: clientIdSchema,
    listQuery: listQuerySchema,
  }),
  async ({ clientId, listQuery }) => {
    const user = requireUser();
    return fetchPaginatedInvoicesForClient(user.id, clientId, listQuery);
  }
);

export const clientInvoiceSummary = query(
  object({
    clientId: clientIdSchema,
    q: optional(string()),
  }),
  async ({ clientId, q }) => {
    const user = requireUser();
    return fetchClientInvoiceSummary(user.id, clientId, q);
  }
);

export const saveClient = form(clientFormSchema, async (data) => {
  const user = await requireUserMutation();
  const fields = {
    city: data.city,
    email: data.email,
    name: data.name,
    state: data.state,
    street: data.street,
    zip: data.zip,
  };

  if (data.id) {
    const result = await patchClient(user.id, data.id, fields);
    getClient(data.id).set(result);
    void clientPickerOptions().refresh();
    await requested(listClients, 4).refreshAll();
    return { id: result.id };
  }

  const result = await insertClient(user.id, {
    ...fields,
    clientStatus: "active",
  });
  void clientPickerOptions().refresh();
  await requested(listClients, 4).refreshAll();
  return result;
}).preflight(clientFormSchema);

export const updateClientStatus = command(
  object({
    id: clientIdSchema,
    ...clientStatusSchema.entries,
  }),
  async ({ id, clientStatus }) => {
    const user = await requireUserMutation();
    const result = await patchClientStatus(user.id, id, clientStatus);
    await requested(listClients, 4).refreshAll();
    return result;
  }
);

export const deleteClient = command(
  object({ id: clientIdSchema }),
  async ({ id }) => {
    const user = await requireUserMutation();
    const result = await deleteClientRow(user.id, id);
    void clientPickerOptions().refresh();
    await requested(listClients, 4).refreshAll();
    return result;
  }
);
