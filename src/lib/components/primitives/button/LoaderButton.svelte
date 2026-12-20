<script lang="ts">
  import PendingSwap from "#lib/components/primitives/PendingSwap.svelte";
  import Button, { type ButtonProps } from "./button.svelte";

  type Props = ButtonProps & {
    pending?: boolean;
  };

  let {
    pending = false,
    disabled,
    children,
    type = "submit",
    ...rest
  }: Props = $props();
</script>

<Button
  aria-busy={pending || undefined}
  disabled={pending || disabled}
  {type}
  {...rest}
>
  <PendingSwap {pending}>
    {@render children?.()}
  </PendingSwap>
</Button>
