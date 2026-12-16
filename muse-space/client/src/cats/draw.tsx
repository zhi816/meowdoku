/**
 * Hand-drawn doodle animals. Every piece in Purrquilt is one soft, slightly
 * lopsided blob with a thick ink outline broken into strokes, flat fills,
 * dot eyes and a tiny mouth. Head and body share one outline, so a sitting
 * cat reads as a single shape, the way a quick pen doodle would.
 *
 * `variant="bust"` (viewBox 100×100) is the head alone, used on the board.
 * `variant="full"` (viewBox 120×100) shows the whole animal in its pose.
 */
import type { ReactNode } from "react";
import type { CatStyle, Expr, Species } from "./types";

export const INK = "#2b2622";
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const r2 = (x: number) => Math.round(x * 100) / 100;

/** [x, y, sharpness 0 (smooth) .. 1 (corner)] */
export type Pt = [number, number, number?];

/** Smooth path through points (Catmull-Rom), with optional sharp corners. */
export function smooth(pts: Pt[], closed: boolean): string {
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
export const BREAKS = ["46 7 62 6 34 7 31 7", "38 6 52 7 44 6 40 7", "55 7 30 6 50 7 38 7"];
export const DARK = "#3b3634";
export const CREAM = "#fbfaf6";

export interface Head {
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

export function head(s: CatStyle, cx: number, top: number, k: number): Head {
  const m = Math.max(0, Math.min(100, s.maturity)) / 100;
  const face = { mochi: 1.1, classic: 1, slender: 0.9, fluffy: 1.04 }[s.face] ?? 1;
  const sp = { cat: 1, dog: 1.0, bunny: 0.9, bear: 0.96, hamster: 1.02, panda: 1.12, frog: 1.26 }[s.species] ?? 1;
  const hw = lerp(29, 24, m) * face * sp * k;
  const hh = lerp(31, 29.5, m) * ({ frog: 0.74, panda: 0.9, bunny: 1.08, bear: 1.14, hamster: 1.0, dog: 1.02, cat: 1 }[s.species] ?? 1) * k;
  const jaw = top + hh;
  return { cx, top, jaw, hw, hh, es: lerp(1, 1.22, m) * k, k, m, fy: top + hh * 0.56, ed: hw * lerp(0.42, 0.35, m) };
}

/** Species that draw their ears inside the main outline. */
const BUMP_EARS: Species[] = ["cat"];

function earBump(s: CatStyle, g: Head, dir: -1 | 1): Pt[] {
  const { cx, top, hw, es } = g;
  const X = (dx: number) => cx + dir * dx;
  if (!BUMP_EARS.includes(s.species)) return [];
  if (s.species === "hamster") {
    return [
      [X(hw * 0.66), top + 2.5],
      [X(hw * 0.66), top - 2 * es],
      [X(hw * 0.54), top - 4.6 * es],
      [X(hw * 0.42), top - 2.4 * es],
      [X(hw * 0.38), top + 0.5],
    ];
  }
  if (s.species === "bear") {
    // small half-circle ears sitting high on the crown
    return [
      [X(hw * 0.84), top + 2.5],
      [X(hw * 0.88), top - 4 * es],
      [X(hw * 0.7), top - 8.6 * es],
      [X(hw * 0.5), top - 6.4 * es],
      [X(hw * 0.4), top + 0.5],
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
  const out = s.species === "hamster" ? 2.6 * k : s.species === "bear" ? 2.4 * k : s.species === "frog" ? 2 * k : 1.2 * k;
  if (s.face === "fluffy")
    return [
      [cx + dir * (hw + 3.2 * k), mid - 3 * k, 0.8],
      [cx + dir * (hw + 0.5 * k), mid],
      [cx + dir * (hw + 3.4 * k), mid + 3.5 * k, 0.8],
    ];
  return [[cx + dir * (hw + out), mid]];
}

/** How wide the top of the head is compared with the cheeks. */
const UPPER: Partial<Record<Species, number>> = { hamster: 0.8, bear: 0.86, bunny: 0.9, dog: 0.94 };

/** Left side of the head from jaw up to the crown (the crown point excluded). */
function headLeft(s: CatStyle, g: Head): Pt[] {
  const { cx, top, jaw, hw, k } = g;
  const u = UPPER[s.species] ?? 1;
  return [[cx - hw * 0.95, jaw - 3 * k], ...cheeks(s, g, -1).reverse(), [cx - hw * u + 0.4 * k, top + 7 * k * (u < 0.9 ? 0.7 : 1)], ...earBump(s, g, -1)];
}

function headRightTop(s: CatStyle, g: Head): Pt[] {
  const { cx, top, hw, k } = g;
  const u = UPPER[s.species] ?? 1;
  return [...earBump(s, g, 1).reverse(), [cx + hw * u - 0.4 * k, top + 7 * k * (u < 0.9 ? 0.7 : 1)]];
}

function headRightDown(s: CatStyle, g: Head): Pt[] {
  const { cx, jaw, hw, k } = g;
  return [...cheeks(s, g, 1), [cx + hw * 0.95, jaw - 3 * k]];
}

export function Outlined({ d, fill, sw, breaks, extra }: { d: string; fill: string; sw: number; breaks?: string; extra?: ReactNode }) {
  return (
    <>
      <path d={d} fill={fill} />
      {extra}
      <path d={d} fill="none" stroke={INK} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" pathLength={200} strokeDasharray={breaks} />
    </>
  );
}

/** Thick tail drawn as an ink stroke under a fur stroke. */
export function Tail({ d, color, sw }: { d: string; color: string; sw: number }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={INK} strokeWidth={sw * 2 + 4.4} />
      <path d={d} stroke={color} strokeWidth={4.4} />
    </g>
  );
}

/** Coat markings on the head, clipped to the head outline. */
function HeadCoat({ s, g }: { s: CatStyle; g: Head }) {
  const { cx, top, hw, hh, k, fy, ed } = g;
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
      break;
    }
    case "tuxedo":
    case "bicolor": {
      const big = s.pattern === "bicolor";
      items.push(<ellipse key="mz" cx={cx} cy={fy + 9 * k} rx={hw * (big ? 0.62 : 0.4)} ry={7.5 * k} fill={s.muzzle} />);
      if (big) items.push(<rect key="low" x={cx - hw - 10} y={fy + 9 * k} width={hw * 2 + 20} height={60} fill={s.muzzle} />);
      break;
    }
    case "calico":
      items.push(<ellipse key="a" cx={cx - hw * 0.62} cy={top + 1} rx={hw * 0.6} ry={hh * 0.5} fill={s.patternColor2} />);
      items.push(<ellipse key="b" cx={cx + hw * 0.72} cy={top + 3 * k} rx={hw * 0.52} ry={hh * 0.42} fill={pc} />);
      break;
    case "point":
      items.push(<ellipse key="mask" cx={cx} cy={fy + 2 * k} rx={hw * 0.52} ry={hh * 0.3} fill={pc} />);
      for (const dir of [-1, 1]) items.push(<circle key={`e${dir}`} cx={cx + dir * (hw - 4 * k)} cy={top - 5 * k} r={8 * k} fill={pc} />);
      break;
    case "cap":
      items.push(<ellipse key="cap" cx={cx} cy={top - 3 * k} rx={hw * 1.2} ry={(fy - top) * 0.82 + 3 * k} fill={pc} />);
      break;
    case "patch":
      items.push(<circle key="p" cx={cx + ed + 1 * k} cy={fy - 1 * k} r={6.6 * k} fill={pc} />);
      break;
  }
  if (s.species === "panda") {
    for (const dir of [-1, 1]) {
      items.push(
        <ellipse key={`pp${dir}`} cx={cx + dir * ed} cy={fy + 0.5 * k} rx={4.8 * k} ry={6 * k} fill={DARK} transform={`rotate(${dir * -24} ${cx + dir * ed} ${fy})`} />,
      );
    }
  }
  if (s.species === "bear" || s.species === "dog") {
    // a lighter snout
    const dog = s.species === "dog";
    items.push(<ellipse key="snout" cx={cx} cy={fy + (dog ? 8 : 5.4) * k} rx={(dog ? 8.4 : 7.4) * k} ry={(dog ? 7.4 : 5.4) * k} fill={shade(s.fur, 0.45)} />);
  }
  if (s.species === "hamster") {
    for (const dir of [-1, 1]) items.push(<ellipse key={`ch${dir}`} cx={cx + dir * (hw - 1 * k)} cy={fy + 5 * k} rx={7 * k} ry={6.4 * k} fill={shade(s.fur, 0.5)} />);
  }
  return <>{items}</>;
}

export const EXPR_NAMES: Record<Expr, string> = {
  normal: "原本的臉",
  happy: "開心",
  blank: "放空",
  side: "斜眼",
  smug: "得意",
  shock: "嚇到",
  sleep: "睡著",
  cry: "哭哭",
  angry: "生氣",
  blep: "吐舌",
  dizzy: "暈了",
  dead: "陣亡",
  sus: "懷疑",
  squint: "笑瞇瞇",
  big: "閃亮大眼",
  yawn: "打哈欠",
  tired: "累",
  shy: "害羞",
};

function Eyes({ s, g, lineInk, blink, expr }: { s: CatStyle; g: Head; lineInk: string; blink?: boolean; expr: Expr }) {
  const { cx, fy, ed, k, m } = g;
  const r = lerp(2.8, 2.25, m) * k;
  const panda = s.species === "panda";
  const ink = panda ? "#f4efe6" : lineInk;
  const st = { stroke: ink, strokeWidth: 2 * k, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const one = (x: number, color: string, kind: CatStyle["eyes"], key: string): ReactNode => {
    const dot = panda ? "#f4efe6" : color === INK ? lineInk : color;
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
  /** one eye for an expression; dir is -1 for the viewer's left eye */
  const ex = (x: number, dir: -1 | 1, key: string): ReactNode => {
    switch (expr) {
      case "happy":
      case "shy":
        return one(x, INK, "happy", key);
      case "sleep":
      case "cry":
        return one(x, INK, "sleepy", key);
      case "yawn":
        return <path key={key} d={`M${x - 2.8 * k},${fy + 0.4 * k} q${2.8 * k},${-1.4 * k} ${5.6 * k},0`} {...st} />;
      case "blank":
        return <circle key={key} cx={x} cy={fy} r={r * 0.62} fill={ink} />;
      case "side":
        return (
          <g key={key}>
            <path d={`M${x - 3.2 * k},${fy - 1.4 * k} h${6.4 * k}`} {...st} />
            <circle cx={x + 1.6 * k} cy={fy + 0.4 * k} r={r * 0.8} fill={ink} />
          </g>
        );
      case "sus":
        return (
          <g key={key}>
            <path d={`M${x - 3.2 * k},${fy - 0.6 * k} h${6.4 * k}`} {...st} />
            <path d={`M${x - 1.6 * k},${fy + 0.2 * k} a${1.8 * k},${1.8 * k} 0 0 0 ${3.6 * k},0Z`} fill={ink} />
          </g>
        );
      case "smug":
        return (
          <g key={key}>
            <path d={`M${x - 3 * k},${fy - 0.8 * k} q${3 * k},${-1.2 * k} ${6 * k},${0.4 * k}`} {...st} />
            <path d={`M${x - 2 * k},${fy - 0.2 * k} a${2 * k},${1.8 * k} 0 0 0 ${4 * k},0Z`} fill={ink} />
          </g>
        );
      case "tired":
        return (
          <g key={key}>
            <path d={`M${x - 3 * k},${fy - 0.4 * k} h${6 * k}`} {...st} />
            <path d={`M${x - 1.8 * k},${fy} a${1.8 * k},${1.6 * k} 0 0 0 ${3.6 * k},0Z`} fill={ink} />
            <path d={`M${x - 2.4 * k},${fy + 3.2 * k} q${2.4 * k},${1.2 * k} ${4.8 * k},0`} {...st} strokeWidth={1.1 * k} opacity={0.7} />
          </g>
        );
      case "shock":
        return (
          <g key={key}>
            <circle cx={x} cy={fy} r={3.7 * k} fill={panda ? DARK : CREAM} stroke={ink} strokeWidth={1.5 * k} />
            <circle cx={x} cy={fy} r={1.1 * k} fill={ink} />
          </g>
        );
      case "big":
        return (
          <g key={key}>
            <circle cx={x} cy={fy} r={3.7 * k} fill={panda ? "#f4efe6" : lineInk} />
            <circle cx={x - 1.2 * k} cy={fy - 1.3 * k} r={1.3 * k} fill={panda ? DARK : CREAM} />
            <circle cx={x + 1.4 * k} cy={fy + 1.2 * k} r={0.6 * k} fill={panda ? DARK : CREAM} />
          </g>
        );
      case "squint":
        return <path key={key} d={`M${x - dir * 2.6 * k},${fy - 2.4 * k} l${dir * 4.4 * k},${2.4 * k} l${-dir * 4.4 * k},${2.4 * k}`} {...st} />;
      case "dead":
        return <path key={key} d={`M${x - 2.4 * k},${fy - 2.4 * k} l${4.8 * k},${4.8 * k} M${x + 2.4 * k},${fy - 2.4 * k} l${-4.8 * k},${4.8 * k}`} {...st} />;
      case "dizzy":
        return (
          <path
            key={key}
            d={`M${x},${fy} m${0.8 * k},0 a${0.8 * k},${0.8 * k} 0 1 0 ${-1.6 * k},0 a${1.8 * k},${1.8 * k} 0 1 0 ${3.4 * k},0 a${2.8 * k},${2.8 * k} 0 1 0 ${-5.4 * k},0`}
            {...st}
            strokeWidth={1.4 * k}
          />
        );
      case "angry":
        return (
          <g key={key}>
            <circle cx={x} cy={fy + 0.6 * k} r={r * 0.9} fill={ink} />
            <path d={`M${x - dir * 3.4 * k},${fy - 4.6 * k} l${dir * 6 * k},${2.4 * k}`} {...st} strokeWidth={2.2 * k} />
          </g>
        );
      default:
        return one(x, dir < 0 ? s.eyeColor : s.eyeColor2, s.eyes === "wink" ? (dir < 0 ? "dot" : "happy") : s.eyes, key);
    }
  };
  const frog = s.species === "frog";
  const x0 = frog ? g.hw * 0.52 : ed;
  const tears =
    expr === "cry" ? (
      <g fill="#8fb3c9" stroke={INK} strokeWidth={0.9 * k}>
        {[-1, 1].map((dir) => {
          const x = cx + dir * x0 + dir * 0.6 * k;
          return <path key={dir} d={`M${x - 1.4 * k},${fy + 1.4 * k} h${2.8 * k} v${7 * k} q${-1.4 * k},${2.6 * k} ${-2.8 * k},0Z`} />;
        })}
      </g>
    ) : null;
  return (
    <g transform={frog ? `translate(0 ${g.top - 3.5 * k - fy})` : undefined}>
      <g className={blink && (expr === "normal" || expr === "blank" || expr === "big") ? "cat-blink" : undefined}>
        {ex(cx - x0, -1, "l")}
        {ex(cx + x0, 1, "r")}
      </g>
      {tears}
    </g>
  );
}

const TONGUE = "#e58f85";

function Mouth({ s, g, lineInk, expr }: { s: CatStyle; g: Head; lineInk: string; expr: Expr }) {
  const { cx, fy, k } = g;
  const y = fy + 4.6 * k;
  const st = { stroke: lineInk, strokeWidth: 1.7 * k, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const nose = s.species === "bear" || s.species === "dog" ? <ellipse cx={cx} cy={y - 1.8 * k} rx={2.3 * k} ry={1.6 * k} fill={INK} /> : null;
  const omega = `M${cx - 3 * k},${y - 0.8 * k} q${1.5 * k},${2 * k} ${3 * k},0 q${1.5 * k},${2 * k} ${3 * k},0`;
  const frog = s.species === "frog";
  const w = frog ? 2.1 : 1;
  let mouth: ReactNode;
  switch (expr) {
    case "happy":
    case "squint":
      mouth = (
        <>
          <path d={`M${cx - 3.4 * w * k},${y - 1 * k} q${3.4 * w * k},${(frog ? 6 : 6.4) * k} ${6.8 * w * k},0Z`} fill={lineInk} stroke={lineInk} strokeWidth={1.2 * k} strokeLinejoin="round" />
          <ellipse cx={cx} cy={y + 1.6 * k} rx={1.8 * w * k} ry={1 * k} fill={TONGUE} />
        </>
      );
      break;
    case "shock":
    case "yawn": {
      const big = expr === "yawn" ? 1.3 : 1;
      mouth = <ellipse cx={cx} cy={y + 1.4 * k} rx={2.4 * big * (frog ? 1.6 : 1) * k} ry={3.2 * big * k} fill={lineInk} />;
      break;
    }
    case "blank":
    case "sus":
    case "side":
    case "dead":
      mouth = <path d={`M${cx - 2.2 * w * k},${y} h${4.4 * w * k}`} {...st} />;
      break;
    case "smug":
      mouth = <path d={`M${cx - 3.2 * w * k},${y - 0.2 * k} q${3 * w * k},${2.4 * k} ${6.4 * w * k},${-1.6 * k}`} {...st} />;
      break;
    case "cry":
    case "angry":
    case "tired":
      mouth = <path d={`M${cx - 3 * w * k},${y + 1.6 * k} q${3 * w * k},${-3.2 * k} ${6 * w * k},0`} {...st} />;
      break;
    case "dizzy":
      mouth = <path d={`M${cx - 4 * k},${y} q${1 * k},${-1.6 * k} ${2 * k},0 t${2 * k},0 t${2 * k},0 t${2 * k},0`} {...st} strokeWidth={1.4 * k} />;
      break;
    case "blep":
      mouth = (
        <>
          <path d={`M${cx - 1.8 * k},${y + 0.2 * k} v${2.4 * k} a${1.8 * k},${1.8 * k} 0 0 0 ${3.6 * k},0 v${-2.4 * k}Z`} fill={TONGUE} stroke={lineInk} strokeWidth={1.1 * k} />
          <path d={frog ? `M${cx - 6 * k},${y - 1 * k} q${6 * k},${4 * k} ${12 * k},0` : omega} {...st} />
        </>
      );
      break;
    case "sleep":
    case "shy":
    case "big":
      mouth = frog ? <path d={`M${cx - 5 * k},${y - 0.6 * k} q${5 * k},${3 * k} ${10 * k},0`} {...st} /> : <path d={omega} {...st} />;
      if (expr === "sleep" && !frog) mouth = <path d={`M${cx - 1 * k},${y} h${2 * k}`} {...st} />;
      break;
    default:
      if (frog) {
        mouth = <path d={`M${cx - 6 * k},${y - 1 * k} q${6 * k},${4 * k} ${12 * k},0`} {...st} />;
        break;
      }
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
  if ((s.species === "bear" || s.species === "hamster") && !front) {
    // round ears: bears wear them high on the crown, hamsters tiny
    const bear = s.species === "bear";
    const r = (bear ? 7.6 : 4.4) * k;
    const x = hw * (bear ? 0.62 : 0.56);
    const y = top + (bear ? 1.5 : 2.6) * k;
    return (
      <>
        {[-1, 1].map((dir) => (
          <g key={dir}>
            <circle cx={cx + dir * x} cy={y} r={r} fill={s.fur} stroke={INK} strokeWidth={sw} pathLength={200} strokeDasharray="80 9 60 8 43 0" />
            <circle cx={cx + dir * x} cy={y + 0.6 * k} r={r * 0.5} fill={bear ? shade(s.fur, 0.4) : "#eab0a0"} />
          </g>
        ))}
      </>
    );
  }
  if (s.species === "panda" && !front) {
    return (
      <>
        {[-1, 1].map((dir) => (
          <circle key={dir} cx={cx + dir * hw * 0.92} cy={top + 3.5 * k} r={10 * k} fill={DARK} stroke={INK} strokeWidth={sw} pathLength={200} strokeDasharray="80 9 60 8 43 0" />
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

function Blush({ s, g, force }: { s: CatStyle; g: Head; force?: boolean }) {
  if (!s.blush && !force && s.species !== "hamster") return null;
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

/** Head outline points (ears that sit inside the outline included). */
export function headOutline(s: CatStyle, g: Head): Pt[] {
  const crown: Pt = [g.cx, g.top + 0.3 * g.k];
  const chin: Pt[] =
    s.species === "dog"
      ? [[g.cx + g.hw * 0.42, g.jaw + 1.6 * g.k], [g.cx, g.jaw + 7 * g.k], [g.cx - g.hw * 0.42, g.jaw + 1.6 * g.k]]
      : [[g.cx + g.hw * 0.55, g.jaw + 2.6 * g.k], [g.cx - g.hw * 0.55, g.jaw + 2.6 * g.k]];
  return [...headLeft(s, g), crown, ...headRightTop(s, g), ...headRightDown(s, g), ...chin];
}

export function lineInkFor(s: CatStyle): string {
  return luminance(s.fur) < 0.32 ? "#efe7da" : INK;
}

/** One complete head: ears, outline, coat, face and accessory. */
export function HeadDoodle({ s, g, sw, expr = "normal", blink, uid, breaks }: { s: CatStyle; g: Head; sw: number; expr?: Expr; blink?: boolean; uid: string; breaks?: string }) {
  const d = smooth(headOutline(s, g), true);
  const clip = `hc-${uid}`;
  const lineInk = lineInkFor(s);
  return (
    <>
      <defs>
        <clipPath id={clip}>
          <path d={d} />
        </clipPath>
      </defs>
      <Ears s={s} g={g} sw={sw} front={false} />
      <Outlined
        d={d}
        fill={s.fur}
        sw={sw}
        breaks={breaks ?? BREAKS[s.name.length % BREAKS.length]}
        extra={
          <g clipPath={`url(#${clip})`}>
            <HeadCoat s={s} g={g} />
          </g>
        }
      />
      <Ears s={s} g={g} sw={sw} front />
      <Blush s={s} g={g} force={expr === "shy" || expr === "big"} />
      <Eyes s={s} g={g} lineInk={lineInk} blink={blink} expr={expr} />
      <Mouth s={s} g={g} lineInk={lineInk} expr={expr} />
      <Accessory s={s} g={g} sw={sw} />
    </>
  );
}
