import { createHash } from "node:crypto";
import type { PlayableFyugoId } from "@/types/fyudee-stats";

/**
 * Formats a Date in UTC as `YYYYMMDDHHmmss` for deterministic history document IDs.
 */
export function formatUtcCompactTimestamp(date: Date): string {
  const safeDate = Number.isNaN(date.getTime()) ? new Date(0) : date;
  const year = String(safeDate.getUTCFullYear()).padStart(4, "0");
  const month = String(safeDate.getUTCMonth() + 1).padStart(2, "0");
  const day = String(safeDate.getUTCDate()).padStart(2, "0");
  const hours = String(safeDate.getUTCHours()).padStart(2, "0");
  const minutes = String(safeDate.getUTCMinutes()).padStart(2, "0");
  const seconds = String(safeDate.getUTCSeconds()).padStart(2, "0");
  return `${year}${month}${day}${hours}${minutes}${seconds}`;
}

/**
 * Sanitizes an identifier so it cannot introduce Firestore path separators (`/`)
 * or reserved `.` / `..` segments while preserving canonical IDs intact.
 */
export function sanitizeDocumentIdSegment(segment: string): string {
  const trimmed = segment.trim().replace(/\//g, "_");
  if (!trimmed || trimmed === "." || trimmed === "..") {
    return "unknown";
  }
  return trimmed;
}

/**
 * Builds the canonical history document ID: `{fyugoId}_{fyudeeId}_{YYYYMMDDHHmmss}`.
 * Example: `1s2d_yv123_20261217022802`.
 */
export function buildBaseHistoryDocumentId(params: {
  fyugoId: PlayableFyugoId | string;
  fyudeeId: string;
  completedAt: Date;
}): string {
  const safeFyugoId = sanitizeDocumentIdSegment(params.fyugoId);
  const safeFyudeeId = sanitizeDocumentIdSegment(params.fyudeeId);
  const timestamp = formatUtcCompactTimestamp(params.completedAt);
  return `${safeFyugoId}_${safeFyudeeId}_${timestamp}`;
}

function buildShortDeterministicSuffix(seed: string): string {
  const alphanumeric = seed.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
  if (alphanumeric.length >= 6) {
    return alphanumeric.slice(0, 6);
  }
  return createHash("sha256").update(seed).digest("hex").slice(0, 6);
}

/**
 * Preserves the `{fyugoId}_{fyudeeId}_{YYYYMMDDHHmmss}` prefix and appends a short
 * deterministic suffix only when a same-second collision occurs (`attemptIndex >= 1`).
 */
export function buildCollisionSafeHistoryDocumentId(params: {
  baseId: string;
  playId: string;
  attemptIndex: number;
}): string {
  if (params.attemptIndex <= 0) {
    return params.baseId;
  }
  const suffix = buildShortDeterministicSuffix(params.playId);
  if (params.attemptIndex === 1) {
    return `${params.baseId}_${suffix}`;
  }
  return `${params.baseId}_${suffix}_${params.attemptIndex}`;
}

/**
 * Validates a pagination cursor document ID before querying Firestore.
 */
export function isValidHistoryCursorId(cursor: string): boolean {
  const trimmed = cursor.trim();
  if (!trimmed || trimmed.length > 256) {
    return false;
  }
  if (trimmed === "." || trimmed === ".." || trimmed.includes("/") || /\s/.test(trimmed)) {
    return false;
  }
  return true;
}
