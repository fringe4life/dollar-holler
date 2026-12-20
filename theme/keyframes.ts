import { defineKeyframes } from "@pandacss/dev";

export const keyframes = defineKeyframes({
  // `animations.spin` / `animations.pulse` name these; the preset used to
  // supply them, and without the preset the tokens would reference nothing.
  pulse: {
    "0%, 100%": { opacity: "1" },
    "50%": { opacity: "0.5" },
  },
  spin: {
    from: { transform: "rotate(0deg)" },
    to: { transform: "rotate(360deg)" },
  },
  "fade-in": {
    from: {
      opacity: "0",
    },
  },
  "fade-out": {
    to: {
      opacity: "0",
    },
  },
  "rotate-reveal": {
    "0%": {
      rotate: "var(--rotate-distance)",
    },
    "50%": {
      rotate: "0deg",
    },
    "100%": {
      rotate: "calc(var(--rotate-distance) * -1)",
    },
  },
  "slide-down": {
    to: {
      translate: "0 var(--slide-distance)",
    },
  },
  "slide-in": {
    from: {
      translate: "var(--slide-distance) 0",
    },
  },
  "slide-out": {
    to: {
      translate: "var(--slide-distance) 0",
    },
  },
  "slide-out-reverse": {
    to: {
      translate: "calc(var(--slide-distance) * -1) 0",
    },
  },
  "slide-up": {
    from: {
      translate: "0 var(--slide-distance)",
    },
  },
  "theme-circle-reveal": {
    from: {
      clipPath: "circle(0 at 100% 0)",
    },
    to: {
      clipPath: "circle(150vmax at 100% 0)",
    },
  },
});
