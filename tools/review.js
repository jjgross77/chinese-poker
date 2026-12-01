// Review a downloaded hand history: replay every hand and check each of your (seat 0) decisions with Expert.
// usage: node review.js chinese-poker-history.json [deals per check, default 300]
const E = require(process.env.ENGINE || '../src/engine.js');
const fs = require('fs');
const H = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).hands;
const DEALS = +(process.argv[3] || 300);
const RN = '3456789TJQKA2', SU = '♠♥♣♦';
const name = cs => cs ? E.describe(E.classify(cs)) + ' [' + cs.map(c => RN[c.r] + SU[c.s]).join(' ') + ']' : 'pass';
const sig = cs => cs ? cs.map(c => c.r * 4 + c.s).sort((a, b) => a - b).join(',') : 'pass';
const rankSig = cs => cs ? E.playSig ? cs.map(c => c.r).sort((a, b) => a - b).join(',') : '' : 'pass';

let n = 0, agree = 0, flagged = [], callN = 0, callFlags = [];
const kinds = {};
for (const h of H) {
  const G = E.newGame({ levels: ['sharp', h.lv[1], h.lv[2]], target: h.target || 1000, memory: 'human' });
  E.dealHand(G);
  G.callWin = G.callLose = h.stake || 50;
  // rebuild the deal from the logged card codes (the deck has duplicate cards, so take unused copies)
  const used = new Set();
  const take = code => { const c = G.deck.find(c => c.r * 4 + c.s === code && !used.has(c.id)); used.add(c.id); return c; };
  G.hands = h.start.hands.map(hand => hand.map(take));
  G.turn = h.start.turn; G.scores = h.start.scores.slice(); G.need3D = false;
  for (const a of h.acts) {
    const [p, what] = a;
    if (G.phase !== 'play') break;
    if (what === 'call') {
      if (p === 0) { // was calling right? compare with the calling model
        callN++; const X = E.callSim(G, 0); X.step(300); const chance = X.first / Math.max(1, X.n); // playouts from the real position, not the quick estimate
        if (chance < 0.45) callFlags.push({ hand: h.h, game: h.g, chance, won: h.first === 0 });
      }
      E.doCall(G, p); continue;
    }
    // match each code to a different card (the deck has exact duplicates, e.g. two 3♠)
    const cards = what === 'pass' ? null : (() => { const u = new Set(); return what.map(code => { const c = G.hands[p].find(c => c.r * 4 + c.s === code && !u.has(c.id)); u.add(c.id); return c; }); })();
    if (p === 0 && G.turn === 0) {
      const S = E.expertSearch(G, 0); S.step(DEALS);
      let best = S.best();
      if (best !== S.sharp) { const C = E.expertSearch(G, 0, { cands: [S.sharp, best], sharp: S.sharp }); C.step(DEALS); best = C.best(); }
      n++;
      const k = !G.trick.top ? 'lead' : 'follow ' + (G.trick.top.bomb ? 'bomb' : G.trick.top.type);
      kinds[k] = kinds[k] || { n: 0, agree: 0 }; kinds[k].n++;
      if (rankSig(best) === rankSig(cards)) { agree++; kinds[k].agree++; }
      else { // how much does Expert prefer its play over yours, on fresh deals?
        const C = E.expertSearch(G, 0, { cands: [cards, best], sharp: cards }); C.step(DEALS * 2);
        const v = i => C.tot[i] / Math.max(1, C.n[i]), gap = v(1) - v(0);
        if (C.best() === best) flagged.push({ game: h.g, hand: h.h, cards: G.hands[0].length, opp: [1, 2].map(q => G.hands[q].length),
          table: G.trick.top ? name(G.trick.acts[G.trick.last].cards) : '(your lead)', you: name(cards), expert: name(best), gap, se: C.se(1) });
      }
    }
    if (cards) E.doPlay(G, p, cards); else E.doPass(G, p);
  }
}
console.log(`Decisions checked: ${n}, matched Expert: ${agree} (${(100 * agree / Math.max(1, n)).toFixed(0)}%)`);
for (const k in kinds) console.log(`  ${k.padEnd(16)} ${kinds[k].n} decisions, ${(100 * kinds[k].agree / kinds[k].n).toFixed(0)}% matched`);
const cost = flagged.reduce((a, f) => a + f.gap, 0);
console.log(`Clearly worse than Expert: ${flagged.length} decisions, about ${cost.toFixed(0)} points in total (${(cost / Math.max(1, H.length)).toFixed(1)} per hand)`);
flagged.sort((a, b) => b.gap - a.gap);
for (const f of flagged.slice(0, 15))
  console.log(`- hand ${f.hand}: you ${f.cards} cards, opponents ${f.opp.join('/')}; table ${f.table}\n    you: ${f.you}\n    Expert: ${f.expert}  (+${f.gap.toFixed(0)} ±${f.se.toFixed(0)})`);
if (callN) console.log(`Calls: ${callN}; ${callFlags.length} made with under 45% estimated chance to go out first`);
