import { describe, expect, it } from "bun:test";
import { isXssPackageId } from "./worker-empty-stubs-plugin.ts";

describe("xss CJS id", () => {
  it("matches the package and bun nested lib path", () => {
    expect(isXssPackageId("xss")).toBe(true);
    expect(
      isXssPackageId(
        "/home/cc/Programming/Svelte 5/dollar-holler/node_modules/.bun/xss@1.0.17/node_modules/xss/lib/index.js"
      )
    ).toBe(true);
    expect(isXssPackageId("/home/cc/x/scripts/xss-cjs-shim.ts")).toBe(false);
    expect(isXssPackageId("cssfilter")).toBe(false);
  });
});
