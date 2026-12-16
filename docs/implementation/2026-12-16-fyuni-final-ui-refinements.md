# Implementation Record — FYUni Final UI Refinements (`2026-12-16`)

---

## Part A — Original Implementation Prompt

```markdown
# FYUni — Final UI Refinements

Implement the following changes across FYUni. Treat the attached screenshots as references for the current UI. Inspect the existing components and styles before making changes. Preserve all existing gameplay logic and functionality unless explicitly specified below.

## 1. Pandhidoku — Reveal functionality

Add a **Reveal** button to the Pandhidoku game controls.

- Place it immediately to the right of the Restart button.
- Match the existing button styling and sizing.
- Clicking Reveal must first display a confirmation dialog.
- Confirmation message: "Are you sure you want to reveal the solution? This will end your current round."
- Provide two actions: "Cancel" and "Reveal".
- Cancel closes the dialog without changing the current game.
- Reveal confirms the action, displays the completed solution and ends the current round.
- Do not silently reveal the solution on the first click.
- Ensure the revealed state is visually distinguishable from a normal completed game.
- Prevent further gameplay interaction after revealing the solution.
- Preserve the existing Restart behavior.

## 2. Pandhidoku — Region opacity control

Move the Region Opacity control to the top of the How to Play information popup.

The order inside the popup should be:

1. Region Opacity selector.
2. How to Play instructions.
3. Controls.
4. Tail Modes.

Requirements:

- Default opacity: **5x**.
- Available values: **2x, 3x, 4x, 5x, 6x, 7x, 8x, 9x, 10x**.
- Use a dropdown.
- Changing the selection must immediately update the opacity of the coloured regions on the board.
- The selected value must remain active throughout the current page session.
- Keep region boundaries clearly distinguishable using the existing white borders.
- Do not change the actual region colours, puzzle rules, or board-generation logic when changing opacity.

## 3. Remove internal Fyugo IDs from the UI

Remove identifiers such as:

- FYU-01
- FYU-07
- FYU-08
- FYU-09

These are internal catalogue identifiers and must not appear anywhere in the user-facing interface.

Check all relevant locations, including:

- Fyugo catalogue cards.
- Fyugo detail pages.
- Game headers.
- Play screens.
- Badges and metadata.
- Mobile layouts.
- Any other visible UI component.

Do not remove internal IDs from code, data models, database structures, tests, or developer documentation where they are needed for system identification. This is strictly a user-interface change.

## 4. Replace guest-play labels

In applicable Fyugo catalogue cards, remove labels such as:

- "izuzu · Guest Play"
- "Guest Play"

Replace them with a single action:

**Go izuzu**

Requirements:

- Display this as the guest-entry action.
- Do not show an additional "Guest Play" label.
- Do not duplicate guest-entry information elsewhere on the card.
- Preserve the existing guest-entry behavior.
- Do not introduce authentication or registration.

Apply consistently to all applicable Fyugos.

## 5. Standardise Fyugo title styling

All Fyugo titles must use the YVS Indigo-Violet brand colour as their border.

Apply this consistently to:

- Fyugo titles in the game header.
- Fyugo detail pages.
- Any shared title component used by individual Fyugos.

Requirements:

- Use the existing YVS Indigo-Violet design token or canonical colour `#4B0084`.
- Keep the title text itself readable and retain the existing YVS Yellow title treatment where already established.
- Use a restrained border that visually identifies the Fyugo title without making the header excessively heavy.
- Keep title alignment and information-button positioning consistent with the existing Fyugo header standard.

## 6. Quality checks

After implementation:

- Verify the Reveal confirmation and revealed state in Pandhidoku.
- Verify all nine opacity settings, including the default 5x.
- Verify that opacity changes affect region fills without affecting borders or puzzle logic.
- Search the entire user-facing UI for `FYU-` identifiers and remove remaining visible instances.
- Search for obsolete "Guest Play" labels and replace them where applicable.
- Verify the Go izuzu action works.
- Verify the title styling is consistent across all Fyugos.
- Test desktop and mobile layouts.
- Run existing tests, typecheck, lint, and production build.

Do not redesign unrelated sections or introduce new features. Keep the changes focused on these requirements.
```

---

## Part B — Initial Repository Findings

1. **Pandhidoku Controls & Info Popup (`src/components/fyugos/pandhidoku/PandhidokuConsole.tsx`, `src/lib/fyugos/pandhidoku/gameplay.ts`, `src/lib/fyugos/pandhidoku/config.ts`, `src/lib/fyugos/pandhidoku/types.ts`):**
   - Row 2 had `Restart` on the left without a `Reveal` action, and `PandhidokuBoardStatus` only supported `"playing" | "won"`.
   - `PandhidokuInstructions` rendered **Region Opacity** at the bottom (`5x`–`10x`, default `8x`) rather than at the top (`2x`–`10x`, default `5x`).
2. **Internal Fyugo IDs & Guest-Play Labels (`src/components/games/FyugoCard.tsx`, `src/app/fyugos/[slug]/page.tsx`, `src/data/fyugos.ts`):**
   - `FyugoCard.tsx` and `/fyugos/[slug]/page.tsx` both rendered `{fyugo.code}` (`FYU-01`..`FYU-09`) visibly above badges/titles.
   - `FyugoCard.tsx` rendered `{fyugo.playerMode}` (`"izuzu · Guest Play"` / `"1 or 2 Fyudees · Guest Play"`) in `CardFooter` instead of a **Go izuzu** guest-entry action.
3. **Fyugo Title Styling (`src/components/fyugos/FyugoTitleRow.tsx`, `src/app/fyugos/[slug]/page.tsx`):**
   - Neither `FyugoTitleRow` nor the `/fyugos/[slug]` detail page `<h1>` carried the YVS Indigo-Violet (`#4B0084` / `border-yetvast-indigo`) title border.

---

## Part C — Implementation Report

### Files Created
- `src/components/guest/GoIzuzuCardLink.tsx` — Compact `👻 Go izuzu` client `<Link>` component for playable Fyugo catalogue cards, calling `establishIzuzuSession()` on click and navigating directly to the Fyugo route.

### Files Modified
- `src/lib/fyugos/pandhidoku/types.ts` — Expanded `PandhidokuOpacityLevel` to `"2x" | "3x" | "4x" | "5x" | "6x" | "7x" | "8x" | "9x" | "10x"`, added `"revealed"` to `PandhidokuBoardStatus`, and added `"reveal"` to `PandhidokuPendingConfirmation["type"]`.
- `src/lib/fyugos/pandhidoku/config.ts` — Set `PANDHIDOKU_DEFAULT_OPACITY_LEVEL = "5x"` and added `2x`–`10x` entries in `PANDHIDOKU_OPACITY_LEVELS` and `OPACITY_ALPHA_BY_LEVEL` (`0.2` through `1.0`).
- `src/lib/fyugos/pandhidoku/gameplay.ts` — Added `{ type: "request-reveal" }` action and `"reveal"` handling inside `"confirm-pending"` (populating `puzzle.solution` into `placements`, clearing `manualTails`, setting `status: "revealed"` without advancing levels or locking Restart).
- `src/components/fyugos/pandhidoku/PandhidokuConsole.tsx` — Moved **Region Opacity** dropdown to the top of `PandhidokuInstructions` (1. Region Opacity selector, 2. How to Play instructions, 3. Controls, 4. Tail Modes); placed **Reveal** immediately right of **Restart** using matching `size="sm"` `variant="secondary"` styling; added the required `"Are you sure you want to reveal the solution? This will end your current round."` confirmation (`Cancel` / `Reveal`); rendered a distinct amber **Solution Revealed** banner (with `Restart` and Random `Go Again`); locked exit guard to active `"playing"` rounds; and reset timer/selection on Restart from revealed state.
- `src/components/games/FyugoCard.tsx` — Removed visible `{fyugo.code}` rendering and replaced `{fyugo.playerMode}` on GoLoc-eligible cards with `<GoIzuzuCardLink />` (`👻 Go izuzu`).
- `src/app/fyugos/[slug]/page.tsx` — Removed visible `{fyugo.code}` badge text and added restrained YVS Indigo-Violet border (`inline-block rounded-[var(--radius)] border border-yetvast-indigo px-3.5 py-1.5`) to the detail page `<h1>`.
- `src/data/fyugos.ts` — Removed `"Guest Play"` wording from playable entries' `playerMode` metadata while retaining internal `code` identifiers in the data model.
- `src/components/fyugos/FyugoTitleRow.tsx` — Added restrained YVS Indigo-Violet border (`inline-block rounded-[var(--radius)] border border-yetvast-indigo px-3.5 py-1`) around the centered `text-yetvast-yellow` `<h1>` title.
- `src/data/platform.ts`, `docs/FYUNI_PRODUCT_OVERVIEW.md`, `docs/FYUNI_ROADMAP.md`, `docs/FYUNI_ARCHITECTURE.md`, `README.md` — Updated documentation for Pandhidoku Reveal, `2x`–`10x` (`5x` default) opacity at top of How to Play, `Go izuzu` card actions, and Indigo-Violet title borders.
- `tests/pandhidoku-ui.test.tsx`, `tests/1s2d-ui.test.tsx`, `tests/ultimate-tic-tac-toe-ui.test.tsx`, `tests/games-page.test.tsx`, `tests/game-detail.test.tsx` — Updated and added tests for Reveal confirmation/revealed state/board lock/Restart, `2x`–`10x` (`5x` default) popup ordering, absence of visible `FYU-` IDs and `"Guest Play"`, `Go izuzu` card action, and `border-yetvast-indigo` on Fyugo titles.

---

## Part D — Verification

All checks were executed sequentially after the final edit (`2026-12-16`):

| Check | Command | Outcome | Notes |
| --- | --- | --- | --- |
| Code Formatting | `npm.cmd run format:check` | **Passed** | `All matched files use Prettier code style!` |
| TypeScript | `npm.cmd run typecheck` | **Passed** | `tsc --noEmit` exited `0` |
| Linter | `npm.cmd run lint` | **Passed** | `eslint .` exited `0` (`0` errors, `0` warnings) |
| Unit & UI Tests | `npm.cmd test` (`vitest run`) | **Passed** | **14 test files passed, 70 tests passed** |
| Production Build | `npm.cmd run build` (`next build`) | **Passed** | Compiled and generated static/SSG/dynamic routes cleanly (`18/18` static pages) |

---

## Part E — Remaining Work

- None for this refinement pass; V0.1 non-persistence and V1/V2 boundaries remain unchanged.
