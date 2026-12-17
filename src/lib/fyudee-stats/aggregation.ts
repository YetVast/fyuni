import type { ValidatedCompletedPlay } from "@/lib/fyudee-stats/validation";
import type {
  OneS2dDifficultyIdDto,
  OneS2dGameStats,
  PandhidokuGameStats,
  PlayableFyugoId,
  UltimateTicTacToeGameStats,
} from "@/types/fyudee-stats";

export interface StoredStatsDocument<TTimestamp = unknown> {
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
  firstPlayedAt?: TTimestamp;
  lastPlayedAt?: TTimestamp;
  updatedAt: TTimestamp;
  gameStats: Record<string, unknown>;
}

const ONES2D_DIFFICULTY_ORDER: Record<OneS2dDifficultyIdDto, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
  god: 4,
};

function maxOneS2dDifficulty(
  current: OneS2dDifficultyIdDto | undefined,
  candidate: OneS2dDifficultyIdDto,
): OneS2dDifficultyIdDto {
  if (!current) {
    return candidate;
  }
  return ONES2D_DIFFICULTY_ORDER[candidate] > ONES2D_DIFFICULTY_ORDER[current]
    ? candidate
    : current;
}

function updateOneS2dGameStats(
  existing: OneS2dGameStats,
  play: Extract<ValidatedCompletedPlay, { fyugoId: "1s2d" }>,
  nextWins: number,
): OneS2dGameStats {
  const next: OneS2dGameStats = {
    ...(existing.highestDifficulty ? { highestDifficulty: existing.highestDifficulty } : {}),
    ...(existing.bestCrackedAttemptNumber !== undefined
      ? { bestCrackedAttemptNumber: existing.bestCrackedAttemptNumber }
      : {}),
    ...(existing.averageCrackedAttemptNumber !== undefined
      ? { averageCrackedAttemptNumber: existing.averageCrackedAttemptNumber }
      : {}),
    ...(existing.totalCrackedAttempts !== undefined
      ? { totalCrackedAttempts: existing.totalCrackedAttempts }
      : {}),
    ...(existing.fastestSolveSeconds !== undefined
      ? { fastestSolveSeconds: existing.fastestSolveSeconds }
      : {}),
    ...(existing.winsByDifficulty ? { winsByDifficulty: { ...existing.winsByDifficulty } } : {}),
    ...(existing.bestAttemptsByDifficulty
      ? { bestAttemptsByDifficulty: { ...existing.bestAttemptsByDifficulty } }
      : {}),
    ...(existing.revealedPlays !== undefined ? { revealedPlays: existing.revealedPlays } : {}),
  };

  if (play.result === "revealed") {
    next.revealedPlays = (existing.revealedPlays ?? 0) + 1;
    return next;
  }

  const diff = play.details.difficultyId;
  const crackedAttempt = play.details.crackedAttemptNumber ?? play.details.attemptCount;

  next.highestDifficulty = maxOneS2dDifficulty(existing.highestDifficulty, diff);
  next.bestCrackedAttemptNumber =
    existing.bestCrackedAttemptNumber !== undefined
      ? Math.min(existing.bestCrackedAttemptNumber, crackedAttempt)
      : crackedAttempt;

  const totalCrackedAttempts = (existing.totalCrackedAttempts ?? 0) + crackedAttempt;
  next.totalCrackedAttempts = totalCrackedAttempts;
  next.averageCrackedAttemptNumber =
    nextWins > 0 ? Math.round((totalCrackedAttempts / nextWins) * 10) / 10 : crackedAttempt;

  next.fastestSolveSeconds =
    existing.fastestSolveSeconds !== undefined
      ? Math.min(existing.fastestSolveSeconds, play.timeTaken)
      : play.timeTaken;

  const winsByDifficulty = { ...(existing.winsByDifficulty ?? {}) };
  winsByDifficulty[diff] = (winsByDifficulty[diff] ?? 0) + 1;
  next.winsByDifficulty = winsByDifficulty;

  const bestAttemptsByDifficulty = { ...(existing.bestAttemptsByDifficulty ?? {}) };
  const prevDiffBest = bestAttemptsByDifficulty[diff];
  bestAttemptsByDifficulty[diff] =
    prevDiffBest !== undefined ? Math.min(prevDiffBest, crackedAttempt) : crackedAttempt;
  next.bestAttemptsByDifficulty = bestAttemptsByDifficulty;

  return next;
}

function updateUltimateGameStats(
  existing: UltimateTicTacToeGameStats,
  play: Extract<ValidatedCompletedPlay, { fyugoId: "ultimate-tic-tac-toe" }>,
  nextTotalPlays: number,
): UltimateTicTacToeGameStats {
  const nextMovesTotal = (existing.totalMovesPlayed ?? 0) + play.details.moveCount;
  const nextMicroWon =
    (existing.totalMicroBoardsWon ?? 0) +
    play.details.microBoardsWonX +
    play.details.microBoardsWonO;

  const next: UltimateTicTacToeGameStats = {
    ...(existing.oneFyudeeWins !== undefined ? { oneFyudeeWins: existing.oneFyudeeWins } : {}),
    ...(existing.oneFyudeeLosses !== undefined
      ? { oneFyudeeLosses: existing.oneFyudeeLosses }
      : {}),
    ...(existing.oneFyudeeDraws !== undefined ? { oneFyudeeDraws: existing.oneFyudeeDraws } : {}),
    ...(existing.twoFyudeeMatches !== undefined
      ? { twoFyudeeMatches: existing.twoFyudeeMatches }
      : {}),
    totalMovesPlayed: nextMovesTotal,
    averageMovesPerMatch: Math.round((nextMovesTotal / nextTotalPlays) * 10) / 10,
    totalMicroBoardsWon: nextMicroWon,
  };

  if (play.details.mode === "one-fyudee") {
    if (play.result === "win") {
      next.oneFyudeeWins = (existing.oneFyudeeWins ?? 0) + 1;
    } else if (play.result === "loss") {
      next.oneFyudeeLosses = (existing.oneFyudeeLosses ?? 0) + 1;
    } else {
      next.oneFyudeeDraws = (existing.oneFyudeeDraws ?? 0) + 1;
    }
  } else {
    next.twoFyudeeMatches = (existing.twoFyudeeMatches ?? 0) + 1;
  }

  return next;
}

function updatePandhidokuGameStats(
  existing: PandhidokuGameStats,
  play: Extract<ValidatedCompletedPlay, { fyugoId: "pandhidoku" }>,
): PandhidokuGameStats {
  const next: PandhidokuGameStats = {
    ...(existing.bestCompletionTimeSeconds !== undefined
      ? { bestCompletionTimeSeconds: existing.bestCompletionTimeSeconds }
      : {}),
    ...(existing.highestLevelCompleted !== undefined
      ? { highestLevelCompleted: existing.highestLevelCompleted }
      : {}),
    ...(existing.levelsCompletedCount !== undefined
      ? { levelsCompletedCount: existing.levelsCompletedCount }
      : {}),
    ...(existing.randomCompletedCount !== undefined
      ? { randomCompletedCount: existing.randomCompletedCount }
      : {}),
    ...(existing.masteredCount !== undefined ? { masteredCount: existing.masteredCount } : {}),
    ...(existing.completedByMode ? { completedByMode: { ...existing.completedByMode } } : {}),
    ...(existing.bestTimeBySize ? { bestTimeBySize: { ...existing.bestTimeBySize } } : {}),
    ...(existing.completedBySize ? { completedBySize: { ...existing.completedBySize } } : {}),
    ...(existing.revealedPlays !== undefined ? { revealedPlays: existing.revealedPlays } : {}),
  };

  if (play.result === "revealed") {
    next.revealedPlays = (existing.revealedPlays ?? 0) + 1;
    return next;
  }

  next.bestCompletionTimeSeconds =
    existing.bestCompletionTimeSeconds !== undefined
      ? Math.min(existing.bestCompletionTimeSeconds, play.timeTaken)
      : play.timeTaken;

  const completedByMode = { ...(existing.completedByMode ?? {}) };
  if (play.details.mode === "ascending") {
    completedByMode.ascending = (completedByMode.ascending ?? 0) + 1;
    next.levelsCompletedCount = (existing.levelsCompletedCount ?? 0) + 1;
    if (play.details.level !== undefined) {
      next.highestLevelCompleted = Math.max(
        existing.highestLevelCompleted ?? 0,
        play.details.level,
      );
      if (play.details.level === 49) {
        next.masteredCount = (existing.masteredCount ?? 0) + 1;
      }
    }
  } else {
    completedByMode.random = (completedByMode.random ?? 0) + 1;
    next.randomCompletedCount = (existing.randomCompletedCount ?? 0) + 1;
  }
  next.completedByMode = completedByMode;

  const sizeKey = String(play.details.size);
  const completedBySize = { ...(existing.completedBySize ?? {}) };
  completedBySize[sizeKey] = (completedBySize[sizeKey] ?? 0) + 1;
  next.completedBySize = completedBySize;

  const bestTimeBySize = { ...(existing.bestTimeBySize ?? {}) };
  const prevBest = bestTimeBySize[sizeKey];
  bestTimeBySize[sizeKey] =
    prevBest !== undefined ? Math.min(prevBest, play.timeTaken) : play.timeTaken;
  next.bestTimeBySize = bestTimeBySize;

  return next;
}

/**
 * Computes the next incremental FyudeeGoStats document from the previous aggregate
 * and one newly recorded play, without scanning history.
 */
export function computeNextFyudeeStats<TTimestamp>(params: {
  existing: StoredStatsDocument<TTimestamp> | null;
  fyudeeId: string;
  fyugoId: PlayableFyugoId;
  play: ValidatedCompletedPlay;
  completedAt: TTimestamp;
  updatedAt: TTimestamp;
}): StoredStatsDocument<TTimestamp> {
  const { existing, fyudeeId, fyugoId, play, completedAt, updatedAt } = params;

  const totalPlays = (existing?.totalPlays ?? 0) + 1;

  let completedDelta = 0;
  let winDelta = 0;
  let lossDelta = 0;

  if (play.fyugoId === "1s2d" || play.fyugoId === "pandhidoku") {
    if (play.result === "won") {
      completedDelta = 1;
      winDelta = 1;
    } else {
      lossDelta = 1;
    }
  } else if (play.fyugoId === "ultimate-tic-tac-toe") {
    completedDelta = 1;
    if (play.details.mode === "one-fyudee") {
      if (play.result === "win") {
        winDelta = 1;
      } else if (play.result === "loss") {
        lossDelta = 1;
      }
    }
  }

  const completedPlays = (existing?.completedPlays ?? 0) + completedDelta;
  const hasWins = existing?.wins !== undefined || winDelta > 0;
  const hasLosses = existing?.losses !== undefined || lossDelta > 0;
  const wins = hasWins ? (existing?.wins ?? 0) + winDelta : undefined;
  const losses = hasLosses ? (existing?.losses ?? 0) + lossDelta : undefined;

  const totalTimeTaken = (existing?.totalTimeTaken ?? 0) + play.timeTaken;
  const averageTimeTaken = Math.round((totalTimeTaken / totalPlays) * 10) / 10;

  let nextGameStats: Record<string, unknown>;
  if (play.fyugoId === "1s2d") {
    nextGameStats = updateOneS2dGameStats(
      (existing?.gameStats ?? {}) as OneS2dGameStats,
      play,
      wins ?? 0,
    ) as Record<string, unknown>;
  } else if (play.fyugoId === "ultimate-tic-tac-toe") {
    nextGameStats = updateUltimateGameStats(
      (existing?.gameStats ?? {}) as UltimateTicTacToeGameStats,
      play,
      totalPlays,
    ) as Record<string, unknown>;
  } else {
    nextGameStats = updatePandhidokuGameStats(
      (existing?.gameStats ?? {}) as PandhidokuGameStats,
      play,
    ) as Record<string, unknown>;
  }

  return {
    fyudeeId,
    fyugoId,
    totalPlays,
    completedPlays,
    ...(wins !== undefined ? { wins } : {}),
    ...(losses !== undefined ? { losses } : {}),
    totalTimeTaken,
    averageTimeTaken,
    firstPlayedAt: existing?.firstPlayedAt ?? completedAt,
    lastPlayedAt: completedAt,
    updatedAt,
    gameStats: nextGameStats,
  };
}
