/**
 * The quilt board. Patches are fabric squares with a printed texture and
 * hand-stitched seams; crosses look like little stitches, cats pop in.
 */
import { memo, useMemo, useRef, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import { CatArt } from "../cats/CatArt";
import type { CatStyle } from "../cats/types";
import { CAT, CROSS, type Mark } from "../engine/types";

export const FABRICS = [
  { bg: "#f7b9c6", ink: "#c9637c" }, // strawberry
  { bg: "#f8c6ab", ink: "#c97a52" }, // coral
  { bg: "#f8d899", ink: "#bf8f2e" }, // apricot
  { bg: "#efe59b", ink: "#a99b2c" }, // butter
  { bg: "#cfe3a6", ink: "#7a9a45" }, // matcha
  { bg: "#aedcc8", ink: "#4f9a7c" }, // mint
  { bg: "#b0d6ef", ink: "#4d8fbd" }, // sky
  { bg: "#c0c6f2", ink: "#6570c4" }, // periwinkle
  { bg: "#d9c0ee", ink: "#8f63bd" }, // lilac
  { bg: "#ecc0de", ink: "#b35f97" }, // mauve
];

type Texture = "dots" | "gingham" | "stripes" | "hearts" | "plaid";
const TEXTURE_OF: Texture[] = ["dots", "gingham", "stripes", "hearts", "plaid", "dots", "stripes", "gingham", "plaid", "hearts"];

function TextureDefs({ uid }: { uid: string }) {
  return (
    <defs>
      {FABRICS.map((fab, k) => {
        const t = TEXTURE_OF[k]!;
        const id = `${uid}-tx${k}`;
        const ink = fab.ink;
        switch (t) {
          case "dots":
            return (
              <pattern key={k} id={id} width={0.25} height={0.25} patternUnits="userSpaceOnUse">
                <circle cx={0.0625} cy={0.0625} r={0.028} fill={ink} opacity={0.32} />
                <circle cx={0.1875} cy={0.1875} r={0.028} fill={ink} opacity={0.32} />
              </pattern>
            );
          case "gingham":
            return (
              <pattern key={k} id={id} width={0.25} height={0.25} patternUnits="userSpaceOnUse">
                <rect width={0.125} height={0.25} fill={ink} opacity={0.12} />
                <rect width={0.25} height={0.125} fill={ink} opacity={0.12} />
              </pattern>
            );
          case "stripes":
            return (
              <pattern key={k} id={id} width={0.2} height={0.2} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width={0.06} height={0.2} fill={ink} opacity={0.2} />
              </pattern>
            );
          case "hearts":
            return (
              <pattern key={k} id={id} width={0.33} height={0.33} patternUnits="userSpaceOnUse">
                <path
                  d="M0.1,0.14 C0.06,0.1 0.07,0.06 0.1,0.075 C0.13,0.06 0.14,0.1 0.1,0.14Z M0.26,0.3 C0.22,0.26 0.23,0.22 0.26,0.235 C0.29,0.22 0.3,0.26 0.26,0.3Z"
                  fill={ink}
                  opacity={0.32}
                />
              </pattern>
            );
          default:
            return (
              <pattern key={k} id={id} width={0.33} height={0.33} patternUnits="userSpaceOnUse">
                <rect y={0.13} width={0.33} height={0.035} fill={ink} opacity={0.22} />
                <rect x={0.13} width={0.035} height={0.33} fill={ink} opacity={0.22} />
                <rect y={0.27} width={0.33} height={0.015} fill={ink} opacity={0.18} />
              </pattern>
            );
        }
      })}
    </defs>
  );
}

const Quilt = memo(function Quilt({ n, regions, colors, uid }: { n: number; regions: number[]; colors: number[]; uid: string }) {
  const parts = useMemo(() => {
    const cells: ReactNode[] = [];
    const seams: string[] = [];
    const stitches: string[] = [];
    const grid: string[] = [];
    const inset = 0.11;
    const at = (r: number, c: number) => (r < 0 || r >= n || c < 0 || c >= n ? -1 : regions[r * n + c]!);
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) {
        const g = regions[r * n + c]!;
        const slot = colors[g] ?? 0;
        cells.push(<rect key={`b${r}-${c}`} x={c} y={r} width={1.01} height={1.01} fill={FABRICS[slot]!.bg} />);
        cells.push(<rect key={`t${r}-${c}`} x={c} y={r} width={1.01} height={1.01} fill={`url(#${uid}-tx${slot})`} />);
        const top = at(r - 1, c) !== g;
        const bottom = at(r + 1, c) !== g;
        const left = at(r, c - 1) !== g;
        const right = at(r, c + 1) !== g;
        if (top) seams.push(`M${c},${r}h1`);
        if (left) seams.push(`M${c},${r}v1`);
        if (r === n - 1) seams.push(`M${c},${r + 1}h1`);
        if (c === n - 1) seams.push(`M${c + 1},${r}v1`);
        if (!bottom && r < n - 1) grid.push(`M${c + 0.18},${r + 1}h0.64`);
        if (!right && c < n - 1) grid.push(`M${c + 1},${r + 0.18}v0.64`);
        // inner stitches, trimmed at corners so L-shapes join neatly
        if (top) stitches.push(`M${c + (left ? inset : 0)},${r + inset}H${c + 1 - (right ? inset : 0)}`);
        if (bottom) stitches.push(`M${c + (left ? inset : 0)},${r + 1 - inset}H${c + 1 - (right ? inset : 0)}`);
        if (left) stitches.push(`M${c + inset},${r + (top ? inset : 0)}V${r + 1 - (bottom ? inset : 0)}`);
        if (right) stitches.push(`M${c + 1 - inset},${r + (top ? inset : 0)}V${r + 1 - (bottom ? inset : 0)}`);
      }
    return { cells, seams: seams.join(""), stitches: stitches.join(""), grid: grid.join("") };
  }, [n, regions, colors, uid]);

  return (
    <svg className="quilt" viewBox={`-0.04 -0.04 ${n + 0.08} ${n + 0.08}`} preserveAspectRatio="none" aria-hidden="true">
      <TextureDefs uid={uid} />
      {parts.cells}
      <path d={parts.grid} stroke="#4a3328" strokeOpacity={0.14} strokeWidth={0.02} strokeDasharray="0.05 0.05" fill="none" />
      <path d={parts.stitches} stroke="#fffaf2" strokeOpacity={0.9} strokeWidth={0.035} strokeDasharray="0.085 0.065" strokeLinecap="round" fill="none" />
      <path d={parts.seams} stroke="#4a3328" strokeOpacity={0.62} strokeWidth={0.07} strokeLinecap="square" fill="none" />
    </svg>
  );
});

export interface BoardProps {
  n: number;
  regions: number[];
  colors: number[];
  marks: Mark[];
  catFor: (patch: number) => CatStyle;
  /** cells to glow (hint focus) */
  focus?: Set<number>;
  /** cells to pulse (hint target) */
  target?: Set<number>;
  wrong?: number | null;
  /** cell indices that were just auto-crossed, for a soft fade-in */
  fresh?: Set<number>;
  won?: boolean;
  interactive?: boolean;
  onDown?: (cell: number) => void;
  onEnter?: (cell: number) => void;
  onUp?: () => void;
  uid?: string;
  className?: string;
}

export function Board(p: BoardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef(-1);
  const down = useRef(false);
  const uid = p.uid ?? "q";

  const cellAt = (e: RPointerEvent) => {
    const el = ref.current;
    if (!el) return -1;
    const b = el.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width;
    const y = (e.clientY - b.top) / b.height;
    if (x < 0 || y < 0 || x >= 1 || y >= 1) return -1;
    return Math.floor(y * p.n) * p.n + Math.floor(x * p.n);
  };

  const handlers = p.interactive
    ? {
        onPointerDown: (e: RPointerEvent) => {
          const c = cellAt(e);
          if (c < 0) return;
          (e.target as Element).releasePointerCapture?.(e.pointerId);
          down.current = true;
          last.current = c;
          p.onDown?.(c);
        },
        onPointerMove: (e: RPointerEvent) => {
          if (!down.current) return;
          const c = cellAt(e);
          if (c < 0 || c === last.current) return;
          last.current = c;
          p.onEnter?.(c);
        },
        onPointerUp: () => {
          down.current = false;
          p.onUp?.();
        },
        onPointerCancel: () => {
          down.current = false;
          p.onUp?.();
        },
        onPointerLeave: () => {
          if (down.current) {
            down.current = false;
            p.onUp?.();
          }
        },
      }
    : {};

  return (
    <div
      ref={ref}
      className={`board ${p.won ? "won" : ""} ${p.className ?? ""}`}
      style={{ ["--n" as string]: p.n }}
      {...handlers}
      role={p.interactive ? "grid" : undefined}
      aria-label={p.interactive ? `${p.n} 乘 ${p.n} 拼布棋盤` : undefined}
    >
      <Quilt n={p.n} regions={p.regions} colors={p.colors} uid={uid} />
      <div className="cells">
        {p.marks.map((m, i) => {
          const cls = [
            "cell",
            p.focus?.has(i) ? "focus" : "",
            p.target?.has(i) ? "target" : "",
            p.wrong === i ? "wrong" : "",
          ].join(" ");
          return (
            <div key={i} className={cls}>
              {m === CROSS && (
                <svg className={`x ${p.fresh?.has(i) ? "fresh" : ""}`} viewBox="0 0 10 10" aria-hidden="true">
                  <path d="M2.6 2.6l4.8 4.8M7.4 2.6L2.6 7.4" />
                </svg>
              )}
              {m === CAT && (
                <div className="token" style={{ animationDelay: p.won ? `${(i % p.n) * 60}ms` : undefined }}>
                  <CatArt cat={p.catFor(p.regions[i]!)} blink />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
