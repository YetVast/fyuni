"use client";

import * as React from "react";
import { PigMascot } from "@/components/fyugos/pandhidoku/PigMascot";
import { PANDHIDOKU_REGION_COLORS } from "@/lib/fyugos/pandhidoku/config";
import { isCellBlockedByAdjacentPig } from "@/lib/fyugos/pandhidoku/gameplay";
import type {
  CellCoord,
  PandhidokuBoardStatus,
  PandhidokuGridSize,
} from "@/lib/fyugos/pandhidoku/types";
import { cn } from "@/lib/utils";

export interface PandhidokuBoardProps {
  size: PandhidokuGridSize;
  regions: readonly (readonly number[])[];
  placements: readonly CellCoord[];
  selectedCell: CellCoord | null;
  status: PandhidokuBoardStatus;
  interactionLocked?: boolean;
  onSelectCell: (row: number, col: number) => void;
  onActivateCell: (row: number, col: number) => void;
  onRemovePig: (row: number, col: number) => void;
}

function getBoardMaxWidthClass(size: PandhidokuGridSize): string {
  if (size <= 6) {
    return "max-w-[23rem]";
  }
  if (size <= 8) {
    return "max-w-[28rem]";
  }
  return "max-w-[34rem]";
}

export function PandhidokuBoard({
  size,
  regions,
  placements,
  selectedCell,
  status,
  interactionLocked = false,
  onSelectCell,
  onActivateCell,
  onRemovePig,
}: PandhidokuBoardProps) {
  const cellRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const isPlaying = status === "playing";
  const isInteractive = isPlaying && !interactionLocked;

  const placedSet = React.useMemo(() => {
    const keys = new Set<string>();
    for (const cell of placements) {
      keys.add(`${cell.row}:${cell.col}`);
    }
    return keys;
  }, [placements]);

  const selectedRegionId =
    selectedCell && regions[selectedCell.row]
      ? regions[selectedCell.row]![selectedCell.col]
      : undefined;

  const focusCell = (row: number, col: number) => {
    const idx = row * size + col;
    cellRefs.current[idx]?.focus();
    onSelectCell(row, col);
  };

  const handleCellKeyDown = (
    row: number,
    col: number,
    hasPig: boolean,
    event: React.KeyboardEvent<HTMLButtonElement>,
  ) => {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (row > 0) focusCell(row - 1, col);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (row < size - 1) focusCell(row + 1, col);
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (col > 0) focusCell(row, col - 1);
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      if (col < size - 1) focusCell(row, col + 1);
      return;
    }
    if ((event.key === "Delete" || event.key === "Backspace") && hasPig && isInteractive) {
      event.preventDefault();
      onRemovePig(row, col);
    }
  };

  return (
    <div
      role="region"
      aria-label={`Pandhidoku ${size} by ${size} puzzle board`}
      className={cn(
        "mx-auto w-full rounded-[var(--radius)] border-2 border-brand-border bg-card p-1.5 shadow-sm sm:p-2",
        getBoardMaxWidthClass(size),
      )}
    >
      <div
        role="grid"
        aria-label={`${size} by ${size} Pandhidoku grid`}
        className="grid w-full overflow-hidden rounded-[calc(var(--radius)-2px)] border-2 border-foreground/80 bg-background dark:border-white/80"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {regions.map((rowRegions, row) =>
          rowRegions.map((regionId, col) => {
            const hasPig = placedSet.has(`${row}:${col}`);
            const colorToken =
              PANDHIDOKU_REGION_COLORS[regionId % PANDHIDOKU_REGION_COLORS.length]!;

            const isSelected =
              selectedCell !== null && selectedCell.row === row && selectedCell.col === col;
            const highlightRow = selectedCell !== null && selectedCell.row === row;
            const highlightCol = selectedCell !== null && selectedCell.col === col;
            const highlightRegion = selectedRegionId !== undefined && regionId === selectedRegionId;
            const highlightAdjacent =
              selectedCell !== null &&
              Math.max(Math.abs(row - selectedCell.row), Math.abs(col - selectedCell.col)) === 1;
            const blockedByPlacedPig = !hasPig && isCellBlockedByAdjacentPig(placements, row, col);
            const showAdjacentBlockIndicator =
              isPlaying && !hasPig && (blockedByPlacedPig || highlightAdjacent);

            const hasTopRegionBoundary = row > 0 && regions[row - 1]![col] !== regionId;
            const hasLeftRegionBoundary = col > 0 && rowRegions[col - 1] !== regionId;

            const cellStateText = hasPig
              ? "Pig placed"
              : blockedByPlacedPig
                ? "Empty, adjacent to placed pig"
                : "Empty";

            return (
              <button
                key={`pdk-cell-${row}-${col}`}
                ref={(el) => {
                  cellRefs.current[row * size + col] = el;
                }}
                type="button"
                disabled={!isInteractive}
                onClick={() => {
                  if (!isInteractive) return;
                  onSelectCell(row, col);
                  onActivateCell(row, col);
                }}
                onFocus={() => {
                  if (isPlaying) {
                    onSelectCell(row, col);
                  }
                }}
                onKeyDown={(event) => handleCellKeyDown(row, col, hasPig, event)}
                data-row={row}
                data-col={col}
                data-region={regionId}
                data-has-pig={hasPig ? "true" : "false"}
                data-selected={isSelected ? "true" : "false"}
                data-highlight-row={highlightRow ? "true" : "false"}
                data-highlight-col={highlightCol ? "true" : "false"}
                data-highlight-region={highlightRegion ? "true" : "false"}
                data-highlight-adjacent={highlightAdjacent ? "true" : "false"}
                data-blocked-adjacent={blockedByPlacedPig ? "true" : "false"}
                aria-label={`Row ${row + 1}, Column ${col + 1}, Region ${regionId + 1}: ${cellStateText}`}
                className={cn(
                  "relative flex aspect-square w-full min-w-0 items-center justify-center transition-colors duration-150 focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-pink-400",
                  colorToken.cellClass,
                  row > 0 &&
                    (hasTopRegionBoundary
                      ? "border-t-2 border-t-foreground/80 dark:border-t-white/80"
                      : "border-t border-t-foreground/15 dark:border-t-white/15"),
                  col > 0 &&
                    (hasLeftRegionBoundary
                      ? "border-l-2 border-l-foreground/80 dark:border-l-white/80"
                      : "border-l border-l-foreground/15 dark:border-l-white/15"),
                  isInteractive ? "cursor-pointer hover:brightness-110" : "cursor-default",
                  (highlightRow || highlightCol || highlightRegion) &&
                    !isSelected &&
                    isPlaying &&
                    "after:pointer-events-none after:absolute after:inset-0 after:bg-foreground/6 dark:after:bg-white/8",
                  isSelected &&
                    isPlaying &&
                    "z-10 ring-2 ring-inset ring-pink-500 dark:ring-pink-300",
                )}
              >
                {hasPig ? (
                  <PigMascot
                    mood={status === "won" ? "celebrate" : "default"}
                    className={cn(
                      "relative z-10 h-[78%] w-[78%]",
                      status === "won"
                        ? "motion-safe:animate-pig-pop"
                        : "motion-safe:animate-pig-pop",
                    )}
                  />
                ) : showAdjacentBlockIndicator ? (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none relative z-10 flex items-center justify-center rounded-full transition-opacity duration-150",
                      highlightAdjacent
                        ? "h-2 w-2 border border-pink-500/75 bg-pink-400/45 dark:border-pink-300/80 dark:bg-pink-300/45"
                        : "h-1.5 w-1.5 bg-foreground/30 dark:bg-white/35",
                    )}
                  />
                ) : null}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}
