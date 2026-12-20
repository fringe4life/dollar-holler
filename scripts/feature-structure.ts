/**
 * Inventory `src/lib/features` layout: feature folders, slots, files, and
 * blueprint findings (report only — exit 0). A later gate can fail on findings.
 *
 * Finding v1: `export type` in `schemas.ts` / `schemas.server.ts` (types belong
 * in `types.ts`).
 */
import { readdir, readFile } from "node:fs/promises";
import { basename, join, relative, sep } from "node:path";

const FEATURES_ROOT = "src/lib/features";

const SCHEMA_FILE = /^(schemas|schemas\.server)\.ts$/;
const EXPORT_TYPE = /^\s*export\s+type\s+/m;

export type FeatureFile = {
  /** Path relative to the feature folder (posix-style). */
  path: string;
  text?: string;
};

export type FeatureSlot = {
  name: string;
  files: string[];
};

export type FeatureInventory = {
  name: string;
  slots: FeatureSlot[];
  rootFiles: string[];
};

export type FeatureFinding = {
  code: "schemas-export-type";
  path: string;
  detail: string;
};

export type FeatureStructureReport = {
  features: FeatureInventory[];
  findings: FeatureFinding[];
};

export type FeatureStructureInput = {
  /** Feature name → files under that feature (paths relative to the feature). */
  features: Record<string, FeatureFile[]>;
};

const toPosix = (path: string): string => path.split(sep).join("/");

const sortLocale = (left: string, right: string): number =>
  left.localeCompare(right, "en");

const placeRelativePath = (
  posix: string,
  rootFiles: string[],
  slotMap: Map<string, string[]>
): void => {
  const slash = posix.indexOf("/");
  if (slash === -1) {
    rootFiles.push(posix);
    return;
  }
  const slot = posix.slice(0, slash);
  const rest = posix.slice(slash + 1);
  const list = slotMap.get(slot) ?? [];
  list.push(rest);
  slotMap.set(slot, list);
};

const schemaExportTypeFinding = (
  featureName: string,
  file: FeatureFile
): FeatureFinding | undefined => {
  const posix = toPosix(file.path);
  if (!SCHEMA_FILE.test(basename(posix)) || file.text === undefined) {
    return undefined;
  }
  if (!EXPORT_TYPE.test(file.text)) {
    return undefined;
  }
  return {
    code: "schemas-export-type",
    path: toPosix(join(FEATURES_ROOT, featureName, posix)),
    detail: "export type in schema file — move InferOutput aliases to types.ts",
  };
};

const slotsFromMap = (slotMap: Map<string, string[]>): FeatureSlot[] =>
  [...slotMap.keys()].toSorted(sortLocale).map((slotName) => ({
    name: slotName,
    files: (slotMap.get(slotName) ?? []).toSorted(sortLocale),
  }));

const inventoryOneFeature = (
  name: string,
  files: FeatureFile[]
): { inventory: FeatureInventory; findings: FeatureFinding[] } => {
  const rootFiles: string[] = [];
  const slotMap = new Map<string, string[]>();
  const findings: FeatureFinding[] = [];

  for (const file of files.toSorted((a, b) => sortLocale(a.path, b.path))) {
    const posix = toPosix(file.path);
    placeRelativePath(posix, rootFiles, slotMap);
    const finding = schemaExportTypeFinding(name, file);
    if (finding) {
      findings.push(finding);
    }
  }

  return {
    inventory: {
      name,
      rootFiles: rootFiles.toSorted(sortLocale),
      slots: slotsFromMap(slotMap),
    },
    findings,
  };
};

/**
 * Build a deterministic inventory + findings from an in-memory feature map.
 * CLI loads the live tree into this shape; tests pass fixtures.
 */
export const collectFeatureStructure = (
  input: FeatureStructureInput
): FeatureStructureReport => {
  const features: FeatureInventory[] = [];
  const findings: FeatureFinding[] = [];

  for (const name of Object.keys(input.features).toSorted(sortLocale)) {
    const part = inventoryOneFeature(name, input.features[name] ?? []);
    features.push(part.inventory);
    findings.push(...part.findings);
  }

  findings.sort((a, b) => sortLocale(a.path, b.path));
  return { features, findings };
};

const walkFiles = async (dir: string): Promise<string[]> => {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries
      .toSorted((a, b) => sortLocale(a.name, b.name))
      .map((entry) => {
        const path = join(dir, entry.name);
        return entry.isDirectory() ? walkFiles(path) : Promise.resolve([path]);
      })
  );
  return nested.flat();
};

export const loadFeatureStructureInput = async (
  root = FEATURES_ROOT
): Promise<FeatureStructureInput> => {
  const featureDirs = (await readdir(root, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .toSorted(sortLocale);

  const features: Record<string, FeatureFile[]> = {};

  for (const name of featureDirs) {
    const featureRoot = join(root, name);
    const absoluteFiles = await walkFiles(featureRoot);
    features[name] = await Promise.all(
      absoluteFiles.map(async (absolute) => {
        const path = toPosix(relative(featureRoot, absolute));
        const fileName = basename(path);
        const text = SCHEMA_FILE.test(fileName)
          ? await readFile(absolute, "utf8")
          : undefined;
        return { path, text };
      })
    );
  }

  return { features };
};

const formatText = (report: FeatureStructureReport): string => {
  const lines: string[] = [];

  for (const feature of report.features) {
    lines.push(`feature: ${feature.name}`);
    if (feature.rootFiles.length > 0) {
      lines.push("  (root)");
      for (const file of feature.rootFiles) {
        lines.push(`    ${file}`);
      }
    }
    for (const slot of feature.slots) {
      lines.push(`  ${slot.name}/`);
      for (const file of slot.files) {
        lines.push(`    ${file}`);
      }
    }
  }

  lines.push(`findings: ${report.findings.length}`);
  for (const finding of report.findings) {
    lines.push(`  [${finding.code}] ${finding.path}: ${finding.detail}`);
  }

  return `${lines.join("\n")}\n`;
};

if (import.meta.main) {
  const json = process.argv.includes("--json");
  const input = await loadFeatureStructureInput();
  const report = collectFeatureStructure(input);

  if (json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    process.stdout.write(formatText(report));
  }
}
