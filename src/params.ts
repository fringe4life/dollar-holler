import { defineParams } from "@sveltejs/kit/params";
import { clientIdSchema, invoiceIdSchema } from "#lib/schemas/ids.ts";

export const params = defineParams({
  clientId: clientIdSchema,
  invoiceId: invoiceIdSchema,
});
