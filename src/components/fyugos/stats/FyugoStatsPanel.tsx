"use client";

import {
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  History,
  Loader2,
  LogIn,
  RotateCcw,
  Trophy,
} from "lucide-react";
import * as React from "react";
import type {
  AsyncLoadStatus,
  FyugoViewMode,
  HistoryDetailViewState,
} from "@/components/fyugos/stats/useFyugoPlayPersistence";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PlayerAuthMode } from "@/types/auth";
import type {
  FyudeeGoHistoryDto,
  FyudeeGoHistorySummaryDto,
  FyudeeGoStatsDto,
  OneS2dGameStats,
  OneS2dHistorySummaryDetails,
  PandhidokuGameStats,
  PandhidokuHistorySummaryDetails,
  PlayableFyugoId,
  UltimateTicTacToeGameStats,
  UltimateTicTacToeHistorySummaryDetails,
} from "@/types/fyudee-stats";

export interface FyugoStatsPanelProps {
  fyugoId: PlayableFyugoId;
  fyugoTitle: string;
  view: Exclude<FyugoViewMode, "game">;
  authMode: PlayerAuthMode;
  statsStatus: AsyncLoadStatus;
  stats: FyudeeGoStatsDto | null;
  statsError: string | null;
  historyStatus: AsyncLoadStatus;
  historyItems: readonly FyudeeGoHistorySummaryDto[];
  hasMoreHistory: boolean;
  isLoadingMoreHistory: boolean;
  historyError: string | null;
  loadMoreError: string | null;
  historyDetailViewState?: HistoryDetailViewState;
  selectedHistoryDetail?: FyudeeGoHistoryDto | null;
  historyDetailError?: string | null;
  renderHistoryDetail?: (record: FyudeeGoHistoryDto) => React.ReactNode;
  onBackToGame: () => void;
  onRetryStats: () => void;
  onOpenHistory: () => void;
  onCloseHistory: () => void;
  onLoadMoreHistory: () => void;
  onRetryHistory: () => void;
  onSelectHistoryItem?: (historyId: string) => void;
  onBackToHistory?: () => void;
  onRetryHistoryDetail?: () => void;
  onSignIn: () => void;
}

function formatDurationSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatLocalizedDateTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(parsed);
  } catch {
    return parsed.toLocaleString();
  }
}

const ONES2D_DIFFICULTY_LABELS: Record<string, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
  god: "God Mode",
};

const PANDHIDOKU_TAIL_LABELS: Record<string, string> = {
  automatic: "Auto",
  manual: "Manual",
  pro: "Pro",
};

function StatTile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-[var(--radius)] border border-border bg-background px-3 py-2.5">
      <p className="font-mono text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </p>
      <p className="mt-1 font-mono text-lg font-semibold text-foreground tabular-nums">{value}</p>
    </div>
  );
}

function OneS2dSpecificStats({ gameStats }: { gameStats: OneS2dGameStats }) {
  const hasAny =
    Boolean(gameStats.highestDifficulty) ||
    gameStats.bestCrackedAttemptNumber !== undefined ||
    gameStats.averageCrackedAttemptNumber !== undefined ||
    gameStats.fastestSolveSeconds !== undefined ||
    Boolean(gameStats.winsByDifficulty);

  if (!hasAny) {
    return null;
  }

  return (
    <div className="space-y-3 border-t border-border pt-3">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {gameStats.highestDifficulty ? (
          <StatTile
            label="Highest Level"
            value={
              ONES2D_DIFFICULTY_LABELS[gameStats.highestDifficulty] ?? gameStats.highestDifficulty
            }
          />
        ) : null}
        {gameStats.bestCrackedAttemptNumber !== undefined ? (
          <StatTile label="Best Crack" value={`#${gameStats.bestCrackedAttemptNumber}`} />
        ) : null}
        {gameStats.averageCrackedAttemptNumber !== undefined ? (
          <StatTile label="Avg Attempts" value={gameStats.averageCrackedAttemptNumber} />
        ) : null}
        {gameStats.fastestSolveSeconds !== undefined ? (
          <StatTile
            label="Fastest Solve"
            value={formatDurationSeconds(gameStats.fastestSolveSeconds)}
          />
        ) : null}
      </div>

      {gameStats.winsByDifficulty && Object.keys(gameStats.winsByDifficulty).length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-medium text-muted-foreground">Wins by mode:</span>
          {(["easy", "medium", "hard", "god"] as const).map((diff) => {
            const count = gameStats.winsByDifficulty?.[diff];
            if (!count) {
              return null;
            }
            return (
              <Badge key={diff} tone="neutral" className="font-mono">
                {ONES2D_DIFFICULTY_LABELS[diff]}: {count}
              </Badge>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function UltimateSpecificStats({ gameStats }: { gameStats: UltimateTicTacToeGameStats }) {
  const hasAiRecord =
    gameStats.oneFyudeeWins !== undefined ||
    gameStats.oneFyudeeLosses !== undefined ||
    gameStats.oneFyudeeDraws !== undefined;

  return (
    <div className="space-y-3 border-t border-border pt-3">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {hasAiRecord ? (
          <StatTile label="1 Fyudee Draws" value={gameStats.oneFyudeeDraws ?? 0} />
        ) : null}
        {gameStats.twoFyudeeMatches !== undefined ? (
          <StatTile label="2 Fyudees Matches" value={gameStats.twoFyudeeMatches} />
        ) : null}
        {gameStats.averageMovesPerMatch !== undefined ? (
          <StatTile label="Avg Moves" value={gameStats.averageMovesPerMatch} />
        ) : null}
        {gameStats.totalMicroBoardsWon !== undefined ? (
          <StatTile label="Micro Boards Won" value={gameStats.totalMicroBoardsWon} />
        ) : null}
      </div>
    </div>
  );
}

function PandhidokuSpecificStats({ gameStats }: { gameStats: PandhidokuGameStats }) {
  const hasSizeStats = gameStats.bestTimeBySize && Object.keys(gameStats.bestTimeBySize).length > 0;

  return (
    <div className="space-y-3 border-t border-border pt-3">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {gameStats.bestCompletionTimeSeconds !== undefined ? (
          <StatTile
            label="Best Time"
            value={formatDurationSeconds(gameStats.bestCompletionTimeSeconds)}
          />
        ) : null}
        {gameStats.highestLevelCompleted !== undefined ? (
          <StatTile label="Highest Level" value={`${gameStats.highestLevelCompleted} / 49`} />
        ) : null}
        {gameStats.levelsCompletedCount !== undefined ? (
          <StatTile label="Levels Won" value={gameStats.levelsCompletedCount} />
        ) : null}
        {gameStats.randomCompletedCount !== undefined ? (
          <StatTile label="Random Won" value={gameStats.randomCompletedCount} />
        ) : null}
      </div>

      {hasSizeStats ? (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-medium text-muted-foreground">Best by grid size:</span>
          {Object.entries(gameStats.bestTimeBySize ?? {})
            .sort(([a], [b]) => Number(a) - Number(b))
            .map(([size, bestSec]) =>
              bestSec !== undefined ? (
                <Badge key={size} tone="neutral" className="font-mono">
                  {size}×{size}: {formatDurationSeconds(bestSec)}
                </Badge>
              ) : null,
            )}
        </div>
      ) : null}
    </div>
  );
}

function HistoryResultBadge({ result }: { result?: string }) {
  if (!result) {
    return null;
  }
  const normalized = result.toLowerCase();
  if (normalized === "won" || normalized === "win") {
    return <Badge tone="success">Won</Badge>;
  }
  if (normalized === "loss") {
    return <Badge tone="warning">Loss</Badge>;
  }
  if (normalized === "revealed") {
    return <Badge tone="warning">Revealed</Badge>;
  }
  if (normalized === "draw") {
    return <Badge tone="neutral">Draw</Badge>;
  }
  if (normalized === "x-won") {
    return <Badge tone="primary">Fyudee X Won</Badge>;
  }
  if (normalized === "o-won") {
    return <Badge tone="primary">Fyudee O Won</Badge>;
  }
  return <Badge tone="neutral">{result}</Badge>;
}

function HistoryItemSummary({ item }: { item: FyudeeGoHistorySummaryDto }) {
  if (item.fyugoId === "1s2d") {
    const details = (item.details ?? {}) as Partial<OneS2dHistorySummaryDetails>;
    const difficultyLabel =
      details.difficultyName ??
      (details.difficultyId ? ONES2D_DIFFICULTY_LABELS[details.difficultyId] : undefined);

    return (
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        {difficultyLabel ? (
          <Badge tone="neutral" className="font-mono">
            {difficultyLabel}
          </Badge>
        ) : null}
        {details.crackedAttemptNumber !== undefined ? (
          <span>Cracked on attempt #{details.crackedAttemptNumber}</span>
        ) : null}
        {details.attemptCount !== undefined ? (
          <>
            {details.crackedAttemptNumber !== undefined ? <span aria-hidden="true">·</span> : null}
            <span>
              {details.attemptCount} {details.attemptCount === 1 ? "attempt" : "attempts"}
            </span>
          </>
        ) : null}
      </div>
    );
  }

  if (item.fyugoId === "ultimate-tic-tac-toe") {
    const details = (item.details ?? {}) as Partial<UltimateTicTacToeHistorySummaryDetails>;
    return (
      <div className="space-y-1 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-2">
          {details.mode ? (
            <Badge tone="neutral" className="font-mono">
              {details.mode === "one-fyudee" ? "1 Fyudee" : "2 Fyudees"}
            </Badge>
          ) : null}
          {details.playerNames ? (
            <span className="text-foreground">
              {details.playerNames.X} (X) vs {details.playerNames.O} (O)
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
          {details.moveCount !== undefined ? <span>{details.moveCount} moves</span> : null}
          {details.microBoardsWonX !== undefined &&
          details.microBoardsWonO !== undefined &&
          details.microBoardsDrawn !== undefined ? (
            <>
              {details.moveCount !== undefined ? <span aria-hidden="true">·</span> : null}
              <span>
                Micro: X {details.microBoardsWonX} · O {details.microBoardsWonO} · Draw{" "}
                {details.microBoardsDrawn}
              </span>
            </>
          ) : null}
        </div>
      </div>
    );
  }

  const details = (item.details ?? {}) as Partial<PandhidokuHistorySummaryDetails>;
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      {details.mode ? (
        <Badge tone="neutral" className="font-mono">
          {details.mode === "ascending" ? `Level ${details.level ?? "?"} / 49` : "Random"}
        </Badge>
      ) : null}
      {details.size !== undefined ? (
        <Badge tone="neutral" className="font-mono">
          {details.size}×{details.size}
        </Badge>
      ) : null}
      {details.tierLabel ? (
        <Badge tone="neutral" className="font-mono">
          {details.tierLabel}
        </Badge>
      ) : null}
      {details.tailMode ? (
        <span className="font-mono text-[11px]">
          Tail: {PANDHIDOKU_TAIL_LABELS[details.tailMode] ?? details.tailMode}
        </span>
      ) : null}
      {details.placedCount !== undefined ? (
        <>
          {details.tailMode ? <span aria-hidden="true">·</span> : null}
          <span className="font-mono text-[11px]">{details.placedCount} pigs placed</span>
        </>
      ) : null}
    </div>
  );
}

/**
 * Shared personal Statistics & progressive History view displayed inside a Fyugo console
 * when the player clicks the header Stats button.
 */
export function FyugoStatsPanel({
  fyugoId,
  fyugoTitle,
  view,
  authMode,
  statsStatus,
  stats,
  statsError,
  historyStatus,
  historyItems,
  hasMoreHistory,
  isLoadingMoreHistory,
  historyError,
  loadMoreError,
  historyDetailViewState = "list",
  selectedHistoryDetail = null,
  historyDetailError = null,
  renderHistoryDetail,
  onBackToGame,
  onRetryStats,
  onOpenHistory,
  onCloseHistory,
  onLoadMoreHistory,
  onRetryHistory,
  onSelectHistoryItem,
  onBackToHistory,
  onRetryHistoryDetail,
  onSignIn,
}: FyugoStatsPanelProps) {
  const isDetailStage =
    authMode === "authenticated" && view === "history" && historyDetailViewState !== "list";

  if (isDetailStage) {
    return (
      <section
        aria-label={`${fyugoTitle} historical game`}
        data-testid="fyugo-history-detail-view"
        className="mx-auto w-full max-w-[34rem] space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius)] border border-brand-border bg-card px-3.5 py-2.5">
          <Button type="button" variant="outline" size="sm" onClick={onBackToHistory}>
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to History</span>
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral" className="font-mono">
              Historical Replay
            </Badge>
            {selectedHistoryDetail?.completedAt ? (
              <time
                dateTime={selectedHistoryDetail.completedAt}
                className="font-mono text-[11px] text-muted-foreground"
              >
                {formatLocalizedDateTime(selectedHistoryDetail.completedAt)}
              </time>
            ) : null}
          </div>
        </div>

        {historyDetailViewState === "loading-detail" ? (
          <div
            role="status"
            data-testid="fyugo-history-detail-loading"
            className="flex items-center justify-center gap-2 rounded-[var(--radius)] border border-border bg-card py-12 text-xs text-muted-foreground"
          >
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Loading historical {fyugoTitle} record...</span>
          </div>
        ) : null}

        {historyDetailViewState === "error" ? (
          <div
            role="alert"
            data-testid="fyugo-history-detail-error"
            className="space-y-3 rounded-[var(--radius)] border border-destructive/40 bg-destructive/10 p-5 text-center"
          >
            <div className="flex items-center justify-center gap-2 text-xs font-medium text-foreground">
              <AlertCircle className="h-4 w-4 text-destructive" aria-hidden="true" />
              <span>{historyDetailError ?? "Unable to load historical game details."}</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={onRetryHistoryDetail}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry</span>
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={onBackToHistory}>
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to History</span>
              </Button>
            </div>
          </div>
        ) : null}

        {historyDetailViewState === "detail" && selectedHistoryDetail ? (
          <div data-testid="fyugo-history-detail-content">
            {renderHistoryDetail ? renderHistoryDetail(selectedHistoryDetail) : null}
          </div>
        ) : null}
      </section>
    );
  }

  return (
    <section
      aria-label={`${fyugoTitle} statistics`}
      data-testid="fyugo-stats-panel"
      className="mx-auto w-full max-w-[34rem] space-y-5 rounded-[var(--radius)] border border-brand-border bg-card p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-primary" aria-hidden="true" />
          <h2 className="text-base font-semibold text-foreground">{fyugoTitle} — Personal Stats</h2>
        </div>

        <Button type="button" variant="outline" size="sm" onClick={onBackToGame}>
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Game</span>
        </Button>
      </div>

      {authMode === "loading" ? (
        <div
          role="status"
          className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground"
        >
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Checking Fyudee session...</span>
        </div>
      ) : null}

      {authMode === "guest" ? (
        <div
          data-testid="stats-signin-required"
          className="space-y-4 rounded-[var(--radius)] border border-border bg-muted/35 p-5 text-center"
        >
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-foreground">Sign in required for Stats</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Sign in with Yet Vast Auth as a Fyudee to save and inspect your personal {fyugoTitle}{" "}
              statistics and gameplay history. You can return to the game and keep playing anytime
              without signing in.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button type="button" variant="primary" size="sm" onClick={onSignIn}>
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign in</span>
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={onBackToGame}>
              <span>Back to Game</span>
            </Button>
          </div>
        </div>
      ) : null}

      {authMode === "authenticated" ? (
        <>
          {/* Statistics Section (always visible in both stats and history states) */}
          <div data-testid="fyugo-stats-summary" className="space-y-4">
            {statsStatus === "loading" ? (
              <div
                role="status"
                className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground"
              >
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Loading your statistics...</span>
              </div>
            ) : null}

            {statsStatus === "error" ? (
              <div
                role="alert"
                className="space-y-3 rounded-[var(--radius)] border border-destructive/40 bg-destructive/10 p-4 text-center"
              >
                <div className="flex items-center justify-center gap-2 text-xs font-medium text-foreground">
                  <AlertCircle className="h-4 w-4 text-destructive" aria-hidden="true" />
                  <span>{statsError ?? "Unable to load statistics."}</span>
                </div>
                <Button type="button" variant="secondary" size="sm" onClick={onRetryStats}>
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retry</span>
                </Button>
              </div>
            ) : null}

            {statsStatus === "ready" && !stats ? (
              <div
                data-testid="fyugo-stats-empty"
                className="space-y-2 rounded-[var(--radius)] border border-dashed border-border bg-muted/25 p-6 text-center"
              >
                <p className="text-sm font-medium text-foreground">No plays recorded yet</p>
                <p className="text-xs text-muted-foreground">
                  Complete a round of {fyugoTitle} while signed in to start tracking your personal
                  statistics and history.
                </p>
              </div>
            ) : null}

            {statsStatus === "ready" && stats ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  <StatTile label="Total Plays" value={stats.totalPlays} />
                  <StatTile label="Completed" value={stats.completedPlays} />
                  {stats.wins !== undefined ? <StatTile label="Wins" value={stats.wins} /> : null}
                  {stats.losses !== undefined ? (
                    <StatTile label="Losses" value={stats.losses} />
                  ) : null}
                  {stats.bestScore !== undefined ? (
                    <StatTile label="Best Score" value={stats.bestScore} />
                  ) : null}
                  {stats.latestScore !== undefined ? (
                    <StatTile label="Latest Score" value={stats.latestScore} />
                  ) : null}
                  {stats.averageTimeTaken !== undefined ? (
                    <StatTile
                      label="Avg Time"
                      value={formatDurationSeconds(stats.averageTimeTaken)}
                    />
                  ) : null}
                </div>

                {fyugoId === "1s2d" ? (
                  <OneS2dSpecificStats gameStats={stats.gameStats as OneS2dGameStats} />
                ) : null}
                {fyugoId === "ultimate-tic-tac-toe" ? (
                  <UltimateSpecificStats
                    gameStats={stats.gameStats as UltimateTicTacToeGameStats}
                  />
                ) : null}
                {fyugoId === "pandhidoku" ? (
                  <PandhidokuSpecificStats gameStats={stats.gameStats as PandhidokuGameStats} />
                ) : null}

                {stats.lastPlayedAt ? (
                  <p className="text-right font-mono text-[11px] text-muted-foreground">
                    Last played: {formatLocalizedDateTime(stats.lastPlayedAt)}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* History Section below Stats */}
          <div className="space-y-3 border-t border-border pt-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-primary" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-foreground">FyudeeGo History</h3>
              </div>

              {view === "history" ? (
                <Button type="button" variant="ghost" size="sm" onClick={onCloseHistory}>
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hide History</span>
                </Button>
              ) : (
                <Button type="button" variant="secondary" size="sm" onClick={onOpenHistory}>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>View History</span>
                </Button>
              )}
            </div>

            {view === "history" ? (
              <div data-testid="fyugo-history-section" className="space-y-3">
                {historyStatus === "loading" ? (
                  <div
                    role="status"
                    className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground"
                  >
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Loading FyudeeGo History...</span>
                  </div>
                ) : null}

                {historyStatus === "error" ? (
                  <div
                    role="alert"
                    className="space-y-2.5 rounded-[var(--radius)] border border-destructive/40 bg-destructive/10 p-4 text-center"
                  >
                    <p className="text-xs font-medium text-foreground">
                      {historyError ?? "Unable to load play history."}
                    </p>
                    <Button type="button" variant="secondary" size="sm" onClick={onRetryHistory}>
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Retry</span>
                    </Button>
                  </div>
                ) : null}

                {historyStatus === "ready" && historyItems.length === 0 ? (
                  <div
                    data-testid="fyugo-history-empty"
                    className="rounded-[var(--radius)] border border-dashed border-border bg-muted/25 p-5 text-center text-xs text-muted-foreground"
                  >
                    No completed plays recorded in your history yet.
                  </div>
                ) : null}

                {historyItems.length > 0 ? (
                  <ol aria-label={`${fyugoTitle} FyudeeGo History`} className="space-y-2">
                    {historyItems.map((item) => {
                      const targetHistoryId = item.historyId || item.playId;
                      return (
                        <li key={targetHistoryId}>
                          <button
                            type="button"
                            onClick={() => onSelectHistoryItem?.(targetHistoryId)}
                            aria-label={`Inspect ${fyugoTitle} game from ${formatLocalizedDateTime(item.completedAt)}`}
                            className="group w-full cursor-pointer space-y-2 rounded-[var(--radius)] border border-border bg-background p-3 text-left transition-colors duration-150 hover:border-brand-border hover:bg-muted/45 active:bg-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <HistoryResultBadge result={item.result} />
                                {item.timeTaken !== undefined ? (
                                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                                    {formatDurationSeconds(item.timeTaken)}
                                  </span>
                                ) : null}
                              </div>
                              <div className="flex items-center gap-1.5">
                                <time
                                  dateTime={item.completedAt}
                                  className="font-mono text-[11px] text-muted-foreground"
                                >
                                  {formatLocalizedDateTime(item.completedAt)}
                                </time>
                                <ChevronRight
                                  className="h-3.5 w-3.5 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground"
                                  aria-hidden="true"
                                />
                              </div>
                            </div>

                            <HistoryItemSummary item={item} />
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                ) : null}

                {loadMoreError ? (
                  <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius)] border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-foreground"
                  >
                    <span>{loadMoreError}</span>
                    <Button type="button" variant="secondary" size="sm" onClick={onLoadMoreHistory}>
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Retry</span>
                    </Button>
                  </div>
                ) : null}

                {hasMoreHistory ? (
                  <div className="flex justify-center pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isLoadingMoreHistory}
                      onClick={onLoadMoreHistory}
                    >
                      {isLoadingMoreHistory ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : null}
                      <span>{isLoadingMoreHistory ? "Loading more..." : "Load More"}</span>
                    </Button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </>
      ) : null}
    </section>
  );
}
