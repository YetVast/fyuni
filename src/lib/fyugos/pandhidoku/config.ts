import type {
  AscendingLevelSpec,
  PandhidokuGridSize,
  PandhidokuRandomSize,
  PandhidokuRoundNumber,
  RegionColorToken,
} from "@/lib/fyugos/pandhidoku/types";

export const PANDHIDOKU_MIN_GRID_SIZE = 5;
export const PANDHIDOKU_MAX_GRID_SIZE = 11;
export const PANDHIDOKU_ROUNDS_PER_SIZE = 7;
export const PANDHIDOKU_TOTAL_LEVELS = 49;

export const PANDHIDOKU_ASCENDING_SIZES: readonly PandhidokuGridSize[] = [
  5, 6, 7, 8, 9, 10, 11,
] as const;

export const PANDHIDOKU_RANDOM_SIZES: readonly PandhidokuRandomSize[] = [7, 8, 9, 10, 11] as const;

export const PANDHIDOKU_DEFAULT_RANDOM_SIZE: PandhidokuRandomSize = 7;

const ROUND_TIER_LABELS: Record<PandhidokuRoundNumber, string> = {
  1: "Gentle",
  2: "Warmup",
  3: "Steady",
  4: "Tactical",
  5: "Tricky",
  6: "Tough",
  7: "Master",
};

/**
 * Deterministic 49-level ascending progression table:
 * Levels 1–7 -> 5x5 ... Levels 43–49 -> 11x11 (7 rounds per grid size).
 */
export const ASCENDING_LEVELS: readonly AscendingLevelSpec[] = Array.from(
  { length: PANDHIDOKU_TOTAL_LEVELS },
  (_, index) => {
    const level = index + 1;
    const sizeIndex = Math.floor(index / PANDHIDOKU_ROUNDS_PER_SIZE);
    const round = ((index % PANDHIDOKU_ROUNDS_PER_SIZE) + 1) as PandhidokuRoundNumber;
    const gridSize = PANDHIDOKU_ASCENDING_SIZES[sizeIndex]!;

    return {
      level,
      gridSize,
      round,
      tierLabel: ROUND_TIER_LABELS[round],
    };
  },
);

/**
 * Looks up the deterministic level specification for a level number (1..49).
 */
export function getAscendingLevelSpec(level: number): AscendingLevelSpec {
  const normalized = Math.trunc(level);
  if (normalized < 1 || normalized > PANDHIDOKU_TOTAL_LEVELS) {
    throw new Error(`Invalid Pandhidoku ascending level: ${level}`);
  }
  return ASCENDING_LEVELS[normalized - 1]!;
}

/**
 * Eleven harmonious, accessible region colours designed for both dark and light FYUni surfaces.
 * Intentionally avoids vivid bubblegum-pink backgrounds so the soft pink pig mascot always stands out.
 */
export const PANDHIDOKU_REGION_COLORS: readonly RegionColorToken[] = [
  {
    id: 0,
    name: "Indigo Mist",
    cellClass: "bg-indigo-500/18 dark:bg-indigo-500/24",
    swatchClass: "bg-indigo-500/45",
  },
  {
    id: 1,
    name: "Sea Teal",
    cellClass: "bg-teal-500/18 dark:bg-teal-500/22",
    swatchClass: "bg-teal-500/45",
  },
  {
    id: 2,
    name: "Warm Amber",
    cellClass: "bg-amber-500/18 dark:bg-amber-500/22",
    swatchClass: "bg-amber-500/45",
  },
  {
    id: 3,
    name: "Sky Blue",
    cellClass: "bg-sky-500/18 dark:bg-sky-500/22",
    swatchClass: "bg-sky-500/45",
  },
  {
    id: 4,
    name: "Emerald",
    cellClass: "bg-emerald-500/18 dark:bg-emerald-500/22",
    swatchClass: "bg-emerald-500/45",
  },
  {
    id: 5,
    name: "Violet Plum",
    cellClass: "bg-purple-500/18 dark:bg-purple-500/24",
    swatchClass: "bg-purple-500/45",
  },
  {
    id: 6,
    name: "Terracotta",
    cellClass: "bg-orange-500/18 dark:bg-orange-500/22",
    swatchClass: "bg-orange-500/45",
  },
  {
    id: 7,
    name: "Meadow Sage",
    cellClass: "bg-lime-500/18 dark:bg-lime-500/20",
    swatchClass: "bg-lime-500/45",
  },
  {
    id: 8,
    name: "Cyan Glacier",
    cellClass: "bg-cyan-500/18 dark:bg-cyan-500/22",
    swatchClass: "bg-cyan-500/45",
  },
  {
    id: 9,
    name: "Slate Steel",
    cellClass: "bg-slate-500/20 dark:bg-slate-400/22",
    swatchClass: "bg-slate-500/45",
  },
  {
    id: 10,
    name: "Ochre Gold",
    cellClass: "bg-yellow-500/18 dark:bg-yellow-500/20",
    swatchClass: "bg-yellow-500/45",
  },
] as const;

/**
 * Formats whole elapsed seconds as MM:SS.
 */
export function formatElapsedTime(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
