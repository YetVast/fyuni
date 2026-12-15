# FYUni — Product Overview

## 1. Product Identity

**FYUni** is the digital **Fyugo** platform developed by **Yet Vast Solutions (YVS)**. It provides one cohesive online destination where visitors discover curated **Fyugos** and launch embedded playable experiences directly in the browser without jumping across disconnected standalone apps.

## 2. Canonical Product Terminology

| Term          | Meaning                                                  | Current Presence                                      |
| ------------- | -------------------------------------------------------- | ----------------------------------------------------- |
| **FYUni**     | Digital Fyugo platform                                   | Implemented (public web platform + embedded GoLoc)    |
| **Fyugo**     | Individual interactive experience                        | Implemented (`1s2d` playable + 6 showcase entries)    |
| **izuzu**     | Guest player identity                                    | Implemented (lightweight session-only guest access)   |
| **GoLoc**     | Discovery collection/filter for embedded playable Fyugos | Implemented (derived from playable + embedded rules)  |
| **Go Fyugo**  | Primary card/detail CTA to enter an experience           | Implemented across cards and detail views             |
| **Fyudee**    | Authenticated player identity                            | Planned for V2 via Yet Vast Auth                      |
| **Fyudev**    | Independent Fyugo creator                                | Documented as future ecosystem role                   |
| **Fyuno Dev** | Future standalone downloadable creator application       | Documented as future capability (distinct from FYUni) |
| **Fyuniloc**  | Existing local development/runtime prototype             | Referenced in documentation only; kept separate       |

## 3. V0.1 Experience

In **V0.1**, FYUni evolves from a static showcase into its first playable release while keeping authentication and backend persistence intentionally deferred:

- **Homepage (`/`):** Hero (`"Enter the World of Fyugos."`), friendly **izuzu** guest entry (`"👻 Go as izuzu"` — `"No login need, just go and have fun"`), curated **Featured Fyugos**, interactive **Explore Fyugos** discovery with **GoLoc**, and **About FYUni**.
- **Explore Fyugos (`/games`):** Full catalogue browser with **GoLoc** toggle (filtering strictly to embedded, playable Fyugos) and live search without category-navigation clutter.
- **Playable Embedded Fyugo (`/fyugos/1s2d`):** **1s2d — Decode the Code**, a code-breaking logic puzzle playable immediately as **izuzu**.
- **Fyugo Detail (`/games/[slug]`):** Overview presentation showing artwork, metadata, availability, and either a live **Go Fyugo** launch link (`1s2d`) or an honest **Coming Soon** state (showcase entries).
- **About (`/about`):** Platform overview, terminology glossary, and V0/V0.1-to-Future roadmap.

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

- Visitors enter playable Fyugos directly using **Go as izuzu** (`No login need, just go and have fun`) with zero sign-up forms, emails, passwords, or personal data collection.
- Entering a Fyugo establishes a lightweight browser-session record (`sessionStorage`) with an anonymous generated `sessionId` and display name `izuzu`.
- Inside `1s2d`, a compact `👻 izuzu` badge identifies the active session.

## 5. First Embedded Playable Fyugo: 1s2d — Decode the Code

**1s2d** is an embedded logic and number code-breaking challenge:

- **Difficulty Modes:**
  - **Easy (Level 1):** 4 unique digits (`0–9`, leading zero allowed)
  - **Medium (Level 2):** 5 unique digits (`0–9`, leading zero allowed)
  - **Hard (Level 3):** 6 unique digits (`0–9`, leading zero allowed)
  - **Expert (Level 4):** 7 unique digits (`0–9`, leading zero allowed)
  - **God Mode:** 4 unique uppercase English letters (`A–Z`, lowercase normalized automatically)
- **Feedback System:** Every valid guess returns distinct **Spot-on (`S`)** (right character, right position) and **Displaced (`D`)** (right character, wrong position) badges without double-counting.
- **Decoding Trail:** Preserves every valid attempt chronologically with responsive layout and clear round controls (confirmation required before discarding an active round).

## 6. Boundaries & Future Direction

- **Fyuniloc** remains a separate local development/runtime prototype and is not merged into FYUni.
- **Fyuno Dev** will remain a dedicated creator application rather than inflating the public player platform.
- Authenticated **Fyudee** accounts, persisted scores, and leaderboards remain scheduled for **V2**.
