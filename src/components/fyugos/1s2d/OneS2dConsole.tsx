"use client";

import { Popover } from "@base-ui/react/popover";
import { AlertTriangle, CheckCircle2, Eye, Flame, Info, RotateCcw } from "lucide-react";
import * as React from "react";
import { DecodingTrail } from "@/components/fyugos/1s2d/DecodingTrail";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ONES2D_DIFFICULTIES, getDifficultyConfig } from "@/lib/fyugos/1s2d/config";
import { normalizeGuessInput, validateGuess } from "@/lib/fyugos/1s2d/engine";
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

function EssentialRulesContent() {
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
  const [hasStarted, setHasStarted] = React.useState(false);
  const [infoOpen, setInfoOpen] = React.useState(false);
  const [roundState, dispatch] = React.useReducer(consoleReducer, null);
  const [boxChars, setBoxChars] = React.useState<string[]>(() => Array(4).fill(""));
  const [inputFeedback, setInputFeedback] = React.useState<string | null>(null);
  const boxRefs = React.useRef<Array<HTMLInputElement | null>>([]);

  React.useEffect(() => {
    establishIzuzuSession();
    dispatch({ type: "init", difficultyId: "easy" });
  }, []);

  const snapshot = React.useMemo(
    () => (roundState ? getPublicRoundSnapshot(roundState) : null),
    [roundState],
  );

  const handleStartGame = () => {
    setInfoOpen(false);
    setHasStarted(true);
    window.requestAnimationFrame(() => {
      boxRefs.current[0]?.focus();
    });
  };

  const resetDraftBoxes = (length: number) => {
    setBoxChars(Array(length).fill(""));
    setInputFeedback(null);
  };

  const submitSequence = (candidate: string, length: number) => {
    if (!snapshot) {
      return;
    }
    const validation = validateGuess(candidate, snapshot.difficulty.id);
    if (!validation.valid) {
      setInputFeedback(validation.message);
      return;
    }

    dispatch({ type: "submit-guess", rawGuess: validation.normalizedGuess });
    resetDraftBoxes(length);
    window.requestAnimationFrame(() => {
      boxRefs.current[0]?.focus();
    });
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
      submitSequence(nextChars.join(""), difficulty.length);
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
      submitSequence(validation.normalizedGuess, snapshot.difficulty.length);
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
      resetDraftBoxes(getDifficultyConfig(nextDifficulty).length);
    }
  };

  const handleRestart = () => {
    if (!snapshot) {
      return;
    }
    const willResetImmediately = snapshot.status !== "playing" || snapshot.attemptCount === 0;
    dispatch({ type: "request-new-round" });
    if (willResetImmediately) {
      resetDraftBoxes(snapshot.difficulty.length);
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
    resetDraftBoxes(getDifficultyConfig(targetDifficulty).length);
    window.requestAnimationFrame(() => {
      boxRefs.current[0]?.focus();
    });
  };

  const handleScrollToHistory = () => {
    const historyEl = document.getElementById("ones2d-attempts-history");
    if (historyEl && typeof historyEl.scrollIntoView === "function") {
      historyEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const titleRow = (
    <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
      <div>
        <h1 className="font-mono text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          1s2d
        </h1>
        <p className="text-sm text-muted-foreground">Decode the Code</p>
      </div>

      <Popover.Root open={infoOpen} onOpenChange={setInfoOpen}>
        <Popover.Trigger
          aria-label="Instructions"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius)] border border-border bg-background text-foreground transition-colors duration-150 hover:border-brand-border hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Info className="h-4 w-4" aria-hidden="true" />
        </Popover.Trigger>

        <Popover.Portal>
          <Popover.Positioner side="bottom" align="end" sideOffset={8} className="z-50">
            <Popover.Popup className="w-72 rounded-[var(--radius)] border border-brand-border bg-popover p-4 text-popover-foreground shadow-lg sm:w-80">
              <Popover.Title className="mb-2 text-xs font-semibold tracking-wider text-foreground uppercase">
                How to Play
              </Popover.Title>
              <EssentialRulesContent />
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );

  if (!snapshot) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
        {titleRow}
        <p className="py-12 text-center font-mono text-sm text-muted-foreground">
          Initializing 1s2d...
        </p>
      </div>
    );
  }

  if (!hasStarted) {
    return (
      <div className="mx-auto max-w-xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        {titleRow}

        <div className="space-y-6 rounded-[var(--radius)] border border-border bg-card p-6">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-foreground">Rules</h2>
            <p className="text-xs text-muted-foreground">
              Review the essentials and press Go when ready.
            </p>
          </div>

          <EssentialRulesContent />

          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={handleStartGame}
            className="w-full"
          >
            Go
          </Button>
        </div>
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

  return (
    <div className="mx-auto max-w-xl space-y-5 px-4 py-8 sm:px-6 sm:py-12">
      {/* Row 1 — Title row */}
      {titleRow}

      {/* Row 2 — Mode selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-2.5">
          <label
            htmlFor="ones2d-mode-select"
            className="shrink-0 text-sm font-medium text-foreground"
          >
            Mode:
          </label>
          <select
            id="ones2d-mode-select"
            value={selectValue}
            onChange={handleModeChange}
            className={cn(
              "h-9 w-full rounded-[var(--radius)] border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              difficulty.isGodMode ? "border-brand-border" : "border-input",
            )}
          >
            {ONES2D_DIFFICULTIES.map((mode) => (
              <option key={mode.id} value={mode.id}>
                {mode.optionLabel}
              </option>
            ))}
          </select>
        </div>

        {difficulty.isGodMode ? (
          <span className="inline-flex items-center gap-1 rounded-[var(--radius)] border border-brand-border bg-accent px-2 py-1 font-mono text-[11px] font-semibold text-accent-foreground">
            <Flame className="h-3 w-3" aria-hidden="true" />
            <span>A–Z</span>
          </span>
        ) : null}
      </div>

      {/* Row 3 — Game controls */}
      <div className="flex items-center justify-between gap-2 border-y border-border py-2.5">
        <button
          type="button"
          onClick={handleScrollToHistory}
          className="inline-flex h-8 items-center rounded-[var(--radius)] px-2 font-mono text-xs text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Attempts: {attemptCount}
        </button>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!isPlaying}
            onClick={() => dispatch({ type: "reveal-secret" })}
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
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            <div>
              <p id="confirm-reset-heading" className="text-xs font-semibold text-foreground">
                {pendingConfirmation.type === "change-difficulty"
                  ? `Switch to ${getDifficultyConfig(pendingConfirmation.targetDifficultyId).name}?`
                  : "Restart current round?"}
              </p>
              <p className="text-xs text-muted-foreground">
                Discard {attemptCount} {attemptCount === 1 ? "attempt" : "attempts"} and generate a
                new sequence?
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

      {/* Row 4 — Decode input */}
      <div className="space-y-3 py-2 text-center">
        <p className="font-mono text-xs font-medium tracking-wider text-muted-foreground uppercase">
          Decode
        </p>

        <div
          role="group"
          aria-label="Decode"
          className="flex flex-nowrap items-center justify-center gap-1.5 sm:gap-2.5"
        >
          {Array.from({ length: difficulty.length }, (_, index) => (
            <input
              key={`${difficulty.id}-box-${index}`}
              ref={(el) => {
                boxRefs.current[index] = el;
              }}
              type="text"
              inputMode={difficulty.characterKind === "digits" ? "numeric" : "text"}
              autoCapitalize={difficulty.characterKind === "alphabets" ? "characters" : "none"}
              autoComplete="off"
              spellCheck={false}
              maxLength={1}
              disabled={!isPlaying}
              value={boxChars[index] ?? ""}
              onChange={(event) => handleBoxChange(index, event.target.value)}
              onKeyDown={(event) => handleBoxKeyDown(index, event)}
              onPaste={handleBoxPaste}
              aria-label={`Decode character ${index + 1} of ${difficulty.length}`}
              className={cn(
                "h-11 w-9 shrink-0 rounded-[var(--radius)] border bg-card text-center font-mono text-base font-semibold text-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 sm:h-12 sm:w-12 sm:text-lg",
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

      {/* Victory or Revealed outcome */}
      {status === "won" && revealedSecret ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center gap-3 rounded-[var(--radius)] border border-brand-border bg-secondary/45 p-4 text-center"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
            <span className="text-sm font-semibold text-foreground">Code Decoded!</span>
            <Badge tone="success" className="font-mono">
              {difficulty.length}S 0D
            </Badge>
          </div>

          <div
            aria-label={`Revealed secret code ${revealedSecret}`}
            className="flex items-center justify-center gap-1.5"
          >
            {Array.from(revealedSecret).map((char, idx) => (
              <span
                key={`won-secret-${idx}`}
                className="inline-flex h-9 w-8 items-center justify-center rounded-[var(--radius)] border border-brand-border bg-accent font-mono text-sm font-semibold text-accent-foreground sm:h-10 sm:w-10"
              >
                {char}
              </span>
            ))}
          </div>

          <p className="font-mono text-xs text-muted-foreground">
            Solved in {attemptCount} {attemptCount === 1 ? "attempt" : "attempts"}
          </p>

          <Button type="button" variant="primary" size="sm" onClick={handleRestart}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Play Again</span>
          </Button>
        </div>
      ) : null}

      {status === "revealed" && revealedSecret ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center gap-3 rounded-[var(--radius)] border border-border bg-muted/40 p-4 text-center"
        >
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <span className="text-sm font-semibold text-foreground">Round Revealed</span>
          </div>

          <div
            aria-label={`Revealed secret code ${revealedSecret}`}
            className="flex items-center justify-center gap-1.5"
          >
            {Array.from(revealedSecret).map((char, idx) => (
              <span
                key={`revealed-secret-${idx}`}
                className="inline-flex h-9 w-8 items-center justify-center rounded-[var(--radius)] border border-brand-border bg-card font-mono text-sm font-semibold text-foreground sm:h-10 sm:w-10"
              >
                {char}
              </span>
            ))}
          </div>

          <Button type="button" variant="primary" size="sm" onClick={handleRestart}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Round</span>
          </Button>
        </div>
      ) : null}

      {/* Row 5 — Attempts history */}
      <DecodingTrail attempts={attempts} />
    </div>
  );
}
