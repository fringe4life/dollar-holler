import type { NewLineItemWithId, UIKey } from "../types";

export const newLineItem = (id: UIKey): NewLineItemWithId => ({
  amount: 0,
  description: "",
  id,
  quantity: 0,
});

export const formatLineItemUnitPrice = (
  amount: number,
  quantity: number
): string => (quantity > 0 ? (amount / quantity).toFixed(2) : "0.00");
