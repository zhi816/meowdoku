import { describe, expect, it } from "vitest";
import { POSES } from "../src/cats/poses";
import { CHAPTERS, OLD_COUNTS } from "../src/data/chapters";
import { SPECIES_ORDER, STICKER_TOTAL, grant, parseSticker, pickSticker, stickersFor } from "../src/state/stickers";
import { getState, recordResult, remapLevels } from "../src/state/store";

describe("stickers", () => {
  it("has one sticker per animal and pose", () => {
    expect(STICKER_TOTAL).toBe(SPECIES_ORDER.length * POSES.length);
  });
  it("never hands out a sticker twice and fills the whole album", () => {
    let owned: string[] = [];
    for (let i = 0; i < STICKER_TOTAL; i++) owned = owned.concat(grant(owned, "cat", `s${i}`, 1));
    expect(owned.length).toBe(STICKER_TOTAL);
    expect(new Set(owned).size).toBe(STICKER_TOTAL);
    expect(pickSticker(owned, "cat", "full")).toBeNull();
  });
  it("favours the main animal", () => {
    const got = grant([], "frog", "fav", 30);
    const frogs = got.filter((id) => parseSticker(id).species === "frog").length;
    expect(frogs).toBeGreaterThan(12);
  });
  it("is the same for the same seed", () => {
    expect(grant([], "dog", "same", 3)).toEqual(grant([], "dog", "same", 3));
  });
  it("gives one for a first clear and one for first reaching 3 stars", () => {
    expect(stickersFor(undefined, 1)).toBe(1);
    expect(stickersFor(undefined, 3)).toBe(2);
    expect(stickersFor(2, 3)).toBe(1);
    expect(stickersFor(3, 3)).toBe(0);
    expect(stickersFor(1, 2)).toBe(0);
  });
  it("records earned stickers with a clear", () => {
    const before = getState().stickers.length;
    const got = recordResult("levels", "0", 3, 40);
    expect(got.length).toBe(2);
    expect(getState().stickers.length).toBe(before + 2);
    expect(getState().newStickers).toEqual(expect.arrayContaining(got));
    expect(recordResult("levels", "0", 3, 30)).toEqual([]);
  });
});

describe("chapter rebalance", () => {
  it("ramps up to big boards", () => {
    expect(CHAPTERS.map((c) => c.size)).toEqual([5, 6, 7, 8, 9, 10]);
    expect(CHAPTERS.find((c) => c.size === 8)!.count).toBeGreaterThanOrEqual(20);
  });
  it("moves old saves so each board keeps its stars", () => {
    const old: Record<string, { stars: number; best: number }> = {};
    // first and last old level of every chapter
    let start = 0;
    for (const n of OLD_COUNTS) {
      old[String(start)] = { stars: 3, best: 10 };
      old[String(start + n - 1)] = { stars: 1, best: 99 };
      start += n;
    }
    const out = remapLevels(old);
    let ns = 0;
    CHAPTERS.forEach((ch, c) => {
      expect(out[String(ns)]?.stars).toBe(3);
      const lastOld = OLD_COUNTS[c]! - 1;
      if (lastOld < ch.count) expect(out[String(ns + lastOld)]?.stars).toBe(1);
      ns += ch.count;
    });
  });
});
