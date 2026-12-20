import { describe, expect, it } from "bun:test";
import { readFile } from "node:fs/promises";
import { collectCssPipelineProblems } from "./check-css-pipeline.ts";

const APP = "src/app.css";

const allowedPaths = [
  APP,
  "src/lib/fonts/kalam.css",
  "src/lib/fonts/money/money.css",
];

const layersAndFace = `@layer reset, base, tokens, recipes, utilities;

@font-face {
  font-family: "Source Sans 3 Variable";
  src: url("x.woff2") format("woff2-variations");
}
`;

describe("collectCssPipelineProblems", () => {
  it("accepts the shipped app.css and allowlisted font files", async () => {
    const appCss = await readFile(APP, "utf8");
    expect(collectCssPipelineProblems({ appCss, paths: allowedPaths })).toEqual(
      []
    );
  });

  it("rejects a CSS file that is not on the allowlist", () => {
    const problems = collectCssPipelineProblems({
      appCss: layersAndFace,
      paths: [...allowedPaths, "src/lib/dump.css"],
    });
    expect(
      problems.some((problem) => problem.includes("src/lib/dump.css"))
    ).toBe(true);
  });

  it("rejects a missing allowlisted file", () => {
    const problems = collectCssPipelineProblems({
      appCss: layersAndFace,
      paths: [APP, "src/lib/fonts/kalam.css"],
    });
    expect(
      problems.some((problem) =>
        problem.includes("src/lib/fonts/money/money.css")
      )
    ).toBe(true);
  });

  it("rejects @property in app.css", () => {
    const problems = collectCssPipelineProblems({
      appCss: `${layersAndFace}\n@property --arc-sweep { syntax: "<angle>"; }\n`,
      paths: allowedPaths,
    });
    expect(problems.some((problem) => problem.includes("@property"))).toBe(
      true
    );
  });

  it("rejects leftover selectors in app.css", () => {
    const problems = collectCssPipelineProblems({
      appCss: `${layersAndFace}\nhtml { view-transition-name: theme; }\n`,
      paths: allowedPaths,
    });
    expect(problems.some((problem) => problem.includes("leftover CSS"))).toBe(
      true
    );
  });

  it("does not treat a commented dump as leftover CSS", () => {
    const problems = collectCssPipelineProblems({
      appCss: `${layersAndFace}\n/* @property --arc-sweep { } html {} */\n`,
      paths: allowedPaths,
    });
    expect(problems).toEqual([]);
  });
});
