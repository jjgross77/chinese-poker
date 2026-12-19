// Disagreement miner: deal hands where a seat's plan holds a chain (consecutive pairs/triples/full houses), play them with Sharp,
// and at that seat's decisions compare Sharp's choice with a long Expert search. Writes one JSON line per decision.
// usage: node mine.js HANDS SEED DEALS out.jsonl
const E=require(process.env.ENGINE||'../src/engine.js'),fs=require('fs');
const [N,SEED,D,OUT]=[+process.argv[2],+process.argv[3],+process.argv[4]||60,process.argv[5]];
let s=SEED;E.setRNG(()=>{s=s*16807%2147483647;return (s-1)/2147483646;});
const RN='3456789TJQKA2',sig=cs=>cs?cs.slice().sort((a,b)=>a.r-b.r).map(c=>RN[c.r]).join(''):'pass';
const isChain=u=>u.type==='fullhouses'||u.type==='pairs'||u.type==='triples';
const kind=cs=>{if(!cs)return 'pass';const k=E.classify(cs);return k?(k.bomb?'bomb':k.type):'?';};
let done=0;
for(let h=0;h<N;h++){
  const G=E.newGame({levels:['sharp','sharp','sharp'],target:1e9,memory:'human'});E.dealHand(G);
  const seat=[0,1,2].find(p=>E.makePlan(G.hands[p]).some(isChain));if(seat===undefined)continue;
  const chainU=E.makePlan(G.hands[seat]).filter(isChain).map(u=>u.type+u.m);
  let dec=0,g=0;
  while(G.phase==='play'&&g++<400){const p=G.turn;
    if(p===seat&&dec<4&&Math.random()<0.6){
      const a=E.botAct(G,p),X=E.expertSearch(G,p);X.step(D);
      const vals=X.cands.map((c,i)=>({s:sig(c),k:kind(c),v:X.tot[i]/Math.max(1,X.n[i]),se:X.se(i)})),
        sh=vals[X.cands.indexOf(X.sharp)]||vals.find(v=>v.s===sig(a.cards)),best=vals.reduce((a,b)=>b.v>a.v?b:a);
      const handNow=G.hands[p],inChain=c=>c&&E.makePlan(handNow).filter(isChain).some(u=>true)&&c.length>=4;
      fs.appendFileSync(OUT,JSON.stringify({h,seat,chainU,lead:!G.trick.top,top:G.trick.top?G.trick.top.type:null,pts:G.trick.points,n:handNow.length,
        minO:Math.min(...[0,1,2].filter(q=>q!==p&&!G.out[q]).map(q=>G.hands[q].length)),
        sharp:sh&&{s:sh.s,k:sh.k,v:sh.v},best:{s:best.s,k:best.k,v:best.v,se:best.se},gap:sh?best.v-sh.v:null,hand:sig(handNow)})+'\n');
      // confirm big gaps head-to-head on fresh deals (the best of many noisy options looks better than it is)
      const bi=vals.indexOf(best);let conf=null,snap=null;
      if(sh&&best.v-sh.v>Math.max(8,2.5*best.se)&&X.cands[bi]!==X.sharp){const C=E.expertSearch(G,p,{cands:[X.sharp,X.cands[bi]],sharp:X.sharp});C.step(D*4);
        conf={gap:C.tot[1]/C.n[1]-C.tot[0]/C.n[0],se:Math.hypot(C.se(0),C.se(1))};
        snap={hands:G.hands.map(h=>h.map(c=>c.r*4+c.s)),log:G.log.filter(e=>e.t==='play'||e.t==='pass').length};}
      fs.appendFileSync(OUT,JSON.stringify({h,conf,snap,bestS:best.s,sharpS:sh&&sh.s})+'\n');
      dec++;done++;
      if(a.call)E.doCall(G,p);if(a.cards)E.doPlay(G,p,a.cards);else E.doPass(G,p);continue;}
    const a=E.botAct(G,p);if(a.call)E.doCall(G,p);if(a.cards)E.doPlay(G,p,a.cards);else E.doPass(G,p);}
}
console.log('decisions',done);
