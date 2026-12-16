import { NextResponse, type NextRequest } from "next/server";
import { sanitizeReturnTo } from "@/lib/auth/redirect";
import {
  clearOAuthTransactionCookies,
  createFyuniSession,
  FYUNI_OAUTH_RETURN_COOKIE,
  validateOAuthTransactionCookies,
} from "@/lib/auth/session";
import {
  createFyuniAuthClient,
  getYetVastAuthConfig,
  mapAuthErrorToRedirectCode,
  validatePersistentFyudeeAssertion,
} from "@/lib/auth/yetvast-auth";
import { resolveSiteBaseUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

function resolveSafeRedirectBase(): string {
  return getYetVastAuthConfig().appOrigin ?? resolveSiteBaseUrl().origin;
}

function buildErrorRedirectResponse(returnTo: string, errorCode: string): NextResponse {
  const target = new URL(sanitizeReturnTo(returnTo), resolveSafeRedirectBase());
  target.searchParams.set("auth_error", errorCode);
  const response = NextResponse.redirect(target);
  clearOAuthTransactionCookies(response);
  return response;
}

/**
 * GET /api/auth/callback
 *
 * Canonical Yet Vast Auth OAuth callback handler.
 * Validates state and PKCE transaction expiry, exchanges authorization code server-to-server,
 * verifies signed identity assertion against central JWKS, confirms persistent Fyudee identity,
 * establishes a FYUni-owned host-bound HTTP-only session, and clears temporary cookies.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code")?.trim() ?? "";
  const returnedState = searchParams.get("state");
  const errorParam = searchParams.get("error")?.trim();

  const returnTo = sanitizeReturnTo(request.cookies.get(FYUNI_OAUTH_RETURN_COOKIE)?.value);

  if (errorParam) {
    const normalized = errorParam.toLowerCase();
    const safeErrorCode =
      normalized === "access_denied"
        ? "access_denied"
        : normalized === "application_not_registered"
          ? "application_not_registered"
          : normalized === "application_pending_approval"
            ? "application_pending_approval"
            : "invalid_assertion";
    return buildErrorRedirectResponse(returnTo, safeErrorCode);
  }

  const txValidation = validateOAuthTransactionCookies(request, returnedState);
  if (!txValidation.ok) {
    return buildErrorRedirectResponse(returnTo, txValidation.reason);
  }

  if (!code) {
    return buildErrorRedirectResponse(txValidation.returnTo, "missing_code");
  }

  try {
    const config = getYetVastAuthConfig();
    const client = createFyuniAuthClient();

    const exchangeResult = await client.exchangeCallback({
      code,
      codeVerifier: txValidation.codeVerifier,
    });

    const verifiedIdentity = validatePersistentFyudeeAssertion(
      exchangeResult,
      config.authServerOrigin,
    );

    const destination = new URL(sanitizeReturnTo(txValidation.returnTo), resolveSafeRedirectBase());
    const response = NextResponse.redirect(destination);

    clearOAuthTransactionCookies(response);
    createFyuniSession(
      {
        yvUserId: verifiedIdentity.yvUserId,
        displayName: verifiedIdentity.displayName,
        email: verifiedIdentity.email,
        provider: verifiedIdentity.provider,
      },
      response,
    );

    return response;
  } catch (error) {
    console.warn("[FYUni Auth Callback] Verification failed:", {
      error: error instanceof Error ? error.message : String(error),
    });
    return buildErrorRedirectResponse(txValidation.returnTo, mapAuthErrorToRedirectCode(error));
  }
}
