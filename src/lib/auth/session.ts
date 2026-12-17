import "server-only";

import { AuthError } from "@yetvast/auth";
import {
  generateOpaqueToken,
  signHs256Jwt,
  timingSafeEqualStrings,
  verifyCsrfAndOrigin,
  verifyHs256Jwt,
  type SignedJwtPayload,
} from "@yetvast/auth/server";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sanitizeReturnTo } from "@/lib/auth/redirect";
import type { FyudeeIdentity } from "@/types/auth";

export const FYUNI_SESSION_COOKIE = "fyuni_session";
export const FYUNI_CSRF_COOKIE = "fyuni_csrf";
export const FYUNI_OAUTH_STATE_COOKIE = "fyuni_oauth_state";
export const FYUNI_OAUTH_VERIFIER_COOKIE = "fyuni_oauth_verifier";
export const FYUNI_OAUTH_EXPIRES_COOKIE = "fyuni_oauth_expires";
export const FYUNI_OAUTH_RETURN_COOKIE = "fyuni_oauth_return_to";

export const FYUNI_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
export const FYUNI_OAUTH_TX_TTL_SECONDS = 600; // 10 minutes

const FYUNI_SESSION_ISSUER = "fyuni";
const FYUNI_SESSION_AUDIENCE = "fyuni-session";

const SessionPayloadSchema = z.object({
  iss: z.literal(FYUNI_SESSION_ISSUER),
  aud: z.literal(FYUNI_SESSION_AUDIENCE),
  sub: z.string().min(1),
  jti: z.string().min(1),
  iat: z.number().int().positive(),
  exp: z.number().int().positive(),
  yvUserId: z.string().min(1),
  displayName: z.string().nullable(),
  email: z.string().nullable(),
  provider: z.string().min(1),
});

export interface FyuniSessionPayload extends SignedJwtPayload {
  iss: typeof FYUNI_SESSION_ISSUER;
  aud: typeof FYUNI_SESSION_AUDIENCE;
  yvUserId: string;
  displayName: string | null;
  email: string | null;
  provider: string;
}

export type SessionInspectionResult =
  | { status: "authenticated"; session: FyuniSessionPayload }
  | { status: "unauthenticated" }
  | { status: "invalid" };

export function getFyuniSigningSecret(): string {
  return requireSessionSecret();
}

function getConfiguredSessionSecret(): string | null {
  const secret = process.env.FYUNI_SESSION_SECRET?.trim();
  if (!secret || secret.length < 32) {
    return null;
  }
  return secret;
}

function requireSessionSecret(): string {
  const secret = getConfiguredSessionSecret();
  if (!secret) {
    throw new AuthError({
      code: "CONFIGURATION_INVALID",
      message:
        "FYUNI_SESSION_SECRET must be configured with at least 32 characters to issue sessions.",
      safeMessage: "Server session signing is not configured.",
      httpStatus: 500,
    });
  }
  return secret;
}

function isSecureCookie(): boolean {
  return process.env.NODE_ENV === "production";
}

function buildHostBoundCookieOptions(maxAgeSeconds: number, httpOnly = true) {
  return {
    httpOnly,
    secure: isSecureCookie(),
    sameSite: "lax" as const,
    path: "/",
    // Intentionally omit `domain` so cookies remain strictly host-bound to FYUni.
    maxAge: Math.max(0, Math.floor(maxAgeSeconds)),
  };
}

export interface CreateFyuniSessionInput {
  yvUserId: string;
  displayName: string | null;
  email: string | null;
  provider: string;
}

/**
 * Signs a FYUni-owned HS256 session JWT and attaches host-bound HTTP-only
 * session and double-submit CSRF cookies to the response.
 */
export function createFyuniSession(
  input: CreateFyuniSessionInput,
  response: NextResponse,
): { session: FyuniSessionPayload; csrfToken: string } {
  const secret = requireSessionSecret();
  const now = Math.floor(Date.now() / 1000);
  const exp = now + FYUNI_SESSION_TTL_SECONDS;

  const session: FyuniSessionPayload = {
    iss: FYUNI_SESSION_ISSUER,
    aud: FYUNI_SESSION_AUDIENCE,
    sub: input.yvUserId,
    jti: generateOpaqueToken(16),
    iat: now,
    exp,
    yvUserId: input.yvUserId,
    displayName: input.displayName,
    email: input.email,
    provider: input.provider,
  };

  const token = signHs256Jwt(session, secret);
  const csrfToken = generateOpaqueToken(24);

  response.cookies.set(
    FYUNI_SESSION_COOKIE,
    token,
    buildHostBoundCookieOptions(FYUNI_SESSION_TTL_SECONDS, true),
  );
  response.cookies.set(
    FYUNI_CSRF_COOKIE,
    csrfToken,
    buildHostBoundCookieOptions(FYUNI_SESSION_TTL_SECONDS, false),
  );

  return { session, csrfToken };
}

/**
 * Verifies a FYUni session JWT. Fails closed on missing secret, bad signature,
 * wrong issuer/audience, malformed claims, or expiration.
 */
export function verifyFyuniSessionToken(
  token: string | undefined | null,
  nowSeconds?: number,
): FyuniSessionPayload | null {
  if (!token || typeof token !== "string") {
    return null;
  }

  const secret = getConfiguredSessionSecret();
  if (!secret) {
    return null;
  }

  try {
    const raw = verifyHs256Jwt<FyuniSessionPayload>(token, secret, {
      expectedIssuer: FYUNI_SESSION_ISSUER,
      expectedAudience: FYUNI_SESSION_AUDIENCE,
      ...(nowSeconds !== undefined ? { nowSeconds } : {}),
    });

    const parsed = SessionPayloadSchema.safeParse(raw);
    if (!parsed.success || parsed.data.sub !== parsed.data.yvUserId) {
      return null;
    }

    return parsed.data;
  } catch {
    return null;
  }
}

export function inspectFyuniSession(
  request: NextRequest,
  nowSeconds?: number,
): SessionInspectionResult {
  const token = request.cookies.get(FYUNI_SESSION_COOKIE)?.value;
  if (!token) {
    return { status: "unauthenticated" };
  }

  const session = verifyFyuniSessionToken(token, nowSeconds);
  if (!session) {
    return { status: "invalid" };
  }

  return { status: "authenticated", session };
}

export function getFyuniSession(
  request: NextRequest,
  nowSeconds?: number,
): FyuniSessionPayload | null {
  const result = inspectFyuniSession(request, nowSeconds);
  return result.status === "authenticated" ? result.session : null;
}

export async function getFyuniSessionFromCookies(): Promise<FyuniSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(FYUNI_SESSION_COOKIE)?.value;
  return verifyFyuniSessionToken(token);
}

export function requireFyuniSession(request: NextRequest): FyuniSessionPayload {
  const session = getFyuniSession(request);
  if (!session) {
    throw new AuthError({
      code: "SESSION_INVALID",
      message: "No valid FYUni Fyudee session.",
      safeMessage: "Authentication required.",
      httpStatus: 401,
    });
  }
  return session;
}

export function toPublicFyudeeIdentity(session: FyuniSessionPayload): FyudeeIdentity {
  return {
    yvUserId: session.yvUserId,
    displayName: session.displayName,
    email: session.email,
    provider: session.provider,
    expiresAt: new Date(session.exp * 1000).toISOString(),
  };
}

export function ensureFyuniCsrfToken(request: NextRequest, response: NextResponse): string {
  const existing = request.cookies.get(FYUNI_CSRF_COOKIE)?.value?.trim();
  if (existing && existing.length >= 16) {
    return existing;
  }
  const csrfToken = generateOpaqueToken(24);
  response.cookies.set(
    FYUNI_CSRF_COOKIE,
    csrfToken,
    buildHostBoundCookieOptions(FYUNI_SESSION_TTL_SECONDS, false),
  );
  return csrfToken;
}

export function clearFyuniSession(response: NextResponse): NextResponse {
  response.cookies.set(FYUNI_SESSION_COOKIE, "", buildHostBoundCookieOptions(0, true));
  response.cookies.set(FYUNI_CSRF_COOKIE, "", buildHostBoundCookieOptions(0, false));
  return response;
}

export function setOAuthTransactionCookies(
  response: NextResponse,
  tx: {
    state: string;
    codeVerifier: string;
    returnTo: string;
    expiresAtMs?: number;
  },
): void {
  const expiresAtMs = tx.expiresAtMs ?? Date.now() + FYUNI_OAUTH_TX_TTL_SECONDS * 1000;
  const opts = buildHostBoundCookieOptions(FYUNI_OAUTH_TX_TTL_SECONDS, true);

  response.cookies.set(FYUNI_OAUTH_STATE_COOKIE, tx.state, opts);
  response.cookies.set(FYUNI_OAUTH_VERIFIER_COOKIE, tx.codeVerifier, opts);
  response.cookies.set(FYUNI_OAUTH_EXPIRES_COOKIE, String(expiresAtMs), opts);
  response.cookies.set(FYUNI_OAUTH_RETURN_COOKIE, sanitizeReturnTo(tx.returnTo), opts);
}

export function clearOAuthTransactionCookies(response: NextResponse): void {
  const expiredOpts = buildHostBoundCookieOptions(0, true);
  response.cookies.set(FYUNI_OAUTH_STATE_COOKIE, "", expiredOpts);
  response.cookies.set(FYUNI_OAUTH_VERIFIER_COOKIE, "", expiredOpts);
  response.cookies.set(FYUNI_OAUTH_EXPIRES_COOKIE, "", expiredOpts);
  response.cookies.set(FYUNI_OAUTH_RETURN_COOKIE, "", expiredOpts);
}

export function validateOAuthTransactionCookies(
  request: NextRequest,
  returnedState: string | null,
  nowMs = Date.now(),
):
  | {
      ok: true;
      codeVerifier: string;
      returnTo: string;
    }
  | {
      ok: false;
      reason: "invalid_oauth_state" | "expired_transaction";
    } {
  const storedState = request.cookies.get(FYUNI_OAUTH_STATE_COOKIE)?.value;
  const codeVerifier = request.cookies.get(FYUNI_OAUTH_VERIFIER_COOKIE)?.value;
  const rawExpires = request.cookies.get(FYUNI_OAUTH_EXPIRES_COOKIE)?.value;
  const rawReturnTo = request.cookies.get(FYUNI_OAUTH_RETURN_COOKIE)?.value;

  if (!returnedState || !storedState || !codeVerifier) {
    return { ok: false, reason: "invalid_oauth_state" };
  }

  if (!timingSafeEqualStrings(storedState, returnedState)) {
    return { ok: false, reason: "invalid_oauth_state" };
  }

  if (!rawExpires) {
    return { ok: false, reason: "expired_transaction" };
  }

  const expiresAtMs = Number(rawExpires);
  if (!Number.isFinite(expiresAtMs) || expiresAtMs <= nowMs) {
    return { ok: false, reason: "expired_transaction" };
  }

  return {
    ok: true,
    codeVerifier,
    returnTo: sanitizeReturnTo(rawReturnTo),
  };
}

/**
 * Validates Origin/Referer and double-submit CSRF token on state-changing requests.
 */
export function verifyStateChangingCsrfAndOrigin(
  request: NextRequest,
  expectedOrigin: string,
): { ok: true } | { ok: false; message: string } {
  const requestOriginHeader = request.headers.get("origin");
  const requestRefererHeader = request.headers.get("referer");
  const cookieCsrfToken = request.cookies.get(FYUNI_CSRF_COOKIE)?.value ?? null;
  const submittedCsrfToken = request.headers.get("x-fyuni-csrf");

  if (requestOriginHeader === null && !requestRefererHeader && !submittedCsrfToken) {
    return {
      ok: false,
      message: "Missing Origin, Referer, or CSRF verification header.",
    };
  }

  try {
    verifyCsrfAndOrigin({
      requestOriginHeader,
      requestRefererHeader,
      expectedOrigin,
      cookieCsrfToken,
      submittedCsrfToken,
      requireCsrfToken: Boolean(cookieCsrfToken || submittedCsrfToken),
    });
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "CSRF validation failed.",
    };
  }
}

export const verifyLogoutCsrfAndOrigin = verifyStateChangingCsrfAndOrigin;
