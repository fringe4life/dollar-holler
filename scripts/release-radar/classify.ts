const synonyms = {
  "lint-rule": [
    "new rule",
    "rule added",
    "eslint plugin",
    "lint",
    "rule reports",
    "rule compares",
    "kind reports",
  ],
  promoted: ["stable", "promoted", "graduated", "no longer experimental", "ga"],
  flag: [
    "flag",
    "feature flag",
    "opt in",
    "behind a flag",
    "experimental",
    "unstable",
    "future",
    "preview",
  ],
  config: ["new option", "config option", "configuration", "setting"],
};
export type Config = {
  version?: 1;
  synonyms?: Partial<Record<keyof typeof synonyms, string[]>>;
  stackTags?: Record<string, string>;
  foreignTags?: string[];
  watch?: string[];
  ignore?: { packages?: string[]; lines?: string[] };
};
export function tag(name: string, c: Config) {
  return (
    c.stackTags?.[name] ??
    (name.startsWith("@pandacss/")
      ? "pandacss"
      : name.startsWith("@sveltejs/")
        ? "svelte"
        : /^drizzle-(orm|kit)$/.test(name)
          ? "drizzle"
          : [
              "svelte",
              "eslint",
              "vite",
              "effect",
              "better-auth",
              "fallow",
              "stylelint",
            ].find((t) => t === name))
  );
}
function normalize(s: string) {
  return s
    .toLowerCase()
    .replace(/[-_]+/g, " ")
    .replace(/(\w)s\b/g, "$1")
    .replace(/\s+/g, " ");
}
function has(s: string, word: string) {
  return new RegExp(
    "\\b" + normalize(word).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b"
  ).test(s);
}
export function classify(
  notes: string,
  stack: string[],
  source?: string,
  c: Config = {}
) {
  const foreign =
    "vue react next nuxt angular astro solid remix prisma webpack steiger jest"
      .split(" ")
      .concat(c.foreignTags ?? [])
      .filter((t) => !stack.includes(t));
  const ignore = c.ignore?.lines?.map((s) => new RegExp(s, "i"));
  const tags = (s: string) =>
    stack.find((t) => !(source === "fallow" && t === source) && has(s, t)) ??
    foreign.find((t) => has(s, t));
  let heading;
  const results = [];
  for (const raw of notes.split("\n")) {
    const line = raw.trim();
    const words = normalize(
      line.replace(/side effects?/gi, "").replace(/https?:\/\/\S+/g, "")
    );
    if (/^#+ /.test(line)) {
      heading = tags(words);
      continue;
    }
    if (
      !line ||
      /updated dependencies|thanks\s+\[?@|\/compare\//i.test(line) ||
      ignore?.some((r) => r.test(line))
    )
      continue;
    const context = tags(words) ?? heading;
    if (context && foreign.includes(context)) continue;
    const prose = normalize(
      line.replace(/\x60[^\x60]*\x60|https?:\/\/\S+/g, " ")
    );
    const kind = (Object.keys(synonyms) as (keyof typeof synonyms)[]).find(
      (k) =>
        (k === "lint-rule" && /\b(?:add|added|new)\b.*\brule\b/.test(prose)) ||
        (k === "config" && /(?:^|[^\w-])--[a-z]/i.test(line)) ||
        [...synonyms[k], ...(c.synonyms?.[k] ?? [])].some((w) => has(prose, w))
    );
    if (kind)
      results.push({
        class: kind,
        stackTag: context ?? (source === "pandacss" ? source : null),
        line,
      });
  }
  return results;
}
