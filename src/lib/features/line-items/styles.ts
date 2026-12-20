import { css } from "#styled-system/css/css.js";

/**
 * The invoice line-item table.
 *
 * One grid, declared once in {@link invoiceLineItemTable}. The header, every
 * item row and both summary rows are `subgrid` items spanning its tracks, so the
 * columns cannot drift: there is a single template and the browser aligns each
 * row to it.
 *
 * That replaces a set of independent grids, one per row, each carrying its own
 * copy of the tracks. The copies had drifted — `1fr` is `minmax(auto, 1fr)`, so
 * the header's unbreakable "Description" held its first track open at 77px while
 * a data row's `auto` minimum was narrower. The header was a wider grid than the
 * rows under it, and its labels sat right of their figures.
 *
 * The delete track is part of the template only where a delete control can be
 * drawn. It used to be in the shared template, so the read-only invoice — the
 * page a client is shown, and the one that gets printed — reserved 65px of blank
 * space after every amount.
 */

/**
 * The four content tracks.
 *
 * The description track has a floor of its own (`8rem`) because the flexible
 * track only has to not drift — nothing about `minmax(0, 1fr)` guarantees the
 * line item stays readable. At a row of ~530px the three fixed money columns
 * plus the gaps left it 84px, so every name read "Prototypé". The floor is what
 * the flexible track spends first; the numeric columns clamp between their own
 * floor (the widest value they hold) and the `100px` they have always been, so
 * the row gives up the description last.
 *
 * Floors are rem so they follow the root size; the ceilings stay in px because
 * they are the check the figures were drawn against.
 */
const LINE_ITEM_TRACKS =
  "minmax(8rem, 1fr) minmax(4.5rem, 100px) minmax(3rem, 100px) minmax(5.5rem, 100px)";

/** Read-only: the content tracks, and nothing after the amount. */
const LINE_ITEM_COLUMNS = LINE_ITEM_TRACKS;

/** Editable: the content tracks, plus the delete control's fixed track. */
const LINE_ITEM_COLUMNS_EDITABLE = `${LINE_ITEM_TRACKS} 65px`;

/**
 * The stacked arrangement: description over price/qty/amount. Spelled out
 * rather than left implicit, because an implicit column is `auto`, which is
 * content-sized — the same drift in a different disguise.
 */
const LINE_ITEM_COLUMNS_STACKED =
  "minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr)";

/**
 * Stacked, the delete control does not get a track. A column of its own is a
 * column taken from every row — the description's input, and the amount column
 * under it — and at this width that reads as a gap running down the table
 * rather than as an action. It sits at the far end of the description's label
 * line instead (`LineItemRowFields` positions it, and gives that line its height), so
 * the only width it costs is what the action needs on the one line it belongs
 * to.
 */

/**
 * Tier at which a row has room to be tabular.
 *
 * Measured against the table's own width, not the viewport. The paper is
 * `max-inline-size: 5xl` inside a padded section, and the same component also
 * renders in the editor panel, so one viewport width reaches this table at two
 * very different widths — the viewport said nothing useful here. The container
 * is named `lineItem` and established by `LineItemRows`; Panda does emit
 * container-conditioned `gridTemplateColumns` (the invoice list's
 * `@item-row/xl` tracks are the proof, which the previous note here denied).
 *
 * `xl` is 36rem, the first tier that clears the widest arrangement — four
 * content tracks, the delete track and four gaps — so no track is ever clamped
 * below its floor on the way in.
 */
export const LINE_ITEM_TIER = "@lineItem/xl";

const invoiceLineItemTableBase = {
  columnGap: { [LINE_ITEM_TIER]: "5", base: "2" },
  display: "grid",
} as const;

/** The read-only table: what a client is shown, and what is printed. */
export const invoiceLineItemTable = css({
  ...invoiceLineItemTableBase,
  gridTemplateColumns: {
    _print: LINE_ITEM_COLUMNS,
    [LINE_ITEM_TIER]: LINE_ITEM_COLUMNS,
    base: LINE_ITEM_COLUMNS_STACKED,
  },
});

/** The same table with a track for the per-row delete control where it is tabular. */
export const invoiceLineItemTableEditable = css({
  ...invoiceLineItemTableBase,
  gridTemplateColumns: {
    _print: LINE_ITEM_COLUMNS_EDITABLE,
    [LINE_ITEM_TIER]: LINE_ITEM_COLUMNS_EDITABLE,
    base: LINE_ITEM_COLUMNS_STACKED,
  },
});

/**
 * A row of the table. Chrome shared by every row: it spans the table's tracks
 * and subgrids them, so its own `column-gap` is the table's by definition.
 */
const invoiceLineItemRowBase = {
  borderBottomWidth: 2,
  display: "grid",
  gridColumn: "1 / -1",
  gridTemplateColumns: "subgrid",
  position: "relative",
} as const;

/**
 * One column-and-area arrangement per row kind, each naming exactly the tracks
 * of the table it is drawn in: a template wider than the subgrid would grow
 * columns that the rows above do not have.
 */
export const invoiceLineItemHeader = css({
  ...invoiceLineItemRowBase,
  borderColor: "inverse",
  gridTemplateAreas: {
    _print: '"description unitPrice quantity amount"',
    [LINE_ITEM_TIER]: '"description unitPrice quantity amount"',
    base: '"description description description" "unitPrice quantity amount"',
  },
  paddingBlockEnd: "2",
});

export const invoiceLineItemRow = css({
  ...invoiceLineItemRowBase,
  borderColor: "borderSubtle",
  gridTemplateAreas: {
    _print: '"description unitPrice quantity amount"',
    [LINE_ITEM_TIER]: '"description unitPrice quantity amount"',
    base: '"description description description" "unitPrice quantity amount"',
  },
  paddingBlock: { [LINE_ITEM_TIER]: "2", base: "4" },
});

export const invoiceLineItemRowLabel = css({
  display: { _print: "none", [LINE_ITEM_TIER]: "none", base: "block" },
});

/* The editor draws its delete control at the end of this line, so the line is
   as tall as that control and the input starts below both. Only the editor:
   the read-only table keeps its tighter rhythm. */
export const invoiceLineItemRowLabelWithAction = css({
  alignItems: "center",
  display: { _print: "none", [LINE_ITEM_TIER]: "none", base: "flex" },
  minBlockSize: "10",
});

export const invoiceLineItemRowEditable = css({
  ...invoiceLineItemRowBase,
  borderColor: "borderSubtle",
  gridTemplateAreas: {
    _print: '"description unitPrice quantity amount trash"',
    [LINE_ITEM_TIER]: '"description unitPrice quantity amount trash"',
    /* Stacked, `trash` is named nowhere: the control is drawn at the end of the
       description's label line, inside the description's own columns. */
    base: '"description description description" "unitPrice quantity amount"',
  },
  paddingBlock: { [LINE_ITEM_TIER]: "2", base: "4" },
});

const invoiceLineItemSummaryBase = {
  display: "grid",
  gridColumn: "1 / -1",
  gridTemplateColumns: "subgrid",
  position: "relative",
} as const;

export const invoiceLineItemSubtotal = css({
  ...invoiceLineItemSummaryBase,
  gridTemplateAreas: {
    _print: '"subtotal subtotal subtotal amount"',
    [LINE_ITEM_TIER]: '"addLineItem addLineItem subtotal amount"',
    base: '"addLineItem subtotal amount"',
  },
});

export const invoiceLineItemSubtotalEditable = css({
  ...invoiceLineItemSummaryBase,
  gridTemplateAreas: {
    _print: '"subtotal subtotal subtotal amount ."',
    [LINE_ITEM_TIER]: '"addLineItem addLineItem subtotal amount ."',
    base: '"addLineItem subtotal amount"',
  },
});

export const invoiceLineItemDiscount = css({
  ...invoiceLineItemSummaryBase,
  gridTemplateAreas: {
    _print: '"discountLabel discountLabel discountInput amount"',
    [LINE_ITEM_TIER]: '"discountLabel discountLabel discountInput amount"',
    base: '"discountLabel discountInput amount"',
  },
});

export const invoiceLineItemDiscountEditable = css({
  ...invoiceLineItemSummaryBase,
  gridTemplateAreas: {
    _print: '"discountLabel discountLabel discountLabel discountInput amount"',
    [LINE_ITEM_TIER]: '"discountLabel discountLabel discountInput amount ."',
    base: '"discountLabel discountInput amount"',
  },
});

/** The total sits under the whole table, so it spans every track of it. */
export const invoiceLineItemTotal = css({
  display: "grid",
  gridColumn: "1 / -1",
  gridTemplateColumns: "subgrid",
});
