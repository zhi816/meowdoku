import { useState, type ReactNode } from "react";
import { buzz, sfx } from "../audio";
import { CatArt } from "../cats/CatArt";
import {
  ACCESSORY_NAMES,
  ACCESSORY_UNLOCK,
  ACC_COLORS,
  EYE_COLORS,
  FUR_COLORS,
  PATTERN_COLORS,
  PATTERN_NAMES,
  PRESETS,
  presetToStyle,
} from "../cats/presets";
import type { Accessory, CatStyle, Ears, Eyes, Face, Mouth, Pattern } from "../cats/types";
import { Icon, StarIcon } from "../components/Icon";
import { Sheet, Toggle } from "../components/ui";
import { setState, totalStars, useStore } from "../state/store";

const TABS = ["範本", "臉型", "毛色", "花紋", "眼睛", "表情", "配件"] as const;
type Tab = (typeof TABS)[number];
const MAX_CATS = 9;

const FACES: [Face, string][] = [
  ["mochi", "麻糬圓"],
  ["classic", "經典"],
  ["slender", "瓜子臉"],
  ["fluffy", "蓬蓬毛"],
];
const EARS: [Ears, string][] = [
  ["pointy", "尖耳"],
  ["round", "圓耳"],
  ["fold", "摺耳"],
  ["tufted", "簇毛耳"],
];
const EYES: [Eyes, string][] = [
  ["sparkle", "閃亮"],
  ["gem", "星星"],
  ["almond", "杏仁"],
  ["happy", "笑瞇瞇"],
  ["sleepy", "想睡"],
  ["wink", "眨眼"],
];
const MOUTHS: [Mouth, string][] = [
  ["omega", "ω 嘴"],
  ["smile", "微笑"],
  ["tiny", "小嘴"],
  ["open", "開心"],
  ["fang", "小虎牙"],
];
const NOSES = ["#f08a9c", "#e46b7f", "#d98c9a", "#c98aa0", "#9a6b5c", "#3a3337"];
const MUZZLES = ["#ffffff", "#fff4e6", "#fbf3e8", "#f3e5d2", "#e4e8ef", "#4a4247", "#ffeef1"];

const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)]!;

export function Studio() {
  const cats = useStore((s) => s.cats);
  const mainId = useStore((s) => s.mainCat);
  const stars = useStore(totalStars);
  const [selId, setSelId] = useState(mainId);
  const [tab, setTab] = useState<Tab>("範本");
  const [confirmDel, setConfirmDel] = useState(false);
  const [bounce, setBounce] = useState(0);
  const cat = cats.find((c) => c.id === selId) ?? cats[0]!;

  const update = (p: Partial<CatStyle>) => {
    setState((s) => ({ ...s, cats: s.cats.map((c) => (c.id === cat.id ? { ...c, ...p } : c)) }));
  };
  const poke = () => {
    setBounce((b) => b + 1);
    sfx.tap();
    buzz(6);
  };

  const addCat = () => {
    if (cats.length >= MAX_CATS) return;
    const unlocked = PRESETS.filter((p) => p.unlock <= stars && !cats.some((c) => c.name === p.name));
    const base = presetToStyle(unlocked[0] ?? PRESETS[0]!);
    const id = `cat-${Date.now().toString(36)}`;
    setState((s) => ({ ...s, cats: [...s.cats, { ...base, id, name: unlocked[0] ? base.name : `貓咪 ${s.cats.length + 1}` }] }));
    setSelId(id);
    setTab("範本");
    sfx.cat();
  };

  const removeCat = () => {
    if (cats.length <= 1) return;
    const rest = cats.filter((c) => c.id !== cat.id);
    setState((s) => ({ ...s, cats: rest, mainCat: s.mainCat === cat.id ? rest[0]!.id : s.mainCat }));
    setSelId(rest[0]!.id);
    setConfirmDel(false);
  };

  const randomize = () => {
    const accs = (Object.keys(ACCESSORY_UNLOCK) as Accessory[]).filter((a) => ACCESSORY_UNLOCK[a] <= stars);
    const eyeColor = pick(EYE_COLORS);
    const fur = pick(FUR_COLORS);
    update({
      face: pick(FACES)[0],
      ears: pick(EARS)[0],
      maturity: Math.floor(Math.random() * 101),
      fur,
      muzzle: pick(MUZZLES),
      pattern: pick(Object.keys(PATTERN_NAMES) as Pattern[]),
      patternColor: pick(PATTERN_COLORS),
      patternColor2: pick(PATTERN_COLORS),
      eyes: pick(EYES)[0],
      eyeColor,
      eyeColor2: Math.random() < 0.12 ? pick(EYE_COLORS) : eyeColor,
      mouth: pick(MOUTHS)[0],
      blush: Math.random() < 0.6,
      lashes: Math.random() < 0.4,
      accessory: pick(accs),
      accColor: pick(ACC_COLORS),
    });
    poke();
  };

  const odd = cat.eyeColor2 !== cat.eyeColor;

  return (
    <div className="screen studio">
      <header className="page-head row-head">
        <div>
          <h1>我的貓咪</h1>
          <p className="muted">
            {cats.length} / {MAX_CATS} 隻 · 棋盤上會輪流出場
          </p>
        </div>
        <div className="star-pill">
          <StarIcon size={18} />
          <b>{stars}</b>
        </div>
      </header>

      <div className="roster" role="listbox" aria-label="選擇貓咪">
        {cats.map((c) => (
          <button key={c.id} role="option" aria-label={c.name || "貓咪"} aria-selected={c.id === cat.id} className={`roster-cat ${c.id === cat.id ? "sel" : ""}`} onClick={() => setSelId(c.id)}>
            <CatArt cat={c} />
            {c.id === mainId && (
              <span className="main-badge" aria-label="主角">
                <Icon name="crown" size={11} stroke={2.4} />
              </span>
            )}
          </button>
        ))}
        {cats.length < MAX_CATS && (
          <button className="roster-add" onClick={addCat} aria-label="新增貓咪">
            <Icon name="plus" size={22} />
          </button>
        )}
      </div>

      <div className="stage">
        <div className="stage-bg" />
        <button className="stage-cat" onClick={poke} aria-label="摸摸貓咪">
          <span key={bounce} className="bounce">
            <CatArt cat={cat} variant="full" blink />
          </span>
        </button>
        <div className="stage-cushion" />
        <button className="stage-btn left" onClick={randomize} aria-label="隨機造型">
          <Icon name="dice" size={20} />
          <span>隨機</span>
        </button>
        <button
          className={`stage-btn right ${cat.id === mainId ? "on" : ""}`}
          onClick={() => setState((s) => ({ ...s, mainCat: cat.id }))}
          aria-label="設為主角"
        >
          <Icon name="crown" size={20} />
          <span>{cat.id === mainId ? "主角" : "設主角"}</span>
        </button>
      </div>

      <div className="name-row">
        <Icon name="edit" size={16} />
        <input value={cat.name} maxLength={10} onChange={(e) => update({ name: e.target.value })} aria-label="貓咪名字" placeholder="幫貓咪取名字" />
      </div>

      <div className="maturity">
        <span>可愛</span>
        <input
          type="range"
          min={0}
          max={100}
          value={cat.maturity}
          onChange={(e) => update({ maturity: Number(e.target.value) })}
          aria-label="可愛到成熟"
          style={{ ["--v" as string]: `${cat.maturity}%` }}
        />
        <span>成熟</span>
      </div>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      <div className="panel">
        {tab === "範本" && (
          <div className="preset-grid">
            {PRESETS.map((p) => {
              const locked = p.unlock > stars;
              return (
                <button
                  key={p.id}
                  className={`preset ${locked ? "locked" : ""}`}
                  disabled={locked}
                  onClick={() => {
                    const { id: _id, ...style } = presetToStyle(p);
                    update({ ...style });
                    poke();
                  }}
                >
                  <span className="pv">
                    <CatArt cat={p} />
                  </span>
                  <b>{p.name}</b>
                  <small>{locked ? <><StarIcon size={11} /> {p.unlock} 解鎖</> : p.tagline}</small>
                </button>
              );
            })}
          </div>
        )}

        {tab === "臉型" && (
          <>
            <Label>臉型</Label>
            <Tiles items={FACES} value={cat.face} render={(v) => ({ ...cat, face: v, accessory: "none" })} onPick={(v) => update({ face: v })} />
            <Label>耳朵</Label>
            <Tiles items={EARS} value={cat.ears} render={(v) => ({ ...cat, ears: v, accessory: "none" })} onPick={(v) => update({ ears: v })} />
          </>
        )}

        {tab === "毛色" && (
          <>
            <Label>毛色</Label>
            <Swatches colors={FUR_COLORS} value={cat.fur} onPick={(v) => update({ fur: v })} />
            <Label>嘴邊與肚子</Label>
            <Swatches colors={MUZZLES} value={cat.muzzle} onPick={(v) => update({ muzzle: v })} />
            <Label>鼻子</Label>
            <Swatches colors={NOSES} value={cat.nose} onPick={(v) => update({ nose: v })} />
          </>
        )}

        {tab === "花紋" && (
          <>
            <Label>花紋</Label>
            <Tiles
              items={Object.entries(PATTERN_NAMES) as [Pattern, string][]}
              value={cat.pattern}
              render={(v) => ({ ...cat, pattern: v, accessory: "none" })}
              onPick={(v) => update({ pattern: v })}
            />
            {cat.pattern !== "solid" && cat.pattern !== "tuxedo" && (
              <>
                <Label>花紋顏色</Label>
                <Swatches colors={PATTERN_COLORS} value={cat.patternColor} onPick={(v) => update({ patternColor: v })} />
              </>
            )}
            {cat.pattern === "tuxedo" && <p className="muted small pad">賓士貓的白色部分跟「嘴邊與肚子」同色。</p>}
            {cat.pattern === "calico" && (
              <>
                <Label>第二塊花色</Label>
                <Swatches colors={PATTERN_COLORS} value={cat.patternColor2} onPick={(v) => update({ patternColor2: v })} />
              </>
            )}
          </>
        )}

        {tab === "眼睛" && (
          <>
            <Label>眼型</Label>
            <Tiles items={EYES} value={cat.eyes} render={(v) => ({ ...cat, eyes: v, accessory: "none" })} onPick={(v) => update({ eyes: v })} />
            <Label>瞳色</Label>
            <Swatches colors={EYE_COLORS} value={cat.eyeColor} onPick={(v) => update(odd ? { eyeColor: v } : { eyeColor: v, eyeColor2: v })} />
            <div className="row compact">
              <span className="row-text">
                <span className="row-label">異色瞳</span>
              </span>
              <Toggle on={odd} label="異色瞳" onChange={(v) => update({ eyeColor2: v ? EYE_COLORS.find((c) => c !== cat.eyeColor)! : cat.eyeColor })} />
            </div>
            {odd && <Swatches colors={EYE_COLORS} value={cat.eyeColor2} onPick={(v) => update({ eyeColor2: v })} />}
            <div className="row compact">
              <span className="row-text">
                <span className="row-label">睫毛</span>
              </span>
              <Toggle on={cat.lashes} label="睫毛" onChange={(v) => update({ lashes: v })} />
            </div>
          </>
        )}

        {tab === "表情" && (
          <>
            <Label>嘴巴</Label>
            <Tiles items={MOUTHS} value={cat.mouth} render={(v) => ({ ...cat, mouth: v, accessory: "none" })} onPick={(v) => update({ mouth: v })} zoom />
            <div className="row compact">
              <span className="row-text">
                <span className="row-label">腮紅</span>
              </span>
              <Toggle on={cat.blush} label="腮紅" onChange={(v) => update({ blush: v })} />
            </div>
          </>
        )}

        {tab === "配件" && (
          <>
            <Label>配件</Label>
            <Tiles
              items={Object.entries(ACCESSORY_NAMES) as [Accessory, string][]}
              value={cat.accessory}
              render={(v) => ({ ...cat, accessory: v })}
              onPick={(v) => update({ accessory: v })}
              locked={(v) => (ACCESSORY_UNLOCK[v] > stars ? ACCESSORY_UNLOCK[v] : 0)}
            />
            {cat.accessory !== "none" && (
              <>
                <Label>配件顏色</Label>
                <Swatches colors={ACC_COLORS} value={cat.accColor} onPick={(v) => update({ accColor: v })} />
              </>
            )}
          </>
        )}
      </div>

      {cats.length > 1 && (
        <button className="btn ghost danger-text center-btn" onClick={() => setConfirmDel(true)}>
          <Icon name="trash" size={16} /> 送走「{cat.name}」
        </button>
      )}

      <Sheet open={confirmDel} onClose={() => setConfirmDel(false)} title={`要送走「${cat.name}」嗎？`}>
        <p className="muted pad">這隻貓咪的造型會被刪除，之後無法復原。</p>
        <div className="sheet-actions">
          <button className="btn danger" onClick={removeCat}>
            確定刪除
          </button>
          <button className="btn secondary" onClick={() => setConfirmDel(false)}>
            留下來
          </button>
        </div>
      </Sheet>
    </div>
  );
}

function Label({ children }: { children: ReactNode }) {
  return <div className="opt-label">{children}</div>;
}

function Swatches({ colors, value, onPick }: { colors: string[]; value: string; onPick: (c: string) => void }) {
  return (
    <div className="swatches">
      {colors.map((c) => (
        <button key={c} className={`sw ${c.toLowerCase() === value.toLowerCase() ? "on" : ""}`} style={{ background: c }} onClick={() => onPick(c)} aria-label={`顏色 ${c}`} />
      ))}
    </div>
  );
}

function Tiles<T extends string>({
  items,
  value,
  render,
  onPick,
  locked,
  zoom,
}: {
  items: [T, string][];
  value: T;
  render: (v: T) => CatStyle;
  onPick: (v: T) => void;
  locked?: (v: T) => number;
  zoom?: boolean;
}) {
  return (
    <div className="tiles">
      {items.map(([v, label]) => {
        const need = locked?.(v) ?? 0;
        return (
          <button key={v} className={`tile ${v === value ? "on" : ""} ${need ? "locked" : ""}`} disabled={!!need} onClick={() => onPick(v)}>
            <span className={`tv ${zoom ? "zoom" : ""}`}>
              <CatArt cat={render(v)} />
            </span>
            <span className="tl">{need ? <><StarIcon size={10} />{need}</> : label}</span>
          </button>
        );
      })}
    </div>
  );
}
