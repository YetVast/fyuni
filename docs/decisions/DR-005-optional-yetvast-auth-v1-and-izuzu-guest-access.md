# DR-005: Optional Yet Vast Auth (V1) and First-Class izuzu Guest Access

**Date:** 2026-12-16
**Status:** Accepted

## Context

FYUni V0/V0.1 established public Fyugo discovery (`/fyugos`, **GoLoc**) and embedded playable experiences (`1s2d`, `Ultimate Tic-Tac-Toe`, `Pandhidoku`) using ephemeral `izuzu` guest sessions (`sessionStorage`), while deferring authentication to later releases (`DR-003`).

For **FYUni V1**, FYUni introduces optional **Yet Vast Auth** (`https://auth.yetvast.com`) integration so players who want a verified **Fyudee** identity can sign in across Yet Vast Solutions products, without weakening frictionless **izuzu** guest access or coupling authentication to gameplay execution.

## Decisions

1. **Optional Authentication Boundary (izuzu First-Class + Fyudee Optional):**
   - Public discovery (`/`, `/fyugos`, `/fyugos/[slug]`, `/about`) and embedded playable Fyugos (`/fyugos/1s2d`, `/fyugos/ultimate-tic-tac-toe`, `/fyugos/pandhidoku`) remain 100% accessible without login.
   - Visitors can enter anytime via **Go as izuzu** (_"No login needed, just go and have fun."_) with zero OAuth redirects and zero fabricated `yvUserId` values.
   - Gameplay state and auth state remain completely decoupled; V2 features (persisted scores, leaderboards, achievements, profiles) remain out of scope for V1.
2. **Official SDK Contract (`@yetvast/auth@^0.3.2`):**
   - Server-side integration uses `createYetVastAuthClient({ authServerOrigin, appOrigin })` (plus optional `clientSecret` when provisioned) from `@yetvast/auth/server`.
   - FYUni never hardcodes an `applicationId`, never configures `YETVAST_APP_ID`, never manually constructs `/authorize` URLs, and relies on the SDK's registry-backed `/api/applications/discover` resolution and canonical `${appOrigin}/api/auth/callback` derivation.
   - Note on `@yetvast/auth-ui`: At implementation time, only `@yetvast/auth-ui@0.2.0` (`peerDependencies: { "@yetvast/auth": "^0.2.0" }`) was published on GitHub Packages. Because FYUni requires `@yetvast/auth@^0.3.2` for registry-backed discovery and delegates sign-in UI to central Yet Vast Auth (`/authorize`), FYUni uses its existing `@base-ui/react` and YVS Visual Language v1.0 components rather than introducing a conflicting UI package dependency.
3. **PKCE S256 OAuth Routes & Persistent Identity Policy:**
   - `GET /api/auth/authorize` initiates OAuth with Google as the default persistent provider, stores opaque `state`, PKCE `codeVerifier`, transaction expiry, and sanitized relative `returnTo` in short-lived `HttpOnly` host-bound cookies, and redirects to Yet Vast Auth.
   - `GET /api/auth/callback` validates `state` (`timingSafeEqualStrings`), transaction expiry, and `code`, calls `client.exchangeCallback({ code, codeVerifier })` for server-to-server token exchange and central JWKS asymmetric signature verification, enforces `iss`, `aud`, `exp`, `authKind === "persistent"`, and canonical `yvUserId`, clears temporary transaction cookies, and issues a FYUni-owned session.
   - Non-persistent identity types (such as `ephemeral_github`) are rejected unless explicitly permitted by FYUni's approved central registration policy.
4. **FYUni-Owned Host-Bound Session (`fyuni_session`):**
   - FYUni issues its own HS256-signed JWT (`fyuni_session`) using `FYUNI_SESSION_SECRET` (`iss: "fyuni"`, `aud: "fyuni-session"`, `HttpOnly`, `SameSite=Lax`, `Secure` in production, `Path=/`, **no `Domain` attribute** — never `.yetvast.com`).
   - `GET /api/auth/session` returns current guest or verified Fyudee state (`yvUserId`, `displayName`, `email`, `provider`, `expiresAt`).
   - `POST /api/auth/logout` validates `Origin`/`Referer` and double-submit CSRF token (`fyuni_csrf` + `x-fyuni-csrf`), clears `fyuni_session` and `fyuni_csrf`, and returns the player to guest mode without disrupting public navigation or gameplay.

## Alternatives Considered

- **Requiring Yet Vast Auth before playing Fyugos:** Rejected because it violates FYUni's frictionless guest-play principle (`izuzu`).
- **Sharing a `.yetvast.com` wildcard cookie or trusting central auth cookies directly:** Rejected per Yet Vast Auth security boundaries; every consumer owns its own host-bound session.
- **Installing `@yetvast/auth-ui@0.2.0` alongside `@yetvast/auth@^0.3.2`:** Rejected due to peer dependency mismatch (`^0.2.0`) and because central Yet Vast Auth already hosts the sign-in screen.

## Consequences

- FYUni supports both `izuzu` guests and verified `Fyudee` sessions cleanly without adding Firestore, user tables, or score persistence.
- Production OAuth sign-in requires completing FYUni's application registration and domain ownership verification in the central Yet Vast Auth Application List (`https://auth.yetvast.com`), plus configuring `NPM_TOKEN`, `FYUNI_SESSION_SECRET`, and `NEXT_PUBLIC_SITE_URL` (and optional `YETVAST_AUTH_CLIENT_SECRET`) in Vercel.
