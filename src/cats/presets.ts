import type { Accessory, CatStyle, Ears, Eyes, Face, Mouth, Pattern, Species } from "./types";
import { POSES as POSE_LIST } from "./poses";

type Preset = CatStyle & { unlock: number; tagline: string };

const INK = "#2b2622";

const base: Omit<CatStyle, "id" | "name"> = {
  species: "cat",
  face: "classic",
  ears: "pointy",
  pose: "sit",
  maturity: 25,
  fur: "#fbfaf6",
  muzzle: "#fbfaf6",
  pattern: "solid",
  patternColor: "#eba25c",
  patternColor2: "#3b3634",
  eyes: "dot",
  eyeColor: INK,
  eyeColor2: INK,
  mouth: "omega",
  nose: "none",
  blush: false,
  lashes: false,
  accessory: "none",
  accColor: "#d9573b",
};

function cat(id: string, name: string, tagline: string, unlock: number, o: Partial<CatStyle>): Preset {
  const c = { ...base, ...o, id, name, unlock, tagline };
  if (!o.eyeColor2) c.eyeColor2 = c.eyeColor;
  return c;
}

/** Original doodle animals. Cats first; `unlock` = stars needed. */
export const PRESETS: Preset[] = [
  cat("mochi", "糰子", "白白一團", 0, { face: "mochi", maturity: 5 }),
  cat("mikan", "橘子", "愛曬太陽的橘貓", 0, { fur: "#f2bb7c", pattern: "tabby", patternColor: "#d98b45", pose: "loaf", eyes: "line", maturity: 20 }),
  cat("kuro", "黑糖", "安靜的小黑貓", 0, { pose: "sideeye", fur: "#3a3533", eyes: "bean", eyeColor: "#ecc94b", mouth: "tiny", maturity: 30 }),
  cat("sanhua", "三花", "調皮的三花", 0, { pose: "blep", pattern: "calico", patternColor: "#eba25c", patternColor2: "#47403d", eyes: "happy", maturity: 18 }),
  cat("hui", "灰灰", "趴著不想動", 3, { fur: "#b9b8b6", pattern: "tabby", patternColor: "#8f8d8b", pose: "lie", eyes: "sleepy", mouth: "tiny", maturity: 25 }),
  cat("latte", "奶茶", "暹羅色的小紳士", 6, { pose: "tea", face: "slender", fur: "#efe5d3", pattern: "point", patternColor: "#7a6152", eyeColor: "#6f9fcf", mouth: "smile", maturity: 70 }),
  cat("tux", "燕尾", "穿禮服的管家", 10, { pose: "smug", fur: "#3a3533", muzzle: "#fbfaf6", pattern: "tuxedo", eyes: "bean", eyeColor: "#a5c46a", maturity: 60, accessory: "bowtie", accColor: "#d9573b" }),
  cat("wang", "旺財", "憨厚的小狗", 12, { species: "dog", fur: "#e8c497", pattern: "patch", patternColor: "#b07a4e", mouth: "smile", maturity: 20 }),
  cat("tora", "小虎", "棕色虎斑冒險家", 15, { fur: "#8d7a6b", muzzle: "#fbfaf6", pattern: "bicolor", patternColor: "#5e4f45", ears: "tufted", mouth: "fang", maturity: 50 }),
  cat("tutu", "兔兔", "長耳朵發呆中", 18, { pose: "stare", species: "bunny", eyes: "dot", mouth: "tiny", blush: true, maturity: 10 }),
  cat("dou", "豆豆", "頭頂一塊灰", 20, { pattern: "cap", patternColor: "#8f8d8b", pose: "stretch", eyes: "line", maturity: 22 }),
  cat("fold", "摺摺", "想睡覺的摺耳", 25, { pose: "donut", face: "mochi", ears: "fold", fur: "#e3d2bb", pattern: "tabby", patternColor: "#c4a988", eyes: "sleepy", accessory: "scarf", accColor: "#5f8a8b", maturity: 12 }),
  cat("xiong", "熊熊", "慢吞吞的熊", 28, { pose: "sitfat", species: "bear", fur: "#b98c66", mouth: "smile", maturity: 30 }),
  cat("blue", "藍莓", "藍灰色短毛", 32, { pose: "box", fur: "#8e97a6", eyeColor: "#e9b44c", mouth: "open", maturity: 40 }),
  cat("cang", "倉倉", "臉頰塞滿瓜子", 36, { pose: "snack", species: "hamster", fur: "#f0c98f", pattern: "bicolor", maturity: 5 }),
  cat("snow", "雪球", "長毛的大白", 42, { face: "fluffy", ears: "tufted", eyeColor: "#6f9fcf", eyeColor2: "#e9b44c", mouth: "tiny", maturity: 75 }),
  cat("panda", "圓仔", "黑白分明", 48, { pose: "bellyup", species: "panda", mouth: "tiny", maturity: 15 }),
  cat("dot", "芝麻", "眼睛旁一塊黑", 55, { pattern: "patch", patternColor: "#47403d", eyes: "wink", pose: "peek", maturity: 15 }),
  cat("gua", "呱呱", "雨天最開心", 65, { pose: "hooray", species: "frog", fur: "#9cc28a", muzzle: "#e4efc9", pattern: "bicolor", mouth: "smile", maturity: 20 }),
];

export const DEFAULT_CAT: CatStyle = (({ unlock: _u, tagline: _t, ...c }) => c)(PRESETS[0]!);

export function presetToStyle(p: Preset): CatStyle {
  const { unlock: _u, tagline: _t, ...c } = p;
  return { ...c };
}

export const ACCESSORY_UNLOCK: Record<Accessory, number> = {
  none: 0,
  bell: 0,
  scarf: 0,
  bowtie: 0,
  leaf: 4,
  bow: 8,
  flower: 12,
  glasses: 20,
  beret: 30,
  headphones: 45,
  crown: 70,
  witch: 100,
};

export const ACCESSORY_NAMES: Record<Accessory, string> = {
  none: "無",
  bell: "鈴鐺",
  scarf: "圍巾",
  bowtie: "領結",
  leaf: "葉子",
  bow: "小蝴蝶結",
  flower: "小花",
  glasses: "圓眼鏡",
  beret: "貝雷帽",
  headphones: "耳機",
  crown: "皇冠",
  witch: "巫師帽",
};

export const SPECIES_NAMES: Record<Species, string> = {
  cat: "貓",
  dog: "狗",
  bunny: "兔子",
  bear: "熊",
  hamster: "倉鼠",
  panda: "熊貓",
  frog: "青蛙",
};

export const POSE_NAMES: Record<string, string> = Object.fromEntries(POSE_LIST.map((p) => [p.id, p.name]));
export const FACE_NAMES: Record<Face, string> = { mochi: "圓臉", classic: "標準", slender: "瘦臉", fluffy: "長毛" };
export const EAR_NAMES: Record<Ears, string> = { pointy: "尖耳", round: "圓耳", fold: "摺耳", tufted: "簇毛" };
export const EYE_NAMES: Record<Eyes, string> = { dot: "豆豆眼", bean: "直眼", line: "一字眼", happy: "笑眼", sleepy: "瞇眼", wink: "眨眼" };
export const MOUTH_NAMES: Record<Mouth, string> = { omega: "ω 嘴", smile: "微笑", tiny: "小嘴", open: "張嘴", fang: "小虎牙" };

export const PATTERN_NAMES: Record<Pattern, string> = {
  solid: "純色",
  tabby: "虎斑",
  tuxedo: "賓士",
  bicolor: "白肚",
  calico: "三花",
  point: "重點色",
  cap: "戴帽",
  patch: "斑點",
};

/** Real coat colours, slightly muted. */
export const FUR_COLORS = [
  "#fbfaf6", "#efe5d3", "#e3d2bb", "#f2bb7c", "#e8c497", "#b98c66", "#8d7a6b",
  "#b9b8b6", "#8e97a6", "#6f6b69", "#3a3533", "#9cc28a",
];
export const PATTERN_COLORS = ["#47403d", "#8f8d8b", "#eba25c", "#d98b45", "#b07a4e", "#5e4f45", "#7a6152", "#c4a988"];
export const EYE_COLORS = [INK, "#ecc94b", "#e9b44c", "#a5c46a", "#6f9fcf", "#b07a4e"];
export const ACC_COLORS = ["#d9573b", "#e9b44c", "#5f8a8b", "#4f6fa3", "#7c9a5a", "#8a5a83", "#3a3533", "#f2ece0"];

const SPECIES = Object.keys(SPECIES_NAMES) as Species[];
const PATTERNS = Object.keys(PATTERN_NAMES) as Pattern[];
const EYES = Object.keys(EYE_NAMES) as Eyes[];
const MOUTHS = Object.keys(MOUTH_NAMES) as Mouth[];
const POSES = POSE_LIST.map((p) => p.id);
const FACES = Object.keys(FACE_NAMES) as Face[];
const EARS = Object.keys(EAR_NAMES) as Ears[];
const ACCS = Object.keys(ACCESSORY_NAMES) as Accessory[];
const OLD_EYES: Record<string, Eyes> = { sparkle: "dot", gem: "bean", almond: "line" };

function rgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1, 7), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function nearest(h: string, list: string[]): string {
  if (!/^#[0-9a-f]{6}$/i.test(h)) return list[0]!;
  const [r, g, b] = rgb(h);
  let best = list[0]!;
  let bd = Infinity;
  for (const c of list) {
    const [r2, g2, b2] = rgb(c);
    const d = (r - r2) ** 2 * 0.3 + (g - g2) ** 2 * 0.59 + (b - b2) ** 2 * 0.11;
    if (d < bd) [bd, best] = [d, c];
  }
  return best;
}

/** Bring a cat saved by an older version up to date. */
export function migrateCat(c: Partial<CatStyle> & { id: string; name: string }): CatStyle {
  const out = { ...base, ...c } as CatStyle;
  const oldEyes = OLD_EYES[out.eyes as string];
  if (!SPECIES.includes(out.species)) out.species = "cat";
  if (!PATTERNS.includes(out.pattern)) out.pattern = "solid";
  if (!EYES.includes(out.eyes)) out.eyes = oldEyes ?? "dot";
  if (!MOUTHS.includes(out.mouth)) out.mouth = "omega";
  if (!POSES.includes(out.pose)) out.pose = "sit";
  if (!FACES.includes(out.face)) out.face = "classic";
  if (!EARS.includes(out.ears)) out.ears = "pointy";
  if (!ACCS.includes(out.accessory)) out.accessory = "none";
  const same = !c.species && PRESETS.find((p) => p.id === c.id);
  if (same) return { ...presetToStyle(same), name: c.name || same.name };
  if (!c.species) {
    // saved by the pastel version: snap colours onto the new muted palettes
    out.fur = nearest(out.fur, FUR_COLORS);
    out.patternColor = nearest(out.patternColor, PATTERN_COLORS);
    out.patternColor2 = nearest(out.patternColor2, PATTERN_COLORS);
    out.accColor = nearest(out.accColor, ACC_COLORS);
    out.muzzle = "#fbfaf6";
  }
  // older versions used pastel eyes on every cat; doodles use ink dots unless the fur is dark
  if (oldEyes && !(parseInt(out.fur.slice(1, 3), 16) < 90)) {
    out.eyeColor = INK;
    out.eyeColor2 = INK;
  }
  return out;
}
