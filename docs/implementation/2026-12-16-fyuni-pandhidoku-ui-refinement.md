# Implementation Record: Pandhidoku UI Refinement and Gameplay Interaction Update

**Date:** 2026-12-16
**Repository:** `YetVastSolutions/fyuni`
**YVS Guidelines Version:** `1.2.2`
**Implementation Status:** Implemented & Verified

---

## Part A — Original Implementation Prompt

The complete, verbatim original prompt supplied for this task is preserved below:

`````markdown
# FYUni — Pandhidoku UI Refinement and Gameplay Interaction Update

Implement the following changes to the existing Pandhidoku Fyugo.

This is a refinement of the existing implementation, not a rebuild. Preserve the current puzzle-generation engine, valid puzzle rules, 49-level progression, random mode, timer logic, and catalogue integration unless explicitly changed below.

Inspect the existing implementation first. Follow AGENTS.md, YVS development standards, existing FYUni architecture, and current component conventions.

Use the supplied mobile screenshots as visual references for the current implementation and the problems being addressed.

## 1. Remove row and column highlighting

Currently, selecting a cell highlights its entire row and column with white or pale overlays.

Remove this behavior completely.

The row and column highlighting is visually confusing because it competes with the coloured region boundaries.

### New behavior

- Do not apply any background overlay to the selected cell's entire row.
- Do not apply any background overlay to the selected cell's entire column.
- Preserve the existing region colours.
- Preserve the clear white region boundary lines.
- The selected cell should have a distinct pink outline or border.
- Replace the existing small dots around the selected cell with a small curled pig-tail symbol.

### Pig-tail markers

Use a small, recognizable curled pig-tail icon or SVG.

Requirements:
- The tail should be recognizable as a pig's curled tail, not a generic dot.
- Use tail-only artwork, not the entire pig mascot.
- Keep it small and centered inside the relevant cell.
- Use a consistent pink accent.
- Do not obscure region boundaries.
- Do not use ordinary circles or dots as substitutes.

The tail must be visually distinguishable from an actual pig placement.

---

## 2. Standardize gameplay mode terminology

Replace the following terminology everywhere in the Pandhidoku interface:

| Existing | New |
|---|---|
| Ascending Levels | Levels |
| Random Grid | Random |

Apply this consistently to:
- Mode selection screen.
- Gameplay mode selector.
- Gameplay header.
- Dropdown labels.
- Buttons.
- Progress indicators.
- Instructions.
- Success screens.
- Tooltips.
- Accessibility labels.
- Relevant product documentation.

Do not change the underlying functionality.

### Levels

The existing 49-level progression remains unchanged:
- 5×5: seven levels.
- 6×6: seven levels.
- 7×7: seven levels.
- 8×8: seven levels.
- 9×9: seven levels.
- 10×10: seven levels.
- 11×11: seven levels.

### Random

The existing Random mode remains unchanged:
- 7×7 through 11×11.
- Player chooses a grid size.
- Go and Go Again generate new puzzles.

---

## 3. Simplify the mode and progress row

Remove unnecessary grid-size and round indicators from the mode row.

Specifically:
- Remove the separate 5×5, 6×6, etc. badge beside the Levels label.
- Remove the Round X / 7 badge.
- Do not duplicate information already shown elsewhere.

### Required row structure

The row must contain exactly these three logical elements:

1. Back arrow + Modes.
2. Levels / Random selector.
3. Current level indicator.

Example:

`← Modes     [Levels ▼]     Level 3 / 49`

For Random mode:

`← Modes     [Random ▼]     Random`

Requirements:
- Keep all elements vertically centered.
- Keep spacing consistent.
- On mobile, allow responsive wrapping only when necessary.
- Do not let controls overflow horizontally.
- The current level indicator is only relevant in Levels mode.

Do not add separate grid-size or round labels to this row.

---

## 4. Replace the current game controls row

The current implementation has separate Pigs text, grid-size selector, Modes button, Restart button, and timer information distributed across multiple rows.

Simplify this.

### Required gameplay control row

Display the following elements in one row:

1. Restart button.
2. Countdown timer.
3. Pig count icon and count.
4. Tail-mode dropdown.

All elements must be vertically centered and aligned.

Suggested visual structure:

`[↻ Restart]       00:45       🐷 3/5       [〰 ▼]`

Adapt spacing responsively for mobile.

### Restart behavior

Restart must:
- Clear every placed pig.
- Clear every manually marked tail.
- Reset the timer to its initial countdown value.
- Preserve the current puzzle.
- Preserve the current region layout.
- Preserve the current hidden solution.
- Preserve the current level or selected Random grid size.

**Important:** Restart must NOT generate a new puzzle or change the grid pattern.

For Levels mode, restarting must remain on the same level.

For Random mode, restarting must retain the same generated puzzle.

Do not confuse Restart with Go Again.

Go Again continues to generate a fresh puzzle in Random mode after completion.

### Timer

Display only the timer value.

Do not show the word "Time".

Example:

`09:42`

Implement countdown presentation rather than the current count-up presentation.

Requirements:
- Start the countdown on the first valid gameplay interaction.
- Pause or stop it when the puzzle is successfully completed.
- Restart restores the initial countdown value.
- Go Again starts a fresh countdown.
- Do not display additional timer labels or explanatory text.
- Ensure timer cleanup and prevent duplicate intervals.

Inspect the existing timer configuration before changing it. Do not invent a new time limit if the project already defines one. If no countdown duration is configured, identify that missing product parameter rather than silently introducing inconsistent limits.

### Pig count

Remove the word "Pigs".

Display only:
- Small pig-face icon.
- Current count / total count.

Examples:

`🐷 3/5`

`🐷 6/11`

The count must update immediately after a valid placement or removal.

---

## 5. Add the tail-mode dropdown

Replace the current tail-related controls with a compact dropdown.

The dropdown trigger must display a curled pig-tail icon and a dropdown indicator.

Do not use a text-heavy button.

On click, display exactly three options:

1. Automatic
2. Manual
3. I'm Pro

The selected mode should be visually identifiable.

### Mode A — Automatic

The system automatically calculates cells where a pig cannot legally be placed based on the current board state.

Display a small curled pig-tail marker in those cells.

Requirements:
- Recalculate after each valid pig placement or removal.
- Only mark cells that are logically invalid under the current puzzle rules.
- Do not mark cells that are merely less likely to contain a pig.
- Do not reveal the hidden solution.
- Do not mark the selected cell itself.
- Remove outdated markers immediately when the board state changes.

Automatic mode is the default.

### Mode B — Manual

The player controls tail markers.

Interaction:
- Single tap on an empty cell toggles a tail marker.
- A second single tap removes that marker.
- Long press on an empty cell places a pig.
- Double tap clears the cell.

Manual tail markers are user annotations only.

They must not affect puzzle validation or the hidden solution.

Do not automatically calculate or draw tail markers in Manual mode.

### Mode C — I'm Pro

This is the advanced mode.

Requirements:
- Do not display automatically generated tail markers.
- Do not draw manually generated tail markers.
- Hide all tail markers from the board.
- Keep pig placement and removal functional.
- Keep all puzzle rules and validation unchanged.

Selecting I'm Pro must clear or hide existing tail annotations without changing placed pigs.

When switching back to Manual, do not unexpectedly restore old manual annotations unless the existing interaction state explicitly supports that behavior. Prefer clearing them when entering I'm Pro.

### Mode switching

Switching between tail modes must never:
- Reset the puzzle.
- Remove placed pigs.
- Change the hidden solution.
- Reset the current level.
- Change the timer.

Only tail display and annotation behavior should change.

---

## 6. Redesign cell interaction

Remove the current separate Remove Pig button.

The board itself must handle all interactions.

### Interaction mapping

| User interaction | Action |
|---|---|
| Single tap | Mark or toggle a pig tail |
| Long press | Place a pig |
| Double tap | Clear the cell |

These interactions must work on mobile touchscreens and desktop pointer devices.

### Single tap — Tail

- In Automatic mode, tail markers are system-generated and cannot be manually edited.
- In Manual mode, single tap toggles a manual tail.
- In I'm Pro mode, no tail is displayed or drawn.

### Long press — Pig

A long press on an empty cell attempts to place a pig.

Before placing:
- Validate row constraints.
- Validate column constraints.
- Validate region constraints.
- Validate horizontal, vertical, and diagonal adjacency.

If invalid, reject the placement and provide concise feedback.

If valid:
- Place the pig mascot.
- Update pig count.
- Recalculate Automatic tail markers.
- Check puzzle completion.

A long press on an already occupied cell must not accidentally place another pig.

### Double tap — Clear

Double tapping a cell clears its current annotation or placement.

Requirements:
- If the cell contains a pig, remove the pig.
- If the cell contains a manual tail, remove the tail.
- If the cell is empty, do nothing.
- Recalculate Automatic tail markers when a pig is removed.
- Update pig count.
- Re-evaluate board state.

### Important technical interaction detail

Single tap, double tap, and long press must not trigger one another accidentally.

Implement reliable pointer/touch gesture handling.

A single tap must be delayed briefly until the double-tap detection window expires. If a second tap occurs within that window, cancel the pending single-tap action and execute the double-tap action instead.

A long press must cancel the pending single-tap action.

Prevent:
- A long press also placing a tail.
- A double tap also toggling a tail.
- A pig placement accidentally clearing the cell.
- Browser text selection or context menus interfering with gestures.
- Duplicate events caused by both touch and pointer handlers.

Use accessible alternatives for keyboard users:
- Enter/Space to place a pig on a focused empty cell.
- An appropriate keyboard action to toggle a manual tail.
- Delete/Backspace to clear a cell.

Provide accessible labels and focus states.

---

## 7. Update the gameplay instruction note

Remove the existing instruction:

"Select a cell to place a pig. Select a placed pig again to remove it."

Remove the separate Remove Pig button.

Replace the instruction with:

"Tap to mark a tail · Long press to place a pig · Double tap to clear"

This instruction must be concise and responsive.

It should not become a large separate card that consumes unnecessary mobile screen space.

The Info dropdown should also explain the three interactions.

Include the tail modes:
- Automatic: system marks cells where pigs cannot be placed.
- Manual: mark your own cells.
- I'm Pro: no tail hints or annotations.

---

## 8. Standardize the region color palette

This is an important visual change.

The existing region colors are inconsistent and visually muddy. Replace them with a standardized palette of exactly eleven colors.

Use the colors in the following priority order:

1. Red
2. Blue
3. Green
4. Yellow
5. Pink
6. Orange
7. Grey
8. White
9. Purple
10. Light Blue
11. Black

Use these eleven colors as the region palette, in this exact order.

Suggested palette tokens:

| Priority | Color | Hex |
|---|---|---|
| 1 | Red | `#EF4444` |
| 2 | Blue | `#2563EB` |
| 3 | Green | `#16A34A` |
| 4 | Yellow | `#EAB308` |
| 5 | Pink | `#EC4899` |
| 6 | Orange | `#F97316` |
| 7 | Grey | `#6B7280` |
| 8 | White | `#F3F4F6` |
| 9 | Purple | `#9333EA` |
| 10 | Light Blue | `#38BDF8` |
| 11 | Black | `#171717` |

These are the region fill colors, not replacements for the entire FYUni brand palette.

### Color application rules

- Assign region colors according to the specified priority order.
- Region 1 receives Red.
- Region 2 receives Blue.
- Region 3 receives Green.
- Continue in order.
- For boards containing more than eleven regions, cycle through the same palette in the same order.
- Do not introduce additional region colors.
- Do not randomly assign colors on each render.
- A given region must retain its assigned color throughout a puzzle.

### Opacity and visibility

Use high-opacity region fills.

The region colors must be clearly visible, not barely tinted backgrounds.

Use a consistent strong fill opacity. Prefer approximately 75–85% visual opacity, adjusted where necessary to maintain legibility.

Do not apply white row or column overlays.

### Region boundaries

Use clear, bright white dividing lines between regions.

Requirements:
- Strongly distinguish adjacent regions.
- Maintain consistent boundary thickness.
- Avoid making internal cell borders stronger than region boundaries.
- Preserve square cell geometry.
- Ensure region outlines remain visible against every palette color.

### Cell content contrast

- Pig mascots must remain visible against every region color.
- Tail icons must remain visible.
- Selected-cell outlines must remain visible.
- Ensure the white region color does not erase the white boundary lines; use an appropriate subtle inner border or contrast treatment where needed.
- Ensure the black region remains distinguishable from the dark page background.

Do not use region fill colors for unrelated interface elements merely to make the UI colorful.

Keep the rest of FYUni's dark visual identity and established semantic tokens intact.

---

## 9. Responsive mobile layout

Prioritize mobile usability because the puzzle board is the primary interaction surface.

The gameplay layout should be compact.

Requirements:
- No horizontal page scrolling.
- Board remains centered.
- All cells remain square.
- Board fits the available viewport width.
- Control row wraps cleanly when necessary.
- Buttons remain touch-friendly.
- Pig and tail symbols remain recognizable at small sizes.
- No oversized instruction cards.
- Avoid unnecessary vertical gaps.
- Keep the footer from visually competing with the board.

For 11×11, preserve clear region boundaries and sufficient cell size.

Do not sacrifice board usability to fit unnecessary text or controls.

---

## 10. Preserve existing functionality

Do not break or remove:
- Levels progression.
- Seven rounds per grid size.
- 49 total levels.
- Random mode.
- Puzzle generation.
- Region generation.
- Unique solution validation.
- Pig placement constraints.
- Puzzle completion detection.
- Success state.
- Go Again.
- No-persistence behavior.
- GoLoc catalogue integration.
- Existing FYUni navigation and theme behavior.

Restart and Go Again must remain separate actions with the different behaviors defined above.

Do not introduce authentication, database storage, localStorage, sessionStorage, or any persistence mechanism.

---

## 11. Testing requirements

### Interaction tests
- Single tap toggles a manual tail.
- Long press places a pig.
- Double tap clears a pig.
- Double tap clears a manual tail.
- Single tap does not fire when a double tap is detected.
- Long press does not also trigger single tap.
- Touch and pointer events do not cause duplicate actions.
- Keyboard interactions work.

### Tail-mode tests
- Automatic mode calculates invalid cells.
- Automatic mode recalculates after placement and removal.
- Manual mode supports user annotations.
- I'm Pro hides all tails.
- Switching modes does not change puzzle state.
- Tail annotations never reveal the hidden solution.

### Restart tests
- Restart removes placed pigs.
- Restart removes manual tails.
- Restart preserves the same region layout.
- Restart preserves the same hidden solution.
- Restart resets the countdown.
- Restart does not advance the level.
- Restart does not generate a new Random puzzle.

### Color tests
- Eleven exact palette values.
- Correct priority order.
- Stable region-to-color assignment.
- Cycling after eleven regions.
- High-opacity region fills.
- Clear white boundaries.
- No row or column overlay.

### UI tests
- Terminology is Levels and Random everywhere.
- No Ascending Levels label remains.
- No Random Grid label remains.
- No separate grid-size badge beside the mode.
- No Round X / 7 badge.
- Required control row is present.
- No Pigs text label.
- No Time text label.
- No Remove Pig button.
- Instruction note matches the new gestures.
- Mobile and desktop layouts work.

Run all existing tests, typecheck, lint, formatting checks, and production build.

---

## 12. Documentation

Update relevant Pandhidoku documentation and the dated implementation record.

Document:
- Levels and Random terminology.
- Restart versus Go Again behavior.
- Automatic, Manual, and I'm Pro tail modes.
- Single tap, long press, and double tap interactions.
- Countdown timer behavior.
- Standardized eleven-color region palette.

Do not modify central YVS standards.

## Final acceptance criteria

The finished Pandhidoku interface should have:

1. No row or column background highlighting.
2. Curled pig-tail markers instead of dots.
3. Only Levels and Random terminology.
4. Simplified mode row: Modes, selector, current level.
5. One compact gameplay control row.
6. Restart that clears the current board without regenerating it.
7. Countdown displayed without a Time label.
8. Pig icon and count without a Pigs label.
9. Tail-mode dropdown with Automatic, Manual, and I'm Pro.
10. Single tap for tail, long press for pig, double tap to clear.
11. No separate Remove Pig button.
12. Concise gesture instructions.
13. Exactly eleven standardized region colors in priority order.
14. High-opacity fills and clear white region boundaries.
15. Fully responsive mobile gameplay.
16. All existing puzzle and progression functionality preserved.

**Design objective:** Make the board visually clear and the interactions intuitive. The coloured regions should be immediately distinguishable, pig tails should act as subtle logical markers, and the controls should occupy minimal space so the puzzle board remains the center of the experience.
`````

### Supplementary Clarification (User Decision on Timer Parameter)
- No countdown duration or time limit was configured anywhere in the repository (`src/lib/fyugos/pandhidoku/config.ts`, `src/lib/fyugos/1s2d/config.ts`, or product documentation).
- Rather than inventing an unconfigured time limit, the missing parameter was surfaced to the user, who confirmed:
  - **Timer duration:** Keep count-up timer from `00:00` (no time limit, just hide the `"Time"` label).
  - **Expiry behavior:** Not applicable because count-up timer with no time limit is retained.

### Scope & Acceptance Summary
1. Remove row/column/region background wash overlays and dots; replace dots with a custom curled pig-tail SVG (`PigTailMark`) and keep a distinct pink outline on the selected cell.
2. Standardize mode naming from `Ascending Levels` / `Random Grid` to `Levels` / `Random` across UI, metadata, and product docs.
3. Replace the multi-line gameplay header with a 3-element Mode & Progress Row (`← Modes`, `[Levels ▼]`/`[Random ▼]`, `Level X / 49` or `Random`) and a 4-element Control Row (`Restart`, bare `00:00` timer, `🐷 k/N` count, curled-tail dropdown for `Automatic`, `Manual`, and `I'm Pro`).
4. Replace click-to-toggle + `Remove Pig` button with collision-free pointer/touch gestures (single tap = tail, long press = pig, double tap = clear) plus keyboard equivalents (`Enter`/`Space`, `t`/`m`, `Delete`/`Backspace`).
5. Make `Restart` clear pigs, manual tails, and reset timer while preserving the exact active puzzle, layout, and level/Random size (distinct from `Go Again`).
6. Standardize the 11-color region palette in exact priority order (`Red` through `Black`), high-opacity fills (~80–88%), bright white region borders, and contrast treatments for White (`#F3F4F6`) and Black (`#171717`).

---

## Part B — Initial Repository Findings

Inspecting the pre-refinement Pandhidoku implementation revealed:
- **Board Overlays & Dots (`src/components/fyugos/pandhidoku/PandhidokuBoard.tsx`):** Applied translucent `after:bg-foreground/6 dark:after:bg-white/8` overlays across the selected cell's entire row, column, and region (`data-highlight-row`, `data-highlight-col`, `data-highlight-region`) and rendered plain circular dots (`rounded-full`) for adjacency hints.
- **Region Palette (`src/lib/fyugos/pandhidoku/config.ts`, `src/lib/fyugos/pandhidoku/regions.ts`):** Used low-opacity Tailwind classes (`bg-indigo-500/18`, `bg-teal-500/18`, etc.) and `remapRegionsForColorContrast`, which diverged from the requested 11-color high-opacity priority order.
- **Header & Controls (`src/components/fyugos/pandhidoku/PandhidokuConsole.tsx`):** Used `Ascending Levels` and `Random Grid` labels, displayed grid-size and `Round X / 7` badges, displayed `Time: 00:00` and `Pigs: k / N` text labels, included a separate `Remove Pig` button, and called `generateAscending`/`generateRandom` on `Restart` instead of resetting the active puzzle.
- **Timer Configuration:** Confirmed across `config.ts`, `gameplay.ts`, `OneS2dConsole.tsx`, and docs that no countdown duration existed anywhere in the codebase.

---

## Part C — Implementation Report

### 1. Files Created, Modified, and Removed

#### Created
- `src/components/fyugos/pandhidoku/PigTailMark.tsx` — Curled pig-tail-only SVG icon with dark plum contrast stroke and soft pink curl, used both in board cells and in the tail-mode dropdown trigger.
- `docs/implementation/2026-12-16-fyuni-pandhidoku-ui-refinement.md` — This implementation record.

#### Modified
- `src/lib/fyugos/pandhidoku/types.ts` — Added `PandhidokuTailMode` (`"automatic" | "manual" | "pro"`), updated `RegionColorToken` (`hex`, `fillColor`), and added `manualTails` to `PandhidokuActivePuzzleState` plus `tailMode` to `PandhidokuSessionState`.
- `src/lib/fyugos/pandhidoku/config.ts` — Replaced region palette with the exact 11 colors in exact priority order (`Red #EF4444`, `Blue #2563EB`, `Green #16A34A`, `Yellow #EAB308`, `Pink #EC4899`, `Orange #F97316`, `Grey #6B7280`, `White #F3F4F6`, `Purple #9333EA`, `Light Blue #38BDF8`, `Black #171717`) with 0.80–0.88 fills, `getRegionColorToken`, `PANDHIDOKU_DEFAULT_TAIL_MODE`, and `PANDHIDOKU_TAIL_MODE_OPTIONS`.
- `src/lib/fyugos/pandhidoku/regions.ts` & `src/lib/fyugos/pandhidoku/generator.ts` — Replaced `remapRegionsForColorContrast` with `assignCanonicalRegionOrder` so regions `0..N-1` stably map in top-left scan order to the priority palette without randomizing colors across renders.
- `src/lib/fyugos/pandhidoku/gameplay.ts` — Added `computeAutomaticTailCells` (rule-based only, excludes `selectedCell`, never exposes solution), `set-tail-mode` (clears `manualTails` when entering `I'm Pro`, preserves pigs/puzzle/level/timer), `toggle-manual-tail`, `clear-cell`, `request-switch-mode`, and updated `request-restart` / `confirm-pending` (`type: "restart"`) to preserve the current puzzle while clearing pigs and manual tails.
- `src/components/fyugos/pandhidoku/PigMascot.tsx` — Added subtle contrast drop-shadow so the pink pig mascot stays crisp against every standardized region fill.
- `src/components/fyugos/pandhidoku/PandhidokuBoard.tsx` — Removed row/column/region background overlays and generic dot markers; applied standardized high-opacity palette fills, bright white `2px` region borders, subtle inner contrast treatments on White (`#F3F4F6`) and Black (`#171717`), pink selected outline, Automatic/Manual/I'm Pro `PigTailMark` rendering, and unified pointer/touch gesture state (`onPointerDown` / `onPointerUp` / `onPointerCancel` / `onPointerLeave` with `PANDHIDOKU_LONG_PRESS_MS = 420` and `PANDHIDOKU_DOUBLE_TAP_WINDOW_MS = 260`, context-menu and text-selection prevention, plus `Enter`/`Space`/`t`/`m`/`Delete`/`Backspace`/Arrow keyboard support).
- `src/components/fyugos/pandhidoku/PandhidokuConsole.tsx` — Standardized `Levels` and `Random` terminology, simplified Row 1 (`Modes` / mode selector / `Level X / 49` or `Random`), simplified Row 2 (`Restart` / bare `00:00` timer / `🐷 k/N` count / Base UI `TailModeDropdown` with `Automatic`, `Manual`, and `I'm Pro`), removed `Remove Pig`, updated instruction note (`Tap to mark a tail · Long press to place a pig · Double tap to clear`), updated Info popover, and updated completion banners.
- `src/data/fyugos.ts`, `src/data/platform.ts`, `src/app/fyugos/pandhidoku/page.tsx` — Standardized `Levels` and `Random` terminology and documented tail modes.
- `tests/pandhidoku-engine.test.ts` & `tests/pandhidoku-ui.test.tsx` — Expanded tests covering all 11 palette colors/order/cycling, tail modes (`Automatic`, `Manual`, `I'm Pro`), gesture isolation (single tap, long press, double tap, trailing `click` immunity, keyboard accessibility), non-regenerating `Restart` vs fresh `Go Again`, simplified header rows, absent old labels, and zero-persistence guarantees.
- `README.md`, `docs/FYUNI_PRODUCT_OVERVIEW.md`, `docs/FYUNI_ROADMAP.md`, `docs/FYUNI_ARCHITECTURE.md` — Documented `Levels`/`Random`, `Restart` vs `Go Again`, tail modes, gestures, bare count-up timer, and standardized 11-color palette.

#### Removed
- Separate `Remove Pig` button, row/column highlight overlays, and generic circular hint dots in Pandhidoku.

### 2. Key Design Decisions
- **Pointer-Only Gesture Machine (`PandhidokuBoard.tsx`):** Handling taps, double taps, and long presses exclusively through Pointer Events (`onPointerDown` + `onPointerUp`) without a competing `onClick` or `onTouchStart` eliminates duplicate touch+mouse+click firing. Pressing a cell within `260ms` of a prior tap records `hadPendingSameCellTap`: a short release triggers `onDoubleTapCell`, whereas holding to `420ms` cancels the pending tap and executes `onLongPressCell`.
- **White & Black Region Contrast Safeguards:** Applying high-opacity (`0.80–0.88`) fills with `2px` `#FFFFFF` region borders and `1px` weaker internal cell borders keeps all 11 regions distinct; subtle inset contrast edges on White (`#F3F4F6`) and Black (`#171717`) ensure bright white boundaries stay visible next to White and Black remains distinct against FYUni's dark background.
- **Confirmed Count-Up Timer Retention:** Because no countdown limit exists in the repository and the user confirmed keeping count-up `00:00` with no time limit (hiding the `"Time"` text label), no arbitrary limit was invented.

---

## Part D — Verification

All checks below ran after all code, test, and product documentation edits were finalized:

1. **Formatting Check (`npm.cmd run format:check`):** **PASS** — `All matched files use Prettier code style!`
2. **TypeScript Typecheck (`npm.cmd run typecheck`):** **PASS** — `tsc --noEmit` exited with code 0.
3. **ESLint (`npm.cmd run lint`):** **PASS** — `eslint .` exited with code 0 (0 errors, 0 warnings).
4. **Vitest Suite (`npm.cmd test`):** **PASS** — **13 test files passed (13)**, **66 tests passed (66)** in `7.53s`:
   - `tests/guest-session.test.ts` (3 tests, 11ms)
   - `tests/fyugos.test.ts` (5 tests, 28ms)
   - `tests/1s2d-engine.test.ts` (8 tests, 95ms)
   - `tests/ultimate-tic-tac-toe-engine.test.ts` (11 tests, 208ms)
   - `tests/homepage.test.tsx` (1 test, 261ms)
   - `tests/game-detail.test.tsx` (4 tests, 425ms)
   - `tests/games-page.test.tsx` (3 tests, 876ms)
   - `tests/seo.test.ts` (3 tests, 25ms)
   - `tests/navigation.test.tsx` (4 tests, 733ms)
   - `tests/1s2d-ui.test.tsx` (4 tests, 1232ms)
   - `tests/ultimate-tic-tac-toe-ui.test.tsx` (5 tests, 1894ms)
   - `tests/pandhidoku-engine.test.ts` (9 tests, 3151ms)
   - `tests/pandhidoku-ui.test.tsx` (6 tests, 2746ms)
5. **Production Build (`npm.cmd run build`):** **PASS** — `next build` (Turbopack) compiled in `1169ms` and prerendered 18/18 static pages including `/fyugos/pandhidoku`.
6. **Live Browser Rendering Scope:** Automated tests ran in Vitest/`jsdom` and Next.js production build; interactive live Chrome viewport touch inspection was not separately launched in this session.

---

## Part E — Remaining Work

- **Optional Future Countdown Duration:** If a timed countdown limit is desired later, configure explicit countdown duration(s) and expiry behavior in `src/lib/fyugos/pandhidoku/config.ts` and `gameplay.ts`.
- **Recommended Manual Check:** Inspect `/fyugos/pandhidoku` on a real touchscreen device (`375px` viewport) to verify tactile feel of the `420ms` long-press and `260ms` double-tap thresholds, as well as visual contrast of White (`#F3F4F6`), Pink (`#EC4899`), and Black (`#171717`) cells with `PigMascot` and `PigTailMark`.
