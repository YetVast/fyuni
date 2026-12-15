"use client";

import * as React from "react";
import {
  establishIzuzuSession,
  getExistingIzuzuSession,
  subscribeToIzuzuSession,
  type IzuzuGuestSession,
} from "@/lib/guest-session";

export interface UseIzuzuSessionOptions {
  autoEstablish?: boolean;
}

/**
 * Client hook managing the lightweight browser-session izuzu guest identity.
 * Delays reading sessionStorage until mount so SSR markup stays hydration-safe.
 */
export function useIzuzuSession({ autoEstablish = false }: UseIzuzuSessionOptions = {}) {
  const [session, setSession] = React.useState<IzuzuGuestSession | null>(null);

  React.useEffect(() => {
    const sync = () => {
      setSession(autoEstablish ? establishIzuzuSession() : getExistingIzuzuSession());
    };

    sync();
    return subscribeToIzuzuSession(sync);
  }, [autoEstablish]);

  const enterAsIzuzu = React.useCallback(() => {
    const established = establishIzuzuSession();
    setSession(established);
    return established;
  }, []);

  return { session, enterAsIzuzu };
}
