import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import PandhidokuPage from "@/app/fyugos/pandhidoku/page";
import { PandhidokuConsole } from "@/components/fyugos/pandhidoku/PandhidokuConsole";
import { getAscendingLevelSpec } from "@/lib/fyugos/pandhidoku/config";
import { createInitialSessionState } from "@/lib/fyugos/pandhidoku/gameplay";
import { generateUniquePuzzle } from "@/lib/fyugos/pandhidoku/generator";
import type {
  PandhidokuGridSize,
  PandhidokuPuzzle,
  PandhidokuRandomSize,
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

function solveGridViaDom(size: number, puzzle: PandhidokuPuzzle) {
  expect(puzzle.size).toBe(size);
  for (const cell of puzzle.solution) {
    fireEvent.click(getBoardCell(cell.row, cell.col));
  }
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Pandhidoku interface, gameplay, timer, and no-persistence integration", () => {
  it("renders centered title row, far-right Info popover, mascot intro, and mode choices without generating a puzzle early", () => {
    const tracker = createDeterministicGenerators();
    render(<PandhidokuConsole generators={tracker.generators} />);

    // Standardized centered title row
    const heading = screen.getByRole("heading", { level: 1, name: "Pandhidoku" });
    expect(heading).toBeInTheDocument();
    expect(heading.closest("div")).toHaveClass("text-center");
    expect(screen.getByText("The Pig Logic Puzzle")).toBeInTheDocument();

    const infoBtn = screen.getByRole("button", { name: "Instructions" });
    expect(infoBtn).toHaveClass("justify-self-end");
    fireEvent.click(infoBtn);
    expect(screen.getByText("How to Play")).toBeInTheDocument();
    expect(screen.getByText(/Row rule:/i)).toBeInTheDocument();
    fireEvent.click(infoBtn);
    expect(screen.queryByText("How to Play")).not.toBeInTheDocument();

    // Intro copy & pink pig mascot
    expect(
      screen.getByText(
        "Place your little pig in every row, column, and coloured region. Keep the pigs apart and solve the puzzle!",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Pandhidoku pink pig mascot" })).toBeInTheDocument();

    // Prohibited chrome absent
    expect(screen.queryByRole("link", { name: /Exit Fyugo/i })).not.toBeInTheDocument();
    expect(screen.queryByText("izuzu")).not.toBeInTheDocument();

    // Exact two modes displayed; no puzzle generated before Start or Go
    expect(screen.getByRole("radio", { name: /Ascending Levels/i })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Random Grid/i })).toBeInTheDocument();
    expect(document.querySelector('[role="grid"]')).not.toBeInTheDocument();
    expect(tracker.generatedAscendingLevels).toHaveLength(0);
    expect(tracker.generatedRandomSizes).toHaveLength(0);

    // Selecting Ascending Levels shows level-mode intro and Start button (still no puzzle generated)
    fireEvent.click(screen.getByRole("radio", { name: /Ascending Levels/i }));
    expect(screen.getByText(/49-Level Spatial Progression/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
    expect(tracker.generatedAscendingLevels).toHaveLength(0);

    // Selecting Random Grid shows 7x7..11x11 (default 7x7) and Go button (still no puzzle generated)
    fireEvent.click(screen.getByRole("radio", { name: /Random Grid/i }));
    const sizeGroup = screen.getByRole("radiogroup", { name: "Random Grid size" });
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

  it("validates placements, highlights guidance, removes pigs, runs timer on first valid move, and handles Ascending Levels + Restart", () => {
    vi.useFakeTimers();

    const fixedLevel1 = generateUniquePuzzle({
      size: 5,
      seed: "fixed-ui-lvl1",
      levelSpec: getAscendingLevelSpec(1),
    });
    const fixedLevel1Restart = generateUniquePuzzle({
      size: 5,
      seed: "fixed-ui-lvl1-restart",
      levelSpec: getAscendingLevelSpec(1),
    });
    const fixedLevel2 = generateUniquePuzzle({
      size: 5,
      seed: "fixed-ui-lvl2",
      levelSpec: getAscendingLevelSpec(2),
    });

    let lvl1Calls = 0;
    const generators = {
      generateAscending: (level: number): PandhidokuPuzzle => {
        if (level === 1) {
          lvl1Calls += 1;
          return lvl1Calls === 1 ? fixedLevel1 : fixedLevel1Restart;
        }
        return fixedLevel2;
      },
      generateRandom: (size: PandhidokuRandomSize) =>
        generateUniquePuzzle({ size, seed: `fixed-rnd-${size}` }),
    };

    render(<PandhidokuConsole generators={generators} />);

    fireEvent.click(screen.getByRole("radio", { name: /Ascending Levels/i }));
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    expect(screen.getByText("Ascending Levels")).toBeInTheDocument();
    expect(screen.getByText("5×5")).toBeInTheDocument();
    expect(screen.getByText("Level 1 / 49")).toBeInTheDocument();
    expect(screen.getByText("Round 1 / 7")).toBeInTheDocument();
    expect(screen.getByText("Time: 00:00")).toBeInTheDocument();
    expect(document.querySelectorAll("button[data-row][data-col]")).toHaveLength(25);

    // Timer does not start before first valid placement
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByText("Time: 00:00")).toBeInTheDocument();

    // Selecting/focusing a cell highlights its row, column, region, and adjacent cells
    const sol0 = fixedLevel1.solution[0]!;
    const targetCell = getBoardCell(sol0.row, sol0.col);
    fireEvent.focus(targetCell);
    expect(targetCell).toHaveAttribute("data-selected", "true");
    expect(targetCell).toHaveAttribute("data-highlight-row", "true");
    expect(targetCell).toHaveAttribute("data-highlight-col", "true");
    expect(targetCell).toHaveAttribute("data-highlight-region", "true");

    const sameRowOtherCol = (sol0.col + 2) % 5;
    expect(getBoardCell(sol0.row, sameRowOtherCol)).toHaveAttribute("data-highlight-row", "true");
    const sameColOtherRow = (sol0.row + 2) % 5;
    expect(getBoardCell(sameColOtherRow, sol0.col)).toHaveAttribute("data-highlight-col", "true");
    const adjRow = sol0.row === 0 ? 1 : sol0.row - 1;
    const adjCol = sol0.col === 0 ? 1 : sol0.col - 1;
    expect(getBoardCell(adjRow, adjCol)).toHaveAttribute("data-highlight-adjacent", "true");

    // Place first valid pig -> starts timer
    fireEvent.click(targetCell);
    expect(targetCell).toHaveAttribute("data-has-pig", "true");
    expect(screen.getByText("Pigs: 1 / 5")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByText("Time: 00:03")).toBeInTheDocument();

    // Invalid row placement -> concise message, timer not reset or stopped
    fireEvent.click(getBoardCell(sol0.row, sameRowOtherCol));
    expect(screen.getByText("This row already has a pig.")).toBeInTheDocument();
    expect(screen.getByText("Pigs: 1 / 5")).toBeInTheDocument();
    expect(screen.getByText("Time: 00:03")).toBeInTheDocument();

    // Invalid column placement -> concise message
    fireEvent.click(getBoardCell(sameColOtherRow, sol0.col));
    expect(screen.getByText("This column already has a pig.")).toBeInTheDocument();

    // Invalid region placement -> concise message
    const reg0 = fixedLevel1.regions[sol0.row]![sol0.col]!;
    let sameRegDiffRowCol: { row: number; col: number } | null = null;
    for (let r = 0; r < 5; r += 1) {
      for (let c = 0; c < 5; c += 1) {
        if (fixedLevel1.regions[r]![c] === reg0 && r !== sol0.row && c !== sol0.col) {
          sameRegDiffRowCol = { row: r, col: c };
        }
      }
    }
    if (sameRegDiffRowCol) {
      fireEvent.click(getBoardCell(sameRegDiffRowCol.row, sameRegDiffRowCol.col));
      expect(screen.getByText("This region already has a pig.")).toBeInTheDocument();
    }

    // Invalid adjacent placement in different region -> concise message
    let adjDiffReg: { row: number; col: number } | null = null;
    for (const dr of [-1, 1]) {
      for (const dc of [-1, 1]) {
        const rr = sol0.row + dr;
        const cc = sol0.col + dc;
        if (rr >= 0 && rr < 5 && cc >= 0 && cc < 5 && fixedLevel1.regions[rr]![cc] !== reg0) {
          adjDiffReg = { row: rr, col: cc };
        }
      }
    }
    if (adjDiffReg) {
      fireEvent.click(getBoardCell(adjDiffReg.row, adjDiffReg.col));
      expect(screen.getByText("Pigs cannot touch, even diagonally.")).toBeInTheDocument();
    }

    // Remove placed pig via Remove Pig button, then place and remove by clicking again
    fireEvent.focus(targetCell);
    fireEvent.click(screen.getByRole("button", { name: "Remove Pig" }));
    expect(targetCell).toHaveAttribute("data-has-pig", "false");
    expect(screen.getByText("Pigs: 0 / 5")).toBeInTheDocument();

    fireEvent.click(targetCell);
    expect(targetCell).toHaveAttribute("data-has-pig", "true");
    fireEvent.keyDown(targetCell, { key: "Delete" });
    expect(targetCell).toHaveAttribute("data-has-pig", "false");

    fireEvent.click(targetCell);
    expect(targetCell).toHaveAttribute("data-has-pig", "true");
    fireEvent.click(targetCell);
    expect(targetCell).toHaveAttribute("data-has-pig", "false");

    // Re-place 1 pig, then Restart -> Confirm resets board & timer without advancing level
    fireEvent.click(targetCell);
    fireEvent.click(screen.getByRole("button", { name: "Restart" }));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    expect(screen.getByText("Level 1 / 49")).toBeInTheDocument();
    expect(screen.getByText("Round 1 / 7")).toBeInTheDocument();
    expect(screen.getByText("Pigs: 0 / 5")).toBeInTheDocument();
    expect(screen.getByText("Time: 00:00")).toBeInTheDocument();

    // Solve restarted Level 1 after advancing 5s -> timer stops at 00:05 and shows Next Level
    fireEvent.click(
      getBoardCell(fixedLevel1Restart.solution[0]!.row, fixedLevel1Restart.solution[0]!.col),
    );
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    for (let idx = 1; idx < fixedLevel1Restart.solution.length; idx += 1) {
      const cell = fixedLevel1Restart.solution[idx]!;
      fireEvent.click(getBoardCell(cell.row, cell.col));
    }

    expect(screen.getByText("Puzzle Solved!")).toBeInTheDocument();
    expect(
      screen.getByText(/Level 1 \/ 49 · Round 1 \/ 7 · 5×5 · Time: 00:05/i),
    ).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByText("Time: 00:05")).toBeInTheDocument();

    // Next Level advances to Level 2 / 49, Round 2 / 7, resets timer
    fireEvent.click(screen.getByRole("button", { name: "Next Level" }));
    expect(screen.getByText("Level 2 / 49")).toBeInTheDocument();
    expect(screen.getByText("Round 2 / 7")).toBeInTheDocument();
    expect(screen.getByText("Time: 00:00")).toBeInTheDocument();
    expect(screen.queryByText("Puzzle Solved!")).not.toBeInTheDocument();
  });

  it("supports Random Grid 7x7 through 11x11, Go Again retaining selected size, and independence from Ascending progression", () => {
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

    render(<PandhidokuConsole generators={customGenerators} />);

    fireEvent.click(screen.getByRole("radio", { name: /Random Grid/i }));
    fireEvent.click(screen.getByRole("radio", { name: "11×11" }));
    fireEvent.click(screen.getByRole("button", { name: "Go" }));

    expect(screen.getByText("Random Grid")).toBeInTheDocument();
    expect(screen.getAllByText("11×11").length).toBeGreaterThanOrEqual(1);
    expect(document.querySelectorAll("button[data-row][data-col]")).toHaveLength(121);
    expect(getBoardCell(0, 0)).toHaveClass("aspect-square", "w-full");

    const first11 = puzzlesBySize.get(11)![0]!;
    solveGridViaDom(11, first11);

    expect(screen.getByText("Puzzle Solved!")).toBeInTheDocument();
    expect(screen.getByText(/Grid: 11×11/i)).toBeInTheDocument();

    // Go Again generates fresh 11x11 puzzle and stays in gameplay
    fireEvent.click(screen.getByRole("button", { name: "Go Again" }));
    expect(screen.queryByText("Puzzle Solved!")).not.toBeInTheDocument();
    expect(screen.getAllByText("11×11").length).toBeGreaterThanOrEqual(1);
    expect(puzzlesBySize.get(11)).toHaveLength(2);
    expect(screen.getByText("Pigs: 0 / 11")).toBeInTheDocument();

    // Returning to mode selection and selecting Ascending Levels confirms it stayed at Level 1 / 49
    fireEvent.click(screen.getByRole("button", { name: "Modes" }));
    fireEvent.click(screen.getByRole("radio", { name: /Ascending Levels/i }));
    expect(screen.getByText("Level 1 / 49 · Round 1 / 7")).toBeInTheDocument();
  });

  it("displays Pandhidoku Master! on completing Level 49 and allows starting a fresh ascending run", () => {
    const tracker = createDeterministicGenerators();
    const lvl49Puzzle = generateUniquePuzzle({
      size: 11,
      seed: "master-lvl49",
      levelSpec: getAscendingLevelSpec(49),
    });

    const nearEndState = {
      ...createInitialSessionState(),
      screen: "playing" as const,
      selectedModePreview: "ascending" as const,
      activeMode: "ascending" as const,
      ascendingCurrentLevel: 49,
      ascendingHighestUnlockedLevel: 49,
      ascendingCompletedLevels: Array.from({ length: 48 }, (_, idx) => idx + 1),
      activePuzzle: {
        puzzle: lvl49Puzzle,
        placements: [],
        status: "playing" as const,
        hasStartedTimer: false,
        lastFeedback: null,
      },
    };

    render(<PandhidokuConsole generators={tracker.generators} initialState={nearEndState} />);

    expect(screen.getByText("Level 49 / 49")).toBeInTheDocument();
    expect(screen.getByText("Round 7 / 7")).toBeInTheDocument();
    expect(screen.getByText("11×11")).toBeInTheDocument();

    solveGridViaDom(11, lvl49Puzzle);

    expect(screen.getByText("Pandhidoku Master!")).toBeInTheDocument();
    expect(screen.getByText("49 / 49 Levels Completed")).toBeInTheDocument();
    expect(screen.getByText(/All 49 levels completed/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Start Fresh Run" }));
    expect(screen.queryByText("Pandhidoku Master!")).not.toBeInTheDocument();
    expect(screen.getByText("Level 1 / 49")).toBeInTheDocument();
    expect(screen.getByText("Round 1 / 7")).toBeInTheDocument();
    expect(screen.getByText("5×5")).toBeInTheDocument();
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
    fireEvent.click(screen.getByRole("radio", { name: /Ascending Levels/i }));
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    solveGridViaDom(5, firstPuzzle);
    fireEvent.click(screen.getByRole("button", { name: "Next Level" }));
    expect(screen.getByText("Level 2 / 49")).toBeInTheDocument();

    // Zero browser storage writes during Pandhidoku gameplay
    expect(localSetSpy).not.toHaveBeenCalled();
    expect(protoSetSpy).not.toHaveBeenCalled();
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
    expect(document.cookie).toBe("");

    // Simulate full page refresh / remount of /fyugos/pandhidoku
    unmount();
    render(<PandhidokuPage />);

    // Returns to mode-selection screen with Level 1 / 49 and zero restored progress
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Ascending Levels/i })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Random Grid/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: /Ascending Levels/i }));
    expect(screen.getByText("Level 1 / 49 · Round 1 / 7")).toBeInTheDocument();
  });
});
