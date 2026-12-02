import { describe, expect, it } from "bun:test";
import path from "node:path";
import {
  isOgygiaVirtualImporter,
  matchesImportsBridge,
  readImportsBridges,
  resolveBridgeId,
} from "./ogygia-node-imports-bridge.ts";

const root = process.cwd();
const bridges = readImportsBridges(root);

describe("ogygia node imports bridge", () => {
  it("treats ogygia 0.16 region entries as virtual importers", () => {
    expect(
      isOgygiaVirtualImporter("ogygia:region/entry/2094dd869bc9.svelte")
    ).toBe(true);
    expect(isOgygiaVirtualImporter("\0ogygia:region/entry/abc.js")).toBe(true);
    expect(
      isOgygiaVirtualImporter("virtual:ogygia/island/InvoiceRow.svelte")
    ).toBe(true);
    expect(
      isOgygiaVirtualImporter(
        "/home/cc/Programming/Svelte 5/dollar-holler/src/routes/(dashboard)/invoices/+page.svelte"
      )
    ).toBe(false);
  });

  it("matches dest-relative #lib collapse from a region island", () => {
    expect(matchesImportsBridge("src/lib/styles.ts", bridges)).toBe(true);
    expect(matchesImportsBridge("lib/styles.ts", bridges)).toBe(true);
    expect(matchesImportsBridge("styled-system/css/cx.js", bridges)).toBe(true);
  });

  it("resolves dest-relative #lib to the on-disk styles module", () => {
    expect(resolveBridgeId("src/lib/styles.ts", bridges, root)).toBe(
      path.resolve(root, "src/lib/styles.ts")
    );
    expect(resolveBridgeId("lib/styles.ts", bridges, root)).toBe(
      path.resolve(root, "src/lib/styles.ts")
    );
  });
});
