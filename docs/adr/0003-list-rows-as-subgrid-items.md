# List rows are `subgrid` items of one column grid

An invoice or client row is a swipeable card, so the row used to be its own grid: every row declared its own copy of the columns, and the copies could disagree. `max-content` is where it showed — the status track was sized by the badge's word, so a row reading "Active" and a row reading "Archived" did not share a column edge.

The lists now work the way the line-item table on the invoice detail page already did: the columns are declared once, on the rows container of `PaginatedList` (`invoiceTable` / `clientTable`, passed as `rowGridClass`), and every row is a `grid-template-columns: subgrid` item of it (`tableRowFrame`). The row's front layer is a second-level subgrid that carries the card chrome, the areas and the swipe transform, so the cells still move and clip with the sled.

Two measured findings decided the shape:

- **`container-type: inline-size` on the subgrid item drops the row out of its parent's track sizing.** Every content-sized column collapsed to `0px` and the cells stacked at one edge. The `item-row` container therefore belongs to the list, one level above the rows, where it already was (`paginatedListGrid`). The row's width is that container's content box by construction — nothing in the chain adds inline padding or border — so a row's tiers and the swipe threshold (`item-row-breakpoint.ts`, which measures the row) still decide the same thing. Inline padding on the rows grid would separate those two numbers; keep it on the row.
- **A subgrid's own padding is added to the first and last tracks it spans.** The card's horizontal inset therefore stays on the row (`paddingInline`) without shifting the shared columns, because every row carries the same padding. The row's 1px card border is treated the same way: ±1px on the edge columns, uniform across rows.

The visible order is unchanged. Cursor pages arrive oldest first, and the old `flex-direction: column-reverse` showed them newest first by reversing the DOM visually, which left tab order running bottom to top. `PaginatedList` now reverses the rendered array instead, so DOM, tab and reading order agree.

Rejected: `display: contents` on the swipe container — it has to stay a box for the revealed layer's containing block, `isolation`, and the view-transition name. Rejected: keeping per-row grids and making every track non-content-sized — it leaves the duplicated template in place and buys alignment by taking the badge's and the amount's own width.

Accepted: `PaginatedList` and `PaginatedListSkeleton` take a required `rowGridClass`, and the skeletons mirror the row's two boxes so they cannot drift from it.

Verify: two rows in different states produce one template on the rows grid (`getComputedStyle` of a _row_ now reports `subgrid`, so read the rows grid) and the same `left` per column. The `_print` rules on `tableRowBase`, the swipe and reveal below 28rem, and the skeletons matching their rows are unchanged.

[DESIGN.md § Tiers](../../DESIGN.md) explains why the container sits outside the grid it tiers.
