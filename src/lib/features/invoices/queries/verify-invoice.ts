import { db } from "#lib/server/db/index.ts";
import type { InvoiceStatus } from "#lib/server/db/types.ts";
import type { InvoiceId, UserId } from "#lib/schemas/ids.ts";
import type { Maybe } from "#lib/types.ts";
import { tryCatch } from "#lib/utils/try-catch.ts";
export const verifyInvoice = async (
  userId: UserId,
  invoiceId: InvoiceId
): Promise<Maybe<InvoiceId>> => {
  const invoice = await db.query.invoices.findFirst({
    columns: { id: true },
    where: { id: { eq: invoiceId }, userId: { eq: userId } },
  });
  return invoice?.id;
};

export const verifyInvoiceStatus = async (
  userId: UserId,
  invoiceId: InvoiceId
): Promise<
  Maybe<{ id: Maybe<InvoiceId>; invoiceStatus: Maybe<InvoiceStatus> }>
> => {
  const { data: invoice } = await tryCatch(() =>
    db.query.invoices.findFirst({
      columns: { id: true, invoiceStatus: true },
      where: { id: { eq: invoiceId }, userId: { eq: userId } },
    })
  );
  return { id: invoice?.id, invoiceStatus: invoice?.invoiceStatus };
};
