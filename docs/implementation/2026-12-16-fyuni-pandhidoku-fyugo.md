# Implementation Record: Pandhidoku — The Pig Logic Puzzle

**Date:** 2026-12-16
**Repository:** `YetVastSolutions/fyuni`
**YVS Guidelines Version:** `1.2.2`
**Implementation Status:** Implemented & Verified

---

## Part A — Original Implementation Prompt

The complete, verbatim original prompt supplied for this task is preserved below:

`````markdown
# FYUni — Develop Pandhidoku: The Pig Logic Puzzle

Build Pandhidoku as a new embedded, playable Fyugo inside the existing FYUni platform.

Pandhidoku is a pig-themed spatial logic puzzle inspired by Meowdoku and Pandoku.

The player places pigs on a grid while satisfying four constraints: rows, columns, irregular coloured regions, and no-touching adjacency.

This release must support TWO gameplay modes from the beginning, including for izuzu guest players:

1. Ascending Levels — structured progression from 5×5 to 11×11, with seven rounds per grid size.
2. Random Grid — player chooses a grid size from 7×7 to 11×11 and receives a newly generated puzzle each time.

Both modes must work without authentication.

**Important: There is no persistence in this release.** Refreshing the page, closing the tab, or leaving the Fyugo loses all current progress. Do not implement localStorage, sessionStorage, IndexedDB, cookies, backend persistence, or account-based progress. This is intentional. Authentication and persistent progression will be introduced in a future release.

Follow AGENTS.md, YVS Application Development Standards, existing FYUni architecture, design tokens, and repository conventions.

Inspect the existing implementation before making changes. Reuse established patterns where appropriate.

---

# PART 1 — PRODUCT IDENTITY

## 1. Fyugo identity

- Name: Pandhidoku
- Subtitle: The Pig Logic Puzzle
- Category: Logic / Puzzle
- Slug: `pandhidoku`
- Execution mode: `embedded`
- Status: `playable`

Register Pandhidoku in the existing FYUni catalogue.

It must automatically appear in GoLoc because it is embedded and playable.

## 2. Mascot and visual identity

Create a cute, recognizable pink pig mascot.

Visual characteristics:
- Round pink pig face.
- Expressive eyes.
- Small rounded snout.
- Small ears.
- Friendly expression.
- Clean, modern illustration style.

The pig mascot is the actual symbol placed in puzzle cells.

Do not use X/O or ordinary numbers as the main puzzle symbols.

Use the existing FYUni dark visual identity and YVS design tokens. Introduce soft pink as a Pandhidoku-specific accent without changing global brand colors.

Create or reuse a consistent mascot asset for:
- Catalogue thumbnail.
- Game introduction.
- Puzzle cells.
- Success screen.
- Relevant empty and feedback states.

Avoid visual clutter or an excessively childish appearance.

---

# PART 2 — CORE PUZZLE RULES

## 1. Board structure

Pandhidoku uses an N × N grid containing N irregularly shaped coloured regions.

Each puzzle must contain:
- N rows.
- N columns.
- N distinct regions.
- Exactly N pig placements in its solution.

The player must place exactly one pig in every row, every column, and every coloured region.

## 2. Placement constraints

A valid solution must satisfy all four rules:

**Row constraint**
- Every row contains exactly one pig.

**Column constraint**
- Every column contains exactly one pig.

**Region constraint**
- Every coloured region contains exactly one pig.

**No-touching constraint**
- No two pigs may touch horizontally, vertically, or diagonally.

A puzzle is complete only when all constraints are satisfied.

## 3. Regions

Generate irregular, orthogonally connected regions.

Each region must:
- Contain at least one cell.
- Be connected.
- Contain exactly one pig in the solution.
- Have no overlap with another region.
- Together cover the entire grid.

Avoid simple horizontal or vertical strips.

Use harmonious region colours with sufficient contrast.

---

# PART 3 — GAME ENTRY AND MODE SELECTION

Follow the standard Fyugo title-row convention:

- Title horizontally centered.
- Subtitle centered below the title.
- Info button at the extreme right.
- Info opens a dropdown/popover containing the rules.

Title: Pandhidoku

Subtitle: The Pig Logic Puzzle

Below the title row, display a short introduction:

"Place your little pig in every row, column, and coloured region. Keep the pigs apart and solve the puzzle!"

Then display two clearly differentiated gameplay options.

## Option A — Ascending Levels

Description:

"Start small and work your way up. Complete seven rounds at each grid size, from 5×5 to 11×11."

This mode contains 49 levels in total.

Grid progression:

| Level range | Grid size | Rounds |
|---|---|---|
| 1–7 | 5×5 | 7 |
| 8–14 | 6×6 | 7 |
| 15–21 | 7×7 | 7 |
| 22–28 | 8×8 | 7 |
| 29–35 | 9×9 | 7 |
| 36–42 | 10×10 | 7 |
| 43–49 | 11×11 | 7 |

Rules:
- Level 1 begins at 5×5.
- Each level generates a new puzzle.
- The player must solve the current puzzle to advance.
- After completing seven rounds, advance to the next grid size.
- The final level is Level 49 at 11×11.
- Show the current level number, grid size, and round number.
- Display progression clearly, such as `Level 12 / 49` and `Round 5 / 7`.
- Do not allow skipping locked levels during an active progression.
- Completing a level unlocks the next level immediately.

Difficulty should progressively increase across the seven rounds of each grid size through increasingly challenging region layouts and deduction complexity.

Grid size increases after every seven completed rounds.

Do not change the fundamental puzzle rules between levels.

## Option B — Random Grid

Description:

"Choose your favourite grid size and solve a fresh randomly generated puzzle whenever you play."

Offer exactly these choices:

- 7×7
- 8×8
- 9×9
- 10×10
- 11×11

Default selection: 7×7.

After selecting a size, the player presses Go to generate a new random puzzle.

Every Go Again generates another random puzzle using the same selected size.

The random mode is independent of ascending progression.

## Mode selection interaction

The player must choose one of the two modes before starting.

- Selecting Ascending Levels shows the level-mode introduction and Start button.
- Selecting Random Grid shows the grid-size selector and Go button.
- Do not generate a puzzle before the player starts.
- Keep the Info dropdown accessible.

---

# PART 4 — ASCENDING LEVEL MODE

## 1. Progression rules

Ascending Levels must contain exactly 49 rounds:

- Seven 5×5 rounds.
- Seven 6×6 rounds.
- Seven 7×7 rounds.
- Seven 8×8 rounds.
- Seven 9×9 rounds.
- Seven 10×10 rounds.
- Seven 11×11 rounds.

The progression sequence must be deterministic.

Example:

- Level 1: 5×5, Round 1.
- Level 2: 5×5, Round 2.
- Level 7: 5×5, Round 7.
- Level 8: 6×6, Round 1.
- Level 14: 6×6, Round 7.
- Level 15: 7×7, Round 1.
- Level 49: 11×11, Round 7.

Each level must have its own generated puzzle.

## 2. Increasing difficulty

Within each grid size, progressively increase puzzle complexity across its seven rounds.

Difficulty can be controlled through:
- Irregularity of region shapes.
- Distribution of region cells.
- Number of forced placements.
- Complexity of deduction chains.
- Number of plausible candidate positions before applying constraints.

Do not make a puzzle harder by violating the rules or introducing ambiguous solutions.

Every level must have exactly one valid solution.

## 3. Level completion

When a player correctly solves a puzzle:

Display:
- Level completed.
- Grid size.
- Round completed.
- Time taken.
- Pig-themed success animation or illustration.
- Next Level button.

The next level generates its own puzzle.

At Level 49, display a final completion state:

"Pandhidoku Master!"

Show that all 49 levels have been completed.

Provide an option to start a fresh ascending run.

## 4. No persistence

Ascending progress exists only in application memory during the current page session.

Do not save:
- Current level.
- Completed levels.
- Solving times.
- Puzzle state.
- Progression state.
- Selected mode.

If the player refreshes the page or leaves and returns:
- Discard all previous progress.
- Return to the initial mode-selection screen.
- A new ascending run begins at Level 1 when selected again.

Do not implement localStorage, sessionStorage, IndexedDB, cookies, or backend persistence.

Do not attempt to restore progress after refresh.

This is an intentional product decision for the current release.

---

# PART 5 — RANDOM GRID MODE

## 1. Grid selection

Allow the player to select:

- 7×7
- 8×8
- 9×9
- 10×10
- 11×11

## 2. Go behavior

When the player presses Go:

- Generate a fresh random puzzle.
- Use the selected board size.
- Generate a new valid solution.
- Generate a new region layout.
- Verify that the puzzle has exactly one solution.
- Reset the board.
- Reset the timer.
- Start the puzzle.

## 3. Go Again behavior

After solving a puzzle, display Go Again.

When clicked:
- Generate an entirely new random puzzle.
- Retain the selected grid size.
- Reset all placements.
- Reset the timer.
- Start a new round.

Do not return to the mode-selection screen.

## 4. Independence

Random Grid mode must not affect Ascending Levels.

It must not increment, unlock, or alter ascending level progression.

Each mode maintains its own in-memory state while active.

---

# PART 6 — TIMER

Display:

`Time: 00:00`

Requirements:
- Do not start the timer when a puzzle is generated.
- Start timing on the first valid pig placement.
- Continue timing while the player solves the puzzle.
- Invalid placements must not start or reset the timer.
- Stop timing on successful completion.
- Display the final solving time.
- Reset the timer for every new puzzle.
- Use seconds precision.
- No countdown or time limit.

Use a reliable timer implementation with appropriate cleanup.

The timer is in-memory only.

---

# PART 7 — GAMEPLAY INTERFACE

## 1. Gameplay header

Display:
- Current mode.
- Grid size.
- Level and round information when in Ascending Levels.
- Timer.
- Restart control.

For Random Grid, show the selected grid size.

For Ascending Levels, show:
- Level X / 49.
- Grid size.
- Round X / 7.

Restarting must generate a new puzzle for the current mode and level or grid size, as appropriate. Confirm before discarding active progress.

In Ascending Levels, restarting the current level must not advance progression.

## 2. Puzzle board

Display the N × N grid.

Each cell must:
- Belong to exactly one coloured region.
- Be selectable.
- Show whether a pig has been placed.
- Have appropriate hover, focus, and selected states.

The player places a pig by selecting an empty cell.

The player can remove their own placement by selecting it again or using an appropriate remove action.

Do not allow duplicate placements in a cell.

## 3. Validation

Validate:
- Row constraint.
- Column constraint.
- Region constraint.
- Horizontal adjacency.
- Vertical adjacency.
- Diagonal adjacency.

Reject invalid placements.

Use concise feedback:
- "This row already has a pig."
- "This column already has a pig."
- "This region already has a pig."
- "Pigs cannot touch, even diagonally."

Avoid redundant error messages.

## 4. Player guidance

When a cell is selected:
- Highlight its row.
- Highlight its column.
- Highlight its region.
- Indicate adjacent cells where pigs cannot be placed.

Do not automatically reveal the solution.

## 5. Completion

A puzzle is solved when all N pigs satisfy every rule.

Display:
- Puzzle Solved!
- Completed pig arrangement.
- Grid size.
- Level and round, if applicable.
- Time taken.
- Next Level in Ascending Levels, or Go Again in Random Grid.

Do not automatically generate the next puzzle.

---

# PART 8 — PUZZLE GENERATION ENGINE

Implement a dedicated, independently testable generation engine.

Separate:
1. Solution generation.
2. Region generation.
3. Puzzle validation.
4. Uniqueness verification.
5. Difficulty generation.
6. Puzzle selection for the two modes.
7. Gameplay state.

## 1. Solution generation

Generate a valid N-pig arrangement.

A useful representation is a permutation:

For each row, select exactly one column.

Ensure:
- No repeated columns.
- Adjacent row placements differ by more than one column.
- All horizontal, vertical, and diagonal adjacency restrictions are satisfied.

Use backtracking or another suitable algorithm.

## 2. Region generation

Generate exactly N irregular, connected regions covering the entire board.

Each region must:
- Be orthogonally connected.
- Contain exactly one pig from the solution.
- Have no overlap.
- Cover all cells when combined.

The region generator must be capable of generating varied shapes for all supported grid sizes, including 5×5 and 11×11.

## 3. Uniqueness verification

Implement a solution-counting solver.

Stop counting once two valid solutions have been found.

- Zero solutions: reject.
- Exactly one solution: accept.
- Two or more solutions: reject and regenerate.

Do not present an ambiguous puzzle to the player.

## 4. Difficulty validation

For Ascending Levels, verify that generated puzzles meet their intended difficulty tier.

Use region layouts and logical deduction complexity rather than changing the puzzle rules.

If a generated puzzle fails its difficulty or uniqueness requirements, regenerate it.

## 5. Performance

Generation must not freeze the interface.

Requirements:
- Efficient backtracking and pruning.
- Practical retry limits.
- No unbounded generation loops.
- Clear failure handling.
- No silent presentation of invalid puzzles.
- Use a Web Worker if necessary and justified.

Keep puzzle generation independent of authentication and persistence.

## 6. Reproducibility

Store a generation seed or identifier internally for debugging and reproducing problematic puzzles.

Do not expose the hidden solution to the player before completion.

---

# PART 9 — NO PERSISTENCE IN THIS RELEASE

This requirement is mandatory.

Pandhidoku currently supports izuzu guest players only.

Do not implement:
- Yet Vast Auth.
- Login or registration.
- Player accounts.
- Database storage.
- LocalStorage.
- SessionStorage.
- IndexedDB.
- Cookies for progress.
- Cloud save.
- Automatic recovery.
- Persistent level progression.
- Persistent solving times.
- Persistent puzzle history.

All gameplay and progression state must exist only in application memory.

Refreshing the browser or leaving the page discards everything.

After a refresh, return to the initial mode-selection screen.

Do not introduce a partial persistence implementation as a temporary solution.

## Future architecture boundary

In a later release, authenticated Fyudees will be able to save their level progression and solving history.

The puzzle engine must remain reusable.

Keep puzzle generation separate from the selection strategy:

- Ascending level selection.
- Random grid selection.

However, do not build an unused persistence abstraction, account service, or speculative database layer now.

---

# PART 10 — RESPONSIVE DESIGN

Support desktop and mobile.

Requirements:
- Complete grid fits within the available viewport width.
- No horizontal page scrolling.
- Square cells.
- Responsive cell sizing.
- Recognizable pig mascot at every board size.
- Clear region boundaries.
- Usable touch targets.
- Appropriate typography and spacing.

For 11×11 boards, prioritize the board's visibility and usability.

Avoid unnecessary side panels.

Respect reduced-motion preferences.

---

# PART 11 — CATALOGUE AND ROUTING

Register Pandhidoku in the existing FYUni catalogue.

Metadata:
- Title: Pandhidoku.
- Subtitle: The Pig Logic Puzzle.
- Category: Logic / Puzzle.
- Slug: pandhidoku.
- Execution mode: embedded.
- Status: playable.

Ensure:
- It appears at `/fyugos`.
- It appears in GoLoc.
- Go Fyugo opens its playable route.
- It uses the shared centered-title/right-aligned-Info convention.
- It has appropriate individual SEO metadata.

---

# PART 12 — TESTING

## Solution generation

Test:
- 5×5 through 11×11.
- Exactly N placements.
- One placement per row.
- One placement per column.
- No horizontal adjacency.
- No vertical adjacency.
- No diagonal adjacency.

## Region generation

Test:
- Exactly N regions.
- Complete cell coverage.
- No overlap.
- Connected regions.
- Exactly one solution placement per region.

## Uniqueness

Test:
- Zero-solution puzzles rejected.
- Multiple-solution puzzles rejected.
- Unique puzzles accepted.
- Solution counting terminates efficiently.

## Ascending Levels

Test:
- Exactly 49 levels.
- Levels 1–7 use 5×5.
- Levels 8–14 use 6×6.
- Levels 15–21 use 7×7.
- Levels 22–28 use 8×8.
- Levels 29–35 use 9×9.
- Levels 36–42 use 10×10.
- Levels 43–49 use 11×11.
- Seven rounds per grid size.
- Successful completion advances one level.
- Restart does not advance the level.
- Level 49 produces the final completion state.
- Every level has a unique solution.

## Random Grid

Test:
- All five grid sizes.
- Go generates a fresh puzzle.
- Go Again generates another puzzle.
- Selected grid size is retained.
- Random mode does not modify ascending progression.

## Timer and gameplay

Test:
- Timer starts on first valid placement.
- Timer does not start on invalid placement.
- Timer stops on success.
- Timer resets on restart and Go Again.
- Invalid placements are rejected.
- Valid placements are accepted.
- Placement removal works.
- Completion detection is correct.

## No persistence

Verify explicitly:
- No browser storage is used for game progress.
- Refresh returns to mode selection.
- Refresh loses the current puzzle.
- Refresh loses the current ascending level.
- No saved progress is restored.
- No authentication is required.

## Platform integration

Test:
- Catalogue registration.
- GoLoc eligibility.
- Correct route.
- Standard title row.
- Info dropdown.
- Mobile and desktop layouts.
- SEO metadata.

---

# PART 13 — DOCUMENTATION AND DELIVERY

Update:
- FYUNI_PRODUCT_OVERVIEW.md.
- FYUNI_ROADMAP.md.
- FYUNI_ARCHITECTURE.md if necessary.
- Catalogue documentation.
- Dated implementation record.

Document:
- Puzzle rules.
- Both gameplay modes.
- 49-level progression.
- Random grid behavior.
- Solution generation.
- Region generation.
- Uniqueness verification.
- Timer behavior.
- Explicit absence of persistence.

Do not change central YVS standards.

Run:
- Unit tests.
- Integration tests where applicable.
- Typecheck.
- Lint.
- Formatting checks.
- Production build.

Resolve regressions before reporting completion.

---

# FINAL ACCEPTANCE CRITERIA

1. Pandhidoku is an embedded playable Fyugo.
2. Cute pink pig mascot is consistently used.
3. Both gameplay modes are available to izuzu players.
4. Ascending Levels contains exactly 49 rounds.
5. Ascending starts at 5×5.
6. Each grid size has seven rounds.
7. Progression ends at 11×11.
8. Difficulty increases progressively within each grid size.
9. Random Grid supports 7×7 through 11×11.
10. Every Go and Go Again in Random Grid generates a fresh puzzle.
11. Every generated puzzle has exactly one valid solution.
12. Regions are irregular, connected, non-overlapping, and cover the board.
13. Every solution satisfies row, column, region, and no-touching constraints.
14. Timer starts on first valid placement and stops on completion.
15. Ascending progression advances only after successful completion.
16. Restart does not advance the level.
17. Refresh discards all progress and returns to mode selection.
18. No browser storage, backend persistence, or authentication is implemented.
19. Future authenticated progression can reuse the puzzle engine without requiring a rewrite.
20. Pandhidoku appears automatically in GoLoc.
21. Desktop and mobile layouts work correctly.
22. Existing FYUni functionality remains intact.
23. Tests, typecheck, lint, and production build pass.

**Final product direction:** Pandhidoku offers two complete gameplay experiences from day one. Ascending Levels gives izuzu players a structured 49-level challenge, while Random Grid offers repeatable puzzles with player-selected board sizes. Both operate entirely in memory. Authentication and persistent Fyudee progression belong to a later release, not this implementation.
`````

### Scope & Acceptance Summary
1. Build and register **Pandhidoku — The Pig Logic Puzzle** (`pandhidoku`, `Puzzle`, `embedded`, `playable`, `FYU-09`) in the FYUni catalogue so it appears on `/fyugos`, GoLoc, sitemap, and `/fyugos/pandhidoku`.
2. Create a consistent pink pig mascot (`PigMascot` SVG + matching 16:9 dark-obsidian cover image) and scoped soft-pink accent without altering global YVS tokens.
3. Implement an independently testable spatial puzzle engine (`src/lib/fyugos/pandhidoku/`) covering `5×5`–`11×11` solution generation, organic non-strip region generation, exact MRV uniqueness verification (stopping at 2 solutions), logical deduction difficulty grading, 49-level Ascending progression, and `7×7`–`11×11` Random Grid selection.
4. Implement responsive UI (`PandhidokuConsole`, `PandhidokuBoard`), standardized `FyugoTitleRow` with Info popover, mode selection without pre-generating puzzles, interactive cell selection guidance, concise validation feedback, in-memory `Time: 00:00` timer starting on first valid placement, restart confirmation, and zero browser or backend persistence.

---

## Part B — Initial Repository Findings

Inspecting the repository at commit `38e7617` (`main`) showed:
- **Catalogue & GoLoc Model (`src/types/fyugo.ts`, `src/data/fyugos.ts`):** Eight entries (`1s2d` and `Ultimate Tic-Tac-Toe` as `playable` + `embedded`, plus six `coming-soon` showcase entries). `FYUGO_CATEGORIES` strictly defines `["Puzzle", "Memory", "Wordplay", "Strategy", "Adventure", "Logic"]`, with existing tests asserting 6 categories (`tests/fyugos.test.ts`). `isGoLocEligible` derives GoLoc visibility solely from `status === "playable" && executionMode === "embedded"`.
- **Playable Fyugo UI Pattern (`FyugoTitleRow`, `OneS2dConsole`, `UltimateTicTacToeConsole`):** Shared centered title/subtitle row with far-right `@base-ui/react/popover` **Info** button (`FyugoTitleRow.tsx`), isolated `"use client"` console components, `alertdialog` confirmation before discarding active progress, and strict exclusion of `Exit Fyugo` links or `izuzu` badges inside gameplay consoles (`tests/1s2d-ui.test.tsx`, `tests/ultimate-tic-tac-toe-ui.test.tsx`).
- **SEO & Discovery:** `src/lib/fyugo-metadata.ts` (`buildFyugoMetadata`), `src/app/sitemap.ts`, `src/app/fyugos/[slug]/page.tsx`, and `src/app/games/[slug]/page.tsx` automatically pick up newly registered embedded playable Fyugos from `src/data/fyugos.ts`.
- **Guest & Storage Boundaries:** `src/lib/guest-session.ts` manages session-only `izuzu` badge state in `sessionStorage` when invoked by `IzuzuEntryCard` or `SiteHeader`. Pandhidoku intentionally omits any storage writes (`localStorage`, `sessionStorage`, `indexedDB`, cookies) and keeps all state strictly in React memory.

---

## Part C — Implementation Report

### 1. Files Created, Modified, and Removed

#### Created
- `public/images/fyugos/pandhidoku.jpg` — 16:9 dark-obsidian isometric spatial puzzle cover artwork (`475,066` bytes) featuring glowing irregular regions and pink pig mascot tokens, matching existing FYUni cover art.
- `src/lib/fyugos/pandhidoku/types.ts` — Typed contracts for grid sizes (`5`–`11`), random sizes (`7`–`11`), level specs, difficulty analysis, puzzle snapshots, placement validation, and in-memory session state.
- `src/lib/fyugos/pandhidoku/config.ts` — Deterministic 49-level `ASCENDING_LEVELS` table (`5×5` through `11×11`, 7 rounds each), `PANDHIDOKU_RANDOM_SIZES` (`7`–`11`, default `7`), 11 harmonious dark/light `PANDHIDOKU_REGION_COLORS`, and `formatElapsedTime`.
- `src/lib/fyugos/pandhidoku/rng.ts` — Seeded deterministic Mulberry32 PRNG (`createSeededRng`) with FNV-1a string hashing and Web Crypto seed generator (`createPuzzleSeed`).
- `src/lib/fyugos/pandhidoku/solution.ts` — Randomized backtracking solution generator (`generateSolution`) enforcing 1 pig per row/column and `|col(r) - col(r-1)| >= 2`, plus `isValidSolution` and `solutionsEqual`.
- `src/lib/fyugos/pandhidoku/regions.ts` — Multi-source organic connected region grower (`generateOrganicRegions`) with compact-anchor sizing, anti-strip weighting (`hasLinearStripRegion`), orthogonal BFS connectivity verification (`isRegionConnected`, `validateRegions`), and neighbor-contrast palette mapping (`remapRegionsForColorContrast`).
- `src/lib/fyugos/pandhidoku/solver.ts` — Bitmask + MRV + constraint-propagation exact solver (`solvePuzzle`) terminating immediately upon finding 2 solutions, plus `verifyUniquePuzzle`.
- `src/lib/fyugos/pandhidoku/difficulty.ts` — Human-logic deduction simulator (`analyzeDifficulty`) modeling Tier 0 singles, Tier 1 pointing/claiming and adjacency-shadow eliminations, Tier 2 row/col/region subsets, and Tier 3 lookahead to score puzzle complexity.
- `src/lib/fyugos/pandhidoku/generator.ts` — Guided uniqueness carving (`carveUniqueRegions`) eliminating alternate witness solutions while keeping regions connected and strip-free, plus `generateAscendingPuzzle` (49-level calibrated selection) and `generateRandomGridPuzzle`.
- `src/lib/fyugos/pandhidoku/gameplay.ts` — Pure placement validation (`validatePigPlacement` with exact single concise errors), `isPuzzleSolved`, `isCellBlockedByAdjacentPig`, `getPublicPuzzleSnapshot` (strips hidden solution), and strictly in-memory `pandhidokuReducer`.
- `src/components/fyugos/pandhidoku/PigMascot.tsx` — Consistent SVG pink pig mascot with `default`, `celebrate`, and `peek` expressions.
- `src/components/fyugos/pandhidoku/PandhidokuBoard.tsx` — Responsive square-cell `N × N` grid with `2px` inter-region boundaries, `1px` intra-region dividers, selection/row/column/region/adjacent-blocked guidance highlights, keyboard arrow + Delete/Backspace support, and `PigMascot` cell rendering.
- `src/components/fyugos/pandhidoku/PandhidokuConsole.tsx` — `FyugoTitleRow` with Info popover, mode selection screen (`Ascending Levels` + `Start`, `Random Grid` `7×7`–`11×11` + `Go`) without pre-generating puzzles, gameplay header, `Time: 00:00` timer starting on first valid placement, `alertdialog` confirmation on restart/mode/size change, concise error feedback, `Puzzle Solved!` (`Next Level` / `Go Again`), and `Pandhidoku Master!` (`Start Fresh Run`) Level 49 completion panel.
- `src/app/fyugos/pandhidoku/page.tsx` — Embedded playable route at `/fyugos/pandhidoku` exporting `buildFyugoMetadata`.
- `tests/pandhidoku-engine.test.ts` — Unit tests for `5×5`–`11×11` solution generation, region validity/connectivity, uniqueness rejection/acceptance, 49-level deterministic progression & calibration, Random Grid generation, constraint feedback, locked-level enforcement, and mode independence.
- `tests/pandhidoku-ui.test.tsx` — Component and integration tests for `FyugoTitleRow`, Info popover, mode selection gating, guidance highlights, placement/removal, timer lifecycle, Restart confirmation, `Next Level`, `Go Again`, `Pandhidoku Master!`, zero browser storage usage, and refresh-to-mode-selection reset.
- `docs/implementation/2026-12-16-fyuni-pandhidoku-fyugo.md` — This implementation record.

#### Modified
- `src/data/fyugos.ts` — Registered `Pandhidoku` (`FYU-09`, `slug: "pandhidoku"`, `category: "Puzzle"`, `executionMode: "embedded"`, `status: "playable"`, `playableRoute: "/fyugos/pandhidoku"`, `featured: true`, `seoDescription`).
- `src/data/platform.ts` — Updated GoLoc summary, footer status note, `GoLoc` terminology description, and `V0 / V0.1` roadmap summary/items to include Pandhidoku.
- `src/components/layout/SiteFooter.tsx` — Added `Pandhidoku` link (`/fyugos/pandhidoku`) and updated GoLoc count (`GoLoc Active · 3 Playable Fyugos`).
- `src/app/about/page.tsx` — Added `Go Fyugo: Pandhidoku` action link.
- `src/app/globals.css` — Added `.animate-pig-pop` (respecting existing `prefers-reduced-motion: reduce`) and scoped `.pandhidoku-accent` soft-pink CSS variables without changing any global YVS tokens.
- `tests/fyugos.test.ts`, `tests/seo.test.ts`, `tests/games-page.test.tsx`, `tests/game-detail.test.tsx` — Updated assertions from 8 to 9 catalogue entries and 2 to 3 GoLoc entries, including `pandhidoku` routing, GoLoc, sitemap, and metadata checks.
- `README.md`, `docs/FYUNI_PRODUCT_OVERVIEW.md`, `docs/FYUNI_ROADMAP.md`, `docs/FYUNI_ARCHITECTURE.md` — Documented Pandhidoku rules, modes, 49-level progression, generation pipeline, timer rules, and zero-persistence boundary.

#### Removed
- None.

### 2. Key Architectural, Algorithmic, and Security Decisions
- **Guided Uniqueness Carving with Tabu & Compact Anchors:** On `11×11`, naive random Voronoi regions yield thousands of valid solutions and stall single-cell refinement. Combining mixed compact-anchor region targets (`2–4` cells for ~35–45% of regions, larger winding shapes for the rest), witness frequency scoring across alternate solutions, and bitmask tabu tracking (`leftRegionMasks`) converges reliably across all sizes `5×5`–`11×11` (generating all 49 calibrated Ascending levels in ~1.5–6 seconds total in Vitest, or ~20–60 ms per individual level in gameplay).
- **React 19 Effect-Free Timer & Selection Derivation:** `PandhidokuConsole` associates `timerState` and `selection` with `activePuzzle.puzzle.id`, ensuring stale elapsed seconds or cell selection never carry across puzzle transitions and avoiding `setState` calls inside `useEffect` (`react-hooks/set-state-in-effect`).
- **Strict Zero-Persistence Boundary:** Pandhidoku reads/writes zero keys in `localStorage`, `sessionStorage`, `IndexedDB`, or cookies, and makes zero backend requests. `getPublicPuzzleSnapshot` excludes `solution` from public projections, and future V2 `Fyudee` persistence can consume `src/lib/fyugos/pandhidoku/` directly without modifying the engine.

---

## Part D — Verification

All checks below ran after all code, test, and documentation edits (prior to committing this final implementation record):

1. **TypeScript Typecheck (`npm.cmd run typecheck`):** **PASS** — `tsc --noEmit` exited with code 0.
2. **ESLint (`npm.cmd run lint`):** **PASS** — `eslint .` exited with code 0 (0 errors, 0 warnings).
3. **Formatting Check (`npm.cmd run format:check`):** **PASS** — `All matched files use Prettier code style!`
4. **Vitest Suite (`npm.cmd test`):** **PASS** — **13 test files passed (13)**, **63 tests passed (63)** in `15.66s`:
   - `tests/guest-session.test.ts` (3 tests, 34ms)
   - `tests/fyugos.test.ts` (5 tests, 91ms)
   - `tests/1s2d-engine.test.ts` (8 tests, 213ms)
   - `tests/ultimate-tic-tac-toe-engine.test.ts` (11 tests, 584ms)
   - `tests/homepage.test.tsx` (1 test, 514ms)
   - `tests/game-detail.test.tsx` (4 tests, 1070ms)
   - `tests/games-page.test.tsx` (3 tests, 1338ms)
   - `tests/seo.test.ts` (3 tests, 53ms)
   - `tests/navigation.test.tsx` (4 tests, 1161ms)
   - `tests/1s2d-ui.test.tsx` (4 tests, 2583ms)
   - `tests/ultimate-tic-tac-toe-ui.test.tsx` (5 tests, 4541ms)
   - `tests/pandhidoku-engine.test.ts` (7 tests, 8102ms)
   - `tests/pandhidoku-ui.test.tsx` (5 tests, 6096ms)
5. **Production Build (`npm.cmd run build`):** **PASS** — `next build` (Turbopack) compiled in `3.4s` and prerendered 18/18 static pages including `/fyugos/pandhidoku`.
6. **Live Browser Rendering Scope:** Automated verification ran via Vitest/`jsdom` and Next.js production build; interactive live Chrome viewport rendering was not separately launched in this session.

---

## Part E — Remaining Work

- **Future Release (V2 Fyudee Persistence):** Connect `Pandhidoku` ascending level progression and solving times to Yet Vast Auth and server persistence only when V2 Fyudee account features begin; current release intentionally keeps all progress strictly ephemeral in memory.
- **Recommended Manual Visual Check:** Open `/fyugos`, `/fyugos/pandhidoku` (especially `5×5` and `11×11` on mobile `375px` and desktop), and confirm `Pandhidoku` card thumbnail, pink pig mascot crispness, region border contrast in dark/light themes, and reduced-motion behavior visually in a browser.
