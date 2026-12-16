export type PandhidokuGridSize = 5 | 6 | 7 | 8 | 9 | 10 | 11;

export type PandhidokuRandomSize = 7 | 8 | 9 | 10 | 11;

export type PandhidokuMode = "ascending" | "random";

export type PandhidokuTailMode = "automatic" | "manual" | "pro";

export type PandhidokuOpacityLevel = "2x" | "3x" | "4x" | "5x" | "6x" | "7x" | "8x" | "9x" | "10x";

export type PandhidokuRoundNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type PandhidokuDifficultyTier = 0 | 1 | 2 | 3;

export interface CellCoord {
  row: number;
  col: number;
}

export interface AscendingLevelSpec {
  level: number;
  gridSize: PandhidokuGridSize;
  round: PandhidokuRoundNumber;
  tierLabel: string;
}

export interface RegionColorToken {
  id: number;
  name: string;
  hex: string;
  rgb: readonly [number, number, number];
  fillColor: string;
}

export interface DifficultyAnalysis {
  tier: PandhidokuDifficultyTier;
  tierLabel: string;
  minRegionSize: number;
  maxRegionSize: number;
  initialForcedCount: number;
  pointingEliminations: number;
  shadowEliminations: number;
  subsetEliminations: number;
  lookaheadBranches: number;
  irregularRegionCount: number;
  score: number;
}

export interface PandhidokuPuzzle {
  id: string;
  seed: string;
  size: PandhidokuGridSize;
  regions: readonly (readonly number[])[];
  solution: readonly CellCoord[];
  difficulty: DifficultyAnalysis;
  levelSpec?: AscendingLevelSpec;
}

export interface PublicPandhidokuPuzzle {
  id: string;
  seed: string;
  size: PandhidokuGridSize;
  regions: readonly (readonly number[])[];
  difficulty: Pick<DifficultyAnalysis, "tier" | "tierLabel" | "score">;
  levelSpec?: AscendingLevelSpec;
}

export type PlacementRejectionReason =
  | "not-playing"
  | "out-of-bounds"
  | "already-occupied"
  | "row-conflict"
  | "col-conflict"
  | "region-conflict"
  | "adjacent-conflict";

export type PlacementValidationResult =
  | { valid: true }
  | {
      valid: false;
      reason: PlacementRejectionReason;
      message: string;
    };

export type PandhidokuBoardStatus = "playing" | "won" | "revealed";

export interface PandhidokuPendingConfirmation {
  type: "restart" | "reveal" | "switch-mode" | "change-random-size" | "fresh-run";
  targetMode?: PandhidokuMode | null;
  targetRandomSize?: PandhidokuRandomSize;
}

export interface PandhidokuActivePuzzleState {
  puzzle: PandhidokuPuzzle;
  placements: readonly CellCoord[];
  manualTails: readonly CellCoord[];
  status: PandhidokuBoardStatus;
  hasStartedTimer: boolean;
  lastFeedback: string | null;
}

export interface PandhidokuSessionState {
  screen: "mode-selection" | "playing";
  selectedModePreview: PandhidokuMode | null;
  activeMode: PandhidokuMode | null;
  tailMode: PandhidokuTailMode;
  ascendingCurrentLevel: number;
  ascendingHighestUnlockedLevel: number;
  ascendingCompletedLevels: readonly number[];
  ascendingMastered: boolean;
  randomSelectedSize: PandhidokuRandomSize;
  activePuzzle: PandhidokuActivePuzzleState | null;
  pendingConfirmation: PandhidokuPendingConfirmation | null;
}
