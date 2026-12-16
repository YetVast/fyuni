# Implementation Record — Cross-Fyugo UI Refinements and Platform-Wide Updates (`2026-12-16`)

---

## Part A — Original Implementation Prompt

```markdown
# FYUni — Cross-Fyugo UI Refinements and Platform-Wide Updates

Implement the following changes in the existing FYUni application.

This is an incremental refinement, not a rebuild. First inspect the current implementation, component structure, routes, shared layouts, and existing gameplay state management.

Follow:
- Existing AGENTS.md instructions.
- Adopted YVS development standards.
- Existing FYUni design tokens and component conventions.
- Current application architecture.

Do not introduce unnecessary dependencies or duplicate shared components. Preserve existing gameplay functionality unless a change is explicitly requested below.

# 1. Shared FYUni and Fyugo UI changes

## 1.1 Fyugo title styling

Across all individual Fyugo gameplay pages:

- Display the Fyugo title in the YVS brand yellow: `#FFFF11`.
- Preserve the existing title typography, alignment, and hierarchy.
- Do not apply this change to unrelated platform headings.
- Keep subtitles in the existing neutral text color.

This is a shared Fyugo presentation rule, not a rule specific to Pandhidoku or any one experience.

## 1.2 Navigation confirmation while playing

When a player is inside an active Fyugo and clicks a navigation option that would take them away from the current Fyugo, display a confirmation dialog first.

This applies to:
- FYUni logo / Home.
- Home navigation.
- Explore Fyugos.
- About.
- Any other navigation link that exits the current Fyugo.

Suggested dialog:

**Leave this Fyugo?**

Your current progress may be lost if you leave.

Buttons:
- Stay
- Exit Fyugo

Behavior:
- Stay closes the dialog and leaves the player on the current page.
- Exit Fyugo proceeds to the requested destination.
- Do not navigate before confirmation.
- Do not display the dialog for actions that do not leave the current Fyugo.
- Browser back navigation should also be considered where it can be intercepted reliably. Do not break normal browser navigation or create navigation traps.

The confirmation should be reusable across all Fyugos through a shared platform-level mechanism.

Do not promise that progress is saved. Current guest gameplay is intentionally non-persistent.

## 1.3 Remove Instant Guest Access everywhere

Completely remove the **Instant Guest Access** component from all FYUni pages.

Do not replace it with another large guest-access banner or promotional component.

### izuzu button

Keep guest identity access compact in the existing header.

Change the button label from:

`izuzu`

to:

`Go izuzu`

When clicked, display a small dropdown or toggle interaction.

The dropdown should communicate the guest identity and allow the user to enter or continue as izuzu.

Requirements:
- Keep the existing ghost icon.
- Do not introduce login or registration.
- Do not add unnecessary guest onboarding screens.
- Keep the interaction consistent across desktop and mobile.
- Do not display the old Instant Guest Access component anywhere, including the homepage, footer, or individual Fyugo pages.

# 2. Pandhidoku — gameplay controls refinement

Apply the following changes to the existing Pandhidoku Fyugo.

## 2.1 Remove the Levels / Random dropdown

On the active gameplay screen, remove the dropdown currently used to switch between Levels and Random.

Show the current mode as static text in the same position.

Examples:
- `Levels`
- `Random`

Do not allow mode switching directly from an active puzzle through this element.

The existing Modes navigation remains responsible for returning to mode selection.

Do not remove the actual Levels or Random functionality.

## 2.2 Move the Tail dropdown

Move the Tail dropdown button into the same row as:
- Back arrow + Modes.
- Current mode text.
- Tail mode control.

The Tail control must appear at the rightmost end of that row.

Suggested structure:

`← Modes             Random             [Tail icon + Auto ▼]`

Tail mode display:

| Selected mode | Button display |
|---|---|
| Automatic | Tail icon + Auto |
| Manual | Tail icon only |
| I'm Pro | Tail icon + Pro |

Important:
- Manual is the default mode.
- Do not display the word Manual in the compact control.
- Automatic displays `Auto`.
- I'm Pro displays `Pro`.
- Keep the three dropdown options exactly as they are: Automatic, Manual, I'm Pro.
- Keep the selected state visually identifiable in the dropdown.

Preserve the existing behavior of all three tail modes.

## 2.3 Simplify the Restart row

The row below the Modes / current mode / Tail row must contain:

1. Restart button on the left.
2. Pig count centered.
3. Timer aligned to the right.

Suggested structure:

`[↻ Restart]              🐷 3/11              02:54`

Requirements:
- Center the pig count within the available row width.
- Align the timer to the right edge.
- Do not show the word Pigs.
- Do not show the word Time.
- Preserve existing countdown behavior.
- Restart must clear the current puzzle's placed pigs and manual annotations without generating a new puzzle.
- Restart must preserve the same puzzle layout and hidden solution.
- Restart must reset the countdown to its initial value.

On smaller screens, maintain the same logical order and alignment. Use responsive sizing rather than allowing controls to overlap.

## 2.4 Add color opacity selection to the Info popup

Add a color-opacity selector inside the existing Pandhidoku Info popup.

The selector must offer these options:

- 5x
- 6x
- 7x
- 8x
- 9x
- 10x

The default selection should be `8x`.

The selected value controls the opacity/intensity of the region colors on the puzzle board.

Requirements:
- Changing opacity updates the board immediately.
- Do not regenerate the puzzle.
- Do not change region assignments.
- Do not affect pig or tail visibility.
- Do not change white region boundaries.
- Keep the setting scoped to the current gameplay session.
- Do not introduce localStorage, sessionStorage, database persistence, or login dependencies.

Treat these options as opacity intensity levels, not literal CSS opacity values greater than 1.

Use a centralized mapping from the six options to valid CSS opacity values. Ensure 10x is the strongest and 5x is the weakest.

Keep sufficient contrast for the pig mascot, tail icons, selected-cell outline, and region boundaries at every setting.

The control should be a compact dropdown, not six large buttons.

## 2.5 Increase pig and tail outline thickness

Increase the black outline thickness of:
- The pig-face mascot.
- The curled pig-tail marker.

Increase the current outline thickness by approximately 25%.

Requirements:
- Preserve the current artwork, dimensions, proportions, and colors.
- Do not enlarge the mascot or tail.
- Do not change their positions.
- Keep the outline consistent at different board sizes.
- Ensure the outline remains visible on every region color.

Apply this to all relevant pig and tail renderings in Pandhidoku.

# 3. Ultimate Tic-Tac-Toe — player identity and match setup

Apply the following changes to the existing Ultimate Tic-Tac-Toe Fyugo.

## 3.1 Remove the Mode information badge

Remove the redundant text:

`Mode: 1 Fyudee`

Do not replace it with another mode badge.

The selected match mode is already represented by the mode selector and player configuration.

## 3.2 Update player labels

Replace the existing player mark descriptions:

- `Mark X`
- `Mark O`

With:

- `Fyudee X`
- `Fyudee O`

Preserve the existing X and O symbols.

The player identity cards should clearly distinguish the two participants.

Examples:

**You (Fyudee)**  
Fyudee X

**Computer (Second Fyudee)**  
Fyudee O

For a two-human match, display the actual player names and their assigned marks.

Do not use the old Mark X / Mark O descriptions anywhere in the player identity interface.

## 3.3 Move the turn indicator

Display the current-turn information directly below the two Fyudee identity cards and before the gameplay instruction text.

Required visual order:

1. Match mode selector.
2. Restart control.
3. Fyudee identity cards.
4. Current turn indicator.
5. Gameplay instructions.
6. Ultimate Tic-Tac-Toe board.

The turn indicator should be immediately visible without competing with the player identities.

Examples:

`Fyudee X's Turn`

`Fyudee O's Turn`

When the computer is playing, show the appropriate current player identity.

Remove any duplicate turn indicator elsewhere on the page.

## 3.4 Add a two-Fyudee name-entry popup

When the user selects:

`2 Fyudees`

and clicks the **Go** button, open a popup to collect the two player names before starting the match.

Popup title:

`Meet the Fyudees`

Fields:

- Fyudee 1 Name
- Fyudee 2 Name

Buttons:
- Back
- Start Match

Requirements:
- Both names are required.
- Trim leading and trailing whitespace.
- Reject empty names.
- Apply sensible maximum length validation.
- Do not allow duplicate names without making the distinction clear.
- Assign Fyudee 1 to X.
- Assign Fyudee 2 to O.
- Start the match only after valid names are submitted.
- Display the entered names in the player identity cards.
- Use the names in the current-turn indicator.
- Keep the names in the current in-memory match state only.

Back returns to the mode selection screen without starting a match.

Start Match creates a fresh match and initializes the board.

### One-Fyudee mode

For `1 Fyudee — vs Computer`:
- Do not show the two-player name popup.
- Preserve the existing computer-opponent behavior.
- The player remains X.
- The computer remains O.
- Start the match using the existing flow.

Do not introduce authentication, accounts, or backend dependencies.

# 4. 1s2d — replace the Fyugo catalogue image

Replace the existing 1s2d catalogue artwork with a slot-machine-themed image.

### Artwork concept

Create a polished, futuristic slot machine featuring exactly four visible digit windows.

The four windows should display four distinct numeric digits, for example:

`4 | 2 | 5 | 3`

Visual direction:
- Futuristic code-breaking slot machine.
- Four clearly visible digit reels.
- Dark background consistent with FYUni's visual identity.
- YVS yellow accents.
- Indigo-violet structural elements.
- Subtle neon lighting.
- Premium arcade-console appearance.
- Strong visual focus on the four digits.
- Clean composition.
- No text labels, logos, watermarks, or unrelated objects.

The artwork should communicate number decoding and a four-digit challenge, rather than a conventional casino slot machine.

Avoid casino imagery such as coins, cash, jackpots, betting symbols, or gambling references.

### Asset requirements

- Replace the existing 1s2d catalogue image.
- Use the same image in all catalogue cards and featured placements that currently reference the old 1s2d artwork.
- Preserve existing image aspect ratios and responsive cropping.
- Avoid stretching or distortion.
- Provide appropriate alt text describing the four-digit code-breaking slot machine.
- Ensure the image is optimized for web delivery.

If the project already has an approved image-generation or asset workflow, use it. Otherwise, create the artwork through the available image-generation capability and add the resulting asset to the project's existing asset structure.

Do not substitute a generic slot-machine stock image.

# 5. Shared quality and regression requirements

Before implementation, identify the shared components that should own these behaviors.

In particular:
- Fyugo title styling should be centralized.
- Navigation exit confirmation should be shared across Fyugos.
- izuzu header interaction should be shared.
- Pandhidoku opacity settings should remain local to Pandhidoku.
- Ultimate Tic-Tac-Toe match setup should remain local to that Fyugo.
- The 1s2d artwork should use the existing catalogue asset reference structure.

Do not duplicate shared platform functionality across individual Fyugos.

## Testing

### Shared platform
- Fyugo titles use YVS yellow.
- Navigation away from an active Fyugo requires confirmation.
- Stay does not navigate.
- Exit Fyugo navigates to the requested destination.
- Non-exit actions do not trigger confirmation.
- Go izuzu appears in the header.
- Instant Guest Access is absent throughout the application.
- Desktop and mobile header interactions work.

### Pandhidoku
- Levels and Random are displayed as static text during gameplay.
- Tail dropdown is at the right end of the Modes row.
- Automatic displays Auto.
- Manual displays only the tail icon.
- I'm Pro displays Pro.
- Manual is the default.
- Pig count is centered in the Restart row.
- Timer is aligned right.
- Opacity selector contains exactly 5x–10x.
- Default opacity is 8x.
- Board opacity changes immediately.
- Puzzle state remains unchanged after opacity changes.
- Pig and tail outline thickness increases by approximately 25%.
- Existing gameplay and puzzle validation remain functional.

### Ultimate Tic-Tac-Toe
- Mode badge is removed.
- Player labels use Fyudee X and Fyudee O.
- Turn indicator appears below player identities and above instructions.
- Two-Fyudee mode opens the name-entry popup after Go.
- Both names are validated.
- Back and Start Match behave correctly.
- Player names appear throughout the match.
- One-Fyudee mode does not display the name-entry popup.
- Existing computer logic remains functional.

### 1s2d
- New slot-machine artwork replaces the old catalogue image.
- All existing image placements use the updated asset.
- Image renders correctly on mobile and desktop.

Run the existing test suite, typecheck, lint, formatting checks, and production build.

Update relevant product documentation and the dated implementation record. Do not modify central YVS standards.

# Final design objective

Keep FYUni visually consistent across all Fyugos.

The platform should have shared visual rules, predictable navigation behavior, compact controls, and clearly differentiated player identities.

Pandhidoku should prioritize the puzzle board, Ultimate Tic-Tac-Toe should prioritize the two participants and current turn, and 1s2d should communicate its four-digit decoding mechanic through its catalogue artwork.

Do not introduce additional interface components beyond those requested.
```

### Clarifications & Scope Preserved During Execution
- **Pandhidoku Timer Clarification Preserved:** Per the prior implementation clarification recorded in `docs/FYUNI_PRODUCT_OVERVIEW.md` and `docs/FYUNI_ARCHITECTURE.md`, no countdown duration limit is configured for Pandhidoku, so the existing count-up `00:00` timer was retained (without inventing a countdown limit or displaying `"Time"`), aligned at the right edge of the Restart row.
- **No Persistence Invariant Preserved:** Pandhidoku gameplay, 49-level progression, tail mode, opacity level (`5x`–`10x`), and Ultimate Tic-Tac-Toe two-Fyudee local names stay strictly in React memory with zero browser storage (`localStorage`, `sessionStorage`, `IndexedDB`, cookies) or backend dependencies.
- **Shared Architectural Ownership:** Fyugo title color was centralized in `FyugoTitleRow`, exit confirmation in `FyugoExitGuardProvider` + `useFyugoExitGuard`, header guest interaction in `GoIzuzuButton`, Pandhidoku controls/opacity in `PandhidokuConsole` + `config.ts`, Ultimate Tic-Tac-Toe setup/identities in `UltimateTicTacToeConsole`, and `1s2d` cover artwork in `public/images/fyugos/1s2d.jpg` + `src/data/fyugos.ts`.

---

## Part B — Initial Repository Findings

1. **Shared Fyugo Chrome & Navigation (`FyugoTitleRow.tsx`, `SiteHeader.tsx`, `MobileNav.tsx`, `IzuzuEntryCard.tsx`, `app/layout.tsx`, `app/fyugos/page.tsx`):**
   - `FyugoTitleRow` rendered `<h1>` with `text-foreground` instead of `text-yetvast-yellow` (`#FFFF11`).
   - There was no shared navigation exit guard when leaving an active Fyugo route via header/footer/mobile-drawer links or browser Back navigation.
   - `IzuzuEntryCard` ("Instant Guest Access" / `Go as izuzu`) was mounted on `/fyugos` and inside `MobileNav`, while `SiteHeader` displayed a compact `IzuzuBadge` link (`izuzu`).
2. **Pandhidoku (`src/components/fyugos/pandhidoku/`, `src/lib/fyugos/pandhidoku/`):**
   - Active gameplay Row 1 displayed a `<select>` allowing switching between `Levels` and `Random`; Row 2 contained `Restart`, timer, pig count, and `TailModeDropdown`.
   - Default tail mode was `"automatic"`, displaying `"Auto"`, while `"manual"` showed `"Manual"`.
   - `config.ts` hardcoded `alpha: 0.8` without a `5x`–`10x` opacity selector in the Info popover.
   - `PigMascot` used `strokeWidth="2.2"` (ears) / `"2.4"` (face) / `"2"` (snout/smile), and `PigTailMark` used `"5"` (outer curve) / `"1"` (highlight tip).
3. **Ultimate Tic-Tac-Toe (`src/components/fyugos/ultimate-tic-tac-toe/UltimateTicTacToeConsole.tsx`):**
   - Identity card box rendered a top header row containing `Mode: 1 Fyudee` / `Mode: 2 Fyudees` beside the turn indicator (`Turn: ...`), while player cards labeled marks as `Mark X` and `Mark O` (and win banner used `Mark: X/O`).
   - Clicking **Go** with `2 Fyudees` selected entered play immediately with generic `"Fyudee 1"` / `"Fyudee 2"` labels instead of prompting via `"Meet the Fyudees"`.
4. **1s2d Catalogue Asset (`public/images/fyugos/1s2d.jpg`, `src/data/fyugos.ts`):**
   - Referenced `/images/fyugos/1s2d.jpg` with older non-slot-machine code-grid artwork metadata.

---

## Part C — Implementation Report

### Files Created
- `src/components/fyugos/FyugoExitGuard.tsx` — Added `FyugoExitGuardProvider` and `useFyugoExitGuard(isActive)` wrapping layout navigation and content. Uses click-capture internal/external link interception (skipping same-pathname links and non-primary modified clicks without breaking menu closure), non-trapping `popstate` sentinel management (`window.history.go(-2)` on confirmed exit), and the `@base-ui/react/dialog` alertdialog (**Leave this Fyugo?** / `"Your current progress may be lost if you leave."` / **Stay** / **Exit Fyugo**).
- `src/components/guest/GoIzuzuButton.tsx` — Added compact header button (`👻 Go izuzu` + chevron) opening a `@base-ui/react/popover` menu with guest status (`izuzu Guest`), `Enter as izuzu` / `Continue as izuzu` button via `useIzuzuSession`, and an `Explore Fyugos` link across desktop and mobile header widths.
- `tests/fyugo-exit-guard.test.tsx` — Added unit/integration tests covering header link confirmation (`Explore Fyugos`, `About`, `Home`), `Stay` cancellation, `Exit Fyugo` routing, non-exit/same-page exemption, inactive guard pass-through, and non-trapping browser Back `popstate` handling.

### Files Modified
- `src/components/fyugos/FyugoTitleRow.tsx` — Changed centered `<h1>` Fyugo title class to `text-yetvast-yellow` (`#FFFF11`), leaving subtitle `text-muted-foreground` and all non-Fyugo headings untouched.
- `src/app/layout.tsx` — Wrapped `<SiteHeader />`, `<main>`, and `<SiteFooter />` inside `<FyugoExitGuardProvider>`.
- `src/components/layout/SiteHeader.tsx` — Replaced `IzuzuBadge` with `<GoIzuzuButton />` directly in the shared utility bar (both mobile and desktop).
- `src/components/layout/MobileNav.tsx` & `src/app/fyugos/page.tsx` — Removed `IzuzuEntryCard` / Instant Guest Access completely from both `/fyugos` and the mobile navigation drawer.
- `src/components/fyugos/1s2d/OneS2dConsole.tsx` — Registered `useFyugoExitGuard(roundState?.status === "playing")`.
- `src/lib/fyugos/pandhidoku/types.ts` & `src/lib/fyugos/pandhidoku/config.ts` — Added `PandhidokuOpacityLevel` (`5x`–`10x`, default `8x`), `PANDHIDOKU_OPACITY_LEVELS`, `OPACITY_ALPHA_BY_LEVEL` (`0.50`–`1.0`), `getRegionFillColor(regionId, opacityLevel)`, stored RGB components alongside priority hexes in `PANDHIDOKU_REGION_COLORS`, and updated `PANDHIDOKU_DEFAULT_TAIL_MODE` to `"manual"`.
- `src/components/fyugos/pandhidoku/PigMascot.tsx` & `src/components/fyugos/pandhidoku/PigTailMark.tsx` — Increased `#1A0512` outline stroke widths by ~25% (`PigMascot`: ears `2.2 -> 2.8`, face circle `2.4 -> 3`, snout/smile `2 -> 2.5`; `PigTailMark`: outer curl `5 -> 6.25`, highlight tip `1 -> 1.25`) while keeping dimensions, proportions, and pink colors unchanged.
- `src/components/fyugos/pandhidoku/PandhidokuBoard.tsx` — Added `opacityLevel` prop (default `"8x"`), `data-opacity-level` attribute, and region fill computation via `getRegionFillColor`.
- `src/components/fyugos/pandhidoku/PandhidokuConsole.tsx` — Registered `useFyugoExitGuard(sessionState.screen === "playing")`; added `Region Opacity` `<select>` (`5x`–`10x`, default `8x`) in the Info popover; replaced Row 1 gameplay-mode `<select>` with static `Levels` (+ `Level X / 49`) / `Random` text; moved `TailModeDropdown` to the right end of Row 1 with compact labels (`Auto` for Automatic, tail icon only for Manual default, `Pro` for I'm Pro); arranged Row 2 (`Restart` left, `🐷 k/N` centered, `MM:SS` right); and passed session-only `opacityLevel` state to `PandhidokuBoard`.
- `src/components/fyugos/ultimate-tic-tac-toe/UltimateTicTacToeConsole.tsx` — Registered `useFyugoExitGuard(hasStarted && matchState.status === "playing")`; removed `Mode: ...` badge; replaced `Mark X`/`Mark O` and `Mark:` outcome badges with `Fyudee X`/`Fyudee O`; placed a single `uttt-turn-indicator` block directly below the two Fyudee cards and above `uttt-destination-instruction`; and added the `"Meet the Fyudees"` Base UI modal (`Fyudee 1 Name` -> X, `Fyudee 2 Name` -> O, `Back`, `Start Match`) in `2 Fyudees` mode with trimmed non-empty, max-24-character, and case-insensitive distinct-name validation stored only in memory.
- `public/images/fyugos/1s2d.jpg` & `src/data/fyugos.ts` — Generated a custom 16:9 dark obsidian futuristic four-digit (`4 | 2 | 5 | 3`) slot-machine console image (indigo-violet frame + YVS yellow trim, zero casino imagery), saved it to `public/images/fyugos/1s2d.jpg`, and updated `artworkAlt` and `visualDirection` in `src/data/fyugos.ts`.
- `src/data/platform.ts`, `docs/FYUNI_PRODUCT_OVERVIEW.md`, `docs/FYUNI_ROADMAP.md`, `docs/FYUNI_ARCHITECTURE.md`, `README.md` — Updated copy and documentation to reflect all cross-Fyugo refinements while keeping V0/V0.1 vs V1/V2 boundaries intact.
- `tests/1s2d-ui.test.tsx`, `tests/games-page.test.tsx`, `tests/navigation.test.tsx`, `tests/pandhidoku-engine.test.ts`, `tests/pandhidoku-ui.test.tsx`, `tests/ultimate-tic-tac-toe-ui.test.tsx` — Updated assertions and added coverage for all changed and newly added behaviors.

### Files Removed
- `src/components/guest/IzuzuEntryCard.tsx` — Deleted per requirement to remove Instant Guest Access throughout FYUni.

---

## Part D — Verification

All checks were re-executed sequentially after the final edit (`docs/implementation/2026-12-16-fyuni-cross-fyugo-refinements.md` creation + Prettier formatting). Observed results:

| Check | Command | Outcome | Notes |
| --- | --- | --- | --- |
| Code Formatting | `npm.cmd run format:check` | **Passed** | `All matched files use Prettier code style!` |
| TypeScript | `npm.cmd run typecheck` | **Passed** | `tsc --noEmit` exited `0` (strict + `noUncheckedIndexedAccess`) |
| Linter | `npm.cmd run lint` | **Passed** | `eslint .` exited `0` (`0` errors, `0` warnings) |
| Unit & UI Tests | `npm.cmd test` (`vitest run`) | **Passed** | **14 test files passed, 69 tests passed** (`guest-session`, `fyugos`, `1s2d-engine`, `ultimate-tic-tac-toe-engine`, `homepage`, `game-detail`, `games-page`, `seo`, `fyugo-exit-guard`, `navigation`, `1s2d-ui`, `ultimate-tic-tac-toe-ui`, `pandhidoku-engine`, `pandhidoku-ui`) |
| Production Build | `npm.cmd run build` (`next build`) | **Passed** | Compiled in `1.59s`; generated `18/18` static pages cleanly (`/`, `/about`, `/fyugos`, `/fyugos/[slug]`, `/fyugos/1s2d`, `/fyugos/pandhidoku`, `/fyugos/ultimate-tic-tac-toe`, `/games`, `/games/[slug]`, `/robots.txt`, `/sitemap.xml`) |

---

## Part E — Remaining Work

- **Intentional V0.1 Boundaries (Unchanged):** Account login (`Yet Vast Auth`), database persistence, persistent Pandhidoku level progression, persistent solving times/history, and countdown time limits remain intentionally deferred to V2 / future platform updates.
- **Recommended Next Steps:** Review visual spacing on a physical mobile device for 11×11 Pandhidoku and Ultimate Tic-Tac-Toe `"Meet the Fyudees"` dialog keyboard focus behavior, and proceed with V1/V2 planning when ready.
