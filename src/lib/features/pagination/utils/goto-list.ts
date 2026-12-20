import { browser } from "$app/env";
import { goto } from "$app/navigation";
import { withViewTransition } from "#lib/client/view-transition.ts";
import {
  applyListNav,
  nextCanonicalSearch,
  readListQuery,
  type ListNav,
} from "./list-query";
import { rememberListHref } from "./list-return-href";
import { buildListSearchString, type ListPage, visibleListUrl } from "./url";

const listHref = (page: ListPage, nav: ListNav): string => {
  const url = visibleListUrl(page);
  const next = applyListNav(readListQuery(page), nav);
  return `${url.pathname}${buildListSearchString(next, url.searchParams)}`;
};

/** Keep invoice Back/Escape aligned with the shallow-visible list query. */
const rememberVisibleList = (page: ListPage): void => {
  const url = visibleListUrl(page);
  rememberListHref(
    `${url.pathname}${buildListSearchString(readListQuery(page), url.searchParams)}`
  );
};

/** Shallow list navigation. Paging runs the directional view transition. */
export const gotoList = async (page: ListPage, nav: ListNav): Promise<void> => {
  const href = listHref(page, nav);
  rememberListHref(href);
  const update = () => {
    // `page.url.pathname` is already resolved. `resolve()` would prefix base again.
    // eslint-disable-next-line svelte/no-navigation-without-resolve -- visible list URL, not a route id
    return goto(href, { shallow: true });
  };
  if (nav.type === "next" || nav.type === "previous") {
    // The transition is a reading-order move: `forward` slides the new page in
    // from the right whatever direction the cursor walked to get it.
    await withViewTransition({
      types: [nav.type === "next" ? "forward" : "backward"],
      update,
    });
    return;
  }
  if (nav.type === "search") {
    await withViewTransition({ update });
    return;
  }
  await update();
};

/**
 * Quiet `replace` when `q` / `cursor` / `direction` / `limit` are not canonical.
 * The parsed query does not change, so the list request is unchanged.
 */
export const canonicalizeListUrl = (page: ListPage): void => {
  if (!browser) {
    return;
  }
  const url = visibleListUrl(page);
  rememberVisibleList(page);
  const search = nextCanonicalSearch(url);
  if (search === null) {
    return;
  }
  const href = `${url.pathname}${search}`;
  rememberListHref(href);
  // eslint-disable-next-line svelte/no-navigation-without-resolve -- visible list URL, not a route id
  void goto(href, { replace: true, shallow: true });
};
