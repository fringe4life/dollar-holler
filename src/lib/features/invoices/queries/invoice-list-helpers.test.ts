import { describe, expect, it } from "bun:test";
import {
  invoiceTotalFromSubtotal,
  mapRowsWithTotal,
} from "./invoice-list-helpers.ts";

describe("invoiceTotalFromSubtotal", () => {
  it("rounds the product, not the subtotal first", () => {
    // SUM 1.6 at 10% off → 1.44. Rounding 1.6 to 2 first yields 1.80.
    expect(invoiceTotalFromSubtotal(1.6, 10)).toBe(1.44);
    expect(
      mapRowsWithTotal([{ discount: 10, subtotal: 1.6 }]).map(
        (row) => row.total
      )
    ).toEqual([1.44]);
  });

  it("keeps two decimal dollars after a 10% discount (#435)", () => {
    expect(invoiceTotalFromSubtotal(3751.5, 10)).toBe(3376.35);
  });
});
