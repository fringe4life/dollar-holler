import type {
  LineItemEditRow,
  NewLineItemWithId,
} from "#features/line-items/types.ts";
import type { List, Maybe } from "#lib/types.ts";

/**
 * @abstract calculates the cost of a part of the invoice
 * @param {List<LineItemEditRow>} lineItems found on Invoices
 * @returns {number} the sum cost of the invoice
 */
export const sumLineItems = (
  lineItems: List<LineItemEditRow | NewLineItemWithId>
): number => {
  if (!lineItems) {
    return 0;
  }

  return lineItems.reduce((acc, cur) => {
    if (Number.isNaN(cur.amount)) {
      return acc;
    }
    return acc + cur.amount;
  }, 0);
};
const MONEY_FORMATTER = new Intl.NumberFormat("en", {
  currency: "USD",
  style: "currency",
});

/** Dollars to two decimal places. `line_items.amount` is dollars, not integer cents. */
export const roundDollars = (n: number): number => Math.round(n * 100) / 100;
/**
 * @abstract formats a dollar amount for display
 * @param {number} dollars billed dollars (qty × unit price, and totals derived from that)
 * @returns {string} formatted currency string
 */
export const formatDollars = (dollars: Maybe<number>): string => {
  if (!dollars) {
    return MONEY_FORMATTER.format(0);
  }
  return MONEY_FORMATTER.format(dollars);
};

/**
 * @abstract formats a pre-computed total (in dollars) for display, optionally applying discount
 * @param {number} totalOrSubtotal total in dollars, or subtotal if discountPercent provided
 * @param {Maybe<number>} discountPercent optional discount percentage (0-100)
 * @returns {string} formatted currency string
 */
export const formatDiscountedDollars = (
  totalOrSubtotal: number,
  discountPercent?: Maybe<number>
): string => {
  const total =
    discountPercent && discountPercent > 0
      ? roundDollars(totalOrSubtotal * (1 - discountPercent / 100))
      : totalOrSubtotal;
  return formatDollars(Number.isNaN(total) ? 0 : total);
};
