import { css } from "#styled-system/css/css.js";
import { cx } from "#styled-system/css/cx.js";
import { cq, grid, stack } from "#styled-system/patterns/index.js";

export const paginatedListStack = cx(
  stack({
    flexGrow: 1,
    inlineSize: "full",
  }),
  cq({ name: "item-row" })
);

export const paginatedListGrid = cx(
  cq({ name: "item-row" }),
  grid({
    alignItems: "start",
    gridTemplateRows: "1fr min-content",
    minBlockSize: "full",
    rowGap: "4",
  })
);

/**
 * The rows of a list: one grid, so every row is a `subgrid` item of the columns
 * the feature supplies as `rowGridClass`. The columns are therefore declared
 * once for the whole list and a row cannot size one differently from its
 * neighbours.
 *
 * Rows pack from the top in DOM order, which is the reading order, because
 * `PaginatedList` renders the newest row first. The arrangement this replaces
 * (`flex-direction: column-reverse`) put the newest at the top by reversing the
 * DOM visually, which left tab order running bottom to top.
 *
 * No inline padding or border belongs between this grid and the rows: each row
 * measures itself against the `item-row` container on `paginatedListGrid`, and
 * the swipe threshold measures the row, so the two have to be the same width.
 */
export const paginatedListRows = css({
  alignContent: "start",
  blockSize: "full",
  display: "grid",
  rowGap: { base: "10", sm: "4" },
});
