import type {
  AscendingLevelSpec,
  PandhidokuGridSize,
  PandhidokuRandomSize,
  PandhidokuRoundNumber,
  PandhidokuTailMode,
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

export const PANDHIDOKU_DEFAULT_TAIL_MODE: PandhidokuTailMode = "automatic";

export const PANDHIDOKU_TAIL_MODE_OPTIONS: ReadonlyArray<{
  id: PandhidokuTailMode;
  label: string;
  description: string;
}> = [
  {
    id: "automatic",
    label: "Automatic",
    description: "System marks cells where pigs cannot be placed.",
  },
  {
    id: "manual",
    label: "Manual",
    description: "Mark your own cells.",
  },
  {
    id: "pro",
    label: "I'm Pro",
    description: "No tail hints or annotations.",
  },
] as const;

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
 * Deterministic 49-level progression table:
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
    throw new Error(`Invalid Pandhidoku level: ${level}`);
  }
  return ASCENDING_LEVELS[normalized - 1]!;
}

/**
 * Standardized 11-color Pandhidoku region palette in exact priority order:
 * Red, Blue, Green, Yellow, Pink, Orange, Grey, White, Purple, Light Blue, Black.
 */
export const PANDHIDOKU_REGION_COLORS: readonly RegionColorToken[] = [
  { id: 0, name: "Red", hex: "#EF4444", fillColor: "rgba(239, 68, 68, 0.8)" },
  { id: 1, name: "Blue", hex: "#2563EB", fillColor: "rgba(37, 99, 235, 0.82)" },
  { id: 2, name: "Green", hex: "#16A34A", fillColor: "rgba(22, 163, 74, 0.8)" },
  { id: 3, name: "Yellow", hex: "#EAB308", fillColor: "rgba(234, 179, 8, 0.82)" },
  { id: 4, name: "Pink", hex: "#EC4899", fillColor: "rgba(236, 72, 153, 0.8)" },
  { id: 5, name: "Orange", hex: "#F97316", fillColor: "rgba(249, 115, 22, 0.82)" },
  { id: 6, name: "Grey", hex: "#6B7280", fillColor: "rgba(107, 114, 128, 0.82)" },
  { id: 7, name: "White", hex: "#F3F4F6", fillColor: "rgba(243, 244, 246, 0.84)" },
  { id: 8, name: "Purple", hex: "#9333EA", fillColor: "rgba(147, 51, 234, 0.82)" },
  { id: 9, name: "Light Blue", hex: "#38BDF8", fillColor: "rgba(56, 189, 248, 0.8)" },
  { id: 10, name: "Black", hex: "#171717", fillColor: "rgba(23, 23, 23, 0.88)" },
] as const;

/**
 * Resolves the standardized region palette token for a 0-based region ID,
 * cycling deterministically after 11 regions.
 */
export function getRegionColorToken(regionId: number): RegionColorToken {
  const safeIndex =
    ((Math.trunc(regionId) % PANDHIDOKU_REGION_COLORS.length) + PANDHIDOKU_REGION_COLORS.length) %
    PANDHIDOKU_REGION_COLORS.length;
  return PANDHIDOKU_REGION_COLORS[safeIndex]!;
}

/**
 * Formats whole elapsed seconds as MM:SS.
 */
export function formatElapsedTime(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
