/**
 * Keep the theme values inlined in `src/error.html` honest.
 *
 * The fallback page cannot load Panda's output — it is served when the app
 * failed to render, so it carries no hashed asset URLs and no
 * `%sveltekit.assets%`. Its colours are therefore literals copied out of the
 * theme, and nothing else would notice them drifting.
 *
 * Each `:root` custom property holding an `oklch()` value must be preceded by a
 * comment reading `tokens: <light> <dark>` — one token per colour-scheme half.
 * An annotated pair looks like this:
 *
 *     tokens: gallery gray.950
 *     --desk: light-dark(oklch(94.32% 0.012 313.21), oklch(13% 0.028 261.692));
 *
 * An optional `@` suffix pins the alpha when the value is a tinted version of
 * the token, as in `tokens: daisyBush@0.55 gray.100@0.5`.
 *
 * `oklch()` is forbidden outside the first unprefixed `:root` block. Shadows,
 * button ink and other tints belong on annotated custom properties so they
 * cannot drift independently of the theme.
 *
 * Token names resolve against `theme/tokens.ts` first (camelCase: `daisyBush`)
 * and then `@pandacss/preset-panda` (dotted: `gray.950`). Base tokens are used
 * rather than semantic ones because the page pairs them itself — the desk is
 * `gallery` in light and `gray.950` in dark, which no single semantic token
 * expresses.
 *
 * It also asserts the page never renders `%sveltekit.error.message%`: raw error
 * text can carry SQL fragments, table names and bound client data out of a D1
 * query, and only the status code is safe to show.
 *
 * Runs from the repo root. Needs no `styled-system` output, so it is safe in the
 * CI lint job and in pre-commit.
 *
 * @see https://svelte.dev/docs/kit/project-structure — `error.html` placeholders
 */
import { readFile } from "node:fs/promises";
import presetPanda from "@pandacss/preset-panda";
import { tokens } from "../theme/tokens.ts";

const PAGE = "src/error.html";

/** Status is the only safe thing to echo; the message can leak internals. */
const FORBIDDEN = "%sveltekit.error.message%";

type Oklch = { l: number; c: number; h: number | null; a: number };

type TokenEntry = { value: string };

type ParsedValue = { form: "plain" | "light-dark"; halves: Oklch[] };

type Annotation = { name: string; alpha: number | null };

type Declaration = { name: string; tokens: string[]; value: string };

/** Tolerances sit just above the rounding used in the theme's own literals. */
const LIGHTNESS = 0.0015;
const CHROMA = 0.002;
const HUE = 0.75;
const ALPHA = 0.002;

const PROP = /--[\w-]+:/g;
const TOKEN_MARK = "/* tokens: ";
const TOKEN_MARK_END = " */";
const ROOT_OPEN = /:root\s*\{/;
const OKLCH_CALL = /oklch\s*\(/gi;

const toUnit = (raw: string, percent: boolean): number =>
  percent ? Number(raw) / 100 : Number(raw);

const parseMaybePercent = (raw: string): number => {
  const percent = raw.endsWith("%");
  return toUnit(percent ? raw.slice(0, -1) : raw, percent);
};

const splitAlpha = (
  inner: string
): { alpha: number; coords: string } | null => {
  const slash = inner.indexOf("/");
  if (slash === -1) {
    return { alpha: 1, coords: inner.trim() };
  }

  const alpha = parseMaybePercent(inner.slice(slash + 1).trim());
  if (!Number.isFinite(alpha)) {
    return null;
  }

  return { alpha, coords: inner.slice(0, slash).trim() };
};

const parseHue = (raw: string): number | null | undefined => {
  if (raw.toLowerCase() === "none") {
    return null;
  }

  const hue = Number(raw);
  return Number.isFinite(hue) ? hue : undefined;
};

const parseOklch = (raw: string): Oklch | null => {
  const value = raw.trim().replace(/\s+/g, " ");
  if (!value.toLowerCase().startsWith("oklch(") || !value.endsWith(")")) {
    return null;
  }

  const split = splitAlpha(value.slice("oklch(".length, -1).trim());
  if (!split) {
    return null;
  }

  const parts = split.coords.split(" ");
  if (parts.length !== 3) {
    return null;
  }

  const l = parseMaybePercent(parts[0] ?? "");
  const c = Number(parts[1]);
  const h = parseHue(parts[2] ?? "");
  if (h === undefined || !Number.isFinite(l) || !Number.isFinite(c)) {
    return null;
  }

  return { a: split.alpha, c, h, l };
};

const unwrapLightDark = (value: string): string | null => {
  const prefix = "light-dark(";
  if (!value.toLowerCase().startsWith(prefix) || !value.endsWith(")")) {
    return null;
  }
  return value.slice(prefix.length, -1);
};

const lastTokensComment = (block: string): string | null => {
  let from = 0;
  let last: string | null = null;
  while (from < block.length) {
    const start = block.indexOf(TOKEN_MARK, from);
    if (start < 0) {
      return last;
    }
    const end = block.indexOf(TOKEN_MARK_END, start + TOKEN_MARK.length);
    if (end < 0) {
      return last;
    }
    last = block.slice(start + TOKEN_MARK.length, end);
    from = end + TOKEN_MARK_END.length;
  }
  return last;
};

/** Split on commas that are not inside parens: `light-dark(a, b)`. */
/** Value after `:`, stopping at `;` that is not inside parentheses. */
const valueUntilSemicolon = (
  block: string,
  colon: number
): { end: number; value: string } | null => {
  let depth = 0;
  for (let i = colon + 1; i < block.length; i += 1) {
    const char = block[i];
    if (char === "(") {
      depth += 1;
    } else if (char === ")") {
      depth -= 1;
    } else if (char === ";" && depth === 0) {
      return { end: i + 1, value: block.slice(colon + 1, i).trim() };
    }
  }
  return null;
};

const splitTopLevel = (input: string): string[] => {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    if (char === "(") {
      depth += 1;
    } else if (char === ")") {
      depth -= 1;
    } else if (char === "," && depth === 0) {
      parts.push(input.slice(start, index));
      start = index + 1;
    }
  }

  parts.push(input.slice(start));
  return parts.map((part) => part.trim());
};

const parseValue = (raw: string): ParsedValue | null => {
  const value = raw.trim().replace(/\s+/g, " ");
  const lightDark = unwrapLightDark(value);

  if (lightDark !== null) {
    const halves = splitTopLevel(lightDark).map(parseOklch);
    if (halves.length === 2 && halves.every((half) => half !== null)) {
      return { form: "light-dark", halves: halves as Oklch[] };
    }
    return null;
  }

  const single = parseOklch(value);
  return single ? { form: "plain", halves: [single] } : null;
};

const baseColors = tokens.colors as unknown as Record<
  string,
  TokenEntry | undefined
>;

const presetColors =
  (
    presetPanda as unknown as {
      theme?: {
        tokens?: { colors?: Record<string, Record<string, TokenEntry>> };
      };
    }
  ).theme?.tokens?.colors ?? {};

const resolveToken = (name: string): string | null => {
  const direct = baseColors[name];
  if (direct) {
    return direct.value;
  }

  const separator = name.indexOf(".");
  if (separator < 1) {
    return null;
  }

  const group = name.slice(0, separator);
  const key = name.slice(separator + 1);
  return presetColors[group]?.[key]?.value ?? null;
};

const close = (left: number, right: number, tolerance: number): boolean =>
  Math.abs(left - right) <= tolerance;

const sameColor = (found: Oklch, expected: Oklch): boolean => {
  const hueAgrees =
    found.h === null ||
    expected.h === null ||
    (found.c < CHROMA && expected.c < CHROMA) ||
    close(found.h, expected.h, HUE);

  return (
    close(found.l, expected.l, LIGHTNESS) &&
    close(found.c, expected.c, CHROMA) &&
    hueAgrees &&
    close(found.a, expected.a, ALPHA)
  );
};

const parseAnnotation = (raw: string): Annotation | null => {
  const at = raw.indexOf("@");
  const name = at === -1 ? raw : raw.slice(0, at);
  if (name === "") {
    return null;
  }

  if (at === -1) {
    return { alpha: null, name };
  }

  const alpha = Number(raw.slice(at + 1));
  return Number.isFinite(alpha) ? { alpha, name } : null;
};

const describe = (color: Oklch): string => {
  const alpha = color.a === 1 ? "" : ` / ${color.a}`;
  return `oklch(${(color.l * 100).toFixed(4)}% ${color.c} ${color.h ?? "none"}${alpha})`;
};

const label = (index: number, form: ParsedValue["form"]): string =>
  form === "light-dark" ? (index === 0 ? "light" : "dark") : "value";

const lineAt = (text: string, index: number): number =>
  text.slice(0, index).split("\n").length;

type RootBlock = { brace: number; end: number; open: number };

const closeRoot = (text: string, brace: number): number => {
  let depth = 0;
  for (let i = brace; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === "{") {
      depth += 1;
    } else if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        return i;
      }
    }
  }
  return -1;
};

const findUnprefixedRoot = (text: string): RootBlock | null => {
  const match = ROOT_OPEN.exec(text);
  if (!match || match.index === undefined) {
    return null;
  }

  const open = match.index;
  const brace = text.indexOf("{", open);
  if (brace < 0) {
    return null;
  }

  const end = closeRoot(text, brace);
  if (end < 0) {
    return null;
  }

  return { brace, end, open };
};

export type ErrorPageTokenReport = {
  checked: number;
  problems: string[];
};

const annotationNames = (raw: string[]): Annotation[] | null => {
  const annotated = raw
    .map(parseAnnotation)
    .filter((entry): entry is Annotation => entry !== null);
  return annotated.length === raw.length ? annotated : null;
};

const collectRootDeclarations = (
  rootBody: string,
  problems: string[]
): Declaration[] => {
  const declarations: Declaration[] = [];
  let cursor = 0;

  for (const match of rootBody.matchAll(PROP)) {
    const name = match[0].slice(0, -1);
    const index = match.index ?? 0;
    const colon = index + match[0].length - 1;
    const sliced = valueUntilSemicolon(rootBody, colon);
    if (!sliced) {
      problems.push(`${name}: unclosed custom property in :root`);
      break;
    }

    const tokensList =
      lastTokensComment(rootBody.slice(cursor, index))
        ?.trim()
        .split(/\s+/)
        .filter(Boolean) ?? [];
    cursor = sliced.end;

    if (tokensList.length > 0) {
      declarations.push({ name, tokens: tokensList, value: sliced.value });
      continue;
    }

    if (sliced.value.includes("oklch(")) {
      problems.push(
        `${name} holds an oklch() value but has no "tokens:" annotation above it`
      );
    }
  }

  return declarations;
};

const checkAnnotatedHalf = (
  declaration: Declaration,
  entry: Annotation,
  found: Oklch | undefined,
  form: ParsedValue["form"],
  index: number
): string | null => {
  const tokenValue = resolveToken(entry.name);
  if (!tokenValue) {
    return `${declaration.name}: unknown token "${entry.name}" — not in theme/tokens.ts or the Panda preset`;
  }

  const expected = parseOklch(tokenValue);
  if (!expected) {
    return `${declaration.name}: token "${entry.name}" is not an oklch() value (${tokenValue})`;
  }

  if (entry.alpha !== null) {
    expected.a = entry.alpha;
  }

  if (found && sameColor(found, expected)) {
    return null;
  }

  return `${declaration.name} (${label(index, form)}): expected ${entry.name} ${tokenValue}, found ${found ? describe(found) : "nothing"}`;
};

const checkDeclaration = (
  declaration: Declaration,
  problems: string[]
): number => {
  const parsed = parseValue(declaration.value);
  if (!parsed) {
    problems.push(
      `${declaration.name}: cannot parse "${declaration.value.trim()}" — expected oklch() or light-dark(oklch(), oklch())`
    );
    return 0;
  }

  const annotated = annotationNames(declaration.tokens);
  if (!annotated) {
    problems.push(
      `${declaration.name}: annotation "${declaration.tokens.join(" ")}" is malformed`
    );
    return 0;
  }

  if (annotated.length !== parsed.halves.length) {
    problems.push(
      `${declaration.name}: ${annotated.length} token(s) annotated but the value has ${parsed.halves.length} colour(s)`
    );
    return 0;
  }

  let checked = 0;
  for (const [index, entry] of annotated.entries()) {
    const problem = checkAnnotatedHalf(
      declaration,
      entry,
      parsed.halves[index],
      parsed.form,
      index
    );
    if (problem) {
      problems.push(problem);
      continue;
    }
    checked += 1;
  }

  return checked;
};

const blankMatches = (text: string, pattern: RegExp): string =>
  text.replace(pattern, (chunk) => " ".repeat(chunk.length));

/** Drop comments and scripts so `oklch(` in prose cannot fail the check. */
const cssSource = (text: string): string =>
  blankMatches(
    blankMatches(
      blankMatches(text, /<!--[\s\S]*?-->/g),
      /<script\b[^>]*>[\s\S]*?<\/script>/gi
    ),
    /\/\*[\s\S]*?\*\//g
  );

const collectOklchOutsideRoot = (
  text: string,
  root: RootBlock | null,
  problems: string[]
): void => {
  const searchable = cssSource(text);
  const rootStart = root?.open ?? -1;
  const rootEnd = root?.end ?? -1;
  const oklchCall = new RegExp(OKLCH_CALL.source, OKLCH_CALL.flags);

  for (const match of searchable.matchAll(oklchCall)) {
    const index = match.index ?? 0;
    if (rootStart >= 0 && index > rootStart && index < rootEnd) {
      continue;
    }

    problems.push(
      `line ${lineAt(text, index)}: oklch() outside the first :root block — move it onto an annotated custom property`
    );
  }
};

const collectRootColourProblems = (
  text: string,
  page: string,
  problems: string[]
): number => {
  const root = findUnprefixedRoot(text);
  if (!root) {
    problems.push(`${page}: could not find a closed unprefixed :root block`);
    collectOklchOutsideRoot(text, null, problems);
    return 0;
  }

  const declarations = collectRootDeclarations(
    text.slice(root.brace + 1, root.end),
    problems
  );
  let checked = 0;
  for (const declaration of declarations) {
    checked += checkDeclaration(declaration, problems);
  }
  collectOklchOutsideRoot(text, root, problems);
  return checked;
};

/**
 * Check inlined colours on the fatal `error.html` page.
 *
 * @param text - Full page source
 * @param page - Path used in problem messages
 */
export const collectErrorPageTokenProblems = (
  text: string,
  page = PAGE
): ErrorPageTokenReport => {
  const problems: string[] = [];

  if (text.includes(FORBIDDEN)) {
    problems.push(
      `${FORBIDDEN} is rendered on the page — keep the error message out of error.html`
    );
  }

  const checked = collectRootColourProblems(text, page, problems);
  return { checked, problems };
};

if (import.meta.main) {
  const text = await readFile(PAGE, "utf8");
  const { checked, problems } = collectErrorPageTokenProblems(text);

  if (problems.length > 0) {
    console.error(`${PAGE}: ${problems.length} token problem(s)`);
    for (const problem of problems) {
      console.error(`  ${problem}`);
    }
    console.error(
      `\nUpdate the inlined values or the "tokens:" annotations in ${PAGE}.`
    );
    process.exit(1);
  }

  console.log(
    `OK: ${checked} inlined colour(s) in ${PAGE} match the theme tokens; ${FORBIDDEN} is absent`
  );
}
