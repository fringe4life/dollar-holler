/**
 * Keep the product name to one literal.
 *
 * `PRODUCT_NAME` in `src/lib/brand.ts` is the only place the display name may be
 * written. The app grew three spellings — the shipped domain `dolla-holla.org`,
 * "Dollar Holler" in most page titles and "Doller Holla" in six stragglers — and
 * nothing noticed, because a <title> is only visible in a browser tab.
 *
 * Two jobs:
 *  1. Scan `src/**` for a retired spelling, so a new page cannot reintroduce it.
 *  2. Assert `src/error.html` inlines the current `PRODUCT_NAME` in both `<title>`
 *     and the slip-head. That file cannot import: `svelte-kit sync` compiles it
 *     into a string replacement before Vite exists, so the literals are
 *     unavoidable — and they can drift independently if only one is checked.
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
import { PRODUCT_NAME } from "../src/lib/brand.ts";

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

const TITLE = /<title>\s*([\s\S]*?)\s*<\/title>/gi;
const SLIP_HEAD =
  /<div class="[^"]*\bslip-head\b[^"]*">\s*<span>([\s\S]*?)<\/span>\s*<\/div>/gi;
const HTML_COMMENT = /<!--[\s\S]*?-->/g;

const captures = (pattern: RegExp, text: string): string[] => {
  const copy = new RegExp(pattern.source, pattern.flags);
  return [...text.matchAll(copy)].map((match) => match[1] ?? "");
};

export type ProductNameSource = { path: string; text: string };

export type ProductNameCheckInput = {
  files: ProductNameSource[];
  page: string;
  pagePath?: string;
  productName: string;
};

/**
 * Retired spellings in scanned files, plus title/header literals on the fatal
 * page — each checked on its own so one cannot cover for the other.
 */
export const collectProductNameProblems = ({
  files,
  page,
  pagePath = PAGE,
  productName,
}: ProductNameCheckInput): string[] => {
  const problems: string[] = [];
  const expectedTitle = `%sveltekit.status% — ${productName}`;

  for (const file of files) {
    for (const [index, line] of file.text.split("\n").entries()) {
      const found = RETIRED.exec(line);
      if (found) {
        problems.push(
          `${file.path}:${index + 1} writes "${found[0]}" — use PRODUCT_NAME from src/lib/brand.ts`
        );
      }
    }
  }

  const markup = page.replaceAll(HTML_COMMENT, "");
  const titles = captures(TITLE, markup);
  if (titles.length === 0) {
    problems.push(
      `${pagePath} is missing <title>${expectedTitle}</title> — the page cannot import PRODUCT_NAME`
    );
  } else if (titles.length > 1) {
    problems.push(
      `${pagePath} has ${titles.length} <title> elements — keep a single status title`
    );
  } else if (titles[0] !== expectedTitle) {
    problems.push(
      `${pagePath} <title> must be "${expectedTitle}" — found "${titles[0]}"`
    );
  }

  const heads = captures(SLIP_HEAD, markup);
  if (heads.length === 0) {
    problems.push(
      `${pagePath} is missing a slip-head <span>${productName}</span> — title and header can drift independently`
    );
  } else if (heads.length > 1) {
    problems.push(
      `${pagePath} has ${heads.length} slip-head marks — keep a single header literal`
    );
  } else if (heads[0] !== productName) {
    problems.push(
      `${pagePath} slip-head must be "${productName}" — found "${heads[0]}"`
    );
  }

  return problems;
};

if (import.meta.main) {
  const files = (await walk(ROOT))
    .filter((file) => !BINARY.has(extname(file)))
    .filter((file) => file !== SOURCE)
    .toSorted((left, right) => left.localeCompare(right, "en"));

  const scanned: ProductNameSource[] = await Promise.all(
    files.map(async (path) => ({ path, text: await readFile(path, "utf8") }))
  );
  const page = await readFile(PAGE, "utf8");
  const problems = collectProductNameProblems({
    files: scanned,
    page,
    productName: PRODUCT_NAME,
  });

  if (problems.length > 0) {
    console.error(`${problems.length} product-name problem(s)`);
    for (const problem of problems) {
      console.error(`  ${problem}`);
    }
    console.error(`\nThe name is defined once, in ${SOURCE}.`);
    process.exit(1);
  }

  console.log(
    `OK: ${PRODUCT_NAME} is the only display spelling across ${files.length} file(s), and ${PAGE} inlines it`
  );
}
