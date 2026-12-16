import type { Accessory, CatStyle, Pattern } from "./types";

type Preset = CatStyle & { unlock: number; tagline: string };

const base: Omit<CatStyle, "id" | "name"> = {
  face: "classic",
  ears: "pointy",
  maturity: 30,
  fur: "#f7efe3",
  muzzle: "#ffffff",
  pattern: "solid",
  patternColor: "#e59a52",
  patternColor2: "#3b3236",
  eyes: "sparkle",
  eyeColor: "#7cc3e8",
  eyeColor2: "#7cc3e8",
  mouth: "omega",
  nose: "#f08a9c",
  blush: true,
  lashes: false,
  accessory: "none",
  accColor: "#f07f9a",
};

function cat(id: string, name: string, tagline: string, unlock: number, o: Partial<CatStyle>): Preset {
  const c = { ...base, ...o, id, name, unlock, tagline };
  if (!o.eyeColor2) c.eyeColor2 = c.eyeColor;
  return c;
}

/** Twelve original house cats. `unlock` = stars needed. */
export const PRESETS: Preset[] = [
  cat("mochi", "糰子", "軟綿綿的白麻糬", 0, { face: "mochi", ears: "round", maturity: 8, fur: "#fbf5ec", accessory: "bow", accColor: "#f48fb1" }),
  cat("mikan", "橘子", "愛曬太陽的橘貓", 0, { fur: "#f6b46b", muzzle: "#fff4e6", pattern: "tabby", patternColor: "#df8a3c", eyeColor: "#f2c14e", accessory: "leaf", accColor: "#8fc46b", maturity: 22 }),
  cat("kuro", "黑糖", "安靜的小黑貓", 0, { fur: "#3a3337", muzzle: "#4a4247", eyes: "gem", eyeColor: "#f5d04f", mouth: "tiny", nose: "#d98c9a", blush: false, accessory: "bell", accColor: "#e2556a", maturity: 35 }),
  cat("latte", "奶茶", "優雅的暹羅小姐", 0, { face: "slender", fur: "#f3e6d4", muzzle: "#f8efe4", pattern: "point", patternColor: "#7a5a4a", eyes: "almond", eyeColor: "#6fb2e6", mouth: "smile", lashes: true, blush: false, accessory: "pearls", maturity: 78 }),
  cat("calico", "三花", "調皮的三花妹", 6, { fur: "#fff9f1", pattern: "calico", patternColor: "#eea25a", patternColor2: "#3d3437", eyeColor: "#8fd08a", accessory: "flower", accColor: "#ff9fb7", maturity: 30 }),
  cat("earl", "伯爵", "藍灰色的紳士", 12, { face: "mochi", ears: "round", fur: "#a9b3c4", muzzle: "#bfc8d6", eyes: "almond", eyeColor: "#f0a64a", mouth: "smile", blush: false, accessory: "bowtie", accColor: "#3f5a8a", maturity: 66 }),
  cat("fold", "摺摺", "想睡覺的摺耳貓", 20, { face: "mochi", ears: "fold", fur: "#e9d6bf", muzzle: "#fbf3e8", pattern: "tabby", patternColor: "#cfae8b", eyes: "sleepy", accessory: "scarf", accColor: "#e46b6b", maturity: 12 }),
  cat("tux", "燕尾", "穿禮服的管家", 35, { fur: "#2f2b31", muzzle: "#ffffff", pattern: "tuxedo", eyes: "almond", eyeColor: "#9ad07a", mouth: "smile", nose: "#e48d9d", blush: false, accessory: "monocle", maturity: 82 }),
  cat("peach", "蜜桃", "粉紅色的夢幻貓", 50, { face: "mochi", ears: "round", fur: "#ffd9df", muzzle: "#fff3f5", pattern: "hearts", patternColor: "#ff8fab", eyeColor: "#b48cf0", lashes: true, accessory: "tiara", accColor: "#ff6f98", maturity: 4 }),
  cat("tora", "小虎", "森林裡的冒險家", 70, { ears: "tufted", fur: "#c9a27a", muzzle: "#f3e5d2", pattern: "tabby", patternColor: "#7c5b3e", eyes: "almond", eyeColor: "#a5cf5f", mouth: "fang", blush: false, accessory: "headphones", accColor: "#5aa7c7", maturity: 52 }),
  cat("snow", "雪球", "長毛的雪國公主", 95, { face: "fluffy", ears: "tufted", fur: "#ffffff", muzzle: "#ffffff", eyeColor: "#6fb2e6", eyeColor2: "#f2c14e", lashes: true, accessory: "crown", accColor: "#e2556a", maturity: 74 }),
  cat("night", "夜燈", "月光下的魔女貓", 120, { face: "slender", fur: "#3b3a52", muzzle: "#4d4c66", pattern: "stars", patternColor: "#ffe07a", eyes: "almond", eyeColor: "#ffd36b", lashes: true, blush: false, nose: "#c98aa0", accessory: "witch", accColor: "#6c4fb3", maturity: 90 }),
];

export const DEFAULT_CAT: CatStyle = (({ unlock: _u, tagline: _t, ...c }) => c)(PRESETS[0]!);

export function presetToStyle(p: Preset): CatStyle {
  const { unlock: _u, tagline: _t, ...c } = p;
  return { ...c };
}

export const ACCESSORY_UNLOCK: Record<Accessory, number> = {
  none: 0,
  bow: 0,
  flower: 0,
  leaf: 0,
  bell: 0,
  glasses: 0,
  bowtie: 8,
  scarf: 15,
  beret: 25,
  headphones: 40,
  pearls: 55,
  monocle: 75,
  crown: 100,
  tiara: 130,
  witch: 160,
};

export const ACCESSORY_NAMES: Record<Accessory, string> = {
  none: "無",
  bow: "蝴蝶結",
  flower: "小花",
  leaf: "嫩葉",
  bell: "鈴鐺",
  glasses: "圓眼鏡",
  bowtie: "領結",
  scarf: "圍巾",
  beret: "貝雷帽",
  headphones: "耳機",
  pearls: "珍珠",
  monocle: "單片鏡",
  crown: "皇冠",
  tiara: "后冠",
  witch: "魔女帽",
};

export const PATTERN_NAMES: Record<Pattern, string> = {
  solid: "純色",
  tabby: "虎斑",
  tuxedo: "賓士",
  calico: "三花",
  point: "重點色",
  cap: "戴帽",
  patch: "眼罩",
  hearts: "愛心",
  stars: "星星",
};

export const FUR_COLORS = [
  "#fbf5ec", "#ffffff", "#f3e6d4", "#e9d6bf", "#f6b46b", "#c9a27a", "#a9b3c4",
  "#8d8a93", "#3a3337", "#ffd9df", "#d9cff5", "#cfe8e0", "#3b3a52",
];
export const PATTERN_COLORS = [
  "#df8a3c", "#eea25a", "#7c5b3e", "#7a5a4a", "#3d3437", "#6b6f7e", "#cfae8b",
  "#ff8fab", "#b48cf0", "#ffe07a", "#8fc4b4",
];
export const EYE_COLORS = [
  "#7cc3e8", "#6fb2e6", "#f2c14e", "#f0a64a", "#8fd08a", "#a5cf5f", "#b48cf0", "#ff8fab", "#9b7b5f",
];
export const ACC_COLORS = [
  "#f48fb1", "#e2556a", "#e46b6b", "#f6a04d", "#8fc46b", "#5aa7c7", "#3f5a8a", "#6c4fb3", "#3a3337",
];
