"use client";

import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Flame,
  KeyRound,
  Lock,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { CodeKeypad } from "@/components/fyugos/1s2d/CodeKeypad";
import { DecodingTrail } from "@/components/fyugos/1s2d/DecodingTrail";
import { DifficultySelector } from "@/components/fyugos/1s2d/DifficultySelector";
import { IzuzuBadge } from "@/components/guest/IzuzuBadge";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getDifficultyConfig } from "@/lib/fyugos/1s2d/config";
import { validateGuess } from "@/lib/fyugos/1s2d/engine";
import {
  createInitialRoundState,
  getPublicRoundSnapshot,
  oneS2dRoundReducer,
  type OneS2dRoundState,
} from "@/lib/fyugos/1s2d/game-state";
import type { OneS2dDifficultyId } from "@/lib/fyugos/1s2d/types";
import { cn } from "@/lib/utils";

type ConsoleAction =
  | { type: "init"; difficultyId: OneS2dDifficultyId }
  | { type: "submit-guess"; rawGuess: string }
  | { type: "request-difficulty-change"; difficultyId: OneS2dDifficultyId }
  | { type: "request-new-round" }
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

export function OneS2dConsole() {
  const [roundState, dispatch] = React.useReducer(consoleReducer, null);
  const [draftInput, setDraftInput] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    dispatch({ type: "init", difficultyId: "easy" });
  }, []);

  const snapshot = React.useMemo(
    () => (roundState ? getPublicRoundSnapshot(roundState) : null),
    [roundState],
  );

  const liveValidation = React.useMemo(() => {
    if (!snapshot) {
      return null;
    }
    return validateGuess(draftInput, snapshot.difficulty.id);
  }, [draftInput, snapshot]);

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!snapshot) {
      return;
    }
    const nextRaw = event.target.value;
    const formatted =
      snapshot.difficulty.characterKind === "alphabets" ? nextRaw.toUpperCase() : nextRaw;
    setDraftInput(formatted);
  };

  const handleAppendCharacter = (char: string) => {
    if (!snapshot || snapshot.status !== "playing") {
      return;
    }
    setDraftInput((prev) => {
      if (prev.length >= snapshot.difficulty.length) {
        return prev;
      }
      return `${prev}${char}`;
    });
  };

  const handleBackspace = () => {
    setDraftInput((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setDraftInput("");
    inputRef.current?.focus();
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!snapshot || snapshot.status !== "playing") {
      return;
    }

    const validation = validateGuess(draftInput, snapshot.difficulty.id);
    dispatch({ type: "submit-guess", rawGuess: draftInput });

    if (validation.valid) {
      setDraftInput("");
      inputRef.current?.focus();
    }
  };

  const handleConfirmPending = () => {
    dispatch({ type: "confirm-pending" });
    setDraftInput("");
    inputRef.current?.focus();
  };

  const handleNewRoundAction = () => {
    const hadNoActiveProgress =
      !snapshot || snapshot.status === "won" || snapshot.attemptCount === 0;
    dispatch({ type: "request-new-round" });
    if (hadNoActiveProgress) {
      setDraftInput("");
      inputRef.current?.focus();
    }
  };

  const handleDifficultySelect = (difficultyId: OneS2dDifficultyId) => {
    const willResetImmediately =
      !snapshot ||
      (snapshot.difficulty.id !== difficultyId &&
        (snapshot.status === "won" || snapshot.attemptCount === 0));
    dispatch({ type: "request-difficulty-change", difficultyId });
    if (willResetImmediately) {
      setDraftInput("");
      inputRef.current?.focus();
    }
  };

  if (!snapshot) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-8">
        <div className="rounded-[var(--radius)] border border-border bg-card p-8 text-center">
          <p className="font-mono text-sm text-muted-foreground">Initializing 1s2d console...</p>
        </div>
      </div>
    );
  }

  const { difficulty, attempts, attemptCount, status, revealedSecret, pendingConfirmation } =
    snapshot;
  const isPlaying = status === "playing";
  const hasDraft = draftInput.trim().length > 0;
  const feedbackMessage =
    hasDraft && liveValidation && !liveValidation.valid
      ? liveValidation.message
      : snapshot.lastRejection;

  const canSubmit = Boolean(isPlaying && liveValidation?.valid);
  const slotCharacters = revealedSecret
    ? Array.from(revealedSecret)
    : Array.from({ length: difficulty.length }, () => "•");

  const draftSlotCharacters = Array.from(
    { length: difficulty.length },
    (_, index) => draftInput[index] ?? "",
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-8 sm:py-12">
      <div className="flex flex-col gap-4 rounded-[var(--radius)] border border-brand-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius)] border border-brand-border bg-primary text-primary-foreground">
            <KeyRound className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-mono text-2xl font-semibold tracking-tight text-foreground">
                1s2d
              </h1>
              <Badge tone="accent">GoLoc</Badge>
            </div>
            <p className="text-sm text-muted-foreground">Decode the Code</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <IzuzuBadge autoEstablish />
          <Link href="/games" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Exit Fyugo</span>
          </Link>
        </div>
      </div>

      <Card brandEmphasis={difficulty.isGodMode}>
        <CardHeader className="border-b border-border pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <CardTitle className="text-base">Code-Breaking Console</CardTitle>
              <p className="text-xs text-muted-foreground">
                Crack the hidden sequence of unique{" "}
                {difficulty.characterKind === "alphabets"
                  ? "uppercase letters (A–Z)"
                  : "digits (0–9, leading zero allowed)"}
                .
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-[var(--radius)] border border-border bg-muted px-2.5 py-1 font-mono text-xs text-foreground">
                Attempts: {attemptCount}
              </span>
              {isPlaying ? (
                <Button type="button" variant="secondary" size="sm" onClick={handleNewRoundAction}>
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Restart Round</span>
                </Button>
              ) : null}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          <DifficultySelector
            activeDifficultyId={difficulty.id}
            onSelect={handleDifficultySelect}
          />

          {pendingConfirmation ? (
            <div
              role="alertdialog"
              aria-labelledby="confirm-reset-heading"
              className="flex flex-col gap-3 rounded-[var(--radius)] border border-warning bg-muted/60 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                  aria-hidden="true"
                />
                <div>
                  <p id="confirm-reset-heading" className="text-sm font-semibold text-foreground">
                    {pendingConfirmation.type === "change-difficulty"
                      ? `Switch to ${getDifficultyConfig(pendingConfirmation.targetDifficultyId).name}?`
                      : "Start a new round?"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Your active round has {attemptCount}{" "}
                    {attemptCount === 1 ? "attempt" : "attempts"}. Confirming will discard the
                    current decoding trail and generate a fresh secret code.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="primary" size="sm" onClick={handleConfirmPending}>
                  Confirm New Round
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => dispatch({ type: "cancel-pending" })}
                >
                  Keep Active Round
                </Button>
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 rounded-[var(--radius)] border border-border bg-muted/25 p-4 md:grid-cols-12 md:items-center">
            <div className="space-y-2 md:col-span-6">
              <div className="flex items-center gap-2">
                {status === "won" ? (
                  <Sparkles className="h-4 w-4 text-success" aria-hidden="true" />
                ) : (
                  <Lock className="h-4 w-4 text-primary" aria-hidden="true" />
                )}
                <span className="font-mono text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  {status === "won" ? "Secret Code Revealed" : "Hidden Secret Code"}
                </span>
              </div>

              <div
                aria-label={
                  status === "won" && revealedSecret
                    ? `Revealed secret code ${revealedSecret}`
                    : `Hidden secret code with ${difficulty.length} characters`
                }
                className="flex flex-wrap items-center gap-2"
              >
                {slotCharacters.map((char, index) => (
                  <span
                    key={`secret-slot-${index}`}
                    className={cn(
                      "inline-flex h-11 w-10 items-center justify-center rounded-[var(--radius)] border font-mono text-lg font-semibold",
                      status === "won"
                        ? "border-brand-border bg-accent text-accent-foreground"
                        : "border-border bg-background text-muted-foreground",
                    )}
                  >
                    {char}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-muted-foreground md:col-span-6">
              <div className="flex items-center gap-2">
                <Badge tone="success" className="font-mono font-semibold">
                  S
                </Badge>
                <span>
                  <strong className="text-foreground">Spot-on:</strong> Right character in the exact
                  position.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="warning" className="font-mono font-semibold">
                  D
                </Badge>
                <span>
                  <strong className="text-foreground">Displaced:</strong> Right character in a
                  different position.
                </span>
              </div>
            </div>
          </div>

          {status === "won" && revealedSecret ? (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-col gap-4 rounded-[var(--radius)] border border-brand-border bg-secondary/45 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-foreground">Code Decoded!</h2>
                    <Badge tone="success" className="font-mono">
                      {difficulty.length}S 0D
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Secret code{" "}
                    <span className="font-mono font-semibold text-foreground">
                      {revealedSecret}
                    </span>{" "}
                    solved in{" "}
                    <span className="font-mono font-semibold text-foreground">{attemptCount}</span>{" "}
                    {attemptCount === 1 ? "attempt" : "attempts"}.
                  </p>
                </div>
              </div>

              <Button type="button" variant="primary" size="md" onClick={handleNewRoundAction}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>New Round</span>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="ones2d-guess-input" className="text-sm font-medium text-foreground">
                  Enter Guess ({difficulty.name} · {difficulty.description})
                </label>
                <span className="font-mono text-xs text-muted-foreground">
                  {draftInput.trim().length} / {difficulty.length}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2" aria-hidden="true">
                {draftSlotCharacters.map((char, index) => (
                  <div
                    key={`draft-slot-${index}`}
                    className={cn(
                      "flex h-11 w-10 items-center justify-center rounded-[var(--radius)] border font-mono text-base font-semibold transition-colors duration-150",
                      char
                        ? "border-brand-border bg-card text-foreground"
                        : "border-border bg-muted/40 text-muted-foreground",
                    )}
                  >
                    {char || "_"}
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <input
                  ref={inputRef}
                  id="ones2d-guess-input"
                  type="text"
                  inputMode={difficulty.characterKind === "digits" ? "numeric" : "text"}
                  autoCapitalize={difficulty.characterKind === "alphabets" ? "characters" : "none"}
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={difficulty.length}
                  value={draftInput}
                  onChange={handleInputChange}
                  placeholder={
                    difficulty.characterKind === "alphabets"
                      ? "e.g. ABCD"
                      : `e.g. ${"0123456".slice(0, difficulty.length)}`
                  }
                  aria-describedby="ones2d-input-feedback"
                  className="h-11 flex-1 rounded-[var(--radius)] border border-input bg-background px-3.5 font-mono text-base tracking-[0.2em] text-foreground placeholder:tracking-normal placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                />
                <Button
                  type="submit"
                  variant={difficulty.isGodMode ? "accent" : "primary"}
                  size="lg"
                  disabled={!canSubmit}
                  className="w-full sm:w-auto"
                >
                  {difficulty.isGodMode ? <Flame className="h-4 w-4" aria-hidden="true" /> : null}
                  <span>Decode</span>
                </Button>
              </div>

              <p
                id="ones2d-input-feedback"
                aria-live="polite"
                className={cn(
                  "min-h-5 text-xs",
                  feedbackMessage ? "font-medium text-destructive" : "text-muted-foreground",
                )}
              >
                {feedbackMessage ??
                  (difficulty.characterKind === "alphabets"
                    ? "Enter 4 unique English letters (A–Z). Lowercase converts automatically."
                    : `Enter ${difficulty.length} unique digits (0–9). Leading zero is allowed.`)}
              </p>

              <CodeKeypad
                difficulty={difficulty}
                currentValue={draftInput}
                disabled={!isPlaying}
                onAppendCharacter={handleAppendCharacter}
                onBackspace={handleBackspace}
                onClear={handleClear}
              />
            </form>
          )}

          <DecodingTrail attempts={attempts} />
        </CardContent>
      </Card>
    </div>
  );
}
