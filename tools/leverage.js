// Decision-point testing: play normal games, and wherever a variant setting would change a bot's choice,
// replay that exact position R times with each choice (same random continuations) and record the difference.
// Far more signal than whole-hand A/B tests for rare, high-leverage decisions.
// usage: node leverage.js GAMES SEED '{"key":value}' REPLAYS OUT.json
// env GAME=1: play real games to 1000 and score each replay by whether that player wins the game
//             (replays are played to the end of the game); otherwise by points in the hand.
const E = require(process.env.ENGINE || '../src/engine.js');
const fs = require('fs');
const [GAMES, S0] = process.argv.slice(2, 4).map(Number), V = JSON.parse(process.argv[4]), R = +(process.argv[5] || 40), OUT = process.argv[6];
const GAME = !!+process.env.GAME, TARGET = GAME ? 1000 : 1e9;
const tgt = k => k.startsWith('W.') ? [E.W, k.slice(2)] : [E.TUNE, k];
const DEF = {}; for (const k in V) { const [o, kk] = tgt(k); DEF[k] = o[kk]; }
const apply = X => { for (const k in DEF) { const [o, kk] = tgt(k); o[kk] = k in X ? X[k] : DEF[k]; } };
let seed = S0; const rng = () => { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; };
const key = a => (a.call ? 'C:' : '') + (a.cards ? a.cards.map(c => c.id).sort((x, y) => x - y).join() : 'pass');
const step = (G, q, a) => { if (a.call) E.doCall(G, q); if (a.cards) E.doPlay(G, q, a.cards); else E.doPass(G, q); };
const out = [];
function rollout(G0, p, act, s) {
  const G = E.cloneG(G0); let t = s; E.setRNG(() => { t = t * 16807 % 2147483647; return (t - 1) / 2147483646; });
  const ids = act.cards ? new Set(act.cards.map(c => c.id)) : null;
  step(G, p, { call: act.call, cards: ids ? G.hands[p].filter(c => ids.has(c.id)) : null });
  while (G.phase === 'play') { const q = G.turn; step(G, q, E.botAct(G, q)); }
  const r = G.result.rows.find(x => x.p === p), res = { pts: r.total, first: G.result.first === p };
  if (GAME) {
    while (G.phase === 'handover') { E.dealHand(G); while (G.phase === 'play') { const q = G.turn; step(G, q, E.botAct(G, q)); } }
    const mx = Math.max(...G.scores); res.win = G.scores[p] === mx ? 1 / G.scores.filter(x => x === mx).length : 0;
  }
  return res;
}
for (let g = 0; g < GAMES; g++) {
  E.setRNG(rng);
  const G = E.newGame({ levels: ['sharp', 'sharp', 'sharp'], target: TARGET, memory: 'human' }); E.dealHand(G);
  for (;;) {
    while (G.phase === 'play') {
      const p = G.turn;
      const st = seed; const a = E.botAct(G, p);
      seed = st; apply(V); const b = E.botAct(G, p); apply({}); E.setRNG(rng);
      if (key(a) !== key(b)) {
        let d = 0, dq = 0, fa = 0, fb = 0, wa = 0, wb = 0;
        for (let r = 0; r < R; r++) {
          const s = Math.floor(rng() * 2e9) + 1, x = rollout(G, p, b, s), y = rollout(G, p, a, s);
          const v = GAME ? x.win - y.win : x.pts - y.pts; d += v; dq += v * v; fa += x.first; fb += y.first;
          if (GAME) { wa += x.win; wb += y.win; }
        }
        E.setRNG(rng);
        const opp = [0, 1, 2].filter(q => q !== p && !G.out[q]).map(q => G.hands[q].length);
        out.push({ hand: G.hands[p].length, opp, lead: !G.trick.top, duel: G.out.some(Boolean), call: !!(a.call || b.call),
          baseType: a.cards ? E.classify(a.cards).type : 'pass', altType: b.cards ? E.classify(b.cards).type : 'pass',
          scores: G.scores.slice(), me: p, d: d / R, se: Math.sqrt(Math.max(0, dq / R - (d / R) ** 2) / R), first: (fa - fb) / R, winBase: wb / R });
      }
      step(G, p, a);
    }
    if (!GAME || G.phase !== 'handover') break;
    E.dealHand(G);
  }
}
fs.writeFileSync(OUT, JSON.stringify(out));
const n = out.length, m = out.reduce((s, x) => s + x.d, 0) / Math.max(1, n);
const sd = Math.sqrt(out.reduce((s, x) => s + (x.d - m) ** 2, 0) / Math.max(1, n - 1) / Math.max(1, n));
console.log(JSON.stringify(V), GAME ? '[game wins]' : '[hand points]', 'decision points', n, 'avg effect', GAME ? (100 * m).toFixed(2) + '% ±' + (100 * sd).toFixed(2) + '%' : m.toFixed(1) + ' ±' + sd.toFixed(1));
