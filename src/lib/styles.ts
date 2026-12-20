import { css } from "#styled-system/css/css.js";
import { cx } from "#styled-system/css/cx.js";
import { flex } from "#styled-system/patterns/index.js";

/**
 * Corner system — Panda 2.4 `cornerShape` (CSS `corner-shape`).
 *
 * One superellipse family for every surface that already rounds, stepped by
 * size so the shape reads at each scale instead of being one blanket token. The
 * shape only earns its keep from ~6px up, so 2–4px corners (flag thumbnails,
 * the swipe hint chip) stay plain `round` — this ladder is the whole inventory:
 *
 * - sheet   24px free / square edge   side panel (lg and up)
 * - dialog  16px                      modal dialog
 * - card    12px → 16px hover         rows, summary + error cards, options menu
 * - control  8px → 12px hover, 8px pressed    buttons
 * - field    8px                      input, date shell, select, textarea
 * - action   6px → 8px hover          inline row action buttons
 * - chip     6px                      badges, skeletons
 *
 * The shape scale is the layer scale: the further a surface floats from the
 * page, the softer its corner (sheet 24 → dialog 16 → card 12 → control/field 8
 * → chip 6). One asymmetry is rule-driven, never decorative: a panel pinned to
 * the viewport edge squares the corners that touch that edge.
 *
 * Browsers without `corner-shape` keep the radii and simply draw round corners;
 * print flattens to a hairline `round` corner so invoices stay legible on paper.
 */
export const CORNER_SHAPE = "squircle" as const;

type ArrowDirection = "backward" | "forward";
type ButtonIconKind = "check" | "plus";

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
const directionalArrowBase = css({
  fill: "none",
  flexShrink: 0,
  paddingInline: "0",
  transitionDuration: "quick",
  transitionProperty: "translate",
  // An arrow sliding into a new slot is a value changing position, not a press.
  transitionTimingFunction: "glide",
  _groupDisabled: { translate: "[0 0]" },
});

const directionalArrowByDirection = {
  backward: css({
    _groupActive: { translate: "[-0.25rem 0]" },
    _groupHoverEnabled: { translate: "[-0.25rem 0]" },
  }),
  forward: css({
    _groupActive: { translate: "[0.25rem 0]" },
    _groupHoverEnabled: { translate: "[0.25rem 0]" },
  }),
} as const satisfies Record<ArrowDirection, string>;

export function directionalArrow({ direction }: { direction: ArrowDirection }) {
  return cx(directionalArrowBase, directionalArrowByDirection[direction]);
}

const iconRest = { rotate: "[0deg]", scale: "[1]" } as const;

const buttonIconBase = css({
  display: "inline-block",
  flexShrink: 0,
  transformOrigin: "center",
  transitionDuration: "quick",
  transitionProperty: "rotate, scale",
  // A glyph beat: the same overshoot as a press, kept to the icon and never
  // applied to chrome.
  transitionTimingFunction: "squish",
  _disabled: iconRest,
  _groupDisabled: iconRest,
});

const buttonIconByKind = {
  check: css({
    _active: { rotate: "[-4deg]", scale: "[0.9]" },
    _groupActive: { rotate: "[-4deg]", scale: "[0.9]" },
    _groupHoverEnabled: { rotate: "[4deg]", scale: "[1.1]" },
    _hover: { rotate: "[4deg]", scale: "[1.1]" },
  }),
  plus: css({
    _active: { rotate: "[90deg]", scale: "[0.9]" },
    _groupActive: { rotate: "[90deg]", scale: "[0.9]" },
    _groupHoverEnabled: { rotate: "[90deg]", scale: "[1.1]" },
    _hover: { rotate: "[90deg]", scale: "[1.1]" },
  }),
} as const satisfies Record<ButtonIconKind, string>;

export function buttonIcon({ icon }: { icon: ButtonIconKind }) {
  return cx(buttonIconBase, buttonIconByKind[icon]);
}

export const rowActionRail = css({
  alignItems: "center",
  backgroundColor: "surfaceMuted",
  borderBlockStartColor: "borderSubtle",
  borderBlockStartStyle: "solid",
  borderBlockStartWidth: "1px",
  color: "foreground",
  display: "none",
  gridArea: "actions",
  justifyContent: "space-between",
  minInlineSize: "0",
  paddingBlock: "2",
  paddingInline: { base: "3", "@item-row/xl": "4" },
  "@item-row/md": { display: "flex" },
});

export const rowActionLabel = css({
  color: "textMuted",
  flexShrink: 0,
  fontSize: "2xs",
  fontWeight: "bold",
  letterSpacing: "widest",
  textTransform: "uppercase",
});

export const rowActionButtonGroup = flex({
  align: "center",
  gap: "2",
  justify: "end",
  wrap: "wrap",
});

export const rowSwipeTrigger = css({
  alignItems: "center",
  backgroundColor: "transparent",
  borderRadius: "sm",
  color: "mutedAction",
  cursor: "pointer",
  display: "inline-flex",
  fontSize: "2xs",
  fontWeight: "bold",
  gap: "1",
  letterSpacing: "wider",
  paddingBlock: "1",
  paddingInline: "1",
  textTransform: "uppercase",
  transitionDuration: "tick",
  transitionProperty: "background-color, color, translate",
  transitionTimingFunction: "glide",
  _hover: {
    backgroundColor: "warning/20",
    color: "foreground",
    translate: "[2px 0]",
  },
  _focusVisible: {
    outlineColor: "ring",
    outlineOffset: "2",
    outlineStyle: "solid",
    outlineWidth: 2,
  },
  _active: { translate: "[0 0]" },
  _dark: {
    color: "mutedAction",
    _hover: {
      backgroundColor: "surfaceSecondary",
      color: "success",
      translate: "none",
    },
    _active: { backgroundColor: "success/15", color: "success" },
  },
});

export const rowActionButton = cx(
  // Every row action owns a glyph, so the owner is the group by construction.
  "group",
  css({
    alignItems: "center",
    backgroundColor: "surface",
    borderColor: "borderSubtle",
    borderRadius: "md",
    borderStyle: "solid",
    borderWidth: "1px",
    color: "foreground",
    cornerShape: CORNER_SHAPE,
    cursor: "pointer",
    display: "inline-flex",
    flexDirection: { base: "column", "@item-row/md": "row" },
    flexShrink: 0,
    fontSize: { base: "2xs", "@item-row/md": "sm" },
    fontWeight: "bold",
    gap: { base: "1", "@item-row/md": "1.5" },
    justifyContent: "center",
    minBlockSize: { base: "12", "@item-row/md": "10" },
    minInlineSize: { base: "12", "@item-row/md": "[2.75rem]" },
    paddingBlock: { base: "1", "@item-row/md": "0" },
    paddingInline: { base: "1", "@item-row/md": "2.5" },
    textDecoration: "none",
    transitionDuration: "tick",
    transitionProperty:
      "background-color, border-color, border-radius, box-shadow, color, corner-shape, rotate, translate",
    transitionTimingFunction: "glide",
    _hover: {
      backgroundColor: "warning/20",
      borderColor: "warning/70",
      borderRadius: "lg",
      boxShadow: "colored",
      rotate: "[-0.5deg]",
      translate: "[0 -1px]",
    },
    _focusVisible: {
      outlineColor: "ring",
      outlineOffset: "2",
      outlineStyle: "solid",
      outlineWidth: 2,
    },
    _active: {
      boxShadow: "none",
      translate: "[0 0]",
    },
    _dark: {
      _hover: {
        backgroundColor: "surfaceSecondary",
        borderColor: "ring/70",
        boxShadow: "none",
        rotate: "none",
        translate: "none",
      },
      _active: {
        backgroundColor: "success/15",
        borderColor: "success",
        color: "success",
      },
    },
    _motionReduce: { transitionDuration: "instant" },
  })
);

export const rowActionDangerButton = css({
  color: "destructive",
  _hover: { backgroundColor: "destructive/10", borderColor: "destructive/50" },
  _dark: {
    color: "destructive",
    _hover: {
      backgroundColor: "destructive/15",
      borderColor: "destructive/60",
    },
  },
});

/**
 * The row frame — a list row is one `subgrid` item of its list's column grid.
 *
 * The list declares the columns once, on the rows container (`invoiceTable` /
 * `clientTable`); this spans them and adopts them, so no row can size a column
 * of its own. `position: relative` is what the swipe's revealed layer is placed
 * against; `isolation: isolate` keeps that layer under the front of the row and
 * above the page.
 *
 * It carries no `container-type`: a size-contained subgrid item drops out of
 * its parent's track sizing and every content-sized column collapses to zero
 * (see the ADR). The `item-row` container sits on the list, one level above the
 * rows grid, and the row's width is that container's content box by
 * construction — no inline padding or border is added in between.
 *
 * @see ../../docs/adr/0003-list-rows-as-subgrid-items.md
 */
export const tableRowFrame = css({
  display: "grid",
  gridColumn: "1 / -1",
  gridTemplateColumns: "subgrid",
  inlineSize: "full",
  isolation: "isolate",
  minInlineSize: "0",
  position: "relative",
});

export const tableRowBase = css({
  alignItems: "center",
  backgroundColor: "surface",
  borderColor: "borderSubtle",
  borderRadius: "xl",
  borderStyle: "solid",
  borderWidth: "1px",
  cornerShape: CORNER_SHAPE,
  overflow: "hidden",
  shadow: "tableRow",
  transitionDuration: "tick",
  transitionProperty:
    "background-color, border-color, border-radius, box-shadow, corner-shape",
  transitionTimingFunction: "glide",
  _hover: {
    backgroundColor: "surfaceSecondary",
    borderRadius: "2xl",
    boxShadow: "tableRowHover",
  },
  _focusWithin: {
    borderRadius: "2xl",
    outlineColor: "ring",
    outlineOffset: "2",
    outlineStyle: "solid",
    outlineWidth: "1px",
  },
  _dark: {
    _hover: {
      backgroundColor: "surface",
      boxShadow: "none",
    },
    _focusWithin: { outlineColor: "success" },
  },
  _print: {
    borderRadius: "sm",
    boxShadow: "none",
    cornerShape: "round",
  },
  _motionReduce: { transitionDuration: "instant" },
});
