import { z } from "zod";

export const PLAYABLE_FYUGO_IDS = ["1s2d", "ultimate-tic-tac-toe", "pandhidoku"] as const;

export const PlayableFyugoIdSchema = z.enum(PLAYABLE_FYUGO_IDS);
export type PlayableFyugoId = z.infer<typeof PlayableFyugoIdSchema>;

export const FYUDEE_HISTORY_PAGE_SIZE = 7;

export const FYUNI_GAME_VERSIONS: Record<PlayableFyugoId, string> = {
  "1s2d": "1.0.0",
  "ultimate-tic-tac-toe": "1.1.0",
  pandhidoku: "1.1.0",
};

// ---------------------------------------------------------------------------
// 1s2d — Decode the Code
// ---------------------------------------------------------------------------

export const OneS2dDifficultyIdSchema = z.enum(["easy", "medium", "hard", "god"]);
export type OneS2dDifficultyIdDto = z.infer<typeof OneS2dDifficultyIdSchema>;

export const OneS2dRecordedAttemptSchema = z.object({
  attemptNumber: z.number().int().min(1).max(500),
  guess: z.string().min(4).max(7),
  spotOn: z.number().int().min(0).max(7),
  displaced: z.number().int().min(0).max(7),
  result: z.string().min(4).max(12),
});

export type OneS2dRecordedAttempt = z.infer<typeof OneS2dRecordedAttemptSchema>;

export const OneS2dPlaySubmissionSchema = z.object({
  difficultyId: OneS2dDifficultyIdSchema,
  status: z.enum(["won", "revealed"]),
  timeTaken: z.number().int().min(0).max(86400),
  revealedSecret: z.string().min(4).max(7),
  attempts: z.array(OneS2dRecordedAttemptSchema).max(500),
});

export type OneS2dPlaySubmission = z.infer<typeof OneS2dPlaySubmissionSchema>;

export interface OneS2dGameStats {
  highestDifficulty?: OneS2dDifficultyIdDto;
  bestCrackedAttemptNumber?: number;
  averageCrackedAttemptNumber?: number;
  totalCrackedAttempts?: number;
  fastestSolveSeconds?: number;
  winsByDifficulty?: Partial<Record<OneS2dDifficultyIdDto, number>>;
  bestAttemptsByDifficulty?: Partial<Record<OneS2dDifficultyIdDto, number>>;
  revealedPlays?: number;
}

export interface OneS2dHistoryDetails {
  difficultyId: OneS2dDifficultyIdDto;
  difficultyName: string;
  codeLength: number;
  attemptCount: number;
  crackedAttemptNumber?: number;
  revealedSecret: string;
  attempts: OneS2dRecordedAttempt[];
}

// ---------------------------------------------------------------------------
// Ultimate Tic-Tac-Toe
// ---------------------------------------------------------------------------

export const UltimateModeSchema = z.enum(["one-fyudee", "two-fyudees"]);
export const UltimateCellSchema = z.enum(["X", "O"]).nullable();

export const UltimateRecordedMoveSchema = z.object({
  boardIndex: z.number().int().min(0).max(8),
  cellIndex: z.number().int().min(0).max(8),
  player: z.enum(["X", "O"]),
});

export const UltimatePlaySubmissionSchema = z.object({
  mode: UltimateModeSchema,
  status: z.enum(["won", "draw"]),
  winner: z.enum(["X", "O"]).nullable(),
  moveCount: z.number().int().min(1).max(81),
  boards: z.array(z.array(UltimateCellSchema).length(9)).length(9),
  playerNames: z.object({
    X: z.string().trim().min(1).max(40),
    O: z.string().trim().min(1).max(40),
  }),
  lastMove: UltimateRecordedMoveSchema.nullable().optional(),
});

export type UltimatePlaySubmission = z.infer<typeof UltimatePlaySubmissionSchema>;

export interface UltimateTicTacToeGameStats {
  oneFyudeeWins?: number;
  oneFyudeeLosses?: number;
  oneFyudeeDraws?: number;
  twoFyudeeMatches?: number;
  totalMovesPlayed?: number;
  averageMovesPerMatch?: number;
  totalMicroBoardsWon?: number;
}

export interface UltimateTicTacToeHistoryDetails {
  mode: "one-fyudee" | "two-fyudees";
  winner: "X" | "O" | null;
  moveCount: number;
  playerNames: {
    X: string;
    O: string;
  };
  microBoardsWonX: number;
  microBoardsWonO: number;
  microBoardsDrawn: number;
  winningMacroLine: [number, number, number] | null;
  boardCells?: Array<"X" | "O" | null>;
  lastMove?: {
    boardIndex: number;
    cellIndex: number;
    player: "X" | "O";
  } | null;
}

// ---------------------------------------------------------------------------
// Pandhidoku — The Pig Logic Puzzle
// ---------------------------------------------------------------------------

export const PandhidokuCellCoordSchema = z.object({
  row: z.number().int().min(0).max(10),
  col: z.number().int().min(0).max(10),
});

export const PandhidokuPlaySubmissionSchema = z.object({
  mode: z.enum(["ascending", "random"]),
  size: z.number().int().min(5).max(11),
  level: z.number().int().min(1).max(49).optional(),
  tierLabel: z.string().trim().min(1).max(40).optional(),
  tailMode: z.enum(["automatic", "manual", "pro"]),
  status: z.enum(["won", "revealed"]),
  timeTaken: z.number().int().min(0).max(86400),
  puzzleSeed: z.string().trim().min(1).max(128),
  regions: z
    .array(z.array(z.number().int().min(0).max(10)))
    .min(5)
    .max(11),
  placements: z.array(PandhidokuCellCoordSchema).max(11),
});

export type PandhidokuPlaySubmission = z.infer<typeof PandhidokuPlaySubmissionSchema>;

export interface PandhidokuGameStats {
  bestCompletionTimeSeconds?: number;
  highestLevelCompleted?: number;
  levelsCompletedCount?: number;
  randomCompletedCount?: number;
  masteredCount?: number;
  completedByMode?: {
    ascending?: number;
    random?: number;
  };
  bestTimeBySize?: Partial<Record<string, number>>;
  completedBySize?: Partial<Record<string, number>>;
  revealedPlays?: number;
}

export interface PandhidokuHistoryDetails {
  mode: "ascending" | "random";
  size: number;
  level?: number;
  tierLabel?: string;
  tailMode: "automatic" | "manual" | "pro";
  puzzleSeed: string;
  placedCount: number;
  placements: Array<{ row: number; col: number }>;
  regionCells?: number[];
}

// ---------------------------------------------------------------------------
// Lightweight History Summary Details (Stage 1 list projection)
// ---------------------------------------------------------------------------

export interface OneS2dHistorySummaryDetails {
  difficultyId: OneS2dDifficultyIdDto;
  difficultyName: string;
  codeLength: number;
  attemptCount: number;
  crackedAttemptNumber?: number;
}

export interface UltimateTicTacToeHistorySummaryDetails {
  mode: "one-fyudee" | "two-fyudees";
  winner: "X" | "O" | null;
  moveCount: number;
  playerNames: {
    X: string;
    O: string;
  };
  microBoardsWonX: number;
  microBoardsWonO: number;
  microBoardsDrawn: number;
  winningMacroLine: [number, number, number] | null;
}

export interface PandhidokuHistorySummaryDetails {
  mode: "ascending" | "random";
  size: number;
  level?: number;
  tierLabel?: string;
  tailMode: "automatic" | "manual" | "pro";
  placedCount: number;
}

export type FyugoHistorySummaryDetailsPayload =
  | OneS2dHistorySummaryDetails
  | UltimateTicTacToeHistorySummaryDetails
  | PandhidokuHistorySummaryDetails
  | Record<string, unknown>;

// ---------------------------------------------------------------------------
// Unified API DTOs (JSON-serializable)
// ---------------------------------------------------------------------------

export type FyugoGameStatsPayload =
  OneS2dGameStats | UltimateTicTacToeGameStats | PandhidokuGameStats | Record<string, unknown>;

export type FyugoHistoryDetailsPayload =
  | OneS2dHistoryDetails
  | UltimateTicTacToeHistoryDetails
  | PandhidokuHistoryDetails
  | Record<string, unknown>;

export interface FyudeeGoStatsDto<TGameStats = FyugoGameStatsPayload> {
  fyudeeId: string;
  fyugoId: PlayableFyugoId;
  totalPlays: number;
  completedPlays: number;
  wins?: number;
  losses?: number;
  bestScore?: number;
  latestScore?: number;
  totalTimeTaken?: number;
  averageTimeTaken?: number;
  firstPlayedAt?: string;
  lastPlayedAt?: string;
  updatedAt: string;
  gameStats: TGameStats;
}

export interface FyudeeGoHistoryDto<TDetails = FyugoHistoryDetailsPayload> {
  historyId?: string;
  playId: string;
  fyudeeId: string;
  fyugoId: PlayableFyugoId;
  startedAt: string;
  completedAt: string;
  timeTaken?: number;
  result?: string;
  gameVersion?: string;
  createdAt: string;
  details: TDetails;
}

export interface FyudeeGoHistorySummaryDto<TDetails = FyugoHistorySummaryDetailsPayload> {
  historyId: string;
  playId: string;
  fyudeeId: string;
  fyugoId: PlayableFyugoId;
  startedAt: string;
  completedAt: string;
  timeTaken?: number;
  result?: string;
  gameVersion?: string;
  createdAt: string;
  details: TDetails;
}

export interface PlaySessionStartResponse {
  ok: true;
  playId: string;
  playToken: string;
  startedAt: string;
  fyugoId: PlayableFyugoId;
}

export interface PlayCompletionResponse {
  ok: true;
  duplicate: boolean;
  play: FyudeeGoHistoryDto;
  stats: FyudeeGoStatsDto;
}

export interface FyudeeStatsApiResponse {
  ok: true;
  fyugoId: PlayableFyugoId;
  stats: FyudeeGoStatsDto | null;
}

export interface FyudeeHistoryApiResponse {
  ok: true;
  fyugoId: PlayableFyugoId;
  items: FyudeeGoHistorySummaryDto[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface FyudeeHistoryDetailApiResponse {
  ok: true;
  fyugoId: PlayableFyugoId;
  historyId: string;
  item: FyudeeGoHistoryDto;
}

export type FirestoreHealthStatus = "missing_configuration" | "unavailable" | "operational";

export interface FirestoreHealthResponse {
  status: FirestoreHealthStatus;
  configured: boolean;
  available: boolean;
  missingKeys?: string[];
  message: string;
  checkedAt: string;
}

export interface FyudeeStatsApiErrorResponse {
  ok: false;
  error: string;
  code?: string;
  message: string;
}
