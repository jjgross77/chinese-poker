# Chinese Poker

A 3-player climbing card game (a Big Two variant) we play as a family, with bot opponents.

**Play it:** open `index.html` in any browser, or visit the GitHub Pages site for this repo.

## Files
- `index.html` — the whole game in one file (built; this is what GitHub Pages serves)
- `src/engine.js` — rules engine and bots (Easy, Medium, Sharp, Expert); also runs in Node
- `src/ui.html` — the page; `/*ENGINE*/` marks where the engine is inlined
- `build.py` — rebuilds `index.html` after editing `src/`: `python3 build.py`
- `tools/` — Node scripts for bot experiments (`sim.js`, `match.js` for A/B games)

The full rules are in the game's Rules screen.
