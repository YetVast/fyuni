"use client";

import * as React from "react";
import { PigMascot } from "@/components/fyugos/pandhidoku/PigMascot";
import { PigTailMark } from "@/components/fyugos/pandhidoku/PigTailMark";
import {
  PANDHIDOKU_DEFAULT_OPACITY_LEVEL,
  getRegionColorToken,
  getRegionFillColor,
} from "@/lib/fyugos/pandhidoku/config";
import { computeAutomaticTailCells } from "@/lib/fyugos/pandhidoku/gameplay";
import type {
  CellCoord,
  PandhidokuBoardStatus,
  PandhidokuGridSize,
  PandhidokuOpacityLevel,
  PandhidokuTailMode,
} from "@/lib/fyugos/pandhidoku/types";
import { cn } from "@/lib/utils";

export const PANDHIDOKU_LONG_PRESS_MS = 420;
export const PANDHIDOKU_DOUBLE_TAP_WINDOW_MS = 260;

export interface PandhidokuBoardProps {
  size: PandhidokuGridSize;
  regions: readonly (readonly number[])[];
  placements: readonly CellCoord[];
  manualTails: readonly CellCoord[];
  tailMode: PandhidokuTailMode;
  opacityLevel?: PandhidokuOpacityLevel;
  selectedCell: CellCoord | null;
  status: PandhidokuBoardStatus;
  interactionLocked?: boolean;
  onSelectCell: (row: number, col: number) => void;
  onSingleTapCell: (row: number, col: number) => void;
  onLongPressCell: (row: number, col: number) => void;
  onDoubleTapCell: (row: number, col: number) => void;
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

interface GestureTracker {
  pressedCoord: CellCoord | null;
  longPressTimerId: number | null;
  longPressTriggered: boolean;
  pendingTapTimerId: number | null;
  pendingTapCoord: CellCoord | null;
  hadPendingSameCellTap: boolean;
}

export function PandhidokuBoard({
  size,
  regions,
  placements,
  manualTails,
  tailMode,
  opacityLevel = PANDHIDOKU_DEFAULT_OPACITY_LEVEL,
  selectedCell,
  status,
  interactionLocked = false,
  onSelectCell,
  onSingleTapCell,
  onLongPressCell,
  onDoubleTapCell,
}: PandhidokuBoardProps) {
  const cellRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const gestureRef = React.useRef<GestureTracker>({
    pressedCoord: null,
    longPressTimerId: null,
    longPressTriggered: false,
    pendingTapTimerId: null,
    pendingTapCoord: null,
    hadPendingSameCellTap: false,
  });

  const isPlaying = status === "playing";
  const isInteractive = isPlaying && !interactionLocked;

  const clearLongPressTimer = React.useCallback(() => {
    if (gestureRef.current.longPressTimerId !== null) {
      window.clearTimeout(gestureRef.current.longPressTimerId);
      gestureRef.current.longPressTimerId = null;
    }
  }, []);

  const clearPendingTapTimer = React.useCallback(() => {
    if (gestureRef.current.pendingTapTimerId !== null) {
      window.clearTimeout(gestureRef.current.pendingTapTimerId);
      gestureRef.current.pendingTapTimerId = null;
    }
    gestureRef.current.pendingTapCoord = null;
  }, []);

  React.useEffect(() => {
    return () => {
      clearLongPressTimer();
      clearPendingTapTimer();
    };
  }, [clearLongPressTimer, clearPendingTapTimer]);

  React.useEffect(() => {
    if (!isInteractive) {
      clearLongPressTimer();
      clearPendingTapTimer();
      gestureRef.current.pressedCoord = null;
      gestureRef.current.longPressTriggered = false;
      gestureRef.current.hadPendingSameCellTap = false;
    }
  }, [isInteractive, clearLongPressTimer, clearPendingTapTimer]);

  const placedSet = React.useMemo(() => {
    const keys = new Set<string>();
    for (const cell of placements) {
      keys.add(`${cell.row}:${cell.col}`);
    }
    return keys;
  }, [placements]);

  const manualTailSet = React.useMemo(() => {
    const keys = new Set<string>();
    if (tailMode !== "manual") {
      return keys;
    }
    for (const cell of manualTails) {
      keys.add(`${cell.row}:${cell.col}`);
    }
    return keys;
  }, [manualTails, tailMode]);

  const automaticTailSet = React.useMemo(() => {
    if (tailMode !== "automatic" || !isPlaying) {
      return new Set<string>();
    }
    return computeAutomaticTailCells({ size, regions }, placements, selectedCell);
  }, [tailMode, isPlaying, size, regions, placements, selectedCell]);

  const focusCell = (row: number, col: number) => {
    const idx = row * size + col;
    cellRefs.current[idx]?.focus();
    onSelectCell(row, col);
  };

  const handlePointerDown = (
    row: number,
    col: number,
    event: React.PointerEvent<HTMLButtonElement>,
  ) => {
    if (!isInteractive) {
      return;
    }
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }

    const g = gestureRef.current;
    clearLongPressTimer();

    if (g.pendingTapTimerId !== null && g.pendingTapCoord) {
      if (g.pendingTapCoord.row === row && g.pendingTapCoord.col === col) {
        clearPendingTapTimer();
        g.hadPendingSameCellTap = true;
      } else {
        const prev = g.pendingTapCoord;
        clearPendingTapTimer();
        g.hadPendingSameCellTap = false;
        onSelectCell(prev.row, prev.col);
        onSingleTapCell(prev.row, prev.col);
      }
    } else {
      g.hadPendingSameCellTap = false;
    }

    g.pressedCoord = { row, col };
    g.longPressTriggered = false;

    g.longPressTimerId = window.setTimeout(() => {
      g.longPressTimerId = null;
      if (!g.pressedCoord || g.pressedCoord.row !== row || g.pressedCoord.col !== col) {
        return;
      }
      g.longPressTriggered = true;
      g.hadPendingSameCellTap = false;
      clearPendingTapTimer();
      onSelectCell(row, col);
      onLongPressCell(row, col);
    }, PANDHIDOKU_LONG_PRESS_MS);
  };

  const handlePointerUp = (row: number, col: number) => {
    const g = gestureRef.current;
    clearLongPressTimer();

    const wasSameCell =
      g.pressedCoord !== null && g.pressedCoord.row === row && g.pressedCoord.col === col;
    g.pressedCoord = null;

    if (!wasSameCell || !isInteractive) {
      g.longPressTriggered = false;
      g.hadPendingSameCellTap = false;
      return;
    }

    if (g.longPressTriggered) {
      g.longPressTriggered = false;
      g.hadPendingSameCellTap = false;
      return;
    }

    if (g.hadPendingSameCellTap) {
      g.hadPendingSameCellTap = false;
      onSelectCell(row, col);
      onDoubleTapCell(row, col);
      return;
    }

    // Immediate selection feedback while waiting for the double-tap window before single-tap tail action
    onSelectCell(row, col);
    g.pendingTapCoord = { row, col };
    g.pendingTapTimerId = window.setTimeout(() => {
      g.pendingTapTimerId = null;
      g.pendingTapCoord = null;
      onSingleTapCell(row, col);
    }, PANDHIDOKU_DOUBLE_TAP_WINDOW_MS);
  };

  const handlePointerCancelOrLeave = () => {
    clearLongPressTimer();
    gestureRef.current.pressedCoord = null;
    gestureRef.current.longPressTriggered = false;
    gestureRef.current.hadPendingSameCellTap = false;
  };

  const handleCellKeyDown = (
    row: number,
    col: number,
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
    if (!isInteractive) {
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelectCell(row, col);
      onLongPressCell(row, col);
      return;
    }
    if (event.key === "t" || event.key === "T" || event.key === "m" || event.key === "M") {
      event.preventDefault();
      onSelectCell(row, col);
      onSingleTapCell(row, col);
      return;
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      onSelectCell(row, col);
      onDoubleTapCell(row, col);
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
        data-opacity-level={opacityLevel}
        className="grid w-full overflow-hidden rounded-[calc(var(--radius)-2px)] border-2 border-white bg-neutral-950"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {regions.map((rowRegions, row) =>
          rowRegions.map((regionId, col) => {
            const cellKey = `${row}:${col}`;
            const hasPig = placedSet.has(cellKey);
            const colorToken = getRegionColorToken(regionId);
            const cellFillColor = getRegionFillColor(regionId, opacityLevel);

            const isSelected =
              selectedCell !== null && selectedCell.row === row && selectedCell.col === col;
            const hasAutoTail =
              !hasPig && tailMode === "automatic" && automaticTailSet.has(cellKey);
            const hasManualTail = !hasPig && tailMode === "manual" && manualTailSet.has(cellKey);
            const showTail = isPlaying && (hasAutoTail || hasManualTail);

            const hasTopRegionBoundary = row > 0 && regions[row - 1]![col] !== regionId;
            const hasLeftRegionBoundary = col > 0 && rowRegions[col - 1] !== regionId;
            const isWhiteRegion = colorToken.id === 7;
            const isBlackRegion = colorToken.id === 10;

            const cellStateText = hasPig
              ? "Pig placed"
              : showTail
                ? hasAutoTail
                  ? "Automatic pig tail marker"
                  : "Manual pig tail marker"
                : "Empty";

            return (
              <button
                key={`pdk-cell-${row}-${col}`}
                ref={(el) => {
                  cellRefs.current[row * size + col] = el;
                }}
                type="button"
                disabled={!isInteractive}
                onPointerDown={(event) => handlePointerDown(row, col, event)}
                onPointerUp={() => handlePointerUp(row, col)}
                onPointerCancel={handlePointerCancelOrLeave}
                onPointerLeave={handlePointerCancelOrLeave}
                onContextMenu={(event) => event.preventDefault()}
                onFocus={() => {
                  if (isPlaying) {
                    onSelectCell(row, col);
                  }
                }}
                onKeyDown={(event) => handleCellKeyDown(row, col, event)}
                data-row={row}
                data-col={col}
                data-region={regionId}
                data-region-color={colorToken.hex}
                data-region-color-name={colorToken.name}
                data-has-pig={hasPig ? "true" : "false"}
                data-has-tail={showTail ? "true" : "false"}
                data-tail-kind={hasAutoTail ? "automatic" : hasManualTail ? "manual" : "none"}
                data-selected={isSelected ? "true" : "false"}
                aria-label={`Row ${row + 1}, Column ${col + 1}, Region ${regionId + 1} (${colorToken.name}): ${cellStateText}`}
                style={{
                  backgroundColor: cellFillColor,
                  WebkitTouchCallout: "none",
                }}
                className={cn(
                  "relative flex aspect-square w-full min-w-0 touch-manipulation items-center justify-center transition-[box-shadow,filter] duration-150 select-none focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-pink-300",
                  row > 0 &&
                    (hasTopRegionBoundary
                      ? "border-t-2 border-t-white"
                      : isBlackRegion
                        ? "border-t border-t-white/20"
                        : "border-t border-t-black/20"),
                  col > 0 &&
                    (hasLeftRegionBoundary
                      ? "border-l-2 border-l-white"
                      : isBlackRegion
                        ? "border-l border-l-white/20"
                        : "border-l border-l-black/20"),
                  isWhiteRegion && !isSelected && "shadow-[inset_0_0_0_1px_rgba(15,23,42,0.28)]",
                  isBlackRegion && !isSelected && "shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)]",
                  isInteractive ? "cursor-pointer hover:brightness-105" : "cursor-default",
                  isSelected &&
                    isPlaying &&
                    "z-10 ring-[3px] ring-inset ring-pink-300 shadow-[inset_0_0_0_4px_rgba(131,24,67,0.7)]",
                )}
              >
                {hasPig ? (
                  <PigMascot
                    mood={status === "won" ? "celebrate" : "default"}
                    className="relative z-10 h-[78%] w-[78%] motion-safe:animate-pig-pop"
                  />
                ) : showTail ? (
                  <PigTailMark className="pointer-events-none relative z-10 h-[48%] w-[48%] max-h-5 max-w-5" />
                ) : null}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}
