import { describe, expect, it } from "vitest";
import {
  clearIzuzuSession,
  establishIzuzuSession,
  formatShortSessionTag,
  generateAnonymousSessionId,
  getExistingIzuzuSession,
  GUEST_SESSION_STORAGE_KEY,
} from "@/lib/guest-session";

describe("izuzu lightweight guest session", () => {
  it("generates unique anonymous session identifiers instead of a hardcoded player ID", () => {
    const first = generateAnonymousSessionId();
    const second = generateAnonymousSessionId();

    expect(first).toMatch(/^izuzu-/);
    expect(second).toMatch(/^izuzu-/);
    expect(first).not.toBe(second);
  });

  it("establishes a session-only izuzu identity without localStorage account persistence", () => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    expect(getExistingIzuzuSession()).toBeNull();

    const established = establishIzuzuSession();
    expect(established.displayName).toBe("izuzu");
    expect(established.persistenceScope).toBe("session-only");
    expect(established.sessionId.length).toBeGreaterThanOrEqual(8);

    expect(window.sessionStorage.getItem(GUEST_SESSION_STORAGE_KEY)).not.toBeNull();
    expect(window.localStorage.getItem(GUEST_SESSION_STORAGE_KEY)).toBeNull();

    const reused = establishIzuzuSession();
    expect(reused.sessionId).toBe(established.sessionId);
    expect(formatShortSessionTag(reused.sessionId)).toHaveLength(4);
  });

  it("creates a fresh anonymous ID after clearing the session", () => {
    const first = establishIzuzuSession();
    clearIzuzuSession();
    expect(getExistingIzuzuSession()).toBeNull();

    const second = establishIzuzuSession();
    expect(second.sessionId).not.toBe(first.sessionId);
  });
});
