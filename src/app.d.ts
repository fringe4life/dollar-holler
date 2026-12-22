import type { SessionUser } from "#features/auth/session-user.ts";
import type { Maybe } from "#lib/types.ts";
import type { StoredTheme } from "#lib/theme/schema.ts";

declare global {
  // biome-ignore lint/style/noNamespace: svelte-kit
  namespace App {
    // interface Error {}
    interface Platform {
      env: import("../alchemy.run.ts").WebsiteEnv;
    }
    interface Locals {
      user: Maybe<SessionUser>;
    }
    interface PageData {
      theme: StoredTheme | null;
      user: Maybe<SessionUser>;
    }
    // interface PageState {}
  }
}

export {};
