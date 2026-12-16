/**
 * The pose system. Every animal is built from the same parts: a separate
 * head (see HeadDoodle), one body blob, capsule limbs with round paws,
 * species feet and tail, plus small props and comic effects. A pose is just
 * a "rig" that says where those parts go, so every species can do every pose
 * while still keeping its own silhouette (frog haunches, dog legs, bunny
 * feet, bear bulk, hamster ball, panda patches).
 *
 * Canvas is 120×100 with the ground at y=92.
 */
import type { ReactNode } from "react";
import type { CatStyle, Expr, Species } from "./types";
import { BREAKS, CREAM, DARK, INK, HeadDoodle, head, lineInkFor, Outlined, shade, smooth, Tail, type Pt } from "./draw";

const GROUND = 92;
const ACCENT = "#d9573b";
const MUSTARD = "#e9b44c";
const WATER = "#8fb3c9";
const LEAF = "#8fa58a";

type V = [number, number];

interface BodyShape {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rot?: number;
  /** flat bottom resting on the ground */
  flat?: boolean;
  /** fur standing on end */
  spiky?: boolean;
  /** show a lighter belly (lying on the back) */
  belly?: boolean;
}

interface Limb {
  p: V[];
  /** paw at the end (default true) */
  paw?: boolean;
}

type FxKind =
  | "zzz"
  | "sweat"
  | "bang"
  | "q"
  | "dots"
  | "steam"
  | "notes"
  | "sparkle"
  | "anger"
  | "cloud"
  | "motion"
  | "ghost"
  | "bubble"
  | "spin"
  | "rays"
  | "heart"
  | "thought"
  | "confetti"
  | "pinch";

interface Fx {
  k: FxKind;
  /** offset from the head centre, or an absolute point with abs */
  x: number;
  y: number;
  abs?: boolean;
  s?: number;
  r?: number;
}

type PropKind = "snack" | "mug" | "phone" | "laptop" | "yarn" | "dumbbell" | "sign" | "popper";

interface Prop {
  k: PropKind;
  x: number;
  y: number;
  r?: number;
  s?: number;
}

type Scene = "box" | "jar" | "bread" | "blanket" | "wall" | "ledge";

interface Rig {
  body?: BodyShape;
  head: { x: number; y: number; rot?: number; k?: number; sy?: number };
  /** behind the body */
  back?: Limb[];
  /** in front of the body, behind the head */
  front?: Limb[];
  /** in front of the head */
  over?: Limb[];
  feet?: V[];
  /** seated on the ground (adds frog haunches, dog front legs) */
  seat?: boolean;
  tail?: { x: number; y: number; a: number; front?: boolean } | null;
  expr?: Expr;
  fx?: Fx[];
  props?: Prop[];
  scene?: Scene;
  /** transform for the whole figure (effects stay upright) */
  whole?: string;
}

export type PoseGroup = "日常" | "有梗" | "心情" | "道具";

export interface PoseDef {
  id: string;
  name: string;
  group: PoseGroup;
  rig: Rig;
}

/* ---------- reusable rig pieces ---------- */

const SIT: Rig = {
  body: { x: 60, y: 76, rx: 19, ry: 16, flat: true },
  head: { x: 60, y: 50 },
  feet: [
    [51, 91],
    [69, 91],
  ],
  seat: true,
  front: [
    { p: [[53, 69], [53, 74]] },
    { p: [[67, 69], [67, 74]] },
  ],
  tail: { x: 76, y: 86, a: 0 },
};

const sit = (o: Partial<Rig>): Rig => ({ ...SIT, ...o, head: { ...SIT.head, ...o.head } });

const STAND: Rig = {
  body: { x: 60, y: 70, rx: 15, ry: 14 },
  head: { x: 60, y: 43 },
  back: [
    { p: [[54, 78], [54, 88]], paw: false },
    { p: [[66, 78], [66, 88]], paw: false },
  ],
  feet: [
    [53, 91],
    [67, 91],
  ],
  front: [
    { p: [[48, 64], [45, 76]] },
    { p: [[72, 64], [75, 76]] },
  ],
  tail: { x: 72, y: 78, a: -20 },
};

const stand = (o: Partial<Rig>): Rig => ({ ...STAND, ...o, head: { ...STAND.head, ...o.head } });

const LOAF: Rig = {
  body: { x: 70, y: 80, rx: 32, ry: 12, flat: true },
  head: { x: 42, y: 64 },
  tail: { x: 100, y: 88, a: 172, front: true },
};

const loaf = (o: Partial<Rig>): Rig => ({ ...LOAF, ...o, head: { ...LOAF.head, ...o.head } });

const LIE: Rig = {
  body: { x: 74, y: 83, rx: 30, ry: 9, flat: true },
  head: { x: 36, y: 70 },
  feet: [
    [25, 91],
    [45, 91],
  ],
  tail: { x: 102, y: 84, a: -35 },
};

const lie = (o: Partial<Rig>): Rig => ({ ...LIE, ...o, head: { ...LIE.head, ...o.head } });

const BOW: Rig = {
  body: { x: 72, y: 70, rx: 25, ry: 12, rot: -26 },
  head: { x: 32, y: 72, rot: 6 },
  front: [
    { p: [[42, 84], [18, 90]] },
    { p: [[46, 86], [27, 91]] },
  ],
  back: [
    { p: [[88, 74], [89, 88]], paw: false },
    { p: [[96, 68], [99, 88]], paw: false },
  ],
  feet: [
    [89, 91],
    [100, 91],
  ],
  tail: { x: 95, y: 56, a: -75 },
};

const MELT: Rig = {
  body: { x: 64, y: 87, rx: 46, ry: 5.5, flat: true },
  head: { x: 38, y: 78, sy: 0.8 },
  feet: [
    [16, 91],
    [56, 91],
  ],
  tail: { x: 108, y: 88, a: 10 },
};

const ARMS_CROSSED: Limb[] = [
  { p: [[47, 70], [57, 75], [65, 73]] },
  { p: [[73, 70], [63, 74], [56, 72]], paw: false },
];

/* ---------- the catalog ---------- */

export const POSES: PoseDef[] = [
  { id: "sit", name: "坐好", group: "日常", rig: SIT },
  { id: "loaf", name: "揣手吐司", group: "日常", rig: LOAF },
  { id: "lie", name: "趴著", group: "日常", rig: LIE },
  { id: "stretch", name: "伸懶腰", group: "日常", rig: { ...BOW, expr: "yawn" } },
  { id: "stand", name: "站好", group: "日常", rig: STAND },
  { id: "sleep", name: "呼呼大睡", group: "日常", rig: lie({ expr: "sleep", fx: [{ k: "zzz", x: 18, y: -20 }] }) },
  { id: "wave", name: "打招呼", group: "日常", rig: sit({ front: [{ p: [[53, 69], [53, 74]] }], over: [{ p: [[72, 68], [83, 52]] }], expr: "happy", fx: [{ k: "motion", x: 92, y: 48, abs: true, r: -30 }] }) },
  { id: "blep", name: "吐舌", group: "日常", rig: sit({ head: { x: 60, y: 50, rot: -10 }, expr: "blep" }) },
  { id: "tilt", name: "歪頭", group: "日常", rig: sit({ head: { x: 61, y: 51, rot: 24 }, expr: "big", fx: [{ k: "q", x: 26, y: -16 }] }) },
  { id: "doze", name: "打瞌睡", group: "日常", rig: sit({ head: { x: 60, y: 53, rot: 14 }, expr: "sleep", fx: [{ k: "bubble", x: 3, y: 9 }, { k: "zzz", x: 22, y: -20 }] }) },
  { id: "donut", name: "甜甜圈睡", group: "日常", rig: { body: { x: 66, y: 82, rx: 30, ry: 11, flat: true }, head: { x: 46, y: 76, rot: -14, k: 0.74 }, tail: { x: 94, y: 87, a: 176, front: true }, expr: "sleep", fx: [{ k: "zzz", x: 10, y: -22, s: 0.8 }] } },

  { id: "stare", name: "發呆", group: "有梗", rig: loaf({ expr: "blank", fx: [{ k: "dots", x: 24, y: -18 }] }) },
  { id: "sideeye", name: "斜眼", group: "有梗", rig: sit({ head: { x: 60, y: 50, rot: -6 }, expr: "side" }) },
  { id: "sus", name: "懷疑", group: "有梗", rig: loaf({ head: { x: 42, y: 64, rot: -5 }, expr: "sus" }) },
  { id: "smug", name: "得意", group: "有梗", rig: sit({ head: { x: 60, y: 50, rot: 9 }, front: ARMS_CROSSED, expr: "smug", fx: [{ k: "sparkle", x: 27, y: -12 }] }) },
  { id: "shock", name: "嚇到炸毛", group: "有梗", rig: stand({ body: { x: 60, y: 69, rx: 16, ry: 15, spiky: true }, front: [{ p: [[47, 63], [36, 55]] }, { p: [[73, 63], [84, 55]] }], tail: { x: 72, y: 74, a: -88 }, expr: "shock", fx: [{ k: "bang", x: 26, y: -18 }, { k: "rays", x: 0, y: 0 }] }) },
  { id: "melt", name: "融化", group: "有梗", rig: { ...MELT, expr: "blank" } },
  { id: "bellyup", name: "四腳朝天", group: "有梗", rig: { body: { x: 70, y: 80, rx: 26, ry: 12, flat: true, belly: true }, head: { x: 34, y: 79, rot: -22 }, back: [{ p: [[56, 72], [53, 60]] }, { p: [[64, 70], [64, 57]] }, { p: [[80, 70], [82, 57]] }, { p: [[88, 73], [93, 62]] }], tail: { x: 95, y: 86, a: 8 }, expr: "blep" } },
  { id: "buttup", name: "翹屁股", group: "有梗", rig: { ...BOW, head: { x: 33, y: 71, rot: -8 }, expr: "happy", fx: [{ k: "motion", x: 106, y: 40, abs: true, r: -60 }] } },
  { id: "peek", name: "偷看", group: "有梗", rig: { head: { x: 60, y: 60 }, scene: "ledge", over: [{ p: [[47, 70], [47, 67]] }, { p: [[73, 70], [73, 67]] }], expr: "big" } },
  { id: "sneaky", name: "牆角偷看", group: "有梗", rig: { body: { x: 74, y: 78, rx: 17, ry: 14, flat: true }, head: { x: 64, y: 54, rot: -14 }, scene: "wall", over: [{ p: [[52, 62], [57, 60]] }], tail: { x: 90, y: 86, a: 0 }, expr: "sus" } },
  { id: "box", name: "紙箱", group: "有梗", rig: { head: { x: 60, y: 52 }, scene: "box", over: [{ p: [[49, 70], [49, 66]] }, { p: [[71, 70], [71, 66]] }], expr: "happy" } },
  { id: "jar", name: "我是液體", group: "有梗", rig: { body: { x: 60, y: 76, rx: 17, ry: 15, flat: true }, head: { x: 60, y: 52, k: 0.72 }, scene: "jar", expr: "blank" } },
  { id: "bread", name: "麵包套頭", group: "有梗", rig: sit({ scene: "bread", expr: "blank" }) },
  { id: "sitfat", name: "大叔坐", group: "有梗", rig: { body: { x: 62, y: 74, rx: 21, ry: 18, rot: 8, flat: true, belly: true }, head: { x: 57, y: 46, rot: -5 }, front: [{ p: [[52, 84], [40, 88]], paw: false }, { p: [[72, 84], [84, 88]], paw: false }, { p: [[46, 66], [58, 76]] }], feet: [[38, 90], [86, 90]], tail: { x: 80, y: 88, a: 0 }, expr: "blank" } },
  { id: "superman", name: "飛撲", group: "有梗", rig: { body: { x: 66, y: 58, rx: 24, ry: 10, rot: -4 }, head: { x: 32, y: 56, rot: -8 }, front: [{ p: [[46, 56], [14, 50]] }, { p: [[48, 62], [18, 60]] }], back: [{ p: [[84, 60], [106, 62]] }, { p: [[84, 64], [104, 70]] }], tail: { x: 88, y: 54, a: -12 }, expr: "happy", fx: [{ k: "motion", x: 112, y: 44, abs: true }] } },
  { id: "tumble", name: "翻車", group: "有梗", rig: sit({ expr: "dizzy", whole: "rotate(168 60 62)", fx: [{ k: "spin", x: 60, y: 92, abs: true }] }) },
  { id: "dangle", name: "被拎起來", group: "有梗", rig: { body: { x: 60, y: 66, rx: 12, ry: 20 }, head: { x: 60, y: 34 }, back: [{ p: [[55, 80], [55, 92]] }, { p: [[65, 80], [65, 92]] }], front: [{ p: [[50, 54], [48, 68]] }, { p: [[70, 54], [72, 68]] }], tail: { x: 64, y: 84, a: 95 }, expr: "blank", fx: [{ k: "pinch", x: 0, y: -22 }] } },
  { id: "dead", name: "陣亡", group: "有梗", rig: { ...MELT, expr: "dead", fx: [{ k: "ghost", x: 74, y: 48, abs: true }] } },
  { id: "facepalm", name: "無言", group: "有梗", rig: sit({ front: [{ p: [[53, 69], [53, 74]] }], over: [{ p: [[71, 70], [66, 52]] }], expr: "blank", fx: [{ k: "sweat", x: -24, y: -10 }] }) },

  { id: "cry", name: "哭哭", group: "心情", rig: sit({ expr: "cry", head: { x: 60, y: 51, rot: -4 } }) },
  { id: "angry", name: "氣噗噗", group: "心情", rig: sit({ front: ARMS_CROSSED, expr: "angry", fx: [{ k: "anger", x: 22, y: -16 }, { k: "steam", x: -26, y: -8 }] }) },
  { id: "rain", name: "烏雲罩頂", group: "心情", rig: loaf({ expr: "cry", fx: [{ k: "cloud", x: 2, y: -34 }] }) },
  { id: "shy", name: "害羞", group: "心情", rig: sit({ over: [{ p: [[49, 71], [46, 58]] }, { p: [[71, 71], [74, 58]] }], front: [], expr: "shy", fx: [{ k: "heart", x: 26, y: -16 }] }) },
  { id: "think", name: "思考中", group: "心情", rig: sit({ head: { x: 60, y: 50, rot: -8 }, front: [{ p: [[53, 69], [53, 74]] }], over: [{ p: [[70, 72], [63, 62]] }], expr: "side", fx: [{ k: "thought", x: 26, y: -20 }] }) },
  { id: "pray", name: "拜託拜託", group: "心情", rig: sit({ front: [{ p: [[49, 72], [58, 65]] }, { p: [[71, 72], [62, 65]] }], expr: "big", fx: [{ k: "sparkle", x: 26, y: -14 }, { k: "sparkle", x: -26, y: -4, s: 0.7 }] }) },
  { id: "hooray", name: "萬歲", group: "心情", rig: stand({ front: [{ p: [[48, 63], [37, 47]] }, { p: [[72, 63], [83, 47]] }], expr: "happy", fx: [{ k: "sparkle", x: -30, y: -16 }, { k: "sparkle", x: 30, y: -20, s: 0.8 }] }) },
  { id: "hug", name: "要抱抱", group: "心情", rig: stand({ front: [{ p: [[48, 64], [34, 60]] }, { p: [[72, 64], [86, 60]] }], expr: "big", fx: [{ k: "heart", x: 0, y: -26 }] }) },
  { id: "dance", name: "跳舞", group: "心情", rig: stand({ body: { x: 60, y: 69, rx: 15, ry: 14, rot: 10 }, head: { x: 57, y: 43, rot: -12 }, back: [{ p: [[54, 78], [53, 88]], paw: false }, { p: [[66, 78], [79, 83]] }], feet: [[52, 91]], front: [{ p: [[48, 62], [36, 54]] }, { p: [[72, 65], [83, 74]] }], expr: "squint", fx: [{ k: "notes", x: 28, y: -14 }] }) },

  { id: "tea", name: "下午茶", group: "道具", rig: sit({ front: [{ p: [[50, 70], [54, 73]] }, { p: [[70, 70], [66, 73]] }], props: [{ k: "mug", x: 60, y: 73 }], expr: "happy", fx: [{ k: "steam", x: 60, y: 60, abs: true, s: 0.8 }] }) },
  { id: "snack", name: "吃點心", group: "道具", rig: sit({ front: [{ p: [[50, 72], [55, 68]] }, { p: [[70, 72], [65, 68]] }], props: [{ k: "snack", x: 60, y: 68, r: -10 }], expr: "blep" }) },
  { id: "yarn", name: "玩毛線", group: "道具", rig: sit({ front: [{ p: [[49, 72], [54, 78]] }, { p: [[71, 72], [66, 78]] }], props: [{ k: "yarn", x: 60, y: 82 }], expr: "squint" }) },
  { id: "laptop", name: "加班中", group: "道具", rig: loaf({ head: { x: 52, y: 60 }, props: [{ k: "laptop", x: 54, y: 82 }], tail: { x: 100, y: 88, a: 0 }, expr: "tired", fx: [{ k: "sweat", x: 22, y: -12 }] }) },
  { id: "phone", name: "滑手機", group: "道具", rig: lie({ back: [{ p: [[96, 80], [104, 66]] }, { p: [[90, 80], [94, 64]] }], front: [], feet: [], over: [{ p: [[28, 90], [26, 82]] }, { p: [[46, 90], [48, 82]] }], props: [{ k: "phone", x: 37, y: 86 }], tail: { x: 104, y: 86, a: 0 }, expr: "blank" }) },
  { id: "gym", name: "健身", group: "道具", rig: stand({ front: [{ p: [[48, 64], [45, 76]] }], over: [{ p: [[72, 64], [80, 56]] }], props: [{ k: "dumbbell", x: 82, y: 54, r: 80 }], expr: "angry", fx: [{ k: "sweat", x: -24, y: -12 }] }) },
  { id: "sign", name: "舉牌", group: "道具", rig: stand({ props: [{ k: "sign", x: 86, y: 34 }], front: [{ p: [[48, 64], [45, 76]] }], over: [{ p: [[72, 64], [83, 60]] }], expr: "blank" }) },
  { id: "celebrate", name: "慶祝", group: "道具", rig: sit({ front: [{ p: [[53, 69], [53, 74]] }], over: [{ p: [[72, 68], [80, 58]] }], props: [{ k: "popper", x: 82, y: 56, r: 30 }], expr: "squint", fx: [{ k: "confetti", x: 92, y: 30, abs: true }] }) },
  { id: "blanket", name: "蓋被被", group: "道具", rig: lie({ head: { x: 34, y: 72, rot: -10 }, scene: "blanket", feet: [], expr: "sleep", fx: [{ k: "zzz", x: 18, y: -20 }] }) },
];

export const POSE_BY_ID: Record<string, PoseDef> = Object.fromEntries(POSES.map((p) => [p.id, p]));
export const POSE_IDS = POSES.map((p) => p.id);

/** Poses the game picks from for each moment. */
export const MOOD_POSES = {
  idle: ["sit", "loaf", "lie", "stare", "sideeye", "blep", "tilt", "tea", "snack", "doze", "peek", "box", "jar", "sitfat", "think", "yarn", "phone", "laptop", "stretch", "donut", "sneaky"],
  wrong: ["shock", "cry", "angry", "facepalm", "rain", "sus", "tumble"],
  clear: ["hooray", "dance", "celebrate", "wave", "buttup", "superman", "hug", "smug"],
  lost: ["dead", "melt", "rain", "cry", "bellyup"],
} as const;

/* ---------- species ---------- */

interface SpeciesBody {
  /** body width */
  bw: number;
  /** body height */
  bh: number;
  /** limb thickness */
  lw: number;
  /** foot oval [rx, ry] */
  foot: V;
}

const SPECIES: Record<Species, SpeciesBody> = {
  cat: { bw: 1, bh: 1, lw: 5, foot: [4.4, 3.2] },
  dog: { bw: 1, bh: 1.04, lw: 5.4, foot: [4.6, 3.4] },
  bunny: { bw: 0.94, bh: 1.05, lw: 4.8, foot: [7.6, 3.4] },
  bear: { bw: 1.24, bh: 1.12, lw: 6.6, foot: [5.6, 4.2] },
  hamster: { bw: 1.22, bh: 1.12, lw: 4, foot: [3.2, 2.4] },
  panda: { bw: 1.22, bh: 1.1, lw: 6.6, foot: [5.6, 4.2] },
  frog: { bw: 1.16, bh: 0.84, lw: 4.4, foot: [6, 2.6] },
};

function limbColor(s: CatStyle): string {
  if (s.species === "panda") return DARK;
  if (s.pattern === "point") return s.patternColor;
  return s.fur;
}

function pawColor(s: CatStyle): string {
  if (s.species === "panda") return DARK;
  if (s.pattern === "tuxedo" || s.pattern === "bicolor") return s.muzzle;
  if (s.pattern === "point") return s.patternColor;
  return s.fur;
}

function tailColor(s: CatStyle): string {
  return s.pattern === "calico" ? s.patternColor2 : s.pattern === "point" || s.pattern === "cap" ? s.patternColor : s.fur;
}

/* ---------- drawing helpers ---------- */

function blobPts(b: BodyShape): Pt[] {
  const n = b.spiky ? 18 : 10;
  const pts: Pt[] = [];
  const rot = ((b.rot ?? 0) * Math.PI) / 180;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const r = b.spiky ? (i % 2 ? 1.16 : 0.95) : 1 + 0.035 * Math.sin(i * 2.3);
    let x = Math.cos(a) * b.rx * r;
    let y = Math.sin(a) * b.ry * r;
    let sharp = b.spiky && i % 2 ? 0.85 : 0;
    if (b.flat && Math.sin(a) > 0.6) {
      y = b.ry;
      sharp = Math.abs(Math.cos(a)) > 0.3 ? 0.35 : 0;
      x *= 1.08;
    }
    const xr = x * Math.cos(rot) - y * Math.sin(rot);
    const yr = x * Math.sin(rot) + y * Math.cos(rot);
    pts.push([b.x + xr, b.y + yr, sharp]);
  }
  return pts;
}

/** A limb drawn as an ink capsule under a fur capsule, with a round paw. */
function Limbs({ limbs, color, paw, lw, sw }: { limbs: Limb[]; color: string; paw: string; lw: number; sw: number }) {
  if (!limbs.length) return null;
  const pr = lw * 0.62;
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      {limbs.map((l, i) => {
        const d = smooth(l.p.map(([x, y]) => [x, y] as Pt), false);
        const [ex, ey] = l.p[l.p.length - 1]!;
        return (
          <g key={i}>
            <path d={d} stroke={INK} strokeWidth={lw + sw * 2} />
            {l.paw !== false && <circle cx={ex} cy={ey} r={pr + sw} fill={INK} stroke="none" />}
            <path d={d} stroke={color} strokeWidth={lw} />
            {l.paw !== false && <circle cx={ex} cy={ey} r={pr} fill={paw} stroke="none" />}
          </g>
        );
      })}
    </g>
  );
}

function Feet({ s, sp, feet, sw, centre }: { s: CatStyle; sp: SpeciesBody; feet: V[]; sw: number; centre: number }) {
  const fill = pawColor(s);
  const [rx, ry] = sp.foot;
  return (
    <>
      {feet.map(([x, y], i) => {
        const dir = x < centre ? -1 : 1;
        const fx = s.species === "bunny" ? x + dir * 3 : x;
        const tilt = s.species === "bear" || s.species === "panda" ? dir * 12 : s.species === "frog" ? dir * 18 : 0;
        return (
          <g key={i} transform={`rotate(${tilt} ${fx} ${y - ry})`}>
            <ellipse cx={fx} cy={y - ry * 0.7} rx={rx} ry={ry} fill={fill} stroke={INK} strokeWidth={sw} />
            {s.species === "frog" && <path d={`M${fx - rx * 0.35},${y - ry * 0.2} v${ry * 0.9} M${fx + rx * 0.35},${y - ry * 0.2} v${ry * 0.9}`} stroke={INK} strokeWidth={sw * 0.5} strokeLinecap="round" />}
            {(s.species === "bear" || s.species === "panda") && <ellipse cx={fx} cy={y - ry * 0.5} rx={rx * 0.38} ry={ry * 0.34} fill={s.species === "panda" ? "#6b625a" : shade(s.fur, 0.4)} />}
          </g>
        );
      })}
    </>
  );
}

function TailPart({ s, t, sw, happy }: { s: CatStyle; t: { x: number; y: number; a: number }; sw: number; happy: boolean }) {
  const tf = `translate(${t.x} ${t.y}) rotate(${t.a})`;
  const color = tailColor(s);
  switch (s.species) {
    case "cat":
      return (
        <g transform={tf}>
          <Tail d="M0,0 C11,2 18,-4 15,-16" color={color} sw={sw} />
        </g>
      );
    case "dog":
      return (
        <g transform={tf}>
          <Tail d="M0,0 C5,-2 9,-7 9,-14" color={color} sw={sw} />
          {happy && <path d="M15,-16 q4,2 4,6 M14,-22 q6,1 8,6" stroke={INK} strokeWidth={1.4} fill="none" strokeLinecap="round" />}
        </g>
      );
    case "bunny":
      return <circle cx={t.x} cy={t.y - 2} r={6.2} fill={CREAM} stroke={INK} strokeWidth={sw} />;
    case "bear":
      return <circle cx={t.x} cy={t.y - 2} r={4.4} fill={s.fur} stroke={INK} strokeWidth={sw} />;
    case "panda":
      return <circle cx={t.x} cy={t.y - 2} r={4.4} fill={DARK} stroke={INK} strokeWidth={sw} />;
    default:
      return null;
  }
}

function BodyCoat({ s, b }: { s: CatStyle; b: BodyShape }) {
  const { x, y, rx, ry } = b;
  const pc = s.patternColor;
  const items: ReactNode[] = [];
  const stripe = (d: string, key: string) => <path key={key} d={d} stroke={pc} strokeWidth={2.6} strokeLinecap="round" fill="none" />;
  const tf = b.rot ? `rotate(${b.rot} ${x} ${y})` : undefined;
  switch (s.pattern) {
    case "tabby":
      for (const i of [-1, 0, 1]) items.push(stripe(`M${x + i * rx * 0.42},${y - ry - 2} v${ry * 0.62}`, `s${i}`));
      items.push(stripe(`M${x - rx - 2},${y + ry * 0.1} h${rx * 0.32}`, "l"));
      items.push(stripe(`M${x + rx + 2},${y + ry * 0.1} h${-rx * 0.32}`, "r"));
      break;
    case "tuxedo":
    case "bicolor":
      items.push(<ellipse key="bib" cx={x} cy={y + ry * 0.35} rx={rx * (s.pattern === "bicolor" ? 0.78 : 0.5)} ry={ry * 0.85} fill={s.muzzle} />);
      break;
    case "calico":
      items.push(<ellipse key="a" cx={x - rx * 0.55} cy={y - ry * 0.45} rx={rx * 0.5} ry={ry * 0.55} fill={s.patternColor2} />);
      items.push(<ellipse key="b" cx={x + rx * 0.6} cy={y + ry * 0.25} rx={rx * 0.45} ry={ry * 0.6} fill={pc} />);
      break;
    case "cap":
      items.push(<ellipse key="c" cx={x + rx * 0.3} cy={y - ry * 0.85} rx={rx * 0.62} ry={ry * 0.55} fill={pc} />);
      break;
    case "patch":
      items.push(<ellipse key="p" cx={x - rx * 0.35} cy={y - ry * 0.15} rx={6.4} ry={5.6} fill={pc} />);
      break;
  }
  if (s.species === "panda") items.push(<rect key="band" x={x - rx - 4} y={y - ry - 2} width={rx * 2 + 8} height={ry * 0.75} fill={DARK} />);
  if (b.belly || s.species === "hamster" || s.species === "bear") {
    const lighter = s.pattern === "tuxedo" || s.pattern === "bicolor" ? s.muzzle : s.species === "panda" ? CREAM : shade(s.fur, 0.42);
    items.push(<ellipse key="belly" cx={x} cy={y + ry * 0.2} rx={rx * 0.55} ry={ry * 0.6} fill={lighter} />);
  }
  return <g transform={tf}>{items}</g>;
}

/* ---------- effects ---------- */

const star = (x: number, y: number, r: number) => `M${x},${y - r} Q${x},${y} ${x + r},${y} Q${x},${y} ${x},${y + r} Q${x},${y} ${x - r},${y} Q${x},${y} ${x},${y - r}Z`;

function FxPart({ f, hx, hy }: { f: Fx; hx: number; hy: number }) {
  const x = f.abs ? f.x : hx + f.x;
  const y = f.abs ? f.y : hy + f.y;
  const s = f.s ?? 1;
  const ink = { stroke: INK, strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  const g = (children: ReactNode) => <g transform={`translate(${x} ${y}) scale(${s}) rotate(${f.r ?? 0})`}>{children}</g>;
  switch (f.k) {
    case "zzz":
      return g(
        <g {...ink} strokeWidth={1.7}>
          <path d="M0,0 h6 l-6,6 h6" />
          <path d="M9,-9 h4.4 l-4.4,4.4 h4.4" />
          <path d="M15,-16 h3.2 l-3.2,3.2 h3.2" />
        </g>,
      );
    case "sweat":
      return g(<path d="M0,-5 q4,5 3.4,7.6 a3.4,3.4 0 0 1 -6.8,0 q-0.6,-2.6 3.4,-7.6Z" fill={WATER} stroke={INK} strokeWidth={1.2} />);
    case "bang":
      return g(
        <>
          <path d="M-1.6,-9 h3.2 l-0.8,9.5 h-1.6Z" fill={ACCENT} stroke={INK} strokeWidth={1.1} strokeLinejoin="round" />
          <circle cx={0} cy={4} r={1.9} fill={ACCENT} stroke={INK} strokeWidth={1.1} />
          <path d="M7,-10 h2.6 l-0.7,8 h-1.2Z M7.6,1 h1.6" fill={ACCENT} stroke={INK} strokeWidth={1.1} strokeLinejoin="round" />
        </>,
      );
    case "q":
      return g(
        <>
          <path d="M-3.4,-5 q0,-4.4 3.6,-4.4 q3.8,0 3.8,3.6 q0,2.6 -3.4,3.8 v2.4" {...ink} strokeWidth={2} />
          <circle cx={0} cy={5} r={1.3} fill={INK} />
        </>,
      );
    case "dots":
      return g(
        <g fill={INK}>
          <circle cx={0} cy={0} r={1.4} />
          <circle cx={5} cy={0} r={1.4} />
          <circle cx={10} cy={0} r={1.4} />
        </g>,
      );
    case "steam":
      return g(
        <g {...ink} strokeWidth={1.5} opacity={0.75}>
          <path d="M-3,0 q-2.4,-3 0,-6 q2.4,-3 0,-6" />
          <path d="M3,-2 q-2.4,-3 0,-6 q2.4,-3 0,-6" />
        </g>,
      );
    case "notes":
      return g(
        <g fill={INK}>
          <ellipse cx={0} cy={0} rx={2.4} ry={1.8} transform="rotate(-20)" />
          <path d="M2,-0.6 v-9 l5,-1.6 v2.4 l-5,1.6" stroke={INK} strokeWidth={1.3} fill="none" strokeLinejoin="round" />
          <ellipse cx={9} cy={-9} rx={2} ry={1.5} transform="rotate(-20 9 -9)" />
          <path d="M10.6,-9.4 v-6.6 l3,1" stroke={INK} strokeWidth={1.2} fill="none" />
        </g>,
      );
    case "sparkle":
      return g(
        <>
          <path d={star(0, 0, 5)} fill={MUSTARD} stroke={INK} strokeWidth={1.1} strokeLinejoin="round" />
          <path d={star(7, -6, 2.6)} fill={MUSTARD} stroke={INK} strokeWidth={0.9} strokeLinejoin="round" />
        </>,
      );
    case "anger":
      return g(
        <g stroke={ACCENT} strokeWidth={2} strokeLinecap="round" fill="none">
          <path d="M-5,-1.6 q3,0 3.4,-3.4 M1.6,-5 q0.4,3.4 3.4,3.4 M5,1.6 q-3,0 -3.4,3.4 M-1.6,5 q-0.4,-3.4 -3.4,-3.4" />
        </g>,
      );
    case "cloud":
      return g(
        <>
          <path d="M-15,4 q-6,0 -5,-6 q1,-5 7,-4 q2,-7 9,-6 q6,0 7,6 q6,-1 7,5 q0,5 -6,5Z" fill="#b8b4ad" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
          <g stroke={WATER} strokeWidth={1.8} strokeLinecap="round">
            <path d="M-10,9 l-1.6,4.4 M-2,9 l-1.6,4.4 M6,9 l-1.6,4.4" />
            <path d="M-6,16 l-1.6,4.4 M2,16 l-1.6,4.4" />
          </g>
        </>,
      );
    case "motion":
      return g(
        <g {...ink} strokeWidth={1.6}>
          <path d="M0,-6 h7 M2,0 h9 M0,6 h7" />
        </g>,
      );
    case "ghost":
      return g(
        <g opacity={0.92}>
          <path d="M-8,8 v-8 a8,8 0 0 1 16,0 v8 q-2,-2.4 -4,0 q-2,-2.4 -4,0 q-2,-2.4 -4,0 q-2,-2.4 -4,0Z" fill="#fbf9f4" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
          <path d="M-3.4,-1 l2,2 M-1.4,-1 l-2,2 M1.4,-1 l2,2 M3.4,-1 l-2,2" stroke={INK} strokeWidth={1} strokeLinecap="round" />
          <path d="M-9,-8 q-2,-4 1,-7 M10,-4 q3,-3 1,-7" stroke={INK} strokeWidth={1} fill="none" strokeLinecap="round" opacity={0.6} />
        </g>,
      );
    case "bubble":
      return g(
        <>
          <circle cx={4} cy={0} r={4.6} fill="#d6e6ee" stroke={INK} strokeWidth={1.1} opacity={0.9} />
          <circle cx={2.6} cy={-1.6} r={1.1} fill="#fff" />
        </>,
      );
    case "spin":
      return g(
        <>
          <ellipse cx={0} cy={0} rx={18} ry={4.4} fill="none" stroke={INK} strokeWidth={1.1} strokeDasharray="3 3" opacity={0.6} />
          <path d={star(-16, -1, 3.4)} fill={MUSTARD} stroke={INK} strokeWidth={0.9} />
          <path d={star(6, 4, 3)} fill={MUSTARD} stroke={INK} strokeWidth={0.9} />
          <path d={star(15, -3, 2.6)} fill={MUSTARD} stroke={INK} strokeWidth={0.9} />
        </>,
      );
    case "rays":
      return g(
        <g {...ink} strokeWidth={1.5}>
          <path d="M-27,-14 l-6,-3 M-28,-4 h-7 M27,-14 l6,-3 M28,-4 h7 M-21,-24 l-4,-5 M21,-24 l4,-5" />
        </g>,
      );
    case "heart":
      return g(<path d="M0,4 q-7,-4.4 -6,-8.4 q1.6,-3.6 6,-0.6 q4.4,-3 6,0.6 q1,4 -6,8.4Z" fill={ACCENT} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />);
    case "thought":
      return g(
        <>
          <circle cx={-8} cy={8} r={1.6} fill="#fbf9f4" stroke={INK} strokeWidth={1} />
          <circle cx={-4} cy={3} r={2.4} fill="#fbf9f4" stroke={INK} strokeWidth={1.1} />
          <path d="M-2,-2 q-4,-1 -2,-6 q1,-5 6,-4 q3,-4 8,-1 q5,0 4,6 q1,5 -5,5 q-4,3 -11,0Z" fill="#fbf9f4" stroke={INK} strokeWidth={1.3} strokeLinejoin="round" />
          <path d="M6,-9 v1" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
        </>,
      );
    case "confetti":
      return g(
        <g stroke={INK} strokeWidth={0.8}>
          <rect x={-8} y={-2} width={4} height={2.4} fill={ACCENT} transform="rotate(20 -6 -1)" />
          <rect x={4} y={-8} width={4} height={2.4} fill={MUSTARD} transform="rotate(-30 6 -7)" />
          <rect x={10} y={4} width={4} height={2.4} fill={LEAF} transform="rotate(40 12 5)" />
          <circle cx={-2} cy={-10} r={1.6} fill={WATER} />
          <circle cx={14} cy={-4} r={1.4} fill={ACCENT} />
          <path d="M-4,8 q2,-2 4,0 t4,0" fill="none" stroke={MUSTARD} strokeWidth={1.6} />
        </g>,
      );
    case "pinch":
      return g(
        <g {...ink} strokeWidth={1.5}>
          <path d="M-6,0 l-3,-6 M0,-2 v-7 M6,0 l3,-6" />
        </g>,
      );
  }
}

/* ---------- props ---------- */

function snackFor(sp: Species): ReactNode {
  const o = { stroke: INK, strokeWidth: 1.3, strokeLinejoin: "round" as const };
  switch (sp) {
    case "dog":
      return (
        <g {...o} fill={CREAM}>
          <rect x={-7} y={-2} width={14} height={4} rx={1} />
          <circle cx={-7.5} cy={-2.4} r={2.6} />
          <circle cx={-7.5} cy={2.4} r={2.6} />
          <circle cx={7.5} cy={-2.4} r={2.6} />
          <circle cx={7.5} cy={2.4} r={2.6} />
          <rect x={-6} y={-1.2} width={12} height={2.4} stroke="none" />
        </g>
      );
    case "bunny":
      return (
        <g {...o}>
          <path d="M-2,-5 q4,-1 5,0 l-2,14 q-1,1.4 -1.6,0Z" fill="#e58a4c" />
          <path d="M0,-5 q-3,-5 -1,-8 M1,-5 q1,-5 4,-7" fill="none" stroke={LEAF} strokeWidth={2} strokeLinecap="round" />
        </g>
      );
    case "bear":
      return (
        <g {...o}>
          <path d="M-6,-3 h12 l-1,9 q-5,2.4 -10,0Z" fill={MUSTARD} />
          <rect x={-6.6} y={-6} width={13.2} height={3.4} rx={1.4} fill="#b07a4e" />
        </g>
      );
    case "hamster":
      return (
        <g {...o}>
          <path d="M0,-6 q4.4,4 0,12 q-4.4,-8 0,-12Z" fill="#3b3634" />
          <path d="M0,-4 v8" stroke={CREAM} strokeWidth={1} />
        </g>
      );
    case "panda":
      return (
        <g {...o}>
          <rect x={-2} y={-10} width={4} height={20} rx={1.6} fill={LEAF} />
          <path d="M-2,-3 h4 M-2,4 h4" stroke={INK} strokeWidth={1} />
          <path d="M2,-6 q6,-4 9,-1 q-5,3 -9,1Z" fill={LEAF} />
        </g>
      );
    case "frog":
      return (
        <g {...o}>
          <circle cx={0} cy={0} r={2.4} fill={INK} />
          <ellipse cx={-3} cy={-3} rx={3} ry={1.8} fill="#e6eef2" transform="rotate(30 -3 -3)" />
          <ellipse cx={3} cy={-3} rx={3} ry={1.8} fill="#e6eef2" transform="rotate(-30 3 -3)" />
        </g>
      );
    default:
      return (
        <g {...o}>
          <path d="M-8,0 q6,-6 12,0 q-6,6 -12,0Z" fill={WATER} />
          <path d="M4,0 l5,-4 v8Z" fill={WATER} />
          <circle cx={-4.4} cy={-0.6} r={0.9} fill={INK} stroke="none" />
        </g>
      );
  }
}

function PropPart({ p, s }: { p: Prop; s: CatStyle }) {
  const o = { stroke: INK, strokeWidth: 1.6, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  let body: ReactNode = null;
  switch (p.k) {
    case "snack":
      body = snackFor(s.species);
      break;
    case "mug":
      body = (
        <g {...o}>
          <path d="M7,-4 q6,0 6,4 q0,4 -6,4" fill="none" strokeWidth={2.2} />
          <path d="M-8,-7 h16 v11 q0,6 -6,6 h-4 q-6,0 -6,-6Z" fill={CREAM} />
          <path d="M-8,-2 h16" stroke={ACCENT} strokeWidth={2.4} />
        </g>
      );
      break;
    case "phone":
      body = (
        <g {...o}>
          <rect x={-5} y={-9} width={10} height={17} rx={2} fill="#3b3634" />
          <rect x={-3.4} y={-7} width={6.8} height={12} rx={1} fill="#cfe0e8" stroke="none" />
        </g>
      );
      break;
    case "laptop":
      body = (
        <g {...o}>
          <path d="M-20,-18 h40 l-2,18 h-36Z" fill="#cfc6b7" />
          <rect x={-26} y={0} width={52} height={5} rx={2} fill="#a0978c" />
          <circle cx={0} cy={-9} r={2.6} fill={CREAM} stroke="none" />
        </g>
      );
      break;
    case "yarn":
      body = (
        <g {...o}>
          <path d="M8,3 q10,4 18,0" fill="none" stroke={s.accColor} strokeWidth={1.6} />
          <circle cx={0} cy={0} r={9} fill={s.accColor === "#fbfaf6" ? ACCENT : s.accColor} />
          <path d="M-7,-5 q7,3 12,10 M-8,1 q7,-1 13,-8 M-3,8 q1,-8 7,-14" fill="none" stroke={INK} strokeWidth={1} opacity={0.55} />
        </g>
      );
      break;
    case "dumbbell":
      body = (
        <g {...o}>
          <rect x={-10} y={-1.4} width={20} height={2.8} fill="#a0978c" />
          <rect x={-14} y={-6} width={5} height={12} rx={1.4} fill="#3b3634" />
          <rect x={9} y={-6} width={5} height={12} rx={1.4} fill="#3b3634" />
        </g>
      );
      break;
    case "sign":
      body = (
        <g {...o}>
          <path d="M0,8 v46" strokeWidth={4.6} />
          <path d="M0,8 v46" stroke="#c4a988" strokeWidth={2.2} />
          <rect x={-16} y={-12} width={32} height={22} rx={2} fill="#fbf9f4" />
          <path d="M0,4 q-7,-4.4 -6,-8.4 q1.6,-3.6 6,-0.6 q4.4,-3 6,0.6 q1,4 -6,8.4Z" fill={ACCENT} strokeWidth={1.2} />
        </g>
      );
      break;
    case "popper":
      body = (
        <g {...o}>
          <path d="M-4,8 l4,-16 l4,16Z" fill={MUSTARD} />
          <path d="M-2.6,2 l5.2,0 M-1.4,-3 h2.8" stroke={ACCENT} strokeWidth={1.6} />
        </g>
      );
      break;
  }
  return <g transform={`translate(${p.x} ${p.y}) rotate(${p.r ?? 0}) scale(${p.s ?? 1})`}>{body}</g>;
}

/* ---------- scenes ---------- */

const BOX = "#d9b98c";
const BOX_DARK = "#b9956a";

function SceneBack({ scene, sw }: { scene?: Scene; sw: number }) {
  const o = { stroke: INK, strokeWidth: sw, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  switch (scene) {
    case "box":
      return <path d="M34,66 l8,-12 h36 l8,12Z" fill={BOX_DARK} {...o} />;
    case "blanket":
      return <rect x={14} y={78} width={34} height={14} rx={6} fill="#fbf9f4" {...o} />;
    default:
      return null;
  }
}

function SceneMid({ scene, sw }: { scene?: Scene; sw: number }) {
  if (scene !== "bread") return null;
  const o = { stroke: INK, strokeWidth: sw, strokeLinejoin: "round" as const };
  return (
    <g>
      <path d="M30,70 v-34 q-6,-4 -4,-12 q4,-12 34,-12 q30,0 34,12 q2,8 -4,12 v34Z" fill="#c98c4a" {...o} />
      <path d="M34,66 v-30 q-5,-3 -3,-9 q4,-10 29,-10 q25,0 29,10 q2,6 -3,9 v30Z" fill="#f2d8a6" />
    </g>
  );
}

function SceneFront({ scene, sw }: { scene?: Scene; sw: number }) {
  const o = { stroke: INK, strokeWidth: sw, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  switch (scene) {
    case "box":
      return (
        <g>
          <rect x={34} y={66} width={52} height={26} fill={BOX} {...o} />
          <path d="M34,66 l-10,9 M86,66 l10,9" {...o} />
          <path d="M34,66 l-10,9 l10,1Z M86,66 l10,9 l-10,1Z" fill={BOX_DARK} {...o} />
          <path d="M54,76 h12" stroke={BOX_DARK} strokeWidth={2.4} strokeLinecap="round" />
        </g>
      );
    case "jar":
      return (
        <g>
          <path d="M38,34 h44 v4 q8,4 8,14 v34 q0,6 -6,6 h-48 q-6,0 -6,-6 v-34 q0,-10 8,-14Z" fill="#d6e6ee" fillOpacity={0.28} {...o} />
          <rect x={36} y={28} width={48} height={7} rx={2.4} fill="#a0978c" {...o} />
          <path d="M37,52 v22" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" opacity={0.8} />
        </g>
      );
    case "ledge":
      return (
        <g>
          <rect x={6} y={68} width={108} height={26} rx={2} fill="#c4a988" {...o} />
          <path d="M8,74 h104" stroke="#a88c69" strokeWidth={1.6} />
          <path d="M16,84 h20 M60,88 h24 M96,82 h14" stroke="#a88c69" strokeWidth={1.4} strokeLinecap="round" />
        </g>
      );
    case "wall":
      return (
        <g>
          <rect x={8} y={14} width={45} height={80} rx={2} fill="#e8dfcf" {...o} />
          <path d="M14,30 h16 M34,30 h12 M14,48 h10 M28,48 h18 M14,66 h20 M38,66 h10 M14,82 h14 M32,82 h14" stroke="#cfc6b7" strokeWidth={1.4} strokeLinecap="round" />
        </g>
      );
    case "blanket":
      return (
        <g>
          <path d="M40,74 q30,-10 76,-2 v20 h-80Z" fill={LEAF} {...o} />
          <path d="M60,72 v19 M84,70 v21 M104,71 v20" stroke="#fbf9f4" strokeWidth={1.1} strokeDasharray="2.4 2.4" />
          <path d="M40,74 q30,-10 76,-2" fill="none" stroke="#fbf9f4" strokeWidth={1.1} strokeDasharray="2.4 2.4" transform="translate(0 4)" />
        </g>
      );
    default:
      return null;
  }
}

/* ---------- the figure ---------- */

export function Figure({ s, pose, expr, uid, sw, fx = true }: { s: CatStyle; pose: string; expr?: Expr; uid: string; sw: number; fx?: boolean }) {
  const def = POSE_BY_ID[pose] ?? POSE_BY_ID.sit!;
  const rig = def.rig;
  const sp = SPECIES[s.species] ?? SPECIES.cat;
  const e: Expr = expr ?? rig.expr ?? "normal";

  const body = rig.body ? { ...rig.body, rx: rig.body.rx * sp.bw, ry: rig.body.ry * sp.bh } : undefined;
  if (body && rig.body?.flat) body.y = rig.body.y + rig.body.ry - body.ry;

  const k = (rig.head.k ?? 0.8) * (s.species === "hamster" ? 0.94 : 1);
  const g = head(s, 0, 0, k);
  const sinkHamster = s.species === "hamster" && rig.seat ? 5 : 0;
  const hx = rig.head.x;
  const hy = rig.head.y + sinkHamster;
  const hTf = `translate(${hx} ${hy - g.hh * 0.5}) rotate(${rig.head.rot ?? 0} 0 ${g.hh * 0.5})${rig.head.sy ? ` translate(0 ${g.hh * (1 - rig.head.sy)}) scale(1 ${rig.head.sy})` : ""}`;

  const lc = limbColor(s);
  const pc = pawColor(s);
  const bodyD = body ? smooth(blobPts(body), true) : "";
  const clip = `bc-${uid}`;
  const breaks = BREAKS[(s.name.length + pose.length) % BREAKS.length];
  const happy = e === "happy" || e === "squint";

  // species extras for seated poses
  const extraBack: Limb[] = [];
  const legs: Limb[] = [];
  const extraFront: ReactNode[] = [];
  if (rig.seat && body) {
    if (s.species === "dog") {
      // straight front legs: a sitting dog stands tall on them
      legs.push({ p: [[body.x - 6, body.y - body.ry * 0.5], [body.x - 6, GROUND - 3]], paw: false });
      legs.push({ p: [[body.x + 6, body.y - body.ry * 0.5], [body.x + 6, GROUND - 3]], paw: false });
    }
    if (s.species === "frog") {
      for (const dir of [-1, 1]) {
        const x = body.x + dir * body.rx * 0.88;
        extraFront.push(
          <ellipse key={`h${dir}`} cx={x} cy={GROUND - 8} rx={9} ry={7.4} fill={s.fur} stroke={INK} strokeWidth={sw} transform={`rotate(${dir * -20} ${x} ${GROUND - 8})`} />,
        );
      }
    }
  }
  const feet = rig.feet ?? [];
  const spread = s.species === "frog" ? 1.5 : s.species === "bear" || s.species === "panda" ? 1.25 : s.species === "dog" ? 0.75 : 1;
  const seatFeet = rig.seat && body ? feet.map(([x, y]) => [body.x + (x - body.x) * spread, y] as V) : feet;

  const figure = (
    <>
      <SceneBack scene={rig.scene} sw={sw} />
      {rig.tail && !rig.tail.front && <TailPart s={s} t={rig.tail} sw={sw} happy={happy} />}
      <Limbs limbs={[...extraBack, ...(rig.back ?? [])]} color={lc} paw={pc} lw={sp.lw} sw={sw} />
      {body && (
        <>
          <defs>
            <clipPath id={clip}>
              <path d={bodyD} />
            </clipPath>
          </defs>
          <Outlined
            d={bodyD}
            fill={s.fur}
            sw={sw}
            breaks={breaks}
            extra={
              <g clipPath={`url(#${clip})`}>
                <BodyCoat s={s} b={body} />
              </g>
            }
          />
        </>
      )}
      {extraFront}
      <Limbs limbs={legs} color={lc} paw={pc} lw={sp.lw} sw={sw} />
      {rig.tail && rig.tail.front && <TailPart s={s} t={rig.tail} sw={sw} happy={happy} />}
      <Feet s={s} sp={sp} feet={seatFeet} sw={sw} centre={body?.x ?? 60} />
      {(s.species === "hamster" || s.species === "dog") && rig.seat && rig.front === SIT.front ? null : s.species === "hamster" && rig.seat ? null : <Limbs limbs={rig.front ?? []} color={lc} paw={pc} lw={sp.lw} sw={sw} />}
      <SceneMid scene={rig.scene} sw={sw} />
      <g transform={hTf}>
        <HeadDoodle s={s} g={g} sw={sw} expr={e} uid={`${uid}h`} />
      </g>
      {s.species === "hamster" && rig.seat && <Limbs limbs={(rig.front ?? []).map((l) => ({ ...l, p: l.p.map(([x, y]) => [x, y + 2] as V) }))} color={lc} paw={pc} lw={sp.lw} sw={sw} />}
      {(rig.props ?? []).map((p, i) => (
        <PropPart key={i} p={p} s={s} />
      ))}
      <Limbs limbs={rig.over ?? []} color={lc} paw={pc} lw={sp.lw} sw={sw} />
      <SceneFront scene={rig.scene} sw={sw} />
    </>
  );
  return (
    <>
      {rig.whole ? <g transform={rig.whole}>{figure}</g> : figure}
      {fx && (rig.fx ?? []).map((f, i) => <FxPart key={i} f={f} hx={hx} hy={hy} />)}
    </>
  );
}

export { lineInkFor };
