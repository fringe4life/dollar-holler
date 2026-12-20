# CI / pre-CI

Proof gates only — **no deploy from GitHub Actions** yet. Ship stays local (`bun run deploy` → `varlock-wrangler`). Secrets strategy: [varlock-ci-secrets-research.md](./varlock-ci-secrets-research.md). Umbrella: [#234](https://github.com/fringe4life/dollar-holler/issues/234).

## Pre-commit (husky + lint-staged)

- ESLint / Prettier / Stylelint / `svelte-check` on staged sources
- `bun run check:css-pipeline` when CSS, Svelte, theme, or `panda.config.ts` is staged (no Svelte `<style>`; `src/app.css` is `@layer` + body `@font-face` only)
- `bun run dedupe` then `bun run audit:deps` when `package.json` or `bun.lock` is staged (`dedupe` collapses removable duplicate versions into `bun.lock`; CI uses `bun run dedupe:check`)

## Workflows

| Workflow | When | What |
| --- | --- | --- |
| [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) | PR, push to `main`/`master`, weekly cron, `workflow_dispatch` | lint, typecheck, test (`VARLOCK_ENV=test`); **audit** (`dedupe:check` + `audit:deps`) always (including cron) |
| [`.github/workflows/bundlewatch.yml`](../.github/workflows/bundlewatch.yml) | PR, push to `main` | `bun run build` → Panda `createSerializeCss` fingerprint → BundleWatch |
| [`.github/workflows/fallow.yml`](../.github/workflows/fallow.yml) | PR, push | Fallow boundaries + advisory audit |

Shared setup: [`.github/actions/setup-app`](../.github/actions/setup-app/action.yml) (Bun, frozen install, Varlock test env). Jobs use `ubuntu-24.04-firewall` with [`.github/egress-firewall.yaml`](../.github/egress-firewall.yaml) in Phase 1 `mode: log` — see [`.github/workflows/README.md`](../.github/workflows/README.md).

## BundleWatch

- Config: [`bundlewatch.config.ts`](../bundlewatch.config.ts) (`satisfies BundlewatchConfig`)
- Runner: `bun run ci:bundlewatch` ([`scripts/ci-bundlewatch.ts`](../scripts/ci-bundlewatch.ts)) expands globs with Bun (BundleWatch’s `glob@7` breaks on cwd paths with spaces)
- Uses workflow `GITHUB_TOKEN` as `BUNDLEWATCH_GITHUB_TOKEN` — no extra secret ([docs](https://bundlewatch.io/guide/using-bundlewatch))
- Fail on `maxSize` only; deltas vs `main` baseline appear on the `bundlewatch` commit status / results page
- **Fork PRs:** GitHub’s read-only token cannot post the BundleWatch commit status (403); the workflow check still fails on `maxSize`. Same-repo PRs get full status + deltas.
- First green **push to `main`** seeds the baseline
- Deeper “what module grew”: local `ANALYZE=true bun run build` → `stats.html`
- Panda hard-fail: `bun run ci:panda-fingerprint` rejects `createSerializeCss` in production output

## Env in CI

Always `VARLOCK_ENV=test` + committed [`.env.test`](../.env.test). Do not wire Bitwarden / Cloudflare / Sentry deploy secrets into these jobs.
