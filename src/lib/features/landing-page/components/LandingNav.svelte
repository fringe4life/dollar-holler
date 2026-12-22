<script lang="ts">
  import { css } from "#styled-system/css/css.js";
  import { cx } from "#styled-system/css/cx.js";
  import { keyframes } from "#styled-system/css/keyframes.js";
  import { between, hstack, square } from "#styled-system/patterns/index.js";
  import { asset, resolve } from "$app/paths";
  import { PRODUCT_NAME } from "#lib/brand.ts";
  import Button from "#lib/components/primitives/button/button.svelte";
  import LogIn from "#lib/components/primitives/icons/LogIn.svelte";
  import UserPlus from "#lib/components/primitives/icons/UserPlus.svelte";
  import LandingNavSession from "#features/landing-page/components/LandingNavSession.svelte" with {
    render: "deferred",
  };
  import LandingThemeControl from "#features/landing-page/components/LandingThemeControl.svelte" with {
    wake: "load",
  };

  const navSolidify = keyframes({
    from: {
      backdropFilter: "[blur(0)]",
      backgroundColor: "transparent",
      boxShadow: "none",
    },
    to: {
      backdropFilter: "[blur(4px)]",
      // Same opacity path as `_notSupportsScroll` (`background/95` → color-mix).
      backgroundColor: "background/95",
      boxShadow: "xs",
    },
  });

  const landingNav = css({
    backdropFilter: "auto",
    insetBlockStart: "0",
    position: "sticky",
    zIndex: "50",
    _notSupportsScroll: {
      backgroundColor: "background/95",
      backdropFilter: "[blur(8px)]",
      shadow: "xs",
    },
    _supportsScroll: {
      animationFillMode: "both",
      animationName: `[${navSolidify}]`,
      animationRange: "0px 80px",
      animationTimeline: "scroll()",
      animationTimingFunction: "linear",
    },
  });

  const navInner = between({
    marginInline: "auto",
    maxInlineSize: "6xl",
    paddingBlock: "3",
    paddingInline: { base: "5", md: "[1.5rem]" },
  });

  const brandClass = hstack({
    flexShrink: 0,
    gap: { base: "2", md: "2.5" },
  });

  const brandNameClass = css({
    color: "foreground",
    display: { base: "none", sm: "inline" },
    fontFamily: "sansserif",
    fontSize: "xl",
    fontWeight: "black",
    letterSpacing: "tight",
  });

  const navLinksClass = hstack({
    color: "textMuted",
    display: { base: "none", lg: "flex" },
    fontSize: "sm",
    fontWeight: "semibold",
    gap: "7",
    _hover: { color: "primary" },
  });

  const navLinkClass = css({
    color: "textMuted",
    transitionDuration: "tick",
    transitionProperty: "color",
    _hover: { color: "primary" },
    _focusVisible: {
      outlineColor: "ring",
      outlineOffset: "3",
      outlineStyle: "solid",
      outlineWidth: 2,
    },
  });

  const landingActions = hstack({ gap: { base: "2", md: "3" } });

  const landingActionButton = css({
    gap: { base: "1.5", md: "2" },
    minBlockSize: { base: "10", md: "auto" },
    minInlineSize: { base: "10", md: "auto" },
    paddingBlock: { base: "2.5", md: "2" },
    paddingInline: { base: "2.5", md: "5" },
  });

  const landingActionIcon = css({ flexShrink: 0 });

  const landingActionLabel = css({ display: { base: "none", md: "inline" } });

  const landingModeSelect = css({
    color: "foreground",
    inlineSize: "fit-content",
  });
</script>

<nav aria-label="Main navigation" class={landingNav}>
  <div class={navInner}>
    <a aria-label="{PRODUCT_NAME} home" class={brandClass} href={resolve("/")}>
      <img
        alt=""
        class={square({ size: "8" })}
        src={asset("images/logo.svg")}
      />
      <span class={brandNameClass}>{PRODUCT_NAME}</span>
    </a>

    <div class={navLinksClass}>
      <a class={navLinkClass} href="#features">Made simple</a>
      <a class={navLinkClass} href="#reviews">Little notes</a>
    </div>

    <div class={landingActions}>
      <div class={landingModeSelect}>
        <LandingThemeControl />
      </div>
      <LandingNavSession>
        {#snippet ogygiaFallback()}
          <div class={landingActions}>
            <Button
              aria-label="Log in"
              class={cx("group", landingActionButton)}
              href={resolve("login")}
              size="default"
              variant="outline"
            >
              <LogIn aria-hidden="true" class={landingActionIcon} size={18} />
              <span class={landingActionLabel}>Log in</span>
            </Button>
            <Button
              aria-label="Sign up free"
              class={cx("group", landingActionButton)}
              href={resolve("signup")}
              size="default"
              variant="default"
            >
              <UserPlus
                aria-hidden="true"
                class={landingActionIcon}
                size={18}
              />
              <span class={landingActionLabel}>Sign Up Free</span>
            </Button>
          </div>
        {/snippet}
      </LandingNavSession>
    </div>
  </div>
</nav>
