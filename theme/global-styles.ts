import { defineGlobalStyles } from "@pandacss/dev";

export const globalCss = defineGlobalStyles({
  // Kill row VT names during typed pagination (!important beats inline style:).
  ":active-view-transition-type(forward), :active-view-transition-type(backward)":
    {
      "& [data-swipeable]": {
        viewTransitionName: "none!",
      },
    },
  // Typed pagination VT — document-level; viewTransition() has no types API.
  // animationName refs keep theme keyframes alive under removeUnusedKeyframes.
  ":active-view-transition-type(backward)": {
    "&::view-transition-new(paginated-list-rows)": {
      "--slide-distance": "-60px",
      animationDuration: "enter",
      animationFillMode: "both",
      animationName: "fade-in, slide-in",
    },
    "&::view-transition-old(paginated-list-rows)": {
      "--slide-distance": "calc(100vw + 60px)",
      animationDuration: "quick",
      animationFillMode: "both",
      animationName: "fade-out, slide-out",
    },
  },
  ":active-view-transition-type(forward)": {
    "&::view-transition-new(paginated-list-rows)": {
      "--slide-distance": "calc(100vw + 60px)",
      animationDuration: "enter",
      animationFillMode: "both",
      animationName: "fade-in, slide-in",
    },
    "&::view-transition-old(paginated-list-rows)": {
      "--slide-distance": "-60px",
      animationDuration: "quick",
      animationFillMode: "both",
      animationName: "fade-out, slide-out",
    },
  },
  /*
   * Theme-change VT + gauge arc-fill. Kept under no-preference so:
   * - UA `animation: none !important` on VT pseudos still wins for reduce
   * - `arc-fill` does not exist when reduce is on, so the mask stays at end state
   */
  "@media (prefers-reduced-motion: no-preference)": {
    "@keyframes arc-fill": {
      from: {
        "--arc-sweep": "var(--arc-start, 90deg)",
      },
      to: {
        "--arc-sweep": "var(--arc-end, 360deg)",
      },
    },
    ":active-view-transition-type(theme-change)::view-transition-group(theme)":
      {
        animationDuration: "slow",
        animationFillMode: "both",
        animationTimingFunction: "glide",
      },
    ":active-view-transition-type(theme-change)::view-transition-old(theme)": {
      animation: "none",
      display: "block",
      mixBlendMode: "normal",
    },
    ":active-view-transition-type(theme-change)::view-transition-new(theme)": {
      animationDuration: "slow",
      animationFillMode: "both",
      animationName: "theme-circle-reveal",
      animationTimingFunction: "glide",
      display: "block",
      mixBlendMode: "normal",
    },
  },
  ":active-view-transition-type(theme-change) :where(*)": {
    viewTransitionName: "none!",
  },
  body: {
    backgroundColor: "background",
    color: "foreground",
    fontFamily: "sansserif",
  },
  html: {
    colorScheme: "light dark",
    scrollbarGutter: "stable",
    viewTransitionName: "theme",
    // Attribute on `:root`, or `:has` if `data-theme` is on a descendant.
    "&[data-theme=dark], &:has([data-theme=dark])": {
      colorScheme: "dark",
    },
    "&[data-theme=light], &:has([data-theme=light])": {
      colorScheme: "light",
    },
  },
  "input[type='number']": {
    appearance: "textfield",
  },
  "input[type='number']::-webkit-inner-spin-button": {
    appearance: "none",
    margin: "0",
  },
  "input[type='number']::-webkit-outer-spin-button": {
    appearance: "none",
    margin: "0",
  },
  label: {
    color: "textMuted",
    display: "block",
    fontFamily: "sansserif",
    fontWeight: "bold",
  },
  svg: {
    fill: "currentColor",
  },
});
