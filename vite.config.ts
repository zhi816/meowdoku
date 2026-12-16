import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

/** For the one-file build: inline the icon and drop links to files that won't ship. */
function inlineHead(): Plugin {
  return {
    name: "inline-head",
    transformIndexHtml(html) {
      const svg = readFileSync(new URL("./public/icon.svg", import.meta.url), "utf8");
      const uri = `data:image/svg+xml,${encodeURIComponent(svg)}`;
      return html
        .replace(/\s*<link rel="manifest"[^>]*>/, "")
        .replace(/\s*<link rel="apple-touch-icon"[^>]*>/, "")
        .replace(/href="\.\/icon\.svg"/, `href="${uri}"`);
    },
  };
}

// `vite build` → dist/ (PWA with service worker, for GitHub Pages or any host)
// `vite build --mode single` → dist-single/index.html (one self-contained file)
export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: mode === "single" ? [react(), viteSingleFile(), inlineHead()] : [react()],
  build: mode === "single" ? { outDir: "dist-single", copyPublicDir: false } : { outDir: "dist" },
  test: { include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"] },
}));
