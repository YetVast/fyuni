# Implementation Record: FYUni V1 — Fyudee Game Statistics & History

**Date:** 2026-12-17
**Repository:** `YetVast/fyuni`
**YVS Guidelines Version:** `1.2.2`
**Implementation Status:** Implemented & Verified (Mocked Firestore & Yet Vast Auth Test Suites; Live Cloud Firestore Provisioning in `fyuniverse-ff341` Pending)

---

## Part A — Original Implementation Prompt

The complete, verbatim original prompt supplied for this task is preserved below:

````markdown
# FYUni — Fyudee Game Statistics & History (V1)

## Objective

Implement persistent, individual game statistics and gameplay history for authenticated Fyudees across all playable Fyugos.

Use:
- Yet Vast Auth for player identity.
- FYUniverse Firebase / Cloud Firestore for gameplay data.
- FYUni Next.js server for secure database access.
- The existing FYUni design system and gameplay components.

The implementation must support independent game-specific data structures, statistics, and history.

This is a focused implementation milestone. Do not redesign unrelated parts of FYUni.

---

## 1. Inspect the existing codebase first

Before modifying anything, inspect:

- `AGENTS.md`
- `.yvs/standards.json`
- Existing product, architecture and roadmap documentation.
- Existing Fyugo catalogue, routes and playable game components.
- Existing game header and Info button.
- Existing game completion and scoring mechanisms.
- Yet Vast Auth integration and verified session contract.
- Existing environment configuration.
- Existing tests and code conventions.

Treat the actual source code as authoritative.

Do not invent:
- Yet Vast Auth SDK methods.
- Session properties or identity claims.
- Game completion callbacks.
- Score calculation rules.
- Game-specific data fields.

Identify the exact stable canonical user ID from the verified Yet Vast Auth session. This is the `fyudeeId`.

Never use email, email prefix, display name or login session ID as the permanent player identifier.

If the identity contract is unclear, investigate the actual Auth SDK and implementation before proceeding.

---

## 2. Firebase integration

Target Firebase project:

- Project name: FYUniverse
- Project ID: `fyuniverse-ff341`
- Database: Cloud Firestore
- Edition: Standard
- Access: Firebase Admin SDK, server-side only.

The Firestore database creation is currently pending because Google Cloud returned a Service Usage API quota error.

Therefore:

**Do not block the codebase implementation on the database being available.**

Implement the complete Firebase integration, but make configuration and connectivity gracefully manageable.

Environment variables:

```env
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
```

Requirements:

- Use Firebase Admin SDK.
- Initialize Firebase Admin only once.
- Reuse the existing Admin app instance.
- Keep credentials exclusively server-side.
- Do not use Firebase client SDK for this feature.
- Do not implement Firebase Authentication.
- Do not expose service-account information through `NEXT_PUBLIC_*`.
- Handle private-key newline formatting.
- Add placeholders to `.env.example`.
- Return a clear service-unavailable response if Firebase configuration or database connectivity is unavailable.
- Do not crash unrelated public pages or gameplay when Firebase is unavailable.
- Do not fabricate successful persistence when writes fail.

Implement a health/configuration check that distinguishes missing configuration, unavailable Firestore and operational database access without exposing sensitive information.

---

## 3. Firestore database architecture

Implement two independent root collections.

### A. `fyudeegostats`

Path:

`fyudeegostats/{fyudeeId}/fyugos/{fyugoId}`

Purpose: Store the current aggregated statistics of one Fyudee for one Fyugo.

Common fields:

```ts
type FyudeeGoStats = {
  fyudeeId: string;
  fyugoId: string;

  totalPlays: number;
  completedPlays: number;
  wins?: number;
  losses?: number;

  bestScore?: number;
  latestScore?: number;

  totalTimeTaken?: number;
  averageTimeTaken?: number;

  firstPlayedAt?: Timestamp;
  lastPlayedAt?: Timestamp;
  updatedAt: Timestamp;

  gameStats: Record<string, unknown>;
};
```

The `gameStats` field contains game-specific aggregated statistics.

Examples:

Number Nexus:
- Highest level reached.
- Best cracked attempt number.
- Average cracked attempt number.
- Any additional meaningful metrics supported by its actual mechanics.

Pandhidoku:
- Best completion time.
- Games completed by mode.
- Best results for supported board sizes.
- Other meaningful game-specific metrics.

Do not force all Fyugos to use identical game-specific statistics.

Do not create meaningless metrics or fabricated zero values for unsupported fields.

### B. `fyudeegohistory`

Path:

`fyudeegohistory/{fyudeeId}/fyugos/{fyugoId}/plays/{playId}`

Purpose: Store every individual completed game session.

Common fields:

```ts
type FyudeeGoHistory = {
  playId: string;
  fyudeeId: string;
  fyugoId: string;

  startedAt: Timestamp;
  completedAt: Timestamp;
  timeTaken?: number;

  result?: string;
  gameVersion?: string;

  createdAt: Timestamp;
};
```

Every completed play creates a new document.

Never overwrite previous game history.

Use a server-generated or securely established unique play ID.

Do not store an unbounded history array inside one document.

Bounded game-specific arrays belonging to an individual play are acceptable.

### Game-specific history

Number Nexus should preserve applicable data such as:

```ts
{
  level: 5,
  crackedAttemptNumber: 6,
  timeTaken: 120,
  attempts: [
    {
      attemptNumber: 1,
      codeGiven: "2345",
      result: "1S2D"
    },
    {
      attemptNumber: 2,
      codeGiven: "5678",
      result: "2S1D"
    }
  ]
}
```

Pandhidoku should preserve applicable information such as:

```ts
{
  mode: "medium",
  size: 9,
  timeTaken: 600,
  fyudeePlacePositions: {},
  result: "completed"
}
```

These are illustrative contracts. Inspect actual gameplay source and implement the real data fields.

---

## 4. Separate statistics and history

These are two independent data systems.

Statistics:
- One current aggregate document per Fyudee per Fyugo.
- Updated after each successfully recorded completed game.
- Used for quick display of current performance.

History:
- One immutable record per completed game.
- Never replaced by later games.
- Used to inspect individual game sessions.

Do not calculate all statistics by fetching the complete history every time the Stats view opens.

Maintain aggregate statistics incrementally on the server.

Use Firestore transactions or another reliable atomic strategy to create history and update statistics together.

Prevent duplicate completion submissions. A retry of the same play must not increment statistics twice or create duplicate history records.

---

## 5. Authentication and player ownership

Yet Vast Auth remains the only identity authority.

Use the existing verified FYUni server-side session.

For every statistics/history request:

1. Validate the current FYUni session.
2. Resolve the canonical Yet Vast Auth user ID server-side.
3. Use that ID as `fyudeeId`.
4. Never trust a browser-provided `fyudeeId`.
5. Never accept a browser-supplied user ID as proof of ownership.

Access rules:

Authenticated Fyudee:
- Read own statistics.
- Read own game history.
- Submit completed game results belonging to their own session.

Guest izuzu:
- Can continue playing.
- Cannot access persistent personal statistics.
- Cannot access persistent personal history.
- Does not receive a persistent Fyudee record.

No user can access another Fyudee's records in this milestone.

Firestore Security Rules must deny direct browser reads and writes. All database access for this feature must go through authenticated server-side APIs using Firebase Admin SDK.

---

## 6. FYUni game header UI

Modify the existing Fyugo gameplay header.

Required button arrangement:

**Info button — Fyugo title — Stats button**

- Move the existing Info button to the LEFT of the Fyugo title.
- Place a new Stats button to the RIGHT of the Fyugo title.
- The Stats button occupies the existing Info button's previous position if that is the current header layout.
- Preserve the existing Info button functionality.
- Use the existing icon library, styling, responsive behaviour and design tokens.
- Do not redesign the header.

The header must remain visually balanced on desktop and mobile.

---

## 7. Gameplay / Stats / History states

The gameplay area must support these states:

- `game`
- `stats`
- `history`

The default state is `game`.

Switching views must not unnecessarily destroy or reset an active game.

### Game state

Display the existing Fyugo gameplay component.

Existing gameplay must remain functional.

### Stats state

When the player clicks the Stats button:

- Replace the gameplay div with the Stats div.
- Fetch statistics from `fyudeegostats`.
- Fetch only the authenticated Fyudee's record for the currently selected Fyugo.
- Display statistics at the top.
- Keep the Info button available.
- Provide a clear way to return to the game.

Display applicable metrics, including:

- Total plays.
- Completed plays.
- Wins/losses where supported.
- Best score where supported.
- Latest score where supported.
- Average time where supported.
- Relevant game-specific metrics.

Do not show misleading metrics that do not apply to a particular Fyugo.

Provide:
- Loading state.
- Empty state for a player who has not played yet.
- Error state.
- Retry action.

### History section inside Stats view

Below the statistics, show a History section/button.

History must load only when the user requests it.

When the player opens History:

- Keep the Stats section visible at the top.
- Load individual history records from `fyudeegohistory`.
- Display the full list progressively.
- Sort by `completedAt` descending, newest first.
- Display each record using its game-specific presentation.
- Preserve all useful game-specific details.
- Provide a clear way to collapse or close History.

The History section should be below the statistics, not a replacement for the Stats section.

### Pagination

Initial request: maximum 7 records.

Each subsequent Load More action: maximum 7 additional records.

Use Firestore cursor pagination:

- `orderBy("completedAt", "desc")`
- Stable secondary ordering where needed.
- `limit(7)`
- `startAfter(lastDocumentSnapshot)`

Do not use offsets.

Requirements:
- Append new records to the existing list.
- Do not reload already loaded records unnecessarily.
- Prevent duplicate records between pages.
- Maintain the cursor correctly.
- Hide Load More when no additional records exist.
- Display loading state while fetching another page.
- Display retry when a page request fails.
- Do not fetch all historical records into the browser.

Display dates and times in a readable localized format.

---

## 8. Guest and authenticated UI

Guest izuzu:
- Can play all games as currently supported.
- Cannot access persistent Stats or History.
- Clicking Stats displays a sign-in requirement.
- No persistent guest Fyudee document is created.

Authenticated Fyudee:
- Can access personal Stats and History.
- Only their own records are returned.
- Do not display "Go as izuzu" anywhere.
- Do not show izuzu as an identity-switching option in dropdowns, navigation or menus.
- Signing out returns the player to guest mode.

Preserve the existing sign-in and sign-out behaviour.

---

## 9. Game completion integration

Inspect each currently playable Fyugo.

Identify the authoritative completion event and the actual result data available.

Create a shared server-side recording service with a typed extensible contract.

The recording flow:

1. Start a game session.
2. Establish a unique play ID.
3. Associate it with the authenticated Fyudee session server-side.
4. Receive completion data.
5. Validate the session and result.
6. Create an individual history record.
7. Update the corresponding statistics document.
8. Return the recording result.

Do not trust arbitrary browser-provided:
- `fyudeeId`
- Score
- Win/loss status
- Aggregate statistics
- Completion timestamp

For client-calculated game results, distinguish identity verification from score-integrity verification. Do not claim client-generated scores are cheat-proof.

Do not record abandoned games as completed unless the game already supports a meaningful abandoned result.

If a game does not currently expose sufficient completion information, document what is missing instead of inventing a result.

---

## 10. API and service architecture

Follow the existing Next.js App Router conventions.

Separate responsibilities into reusable modules:

- Firebase Admin initialization.
- Yet Vast Auth identity/session resolution.
- Statistics retrieval.
- History retrieval.
- Cursor pagination.
- Game completion validation.
- History creation.
- Statistics aggregation/update.
- UI components and state management.

Use strong TypeScript types.

Create reusable logic for common persistence operations, while allowing Fyugo-specific data schemas.

Use structured API responses and appropriate HTTP status codes.

Suggested logical endpoints (adapt to the existing repository conventions):

- GET current Fyugo statistics.
- GET current Fyugo history page.
- POST completed game result.

Do not expose arbitrary Firestore collection paths to the browser.

---

## 11. Future multi-player support

This milestone is strictly personal-data functionality.

Design the schema so that future global queries and combined statistics are possible, but do not implement them now.

Future functionality may include:
- All-Fyudee leaderboards.
- Public game statistics.
- Combined history.
- Player comparisons.
- Global game analytics.

Do not expose another player's records in the current UI or APIs.

---

## 12. Testing

Add or update tests for:

Authentication:
- Valid Fyudee identity.
- Invalid/expired session.
- Guest access.
- Cross-user access prevention.

Firestore:
- Statistics document creation.
- Statistics updates.
- History creation.
- Independent stats/history collections.
- Duplicate play prevention.
- Transaction failure handling.
- Missing Firebase configuration.
- Database unavailable behaviour.

History:
- Newest-first sorting.
- Initial limit of 7.
- Subsequent pages of 7.
- Cursor pagination.
- No duplicates.
- End-of-history behaviour.
- Empty history.
- Retry after error.

UI:
- Info button remains functional.
- Info button on left and Stats button on right of title.
- Stats replaces gameplay area.
- History appears below stats.
- Stats remain visible when History is opened.
- Return to game.
- Guest sign-in requirement.
- Authenticated player only sees personal data.
- No Go as izuzu option for authenticated users.
- Existing gameplay does not regress.

Use mocked Firebase and Auth services for automated tests. Production Firebase credentials must not be required to run tests.

---

## 13. Documentation

Update existing FYUni documentation:

- Product overview.
- Architecture.
- Roadmap.
- Relevant ADRs.
- Environment variable documentation.
- Implementation record.

Document:
- FYUniverse Firebase project.
- Admin SDK setup.
- Environment variables.
- Firestore collection paths.
- Statistics schema.
- History schema.
- Game-specific data contracts.
- Session ownership enforcement.
- Pagination strategy.
- Required indexes.
- Database creation still pending if it has not been completed.

Do not document unverified database creation or deployment as completed.

---

## 14. Scope restrictions

Do not implement:
- Firebase Authentication.
- Public leaderboards.
- Combined all-player statistics.
- Other Fyudee history access.
- Achievements.
- Social features.
- Guest-to-Fyudee migration.
- Unrelated UI redesign.
- Unrelated gameplay changes.

Do not introduce fake sample statistics or fake history records into production.

Do not commit or deploy without explicit authorization.

---

## 15. Implementation and delivery

Implement the complete feature in the existing codebase.

Run:
- Formatting checks.
- Lint.
- Typecheck.
- Unit tests.
- Production build.

Verify the guest and authenticated flows.

Firebase may not yet be provisioned. In that case:
- Complete all code that can be implemented independently.
- Verify using mocked Firebase services.
- Ensure missing configuration is handled gracefully.
- Clearly report the exact manual Firebase setup needed before live persistence can be tested.

Report:

1. Files changed.
2. Actual Yet Vast Auth identity field used.
3. Firestore schema implemented.
4. APIs and services implemented.
5. Game completion integrations.
6. Stats and History UI changes.
7. Pagination implementation.
8. Security and ownership enforcement.
9. Test and build results.
10. Remaining Firebase Console and Vercel configuration.

**Core principle:** One Fyudee has independent statistics and a complete history for every Fyugo. Statistics represent the current aggregate; history preserves every individual completed play.
````

### Defined Scope & Acceptance Criteria
- Use verified `session.yvUserId` from FYUni's existing Yet Vast Auth session (`src/lib/auth/session.ts`) as canonical `fyudeeId`.
- Implement server-only Firebase Admin integration targeting `fyuniverse-ff341` (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`) with resilient handling while Firestore creation is pending.
- Implement `fyudeegostats/{fyudeeId}/fyugos/{fyugoId}` and `fyudeegohistory/{fyudeeId}/fyugos/{fyugoId}/plays/{playId}` with atomic transactions, duplicate prevention, cursor pagination (`limit(7)`, `startAfter`), and `firestore.rules` denying direct browser access.
- Update `FyugoTitleRow` to **Info — Title — Stats**, add non-destructive `game` / `stats` / `history` views across all playable Fyugos (`1s2d`, `ultimate-tic-tac-toe`, `pandhidoku`), enforce guest sign-in requirements on Stats, hide `Go as izuzu` / `Go izuzu` for authenticated Fyudees, and verify via mocked tests and production build.

---

## Part B — Initial Repository Findings

1. **Identity Contract (`src/lib/auth/session.ts`, `src/lib/auth/yetvast-auth.ts`, `src/types/auth.ts`):**
   - `FyuniSessionPayload` verifies HS256 JWT (`iss: "fyuni"`, `aud: "fyuni-session"`) and enforces `sub === yvUserId`. `validatePersistentFyudeeAssertion` enforces `assertion.authKind === "persistent"` and non-empty `yvUserId`.
   - Canonical player identifier is `session.yvUserId`.
2. **Playable Fyugos (`src/data/fyugos.ts`):**
   - Only three embedded playable Fyugos exist (`status: "playable"`, `executionMode: "embedded"`):
     - `1s2d` (`slug: "1s2d"`): 4 difficulty levels (`easy`, `medium`, `hard`, `god`), elapsed timer (`elapsedSeconds`), `historyAttempts` (newest-first unsuccessful attempts) + `revealedSecret`, terminal statuses `"won"` and `"revealed"`, no points score.
     - `ultimate-tic-tac-toe` (`slug: "ultimate-tic-tac-toe"`): `"one-fyudee"` (human `X` vs AI `O`) and `"two-fyudees"` (local `Fyudee 1` vs `Fyudee 2`), terminal statuses `"won"` and `"draw"`, `boards`, `microOutcomes`, `moveCount`, `winner`, no gameplay timer and no points score.
     - `pandhidoku` (`slug: "pandhidoku"`): `"ascending"` (49 levels `5×5`–`11×11`) and `"random"` (`7×7`–`11×11`), `tailMode` (`"automatic" | "manual" | "pro"`), `elapsedSeconds`, `placements`, `regions`, `seed`, terminal statuses `"won"` and `"revealed"`, no points score.
   - `Number Nexus` (`fyugo-number-nexus`) is a `"coming-soon"` showcase entry.
3. **Existing Header & Guest Entry Surfaces:**
   - `FyugoTitleRow` rendered a spacer on the left, centered title/subtitle, and Info popover on the right.
   - `GoIzuzuCardLink` rendered `👻 Go izuzu` on playable `FyugoCard` footers unconditionally, and `AuthErrorBanner` rendered `Go as izuzu` regardless of `authMode`.
4. **Baseline Verification:** `npm test` passed 16 test files (90/90 tests). No `firebase-admin` package or Firestore code existed prior to this task.

---

## Part C — Implementation Report

### Files Created
- `src/types/fyudee-stats.ts` — Zod validation schemas and TypeScript contracts for `fyudeegostats`, `fyudeegohistory`, game-specific stats/history payloads, play sessions, and API DTOs.
- `src/lib/firebase/admin.ts` — Server-only singleton Firebase Admin SDK initialization (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` with `\n` normalization), `FirestoreServiceError` classification, and `checkFirestoreHealth()`.
- `src/lib/fyudee-stats/play-session.ts` — Server-only HS256 `playToken` issuance (`issuePlaySession`) and verification (`verifyPlaySessionToken`) binding `playId`, `fyudeeId`, `fyugoId`, and `startedAt`.
- `src/lib/fyudee-stats/validation.ts` — Authoritative server-side completion validation for `1s2d`, `ultimate-tic-tac-toe` (re-evaluating micro/macro boards via `rules.ts`), and `pandhidoku` (re-verifying solution rules via `isPuzzleSolved`).
- `src/lib/fyudee-stats/aggregation.ts` — Pure incremental stats aggregation (`computeNextFyudeeStats`) without reading history.
- `src/lib/fyudee-stats/repository.ts` — Server-only Firestore persistence (`getFyudeeGoStats`, `getFyudeeGoHistoryPage` with `orderBy("completedAt", "desc")`, `orderBy("playId", "desc")`, `limit(7)`, `startAfter(lastDocSnapshot)`, and `recordCompletedPlay` atomic transaction with duplicate `playId` check).
- `src/lib/fyudee-stats/api-helpers.ts` — Reusable route auth (`session.yvUserId`), CSRF/Origin enforcement, `fyugoId` validation, and 503 error mapping.
- `src/app/api/health/firestore/route.ts` — `GET /api/health/firestore`.
- `src/app/api/fyugos/[fyugoId]/stats/route.ts` — `GET /api/fyugos/[fyugoId]/stats`.
- `src/app/api/fyugos/[fyugoId]/history/route.ts` — `GET /api/fyugos/[fyugoId]/history`.
- `src/app/api/fyugos/[fyugoId]/plays/start/route.ts` — `POST /api/fyugos/[fyugoId]/plays/start`.
- `src/app/api/fyugos/[fyugoId]/plays/complete/route.ts` — `POST /api/fyugos/[fyugoId]/plays/complete`.
- `src/components/fyugos/stats/useFyugoPlayPersistence.ts` — Client hook managing `game` / `stats` / `history` view state, server play tokens, deduplicated submission, stats fetching, and cursor-paginated lazy history.
- `src/components/fyugos/stats/FyugoStatsPanel.tsx` — Shared Stats & progressive History UI with guest sign-in prompt, loading/empty/error/retry states, localized date/time formatting, and game-specific details.
- `src/components/fyugos/stats/PlayRecordingBadge.tsx` — Non-blocking end-of-round recording status indicator for authenticated Fyudees only.
- `firestore.rules` — Denies all direct browser reads and writes (`allow read, write: if false;`).
- `firestore.indexes.json` — Defines composite index on `plays` (`completedAt DESC`, `playId DESC`).
- `tests/fyudee-stats-server.test.ts` — Mocked Firestore & auth tests for health check, config, ownership, transactions, duplicate prevention, and pagination.
- `tests/fyudee-stats-ui.test.tsx` — React Testing Library tests for Info/Title/Stats layout, guest gate, lazy History + 7-per-page pagination, active game state preservation, and `Go as izuzu` hiding when authenticated.
- `docs/decisions/DR-006-fyudee-stats-history-firestore-architecture.md` — Architecture Decision Record.
- `docs/implementation/2026-12-17-fyuni-v1-fyudee-stats-and-history.md` — This implementation record.

### Files Modified
- `package.json`, `package-lock.json` — Added `firebase-admin@^14.7.0`.
- `.env.example` — Added `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` placeholders.
- `src/lib/auth/session.ts` — Exported `getFyuniSigningSecret` and `verifyStateChangingCsrfAndOrigin` (aliased as `verifyLogoutCsrfAndOrigin`).
- `src/components/auth/PlayerAuthProvider.tsx` — Exposed `csrfToken` in `PlayerAuthContextValue`.
- `src/components/auth/AuthErrorBanner.tsx` — Suppressed `Go as izuzu` / `Try Sign in` actions when `authMode === "authenticated"`.
- `src/components/guest/GoIzuzuCardLink.tsx` — Rendered `"Fyudee"` instead of `"👻 Go izuzu"` when `authMode === "authenticated"`.
- `src/components/fyugos/FyugoTitleRow.tsx` — Moved Info popover trigger to the left (`justify-self-start`) and added Stats button on the right (`justify-self-end`).
- `src/components/fyugos/1s2d/OneS2dConsole.tsx`, `src/components/fyugos/ultimate-tic-tac-toe/UltimateTicTacToeConsole.tsx`, `src/components/fyugos/pandhidoku/PandhidokuConsole.tsx` — Integrated `useFyugoPlayPersistence`, `FyugoStatsPanel`, `PlayRecordingBadge`, `startRoundSession`, `submitCompletedRound`, and `authMode === "guest"` guard around `establishIzuzuSession()`.
- `src/data/platform.ts`, `README.md`, `docs/FYUNI_PRODUCT_OVERVIEW.md`, `docs/FYUNI_ARCHITECTURE.md`, `docs/FYUNI_ROADMAP.md` — Updated documentation for V1 Fyudee stats/history and pending Firestore provisioning.
- `tests/1s2d-ui.test.tsx`, `tests/ultimate-tic-tac-toe-ui.test.tsx`, `tests/pandhidoku-ui.test.tsx` — Updated header position assertions for Info-left / Stats-right.

### Security & Ownership Enforcement
- `fyudeeId` is always resolved server-side from `session.yvUserId` after verifying the `fyuni_session` HS256 JWT; browser-provided IDs are ignored.
- State-changing endpoints (`POST /plays/start`, `POST /plays/complete`) enforce `Origin`/`Referer` + double-submit `fyuni_csrf` / `x-fyuni-csrf` checks and `playToken` binding to `(fyudeeId, fyugoId)`.
- `firestore.rules` blocks all direct browser Firestore access.

---

## Part D — Verification

All checks ran after final code edits (`2026-12-17`):

| Check | Command | Outcome | Details |
| --- | --- | --- | --- |
| Formatting | `npm.cmd run format:check` | **Passed** | `All matched files use Prettier code style!` |
| TypeScript | `npm.cmd run typecheck` | **Passed** | `tsc --noEmit` exited `0` |
| ESLint | `npm.cmd run lint` | **Passed** | `eslint .` exited `0` (`0` errors, `0` warnings) |
| Unit & Component Tests | `npm.cmd test` (`vitest run`) | **Passed** | **18 test files passed, 100/100 tests passed** (`19.15s`) with mocked Firestore & Yet Vast Auth |
| Production Build | `npm.cmd run build` | **Passed** | Next.js `16.5.1` Turbopack compiled and generated `18/18` static pages + dynamic `/api/*` routes |
| Client Bundle Secret Scan | `Select-String .next\static\**\*.js` | **Passed** | `0` matches for `FIREBASE_*`, `FYUNI_SESSION_SECRET`, `NPM_TOKEN`, or `BEGIN PRIVATE KEY` |

> **Verification Scope Note:** Cloud Firestore (`fyuniverse-ff341`) is not yet provisioned due to a Google Cloud Service Usage API quota error, so all automated tests verify behavior against an in-memory Firestore mock. Live Firestore persistence and live Yet Vast Auth OAuth sign-in remain pending infrastructure setup.

---

## Part E — Remaining Work

1. **Provision Cloud Firestore in Firebase Project `fyuniverse-ff341`:**
   - Resolve the Google Cloud Service Usage API quota / billing / API enablement error in Google Cloud Console (`firestore.googleapis.com` & `serviceusage.googleapis.com`) and create the `(default)` Cloud Firestore database in **Standard** edition.
   - Deploy `firestore.rules` and `firestore.indexes.json` to `fyuniverse-ff341`.
2. **Generate & Configure Service Account Credentials:**
   - Create/export a Firebase Admin SDK service account JSON key for `fyuniverse-ff341` in Firebase Console.
   - Configure `FIREBASE_PROJECT_ID=fyuniverse-ff341`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` (preserving `\n` newline escapes) in Vercel Project Settings (and `.env.local` for local testing).
3. **Complete Yet Vast Auth Registration (from prior V1 auth milestone):**
   - Register and approve FYUni in central Yet Vast Auth (`https://auth.yetvast.com`) and verify `GET /api/health/firestore` returns `status: "operational"` (`200`) once deployed.
4. **Live End-to-End Smoke Test:**
   - Sign in as a Fyudee, complete one play in each of `1s2d`, `Ultimate Tic-Tac-Toe`, and `Pandhidoku`, verify `fyudeegostats` and `fyudeegohistory` documents in Firebase Console, and verify cursor pagination and `izuzu` guest behavior.
