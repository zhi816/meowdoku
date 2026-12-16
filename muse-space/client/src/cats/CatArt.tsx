/**
 * Hand-drawn doodle animals. Every piece in Purrquilt is drawn with a thick
 * ink outline broken into strokes, flat fills, dot eyes and a tiny mouth.
 *
 * `variant="bust"` (viewBox 100×100) is the head alone, used on the board.
 * `variant="full"` (viewBox 120×100) shows the whole animal in a pose from
 * the pose system (see poses.tsx).
 */
import { useId } from "react";
import type { CatStyle, Expr } from "./types";
import { BREAKS, HeadDoodle, head } from "./draw";
import { Figure } from "./poses";

export { INK, shade, luminance, EXPR_NAMES } from "./draw";

interface CatArtProps {
  cat: CatStyle;
  variant?: "bust" | "full";
  size?: number | string;
  className?: string;
  /** subtle idle blinking */
  blink?: boolean;
  title?: string;
  /** face to show instead of the style's own */
  expr?: Expr;
  /** pose to show instead of the style's favourite (full only) */
  pose?: string;
  /** comic effects like zzz and sweat drops (full only) */
  fx?: boolean;
}

export function CatArt({ cat: s, variant = "bust", size = "100%", className, blink, title, expr, pose, fx = true }: CatArtProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const full = variant === "full";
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
      {full ? (
        <Figure s={s} pose={pose ?? s.pose} expr={expr} uid={uid} sw={3.2} fx={fx} />
      ) : (
        <HeadDoodle s={s} g={head(s, 50, 30, 1.3)} sw={3.9} expr={expr ?? "normal"} blink={blink} uid={uid} breaks={BREAKS[s.name.length % BREAKS.length]} />
      )}
    </svg>
  );
}
