// Meowdoku puzzle engine: seeded generation with a guaranteed unique solution.
//
// Rules: an n×n board split into n colored regions. Exactly one cat per
// region, per row and per column, and no two cats may touch (including
// diagonally).
//
// Generation: place a valid cat set, grow connected regions around each cat,
// then repeatedly find an alternative solution and recolor one of its cells
// into a neighbouring region (keeping the donor region connected) until the
// intended solution is the only one left.

export interface Puzzle {
  n: number;
  /** region id per cell, row-major */
  regions: number[][];
  /** solution column per row */
  solution: number[];
  /** color slot per region id (permuted so neighbours contrast) */
  regionColors: number[];
  seed: string;
}

function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], r: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    const tmp = arr[i] as T;
    arr[i] = arr[j] as T;
    arr[j] = tmp;
  }
  return arr;
}

const DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

function placeCats(n: number, r: () => number): number[] {
  const cols: number[] = [];
  const used = new Set<number>();
  const bt = (row: number): boolean => {
    if (row === n) return true;
    for (const c of shuffle(
      Array.from({ length: n }, (_, i) => i),
      r,
    )) {
      if (used.has(c)) continue;
      const prev = cols[row - 1];
      if (row > 0 && prev !== undefined && Math.abs(c - prev) <= 1) continue;
      cols.push(c);
      used.add(c);
      if (bt(row + 1)) return true;
      cols.pop();
      used.delete(c);
    }
    return false;
  };
  bt(0);
  return cols;
}

function growRegions(n: number, cats: number[], r: () => number): number[][] {
  const reg: number[][] = Array.from({ length: n }, () => Array<number>(n).fill(-1));
  cats.forEach((c, row) => {
    const line = reg[row];
    if (line) line[c] = row;
  });
  const sizes = Array<number>(n).fill(1);
  let remaining = n * n - n;
  while (remaining > 0) {
    const frontier: { row: number; col: number; opts: number[] }[] = [];
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (reg[i]?.[j] !== -1) continue;
        const opts = new Set<number>();
        for (const [di, dj] of DIRS) {
          const v = reg[i + di]?.[j + dj];
          if (v !== undefined && v !== -1) opts.add(v);
        }
        if (opts.size) frontier.push({ row: i, col: j, opts: [...opts] });
      }
    }
    const cell = frontier[Math.floor(r() * frontier.length)];
    if (!cell) break;
    const opts = shuffle(cell.opts, r).sort(
      (a, b) => (sizes[a] ?? 0) - (sizes[b] ?? 0),
    );
    const pick =
      r() < 0.7 ? (opts[0] as number) : (opts[Math.floor(r() * opts.length)] as number);
    const line = reg[cell.row];
    if (line) line[cell.col] = pick;
    sizes[pick] = (sizes[pick] ?? 0) + 1;
    remaining--;
  }
  return reg;
}

/** First solution different from `intended`, or null when unique. */
function findAlt(n: number, reg: number[][], intended: number[]): number[] | null {
  const usedCol = new Set<number>();
  const usedReg = new Set<number>();
  const cols: number[] = [];
  let found: number[] | null = null;
  const bt = (row: number) => {
    if (found) return;
    if (row === n) {
      if (cols.some((c, i) => c !== intended[i])) found = [...cols];
      return;
    }
    for (let c = 0; c < n; c++) {
      if (usedCol.has(c)) continue;
      const g = reg[row]?.[c];
      if (g === undefined || usedReg.has(g)) continue;
      const prev = cols[row - 1];
      if (row > 0 && prev !== undefined && Math.abs(c - prev) <= 1) continue;
      cols.push(c);
      usedCol.add(c);
      usedReg.add(g);
      bt(row + 1);
      cols.pop();
      usedCol.delete(c);
      usedReg.delete(g);
      if (found) return;
    }
  };
  bt(0);
  return found;
}

function regionConnected(
  n: number,
  reg: number[][],
  g: number,
  excludeR: number,
  excludeC: number,
): boolean {
  let total = 0;
  let start: [number, number] | null = null;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (reg[i]?.[j] === g && !(i === excludeR && j === excludeC)) {
        total++;
        if (!start) start = [i, j];
      }
    }
  }
  if (total === 0 || !start) return false;
  const seen = new Set<string>([start.join(",")]);
  const stack: [number, number][] = [start];
  while (stack.length) {
    const cur = stack.pop() as [number, number];
    const [i, j] = cur;
    for (const [di, dj] of DIRS) {
      const ni = i + di;
      const nj = j + dj;
      const key = `${ni},${nj}`;
      if (
        ni >= 0 &&
        ni < n &&
        nj >= 0 &&
        nj < n &&
        reg[ni]?.[nj] === g &&
        !(ni === excludeR && nj === excludeC) &&
        !seen.has(key)
      ) {
        seen.add(key);
        stack.push([ni, nj]);
      }
    }
  }
  return seen.size === total;
}

export function generatePuzzle(n: number, seed: string): Puzzle {
  const r = makeRng(hashSeed(seed));
  for (let restart = 0; restart < 80; restart++) {
    const cats = placeCats(n, r);
    const reg = growRegions(n, cats, r);
    let unique = false;
    for (let iter = 0; iter < 300; iter++) {
      const alt = findAlt(n, reg, cats);
      if (!alt) {
        unique = true;
        break;
      }
      const candidates = shuffle(
        alt
          .map((col, row) => ({ row, col }))
          .filter(({ row, col }) => cats[row] !== col),
        r,
      );
      let moved = false;
      for (const { row, col } of candidates) {
        const cur = reg[row]?.[col];
        if (cur === undefined) continue;
        const neighbours = new Set<number>();
        for (const [di, dj] of DIRS) {
          const v = reg[row + di]?.[col + dj];
          if (v !== undefined && v !== cur) neighbours.add(v);
        }
        for (const target of shuffle([...neighbours], r)) {
          if (regionConnected(n, reg, cur, row, col)) {
            const line = reg[row];
            if (line) line[col] = target;
            moved = true;
            break;
          }
        }
        if (moved) break;
      }
      if (!moved) break;
    }
    if (unique) {
      return {
        n,
        regions: reg,
        solution: cats,
        regionColors: permuteColors(n, reg, r),
        seed,
      };
    }
  }
  // Extremely defensive fallback: a smaller board always succeeds quickly.
  if (n > 5) return generatePuzzle(n - 1, `${seed}-fallback`);
  throw new Error("puzzle generation failed");
}

/** Assign color slots so adjacent regions rarely get similar hues. */
function permuteColors(n: number, reg: number[][], r: () => number): number[] {
  const slots = shuffle(
    Array.from({ length: 9 }, (_, i) => i),
    r,
  ).slice(0, n);
  // A few improvement passes: swap slots when neighbours clash in hue order.
  const similar = (a: number, b: number) => Math.abs(a - b) <= 1;
  const clashScore = (assign: number[]) => {
    let score = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const g = reg[i]?.[j];
        if (g === undefined) continue;
        for (const [di, dj] of [
          [1, 0],
          [0, 1],
        ] as const) {
          const h = reg[i + di]?.[j + dj];
          if (h !== undefined && h !== g) {
            const a = assign[g];
            const b = assign[h];
            if (a !== undefined && b !== undefined && similar(a, b)) score++;
          }
        }
      }
    }
    return score;
  };
  let best = clashScore(slots);
  for (let pass = 0; pass < 40 && best > 0; pass++) {
    const i = Math.floor(r() * n);
    const j = Math.floor(r() * n);
    if (i === j) continue;
    const tmp = slots[i] as number;
    slots[i] = slots[j] as number;
    slots[j] = tmp;
    const score = clashScore(slots);
    if (score <= best) {
      best = score;
    } else {
      const back = slots[i] as number;
      slots[i] = slots[j] as number;
      slots[j] = back;
    }
  }
  return slots;
}

export const REGION_PALETTE = [
  { name: "粉紅", bg: "#f9c6d8" },
  { name: "蜜桃", bg: "#ffd9b3" },
  { name: "奶油黃", bg: "#f7e8a0" },
  { name: "薄荷", bg: "#b5e6c8" },
  { name: "天空藍", bg: "#a8d8f0" },
  { name: "薰衣草", bg: "#d3bdf2" },
  { name: "珊瑚", bg: "#ffb3a7" },
  { name: "霧藍", bg: "#b8c9e2" },
  { name: "玫瑰", bg: "#f2b8c6" },
] as const;

/** Level schedule: 60 levels, board grows 5×5 → 9×9. */
export function levelSize(level: number): number {
  if (level <= 5) return 5;
  if (level <= 12) return 6;
  if (level <= 24) return 7;
  if (level <= 40) return 8;
  return 9;
}

export const TOTAL_LEVELS = 60;
