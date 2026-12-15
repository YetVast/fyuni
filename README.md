# FYUni

**FYUni** is the digital gaming platform under **Yet Vast Solutions (YVS)** within the broader **FYUniverse** ecosystem, providing a unified online destination to discover, browse, and preview curated interactive experiences (**Fyugos**).

## Status

**V0 — Public Platform Foundation** (Implemented as a public showcase and game-discovery experience; playable in-platform games launch in V1.)

## YVS Guidelines

This repository follows `yvs-guidelines` **v1.2.2** as recorded in [`.yvs/standards.json`](.yvs/standards.json). Standards are implemented locally inside the repository with zero runtime dependency on `yvs-guidelines`.

## Relationship with FYUniverse

- **Yet Vast Solutions (YVS):** Parent organization responsible for engineering standards and product operations.
- **FYUniverse:** The broader gaming ecosystem spanning online and future offline gaming experiences, communities, and creator initiatives.
- **FYUni:** The digital gaming platform within FYUniverse where players (**Fyudees**) discover, access, and eventually play **Fyugos** directly in the browser.

## Tech Stack

| Layer              | Technology                                        | Classification / Notes          |
| ------------------ | ------------------------------------------------- | ------------------------------- |
| Language           | TypeScript (`strict`, `noUncheckedIndexedAccess`) | YVS Mandatory                   |
| Frontend           | React 19 / Next.js App Router                     | YVS Mandatory / Default         |
| Styling            | Tailwind CSS v4 + YVS Visual Language v1.0 tokens | YVS Mandatory                   |
| UI Components      | Local shadcn/ui pattern on `@base-ui/react`       | YVS Default (Base UI primitive) |
| Icons              | `lucide-react`                                    | YVS Default                     |
| Validation         | `zod`                                             | YVS Default                     |
| Authentication     | None in V0 (Yet Vast Auth planned for V2)         | Documented V0 exception         |
| Database / Storage | None in V0 (typed local data + static assets)     | Documented V0 exception         |
| Hosting            | Vercel                                            | YVS Default                     |
| Testing            | Vitest + React Testing Library                    | YVS Default                     |

### Exceptions from YVS Defaults

See [`.yvs/standards.json`](.yvs/standards.json) and [`docs/decisions/`](docs/decisions/):

- **Authentication, Database & Storage:** Deferred beyond V0. V0 uses a Zod-validated local catalogue (`src/data/fyugos.ts`) and static assets in `public/images/fyugos/`.
- **UI Primitives:** Local shadcn/ui-pattern components built directly on `@base-ui/react` and Tailwind CSS v4 tokens.

## Getting Started

### Prerequisites

- **Node.js** ≥ 20.9.0
- **npm**

### Local Development Setup

```bash
# Install dependencies
npm install

# Optional: create .env.local from .env.example if customizing NEXT_PUBLIC_SITE_URL
cp .env.example .env.local

# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the FYUni application.

> Note for Windows PowerShell when script execution policy is restricted: invoke `npm.cmd` (e.g., `npm.cmd run dev`).

## Project Structure

```text
├── src/
│   ├── app/                      # Next.js App Router pages, layout, metadata routes
│   │   ├── about/page.tsx        # About FYUni, FYUniverse relationship, terminology, roadmap
│   │   ├── games/page.tsx        # Explore Games + URL-synced category discovery
│   │   ├── games/[slug]/page.tsx # Reusable Fyugo detail experience
│   │   ├── globals.css           # YVS Visual Language v1.0 light/dark CSS variables
│   │   ├── layout.tsx            # Root layout, Inter/JetBrains Mono fonts, theme bootstrap
│   │   ├── not-found.tsx         # Custom 404 page
│   │   ├── page.tsx              # Public homepage
│   │   ├── robots.ts             # Robots metadata route
│   │   └── sitemap.ts            # XML sitemap metadata route
│   ├── components/
│   │   ├── brand/                # FyuniMark SVG emblem
│   │   ├── games/                # FyugoCard, FyugoExplorer, FyugoStatusBadge
│   │   ├── layout/               # SiteHeader, MobileNav, ThemeToggle, SiteFooter
│   │   ├── sections/             # HeroSection, FeaturedFyugosSection, ExploreGamesSection, AboutSection
│   │   └── ui/                   # Base UI + CVA primitives (Button, Badge, Card, Separator)
│   ├── data/
│   │   ├── fyugos.ts             # Single source of truth for the 6 V0 showcase Fyugos
│   │   └── platform.ts           # Platform copy, terminology, and roadmap definitions
│   ├── lib/
│   │   ├── site.ts               # Safe metadataBase origin resolution
│   │   └── utils.ts              # Tailwind class merging helper
│   └── types/
│       └── fyugo.ts              # Zod schemas and TypeScript types
├── public/images/fyugos/         # Bespoke 16:9 cover artwork for the 6 showcase Fyugos
├── tests/                        # Vitest unit and React component tests
├── docs/                         # Product overview, roadmap, architecture, ADRs, implementation log
├── .yvs/standards.json           # YVS standards manifest
└── AGENTS.md                     # Repository-specific AI agent instructions
```

## Environment Variables

See [`.env.example`](.env.example). V0 requires **no secrets, API keys, or backend credentials**. Only optional `NEXT_PUBLIC_SITE_URL` is supported for canonical metadata URLs.

## Scripts

| Script                 | Purpose                                         |
| ---------------------- | ----------------------------------------------- |
| `npm run dev`          | Start Next.js development server                |
| `npm run build`        | Build production Next.js bundle                 |
| `npm run start`        | Start production server                         |
| `npm run typecheck`    | Run TypeScript compiler checks (`tsc --noEmit`) |
| `npm run lint`         | Run ESLint (`eslint .`)                         |
| `npm run format`       | Format source files with Prettier               |
| `npm run format:check` | Check formatting with Prettier                  |
| `npm run test`         | Run Vitest unit and component tests             |

## Deployment (Vercel)

FYUni V0 deploys as a standard monolithic Next.js App Router project on Vercel:

1. Connect the repository to a Vercel project (`Framework Preset: Next.js`).
2. Optionally set `NEXT_PUBLIC_SITE_URL` to the production origin (defaults automatically via `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` when deployed on Vercel).
3. Run `npm run build` / push to `main` for production deployment.

## Documentation Index

- [Product Overview](docs/FYUNI_PRODUCT_OVERVIEW.md)
- [Product Roadmap](docs/FYUNI_ROADMAP.md)
- [Technical Architecture](docs/FYUNI_ARCHITECTURE.md)
- [Architecture Decision Records](docs/decisions/)
