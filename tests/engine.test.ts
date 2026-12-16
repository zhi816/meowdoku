import { describe, expect, it } from "vitest";
import { countSolutions, decode, encode, generate } from "../src/engine/generate";
import { grade, makeSolver, newGrid, nextStep, applyStep, solved } from "../src/engine/solver";
import { LEVELS } from "../src/data/levels";
import { CHAPTERS, TOTAL_LEVELS } from "../src/data/chapters";

function checkRules(n: number, regions: number[], sol: number[]) {
  expect(new Set(sol).size).toBe(n);
  const patches = new Set(sol.map((c, r) => regions[r * n + c]));
  expect(patches.size).toBe(n);
  for (let r = 1; r < n; r++) expect(Math.abs(sol[r]! - sol[r - 1]!)).toBeGreaterThan(1);
}

describe("shipped levels", () => {
  it("has one board per level", () => {
    expect(LEVELS.length).toBe(TOTAL_LEVELS);
  });
  it("every level follows the rules, has exactly one answer and is solvable by logic", () => {
    let idx = 0;
    for (const ch of CHAPTERS) {
      for (let i = 0; i < ch.count; i++, idx++) {
        const p = decode(`L${idx}`, LEVELS[idx]!);
        expect(p.n).toBe(ch.size);
        checkRules(p.n, p.regions, p.solution);
        const sols = countSolutions(p.n, p.regions, 2);
        expect(sols.length).toBe(1);
        expect(sols[0]).toEqual(p.solution);
        const g = grade(p.n, p.regions);
        expect(g.solved).toBe(true);
        expect(g.difficulty).toBeLessThan(5);
        // fabrics are distinct per patch
        expect(new Set(p.colors).size).toBe(p.n);
      }
    }
  });
});

describe("generator", () => {
  it("is deterministic for a seed", () => {
    expect(encode(generate(7, "same"))).toBe(encode(generate(7, "same")));
  });
  it("builds daily-sized boards with unique answers", () => {
    for (const n of [6, 7, 8, 9]) {
      const p = generate(n, `daily-test-${n}`, { want: [2, 3, 4] });
      checkRules(n, p.regions, p.solution);
      expect(countSolutions(n, p.regions, 2).length).toBe(1);
    }
  });
});

describe("solver steps", () => {
  it("never rules out a cell of the real answer", () => {
    for (let idx = 0; idx < LEVELS.length; idx += 7) {
      const p = decode("x", LEVELS[idx]!);
      const s = makeSolver(p.n, p.regions);
      const g = newGrid(p.n, p.regions);
      const answer = new Set(p.solution.map((c, r) => r * p.n + c));
      while (!solved(s, g)) {
        const st = nextStep(s, g)!;
        for (const i of st.eliminate) expect(answer.has(i)).toBe(false);
        for (const i of st.place) expect(answer.has(i)).toBe(true);
        expect(st.text.length).toBeGreaterThan(4);
        applyStep(s, g, st);
      }
    }
  });
});
