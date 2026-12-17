import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  enforceCsrfAndOrigin,
  jsonError,
  mapFirestoreErrorToResponse,
  NO_STORE_HEADERS,
  parsePlayableFyugoId,
  requireAuthenticatedFyudee,
} from "@/lib/fyudee-stats/api-helpers";
import { verifyPlaySessionToken } from "@/lib/fyudee-stats/play-session";
import { recordCompletedPlay } from "@/lib/fyudee-stats/repository";
import { validatePlayCompletion } from "@/lib/fyudee-stats/validation";
import type { FyudeeStatsApiErrorResponse, PlayCompletionResponse } from "@/types/fyudee-stats";

export const dynamic = "force-dynamic";

const CompletePlayBodySchema = z.object({
  playToken: z.string().min(1),
  data: z.unknown(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ fyugoId: string }> },
): Promise<NextResponse<PlayCompletionResponse | FyudeeStatsApiErrorResponse>> {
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

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError(400, "invalid_json", "Request body must be valid JSON.");
  }

  const parsedBody = CompletePlayBodySchema.safeParse(rawBody);
  if (!parsedBody.success) {
    return jsonError(400, "invalid_payload", "Missing playToken or completion data.");
  }

  const tokenCheck = verifyPlaySessionToken(parsedBody.data.playToken, auth.fyudeeId, fyugoId);
  if (!tokenCheck.ok) {
    return jsonError(403, "invalid_play_session", tokenCheck.reason);
  }

  const completedAtDate = new Date();
  const startedAtMs = Date.parse(tokenCheck.startedAt);
  const serverDurationSeconds = Number.isFinite(startedAtMs)
    ? Math.max(0, Math.round((completedAtDate.getTime() - startedAtMs) / 1000))
    : 0;

  const validation = validatePlayCompletion(fyugoId, parsedBody.data.data, serverDurationSeconds);
  if (!validation.ok) {
    return jsonError(400, "invalid_game_result", validation.message);
  }

  try {
    const result = await recordCompletedPlay({
      fyudeeId: auth.fyudeeId,
      fyugoId,
      playId: tokenCheck.playId,
      startedAtIso: tokenCheck.startedAt,
      completedAtDate,
      validatedPlay: validation.data,
    });

    return NextResponse.json(
      {
        ok: true,
        duplicate: result.duplicate,
        play: result.play,
        stats: result.stats,
      } satisfies PlayCompletionResponse,
      { status: result.duplicate ? 200 : 201, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    return mapFirestoreErrorToResponse(error);
  }
}
