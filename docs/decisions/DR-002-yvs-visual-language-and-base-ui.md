# DR-002: Local YVS Visual Language v1.0 and Base UI Primitives

**Date:** 2026-12-15
**Status:** Accepted

## Context

FYUni requires a distinctive gaming-platform identity that remains compatible with Yet Vast Solutions' visual system, supports both light and dark themes, and adheres to `yvs-guidelines` v1.2.2 UI mandates.

## Decision

Implement the canonical YVS Visual Language v1.0 tokens (`#4B0084` Indigo-Violet, `#FFFF11` Yellow, light/dark neutral surfaces, `Inter`, and `JetBrains Mono`) locally in `src/app/globals.css` with Tailwind CSS v4, and implement UI primitives (`Button`, `Badge`, `Card`, `Separator`, `MobileNav` dialog) using `@base-ui/react`, `class-variance-authority`, and `lucide-react`.

## Reason

- Satisfies the YVS mandatory Tailwind CSS + Base UI requirement without mixing Radix UI and Base UI.
- Preserves zero runtime coupling to the external `yvs-guidelines` repository.
- Allows FYUni to express its gaming platform identity (widescreen bespoke cover art, catalogue codes, clear availability badges) through YVS Layer 3 expression while keeping Layer 1 foundations consistent.

## Alternatives Considered

- **Radix UI primitives:** Rejected because `yvs-guidelines` v1.2.2 standardizes on `@base-ui/react`.
- **Custom CSS Modules or third-party UI kits (MUI/Chakra):** Rejected as prohibited competing UI systems under YVS guidelines.

## Consequences

- All UI primitives live cleanly under `src/components/ui/` and can be expanded via standard shadcn/ui + Base UI patterns in V1/V2.
