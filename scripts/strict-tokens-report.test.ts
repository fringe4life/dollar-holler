import { afterAll, describe, expect, it } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  applyEscapeReport,
  applyReport,
  categoryNames,
  classify,
  classifyEscape,
  collectEscapes,
  CSS_KEYWORDS,
  displayLiteral,
  ESCAPE_END,
  ESCAPE_START,
  PAGE_SKELETON,
  parseDiagnostics,
  readPage,
  REPORT_END,
  REPORT_START,
  resolveProperty,
  tokenCategories,
  tokenNames,
} from "./strict-tokens-report.ts";

const line = (file: string, position: string, message: string): string =>
  `1796293173709 ERROR "${file}" ${position} "${message}"`;

const SYSTEM_TYPES = [
  'export type SpacingValue = WithEscapeHatch<CssGlobals | TokenValue<"spacing"> | CssVars>',
  'export type DurationsValue = WithEscapeHatch<CssGlobals | TokenValue<"durations"> | CssVars>',
  'export type RotateValue = CssAny | "auto" | CssVars',
].join("\n");

describe("parseDiagnostics", () => {
  it("keeps errors and ignores the run summary", () => {
    const log = [
      line(
        "src/a.svelte",
        "12:3",
        "No overload matches this call.\\n  Type 'number' is not assignable to type 'ConditionalValue<SpacingValue>'."
      ),
      "1796293173713 COMPLETED 4484 FILES 1 ERRORS 0 WARNINGS 1 FILES_WITH_PROBLEMS",
    ].join("\n");

    const diagnostics = parseDiagnostics(log);
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]?.file).toBe("src/a.svelte");
    expect(diagnostics[0]?.line).toBe(12);
    expect(diagnostics[0]?.column).toBe(3);
  });

  it("unescapes quotes the way the machine log writes them", () => {
    const log = line(
      "src/a.svelte",
      "12:3",
      'Type \\"100%\\" is not assignable to type \\"inline\\".'
    );
    expect(parseDiagnostics(log)[0]?.message).toContain('"100%"');
  });
});

describe("classify", () => {
  const aliases = tokenCategories(SYSTEM_TYPES);

  it("reads the token category out of the generated alias", () => {
    expect(aliases.get("SpacingValue")).toBe("spacing");
    expect(classify("ConditionalValue<SpacingValue>", aliases)).toEqual({
      category: "spacing",
      flag: "tokens",
    });
  });

  it("treats an inline union as a built-in property value", () => {
    expect(
      classify('ConditionalValue<"unset" | "auto" | "none">', aliases)
    ).toEqual({ category: "inline", flag: "values" });
  });

  it("treats a tokenless alias as a built-in property value", () => {
    expect(classify("ConditionalValue<RotateValue>", aliases)).toEqual({
      category: "property value (RotateValue)",
      flag: "values",
    });
  });

  it("skips a long alias line with no token category", () => {
    const long = `export type WideValue = ${"CssAny | ".repeat(50_000)}CssVars`;
    const found = tokenCategories(`${long}\n${SYSTEM_TYPES}`);
    expect(found.has("WideValue")).toBe(false);
    expect(found.get("DurationsValue")).toBe("durations");
  });

  it("ignores messages that are not a value mismatch", () => {
    expect(classify("Property 'foo' does not exist", aliases)).toBeNull();
  });
});

describe("resolveProperty", () => {
  const source = [
    "export const styles = css({",
    "  transitionTimingFunction: {",
    '    base: "anticipate",',
    "  },",
    '  _motionReduce: { transitionDuration: "0.01ms" },',
    "});",
  ].join("\n");

  it("finds the key the diagnostic points at", () => {
    expect(resolveProperty(source, 5, 20)).toBe("transitionDuration");
  });

  it("looks through a condition back to the property it decorates", () => {
    expect(resolveProperty(source, 3, 5)).toBe("transitionTimingFunction");
  });
});

describe("displayLiteral", () => {
  it("reduces a printed object type to its written members", () => {
    expect(displayLiteral("{ readonly base: 2; readonly md: 5; }")).toBe(
      "{ base: 2, md: 5 }"
    );
  });

  it("leaves a scalar value alone", () => {
    expect(displayLiteral("0.01ms")).toBe("0.01ms");
  });
});

describe("applyReport", () => {
  it("replaces only the fenced block", () => {
    const page = `intro\n${REPORT_START}\nold\n${REPORT_END}\noutro`;
    expect(applyReport(page, "new")).toBe(
      `intro\n${REPORT_START}\n\nnew\n${REPORT_END}\noutro`
    );
  });

  it("refuses a page without markers", () => {
    expect(applyReport("no markers here", "new")).toBeNull();
  });
});

describe("readPage", () => {
  it("starts a missing page from a skeleton both reports fill", () => {
    const page = readPage(join(tmpdir(), "strict-report-absent.md"));
    expect(page).toBe(PAGE_SKELETON);
    const filled = applyEscapeReport(applyReport(page, "types") ?? "", "esc");
    expect(filled).toContain(`${REPORT_START}\n\ntypes\n${REPORT_END}`);
    expect(filled).toContain(`${ESCAPE_START}\n\nesc\n${ESCAPE_END}`);
  });
});

describe("classifyEscape", () => {
  const tokens = tokenNames();

  it("fails a token name wrapped in brackets", () => {
    expect(classifyEscape("lg", tokens)).toBe("bracket-token");
    expect(classifyEscape("tick", tokens)).toBe("bracket-token");
  });

  it("allows a CSS keyword even when a token shares the name", () => {
    // `none` is a line-height token and the way you switch an animation off.
    expect(tokens.has("none")).toBe(true);
    expect(CSS_KEYWORDS.has("none")).toBe(true);
    expect(classifyEscape("none", tokens)).toBeNull();
    expect(classifyEscape("inherit", tokens)).toBeNull();
  });

  it("does not grant the keyword allowance to a name that is not a keyword", () => {
    expect(CSS_KEYWORDS.has("fast")).toBe(false);
    expect(classifyEscape("fast", tokens)).toBeNull();
    expect(classifyEscape("fast", new Set(["fast"]))).toBe("bracket-token");
  });

  it("still reads raw durations and curves inside brackets", () => {
    expect(classifyEscape("520ms", tokens)).toBe("raw-duration");
    expect(classifyEscape("cubic-bezier(0.4, 0, 1, 1)", tokens)).toBe(
      "raw-easing"
    );
  });
});

describe("collectEscapes", () => {
  const tokens = tokenNames();
  const durations = categoryNames("durations");
  const root = mkdtempSync(join(tmpdir(), "escapes-"));

  const scan = (name: string, source: string) => {
    const path = join(root, name);
    writeFileSync(path, source);
    return collectEscapes([path], { tokens, durations });
  };

  const styled = (body: string) =>
    ['import { css } from "#styled-system/css/css.js";', body].join("\n");

  it("catches a style-prop array", () => {
    const findings = scan(
      "array.ts",
      styled(
        'export const s = css({ transitionProperty: ["rotate", "translate"] });'
      )
    );
    expect(findings.map((finding) => finding.kind)).toEqual(["array-value"]);
  });

  it("leaves an ordinary array in a plain module alone", () => {
    expect(
      scan(
        "seed.ts",
        'export const cities = { city: ["Dev Town", "Code Springs"] };'
      )
    ).toEqual([]);
  });

  it("catches leading written as a length", () => {
    const findings = scan(
      "leading.ts",
      styled('export const s = css({ lineHeight: "0.3625rem" });')
    );
    expect(findings.map((finding) => finding.value)).toEqual([
      'lineHeight: "0.3625rem"',
    ]);
  });

  it("leaves a unitless leading and an em leading alone", () => {
    expect(
      scan(
        "leading-ok.ts",
        styled(
          'export const a = css({ lineHeight: "snug" });\nexport const b = css({ lineHeight: "1.5em" });'
        )
      )
    ).toEqual([]);
  });

  it("catches a duration name the scale no longer defines", () => {
    const findings = scan(
      "pattern.ts",
      'export const p = definePattern({ transform() { return { transitionDuration: "normal" }; } });'
    );
    expect(findings.map((finding) => finding.value)).toEqual([
      'transitionDuration: "normal"',
    ]);
  });

  it("accepts every duration the scale and its roles define", () => {
    const body = [...durations]
      .map(
        (name) =>
          `export const s${name} = css({ transitionDuration: "${name}" });`
      )
      .join("\n");
    expect(scan("durations.ts", styled(body))).toEqual([]);
  });

  it("reads the keyword escapes the reduced-motion branches use", () => {
    expect(
      scan(
        "motion.ts",
        styled(
          'export const s = css({ _motionReduce: { animation: "[none]", animationName: "[none]", transitionDuration: "instant" } });'
        )
      )
    ).toEqual([]);
  });

  // The fixtures are scratch files, not a suite of saved cases. `describe` bodies
  // run at registration, so this has to wait for the cases to finish.
  afterAll(() => rmSync(root, { force: true, recursive: true }));
});
