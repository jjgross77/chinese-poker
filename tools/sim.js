const E=require('../src/engine.js');
let seed=+process.argv[3]||12345;E.setRNG(()=>{seed=seed*16807%2147483647;return (seed-1)/2147483646;});
const N=+process.argv[2]||50;
const levels=(process.argv[4]||'sharp,sharp,sharp').split(',');
const stats={first:[0,0,0],pts:[0,0,0],calls:[],turns:0,maxMs:0,bombs:0};
const t0=Date.now();
for(let g=0;g<N;g++){
  const G=E.newGame({levels,names:['A','B','C'],callThreshold:+process.argv[5]||-99,memory:process.env.MEM||'human'});
  E.dealHand(G);
  const init=G.hands.map(h=>E.planCost(h));
  let steps=0;
  while(G.phase==='play'){
    const p=G.turn;const s=Date.now();
    const a=E.botAct(G,p);const dt=Date.now()-s;stats.maxMs=Math.max(stats.maxMs,dt);
    if(a.call)E.doCall(G,p);
    if(a.cards){const L=E.legal(G,p,a.cards);if(!L.ok)throw new Error('bot illegal '+L.why+' '+JSON.stringify(a.cards));
      if(L.combo.bomb)stats.bombs++;E.doPlay(G,p,a.cards);}
    else{if(!G.trick.top)throw new Error('bot passed on lead');E.doPass(G,p);}
    if(++steps>3000)throw new Error('loop');
  }
  stats.turns+=steps;
  const tot=G.result.rows.reduce((a,r)=>a+r.total-r.call,0);if(tot!==150)throw new Error('points '+tot);
  stats.first[G.result.first]++;G.result.rows.forEach(r=>stats.pts[r.p]+=r.total);
  init.forEach((c,p)=>stats.calls.push([c,p===G.result.first?1:0]));
}
console.log('games',N,'ms',Date.now()-t0,'maxMove',stats.maxMs,'avgTurns',stats.turns/N,'bombs/g',(stats.bombs/N).toFixed(2));
console.log('first',stats.first,'avgPts',stats.pts.map(x=>(x/N).toFixed(1)));
const b={};for(const [c,w] of stats.calls){const k=Math.floor(c*2)/2;b[k]=b[k]||[0,0];b[k][0]++;b[k][1]+=w;}
console.log(Object.keys(b).sort((a,b)=>a-b).map(k=>k+':'+b[k][0]+'/'+(b[k][1]/b[k][0]).toFixed(2)).join('  '));
