"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { useAuth } from "@/components/auth/auth-provider";
import { clearAccessToken, setSessionExpiredHandler } from "@/lib/api/client";
import { queryClient } from "@/lib/api/query-client";
import { authClient } from "@/lib/auth-client";
import { isProtectedPath } from "@/lib/routes";

let ending = false;

/** The auth server says the session is over: clear it here and sign in again. */
async function endSession() {
  if (ending) return;
  ending = true;
  clearAccessToken();
  // Also removes the stale session cookie, which proxy.ts would otherwise trust.
  await authClient.signOut().catch(() => {});
  const { pathname, search } = window.location;
  if (isProtectedPath(pathname)) {
    // A full load on purpose: nothing of the ended session may stay in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/sign-in?callbackURL=${encodeURIComponent(pathname + search)}`);
  }
  ending = false;
}

export function Providers({ children }: { children: ReactNode }) {
  const { user, isLoaded } = useAuth();
  const userId = typeof user?.id === "string" ? user.id : null;
  const previous = useRef<string | null>(null);

  useEffect(() => {
    setSessionExpiredHandler(() => void endSession());
    return () => setSessionExpiredHandler(null);
  }, []);

  // Another account (or none) now: nothing cached belongs to it.
  useEffect(() => {
    if (!isLoaded) return;
    if (previous.current && previous.current !== userId) {
      clearAccessToken();
      queryClient.clear();
    }
    previous.current = userId;
  }, [isLoaded, userId]);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
