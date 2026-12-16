import { PANDHIDOKU_REGION_COLORS } from "@/lib/fyugos/pandhidoku/config";
import type { SeededRng } from "@/lib/fyugos/pandhidoku/rng";
import type { CellCoord } from "@/lib/fyugos/pandhidoku/types";

export const ORTHOGONAL_DIRS: readonly (readonly [number, number])[] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const;

export interface RegionGenerationOptions {
  minDesiredSize?: number;
  irregularityBias?: number;
}

export interface RegionStats {
  size: number;
  minRow: number;
  maxRow: number;
  minCol: number;
  maxCol: number;
  isStrip: boolean;
}

/**
 * Returns whether all cells in a region form a single orthogonally connected component.
 */
export function isRegionConnected(
  regions: readonly (readonly number[])[],
  regionId: number,
  gridSize: number,
  excludedRow = -1,
  excludedCol = -1,
): boolean {
  let startRow = -1;
  let startCol = -1;
  let expectedCount = 0;

  for (let r = 0; r < gridSize; r += 1) {
    const rowArr = regions[r]!;
    for (let c = 0; c < gridSize; c += 1) {
      if (r === excludedRow && c === excludedCol) {
        continue;
      }
      if (rowArr[c] === regionId) {
        expectedCount += 1;
        if (startRow === -1) {
          startRow = r;
          startCol = c;
        }
      }
    }
  }

  if (expectedCount === 0) {
    return false;
  }
  if (expectedCount === 1) {
    return true;
  }

  const visited = new Uint8Array(gridSize * gridSize);
  const queueR: number[] = [startRow];
  const queueC: number[] = [startCol];
  visited[startRow * gridSize + startCol] = 1;
  let visitedCount = 0;

  for (let head = 0; head < queueR.length; head += 1) {
    const r = queueR[head]!;
    const c = queueC[head]!;
    visitedCount += 1;

    for (const [dr, dc] of ORTHOGONAL_DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= gridSize || nc < 0 || nc >= gridSize) {
        continue;
      }
      if (nr === excludedRow && nc === excludedCol) {
        continue;
      }
      const flat = nr * gridSize + nc;
      if (!visited[flat] && regions[nr]![nc] === regionId) {
        visited[flat] = 1;
        queueR.push(nr);
        queueC.push(nc);
      }
    }
  }

  return visitedCount === expectedCount;
}

/**
 * Computes bounding boxes and strip detection for every region on the board.
 */
export function getRegionStats(
  regions: readonly (readonly number[])[],
  gridSize: number,
): RegionStats[] {
  const stats: RegionStats[] = Array.from({ length: gridSize }, () => ({
    size: 0,
    minRow: gridSize,
    maxRow: -1,
    minCol: gridSize,
    maxCol: -1,
    isStrip: false,
  }));

  for (let r = 0; r < gridSize; r += 1) {
    for (let c = 0; c < gridSize; c += 1) {
      const id = regions[r]![c]!;
      const entry = stats[id];
      if (!entry) {
        continue;
      }
      entry.size += 1;
      if (r < entry.minRow) entry.minRow = r;
      if (r > entry.maxRow) entry.maxRow = r;
      if (c < entry.minCol) entry.minCol = c;
      if (c > entry.maxCol) entry.maxCol = c;
    }
  }

  for (const entry of stats) {
    if (entry.size >= 3) {
      const rowSpan = entry.maxRow - entry.minRow + 1;
      const colSpan = entry.maxCol - entry.minCol + 1;
      entry.isStrip = rowSpan === 1 || colSpan === 1;
    }
  }

  return stats;
}

/**
 * Returns true if any region of size >= 3 forms a straight 1D horizontal or vertical strip.
 */
export function hasLinearStripRegion(
  regions: readonly (readonly number[])[],
  gridSize: number,
): boolean {
  return getRegionStats(regions, gridSize).some((entry) => entry.isStrip);
}

/**
 * Validates full coverage, non-overlap, connectivity, and optional 1-pig-per-region invariant.
 */
export function validateRegions(
  regions: readonly (readonly number[])[],
  gridSize: number,
  solution?: readonly CellCoord[],
): boolean {
  if (regions.length !== gridSize) {
    return false;
  }

  const counts = new Int32Array(gridSize);
  for (let r = 0; r < gridSize; r += 1) {
    const row = regions[r];
    if (!row || row.length !== gridSize) {
      return false;
    }
    for (let c = 0; c < gridSize; c += 1) {
      const id = row[c]!;
      if (!Number.isInteger(id) || id < 0 || id >= gridSize) {
        return false;
      }
      counts[id]! += 1;
    }
  }

  for (let id = 0; id < gridSize; id += 1) {
    if (counts[id]! < 1) {
      return false;
    }
    if (!isRegionConnected(regions, id, gridSize)) {
      return false;
    }
  }

  if (solution) {
    if (solution.length !== gridSize) {
      return false;
    }
    const regionPigCount = new Int32Array(gridSize);
    for (const cell of solution) {
      if (cell.row < 0 || cell.row >= gridSize || cell.col < 0 || cell.col >= gridSize) {
        return false;
      }
      const id = regions[cell.row]![cell.col]!;
      regionPigCount[id]! += 1;
    }
    for (let id = 0; id < gridSize; id += 1) {
      if (regionPigCount[id] !== 1) {
        return false;
      }
    }
  }

  return true;
}

/**
 * Generates N irregular, orthogonally connected regions seeded around each solution cell.
 */
export function generateOrganicRegions(
  gridSize: number,
  solution: readonly CellCoord[],
  rng: SeededRng,
  options: RegionGenerationOptions = {},
): number[][] {
  const minDesiredSize = options.minDesiredSize ?? 2;
  const irregularityBias = options.irregularityBias ?? 0.65;

  const grid: number[][] = Array.from({ length: gridSize }, () => Array<number>(gridSize).fill(-1));
  const regionSizes = new Int32Array(gridSize);
  const minRows = new Int32Array(gridSize);
  const maxRows = new Int32Array(gridSize);
  const minCols = new Int32Array(gridSize);
  const maxCols = new Int32Array(gridSize);
  const targetSizes = new Float64Array(gridSize);

  const shuffledIds = rng.shuffle(Array.from({ length: gridSize }, (_, i) => i));
  const anchorCount = gridSize >= 8 ? Math.ceil(gridSize * 0.45) : Math.floor(gridSize * 0.35);
  const anchorSet = new Set(shuffledIds.slice(0, anchorCount));

  for (let id = 0; id < gridSize; id += 1) {
    const seed = solution[id]!;
    grid[seed.row]![seed.col] = id;
    regionSizes[id] = 1;
    minRows[id] = seed.row;
    maxRows[id] = seed.row;
    minCols[id] = seed.col;
    maxCols[id] = seed.col;
    if (anchorSet.has(id)) {
      // Compact 2-4 cell anchor regions keep initial ambiguity bounded while creating pointing/shadow clues
      const compactCap = minDesiredSize <= 1 ? 1 + rng.nextInt(3) : 2 + rng.nextInt(3);
      targetSizes[id] = Math.max(minDesiredSize, compactCap);
    } else {
      targetSizes[id] = Math.max(minDesiredSize + 2, gridSize * (1.0 + rng.next() * 0.9));
    }
  }

  const getUnassignedNeighbors = (regionId: number): Array<[number, number]> => {
    const seen = new Set<number>();
    const frontier: Array<[number, number]> = [];
    for (let r = 0; r < gridSize; r += 1) {
      for (let c = 0; c < gridSize; c += 1) {
        if (grid[r]![c] !== regionId) {
          continue;
        }
        for (const [dr, dc] of ORTHOGONAL_DIRS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= gridSize || nc < 0 || nc >= gridSize) {
            continue;
          }
          if (grid[nr]![nc] === -1) {
            const flat = nr * gridSize + nc;
            if (!seen.has(flat)) {
              seen.add(flat);
              frontier.push([nr, nc]);
            }
          }
        }
      }
    }
    return frontier;
  };

  let unassignedRemaining = gridSize * gridSize - gridSize;

  while (unassignedRemaining > 0) {
    // Choose a region that can still grow, prioritizing regions below minDesiredSize / targetSize.
    const growable: Array<{ id: number; frontier: Array<[number, number]>; priority: number }> = [];

    for (let id = 0; id < gridSize; id += 1) {
      const frontier = getUnassignedNeighbors(id);
      if (frontier.length === 0) {
        continue;
      }
      const size = regionSizes[id]!;
      const deficit = targetSizes[id]! - size;
      const smallBoost = size < minDesiredSize ? 30 : 0;
      const priority = smallBoost + deficit * 2 + rng.next() * 2.5;
      growable.push({ id, frontier, priority });
    }

    if (growable.length === 0) {
      break;
    }

    growable.sort((a, b) => b.priority - a.priority);
    const chosen = growable[0]!;
    const regionId = chosen.id;
    const isSingleRow = minRows[regionId]! === maxRows[regionId]!;
    const isSingleCol = minCols[regionId]! === maxCols[regionId]!;

    let bestCell = chosen.frontier[0]!;
    let bestScore = -Infinity;

    for (const [nr, nc] of chosen.frontier) {
      let ownAdjCount = 0;
      let emptyAdjCount = 0;
      for (const [dr, dc] of ORTHOGONAL_DIRS) {
        const ar = nr + dr;
        const ac = nc + dc;
        if (ar < 0 || ar >= gridSize || ac < 0 || ac >= gridSize) {
          continue;
        }
        const val = grid[ar]![ac]!;
        if (val === regionId) ownAdjCount += 1;
        else if (val === -1) emptyAdjCount += 1;
      }

      let score = rng.next() * 4;
      // Strongly discourage creating 1D horizontal/vertical strips.
      if (isSingleRow && nr !== minRows[regionId]!) {
        score += 24;
      }
      if (isSingleCol && nc !== minCols[regionId]!) {
        score += 24;
      }

      // Organic bend preference: touching 1 cell of own region creates winding L/T/Z shapes.
      if (ownAdjCount === 1) {
        score += 5 * irregularityBias;
      } else if (ownAdjCount >= 2) {
        score += 3 * (1 - irregularityBias);
      }

      // Slightly discourage sealing off isolated dead-end pockets unnecessarily.
      if (emptyAdjCount === 0) {
        score -= 1.2;
      }

      if (score > bestScore) {
        bestScore = score;
        bestCell = [nr, nc];
      }
    }

    const [pickR, pickC] = bestCell;
    grid[pickR]![pickC] = regionId;
    regionSizes[regionId]! += 1;
    if (pickR < minRows[regionId]!) minRows[regionId] = pickR;
    if (pickR > maxRows[regionId]!) maxRows[regionId] = pickR;
    if (pickC < minCols[regionId]!) minCols[regionId] = pickC;
    if (pickC > maxCols[regionId]!) maxCols[regionId] = pickC;
    unassignedRemaining -= 1;
  }

  return grid;
}

/**
 * Remaps region IDs (0..N-1) so adjacent regions avoid clustering near-similar color indices.
 */
export function remapRegionsForColorContrast(
  regions: number[][],
  gridSize: number,
  solution: readonly CellCoord[],
): { regions: number[][]; solution: CellCoord[] } {
  const neighbors = Array.from({ length: gridSize }, () => new Set<number>());

  for (let r = 0; r < gridSize; r += 1) {
    for (let c = 0; c < gridSize; c += 1) {
      const id = regions[r]![c]!;
      if (r + 1 < gridSize) {
        const down = regions[r + 1]![c]!;
        if (down !== id) {
          neighbors[id]!.add(down);
          neighbors[down]!.add(id);
        }
      }
      if (c + 1 < gridSize) {
        const right = regions[r]![c + 1]!;
        if (right !== id) {
          neighbors[id]!.add(right);
          neighbors[right]!.add(id);
        }
      }
    }
  }

  const paletteCount = Math.min(gridSize, PANDHIDOKU_REGION_COLORS.length);
  const order = Array.from({ length: gridSize }, (_, i) => i).sort(
    (a, b) => neighbors[b]!.size - neighbors[a]!.size,
  );
  const usedPaletteIndices = new Set<number>();
  const colorMap = new Int32Array(gridSize).fill(-1);

  for (const regionId of order) {
    const neighborColors: number[] = [];
    for (const nbr of neighbors[regionId]!) {
      if (colorMap[nbr]! !== -1) {
        neighborColors.push(colorMap[nbr]!);
      }
    }

    let bestColor = 0;
    let bestDistance = -1;

    for (let candidate = 0; candidate < paletteCount; candidate += 1) {
      if (usedPaletteIndices.has(candidate)) {
        continue;
      }
      let minDist = paletteCount;
      for (const nc of neighborColors) {
        const cyclicDist = Math.min(
          Math.abs(candidate - nc),
          paletteCount - Math.abs(candidate - nc),
        );
        if (cyclicDist < minDist) {
          minDist = cyclicDist;
        }
      }
      if (minDist > bestDistance) {
        bestDistance = minDist;
        bestColor = candidate;
      }
    }

    colorMap[regionId] = bestColor;
    usedPaletteIndices.add(bestColor);
  }

  const remappedGrid = regions.map((row) => row.map((id) => colorMap[id]!));
  const remappedSolution: CellCoord[] = Array.from({ length: gridSize });
  for (let oldId = 0; oldId < gridSize; oldId += 1) {
    const newId = colorMap[oldId]!;
    remappedSolution[newId] = { ...solution[oldId]! };
  }

  return { regions: remappedGrid, solution: remappedSolution };
}
