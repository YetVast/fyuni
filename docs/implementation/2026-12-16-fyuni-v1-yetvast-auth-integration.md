# Implementation Record: FYUni V1 — Yet Vast Auth Integration

**Date:** 2026-12-16
**Repository:** `YetVast/fyuni`
**YVS Guidelines Version:** `1.2.2`
**Implementation Status:** Implemented & Verified (Local + Mocked OAuth/JWKS Suites; Live Registration Pending in Central Yet Vast Auth)

---

## Part A — Original Implementation Prompt

The complete, verbatim original prompt supplied for this task is preserved below:

````markdown
# FYUni V1 — Yet Vast Auth Integration

**Project:** FYUni  
**Organization:** Yet Vast Solutions  
**Milestone:** V1  
**Feature:** Central Yet Vast Auth integration for Fyudees  
**Authentication authority:** https://auth.yetvast.com  
**Repository:** Existing FYUni repository

---

## 1. Objective

Implement optional Yet Vast Auth authentication in the existing FYUni application.

FYUni must support two types of players:

1. **izuzu** — Guest player who can access and play available Fyugos without creating an account or signing in.
2. **Fyudee** — Authenticated player whose identity is established through Yet Vast Auth.

Authentication must be optional. Never make signing in a prerequisite for discovering or playing publicly available Fyugos.

This is an integration with existing Yet Vast infrastructure, not an implementation of a new authentication system.

## 2. Mandatory discovery before implementation

Before modifying any code, inspect the complete existing repository.

Read:

- `AGENTS.md`
- `README.md`
- `.yvs/standards.json`
- `package.json`
- `.env.example`
- `docs/FYUNI_PRODUCT_OVERVIEW.md`
- `docs/FYUNI_ROADMAP.md`
- `docs/FYUNI_ARCHITECTURE.md`
- `docs/decisions/DR-001-v0-static-catalogue-and-no-runtime-db.md`
- `docs/decisions/DR-002-yvs-visual-language-and-base-ui.md`
- `docs/decisions/DR-003-defer-authentication-and-shared-runtime.md`
- `docs/implementation/2026-12-15-fyuni-v0-platform-foundation.md`

Inspect the existing:

- Application layouts and route groups.
- SiteHeader and MobileNav.
- Fyugo catalogue and domain types.
- Existing navigation and UI primitives.
- Theme implementation.
- Middleware, if present.
- Environment configuration.
- Tests and scripts.

Also inspect the latest available Yet Vast Auth integration documentation and current official SDK package contracts.

Use the existing Yet Vast Auth integration as implemented in YAI Studio and other consumers as reference material.

Do not copy old or obsolete integration implementations blindly.

**Important:** The Yet Vast Auth project documentation records source manifests at version `0.3.0`, but package publication and consumer availability must be verified. Inspect the actual published package and its exports before choosing a dependency version.

Do not invent SDK methods, endpoint paths, environment variables, assertion fields or cookie formats.

Present a concise discovery report and implementation plan, then proceed with implementation.

## 3. Authentication architecture

Use the official packages:

- `@yetvast/auth`
- `@yetvast/auth-ui` where appropriate.

Use the GitHub Packages registry.

Configure package installation through `.npmrc` and a server-side `NPM_TOKEN` with `read:packages` permission.

Never commit the token.

### Preferred integration pattern

Use the current generic consumer SDK initialization contract where supported:

`createYetVastAuthClient({ authServerOrigin, appOrigin })`

The SDK should discover the approved application registration through the canonical application origin.

Use the SDK's current registration-discovery and callback-derivation capabilities.

Do not hardcode a registration-instance ID.

Do not introduce a consumer-specific logical application ID if the current SDK dynamically resolves the application from its registered origin.

Inspect the actual package exports and official integration examples before implementation.

### OAuth flow

Implement the following architecture:

**A. Login initiation**

Create a server-side route:

`GET /api/auth/authorize`

Responsibilities:

- Initialize the Yet Vast Auth client.
- Initiate the supported authorization flow.
- Generate and retain the PKCE transaction using official SDK functionality.
- Store OAuth state and code verifier in short-lived, secure, HTTP-only transaction cookies.
- Redirect the browser to Yet Vast Auth.

Use PKCE S256.

Google is the default persistent identity provider. Do not introduce GitHub as a separate persistent sign-in option unless FYUni's approved application registration explicitly permits the relevant provider policy.

**B. Callback**

Create:

`GET /api/auth/callback`

Responsibilities:

- Receive authorization code and state.
- Validate state against the stored transaction.
- Retrieve the corresponding PKCE verifier.
- Exchange the code using the official SDK.
- Verify the signed identity assertion against central JWKS.
- Validate issuer, audience, expiration and applicable identity-policy claims.
- Confirm the expected persistent identity type.
- Establish a FYUni-owned session.
- Clear temporary OAuth transaction cookies.
- Redirect to the intended safe FYUni destination.

Use the official SDK's current `exchangeCallback()` or corresponding supported method, after verifying its exact contract.

Do not implement JWT verification manually if the SDK provides the official verifier.

**C. Session management**

FYUni must own its application session.

Use the supported Yet Vast Auth session helpers where appropriate.

Session requirements:

- HTTP-only.
- Secure in production.
- Appropriate SameSite policy.
- Host-bound cookie.
- No `.yetvast.com` cookie domain.
- Appropriate expiry.
- Server-side validation on every protected operation.
- Safe logout and cookie clearing.

Do not expose central provider tokens, private signing keys, client secrets or privileged credentials to browser code.

Do not mistake the central Yet Vast Auth session for a FYUni session.

**D. Session endpoint**

Implement an appropriate server-side session endpoint or server-side session-reading abstraction.

The frontend must be able to determine:

- Guest player.
- Authenticated Fyudee.
- Authentication loading state.

Return only the identity information required by FYUni.

Use the verified canonical `yvUserId` as the identity reference.

Do not derive the identity from an unverified email or browser-supplied user ID.

## 4. Application registration

FYUni must be registered and approved through the central Yet Vast Auth Application List.

Registration requirements:

- Primary application URL: use the actual canonical FYUni deployment origin.
- Application name: FYUni.
- Designated App Administrator: canonical Yet Vast user ID.
- Allowed redirect URI:

`https://<canonical-fyuni-origin>/api/auth/callback`

Use the exact registered URI.

Verify whether the application is already registered before attempting another registration.

Do not register the application from consumer-side code.

Do not modify the central Auth application registry or production Firestore data.

If registration or approval is pending, document the exact outstanding action. Do not simulate a successful authentication flow.

For local development, use an explicitly supported and registered loopback callback. Do not weaken production redirect validation.

## 5. Guest player — izuzu

Guest access is a first-class FYUni experience.

The default public experience must remain accessible without authentication.

Provide the following guest entry:

**Go as izuzu**

Supporting text:

"No login needed, just go and have fun."

Requirements:

- A visitor can continue without signing in.
- Guest access must not trigger an OAuth redirect.
- Public game discovery remains accessible.
- Publicly available Fyugos remain playable without authentication.
- Do not create fake Yet Vast identities for guests.
- Do not assign a fabricated `yvUserId` to izuzu.
- Guest access must not require Firebase Auth.

Guest state can be represented locally as an application-level player mode.

If an authenticated Fyudee signs out, return them to the guest experience without breaking public navigation or gameplay.

Do not automatically force login after a guest starts playing.

## 6. Fyudee experience

When a visitor selects Sign in:

- Redirect to Yet Vast Auth.
- Complete the central authentication flow.
- Return to FYUni.
- Establish the FYUni session.
- Display the authenticated player's identity appropriately.

The authenticated experience should include:

- Fyudee identity indicator.
- Account-related navigation.
- Sign-out action.
- Appropriate authenticated and unauthenticated UI states.

Use the verified identity reference, not a browser-created profile.

Do not create an independent user authentication collection.

Do not create an application-specific user database merely to duplicate Yet Vast identity information.

## 7. Authentication and gameplay separation

Authentication must not be coupled to game execution.

The same Fyugo should be accessible to izuzu and Fyudee.

Do not:

- Require login to launch a game.
- Require login to restart a game.
- Block gameplay when authentication is unavailable.
- Introduce artificial account restrictions.
- Change the game catalogue's public accessibility.

Keep player identity as an independent application context that future gameplay services can consume.

For this milestone, do not implement:

- Firestore score persistence.
- Player statistics.
- Persistent profiles.
- Leaderboards.
- Achievements.
- Cross-device gameplay synchronization.
- Fyudev accounts or creator authorization.

These are separate product capabilities and must not be introduced merely because authentication is now available.

## 8. UI integration

Integrate authentication into the existing FYUni visual language.

Inspect the current header and mobile navigation before changing them.

Provide:

- Sign in entry for unauthenticated visitors.
- Go as izuzu guest entry.
- Fyudee identity display after authentication.
- Sign-out action.
- Appropriate loading and authentication-error states.

Do not redesign the entire homepage.

Do not replace existing navigation.

Do not introduce a second visual design system.

Preserve existing light/dark theme behavior, responsive layout, accessibility and design tokens.

Reuse existing UI primitives and `@yetvast/auth-ui` where appropriate.

Do not introduce new authentication screens if the central Auth experience already provides them.

## 9. Security requirements

Preserve the following security boundaries:

1. OAuth state must be validated.
2. PKCE must use S256.
3. Authorization codes must be exchanged server-to-server.
4. Assertions must be verified using central JWKS.
5. Issuer and audience must be validated.
6. Expired and invalid assertions must be rejected.
7. Callback URLs must be exact registered URLs.
8. Return URLs must be protected against open redirects.
9. Consumer sessions must be host-bound.
10. State-changing endpoints must have appropriate CSRF and Origin protections.
11. Authentication secrets must remain server-side.
12. No browser-supplied identity or role may be trusted.
13. Logout must clear the local FYUni session safely.
14. An authentication failure must not accidentally create an authenticated session.

Never bypass the central application approval checks.

Never implement a fallback that accepts an unverified assertion when Yet Vast Auth is unavailable.

## 10. Technical implementation constraints

Follow the existing repository architecture.

- Next.js App Router.
- React.
- TypeScript.
- Existing YVS standards.
- Existing component conventions.
- Existing package manager and lockfile.
- Existing CSS and design-system decisions.

Do not migrate the existing styling system.

Do not introduce another state-management library.

Do not introduce Firebase or Firestore for this authentication milestone.

Do not introduce unnecessary backend infrastructure.

Keep authentication logic separated into appropriate modules, such as:

- Auth client initialization.
- OAuth initiation.
- OAuth callback.
- Session management.
- Authentication state.
- Authentication UI integration.

Adapt directory names to the existing repository rather than forcing an arbitrary folder structure.

## 11. Testing

Implement meaningful tests covering:

### Guest experience

- New visitor can access FYUni without authentication.
- Guest entry does not trigger OAuth.
- Public game discovery remains accessible.
- Guest can launch and play available games.
- Guest experience survives authentication service unavailability.

### Authentication initiation

- Correct Yet Vast Auth origin.
- Correct canonical application origin.
- Correct callback URL.
- PKCE S256 transaction.
- Secure transaction cookies.
- No hardcoded registration-instance ID.

### Authentication callback

- Successful code exchange.
- Valid assertion acceptance.
- Invalid state rejection.
- Missing code rejection.
- Expired transaction rejection.
- Invalid signature rejection.
- Wrong issuer rejection.
- Wrong audience rejection.
- Invalid identity-type rejection.
- Temporary cookie cleanup.

### Session

- Authenticated Fyudee recognition.
- Invalid session rejection.
- Expired session rejection.
- Secure cookie configuration.
- Successful logout.
- Session isolation between guest and authenticated states.

### Regression

- Existing homepage tests.
- Existing navigation tests.
- Existing game catalogue tests.
- Existing category filtering.
- Existing game-detail routes.
- Existing theme behavior.

Mock external Yet Vast Auth requests in automated tests. Do not depend on live OAuth or production credentials for unit tests.

Perform a separate manual integration test against the actual Auth service when the application registration and deployment are available.

## 12. Documentation

Update the existing FYUni documentation.

Create a dedicated ADR describing the decision to introduce optional Yet Vast Auth in V1 while preserving izuzu guest access.

Update:

- `docs/FYUNI_ARCHITECTURE.md`
- `docs/FYUNI_ROADMAP.md`
- `docs/FYUNI_PRODUCT_OVERVIEW.md`
- `.env.example`
- `README.md`

Add an implementation record under:

`docs/implementation/`

Document:

- Authentication architecture.
- Official SDK version.
- Actual SDK functions used.
- Application registration status.
- Callback configuration.
- Required environment variables.
- Session strategy.
- Security boundaries.
- Tests and verification.
- Known limitations.
- Remaining production setup requirements.

Never document actual secret values.

## 13. Verification and completion criteria

Run the existing project verification scripts:

- Formatting check.
- TypeScript typecheck.
- ESLint.
- Unit/component tests.
- Production build.

Fix regressions introduced by the implementation.

Verify that:

1. FYUni remains publicly accessible.
2. izuzu can enter without login.
3. Fyudee can authenticate through Yet Vast Auth.
4. A successful callback establishes a FYUni-owned session.
5. The authenticated identity comes from a verified central assertion.
6. Logout returns the visitor to guest access.
7. Invalid authentication transactions fail safely.
8. No secrets enter browser bundles.
9. Existing public routes and game discovery remain functional.
10. No score persistence or unrelated V2 features have been introduced.

Report exact test results. Do not claim a live production OAuth test passed if only mocked tests were executed.

## 14. Final implementation report

Provide:

1. Initial architecture findings.
2. Implementation summary.
3. Files created and modified.
4. SDK package version and actual APIs used.
5. Application registration status.
6. Authentication flow description.
7. Guest/Fyudee state model.
8. Environment variables required.
9. Security verification.
10. Test, typecheck, lint, formatting and build results.
11. Remaining deployment actions.
12. Known limitations.

Do not commit or deploy without explicit authorization.

---

**Core product principle:**

FYUni must remain a frictionless gaming platform.

izuzu can play without an account. Fyudee can sign in using the shared Yet Vast identity.

Yet Vast Auth establishes who the player is. FYUni decides what the player can do inside FYUni.

Authentication must enhance the gaming experience, never become a barrier to it.
````

### Defined Scope & Acceptance Criteria
- Integrate optional Yet Vast Auth (`@yetvast/auth`) in FYUni V1 while preserving frictionless `izuzu` guest access (`"No login needed, just go and have fun."`).
- Implement `GET /api/auth/authorize`, `GET /api/auth/callback`, `GET /api/auth/session`, and `POST /api/auth/logout` with PKCE `S256`, JWKS assertion verification, persistent identity enforcement (`authKind === "persistent"`, verified `yvUserId`), host-bound HTTP-only FYUni session cookies, open-redirect sanitization, and CSRF/Origin logout protection.
- Keep authentication strictly decoupled from game execution (`1s2d`, `Ultimate Tic-Tac-Toe`, `Pandhidoku`) and omit V2 persistence features.

---

## Part B — Initial Repository Findings

1. **Existing FYUni State (`c:\Users\yviyv\yvscodes\YetVastSolutions\fyuni`):**
   - Next.js `16.5.1` App Router + React `19.3.1` + TypeScript `5.8.3` (`strict: true`, `noUncheckedIndexedAccess: true`) + Tailwind CSS v4 + `@base-ui/react` `^1.9.0` + `lucide-react` + `zod` + Vitest `3.2.4` (`14` test files, `70` baseline tests passing).
   - No `.npmrc`, no `/api/` route handlers, and no `middleware.ts`.
   - Guest identity lived in `src/lib/guest-session.ts` (`sessionStorage` key `fyuni.izuzu.session`), `src/components/guest/useIzuzuSession.ts`, `GoIzuzuButton.tsx`, and `GoIzuzuCardLink.tsx`.
   - `SiteHeader.tsx` rendered `ThemeToggle`, `GoIzuzuButton`, and `MobileNav` (which only rendered nav links).
2. **Yet Vast Auth Package Publication & Reference Consumers:**
   - Queried GitHub Packages (`https://npm.pkg.github.com`):
     - `@yetvast/auth` published versions: `0.1.0`, `0.2.0`, `0.3.0`, `0.3.1`, `0.3.2` (`0.3.2` latest). Exports `createYetVastAuthClient`, `signHs256Jwt`, `verifyHs256Jwt`, `generateOpaqueToken`, `timingSafeEqualStrings`, `verifyCsrfAndOrigin`, and `isSafeRedirectUri` (`@yetvast/auth/client`).
     - `@yetvast/auth-ui` published versions: `0.1.0`, `0.2.0` (`0.3.0` is unpublished on GitHub Packages, and `0.2.0` declares `peerDependencies: { "@yetvast/auth": "^0.2.0" }`, conflicting with `@yetvast/auth@^0.3.2`).
   - Reference consumers (`../YaiStudio` and `../vastally`) both install `@yetvast/auth` (`0.3.0` / `0.3.2`) without `@yetvast/auth-ui`, delegating login screens to `https://auth.yetvast.com/authorize`.
3. **Central Application Registration Status:**
   - Queried `https://auth.yetvast.com/api/applications/discover` for `https://fyuni.yetvast.com`, `https://fyuni.vercel.app`, and `http://localhost:3000`: all returned `APPLICATION_NOT_REGISTERED` (`HTTP 404`). FYUni has not yet been registered/approved in the central Yet Vast Auth Application List.

---

## Part C — Implementation Report

### Files Created
- `.npmrc` — Configures `@yetvast:registry=https://npm.pkg.github.com` and `//npm.pkg.github.com/:_authToken=${NPM_TOKEN}`.
- `src/types/auth.ts` — Client-safe types (`PlayerAuthMode`, `FyudeeIdentity`, `PlayerAuthSessionResponse`) and `AUTH_ERROR_MESSAGES` / `formatAuthErrorMessage`.
- `src/lib/auth/redirect.ts` — `sanitizeReturnTo` using `@yetvast/auth/client` `isSafeRedirectUri` plus relative path and `/api/auth` loop protection.
- `src/lib/auth/yetvast-auth.ts` — Server-only (`"server-only"`) SDK configuration (`getYetVastAuthConfig`, `createFyuniAuthClient`), assertion policy enforcement (`validatePersistentFyudeeAssertion`), and `mapAuthErrorToRedirectCode`.
- `src/lib/auth/session.ts` — Server-only FYUni session lifecycle (`createFyuniSession`, `verifyFyuniSessionToken`, `inspectFyuniSession`, `getFyuniSession`, `getFyuniSessionFromCookies`, `requireFyuniSession`, `ensureFyuniCsrfToken`, `clearFyuniSession`, `setOAuthTransactionCookies`, `validateOAuthTransactionCookies`, `clearOAuthTransactionCookies`, `verifyLogoutCsrfAndOrigin`).
- `src/app/api/auth/authorize/route.ts` — `GET /api/auth/authorize` initiating PKCE `S256` flow (`google` default provider) and setting short-lived `HttpOnly` transaction cookies.
- `src/app/api/auth/callback/route.ts` — `GET /api/auth/callback` validating state, transaction TTL, and code; invoking `client.exchangeCallback({ code, codeVerifier })`; verifying persistent claims; clearing temporary cookies; and issuing `fyuni_session`.
- `src/app/api/auth/session/route.ts` — `GET /api/auth/session` reporting verified `fyudee` or `guest` state (401 + cookie cleanup for tampered/expired cookies) with `Cache-Control: no-store`.
- `src/app/api/auth/logout/route.ts` — `POST /api/auth/logout` validating `Origin`/`Referer` + double-submit `fyuni_csrf` / `x-fyuni-csrf` and clearing session cookies.
- `src/components/auth/PlayerAuthProvider.tsx` — Client context managing `loading` | `guest` | `authenticated` states, `signIn`, `signOut`, `enterAsIzuzu`, and `authError` URL/action handling.
- `src/components/auth/PlayerAuthControls.tsx` — Header controls rendering `Go as izuzu` + `Sign in` (with loading pill while checking session) and verified `Fyudee` popover (`yvUserId`, `Explore Fyugos`, `Yet Vast Account`, `Sign out`).
- `src/components/auth/AuthErrorBanner.tsx` — Dismissible non-blocking alert banner with `Go as izuzu` and `Try Sign in` actions.
- `tests/auth-server.test.ts` — 19 mocked server/API route tests covering SDK discovery, PKCE S256, open redirects, state/code/expiry/signature/issuer/audience/identity-type rejections, cookie cleanup, session verification, and CSRF-protected logout.
- `tests/auth-ui.test.tsx` — 3 React Testing Library tests covering loading -> guest transition, authenticated Fyudee UI + sign-out to guest mode, and auth-unavailability resilience.
- `docs/decisions/DR-005-optional-yetvast-auth-v1-and-izuzu-guest-access.md` — Architecture Decision Record for V1 optional Yet Vast Auth + izuzu guest access.
- `docs/implementation/2026-12-16-fyuni-v1-yetvast-auth-integration.md` — This implementation record.

### Files Modified
- `package.json`, `package-lock.json` — Added `@yetvast/auth@^0.3.2` and `server-only@^0.0.1`.
- `.env.example` — Added `NEXT_PUBLIC_APP_ORIGIN`, `YETVAST_AUTH_ORIGIN`, optional `YETVAST_AUTH_CLIENT_SECRET`, `FYUNI_SESSION_SECRET`, and `NPM_TOKEN`.
- `src/app/layout.tsx` — Wrapped shell with `PlayerAuthProvider` and added `AuthErrorBanner` below `SiteHeader`.
- `src/components/layout/SiteHeader.tsx` — Replaced static `GoIzuzuButton` with `PlayerAuthControls`.
- `src/components/layout/MobileNav.tsx` — Added guest (`Sign in`, `Go as izuzu`, `"No login needed, just go and have fun."`) and authenticated Fyudee (`yvUserId`, `Yet Vast Account`, `Sign out`) sections to the mobile drawer.
- `src/components/guest/GoIzuzuButton.tsx` — Updated trigger label to `Go as izuzu` and supporting copy to `"No login needed, just go and have fun."`.
- `src/data/platform.ts` — Updated terminology (`izuzu`, `Fyudee`) and V1 roadmap status.
- `tests/setup.ts`, `tests/navigation.test.tsx` — Added `"server-only"` test mock, cleared module-level `izuzu` fallback between tests, and updated header/mobile-nav/roadmap assertions.
- `README.md`, `docs/FYUNI_PRODUCT_OVERVIEW.md`, `docs/FYUNI_ROADMAP.md`, `docs/FYUNI_ARCHITECTURE.md` — Documented V1 optional Yet Vast Auth integration, routes, env vars, security boundaries, and registration requirements.

---

## Part D — Verification

All automated checks were executed after the final code edit (`2026-12-16`):

| Check | Command | Outcome | Details |
| --- | --- | --- | --- |
| Formatting | `npm.cmd run format:check` | **Passed** | `All matched files use Prettier code style!` |
| TypeScript | `npm.cmd run typecheck` | **Passed** | `tsc --noEmit` exited `0` |
| ESLint | `npm.cmd run lint` | **Passed** | `eslint .` exited `0` (`0` errors, `0` warnings) |
| Unit & Component Tests | `npm.cmd test` (`vitest run`) | **Passed** | **16 test files passed, 90/90 tests passed** (`14.08s`), with Yet Vast Auth HTTP endpoints mocked |
| Production Build | `npm.cmd run build` (`next build`) | **Passed** | Next.js `16.5.1` Turbopack compiled and generated `18/18` static pages + dynamic `/api/auth/*` routes |
| Compliance Check | `node ..\yetvast-auth\scripts\check-consumer-auth-compliance.mjs .` | **Passed** | `PASSED: Scanned 80 files. Zero Yet Vast Auth integration compliance violations found.` |
| Bundle Secret Scan | `Select-String .next\static\**\*.js` | **Passed** | Zero occurrences of `FYUNI_SESSION_SECRET`, `YETVAST_AUTH_CLIENT_SECRET`, `NPM_TOKEN`, or `yva_live_` |

> **Verification Scope Note:** Automated auth tests (`tests/auth-server.test.ts` and `tests/auth-ui.test.tsx`) mock Yet Vast Auth discovery, token exchange, and JWKS endpoints. Live end-to-end Google OAuth login against `https://auth.yetvast.com` was **not** executed because FYUni is not yet registered in the central Yet Vast Auth Application List.

---

## Part E — Remaining Work

1. **Register & Approve FYUni in Yet Vast Auth (`https://auth.yetvast.com`):**
   - Submit FYUni in the central Yet Vast Auth Application List with:
     - Application Name: `FYUni`
     - Primary URL: canonical production FYUni origin (`https://<canonical-fyuni-origin>`)
     - Designated App Administrator: canonical Yet Vast user ID
     - Allowed Redirect URI: `https://<canonical-fyuni-origin>/api/auth/callback` (plus explicitly supported loopback `http://localhost:3000/api/auth/callback` if permitted for local development)
     - Provider policy: Google persistent identity enabled (`requirePersistentIdentity: true`)
   - Complete DNS TXT domain ownership verification (`_yetvast-auth-challenge.<domain>`) and approve the application in central Auth Admin.
2. **Configure Vercel / Deployment Environment Variables:**
   - Set `NPM_TOKEN` (GitHub PAT with `read:packages` scope) for `npm install`.
   - Set `NEXT_PUBLIC_SITE_URL` (and optionally `NEXT_PUBLIC_APP_ORIGIN`) to the canonical FYUni origin.
   - Set `YETVAST_AUTH_ORIGIN=https://auth.yetvast.com`.
   - Set `FYUNI_SESSION_SECRET` (cryptographically random 32+ character secret).
   - Optionally set `YETVAST_AUTH_CLIENT_SECRET` if generated in `appadmin`.
3. **Manual Live Integration Test:**
   - Once registered, approved, and deployed, verify live `Sign in` -> Google OAuth -> `/api/auth/callback` -> verified `Fyudee` identity -> `Sign out` -> `izuzu` guest continuity.
4. **Deferred to V2:**
   - Persisted Fyudee profiles, server-verified scores, play history, leaderboards, achievements, and Fyudev creator workflows remain intentionally out of scope.
