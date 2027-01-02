##### v4.2.0 https://github.com/fallow-rs/fallow/releases/tag/v4.2.0
## Features

- **`fallow audit` flags migrations that drop mapped ORM columns.** The `dropped-mapped-column` rule compares added SQL migrations with the Prisma or Drizzle schema at the merge base. It reports dropped or renamed columns and tables that the running app still selects. The rule defaults to `warn`. Set `rules.dropped-mapped-column` to `off` when your deploy stops the app before migrating, or add `-- fallow-ignore-next-line dropped-mapped-column` (#7815).

- **`write-outside-transaction` catches database writes that a rollback skips.** The rule reports Prisma and Drizzle writes inside a transaction callback that call the outer client instead of the transaction client. It defaults to `warn`. Set `rules.write-outside-transaction` to `off` when your project passes the transaction through `AsyncLocalStorage` (#7816).

- **`missing-unique-constraint` flags check-then-create races without a database constraint.** The rule reports Prisma and Drizzle creates guarded by a read when no unique constraint covers the checked fields. It defaults to `warn`. Set `rules.missing-unique-constraint` to `off`, or suppress one line with `// fallow-ignore-next-line missing-unique-constraint` (#7817).

- **`fallow audit --fail-on-weakening` detects removed unique constraints.** The `unique-constraint-removed` kind reports dropped unique constraints in Prisma or Drizzle models and dropped unique indexes in SQL migrations. Bare `--fail-on-weakening` and `audit.failOnWeakening: true` include this kind. The review brief `schema_version` moves to `2`.
- **Vue `absent-component-prop` scopes template shadowing to `v-for` and `v-slot` bindings instead of plain template text** (#7896).
  Thanks [@Smrtnyk](https://github.com/Smrtnyk) for the report.
- **Unimported Vue built-in components such as `<Transition>` and unrelated unresolved tags no longer suppress `absent-component-prop` project-wide** (#7902).
  Thanks [@Smrtnyk](https://github.com/Smrtnyk) for the report.
- **Native-only `<component is>` selectors in Vue no longer hide unrelated `absent-component-prop` findings** (#7903).
  Thanks [@Smrtnyk](https://github.com/Smrtnyk) for the report.
- **Vue `absent-component-prop` credits only the read prop key for local props interfaces.** Fallow tracks bare template reads and static member reads without crediting unread sibling keys (#7904).
  Thanks [@Smrtnyk](https://github.com/Smrtnyk) for the report.
- **Static `props.<key>` reads in Vue templates no longer trigger whole-object abstention for `absent-component-prop` and `unused-component-prop`** (#7905).
  Thanks [@Smrtnyk](https://github.com/Smrtnyk) for the report.
- **Dotted JSX tags such as `<Theme.Provider>` no longer hide unrelated `absent-component-prop` findings** (#7948).
  Thanks [@kghamilton89](https://github.com/kghamilton89) for the patch in [#7966](https://github.com/fallow-rs/fallow/pull/7966), and [@abrahamguo](https://github.com/abrahamguo) for the report.
- **`absent-component-prop` reads CommonJS `require(...)` and `import = require(...)` callers for React components** (#7974).
- **Svelte `{@html ...}` expressions no longer open fake `<script>` or `<style>` blocks.** Fallow also resolves nested package output directories, Svelte `src/lib` wildcard exports, and destructured `each` or `await` defaults.
