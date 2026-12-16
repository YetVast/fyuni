import { validateRegions } from "@/lib/fyugos/pandhidoku/regions";
import { isValidSolution } from "@/lib/fyugos/pandhidoku/solution";
import type { CellCoord } from "@/lib/fyugos/pandhidoku/types";

export interface SolverResult {
  count: number;
  solutions: CellCoord[][];
}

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
 * Exact bitmask + MRV + constraint-propagation solver counting valid solutions up to `limit` (default 2).
 * Terminates immediately as soon as `limit` distinct solutions are found.
 */
export function solvePuzzle(
  regions: readonly (readonly number[])[],
  gridSize: number,
  limit = 2,
): SolverResult {
  if (gridSize < 1 || gridSize > 15 || regions.length !== gridSize) {
    return { count: 0, solutions: [] };
  }

  const allMask = (1 << gridSize) - 1;
  const cellRegion = new Int32Array(gridSize * gridSize);
  const regionCells: number[][] = Array.from({ length: gridSize }, () => []);
  const regionRowMasks: Uint16Array[] = Array.from(
    { length: gridSize },
    () => new Uint16Array(gridSize),
  );

  for (let r = 0; r < gridSize; r += 1) {
    const row = regions[r];
    if (!row || row.length !== gridSize) {
      return { count: 0, solutions: [] };
    }
    for (let c = 0; c < gridSize; c += 1) {
      const reg = row[c]!;
      if (reg < 0 || reg >= gridSize) {
        return { count: 0, solutions: [] };
      }
      cellRegion[r * gridSize + c] = reg;
      regionCells[reg]!.push(r * gridSize + c);
      regionRowMasks[reg]![r]! |= 1 << c;
    }
  }

  for (let reg = 0; reg < gridSize; reg += 1) {
    if (regionCells[reg]!.length === 0) {
      return { count: 0, solutions: [] };
    }
  }

  const solutions: CellCoord[][] = [];

  const search = (
    candMask: Uint16Array,
    placedCol: Int8Array,
    usedRows: number,
    usedCols: number,
    usedRegions: number,
  ): void => {
    if (solutions.length >= limit) {
      return;
    }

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

      placedCol[r] = c;
      usedRows |= rowBit;
      usedCols |= colBit;
      usedRegions |= regBit;
      candMask[r] = colBit;

      let adjMask = colBit;
      if (c > 0) adjMask |= 1 << (c - 1);
      if (c + 1 < gridSize) adjMask |= 1 << (c + 1);

      const regMaskArr = regionRowMasks[reg]!;
      for (let rr = 0; rr < gridSize; rr += 1) {
        if ((usedRows & (1 << rr)) !== 0) {
          continue;
        }
        let nextMask = candMask[rr]! & ~colBit & ~regMaskArr[rr]!;
        if (rr === r - 1 || rr === r + 1) {
          nextMask &= ~adjMask;
        }
        if (nextMask === 0) {
          return false;
        }
        candMask[rr] = nextMask;
      }

      return true;
    };

    // Constraint propagation to fixed point: forced row/col/region singles + region pointing.
    let changed = true;
    while (changed) {
      changed = false;

      // 1. Row singles
      for (let r = 0; r < gridSize; r += 1) {
        if ((usedRows & (1 << r)) !== 0) {
          continue;
        }
        const mask = candMask[r]!;
        if (mask === 0) {
          return;
        }
        if ((mask & (mask - 1)) === 0) {
          const c = lowestSetBitIndex(mask);
          if (!placeCell(r, c)) {
            return;
          }
          changed = true;
        }
      }

      // 2. Column singles
      for (let c = 0; c < gridSize; c += 1) {
        if ((usedCols & (1 << c)) !== 0) {
          continue;
        }
        const colBit = 1 << c;
        let count = 0;
        let onlyRow = -1;
        for (let r = 0; r < gridSize; r += 1) {
          if ((usedRows & (1 << r)) === 0 && (candMask[r]! & colBit) !== 0) {
            count += 1;
            onlyRow = r;
            if (count > 1) break;
          }
        }
        if (count === 0) {
          return;
        }
        if (count === 1) {
          if (!placeCell(onlyRow, c)) {
            return;
          }
          changed = true;
        }
      }

      // 3. Region singles and row/col pointing
      for (let reg = 0; reg < gridSize; reg += 1) {
        if ((usedRegions & (1 << reg)) !== 0) {
          continue;
        }
        let count = 0;
        let onlyR = -1;
        let onlyC = -1;
        let singleRow = -2;
        let singleCol = -2;

        for (const flat of regionCells[reg]!) {
          const r = Math.floor(flat / gridSize);
          const c = flat % gridSize;
          if ((usedRows & (1 << r)) !== 0 || (candMask[r]! & (1 << c)) === 0) {
            continue;
          }
          count += 1;
          onlyR = r;
          onlyC = c;
          singleRow = singleRow === -2 ? r : singleRow === r ? r : -1;
          singleCol = singleCol === -2 ? c : singleCol === c ? c : -1;
        }

        if (count === 0) {
          return;
        }
        if (count === 1) {
          if (!placeCell(onlyR, onlyC)) {
            return;
          }
          changed = true;
          continue;
        }
        if (singleRow >= 0) {
          const restricted = candMask[singleRow]! & regionRowMasks[reg]![singleRow]!;
          if (restricted === 0) {
            return;
          }
          if (restricted !== candMask[singleRow]!) {
            candMask[singleRow] = restricted;
            changed = true;
          }
        }
        if (singleCol >= 0) {
          const colBit = 1 << singleCol;
          for (let r = 0; r < gridSize; r += 1) {
            if ((usedRows & (1 << r)) !== 0) {
              continue;
            }
            if ((regionRowMasks[reg]![r]! & colBit) === 0 && (candMask[r]! & colBit) !== 0) {
              const next = candMask[r]! & ~colBit;
              if (next === 0) {
                return;
              }
              candMask[r] = next;
              changed = true;
            }
          }
        }
      }
    }

    if (usedRows === allMask) {
      if (usedCols === allMask && usedRegions === allMask) {
        solutions.push(
          Array.from({ length: gridSize }, (_, r) => ({
            row: r,
            col: placedCol[r]!,
          })),
        );
      }
      return;
    }

    // MRV selection across rows, columns, and regions.
    let bestCount = gridSize * gridSize + 1;
    let branchCells: Array<[number, number]> = [];

    for (let r = 0; r < gridSize; r += 1) {
      if ((usedRows & (1 << r)) !== 0) continue;
      const mask = candMask[r]!;
      const cnt = popcount16(mask);
      if (cnt < bestCount) {
        bestCount = cnt;
        branchCells = [];
        for (let c = 0; c < gridSize; c += 1) {
          if ((mask & (1 << c)) !== 0) {
            branchCells.push([r, c]);
          }
        }
        if (bestCount === 2) break;
      }
    }

    if (bestCount > 2) {
      for (let reg = 0; reg < gridSize; reg += 1) {
        if ((usedRegions & (1 << reg)) !== 0) continue;
        const candidates: Array<[number, number]> = [];
        for (const flat of regionCells[reg]!) {
          const r = Math.floor(flat / gridSize);
          const c = flat % gridSize;
          if ((usedRows & (1 << r)) === 0 && (candMask[r]! & (1 << c)) !== 0) {
            candidates.push([r, c]);
          }
        }
        if (candidates.length < bestCount) {
          bestCount = candidates.length;
          branchCells = candidates;
          if (bestCount === 2) break;
        }
      }
    }

    for (const [br, bc] of branchCells) {
      if (solutions.length >= limit) {
        return;
      }
      const nextCand = new Uint16Array(candMask);
      const nextPlaced = new Int8Array(placedCol);
      let nextRows = usedRows;
      let nextCols = usedCols;
      let nextRegions = usedRegions;

      const reg = cellRegion[br * gridSize + bc]!;
      nextPlaced[br] = bc;
      nextRows |= 1 << br;
      nextCols |= 1 << bc;
      nextRegions |= 1 << reg;
      nextCand[br] = 1 << bc;

      let adjMask = 1 << bc;
      if (bc > 0) adjMask |= 1 << (bc - 1);
      if (bc + 1 < gridSize) adjMask |= 1 << (bc + 1);

      let valid = true;
      const regMaskArr = regionRowMasks[reg]!;
      for (let rr = 0; rr < gridSize; rr += 1) {
        if ((nextRows & (1 << rr)) !== 0) continue;
        let m = nextCand[rr]! & ~(1 << bc) & ~regMaskArr[rr]!;
        if (rr === br - 1 || rr === br + 1) {
          m &= ~adjMask;
        }
        if (m === 0) {
          valid = false;
          break;
        }
        nextCand[rr] = m;
      }

      if (valid) {
        search(nextCand, nextPlaced, nextRows, nextCols, nextRegions);
      }
    }
  };

  const initCand = new Uint16Array(gridSize).fill(allMask);
  const initPlaced = new Int8Array(gridSize).fill(-1);
  search(initCand, initPlaced, 0, 0, 0);

  return {
    count: solutions.length,
    solutions,
  };
}

/**
 * Validates structural invariants and guarantees the puzzle has strictly one valid solution.
 */
export function verifyUniquePuzzle(
  regions: readonly (readonly number[])[],
  gridSize: number,
): { unique: boolean; solution: CellCoord[] | null; solutionCount: number } {
  if (!validateRegions(regions, gridSize)) {
    return { unique: false, solution: null, solutionCount: 0 };
  }

  const solved = solvePuzzle(regions, gridSize, 2);
  if (solved.count !== 1) {
    return {
      unique: false,
      solution: null,
      solutionCount: solved.count,
    };
  }

  const candidateSolution = solved.solutions[0]!;
  if (
    !isValidSolution(candidateSolution, gridSize) ||
    !validateRegions(regions, gridSize, candidateSolution)
  ) {
    return { unique: false, solution: null, solutionCount: 0 };
  }

  return {
    unique: true,
    solution: candidateSolution,
    solutionCount: 1,
  };
}
