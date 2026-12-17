// Does Expert beat its own calling estimate? Seat `me` is Expert, the others Sharp. At the start of each hand, record the
// calling estimate (Sharp-level playouts), then play the hand (no calls) and record whether `me` went out first.
const E=require(process.env.ENGINE||'../src/engine.js');const fs=require('fs');const [N,S0]=process.argv.slice(2,4).map(Number),OUT=process.argv[4],LV=process.argv[5]||"expert",OPP=process.argv[6]||"sharp";
let s=S0;E.setRNG(()=>{s=s*16807%2147483647;return (s-1)/2147483646;});const res=[];
for(let i=0;i<N;i++){const me=i%3,levels=[OPP,OPP,OPP];levels[me]=LV;const G=E.newGame({levels,target:1e9,memory:'human'});E.dealHand(G);G.need3D=false;
  // play until it's me's first decision
  while(G.phase==='play'&&G.turn!==me){const p=G.turn,a=E.botAct(G,p);if(a.cards)E.doPlay(G,p,a.cards);else E.doPass(G,p);}
  const X=E.callSim(G,me);X.step(300);const est=X.first/Math.max(1,X.n),lead=!G.trick.top;
  while(G.phase==='play'){const p=G.turn,a=E.botAct(G,p);if(a.cards)E.doPlay(G,p,a.cards);else E.doPass(G,p);}
  res.push({est,lead,first:G.result.first===me});fs.writeFileSync(OUT,JSON.stringify(res));}
