import "server-only";

import { NextResponse, type NextRequest } from "next/server";
import {
  clearFyuniSession,
  inspectFyuniSession,
  verifyStateChangingCsrfAndOrigin,
  type FyuniSessionPayload,
} from "@/lib/auth/session";
import { getYetVastAuthConfig } from "@/lib/auth/yetvast-auth";
import { FirestoreServiceError } from "@/lib/firebase/admin";
import { resolveSiteBaseUrl } from "@/lib/site";
import {
  PlayableFyugoIdSchema,
  type FyudeeStatsApiErrorResponse,
  type PlayableFyugoId,
} from "@/types/fyudee-stats";

export const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "X-Content-Type-Options": "nosniff",
} as const;

export function jsonError(
  status: number,
  error: string,
  message: string,
  code?: string,
): NextResponse<FyudeeStatsApiErrorResponse> {
  return NextResponse.json(
    {
      ok: false,
      error,
      ...(code ? { code } : {}),
      message,
    },
    { status, headers: NO_STORE_HEADERS },
  );
}

export function parsePlayableFyugoId(rawFyugoId: string): PlayableFyugoId | null {
  const parsed = PlayableFyugoIdSchema.safeParse(rawFyugoId.trim().toLowerCase());
  return parsed.success ? parsed.data : null;
}

export function requireAuthenticatedFyudee(
  request: NextRequest,
):
  | { ok: true; fyudeeId: string; session: FyuniSessionPayload }
  | { ok: false; response: NextResponse<FyudeeStatsApiErrorResponse> } {
  const inspection = inspectFyuniSession(request);

  if (inspection.status === "authenticated") {
    return {
      ok: true,
      fyudeeId: inspection.session.yvUserId,
      session: inspection.session,
    };
  }

  if (inspection.status === "invalid") {
    const response = jsonError(
      401,
      "invalid_or_expired_session",
      "Your Fyudee session is invalid or expired. Please sign in again.",
    );
    clearFyuniSession(response);
    return { ok: false, response };
  }

  return {
    ok: false,
    response: jsonError(
      401,
      "authentication_required",
      "Sign in as a Fyudee to access personal statistics and history.",
    ),
  };
}

export function enforceCsrfAndOrigin(
  request: NextRequest,
): NextResponse<FyudeeStatsApiErrorResponse> | null {
  const expectedOrigin = getYetVastAuthConfig().appOrigin ?? resolveSiteBaseUrl().origin;
  const check = verifyStateChangingCsrfAndOrigin(request, expectedOrigin);
  if (!check.ok) {
    return jsonError(403, "csrf_validation_failed", check.message);
  }
  return null;
}

export function mapFirestoreErrorToResponse(
  error: unknown,
): NextResponse<FyudeeStatsApiErrorResponse> {
  if (error instanceof FirestoreServiceError) {
    let errorKey = "service_unavailable";
    if (error.code === "invalid_cursor") {
      errorKey = "invalid_cursor";
    } else if (error.code === "invalid_history_id") {
      errorKey = "invalid_history_id";
    } else if (error.code === "missing_index") {
      errorKey = "missing_index";
    } else if (error.code === "unexpected_error") {
      errorKey = "internal_server_error";
    }

    return jsonError(error.httpStatus, errorKey, error.message, error.code);
  }

  return jsonError(
    500,
    "internal_server_error",
    "An unexpected server error occurred.",
    "unexpected_error",
  );
}
