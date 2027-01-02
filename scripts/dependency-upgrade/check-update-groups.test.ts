import { expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const font = ["@fontsource/kalam", "@fontsource-variable/sans"];
const plugin = ["varlock", "@varlock/bitwarden-plugin"];
const peer = {
  peerDependencies: { varlock: "^1" },
  optionalPeers: ["varlock"],
};
const config = (groups: string) => `updates:
  - package-ecosystem: github-actions
  - package-ecosystem: bun
    groups: ${groups}
`;
const empty = config("{}");

function run(
  names: string[],
  yaml = empty,
  meta = {},
  split?: string[],
  files: Record<string, string> = {}
) {
  const root = mkdtempSync(join(import.meta.dir, ".fixture-"));
  try {
    for (const dir of [".github", "docs/agents", "packages/app"])
      mkdirSync(join(root, dir), { recursive: true });
    const dependencies = Object.fromEntries(names.map((n) => [n, "1"]));
    const fixtures = {
      "package.json": JSON.stringify({
        dependencies,
        workspaces: ["packages/*"],
      }),
      "bun.lock": `{// fixture
        "lockfileVersion":3,"packages":{"${plugin[1]}":["plugin@1","",${JSON.stringify(meta)},"hash"],},}`,
      ...(yaml && { ".github/dependabot.yml": yaml }),
      ...(split && {
        "docs/agents/dependency-groups.json": JSON.stringify({
          version: 1,
          allowSplit: [{ packages: split, reason: "Separate releases" }],
        }),
      }),
      ...files,
    };
    for (const [path, text] of Object.entries(fixtures))
      writeFileSync(join(root, path), text);
    const result = Bun.spawnSync(
      [
        process.execPath,
        join(import.meta.dir, "check-update-groups.ts"),
        "--root",
        root,
      ],
      { cwd: root }
    );
    return { code: result.exitCode, error: result.stderr.toString() };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("scope prefix, first match and exclusions", () => {
  const yaml = config(
    `{first: {patterns: ["*"], exclude-patterns: ["@fontsource/*"]}, fonts: {patterns: ["@fontsource*"]}}`
  );
  const result = run(font, yaml);
  expect(result.code).toBe(1);
  expect(result.error).toContain("fonts: @fontsource/kalam");
  expect(run(font, yaml, {}, font).code).toBe(0);
  expect(run([...font, "@fontsource/mono"], empty, {}, font).code).toBe(1);
});

test("optional peers override name allowances", () => {
  expect(run(plugin, config('{both: {patterns: ["*"]}}'), peer).code).toBe(0);
  const result = run(plugin, empty, peer, plugin);
  expect(result.code).toBe(2);
  expect(result.error).toContain("peer-linked pairs cannot be split");
  expect(run(["varlock"], empty, peer).code).toBe(0);
});

test("workspace stem and independent updater entries", () => {
  const files = {
    "packages/app/package.json":
      '{"optionalDependencies":{"@ogygia/devtools":"1"}}',
  };
  const result = run(
    ["ogygia"],
    config('{all: {patterns: ["*"]}}') + "  - package-ecosystem: npm\n",
    {},
    undefined,
    files
  );
  expect(result.code).toBe(1);
  expect(result.error).toContain("npm updates[2]");
  expect(result.error).toContain(
    'Create ogygia: ["@ogygia/devtools","ogygia"]'
  );
});

test("Renovate JSON5 applies later matching rules", () => {
  const result = run(font, "", {}, undefined, {
    "renovate.json5": `{packageRules:[
    {matchPackagePatterns:['^@fontsource'],groupName:'fonts'},
    {matchPackageNames:['@fontsource/kalam'],groupName:'override'},
  ]}`,
  });
  expect(result.code).toBe(1);
  expect(result.error).toContain("override: @fontsource/kalam");
});

test("malformed inputs fail separately", () => {
  expect(run([], "updates: false").code).toBe(2);
  expect(run([], empty, {}, undefined, { "bun.lock": "{" }).code).toBe(2);
});

test("peer-only links connect stems but substrings do not", () => {
  const names = ["vite", "vite-plugin", plugin[1], "vitest"];
  const result = run(names, config('{tools: {patterns: ["vite*"]}}'), {
    peerDependencies: { vite: "*" },
  });
  expect(result.code).toBe(1);
  expect(result.error).toContain("tools: vite, vite-plugin");
  expect(result.error).not.toContain("vitest");
  expect(result.error).toContain('Add to tools: ["@varlock/bitwarden-plugin"]');
});
