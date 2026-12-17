#!/usr/bin/env node
/**
 * One-time server-side migration script moving legacy FYUni history documents:
 *   fyudeegohistory/{fyudeeId}/fyugos/{fyugoId}/plays/{oldPlayId}
 * ->
 *   fyudeegohistory/{fyudeeId}/fyugos/{fyugoId}/fyudeegos/{fyugoId}_{fyudeeId}_{YYYYMMDDHHmmss}
 *
 * Stages:
 *   node scripts/migrate-fyudee-history.mjs --dry-run
 *   node scripts/migrate-fyudee-history.mjs --apply
 *   node scripts/migrate-fyudee-history.mjs --verify
 *   node scripts/migrate-fyudee-history.mjs --delete-old --confirm-delete
 */

import { createHash } from "node:crypto";
import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const HISTORY_ROOT_COLLECTION = "fyudeegohistory";
const LEGACY_SUBCOLLECTION = "plays";
const NEW_SUBCOLLECTION = "fyudeegos";
const LEGACY_PATH_RE = /^fyudeegohistory\/([^/]+)\/fyugos\/([^/]+)\/plays\/([^/]+)$/;

function formatPrivateKey(raw) {
  if (!raw) return "";
  let cleaned = raw.trim();
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1);
  }
  return cleaned.replace(/\\n/g, "\n").trim();
}

function toDateSafe(value) {
  if (value && typeof value === "object" && typeof value.toDate === "function") {
    return value.toDate();
  }
  if (value instanceof Date) return value;
  if (typeof value === "string") {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date(0);
}

function formatUtcCompactTimestamp(date) {
  const d = Number.isNaN(date.getTime()) ? new Date(0) : date;
  const pad = (n, len = 2) => String(n).padStart(len, "0");
  return (
    pad(d.getUTCFullYear(), 4) +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds())
  );
}

function sanitizeSegment(seg) {
  const cleaned = String(seg ?? "")
    .trim()
    .replace(/\//g, "_");
  return !cleaned || cleaned === "." || cleaned === ".." ? "unknown" : cleaned;
}

function buildCollisionSafeId(baseId, playId, attemptIndex) {
  if (attemptIndex <= 0) return baseId;
  const alpha = String(playId)
    .replace(/[^a-zA-Z0-9]/g, "")
    .toLowerCase();
  const suffix =
    alpha.length >= 6
      ? alpha.slice(0, 6)
      : createHash("sha256").update(String(playId)).digest("hex").slice(0, 6);
  return attemptIndex === 1 ? `${baseId}_${suffix}` : `${baseId}_${suffix}_${attemptIndex}`;
}

function canonicalize(value) {
  if (value === null || value === undefined) return value;
  if (typeof value === "object" && typeof value.toDate === "function") {
    return value.toDate().getTime();
  }
  if (value instanceof Date) return value.getTime();
  if (Array.isArray(value)) return value.map(canonicalize);
  if (typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)
      .filter(([, val]) => val !== undefined)
      .sort(([a], [b]) => a.localeCompare(b))) {
      out[k] = canonicalize(v);
    }
    return out;
  }
  return value;
}

function verifyMigratedRecord(sourceData, destData) {
  if (!destData) return false;
  for (const [key, val] of Object.entries(sourceData)) {
    if (val === undefined) continue;
    if (JSON.stringify(canonicalize(val)) !== JSON.stringify(canonicalize(destData[key]))) {
      return false;
    }
  }
  return true;
}

function parseMode(argv) {
  const args = new Set(argv.slice(2));
  if (args.has("--delete-old")) {
    if (!args.has("--confirm-delete")) {
      throw new Error("Refusing to delete old `plays` documents without --confirm-delete.");
    }
    return "delete-old";
  }
  if (args.has("--verify")) return "verify";
  if (args.has("--apply")) return "migrate";
  return "dry-run";
}

async function main() {
  const mode = parseMode(process.argv);
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = formatPrivateKey(process.env.FIREBASE_PRIVATE_KEY);

  if (!projectId || !clientEmail || !privateKey) {
    console.error(
      "Missing required environment variables: FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY.",
    );
    process.exitCode = 1;
    return;
  }

  const app =
    getApps().length > 0
      ? getApp()
      : initializeApp({
          credential: cert({ projectId, clientEmail, privateKey }),
          projectId,
        });
  const db = getFirestore(app);

  const report = {
    mode,
    projectId,
    oldRecordsFound: 0,
    newRecordsCreated: 0,
    alreadyMigrated: 0,
    failed: 0,
    oldRecordsDeleted: 0,
    wouldCreate: 0,
    errors: [],
  };

  const groupSnap = await db.collectionGroup(LEGACY_SUBCOLLECTION).get();
  const legacyDocs = groupSnap.docs
    .map((doc) => {
      const match = LEGACY_PATH_RE.exec(doc.ref.path);
      return match ? { doc, fyudeeId: match[1], fyugoId: match[2] } : null;
    })
    .filter(Boolean);

  report.oldRecordsFound = legacyDocs.length;

  for (const item of legacyDocs) {
    const sourcePath = item.doc.ref.path;
    try {
      const sourceData = { ...item.doc.data() };
      const fyudeeId =
        typeof sourceData.fyudeeId === "string" && sourceData.fyudeeId.trim()
          ? sourceData.fyudeeId.trim()
          : item.fyudeeId;
      const fyugoId =
        typeof sourceData.fyugoId === "string" && sourceData.fyugoId.trim()
          ? sourceData.fyugoId.trim()
          : item.fyugoId;
      const playId =
        typeof sourceData.playId === "string" && sourceData.playId.trim()
          ? sourceData.playId.trim()
          : item.doc.id;

      sourceData.fyudeeId = fyudeeId;
      sourceData.fyugoId = fyugoId;
      sourceData.playId = playId;

      const fyudeegosCol = db
        .collection(HISTORY_ROOT_COLLECTION)
        .doc(fyudeeId)
        .collection("fyugos")
        .doc(fyugoId)
        .collection(NEW_SUBCOLLECTION);

      const existingSnap = await fyudeegosCol.where("playId", "==", playId).limit(1).get();
      if (!existingSnap.empty) {
        const existingDoc = existingSnap.docs[0];
        if (!verifyMigratedRecord(sourceData, existingDoc.data())) {
          report.failed += 1;
          report.errors.push({
            sourcePath,
            reason: `Destination ${existingDoc.id} has mismatched data; refusing to overwrite.`,
          });
          continue;
        }
        report.alreadyMigrated += 1;
        if (mode === "delete-old") {
          await item.doc.ref.delete();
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
              ? "Destination missing in fyudeegos; source preserved."
              : "Legacy document not yet migrated.",
        });
        continue;
      }

      const baseId = `${sanitizeSegment(fyugoId)}_${sanitizeSegment(fyudeeId)}_${formatUtcCompactTimestamp(toDateSafe(sourceData.completedAt))}`;
      let targetRef = null;
      let conflictError = null;

      for (let i = 0; i < 16; i += 1) {
        const candidateId = buildCollisionSafeId(baseId, playId, i);
        const candidateRef = fyudeegosCol.doc(candidateId);
        const candidateSnap = await candidateRef.get();
        if (!candidateSnap.exists) {
          targetRef = candidateRef;
          break;
        }
        if (candidateSnap.data()?.playId === playId) {
          if (verifyMigratedRecord(sourceData, candidateSnap.data())) {
            report.alreadyMigrated += 1;
          } else {
            conflictError = `Existing destination ${candidateId} has different data.`;
          }
          targetRef = null;
          break;
        }
      }

      if (conflictError) {
        report.failed += 1;
        report.errors.push({ sourcePath, reason: conflictError });
        continue;
      }

      if (!targetRef) {
        if (!report.errors.length) {
          report.failed += 1;
          report.errors.push({ sourcePath, reason: `No free ID slot for ${baseId}.` });
        }
        continue;
      }

      if (mode === "dry-run") {
        report.wouldCreate += 1;
        continue;
      }

      await targetRef.create(sourceData);
      const verifySnap = await targetRef.get();
      if (!verifySnap.exists || !verifyMigratedRecord(sourceData, verifySnap.data())) {
        report.failed += 1;
        report.errors.push({
          sourcePath,
          reason: `Post-write verification failed for ${targetRef.path}.`,
        });
        continue;
      }

      report.newRecordsCreated += 1;
    } catch (err) {
      report.failed += 1;
      report.errors.push({
        sourcePath,
        reason: err instanceof Error ? err.message : String(err),
      });
    }
  }

  console.log(JSON.stringify(report, null, 2));
  if (report.failed > 0) {
    process.exitCode = 1;
  }
}

void main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
