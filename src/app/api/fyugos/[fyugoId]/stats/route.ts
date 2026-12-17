import { NextResponse, type NextRequest } from "next/server";
import {
  jsonError,
  mapFirestoreErrorToResponse,
  NO_STORE_HEADERS,
  parsePlayableFyugoId,
  requireAuthenticatedFyudee,
} from "@/lib/fyudee-stats/api-helpers";
import { getFyudeeGoStats } from "@/lib/fyudee-stats/repository";
import type { FyudeeStatsApiErrorResponse, FyudeeStatsApiResponse } from "@/types/fyudee-stats";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ fyugoId: string }> },
): Promise<NextResponse<FyudeeStatsApiResponse | FyudeeStatsApiErrorResponse>> {
  const { fyugoId: rawFyugoId } = await context.params;
  const fyugoId = parsePlayableFyugoId(rawFyugoId);
  if (!fyugoId) {
    return jsonError(404, "fyugo_not_found", "Unknown or non-playable Fyugo.");
  }

  const auth = requireAuthenticatedFyudee(request);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const stats = await getFyudeeGoStats(auth.fyudeeId, fyugoId);
    return NextResponse.json(
      {
        ok: true,
        fyugoId,
        stats,
      } satisfies FyudeeStatsApiResponse,
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    return mapFirestoreErrorToResponse(error);
  }
}
