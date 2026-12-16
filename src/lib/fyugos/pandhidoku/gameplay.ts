import {
  PANDHIDOKU_DEFAULT_RANDOM_SIZE,
  PANDHIDOKU_DEFAULT_TAIL_MODE,
  PANDHIDOKU_TOTAL_LEVELS,
  getAscendingLevelSpec,
} from "@/lib/fyugos/pandhidoku/config";
import {
  generateAscendingPuzzle,
  generateRandomGridPuzzle,
} from "@/lib/fyugos/pandhidoku/generator";
import { isValidSolution } from "@/lib/fyugos/pandhidoku/solution";
import type {
  CellCoord,
  PandhidokuActivePuzzleState,
  PandhidokuMode,
  PandhidokuPuzzle,
  PandhidokuRandomSize,
  PandhidokuSessionState,
  PandhidokuTailMode,
  PlacementValidationResult,
  PublicPandhidokuPuzzle,
} from "@/lib/fyugos/pandhidoku/types";

export const PANDHIDOKU_FEEDBACK = {
  ROW_CONFLICT: "This row already has a pig.",
  COL_CONFLICT: "This column already has a pig.",
  REGION_CONFLICT: "This region already has a pig.",
  ADJACENT_CONFLICT: "Pigs cannot touch, even diagonally.",
} as const;

export interface PuzzleGenerators {
  generateAscending: (level: number) => PandhidokuPuzzle;
  generateRandom: (size: PandhidokuRandomSize) => PandhidokuPuzzle;
}

const DEFAULT_GENERATORS: PuzzleGenerators = {
  generateAscending: (level) => generateAscendingPuzzle(level),
  generateRandom: (size) => generateRandomGridPuzzle(size),
};

/**
 * Projects a puzzle into a UI-safe public view that hides the solution until solved.
 */
export function getPublicPuzzleSnapshot(puzzle: PandhidokuPuzzle): PublicPandhidokuPuzzle {
  return {
    id: puzzle.id,
    seed: puzzle.seed,
    size: puzzle.size,
    regions: puzzle.regions,
    difficulty: {
      tier: puzzle.difficulty.tier,
      tierLabel: puzzle.difficulty.tierLabel,
      score: puzzle.difficulty.score,
    },
    levelSpec: puzzle.levelSpec,
  };
}

/**
 * Validates placing a pig at (row, col) against all Pandhidoku constraints.
 * Returns at most one concise feedback message without redundant warnings.
 */
export function validatePigPlacement(
  state: Pick<PandhidokuActivePuzzleState, "puzzle" | "placements" | "status">,
  row: number,
  col: number,
): PlacementValidationResult {
  if (state.status !== "playing") {
    return {
      valid: false,
      reason: "not-playing",
      message: "Puzzle already solved.",
    };
  }

  const size = state.puzzle.size;
  if (
    !Number.isInteger(row) ||
    !Number.isInteger(col) ||
    row < 0 ||
    row >= size ||
    col < 0 ||
    col >= size
  ) {
    return {
      valid: false,
      reason: "out-of-bounds",
      message: "Cell is outside the puzzle grid.",
    };
  }

  const targetRegion = state.puzzle.regions[row]![col]!;

  for (const placed of state.placements) {
    if (placed.row === row && placed.col === col) {
      return {
        valid: false,
        reason: "already-occupied",
        message: "This cell already has a pig.",
      };
    }
    if (placed.row === row) {
      return {
        valid: false,
        reason: "row-conflict",
        message: PANDHIDOKU_FEEDBACK.ROW_CONFLICT,
      };
    }
    if (placed.col === col) {
      return {
        valid: false,
        reason: "col-conflict",
        message: PANDHIDOKU_FEEDBACK.COL_CONFLICT,
      };
    }
    const placedRegion = state.puzzle.regions[placed.row]![placed.col]!;
    if (placedRegion === targetRegion) {
      return {
        valid: false,
        reason: "region-conflict",
        message: PANDHIDOKU_FEEDBACK.REGION_CONFLICT,
      };
    }
    if (Math.abs(placed.row - row) <= 1 && Math.abs(placed.col - col) <= 1) {
      return {
        valid: false,
        reason: "adjacent-conflict",
        message: PANDHIDOKU_FEEDBACK.ADJACENT_CONFLICT,
      };
    }
  }

  return { valid: true };
}

/**
 * Verifies whether the current placement list completely satisfies all four Pandhidoku constraints.
 */
export function isPuzzleSolved(
  puzzle: PandhidokuPuzzle,
  placements: readonly CellCoord[],
): boolean {
  if (!isValidSolution(placements, puzzle.size)) {
    return false;
  }

  const coveredRegions = new Set<number>();
  for (const cell of placements) {
    const reg = puzzle.regions[cell.row]![cell.col]!;
    if (coveredRegions.has(reg)) {
      return false;
    }
    coveredRegions.add(reg);
  }

  return coveredRegions.size === puzzle.size;
}

/**
 * Returns true if placing a pig at (row, col) is forbidden due to adjacency to an already placed pig.
 */
export function isCellBlockedByAdjacentPig(
  placements: readonly CellCoord[],
  row: number,
  col: number,
): boolean {
  for (const placed of placements) {
    if (placed.row === row && placed.col === col) {
      continue;
    }
    if (Math.abs(placed.row - row) <= 1 && Math.abs(placed.col - col) <= 1) {
      return true;
    }
  }
  return false;
}

/**
 * Computes all empty cells where a pig cannot legally be placed based purely on
 * currently placed pigs and puzzle rules (never reading or exposing the hidden solution).
 * Excludes the currently selected cell itself per UX requirements.
 */
export function computeAutomaticTailCells(
  puzzle: Pick<PandhidokuPuzzle, "size" | "regions">,
  placements: readonly CellCoord[],
  selectedCell: CellCoord | null = null,
): Set<string> {
  const blockedKeys = new Set<string>();
  if (placements.length === 0) {
    return blockedKeys;
  }

  const occupiedRows = new Set<number>();
  const occupiedCols = new Set<number>();
  const occupiedRegions = new Set<number>();
  const placedKeys = new Set<string>();

  for (const pig of placements) {
    occupiedRows.add(pig.row);
    occupiedCols.add(pig.col);
    occupiedRegions.add(puzzle.regions[pig.row]![pig.col]!);
    placedKeys.add(`${pig.row}:${pig.col}`);
  }

  for (let row = 0; row < puzzle.size; row += 1) {
    for (let col = 0; col < puzzle.size; col += 1) {
      const key = `${row}:${col}`;
      if (placedKeys.has(key)) {
        continue;
      }
      if (selectedCell && selectedCell.row === row && selectedCell.col === col) {
        continue;
      }

      const regionId = puzzle.regions[row]![col]!;
      const invalidByRule =
        occupiedRows.has(row) ||
        occupiedCols.has(col) ||
        occupiedRegions.has(regionId) ||
        isCellBlockedByAdjacentPig(placements, row, col);

      if (invalidByRule) {
        blockedKeys.add(key);
      }
    }
  }

  return blockedKeys;
}

/**
 * Purely creates the initial in-memory session state on the mode-selection screen.
 * No puzzle is generated before the player chooses a mode and presses Start or Go.
 */
export function createInitialSessionState(): PandhidokuSessionState {
  return {
    screen: "mode-selection",
    selectedModePreview: null,
    activeMode: null,
    tailMode: PANDHIDOKU_DEFAULT_TAIL_MODE,
    ascendingCurrentLevel: 1,
    ascendingHighestUnlockedLevel: 1,
    ascendingCompletedLevels: [],
    ascendingMastered: false,
    randomSelectedSize: PANDHIDOKU_DEFAULT_RANDOM_SIZE,
    activePuzzle: null,
    pendingConfirmation: null,
  };
}

export type PandhidokuAction =
  | { type: "preview-mode"; mode: PandhidokuMode }
  | { type: "select-random-size"; size: PandhidokuRandomSize }
  | { type: "set-tail-mode"; tailMode: PandhidokuTailMode }
  | { type: "start-ascending" }
  | { type: "select-ascending-level"; level: number }
  | { type: "start-random"; size?: PandhidokuRandomSize }
  | { type: "go-again-random" }
  | { type: "next-ascending-level" }
  | { type: "start-fresh-ascending-run" }
  | { type: "place-pig"; row: number; col: number }
  | { type: "remove-pig"; row: number; col: number }
  | { type: "toggle-cell"; row: number; col: number }
  | { type: "toggle-manual-tail"; row: number; col: number }
  | { type: "clear-cell"; row: number; col: number }
  | { type: "request-restart" }
  | { type: "request-reveal" }
  | { type: "request-return-to-modes" }
  | { type: "request-switch-mode"; mode: PandhidokuMode }
  | { type: "request-random-size-change"; size: PandhidokuRandomSize }
  | { type: "confirm-pending" }
  | { type: "cancel-pending" };

function createActivePuzzleState(puzzle: PandhidokuPuzzle): PandhidokuActivePuzzleState {
  return {
    puzzle,
    placements: [],
    manualTails: [],
    status: "playing",
    hasStartedTimer: false,
    lastFeedback: null,
  };
}

function hasActiveBoardProgress(active: PandhidokuActivePuzzleState | null): boolean {
  return Boolean(
    active &&
    active.status === "playing" &&
    (active.placements.length > 0 || active.manualTails.length > 0),
  );
}

function resolveAscendingTargetLevel(state: PandhidokuSessionState): number {
  const preferredLevel =
    state.ascendingCompletedLevels.includes(state.ascendingCurrentLevel) && !state.ascendingMastered
      ? state.ascendingHighestUnlockedLevel
      : state.ascendingCurrentLevel;
  return Math.min(Math.max(1, preferredLevel), state.ascendingHighestUnlockedLevel);
}

/**
 * Pure in-memory state machine managing mode selection, Levels progression, Random mode,
 * tail modes (Automatic/Manual/I'm Pro), placement validation, restart, and completion states.
 */
export function pandhidokuReducer(
  state: PandhidokuSessionState,
  action: PandhidokuAction,
  generators: PuzzleGenerators = DEFAULT_GENERATORS,
): PandhidokuSessionState {
  switch (action.type) {
    case "preview-mode":
      return {
        ...state,
        selectedModePreview: action.mode,
      };

    case "select-random-size":
      return {
        ...state,
        randomSelectedSize: action.size,
      };

    case "set-tail-mode": {
      const nextManualTails =
        action.tailMode === "pro" && state.activePuzzle
          ? []
          : (state.activePuzzle?.manualTails ?? []);
      return {
        ...state,
        tailMode: action.tailMode,
        activePuzzle: state.activePuzzle
          ? {
              ...state.activePuzzle,
              manualTails: nextManualTails,
            }
          : null,
      };
    }

    case "start-ascending": {
      const targetLevel = resolveAscendingTargetLevel(state);
      const spec = getAscendingLevelSpec(targetLevel);
      const puzzle = generators.generateAscending(spec.level);
      return {
        ...state,
        screen: "playing",
        selectedModePreview: "ascending",
        activeMode: "ascending",
        ascendingCurrentLevel: spec.level,
        activePuzzle: createActivePuzzleState(puzzle),
        pendingConfirmation: null,
      };
    }

    case "select-ascending-level": {
      const requested = Math.trunc(action.level);
      if (
        requested < 1 ||
        requested > PANDHIDOKU_TOTAL_LEVELS ||
        requested > state.ascendingHighestUnlockedLevel
      ) {
        return state;
      }
      const puzzle = generators.generateAscending(requested);
      return {
        ...state,
        screen: "playing",
        selectedModePreview: "ascending",
        activeMode: "ascending",
        ascendingCurrentLevel: requested,
        activePuzzle: createActivePuzzleState(puzzle),
        pendingConfirmation: null,
      };
    }

    case "start-random": {
      const targetSize = action.size ?? state.randomSelectedSize;
      const puzzle = generators.generateRandom(targetSize);
      return {
        ...state,
        screen: "playing",
        selectedModePreview: "random",
        activeMode: "random",
        randomSelectedSize: targetSize,
        activePuzzle: createActivePuzzleState(puzzle),
        pendingConfirmation: null,
      };
    }

    case "go-again-random": {
      if (state.activeMode !== "random") {
        return state;
      }
      const puzzle = generators.generateRandom(state.randomSelectedSize);
      return {
        ...state,
        screen: "playing",
        activePuzzle: createActivePuzzleState(puzzle),
        pendingConfirmation: null,
      };
    }

    case "next-ascending-level": {
      if (state.activeMode !== "ascending") {
        return state;
      }
      if (state.ascendingCurrentLevel >= PANDHIDOKU_TOTAL_LEVELS) {
        return state;
      }
      const nextLevel = state.ascendingCurrentLevel + 1;
      if (nextLevel > state.ascendingHighestUnlockedLevel) {
        // Locked levels cannot be skipped
        return state;
      }
      const puzzle = generators.generateAscending(nextLevel);
      return {
        ...state,
        ascendingCurrentLevel: nextLevel,
        activePuzzle: createActivePuzzleState(puzzle),
        pendingConfirmation: null,
      };
    }

    case "start-fresh-ascending-run": {
      const puzzle = generators.generateAscending(1);
      return {
        ...state,
        screen: "playing",
        selectedModePreview: "ascending",
        activeMode: "ascending",
        ascendingCurrentLevel: 1,
        ascendingHighestUnlockedLevel: 1,
        ascendingCompletedLevels: [],
        ascendingMastered: false,
        activePuzzle: createActivePuzzleState(puzzle),
        pendingConfirmation: null,
      };
    }

    case "place-pig": {
      const active = state.activePuzzle;
      if (!active || active.status !== "playing" || state.pendingConfirmation) {
        return state;
      }

      const validation = validatePigPlacement(active, action.row, action.col);
      if (!validation.valid) {
        return {
          ...state,
          activePuzzle: {
            ...active,
            lastFeedback: validation.message,
          },
        };
      }

      const nextPlacements: CellCoord[] = [
        ...active.placements,
        { row: action.row, col: action.col },
      ];
      const nextManualTails = active.manualTails.filter(
        (cell) => !(cell.row === action.row && cell.col === action.col),
      );
      const solved = isPuzzleSolved(active.puzzle, nextPlacements);

      let nextHighest = state.ascendingHighestUnlockedLevel;
      let nextCompleted = state.ascendingCompletedLevels;
      let nextMastered = state.ascendingMastered;

      if (solved && state.activeMode === "ascending") {
        const completedLevel = state.ascendingCurrentLevel;
        if (!nextCompleted.includes(completedLevel)) {
          nextCompleted = [...nextCompleted, completedLevel];
        }
        if (completedLevel >= PANDHIDOKU_TOTAL_LEVELS) {
          nextMastered = true;
        } else if (completedLevel + 1 > nextHighest) {
          nextHighest = completedLevel + 1;
        }
      }

      return {
        ...state,
        ascendingHighestUnlockedLevel: nextHighest,
        ascendingCompletedLevels: nextCompleted,
        ascendingMastered: nextMastered,
        activePuzzle: {
          ...active,
          placements: nextPlacements,
          manualTails: nextManualTails,
          status: solved ? "won" : "playing",
          hasStartedTimer: true,
          lastFeedback: null,
        },
      };
    }

    case "remove-pig": {
      const active = state.activePuzzle;
      if (!active || active.status !== "playing" || state.pendingConfirmation) {
        return state;
      }

      const exists = active.placements.some(
        (cell) => cell.row === action.row && cell.col === action.col,
      );
      if (!exists) {
        return state;
      }

      const nextPlacements = active.placements.filter(
        (cell) => !(cell.row === action.row && cell.col === action.col),
      );
      return {
        ...state,
        activePuzzle: {
          ...active,
          placements: nextPlacements,
          lastFeedback: null,
        },
      };
    }

    case "toggle-cell": {
      const active = state.activePuzzle;
      if (!active || active.status !== "playing" || state.pendingConfirmation) {
        return state;
      }

      const isOccupied = active.placements.some(
        (cell) => cell.row === action.row && cell.col === action.col,
      );
      return pandhidokuReducer(
        state,
        isOccupied
          ? { type: "remove-pig", row: action.row, col: action.col }
          : { type: "place-pig", row: action.row, col: action.col },
        generators,
      );
    }

    case "toggle-manual-tail": {
      const active = state.activePuzzle;
      if (
        !active ||
        active.status !== "playing" ||
        state.pendingConfirmation ||
        state.tailMode !== "manual"
      ) {
        return state;
      }

      const size = active.puzzle.size;
      if (
        !Number.isInteger(action.row) ||
        !Number.isInteger(action.col) ||
        action.row < 0 ||
        action.row >= size ||
        action.col < 0 ||
        action.col >= size
      ) {
        return state;
      }

      const hasPig = active.placements.some(
        (cell) => cell.row === action.row && cell.col === action.col,
      );
      if (hasPig) {
        return state;
      }

      const hasManualTail = active.manualTails.some(
        (cell) => cell.row === action.row && cell.col === action.col,
      );
      const nextManualTails = hasManualTail
        ? active.manualTails.filter((cell) => !(cell.row === action.row && cell.col === action.col))
        : [...active.manualTails, { row: action.row, col: action.col }];

      return {
        ...state,
        activePuzzle: {
          ...active,
          manualTails: nextManualTails,
          lastFeedback: null,
        },
      };
    }

    case "clear-cell": {
      const active = state.activePuzzle;
      if (!active || active.status !== "playing" || state.pendingConfirmation) {
        return state;
      }

      const hasPig = active.placements.some(
        (cell) => cell.row === action.row && cell.col === action.col,
      );
      if (hasPig) {
        return pandhidokuReducer(
          state,
          { type: "remove-pig", row: action.row, col: action.col },
          generators,
        );
      }

      const hasManualTail = active.manualTails.some(
        (cell) => cell.row === action.row && cell.col === action.col,
      );
      if (!hasManualTail) {
        return state;
      }

      return {
        ...state,
        activePuzzle: {
          ...active,
          manualTails: active.manualTails.filter(
            (cell) => !(cell.row === action.row && cell.col === action.col),
          ),
          lastFeedback: null,
        },
      };
    }

    case "request-restart": {
      const active = state.activePuzzle;
      if (!active || !state.activeMode) {
        return state;
      }

      if (hasActiveBoardProgress(active)) {
        return {
          ...state,
          pendingConfirmation: { type: "restart" },
        };
      }

      // Restart preserves the exact same puzzle, region layout, solution, and level/size
      return {
        ...state,
        activePuzzle: createActivePuzzleState(active.puzzle),
        pendingConfirmation: null,
      };
    }

    case "request-reveal": {
      const active = state.activePuzzle;
      if (!active || !state.activeMode || active.status !== "playing") {
        return state;
      }

      return {
        ...state,
        pendingConfirmation: { type: "reveal" },
      };
    }

    case "request-return-to-modes": {
      if (hasActiveBoardProgress(state.activePuzzle)) {
        return {
          ...state,
          pendingConfirmation: { type: "switch-mode", targetMode: null },
        };
      }
      return {
        ...state,
        screen: "mode-selection",
        selectedModePreview: state.activeMode,
        activePuzzle: null,
        pendingConfirmation: null,
      };
    }

    case "request-switch-mode": {
      if (action.mode === state.activeMode) {
        return state.pendingConfirmation ? { ...state, pendingConfirmation: null } : state;
      }
      if (hasActiveBoardProgress(state.activePuzzle)) {
        return {
          ...state,
          pendingConfirmation: { type: "switch-mode", targetMode: action.mode },
        };
      }
      if (action.mode === "ascending") {
        return pandhidokuReducer(state, { type: "start-ascending" }, generators);
      }
      return pandhidokuReducer(state, { type: "start-random" }, generators);
    }

    case "request-random-size-change": {
      if (state.activeMode !== "random") {
        return {
          ...state,
          randomSelectedSize: action.size,
        };
      }
      if (action.size === state.randomSelectedSize) {
        return state.pendingConfirmation ? { ...state, pendingConfirmation: null } : state;
      }
      if (hasActiveBoardProgress(state.activePuzzle)) {
        return {
          ...state,
          pendingConfirmation: {
            type: "change-random-size",
            targetRandomSize: action.size,
          },
        };
      }
      const nextPuzzle = generators.generateRandom(action.size);
      return {
        ...state,
        randomSelectedSize: action.size,
        activePuzzle: createActivePuzzleState(nextPuzzle),
        pendingConfirmation: null,
      };
    }

    case "confirm-pending": {
      if (!state.pendingConfirmation) {
        return state;
      }

      if (state.pendingConfirmation.type === "restart") {
        if (!state.activePuzzle) {
          return { ...state, pendingConfirmation: null };
        }
        // Restart clears pigs + manual tails + resets timer while preserving exact puzzle
        return {
          ...state,
          activePuzzle: createActivePuzzleState(state.activePuzzle.puzzle),
          pendingConfirmation: null,
        };
      }

      if (state.pendingConfirmation.type === "reveal") {
        if (!state.activePuzzle) {
          return { ...state, pendingConfirmation: null };
        }
        return {
          ...state,
          activePuzzle: {
            ...state.activePuzzle,
            placements: state.activePuzzle.puzzle.solution,
            manualTails: [],
            status: "revealed",
            lastFeedback: null,
          },
          pendingConfirmation: null,
        };
      }

      if (state.pendingConfirmation.type === "change-random-size") {
        const nextSize = state.pendingConfirmation.targetRandomSize ?? state.randomSelectedSize;
        const nextPuzzle = generators.generateRandom(nextSize);
        return {
          ...state,
          randomSelectedSize: nextSize,
          activePuzzle: createActivePuzzleState(nextPuzzle),
          pendingConfirmation: null,
        };
      }

      if (state.pendingConfirmation.type === "fresh-run") {
        return pandhidokuReducer(state, { type: "start-fresh-ascending-run" }, generators);
      }

      if (state.pendingConfirmation.targetMode === "ascending") {
        const targetLevel = resolveAscendingTargetLevel(state);
        const puzzle = generators.generateAscending(targetLevel);
        return {
          ...state,
          screen: "playing",
          selectedModePreview: "ascending",
          activeMode: "ascending",
          ascendingCurrentLevel: targetLevel,
          activePuzzle: createActivePuzzleState(puzzle),
          pendingConfirmation: null,
        };
      }

      if (state.pendingConfirmation.targetMode === "random") {
        const puzzle = generators.generateRandom(state.randomSelectedSize);
        return {
          ...state,
          screen: "playing",
          selectedModePreview: "random",
          activeMode: "random",
          activePuzzle: createActivePuzzleState(puzzle),
          pendingConfirmation: null,
        };
      }

      return {
        ...state,
        screen: "mode-selection",
        selectedModePreview: state.activeMode,
        activePuzzle: null,
        pendingConfirmation: null,
      };
    }

    case "cancel-pending":
      if (!state.pendingConfirmation) {
        return state;
      }
      return {
        ...state,
        pendingConfirmation: null,
      };
  }
}
