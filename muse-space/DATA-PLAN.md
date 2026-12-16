# Data Plan

Game source: the user's private repo zhi816/meowdoku (main). First ported
2026-12-16 from Claude's rebuild commits 5484981 / 3d96c1e (extracted to
~/workspace/research_notes/meowdoku-claude-rebuild/). Updated 2026-12-16 to
main 215170e2343305af855a85d661530708bdb745fa — commits 30dd9f0 (hand-drawn
doodle animals: dog/bunny/bear/hamster/panda/frog, 19 presets, paper-ink
palette), 9bf85d0 (per-species silhouettes, 48-pose system, 18 expressions,
in-game companion reactions, studio pose tab) and 215170e (sticker-album
style, 336 pose stickers with Album tab, chapter rebalance 5x5x8 / 6x6x10 /
7x7x12 / 8x8x25 / 9x9x20 / 10x10x15, daily 7x7-9x9, full-width board) —
extracted to ~/workspace/research_notes/meowdoku-claude-latest/ (49 files;
package-lock.json, PNG icons and .claude/skills not extracted) and ported
into this space at the user's request.

Port notes: client/src is the Claude src verbatim except App.tsx (space
loading gate), main.tsx (space root/QueryClient, no service worker) and
state/store.ts (same state/migration/sticker logic, but persisted to the
space database via getState/saveState instead of localStorage, throttled
with page-hide flush). PWA/service-worker/manifest/PNG icons not ported.
Player state (progress, stars, animals, stickers, settings, in-progress
game) lives in the `game_state` table; getState returns the stored JSON
as-is so pre-update saves (pastel cats, old level numbering, no stickers)
are migrated client-side by migrateState/migrateCat/remapLevels and written
back. No other external data sources.
