/**
 * Hand-drawn doodle animals. Every piece in Purrquilt is one soft, slightly
 * lopsided blob with a thick ink outline broken into strokes, flat fills,
 * dot eyes and a tiny mouth. Head and body share one outline, so a sitting
 * cat reads as a single shape, the way a quick pen doodle would.
 *
 * `variant="bust"` (viewBox 100×100) is the head alone, used on the board.
 * `variant="full"` (viewBox 120×100) shows the whole animal in its pose.
 */
import { useId, type ReactNode } from "react";
import type { CatStyle, Species } from "./types";

export const INK = "#2b2622";
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const r2 = (x: number) => Math.round(x * 100) / 100;

/** [x, y, sharpness 0 (smooth) .. 1 (corner)] */
type Pt = [number, number, number?];

/** Smooth path through points (Catmull-Rom), with optional sharp corners. */
function smooth(pts: Pt[], closed: boolean): string {
  const n = pts.length;
  const at = (i: number): Pt => (closed ? pts[(i + n) % n]! : pts[Math.max(0, Math.min(n - 1, i))]!);
  let d = `M${r2(pts[0]![0])},${r2(pts[0]![1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const k1 = (1 - (p1[2] ?? 0)) / 6;
    const k2 = (1 - (p2[2] ?? 0)) / 6;
    const c1x = p1[0] + (p2[0] - p0[0]) * k1, c1y = p1[1] + (p2[1] - p0[1]) * k1;
    const c2x = p2[0] - (p3[0] - p1[0]) * k2, c2y = p2[1] - (p3[1] - p1[1]) * k2;
    d += `C${r2(c1x)},${r2(c1y)} ${r2(c2x)},${r2(c2y)} ${r2(p2[0])},${r2(p2[1])}`;
  }
  return closed ? d + "Z" : d;
}

/** Darken/lighten a hex colour by amount (-1..1). */
export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
  r = Math.round((t - r) * p + r);
  g = Math.round((t - g) * p + g);
  b = Math.round((t - b) * p + b);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

/** Ink outline broken into a few strokes, like a quick pen line. */
const BREAKS = ["46 7 62 6 34 7 31 7", "38 6 52 7 44 6 40 7", "55 7 30 6 50 7 38 7"];
const DARK = "#3b3634";
const CREAM = "#fbfaf6";

interface Head {
  cx: number;
  top: number;
  jaw: number;
  hw: number;
  hh: number;
  es: number;
  k: number;
  m: number;
  /** eye line */
  fy: number;
  ed: number;
}

function head(s: CatStyle, cx: number, top: number, k: number): Head {
  const m = Math.max(0, Math.min(100, s.maturity)) / 100;
  const face = { mochi: 1.1, classic: 1, slender: 0.9, fluffy: 1.04 }[s.face] ?? 1;
  const sp = { cat: 1, dog: 1.02, bunny: 0.96, bear: 1.04, hamster: 1.12, panda: 1.06, frog: 1.14 }[s.species] ?? 1;
  const hw = lerp(29, 24, m) * face * sp * k;
  const hh = lerp(31, 29.5, m) * (s.species === "frog" ? 0.86 : 1) * k;
  const jaw = top + hh;
  return { cx, top, jaw, hw, hh, es: lerp(1, 1.22, m) * k, k, m, fy: top + hh * 0.56, ed: hw * lerp(0.42, 0.35, m) };
}

/** Species that draw their ears inside the main outline. */
const BUMP_EARS: Species[] = ["cat", "bear", "hamster"];

function earBump(s: CatStyle, g: Head, dir: -1 | 1): Pt[] {
  const { cx, top, hw, es } = g;
  const X = (dx: number) => cx + dir * dx;
  if (!BUMP_EARS.includes(s.species)) return [];
  if (s.species !== "cat") {
    const big = s.species === "hamster" ? 0.6 : 1;
    return [
      [X(hw - 1), top + 3],
      [X(hw - 6 * es), top - 8 * es * big],
      [X(hw * 0.38), top + 0.5],
    ];
  }
  switch (s.ears) {
    case "round":
      return [[X(hw + 0.5), top + 3], [X(hw - 6 * es), top - 8.5 * es], [X(hw * 0.32), top + 1]];
    case "fold":
      return [[X(hw + 1), top + 4], [X(hw - 2 * es), top - 3.5 * es, 0.3], [X(hw * 0.42), top - 0.5]];
    case "tufted":
      return [[X(hw + 0.5), top + 3.5], [X(hw - 5 * es), top - 12.5 * es, 0.9], [X(hw * 0.36), top + 0.5]];
    default:
      return [[X(hw + 0.5), top + 3.5], [X(hw - 5 * es), top - 10 * es, 0.85], [X(hw * 0.36), top + 0.5]];
  }
}

function cheeks(s: CatStyle, g: Head, dir: -1 | 1): Pt[] {
  const { cx, top, jaw, hw, k } = g;
  const mid = (top + jaw) / 2 + 3 * k;
  const out = s.species === "hamster" ? 3 * k : 1.2 * k;
  if (s.face === "fluffy")
    return [
      [cx + dir * (hw + 3.2 * k), mid - 3 * k, 0.8],
      [cx + dir * (hw + 0.5 * k), mid],
      [cx + dir * (hw + 3.4 * k), mid + 3.5 * k, 0.8],
    ];
  return [[cx + dir * (hw + out), mid]];
}

/** Left side of the head from jaw up to the crown (the crown point excluded). */
function headLeft(s: CatStyle, g: Head): Pt[] {
  const { cx, top, jaw, hw, k } = g;
  return [[cx - hw * 0.95, jaw - 3 * k], ...cheeks(s, g, -1).reverse(), [cx - hw + 0.4 * k, top + 7 * k], ...earBump(s, g, -1)];
}

function headRightTop(s: CatStyle, g: Head): Pt[] {
  const { cx, top, hw, k } = g;
  return [...earBump(s, g, 1).reverse(), [cx + hw - 0.4 * k, top + 7 * k]];
}

function headRightDown(s: CatStyle, g: Head): Pt[] {
  const { cx, jaw, hw, k } = g;
  return [...cheeks(s, g, 1), [cx + hw * 0.95, jaw - 3 * k]];
}

interface Body {
  outline: Pt[];
  /** extra ink strokes: feet, paws */
  marks: string[];
  /** separate paw blobs drawn on top */
  paws: { x: number; y: number; rx: number; ry: number }[];
  tail: string;
  /** rough body box for coat patches */
  box: [number, number, number, number];
}

function bodyFor(s: CatStyle, g: Head): Body {
  const { cx, jaw, hw, k, m } = g;
  if (s.pose === "loaf") {
    const back = g.top + 9 * k;
    return {
      outline: [
        [cx + hw + 9, back],
        [cx + hw + 34, back + 3],
        [110, back + 17],
        [109.5, 85, 0.2],
        [103, 90],
        [cx - hw + 7, 90],
        [cx - hw, 84, 0.2],
      ],
      marks: [`M${cx - 6},90 v-4.5`, `M${cx + 7},90 v-4.5`],
      paws: [],
      tail: `M106,84 C118,86 117,97 103,95.5 C96,95 90,94.5 84,94.5`,
      box: [cx + hw - 4, back, 110, 90],
    };
  }
  if (s.pose === "lie") {
    return {
      outline: [
        [cx + hw + 5, g.top + 15 * k],
        [cx + hw + 26, g.top + 19 * k],
        [104, g.top + 22 * k],
        [112, 79, 0.1],
        [105, 90],
        [cx + hw, 90],
        [cx - hw + 4, 90],
        [cx - hw - 1, 83, 0.2],
      ],
      marks: [`M${cx + hw + 22},90 v-5`],
      paws: [
        { x: cx - 8 * k, y: 90, rx: 6 * k, ry: 4.4 * k },
        { x: cx + 8 * k, y: 90.5, rx: 6 * k, ry: 4.4 * k },
      ],
      tail: `M109,81 C119,77 119,62 111,59`,
      box: [cx + hw - 6, g.top + 15 * k, 112, 90],
    };
  }
  if (s.pose === "stretch") {
    return {
      outline: [
        [cx + hw + 8, g.top + 2 * k],
        [74, 34],
        [90, 23],
        [104, 25],
        [109, 40],
        [107, 86, 0.2],
        [99, 90.5],
        [91, 88],
        [88, 70],
        [72, 74],
        [52, 86],
        [18, 91],
        [10, 86, 0.4],
      ],
      marks: [`M30,91 v-4.5`],
      paws: [],
      tail: `M101,27 C104,11 115,6 117,16`,
      box: [cx + hw - 6, 22, 110, 90],
    };
  }
  // sit
  const bw = lerp(24, 20, m) * (s.species === "hamster" ? 1.12 : s.species === "frog" ? 1.1 : 1);
  const bottom = lerp(89, 91, m);
  const side = jaw + (bottom - jaw) * 0.55;
  const chest = jaw + (bottom - jaw) * 0.34;
  return {
    outline: [
      [cx + bw - 1, jaw + 5],
      [cx + bw + 1.6, side],
      [cx + bw - 0.6, bottom - 3, 0.3],
      [cx + bw - 6, bottom],
      [cx - bw + 6, bottom],
      [cx - bw + 0.6, bottom - 3, 0.3],
      [cx - bw - 1.6, side],
      [cx - bw + 1, jaw + 5],
    ],
    marks: [
      `M${cx - 6.5},${bottom} v-5`,
      `M${cx + 6.5},${bottom} v-5`,
      // little paws held at the chest
      `M${cx - 9},${chest - 2.6} q3.6,2.6 0,5.2`,
      `M${cx + 9},${chest - 2.6} q-3.6,2.6 0,5.2`,
    ],
    paws: [],
    tail: `M${cx + bw - 2},${bottom - 4} C${cx + bw + 14},${bottom - 1} ${cx + bw + 17},${bottom - 15} ${cx + bw + 10},${bottom - 19}`,
    box: [cx - bw, jaw, cx + bw, bottom],
  };
}

function Outlined({ d, fill, sw, breaks, extra }: { d: string; fill: string; sw: number; breaks?: string; extra?: ReactNode }) {
  return (
    <>
      <path d={d} fill={fill} />
      {extra}
      <path d={d} fill="none" stroke={INK} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" pathLength={200} strokeDasharray={breaks} />
    </>
  );
}

/** Thick tail drawn as an ink stroke under a fur stroke. */
function Tail({ d, color, sw }: { d: string; color: string; sw: number }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={INK} strokeWidth={sw * 2 + 4.4} />
      <path d={d} stroke={color} strokeWidth={4.4} />
    </g>
  );
}

function tailFor(s: CatStyle, b: Body, sw: number): ReactNode {
  if (s.species === "frog") return null;
  const color = s.pattern === "calico" ? s.patternColor2 : s.pattern === "point" || s.pattern === "cap" ? s.patternColor : s.fur;
  if (s.species === "cat") return <Tail d={b.tail} color={color} sw={sw} />;
  const m = /M([\d.]+),([\d.]+)/.exec(b.tail)!;
  const x = Number(m[1]) + 3, y = Number(m[2]) - 1;
  if (s.species === "dog") return <Tail d={`M${x - 3},${y} C${x + 4},${y - 2} ${x + 7},${y - 8} ${x + 6},${y - 13}`} color={color} sw={sw} />;
  const r = s.species === "bunny" ? 6 : 4.4;
  const fill = s.species === "bunny" ? CREAM : s.species === "panda" ? DARK : color;
  return <circle cx={x} cy={y} r={r} fill={fill} stroke={INK} strokeWidth={sw} />;
}

function Coat({ s, g, b, full }: { s: CatStyle; g: Head; b: Body | null; full: boolean }) {
  const { cx, top, jaw, hw, hh, k, fy, ed } = g;
  const pc = s.patternColor;
  const items: ReactNode[] = [];
  const stripe = (d: string, key: string, w = 2.4) => <path key={key} d={d} stroke={pc} strokeWidth={w * k} strokeLinecap="round" fill="none" />;
  switch (s.pattern) {
    case "tabby": {
      items.push(stripe(`M${cx},${top + 0.5} v${6.5 * k}`, "t1"));
      items.push(stripe(`M${cx - 4.6 * k},${top + 1.2} v${4.5 * k}`, "t2"));
      items.push(stripe(`M${cx + 4.6 * k},${top + 1.2} v${4.5 * k}`, "t3"));
      for (const dir of [-1, 1]) {
        const x0 = cx + dir * (hw + 2 * k);
        items.push(stripe(`M${x0},${fy - 2 * k} h${-dir * 6 * k}`, `c${dir}a`));
        items.push(stripe(`M${x0},${fy + 3 * k} h${-dir * 5 * k}`, `c${dir}b`));
      }
      if (b && full) {
        const [x0, y0, x1, y1] = b.box;
        for (let i = 0; i < 3; i++) {
          const y = y0 + 6 + i * ((y1 - y0 - 10) / 3);
          items.push(stripe(`M${x1 + 2},${y} h-6`, `b${i}`, 2.6));
          if (s.pose === "sit") items.push(stripe(`M${x0 - 2},${y} h6`, `bl${i}`, 2.6));
        }
      }
      break;
    }
    case "tuxedo":
    case "bicolor": {
      const big = s.pattern === "bicolor";
      items.push(<ellipse key="mz" cx={cx} cy={fy + 9 * k} rx={hw * (big ? 0.62 : 0.4)} ry={7.5 * k} fill={s.muzzle} />);
      if (big) items.push(<rect key="low" x={cx - hw - 10} y={fy + 9 * k} width={hw * 2 + 20} height={60} fill={s.muzzle} />);
      if (b && full) {
        const [x0, , x1, y1] = b.box;
        if (s.pose === "sit") items.push(<ellipse key="bib" cx={cx} cy={jaw + 8} rx={(x1 - x0) * (big ? 0.42 : 0.26)} ry={(y1 - jaw) * 0.62} fill={s.muzzle} />);
        else items.push(<rect key="belly" x={x0 - 30} y={y1 - 9} width={x1 - x0 + 40} height={14} fill={s.muzzle} />);
      }
      break;
    }
    case "calico": {
      items.push(<ellipse key="a" cx={cx - hw * 0.62} cy={top + 1} rx={hw * 0.6} ry={hh * 0.5} fill={s.patternColor2} />);
      items.push(<ellipse key="b" cx={cx + hw * 0.72} cy={top + 3 * k} rx={hw * 0.52} ry={hh * 0.42} fill={pc} />);
      if (b && full) {
        const [, y0, x1, y1] = b.box;
        items.push(<ellipse key="c" cx={x1 - 3} cy={y1 - 7} rx={10} ry={8} fill={pc} />);
        if (s.pose !== "sit") items.push(<ellipse key="d" cx={x1 - 22} cy={y0 + 6} rx={9} ry={7} fill={s.patternColor2} />);
      }
      break;
    }
    case "point": {
      items.push(<ellipse key="mask" cx={cx} cy={fy + 2 * k} rx={hw * 0.52} ry={hh * 0.3} fill={pc} />);
      for (const dir of [-1, 1]) items.push(<circle key={`e${dir}`} cx={cx + dir * (hw - 4 * k)} cy={top - 5 * k} r={8 * k} fill={pc} />);
      break;
    }
    case "cap": {
      items.push(<ellipse key="cap" cx={cx} cy={top - 3 * k} rx={hw * 1.2} ry={(fy - top) * 0.82 + 3 * k} fill={pc} />);
      if (b && full && s.pose !== "sit") {
        const [, y0, x1] = b.box;
        items.push(<ellipse key="back" cx={x1 - 14} cy={y0 + 2} rx={16} ry={8} fill={pc} />);
      }
      break;
    }
    case "patch": {
      items.push(<circle key="p" cx={cx + ed + 1 * k} cy={fy - 1 * k} r={6.6 * k} fill={pc} />);
      if (b && full) {
        const [x0, y0, x1, y1] = b.box;
        items.push(
          <ellipse key="q" cx={s.pose === "sit" ? x0 + 3 : (x0 + x1) / 2 + 8} cy={s.pose === "sit" ? y1 - 8 : y0 + 9} rx={7} ry={6} fill={pc} />,
        );
      }
      break;
    }
  }
  if (s.species === "panda") {
    for (const dir of [-1, 1]) {
      items.push(
        <ellipse key={`pp${dir}`} cx={cx + dir * ed} cy={fy + 0.5 * k} rx={4.6 * k} ry={5.6 * k} fill={DARK} transform={`rotate(${dir * -22} ${cx + dir * ed} ${fy})`} />,
      );
    }
    if (b && full && s.pose === "sit") {
      const [x0, , x1, y1] = b.box;
      items.push(<rect key="arms" x={x0 - 4} y={jaw + 2} width={x1 - x0 + 8} height={(y1 - jaw) * 0.4} fill={DARK} />);
    }
  }
  if (s.species === "bear" || s.species === "dog" || s.species === "hamster") {
    // a lighter snout patch
    items.push(<ellipse key="snout" cx={cx} cy={fy + 5 * k} rx={6.6 * k} ry={4.8 * k} fill={shade(s.fur, 0.45)} />);
  }
  return <>{items}</>;
}

function Eyes({ s, g, lineInk, blink }: { s: CatStyle; g: Head; lineInk: string; blink?: boolean }) {
  const { cx, fy, ed, k, m } = g;
  const r = lerp(2.8, 2.25, m) * k;
  const panda = s.species === "panda";
  const ink = panda ? "#f4efe6" : lineInk;
  const one = (x: number, color: string, kind: CatStyle["eyes"], key: string): ReactNode => {
    const dot = panda ? "#f4efe6" : color === INK ? lineInk : color;
    const st = { stroke: ink, strokeWidth: 2 * k, fill: "none", strokeLinecap: "round" as const };
    switch (kind) {
      case "bean":
        return <ellipse key={key} cx={x} cy={fy} rx={r * 0.72} ry={r * 1.25} fill={dot} />;
      case "line":
        return <path key={key} d={`M${x - 2.6 * k},${fy} h${5.2 * k}`} {...st} strokeWidth={2.2 * k} />;
      case "happy":
        return <path key={key} d={`M${x - 2.8 * k},${fy + 1.2 * k} q${2.8 * k},${-3.6 * k} ${5.6 * k},0`} {...st} />;
      case "sleepy":
        return <path key={key} d={`M${x - 2.8 * k},${fy - 0.6 * k} q${2.8 * k},${2.8 * k} ${5.6 * k},0`} {...st} />;
      default:
        return <circle key={key} cx={x} cy={fy} r={r} fill={dot} />;
    }
  };
  const left = s.eyes === "wink" ? "dot" : s.eyes;
  const right = s.eyes === "wink" ? "happy" : s.eyes;
  const frog = s.species === "frog";
  const ex = frog ? g.hw * 0.52 : ed;
  return (
    <g transform={frog ? `translate(0 ${g.top - 3.5 * k - fy})` : undefined}>
      <g className={blink ? "cat-blink" : undefined}>
        {one(cx - ex, s.eyeColor, left, "l")}
        {one(cx + ex, s.eyeColor2, right, "r")}
      </g>
    </g>
  );
}

function Mouth({ s, g, lineInk }: { s: CatStyle; g: Head; lineInk: string }) {
  const { cx, fy, k } = g;
  const y = fy + 4.6 * k;
  const st = { stroke: lineInk, strokeWidth: 1.7 * k, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const nose = s.species === "bear" || s.species === "dog" ? <ellipse cx={cx} cy={y - 1.8 * k} rx={2 * k} ry={1.4 * k} fill={INK} /> : null;
  if (s.species === "frog") return <path d={`M${cx - 6 * k},${y - 1 * k} q${6 * k},${4 * k} ${12 * k},0`} {...st} />;
  const omega = `M${cx - 3 * k},${y - 0.8 * k} q${1.5 * k},${2 * k} ${3 * k},0 q${1.5 * k},${2 * k} ${3 * k},0`;
  let mouth: ReactNode;
  switch (s.mouth) {
    case "smile":
      mouth = <path d={`M${cx - 2.6 * k},${y - 0.6 * k} q${2.6 * k},${2.6 * k} ${5.2 * k},0`} {...st} />;
      break;
    case "tiny":
      mouth = <path d={`M${cx - 1 * k},${y} h${2 * k}`} {...st} />;
      break;
    case "open":
      mouth = <ellipse cx={cx} cy={y + 0.6 * k} rx={1.9 * k} ry={2.2 * k} fill={lineInk} />;
      break;
    case "fang":
      mouth = (
        <>
          <path d={omega} {...st} />
          <path d={`M${cx + 0.8 * k},${y + 0.5 * k} l${0.9 * k},${2.2 * k} l${0.9 * k},${-1.9 * k}`} fill={CREAM} stroke={lineInk} strokeWidth={1.1 * k} strokeLinejoin="round" />
        </>
      );
      break;
    default:
      mouth = <path d={omega} {...st} />;
  }
  return (
    <>
      {nose}
      {nose ? <g transform={`translate(0 ${1.2 * k})`}>{mouth}</g> : mouth}
    </>
  );
}

function Ears({ s, g, sw, front }: { s: CatStyle; g: Head; sw: number; front: boolean }) {
  const { cx, top, hw, hh, k, es } = g;
  const earFill = s.pattern === "point" || s.pattern === "cap" ? s.patternColor : s.pattern === "calico" ? s.patternColor2 : s.fur;
  if (s.species === "bunny" && !front) {
    return (
      <>
        {[-1, 1].map((dir) => {
          const x = cx + dir * hw * 0.42;
          const d = smooth(
            [[x - 6 * k, top + 4], [x - 5.5 * k + dir * 2, top - 20 * es], [x + dir * 3, top - 25 * es], [x + 6 * k + dir * 3, top - 18 * es], [x + 5.5 * k, top + 4]],
            true,
          );
          return (
            <g key={dir}>
              <Outlined d={d} fill={dir < 0 ? earFill : s.fur} sw={sw} breaks={BREAKS[1]} />
              <path d={`M${x + dir * 1.5},${top - 2} q${dir * 0.5},${-9 * es} ${dir * 2},${-16 * es}`} stroke={shade(s.fur, -0.14)} strokeWidth={3 * k} strokeLinecap="round" fill="none" />
            </g>
          );
        })}
      </>
    );
  }
  if (s.species === "frog" && !front) {
    return (
      <>
        {[-1, 1].map((dir) => (
          <circle key={dir} cx={cx + dir * hw * 0.52} cy={top - 3.5 * k} r={8.6 * k} fill={s.fur} stroke={INK} strokeWidth={sw} pathLength={200} strokeDasharray="70 8 70 8 44 0" />
        ))}
      </>
    );
  }
  if (s.species === "panda" && !front) {
    return (
      <>
        {[-1, 1].map((dir) => (
          <circle key={dir} cx={cx + dir * hw * 0.74} cy={top + 1.5 * k} r={7.6 * k} fill={DARK} stroke={INK} strokeWidth={sw} pathLength={200} strokeDasharray="80 9 60 8 43 0" />
        ))}
      </>
    );
  }
  if (s.species === "dog" && front) {
    const fill = s.pattern === "solid" ? shade(s.fur, -0.18) : s.pattern === "calico" ? s.patternColor2 : s.patternColor;
    return (
      <>
        {[-1, 1].map((dir) => {
          const x = cx + dir * hw;
          const d = smooth(
            [[x - dir * 9 * k, top + 1], [x + dir * 4 * k, top + 2 * k], [x + dir * 6 * k, top + hh * 0.5], [x + dir * 1 * k, top + hh * 0.62], [x - dir * 3 * k, top + hh * 0.3]],
            true,
          );
          return <Outlined key={dir} d={d} fill={fill} sw={sw} breaks={BREAKS[2]} />;
        })}
      </>
    );
  }
  if (s.species === "cat" && s.ears === "tufted" && front) {
    return (
      <>
        {[-1, 1].map((dir) => (
          <path key={dir} d={`M${cx + dir * (hw - 5 * es)},${top - 12.5 * es} l${dir * 1.5},${-4 * k}`} stroke={INK} strokeWidth={sw * 0.7} strokeLinecap="round" />
        ))}
      </>
    );
  }
  return null;
}

function Blush({ s, g }: { s: CatStyle; g: Head }) {
  if (!s.blush && s.species !== "hamster") return null;
  const { cx, fy, ed, k } = g;
  return (
    <g stroke="#e59b86" strokeWidth={1.5 * k} strokeLinecap="round" opacity={0.9}>
      {[-1, 1].map((dir) => {
        const x = cx + dir * (ed + 4.2 * k);
        return <path key={dir} d={`M${x - 1.6 * k},${fy + 4.4 * k} l${1.4 * k},${-2.4 * k} M${x + 0.8 * k},${fy + 4.4 * k} l${1.4 * k},${-2.4 * k}`} />;
      })}
    </g>
  );
}

function Accessory({ s, g, sw }: { s: CatStyle; g: Head; sw: number }) {
  const { cx, top, jaw, hw, k, fy, ed } = g;
  const c = s.accColor;
  const o = { stroke: INK, strokeWidth: sw * 0.8, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  switch (s.accessory) {
    case "bell": {
      const d = `M${cx - hw * 0.72},${jaw - 1.5 * k} Q${cx},${jaw + 5 * k} ${cx + hw * 0.72},${jaw - 1.5 * k}`;
      return (
        <>
          <path d={d} fill="none" stroke={INK} strokeWidth={4 * k + sw} strokeLinecap="round" />
          <path d={d} fill="none" stroke={c} strokeWidth={3.4 * k} strokeLinecap="round" />
          <circle cx={cx} cy={jaw + 4.6 * k} r={3.4 * k} fill="#f0c541" {...o} />
        </>
      );
    }
    case "scarf":
      return (
        <>
          <path d={`M${cx + hw * 0.3},${jaw + 1 * k} l${1 * k},${11 * k} l${7 * k},${-1 * k} l${-1.5 * k},${-10 * k}Z`} fill={c} {...o} />
          <path
            d={`M${cx - hw * 0.8},${jaw - 3 * k} Q${cx},${jaw + 6 * k} ${cx + hw * 0.8},${jaw - 3 * k} l${0.5 * k},${6 * k} Q${cx},${jaw + 12 * k} ${cx - hw * 0.8},${jaw + 3 * k}Z`}
            fill={c}
            {...o}
          />
          <path d={`M${cx - hw * 0.3},${jaw + 3 * k} v${4.5 * k} M${cx + hw * 0.05},${jaw + 3.6 * k} v${4.5 * k}`} stroke={shade(c, 0.45)} strokeWidth={2 * k} strokeLinecap="round" />
        </>
      );
    case "bowtie":
      return <path d={`M${cx},${jaw + 2 * k} l${-7 * k},${-4 * k} v${8 * k}Z M${cx},${jaw + 2 * k} l${7 * k},${-4 * k} v${8 * k}Z`} fill={c} {...o} />;
    case "bow": {
      const x = cx + hw * 0.55, y = top + 1 * k;
      return (
        <g transform={`rotate(14 ${x} ${y})`}>
          <path d={`M${x},${y} l${-7 * k},${-4.5 * k} v${9 * k}Z M${x},${y} l${7 * k},${-4.5 * k} v${9 * k}Z`} fill={c} {...o} />
          <circle cx={x} cy={y} r={1.8 * k} fill={c} {...o} />
        </g>
      );
    }
    case "leaf":
      return (
        <>
          <path d={`M${cx},${top + 1} q${-1},${-4 * k} ${1.5 * k},${-6.5 * k}`} fill="none" stroke={INK} strokeWidth={sw * 0.8} strokeLinecap="round" />
          <path d={`M${cx + 1.5 * k},${top - 5.5 * k} q${5 * k},${-6 * k} ${11 * k},${-3 * k} q${-4 * k},${6 * k} ${-11 * k},${3 * k}Z`} fill={c} {...o} />
        </>
      );
    case "flower": {
      const x = cx - hw * 0.5, y = top + 0.5 * k;
      return (
        <g>
          {[0, 72, 144, 216, 288].map((a) => (
            <circle
              key={a}
              cx={x + Math.cos((a * Math.PI) / 180) * 3.6 * k}
              cy={y + Math.sin((a * Math.PI) / 180) * 3.6 * k}
              r={2.7 * k}
              fill={c}
              {...o}
              strokeWidth={sw * 0.55}
            />
          ))}
          <circle cx={x} cy={y} r={2 * k} fill="#f0c541" {...o} strokeWidth={sw * 0.55} />
        </g>
      );
    }
    case "glasses":
      return (
        <g fill="none" stroke={INK} strokeWidth={1.6 * k}>
          <circle cx={cx - ed} cy={fy} r={5.4 * k} />
          <circle cx={cx + ed} cy={fy} r={5.4 * k} />
          <path d={`M${cx - ed + 5.4 * k},${fy - 0.5 * k} q${ed - 5.4 * k},${-2.5 * k} ${2 * (ed - 5.4 * k)},0`} />
        </g>
      );
    case "beret":
      return (
        <g transform={`rotate(-10 ${cx} ${top})`}>
          <path
            d={`M${cx - hw * 0.85},${top + 2 * k} Q${cx - hw * 0.6},${top - 11 * k} ${cx + hw * 0.2},${top - 9 * k} Q${cx + hw * 0.95},${top - 6 * k} ${cx + hw * 0.7},${top + 2 * k} Q${cx},${top + 5 * k} ${cx - hw * 0.85},${top + 2 * k}Z`}
            fill={c}
            {...o}
          />
          <path d={`M${cx - 1 * k},${top - 9.5 * k} l${1 * k},${-3 * k}`} stroke={INK} strokeWidth={sw * 0.8} strokeLinecap="round" />
        </g>
      );
    case "headphones":
      return (
        <>
          <path
            d={`M${cx - hw - 1 * k},${fy - 2 * k} Q${cx - hw},${top - 13 * k} ${cx},${top - 13 * k} Q${cx + hw},${top - 13 * k} ${cx + hw + 1 * k},${fy - 2 * k}`}
            fill="none"
            stroke={INK}
            strokeWidth={3.4 * k}
            strokeLinecap="round"
          />
          {[-1, 1].map((dir) => (
            <rect key={dir} x={cx + dir * (hw + 1 * k) - 4 * k} y={fy - 8 * k} width={8 * k} height={11 * k} rx={3.5 * k} fill={c} {...o} />
          ))}
        </>
      );
    case "crown":
      return (
        <path
          d={`M${cx - 8 * k},${top + 1 * k} l${-1 * k},${-9 * k} l${4.5 * k},${4 * k} l${4.5 * k},${-7 * k} l${4.5 * k},${7 * k} l${4.5 * k},${-4 * k} l${-1 * k},${9 * k}Z`}
          fill="#f0c541"
          {...o}
        />
      );
    case "witch":
      return (
        <g transform={`rotate(8 ${cx} ${top})`}>
          <path d={`M${cx - hw * 0.95},${top + 1 * k} Q${cx},${top - 4 * k} ${cx + hw * 0.95},${top + 1 * k} Q${cx},${top + 5 * k} ${cx - hw * 0.95},${top + 1 * k}Z`} fill={c} {...o} />
          <path d={`M${cx - hw * 0.45},${top - 0.5 * k} Q${cx - 2 * k},${top - 16 * k} ${cx + 5 * k},${top - 24 * k} Q${cx + 4 * k},${top - 12 * k} ${cx + hw * 0.45},${top - 0.5 * k}Z`} fill={c} {...o} />
          <path d={`M${cx - hw * 0.42},${top - 3 * k} Q${cx},${top - 6 * k} ${cx + hw * 0.42},${top - 3 * k}`} fill="none" stroke="#f0c541" strokeWidth={2.4 * k} strokeLinecap="round" />
        </g>
      );
    default:
      return null;
  }
}

interface CatArtProps {
  cat: CatStyle;
  variant?: "bust" | "full";
  size?: number | string;
  className?: string;
  /** subtle idle blinking */
  blink?: boolean;
  title?: string;
}

export function CatArt({ cat: s, variant = "bust", size = "100%", className, blink, title }: CatArtProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const full = variant === "full";
  const sw = full ? 3.2 : 3.9;
  const g = full
    ? s.pose === "loaf"
      ? head(s, 42, 37, 0.94)
      : s.pose === "lie"
        ? head(s, 36, 32, 0.94)
        : s.pose === "stretch"
          ? head(s, 32, 46, 0.86)
          : head(s, 58, 21, 1)
    : head(s, 50, 30, 1.3);
  const b = full ? bodyFor(s, g) : null;
  const crown: Pt = [g.cx, g.top + 0.3 * g.k];
  const outline: Pt[] = b
    ? s.pose === "sit"
      ? [...headLeft(s, g), crown, ...headRightTop(s, g), ...headRightDown(s, g), ...b.outline]
      : [...headLeft(s, g), crown, ...headRightTop(s, g), ...b.outline]
    : [...headLeft(s, g), crown, ...headRightTop(s, g), ...headRightDown(s, g), [g.cx + g.hw * 0.55, g.jaw + 2.6], [g.cx - g.hw * 0.55, g.jaw + 2.6]];
  const d = smooth(outline, true);
  const lineInk = luminance(s.fur) < 0.32 ? "#efe7da" : INK;
  const clip = `cl-${uid}`;
  const breaks = BREAKS[(s.name.length + s.pose.length) % BREAKS.length];

  return (
    <svg
      viewBox={full ? "0 0 120 100" : "0 0 100 100"}
      width={size}
      height={full ? undefined : size}
      className={className}
      role="img"
      aria-label={title ?? s.name}
      style={{ overflow: "visible", display: "block" }}
    >
      <defs>
        <clipPath id={clip}>
          <path d={d} />
        </clipPath>
      </defs>
      {b && tailFor(s, b, sw)}
      <Ears s={s} g={g} sw={sw} front={false} />
      <Outlined
        d={d}
        fill={s.fur}
        sw={sw}
        breaks={breaks}
        extra={
          <g clipPath={`url(#${clip})`}>
            <Coat s={s} g={g} b={b} full={full} />
          </g>
        }
      />
      {b && (
        <g fill="none" stroke={lineInk} strokeWidth={sw * 0.78} strokeLinecap="round">
          {b.marks.map((m, i) => (
            <path key={i} d={m} />
          ))}
        </g>
      )}
      {b?.paws.map((p, i) => (
        <ellipse
          key={i}
          cx={p.x}
          cy={p.y - p.ry * 0.4}
          rx={p.rx}
          ry={p.ry}
          fill={s.pattern === "tuxedo" || s.pattern === "bicolor" ? s.muzzle : s.fur}
          stroke={INK}
          strokeWidth={sw}
        />
      ))}
      <Ears s={s} g={g} sw={sw} front />
      <Blush s={s} g={g} />
      <Eyes s={s} g={g} lineInk={lineInk} blink={blink} />
      <Mouth s={s} g={g} lineInk={lineInk} />
      <Accessory s={s} g={g} sw={sw} />
    </svg>
  );
}
