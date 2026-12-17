# FYUni — Technical Architecture

## 1. Architectural Approach

FYUni V1 is built as a **Next.js App Router** application using **React 19**, **TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`)**, **Tailwind CSS v4**, **`@base-ui/react`**, **`lucide-react`**, **`zod`**, and **`@yetvast/auth@^0.3.2`**, targeting **Vercel** deployment.

Key engineering principles followed in V0.1 & V1:

- **Resilient server-side persistence:** Authenticated **Fyudee** statistics (`fyudeegostats`) and immutable **FyudeeGo History** (`fyudeegohistory/.../fyudeegos/{historyDocumentId}`) run exclusively through Next.js API routes using Firebase Admin SDK (`FYUniverse` / `fyuniverse-ff341`, Cloud Firestore Standard Edition). Missing configuration, missing composite indexes, or unavailable Firestore connectivity return structured diagnostics without crashing public pages or gameplay.
- **Optional authentication & strict gameplay decoupling:** **izuzu** guest sessions (`sessionStorage`) and optional **Fyudee** sessions (host-bound `fyuni_session` HTTP-only JWT cookie issued after Yet Vast Auth JWKS verification) remain strictly independent of game execution.
- **Server Components by default:** Discovery pages and static views render on the server; `"use client"` is isolated to interactive components (`PlayerAuthProvider`, `PlayerAuthControls`, `AuthErrorBanner`, `FyugoExplorer`, `FyugoExitGuardProvider`, `GoIzuzuButton`, `GoIzuzuCardLink`, `FyugoTitleRow`, `FyugoStatsPanel`, `PlayRecordingBadge`, `OneS2dConsole`, `DecodingTrail`, `UltimateTicTacToeConsole`, `UltimateBoard`, `PandhidokuConsole`, `PandhidokuBoard`, `ThemeToggle`, `MobileNav`, `Button`).
- **One source of truth:** Catalogue data, GoLoc eligibility, and navigation href resolution live strictly in `src/types/fyugo.ts` and `src/data/fyugos.ts`, while shared Fyugo SEO generation lives in `src/lib/fyugo-metadata.ts`.
- **Clean separation of game logic and UI:** `1s2d` (`src/lib/fyugos/1s2d/`), `Ultimate Tic-Tac-Toe` (`src/lib/fyugos/ultimate-tic-tac-toe/`), and `Pandhidoku` (`src/lib/fyugos/pandhidoku/`) isolate pure game rules, puzzle generation, uniqueness verification, validation, and state transitions from React presentation components.

---

## 2. Route Structure (`src/app/`)

| Route                                       | File                                                        | Rendering                                 | Purpose                                                                          |
| ------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------- | -------------------------------------------------------------------------------- |
| `/`                                         | `src/app/page.tsx`                                          | Server Component (Static)                 | Homepage: `Welcome to FYUniverse`, description, 2 navigation CTAs                |
| `/fyugos`                                   | `src/app/fyugos/page.tsx`                                   | Server Component (Static)                 | Explore Fyugos catalogue with **GoLoc** filter and search                        |
| `/fyugos/1s2d`                              | `src/app/fyugos/1s2d/page.tsx`                              | Server Shell + Client Console             | Embedded playable **1s2d — Decode the Code** Fyugo                               |
| `/fyugos/ultimate-tic-tac-toe`              | `src/app/fyugos/ultimate-tic-tac-toe/page.tsx`              | Server Shell + Client Console             | Embedded playable **Ultimate Tic-Tac-Toe** Fyugo (`1 Fyudee` / `2 Fyudees`)      |
| `/fyugos/pandhidoku`                        | `src/app/fyugos/pandhidoku/page.tsx`                        | Server Shell + Client Console             | Embedded playable **Pandhidoku** Fyugo (`Levels` / `Random`)                     |
| `/fyugos/[slug]`                            | `src/app/fyugos/[slug]/page.tsx`                            | Server Component (`generateStaticParams`) | Fyugo detail view for showcase entries (or redirect for playable)                |
| `/games`                                    | `src/app/games/page.tsx`                                    | Server Component (Redirect)               | Redirects legacy `/games` requests to `/fyugos`                                  |
| `/games/[slug]`                             | `src/app/games/[slug]/page.tsx`                             | Server Component (Redirect)               | Redirects legacy `/games/[slug]` requests to `/fyugos` equivalents               |
| `/about`                                    | `src/app/about/page.tsx`                                    | Server Component (Static)                 | Product overview, terminology glossary, and V0.1-to-Future roadmap               |
| `/api/auth/authorize`                       | `src/app/api/auth/authorize/route.ts`                       | Route Handler (`force-dynamic`)           | Initiates Yet Vast Auth OAuth PKCE `S256` flow (Google default)                  |
| `/api/auth/callback`                        | `src/app/api/auth/callback/route.ts`                        | Route Handler (`force-dynamic`)           | Validates state/PKCE, exchanges code, verifies JWKS assertion & sets cookie      |
| `/api/auth/session`                         | `src/app/api/auth/session/route.ts`                         | Route Handler (`force-dynamic`)           | Returns current guest or verified Fyudee identity + CSRF token                   |
| `/api/auth/logout`                          | `src/app/api/auth/logout/route.ts`                          | Route Handler (`force-dynamic`)           | Origin/CSRF-protected sign-out clearing host-bound FYUni session cookies         |
| `/api/health/firestore`                     | `src/app/api/health/firestore/route.ts`                     | Route Handler (`force-dynamic`)           | Reports Firebase Admin config & Cloud Firestore readiness safely                 |
| `/api/fyugos/[fyugoId]/stats`               | `src/app/api/fyugos/[fyugoId]/stats/route.ts`               | Route Handler (`force-dynamic`)           | Authenticated personal stats read (`fyudeegostats/{fyudeeId}/fyugos/{fyugoId}`)  |
| `/api/fyugos/[fyugoId]/history`             | `src/app/api/fyugos/[fyugoId]/history/route.ts`             | Route Handler (`force-dynamic`)           | Cursor-paginated (`limit(7)`, `startAfter`, `.select(...)`) summary history read |
| `/api/fyugos/[fyugoId]/history/[historyId]` | `src/app/api/fyugos/[fyugoId]/history/[historyId]/route.ts` | Route Handler (`force-dynamic`)           | Authenticated full historical play retrieval scoped by `session.yvUserId`        |
| `/api/fyugos/[fyugoId]/plays/start`         | `src/app/api/fyugos/[fyugoId]/plays/start/route.ts`         | Route Handler (`force-dynamic`)           | Issues server-signed HS256 `playToken` with unique `playId` for session owner    |
| `/api/fyugos/[fyugoId]/plays/complete`      | `src/app/api/fyugos/[fyugoId]/plays/complete/route.ts`      | Route Handler (`force-dynamic`)           | Validates result + atomically creates history and updates stats in transaction   |
| `/robots.txt`                               | `src/app/robots.ts`                                         | Metadata Route                            | Crawler instructions                                                             |
| `/sitemap.xml`                              | `src/app/sitemap.ts`                                        | Metadata Route                            | Deduplicated sitemap listing `/`, `/fyugos`, `/about`, and Fyugos                |
| `404`                                       | `src/app/not-found.tsx`                                     | Server Component                          | Graceful fallback for invalid routes or unknown slugs                            |

---

## 3. Component & Module Architecture

```text
src/
├── components/
│   ├── auth/                            # Optional Yet Vast Auth UI integration
│   │   ├── PlayerAuthProvider.tsx       # Client session context (loading | guest | authenticated)
│   │   ├── PlayerAuthControls.tsx       # Header Go as izuzu / Sign in / Fyudee popover
│   │   └── AuthErrorBanner.tsx          # Non-blocking dismissible auth error notice
│   ├── brand/FyuniMark.tsx              # Geometric SVG emblem using YVS Indigo & Yellow tokens
│   ├── fyugos/                          # Reusable Fyugo layout, exit guard & embedded Fyugo UIs
│   │   ├── FyugoExitGuard.tsx           # Shared "Leave this Fyugo?" link & Back confirmation
│   │   ├── FyugoTitleRow.tsx            # Centered #FFFF11 title with #4B0084 border / neutral subtitle + far-right Info popover
│   │   ├── 1s2d/
│   │   │   ├── OneS2dConsole.tsx        # Controls, elapsed timer, Decode boxes, Success panel
│   │   │   └── DecodingTrail.tsx        # Animated newest-first unsuccessful attempts history
│   │   ├── ultimate-tic-tac-toe/
│   │   │   ├── MarkGlyph.tsx            # Geometric X and O SVG glyphs
│   │   │   ├── UltimateBoard.tsx        # Responsive 3×3 macro grid of nine 3×3 micro boards
│   │   │   └── UltimateTicTacToeConsole.tsx # Mode gate, Meet the Fyudees dialog, Fyudee X/O cards & AI cancellation
│   │   └── pandhidoku/
│   │       ├── PigMascot.tsx            # High-contrast pink pig mascot SVG (~25% thicker outlines)
│   │       ├── PigTailMark.tsx          # High-contrast curled pig-tail SVG (~25% thicker outlines)
│   │       ├── PandhidokuBoard.tsx      # Responsive N×N square board, 11-color 2x–10x opacity & gestures
│   │       └── PandhidokuConsole.tsx    # Static mode row, Manual-default Tail dropdown, Reveal confirmation, Info opacity & celebration UI
│   ├── games/                           # Catalogue presentation & discovery
│   │   ├── FyugoStatusBadge.tsx         # "Playable" / "Coming Soon" badge
│   │   ├── FyugoCard.tsx                # Card with Go Fyugo CTA routed via getFyugoHref()
│   │   └── FyugoExplorer.tsx            # GoLoc toggle + search filter bar & empty state
│   ├── guest/                           # izuzu browser-session guest components
│   │   ├── useIzuzuSession.ts           # Mount-safe React hook for session-only guest state
│   │   ├── GoIzuzuCardLink.tsx          # Compact "👻 Go izuzu" card link replacing Guest Play labels
│   │   └── GoIzuzuButton.tsx            # Compact "👻 Go izuzu" header trigger & popover
│   ├── layout/                          # SiteHeader, MobileNav, ThemeToggle, SiteFooter
│   └── ui/                              # Base UI + CVA primitives (Button, Badge, Card, Separator)
├── data/
│   ├── fyugos.ts                        # Catalogue data & authoritative GoLoc/href helpers
│   └── platform.ts                      # Platform copy, terminology, and roadmap definitions
├── lib/
│   ├── auth/
│   │   ├── redirect.ts                  # Open-redirect-safe returnTo path sanitizer
│   │   ├── session.ts                   # Server-only host-bound HS256 session & CSRF helpers
│   │   └── yetvast-auth.ts              # Server-only @yetvast/auth client & persistent claim checks
│   ├── fyugos/
│   │   ├── 1s2d/                        # Pure 1s2d engine (config, code gen, S/D scoring, reducer)
│   │   ├── ultimate-tic-tac-toe/        # Pure Ultimate Tic-Tac-Toe rules, state & alpha-beta AI
│   │   └── pandhidoku/                  # Pure Pandhidoku solution, organic regions, MRV solver, difficulty grader, generator & reducer
│   ├── fyugo-metadata.ts                # Shared per-Fyugo SEO/OG/Twitter/canonical builder
│   ├── guest-session.ts                 # Zod-validated sessionStorage izuzu session helper
│   ├── site.ts                          # Safe metadataBase & canonical URL origin resolution
│   └── utils.ts                         # Tailwind class merging helper
└── types/
    ├── auth.ts                          # Client-safe Fyudee identity & auth error message contracts
    └── fyugo.ts                         # Zod schemas including executionMode & GoLoc refinements
```

---

## 4. GoLoc Eligibility & Data Model

### `src/types/fyugo.ts`

Extends `FyugoSchema` with:

- `subtitle?: string` (used by `1s2d` for `"Decode the Code"`)
- `executionMode`: `"embedded" | "external" | "showcase"`
- `status`: `"playable" | "coming-soon"`
- `playableRoute?: string` (enforced via `.superRefine` so embedded playable entries require a valid `playableRoute` and non-playable entries cannot specify one)

### Authoritative GoLoc Helpers (`src/data/fyugos.ts`)

- `isGoLocEligible(fyugo)`: returns `true` **if and only if** `fyugo.status === "playable" && fyugo.executionMode === "embedded"`.
- `getGoLocFyugos(fyugos)`: filters catalogue entries through `isGoLocEligible`.
- `getFyugoHref(fyugo)`: routes GoLoc-eligible Fyugos to `fyugo.playableRoute` (`/fyugos/1s2d`) and showcase entries to `/fyugos/${fyugo.slug}`.

No component duplicates GoLoc eligibility logic or hardcodes separate GoLoc cards.

---

## 5. Guest & Optional Fyudee Session Architecture

### `izuzu` Guest Sessions (`src/lib/guest-session.ts`)

- **Session-Only Scope:** Uses `window.sessionStorage` under `fyuni.izuzu.session` (distinct from persistent saved accounts) with a strict Zod schema (`displayName: "izuzu"`, `persistenceScope: "session-only"`).
- **Generated Anonymous Identifier:** Uses `crypto.randomUUID()` (or `crypto.getRandomValues` fallback) to avoid hardcoded shared IDs while collecting zero personal data and zero fabricated `yvUserId` values.
- **Hydration Safety:** `useIzuzuSession` reads/establishes session state inside `useEffect` after mount so SSR HTML stays deterministic.

### Optional `Fyudee` Sessions via Yet Vast Auth (`src/lib/auth/`)

- **SDK Discovery Contract:** `createYetVastAuthClient({ authServerOrigin, appOrigin })` (`@yetvast/auth@^0.3.2`) dynamically discovers FYUni's approved canonical `applicationId` and callback URL (`${appOrigin}/api/auth/callback`) from `https://auth.yetvast.com` without hardcoding registration IDs.
- **OAuth & JWKS Verification:** `GET /api/auth/authorize` creates a PKCE `S256` transaction (`Google` default persistent provider) and stores `state`, `codeVerifier`, `expiresAt`, and sanitized `returnTo` in `HttpOnly`, `SameSite=Lax`, `Secure` (in production) host-bound cookies. `GET /api/auth/callback` validates state (`timingSafeEqualStrings`), transaction expiry, and authorization code, executes `client.exchangeCallback({ code, codeVerifier })` (verifying asymmetric JWT signatures via central JWKS), enforces exact `iss`, `aud`, `exp`, `authKind === "persistent"`, and `yvUserId`, and clears temporary cookies.
- **FYUni-Owned Session (`fyuni_session`):** Signed HS256 JWT (`iss: "fyuni"`, `aud: "fyuni-session"`, 7-day TTL) stored in a host-bound `HttpOnly`, `SameSite=Lax`, `Secure` (in production), `Path=/` cookie with **no `Domain` attribute** (never `.yetvast.com`). `POST /api/auth/logout` enforces `Origin`/`Referer` + double-submit `fyuni_csrf` / `x-fyuni-csrf` checks before clearing cookies and returning the user cleanly to guest mode.

---

## 6. 1s2d Gameplay Architecture (`src/lib/fyugos/1s2d/` & `src/components/fyugos/`)

### Reusable Fyugo Header & Exit Confirmation (`FyugoTitleRow` & `FyugoExitGuard`)

- `FyugoTitleRow` uses a symmetric 3-track CSS Grid (`2.25rem | 1fr | 2.25rem`) placing the `@base-ui/react/popover` **Info** trigger on the left, the centered `<h1>` Fyugo title in YVS yellow (`#FFFF11` / `text-yetvast-yellow`) framed with a restrained YVS Indigo-Violet (`#4B0084` / `border-yetvast-indigo`) border + neutral subtitle, and a **Stats** toggle button on the right. Detail pages (`/fyugos/[slug]`) apply the same `border-yetvast-indigo` treatment to their `<h1>` title.
- Each playable console (`OneS2dConsole`, `UltimateTicTacToeConsole`, `PandhidokuConsole`) supports `"game" | "stats" | "history"` states via `useFyugoPlayPersistence` and `FyugoStatsPanel` without destroying active round state when toggling views. History uses a two-stage flow: Stage 1 (`"list"`) lazy-loads lightweight summary cards (7 per page, Firestore `.select(...)` projection, cursor pagination `orderBy("completedAt", "desc")`, `orderBy("playId", "desc")`, `startAfter(lastDocumentSnapshot)`); Stage 2 (`"loading-detail" | "detail" | "error"`) fetches the full record from `GET /api/fyugos/[fyugoId]/history/[historyId]` and reuses each Fyugo's original UI (`OneS2dGameView`, `UltimateMatchView`, `PandhidokuGameView`) in read-only historical mode via `src/lib/fyudee-stats/history-adapters.ts`, preserving list pagination on **Back to History**.
- `FyugoExitGuardProvider` (mounted around header, main content, and footer in `src/app/layout.tsx`) listens to `useFyugoExitGuard(isActive)` from active playable Fyugo consoles and intercepts internal route changes and browser `popstate` back navigation with the shared **Leave this Fyugo?** (`Stay` / `Exit Fyugo`) confirmation dialog without creating navigation traps or promising saved progress.

### 1s2d Layout & State (`OneS2dConsole` + `game-state.ts`)

- **Row 1:** Direct difficulty `<select>` (`Easy — 4 digits`, `Medium — 5 digits`, `Hard — 6 digits`, `God Mode — 7 letters`), **Reveal**, and **Restart**.
- **Row 2:** `Time: MM:SS` elapsed timer starting on the first valid attempt (idle on page load and invalid guesses) and stopping immediately on win or reveal.
- **Row 3:** Centered single-row `Decode` character boxes (`flex-nowrap`, responsive widths fitting up to 7 boxes on mobile) that auto-submit valid completed sequences, or the **Code Decoded!** success panel (**Go Again**, displaying decoded characters in green `bg-success` / `text-success-foreground`) / **Round Revealed** panel when ended.
- **Row 4:** `DecodingTrail` displaying valid **unsuccessful** attempts **newest first** with `.animate-attempt-enter` (disabled under `prefers-reduced-motion: reduce`), strictly excluding the winning guess from history.

---

## 7. Ultimate Tic-Tac-Toe Architecture (`src/lib/fyugos/ultimate-tic-tac-toe/` & `src/components/fyugos/ultimate-tic-tac-toe/`)

- **Pure Rules (`rules.ts`):** Maintains explicit 9×9 board state (`boards`), per-micro-board outcomes (`active`, `won` + `winningLine`, `draw`), `forcedBoardIndex`, `currentPlayer`, `winningMacroLine`, and `lastMove`. Enforces forced-board routing, free-choice fallback when destination boards are won or drawn (including self-completed destination boards), and match-completion locks.
- **Competent AI (`ai.ts`):** Iterative-deepening minimax with alpha-beta pruning, principal-variation & tactical move ordering, and a deterministic node budget (`chooseComputerMove`), prioritizing macro/micro wins, threat blocking, live macro-line potential, and safe destination routing.
- **UI, Identity Cards & Cancellation (`UltimateTicTacToeConsole.tsx`, `UltimateBoard.tsx`):** Begins on a mode-selection gate (**1 Fyudee** vs AI `O` starting directly on **Go**, or **2 Fyudees** opening the **Meet the Fyudees** name-entry dialog with required/trimmed/max-24/distinct validation in memory), labels cards and outcome badges **Fyudee X** / **Fyudee O** without a mode badge, places the turn indicator directly beneath the two identity cards and above destination instructions, uses `matchEpochRef` + `expectedMoveCount` reducer verification to invalidate stale async AI turns, and keeps all nine micro boards square inside mobile and desktop viewports.

---

## 8. Pandhidoku Architecture (`src/lib/fyugos/pandhidoku/` & `src/components/fyugos/pandhidoku/`)

- **Solution Generation (`solution.ts`):** Randomized backtracking produces an `N`-row permutation with adjacent column separation `|col(r) - col(r-1)| >= 2`, enforcing 1 pig per row/column and zero orthogonal or diagonal contact.
- **Organic Region Generation & Canonical Palette (`regions.ts` & `config.ts`):** Multi-source frontier expansion grows `N` non-overlapping, orthogonally connected regions around the solution seeds using mixed compact-anchor and winding target sizes and anti-strip penalties (`rowSpan >= 2 && colSpan >= 2` for regions of size `>= 3`). `assignCanonicalRegionOrder` deterministically orders regions `0..N-1` in top-left scan order so regions stably map in priority order to the standardized 11-color high-opacity palette (`Red`, `Blue`, `Green`, `Yellow`, `Pink`, `Orange`, `Grey`, `White`, `Purple`, `Light Blue`, `Black`, cycling modulo 11).
- **Uniqueness Verification (`solver.ts`):** Exact bitmask + MRV + constraint-propagation solver (`solvePuzzle(..., limit = 2)`) counts valid solutions and aborts immediately once two solutions are found. Zero-solution and multi-solution grids are rejected.
- **Difficulty Calibration (`difficulty.ts` & `generator.ts`):** `carveUniqueRegions` iteratively eliminates alternate witness solutions via connectivity-preserving boundary transfers with tabu tracking so `S` remains valid and converges quickly up to `11×11`. `analyzeDifficulty` simulates Tier 0 singles, Tier 1 pointing/adjacency-shadow eliminations, Tier 2 row/col/region subsets, and Tier 3 lookahead to calibrate Levels across `5×5`–`11×11`. Every puzzle stores an internal `seed` for reproducibility while hiding `solution` from public UI projections.
- **Gestures, Tail Modes, Reveal, Opacity & Zero Persistence (`gameplay.ts`, `PandhidokuConsole.tsx`, `PandhidokuBoard.tsx`):** Pointer/touch gesture state separates single tap (mark/toggle manual tail after the double-tap window), long press (place pig), and double tap (clear pig or manual tail) with keyboard fallbacks (`Enter`/`Space`, `t`/`m`, `Delete`/`Backspace`). Row 1 displays `Modes`, static `Levels` (+ `Level X / 49`) or `Random` text, and the right-aligned Tail dropdown (defaulting to **Manual** icon-only, displaying `Auto` for **Automatic** and `Pro` for **I'm Pro**). Row 2 pairs `Restart` and `Reveal` (left), centered `k/N` pig count, and right-aligned bare `00:00` count-up timer (no `"Pigs"`/`"Time"` labels or countdown limits). **Reveal** requires alertdialog confirmation (`"Are you sure you want to reveal the solution? This will end your current round."`) before populating solution pigs, transitioning to `"revealed"` status, locking board interactions, and rendering a distinct **Solution Revealed** banner. The Info popover places the in-memory **Region Opacity** `<select>` (`2x`–`10x`, default `5x`) at the top above How to Play, Controls, and Tail Modes, mapped deterministically in `config.ts`, while `PigMascot` and `PigTailMark` apply ~25% thicker `#1A0512` strokes. State lives strictly in React memory with zero browser storage or backend calls.

## 9. Firestore Persistence & Current Limitations

- **FYUniverse Firestore Integration (`fyuniverse-ff341`):**
  - `src/lib/firebase/admin.ts` initializes a singleton Firebase Admin app from `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` (with escaped `\n` normalization).
  - Two independent root collections store per-Fyudee data keyed by canonical Yet Vast Auth `session.yvUserId`:
    - `fyudeegostats/{fyudeeId}/fyugos/{fyugoId}` (`FyudeeGoStats`)
    - `fyudeegohistory/{fyudeeId}/fyugos/{fyugoId}/fyudeegos/{historyDocumentId}` (`FyudeeGoHistory`, where `historyDocumentId` is `{fyugoId}_{fyudeeId}_{YYYYMMDDHHmmss}` in UTC, plus a short deterministic suffix only on same-second collisions)
  - `firestore.rules` denies all direct client/browser reads and writes; `firestore.indexes.json` defines the composite index (`completedAt DESC`, `playId DESC`) on collection group `fyudeegos` (`queryScope: "COLLECTION"`), wired via `firebase.json` and `.firebaserc`.
  - **Index Deployment & Migration:** Composite index deployment (`firebase deploy --only firestore:indexes`) and legacy `plays` -> `fyudeegos` migration (`node scripts/migrate-fyudee-history.mjs`) must be executed against `fyuniverse-ff341` before verifying live history retrieval. Automated unit tests run against an in-memory Firestore mock.
- **Identity Verification vs. Client-Generated Puzzles:** Server APIs strictly enforce `session.yvUserId` ownership, CSRF/Origin checks, `playToken` binding, duplicate `playId` transaction prevention, and game-rule validation, but because `1s2d` and `Pandhidoku` generate puzzle secrets client-side in V1, client-submitted scores/solutions are not cheat-proof.
- **Ephemeral Guest & In-Progress State:** `izuzu` guest sessions (`sessionStorage`) clear when the browser tab ends and never write persistent Firestore records. In-progress game boards (and `Pandhidoku`'s 49-level unlock state) remain in React memory until round completion.
- **Unplayable Showcase Entries:** The six original showcase Fyugos remain `coming-soon` until V1 shared runtime work begins.
