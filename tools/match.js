// full matches: one seat runs engine.js (new) bots, two seats run engine_old.js bots
const E=require(process.env.NEW||'../src/engine.js'),O=require(process.env.BASE||'../src/engine.js');
let seed=+process.argv[3]||31;const rng=()=>{seed=seed*16807%2147483647;return (seed-1)/2147483646;};E.setRNG(rng);O.setRNG(rng);
const N=+process.argv[2]||200,target=+process.argv[4]||1000;let wins=0,hands=0;
if(process.argv[5]){const o=JSON.parse(process.argv[5]);for(const k in o)(k in E.W?E.W:E.TUNE)[k]=o[k];}
for(let m=0;m<N;m++){const me=m%3;const G=E.newGame({levels:['sharp','sharp','sharp'],target});
  while(G.phase!=='over'){E.dealHand(G);hands++;
    while(G.phase==='play'){const p=G.turn,a=(p===me?E:O).botAct(G,p);if(a.call)E.doCall(G,p);if(a.cards)E.doPlay(G,p,a.cards);else E.doPass(G,p);}}
  const mx=Math.max(...G.scores);if(G.scores[me]===mx)wins++;}
console.log('new-bot match wins',wins+'/'+N,(100*wins/N).toFixed(1)+'%  (33.3% = no better)  hands/match',(hands/N).toFixed(1));
