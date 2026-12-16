import { NextResponse, type NextRequest } from "next/server";
import {
  clearFyuniSession,
  clearOAuthTransactionCookies,
  verifyLogoutCsrfAndOrigin,
} from "@/lib/auth/session";
import { getYetVastAuthConfig } from "@/lib/auth/yetvast-auth";
import { resolveSiteBaseUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "X-Content-Type-Options": "nosniff",
} as const;

/**
 * POST /api/auth/logout
 *
 * Clears FYUni's host-bound session cookie and returns the player to guest mode.
 * Protected against CSRF via Origin/Referer and double-submit CSRF token validation.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const expectedOrigin = getYetVastAuthConfig().appOrigin ?? resolveSiteBaseUrl().origin;
  const csrfCheck = verifyLogoutCsrfAndOrigin(request, expectedOrigin);

  if (!csrfCheck.ok) {
    return NextResponse.json(
      { ok: false, error: "csrf_validation_failed", message: csrfCheck.message },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const response = NextResponse.json(
    { ok: true, playerType: "guest" },
    { status: 200, headers: NO_STORE_HEADERS },
  );
  clearFyuniSession(response);
  clearOAuthTransactionCookies(response);
  return response;
}
