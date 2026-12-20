/**
 * Local `alchemy dev` so Vite SSR gets Cloudflare bindings.
 *
 * Exact command:
 *   bun run panda:build && bun x varlock run -- bun x alchemy dev --stage local
 *
 * `bun vite dev` alone is Node SSR with no Worker env. This wrapper is
 * `bun run dev` after `panda:build`.
 *
 * D1 stays on Alchemy's local provider (`.alchemy/local/d1`) under
 * `--stage local`. Live D1 `dolla-holla` is `bun run alchemy:deploy`
 * (`--stage dev`). Same stage would treat a mode switch as replace-and-delete
 * of the live database. No adopt.
 * Public hostname is `dolla-holla.org` on the Website resource (deploy).
 *
 * If Cloudflare credentials are missing, a gitignored local-only profile
 * is written under `.alchemy/home` so local providers can start. That is
 * not a deploy login.
 */
import { spawnSync } from "node:child_process";
import {
  ALCHEMY_LOCAL_STAGE,
  LIVE_PRODUCTION_D1_UUID,
} from "../alchemy.run.ts";
import {
  applyLocalAlchemyD1Migrations,
  ensureLocalAlchemyProfile,
} from "./alchemy-d1.ts";
import { describeGuardFailure, guardLocalD1 } from "./local-d1-guard.ts";

export const ALCHEMY_DEV_COMMAND = `bun run panda:build && bun x varlock run -- bun x alchemy dev --stage ${ALCHEMY_LOCAL_STAGE}`;

if (process.env.__VARLOCK_RUN !== "1") {
  console.error(
    `bun run dev requires \`varlock run\` so alchemy.run.ts Config sees the schema (__VARLOCK_RUN is unset).\nRun: ${ALCHEMY_DEV_COMMAND}`
  );
  process.exit(1);
}

const remoteId = process.env.CLOUDFLARE_D1_DATABASE_ID?.trim() ?? "";
if (remoteId === LIVE_PRODUCTION_D1_UUID) {
  console.warn(
    "CLOUDFLARE_D1_DATABASE_ID is LIVE_PRODUCTION_D1_UUID (dolla-holla). Local alchemy dev ignores it and uses `.alchemy/local/d1`."
  );
}

/*
 * Snapshot first, then stop if this run's env bindings would make Alchemy
 * replace the local D1. This has to happen before `alchemy dev` plans: the
 * replace is decided during the plan, and by then the rows are gone.
 */
const guard = guardLocalD1({
  allowReplace: process.env.ALCHEMY_ALLOW_DB_REPLACE === "1",
  label: "pre-dev",
});
console.log(
  `Local D1 snapshot: ${guard.snapshotDir.replace(`${process.cwd()}/`, "")}`
);
if (guard.blocked) {
  console.error(`\n${describeGuardFailure(guard)}\n`);
  process.exit(1);
}
if (guard.previous !== null && guard.previous.digest !== guard.current.digest) {
  console.warn(
    `ALCHEMY_ALLOW_DB_REPLACE=1: replacing the local D1 (${guard.previous.env ?? "?"} -> ${guard.current.env ?? "?"}). Restore with \`bun run db:restore\`.`
  );
}

ensureLocalAlchemyProfile();
await applyLocalAlchemyD1Migrations();
if (process.env.ALCHEMY_HOME?.endsWith(".alchemy/home") === true) {
  console.warn(
    "No Cloudflare credentials. Using a local-only Alchemy profile under .alchemy/home. D1 stays on the local provider. If alchemy still asks for login, run that login, then:\n" +
      `  ${ALCHEMY_DEV_COMMAND}`
  );
}

const result = spawnSync(
  process.execPath,
  ["x", "alchemy", "dev", "--stage", ALCHEMY_LOCAL_STAGE],
  { env: process.env, stdio: "inherit" }
);

if (result.error) {
  console.error(result.error.message);
  console.error(`Exact command: ${ALCHEMY_DEV_COMMAND}`);
  process.exit(1);
}

if (result.status !== 0) {
  console.error(
    `alchemy dev failed (exit ${String(result.status)}).\nExact command: ${ALCHEMY_DEV_COMMAND}\nLocal D1 persist is .alchemy/local/d1. This is not a live apply.`
  );
}

process.exit(result.status ?? 1);
