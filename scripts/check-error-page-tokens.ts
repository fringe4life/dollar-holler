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

const text = await readFile(PAGE, "utf8");
const problems: string[] = [];

if (text.includes(FORBIDDEN)) {
  problems.push(
    `${FORBIDDEN} is rendered on the page — keep the error message out of error.html`
  );
}

/** Every colour-bearing custom property must be annotated, not just the known ones. */
const rootOpen = text.indexOf(":root {");
if (rootOpen < 0) {
  throw new Error(`${PAGE}: could not find the :root colour block`);
}
const brace = text.indexOf("{", rootOpen);
let depth = 0;
let rootEnd = -1;
for (let i = brace; i < text.length; i += 1) {
  const ch = text[i];
  if (ch === "{") {
    depth += 1;
  } else if (ch === "}") {
    depth -= 1;
    if (depth === 0) {
      rootEnd = i;
      break;
    }
  }
}
if (rootEnd < 0) {
  throw new Error(`${PAGE}: :root colour block is unclosed`);
}
const rootBody = text.slice(brace + 1, rootEnd);

const declarations = new Map<string, Declaration>();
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
    declarations.set(name, { name, tokens: tokensList, value: sliced.value });
  } else if (sliced.value.includes("oklch(")) {
    problems.push(
      `${name} holds an oklch() value but has no "tokens:" annotation above it`
    );
  }
}

let checked = 0;
for (const declaration of declarations.values()) {
  const parsed = parseValue(declaration.value);
  if (!parsed) {
    problems.push(
      `${declaration.name}: cannot parse "${declaration.value.trim()}" — expected oklch() or light-dark(oklch(), oklch())`
    );
    continue;
  }

  const annotated = declaration.tokens
    .map(parseAnnotation)
    .filter((entry): entry is Annotation => entry !== null);

  if (annotated.length !== declaration.tokens.length) {
    problems.push(
      `${declaration.name}: annotation "${declaration.tokens.join(" ")}" is malformed`
    );
    continue;
  }

  if (annotated.length !== parsed.halves.length) {
    problems.push(
      `${declaration.name}: ${annotated.length} token(s) annotated but the value has ${parsed.halves.length} colour(s)`
    );
    continue;
  }

  for (const [index, entry] of annotated.entries()) {
    const found = parsed.halves[index];
    const tokenValue = resolveToken(entry.name);

    if (!tokenValue) {
      problems.push(
        `${declaration.name}: unknown token "${entry.name}" — not in theme/tokens.ts or the Panda preset`
      );
      continue;
    }

    const expected = parseOklch(tokenValue);
    if (!expected) {
      problems.push(
        `${declaration.name}: token "${entry.name}" is not an oklch() value (${tokenValue})`
      );
      continue;
    }

    if (entry.alpha !== null) {
      expected.a = entry.alpha;
    }

    if (!found || !sameColor(found, expected)) {
      problems.push(
        `${declaration.name} (${label(index, parsed.form)}): expected ${entry.name} ${tokenValue}, found ${found ? describe(found) : "nothing"}`
      );
      continue;
    }

    checked += 1;
  }
}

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
