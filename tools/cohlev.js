// At late decisions (some opponent has 10 or fewer cards), compare Expert's choice with coherent guesses on vs off.
// Hands are driven by Sharp bots; where the two Expert choices differ, replay the rest of the hand R times with each
// choice on the real deal (Sharp finishing) and record the deciding seat's points.
const E=require(process.env.ENGINE||'../src/engine.js');const fs=require('fs');const [N,S0,R]=process.argv.slice(2,5).map(Number),OUT=process.argv[5];
let s=S0;E.setRNG(()=>{s=s*16807%2147483647;return (s-1)/2147483646;});const T=E.TUNE;T.goOutN=0;
const sig=cs=>cs?cs.map(c=>c.id).sort((a,b)=>a-b).join(','):'pass';const res=[];let decisions=0;
function finish(G,first,me){const X=E.cloneG(G);X.hands=G.hands.map(h=>h.slice());first(X);let g=0;
  while(X.phase==='play'&&g++<500){const q=X.turn,a=E.botAct(X,q);if(a.cards)E.doPlay(X,q,a.cards);else E.doPass(X,q);}return X.result.rows[me].total;}
for(let i=0;i<N;i++){const G=E.newGame({levels:['sharp','sharp','sharp'],target:1e9,memory:'human'});E.dealHand(G);G.need3D=false;const me=i%3;
  while(G.phase==='play'){const p=G.turn;
    if(p===me&&[0,1,2].some(q=>q!==p&&!G.out[q]&&G.hands[q].length<=10)){decisions++;
      G.levels[p]='expert';T.xCoh=0;const off=E.botAct(G,p).cards;T.xCoh=10;const on=E.botAct(G,p).cards;T.xCoh=0;G.levels[p]='sharp';
      if(sig(on)!==sig(off)){let a=0,b=0;for(let k=0;k<R;k++){a+=finish(G,X=>{if(on)E.doPlay(X,p,on);else E.doPass(X,p);},p);b+=finish(G,X=>{if(off)E.doPlay(X,p,off);else E.doPass(X,p);},p);}
        res.push({d:(a-b)/R,n:G.hands[p].length,minO:Math.min(...[0,1,2].filter(q=>q!==p&&!G.out[q]).map(q=>G.hands[q].length))});}}
    const a=E.botAct(G,p);if(a.cards)E.doPlay(G,p,a.cards);else E.doPass(G,p);}
  const m=res.reduce((t,x)=>t+x.d,0)/Math.max(1,res.length),sd=Math.sqrt(res.reduce((t,x)=>t+(x.d-m)**2,0)/Math.max(1,res.length-1));
  fs.writeFileSync(OUT,`hands ${i+1} late decisions ${decisions} changed ${res.length}  on minus off ${m.toFixed(1)} ± ${(sd/Math.sqrt(Math.max(1,res.length))).toFixed(1)} per changed decision\n`+JSON.stringify(res));}
