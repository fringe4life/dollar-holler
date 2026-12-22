<script lang="ts">
  import AuthEntryGuard from "#features/auth/components/AuthEntryGuard.svelte" with {
    render: "deferred",
  };
  import LoginForm from "#features/auth/components/LoginForm.svelte" with {
    wake: "load",
  };
  import { authHeading } from "#features/auth/styles.ts";
  import { PRODUCT_NAME } from "#lib/brand.ts";
</script>

<svelte:head>
  <title>Log in to {PRODUCT_NAME} invoices</title>
  <meta
    content="Sign in to {PRODUCT_NAME} to create invoices, track payments, and manage your clients."
    name="description"
  />
</svelte:head>

<AuthEntryGuard />

<h1 class={authHeading}>Login</h1>

<LoginForm />
