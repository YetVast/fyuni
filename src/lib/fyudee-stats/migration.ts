import "server-only";

import type { DocumentReference, DocumentSnapshot, Firestore } from "firebase-admin/firestore";
import { getFirestoreDb } from "@/lib/firebase/admin";
import {
  buildBaseHistoryDocumentId,
  buildCollisionSafeHistoryDocumentId,
} from "@/lib/fyudee-stats/history-id";
import {
  HISTORY_ROOT_COLLECTION,
  HISTORY_SUBCOLLECTION,
  LEGACY_HISTORY_SUBCOLLECTION,
  toDateSafe,
} from "@/lib/fyudee-stats/repository";

export type HistoryMigrationMode = "dry-run" | "migrate" | "verify" | "delete-old";

export interface HistoryMigrationReport {
  mode: HistoryMigrationMode;
  oldRecordsFound: number;
  newRecordsCreated: number;
  alreadyMigrated: number;
  failed: number;
  oldRecordsDeleted: number;
  wouldCreate: number;
  errors: Array<{ sourcePath: string; reason: string }>;
}

const LEGACY_PLAY_PATH_PATTERN = new RegExp(
  `^${HISTORY_ROOT_COLLECTION}/([^/]+)/fyugos/([^/]+)/${LEGACY_HISTORY_SUBCOLLECTION}/([^/]+)$`,
);

function canonicalizeForComparison(value: unknown): unknown {
  if (value === null || value === undefined) {
    return value;
  }
  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof (value as { toDate: unknown }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate().getTime();
  }
  if (value instanceof Date) {
    return value.getTime();
  }
  if (Array.isArray(value)) {
    return value.map((item) => canonicalizeForComparison(item));
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b));
    const normalized: Record<string, unknown> = {};
    for (const [k, v] of entries) {
      normalized[k] = canonicalizeForComparison(v);
    }
    return normalized;
  }
  return value;
}

export function deepEqualFirestoreValues(a: unknown, b: unknown): boolean {
  return (
    JSON.stringify(canonicalizeForComparison(a)) === JSON.stringify(canonicalizeForComparison(b))
  );
}

/**
 * Verifies that a migrated destination document preserves every essential field,
 * timestamp, game result, duration, and game-specific `details` from the legacy source.
 */
export function verifyMigratedRecord(
  sourceData: Record<string, unknown>,
  destData: Record<string, unknown> | undefined,
): boolean {
  if (!destData) {
    return false;
  }

  for (const [key, sourceVal] of Object.entries(sourceData)) {
    if (sourceVal === undefined) {
      continue;
    }
    if (!deepEqualFirestoreValues(sourceVal, destData[key])) {
      return false;
    }
  }

  return true;
}

async function discoverLegacyPlayDocs(db: Firestore): Promise<
  Array<{
    ref: DocumentReference;
    data: Record<string, unknown>;
    fyudeeId: string;
    fyugoId: string;
  }>
> {
  const discovered: Array<{
    ref: DocumentReference;
    data: Record<string, unknown>;
    fyudeeId: string;
    fyugoId: string;
  }> = [];

  if (typeof (db as unknown as { collectionGroup?: unknown }).collectionGroup === "function") {
    const groupSnap = await db.collectionGroup(LEGACY_HISTORY_SUBCOLLECTION).get();
    for (const doc of groupSnap.docs) {
      const match = LEGACY_PLAY_PATH_PATTERN.exec(doc.ref.path);
      if (!match) {
        continue;
      }
      discovered.push({
        ref: doc.ref,
        data: doc.data(),
        fyudeeId: match[1]!,
        fyugoId: match[2]!,
      });
    }
    return discovered;
  }

  const rootCol = db.collection(HISTORY_ROOT_COLLECTION);
  const fyudeeRefs = await rootCol.listDocuments();
  for (const fyudeeRef of fyudeeRefs) {
    const fyugoRefs = await fyudeeRef.collection("fyugos").listDocuments();
    for (const fyugoRef of fyugoRefs) {
      const playsSnap = await fyugoRef.collection(LEGACY_HISTORY_SUBCOLLECTION).get();
      for (const doc of playsSnap.docs) {
        discovered.push({
          ref: doc.ref,
          data: doc.data(),
          fyudeeId: fyudeeRef.id,
          fyugoId: fyugoRef.id,
        });
      }
    }
  }

  return discovered;
}

/**
 * Migrates legacy history documents from:
 *   `fyudeegohistory/{fyudeeId}/fyugos/{fyugoId}/plays/{oldPlayId}`
 * to:
 *   `fyudeegohistory/{fyudeeId}/fyugos/{fyugoId}/fyudeegos/{newHistoryDocumentId}`
 *
 * Stages are explicitly separated (`dry-run`, `migrate`, `verify`, `delete-old`).
 * Initial migration never deletes source documents; `delete-old` deletes a source
 * document ONLY after verifying the destination document exists and matches every field.
 */
export async function migrateLegacyHistoryRecords(params: {
  mode: HistoryMigrationMode;
  dbOverride?: Firestore;
}): Promise<HistoryMigrationReport> {
  const { mode, dbOverride } = params;
  const db = dbOverride ?? getFirestoreDb();

  const report: HistoryMigrationReport = {
    mode,
    oldRecordsFound: 0,
    newRecordsCreated: 0,
    alreadyMigrated: 0,
    failed: 0,
    oldRecordsDeleted: 0,
    wouldCreate: 0,
    errors: [],
  };

  const legacyDocs = await discoverLegacyPlayDocs(db);
  report.oldRecordsFound = legacyDocs.length;

  for (const legacy of legacyDocs) {
    const sourcePath = legacy.ref.path;
    try {
      const sourceData: Record<string, unknown> = { ...legacy.data };
      const fyudeeId =
        typeof sourceData.fyudeeId === "string" && sourceData.fyudeeId.trim()
          ? sourceData.fyudeeId.trim()
          : legacy.fyudeeId;
      const fyugoId =
        typeof sourceData.fyugoId === "string" && sourceData.fyugoId.trim()
          ? sourceData.fyugoId.trim()
          : legacy.fyugoId;
      const playId =
        typeof sourceData.playId === "string" && sourceData.playId.trim()
          ? sourceData.playId.trim()
          : legacy.ref.id;

      sourceData.fyudeeId = fyudeeId;
      sourceData.fyugoId = fyugoId;
      sourceData.playId = playId;

      const fyudeegosCol = db
        .collection(HISTORY_ROOT_COLLECTION)
        .doc(fyudeeId)
        .collection("fyugos")
        .doc(fyugoId)
        .collection(HISTORY_SUBCOLLECTION);

      // Check whether this playId already exists in the new `fyudeegos` subcollection.
      const existingByPlayId = await fyudeegosCol.where("playId", "==", playId).limit(1).get();
      if (!existingByPlayId.empty) {
        const existingDoc = existingByPlayId.docs[0]!;
        const matches = verifyMigratedRecord(sourceData, existingDoc.data());
        if (!matches) {
          report.failed += 1;
          report.errors.push({
            sourcePath,
            reason: `Destination document ${existingDoc.id} shares playId=${playId} but has mismatched data; refusing to overwrite.`,
          });
          continue;
        }

        report.alreadyMigrated += 1;
        if (mode === "delete-old") {
          await legacy.ref.delete();
          report.oldRecordsDeleted += 1;
        }
        continue;
      }

      if (mode === "verify" || mode === "delete-old") {
        report.failed += 1;
        report.errors.push({
          sourcePath,
          reason:
            mode === "delete-old"
              ? "Destination document missing in fyudeegos; refusing to delete source."
              : "Legacy document has not been migrated to fyudeegos yet.",
        });
        continue;
      }

      const completedAtDate = toDateSafe(sourceData.completedAt);
      const baseId = buildBaseHistoryDocumentId({
        fyugoId,
        fyudeeId,
        completedAt: completedAtDate,
      });

      let targetRef: DocumentReference | null = null;
      let matchedExisting: DocumentSnapshot | null = null;

      for (let attemptIndex = 0; attemptIndex < 16; attemptIndex += 1) {
        const candidateId = buildCollisionSafeHistoryDocumentId({
          baseId,
          playId,
          attemptIndex,
        });
        const candidateRef = fyudeegosCol.doc(candidateId);
        const candidateSnap = await candidateRef.get();

        if (!candidateSnap.exists) {
          targetRef = candidateRef;
          break;
        }

        const candidateData = candidateSnap.data();
        if (candidateData?.playId === playId) {
          matchedExisting = candidateSnap;
          break;
        }
      }

      if (matchedExisting) {
        if (verifyMigratedRecord(sourceData, matchedExisting.data())) {
          report.alreadyMigrated += 1;
        } else {
          report.failed += 1;
          report.errors.push({
            sourcePath,
            reason: `Existing destination document ${matchedExisting.id} contains different data; refusing to overwrite.`,
          });
        }
        continue;
      }

      if (!targetRef) {
        report.failed += 1;
        report.errors.push({
          sourcePath,
          reason: `Exhausted collision-safe document ID slots for baseId=${baseId}.`,
        });
        continue;
      }

      if (mode === "dry-run") {
        report.wouldCreate += 1;
        continue;
      }

      // Write destination document (create fails if doc already exists) and verify read-back.
      await targetRef.create(sourceData);
      const verifiedSnap = await targetRef.get();
      if (!verifiedSnap.exists || !verifyMigratedRecord(sourceData, verifiedSnap.data())) {
        report.failed += 1;
        report.errors.push({
          sourcePath,
          reason: `Post-write verification failed for destination ${targetRef.path}; source preserved.`,
        });
        continue;
      }

      report.newRecordsCreated += 1;
    } catch (error) {
      report.failed += 1;
      report.errors.push({
        sourcePath,
        reason: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return report;
}
