# FYUni — Product Overview

## 1. Product Identity

**FYUni** is the digital **Fyugo** platform within the broader **FYUniverse** gaming ecosystem by **Yet Vast Solutions (YVS)**. It provides one cohesive online destination where visitors discover curated **Fyugos** and launch embedded playable experiences directly in the browser without jumping across disconnected standalone apps.

## 2. Canonical Product Terminology

| Term           | Meaning                                                  | Current Presence                                                                           |
| -------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| **FYUniverse** | Broader gaming ecosystem                                 | Introduced on homepage and About overview                                                  |
| **FYUni**      | Digital Fyugo platform                                   | Implemented (public web platform + embedded GoLoc)                                         |
| **Fyugo**      | Individual interactive experience                        | Implemented (`1s2d`, `Ultimate Tic-Tac-Toe`, & `Pandhidoku` playable + 6 showcase entries) |
| **izuzu**      | Guest player identity                                    | Implemented (first-class zero-login guest access)                                          |
| **GoLoc**      | Discovery collection/filter for embedded playable Fyugos | Implemented (derived from playable + embedded rules)                                       |
| **Go Fyugo**   | Primary card/detail CTA to enter an experience           | Implemented across cards and detail views                                                  |
| **Fyudee**     | Authenticated player identity / local player role        | Optional Yet Vast Auth sign-in (`yvUserId`) in V1 + `1 Fyudee` / `2 Fyudees` match modes   |
| **Fyudev**     | Independent Fyugo creator                                | Documented as future ecosystem role                                                        |
| **Fyuno Dev**  | Future standalone downloadable creator application       | Documented as future capability (distinct from FYUni)                                      |
| **Fyuniloc**   | Existing local development/runtime prototype             | Referenced in documentation only; kept separate                                            |

## 3. V0.1 & V1 Experience

In **V0.1 & V1**, FYUni delivers a focused public platform, three embedded playable Fyugos, and optional **Yet Vast Auth** authentication for **Fyudees** while preserving zero-barrier **izuzu** guest play:

- **Homepage (`/`):** Displays **Welcome to FYUniverse**, a concise description of FYUniverse and FYUni, and primary actions for **Explore Fyugos** (`/fyugos`) and **About FYUni** (`/about`), paired with explicit SEO metadata (`FYUniverse | Explore Interactive Fyugos on FYUni`, canonical URL, Open Graph, Twitter/X, and indexing directives).
- **Explore Fyugos (`/fyugos`):** Full catalogue browser with **GoLoc** toggle (filtering strictly to embedded, playable Fyugos) and live search, paired with **Go as izuzu** guest access and optional **Sign in** controls in the shared header.
- **Playable Embedded Fyugo Chrome & Navigation:** Every embedded Fyugo shares `FyugoTitleRow` (**Info** popover on the left, centered YVS yellow `#FFFF11` title with a restrained YVS Indigo-Violet `#4B0084` border and neutral subtitle, and **Stats** toggle on the right), in-console `game` / `stats` / `history` views that preserve active round state, and a shared platform exit confirmation (`FyugoExitGuard`: **Leave this Fyugo?** / **Stay** / **Exit Fyugo**) when navigating away mid-session.
- **Playable Embedded Fyugo (`/fyugos/1s2d`):** **1s2d — Decode the Code**, featuring `FyugoTitleRow`, difficulty selector + **Reveal** / **Restart** controls, elapsed timer (`Time: 00:00`), direct single-row character input boxes, newest-first unsuccessful attempts history, a **Code Decoded!** success panel with **Go Again**, and bespoke futuristic four-digit slot-machine catalogue artwork.
- **Playable Embedded Fyugo (`/fyugos/ultimate-tic-tac-toe`):** **Ultimate Tic-Tac-Toe — The Ultimate Strategy Challenge**, featuring `FyugoTitleRow`, **1 Fyudee** (human `X` vs AI `O`) and **2 Fyudees** (guarded by the **Meet the Fyudees** name-entry dialog before match start), **Fyudee X** / **Fyudee O** identity cards, a dedicated turn indicator directly beneath the cards and above instructions, forced-board highlighting, confirmation on active restart/mode change, and **Match Won!** / **Match Draw!** panels.
- **Playable Embedded Fyugo (`/fyugos/pandhidoku`):** **Pandhidoku — The Pig Logic Puzzle**, featuring `FyugoTitleRow`, a high-contrast pink pig mascot (`PigMascot`) and curled pig-tail icon (`PigTailMark`) with ~25% thicker dark outlines, **Levels** (49 deterministic levels from `5×5` to `11×11`) and **Random** (`7×7` to `11×11`), two compact gameplay header rows (`Modes` / static mode text & `Level X / 49` / right-aligned Tail dropdown defaulting to **Manual** icon-only, with `Auto` and `Pro` compact labels; plus `Restart` + confirmed `Reveal` / centered pig count `k/N` / right-aligned `00:00` timer), Info-popup **Region Opacity** selector (`2x`–`10x`, default `5x`) at the top of How to Play, gesture cell controls, 11-color regions, and strictly in-memory ephemeral gameplay.
- **Fyugo Detail (`/fyugos/[slug]`):** Overview presentation showing artwork, unique per-Fyugo SEO metadata, availability, and an honest **Coming Soon** state for showcase entries.
- **Legacy Redirects (`/games`, `/games/[slug]`):** Redirect existing URLs seamlessly to their `/fyugos` equivalents.
- **About (`/about`):** Platform overview, FYUniverse context, terminology glossary, and V0.1-to-Future roadmap.

### Current Catalogue

| Code     | Fyugo                                                      | Type      | Execution Mode | Status       |
| -------- | ---------------------------------------------------------- | --------- | -------------- | ------------ |
| `FYU-07` | **1s2d — Decode the Code**                                 | Logic     | Embedded       | **Playable** |
| `FYU-08` | **Ultimate Tic-Tac-Toe — The Ultimate Strategy Challenge** | Strategy  | Embedded       | **Playable** |
| `FYU-09` | **Pandhidoku — The Pig Logic Puzzle**                      | Puzzle    | Embedded       | **Playable** |
| `FYU-01` | Number Nexus                                               | Puzzle    | Showcase       | Coming Soon  |
| `FYU-02` | Memory Matrix                                              | Memory    | Showcase       | Coming Soon  |
| `FYU-03` | Word Forge                                                 | Wordplay  | Showcase       | Coming Soon  |
| `FYU-04` | Quantum Match                                              | Strategy  | Showcase       | Coming Soon  |
| `FYU-05` | Pixel Quest                                                | Adventure | Showcase       | Coming Soon  |
| `FYU-06` | Brain Circuit                                              | Logic     | Showcase       | Coming Soon  |

## 4. izuzu Guest & Optional Fyudee Experience

- **izuzu (Guest Player):** Visitors can play immediately without creating an account or signing in. The header and mobile drawer provide **Go as izuzu** with the supporting copy _"No login needed, just go and have fun."_, establishing a session-only `sessionStorage` record with zero OAuth redirects and zero fabricated `yvUserId` values. Opening **Stats** as `izuzu` prompts for sign-in and never creates persistent Firestore records.
- **Fyudee (Authenticated Player):** Visitors who choose **Sign in** authenticate centrally via **Yet Vast Auth** (`https://auth.yetvast.com`) using Google and PKCE `S256`, returning to FYUni with a host-bound `fyuni_session` cookie, verified `yvUserId` identity indicator, account links, personal per-Fyugo **Stats** & progressive **History** (backed server-side by FYUniverse Cloud Firestore once provisioned), and safe **Sign out** returning cleanly to guest mode. Authenticated Fyudees never see `Go as izuzu` options.
- **Gameplay Separation:** Authentication and Cloud Firestore availability never gate game discovery, launch, restart, or play. Both `izuzu` and `Fyudee` play the same Fyugos identically; leaderboards, cross-player comparisons, and achievements remain deferred to V2.

## 5. First Embedded Playable Fyugo: 1s2d — Decode the Code

**1s2d** is an embedded logic and number code-breaking challenge:

- **Standard Fyugo Header:** Centered `1s2d` title and `Decode the Code` subtitle with a far-right **Info** (`i`) popover explaining rules and an example.
- **Difficulty Modes:**
  - **Easy:** 4 unique digits (`0–9`, leading zero allowed)
  - **Medium:** 5 unique digits (`0–9`, leading zero allowed)
  - **Hard:** 6 unique digits (`0–9`, leading zero allowed)
  - **God Mode:** 7 unique uppercase alphabetic characters (`A–Z`, lowercase normalized automatically)
- **Elapsed Timer:** Displays `Time: 00:00` above the Decode input, starts on the first valid attempt (never on page load or invalid input), and stops upon winning or revealing.
- **Direct Input & History:** Centered single-row character input boxes auto-submit when completed, record **Spot-on (`S`)** and **Displaced (`D`)** counts for unsuccessful guesses **newest first**, and exclude the winning guess from history (displaying it strictly in the **Code Decoded!** success panel using the green Spot-on success color alongside attempt count, elapsed time, and **Go Again**).

## 6. Second Embedded Playable Fyugo: Ultimate Tic-Tac-Toe — The Ultimate Strategy Challenge

**Ultimate Tic-Tac-Toe** is an embedded tactical strategy match built on nine 3×3 micro boards inside a 3×3 macro grid (81 total cells):

- **Standard Fyugo Header & Entry Gate:** Uses `FyugoTitleRow` with a centered YVS yellow `#FFFF11` title, neutral subtitle, and far-right **Info** popover, opening on a mode-selection screen before **Go** starts the match.
- **Two Modes & Player Identities:**
  - **1 Fyudee:** Starts immediately on **Go** as `You (Fyudee)` (**Fyudee X**) vs `Computer (Second Fyudee)` (**Fyudee O**), with responsive thinking feedback and cancellation on restart.
  - **2 Fyudees:** Clicking **Go** opens the **Meet the Fyudees** popup collecting `Fyudee 1 Name` (**Fyudee X**) and `Fyudee 2 Name` (**Fyudee O**) with trimmed non-empty, max-24-character, and distinct-name validation in memory (`Back` returns to mode selection; `Start Match` launches play).
- **Turn Status & Rules:** Displays the current turn indicator directly below the two Fyudee identity cards and above destination instructions (`Play in ... board` / `Free choice`); first move on any board; subsequent turns forced into the micro board matching the previous relative cell index; three won micro boards in a row wins the match.

## 7. Third Embedded Playable Fyugo: Pandhidoku — The Pig Logic Puzzle

**Pandhidoku** is an embedded pig-themed spatial logic puzzle played on an `N × N` grid divided into `N` irregular, orthogonally connected coloured regions:

- **Core Rules:** Place exactly one pink pig mascot in every row, every column, and every coloured region, with no two pigs touching horizontally, vertically, or diagonally.
- **Standard Header & Mode Selection:** Uses `FyugoTitleRow` with a centered `Pandhidoku` / `The Pig Logic Puzzle` header and far-right **Info** popover, opening on an introduction screen where players choose between two modes before any puzzle is generated:
  - **Levels (49 Levels):** Progresses deterministically from `5×5` (Levels 1–7) through `11×11` (Levels 43–49) with seven rounds of escalating logical deduction per grid size, unlocking the next level immediately on completion and culminating in **Pandhidoku Master!** at Level 49.
  - **Random (`7×7`–`11×11`):** Defaults to `7×7`; pressing **Go** or **Go Again** generates a fresh unique-solution puzzle at the chosen size without affecting Levels progression.
- **Board Palette, Outlines & Opacity:** Regions use the standardized 11-color priority palette (`Red`, `Blue`, `Green`, `Yellow`, `Pink`, `Orange`, `Grey`, `White`, `Purple`, `Light Blue`, `Black`, cycling after 11) with bright white dividing lines, a configurable **Region Opacity** dropdown (`2x`–`10x`, default `5x`) positioned at the top of the How to Play popup, ~25% thicker dark mascot/tail outlines, and a distinct pink outline on the selected cell (zero row/column background overlays).
- **Controls, Reveal, Gestures & Tail Modes:** Uses two compact header rows above the grid: Row 1 holds `Modes` (left), static `Levels` (+ `Level X / 49`) or `Random` mode text (center), and the Tail dropdown (right, defaulting to **Manual** with tail icon only, showing `Auto` for **Automatic** and `Pro` for **I'm Pro**); Row 2 holds `Restart` + `Reveal` (left), `🐷 k/N` count (center), and bare `00:00` timer value (right). Clicking **Reveal** prompts (`"Are you sure you want to reveal the solution? This will end your current round."` / **Cancel** / **Reveal**) before showing the solution, ending the round cleanly in a distinct **Solution Revealed** state, and locking further board interaction. On the board, **single tap** marks/toggles a tail, **long press** places a pig, and **double tap** clears a cell. **Restart** clears placed pigs and manual tails and resets the timer while preserving the exact current puzzle, layout, and level/size; **Go Again** generates a fresh Random puzzle after completion or reveal.
- **Timer & Explicit No-Persistence Boundary:** Retains the no-time-limit count-up timer (`00:00` upward, without a `"Time"` label) starting on the first valid placement and stopping on win (no countdown limit was invented since none is configured). All Pandhidoku gameplay, timer, and 49-level progression state lives strictly in React application memory (`localStorage`, `sessionStorage`, `IndexedDB`, cookies, and backend storage are intentionally omitted). Refreshing the browser discards progress and returns to mode selection.

## 8. Boundaries & Future Direction

- **Fyuniloc** remains a separate local development/runtime prototype and is not merged into FYUni.
- **Fyuno Dev** will remain a dedicated creator application rather than inflating the public player platform.
- Global **Fyudee** leaderboards, cross-player comparisons, public game analytics, and achievements remain scheduled for **V2**.
