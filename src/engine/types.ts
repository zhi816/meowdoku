/**
 * A board is n×n cells split into n patches (regions). The answer holds
 * exactly one cat per row, per column and per patch, and no two cats touch,
 * diagonals included.
 */
export interface Puzzle {
  id: string;
  n: number;
  /** patch id per cell, row-major, values 0..n-1 */
  regions: number[];
  /** column of the cat in each row */
  solution: number[];
  /** fabric slot per patch id, chosen so neighbouring patches contrast */
  colors: number[];
  /** 1 (gentle) … 5 (fiendish), from the logic solver */
  difficulty: number;
}

/** Player mark per cell. */
export const EMPTY = 0;
export const CROSS = 1;
export const CAT = 2;
export type Mark = 0 | 1 | 2;
