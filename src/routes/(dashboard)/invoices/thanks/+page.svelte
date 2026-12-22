<script lang="ts">
  import { css } from "#styled-system/css/css.js";
  import { center } from "#styled-system/patterns/index.js";
  import { asset } from "$app/paths";
  import { PRODUCT_NAME, pageTitle } from "#lib/brand.ts";
</script>

<svelte:head>
  <title>{pageTitle("Thank You!")}</title>
  <meta
    content="Payment received. Thank you for using {PRODUCT_NAME} invoices."
    name="description"
  />
</svelte:head>

<div
  class={center({
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat",
    inlineSize: "full",
    backgroundImage: "var(--bg-thankYou)",
    minBlockSize: "full",
  })}
  style:--bg-thankYou={`url(${asset("images/bg-thankYou.svg")})`}
>
  <div>
    <h1
      class={css({
        color: "foreground",
        fontSize: { base: "3xl", sm: "5xl" },
        lineHeight: "none",
        fontWeight: "black",
      })}
    >
      Thank You!
    </h1>
    <p class={css({ color: "foreground", fontSize: { base: "sm", sm: "lg" } })}>
      Your payment has been received!
    </p>
  </div>
</div>
