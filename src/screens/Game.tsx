import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buzz, sfx } from "../audio";
import { CatArt } from "../cats/CatArt";
import { MOOD_POSES } from "../cats/poses";
import { ACCESSORY_NAMES, ACCESSORY_UNLOCK, POSE_NAMES, PRESETS, SPECIES_NAMES } from "../cats/presets";
import { Board } from "../components/Board";
import { HeartIcon, Icon, StarIcon } from "../components/Icon";
import { Sheet, Toggle, formatTime } from "../components/ui";
import { TOTAL_LEVELS } from "../data/chapters";
import { DIFFICULTY_NAMES, gameKey, loadPuzzle, title, type GameRef } from "../data/puzzles";
import { applyStep, makeSolver, newGrid, nextStep, shadowOf } from "../engine/solver";
import { CAT, CROSS, EMPTY, type Mark } from "../engine/types";
import { modelFor, parseSticker } from "../state/stickers";
import { getState, mainCat, recordResult, setState, totalStars, updateSettings, useStore } from "../state/store";
import { HowTo } from "./HowTo";

const MAX_HEARTS = 3;

interface Hint {
  text: string;
  focus: number[];
  target: number[];
  action: "cross" | "cat" | "clear" | "none";
}

interface Unlock {
  kind: "cat" | "acc";
  name: string;
}

export function Game({ game, onExit, onNext }: { game: GameRef; onExit: () => void; onNext: (g: GameRef) => void }) {
  const puzzle = useMemo(() => loadPuzzle(game), [game]);
  const { n, regions, solution } = puzzle;
  const key = gameKey(game);
  const settings = useStore((s) => s.settings);
  const cats = useStore((s) => s.cats);
  const main = useStore(mainCat);

  const saved = getState().saved?.key === key ? getState().saved : null;
  const [marks, setMarks] = useState<Mark[]>(() => (saved?.marks.length === n * n ? (saved.marks as Mark[]) : Array<Mark>(n * n).fill(EMPTY)));
  const marksRef = useRef(marks);
  const history = useRef<Mark[][]>([]);
  const [hearts, setHearts] = useState(saved?.hearts ?? MAX_HEARTS);
  const heartsRef = useRef(hearts);
  heartsRef.current = hearts;
  const [seconds, setSeconds] = useState(saved?.seconds ?? 0);
  const [hintsUsed, setHintsUsed] = useState(saved?.hints ?? 0);
  const [status, setStatus] = useState<"playing" | "won" | "lost">("playing");
  const [showResult, setShowResult] = useState(false);
  const [mode, setMode] = useState<"mark" | "cat">("mark");
  const [wrong, setWrong] = useState<number | null>(null);
  const [fresh, setFresh] = useState<Set<number>>(new Set());
  const [hint, setHint] = useState<Hint | null>(null);
  const [menu, setMenu] = useState(false);
  const [howto, setHowto] = useState(!getState().settings.tutorialDone);
  const [unlocks, setUnlocks] = useState<Unlock[]>([]);
  const [earned, setEarned] = useState<string[]>([]);
  const [shake, setShake] = useState(false);
  const [lostHeart, setLostHeart] = useState(-1);
  // the main cat's mood beside the board: idle poses, plus short reactions
  const [reaction, setReaction] = useState<string | null>(null);
  const [idleTick, setIdleTick] = useState(0);
  const reactTimer = useRef(0);
  const react = useCallback((pool: readonly string[], ms: number) => {
    setReaction(pool[Math.floor(Math.random() * pool.length)]!);
    window.clearTimeout(reactTimer.current);
    reactTimer.current = window.setTimeout(() => setReaction(null), ms);
  }, []);
  useEffect(() => {
    const t = window.setInterval(() => setIdleTick((i) => i + 1), 9000);
    return () => {
      window.clearInterval(t);
      window.clearTimeout(reactTimer.current);
    };
  }, []);
  const endPose = useMemo(() => {
    const pool = status === "won" ? MOOD_POSES.clear : MOOD_POSES.lost;
    return pool[(key.length + seconds) % pool.length]!;
    // pick once when the game ends
  }, [status, key]);
  const idlePose = idleTick === 0 ? main.pose : MOOD_POSES.idle[(idleTick * 7 + key.length) % MOOD_POSES.idle.length]!;
  const buddyPose = status !== "playing" ? endPose : (reaction ?? idlePose);

  const catFor = useCallback(
    (patch: number) => (settings.squad === "squad" && cats.length ? cats[patch % cats.length]! : main),
    [settings.squad, cats, main],
  );

  const commit = useCallback((next: Mark[], pushHistory = true) => {
    if (pushHistory) history.current.push(marksRef.current);
    if (history.current.length > 200) history.current.shift();
    marksRef.current = next;
    setMarks(next);
  }, []);

  // persist in-progress game
  useEffect(() => {
    if (status !== "playing") return;
    const t = setTimeout(() => {
      setState((s) => ({ ...s, saved: { key, marks: marksRef.current, hearts, seconds, hints: hintsUsed } }));
    }, 250);
    return () => clearTimeout(t);
  }, [marks, hearts, seconds, hintsUsed, key, status]);

  // timer
  useEffect(() => {
    if (status !== "playing" || menu || howto) return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") setSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [status, menu, howto]);

  const finishWin = useCallback(
    (final: Mark[]) => {
      setStatus("won");
      setHint(null);
      sfx.win();
      buzz([20, 60, 20, 60, 40]);
      const before = totalStars(getState());
      const stars = Math.max(1, heartsRef.current);
      if (game.kind === "practice") setState((s) => ({ ...s, saved: null }));
      else setEarned(recordResult(game.kind === "daily" ? "daily" : "levels", game.id, stars, seconds));
      const after = totalStars(getState());
      const got: Unlock[] = [];
      for (const p of PRESETS) if (p.unlock > before && p.unlock <= after) got.push({ kind: "cat", name: p.name });
      for (const [a, need] of Object.entries(ACCESSORY_UNLOCK))
        if (need > before && need <= after) got.push({ kind: "acc", name: ACCESSORY_NAMES[a as keyof typeof ACCESSORY_NAMES] });
      setUnlocks(got);
      marksRef.current = final;
      setTimeout(() => setShowResult(true), 1100);
    },
    [seconds, game],
  );

  const tryCat = useCallback(
    (cell: number) => {
      const cur = marksRef.current;
      if (cur[cell] === CAT) return;
      const r = Math.floor(cell / n);
      const c = cell % n;
      setHint(null);
      if (solution[r] === c) {
        const next = cur.slice();
        next[cell] = CAT;
        const autoed = new Set<number>();
        if (getState().settings.autoCross)
          for (const j of shadowOf(n, regions, cell))
            if (next[j] === EMPTY) {
              next[j] = CROSS;
              autoed.add(j);
            }
        commit(next);
        setFresh(autoed);
        sfx.cat();
        buzz(14);
        if (next.filter((m) => m === CAT).length === n) finishWin(next);
        else react(["wave", "smug", "blep", "tilt", "snack", "hooray"], 1600);
      } else {
        const next = cur.slice();
        next[cell] = CROSS;
        commit(next);
        setWrong(cell);
        setShake(true);
        setTimeout(() => setShake(false), 420);
        setTimeout(() => setWrong((w) => (w === cell ? null : w)), 900);
        sfx.wrong();
        buzz([30, 40, 30]);
        react(MOOD_POSES.wrong, 2200);
        const left = heartsRef.current - 1;
        heartsRef.current = left;
        setHearts(left);
        setLostHeart(left);
        if (left <= 0) {
          setStatus("lost");
          setHint(null);
          sfx.lose();
          setTimeout(() => setShowResult(true), 700);
        }
      }
    },
    [n, regions, solution, commit, finishWin, react],
  );

  // ---- gestures: tap = ✕, drag = paint ✕, double-tap / long-press = cat
  const gesture = useRef<{ cell: number; paint: Mark; moved: boolean; timer: number } | null>(null);
  const lastTap = useRef<{ cell: number; t: number } | null>(null);

  const onDown = (cell: number) => {
    if (status !== "playing") return;
    const cur = marksRef.current;
    if (cur[cell] === CAT) {
      sfx.tap();
      return;
    }
    if (mode === "cat") {
      tryCat(cell);
      return;
    }
    const now = performance.now();
    if (lastTap.current && lastTap.current.cell === cell && now - lastTap.current.t < 340) {
      // undo the first tap of the double-tap, then seat the cat
      const prev = history.current.pop();
      if (prev) {
        marksRef.current = prev;
        setMarks(prev);
      }
      lastTap.current = null;
      gesture.current = null;
      tryCat(cell);
      return;
    }
    lastTap.current = { cell, t: now };
    const paint: Mark = cur[cell] === CROSS ? EMPTY : CROSS;
    const next = cur.slice();
    next[cell] = paint;
    commit(next);
    setFresh(new Set());
    setHint((h) => (h && h.action === "cross" ? h : null));
    paint === CROSS ? sfx.cross() : sfx.tap();
    buzz(6);
    const timer = window.setTimeout(() => {
      const g = gesture.current;
      if (!g || g.moved || g.cell !== cell) return;
      const prev = history.current.pop();
      if (prev) {
        marksRef.current = prev;
        setMarks(prev);
      }
      gesture.current = null;
      lastTap.current = null;
      tryCat(cell);
    }, 430);
    gesture.current = { cell, paint, moved: false, timer };
  };

  const onEnter = (cell: number) => {
    const g = gesture.current;
    if (!g || status !== "playing") return;
    if (!g.moved) {
      g.moved = true;
      clearTimeout(g.timer);
      lastTap.current = null;
    }
    const cur = marksRef.current;
    if (cur[cell] === CAT || cur[cell] === g.paint) return;
    const next = cur.slice();
    next[cell] = g.paint;
    marksRef.current = next; // part of the same undo step
    setMarks(next);
    buzz(4);
  };

  const onUp = () => {
    if (gesture.current) clearTimeout(gesture.current.timer);
    gesture.current = null;
  };

  const undo = () => {
    const prev = history.current.pop();
    if (!prev || status !== "playing") return;
    marksRef.current = prev;
    setMarks(prev);
    setHint(null);
    setFresh(new Set());
    sfx.tap();
  };

  const clearCrosses = () => {
    const next = marksRef.current.map((m) => (m === CROSS ? EMPTY : m)) as Mark[];
    commit(next);
    setHint(null);
    sfx.tap();
  };

  const restart = () => {
    history.current = [];
    commit(Array<Mark>(n * n).fill(EMPTY), false);
    setHearts(MAX_HEARTS);
    setSeconds(0);
    setHintsUsed(0);
    setStatus("playing");
    setShowResult(false);
    setHint(null);
    setMenu(false);
    setLostHeart(-1);
  };

  const askHint = () => {
    if (status !== "playing") return;
    const cur = marksRef.current;
    const answer = new Set(solution.map((c, r) => r * n + c));
    setHintsUsed((h) => h + 1);
    sfx.hint();
    // 1. a cross on an answer cell
    const bad = cur.findIndex((m, i) => m === CROSS && answer.has(i));
    if (bad >= 0) {
      setHint({ text: "這個 ✕ 好像畫錯了，再想想這一格？", focus: [], target: [bad], action: "clear" });
      return;
    }
    // 2. shadows of seated cats not crossed yet
    for (let i = 0; i < n * n; i++) {
      if (cur[i] !== CAT) continue;
      const open = shadowOf(n, regions, i).filter((j) => cur[j] === EMPTY);
      if (open.length) {
        setHint({
          text: "貓咪的同一列、同一行、同一塊拼布，還有身邊八格，都不能再放貓咪。",
          focus: [i],
          target: open,
          action: "cross",
        });
        return;
      }
    }
    // 3. the next logical deduction
    const s = makeSolver(n, regions);
    const g = newGrid(n, regions);
    for (let i = 0; i < n * n; i++) if (cur[i] === CAT) applyStep(s, g, { technique: "last-spot", place: [i], eliminate: [], focus: [], text: "" });
    for (let i = 0; i < n * n; i++) if (cur[i] === CROSS) g.open[i] = false;
    for (let guard = 0; guard < 200; guard++) {
      const st = nextStep(s, g, true);
      if (!st) break;
      if (st.place.length) {
        setHint({ text: st.text, focus: st.focus, target: st.place, action: "cat" });
        return;
      }
      const todo = st.eliminate.filter((j) => cur[j] === EMPTY);
      if (todo.length) {
        setHint({ text: st.text, focus: st.focus.filter((j) => !todo.includes(j)), target: todo, action: "cross" });
        return;
      }
      applyStep(s, g, st);
    }
    setHint({ text: "看起來都標好了，找找只剩一格的地方吧！", focus: [], target: [], action: "none" });
  };

  const applyHint = () => {
    if (!hint) return;
    if (hint.action === "cat" && hint.target[0] !== undefined) {
      tryCat(hint.target[0]);
    } else if (hint.action === "cross" || hint.action === "clear") {
      const next = marksRef.current.slice();
      for (const j of hint.target) next[j] = hint.action === "cross" ? CROSS : EMPTY;
      commit(next);
      setFresh(new Set(hint.target));
      sfx.cross();
    }
    setHint(null);
  };

  const nextGame: GameRef | null =
    game.kind === "level" && Number(game.id) + 1 < TOTAL_LEVELS ? { kind: "level", id: String(Number(game.id) + 1) } : null;

  const t = title(game);
  const placed = marks.filter((m) => m === CAT).length;
  const focusSet = useMemo(() => new Set(hint?.focus ?? []), [hint]);
  const targetSet = useMemo(() => new Set(hint?.target ?? []), [hint]);
  const best = game.kind === "level" ? getState().levels[game.id] : game.kind === "daily" ? getState().daily[game.id] : undefined;

  return (
    <div className="screen game">
      <header className="topbar">
        <button className="icon-btn" onClick={onExit} aria-label="返回">
          <Icon name="back" />
        </button>
        <div className="topbar-title">
          <div className="t1">{t.title}</div>
          <div className="t2">
            {t.sub} · {DIFFICULTY_NAMES[puzzle.difficulty]}
          </div>
        </div>
        <button className="icon-btn" onClick={() => setMenu(true)} aria-label="選單">
          <Icon name="gear" />
        </button>
      </header>

      <div className="hud">
        <div className="hearts" aria-label={`剩下 ${hearts} 顆愛心`}>
          {Array.from({ length: MAX_HEARTS }, (_, i) => (
            <span key={i} className={i === lostHeart ? "heart-pop" : ""}>
              <HeartIcon full={i < hearts} size={24} />
            </span>
          ))}
        </div>
        <div className="progress-cats" aria-label={`已放 ${placed} / ${n} 隻貓`}>
          <Icon name="paw" size={16} />
          <b>{placed}</b>/{n}
        </div>
        {settings.showTimer ? (
          <div className="timer">
            <Icon name="timer" size={16} />
            {formatTime(seconds)}
          </div>
        ) : (
          <div className="timer" />
        )}
      </div>

      <div className={`board-area ${shake ? "shake" : ""}`}>
        <Board
          n={n}
          regions={regions}
          colors={puzzle.colors}
          marks={marks}
          catFor={catFor}
          interactive={status === "playing"}
          onDown={onDown}
          onEnter={onEnter}
          onUp={onUp}
          focus={focusSet}
          target={targetSet}
          wrong={wrong}
          fresh={fresh}
          won={status === "won"}
          oops={wrong !== null || status === "lost"}
          uid="main"
        />
        {status === "won" && <Confetti />}
      </div>

      <div className="hint-slot">
        <span className="buddy" aria-hidden="true">
          <span key={buddyPose} className="buddy-in">
            <CatArt cat={main} variant="full" pose={buddyPose} />
          </span>
        </span>
        {hint ? (
          <div className="hint-card" role="status">
            <span className="hint-icon">
              <Icon name="bulb" size={18} />
            </span>
            <p>{hint.text}</p>
            {hint.action !== "none" && (
              <button className="btn small primary" onClick={applyHint}>
                {hint.action === "cat" ? "放貓咪" : hint.action === "clear" ? "擦掉" : "標上 ✕"}
              </button>
            )}
            <button className="icon-btn ghost tiny" onClick={() => setHint(null)} aria-label="關閉提示">
              <Icon name="close" size={16} />
            </button>
          </div>
        ) : (
          <p className="tip">{mode === "cat" ? "放貓模式：點一下就放貓咪" : "點一下標 ✕ · 拖曳連續標 · 點兩下或長按放貓咪"}</p>
        )}
      </div>

      <nav className="toolbar">
        <button className="tool" onClick={undo} disabled={status !== "playing"}>
          <Icon name="undo" />
          <span>復原</span>
        </button>
        <button className="tool" onClick={clearCrosses} disabled={status !== "playing"}>
          <Icon name="eraser" />
          <span>清除 ✕</span>
        </button>
        <div className="mode-switch" role="radiogroup" aria-label="點擊模式">
          <button role="radio" aria-checked={mode === "mark"} className={mode === "mark" ? "on" : ""} onClick={() => setMode("mark")}>
            <Icon name="cross" size={18} stroke={2.6} />
          </button>
          <button role="radio" aria-checked={mode === "cat"} className={mode === "cat" ? "on" : ""} onClick={() => setMode("cat")}>
            <span className="mode-cat">
              <CatArt cat={main} />
            </span>
          </button>
        </div>
        <button className="tool" onClick={askHint} disabled={status !== "playing"}>
          <Icon name="bulb" />
          <span>提示{hintsUsed ? ` ${hintsUsed}` : ""}</span>
        </button>
      </nav>

      <Sheet open={menu} onClose={() => setMenu(false)} title="遊戲選單">
        <div className="menu-list">
          <div className="row">
            <span className="row-text">
              <span className="row-label">自動標記 ✕</span>
              <span className="row-hint">放好貓咪後自動標出不能放的格子</span>
            </span>
            <Toggle on={settings.autoCross} onChange={(v) => updateSettings({ autoCross: v })} label="自動標記" />
          </div>
          <div className="row">
            <span className="row-text">
              <span className="row-label">音效</span>
            </span>
            <Toggle on={settings.sound} onChange={(v) => updateSettings({ sound: v })} label="音效" />
          </div>
          <div className="row">
            <span className="row-text">
              <span className="row-label">顯示計時</span>
            </span>
            <Toggle on={settings.showTimer} onChange={(v) => updateSettings({ showTimer: v })} label="顯示計時" />
          </div>
        </div>
        <div className="sheet-actions">
          <button className="btn secondary" onClick={() => { setMenu(false); setHowto(true); }}>
            <Icon name="info" size={18} /> 玩法說明
          </button>
          <button className="btn secondary" onClick={restart}>
            <Icon name="restart" size={18} /> 重新開始
          </button>
        </div>
      </Sheet>

      <Sheet open={howto} onClose={() => { setHowto(false); updateSettings({ tutorialDone: true }); }} title="怎麼玩">
        <HowTo onDone={() => { setHowto(false); updateSettings({ tutorialDone: true }); }} />
      </Sheet>

      <Sheet open={showResult && status === "won"} dismissable={false} className="result">
        <div className="result-hero">
          <div className="result-cats">
            {[0, 1, 2].map((k) => (
              <div key={k} className={`rc rc${k}`}>
                <CatArt cat={catFor(k)} variant="full" pose={k === 1 ? endPose : MOOD_POSES.clear[(MOOD_POSES.clear.indexOf(endPose as never) + k * 3) % MOOD_POSES.clear.length]} />
              </div>
            ))}
          </div>
          <h2 className="result-title">拼好了！</h2>
          <div className="result-stars">
            {[0, 1, 2].map((k) => (
              <span key={k} className="rs" style={{ animationDelay: `${200 + k * 180}ms` }}>
                <StarIcon filled={k < Math.max(1, hearts)} size={40} />
              </span>
            ))}
          </div>
          <div className="result-stats">
            <div>
              <span>用時</span>
              <b>{formatTime(seconds)}</b>
            </div>
            <div>
              <span>最佳</span>
              <b>{best ? formatTime(Math.min(best.best, seconds)) : formatTime(seconds)}</b>
            </div>
            <div>
              <span>提示</span>
              <b>{hintsUsed}</b>
            </div>
          </div>
          {earned.length > 0 && <NewStickers ids={earned} />}
          {unlocks.length > 0 && (
            <div className="unlock-banner">
              <Icon name="sparkle" size={18} />
              解鎖了 {unlocks.map((u) => (u.kind === "cat" ? `貓咪「${u.name}」` : `配件「${u.name}」`)).join("、")}！
            </div>
          )}
        </div>
        <div className="sheet-actions">
          {nextGame ? (
            <button className="btn primary big" onClick={() => onNext(nextGame)}>
              下一關 <Icon name="chevron" size={18} />
            </button>
          ) : game.kind === "practice" ? (
            <button className="btn primary big" onClick={() => onNext({ kind: "practice", id: String(Date.now()), size: n })}>
              再來一盤 <Icon name="dice" size={18} />
            </button>
          ) : null}
          <button className="btn secondary" onClick={onExit}>
            {game.kind === "level" ? "回關卡列表" : "回首頁"}
          </button>
        </div>
      </Sheet>

      <Sheet open={showResult && status === "lost"} dismissable={false} className="result">
        <div className="result-hero">
          <div className="lost-cat">
            <CatArt cat={main} variant="full" pose={endPose} />
          </div>
          <h2 className="result-title">愛心用完了</h2>
          <p className="muted center">貓咪們先去睡個午覺，休息一下再挑戰吧。</p>
        </div>
        <div className="sheet-actions">
          <button className="btn primary big" onClick={restart}>
            <Icon name="restart" size={18} /> 重新挑戰
          </button>
          <button className="btn secondary" onClick={onExit}>
            離開
          </button>
        </div>
      </Sheet>
    </div>
  );
}

function NewStickers({ ids }: { ids: string[] }) {
  const cats = useStore((s) => s.cats);
  const main = useStore(mainCat);
  return (
    <div className="new-stickers">
      <div className="ns-label">得到新貼紙！</div>
      <div className="ns-row">
        {ids.map((id, i) => {
          const { species, pose } = parseSticker(id);
          return (
            <div key={id} className="ns" style={{ animationDelay: `${700 + i * 260}ms`, ["--rot" as string]: `${i % 2 ? 5 : -6}deg` }}>
              <span className="sticker-art">
                <CatArt cat={modelFor(cats, main, species)} variant="full" pose={pose} />
              </span>
              <b>{SPECIES_NAMES[species]}・{POSE_NAMES[pose]}</b>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Confetti() {
  const bits = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        left: (i * 37) % 100,
        delay: (i % 9) * 70,
        dur: 1100 + ((i * 53) % 700),
        kind: i % 3,
        hue: ["#e9b44c", "#d9573b", "#8fa58a", "#6f8fa8", "#2b2622"][i % 5],
        rot: (i * 47) % 360,
      })),
    [],
  );
  return (
    <div className="confetti" aria-hidden="true">
      {bits.map((b, i) => (
        <span
          key={i}
          className={`bit k${b.kind}`}
          style={{ left: `${b.left}%`, animationDelay: `${b.delay}ms`, animationDuration: `${b.dur}ms`, background: b.hue, transform: `rotate(${b.rot}deg)` }}
        />
      ))}
    </div>
  );
}
