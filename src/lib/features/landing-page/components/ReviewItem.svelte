<script lang="ts">
  import { css } from "#styled-system/css/css.js";
  import { cx } from "#styled-system/css/cx.js";
  import type { reviews } from "#features/landing-page/constants/reviews.ts";

  interface Props {
    review: (typeof reviews)[number];
  }

  let { review }: Props = $props();

  const reviewRevealClass = css({
    borderRadius: "[26px 9px 24px 9px]",
    boxShadow: "lg",
    display: "flex",
    flexDirection: "column",
    inlineSize: "full",
    justifyContent: "space-between",
    minBlockSize: { base: "[12rem]", md: "[14rem]" },
    padding: { base: "5", md: "7" },
    transitionDuration: "quick",
    transitionProperty: "translate, rotate",
    transitionTimingFunction: "glide",
    _hover: { translate: "[0 -2px]" },
    _supportsViewTimeline: {
      "--rotate-distance": {
        _even: "-1deg",
        _odd: "1deg",
      },
      "--slide-distance": {
        _even: "var(--spacing-6)",
        _odd: "calc(var(--spacing-6) * -1)",
      },
      animationFillMode: "both",
      animationName: "[fade-in, slide-in, rotate-reveal]",
      animationRange:
        "entry 0% entry 100%, entry 0% entry 100%, entry 0% entry 100%",
      animationTimeline: "view(block), view(block), view(block)",
      // A scroll-driven reveal reports progress, it does not perform a gesture:
      // the curve is linear, so the reveal is exactly where the scroll is.
      animationTimingFunction: "linear",
    },
    _motionReduce: {
      animation: "[none]",
      transitionDuration: "instant",
    },
  });

  const quoteClass = css({
    color: "foreground",
    fontFamily: "sansserif",
    fontSize: { base: "xl", md: "2xl" },
    fontWeight: "bold",
    letterSpacing: "tight",
    lineHeight: "snug",
    margin: "0",
  });

  const bylineClass = css({
    color: "textMuted",
    fontSize: "sm",
    fontWeight: "bold",
    marginBlockStart: "5",
  });
</script>

<figure class={cx(reviewRevealClass, review.surface, review.rotate)}>
  <blockquote class={quoteClass}>“{review.quote}”</blockquote>
  <figcaption class={bylineClass}>{review.name} · {review.role}</figcaption>
</figure>
