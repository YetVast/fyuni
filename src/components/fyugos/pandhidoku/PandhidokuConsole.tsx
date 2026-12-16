"use client";

import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Eraser,
  Lock,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
} from "lucide-react";
import * as React from "react";
import { FyugoTitleRow } from "@/components/fyugos/FyugoTitleRow";
import { PandhidokuBoard } from "@/components/fyugos/pandhidoku/PandhidokuBoard";
import { PigMascot } from "@/components/fyugos/pandhidoku/PigMascot";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ASCENDING_LEVELS,
  PANDHIDOKU_ASCENDING_SIZES,
  PANDHIDOKU_RANDOM_SIZES,
  PANDHIDOKU_ROUNDS_PER_SIZE,
  PANDHIDOKU_TOTAL_LEVELS,
  formatElapsedTime,
  getAscendingLevelSpec,
} from "@/lib/fyugos/pandhidoku/config";
import {
  createInitialSessionState,
  pandhidokuReducer,
  type PuzzleGenerators,
} from "@/lib/fyugos/pandhidoku/gameplay";
import type {
  CellCoord,
  PandhidokuRandomSize,
  PandhidokuSessionState,
} from "@/lib/fyugos/pandhidoku/types";
import { cn } from "@/lib/utils";

function PandhidokuInstructions() {
  return (
    <div className="space-y-2.5 text-xs leading-relaxed text-muted-foreground">
      <div className="flex items-center gap-2.5 rounded-[var(--radius)] border border-pink-400/40 bg-pink-500/10 px-2.5 py-2">
        <PigMascot className="h-8 w-8 shrink-0" />
        <p className="text-[11px] font-medium text-foreground">
          Place exactly one pink pig in every row, column, and coloured region.
        </p>
      </div>
      <ul className="space-y-1.5 text-foreground">
        <li>
          <span className="font-semibold">Row rule:</span> Each row holds exactly one pig.
        </li>
        <li>
          <span className="font-semibold">Column rule:</span> Each column holds exactly one pig.
        </li>
        <li>
          <span className="font-semibold">Region rule:</span> Each irregular coloured region holds
          exactly one pig.
        </li>
        <li>
          <span className="font-semibold">No touching:</span> No two pigs may touch horizontally,
          vertically, or diagonally.
        </li>
      </ul>
      <p className="rounded-[var(--radius)] border border-border bg-muted/40 px-2.5 py-1.5 text-[11px] text-foreground">
        Select an empty cell to place a pig, or select a placed pig again to remove it.
      </p>
    </div>
  );
}

export interface PandhidokuConsoleProps {
  generators?: PuzzleGenerators;
  initialState?: PandhidokuSessionState;
}

export function PandhidokuConsole({ generators, initialState }: PandhidokuConsoleProps) {
  const [sessionState, dispatch] = React.useReducer(
    (state: PandhidokuSessionState, action: Parameters<typeof pandhidokuReducer>[1]) =>
      pandhidokuReducer(state, action, generators),
    initialState ?? createInitialSessionState(),
  );
  const [selection, setSelection] = React.useState<{
    puzzleId: string;
    coord: CellCoord;
  } | null>(null);
  const [timerState, setTimerState] = React.useState<{
    puzzleId: string | null;
    seconds: number;
  }>({ puzzleId: null, seconds: 0 });

  const activePuzzle = sessionState.activePuzzle;
  const activePuzzleId = activePuzzle?.puzzle.id ?? null;
  const selectedCell =
    activePuzzleId && selection?.puzzleId === activePuzzleId ? selection.coord : null;
  const elapsedSeconds =
    activePuzzleId && activePuzzle?.hasStartedTimer && timerState.puzzleId === activePuzzleId
      ? timerState.seconds
      : 0;

  const timerRunning = Boolean(
    activePuzzle && activePuzzle.status === "playing" && activePuzzle.hasStartedTimer,
  );

  React.useEffect(() => {
    if (!timerRunning || !activePuzzleId) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setTimerState((prev) => ({
        puzzleId: activePuzzleId,
        seconds: (prev.puzzleId === activePuzzleId ? prev.seconds : 0) + 1,
      }));
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [timerRunning, activePuzzleId]);

  const titleRow = (
    <FyugoTitleRow
      title="Pandhidoku"
      subtitle="The Pig Logic Puzzle"
      instructions={<PandhidokuInstructions />}
    />
  );

  const formattedTime = formatElapsedTime(elapsedSeconds);

  if (sessionState.screen === "mode-selection" || !activePuzzle) {
    const previewMode = sessionState.selectedModePreview;
    const ascendingPreviewLevel =
      sessionState.ascendingCompletedLevels.includes(sessionState.ascendingCurrentLevel) &&
      !sessionState.ascendingMastered
        ? sessionState.ascendingHighestUnlockedLevel
        : sessionState.ascendingCurrentLevel;
    const ascendingPreviewSpec = getAscendingLevelSpec(ascendingPreviewLevel);

    return (
      <div className="pandhidoku-accent mx-auto max-w-2xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        {titleRow}

        <div className="mx-auto max-w-xl space-y-6 rounded-[var(--radius)] border border-brand-border bg-card p-5 sm:p-7">
          {/* Introduction with consistent pig mascot */}
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-pink-400/50 bg-pink-500/12 shadow-xs">
              <PigMascot mood="default" className="h-12 w-12" label="Pandhidoku pink pig mascot" />
            </div>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              Place your little pig in every row, column, and coloured region. Keep the pigs apart
              and solve the puzzle!
            </p>
          </div>

          {/* Two clearly differentiated gameplay mode choices */}
          <div className="space-y-2.5">
            <p className="text-center font-mono text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Choose Gameplay Mode
            </p>

            <div
              role="radiogroup"
              aria-label="Pandhidoku gameplay mode"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              <button
                type="button"
                role="radio"
                aria-checked={previewMode === "ascending"}
                onClick={() => dispatch({ type: "preview-mode", mode: "ascending" })}
                className={cn(
                  "flex flex-col items-start gap-2 rounded-[var(--radius)] border p-4 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  previewMode === "ascending"
                    ? "border-2 border-pink-400 bg-pink-500/10 text-foreground"
                    : "border-border bg-background text-foreground hover:border-brand-border hover:bg-muted/50",
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-mono text-sm font-semibold">
                    <Trophy
                      className="h-4 w-4 text-pink-500 dark:text-pink-300"
                      aria-hidden="true"
                    />
                    <span>Ascending Levels</span>
                  </span>
                  <span
                    className={cn(
                      "h-3 w-3 rounded-full border",
                      previewMode === "ascending"
                        ? "border-pink-400 bg-pink-400"
                        : "border-muted-foreground/50 bg-transparent",
                    )}
                    aria-hidden="true"
                  />
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Start small and work your way up. Complete seven rounds at each grid size, from
                  5×5 to 11×11.
                </p>
                <span className="font-mono text-[11px] text-pink-600 dark:text-pink-300">
                  49 Levels · 5×5 → 11×11
                </span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={previewMode === "random"}
                onClick={() => dispatch({ type: "preview-mode", mode: "random" })}
                className={cn(
                  "flex flex-col items-start gap-2 rounded-[var(--radius)] border p-4 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  previewMode === "random"
                    ? "border-2 border-pink-400 bg-pink-500/10 text-foreground"
                    : "border-border bg-background text-foreground hover:border-brand-border hover:bg-muted/50",
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-mono text-sm font-semibold">
                    <Shuffle
                      className="h-4 w-4 text-pink-500 dark:text-pink-300"
                      aria-hidden="true"
                    />
                    <span>Random Grid</span>
                  </span>
                  <span
                    className={cn(
                      "h-3 w-3 rounded-full border",
                      previewMode === "random"
                        ? "border-pink-400 bg-pink-400"
                        : "border-muted-foreground/50 bg-transparent",
                    )}
                    aria-hidden="true"
                  />
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Choose your favourite grid size and solve a fresh randomly generated puzzle
                  whenever you play.
                </p>
                <span className="font-mono text-[11px] text-pink-600 dark:text-pink-300">
                  7×7 to 11×11 · Instant Fresh Puzzle
                </span>
              </button>
            </div>
          </div>

          {/* Empty/prompt state before mode choice */}
          {previewMode === null ? (
            <div className="flex flex-col items-center gap-2 rounded-[var(--radius)] border border-dashed border-border bg-muted/25 px-4 py-4 text-center">
              <PigMascot mood="peek" className="h-9 w-9 opacity-85" />
              <p className="text-xs text-muted-foreground">
                Select <span className="font-semibold text-foreground">Ascending Levels</span> or{" "}
                <span className="font-semibold text-foreground">Random Grid</span> above to begin.
              </p>
            </div>
          ) : null}

          {/* Option A — Ascending Levels intro + Start */}
          {previewMode === "ascending" ? (
            <div
              aria-label="Ascending Levels details"
              className="space-y-4 rounded-[var(--radius)] border border-pink-400/45 bg-muted/35 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-foreground">
                    49-Level Spatial Progression
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Solve each puzzle to unlock the next round. Progress resets on page refresh.
                  </p>
                </div>
                <Badge tone="neutral" className="border-pink-400/50 font-mono">
                  Level {ascendingPreviewSpec.level} / {PANDHIDOKU_TOTAL_LEVELS} · Round{" "}
                  {ascendingPreviewSpec.round} / {PANDHIDOKU_ROUNDS_PER_SIZE}
                </Badge>
              </div>

              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
                {PANDHIDOKU_ASCENDING_SIZES.map((size) => {
                  const rangeStart = (size - 5) * PANDHIDOKU_ROUNDS_PER_SIZE + 1;
                  const rangeEnd = rangeStart + PANDHIDOKU_ROUNDS_PER_SIZE - 1;
                  const unlocked = sessionState.ascendingHighestUnlockedLevel >= rangeStart;
                  const currentTier = ascendingPreviewSpec.gridSize === size;

                  return (
                    <div
                      key={`tier-${size}`}
                      className={cn(
                        "flex flex-col items-center rounded-[var(--radius)] border px-1.5 py-2 text-center font-mono text-[11px]",
                        currentTier
                          ? "border-pink-400 bg-pink-500/15 text-foreground"
                          : unlocked
                            ? "border-border bg-card text-foreground"
                            : "border-border/60 bg-background/50 text-muted-foreground",
                      )}
                    >
                      <span className="font-semibold">
                        {size}×{size}
                      </span>
                      <span className="mt-0.5 inline-flex items-center gap-0.5 text-[10px]">
                        {!unlocked ? <Lock className="h-2.5 w-2.5" aria-hidden="true" /> : null}
                        <span>
                          L{rangeStart}–{rangeEnd}
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-center pt-1">
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  onClick={() => dispatch({ type: "start-ascending" })}
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>Start</span>
                </Button>
              </div>
            </div>
          ) : null}

          {/* Option B — Random Grid size selector + Go */}
          {previewMode === "random" ? (
            <div
              aria-label="Random Grid options"
              className="space-y-4 rounded-[var(--radius)] border border-pink-400/45 bg-muted/35 p-4"
            >
              <div className="space-y-2">
                <p className="text-center font-mono text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Select Grid Size
                </p>

                <div
                  role="radiogroup"
                  aria-label="Random Grid size"
                  className="flex flex-wrap items-center justify-center gap-2"
                >
                  {PANDHIDOKU_RANDOM_SIZES.map((size) => {
                    const isSelected = sessionState.randomSelectedSize === size;
                    return (
                      <button
                        key={`rnd-size-${size}`}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => dispatch({ type: "select-random-size", size })}
                        className={cn(
                          "min-w-[4.25rem] rounded-[var(--radius)] border px-3 py-2 font-mono text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                          isSelected
                            ? "border-2 border-pink-400 bg-pink-500/15 text-foreground"
                            : "border-border bg-background text-muted-foreground hover:border-brand-border hover:text-foreground",
                        )}
                      >
                        {size}×{size}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-center pt-1">
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  onClick={() => dispatch({ type: "start-random" })}
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>Go</span>
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  const { puzzle, placements, status, lastFeedback } = activePuzzle;
  const isWon = status === "won";
  const isAscending = sessionState.activeMode === "ascending";
  const levelSpec = puzzle.levelSpec ?? getAscendingLevelSpec(sessionState.ascendingCurrentLevel);
  const selectedHasPig =
    selectedCell !== null &&
    placements.some((cell) => cell.row === selectedCell.row && cell.col === selectedCell.col);

  const unlockedAscendingLevels = ASCENDING_LEVELS.filter(
    (entry) => entry.level <= sessionState.ascendingHighestUnlockedLevel,
  );

  return (
    <div className="pandhidoku-accent mx-auto max-w-2xl space-y-4 px-3 py-6 sm:space-y-5 sm:px-6 sm:py-10">
      {titleRow}

      {/* Compact gameplay header */}
      <div className="mx-auto w-full max-w-[34rem] space-y-3 rounded-[var(--radius)] border border-border bg-card p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              tone="neutral"
              className="border-pink-400/50 bg-pink-500/12 font-mono text-foreground"
            >
              {isAscending ? "Ascending Levels" : "Random Grid"}
            </Badge>
            <Badge tone="neutral" className="font-mono">
              {puzzle.size}×{puzzle.size}
            </Badge>
            {isAscending ? (
              <>
                <Badge tone="primary" className="font-mono">
                  Level {levelSpec.level} / {PANDHIDOKU_TOTAL_LEVELS}
                </Badge>
                <Badge tone="neutral" className="font-mono">
                  Round {levelSpec.round} / {PANDHIDOKU_ROUNDS_PER_SIZE}
                </Badge>
              </>
            ) : null}
          </div>

          <span className="inline-flex items-center gap-1.5 font-mono text-sm font-medium text-foreground tabular-nums">
            <Clock className="h-3.5 w-3.5 text-pink-500 dark:text-pink-300" aria-hidden="true" />
            <span>Time: {formattedTime}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
              <PigMascot className="h-4 w-4" />
              <span>
                Pigs: {placements.length} / {puzzle.size}
              </span>
            </span>

            {!isAscending ? (
              <select
                aria-label="Random grid size"
                value={
                  sessionState.pendingConfirmation?.type === "change-random-size"
                    ? (sessionState.pendingConfirmation.targetRandomSize ??
                      sessionState.randomSelectedSize)
                    : sessionState.randomSelectedSize
                }
                onChange={(event) => {
                  const nextSize = Number(event.target.value) as PandhidokuRandomSize;
                  dispatch({ type: "request-random-size-change", size: nextSize });
                }}
                className="h-8 rounded-[var(--radius)] border border-input bg-background px-2 font-mono text-xs text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {PANDHIDOKU_RANDOM_SIZES.map((size) => (
                  <option key={`hdr-rnd-${size}`} value={size}>
                    {size}×{size}
                  </option>
                ))}
              </select>
            ) : unlockedAscendingLevels.length > 1 ? (
              <select
                aria-label="Unlocked ascending level"
                value={levelSpec.level}
                onChange={(event) => {
                  const chosenLevel = Number(event.target.value);
                  dispatch({ type: "select-ascending-level", level: chosenLevel });
                }}
                className="h-8 rounded-[var(--radius)] border border-input bg-background px-2 font-mono text-xs text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {unlockedAscendingLevels.map((entry) => (
                  <option key={`unlocked-lvl-${entry.level}`} value={entry.level}>
                    L{entry.level} ({entry.gridSize}×{entry.gridSize} · R{entry.round})
                  </option>
                ))}
              </select>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => dispatch({ type: "request-return-to-modes" })}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Modes</span>
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => dispatch({ type: "request-restart" })}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Restart</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Confirmation dialog before discarding active board progress */}
      {sessionState.pendingConfirmation ? (
        <div
          role="alertdialog"
          aria-labelledby="pdk-confirm-heading"
          className="mx-auto flex w-full max-w-[34rem] flex-col gap-3 rounded-[var(--radius)] border border-warning bg-muted/60 p-3.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            <div>
              <p id="pdk-confirm-heading" className="text-xs font-semibold text-foreground">
                {sessionState.pendingConfirmation.type === "restart"
                  ? "Restart current puzzle?"
                  : sessionState.pendingConfirmation.type === "change-random-size"
                    ? `Switch to ${sessionState.pendingConfirmation.targetRandomSize}×${sessionState.pendingConfirmation.targetRandomSize}?`
                    : "Return to mode selection?"}
              </p>
              <p className="text-xs text-muted-foreground">
                {sessionState.pendingConfirmation.type === "restart"
                  ? "Discard your placed pigs and generate a fresh puzzle for this round?"
                  : "Discard current board progress on this puzzle?"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => dispatch({ type: "confirm-pending" })}
            >
              Confirm
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => dispatch({ type: "cancel-pending" })}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      {/* Completion celebration banner (Level 49 Master vs Level 1-48 / Random Solved) */}
      {isWon ? (
        isAscending && sessionState.ascendingMastered ? (
          <div
            role="status"
            aria-live="polite"
            className="mx-auto flex w-full max-w-[34rem] flex-col items-center gap-3 rounded-[var(--radius)] border-2 border-pink-400 bg-secondary/55 p-5 text-center"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-pink-400/60 bg-pink-500/15 motion-safe:animate-pig-pop">
              <PigMascot mood="celebrate" className="h-12 w-12" />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-center gap-2">
                <Award className="h-5 w-5 text-pink-500 dark:text-pink-300" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-foreground">Pandhidoku Master!</h2>
              </div>
              <p className="text-xs text-muted-foreground">
                All 49 levels completed across every grid from 5×5 to 11×11!
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 font-mono text-xs text-foreground">
              <Badge tone="success">49 / 49 Levels Completed</Badge>
              <Badge tone="neutral">
                {puzzle.size}×{puzzle.size}
              </Badge>
              <Badge tone="neutral">Round {levelSpec.round} / 7</Badge>
              <Badge tone="neutral">Time: {formattedTime}</Badge>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => dispatch({ type: "start-fresh-ascending-run" })}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Start Fresh Run</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => dispatch({ type: "request-return-to-modes" })}
              >
                <span>Back to Modes</span>
              </Button>
            </div>
          </div>
        ) : (
          <div
            role="status"
            aria-live="polite"
            className="mx-auto flex w-full max-w-[34rem] flex-col items-center gap-3 rounded-[var(--radius)] border border-success bg-secondary/50 p-4 text-center sm:p-5"
          >
            <div className="flex items-center gap-3">
              <PigMascot mood="celebrate" className="h-11 w-11 motion-safe:animate-pig-pop" />
              <div className="text-left">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-foreground">Puzzle Solved!</h2>
                </div>
                <p className="font-mono text-xs text-muted-foreground">
                  {isAscending
                    ? `Level ${levelSpec.level} / ${PANDHIDOKU_TOTAL_LEVELS} · Round ${levelSpec.round} / ${PANDHIDOKU_ROUNDS_PER_SIZE} · ${puzzle.size}×${puzzle.size}`
                    : `Grid: ${puzzle.size}×${puzzle.size}`}
                  {" · "}Time: {formattedTime}
                </p>
              </div>
            </div>

            {isAscending ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => dispatch({ type: "next-ascending-level" })}
              >
                <span>Next Level</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => dispatch({ type: "go-again-random" })}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Go Again</span>
              </Button>
            )}
          </div>
        )
      ) : null}

      {/* Concise placement feedback & remove action */}
      {!isWon ? (
        <div className="mx-auto flex min-h-9 w-full max-w-[34rem] flex-wrap items-center justify-between gap-2 rounded-[var(--radius)] border border-border/70 bg-muted/30 px-3 py-1.5">
          {lastFeedback ? (
            <div
              role="alert"
              className="flex items-center gap-2 text-xs font-medium text-destructive"
            >
              <PigMascot mood="peek" className="h-5 w-5 shrink-0" />
              <span>{lastFeedback}</span>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Select a cell to place a pig. Select a placed pig again to remove it.
            </p>
          )}

          {selectedCell && selectedHasPig ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                dispatch({
                  type: "remove-pig",
                  row: selectedCell.row,
                  col: selectedCell.col,
                })
              }
              className="h-7 px-2.5 text-xs"
            >
              <Eraser className="h-3 w-3" aria-hidden="true" />
              <span>Remove Pig</span>
            </Button>
          ) : null}
        </div>
      ) : null}

      {/* Interactive N x N spatial puzzle board */}
      <PandhidokuBoard
        size={puzzle.size}
        regions={puzzle.regions}
        placements={placements}
        selectedCell={selectedCell}
        status={status}
        interactionLocked={sessionState.pendingConfirmation !== null}
        onSelectCell={(row, col) => setSelection({ puzzleId: puzzle.id, coord: { row, col } })}
        onActivateCell={(row, col) => dispatch({ type: "toggle-cell", row, col })}
        onRemovePig={(row, col) => dispatch({ type: "remove-pig", row, col })}
      />
    </div>
  );
}
