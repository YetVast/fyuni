import "server-only";

import { Timestamp, type DocumentReference, type Firestore } from "firebase-admin/firestore";
import {
  classifyFirestoreError,
  FirestoreServiceError,
  getFirestoreDb,
  logFirestoreOperationError,
} from "@/lib/firebase/admin";
import { computeNextFyudeeStats, type StoredStatsDocument } from "@/lib/fyudee-stats/aggregation";
import {
  buildBaseHistoryDocumentId,
  buildCollisionSafeHistoryDocumentId,
  isValidHistoryCursorId,
} from "@/lib/fyudee-stats/history-id";
import type { ValidatedCompletedPlay } from "@/lib/fyudee-stats/validation";
import {
  FYUDEE_HISTORY_PAGE_SIZE,
  type FyudeeGoHistoryDto,
  type FyudeeGoHistorySummaryDto,
  type FyudeeGoStatsDto,
  type FyugoHistorySummaryDetailsPayload,
  type PlayableFyugoId,
} from "@/types/fyudee-stats";

export const STATS_ROOT_COLLECTION = "fyudeegostats";
export const HISTORY_ROOT_COLLECTION = "fyudeegohistory";
export const HISTORY_SUBCOLLECTION = "fyudeegos";
export const LEGACY_HISTORY_SUBCOLLECTION = "plays";

export interface StoredHistoryDocument<TTimestamp = Timestamp> {
  playId: string;
  fyudeeId: string;
  fyugoId: PlayableFyugoId;
  startedAt: TTimestamp;
  completedAt: TTimestamp;
  timeTaken?: number;
  result?: string;
  gameVersion?: string;
  createdAt: TTimestamp;
  details: Record<string, unknown>;
}

export function toDateSafe(value: unknown): Date {
  if (value instanceof Timestamp) {
    return value.toDate();
  }
  if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof (value as { toDate: unknown }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate();
  }
  if (value instanceof Date) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return new Date(0);
}

function toIsoString(value: unknown): string {
  return toDateSafe(value).toISOString();
}

export function serializeStatsDocument(raw: StoredStatsDocument<unknown>): FyudeeGoStatsDto {
  return {
    fyudeeId: raw.fyudeeId,
    fyugoId: raw.fyugoId,
    totalPlays: raw.totalPlays,
    completedPlays: raw.completedPlays,
    ...(raw.wins !== undefined ? { wins: raw.wins } : {}),
    ...(raw.losses !== undefined ? { losses: raw.losses } : {}),
    ...(raw.bestScore !== undefined ? { bestScore: raw.bestScore } : {}),
    ...(raw.latestScore !== undefined ? { latestScore: raw.latestScore } : {}),
    ...(raw.totalTimeTaken !== undefined ? { totalTimeTaken: raw.totalTimeTaken } : {}),
    ...(raw.averageTimeTaken !== undefined ? { averageTimeTaken: raw.averageTimeTaken } : {}),
    ...(raw.firstPlayedAt !== undefined ? { firstPlayedAt: toIsoString(raw.firstPlayedAt) } : {}),
    ...(raw.lastPlayedAt !== undefined ? { lastPlayedAt: toIsoString(raw.lastPlayedAt) } : {}),
    updatedAt: toIsoString(raw.updatedAt),
    gameStats: raw.gameStats ?? {},
  };
}

export function serializeHistoryDocument(
  raw: StoredHistoryDocument<unknown>,
  historyId?: string,
): FyudeeGoHistoryDto {
  return {
    ...(historyId ? { historyId } : {}),
    playId: raw.playId,
    fyudeeId: raw.fyudeeId,
    fyugoId: raw.fyugoId,
    startedAt: toIsoString(raw.startedAt),
    completedAt: toIsoString(raw.completedAt),
    ...(raw.timeTaken !== undefined ? { timeTaken: raw.timeTaken } : {}),
    ...(raw.result !== undefined ? { result: raw.result } : {}),
    ...(raw.gameVersion !== undefined ? { gameVersion: raw.gameVersion } : {}),
    createdAt: toIsoString(raw.createdAt),
    details: raw.details ?? {},
  };
}

const COMMON_HISTORY_SUMMARY_FIELDS = [
  "playId",
  "fyudeeId",
  "fyugoId",
  "startedAt",
  "completedAt",
  "timeTaken",
  "result",
  "gameVersion",
  "createdAt",
] as const;

export const HISTORY_SUMMARY_FIELD_PATHS: Record<PlayableFyugoId, readonly string[]> = {
  "1s2d": [
    ...COMMON_HISTORY_SUMMARY_FIELDS,
    "details.difficultyId",
    "details.difficultyName",
    "details.codeLength",
    "details.attemptCount",
    "details.crackedAttemptNumber",
  ],
  "ultimate-tic-tac-toe": [
    ...COMMON_HISTORY_SUMMARY_FIELDS,
    "details.mode",
    "details.winner",
    "details.moveCount",
    "details.playerNames",
    "details.microBoardsWonX",
    "details.microBoardsWonO",
    "details.microBoardsDrawn",
    "details.winningMacroLine",
  ],
  pandhidoku: [
    ...COMMON_HISTORY_SUMMARY_FIELDS,
    "details.mode",
    "details.size",
    "details.level",
    "details.tierLabel",
    "details.tailMode",
    "details.placedCount",
  ],
};

function pickSummaryFields(
  source: Record<string, unknown>,
  keys: readonly string[],
): Record<string, unknown> {
  const projected: Record<string, unknown> = {};
  for (const key of keys) {
    if (source[key] !== undefined) {
      projected[key] = source[key];
    }
  }
  return projected;
}

/**
 * Projects a stored history document into a lightweight Stage 1 summary DTO,
 * omitting large attempt trails, board grids, region arrays, and placements.
 */
export function serializeHistorySummaryDocument(
  raw: StoredHistoryDocument<unknown>,
  historyId: string,
  fyugoId: PlayableFyugoId,
): FyudeeGoHistorySummaryDto {
  const rawDetails = (raw.details ?? {}) as Record<string, unknown>;
  let summaryDetails: FyugoHistorySummaryDetailsPayload;

  switch (fyugoId) {
    case "1s2d":
      summaryDetails = pickSummaryFields(rawDetails, [
        "difficultyId",
        "difficultyName",
        "codeLength",
        "attemptCount",
        "crackedAttemptNumber",
      ]);
      break;
    case "ultimate-tic-tac-toe":
      summaryDetails = pickSummaryFields(rawDetails, [
        "mode",
        "winner",
        "moveCount",
        "playerNames",
        "microBoardsWonX",
        "microBoardsWonO",
        "microBoardsDrawn",
        "winningMacroLine",
      ]);
      break;
    case "pandhidoku":
      summaryDetails = pickSummaryFields(rawDetails, [
        "mode",
        "size",
        "level",
        "tierLabel",
        "tailMode",
        "placedCount",
      ]);
      break;
  }

  return {
    historyId,
    playId: raw.playId,
    fyudeeId: raw.fyudeeId,
    fyugoId: raw.fyugoId ?? fyugoId,
    startedAt: toIsoString(raw.startedAt),
    completedAt: toIsoString(raw.completedAt),
    ...(raw.timeTaken !== undefined ? { timeTaken: raw.timeTaken } : {}),
    ...(raw.result !== undefined ? { result: raw.result } : {}),
    ...(raw.gameVersion !== undefined ? { gameVersion: raw.gameVersion } : {}),
    createdAt: toIsoString(raw.createdAt),
    details: summaryDetails,
  };
}

export function getFyudeeStatsDocRef(
  db: Firestore,
  fyudeeId: string,
  fyugoId: PlayableFyugoId,
): DocumentReference<StoredStatsDocument<Timestamp>> {
  return db
    .collection(STATS_ROOT_COLLECTION)
    .doc(fyudeeId)
    .collection("fyugos")
    .doc(fyugoId) as DocumentReference<StoredStatsDocument<Timestamp>>;
}

export function getFyudeeHistoryCollectionRef(
  db: Firestore,
  fyudeeId: string,
  fyugoId: PlayableFyugoId,
) {
  return db
    .collection(HISTORY_ROOT_COLLECTION)
    .doc(fyudeeId)
    .collection("fyugos")
    .doc(fyugoId)
    .collection(HISTORY_SUBCOLLECTION);
}

/**
 * Fetches the authenticated Fyudee's aggregated statistics for one Fyugo.
 * Returns null if the player has not recorded any plays yet.
 */
export async function getFyudeeGoStats(
  fyudeeId: string,
  fyugoId: PlayableFyugoId,
  dbOverride?: Firestore,
): Promise<FyudeeGoStatsDto | null> {
  try {
    const db = dbOverride ?? getFirestoreDb();
    const docSnap = await getFyudeeStatsDocRef(db, fyudeeId, fyugoId).get();
    if (!docSnap.exists) {
      return null;
    }
    const data = docSnap.data();
    if (!data) {
      return null;
    }
    return serializeStatsDocument(data);
  } catch (error) {
    const classified = classifyFirestoreError(error);
    logFirestoreOperationError({
      operation: "getFyudeeGoStats",
      fyugoId,
      error,
      classified,
    });
    throw classified;
  }
}

/**
 * Fetches one page (maximum 7 lightweight summary records) of the authenticated Fyudee's history
 * from `fyudeegohistory/{fyudeeId}/fyugos/{fyugoId}/fyudeegos`
 * using Firestore field projection (`select`) and cursor pagination (`startAfter(lastDocSnapshot)`).
 */
export async function getFyudeeGoHistoryPage(params: {
  fyudeeId: string;
  fyugoId: PlayableFyugoId;
  cursor?: string | null;
  limit?: number;
  dbOverride?: Firestore;
}): Promise<{
  items: FyudeeGoHistorySummaryDto[];
  nextCursor: string | null;
  hasMore: boolean;
}> {
  const { fyudeeId, fyugoId, cursor, dbOverride } = params;
  const pageSize = Math.min(
    Math.max(1, Math.trunc(params.limit ?? FYUDEE_HISTORY_PAGE_SIZE)),
    FYUDEE_HISTORY_PAGE_SIZE,
  );
  const hasCursor = Boolean(cursor && cursor.trim().length > 0);

  try {
    const db = dbOverride ?? getFirestoreDb();
    const fyudeegosCollection = getFyudeeHistoryCollectionRef(db, fyudeeId, fyugoId);

    const orderedQuery = fyudeegosCollection
      .orderBy("completedAt", "desc")
      .orderBy("playId", "desc");

    let pageQuery = orderedQuery;
    if (cursor !== undefined && cursor !== null) {
      const cursorId = cursor.trim();
      if (!isValidHistoryCursorId(cursorId)) {
        throw new FirestoreServiceError(
          "invalid_cursor",
          "History pagination cursor format is invalid.",
          400,
        );
      }

      const cursorSnap = await fyudeegosCollection.doc(cursorId).get();
      if (!cursorSnap.exists) {
        throw new FirestoreServiceError(
          "invalid_cursor",
          "History pagination cursor is invalid or no longer exists.",
          400,
        );
      }

      const cursorData = cursorSnap.data() as Partial<StoredHistoryDocument<unknown>> | undefined;
      if (cursorData?.fyudeeId !== fyudeeId || cursorData?.fyugoId !== fyugoId) {
        throw new FirestoreServiceError(
          "invalid_cursor",
          "History pagination cursor does not match the authenticated Fyudee or Fyugo.",
          400,
        );
      }

      pageQuery = orderedQuery.startAfter(cursorSnap);
    }

    const summaryPaths = HISTORY_SUMMARY_FIELD_PATHS[fyugoId];
    const queryWithSelect =
      typeof (pageQuery as { select?: (...fields: string[]) => typeof pageQuery }).select ===
      "function"
        ? (pageQuery as { select: (...fields: string[]) => typeof pageQuery }).select(
            ...summaryPaths,
          )
        : pageQuery;

    const snapshot = await queryWithSelect.limit(pageSize).get();
    const docs = snapshot.docs;

    const items = docs.map((doc) =>
      serializeHistorySummaryDocument(
        doc.data() as StoredHistoryDocument<unknown>,
        doc.id,
        fyugoId,
      ),
    );

    let hasMore = false;
    let nextCursor: string | null = null;

    if (docs.length === pageSize) {
      const lastDoc = docs[docs.length - 1]!;
      const probeBase = orderedQuery.startAfter(lastDoc);
      const probeQuery =
        typeof (probeBase as { select?: (...fields: string[]) => typeof probeBase }).select ===
        "function"
          ? (probeBase as { select: (...fields: string[]) => typeof probeBase }).select("playId")
          : probeBase;
      const probeSnap = await probeQuery.limit(1).get();
      hasMore = !probeSnap.empty;
      nextCursor = hasMore ? lastDoc.id : null;
    }

    return {
      items,
      nextCursor,
      hasMore,
    };
  } catch (error) {
    const classified = classifyFirestoreError(error);
    if (classified.code !== "invalid_cursor") {
      logFirestoreOperationError({
        operation: "getFyudeeGoHistoryPage",
        fyugoId,
        hasCursor,
        error,
        classified,
      });
    }
    throw classified;
  }
}

/**
 * Fetches one complete historical play document by `historyId` for the authenticated Fyudee
 * and requested Fyugo. Returns null if the document does not exist or ownership mismatches.
 */
export async function getFyudeeGoHistoryDetail(params: {
  fyudeeId: string;
  fyugoId: PlayableFyugoId;
  historyId: string;
  dbOverride?: Firestore;
}): Promise<FyudeeGoHistoryDto | null> {
  const { fyudeeId, fyugoId, historyId, dbOverride } = params;
  const trimmedId = historyId.trim();

  if (!isValidHistoryCursorId(trimmedId)) {
    throw new FirestoreServiceError(
      "invalid_history_id",
      "History record identifier format is invalid.",
      400,
    );
  }

  try {
    const db = dbOverride ?? getFirestoreDb();
    const docSnap = await getFyudeeHistoryCollectionRef(db, fyudeeId, fyugoId).doc(trimmedId).get();
    if (!docSnap.exists) {
      return null;
    }

    const data = docSnap.data() as Partial<StoredHistoryDocument<unknown>> | undefined;
    if (!data || data.fyudeeId !== fyudeeId || data.fyugoId !== fyugoId) {
      return null;
    }

    return serializeHistoryDocument(data as StoredHistoryDocument<unknown>, docSnap.id);
  } catch (error) {
    const classified = classifyFirestoreError(error);
    if (classified.code !== "invalid_history_id") {
      logFirestoreOperationError({
        operation: "getFyudeeGoHistoryDetail",
        fyugoId,
        error,
        classified,
      });
    }
    throw classified;
  }
}

/**
 * Atomically creates one immutable history record under
 * `fyudeegohistory/{fyudeeId}/fyugos/{fyugoId}/fyudeegos/{historyDocumentId}`
 * and updates the corresponding aggregate statistics document inside a Firestore transaction.
 * Prevents duplicate completion submissions by checking playId existence before writing.
 */
export async function recordCompletedPlay(params: {
  fyudeeId: string;
  fyugoId: PlayableFyugoId;
  playId: string;
  startedAtIso: string;
  completedAtDate?: Date;
  validatedPlay: ValidatedCompletedPlay;
  dbOverride?: Firestore;
}): Promise<{
  duplicate: boolean;
  play: FyudeeGoHistoryDto;
  stats: FyudeeGoStatsDto;
}> {
  const { fyudeeId, fyugoId, playId, startedAtIso, validatedPlay, dbOverride } = params;
  const completedAtDate = params.completedAtDate ?? new Date();
  const startedAtDate = new Date(startedAtIso);

  const startedAtTs = Timestamp.fromDate(
    Number.isNaN(startedAtDate.getTime()) ? completedAtDate : startedAtDate,
  );
  const completedAtTs = Timestamp.fromDate(completedAtDate);

  try {
    const db = dbOverride ?? getFirestoreDb();
    const fyudeegosCollection = getFyudeeHistoryCollectionRef(db, fyudeeId, fyugoId);
    const statsRef = getFyudeeStatsDocRef(db, fyudeeId, fyugoId);

    const baseDocId = buildBaseHistoryDocumentId({
      fyugoId,
      fyudeeId,
      completedAt: completedAtDate,
    });

    const txResult = await db.runTransaction(async (tx) => {
      // All reads must occur before writes in a Firestore transaction.
      const existingByPlayIdSnap = await tx.get(
        fyudeegosCollection.where("playId", "==", playId).limit(1),
      );
      const existingStatsSnap = await tx.get(statsRef);

      if (!existingByPlayIdSnap.empty) {
        const existingDoc = existingByPlayIdSnap.docs[0]!;
        const existingPlayData = existingDoc.data() as StoredHistoryDocument<unknown>;
        const existingStatsData = existingStatsSnap.exists
          ? (existingStatsSnap.data() as StoredStatsDocument<unknown>)
          : computeNextFyudeeStats({
              existing: null,
              fyudeeId,
              fyugoId,
              play: validatedPlay,
              completedAt: completedAtTs,
              updatedAt: completedAtTs,
            });

        return {
          duplicate: true,
          play: serializeHistoryDocument(existingPlayData, existingDoc.id),
          stats: serializeStatsDocument(existingStatsData),
        };
      }

      // Resolve deterministic collision-safe document ID if another play completed in the same UTC second.
      let targetDocRef = fyudeegosCollection.doc(baseDocId);
      let targetDocId = baseDocId;

      for (let attemptIndex = 0; attemptIndex < 16; attemptIndex += 1) {
        const candidateId = buildCollisionSafeHistoryDocumentId({
          baseId: baseDocId,
          playId,
          attemptIndex,
        });
        const candidateRef = fyudeegosCollection.doc(candidateId);
        const candidateSnap = await tx.get(candidateRef);

        if (!candidateSnap.exists) {
          targetDocRef = candidateRef;
          targetDocId = candidateId;
          break;
        }

        const candidateData = candidateSnap.data() as StoredHistoryDocument<unknown> | undefined;
        if (candidateData?.playId === playId) {
          const existingStatsData = existingStatsSnap.exists
            ? (existingStatsSnap.data() as StoredStatsDocument<unknown>)
            : computeNextFyudeeStats({
                existing: null,
                fyudeeId,
                fyugoId,
                play: validatedPlay,
                completedAt: completedAtTs,
                updatedAt: completedAtTs,
              });

          return {
            duplicate: true,
            play: serializeHistoryDocument(candidateData, candidateId),
            stats: serializeStatsDocument(existingStatsData),
          };
        }

        if (attemptIndex === 15) {
          throw new FirestoreServiceError(
            "transaction_failed",
            "Unable to allocate a unique history document ID.",
            503,
          );
        }
      }

      const historyDoc: StoredHistoryDocument<Timestamp> = {
        playId,
        fyudeeId,
        fyugoId,
        startedAt: startedAtTs,
        completedAt: completedAtTs,
        timeTaken: validatedPlay.timeTaken,
        result: validatedPlay.result,
        gameVersion: validatedPlay.gameVersion,
        createdAt: completedAtTs,
        details: validatedPlay.details as unknown as Record<string, unknown>,
      };

      const existingStats = existingStatsSnap.exists
        ? (existingStatsSnap.data() as StoredStatsDocument<Timestamp>)
        : null;

      const nextStatsDoc = computeNextFyudeeStats<Timestamp>({
        existing: existingStats,
        fyudeeId,
        fyugoId,
        play: validatedPlay,
        completedAt: completedAtTs,
        updatedAt: completedAtTs,
      });

      tx.create(targetDocRef, historyDoc);
      tx.set(statsRef, nextStatsDoc);

      return {
        duplicate: false,
        play: serializeHistoryDocument(historyDoc, targetDocId),
        stats: serializeStatsDocument(nextStatsDoc),
      };
    });

    return txResult;
  } catch (error) {
    const classified = classifyFirestoreError(error);
    logFirestoreOperationError({
      operation: "recordCompletedPlay",
      fyugoId,
      error,
      classified,
    });
    throw classified;
  }
}
