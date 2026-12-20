/**
 * Keep leftover CSS off the Panda pipeline.
 *
 * Component and document styles belong in Panda (`css()` / `cva`, feature
 * `styles.ts`, `theme/global-styles.ts`, `panda.config.ts` `globalVars`).
 * Svelte `<style>` is banned by ESLint. This script is the file inventory:
 * CSS files under `src/` may only be the layout entry (`@layer` + body
 * `@font-face`) and the font faces under `src/lib/fonts/`. `src/app.css` must
 * not grow
 * `@property`, `@keyframes`, `@media`, or selectors again.
 *
 * `src/error.html` is out of scope — it cannot load Panda output and is
 * already checked by `check:tokens`.
 *
 * Runs from the repo root. Needs no `styled-system` output, so it is safe in
 * the CI lint job and in pre-commit.
 */
import { readdir, readFile } from "node:fs/promises";
import { extname, join, relative } from "node:path";

const ROOT = "src";
const APP_CSS = "src/app.css";

const ALLOWED = new Set([
  APP_CSS,
  "src/lib/fonts/kalam.css",
  "src/lib/fonts/money/money.css",
]);

const COMMENT = /\/\*[\s\S]*?\*\//g;
const FONT_FACE = /@font-face\s*\{[^{}]*\}/g;
const LAYER = /@layer[^;]*;/g;
const DUMP = /@(?:property|keyframes|media)\b/;

const posix = (path: string): string => path.replaceAll("\\", "/");

const walk = async (dir: string): Promise<string[]> => {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const path = join(dir, entry.name);
      return entry.isDirectory() ? walk(path) : Promise.resolve([path]);
    })
  );

  return nested.flat();
};

export type CssPipelineInput = {
  appCss: string;
  paths: string[];
};

/**
 * Extra CSS files, missing allowlisted files, and dump rules in `src/app.css`.
 */
export const collectCssPipelineProblems = ({
  appCss,
  paths,
}: CssPipelineInput): string[] => {
  const problems: string[] = [];
  const found = new Set(paths.map(posix));

  for (const path of [...found].toSorted((left, right) =>
    left.localeCompare(right, "en")
  )) {
    if (!ALLOWED.has(path)) {
      problems.push(
        `${path} is not on the CSS allowlist — styles go through Panda (theme/ or css()); leftover CSS is ${APP_CSS} layers/fonts and src/lib/fonts/`
      );
    }
  }

  for (const path of [...ALLOWED].toSorted((left, right) =>
    left.localeCompare(right, "en")
  )) {
    if (!found.has(path)) {
      problems.push(`${path} is on the CSS allowlist but missing from src/`);
    }
  }

  const stripped = appCss.replaceAll(COMMENT, "");
  if (DUMP.test(stripped)) {
    problems.push(
      `${APP_CSS} must only declare @layer and @font-face — move @property, @keyframes, and rules to theme/ (Panda)`
    );
  }

  const remainder = stripped
    .replaceAll(FONT_FACE, "")
    .replaceAll(LAYER, "")
    .trim();
  if (remainder.length > 0) {
    problems.push(
      `${APP_CSS} has leftover CSS after @layer/@font-face — move it to Panda`
    );
  }

  return problems;
};

if (import.meta.main) {
  const paths = (await walk(ROOT))
    .filter((file) => extname(file) === ".css")
    .map((file) => posix(relative(".", file)))
    .toSorted((left, right) => left.localeCompare(right, "en"));

  const appCss = await readFile(APP_CSS, "utf8");
  const problems = collectCssPipelineProblems({ appCss, paths });

  if (problems.length > 0) {
    console.error(`${problems.length} CSS pipeline problem(s)`);
    for (const problem of problems) {
      console.error(`  ${problem}`);
    }
    console.error(
      "\nStyles go through Panda. src/app.css is @layer + the body @font-face only."
    );
    process.exit(1);
  }

  console.log(
    `OK: ${paths.length} CSS file(s) on the allowlist, and ${APP_CSS} is layers + @font-face only`
  );
}
