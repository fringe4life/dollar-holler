import { describe, expect, it } from "bun:test";
import { brokenLinks, CAPS, checkDoc, countLines } from "./check-doc-length.ts";

describe("check-doc-length", () => {
  it("counts like wc -l", () => {
    expect(countLines("a\nb\n")).toBe(2);
    expect(countLines("a\nb")).toBe(2);
  });

  for (const [file, cap] of Object.entries(CAPS)) {
    it(`fails ${file} one line over ${cap}`, () => {
      const over = "x\n".repeat(cap + 1);
      expect(checkDoc(file, over)).toHaveLength(1);
      expect(checkDoc(file, "x\n".repeat(cap))).toEqual([]);
    });

    it(`keeps the real ${file} under its cap with every link resolving`, async () => {
      expect(checkDoc(file, await Bun.file(file).text())).toEqual([]);
    });
  }

  it("reports relative links that do not resolve", () => {
    const text = [
      "[ok](./package.json)",
      "[anchor](./package.json#scripts)",
      "[gone](./nope.md)",
      "[web](https://example.com)",
      "[here](#docs)",
    ].join("\n");
    expect(brokenLinks(text)).toEqual(["./nope.md"]);
  });

  it("resolves from the doc's folder and skips code fences", () => {
    const text = "[up](../package.json)\n```\n[x](./nope.md)\n```";
    expect(brokenLinks(text, "docs")).toEqual([]);
  });
});
