import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearApplicationDiscoveryCache,
  generateAssertionSigningKeyPair,
  signAsymmetricJwt,
  signHs256Jwt,
} from "@yetvast/auth/server";
import { GET as authorizeGet } from "@/app/api/auth/authorize/route";
import { GET as callbackGet } from "@/app/api/auth/callback/route";
import { POST as logoutPost } from "@/app/api/auth/logout/route";
import { GET as sessionGet } from "@/app/api/auth/session/route";
import { sanitizeReturnTo } from "@/lib/auth/redirect";
import {
  FYUNI_CSRF_COOKIE,
  FYUNI_OAUTH_EXPIRES_COOKIE,
  FYUNI_OAUTH_RETURN_COOKIE,
  FYUNI_OAUTH_STATE_COOKIE,
  FYUNI_OAUTH_VERIFIER_COOKIE,
  FYUNI_SESSION_COOKIE,
  getFyuniSession,
  verifyFyuniSessionToken,
} from "@/lib/auth/session";
import { createFyuniAuthClient, getYetVastAuthConfig } from "@/lib/auth/yetvast-auth";

const TEST_SESSION_SECRET = "fyuni-test-session-secret-at-least-32-chars";
const TEST_APP_ORIGIN = "https://fyuni.yetvast.com";
const TEST_AUTH_ORIGIN = "https://auth.yetvast.com";
const TEST_DISCOVERED_APP_ID = "fyuni-yetvast-com-test99";

describe("FYUni Yet Vast Auth server integration", () => {
  const originalEnv = { ...process.env };
  const originalFetch = globalThis.fetch;

  const primaryKeyPair = generateAssertionSigningKeyPair({
    kid: "fyuni-test-eddsa-1",
    alg: "EdDSA",
  });
  const rogueKeyPair = generateAssertionSigningKeyPair({
    kid: "fyuni-test-eddsa-1",
    alg: "EdDSA",
  });

  beforeEach(() => {
    clearApplicationDiscoveryCache();
    process.env = {
      ...originalEnv,
      NODE_ENV: "test",
      YETVAST_AUTH_ORIGIN: TEST_AUTH_ORIGIN,
      NEXT_PUBLIC_SITE_URL: TEST_APP_ORIGIN,
      FYUNI_SESSION_SECRET: TEST_SESSION_SECRET,
    };
    delete process.env.NEXT_PUBLIC_APP_ORIGIN;
    delete process.env.YETVAST_AUTH_CLIENT_SECRET;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    globalThis.fetch = originalFetch;
    clearApplicationDiscoveryCache();
    vi.restoreAllMocks();
  });

  function installAuthFetchMock(options?: {
    assertionToken?: string;
    discoveryStatus?: number;
    discoveryPayload?: Record<string, unknown>;
    tokenStatus?: number;
    onTokenRequest?: (body: Record<string, unknown>) => void;
  }) {
    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      const urlStr =
        typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      const url = new URL(urlStr);

      if (url.pathname === "/api/applications/discover") {
        const status = options?.discoveryStatus ?? 200;
        const payload = options?.discoveryPayload ?? {
          applicationId: TEST_DISCOVERED_APP_ID,
          name: "FYUni",
          primaryOrigin: TEST_APP_ORIGIN,
          callbackUrl: `${TEST_APP_ORIGIN}/api/auth/callback`,
          enabledProviders: ["google"],
          requirePersistentIdentity: true,
          status: "APPROVED",
        };
        return new Response(JSON.stringify(payload), {
          status,
          headers: { "Content-Type": "application/json" },
        });
      }

      if (url.pathname === "/api/token") {
        const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
        options?.onTokenRequest?.(body);
        const status = options?.tokenStatus ?? 200;
        if (status !== 200) {
          return new Response(
            JSON.stringify({
              error: "AUTHORIZATION_CODE_INVALID",
              error_description: "Invalid code",
            }),
            { status, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response(
          JSON.stringify({
            token_type: "Bearer",
            assertion_token: options?.assertionToken ?? "",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      if (url.pathname === "/.well-known/jwks.json") {
        return new Response(JSON.stringify({ keys: [primaryKeyPair.publicJwk] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }

      return new Response("Not Found", { status: 404 });
    });

    globalThis.fetch = fetchMock;
    return fetchMock;
  }

  function signTestAssertion(
    overrides?: Partial<Record<string, unknown>>,
    keyPair = primaryKeyPair,
  ) {
    const now = Math.floor(Date.now() / 1000);
    return signAsymmetricJwt(
      {
        iss: TEST_AUTH_ORIGIN,
        aud: TEST_DISCOVERED_APP_ID,
        sub: "yv_usr_fyudee_001",
        yvUserId: "yv_usr_fyudee_001",
        authKind: "persistent",
        provider: "google",
        providerSubjectId: "google-sub-001",
        displayName: "Ada Player",
        email: "ada@example.com",
        emailVerified: true,
        authenticatedAt: new Date(now * 1000).toISOString(),
        jti: "jti-test-001",
        iat: now,
        exp: now + 3600,
        ...overrides,
      },
      keyPair,
    );
  }

  describe("SDK initialization and open-redirect sanitization", () => {
    it("resolves authServerOrigin and canonical appOrigin without hardcoding applicationId", () => {
      const config = getYetVastAuthConfig();
      expect(config.authServerOrigin).toBe(TEST_AUTH_ORIGIN);
      expect(config.appOrigin).toBe(TEST_APP_ORIGIN);
      expect("applicationId" in config).toBe(false);

      const client = createFyuniAuthClient();
      expect(client.getCanonicalCallbackUrl()).toBe(`${TEST_APP_ORIGIN}/api/auth/callback`);
    });

    it("rejects open redirects and unsafe returnTo targets", () => {
      expect(sanitizeReturnTo("/fyugos/1s2d")).toBe("/fyugos/1s2d");
      expect(sanitizeReturnTo("/fyugos?q=logic")).toBe("/fyugos?q=logic");
      expect(sanitizeReturnTo("//evil.com/phish")).toBe("/");
      expect(sanitizeReturnTo("https://evil.com/phish")).toBe("/");
      expect(sanitizeReturnTo("/\\evil.com")).toBe("/");
      expect(sanitizeReturnTo("/api/auth/callback")).toBe("/");
      expect(sanitizeReturnTo(undefined)).toBe("/");
    });
  });

  describe("Authentication initiation (GET /api/auth/authorize)", () => {
    it("discovers applicationId dynamically, uses PKCE S256, and stores secure host-bound transaction cookies", async () => {
      installAuthFetchMock();
      process.env = { ...process.env, NODE_ENV: "production" };

      const req = new NextRequest(
        `${TEST_APP_ORIGIN}/api/auth/authorize?returnTo=${encodeURIComponent("/fyugos/1s2d")}`,
      );
      const res = await authorizeGet(req);

      expect(res.status).toBe(307);
      const location = res.headers.get("location");
      expect(location).toBeTruthy();

      const authorizeUrl = new URL(location!);
      expect(authorizeUrl.origin).toBe(TEST_AUTH_ORIGIN);
      expect(authorizeUrl.pathname).toBe("/authorize");
      expect(authorizeUrl.searchParams.get("app_id")).toBe(TEST_DISCOVERED_APP_ID);
      expect(authorizeUrl.searchParams.get("redirect_uri")).toBe(
        `${TEST_APP_ORIGIN}/api/auth/callback`,
      );
      expect(authorizeUrl.searchParams.get("code_challenge_method")).toBe("S256");
      expect(authorizeUrl.searchParams.get("code_challenge")).toBeTruthy();
      expect(authorizeUrl.searchParams.get("provider")).toBe("google");

      const stateCookie = res.cookies.get(FYUNI_OAUTH_STATE_COOKIE);
      const verifierCookie = res.cookies.get(FYUNI_OAUTH_VERIFIER_COOKIE);
      const expiresCookie = res.cookies.get(FYUNI_OAUTH_EXPIRES_COOKIE);
      const returnCookie = res.cookies.get(FYUNI_OAUTH_RETURN_COOKIE);

      expect(stateCookie?.value).toBe(authorizeUrl.searchParams.get("state"));
      expect(stateCookie?.httpOnly).toBe(true);
      expect(stateCookie?.secure).toBe(true);
      expect(stateCookie?.sameSite).toBe("lax");
      expect(stateCookie?.domain).toBeUndefined();
      expect(verifierCookie?.value).toBeTruthy();
      expect(verifierCookie?.httpOnly).toBe(true);
      expect(Number(expiresCookie?.value)).toBeGreaterThan(Date.now());
      expect(returnCookie?.value).toBe("/fyugos/1s2d");
    });

    it("rejects disallowed non-Google providers when not approved by registration policy", async () => {
      installAuthFetchMock();

      const req = new NextRequest(`${TEST_APP_ORIGIN}/api/auth/authorize?provider=github`);
      const res = await authorizeGet(req);

      expect(res.status).toBe(307);
      const location = new URL(res.headers.get("location")!);
      expect(location.origin).toBe(TEST_APP_ORIGIN);
      expect(location.searchParams.get("auth_error")).toBe("invalid_provider");
      expect(res.cookies.get(FYUNI_SESSION_COOKIE)).toBeUndefined();
    });

    it("fails closed when FYUni is unregistered or Yet Vast Auth is unavailable", async () => {
      installAuthFetchMock({
        discoveryStatus: 404,
        discoveryPayload: {
          error: "APPLICATION_NOT_REGISTERED",
          message: "Requesting application is not registered.",
        },
      });

      const req = new NextRequest(`${TEST_APP_ORIGIN}/api/auth/authorize?returnTo=/fyugos`);
      const res = await authorizeGet(req);

      expect(res.status).toBe(307);
      const location = new URL(res.headers.get("location")!);
      expect(location.origin).toBe(TEST_APP_ORIGIN);
      expect(location.pathname).toBe("/fyugos");
      expect(location.searchParams.get("auth_error")).toBe("application_not_registered");
      expect(res.cookies.get(FYUNI_SESSION_COOKIE)).toBeUndefined();
    });
  });

  describe("Authentication callback (GET /api/auth/callback)", () => {
    it("exchanges code server-to-server, verifies JWKS assertion, establishes FYUni host-bound session, and clears temp cookies", async () => {
      const token = signTestAssertion();
      let capturedTokenBody: Record<string, unknown> | undefined;
      installAuthFetchMock({
        assertionToken: token,
        onTokenRequest: (body) => {
          capturedTokenBody = body;
        },
      });
      process.env = { ...process.env, NODE_ENV: "production" };

      const state = "valid-oauth-state-token";
      const verifier = "valid-pkce-code-verifier";
      const expiresAt = String(Date.now() + 60_000);

      const req = new NextRequest(
        `${TEST_APP_ORIGIN}/api/auth/callback?code=auth-code-123&state=${state}`,
        {
          headers: {
            cookie: [
              `${FYUNI_OAUTH_STATE_COOKIE}=${state}`,
              `${FYUNI_OAUTH_VERIFIER_COOKIE}=${verifier}`,
              `${FYUNI_OAUTH_EXPIRES_COOKIE}=${expiresAt}`,
              `${FYUNI_OAUTH_RETURN_COOKIE}=${encodeURIComponent("/fyugos/pandhidoku")}`,
            ].join("; "),
          },
        },
      );

      const res = await callbackGet(req);

      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe(`${TEST_APP_ORIGIN}/fyugos/pandhidoku`);

      expect(capturedTokenBody).toMatchObject({
        grant_type: "authorization_code",
        app_id: TEST_DISCOVERED_APP_ID,
        code: "auth-code-123",
        code_verifier: verifier,
        redirect_uri: `${TEST_APP_ORIGIN}/api/auth/callback`,
      });

      // Temporary cookies cleared
      expect(res.cookies.get(FYUNI_OAUTH_STATE_COOKIE)?.value).toBe("");
      expect(res.cookies.get(FYUNI_OAUTH_VERIFIER_COOKIE)?.value).toBe("");
      expect(res.cookies.get(FYUNI_OAUTH_EXPIRES_COOKIE)?.value).toBe("");
      expect(res.cookies.get(FYUNI_OAUTH_RETURN_COOKIE)?.value).toBe("");

      // FYUni-owned session cookie created securely and host-bound
      const sessionCookie = res.cookies.get(FYUNI_SESSION_COOKIE);
      expect(sessionCookie?.value).toBeTruthy();
      expect(sessionCookie?.httpOnly).toBe(true);
      expect(sessionCookie?.secure).toBe(true);
      expect(sessionCookie?.sameSite).toBe("lax");
      expect(sessionCookie?.domain).toBeUndefined();

      const verifiedSession = verifyFyuniSessionToken(sessionCookie?.value);
      expect(verifiedSession).toMatchObject({
        yvUserId: "yv_usr_fyudee_001",
        displayName: "Ada Player",
        provider: "google",
      });
    });

    it("rejects invalid OAuth state without creating a session and clears temp cookies", async () => {
      const req = new NextRequest(
        `${TEST_APP_ORIGIN}/api/auth/callback?code=auth-code-123&state=wrong-state`,
        {
          headers: {
            cookie: [
              `${FYUNI_OAUTH_STATE_COOKIE}=expected-state`,
              `${FYUNI_OAUTH_VERIFIER_COOKIE}=verifier`,
              `${FYUNI_OAUTH_EXPIRES_COOKIE}=${Date.now() + 60_000}`,
            ].join("; "),
          },
        },
      );

      const res = await callbackGet(req);
      expect(res.status).toBe(307);
      expect(new URL(res.headers.get("location")!).searchParams.get("auth_error")).toBe(
        "invalid_oauth_state",
      );
      expect(res.cookies.get(FYUNI_SESSION_COOKIE)).toBeUndefined();
      expect(res.cookies.get(FYUNI_OAUTH_STATE_COOKIE)?.value).toBe("");
    });

    it("rejects missing authorization code", async () => {
      const state = "valid-state";
      const req = new NextRequest(`${TEST_APP_ORIGIN}/api/auth/callback?state=${state}`, {
        headers: {
          cookie: [
            `${FYUNI_OAUTH_STATE_COOKIE}=${state}`,
            `${FYUNI_OAUTH_VERIFIER_COOKIE}=verifier`,
            `${FYUNI_OAUTH_EXPIRES_COOKIE}=${Date.now() + 60_000}`,
          ].join("; "),
        },
      });

      const res = await callbackGet(req);
      expect(res.status).toBe(307);
      expect(new URL(res.headers.get("location")!).searchParams.get("auth_error")).toBe(
        "missing_code",
      );
      expect(res.cookies.get(FYUNI_SESSION_COOKIE)).toBeUndefined();
    });

    it("rejects expired OAuth transactions", async () => {
      const state = "valid-state";
      const req = new NextRequest(
        `${TEST_APP_ORIGIN}/api/auth/callback?code=code-1&state=${state}`,
        {
          headers: {
            cookie: [
              `${FYUNI_OAUTH_STATE_COOKIE}=${state}`,
              `${FYUNI_OAUTH_VERIFIER_COOKIE}=verifier`,
              `${FYUNI_OAUTH_EXPIRES_COOKIE}=${Date.now() - 1_000}`,
            ].join("; "),
          },
        },
      );

      const res = await callbackGet(req);
      expect(res.status).toBe(307);
      expect(new URL(res.headers.get("location")!).searchParams.get("auth_error")).toBe(
        "expired_transaction",
      );
      expect(res.cookies.get(FYUNI_SESSION_COOKIE)).toBeUndefined();
    });

    it("rejects assertions signed with an untrusted key", async () => {
      const badToken = signTestAssertion({}, rogueKeyPair);
      installAuthFetchMock({ assertionToken: badToken });

      const state = "valid-state";
      const req = new NextRequest(
        `${TEST_APP_ORIGIN}/api/auth/callback?code=code-1&state=${state}`,
        {
          headers: {
            cookie: [
              `${FYUNI_OAUTH_STATE_COOKIE}=${state}`,
              `${FYUNI_OAUTH_VERIFIER_COOKIE}=verifier`,
              `${FYUNI_OAUTH_EXPIRES_COOKIE}=${Date.now() + 60_000}`,
            ].join("; "),
          },
        },
      );

      const res = await callbackGet(req);
      expect(res.status).toBe(307);
      expect(new URL(res.headers.get("location")!).searchParams.get("auth_error")).toBe(
        "invalid_assertion",
      );
      expect(res.cookies.get(FYUNI_SESSION_COOKIE)).toBeUndefined();
    });

    it("rejects assertions with wrong issuer", async () => {
      const wrongIssuerToken = signTestAssertion({ iss: "https://evil-auth.example.com" });
      installAuthFetchMock({ assertionToken: wrongIssuerToken });

      const state = "valid-state";
      const req = new NextRequest(
        `${TEST_APP_ORIGIN}/api/auth/callback?code=code-1&state=${state}`,
        {
          headers: {
            cookie: [
              `${FYUNI_OAUTH_STATE_COOKIE}=${state}`,
              `${FYUNI_OAUTH_VERIFIER_COOKIE}=verifier`,
              `${FYUNI_OAUTH_EXPIRES_COOKIE}=${Date.now() + 60_000}`,
            ].join("; "),
          },
        },
      );

      const res = await callbackGet(req);
      expect(res.status).toBe(307);
      expect(new URL(res.headers.get("location")!).searchParams.get("auth_error")).toBe(
        "invalid_assertion",
      );
      expect(res.cookies.get(FYUNI_SESSION_COOKIE)).toBeUndefined();
    });

    it("rejects assertions with wrong audience", async () => {
      const wrongAudToken = signTestAssertion({ aud: "other-app-id-123" });
      installAuthFetchMock({ assertionToken: wrongAudToken });

      const state = "valid-state";
      const req = new NextRequest(
        `${TEST_APP_ORIGIN}/api/auth/callback?code=code-1&state=${state}`,
        {
          headers: {
            cookie: [
              `${FYUNI_OAUTH_STATE_COOKIE}=${state}`,
              `${FYUNI_OAUTH_VERIFIER_COOKIE}=verifier`,
              `${FYUNI_OAUTH_EXPIRES_COOKIE}=${Date.now() + 60_000}`,
            ].join("; "),
          },
        },
      );

      const res = await callbackGet(req);
      expect(res.status).toBe(307);
      expect(new URL(res.headers.get("location")!).searchParams.get("auth_error")).toBe(
        "invalid_assertion",
      );
      expect(res.cookies.get(FYUNI_SESSION_COOKIE)).toBeUndefined();
    });

    it("rejects ephemeral_github or non-persistent identity types", async () => {
      const ephemeralToken = signTestAssertion({
        authKind: "ephemeral_github",
        yvUserId: null,
        sub: "ephemeral:gh_123",
        provider: "github",
      });
      installAuthFetchMock({ assertionToken: ephemeralToken });

      const state = "valid-state";
      const req = new NextRequest(
        `${TEST_APP_ORIGIN}/api/auth/callback?code=code-1&state=${state}`,
        {
          headers: {
            cookie: [
              `${FYUNI_OAUTH_STATE_COOKIE}=${state}`,
              `${FYUNI_OAUTH_VERIFIER_COOKIE}=verifier`,
              `${FYUNI_OAUTH_EXPIRES_COOKIE}=${Date.now() + 60_000}`,
            ].join("; "),
          },
        },
      );

      const res = await callbackGet(req);
      expect(res.status).toBe(307);
      expect(new URL(res.headers.get("location")!).searchParams.get("auth_error")).toBe(
        "invalid_identity_type",
      );
      expect(res.cookies.get(FYUNI_SESSION_COOKIE)).toBeUndefined();
    });
  });

  describe("FYUni session endpoint & logout (GET /api/auth/session, POST /api/auth/logout)", () => {
    it("recognizes guest visitors without a session cookie cleanly", async () => {
      const req = new NextRequest(`${TEST_APP_ORIGIN}/api/auth/session`);
      const res = await sessionGet(req);

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data).toEqual({
        authenticated: false,
        playerType: "guest",
        user: null,
      });
    });

    it("recognizes valid authenticated Fyudee sessions", async () => {
      const now = Math.floor(Date.now() / 1000);
      const token = signHs256Jwt(
        {
          iss: "fyuni",
          aud: "fyuni-session",
          sub: "yv_usr_fyudee_777",
          jti: "jti-session-777",
          iat: now,
          exp: now + 3600,
          yvUserId: "yv_usr_fyudee_777",
          displayName: "Fyudee Seven",
          email: "seven@example.com",
          provider: "google",
        },
        TEST_SESSION_SECRET,
      );

      const req = new NextRequest(`${TEST_APP_ORIGIN}/api/auth/session`, {
        headers: { cookie: `${FYUNI_SESSION_COOKIE}=${token}` },
      });
      const res = await sessionGet(req);

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.authenticated).toBe(true);
      expect(data.playerType).toBe("fyudee");
      expect(data.user.yvUserId).toBe("yv_usr_fyudee_777");
      expect(data.user.displayName).toBe("Fyudee Seven");
      expect(data.csrfToken).toBeTruthy();
      expect(getFyuniSession(req)?.yvUserId).toBe("yv_usr_fyudee_777");
    });

    it("rejects invalid and expired session cookies and clears them", async () => {
      const invalidReq = new NextRequest(`${TEST_APP_ORIGIN}/api/auth/session`, {
        headers: { cookie: `${FYUNI_SESSION_COOKIE}=tampered.jwt.token` },
      });
      const invalidRes = await sessionGet(invalidReq);
      expect(invalidRes.status).toBe(401);
      expect((await invalidRes.json()).authenticated).toBe(false);
      expect(invalidRes.cookies.get(FYUNI_SESSION_COOKIE)?.value).toBe("");

      const now = Math.floor(Date.now() / 1000);
      const expiredToken = signHs256Jwt(
        {
          iss: "fyuni",
          aud: "fyuni-session",
          sub: "yv_usr_fyudee_777",
          jti: "jti-expired",
          iat: now - 7200,
          exp: now - 3600,
          yvUserId: "yv_usr_fyudee_777",
          displayName: "Expired Fyudee",
          email: null,
          provider: "google",
        },
        TEST_SESSION_SECRET,
      );
      const expiredReq = new NextRequest(`${TEST_APP_ORIGIN}/api/auth/session`, {
        headers: { cookie: `${FYUNI_SESSION_COOKIE}=${expiredToken}` },
      });
      const expiredRes = await sessionGet(expiredReq);
      expect(expiredRes.status).toBe(401);
      expect(getFyuniSession(expiredReq)).toBeNull();
    });

    it("enforces Origin and CSRF protection on logout and clears host-bound session cookies", async () => {
      const crossOriginReq = new NextRequest(`${TEST_APP_ORIGIN}/api/auth/logout`, {
        method: "POST",
        headers: {
          origin: "https://evil.example.com",
          cookie: `${FYUNI_CSRF_COOKIE}=csrf-abc`,
          "x-fyuni-csrf": "csrf-abc",
        },
      });
      const crossOriginRes = await logoutPost(crossOriginReq);
      expect(crossOriginRes.status).toBe(403);

      const validReq = new NextRequest(`${TEST_APP_ORIGIN}/api/auth/logout`, {
        method: "POST",
        headers: {
          origin: TEST_APP_ORIGIN,
          cookie: `${FYUNI_SESSION_COOKIE}=some-jwt; ${FYUNI_CSRF_COOKIE}=csrf-abc`,
          "x-fyuni-csrf": "csrf-abc",
        },
      });
      const validRes = await logoutPost(validReq);
      expect(validRes.status).toBe(200);
      expect(await validRes.json()).toEqual({ ok: true, playerType: "guest" });
      expect(validRes.cookies.get(FYUNI_SESSION_COOKIE)?.value).toBe("");
      expect(validRes.cookies.get(FYUNI_CSRF_COOKIE)?.value).toBe("");
    });
  });
});
