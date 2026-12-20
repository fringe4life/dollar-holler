# Dashboard data goes through SvelteKit remotes

Reads and writes for the logged-in app use SvelteKit `query` / `form` / `command` in `src/lib/features/*/*.remote.ts`. Pages `await` queries inside `<svelte:boundary>`. List and detail mutations use `.updates()` on the client.

Elysia, Eden, OpenAPI/Scalar, dashboard CRUD stores, and domain `+page.server.ts` loads are gone. Better Auth HTTP stays at `/api/auth` via `svelteKitHandler` in `src/hooks.server.ts`. Root `+layout.server.ts` still passes `user` for nav/SSR.

Auth on remotes: `requireUser()` for queries, `requireUserMutation()` for writes, both in `src/lib/features/auth/require-user.server.ts` (feature zone — remotes cannot import `src/lib/server/**`). Drizzle helpers stay. Remote callbacks stay `MaybePromise`; Effect is Alchemy IaC and the isolate-cached `getAuth()` service, not the remote contract.

`getAbortSignal()` does not yet reach remote `query` / `command` / `form` ([sveltejs/kit#14502](https://github.com/sveltejs/kit/issues/14502)). `$derived(await query(arg))` is the pattern; UI follows the current derived arg.
