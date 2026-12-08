// Endgame test: from late-game scores (taken from bot self-play games), play the game to the end twice on the same deals,
// with seat `me` using settings A in one run and B in the other. Reports how often `me` wins the game.
// usage: node endgame.js N SEED LEVEL '{A}' '{B}' OUT
const E=require(process.env.ENGINE||'../src/engine.js');const fs=require('fs');
const [N,S0]=process.argv.slice(2,4).map(Number),LV=process.argv[4],A=JSON.parse(process.argv[5]),B=JSON.parse(process.argv[6]),OUT=process.argv[7];
const keys=new Set([...Object.keys(A),...Object.keys(B)]),D={};for(const k of keys)D[k]=E.TUNE[k];const apply=X=>{for(const k of keys)E.TUNE[k]=k in X?X[k]:D[k];};
const seedRNG=s=>E.setRNG(()=>{s=s*16807%2147483647;return (s-1)/2147483646;});
function lateScores(seed){seedRNG(seed);apply({});const G=E.newGame({levels:['sharp','sharp','sharp'],target:1000,memory:'human'});
  for(let h=0;h<60;h++){E.dealHand(G);if(Math.max(...G.scores)>=(+process.env.LATE||750))return G.scores.slice();
    while(G.phase==='play'){const p=G.turn,a=E.botAct(G,p);if(a.call)E.doCall(G,p);if(a.cards)E.doPlay(G,p,a.cards);else E.doPass(G,p);}
    if(G.phase==='over')return null;}return null;}
function play(scores,seed,me,X){seedRNG(seed);const levels=['sharp','sharp','sharp'];levels[me]=LV;
  const G=E.newGame({levels,target:1000,memory:'human'});G.scores=scores.slice();let hands=0;
  while(hands++<40){E.dealHand(G);while(G.phase==='play'){const p=G.turn;apply(p===me?X:{});const a=E.botAct(G,p);apply({});
      if(a.call)E.doCall(G,p);if(a.cards)E.doPlay(G,p,a.cards);else E.doPass(G,p);}
    if(G.phase==='over')break;}
  const mx=Math.max(...G.scores);return G.scores[me]===mx?1/G.scores.filter(x=>x===mx).length:0;}
let n=0,wa=0,wb=0,diff=0;
for(let i=0;i<N;i++){const sc=lateScores(S0+i*7919);if(!sc)continue;const me=i%3,seed=S0*31+i*104729;
  const a=play(sc,seed,me,A),b=play(sc,seed,me,B);n++;wa+=a;wb+=b;if(a!==b)diff++;
  if(n%10===0)fs.writeFileSync(OUT,`games ${n}  win A ${(100*wa/n).toFixed(1)}%  B ${(100*wb/n).toFixed(1)}%  A minus B ${(100*(wa-wb)/n).toFixed(1)} points (±${(100*Math.sqrt(diff)/n).toFixed(1)})  outcome differed in ${diff}\n`);}
