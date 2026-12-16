import { decode, generate } from "../engine/generate";
import type { Puzzle } from "../engine/types";
import { chapterOf, TOTAL_LEVELS } from "./chapters";
import { LEVELS } from "./levels";

export type GameKind = "level" | "daily" | "practice";

export interface GameRef {
  kind: GameKind;
  /** level index, date key or practice seed */
  id: string;
  size?: number;
}

export function gameKey(g: GameRef): string {
  return `${g.kind}:${g.id}`;
}

/** Board size for a daily puzzle: 7×7 Monday, 8×8 midweek, 9×9 Friday to Sunday. */
export function dailySize(date: string): number {
  const dow = new Date(`${date}T12:00:00`).getDay();
  return [9, 7, 8, 8, 8, 9, 9][dow]!;
}

const cache = new Map<string, Puzzle>();

export function loadPuzzle(g: GameRef): Puzzle {
  const k = gameKey(g);
  const hit = cache.get(k);
  if (hit) return hit;
  let p: Puzzle;
  if (g.kind === "level") {
    const idx = Math.max(0, Math.min(TOTAL_LEVELS - 1, Number(g.id)));
    p = decode(k, LEVELS[idx]!);
  } else if (g.kind === "daily") {
    p = generate(dailySize(g.id), `purrquilt-daily-${g.id}`, { want: [3, 2, 4] });
  } else {
    p = generate(g.size ?? 7, `purrquilt-practice-${g.id}`, { want: [1, 2, 3, 4] });
  }
  p = { ...p, id: k };
  cache.set(k, p);
  return p;
}

export function title(g: GameRef): { title: string; sub: string } {
  if (g.kind === "level") {
    const n = Number(g.id);
    const { chapter, index } = chapterOf(n);
    return { title: `第 ${n + 1} 關`, sub: `${chapter.name} ${index + 1}/${chapter.count}` };
  }
  if (g.kind === "daily") {
    const [, m, d] = g.id.split("-");
    return { title: "每日拼布", sub: `${Number(m)} 月 ${Number(d)} 日` };
  }
  return { title: "自由練習", sub: `${g.size}×${g.size}` };
}

export const DIFFICULTY_NAMES = ["", "輕鬆", "普通", "動腦", "燒腦", "魔王"];
