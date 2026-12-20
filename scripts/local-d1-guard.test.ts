import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { Database } from "bun:sqlite";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  activeDatabase,
  countRows,
  describeGuardFailure,
  envDigest,
  guardLocalD1,
  listSnapshots,
  localD1Paths,
  readLastRun,
  restoreLocalD1,
  snapshotLocalD1,
} from "./local-d1-guard.ts";

let sandbox = "";
let paths = localD1Paths();

/** One simulator file shaped like the app's: a user, two clients. */
const makeDatabase = (file: string, label: string): void => {
  mkdirSync(join(file, ".."), { recursive: true });
  const db = new Database(file);
  db.exec(`
    create table "user" (id text primary key);
    create table clients (id text primary key);
    create table invoices (id text primary key);
  `);
  db.query('insert into "user" values (?)').run(label);
  db.query("insert into clients values (?)").run(`${label}-a`);
  db.query("insert into clients values (?)").run(`${label}-b`);
  db.close();
};

const env = (overrides: Record<string, string> = {}) => ({
  BETTER_AUTH_SECRET: "secret-a",
  OGYGIA_SECRET: "secret-o",
  VARLOCK_ENV: "development",
  ...overrides,
});

beforeEach(() => {
  sandbox = mkdtempSync(join(tmpdir(), "d1-guard-"));
  paths = localD1Paths(join(sandbox, ".alchemy", "local"));
  makeDatabase(join(paths.objects, "aaaa.sqlite"), "first");
});

afterEach(() => {
  rmSync(sandbox, { force: true, recursive: true });
});

describe("envDigest", () => {
  it("is stable for the same env and moves when a bound value moves", () => {
    expect(envDigest(env())).toBe(envDigest(env()));

    expect(envDigest(env({ VARLOCK_ENV: "test" }))).not.toBe(envDigest(env()));
    expect(envDigest(env({ BETTER_AUTH_SECRET: "b" }))).not.toBe(
      envDigest(env())
    );
    expect(envDigest(env({ OGYGIA_SECRET: "b" }))).not.toBe(envDigest(env()));
  });

  it("ignores values that are not bound on the Website resource", () => {
    expect(envDigest(env({ PATH: "/nowhere" }))).toBe(envDigest(env()));
  });
});

describe("snapshotLocalD1", () => {
  it("copies the active database and records its rows", () => {
    const { dir, meta } = snapshotLocalD1(paths, { env: env() });

    expect(meta.file).toBe("aaaa.sqlite");
    expect(meta.counts).toEqual({ clients: 2, invoices: 0, user: 1 });
    expect(meta.env).toBe("development");
    expect(existsSync(join(dir, "aaaa.sqlite"))).toBe(true);
  });

  it("keeps the newest five and drops the rest", () => {
    for (let index = 0; index < 7; index += 1) {
      snapshotLocalD1(paths, { env: env(), label: `run-${index}` });
    }
    expect(listSnapshots(paths)).toHaveLength(5);
    expect(listSnapshots(paths)[0]?.meta?.label).toBe("run-6");
  });
});

describe("guardLocalD1", () => {
  it("records the first run and does not block", () => {
    const first = guardLocalD1({ env: env(), paths });
    expect(first.blocked).toBe(false);
    expect(readLastRun(paths)).toEqual({
      digest: envDigest(env()),
      env: "development",
    });
  });

  it("does not block a repeated run", () => {
    guardLocalD1({ env: env(), paths });
    expect(guardLocalD1({ env: env(), paths }).blocked).toBe(false);
  });

  it("blocks an env switch and leaves the record at the previous env", () => {
    guardLocalD1({ env: env(), paths });
    const switched = guardLocalD1({
      env: env({ VARLOCK_ENV: "test" }),
      paths,
    });

    expect(switched.blocked).toBe(true);
    expect(switched.counts).toEqual({ clients: 2, invoices: 0, user: 1 });
    // Still the old digest: retrying must not clear the block.
    expect(readLastRun(paths)?.env).toBe("development");
    expect(
      guardLocalD1({ env: env({ VARLOCK_ENV: "test" }), paths }).blocked
    ).toBe(true);
  });

  it("takes the switch when the replace is explicitly allowed", () => {
    guardLocalD1({ env: env(), paths });
    const allowed = guardLocalD1({
      allowReplace: true,
      env: env({ VARLOCK_ENV: "test" }),
      paths,
    });

    expect(allowed.blocked).toBe(false);
    expect(readLastRun(paths)?.env).toBe("test");
  });

  it("names the rows at risk and the override", () => {
    guardLocalD1({ env: env(), paths });
    const message = describeGuardFailure(
      guardLocalD1({ env: env({ VARLOCK_ENV: "test" }), paths })
    );

    expect(message).toContain("development -> test");
    expect(message).toContain("1 user, 2 clients");
    expect(message).toContain("ALCHEMY_ALLOW_DB_REPLACE=1");
  });
});

describe("restoreLocalD1", () => {
  it("puts a snapshot's rows back over the active database", () => {
    snapshotLocalD1(paths, { env: env(), label: "before" });

    const active = activeDatabase(paths);
    const db = new Database(active);
    db.exec("delete from clients");
    db.close();
    expect(countRows(active)).toEqual({ clients: 0, invoices: 0, user: 1 });

    const result = restoreLocalD1(paths, "latest");

    expect(result.counts).toEqual({ clients: 2, invoices: 0, user: 1 });
    expect(result.to).toBe(active);
  });

  it("rejects a reference that matches no snapshot or database", () => {
    snapshotLocalD1(paths, { env: env() });
    expect(() => restoreLocalD1(paths, "nope")).toThrow(
      'Nothing matches "nope"'
    );
  });

  it("folds the source's write-ahead log in before copying", () => {
    // A second connection keeps the rows in the WAL: closing the first alone
    // would normally checkpoint them, which is what a real replace leaves.
    const source = join(paths.objects, "1111.sqlite");
    const writer = new Database(source);
    writer.exec("PRAGMA journal_mode=WAL");
    writer.exec('create table "user" (id text primary key)');
    writer.exec("insert into \"user\" values ('kept')");
    const holder = new Database(source);
    writer.close();

    const result = restoreLocalD1(paths, "1111");
    holder.close();

    expect(result.counts.user).toBe(1);
  });

  it("restores straight from a leftover simulator file", () => {
    // The pre-replace database, which a replace leaves behind.
    const leftover = join(paths.objects, "0000.sqlite");
    makeDatabase(leftover, "leftover");
    const active = activeDatabase(paths);

    const result = restoreLocalD1(paths, "0000");

    expect(result.from).toBe(leftover);
    expect(result.counts).toEqual({ clients: 2, invoices: 0, user: 1 });
    expect(activeDatabase(paths)).toBe(active);
  });
});

describe("last-run record", () => {
  it("stores the digest, never the secrets themselves", () => {
    guardLocalD1({ env: env({ BETTER_AUTH_SECRET: "super-secret" }), paths });
    const recorded = readFileSync(paths.lastRun, "utf8");
    expect(recorded).not.toContain("super-secret");
  });
});

describe("activeDatabase", () => {
  it("picks the newest file, because a replace always mints a new one", () => {
    const later = join(paths.objects, "bbbb.sqlite");
    writeFileSync(later, "");
    makeDatabase(later, "second");
    expect(activeDatabase(paths)).toBe(later);
    expect(
      readdirSync(paths.objects).filter((n) => n.endsWith(".sqlite"))
    ).toHaveLength(2);
  });
});
