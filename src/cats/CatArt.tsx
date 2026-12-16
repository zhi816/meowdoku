/**
 * Original parametric cat illustration. Every cat in Purrquilt is drawn from
 * a CatStyle: face shape, ears, maturity (baby-round ↔ grown-up elegant),
 * coat pattern, eyes, mouth and an accessory.
 *
 * `variant="bust"` (viewBox 100×100) is the board token; `variant="full"`
 * (viewBox 100×128) adds the sitting body and tail for showcases.
 */
import { useId, type ReactNode } from "react";
import type { CatStyle } from "./types";

const INK = "#3a2c2e";
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const f = (x: number) => Math.round(x * 100) / 100;

type P = [number, number];
const pt = (p: P) => `${f(p[0])},${f(p[1])}`;
const mix = (a: P, b: P, t: number): P => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

/** Darken/lighten a hex colour by amount (-1..1). */
export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  const t = amt < 0 ? 0 : 255;
  const p = Math.abs(amt);
  r = Math.round((t - r) * p + r);
  g = Math.round((t - g) * p + g);
  b = Math.round((t - b) * p + b);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

interface Geo {
  cx: number;
  cy: number;
  w: number;
  h: number;
  chin: number;
  top: number;
  bottom: number;
  m: number;
  earScale: number;
  ex: number;
  ey: number;
  er: number;
  ny: number;
}

function geometry(s: CatStyle): Geo {
  const m = Math.max(0, Math.min(100, s.maturity)) / 100;
  const base = {
    mochi: { w: 40, h: 30.5, chin: 0.9 },
    classic: { w: 36.5, h: 31.5, chin: 0.72 },
    slender: { w: 32, h: 32.5, chin: 0.5 },
    fluffy: { w: 37, h: 31.5, chin: 0.8 },
  }[s.face];
  const w = base.w * lerp(1.04, 0.95, m);
  const h = base.h * lerp(0.97, 1.04, m);
  const chin = Math.max(0.3, base.chin - m * 0.16);
  const cx = 50;
  const cy = 58;
  const er = lerp(8.2, 5.9, m) * (s.face === "slender" ? 0.94 : 1);
  return {
    cx,
    cy,
    w,
    h,
    chin,
    top: cy - h,
    bottom: cy + h * 0.94,
    m,
    earScale: lerp(0.86, 1.12, m),
    ex: w * lerp(0.43, 0.42, m),
    ey: cy + lerp(4.5, 0.5, m),
    er,
    ny: cy + lerp(4.5, 0.5, m) + er + lerp(2.2, 4.2, m),
  };
}

function headPath(g: Geo): string {
  const { cx, cy, w, h, chin, top, bottom } = g;
  return [
    `M${f(cx)},${f(top)}`,
    `C${f(cx + w * 0.58)},${f(top)} ${f(cx + w)},${f(cy - h * 0.58)} ${f(cx + w)},${f(cy + h * 0.06)}`,
    `C${f(cx + w)},${f(cy + h * 0.6)} ${f(cx + w * chin)},${f(bottom)} ${f(cx)},${f(bottom)}`,
    `C${f(cx - w * chin)},${f(bottom)} ${f(cx - w)},${f(cy + h * 0.6)} ${f(cx - w)},${f(cy + h * 0.06)}`,
    `C${f(cx - w)},${f(cy - h * 0.58)} ${f(cx - w * 0.58)},${f(top)} ${f(cx)},${f(top)}Z`,
  ].join(" ");
}

/** Fur ruff around the cheeks for the fluffy face. */
function ruffPath(g: Geo): string {
  const { cx, cy, w, h } = g;
  const steps = 9;
  const at = (a: number, k: number): P => [cx + Math.cos(a) * w * k, cy + h * 0.12 + Math.sin(a) * h * 0.82 * k];
  const a0 = -0.2;
  const a1 = Math.PI + 0.2;
  let d = `M${pt(at(a0, 1))}`;
  for (let k = 0; k < steps; k++) {
    const am = lerp(a0, a1, (k + 0.5) / steps);
    const ae = lerp(a0, a1, (k + 1) / steps);
    d += ` Q${pt(at(am, 1.16))} ${pt(at(ae, 1.0))}`;
  }
  return `${d} Z`;
}

interface EarPts {
  o: P;
  i: P;
  t: P;
}

function earPoints(g: Geo, side: 1 | -1, kind: CatStyle["ears"]): EarPts {
  const { cx, cy, w, h, earScale } = g;
  const o: P = [cx + side * w * 0.93, cy - h * 0.32];
  const i: P = [cx + side * w * 0.2, cy - h * 0.92];
  if (kind === "fold") {
    return { o: [cx + side * w * 0.7, cy - h * 0.8], i: [cx + side * w * 0.2, cy - h * 1.0], t: [cx + side * w * 0.6, cy - h * 1.16] };
  }
  const lift = kind === "round" ? 1.28 : kind === "tufted" ? 1.5 : 1.42;
  const t: P = [cx + side * w * 0.8, cy - h * (0.92 + (lift - 0.92) * earScale)];
  return { o, i, t };
}

function earPath(e: EarPts, kind: CatStyle["ears"]): string {
  const { o, i, t } = e;
  if (kind === "round" || kind === "fold") {
    const c: P = [(4 * t[0] - o[0] - i[0]) / 2, (4 * t[1] - o[1] - i[1]) / 2];
    return `M${pt(o)} Q${pt(c)} ${pt(i)} Z`;
  }
  const a = mix(t, o, 0.2);
  const b = mix(t, i, 0.2);
  return `M${pt(o)} L${pt(a)} Q${pt(t)} ${pt(b)} L${pt(i)} Z`;
}

function innerEar(e: EarPts, kind: CatStyle["ears"]): string {
  const cxy: P = [(e.o[0] + e.i[0] + e.t[0]) / 3, (e.o[1] + e.i[1] + e.t[1]) / 3 + 2];
  const k = 0.55;
  const s = (p: P): P => mix(cxy, p, k);
  return earPath({ o: s(e.o), i: s(e.i), t: s(e.t) }, kind);
}

function Eye({
  x,
  y,
  r,
  color,
  style,
  side,
  lashes,
  m,
}: {
  x: number;
  y: number;
  r: number;
  color: string;
  style: CatStyle["eyes"];
  side: 1 | -1;
  lashes: boolean;
  m: number;
}) {
  const sw = lerp(2.4, 2.0, m);
  const wink = style === "wink" && side === 1;
  if (style === "happy" || wink) {
    return (
      <path
        d={`M${f(x - r)},${f(y + r * 0.25)} Q${f(x)},${f(y - r * 1.05)} ${f(x + r)},${f(y + r * 0.25)}`}
        fill="none"
        stroke={INK}
        strokeWidth={sw}
        strokeLinecap="round"
      />
    );
  }
  if (style === "sleepy") {
    return (
      <g>
        <path
          d={`M${f(x - r)},${f(y)} Q${f(x)},${f(y + r * 0.9)} ${f(x + r)},${f(y)}`}
          fill="none"
          stroke={INK}
          strokeWidth={sw}
          strokeLinecap="round"
        />
        {lashes && (
          <path
            d={`M${f(x + side * r)},${f(y)} l${f(side * 2.4)},${f(-1.2)}`}
            stroke={INK}
            strokeWidth={1.4}
            strokeLinecap="round"
          />
        )}
      </g>
    );
  }
  if (style === "almond") {
    const rw = r * 1.32;
    const rh = r * 0.98;
    const tilt = side * -9;
    return (
      <g className="cat-eye" transform={`rotate(${tilt} ${f(x)} ${f(y)})`}>
        <path
          d={`M${f(x - rw)},${f(y)} Q${f(x)},${f(y - rh * 1.55)} ${f(x + rw)},${f(y)} Q${f(x)},${f(y + rh * 1.35)} ${f(x - rw)},${f(y)}Z`}
          fill={color}
          stroke={INK}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
        <ellipse cx={f(x)} cy={f(y)} rx={f(r * 0.26)} ry={f(rh * 0.86)} fill={INK} />
        <circle cx={f(x - r * 0.42)} cy={f(y - r * 0.32)} r={f(r * 0.2)} fill="#fff" />
        {lashes && (
          <path
            d={`M${f(x + side * rw * 0.92)},${f(y - rh * 0.25)} l${f(side * 3)},${f(-2.4)} M${f(x + side * rw * 0.6)},${f(y - rh * 0.62)} l${f(side * 2.2)},${f(-2.6)}`}
            stroke={INK}
            strokeWidth={1.4}
            strokeLinecap="round"
          />
        )}
      </g>
    );
  }
  // sparkle / gem: big round shiny eyes
  return (
    <g className="cat-eye">
      <ellipse cx={f(x)} cy={f(y)} rx={f(r)} ry={f(r * 1.1)} fill={INK} />
      <ellipse cx={f(x)} cy={f(y + r * 0.18)} rx={f(r * 0.8)} ry={f(r * 0.82)} fill={color} />
      <ellipse cx={f(x)} cy={f(y + r * 0.05)} rx={f(r * 0.52)} ry={f(r * 0.6)} fill={INK} />
      {style === "gem" ? (
        <path
          d={star(x - r * 0.3, y - r * 0.38, r * 0.42)}
          fill="#fff"
        />
      ) : (
        <circle cx={f(x - r * 0.34)} cy={f(y - r * 0.4)} r={f(r * 0.34)} fill="#fff" />
      )}
      <circle cx={f(x + r * 0.34)} cy={f(y + r * 0.42)} r={f(r * 0.15)} fill="#fff" opacity={0.9} />
      {lashes && (
        <path
          d={`M${f(x + side * r * 0.85)},${f(y - r * 0.6)} l${f(side * 2.8)},${f(-2)} M${f(x + side * r * 0.4)},${f(y - r * 1.0)} l${f(side * 1.8)},${f(-2.6)}`}
          stroke={INK}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

function star(x: number, y: number, r: number): string {
  const pts: string[] = [];
  for (let k = 0; k < 8; k++) {
    const a = (Math.PI / 4) * k - Math.PI / 2;
    const rr = k % 2 === 0 ? r : r * 0.38;
    pts.push(`${f(x + Math.cos(a) * rr)},${f(y + Math.sin(a) * rr)}`);
  }
  return `M${pts.join(" L")}Z`;
}

function heart(x: number, y: number, s: number): string {
  return `M${f(x)},${f(y + s * 0.9)} C${f(x - s * 1.3)},${f(y)} ${f(x - s * 0.7)},${f(y - s * 0.9)} ${f(x)},${f(y - s * 0.25)} C${f(x + s * 0.7)},${f(y - s * 0.9)} ${f(x + s * 1.3)},${f(y)} ${f(x)},${f(y + s * 0.9)}Z`;
}

function fivePoint(x: number, y: number, r: number): string {
  const pts: string[] = [];
  for (let k = 0; k < 10; k++) {
    const a = (Math.PI / 5) * k - Math.PI / 2;
    const rr = k % 2 === 0 ? r : r * 0.45;
    pts.push(`${f(x + Math.cos(a) * rr)},${f(y + Math.sin(a) * rr)}`);
  }
  return `M${pts.join(" L")}Z`;
}

function PatternLayer({ s, g }: { s: CatStyle; g: Geo }): ReactNode {
  const { cx, cy, w, h, top, ey, er } = g;
  const pc = s.patternColor;
  switch (s.pattern) {
    case "tabby":
      return (
        <g stroke={pc} strokeWidth={2.6} strokeLinecap="round" fill="none" opacity={0.9}>
          <path d={`M${f(cx)},${f(top + 3)} L${f(cx)},${f(top + 10)}`} />
          <path d={`M${f(cx - 6)},${f(top + 3.5)} Q${f(cx - 6.5)},${f(top + 8)} ${f(cx - 4.5)},${f(top + 11)}`} />
          <path d={`M${f(cx + 6)},${f(top + 3.5)} Q${f(cx + 6.5)},${f(top + 8)} ${f(cx + 4.5)},${f(top + 11)}`} />
          <path d={`M${f(cx - w - 1)},${f(cy + 1)} L${f(cx - w + 8)},${f(cy + 3)}`} />
          <path d={`M${f(cx - w - 1)},${f(cy + 7)} L${f(cx - w + 7)},${f(cy + 8)}`} />
          <path d={`M${f(cx + w + 1)},${f(cy + 1)} L${f(cx + w - 8)},${f(cy + 3)}`} />
          <path d={`M${f(cx + w + 1)},${f(cy + 7)} L${f(cx + w - 7)},${f(cy + 8)}`} />
        </g>
      );
    case "tuxedo":
      return (
        <path
          d={`M${f(cx)},${f(ey - er * 1.6)} C${f(cx + 5)},${f(ey)} ${f(cx + w * 0.75)},${f(cy + h * 0.5)} ${f(cx + w * 0.5)},${f(cy + h)} L${f(cx - w * 0.5)},${f(cy + h)} C${f(cx - w * 0.75)},${f(cy + h * 0.5)} ${f(cx - 5)},${f(ey)} ${f(cx)},${f(ey - er * 1.6)}Z`}
          fill={s.muzzle}
        />
      );
    case "calico":
      return (
        <g>
          <path
            d={`M${f(cx - w - 4)},${f(cy - h * 0.1)} C${f(cx - w * 0.6)},${f(cy - h * 0.2)} ${f(cx - 6)},${f(top + 6)} ${f(cx - 4)},${f(top - 4)} L${f(cx - w - 6)},${f(top - 8)}Z`}
            fill={pc}
          />
          <path
            d={`M${f(cx + w + 4)},${f(cy - h * 0.55)} C${f(cx + w * 0.35)},${f(cy - h * 0.7)} ${f(cx + w * 0.3)},${f(cy + h * 0.05)} ${f(cx + w + 4)},${f(cy + h * 0.2)}Z`}
            fill={s.patternColor2}
          />
        </g>
      );
    case "point":
      return (
        <g>
          <ellipse cx={cx} cy={f(g.ny + 1)} rx={f(w * 0.62)} ry={f(h * 0.5)} fill={pc} opacity={0.75} />
          <ellipse cx={cx} cy={f(g.ny + 1)} rx={f(w * 0.42)} ry={f(h * 0.34)} fill={pc} opacity={0.6} />
        </g>
      );
    case "cap":
      return (
        <path
          d={`M${f(cx - w - 4)},${f(top - 6)} L${f(cx + w + 4)},${f(top - 6)} L${f(cx + w + 4)},${f(ey - er * 0.2)} C${f(cx + w * 0.5)},${f(ey - er * 0.6)} ${f(cx + 6)},${f(ey - er * 2.2)} ${f(cx)},${f(ey - er * 0.9)} C${f(cx - 6)},${f(ey - er * 2.2)} ${f(cx - w * 0.5)},${f(ey - er * 0.6)} ${f(cx - w - 4)},${f(ey - er * 0.2)}Z`}
          fill={pc}
        />
      );
    case "patch":
      return <ellipse cx={f(cx + g.ex)} cy={f(ey - 1)} rx={f(er * 1.9)} ry={f(er * 1.7)} fill={pc} />;
    case "hearts":
      return (
        <g fill={pc} opacity={0.85}>
          <path d={heart(cx, top + 7, 3.2)} />
          <path d={heart(cx - w * 0.72, cy - h * 0.25, 2.4)} />
          <path d={heart(cx + w * 0.74, cy - h * 0.2, 2.6)} />
        </g>
      );
    case "stars":
      return (
        <g fill={pc} opacity={0.9}>
          <path d={fivePoint(cx, top + 7, 3.6)} />
          <path d={fivePoint(cx - w * 0.72, cy - h * 0.22, 2.6)} />
          <path d={fivePoint(cx + w * 0.75, cy - h * 0.25, 2.2)} />
        </g>
      );
    default:
      return null;
  }
}

function Accessory({ s, g, back }: { s: CatStyle; g: Geo; back?: boolean }): ReactNode {
  const { cx, cy, w, h, top, bottom, ey, ex, er } = g;
  const c = s.accColor;
  const dark = shade(c, -0.35);
  if (back) {
    if (s.accessory === "headphones")
      return (
        <path
          d={`M${f(cx - w * 0.95)},${f(cy - 2)} C${f(cx - w * 0.95)},${f(top - 14)} ${f(cx + w * 0.95)},${f(top - 14)} ${f(cx + w * 0.95)},${f(cy - 2)}`}
          fill="none"
          stroke={dark}
          strokeWidth={4.5}
          strokeLinecap="round"
        />
      );
    return null;
  }
  switch (s.accessory) {
    case "bow": {
      const x = cx + w * 0.55;
      const y = top + 3;
      return (
        <g transform={`rotate(18 ${f(x)} ${f(y)})`}>
          <path d={`M${f(x)},${f(y)} C${f(x - 11)},${f(y - 9)} ${f(x - 13)},${f(y + 8)} ${f(x)},${f(y)}Z`} fill={c} stroke={dark} strokeWidth={1.2} />
          <path d={`M${f(x)},${f(y)} C${f(x + 11)},${f(y - 9)} ${f(x + 13)},${f(y + 8)} ${f(x)},${f(y)}Z`} fill={c} stroke={dark} strokeWidth={1.2} />
          <circle cx={f(x)} cy={f(y)} r={2.6} fill={dark} />
        </g>
      );
    }
    case "flower": {
      const x = cx - w * 0.6;
      const y = top + 5;
      return (
        <g>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx={f(x)} cy={f(y - 4)} rx={2.9} ry={4.2} fill={c} transform={`rotate(${a} ${f(x)} ${f(y)})`} />
          ))}
          <circle cx={f(x)} cy={f(y)} r={2.6} fill="#ffd56a" />
        </g>
      );
    }
    case "leaf":
      return (
        <g>
          <path d={`M${f(cx)},${f(top + 1)} Q${f(cx - 1)},${f(top - 5)} ${f(cx + 1)},${f(top - 8)}`} stroke="#5b8c4a" strokeWidth={1.6} fill="none" strokeLinecap="round" />
          <path d={`M${f(cx + 1)},${f(top - 7)} C${f(cx + 9)},${f(top - 15)} ${f(cx + 13)},${f(top - 6)} ${f(cx + 1)},${f(top - 7)}Z`} fill={c} stroke={dark} strokeWidth={1} />
          <path d={`M${f(cx + 1)},${f(top - 7)} C${f(cx - 7)},${f(top - 13)} ${f(cx - 10)},${f(top - 5)} ${f(cx + 1)},${f(top - 7)}Z`} fill={shade(c, 0.15)} stroke={dark} strokeWidth={1} />
        </g>
      );
    case "bell":
      return (
        <g>
          <path d={`M${f(cx - w * 0.62)},${f(bottom - 3)} Q${f(cx)},${f(bottom + 5)} ${f(cx + w * 0.62)},${f(bottom - 3)}`} stroke={c} strokeWidth={4.2} fill="none" strokeLinecap="round" />
          <circle cx={cx} cy={f(bottom + 5)} r={4.4} fill="#f6c443" stroke="#b9862a" strokeWidth={1.1} />
          <path d={`M${f(cx - 4)},${f(bottom + 5)} L${f(cx + 4)},${f(bottom + 5)}`} stroke="#b9862a" strokeWidth={1} />
          <circle cx={cx} cy={f(bottom + 7)} r={1} fill="#7a5418" />
        </g>
      );
    case "glasses":
      return (
        <g fill="none" stroke={c} strokeWidth={1.8}>
          <circle cx={f(cx - ex)} cy={f(ey)} r={f(er * 1.45)} fill="#ffffff" fillOpacity={0.18} />
          <circle cx={f(cx + ex)} cy={f(ey)} r={f(er * 1.45)} fill="#ffffff" fillOpacity={0.18} />
          <path d={`M${f(cx - ex + er * 1.45)},${f(ey - 1)} Q${f(cx)},${f(ey - 3.5)} ${f(cx + ex - er * 1.45)},${f(ey - 1)}`} />
        </g>
      );
    case "monocle":
      return (
        <g fill="none" stroke="#c9a240" strokeWidth={1.8}>
          <circle cx={f(cx + ex)} cy={f(ey)} r={f(er * 1.5)} fill="#ffffff" fillOpacity={0.2} />
          <path d={`M${f(cx + ex + er * 0.6)},${f(ey + er * 1.4)} Q${f(cx + ex + er * 1.2)},${f(cy + h * 0.7)} ${f(cx + w * 0.75)},${f(bottom)}`} strokeWidth={1} />
        </g>
      );
    case "bowtie": {
      const y = bottom + 2;
      return (
        <g>
          <path d={`M${f(cx)},${f(y)} L${f(cx - 10)},${f(y - 5.5)} Q${f(cx - 12)},${f(y)} ${f(cx - 10)},${f(y + 5.5)}Z`} fill={c} stroke={dark} strokeWidth={1.1} strokeLinejoin="round" />
          <path d={`M${f(cx)},${f(y)} L${f(cx + 10)},${f(y - 5.5)} Q${f(cx + 12)},${f(y)} ${f(cx + 10)},${f(y + 5.5)}Z`} fill={c} stroke={dark} strokeWidth={1.1} strokeLinejoin="round" />
          <rect x={f(cx - 2.6)} y={f(y - 3)} width={5.2} height={6} rx={1.6} fill={dark} />
        </g>
      );
    }
    case "scarf":
      return (
        <g>
          <path d={`M${f(cx - w * 0.78)},${f(bottom - 6)} Q${f(cx)},${f(bottom + 6)} ${f(cx + w * 0.78)},${f(bottom - 6)} L${f(cx + w * 0.8)},${f(bottom + 1)} Q${f(cx)},${f(bottom + 13)} ${f(cx - w * 0.8)},${f(bottom + 1)}Z`} fill={c} stroke={dark} strokeWidth={1.1} />
          <path d={`M${f(cx + w * 0.35)},${f(bottom + 3)} l3,13 l7,-2 l-3,-12Z`} fill={shade(c, -0.08)} stroke={dark} strokeWidth={1.1} strokeLinejoin="round" />
          <path d={`M${f(cx - w * 0.5)},${f(bottom - 1)} l0,6 M${f(cx - w * 0.2)},${f(bottom + 2)} l0,6 M${f(cx + w * 0.1)},${f(bottom + 2)} l0,6`} stroke={shade(c, 0.35)} strokeWidth={1.4} strokeLinecap="round" />
        </g>
      );
    case "beret":
      return (
        <g transform={`rotate(-12 ${f(cx)} ${f(top)})`}>
          <ellipse cx={f(cx - 2)} cy={f(top + 1)} rx={f(w * 0.72)} ry={7.5} fill={c} stroke={dark} strokeWidth={1.2} />
          <path d={`M${f(cx - 2)},${f(top - 6)} l1,-4`} stroke={dark} strokeWidth={2.2} strokeLinecap="round" />
        </g>
      );
    case "headphones":
      return (
        <g>
          <rect x={f(cx - w - 4)} y={f(cy - 9)} width={9} height={15} rx={4} fill={c} stroke={dark} strokeWidth={1.2} />
          <rect x={f(cx + w - 5)} y={f(cy - 9)} width={9} height={15} rx={4} fill={c} stroke={dark} strokeWidth={1.2} />
        </g>
      );
    case "pearls": {
      const beads: ReactNode[] = [];
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        const x = lerp(cx - w * 0.6, cx + w * 0.6, t);
        const y = bottom - 3 + Math.sin(t * Math.PI) * 7;
        beads.push(<circle key={k} cx={f(x)} cy={f(y)} r={k === 4 ? 2.9 : 2.2} fill="#fbf6f0" stroke="#d6c8bb" strokeWidth={0.8} />);
      }
      return <g>{beads}</g>;
    }
    case "crown": {
      const y = top + 2;
      return (
        <g transform={`rotate(-8 ${f(cx)} ${f(y)})`}>
          <path d={`M${f(cx - 11)},${f(y)} L${f(cx - 12)},${f(y - 11)} L${f(cx - 5.5)},${f(y - 5)} L${f(cx)},${f(y - 13)} L${f(cx + 5.5)},${f(y - 5)} L${f(cx + 12)},${f(y - 11)} L${f(cx + 11)},${f(y)}Z`} fill="#f6c443" stroke="#b9862a" strokeWidth={1.2} strokeLinejoin="round" />
          <circle cx={cx} cy={f(y - 3.5)} r={1.8} fill={c} />
        </g>
      );
    }
    case "tiara":
      return (
        <g>
          <path d={`M${f(cx - w * 0.6)},${f(top + 6)} Q${f(cx)},${f(top - 3)} ${f(cx + w * 0.6)},${f(top + 6)}`} fill="none" stroke="#d9dbe6" strokeWidth={2} />
          <path d={fivePoint(cx, top - 2, 4.6)} fill="#eef0f8" stroke="#a8acc4" strokeWidth={0.8} />
          <circle cx={cx} cy={f(top - 1.6)} r={1.6} fill={c} />
          <circle cx={f(cx - 9)} cy={f(top + 1.4)} r={1.3} fill={c} />
          <circle cx={f(cx + 9)} cy={f(top + 1.4)} r={1.3} fill={c} />
        </g>
      );
    case "witch":
      return (
        <g transform={`rotate(-10 ${f(cx)} ${f(top)})`}>
          <ellipse cx={cx} cy={f(top + 3)} rx={f(w * 0.8)} ry={4.5} fill={c} stroke={dark} strokeWidth={1.2} />
          <path d={`M${f(cx - w * 0.45)},${f(top + 2)} L${f(cx + 3)},${f(top - 22)} Q${f(cx + 9)},${f(top - 24)} ${f(cx + 12)},${f(top - 17)} L${f(cx + w * 0.45)},${f(top + 2)}Z`} fill={c} stroke={dark} strokeWidth={1.2} strokeLinejoin="round" />
          <path d={`M${f(cx - w * 0.42)},${f(top - 1.5)} L${f(cx + w * 0.42)},${f(top - 1.5)}`} stroke="#f6c443" strokeWidth={2.4} />
        </g>
      );
    default:
      return null;
  }
}

function Body({ s, g }: { s: CatStyle; g: Geo }) {
  const { cx } = g;
  const fur = s.fur;
  const tailColor = s.pattern === "point" || s.pattern === "cap" ? s.patternColor : fur;
  const line = shade(fur, -0.28);
  const y0 = 78;
  return (
    <g>
      <path
        d={`M${f(cx + 22)},${f(118)} C${f(cx + 44)},${f(118)} ${f(cx + 46)},${f(96)} ${f(cx + 36)},${f(88)}`}
        fill="none"
        stroke={shade(tailColor, -0.28)}
        strokeWidth={10}
        strokeLinecap="round"
      />
      <path
        d={`M${f(cx + 22)},${f(118)} C${f(cx + 44)},${f(118)} ${f(cx + 46)},${f(96)} ${f(cx + 36)},${f(88)}`}
        fill="none"
        stroke={tailColor}
        strokeWidth={7.5}
        strokeLinecap="round"
      />
      <path
        d={`M${f(cx - 17)},${f(y0)} C${f(cx - 30)},${f(96)} ${f(cx - 32)},${f(124)} ${f(cx - 14)},${f(124)} L${f(cx + 14)},${f(124)} C${f(cx + 32)},${f(124)} ${f(cx + 30)},${f(96)} ${f(cx + 17)},${f(y0)}Z`}
        fill={fur}
        stroke={line}
        strokeWidth={1.2}
      />
      {s.pattern === "tabby" && (
        <g stroke={s.patternColor} strokeWidth={2.4} strokeLinecap="round" opacity={0.85}>
          <path d={`M${f(cx - 26)},${f(102)} l7,1 M${f(cx - 27)},${f(110)} l7,0 M${f(cx + 26)},${f(102)} l-7,1 M${f(cx + 27)},${f(110)} l-7,0`} />
        </g>
      )}
      {s.pattern === "calico" && <ellipse cx={f(cx + 20)} cy={106} rx={8} ry={10} fill={s.patternColor2} />}
      <ellipse cx={cx} cy={106} rx={12} ry={15} fill={s.muzzle} />
      <ellipse cx={f(cx - 9)} cy={121.5} rx={7.5} ry={5} fill={s.pattern === "point" ? shade(s.patternColor, 0.25) : s.muzzle} stroke={line} strokeWidth={0.9} />
      <ellipse cx={f(cx + 9)} cy={121.5} rx={7.5} ry={5} fill={s.pattern === "point" ? shade(s.patternColor, 0.25) : s.muzzle} stroke={line} strokeWidth={0.9} />
      <path d={`M${f(cx - 11)},${f(122)} l0,2.5 M${f(cx - 7)},${f(122)} l0,2.5 M${f(cx + 7)},${f(122)} l0,2.5 M${f(cx + 11)},${f(122)} l0,2.5`} stroke={shade(fur, -0.3)} strokeWidth={0.9} strokeLinecap="round" />
    </g>
  );
}

export interface CatArtProps {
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
  const g = geometry(s);
  const { cx, cy, w, h, ex, ey, er, ny, m } = g;
  const head = headPath(g);
  const earKind = s.ears;
  const earR = earPoints(g, 1, earKind);
  const earL = earPoints(g, -1, earKind);
  const earFill = s.pattern === "point" ? s.patternColor : s.pattern === "cap" ? s.patternColor : s.fur;
  const earFillL = s.pattern === "calico" ? s.patternColor : earFill;
  const innerEarColor = "#f2a7b5";
  const muzzleY = ny + 3.6;
  const viewH = variant === "full" ? 128 : 100;
  const clip = `head-${uid}`;
  const outline = shade(s.fur, -0.28);

  return (
    <svg
      viewBox={`0 0 100 ${viewH}`}
      width={size}
      height={variant === "full" ? undefined : size}
      className={className}
      role="img"
      aria-label={title ?? s.name}
      style={{ overflow: "visible", display: "block" }}
    >
      <defs>
        <clipPath id={clip}>
          <path d={head} />
        </clipPath>
      </defs>
      {variant === "full" && <Body s={s} g={g} />}
      <Accessory s={s} g={g} back />
      {/* ears */}
      {[earL, earR].map((e, k) => (
        <g key={k}>
          <path d={earPath(e, earKind)} fill={k === 0 ? earFillL : earFill} stroke={outline} strokeWidth={1.2} strokeLinejoin="round" />
          {earKind !== "fold" && <path d={innerEar(e, earKind)} fill={innerEarColor} opacity={0.85} />}
          {earKind === "fold" && (
            <path d={`M${pt(mix(e.o, e.i, 0.25))} Q${pt(mix(e.t, mix(e.o, e.i, 0.5), 0.45))} ${pt(mix(e.o, e.i, 0.8))}`} fill="none" stroke={outline} strokeWidth={1} strokeLinecap="round" opacity={0.7} />
          )}
          {earKind === "tufted" && (
            <path d={`M${pt(e.t)} l${k === 0 ? -1.5 : 1.5},-5 M${pt(e.t)} l${k === 0 ? 1 : -1},-4.2`} stroke={k === 0 ? earFillL : earFill} strokeWidth={1.6} strokeLinecap="round" />
          )}
        </g>
      ))}
      {s.face === "fluffy" && <path d={ruffPath(g)} fill={s.fur} stroke={outline} strokeWidth={1} strokeOpacity={0.7} strokeLinejoin="round" />}
      {/* head */}
      <path d={head} fill={s.fur} />
      <g clipPath={`url(#${clip})`}>
        <PatternLayer s={s} g={g} />
        {/* soft top-light */}
        {luminance(s.fur) > 0.35 && (
          <ellipse cx={f(cx - w * 0.3)} cy={f(cy - h * 0.6)} rx={f(w * 0.5)} ry={f(h * 0.3)} fill="#fff" opacity={0.08} />
        )}
      </g>
      <path d={head} fill="none" stroke={outline} strokeWidth={1.3} />
      {/* muzzle pads */}
      <ellipse cx={f(cx - 4.4)} cy={f(muzzleY)} rx={f(lerp(6.2, 5.4, m))} ry={f(lerp(4.6, 4.2, m))} fill={s.muzzle} />
      <ellipse cx={f(cx + 4.4)} cy={f(muzzleY)} rx={f(lerp(6.2, 5.4, m))} ry={f(lerp(4.6, 4.2, m))} fill={s.muzzle} />
      {/* blush */}
      {s.blush && (
        <g fill="#ff8fa3" opacity={0.42}>
          <ellipse cx={f(cx - ex - er * 0.4)} cy={f(ey + er * 1.55)} rx={5.2} ry={3} />
          <ellipse cx={f(cx + ex + er * 0.4)} cy={f(ey + er * 1.55)} rx={5.2} ry={3} />
        </g>
      )}
      {/* eyes */}
      <g className={blink ? "cat-blink" : undefined}>
        <Eye x={cx - ex} y={ey} r={er} color={s.eyeColor} style={s.eyes} side={-1} lashes={s.lashes} m={m} />
        <Eye x={cx + ex} y={ey} r={er} color={s.eyeColor2} style={s.eyes} side={1} lashes={s.lashes} m={m} />
      </g>
      {/* nose + mouth */}
      <path
        d={`M${f(cx - 2.8)},${f(ny - 1.4)} Q${f(cx)},${f(ny - 2.6)} ${f(cx + 2.8)},${f(ny - 1.4)} Q${f(cx + 2.2)},${f(ny + 1.2)} ${f(cx)},${f(ny + 1.8)} Q${f(cx - 2.2)},${f(ny + 1.2)} ${f(cx - 2.8)},${f(ny - 1.4)}Z`}
        fill={s.nose}
      />
      <Mouth s={s} cx={cx} y={ny + 1.8} />
      {/* whiskers */}
      <g stroke={INK} strokeWidth={0.8} strokeLinecap="round" opacity={0.35} fill="none">
        <path d={`M${f(cx - 9)},${f(muzzleY - 1)} Q${f(cx - 17)},${f(muzzleY - 3.5)} ${f(cx - w - 3)},${f(muzzleY - 3)}`} />
        <path d={`M${f(cx - 9)},${f(muzzleY + 1.5)} Q${f(cx - 17)},${f(muzzleY + 1.5)} ${f(cx - w - 2)},${f(muzzleY + 3.5)}`} />
        <path d={`M${f(cx + 9)},${f(muzzleY - 1)} Q${f(cx + 17)},${f(muzzleY - 3.5)} ${f(cx + w + 3)},${f(muzzleY - 3)}`} />
        <path d={`M${f(cx + 9)},${f(muzzleY + 1.5)} Q${f(cx + 17)},${f(muzzleY + 1.5)} ${f(cx + w + 2)},${f(muzzleY + 3.5)}`} />
      </g>
      <Accessory s={s} g={g} />
    </svg>
  );
}

function Mouth({ s, cx, y }: { s: CatStyle; cx: number; y: number }) {
  const common = { fill: "none", stroke: INK, strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (s.mouth) {
    case "smile":
      return <path d={`M${f(cx - 5)},${f(y + 1)} Q${f(cx)},${f(y + 5.5)} ${f(cx + 5)},${f(y + 1)}`} {...common} />;
    case "tiny":
      return <path d={`M${f(cx - 2)},${f(y + 1.6)} L${f(cx)},${f(y + 0.2)} L${f(cx + 2)},${f(y + 1.6)}`} {...common} strokeWidth={1.3} />;
    case "open":
      return (
        <g>
          <path d={`M${f(cx - 4)},${f(y + 1)} Q${f(cx)},${f(y + 9)} ${f(cx + 4)},${f(y + 1)} Q${f(cx)},${f(y + 2.5)} ${f(cx - 4)},${f(y + 1)}Z`} fill="#8e3b4a" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
          <ellipse cx={cx} cy={f(y + 5)} rx={2.2} ry={1.6} fill="#f28a9b" />
        </g>
      );
    case "fang":
      return (
        <g>
          <path d={`M${f(cx - 5)},${f(y + 0.6)} Q${f(cx - 2.5)},${f(y + 4.2)} ${f(cx)},${f(y + 0.4)} Q${f(cx + 2.5)},${f(y + 4.2)} ${f(cx + 5)},${f(y + 0.6)}`} {...common} />
          <path d={`M${f(cx + 1.6)},${f(y + 2.2)} l1,2.6 l1,-2.4`} fill="#fff" stroke={INK} strokeWidth={0.8} strokeLinejoin="round" />
        </g>
      );
    default:
      return <path d={`M${f(cx - 5)},${f(y + 0.6)} Q${f(cx - 2.5)},${f(y + 4.2)} ${f(cx)},${f(y + 0.4)} Q${f(cx + 2.5)},${f(y + 4.2)} ${f(cx + 5)},${f(y + 0.6)}`} {...common} />;
  }
}
