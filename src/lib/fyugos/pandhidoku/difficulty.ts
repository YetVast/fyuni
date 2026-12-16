import { getRegionStats } from "@/lib/fyugos/pandhidoku/regions";
import { solvePuzzle } from "@/lib/fyugos/pandhidoku/solver";
import type {
  CellCoord,
  DifficultyAnalysis,
  PandhidokuDifficultyTier,
} from "@/lib/fyugos/pandhidoku/types";

const TIER_LABELS: Record<PandhidokuDifficultyTier, string> = {
  0: "Direct",
  1: "Logical",
  2: "Strategic",
  3: "Deep",
};

function popcount16(mask: number): number {
  let count = 0;
  let value = mask & 0xffff;
  while (value !== 0) {
    value &= value - 1;
    count += 1;
  }
  return count;
}

function lowestSetBitIndex(mask: number): number {
  let idx = 0;
  let value = mask;
  while ((value & 1) === 0) {
    value >>>= 1;
    idx += 1;
  }
  return idx;
}

/**
 * Simulates human logical deduction strategies (singles, pointing, adjacency shadow,
 * row/col/region subsets, and fallback lookahead) to grade puzzle complexity.
 */
export function analyzeDifficulty(
  regions: readonly (readonly number[])[],
  gridSize: number,
  knownSolution?: readonly CellCoord[],
): DifficultyAnalysis {
  const allMask = (1 << gridSize) - 1;
  const candMask = new Uint16Array(gridSize).fill(allMask);
  const cellRegion = new Int32Array(gridSize * gridSize);
  const regionCells: number[][] = Array.from({ length: gridSize }, () => []);
  const regionRowMasks: Uint16Array[] = Array.from(
    { length: gridSize },
    () => new Uint16Array(gridSize),
  );

  for (let r = 0; r < gridSize; r += 1) {
    for (let c = 0; c < gridSize; c += 1) {
      const reg = regions[r]![c]!;
      cellRegion[r * gridSize + c] = reg;
      regionCells[reg]!.push(r * gridSize + c);
      regionRowMasks[reg]![r]! |= 1 << c;
    }
  }

  let usedRows = 0;
  let usedCols = 0;
  let usedRegions = 0;
  let placedCount = 0;

  let maxTierUsed: PandhidokuDifficultyTier = 0;
  let initialForcedCount = 0;
  let usedHigherThanTier0 = false;
  let pointingEliminations = 0;
  let shadowEliminations = 0;
  let subsetEliminations = 0;
  let lookaheadBranches = 0;

  const placeCell = (r: number, c: number): boolean => {
    const reg = cellRegion[r * gridSize + c]!;
    const rowBit = 1 << r;
    const colBit = 1 << c;
    const regBit = 1 << reg;
    if (
      (usedRows & rowBit) !== 0 ||
      (usedCols & colBit) !== 0 ||
      (usedRegions & regBit) !== 0 ||
      (candMask[r]! & colBit) === 0
    ) {
      return false;
    }

    usedRows |= rowBit;
    usedCols |= colBit;
    usedRegions |= regBit;
    candMask[r] = colBit;
    placedCount += 1;

    if (!usedHigherThanTier0) {
      initialForcedCount += 1;
    }

    let adjMask = colBit;
    if (c > 0) adjMask |= 1 << (c - 1);
    if (c + 1 < gridSize) adjMask |= 1 << (c + 1);

    const regMaskArr = regionRowMasks[reg]!;
    for (let rr = 0; rr < gridSize; rr += 1) {
      if ((usedRows & (1 << rr)) !== 0) continue;
      let nextMask = candMask[rr]! & ~colBit & ~regMaskArr[rr]!;
      if (rr === r - 1 || rr === r + 1) {
        nextMask &= ~adjMask;
      }
      if (nextMask === 0) return false;
      candMask[rr] = nextMask;
    }
    return true;
  };

  const applyTier0Singles = (): boolean => {
    let madeProgress = false;
    let loop = true;
    while (loop) {
      loop = false;
      for (let r = 0; r < gridSize; r += 1) {
        if ((usedRows & (1 << r)) !== 0) continue;
        const mask = candMask[r]!;
        if (mask !== 0 && (mask & (mask - 1)) === 0) {
          if (placeCell(r, lowestSetBitIndex(mask))) {
            madeProgress = true;
            loop = true;
          }
        }
      }

      for (let c = 0; c < gridSize; c += 1) {
        if ((usedCols & (1 << c)) !== 0) continue;
        const colBit = 1 << c;
        let cnt = 0;
        let onlyR = -1;
        for (let r = 0; r < gridSize; r += 1) {
          if ((usedRows & (1 << r)) === 0 && (candMask[r]! & colBit) !== 0) {
            cnt += 1;
            onlyR = r;
          }
        }
        if (cnt === 1 && placeCell(onlyR, c)) {
          madeProgress = true;
          loop = true;
        }
      }

      for (let reg = 0; reg < gridSize; reg += 1) {
        if ((usedRegions & (1 << reg)) !== 0) continue;
        let cnt = 0;
        let onlyR = -1;
        let onlyC = -1;
        for (const flat of regionCells[reg]!) {
          const r = Math.floor(flat / gridSize);
          const c = flat % gridSize;
          if ((usedRows & (1 << r)) === 0 && (candMask[r]! & (1 << c)) !== 0) {
            cnt += 1;
            onlyR = r;
            onlyC = c;
          }
        }
        if (cnt === 1 && placeCell(onlyR, onlyC)) {
          madeProgress = true;
          loop = true;
        }
      }
    }
    return madeProgress;
  };

  const applyTier1PointingAndShadow = (): boolean => {
    let eliminated = false;

    // Region pointing into a single row or column, and row/col claiming into a single region
    for (let reg = 0; reg < gridSize; reg += 1) {
      if ((usedRegions & (1 << reg)) !== 0) continue;
      let singleRow = -2;
      let singleCol = -2;
      for (const flat of regionCells[reg]!) {
        const r = Math.floor(flat / gridSize);
        const c = flat % gridSize;
        if ((usedRows & (1 << r)) !== 0 || (candMask[r]! & (1 << c)) === 0) continue;
        singleRow = singleRow === -2 ? r : singleRow === r ? r : -1;
        singleCol = singleCol === -2 ? c : singleCol === c ? c : -1;
      }

      if (singleRow >= 0) {
        const next = candMask[singleRow]! & regionRowMasks[reg]![singleRow]!;
        if (next !== 0 && next !== candMask[singleRow]!) {
          candMask[singleRow] = next;
          pointingEliminations += 1;
          eliminated = true;
        }
      }
      if (singleCol >= 0) {
        const colBit = 1 << singleCol;
        for (let r = 0; r < gridSize; r += 1) {
          if ((usedRows & (1 << r)) !== 0) continue;
          if ((regionRowMasks[reg]![r]! & colBit) === 0 && (candMask[r]! & colBit) !== 0) {
            candMask[r] = candMask[r]! & ~colBit;
            pointingEliminations += 1;
            eliminated = true;
          }
        }
      }
    }

    // Row claiming single region
    for (let r = 0; r < gridSize; r += 1) {
      if ((usedRows & (1 << r)) !== 0) continue;
      let singleReg = -2;
      for (let c = 0; c < gridSize; c += 1) {
        if ((candMask[r]! & (1 << c)) === 0) continue;
        const reg = cellRegion[r * gridSize + c]!;
        singleReg = singleReg === -2 ? reg : singleReg === reg ? reg : -1;
      }
      if (singleReg >= 0) {
        for (const flat of regionCells[singleReg]!) {
          const rr = Math.floor(flat / gridSize);
          const cc = flat % gridSize;
          if (rr !== r && (usedRows & (1 << rr)) === 0 && (candMask[rr]! & (1 << cc)) !== 0) {
            candMask[rr] = candMask[rr]! & ~(1 << cc);
            pointingEliminations += 1;
            eliminated = true;
          }
        }
      }
    }

    // Adjacency shadow: if candidate (r, c) attacks ALL remaining cells of another unplaced region or row
    for (let r = 0; r < gridSize; r += 1) {
      if ((usedRows & (1 << r)) !== 0) continue;
      for (let c = 0; c < gridSize; c += 1) {
        if ((candMask[r]! & (1 << c)) === 0) continue;
        const ownReg = cellRegion[r * gridSize + c]!;
        let adjColMask = 1 << c;
        if (c > 0) adjColMask |= 1 << (c - 1);
        if (c + 1 < gridSize) adjColMask |= 1 << (c + 1);

        let killsAnother = false;

        // Check if adjacent rows r-1 or r+1 lose all candidates if (r, c) is placed
        for (const nr of [r - 1, r + 1]) {
          if (nr < 0 || nr >= gridSize || (usedRows & (1 << nr)) !== 0) continue;
          const remaining = candMask[nr]! & ~(1 << c) & ~adjColMask & ~regionRowMasks[ownReg]![nr]!;
          if (remaining === 0) {
            killsAnother = true;
            break;
          }
        }

        // Check if any other unplaced region loses all candidates if (r, c) is placed
        if (!killsAnother) {
          for (let reg = 0; reg < gridSize; reg += 1) {
            if (reg === ownReg || (usedRegions & (1 << reg)) !== 0) continue;
            let survives = false;
            for (const flat of regionCells[reg]!) {
              const rr = Math.floor(flat / gridSize);
              const cc = flat % gridSize;
              if ((usedRows & (1 << rr)) !== 0 || (candMask[rr]! & (1 << cc)) === 0) continue;
              if (rr === r || cc === c) continue;
              if (Math.abs(rr - r) <= 1 && Math.abs(cc - c) <= 1) continue;
              survives = true;
              break;
            }
            if (!survives) {
              killsAnother = true;
              break;
            }
          }
        }

        if (killsAnother && popcount16(candMask[r]!) > 1) {
          candMask[r] = candMask[r]! & ~(1 << c);
          shadowEliminations += 1;
          eliminated = true;
        }
      }
    }

    return eliminated;
  };

  const applyTier2Subsets = (): boolean => {
    let eliminated = false;

    // Region-pair -> row-pair & col-pair locking
    const unplacedRegions: number[] = [];
    const regionRowSets: number[] = [];
    const regionColSets: number[] = [];

    for (let reg = 0; reg < gridSize; reg += 1) {
      if ((usedRegions & (1 << reg)) !== 0) continue;
      let rMask = 0;
      let cMask = 0;
      for (const flat of regionCells[reg]!) {
        const r = Math.floor(flat / gridSize);
        const c = flat % gridSize;
        if ((usedRows & (1 << r)) === 0 && (candMask[r]! & (1 << c)) !== 0) {
          rMask |= 1 << r;
          cMask |= 1 << c;
        }
      }
      unplacedRegions.push(reg);
      regionRowSets.push(rMask);
      regionColSets.push(cMask);
    }

    for (let i = 0; i < unplacedRegions.length; i += 1) {
      for (let j = i + 1; j < unplacedRegions.length; j += 1) {
        const regA = unplacedRegions[i]!;
        const regB = unplacedRegions[j]!;
        const unionRows = regionRowSets[i]! | regionRowSets[j]!;
        if (popcount16(unionRows) === 2) {
          for (let r = 0; r < gridSize; r += 1) {
            if ((unionRows & (1 << r)) === 0) continue;
            const allowed = regionRowMasks[regA]![r]! | regionRowMasks[regB]![r]!;
            const next = candMask[r]! & allowed;
            if (next !== 0 && next !== candMask[r]!) {
              candMask[r] = next;
              subsetEliminations += 1;
              eliminated = true;
            }
          }
        }

        const unionCols = regionColSets[i]! | regionColSets[j]!;
        if (popcount16(unionCols) === 2) {
          for (let r = 0; r < gridSize; r += 1) {
            if ((usedRows & (1 << r)) !== 0) continue;
            const allowedInRow = regionRowMasks[regA]![r]! | regionRowMasks[regB]![r]!;
            const disallowedCols = unionCols & ~allowedInRow;
            const next = candMask[r]! & ~disallowedCols;
            if (next !== 0 && next !== candMask[r]!) {
              candMask[r] = next;
              subsetEliminations += 1;
              eliminated = true;
            }
          }
        }
      }
    }

    return eliminated;
  };

  let guard = 0;
  while (placedCount < gridSize && guard < 120) {
    guard += 1;
    if (applyTier0Singles()) {
      continue;
    }
    usedHigherThanTier0 = true;

    if (applyTier1PointingAndShadow()) {
      if (maxTierUsed < 1) maxTierUsed = 1;
      continue;
    }

    if (applyTier2Subsets()) {
      if (maxTierUsed < 2) maxTierUsed = 2;
      continue;
    }

    // Tier 3: Requires bifurcation/lookahead; place one true solution cell and continue grading
    maxTierUsed = 3;
    lookaheadBranches += 1;
    const target = knownSolution ?? solvePuzzle(regions, gridSize, 1).solutions[0];
    if (!target) {
      break;
    }

    let picked: { r: number; c: number; count: number } | null = null;
    for (const cell of target) {
      if ((usedRows & (1 << cell.row)) !== 0) continue;
      const cnt = popcount16(candMask[cell.row]!);
      if (!picked || cnt < picked.count) {
        picked = { r: cell.row, c: cell.col, count: cnt };
      }
    }

    if (!picked || !placeCell(picked.r, picked.c)) {
      break;
    }
  }

  const stats = getRegionStats(regions, gridSize);
  let minRegionSize = gridSize * gridSize;
  let maxRegionSize = 0;
  let irregularRegionCount = 0;

  for (const stat of stats) {
    if (stat.size < minRegionSize) minRegionSize = stat.size;
    if (stat.size > maxRegionSize) maxRegionSize = stat.size;
    const rowSpan = stat.maxRow - stat.minRow + 1;
    const colSpan = stat.maxCol - stat.minCol + 1;
    if (rowSpan >= 2 && colSpan >= 2) {
      irregularRegionCount += 1;
    }
  }

  const score =
    maxTierUsed * 100 +
    pointingEliminations * 6 +
    shadowEliminations * 8 +
    subsetEliminations * 14 +
    lookaheadBranches * 22 +
    Math.max(0, gridSize - initialForcedCount) * 4 +
    irregularRegionCount * 2 +
    (minRegionSize >= 2 ? 18 : 0) +
    (minRegionSize >= 3 ? 16 : 0);

  return {
    tier: maxTierUsed,
    tierLabel: TIER_LABELS[maxTierUsed],
    minRegionSize,
    maxRegionSize,
    initialForcedCount,
    pointingEliminations,
    shadowEliminations,
    subsetEliminations,
    lookaheadBranches,
    irregularRegionCount,
    score,
  };
}
