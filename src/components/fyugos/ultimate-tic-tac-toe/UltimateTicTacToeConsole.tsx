"use client";

import { Dialog } from "@base-ui/react/dialog";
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
import { useFyugoExitGuard } from "@/components/fyugos/FyugoExitGuard";
import { FyugoTitleRow } from "@/components/fyugos/FyugoTitleRow";
import { FyugoStatsPanel } from "@/components/fyugos/stats/FyugoStatsPanel";
import { PlayRecordingBadge } from "@/components/fyugos/stats/PlayRecordingBadge";
import {
  useFyugoPlayPersistence,
  type PlayRecordingState,
} from "@/components/fyugos/stats/useFyugoPlayPersistence";
import { MarkGlyph } from "@/components/fyugos/ultimate-tic-tac-toe/MarkGlyph";
import { UltimateBoard } from "@/components/fyugos/ultimate-tic-tac-toe/UltimateBoard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { adaptUltimateHistoryRecord } from "@/lib/fyudee-stats/history-adapters";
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
import type { PlayerAuthMode } from "@/types/auth";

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

interface FyudeeNames {
  X: string;
  O: string;
}

const DEFAULT_TWO_FYUDEE_NAMES: FyudeeNames = {
  X: "Fyudee 1",
  O: "Fyudee 2",
};

const MAX_FYUDEE_NAME_LENGTH = 24;

function validateFyudeeNames(
  firstRaw: string,
  secondRaw: string,
): {
  error: string | null;
  names: FyudeeNames | null;
} {
  const first = firstRaw.trim();
  const second = secondRaw.trim();

  if (!first || !second) {
    return {
      error: "Please enter names for both Fyudee 1 and Fyudee 2.",
      names: null,
    };
  }

  if (first.length > MAX_FYUDEE_NAME_LENGTH || second.length > MAX_FYUDEE_NAME_LENGTH) {
    return {
      error: `Each Fyudee name must be ${MAX_FYUDEE_NAME_LENGTH} characters or fewer.`,
      names: null,
    };
  }

  if (first.toLowerCase() === second.toLowerCase()) {
    return {
      error: "Use two distinct names so Fyudee X and Fyudee O stay clearly identifiable.",
      names: null,
    };
  }

  return {
    error: null,
    names: { X: first, O: second },
  };
}

function getPlayerIdentity(
  mode: UltimateGameMode,
  mark: PlayerMark,
  playerNames: FyudeeNames,
): string {
  if (mode === "one-fyudee") {
    return mark === "X" ? "You (Fyudee)" : "Computer (Second Fyudee)";
  }
  return playerNames[mark];
}

function getModeLabel(mode: UltimateGameMode): string {
  return mode === "one-fyudee" ? "1 Fyudee" : "2 Fyudees";
}

function formatDurationSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

interface UltimateMatchViewProps {
  readOnly?: boolean;
  matchState: UltimateMatchState;
  playerNames: FyudeeNames;
  selectValue: UltimateGameMode;
  aiThinking?: boolean;
  pendingConfirmation?: PendingConfirmation | null;
  timeTaken?: number;
  hasCellLevelBoard?: boolean;
  authMode?: PlayerAuthMode;
  recordingState?: PlayRecordingState;
  onModeSelectChange?: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  onRestartRequest?: () => void;
  onConfirmPending?: () => void;
  onCancelPending?: () => void;
  onNewMatch?: () => void;
  onSelectCell?: (move: UltimateMove) => void;
}

function UltimateMatchView({
  readOnly = false,
  matchState,
  playerNames,
  selectValue,
  aiThinking = false,
  pendingConfirmation = null,
  timeTaken,
  hasCellLevelBoard = true,
  authMode,
  recordingState,
  onModeSelectChange,
  onRestartRequest,
  onConfirmPending,
  onCancelPending,
  onNewMatch,
  onSelectCell,
}: UltimateMatchViewProps) {
  const { mode, currentPlayer, forcedBoardIndex, status, winner } = matchState;
  const currentPlayerLabel = getPlayerIdentity(mode, currentPlayer, playerNames);
  const destinationText =
    forcedBoardIndex !== null
      ? `Play in ${POSITION_LABELS[forcedBoardIndex]} board`
      : "Free choice: play in any open board";

  return (
    <div
      data-testid={readOnly ? "uttt-historical-view" : "uttt-gameplay-view"}
      data-readonly={readOnly ? "true" : undefined}
      className="space-y-4 sm:space-y-5"
    >
      {/* Compact controls bar */}
      <div className="mx-auto flex w-full max-w-[34rem] flex-wrap items-center justify-between gap-2.5">
        <select
          aria-label="Playing mode"
          disabled={readOnly}
          value={selectValue}
          onChange={readOnly ? undefined : onModeSelectChange}
          className="h-9 min-w-0 flex-1 rounded-[var(--radius)] border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-75 sm:max-w-xs"
        >
          {MODE_OPTIONS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.selectLabel}
            </option>
          ))}
        </select>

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
      </div>

      {/* Confirmation dialog when discarding an active match */}
      {!readOnly && pendingConfirmation ? (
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
            <Button type="button" variant="primary" size="sm" onClick={onConfirmPending}>
              Confirm
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={onCancelPending}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      {/* Player identities, current turn indicator & gameplay instructions */}
      <div className="mx-auto w-full max-w-[34rem] space-y-2.5 rounded-[var(--radius)] border border-border bg-card p-3 sm:p-3.5">
        <div className="grid grid-cols-2 gap-2 text-xs">
          {(["X", "O"] as const).map((mark) => {
            const isTurn = !readOnly && status === "playing" && currentPlayer === mark;
            const identity = readOnly
              ? playerNames[mark]
              : getPlayerIdentity(mode, mark, playerNames);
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
                  <p className="font-mono text-[10px] text-muted-foreground">Fyudee {mark}</p>
                </div>
              </div>
            );
          })}
        </div>

        {readOnly ? (
          <div className="flex flex-wrap items-center justify-center gap-2 border-t border-border/60 pt-2 font-mono text-[11px] text-muted-foreground">
            <span>{matchState.moveCount} moves</span>
            {timeTaken !== undefined ? (
              <>
                <span aria-hidden="true">·</span>
                <span>Time: {formatDurationSeconds(timeTaken)}</span>
              </>
            ) : null}
          </div>
        ) : null}

        {!readOnly && status === "playing" ? (
          <div
            role="status"
            aria-live="polite"
            data-testid="uttt-turn-indicator"
            className="flex items-center justify-center gap-2 border-t border-border/60 pt-2 text-xs font-medium text-foreground"
          >
            {aiThinking ? (
              <>
                <Loader2
                  className="h-3.5 w-3.5 text-primary motion-safe:animate-spin"
                  aria-hidden="true"
                />
                <span>Computer (Second Fyudee) is thinking — Fyudee O&apos;s Turn</span>
              </>
            ) : (
              <>
                <MarkGlyph mark={currentPlayer} className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {currentPlayerLabel} — Fyudee {currentPlayer}&apos;s Turn
                </span>
              </>
            )}
          </div>
        ) : null}

        {!readOnly && status === "playing" && !aiThinking ? (
          <p
            data-testid="uttt-destination-instruction"
            className="text-center font-mono text-[11px] text-muted-foreground"
          >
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
            <span>
              Winner:{" "}
              {readOnly ? playerNames[winner] : getPlayerIdentity(mode, winner, playerNames)}
            </span>
            <Badge tone="success" className="font-mono">
              Fyudee {winner}
            </Badge>
          </div>
          {!readOnly && authMode && recordingState ? (
            <PlayRecordingBadge authMode={authMode} recordingState={recordingState} />
          ) : null}
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={readOnly}
            onClick={readOnly ? undefined : onNewMatch}
          >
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
          {!readOnly && authMode && recordingState ? (
            <PlayRecordingBadge authMode={authMode} recordingState={recordingState} />
          ) : null}
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={readOnly}
            onClick={readOnly ? undefined : onNewMatch}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Match</span>
          </Button>
        </div>
      ) : null}

      {readOnly && !hasCellLevelBoard ? (
        <p className="mx-auto max-w-[34rem] text-center font-mono text-[11px] text-muted-foreground">
          Final micro-board outcomes restored from v1.0.0 match summary.
        </p>
      ) : null}

      {/* Main 3x3 macro board */}
      <UltimateBoard
        state={matchState}
        aiThinking={readOnly ? false : aiThinking}
        interactionLocked={readOnly || pendingConfirmation !== null}
        onSelectCell={readOnly || !onSelectCell ? () => {} : onSelectCell}
      />
    </div>
  );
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
  const persistence = useFyugoPlayPersistence("ultimate-tic-tac-toe");
  const { authMode, startRoundSession, submitCompletedRound } = persistence;

  const [selectedMode, setSelectedMode] = React.useState<UltimateGameMode>(
    initialMatchState?.mode ?? "one-fyudee",
  );
  const [hasStarted, setHasStarted] = React.useState(initialStarted);
  const [roundSeq, setRoundSeq] = React.useState(1);
  const [playerNames, setPlayerNames] = React.useState<FyudeeNames>(DEFAULT_TWO_FYUDEE_NAMES);
  const [showNamesModal, setShowNamesModal] = React.useState(false);
  const [fyudee1Draft, setFyudee1Draft] = React.useState("");
  const [fyudee2Draft, setFyudee2Draft] = React.useState("");
  const [namesError, setNamesError] = React.useState<string | null>(null);
  const [matchState, dispatch] = React.useReducer(
    matchReducer,
    initialMatchState ?? createInitialMatchState("one-fyudee"),
  );
  const [pendingConfirmation, setPendingConfirmation] = React.useState<PendingConfirmation | null>(
    null,
  );
  const roundKey = `uttt-${roundSeq}`;

  useFyugoExitGuard(hasStarted && matchState.status === "playing");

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
    if (authMode === "guest") {
      establishIzuzuSession();
    }
  }, [authMode]);

  React.useEffect(() => {
    if (authMode === "authenticated" && hasStarted && matchState.status === "playing") {
      void startRoundSession(roundKey);
    }
  }, [authMode, hasStarted, matchState.status, roundKey, startRoundSession]);

  React.useEffect(() => {
    if (!hasStarted || (matchState.status !== "won" && matchState.status !== "draw")) {
      return;
    }
    if (authMode !== "authenticated") {
      return;
    }

    const resolvedNames = {
      X: getPlayerIdentity(matchState.mode, "X", playerNames),
      O: getPlayerIdentity(matchState.mode, "O", playerNames),
    };

    void submitCompletedRound(roundKey, {
      mode: matchState.mode,
      status: matchState.status,
      winner: matchState.winner,
      moveCount: matchState.moveCount,
      boards: matchState.boards,
      playerNames: resolvedNames,
      lastMove: matchState.lastMove,
    });
  }, [authMode, hasStarted, matchState, playerNames, roundKey, submitCompletedRound]);

  React.useEffect(() => {
    return () => {
      if (aiTimerRef.current !== null) {
        window.clearTimeout(aiTimerRef.current);
      }
    };
  }, []);

  React.useEffect(() => {
    if (!aiThinking || persistence.view !== "game") {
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
  }, [aiThinking, matchState, aiDelayMs, persistence.view]);

  const openNamesDialog = () => {
    setFyudee1Draft("");
    setFyudee2Draft("");
    setNamesError(null);
    setShowNamesModal(true);
  };

  const handleStartMatch = () => {
    if (selectedMode === "two-fyudees") {
      setPendingConfirmation(null);
      openNamesDialog();
      return;
    }

    invalidatePendingAi();
    setPendingConfirmation(null);
    setRoundSeq((prev) => prev + 1);
    dispatch({ type: "start-match", mode: "one-fyudee" });
    setHasStarted(true);
  };

  const handleNamesBack = () => {
    setShowNamesModal(false);
    setNamesError(null);
  };

  const handleNamesSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateFyudeeNames(fyudee1Draft, fyudee2Draft);
    if (!validation.names) {
      setNamesError(validation.error);
      return;
    }

    invalidatePendingAi();
    setPlayerNames(validation.names);
    setSelectedMode("two-fyudees");
    setPendingConfirmation(null);
    setNamesError(null);
    setShowNamesModal(false);
    setRoundSeq((prev) => prev + 1);
    dispatch({ type: "start-match", mode: "two-fyudees" });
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
    setRoundSeq((prev) => prev + 1);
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

    if (nextMode === "two-fyudees") {
      setPendingConfirmation(null);
      openNamesDialog();
      return;
    }

    invalidatePendingAi();
    setSelectedMode(nextMode);
    setPendingConfirmation(null);
    setRoundSeq((prev) => prev + 1);
    dispatch({ type: "reset-match", mode: nextMode });
  };

  const handleConfirmPending = () => {
    if (!pendingConfirmation) {
      return;
    }
    const targetMode =
      pendingConfirmation.type === "change-mode" ? pendingConfirmation.targetMode : matchState.mode;
    setPendingConfirmation(null);

    if (pendingConfirmation.type === "change-mode" && targetMode === "two-fyudees") {
      openNamesDialog();
      return;
    }

    invalidatePendingAi();
    setSelectedMode(targetMode);
    setRoundSeq((prev) => prev + 1);
    dispatch({ type: "reset-match", mode: targetMode });
  };

  const handleNewMatch = () => {
    invalidatePendingAi();
    setPendingConfirmation(null);
    setRoundSeq((prev) => prev + 1);
    dispatch({ type: "reset-match", mode: matchState.mode });
  };

  const titleRow = (
    <FyugoTitleRow
      title="Ultimate Tic-Tac-Toe"
      subtitle="The Ultimate Strategy Challenge"
      instructions={<UltimateInstructions />}
      statsActive={persistence.view !== "game"}
      onToggleStats={persistence.toggleStats}
    />
  );

  const statsPanel =
    persistence.view !== "game" ? (
      <FyugoStatsPanel
        fyugoId="ultimate-tic-tac-toe"
        fyugoTitle="Ultimate Tic-Tac-Toe"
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
          const model = adaptUltimateHistoryRecord(record);
          return (
            <UltimateMatchView
              readOnly
              matchState={model.matchState}
              playerNames={model.playerNames}
              selectValue={model.matchState.mode}
              timeTaken={model.timeTaken}
              hasCellLevelBoard={model.hasCellLevelBoard}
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

  const namesModal = (
    <Dialog.Root
      open={showNamesModal}
      onOpenChange={(open) => {
        if (!open) {
          handleNamesBack();
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm" />
        <Dialog.Popup
          aria-labelledby="meet-the-fyudees-title"
          aria-describedby="meet-the-fyudees-description"
          className="fixed top-1/2 left-1/2 z-50 w-[min(92vw,26rem)] -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius)] border border-brand-border bg-card p-5 shadow-2xl focus:outline-none sm:p-6"
        >
          <Dialog.Title
            id="meet-the-fyudees-title"
            className="text-base font-semibold text-foreground"
          >
            Meet the Fyudees
          </Dialog.Title>
          <Dialog.Description
            id="meet-the-fyudees-description"
            className="mt-1.5 text-sm leading-relaxed text-muted-foreground"
          >
            Enter names for both local players before starting the match.
          </Dialog.Description>

          <form onSubmit={handleNamesSubmit} noValidate className="mt-4 space-y-3.5">
            <div className="space-y-1.5">
              <label
                htmlFor="uttt-fyudee-1-name"
                className="flex items-center justify-between text-xs font-medium text-foreground"
              >
                <span>Fyudee 1 Name</span>
                <span className="font-mono text-[11px] text-muted-foreground">Fyudee X</span>
              </label>
              <input
                id="uttt-fyudee-1-name"
                name="fyudee1Name"
                type="text"
                autoComplete="off"
                value={fyudee1Draft}
                onChange={(event) => {
                  setFyudee1Draft(event.target.value);
                  if (namesError) {
                    setNamesError(null);
                  }
                }}
                placeholder="Enter Fyudee 1 name"
                required
                className="h-9 w-full rounded-[var(--radius)] border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="uttt-fyudee-2-name"
                className="flex items-center justify-between text-xs font-medium text-foreground"
              >
                <span>Fyudee 2 Name</span>
                <span className="font-mono text-[11px] text-muted-foreground">Fyudee O</span>
              </label>
              <input
                id="uttt-fyudee-2-name"
                name="fyudee2Name"
                type="text"
                autoComplete="off"
                value={fyudee2Draft}
                onChange={(event) => {
                  setFyudee2Draft(event.target.value);
                  if (namesError) {
                    setNamesError(null);
                  }
                }}
                placeholder="Enter Fyudee 2 name"
                required
                className="h-9 w-full rounded-[var(--radius)] border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
            </div>

            {namesError ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                {namesError}
              </p>
            ) : null}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={handleNamesBack}>
                Back
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Start Match
              </Button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );

  if (!hasStarted) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        {titleRow}

        {statsPanel ?? (
          <div
            data-testid="uttt-gameplay-view"
            className="mx-auto max-w-xl space-y-6 rounded-[var(--radius)] border border-brand-border bg-card p-5 sm:p-7"
          >
            <p className="text-center text-sm leading-relaxed text-muted-foreground">
              Compete across nine interlocking 3×3 Tic-Tac-Toe boards. Every cell you claim routes
              the next turn to the corresponding board—line up three won micro boards to claim the
              match.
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
        )}

        {namesModal}
      </div>
    );
  }

  const selectValue =
    pendingConfirmation?.type === "change-mode" ? pendingConfirmation.targetMode : matchState.mode;

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-3 py-6 sm:space-y-5 sm:px-6 sm:py-10">
      {titleRow}

      {statsPanel ?? (
        <UltimateMatchView
          matchState={matchState}
          playerNames={playerNames}
          selectValue={selectValue}
          aiThinking={aiThinking}
          pendingConfirmation={pendingConfirmation}
          authMode={persistence.authMode}
          recordingState={persistence.recordingState}
          onModeSelectChange={handleModeSelectChange}
          onRestartRequest={handleRestartRequest}
          onConfirmPending={handleConfirmPending}
          onCancelPending={() => setPendingConfirmation(null)}
          onNewMatch={handleNewMatch}
          onSelectCell={handleSelectCell}
        />
      )}

      {namesModal}
    </div>
  );
}
