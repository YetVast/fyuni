import {
  BOARD_COUNT,
  CELLS_PER_BOARD,
  WINNING_LINES,
  applyMove,
  getNextPlayer,
  getValidMoves,
} from "@/lib/fyugos/ultimate-tic-tac-toe/rules";
import type {
  CellValue,
  MicroBoardOutcome,
  PlayerMark,
  UltimateMatchState,
  UltimateMove,
} from "@/lib/fyugos/ultimate-tic-tac-toe/types";

const WIN_SCORE = 1_000_000;

/**
 * Positional importance weights reflecting macro line participation:
 * center (4 lines) > corners (3 lines) > edges (2 lines).
 */
const POSITION_WEIGHTS: readonly number[] = [3, 2, 3, 2, 4, 2, 3, 2, 3] as const;

export interface AiSearchOptions {
  maxNodes?: number;
  maxDepth?: number;
}

interface SearchContext {
  aiPlayer: PlayerMark;
  humanPlayer: PlayerMark;
  nodesVisited: number;
  maxNodes: number;
  aborted: boolean;
}

function countTwoInRowThreats(cells: readonly CellValue[], player: PlayerMark): number {
  let threats = 0;
  for (const [a, b, c] of WINNING_LINES) {
    const va = cells[a];
    const vb = cells[b];
    const vc = cells[c];
    const playerCount = (va === player ? 1 : 0) + (vb === player ? 1 : 0) + (vc === player ? 1 : 0);
    const emptyCount = (va === null ? 1 : 0) + (vb === null ? 1 : 0) + (vc === null ? 1 : 0);
    if (playerCount === 2 && emptyCount === 1) {
      threats += 1;
    }
  }
  return threats;
}

function wouldWinMicroBoard(
  cells: readonly CellValue[],
  cellIndex: number,
  player: PlayerMark,
): boolean {
  for (const [a, b, c] of WINNING_LINES) {
    if (a !== cellIndex && b !== cellIndex && c !== cellIndex) {
      continue;
    }
    const va = a === cellIndex ? player : cells[a];
    const vb = b === cellIndex ? player : cells[b];
    const vc = c === cellIndex ? player : cells[c];
    if (va === player && vb === player && vc === player) {
      return true;
    }
  }
  return false;
}

function countLiveMacroLinesThrough(
  microOutcomes: readonly MicroBoardOutcome[],
  boardIndex: number,
  player: PlayerMark,
): number {
  const opponent = getNextPlayer(player);
  let live = 0;

  for (const [a, b, c] of WINNING_LINES) {
    if (a !== boardIndex && b !== boardIndex && c !== boardIndex) {
      continue;
    }
    const oa = microOutcomes[a]!;
    const ob = microOutcomes[b]!;
    const oc = microOutcomes[c]!;
    const blocked =
      oa.status === "draw" ||
      ob.status === "draw" ||
      oc.status === "draw" ||
      (oa.status === "won" && oa.winner === opponent) ||
      (ob.status === "won" && ob.winner === opponent) ||
      (oc.status === "won" && oc.winner === opponent);

    if (!blocked) {
      live += 1;
    }
  }

  return live;
}

function evaluateMicroHeuristic(cells: readonly CellValue[], aiPlayer: PlayerMark): number {
  const humanPlayer = getNextPlayer(aiPlayer);
  let score = 0;

  for (const [a, b, c] of WINNING_LINES) {
    const va = cells[a];
    const vb = cells[b];
    const vc = cells[c];
    const aiCount =
      (va === aiPlayer ? 1 : 0) + (vb === aiPlayer ? 1 : 0) + (vc === aiPlayer ? 1 : 0);
    const humanCount =
      (va === humanPlayer ? 1 : 0) + (vb === humanPlayer ? 1 : 0) + (vc === humanPlayer ? 1 : 0);

    if (aiCount > 0 && humanCount > 0) {
      continue;
    }
    if (aiCount === 2) {
      score += 55;
    } else if (aiCount === 1) {
      score += 10;
    } else if (humanCount === 2) {
      score -= 62;
    } else if (humanCount === 1) {
      score -= 11;
    }
  }

  for (let idx = 0; idx < CELLS_PER_BOARD; idx += 1) {
    const cell = cells[idx];
    if (cell === aiPlayer) {
      score += POSITION_WEIGHTS[idx]! * 3;
    } else if (cell === humanPlayer) {
      score -= POSITION_WEIGHTS[idx]! * 3;
    }
  }

  return score;
}

/**
 * Evaluates a non-terminal or terminal Ultimate Tic-Tac-Toe state from aiPlayer's perspective.
 */
export function evaluatePosition(
  state: UltimateMatchState,
  aiPlayer: PlayerMark,
  plyFromRoot = 0,
): number {
  if (state.status === "won") {
    return state.winner === aiPlayer
      ? WIN_SCORE - plyFromRoot * 100
      : -WIN_SCORE + plyFromRoot * 100;
  }
  if (state.status === "draw") {
    return 0;
  }

  const humanPlayer = getNextPlayer(aiPlayer);
  let score = 0;

  // 1. Macro-board won micro boards weighted by macro-line participation
  for (let b = 0; b < BOARD_COUNT; b += 1) {
    const outcome = state.microOutcomes[b]!;
    const boardWeight = POSITION_WEIGHTS[b]!;

    if (outcome.status === "won") {
      score += outcome.winner === aiPlayer ? boardWeight * 140 : -boardWeight * 150;
    } else if (outcome.status === "active") {
      const aiLiveLines = countLiveMacroLinesThrough(state.microOutcomes, b, aiPlayer);
      const humanLiveLines = countLiveMacroLinesThrough(state.microOutcomes, b, humanPlayer);
      const relevance = Math.max(1, aiLiveLines + humanLiveLines);
      score += (evaluateMicroHeuristic(state.boards[b]!, aiPlayer) * relevance) / 2;
    }
  }

  // 2. Macro winning-line potential (2-of-3 won boards + 1 active board is critical)
  for (const [a, b, c] of WINNING_LINES) {
    const lineOutcomes = [
      state.microOutcomes[a]!,
      state.microOutcomes[b]!,
      state.microOutcomes[c]!,
    ] as const;

    let aiWon = 0;
    let humanWon = 0;
    let drawn = 0;
    let activeThreatBonus = 0;

    for (let idx = 0; idx < 3; idx += 1) {
      const outcome = lineOutcomes[idx]!;
      const boardIdx = idx === 0 ? a : idx === 1 ? b : c;
      if (outcome.status === "won") {
        if (outcome.winner === aiPlayer) {
          aiWon += 1;
        } else {
          humanWon += 1;
        }
      } else if (outcome.status === "draw") {
        drawn += 1;
      } else {
        const boardCells = state.boards[boardIdx]!;
        if (countTwoInRowThreats(boardCells, aiPlayer) > 0) {
          activeThreatBonus += 1;
        }
        if (countTwoInRowThreats(boardCells, humanPlayer) > 0) {
          activeThreatBonus -= 1;
        }
      }
    }

    if (drawn > 0 || (aiWon > 0 && humanWon > 0)) {
      continue;
    }

    if (aiWon === 2) {
      score += 2400 + (activeThreatBonus > 0 ? 450 : 0);
    } else if (aiWon === 1) {
      score += 360;
    } else if (humanWon === 2) {
      score -= 2650 + (activeThreatBonus < 0 ? 500 : 0);
    } else if (humanWon === 1) {
      score -= 390;
    }
  }

  // 3. Forced-board mobility (free choice is a major tactical advantage)
  if (state.forcedBoardIndex === null) {
    score += state.currentPlayer === aiPlayer ? 190 : -220;
  } else {
    const forcedBoardCells = state.boards[state.forcedBoardIndex]!;
    if (state.currentPlayer === aiPlayer && countTwoInRowThreats(forcedBoardCells, aiPlayer) > 0) {
      score += 140;
    } else if (
      state.currentPlayer === humanPlayer &&
      countTwoInRowThreats(forcedBoardCells, humanPlayer) > 0
    ) {
      score -= 160;
    }
  }

  return score;
}

function scoreMoveOrdering(state: UltimateMatchState, move: UltimateMove): number {
  const mover = state.currentPlayer;
  const opponent = getNextPlayer(mover);
  const currentBoard = state.boards[move.boardIndex]!;
  let priority = POSITION_WEIGHTS[move.cellIndex]! * 8 + POSITION_WEIGHTS[move.boardIndex]! * 4;

  const winsMicro = wouldWinMicroBoard(currentBoard, move.cellIndex, mover);
  if (winsMicro) {
    priority +=
      2500 + countLiveMacroLinesThrough(state.microOutcomes, move.boardIndex, mover) * 350;
  }

  const blocksOpponentMicro = wouldWinMicroBoard(currentBoard, move.cellIndex, opponent);
  if (blocksOpponentMicro) {
    priority += 1600;
  }

  // Simulate post-move outcome of the destination board to avoid giving opponent free choice
  // or sending them directly to a board where they hold immediate threats.
  const destOutcome = state.microOutcomes[move.cellIndex]!;
  const destBecomesCompletedBySelf =
    move.boardIndex === move.cellIndex &&
    (winsMicro || currentBoard.filter((c) => c === null).length === 1);

  if (destOutcome.status !== "active" || destBecomesCompletedBySelf) {
    priority -= winsMicro ? 350 : 1500;
  } else {
    const destBoard = state.boards[move.cellIndex]!;
    const opponentDestThreats = countTwoInRowThreats(destBoard, opponent);
    if (opponentDestThreats > 0) {
      priority -= 900 * opponentDestThreats;
    }
  }

  return priority;
}

function orderMoves(state: UltimateMatchState, moves: UltimateMove[]): UltimateMove[] {
  return [...moves].sort((a, b) => scoreMoveOrdering(state, b) - scoreMoveOrdering(state, a));
}

function alphabeta(
  state: UltimateMatchState,
  depth: number,
  plyFromRoot: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  ctx: SearchContext,
): number {
  ctx.nodesVisited += 1;
  if (ctx.nodesVisited >= ctx.maxNodes) {
    ctx.aborted = true;
    return evaluatePosition(state, ctx.aiPlayer, plyFromRoot);
  }

  if (state.status !== "playing" || depth === 0) {
    return evaluatePosition(state, ctx.aiPlayer, plyFromRoot);
  }

  const moves = orderMoves(state, getValidMoves(state));
  if (moves.length === 0) {
    return evaluatePosition(state, ctx.aiPlayer, plyFromRoot);
  }

  if (maximizing) {
    let best = -Infinity;
    for (const move of moves) {
      const result = applyMove(state, move);
      if (!result.accepted) {
        continue;
      }
      const value = alphabeta(result.state, depth - 1, plyFromRoot + 1, alpha, beta, false, ctx);
      if (ctx.aborted) {
        return best === -Infinity ? value : best;
      }
      if (value > best) {
        best = value;
      }
      if (best > alpha) {
        alpha = best;
      }
      if (alpha >= beta) {
        break;
      }
    }
    return best;
  }

  let best = Infinity;
  for (const move of moves) {
    const result = applyMove(state, move);
    if (!result.accepted) {
      continue;
    }
    const value = alphabeta(result.state, depth - 1, plyFromRoot + 1, alpha, beta, true, ctx);
    if (ctx.aborted) {
      return best === Infinity ? value : best;
    }
    if (value < best) {
      best = value;
    }
    if (best < beta) {
      beta = best;
    }
    if (alpha >= beta) {
      break;
    }
  }
  return best;
}

/**
 * Selects a legal, strategically strong move for the computer opponent (default: O)
 * using immediate win detection followed by iterative-deepening alpha-beta minimax.
 */
export function chooseComputerMove(
  state: UltimateMatchState,
  aiPlayer: PlayerMark = "O",
  options: AiSearchOptions = {},
): UltimateMove | null {
  if (state.status !== "playing" || state.currentPlayer !== aiPlayer) {
    return null;
  }

  const legalMoves = getValidMoves(state);
  if (legalMoves.length === 0) {
    return null;
  }
  if (legalMoves.length === 1) {
    return legalMoves[0]!;
  }

  // Immediate macro-board winning move short-circuit
  for (const move of legalMoves) {
    const outcome = applyMove(state, move);
    if (outcome.accepted && outcome.state.status === "won" && outcome.state.winner === aiPlayer) {
      return move;
    }
  }

  let candidateMoves = orderMoves(state, legalMoves);
  const maxNodes = options.maxNodes ?? 15_000;
  const maxDepth =
    options.maxDepth ?? (candidateMoves.length <= 6 ? 5 : candidateMoves.length <= 12 ? 4 : 3);

  let bestMove = candidateMoves[0]!;
  const ctx: SearchContext = {
    aiPlayer,
    humanPlayer: getNextPlayer(aiPlayer),
    nodesVisited: 0,
    maxNodes,
    aborted: false,
  };

  for (let depth = 2; depth <= maxDepth; depth += 1) {
    let depthBestMove = candidateMoves[0]!;
    let depthBestScore = -Infinity;
    let alpha = -Infinity;
    const beta = Infinity;

    for (const move of candidateMoves) {
      const result = applyMove(state, move);
      if (!result.accepted) {
        continue;
      }

      const score = alphabeta(result.state, depth - 1, 1, alpha, beta, false, ctx);
      if (ctx.aborted) {
        break;
      }

      if (score > depthBestScore) {
        depthBestScore = score;
        depthBestMove = move;
      }
      if (score > alpha) {
        alpha = score;
      }
    }

    if (ctx.aborted) {
      break;
    }

    bestMove = depthBestMove;

    // Principal variation ordering: search the previous depth's best move first on the next depth.
    candidateMoves = [
      bestMove,
      ...candidateMoves.filter(
        (move) => move.boardIndex !== bestMove.boardIndex || move.cellIndex !== bestMove.cellIndex,
      ),
    ];

    if (depthBestScore >= WIN_SCORE - 10_000) {
      break;
    }
  }

  return bestMove;
}
