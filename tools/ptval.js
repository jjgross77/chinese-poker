// Does holding point cards (esp. point bombs) add value beyond the points-outlook score?
// mode 'rand': random hands; mode 'kt': hands forced to contain KKKK and TTTT.
const E=require('../src/engine.js');const fs=require('fs');
const [N,R,S0]=process.argv.slice(2,5).map(Number),MODE=process.argv[5],OUT=process.argv[6];
let s=S0;const rng=()=>{s=s*16807%2147483647;return (s-1)/2147483646;};E.setRNG(rng);
const PV=r=>r===8||r===10?10:r===2?5:0; // rank index: 0=3 ... 2=5, 7=10, 10=K
const out=[];
for(let i=0;i<N;i++){
  const base=E.newGame({levels:['sharp','sharp','sharp'],target:1e9,memory:'human'});E.dealHand(base);
  let mine;
  if(MODE==='kt'){const deck=base.deck.slice();const pick=[],used=new Set();
    for(const r of [7,10]){const cs=deck.filter(c=>c.r===r);for(let k=cs.length-1;k>0;k--){const j=Math.floor(rng()*(k+1));[cs[k],cs[j]]=[cs[j],cs[k]];}cs.slice(0,4).forEach(c=>{pick.push(c);used.add(c.id);});}
    const rest=deck.filter(c=>!used.has(c.id)&&c.r!==7&&c.r!==10);for(let k=rest.length-1;k>0;k--){const j=Math.floor(rng()*(k+1));[rest[k],rest[j]]=[rest[j],rest[k]];}
    mine=pick.concat(rest.slice(0,18));}
  else mine=base.hands[0].slice();
  const ids=new Set(mine.map(c=>c.id)),rest=base.deck.filter(c=>!ids.has(c.id));
  const pl=E.makePlan(mine),ev=E.heScore(pl,false).sc;
  const pts=mine.reduce((a,c)=>a+(c.r===2?5:c.r===7||c.r===10?10:0),0);
  
  let tot=0,n=0,first=0,last=0,won=0;
  for(let r=0;r<R;r++){const G=E.newGame({levels:['sharp','sharp','sharp'],target:1e9,memory:'human'});E.dealHand(G);
    const u=rest.slice();for(let k=u.length-1;k>0;k--){const j=Math.floor(rng()*(k+1));[u[k],u[j]]=[u[j],u[k]];}
    G.hands=[mine.slice(),u.slice(0,26),u.slice(26,52)].map(h=>h.sort((a,b)=>a.r-b.r||a.s-b.s));
    G.turn=r%3;G.need3D=false;
    while(G.phase==='play'){const p=G.turn,a=E.botAct(G,p);if(a.call)E.doCall(G,p);if(a.cards)E.doPlay(G,p,a.cards);else E.doPass(G,p);}
    const row=G.result.rows[0];tot+=row.total-row.call;n++;if(G.result.first===0)first++;if(G.outOrder.length<2||(G.outOrder.indexOf(0)<0))last++;}
  out.push({ev,pts,bombs:pl.filter(x=>x.type==='bomb').map(x=>x.top+':'+(x.n||x.m||'')),mean:tot/n,pfirst:first/n,plast:last/n});}
fs.writeFileSync(OUT,JSON.stringify(out));
