export type PlayerMark = "X" | "O";
export type CellValue = PlayerMark | null;

export type UltimateGameMode = "one-fyudee" | "two-fyudees";

export type LineIndices = readonly [number, number, number];

export type MicroBoardCells = readonly CellValue[];

export type MicroBoardOutcome =
  | { status: "active" }
  | { status: "won"; winner: PlayerMark; winningLine: LineIndices }
  | { status: "draw" };

export type MatchStatus = "playing" | "won" | "draw";

export interface UltimateMove {
  boardIndex: number;
  cellIndex: number;
}

export interface RecordedMove extends UltimateMove {
  player: PlayerMark;
}

export interface UltimateMatchState {
  mode: UltimateGameMode;
  boards: readonly MicroBoardCells[];
  microOutcomes: readonly MicroBoardOutcome[];
  currentPlayer: PlayerMark;
  forcedBoardIndex: number | null;
  status: MatchStatus;
  winner: PlayerMark | null;
  winningMacroLine: LineIndices | null;
  moveCount: number;
  lastMove: RecordedMove | null;
}

export type MoveRejectionReason =
  "match-over" | "invalid-coordinates" | "board-completed" | "wrong-board" | "cell-occupied";

export type MoveValidationResult = { valid: true } | { valid: false; reason: MoveRejectionReason };

export type ApplyMoveResult =
  | { accepted: true; state: UltimateMatchState }
  | { accepted: false; reason: MoveRejectionReason; state: UltimateMatchState };
