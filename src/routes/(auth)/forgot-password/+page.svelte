<script lang="ts">
  import ForgotPasswordForm from "#features/auth/components/ForgotPasswordForm.svelte" with {
    wake: "load",
  };
  import { authHeading } from "#features/auth/styles.ts";
  import { PRODUCT_NAME } from "#lib/brand.ts";
</script>

<svelte:head>
  <title>Reset {PRODUCT_NAME} account password</title>
  <meta
    content="Request a password reset email for your {PRODUCT_NAME} invoice account."
    name="description"
  />
</svelte:head>

<h1 class={authHeading}>Forgot Password</h1>

<ForgotPasswordForm />
