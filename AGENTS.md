# AI Agent Instructions — FYUni

## Identity and Hierarchy

**FYUni** is the digital gaming platform product developed by **Yet Vast Solutions (YVS)** within the broader **FYUniverse** gaming ecosystem.

This repository follows `yvs-guidelines` **v1.2.2** as recorded in [`.yvs/standards.json`](.yvs/standards.json).

- **Do NOT** import `yvs-guidelines` as a runtime dependency or fetch it at runtime.
- **Do NOT** modify the external `yvs-guidelines` repository from FYUni product work.
- **Do NOT** conflate **FYUni** (digital gaming platform) with **FYUniverse** (broader ecosystem, including future online and offline experiences).
- **Do NOT** merge **FYUni**, **Fyuno Dev** (future developer app), or **Fyuniloc** (existing local prototype).

## Product Terminology

Always use canonical terms accurately:

- **FYUni**: Digital gaming platform
- **Fyugo**: Individual game or interactive experience
- **Fyudee**: Player
- **Fyudev**: Game creator/developer
- **Fyuno Dev**: Future developer application
- **Fyuniloc**: Existing local development/runtime prototype
- **FYUniverse**: Broader gaming ecosystem

## V0 Engineering Boundaries

1. **Public Showcase Only (V0):** Initial Fyugos are showcase entries (`status: "coming-soon"`). Never create fake gameplay, fake scores, or fake play states.
2. **No Auth or Database in V0:** Do not add Firebase Auth, Yet Vast Auth, Firestore, or user persistence until V1/V2 work begins explicitly.
3. **Single Source of Truth:** All Fyugo catalogue entries live in `src/data/fyugos.ts` and are validated with Zod (`src/types/fyugo.ts`).
4. **Canonical Visual Language:** Use the semantic CSS variables in `src/app/globals.css` (`#4B0084` Indigo-Violet, `#FFFF11` Yellow, neutral surfaces), `Inter`, `JetBrains Mono`, Tailwind CSS v4, `@base-ui/react`, and `lucide-react`.
5. **Server Components by Default:** Keep App Router pages and static sections as Server Components. Restrict `"use client"` to interactive leaf components (`FyugoExplorer`, `ThemeToggle`, `MobileNav`, `Button`).
6. **Evidence Before Invention:** Never invent playable claims, partner names, physical events, email addresses, or social URLs.

## Verification

Run after changes:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```
