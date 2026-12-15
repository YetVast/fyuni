# FYUni — Product Roadmap

This roadmap tracks FYUni's progressive evolution while maintaining a strict boundary between **Implemented** capabilities and **Planned** future milestones.

---

## V0 / V0.1 — Platform Foundation & First Playable Fyugo (**Implemented**)

Establish the public-facing FYUni website, discovery UX, **GoLoc** filtering, **izuzu** guest sessions, and the first embedded playable Fyugo (**1s2d — Decode the Code**).

### Implemented in V0 / V0.1

- **Brand & Visual System:** Local YVS Visual Language v1.0 tokens (`#4B0084` Indigo-Violet, `#FFFF11` Yellow, neutral light/dark surfaces), `Inter` and `JetBrains Mono` typography, and FOUC-free light/dark theme switching.
- **Navigation & Shell:** Streamlined header (`Home`, `Explore Fyugos`, `About`, live `👻 izuzu` badge), responsive mobile drawer (`@base-ui/react/dialog`) with **Go as izuzu** entry, and YVS-attributed footer (with Categories navigation and category browsing row removed).
- **Homepage (`/`):** Hero (`"Enter the World of Fyugos."`), **izuzu** guest entry card (`"No login need, just go and have fun"`), Featured Fyugos, **Explore Fyugos** with **GoLoc** filtering and search, and About FYUni.
- **GoLoc Discovery:** Authoritative `isGoLocEligible` rule filtering exclusively for Fyugos that are both `status: "playable"` and `executionMode: "embedded"`, automatically surfacing **1s2d — Decode the Code**.
- **izuzu Guest Identity:** Ephemeral browser-session (`sessionStorage`) guest sessions using a generated anonymous session ID and `👻 izuzu` indicator, with zero authentication forms or backend storage.
- **First Playable Embedded Fyugo (`/fyugos/1s2d`):** **1s2d — Decode the Code** featuring 4–7 digit difficulty levels, 4-letter **God Mode**, Web Crypto code generation, `S` (**Spot-on**) / `D` (**Displaced**) scoring, interactive keypad + keyboard validation, active-round reset/difficulty confirmation, and chronological decoding trail.
- **Fyugo Detail Route (`/games/[slug]`):** Static-generated detail pages with bespoke cover artwork, metadata, live **Go Fyugo** link for playable entries or honest **Coming Soon** state for showcase entries, and related Fyugos.
- **SEO & Reliability Foundations:** Per-route metadata, Open Graph tags, `sitemap.xml` (including `/fyugos/1s2d`), `robots.txt`, and custom `404` handling.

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
