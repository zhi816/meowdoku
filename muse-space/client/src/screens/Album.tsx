import { useEffect, useMemo, useState } from "react";
import { CatArt } from "../cats/CatArt";
import { POSES, type PoseGroup } from "../cats/poses";
import { SPECIES_NAMES } from "../cats/presets";
import type { Species } from "../cats/types";
import { Sheet } from "../components/ui";
import { SPECIES_ORDER, STICKER_TOTAL, modelFor, parseSticker, stickerId } from "../state/stickers";
import { mainCat, seeStickers, setState, useStore } from "../state/store";

const GROUPS: PoseGroup[] = ["日常", "有梗", "心情", "道具"];
const tilt = (i: number) => [-3, 2, -1, 3, -2, 1][i % 6]!;

export function Album() {
  const cats = useStore((s) => s.cats);
  const main = useStore(mainCat);
  const owned = useStore((s) => s.stickers);
  const fresh = useStore((s) => s.newStickers);
  const [page, setPage] = useState<Species>(main.species);
  const [open, setOpen] = useState<string | null>(null);
  // remember which were new when the album opened, then mark them seen
  const [freshAtOpen] = useState(() => new Set(fresh));
  useEffect(() => {
    seeStickers();
  }, []);

  const have = useMemo(() => new Set(owned), [owned]);
  const model = modelFor(cats, main, page);
  const countOf = (sp: Species) => POSES.filter((p) => have.has(stickerId(sp, p.id))).length;
  const sel = open ? parseSticker(open) : null;

  return (
    <div className="screen album">
      <header className="page-head">
        <h1>貼紙冊</h1>
        <p className="muted">
          已收集 {owned.length} / {STICKER_TOTAL} 張 · 過關、拿三顆星、完成每日拼布都能得到新貼紙
        </p>
        <div className="bar big">
          <i style={{ width: `${(owned.length / STICKER_TOTAL) * 100}%` }} />
        </div>
      </header>

      <div className="album-tabs" role="tablist" aria-label="動物">
        {SPECIES_ORDER.map((sp) => (
          <button key={sp} role="tab" aria-selected={page === sp} className={page === sp ? "on" : ""} onClick={() => setPage(sp)}>
            <span className="at-face">
              <CatArt cat={modelFor(cats, main, sp)} />
            </span>
            <span className="at-name">{SPECIES_NAMES[sp]}</span>
            <small>
              {countOf(sp)}/{POSES.length}
            </small>
          </button>
        ))}
      </div>

      {GROUPS.map((g) => (
        <section key={g} className="album-page">
          <h3 className="album-group">
            <span>{g}</span>
          </h3>
          <div className="sticker-grid">
            {POSES.filter((p) => p.group === g).map((p, i) => {
              const id = stickerId(page, p.id);
              const got = have.has(id);
              return got ? (
                <button key={id} className={`slot got ${freshAtOpen.has(id) ? "fresh" : ""}`} style={{ ["--rot" as string]: `${tilt(i)}deg` }} onClick={() => setOpen(id)}>
                  <span className="sticker-art">
                    <CatArt cat={model} variant="full" pose={p.id} fx={false} />
                  </span>
                  <span className="slot-name">{p.name}</span>
                </button>
              ) : (
                <div key={id} className="slot empty" aria-label="還沒收集">
                  <span className="sticker-art ghost">
                    <CatArt cat={model} variant="full" pose={p.id} fx={false} />
                  </span>
                  <span className="slot-name">？？？</span>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      <Sheet open={!!sel} onClose={() => setOpen(null)} title={sel ? `${SPECIES_NAMES[sel.species]}・${POSES.find((p) => p.id === sel.pose)?.name}` : ""}>
        {sel && (
          <div className="sticker-detail">
            <div className="sticker-big">
              <CatArt cat={modelFor(cats, main, sel.species)} variant="full" pose={sel.pose} />
            </div>
            <div className="sheet-actions">
              <button
                className="btn primary big"
                onClick={() => {
                  setState((s) => ({ ...s, cats: s.cats.map((c) => (c.id === s.mainCat ? { ...c, pose: sel.pose } : c)) }));
                  setOpen(null);
                }}
              >
                讓{main.name}擺這個姿勢
              </button>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}
