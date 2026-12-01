// Decision-point testing: play normal games, and wherever a variant setting would change a bot's choice,
// replay that exact position R times with each choice (same random continuations) and record the difference.
// Far more signal than whole-hand A/B tests for rare, high-leverage decisions.
// usage: node leverage.js GAMES SEED '{"keep4":1}' REPLAYS OUT.json
const E = require(process.env.ENGINE || '../src/engine.js');
const fs = require('fs');
const [GAMES, S0] = process.argv.slice(2, 4).map(Number), V = JSON.parse(process.argv[4]), R = +(process.argv[5] || 40), OUT = process.argv[6];
const tgt = k => k.startsWith('W.') ? [E.W, k.slice(2)] : [E.TUNE, k];
const DEF = {}; for (const k in V) { const [o, kk] = tgt(k); DEF[k] = o[kk]; }
const apply = X => { for (const k in DEF) { const [o, kk] = tgt(k); o[kk] = k in X ? X[k] : DEF[k]; } };
let seed = S0; const rng = () => { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; };
const key = a => a.cards ? a.cards.map(c => c.id).sort((x, y) => x - y).join() : 'pass';
const out = [];
function rollout(G0, p, act, s) {   // finish the hand from this position with plain Sharp everywhere
  const G = E.cloneG(G0); let t = s; E.setRNG(() => { t = t * 16807 % 2147483647; return (t - 1) / 2147483646; });
  const ids = act.cards ? new Set(act.cards.map(c => c.id)) : null;
  if (ids) E.doPlay(G, p, G.hands[p].filter(c => ids.has(c.id))); else E.doPass(G, p);
  while (G.phase === 'play') { const q = G.turn, a = E.botAct(G, q); if (a.call) E.doCall(G, q); if (a.cards) E.doPlay(G, q, a.cards); else E.doPass(G, q); }
  const r = G.result.rows.find(x => x.p === p); return { pts: r.total - r.call, first: G.result.first === p, last: G.outOrder.length === 2 && !G.outOrder.includes(p) };
}
for (let g = 0; g < GAMES; g++) {
  E.setRNG(rng);
  const G = E.newGame({ levels: ['sharp', 'sharp', 'sharp'], target: 1e9, memory: 'human' }); E.dealHand(G);
  while (G.phase === 'play') {
    const p = G.turn;
    const st = seed; const a = E.botAct(G, p);            // base choice
    seed = st; apply(V); const b = E.botAct(G, p); apply({}); E.setRNG(rng);
    if (!a.call && key(a) !== key(b) && !(a.cards === null && b.cards === null)) {
      let d = 0, dq = 0, fa = 0, fb = 0, la = 0, lb = 0;
      for (let r = 0; r < R; r++) {
        const s = Math.floor(rng() * 2e9) + 1, x = rollout(G, p, b, s), y = rollout(G, p, a, s);
        d += x.pts - y.pts; dq += (x.pts - y.pts) ** 2; fa += x.first; fb += y.first; la += x.last; lb += y.last;
      }
      E.setRNG(rng);
      const opp = [0, 1, 2].filter(q => q !== p && !G.out[q]).map(q => G.hands[q].length);
      out.push({ hand: G.hands[p].length, opp, lead: !G.trick.top, base: a.cards ? a.cards.length : 0, alt: b.cards ? b.cards.length : 0,
        baseType: a.cards ? E.classify(a.cards).type : 'pass', altType: b.cards ? E.classify(b.cards).type : 'pass',
        d: d / R, se: Math.sqrt(Math.max(0, dq / R - (d / R) ** 2) / R), first: (fa - fb) / R, last: (la - lb) / R,
        pts: G.captured[p], table: G.trick.points || 0 });
    }
    if (a.call) E.doCall(G, p);
    if (a.cards) E.doPlay(G, p, a.cards); else E.doPass(G, p);
  }
}
fs.writeFileSync(OUT, JSON.stringify(out));
const n = out.length, m = out.reduce((s, x) => s + x.d, 0) / Math.max(1, n);
const sd = Math.sqrt(out.reduce((s, x) => s + (x.d - m) ** 2, 0) / Math.max(1, n - 1) / Math.max(1, n));
console.log(JSON.stringify(V), 'decision points', n, 'avg effect', m.toFixed(1), '±' + sd.toFixed(1));
