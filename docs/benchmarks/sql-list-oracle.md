# SQL list result-hash oracle

**Issue:** [#119](https://github.com/fringe4life/dollar-holler/issues/119)  
**Module:** `scripts/sql-list-oracle.ts`  
**Golden:** `scripts/fixtures/sql-list-oracle-golden.json`  
**Harness:** `bun run bench:sql-list`

Keep a list-SQL rewrite only when this hash still matches **and** same-run median or EXPLAIN improves. Do not `--write-oracle` to paper over a totals mismatch.

Shipped Group B: **#122 kept** (client-detail money CTE, drop verify RTTs), **#123 discarded** (invoice-list batch CTE worse at seed-scale RTT), **#125 skipped** (indexes already used).

## What it freezes

On local Miniflare D1 seed (same fixture as the harness):

| Pack slice | Fields (ordered) |
| --- | --- |
| Invoice list page | `id`, `invoiceNumber`, `invoiceStatus`, `discount`, `subtotal`, `total` (`ORDER BY id DESC`, take=11) |
| Clients money | page client ids → `balance`, `received` (page order) |
| Client summary | `draft`, `outstanding`, `overdue`, `paid`, `grandTotal` for newest page client |
| Invoices-for-client | same row shape as list, scoped to focus client |

`hash` = SHA-256 of key-sorted JSON of `results` only. `fixture.nowMs` is frozen so outstanding/overdue CASE buckets do not drift wall-clock.

The hashed SQL lives in `scripts/sql-list-oracle.ts`. Production `fetch*` helpers import `db` from `cloudflare:workers`, so this script does not call them. A production-only edit can stay green until the mirror is updated.

## Commands

```bash
bun run oracle:sql-list:write
bun run oracle:sql-list
bun test scripts/sql-list-oracle.hash.test.ts scripts/sql-list-oracle.test.ts
```

Reseed or a different local D1 → fixture ids/counts drift → oracle fails. Re-capture with `--write-oracle` only after an intentional seed change.
