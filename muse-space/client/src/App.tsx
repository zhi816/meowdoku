import { useEffect, useState } from "react";
import { Icon } from "./components/Icon";
import type { GameRef } from "./data/puzzles";
import { Album } from "./screens/Album";
import { Game } from "./screens/Game";
import { Home } from "./screens/Home";
import { Levels } from "./screens/Levels";
import { LogoMark } from "./screens/Logo";
import { Settings } from "./screens/Settings";
import { Studio } from "./screens/Studio";
import { initStore, useStore, useSyncStatus } from "./state/store";

type Tab = "home" | "levels" | "album" | "cats" | "settings";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "home", label: "首頁", icon: "home" },
  { id: "levels", label: "關卡", icon: "grid" },
  { id: "album", label: "貼紙", icon: "sticker" },
  { id: "cats", label: "貓咪", icon: "paw" },
  { id: "settings", label: "設定", icon: "gear" },
];

export function App() {
  const [tab, setTab] = useState<Tab>("home");
  const [game, setGame] = useState<GameRef | null>(null);
  const [gameNonce, setGameNonce] = useState(0);
  const newStickers = useStore((s) => s.newStickers.length);
  // Player state lives in the space database; wait for it before playing so
  // a fresh in-memory copy can never overwrite saved progress.
  const sync = useSyncStatus();
  useEffect(() => {
    void initStore();
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector(".scroller")?.scrollTo(0, 0);
  }, [tab]);

  const play = (g: GameRef) => {
    setGame(g);
    setGameNonce((x) => x + 1);
  };

  if (sync !== "ready") {
    return (
      <div className="app">
        <main className="scroller">
          <div className="screen center" style={{ alignItems: "center", paddingTop: 72 }}>
            <LogoMark size={72} />
            <h1>貓咪拼布</h1>
            {sync === "loading" ? (
              <p className="muted">正在鋪拼布被…</p>
            ) : (
              <>
                <p className="muted">進度載入失敗，請檢查網路後再試一次。</p>
                <button className="btn primary" onClick={() => void initStore()}>
                  重新載入
                </button>
              </>
            )}
          </div>
        </main>
      </div>
    );
  }

  if (game) {
    return (
      <div className="app">
        <Game
          key={`${game.kind}:${game.id}:${gameNonce}`}
          game={game}
          onExit={() => {
            if (game.kind === "level") setTab("levels");
            setGame(null);
          }}
          onNext={play}
        />
      </div>
    );
  }

  return (
    <div className="app">
      <main className="scroller">
        {tab === "home" && <Home play={play} goCats={() => setTab("cats")} goLevels={() => setTab("levels")} goAlbum={() => setTab("album")} />}
        {tab === "album" && <Album />}
        {tab === "levels" && <Levels play={play} />}
        {tab === "cats" && <Studio />}
        {tab === "settings" && <Settings />}
      </main>
      <nav className="tabbar" aria-label="主選單">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? "on" : ""} onClick={() => setTab(t.id)} aria-current={tab === t.id ? "page" : undefined}>
            <Icon name={t.icon} size={22} stroke={tab === t.id ? 2.3 : 1.9} />
            <span>{t.label}</span>
            {t.id === "album" && newStickers > 0 && tab !== "album" && <i className="tab-badge">{newStickers}</i>}
          </button>
        ))}
      </nav>
    </div>
  );
}
