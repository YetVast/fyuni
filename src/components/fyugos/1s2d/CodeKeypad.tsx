"use client";

import { Delete, Eraser } from "lucide-react";
import type { OneS2dDifficultyConfig } from "@/lib/fyugos/1s2d/types";
import { cn } from "@/lib/utils";

export interface CodeKeypadProps {
  difficulty: OneS2dDifficultyConfig;
  currentValue: string;
  disabled?: boolean;
  onAppendCharacter: (char: string) => void;
  onBackspace: () => void;
  onClear: () => void;
}

export function CodeKeypad({
  difficulty,
  currentValue,
  disabled = false,
  onAppendCharacter,
  onBackspace,
  onClear,
}: CodeKeypadProps) {
  const usedChars = new Set(currentValue.toUpperCase());
  const isFull = currentValue.length >= difficulty.length;
  const keys = Array.from(difficulty.charset);

  return (
    <div className="space-y-2.5 rounded-[var(--radius)] border border-border bg-muted/25 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-medium text-muted-foreground uppercase">
          {difficulty.characterKind === "alphabets"
            ? "Alphabet Keypad (A–Z)"
            : "Digit Keypad (0–9)"}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={disabled || currentValue.length === 0}
            onClick={onBackspace}
            aria-label="Remove last character"
            className="inline-flex h-8 items-center gap-1 rounded-[var(--radius)] border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors duration-200 hover:bg-muted disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Delete className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </button>
          <button
            type="button"
            disabled={disabled || currentValue.length === 0}
            onClick={onClear}
            aria-label="Clear guess input"
            className="inline-flex h-8 items-center gap-1 rounded-[var(--radius)] border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors duration-200 hover:bg-muted disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      <div
        className={cn(
          "grid gap-1.5",
          difficulty.characterKind === "alphabets"
            ? "grid-cols-7 sm:grid-cols-9"
            : "grid-cols-5 sm:grid-cols-10",
        )}
      >
        {keys.map((keyChar) => {
          const alreadyUsed = usedChars.has(keyChar);
          return (
            <button
              key={keyChar}
              type="button"
              disabled={disabled || isFull || alreadyUsed}
              onClick={() => onAppendCharacter(keyChar)}
              className={cn(
                "inline-flex h-10 items-center justify-center rounded-[var(--radius)] border font-mono text-sm font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                alreadyUsed
                  ? "border-brand-border bg-primary/15 text-primary opacity-55"
                  : "border-border bg-background text-foreground hover:border-brand-border hover:bg-muted disabled:pointer-events-none disabled:opacity-45",
              )}
            >
              {keyChar}
            </button>
          );
        })}
      </div>
    </div>
  );
}
