# Dolla Holla

[![SvelteKit](https://img.shields.io/badge/SvelteKit-3.4.1-orange?logo=svelte&logoColor=white)](https://kit.svelte.dev/) [![Svelte](https://img.shields.io/badge/Svelte-5.59.2-red?logo=svelte&logoColor=white)](https://svelte.dev/) [![TypeScript](https://img.shields.io/badge/TypeScript-6.0.2-blue?logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![Drizzle ORM](https://img.shields.io/badge/Drizzle%20ORM-1.0.0--rc.6-green?logo=sqlite&logoColor=white)](https://orm.drizzle.team/) [![Better Auth](https://img.shields.io/badge/Better%20Auth-1.7.29-purple?logo=auth0&logoColor=white)](https://www.better-auth.com/) [![Cloudflare](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/workers/) [![D1](https://img.shields.io/badge/D1-SQLite-F38020?logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/d1/) [![Panda CSS](https://img.shields.io/badge/Panda%20CSS-2.6.0-16A34A?logo=css3&logoColor=white)](https://panda-css.com/) [![Sentry](https://img.shields.io/badge/Sentry-11.28.0-362D59?logo=sentry&logoColor=white)](https://sentry.io/)

Invoicing for your clients, on SvelteKit and Cloudflare Workers. [MIT](./LICENSE.md) licensed.

- Keep a client list, archive the ones you no longer bill, and see what each owes.
- Draft, send, and mark invoices paid, with line items and an optional discount.
- Write invoice notes and terms in Markdown, highlighted as you type.
- Sign up, reset a forgotten password, and pick a light, dark, or system theme.

## Quickstart

Needs [Bun](https://bun.sh/); a Cloudflare account only to deploy. Environment setup: [CONTRIBUTING.md](./CONTRIBUTING.md).

```bash
git clone <repository-url> && cd dollar-holler
bun install
bun run db:migrate
bun run dev   # http://localhost:5173
```

## Where things live

```text
src/routes/          landing, auth, and dashboard pages
src/lib/features/    clients, invoices, line items, auth, settings, pagination
src/lib/components/  shared UI primitives and patterns
src/lib/server/      Drizzle schema, D1 migrations, seed, server utils
theme/               Panda tokens, conditions, keyframes, global styles
scripts/             D1 and Alchemy wrappers, repo checks
```

| Doc | Covers |
| --- | --- |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | environment, database, deploy |
| [AGENTS.md](./AGENTS.md) | docs map for coding agents |
| [package.json](./package.json), [lint-staged.config.ts](./lint-staged.config.ts) | scripts, pre-commit gates |
| [DESIGN.md](./DESIGN.md) | styling decisions |
| [docs/](./docs/) | topic docs, [CI](./.github/workflows/README.md), [decisions](./docs/adr/) |
