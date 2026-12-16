import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { unlockAudioOnFirstTouch } from "./audio";
import "./styles.css";

// iPhone: Safari ignores user-scalable=no, so block pinch zoom and the
// long-press callout/menu here; the board needs long-press for cats.
// Double-tap zoom is off through touch-action: manipulation in the CSS.
for (const ev of ["gesturestart", "gesturechange", "gestureend"]) {
  document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
}
document.addEventListener("contextmenu", (e) => {
  const t = e.target as HTMLElement | null;
  if (t && !t.closest("input, textarea")) e.preventDefault();
});
unlockAudioOnFirstTouch();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if ("serviceWorker" in navigator && import.meta.env.PROD && import.meta.env.MODE !== "single" && location.protocol === "https:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
