# Lists read newest first; the cursor walks backwards

Every cursor list is a keyset over one column. The ids are ULIDs — and were UUIDv7 before — precisely so that a single indexed column, `(userId, id)` or `(userId, clientId, id)`, can serve as the sort key. A compound `(date, id)` cursor was considered and declined: it buys date ordering at the cost of the index design that makes keyset pagination cheap.

So the order is creation order, and a creation-ordered list has to read **newest first** to be usable. It did not: the first page was fetched ascending (the oldest rows), each page was displayed reversed (`flex-direction: column-reverse`), and paging walked forward in time. One page descended while the pages ascended, so the list as a whole had no order — visible on a single page as invoice numbers descending against due dates that moved with nothing.

Now:

- **The first page is the newest rows.** `resolveCursorListQuery` reads it descending from the top of the list — a backward page with no bound — and `toPagination` reverses it, so the first page needs no special case beyond having no cursor.
- **`items` is always ascending**, whichever way the page was walked, so `items.at(0)` is the oldest row on screen and `items.at(-1)` the newest. Those two are the only cursor edges a list needs.
- **`hasNextPage` counts older rows, `hasPreviousPage` newer.** They are positions in reading order, not walk direction. The pager's next button walks backward from `items.at(0)`.
- **Two vocabularies, named apart.** `ListNav` speaks reading order (`next` / `previous`, and the view transition follows it); the URL's `direction` speaks the walk (`forward` = `id > cursor` = newer, `backward` = `id < cursor` = older), and `applyListNav` translates. They are opposites on a newest-first list, which is exactly the confusion this ADR exists to prevent.

Consequences: page one now holds the ten most recent rows rather than the ten oldest, and the pagination icons swap meaning. Lists that show no date at all — clients — open on the most recently added. A page reached by walking back to the top has the same content as page one but keeps its cursor in the URL.

Not fixed by this: rows are ordered by an invisible key. Invoices display `dueDate`, which the seed (`src/lib/server/db/seed.ts`) generates independently of creation, so due dates still move arbitrarily against the order. That is the sort key, not a paging bug. Ordering by a displayed date needs a compound cursor and a matching index — a product decision to take deliberately, not a side effect of a cursor helper.

Verify: `bun test src/lib/features/pagination/utils` covers both the window (first page descending, older/newer from a cursor) and the metadata arms. In the app: page one shows the newest rows, next shows rows older than the oldest on screen, previous returns to the same rows, and the directional view transition slides the new page in from the right on next.
