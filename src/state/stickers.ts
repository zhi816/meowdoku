/**
 * Pose stickers: every animal × every pose is one sticker to collect.
 * Clearing a level (first time) and earning 3 stars each give one; so does
 * each daily puzzle. Picks are seeded so the same save always gets the same
 * stickers, and the player's main animal is favoured.
 */
import { POSES } from "../cats/poses";
import { PRESETS, presetToStyle } from "../cats/presets";
import type { CatStyle, Species } from "../cats/types";

export const SPECIES_ORDER: Species[] = ["cat", "dog", "bunny", "bear", "hamster", "panda", "frog"];
export const STICKER_TOTAL = SPECIES_ORDER.length * POSES.length;

export const stickerId = (sp: Species, pose: string) => `${sp}:${pose}`;
export function parseSticker(id: string): { species: Species; pose: string } {
  const [species, pose] = id.split(":") as [Species, string];
  return { species, pose };
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** One sticker the player doesn't own yet, or null when the album is full. */
export function pickSticker(owned: Iterable<string>, prefer: Species, seed: string): string | null {
  const have = new Set(owned);
  const r = hash(seed);
  const others = SPECIES_ORDER.filter((s) => s !== prefer);
  const rotated = others.map((_, i) => others[(r + i) % others.length]!);
  // 2 in 3 picks come from the main animal's page while it has gaps
  const order = r % 3 === 2 ? [...rotated, prefer] : [prefer, ...rotated];
  for (const sp of order) {
    const free = POSES.filter((p) => !have.has(stickerId(sp, p.id)));
    if (free.length) return stickerId(sp, free[hash(`${seed}/${sp}`) % free.length]!.id);
  }
  return null;
}

/** Give `count` stickers, each seeded by `seed#i`. Returns the new ids. */
export function grant(owned: string[], prefer: Species, seed: string, count: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const id = pickSticker([...owned, ...out], prefer, `${seed}#${i}`);
    if (id) out.push(id);
  }
  return out;
}

/** Which look a species' stickers use: the player's own animal if they have one. */
export function modelFor(cats: CatStyle[], main: CatStyle, sp: Species): CatStyle {
  if (main.species === sp) return main;
  const own = cats.find((c) => c.species === sp);
  if (own) return own;
  const p = PRESETS.find((x) => x.species === sp) ?? PRESETS[0]!;
  return presetToStyle(p);
}

/** How many stickers a result earns. */
export function stickersFor(prevStars: number | undefined, stars: number): number {
  let n = 0;
  if (prevStars === undefined) n++;
  if (stars >= 3 && (prevStars ?? 0) < 3) n++;
  return n;
}
