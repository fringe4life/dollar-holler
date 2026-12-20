import { describe, expect, it } from "bun:test";
import { formatLineItemUnitPrice } from "./line-item-form";

describe("formatLineItemUnitPrice", () => {
  it("divides amount by quantity", () => {
    expect(formatLineItemUnitPrice(20, 4)).toBe("5.00");
  });

  it("uses 0.00 when quantity is 0", () => {
    expect(formatLineItemUnitPrice(20, 0)).toBe("0.00");
  });
});
