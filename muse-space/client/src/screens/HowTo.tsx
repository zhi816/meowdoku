import { useMemo, useState } from "react";
import { CatArt } from "../cats/CatArt";
import { Board } from "../components/Board";
import { HeartIcon, Icon } from "../components/Icon";
import { decode } from "../engine/generate";
import { shadowOf } from "../engine/solver";
import { CAT, CROSS, EMPTY, type Mark } from "../engine/types";
import { LEVELS } from "../data/levels";
import { mainCat, useStore } from "../state/store";

export function HowTo({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const cats = useStore((s) => s.cats);
  const main = useStore(mainCat);
  const p = useMemo(() => decode("howto", LEVELS[0]!), []);
  const n = p.n;
  const solved = p.solution.map((c, r) => r * n + c);

  const slides = useMemo(() => {
    const all = Array<Mark>(n * n).fill(EMPTY);
    const full = all.slice();
    solved.forEach((i) => (full[i] = CAT));
    const one = all.slice();
    const pick = solved[2]!;
    one[pick] = CAT;
    for (const j of shadowOf(n, p.regions, pick)) one[j] = CROSS;
    const row = all.slice();
    const r1 = solved[1]!;
    row[r1] = CAT;
    for (let c = 0; c < n; c++) if (Math.floor(r1 / n) * n + c !== r1) row[Math.floor(r1 / n) * n + c] = CROSS;
    for (let r = 0; r < n; r++) if (r * n + (r1 % n) !== r1) row[r * n + (r1 % n)] = CROSS;
    const neigh = all.slice();
    neigh[pick] = CAT;
    const pr = Math.floor(pick / n);
    const pc = pick % n;
    const ring = new Set<number>();
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        const rr = pr + dr;
        const cc = pc + dc;
        if ((dr || dc) && rr >= 0 && rr < n && cc >= 0 && cc < n) {
          neigh[rr * n + cc] = CROSS;
          ring.add(rr * n + cc);
        }
      }
    const patchCells = new Set(p.regions.map((g, i) => (g === p.regions[pick] ? i : -1)).filter((i) => i >= 0));
    return [
      { title: "每塊拼布，剛好一隻貓", text: "棋盤被縫成好幾塊花布，每一塊都要住進一隻貓咪。", marks: full, focus: new Set<number>() },
      { title: "每一列、每一行也只能一隻", text: "就像數獨，同一橫列和同一直行都不能有兩隻貓。", marks: row, focus: new Set([r1]) },
      { title: "貓咪不喜歡擠在一起", text: "兩隻貓咪不能相鄰，斜角也不行。", marks: neigh, focus: ring },
      { title: "點擊來推理", text: "", marks: one, focus: patchCells },
    ];
  }, [n, p.regions, solved]);

  const s = slides[step]!;
  const last = step === slides.length - 1;
  return (
    <div className="howto">
      <div className="howto-board">
        <Board n={n} regions={p.regions} colors={p.colors} marks={s.marks} catFor={(g) => cats[g % cats.length] ?? main} focus={s.focus} uid="howto" />
      </div>
      <h3>{s.title}</h3>
      {last ? (
        <ul className="howto-controls">
          <li>
            <span className="hc-icon"><Icon name="cross" size={16} stroke={2.6} /></span>點一下：標記 ✕（再點一下擦掉），可以拖曳連續標
          </li>
          <li>
            <span className="hc-icon cat"><CatArt cat={main} /></span>點兩下或長按：放貓咪
          </li>
          <li>
            <span className="hc-icon"><HeartIcon size={18} /></span>貓咪放錯會少一顆愛心，三顆用完就要重來
          </li>
          <li>
            <span className="hc-icon"><Icon name="bulb" size={16} /></span>卡住了就按提示，會告訴你為什麼
          </li>
        </ul>
      ) : (
        <p className="muted">{s.text}</p>
      )}
      <div className="howto-nav">
        <div className="dots">
          {slides.map((_, i) => (
            <span key={i} className={i === step ? "on" : ""} />
          ))}
        </div>
        <div className="howto-btns">
          {step > 0 && (
            <button className="btn secondary" onClick={() => setStep(step - 1)}>
              上一步
            </button>
          )}
          <button className="btn primary" onClick={() => (last ? onDone() : setStep(step + 1))}>
            {last ? "開始玩" : "下一步"}
          </button>
        </div>
      </div>
    </div>
  );
}
