// Sample hand results (each seat's total, calls included) from Sharp self-play, for the game-win table.
const E=require(process.env.ENGINE||'../src/engine.js');const N=+process.argv[2],out=[];let s=+process.argv[3]||1;
E.setRNG(()=>{s=s*16807%2147483647;return (s-1)/2147483646;});
for(let i=0;i<N;i++){const G=E.newGame({levels:['sharp','sharp','sharp'],target:1e9,memory:'human'});E.dealHand(G);
  while(G.phase==='play'){const p=G.turn,a=E.botAct(G,p);if(a.call)E.doCall(G,p);if(a.cards)E.doPlay(G,p,a.cards);else E.doPass(G,p);}
  out.push(G.result.rows.map(r=>r.total));}
require('fs').writeFileSync(process.argv[4],JSON.stringify(out));
