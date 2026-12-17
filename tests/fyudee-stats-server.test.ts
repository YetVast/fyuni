import { NextRequest } from "next/server";
import { Timestamp } from "firebase-admin/firestore";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signHs256Jwt } from "@yetvast/auth/server";
import { GET as historyGet } from "@/app/api/fyugos/[fyugoId]/history/route";
import { POST as completePlayPost } from "@/app/api/fyugos/[fyugoId]/plays/complete/route";
import { POST as startPlayPost } from "@/app/api/fyugos/[fyugoId]/plays/start/route";
import { GET as statsGet } from "@/app/api/fyugos/[fyugoId]/stats/route";
import { GET as firestoreHealthGet } from "@/app/api/health/firestore/route";
import { FYUNI_CSRF_COOKIE, FYUNI_SESSION_COOKIE } from "@/lib/auth/session";
import * as firebaseAdmin from "@/lib/firebase/admin";
import {
  checkFirestoreHealth,
  formatFirebasePrivateKey,
  getFirebaseAdminConfig,
  resetFirebaseAdminCacheForTests,
} from "@/lib/firebase/admin";
import { issuePlaySession, verifyPlaySessionToken } from "@/lib/fyudee-stats/play-session";
import {
  getFyudeeGoHistoryPage,
  getFyudeeGoStats,
  recordCompletedPlay,
} from "@/lib/fyudee-stats/repository";
import { validatePlayCompletion } from "@/lib/fyudee-stats/validation";
import type {
  FyudeeHistoryApiResponse,
  FyudeeStatsApiResponse,
  PlayCompletionResponse,
  PlaySessionStartResponse,
} from "@/types/fyudee-stats";

const TEST_SESSION_SECRET = "fyuni-test-session-secret-at-least-32-chars";
const TEST_APP_ORIGIN = "https://fyuni.yetvast.com";

// ---------------------------------------------------------------------------
// In-memory Firestore mock supporting collections, docs, transactions & cursors
// ---------------------------------------------------------------------------

interface MockDocSnapshot {
  id: string;
  exists: boolean;
  data: () => Record<string, unknown> | undefined;
}

class InMemoryFirestoreMock {
  private store = new Map<string, Record<string, unknown>>();
  public failTransactions = false;
  public failReads = false;
  public observedLimits: number[] = [];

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

  private makeDocRef(path: string) {
    const parts = path.split("/");
    const id = parts[parts.length - 1] ?? "";

    const getSnapshot = (): MockDocSnapshot => {
      const data = this.store.get(path);
      return {
        id,
        exists: data !== undefined,
        data: () => (data ? { ...data } : undefined),
      };
    };

    return {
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
  }

  private makeCollectionRef(path: string) {
    const executeQuery = async (opts: {
      orderByFields: Array<{ field: string; dir: "asc" | "desc" }>;
      cursorDoc: MockDocSnapshot | null;
      limitCount: number | null;
    }) => {
      if (this.failReads) {
        const err = new Error("14 UNAVAILABLE: Firestore unreachable");
        (err as unknown as { code: number }).code = 14;
        throw err;
      }

      if (opts.limitCount !== null) {
        this.observedLimits.push(opts.limitCount);
      }

      const prefix = `${path}/`;
      const matchingEntries: Array<{ id: string; data: Record<string, unknown> }> = [];
      for (const [docPath, docData] of this.store.entries()) {
        if (!docPath.startsWith(prefix)) continue;
        const remainder = docPath.slice(prefix.length);
        if (remainder.includes("/")) continue;
        matchingEntries.push({ id: remainder, data: { ...docData } });
      }

      matchingEntries.sort((a, b) => {
        for (const { field, dir } of opts.orderByFields) {
          const av = this.getComparableValue(a.data[field]);
          const bv = this.getComparableValue(b.data[field]);
          if (av < bv) return dir === "asc" ? -1 : 1;
          if (av > bv) return dir === "asc" ? 1 : -1;
        }
        return 0;
      });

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

      const docs = filtered.map((entry) => ({
        id: entry.id,
        exists: true,
        data: () => ({ ...entry.data }),
      }));

      return {
        docs,
        empty: docs.length === 0,
      };
    };

    const buildQuery = (opts: {
      orderByFields: Array<{ field: string; dir: "asc" | "desc" }>;
      cursorDoc: MockDocSnapshot | null;
      limitCount: number | null;
    }) => ({
      orderBy: (field: string, dir: "asc" | "desc" = "asc") =>
        buildQuery({
          ...opts,
          orderByFields: [...opts.orderByFields, { field, dir }],
        }),
      startAfter: (cursorDoc: MockDocSnapshot) =>
        buildQuery({
          ...opts,
          cursorDoc,
        }),
      limit: (count: number) =>
        buildQuery({
          ...opts,
          limitCount: count,
        }),
      get: () => executeQuery(opts),
    });

    return {
      doc: (id: string) => this.makeDocRef(`${path}/${id}`),
      orderBy: (field: string, dir: "asc" | "desc" = "asc") =>
        buildQuery({
          orderByFields: [{ field, dir }],
          cursorDoc: null,
          limitCount: null,
        }),
      limit: (count: number) =>
        buildQuery({
          orderByFields: [],
          cursorDoc: null,
          limitCount: count,
        }),
    };
  }

  collection(name: string) {
    return this.makeCollectionRef(name);
  }

  async runTransaction<T>(fn: (tx: unknown) => Promise<T>): Promise<T> {
    if (this.failTransactions) {
      throw new Error("10 ABORTED: Transaction failed");
    }

    const pendingOps: Array<() => void> = [];
    const tx = {
      get: async (docRef: ReturnType<InMemoryFirestoreMock["makeDocRef"]>) => docRef._getSync(),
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

describe("FYUni Fyudee Statistics, History & Firebase Integration", () => {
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

  describe("Firebase configuration & health check", () => {
    it("distinguishes missing configuration from unavailable Firestore and operational DB without leaking secrets", async () => {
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
      expect(unavailableHealth.configured).toBe(true);
      expect(unavailableHealth.available).toBe(false);
      expect(JSON.stringify(unavailableHealth)).not.toContain("MOCKKEYDATA");
      expect(JSON.stringify(unavailableHealth)).not.toContain("iam.gserviceaccount.com");

      mockDb.failReads = false;
      const operationalHealth = await checkFirestoreHealth(mockDb as never);
      expect(operationalHealth.status).toBe("operational");
      expect(operationalHealth.configured).toBe(true);
      expect(operationalHealth.available).toBe(true);
    });
  });

  describe("Authentication & cross-user ownership enforcement", () => {
    it("rejects guests and invalid/expired sessions, and ignores forged fyudeeId or cross-user playTokens", async () => {
      vi.spyOn(firebaseAdmin, "getFirestoreDb").mockReturnValue(mockDb as never);

      // Guest request -> 401
      const guestStatsRes = await statsGet(
        new NextRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/stats`),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(guestStatsRes.status).toBe(401);

      const guestStartRes = await startPlayPost(
        new NextRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/plays/start`, {
          method: "POST",
          headers: { origin: TEST_APP_ORIGIN },
        }),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(guestStartRes.status).toBe(401);

      // Expired session -> 401 and clears cookie
      const expiredToken = createSignedFyudeeCookie("yv_usr_expired", -60);
      const expiredRes = await statsGet(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/stats`, {
          sessionTokenOverride: expiredToken,
        }),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(expiredRes.status).toBe(401);
      expect(expiredRes.cookies.get(FYUNI_SESSION_COOKIE)?.value).toBe("");

      // Cross-user playToken rejection: user A starts a play, user B tries to submit it -> 403
      const userAStartRes = await startPlayPost(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/plays/start`, {
          method: "POST",
          yvUserId: "yv_usr_alpha",
        }),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(userAStartRes.status).toBe(201);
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

      // Cross-Fyugo playToken rejection: token issued for 1s2d rejected by pandhidoku -> 403
      const wrongFyugoTokenCheck = verifyPlaySessionToken(
        userAStart.playToken,
        "yv_usr_alpha",
        "pandhidoku",
      );
      expect(wrongFyugoTokenCheck.ok).toBe(false);

      // Submitting with a query param trying to spoof another user still only reads own yvUserId
      const spoofedStatsRes = await statsGet(
        buildAuthenticatedRequest(
          `${TEST_APP_ORIGIN}/api/fyugos/1s2d/stats?fyudeeId=yv_usr_other`,
          { yvUserId: "yv_usr_alpha" },
        ),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(spoofedStatsRes.status).toBe(200);
      expect((await spoofedStatsRes.json()) as FyudeeStatsApiResponse).toEqual({
        ok: true,
        fyugoId: "1s2d",
        stats: null,
      });
    });
  });

  describe("Firestore recording, atomic updates, duplicate prevention & errors", () => {
    it("creates independent fyudeegostats & fyudeegohistory documents, updates aggregates, and prevents duplicate play retries", async () => {
      vi.spyOn(firebaseAdmin, "getFirestoreDb").mockReturnValue(mockDb as never);

      // Play 1 (1s2d Easy won in 2 attempts, 30s)
      const start1 = await startPlayPost(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/plays/start`, {
          method: "POST",
          yvUserId: "yv_usr_player1",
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
          yvUserId: "yv_usr_player1",
          body: complete1Payload,
        }),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(comp1.status).toBe(201);
      const c1Body = (await comp1.json()) as PlayCompletionResponse;
      expect(c1Body.duplicate).toBe(false);
      expect(c1Body.play.fyudeeId).toBe("yv_usr_player1");
      expect(c1Body.stats.totalPlays).toBe(1);
      expect(c1Body.stats.wins).toBe(1);
      expect(c1Body.stats.bestScore).toBeUndefined();
      expect(c1Body.stats.gameStats).toMatchObject({
        highestDifficulty: "easy",
        bestCrackedAttemptNumber: 2,
        averageCrackedAttemptNumber: 2,
        fastestSolveSeconds: 30,
      });

      // Retry exact same playToken -> duplicate=true, stats NOT incremented, still 1 history doc
      const retry1 = await completePlayPost(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/plays/complete`, {
          method: "POST",
          yvUserId: "yv_usr_player1",
          body: complete1Payload,
        }),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(retry1.status).toBe(200);
      const retryBody = (await retry1.json()) as PlayCompletionResponse;
      expect(retryBody.duplicate).toBe(true);
      expect(retryBody.stats.totalPlays).toBe(1);
      expect(mockDb.countCollection("fyudeegohistory/yv_usr_player1/fyugos/1s2d/plays")).toBe(1);

      // Play 2 (1s2d Hard won in 4 attempts, 60s) -> increments aggregates independently
      const s2 = issuePlaySession({ fyudeeId: "yv_usr_player1", fyugoId: "1s2d" });
      const comp2 = await completePlayPost(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/plays/complete`, {
          method: "POST",
          yvUserId: "yv_usr_player1",
          body: {
            playToken: s2.playToken,
            data: {
              difficultyId: "hard",
              status: "won",
              timeTaken: 60,
              revealedSecret: "123456",
              attempts: [
                { attemptNumber: 1, guess: "098765", spotOn: 0, displaced: 2, result: "0S2D" },
                { attemptNumber: 2, guess: "654321", spotOn: 0, displaced: 6, result: "0S6D" },
                { attemptNumber: 3, guess: "123465", spotOn: 4, displaced: 2, result: "4S2D" },
                { attemptNumber: 4, guess: "123456", spotOn: 6, displaced: 0, result: "6S0D" },
              ],
            },
          },
        }),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(comp2.status).toBe(201);
      const c2Body = (await comp2.json()) as PlayCompletionResponse;
      expect(c2Body.stats.totalPlays).toBe(2);
      expect(c2Body.stats.completedPlays).toBe(2);
      expect(c2Body.stats.wins).toBe(2);
      expect(c2Body.stats.averageTimeTaken).toBe(45);
      expect(c2Body.stats.gameStats).toMatchObject({
        highestDifficulty: "hard",
        bestCrackedAttemptNumber: 2,
        averageCrackedAttemptNumber: 3,
        fastestSolveSeconds: 30,
      });

      // Verify exact Firestore collection paths
      expect(mockDb.getDocument("fyudeegostats/yv_usr_player1/fyugos/1s2d")).toBeDefined();
      expect(mockDb.countCollection("fyudeegohistory/yv_usr_player1/fyugos/1s2d/plays")).toBe(2);
      // Separate per-Fyugo isolation
      const pandhidokuStats = await getFyudeeGoStats(
        "yv_usr_player1",
        "pandhidoku",
        mockDb as never,
      );
      expect(pandhidokuStats).toBeNull();
    });

    it("validates and records Ultimate Tic-Tac-Toe and Pandhidoku completions and handles transaction/config failures", async () => {
      vi.spyOn(firebaseAdmin, "getFirestoreDb").mockReturnValue(mockDb as never);

      // Ultimate Tic-Tac-Toe win validation
      const utttValidation = validatePlayCompletion(
        "ultimate-tic-tac-toe",
        {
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
        42,
      );
      expect(utttValidation.ok).toBe(true);
      if (utttValidation.ok) {
        const res = await recordCompletedPlay({
          fyudeeId: "yv_usr_u1",
          fyugoId: "ultimate-tic-tac-toe",
          playId: "play-uttt-1",
          startedAtIso: new Date(Date.now() - 42000).toISOString(),
          validatedPlay: utttValidation.data,
          dbOverride: mockDb as never,
        });
        expect(res.stats.wins).toBe(1);
        expect(res.play.result).toBe("win");
      }

      // Pandhidoku invalid placement rejection
      const invalidPdk = validatePlayCompletion(
        "pandhidoku",
        {
          mode: "ascending",
          size: 5,
          level: 1,
          tailMode: "manual",
          status: "won",
          timeTaken: 25,
          puzzleSeed: "seed-1",
          regions: [
            [0, 0, 1, 1, 2],
            [0, 0, 1, 2, 2],
            [3, 3, 1, 4, 2],
            [3, 4, 4, 4, 2],
            [3, 3, 4, 4, 4],
          ],
          // Two pigs in row 0 -> invalid!
          placements: [
            { row: 0, col: 0 },
            { row: 0, col: 3 },
            { row: 2, col: 1 },
            { row: 3, col: 3 },
            { row: 4, col: 0 },
          ],
        },
        25,
      );
      expect(invalidPdk.ok).toBe(false);

      // Transaction failure returns 503 safely
      mockDb.failTransactions = true;
      const startFail = issuePlaySession({ fyudeeId: "yv_usr_u1", fyugoId: "1s2d" });
      const txFailRes = await completePlayPost(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/plays/complete`, {
          method: "POST",
          yvUserId: "yv_usr_u1",
          body: {
            playToken: startFail.playToken,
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
      expect(txFailRes.status).toBe(503);

      // Missing Firebase configuration -> 503
      vi.restoreAllMocks();
      const missingRes = await statsGet(
        buildAuthenticatedRequest(`${TEST_APP_ORIGIN}/api/fyugos/1s2d/stats`, {
          yvUserId: "yv_usr_u1",
        }),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      expect(missingRes.status).toBe(503);
      const missingBody = await missingRes.json();
      expect(missingBody.code).toBe("missing_configuration");
    });
  });

  describe("History cursor pagination (newest first, limit 7, no duplicates)", () => {
    it("paginates 15 plays in pages of 7, 7, 1 sorted newest-first with exact end-of-history detection", async () => {
      vi.spyOn(firebaseAdmin, "getFirestoreDb").mockReturnValue(mockDb as never);

      const baseMs = Date.UTC(2026, 11, 17, 12, 0, 0);
      for (let i = 1; i <= 15; i += 1) {
        const playId = `play-${String(i).padStart(2, "0")}`;
        const ts = Timestamp.fromMillis(baseMs + i * 1000);
        mockDb.seedDocument(`fyudeegohistory/yv_usr_pager/fyugos/1s2d/plays/${playId}`, {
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
      expect(p1.nextCursor).toBe("play-09");
      expect(mockDb.observedLimits).toContain(7);

      // Page 2 (cursor = play-09)
      const p2Res = await historyGet(
        buildAuthenticatedRequest(
          `${TEST_APP_ORIGIN}/api/fyugos/1s2d/history?cursor=${encodeURIComponent(p1.nextCursor!)}`,
          { yvUserId: "yv_usr_pager" },
        ),
        { params: Promise.resolve({ fyugoId: "1s2d" }) },
      );
      const p2 = (await p2Res.json()) as FyudeeHistoryApiResponse;
      expect(p2.items).toHaveLength(7);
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
      expect(p2.nextCursor).toBe("play-02");

      // Page 3 (cursor = play-02) -> remaining 1 record, hasMore = false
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

      // Combined IDs have zero duplicates across all 3 pages
      const allIds = [...p1.items, ...p2.items, ...p3.items].map((item) => item.playId);
      expect(new Set(allIds).size).toBe(15);
    });

    it("returns hasMore=false immediately when total records equals exact page size of 7 and handles empty/invalid cursor", async () => {
      const emptyPage = await getFyudeeGoHistoryPage({
        fyudeeId: "yv_usr_empty",
        fyugoId: "pandhidoku",
        dbOverride: mockDb as never,
      });
      expect(emptyPage).toEqual({ items: [], nextCursor: null, hasMore: false });

      const baseMs = Date.UTC(2026, 11, 17, 13, 0, 0);
      for (let i = 1; i <= 7; i += 1) {
        const playId = `exact-${i}`;
        const ts = Timestamp.fromMillis(baseMs + i * 1000);
        mockDb.seedDocument(`fyudeegohistory/yv_usr_exact7/fyugos/pandhidoku/plays/${playId}`, {
          playId,
          fyudeeId: "yv_usr_exact7",
          fyugoId: "pandhidoku",
          startedAt: ts,
          completedAt: ts,
          timeTaken: 20,
          result: "won",
          gameVersion: "1.0.0",
          createdAt: ts,
          details: {
            mode: "random",
            size: 7,
            tailMode: "manual",
            puzzleSeed: "s",
            placedCount: 7,
            placements: [],
          },
        });
      }

      const exactPage = await getFyudeeGoHistoryPage({
        fyudeeId: "yv_usr_exact7",
        fyugoId: "pandhidoku",
        dbOverride: mockDb as never,
      });
      expect(exactPage.items).toHaveLength(7);
      expect(exactPage.hasMore).toBe(false);
      expect(exactPage.nextCursor).toBeNull();

      await expect(
        getFyudeeGoHistoryPage({
          fyudeeId: "yv_usr_exact7",
          fyugoId: "pandhidoku",
          cursor: "non-existent-play",
          dbOverride: mockDb as never,
        }),
      ).rejects.toThrow("History pagination cursor is invalid");
    });
  });
});
