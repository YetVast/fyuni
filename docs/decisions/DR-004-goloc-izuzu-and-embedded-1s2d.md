# DR-004: GoLoc Eligibility, izuzu Guest Sessions, and Embedded 1s2d Architecture

**Date:** 2026-12-15
**Status:** Accepted

## Context

FYUni V0.1 evolves the public showcase platform into its first playable release by introducing **GoLoc** discovery filtering, unauthenticated **izuzu** guest entry, and the first embedded playable Fyugo (**1s2d — Decode the Code**), while continuing to defer Yet Vast Auth, backend databases, and a generic multi-game runtime engine.

## Decisions

1. **Authoritative GoLoc Eligibility (`src/data/fyugos.ts` & `src/types/fyugo.ts`):**
   - Extend `FyugoSchema` with `executionMode` (`"embedded" | "external" | "showcase"`) and optional `playableRoute`, validated with `.superRefine`.
   - Define `isGoLocEligible` as the single authoritative check (`status === "playable" && executionMode === "embedded"`), completely independent of `featured`.
2. **Session-Only `izuzu` Guest Identity (`src/lib/guest-session.ts`):**
   - Represent guest play using `window.sessionStorage` (`persistenceScope: "session-only"`) with a generated anonymous `sessionId` (`crypto.randomUUID` / `crypto.getRandomValues`) and display identity `"izuzu"`.
   - Avoid `localStorage` persistence or login-like UI patterns so ephemeral guest sessions remain clearly separated from future V2 `Fyudee` accounts.
3. **Decoupled `1s2d` Gameplay Engine (`src/lib/fyugos/1s2d/`) & Embedded Route (`/fyugos/1s2d`):**
   - Implement `1s2d` at `/fyugos/1s2d` while preserving `/games` (`Explore Fyugos`) and `/games/[slug]` detail routes.
   - Isolate code generation (rejection-sampled Web Crypto Fisher-Yates), input validation, S/D scoring, and round state reducer from React presentation components.
   - Initialize round secrets strictly client-side on mount and project state through `getPublicRoundSnapshot`, withholding `secretCode` from UI components until `status === "won"`.

## Reason

- Prevents misrouting showcase entries to non-existent playable routes and prevents `featured` curation from drifting out of sync with actual playability.
- Delivers zero-friction guest play with zero backend or credential footprint.
- Keeps `1s2d` core gameplay rules deterministic, pure, and thoroughly unit-testable without prematurely engineering a speculative generic runtime abstraction.

## Alternatives Considered

- **Using the existing `featured` flag for GoLoc:** Rejected because `featured` reflects editorial curation rather than embedded playability.
- **Storing `izuzu` guest sessions in `localStorage`:** Rejected to avoid blurring session-only guest identity with persistent V2 player accounts.
- **Server-side round sessions for `1s2d`:** Rejected as unnecessary backend complexity for an unauthenticated casual V0.1 puzzle.

## Consequences

- Future embedded playable Fyugos can join GoLoc simply by implementing their embedded route and updating their catalogue entry to `status: "playable"`, `executionMode: "embedded"`, and `playableRoute`.
- The pure `1s2d` engine can later plug into a V1 shared runtime wrapper or V2 score reporting endpoint without rewriting puzzle mechanics.
