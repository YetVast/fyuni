"use client";

import * as React from "react";
import { sanitizeReturnTo } from "@/lib/auth/redirect";
import { establishIzuzuSession } from "@/lib/guest-session";
import {
  formatAuthErrorMessage,
  type FyudeeIdentity,
  type PlayerAuthMode,
  type PlayerAuthSessionResponse,
} from "@/types/auth";

const AUTH_URL_EVENT = "fyuni-auth-url-change";

function subscribeToAuthUrl(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  window.addEventListener("popstate", callback);
  window.addEventListener(AUTH_URL_EVENT, callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener(AUTH_URL_EVENT, callback);
  };
}

function getAuthErrorFromUrlSnapshot(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const params = new URLSearchParams(window.location.search);
    return formatAuthErrorMessage(params.get("auth_error"));
  } catch {
    return null;
  }
}

function getServerAuthErrorSnapshot(): string | null {
  return null;
}

function buildAuthorizeHref(returnTo?: string): string {
  const currentPath =
    typeof window !== "undefined" ? `${window.location.pathname}${window.location.search}` : "/";
  const safeTarget = sanitizeReturnTo(returnTo ?? currentPath);
  const relative = `/api/auth/authorize?returnTo=${encodeURIComponent(safeTarget)}`;
  if (typeof window !== "undefined") {
    return new URL(relative, window.location.origin).toString();
  }
  return relative;
}

export interface PlayerAuthContextValue {
  authMode: PlayerAuthMode;
  fyudee: FyudeeIdentity | null;
  csrfToken: string | null;
  authError: string | null;
  isSigningOut: boolean;
  signIn: (returnTo?: string) => void;
  signOut: () => Promise<void>;
  enterAsIzuzu: () => void;
  dismissAuthError: () => void;
  refreshSession: () => Promise<void>;
}

const NOOP_CONTEXT: PlayerAuthContextValue = {
  authMode: "guest",
  fyudee: null,
  csrfToken: null,
  authError: null,
  isSigningOut: false,
  signIn: (returnTo?: string) => {
    if (typeof window !== "undefined") {
      window.location.assign(buildAuthorizeHref(returnTo));
    }
  },
  signOut: async () => {},
  enterAsIzuzu: () => {
    establishIzuzuSession();
  },
  dismissAuthError: () => {},
  refreshSession: async () => {},
};

const PlayerAuthContext = React.createContext<PlayerAuthContextValue>(NOOP_CONTEXT);

export function usePlayerAuth(): PlayerAuthContextValue {
  return React.useContext(PlayerAuthContext);
}

async function fetchPlayerSession(): Promise<{
  authMode: PlayerAuthMode;
  fyudee: FyudeeIdentity | null;
  csrfToken: string | null;
}> {
  try {
    const response = await fetch("/api/auth/session", {
      method: "GET",
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    const payload = (await response.json()) as PlayerAuthSessionResponse;
    if (payload.authenticated && payload.user) {
      return {
        authMode: "authenticated",
        fyudee: payload.user,
        csrfToken: payload.csrfToken,
      };
    }
    return { authMode: "guest", fyudee: null, csrfToken: null };
  } catch {
    // Auth service unavailability must never block izuzu guest play.
    return { authMode: "guest", fyudee: null, csrfToken: null };
  }
}

export interface PlayerAuthProviderProps {
  children: React.ReactNode;
  initialAuthMode?: PlayerAuthMode;
  initialFyudee?: FyudeeIdentity | null;
}

/**
 * Provides optional Yet Vast Auth Fyudee session state alongside izuzu guest access.
 * Never blocks public browsing or gameplay during loading or auth errors.
 */
export function PlayerAuthProvider({
  children,
  initialAuthMode = "loading",
  initialFyudee = null,
}: PlayerAuthProviderProps) {
  const [authMode, setAuthMode] = React.useState<PlayerAuthMode>(initialAuthMode);
  const [fyudee, setFyudee] = React.useState<FyudeeIdentity | null>(initialFyudee);
  const [csrfToken, setCsrfToken] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [dismissedUrlError, setDismissedUrlError] = React.useState(false);
  const [isSigningOut, setIsSigningOut] = React.useState(false);

  const urlAuthError = React.useSyncExternalStore(
    subscribeToAuthUrl,
    getAuthErrorFromUrlSnapshot,
    getServerAuthErrorSnapshot,
  );
  const authError = actionError ?? (dismissedUrlError ? null : urlAuthError);

  const refreshSession = React.useCallback(async () => {
    const next = await fetchPlayerSession();
    setFyudee(next.fyudee);
    setCsrfToken(next.csrfToken);
    setAuthMode(next.authMode);
  }, []);

  React.useEffect(() => {
    if (initialAuthMode !== "loading") {
      return;
    }
    let cancelled = false;
    void fetchPlayerSession().then((next) => {
      if (cancelled) {
        return;
      }
      setFyudee(next.fyudee);
      setCsrfToken(next.csrfToken);
      setAuthMode(next.authMode);
    });
    return () => {
      cancelled = true;
    };
  }, [initialAuthMode]);

  const signIn = React.useCallback((returnTo?: string) => {
    if (typeof window === "undefined") {
      return;
    }
    window.location.assign(buildAuthorizeHref(returnTo));
  }, []);

  const signOut = React.useCallback(async () => {
    setIsSigningOut(true);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (csrfToken) {
        headers["x-fyuni-csrf"] = csrfToken;
      }
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        headers,
      });
      if (!response.ok) {
        setActionError(formatAuthErrorMessage("sign_out_failed"));
        return;
      }
      setFyudee(null);
      setCsrfToken(null);
      setAuthMode("guest");
      setActionError(null);
    } catch {
      setActionError(formatAuthErrorMessage("sign_out_failed"));
    } finally {
      setIsSigningOut(false);
    }
  }, [csrfToken]);

  const enterAsIzuzu = React.useCallback(() => {
    establishIzuzuSession();
  }, []);

  const dismissAuthError = React.useCallback(() => {
    setActionError(null);
    setDismissedUrlError(true);
    if (typeof window !== "undefined") {
      try {
        const url = new URL(window.location.href);
        if (url.searchParams.has("auth_error")) {
          url.searchParams.delete("auth_error");
          window.history.replaceState(
            window.history.state,
            "",
            `${url.pathname}${url.search}${url.hash}`,
          );
        }
        window.dispatchEvent(new Event(AUTH_URL_EVENT));
      } catch {
        // Ignore URL cleanup errors in restricted environments.
      }
    }
  }, []);

  const value = React.useMemo<PlayerAuthContextValue>(
    () => ({
      authMode,
      fyudee,
      csrfToken,
      authError,
      isSigningOut,
      signIn,
      signOut,
      enterAsIzuzu,
      dismissAuthError,
      refreshSession,
    }),
    [
      authMode,
      fyudee,
      csrfToken,
      authError,
      isSigningOut,
      signIn,
      signOut,
      enterAsIzuzu,
      dismissAuthError,
      refreshSession,
    ],
  );

  return <PlayerAuthContext.Provider value={value}>{children}</PlayerAuthContext.Provider>;
}
