import { css } from "#styled-system/css/css.js";
import { cx } from "#styled-system/css/cx.js";
import { grid } from "#styled-system/patterns/index.js";

/**
 * The invoice list's columns, and the row that sits in them.
 *
 * The columns are declared once, in `invoiceTable`, which `PaginatedList` puts
 * on the rows grid; every `InvoiceRow` is a `subgrid` item of that grid
 * (`tableRowFrame`) and `invoiceRow` gives it the areas to place its cells in.
 * One template, so no row can disagree with its neighbours about a column — and
 * because the tracks are shared, the content-sized ones stop drifting: the
 * status track is `max-content`, and a shared `max-content` track is the widest
 * value across every row, so "Active" and "Archived" end on the same edge.
 *
 * The card's horizontal inset stays on the row (`paddingInline`): a subgrid's
 * own padding is added to the first and last tracks it spans, and every row
 * carries the same padding, so the inset lands in the shared edge columns
 * rather than shifting them.
 *
 * @see docs/adr/0003-list-rows-as-subgrid-items.md
 */
const invoiceColumns = {
  base: "minmax(0, 1fr) max-content",
  "@item-row/xl": "max-content 12ch 12ch minmax(0, 1fr) max-content",
} as const;

/** The list's columns. Applied to the rows grid, never to a single row. */
export const invoiceTable = grid({
  columnGap: { base: "3", "@item-row/xl": "4" },
  gridTemplateColumns: invoiceColumns,
  inlineSize: "full",
  minInlineSize: "0",
});

/** One row: adopts the list's columns; areas, rhythm and the card's inset. */
export const invoiceRow = grid({
  alignItems: "center",
  gridColumn: "1 / -1",
  gridTemplateAreas: {
    base: '"invoicenumber amount" "clientName amount" "duedate status" "swipeHint swipeHint" "actions actions"',
    "@item-row/xl":
      '"status duedate invoicenumber clientName amount" "actions actions actions actions actions"',
  },
  gridTemplateColumns: "subgrid",
  inlineSize: "full",
  minInlineSize: "0",
  paddingBlock: { base: "3", "@item-row/md": "3.5", "@item-row/xl": "3" },
  paddingInline: { base: "3", "@item-row/xl": "4" },
  rowGap: { base: "1", "@item-row/md": "2", "@item-row/xl": "2" },
});

export const invoiceIdentity = grid({
  alignContent: "center",
  gap: "0.5",
  gridArea: "invoicenumber",
  minInlineSize: "0",
});

export const invoiceNumber = grid({
  color: "textMuted",
  fontSize: "xs",
  fontVariantNumeric: "tabular-nums",
  fontWeight: "semibold",
  letterSpacing: "wide",
  lineHeight: "tight",
  minInlineSize: "0",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  "@item-row/xl": {
    fontSize: "sm",
  },
});

export const invoiceClientName = grid({
  color: "foreground",
  fontSize: { base: "lg", "@item-row/md": "xl", "@item-row/xl": "lg" },
  fontWeight: "black",
  gridArea: "clientName",
  letterSpacing: "tight",
  lineHeight: "tight",
  minInlineSize: "0",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

export const invoiceDueDate = grid({
  alignItems: "baseline",
  color: "textMuted",
  columnGap: "1.5",
  display: "flex",
  fontSize: "sm",
  fontVariantNumeric: "tabular-nums",
  gridArea: "duedate",
  minInlineSize: "0",
  whiteSpace: "nowrap",
  "& span": {
    color: "textMuted",
    fontSize: "2xs",
    fontWeight: "bold",
    letterSpacing: "wider",
    textTransform: "uppercase",
  },
  "@item-row/xl": {
    alignItems: "flex-start",
    flexDirection: "column",
    fontSize: "sm",
    gap: "0.5",
  },
});

export const invoiceAmount = grid({
  color: "foreground",
  fontSize: { base: "2xl", "@item-row/md": "3xl", "@item-row/xl": "xl" },
  fontWeight: "black",
  gridArea: "amount",
  justifyItems: "end",
  letterSpacing: "tight",
  lineHeight: "none",
  whiteSpace: "nowrap",
});

export const invoiceStatus = grid({
  gridArea: "status",
  justifyItems: "end",
  "@item-row/xl": { justifyItems: "start" },
});

export const invoiceSwipeHint = grid({
  alignItems: "center",
  borderBlockStartColor: "borderSubtle",
  borderBlockStartStyle: "dashed",
  borderBlockStartWidth: "1px",
  color: "mutedAction",
  display: "flex",
  fontSize: "2xs",
  fontWeight: "bold",
  gridArea: "swipeHint",
  justifyContent: "space-between",
  letterSpacing: "wider",
  minInlineSize: "0",
  paddingBlockStart: "1.5",
  textTransform: "uppercase",
  "@item-row/md": { display: "none" },
});

type InvoiceState = "draft" | "late" | "paid" | "sent";

/**
 * Workaround: top-level `css()` maps instead of `cva` so hashed class names do
 * not force the full recipe runtime into the client bundle.
 *
 * @remarks
 * Still required on `@pandacss/vite@2.5.0` / `@pandacss/dev@2.5.0` with
 * `hash: true`. Drop when Panda folds hashed local `cva`/`sva` to string
 * lookups; re-verify no client chunk with `compoundVariants` / `__cva__`
 * after clean build.
 *
 * @see https://github.com/chakra-ui/panda/issues/3853 — related transform diagnostics
 * @see https://github.com/fringe4life/van-life/issues/471 — established pattern
 * @see https://github.com/fringe4life/dollar-holler/issues/109 — tracking
 */
const invoiceStateSignalBase = css({
  isolation: "isolate",
  position: "relative",
  borderColor: "borderSubtle",
  _before: {
    clipPath: "polygon(0 0, 100% 0, 100% 100%)",
    content: '""',
    height: "3",
    insetBlockStart: "0",
    insetInlineEnd: "0",
    position: "absolute",
    width: "3",
    zIndex: 1,
  },
});

const invoiceStateSignalByState = {
  draft: css({
    borderColor: "statusDraft/50",
    _before: { backgroundColor: "statusDraft" },
    _hover: { borderColor: "statusDraft" },
    _dark: {
      borderColor: "statusDraft/45",
      _hover: { borderColor: "statusDraft" },
    },
  }),
  late: css({
    borderColor: "statusLate/50",
    _before: { backgroundColor: "statusLate" },
    _hover: { borderColor: "statusLate" },
    _dark: {
      borderColor: "statusLate/45",
      _hover: { borderColor: "statusLate" },
    },
  }),
  paid: css({
    borderColor: "statusPaid/50",
    _before: { backgroundColor: "statusPaid" },
    _hover: { borderColor: "statusPaid" },
    _dark: {
      borderColor: "statusPaid/45",
      _hover: { borderColor: "statusPaid" },
    },
  }),
  sent: css({
    borderColor: "statusSent/50",
    _before: { backgroundColor: "statusSent" },
    _hover: { borderColor: "statusSent" },
    _dark: {
      borderColor: "statusSent/45",
      _hover: { borderColor: "statusSent" },
    },
  }),
} as const satisfies Record<InvoiceState, string>;

export function invoiceStateSignal({ state }: { state: InvoiceState }) {
  return cx(invoiceStateSignalBase, invoiceStateSignalByState[state]);
}
