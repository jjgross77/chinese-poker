# Chinese Poker

A 3-player climbing card game (a Big Two variant) we play as a family, with bot opponents.

**Play it:** open `index.html` in any browser, or visit the GitHub Pages site for this repo.

## Files
- `index.html` — the whole game in one file (built; this is what GitHub Pages serves)
- `src/engine.js` — rules engine and bots (Easy, Medium, Sharp, Expert); also runs in Node
- `src/ui.html` — the page; `/*ENGINE*/` marks where the engine is inlined
- `build.py` — rebuilds `index.html` after editing `src/`: `python3 build.py`
- `tools/` — Node scripts for bot experiments (`sim.js`, `match.js` for A/B games, `paired.js` for same-deal comparisons)
- `tools/leverage.js` — decision-point testing: wherever a setting would change a bot's choice, replays that exact position many times with each choice (best for rare, high-leverage decisions)
- `tools/review.js` — replays a downloaded hand history (Records → Download hand history) and checks each of your decisions against the Expert bot: `node tools/review.js chinese-poker-history.json`

The full rules are in the game's Rules screen.

## Related games
- **[Zheng Fen](https://www.pagat.com/climbing/zhengfen.html)** (挣分): the closest relative. It has the same K/10/5 point cards, passing isn't permanent, the last player out hands their points to the first, and games go to 500 or 1000. It uses one deck plus two wild jokers.
- **Tichu**: a partnership descendant of Zheng Fen. Its 100-point "Tichu" call to go out first inspired *Call it*.
- **五十K** ("5-10-K"): regional Chinese climbing games with the same point cards, often played with two full decks.
- **Big Two**: the source of the poker-style plays (5-card straights, full houses, straight flushes).

The 78-card deck (one deck plus a second set of spades and hearts), no jokers, bombs ranked by size, and consecutive full houses seem to be unique to this variant.
