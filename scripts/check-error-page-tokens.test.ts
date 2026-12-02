import { describe, expect, it } from "bun:test";
import { readFile } from "node:fs/promises";
import { collectErrorPageTokenProblems } from "./check-error-page-tokens.ts";

const PAGE = "src/error.html";

const rootPage = (body: string, extra = ""): string =>
  `<style>:root {\n${body}\n}\n${extra}</style>`;

describe("collectErrorPageTokenProblems", () => {
  it("accepts the shipped error.html", async () => {
    const text = await readFile(PAGE, "utf8");
    const report = collectErrorPageTokenProblems(text);
    expect(report.problems).toEqual([]);
    expect(report.checked).toBeGreaterThan(0);
  });

  it("ignores oklch() in HTML comments and scripts", () => {
    const text = `${rootPage(
      "        /* tokens: white */\n        --on-primary: oklch(100% 0 0);"
    )}<!-- oklch(50% 0.2 20) --><script>const x = "oklch(50% 0.2 20)";</script>`;
    expect(collectErrorPageTokenProblems(text).problems).toEqual([]);
  });

  it("rejects oklch() outside the first :root block", () => {
    const text = rootPage(
      "        /* tokens: white */\n        --on-primary: oklch(100% 0 0);",
      ".slip { box-shadow: 0 0 1px oklch(38.26% 0.202 288.17 / 0.45); }"
    );
    const { problems } = collectErrorPageTokenProblems(text);
    expect(
      problems.some((problem) => problem.includes("outside the first :root"))
    ).toBe(true);
  });

  it("does not treat color-mix in oklch as a colour literal", () => {
    const text = rootPage(
      "        /* tokens: white */\n        --on-primary: oklch(100% 0 0);",
      ".slip { background: color-mix(in oklch, var(--on-primary) 82%, white); }"
    );
    expect(collectErrorPageTokenProblems(text).problems).toEqual([]);
  });

  it("rejects an unannotated oklch custom property", () => {
    const text = rootPage("        --on-primary: oklch(100% 0 0);");
    expect(collectErrorPageTokenProblems(text).problems).toEqual([
      '--on-primary holds an oklch() value but has no "tokens:" annotation above it',
    ]);
  });

  it("rejects a value that does not match its annotated token", () => {
    const text = rootPage(
      "        /* tokens: white */\n        --on-primary: oklch(50% 0.2 20);"
    );
    const { problems } = collectErrorPageTokenProblems(text);
    expect(problems.some((problem) => problem.startsWith("--on-primary"))).toBe(
      true
    );
  });

  it("applies the @alpha suffix to the expected token", () => {
    const text = rootPage(
      "        /* tokens: daisyBush@0.45 */\n        --slip-shadow: oklch(38.26% 0.202 288.17 / 0.45);"
    );
    expect(collectErrorPageTokenProblems(text).problems).toEqual([]);
  });

  it("rejects a light-dark pair with the wrong number of tokens", () => {
    const text = rootPage(
      "        /* tokens: white */\n        --desk: light-dark(oklch(100% 0 0), oklch(13% 0.028 261.692));"
    );
    const { problems } = collectErrorPageTokenProblems(text);
    expect(
      problems.some((problem) => problem.includes("1 token(s) annotated"))
    ).toBe(true);
  });

  it("rejects %sveltekit.error.message%", () => {
    const text = `${rootPage("        /* tokens: white */\n        --on-primary: oklch(100% 0 0);")}<p>%sveltekit.error.message%</p>`;
    expect(
      collectErrorPageTokenProblems(text).problems.some((problem) =>
        problem.includes("%sveltekit.error.message%")
      )
    ).toBe(true);
  });

  it("finds :root{ without a space", () => {
    const text =
      "<style>:root{/* tokens: white */ --on-primary: oklch(100% 0 0); }</style>";
    expect(collectErrorPageTokenProblems(text).problems).toEqual([]);
  });

  it("does not treat :root[data-theme] as the colour block", () => {
    const text = `<style>
      :root[data-theme="dark"] {
        /* tokens: white */
        --on-primary: oklch(100% 0 0);
      }
      :root {
        /* tokens: white */
        --on-primary: oklch(100% 0 0);
      }
    </style>`;
    const { problems } = collectErrorPageTokenProblems(text);
    expect(
      problems.some((problem) => problem.includes("outside the first :root"))
    ).toBe(true);
  });
});
