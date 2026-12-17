"use client";

import { Popover } from "@base-ui/react/popover";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  Eye,
  Lock,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
} from "lucide-react";
import * as React from "react";
import { useFyugoExitGuard } from "@/components/fyugos/FyugoExitGuard";
import { FyugoTitleRow } from "@/components/fyugos/FyugoTitleRow";
import { PandhidokuBoard } from "@/components/fyugos/pandhidoku/PandhidokuBoard";
import { PigMascot } from "@/components/fyugos/pandhidoku/PigMascot";
import { PigTailMark } from "@/components/fyugos/pandhidoku/PigTailMark";
import { FyugoStatsPanel } from "@/components/fyugos/stats/FyugoStatsPanel";
import { PlayRecordingBadge } from "@/components/fyugos/stats/PlayRecordingBadge";
import {
  useFyugoPlayPersistence,
  type PlayRecordingState,
} from "@/components/fyugos/stats/useFyugoPlayPersistence";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { adaptPandhidokuHistoryRecord } from "@/lib/fyudee-stats/history-adapters";
import {
  PANDHIDOKU_ASCENDING_SIZES,
  PANDHIDOKU_DEFAULT_OPACITY_LEVEL,
  PANDHIDOKU_OPACITY_LEVELS,
  PANDHIDOKU_RANDOM_SIZES,
  PANDHIDOKU_ROUNDS_PER_SIZE,
  PANDHIDOKU_TAIL_MODE_OPTIONS,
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
  PandhidokuBoardStatus,
  PandhidokuGridSize,
  PandhidokuMode,
  PandhidokuOpacityLevel,
  PandhidokuPendingConfirmation,
  PandhidokuSessionState,
  PandhidokuTailMode,
} from "@/lib/fyugos/pandhidoku/types";
import { cn } from "@/lib/utils";
import type { PlayerAuthMode } from "@/types/auth";

interface PandhidokuInstructionsProps {
  opacityLevel: PandhidokuOpacityLevel;
  onChangeOpacityLevel: (level: PandhidokuOpacityLevel) => void;
}

function PandhidokuInstructions({
  opacityLevel,
  onChangeOpacityLevel,
}: PandhidokuInstructionsProps) {
  return (
    <div className="space-y-2.5 text-xs leading-relaxed text-muted-foreground">
      <div className="flex items-center justify-between gap-2 rounded-[var(--radius)] border border-border bg-card px-2.5 py-2 text-[11px] text-foreground">
        <label htmlFor="pdk-region-opacity" className="font-semibold">
          Region Opacity
        </label>
        <select
          id="pdk-region-opacity"
          aria-label="Region color opacity"
          value={opacityLevel}
          onChange={(event) => onChangeOpacityLevel(event.target.value as PandhidokuOpacityLevel)}
          className="h-7 rounded-[var(--radius)] border border-input bg-background px-2 font-mono text-xs text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {PANDHIDOKU_OPACITY_LEVELS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <div className="flex items-center gap-2.5 rounded-[var(--radius)] border border-pink-400/40 bg-pink-500/10 px-2.5 py-2">
        <PigMascot className="h-8 w-8 shrink-0" />
        <p className="text-[11px] font-medium text-foreground">
          Place exactly one pink pig in every row, column, and coloured region.
        </p>
      </div>
      <ul className="space-y-1 text-foreground">
        <li>
          <span className="font-semibold">Row &amp; column:</span> One pig per row and per column.
        </li>
        <li>
          <span className="font-semibold">Region:</span> One pig per irregular coloured region.
        </li>
        <li>
          <span className="font-semibold">No touching:</span> Pigs cannot touch horizontally,
          vertically, or diagonally.
        </li>
      </ul>
      <div className="space-y-1 rounded-[var(--radius)] border border-border bg-muted/40 px-2.5 py-2 text-[11px] text-foreground">
        <p className="font-semibold">Controls</p>
        <p>Single tap: Mark or toggle a pig tail</p>
        <p>Long press: Place a pig</p>
        <p>Double tap: Clear cell</p>
      </div>
      <div className="space-y-1 rounded-[var(--radius)] border border-border bg-muted/25 px-2.5 py-2 text-[11px] text-foreground">
        <p className="font-semibold">Tail Modes</p>
        {PANDHIDOKU_TAIL_MODE_OPTIONS.map((option) => (
          <p key={option.id}>
            <span className="font-semibold">{option.label}:</span> {option.description}
          </p>
        ))}
      </div>
    </div>
  );
}

interface TailModeDropdownProps {
  tailMode: PandhidokuTailMode;
  disabled?: boolean;
  onSelectTailMode: (mode: PandhidokuTailMode) => void;
}

function TailModeDropdown({ tailMode, disabled = false, onSelectTailMode }: TailModeDropdownProps) {
  const [open, setOpen] = React.useState(false);
  const activeOption =
    PANDHIDOKU_TAIL_MODE_OPTIONS.find((option) => option.id === tailMode) ??
    PANDHIDOKU_TAIL_MODE_OPTIONS[1]!;

  const compactLabel = tailMode === "automatic" ? "Auto" : tailMode === "pro" ? "Pro" : null;

  return (
    <Popover.Root
      open={disabled ? false : open}
      onOpenChange={(nextOpen) => {
        if (!disabled) {
          setOpen(nextOpen);
        }
      }}
    >
      <Popover.Trigger
        disabled={disabled}
        aria-label={`Tail mode: ${activeOption.label}`}
        title={`Tail mode: ${activeOption.label}`}
        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[var(--radius)] border border-border bg-background px-2 text-xs font-medium text-foreground transition-colors duration-150 hover:border-pink-400/70 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-70 disabled:hover:border-border disabled:hover:bg-background"
      >
        <PigTailMark className="h-4 w-4 shrink-0" />
        {compactLabel ? <span className="font-mono text-xs">{compactLabel}</span> : null}
        <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner side="bottom" align="end" sideOffset={6} className="z-50">
          <Popover.Popup
            role="menu"
            aria-label="Tail mode options"
            className="w-48 rounded-[var(--radius)] border border-brand-border bg-popover p-1.5 text-popover-foreground shadow-lg"
          >
            {PANDHIDOKU_TAIL_MODE_OPTIONS.map((option) => {
              const selected = option.id === tailMode;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => {
                    onSelectTailMode(option.id);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-[calc(var(--radius)-2px)] px-2.5 py-1.5 text-left text-xs transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring",
                    selected
                      ? "bg-pink-500/15 font-semibold text-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <span>{option.label}</span>
                  {selected ? (
                    <Check
                      className="h-3.5 w-3.5 shrink-0 text-pink-500 dark:text-pink-300"
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              );
            })}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

export interface PandhidokuConsoleProps {
  generators?: PuzzleGenerators;
  initialState?: PandhidokuSessionState;
}

interface PandhidokuGameViewProps {
  readOnly?: boolean;
  mode: PandhidokuMode;
  size: PandhidokuGridSize;
  levelNumber?: number;
  tierLabel?: string;
  regions: readonly (readonly number[])[];
  placements: readonly CellCoord[];
  manualTails: readonly CellCoord[];
  tailMode: PandhidokuTailMode;
  opacityLevel: PandhidokuOpacityLevel;
  selectedCell: CellCoord | null;
  status: PandhidokuBoardStatus;
  elapsedSeconds: number;
  isMastered?: boolean;
  hasExactRegions?: boolean;
  lastFeedback?: string | null;
  pendingConfirmation?: PandhidokuPendingConfirmation | null;
  authMode?: PlayerAuthMode;
  recordingState?: PlayRecordingState;
  onReturnToModes?: () => void;
  onSelectTailMode?: (tailMode: PandhidokuTailMode) => void;
  onRestartRequest?: () => void;
  onRevealRequest?: () => void;
  onConfirmPending?: () => void;
  onCancelPending?: () => void;
  onStartFreshAscendingRun?: () => void;
  onNextAscendingLevel?: () => void;
  onGoAgainRandom?: () => void;
  onSelectCell?: (row: number, col: number) => void;
  onSingleTapCell?: (row: number, col: number) => void;
  onLongPressCell?: (row: number, col: number) => void;
  onDoubleTapCell?: (row: number, col: number) => void;
}

function PandhidokuGameView({
  readOnly = false,
  mode,
  size,
  levelNumber,
  tierLabel,
  regions,
  placements,
  manualTails,
  tailMode,
  opacityLevel,
  selectedCell,
  status,
  elapsedSeconds,
  isMastered = false,
  hasExactRegions = true,
  lastFeedback = null,
  pendingConfirmation = null,
  authMode,
  recordingState,
  onReturnToModes,
  onSelectTailMode,
  onRestartRequest,
  onRevealRequest,
  onConfirmPending,
  onCancelPending,
  onStartFreshAscendingRun,
  onNextAscendingLevel,
  onGoAgainRandom,
  onSelectCell,
  onSingleTapCell,
  onLongPressCell,
  onDoubleTapCell,
}: PandhidokuGameViewProps) {
  const isWon = status === "won";
  const isRevealed = status === "revealed";
  const isRoundEnded = isWon || isRevealed;
  const isLevelsMode = mode === "ascending";
  const formattedTime = formatElapsedTime(elapsedSeconds);

  return (
    <div
      data-testid={readOnly ? "pandhidoku-historical-view" : "pandhidoku-gameplay-view"}
      data-readonly={readOnly ? "true" : undefined}
      className="pandhidoku-accent space-y-2.5 sm:space-y-3"
    >
      {/* Row 1 — Modes | Static Mode Label (+ Level in Levels mode) | Tail dropdown */}
      <div
        aria-label="Pandhidoku mode and progress"
        className="mx-auto grid w-full max-w-[34rem] grid-cols-[1fr_auto_1fr] items-center gap-2 px-0.5"
      >
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={readOnly}
          onClick={readOnly ? undefined : onReturnToModes}
          className="h-8 justify-self-start px-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Modes</span>
        </Button>

        <div className="flex items-center justify-center gap-2 justify-self-center font-mono text-xs font-semibold text-foreground">
          <span>{isLevelsMode ? "Levels" : "Random"}</span>
          {isLevelsMode ? (
            <span className="text-muted-foreground tabular-nums">
              Level {levelNumber ?? "?"} / {PANDHIDOKU_TOTAL_LEVELS}
            </span>
          ) : (
            <span className="text-muted-foreground tabular-nums">
              {size}×{size}
              {tierLabel ? ` · ${tierLabel}` : ""}
            </span>
          )}
        </div>

        <div className="justify-self-end">
          <TailModeDropdown
            tailMode={tailMode}
            disabled={readOnly}
            onSelectTailMode={(nextMode) => onSelectTailMode?.(nextMode)}
          />
        </div>
      </div>

      {/* Row 2 — Restart + Reveal (left) | Pig count (center) | Timer (right) */}
      <div
        aria-label="Pandhidoku controls"
        className="mx-auto grid w-full max-w-[34rem] grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-[var(--radius)] border border-border bg-card px-2.5 py-2 sm:px-3.5"
      >
        <div className="flex items-center gap-1.5 justify-self-start">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={readOnly}
            onClick={readOnly ? undefined : onRestartRequest}
            className="h-8 px-2 sm:px-2.5"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Restart</span>
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={readOnly || status !== "playing"}
            onClick={readOnly ? undefined : onRevealRequest}
            className="h-8 px-2 sm:px-2.5"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reveal</span>
          </Button>
        </div>

        <span
          aria-label={`Placed pigs ${placements.length} of ${size}`}
          data-testid="pandhidoku-pig-count"
          className="inline-flex items-center justify-center gap-1.5 justify-self-center font-mono text-xs font-semibold text-foreground tabular-nums"
        >
          <PigMascot className="h-4 w-4 shrink-0" />
          <span>
            {placements.length}/{size}
          </span>
        </span>

        <span
          aria-label={`Elapsed timer ${formattedTime}`}
          data-testid="pandhidoku-timer"
          className="justify-self-end font-mono text-sm font-semibold text-foreground tabular-nums"
        >
          {formattedTime}
        </span>
      </div>

      {/* Confirmation dialog before discarding active board progress */}
      {!readOnly && pendingConfirmation ? (
        <div
          role="alertdialog"
          aria-labelledby="pdk-confirm-heading"
          className="mx-auto flex w-full max-w-[34rem] flex-col gap-3 rounded-[var(--radius)] border border-warning bg-muted/60 p-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            <div>
              <p id="pdk-confirm-heading" className="text-xs font-semibold text-foreground">
                {pendingConfirmation.type === "restart"
                  ? "Restart current puzzle?"
                  : pendingConfirmation.type === "reveal"
                    ? "Reveal solution?"
                    : "Return to mode selection?"}
              </p>
              <p className="text-xs text-muted-foreground">
                {pendingConfirmation.type === "restart"
                  ? "Clear placed pigs and tail marks and restart this puzzle?"
                  : pendingConfirmation.type === "reveal"
                    ? "Are you sure you want to reveal the solution? This will end your current round."
                    : "Discard current board progress on this puzzle?"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {pendingConfirmation.type === "reveal" ? (
              <>
                <Button type="button" variant="outline" size="sm" onClick={onCancelPending}>
                  Cancel
                </Button>
                <Button type="button" variant="primary" size="sm" onClick={onConfirmPending}>
                  Reveal
                </Button>
              </>
            ) : (
              <>
                <Button type="button" variant="primary" size="sm" onClick={onConfirmPending}>
                  Confirm
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={onCancelPending}>
                  Cancel
                </Button>
              </>
            )}
          </div>
        </div>
      ) : null}

      {/* Completion celebration banner (Level 49 Master vs Level 1-48 / Random Solved) */}
      {isWon ? (
        isLevelsMode && isMastered ? (
          <div
            role="status"
            aria-live="polite"
            className="mx-auto flex w-full max-w-[34rem] flex-col items-center gap-3 rounded-[var(--radius)] border-2 border-pink-400 bg-secondary/55 p-4 text-center sm:p-5"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-pink-400/60 bg-pink-500/15 motion-safe:animate-pig-pop">
              <PigMascot mood="celebrate" className="h-11 w-11" />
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
                {size}×{size}
              </Badge>
              <Badge tone="neutral">{formattedTime}</Badge>
            </div>

            {!readOnly && authMode && recordingState ? (
              <PlayRecordingBadge authMode={authMode} recordingState={recordingState} />
            ) : null}

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={readOnly}
                onClick={readOnly ? undefined : onStartFreshAscendingRun}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Start Fresh Run</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={readOnly}
                onClick={readOnly ? undefined : onReturnToModes}
              >
                <span>Back to Modes</span>
              </Button>
            </div>
          </div>
        ) : (
          <div
            role="status"
            aria-live="polite"
            className="mx-auto flex w-full max-w-[34rem] flex-col items-center gap-2.5 rounded-[var(--radius)] border border-success bg-secondary/50 p-3.5 text-center sm:p-4"
          >
            <div className="flex items-center gap-3">
              <PigMascot mood="celebrate" className="h-10 w-10 motion-safe:animate-pig-pop" />
              <div className="text-left">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-foreground">Puzzle Solved!</h2>
                </div>
                <p className="font-mono text-xs text-muted-foreground">
                  {isLevelsMode
                    ? `Level ${levelNumber ?? "?"} / ${PANDHIDOKU_TOTAL_LEVELS} · ${size}×${size}`
                    : `Random · ${size}×${size}`}
                  {" · "}
                  {formattedTime}
                </p>
              </div>
            </div>

            {!readOnly && authMode && recordingState ? (
              <PlayRecordingBadge authMode={authMode} recordingState={recordingState} />
            ) : null}

            {isLevelsMode ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={readOnly}
                onClick={readOnly ? undefined : onNextAscendingLevel}
              >
                <span>Next Level</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={readOnly}
                onClick={readOnly ? undefined : onGoAgainRandom}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Go Again</span>
              </Button>
            )}
          </div>
        )
      ) : null}

      {/* Revealed solution banner (distinct from completed celebration) */}
      {isRevealed ? (
        <div
          role="status"
          aria-live="polite"
          data-testid="pandhidoku-revealed-banner"
          className="mx-auto flex w-full max-w-[34rem] flex-col items-center gap-2.5 rounded-[var(--radius)] border border-warning bg-warning/10 p-3.5 text-center sm:p-4"
        >
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-warning" aria-hidden="true" />
            <h2 className="text-base font-semibold text-foreground">Solution Revealed</h2>
          </div>
          <p className="text-xs text-muted-foreground">
            This round has ended.{" "}
            {readOnly
              ? "Viewing read-only historical board."
              : `Restart to replay this puzzle${!isLevelsMode ? ", or select Go Again for a new puzzle" : ""}.`}
          </p>
          {!readOnly && authMode && recordingState ? (
            <PlayRecordingBadge authMode={authMode} recordingState={recordingState} />
          ) : null}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={readOnly}
              onClick={readOnly ? undefined : onRestartRequest}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Restart</span>
            </Button>
            {!isLevelsMode ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={readOnly}
                onClick={readOnly ? undefined : onGoAgainRandom}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Go Again</span>
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {readOnly && !hasExactRegions ? (
        <p className="mx-auto max-w-[34rem] text-center font-mono text-[11px] text-muted-foreground">
          Region layout reconstructed with fallback grid for this legacy record.
        </p>
      ) : null}

      {/* Concise gesture instruction & validation feedback */}
      {!readOnly && !isRoundEnded ? (
        <div className="mx-auto flex min-h-7 w-full max-w-[34rem] items-center justify-center px-1 text-center">
          {lastFeedback ? (
            <div
              role="alert"
              className="flex items-center justify-center gap-1.5 text-xs font-medium text-destructive"
            >
              <PigMascot mood="peek" className="h-4 w-4 shrink-0" />
              <span>{lastFeedback}</span>
            </div>
          ) : (
            <p className="text-[11px] leading-snug text-muted-foreground sm:text-xs">
              Tap to mark a tail · Long press to place a pig · Double tap to clear
            </p>
          )}
        </div>
      ) : null}

      {/* Interactive N x N spatial puzzle board */}
      <PandhidokuBoard
        size={size}
        regions={regions}
        placements={placements}
        manualTails={manualTails}
        tailMode={tailMode}
        opacityLevel={opacityLevel}
        selectedCell={readOnly ? null : selectedCell}
        status={status}
        interactionLocked={readOnly || pendingConfirmation !== null}
        onSelectCell={(row, col) => onSelectCell?.(row, col)}
        onSingleTapCell={(row, col) => onSingleTapCell?.(row, col)}
        onLongPressCell={(row, col) => onLongPressCell?.(row, col)}
        onDoubleTapCell={(row, col) => onDoubleTapCell?.(row, col)}
      />
    </div>
  );
}

export function PandhidokuConsole({ generators, initialState }: PandhidokuConsoleProps) {
  const persistence = useFyugoPlayPersistence("pandhidoku");
  const { authMode, startRoundSession, submitCompletedRound } = persistence;

  const [sessionState, dispatch] = React.useReducer(
    (state: PandhidokuSessionState, action: Parameters<typeof pandhidokuReducer>[1]) =>
      pandhidokuReducer(state, action, generators),
    initialState ?? createInitialSessionState(),
  );
  const [roundSeq, setRoundSeq] = React.useState(1);
  const [opacityLevel, setOpacityLevel] = React.useState<PandhidokuOpacityLevel>(
    PANDHIDOKU_DEFAULT_OPACITY_LEVEL,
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
  const roundKey = `pdk-${roundSeq}`;
  const selectedCell =
    activePuzzleId && selection?.puzzleId === activePuzzleId ? selection.coord : null;
  const elapsedSeconds =
    activePuzzleId && activePuzzle?.hasStartedTimer && timerState.puzzleId === activePuzzleId
      ? timerState.seconds
      : 0;

  useFyugoExitGuard(sessionState.screen === "playing" && activePuzzle?.status === "playing");

  const timerRunning = Boolean(
    activePuzzle &&
    activePuzzle.status === "playing" &&
    activePuzzle.hasStartedTimer &&
    persistence.view === "game",
  );

  React.useEffect(() => {
    if (
      authMode === "authenticated" &&
      sessionState.screen === "playing" &&
      activePuzzle?.status === "playing"
    ) {
      void startRoundSession(roundKey);
    }
  }, [authMode, sessionState.screen, activePuzzle?.status, roundKey, startRoundSession]);

  React.useEffect(() => {
    if (
      authMode !== "authenticated" ||
      sessionState.screen !== "playing" ||
      !activePuzzle ||
      (activePuzzle.status !== "won" && activePuzzle.status !== "revealed")
    ) {
      return;
    }

    const mode = sessionState.activeMode ?? "random";
    const level =
      mode === "ascending"
        ? (activePuzzle.puzzle.levelSpec?.level ?? sessionState.ascendingCurrentLevel)
        : undefined;

    void submitCompletedRound(roundKey, {
      mode,
      size: activePuzzle.puzzle.size,
      ...(level !== undefined ? { level } : {}),
      tierLabel:
        activePuzzle.puzzle.levelSpec?.tierLabel ?? activePuzzle.puzzle.difficulty.tierLabel,
      tailMode: sessionState.tailMode,
      status: activePuzzle.status,
      timeTaken: elapsedSeconds,
      puzzleSeed: activePuzzle.puzzle.seed,
      regions: activePuzzle.puzzle.regions,
      placements: activePuzzle.placements,
    });
  }, [
    authMode,
    sessionState.screen,
    sessionState.activeMode,
    sessionState.ascendingCurrentLevel,
    sessionState.tailMode,
    activePuzzle,
    elapsedSeconds,
    roundKey,
    submitCompletedRound,
  ]);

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

  const handleRestartRequest = () => {
    if (
      activePuzzle &&
      (activePuzzle.status !== "playing" ||
        (activePuzzle.placements.length === 0 && activePuzzle.manualTails.length === 0))
    ) {
      setTimerState({ puzzleId: activePuzzleId, seconds: 0 });
      setSelection(null);
      setRoundSeq((prev) => prev + 1);
    }
    dispatch({ type: "request-restart" });
  };

  const handleConfirmPending = () => {
    const pendingType = sessionState.pendingConfirmation?.type;
    if (pendingType === "restart") {
      setTimerState({ puzzleId: activePuzzleId, seconds: 0 });
      setSelection(null);
      setRoundSeq((prev) => prev + 1);
    } else if (pendingType === "reveal") {
      setSelection(null);
    } else if (
      pendingType === "change-random-size" ||
      pendingType === "fresh-run" ||
      (pendingType === "switch-mode" && sessionState.pendingConfirmation?.targetMode !== null)
    ) {
      setRoundSeq((prev) => prev + 1);
    }
    dispatch({ type: "confirm-pending" });
  };

  const titleRow = (
    <FyugoTitleRow
      title="Pandhidoku"
      subtitle="The Pig Logic Puzzle"
      instructions={
        <PandhidokuInstructions
          opacityLevel={opacityLevel}
          onChangeOpacityLevel={setOpacityLevel}
        />
      }
      statsActive={persistence.view !== "game"}
      onToggleStats={persistence.toggleStats}
    />
  );

  const statsPanel =
    persistence.view !== "game" ? (
      <FyugoStatsPanel
        fyugoId="pandhidoku"
        fyugoTitle="Pandhidoku"
        view={persistence.view}
        authMode={persistence.authMode}
        statsStatus={persistence.statsStatus}
        stats={persistence.stats}
        statsError={persistence.statsError}
        historyStatus={persistence.historyStatus}
        historyItems={persistence.historyItems}
        hasMoreHistory={persistence.hasMoreHistory}
        isLoadingMoreHistory={persistence.isLoadingMoreHistory}
        historyError={persistence.historyError}
        loadMoreError={persistence.loadMoreError}
        historyDetailViewState={persistence.historyDetailViewState}
        selectedHistoryDetail={persistence.selectedHistoryDetail}
        historyDetailError={persistence.historyDetailError}
        renderHistoryDetail={(record) => {
          const model = adaptPandhidokuHistoryRecord(record);
          return (
            <PandhidokuGameView
              readOnly
              mode={model.mode}
              size={model.size}
              levelNumber={model.level}
              tierLabel={model.tierLabel}
              regions={model.regions}
              placements={model.placements}
              manualTails={[]}
              tailMode={model.tailMode}
              opacityLevel={opacityLevel}
              selectedCell={null}
              status={model.status}
              elapsedSeconds={model.elapsedSeconds}
              isMastered={model.isMastered}
              hasExactRegions={model.hasExactRegions}
            />
          );
        }}
        onBackToGame={persistence.openGame}
        onRetryStats={persistence.retryStats}
        onOpenHistory={persistence.openHistory}
        onCloseHistory={persistence.closeHistory}
        onLoadMoreHistory={persistence.loadMoreHistory}
        onRetryHistory={persistence.retryHistory}
        onSelectHistoryItem={persistence.selectHistoryItem}
        onBackToHistory={persistence.backToHistory}
        onRetryHistoryDetail={persistence.retryHistoryDetail}
        onSignIn={() => persistence.signIn()}
      />
    ) : null;

  if (sessionState.screen === "mode-selection" || !activePuzzle) {
    const previewMode = sessionState.selectedModePreview;
    const ascendingPreviewLevel =
      sessionState.ascendingCompletedLevels.includes(sessionState.ascendingCurrentLevel) &&
      !sessionState.ascendingMastered
        ? sessionState.ascendingHighestUnlockedLevel
        : sessionState.ascendingCurrentLevel;
    const ascendingPreviewSpec = getAscendingLevelSpec(ascendingPreviewLevel);

    return (
      <div className="pandhidoku-accent mx-auto max-w-2xl space-y-5 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-10">
        {titleRow}

        {statsPanel ?? (
          <div
            data-testid="pandhidoku-gameplay-view"
            className="mx-auto max-w-xl space-y-5 rounded-[var(--radius)] border border-brand-border bg-card p-5 sm:p-7"
          >
            {/* Introduction with consistent pig mascot */}
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-pink-400/50 bg-pink-500/12 shadow-xs">
                <PigMascot
                  mood="default"
                  className="h-12 w-12"
                  label="Pandhidoku pink pig mascot"
                />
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
                      <span>Levels</span>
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
                      <span>Random</span>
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
                  Select <span className="font-semibold text-foreground">Levels</span> or{" "}
                  <span className="font-semibold text-foreground">Random</span> above to begin.
                </p>
              </div>
            ) : null}

            {/* Option A — Levels intro + Start */}
            {previewMode === "ascending" ? (
              <div
                aria-label="Levels details"
                className="space-y-4 rounded-[var(--radius)] border border-pink-400/45 bg-muted/35 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-foreground">
                      49-Level Spatial Progression
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Solve each puzzle to unlock the next level. Progress resets on page refresh.
                    </p>
                  </div>
                  <Badge tone="neutral" className="border-pink-400/50 font-mono">
                    Level {ascendingPreviewSpec.level} / {PANDHIDOKU_TOTAL_LEVELS}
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
                    onClick={() => {
                      setRoundSeq((prev) => prev + 1);
                      dispatch({ type: "start-ascending" });
                    }}
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>Start</span>
                  </Button>
                </div>
              </div>
            ) : null}

            {/* Option B — Random size selector + Go */}
            {previewMode === "random" ? (
              <div
                aria-label="Random options"
                className="space-y-4 rounded-[var(--radius)] border border-pink-400/45 bg-muted/35 p-4"
              >
                <div className="space-y-2">
                  <p className="text-center font-mono text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Select Grid Size
                  </p>

                  <div
                    role="radiogroup"
                    aria-label="Random size"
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
                    onClick={() => {
                      setRoundSeq((prev) => prev + 1);
                      dispatch({ type: "start-random" });
                    }}
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>Go</span>
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    );
  }

  const { puzzle, placements, manualTails, status, lastFeedback } = activePuzzle;
  const isLevelsMode = sessionState.activeMode === "ascending";
  const levelSpec = puzzle.levelSpec ?? getAscendingLevelSpec(sessionState.ascendingCurrentLevel);

  return (
    <div className="pandhidoku-accent mx-auto max-w-2xl space-y-2.5 px-3 py-4 sm:space-y-3 sm:px-6 sm:py-6">
      {titleRow}

      {statsPanel ?? (
        <PandhidokuGameView
          mode={sessionState.activeMode ?? "random"}
          size={puzzle.size}
          levelNumber={isLevelsMode ? levelSpec.level : undefined}
          regions={puzzle.regions}
          placements={placements}
          manualTails={manualTails}
          tailMode={sessionState.tailMode}
          opacityLevel={opacityLevel}
          selectedCell={selectedCell}
          status={status}
          elapsedSeconds={elapsedSeconds}
          isMastered={sessionState.ascendingMastered}
          lastFeedback={lastFeedback}
          pendingConfirmation={sessionState.pendingConfirmation}
          authMode={persistence.authMode}
          recordingState={persistence.recordingState}
          onReturnToModes={() => dispatch({ type: "request-return-to-modes" })}
          onSelectTailMode={(tailMode) => dispatch({ type: "set-tail-mode", tailMode })}
          onRestartRequest={handleRestartRequest}
          onRevealRequest={() => dispatch({ type: "request-reveal" })}
          onConfirmPending={handleConfirmPending}
          onCancelPending={() => dispatch({ type: "cancel-pending" })}
          onStartFreshAscendingRun={() => {
            setRoundSeq((prev) => prev + 1);
            dispatch({ type: "start-fresh-ascending-run" });
          }}
          onNextAscendingLevel={() => {
            setRoundSeq((prev) => prev + 1);
            dispatch({ type: "next-ascending-level" });
          }}
          onGoAgainRandom={() => {
            setRoundSeq((prev) => prev + 1);
            dispatch({ type: "go-again-random" });
          }}
          onSelectCell={(row, col) => setSelection({ puzzleId: puzzle.id, coord: { row, col } })}
          onSingleTapCell={(row, col) => dispatch({ type: "toggle-manual-tail", row, col })}
          onLongPressCell={(row, col) => dispatch({ type: "place-pig", row, col })}
          onDoubleTapCell={(row, col) => dispatch({ type: "clear-cell", row, col })}
        />
      )}
    </div>
  );
}
