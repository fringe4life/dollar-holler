import { css } from "#styled-system/css/css.js";
import { cx } from "#styled-system/css/cx.js";
import { grid } from "#styled-system/patterns/index.js";

/**
 * The client list's columns, and the row that sits in them. Same shape as the
 * invoice list: the columns are declared once in `clientTable`, which
 * `PaginatedList` puts on the rows grid, and every row is a `subgrid` item of
 * it. See `#features/invoices/styles.ts` and
 * `docs/adr/0003-list-rows-as-subgrid-items.md`.
 */
const clientColumns = {
  base: "minmax(0, 1fr) max-content",
  "@item-row/xl":
    "max-content minmax(0, 1.15fr) minmax(8rem, 0.9fr) minmax(8rem, 0.9fr)",
} as const;

/** The list's columns. Applied to the rows grid, never to a single row. */
export const clientTable = grid({
  columnGap: { base: "3", "@item-row/xl": "4" },
  gridTemplateColumns: clientColumns,
  inlineSize: "full",
  minInlineSize: "0",
});

/** One row: adopts the list's columns; areas, rhythm and the card's inset. */
export const clientRow = grid({
  alignItems: "center",
  gridColumn: "1 / -1",
  gridTemplateAreas: {
    base: '"clientName status" "received balance" "swipeHint swipeHint" "actions actions"',
    "@item-row/xl":
      '"status clientName received balance" "actions actions actions actions"',
  },
  gridTemplateColumns: "subgrid",
  inlineSize: "full",
  minInlineSize: "0",
  paddingBlock: { base: "3", "@item-row/md": "3.5", "@item-row/xl": "3" },
  paddingInline: { base: "3", "@item-row/xl": "4" },
  rowGap: { base: "2", "@item-row/md": "2.5", "@item-row/xl": "2" },
});

export const clientName = grid({
  color: "foreground",
  fontSize: { base: "lg", "@item-row/md": "2xl", "@item-row/xl": "lg" },
  fontWeight: "black",
  gridArea: "clientName",
  letterSpacing: "tight",
  lineHeight: "tight",
  minInlineSize: "0",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

export const clientStatus = grid({
  gridArea: "status",
  justifyItems: "end",
  "@item-row/xl": { justifyItems: "start" },
});

export const clientReceived = grid({
  alignItems: "baseline",
  columnGap: "1.5",
  display: "flex",
  fontSize: { base: "sm", "@item-row/md": "lg", "@item-row/xl": "md" },
  fontWeight: "bold",
  gridArea: "received",
  minInlineSize: "0",
  whiteSpace: "nowrap",
  // Label only — amount is a second span (money() CVA, #210).
  "& > span:first-child": {
    color: "textMuted",
    fontSize: "2xs",
    fontWeight: "bold",
    letterSpacing: "wider",
    textTransform: "uppercase",
  },
});

export const clientBalance = grid({
  alignItems: "baseline",
  columnGap: "1.5",
  color: "destructive",
  display: "flex",
  fontSize: { base: "sm", "@item-row/md": "lg", "@item-row/xl": "md" },
  fontWeight: "bold",
  gridArea: "balance",
  justifyContent: "end",
  minInlineSize: "0",
  whiteSpace: "nowrap",
  "& > span:first-child": {
    color: "textMuted",
    fontSize: "2xs",
    fontWeight: "bold",
    letterSpacing: "wider",
    textTransform: "uppercase",
  },
  "@item-row/xl": { justifyContent: "start" },
});

export const clientSwipeHint = grid({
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

type ClientState = "active" | "archive";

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
const clientStateSignalBase = css({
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

const clientStateSignalByState = {
  active: css({
    borderColor: "success/45",
    _before: { backgroundColor: "success" },
    _hover: { borderColor: "success" },
    _dark: {
      borderColor: "success/35",
      _hover: { borderColor: "success" },
    },
  }),
  archive: css({
    borderColor: "textMuted/45",
    _before: { backgroundColor: "textMuted" },
    _hover: { borderColor: "textMuted" },
    _dark: {
      borderColor: "textMuted/35",
      _hover: { borderColor: "textMuted" },
    },
  }),
} as const satisfies Record<ClientState, string>;

export function clientStateSignal({ state }: { state: ClientState }) {
  return cx(clientStateSignalBase, clientStateSignalByState[state]);
}
