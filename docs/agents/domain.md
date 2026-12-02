# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## Before exploring, read these

- **`GLOSSARY.md`** at the repo root, or
- **`GLOSSARY-MAP.md`** at the repo root if it exists: it points at one `GLOSSARY.md` per context. Read each one relevant to the topic.
- **`docs/adr/`**: read ADRs that touch the area you're about to work in.
- **Glyphs** (add, edit, motion, owner role): [`docs/icon-system.md`](../icon-system.md). Decision: [ADR 0002](../adr/0002-custom-icon-system.md).

If any of these files don't exist, **proceed silently**. Don't flag their absence; don't suggest creating them upfront. The `/domain-modeling` skill (reached via `/grill-with-docs` and `/improve-codebase-architecture`) creates them lazily when terms or decisions actually get resolved.

## File structure

Single-context repo:

```
/
├── GLOSSARY.md          (optional; create when domain terms settle)
├── docs/adr/
└── src/
```

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `GLOSSARY.md`. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in the glossary yet, that's a signal: either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

## Flag ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding:

> _Contradicts ADR-0007 (event-sourced orders), but worth reopening because…_

## SQL list performance (current effort)

Primary sources already in-repo:

- `docs/agent-sql-performance-research.md`
- `docs/benchmarks/sql-list-baseline-before.md`
- `docs/benchmarks/sql-list-oracle.md` — result-hash oracle (#119); Group B gate
- `scripts/sql-list-baseline.ts` (`bun run bench:sql-list`; `--oracle` / `--write-oracle`)
- `scripts/sql-list-oracle.ts` + `scripts/fixtures/sql-list-oracle-golden.json`
- Query contracts in `src/lib/features/invoices/queries/invoice-list-helpers.ts` and `src/lib/features/clients/queries/client-list-helpers.ts`

### Invoice detail / editor RTT (#121)

`fetchInvoiceDetail` loads invoice + client + lineItems via RQB `with` (1 SQL / 1 D1 RTT).

| Path | Before | After |
| --- | --- | --- |
| Detail page | 3 (invoice → parallel client + lineItems) | 1 |
| Editor open | 3 (`getInvoice` + `verifyInvoice` + lineItems) | 1 (`getInvoiceDetail`) |
