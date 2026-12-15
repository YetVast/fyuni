"use client";

import { Flame } from "lucide-react";
import { ONES2D_DIFFICULTIES } from "@/lib/fyugos/1s2d/config";
import type { OneS2dDifficultyId } from "@/lib/fyugos/1s2d/types";
import { cn } from "@/lib/utils";

export interface DifficultySelectorProps {
  activeDifficultyId: OneS2dDifficultyId;
  onSelect: (difficultyId: OneS2dDifficultyId) => void;
}

export function DifficultySelector({ activeDifficultyId, onSelect }: DifficultySelectorProps) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs font-medium tracking-wider text-muted-foreground uppercase">
          Difficulty Mode
        </span>
        {activeDifficultyId === "god" ? (
          <span className="inline-flex items-center gap-1 rounded-[var(--radius)] border border-brand-border bg-accent px-2 py-0.5 font-mono text-[11px] font-semibold text-accent-foreground">
            <Flame className="h-3 w-3" aria-hidden="true" />
            <span>GOD MODE ACTIVE · A–Z</span>
          </span>
        ) : null}
      </div>

      <div
        role="group"
        aria-label="Select 1s2d difficulty"
        className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5"
      >
        {ONES2D_DIFFICULTIES.map((mode) => {
          const isSelected = mode.id === activeDifficultyId;
          return (
            <button
              key={mode.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(mode.id)}
              className={cn(
                "flex min-h-14 flex-col items-start justify-center rounded-[var(--radius)] border px-3 py-2 text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                isSelected && mode.isGodMode
                  ? "border-brand-border bg-accent text-accent-foreground"
                  : isSelected
                    ? "border-transparent bg-primary text-primary-foreground"
                    : mode.isGodMode
                      ? "border-brand-border/60 bg-card text-foreground hover:bg-muted"
                      : "border-border bg-card text-foreground hover:bg-muted",
              )}
            >
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                {mode.isGodMode ? (
                  <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : null}
                <span>{mode.name}</span>
              </span>
              <span
                className={cn(
                  "mt-0.5 font-mono text-[11px]",
                  isSelected ? "opacity-90" : "text-muted-foreground",
                )}
              >
                {mode.description}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
