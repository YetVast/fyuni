import { NextResponse, type NextRequest } from "next/server";
import {
  jsonError,
  mapFirestoreErrorToResponse,
  NO_STORE_HEADERS,
  parsePlayableFyugoId,
  requireAuthenticatedFyudee,
} from "@/lib/fyudee-stats/api-helpers";
import { isValidHistoryCursorId } from "@/lib/fyudee-stats/history-id";
import { getFyudeeGoHistoryDetail } from "@/lib/fyudee-stats/repository";
import type {
  FyudeeHistoryDetailApiResponse,
  FyudeeStatsApiErrorResponse,
} from "@/types/fyudee-stats";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ fyugoId: string; historyId: string }> },
): Promise<NextResponse<FyudeeHistoryDetailApiResponse | FyudeeStatsApiErrorResponse>> {
  const { fyugoId: rawFyugoId, historyId: rawHistoryId } = await context.params;
  const fyugoId = parsePlayableFyugoId(rawFyugoId);
  if (!fyugoId) {
    return jsonError(404, "fyugo_not_found", "Unknown or non-playable Fyugo.");
  }

  const auth = requireAuthenticatedFyudee(request);
  if (!auth.ok) {
    return auth.response;
  }

  const historyId = rawHistoryId.trim();
  if (!isValidHistoryCursorId(historyId)) {
    return jsonError(
      400,
      "invalid_history_id",
      "History record identifier format is invalid.",
      "invalid_history_id",
    );
  }

  try {
    const item = await getFyudeeGoHistoryDetail({
      fyudeeId: auth.fyudeeId,
      fyugoId,
      historyId,
    });

    if (!item) {
      return jsonError(404, "history_not_found", "Historical play record not found.");
    }

    return NextResponse.json(
      {
        ok: true,
        fyugoId,
        historyId: item.historyId ?? historyId,
        item,
      } satisfies FyudeeHistoryDetailApiResponse,
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    return mapFirestoreErrorToResponse(error);
  }
}
