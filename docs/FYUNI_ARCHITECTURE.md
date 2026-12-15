# FYUni — Technical Architecture

## 1. Architectural Approach

FYUni V0 is built as a focused **Next.js App Router** application using **React 19**, **TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`)**, **Tailwind CSS v4**, **`@base-ui/react`**, **`lucide-react`**, and **`zod`**, targeting **Vercel** deployment.

Key engineering principles followed in V0:

- **Simplicity before infrastructure:** Zero database, authentication, CMS, or speculative runtime engine in V0.
- **Server Components by default:** Pages and presentation components render on the server; `"use client"` is isolated to interactive leaf components (`FyugoExplorer`, `ThemeToggle`, `MobileNav`, `Button`).
- **One source of truth:** Catalogue data and validation live strictly in `src/types/fyugo.ts` and `src/data/fyugos.ts`.
- **No runtime dependency on `yvs-guidelines`:** YVS Visual Language v1.0 tokens and component patterns are implemented locally.

---

## 2. Route Structure (`src/app/`)

| Route           | File                            | Rendering                                 | Purpose                                                                               |
| --------------- | ------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------- |
| `/`             | `src/app/page.tsx`              | Server Component (Static)                 | Public homepage: Hero, Featured Fyugos, Explore Games, About FYUni                    |
| `/games`        | `src/app/games/page.tsx`        | Server Component (Dynamic query param)    | Dedicated game discovery with Zod-validated `?category=` filter & `#categories` index |
| `/games/[slug]` | `src/app/games/[slug]/page.tsx` | Server Component (`generateStaticParams`) | Reusable Fyugo detail experience with per-game metadata and `notFound()` handling     |
| `/about`        | `src/app/about/page.tsx`        | Server Component (Static)                 | Product identity, FYUniverse distinction, terminology, and roadmap                    |
| `/robots.txt`   | `src/app/robots.ts`             | Metadata Route                            | Crawler instructions                                                                  |
| `/sitemap.xml`  | `src/app/sitemap.ts`            | Metadata Route                            | Sitemap listing static and Fyugo detail routes                                        |
| `404`           | `src/app/not-found.tsx`         | Server Component                          | Graceful fallback for invalid routes or unknown Fyugo slugs                           |

---

## 3. Component Architecture (`src/components/`)

```text
src/components/
├── brand/
│   └── FyuniMark.tsx            # Geometric SVG emblem using YVS Indigo & Yellow tokens
├── ui/                          # Local shadcn/ui-pattern primitives built on @base-ui/react
│   ├── button-variants.ts
│   ├── button.tsx
│   ├── badge.tsx
│   ├── card.tsx
│   └── separator.tsx
├── layout/
│   ├── SiteHeader.tsx           # Sticky top bar, primary nav, ThemeToggle, disabled V2 player indicator
│   ├── MobileNav.tsx            # Accessible Base UI Dialog drawer for mobile viewports
│   ├── ThemeToggle.tsx          # FOUC-free light/dark switcher using useSyncExternalStore
│   └── SiteFooter.tsx           # Brand summary, navigation, catalogue links, YVS copyright
├── games/
│   ├── FyugoStatusBadge.tsx     # Canonical status badge ("Coming Soon" / "Playable")
│   ├── FyugoCard.tsx            # Standardized showcase card with Next/Image artwork & CTA
│   └── FyugoExplorer.tsx        # Client category + featured filter bar, empty state & grid
└── sections/
    ├── HeroSection.tsx          # Hero headline, CTAs, and launch catalogue overview panel
    ├── FeaturedFyugosSection.tsx# Curated 3-card featured showcase band
    ├── ExploreGamesSection.tsx  # Homepage discovery section wrapping FyugoExplorer
    └── AboutSection.tsx         # About FYUni, FYUniverse relationship, and core glossary
```

---

## 4. Data Model & Validation

### `src/types/fyugo.ts`

Defines Zod schemas (`FyugoSchema`, `FyugoCategorySchema`, `FyugoCategorySlugSchema`, `FyugoStatusSchema`, `FyugoCategoryMetaSchema`) and inferred TypeScript types (`z.infer`).

Core `Fyugo` fields:

- `id`, `slug`, `code` (`FYU-01`..`FYU-06`)
- `name`, `tagline`, `description`, `overview`
- `category`, `categorySlug`
- `artwork`, `artworkAlt`, `visualDirection`
- `status`: `"playable" | "coming-soon"`
- `featured`: `boolean`
- `playerMode`, `sessionStyle`, `runtimeTarget`

### `src/data/fyugos.ts`

- Validates `RAW_FYUGOS` at module load with `FyugoCatalogueSchema.parse(...)` and freezes the array.
- Exposes pure read helpers: `getAllFyugos`, `getFeaturedFyugos`, `getFyugoBySlug`, `getFyugoCategories`, `filterFyugosByCategory`, `getFyugoStatusLabel`, and `getRelatedFyugos`.
- Validates untrusted URL `?category=` query inputs and dynamic `[slug]` params via Zod/regex before lookup, falling back safely (`"all"` or `undefined` -> `notFound()`).

---

## 5. Styling & Visual Language

`src/app/globals.css` defines the local YVS Visual Language v1.0 tokens:

- **Light mode:** `#FFFFFF` background, `#17121C` foreground, `#4B0084` primary, `#FFFF11` accent, `#DDD6E2` border.
- **Dark mode (`.dark`):** `#09060D` background, `#F8F5FA` foreground, `#FFFF11` primary (`#160020` foreground), `#3A2450` border, `#4B0084` brand-border.
- **Typography:** `Inter` (`--font-inter`) for interface text and `JetBrains Mono` (`--font-jetbrains-mono`) for technical identifiers/metadata via `next/font/google`.
- **Accessibility & Motion:** Skip-to-main-content link, visible `outline-ring` focus rings, semantic landmarks, `min-h-11` mobile tap targets, and global `@media (prefers-reduced-motion: reduce)` support.
- **Theme Initialization:** Inline pre-paint script in `src/app/layout.tsx` reads `localStorage("yvs-theme")` / `prefers-color-scheme` to prevent theme flash on load.

---

## 6. Security & Reliability Boundaries

- **No Secrets / No Client Leakage:** Zero private environment variables exist in V0 (`NEXT_PUBLIC_SITE_URL` is optional public origin metadata only).
- **No Unsafe HTML Injection:** Inline theme initialization uses a static constant string with zero user input; all rendered text uses standard React JSX escaping.
- **Boundary Input Validation:** Both `/games?category=` and `/games/[slug]` validate inputs explicitly before filtering or rendering.
- **Read-Only Guarantee:** Navigation and read routes do not mutate state or persist anything beyond the user's explicit light/dark theme toggle preference.

---

## 7. Future Extension Points

The V0 structure cleanly prepares for later versions without introducing premature runtime abstractions:

1. **V1 Shared Runtime:** Attach an optional runtime definition or launcher route (`/play/[slug]` or embedded player shell inside `/games/[slug]`) keyed by `slug` and enabled only when `status === "playable"`.
2. **V2 Player Identity & Data:** Integrate Yet Vast Auth session handling at the route/server boundary and back player profiles, scores, and leaderboards with server-verified persistence.
3. **Architecture Decision Records:** Significant decisions are logged in [`docs/decisions/`](decisions/).
