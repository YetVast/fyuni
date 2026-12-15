import { describe, expect, it } from "vitest";
import { chooseComputerMove } from "@/lib/fyugos/ultimate-tic-tac-toe/ai";
import {
  BOARD_COUNT,
  CELLS_PER_BOARD,
  applyMove,
  computeNextForcedBoard,
  createEmptyMicroBoard,
  createInitialMatchState,
  evaluateMacroBoard,
  evaluateMicroBoard,
  getValidBoardIndices,
  getValidMoves,
  isFreeChoiceTurn,
  resetMatch,
  validateMove,
} from "@/lib/fyugos/ultimate-tic-tac-toe/rules";
import type {
  CellValue,
  MicroBoardCells,
  MicroBoardOutcome,
  PlayerMark,
  UltimateMatchState,
} from "@/lib/fyugos/ultimate-tic-tac-toe/types";

function makeBoard(pattern: string): MicroBoardCells {
  return Array.from(pattern).map((ch) => (ch === "X" || ch === "O" ? ch : null));
}

function makeCustomState(params: {
  boards?: MicroBoardCells[];
  currentPlayer?: PlayerMark;
  forcedBoardIndex?: number | null;
  mode?: "one-fyudee" | "two-fyudees";
  moveCount?: number;
}): UltimateMatchState {
  const boards =
    params.boards ?? Array.from({ length: BOARD_COUNT }, () => createEmptyMicroBoard());
  const microOutcomes: MicroBoardOutcome[] = boards.map((board) => evaluateMicroBoard(board));
  const macro = evaluateMacroBoard(microOutcomes);

  return {
    mode: params.mode ?? "one-fyudee",
    boards,
    microOutcomes,
    currentPlayer: params.currentPlayer ?? "X",
    forcedBoardIndex: params.forcedBoardIndex ?? null,
    status: macro.status,
    winner: macro.winner,
    winningMacroLine: macro.winningMacroLine,
    moveCount: params.moveCount ?? 0,
    lastMove: null,
  };
}

describe("Ultimate Tic-Tac-Toe rules engine", () => {
  it("initializes an empty 9x9 board (81 cells) with X starting in free choice", () => {
    const initial = createInitialMatchState("two-fyudees");

    expect(initial.boards).toHaveLength(9);
    for (const board of initial.boards) {
      expect(board).toHaveLength(CELLS_PER_BOARD);
      expect(board.every((cell) => cell === null)).toBe(true);
    }
    expect(initial.microOutcomes.every((outcome) => outcome.status === "active")).toBe(true);
    expect(initial.currentPlayer).toBe("X");
    expect(initial.forcedBoardIndex).toBeNull();
    expect(isFreeChoiceTurn(initial)).toBe(true);
    expect(initial.status).toBe("playing");
    expect(initial.winner).toBeNull();
    expect(getValidBoardIndices(initial)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(getValidMoves(initial)).toHaveLength(81);
  });

  it("allows first move on any board and maps all nine relative cell positions to the forced board", () => {
    for (let cellIndex = 0; cellIndex < 9; cellIndex += 1) {
      const start = createInitialMatchState("two-fyudees");
      const firstBoard = (cellIndex + 4) % 9;
      const result = applyMove(start, { boardIndex: firstBoard, cellIndex });

      expect(result.accepted).toBe(true);
      expect(result.state.currentPlayer).toBe("O");
      expect(result.state.forcedBoardIndex).toBe(cellIndex);
      expect(getValidBoardIndices(result.state)).toEqual([cellIndex]);
      expect(isFreeChoiceTurn(result.state)).toBe(false);
    }
  });

  it("rejects wrong-board moves, occupied cells, completed boards, invalid coordinates, and post-match moves", () => {
    const start = createInitialMatchState("two-fyudees");
    const afterX = applyMove(start, { boardIndex: 4, cellIndex: 2 }).state;
    expect(afterX.forcedBoardIndex).toBe(2);

    // Wrong board
    const wrongBoard = applyMove(afterX, { boardIndex: 4, cellIndex: 0 });
    expect(wrongBoard.accepted).toBe(false);
    if (!wrongBoard.accepted) {
      expect(wrongBoard.reason).toBe("wrong-board");
    }

    // Out-of-bounds coordinates
    expect(validateMove(start, { boardIndex: -1, cellIndex: 0 })).toEqual({
      valid: false,
      reason: "invalid-coordinates",
    });
    expect(validateMove(start, { boardIndex: 0, cellIndex: 9 })).toEqual({
      valid: false,
      reason: "invalid-coordinates",
    });

    // Occupied cell (in free-choice board after sending back to board 4)
    const afterO = applyMove(afterX, { boardIndex: 2, cellIndex: 4 }).state;
    expect(afterO.forcedBoardIndex).toBe(4);
    const occupied = applyMove(afterO, { boardIndex: 4, cellIndex: 2 });
    expect(occupied.accepted).toBe(false);
    if (!occupied.accepted) {
      expect(occupied.reason).toBe("cell-occupied");
    }
    expect(occupied.state).toBe(afterO);

    // Completed board rejection even under free choice
    const boardsWithWon0 = Array.from({ length: 9 }, (_, idx) =>
      idx === 0 ? makeBoard("XXX......") : createEmptyMicroBoard(),
    );
    const freeState = makeCustomState({
      boards: boardsWithWon0,
      currentPlayer: "O",
      forcedBoardIndex: null,
    });
    const playInWonBoard = applyMove(freeState, { boardIndex: 0, cellIndex: 4 });
    expect(playInWonBoard.accepted).toBe(false);
    if (!playInWonBoard.accepted) {
      expect(playInWonBoard.reason).toBe("board-completed");
    }
  });

  it("grants free choice across remaining active boards when destination board is already won or drawn", () => {
    const boards = Array.from({ length: 9 }, () => createEmptyMicroBoard());
    // Board 0 is won by X; board 1 is drawn
    boards[0] = makeBoard("XXXOO....");
    boards[1] = makeBoard("XOXOOXXXO");

    const state = makeCustomState({
      boards,
      currentPlayer: "X",
      forcedBoardIndex: 4,
    });

    // Playing cell 0 sends opponent to won board 0 -> free choice
    const toWon = applyMove(state, { boardIndex: 4, cellIndex: 0 });
    expect(toWon.accepted).toBe(true);
    expect(toWon.state.forcedBoardIndex).toBeNull();
    expect(isFreeChoiceTurn(toWon.state)).toBe(true);
    expect(getValidBoardIndices(toWon.state)).toEqual([2, 3, 4, 5, 6, 7, 8]);

    // Playing cell 1 sends opponent to drawn board 1 -> free choice
    const toDrawn = applyMove(state, { boardIndex: 4, cellIndex: 1 });
    expect(toDrawn.accepted).toBe(true);
    expect(toDrawn.state.forcedBoardIndex).toBeNull();
    expect(getValidBoardIndices(toDrawn.state)).toEqual([2, 3, 4, 5, 6, 7, 8]);

    // Edge case: winning board 2 by playing cell 2 inside board 2 grants free choice
    boards[2] = makeBoard("XX.......");
    const selfWinState = makeCustomState({
      boards,
      currentPlayer: "X",
      forcedBoardIndex: 2,
    });
    const selfWin = applyMove(selfWinState, { boardIndex: 2, cellIndex: 2 });
    expect(selfWin.accepted).toBe(true);
    expect(selfWin.state.microOutcomes[2]).toEqual({
      status: "won",
      winner: "X",
      winningLine: [0, 1, 2],
    });
    expect(selfWin.state.forcedBoardIndex).toBeNull();
    expect(computeNextForcedBoard(selfWin.state.microOutcomes, 2)).toBeNull();
  });

  it("detects micro-board wins across rows, columns, and diagonals, as well as micro-board draws", () => {
    const winPatterns = [
      "XXX......",
      "...OOO...",
      "......XXX",
      "O..O..O..",
      ".X..X..X.",
      "..O..O..O",
      "X...X...X",
      "..O.O.O..",
    ];

    for (const pattern of winPatterns) {
      const outcome = evaluateMicroBoard(makeBoard(pattern));
      expect(outcome.status).toBe("won");
    }

    const drawOutcome = evaluateMicroBoard(makeBoard("XOXOOXXXO"));
    expect(drawOutcome).toEqual({ status: "draw" });
  });

  it("detects macro-board wins across rows, columns, and diagonals and prevents further moves", () => {
    const macroLines: Array<[number, number, number]> = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8],
      [0, 4, 8],
      [2, 4, 6],
    ];

    for (const [a, b, c] of macroLines) {
      const boards = Array.from({ length: 9 }, () => createEmptyMicroBoard());
      boards[a] = makeBoard("XXX......");
      boards[b] = makeBoard("XXX......");
      boards[c] = makeBoard("XX.......");

      const state = makeCustomState({
        boards,
        currentPlayer: "X",
        forcedBoardIndex: c,
      });
      const winResult = applyMove(state, { boardIndex: c, cellIndex: 2 });
      expect(winResult.accepted).toBe(true);
      expect(winResult.state.status).toBe("won");
      expect(winResult.state.winner).toBe("X");
      expect(winResult.state.winningMacroLine).toEqual([a, b, c]);
      expect(winResult.state.forcedBoardIndex).toBeNull();
      expect(getValidMoves(winResult.state)).toHaveLength(0);

      // No moves allowed after match completion
      const afterEnd = applyMove(winResult.state, {
        boardIndex: (c + 1) % 9,
        cellIndex: 0,
      });
      expect(afterEnd.accepted).toBe(false);
      if (!afterEnd.accepted) {
        expect(afterEnd.reason).toBe("match-over");
      }
    }
  });

  it("detects an overall match draw when all 9 micro boards complete without a macro winning line", () => {
    // Macro winners arranged with no 3-in-a-row:
    // X O X
    // O O X
    // X X (final board becomes drawn)
    const boards: MicroBoardCells[] = [
      makeBoard("XXX......"), // 0: X
      makeBoard("OOO......"), // 1: O
      makeBoard("XXX......"), // 2: X
      makeBoard("OOO......"), // 3: O
      makeBoard("OOO......"), // 4: O
      makeBoard("XXX......"), // 5: X
      makeBoard("XXX......"), // 6: X
      makeBoard("XXX......"), // 7: X
      makeBoard("XOXOOXXX."), // 8: 1 cell left -> O completes draw
    ];

    const nearDrawState = makeCustomState({
      boards,
      currentPlayer: "O",
      forcedBoardIndex: 8,
    });
    const drawResult = applyMove(nearDrawState, { boardIndex: 8, cellIndex: 8 });
    expect(drawResult.accepted).toBe(true);
    expect(drawResult.state.microOutcomes[8]).toEqual({ status: "draw" });
    expect(drawResult.state.status).toBe("draw");
    expect(drawResult.state.winner).toBeNull();
    expect(getValidMoves(drawResult.state)).toHaveLength(0);

    const postDraw = applyMove(drawResult.state, { boardIndex: 8, cellIndex: 0 });
    expect(postDraw.accepted).toBe(false);
  });

  it("alternates turns cleanly in 2 Fyudees mode without consecutive moves by the same player", () => {
    let state = createInitialMatchState("two-fyudees");
    const sequence = [
      { boardIndex: 4, cellIndex: 4 }, // X
      { boardIndex: 4, cellIndex: 0 }, // O
      { boardIndex: 0, cellIndex: 8 }, // X
      { boardIndex: 8, cellIndex: 1 }, // O
    ];

    const expectedTurns: Array<{ mover: PlayerMark; next: PlayerMark }> = [
      { mover: "X", next: "O" },
      { mover: "O", next: "X" },
      { mover: "X", next: "O" },
      { mover: "O", next: "X" },
    ];

    sequence.forEach((move, idx) => {
      expect(state.currentPlayer).toBe(expectedTurns[idx]!.mover);
      const res = applyMove(state, move);
      expect(res.accepted).toBe(true);
      state = res.state;
      expect(state.lastMove?.player).toBe(expectedTurns[idx]!.mover);
      expect(state.currentPlayer).toBe(expectedTurns[idx]!.next);
    });

    const reset = resetMatch("two-fyudees");
    expect(reset.mode).toBe("two-fyudees");
    expect(reset.moveCount).toBe(0);
    expect(reset.currentPlayer).toBe("X");
  });
});

describe("Ultimate Tic-Tac-Toe AI (1 Fyudee mode)", () => {
  it("plays as O, obeys forced-board rules, always picks legal moves, and never moves after match completion", () => {
    let state = createInitialMatchState("one-fyudee");

    // Human (X) opens in center-top
    const humanRes = applyMove(state, { boardIndex: 4, cellIndex: 1 });
    expect(humanRes.accepted).toBe(true);
    state = humanRes.state;
    expect(state.currentPlayer).toBe("O");
    expect(state.forcedBoardIndex).toBe(1);

    const aiMove = chooseComputerMove(state, "O");
    expect(aiMove).not.toBeNull();
    expect(aiMove!.boardIndex).toBe(1);
    expect(validateMove(state, aiMove!).valid).toBe(true);

    // Returns null when not AI's turn or after match completion
    const afterAi = applyMove(state, aiMove!).state;
    expect(chooseComputerMove(afterAi, "O")).toBeNull();

    const wonBoards = Array.from({ length: 9 }, (_, idx) =>
      idx <= 2 ? makeBoard("XXX......") : createEmptyMicroBoard(),
    );
    const endedState = makeCustomState({ boards: wonBoards, currentPlayer: "O" });
    expect(endedState.status).toBe("won");
    expect(chooseComputerMove(endedState, "O")).toBeNull();
  });

  it("takes immediate overall match wins and immediate micro-board wins/blocks", () => {
    // 1. Immediate macro win for O in board 2 cell 2
    const winMacroBoards = Array.from({ length: 9 }, () => createEmptyMicroBoard());
    winMacroBoards[0] = makeBoard("OOO......");
    winMacroBoards[1] = makeBoard("OOO......");
    winMacroBoards[2] = makeBoard("OO.......");
    const macroWinState = makeCustomState({
      boards: winMacroBoards,
      currentPlayer: "O",
      forcedBoardIndex: 2,
    });
    expect(chooseComputerMove(macroWinState, "O")).toEqual({ boardIndex: 2, cellIndex: 2 });

    // 2. Immediate threat block: X has two in a row on forced board 4 (cells 0 and 1 -> threat at 2)
    // and completing board 4 wins macro for X ([3,4,5])!
    const blockMacroBoards = Array.from({ length: 9 }, () => createEmptyMicroBoard());
    blockMacroBoards[3] = makeBoard("XXX......");
    blockMacroBoards[5] = makeBoard("XXX......");
    blockMacroBoards[4] = makeBoard("XX.......");
    const blockState = makeCustomState({
      boards: blockMacroBoards,
      currentPlayer: "O",
      forcedBoardIndex: 4,
    });
    const blockMove = chooseComputerMove(blockState, "O");
    expect(blockMove).toEqual({ boardIndex: 4, cellIndex: 2 });

    // 3. Avoids sending X to a board where X immediately wins the match
    const trapBoards = Array.from({ length: 9 }, () => createEmptyMicroBoard());
    trapBoards[0] = makeBoard("XXX......");
    trapBoards[3] = makeBoard("XXX......");
    trapBoards[6] = makeBoard("XX......."); // X wins match if sent to board 6!
    const avoidTrapState = makeCustomState({
      boards: trapBoards,
      currentPlayer: "O",
      forcedBoardIndex: 4,
    });
    const safeMove = chooseComputerMove(avoidTrapState, "O");
    expect(safeMove).not.toBeNull();
    expect(safeMove!.boardIndex).toBe(4);
    expect(safeMove!.cellIndex).not.toBe(6);
  });

  it("produces strictly legal moves across an entire AI vs heuristic simulation", () => {
    let state = createInitialMatchState("one-fyudee");
    let guard = 0;

    while (state.status === "playing" && guard < 81) {
      const move =
        state.currentPlayer === "O"
          ? chooseComputerMove(state, "O", { maxDepth: 2, maxNodes: 4000 })
          : (getValidMoves(state)[0] ?? null);

      expect(move).not.toBeNull();
      const applied = applyMove(state, move!);
      expect(applied.accepted).toBe(true);
      state = applied.state;
      guard += 1;
    }

    expect(state.status === "won" || state.status === "draw").toBe(true);
    const totalMarks = state.boards.flat().filter((c: CellValue) => c !== null).length;
    expect(totalMarks).toBe(state.moveCount);
  });
});
