import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { classify, tag, type Config } from "./classify";
import { provider } from "./notes";

type Bump = { package: string; from: string; to: string };
export type Finding = Bump &
  ReturnType<typeof classify>[number] & { version: string; url: string };
const { order, satisfies } = Bun.semver;
const valid = (v: string) => /^\d+\.\d+\.\d+/.test(v) && satisfies(v, v);
export function snapshot(ref?: string) {
  function file(path: string) {
    if (!ref) return readFileSync(path, "utf8");
    const p = Bun.spawnSync([
      "git",
      "show",
      "--end-of-options",
      ref + ":" + path,
    ]);
    if (p.exitCode) throw Error("Cannot read " + ref + ":" + path);
    return p.stdout.toString();
  }
  return resolveDirect(file);
}

export function resolveDirect(file: (path: string) => string) {
  const manifest = JSON.parse(file("package.json"));
  const deps: Record<string, string> = {
    ...manifest.dependencies,
    ...manifest.devDependencies,
  };
  type Lock = {
    packages: Record<string, [string]>;
    workspaces: Record<string, { version: string }>;
  };
  let lock: Lock | undefined;
  for (const [pkg, value] of Object.entries(deps)) {
    if (valid(value)) continue;
    lock ??= Bun.JSONC.parse(file("bun.lock")) as Lock;
    const resolved = lock.packages[pkg]?.[0]?.slice(pkg.length + 1);
    deps[pkg] = resolved?.startsWith("workspace:")
      ? lock.workspaces[resolved.slice(10)]?.version
      : resolved;
  }
  return deps;
}
export function bumps(a: Record<string, string>, b: Record<string, string>) {
  return Object.entries(b).flatMap(([pkg, to]) =>
    a[pkg] && to && order(a[pkg], to) < 0
      ? [{ package: pkg, from: a[pkg], to }]
      : []
  );
}
export function checklist(rows: Finding[]) {
  return (
    rows
      .map(
        (r) =>
          `- [ ] **${r.class}**${r.stackTag ? " (" + r.stackTag + ")" : ""} [${r.package} ${r.version}](${r.url}) — ${r.line.replace(/^[-*] /, "")}`
      )
      .join("\n") || "No findings."
  );
}
function markdown(rows: Finding[]) {
  const groups = Map.groupBy(rows, (r) => r.package + " " + r.version);
  return (
    Array.from(groups, ([key, items]) => {
      const counts = Object.entries(Object.groupBy(items, (r) => r.class)).map(
        ([k, list]) => k + " " + list.length
      );
      const rules = items
        .filter((r) => r.class === "lint-rule")
        .map((r) => r.line.match(/\x60(\w+(-\w+)+)\x60/)?.[1])
        .filter(Boolean);
      return (
        "- [" +
        key +
        "](" +
        items[0].url +
        ") — " +
        counts.join(", ") +
        (rules.length ? " (" + rules.join(", ") + ")" : "")
      );
    }).join("\n") || "No findings."
  );
}
async function main() {
  const single = { type: "string" } as const;
  const many = { ...single, multiple: true } as const;
  const { values: v } = parseArgs({
    options: {
      "from-ref": single,
      "to-ref": single,
      package: many,
      from: many,
      to: many,
      json: single,
      md: single,
      "notes-dir": single,
    },
  });
  const explicit = !!v.package;
  if (
    explicit
      ? v["from-ref"] ||
        v["to-ref"] ||
        v.package?.length !== v.from?.length ||
        v.package?.length !== v.to?.length
      : !v["from-ref"] || !v["to-ref"] || v.from || v.to
  )
    throw Error("Pass two refs or repeated --package --from --to triples");
  const config = Bun.file("docs/agents/release-radar.json");
  const c: Config = (await config.exists())
    ? await config.json()
    : { version: 1 };
  if (c.version !== 1) throw Error("Unsupported config");
  const deps = snapshot(v["to-ref"]);
  const list =
    v.package?.map((pkg, i) => ({
      package: pkg,
      from: v.from![i],
      to: v.to![i],
    })) ?? bumps(snapshot(v["from-ref"]), deps);
  const stack = [
    ...new Set(Object.keys(deps).flatMap((pkg) => tag(pkg, c) ?? [])),
  ];
  const source = provider(v["notes-dir"]);
  const rows: Finding[] = [];
  if (explicit)
    for (const pkg of c.watch ?? []) {
      if (
        c.ignore?.packages?.includes(pkg) ||
        list.some((b) => b.package === pkg)
      )
        continue;
      const to = Object.keys(await source.versions(pkg))
        .filter(valid)
        .sort(order)
        .at(-1);
      if (to) list.push({ package: pkg, from: deps[pkg] ?? to, to });
    }
  for (const bump of list) {
    const { package: pkg, from, to } = bump;
    if (!/^(@[\w.-]+\/)?[\w.-]+$/.test(pkg) || !valid(from) || !valid(to))
      throw Error("Invalid bump " + JSON.stringify(bump));
    if (c.ignore?.packages?.includes(pkg) || order(from, to) > 0) continue;
    const versions = Object.keys(await source.versions(pkg))
      .filter(valid)
      .sort(order);
    if (!versions.length && !v["notes-dir"])
      throw Error("No versions for " + pkg);
    for (const version of versions) {
      if (
        order(version, to) > 0 ||
        (order(version, from) <= 0 &&
          !(from === to && version === to && c.watch?.includes(pkg)))
      )
        continue;
      const seen = new Set<string>();
      for (const { body, url } of await source.read(pkg, version)) {
        for (const hit of classify(body, stack, tag(pkg, c), c)) {
          if (seen.has(hit.line)) continue;
          seen.add(hit.line);
          rows.push({ ...bump, version, ...hit, url });
        }
      }
    }
  }
  if (v.json) await Bun.write(v.json, JSON.stringify(rows, null, 2));
  if (v.md) await Bun.write(v.md, markdown(rows) + "\n");
  console.log(markdown(rows));
}
if (import.meta.main)
  main().catch((e) => {
    console.error(e.message);
    process.exitCode = 2;
  });
