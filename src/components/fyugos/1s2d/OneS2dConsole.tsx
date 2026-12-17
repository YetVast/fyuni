"use client";

import { AlertTriangle, CheckCircle2, Clock, Eye, RotateCcw } from "lucide-react";
import * as React from "react";
import { DecodingTrail } from "@/components/fyugos/1s2d/DecodingTrail";
import { useFyugoExitGuard } from "@/components/fyugos/FyugoExitGuard";
import { FyugoTitleRow } from "@/components/fyugos/FyugoTitleRow";
import { FyugoStatsPanel } from "@/components/fyugos/stats/FyugoStatsPanel";
import { PlayRecordingBadge } from "@/components/fyugos/stats/PlayRecordingBadge";
import { useFyugoPlayPersistence } from "@/components/fyugos/stats/useFyugoPlayPersistence";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ONES2D_DIFFICULTIES, getDifficultyConfig } from "@/lib/fyugos/1s2d/config";
import {
  formatElapsedTime,
  isWinningClue,
  normalizeGuessInput,
  scoreGuess,
  validateGuess,
} from "@/lib/fyugos/1s2d/engine";
import {
  createInitialRoundState,
  getPublicRoundSnapshot,
  oneS2dRoundReducer,
  type OneS2dRoundState,
} from "@/lib/fyugos/1s2d/game-state";
import type { OneS2dDifficultyId } from "@/lib/fyugos/1s2d/types";
import { establishIzuzuSession } from "@/lib/guest-session";
import { cn } from "@/lib/utils";

type ConsoleAction =
  | { type: "init"; difficultyId: OneS2dDifficultyId }
  | { type: "submit-guess"; rawGuess: string }
  | { type: "request-difficulty-change"; difficultyId: OneS2dDifficultyId }
  | { type: "request-new-round" }
  | { type: "reveal-secret" }
  | { type: "confirm-pending" }
  | { type: "cancel-pending" };

function consoleReducer(
  state: OneS2dRoundState | null,
  action: ConsoleAction,
): OneS2dRoundState | null {
  if (action.type === "init") {
    return createInitialRoundState(action.difficultyId);
  }
  if (!state) {
    return state;
  }
  return oneS2dRoundReducer(state, action);
}

function OneS2dInstructions() {
  return (
    <div className="space-y-2.5 text-xs leading-relaxed text-muted-foreground">
      <ul className="space-y-1.5 text-foreground">
        <li>A secret sequence with unique characters is generated.</li>
        <li>Enter characters in the boxes to decode it.</li>
        <li>
          <span className="font-mono font-semibold text-success">S (Spot-on):</span> correct
          character in the correct position.
        </li>
        <li>
          <span className="font-mono font-semibold text-warning">D (Displaced):</span> correct
          character in the wrong position.
        </li>
        <li>Decode the complete sequence to win.</li>
      </ul>
      <p className="rounded-[var(--radius)] border border-border bg-muted/40 px-2.5 py-1.5 font-mono text-[11px] text-foreground">
        Example: 5234 vs 4631 → 1 S, 1 D
      </p>
    </div>
  );
}

export function OneS2dConsole() {
  const persistence = useFyugoPlayPersistence("1s2d");
  const { authMode, startRoundSession, submitCompletedRound } = persistence;

  const [roundState, dispatch] = React.useReducer(consoleReducer, null);
  const [roundSeq, setRoundSeq] = React.useState(1);
  const [boxChars, setBoxChars] = React.useState<string[]>(() => Array(4).fill(""));
  const [inputFeedback, setInputFeedback] = React.useState<string | null>(null);
  const [timerRunning, setTimerRunning] = React.useState(false);
  const [elapsedSeconds, setElapsedSeconds] = React.useState(0);
  const boxRefs = React.useRef<Array<HTMLInputElement | null>>([]);
  const roundKey = `1s2d-${roundSeq}`;

  useFyugoExitGuard(roundState?.status === "playing");

  React.useEffect(() => {
    dispatch({ type: "init", difficultyId: "easy" });
  }, []);

  React.useEffect(() => {
    if (authMode === "guest") {
      establishIzuzuSession();
    }
  }, [authMode]);

  React.useEffect(() => {
    if (authMode === "authenticated" && roundState?.status === "playing") {
      void startRoundSession(roundKey);
    }
  }, [authMode, roundKey, roundState?.status, startRoundSession]);

  React.useEffect(() => {
    if (!roundState || (roundState.status !== "won" && roundState.status !== "revealed")) {
      return;
    }
    if (authMode !== "authenticated") {
      return;
    }

    const config = getDifficultyConfig(roundState.difficultyId);
    const chronologicalAttempts = [...roundState.historyAttempts].reverse().map((attempt) => ({
      attemptNumber: attempt.attemptNumber,
      guess: attempt.guess,
      spotOn: attempt.clue.spotOn,
      displaced: attempt.clue.displaced,
      result: `${attempt.clue.spotOn}S${attempt.clue.displaced}D`,
    }));

    if (roundState.status === "won") {
      chronologicalAttempts.push({
        attemptNumber: roundState.attemptCount,
        guess: roundState.secretCode,
        spotOn: config.length,
        displaced: 0,
        result: `${config.length}S0D`,
      });
    }

    void submitCompletedRound(roundKey, {
      difficultyId: roundState.difficultyId,
      status: roundState.status,
      timeTaken: elapsedSeconds,
      revealedSecret: roundState.secretCode,
      attempts: chronologicalAttempts,
    });
  }, [authMode, elapsedSeconds, roundKey, roundState, submitCompletedRound]);

  React.useEffect(() => {
    if (!timerRunning || persistence.view !== "game") {
      return;
    }

    const intervalId = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => {
      window.clearInterval(intervalId);
    };
  }, [timerRunning, persistence.view]);

  const snapshot = React.useMemo(
    () => (roundState ? getPublicRoundSnapshot(roundState) : null),
    [roundState],
  );

  const resetDraftAndTimer = (length: number) => {
    setBoxChars(Array(length).fill(""));
    setInputFeedback(null);
    setTimerRunning(false);
    setElapsedSeconds(0);
  };

  const resetDraftOnly = (length: number) => {
    setBoxChars(Array(length).fill(""));
    setInputFeedback(null);
  };

  const submitSequence = (candidate: string) => {
    if (!roundState || roundState.status !== "playing") {
      return;
    }

    const validation = validateGuess(candidate, roundState.difficultyId);
    if (!validation.valid) {
      setInputFeedback(validation.message);
      return;
    }

    const config = getDifficultyConfig(roundState.difficultyId);
    const clue = scoreGuess(roundState.secretCode, validation.normalizedGuess);
    const willWin = isWinningClue(clue, config.length);

    if (willWin) {
      setTimerRunning(false);
    } else if (!timerRunning) {
      setTimerRunning(true);
    }

    dispatch({ type: "submit-guess", rawGuess: validation.normalizedGuess });
    resetDraftOnly(config.length);

    if (!willWin) {
      window.requestAnimationFrame(() => {
        boxRefs.current[0]?.focus();
      });
    }
  };

  const handleBoxChange = (index: number, rawValue: string) => {
    if (!snapshot || snapshot.status !== "playing") {
      return;
    }

    const { difficulty } = snapshot;
    const normalized = normalizeGuessInput(rawValue, difficulty.id);

    if (normalized === "") {
      setBoxChars((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      setInputFeedback(null);
      return;
    }

    const char = normalized.slice(-1);
    const charPattern = difficulty.characterKind === "alphabets" ? /^[A-Z]$/ : /^[0-9]$/;
    if (!charPattern.test(char)) {
      setInputFeedback(
        difficulty.characterKind === "alphabets" ? "Letters A–Z only." : "Digits 0–9 only.",
      );
      return;
    }

    const isDuplicate = boxChars.some((existing, idx) => idx !== index && existing === char);
    if (isDuplicate) {
      setInputFeedback("Repeated characters are not allowed.");
      return;
    }

    const nextChars = [...boxChars];
    nextChars[index] = char;
    setInputFeedback(null);

    if (nextChars.every((value) => value.length === 1)) {
      submitSequence(nextChars.join(""));
      return;
    }

    setBoxChars(nextChars);

    const nextEmptyAfter = nextChars.findIndex((value, idx) => idx > index && value === "");
    const firstEmpty = nextChars.findIndex((value) => value === "");
    const targetIndex = nextEmptyAfter !== -1 ? nextEmptyAfter : firstEmpty;
    if (targetIndex !== -1) {
      boxRefs.current[targetIndex]?.focus();
    }
  };

  const handleBoxKeyDown = (index: number, event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!snapshot || snapshot.status !== "playing") {
      return;
    }

    if (event.key === "Backspace") {
      if (boxChars[index]) {
        event.preventDefault();
        const nextChars = [...boxChars];
        nextChars[index] = "";
        setBoxChars(nextChars);
        setInputFeedback(null);
      } else if (index > 0) {
        event.preventDefault();
        const nextChars = [...boxChars];
        nextChars[index - 1] = "";
        setBoxChars(nextChars);
        setInputFeedback(null);
        boxRefs.current[index - 1]?.focus();
      }
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      boxRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < snapshot.difficulty.length - 1) {
      event.preventDefault();
      boxRefs.current[index + 1]?.focus();
    }
  };

  const handleBoxPaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    if (!snapshot || snapshot.status !== "playing") {
      return;
    }
    const pasted = normalizeGuessInput(event.clipboardData.getData("text"), snapshot.difficulty.id);
    if (pasted.length <= 1) {
      return;
    }

    event.preventDefault();
    const validation = validateGuess(pasted, snapshot.difficulty.id);
    if (validation.valid) {
      submitSequence(validation.normalizedGuess);
      return;
    }
    setInputFeedback(validation.message);
  };

  const handleModeChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    if (!snapshot) {
      return;
    }
    const nextDifficulty = event.target.value as OneS2dDifficultyId;
    const willResetImmediately =
      snapshot.difficulty.id !== nextDifficulty &&
      (snapshot.status !== "playing" || snapshot.attemptCount === 0);

    dispatch({ type: "request-difficulty-change", difficultyId: nextDifficulty });
    if (willResetImmediately) {
      setRoundSeq((prev) => prev + 1);
      resetDraftAndTimer(getDifficultyConfig(nextDifficulty).length);
    }
  };

  const handleReveal = () => {
    if (!snapshot || snapshot.status !== "playing") {
      return;
    }
    setTimerRunning(false);
    dispatch({ type: "reveal-secret" });
  };

  const handleRestart = () => {
    if (!snapshot) {
      return;
    }
    const willResetImmediately = snapshot.status !== "playing" || snapshot.attemptCount === 0;
    dispatch({ type: "request-new-round" });
    if (willResetImmediately) {
      setRoundSeq((prev) => prev + 1);
      resetDraftAndTimer(snapshot.difficulty.length);
      window.requestAnimationFrame(() => {
        boxRefs.current[0]?.focus();
      });
    }
  };

  const handleConfirmPending = () => {
    if (!snapshot?.pendingConfirmation) {
      return;
    }
    const targetDifficulty =
      snapshot.pendingConfirmation.type === "change-difficulty"
        ? snapshot.pendingConfirmation.targetDifficultyId
        : snapshot.difficulty.id;
    dispatch({ type: "confirm-pending" });
    setRoundSeq((prev) => prev + 1);
    resetDraftAndTimer(getDifficultyConfig(targetDifficulty).length);
    window.requestAnimationFrame(() => {
      boxRefs.current[0]?.focus();
    });
  };

  const titleRow = (
    <FyugoTitleRow
      title="1s2d"
      subtitle="Decode the Code"
      instructions={<OneS2dInstructions />}
      statsActive={persistence.view !== "game"}
      onToggleStats={persistence.toggleStats}
    />
  );

  const statsPanel =
    persistence.view !== "game" ? (
      <FyugoStatsPanel
        fyugoId="1s2d"
        fyugoTitle="1s2d"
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
        onBackToGame={persistence.openGame}
        onRetryStats={persistence.retryStats}
        onOpenHistory={persistence.openHistory}
        onCloseHistory={persistence.closeHistory}
        onLoadMoreHistory={persistence.loadMoreHistory}
        onRetryHistory={persistence.retryHistory}
        onSignIn={() => persistence.signIn()}
      />
    ) : null;

  if (!snapshot) {
    return (
      <div className="mx-auto max-w-xl space-y-5 px-4 py-8 sm:px-6 sm:py-12">
        {titleRow}
        {statsPanel ?? (
          <p className="py-12 text-center font-mono text-sm text-muted-foreground">
            Initializing 1s2d...
          </p>
        )}
      </div>
    );
  }

  const { difficulty, attempts, attemptCount, status, revealedSecret, pendingConfirmation } =
    snapshot;
  const isPlaying = status === "playing";
  const selectValue =
    pendingConfirmation?.type === "change-difficulty"
      ? pendingConfirmation.targetDifficultyId
      : difficulty.id;
  const formattedTime = formatElapsedTime(elapsedSeconds);

  return (
    <div className="mx-auto max-w-xl space-y-5 px-4 py-8 sm:px-6 sm:py-12">
      {/* Standardized Title Row */}
      {titleRow}

      {statsPanel ?? (
        <div data-testid="ones2d-gameplay-view" className="space-y-5">
          {/* Row 1 — Difficulty and controls */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <select
              aria-label="Difficulty"
              value={selectValue}
              onChange={handleModeChange}
              className={cn(
                "h-9 min-w-0 flex-1 rounded-[var(--radius)] border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:max-w-xs",
                difficulty.isGodMode ? "border-brand-border" : "border-input",
              )}
            >
              {ONES2D_DIFFICULTIES.map((mode) => (
                <option key={mode.id} value={mode.id}>
                  {mode.optionLabel}
                </option>
              ))}
            </select>

            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={!isPlaying}
                onClick={handleReveal}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reveal</span>
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={handleRestart}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Restart</span>
              </Button>
            </div>
          </div>

          {pendingConfirmation ? (
            <div
              role="alertdialog"
              aria-labelledby="confirm-reset-heading"
              className="flex flex-col gap-3 rounded-[var(--radius)] border border-warning bg-muted/60 p-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                  aria-hidden="true"
                />
                <div>
                  <p id="confirm-reset-heading" className="text-xs font-semibold text-foreground">
                    {pendingConfirmation.type === "change-difficulty"
                      ? `Switch to ${getDifficultyConfig(pendingConfirmation.targetDifficultyId).name}?`
                      : "Restart current round?"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Discard {attemptCount} {attemptCount === 1 ? "attempt" : "attempts"} and
                    generate a new sequence?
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
                  onClick={() => dispatch({ type: "cancel-pending" })}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : null}

          {/* Row 2 — Timer */}
          <div className="flex items-center justify-center">
            <span className="inline-flex items-center gap-1.5 font-mono text-sm font-medium text-muted-foreground tabular-nums">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Time: {formattedTime}</span>
            </span>
          </div>

          {/* Row 3 — Decode input (or Success / Revealed outcome) */}
          {isPlaying ? (
            <div className="space-y-3 py-1 text-center">
              <p className="font-mono text-xs font-medium tracking-wider text-muted-foreground uppercase">
                Decode
              </p>

              <div
                role="group"
                aria-label="Decode"
                className="flex flex-nowrap items-center justify-center gap-1 sm:gap-2.5"
              >
                {Array.from({ length: difficulty.length }, (_, index) => (
                  <input
                    key={`${difficulty.id}-box-${index}`}
                    ref={(el) => {
                      boxRefs.current[index] = el;
                    }}
                    type="text"
                    inputMode={difficulty.characterKind === "digits" ? "numeric" : "text"}
                    autoCapitalize={
                      difficulty.characterKind === "alphabets" ? "characters" : "none"
                    }
                    autoComplete="off"
                    spellCheck={false}
                    maxLength={1}
                    value={boxChars[index] ?? ""}
                    onChange={(event) => handleBoxChange(index, event.target.value)}
                    onKeyDown={(event) => handleBoxKeyDown(index, event)}
                    onPaste={handleBoxPaste}
                    aria-label={`Decode character ${index + 1} of ${difficulty.length}`}
                    className={cn(
                      "h-11 w-9 shrink-0 rounded-[var(--radius)] border bg-card text-center font-mono text-base font-semibold text-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-12 sm:w-12 sm:text-lg",
                      boxChars[index] ? "border-brand-border" : "border-input",
                    )}
                  />
                ))}
              </div>

              {inputFeedback || snapshot.lastRejection ? (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {inputFeedback ?? snapshot.lastRejection}
                </p>
              ) : null}
            </div>
          ) : null}

          {status === "won" && revealedSecret ? (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-col items-center gap-3 rounded-[var(--radius)] border border-brand-border bg-secondary/45 p-5 text-center"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                <span className="text-base font-semibold text-foreground">Code Decoded!</span>
                <Badge tone="success" className="font-mono">
                  {difficulty.length}S 0D
                </Badge>
              </div>

              <div
                aria-label={`Decoded secret sequence ${revealedSecret}`}
                className="flex flex-nowrap items-center justify-center gap-1 sm:gap-2"
              >
                {Array.from(revealedSecret).map((char, idx) => (
                  <span
                    key={`won-secret-${idx}`}
                    className="inline-flex h-10 w-9 shrink-0 items-center justify-center rounded-[var(--radius)] border border-transparent bg-success font-mono text-base font-semibold text-success-foreground sm:h-11 sm:w-11"
                  >
                    {char}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 font-mono text-xs text-muted-foreground">
                <span>
                  Solved in {attemptCount} {attemptCount === 1 ? "attempt" : "attempts"}
                </span>
                <span aria-hidden="true">·</span>
                <span>Time: {formattedTime}</span>
              </div>

              <PlayRecordingBadge
                authMode={persistence.authMode}
                recordingState={persistence.recordingState}
              />

              <Button type="button" variant="primary" size="sm" onClick={handleRestart}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Go Again</span>
              </Button>
            </div>
          ) : null}

          {status === "revealed" && revealedSecret ? (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-col items-center gap-3 rounded-[var(--radius)] border border-border bg-muted/40 p-5 text-center"
            >
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <span className="text-base font-semibold text-foreground">Round Revealed</span>
              </div>

              <div
                aria-label={`Revealed secret sequence ${revealedSecret}`}
                className="flex flex-nowrap items-center justify-center gap-1 sm:gap-2"
              >
                {Array.from(revealedSecret).map((char, idx) => (
                  <span
                    key={`revealed-secret-${idx}`}
                    className="inline-flex h-10 w-9 shrink-0 items-center justify-center rounded-[var(--radius)] border border-brand-border bg-card font-mono text-base font-semibold text-foreground sm:h-11 sm:w-11"
                  >
                    {char}
                  </span>
                ))}
              </div>

              <PlayRecordingBadge
                authMode={persistence.authMode}
                recordingState={persistence.recordingState}
              />

              <Button type="button" variant="primary" size="sm" onClick={handleRestart}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New Round</span>
              </Button>
            </div>
          ) : null}

          {/* Row 4 — Attempts history (unsuccessful attempts only, newest first) */}
          <DecodingTrail attempts={attempts} />
        </div>
      )}
    </div>
  );
}
