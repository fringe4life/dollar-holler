<script lang="ts">
  import { css } from "#styled-system/css/css.js";
  import { cx } from "#styled-system/css/cx.js";
  import type { HTMLInputAttributes } from "svelte/elements";
  import { CORNER_SHAPE } from "#lib/styles.ts";

  const inputClass = css({
    _ariaInvalid: {
      borderColor: "destructive",
    },
    _userInvalid: {
      borderColor: "destructive",
    },
    backgroundColor: "surfaceMuted",
    blockSize: { base: "10", lg: "14" },
    borderColor: "border",
    borderRadius: "lg",
    borderWidth: 2,
    cornerShape: CORNER_SHAPE,
    fontFamily: "sansserif",
    inlineSize: "full",
    minInlineSize: "0",
    paddingInline: "4",
  });

  const dateInputClass = css({
    "&[type='date']": {
      backgroundColor: "transparent",
      blockSize: "full",
      borderWidth: 0,
      minInlineSize: "0",
      paddingInline: "0",
    },
  });

  const dateInputShell = css({
    // One :has so aria-invalid (remote forms) and :user-invalid share a rule.
    "&:has(:is(:user-invalid, [aria-invalid='true']))": {
      borderColor: "destructive",
    },
    alignItems: "center",
    backgroundColor: "surfaceMuted",
    blockSize: { base: "10", lg: "14" },
    borderColor: "border",
    borderRadius: "lg",
    borderWidth: 2,
    cornerShape: CORNER_SHAPE,
    display: "flex",
    inlineSize: "full",
    minInlineSize: "0",
    paddingInline: "4",
  });

  let {
    class: className = "",
    type,
    value = $bindable(),
    ...rest
  }: Omit<HTMLInputAttributes, "class"> & { class?: string } = $props();
</script>

<!--
  Prefer spreading caller attrs after class. When used with remote form
  `.as()`, `value`/`name`/`type` come from props (including $bindable value).
  Avoid binding when parent only spreads read-only field attrs: value still
  flows through $bindable from the `value` prop.

  Date inputs use a wrapper so iOS Safari does not calculate width:100% from
  the native control's padded box. The input keeps its native calendar UI.
-->
{#if type === "date"}
  <div class={cx(dateInputShell, className)}>
    <input class={cx(inputClass, dateInputClass)} {...rest} {type} bind:value />
  </div>
{:else}
  <input class={cx(inputClass, className)} {...rest} {type} bind:value />
{/if}
