---
name: feature-blueprint
description: Feature naming and folder conventions for src/lib/features. Use when the user mentions a feature or when adding or changing code under src/lib/features.
---

# Feature conventions

How a feature lives under `src/lib/features/<kebab-name>/`. Match existing features; do not invent new slot names.

Import via `#features/...` (`package.json` maps `#features` → `./src/lib/features`).

Source of truth: the `@fringe4life/dollar-holler` Kody registry (`skills/feature-blueprint/SKILL.md`). The app repo carries a verbatim copy at `.agents/skills/feature-blueprint/SKILL.md`. Edit the registry, publish, then copy the file down unchanged.

## Slots

| Slot | Role |
| --- | --- |
| `<name>.remote.ts` | SvelteKit remotes (`query` / `form` / `command`). Auth with `#features/auth/require-user.server.ts`. |
| `schemas.ts` / `schemas.server.ts` | Schema definitions only (Valibot today; same split if the library is ArkType, Zod, etc.). No type aliases. |
| `types.ts` | Public types. Put schema-inferred aliases here. |
| `queries/` | DB / list helpers. Server-only files end in `.server.ts`. |
| `components/` | Feature UI — PascalCase `.svelte`. |
| `utils/` | Pure helpers; colocate `*.test.ts`. |
| `styles.ts` / `styles/` | Feature style tokens. |
| `constants/` | Static data (e.g. landing-page). |

Not every feature needs every slot. Add a slot when there is something to put in it.

## Types rule

- Schema files export schemas. Type files export types.
- Any type inferred from a schema (Valibot `InferOutput` / `InferInput`, ArkType `typeof ….infer`, Zod `z.infer`, …) belongs in `types.ts` by default — including aliases used only inside the same feature.
- Do **not** put inferred type aliases (exported or local) in `schemas.ts` / `schemas.server.ts` unless a circular import cannot be avoided another way (for example a schema helper that must name an inferred type while `types.ts` already imports that schema). Prefer `import type` from `types.ts`, or inline the inference at the one call site, before claiming that exception.

Good pattern: `clients/types.ts` imports schema values as types and re-exports inferred aliases.

## Naming

- Feature folder: kebab-case (`landing-page`, `line-items`).
- Remote entry: `<feature>.remote.ts` matching the folder when the feature owns remotes.
- Components: PascalCase. Helpers / queries: kebab-case.

## Fallow

`features` vs `features-server` (`**/*.server.ts`) zones already encode the client/server split. Keep server DB work in `queries/*.server.ts` or other `*.server.ts` files.

## Structure walker

Before adding or reshaping a feature, run in the dollar-holler app repo:

```bash
bun run features:structure
# or machine-readable:
bun run features:structure -- --json
```

Inventory only today (exit 0). Findings list convention drift (v1: `export type` in schema files). A later gate will fail on findings — leave the finding shape stable.
