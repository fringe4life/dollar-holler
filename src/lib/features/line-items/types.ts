import type { InferOutput } from "valibot";
import type { HTMLInputAttributes } from "svelte/elements";
import type { BitsButton, List } from "#lib/types.ts";
import type { ClientId, InvoiceId, LineItemId } from "#lib/schemas/ids.ts";
import type {
  lineItemEditRowSchema,
  lineItemInsertSchema,
  lineItemUpdateSchema,
} from "./schemas.server";

export type LineItemInsert = InferOutput<typeof lineItemInsertSchema>;
export type LineItemEditRow = InferOutput<typeof lineItemEditRowSchema>;
export type LineItemUpdate = Omit<
  InferOutput<typeof lineItemUpdateSchema>,
  "id"
>;

export type UIKey = number;

export type Key = UIKey | LineItemId;

/* A UI row is always fully populated — `newLineItem` supplies every field. The
   insert schema leaves `quantity` optional because the column carries a SQL
   default, and the valibot adapter types that as `number | undefined`, so
   deriving from it would claim a row can lack a field a row always has. The
   select shape is the row contract; `LineItemInsert` stays the write contract. */
export type NewLineItemWithId = Omit<LineItemEditRow, "id"> & {
  id: Key;
};

interface InvoiceFormPanel {
  closePanel: () => void;
}

interface InvoiceFormEditProps extends InvoiceFormPanel {
  invoiceId: InvoiceId;
  mode: "edit";
}

type InvoiceFormCreateProps = InvoiceFormPanel & {
  mode: "create";
  invoiceId?: undefined;
  /** Preselects the client, e.g. "+ Invoice" on a client's own page. */
  clientId?: ClientId;
};

export type InvoiceFormProps = InvoiceFormEditProps | InvoiceFormCreateProps;

/** Line-item table: view mode has no mutation callbacks. */
interface LineItemRowsViewProps {
  discount: number;
  lineItems: List<LineItemEditRow>;
  mode: "view";
}

export type LineItemFormFieldAttrs = {
  amount: HTMLInputAttributes;
  description: HTMLInputAttributes;
  id?: HTMLInputAttributes;
  quantity: HTMLInputAttributes;
};

interface LineItemRowsEditProps {
  addLineItem: BitsButton;
  discount: number;
  discountAttrs: HTMLInputAttributes;
  discountErrorId?: string;
  lineItemFieldAttrs: (index: number) => LineItemFormFieldAttrs;
  lineItems: List<LineItemEditRow | NewLineItemWithId>;
  mode: "edit" | "create";
  removeLineItem: (id: Key) => void;
  setDiscount: (value: number) => void;
  updateLineItem: (id: Key, patch: LineItemUpdate) => void;
}

export type LineItemRowsProps = LineItemRowsViewProps | LineItemRowsEditProps;

export type LineItemRowViewProps = {
  lineItem: LineItemEditRow | NewLineItemWithId;
};

export type LineItemRowEditProps = {
  canDelete: boolean;
  fieldAttrs: LineItemFormFieldAttrs;
  isRequired: boolean;
  lineItem: LineItemEditRow | NewLineItemWithId;
  removeLineItem: (id: Key) => void;
  updateLineItem: (id: Key, patch: LineItemUpdate) => void;
};
