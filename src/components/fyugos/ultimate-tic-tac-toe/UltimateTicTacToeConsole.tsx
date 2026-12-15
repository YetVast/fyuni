"use client";

import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Loader2,
  Play,
  RotateCcw,
  Scale,
  Users,
} from "lucide-react";
import * as React from "react";
import { FyugoTitleRow } from "@/components/fyugos/FyugoTitleRow";
import { MarkGlyph } from "@/components/fyugos/ultimate-tic-tac-toe/MarkGlyph";
import { UltimateBoard } from "@/components/fyugos/ultimate-tic-tac-toe/UltimateBoard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { chooseComputerMove } from "@/lib/fyugos/ultimate-tic-tac-toe/ai";
import {
  POSITION_LABELS,
  applyMove,
  createInitialMatchState,
  resetMatch,
} from "@/lib/fyugos/ultimate-tic-tac-toe/rules";
import type {
  PlayerMark,
  UltimateGameMode,
  UltimateMatchState,
  UltimateMove,
} from "@/lib/fyugos/ultimate-tic-tac-toe/types";
import { establishIzuzuSession } from "@/lib/guest-session";
import { cn } from "@/lib/utils";

const MODE_OPTIONS: ReadonlyArray<{
  id: UltimateGameMode;
  label: string;
  selectLabel: string;
  description: string;
}> = [
  {
    id: "one-fyudee",
    label: "1 Fyudee",
    selectLabel: "1 Fyudee — vs Computer",
    description: "Play against Computer",
  },
  {
    id: "two-fyudees",
    label: "2 Fyudees",
    selectLabel: "2 Fyudees — Local Play",
    description: "Play with Another Player",
  },
] as const;

type PendingConfirmation =
  { type: "restart" } | { type: "change-mode"; targetMode: UltimateGameMode };

type ConsoleAction =
  | { type: "start-match"; mode: UltimateGameMode }
  | { type: "human-move"; move: UltimateMove }
  | { type: "ai-move"; expectedMoveCount: number; move: UltimateMove }
  | { type: "reset-match"; mode: UltimateGameMode };

function matchReducer(state: UltimateMatchState, action: ConsoleAction): UltimateMatchState {
  switch (action.type) {
    case "start-match":
    case "reset-match":
      return resetMatch(action.mode);

    case "human-move": {
      if (state.status !== "playing") {
        return state;
      }
      if (state.mode === "one-fyudee" && state.currentPlayer !== "X") {
        return state;
      }
      const result = applyMove(state, action.move);
      return result.accepted ? result.state : state;
    }

    case "ai-move": {
      if (
        state.status !== "playing" ||
        state.mode !== "one-fyudee" ||
        state.currentPlayer !== "O" ||
        state.moveCount !== action.expectedMoveCount
      ) {
        return state;
      }
      const result = applyMove(state, action.move);
      return result.accepted ? result.state : state;
    }
  }
}

function UltimateInstructions() {
  return (
    <div className="space-y-2.5 text-xs leading-relaxed text-muted-foreground">
      <ul className="space-y-1.5 text-foreground">
        <li>The macro board holds nine 3×3 Tic-Tac-Toe micro boards (81 cells total).</li>
        <li>
          The cell position you pick inside a micro board sends the next player to that matching
          micro board.
        </li>
        <li>
          If the destination micro board is already won or drawn, the next player may choose any
          open micro board.
        </li>
        <li>Win three micro boards in a row, column, or diagonal to win the match.</li>
      </ul>
      <p className="rounded-[var(--radius)] border border-border bg-muted/40 px-2.5 py-1.5 font-mono text-[11px] text-foreground">
        Example: Play top-right cell → opponent plays in Top-Right board.
      </p>
    </div>
  );
}

function getPlayerIdentity(mode: UltimateGameMode, mark: PlayerMark): string {
  if (mode === "one-fyudee") {
    return mark === "X" ? "You (Fyudee)" : "Computer (Second Fyudee)";
  }
  return mark === "X" ? "Fyudee 1" : "Fyudee 2";
}

function getModeLabel(mode: UltimateGameMode): string {
  return mode === "one-fyudee" ? "1 Fyudee" : "2 Fyudees";
}

export interface UltimateTicTacToeConsoleProps {
  aiDelayMs?: number;
  initialMatchState?: UltimateMatchState;
  initialStarted?: boolean;
}

export function UltimateTicTacToeConsole({
  aiDelayMs = 200,
  initialMatchState,
  initialStarted = false,
}: UltimateTicTacToeConsoleProps) {
  const [selectedMode, setSelectedMode] = React.useState<UltimateGameMode>(
    initialMatchState?.mode ?? "one-fyudee",
  );
  const [hasStarted, setHasStarted] = React.useState(initialStarted);
  const [matchState, dispatch] = React.useReducer(
    matchReducer,
    initialMatchState ?? createInitialMatchState("one-fyudee"),
  );
  const [pendingConfirmation, setPendingConfirmation] = React.useState<PendingConfirmation | null>(
    null,
  );

  const matchEpochRef = React.useRef(0);
  const aiTimerRef = React.useRef<number | null>(null);
  const aiThinking =
    hasStarted &&
    matchState.status === "playing" &&
    matchState.mode === "one-fyudee" &&
    matchState.currentPlayer === "O";

  const invalidatePendingAi = React.useCallback(() => {
    matchEpochRef.current += 1;
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
  }, []);

  React.useEffect(() => {
    establishIzuzuSession();
  }, []);

  React.useEffect(() => {
    return () => {
      if (aiTimerRef.current !== null) {
        window.clearTimeout(aiTimerRef.current);
      }
    };
  }, []);

  React.useEffect(() => {
    if (!aiThinking) {
      return;
    }

    const capturedEpoch = matchEpochRef.current;
    const capturedState = matchState;

    const timerId = window.setTimeout(() => {
      aiTimerRef.current = null;
      if (matchEpochRef.current !== capturedEpoch) {
        return;
      }

      const aiMove = chooseComputerMove(capturedState, "O");
      if (matchEpochRef.current !== capturedEpoch) {
        return;
      }

      if (aiMove) {
        dispatch({
          type: "ai-move",
          expectedMoveCount: capturedState.moveCount,
          move: aiMove,
        });
      }
    }, aiDelayMs);

    aiTimerRef.current = timerId;

    return () => {
      window.clearTimeout(timerId);
      if (aiTimerRef.current === timerId) {
        aiTimerRef.current = null;
      }
    };
  }, [aiThinking, matchState, aiDelayMs]);

  const handleStartMatch = () => {
    invalidatePendingAi();
    setPendingConfirmation(null);
    dispatch({ type: "start-match", mode: selectedMode });
    setHasStarted(true);
  };

  const handleSelectCell = (move: UltimateMove) => {
    if (pendingConfirmation || aiThinking || matchState.status !== "playing") {
      return;
    }
    dispatch({ type: "human-move", move });
  };

  const handleRestartRequest = () => {
    if (matchState.status === "playing" && matchState.moveCount > 0) {
      setPendingConfirmation({ type: "restart" });
      return;
    }
    invalidatePendingAi();
    setPendingConfirmation(null);
    dispatch({ type: "reset-match", mode: matchState.mode });
  };

  const handleModeSelectChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const nextMode = event.target.value as UltimateGameMode;
    if (nextMode === matchState.mode) {
      setPendingConfirmation(null);
      return;
    }

    if (matchState.status === "playing" && matchState.moveCount > 0) {
      setPendingConfirmation({ type: "change-mode", targetMode: nextMode });
      return;
    }

    invalidatePendingAi();
    setSelectedMode(nextMode);
    setPendingConfirmation(null);
    dispatch({ type: "reset-match", mode: nextMode });
  };

  const handleConfirmPending = () => {
    if (!pendingConfirmation) {
      return;
    }
    const targetMode =
      pendingConfirmation.type === "change-mode" ? pendingConfirmation.targetMode : matchState.mode;
    invalidatePendingAi();
    setSelectedMode(targetMode);
    setPendingConfirmation(null);
    dispatch({ type: "reset-match", mode: targetMode });
  };

  const handleNewMatch = () => {
    invalidatePendingAi();
    setPendingConfirmation(null);
    dispatch({ type: "reset-match", mode: matchState.mode });
  };

  const titleRow = (
    <FyugoTitleRow
      title="Ultimate Tic-Tac-Toe"
      subtitle="The Ultimate Strategy Challenge"
      instructions={<UltimateInstructions />}
    />
  );

  if (!hasStarted) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        {titleRow}

        <div className="mx-auto max-w-xl space-y-6 rounded-[var(--radius)] border border-brand-border bg-card p-5 sm:p-7">
          <p className="text-center text-sm leading-relaxed text-muted-foreground">
            Compete across nine interlocking 3×3 Tic-Tac-Toe boards. Every cell you claim routes the
            next turn to the corresponding board—line up three won micro boards to claim the match.
          </p>

          <div className="space-y-2.5">
            <p className="text-center font-mono text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Select Mode
            </p>

            <div
              role="radiogroup"
              aria-label="Playing mode"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              {MODE_OPTIONS.map((option) => {
                const isSelected = selectedMode === option.id;
                const Icon = option.id === "one-fyudee" ? Bot : Users;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedMode(option.id)}
                    className={cn(
                      "flex flex-col items-start gap-1.5 rounded-[var(--radius)] border p-4 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      isSelected
                        ? "border-2 border-primary bg-secondary/70 text-foreground"
                        : "border-border bg-background text-foreground hover:border-brand-border hover:bg-muted/50",
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-mono text-sm font-semibold">
                        <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
                        <span>{option.label}</span>
                      </span>
                      <span
                        className={cn(
                          "h-3 w-3 rounded-full border",
                          isSelected
                            ? "border-primary bg-primary"
                            : "border-muted-foreground/50 bg-transparent",
                        )}
                        aria-hidden="true"
                      />
                    </div>
                    <span className="text-xs text-muted-foreground">{option.description}</span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {option.id === "one-fyudee"
                        ? "X: You · O: Computer (2nd Fyudee)"
                        : "X: Fyudee 1 · O: Fyudee 2"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-center pt-1">
            <Button type="button" variant="primary" size="lg" onClick={handleStartMatch}>
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Go</span>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const { mode, currentPlayer, forcedBoardIndex, status, winner } = matchState;
  const selectValue =
    pendingConfirmation?.type === "change-mode" ? pendingConfirmation.targetMode : mode;
  const currentPlayerLabel = getPlayerIdentity(mode, currentPlayer);
  const destinationText =
    forcedBoardIndex !== null
      ? `Play in ${POSITION_LABELS[forcedBoardIndex]} board`
      : "Free choice: play in any open board";

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-3 py-6 sm:space-y-5 sm:px-6 sm:py-10">
      {titleRow}

      {/* Compact controls bar */}
      <div className="mx-auto flex w-full max-w-[34rem] flex-wrap items-center justify-between gap-2.5">
        <select
          aria-label="Playing mode"
          value={selectValue}
          onChange={handleModeSelectChange}
          className="h-9 min-w-0 flex-1 rounded-[var(--radius)] border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:max-w-xs"
        >
          {MODE_OPTIONS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.selectLabel}
            </option>
          ))}
        </select>

        <Button type="button" variant="secondary" size="sm" onClick={handleRestartRequest}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Restart</span>
        </Button>
      </div>

      {/* Confirmation dialog when discarding an active match */}
      {pendingConfirmation ? (
        <div
          role="alertdialog"
          aria-labelledby="uttt-confirm-heading"
          className="mx-auto flex w-full max-w-[34rem] flex-col gap-3 rounded-[var(--radius)] border border-warning bg-muted/60 p-3.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            <div>
              <p id="uttt-confirm-heading" className="text-xs font-semibold text-foreground">
                {pendingConfirmation.type === "change-mode"
                  ? `Switch to ${getModeLabel(pendingConfirmation.targetMode)}?`
                  : "Restart current match?"}
              </p>
              <p className="text-xs text-muted-foreground">
                Discard current board progress and start a fresh match?
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="primary" size="sm" onClick={handleConfirmPending}>
              Confirm
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPendingConfirmation(null)}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      {/* Player identities & active turn status */}
      <div className="mx-auto w-full max-w-[34rem] space-y-2.5 rounded-[var(--radius)] border border-border bg-card p-3 sm:p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone="neutral" className="font-mono">
            Mode: {getModeLabel(mode)}
          </Badge>

          {status === "playing" ? (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-2 text-xs font-medium text-foreground"
            >
              {aiThinking ? (
                <>
                  <Loader2
                    className="h-3.5 w-3.5 text-primary motion-safe:animate-spin"
                    aria-hidden="true"
                  />
                  <span>Computer is thinking (O)...</span>
                </>
              ) : (
                <>
                  <MarkGlyph mark={currentPlayer} className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    Turn: {currentPlayerLabel} ({currentPlayer})
                  </span>
                </>
              )}
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          {(["X", "O"] as const).map((mark) => {
            const isTurn = status === "playing" && currentPlayer === mark;
            const identity = getPlayerIdentity(mode, mark);
            return (
              <div
                key={mark}
                data-player-card={mark}
                data-active-turn={isTurn ? "true" : "false"}
                className={cn(
                  "flex items-center gap-2 rounded-[var(--radius)] border px-2.5 py-2 transition-colors duration-150",
                  isTurn
                    ? "border-primary bg-secondary/65 text-foreground"
                    : "border-border/70 bg-background/60 text-muted-foreground",
                )}
              >
                <MarkGlyph mark={mark} className="h-4 w-4 shrink-0" />
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{identity}</p>
                  <p className="font-mono text-[10px] text-muted-foreground">Mark {mark}</p>
                </div>
              </div>
            );
          })}
        </div>

        {status === "playing" && !aiThinking ? (
          <p className="text-center font-mono text-[11px] text-muted-foreground">
            {destinationText}
          </p>
        ) : null}
      </div>

      {/* End-of-match outcome banner */}
      {status === "won" && winner ? (
        <div
          role="status"
          aria-live="polite"
          className="mx-auto flex w-full max-w-[34rem] flex-col items-center gap-2.5 rounded-[var(--radius)] border border-success bg-secondary/50 p-4 text-center"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
            <span className="text-base font-semibold text-foreground">Match Won!</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-foreground">
            <span>Winner: {getPlayerIdentity(mode, winner)}</span>
            <Badge tone="success" className="font-mono">
              Mark: {winner}
            </Badge>
          </div>
          <Button type="button" variant="primary" size="sm" onClick={handleNewMatch}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Match</span>
          </Button>
        </div>
      ) : null}

      {status === "draw" ? (
        <div
          role="status"
          aria-live="polite"
          className="mx-auto flex w-full max-w-[34rem] flex-col items-center gap-2.5 rounded-[var(--radius)] border border-border bg-muted/50 p-4 text-center"
        >
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <span className="text-base font-semibold text-foreground">Match Draw!</span>
          </div>
          <p className="text-xs text-muted-foreground">
            All nine micro boards finished with no winning macro line.
          </p>
          <Button type="button" variant="primary" size="sm" onClick={handleNewMatch}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Match</span>
          </Button>
        </div>
      ) : null}

      {/* Main 3x3 macro board */}
      <UltimateBoard
        state={matchState}
        aiThinking={aiThinking}
        interactionLocked={pendingConfirmation !== null}
        onSelectCell={handleSelectCell}
      />
    </div>
  );
}
