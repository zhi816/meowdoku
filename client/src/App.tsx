import {
useCallback,
useEffect,
useMemo,
useRef,
useState,
type PointerEvent as ReactPointerEvent,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { OneScreen, SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import {
CalendarDays,
Check,
Crown,
Eraser,
Heart,
HelpCircle,
Lightbulb,
Lock,
PawPrint,
RotateCcw,
Shuffle,
Sparkles,
Star,
Timer,
Trophy,
Undo2,
Volume2,
VolumeX,
X,
} from "lucide-react";
import type { Actions } from "../../server/src/actions";
import { api } from "./api";
import { CatFace, CAT_PRESETS, DEFAULT_CAT, type CatStyle } from "./Cat";
import {
generatePuzzle,
levelSize,
REGION_PALETTE,
TOTAL_LEVELS,
type Puzzle,
} from "./puzzle";

const FIELDS = actionFields<typeof Actions>();

type View = "game" | "levels" | "customize";
type Tool = "auto" | "mark" | "cat";
type Mode =
  | { kind: "level"; level: number }
  | { kind: "daily" }
  | { kind: "free"; size: number; nonce: number };

interface ProgressRow {
  key: string;
  stars: number;
  bestSeconds: number | null;
  completions: number;
}

function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function modePuzzle(mode: Mode): { puzzle: Puzzle; title: string; recordKey: string | null } {
  if (mode.kind === "level") {
    const size = levelSize(mode.level);
    return {
      puzzle: generatePuzzle(size, `level-${mode.level}`),
      title: `主線第 ${mode.level} 關`,
      recordKey: `level-${mode.level}`,
    };
  }
  if (mode.kind === "daily") {
    const key = todayKey();
    const size = new Date().getDay() === 0 ? 9 : 8;
    return {
      puzzle: generatePuzzle(size, `daily-${key}`),
      title: `每日挑戰 ${key.slice(5).replace("-", "/")}`,
      recordKey: `daily-${key}`,
    };
  }
  return {
    puzzle: generatePuzzle(mode.size, `free-${mode.size}-${mode.nonce}`),
    title: `自由練習 ${mode.size}×${mode.size}`,
    recordKey: null,
  };
}

/* ---------------- tiny synth sounds ---------------- */
let audioCtx: AudioContext | null = null;
function tone(freqFrom: number, freqTo: number, dur: number, type: OscillatorType, gain = 0.08, delay = 0) {
  try {
    audioCtx ??= new AudioContext();
    const t0 = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(freqTo, 1), t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    /* sound is optional */
  }
}
const sfx = {
  mark: () => tone(520, 420, 0.07, "sine", 0.035),
  meow: () => {
    tone(720, 1150, 0.16, "sine", 0.07);
    tone(1150, 640, 0.22, "sine", 0.06, 0.13);
  },
  error: () => tone(220, 130, 0.28, "triangle", 0.09),
  win: () => {
    [660, 880, 990, 1320].forEach((f, i) => tone(f, f, 0.22, "sine", 0.07, i * 0.12));
    tone(880, 1400, 0.3, "sine", 0.06, 0.5);
  },
};

/* ---------------- App ---------------- */
export function App() {
  const queryClient = useQueryClient();
  const state = useQuery({ queryKey: ["state"], queryFn: () => api.getState({}) });
  const progress: ProgressRow[] = useMemo(() => state.data?.progress ?? [], [state.data]);
  const progressMap = useMemo(
    () => new Map(progress.map((p) => [p.key, p])),
    [progress],
  );

  const [view, setView] = useState<View>("game");
  const [showHelp, setShowHelp] = useState(false);
  const [mode, setMode] = useState<Mode>({ kind: "level", level: 1 });
  const interactedRef = useRef(false);

  const [catStyle, setCatStyle] = useState<CatStyle>(DEFAULT_CAT);
  const styleDirtyRef = useRef(false);
  const [saveError, setSaveError] = useState("");

  const [soundOn, setSoundOn] = useState(() => localStorage.getItem("meow-sound") !== "off");
  const [autoMark, setAutoMark] = useState(() => localStorage.getItem("meow-automark") !== "off");
  const [tool, setTool] = useState<Tool>(
    () => (localStorage.getItem("meow-tool") as Tool | null) ?? "auto",
  );

  // Adopt the saved cat + jump to the first unfinished level on first load.
  useEffect(() => {
    if (!state.data) return;
    if (state.data.catStyle && !styleDirtyRef.current) {
      setCatStyle(state.data.catStyle);
    }
    if (!interactedRef.current) {
      const done = new Set(state.data.progress.map((p) => p.key));
      let next = 1;
      while (next < TOTAL_LEVELS && done.has(`level-${next}`)) next++;
      setMode({ kind: "level", level: next });
    }
  }, [state.data]);

  const saveStyle = useMutation({
    mutationFn: (style: CatStyle) => api.saveCatStyle({ catStyle: style }),
    onError: () => setSaveError("造型儲存失敗，請檢查網路後再改一次。"),
    onSuccess: () => setSaveError(""),
  });
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const updateStyle = useCallback(
    (next: CatStyle) => {
      styleDirtyRef.current = true;
      setCatStyle(next);
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => saveStyle.mutate(next), 600);
    },
    [saveStyle],
  );

  const record = useMutation({
    mutationFn: (args: { key: string; stars: number; seconds: number }) =>
      api.recordResult(args),
    onSuccess: (data) => {
      queryClient.setQueryData(["state"], (old: typeof state.data) =>
        old ? { ...old, progress: data.progress } : old,
      );
    },
    onError: () => {},
  });

  const chooseMode = (m: Mode) => {
    interactedRef.current = true;
    setMode(m);
    setView("game");
  };

  const { puzzle, title, recordKey } = useMemo(() => modePuzzle(mode), [mode]);
  const dailyDone = progressMap.has(`daily-${todayKey()}`);
  const totalStars = progress
    .filter((p) => p.key.startsWith("level-"))
    .reduce((sum, p) => sum + p.stars, 0);
  const levelsDone = progress.filter((p) => p.key.startsWith("level-")).length;

  const nav = (
    <nav aria-label="主選單" className="flex items-center gap-1.5 px-3 pt-2">
      {(
        [
          ["game", "遊戲"],
          ["levels", "關卡"],
          ["customize", "貓咪造型"],
        ] as [View, string][]
      ).map(([v, label]) => (
        <button
          key={v}
          type="button"
          aria-pressed={view === v}
          onClick={() => setView(v)}
          className={`min-h-10 flex-1 rounded-full px-3 text-sm font-semibold transition-colors ${
            view === v
              ? "bg-[var(--accent)] text-[var(--on-accent)]"
              : "bg-[var(--surface)] text-[var(--dim)]"
          }`}
        >
          {label}
        </button>
      ))}
      <button
        type="button"
        aria-label="玩法說明"
        onClick={() => setShowHelp(true)}
        className="flex min-h-10 min-w-10 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--dim)]"
      >
        <HelpCircle size={20} />
      </button>
    </nav>
  );

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)]">
      {view === "game" ? (
        <OneScreen maxWidth="40rem">
          {nav}
          <div className="flex items-center gap-1.5 px-3 pt-2" role="group" aria-label="遊戲模式">
            <ModeChip
              active={mode.kind === "level"}
              onClick={() =>
                chooseMode({
                  kind: "level",
                  level: mode.kind === "level" ? mode.level : Math.min(levelsDone + 1, TOTAL_LEVELS),
                })
              }
              icon={<PawPrint size={15} />}
              label={mode.kind === "level" ? `主線 Lv.${mode.level}` : "主線"}
            />
            <ModeChip
              active={mode.kind === "daily"}
              onClick={() => chooseMode({ kind: "daily" })}
              icon={<CalendarDays size={15} />}
              label={dailyDone ? "每日 ✓" : "每日挑戰"}
            />
            <ModeChip
              active={mode.kind === "free"}
              onClick={() =>
                chooseMode({ kind: "free", size: 7, nonce: Date.now() })
              }
              icon={<Sparkles size={15} />}
              label="自由練習"
            />
            <button
              type="button"
              aria-label={soundOn ? "關閉音效" : "開啟音效"}
              aria-pressed={soundOn}
              onClick={() => {
                setSoundOn((v) => {
                  localStorage.setItem("meow-sound", v ? "off" : "on");
                  return !v;
                });
              }}
              className="ml-auto flex min-h-9 min-w-9 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--dim)]"
            >
              {soundOn ? <Volume2 size={17} /> : <VolumeX size={17} />}
            </button>
          </div>

          {mode.kind === "free" && (
            <div className="flex items-center gap-1.5 px-3 pt-2" role="group" aria-label="自由練習棋盤大小">
              <span className="text-xs text-[var(--dim)]">棋盤</span>
              {[5, 6, 7, 8, 9].map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={mode.size === s}
                  onClick={() => chooseMode({ kind: "free", size: s, nonce: Date.now() })}
                  className={`min-h-9 flex-1 rounded-full text-sm font-semibold ${
                    mode.size === s
                      ? "bg-[var(--accent)] text-[var(--on-accent)]"
                      : "bg-[var(--surface)] text-[var(--dim)]"
                  }`}
                >
                  {s}×{s}
                </button>
              ))}
            </div>
          )}

          <GameBoard
            key={`${puzzle.seed}-${mode.kind}`}
            puzzle={puzzle}
            title={title}
            catStyle={catStyle}
            soundOn={soundOn}
            autoMark={autoMark}
            tool={tool}
            onToolChange={(t) => {
              setTool(t);
              localStorage.setItem("meow-tool", t);
            }}
            onAutoMarkChange={(v) => {
              setAutoMark(v);
              localStorage.setItem("meow-automark", v ? "on" : "off");
            }}
            best={recordKey ? progressMap.get(recordKey) : undefined}
            onWin={(stars, seconds) => {
              // Stay on the win overlay; don't let the progress refresh
              // auto-advance to the next unfinished level.
              interactedRef.current = true;
              if (recordKey) record.mutate({ key: recordKey, stars, seconds });
            }}
            onNext={
              mode.kind === "level" && mode.level < TOTAL_LEVELS
                ? () => chooseMode({ kind: "level", level: mode.level + 1 })
                : mode.kind === "free"
                  ? () => chooseMode({ kind: "free", size: mode.size, nonce: Date.now() })
                  : () => setView("levels")
            }
            nextLabel={
              mode.kind === "level"
                ? mode.level < TOTAL_LEVELS
                  ? "下一關"
                  : "看關卡"
                : mode.kind === "free"
                  ? "再來一局"
                  : "看關卡"
            }
            onCustomize={() => setView("customize")}
          />
        </OneScreen>
      ) : (
        <>
          <SafeAreaTopScrim backgroundColor="var(--bg)" />
          <div className="mx-auto w-full max-w-2xl pb-safe">
            {nav}
            {view === "levels" ? (
              <LevelsView
                progressMap={progressMap}
                totalStars={totalStars}
                levelsDone={levelsDone}
                dailyDone={dailyDone}
                catStyle={catStyle}
                onPick={(level) => chooseMode({ kind: "level", level })}
                onDaily={() => chooseMode({ kind: "daily" })}
                onFree={(size) => chooseMode({ kind: "free", size, nonce: Date.now() })}
              />
            ) : (
              <CustomizeView
                style={catStyle}
                onChange={updateStyle}
                saveError={saveError}
                saving={saveStyle.isPending}
              />
            )}
          </div>
        </>
      )}
      {showHelp && <HelpModal onClose={() => setShowHelp(false)} catStyle={catStyle} />}
    </div>
  );
}

function ModeChip({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold ${
        active
          ? "bg-[var(--surface-2)] text-[var(--text)] ring-2 ring-[var(--accent)]"
          : "bg-[var(--surface)] text-[var(--dim)]"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

/* ---------------- Game board ---------------- */
const keyOf = (r: number, c: number) => `${r},${c}`;

function GameBoard({
  puzzle,
  title,
  catStyle,
  soundOn,
  autoMark,
  tool,
  onToolChange,
  onAutoMarkChange,
  best,
  onWin,
  onNext,
  nextLabel,
  onCustomize,
}: {
  puzzle: Puzzle;
  title: string;
  catStyle: CatStyle;
  soundOn: boolean;
  autoMark: boolean;
  tool: Tool;
  onToolChange: (t: Tool) => void;
  onAutoMarkChange: (v: boolean) => void;
  best?: ProgressRow;
  onWin: (stars: number, seconds: number) => void;
  onNext: () => void;
  nextLabel: string;
  onCustomize: () => void;
}) {
  const n = puzzle.n;
  const [marks, setMarks] = useState<ReadonlySet<string>>(new Set());
  const [cats, setCats] = useState<ReadonlySet<string>>(new Set());
  const [hearts, setHearts] = useState(3);
  const [mistakes, setMistakes] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hintCell, setHintCell] = useState<string | null>(null);
  const [wrongCell, setWrongCell] = useState<string | null>(null);
  const [shakeCell, setShakeCell] = useState<string | null>(null);
  const [message, setMessage] = useState("點一下標記 ✕，雙擊放貓咪");
  const [seconds, setSeconds] = useState(0);
  const [started, setStarted] = useState(false);
  const [phase, setPhase] = useState<"playing" | "won" | "lost">("playing");
  const [reveal, setReveal] = useState(false);
  const historyRef = useRef<{ marks: string[]; cats: string[] }[]>([]);
  const lastTapRef = useRef<{ key: string; time: number }>({ key: "", time: 0 });
  const paintRef = useRef<"add" | "erase" | null>(null);
  const wonRef = useRef(false);

  useEffect(() => {
    if (!started || phase !== "playing") return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [started, phase]);

  const play = useCallback(
    (fn: () => void) => {
      if (soundOn) fn();
    },
    [soundOn],
  );

  const catCells = useMemo(
    () => [...cats].map((k) => k.split(",").map(Number) as [number, number]),
    [cats],
  );

  const autoMarks = useMemo(() => {
    const set = new Set<string>();
    if (!autoMark) return set;
    for (const [r, c] of catCells) {
      const region = puzzle.regions[r]?.[c];
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          if (cats.has(keyOf(i, j))) continue;
          if (
            i === r ||
            j === c ||
            puzzle.regions[i]?.[j] === region ||
            (Math.abs(i - r) <= 1 && Math.abs(j - c) <= 1)
          ) {
            set.add(keyOf(i, j));
          }
        }
      }
    }
    return set;
  }, [autoMark, catCells, cats, n, puzzle.regions]);

  const pushHistory = useCallback(() => {
    historyRef.current.push({ marks: [...marks], cats: [...cats] });
    if (historyRef.current.length > 120) historyRef.current.shift();
  }, [marks, cats]);

  const conflictWith = useCallback(
    (r: number, c: number): string | null => {
      for (const [cr, cc] of catCells) {
        if (cr === r && cc === c) continue;
        if (cr === r) return "同一橫排已經有貓咪了";
        if (cc === c) return "同一直排已經有貓咪了";
        if (puzzle.regions[cr]?.[cc] === puzzle.regions[r]?.[c])
          return "這個顏色領地已經有貓咪了";
        if (Math.abs(cr - r) <= 1 && Math.abs(cc - c) <= 1)
          return "貓咪很怕生，不能跟鄰居貼太近";
      }
      return null;
    },
    [catCells, puzzle.regions],
  );

  const placeCat = useCallback(
    (r: number, c: number) => {
      if (phase !== "playing") return;
      const k = keyOf(r, c);
      setStarted(true);
      if (cats.has(k)) {
        pushHistory();
        const next = new Set(cats);
        next.delete(k);
        setCats(next);
        setMessage("貓咪先離開了");
        return;
      }
      const conflict = conflictWith(r, c);
      if (conflict) {
        setShakeCell(k);
        setMessage(conflict);
        play(sfx.error);
        setTimeout(() => setShakeCell(null), 400);
        return;
      }
      if (puzzle.solution[r] !== c) {
        const left = hearts - 1;
        setHearts(left);
        setMistakes((v) => v + 1);
        setWrongCell(k);
        pushHistory();
        const nextMarks = new Set(marks);
        nextMarks.add(k);
        setMarks(nextMarks);
        play(sfx.error);
        setTimeout(() => setWrongCell(null), 750);
        if (left <= 0) {
          setPhase("lost");
          setMessage("愛心用完了…");
        } else {
          setMessage(`放錯了，扣一顆愛心（剩 ${left} 顆）`);
        }
        return;
      }
      pushHistory();
      const nextCats = new Set(cats);
      nextCats.add(k);
      setCats(nextCats);
      if (marks.has(k)) {
        const nextMarks = new Set(marks);
        nextMarks.delete(k);
        setMarks(nextMarks);
      }
      if (hintCell === k) setHintCell(null);
      play(sfx.meow);
      if (nextCats.size === n) {
        setPhase("won");
        play(sfx.win);
        if (!wonRef.current) {
          wonRef.current = true;
          const penalty = mistakes + hintsUsed;
          const stars = penalty === 0 ? 3 : penalty === 1 ? 2 : 1;
          onWin(stars, Math.max(seconds, 1));
        }
        setMessage("全部貓咪就位！");
      } else {
        setMessage(`好棒，還差 ${n - nextCats.size} 隻貓咪`);
      }
    },
    [phase, cats, conflictWith, puzzle.solution, hearts, marks, pushHistory, play, hintCell, n, mistakes, hintsUsed, seconds, onWin],
  );

  const toggleMark = useCallback(
    (r: number, c: number, paint?: "add" | "erase") => {
      if (phase !== "playing") return;
      const k = keyOf(r, c);
      if (cats.has(k)) return;
      setStarted(true);
      const has = marks.has(k);
      if (paint === "add" && has) return;
      if (paint === "erase" && !has) return;
      if (!paint) pushHistory();
      const next = new Set(marks);
      if (paint === "add" || (!paint && !has)) next.add(k);
      else next.delete(k);
      setMarks(next);
      if (!paint) play(sfx.mark);
    },
    [phase, cats, marks, pushHistory, play],
  );

  const handleTap = (r: number, c: number) => {
    if (phase !== "playing") return;
    const k = keyOf(r, c);
    const now = Date.now();
    const isDouble = lastTapRef.current.key === k && now - lastTapRef.current.time < 380;
    lastTapRef.current = { key: k, time: now };
    if (tool === "cat") {
      paintRef.current = null;
      placeCat(r, c);
      return;
    }
    if (tool === "auto" && isDouble) {
      paintRef.current = null;
      lastTapRef.current = { key: "", time: 0 };
      placeCat(r, c);
      return;
    }
    if (cats.has(k)) {
      setMessage(tool === "auto" ? "雙擊可以把貓咪抱走" : "先切換到放貓模式才能抱走貓咪");
      return;
    }
    // begin drag-painting marks
    pushHistory();
    const paint = marks.has(k) ? "erase" : "add";
    paintRef.current = paint;
    const next = new Set(marks);
    if (paint === "add") next.add(k);
    else next.delete(k);
    setMarks(next);
    setStarted(true);
    play(sfx.mark);
  };

  const handleEnter = (r: number, c: number, e: ReactPointerEvent) => {
    if (e.buttons === 0 || !paintRef.current) return;
    toggleMark(r, c, paintRef.current);
  };

  const undo = () => {
    const prev = historyRef.current.pop();
    if (!prev || phase === "won") return;
    setMarks(new Set(prev.marks));
    setCats(new Set(prev.cats));
    if (phase === "lost") {
      setPhase("playing");
      setHearts(1);
    }
    setMessage("已復原一步");
  };

  const restart = () => {
    setMarks(new Set());
    setCats(new Set());
    setHearts(3);
    setMistakes(0);
    setHintsUsed(0);
    setHintCell(null);
    setSeconds(0);
    setStarted(false);
    setPhase("playing");
    setReveal(false);
    wonRef.current = false;
    historyRef.current = [];
    setMessage("重新開始，點一下標記 ✕，雙擊放貓咪");
  };

  const hint = () => {
    if (phase !== "playing") return;
    // Candidate cells: not a cat, not crossed out, not conflicting.
    const isCandidate = (r: number, c: number) =>
      !cats.has(keyOf(r, c)) &&
      !marks.has(keyOf(r, c)) &&
      !autoMarks.has(keyOf(r, c)) &&
      !conflictWith(r, c);
    // 1) a region / row / column with a single candidate left
    for (let g = 0; g < n; g++) {
      const cells: [number, number][] = [];
      let hasCat = false;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++)
          if (puzzle.regions[i]?.[j] === g) {
            if (cats.has(keyOf(i, j))) hasCat = true;
            else if (isCandidate(i, j)) cells.push([i, j]);
          }
      if (!hasCat && cells.length === 1) {
        const [r, c] = cells[0] as [number, number];
        const slot = puzzle.regionColors[g] ?? 0;
        showHint(r, c, `${REGION_PALETTE[slot]?.name ?? ""}領地只剩這一格能放貓咪`);
        return;
      }
    }
    for (let i = 0; i < n; i++) {
      const rowCells: [number, number][] = [];
      const colCells: [number, number][] = [];
      let rowCat = false;
      let colCat = false;
      for (let j = 0; j < n; j++) {
        if (cats.has(keyOf(i, j))) rowCat = true;
        else if (isCandidate(i, j)) rowCells.push([i, j]);
        if (cats.has(keyOf(j, i))) colCat = true;
        else if (isCandidate(j, i)) colCells.push([j, i]);
      }
      if (!rowCat && rowCells.length === 1) {
        const [r, c] = rowCells[0] as [number, number];
        showHint(r, c, `第 ${i + 1} 橫排只剩這一格能放貓咪`);
        return;
      }
      if (!colCat && colCells.length === 1) {
        const [r, c] = colCells[0] as [number, number];
        showHint(r, c, `第 ${i + 1} 直排只剩這一格能放貓咪`);
        return;
      }
    }
    // 2) fall back to revealing one true cat spot
    for (let r = 0; r < n; r++) {
      const c = puzzle.solution[r] as number;
      if (!cats.has(keyOf(r, c))) {
        showHint(r, c, "提示：發光的格子藏著一隻貓咪");
        return;
      }
    }
  };

  const showHint = (r: number, c: number, text: string) => {
    const k = keyOf(r, c);
    if (hintCell !== k) setHintsUsed((v) => v + 1);
    setHintCell(k);
    setMessage(text);
    setStarted(true);
  };

  const starsEarned = mistakes + hintsUsed === 0 ? 3 : mistakes + hintsUsed === 1 ? 2 : 1;

  return (
    <>
      {/* status row */}
      <div className="flex items-center gap-2 px-3 pt-2.5">
        <div className="min-w-0">
          <h1 className="font-display truncate text-lg font-bold leading-tight">{title}</h1>
          <p className="truncate text-xs text-[var(--dim)]" role="status">
            {message}
          </p>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2.5">
          <span className="flex items-center gap-1 text-sm font-semibold tabular-nums" aria-label={`已放 ${cats.size} 隻，共 ${n} 隻`}>
            <PawPrint size={16} className="text-[var(--accent)]" />
            {cats.size}/{n}
          </span>
          <span className="flex items-center gap-1 text-sm tabular-nums text-[var(--dim)]" aria-label={`用時 ${fmtTime(seconds)}`}>
            <Timer size={15} />
            {fmtTime(seconds)}
          </span>
          <span className="flex items-center gap-0.5" aria-label={`剩下 ${hearts} 顆愛心`}>
            {[0, 1, 2].map((i) => (
              <Heart
                key={i}
                size={19}
                className={
                  i < hearts
                    ? "fill-[var(--heart)] text-[var(--heart)]"
                    : "heart-lost text-[var(--dim)] opacity-40"
                }
              />
            ))}
          </span>
        </div>
      </div>
      {best && (
        <p className="px-3 pt-0.5 text-xs text-[var(--dim)]">
          最佳紀錄 {"★".repeat(best.stars)}
          {"☆".repeat(3 - best.stars)}
          {best.bestSeconds != null && ` · ${fmtTime(best.bestSeconds)}`}
        </p>
      )}

      {/* board */}
      <OneScreen.Fill className="flex items-center justify-center px-3 py-2">
        <div
          className="relative aspect-square w-full max-w-[min(94vw,58dvh,540px)]"
          role="grid"
          aria-label={`${n} 乘 ${n} 貓咪數獨棋盤`}
        >
          <div
            className="grid h-full w-full touch-none overflow-hidden rounded-2xl shadow-lg ring-2 ring-[var(--board-line)]"
            style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}
            onPointerUp={() => (paintRef.current = null)}
            onPointerLeave={() => (paintRef.current = null)}
          >
            {puzzle.regions.map((row, r) =>
              row.map((g, c) => {
                const k = keyOf(r, c);
                const slot = puzzle.regionColors[g] ?? 0;
                const palette = REGION_PALETTE[slot] ?? REGION_PALETTE[0];
                const hasCat = cats.has(k) || (reveal && puzzle.solution[r] === c);
                const isMark = !hasCat && marks.has(k);
                const isAuto = !hasCat && !isMark && autoMarks.has(k);
                const border = (nr: number, nc: number) =>
                  puzzle.regions[nr]?.[nc] === g ? "1px" : "3px";
                return (
                  <button
                    key={k}
                    type="button"
                    role="gridcell"
                    aria-label={`第 ${r + 1} 橫排第 ${c + 1} 直排，${palette.name}領地，${
                      hasCat ? "有貓咪" : isMark || isAuto ? "已標記排除" : "空格"
                    }`}
                    className={`relative flex min-h-0 items-center justify-center p-0 ${
                      shakeCell === k ? "cell-shake" : ""
                    } ${hintCell === k ? "hint-pulse" : ""} ${
                      wrongCell === k ? "wrong-flash" : ""
                    }`}
                    style={{
                      backgroundColor: palette.bg,
                      borderTop: `${border(r - 1, c)} solid var(--board-line)`,
                      borderLeft: `${border(r, c - 1)} solid var(--board-line)`,
                      borderRight: c === n - 1 ? "3px solid var(--board-line)" : undefined,
                      borderBottom: r === n - 1 ? "3px solid var(--board-line)" : undefined,
                    }}
                    onPointerDown={(e) => {
                      if (e.button === 2) return;
                      handleTap(r, c);
                    }}
                    onPointerEnter={(e) => handleEnter(r, c, e)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      placeCat(r, c);
                    }}
                    onClick={(e) => {
                      if (e.detail === 0) handleTap(r, c); // keyboard
                    }}
                  >
                    {hasCat && (
                      <CatFace
                        style={catStyle}
                        className="cat-pop pointer-events-none h-[96%] w-[96%]"
                        title={catStyle.name}
                      />
                    )}
                    {(isMark || isAuto) && (
                      <X
                        className={`pointer-events-none ${
                          isAuto ? "text-[#4a3060]/35" : "text-[#4a3060]/75"
                        }`}
                        strokeWidth={3}
                        style={{ width: "52%", height: "52%" }}
                      />
                    )}
                  </button>
                );
              }),
            )}
          </div>

          {phase === "won" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-2xl bg-[#2a1a3e]/72 p-4 text-center text-white backdrop-blur-[2px]">
              {Array.from({ length: 14 }, (_, i) => (
                <PawPrint
                  key={i}
                  className="paw-fall pointer-events-none absolute top-0 text-pink-300/70"
                  style={{
                    left: `${(i * 71) % 96}%`,
                    animationDelay: `${(i % 7) * 0.28}s`,
                  }}
                  size={18 + (i % 3) * 7}
                />
              ))}
              <CatFace style={catStyle} className="float-slow h-28 w-28" />
              <p className="font-display mt-1 text-2xl font-bold">過關啦，喵！</p>
              <p className="mt-1 flex items-center gap-1" aria-label={`得到 ${starsEarned} 顆星`}>
                {[0, 1, 2].map((i) => (
                  <Star
                    key={i}
                    size={30}
                    className={
                      i < starsEarned
                        ? "fill-[#e8b84b] text-[#e8b84b]"
                        : "text-white/35"
                    }
                  />
                ))}
              </p>
              <p className="mt-1 text-sm text-white/85">
                用時 {fmtTime(seconds)} · 失誤 {mistakes} 次 · 提示 {hintsUsed} 次
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={onNext}
                  className="min-h-11 rounded-full bg-[#e8b84b] px-6 font-bold text-[#35204d]"
                >
                  {nextLabel}
                </button>
                <button
                  type="button"
                  onClick={restart}
                  className="min-h-11 rounded-full bg-white/15 px-5 font-semibold text-white ring-1 ring-white/40"
                >
                  再玩一次
                </button>
                <button
                  type="button"
                  onClick={onCustomize}
                  className="min-h-11 rounded-full bg-white/15 px-5 font-semibold text-white ring-1 ring-white/40"
                >
                  換造型
                </button>
              </div>
            </div>
          )}

          {phase === "lost" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-[#2a1a3e]/72 p-4 text-center text-white backdrop-blur-[2px]">
              <CatFace
                style={{ ...catStyle, eyeStyle: "sleepy", mouth: "smile" }}
                className="h-24 w-24 opacity-90"
              />
              <p className="font-display mt-1 text-2xl font-bold">愛心用完了</p>
              <p className="mt-1 max-w-xs text-sm text-white/85">
                貓咪們躲得很好。先用 ✕ 排除不可能的格子，確定了再雙擊放貓，就不會扣愛心囉。
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={restart}
                  className="min-h-11 rounded-full bg-[#e8b84b] px-6 font-bold text-[#35204d]"
                >
                  再試一次
                </button>
                {!reveal && (
                  <button
                    type="button"
                    onClick={() => setReveal(true)}
                    className="min-h-11 rounded-full bg-white/15 px-5 font-semibold text-white ring-1 ring-white/40"
                  >
                    看答案
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </OneScreen.Fill>

      {/* controls */}
      <div className="px-3 pb-3">
        <div className="flex items-stretch gap-1.5" role="group" aria-label="操作工具">
          {(
            [
              ["auto", "雙擊放貓"],
              ["mark", "標記 ✕"],
              ["cat", "放貓咪"],
            ] as [Tool, string][]
          ).map(([t, label]) => (
            <button
              key={t}
              type="button"
              aria-pressed={tool === t}
              onClick={() => onToolChange(t)}
              className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl text-sm font-bold ${
                tool === t
                  ? "bg-[var(--accent)] text-[var(--on-accent)]"
                  : "bg-[var(--surface)] text-[var(--dim)]"
              }`}
            >
              {t === "mark" ? (
                <X size={17} />
              ) : t === "cat" ? (
                <PawPrint size={17} />
              ) : (
                <Sparkles size={16} />
              )}
              {label}
            </button>
          ))}
        </div>
        <div className="mt-1.5 flex items-stretch gap-1.5">
          <button
            type="button"
            onClick={undo}
            className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[var(--surface)] text-sm font-semibold text-[var(--dim)]"
          >
            <Undo2 size={17} /> 復原
          </button>
          <button
            type="button"
            onClick={hint}
            className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[var(--surface)] text-sm font-semibold text-[var(--dim)]"
          >
            <Lightbulb size={17} /> 提示
          </button>
          <button
            type="button"
            onClick={restart}
            className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[var(--surface)] text-sm font-semibold text-[var(--dim)]"
          >
            <RotateCcw size={17} /> 重來
          </button>
          <button
            type="button"
            aria-pressed={autoMark}
            onClick={() => onAutoMarkChange(!autoMark)}
            className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl text-sm font-semibold ${
              autoMark
                ? "bg-[var(--surface-2)] text-[var(--text)] ring-2 ring-[var(--accent)]"
                : "bg-[var(--surface)] text-[var(--dim)]"
            }`}
          >
            <Eraser size={16} /> 自動✕
          </button>
        </div>
      </div>
    </>
  );
}

/* ---------------- Levels ---------------- */
function LevelsView({
  progressMap,
  totalStars,
  levelsDone,
  dailyDone,
  catStyle,
  onPick,
  onDaily,
  onFree,
}: {
  progressMap: Map<string, ProgressRow>;
  totalStars: number;
  levelsDone: number;
  dailyDone: boolean;
  catStyle: CatStyle;
  onPick: (level: number) => void;
  onDaily: () => void;
  onFree: (size: number) => void;
}) {
  const unlocked = Math.min(levelsDone + 1, TOTAL_LEVELS);
  // A level is playable if every earlier level is done (or it is done itself).
  const playable = (level: number) => {
    if (progressMap.has(`level-${level}`)) return true;
    for (let i = 1; i < level; i++) if (!progressMap.has(`level-${i}`)) return false;
    return true;
  };
  const streak = (() => {
    let count = 0;
    const d = new Date();
    if (!progressMap.has(`daily-${todayKey(d)}`)) d.setDate(d.getDate() - 1);
    while (progressMap.has(`daily-${todayKey(d)}`)) {
      count++;
      d.setDate(d.getDate() - 1);
    }
    return count;
  })();

  return (
    <main className="px-3 pb-8 pt-3">
      <section className="flex items-center gap-3 rounded-3xl bg-[var(--surface)] p-4">
        <CatFace style={catStyle} className="float-slow h-20 w-20 shrink-0" />
        <div className="min-w-0">
          <h2 className="font-display text-xl font-bold">
            {catStyle.name}的領地巡禮
          </h2>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-[var(--dim)]">
            <span className="inline-flex items-center gap-1">
              <Trophy size={15} className="text-[var(--gold)]" />
              已過 {levelsDone}/{TOTAL_LEVELS} 關
            </span>
            <span className="inline-flex items-center gap-1">
              <Star size={15} className="fill-[var(--gold)] text-[var(--gold)]" />
              {totalStars} 顆星
            </span>
            {streak > 0 && <span>每日連續 {streak} 天</span>}
          </p>
          <div
            className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--surface-2)]"
            role="progressbar"
            aria-valuenow={levelsDone}
            aria-valuemax={TOTAL_LEVELS}
            aria-label="主線進度"
          >
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all"
              style={{ width: `${(levelsDone / TOTAL_LEVELS) * 100}%` }}
            />
          </div>
        </div>
      </section>

      <button
        type="button"
        onClick={onDaily}
        className="mt-3 flex w-full items-center gap-3 rounded-3xl bg-[var(--accent)] p-4 text-left text-[var(--on-accent)]"
      >
        <CalendarDays size={28} />
        <span className="flex-1">
          <span className="font-display block text-lg font-bold">
            每日挑戰{dailyDone ? "（今天已完成 ✓）" : ""}
          </span>
          <span className="block text-sm opacity-85">
            {todayKey()} · {new Date().getDay() === 0 ? "週日特別版 9×9" : "8×8"}，每天一盤新領地
          </span>
        </span>
        <PawPrint size={22} className="opacity-70" />
      </button>

      <section aria-label="自由練習" className="mt-3 rounded-3xl bg-[var(--surface)] p-4">
        <h3 className="font-display text-base font-bold">自由練習</h3>
        <p className="mt-0.5 text-sm text-[var(--dim)]">隨機新棋盤，不限次數，挑喜歡的大小練手感。</p>
        <div className="mt-2.5 flex gap-1.5">
          {[5, 6, 7, 8, 9].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onFree(s)}
              className="min-h-11 flex-1 rounded-2xl bg-[var(--surface-2)] font-bold text-[var(--text)]"
            >
              {s}×{s}
            </button>
          ))}
        </div>
      </section>

      <section aria-label="主線關卡" className="mt-4">
        <h3 className="font-display px-1 text-base font-bold">
          主線關卡
          <span className="ml-2 text-sm font-normal text-[var(--dim)]">
            棋盤會從 5×5 一路長到 9×9
          </span>
        </h3>
        <div className="mt-2 grid grid-cols-5 gap-1.5 sm:grid-cols-6">
          {Array.from({ length: TOTAL_LEVELS }, (_, i) => i + 1).map((level) => {
            const row = progressMap.get(`level-${level}`);
            const canPlay = playable(level);
            const isNext = level === unlocked && !row;
            return (
              <button
                key={level}
                type="button"
                disabled={!canPlay}
                onClick={() => onPick(level)}
                aria-label={
                  canPlay
                    ? `第 ${level} 關，${levelSize(level)} 乘 ${levelSize(level)}${row ? `，已得 ${row.stars} 顆星` : ""}`
                    : `第 ${level} 關，尚未解鎖`
                }
                className={`flex min-h-16 flex-col items-center justify-center rounded-2xl px-1 py-1.5 ${
                  row
                    ? "bg-[var(--surface-2)] text-[var(--text)]"
                    : isNext
                      ? "bg-[var(--accent)] text-[var(--on-accent)]"
                      : canPlay
                        ? "bg-[var(--surface)] text-[var(--text)]"
                        : "bg-[var(--surface)] text-[var(--dim)] opacity-55"
                }`}
              >
                {canPlay ? (
                  <>
                    <span className="text-base font-bold leading-none">{level}</span>
                    <span className="mt-1 text-[11px] leading-none opacity-75">
                      {levelSize(level)}×{levelSize(level)}
                    </span>
                    <span className="mt-1 flex gap-0.5" aria-hidden>
                      {[0, 1, 2].map((s) => (
                        <Star
                          key={s}
                          size={11}
                          className={
                            row && s < row.stars
                              ? "fill-[var(--gold)] text-[var(--gold)]"
                              : "opacity-30"
                          }
                        />
                      ))}
                    </span>
                  </>
                ) : (
                  <>
                    <Lock size={16} />
                    <span className="mt-1 text-[11px] leading-none">{level}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}

/* ---------------- Customize ---------------- */
const FUR_SWATCHES = [
  "#fff4e0", "#ffffff", "#ffd6e0", "#ffb26b", "#c89b6d", "#9aa5b1",
  "#3a3444", "#2e2a38", "#cdb4f0", "#a8d8f0", "#b5e6c8", "#f3e6d3",
];
const ACCENT_SWATCHES = [
  "#ff7ba9", "#ff5d7a", "#e63946", "#f6c453", "#e8b84b", "#7fb069",
  "#3a86ff", "#8e6cc8", "#5b4036", "#241f2e", "#ffffff", "#ffb3c8",
];
const EYE_SWATCHES = [
  "#5b3a29", "#3f2a18", "#7a2e4a", "#3f6212", "#7fb069", "#3a86ff",
  "#8e6cc8", "#f6c453", "#22303c",
];

function maturityLabel(v: number): string {
  if (v < 20) return "奶貓寶寶";
  if (v < 45) return "甜美少女";
  if (v < 70) return "溫柔小姐";
  if (v < 90) return "優雅成熟";
  return "女王氣場";
}

function CustomizeView({
  style,
  onChange,
  saveError,
  saving,
}: {
  style: CatStyle;
  onChange: (next: CatStyle) => void;
  saveError: string;
  saving: boolean;
}) {
  const set = (patch: Partial<CatStyle>) =>
    onChange({ ...style, ...patch, preset: patch.preset ?? "custom" });

  const randomize = () => {
    const pick = <T,>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)] as T;
    onChange({
      ...style,
      preset: "custom",
      fur: pick(FUR_SWATCHES),
      belly: pick(["#ffffff", "#fff7ea", "#efe6ff", "#e8edf2"]),
      pattern: pick(["solid", "tabby", "tuxedo", "calico", "point", "stars", "hearts"] as const),
      patternColor: pick(ACCENT_SWATCHES),
      eyeColor: pick(EYE_SWATCHES),
      eyeStyle: pick(["round", "almond", "happy", "sleepy", "wink", "star"] as const),
      accessory: pick([
        "none", "bow", "crown", "glasses", "sunglasses", "pearl",
        "bowtie", "flower", "bell", "beret", "ribbon",
      ] as const),
      accessoryColor: pick(ACCENT_SWATCHES),
      mouth: pick(["omega", "smile", "smirk", "open", "fang"] as const),
      maturity: Math.floor(Math.random() * 101),
      blush: Math.random() < 0.6,
      lashes: Math.random() < 0.5,
    });
  };

  return (
    <main className="px-3 pb-10 pt-3">
      {/* preview */}
      <section className="overflow-hidden rounded-3xl bg-[var(--surface)]">
        <div className="flex items-end justify-center gap-1 bg-gradient-to-b from-[var(--surface-2)] to-[var(--surface)] px-4 pt-4">
          <div className="hidden w-24 shrink-0 rounded-t-3xl bg-[#d3bdf2] p-1.5 sm:block">
            <CatFace style={style} className="w-full" />
          </div>
          <div className="w-44 shrink-0 rounded-t-[2rem] bg-[#f9c6d8] p-2">
            <CatFace style={style} className="float-slow w-full" />
          </div>
          <div className="hidden w-24 shrink-0 rounded-t-3xl bg-[#b5e6c8] p-1.5 sm:block">
            <CatFace style={{ ...style, eyeStyle: "happy" }} className="w-full" />
          </div>
        </div>
        <div className="flex items-center gap-2 px-4 py-3">
          <label className="flex flex-1 items-center gap-2 text-sm font-semibold">
            <span className="shrink-0 whitespace-nowrap">名字</span>
            <input
              {...FIELDS.saveCatStyle.catStyle.name}
              aria-label="貓咪名字"
              value={style.name}
              onChange={(e) => set({ name: e.target.value || "小貓" })}
              className="min-h-10 w-full min-w-0 rounded-xl bg-[var(--surface-2)] px-3 text-base font-bold text-[var(--text)] outline-none ring-[var(--accent)] focus:ring-2"
            />
          </label>
          <button
            type="button"
            onClick={randomize}
            className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-sm font-bold text-[var(--on-accent)]"
          >
            <Shuffle size={16} /> 隨機造型
          </button>
        </div>
        <p className="px-4 pb-3 text-xs text-[var(--dim)]" role="status">
          {saveError ||
            (saving
              ? "儲存中…"
              : `棋盤上的每隻貓都會穿上「${style.name}」的造型，改完自動儲存。`)}
        </p>
      </section>

      {/* maturity slider */}
      <section className="mt-3 rounded-3xl bg-[var(--surface)] p-4" aria-label="可愛到成熟">
        <div className="flex items-baseline justify-between">
          <h3 className="font-display text-base font-bold">可愛 ↔ 成熟</h3>
          <span className="text-sm font-semibold text-[var(--accent)]">
            {maturityLabel(style.maturity)} · {style.maturity}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={style.maturity}
          aria-label="成熟度，0 是奶貓寶寶，100 是女王氣場"
          onChange={(e) => set({ maturity: Number(e.target.value) })}
          className="mt-2 w-full accent-[var(--accent)]"
        />
        <div className="flex justify-between text-xs text-[var(--dim)]">
          <span>圓臉大眼 · 腮紅</span>
          <span>窄臉杏眼 · 高耳</span>
        </div>
      </section>

      {/* presets */}
      <section className="mt-3" aria-label="造型範本">
        <h3 className="font-display px-1 text-base font-bold">
          造型範本
          <span className="ml-2 text-sm font-normal text-[var(--dim)]">從奶貓到女王，點了再微調</span>
        </h3>
        <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-4">
          {CAT_PRESETS.map((preset, i) => {
            const active = style.preset === preset.id;
            const tile = REGION_PALETTE[i % REGION_PALETTE.length]?.bg ?? "#f9c6d8";
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                aria-label={`套用造型 ${preset.label}，${preset.vibe}`}
                onClick={() => onChange({ ...preset.style, name: style.name === DEFAULT_CAT.name || CAT_PRESETS.some((p) => p.style.name === style.name) ? preset.style.name : style.name })}
                className={`overflow-hidden rounded-3xl bg-[var(--surface)] text-left ${
                  active ? "ring-[3px] ring-[var(--accent)]" : ""
                }`}
              >
                <span className="block p-1.5" style={{ backgroundColor: tile }}>
                  <CatFace style={preset.style} className="w-full" />
                </span>
                <span className="block px-2.5 py-2">
                  <span className="flex items-center gap-1 text-sm font-bold leading-tight">
                    {preset.label}
                    {active && <Check size={14} className="text-[var(--accent)]" />}
                  </span>
                  <span className="block text-xs text-[var(--dim)]">{preset.vibe}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* editor */}
      <section className="mt-3 space-y-4 rounded-3xl bg-[var(--surface)] p-4" aria-label="自訂細節">
        <h3 className="font-display text-base font-bold">自訂細節</h3>
        <ColorRow label="毛色" value={style.fur} swatches={FUR_SWATCHES} onPick={(fur) => set({ fur })} />
        <ChipRow
          label="花紋"
          value={style.pattern}
          options={[
            ["solid", "純色"], ["tabby", "虎斑"], ["tuxedo", "賓士"],
            ["calico", "三花"], ["point", "重點色"], ["stars", "星星"], ["hearts", "愛心"],
          ]}
          onPick={(pattern) => set({ pattern: pattern as CatStyle["pattern"] })}
        />
        <ColorRow label="花紋色" value={style.patternColor} swatches={ACCENT_SWATCHES} onPick={(patternColor) => set({ patternColor })} />
        <ColorRow label="肚肚／口鼻色" value={style.belly} swatches={FUR_SWATCHES} onPick={(belly) => set({ belly })} />
        <ChipRow
          label="眼睛"
          value={style.eyeStyle}
          options={[
            ["round", "圓圓大眼"], ["almond", "杏眼"], ["happy", "笑瞇瞇"],
            ["sleepy", "睡眼惺忪"], ["wink", "眨眼"], ["star", "星星眼"],
          ]}
          onPick={(eyeStyle) => set({ eyeStyle: eyeStyle as CatStyle["eyeStyle"] })}
        />
        <ColorRow label="瞳色" value={style.eyeColor} swatches={EYE_SWATCHES} onPick={(eyeColor) => set({ eyeColor })} />
        <ChipRow
          label="配件"
          value={style.accessory}
          options={[
            ["none", "無"], ["bow", "蝴蝶結"], ["ribbon", "長緞帶"], ["crown", "皇冠"],
            ["flower", "小花"], ["beret", "貝雷帽"], ["glasses", "圓眼鏡"],
            ["sunglasses", "墨鏡"], ["pearl", "珍珠項鍊"], ["bell", "鈴鐺項圈"], ["bowtie", "領結"],
          ]}
          onPick={(accessory) => set({ accessory: accessory as CatStyle["accessory"] })}
        />
        <ColorRow label="配件色" value={style.accessoryColor} swatches={ACCENT_SWATCHES} onPick={(accessoryColor) => set({ accessoryColor })} />
        <ChipRow
          label="嘴巴"
          value={style.mouth}
          options={[
            ["omega", "ω 嘴"], ["smile", "微笑"], ["smirk", "壞笑"],
            ["open", "張嘴"], ["fang", "小虎牙"],
          ]}
          onPick={(mouth) => set({ mouth: mouth as CatStyle["mouth"] })}
        />
        <div className="flex gap-1.5">
          <button
            type="button"
            aria-pressed={style.blush}
            onClick={() => set({ blush: !style.blush })}
            className={`min-h-11 flex-1 rounded-2xl text-sm font-bold ${
              style.blush
                ? "bg-[var(--accent)] text-[var(--on-accent)]"
                : "bg-[var(--surface-2)] text-[var(--dim)]"
            }`}
          >
            腮紅 {style.blush ? "開" : "關"}
          </button>
          <button
            type="button"
            aria-pressed={style.lashes}
            onClick={() => set({ lashes: !style.lashes })}
            className={`min-h-11 flex-1 rounded-2xl text-sm font-bold ${
              style.lashes
                ? "bg-[var(--accent)] text-[var(--on-accent)]"
                : "bg-[var(--surface-2)] text-[var(--dim)]"
            }`}
          >
            睫毛 {style.lashes ? "開" : "關"}
          </button>
        </div>
      </section>
    </main>
  );
}

function ChipRow({
  label,
  value,
  options,
  onPick,
}: {
  label: string;
  value: string;
  options: [string, string][];
  onPick: (v: string) => void;
}) {
  return (
    <div>
      <p className="text-sm font-semibold">{label}</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label={label}>
        {options.map(([v, text]) => (
          <button
            key={v}
            type="button"
            aria-pressed={value === v}
            onClick={() => onPick(v)}
            className={`min-h-10 rounded-full px-3.5 text-sm font-semibold ${
              value === v
                ? "bg-[var(--accent)] text-[var(--on-accent)]"
                : "bg-[var(--surface-2)] text-[var(--dim)]"
            }`}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

function ColorRow({
  label,
  value,
  swatches,
  onPick,
}: {
  label: string;
  value: string;
  swatches: string[];
  onPick: (v: string) => void;
}) {
  return (
    <div>
      <p className="text-sm font-semibold">{label}</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5" role="group" aria-label={label}>
        {swatches.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`${label} ${c}`}
            aria-pressed={value.toLowerCase() === c.toLowerCase()}
            onClick={() => onPick(c)}
            className={`h-9 w-9 rounded-full ring-1 ring-black/15 ${
              value.toLowerCase() === c.toLowerCase()
                ? "ring-[3px] ring-[var(--accent)]"
                : ""
            }`}
            style={{ backgroundColor: c }}
          />
        ))}
        <label className="relative flex h-9 w-9 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-[var(--surface-2)] text-[var(--dim)] ring-1 ring-black/10">
          <Sparkles size={16} />
          <input
            type="color"
            aria-label={`${label}自訂顏色`}
            value={value}
            onChange={(e) => onPick(e.target.value)}
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </label>
      </div>
    </div>
  );
}

/* ---------------- Help ---------------- */
function HelpModal({ onClose, catStyle }: { onClose: () => void; catStyle: CatStyle }) {
  const rules: [React.ReactNode, string, string][] = [
    [
      <Crown key="c" size={20} className="text-[var(--gold)]" />,
      "專屬領地",
      "棋盤分成好幾種顏色的領地，每種顏色裡剛好住 1 隻貓咪。",
    ],
    [
      <PawPrint key="p" size={20} className="text-[var(--accent)]" />,
      "行列不重複",
      "每一橫排、每一直排也都剛好 1 隻貓咪，跟數獨一樣。",
    ],
    [
      <Heart key="h" size={20} className="fill-[var(--heart)] text-[var(--heart)]" />,
      "保持社交距離",
      "貓咪很高冷，任何兩隻不能相鄰——上下左右和斜對角都不行。",
    ],
    [
      <X key="x" size={20} className="text-[var(--dim)]" />,
      "先排除，再放貓",
      "點一下格子標記 ✕（可以拖曳連續標），雙擊才放貓咪。每局 3 顆愛心，放錯扣 1 顆；跟已放貓咪衝突的位置不會扣心。",
    ],
  ];
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-3 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="玩法說明"
      onClick={onClose}
    >
      <div
        className="max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-[var(--surface)] p-5 text-[var(--text)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <CatFace style={catStyle} className="h-16 w-16 shrink-0" />
          <div>
            <h2 className="font-display text-xl font-bold">貓咪數獨怎麼玩？</h2>
            <p className="text-sm text-[var(--dim)]">
              不用填數字，靠邏輯推理把每隻貓送回自己的領地。
            </p>
          </div>
          <button
            type="button"
            aria-label="關閉玩法說明"
            onClick={onClose}
            className="ml-auto flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--dim)]"
          >
            <X size={19} />
          </button>
        </div>
        <ul className="mt-4 space-y-3">
          {rules.map(([icon, title, text]) => (
            <li key={title} className="flex gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--surface-2)]">
                {icon}
              </span>
              <span>
                <span className="block font-bold">{title}</span>
                <span className="block text-sm text-[var(--dim)]">{text}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 rounded-2xl bg-[var(--surface-2)] p-3.5 text-sm leading-relaxed">
          <p className="font-bold">解題小技巧</p>
          <p className="mt-1 text-[var(--dim)]">
            先找只剩一兩格的領地；放下一隻貓後，它的行、列、領地和周圍八格都能排除（開著「自動✕」會幫你標好）。
            卡住時按「提示」，它會指出只剩唯一選擇的領地或行列。無失誤、無提示過關拿 3 顆星！
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-4 min-h-12 w-full rounded-full bg-[var(--accent)] font-bold text-[var(--on-accent)]"
        >
          開始找貓咪
        </button>
      </div>
    </div>
  );
}
