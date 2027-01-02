import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

type Dict = Record<string, unknown>;
type Group = (name: string) => string | undefined;

function requireInput(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error(`Invalid ${field}`);
}

function object(value: unknown, field: string): Dict {
  requireInput(
    value && typeof value === "object" && !Array.isArray(value),
    field
  );
  return value as Dict;
}

function array(value: unknown, field: string): unknown[] {
  requireInput(Array.isArray(value), field);
  return value;
}

function label(value: unknown, field: string) {
  requireInput(typeof value === "string" && value.trim(), field);
  return value;
}

function strings(value: unknown, field: string) {
  return array(value, field).map((item) => label(item, field));
}

function read(path: string, parse: (text: string) => unknown = JSON.parse) {
  try {
    return object(parse(readFileSync(path, "utf8")), path);
  } catch (error) {
    throw new Error(`${path}: ${String(error)}`, { cause: error });
  }
}

function dependencies(manifest: Dict, field: string) {
  if (!(field in manifest)) return [];
  const deps = object(manifest[field], field);
  for (const [name, version] of Object.entries(deps)) label(version, name);
  return Object.keys(deps);
}

function workspaceManifests(work: unknown) {
  if (work === undefined) return [];
  const patterns = Array.isArray(work)
    ? work
    : object(work, "workspaces").packages;
  const paths = new Set<string>();
  for (const pattern of strings(patterns, "workspaces")) {
    requireInput(
      !pattern.startsWith("/") && !pattern.split("/").includes(".."),
      "workspace path"
    );
    const glob = new Bun.Glob(join(pattern.replace(/^!/, ""), "package.json"));
    for (const path of glob.scanSync()) {
      if (path.split("/").includes("node_modules")) continue;
      if (pattern.startsWith("!")) paths.delete(path);
      else paths.add(path);
    }
  }
  return [...paths].sort().map((path) => read(path));
}

function directNames() {
  const root = read("package.json");
  const manifests = [root, ...workspaceManifests(root.workspaces)];
  const fields = ["dependencies", "devDependencies", "optionalDependencies"];
  return [
    ...new Set(
      manifests.flatMap((m) => fields.flatMap((f) => dependencies(m, f)))
    ),
  ].sort();
}

function peerMap(names: string[]) {
  const lock = read("bun.lock", Bun.JSONC.parse);
  requireInput(lock.lockfileVersion === 3, "bun.lock version");
  const packages = object(lock.packages, "bun.lock packages");
  return new Map(
    names.map((name) => {
      const entry = packages[name];
      if (entry === undefined) return [name, new Set<string>()] as const;
      const row = array(entry, `bun.lock ${name}`);
      label(row[0], `bun.lock ${name}`);
      const meta = object(row[2], `bun.lock ${name}`);
      const peers = dependencies(meta, "peerDependencies");
      if ("optionalPeers" in meta)
        peers.push(...strings(meta.optionalPeers, "optionalPeers"));
      return [name, new Set(peers)] as const;
    })
  );
}

function allowances() {
  const path = "docs/agents/dependency-groups.json";
  if (!existsSync(path)) return [];
  const config = read(path);
  requireInput(config.version === 1, path);
  return array(config.allowSplit, "allowSplit").map((value) => {
    const rule = object(value, "allowSplit entry");
    label(rule.reason, "allowSplit reason");
    const names = new Set(strings(rule.packages, "allowSplit packages"));
    requireInput(names.size >= 2, "allowSplit packages");
    return names;
  });
}

function stem(name: string) {
  return name.replace(/^@/, "").split("/")[0].split(/[-.]/)[0];
}

function families() {
  const names = directNames();
  const peers = peerMap(names);
  const allowed = allowances();
  function linked(a: string, b: string) {
    const peer = peers.get(a)?.has(b) || peers.get(b)?.has(a);
    const split = allowed.some((set) => set.has(a) && set.has(b));
    if (peer && split)
      throw new Error(`${a}, ${b}: peer-linked pairs cannot be split`);
    return peer || (!split && stem(a) === stem(b));
  }

  // Every member points to the same set after a merge.
  const components = new Map(names.map((n) => [n, new Set([n])]));
  for (const [index, a] of names.entries()) {
    for (const b of names.slice(index + 1)) {
      if (!linked(a, b)) continue;
      const left = components.get(a)!;
      const right = components.get(b)!;
      if (left === right) continue;
      for (const member of right) {
        left.add(member);
        components.set(member, left);
      }
    }
  }
  return [...new Set(components.values())]
    .filter((set) => set.size > 1)
    .map((set) => [...set].sort());
}

function glob(pattern: string) {
  const parts = pattern
    .split("*")
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(`^${parts.join(".*")}$`);
}

function dependabot(entry: Dict): Group {
  const rules = Object.entries(
    object(entry.groups === undefined ? {} : entry.groups, "groups")
  ).map(([group, value]) => {
    const rule = object(value, group);
    const include = strings(
      "patterns" in rule ? rule.patterns : ["*"],
      "patterns"
    ).map(glob);
    const exclude = strings(
      "exclude-patterns" in rule ? rule["exclude-patterns"] : [],
      "exclude-patterns"
    ).map(glob);
    return { group: label(group, "group"), include, exclude };
  });
  return (name) =>
    rules.find(
      (r) =>
        r.include.some((p) => p.test(name)) &&
        !r.exclude.some((p) => p.test(name))
    )?.group;
}

function renovate(config: Dict): Group {
  const rules = array(config.packageRules, "packageRules")
    .map((value) => {
      const rule = object(value, "packageRule");
      const names =
        "matchPackageNames" in rule
          ? strings(rule.matchPackageNames, "matchPackageNames")
          : [];
      const patterns =
        "matchPackagePatterns" in rule
          ? strings(rule.matchPackagePatterns, "matchPackagePatterns")
          : [];
      const match = [
        ...names.map((p) =>
          p.startsWith("/") && p.endsWith("/")
            ? new RegExp(p.slice(1, -1))
            : glob(p)
        ),
        ...patterns.map((p) => new RegExp(p)),
      ];
      const group =
        rule.groupName == null
          ? rule.groupName
          : label(rule.groupName, "groupName");
      return { group, match };
    })
    .reverse();
  return (name) =>
    rules.find(
      (r) => r.group !== undefined && r.match.some((p) => p.test(name))
    )?.group ?? undefined;
}

function updaters(): [string, Group][] {
  const path = ".github/dependabot.yml";
  const other = [
    "renovate.json",
    "renovate.json5",
    ".github/renovate.json",
  ].find((p) => existsSync(p));
  if (!existsSync(path) && other) {
    return [
      [
        other,
        renovate(
          read(other, other.endsWith("5") ? Bun.JSON5.parse : JSON.parse)
        ),
      ],
    ];
  }
  const result: [string, Group][] = [];
  const updates = array(read(path, Bun.YAML.parse).updates, "updates");
  for (const [i, value] of updates.entries()) {
    const entry = object(value, "update");
    const ecosystem = label(entry["package-ecosystem"], "package-ecosystem");
    if (ecosystem === "bun" || ecosystem === "npm")
      result.push([`${ecosystem} updates[${i}]`, dependabot(entry)]);
  }
  requireInput(result.length, "updater config: missing npm or bun entry");
  return result;
}

function failure(names: string[], group: Group) {
  const byGroup = new Map<string | undefined, string[]>();
  for (const name of names) {
    const key = group(name);
    byGroup.set(key, [...(byGroup.get(key) ?? []), name]);
  }
  if (byGroup.size === 1 && !byGroup.has(undefined)) return;
  const target = [...byGroup.keys()].find((key) => key !== undefined);
  const missing = names.filter((n) => !target || group(n) !== target);
  const lines = [...byGroup].map(
    ([key, members]) => `  ${key ?? "ungrouped"}: ${members.join(", ")}`
  );
  lines.sort();
  lines.push(
    `  ${target ? "Add to" : "Create"} ${target ?? stem(names[0])}: ${JSON.stringify(missing)}`
  );
  if (target)
    lines.push(
      "  Give this group precedence and remove conflicting exclusions."
    );
  return lines.join("\n");
}

if (import.meta.main) {
  try {
    const args = Bun.argv.slice(2);
    if (args.length) {
      requireInput(
        args.length === 2 && args[0] === "--root" && args[1],
        "arguments: expected --root <dir>"
      );
      process.chdir(args[1]);
    }
    const sets = families();
    for (const [entry, group] of updaters()) {
      for (const names of sets) {
        const report = failure(names, group);
        if (report) {
          console.error(`${entry}: split family\n${report}`);
          process.exitCode = 1;
        }
      }
    }
  } catch (error) {
    console.error(String(error));
    process.exitCode = 2;
  }
}
