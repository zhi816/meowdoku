/**
 * Tiny persisted store with a React hook. Everything the player owns lives
 * here: progress, daily streak, their cats and settings.
 *
 * Space adaptation: the Claude PWA kept this in localStorage; here it is
 * loaded from and synced back to the space database (getState/saveState
 * actions), throttled so the per-second timer save doesn't spam the server,
 * with a flush when the page is hidden or closed.
 */
import { useSyncExternalStore } from "react";
import { api } from "../api";
import { DEFAULT_CAT, PRESETS, presetToStyle } from "../cats/presets";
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

let state: State = initial();
const listeners = new Set<() => void>();

export type SyncStatus = "loading" | "ready" | "error";
let syncStatus: SyncStatus = "loading";
const statusListeners = new Set<() => void>();

function setSyncStatus(s: SyncStatus) {
  syncStatus = s;
  statusListeners.forEach((l) => l());
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (l) => {
      statusListeners.add(l);
      return () => statusListeners.delete(l);
    },
    () => syncStatus,
    () => syncStatus,
  );
}

/* ---------- server sync (space database, not localStorage) ---------- */

let hydrated = false;
let dirty = false;
let saving = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let lastSaveAt = 0;
const SAVE_INTERVAL_MS = 2000;

async function flushSave() {
  if (!hydrated || !dirty || saving) return;
  dirty = false;
  saving = true;
  lastSaveAt = Date.now();
  const snapshot = state;
  try {
    await api.saveState({ state: snapshot });
  } catch {
    // keep it dirty; the next change (or page-hide flush) retries
    dirty = true;
  } finally {
    saving = false;
    if (dirty) scheduleSave();
  }
}

function scheduleSave() {
  if (!hydrated || saveTimer) return;
  const wait = Math.max(250, SAVE_INTERVAL_MS - (Date.now() - lastSaveAt));
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void flushSave();
  }, wait);
}

/** Load the player state from the space database. Safe to call again to retry. */
export async function initStore(): Promise<void> {
  setSyncStatus("loading");
  try {
    const { state: remote } = await api.getState({});
    const base = initial();
    state = {
      ...base,
      ...remote,
      settings: { ...base.settings, ...remote.settings },
      cats: remote.cats?.length ? remote.cats : base.cats,
    };
    hydrated = true;
    dirty = false;
    listeners.forEach((l) => l());
    setSyncStatus("ready");
  } catch {
    setSyncStatus("error");
  }
}

if (typeof window !== "undefined") {
  const flush = () => {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    void flushSave();
  };
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
}

export function getState(): State {
  return state;
}

export function setState(fn: (s: State) => State) {
  state = fn(state);
  dirty = true;
  scheduleSave();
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
      best: prev && prev.best > 0 ? Math.min(prev.best, seconds) : seconds,
    };
    // saved-game keys are "level:<id>" / "daily:<date>" (see data/puzzles gameKey)
    const savedKey = `${kind === "levels" ? "level" : "daily"}:${key}`;
    return { ...s, [kind]: { ...s[kind], [key]: next }, saved: s.saved?.key === savedKey ? null : s.saved };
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
