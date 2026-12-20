import { describe, expect, it } from "bun:test";
import { formatDiscountedDollars, formatDollars } from "./moneyHelpers.ts";

describe("invoice money display (#435)", () => {
  it("formats subtotal, discount, and total from dollars", () => {
    const subtotal = 2400 + 1351.5;
    expect(formatDollars(subtotal)).toBe("$3,751.50");
    expect(formatDollars(subtotal * 0.1)).toBe("$375.15");
    expect(formatDiscountedDollars(subtotal, 10)).toBe("$3,376.35");
  });
});
