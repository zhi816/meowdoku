import { describe, expect, it } from "vitest";
import { FUR_COLORS, PRESETS, migrateCat } from "../src/cats/presets";

describe("saved cats from the pastel version", () => {
  it("swap old starter cats for the new doodle presets, keeping the name", () => {
    const c = migrateCat({ id: "mochi", name: "阿糰", fur: "#fbf5ec", eyes: "sparkle" as never, accessory: "tiara" as never });
    expect(c.species).toBe("cat");
    expect(c.name).toBe("阿糰");
    expect(c.eyes).toBe(PRESETS[0]!.eyes);
  });

  it("snap a custom pink cat onto the muted palette", () => {
    const c = migrateCat({ id: "cat-x", name: "粉粉", fur: "#ffd9df", pattern: "hearts" as never, eyes: "gem" as never, accessory: "pearls" as never });
    expect(FUR_COLORS).toContain(c.fur);
    expect(c.pattern).toBe("solid");
    expect(c.eyes).toBe("bean");
    expect(c.accessory).toBe("none");
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { CatArt } from "../src/cats/CatArt";
import { EXPR_NAMES } from "../src/cats/draw";
import { MOOD_POSES, POSES } from "../src/cats/poses";
import type { Expr } from "../src/cats/types";

describe("pose system", () => {
  it("draws every pose for every animal", () => {
    const animals = ["mochi", "wang", "tutu", "xiong", "cang", "panda", "gua"].map((id) => PRESETS.find((p) => p.id === id)!);
    for (const cat of animals)
      for (const p of POSES) {
        const svg = renderToStaticMarkup(createElement(CatArt, { cat, variant: "full", pose: p.id }));
        expect(svg).toContain("<path");
        expect(svg).not.toContain("NaN");
      }
    expect(POSES.length).toBeGreaterThanOrEqual(40);
    expect(new Set(POSES.map((p) => p.id)).size).toBe(POSES.length);
  });

  it("draws every face on the board", () => {
    for (const e of Object.keys(EXPR_NAMES) as Expr[]) {
      const svg = renderToStaticMarkup(createElement(CatArt, { cat: PRESETS[0]!, expr: e }));
      expect(svg).not.toContain("NaN");
    }
  });

  it("only uses real poses for game moods, and keeps old saves", () => {
    const ids = new Set(POSES.map((p) => p.id));
    for (const pool of Object.values(MOOD_POSES)) for (const id of pool) expect(ids.has(id)).toBe(true);
    expect(migrateCat({ id: "x", name: "x", species: "cat", pose: "loaf" }).pose).toBe("loaf");
    expect(migrateCat({ id: "x", name: "x", species: "cat", pose: "moonwalk" }).pose).toBe("sit");
  });
});
