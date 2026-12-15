# FYUni — Technical Architecture

## 1. Architectural Approach

FYUni V0.1 is built as a focused **Next.js App Router** application using **React 19**, **TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`)**, **Tailwind CSS v4**, **`@base-ui/react`**, **`lucide-react`**, and **`zod`**, targeting **Vercel** deployment.

Key engineering principles followed in V0.1:

- **Simplicity before infrastructure:** Zero database, authentication backend, CMS, or premature multi-game runtime engine.
- **Server Components by default:** Discovery pages and static sections render on the server; `"use client"` is isolated to interactive components (`FyugoExplorer`, `IzuzuEntryCard`, `IzuzuBadge`, `OneS2dConsole`, `ThemeToggle`, `MobileNav`, `Button`).
- **One source of truth:** Catalogue data, GoLoc eligibility, and navigation href resolution live strictly in `src/types/fyugo.ts` and `src/data/fyugos.ts`.
- **Clean separation of game logic and UI:** `1s2d` rules, Web Crypto code generation, validation, S/D scoring, and round state transitions live purely under `src/lib/fyugos/1s2d/` independently of React components.

---

## 2. Route Structure (`src/app/`)

| Route           | File                            | Rendering                                 | Purpose                                                                       |
| --------------- | ------------------------------- | ----------------------------------------- | ----------------------------------------------------------------------------- |
| `/`             | `src/app/page.tsx`              | Server Component (Static)                 | Homepage: Hero + `izuzu` entry, Featured Fyugos, Explore Fyugos, About FYUni  |
| `/games`        | `src/app/games/page.tsx`        | Server Component (Static)                 | Explore Fyugos catalogue with **GoLoc** filter and search                     |
| `/games/[slug]` | `src/app/games/[slug]/page.tsx` | Server Component (`generateStaticParams`) | Fyugo detail view: **Go Fyugo** launch link (`1s2d`) or **Coming Soon** state |
| `/fyugos`       | `src/app/fyugos/page.tsx`       | Server Component (Redirect)               | Redirects cleanly to `/games`                                                 |
| `/fyugos/1s2d`  | `src/app/fyugos/1s2d/page.tsx`  | Server Shell + Client Console             | Embedded playable **1s2d — Decode the Code** Fyugo                            |
| `/about`        | `src/app/about/page.tsx`        | Server Component (Static)                 | Product overview, terminology glossary, and V0.1-to-Future roadmap            |
| `/robots.txt`   | `src/app/robots.ts`             | Metadata Route                            | Crawler instructions                                                          |
| `/sitemap.xml`  | `src/app/sitemap.ts`            | Metadata Route                            | Sitemap listing static, GoLoc playable, and detail routes                     |
| `404`           | `src/app/not-found.tsx`         | Server Component                          | Graceful fallback for invalid routes or unknown slugs                         |

---

## 3. Component & Module Architecture

```text
src/
├── components/
│   ├── brand/FyuniMark.tsx              # Geometric SVG emblem using YVS Indigo & Yellow tokens
│   ├── fyugos/1s2d/                     # 1s2d presentation components
│   │   ├── OneS2dConsole.tsx            # Round container, secret-slot mask, confirmation & header
│   │   ├── DifficultySelector.tsx       # 4–7 digit levels + God Mode selector
│   │   ├── CodeKeypad.tsx               # Adaptive 0–9 / A–Z keypad preventing duplicate selection
│   │   └── DecodingTrail.tsx            # Chronological responsive attempt log with S & D badges
│   ├── games/                           # Catalogue presentation & discovery
│   │   ├── FyugoStatusBadge.tsx         # "Playable" / "Coming Soon" badge
│   │   ├── FyugoCard.tsx                # Card with Go Fyugo CTA routed via getFyugoHref()
│   │   └── FyugoExplorer.tsx            # GoLoc toggle + search filter bar & empty state
│   ├── guest/                           # izuzu browser-session guest components
│   │   ├── useIzuzuSession.ts           # Mount-safe React hook for session-only guest state
│   │   ├── IzuzuEntryCard.tsx           # "Go as izuzu" banner & instant entry CTA
│   │   └── IzuzuBadge.tsx               # Compact "👻 izuzu" session badge
│   ├── layout/                          # SiteHeader, MobileNav, ThemeToggle, SiteFooter
│   ├── sections/                        # HeroSection, FeaturedFyugosSection, ExploreFyugosSection, AboutSection
│   └── ui/                              # Base UI + CVA primitives (Button, Badge, Card, Separator)
├── data/
│   ├── fyugos.ts                        # Catalogue data & authoritative GoLoc/href helpers
│   └── platform.ts                      # Platform copy, terminology, and roadmap definitions
├── lib/
│   ├── fyugos/1s2d/                     # Pure gameplay engine
│   │   ├── types.ts                     # Difficulty, clue, validation, and snapshot types
│   │   ├── config.ts                    # Easy..Expert (4–7 digits) & God Mode (4 A–Z) configs
│   │   ├── engine.ts                    # Fisher-Yates secret generation, validation & S/D scoring
│   │   └── game-state.ts                # Pure reducer, confirmation guards & sanitized snapshots
│   ├── guest-session.ts                 # Zod-validated sessionStorage izuzu session helper
│   ├── site.ts                          # Safe metadataBase origin resolution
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
- `getFyugoHref(fyugo)`: routes GoLoc-eligible Fyugos to `fyugo.playableRoute` (`/fyugos/1s2d`) and showcase entries to `/games/${fyugo.slug}`.

No component duplicates GoLoc eligibility logic or hardcodes separate GoLoc cards.

---

## 5. Guest Session Approach (`src/lib/guest-session.ts`)

- **Session-Only Scope:** Uses `window.sessionStorage` under `fyuni.izuzu.session` (distinct from persistent saved accounts) with a strict Zod schema (`displayName: "izuzu"`, `persistenceScope: "session-only"`).
- **Generated Anonymous Identifier:** Uses `crypto.randomUUID()` (or `crypto.getRandomValues` fallback) to avoid hardcoded shared IDs while collecting zero personal data.
- **Hydration Safety:** `useIzuzuSession` reads/establishes session state inside `useEffect` after mount so SSR HTML stays deterministic.

---

## 6. 1s2d Gameplay Architecture (`src/lib/fyugos/1s2d/`)

### Code Generation (`generateSecretCode`)

Uses rejection-sampled `crypto.getRandomValues` (`secureRandomInt`) with a partial Fisher-Yates shuffle over the active charset (`"0123456789"` for Easy–Expert; `"ABCDEFGHIJKLMNOPQRSTUVWXYZ"` for God Mode), guaranteeing:

- Unique characters with zero duplicates.
- Exact difficulty length (`4`–`7` digits, or `4` letters in God Mode).
- Equal probability for leading zero (`"0..."`) in numeric modes.

### Input Validation (`validateGuess`)

- Trims whitespace and converts lowercase God Mode input to uppercase (`normalizeGuessInput`).
- Rejects empty input, invalid characters (e.g., letters in numeric modes or digits in God Mode), excess length, repeated characters, and incomplete length—never leaking the secret code in validation output.

### Spot-on / Displaced Scoring (`scoreGuess`)

1. Counts exact index matches (`guess[i] === secret[i]`) as `spotOn` (`S`).
2. Tracks unmatched secret characters in a frequency map and checks unmatched guess characters against it for `displaced` (`D`).
3. Guarantees `S + D <= length` with zero double-counting.
4. `isWinningClue` triggers victory strictly when `spotOn === codeLength && displaced === 0`.

### Secret Code Encapsulation & Round Guards

- `OneS2dConsole` initializes round state client-side on mount (preventing SSR secret generation) and projects state through `getPublicRoundSnapshot`, which sets `revealedSecret` to `null` until `status === "won"`.
- Changing difficulty or requesting a restart while `status === "playing" && attempts.length > 0` creates a `pendingConfirmation` guard (`role="alertdialog"`) rather than silently discarding the active secret code.

---

## 7. Current Limitations

- **Client-Side Casual Scope:** Because V0.1 intentionally omits server persistence and authentication, `1s2d` secret generation and round state execute entirely client-side as a casual puzzle rather than a tamper-proof competitive leaderboard system.
- **Ephemeral Progress:** Guest sessions (`sessionStorage`) and round decoding trails are cleared when the browser tab/session ends.
- **Unplayable Showcase Entries:** The six original showcase Fyugos remain `coming-soon` until V1 shared runtime work begins.
