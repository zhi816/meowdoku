# Data Plan

Game source: the user's private repo zhi816/meowdoku (main), Claude rebuild
commits 5484981c0072e7383fa3ed5c901755fa82c04b6b ("Rebuild as 貓咪拼布
Purrquilt") and 3d96c1ed67a462bf4083808498d941a35ebace58 ("Make iPhone a
first-class target"), extracted to
~/workspace/research_notes/meowdoku-claude-rebuild/ and ported into this
space on 2026-12-16 at the user's request (fresh state; previous progress
intentionally not carried over). PWA/service-worker parts and PNG icons were
not ported; player state (progress, stars, cats, settings, in-progress game)
is stored in the space database (`game_state` table) via getState/saveState
instead of the PWA's localStorage. No other external data sources.
