import { error } from "@sveltejs/kit";
import { and, eq } from "drizzle-orm";
import { db } from "#lib/server/db/index.ts";
import { invoices as invoicesTable } from "#lib/server/db/schema.ts";
import type { InvoiceStatus } from "#lib/server/db/types.ts";
import { BadRequestError } from "#lib/server/utils/errors.ts";
import {
  appendInvoiceNotesTermsHtmlForInsert,
  appendInvoiceNotesTermsHtmlForPatch,
} from "#lib/server/utils/invoice-notes-terms-html.server.ts";
import { assertAllowedInvoiceStatusTransition } from "#lib/server/utils/invoice-status-transitions.ts";
import type { InvoiceId, UserId } from "#lib/schemas/ids.ts";
import { stripNullishEntries } from "#lib/utils/strip-nullish-entries.ts";
import type { InvoiceInsert, InvoiceSelect, InvoiceUpdate } from "../types";
import { verifyInvoiceStatus } from "./verify-invoice";

export const fetchInvoiceById = async (
  userId: UserId,
  id: InvoiceId
): Promise<InvoiceSelect> => {
  const invoice = await db.query.invoices.findFirst({
    where: { id: { eq: id }, userId: { eq: userId } },
  });
  if (!invoice) {
    error(404, "Invoice not found");
  }
  const { userId: _userId, ...rest } = invoice;
  return rest;
};

export const insertInvoice = async (
  userId: UserId,
  body: InvoiceInsert
): Promise<{ id: InvoiceId }> => {
  const html = appendInvoiceNotesTermsHtmlForInsert(body);
  const [inserted] = await db
    .insert(invoicesTable)
    .values({
      ...body,
      ...html,
      userId,
    })
    .returning({ id: invoicesTable.id });
  if (!inserted) {
    error(500, "Failed to add invoice");
  }
  return { id: inserted.id };
};

export const patchInvoice = async (
  userId: UserId,
  id: InvoiceId,
  body: InvoiceUpdate
): Promise<{ id: InvoiceId }> => {
  const current = await verifyInvoiceStatus(userId, id);
  if (!current?.id) {
    error(404, "Invoice not found");
  }
  if (body.invoiceStatus) {
    const status = current.invoiceStatus;
    if (!status) {
      error(404, "Invoice not found");
    }
    try {
      assertAllowedInvoiceStatusTransition(status, body.invoiceStatus);
    } catch (err) {
      if (err instanceof BadRequestError) {
        error(400, err.message);
      }
      throw err;
    }
  }
  const html = appendInvoiceNotesTermsHtmlForPatch(body);
  const setPayload = {
    ...stripNullishEntries({ ...body }),
    ...html,
  };
  const [updated] = await db
    .update(invoicesTable)
    .set(setPayload)
    .where(and(eq(invoicesTable.id, id), eq(invoicesTable.userId, userId)))
    .returning({ id: invoicesTable.id });
  if (!updated) {
    error(404, "Invoice not found");
  }
  return { id: updated.id };
};

export const patchInvoiceStatus = async (
  userId: UserId,
  id: InvoiceId,
  invoiceStatus: InvoiceStatus
): Promise<{ id: InvoiceId }> => patchInvoice(userId, id, { invoiceStatus });

export const deleteInvoiceRow = async (userId: UserId, id: InvoiceId) => {
  const [deleted] = await db
    .delete(invoicesTable)
    .where(and(eq(invoicesTable.id, id), eq(invoicesTable.userId, userId)))
    .returning({ id: invoicesTable.id });
  if (!deleted) {
    error(404, "Invoice not found");
  }
  return { success: true as const };
};
