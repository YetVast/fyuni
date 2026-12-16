import { getAscendingLevelSpec } from "@/lib/fyugos/pandhidoku/config";
import { analyzeDifficulty } from "@/lib/fyugos/pandhidoku/difficulty";
import {
  ORTHOGONAL_DIRS,
  generateOrganicRegions,
  hasLinearStripRegion,
  isRegionConnected,
  remapRegionsForColorContrast,
} from "@/lib/fyugos/pandhidoku/regions";
import { createPuzzleSeed, createSeededRng, type SeededRng } from "@/lib/fyugos/pandhidoku/rng";
import { generateSolution, solutionsEqual } from "@/lib/fyugos/pandhidoku/solution";
import { solvePuzzle } from "@/lib/fyugos/pandhidoku/solver";
import type {
  AscendingLevelSpec,
  CellCoord,
  PandhidokuGridSize,
  PandhidokuPuzzle,
  PandhidokuRandomSize,
  PandhidokuRoundNumber,
} from "@/lib/fyugos/pandhidoku/types";

interface RoundCalibrationConfig {
  candidateCount: number;
  minAllowedRegionSize: number;
  minDesiredSize: number;
  irregularityBias: number;
  preferEasy: boolean;
  targetPercentile: number;
}

const ROUND_CALIBRATIONS: Record<PandhidokuRoundNumber, RoundCalibrationConfig> = {
  1: {
    candidateCount: 2,
    minAllowedRegionSize: 1,
    minDesiredSize: 1,
    irregularityBias: 0.45,
    preferEasy: true,
    targetPercentile: 0.1,
  },
  2: {
    candidateCount: 2,
    minAllowedRegionSize: 2,
    minDesiredSize: 2,
    irregularityBias: 0.55,
    preferEasy: false,
    targetPercentile: 0.28,
  },
  3: {
    candidateCount: 3,
    minAllowedRegionSize: 2,
    minDesiredSize: 2,
    irregularityBias: 0.62,
    preferEasy: false,
    targetPercentile: 0.45,
  },
  4: {
    candidateCount: 3,
    minAllowedRegionSize: 2,
    minDesiredSize: 2,
    irregularityBias: 0.68,
    preferEasy: false,
    targetPercentile: 0.62,
  },
  5: {
    candidateCount: 4,
    minAllowedRegionSize: 2,
    minDesiredSize: 3,
    irregularityBias: 0.74,
    preferEasy: false,
    targetPercentile: 0.76,
  },
  6: {
    candidateCount: 4,
    minAllowedRegionSize: 2,
    minDesiredSize: 3,
    irregularityBias: 0.8,
    preferEasy: false,
    targetPercentile: 0.9,
  },
  7: {
    candidateCount: 5,
    minAllowedRegionSize: 2,
    minDesiredSize: 3,
    irregularityBias: 0.86,
    preferEasy: false,
    targetPercentile: 1.0,
  },
};

function carveUniqueRegions(
  gridSize: PandhidokuGridSize,
  solution: readonly CellCoord[],
  initialRegions: number[][],
  rng: SeededRng,
  minAllowedRegionSize: number,
): number[][] | null {
  const regions = initialRegions.map((row) => [...row]);
  const counts = new Int32Array(gridSize);
  const solutionKeys = new Set<number>();
  const leftRegionMasks = new Uint16Array(gridSize * gridSize);

  for (let r = 0; r < gridSize; r += 1) {
    for (let c = 0; c < gridSize; c += 1) {
      counts[regions[r]![c]!]! += 1;
    }
  }
  for (const cell of solution) {
    solutionKeys.add(cell.row * gridSize + cell.col);
  }

  const maxSteps = gridSize * 9;
  for (let step = 0; step < maxSteps; step += 1) {
    const solved = solvePuzzle(regions, gridSize, 2);
    if (solved.count === 0) {
      return null;
    }

    if (solved.count === 1) {
      if (!hasLinearStripRegion(regions, gridSize)) {
        return regions;
      }

      // Repair any 1D strip of length >= 3 by transferring a safe boundary cell
      let repaired = false;
      for (let r = 0; r < gridSize && !repaired; r += 1) {
        for (let c = 0; c < gridSize && !repaired; c += 1) {
          if (solutionKeys.has(r * gridSize + c)) continue;
          const fromReg = regions[r]![c]!;
          if (counts[fromReg]! - 1 < 1) continue;
          if (!isRegionConnected(regions, fromReg, gridSize, r, c)) continue;

          for (const [dr, dc] of ORTHOGONAL_DIRS) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr < 0 || nr >= gridSize || nc < 0 || nc >= gridSize) continue;
            const toReg = regions[nr]![nc]!;
            if (toReg === fromReg) continue;

            regions[r]![c] = toReg;
            if (
              !hasLinearStripRegion(regions, gridSize) &&
              solvePuzzle(regions, gridSize, 2).count === 1
            ) {
              counts[fromReg]! -= 1;
              counts[toReg]! += 1;
              repaired = true;
              break;
            }
            regions[r]![c] = fromReg;
          }
        }
      }

      if (!repaired) {
        return null;
      }
      continue;
    }

    const alts = solved.solutions.filter((candidate) => !solutionsEqual(candidate, solution));
    if (alts.length === 0) {
      return null;
    }

    const witnessScore = new Map<number, number>();
    for (const alt of alts) {
      for (const cell of alt) {
        const key = cell.row * gridSize + cell.col;
        if (!solutionKeys.has(key)) {
          witnessScore.set(key, (witnessScore.get(key) ?? 0) + 1);
        }
      }
    }

    const witnesses = rng.shuffle(Array.from(witnessScore.keys())).map((key) => ({
      row: Math.floor(key / gridSize),
      col: key % gridSize,
      hits: witnessScore.get(key) ?? 1,
    }));

    let bestMove: {
      row: number;
      col: number;
      fromReg: number;
      toReg: number;
      score: number;
    } | null = null;

    for (const witness of witnesses) {
      const fromReg = regions[witness.row]![witness.col]!;
      if (counts[fromReg]! - 1 < 1) {
        continue;
      }
      if (!isRegionConnected(regions, fromReg, gridSize, witness.row, witness.col)) {
        continue;
      }

      const flat = witness.row * gridSize + witness.col;
      const visitedMask = leftRegionMasks[flat]!;
      const adjRegions = new Set<number>();
      for (const [dr, dc] of ORTHOGONAL_DIRS) {
        const nr = witness.row + dr;
        const nc = witness.col + dc;
        if (nr < 0 || nr >= gridSize || nc < 0 || nc >= gridSize) continue;
        const nbrReg = regions[nr]![nc]!;
        if (nbrReg !== fromReg) {
          adjRegions.add(nbrReg);
        }
      }

      for (const toReg of adjRegions) {
        const isTabu = (visitedMask & (1 << toReg)) !== 0;
        let score =
          (isTabu ? -40 : 0) + witness.hits * 15 + counts[fromReg]! * 1.5 + rng.next() * 2;
        if (counts[fromReg]! - 1 >= minAllowedRegionSize) {
          score += 24;
        }
        regions[witness.row]![witness.col] = toReg;
        if (!hasLinearStripRegion(regions, gridSize)) {
          score += 12;
        }
        regions[witness.row]![witness.col] = fromReg;

        if (!bestMove || score > bestMove.score) {
          bestMove = {
            row: witness.row,
            col: witness.col,
            fromReg,
            toReg,
            score,
          };
        }
      }
    }

    if (bestMove) {
      const flat = bestMove.row * gridSize + bestMove.col;
      leftRegionMasks[flat]! |= 1 << bestMove.fromReg;
      regions[bestMove.row]![bestMove.col] = bestMove.toReg;
      counts[bestMove.fromReg]! -= 1;
      counts[bestMove.toReg]! += 1;
      continue;
    }

    // Fallback plateau escape: one connectivity-preserving non-solution boundary transfer
    let escaped = false;
    const allCells: CellCoord[] = [];
    for (let r = 0; r < gridSize; r += 1) {
      for (let c = 0; c < gridSize; c += 1) {
        if (!solutionKeys.has(r * gridSize + c)) {
          allCells.push({ row: r, col: c });
        }
      }
    }
    for (const cell of rng.shuffle(allCells)) {
      const fromReg = regions[cell.row]![cell.col]!;
      if (counts[fromReg]! - 1 < 1) continue;
      if (!isRegionConnected(regions, fromReg, gridSize, cell.row, cell.col)) continue;

      const flat = cell.row * gridSize + cell.col;
      for (const [dr, dc] of rng.shuffle(ORTHOGONAL_DIRS)) {
        const nr = cell.row + dr;
        const nc = cell.col + dc;
        if (nr < 0 || nr >= gridSize || nc < 0 || nc >= gridSize) continue;
        const toReg = regions[nr]![nc]!;
        if (toReg !== fromReg && (leftRegionMasks[flat]! & (1 << toReg)) === 0) {
          leftRegionMasks[flat]! |= 1 << fromReg;
          regions[cell.row]![cell.col] = toReg;
          counts[fromReg]! -= 1;
          counts[toReg]! += 1;
          escaped = true;
          break;
        }
      }
      if (escaped) break;
    }

    if (!escaped) {
      return null;
    }
  }

  if (solvePuzzle(regions, gridSize, 2).count === 1 && !hasLinearStripRegion(regions, gridSize)) {
    return regions;
  }
  return null;
}

export interface GenerateCandidateOptions {
  size: PandhidokuGridSize;
  seed?: string;
  minAllowedRegionSize?: number;
  minDesiredSize?: number;
  irregularityBias?: number;
  allowFallbackSizeOne?: boolean;
  levelSpec?: AscendingLevelSpec;
}

/**
 * Generates a single verified unique Pandhidoku puzzle with organic irregular regions.
 */
export function generateUniquePuzzle(options: GenerateCandidateOptions): PandhidokuPuzzle {
  const {
    size,
    seed = createPuzzleSeed(`g${size}`),
    minAllowedRegionSize = size >= 6 ? 2 : 1,
    minDesiredSize = size >= 7 ? 2 : 1,
    irregularityBias = 0.65,
    allowFallbackSizeOne = true,
    levelSpec,
  } = options;

  const rng = createSeededRng(seed);
  const maxRestarts = 12;

  for (let attempt = 0; attempt < maxRestarts; attempt += 1) {
    const effectiveMinAllowed = attempt < 7 || !allowFallbackSizeOne ? minAllowedRegionSize : 1;
    const solution = generateSolution(size, rng);
    const organic = generateOrganicRegions(size, solution, rng, {
      minDesiredSize,
      irregularityBias,
    });

    const carved = carveUniqueRegions(size, solution, organic, rng, effectiveMinAllowed);
    if (!carved) {
      continue;
    }

    const remapped = remapRegionsForColorContrast(carved, size, solution);
    const difficulty = analyzeDifficulty(remapped.regions, size, remapped.solution);

    return {
      id: `${seed}-a${attempt}`,
      seed,
      size,
      regions: remapped.regions,
      solution: remapped.solution,
      difficulty,
      levelSpec,
    };
  }

  // Guaranteed fast deterministic safety net using sub-seeds
  for (let safeIdx = 0; safeIdx < 40; safeIdx += 1) {
    const subSeed = `${seed}-safe-${safeIdx}`;
    const subRng = createSeededRng(subSeed);
    const solution = generateSolution(size, subRng);
    const organic = generateOrganicRegions(size, solution, subRng, {
      minDesiredSize: 1,
      irregularityBias: 0.6,
    });
    const carved = carveUniqueRegions(size, solution, organic, subRng, 1);
    if (carved) {
      const remapped = remapRegionsForColorContrast(carved, size, solution);
      const difficulty = analyzeDifficulty(remapped.regions, size, remapped.solution);
      return {
        id: subSeed,
        seed,
        size,
        regions: remapped.regions,
        solution: remapped.solution,
        difficulty,
        levelSpec,
      };
    }
  }

  throw new Error(`Failed to generate a unique Pandhidoku puzzle of size ${size}.`);
}

/**
 * Generates a difficulty-calibrated puzzle for a specific Ascending Level (1..49).
 */
export function generateAscendingPuzzle(
  level: number,
  baseSeed: string = createPuzzleSeed(`lvl${level}`),
): PandhidokuPuzzle {
  const spec = getAscendingLevelSpec(level);
  const cal = ROUND_CALIBRATIONS[spec.round];
  const minAllowed = spec.gridSize === 5 && spec.round <= 2 ? 1 : cal.minAllowedRegionSize;

  const candidates: PandhidokuPuzzle[] = [];
  for (let idx = 0; idx < cal.candidateCount; idx += 1) {
    const candidateSeed = `${baseSeed}-c${idx}`;
    const puzzle = generateUniquePuzzle({
      size: spec.gridSize,
      seed: candidateSeed,
      minAllowedRegionSize: minAllowed,
      minDesiredSize: spec.gridSize === 5 ? Math.min(2, cal.minDesiredSize) : cal.minDesiredSize,
      irregularityBias: cal.irregularityBias,
      allowFallbackSizeOne: true,
      levelSpec: spec,
    });
    candidates.push(puzzle);
  }

  // Filter out candidates with size-1 regions for rounds >= 2 when multi-cell candidates exist
  const preferredPool =
    spec.round >= 2 ? candidates.filter((item) => item.difficulty.minRegionSize >= 2) : candidates;
  const pool = preferredPool.length > 0 ? preferredPool : candidates;
  const sorted = [...pool].sort((a, b) => a.difficulty.score - b.difficulty.score);

  if (cal.preferEasy) {
    const picked = sorted[0]!;
    return { ...picked, seed: baseSeed, levelSpec: spec };
  }

  const targetIndex = Math.min(
    sorted.length - 1,
    Math.max(0, Math.round((sorted.length - 1) * cal.targetPercentile)),
  );
  const picked = sorted[targetIndex]!;
  return { ...picked, seed: baseSeed, levelSpec: spec };
}

/**
 * Generates a fresh unique puzzle for Random Grid mode (7x7 through 11x11).
 */
export function generateRandomGridPuzzle(
  size: PandhidokuRandomSize,
  baseSeed: string = createPuzzleSeed(`rnd${size}`),
): PandhidokuPuzzle {
  return generateUniquePuzzle({
    size,
    seed: baseSeed,
    minAllowedRegionSize: 2,
    minDesiredSize: 2,
    irregularityBias: 0.72,
    allowFallbackSizeOne: true,
  });
}
