# FYUni — Technical Architecture

## 1. Architectural Approach

FYUni V0.1 is built as a focused **Next.js App Router** application using **React 19**, **TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`)**, **Tailwind CSS v4**, **`@base-ui/react`**, **`lucide-react`**, and **`zod`**, targeting **Vercel** deployment.

Key engineering principles followed in V0.1:

- **Simplicity before infrastructure:** Zero database, authentication backend, CMS, or premature multi-game runtime engine.
- **Server Components by default:** Discovery pages and static views render on the server; `"use client"` is isolated to interactive components (`FyugoExplorer`, `IzuzuEntryCard`, `IzuzuBadge`, `FyugoTitleRow`, `OneS2dConsole`, `DecodingTrail`, `UltimateTicTacToeConsole`, `UltimateBoard`, `PandhidokuConsole`, `PandhidokuBoard`, `ThemeToggle`, `MobileNav`, `Button`).
- **One source of truth:** Catalogue data, GoLoc eligibility, and navigation href resolution live strictly in `src/types/fyugo.ts` and `src/data/fyugos.ts`, while shared Fyugo SEO generation lives in `src/lib/fyugo-metadata.ts`.
- **Clean separation of game logic and UI:** `1s2d` (`src/lib/fyugos/1s2d/`), `Ultimate Tic-Tac-Toe` (`src/lib/fyugos/ultimate-tic-tac-toe/`), and `Pandhidoku` (`src/lib/fyugos/pandhidoku/`) isolate pure game rules, puzzle generation, uniqueness verification, validation, and state transitions from React presentation components.

---

## 2. Route Structure (`src/app/`)

| Route                          | File                                           | Rendering                                 | Purpose                                                                     |
| ------------------------------ | ---------------------------------------------- | ----------------------------------------- | --------------------------------------------------------------------------- |
| `/`                            | `src/app/page.tsx`                             | Server Component (Static)                 | Homepage: `Welcome to FYUniverse`, description, 2 navigation CTAs           |
| `/fyugos`                      | `src/app/fyugos/page.tsx`                      | Server Component (Static)                 | Explore Fyugos catalogue with **GoLoc** filter and search                   |
| `/fyugos/1s2d`                 | `src/app/fyugos/1s2d/page.tsx`                 | Server Shell + Client Console             | Embedded playable **1s2d — Decode the Code** Fyugo                          |
| `/fyugos/ultimate-tic-tac-toe` | `src/app/fyugos/ultimate-tic-tac-toe/page.tsx` | Server Shell + Client Console             | Embedded playable **Ultimate Tic-Tac-Toe** Fyugo (`1 Fyudee` / `2 Fyudees`) |
| `/fyugos/pandhidoku`           | `src/app/fyugos/pandhidoku/page.tsx`           | Server Shell + Client Console             | Embedded playable **Pandhidoku** Fyugo (`Levels` / `Random`)                |
| `/fyugos/[slug]`               | `src/app/fyugos/[slug]/page.tsx`               | Server Component (`generateStaticParams`) | Fyugo detail view for showcase entries (or redirect for playable)           |
| `/games`                       | `src/app/games/page.tsx`                       | Server Component (Redirect)               | Redirects legacy `/games` requests to `/fyugos`                             |
| `/games/[slug]`                | `src/app/games/[slug]/page.tsx`                | Server Component (Redirect)               | Redirects legacy `/games/[slug]` requests to `/fyugos` equivalents          |
| `/about`                       | `src/app/about/page.tsx`                       | Server Component (Static)                 | Product overview, terminology glossary, and V0.1-to-Future roadmap          |
| `/robots.txt`                  | `src/app/robots.ts`                            | Metadata Route                            | Crawler instructions                                                        |
| `/sitemap.xml`                 | `src/app/sitemap.ts`                           | Metadata Route                            | Deduplicated sitemap listing `/`, `/fyugos`, `/about`, and Fyugos           |
| `404`                          | `src/app/not-found.tsx`                        | Server Component                          | Graceful fallback for invalid routes or unknown slugs                       |

---

## 3. Component & Module Architecture

```text
src/
├── components/
│   ├── brand/FyuniMark.tsx              # Geometric SVG emblem using YVS Indigo & Yellow tokens
│   ├── fyugos/                          # Reusable Fyugo title layout & embedded Fyugo UIs
│   │   ├── FyugoTitleRow.tsx            # Centered title/subtitle + far-right Info popover
│   │   ├── 1s2d/
│   │   │   ├── OneS2dConsole.tsx        # Controls, elapsed timer, Decode boxes, Success panel
│   │   │   └── DecodingTrail.tsx        # Animated newest-first unsuccessful attempts history
│   │   ├── ultimate-tic-tac-toe/
│   │   │   ├── MarkGlyph.tsx            # Geometric X and O SVG glyphs
│   │   │   ├── UltimateBoard.tsx        # Responsive 3×3 macro grid of nine 3×3 micro boards
│   │   │   └── UltimateTicTacToeConsole.tsx # Mode gate, turn status, AI cancellation, outcome UI
│   │   └── pandhidoku/
│   │       ├── PigMascot.tsx            # Consistent pink pig mascot SVG across moods
│   │       ├── PigTailMark.tsx          # Recognizable curled pig-tail SVG for markers & menu
│   │       ├── PandhidokuBoard.tsx      # Responsive N×N square board, 11-color palette & gestures
│   │       └── PandhidokuConsole.tsx    # Simplified rows, tail-mode dropdown & celebration screens
│   ├── games/                           # Catalogue presentation & discovery
│   │   ├── FyugoStatusBadge.tsx         # "Playable" / "Coming Soon" badge
│   │   ├── FyugoCard.tsx                # Card with Go Fyugo CTA routed via getFyugoHref()
│   │   └── FyugoExplorer.tsx            # GoLoc toggle + search filter bar & empty state
│   ├── guest/                           # izuzu browser-session guest components
│   │   ├── useIzuzuSession.ts           # Mount-safe React hook for session-only guest state
│   │   ├── IzuzuEntryCard.tsx           # "Go as izuzu" banner & instant entry CTA
│   │   └── IzuzuBadge.tsx               # Compact "👻 izuzu" session badge
│   ├── layout/                          # SiteHeader, MobileNav, ThemeToggle, SiteFooter
│   └── ui/                              # Base UI + CVA primitives (Button, Badge, Card, Separator)
├── data/
│   ├── fyugos.ts                        # Catalogue data & authoritative GoLoc/href helpers
│   └── platform.ts                      # Platform copy, terminology, and roadmap definitions
├── lib/
│   ├── fyugos/
│   │   ├── 1s2d/                        # Pure 1s2d engine (config, code gen, S/D scoring, reducer)
│   │   ├── ultimate-tic-tac-toe/        # Pure Ultimate Tic-Tac-Toe rules, state & alpha-beta AI
│   │   └── pandhidoku/                  # Pure Pandhidoku solution, organic regions, MRV solver, difficulty grader, generator & reducer
│   ├── fyugo-metadata.ts                # Shared per-Fyugo SEO/OG/Twitter/canonical builder
│   ├── guest-session.ts                 # Zod-validated sessionStorage izuzu session helper
│   ├── site.ts                          # Safe metadataBase & canonical URL origin resolution
│   └── utils.ts                         # Tailwind class merging helper
└── types/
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

## 5. Guest Session Approach (`src/lib/guest-session.ts`)

- **Session-Only Scope:** Uses `window.sessionStorage` under `fyuni.izuzu.session` (distinct from persistent saved accounts) with a strict Zod schema (`displayName: "izuzu"`, `persistenceScope: "session-only"`).
- **Generated Anonymous Identifier:** Uses `crypto.randomUUID()` (or `crypto.getRandomValues` fallback) to avoid hardcoded shared IDs while collecting zero personal data.
- **Hydration Safety:** `useIzuzuSession` reads/establishes session state inside `useEffect` after mount so SSR HTML stays deterministic.

---

## 6. 1s2d Gameplay Architecture (`src/lib/fyugos/1s2d/` & `src/components/fyugos/`)

### Reusable Fyugo Header (`FyugoTitleRow`)

Uses a symmetric 3-track CSS Grid (`2.25rem | 1fr | 2.25rem`) so the centered `<h1>` title and subtitle remain geometrically centered across the full row width regardless of the far-right `@base-ui/react/popover` Info trigger.

### 1s2d Layout & State (`OneS2dConsole` + `game-state.ts`)

- **Row 1:** Direct difficulty `<select>` (`Easy — 4 digits`, `Medium — 5 digits`, `Hard — 6 digits`, `God Mode — 7 letters`), **Reveal**, and **Restart**.
- **Row 2:** `Time: MM:SS` elapsed timer starting on the first valid attempt (idle on page load and invalid guesses) and stopping immediately on win or reveal.
- **Row 3:** Centered single-row `Decode` character boxes (`flex-nowrap`, responsive widths fitting up to 7 boxes on mobile) that auto-submit valid completed sequences, or the **Code Decoded!** success panel (**Go Again**, displaying decoded characters in green `bg-success` / `text-success-foreground`) / **Round Revealed** panel when ended.
- **Row 4:** `DecodingTrail` displaying valid **unsuccessful** attempts **newest first** with `.animate-attempt-enter` (disabled under `prefers-reduced-motion: reduce`), strictly excluding the winning guess from history.

---

## 7. Ultimate Tic-Tac-Toe Architecture (`src/lib/fyugos/ultimate-tic-tac-toe/` & `src/components/fyugos/ultimate-tic-tac-toe/`)

- **Pure Rules (`rules.ts`):** Maintains explicit 9×9 board state (`boards`), per-micro-board outcomes (`active`, `won` + `winningLine`, `draw`), `forcedBoardIndex`, `currentPlayer`, `winningMacroLine`, and `lastMove`. Enforces forced-board routing, free-choice fallback when destination boards are won or drawn (including self-completed destination boards), and match-completion locks.
- **Competent AI (`ai.ts`):** Iterative-deepening minimax with alpha-beta pruning, principal-variation & tactical move ordering, and a deterministic node budget (`chooseComputerMove`), prioritizing macro/micro wins, threat blocking, live macro-line potential, and safe destination routing.
- **UI & Cancellation (`UltimateTicTacToeConsole.tsx`, `UltimateBoard.tsx`):** Begins on a mode-selection gate (**1 Fyudee** vs **2 Fyudees** + **Go**), uses `matchEpochRef` + `expectedMoveCount` reducer verification to invalidate stale async AI turns on restart/mode change, and keeps all nine micro boards square and visible inside mobile and desktop viewports without horizontal scrolling.

---

## 8. Pandhidoku Architecture (`src/lib/fyugos/pandhidoku/` & `src/components/fyugos/pandhidoku/`)

- **Solution Generation (`solution.ts`):** Randomized backtracking produces an `N`-row permutation with adjacent column separation `|col(r) - col(r-1)| >= 2`, enforcing 1 pig per row/column and zero orthogonal or diagonal contact.
- **Organic Region Generation & Canonical Palette (`regions.ts` & `config.ts`):** Multi-source frontier expansion grows `N` non-overlapping, orthogonally connected regions around the solution seeds using mixed compact-anchor and winding target sizes and anti-strip penalties (`rowSpan >= 2 && colSpan >= 2` for regions of size `>= 3`). `assignCanonicalRegionOrder` deterministically orders regions `0..N-1` in top-left scan order so regions stably map in priority order to the standardized 11-color high-opacity palette (`Red`, `Blue`, `Green`, `Yellow`, `Pink`, `Orange`, `Grey`, `White`, `Purple`, `Light Blue`, `Black`, cycling modulo 11).
- **Uniqueness Verification (`solver.ts`):** Exact bitmask + MRV + constraint-propagation solver (`solvePuzzle(..., limit = 2)`) counts valid solutions and aborts immediately once two solutions are found. Zero-solution and multi-solution grids are rejected.
- **Difficulty Calibration (`difficulty.ts` & `generator.ts`):** `carveUniqueRegions` iteratively eliminates alternate witness solutions via connectivity-preserving boundary transfers with tabu tracking so `S` remains valid and converges quickly up to `11×11`. `analyzeDifficulty` simulates Tier 0 singles, Tier 1 pointing/adjacency-shadow eliminations, Tier 2 row/col/region subsets, and Tier 3 lookahead to calibrate Levels across `5×5`–`11×11`. Every puzzle stores an internal `seed` for reproducibility while hiding `solution` from public UI projections.
- **Gestures, Tail Modes, Timer & Zero Persistence (`gameplay.ts`, `PandhidokuConsole.tsx`, `PandhidokuBoard.tsx`):** Pointer/touch gesture state separates single tap (mark/toggle manual tail after the double-tap window), long press (place pig), and double tap (clear pig or manual tail) with keyboard fallbacks (`Enter`/`Space`, `t`/`m`, `Delete`/`Backspace`). Tail-mode dropdown switches cleanly among **Automatic** (derives invalid cells from placed pigs without marking `selectedCell` or leaking `solution`), **Manual**, and **I'm Pro** (clears/hides tail annotations). **Restart** clears placed pigs, manual tails, and resets the count-up `00:00` timer (kept count-up with no time limit per product clarification) while preserving the active puzzle and level/Random size; **Go Again** generates a fresh Random puzzle. State lives strictly in React memory with zero browser storage or backend calls.

## 9. Current Limitations

- **Client-Side Casual Scope:** Because V0.1 intentionally omits server persistence and authentication, `1s2d` and `Pandhidoku` puzzle/secret generation execute entirely client-side as casual puzzles rather than tamper-proof competitive leaderboards.
- **Ephemeral Progress:** `Pandhidoku` stores all gameplay, timer, and 49-level ascending progression strictly in React memory (refreshing discards everything and returns to mode selection). `izuzu` guest sessions (`sessionStorage`) clear when the browser tab/session ends.
- **Unplayable Showcase Entries:** The six original showcase Fyugos remain `coming-soon` until V1 shared runtime work begins.
