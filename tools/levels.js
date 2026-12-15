// Skill gap between bot levels. Same deal twice: seat `me` plays at level X in one run and at level Y in the
// other; the other two seats are level Y both times. Reports X's edge in points per hand (incl. Call it), first/last-out rates.
// usage: node levels.js HANDS SEED X Y
const E = require('../src/engine.js');
const [H, S0, X, Y] = [+process.argv[2], +process.argv[3], process.argv[4], process.argv[5]];
function play(seed, me, lv) {
  let s = seed; E.setRNG(() => { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; });
  const L = [Y, Y, Y]; L[me] = lv;
  const G = E.newGame({ levels: L, target: 1e9, memory: 'human' }); E.dealHand(G);
  while (G.phase === 'play') { const p = G.turn, a = E.botAct(G, p);
    if (a.call) E.doCall(G, p); if (a.cards) E.doPlay(G, p, a.cards); else E.doPass(G, p); }
  return G;
}
let d = 0, dq = 0, f = [0, 0], l = [0, 0], c = [0, 0], cw = [0, 0];
const t0 = Date.now();
for (let i = 0; i < H; i++) {
  const seed = (S0 + i * 7919) % 2147483646 + 1, me = i % 3;
  const g = [play(seed, me, X), play(seed, me, Y)];
  const x = g[0].result.rows[me].total - g[1].result.rows[me].total; d += x; dq += x * x;
  g.forEach((G, k) => { f[k] += G.outOrder[0] === me; l[k] += !G.outOrder.slice(0, 2).includes(me);
    if (G.called[me]) { c[k]++; cw[k] += G.outOrder[0] === me; } });
}
const se = Math.sqrt((dq / H - (d / H) ** 2) / H), pc = v => (100 * v / H).toFixed(0) + '%';
console.log(`${X} in a ${Y} table: ${(d / H).toFixed(1)} ±${se.toFixed(1)} pts/hand | first ${pc(f[0])} vs ${pc(f[1])} | last ${pc(l[0])} vs ${pc(l[1])} | calls ${pc(c[0])} (won ${c[0] ? (100 * cw[0] / c[0]).toFixed(0) : '-'}%) vs ${pc(c[1])} | ${((Date.now() - t0) / H).toFixed(0)}ms/hand`);
