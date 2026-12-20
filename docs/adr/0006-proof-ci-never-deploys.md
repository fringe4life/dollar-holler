# Proof CI never deploys and never sees real secrets

GitHub Actions is a proof gate: lint, typecheck, test, dependency audit, production _compile_, BundleWatch, Fallow. It always runs as `VARLOCK_ENV=test` with committed `.env.test` dummies. Bitwarden, Cloudflare deploy tokens, and Sentry upload tokens stay off those jobs.

Ship is local: `bun run deploy` (`varlock run` + Alchemy). A test-env Worker is not a shippable artifact — do not promote a CI build, and do not `wrangler deploy` / Alchemy deploy from a pull request.

Fork PRs get a read-only `GITHUB_TOKEN`; BundleWatch may 403 the commit status and still fail the check on `maxSize`.

Deploy-from-Actions is deferred ([#234](https://github.com/fringe4life/dollar-holler/issues/234)). When it exists it needs a separate GitHub Environment, a production rebuild, and no reuse of PR artifacts.

Jobs and pre-commit: [`docs/ci.md`](../ci.md). Egress and Settings: [`.github/workflows/README.md`](../../.github/workflows/README.md).
