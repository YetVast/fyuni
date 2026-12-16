import "server-only";

import { AuthError, isAuthError } from "@yetvast/auth";
import {
  createYetVastAuthClient,
  type ExchangeCodeForAssertionResult,
  type YetVastAuthConsumerClient,
} from "@yetvast/auth/server";
import { resolveSiteBaseUrl } from "@/lib/site";

export interface FyuniYetVastAuthConfig {
  authServerOrigin: string;
  appOrigin?: string;
  clientSecret?: string;
}

export interface VerifiedFyudeeAssertion {
  yvUserId: string;
  displayName: string | null;
  email: string | null;
  provider: string;
  applicationId: string;
}

const DEFAULT_AUTH_SERVER_ORIGIN = "https://auth.yetvast.com";

function normalizeOrigin(raw: string): string {
  const parsed = new URL(raw.trim());
  if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || parsed.origin === "null") {
    throw new AuthError({
      code: "CONFIGURATION_INVALID",
      message: `Invalid HTTP(S) origin "${raw}".`,
      safeMessage: "Authentication origin configuration is invalid.",
    });
  }
  return parsed.origin.toLowerCase();
}

/**
 * Resolves FYUni's Yet Vast Auth configuration strictly from trusted environment
 * settings (and canonical site URL fallback), never from untrusted Host headers
 * and never with hardcoded Application IDs.
 */
export function getYetVastAuthConfig(): FyuniYetVastAuthConfig {
  const rawAuthOrigin =
    process.env.YETVAST_AUTH_ORIGIN?.trim() ||
    process.env.YETVAST_AUTH_URL?.trim() ||
    DEFAULT_AUTH_SERVER_ORIGIN;

  const authServerOrigin = normalizeOrigin(rawAuthOrigin);
  const clientSecret = process.env.YETVAST_AUTH_CLIENT_SECRET?.trim() || undefined;

  const explicitAppOrigin =
    process.env.NEXT_PUBLIC_APP_ORIGIN?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.SITE_URL?.trim() ||
    "";

  if (explicitAppOrigin) {
    return {
      authServerOrigin,
      appOrigin: normalizeOrigin(explicitAppOrigin),
      ...(clientSecret ? { clientSecret } : {}),
    };
  }

  if (clientSecret) {
    return {
      authServerOrigin,
      clientSecret,
    };
  }

  return {
    authServerOrigin,
    appOrigin: normalizeOrigin(resolveSiteBaseUrl().origin),
  };
}

/**
 * Creates a Yet Vast Auth consumer client using the official SDK contract.
 */
export function createFyuniAuthClient(options?: {
  fetchImpl?: typeof fetch;
  jwksUrl?: string;
}): YetVastAuthConsumerClient {
  const config = getYetVastAuthConfig();

  return createYetVastAuthClient({
    authServerOrigin: config.authServerOrigin,
    ...(config.appOrigin ? { appOrigin: config.appOrigin } : {}),
    ...(config.clientSecret ? { clientSecret: config.clientSecret } : {}),
    ...(options?.jwksUrl ? { jwksUrl: options.jwksUrl } : {}),
    ...(options?.fetchImpl ? { fetchImpl: options.fetchImpl } : {}),
  });
}

/**
 * Validates verified assertion claims after SDK JWKS signature verification,
 * confirming issuer, audience, expiry, and persistent Fyudee identity type.
 */
export function validatePersistentFyudeeAssertion(
  exchangeResult: ExchangeCodeForAssertionResult,
  expectedAuthServerOrigin: string,
): VerifiedFyudeeAssertion {
  const { assertion, applicationId } = exchangeResult;
  const expectedIssuer = normalizeOrigin(expectedAuthServerOrigin);

  let assertionIssuer: string;
  try {
    assertionIssuer = normalizeOrigin(assertion.iss);
  } catch {
    throw new AuthError({
      code: "SESSION_INVALID",
      message: "Assertion issuer is not a valid origin.",
      safeMessage: "Verified identity assertion has an invalid issuer.",
      httpStatus: 401,
    });
  }

  if (assertionIssuer !== expectedIssuer) {
    throw new AuthError({
      code: "SESSION_INVALID",
      message: `Assertion issuer "${assertion.iss}" does not match expected authority "${expectedIssuer}".`,
      safeMessage: "Verified identity assertion issuer mismatch.",
      httpStatus: 401,
    });
  }

  if (assertion.aud !== applicationId) {
    throw new AuthError({
      code: "SESSION_INVALID",
      message: `Assertion audience "${assertion.aud}" does not match resolved applicationId "${applicationId}".`,
      safeMessage: "Verified identity assertion is not intended for FYUni.",
      httpStatus: 401,
    });
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (typeof assertion.exp !== "number" || assertion.exp <= nowSeconds) {
    throw new AuthError({
      code: "SESSION_EXPIRED",
      message: "Verified identity assertion has expired.",
      safeMessage: "Your authentication assertion has expired. Please sign in again.",
      httpStatus: 401,
    });
  }

  if (assertion.authKind !== "persistent") {
    throw new AuthError({
      code: "SESSION_INVALID",
      message: `Unsupported identity type "${String(assertion.authKind)}" for Fyudee authentication.`,
      safeMessage: "A persistent Yet Vast identity is required for Fyudee sign-in.",
      httpStatus: 403,
    });
  }

  const yvUserId = typeof assertion.yvUserId === "string" ? assertion.yvUserId.trim() : "";
  if (!yvUserId || assertion.sub !== yvUserId) {
    throw new AuthError({
      code: "SESSION_INVALID",
      message: "Persistent assertion is missing a valid canonical yvUserId.",
      safeMessage: "Verified identity assertion is missing canonical user identity.",
      httpStatus: 401,
    });
  }

  return {
    yvUserId,
    displayName: assertion.displayName ?? null,
    email: assertion.email ?? null,
    provider: assertion.provider,
    applicationId,
  };
}

/**
 * Maps Yet Vast Auth SDK errors to safe query-string error codes for UI display.
 */
export function mapAuthErrorToRedirectCode(error: unknown): string {
  if (!isAuthError(error)) {
    return "auth_unavailable";
  }

  switch (error.code) {
    case "APPLICATION_NOT_REGISTERED":
      return "application_not_registered";
    case "APPLICATION_PENDING_APPROVAL":
    case "APPLICATION_SUSPENDED":
    case "APPLICATION_REJECTED":
    case "APPLICATION_DELETED":
    case "APPLICATION_DELETION_REQUESTED":
      return "application_pending_approval";
    case "PROVIDER_NOT_ALLOWED":
      return "invalid_provider";
    case "SESSION_EXPIRED":
      return "expired_transaction";
    case "SESSION_INVALID":
      return error.message.includes("identity type")
        ? "invalid_identity_type"
        : "invalid_assertion";
    case "AUTHORIZATION_CODE_INVALID":
      return "invalid_assertion";
    case "PROVIDER_UNAVAILABLE":
      return "auth_unavailable";
    default:
      return "invalid_assertion";
  }
}
