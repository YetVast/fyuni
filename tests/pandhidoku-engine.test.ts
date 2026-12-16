import { describe, expect, it } from "vitest";
import {
  ASCENDING_LEVELS,
  PANDHIDOKU_ASCENDING_SIZES,
  PANDHIDOKU_DEFAULT_RANDOM_SIZE,
  PANDHIDOKU_DEFAULT_TAIL_MODE,
  PANDHIDOKU_RANDOM_SIZES,
  PANDHIDOKU_REGION_COLORS,
  PANDHIDOKU_ROUNDS_PER_SIZE,
  PANDHIDOKU_TAIL_MODE_OPTIONS,
  PANDHIDOKU_TOTAL_LEVELS,
  formatElapsedTime,
  getAscendingLevelSpec,
  getRegionColorToken,
} from "@/lib/fyugos/pandhidoku/config";
import { analyzeDifficulty } from "@/lib/fyugos/pandhidoku/difficulty";
import {
  PANDHIDOKU_FEEDBACK,
  computeAutomaticTailCells,
  createInitialSessionState,
  getPublicPuzzleSnapshot,
  isCellBlockedByAdjacentPig,
  isPuzzleSolved,
  pandhidokuReducer,
  validatePigPlacement,
} from "@/lib/fyugos/pandhidoku/gameplay";
import {
  generateAscendingPuzzle,
  generateRandomGridPuzzle,
  generateUniquePuzzle,
} from "@/lib/fyugos/pandhidoku/generator";
import {
  generateOrganicRegions,
  hasLinearStripRegion,
  isRegionConnected,
  validateRegions,
} from "@/lib/fyugos/pandhidoku/regions";
import { createSeededRng } from "@/lib/fyugos/pandhidoku/rng";
import {
  generateSolution,
  isValidSolution,
  solutionsEqual,
} from "@/lib/fyugos/pandhidoku/solution";
import { solvePuzzle, verifyUniquePuzzle } from "@/lib/fyugos/pandhidoku/solver";
import type {
  PandhidokuGridSize,
  PandhidokuPuzzle,
  PandhidokuRandomSize,
  PandhidokuSessionState,
} from "@/lib/fyugos/pandhidoku/types";

describe("Pandhidoku solution generation", () => {
  it("generates valid N-pig arrangements for all grid sizes 5x5 through 11x11", () => {
    for (const size of PANDHIDOKU_ASCENDING_SIZES) {
      for (let sample = 0; sample < 20; sample += 1) {
        const rng = createSeededRng(`sol-${size}-${sample}`);
        const solution = generateSolution(size, rng);

        expect(solution).toHaveLength(size);
        expect(isValidSolution(solution, size)).toBe(true);

        const rows = new Set(solution.map((cell) => cell.row));
        const cols = new Set(solution.map((cell) => cell.col));
        expect(rows.size).toBe(size);
        expect(cols.size).toBe(size);

        for (let i = 0; i < solution.length; i += 1) {
          for (let j = i + 1; j < solution.length; j += 1) {
            const a = solution[i]!;
            const b = solution[j]!;
            const dr = Math.abs(a.row - b.row);
            const dc = Math.abs(a.col - b.col);
            // No horizontal, vertical, or diagonal adjacency
            expect(Math.max(dr, dc)).toBeGreaterThan(1);
          }
        }
      }
    }
  });
});

describe("Pandhidoku region generation", () => {
  it("creates N connected, non-overlapping regions covering the full board with one pig per region", () => {
    for (const size of PANDHIDOKU_ASCENDING_SIZES) {
      for (let sample = 0; sample < 8; sample += 1) {
        const rng = createSeededRng(`reg-${size}-${sample}`);
        const solution = generateSolution(size, rng);
        const regions = generateOrganicRegions(size, solution, rng);

        expect(validateRegions(regions, size, solution)).toBe(true);

        const counts = new Int32Array(size);
        for (let r = 0; r < size; r += 1) {
          for (let c = 0; c < size; c += 1) {
            const id = regions[r]![c]!;
            expect(id).toBeGreaterThanOrEqual(0);
            expect(id).toBeLessThan(size);
            counts[id]! += 1;
          }
        }

        for (let id = 0; id < size; id += 1) {
          expect(counts[id]!).toBeGreaterThanOrEqual(1);
          expect(isRegionConnected(regions, id, size)).toBe(true);
        }
      }
    }
  });
});

describe("Pandhidoku uniqueness solver", () => {
  it("rejects zero-solution and multiple-solution puzzles and accepts unique puzzles", () => {
    // Zero-solution 5x5 layout: region 0 spans only row 0 cols 0..1, region 1 spans row 0 cols 2..4
    // Wait: both regions 0 and 1 are exclusively in row 0 -> impossible to place 1 pig per row and per region!
    const zeroSolutionRegions = [
      [0, 0, 1, 1, 1],
      [2, 2, 3, 3, 4],
      [2, 2, 3, 3, 4],
      [2, 3, 3, 4, 4],
      [2, 4, 4, 4, 4],
    ];
    const zeroRes = solvePuzzle(zeroSolutionRegions, 5, 2);
    expect(zeroRes.count).toBe(0);
    expect(verifyUniquePuzzle(zeroSolutionRegions, 5).unique).toBe(false);

    // Multi-solution 5x5 layout: each row IS its own region -> all 14 valid 5x5 placements are solutions!
    const multiSolutionRegions = [
      [0, 0, 0, 0, 0],
      [1, 1, 1, 1, 1],
      [2, 2, 2, 2, 2],
      [3, 3, 3, 3, 3],
      [4, 4, 4, 4, 4],
    ];
    const multiRes = solvePuzzle(multiSolutionRegions, 5, 2);
    expect(multiRes.count).toBe(2); // Stops counting at 2
    expect(multiRes.solutions).toHaveLength(2);
    expect(solutionsEqual(multiRes.solutions[0]!, multiRes.solutions[1]!)).toBe(false);
    expect(verifyUniquePuzzle(multiSolutionRegions, 5).unique).toBe(false);

    // Generated puzzle must be unique and free of 1D strips
    for (const size of PANDHIDOKU_ASCENDING_SIZES) {
      const puzzle = generateUniquePuzzle({ size, seed: `unique-check-${size}` });
      const verified = verifyUniquePuzzle(puzzle.regions, size);
      expect(verified.unique).toBe(true);
      expect(verified.solutionCount).toBe(1);
      expect(solutionsEqual(verified.solution!, puzzle.solution)).toBe(true);
      expect(hasLinearStripRegion(puzzle.regions, size)).toBe(false);
    }
  });
});

describe("Pandhidoku 49-level Ascending progression and difficulty calibration", () => {
  it("defines exactly 49 deterministic levels with 7 rounds per grid size from 5x5 to 11x11", () => {
    expect(ASCENDING_LEVELS).toHaveLength(PANDHIDOKU_TOTAL_LEVELS);
    expect(PANDHIDOKU_TOTAL_LEVELS).toBe(49);

    const expectedRanges: Array<{ start: number; end: number; size: PandhidokuGridSize }> = [
      { start: 1, end: 7, size: 5 },
      { start: 8, end: 14, size: 6 },
      { start: 15, end: 21, size: 7 },
      { start: 22, end: 28, size: 8 },
      { start: 29, end: 35, size: 9 },
      { start: 36, end: 42, size: 10 },
      { start: 43, end: 49, size: 11 },
    ];

    for (const range of expectedRanges) {
      let count = 0;
      for (let lvl = range.start; lvl <= range.end; lvl += 1) {
        count += 1;
        const spec = getAscendingLevelSpec(lvl);
        expect(spec.level).toBe(lvl);
        expect(spec.gridSize).toBe(range.size);
        expect(spec.round).toBe(lvl - range.start + 1);
      }
      expect(count).toBe(PANDHIDOKU_ROUNDS_PER_SIZE);
    }
  });

  it("generates unique, valid puzzles across all 49 Ascending levels with progressive difficulty", () => {
    const startMs = Date.now();

    for (const size of PANDHIDOKU_ASCENDING_SIZES) {
      const baseLevel = (size - 5) * 7 + 1;
      const round1 = generateAscendingPuzzle(baseLevel, `asc-test-${baseLevel}`);
      const round7 = generateAscendingPuzzle(baseLevel + 6, `asc-test-${baseLevel + 6}`);

      expect(round1.size).toBe(size);
      expect(round7.size).toBe(size);
      expect(verifyUniquePuzzle(round1.regions, size).unique).toBe(true);
      expect(verifyUniquePuzzle(round7.regions, size).unique).toBe(true);
      expect(round7.difficulty.score).toBeGreaterThanOrEqual(round1.difficulty.score);
    }

    // Verify every single level 1..49 generates a unique valid puzzle with matching spec
    for (let level = 1; level <= 49; level += 1) {
      const spec = getAscendingLevelSpec(level);
      const puzzle = generateAscendingPuzzle(level, `full-asc-${level}`);
      expect(puzzle.size).toBe(spec.gridSize);
      expect(puzzle.levelSpec?.level).toBe(level);
      expect(puzzle.levelSpec?.round).toBe(spec.round);
      expect(verifyUniquePuzzle(puzzle.regions, puzzle.size).unique).toBe(true);
      expect(hasLinearStripRegion(puzzle.regions, puzzle.size)).toBe(false);
    }

    const elapsedMs = Date.now() - startMs;
    expect(elapsedMs).toBeLessThan(15000);
  }, 15000);
});

describe("Pandhidoku Random Grid generation and gameplay reducer", () => {
  it("supports all 5 Random Grid sizes (7x7 to 11x11) with default 7x7", () => {
    expect(PANDHIDOKU_RANDOM_SIZES).toEqual([7, 8, 9, 10, 11]);
    expect(PANDHIDOKU_DEFAULT_RANDOM_SIZE).toBe(7);

    for (const size of PANDHIDOKU_RANDOM_SIZES) {
      const puzzleA = generateRandomGridPuzzle(size, `rnd-${size}-a`);
      const puzzleB = generateRandomGridPuzzle(size, `rnd-${size}-b`);
      expect(puzzleA.size).toBe(size);
      expect(puzzleB.size).toBe(size);
      expect(verifyUniquePuzzle(puzzleA.regions, size).unique).toBe(true);
      expect(verifyUniquePuzzle(puzzleB.regions, size).unique).toBe(true);
      expect(solutionsEqual(puzzleA.solution, puzzleB.solution)).toBe(false);
    }
  });

  it("enforces placement constraints, protects solution, tracks ascending unlocks, and keeps modes independent", () => {
    const mockPuzzle = (size: PandhidokuGridSize, level?: number): PandhidokuPuzzle => {
      const base = generateUniquePuzzle({ size, seed: `mock-${size}-${level ?? "rnd"}` });
      return level
        ? {
            ...base,
            levelSpec: getAscendingLevelSpec(level),
          }
        : base;
    };

    let restartCounter = 0;
    const generators = {
      generateAscending: (level: number) => {
        restartCounter += 1;
        return generateUniquePuzzle({
          size: getAscendingLevelSpec(level).gridSize,
          seed: `stub-asc-${level}-${restartCounter}`,
          levelSpec: getAscendingLevelSpec(level),
        });
      },
      generateRandom: (size: PandhidokuRandomSize) => {
        restartCounter += 1;
        return generateUniquePuzzle({
          size,
          seed: `stub-rnd-${size}-${restartCounter}`,
        });
      },
    };

    // Initial state must not generate any puzzle
    let state = createInitialSessionState();
    expect(state.screen).toBe("mode-selection");
    expect(state.activePuzzle).toBeNull();
    expect(state.ascendingCurrentLevel).toBe(1);
    expect(state.randomSelectedSize).toBe(7);

    // Start Ascending Level 1 (5x5)
    state = pandhidokuReducer(state, { type: "start-ascending" }, generators);
    expect(state.screen).toBe("playing");
    expect(state.activeMode).toBe("ascending");
    expect(state.activePuzzle).not.toBeNull();
    const firstPuzzle = state.activePuzzle!.puzzle;
    expect(firstPuzzle.size).toBe(5);

    // Public snapshot must hide solution
    const publicSnap = getPublicPuzzleSnapshot(firstPuzzle);
    expect("solution" in publicSnap).toBe(false);

    // Invalid placement before first valid pig (e.g., out-of-bounds) must NOT start timer
    state = pandhidokuReducer(state, { type: "place-pig", row: -1, col: 0 }, generators);
    expect(state.activePuzzle!.hasStartedTimer).toBe(false);
    expect(state.activePuzzle!.placements).toHaveLength(0);

    const sol0 = firstPuzzle.solution[0]!;
    const sol1 = firstPuzzle.solution[1]!;

    // Place valid pig #1 -> starts timer flag
    state = pandhidokuReducer(
      state,
      { type: "place-pig", row: sol0.row, col: sol0.col },
      generators,
    );
    expect(state.activePuzzle!.placements).toHaveLength(1);
    expect(state.activePuzzle!.hasStartedTimer).toBe(true);

    // Duplicate placement at same cell rejected
    const dupCheck = validatePigPlacement(state.activePuzzle!, sol0.row, sol0.col);
    expect(dupCheck.valid).toBe(false);

    // Same row conflict
    const otherColInRow = (sol0.col + 2) % 5;
    state = pandhidokuReducer(
      state,
      { type: "place-pig", row: sol0.row, col: otherColInRow },
      generators,
    );
    expect(state.activePuzzle!.placements).toHaveLength(1);
    expect(state.activePuzzle!.lastFeedback).toBe(PANDHIDOKU_FEEDBACK.ROW_CONFLICT);

    // Same column conflict
    const nonAdjRow = (sol0.row + 2) % 5;
    state = pandhidokuReducer(
      state,
      { type: "place-pig", row: nonAdjRow, col: sol0.col },
      generators,
    );
    expect(state.activePuzzle!.placements).toHaveLength(1);
    expect(state.activePuzzle!.lastFeedback).toBe(PANDHIDOKU_FEEDBACK.COL_CONFLICT);

    // Same region conflict (find any other cell in sol0's region not in same row/col)
    const reg0 = firstPuzzle.regions[sol0.row]![sol0.col]!;
    let sameRegCell: { row: number; col: number } | null = null;
    for (let r = 0; r < 5; r += 1) {
      for (let c = 0; c < 5; c += 1) {
        if (firstPuzzle.regions[r]![c] === reg0 && r !== sol0.row && c !== sol0.col) {
          sameRegCell = { row: r, col: c };
        }
      }
    }
    if (sameRegCell) {
      state = pandhidokuReducer(
        state,
        { type: "place-pig", row: sameRegCell.row, col: sameRegCell.col },
        generators,
      );
      expect(state.activePuzzle!.placements).toHaveLength(1);
      expect(state.activePuzzle!.lastFeedback).toBe(PANDHIDOKU_FEEDBACK.REGION_CONFLICT);
    }

    // Diagonal / adjacent conflict (find cell adjacent to sol0 in a DIFFERENT region, row, col)
    let diagCell: { row: number; col: number } | null = null;
    for (const dr of [-1, 1]) {
      for (const dc of [-1, 1]) {
        const rr = sol0.row + dr;
        const cc = sol0.col + dc;
        if (rr >= 0 && rr < 5 && cc >= 0 && cc < 5 && firstPuzzle.regions[rr]![cc] !== reg0) {
          diagCell = { row: rr, col: cc };
        }
      }
    }
    if (diagCell) {
      state = pandhidokuReducer(
        state,
        { type: "place-pig", row: diagCell.row, col: diagCell.col },
        generators,
      );
      expect(state.activePuzzle!.placements).toHaveLength(1);
      expect(state.activePuzzle!.lastFeedback).toBe(PANDHIDOKU_FEEDBACK.ADJACENT_CONFLICT);
    }

    // Adjacency helper check
    expect(
      isCellBlockedByAdjacentPig(
        [{ row: sol0.row, col: sol0.col }],
        sol0.row === 0 ? 1 : sol0.row - 1,
        sol0.col === 0 ? 1 : sol0.col - 1,
      ),
    ).toBe(true);

    // Restart with active progress requires confirmation, preserves exact puzzle, clears pigs & tails, and does NOT advance level
    state = pandhidokuReducer(state, { type: "set-tail-mode", tailMode: "manual" }, generators);
    const nonSolCell = { row: (sol0.row + 2) % 5, col: (sol0.col + 2) % 5 };
    state = pandhidokuReducer(
      state,
      { type: "toggle-manual-tail", row: nonSolCell.row, col: nonSolCell.col },
      generators,
    );
    expect(state.activePuzzle!.manualTails).toHaveLength(1);

    state = pandhidokuReducer(state, { type: "request-restart" }, generators);
    expect(state.pendingConfirmation).toEqual({ type: "restart" });
    state = pandhidokuReducer(state, { type: "confirm-pending" }, generators);
    expect(state.ascendingCurrentLevel).toBe(1);
    expect(state.ascendingHighestUnlockedLevel).toBe(1);
    expect(state.activePuzzle!.placements).toHaveLength(0);
    expect(state.activePuzzle!.manualTails).toHaveLength(0);
    expect(state.activePuzzle!.hasStartedTimer).toBe(false);
    // Restart preserves exact same puzzle ID, regions, and solution
    expect(state.activePuzzle!.puzzle.id).toBe(firstPuzzle.id);
    expect(state.activePuzzle!.puzzle.regions).toEqual(firstPuzzle.regions);
    expect(state.activePuzzle!.puzzle.solution).toEqual(firstPuzzle.solution);

    // Solve Level 1 -> unlocks Level 2 immediately, does NOT auto-advance until next-ascending-level
    const lvl1Sol = state.activePuzzle!.puzzle.solution;
    for (const cell of lvl1Sol) {
      state = pandhidokuReducer(
        state,
        { type: "place-pig", row: cell.row, col: cell.col },
        generators,
      );
    }
    expect(state.activePuzzle!.status).toBe("won");
    expect(isPuzzleSolved(state.activePuzzle!.puzzle, state.activePuzzle!.placements)).toBe(true);
    expect(state.ascendingCurrentLevel).toBe(1);
    expect(state.ascendingHighestUnlockedLevel).toBe(2);

    // Locked level 3 cannot be skipped to
    state = pandhidokuReducer(state, { type: "next-ascending-level" }, generators);
    expect(state.ascendingCurrentLevel).toBe(2);
    state = pandhidokuReducer(state, { type: "next-ascending-level" }, generators);
    expect(state.ascendingCurrentLevel).toBe(2);

    // Random mode independence: playing Random 9x9 does not touch Levels progress
    state = pandhidokuReducer(state, { type: "start-random", size: 9 }, generators);
    expect(state.activeMode).toBe("random");
    expect(state.activePuzzle!.puzzle.size).toBe(9);
    const rndPuzzleBeforeRestart = state.activePuzzle!.puzzle;
    state = pandhidokuReducer(
      state,
      {
        type: "place-pig",
        row: rndPuzzleBeforeRestart.solution[0]!.row,
        col: rndPuzzleBeforeRestart.solution[0]!.col,
      },
      generators,
    );
    // Random Restart preserves the exact same Random puzzle
    state = pandhidokuReducer(state, { type: "request-restart" }, generators);
    state = pandhidokuReducer(state, { type: "confirm-pending" }, generators);
    expect(state.activePuzzle!.puzzle.id).toBe(rndPuzzleBeforeRestart.id);
    expect(state.activePuzzle!.placements).toHaveLength(0);

    for (const cell of state.activePuzzle!.puzzle.solution) {
      state = pandhidokuReducer(
        state,
        { type: "place-pig", row: cell.row, col: cell.col },
        generators,
      );
    }
    expect(state.activePuzzle!.status).toBe("won");
    expect(state.ascendingCurrentLevel).toBe(2);
    expect(state.ascendingHighestUnlockedLevel).toBe(2);

    // Go Again retains 9x9 and generates a brand new puzzle
    const prevRndId = state.activePuzzle!.puzzle.id;
    state = pandhidokuReducer(state, { type: "go-again-random" }, generators);
    expect(state.activePuzzle!.puzzle.size).toBe(9);
    expect(state.activePuzzle!.puzzle.id).not.toBe(prevRndId);
    expect(state.activePuzzle!.status).toBe("playing");

    // Level 49 completion sets ascendingMastered = true
    const lvl49Puzzle = mockPuzzle(11, 49);
    let masterState: PandhidokuSessionState = {
      ...createInitialSessionState(),
      screen: "playing",
      activeMode: "ascending",
      ascendingCurrentLevel: 49,
      ascendingHighestUnlockedLevel: 49,
      ascendingCompletedLevels: Array.from({ length: 48 }, (_, i) => i + 1),
      activePuzzle: {
        puzzle: lvl49Puzzle,
        placements: [],
        manualTails: [],
        status: "playing",
        hasStartedTimer: false,
        lastFeedback: null,
      },
    };
    for (const cell of lvl49Puzzle.solution) {
      masterState = pandhidokuReducer(
        masterState,
        { type: "place-pig", row: cell.row, col: cell.col },
        generators,
      );
    }
    expect(masterState.activePuzzle!.status).toBe("won");
    expect(masterState.ascendingMastered).toBe(true);
    expect(masterState.ascendingCompletedLevels).toHaveLength(49);

    // Start fresh ascending run resets to Level 1
    const fresh = pandhidokuReducer(masterState, { type: "start-fresh-ascending-run" }, generators);
    expect(fresh.ascendingCurrentLevel).toBe(1);
    expect(fresh.ascendingHighestUnlockedLevel).toBe(1);
    expect(fresh.ascendingCompletedLevels).toHaveLength(0);
    expect(fresh.ascendingMastered).toBe(false);
    expect(fresh.activePuzzle!.puzzle.size).toBe(5);

    // Helper checks
    expect(formatElapsedTime(0)).toBe("00:00");
    expect(formatElapsedTime(75)).toBe("01:15");
    expect(analyzeDifficulty(lvl49Puzzle.regions, 11).score).toBeGreaterThan(0);
    expect(sol1).toBeDefined();
  });

  it("enforces standardized 11-color palette priority order, cycling, and canonical region-to-color mapping", () => {
    expect(PANDHIDOKU_REGION_COLORS).toHaveLength(11);
    expect(PANDHIDOKU_REGION_COLORS.map((color) => [color.name, color.hex])).toEqual([
      ["Red", "#EF4444"],
      ["Blue", "#2563EB"],
      ["Green", "#16A34A"],
      ["Yellow", "#EAB308"],
      ["Pink", "#EC4899"],
      ["Orange", "#F97316"],
      ["Grey", "#6B7280"],
      ["White", "#F3F4F6"],
      ["Purple", "#9333EA"],
      ["Light Blue", "#38BDF8"],
      ["Black", "#171717"],
    ]);

    // Priority mapping and cycling after 11 regions
    expect(getRegionColorToken(0).name).toBe("Red");
    expect(getRegionColorToken(1).name).toBe("Blue");
    expect(getRegionColorToken(2).name).toBe("Green");
    expect(getRegionColorToken(10).name).toBe("Black");
    expect(getRegionColorToken(11).name).toBe("Red");
    expect(getRegionColorToken(12).name).toBe("Blue");

    // Canonical top-left ordering assigns Region 1 (index 0) at (0,0) -> Red
    const puzzle = generateUniquePuzzle({ size: 5, seed: "palette-stable" });
    expect(puzzle.regions[0]![0]).toBe(0);
    expect(getRegionColorToken(puzzle.regions[0]![0]!).hex).toBe("#EF4444");
  });

  it("manages Manual (default), Automatic, and I'm Pro tail modes without leaking solution or modifying puzzle state", () => {
    expect(PANDHIDOKU_DEFAULT_TAIL_MODE).toBe("manual");
    expect(PANDHIDOKU_TAIL_MODE_OPTIONS.map((opt) => opt.label)).toEqual([
      "Automatic",
      "Manual",
      "I'm Pro",
    ]);

    const puzzle = generateUniquePuzzle({ size: 5, seed: "tails-engine-test" });
    const sol0 = puzzle.solution[0]!;
    const autoEmpty = computeAutomaticTailCells(puzzle, []);
    expect(autoEmpty.size).toBe(0);

    // Placing 1 pig calculates logically invalid cells while excluding the selected cell itself
    const blockedSampleRow = sol0.row;
    const blockedSampleCol = (sol0.col + 2) % 5;
    const autoWithOne = computeAutomaticTailCells(puzzle, [sol0], {
      row: blockedSampleRow,
      col: blockedSampleCol,
    });
    expect(autoWithOne.has(`${blockedSampleRow}:${blockedSampleCol}`)).toBe(false);
    expect(autoWithOne.has(`${sol0.row}:${(sol0.col + 1) % 5}`)).toBe(true);
    expect(autoWithOne.has(`${(sol0.row + 1) % 5}:${sol0.col}`)).toBe(true);

    let state = pandhidokuReducer(
      createInitialSessionState(),
      {
        type: "start-ascending",
      },
      {
        generateAscending: () => puzzle,
        generateRandom: () => puzzle,
      },
    );
    expect(state.tailMode).toBe("manual");

    // Place a pig, switch to Automatic, then back to Manual -> preserves pig and timer
    state = pandhidokuReducer(state, { type: "place-pig", row: sol0.row, col: sol0.col });
    state = pandhidokuReducer(state, { type: "set-tail-mode", tailMode: "automatic" });
    expect(state.tailMode).toBe("automatic");
    state = pandhidokuReducer(state, { type: "set-tail-mode", tailMode: "manual" });
    expect(state.activePuzzle!.placements).toEqual([sol0]);
    expect(state.activePuzzle!.hasStartedTimer).toBe(true);

    const markRow = (sol0.row + 2) % 5;
    const markCol = (sol0.col + 2) % 5;
    state = pandhidokuReducer(state, { type: "toggle-manual-tail", row: markRow, col: markCol });
    expect(state.activePuzzle!.manualTails).toEqual([{ row: markRow, col: markCol }]);

    // Toggling again removes the manual tail
    state = pandhidokuReducer(state, { type: "toggle-manual-tail", row: markRow, col: markCol });
    expect(state.activePuzzle!.manualTails).toEqual([]);

    // Re-mark then enter I'm Pro -> clears manual tails while preserving pigs & puzzle
    state = pandhidokuReducer(state, { type: "toggle-manual-tail", row: markRow, col: markCol });
    state = pandhidokuReducer(state, { type: "set-tail-mode", tailMode: "pro" });
    expect(state.tailMode).toBe("pro");
    expect(state.activePuzzle!.manualTails).toEqual([]);
    expect(state.activePuzzle!.placements).toEqual([sol0]);
    expect(state.activePuzzle!.puzzle.id).toBe(puzzle.id);

    // Double-tap / clear-cell removes pig or manual tail and ignores empty cells
    state = pandhidokuReducer(state, { type: "clear-cell", row: sol0.row, col: sol0.col });
    expect(state.activePuzzle!.placements).toEqual([]);
    state = pandhidokuReducer(state, { type: "clear-cell", row: 0, col: 0 });
    expect(state.activePuzzle!.placements).toEqual([]);
  });
});
