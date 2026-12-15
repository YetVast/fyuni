"use client";

import { MarkGlyph } from "@/components/fyugos/ultimate-tic-tac-toe/MarkGlyph";
import { POSITION_LABELS } from "@/lib/fyugos/ultimate-tic-tac-toe/rules";
import type { UltimateMatchState, UltimateMove } from "@/lib/fyugos/ultimate-tic-tac-toe/types";
import { cn } from "@/lib/utils";

export interface UltimateBoardProps {
  state: UltimateMatchState;
  aiThinking: boolean;
  interactionLocked?: boolean;
  onSelectCell: (move: UltimateMove) => void;
}

export function UltimateBoard({
  state,
  aiThinking,
  interactionLocked = false,
  onSelectCell,
}: UltimateBoardProps) {
  const { boards, microOutcomes, forcedBoardIndex, status, winningMacroLine, lastMove } = state;
  const isPlaying = status === "playing";

  return (
    <div
      role="region"
      aria-label="Ultimate Tic-Tac-Toe 3 by 3 macro board"
      className="mx-auto grid w-full max-w-[34rem] grid-cols-3 gap-1.5 rounded-[var(--radius)] border-2 border-brand-border bg-secondary/45 p-1.5 sm:gap-2.5 sm:p-2.5"
    >
      {boards.map((cells, boardIndex) => {
        const outcome = microOutcomes[boardIndex]!;
        const boardLabel = POSITION_LABELS[boardIndex] ?? `Board ${boardIndex + 1}`;
        const isForcedTarget =
          isPlaying && outcome.status === "active" && forcedBoardIndex === boardIndex;
        const isFreeChoiceOpen =
          isPlaying && outcome.status === "active" && forcedBoardIndex === null;
        const isEligibleBoard = isForcedTarget || isFreeChoiceOpen;
        const isWinningMacroBoard = winningMacroLine?.includes(boardIndex) ?? false;

        const boardStatusKey =
          outcome.status === "won" ? `won-${outcome.winner.toLowerCase()}` : outcome.status;

        const regionStatusText =
          outcome.status === "won"
            ? `Won by ${outcome.winner}`
            : outcome.status === "draw"
              ? "Drawn"
              : isForcedTarget
                ? "Active forced board"
                : isFreeChoiceOpen
                  ? "Available board"
                  : "Inactive board";

        return (
          <div
            key={`micro-board-${boardIndex}`}
            role="group"
            aria-label={`Board ${boardIndex + 1} (${boardLabel}) — ${regionStatusText}`}
            data-board-index={boardIndex}
            data-board-status={boardStatusKey}
            data-board-active={isEligibleBoard ? "true" : "false"}
            data-board-forced={isForcedTarget ? "true" : "false"}
            className={cn(
              "relative grid min-w-0 grid-cols-3 gap-0.5 rounded-[var(--radius)] p-1 transition-colors duration-150 sm:gap-1 sm:p-1.5",
              outcome.status === "won" &&
                isWinningMacroBoard &&
                "border-2 border-success bg-success/15 ring-2 ring-success/40",
              outcome.status === "won" &&
                !isWinningMacroBoard &&
                outcome.winner === "X" &&
                "border-2 border-primary/65 bg-primary/10",
              outcome.status === "won" &&
                !isWinningMacroBoard &&
                outcome.winner === "O" &&
                "border-2 border-sky-600/65 bg-sky-500/10 dark:border-sky-400/65",
              outcome.status === "draw" && "border border-border bg-muted/70",
              isForcedTarget && "border-2 border-primary bg-card ring-2 ring-primary/40 shadow-sm",
              isFreeChoiceOpen && "border-2 border-brand-border bg-card ring-1 ring-primary/25",
              outcome.status === "active" &&
                !isEligibleBoard &&
                "border border-border/60 bg-muted/35 opacity-55",
            )}
          >
            {cells.map((cellValue, cellIndex) => {
              const cellLabel = POSITION_LABELS[cellIndex] ?? `Cell ${cellIndex + 1}`;
              const canClick =
                isPlaying &&
                !aiThinking &&
                !interactionLocked &&
                isEligibleBoard &&
                cellValue === null;
              const isLastPlayed =
                lastMove?.boardIndex === boardIndex && lastMove?.cellIndex === cellIndex;
              const isMicroWinCell =
                outcome.status === "won" && outcome.winningLine.includes(cellIndex);

              return (
                <button
                  key={`cell-${boardIndex}-${cellIndex}`}
                  type="button"
                  disabled={!canClick}
                  onClick={() => onSelectCell({ boardIndex, cellIndex })}
                  data-board={boardIndex}
                  data-cell={cellIndex}
                  data-last-move={isLastPlayed ? "true" : undefined}
                  aria-label={`Board ${boardIndex + 1} (${boardLabel}), Cell ${cellIndex + 1} (${cellLabel}): ${cellValue ?? "Empty"}`}
                  className={cn(
                    "flex aspect-square w-full min-w-0 items-center justify-center rounded-[calc(var(--radius)-2px)] border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                    canClick
                      ? "cursor-pointer border-border bg-background hover:border-primary hover:bg-muted/75"
                      : "cursor-default border-border/60 bg-background/70",
                    isLastPlayed && "border-primary/70 bg-secondary/60",
                    isMicroWinCell && "bg-muted/80",
                    outcome.status !== "active" && "opacity-35",
                  )}
                >
                  {cellValue ? (
                    <MarkGlyph mark={cellValue} className="h-[62%] w-[62%] max-h-6 max-w-6" />
                  ) : null}
                </button>
              );
            })}

            {outcome.status === "won" ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-[var(--radius)] bg-background/45"
              >
                <div
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-[var(--radius)] border bg-card/95 shadow-sm sm:h-14 sm:w-14",
                    isWinningMacroBoard
                      ? "border-success"
                      : outcome.winner === "X"
                        ? "border-primary/70"
                        : "border-sky-600/70 dark:border-sky-400/70",
                  )}
                >
                  <MarkGlyph mark={outcome.winner} className="h-7 w-7 sm:h-9 sm:w-9" />
                </div>
              </div>
            ) : null}

            {outcome.status === "draw" ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-[var(--radius)] bg-background/50"
              >
                <span className="rounded-[var(--radius)] border border-border bg-card/95 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase sm:text-xs">
                  Draw
                </span>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
