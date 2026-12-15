# FYUni — Product Roadmap

This roadmap tracks FYUni's progressive evolution while maintaining a strict boundary between **Implemented** capabilities and **Planned** future milestones.

---

## V0 / V0.1 — Platform Foundation & Embedded Playable Fyugos (**Implemented**)

Establish the public-facing FYUni website, `/fyugos` discovery UX, **GoLoc** filtering, **izuzu** guest sessions, and embedded playable Fyugos (**1s2d — Decode the Code** and **Ultimate Tic-Tac-Toe — The Ultimate Strategy Challenge**).

### Implemented in V0 / V0.1

- **Brand & Visual System:** Local YVS Visual Language v1.0 tokens (`#4B0084` Indigo-Violet, `#FFFF11` Yellow, neutral light/dark surfaces), `Inter` and `JetBrains Mono` typography, and FOUC-free light/dark theme switching.
- **Navigation & Shell:** Streamlined header (`Home`, `Explore Fyugos` → `/fyugos`, `About`, live `👻 izuzu` badge), responsive mobile drawer (`@base-ui/react/dialog`) with **Go as izuzu** entry, and YVS-attributed footer (with Categories navigation and category browsing row removed).
- **Homepage (`/`):** Focused welcome screen displaying **Welcome to FYUniverse**, a concise ecosystem/platform description, and **Explore Fyugos** + **About FYUni** actions.
- **Explore Fyugos (`/fyugos`) & GoLoc Discovery:** Full catalogue grid with search and **GoLoc** filter derived strictly from `status: "playable"` and `executionMode: "embedded"`, surfacing **1s2d — Decode the Code** (`/fyugos/1s2d`) and **Ultimate Tic-Tac-Toe — The Ultimate Strategy Challenge** (`/fyugos/ultimate-tic-tac-toe`), plus legacy `/games` and `/games/[slug]` redirects.
- **izuzu Guest Identity:** Ephemeral browser-session (`sessionStorage`) guest sessions using a generated anonymous session ID, with zero authentication forms or backend storage.
- **Standard Fyugo Title Layout (`FyugoTitleRow`):** Reusable centered title/subtitle header with far-right **Info** (`i`) instructions popover.
- **First Playable Embedded Fyugo (`/fyugos/1s2d`):** Focused **1s2d — Decode the Code** console featuring 4 difficulty modes (`Easy` 4 digits, `Medium` 5 digits, `Hard` 6 digits, `God Mode` 7 letters), **Reveal** and **Restart** controls, `Time: 00:00` elapsed timer starting on first valid attempt, direct single-row character input boxes with auto-submit, Web Crypto code generation, `S` (**Spot-on**) / `D` (**Displaced**) scoring, newest-first unsuccessful attempts history, and a dedicated **Code Decoded!** success panel with green decoded character boxes and **Go Again**.
- **Second Playable Embedded Fyugo (`/fyugos/ultimate-tic-tac-toe`):** **Ultimate Tic-Tac-Toe — The Ultimate Strategy Challenge** featuring a **Go** mode-selection gate (**1 Fyudee** vs alpha-beta AI `O`, and **2 Fyudees** local pass-and-play), responsive 9×9 micro/macro board layout, full forced-board & free-choice mechanics, active-match confirmation on restart/mode switch, and concise **Match Won!** / **Match Draw!** panels.
- **Fyugo Detail Route (`/fyugos/[slug]`):** Static-generated detail pages with bespoke cover artwork, metadata, honest **Coming Soon** state for showcase entries, and related Fyugos.
- **SEO & Reliability Foundations:** Homepage SEO title/description, unique per-Fyugo metadata (`buildFyugoMetadata`), canonical URLs, Open Graph + Twitter/X tags, indexing directives, `sitemap.xml`, `robots.txt`, and custom `404` handling.

---

## V1 — Expanded Playable Fyugos (**Planned**)

Transition additional showcase Fyugos into playable in-platform experiences inside FYUni.

### Planned Requirements

- Multiple playable Fyugos hosted directly inside FYUni.
- Shared in-platform execution environment interpreting structured Fyugo definitions where appropriate.
- Consistent launcher chrome, loading state, error boundary, and clean exit flow.
- Extended Fyugo metadata contracts without rewriting discovery UI.

---

## V2 — Fyudee Identity and Progress (**Planned**)

Integrate **Yet Vast Auth** and persistent player state using approved YVS backend architecture.

### Planned Requirements

- **Fyudee** registration and authentication via central Yet Vast Auth.
- Player profiles and persisted play history.
- Verified server-side score persistence and player statistics.
- Leaderboards and achievement foundations.

---

## Future — Creator Ecosystem (**Planned**)

Connect the creator workflow so independent **Fyudevs** can build and publish new Fyugos.

### Planned Requirements

- Fyudev identity and creator profiles.
- **Fyuno Dev** as a separate downloadable developer application (distinct from both FYUni and the **Fyuniloc** local prototype).
- Local AI / API key workflows via **YAI Studio** integration inside Fyuno Dev.
- Fyugo creation, validation, and publishing pipelines targeting FYUni.
