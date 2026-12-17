import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import PandhidokuPage from "@/app/fyugos/pandhidoku/page";
import {
  PANDHIDOKU_DOUBLE_TAP_WINDOW_MS,
  PANDHIDOKU_LONG_PRESS_MS,
} from "@/components/fyugos/pandhidoku/PandhidokuBoard";
import { PandhidokuConsole } from "@/components/fyugos/pandhidoku/PandhidokuConsole";
import { PANDHIDOKU_REGION_COLORS, getAscendingLevelSpec } from "@/lib/fyugos/pandhidoku/config";
import { createInitialSessionState } from "@/lib/fyugos/pandhidoku/gameplay";
import { generateUniquePuzzle } from "@/lib/fyugos/pandhidoku/generator";
import type {
  PandhidokuGridSize,
  PandhidokuPuzzle,
  PandhidokuRandomSize,
  PandhidokuSessionState,
} from "@/lib/fyugos/pandhidoku/types";

function getBoardCell(row: number, col: number): HTMLButtonElement {
  const cell = document.querySelector<HTMLButtonElement>(
    `button[data-row="${row}"][data-col="${col}"]`,
  );
  if (!cell) {
    throw new Error(`Missing board cell (${row}, ${col})`);
  }
  return cell;
}

function longPressCell(row: number, col: number) {
  const cell = getBoardCell(row, col);
  fireEvent.pointerDown(cell, { pointerType: "touch", button: 0 });
  act(() => {
    vi.advanceTimersByTime(PANDHIDOKU_LONG_PRESS_MS + 10);
  });
  fireEvent.pointerUp(cell);
  // Trailing browser click must never trigger a duplicate action
  fireEvent.click(cell);
}

function singleTapCell(row: number, col: number) {
  const cell = getBoardCell(row, col);
  fireEvent.pointerDown(cell, { pointerType: "touch", button: 0 });
  fireEvent.pointerUp(cell);
  fireEvent.click(cell);
  act(() => {
    vi.advanceTimersByTime(PANDHIDOKU_DOUBLE_TAP_WINDOW_MS + 10);
  });
}

function doubleTapCell(row: number, col: number) {
  const cell = getBoardCell(row, col);
  fireEvent.pointerDown(cell, { pointerType: "touch", button: 0 });
  fireEvent.pointerUp(cell);
  fireEvent.click(cell);
  act(() => {
    vi.advanceTimersByTime(80);
  });
  fireEvent.pointerDown(cell, { pointerType: "touch", button: 0 });
  fireEvent.pointerUp(cell);
  fireEvent.click(cell);
}

function createDeterministicGenerators() {
  const generatedAscendingLevels: number[] = [];
  const generatedRandomSizes: PandhidokuRandomSize[] = [];
  let seq = 0;

  return {
    generatedAscendingLevels,
    generatedRandomSizes,
    generators: {
      generateAscending: (level: number): PandhidokuPuzzle => {
        seq += 1;
        generatedAscendingLevels.push(level);
        const spec = getAscendingLevelSpec(level);
        return generateUniquePuzzle({
          size: spec.gridSize,
          seed: `ui-asc-${level}-${seq}`,
          levelSpec: spec,
        });
      },
      generateRandom: (size: PandhidokuRandomSize): PandhidokuPuzzle => {
        seq += 1;
        generatedRandomSizes.push(size);
        return generateUniquePuzzle({
          size,
          seed: `ui-rnd-${size}-${seq}`,
        });
      },
    },
  };
}

function solveGridViaKeyboard(size: number, puzzle: PandhidokuPuzzle) {
  expect(puzzle.size).toBe(size);
  for (const cell of puzzle.solution) {
    fireEvent.keyDown(getBoardCell(cell.row, cell.col), { key: "Enter" });
  }
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Pandhidoku refined UI, terminology, gestures, tail modes, and color palette", () => {
  it("renders Levels and Random terminology across mode selection, Info popover, and intro without pre-generating puzzles", () => {
    const tracker = createDeterministicGenerators();
    const { container } = render(<PandhidokuConsole generators={tracker.generators} />);

    // Standardized YVS yellow centered title row with Indigo-Violet border
    const heading = screen.getByRole("heading", { level: 1, name: "Pandhidoku" });
    expect(heading).toBeInTheDocument();
    expect(heading).toHaveClass("text-yetvast-yellow", "border-yetvast-indigo");
    expect(heading.closest("div")).toHaveClass("text-center");
    expect(screen.getByText("The Pig Logic Puzzle")).toBeInTheDocument();

    const infoBtn = screen.getByRole("button", { name: "Instructions" });
    const statsBtn = screen.getByRole("button", { name: "Statistics" });
    expect(infoBtn).toHaveClass("justify-self-start");
    expect(statsBtn).toHaveClass("justify-self-end");
    expect(
      infoBtn.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      heading.compareDocumentPosition(statsBtn) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    fireEvent.click(infoBtn);
    const howToPlayTitle = screen.getByText("How to Play");
    expect(howToPlayTitle).toBeInTheDocument();

    // Region Opacity selector is at the top of the How to Play popup, defaulting to 5x with 2x-10x options
    const opacitySelect = screen.getByLabelText("Region color opacity") as HTMLSelectElement;
    expect(opacitySelect.value).toBe("5x");
    expect(Array.from(opacitySelect.options).map((o) => o.text)).toEqual([
      "2x",
      "3x",
      "4x",
      "5x",
      "6x",
      "7x",
      "8x",
      "9x",
      "10x",
    ]);
    const controlsHeader = screen.getByText("Controls");
    const tailModesHeader = screen.getByText("Tail Modes");
    const rulesItem = screen.getByText(/No touching:/i);
    expect(
      opacitySelect.compareDocumentPosition(rulesItem) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      rulesItem.compareDocumentPosition(controlsHeader) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      controlsHeader.compareDocumentPosition(tailModesHeader) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    expect(screen.getByText(/Single tap: Mark or toggle a pig tail/i)).toBeInTheDocument();
    expect(screen.getByText(/Long press: Place a pig/i)).toBeInTheDocument();
    expect(screen.getByText(/Double tap: Clear cell/i)).toBeInTheDocument();
    expect(screen.getByText(/Automatic:/i)).toBeInTheDocument();
    expect(screen.getByText(/Manual:/i)).toBeInTheDocument();
    expect(screen.getByText(/I'm Pro:/i)).toBeInTheDocument();

    fireEvent.click(infoBtn);
    expect(screen.queryByText("How to Play")).not.toBeInTheDocument();

    // Intro copy & pink pig mascot
    expect(
      screen.getByText(
        "Place your little pig in every row, column, and coloured region. Keep the pigs apart and solve the puzzle!",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Pandhidoku pink pig mascot" })).toBeInTheDocument();

    // Old terminology and prohibited chrome must be absent
    expect(container.textContent).not.toMatch(/Ascending Levels/i);
    expect(container.textContent).not.toMatch(/Random Grid/i);
    expect(screen.queryByRole("link", { name: /Exit Fyugo/i })).not.toBeInTheDocument();
    expect(screen.queryByText("izuzu")).not.toBeInTheDocument();

    // Exact two modes: Levels and Random; no puzzle generated before Start or Go
    expect(screen.getByRole("radio", { name: /Levels/i })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Random/i })).toBeInTheDocument();
    expect(document.querySelector('[role="grid"]')).not.toBeInTheDocument();
    expect(tracker.generatedAscendingLevels).toHaveLength(0);
    expect(tracker.generatedRandomSizes).toHaveLength(0);

    // Selecting Levels shows intro and Start button (still no puzzle generated)
    fireEvent.click(screen.getByRole("radio", { name: /Levels/i }));
    expect(screen.getByText(/49-Level Spatial Progression/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
    expect(tracker.generatedAscendingLevels).toHaveLength(0);

    // Selecting Random shows 7x7..11x11 (default 7x7) and Go button (still no puzzle generated)
    fireEvent.click(screen.getByRole("radio", { name: /Random/i }));
    const sizeGroup = screen.getByRole("radiogroup", { name: "Random size" });
    const sizeRadios = within(sizeGroup).getAllByRole("radio");
    expect(sizeRadios.map((btn) => btn.textContent)).toEqual([
      "7×7",
      "8×8",
      "9×9",
      "10×10",
      "11×11",
    ]);
    expect(within(sizeGroup).getByRole("radio", { name: "7×7" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("button", { name: "Go" })).toBeInTheDocument();
    expect(tracker.generatedRandomSizes).toHaveLength(0);
  });

  it("enforces simplified mode/control rows, no row/col overlays, standardized 11-color palette, and gesture interactions", () => {
    vi.useFakeTimers();

    const fixedLevel1 = generateUniquePuzzle({
      size: 5,
      seed: "refined-lvl1",
      levelSpec: getAscendingLevelSpec(1),
    });
    const fixedLevel2 = generateUniquePuzzle({
      size: 5,
      seed: "refined-lvl2",
      levelSpec: getAscendingLevelSpec(2),
    });

    const generators = {
      generateAscending: (level: number): PandhidokuPuzzle =>
        level === 1 ? fixedLevel1 : fixedLevel2,
      generateRandom: (size: PandhidokuRandomSize) =>
        generateUniquePuzzle({ size, seed: `refined-rnd-${size}` }),
    };

    const { container } = render(<PandhidokuConsole generators={generators} />);

    fireEvent.click(screen.getByRole("radio", { name: /Levels/i }));
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    // Mode row: Modes (left), static Levels + Level 1 / 49 (center), Tail-mode dropdown (right, Manual default = icon only)
    const modeRow = screen.getByLabelText("Pandhidoku mode and progress");
    expect(within(modeRow).getByRole("button", { name: "Modes" })).toBeInTheDocument();
    expect(within(modeRow).queryByRole("combobox")).not.toBeInTheDocument();
    expect(within(modeRow).getByText("Levels")).toBeInTheDocument();
    expect(within(modeRow).getByText("Level 1 / 49")).toBeInTheDocument();
    expect(within(modeRow).queryByText("5×5")).not.toBeInTheDocument();
    expect(within(modeRow).queryByText(/Round/i)).not.toBeInTheDocument();
    const tailBtnDefault = within(modeRow).getByRole("button", { name: "Tail mode: Manual" });
    expect(tailBtnDefault).toBeInTheDocument();
    expect(tailBtnDefault).toHaveTextContent(""); // Manual displays tail icon only

    // Control row: Restart + Reveal (left), 0/5 centered (no "Pigs"), 00:00 right-aligned (no "Time")
    const controlRow = screen.getByLabelText("Pandhidoku controls");
    const restartBtn = within(controlRow).getByRole("button", { name: "Restart" });
    const revealBtn = within(controlRow).getByRole("button", { name: "Reveal" });
    const pigCountEl = screen.getByTestId("pandhidoku-pig-count");
    const timerEl = screen.getByTestId("pandhidoku-timer");
    expect(restartBtn.parentElement).toHaveClass("justify-self-start");
    expect(
      restartBtn.compareDocumentPosition(revealBtn) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(pigCountEl).toHaveClass("justify-self-center");
    expect(pigCountEl).toHaveTextContent("0/5");
    expect(timerEl).toHaveClass("justify-self-end");
    expect(timerEl).toHaveTextContent("00:00");

    // Prohibited old text & buttons absent
    expect(container.textContent).not.toMatch(/\bPigs\b/);
    expect(container.textContent).not.toMatch(/\bTime\b/);
    expect(screen.queryByRole("button", { name: "Remove Pig" })).not.toBeInTheDocument();
    expect(
      screen.queryByText("Select a cell to place a pig. Select a placed pig again to remove it."),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Tap to mark a tail · Long press to place a pig · Double tap to clear"),
    ).toBeInTheDocument();

    // Standardized palette colors applied in exact order with white region boundaries, 5x default opacity, and zero row/col highlights
    const gridEl = document.querySelector('[role="grid"]')!;
    expect(gridEl).toHaveClass("border-2", "border-white");
    expect(gridEl).toHaveAttribute("data-opacity-level", "5x");

    const firstCell = getBoardCell(0, 0);
    expect(firstCell).toHaveAttribute("data-region", "0");
    expect(firstCell).toHaveAttribute("data-region-color", PANDHIDOKU_REGION_COLORS[0]!.hex);
    expect(firstCell).toHaveAttribute("data-region-color-name", "Red");
    const initialBg = firstCell.style.backgroundColor;
    expect(initialBg).toBeTruthy();

    // Selecting a cell applies pink selected ring and NEVER applies row/column highlight attributes or overlays
    const sol0 = fixedLevel1.solution[0]!;
    const targetCell = getBoardCell(sol0.row, sol0.col);
    fireEvent.focus(targetCell);
    expect(targetCell).toHaveAttribute("data-selected", "true");
    expect(targetCell).not.toHaveAttribute("data-highlight-row");
    expect(targetCell).not.toHaveAttribute("data-highlight-col");
    const sameRowOtherCol = (sol0.col + 2) % 5;
    expect(getBoardCell(sol0.row, sameRowOtherCol)).not.toHaveAttribute("data-highlight-row");
    expect(getBoardCell((sol0.row + 2) % 5, sol0.col)).not.toHaveAttribute("data-highlight-col");

    // Timer remains 00:00 before first valid placement
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByTestId("pandhidoku-timer")).toHaveTextContent("00:00");

    // Long press places a pig (with ~25% thicker outline strokes, without leaving a tail); starts timer
    longPressCell(sol0.row, sol0.col);
    expect(targetCell).toHaveAttribute("data-has-pig", "true");
    expect(targetCell).toHaveAttribute("data-has-tail", "false");
    expect(targetCell.querySelector('circle[stroke-width="3"]')).not.toBeNull();
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("1/5");

    // Changing region opacity via Info popup updates board opacity immediately without altering pigs, borders, or puzzle
    fireEvent.click(screen.getByRole("button", { name: "Instructions" }));
    fireEvent.change(screen.getByLabelText("Region color opacity"), { target: { value: "2x" } });
    expect(gridEl).toHaveAttribute("data-opacity-level", "2x");
    expect(firstCell.style.backgroundColor).not.toBe(initialBg);
    expect(gridEl).toHaveClass("border-2", "border-white");
    expect(targetCell).toHaveAttribute("data-has-pig", "true");
    fireEvent.change(screen.getByLabelText("Region color opacity"), { target: { value: "10x" } });
    expect(gridEl).toHaveAttribute("data-opacity-level", "10x");
    fireEvent.click(screen.getByRole("button", { name: "Instructions" }));

    // Long pressing an occupied cell does not remove or duplicate the pig
    longPressCell(sol0.row, sol0.col);
    expect(targetCell).toHaveAttribute("data-has-pig", "true");
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("1/5");

    // Switch to Automatic tail mode -> shows Auto on trigger and renders ~25% thicker curled pig-tail SVG
    fireEvent.click(screen.getByRole("button", { name: "Tail mode: Manual" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Automatic" }));
    expect(within(modeRow).getByRole("button", { name: "Tail mode: Automatic" })).toHaveTextContent(
      "Auto",
    );

    const rowBlockedCell = getBoardCell(sol0.row, sameRowOtherCol);
    expect(rowBlockedCell).toHaveAttribute("data-has-tail", "true");
    expect(rowBlockedCell).toHaveAttribute("data-tail-kind", "automatic");
    expect(rowBlockedCell.querySelector('path[stroke-width="6.25"]')).not.toBeNull();

    // Selecting the blocked cell itself hides the tail marker inside selectedCell
    fireEvent.focus(rowBlockedCell);
    expect(rowBlockedCell).toHaveAttribute("data-selected", "true");
    expect(rowBlockedCell).toHaveAttribute("data-has-tail", "false");

    // Timer advances
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByTestId("pandhidoku-timer")).toHaveTextContent("00:04");

    // Invalid placement rejected concisely without altering timer or pig count
    longPressCell(sol0.row, sameRowOtherCol);
    expect(screen.getByText("This row already has a pig.")).toBeInTheDocument();
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("1/5");
    expect(screen.getByTestId("pandhidoku-timer")).toHaveTextContent("00:04");

    // Double tap on placed pig clears it and immediately recalculates Automatic tails
    doubleTapCell(sol0.row, sol0.col);
    expect(targetCell).toHaveAttribute("data-has-pig", "false");
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("0/5");
    expect(rowBlockedCell).toHaveAttribute("data-has-tail", "false");
  });

  it("supports Automatic, Manual, and I'm Pro tail modes, gesture isolation, keyboard actions, and non-regenerating Restart", () => {
    vi.useFakeTimers();

    const fixedLevel1 = generateUniquePuzzle({
      size: 5,
      seed: "tail-modes-lvl1",
      levelSpec: getAscendingLevelSpec(1),
    });
    const fixedLevel2 = generateUniquePuzzle({
      size: 5,
      seed: "tail-modes-lvl2",
      levelSpec: getAscendingLevelSpec(2),
    });

    const ascCalls: number[] = [];
    const generators = {
      generateAscending: (level: number): PandhidokuPuzzle => {
        ascCalls.push(level);
        return level === 1 ? fixedLevel1 : fixedLevel2;
      },
      generateRandom: (size: PandhidokuRandomSize) =>
        generateUniquePuzzle({ size, seed: `tail-rnd-${size}` }),
    };

    render(<PandhidokuConsole generators={generators} />);

    fireEvent.click(screen.getByRole("radio", { name: /Levels/i }));
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    expect(ascCalls).toEqual([1]);

    const sol0 = fixedLevel1.solution[0]!;
    longPressCell(sol0.row, sol0.col);
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("1/5");

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByTestId("pandhidoku-timer")).toHaveTextContent("00:05");

    // Default mode is Manual (icon-only trigger) -> preserves placed pig, level, and timer across mode switches
    const manualBtn = screen.getByRole("button", { name: "Tail mode: Manual" });
    expect(manualBtn).toHaveTextContent("");
    fireEvent.click(manualBtn);
    expect(screen.getByRole("menuitemradio", { name: "Manual" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Automatic" }));
    expect(screen.getByRole("button", { name: "Tail mode: Automatic" })).toHaveTextContent("Auto");
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("1/5");
    expect(screen.getByTestId("pandhidoku-timer")).toHaveTextContent("00:05");

    fireEvent.click(screen.getByRole("button", { name: "Tail mode: Automatic" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Manual" }));
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("1/5");
    expect(screen.getByTestId("pandhidoku-timer")).toHaveTextContent("00:05");

    // Single tap toggles manual tail on empty cell; second single tap removes it
    const noteRow = (sol0.row + 2) % 5;
    const noteCol = (sol0.col + 2) % 5;
    singleTapCell(noteRow, noteCol);
    expect(getBoardCell(noteRow, noteCol)).toHaveAttribute("data-has-tail", "true");
    expect(getBoardCell(noteRow, noteCol)).toHaveAttribute("data-tail-kind", "manual");

    singleTapCell(noteRow, noteCol);
    expect(getBoardCell(noteRow, noteCol)).toHaveAttribute("data-has-tail", "false");

    // Double tap on empty cell does nothing; double tap after single-tap sets manual tail only if NOT double tap
    doubleTapCell(noteRow, noteCol);
    act(() => {
      vi.advanceTimersByTime(PANDHIDOKU_DOUBLE_TAP_WINDOW_MS + 20);
    });
    expect(getBoardCell(noteRow, noteCol)).toHaveAttribute("data-has-tail", "false");

    // Single tap, then double tap clears manual tail without single tap interfering
    singleTapCell(noteRow, noteCol);
    expect(getBoardCell(noteRow, noteCol)).toHaveAttribute("data-has-tail", "true");
    doubleTapCell(noteRow, noteCol);
    act(() => {
      vi.advanceTimersByTime(PANDHIDOKU_DOUBLE_TAP_WINDOW_MS + 20);
    });
    expect(getBoardCell(noteRow, noteCol)).toHaveAttribute("data-has-tail", "false");

    // Keyboard accessibility: Arrow navigation, 't' toggles manual tail, Backspace clears it, Space/Enter places pig
    const sol1 = fixedLevel1.solution[1]!;
    fireEvent.keyDown(getBoardCell(sol1.row, 0), { key: "ArrowRight" });
    fireEvent.keyDown(getBoardCell(sol1.row, sol1.col), { key: "t" });
    expect(getBoardCell(sol1.row, sol1.col)).toHaveAttribute("data-has-tail", "true");
    fireEvent.keyDown(getBoardCell(sol1.row, sol1.col), { key: "Backspace" });
    expect(getBoardCell(sol1.row, sol1.col)).toHaveAttribute("data-has-tail", "false");
    fireEvent.keyDown(getBoardCell(sol1.row, sol1.col), { key: " " });
    expect(getBoardCell(sol1.row, sol1.col)).toHaveAttribute("data-has-pig", "true");
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("2/5");

    // Long press immediately after short tap on the same cell cancels pending single tap
    const holdRow = (sol0.row + 3) % 5;
    const holdCol = (sol0.col + 3) % 5;
    fireEvent.pointerDown(getBoardCell(holdRow, holdCol), { pointerType: "touch", button: 0 });
    fireEvent.pointerUp(getBoardCell(holdRow, holdCol));
    act(() => {
      vi.advanceTimersByTime(60);
    });
    fireEvent.pointerDown(getBoardCell(holdRow, holdCol), { pointerType: "touch", button: 0 });
    act(() => {
      vi.advanceTimersByTime(PANDHIDOKU_LONG_PRESS_MS + 10);
    });
    fireEvent.pointerUp(getBoardCell(holdRow, holdCol));
    // Must not leave a stray manual tail after long press
    expect(getBoardCell(holdRow, holdCol)).toHaveAttribute("data-has-tail", "false");
    // Clean up if long press placed a valid pig
    if (getBoardCell(holdRow, holdCol).getAttribute("data-has-pig") === "true") {
      doubleTapCell(holdRow, holdCol);
    }

    // Add manual tail, then switch to I'm Pro (shows Pro on button) -> clears/hides tails while keeping pigs
    singleTapCell(noteRow, noteCol);
    expect(getBoardCell(noteRow, noteCol)).toHaveAttribute("data-has-tail", "true");
    fireEvent.click(screen.getByRole("button", { name: "Tail mode: Manual" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: "I'm Pro" }));
    expect(screen.getByRole("button", { name: "Tail mode: I'm Pro" })).toHaveTextContent("Pro");
    expect(getBoardCell(noteRow, noteCol)).toHaveAttribute("data-has-tail", "false");
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("2/5");

    // Switching back to Manual keeps old cleared manual annotations gone
    fireEvent.click(screen.getByRole("button", { name: "Tail mode: I'm Pro" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Manual" }));
    expect(getBoardCell(noteRow, noteCol)).toHaveAttribute("data-has-tail", "false");

    // Add a manual tail and trigger Restart -> Confirm clears pigs, manual tails, resets timer, and preserves exact same puzzle (no new generation)
    singleTapCell(noteRow, noteCol);
    expect(getBoardCell(noteRow, noteCol)).toHaveAttribute("data-has-tail", "true");

    fireEvent.click(screen.getByRole("button", { name: "Restart" }));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    expect(ascCalls).toEqual([1]); // Never regenerated on Restart!
    expect(screen.getByText("Level 1 / 49")).toBeInTheDocument();
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("0/5");
    expect(screen.getByTestId("pandhidoku-timer")).toHaveTextContent("00:00");
    expect(getBoardCell(noteRow, noteCol)).toHaveAttribute("data-has-tail", "false");
    expect(getBoardCell(sol0.row, sol0.col)).toHaveAttribute("data-has-pig", "false");
    expect(getBoardCell(0, 0)).toHaveAttribute("data-region", String(fixedLevel1.regions[0]![0]!));

    // Solve Level 1 -> timer stops and Next Level advances
    solveGridViaKeyboard(5, fixedLevel1);
    expect(screen.getByText("Puzzle Solved!")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next Level" }));
    expect(screen.getByText("Level 2 / 49")).toBeInTheDocument();
    expect(screen.getByTestId("pandhidoku-timer")).toHaveTextContent("00:00");
  });

  it("supports Random mode (7x7 to 11x11), non-regenerating Restart, Go Again freshness, and independence from Levels", () => {
    const tracker = createDeterministicGenerators();
    const puzzlesBySize = new Map<PandhidokuRandomSize, PandhidokuPuzzle[]>();

    const customGenerators = {
      ...tracker.generators,
      generateRandom: (size: PandhidokuRandomSize) => {
        const generated = tracker.generators.generateRandom(size);
        const list = puzzlesBySize.get(size) ?? [];
        list.push(generated);
        puzzlesBySize.set(size, list);
        return generated;
      },
    };

    const { container } = render(<PandhidokuConsole generators={customGenerators} />);

    fireEvent.click(screen.getByRole("radio", { name: /Random/i }));
    fireEvent.click(screen.getByRole("radio", { name: "11×11" }));
    fireEvent.click(screen.getByRole("button", { name: "Go" }));

    expect(container.textContent).not.toMatch(/Random Grid/i);
    expect(container.textContent).not.toMatch(/Ascending Levels/i);

    const modeRow = screen.getByLabelText("Pandhidoku mode and progress");
    expect(within(modeRow).queryByRole("combobox")).not.toBeInTheDocument();
    expect(within(modeRow).getByText("Random")).toBeInTheDocument();
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("0/11");
    expect(document.querySelectorAll("button[data-row][data-col]")).toHaveLength(121);
    expect(getBoardCell(0, 0)).toHaveClass("aspect-square", "w-full");

    // All 11 region colors appear in priority order on an 11x11 board
    const seenRegionColors = new Set<string>();
    for (let r = 0; r < 11; r += 1) {
      for (let c = 0; c < 11; c += 1) {
        const hex = getBoardCell(r, c).getAttribute("data-region-color");
        if (hex) seenRegionColors.add(hex);
      }
    }
    expect(seenRegionColors.size).toBe(11);

    const first11 = puzzlesBySize.get(11)![0]!;
    fireEvent.keyDown(getBoardCell(first11.solution[0]!.row, first11.solution[0]!.col), {
      key: "Enter",
    });
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("1/11");

    // Restart in Random mode retains the exact same generated puzzle
    fireEvent.click(screen.getByRole("button", { name: "Restart" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    expect(puzzlesBySize.get(11)).toHaveLength(1);
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("0/11");

    solveGridViaKeyboard(11, first11);
    expect(screen.getByText("Puzzle Solved!")).toBeInTheDocument();

    // Go Again generates a fresh 11x11 puzzle and stays in gameplay
    fireEvent.click(screen.getByRole("button", { name: "Go Again" }));
    expect(screen.queryByText("Puzzle Solved!")).not.toBeInTheDocument();
    expect(puzzlesBySize.get(11)).toHaveLength(2);
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("0/11");

    // Returning to Modes and entering Levels confirms Level 1 / 49 remained untouched
    fireEvent.click(screen.getByRole("button", { name: "Modes" }));
    fireEvent.click(screen.getByRole("radio", { name: /Levels/i }));
    expect(screen.getByText("Level 1 / 49")).toBeInTheDocument();
  });

  it("displays Pandhidoku Master! on completing Level 49 and allows starting a fresh run", () => {
    const tracker = createDeterministicGenerators();
    const lvl49Puzzle = generateUniquePuzzle({
      size: 11,
      seed: "master-lvl49",
      levelSpec: getAscendingLevelSpec(49),
    });

    const nearEndState: PandhidokuSessionState = {
      ...createInitialSessionState(),
      screen: "playing",
      selectedModePreview: "ascending",
      activeMode: "ascending",
      tailMode: "automatic",
      ascendingCurrentLevel: 49,
      ascendingHighestUnlockedLevel: 49,
      ascendingCompletedLevels: Array.from({ length: 48 }, (_, idx) => idx + 1),
      activePuzzle: {
        puzzle: lvl49Puzzle,
        placements: [],
        manualTails: [],
        status: "playing",
        hasStartedTimer: false,
        lastFeedback: null,
      },
    };

    render(<PandhidokuConsole generators={tracker.generators} initialState={nearEndState} />);

    expect(screen.getByText("Level 49 / 49")).toBeInTheDocument();
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("0/11");

    solveGridViaKeyboard(11, lvl49Puzzle);

    expect(screen.getByText("Pandhidoku Master!")).toBeInTheDocument();
    expect(screen.getByText("49 / 49 Levels Completed")).toBeInTheDocument();
    expect(screen.getByText(/All 49 levels completed/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Start Fresh Run" }));
    expect(screen.queryByText("Pandhidoku Master!")).not.toBeInTheDocument();
    expect(screen.getByText("Level 1 / 49")).toBeInTheDocument();
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("0/5");
  });

  it("uses zero browser storage and discards all progress on page refresh", () => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    const localSetSpy = vi.spyOn(window.localStorage, "setItem");
    const protoSetSpy = vi.spyOn(Storage.prototype, "setItem");

    const tracker = createDeterministicGenerators();
    const firstPuzzle = generateUniquePuzzle({
      size: 5 as PandhidokuGridSize,
      seed: "no-persist-lvl1",
      levelSpec: getAscendingLevelSpec(1),
    });
    const customGenerators = {
      ...tracker.generators,
      generateAscending: (level: number) =>
        level === 1 ? firstPuzzle : tracker.generators.generateAscending(level),
    };

    const { unmount } = render(<PandhidokuConsole generators={customGenerators} />);
    fireEvent.click(screen.getByRole("radio", { name: /Levels/i }));
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    solveGridViaKeyboard(5, firstPuzzle);
    fireEvent.click(screen.getByRole("button", { name: "Next Level" }));
    expect(screen.getByText("Level 2 / 49")).toBeInTheDocument();

    expect(localSetSpy).not.toHaveBeenCalled();
    expect(protoSetSpy).not.toHaveBeenCalled();
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
    expect(document.cookie).toBe("");

    // Simulate page refresh
    unmount();
    render(<PandhidokuPage />);

    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Levels/i })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Random/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: /Levels/i }));
    expect(screen.getByText("Level 1 / 49")).toBeInTheDocument();
  });

  it("confirms Reveal before ending the round, displays a distinct revealed state, locks the board, and supports Restart", () => {
    vi.useFakeTimers();

    const fixedLevel1 = generateUniquePuzzle({
      size: 5,
      seed: "reveal-test-lvl1",
      levelSpec: getAscendingLevelSpec(1),
    });

    const generators = {
      generateAscending: () => fixedLevel1,
      generateRandom: (size: PandhidokuRandomSize) =>
        generateUniquePuzzle({ size, seed: `reveal-rnd-${size}` }),
    };

    render(<PandhidokuConsole generators={generators} />);
    fireEvent.click(screen.getByRole("radio", { name: /Levels/i }));
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    // Place one valid pig to start timer
    const sol0 = fixedLevel1.solution[0]!;
    longPressCell(sol0.row, sol0.col);
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("1/5");

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByTestId("pandhidoku-timer")).toHaveTextContent("00:03");

    // Clicking Reveal opens confirmation dialog without revealing silently
    fireEvent.click(screen.getByRole("button", { name: "Reveal" }));
    const confirmDialog = screen.getByRole("alertdialog");
    expect(
      within(confirmDialog).getByText(
        "Are you sure you want to reveal the solution? This will end your current round.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("1/5");

    // Cancel closes dialog without changing game
    fireEvent.click(within(confirmDialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("1/5");

    // Confirming Reveal displays full solution, stops timer, locks cells, and renders distinct revealed banner
    fireEvent.click(screen.getByRole("button", { name: "Reveal" }));
    fireEvent.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "Reveal" }),
    );

    expect(screen.getByTestId("pandhidoku-revealed-banner")).toBeInTheDocument();
    expect(screen.getByText("Solution Revealed")).toBeInTheDocument();
    expect(screen.queryByText("Puzzle Solved!")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Next Level" })).not.toBeInTheDocument();
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("5/5");

    // Every solution cell shows a pig and further interaction is prevented
    for (const cell of fixedLevel1.solution) {
      expect(getBoardCell(cell.row, cell.col)).toHaveAttribute("data-has-pig", "true");
    }
    doubleTapCell(sol0.row, sol0.col);
    expect(getBoardCell(sol0.row, sol0.col)).toHaveAttribute("data-has-pig", "true");

    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByTestId("pandhidoku-timer")).toHaveTextContent("00:03");

    // Restart from revealed state clears pigs & resets timer on the same puzzle
    const controlRow = screen.getByLabelText("Pandhidoku controls");
    fireEvent.click(within(controlRow).getByRole("button", { name: "Restart" }));
    expect(screen.queryByTestId("pandhidoku-revealed-banner")).not.toBeInTheDocument();
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("0/5");
    expect(screen.getByTestId("pandhidoku-timer")).toHaveTextContent("00:00");
    expect(screen.getByText("Level 1 / 49")).toBeInTheDocument();
  });
});
