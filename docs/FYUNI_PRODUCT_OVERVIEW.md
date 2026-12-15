# FYUni — Product Overview

## 1. Product Identity & Hierarchy

FYUni operates within a clearly defined three-tier brand and product structure under **Yet Vast Solutions (YVS)**:

1. **Yet Vast Solutions (YVS)** — The parent organization responsible for engineering standards, governance, and product stewardship.
2. **FYUniverse** — The broader gaming ecosystem spanning long-term digital and physical gaming horizons, communities, collaborations, and independent game creators.
3. **FYUni** — The digital gaming platform within FYUniverse. FYUni is the primary online destination where players discover, access, and eventually play games directly in the browser.

FYUni is an integral part of FYUniverse, not the entirety of the ecosystem.

## 2. Product Vision

FYUni is designed to become a unified digital gaming destination where players do not have to jump across unrelated standalone apps for every game. Over successive releases, a player (**Fyudee**) will be able to:

1. Visit FYUni and explore available **Fyugos**.
2. Browse games by category and curated selections.
3. Open a Fyugo's detail page to review its concept, readiness, and metadata.
4. Launch and play games directly inside FYUni's shared execution environment (planned for V1).
5. Maintain a player identity, history, scores, and achievements (planned for V2).
6. Experience new titles created and published by **Fyudevs** (future creator ecosystem).

## 3. Canonical Product Terminology

| Term           | Meaning                                              | Current V0 Presence                                   |
| -------------- | ---------------------------------------------------- | ----------------------------------------------------- |
| **FYUni**      | Digital gaming platform                              | Implemented (public web foundation)                   |
| **Fyugo**      | Individual game or interactive experience            | Implemented as 6 showcase entries (`coming-soon`)     |
| **Fyudee**     | A player                                             | Referenced in V0 copy; player accounts planned for V2 |
| **Fyudev**     | A game creator/developer                             | Documented as future ecosystem role                   |
| **Fyuno Dev**  | Future standalone downloadable developer application | Documented as future capability (distinct from FYUni) |
| **Fyuniloc**   | Existing local development/runtime prototype         | Referenced in documentation only; kept separate       |
| **FYUniverse** | Broader gaming ecosystem                             | Referenced subtly to contextualize FYUni              |

## 4. V0 Public Experience

In V0, FYUni delivers the public platform foundation without premature gameplay engines, authentication, or database infrastructure:

- **Homepage (`/`):** Hero introducing the platform (_"Enter the World of Games."_), curated **Featured Fyugos**, interactive **Explore Games** catalogue with category filtering, and **About FYUni** including its FYUniverse relationship.
- **Explore Games (`/games`):** Full catalogue browser with URL-validated `?category=` filtering and dedicated category cards (`#categories`).
- **Fyugo Detail (`/games/[slug]`):** Reusable detail presentation showing cover artwork, description, overview, visual direction, availability status (**Coming Soon**), basic game metadata, and a non-playable V0 notice.
- **About (`/about`):** Platform overview, FYUniverse ecosystem context, canonical terminology glossary, and transparent V0-to-Future roadmap.

### Initial V0 Showcase Catalogue

| Code     | Fyugo         | Category  | Status                 |
| -------- | ------------- | --------- | ---------------------- |
| `FYU-01` | Number Nexus  | Puzzle    | Coming Soon (Showcase) |
| `FYU-02` | Memory Matrix | Memory    | Coming Soon (Showcase) |
| `FYU-03` | Word Forge    | Word Game | Coming Soon (Showcase) |
| `FYU-04` | Quantum Match | Strategy  | Coming Soon (Showcase) |
| `FYU-05` | Pixel Quest   | Adventure | Coming Soon (Showcase) |
| `FYU-06` | Brain Circuit | Logic     | Coming Soon (Showcase) |

All six games are explicitly presented as **Coming Soon** showcase entries with zero fabricated playability.

## 5. Future Direction & Boundaries

- **Fyuniloc** remains a separate local development/runtime prototype and is not merged into FYUni.
- **Fyuno Dev** will remain a dedicated creator application rather than inflating the public player web platform.
- Offline gaming collaborations, physical events, and partner initiatives belong to the broader **FYUniverse** horizon and are intentionally excluded from V0 until concrete initiatives exist.
