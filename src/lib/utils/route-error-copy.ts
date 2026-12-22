import { PRODUCT_NAME } from "#lib/brand.ts";

export type RouteErrorCopy = {
  /** Bold line under the status numeral. */
  subheading: string;
  /** Body sentence. */
  message: string;
  /** Noun phrase used in `<title>`. */
  label: string;
  /** Offer a "Log in" action; set when the session is what failed. */
  signIn: boolean;
};

const NOT_FOUND: RouteErrorCopy = {
  label: "Not found",
  message: "We can't find the page you're looking for.",
  signIn: false,
  subheading: "Sorry",
};

const SIGNED_OUT: RouteErrorCopy = {
  label: "Signed out",
  message: "Your session ended. Log in again to continue.",
  signIn: true,
  subheading: "Signed out",
};

const SERVER_ERROR: RouteErrorCopy = {
  label: "Something went wrong",
  message:
    "Something failed on our side. Reloading the page usually clears it.",
  signIn: false,
  subheading: "Sorry",
};

const OTHER: RouteErrorCopy = {
  label: "Error",
  message: "That request didn't work. Reloading the page usually clears it.",
  signIn: false,
  subheading: "Sorry",
};

/**
 * Copy for an error boundary, chosen from the status Kit reported.
 *
 * `+error.svelte` is not a 404 page, even though most visits to it are. Kit
 * also routes 400 (malformed URI), 401 (`requireUser` throwing `error(401)`),
 * and 500 (a page throwing while rendering, or a load throwing in a branch with
 * no closer boundary) through the same component — see
 * `@sveltejs/kit/src/runtime/server/page/index.js`. The copy follows the status
 * so a 500 stops telling people the page does not exist.
 */
export const routeErrorCopy = (status: number): RouteErrorCopy => {
  if (status === 404) {
    return NOT_FOUND;
  }

  if (status === 401 || status === 403) {
    return SIGNED_OUT;
  }

  if (status >= 500) {
    return SERVER_ERROR;
  }

  return OTHER;
};

/** `<title>` for an error boundary: `Not found | Dolla Holla`. */
export const routeErrorTitle = (status: number): string =>
  `${routeErrorCopy(status).label} | ${PRODUCT_NAME}`;

/**
 * Body text shown on the error page. Expected 4xx details (e.g. "Invoice not
 * found") win; 401/403 keep the signed-out sentence so Kit's "Unauthorized"
 * does not leak through.
 */
export const routeErrorMessage = (
  status: number,
  detail: string | undefined
): string => {
  const copy = routeErrorCopy(status);
  if (status >= 500 || status === 401 || status === 403) {
    return copy.message;
  }
  return detail ? detail : copy.message;
};
