import { z } from "zod";

export const GUEST_SESSION_STORAGE_KEY = "fyuni.izuzu.session";
const GUEST_SESSION_EVENT = "fyuni-izuzu-session-change";

/**
 * Ephemeral browser-session identity for an unauthenticated izuzu guest.
 * Explicitly marked session-only so it is never confused with a persisted player account.
 */
export const IzuzuGuestSessionSchema = z.object({
  sessionId: z.string().min(8),
  displayName: z.literal("izuzu"),
  persistenceScope: z.literal("session-only"),
  createdAt: z.string().min(1),
});

export type IzuzuGuestSession = z.infer<typeof IzuzuGuestSessionSchema>;

let memoryFallbackSession: IzuzuGuestSession | null = null;

/**
 * Generates an anonymous per-session identifier without relying on a shared static ID.
 */
export function generateAnonymousSessionId(): string {
  const cryptoApi = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;

  if (cryptoApi && typeof cryptoApi.randomUUID === "function") {
    return `izuzu-${cryptoApi.randomUUID()}`;
  }

  if (cryptoApi && typeof cryptoApi.getRandomValues === "function") {
    const bytes = new Uint8Array(16);
    cryptoApi.getRandomValues(bytes);
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    return `izuzu-${hex}`;
  }

  return `izuzu-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function getSessionStorageSafe(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function notifySessionChange(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(GUEST_SESSION_EVENT));
  }
}

/**
 * Reads the active browser-session izuzu record without creating a new one.
 */
export function getExistingIzuzuSession(): IzuzuGuestSession | null {
  const storage = getSessionStorageSafe();
  if (storage) {
    try {
      const raw = storage.getItem(GUEST_SESSION_STORAGE_KEY);
      if (raw) {
        const parsed = IzuzuGuestSessionSchema.safeParse(JSON.parse(raw));
        if (parsed.success) {
          memoryFallbackSession = parsed.data;
          return parsed.data;
        }
      }
    } catch {
      // Ignore malformed or restricted session storage entries.
    }
  }

  return memoryFallbackSession;
}

/**
 * Establishes or returns the lightweight izuzu guest session for the current browser session.
 */
export function establishIzuzuSession(): IzuzuGuestSession {
  const existing = getExistingIzuzuSession();
  if (existing) {
    return existing;
  }

  const nextSession: IzuzuGuestSession = {
    sessionId: generateAnonymousSessionId(),
    displayName: "izuzu",
    persistenceScope: "session-only",
    createdAt: new Date().toISOString(),
  };

  memoryFallbackSession = nextSession;

  const storage = getSessionStorageSafe();
  if (storage) {
    try {
      storage.setItem(GUEST_SESSION_STORAGE_KEY, JSON.stringify(nextSession));
    } catch {
      // Continue cleanly with the in-memory session when storage is blocked.
    }
  }

  notifySessionChange();
  return nextSession;
}

/**
 * Clears the current session-only izuzu guest record.
 */
export function clearIzuzuSession(): void {
  memoryFallbackSession = null;
  const storage = getSessionStorageSafe();
  if (storage) {
    try {
      storage.removeItem(GUEST_SESSION_STORAGE_KEY);
    } catch {
      // Ignore restricted storage removal errors.
    }
  }
  notifySessionChange();
}

/**
 * Subscribes to izuzu session changes across components in the current tab.
 */
export function subscribeToIzuzuSession(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  window.addEventListener(GUEST_SESSION_EVENT, callback);
  return () => {
    window.removeEventListener(GUEST_SESSION_EVENT, callback);
  };
}

/**
 * Formats a compact anonymous suffix from the generated session identifier.
 */
export function formatShortSessionTag(sessionId: string): string {
  const compact = sessionId.replace(/[^a-zA-Z0-9]/g, "");
  return compact.slice(-4).toLowerCase();
}
