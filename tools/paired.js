// Same deal twice: seat `me` plays with settings V (JSON) in one run and the defaults in the other.
// The other seats use OTHERS (env JSON, e.g. {"noise":0.3}) in both runs. Keys starting "W." set Sharp's weights.
// usage: node paired.js HANDS SEED '{"key":value}'
const E = require(process.env.ENGINE || '../src/engine.js');
const H = +process.argv[2], S0 = +process.argv[3], V = JSON.parse(process.argv[4]);
const OTH = JSON.parse(process.env.OTHERS || '{}');
const tgt = k => k.startsWith('W.') ? [E.W, k.slice(2)] : [E.TUNE, k];
const DEF = {}; for (const k of new Set([...Object.keys(V), ...Object.keys(OTH)])) { const [o, kk] = tgt(k); DEF[k] = o[kk]; }
const apply = X => { for (const k in DEF) { const [o, kk] = tgt(k); o[kk] = k in X ? X[k] : DEF[k]; } };
function play(seed, me, useV) {
  let s = seed; E.setRNG(() => { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; });
  const G = E.newGame({ levels: ['sharp', 'sharp', 'sharp'], target: 1e9, memory: 'human' }); E.dealHand(G);
  const mine = useV ? V : {};
  apply(mine); const sig = JSON.stringify(E.makePlan(G.hands[me])); apply({});
  while (G.phase === 'play') {
    const p = G.turn; apply(p === me ? mine : OTH);
    const a = E.botAct(G, p); apply({});
    if (a.call) E.doCall(G, p); if (a.cards) E.doPlay(G, p, a.cards); else E.doPass(G, p);
  }
  return { r: G.result, sig };
}
let d = 0, dq = 0, n = 0, da = 0, dqa = 0, na = 0, fa = 0, fb = 0;
for (let i = 0; i < H; i++) {
  const seed = (S0 + i * 7919) % 2147483646 + 1, me = i % 3;
  const a = play(seed, me, true), b = play(seed, me, false);
  const x = a.r.rows[me].total - b.r.rows[me].total; d += x; dq += x * x; n++;
  if (a.sig !== b.sig) { da += x; dqa += x * x; na++; }
  fa += a.r.first === me; fb += b.r.first === me;
}
const se = (s, q, k) => Math.sqrt((q / k - (s / k) ** 2) / k);
console.log(JSON.stringify(V), 'vs', JSON.stringify(OTH), '| all', n, (d / n).toFixed(2), '±' + se(d, dq, n).toFixed(2),
  '| plan changed', na, na ? (da / na).toFixed(1) + ' ±' + se(da, dqa, na).toFixed(1) : '', '| first', fa, 'vs', fb);
