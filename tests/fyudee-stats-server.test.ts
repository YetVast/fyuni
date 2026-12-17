import { NextRequest } from "next/server";
import { Timestamp } from "firebase-admin/firestore";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signHs256Jwt } from "@yetvast/auth/server";
import { GET as historyDetailGet } from "@/app/api/fyugos/[fyugoId]/history/[historyId]/route";
import { GET as historyGet } from "@/app/api/fyugos/[fyugoId]/history/route";
import { POST as completePlayPost } from "@/app/api/fyugos/[fyugoId]/plays/complete/route";
import { POST as startPlayPost } from "@/app/api/fyugos/[fyugoId]/plays/start/route";
import { GET as firestoreHealthGet } from "@/app/api/health/firestore/route";
import { FYUNI_CSRF_COOKIE, FYUNI_SESSION_COOKIE } from "@/lib/auth/session";
import * as firebaseAdmin from "@/lib/firebase/admin";
import {
  checkFirestoreHealth,
  classifyFirestoreError,
  formatFirebasePrivateKey,
  getFirebaseAdminConfig,
  resetFirebaseAdminCacheForTests,
} from "@/lib/firebase/admin";
import {
  buildBaseHistoryDocumentId,
  buildCollisionSafeHistoryDocumentId,
  formatUtcCompactTimestamp,
} from "@/lib/fyudee-stats/history-id";
import { migrateLegacyHistoryRecords } from "@/lib/fyudee-stats/migration";
import { issuePlaySession, verifyPlaySessionToken } from "@/lib/fyudee-stats/play-session";
import {
  getFyudeeGoHistoryPage,
  getFyudeeGoStats,
  recordCompletedPlay,
} from "@/lib/fyudee-stats/repository";
import { validatePlayCompletion } from "@/lib/fyudee-stats/validation";
import { generateUniquePuzzle } from "@/lib/fyugos/pandhidoku/generator";
import type {
  FyudeeHistoryApiResponse,
  FyudeeHistoryDetailApiResponse,
  OneS2dHistoryDetails,
  PandhidokuHistoryDetails,
  PlayCompletionResponse,
  PlaySessionStartResponse,
  UltimateTicTacToeHistoryDetails,
} from "@/types/fyudee-stats";

const TEST_SESSION_SECRET = "fyuni-test-session-secret-at-least-32-chars";
const TEST_APP_ORIGIN = "https://fyuni.yetvast.com";

// ---------------------------------------------------------------------------
// In-memory Firestore mock supporting collections, queries, transactions & CG
// ---------------------------------------------------------------------------

interface MockDocSnapshot {
  id: string;
  ref: ReturnType<InMemoryFirestoreMock["makeDocRef"]>;
  exists: boolean;
  data: () => Record<string, unknown> | undefined;
}

class InMemoryFirestoreMock {
  private store = new Map<string, Record<string, unknown>>();
  public failTransactions = false;
  public failReads = false;
  public failMissingIndexOnHistoryQuery = false;
  public failWritesOnPrefix: string | null = null;
  public observedLimits: number[] = [];
  public observedSelectCalls: string[][] = [];

  private getComparableValue(val: unknown): number | string {
    if (val instanceof Timestamp) {
      return val.toMillis();
    }
    if (
      val &&
      typeof val === "object" &&
      "toMillis" in val &&
      typeof (val as { toMillis: unknown }).toMillis === "function"
    ) {
      return (val as { toMillis: () => number }).toMillis();
    }
    if (val instanceof Date) {
      return val.getTime();
    }
    if (typeof val === "number" || typeof val === "string") {
      return val;
    }
    return 0;
  }

  public makeDocRef(path: string) {
    const parts = path.split("/");
    const id = parts[parts.length - 1] ?? "";

    const getSnapshot = (): MockDocSnapshot => {
      const data = this.store.get(path);
      return {
        id,
        ref: docRef,
        exists: data !== undefined,
        data: () => (data ? { ...data } : undefined),
      };
    };

    const docRef = {
      id,
      path,
      collection: (subName: string) => this.makeCollectionRef(`${path}/${subName}`),
      get: async () => {
        if (this.failReads) {
          const err = new Error("5 NOT_FOUND: Cloud Firestore database does not exist");
          (err as unknown as { code: number }).code = 5;
          throw err;
        }
        return getSnapshot();
      },
      create: async (data: Record<string, unknown>) => {
        if (this.failWritesOnPrefix && path.startsWith(this.failWritesOnPrefix)) {
          throw new Error("Simulated write failure during migration");
        }
        docRef._createSync(data);
      },
      set: async (data: Record<string, unknown>) => {
        if (this.failWritesOnPrefix && path.startsWith(this.failWritesOnPrefix)) {
          throw new Error("Simulated write failure");
        }
        docRef._setSync(data);
      },
      delete: async () => {
        this.store.delete(path);
      },
      _getSync: getSnapshot,
      _setSync: (data: Record<string, unknown>) => {
        this.store.set(path, { ...data });
      },
      _createSync: (data: Record<string, unknown>) => {
        if (this.store.has(path)) {
          throw new Error(`Document already exists at ${path}`);
        }
        this.store.set(path, { ...data });
      },
    };

    return docRef;
  }

  private projectFieldPaths(
    docData: Record<string, unknown>,
    selectFields: string[],
  ): Record<string, unknown> {
    const projected: Record<string, unknown> = {};
    for (const fieldPath of selectFields) {
      const parts = fieldPath.split(".");
      let src: unknown = docData;
      for (const part of parts) {
        if (src && typeof src === "object" && part in (src as Record<string, unknown>)) {
          src = (src as Record<string, unknown>)[part];
        } else {
          src = undefined;
          break;
        }
      }
      if (src === undefined) {
        continue;
      }
      let target: Record<string, unknown> = projected;
      for (let i = 0; i < parts.length - 1; i += 1) {
        const key = parts[i]!;
        if (!target[key] || typeof target[key] !== "object") {
          target[key] = {};
        }
        target = target[key] as Record<string, unknown>;
      }
      target[parts[parts.length - 1]!] = src;
    }
    return projected;
  }

  private makeQuery(opts: {
    path: string;
    isCollectionGroup: boolean;
    whereFilters: Array<{ field: string; op: string; value: unknown }>;
    orderByFields: Array<{ field: string; dir: "asc" | "desc" }>;
    cursorDoc: MockDocSnapshot | null;
    limitCount: number | null;
    selectFields: string[] | null;
  }) {
    const executeQuery = async () => {
      if (this.failReads) {
        const err = new Error("14 UNAVAILABLE: Firestore unreachable");
        (err as unknown as { code: number }).code = 14;
        throw err;
      }

      if (this.failMissingIndexOnHistoryQuery && opts.orderByFields.length > 1) {
        const err = new Error(
          "9 FAILED_PRECONDITION: The query requires an index. You can create it here: https://console.firebase.google.com/...",
        );
        (err as unknown as { code: number }).code = 9;
        throw err;
      }

      if (opts.limitCount !== null) {
        this.observedLimits.push(opts.limitCount);
      }
      if (opts.selectFields) {
        this.observedSelectCalls.push([...opts.selectFields]);
      }

      const matchingEntries: Array<{ path: string; id: string; data: Record<string, unknown> }> =
        [];
      for (const [docPath, docData] of this.store.entries()) {
        if (opts.isCollectionGroup) {
          const segments = docPath.split("/");
          const parentCol = segments[segments.length - 2];
          if (parentCol !== opts.path) continue;
        } else {
          const prefix = `${opts.path}/`;
          if (!docPath.startsWith(prefix)) continue;
          const remainder = docPath.slice(prefix.length);
          if (remainder.includes("/")) continue;
        }

        let matchesWhere = true;
        for (const filter of opts.whereFilters) {
          if (filter.op === "==" && docData[filter.field] !== filter.value) {
            matchesWhere = false;
            break;
          }
        }
        if (!matchesWhere) continue;

        const segments = docPath.split("/");
        matchingEntries.push({
          path: docPath,
          id: segments[segments.length - 1] ?? "",
          data: { ...docData },
        });
      }

      if (opts.orderByFields.length > 0) {
        matchingEntries.sort((a, b) => {
          for (const { field, dir } of opts.orderByFields) {
            const av = this.getComparableValue(a.data[field]);
            const bv = this.getComparableValue(b.data[field]);
            if (av < bv) return dir === "asc" ? -1 : 1;
            if (av > bv) return dir === "asc" ? 1 : -1;
          }
          return 0;
        });
      }

      let filtered = matchingEntries;
      if (opts.cursorDoc && opts.cursorDoc.exists) {
        const cursorIdx = matchingEntries.findIndex((entry) => entry.id === opts.cursorDoc!.id);
        if (cursorIdx !== -1) {
          filtered = matchingEntries.slice(cursorIdx + 1);
        }
      }

      if (opts.limitCount !== null) {
        filtered = filtered.slice(0, opts.limitCount);
      }

      const docs = filtered.map((entry) => {
        const projected = opts.selectFields
          ? this.projectFieldPaths(entry.data, opts.selectFields)
          : { ...entry.data };
        return {
          id: entry.id,
          ref: this.makeDocRef(entry.path),
          exists: true,
          data: () => ({ ...projected }),
        };
      });

      return {
        docs,
        empty: docs.length === 0,
      };
    };

    const queryObj = {
      _isMockQuery: true as const,
      where: (field: string, op: string, value: unknown) =>
        this.makeQuery({
          ...opts,
          whereFilters: [...opts.whereFilters, { field, op, value }],
        }),
      orderBy: (field: string, dir: "asc" | "desc" = "asc") =>
        this.makeQuery({
          ...opts,
          orderByFields: [...opts.orderByFields, { field, dir }],
        }),
      startAfter: (cursorDoc: MockDocSnapshot) =>
        this.makeQuery({
          ...opts,
          cursorDoc,
        }),
      select: (...fields: string[]) =>
        this.makeQuery({
          ...opts,
          selectFields: fields,
        }),
      limit: (count: number) =>
        this.makeQuery({
          ...opts,
          limitCount: count,
        }),
      get: () => executeQuery(),
    };

    return queryObj;
  }

  private makeCollectionRef(path: string) {
    return {
      doc: (id: string) => this.makeDocRef(`${path}/${id}`),
      where: (field: string, op: string, value: unknown) =>
        this.makeQuery({
          path,
          isCollectionGroup: false,
          whereFilters: [{ field, op, value }],
          orderByFields: [],
          cursorDoc: null,
          limitCount: null,
          selectFields: null,
        }),
      orderBy: (field: string, dir: "asc" | "desc" = "asc") =>
        this.makeQuery({
          path,
          isCollectionGroup: false,
          whereFilters: [],
          orderByFields: [{ field, dir }],
          cursorDoc: null,
          limitCount: null,
          selectFields: null,
        }),
      select: (...fields: string[]) =>
        this.makeQuery({
          path,
          isCollectionGroup: false,
          whereFilters: [],
          orderByFields: [],
          cursorDoc: null,
          limitCount: null,
          selectFields: fields,
        }),
      limit: (count: number) =>
        this.makeQuery({
          path,
          isCollectionGroup: false,
          whereFilters: [],
          orderByFields: [],
          cursorDoc: null,
          limitCount: count,
          selectFields: null,
        }),
    };
  }

  collection(name: string) {
    return this.makeCollectionRef(name);
  }

  collectionGroup(collectionId: string) {
    return this.makeQuery({
      path: collectionId,
      isCollectionGroup: true,
      whereFilters: [],
      orderByFields: [],
      cursorDoc: null,
      limitCount: null,
      selectFields: null,
    });
  }

  async runTransaction<T>(fn: (tx: unknown) => Promise<T>): Promise<T> {
    if (this.failTransactions) {
      const err = new Error("10 ABORTED: Transaction failed");
      (err as unknown as { code: number }).code = 10;
      throw err;
    }

    const pendingOps: Array<() => void> = [];
    const tx = {
      get: async (
        target:
          | ReturnType<InMemoryFirestoreMock["makeDocRef"]>
          | ReturnType<InMemoryFirestoreMock["makeQuery"]>,
      ) => {
        if ("_isMockQuery" in target && target._isMockQuery) {
          return target.get();
        }
        return (target as ReturnType<InMemoryFirestoreMock["makeDocRef"]>)._getSync();
      },
      create: (
        docRef: ReturnType<InMemoryFirestoreMock["makeDocRef"]>,
        data: Record<string, unknown>,
      ) => {
        pendingOps.push(() => docRef._createSync(data));
      },
      set: (
        docRef: ReturnType<InMemoryFirestoreMock["makeDocRef"]>,
        data: Record<string, unknown>,
      ) => {
        pendingOps.push(() => docRef._setSync(data));
      },
    };

    const result = await fn(tx);
    for (const op of pendingOps) {
      op();
    }
    return result;
  }

  seedDocument(path: string, data: Record<string, unknown>) {
    this.store.set(path, { ...data });
  }

  getDocument(path: string) {
    return this.store.get(path);
  }

  countCollection(prefixPath: string): number {
    let count = 0;
    const prefix = `${prefixPath}/`;
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix) && !key.slice(prefix.length).includes("/")) {
        count += 1;
      }
    }
    return count;
  }

  listCollectionIds(prefixPath: string): string[] {
    const ids: string[] = [];
    const prefix = `${prefixPath}/`;
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix) && !key.slice(prefix.length).includes("/")) {
        ids.push(key.slice(prefix.length));
      }
    }
    return ids;
  }
}

function createSignedFyudeeCookie(yvUserId: string, expOffsetSeconds = 3600): string {
  const now = Math.floor(Date.now() / 1000);
  return signHs256Jwt(
    {
      iss: "fyuni",
      aud: "fyuni-session",
      sub: yvUserId,
      jti: `jti-${yvUserId}`,
      iat: now,
      exp: now + expOffsetSeconds,
      yvUserId,
      displayName: `Player ${yvUserId}`,
      email: `${yvUserId}@example.com`,
      provider: "google",
    },
    TEST_SESSION_SECRET,
  );
}

function buildAuthenticatedRequest(
  url: string,
  options: {
    method?: "GET" | "POST";
    yvUserId?: string;
    sessionTokenOverride?: string;
    csrfToken?: string;
    body?: unknown;
  } = {},
): NextRequest {
  const method = options.method ?? "GET";
  const csrf = options.csrfToken ?? "csrf-token-1234567890";
  const sessionToken =
    options.sessionTokenOverride ??
    (options.yvUserId ? createSignedFyudeeCookie(options.yvUserId) : undefined);

  const headers = new Headers({
    origin: TEST_APP_ORIGIN,
    "x-fyuni-csrf": csrf,
  });

  const cookieParts: string[] = [];
  if (sessionToken) {
    cookieParts.push(`${FYUNI_SESSION_COOKIE}=${sessionToken}`);
  }
  if (sessionToken || options.csrfToken) {
    cookieParts.push(`${FYUNI_CSRF_COOKIE}=${csrf}`);
  }
  if (cookieParts.length > 0) {
    headers.set("cookie", cookieParts.join("; "));
  }
  if (options.body !== undefined) {
    headers.set("content-type", "application/json");
  }

  return new NextRequest(url, {
    method,
    headers,
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });
}

describe("FYUni Fyudee Statistics, FyudeeGo History & Firebase Integration", () => {
  const originalEnv = { ...process.env };
  let mockDb: InMemoryFirestoreMock;

  beforeEach(() => {
    resetFirebaseAdminCacheForTests();
    mockDb = new InMemoryFirestoreMock();
    process.env = {
      ...originalEnv,
      NODE_ENV: "test",
      NEXT_PUBLIC_SITE_URL: TEST_APP_ORIGIN,
      FYUNI_SESSION_SECRET: TEST_SESSION_SECRET,
    };
    delete process.env.FIREBASE_PROJECT_ID;
    delete process.env.FIREBASE_CLIENT_EMAIL;
    delete process.env.FIREBASE_PRIVATE_KEY;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    resetFirebaseAdminCacheForTests();
    vi.restoreAllMocks();
  });

  describe("History document ID convention & collision safety", () => {
    it("formats {fyugoId}_{fyudeeId}_{YYYYMMDDHHmmss} in UTC and appends deterministic suffix only on collision", () => {
      const completedAt = new Date("2026-12-17T02:28:02.456Z");
      expect(formatUtcCompactTimestamp(completedAt)).toBe("20261217022802");

      const baseId = buildBaseHistoryDocumentId({
        fyugoId: "1s2d",
        fyudeeId: "yv123",
        completedAt,
      });
      expect(baseId).toBe("1s2d_yv123_20261217022802");

      expect(
        buildCollisionSafeHistoryDocumentId({
          baseId,
          playId: "uuid-abc-123",
          attemptIndex: 0,
        }),
      ).toBe("1s2d_yv123_20261217022802");

      const collided1 = buildCollisionSafeHistoryDocumentId({
        baseId,
        playId: "9f8e7d6c-5b4a-3210-fedc-ba9876543210",
        attemptIndex: 1,
      });
      expect(collided1).toBe("1s2d_yv123_20261217022802_9f8e7d");
    });

    it("writes same-second completions with collision-safe IDs without overwriting prior records", async () => {
      const fixedDate = new Date("2026-12-17T02:28:02.000Z");
      const v1 = validatePlayCompletion(
        "1s2d",
        {
          difficultyId: "easy",
          status: "won",
          timeTaken: 10,
          revealedSecret: "1234",
          attempts: [{ attemptNumber: 1, guess: "1234", spotOn: 4, displaced: 0, result: "4S0D" }],
        },
        10,
      );
      expect(v1.ok).toBe(true);
      if (!v1.ok) return;

      const r1 = await recordCompletedPlay({
        fyudeeId: "yv123",
        fyugoId: "1s2d",
        playId: "play-same-sec-1",
        startedAtIso: "2026-12-17T02:27:52.000Z",
        completedAtDate: fixedDate,
        validatedPlay: v1.data,
        dbOverride: mockDb as never,
      });

      const r2 = await recordCompletedPlay({
        fyudeeId: "yv123",
        fyugoId: "1s2d",
        playId: "play-same-sec-2",
        startedAtIso: "2026-12-17T02:27:55.000Z",
        completedAtDate: fixedDate,
        validatedPlay: v1.data,
        dbOverride: mockDb as never,
      });

      expect(r1.play.historyId).toBe("1s2d_yv123_20261217022802");
      expect(r2.play.historyId).toMatch(/^1s2d_yv123_20261217022802_/);
      expect(r2.play.historyId).not.toBe(r1.play.historyId);
      expect(mockDb.countCollection("fyudeegohistory/yv123/fyugos/1s2d/fyudeegos")).toBe(2);
    });
  });

  describe("Firebase configuration, error classification & structured logging", () => {
    it("distinguishes missing configuration, unavailable Firestore, missing composite index, and unexpected errors without leaking secrets", async () => {
      const missingRes = await firestoreHealthGet();
      const missingBody = await missingRes.json();
      expect(missingRes.status).toBe(503);
      expect(missingBody.status).toBe("missing_configuration");
      expect(missingBody.configured).toBe(false);
      expect(missingBody.available).toBe(false);
      expect(missingBody.missingKeys).toEqual([
        "FIREBASE_PROJECT_ID",
        "FIREBASE_CLIENT_EMAIL",
        "FIREBASE_PRIVATE_KEY",
      ]);

      process.env.FIREBASE_PROJECT_ID = "fyuniverse-ff341";
      process.env.FIREBASE_CLIENT_EMAIL =
        "firebase-adminsdk@fyuniverse-ff341.iam.gserviceaccount.com";
      process.env.FIREBASE_PRIVATE_KEY =
        '"-----BEGIN PRIVATE KEY-----\\nMOCKKEYDATA\\n-----END PRIVATE KEY-----\\n"';

      const parsedConfig = getFirebaseAdminConfig();
      expect(parsedConfig.configured).toBe(true);
      if (parsedConfig.configured) {
        expect(parsedConfig.config.privateKey).toContain("\nMOCKKEYDATA\n");
        expect(parsedConfig.config.privateKey.startsWith('"')).toBe(false);
      }

      expect(formatFirebasePrivateKey("line1\\nline2")).toBe("line1\nline2");

      mockDb.failReads = true;
      const unavailableHealth = await checkFirestoreHealth(mockDb as never);
      expect(unavailableHealth.status).toBe("unavailable");
      expect(JSON.stringify(unavailableHealth)).not.toContain("MOCKKEYDATA");
      expect(JSON.stringify(unavailableHealth)).not.toContain("iam.gserviceaccount.com");

      mockDb.failReads = false;
      const operationalHealth = await checkFirestoreHealth(mockDb as never);
      expect(operationalHealth.status).toBe("operational");

      // Missing composite index error classification (gRPC code 9 FAILED_PRECONDITION)
      const indexErr = Object.assign(
        new Error("9 FAILED_PRECONDITION: The query requires an index."),
        { code: 9 },
      );
      const classifiedIndex = classifyFirestoreError(indexErr);
      expect(classifiedIndex.code).toBe("missing_index");
      expect(classifiedIndex.httpStatus).toBe(500);

      // History API returns HTTP 500 with missing_index and logs structured context safely
      vi.spyOn(firebaseAdmin, "getFirestoreDb").mockReturnValue(mockDb as never);
      const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      mockDb.failMissingIndexOnHistoryQuery = true;

      const missingIdxRes = await historyGet(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/history`, {
          yvUserId: "yv_usr_idx",
        }),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(missingIdxRes.status).toBe(500);
      const missingIdxBody = await missingIdxRes.json();
      expect(missingIdxBody.code).toBe("missing_index");
      expect(missingIdxBody.error).toBe("missing_index");
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        "[FYUni Firestore Error]",
        expect.stringContaining('"classifiedCode":"missing_index"'),
      );
      const loggedStr = String(consoleErrorSpy.mock.calls[0]?.[1] ?? "");
      expect(loggedStr).toContain('"fyugoId":"1s2d"');
      expect(loggedStr).toContain('"operation":"getFyudeeGoHistoryPage"');
      expect(loggedStr).toContain('"projectId":"fyuniverse-ff341"');
      expect(loggedStr).not.toContain("MOCKKEYDATA");
      expect(loggedStr).not.toContain("yv_usr_idx");

      // Firestore unavailable -> HTTP 503
      mockDb.failMissingIndexOnHistoryQuery = false;
      mockDb.failReads = true;
      const unavailableRes = await historyGet(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/history`, {
          yvUserId: "yv_usr_idx",
        }),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(unavailableRes.status).toBe(503);
      expect((await unavailableRes.json()).code).toBe("firestore_unavailable");
    });
  });

  describe("Authentication & cross-user history isolation", () => {
    it("rejects unauthorized requests and isolates history & cursors strictly by session.yvUserId", async () => {
      vi.spyOn(firebaseAdmin, "getFirestoreDb").mockReturnValue(mockDb as never);

      // Guest -> 401
      const guestHistRes = await historyGet(
        new NextRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/history`),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(guestHistRes.status).toBe(401);

      // Expired session -> 401 + cleared cookie
      const expiredToken = createSignedFyudeeCookie("yv_usr_expired", -60);
      const expiredRes = await historyGet(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/history`, {
          sessionTokenOverride: expiredToken,
        }),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(expiredRes.status).toBe(401);
      expect(expiredRes.cookies.get(FYUNI_SESSION_COOKIE)?.value).toBe("");

      // Seed history doc for User A
      const ts = Timestamp.fromDate(new Date("2026-12-17T02:28:02.000Z"));
      const userADocId = "1s2d_yv_usr_alpha_20261217022802";
      mockDb.seedDocument(`fyudeegohistory/yv_usr_alpha/fyugos/1s2d/fyudeegos/${userADocId}`, {
        playId: "play-alpha-1",
        fyudeeId: "yv_usr_alpha",
        fyugoId: "1s2d",
        startedAt: ts,
        completedAt: ts,
        timeTaken: 12,
        result: "won",
        gameVersion: "1.0.0",
        createdAt: ts,
        details: {
          difficultyId: "easy",
          difficultyName: "Easy",
          codeLength: 4,
          attemptCount: 1,
          crackedAttemptNumber: 1,
          revealedSecret: "1234",
          attempts: [],
        },
      });

      // User B tries to read User A's history by passing query param or User A's cursor -> isolated!
      const userBRes = await historyGet(
        buildAuthenticatedRequest(
          `${TEST_APP_ORIGIN}/api/fyugos/1s2d/history?fyudeeId=yv_usr_alpha`,
          { yvUserId: "yv_usr_beta" },
        ),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(userBRes.status).toBe(200);
      expect(((await userBRes.json()) as FyudeeHistoryApiResponse).items).toEqual([]);

      const crossCursorRes = await historyGet(
        buildAuthenticatedRequest(
          `${TEST_APP_ORIGIN}/api/fyugos/1s2d/history?cursor=${encodeURIComponent(userADocId)}`,
          { yvUserId: "yv_usr_beta" },
        ),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(crossCursorRes.status).toBe(400);
      expect((await crossCursorRes.json()).code).toBe("invalid_cursor");

      // Cross-user playToken rejection
      const userAStartRes = await startPlayPost(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/plays/start`, {
          method: "POST",
          yvUserId: "yv_usr_alpha",
        }),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      const userAStart = (await userAStartRes.json()) as PlaySessionStartResponse;

      const userBCompleteRes = await completePlayPost(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/plays/complete`, {
          method: "POST",
          yvUserId: "yv_usr_beta",
          body: {
            playToken: userAStart.playToken,
            data: {
              difficultyId: "easy",
              status: "won",
              timeTaken: 15,
              revealedSecret: "5234",
              attempts: [
                { attemptNumber: 1, guess: "5234", spotOn: 4, displaced: 0, result: "4S0D" },
              ],
            },
          },
        }),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(userBCompleteRes.status).toBe(403);
      expect(verifyPlaySessionToken(userAStart.playToken, "yv_usr_alpha", "pandhidoku").ok).toBe(
        false,
      );
    });
  });

  describe("Play completion across all three Fyugos, duplicate retry & stats isolation", () => {
    it("saves and retrieves history under fyudeegos for 1s2d, ultimate-tic-tac-toe, and pandhidoku, and prevents duplicate retries across seconds", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-17T02:28:02.000Z"));
      vi.spyOn(firebaseAdmin, "getFirestoreDb").mockReturnValue(mockDb as never);

      // 1. 1s2d completion
      const start1 = await startPlayPost(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/plays/start`, {
          method: "POST",
          yvUserId: "yv_usr_p1",
        }),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      const s1 = (await start1.json()) as PlaySessionStartResponse;

      const complete1Payload = {
        playToken: s1.playToken,
        data: {
          difficultyId: "easy",
          status: "won",
          timeTaken: 30,
          revealedSecret: "5234",
          attempts: [
            { attemptNumber: 1, guess: "4631", spotOn: 1, displaced: 1, result: "1S1D" },
            { attemptNumber: 2, guess: "5234", spotOn: 4, displaced: 0, result: "4S0D" },
          ],
        },
      };

      const comp1 = await completePlayPost(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/plays/complete`, {
          method: "POST",
          yvUserId: "yv_usr_p1",
          body: complete1Payload,
        }),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(comp1.status).toBe(201);
      const c1Body = (await comp1.json()) as PlayCompletionResponse;
      expect(c1Body.duplicate).toBe(false);
      expect(c1Body.play.historyId).toBe("1s2d_yv_usr_p1_20261217022802");

      // Advance clock by 5 seconds and retry exact same playToken -> MUST still detect duplicate!
      vi.setSystemTime(new Date("2026-12-17T02:28:07.000Z"));
      const retry1 = await completePlayPost(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/plays/complete`, {
          method: "POST",
          yvUserId: "yv_usr_p1",
          body: complete1Payload,
        }),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(retry1.status).toBe(200);
      const retryBody = (await retry1.json()) as PlayCompletionResponse;
      expect(retryBody.duplicate).toBe(true);
      expect(retryBody.stats.totalPlays).toBe(1);
      expect(mockDb.countCollection("fyudeegohistory/yv_usr_p1/fyugos/1s2d/fyudeegos")).toBe(1);

      // Retrieve 1s2d history via API (lightweight summary projection only!)
      const h1Res = await historyGet(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/history`, {
          yvUserId: "yv_usr_p1",
        }),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(h1Res.status).toBe(200);
      const h1Body = (await h1Res.json()) as FyudeeHistoryApiResponse;
      expect(h1Body.items).toHaveLength(1);
      expect(h1Body.items[0]?.historyId).toBe("1s2d_yv_usr_p1_20261217022802");
      expect(h1Body.items[0]?.details).not.toHaveProperty("attempts");
      expect(h1Body.items[0]?.details).not.toHaveProperty("revealedSecret");
      expect(mockDb.observedSelectCalls.length).toBeGreaterThan(0);

      // Retrieve full 1s2d historical record via Detail API
      const d1Res = await historyDetailGet(
        buildAuthenticatedRequest(
          `${TEST_APP_ORIGIN}/api/fyugos/1s2d/history/1s2d_yv_usr_p1_20261217022802`,
          { yvUserId: "yv_usr_p1" },
        ),
        {
          params: Promise.resolve({
            fyugoId: "1s2d",
            historyId: "1s2d_yv_usr_p1_20261217022802",
          }),
        },
      );
      expect(d1Res.status).toBe(200);
      const d1Body = (await d1Res.json()) as FyudeeHistoryDetailApiResponse;
      expect(d1Body.historyId).toBe("1s2d_yv_usr_p1_20261217022802");
      const d1Details = d1Body.item.details as OneS2dHistoryDetails;
      expect(d1Details.revealedSecret).toBe("5234");
      expect(d1Details.attempts).toHaveLength(2);

      // 2. Ultimate Tic-Tac-Toe completion & retrieval
      const utttStart = issuePlaySession({
        fyudeeId: "yv_usr_p1",
        fyugoId: "ultimate-tic-tac-toe",
      });
      const utttComp = await completePlayPost(
        buildAuthenticatedRequest(
          `${TEST_APP_ORIGIN}/api/fyugos/ultimate-tic-tac-toe/plays/complete`,
          {
            method: "POST",
            yvUserId: "yv_usr_p1",
            body: {
              playToken: utttStart.playToken,
              data: {
                mode: "one-fyudee",
                status: "won",
                winner: "X",
                moveCount: 9,
                boards: [
                  ["X", "X", "X", null, null, null, null, null, null],
                  ["X", "X", "X", null, null, null, null, null, null],
                  ["X", "X", "X", null, null, null, null, null, null],
                  Array(9).fill(null),
                  Array(9).fill(null),
                  Array(9).fill(null),
                  Array(9).fill(null),
                  Array(9).fill(null),
                  Array(9).fill(null),
                ],
                playerNames: { X: "You (Fyudee)", O: "Computer (Second Fyudee)" },
              },
            },
          },
        ),
        { params: Promise.resolve({ fyugoId: "ultimate-tic-tac-toe" }) },
      );
      expect(utttComp.status).toBe(201);
      const utttHist = await getFyudeeGoHistoryPage({
        fyudeeId: "yv_usr_p1",
        fyugoId: "ultimate-tic-tac-toe",
        dbOverride: mockDb as never,
      });
      expect(utttHist.items).toHaveLength(1);
      expect(utttHist.items[0]?.historyId).toBe("ultimate-tic-tac-toe_yv_usr_p1_20261217022807");
      expect(utttHist.items[0]?.details).not.toHaveProperty("boardCells");

      const utttDetailRes = await historyDetailGet(
        buildAuthenticatedRequest(
          `${TEST_APP_ORIGIN}/api/fyugos/ultimate-tic-tac-toe/history/ultimate-tic-tac-toe_yv_usr_p1_20261217022807`,
          { yvUserId: "yv_usr_p1" },
        ),
        {
          params: Promise.resolve({
            fyugoId: "ultimate-tic-tac-toe",
            historyId: "ultimate-tic-tac-toe_yv_usr_p1_20261217022807",
          }),
        },
      );
      expect(utttDetailRes.status).toBe(200);
      const utttDetail = ((await utttDetailRes.json()) as FyudeeHistoryDetailApiResponse).item
        .details as UltimateTicTacToeHistoryDetails;
      expect(utttDetail.boardCells).toHaveLength(81);
      expect(utttDetail.boardCells?.[0]).toBe("X");

      // 3. Pandhidoku completion & retrieval
      const pdkPuzzle = generateUniquePuzzle({ size: 5, seed: "server-test-pdk-1" });
      const pdkStart = issuePlaySession({ fyudeeId: "yv_usr_p1", fyugoId: "pandhidoku" });
      const pdkComp = await completePlayPost(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/pandhidoku/plays/complete`, {
          method: "POST",
          yvUserId: "yv_usr_p1",
          body: {
            playToken: pdkStart.playToken,
            data: {
              mode: "ascending",
              size: 5,
              level: 1,
              tailMode: "manual",
              status: "won",
              timeTaken: 25,
              puzzleSeed: pdkPuzzle.seed,
              regions: pdkPuzzle.regions,
              placements: pdkPuzzle.solution,
            },
          },
        }),
        { params: Promise.resolve({ fyugoId: "pandhidoku" }) },
      );
      expect(pdkComp.status).toBe(201);
      const pdkHist = await getFyudeeGoHistoryPage({
        fyudeeId: "yv_usr_p1",
        fyugoId: "pandhidoku",
        dbOverride: mockDb as never,
      });
      expect(pdkHist.items).toHaveLength(1);
      expect(pdkHist.items[0]?.historyId).toBe("pandhidoku_yv_usr_p1_20261217022807");
      expect(pdkHist.items[0]?.details).not.toHaveProperty("regionCells");
      expect(pdkHist.items[0]?.details).not.toHaveProperty("placements");

      const pdkDetailRes = await historyDetailGet(
        buildAuthenticatedRequest(
          `${TEST_APP_ORIGIN}/api/fyugos/pandhidoku/history/pandhidoku_yv_usr_p1_20261217022807`,
          { yvUserId: "yv_usr_p1" },
        ),
        {
          params: Promise.resolve({
            fyugoId: "pandhidoku",
            historyId: "pandhidoku_yv_usr_p1_20261217022807",
          }),
        },
      );
      expect(pdkDetailRes.status).toBe(200);
      const pdkDetail = ((await pdkDetailRes.json()) as FyudeeHistoryDetailApiResponse).item
        .details as PandhidokuHistoryDetails;
      expect(pdkDetail.regionCells).toHaveLength(25);
      expect(pdkDetail.placements).toHaveLength(5);

      const stats = await getFyudeeGoStats("yv_usr_p1", "pandhidoku", mockDb as never);
      expect(stats?.wins).toBe(1);

      // Unplayed user returns null stats
      const unplayedStats = await getFyudeeGoStats("yv_usr_never", "pandhidoku", mockDb as never);
      expect(unplayedStats).toBeNull();

      // Transaction failure -> 503 safely
      mockDb.failTransactions = true;
      const failStart = issuePlaySession({ fyudeeId: "yv_usr_p1", fyugoId: "1s2d" });
      const failComp = await completePlayPost(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/plays/complete`, {
          method: "POST",
          yvUserId: "yv_usr_p1",
          body: {
            playToken: failStart.playToken,
            data: {
              difficultyId: "easy",
              status: "won",
              timeTaken: 10,
              revealedSecret: "1234",
              attempts: [
                { attemptNumber: 1, guess: "1234", spotOn: 4, displaced: 0, result: "4S0D" },
              ],
            },
          },
        }),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(failComp.status).toBe(503);

      // Missing Firebase configuration -> 503 on history API
      vi.restoreAllMocks();
      const missingConfigHist = await historyGet(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/history`, {
          yvUserId: "yv_usr_p1",
        }),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(missingConfigHist.status).toBe(503);
      expect((await missingConfigHist.json()).code).toBe("missing_configuration");

      vi.useRealTimers();
    });
  });

  describe("FyudeeGo History pagination, identical timestamps & cursor validation", () => {
    it("paginates 15 records in 7 + 7 + 1 newest-first, handles identical timestamps deterministically, and rejects invalid/missing cursors", async () => {
      vi.spyOn(firebaseAdmin, "getFirestoreDb").mockReturnValue(mockDb as never);

      // Seed 15 records, including 3 with identical completedAt timestamps (t=12)
      const sharedTime = new Date("2026-12-17T02:28:12.000Z");
      for (let i = 1; i <= 15; i += 1) {
        const playId = `play-${String(i).padStart(2, "0")}`;
        const completedDate =
          i >= 12 && i <= 14 ? sharedTime : new Date(Date.UTC(2026, 11, 17, 2, 28, i));
        const ts = Timestamp.fromDate(completedDate);
        const docId =
          i >= 12 && i <= 14
            ? `1s2d_yv_usr_pager_${formatUtcCompactTimestamp(completedDate)}_${playId}`
            : `1s2d_yv_usr_pager_${formatUtcCompactTimestamp(completedDate)}`;

        mockDb.seedDocument(`fyudeegohistory/yv_usr_pager/fyugos/1s2d/fyudeegos/${docId}`, {
          playId,
          fyudeeId: "yv_usr_pager",
          fyugoId: "1s2d",
          startedAt: ts,
          completedAt: ts,
          timeTaken: 10 + i,
          result: "won",
          gameVersion: "1.0.0",
          createdAt: ts,
          details: {
            difficultyId: "easy",
            difficultyName: "Easy",
            codeLength: 4,
            attemptCount: 2,
            crackedAttemptNumber: 2,
            revealedSecret: "1234",
            attempts: [],
          },
        });
      }

      // Page 1 (limit 7)
      const p1Res = await historyGet(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/history`, {
          yvUserId: "yv_usr_pager",
        }),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(p1Res.status).toBe(200);
      const p1 = (await p1Res.json()) as FyudeeHistoryApiResponse;
      expect(p1.items).toHaveLength(7);
      // 15 (t=15), then 14,13,12 (t=10 ordered by playId DESC), then 11,10,9
      expect(p1.items.map((item) => item.playId)).toEqual([
        "play-15",
        "play-14",
        "play-13",
        "play-12",
        "play-11",
        "play-10",
        "play-09",
      ]);
      expect(p1.hasMore).toBe(true);
      expect(p1.nextCursor).toBe("1s2d_yv_usr_pager_20261217022809");
      expect(mockDb.observedLimits).toContain(7);

      // Page 2
      const p2Res = await historyGet(
        buildAuthenticatedRequest(
          `${TEST_APP_ORIGIN}/api/fyugos/1s2d/history?cursor=${encodeURIComponent(p1.nextCursor!)}`,
          { yvUserId: "yv_usr_pager" },
        ),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      const p2 = (await p2Res.json()) as FyudeeHistoryApiResponse;
      expect(p2.items.map((item) => item.playId)).toEqual([
        "play-08",
        "play-07",
        "play-06",
        "play-05",
        "play-04",
        "play-03",
        "play-02",
      ]);
      expect(p2.hasMore).toBe(true);

      // Page 3
      const p3Res = await historyGet(
        buildAuthenticatedRequest(
          `${TEST_APP_ORIGIN}/api/fyugos/1s2d/history?cursor=${encodeURIComponent(p2.nextCursor!)}`,
          { yvUserId: "yv_usr_pager" },
        ),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      const p3 = (await p3Res.json()) as FyudeeHistoryApiResponse;
      expect(p3.items.map((item) => item.playId)).toEqual(["play-01"]);
      expect(p3.hasMore).toBe(false);
      expect(p3.nextCursor).toBeNull();

      const allIds = [...p1.items, ...p2.items, ...p3.items].map((item) => item.playId);
      expect(new Set(allIds).size).toBe(15);

      // Invalid cursor formats -> 400
      const badFormatRes = await historyGet(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/history?cursor=bad/cursor`, {
          yvUserId: "yv_usr_pager",
        }),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(badFormatRes.status).toBe(400);
      expect((await badFormatRes.json()).code).toBe("invalid_cursor");

      const emptyCursorRes = await historyGet(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/history?cursor=`, {
          yvUserId: "yv_usr_pager",
        }),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(emptyCursorRes.status).toBe(400);

      // Missing cursor doc -> 400
      const missingCursorRes = await historyGet(
        buildAuthenticatedRequest(
          `${TEST_APP_ORIGIN}/api/fyugos/1s2d/history?cursor=1s2d_yv_usr_pager_20990101000000`,
          { yvUserId: "yv_usr_pager" },
        ),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(missingCursorRes.status).toBe(400);
      expect((await missingCursorRes.json()).code).toBe("invalid_cursor");

      // Empty history -> 200 []
      const emptyRes = await historyGet(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/pandhidoku/history`, {
          yvUserId: "yv_usr_empty",
        }),
        { params: Promise.resolve({ fyugoId: "pandhidoku" }) },
      );
      expect(emptyRes.status).toBe(200);
      expect((await emptyRes.json()) as FyudeeHistoryApiResponse).toEqual({
        ok: true,
        fyugoId: "pandhidoku",
        items: [],
        nextCursor: null,
        hasMore: false,
      });
    });
  });

  describe("Legacy `plays` -> `fyudeegos` migration", () => {
    it("supports dry-run, idempotent migration preserving all fields, and safe delete-old only after verification", async () => {
      const startedAt = Timestamp.fromDate(new Date("2026-12-17T02:27:10.000Z"));
      const completedAt = Timestamp.fromDate(new Date("2026-12-17T02:28:02.000Z"));
      const createdAt = Timestamp.fromDate(new Date("2026-12-17T02:28:02.000Z"));

      const legacyRecord = {
        playId: "legacy-uuid-1",
        fyudeeId: "yv123",
        fyugoId: "1s2d",
        startedAt,
        completedAt,
        createdAt,
        timeTaken: 52,
        result: "won",
        gameVersion: "1.0.0",
        details: {
          difficultyId: "easy",
          difficultyName: "Easy",
          codeLength: 4,
          attemptCount: 2,
          crackedAttemptNumber: 2,
          revealedSecret: "5234",
          attempts: [
            { attemptNumber: 1, guess: "1678", spotOn: 0, displaced: 0, result: "0S0D" },
            { attemptNumber: 2, guess: "5234", spotOn: 4, displaced: 0, result: "4S0D" },
          ],
        },
      };

      mockDb.seedDocument("fyudeegohistory/yv123/fyugos/1s2d/plays/legacy-uuid-1", legacyRecord);

      // 1. Dry-run makes zero writes and zero deletions
      const dryRun = await migrateLegacyHistoryRecords({
        mode: "dry-run",
        dbOverride: mockDb as never,
      });
      expect(dryRun).toMatchObject({
        mode: "dry-run",
        oldRecordsFound: 1,
        newRecordsCreated: 0,
        wouldCreate: 1,
        alreadyMigrated: 0,
        failed: 0,
        oldRecordsDeleted: 0,
      });
      expect(mockDb.countCollection("fyudeegohistory/yv123/fyugos/1s2d/fyudeegos")).toBe(0);

      // 2. Migrate creates new doc with required ID & preserves all fields, without deleting old doc
      const migrated = await migrateLegacyHistoryRecords({
        mode: "migrate",
        dbOverride: mockDb as never,
      });
      expect(migrated).toMatchObject({
        mode: "migrate",
        oldRecordsFound: 1,
        newRecordsCreated: 1,
        alreadyMigrated: 0,
        failed: 0,
        oldRecordsDeleted: 0,
      });
      const newDoc = mockDb.getDocument(
        "fyudeegohistory/yv123/fyugos/1s2d/fyudeegos/1s2d_yv123_20261217022802",
      );
      expect(newDoc).toBeDefined();
      expect(newDoc?.playId).toBe("legacy-uuid-1");
      expect(newDoc?.timeTaken).toBe(52);
      expect(newDoc?.result).toBe("won");
      expect((newDoc?.details as { attempts: unknown[] }).attempts).toHaveLength(2);
      expect(
        mockDb.getDocument("fyudeegohistory/yv123/fyugos/1s2d/plays/legacy-uuid-1"),
      ).toBeDefined();

      // 3. Re-running migrate is strictly idempotent
      const rerun = await migrateLegacyHistoryRecords({
        mode: "migrate",
        dbOverride: mockDb as never,
      });
      expect(rerun).toMatchObject({
        oldRecordsFound: 1,
        newRecordsCreated: 0,
        alreadyMigrated: 1,
        failed: 0,
        oldRecordsDeleted: 0,
      });

      // 4. Explicit delete-old deletes only verified source records
      const deleted = await migrateLegacyHistoryRecords({
        mode: "delete-old",
        dbOverride: mockDb as never,
      });
      expect(deleted).toMatchObject({
        oldRecordsFound: 1,
        alreadyMigrated: 1,
        failed: 0,
        oldRecordsDeleted: 1,
      });
      expect(
        mockDb.getDocument("fyudeegohistory/yv123/fyugos/1s2d/plays/legacy-uuid-1"),
      ).toBeUndefined();
      expect(
        mockDb.getDocument("fyudeegohistory/yv123/fyugos/1s2d/fyudeegos/1s2d_yv123_20261217022802"),
      ).toBeDefined();
    });

    it("never deletes source documents when migration fails or destination data differs", async () => {
      const ts = Timestamp.fromDate(new Date("2026-12-17T02:28:02.000Z"));
      mockDb.seedDocument("fyudeegohistory/yv999/fyugos/1s2d/plays/old-fail-1", {
        playId: "old-fail-1",
        fyudeeId: "yv999",
        fyugoId: "1s2d",
        startedAt: ts,
        completedAt: ts,
        createdAt: ts,
        timeTaken: 19,
        result: "won",
        details: { attempts: [] },
      });

      // Write failure during migrate -> failed=1, source preserved
      mockDb.failWritesOnPrefix = "fyudeegohistory/yv999/fyugos/1s2d/fyudeegos";
      const failedMigrate = await migrateLegacyHistoryRecords({
        mode: "migrate",
        dbOverride: mockDb as never,
      });
      expect(failedMigrate.failed).toBe(1);
      expect(failedMigrate.newRecordsCreated).toBe(0);
      expect(
        mockDb.getDocument("fyudeegohistory/yv999/fyugos/1s2d/plays/old-fail-1"),
      ).toBeDefined();

      // delete-old refuses to delete when destination is missing -> failed=1, oldRecordsDeleted=0
      mockDb.failWritesOnPrefix = null;
      const refusedDelete = await migrateLegacyHistoryRecords({
        mode: "delete-old",
        dbOverride: mockDb as never,
      });
      expect(refusedDelete.failed).toBe(1);
      expect(refusedDelete.oldRecordsDeleted).toBe(0);
      expect(
        mockDb.getDocument("fyudeegohistory/yv999/fyugos/1s2d/plays/old-fail-1"),
      ).toBeDefined();

      // Existing destination with same playId but DIFFERENT data -> refuses to overwrite or delete
      mockDb.seedDocument("fyudeegohistory/yv999/fyugos/1s2d/fyudeegos/1s2d_yv999_20261217022802", {
        playId: "old-fail-1",
        fyudeeId: "yv999",
        fyugoId: "1s2d",
        startedAt: ts,
        completedAt: ts,
        createdAt: ts,
        timeTaken: 999, // differs!
        result: "revealed", // differs!
        details: { attempts: [] },
      });
      const mismatchDelete = await migrateLegacyHistoryRecords({
        mode: "delete-old",
        dbOverride: mockDb as never,
      });
      expect(mismatchDelete.failed).toBe(1);
      expect(mismatchDelete.oldRecordsDeleted).toBe(0);
      expect(
        mockDb.getDocument("fyudeegohistory/yv999/fyugos/1s2d/fyudeegos/1s2d_yv999_20261217022802")
          ?.timeTaken,
      ).toBe(999);
    });
  });

  describe("History Detail endpoint security, ownership & error handling", () => {
    it("enforces authentication, cross-user isolation, cross-fyugo isolation, and 400/404/503 responses", async () => {
      vi.spyOn(firebaseAdmin, "getFirestoreDb").mockReturnValue(mockDb as never);

      const ts = Timestamp.fromDate(new Date("2026-12-17T02:28:02.000Z"));
      const ownerDocId = "1s2d_yv_usr_owner_20261217022802";
      mockDb.seedDocument(`fyudeegohistory/yv_usr_owner/fyugos/1s2d/fyudeegos/${ownerDocId}`, {
        playId: "play-owner-1",
        fyudeeId: "yv_usr_owner",
        fyugoId: "1s2d",
        startedAt: ts,
        completedAt: ts,
        timeTaken: 42,
        result: "won",
        gameVersion: "1.0.0",
        createdAt: ts,
        details: {
          difficultyId: "god",
          difficultyName: "God Mode",
          codeLength: 7,
          attemptCount: 2,
          crackedAttemptNumber: 2,
          revealedSecret: "ABCDEFG",
          attempts: [
            { attemptNumber: 1, guess: "HIJKLMN", spotOn: 0, displaced: 0, result: "0S0D" },
            { attemptNumber: 2, guess: "ABCDEFG", spotOn: 7, displaced: 0, result: "7S0D" },
          ],
        },
      });

      // 1. Unauthenticated -> 401
      const guestDetailRes = await historyDetailGet(
        new NextRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/history/${ownerDocId}`),
        { params: Promise.resolve({ fyugoId: "1s2d", historyId: ownerDocId }) },
      );
      expect(guestDetailRes.status).toBe(401);

      // 2. Expired session -> 401 + cleared cookie
      const expiredToken = createSignedFyudeeCookie("yv_usr_owner", -60);
      const expiredDetailRes = await historyDetailGet(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/history/${ownerDocId}`, {
          sessionTokenOverride: expiredToken,
        }),
        { params: Promise.resolve({ fyugoId: "1s2d", historyId: ownerDocId }) },
      );
      expect(expiredDetailRes.status).toBe(401);
      expect(expiredDetailRes.cookies.get(FYUNI_SESSION_COOKIE)?.value).toBe("");

      // 3. Another Fyudee (even passing ?fyudeeId=yv_usr_owner) -> 404 (cannot access owner's record)
      const otherUserRes = await historyDetailGet(
        buildAuthenticatedRequest(
          `${TEST_APP_ORIGIN}/api/fyugos/1s2d/history/${ownerDocId}?fyudeeId=yv_usr_owner`,
          { yvUserId: "yv_usr_intruder" },
        ),
        { params: Promise.resolve({ fyugoId: "1s2d", historyId: ownerDocId }) },
      );
      expect(otherUserRes.status).toBe(404);
      expect((await otherUserRes.json()).error).toBe("history_not_found");

      // 4. Owner requesting record under wrong Fyugo -> 404
      const wrongFyugoRes = await historyDetailGet(
        buildAuthenticatedRequest(
          `${TEST_APP_ORIGIN}/api/fyugos/pandhidoku/history/${ownerDocId}`,
          { yvUserId: "yv_usr_owner" },
        ),
        { params: Promise.resolve({ fyugoId: "pandhidoku", historyId: ownerDocId }) },
      );
      expect(wrongFyugoRes.status).toBe(404);

      // 5. Unknown Fyugo -> 404
      const unknownFyugoRes = await historyDetailGet(
        buildAuthenticatedRequest(
          `${TEST_APP_ORIGIN}/api/fyugos/not-a-game/history/${ownerDocId}`,
          { yvUserId: "yv_usr_owner" },
        ),
        { params: Promise.resolve({ fyugoId: "not-a-game", historyId: ownerDocId }) },
      );
      expect(unknownFyugoRes.status).toBe(404);

      // 6. Non-existent record -> 404
      const missingDocRes = await historyDetailGet(
        buildAuthenticatedRequest(
          `${TEST_APP_ORIGIN}/api/fyugos/1s2d/history/1s2d_yv_usr_owner_20990101000000`,
          { yvUserId: "yv_usr_owner" },
        ),
        {
          params: Promise.resolve({
            fyugoId: "1s2d",
            historyId: "1s2d_yv_usr_owner_20990101000000",
          }),
        },
      );
      expect(missingDocRes.status).toBe(404);

      // 7. Invalid historyId format -> 400
      const invalidIdRes = await historyDetailGet(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/history/..`, {
          yvUserId: "yv_usr_owner",
        }),
        { params: Promise.resolve({ fyugoId: "1s2d", historyId: ".." }) },
      );
      expect(invalidIdRes.status).toBe(400);
      expect((await invalidIdRes.json()).error).toBe("invalid_history_id");

      // 8. Owner with valid session -> 200 full record
      const ownerRes = await historyDetailGet(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/history/${ownerDocId}`, {
          yvUserId: "yv_usr_owner",
        }),
        { params: Promise.resolve({ fyugoId: "1s2d", historyId: ownerDocId }) },
      );
      expect(ownerRes.status).toBe(200);
      const ownerBody = (await ownerRes.json()) as FyudeeHistoryDetailApiResponse;
      expect(ownerBody.item.historyId).toBe(ownerDocId);
      expect((ownerBody.item.details as OneS2dHistoryDetails).revealedSecret).toBe("ABCDEFG");

      // 9. Firestore read failure -> 503 without leaking credentials
      mockDb.failReads = true;
      const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      const unavailableDetailRes = await historyDetailGet(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/history/${ownerDocId}`, {
          yvUserId: "yv_usr_owner",
        }),
        { params: Promise.resolve({ fyugoId: "1s2d", historyId: ownerDocId }) },
      );
      expect(unavailableDetailRes.status).toBe(503);
      expect((await unavailableDetailRes.json()).code).toBe("firestore_unavailable");
      expect(consoleErrorSpy).toHaveBeenCalled();
    });
  });
});
