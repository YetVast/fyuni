import "server-only";

import { Timestamp, type DocumentReference, type Firestore } from "firebase-admin/firestore";
import {
  classifyFirestoreError,
  FirestoreServiceError,
  getFirestoreDb,
} from "@/lib/firebase/admin";
import { computeNextFyudeeStats, type StoredStatsDocument } from "@/lib/fyudee-stats/aggregation";
import type { ValidatedCompletedPlay } from "@/lib/fyudee-stats/validation";
import {
  FYUDEE_HISTORY_PAGE_SIZE,
  type FyudeeGoHistoryDto,
  type FyudeeGoStatsDto,
  type PlayableFyugoId,
} from "@/types/fyudee-stats";

export const STATS_ROOT_COLLECTION = "fyudeegostats";
export const HISTORY_ROOT_COLLECTION = "fyudeegohistory";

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

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof (value as { toDate: unknown }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === "string") {
    return value;
  }
  return new Date(0).toISOString();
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

export function serializeHistoryDocument(raw: StoredHistoryDocument<unknown>): FyudeeGoHistoryDto {
  return {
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
    .collection("plays");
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
    throw classifyFirestoreError(error);
  }
}

/**
 * Fetches one page (maximum 7 records) of the authenticated Fyudee's history
 * for a single Fyugo using Firestore cursor pagination (`startAfter(lastDocSnapshot)`).
 */
export async function getFyudeeGoHistoryPage(params: {
  fyudeeId: string;
  fyugoId: PlayableFyugoId;
  cursor?: string | null;
  limit?: number;
  dbOverride?: Firestore;
}): Promise<{
  items: FyudeeGoHistoryDto[];
  nextCursor: string | null;
  hasMore: boolean;
}> {
  const { fyudeeId, fyugoId, cursor, dbOverride } = params;
  const pageSize = Math.min(
    Math.max(1, Math.trunc(params.limit ?? FYUDEE_HISTORY_PAGE_SIZE)),
    FYUDEE_HISTORY_PAGE_SIZE,
  );

  try {
    const db = dbOverride ?? getFirestoreDb();
    const playsCollection = getFyudeeHistoryCollectionRef(db, fyudeeId, fyugoId);

    const orderedQuery = playsCollection.orderBy("completedAt", "desc").orderBy("playId", "desc");

    let pageQuery = orderedQuery;
    if (cursor && cursor.trim()) {
      const cursorId = cursor.trim();
      const cursorSnap = await playsCollection.doc(cursorId).get();
      if (!cursorSnap.exists) {
        throw new FirestoreServiceError(
          "invalid_cursor",
          "History pagination cursor is invalid or no longer exists.",
          400,
        );
      }
      pageQuery = orderedQuery.startAfter(cursorSnap);
    }

    const snapshot = await pageQuery.limit(pageSize).get();
    const docs = snapshot.docs;

    const items = docs.map((doc) =>
      serializeHistoryDocument(doc.data() as StoredHistoryDocument<unknown>),
    );

    let hasMore = false;
    let nextCursor: string | null = null;

    if (docs.length === pageSize) {
      const lastDoc = docs[docs.length - 1]!;
      const probeSnap = await orderedQuery.startAfter(lastDoc).limit(1).get();
      hasMore = !probeSnap.empty;
      nextCursor = hasMore ? lastDoc.id : null;
    }

    return {
      items,
      nextCursor,
      hasMore,
    };
  } catch (error) {
    if (error instanceof FirestoreServiceError) {
      throw error;
    }
    throw classifyFirestoreError(error);
  }
}

/**
 * Atomically creates one immutable play history record and updates the corresponding
 * aggregate statistics document inside a single Firestore transaction.
 * Prevents duplicate completion submissions by checking playId existence first.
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
    const playRef = getFyudeeHistoryCollectionRef(db, fyudeeId, fyugoId).doc(playId);
    const statsRef = getFyudeeStatsDocRef(db, fyudeeId, fyugoId);

    const txResult = await db.runTransaction(async (tx) => {
      // All reads must occur before writes in a Firestore transaction.
      const existingPlaySnap = await tx.get(playRef);
      const existingStatsSnap = await tx.get(statsRef);

      if (existingPlaySnap.exists) {
        const existingPlayData = existingPlaySnap.data() as StoredHistoryDocument<unknown>;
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
          play: serializeHistoryDocument(existingPlayData),
          stats: serializeStatsDocument(existingStatsData),
        };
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

      tx.create(playRef, historyDoc);
      tx.set(statsRef, nextStatsDoc);

      return {
        duplicate: false,
        play: serializeHistoryDocument(historyDoc),
        stats: serializeStatsDocument(nextStatsDoc),
      };
    });

    return txResult;
  } catch (error) {
    if (error instanceof FirestoreServiceError) {
      throw error;
    }
    throw classifyFirestoreError(error);
  }
}
