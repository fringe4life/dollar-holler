# Local D1

`bun run dev` runs `alchemy dev --stage local`, and the database is a simulator under `.alchemy/local/d1`. Alchemy owns it: the `dev:` id in `Opening Alchemy local D1 dev:<uuid>` is minted by the plan.

## Migrations and seed

`bun run db:generate` writes Drizzle Kit SQL under `src/lib/server/db/migrations/`, then flattens it into the numbered files in `src/lib/server/db/d1/` that Alchemy applies. `bun run db:migrate` applies them to the simulator, `db:migrate:remote` to `dolla-holla`.

`bun run db:seed` replaces clients, invoices and settings, spread across at least three existing users, so sign up through the app first. Seed locally; `db:seed:remote` wipes the live database the same way.

## Why a local database disappears

Changing the Worker's env bindings changes the `Website` resource spec, and the dev simulator is re-derived with it. The plan then reads:

```
Plan: 1 to update, 1 to replace, ...
[Database] replace (local)
[Website/VARLOCK_ENV] update
```

The trigger is a difference from the **previous run**, in either direction:

```sh
VARLOCK_ENV=test bun run dev   # after a plain run
bun run dev                    # after a test-env run
```

Different `.env` secrets do the same thing, because `BETTER_AUTH_SECRET` and `OGYGIA_SECRET` are bound on the same resource. The rows do not vanish — a new file is created and the old one is left behind — but nothing points at it any more, and Better Auth starts answering "User not found".

## The guard

`scripts/local-d1-guard.ts`, called from `scripts/alchemy-dev.ts` before Alchemy plans anything.

1. It checkpoints the active database and copies it to `.alchemy/local/d1-snapshots/<stamp>/`, keeping the newest five. Every dev start has a restore point, whether or not anything goes wrong.
2. It fingerprints `VARLOCK_ENV`, `BETTER_AUTH_SECRET` and `OGYGIA_SECRET` into `d1-snapshots/last-run.json`. If they moved since the last run, dev stops and prints the rows at risk.

```
Alchemy will replace the local D1 because the Worker env changed (development -> test).
That database holds: 4 user, 12 clients, 60 invoices, 997 line_items.
A snapshot is at .alchemy/local/d1-snapshots/2026-12-04T14-48-02-115Z.

Put the env back if you meant to keep this database, or run again with
ALCHEMY_ALLOW_DB_REPLACE=1 to replace it anyway.
```

The record only advances when a run is allowed to proceed, so retrying a blocked run does not clear the block.

## Commands

```sh
bun run db:snapshot            # restore point now (label: --label <text>)
bun run db:snapshots           # what exists, and what the active database holds
bun run db:restore             # latest snapshot -> the active simulator
bun run db:restore --from <x>  # a snapshot stamp, or a leftover database prefix
```

A restore checkpoints both sides and copies the main file only, so a stale write-ahead log can never replay over the restored rows. A leftover simulator from a replace is restored the same way as a snapshot — `--from e21ab088` names the file by prefix.

Secrets are never written to either file: `last-run.json` holds a digest, and a snapshot holds rows and a row count.
