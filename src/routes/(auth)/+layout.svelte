<script lang="ts">
  import { css } from "#styled-system/css/css.js";
  import { grid, gridItem } from "#styled-system/patterns/index.js";
  import { asset } from "$app/paths";
  import { PRODUCT_NAME } from "#lib/brand.ts";
  import ThemeCookieHydrate from "#lib/theme/ThemeCookieHydrate.svelte" with {
    wake: "load",
  };

  let { children } = $props();
</script>

<ThemeCookieHydrate />

<div
  class={css({
    backgroundColor: "authBackground",
    backgroundRepeat: "no-repeat",
    backgroundSize: "cover",
    backgroundPosition: "center",
    inlineSize: "full",
    minBlockSize: "[100dvh]",
    backgroundImage: { base: "none", md: "[var(--bg-image)]" },
  })}
  style:--bg-image={`url(${asset("images/bg-auth.svg")})`}
>
  <div
    class={grid({
      columns: 12,
      placeContent: "center",
      paddingInline: { base: "4", xl: "0" },
      minBlockSize: "[100dvh]",
      gap: { base: "0", md: "5" },
      gridAutoRows: { base: "min", md: "fr" },
      gridTemplateAreas: {
        base: '"logo logo logo logo logo logo logo logo logo logo logo logo" "form form form form form form form form form form form form"',
        md: '"logo logo logo logo logo logo form form form form form form"',
        lg: '". . logo logo logo logo form form form form . ."',
        xl: '". . . logo logo logo form form form . . ."',
      },
    })}
  >
    <div
      class={gridItem({
        gridArea: "logo",
        paddingBlockStart: "8",
        marginBlock: { md: "auto" },
      })}
    >
      <img
        alt={`${PRODUCT_NAME} logo`}
        class={css({ marginInline: "auto" })}
        src={asset("images/logo.svg")}
      />
    </div>
    <div
      class={gridItem({
        gridArea: "form",
        marginBlock: { md: "auto" },
      })}
    >
      {@render children()}
    </div>
  </div>
</div>
