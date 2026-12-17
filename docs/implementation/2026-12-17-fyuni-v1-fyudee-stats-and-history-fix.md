# Implementation Record: FYUni V1 — Fix FyudeeGo History Retrieval, Rename History Subcollection & Document IDs

**Date:** 2026-12-17
**Repository:** `YetVast/fyuni`
**YVS Guidelines Version:** `1.2.2`
**Implementation Status:** Code Implemented & Verified (Mocked Firestore Test Suite Passed; Live Index Deployment & Migration Execution Pending Against Deployed `fyuniverse-ff341` Firestore)

---

## Part A — Original Implementation Prompt

The complete, verbatim original prompt supplied for this task is preserved below:

````markdown
# FYUni — Fix FyudeeGo History Retrieval, Rename History Collection and Document IDs

Work directly in the existing FYUni repository. First inspect the current implementation, Firestore schema, API routes, indexes, tests, and project standards. Do not assume the existing implementation is correct.

## 1. Objectives

Implement the following:

1. Fix the persistent history retrieval failure (HTTP 503).
2. Rename the Firestore history subcollection from `plays` to `fyudeegos`.
3. Change each history document ID to the required naming convention.
4. Migrate existing history documents without losing data.
5. Rename the user-facing section from **Gameplay History** to **FyudeeGo History**.
6. Preserve the existing stats, game completion, authentication, security, and pagination functionality.

## 2. New Firestore schema

Keep the existing top-level collection and hierarchy:

`fyudeegohistory/{fyudeeId}/fyugos/{fyugoId}/fyudeegos/{historyDocumentId}`

Rename only the final subcollection:

- Old: `plays`
- New: `fyudeegos`

Each history document must use this ID format:

`{fyugoId}_{fyudeeId}_{YYYYMMDDHHmmss}`

Example:

`1s2d_yv123_20261217022802`

Use:
- `fyugoId`: canonical Fyugo identifier.
- `fyudeeId`: verified `session.yvUserId`.
- Timestamp: UTC timestamp formatted as `YYYYMMDDHHmmss`.

Use a deterministic, collision-safe approach if two plays for the same Fyudee and Fyugo are completed within the same second. Preserve the required ID prefix and timestamp format; append a short unique suffix only when necessary.

Do not use email, display name, or session ID as the Fyudee identifier.

## 3. Diagnose and fix the HTTP 503 history retrieval failure

This is the highest-priority task.

Observed behavior:
- Game completion succeeds.
- Firestore contains the completed history document.
- Stats API returns data successfully.
- Stats UI displays the correct aggregate values.
- History API returns HTTP 503.
- The UI displays: "Cloud Firestore request could not be completed."
- Retrying does not resolve the problem.

Investigate the actual cause before modifying the implementation.

Inspect:
- `GET /api/fyugos/[fyugoId]/history`
- `src/lib/fyudee-stats/repository.ts`
- `src/lib/firebase/admin.ts`
- `firestore.indexes.json`
- Existing Firestore query construction.
- Pagination cursor construction and validation.
- Vercel server logs and API error handling.

Check specifically:
1. Whether the query targets the correct new `fyudeegos` subcollection.
2. Whether the required composite index exists and has been deployed.
3. Whether index field names and sort directions match the actual query.
4. Whether the query uses `completedAt DESC` and a deterministic secondary sort.
5. Whether cursor retrieval points to the correct document path.
6. Whether the cursor document exists and belongs to the authenticated Fyudee and requested Fyugo.
7. Whether Firestore errors are being swallowed and converted into an uninformative generic 503.
8. Whether the server-side Firebase Admin SDK is using the correct project and credentials.

Do not simply increase retry attempts or hide the error.

### Error handling

Implement useful server-side error classification and structured logging.

Log:
- Error code.
- Error message.
- Requested Fyugo ID.
- Operation name.
- Whether pagination cursor was supplied.
- Firestore project ID (never credentials).

Never log private keys, authentication tokens, or sensitive personal information.

Return appropriate HTTP status codes for:
- Missing Firebase configuration.
- Firestore unavailable.
- Missing composite index.
- Invalid cursor.
- Unauthorized request.
- Unexpected server error.

Do not expose internal stack traces or credentials to the browser.

The client should display a meaningful error and retain the Retry action.

## 4. Update history document creation

Update the play completion repository and transaction to write into:

`fyudeegohistory/{fyudeeId}/fyugos/{fyugoId}/fyudeegos/{historyDocumentId}`

Preserve the existing transaction guarantees:
- Read the target history document before writing.
- Update aggregate stats and create history atomically.
- Prevent duplicate submissions from incrementing stats twice.
- Preserve play-token ownership validation.
- Preserve server-side game-result validation.

Ensure a retry of the same completion request cannot create a second history record or double-count statistics.

Keep all existing game-specific details intact.

## 5. Update history retrieval and pagination

Update the history API to query the new `fyudeegos` subcollection.

Requirements:
- Newest completed game first.
- Initial page: maximum 7 records.
- Load More: append 7 records.
- Use Firestore cursor pagination (`startAfter`).
- Do not use offset-based pagination.
- Use a deterministic secondary ordering field to prevent inconsistent ordering when timestamps match.
- Validate cursors server-side.
- Return `hasMore` accurately.
- Ensure pagination does not duplicate or skip records.
- Preserve existing client-side deduplication.

Update `firestore.indexes.json` to match the actual new query and collection scope. Do not assume that the previous `plays` index automatically supports the renamed collection.

Provide the exact Firebase CLI command to deploy the updated index.

## 6. Migrate existing history records

Existing records are currently stored under:

`fyudeegohistory/{fyudeeId}/fyugos/{fyugoId}/plays/{oldPlayId}`

Migrate them to:

`fyudeegohistory/{fyudeeId}/fyugos/{fyugoId}/fyudeegos/{newHistoryDocumentId}`

Migration requirements:
- Preserve every existing field.
- Preserve all game-specific `details`, including complete attempt arrays.
- Preserve original `completedAt`, `createdAt`, and `startedAt` timestamps.
- Preserve the original game result and time taken.
- Generate the new document ID using the required naming convention.
- Verify the destination document before deleting the source.
- Make migration idempotent so it can safely be rerun.
- Never delete a source document if its destination has not been successfully written and verified.
- Do not overwrite an existing destination document containing different data.

Implement a one-time migration script using Firebase Admin SDK, or another appropriate server-side migration mechanism. It must support a dry-run mode and report:
- Number of old records found.
- Number of new records created.
- Number of records already migrated.
- Number of failed records.
- Number of old records deleted.

Do not automatically delete old records during the initial migration run. Separate migration, verification, and deletion into explicit stages.

After successful verification, provide the command or procedure to remove the old `plays` documents.

## 7. Rename the UI

Change the visible section heading:

- Old: `Gameplay History`
- New: `FyudeeGo History`

Update all relevant labels, accessibility names, tests, and documentation.

Keep the existing:
- Expand/collapse behavior.
- Hide History control.
- Loading state.
- Empty state.
- Retry behavior.
- Seven-record pagination.
- Stats panel above the history section.

Do not change unrelated game UI or styling.

## 8. Security and architecture

Preserve the existing architecture:
- Yet Vast Auth remains the sole identity authority.
- Resolve `fyudeeId` from verified server-side `session.yvUserId`.
- Firebase Admin SDK remains server-side only.
- Firestore rules continue denying direct client reads and writes.
- Enforce ownership in API routes and repository functions.
- Maintain existing CSRF/Origin protections on state-changing endpoints.
- Never trust a client-provided Fyudee ID.

Do not introduce another database, another authentication provider, or unnecessary abstraction layers.

## 9. Tests

Add or update tests covering:

1. Successful history retrieval.
2. Empty history.
3. Seven-record initial page.
4. Correct Load More pagination.
5. Multiple records with identical completion timestamps.
6. Invalid cursor.
7. Missing cursor document.
8. Missing Firestore index error classification.
9. Firestore unavailable response.
10. Unauthorized access.
11. Cross-user history isolation.
12. Correct new document ID generation.
13. Successful migration preserving all fields.
14. Idempotent migration.
15. Failed migration never deleting the source.
16. Duplicate completion submission not creating duplicate history or incrementing stats twice.
17. All three Fyugos continuing to save and retrieve history.

Run the complete project verification suite:
- Format check.
- TypeScript typecheck.
- ESLint.
- All tests.
- Production build.

## 10. Documentation and final report

Update:
- Firestore architecture decision record.
- FYUni architecture documentation.
- Product overview if needed.
- Implementation documentation.
- Firestore index deployment instructions.
- Migration instructions.

At completion, report:

1. The actual root cause of the original HTTP 503.
2. Exact files changed.
3. New Firestore schema.
4. New history document ID convention.
5. Indexes added or modified.
6. Migration procedure and results.
7. Firebase deployment commands.
8. Environment variables required, if any changes are necessary.
9. Test, lint, typecheck, format, and build results.
10. Any remaining manual Firebase Console or Vercel actions.

Do not claim that the issue is fixed until the history endpoint has been tested against the deployed Firestore database.

Avoid unrelated refactoring. Follow the existing YVS application development standards and preserve backward compatibility until migration is verified.
````

---

## Part B — Initial Repository Findings & Root Cause Diagnosis

1. **Root Cause of Original HTTP 503 (`"Cloud Firestore request could not be completed."`):**
   - `getFyudeeGoHistoryPage` in `src/lib/fyudee-stats/repository.ts` executed `.orderBy("completedAt", "desc").orderBy("playId", "desc")`.
   - Multi-field `orderBy` queries in Cloud Firestore require a deployed composite index (`FAILED_PRECONDITION` / gRPC code `9` when absent). Single-document `docRef.get()` / transaction `tx.get` / `tx.create` / `tx.set` calls used by `Stats` and `Play Completion` require no composite index, explaining why completion and Stats succeeded while History failed consistently.
   - `firestore.indexes.json` was not deployed to Firebase (`firebase.json` and `.firebaserc` were also missing from the repo) and targeted the `plays` subcollection rather than `fyudeegos`.
   - `classifyFirestoreError()` in `src/lib/firebase/admin.ts` did not recognize `FAILED_PRECONDITION` (`code: 9` / `"requires an index"`) and fell through to its generic catch-all returning `503 firestore_unavailable` with `"Cloud Firestore request could not be completed."` and no structured server logs.
2. **Existing Local Tooling State:**
   - `.env.local`, `.firebaserc`, `firebase.json`, and `firebase` CLI were absent from the local workspace, so live Firestore queries/deployments could not be executed locally.

---

## Part C — Implementation Report

### Files Created
- `src/lib/fyudee-stats/history-id.ts` — UTC compact timestamp formatter (`YYYYMMDDHHmmss`), canonical document ID builder (`{fyugoId}_{fyudeeId}_{YYYYMMDDHHmmss}`), deterministic same-second collision suffix builder, and cursor validation (`isValidHistoryCursorId`).
- `src/lib/fyudee-stats/migration.ts` — Server-side legacy `plays` → `fyudeegos` migration engine supporting explicit `dry-run`, `migrate`, `verify`, and `delete-old` stages with post-write verification and non-overwrite conflict protection.
- `scripts/migrate-fyudee-history.mjs` — Standalone Firebase Admin CLI migration script (`--dry-run`, `--apply`, `--verify`, `--delete-old --confirm-delete`).
- `firebase.json`, `.firebaserc` — Firebase CLI configuration pointing to `fyuniverse-ff341`, `firestore.rules`, and `firestore.indexes.json`.
- `docs/implementation/2026-12-17-fyuni-v1-fyudee-stats-and-history-fix.md` — This implementation record.

### Files Modified
- `src/lib/firebase/admin.ts` — Added `missing_index` and `unexpected_error` error classifications (`FAILED_PRECONDITION` / code `9` → HTTP `500`), plus `logFirestoreOperationError()` logging safe structured metadata (`operation`, `fyugoId`, `hasCursor`, `projectId`, `classifiedCode`, `rawCode`, sanitized `errorMessage`) without credentials or user IDs.
- `src/lib/fyudee-stats/api-helpers.ts` — Updated `mapFirestoreErrorToResponse` to map `missing_index` (`500`), `unexpected_error` (`500`), `invalid_cursor` (`400`), and `firestore_unavailable`/`missing_configuration` (`503`).
- `src/types/fyudee-stats.ts` — Added `historyId?: string` to `FyudeeGoHistoryDto`.
- `src/lib/fyudee-stats/repository.ts` — Switched history path from `plays` to `fyudeegos` (`fyudeegohistory/{fyudeeId}/fyugos/{fyugoId}/fyudeegos/{historyDocumentId}`), added `playId`-based duplicate detection inside transactions before allocating `{fyugoId}_{fyudeeId}_{YYYYMMDDHHmmss}` (plus collision suffix if needed), enforced cursor format/ownership validation, and added structured error logging.
- `firestore.indexes.json` — Updated composite index `collectionGroup` from `plays` to `fyudeegos` (`queryScope: "COLLECTION"`, `completedAt DESC`, `playId DESC`).
- `src/components/fyugos/stats/FyugoStatsPanel.tsx` — Renamed visible heading & labels from **Gameplay History** to **FyudeeGo History**.
- `tests/fyudee-stats-server.test.ts`, `tests/fyudee-stats-ui.test.tsx` — Expanded mocked test suite covering all 17 test criteria.
- `docs/decisions/DR-006-fyudee-stats-history-firestore-architecture.md`, `docs/FYUNI_ARCHITECTURE.md`, `docs/FYUNI_PRODUCT_OVERVIEW.md`, `docs/FYUNI_ROADMAP.md`, `README.md` — Updated schema, index deployment, and migration documentation.

---

## Part D — Verification

All automated checks ran after the final code edit (`2026-12-17`):

| Check | Command | Outcome | Details |
| --- | --- | --- | --- |
| Migration CLI syntax | `node --check scripts/migrate-fyudee-history.mjs` | **Passed** | Exit `0` |
| Formatting | `npm.cmd run format:check` | **Passed** | `All matched files use Prettier code style!` |
| TypeScript | `npm.cmd run typecheck` | **Passed** | `tsc --noEmit` exited `0` |
| ESLint | `npm.cmd run lint` | **Passed** | `eslint .` exited `0` (`0` errors, `0` warnings) |
| Unit & Component Tests | `npm.cmd test` (`vitest run`) | **Passed** | **18 test files passed, 102/102 tests passed** (`21.57s`) with mocked Firestore & Yet Vast Auth |
| Production Build | `npm.cmd run build` | **Passed** | Next.js `16.5.1` Turbopack compiled and generated `18/18` static pages + dynamic `/api/*` routes |

> **Verification Scope Note:** Automated tests execute against `InMemoryFirestoreMock` because local Firebase credentials and Firebase CLI are not present in this environment. Live verification against the deployed `fyuniverse-ff341` Cloud Firestore database has **not** been executed yet.

---

## Part E — Remaining Work

1. **Deploy Updated Firestore Composite Index (`fyuniverse-ff341`):**
   ```bash
   firebase use fyuniverse-ff341
   firebase deploy --only firestore:indexes,firestore:rules
   ```
   Wait until the `fyudeegos` composite index (`completedAt DESC`, `playId DESC`) transitions to **Enabled** in Firebase Console.
2. **Migrate Existing `plays` Documents (with server `FIREBASE_*` credentials loaded):**
   ```bash
   node scripts/migrate-fyudee-history.mjs --dry-run
   node scripts/migrate-fyudee-history.mjs --apply
   node scripts/migrate-fyudee-history.mjs --verify
   node scripts/migrate-fyudee-history.mjs --delete-old --confirm-delete
   ```
3. **Verify Production Deployment on Vercel:**
   - Redeploy FYUni with updated `repository.ts`, `admin.ts`, and UI changes.
   - Sign in as an authenticated Fyudee, complete plays, open **Stats** → **View History** (**FyudeeGo History**), test **Load More** pagination, and confirm HTTP `200` responses in Vercel logs.
