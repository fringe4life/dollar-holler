<script lang="ts">
  import { css } from "#styled-system/css/css.js";
  import { cx } from "#styled-system/css/cx.js";
  import { center } from "#styled-system/patterns/index.js";
  import { asset } from "$app/paths";
  import {
    routeErrorCopy,
    routeErrorMessage,
    routeErrorTitle,
  } from "#lib/utils/route-error-copy.ts";

  interface Props {
    /** Status Kit reported for this boundary; drives the heading and the copy. */
    status: number;
    /**
     * Message from an expected error, such as a query's
     * `error(404, "Invoice not found")`. Only passed through below 500, because
     * an unknown error's message is never safe to show.
     */
    detail?: string;
    minBlockSize?: string;
  }

  let {
    status,
    detail,
    minBlockSize = css({ minBlockSize: "100dvh" }),
  }: Props = $props();

  const copy = $derived(routeErrorCopy(status));
  const message = $derived(routeErrorMessage(status, detail));
  const title = $derived(routeErrorTitle(status));

  const layoutClass = center({
    backgroundImage: "var(--bg-error)",
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat",
    backgroundSize: "contain",
    inlineSize: "full",
  });

  const headingClass = css({
    color: "foreground",
    fontSize: "5xl",
    fontWeight: "black",
    lineHeight: "none",
    textAlign: "center",
  });

  const subheadingClass = css({
    color: "foreground",
    fontSize: "lg",
    fontWeight: "bold",
    textAlign: "center",
  });

  const messageClass = css({
    color: "foreground",
    fontSize: "lg",
    textAlign: "center",
  });
</script>

<svelte:head>
  <title>{title}</title>
</svelte:head>

<div
  class={cx(layoutClass, minBlockSize)}
  style:--bg-error={`url('${asset("images/bg-error.svg")}')`}
>
  <div>
    <h1 class={headingClass}>{status}</h1>
    <p class={subheadingClass}>{copy.subheading}</p>
    <p class={messageClass}>{message}</p>
  </div>
</div>
