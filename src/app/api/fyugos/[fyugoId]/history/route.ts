import { NextResponse, type NextRequest } from "next/server";
import {
  jsonError,
  mapFirestoreErrorToResponse,
  NO_STORE_HEADERS,
  parsePlayableFyugoId,
  requireAuthenticatedFyudee,
} from "@/lib/fyudee-stats/api-helpers";
import { getFyudeeGoHistoryPage } from "@/lib/fyudee-stats/repository";
import {
  FYUDEE_HISTORY_PAGE_SIZE,
  type FyudeeHistoryApiResponse,
  type FyudeeStatsApiErrorResponse,
} from "@/types/fyudee-stats";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ fyugoId: string }> },
): Promise<NextResponse<FyudeeHistoryApiResponse | FyudeeStatsApiErrorResponse>> {
  const { fyugoId: rawFyugoId } = await context.params;
  const fyugoId = parsePlayableFyugoId(rawFyugoId);
  if (!fyugoId) {
    return jsonError(404, "fyugo_not_found", "Unknown or non-playable Fyugo.");
  }

  const auth = requireAuthenticatedFyudee(request);
  if (!auth.ok) {
    return auth.response;
  }

  const cursor = request.nextUrl.searchParams.get("cursor");
  const rawLimit = request.nextUrl.searchParams.get("limit");
  let requestedLimit = FYUDEE_HISTORY_PAGE_SIZE;
  if (rawLimit !== null) {
    const parsedLimit = Number(rawLimit);
    if (
      !Number.isInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > FYUDEE_HISTORY_PAGE_SIZE
    ) {
      return jsonError(
        400,
        "invalid_limit",
        `History page limit must be an integer between 1 and ${FYUDEE_HISTORY_PAGE_SIZE}.`,
      );
    }
    requestedLimit = parsedLimit;
  }

  try {
    const page = await getFyudeeGoHistoryPage({
      fyudeeId: auth.fyudeeId,
      fyugoId,
      cursor,
      limit: requestedLimit,
    });

    return NextResponse.json(
      {
        ok: true,
        fyugoId,
        items: page.items,
        nextCursor: page.nextCursor,
        hasMore: page.hasMore,
      } satisfies FyudeeHistoryApiResponse,
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    return mapFirestoreErrorToResponse(error);
  }
}
