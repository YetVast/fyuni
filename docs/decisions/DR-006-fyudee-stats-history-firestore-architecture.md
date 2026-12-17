# DR-006: Individual Fyudee Statistics & Gameplay History via Server-Side Cloud Firestore (V1)

**Date:** 2026-12-17
**Status:** Accepted

## Context

FYUni V1 introduced optional **Yet Vast Auth** authentication (`Fyudee`, canonical `yvUserId`) alongside frictionless `izuzu` guest sessions (`DR-005`). Authenticated Fyudees now need persistent, individual game statistics and gameplay history across all playable embedded Fyugos (`1s2d`, `Ultimate Tic-Tac-Toe`, `Pandhidoku`) without compromising `izuzu` guest play or introducing Firebase Client SDK / Firebase Authentication.

## Decisions

1. **Server-Only Firebase Admin SDK (`FYUniverse` / `fyuniverse-ff341`):**
   - Cloud Firestore (Standard Edition) in project `fyuniverse-ff341` is accessed strictly server-side through a singleton `firebase-admin` instance (`src/lib/firebase/admin.ts`) configured via `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` (never exposed via `NEXT_PUBLIC_*`).
   - Direct browser reads and writes are denied in `firestore.rules`. Firebase Authentication is intentionally omitted; **Yet Vast Auth** (`session.yvUserId`) remains the sole identity authority.
   - Missing configuration or unavailable Firestore connectivity fails gracefully (`503 Service Unavailable`) without crashing public browsing or `izuzu` / `Fyudee` gameplay.

2. **Two Independent Root Collections:**
   - **Aggregated Statistics (`fyudeegostats/{fyudeeId}/fyugos/{fyugoId}`):** Stores one current aggregate document per Fyudee per Fyugo with common fields (`totalPlays`, `completedPlays`, optional `wins`/`losses`, `totalTimeTaken`, `averageTimeTaken`, timestamps) and a flexible `gameStats` object tailored to each game's real mechanics (avoiding fabricated scores or meaningless zero values).
   - **Immutable Play History (`fyudeegohistory/{fyudeeId}/fyugos/{fyugoId}/plays/{playId}`):** Stores one immutable document per completed/ended round using a server-generated UUID `playId`, bounded per-play arrays, and game-specific `details`.

3. **Server-Issued Play Tokens & Atomic Transactions:**
   - `POST /api/fyugos/[fyugoId]/plays/start` issues a server-signed HS256 `playToken` binding `playId`, `fyudeeId`, `fyugoId`, and `startedAt` to the authenticated session.
   - `POST /api/fyugos/[fyugoId]/plays/complete` verifies the session, CSRF/Origin, `playToken` ownership, and game-rule consistency, then runs a single Firestore transaction (`db.runTransaction`) that reads both documents first, exits idempotently (`duplicate: true`) if `playId` already exists, and otherwise writes the immutable history record and updates aggregate statistics incrementally.

4. **Cursor Pagination & View Separation:**
   - `GET /api/fyugos/[fyugoId]/history` enforces `orderBy("completedAt", "desc")`, secondary `orderBy("playId", "desc")`, `limit(7)`, and `startAfter(lastDocumentSnapshot)` (composite index recorded in `firestore.indexes.json`).
   - `FyugoTitleRow` places **Info** on the left, title in the center, and **Stats** on the right. Opening Stats replaces the gameplay view without resetting active game state; History loads lazily below Stats only when requested.

## Consequences

- Statistics load in `O(1)` single-document reads without scanning history.
- Retries of completed rounds cannot double-count statistics or duplicate history records.
- Because `1s2d` and `Pandhidoku` generate secrets/puzzles client-side in V1, server validation verifies identity ownership and rule consistency rather than anti-cheat secret secrecy.
- Live Cloud Firestore persistence awaits completion of Firestore database provisioning in `fyuniverse-ff341` and setting `FIREBASE_*` secrets in deployment environments.
