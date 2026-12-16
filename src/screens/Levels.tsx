import { useEffect, useRef, useState } from "react";
import { Icon, StarIcon } from "../components/Icon";
import { Segmented } from "../components/ui";
import { CatArt } from "../cats/CatArt";
import { CHAPTERS, TOTAL_LEVELS, hostOf } from "../data/chapters";
import type { GameRef } from "../data/puzzles";
import { useStore } from "../state/store";

export function Levels({ play }: { play: (g: GameRef) => void }) {
  const levels = useStore((s) => s.levels);
  const [practice, setPractice] = useState(7);
  const currentRef = useRef<HTMLButtonElement>(null);
  let next = 0;
  while (next < TOTAL_LEVELS && levels[String(next)]) next++;

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: "center" });
  }, []);

  let start = 0;
  return (
    <div className="screen levels">
      <header className="page-head">
        <h1>關卡</h1>
        <p className="muted">
          已完成 {Object.keys(levels).length} / {TOTAL_LEVELS} 關
        </p>
      </header>

      <section className="card practice">
        <div className="practice-top">
          <div>
            <div className="eyebrow">
              <Icon name="dice" size={14} /> 自由練習
            </div>
            <div className="muted small">隨機出一盤，不影響進度</div>
          </div>
          <button className="btn small primary" onClick={() => play({ kind: "practice", id: String(Date.now()), size: practice })}>
            開始
          </button>
        </div>
        <Segmented
          value={practice}
          onChange={setPractice}
          options={[5, 6, 7, 8, 9, 10].map((v) => ({ value: v, label: `${v}×${v}` }))}
        />
      </section>

      {CHAPTERS.map((ch) => {
        const first = start;
        start += ch.count;
        let stars = 0;
        for (let i = 0; i < ch.count; i++) stars += levels[String(first + i)]?.stars ?? 0;
        const chapterLocked = first > next;
        return (
          <section key={ch.id} className={`chapter ${chapterLocked ? "locked" : ""}`}>
            <div className="chapter-head">
              <span className="ch-emoji">
                <CatArt cat={hostOf(ch)} />
              </span>
              <div>
                <h3>{ch.name}</h3>
                <span className="muted small">
                  {ch.en} · {ch.size}×{ch.size}
                </span>
              </div>
              <span className="ch-stars">
                <StarIcon size={14} />
                {stars}/{ch.count * 3}
              </span>
            </div>
            <div className="level-grid">
              {Array.from({ length: ch.count }, (_, i) => {
                const lv = first + i;
                const res = levels[String(lv)];
                const locked = lv > next;
                const isNext = lv === next;
                return (
                  <button
                    key={lv}
                    ref={isNext ? currentRef : undefined}
                    className={`lv ${res ? "done" : ""} ${locked ? "locked" : ""} ${isNext ? "next" : ""}`}
                    disabled={locked}
                    onClick={() => play({ kind: "level", id: String(lv) })}
                    aria-label={`第 ${lv + 1} 關${res ? `，${res.stars} 星` : locked ? "，未解鎖" : ""}`}
                  >
                    {locked ? <Icon name="lock" size={14} /> : <span className="lv-n">{lv + 1}</span>}
                    {res && (
                      <span className="lv-stars">
                        {[0, 1, 2].map((k) => (
                          <StarIcon key={k} size={9} filled={k < res.stars} />
                        ))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
