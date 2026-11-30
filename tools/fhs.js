// Constructed hands: consecutive triples + one low pair + one high pair (rank HP) + 16 random cards.
// Same deals, seat 0 plays with TUNE.fhsTop=V (high pair joins the full houses) vs 9 (kept as a pair).
const E=require('../src/engine.js');const [N,R,S0,HP,V]=process.argv.slice(2).map(Number);
let s0=S0;const rg=()=>{s0=s0*16807%2147483647;return (s0-1)/2147483646;};
let d=0,dq=0,n=0,fa=0,fb=0,aff=0;
for(let i=0;i<N;i++){E.setRNG(rg);const G0=E.newGame({levels:['sharp','sharp','sharp'],target:1e9});E.dealHand(G0);const deck=G0.deck;
  const t=Math.floor(rg()*8);let lp;do{lp=Math.floor(rg()*10);}while(lp===t||lp===t+1);
  const used=new Set(),take=(r,k)=>{const cs=deck.filter(c=>c.r===r&&!used.has(c.id)).sort(()=>rg()-.5).slice(0,k);cs.forEach(c=>used.add(c.id));return cs;};
  const mine=[...take(t,3),...take(t+1,3),...take(lp,2),...take(HP,2)];
  const pool=deck.filter(c=>!used.has(c.id)&&![t,t+1,lp,HP].includes(c.r)).sort(()=>rg()-.5);mine.push(...pool.slice(0,16));
  E.TUNE.fhsTop=V;const pa=JSON.stringify(E.makePlan(mine));E.TUNE.fhsTop=9;if(pa===JSON.stringify(E.makePlan(mine)))continue;aff++;
  const rest0=deck.filter(c=>!mine.includes(c));
  for(let r=0;r<R;r++){const seed=Math.floor(rg()*2e9)+1;const res=[];
    for(const v of [V,9]){let s=seed;const rng=()=>{s=s*16807%2147483647;return (s-1)/2147483646;};E.setRNG(rng);
      const G=E.newGame({levels:['sharp','sharp','sharp'],target:1e9,memory:'human'});E.dealHand(G);const rest=rest0.slice();
      for(let k=rest.length-1;k>0;k--){const j=Math.floor(rng()*(k+1));[rest[k],rest[j]]=[rest[j],rest[k]];}
      G.hands=[mine.slice(),rest.slice(0,26),rest.slice(26)];G.turn=r%3;G.firstLead=false;G.need3D=false;
      while(G.phase==='play'){const p=G.turn;E.TUNE.fhsTop=p===0?v:9;const a=E.botAct(G,p);E.TUNE.fhsTop=9;if(a.call)E.doCall(G,p);if(a.cards)E.doPlay(G,p,a.cards);else E.doPass(G,p);}
      const row=G.result.rows[0];res.push({t:row.total-row.call,f:G.result.first===0});}
    const x=res[0].t-res[1].t;d+=x;dq+=x*x;n++;fa+=res[0].f;fb+=res[1].f;}}
console.log('high pair',['3','4','5','6','7','8','9','10','J','Q','K','A','2'][HP],'hands',aff,'plays',n,'diff',(d/n).toFixed(2),'±'+Math.sqrt((dq/n-(d/n)**2)/n).toFixed(2),'first',(100*fa/n).toFixed(1)+'% vs '+(100*fb/n).toFixed(1)+'%');
