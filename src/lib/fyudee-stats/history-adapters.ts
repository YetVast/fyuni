import { getDifficultyConfig } from "@/lib/fyugos/1s2d/config";
import type {
  DecodingAttempt,
  OneS2dDifficultyConfig,
  OneS2dDifficultyId,
} from "@/lib/fyugos/1s2d/types";
import { isPuzzleSolved } from "@/lib/fyugos/pandhidoku/gameplay";
import {
  generateAscendingPuzzle,
  generateRandomGridPuzzle,
  generateUniquePuzzle,
} from "@/lib/fyugos/pandhidoku/generator";
import type {
  CellCoord,
  PandhidokuBoardStatus,
  PandhidokuGridSize,
  PandhidokuMode,
  PandhidokuPuzzle,
  PandhidokuRandomSize,
  PandhidokuTailMode,
} from "@/lib/fyugos/pandhidoku/types";
import {
  BOARD_COUNT,
  CELLS_PER_BOARD,
  createEmptyMicroBoard,
  evaluateMacroBoard,
  evaluateMicroBoard,
} from "@/lib/fyugos/ultimate-tic-tac-toe/rules";
import type {
  CellValue,
  LineIndices,
  MicroBoardCells,
  MicroBoardOutcome,
  PlayerMark,
  UltimateGameMode,
  UltimateMatchState,
} from "@/lib/fyugos/ultimate-tic-tac-toe/types";
import type {
  FyudeeGoHistoryDto,
  OneS2dHistoryDetails,
  PandhidokuHistoryDetails,
  UltimateTicTacToeHistoryDetails,
} from "@/types/fyudee-stats";

// ---------------------------------------------------------------------------
// 1s2d Historical Adapter
// ---------------------------------------------------------------------------

export interface OneS2dHistoricalModel {
  difficulty: OneS2dDifficultyConfig;
  status: "won" | "revealed";
  revealedSecret: string;
  attemptCount: number;
  attempts: readonly DecodingAttempt[];
  elapsedSeconds: number;
}

function isOneS2dDifficultyId(value: unknown): value is OneS2dDifficultyId {
  return value === "easy" || value === "medium" || value === "hard" || value === "god";
}

/**
 * Adapts a stored 1s2d history record into the exact props required by the
 * shared OneS2d game UI in read-only historical mode.
 */
export function adaptOneS2dHistoryRecord(record: FyudeeGoHistoryDto): OneS2dHistoricalModel {
  const details = (record.details ?? {}) as Partial<OneS2dHistoryDetails>;
  const difficultyId: OneS2dDifficultyId = isOneS2dDifficultyId(details.difficultyId)
    ? details.difficultyId
    : "easy";
  const difficulty = getDifficultyConfig(difficultyId);
  const status: "won" | "revealed" = record.result === "won" ? "won" : "revealed";
  const revealedSecret = typeof details.revealedSecret === "string" ? details.revealedSecret : "";
  const rawAttempts = Array.isArray(details.attempts) ? details.attempts : [];
  const attemptCount =
    typeof details.attemptCount === "number" ? details.attemptCount : rawAttempts.length;

  // Live 1s2d displays unsuccessful attempts newest-first in DecodingTrail, while the winning
  // sequence is displayed in the Code Decoded! banner.
  const filteredAttempts = rawAttempts.filter((attempt) => {
    if (status !== "won") {
      return true;
    }
    const isWinningRow =
      attempt.guess === revealedSecret &&
      (attempt.spotOn === difficulty.length || attempt.attemptNumber === attemptCount);
    return !isWinningRow;
  });

  const attempts: DecodingAttempt[] = [...filteredAttempts]
    .sort((a, b) => b.attemptNumber - a.attemptNumber)
    .map((attempt) => ({
      attemptNumber: attempt.attemptNumber,
      guess: attempt.guess,
      clue: {
        spotOn: attempt.spotOn,
        displaced: attempt.displaced,
      },
    }));

  return {
    difficulty,
    status,
    revealedSecret,
    attemptCount,
    attempts,
    elapsedSeconds: typeof record.timeTaken === "number" ? Math.max(0, record.timeTaken) : 0,
  };
}

// ---------------------------------------------------------------------------
// Ultimate Tic-Tac-Toe Historical Adapter
// ---------------------------------------------------------------------------

export interface UltimateHistoricalModel {
  matchState: UltimateMatchState;
  playerNames: { X: string; O: string };
  timeTaken?: number;
  hasCellLevelBoard: boolean;
}

function unflattenUltimateBoards(cells: readonly CellValue[]): MicroBoardCells[] {
  const boards: MicroBoardCells[] = [];
  for (let b = 0; b < BOARD_COUNT; b += 1) {
    const start = b * CELLS_PER_BOARD;
    boards.push(cells.slice(start, start + CELLS_PER_BOARD));
  }
  return boards;
}

function buildLegacyMacroOutcomes(params: {
  winner: PlayerMark | null;
  winningMacroLine: LineIndices | null;
  microBoardsWonX: number;
  microBoardsWonO: number;
  microBoardsDrawn: number;
}): MicroBoardOutcome[] {
  const outcomes: MicroBoardOutcome[] = Array.from({ length: BOARD_COUNT }, () => ({
    status: "active",
  }));
  let remX = Math.max(0, params.microBoardsWonX);
  let remO = Math.max(0, params.microBoardsWonO);
  let remDraw = Math.max(0, params.microBoardsDrawn);

  if (params.winner && params.winningMacroLine) {
    for (const idx of params.winningMacroLine) {
      if (idx >= 0 && idx < BOARD_COUNT) {
        outcomes[idx] = { status: "won", winner: params.winner, winningLine: [0, 1, 2] };
        if (params.winner === "X") {
          remX = Math.max(0, remX - 1);
        } else {
          remO = Math.max(0, remO - 1);
        }
      }
    }
  }

  for (let idx = 0; idx < BOARD_COUNT; idx += 1) {
    if (outcomes[idx]!.status !== "active") {
      continue;
    }
    if (remX > 0) {
      outcomes[idx] = { status: "won", winner: "X", winningLine: [0, 1, 2] };
      remX -= 1;
    } else if (remO > 0) {
      outcomes[idx] = { status: "won", winner: "O", winningLine: [0, 1, 2] };
      remO -= 1;
    } else if (remDraw > 0) {
      outcomes[idx] = { status: "draw" };
      remDraw -= 1;
    }
  }

  return outcomes;
}

/**
 * Adapts a stored Ultimate Tic-Tac-Toe history record into the exact match state
 * required by UltimateMatchView / UltimateBoard in read-only historical mode.
 */
export function adaptUltimateHistoryRecord(record: FyudeeGoHistoryDto): UltimateHistoricalModel {
  const details = (record.details ?? {}) as Partial<UltimateTicTacToeHistoryDetails> & {
    boards?: readonly (readonly CellValue[])[];
  };
  const mode: UltimateGameMode = details.mode === "two-fyudees" ? "two-fyudees" : "one-fyudee";
  const playerNames = {
    X: details.playerNames?.X ?? (mode === "one-fyudee" ? "You (Fyudee)" : "Fyudee 1"),
    O: details.playerNames?.O ?? (mode === "one-fyudee" ? "Computer (Second Fyudee)" : "Fyudee 2"),
  };

  let inferredWinner: PlayerMark | null = null;
  if (details.winner === "X" || details.winner === "O") {
    inferredWinner = details.winner;
  } else if (record.result === "win" || record.result === "x-won") {
    inferredWinner = "X";
  } else if (record.result === "loss" || record.result === "o-won") {
    inferredWinner = "O";
  }

  const moveCount = typeof details.moveCount === "number" ? details.moveCount : 0;

  let boards: MicroBoardCells[] | null = null;
  if (Array.isArray(details.boardCells) && details.boardCells.length === 81) {
    boards = unflattenUltimateBoards(details.boardCells);
  } else if (
    Array.isArray(details.boards) &&
    details.boards.length === 9 &&
    details.boards.every((row) => Array.isArray(row) && row.length === 9)
  ) {
    boards = details.boards.map((row) => [...row]);
  }

  if (boards) {
    const microOutcomes = boards.map((board) => evaluateMicroBoard(board));
    const macro = evaluateMacroBoard(microOutcomes);
    const winningMacroLine: LineIndices | null = details.winningMacroLine
      ? [details.winningMacroLine[0], details.winningMacroLine[1], details.winningMacroLine[2]]
      : macro.winningMacroLine;
    const status = inferredWinner ? "won" : macro.status === "playing" ? "draw" : macro.status;

    return {
      matchState: {
        mode,
        boards,
        microOutcomes,
        currentPlayer: inferredWinner ?? "X",
        forcedBoardIndex: null,
        status,
        winner: inferredWinner,
        winningMacroLine,
        moveCount,
        lastMove: details.lastMove ?? null,
      },
      playerNames,
      timeTaken: record.timeTaken,
      hasCellLevelBoard: true,
    };
  }

  // Legacy 1.0.0 compatibility adapter when cell-level boards were not persisted
  const winningMacroLine: LineIndices | null = details.winningMacroLine
    ? [details.winningMacroLine[0], details.winningMacroLine[1], details.winningMacroLine[2]]
    : null;
  const microOutcomes = buildLegacyMacroOutcomes({
    winner: inferredWinner,
    winningMacroLine,
    microBoardsWonX: details.microBoardsWonX ?? 0,
    microBoardsWonO: details.microBoardsWonO ?? 0,
    microBoardsDrawn: details.microBoardsDrawn ?? 0,
  });

  return {
    matchState: {
      mode,
      boards: Array.from({ length: BOARD_COUNT }, () => createEmptyMicroBoard()),
      microOutcomes,
      currentPlayer: inferredWinner ?? "X",
      forcedBoardIndex: null,
      status: inferredWinner ? "won" : "draw",
      winner: inferredWinner,
      winningMacroLine,
      moveCount,
      lastMove: null,
    },
    playerNames,
    timeTaken: record.timeTaken,
    hasCellLevelBoard: false,
  };
}

// ---------------------------------------------------------------------------
// Pandhidoku Historical Adapter
// ---------------------------------------------------------------------------

export interface PandhidokuHistoricalModel {
  mode: PandhidokuMode;
  size: PandhidokuGridSize;
  level?: number;
  tierLabel?: string;
  tailMode: PandhidokuTailMode;
  status: Exclude<PandhidokuBoardStatus, "playing">;
  isMastered: boolean;
  regions: readonly (readonly number[])[];
  placements: readonly CellCoord[];
  elapsedSeconds: number;
  hasExactRegions: boolean;
}

function toValidPandhidokuSize(value: unknown): PandhidokuGridSize {
  if (typeof value === "number" && Number.isInteger(value) && value >= 5 && value <= 11) {
    return value as PandhidokuGridSize;
  }
  return 7;
}

function unflattenRegions(regionCells: readonly number[], size: number): number[][] {
  const grid: number[][] = [];
  for (let row = 0; row < size; row += 1) {
    grid.push(regionCells.slice(row * size, (row + 1) * size));
  }
  return grid;
}

function buildFallbackRegions(size: PandhidokuGridSize): number[][] {
  return Array.from({ length: size }, (_, row) => Array.from({ length: size }, () => row));
}

function regenerateLegacyPandhidokuRegions(params: {
  mode: PandhidokuMode;
  size: PandhidokuGridSize;
  level?: number;
  puzzleSeed: string;
  placements: readonly CellCoord[];
  status: Exclude<PandhidokuBoardStatus, "playing">;
}): readonly (readonly number[])[] | null {
  const { mode, size, level, puzzleSeed, placements, status } = params;
  const candidates: PandhidokuPuzzle[] = [];

  try {
    if (mode === "ascending" && level !== undefined) {
      candidates.push(generateAscendingPuzzle(level, puzzleSeed));
    } else if (mode === "random" && size >= 7 && size <= 11) {
      candidates.push(generateRandomGridPuzzle(size as PandhidokuRandomSize, puzzleSeed));
    }
    candidates.push(generateUniquePuzzle({ size, seed: puzzleSeed }));
  } catch {
    // Ignore generator failure and fall back below
  }

  if (candidates.length === 0) {
    return null;
  }

  if (status === "won" && placements.length === size) {
    const matching = candidates.find((candidate) => isPuzzleSolved(candidate, placements));
    if (matching) {
      return matching.regions;
    }
  }

  return candidates[0]!.regions;
}

/**
 * Adapts a stored Pandhidoku history record into the exact board & banner state
 * required by PandhidokuGameView in read-only historical mode.
 */
export function adaptPandhidokuHistoryRecord(
  record: FyudeeGoHistoryDto,
): PandhidokuHistoricalModel {
  const details = (record.details ?? {}) as Partial<PandhidokuHistoryDetails> & {
    regions?: readonly (readonly number[])[];
  };
  const mode: PandhidokuMode = details.mode === "ascending" ? "ascending" : "random";
  const size = toValidPandhidokuSize(details.size);
  const level = typeof details.level === "number" ? details.level : undefined;
  const tailMode: PandhidokuTailMode =
    details.tailMode === "automatic" || details.tailMode === "pro" ? details.tailMode : "manual";
  const status: Exclude<PandhidokuBoardStatus, "playing"> =
    record.result === "revealed" ? "revealed" : "won";
  const placements = Array.isArray(details.placements) ? details.placements : [];

  let regions: readonly (readonly number[])[] | null = null;
  let hasExactRegions = false;

  if (Array.isArray(details.regionCells) && details.regionCells.length === size * size) {
    regions = unflattenRegions(details.regionCells, size);
    hasExactRegions = true;
  } else if (
    Array.isArray(details.regions) &&
    details.regions.length === size &&
    details.regions.every((row) => Array.isArray(row) && row.length === size)
  ) {
    regions = details.regions;
    hasExactRegions = true;
  } else if (typeof details.puzzleSeed === "string" && details.puzzleSeed.trim().length > 0) {
    const regenerated = regenerateLegacyPandhidokuRegions({
      mode,
      size,
      level,
      puzzleSeed: details.puzzleSeed,
      placements,
      status,
    });
    if (regenerated) {
      regions = regenerated;
      hasExactRegions = true;
    }
  }

  return {
    mode,
    size,
    ...(level !== undefined ? { level } : {}),
    ...(details.tierLabel ? { tierLabel: details.tierLabel } : {}),
    tailMode,
    status,
    isMastered: mode === "ascending" && level === 49 && status === "won",
    regions: regions ?? buildFallbackRegions(size),
    placements,
    elapsedSeconds: typeof record.timeTaken === "number" ? Math.max(0, record.timeTaken) : 0,
    hasExactRegions,
  };
}
