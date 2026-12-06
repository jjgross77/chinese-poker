// For each hand: the calling estimate at your first decision, whether you called, and whether you went out first.
// usage: node callcheck.js history.json [playouts, default 300]
const E = require(process.env.ENGINE || '../src/engine.js');
const H = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8')).hands;
const R = +(process.argv[3] || 300), out = [];
for (const h of H) {
  const G = E.newGame({ levels: ['sharp', h.lv[1], h.lv[2]], target: h.target || 1000, memory: 'human' });
  E.dealHand(G); G.callWin = G.callLose = h.stake || 50;
  const used = new Set(), take = code => { const c = G.deck.find(c => c.r * 4 + c.s === code && !used.has(c.id)); used.add(c.id); return c; };
  G.hands = h.start.hands.map(hand => hand.map(take)); G.turn = h.start.turn; G.scores = h.start.scores.slice(); G.need3D = false;
  let chance = null, lead = null;
  for (const [p, what] of h.acts) {
    if (p === 0 && chance === null) { const X = E.callSim(G, 0); X.step(R); chance = X.first / Math.max(1, X.n); lead = !G.trick.top; break; }
    if (what === 'call') { E.doCall(G, p); continue; }
    if (what === 'pass') { E.doPass(G, p); continue; }
    const u = new Set(); E.doPlay(G, p, what.map(code => { const c = G.hands[p].find(c => c.r * 4 + c.s === code && !u.has(c.id)); u.add(c.id); return c; }));
  }
  out.push({ g: h.g, h: h.h, chance, lead, called: h.acts.some(a => a[0] === 0 && a[1] === 'call'), first: h.first === 0, scores: h.start.scores });
}
console.log(JSON.stringify(out));
