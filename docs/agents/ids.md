# Entity ids

When: new id column, matcher, remote input, session user, mint, cursor query param.

Stacked brands live in `src/lib/schemas/ids.ts` (`Ulid` → `ClientId` / `InvoiceId` / `LineItemId` / `UserId`). Format is `ULID_PATTERN` (uppercase Crockford). Valibot `ulid()` accepts lowercase; SQLite binary collation then misorders keyset pages — [ADR 0004](../adr/0004-lists-read-newest-first.md).

| Seam | Where |
| --- | --- |
| Matchers | `src/params.ts` — routes `[id=clientId]` / `[id=invoiceId]` |
| List cursor query | `ulidSchema` (`Ulid`). Not an entity brand. |
| Mint | `createId(schema)` in `src/lib/server/utils/create-id.ts` |
| Auth | `toSessionUser` in `hooks.server.ts` and `requireUserMutation` |

Parse at the seam. Dummy strings fail the types; a cast would hide that. `bun run check:id-casts` is the gate.
