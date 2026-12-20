<script lang="ts">
  import { css } from "#styled-system/css/css.js";
  import Skeleton from "#lib/components/primitives/skeleton/skeleton.svelte";
</script>

<Skeleton
  class={css({ aspectRatio: "[2/1]", inlineSize: "20", rounded: "sm" })}
/>
