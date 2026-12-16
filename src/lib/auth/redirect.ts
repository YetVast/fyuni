import { isSafeRedirectUri } from "@yetvast/auth/client";

/**
 * Sanitizes an optional returnTo target to a safe, same-origin relative path.
 * Blocks open redirects (`//evil.com`, `/\evil.com`, external origins, control chars)
 * and prevents redirecting back into `/api/auth/` endpoints.
 */
export function sanitizeReturnTo(raw: string | null | undefined): string {
  if (!raw || typeof raw !== "string") {
    return "/";
  }

  const trimmed = raw.trim();
  if (!trimmed || !trimmed.startsWith("/") || /[\r\n\0\\]/.test(trimmed)) {
    return "/";
  }

  if (!isSafeRedirectUri(trimmed)) {
    return "/";
  }

  try {
    const parsed = new URL(trimmed, "https://fyuni.local");
    if (parsed.origin !== "https://fyuni.local") {
      return "/";
    }
    if (parsed.pathname.startsWith("/api/auth")) {
      return "/";
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return "/";
  }
}
