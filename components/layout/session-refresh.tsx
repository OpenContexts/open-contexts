"use client";

import { useEffect } from "react";
import { authClient } from "@/lib/auth/client";

const KEY = "session-refreshed";

/**
 * Renews the session cookie and the account data cached in it (session.cookieCache in lib/auth/index.tsx). Pages are
 * rendered on the server, where cookies cannot be set, so this asks Better Auth's own endpoint instead: once per
 * browser tab, which also keeps the session from running out, and on every page while the cookie is out of date
 * (`force`, CurrentUser.readFresh). Renders nothing.
 */
export function SessionRefresh({ force }: { force: boolean }) {
  useEffect(() => {
    try {
      if (!force && sessionStorage.getItem(KEY)) return;
      sessionStorage.setItem(KEY, "1");
    } catch {
      // No sessionStorage (private mode, blocked site data): renew anyway.
    }
    authClient.getSession({ query: { disableCookieCache: true } }).catch(() => {});
  }, [force]);
  return null;
}
