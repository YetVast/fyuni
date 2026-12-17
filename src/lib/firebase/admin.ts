import "server-only";

import { cert, getApp, getApps, initializeApp, type App } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import type { FirestoreHealthResponse } from "@/types/fyudee-stats";

export interface FirebaseAdminConfig {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

export type FirebaseAdminConfigResult =
  | {
      configured: true;
      config: FirebaseAdminConfig;
    }
  | {
      configured: false;
      missingKeys: string[];
      reason: string;
    };

export type FirestoreServiceErrorCode =
  | "missing_configuration"
  | "firestore_unavailable"
  | "missing_index"
  | "invalid_cursor"
  | "invalid_history_id"
  | "transaction_failed"
  | "unexpected_error";

export class FirestoreServiceError extends Error {
  readonly code: FirestoreServiceErrorCode;
  readonly httpStatus: number;

  constructor(code: FirestoreServiceErrorCode, message: string, httpStatus: number) {
    super(message);
    this.name = "FirestoreServiceError";
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

const GLOBAL_FIREBASE_KEY = "__fyuniFirebaseAdminCache";

interface FirebaseAdminCache {
  app: App | null;
  firestore: Firestore | null;
  fingerprint: string | null;
}

function getCache(): FirebaseAdminCache {
  const globalObj = globalThis as Record<string, unknown>;
  const existing = globalObj[GLOBAL_FIREBASE_KEY] as FirebaseAdminCache | undefined;
  if (existing) {
    return existing;
  }
  const created: FirebaseAdminCache = { app: null, firestore: null, fingerprint: null };
  globalObj[GLOBAL_FIREBASE_KEY] = created;
  return created;
}

/**
 * Formats a Firebase service-account private key from environment variables,
 * converting escaped `\n` sequences into real newlines and trimming accidental quotes.
 */
export function formatFirebasePrivateKey(rawKey: string | undefined): string {
  if (!rawKey) {
    return "";
  }
  let cleaned = rawKey.trim();
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1);
  }
  return cleaned.replace(/\\n/g, "\n").trim();
}

/**
 * Reads and validates Firebase Admin credentials strictly from server-side environment variables.
 * Never exposes credentials or uses NEXT_PUBLIC_* variables.
 */
export function getFirebaseAdminConfig(): FirebaseAdminConfigResult {
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim() ?? "";
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim() ?? "";
  const privateKey = formatFirebasePrivateKey(process.env.FIREBASE_PRIVATE_KEY);

  const missingKeys: string[] = [];
  if (!projectId) {
    missingKeys.push("FIREBASE_PROJECT_ID");
  }
  if (!clientEmail) {
    missingKeys.push("FIREBASE_CLIENT_EMAIL");
  }
  if (!privateKey) {
    missingKeys.push("FIREBASE_PRIVATE_KEY");
  }

  if (missingKeys.length > 0) {
    return {
      configured: false,
      missingKeys,
      reason: `Missing required Firebase configuration: ${missingKeys.join(", ")}.`,
    };
  }

  if (!privateKey.includes("-----BEGIN") || !privateKey.includes("PRIVATE KEY-----")) {
    return {
      configured: false,
      missingKeys: ["FIREBASE_PRIVATE_KEY"],
      reason: "FIREBASE_PRIVATE_KEY is not in valid PEM format.",
    };
  }

  return {
    configured: true,
    config: {
      projectId,
      clientEmail,
      privateKey,
    },
  };
}

function buildConfigFingerprint(config: FirebaseAdminConfig): string {
  return `${config.projectId}::${config.clientEmail}::${config.privateKey.length}`;
}

/**
 * Initializes the Firebase Admin app at most once and reuses the existing instance.
 */
export function getFirebaseAdminApp(): App {
  const configResult = getFirebaseAdminConfig();
  if (!configResult.configured) {
    throw new FirestoreServiceError(
      "missing_configuration",
      "Firebase Admin SDK is not configured on the server.",
      503,
    );
  }

  const cache = getCache();
  const fingerprint = buildConfigFingerprint(configResult.config);

  if (cache.app && cache.fingerprint === fingerprint) {
    return cache.app;
  }

  const existingApps = getApps();
  if (existingApps.length > 0) {
    const existingApp = getApp();
    cache.app = existingApp;
    cache.fingerprint = fingerprint;
    return existingApp;
  }

  const app = initializeApp({
    credential: cert({
      projectId: configResult.config.projectId,
      clientEmail: configResult.config.clientEmail,
      privateKey: configResult.config.privateKey,
    }),
    projectId: configResult.config.projectId,
  });

  cache.app = app;
  cache.firestore = null;
  cache.fingerprint = fingerprint;
  return app;
}

/**
 * Returns the singleton Cloud Firestore instance via the Firebase Admin SDK.
 */
export function getFirestoreDb(): Firestore {
  const cache = getCache();
  const app = getFirebaseAdminApp();
  if (cache.firestore && cache.app === app) {
    return cache.firestore;
  }
  const db = getFirestore(app);
  cache.firestore = db;
  return db;
}

/**
 * Clears cached Firebase Admin references for isolated unit tests.
 */
export function resetFirebaseAdminCacheForTests(): void {
  const cache = getCache();
  cache.app = null;
  cache.firestore = null;
  cache.fingerprint = null;
}

/**
 * Classifies whether a thrown Firestore/Admin SDK error indicates missing configuration,
 * a missing composite index, unavailable database connectivity, or an unexpected error.
 */
export function classifyFirestoreError(error: unknown): FirestoreServiceError {
  if (error instanceof FirestoreServiceError) {
    return error;
  }

  const errObj = error as { code?: unknown; message?: unknown } | null;
  const code =
    typeof errObj?.code === "number" || typeof errObj?.code === "string"
      ? String(errObj.code).toUpperCase()
      : "";
  const message = typeof errObj?.message === "string" ? errObj.message : "";
  const upperMsg = message.toUpperCase();

  if (
    code === "9" ||
    code === "FAILED_PRECONDITION" ||
    upperMsg.includes("REQUIRES AN INDEX") ||
    (upperMsg.includes("FAILED_PRECONDITION") && upperMsg.includes("INDEX")) ||
    upperMsg.includes("CREATE_INDEX")
  ) {
    return new FirestoreServiceError(
      "missing_index",
      "FyudeeGo History requires a Cloud Firestore composite index that is not yet deployed.",
      500,
    );
  }

  const unavailableCodes = new Set([
    "5", // gRPC NOT_FOUND (e.g., Firestore database not yet provisioned)
    "7", // gRPC PERMISSION_DENIED
    "8", // gRPC RESOURCE_EXHAUSTED
    "10", // gRPC ABORTED
    "14", // gRPC UNAVAILABLE
    "16", // gRPC UNAUTHENTICATED
    "NOT_FOUND",
    "UNAVAILABLE",
    "PERMISSION_DENIED",
    "DEADLINE_EXCEEDED",
    "RESOURCE_EXHAUSTED",
    "ABORTED",
    "UNAUTHENTICATED",
    "APP/NO-APP",
  ]);

  if (
    unavailableCodes.has(code) ||
    (upperMsg.includes("DATABASE") && upperMsg.includes("DOES NOT EXIST")) ||
    upperMsg.includes("NOT_FOUND") ||
    upperMsg.includes("UNAVAILABLE") ||
    upperMsg.includes("ECONNREFUSED") ||
    upperMsg.includes("ENOTFOUND") ||
    upperMsg.includes("ETIMEDOUT") ||
    upperMsg.includes("FAILED TO PARSE PRIVATE KEY") ||
    upperMsg.includes("DECODER ROUTINES") ||
    upperMsg.includes("CREDENTIAL")
  ) {
    return new FirestoreServiceError(
      "firestore_unavailable",
      "Cloud Firestore is currently unavailable.",
      503,
    );
  }

  return new FirestoreServiceError(
    "unexpected_error",
    "An unexpected server error occurred while querying Cloud Firestore.",
    500,
  );
}

/**
 * Emits structured server logs for Firestore failures without exposing credentials,
 * private keys, authentication tokens, or sensitive personal information.
 */
export function logFirestoreOperationError(context: {
  operation: string;
  fyugoId: string;
  hasCursor?: boolean;
  error: unknown;
  classified: FirestoreServiceError;
}): void {
  const errObj = context.error as { code?: unknown; message?: unknown } | null;
  const rawCode =
    typeof errObj?.code === "number" || typeof errObj?.code === "string"
      ? String(errObj.code)
      : "UNKNOWN";
  const rawMessage =
    errObj && typeof errObj.message === "string"
      ? errObj.message
      : context.error instanceof Error
        ? context.error.message
        : String(context.error);

  const sanitizedMessage = rawMessage
    .replace(/-----BEGIN[\s\S]*?PRIVATE KEY-----/g, "[REDACTED_KEY]")
    .slice(0, 300);

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim() || "(unset)";

  console.error(
    "[FYUni Firestore Error]",
    JSON.stringify({
      event: "fyuni_firestore_error",
      operation: context.operation,
      fyugoId: context.fyugoId,
      hasCursor: Boolean(context.hasCursor),
      projectId,
      classifiedCode: context.classified.code,
      httpStatus: context.classified.httpStatus,
      rawCode,
      errorMessage: sanitizedMessage,
    }),
  );
}

/**
 * Performs a safe server-side health check distinguishing:
 * - `missing_configuration`: missing or invalid FIREBASE_* env vars
 * - `unavailable`: credentials present, but Firestore database/connectivity is unreachable
 * - `operational`: Firestore read succeeded
 *
 * Never exposes credentials, private keys, client emails, or internal stack traces.
 */
export async function checkFirestoreHealth(
  dbOverride?: Firestore,
): Promise<FirestoreHealthResponse> {
  const checkedAt = new Date().toISOString();

  if (!dbOverride) {
    const configResult = getFirebaseAdminConfig();
    if (!configResult.configured) {
      return {
        status: "missing_configuration",
        configured: false,
        available: false,
        missingKeys: configResult.missingKeys,
        message:
          "Firebase Admin credentials are not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY on the server.",
        checkedAt,
      };
    }
  }

  try {
    const db = dbOverride ?? getFirestoreDb();
    await db.collection("fyudeegostats").limit(1).get();
    return {
      status: "operational",
      configured: true,
      available: true,
      message: "Cloud Firestore is configured and operational.",
      checkedAt,
    };
  } catch {
    return {
      status: "unavailable",
      configured: true,
      available: false,
      message:
        "Firebase Admin is configured, but Cloud Firestore is currently unavailable (database provisioning or connectivity pending).",
      checkedAt,
    };
  }
}
