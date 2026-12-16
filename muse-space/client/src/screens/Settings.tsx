import { useState } from "react";
import { Icon } from "../components/Icon";
import { Row, Segmented, Sheet, Toggle } from "../components/ui";
import { TOTAL_LEVELS } from "../data/chapters";
import { resetProgress, totalStars, updateSettings, useStore } from "../state/store";
import { HowTo } from "./HowTo";
import { LogoMark } from "./Logo";

export function Settings() {
  const st = useStore((s) => s.settings);
  const levels = useStore((s) => Object.keys(s.levels).length);
  const dailies = useStore((s) => Object.keys(s.daily).length);
  const stars = useStore(totalStars);
  const [howto, setHowto] = useState(false);
  const [reset, setReset] = useState(false);

  return (
    <div className="screen settings">
      <header className="page-head">
        <h1>設定</h1>
      </header>

      <section className="stats card">
        <div>
          <b>{levels}</b>
          <span>/ {TOTAL_LEVELS} 關</span>
        </div>
        <div>
          <b>{stars}</b>
          <span>星星</span>
        </div>
        <div>
          <b>{dailies}</b>
          <span>每日挑戰</span>
        </div>
      </section>

      <h3 className="group-title">遊戲</h3>
      <div className="group">
        <Row icon="sparkle" label="自動標記 ✕" hint="放好貓咪後，自動標出不能放的格子">
          <Toggle on={st.autoCross} onChange={(v) => updateSettings({ autoCross: v })} label="自動標記" />
        </Row>
        <Row icon="timer" label="顯示計時">
          <Toggle on={st.showTimer} onChange={(v) => updateSettings({ showTimer: v })} label="顯示計時" />
        </Row>
        <div className="row stack">
          <span className="row-icon">
            <Icon name="paw" size={18} />
          </span>
          <span className="row-text">
            <span className="row-label">棋盤上的貓咪</span>
            <Segmented
              value={st.squad}
              onChange={(v) => updateSettings({ squad: v })}
              options={[
                { value: "squad", label: "全員輪流" },
                { value: "one", label: "只有主角" },
              ]}
            />
          </span>
        </div>
      </div>

      <h3 className="group-title">聲音與觸感</h3>
      <div className="group">
        <Row icon="sound" label="音效">
          <Toggle on={st.sound} onChange={(v) => updateSettings({ sound: v })} label="音效" />
        </Row>
        <Row icon="vibrate" label="震動回饋" hint="iPhone（iOS 18 以上）與 Android">
          <Toggle on={st.haptics} onChange={(v) => updateSettings({ haptics: v })} label="震動" />
        </Row>
      </div>

      <h3 className="group-title">其他</h3>
      <div className="group">
        <Row icon="info" label="玩法說明" onClick={() => setHowto(true)} />
        <Row icon="restart" label="重設遊戲進度" hint="貓咪造型會保留" onClick={() => setReset(true)} />
      </div>

      <div className="about">
        <LogoMark size={44} />
        <b>貓咪拼布 Purrquilt</b>
        <span className="muted small">v1.0 · 原創貓咪與關卡 · 進度保存在空間</span>
      </div>

      <Sheet open={howto} onClose={() => setHowto(false)} title="怎麼玩">
        <HowTo onDone={() => setHowto(false)} />
      </Sheet>
      <Sheet open={reset} onClose={() => setReset(false)} title="重設遊戲進度？">
        <p className="muted pad">所有關卡星星、每日紀錄都會清空，貓咪造型會保留。</p>
        <div className="sheet-actions">
          <button className="btn danger" onClick={() => { resetProgress(); setReset(false); }}>
            確定重設
          </button>
          <button className="btn secondary" onClick={() => setReset(false)}>
            取消
          </button>
        </div>
      </Sheet>
    </div>
  );
}
