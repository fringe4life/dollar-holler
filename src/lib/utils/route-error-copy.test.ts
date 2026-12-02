import { describe, expect, it } from "bun:test";
import { BRAND_NAME } from "#lib/brand.ts";
import { routeErrorCopy, routeErrorTitle } from "./route-error-copy.ts";

describe("routeErrorCopy", () => {
  it("gives a 404 the not-found wording", () => {
    expect(routeErrorCopy(404)).toEqual({
      label: "Not found",
      message: "We can't find the page you're looking for.",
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
});

describe("routeErrorTitle", () => {
  it("ends with the brand name", () => {
    expect(routeErrorTitle(404)).toBe(`Not found | ${BRAND_NAME}`);
  });

  it("follows the status", () => {
    expect(routeErrorTitle(401)).toBe(`Signed out | ${BRAND_NAME}`);
    expect(routeErrorTitle(500)).toBe(`Something went wrong | ${BRAND_NAME}`);
  });
});
