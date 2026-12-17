import { getDifficultyConfig } from "@/lib/fyugos/1s2d/config";
import { isWinningClue, scoreGuess, validateGuess } from "@/lib/fyugos/1s2d/engine";
import { getAscendingLevelSpec } from "@/lib/fyugos/pandhidoku/config";
import { isPuzzleSolved } from "@/lib/fyugos/pandhidoku/gameplay";
import type { PandhidokuGridSize, PandhidokuPuzzle } from "@/lib/fyugos/pandhidoku/types";
import { evaluateMacroBoard, evaluateMicroBoard } from "@/lib/fyugos/ultimate-tic-tac-toe/rules";
import {
  FYUNI_GAME_VERSIONS,
  OneS2dPlaySubmissionSchema,
  PandhidokuPlaySubmissionSchema,
  UltimatePlaySubmissionSchema,
  type OneS2dHistoryDetails,
  type PandhidokuHistoryDetails,
  type PlayableFyugoId,
  type UltimateTicTacToeHistoryDetails,
} from "@/types/fyudee-stats";

export type ValidatedCompletedPlay =
  | {
      fyugoId: "1s2d";
      result: "won" | "revealed";
      timeTaken: number;
      gameVersion: string;
      details: OneS2dHistoryDetails;
    }
  | {
      fyugoId: "ultimate-tic-tac-toe";
      result: "win" | "loss" | "draw" | "x-won" | "o-won";
      timeTaken: number;
      gameVersion: string;
      details: UltimateTicTacToeHistoryDetails;
    }
  | {
      fyugoId: "pandhidoku";
      result: "won" | "revealed";
      timeTaken: number;
      gameVersion: string;
      details: PandhidokuHistoryDetails;
    };

export type PlayValidationResult =
  { ok: true; data: ValidatedCompletedPlay } | { ok: false; message: string };

function isValidSecretCode(
  secret: string,
  difficultyId: "easy" | "medium" | "hard" | "god",
): boolean {
  const config = getDifficultyConfig(difficultyId);
  if (secret.length !== config.length) {
    return false;
  }
  const pattern = config.characterKind === "alphabets" ? /^[A-Z]+$/ : /^[0-9]+$/;
  if (!pattern.test(secret)) {
    return false;
  }
  return new Set(secret).size === secret.length;
}

function validateOneS2dSubmission(rawData: unknown): PlayValidationResult {
  const parsed = OneS2dPlaySubmissionSchema.safeParse(rawData);
  if (!parsed.success) {
    return { ok: false, message: "Invalid 1s2d completion payload." };
  }

  const data = parsed.data;
  const config = getDifficultyConfig(data.difficultyId);

  if (!isValidSecretCode(data.revealedSecret, data.difficultyId)) {
    return { ok: false, message: "Invalid 1s2d secret code for selected difficulty." };
  }

  for (let index = 0; index < data.attempts.length; index += 1) {
    const attempt = data.attempts[index]!;
    if (attempt.attemptNumber !== index + 1) {
      return { ok: false, message: "1s2d attempt numbers must be sequential starting at 1." };
    }
    const guessValidation = validateGuess(attempt.guess, data.difficultyId);
    if (!guessValidation.valid || guessValidation.normalizedGuess !== attempt.guess) {
      return { ok: false, message: `Invalid 1s2d attempt #${attempt.attemptNumber}.` };
    }

    const expectedClue = scoreGuess(data.revealedSecret, attempt.guess);
    if (
      attempt.spotOn !== expectedClue.spotOn ||
      attempt.displaced !== expectedClue.displaced ||
      attempt.result !== `${expectedClue.spotOn}S${expectedClue.displaced}D`
    ) {
      return { ok: false, message: `Inconsistent 1s2d clue on attempt #${attempt.attemptNumber}.` };
    }

    const isLast = index === data.attempts.length - 1;
    const isWin = isWinningClue(expectedClue, config.length);
    if (!isLast && isWin) {
      return { ok: false, message: "Winning guess must be the final attempt in a 1s2d round." };
    }
    if (data.status === "revealed" && isWin) {
      return { ok: false, message: "Revealed 1s2d round cannot include a winning guess." };
    }
  }

  if (data.status === "won") {
    const lastAttempt = data.attempts[data.attempts.length - 1];
    if (!lastAttempt || lastAttempt.guess !== data.revealedSecret) {
      return { ok: false, message: "Won 1s2d round must end with the decoded secret attempt." };
    }
  }

  const details: OneS2dHistoryDetails = {
    difficultyId: data.difficultyId,
    difficultyName: config.name,
    codeLength: config.length,
    attemptCount: data.attempts.length,
    ...(data.status === "won" ? { crackedAttemptNumber: data.attempts.length } : {}),
    revealedSecret: data.revealedSecret,
    attempts: data.attempts,
  };

  return {
    ok: true,
    data: {
      fyugoId: "1s2d",
      result: data.status,
      timeTaken: data.timeTaken,
      gameVersion: FYUNI_GAME_VERSIONS["1s2d"],
      details,
    },
  };
}

function validateUltimateSubmission(
  rawData: unknown,
  serverDurationSeconds: number,
): PlayValidationResult {
  const parsed = UltimatePlaySubmissionSchema.safeParse(rawData);
  if (!parsed.success) {
    return { ok: false, message: "Invalid Ultimate Tic-Tac-Toe completion payload." };
  }

  const data = parsed.data;
  const actualOccupiedCells = data.boards.reduce(
    (sum, board) => sum + board.filter((cell) => cell !== null).length,
    0,
  );
  if (actualOccupiedCells !== data.moveCount) {
    return {
      ok: false,
      message: "Ultimate Tic-Tac-Toe moveCount does not match board occupancy.",
    };
  }

  const microOutcomes = data.boards.map((board) => evaluateMicroBoard(board));
  const macroResult = evaluateMacroBoard(microOutcomes);

  if (macroResult.status !== data.status || macroResult.winner !== data.winner) {
    return {
      ok: false,
      message: "Ultimate Tic-Tac-Toe board outcome does not match reported match result.",
    };
  }

  if (data.lastMove) {
    const cellOwner = data.boards[data.lastMove.boardIndex]?.[data.lastMove.cellIndex];
    if (cellOwner !== data.lastMove.player) {
      return {
        ok: false,
        message: "Ultimate Tic-Tac-Toe lastMove does not match board state.",
      };
    }
  }

  let microBoardsWonX = 0;
  let microBoardsWonO = 0;
  let microBoardsDrawn = 0;
  for (const outcome of microOutcomes) {
    if (outcome.status === "won") {
      if (outcome.winner === "X") {
        microBoardsWonX += 1;
      } else {
        microBoardsWonO += 1;
      }
    } else if (outcome.status === "draw") {
      microBoardsDrawn += 1;
    }
  }

  let result: "win" | "loss" | "draw" | "x-won" | "o-won";
  if (data.mode === "one-fyudee") {
    result = data.status === "draw" ? "draw" : data.winner === "X" ? "win" : "loss";
  } else {
    result = data.status === "draw" ? "draw" : data.winner === "X" ? "x-won" : "o-won";
  }

  const details: UltimateTicTacToeHistoryDetails = {
    mode: data.mode,
    winner: data.winner,
    moveCount: data.moveCount,
    playerNames: data.playerNames,
    microBoardsWonX,
    microBoardsWonO,
    microBoardsDrawn,
    winningMacroLine: macroResult.winningMacroLine
      ? [
          macroResult.winningMacroLine[0],
          macroResult.winningMacroLine[1],
          macroResult.winningMacroLine[2],
        ]
      : null,
    boardCells: data.boards.flat(),
    ...(data.lastMove !== undefined ? { lastMove: data.lastMove } : {}),
  };

  return {
    ok: true,
    data: {
      fyugoId: "ultimate-tic-tac-toe",
      result,
      timeTaken: serverDurationSeconds,
      gameVersion: FYUNI_GAME_VERSIONS["ultimate-tic-tac-toe"],
      details,
    },
  };
}

function validatePandhidokuSubmission(rawData: unknown): PlayValidationResult {
  const parsed = PandhidokuPlaySubmissionSchema.safeParse(rawData);
  if (!parsed.success) {
    return { ok: false, message: "Invalid Pandhidoku completion payload." };
  }

  const data = parsed.data;
  const size = data.size;

  if (data.mode === "ascending") {
    if (data.level === undefined) {
      return { ok: false, message: "Pandhidoku Levels mode requires a level number (1–49)." };
    }
    const spec = getAscendingLevelSpec(data.level);
    if (spec.gridSize !== size) {
      return {
        ok: false,
        message: `Pandhidoku Level ${data.level} requires a ${spec.gridSize}×${spec.gridSize} grid.`,
      };
    }
  } else {
    if (size < 7 || size > 11) {
      return { ok: false, message: "Pandhidoku Random mode supports grid sizes 7×7 to 11×11." };
    }
  }

  if (data.regions.length !== size) {
    return { ok: false, message: "Pandhidoku regions grid row count does not match size." };
  }

  const seenRegions = new Set<number>();
  for (const row of data.regions) {
    if (row.length !== size) {
      return { ok: false, message: "Pandhidoku regions grid column count does not match size." };
    }
    for (const regionId of row) {
      if (regionId < 0 || regionId >= size) {
        return { ok: false, message: "Pandhidoku region ID out of bounds." };
      }
      seenRegions.add(regionId);
    }
  }
  if (seenRegions.size !== size) {
    return { ok: false, message: "Pandhidoku puzzle must contain exactly N distinct regions." };
  }

  for (const cell of data.placements) {
    if (cell.row >= size || cell.col >= size) {
      return { ok: false, message: "Pandhidoku placement coordinates out of bounds." };
    }
  }

  const verificationPuzzle: PandhidokuPuzzle = {
    id: `verify-${data.puzzleSeed}`,
    seed: data.puzzleSeed,
    size: size as PandhidokuGridSize,
    regions: data.regions,
    solution: [],
    difficulty: {
      tier: 0,
      tierLabel: data.tierLabel ?? "Puzzle",
      minRegionSize: 1,
      maxRegionSize: size,
      initialForcedCount: 0,
      pointingEliminations: 0,
      shadowEliminations: 0,
      subsetEliminations: 0,
      lookaheadBranches: 0,
      irregularRegionCount: 0,
      score: 0,
    },
  };

  if (data.status === "won" && !isPuzzleSolved(verificationPuzzle, data.placements)) {
    return {
      ok: false,
      message: "Submitted Pandhidoku placements do not satisfy puzzle solution rules.",
    };
  }

  const details: PandhidokuHistoryDetails = {
    mode: data.mode,
    size,
    ...(data.level !== undefined ? { level: data.level } : {}),
    ...(data.tierLabel ? { tierLabel: data.tierLabel } : {}),
    tailMode: data.tailMode,
    puzzleSeed: data.puzzleSeed,
    placedCount: data.placements.length,
    placements: data.placements,
    regionCells: data.regions.flat(),
  };

  return {
    ok: true,
    data: {
      fyugoId: "pandhidoku",
      result: data.status,
      timeTaken: data.timeTaken,
      gameVersion: FYUNI_GAME_VERSIONS.pandhidoku,
      details,
    },
  };
}

/**
 * Validates submitted completion payloads against the authoritative rules of the target Fyugo.
 * Note: Puzzle secrets/boards for 1s2d and Pandhidoku are generated client-side in V1;
 * validation verifies structural/rule consistency and authentic player ownership, not anti-cheat secret secrecy.
 */
export function validatePlayCompletion(
  fyugoId: PlayableFyugoId,
  rawData: unknown,
  serverDurationSeconds: number,
): PlayValidationResult {
  switch (fyugoId) {
    case "1s2d":
      return validateOneS2dSubmission(rawData);
    case "ultimate-tic-tac-toe":
      return validateUltimateSubmission(rawData, serverDurationSeconds);
    case "pandhidoku":
      return validatePandhidokuSubmission(rawData);
  }
}
