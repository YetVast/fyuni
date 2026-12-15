# DR-003: Defer Authentication and Shared Game Execution Runtime Beyond V0

**Date:** 2026-12-15
**Status:** Accepted

## Context

FYUni's long-term vision includes playable browser games inside a shared runtime (V1) and Yet Vast Auth player identity with score/achievement persistence (V2), alongside future Fyudev publishing via Fyuno Dev.

## Decision

Keep V0 strictly scoped to public discovery, category browsing, and showcase detail pages. Mark all six default Fyugos as `"coming-soon"`, render disabled non-interactive placeholders for V1 play actions and V2 Fyudee sign-in, and do not implement authentication routes, runtime game engines, or Fyuniloc integration in V0.

## Reason

- Prevents misrepresenting showcase entries as playable games.
- Avoids premature speculative engine abstractions or auth/session complexity before V1 gameplay requirements are finalized.
- Maintains a clean separation between FYUni (platform), Fyuno Dev (future creator app), and Fyuniloc (local prototype).

## Alternatives Considered

- **Stubbing mini-games or fake login screens:** Rejected because V0 explicitly prohibits fake play functionality and premature auth flows.

## Consequences

- V1 can introduce the shared game runtime and switch verified games to `status: "playable"` cleanly on top of `src/types/fyugo.ts`.
- V2 can integrate central Yet Vast Auth without refactoring V0 discovery routes.
