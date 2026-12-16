import { NextResponse, type NextRequest } from "next/server";
import { sanitizeReturnTo } from "@/lib/auth/redirect";
import { clearOAuthTransactionCookies, setOAuthTransactionCookies } from "@/lib/auth/session";
import {
  createFyuniAuthClient,
  getYetVastAuthConfig,
  mapAuthErrorToRedirectCode,
} from "@/lib/auth/yetvast-auth";
import { resolveSiteBaseUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

function resolveSafeRedirectBase(): string {
  return getYetVastAuthConfig().appOrigin ?? resolveSiteBaseUrl().origin;
}

function buildErrorRedirectUrl(returnTo: string, errorCode: string): URL {
  const target = new URL(sanitizeReturnTo(returnTo), resolveSafeRedirectBase());
  target.searchParams.set("auth_error", errorCode);
  return target;
}

/**
 * GET /api/auth/authorize
 *
 * Initiates Yet Vast Auth OAuth with PKCE S256 using registry-backed discovery.
 * Stores state and codeVerifier in short-lived, host-bound HTTP-only cookies.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams } = request.nextUrl;
  const returnTo = sanitizeReturnTo(searchParams.get("returnTo"));
  const requestedProvider = (
    searchParams.get("provider") ||
    searchParams.get("identity_provider") ||
    "google"
  )
    .trim()
    .toLowerCase();

  try {
    const client = createFyuniAuthClient();

    if (requestedProvider !== "google") {
      const discovered = await client.discoverIdentity();
      const allowedProviders = discovered.enabledProviders ?? [];
      if (
        !allowedProviders.includes(requestedProvider) ||
        (requestedProvider === "github" && discovered.allowEphemeralGithub !== false)
      ) {
        const invalidProviderResponse = NextResponse.redirect(
          buildErrorRedirectUrl(returnTo, "invalid_provider"),
        );
        clearOAuthTransactionCookies(invalidProviderResponse);
        return invalidProviderResponse;
      }
    }

    const auth = await client.createAuthorizeRedirect({
      provider: requestedProvider,
    });

    const response = NextResponse.redirect(auth.authorizeUrl);
    setOAuthTransactionCookies(response, {
      state: auth.state,
      codeVerifier: auth.codeVerifier,
      returnTo,
    });

    return response;
  } catch (error) {
    console.warn("[FYUni Auth Authorize] Failed to initiate authorization:", {
      error: error instanceof Error ? error.message : String(error),
    });
    const errorCode = mapAuthErrorToRedirectCode(error);
    const response = NextResponse.redirect(buildErrorRedirectUrl(returnTo, errorCode));
    clearOAuthTransactionCookies(response);
    return response;
  }
}
