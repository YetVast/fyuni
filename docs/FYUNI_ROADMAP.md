# FYUni — Product Roadmap

This roadmap tracks FYUni's progressive evolution while maintaining a strict boundary between **Implemented** V0 functionality and **Planned** future capabilities.

---

## V0 — Public Platform Foundation (**Implemented**)

Establish the public-facing FYUni website, brand expression, discovery UX, and extensible application structure.

### Implemented in V0

- **Brand & Visual System:** Local YVS Visual Language v1.0 tokens (`#4B0084` Indigo-Violet, `#FFFF11` Yellow, neutral light/dark surfaces), `Inter` and `JetBrains Mono` typography, and FOUC-free light/dark theme switching.
- **Navigation & Shell:** Responsive sticky header, mobile drawer (`@base-ui/react/dialog`), clearly disabled V2 player indicator (`Fyudee · V2`), and YVS-attributed footer without invented external contacts.
- **Homepage (`/`):** Hero with _"Enter the World of Games."_ and launch catalogue preview, Featured Fyugos showcase, interactive Explore Games section, and About FYUni + FYUniverse context.
- **Explore Games (`/games`):** Full catalogue grid, client category + featured filtering, URL query-parameter filtering (`?category=`) validated via Zod, accessible empty state with reset, and category overview cards.
- **Game Detail Route (`/games/[slug]`):** Static-generated detail pages with bespoke cover artwork, metadata, explicit _"Showcase Entry — Not Yet Playable in V0"_ notice, disabled launch button, and related Fyugos.
- **About Route (`/about`):** Terminology glossary and roadmap status view.
- **SEO & Reliability Foundations:** Per-route metadata, Open Graph tags, `sitemap.xml`, `robots.txt`, and custom `404` handling.

---

## V1 — Playable Fyugos (**Planned**)

Introduce playable browser games hosted directly inside FYUni rather than redirecting players to standalone applications.

### Planned Requirements

- Multiple playable Fyugos inside FYUni.
- Shared in-platform game execution environment interpreting structured game definitions where appropriate.
- Consistent game-launching chrome, loading state, error boundary, and clean exit flow.
- Extended game metadata contract (runtime manifest, controls, difficulty/rules metadata) without rewriting discovery UI.

---

## V2 — Player Identity and Progress (**Planned**)

Integrate **Yet Vast Auth** and persistent player state using approved YVS backend architecture.

### Planned Requirements

- Fyudee registration and authentication via central Yet Vast Auth.
- Player profiles and persisted game history.
- Verified server-side score persistence and player statistics.
- Leaderboards and achievement foundations.

---

## Future — Creator Ecosystem (**Planned**)

Connect the creator workflow so independent **Fyudevs** can build and publish new Fyugos.

### Planned Requirements

- Fyudev identity and creator profiles.
- **Fyuno Dev** as a separate downloadable developer application (distinct from both FYUni and the **Fyuniloc** local prototype).
- Local AI / API key workflows via **YAI Studio** integration inside Fyuno Dev.
- Game creation, validation, and publishing pipelines targeting FYUni.
