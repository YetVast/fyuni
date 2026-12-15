# DR-001: V0 Static Catalogue and Zero Runtime Database

**Date:** 2026-12-15
**Status:** Accepted

## Context

FYUni V0 is a public-facing gaming platform foundation showcasing six initial Fyugos without user authentication, player profiles, or score persistence.

## Decision

Store the V0 Fyugo catalogue as typed, Zod-validated local application data in `src/data/fyugos.ts` and serve bespoke cover artwork as static assets from `public/images/fyugos/`. Do not provision Cloud Firestore, Firebase Storage, or a CMS in V0.

## Reason

- Avoids speculative cloud infrastructure and database operational overhead for six static showcase entries (YVS Simplicity and Free-First principles).
- Enforces schema integrity at build/test time via Zod (`src/types/fyugo.ts`).
- Keeps presentation components decoupled behind read helpers (`getAllFyugos`, `getFyugoBySlug`, `filterFyugosByCategory`), enabling seamless backend/manifest integration in V1/V2.

## Alternatives Considered

- **Cloud Firestore + Firebase Storage:** Rejected for V0 as premature infrastructure for static showcase data; reserved for V2 player persistence and future dynamic catalogues.
- **Markdown/Headless CMS:** Rejected to avoid extra dependencies and synchronization complexity.

## Consequences

- Adding or updating V0 showcase Fyugos is a typed code change validated by Vitest and TypeScript.
- Documented as an intentional V0 exception in `.yvs/standards.json`.
