/** Soft synthesized sound effects (no audio files) and haptic taps. */
import { getState } from "./state/store";

let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  if (!getState().settings.sound) return null;
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, dur: number, opts: { type?: OscillatorType; gain?: number; slide?: number; delay?: number } = {}) {
  const a = ac();
  if (!a) return;
  const t0 = a.currentTime + (opts.delay ?? 0);
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = opts.type ?? "sine";
  o.frequency.setValueAtTime(freq, t0);
  if (opts.slide) o.frequency.exponentialRampToValueAtTime(freq * opts.slide, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(opts.gain ?? 0.12, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

export const sfx = {
  tap() {
    tone(520, 0.06, { type: "triangle", gain: 0.05 });
  },
  cross() {
    tone(380, 0.05, { type: "triangle", gain: 0.045, slide: 0.8 });
  },
  cat() {
    // little "mew": rising then falling chirp
    tone(660, 0.09, { type: "sine", gain: 0.12, slide: 1.5 });
    tone(990, 0.14, { type: "sine", gain: 0.09, slide: 0.7, delay: 0.08 });
  },
  wrong() {
    tone(240, 0.18, { type: "square", gain: 0.05, slide: 0.6 });
  },
  hint() {
    tone(880, 0.08, { gain: 0.06 });
    tone(1320, 0.12, { gain: 0.05, delay: 0.07 });
  },
  win() {
    [523, 659, 784, 1047].forEach((fq, i) => tone(fq, 0.22, { type: "triangle", gain: 0.09, delay: i * 0.09 }));
  },
  lose() {
    [392, 330, 262].forEach((fq, i) => tone(fq, 0.25, { type: "triangle", gain: 0.07, delay: i * 0.12 }));
  },
};

export function buzz(pattern: number | number[] = 8) {
  if (!getState().settings.haptics) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* unsupported */
  }
}
