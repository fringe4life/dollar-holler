/**
 * Measure what still fails with Panda's two strict modes on.
 *
 * `strictTokens` and `strictPropertyValues` are on unconditionally in
 * `panda.config.ts` and there is no `presetPanda` behind them, so a raw value
 * (`color: "#fff"`, `transitionDuration: "0.01ms"`) has nothing to resolve
 * against. They are still TypeScript-only switches: Panda rewrites the
 * generated `styled-system` types and says nothing at runtime or during
 * `panda build`, so the violations only exist as `svelte-check` diagnostics —
 * one per property. This script groups that pile the way Panda groups tokens,
 * which makes it the regression inventory for the vocabulary in `theme/`.
 *
 * Category names come from the generated types themselves, not from a hardcoded
 * list: `svelte-check` reports `ConditionalValue<SpacingValue>`, and
 * `styled-system/types/system.d.ts` defines `SpacingValue` in terms of
 * `TokenValue<"spacing">`. An alias with no `TokenValue` (`RotateValue`,
 * `TranslateValue`) is a built-in CSS property value, i.e. the
 * `strictPropertyValues` half of the switch.
 *
 * Run through the package scripts so the right env reaches both Panda and
 * SvelteKit — the Panda Vite plugin regenerates `styled-system` during
 * `svelte-kit sync`, which `svelte-check` triggers, so the switch has to be set
 * on the check command and not only on `panda build`:
 *
 *     bun run strict:report                    # both modes, two check runs
 *     bun run strict:report --flag tokens      # one mode
 *     bun run strict:report --from log.txt     # parse an existing log
 *     bun run strict:report --from-tokens a.txt --from-values b.txt
 *     bun run strict:report --write docs/pandacss-strict-tokens.md
 *
 * Each switch gets its own run: they are not independent, because
 * `strictTokens` also tightens the built-in CSS properties, and only the runs
 * can say which switch actually rejects a value.
 *
 * `--write` only replaces the blocks between the `strict-report` and
 * `escape-report` markers in that file, so the narrative around them survives.
 * A missing file is created from `PAGE_SKELETON`; the page is gitignored.
 *
 * @see https://panda-css.com/docs/references/config#stricttokens
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import presetBase from "@pandacss/preset-base";
import { tokens as baseTokens } from "../theme/tokens.ts";
import { semanticTokens } from "../theme/semantic-tokens.ts";

/** Marker pair that fences the generated block inside the docs page. */
export const REPORT_START = "<!-- strict-report:start -->";
export const REPORT_END = "<!-- strict-report:end -->";

const SYSTEM_TYPES = "styled-system/types/system.d.ts";

/** Which switch rejected the value. */
export type Flag = "tokens" | "values";

export type Diagnostic = {
  column: number;
  file: string;
  line: number;
  message: string;
};

export type Violation = {
  category: string;
  column: number;
  file: string;
  /** Raw value as TypeScript printed it: `0.01ms`, `number`, `22%`. */
  literal: string;
  line: number;
  /** Nearest style-object key, when the source still shows one. */
  property: string | null;
  /** Every switch that rejects this value on its own. */
  switches: Flag[];
};

/** One `svelte-check` run made with a single switch on. */
export type Run = { diagnostics: Diagnostic[]; flag: Flag };

/**
 * Placeholder for a built-in CSS property whose value list Panda inlines into
 * the message instead of naming an alias. The property name replaces it.
 */
const INLINE_UNION = "inline";

/** Keys that only carry a condition; the real property is their parent. */
const CONDITION_KEY =
  /^(?:base|sm|md|lg|xl|2xl|3xl|4xl|5xl|_[\w-]+|@[\w-]+(?:\/[\w-]+)?)$/;

const MACHINE_LINE =
  /^\d+ (?:ERROR|WARNING) "((?:[^"\\]|\\.)*)" (\d+):(\d+) "((?:[^"\\]|\\.)*)"$/;

const FIRST_MISMATCH =
  /Type '((?:[^'\\]|\\.)*)' is not assignable to type '((?:[^'\\]|\\.)*)'/;

const TOKEN_ALIAS = /export type (\w+?)Value =[^\n]*?TokenValue<"(\w+)">/;

const PROPERTY_KEY = /([A-Za-z_$][\w$]*)\s*:/g;

/**
 * `svelte-check --output machine` escapes its strings for a log line, not quite
 * for JSON — decoding by hand keeps a stray escape from killing the whole run.
 */
const decode = (escaped: string): string =>
  escaped.replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_match, sequence: string) => {
    switch (sequence) {
      case "n":
        return "\n";
      case "r":
        return "\r";
      case "t":
        return "\t";
      case "b":
        return "\b";
      case "f":
        return "\f";
      default:
        return sequence;
    }
  });

export const parseDiagnostics = (text: string): Diagnostic[] => {
  const diagnostics: Diagnostic[] = [];
  for (const line of text.split("\n")) {
    const match = MACHINE_LINE.exec(line);
    if (!match) {
      continue;
    }
    diagnostics.push({
      column: Number(match[3]),
      file: decode(match[1] ?? ""),
      line: Number(match[2]),
      message: decode(match[4] ?? ""),
    });
  }
  return diagnostics;
};

/** One property's value against the type Panda wanted it to be. */
export type Mismatch = { literal: string; type: string };

/**
 * TypeScript chains every member of the argued object literal into one message,
 * so a diagnostic for the third property still starts with the first property's
 * mismatch. Callers pick the pair that matches the source they are looking at.
 */
export const mismatches = (message: string): Mismatch[] => {
  const found: Mismatch[] = [];
  const pattern = new RegExp(FIRST_MISMATCH.source, "g");
  for (const match of message.matchAll(pattern)) {
    const raw = decode(match[1] ?? "");
    const quoted = /^"(.*)"$/.exec(raw);
    found.push({
      literal: quoted ? (quoted[1] ?? raw) : raw,
      type: decode(match[2] ?? ""),
    });
  }
  return found;
};

/**
 * Map `<Category>Value` onto the Panda token category it is built from.
 * Aliases absent here are plain CSS property values, not tokens.
 */
export const tokenCategories = (systemTypes: string): Map<string, string> => {
  const categories = new Map<string, string>();
  for (const match of systemTypes.matchAll(
    new RegExp(TOKEN_ALIAS.source, "g")
  )) {
    const alias = match[1];
    const category = match[2];
    if (alias && category) {
      // Reported as `ConditionalValue<SpacingValue>`; the alias text drops it.
      categories.set(`${alias}Value`, category);
    }
  }
  return categories;
};

/** Which switch rejected the value: the token one or the property-value one. */
export const classify = (
  typeText: string,
  aliases: Map<string, string>
): { category: string; flag: Flag } | null => {
  const inner = /^ConditionalValue<([\s\S]*)>$/.exec(typeText);
  if (!inner) {
    return null;
  }

  const alias = /^([A-Za-z_$][\w$]*)$/.exec(inner[1] ?? "");
  if (!alias) {
    // An inline union is a built-in CSS property's own value list.
    return { category: INLINE_UNION, flag: "values" };
  }

  const name = alias[1] ?? "";
  const category = aliases.get(name);
  if (category) {
    return { category, flag: "tokens" };
  }
  // `RotateValue`, `TranslateValue`, … — CSS values with no token scale.
  return { category: `property value (${name})`, flag: "values" };
};

/**
 * Nearest style-object key above the diagnostic, plus where that key sits in
 * the file so its own value can be read back. Values can sit on the line after
 * their key, so the window looks back far enough to catch
 * `transitionTimingFunction:` followed by a conditional object.
 */
export const locateProperty = (
  source: string,
  line: number,
  column: number
): { offset: number; property: string | null } | null => {
  const lines = source.split("\n");
  const from = Math.max(0, line - 10);
  const windowLines = lines.slice(from, line);
  if (windowLines.length === 0) {
    return null;
  }

  const windowStart = lines
    .slice(0, from)
    .reduce((sum, text) => sum + text.length + 1, 0);
  const offset =
    windowLines.slice(0, -1).reduce((sum, text) => sum + text.length + 1, 0) +
    Math.max(0, column - 1);

  // Svelte reports the diagnostic at the property key, not at the value, so a
  // key starting exactly on the offset is the one to keep.
  const keys: Array<{ at: number; name: string }> = [];
  for (const match of windowLines.join("\n").matchAll(PROPERTY_KEY)) {
    if ((match.index ?? 0) > offset) {
      break;
    }
    if (match[1]) {
      keys.push({ at: windowStart + (match.index ?? 0), name: match[1] });
    }
  }

  const meaningful = keys.filter((key) => !CONDITION_KEY.test(key.name));
  const chosen = meaningful.at(-1) ?? keys.at(-1);
  return chosen ? { offset: chosen.at, property: chosen.name } : null;
};

export const resolveProperty = (
  source: string,
  line: number,
  column: number
): string | null => locateProperty(source, line, column)?.property ?? null;

/**
 * The message chains every member of the object, so the pair whose value sits
 * under the property the diagnostic points at comes first. A diagnostic about a
 * nested object (`_disabled: iconRest`) leads with the whole object type, and
 * its members only show up further down the chain.
 */
export const rankMismatches = (
  pairs: Mismatch[],
  source: string | null,
  located: { offset: number } | null
): Mismatch[] => {
  const segment =
    source && located ? source.slice(located.offset, located.offset + 200) : "";

  const score = (pair: Mismatch): number => {
    if (
      segment.includes(`"${pair.literal}"`) ||
      segment.includes(`'${pair.literal}'`)
    ) {
      return 0;
    }
    if (pair.literal === "number" && /:\s*[{-\d]/.test(segment.slice(0, 48))) {
      return 1;
    }
    return 2;
  };

  return [...pairs].sort((left, right) => score(left) - score(right));
};

/** Token names this project actually defines, per category. */
export const localTokens = (): Map<string, string[]> => {
  const categories = new Map<string, string[]>();
  const add = (group: unknown, category: string): void => {
    if (!group || typeof group !== "object") {
      return;
    }
    const names = Object.keys(group as Record<string, unknown>);
    categories.set(category, [...(categories.get(category) ?? []), ...names]);
  };

  for (const [category, group] of Object.entries(baseTokens)) {
    add(group, category);
  }
  for (const [category, group] of Object.entries(semanticTokens)) {
    add(group, category);
  }
  return categories;
};

/**
 * The vocabulary the presets still contribute, per category.
 *
 * `presetBase` carries utilities, conditions and patterns, not tokens, and
 * `presetPanda` is no longer loaded, so this is empty by design: every name the
 * report offers is now one the project owns. Kept so the rendered columns can
 * still distinguish "ours" from "inherited" if a preset ever comes back.
 */
export const presetTokens = (): Map<string, string[]> => {
  const categories = new Map<string, string[]>();
  const add = (preset: unknown): void => {
    const theme = (preset as { theme?: { tokens?: Record<string, unknown> } })
      .theme;
    for (const [category, group] of Object.entries(theme?.tokens ?? {})) {
      if (!group || typeof group !== "object") {
        continue;
      }
      categories.set(category, [
        ...(categories.get(category) ?? []),
        ...Object.keys(group as Record<string, unknown>),
      ]);
    }
  };

  add(presetBase);
  return categories;
};

type SourceReader = (file: string) => string | null;

const pickMismatch = (
  message: string,
  source: string | null,
  located: ReturnType<typeof locateProperty>,
  aliases: Map<string, string>
): {
  classified: NonNullable<ReturnType<typeof classify>>;
  pick: Mismatch;
} | null => {
  for (const pair of rankMismatches(mismatches(message), source, located)) {
    const candidate = classify(pair.type, aliases);
    if (candidate) {
      return { classified: candidate, pick: pair };
    }
  }
  return null;
};

const recordDiagnostic = (
  byLocation: Map<string, Violation>,
  run: Run,
  diagnostic: Diagnostic,
  aliases: Map<string, string>,
  readSource: SourceReader
): void => {
  const key = `${diagnostic.file}:${diagnostic.line}:${diagnostic.column}`;
  const existing = byLocation.get(key);
  if (existing) {
    if (!existing.switches.includes(run.flag)) {
      existing.switches.push(run.flag);
    }
    return;
  }

  const source = readSource(diagnostic.file);
  const located = source
    ? locateProperty(source, diagnostic.line, diagnostic.column)
    : null;
  const chosen = pickMismatch(diagnostic.message, source, located, aliases);
  if (!chosen) {
    return;
  }

  const property = located?.property ?? null;
  byLocation.set(key, {
    // A built-in CSS property carries no token scale, so its own name is
    // the most useful bucket — `translate`, `rotate`, `appearance`, not
    // "CSS value" twice under different aliases.
    category:
      chosen.classified.flag === "values" && property !== null
        ? `property value (${property})`
        : chosen.classified.category,
    column: diagnostic.column,
    file: diagnostic.file,
    line: diagnostic.line,
    literal: chosen.pick.literal,
    property,
    switches: [run.flag],
  });
};

/**
 * One violation per style property, with the switches that reject it. The two
 * runs overlap — `strictTokens` also tightens the built-in CSS properties — so
 * membership in each run is the only honest way to say which switch owns what.
 */
export const collect = (
  runs: Run[],
  aliases: Map<string, string>
): Violation[] => {
  const sources = new Map<string, string>();
  const readSource: SourceReader = (file) => {
    const cached = sources.get(file);
    if (cached !== undefined) {
      return cached;
    }
    try {
      const text = readFileSync(file, "utf8");
      sources.set(file, text);
      return text;
    } catch {
      return null;
    }
  };

  const byLocation = new Map<string, Violation>();
  for (const run of runs) {
    for (const diagnostic of run.diagnostics) {
      recordDiagnostic(byLocation, run, diagnostic, aliases, readSource);
    }
  }
  return [...byLocation.values()];
};

type ValueEntry = {
  count: number;
  places: string[];
  properties: Map<string, number>;
};

type CategoryEntry = {
  count: number;
  flags: Set<Flag>;
  values: Map<string, ValueEntry>;
};

type Grouped = {
  categories: Map<string, CategoryEntry>;
  files: Map<string, { count: number; flags: Set<Flag> }>;
  total: number;
};

const group = (violations: Violation[]): Grouped => {
  const categories = new Map<string, CategoryEntry>();
  const files = new Map<string, { count: number; flags: Set<Flag> }>();

  for (const violation of violations) {
    const category = categories.get(violation.category) ?? {
      count: 0,
      flags: new Set<Flag>(),
      values: new Map<string, ValueEntry>(),
    };
    categories.set(violation.category, category);
    category.count += 1;
    for (const flag of violation.switches) {
      category.flags.add(flag);
    }

    const value = category.values.get(violation.literal) ?? {
      count: 0,
      places: [],
      properties: new Map<string, number>(),
    };
    value.count += 1;
    value.places.push(`${violation.file}:${violation.line}`);
    if (violation.property) {
      const seenAt = value.properties.get(violation.property) ?? 0;
      value.properties.set(violation.property, seenAt + 1);
    }
    category.values.set(violation.literal, value);

    const file = files.get(violation.file) ?? {
      count: 0,
      flags: new Set<Flag>(),
    };
    file.count += 1;
    for (const flag of violation.switches) {
      file.flags.add(flag);
    }
    files.set(violation.file, file);
  }

  return { categories, files, total: violations.length };
};

const PLACES_SHOWN = 4;
const VALUES_SHOWN = 12;

const plural = (count: number, word: string): string =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

const flagLabel = (flags: Set<Flag>): string => {
  if (flags.size === 2) {
    return "both";
  }
  return flags.has("tokens") ? "strictTokens" : "strictPropertyValues";
};

const byCount = <T>(entries: [string, T][], count: (value: T) => number) =>
  entries.sort((left, right) => count(right[1]) - count(left[1]));

const placesCell = (places: string[]): string => {
  const shown = places.slice(0, PLACES_SHOWN).join(", ");
  const rest = places.length - PLACES_SHOWN;
  return rest > 0 ? `${shown} _+${rest}_` : shown;
};

/** Built-in CSS values have no scale at all, so the token columns are noise. */
const isPropertyValue = (category: string): boolean =>
  category.startsWith("property value (");

const availableCell = (
  category: string,
  local: Map<string, string[]>,
  preset: Map<string, string[]>
): string => {
  if (isPropertyValue(category)) {
    return "—";
  }
  const names = local.get(category) ?? [];
  if (names.length === 0) {
    return `${preset.get(category)?.length ?? 0} preset`;
  }
  return `${names.length} local`;
};

/** Preset names are only worth listing while they still fit on one line. */
const PRESET_NAMES_SHOWN = 8;

const scaleLine = (
  category: string,
  local: Map<string, string[]>,
  preset: Map<string, string[]>
): string => {
  if (isPropertyValue(category)) {
    return "No token scale here: Panda checks the value against its own CSS value list, and `[value]` opts out of the check.";
  }

  const names = local.get(category) ?? [];
  const fromPreset = preset.get(category) ?? [];
  const presetText =
    fromPreset.length === 0
      ? "the Panda preset has no tokens in it either, so the scale has to be created"
      : `Panda preset: ${fromPreset
          .slice(0, PRESET_NAMES_SHOWN)
          .map((name) => `\`${name}\``)
          .join(
            ", "
          )}${fromPreset.length > PRESET_NAMES_SHOWN ? `, +${fromPreset.length - PRESET_NAMES_SHOWN}` : ""}`;

  return names.length > 0
    ? `Project tokens: ${names.map((name) => `\`${name}\``).join(", ")}.`
    : `No project tokens. ${presetText}.`;
};

/**
 * TypeScript prints object values as types — `{ readonly base: 2; readonly md:
 * 5; }` — which is unreadable in a table. Reduce it to the keys and the values
 * it actually wrote.
 */
export const displayLiteral = (literal: string): string => {
  if (!literal.startsWith("{")) {
    return literal;
  }

  const entries = literal
    .replace(/^\{|[};]$/g, "")
    .split(";")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const separator = entry.indexOf(":");
      const rawKey = separator < 0 ? entry : entry.slice(0, separator);
      const key = rawKey
        .trim()
        .replace(/^readonly\s+/, "")
        .replace(/^"|"$/g, "");
      const rawValue = separator < 0 ? "" : entry.slice(separator + 1).trim();
      return rawValue === "" || rawValue === "number" || rawValue === "string"
        ? key
        : `${key}: ${rawValue}`;
    });

  return `{ ${entries.join(", ")} }`;
};

const PROPERTIES_SHOWN = 3;

const valueRows = (values: Map<string, ValueEntry>): string[] => {
  const rows = byCount([...values], (value) => value.count).slice(
    0,
    VALUES_SHOWN
  );
  const lines = rows.map(([literal, value]) => {
    const properties =
      byCount([...value.properties], (count) => count)
        .slice(0, PROPERTIES_SHOWN)
        .map(([property]) => property)
        .join(", ") || "—";
    return `| \`${displayLiteral(literal)}\` | ${value.count} | ${properties} | ${placesCell(value.places)} |`;
  });
  const hidden = values.size - rows.length;
  if (hidden > 0) {
    lines.push(`| _${hidden} more distinct value(s)_ | | | |`);
  }
  return lines;
};

export const renderReport = (
  violations: Violation[],
  local: Map<string, string[]>,
  preset: Map<string, string[]>
): string => {
  const { categories, files, total } = group(violations);
  const ownedBy = (flag: Flag): number =>
    violations.filter((violation) => violation.switches.includes(flag)).length;
  const both = violations.filter(
    (violation) => violation.switches.length === 2
  ).length;

  const ordered = byCount([...categories], (category) => category.count);
  const ranBoth =
    ownedBy("tokens") > 0 && ownedBy("values") > 0
      ? true
      : new Set(violations.flatMap((violation) => violation.switches)).size > 1;

  const headline = ranBoth
    ? `**${total}** style values in **${files.size}** files fail. ` +
      `\`strictTokens\` rejects ${ownedBy("tokens") === total ? "every one of them" : `${ownedBy("tokens")} of them`}; ` +
      `\`strictPropertyValues\` rejects ${ownedBy("values")} as well` +
      ` (${both} of those carry both switches).`
    : `**${total}** style values in **${files.size}** files fail under \`${ownedBy("tokens") > 0 ? "strictTokens" : "strictPropertyValues"}\`.`;

  const lines: string[] = [
    headline,
    "",
    "| Category | Switch | Violations | Distinct values | Tokens available |",
    "| --- | --- | --- | --- | --- |",
  ];

  for (const [category, entry] of ordered) {
    lines.push(
      `| \`${category}\` | ${flagLabel(entry.flags)} | ${entry.count} | ${entry.values.size} | ${availableCell(category, local, preset)} |`
    );
  }
  lines.push("");

  for (const [category, entry] of ordered) {
    lines.push(
      `### \`${category}\` — ${entry.count}`,
      "",
      scaleLine(category, local, preset),
      "",
      "| Value | Count | Property | Where |",
      "| --- | --- | --- | --- |",
      ...valueRows(entry.values),
      "",
      `Switch: ${flagLabel(entry.flags)}.`,
      ""
    );
  }

  lines.push(
    "### By file",
    "",
    "| File | Violations | Switch |",
    "| --- | --- | --- |"
  );
  for (const [file, entry] of byCount([...files], (item) => item.count)) {
    lines.push(`| \`${file}\` | ${entry.count} | ${flagLabel(entry.flags)} |`);
  }
  lines.push("");
  return lines.join("\n");
};

export const applyReport = (page: string, report: string): string | null => {
  const start = page.indexOf(REPORT_START);
  const end = page.indexOf(REPORT_END);
  if (start < 0 || end < start) {
    return null;
  }
  return `${page.slice(0, start + REPORT_START.length)}\n\n${report}\n${page.slice(end)}`;
};

/**
 * Both modes are on unconditionally in `panda.config.ts`, so one run says it
 * all: every diagnostic here is a value the vocabulary refuses.
 */
const runCheck = (): string => {
  const env: NodeJS.ProcessEnv = { ...process.env };
  env.VARLOCK_ENV ??= "test";

  const result = spawnSync(
    process.execPath,
    [
      "x",
      "svelte-check",
      "--tsconfig",
      "./tsconfig.json",
      "--output",
      "machine",
    ],
    { encoding: "utf8", env, maxBuffer: 128 * 1024 * 1024 }
  );
  if (result.error) {
    throw result.error;
  }
  return `${result.stdout ?? ""}${result.stderr ?? ""}`;
};

const argValue = (name: string): string | undefined => {
  const index = process.argv.indexOf(name);
  return index < 0 ? undefined : process.argv[index + 1];
};

const asFlag = (raw: string | undefined): Flag | "both" =>
  raw === "tokens" || raw === "values" ? raw : "both";

/**
 * Every check rewrites `styled-system` with the types of the switch it ran with,
 * so the left-over output is whichever switch went last. The alias → category
 * map is read from that output, and a loose build names fewer aliases, which
 * silently re-buckets the report. Regenerate once with both switches on so the
 * map does not depend on run order.
 */
const normalizeTypes = (): void => {
  const env: NodeJS.ProcessEnv = { ...process.env };
  env.VARLOCK_ENV ??= "test";

  const result = spawnSync(process.execPath, ["x", "panda", "codegen"], {
    encoding: "utf8",
    env,
  });
  if (result.status !== 0) {
    throw new Error(
      `panda codegen failed: ${result.stderr || result.stdout || "no output"}`
    );
  }
};

/** Reuse a captured log instead of paying for another `svelte-check` run. */
const runFrom = (flag: Flag): Run => {
  const cached = argValue(
    flag === "tokens" ? "--from-tokens" : "--from-values"
  );
  const log = cached ? readFileSync(cached, "utf8") : runCheck();
  return { diagnostics: parseDiagnostics(log), flag };
};

/* ------------------------------------------------------------------------- *
 * Escapes
 *
 * `strictTokens` stops at the type system, and `[value]` is a type-level
 * opt-out: `fontSize: "[lg]"` type-checks and emits `font-size: lg`, which the
 * browser drops. `transitionDuration: "[520ms]"` type-checks too, and is a raw
 * value in a design system that has a duration scale. A style-prop array is
 * worse than either, because Panda reads it as one value per breakpoint:
 * `transitionProperty: ["rotate", "translate"]` emitted `rotate` at base,
 * `translate` above `sm`, and nothing at every width.
 *
 * So the escapes are audited as text, next to the type-level inventory. Both
 * halves report into the same page.
 * ------------------------------------------------------------------------- */

/** Every name in the vocabulary, across every category. */
export const tokenNames = (): Set<string> => {
  const names = new Set<string>();
  const add = (group: unknown): void => {
    if (!group || typeof group !== "object") {
      return;
    }
    for (const name of Object.keys(group as Record<string, unknown>)) {
      names.add(name);
    }
  };

  for (const group of Object.values(baseTokens)) {
    add(group);
  }
  for (const group of Object.values(semanticTokens)) {
    add(group);
  }
  return names;
};

/** The names one token category defines, base scales and roles together. */
export const categoryNames = (category: string): Set<string> => {
  const names = new Set<string>();
  const groups = [
    (baseTokens as Record<string, unknown>)[category],
    (semanticTokens as Record<string, unknown>)[category],
  ];
  for (const group of groups) {
    if (group && typeof group === "object") {
      for (const name of Object.keys(group as Record<string, unknown>)) {
        names.add(name);
      }
    }
  }
  return names;
};

/**
 * Values that are CSS keywords, not names that went stale.
 *
 * A bracket escape is only a token bug when the brackets wrapped a *name* —
 * `fontSize: "[lg]"` emits `font-size: lg`, which the browser drops. That test
 * cannot be "is this string a token name anywhere in the vocabulary", because
 * the vocabulary and the CSS keyword list overlap: `none` is a line-height and
 * also how you switch an animation off, and the ten `animation: "[none]"` calls
 * that turn motion off under `prefers-reduced-motion` are correct.
 *
 * So the tie is broken toward the keyword: a value that is both is read as the
 * value CSS defines. Keyword escapes are how a component turns something off,
 * and the vocabulary deliberately has no token for "off".
 */
export const CSS_WIDE_KEYWORDS: ReadonlySet<string> = new Set([
  "inherit",
  "initial",
  "unset",
  "revert",
  "revert-layer",
]);

export const CSS_KEYWORDS: ReadonlySet<string> = new Set([
  ...CSS_WIDE_KEYWORDS,
  // `none` and the other keywords a property accepts as a switch
  "none",
  "auto",
  "normal",
  "contents",
  "hidden",
  "visible",
  "collapse",
  "transparent",
  "currentcolor",
  "min-content",
  "max-content",
  "fit-content",
  "stretch",
  "baseline",
  "middle",
  "ellipsis",
  "nowrap",
  "pre",
  "pre-wrap",
  "break-word",
  "pointer",
  "default",
  // border and stroke styles
  "solid",
  "dashed",
  "dotted",
  "double",
  "inset",
  "outset",
  // animation fill / play state
  "both",
  "forwards",
  "backwards",
  "running",
  "paused",
]);

/**
 * `^\d+(\.\d+)?ms$` is the duration that should have been a token. Seconds are
 * left alone on purpose: the scale is in milliseconds and a period in seconds
 * is an ambient cycle (the landing orb's 31s), not an interface duration.
 */
const RAW_DURATION = /\b\d+(?:\.\d+)?ms\b/;

/** A curve written out instead of named: `cubic-bezier(...)`, `ease-in`, `ease`. */
const RAW_EASING =
  /cubic-bezier\(|(?<![\w-])ease(?:-in-out|-in|-out)?(?![\w-])|(?<![\w-])linear(?!\()/;

/** One style-prop key whose value is an inline array of string literals. */
const ARRAY_VALUE =
  /\b([A-Za-z][\w-]*):\s*\[(\s*(?:(?:"[^"]*"|'[^']*')\s*(?:,\s*)?)+)\]/;

const BRACKET_ESCAPE = /(["'`])\[([^"'`\\]*)\]\1/g;

/**
 * A leading written as a length. `lineHeight: "1.45"` is the number; `1.45rem`
 * is a font size, and a codemod that rewrote the first into the second squashed
 * a header plate to a fraction of a line's height. Rem and px only: `1.5em` is a
 * legitimate leading.
 */
const LEADING_LENGTH = /\blineHeight\s*:\s*["'`]([\d.]+(?:rem|px))["'`]/;

/**
 * A duration written as a name. The scale is `tick`, `quick`, `enter`, `slow`
 * (plus `instant`); anything else is a leftover from a scale that moved, and it
 * resolves to `var(--durations-<name>)`, which is undefined.
 *
 * This is the half the type gate cannot see: a pattern transform returns a plain
 * object, so `transitionDuration: "normal"` inside `definePattern` compiles.
 */
const DURATION_LITERAL =
  /\b((?:transition|animation)Duration)\s*:\s*["']([^"']+)["']/g;

/**
 * Whether a file builds style objects. `seed.ts` and the sanitiser config hold
 * ordinary arrays of data, and a `key: ["a", "b"]` there is a list, not a
 * breakpoint shorthand — only files that import the style system can hold a
 * style-prop array or a style value of the wrong shape.
 */
const STYLE_IMPORT =
  /(?:from\s+["'][^"']*styled-system)|\bdefine(?:Pattern|Recipe|Styles|SlotRecipe)\s*\(/;

export type EscapeKind =
  | "array-value"
  | "bracket-token"
  | "raw-duration"
  | "raw-easing"
  | "rem-line-height"
  | "unknown-duration";

export type EscapeFinding = {
  file: string;
  hint: string;
  kind: EscapeKind;
  line: number;
  value: string;
};

const ESCAPE_HINTS: Record<EscapeKind, string> = {
  "array-value":
    'Panda reads an array as one value per breakpoint. Join them: "a, b".',
  "bracket-token":
    "A token name inside `[...]` is emitted as-is. Drop the brackets.",
  "raw-duration":
    "Named duration, or a `{durations.x}` reference inside `[...]`.",
  "raw-easing": "One of the six curves, or a `{easings.x}` reference.",
  "rem-line-height":
    "Leading is a unitless token (`snug`, `tight`). A rem there is a length.",
  "unknown-duration":
    "`tick`, `quick`, `enter`, `slow` or `instant`, not a retired name.",
};

/** Walk `src/` without following symlinks; `src/error.html` is not here. */
export const sourceFiles = (root = "src", seen: string[] = []): string[] => {
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = `${root}/${entry.name}`;
    if (entry.isDirectory()) {
      sourceFiles(path, seen);
    } else if (
      /\.(svelte|ts)$/.test(entry.name) &&
      !/\.test\.ts$/.test(entry.name)
    ) {
      seen.push(path);
    }
  }
  return seen;
};

/** Comments carry examples of the very thing being banned; drop them first. */
const withoutComments = (source: string): string =>
  source
    .replace(/\/\*[\s\S]*?\*\//g, (chunk) => chunk.replace(/[^\n]/g, " "))
    .replace(/(^|[^:])\/\/[^\n]*/g, (chunk) => chunk.replace(/[^\n]/g, " "));

/**
 * `tokens` is the vocabulary, `keywords` the CSS values a component may write
 * through the escape hatch. A name in both is read as the keyword — see
 * {@link CSS_KEYWORDS}.
 */
export const classifyEscape = (
  value: string,
  tokens: Set<string>,
  keywords: ReadonlySet<string> = CSS_KEYWORDS
): EscapeKind | null => {
  if (RAW_DURATION.test(value)) {
    return "raw-duration";
  }
  if (RAW_EASING.test(value)) {
    return "raw-easing";
  }
  // A bare identifier that names a token is the `[lg]`/`[fast]` bug; a bare
  // CSS keyword (`[none]`, `[inherit]`, `[flex]`) is a legitimate escape.
  if (
    /^[A-Za-z][\w-]*$/.test(value) &&
    tokens.has(value) &&
    !keywords.has(value)
  ) {
    return "bracket-token";
  }
  return null;
};

export type EscapeScanOptions = {
  /** Every token name, across every category. */
  tokens?: Set<string>;
  /** Names the duration scale and its roles define. */
  durations?: Set<string>;
  /** CSS keywords that may appear inside `[...]`. */
  keywords?: ReadonlySet<string>;
};

export const collectEscapes = (
  files: string[],
  options: EscapeScanOptions = {}
): EscapeFinding[] => {
  const tokens = options.tokens ?? tokenNames();
  const durations = options.durations ?? categoryNames("durations");
  const keywords = options.keywords ?? CSS_KEYWORDS;
  const findings: EscapeFinding[] = [];

  for (const file of files) {
    const text = withoutComments(readFileSync(file, "utf8"));
    const styled = STYLE_IMPORT.test(text);
    text.split("\n").forEach((line, index) => {
      for (const match of line.matchAll(BRACKET_ESCAPE)) {
        const value = (match[2] ?? "").trim();
        const kind = classifyEscape(value, tokens, keywords);
        if (kind) {
          findings.push({
            file,
            hint: ESCAPE_HINTS[kind],
            kind,
            line: index + 1,
            value,
          });
        }
      }

      // The rest are style-value shapes. Read them only where style objects are
      // built, so a list of seed cities is not mistaken for a breakpoint array.
      if (!styled) {
        return;
      }

      const array = ARRAY_VALUE.exec(line);
      if (array) {
        const quoted = (array[2] ?? "").match(/(?:"[^"]*"|'[^']*')/g) ?? [];
        if (quoted.length > 1) {
          findings.push({
            file,
            hint: ESCAPE_HINTS["array-value"],
            kind: "array-value",
            line: index + 1,
            value: `${array[1]}: [${quoted.join(", ")}]`,
          });
        }
      }

      const leading = LEADING_LENGTH.exec(line);
      if (leading) {
        findings.push({
          file,
          hint: ESCAPE_HINTS["rem-line-height"],
          kind: "rem-line-height",
          line: index + 1,
          value: `lineHeight: "${leading[1]}"`,
        });
      }

      for (const duration of line.matchAll(DURATION_LITERAL)) {
        const value = duration[2] ?? "";
        // Only the CSS-wide keywords: `transition-duration: normal` is not a
        // value, and `normal` is exactly the retired name that hid here.
        if (durations.has(value) || CSS_WIDE_KEYWORDS.has(value)) {
          continue;
        }
        findings.push({
          file,
          hint: ESCAPE_HINTS["unknown-duration"],
          kind: "unknown-duration",
          line: index + 1,
          value: `${duration[1]}: "${value}"`,
        });
      }
    });
  }

  return findings;
};

const ESCAPES_SHOWN = 40;

export const renderEscapes = (
  findings: EscapeFinding[],
  tokens: Set<string>
): string => {
  if (findings.length === 0) {
    return `**0** escapes. Every bracket escape is a CSS value, every duration and curve is a token, no style prop holds an array, and no leading is written as a length.`;
  }

  const byKind = new Map<EscapeKind, EscapeFinding[]>();
  for (const finding of findings) {
    byKind.set(finding.kind, [...(byKind.get(finding.kind) ?? []), finding]);
  }

  const lines = [
    `**${findings.length}** escapes in **${new Set(findings.map((finding) => finding.file)).size}** files bypass the vocabulary.`,
    "",
    `${tokens.size} token names are defined; none of them may appear inside \`[...]\` unless the same word is a CSS keyword.`,
    "",
    "| Kind | Count | What it is |",
    "| --- | --- | --- |",
  ];

  for (const [kind, group] of byKind) {
    lines.push(`| \`${kind}\` | ${group.length} | ${ESCAPE_HINTS[kind]} |`);
  }
  lines.push("");

  for (const finding of findings.slice(0, ESCAPES_SHOWN)) {
    lines.push(
      `- \`${finding.file}:${finding.line}\` \`${finding.kind}\` — \`${finding.value}\``
    );
  }
  if (findings.length > ESCAPES_SHOWN) {
    lines.push(`- _+${findings.length - ESCAPES_SHOWN} more_`);
  }
  lines.push("");
  return lines.join("\n");
};

export const ESCAPE_START = "<!-- escape-report:start -->";
export const ESCAPE_END = "<!-- escape-report:end -->";

export const applyEscapeReport = (
  page: string,
  report: string
): string | null => {
  const start = page.indexOf(ESCAPE_START);
  const end = page.indexOf(ESCAPE_END);
  if (start < 0 || end < start) {
    return null;
  }
  return `${page.slice(0, start + ESCAPE_START.length)}\n\n${report}\n${page.slice(end)}`;
};

/** Page `--write` starts from when the target file does not exist yet. */
export const PAGE_SKELETON = [
  "# Panda strict tokens",
  "",
  "Generated by `bun run strict:report:write`. Rules: `.agents/skills/panda-strict-tokens/SKILL.md`.",
  "",
  REPORT_START,
  REPORT_END,
  "",
  "## Escapes",
  "",
  ESCAPE_START,
  ESCAPE_END,
  "",
].join("\n");

/** The page at `path`, or `PAGE_SKELETON` when there is none. */
export const readPage = (path: string): string =>
  existsSync(path) ? readFileSync(path, "utf8") : PAGE_SKELETON;

if (import.meta.main) {
  const flag = asFlag(argValue("--flag"));
  const from = argValue("--from");
  const write = argValue("--write");

  /*
   * The escape half is text-only: it reads src/ and theme/, needs no
   * `styled-system`, and is therefore the half that can gate the lint job.
   * `--escapes-only` skips the `svelte-check` run entirely.
   */
  const escapesOnly = process.argv.includes("--escapes-only");
  const tokens = tokenNames();
  // `theme/` is scanned too: a pattern transform returns a plain object, so a
  // retired name in `theme/patterns.ts` compiles and only the text scan sees it.
  const escapeFiles = [...sourceFiles(), ...sourceFiles("theme")];
  const escapes = collectEscapes(escapeFiles, { tokens });
  const escapeReport = renderEscapes(escapes, tokens);

  let violations: Violation[] = [];
  let report = "";

  if (!escapesOnly) {
    const runs: Run[] =
      from !== undefined
        ? [
            {
              diagnostics: parseDiagnostics(readFileSync(from, "utf8")),
              flag: "tokens",
            },
          ]
        : [
            runFrom("tokens"),
            // Both modes are always on, so the second flag costs no extra run.
            { diagnostics: [], flag: "values" },
          ];

    normalizeTypes();
    const aliases = tokenCategories(readFileSync(SYSTEM_TYPES, "utf8"));
    violations = collect(runs, aliases);
    report = renderReport(violations, localTokens(), presetTokens());
  }

  if (write) {
    const page = readPage(write);
    const withTypes = escapesOnly ? page : applyReport(page, report);
    const next =
      withTypes === null ? null : applyEscapeReport(withTypes, escapeReport);
    if (next === null) {
      throw new Error(
        `${write}: missing the strict-report or escape-report markers`
      );
    }
    writeFileSync(write, next);
    console.log(`${write}: regenerated the strict-mode report`);
  } else {
    if (!escapesOnly) {
      console.log(report);
    }
    console.log(escapeReport);
  }

  const totalTypes = group(violations).total;
  if (!escapesOnly) {
    console.log(
      `\nstrict ${flag}: ${totalTypes} violation(s) in ${plural(
        new Set(violations.map((violation) => violation.file)).size,
        "file"
      )}`
    );
  }
  console.log(
    `escapes: ${escapes.length} in ${plural(
      new Set(escapes.map((escape) => escape.file)).size,
      "file"
    )} of ${escapeFiles.length} scanned`
  );

  if (totalTypes === 0 && escapes.length === 0) {
    console.log(
      "Clean: every value in src/ resolves to the vocabulary in theme/, and nothing hides behind `[...]`."
    );
  }

  // A generated page is the record; a check is the gate. Only the check fails.
  if (write === undefined && totalTypes + escapes.length > 0) {
    process.exit(1);
  }
}
