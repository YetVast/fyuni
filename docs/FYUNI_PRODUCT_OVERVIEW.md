# FYUni — Product Overview

## 1. Product Identity

**FYUni** is the digital **Fyugo** platform within the broader **FYUniverse** gaming ecosystem by **Yet Vast Solutions (YVS)**. It provides one cohesive online destination where visitors discover curated **Fyugos** and launch embedded playable experiences directly in the browser without jumping across disconnected standalone apps.

## 2. Canonical Product Terminology

| Term           | Meaning                                                  | Current Presence                                      |
| -------------- | -------------------------------------------------------- | ----------------------------------------------------- |
| **FYUniverse** | Broader gaming ecosystem                                 | Introduced on homepage and About overview             |
| **FYUni**      | Digital Fyugo platform                                   | Implemented (public web platform + embedded GoLoc)    |
| **Fyugo**      | Individual interactive experience                        | Implemented (`1s2d` playable + 6 showcase entries)    |
| **izuzu**      | Guest player identity                                    | Implemented (lightweight session-only guest access)   |
| **GoLoc**      | Discovery collection/filter for embedded playable Fyugos | Implemented (derived from playable + embedded rules)  |
| **Go Fyugo**   | Primary card/detail CTA to enter an experience           | Implemented across cards and detail views             |
| **Fyudee**     | Authenticated player identity                            | Planned for V2 via Yet Vast Auth                      |
| **Fyudev**     | Independent Fyugo creator                                | Documented as future ecosystem role                   |
| **Fyuno Dev**  | Future standalone downloadable creator application       | Documented as future capability (distinct from FYUni) |
| **Fyuniloc**   | Existing local development/runtime prototype             | Referenced in documentation only; kept separate       |

## 3. V0.1 Experience

In **V0.1**, FYUni delivers a focused public platform and its first playable embedded Fyugo while keeping authentication and backend persistence intentionally deferred:

- **Homepage (`/`):** Displays **Welcome to FYUniverse**, a concise description of FYUniverse and FYUni, and primary actions for **Explore Fyugos** (`/fyugos`) and **About FYUni** (`/about`).
- **Explore Fyugos (`/fyugos`):** Full catalogue browser with **izuzu** guest entry, **GoLoc** toggle (filtering strictly to embedded, playable Fyugos), and live search.
- **Playable Embedded Fyugo (`/fyugos/1s2d`):** **1s2d — Decode the Code**, featuring the standardized centered Fyugo title row (`FyugoTitleRow` with far-right **Info** popover), difficulty selector + **Reveal** / **Restart** controls, elapsed timer (`Time: 00:00`), direct single-row character input boxes, newest-first unsuccessful attempts history, and a dedicated success panel (**Go Again**).
- **Fyugo Detail (`/fyugos/[slug]`):** Overview presentation showing artwork, metadata, availability, and an honest **Coming Soon** state for showcase entries.
- **Legacy Redirects (`/games`, `/games/[slug]`):** Redirect existing URLs seamlessly to their `/fyugos` equivalents.
- **About (`/about`):** Platform overview, FYUniverse context, terminology glossary, and V0.1-to-Future roadmap.

### Current Catalogue

| Code     | Fyugo                      | Type      | Execution Mode | Status       |
| -------- | -------------------------- | --------- | -------------- | ------------ |
| `FYU-07` | **1s2d — Decode the Code** | Logic     | Embedded       | **Playable** |
| `FYU-01` | Number Nexus               | Puzzle    | Showcase       | Coming Soon  |
| `FYU-02` | Memory Matrix              | Memory    | Showcase       | Coming Soon  |
| `FYU-03` | Word Forge                 | Wordplay  | Showcase       | Coming Soon  |
| `FYU-04` | Quantum Match              | Strategy  | Showcase       | Coming Soon  |
| `FYU-05` | Pixel Quest                | Adventure | Showcase       | Coming Soon  |
| `FYU-06` | Brain Circuit              | Logic     | Showcase       | Coming Soon  |

## 4. izuzu Guest Experience

- Visitors can enter playable Fyugos from discovery and navigation using **Go as izuzu** (`No login need, just go and have fun`) with zero sign-up forms, emails, passwords, or personal data collection.
- Entering `1s2d` establishes a lightweight browser-session record (`sessionStorage`) with an anonymous generated `sessionId` and display name `izuzu`, without cluttering the gameplay UI.

## 5. First Embedded Playable Fyugo: 1s2d — Decode the Code

**1s2d** is an embedded logic and number code-breaking challenge:

- **Standard Fyugo Header:** Centered `1s2d` title and `Decode the Code` subtitle with a far-right **Info** (`i`) popover explaining rules and an example.
- **Difficulty Modes:**
  - **Easy:** 4 unique digits (`0–9`, leading zero allowed)
  - **Medium:** 5 unique digits (`0–9`, leading zero allowed)
  - **Hard:** 6 unique digits (`0–9`, leading zero allowed)
  - **God Mode:** 7 unique uppercase alphabetic characters (`A–Z`, lowercase normalized automatically)
- **Elapsed Timer:** Displays `Time: 00:00` above the Decode input, starts on the first valid attempt (never on page load or invalid input), and stops upon winning or revealing.
- **Direct Input & History:** Centered single-row character input boxes auto-submit when completed, record **Spot-on (`S`)** and **Displaced (`D`)** counts for unsuccessful guesses **newest first**, and exclude the winning guess from history (displaying it strictly in the **Code Decoded!** success panel alongside attempt count, elapsed time, and **Go Again**).

## 6. Boundaries & Future Direction

- **Fyuniloc** remains a separate local development/runtime prototype and is not merged into FYUni.
- **Fyuno Dev** will remain a dedicated creator application rather than inflating the public player platform.
- Authenticated **Fyudee** accounts, persisted scores, and leaderboards remain scheduled for **V2**.
