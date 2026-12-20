/**
 * Matches `containers.md` for the `item-row` container (`28rem`).
 *
 * The container is the list, not the row — a row is a `subgrid` item and cannot
 * carry `container-type` without dropping out of its parent's track sizing (see
 * ADR 0003). The rows grid adds no inline padding or border between the two, so
 * the row's width, which the swipe measures, is that container's content box
 * and this constant and `@item-row/md` decide the same thing.
 */
const ITEM_ROW_MD_REM = 28;

export function getItemRowMdBreakpointPx(
  root: HTMLElement = document.documentElement
): number {
  const fontSize = Number.parseFloat(getComputedStyle(root).fontSize);
  return ITEM_ROW_MD_REM * (Number.isFinite(fontSize) ? fontSize : 16);
}
