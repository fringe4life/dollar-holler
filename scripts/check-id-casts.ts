/**
 * Id brands are parsed, never asserted.
 *
 * Dummy strings fail the types; `as ClientId`, `as unknown as UserId`,
 * `as any`, and angle-bracket assertions would hide that. `as const` is not a
 * brand hop and is left alone. Drizzle `$type<ClientId>()` is a type argument,
 * not an assertion.
 *
 * Runs from the repo root. Needs no `styled-system` output, so it is safe in
 * the CI lint job and in pre-commit.
 */
import { readdir, readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import ts from "typescript";

const ROOT = "src";
const SOURCE = new Set([".svelte", ".ts"]);
const BRANDS = new Set([
  "ClientId",
  "InvoiceId",
  "LineItemId",
  "UserId",
  "Ulid",
]);
const SCRIPT = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;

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

export type IdCastSource = { path: string; text: string };

const chunks = (
  path: string,
  text: string
): { lineOffset: number; text: string }[] => {
  if (extname(path) !== ".svelte") {
    return [{ lineOffset: 0, text }];
  }

  return [...text.matchAll(new RegExp(SCRIPT.source, SCRIPT.flags))].map(
    (match) => {
      const inner = match[1] ?? "";
      const openEnd = text.indexOf(">", match.index ?? 0) + 1;
      return {
        lineOffset: text.slice(0, openEnd).split("\n").length - 1,
        text: inner,
      };
    }
  );
};

const typeText = (node: ts.TypeNode, source: ts.SourceFile): string =>
  node.getText(source).replaceAll(/\s+/g, " ").trim();

const mentionsBrand = (node: ts.TypeNode): boolean => {
  let hit = false;
  const visit = (child: ts.Node): void => {
    if (ts.isIdentifier(child) && BRANDS.has(child.text)) {
      hit = true;
      return;
    }
    ts.forEachChild(child, visit);
  };
  visit(node);
  return hit;
};

const isConstAssertion = (type: ts.TypeNode): boolean =>
  type.kind === ts.SyntaxKind.ConstKeyword;

const isAnyOrUnknown = (type: ts.TypeNode): boolean =>
  type.kind === ts.SyntaxKind.AnyKeyword ||
  type.kind === ts.SyntaxKind.UnknownKeyword;

const scan = (
  path: string,
  chunk: { lineOffset: number; text: string }
): string[] => {
  const source = ts.createSourceFile(
    path,
    chunk.text,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS
  );
  const problems: string[] = [];

  const visit = (node: ts.Node): void => {
    if (ts.isAsExpression(node) || ts.isTypeAssertionExpression(node)) {
      const type = node.type;
      if (!isConstAssertion(type)) {
        const hop = isAnyOrUnknown(type) || mentionsBrand(type);
        if (hop) {
          const { line } = source.getLineAndCharacterOfPosition(
            node.getStart()
          );
          problems.push(
            `${path}:${chunk.lineOffset + line + 1} asserts ${typeText(type, source)} — parse the id at the seam`
          );
        }
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(source);
  return problems;
};

export const collectIdCastProblems = (files: IdCastSource[]): string[] =>
  files.flatMap((file) =>
    chunks(file.path, file.text).flatMap((chunk) => scan(file.path, chunk))
  );

if (import.meta.main) {
  const files = (await walk(ROOT))
    .filter((file) => SOURCE.has(extname(file)))
    .toSorted((left, right) => left.localeCompare(right, "en"));

  const scanned: IdCastSource[] = await Promise.all(
    files.map(async (path) => ({ path, text: await readFile(path, "utf8") }))
  );
  const problems = collectIdCastProblems(scanned);

  if (problems.length > 0) {
    console.error(`${problems.length} id-cast problem(s)`);
    for (const problem of problems) {
      console.error(`  ${problem}`);
    }
    process.exit(1);
  }

  console.log(`OK: no id-brand assertions across ${files.length} file(s)`);
}
