import { test, expect } from "bun:test";
import { readdirSync } from "node:fs";
import { classify } from "./classify";
import { resolveDirect, bumps, type Finding } from "./scan";
import { provider } from "./notes";
import { fileIssues } from "./file-issues";

const dir = "docs/agents/release-radar-fixtures";
for (const file of readdirSync(dir).filter((f) => f.endsWith(".md"))) {
  test(file, async () => {
    const {
      stack,
      mustFind,
      mustNot,
    }: {
      stack: string[];
      mustFind: { contains: string; class: string; stackTag: string | null }[];
      mustNot: string[];
    } = await Bun.file(
      dir + "/" + file.replace(/\.md$/, ".expected.json")
    ).json();
    const hits = classify(
      await Bun.file(dir + "/" + file).text(),
      stack,
      file.split("-")[0]
    );
    const missed = mustFind.filter(
      (m) =>
        !hits.some(
          (h) =>
            h.line.includes(m.contains) &&
            h.class === m.class &&
            h.stackTag === m.stackTag
        )
    );
    const noise = hits.filter((h) => mustNot.some((n) => h.line.includes(n)));
    const found = mustFind.length - missed.length;
    console.log(
      file,
      "recall",
      found + "/" + mustFind.length,
      "precision",
      found + "/" + (found + noise.length)
    );
    expect(missed).toEqual([]);
    expect(noise).toEqual([]);
  });
}

test("direct increases only", () => {
  expect(
    bumps(
      { a: "1.0.0", b: "2.0.0", c: "1.0.0" },
      { a: "1.1.0", b: "1.0.0", d: "2.0.0" }
    )
  ).toEqual([{ package: "a", from: "1.0.0", to: "1.1.0" }]);
});
test("heading context and overrides", () => {
  expect(
    classify(
      "### Vue\nnew rule\nSvelte and Vue add rules\n### General\nrollout\nignore new rule",
      ["svelte"],
      undefined,
      { synonyms: { flag: ["rollout"] }, ignore: { lines: ["^ignore"] } }
    ).map((h) => h.class)
  ).toEqual(["lint-rule", "flag"]);
});
test("explicit offline interval", () => {
  const p = Bun.spawnSync([
    "bun",
    "scripts/release-radar/scan.ts",
    "--package",
    "fallow",
    "--from",
    "4.2.0",
    "--to",
    "4.3.0",
    "--notes-dir",
    dir,
  ]);
  expect(p.exitCode).toBe(0);
  expect(p.stdout.toString()).toContain("unused-argument-key");
  expect(p.stdout.toString()).not.toContain("dropped-mapped-column");
});
test("same repo child changelog, one level", async () => {
  const source = provider(undefined, async (url) => {
    if (url.includes("registry.npmjs.org")) {
      const directory = url.split("/").pop();
      return Response.json({
        versions: {
          "1.0.0": {
            repository: {
              url:
                "https://github.com/org/" +
                (directory === "other" ? "external" : "repo"),
              directory,
            },
          },
        },
      });
    }
    if (url.endsWith("/root/CHANGELOG.md"))
      return new Response(
        "## 1.0.0\nUpdated dependencies\n- child@1.0.0\n- other@1.0.0\n- older@0.9.0"
      );
    if (url.endsWith("/child/CHANGELOG.md"))
      return new Response(
        "## 1.0.0\nnew rule\nUpdated dependencies\n- grand@1.0.0\n## 0.9.0\nold rule"
      );
    if (url.includes("CHANGELOG")) throw Error(url);
    return new Response(null, { status: 404 });
  });
  const notes = await source.read("root", "1.0.0");
  expect(notes).toHaveLength(2);
  expect(notes[1].body).toContain("new rule");
  expect(notes[1].body).not.toContain("old rule");
});
test("one issue per new title", async () => {
  const row: Finding = {
    package: "a",
    from: "1.0.0",
    to: "2.0.0",
    version: "1.1.0",
    class: "config",
    stackTag: null,
    line: "new option",
    url: "https://example.org",
  };
  const calls: string[] = [];
  const request = async (_: string, init: RequestInit) => {
    calls.push(String(init.body));
    return Response.json([{ title: "release-radar: b 1.0.0 → 2.0.0" }]);
  };
  await fileIssues([], request);
  await fileIssues(
    [row, { ...row, line: "setting" }, { ...row, package: "b" }],
    request
  );
  expect(calls).toHaveLength(2);
  expect(JSON.parse(calls[1])).toMatchObject({
    title: "release-radar: a 1.0.0 → 2.0.0",
    labels: ["needs-guidance"],
    body: expect.stringContaining("setting"),
  });
});

test("resolve direct dependencies from Bun lock tuples", () => {
  const manifest = {
    dependencies: { a: "catalog:", b: "workspace:*" },
    devDependencies: { c: "^2.0.0" },
  };
  const lock = {
    packages: {
      a: ["a@1.0.0"],
      b: ["b@workspace:lib"],
      c: ["c@2.1.0"],
      d: ["d@1.0.0"],
    },
    workspaces: { lib: { version: "3.0.0" } },
  };
  expect(
    resolveDirect((path) =>
      JSON.stringify(path === "package.json" ? manifest : lock)
    )
  ).toEqual({ a: "1.0.0", b: "3.0.0", c: "2.1.0" });
});
