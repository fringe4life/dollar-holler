# Contributing

## Environment

[`.env.schema`](./.env.schema) owns every variable, its validation, and its Bitwarden item. Bun preloads Varlock through [`bunfig.toml`](./bunfig.toml). After editing the schema, run `bun run env:typegen`.

- **With Bitwarden:** give a Secrets Manager machine account read access to the schema's items, and put its token in a gitignored `.env.local` as `BITWARDEN_ACCESS_TOKEN=...`.
- **Without Bitwarden:** set each `bitwarden(...)` value as a literal in `.env.local`.
- **Remote D1:** the `db:*:remote`, `db:studio` and `db:push` scripts set `CLOUDFLARE_D1_HTTP=true`, which resolves the three `CLOUDFLARE_*` items. Keep their `if(...)` wrappers, so the D1-edit token stays out of every other `varlock run`, deploy included. The database is `dolla-holla`; the scripts refuse the leftover `08d44dec-…` UUID. Keep Cloudflare tokens and database ids in the vault, out of git.

## Database

Migrations, seed, and local snapshots: [`docs/local-d1.md`](./docs/local-d1.md).

## Deploy

Run `alchemy profile` once, then `bun run deploy`. The wrapper unsets the D1 `CLOUDFLARE_*` keys so the profile's credentials win. CI only proves ([ADR 0006](./docs/adr/0006-proof-ci-never-deploys.md)).
