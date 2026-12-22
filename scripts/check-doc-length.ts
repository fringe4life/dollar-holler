/**
 * Front-door docs stay pointers. A long one caches config and drifts from it.
 * Fail past a cap: move the detail into the doc or config that owns it
 * instead of raising the cap. Caps sit at the cut's length plus at most five
 * lines of headroom.
 *
 * Needs no `styled-system` output, so it is safe in the CI lint job and in
 * pre-commit.
 */
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";

export const CAPS: Record<string, number> = {
  "DESIGN.md": 35,
  "README.md": 40,
  "CONTRIBUTING.md": 22,
};

const REMEDY =
  "Move the detail into the doc or config that owns it and leave a pointer; commands live in package.json, gates in lint-staged.config.ts.";

/** Same count as `wc -l` on a file ending in a newline. */
export const countLines = (text: string): number =>
  text.replace(/\n$/, "").split("\n").length;

/** Relative link targets, outside code fences, that name no file under `base`. */
export const brokenLinks = (text: string, base = "."): string[] =>
  [...text.replace(/```[\s\S]*?```/g, "").matchAll(/\]\(<?([^)\s>]+)>?\)/g)]
    .map(([, target]) => target)
    .filter((target) => !/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(target))
    .filter(
      (target) =>
        !existsSync(join(base, decodeURIComponent(target.split("#")[0])))
    );

export const checkDoc = (file: string, text: string): string[] => {
  const failures: string[] = [];
  const lines = countLines(text);
  const cap = CAPS[file];
  if (lines > cap) {
    failures.push(
      `${file}: ${lines} lines, over the ${cap} line cap. ${REMEDY}`
    );
  }
  for (const target of brokenLinks(text, dirname(file))) {
    failures.push(`${file}: link ${target} does not resolve.`);
  }
  return failures;
};

if (import.meta.main) {
  let failed = false;
  for (const file of Object.keys(CAPS)) {
    const text = await readFile(file, "utf8");
    const failures = checkDoc(file, text);
    for (const failure of failures) console.error(failure);
    failed ||= failures.length > 0;
    console.log(`${file}: ${countLines(text)}/${CAPS[file]} lines`);
  }
  if (failed) process.exit(1);
}
