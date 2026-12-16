import { useId } from "react";
import type { CatStyle } from "../../server/src/actions";

export type { CatStyle };

export const DEFAULT_CAT: CatStyle = {
  name: "小麻糬",
  preset: "mochi",
  fur: "#fff4e0",
  belly: "#ffffff",
  pattern: "tabby",
  patternColor: "#f2a65a",
  eyeColor: "#5b3a29",
  eyeStyle: "round",
  accessory: "bow",
  accessoryColor: "#ff7ba9",
  mouth: "omega",
  maturity: 15,
  blush: true,
  lashes: false,
};

export interface CatPreset {
  id: string;
  label: string;
  vibe: string;
  style: CatStyle;
}

const base = DEFAULT_CAT;
export const CAT_PRESETS: CatPreset[] = [
  {
    id: "mochi",
    label: "奶貓小麻糬",
    vibe: "軟萌寶寶",
    style: { ...base },
  },
  {
    id: "princess",
    label: "甜心公主",
    vibe: "粉紅皇冠",
    style: {
      ...base, name: "甜心公主", preset: "princess", fur: "#fff0f5", belly: "#ffffff",
      pattern: "hearts", patternColor: "#ffb3c8", eyeColor: "#8a4b6e", eyeStyle: "round",
      accessory: "crown", accessoryColor: "#f6c453", mouth: "omega", maturity: 25,
      blush: true, lashes: true,
    },
  },
  {
    id: "strawberry",
    label: "草莓大福",
    vibe: "甜甜花花",
    style: {
      ...base, name: "草莓大福", preset: "strawberry", fur: "#ffd6e0", belly: "#fff7f9",
      pattern: "tuxedo", patternColor: "#ff8fab", eyeColor: "#7a2e4a", eyeStyle: "happy",
      accessory: "flower", accessoryColor: "#ff5d7a", mouth: "open", maturity: 10,
      blush: true, lashes: false,
    },
  },
  {
    id: "soda",
    label: "橘子汽水",
    vibe: "元氣虎斑",
    style: {
      ...base, name: "橘子汽水", preset: "soda", fur: "#ffb26b", belly: "#fff1de",
      pattern: "tabby", patternColor: "#e07b2a", eyeColor: "#3f6212", eyeStyle: "round",
      accessory: "bell", accessoryColor: "#e63946", mouth: "fang", maturity: 40,
      blush: true, lashes: false,
    },
  },
  {
    id: "galaxy",
    label: "夢幻星空",
    vibe: "星星眼",
    style: {
      ...base, name: "夢幻星空", preset: "galaxy", fur: "#cdb4f0", belly: "#efe6ff",
      pattern: "stars", patternColor: "#7c5cbf", eyeColor: "#f6c453", eyeStyle: "star",
      accessory: "ribbon", accessoryColor: "#8e6cc8", mouth: "smile", maturity: 35,
      blush: true, lashes: true,
    },
  },
  {
    id: "calico",
    label: "三花小姐",
    vibe: "溫柔鄰家",
    style: {
      ...base, name: "三花小姐", preset: "calico", fur: "#fff8ee", belly: "#ffffff",
      pattern: "calico", patternColor: "#e07b2a", eyeColor: "#5b3a29", eyeStyle: "round",
      accessory: "ribbon", accessoryColor: "#e63946", mouth: "smile", maturity: 55,
      blush: true, lashes: true,
    },
  },
  {
    id: "butler",
    label: "賓士管家",
    vibe: "禮貌紳士",
    style: {
      ...base, name: "賓士管家", preset: "butler", fur: "#3a3444", belly: "#ffffff",
      pattern: "tuxedo", patternColor: "#241f2e", eyeColor: "#7fb069", eyeStyle: "almond",
      accessory: "bowtie", accessoryColor: "#c1121f", mouth: "smile", maturity: 75,
      blush: false, lashes: false,
    },
  },
  {
    id: "cool",
    label: "酷帥墨鏡",
    vibe: "高冷潮貓",
    style: {
      ...base, name: "酷帥墨鏡", preset: "cool", fur: "#9aa5b1", belly: "#e8edf2",
      pattern: "tabby", patternColor: "#5f6b7a", eyeColor: "#22303c", eyeStyle: "almond",
      accessory: "sunglasses", accessoryColor: "#241f2e", mouth: "smirk", maturity: 80,
      blush: false, lashes: false,
    },
  },
  {
    id: "lady",
    label: "優雅貴婦",
    vibe: "珍珠與睫毛",
    style: {
      ...base, name: "優雅貴婦", preset: "lady", fur: "#f5efe6", belly: "#ffffff",
      pattern: "solid", patternColor: "#d8c7ae", eyeColor: "#6b4f2a", eyeStyle: "almond",
      accessory: "pearl", accessoryColor: "#e8b84b", mouth: "smile", maturity: 90,
      blush: true, lashes: true,
    },
  },
  {
    id: "gentleman",
    label: "紳士黑貓",
    vibe: "金領結",
    style: {
      ...base, name: "紳士黑貓", preset: "gentleman", fur: "#2e2a38", belly: "#4a4358",
      pattern: "solid", patternColor: "#1d1a26", eyeColor: "#f6c453", eyeStyle: "almond",
      accessory: "bowtie", accessoryColor: "#e8b84b", mouth: "smirk", maturity: 88,
      blush: false, lashes: false,
    },
  },
  {
    id: "jazz",
    label: "復古爵士",
    vibe: "貝雷帽眼鏡",
    style: {
      ...base, name: "復古爵士", preset: "jazz", fur: "#c89b6d", belly: "#f3e2c7",
      pattern: "tabby", patternColor: "#8a5a33", eyeColor: "#3f2a18", eyeStyle: "sleepy",
      accessory: "beret", accessoryColor: "#7f1d3a", mouth: "smirk", maturity: 95,
      blush: false, lashes: false,
    },
  },
  {
    id: "queen",
    label: "暹羅女王",
    vibe: "高貴重點色",
    style: {
      ...base, name: "暹羅女王", preset: "queen", fur: "#f3e6d3", belly: "#fbf3e4",
      pattern: "point", patternColor: "#5b4036", eyeColor: "#3a86ff", eyeStyle: "almond",
      accessory: "crown", accessoryColor: "#e8b84b", mouth: "smile", maturity: 100,
      blush: false, lashes: true,
    },
  },
];

function shade(hex: string, amt: number): string {
  const num = parseInt(hex.slice(1), 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, v));
  const r = clamp((num >> 16) + amt);
  const g = clamp(((num >> 8) & 0xff) + amt);
  const b = clamp((num & 0xff) + amt);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

function starPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(" ");
}

function heartPath(cx: number, cy: number, s: number): string {
  return `M ${cx} ${cy + s * 0.9} C ${cx - s * 1.4} ${cy} ${cx - s * 0.7} ${cy - s} ${cx} ${cy - s * 0.35} C ${cx + s * 0.7} ${cy - s} ${cx + s * 1.4} ${cy} ${cx} ${cy + s * 0.9} Z`;
}

/**
 * Parametric cat portrait. `maturity` morphs baby-cute (round face, huge
 * eyes, blush) into mature-elegant (narrower face, almond eyes, tall ears).
 */
export function CatFace({
  style,
  className,
  title,
}: {
  style: CatStyle;
  className?: string;
  title?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const m = style.maturity / 100;
  const headRx = 42 - m * 6;
  const headRy = 37 - m * 3;
  const headCy = 63;
  const eyeDx = 19 - m * 2;
  const eyeY = 62;
  const earTipY = 30 - m * 17;
  const dark = shade(style.fur, -70);
  const line = "#4a3049";
  const clipId = `head-${uid}`;

  const ear = (side: 1 | -1) => {
    const cx = 60 + side * (headRx - 12);
    const tipX = cx + side * 2;
    const outerX = 60 + side * (headRx + 2);
    const innerX = 60 + side * 8;
    const fill = style.pattern === "point" ? style.patternColor : style.fur;
    return (
      <g key={side}>
        <path
          d={`M ${outerX} ${headCy - 12} Q ${outerX - side * 2} ${earTipY + 6} ${tipX} ${earTipY} Q ${innerX + side * 6} ${earTipY + 12} ${innerX} ${headCy - headRy + 8} Z`}
          fill={fill}
          stroke={shade(fill, -28)}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d={`M ${outerX - side * 7} ${headCy - 16} Q ${cx} ${earTipY + 10} ${cx + side * 1} ${earTipY + 7} Q ${innerX + side * 8} ${earTipY + 16} ${innerX + side * 6} ${headCy - headRy + 14} Z`}
          fill="#ffb3c8"
          opacity="0.85"
        />
      </g>
    );
  };

  const patternLayer = () => {
    const pc = style.patternColor;
    switch (style.pattern) {
      case "tabby":
        return (
          <g stroke={pc} strokeWidth="4.5" strokeLinecap="round" opacity="0.55" fill="none">
            <path d="M 48 30 L 49 42" />
            <path d="M 60 27 L 60 40" />
            <path d="M 72 30 L 71 42" />
            <path d="M 22 66 L 33 68" />
            <path d="M 23 76 L 34 75" />
            <path d="M 98 66 L 87 68" />
            <path d="M 97 76 L 86 75" />
          </g>
        );
      case "tuxedo":
        return (
          <g fill={style.belly}>
            <path d="M 52 28 Q 60 52 60 72 Q 60 52 68 28 Q 60 22 52 28 Z" opacity="0.95" />
            <ellipse cx="60" cy="88" rx="27" ry="20" />
          </g>
        );
      case "calico":
        return (
          <g>
            <circle cx="30" cy="42" r="17" fill={pc} opacity="0.9" />
            <circle cx="90" cy="72" r="15" fill={shade(pc, -55)} opacity="0.85" />
            <circle cx="82" cy="34" r="12" fill={pc} opacity="0.75" />
            <circle cx="38" cy="88" r="11" fill={shade(pc, -55)} opacity="0.7" />
          </g>
        );
      case "point":
        return (
          <g fill={pc}>
            <ellipse cx="60" cy="34" rx="26" ry="13" opacity="0.9" />
            <ellipse cx="60" cy="83" rx="21" ry="15" opacity="0.88" />
          </g>
        );
      case "stars":
        return (
          <g fill={pc} opacity="0.8">
            {[
              [34, 40, 6],
              [86, 38, 5],
              [60, 30, 4.5],
              [26, 70, 4.5],
              [94, 68, 5.5],
              [44, 92, 4],
              [78, 92, 4.5],
            ].map(([x, y, r], i) => (
              <polygon key={i} points={starPoints(x as number, y as number, r as number)} />
            ))}
          </g>
        );
      case "hearts":
        return (
          <g fill={pc} opacity="0.85">
            {[
              [34, 42, 6],
              [87, 40, 5],
              [60, 31, 4.5],
              [27, 72, 4.5],
              [93, 70, 5],
            ].map(([x, y, s], i) => (
              <path key={i} d={heartPath(x as number, y as number, s as number)} />
            ))}
          </g>
        );
      default:
        return null;
    }
  };

  const eye = (side: 1 | -1) => {
    const cx = 60 + side * eyeDx;
    const winked = style.eyeStyle === "wink" && side === 1;
    if (style.eyeStyle === "happy" || winked) {
      return (
        <path
          key={side}
          d={`M ${cx - 7} ${eyeY + 2} Q ${cx} ${eyeY - 7} ${cx + 7} ${eyeY + 2}`}
          fill="none"
          stroke={line}
          strokeWidth="3.6"
          strokeLinecap="round"
        />
      );
    }
    if (style.eyeStyle === "sleepy") {
      return (
        <g key={side} stroke={line} strokeWidth="3.4" strokeLinecap="round" fill="none">
          <path d={`M ${cx - 7} ${eyeY - 2} Q ${cx} ${eyeY + 5} ${cx + 7} ${eyeY - 2}`} />
          <path d={`M ${cx - 5} ${eyeY + 3} L ${cx - 7} ${eyeY + 7}`} strokeWidth="2.4" />
          <path d={`M ${cx + 5} ${eyeY + 3} L ${cx + 7} ${eyeY + 7}`} strokeWidth="2.4" />
        </g>
      );
    }
    if (style.eyeStyle === "star") {
      return (
        <polygon
          key={side}
          points={starPoints(cx, eyeY, 8.5)}
          fill={style.eyeColor}
          stroke={shade(style.eyeColor, -60)}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      );
    }
    const almond = style.eyeStyle === "almond";
    const rx = almond ? 8.5 : 7.6 - m * 1.8;
    const ry = almond ? 5.6 - m * 0.8 : 8.6 - m * 2.4;
    return (
      <g key={side}>
        <ellipse cx={cx} cy={eyeY} rx={rx} ry={ry} fill="#ffffff" />
        <ellipse cx={cx} cy={eyeY} rx={rx * 0.78} ry={ry * 0.92} fill={style.eyeColor} />
        <ellipse
          cx={cx}
          cy={eyeY}
          rx={almond ? 1.7 : rx * 0.42}
          ry={ry * 0.62}
          fill="#241a26"
        />
        <circle cx={cx - rx * 0.3} cy={eyeY - ry * 0.38} r={2.1 - m * 0.5} fill="#ffffff" />
        <circle cx={cx + rx * 0.32} cy={eyeY + ry * 0.34} r="1.1" fill="#ffffff" opacity="0.9" />
        <path
          d={`M ${cx - rx} ${eyeY - ry * 0.35} Q ${cx} ${eyeY - ry - 2.4} ${cx + rx} ${eyeY - ry * 0.35}`}
          fill="none"
          stroke={line}
          strokeWidth={almond ? 2.8 : 2.2}
          strokeLinecap="round"
        />
        {style.lashes && (
          <g stroke={line} strokeWidth="2.2" strokeLinecap="round">
            <path d={`M ${cx + side * rx * 0.85} ${eyeY - ry * 0.55} L ${cx + side * (rx + 3.6)} ${eyeY - ry - 1.6}`} />
            <path d={`M ${cx + side * rx * 0.55} ${eyeY - ry * 0.85} L ${cx + side * (rx + 1.4)} ${eyeY - ry - 3.4}`} />
          </g>
        )}
      </g>
    );
  };

  const mouth = () => {
    const y = 79;
    switch (style.mouth) {
      case "omega":
        return (
          <path
            d={`M 50 ${y} Q 55 ${y + 5.5} 60 ${y} Q 65 ${y + 5.5} 70 ${y}`}
            fill="none" stroke={line} strokeWidth="2.6" strokeLinecap="round"
          />
        );
      case "smirk":
        return (
          <path
            d={`M 52 ${y + 1} Q 62 ${y + 6} 70 ${y - 2}`}
            fill="none" stroke={line} strokeWidth="2.6" strokeLinecap="round"
          />
        );
      case "open":
        return (
          <g>
            <ellipse cx="60" cy={y + 3} rx="6.5" ry="5.5" fill="#8a3b4f" />
            <ellipse cx="60" cy={y + 6} rx="4" ry="2.8" fill="#ff9eb5" />
          </g>
        );
      case "fang":
        return (
          <g>
            <path
              d={`M 50 ${y} Q 60 ${y + 7} 70 ${y}`}
              fill="none" stroke={line} strokeWidth="2.6" strokeLinecap="round"
            />
            <polygon points="54,80.5 58,80.5 56,86" fill="#ffffff" stroke={line} strokeWidth="1" />
          </g>
        );
      default:
        return (
          <path
            d={`M 51 ${y} Q 60 ${y + 6.5} 69 ${y}`}
            fill="none" stroke={line} strokeWidth="2.6" strokeLinecap="round"
          />
        );
    }
  };

  const accessory = () => {
    const ac = style.accessoryColor;
    switch (style.accessory) {
      case "bow":
      case "ribbon": {
        const long = style.accessory === "ribbon";
        return (
          <g transform="translate(90 27) rotate(14)">
            <ellipse cx="-11" cy="0" rx="12" ry="8" fill={ac} stroke={shade(ac, -35)} strokeWidth="1.8" transform="rotate(-24)" />
            <ellipse cx="11" cy="0" rx="12" ry="8" fill={ac} stroke={shade(ac, -35)} strokeWidth="1.8" transform="rotate(24)" />
            {long && (
              <>
                <path d="M -4 5 L -9 24 L -2 20 L 1 25 L 2 6 Z" fill={shade(ac, -12)} />
                <path d="M 4 5 L 9 24 L 2 20 L -1 25 L -2 6 Z" fill={shade(ac, -12)} opacity="0.85" />
              </>
            )}
            <circle cx="0" cy="0" r="5" fill={shade(ac, -25)} />
            <circle cx="-11" cy="-2" r="1.8" fill="#ffffff" opacity="0.75" />
            <circle cx="11" cy="-2" r="1.8" fill="#ffffff" opacity="0.75" />
          </g>
        );
      }
      case "crown":
        return (
          <g transform="translate(60 16) rotate(-7)">
            <polygon
              points="-17,10 -19,-8 -8,2 0,-13 8,2 19,-8 17,10"
              fill={ac} stroke={shade(ac, -55)} strokeWidth="2" strokeLinejoin="round"
            />
            <rect x="-17" y="8" width="34" height="6" rx="3" fill={shade(ac, -25)} />
            <circle cx="-9" cy="11" r="2.6" fill="#ff5d7a" />
            <circle cx="0" cy="11" r="2.6" fill="#3a86ff" />
            <circle cx="9" cy="11" r="2.6" fill="#7fb069" />
            <circle cx="0" cy="-13" r="3" fill={ac} stroke={shade(ac, -55)} strokeWidth="1.4" />
          </g>
        );
      case "beret":
        return (
          <g transform="translate(58 24) rotate(-9)">
            <ellipse cx="0" cy="0" rx="30" ry="11" fill={ac} stroke={shade(ac, -35)} strokeWidth="2" />
            <rect x="-2" y="-15" width="4" height="7" rx="2" fill={shade(ac, -35)} />
            <ellipse cx="-8" cy="-3" rx="14" ry="4.5" fill="#ffffff" opacity="0.16" />
          </g>
        );
      case "flower":
        return (
          <g transform="translate(91 30)">
            {[0, 72, 144, 216, 288].map((deg) => (
              <circle
                key={deg}
                cx={8.5 * Math.cos((deg * Math.PI) / 180)}
                cy={8.5 * Math.sin((deg * Math.PI) / 180)}
                r="7"
                fill={ac}
                stroke={shade(ac, -30)}
                strokeWidth="1.4"
              />
            ))}
            <circle cx="0" cy="0" r="5.5" fill="#ffd166" stroke="#e0a83c" strokeWidth="1.4" />
          </g>
        );
      case "glasses":
        return (
          <g fill="none" stroke={ac} strokeWidth="3.2">
            <circle cx={60 - eyeDx} cy={eyeY} r="13.5" fill="#ffffff" fillOpacity="0.1" />
            <circle cx={60 + eyeDx} cy={eyeY} r="13.5" fill="#ffffff" fillOpacity="0.1" />
            <path d={`M ${60 - eyeDx + 13.5} ${eyeY - 3} Q 60 ${eyeY - 8} ${60 + eyeDx - 13.5} ${eyeY - 3}`} />
            <path d={`M ${60 - eyeDx - 13.5} ${eyeY - 4} L ${60 - headRx - 2} ${eyeY - 10}`} />
            <path d={`M ${60 + eyeDx + 13.5} ${eyeY - 4} L ${60 + headRx + 2} ${eyeY - 10}`} />
          </g>
        );
      case "sunglasses":
        return (
          <g>
            <path
              d={`M ${60 - eyeDx - 15} ${eyeY - 9} h 30 v 8 q 0 12 -15 12 q -15 0 -15 -12 Z`}
              fill={ac} opacity="0.95"
            />
            <path
              d={`M ${60 + eyeDx - 15} ${eyeY - 9} h 30 v 8 q 0 12 -15 12 q -15 0 -15 -12 Z`}
              fill={ac} opacity="0.95"
            />
            <rect x={60 - eyeDx + 13} y={eyeY - 8} width={eyeDx * 2 - 26} height="4.5" rx="2" fill={ac} />
            <path d={`M ${60 - eyeDx - 10} ${eyeY + 6} L ${60 - eyeDx + 2} ${eyeY - 7}`} stroke="#ffffff" strokeWidth="3.4" opacity="0.4" strokeLinecap="round" />
            <path d={`M ${60 + eyeDx - 10} ${eyeY + 6} L ${60 + eyeDx + 2} ${eyeY - 7}`} stroke="#ffffff" strokeWidth="3.4" opacity="0.4" strokeLinecap="round" />
          </g>
        );
      case "pearl":
        return (
          <g>
            {Array.from({ length: 9 }, (_, i) => {
              const t = i / 8;
              const x = 34 + t * 52;
              const y = 99 + Math.sin(t * Math.PI) * 9;
              return (
                <circle
                  key={i} cx={x} cy={y} r={i === 4 ? 4.6 : 3.6}
                  fill={i === 4 ? ac : "#fff7ea"}
                  stroke={i === 4 ? shade(ac, -45) : "#d9c9a8"}
                  strokeWidth="1.2"
                />
              );
            })}
          </g>
        );
      case "bell":
        return (
          <g>
            <path d="M 33 96 Q 60 112 87 96 L 87 104 Q 60 120 33 104 Z" fill={ac} />
            <circle cx="60" cy="110" r="7" fill="#f6c453" stroke="#c9932b" strokeWidth="1.8" />
            <path d="M 54.5 112.5 Q 60 115 65.5 112.5" fill="none" stroke="#c9932b" strokeWidth="1.8" />
            <circle cx="60" cy="108" r="1.8" fill="#c9932b" />
          </g>
        );
      case "bowtie":
        return (
          <g transform="translate(60 104)">
            <polygon points="0,0 -19,-9 -19,9" fill={ac} stroke={shade(ac, -35)} strokeWidth="1.8" strokeLinejoin="round" />
            <polygon points="0,0 19,-9 19,9" fill={ac} stroke={shade(ac, -35)} strokeWidth="1.8" strokeLinejoin="round" />
            <rect x="-5" y="-5.5" width="10" height="11" rx="3.5" fill={shade(ac, -28)} />
          </g>
        );
      default:
        return null;
    }
  };

  const whiskerLen = 15 + m * 7;
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label={title ?? style.name}
    >
      <defs>
        <clipPath id={clipId}>
          <ellipse cx="60" cy={headCy} rx={headRx} ry={headRy} />
        </clipPath>
      </defs>
      {/* shoulders / chest */}
      <ellipse cx="60" cy="124" rx={36 - m * 4} ry="26" fill={shade(style.fur, -14)} />
      <ellipse cx="60" cy="118" rx="17" ry="15" fill={style.belly} opacity="0.85" />
      {ear(-1)}
      {ear(1)}
      <ellipse
        cx="60"
        cy={headCy}
        rx={headRx}
        ry={headRy}
        fill={style.fur}
        stroke={shade(style.fur, -30)}
        strokeWidth="2"
      />
      <g clipPath={`url(#${clipId})`}>
        {patternLayer()}
        {style.pattern !== "tuxedo" && style.pattern !== "point" && (
          <ellipse cx="60" cy="86" rx="23" ry="16" fill={style.belly} opacity="0.55" />
        )}
      </g>
      {style.blush && (
        <g fill="#ff9eb5" opacity={0.75 - m * 0.35}>
          <ellipse cx={60 - headRx + 11} cy="76" rx={7.5 - m * 2} ry="4.2" />
          <ellipse cx={60 + headRx - 11} cy="76" rx={7.5 - m * 2} ry="4.2" />
        </g>
      )}
      {/* whiskers */}
      <g stroke={dark} strokeWidth="1.7" strokeLinecap="round" opacity="0.45">
        <path d={`M ${60 - headRx + 6} 74 L ${60 - headRx - whiskerLen + 14} 70`} />
        <path d={`M ${60 - headRx + 6} 80 L ${60 - headRx - whiskerLen + 15} 83`} />
        <path d={`M ${60 + headRx - 6} 74 L ${60 + headRx + whiskerLen - 14} 70`} />
        <path d={`M ${60 + headRx - 6} 80 L ${60 + headRx + whiskerLen - 15} 83`} />
      </g>
      {eye(-1)}
      {eye(1)}
      <path
        d="M 55.5 73.5 Q 60 71 64.5 73.5 Q 63 78.5 60 79 Q 57 78.5 55.5 73.5 Z"
        fill="#ff8fab"
        stroke="#e56b8c"
        strokeWidth="1.2"
      />
      {mouth()}
      {accessory()}
    </svg>
  );
}
