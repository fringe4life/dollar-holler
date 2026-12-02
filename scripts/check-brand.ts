/**
 * Keep the product name to one literal.
 *
 * `BRAND_NAME` in `src/lib/brand.ts` is the only place the display name may be
 * written. The app grew three spellings — the shipped domain `dolla-holla.org`,
 * "Dollar Holler" in most page titles and "Doller Holla" in six stragglers — and
 * nothing noticed, because a <title> is only visible in a browser tab.
 *
 * Two jobs:
 *  1. Scan `src/**` for a retired spelling, so a new page cannot reintroduce it.
 *  2. Assert `src/error.html` inlines the current `BRAND_NAME`. That file cannot
 *     import: `svelte-kit sync` compiles it into a string replacement before
 *     Vite exists, so the literal is unavoidable — and exactly what drifts.
 *
 * Kebab-case `dollar-holler` / `dolla-holla` are infrastructure identifiers
 * (Worker, repo, npm package, Effect service keys, D1, test hosts) and are not
 * flagged; the pattern requires a space. `src/lib/brand.ts` is skipped because
 * documenting the retired spellings is its job.
 *
 * Runs from the repo root. Needs no `styled-system` output, so it is safe in the
 * CI lint job and in pre-commit.
 */
import { readdir, readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { BRAND_NAME } from "../src/lib/brand.ts";

const ROOT = "src";
const SOURCE = "src/lib/brand.ts";
const PAGE = "src/error.html";

/** Only the display spellings, with the space. Hyphenated ids are infra. */
const RETIRED = /\b(?:Doller\s+Holla|Dollar\s+Holler)\b/i;

/** Fonts and images are binary; reading them as text is pointless noise. */
const BINARY = new Set([
  ".avif",
  ".gif",
  ".ico",
  ".jpeg",
  ".jpg",
  ".png",
  ".webp",
  ".woff",
  ".woff2",
]);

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

const problems: string[] = [];

const files = (await walk(ROOT))
  .filter((file) => !BINARY.has(extname(file)))
  .filter((file) => file !== SOURCE)
  .toSorted((left, right) => left.localeCompare(right, "en"));

for (const file of files) {
  const text = await readFile(file, "utf8");

  for (const [index, line] of text.split("\n").entries()) {
    const found = RETIRED.exec(line);
    if (found) {
      problems.push(
        `${file}:${index + 1} writes "${found[0]}" — use BRAND_NAME from src/lib/brand.ts`
      );
    }
  }
}

const page = await readFile(PAGE, "utf8");
const title = `<title>%sveltekit.status% — ${BRAND_NAME}</title>`;
const slipHead = `<div class="slip-head"><span>${BRAND_NAME}</span></div>`;

if (!page.includes(title)) {
  problems.push(
    `${PAGE} <title> must be "${title}" — the page cannot import BRAND_NAME`
  );
}

if (!page.includes(slipHead)) {
  problems.push(
    `${PAGE} slip-head must be "${slipHead}" — title and header can drift independently`
  );
}

if (problems.length > 0) {
  console.error(`${problems.length} brand problem(s)`);
  for (const problem of problems) {
    console.error(`  ${problem}`);
  }
  console.error(`\nThe name is defined once, in ${SOURCE}.`);
  process.exit(1);
}

console.log(
  `OK: ${BRAND_NAME} is the only display spelling across ${files.length} file(s), and ${PAGE} inlines it`
);
