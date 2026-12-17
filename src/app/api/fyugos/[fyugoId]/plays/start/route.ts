import { NextResponse, type NextRequest } from "next/server";
import {
  enforceCsrfAndOrigin,
  jsonError,
  NO_STORE_HEADERS,
  parsePlayableFyugoId,
  requireAuthenticatedFyudee,
} from "@/lib/fyudee-stats/api-helpers";
import { issuePlaySession } from "@/lib/fyudee-stats/play-session";
import type { FyudeeStatsApiErrorResponse, PlaySessionStartResponse } from "@/types/fyudee-stats";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ fyugoId: string }> },
): Promise<NextResponse<PlaySessionStartResponse | FyudeeStatsApiErrorResponse>> {
  const { fyugoId: rawFyugoId } = await context.params;
  const fyugoId = parsePlayableFyugoId(rawFyugoId);
  if (!fyugoId) {
    return jsonError(404, "fyugo_not_found", "Unknown or non-playable Fyugo.");
  }

  const auth = requireAuthenticatedFyudee(request);
  if (!auth.ok) {
    return auth.response;
  }

  const csrfFailure = enforceCsrfAndOrigin(request);
  if (csrfFailure) {
    return csrfFailure;
  }

  try {
    const session = issuePlaySession({
      fyudeeId: auth.fyudeeId,
      fyugoId,
    });

    return NextResponse.json(
      {
        ok: true,
        playId: session.playId,
        playToken: session.playToken,
        startedAt: session.startedAt,
        fyugoId: session.fyugoId,
      } satisfies PlaySessionStartResponse,
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch {
    return jsonError(
      500,
      "play_session_error",
      "Unable to establish a server-verified play session.",
    );
  }
}
