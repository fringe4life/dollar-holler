import { describe, expect, it } from "bun:test";
import { readFile } from "node:fs/promises";
import { PRODUCT_NAME } from "../src/lib/brand.ts";
import { collectProductNameProblems } from "./check-product-name.ts";

const PAGE = "src/error.html";

const pageWith = ({
  head = PRODUCT_NAME,
  title = `%sveltekit.status% — ${PRODUCT_NAME}`,
}: {
  head?: string;
  title?: string;
}): string =>
  `<html><head><title>${title}</title></head><body><div class="slip-head"><span>${head}</span></div></body></html>`;

describe("collectProductNameProblems", () => {
  it("accepts the shipped error.html", async () => {
    const page = await readFile(PAGE, "utf8");
    expect(
      collectProductNameProblems({ productName: PRODUCT_NAME, files: [], page })
    ).toEqual([]);
  });

  it("does not let the title cover for a drifted slip-head", () => {
    const problems = collectProductNameProblems({
      productName: PRODUCT_NAME,
      files: [],
      page: pageWith({ head: "Dollar Holler" }),
    });
    expect(problems.some((problem) => problem.includes("slip-head"))).toBe(
      true
    );
    expect(problems.some((problem) => problem.includes("<title>"))).toBe(false);
  });

  it("does not let the slip-head cover for a drifted title", () => {
    const problems = collectProductNameProblems({
      productName: PRODUCT_NAME,
      files: [],
      page: pageWith({ title: `%sveltekit.status% — Dollar Holler` }),
    });
    expect(problems.some((problem) => problem.includes("<title>"))).toBe(true);
    expect(
      problems.some((problem) => problem.includes("slip-head must be"))
    ).toBe(false);
  });

  it("does not treat a comment that names the brand as the title", () => {
    const problems = collectProductNameProblems({
      productName: PRODUCT_NAME,
      files: [],
      page: `<!-- <title>%sveltekit.status% — ${PRODUCT_NAME}</title> --><div class="slip-head"><span>${PRODUCT_NAME}</span></div>`,
    });
    expect(
      problems.some((problem) => problem.includes("missing <title>"))
    ).toBe(true);
  });

  it("rejects a second title so copies cannot split", () => {
    const problems = collectProductNameProblems({
      productName: PRODUCT_NAME,
      files: [],
      page: `${pageWith({})}<title>other</title>`,
    });
    expect(problems.some((problem) => problem.includes("2 <title>"))).toBe(
      true
    );
  });

  it("flags a retired spelling in scanned files", () => {
    const problems = collectProductNameProblems({
      productName: PRODUCT_NAME,
      files: [
        { path: "src/routes/+page.svelte", text: "Welcome to Dollar Holler\n" },
      ],
      page: pageWith({}),
    });
    expect(problems).toEqual([
      'src/routes/+page.svelte:1 writes "Dollar Holler" — use PRODUCT_NAME from src/lib/brand.ts',
    ]);
  });
});
