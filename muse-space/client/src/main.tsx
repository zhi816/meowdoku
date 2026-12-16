import { spaceQueryClient } from "@hatch/space-sdk/client";
import { QueryClientProvider } from "@tanstack/react-query";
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

const rootEl = document.querySelector<HTMLElement>("[data-generated-space-root]");
if (!rootEl) {
  throw new Error("missing generated space root element");
}

// Keep <QueryClientProvider client={spaceQueryClient}> wrapping the app and
// BOTH the `hatch-space-root` class AND the `data-hatch-space-root`
// attribute on the outer div: the SDK styles select on
// `.hatch-space-root[data-hatch-space-root]` to apply mobile safe-area
// insets, correct viewport sizing, and the hosting header/chrome offsets.
// (Space adaptation: no PWA/service worker — the shell hosts the game.)
createRoot(rootEl).render(
  <StrictMode>
    <QueryClientProvider client={spaceQueryClient}>
      <div className="hatch-space-root" data-hatch-space-root>
        <App />
      </div>
    </QueryClientProvider>
  </StrictMode>,
);
