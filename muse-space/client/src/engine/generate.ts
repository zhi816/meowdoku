/**
 * Puzzle generator.
 *
 * 1. Seat n cats: one per row and column, none touching.
 * 2. Grow n connected patches outward from the cats.
 * 3. While a second answer exists, hand one of its cells to a neighbouring
 *    patch (keeping every patch connected) until the answer is unique.
 * 4. Grade it with the logic solver; reject boards that need guessing.
 */
import { makeRng, shuffle, type Rng } from "./rng";
import { grade } from "./solver";
import type { Puzzle } from "./types";

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

function seatCats(n: number, r: Rng): number[] | null {
  const cols: number[] = [];
  const used = Array<boolean>(n).fill(false);
  let budget = 20000;
  const bt = (row: number): boolean => {
    if (row === n) return true;
    if (--budget < 0) return false;
    for (const c of shuffle(
      Array.from({ length: n }, (_, i) => i),
      r,
    )) {
      if (used[c]) continue;
      if (row > 0 && Math.abs(c - cols[row - 1]!) <= 1) continue;
      cols.push(c);
      used[c] = true;
      if (bt(row + 1)) return true;
      cols.pop();
      used[c] = false;
    }
    return false;
  };
  return bt(0) ? cols : null;
}

function growPatches(n: number, cats: number[], r: Rng): number[] {
  const reg = Array<number>(n * n).fill(-1);
  const size = Array<number>(n).fill(1);
  // each patch gets a random appetite so sizes vary (tiny and sprawling patches)
  const appetite = Array.from({ length: n }, () => 0.35 + r() * 1.3);
  cats.forEach((c, row) => (reg[row * n + c] = row));
  let left = n * n - n;
  while (left > 0) {
    const frontier: { i: number; opts: number[] }[] = [];
    for (let i = 0; i < n * n; i++) {
      if (reg[i] !== -1) continue;
      const rr = Math.floor(i / n);
      const cc = i % n;
      const opts = new Set<number>();
      for (const [dr, dc] of DIRS) {
        const r2 = rr + dr;
        const c2 = cc + dc;
        if (r2 < 0 || r2 >= n || c2 < 0 || c2 >= n) continue;
        const v = reg[r2 * n + c2]!;
        if (v !== -1) opts.add(v);
      }
      if (opts.size) frontier.push({ i, opts: [...opts] });
    }
    const cell = frontier[Math.floor(r() * frontier.length)]!;
    // weighted pick by appetite / size
    const weights = cell.opts.map((p) => appetite[p]! / Math.sqrt(size[p]!));
    let t = r() * weights.reduce((a, b) => a + b, 0);
    let pick = cell.opts[0]!;
    for (let k = 0; k < cell.opts.length; k++) {
      t -= weights[k]!;
      if (t <= 0) {
        pick = cell.opts[k]!;
        break;
      }
    }
    reg[cell.i] = pick;
    size[pick]!++;
    left--;
  }
  return reg;
}

/** Up to `limit` solutions (as column-per-row arrays). */
export function countSolutions(n: number, reg: number[], limit = 2): number[][] {
  const out: number[][] = [];
  const usedCol = Array<boolean>(n).fill(false);
  const usedReg = Array<boolean>(n).fill(false);
  const cols: number[] = [];
  const bt = (row: number) => {
    if (out.length >= limit) return;
    if (row === n) {
      out.push(cols.slice());
      return;
    }
    for (let c = 0; c < n; c++) {
      if (usedCol[c]) continue;
      const g = reg[row * n + c]!;
      if (usedReg[g]) continue;
      if (row > 0 && Math.abs(c - cols[row - 1]!) <= 1) continue;
      cols.push(c);
      usedCol[c] = usedReg[g] = true;
      bt(row + 1);
      cols.pop();
      usedCol[c] = usedReg[g] = false;
      if (out.length >= limit) return;
    }
  };
  bt(0);
  return out;
}

function connectedWithout(n: number, reg: number[], g: number, skip: number): boolean {
  let start = -1;
  let total = 0;
  for (let i = 0; i < n * n; i++)
    if (reg[i] === g && i !== skip) {
      total++;
      if (start < 0) start = i;
    }
  if (total === 0) return false;
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length) {
    const i = stack.pop()!;
    const rr = Math.floor(i / n);
    const cc = i % n;
    for (const [dr, dc] of DIRS) {
      const r2 = rr + dr;
      const c2 = cc + dc;
      if (r2 < 0 || r2 >= n || c2 < 0 || c2 >= n) continue;
      const j = r2 * n + c2;
      if (j !== skip && reg[j] === g && !seen.has(j)) {
        seen.add(j);
        stack.push(j);
      }
    }
  }
  return seen.size === total;
}

function makeUnique(n: number, reg: number[], cats: number[], r: Rng): boolean {
  for (let iter = 0; iter < 400; iter++) {
    const sols = countSolutions(n, reg, 2);
    const alt = sols.find((s) => s.some((c, i) => c !== cats[i]));
    if (!alt) return sols.length === 1;
    const cells = shuffle(
      alt.map((c, row) => row * n + c).filter((i) => cats[Math.floor(i / n)] !== i % n),
      r,
    );
    let moved = false;
    for (const i of cells) {
      const cur = reg[i]!;
      const rr = Math.floor(i / n);
      const cc = i % n;
      const nb = new Set<number>();
      for (const [dr, dc] of DIRS) {
        const r2 = rr + dr;
        const c2 = cc + dc;
        if (r2 < 0 || r2 >= n || c2 < 0 || c2 >= n) continue;
        const v = reg[r2 * n + c2]!;
        if (v !== cur) nb.add(v);
      }
      if (!nb.size || !connectedWithout(n, reg, cur, i)) continue;
      reg[i] = shuffle([...nb], r)[0]!;
      moved = true;
      break;
    }
    if (!moved) return false;
  }
  return false;
}

/** Give every patch a fabric so touching patches never share or neighbour hues. */
export function assignFabrics(n: number, reg: number[], r: Rng, slots = 10): number[] {
  const adj = Array.from({ length: n }, () => new Set<number>());
  for (let i = 0; i < n * n; i++) {
    const rr = Math.floor(i / n);
    const cc = i % n;
    for (const [dr, dc] of [
      [0, 1],
      [1, 0],
      [1, 1],
      [1, -1],
    ] as const) {
      const r2 = rr + dr;
      const c2 = cc + dc;
      if (r2 >= n || c2 < 0 || c2 >= n) continue;
      const a = reg[i]!;
      const b = reg[r2 * n + c2]!;
      if (a !== b) {
        adj[a]!.add(b);
        adj[b]!.add(a);
      }
    }
  }
  const hueDist = (a: number, b: number) => {
    const d = Math.abs(a - b);
    return Math.min(d, slots - d);
  };
  let best: number[] = [];
  let bestScore = Infinity;
  for (let attempt = 0; attempt < 60; attempt++) {
    const pick = shuffle(
      Array.from({ length: slots }, (_, i) => i),
      r,
    ).slice(0, n);
    let score = 0;
    for (let a = 0; a < n; a++)
      for (const b of adj[a]!) if (a < b && hueDist(pick[a]!, pick[b]!) <= 1) score++;
    if (score < bestScore) {
      bestScore = score;
      best = pick;
      if (score === 0) break;
    }
  }
  return best;
}

export interface GenOptions {
  /** accept only these difficulties (1..5) */
  want?: number[];
  maxTries?: number;
}

export function generate(n: number, seed: string, opts: GenOptions = {}): Puzzle {
  const r = makeRng(seed);
  const want = opts.want ?? [1, 2, 3, 4];
  const maxTries = opts.maxTries ?? 400;
  let fallback: Puzzle | null = null;
  for (let t = 0; t < maxTries; t++) {
    const cats = seatCats(n, r);
    if (!cats) continue;
    const reg = growPatches(n, cats, r);
    if (!makeUnique(n, reg, cats, r)) continue;
    const gr = grade(n, reg);
    if (!gr.solved || gr.difficulty >= 5) continue;
    const p: Puzzle = {
      id: seed,
      n,
      regions: reg,
      solution: cats,
      colors: assignFabrics(n, reg, r),
      difficulty: gr.difficulty,
    };
    if (want.includes(gr.difficulty)) return p;
    if (!fallback || Math.abs(gr.difficulty - want[0]!) < Math.abs(fallback.difficulty - want[0]!))
      fallback = p;
  }
  if (fallback) return fallback;
  throw new Error(`could not generate ${n}x${n} for ${seed}`);
}

/** Compact text form: patch letters row-major, then "|" + solution digits. */
export function encode(p: Puzzle): string {
  const letters = p.regions.map((g) => String.fromCharCode(65 + g)).join("");
  return `${p.n}:${letters}:${p.solution.join(".")}:${p.colors.join(".")}:${p.difficulty}`;
}

export function decode(id: string, s: string): Puzzle {
  const [n, letters, sol, colors, diff] = s.split(":");
  return {
    id,
    n: Number(n),
    regions: [...letters!].map((ch) => ch.charCodeAt(0) - 65),
    solution: sol!.split(".").map(Number),
    colors: colors!.split(".").map(Number),
    difficulty: Number(diff),
  };
}
