<script lang="ts">
  import { css } from "#styled-system/css/css.js";
  import { cx } from "#styled-system/css/cx.js";
  import { cq, gridItem } from "#styled-system/patterns/index.js";
  import { afterNavigate } from "$app/navigation";
  import { asset, resolve } from "$app/paths";
  import { page } from "$app/state";
  import { PRODUCT_NAME } from "#lib/brand.ts";
  import PendingSwap from "#lib/components/primitives/PendingSwap.svelte";
  import { getToast } from "#lib/components/patterns/toast/toaster.svelte.ts";
  import ThemeControl from "#lib/components/patterns/ThemeControl.svelte";
  import { logout } from "#features/auth/auth.remote.ts";
  import { isActive } from "#lib/utils/is-active.ts";
  import NavbarItem from "./NavbarItem.svelte";
  import NavbarMenuButton from "./NavbarMenuButton.svelte";
  import { navItemControlClass, navItemLiClass } from "./nav-item-styles";

  const toast = getToast();
  const NAVIGATION_ID = "primary-navigation";

  const navItems = [
    { href: resolve("invoices"), title: "Invoices" },
    { href: resolve("clients"), title: "Clients" },
    { href: resolve("settings"), title: "Settings" },
  ];
  const path = $derived(page.url.pathname);
  // Sign-out is the one remote call the drawer has to sit through, so it owns a
  // visible pending state: the label is swapped for the spinner in place.
  const logoutPending = $derived(logout.pending > 0);

  let navElement: HTMLElement | undefined;

  const handleNavClick = (event: MouseEvent) => {
    if (!(event.target instanceof Element)) {
      return;
    }

    const link = event.target.closest("a");
    if (
      !link ||
      !navElement?.contains(link) ||
      !navElement.matches(":popover-open")
    ) {
      return;
    }

    navElement.hidePopover();
  };

  afterNavigate(() => navElement?.hidePopover());

  /**
   * Workaround: remote `form()` redirects use Kit `_goto` and ignore
   * `data-sveltekit-reload` on the form. Auth is prerendered `csr = false`
   * ogygia; SPA from the dashboard leaves the login island dead until a hard
   * refresh. Mirror the logo link (`data-sveltekit-reload`) then force a
   * native replace after a successful logout.
   *
   * @remarks
   * Still required on `@sveltejs/kit@3.4.1` + `ogygia@0.16.3`.
   * Drop when remote redirects honor `data-sveltekit-reload`; re-verify
   * logout → login without a manual refresh.
   *
   * @see https://github.com/sveltejs/kit/issues/14802 — open: adjacent, remote form state after nav
   * @see https://ogygiajs.dev/docs/data-state/remote-functions — ogygia treats invalidateAll as a soft seed refresh (no island remount)
   * @see https://github.com/fringe4life/dollar-holler/issues/309 — tracking
   */
  const submitLogout: Parameters<typeof logout.enhance>[0] = async (form) => {
    if (!(await form.submit())) {
      toast.error("Logout failed");
      return;
    }
    location.replace(resolve("login"));
  };

  const navLayer = css({
    blockSize: "[100dvh]",
    display: { base: "none", md: "flex" },
    inlineSize: "full",
    inset: "0",
    isolation: "isolate",
    margin: "0",
    maxBlockSize: "none",
    maxInlineSize: "none",
    padding: "0",
    position: { base: "fixed", md: "sticky" },
    transitionBehavior: "allow-discrete",
    transitionDuration: "tick",
    transitionProperty: "display, overlay",
    zIndex: 9999,

    _open: { display: "flex" },
    "&:popover-open > div": {
      translate: { base: "[0 0]", md: "[0 0]" },
      _starting: {
        translate: { base: "[-100% 0]", md: "[0 0]" },
      },
    },
    "&:not(:popover-open) > button > span": {
      rotate: "[0deg]",
      _after: { rotate: "[0deg]", translate: "[0 5px]" },
      _before: { opacity: 1, translate: "[0 -10px]" },
    },
  });

  const navDrawer = css({
    alignItems: "center",
    backgroundColor: "navigationSurface",
    blockSize: "[100dvh]",
    color: "navigationForeground",
    display: "flex",
    flexDirection: "column",
    inlineSize: "full",
    inset: "0",
    minBlockSize: "0",
    overflowY: "auto",
    overscrollBehavior: "contain",
    scrollbar: "hidden",
    position: "absolute",
    textAlign: "center",
    translate: { base: "[-100% 0]", md: "[0 0]" },
    transitionDuration: "quick",
    transitionProperty: "translate",
    transitionTimingFunction: "glide",
    zIndex: 0,
  });
</script>

<svelte:document onclick={handleNavClick} />

<header class={cx(gridItem({ gridArea: "nav", zIndex: 20 }), cq())}>
  <!-- mobile nav control -->
  <NavbarMenuButton
    aria-label="Open navigation"
    command="toggle-popover"
    commandfor={NAVIGATION_ID}
    state="open"
  />
  <nav
    bind:this={navElement}
    class={navLayer}
    id={NAVIGATION_ID}
    popover="auto"
  >
    <!-- The close control is in the top layer, outside the translated drawer. -->
    <NavbarMenuButton
      aria-label="Close navigation"
      command="hide-popover"
      commandfor={NAVIGATION_ID}
      state="close"
    />
    <div class={navDrawer}>
      <div class={css({ marginBlock: "10", marginBlockEnd: "[24]" })}>
        <a data-sveltekit-reload href={resolve("/")}>
          <img
            alt={`${PRODUCT_NAME} logo`}
            class={css({ marginInline: "auto", zIndex: 0 })}
            src={asset("images/logo.svg")}
          />
        </a>
      </div>
      <ul
        class={cx(
          "group",
          css({
            fontSize: { base: "xl", "@/xs": "2xl" },
            fontWeight: { base: "medium", "@/xs": "semibold" },
            listStyle: "none",
          })
        )}
      >
        {#each navItems as { href, title } (title)}
          <NavbarItem {href} isActive={isActive(href, path)} {title} />
        {/each}
        <li class={navItemLiClass}>
          <form
            {...logout.enhance(submitLogout)}
            data-sveltekit-reload
            data-sveltekit-replacestate
          >
            <button
              aria-busy={logoutPending || undefined}
              class={navItemControlClass}
              disabled={logoutPending}
              type="submit"
            >
              <PendingSwap pending={logoutPending}>Logout</PendingSwap>
            </button>
          </form>
        </li>
      </ul>
      <div
        class={css({
          inlineSize: "[calc(100% - 3rem)]",
          marginBlockStart: "auto",
          maxInlineSize: "72",
          paddingBlockEnd: "8",
        })}
      >
        <ThemeControl />
      </div>
    </div>
  </nav>
</header>
