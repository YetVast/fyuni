# Implementation Record: FYUni V1 — Interactive Two-Stage FyudeeGo History & Read-Only Replay

**Date:** 2026-12-17
**Repository:** `YetVast/fyuni`
**YVS Guidelines Version:** `1.2.2`
**Implementation Status:** Implemented & Verified (Format, Typecheck, Lint, 19/19 Test Files / 106/106 Tests Passed with Mocked Firestore, Production Build Passed)

---

## Part A — Original Implementation Prompt

The complete, verbatim original prompt supplied for this task is preserved below:

````markdown
# FYUni — Implement Interactive History Details for All Fyugos

Work directly in the existing FYUni repository. Implement a unified history browsing and replay experience across all currently playable Fyugos.

Follow YVS Application Development Standards and inspect the existing game components, history repository, API routes, Firestore schema, and state management before making changes.

## 1. Objective

Currently, the FyudeeGo History section displays extensive game details directly inside every history card.

For example, 1s2d history cards display all attempts, guesses, and results immediately.

Change this into a two-stage experience:

**Stage 1: Compact History List**
- Display only important summary information for each completed game.
- Keep the list compact and easy to scan.
- Do not display full game attempts, board states, or other detailed game data.

**Stage 2: Selected History Detail**
- When the user clicks a history item, load its complete game data.
- Display the selected historical game using the original Fyugo gameplay UI.
- Reproduce the completed/won state as it appeared when the game was originally completed.
- Allow the user to return to the history list without losing their position.

Apply this consistently to:
1. 1s2d
2. Ultimate Tic-Tac-Toe
3. Pandhidoku

Do not implement three unrelated history systems. Build on the existing shared history architecture wherever practical.

## 2. Compact history list

Each history item should display only relevant summary information.

### Common fields

Display:
- Result status: Won, Lost, Completed, Abandoned, or applicable game-specific status.
- Completion timestamp.
- Time taken.
- Game-specific level, difficulty, or mode.
- Any meaningful completion metric.

Use the actual fields stored in Firestore. Do not fabricate missing values.

### 1s2d

Display:
- Result status.
- Completion date and time.
- Time taken.
- Difficulty/level (Easy, Medium, Hard, God Mode, etc.).
- Cracked on attempt number.
- Number of attempts.

Do not display individual guesses or attempt-result chips in the list.

### Ultimate Tic-Tac-Toe

Inspect the actual game model and display appropriate summary fields, such as:
- Result status.
- Completion timestamp.
- Time taken.
- Game mode/difficulty, if applicable.
- Final outcome (Win, Loss, Draw).
- Other meaningful completion metrics already stored.

Do not display the full board in the list.

### Pandhidoku

Inspect the actual game model and display appropriate summary fields, such as:
- Result status.
- Completion timestamp.
- Time taken.
- Difficulty/mode.
- Board size or puzzle level, if applicable.
- Other meaningful completion metrics already stored.

Do not display the full puzzle or solution in the list.

### Visual design

- Retain the existing FYUni design system.
- Support both light and dark themes.
- Keep cards compact and readable.
- Maintain responsive layouts.
- Use clear visual differentiation for result statuses.
- Make the entire history item clickable.
- Include appropriate hover, focus, and active states.
- Maintain keyboard accessibility.

## 3. History detail interaction

When the user clicks a history item:

1. Retrieve the complete history document from Firestore through a server-side API.
2. Show an appropriate loading state.
3. Replace the history list view with a historical game detail view.
4. Render the original Fyugo component in its completed state.
5. Display the exact historical game data.

Do not navigate to a new game or create a new play session.

Do not modify the user's current active game state.

Provide a clear Back to History action.

When returning:
- Restore the history list.
- Preserve the current pagination position.
- Preserve expanded/collapsed state where practical.
- Avoid unnecessarily re-fetching the entire list.

## 4. Reuse the original Fyugo UI

This is a critical requirement.

Do not build a separate, simplified historical-results UI.

Instead, refactor each existing Fyugo component so that it can render either:

A. An active game session.

B. A read-only historical completed game.

Use the same visual components for both states.

Historical mode must:
- Render the original completed/won/lost state.
- Display the original game result.
- Display the original elapsed time.
- Display all original attempts, guesses, or moves.
- Display the original board/puzzle state where applicable.
- Preserve the original order of actions.
- Show the same visual feedback as the completed game.
- Disable all gameplay interactions.
- Disable Restart, Go Again, and other actions that would modify the historical record.
- Never submit a historical record as a new game completion.

For 1s2d specifically:
- Reproduce the original solved state.
- Show the cracked code.
- Show the original number of attempts.
- Show every original guess and its corresponding S/D result.
- Preserve the original difficulty and game configuration.

For Ultimate Tic-Tac-Toe:
- Reproduce the final board.
- Display the historical winner or draw.
- Preserve all relevant moves and final game state.

For Pandhidoku:
- Reproduce the completed puzzle.
- Display the original filled board and completion state.
- Preserve the original mode, difficulty, and board configuration.

Use the existing game components and their established data models. Avoid duplicating game rendering logic.

## 5. API and Firestore architecture

Keep the existing Firestore history structure:

`fyudeegohistory/{fyudeeId}/fyugos/{fyugoId}/fyudeegos/{historyDocumentId}`

The existing history list endpoint should return lightweight summary information only.

Example conceptual response:

```json
{
  "ok": true,
  "items": [
    {
      "historyId": "1s2d_yv123_20261217022802",
      "result": "won",
      "completedAt": "timestamp",
      "timeTaken": 1237,
      "level": "God Mode",
      "attemptCount": 30,
      "crackedAttemptNumber": 30
    }
  ],
  "nextCursor": "...",
  "hasMore": true
}
```

The exact response should follow the existing API conventions.

Create or update a detail endpoint:

`GET /api/fyugos/[fyugoId]/history/[historyId]`

It must return the complete historical game document, including all game-specific details.

Requirements:
- Authenticate using the existing Yet Vast Auth session.
- Resolve the Fyudee ID from verified server-side `session.yvUserId`.
- Never trust a client-provided Fyudee ID.
- Verify that the requested history record belongs to the authenticated Fyudee and requested Fyugo.
- Return 404 when the record does not exist.
- Return appropriate errors for invalid requests and Firestore failures.
- Keep Firebase Admin SDK server-side only.
- Do not expose Firestore credentials or internal stack traces.

## 6. Efficient Firestore reads

Avoid loading full historical records for every item in the history list.

Use:
- Existing cursor-based pagination.
- Maximum 7 summary records per page.
- A separate detail request when an item is selected.

If the current history document contains large `details` fields, retrieve them only through the detail endpoint.

If necessary, implement a summary projection or store summary fields at the document's top level. Do not introduce unnecessary duplicate data if the current top-level fields already support summary retrieval.

Do not use offset pagination.

## 7. Preserve game history independently

Historical rendering must be based entirely on the stored historical record.

It must not depend on:
- Current game session state.
- Current difficulty selection.
- Current game configuration.
- Current active game attempts.
- Current user's latest game.

The same historical record must render identically even after the user has played several new games or changed difficulty.

If a game implementation changes in the future, preserve compatibility with older history records through the stored game version and appropriate data adapters.

## 8. State management

Implement a clear history viewing state:

- `list`
- `loading-detail`
- `detail`
- `error`

Ensure:
- Repeated clicks do not trigger unnecessary duplicate requests.
- Selecting another history record loads the correct record.
- Stale asynchronous responses cannot overwrite a more recently selected record.
- Returning to the list does not reset pagination.
- Historical mode cannot accidentally invoke game completion APIs.
- The active game state remains untouched.

Follow the project's existing state-management patterns. Do not introduce a new state library.

## 9. Testing

Add or update tests covering:

### History list
- Compact summary rendering.
- Correct date and time formatting.
- Correct result and game-specific metrics.
- Seven-record pagination.
- Load More behavior.

### Historical detail
- Selecting a record loads the complete document.
- Correct original game state is rendered.
- All attempts/moves/board details are preserved.
- Historical mode is read-only.
- Back to History restores the list and pagination.
- Selecting another record displays the correct data.
- Historical rendering is independent of the current active game.

### Security
- Unauthenticated users cannot access private history.
- Users cannot access another Fyudee's records.
- Users cannot request records belonging to another Fyugo.
- Client-supplied identity cannot override server-side identity.

### All three Fyugos
Test historical rendering for:
- 1s2d.
- Ultimate Tic-Tac-Toe.
- Pandhidoku.

## 10. Documentation and verification

Update relevant architecture and implementation documentation.

Run:
- Formatting checks.
- TypeScript typecheck.
- ESLint.
- Complete test suite.
- Production build.

Do not modify unrelated gameplay mechanics, stats aggregation, authentication, Firestore collection naming, or history document IDs.

## 11. Final report

Report:
1. Files changed.
2. Shared history architecture implemented.
3. Summary fields used by each Fyugo.
4. Detail API implementation.
5. How each original game UI is reused in read-only historical mode.
6. Firestore read efficiency.
7. Security and ownership validation.
8. Test results.
9. Typecheck, lint, formatting, and build results.
10. Any remaining limitations.

The implementation is complete only when a user can browse compact history lists and open any historical game to see its original completed state using the actual Fyugo UI.
````

---

## Part B — Initial Repository Findings

Prior to making modifications, inspection of the repository revealed:

1. **History List Rendering (`src/components/fyugos/stats/FyugoStatsPanel.tsx`):**
   - Rendered `HistoryItemDetails` inline inside every `<li>` in the `FyudeeGo History` list.
   - For `1s2d`, every card displayed `revealedSecret` (`Code: ...`) and all individual attempt chips (`#1 1678 0S0D`, etc.).
   - For `Pandhidoku`, every card displayed all placement coordinates (`r1c1, r2c3, ...`).
   - History cards were static `<li>` elements without click/detail drill-down or a two-stage view.

2. **Persistence & API Layer (`src/app/api/fyugos/[fyugoId]/history/route.ts`, `src/lib/fyudee-stats/repository.ts`, `src/lib/fyudee-stats/validation.ts`, `src/types/fyudee-stats.ts`):**
   - `GET /api/fyugos/[fyugoId]/history` returned full `details` documents (including `attempts`, `placements`, `revealedSecret`) without Firestore `.select(...)` field projection.
   - No `GET /api/fyugos/[fyugoId]/history/[historyId]` detail endpoint existed.
   - While `UltimatePlaySubmissionSchema` submitted 9×9 `boards` and `PandhidokuPlaySubmissionSchema` submitted `regions`, `validateUltimateSubmission` and `validatePandhidokuSubmission` omitted board cell arrays and region grids from stored `details` (notably, Cloud Firestore rejects nested 2D arrays such as `number[][]` or `CellValue[][]`).

3. **Game Consoles (`OneS2dConsole.tsx`, `UltimateTicTacToeConsole.tsx`, `PandhidokuConsole.tsx`):**
   - Gameplay UI rendering was embedded directly inside stateful console components tightly coupled to `useReducer` active round state, timers, and `submitCompletedRound` effects.
   - `useFyugoPlayPersistence` managed `"game" | "stats" | "history"` views, cursor pagination (`limit(7)`), and play recording, without Stage 2 detail loading/caching/cancellation state.

---

## Part C — Implementation Report

### Files Created
- `src/app/api/fyugos/[fyugoId]/history/[historyId]/route.ts` — Authenticated single-record history detail endpoint (`GET`).
- `src/lib/fyudee-stats/history-adapters.ts` — Version-aware pure data adapters (`adaptOneS2dHistoryRecord`, `adaptUltimateHistoryRecord`, `adaptPandhidokuHistoryRecord`) converting stored history records (both `v1.0.0` and `v1.1.0`) into read-only game view models.
- `tests/fyudee-history-details-ui.test.tsx` — End-to-end UI and adapter tests covering Stage 1 compact summary cards, Stage 2 read-only historical replay across all 3 Fyugos, pagination preservation, duplicate-click deduplication, stale async response protection, error/retry, and independence from active gameplay.
- `docs/implementation/2026-12-17-fyuni-interactive-history-details.md` — Implementation record.

### Files Modified
- `src/types/fyudee-stats.ts` — Added `FyudeeGoHistorySummaryDto`, per-Fyugo summary detail types (`OneS2dHistorySummaryDetails`, `UltimateTicTacToeHistorySummaryDetails`, `PandhidokuHistorySummaryDetails`), `FyudeeHistoryDetailApiResponse`, optional `lastMove` in `UltimatePlaySubmissionSchema`, Firestore-safe 1D `boardCells` / `lastMove` on `UltimateTicTacToeHistoryDetails`, `regionCells` on `PandhidokuHistoryDetails`, and updated `FYUNI_GAME_VERSIONS` (`1.1.0` for `ultimate-tic-tac-toe` and `pandhidoku`).
- `src/lib/firebase/admin.ts` — Added `"invalid_history_id"` to `FirestoreServiceErrorCode`.
- `src/lib/fyudee-stats/api-helpers.ts` — Mapped `"invalid_history_id"` in `mapFirestoreErrorToResponse`.
- `src/lib/fyudee-stats/validation.ts` — Validated optional `lastMove` and persisted flattened 1D `boardCells` (81 entries) + `lastMove` for Ultimate Tic-Tac-Toe and flattened 1D `regionCells` (`size * size` entries) for Pandhidoku (avoiding Firestore nested-array errors).
- `src/lib/fyudee-stats/repository.ts` — Added `HISTORY_SUMMARY_FIELD_PATHS`, `serializeHistorySummaryDocument`, Firestore `.select(...)` field projection in `getFyudeeGoHistoryPage` (and `.select("playId")` on the `hasMore` probe), and `getFyudeeGoHistoryDetail` with ownership verification (`fyudeeId` + `fyugoId`).
- `src/components/fyugos/stats/useFyugoPlayPersistence.ts` — Added `HistoryDetailViewState` (`"list" | "loading-detail" | "detail" | "error"`), `selectedHistoryId`, `selectedHistoryDetail`, `historyDetailError`, immutable per-record client cache, synchronous ref-guarded click deduplication, sequence-numbered stale response cancellation, and `selectHistoryItem` / `backToHistory` / `retryHistoryDetail`.
- `src/components/fyugos/stats/FyugoStatsPanel.tsx` — Refactored Stage 1 history items into compact, keyboard-accessible `<button>` summary cards (`HistoryItemSummary`) without guesses, boards, or placement lists, and added Stage 2 detail container (`fyugo-history-detail-view`) with `Back to History`, loading, error/retry, and `renderHistoryDetail` callback.
- `src/components/fyugos/1s2d/OneS2dConsole.tsx` — Extracted shared `OneS2dGameView` used by both active play and read-only historical replay (`readOnly={true}` disables difficulty selector, Reveal, Restart, Go Again, New Round, omits `PlayRecordingBadge`, and preserves `Code Decoded!` / `Round Revealed` + newest-first `DecodingTrail`).
- `src/components/fyugos/ultimate-tic-tac-toe/UltimateTicTacToeConsole.tsx` — Extracted shared `UltimateMatchView` used by both active matches and read-only historical replay (`readOnly={true}` disables mode select, Restart, New Match, and board cells via `interactionLocked`), and included `lastMove` on play completion.
- `src/components/fyugos/pandhidoku/PandhidokuConsole.tsx` — Extracted shared `PandhidokuGameView` and added `disabled` support to `TailModeDropdown` for read-only historical replay (`readOnly={true}` disables Modes, TailModeDropdown, Restart, Reveal, and celebration/revealed action buttons, while locking `PandhidokuBoard`).
- `tests/fyudee-stats-server.test.ts` — Extended `InMemoryFirestoreMock` with `.select(...)` field projection tracking, verified lightweight summary responses, tested `GET /api/fyugos/[fyugoId]/history/[historyId]` across all 3 Fyugos, and verified 401/400/404/503 security & ownership isolation.
- `tests/fyudee-stats-ui.test.tsx` — Updated mock history list helper to `make1s2dHistorySummaryItem` matching `FyudeeGoHistorySummaryDto`.
- `docs/FYUNI_ARCHITECTURE.md` and `docs/decisions/DR-006-fyudee-stats-history-firestore-architecture.md` — Updated API, projection, adapter, and UI architecture documentation.

### Security & Ownership Boundaries
- `GET /api/fyugos/[fyugoId]/history/[historyId]` authenticates via `requireAuthenticatedFyudee` (`session.yvUserId`), ignores any client-supplied identity parameters, validates `fyugoId` and `historyId` format, reads strictly from `fyudeegohistory/{session.yvUserId}/fyugos/{fyugoId}/fyudeegos/{historyId}`, verifies `data.fyudeeId === session.yvUserId && data.fyugoId === fyugoId`, and returns `404` when missing or mismatched.
- Historical replay components operate with `readOnly={true}`, never call `startRoundSession` or `submitCompletedRound`, and do not touch active game reducers/timers.

---

## Part D — Verification

All verification checks were executed after the final code edit:

1. **Formatting (`npm.cmd run format:check`):**
   - Command: `npm.cmd run format:check`
   - Result: Passed (`All matched files use Prettier code style!`, exit code `0`).

2. **TypeScript Typecheck (`npm.cmd run typecheck`):**
   - Command: `npm.cmd run typecheck` (`tsc --noEmit`)
   - Result: Passed (`0` errors, exit code `0`).

3. **ESLint (`npm.cmd run lint`):**
   - Command: `npm.cmd run lint` (`eslint .`)
   - Result: Passed (`0` errors, `0` warnings, exit code `0`).

4. **Test Suite (`npm.cmd test`):**
   - Command: `npm.cmd test` (`vitest run`)
   - Result: Passed — **19 test files passed (19)**, **106 tests passed (106)**, duration `17.55s` (Firestore server tests run against `InMemoryFirestoreMock`; UI tests run with mocked `fetch` in `jsdom`).

5. **Production Build (`npm.cmd run build`):**
   - Command: `npm.cmd run build` (`next build`)
   - Result: Passed — compiled in `2.9s`, TypeScript finished in `8.2s`, static pages generated (`18/18` in `1145ms`), all App Router pages and API routes including `/api/fyugos/[fyugoId]/history/[historyId]` built cleanly.

---

## Part E — Remaining Work

- **Live Cloud Firestore Verification:** Automated server tests run against `InMemoryFirestoreMock`; live verification against Cloud Firestore (`fyuniverse-ff341`) with deployed composite indexes (`firebase deploy --only firestore:indexes`) remains dependent on authenticated Firebase environment configuration.
- **Legacy `v1.0.0` Records Written Before `1.1.0`:**
  - `Ultimate Tic-Tac-Toe` records created under `v1.0.0` did not store `boardCells`; `adaptUltimateHistoryRecord` renders macro-level micro-board outcomes and `winningMacroLine` with a brief summary note.
  - `Pandhidoku` records created under `v1.0.0` did not store `regionCells`; `adaptPandhidokuHistoryRecord` deterministically regenerates `regions` from stored `puzzleSeed` + `mode`/`level`/`size`.
