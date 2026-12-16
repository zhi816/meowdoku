/** Six chapters, each a cosy spot where the cats nap on a new quilt. */
import { PRESETS } from "../cats/presets";
import type { CatStyle } from "../cats/types";
export interface Chapter {
  id: number;
  name: string;
  en: string;
  size: number;
  count: number;
  /** preset id of the animal that hosts this chapter */
  host: string;
}

export const CHAPTERS: Chapter[] = [
  { id: 0, name: "毛線球", en: "Yarn Ball", size: 5, count: 8, host: "mochi" },
  { id: 1, name: "紙箱", en: "Cardboard Box", size: 6, count: 10, host: "mikan" },
  { id: 2, name: "窗台", en: "Sunny Sill", size: 7, count: 12, host: "hui" },
  { id: 3, name: "暖被桌", en: "Kotatsu", size: 8, count: 25, host: "sanhua" },
  { id: 4, name: "屋頂", en: "Rooftop", size: 9, count: 20, host: "kuro" },
  { id: 5, name: "銀河", en: "Milky Way", size: 10, count: 15, host: "panda" },
];

/** Chapter lengths before the Dec 2026 rebalance, for moving old saves. */
export const OLD_COUNTS = [12, 15, 15, 18, 15, 15];

export const TOTAL_LEVELS = CHAPTERS.reduce((a, c) => a + c.count, 0);

export function chapterOf(level: number): { chapter: Chapter; index: number } {
  let l = level;
  for (const ch of CHAPTERS) {
    if (l < ch.count) return { chapter: ch, index: l };
    l -= ch.count;
  }
  const last = CHAPTERS[CHAPTERS.length - 1]!;
  return { chapter: last, index: last.count - 1 };
}

/** Difficulty wanted for the i-th level of a chapter: gentle start, spicy finish. */
export function wantedDifficulty(index: number, count: number): number[] {
  const t = index / Math.max(1, count - 1);
  if (t < 0.3) return [1];
  if (t < 0.6) return [2, 3];
  if (t < 0.85) return [3];
  return [4, 3];
}

export function hostOf(ch: Chapter): CatStyle {
  return PRESETS.find((p) => p.id === ch.host) ?? PRESETS[0]!;
}
