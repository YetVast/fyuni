# FYUni — Product Roadmap

This roadmap tracks FYUni's progressive evolution while maintaining a strict boundary between **Implemented** capabilities and **Planned** future milestones.

---

## V0 / V0.1 — Platform Foundation & Embedded Playable Fyugos (**Implemented**)

Establish the public-facing FYUni website, `/fyugos` discovery UX, **GoLoc** filtering, **izuzu** guest sessions, and embedded playable Fyugos (**1s2d — Decode the Code**, **Ultimate Tic-Tac-Toe — The Ultimate Strategy Challenge**, and **Pandhidoku — The Pig Logic Puzzle**).

### Implemented in V0 / V0.1

- **Brand & Visual System:** Local YVS Visual Language v1.0 tokens (`#4B0084` Indigo-Violet, `#FFFF11` Yellow, neutral light/dark surfaces), `Inter` and `JetBrains Mono` typography, and FOUC-free light/dark theme switching.
- **Navigation, Shell & Exit Guard:** Streamlined header (`Home`, `Explore Fyugos` → `/fyugos`, `About`, compact `👻 Go izuzu` dropdown/popover without Instant Guest Access banners), responsive mobile drawer (`@base-ui/react/dialog`), shared active-Fyugo exit confirmation (`FyugoExitGuard`: **Leave this Fyugo?** / **Stay** / **Exit Fyugo**), and YVS-attributed footer (with Categories navigation removed).
- **Homepage (`/`):** Focused welcome screen displaying **Welcome to FYUniverse**, a concise ecosystem/platform description, and **Explore Fyugos** + **About FYUni** actions.
- **Explore Fyugos (`/fyugos`) & GoLoc Discovery:** Full catalogue grid with search and **GoLoc** filter derived strictly from `status: "playable"` and `executionMode: "embedded"`, surfacing **1s2d — Decode the Code** (`/fyugos/1s2d`), **Ultimate Tic-Tac-Toe — The Ultimate Strategy Challenge** (`/fyugos/ultimate-tic-tac-toe`), and **Pandhidoku — The Pig Logic Puzzle** (`/fyugos/pandhidoku`), plus legacy `/games` and `/games/[slug]` redirects.
- **izuzu Guest Identity:** Ephemeral browser-session (`sessionStorage`) guest sessions using a generated anonymous session ID, with zero authentication forms or backend storage.
- **Standard Fyugo Title Layout (`FyugoTitleRow`):** Reusable centered YVS yellow (`#FFFF11`) title with a restrained YVS Indigo-Violet (`#4B0084`) border and neutral subtitle header with far-right **Info** (`i`) instructions popover.
- **First Playable Embedded Fyugo (`/fyugos/1s2d`):** Focused **1s2d — Decode the Code** console featuring 4 difficulty modes (`Easy` 4 digits, `Medium` 5 digits, `Hard` 6 digits, `God Mode` 7 letters), **Reveal** and **Restart** controls, `Time: 00:00` elapsed timer starting on first valid attempt, direct single-row character input boxes with auto-submit, Web Crypto code generation, `S` (**Spot-on**) / `D` (**Displaced**) scoring, newest-first unsuccessful attempts history, a **Code Decoded!** success panel with **Go Again**, and futuristic 4-digit slot-machine catalogue artwork (`/images/fyugos/1s2d.jpg`).
- **Second Playable Embedded Fyugo (`/fyugos/ultimate-tic-tac-toe`):** **Ultimate Tic-Tac-Toe — The Ultimate Strategy Challenge** featuring a **Go** mode-selection gate (**1 Fyudee** direct start vs alpha-beta AI `O`, and **2 Fyudees** opening the **Meet the Fyudees** name-entry dialog), **Fyudee X** / **Fyudee O** identity cards, a dedicated turn indicator directly below cards and above destination instructions, responsive 9×9 micro/macro board layout, full forced-board & free-choice mechanics, active-match confirmation on restart/mode switch, and concise **Match Won!** / **Match Draw!** panels.
- **Third Playable Embedded Fyugo (`/fyugos/pandhidoku`):** **Pandhidoku — The Pig Logic Puzzle** featuring a consistent pink pig mascot and curled pig-tail marker (~25% thicker dark contrast outlines), **Levels** (49 deterministic rounds from `5×5` to `11×11`), **Random** (`7×7`–`11×11`), bitmask MRV uniqueness-verified puzzle generation, logical deduction difficulty calibration, simplified two-row header (`Modes` / static `Levels`+`Level X / 49` or `Random` / right-aligned Tail dropdown defaulting to **Manual** icon-only plus `Auto` and `Pro` labels; and symmetric `Restart` + confirmed `Reveal` / centered `k/N` pig count / right-aligned `00:00` timer), Info-popup **Region Opacity** dropdown (`2x`–`10x`, default `5x`) at the top of How to Play, gesture controls (tap tail / long-press pig / double-tap clear), standardized 11-color priority region palette with bright white boundaries, **Puzzle Solved!** / **Pandhidoku Master!** / **Solution Revealed** states, and strictly in-memory ephemeral gameplay with zero browser or backend persistence.
- **Fyugo Detail Route (`/fyugos/[slug]`):** Static-generated detail pages with bespoke cover artwork, metadata, honest **Coming Soon** state for showcase entries, and related Fyugos.
- **SEO & Reliability Foundations:** Homepage SEO title/description, unique per-Fyugo metadata (`buildFyugoMetadata`), canonical URLs, Open Graph + Twitter/X tags, indexing directives, `sitemap.xml`, `robots.txt`, and custom `404` handling.

---

## V1 — Optional Yet Vast Auth (`Fyudee`) & Platform Expansion (**Implemented — Auth Milestone**)

Introduce optional **Yet Vast Auth** authentication for **Fyudees** while preserving first-class **izuzu** guest play and zero-login access to all public Fyugos.

### Implemented in V1 (Yet Vast Auth Integration)

- **Official SDK Integration (`@yetvast/auth@^0.3.2`):** Registry-backed application discovery (`createYetVastAuthClient({ authServerOrigin, appOrigin })`) and canonical callback derivation (`/api/auth/callback`) with zero hardcoded Application IDs.
- **PKCE S256 OAuth Flow:** `GET /api/auth/authorize` (Google default persistent provider, short-lived `HttpOnly` transaction cookies) and `GET /api/auth/callback` (server-to-server `/api/token` exchange, central JWKS assertion verification, `iss`/`aud`/`exp`/`authKind === "persistent"` validation, temporary cookie cleanup).
- **FYUni-Owned Host-Bound Session:** Signed HS256 `fyuni_session` (`HttpOnly`, `SameSite=Lax`, `Secure` in production, no wildcard `.yetvast.com` domain), `GET /api/auth/session` (distinguishing loading, guest, and verified Fyudee states), and CSRF/Origin-protected `POST /api/auth/logout`.
- **Header & Mobile UI Integration:** **Go as izuzu** (_"No login needed, just go and have fun."_) and **Sign in** for guests, verified **Fyudee** identity popover with account links and **Sign out**, plus non-blocking loading and dismissible error states.
- **Gameplay Separation Preserved:** Authentication remains strictly optional and decoupled from `1s2d`, `Ultimate Tic-Tac-Toe`, and `Pandhidoku`.

### Planned V1 Expansion (Runtime & Additional Fyugos)

- Additional showcase Fyugos hosted directly inside FYUni.
- Shared in-platform execution environment interpreting structured Fyugo definitions where appropriate.
- Extended Fyugo metadata contracts without rewriting discovery UI.

---

## V2 — Persisted Fyudee Progress & Leaderboards (**Planned**)

Build opt-in persistent player features on top of the V1 verified **Fyudee** identity.

### Planned Requirements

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
