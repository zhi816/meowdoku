/**
 * Logic solver. It works like a careful human: it never guesses, it only
 * applies named deductions. The same steps drive puzzle grading (which
 * deductions a board needs) and the in-game hint ("why can this cell not
 * hold a cat?").
 */

export type Technique =
  | "cat-shadow" // a placed cat rules out its row, column, patch and 8 neighbours
  | "last-spot" // a row, column or patch has only one free cell left
  | "squeeze" // a cat here would leave some row/column/patch with no room
  | "corral" // k patches live inside k rows (or columns), so those lines are theirs
  | "what-if"; // a short chain from this cell runs into a contradiction

export const TECHNIQUE_LEVEL: Record<Technique, number> = {
  "cat-shadow": 0,
  "last-spot": 1,
  squeeze: 2,
  corral: 3,
  "what-if": 5,
};

export interface Step {
  technique: Technique;
  /** cells (index r*n+c) that become a cat */
  place: number[];
  /** cells that are ruled out */
  eliminate: number[];
  /** cells that explain the step (the unit, the corral, the blocking cat) */
  focus: number[];
  /** short human explanation, Traditional Chinese */
  text: string;
  /** corral size, for grading */
  k?: number;
}

export interface Grid {
  n: number;
  regions: number[];
  /** true when a cat may still sit in this cell */
  open: boolean[];
  /** true when a cat sits here */
  cat: boolean[];
}

export function newGrid(n: number, regions: number[]): Grid {
  return {
    n,
    regions,
    open: Array<boolean>(n * n).fill(true),
    cat: Array<boolean>(n * n).fill(false),
  };
}

export function cloneGrid(g: Grid): Grid {
  return { n: g.n, regions: g.regions, open: g.open.slice(), cat: g.cat.slice() };
}

/** Units: rows 0..n-1, columns n..2n-1, patches 2n..3n-1. */
export function unitCells(n: number, regions: number[]): number[][] {
  const units: number[][] = [];
  for (let r = 0; r < n; r++) units.push(Array.from({ length: n }, (_, c) => r * n + c));
  for (let c = 0; c < n; c++) units.push(Array.from({ length: n }, (_, r) => r * n + c));
  for (let g = 0; g < n; g++) units.push([]);
  regions.forEach((g, i) => units[2 * n + g]!.push(i));
  return units;
}

export function unitName(n: number, u: number): string {
  if (u < n) return `第 ${u + 1} 列`;
  if (u < 2 * n) return `第 ${u - n + 1} 行`;
  return "這塊拼布";
}

/** Every cell a cat at `i` rules out (excluding `i`). */
export function shadowOf(n: number, regions: number[], i: number): number[] {
  const r = Math.floor(i / n);
  const c = i % n;
  const out = new Set<number>();
  for (let k = 0; k < n; k++) {
    out.add(r * n + k);
    out.add(k * n + c);
  }
  regions.forEach((g, j) => {
    if (g === regions[i]) out.add(j);
  });
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && rr < n && cc >= 0 && cc < n) out.add(rr * n + cc);
    }
  out.delete(i);
  return [...out];
}

function placeCat(g: Grid, i: number, shadows: number[][]) {
  g.cat[i] = true;
  g.open[i] = false;
  for (const j of shadows[i]!) g.open[j] = false;
}

export interface Solver {
  n: number;
  regions: number[];
  units: number[][];
  shadows: number[][];
}

export function makeSolver(n: number, regions: number[]): Solver {
  const units = unitCells(n, regions);
  const shadows = Array.from({ length: n * n }, (_, i) => shadowOf(n, regions, i));
  return { n, regions, units, shadows };
}

function unitHasCat(g: Grid, cells: number[]): boolean {
  return cells.some((i) => g.cat[i]);
}

function openIn(g: Grid, cells: number[]): number[] {
  return cells.filter((i) => g.open[i]);
}

/** Returns true when the grid can no longer be completed. */
export function broken(s: Solver, g: Grid): boolean {
  for (const cells of s.units) {
    if (!unitHasCat(g, cells) && openIn(g, cells).length === 0) return true;
  }
  return false;
}

export function solved(s: Solver, g: Grid): boolean {
  return g.cat.filter(Boolean).length === s.n;
}

function combos(arr: number[], k: number, start = 0, acc: number[] = [], out: number[][] = []) {
  if (acc.length === k) {
    out.push(acc.slice());
    return out;
  }
  for (let i = start; i < arr.length; i++) {
    acc.push(arr[i]!);
    combos(arr, k, i + 1, acc, out);
    acc.pop();
  }
  return out;
}

/**
 * Find the next deduction, simplest technique first.
 * `allowWhatIf` enables the contradiction search used only for grading
 * fiendish boards (puzzles we ship never need it below difficulty 5).
 */
export function nextStep(s: Solver, g: Grid, allowWhatIf = true): Step | null {
  const { n, units, shadows } = s;

  // last-spot: a unit with no cat and exactly one open cell
  for (let u = 0; u < units.length; u++) {
    const cells = units[u]!;
    if (unitHasCat(g, cells)) continue;
    const open = openIn(g, cells);
    if (open.length === 1) {
      return {
        technique: "last-spot",
        place: open,
        eliminate: shadows[open[0]!]!.filter((j) => g.open[j]),
        focus: cells,
        text: `${unitName(n, u)}只剩這一格能放貓咪。`,
      };
    }
  }

  // squeeze: placing a cat here would empty some other unit
  for (let i = 0; i < n * n; i++) {
    if (!g.open[i]) continue;
    const sh = new Set(shadows[i]);
    for (let u = 0; u < units.length; u++) {
      const cells = units[u]!;
      if (cells.includes(i) || unitHasCat(g, cells)) continue;
      const open = openIn(g, cells);
      if (open.length > 0 && open.every((j) => sh.has(j))) {
        return {
          technique: "squeeze",
          place: [],
          eliminate: [i],
          focus: open,
          text: `如果貓咪坐這格，${unitName(n, u)}就沒有位置了。`,
        };
      }
    }
  }

  // corral: k patches whose open cells all sit in k rows (or columns)
  const patchIds = Array.from({ length: n }, (_, p) => p).filter(
    (p) => !unitHasCat(g, units[2 * n + p]!),
  );
  const freeRows = Array.from({ length: n }, (_, r) => r).filter((r) => !unitHasCat(g, units[r]!));
  const freeCols = Array.from({ length: n }, (_, c) => c).filter(
    (c) => !unitHasCat(g, units[n + c]!),
  );
  const maxK = Math.max(1, Math.floor(patchIds.length / 2));
  for (let k = 1; k <= maxK; k++) {
    for (const axis of ["row", "col"] as const) {
      // patches -> lines
      for (const set of combos(patchIds, k)) {
        const lines = new Set<number>();
        const members = new Set<number>();
        for (const p of set)
          for (const i of openIn(g, units[2 * n + p]!)) {
            lines.add(axis === "row" ? Math.floor(i / n) : i % n);
            members.add(i);
          }
        if (lines.size !== k) continue;
        const elim: number[] = [];
        for (const l of lines) {
          const cells = axis === "row" ? units[l]! : units[n + l]!;
          for (const i of openIn(g, cells)) if (!members.has(i)) elim.push(i);
        }
        if (elim.length) {
          const where = axis === "row" ? "列" : "行";
          return {
            technique: "corral",
            place: [],
            eliminate: elim,
            focus: [...members],
            k,
            text:
              k === 1
                ? `這塊拼布的空位都在同一${where}，所以這一${where}的其他格子都不行。`
                : `這 ${k} 塊拼布只能坐在這 ${k} ${where}裡，同${where}的其他格子都不行。`,
          };
        }
      }
      // lines -> patches
      const lineIds = axis === "row" ? freeRows : freeCols;
      for (const set of combos(lineIds, k)) {
        const patches = new Set<number>();
        const members = new Set<number>();
        for (const l of set) {
          const cells = axis === "row" ? units[l]! : units[n + l]!;
          for (const i of openIn(g, cells)) {
            patches.add(s.regions[i]!);
            members.add(i);
          }
        }
        if (patches.size !== k) continue;
        const elim: number[] = [];
        for (const p of patches)
          for (const i of openIn(g, units[2 * n + p]!)) if (!members.has(i)) elim.push(i);
        if (elim.length) {
          const where = axis === "row" ? "列" : "行";
          return {
            technique: "corral",
            place: [],
            eliminate: elim,
            focus: [...members],
            k,
            text:
              k === 1
                ? `這一${where}的空位全在同一塊拼布裡，所以這塊拼布的其他格子都不行。`
                : `這 ${k} ${where}的空位只落在 ${k} 塊拼布裡，這些拼布的其他格子都不行。`,
          };
        }
      }
    }
  }

  if (!allowWhatIf) return null;

  // what-if: place a cat, propagate simple rules, look for a contradiction
  for (let i = 0; i < n * n; i++) {
    if (!g.open[i]) continue;
    const t = cloneGrid(g);
    placeCat(t, i, shadows);
    let dead = broken(s, t);
    for (let guard = 0; !dead && guard < n * 3; guard++) {
      const st = nextStep(s, t, false);
      if (!st || st.technique === "corral") break;
      applyStep(s, t, st);
      dead = broken(s, t);
    }
    if (dead) {
      return {
        technique: "what-if",
        place: [],
        eliminate: [i],
        focus: [i],
        text: "試著把貓咪放這格，推下去會出現沒位置的地方，所以這格不行。",
      };
    }
  }
  return null;
}

export function applyStep(s: Solver, g: Grid, st: Step) {
  for (const i of st.place) placeCat(g, i, s.shadows);
  for (const i of st.eliminate) g.open[i] = false;
}

export interface Grade {
  solved: boolean;
  difficulty: number; // 1..5
  steps: number;
  hardest: number;
}

/** Solve from scratch and score how demanding the board is. */
export function grade(n: number, regions: number[]): Grade {
  const s = makeSolver(n, regions);
  const g = newGrid(n, regions);
  let hardest = 0;
  let steps = 0;
  let corrals = 0;
  let bigCorrals = 0;
  while (!solved(s, g)) {
    const st = nextStep(s, g, true);
    if (!st) return { solved: false, difficulty: 0, steps, hardest };
    let lvl = TECHNIQUE_LEVEL[st.technique];
    if (st.technique === "corral") {
      corrals++;
      if ((st.k ?? 1) >= 2) {
        lvl = 4;
        bigCorrals++;
      }
    }
    hardest = Math.max(hardest, lvl);
    applyStep(s, g, st);
    steps++;
    if (steps > n * n * 4) return { solved: false, difficulty: 0, steps, hardest };
  }
  let difficulty = 1;
  if (hardest >= 5) difficulty = 5;
  else if (hardest === 4) difficulty = bigCorrals >= 2 ? 4 : 3;
  else if (hardest === 3) difficulty = corrals >= 3 ? 3 : 2;
  else if (hardest === 2) difficulty = 1;
  return { solved: true, difficulty, steps, hardest };
}
