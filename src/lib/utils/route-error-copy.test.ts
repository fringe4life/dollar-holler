import { describe, expect, it } from "bun:test";
import { PRODUCT_NAME } from "#lib/brand.ts";
import {
  routeErrorCopy,
  routeErrorMessage,
  routeErrorTitle,
} from "./route-error-copy.ts";

describe("routeErrorCopy", () => {
  it("gives a 404 the not-found wording", () => {
    expect(routeErrorCopy(404)).toEqual({
      label: "Not found",
      message: "We can't find the page you're looking for.",
      signIn: false,
      subheading: "Sorry",
    });
  });

  it("never tells a 500 the page is missing", () => {
    const copy = routeErrorCopy(500);

    expect(copy.label).toBe("Something went wrong");
    expect(copy.message).not.toContain("find the page");
    expect(copy.message).not.toContain("looking for");
  });

  it("treats every 5xx as a server fault", () => {
    for (const status of [500, 502, 503, 504, 599]) {
      expect(routeErrorCopy(status).label).toBe("Something went wrong");
    }
  });

  it("names the session ending for 401 and 403", () => {
    expect(routeErrorCopy(401).label).toBe("Signed out");
    expect(routeErrorCopy(403).label).toBe("Signed out");
  });

  it("falls back to generic copy for other 4xx", () => {
    for (const status of [400, 405, 413, 418, 499]) {
      expect(routeErrorCopy(status).label).toBe("Error");
    }
  });

  it("does not borrow not-found copy for other 4xx", () => {
    expect(routeErrorCopy(400).message).not.toContain("find the page");
  });

  it("only offers the sign-in action when the session is the problem", () => {
    expect(routeErrorCopy(401).signIn).toBe(true);
    expect(routeErrorCopy(403).signIn).toBe(true);

    for (const status of [400, 404, 405, 500, 503]) {
      expect(routeErrorCopy(status).signIn).toBe(false);
    }
  });
});

describe("routeErrorMessage", () => {
  it("keeps signed-out copy when Kit says Unauthorized", () => {
    expect(routeErrorMessage(401, "Unauthorized")).toBe(
      routeErrorCopy(401).message
    );
    expect(routeErrorMessage(403, "Forbidden")).toBe(
      routeErrorCopy(403).message
    );
  });

  it("passes expected 4xx detail through", () => {
    expect(routeErrorMessage(404, "Invoice not found")).toBe(
      "Invoice not found"
    );
  });

  it("never shows a 500 detail", () => {
    expect(routeErrorMessage(500, "db exploded")).toBe(
      routeErrorCopy(500).message
    );
  });
});

describe("routeErrorTitle", () => {
  it("ends with the product name", () => {
    expect(routeErrorTitle(404)).toBe(`Not found | ${PRODUCT_NAME}`);
  });

  it("follows the status", () => {
    expect(routeErrorTitle(401)).toBe(`Signed out | ${PRODUCT_NAME}`);
    expect(routeErrorTitle(500)).toBe(`Something went wrong | ${PRODUCT_NAME}`);
  });
});
