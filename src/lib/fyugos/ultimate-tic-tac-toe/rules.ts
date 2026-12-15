import type {
  ApplyMoveResult,
  CellValue,
  LineIndices,
  MatchStatus,
  MicroBoardCells,
  MicroBoardOutcome,
  MoveValidationResult,
  PlayerMark,
  UltimateGameMode,
  UltimateMatchState,
  UltimateMove,
} from "@/lib/fyugos/ultimate-tic-tac-toe/types";

export const BOARD_COUNT = 9;
export const CELLS_PER_BOARD = 9;

export const WINNING_LINES: readonly LineIndices[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
] as const;

export const POSITION_LABELS: readonly string[] = [
  "Top-Left",
  "Top-Center",
  "Top-Right",
  "Middle-Left",
  "Center",
  "Middle-Right",
  "Bottom-Left",
  "Bottom-Center",
  "Bottom-Right",
] as const;

/**
 * Switches the active player between X and O.
 */
export function getNextPlayer(player: PlayerMark): PlayerMark {
  return player === "X" ? "O" : "X";
}

/**
 * Returns a fresh 9-cell empty micro board.
 */
export function createEmptyMicroBoard(): MicroBoardCells {
  return Array<CellValue>(CELLS_PER_BOARD).fill(null);
}

/**
 * Creates a fresh Ultimate Tic-Tac-Toe match state for the selected mode.
 * X always moves first and may choose any cell on any of the nine micro boards.
 */
export function createInitialMatchState(mode: UltimateGameMode = "one-fyudee"): UltimateMatchState {
  return {
    mode,
    boards: Array.from({ length: BOARD_COUNT }, () => createEmptyMicroBoard()),
    microOutcomes: Array.from({ length: BOARD_COUNT }, () => ({ status: "active" })),
    currentPlayer: "X",
    forcedBoardIndex: null,
    status: "playing",
    winner: null,
    winningMacroLine: null,
    moveCount: 0,
    lastMove: null,
  };
}

/**
 * Alias for resetting a match cleanly while keeping explicit mode selection.
 */
export function resetMatch(mode: UltimateGameMode): UltimateMatchState {
  return createInitialMatchState(mode);
}

/**
 * Detects a three-in-a-row winner on any 9-cell grid.
 */
export function detectLineWin(
  cells: readonly CellValue[],
): { winner: PlayerMark; winningLine: LineIndices } | null {
  for (const line of WINNING_LINES) {
    const [a, b, c] = line;
    const first = cells[a];
    if (first && first === cells[b] && first === cells[c]) {
      return { winner: first, winningLine: line };
    }
  }
  return null;
}

/**
 * Checks whether all 9 cells in a micro board are occupied.
 */
export function isBoardFull(cells: readonly CellValue[]): boolean {
  return cells.length === CELLS_PER_BOARD && cells.every((cell) => cell !== null);
}

/**
 * Evaluates a single micro board into active, won, or drawn state.
 */
export function evaluateMicroBoard(cells: MicroBoardCells): MicroBoardOutcome {
  const win = detectLineWin(cells);
  if (win) {
    return { status: "won", winner: win.winner, winningLine: win.winningLine };
  }
  if (isBoardFull(cells)) {
    return { status: "draw" };
  }
  return { status: "active" };
}

/**
 * Evaluates the 3x3 macro board from all nine micro-board outcomes.
 */
export function evaluateMacroBoard(microOutcomes: readonly MicroBoardOutcome[]): {
  status: MatchStatus;
  winner: PlayerMark | null;
  winningMacroLine: LineIndices | null;
} {
  const macroMarks: CellValue[] = microOutcomes.map((outcome) =>
    outcome.status === "won" ? outcome.winner : null,
  );
  const macroWin = detectLineWin(macroMarks);
  if (macroWin) {
    return {
      status: "won",
      winner: macroWin.winner,
      winningMacroLine: macroWin.winningLine,
    };
  }

  const allCompleted = microOutcomes.every((outcome) => outcome.status !== "active");
  if (allCompleted) {
    return {
      status: "draw",
      winner: null,
      winningMacroLine: null,
    };
  }

  return {
    status: "playing",
    winner: null,
    winningMacroLine: null,
  };
}

/**
 * Determines the forced micro-board index from the relative cell played.
 * Returns null (free choice) if the destination micro board is already won or drawn.
 */
export function computeNextForcedBoard(
  microOutcomes: readonly MicroBoardOutcome[],
  cellIndex: number,
): number | null {
  const target = microOutcomes[cellIndex];
  if (!target || target.status !== "active") {
    return null;
  }
  return cellIndex;
}

/**
 * Returns true when the active player has free choice across all remaining open boards.
 */
export function isFreeChoiceTurn(state: UltimateMatchState): boolean {
  return state.status === "playing" && state.forcedBoardIndex === null;
}

/**
 * Returns the list of micro-board indices eligible for play on the current turn.
 */
export function getValidBoardIndices(state: UltimateMatchState): number[] {
  if (state.status !== "playing") {
    return [];
  }

  if (state.forcedBoardIndex !== null) {
    const forcedOutcome = state.microOutcomes[state.forcedBoardIndex];
    if (forcedOutcome && forcedOutcome.status === "active") {
      return [state.forcedBoardIndex];
    }
  }

  const openBoards: number[] = [];
  for (let index = 0; index < state.microOutcomes.length; index += 1) {
    if (state.microOutcomes[index]?.status === "active") {
      openBoards.push(index);
    }
  }
  return openBoards;
}

/**
 * Returns every legal (boardIndex, cellIndex) move for the current state.
 */
export function getValidMoves(state: UltimateMatchState): UltimateMove[] {
  if (state.status !== "playing") {
    return [];
  }

  const validBoards = getValidBoardIndices(state);
  const moves: UltimateMove[] = [];

  for (const boardIndex of validBoards) {
    const board = state.boards[boardIndex];
    if (!board) {
      continue;
    }
    for (let cellIndex = 0; cellIndex < CELLS_PER_BOARD; cellIndex += 1) {
      if (board[cellIndex] === null) {
        moves.push({ boardIndex, cellIndex });
      }
    }
  }

  return moves;
}

function isValidIndex(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < BOARD_COUNT;
}

/**
 * Validates whether a move obeys all Ultimate Tic-Tac-Toe rules in the given state.
 */
export function validateMove(state: UltimateMatchState, move: UltimateMove): MoveValidationResult {
  if (state.status !== "playing") {
    return { valid: false, reason: "match-over" };
  }

  if (!isValidIndex(move.boardIndex) || !isValidIndex(move.cellIndex)) {
    return { valid: false, reason: "invalid-coordinates" };
  }

  const boardOutcome = state.microOutcomes[move.boardIndex];
  if (!boardOutcome || boardOutcome.status !== "active") {
    return { valid: false, reason: "board-completed" };
  }

  if (state.forcedBoardIndex !== null && move.boardIndex !== state.forcedBoardIndex) {
    return { valid: false, reason: "wrong-board" };
  }

  const board = state.boards[move.boardIndex];
  if (!board || board[move.cellIndex] !== null) {
    return { valid: false, reason: "cell-occupied" };
  }

  return { valid: true };
}

/**
 * Purely applies a move to the Ultimate Tic-Tac-Toe state.
 * Rejects illegal moves without mutating the supplied state.
 */
export function applyMove(state: UltimateMatchState, move: UltimateMove): ApplyMoveResult {
  const validation = validateMove(state, move);
  if (!validation.valid) {
    return {
      accepted: false,
      reason: validation.reason,
      state,
    };
  }

  const player = state.currentPlayer;
  const targetBoard = state.boards[move.boardIndex]!;
  const updatedBoard = targetBoard.map((cell, index) => (index === move.cellIndex ? player : cell));
  const updatedMicroOutcome = evaluateMicroBoard(updatedBoard);

  const nextBoards = state.boards.map((board, index) =>
    index === move.boardIndex ? updatedBoard : board,
  );
  const nextOutcomes = state.microOutcomes.map((outcome, index) =>
    index === move.boardIndex ? updatedMicroOutcome : outcome,
  );

  const macroResult = evaluateMacroBoard(nextOutcomes);
  const isFinished = macroResult.status !== "playing";

  const nextState: UltimateMatchState = {
    mode: state.mode,
    boards: nextBoards,
    microOutcomes: nextOutcomes,
    currentPlayer: isFinished ? player : getNextPlayer(player),
    forcedBoardIndex: isFinished ? null : computeNextForcedBoard(nextOutcomes, move.cellIndex),
    status: macroResult.status,
    winner: macroResult.winner,
    winningMacroLine: macroResult.winningMacroLine,
    moveCount: state.moveCount + 1,
    lastMove: {
      boardIndex: move.boardIndex,
      cellIndex: move.cellIndex,
      player,
    },
  };

  return {
    accepted: true,
    state: nextState,
  };
}
