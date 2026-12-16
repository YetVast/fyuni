import { NextResponse, type NextRequest } from "next/server";
import {
  clearFyuniSession,
  ensureFyuniCsrfToken,
  FYUNI_CSRF_COOKIE,
  inspectFyuniSession,
  toPublicFyudeeIdentity,
} from "@/lib/auth/session";
import type { PlayerAuthSessionResponse } from "@/types/auth";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "X-Content-Type-Options": "nosniff",
} as const;

/**
 * GET /api/auth/session
 *
 * Returns FYUni's current server-verified player authentication state:
 * - Authenticated Fyudee (verified FYUni session cookie)
 * - Unauthenticated guest player (no cookie -> 200 guest)
 * - Invalid/expired session cookie -> 401 guest + cookie cleanup
 */
export async function GET(request: NextRequest): Promise<NextResponse<PlayerAuthSessionResponse>> {
  const inspection = inspectFyuniSession(request);

  if (inspection.status === "authenticated") {
    const existingCsrf = request.cookies.get(FYUNI_CSRF_COOKIE)?.value?.trim();
    const response = NextResponse.json(
      {
        authenticated: true,
        playerType: "fyudee",
        user: toPublicFyudeeIdentity(inspection.session),
        csrfToken: existingCsrf && existingCsrf.length >= 16 ? existingCsrf : "",
      } satisfies PlayerAuthSessionResponse,
      { status: 200, headers: NO_STORE_HEADERS },
    );
    const csrfToken = ensureFyuniCsrfToken(request, response);
    if (!existingCsrf || existingCsrf.length < 16) {
      const refreshedResponse = NextResponse.json(
        {
          authenticated: true,
          playerType: "fyudee",
          user: toPublicFyudeeIdentity(inspection.session),
          csrfToken,
        } satisfies PlayerAuthSessionResponse,
        { status: 200, headers: NO_STORE_HEADERS },
      );
      for (const cookie of response.cookies.getAll()) {
        refreshedResponse.cookies.set(cookie);
      }
      return refreshedResponse;
    }
    return response;
  }

  if (inspection.status === "invalid") {
    const response = NextResponse.json(
      {
        authenticated: false,
        playerType: "guest",
        user: null,
        error: "invalid_or_expired_session",
      } satisfies PlayerAuthSessionResponse,
      { status: 401, headers: NO_STORE_HEADERS },
    );
    clearFyuniSession(response);
    return response;
  }

  return NextResponse.json(
    {
      authenticated: false,
      playerType: "guest",
      user: null,
    } satisfies PlayerAuthSessionResponse,
    { status: 200, headers: NO_STORE_HEADERS },
  );
}
