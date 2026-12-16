import type { SeededRng } from "@/lib/fyugos/pandhidoku/rng";
import type { CellCoord, PandhidokuGridSize } from "@/lib/fyugos/pandhidoku/types";

/**
 * Generates a valid N-pig arrangement (one per row, one per column, no orthogonal or diagonal adjacency).
 * Because each row holds exactly one pig, checking |col(r) - col(r-1)| >= 2 guarantees zero touching.
 */
export function generateSolution(size: PandhidokuGridSize, rng: SeededRng): CellCoord[] {
  const colsByRow = new Int8Array(size);
  const usedCols = new Uint8Array(size);

  const backtrack = (row: number): boolean => {
    if (row === size) {
      return true;
    }

    const candidates: number[] = [];
    const prevCol = row > 0 ? colsByRow[row - 1]! : -10;

    for (let col = 0; col < size; col += 1) {
      if (usedCols[col]) {
        continue;
      }
      if (row > 0 && Math.abs(col - prevCol) <= 1) {
        continue;
      }
      candidates.push(col);
    }

    const shuffled = rng.shuffle(candidates);
    for (const col of shuffled) {
      colsByRow[row] = col;
      usedCols[col] = 1;
      if (backtrack(row + 1)) {
        return true;
      }
      usedCols[col] = 0;
    }

    return false;
  };

  if (!backtrack(0)) {
    throw new Error(`Unable to generate a valid Pandhidoku solution for size ${size}.`);
  }

  return Array.from({ length: size }, (_, row) => ({
    row,
    col: colsByRow[row]!,
  }));
}

/**
 * Verifies row, column, and 8-neighbor no-touching invariants for a complete N-pig placement set.
 */
export function isValidSolution(placements: readonly CellCoord[], size: number): boolean {
  if (placements.length !== size) {
    return false;
  }

  const seenRows = new Set<number>();
  const seenCols = new Set<number>();

  for (let i = 0; i < placements.length; i += 1) {
    const cell = placements[i]!;
    if (
      !Number.isInteger(cell.row) ||
      !Number.isInteger(cell.col) ||
      cell.row < 0 ||
      cell.row >= size ||
      cell.col < 0 ||
      cell.col >= size
    ) {
      return false;
    }
    if (seenRows.has(cell.row) || seenCols.has(cell.col)) {
      return false;
    }
    seenRows.add(cell.row);
    seenCols.add(cell.col);

    for (let j = i + 1; j < placements.length; j += 1) {
      const other = placements[j]!;
      const dr = Math.abs(cell.row - other.row);
      const dc = Math.abs(cell.col - other.col);
      if (dr <= 1 && dc <= 1) {
        return false;
      }
    }
  }

  return true;
}

/**
 * Checks whether two row-normalized or arbitrary N-pig solutions contain the exact same coordinates.
 */
export function solutionsEqual(a: readonly CellCoord[], b: readonly CellCoord[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  const setA = new Set(a.map((cell) => `${cell.row}:${cell.col}`));
  if (setA.size !== a.length) {
    return false;
  }
  return b.every((cell) => setA.has(`${cell.row}:${cell.col}`));
}
