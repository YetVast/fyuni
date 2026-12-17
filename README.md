# FYUni

**FYUni** is the unified digital Fyugo platform within **FYUniverse**, built by **Yet Vast Solutions (YVS)** so visitors can discover curated **Fyugos** and launch embedded playable experiences directly in the browser without login barriers.

## Status

**V1 — Optional Yet Vast Auth (`Fyudee`) + `izuzu` Guest Play & Embedded Fyugos (`1s2d`, `Ultimate Tic-Tac-Toe`, & `Pandhidoku`)**

- **Homepage (`/`):** Introduces **FYUniverse** (`Welcome to FYUniverse`) with dedicated SEO metadata (`FYUniverse | Explore Interactive Fyugos on FYUni`) and directs visitors into **Explore Fyugos** (`/fyugos`) and **About FYUni** (`/about`).
- **Optional Yet Vast Auth (`Fyudee`):** Integrates `@yetvast/auth@^0.3.2` (`createYetVastAuthClient` with registry-backed discovery, PKCE `S256`, Google persistent identity, JWKS verification, and FYUni-owned host-bound HTTP-only `fyuni_session` cookies) via `/api/auth/authorize`, `/api/auth/callback`, `/api/auth/session`, and `/api/auth/logout`.
- **izuzu Guest Experience:** Remains a first-class, zero-login experience (`Go as izuzu` — _"No login needed, just go and have fun."_) using lightweight, session-only browser identifiers (`sessionStorage`). Signing in is never required to browse or play any available Fyugo.
- **GoLoc** surfaces embedded, playable Fyugos inside FYUni on `/fyugos`.
- **1s2d — Decode the Code** (`/fyugos/1s2d`) is the first playable GoLoc Fyugo (`4–6` digit levels plus `7`-letter **God Mode**) with futuristic four-digit slot-machine catalogue artwork.
- **Ultimate Tic-Tac-Toe — The Ultimate Strategy Challenge** (`/fyugos/ultimate-tic-tac-toe`) is the second playable GoLoc Fyugo with **1 Fyudee** (vs alpha-beta AI `O`) and **2 Fyudees** (local pass-and-play with **Meet the Fyudees** name entry) across nine interlocking 3×3 boards.
- **Pandhidoku — The Pig Logic Puzzle** (`/fyugos/pandhidoku`) is the third playable GoLoc Fyugo with **Levels** (49 deterministic levels from `5×5` to `11×11`) and **Random** (`7×7`–`11×11`), gesture controls (tap tail / long-press pig / double-tap clear), `Manual` (default) / `Automatic` / `I'm Pro` tail modes, Info-popup **Region Opacity** (`2x`–`10x`, default `5x`), confirmed **Reveal**, ~25% thicker dark mascot/tail outlines, a standardized 11-color region palette, and purely in-memory progression without persistence.
- Six showcase Fyugos remain **Coming Soon** ahead of future platform releases.

## YVS Guidelines

This repository follows `yvs-guidelines` **v1.2.2** as recorded in [`.yvs/standards.json`](.yvs/standards.json). Standards are implemented locally inside the repository with zero runtime dependency on `yvs-guidelines`.

## Tech Stack

| Layer              | Technology                                                       | Classification / Notes                                     |
| ------------------ | ---------------------------------------------------------------- | ---------------------------------------------------------- |
| Language           | TypeScript (`strict`, `noUncheckedIndexedAccess`)                | YVS Mandatory                                              |
| Frontend           | React 19 / Next.js App Router                                    | YVS Mandatory / Default                                    |
| Styling            | Tailwind CSS v4 + YVS Visual Language v1.0 tokens                | YVS Mandatory                                              |
| UI Components      | Local shadcn/ui pattern on `@base-ui/react`                      | YVS Default (Base UI primitive)                            |
| Icons              | `lucide-react`                                                   | YVS Default                                                |
| Validation         | `zod`                                                            | YVS Default                                                |
| Authentication     | Optional Yet Vast Auth (`@yetvast/auth@^0.3.2`) + `izuzu` guests | Host-bound `fyuni_session` (V1)                            |
| Database / Storage | Server-only Firebase Admin (`firebase-admin`) + static assets    | Cloud Firestore (`fyuniverse-ff341`, provisioning pending) |
| Hosting            | Vercel                                                           | YVS Default                                                |
| Testing            | Vitest + React Testing Library                                   | YVS Default                                                |

### Exceptions from YVS Defaults

See [`.yvs/standards.json`](.yvs/standards.json) and [`docs/decisions/`](docs/decisions/):

- **Database & Storage:** Static catalogue entries remain typed in `src/data/fyugos.ts` and artwork in `public/images/fyugos/`. Authenticated **Fyudee** personal statistics (`fyudeegostats`) and gameplay history (`fyudeegohistory`) use server-side Cloud Firestore via `firebase-admin` (target project `fyuniverse-ff341`, Standard Edition; live provisioning pending). Direct browser Firestore access is denied by `firestore.rules`.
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

Open [http://localhost:3000](http://localhost:3000) to view the FYUni application, [http://localhost:3000/fyugos](http://localhost:3000/fyugos) to browse **Explore Fyugos**, [http://localhost:3000/fyugos/1s2d](http://localhost:3000/fyugos/1s2d) to play **1s2d — Decode the Code**, [http://localhost:3000/fyugos/ultimate-tic-tac-toe](http://localhost:3000/fyugos/ultimate-tic-tac-toe) to play **Ultimate Tic-Tac-Toe**, or [http://localhost:3000/fyugos/pandhidoku](http://localhost:3000/fyugos/pandhidoku) to play **Pandhidoku**.

> Note for Windows PowerShell when script execution policy is restricted: invoke `npm.cmd` (e.g., `npm.cmd run dev`).

## Project Structure

```text
├── src/
│   ├── app/
│   │   ├── about/page.tsx         # About FYUni, FYUniverse context, terminology & roadmap
│   │   ├── fyugos/page.tsx        # Explore Fyugos + GoLoc & search discovery
│   │   ├── fyugos/[slug]/page.tsx # Reusable Fyugo detail experience
│   │   ├── fyugos/1s2d/page.tsx   # Embedded playable route for 1s2d — Decode the Code
│   │   ├── fyugos/ultimate-tic-tac-toe/page.tsx # Embedded playable route for Ultimate Tic-Tac-Toe
│   │   ├── fyugos/pandhidoku/page.tsx # Embedded playable route for Pandhidoku
│   │   ├── games/page.tsx         # Redirects legacy /games to /fyugos
│   │   ├── games/[slug]/page.tsx  # Redirects legacy /games/[slug] to /fyugos equivalents
│   │   ├── globals.css            # YVS Visual Language v1.0 light/dark CSS variables
│   │   ├── layout.tsx             # Root layout, Inter/JetBrains Mono fonts, theme bootstrap
│   │   ├── not-found.tsx          # Custom 404 page
│   │   ├── page.tsx               # Welcome to FYUniverse homepage
│   │   ├── robots.ts              # Robots metadata route
│   │   └── sitemap.ts             # XML sitemap metadata route
│   ├── components/
│   │   ├── brand/                 # FyuniMark SVG emblem
│   │   ├── fyugos/                # Shared FyugoTitleRow + FyugoExitGuard + 1s2d/ + ultimate-tic-tac-toe/ + pandhidoku/
│   │   ├── games/                 # FyugoCard, FyugoExplorer (GoLoc), FyugoStatusBadge
│   │   ├── guest/                 # GoIzuzuButton, useIzuzuSession
│   │   ├── layout/                # SiteHeader, MobileNav, ThemeToggle, SiteFooter
│   │   └── ui/                    # Base UI + CVA primitives (Button, Badge, Card, Separator)
│   ├── data/
│   │   ├── fyugos.ts              # Single source of truth for the catalogue & GoLoc selector
│   │   └── platform.ts            # Platform copy, terminology, and roadmap definitions
│   ├── lib/
│   │   ├── fyugos/1s2d/           # Pure 1s2d config, code generator, S/D scoring, validation & state
│   │   ├── fyugos/ultimate-tic-tac-toe/ # Pure rules engine & alpha-beta AI
│   │   ├── fyugos/pandhidoku/     # Pure Pandhidoku solution/region generators, MRV solver & reducer
│   │   ├── fyugo-metadata.ts      # Shared per-Fyugo SEO metadata builder
│   │   ├── guest-session.ts       # Lightweight session-only izuzu identity management
│   │   ├── site.ts                # Safe metadataBase & canonical origin resolution
│   │   └── utils.ts               # Tailwind class merging helper
│   └── types/
│       └── fyugo.ts               # Zod schemas (including executionMode & GoLoc refinements)
├── public/images/fyugos/          # 16:9 cover artwork for 1s2d and showcase Fyugos
├── tests/                         # Vitest unit, gameplay engine, and React component tests
├── docs/                          # Product overview, roadmap, architecture, ADRs, implementation logs
├── .yvs/standards.json            # YVS standards manifest
└── AGENTS.md                      # Repository-specific AI agent instructions
```

## Environment Variables

See [`.env.example`](.env.example).

- `NEXT_PUBLIC_SITE_URL` / `NEXT_PUBLIC_APP_ORIGIN`: Canonical origin of the FYUni deployment (`http://localhost:3000` locally, or `https://<canonical-fyuni-origin>` in production) used for SEO metadata and Yet Vast Auth application discovery.
- `YETVAST_AUTH_ORIGIN`: Central Yet Vast Auth authority origin (`https://auth.yetvast.com`).
- `FYUNI_SESSION_SECRET`: Server-only secret (minimum 32 characters) used to sign FYUni's host-bound `fyuni_session` HTTP-only JWT cookie.
- `YETVAST_AUTH_CLIENT_SECRET` (optional): Confidential consumer secret if provisioned in Yet Vast Auth `appadmin`.
- `NPM_TOKEN`: Build-time/CI GitHub Packages token with `read:packages` scope used by `.npmrc` to install `@yetvast/auth`. Never commit tokens or expose them to browser bundles.
- `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`: Server-only Firebase Admin SDK service-account credentials for the **FYUniverse** (`fyuniverse-ff341`) Cloud Firestore Standard Edition database (never prefix with `NEXT_PUBLIC_*`). Format `FIREBASE_PRIVATE_KEY` with `\n` line breaks when storing in single-line env files.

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

FYUni deploys as a standard monolithic Next.js App Router project on Vercel:

1. Connect the repository to a Vercel project (`Framework Preset: Next.js`).
2. Configure environment variables in Vercel Project Settings: `NPM_TOKEN` (`read:packages` for `@yetvast/auth` installation), `NEXT_PUBLIC_SITE_URL` (canonical FYUni origin), `YETVAST_AUTH_ORIGIN=https://auth.yetvast.com`, `FYUNI_SESSION_SECRET` (32+ char random secret), and optional `YETVAST_AUTH_CLIENT_SECRET`.
3. Ensure FYUni is registered and approved in the Yet Vast Auth Application List with callback `https://<canonical-fyuni-origin>/api/auth/callback` before enabling live **Fyudee** sign-in.
4. Run `npm run build` / push to `main` for production deployment.

## Documentation Index

- [Product Overview](docs/FYUNI_PRODUCT_OVERVIEW.md)
- [Product Roadmap](docs/FYUNI_ROADMAP.md)
- [Technical Architecture](docs/FYUNI_ARCHITECTURE.md)
- [Architecture Decision Records](docs/decisions/)
