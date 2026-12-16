import { useMemo } from "react";
import { CatArt } from "../cats/CatArt";
import { Icon, StarIcon } from "../components/Icon";
import { CHAPTERS, TOTAL_LEVELS, chapterOf, hostOf } from "../data/chapters";
import { dailySize, type GameRef } from "../data/puzzles";
import { STICKER_TOTAL, modelFor, parseSticker } from "../state/stickers";
import { dailyStreak, dateKey, mainCat, totalStars, useStore } from "../state/store";
import { Logo } from "./Logo";

const GREETINGS = ["今天也一起拼拼看吧！", "我幫你暖好被窩了～", "要不要來動動腦？", "喵！今天的拼布好可愛", "先摸摸我再開始嘛"];

export function Home({ play, goCats, goLevels, goAlbum }: { play: (g: GameRef) => void; goCats: () => void; goLevels: () => void; goAlbum: () => void }) {
  const state = useStore((s) => s);
  const cat = mainCat(state);
  const stars = totalStars(state);
  const today = dateKey(new Date());
  const streak = dailyStreak(state, today);
  const dailyDone = state.daily[today];
  const greeting = useMemo(() => GREETINGS[new Date().getDate() % GREETINGS.length]!, []);

  let next = 0;
  while (next < TOTAL_LEVELS && state.levels[String(next)]) next++;
  const allDone = next >= TOTAL_LEVELS;
  const cur = chapterOf(Math.min(next, TOTAL_LEVELS - 1));
  const resumeLevel = state.saved?.key.startsWith("level:") ? state.saved.key.slice(6) : null;
  const target = resumeLevel ?? String(Math.min(next, TOTAL_LEVELS - 1));
  const targetInfo = chapterOf(Number(target));

  // last 7 days for the daily strip
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const k = dateKey(d);
    return { k, day: "日一二三四五六"[d.getDay()]!, done: !!state.daily[k], today: k === today };
  });

  return (
    <div className="screen home">
      <header className="home-head">
        <Logo />
        <div className="star-pill" aria-label={`共 ${stars} 顆星`}>
          <StarIcon size={18} />
          <b>{stars}</b>
        </div>
      </header>

      <button className="hero" onClick={goCats} aria-label="打扮我的貓咪">
        <div className="hero-bubble">{greeting}</div>
        <div className="hero-cat">
          <CatArt cat={cat} variant="full" blink />
        </div>
        <div className="hero-cushion" />
        <div className="hero-name">
          {cat.name}
          <span>
            <Icon name="edit" size={14} /> 打扮
          </span>
        </div>
      </button>

      <button className="cta" onClick={() => play({ kind: "level", id: target })}>
        <span className="cta-icon">
          <Icon name="play" size={22} />
        </span>
        <span className="cta-text">
          <b>{resumeLevel ? "繼續" : allDone ? "重玩" : next === 0 ? "開始遊戲" : "下一關"} · 第 {Number(target) + 1} 關</b>
          <small>
            {targetInfo.chapter.name} · {targetInfo.chapter.size}×{targetInfo.chapter.size}
          </small>
        </span>
        <Icon name="chevron" size={20} />
      </button>

      <section className="card daily">
        <div className="daily-top">
          <div>
            <div className="eyebrow">
              <Icon name="calendar" size={14} /> 每日拼布
            </div>
            <div className="daily-title">
              {Number(today.slice(5, 7))} 月 {Number(today.slice(8))} 日 · {dailySize(today)}×{dailySize(today)}
            </div>
          </div>
          <div className={`streak ${streak ? "hot" : ""}`}>
            <Icon name="flame" size={16} />
            連續 {streak} 天
          </div>
        </div>
        <div className="week">
          {week.map((w) => (
            <div key={w.k} className={`wd ${w.done ? "done" : ""} ${w.today ? "today" : ""}`}>
              <span>{w.day}</span>
              <i>{w.done ? <Icon name="check" size={12} stroke={3} /> : null}</i>
            </div>
          ))}
        </div>
        {dailyDone ? (
          <div className="daily-done">
            <span>
              今天完成了 {[0, 1, 2].map((k) => <StarIcon key={k} size={14} filled={k < dailyDone.stars} />)}
            </span>
            <button className="btn small secondary" onClick={() => play({ kind: "daily", id: today })}>
              再玩一次
            </button>
          </div>
        ) : (
          <button className="btn primary block" onClick={() => play({ kind: "daily", id: today })}>
            開始今天的挑戰
          </button>
        )}
      </section>

      <button className="album-card" onClick={goAlbum}>
        <span className="ac-head">
          <b>貼紙冊</b>
          <span>
            {state.stickers.length} / {STICKER_TOTAL}
            {state.newStickers.length > 0 && <i className="ac-new">{state.newStickers.length} 張新的</i>}
          </span>
        </span>
        <span className="ac-row">
          {state.stickers
            .slice(-4)
            .reverse()
            .map((id, i) => {
              const { species, pose } = parseSticker(id);
              return (
                <span key={id} className="ac-sticker" style={{ ["--rot" as string]: `${[-6, 4, -3, 6][i]}deg` }}>
                  <CatArt cat={modelFor(state.cats, cat, species)} variant="full" pose={pose} fx={false} />
                </span>
              );
            })}
          {Array.from({ length: Math.max(1, 4 - state.stickers.length) }, (_, i) => (
            <span key={`q${i}`} className="ac-sticker ac-empty">
              ?
            </span>
          ))}
        </span>
      </button>

      <section className="chapters-strip">
        <div className="section-head">
          <h3>拼布之旅</h3>
          <button className="link" onClick={goLevels}>
            全部關卡 <Icon name="chevron" size={14} />
          </button>
        </div>
        <div className="strip">
          {CHAPTERS.map((ch) => {
            const start = CHAPTERS.slice(0, ch.id).reduce((a, c) => a + c.count, 0);
            let done = 0;
            for (let i = 0; i < ch.count; i++) if (state.levels[String(start + i)]) done++;
            const locked = start > next;
            return (
              <button key={ch.id} className={`chip-card ${locked ? "locked" : ""} ${cur.chapter.id === ch.id ? "current" : ""}`} onClick={goLevels}>
                <span className="cc-emoji">{locked ? <Icon name="lock" size={18} /> : <CatArt cat={hostOf(ch)} />}</span>
                <span className="cc-name">{ch.name}</span>
                <span className="cc-size">{ch.size}×{ch.size}</span>
                <span className="bar">
                  <i style={{ width: `${(done / ch.count) * 100}%` }} />
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
