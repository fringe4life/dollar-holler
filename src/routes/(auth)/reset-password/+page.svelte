<script lang="ts">
  import ResetPasswordForm from "#features/auth/components/ResetPasswordForm.svelte" with {
    wake: "load",
  };
  import { authHeading } from "#features/auth/styles.ts";
  import { PRODUCT_NAME } from "#lib/brand.ts";

  let { data } = $props();
</script>

<svelte:head>
  <title>Choose a new {PRODUCT_NAME} password</title>
  <meta
    content="Set a new password for your {PRODUCT_NAME} account using the reset link from your email."
    name="description"
  />
</svelte:head>

<h1 class={authHeading}>Reset my Password</h1>

<ResetPasswordForm token={data.token} />
