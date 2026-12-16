/**
 * Tiny persisted store (localStorage) with a React hook. Everything the
 * player owns lives here: progress, daily streak, their cats and settings.
 */
import { useSyncExternalStore } from "react";
import { DEFAULT_CAT, PRESETS, migrateCat, presetToStyle } from "../cats/presets";
import type { CatStyle } from "../cats/types";

export interface LevelResult {
  stars: number;
  best: number; // seconds
}

export interface SavedGame {
  key: string;
  marks: number[];
  hearts: number;
  seconds: number;
  hints: number;
}

export interface Settings {
  sound: boolean;
  haptics: boolean;
  autoCross: boolean;
  showTimer: boolean;
  /** "one": every patch uses the main cat. "squad": all your cats take turns. */
  squad: "one" | "squad";
  tutorialDone: boolean;
  leftHanded: boolean;
}

export interface State {
  v: 1;
  levels: Record<string, LevelResult>;
  daily: Record<string, LevelResult>;
  cats: CatStyle[];
  mainCat: string;
  settings: Settings;
  saved: SavedGame | null;
  seenUnlocks: number;
}

const KEY = "purrquilt.v1";

function initial(): State {
  return {
    v: 1,
    levels: {},
    daily: {},
    cats: [DEFAULT_CAT, presetToStyle(PRESETS[1]!), presetToStyle(PRESETS[2]!)],
    mainCat: DEFAULT_CAT.id,
    settings: {
      sound: true,
      haptics: true,
      autoCross: true,
      showTimer: true,
      squad: "squad",
      tutorialDone: false,
      leftHanded: false,
    },
    saved: null,
    seenUnlocks: 0,
  };
}

function load(): State {
  try {
    const raw = storage()?.getItem(KEY);
    if (!raw) return initial();
    const s = JSON.parse(raw) as State;
    const base = initial();
    return {
      ...base,
      ...s,
      settings: { ...base.settings, ...s.settings },
      cats: s.cats?.length ? s.cats.map(migrateCat) : base.cats,
    };
  } catch {
    return initial();
  }
}

function storage(): Storage | null {
  try {
    // throws in some sandboxed frames and private modes
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

let state: State = storage() ? load() : initial();
const listeners = new Set<() => void>();

export function getState(): State {
  return state;
}

export function setState(fn: (s: State) => State) {
  state = fn(state);
  try {
    storage()?.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or private mode: keep playing in memory */
  }
  listeners.forEach((l) => l());
}

export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => sel(state),
    () => sel(state),
  );
}

export function totalStars(s: State): number {
  let t = 0;
  for (const r of Object.values(s.levels)) t += r.stars;
  for (const r of Object.values(s.daily)) t += r.stars;
  return t;
}

export function mainCat(s: State): CatStyle {
  return s.cats.find((c) => c.id === s.mainCat) ?? s.cats[0] ?? DEFAULT_CAT;
}

export function recordResult(kind: "levels" | "daily", key: string, stars: number, seconds: number) {
  setState((s) => {
    const prev = s[kind][key];
    const next: LevelResult = {
      stars: Math.max(prev?.stars ?? 0, stars),
      best: prev ? Math.min(prev.best, seconds) : seconds,
    };
    return { ...s, [kind]: { ...s[kind], [key]: next }, saved: s.saved?.key === key ? null : s.saved };
  });
}

export function updateSettings(p: Partial<Settings>) {
  setState((s) => ({ ...s, settings: { ...s.settings, ...p } }));
}

export function resetProgress() {
  setState((s) => ({ ...initial(), cats: s.cats, mainCat: s.mainCat, settings: s.settings }));
}

export function dailyStreak(s: State, today: string): number {
  let n = 0;
  const d = new Date(`${today}T12:00:00`);
  // today not done yet still keeps yesterday's streak alive
  if (!s.daily[today]) d.setDate(d.getDate() - 1);
  for (;;) {
    const k = dateKey(d);
    if (!s.daily[k]) break;
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
