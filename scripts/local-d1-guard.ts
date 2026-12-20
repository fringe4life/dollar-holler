/**
 * Stop `bun run dev` from silently replacing the local D1.
 *
 * Alchemy plans `[Database] replace (local)` when the Worker's env bindings
 * change, because the dev simulator is re-derived along with them: a new
 * `dev:` id is minted, the previous rows stay in a file nothing points at, and
 * Better Auth starts answering "User not found". The trigger is boring — a
 * different `VARLOCK_ENV` than the previous run, or different `.env` secrets.
 * It fires in either direction, so both of these lose the database:
 *
 *     VARLOCK_ENV=test bun run dev    # after a plain run
 *     bun run dev                     # after a test-env run
 *
 * Two things happen on every `bun run dev`, before Alchemy gets to plan:
 *
 * 1. The active database is checkpointed and copied to
 *    `.alchemy/local/d1-snapshots/<stamp>/`. The last {@link KEEP_SNAPSHOTS}
 *    are kept, so a replace is recoverable even when it was intended.
 * 2. The bindings that cause the replace are fingerprinted into
 *    `last-run.json`. If they moved, dev stops and prints the rows at risk
 *    instead of replacing them; `ALCHEMY_ALLOW_DB_REPLACE=1` is the way
 *    through.
 *
 * `bun run db:restore` puts a snapshot back into the simulator slot Alchemy
 * will open next. Nothing is deleted: the live write-ahead log is truncated
 * before the copy, so a stale WAL can never replay over a restored file.
 *
 * Needs no `styled-system` output and no Varlock, so it is safe to call from
 * the dev wrapper and from a plain `bun run db:restore`.
 */
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, relative } from "node:path";
import { Database } from "bun:sqlite";

/**
 * Values bound on the `Website` resource in `alchemy.run.ts`. Changing any one
 * of them changes the resource spec, which is what re-derives `env.DB`.
 */
export const REPLACE_TRIGGERS = [
  "VARLOCK_ENV",
  "BETTER_AUTH_SECRET",
  "OGYGIA_SECRET",
] as const;

/** Tables worth naming in a "you are about to lose this" message. */
const COUNTED_TABLES = ["user", "session", "clients", "invoices", "line_items"];

const KEEP_SNAPSHOTS = 5;

type Env = Record<string, string | undefined>;

export type LocalD1Paths = {
  /** Simulator database files, one per `dev:` id. */
  objects: string;
  /** Snapshot directories plus `last-run.json`. */
  snapshots: string;
  lastRun: string;
};

export const localD1Paths = (
  root = join(process.cwd(), ".alchemy", "local")
): LocalD1Paths => {
  const snapshots = join(root, "d1-snapshots");
  return {
    lastRun: join(snapshots, "last-run.json"),
    objects: join(root, "d1", "cloudflare-runtime-D1DatabaseObject"),
    snapshots,
  };
};

export type SnapshotMeta = {
  counts: Record<string, number>;
  createdAt: string;
  /** Fingerprint of {@link REPLACE_TRIGGERS} at the time of the copy. */
  digest: string;
  env: string | null;
  /** Basename of the database file that was copied. */
  file: string;
  label: string;
};

/** Which env the last completed dev run used. */
export type LastRun = { digest: string; env: string | null };

export type GuardResult = {
  blocked: boolean;
  counts: Record<string, number>;
  current: LastRun;
  previous: LastRun | null;
  snapshotDir: string;
};

const hash = (input: string): string =>
  createHash("sha256").update(input).digest("hex").slice(0, 16);

/**
 * Digest of the bindings that trigger a replace. Secrets are hashed, never
 * stored: the file this lands in is a plain JSON record on disk.
 */
export const envDigest = (env: Env): string =>
  hash(REPLACE_TRIGGERS.map((key) => `${key}=${env[key] ?? ""}`).join("\n"));

export const envSummary = (env: Env): LastRun => ({
  digest: envDigest(env),
  env: env.VARLOCK_ENV ?? null,
});

/** Newest first: a replace always writes a new file, so mtime is the live one. */
export const listDatabases = (paths: LocalD1Paths): string[] => {
  if (!existsSync(paths.objects)) {
    return [];
  }
  return readdirSync(paths.objects)
    .filter((name) => name.endsWith(".sqlite"))
    .map((name) => join(paths.objects, name))
    .sort((left, right) => statSync(right).mtimeMs - statSync(left).mtimeMs);
};

export const activeDatabase = (paths: LocalD1Paths): string => {
  const [newest] = listDatabases(paths);
  if (!newest) {
    throw new Error(
      `No local D1 simulator under ${paths.objects}. Start \`bun run dev\` once, or point --path at a database file.`
    );
  }
  return newest;
};

/**
 * Fold the write-ahead log into the main file. Both the snapshot and the
 * restore copy the main file alone, so the log has to be empty first — copying
 * a stale WAL is how a restore replays transactions that were meant to be gone.
 */
export const checkpoint = (file: string): void => {
  const db = new Database(file);
  try {
    db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
  } finally {
    db.close();
  }
};

export const countRows = (file: string): Record<string, number> => {
  if (!existsSync(file)) {
    return {};
  }
  const db = new Database(file);
  try {
    const present = new Set(
      db
        .query("select name from sqlite_master where type = 'table'")
        .all()
        .map((row) => String((row as { name: unknown }).name))
    );
    const counts: Record<string, number> = {};
    for (const table of COUNTED_TABLES) {
      if (!present.has(table)) {
        continue;
      }
      const row = db.query(`select count(*) as n from "${table}"`).get() as {
        n: number;
      } | null;
      counts[table] = Number(row?.n ?? 0);
    }
    return counts;
  } finally {
    db.close();
  }
};

const stamp = (now = new Date()): string =>
  now.toISOString().replace(/[:.]/g, "-");

const describe = (counts: Record<string, number>): string => {
  const parts = Object.entries(counts)
    .filter(([, count]) => count > 0)
    .map(([table, count]) => `${count} ${table}`);
  return parts.length > 0 ? parts.join(", ") : "no rows";
};

export const snapshotLocalD1 = (
  paths: LocalD1Paths,
  { env = process.env, label = "pre-dev" }: { env?: Env; label?: string } = {}
): { dir: string; meta: SnapshotMeta } => {
  const file = activeDatabase(paths);
  checkpoint(file);

  // Two snapshots can land in the same millisecond; a suffix keeps both.
  const base = stamp();
  let dir = join(paths.snapshots, base);
  for (let attempt = 2; existsSync(dir); attempt += 1) {
    dir = join(paths.snapshots, `${base}-${attempt}`);
  }
  mkdirSync(dir, { recursive: true });
  const name = file.slice(file.lastIndexOf("/") + 1);
  copyFileSync(file, join(dir, name));

  const meta: SnapshotMeta = {
    counts: countRows(file),
    createdAt: new Date().toISOString(),
    digest: envDigest(env),
    env: env.VARLOCK_ENV ?? null,
    file: name,
    label,
  };
  writeFileSync(join(dir, "meta.json"), `${JSON.stringify(meta, null, 2)}\n`);

  pruneSnapshots(paths);
  return { dir, meta };
};

export const listSnapshots = (
  paths: LocalD1Paths
): Array<{ dir: string; meta: SnapshotMeta | null }> => {
  if (!existsSync(paths.snapshots)) {
    return [];
  }
  return readdirSync(paths.snapshots)
    .filter((name) => statSync(join(paths.snapshots, name)).isDirectory())
    .sort()
    .reverse()
    .map((name) => {
      const dir = join(paths.snapshots, name);
      const metaFile = join(dir, "meta.json");
      if (!existsSync(metaFile)) {
        return { dir, meta: null };
      }
      return {
        dir,
        meta: JSON.parse(readFileSync(metaFile, "utf8")) as SnapshotMeta,
      };
    });
};

const pruneSnapshots = (paths: LocalD1Paths): void => {
  // A pruned entry is one of our own copies, never a live database and never
  // the file Alchemy opens; the only directory removed is a snapshot tree.
  for (const { dir } of listSnapshots(paths).slice(KEEP_SNAPSHOTS)) {
    rmSync(dir, { force: true, recursive: true });
  }
};

export const readLastRun = (paths: LocalD1Paths): LastRun | null => {
  if (!existsSync(paths.lastRun)) {
    return null;
  }
  return JSON.parse(readFileSync(paths.lastRun, "utf8")) as LastRun;
};

export const writeLastRun = (paths: LocalD1Paths, run: LastRun): void => {
  mkdirSync(paths.snapshots, { recursive: true });
  writeFileSync(paths.lastRun, `${JSON.stringify(run, null, 2)}\n`);
};

/**
 * Snapshot, then decide whether the coming `alchemy dev` would replace the
 * database. `last-run.json` only advances when the run is allowed to proceed,
 * so a blocked attempt keeps blocking until the env is put back (or the
 * override is used) — it cannot be dismissed by trying again.
 */
export const guardLocalD1 = ({
  allowReplace = false,
  env = process.env,
  label = "pre-dev",
  paths = localD1Paths(),
}: {
  allowReplace?: boolean;
  env?: Env;
  label?: string;
  paths?: LocalD1Paths;
} = {}): GuardResult => {
  const { dir, meta } = snapshotLocalD1(paths, { env, label });
  const previous = readLastRun(paths);
  const current = envSummary(env);
  const changed = previous !== null && previous.digest !== current.digest;
  const blocked = changed && !allowReplace;

  if (!blocked) {
    writeLastRun(paths, current);
  }

  return {
    blocked,
    counts: meta.counts,
    current,
    previous,
    snapshotDir: dir,
  };
};

export const describeGuardFailure = (result: GuardResult): string => {
  const from = result.previous?.env ?? "unknown";
  const to = result.current.env ?? "unknown";
  return [
    `Alchemy will replace the local D1 because the Worker env changed (${from} -> ${to}).`,
    `That database holds: ${describe(result.counts)}.`,
    `A snapshot is at ${relative(process.cwd(), result.snapshotDir)}.`,
    "",
    "Put the env back if you meant to keep this database, or run again with",
    "ALCHEMY_ALLOW_DB_REPLACE=1 to replace it anyway.",
    "`bun run db:restore` brings a snapshot back afterwards.",
  ].join("\n");
};

const resolveSnapshot = (
  paths: LocalD1Paths,
  ref: string
): { file: string; dir: string } => {
  const snapshots = listSnapshots(paths);

  const chosen =
    ref === "latest" || ref === ""
      ? snapshots[0]
      : snapshots.find(({ dir }) => dir.endsWith(ref) || dir.includes(ref));

  if (!chosen) {
    // A replace leaves the previous simulator file behind, so the database
    // that was live an hour ago is also restorable without a snapshot.
    const leftover = listDatabases(paths).find((file) => file.includes(ref));
    if (leftover) {
      return { dir: paths.objects, file: leftover };
    }
    throw new Error(
      `Nothing matches "${ref}". Snapshots: ${
        snapshots
          .map(({ dir }) => dir.slice(dir.lastIndexOf("/") + 1))
          .join(", ") || "none"
      }. Databases: ${listDatabases(paths)
        .map((file) => file.slice(file.lastIndexOf("/") + 1, -".sqlite".length))
        .join(", ")}`
    );
  }

  const file = chosen.meta
    ? join(chosen.dir, chosen.meta.file)
    : join(
        chosen.dir,
        readdirSync(chosen.dir).find((name) => name.endsWith(".sqlite")) ?? ""
      );
  if (!existsSync(file)) {
    throw new Error(`Snapshot ${chosen.dir} has no database file.`);
  }
  return { dir: chosen.dir, file };
};

/**
 * Copy a snapshot back over the simulator file Alchemy opens next.
 *
 * The live file is checkpointed first and only its main file is overwritten:
 * the schema and the migration ledger come along with the rows, so the next
 * `bun run dev` has nothing to migrate and nothing to replay.
 */
export const restoreLocalD1 = (
  paths: LocalD1Paths,
  ref = "latest"
): { counts: Record<string, number>; from: string; to: string } => {
  const source = resolveSnapshot(paths, ref);
  const target = activeDatabase(paths);
  // Both sides: the target so no stale WAL replays over the copy, the source
  // because a replaced simulator keeps its rows in its WAL until something
  // checkpoints it — copying the main file alone would restore an empty shell.
  checkpoint(source.file);
  checkpoint(target);
  copyFileSync(source.file, target);
  return { counts: countRows(target), from: source.file, to: target };
};

if (import.meta.main) {
  const paths = localD1Paths();
  const [command = "list", ...rest] = process.argv.slice(2);
  const flag = (name: string): string | undefined => {
    const index = rest.indexOf(name);
    return index < 0 ? undefined : rest[index + 1];
  };

  if (command === "snapshot") {
    const { dir, meta } = snapshotLocalD1(paths, {
      label: flag("--label") ?? "manual",
    });
    console.log(
      `snapshot ${relative(process.cwd(), dir)} (${describe(meta.counts)})`
    );
  } else if (command === "list") {
    const snapshots = listSnapshots(paths);
    if (snapshots.length === 0) {
      console.log(`No snapshots under ${paths.snapshots}.`);
    }
    for (const { dir, meta } of snapshots) {
      const name = dir.slice(dir.lastIndexOf("/") + 1);
      console.log(
        meta
          ? `${name}  env=${meta.env ?? "?"}  ${describe(meta.counts)}  ${meta.label}`
          : `${name}  (no meta.json)`
      );
    }
    const active = listDatabases(paths)[0];
    if (active) {
      console.log(
        `\nactive: ${active.slice(active.lastIndexOf("/") + 1)}  ${describe(countRows(active))}`
      );
    }
  } else if (command === "restore") {
    const ref =
      flag("--from") ?? rest.find((arg) => !arg.startsWith("--")) ?? "latest";
    const { counts, from, to } = restoreLocalD1(paths, ref);
    console.log(`restored ${relative(process.cwd(), from)}`);
    console.log(`      -> ${relative(process.cwd(), to)}`);
    console.log(`now holds: ${describe(counts)}`);
  } else {
    console.error(
      "usage: bun ./scripts/local-d1-guard.ts [snapshot|list|restore] [--from <snapshot|latest>] [--label <text>]"
    );
    process.exit(1);
  }
}
