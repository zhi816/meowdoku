// @vitest-environment jsdom
import { describe, expect, it, beforeAll, afterEach } from "vitest";
import { render, screen, fireEvent, act, cleanup, within } from "@testing-library/react";
import { App } from "../src/App";
import { decode } from "../src/engine/generate";
import { LEVELS } from "../src/data/levels";

const SIZE = 300;

beforeAll(() => {
  if (!("PointerEvent" in window)) {
    class PE extends MouseEvent {
      pointerId: number;
      constructor(type: string, init: PointerEventInit = {}) {
        super(type, init);
        this.pointerId = init.pointerId ?? 1;
      }
    }
    (window as unknown as { PointerEvent: unknown }).PointerEvent = PE;
  }
  Element.prototype.getBoundingClientRect = function () {
    return { x: 0, y: 0, left: 0, top: 0, width: SIZE, height: SIZE, right: SIZE, bottom: SIZE, toJSON() {} } as DOMRect;
  };
  Element.prototype.scrollIntoView = function () {};
  Element.prototype.scrollTo = function () {} as typeof Element.prototype.scrollTo;
  window.scrollTo = (() => {}) as typeof window.scrollTo;
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
});
afterEach(cleanup);

function tapCell(n: number, cell: number) {
  const board = document.querySelector(".board[role=grid]")!;
  const r = Math.floor(cell / n), c = cell % n;
  const opts = { clientX: ((c + 0.5) * SIZE) / n, clientY: ((r + 0.5) * SIZE) / n, pointerId: 1, bubbles: true };
  fireEvent.pointerDown(board, opts);
  fireEvent.pointerUp(board, opts);
}

describe("app smoke test", () => {
  it("walks every tab, plays level 1 to a win and costs a heart on a wrong cat", async () => {
    render(<App />);
    expect(screen.getAllByText(/貓咪拼布/).length).toBeGreaterThan(0);
    for (const label of ["關卡", "貼紙", "貓咪", "設定", "首頁"]) {
      fireEvent.click(within(screen.getByRole("navigation")).getByText(label));
    }
    fireEvent.click(screen.getByText(/開始遊戲/));
    // first game shows the how-to
    for (let i = 0; i < 6 && screen.queryByText("下一步"); i++) fireEvent.click(screen.getByText("下一步"));
    fireEvent.click(screen.getByText("開始玩"));

    const p = decode("0", LEVELS[0]!);
    const n = p.n;
    fireEvent.click(screen.getByRole("radio", { checked: false }));
    // a wrong cell first: same row as the answer, another column
    const wrong = p.solution[0] === 0 ? 1 : 0;
    act(() => tapCell(n, wrong));
    expect(screen.getByLabelText("剩下 2 顆愛心")).toBeTruthy();
    // no Vibration API here (like iPhone): the hidden native switch gives the haptic tick
    expect(document.querySelector('label[aria-hidden="true"] input[type="checkbox"][switch]')).toBeTruthy();
    for (let r = 0; r < n; r++) act(() => tapCell(n, r * n + p.solution[r]!));
    expect(document.querySelectorAll(".cell .token").length).toBe(n);
    expect(await screen.findByText(/下一關/, {}, { timeout: 2500 })).toBeTruthy();
    // a first clear earns a pose sticker, shown on the result sheet
    expect(screen.getByText("得到新貼紙！")).toBeTruthy();
    // progress was saved with 2 stars
    const saved = JSON.parse(localStorage.getItem("purrquilt.v1")!);
    expect(JSON.stringify(saved.levels)).toContain("2");
    expect(saved.stickers.length).toBe(1);
    // the album shows it as new, with a badge on the tab
    fireEvent.click(screen.getByText(/回關卡列表/));
    expect(document.querySelector(".tab-badge")?.textContent).toBe("1");
    fireEvent.click(within(screen.getByRole("navigation")).getByText("貼紙"));
    expect(screen.getByText(/已收集 1 \/ 336 張/)).toBeTruthy();
    expect(document.querySelectorAll(".slot.got").length).toBe(1);
    expect(document.querySelector(".tab-badge")).toBeNull();
  });

  it("opens the studio and every tab, edits a cat and plays today's daily", async () => {
    render(<App />);
    fireEvent.click(within(screen.getByRole("navigation")).getByText("貓咪"));
    for (const t of ["範本", "動物", "姿勢", "臉型", "毛色", "花紋", "表情", "配件"]) {
      fireEvent.click(screen.getByRole("tab", { name: t }));
      for (const b of Array.from(document.querySelectorAll(".panel button:not([disabled])")).slice(0, 4)) fireEvent.click(b);
    }
    fireEvent.click(screen.getByLabelText("隨機造型"));
    fireEvent.click(screen.getByLabelText("新增貓咪"));
    fireEvent.change(screen.getByLabelText("貓咪名字"), { target: { value: "小麻糬" } });
    fireEvent.change(screen.getByLabelText("可愛到成熟"), { target: { value: "80" } });
    fireEvent.click(screen.getByLabelText("設為主角"));
    const saved = JSON.parse(localStorage.getItem("purrquilt.v1")!);
    expect(saved.cats.some((c: { name: string }) => c.name === "小麻糬")).toBe(true);
    fireEvent.click(within(screen.getByRole("navigation")).getByText("設定"));
    for (const sw of Array.from(document.querySelectorAll("[role=switch]"))) fireEvent.click(sw);
    fireEvent.click(within(screen.getByRole("navigation")).getByText("首頁"));
    expect(screen.getAllByText(/小麻糬/).length).toBeGreaterThan(0);
    const daily = Array.from(document.querySelectorAll("button")).find((b) => /挑戰|開始/.test(b.textContent ?? "") && b.closest(".daily"));
    expect(daily).toBeTruthy();
    fireEvent.click(daily!);
    expect(document.querySelector(".board[role=grid]")).toBeTruthy();
  });
});
