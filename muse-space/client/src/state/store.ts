/**
 * Tiny persisted store with a React hook. Everything the player owns lives
 * here: progress, daily streak, their cats, stickers and settings.
 *
 * Space adaptation: the Claude PWA kept this in localStorage; here it is
 * loaded from and synced back to the space database (getState/saveState
 * actions), throttled so the per-second timer save doesn't spam the server,
 * with a flush when the page is hidden or closed. Saves written by older
 * versions (pastel cats, pre-rebalance level numbers, no sticker album)
 * are migrated on load exactly as the PWA's load() did, then written back.
 */
import { useSyncExternalStore } from "react";
import { api } from "../api";
import { DEFAULT_CAT, PRESETS, migrateCat, presetToStyle } from "../cats/presets";
import type { CatStyle } from "../cats/types";
import { CHAPTERS, OLD_COUNTS } from "../data/chapters";
import { grant, stickersFor } from "./stickers";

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
  /** pose stickers owned, oldest first ("species:pose") */
  stickers: string[];
  /** stickers not yet looked at in the album */
  newStickers: string[];
  /** level numbering version: 2 = chapters rebalanced toward big boards */
  layout: number;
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
    stickers: [],
    newStickers: [],
    layout: 2,
  };
}

/** Bring a save from any older version up to date (the PWA's load() logic). */
export function migrateState(raw: unknown): State {
  const base = initial();
  if (!raw || typeof raw !== "object") return base;
  const s = raw as Partial<State> & { cats?: (Partial<CatStyle> & { id: string; name: string })[] };
  const out: State = {
    ...base,
    ...s,
    v: 1,
    settings: { ...base.settings, ...s.settings },
    cats: s.cats?.length ? s.cats.map(migrateCat) : base.cats,
    stickers: Array.isArray(s.stickers) ? s.stickers : [],
    newStickers: s.newStickers ?? [],
    layout: 2,
  };
  if ((s.layout ?? 1) < 2) {
    out.levels = remapLevels(s.levels ?? {});
    if (out.saved?.key.startsWith("level:")) out.saved = null;
  }
  if (!Array.isArray(s.stickers)) {
    // saves from before the album: hand out what past clears would have earned
    const prefer = mainCat(out).species;
    let got: string[] = [];
    for (const [k, r] of Object.entries(out.levels)) got = got.concat(grant(got, prefer, `level:${k}`, stickersFor(undefined, r.stars)));
    for (const k of Object.keys(out.daily)) got = got.concat(grant(got, prefer, `daily:${k}`, 1));
    out.stickers = got;
    out.newStickers = got.slice(-6);
  }
  return out;
}

/** Old level numbers → new ones; a board keeps its place inside its chapter. */
export function remapLevels(old: Record<string, LevelResult>): Record<string, LevelResult> {
  const out: Record<string, LevelResult> = {};
  let oldStart = 0;
  let newStart = 0;
  CHAPTERS.forEach((ch, c) => {
    const oc = OLD_COUNTS[c] ?? 0;
    for (let i = 0; i < Math.min(oc, ch.count); i++) {
      const r = old[String(oldStart + i)];
      if (r) out[String(newStart + i)] = r;
    }
    oldStart += oc;
    newStart += ch.count;
  });
  return out;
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

/** Load the player state from the space database, migrating old saves. Safe to call again to retry. */
export async function initStore(): Promise<void> {
  setSyncStatus("loading");
  try {
    const { state: remote } = await api.getState({});
    state = migrateState(remote);
    hydrated = true;
    // persist the migration (new cats / remapped levels / retro stickers)
    dirty = JSON.stringify(state) !== JSON.stringify(remote);
    if (dirty) scheduleSave();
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

/** Saves a clear and returns the stickers it earned. */
export function recordResult(kind: "levels" | "daily", key: string, stars: number, seconds: number): string[] {
  let earned: string[] = [];
  setState((s) => {
    const prev = s[kind][key];
    const next: LevelResult = {
      stars: Math.max(prev?.stars ?? 0, stars),
      best: prev && prev.best > 0 ? Math.min(prev.best, seconds) : seconds,
    };
    const count = kind === "daily" ? (prev ? 0 : 1) : stickersFor(prev?.stars, stars);
    earned = grant(s.stickers, mainCat(s).species, `${kind === "daily" ? "daily" : "level"}:${key}`, count);
    // saved-game keys are "level:<id>" / "daily:<date>" (see data/puzzles gameKey)
    const savedKey = `${kind === "levels" ? "level" : "daily"}:${key}`;
    return {
      ...s,
      [kind]: { ...s[kind], [key]: next },
      saved: s.saved?.key === savedKey ? null : s.saved,
      stickers: [...s.stickers, ...earned],
      newStickers: [...s.newStickers, ...earned],
    };
  });
  return earned;
}

export function seeStickers() {
  setState((s) => (s.newStickers.length ? { ...s, newStickers: [] } : s));
}

export function updateSettings(p: Partial<Settings>) {
  setState((s) => ({ ...s, settings: { ...s.settings, ...p } }));
}

export function resetProgress() {
  setState((s) => ({ ...initial(), cats: s.cats, mainCat: s.mainCat, settings: s.settings, stickers: s.stickers }));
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
