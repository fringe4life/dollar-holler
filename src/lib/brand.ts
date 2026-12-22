/**
 * The product name, in one place.
 *
 * The app had drifted into two display spellings — the shipped domain is
 * `dolla-holla.org`, so the name is "Dolla Holla", and every user-facing
 * string now reads `PRODUCT_NAME` instead of hardcoding it.
 *
 * Kebab-case identifiers are deliberately *not* here: `dollar-holler` names the
 * Worker, the repo, the npm package, the Effect service keys
 * (`dollar-holler/Auth`, `dollar-holler/Env`) and test hosts, while the
 * Cloudflare D1 is `dolla-holla`. Renaming those is an infrastructure
 * migration, not a copy change, so they keep their own spellings.
 *
 * This module must stay dependency-free. `scripts/check-product-name.ts` imports it to
 * hunt for stray literals, and a script cannot pull in `$app/*` or Panda.
 * `src/error.html` cannot import it at all — `svelte-kit sync` compiles that
 * file into a string replacement before Vite exists — so it inlines the literal
 * and the same script asserts the two agree.
 *
 * @see scripts/check-product-name.ts — fails CI on a retired spelling
 */

/** Display name. Renders in titles, prose, alt text and email branding. */
export const PRODUCT_NAME = "Dolla Holla";

/** `<title>` for a named page: `Clients | Dolla Holla`. */
export const pageTitle = (page: string): string => `${page} | ${PRODUCT_NAME}`;
