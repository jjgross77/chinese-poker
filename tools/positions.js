// Test positions: spots flagged in real games (or built by hand), each with the play(s) that pass or fail.
// usage: node positions.js [deep]   — deep also prints a long Expert search's value for each option
const E=require(process.env.ENGINE||'../src/engine.js'),fs=require('fs'),path=require('path');
const RN='3456789TJQKA2',sig=cs=>cs?cs.slice().sort((a,b)=>a.r-b.r).map(c=>RN[c.r]).join(''):'pass';
function build(P,level){let s=12345;E.setRNG(()=>{s=s*16807%2147483647;return (s-1)/2147483646;});
  const lv=['sharp','sharp','sharp'];lv[P.seat]=level;const G=E.newGame({levels:lv,target:P.target||1000,memory:'human'});E.dealHand(G);
  const used=new Set(),take=code=>{const c=G.deck.find(c=>c.r*4+c.s===code&&!used.has(c.id));if(!c)throw Error('card '+code);used.add(c.id);return c;};
  if(P.mid){G.hands=P.mid.hands.map(x=>x.map(take));G.scores=(P.mid.scores||[0,0,0]).slice();G.need3D=false;G.firstLead=false;G.hasPlayed=[true,true,true];G.turn=P.mid.acts[0][0];P={...P,start:{hands:[],turn:G.turn,scores:G.scores},acts:P.mid.acts};}
  else G.hands=P.start.hands.map(x=>x.map(take));if(!P.start.hands.length===false){G.turn=P.start.turn;G.scores=(P.start.scores||[0,0,0]).slice();G.need3D=false;}
  for(const [p,w] of P.acts){if(w==='call'){E.doCall(G,p);continue;}if(w==='pass'){E.doPass(G,p);continue;}
    const u=new Set();E.doPlay(G,p,w.map(code=>{const c=G.hands[p].find(c=>c.r*4+c.s===code&&!u.has(c.id));if(!c)throw Error('not in hand '+code);u.add(c.id);return c;}));}
  if(G.turn!==P.seat)throw Error(P.name+': not seat '+P.seat+' to act');if(P.trickPts!=null)G.trick.points=P.trickPts;return G;}
const deep=process.argv[2]==='deep',dir=path.join(__dirname,'positions');let pass=0,n=0;
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.json')))for(const P of JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'))){if(process.argv[4]&&!P.name.includes(process.argv[4]))continue;
  const res={};for(const level of ['sharp','expert']){const G=build(P,level),a=E.botAct(G,P.seat),s=sig(a.cards);
    const ok=P.accept?P.accept.includes(s):!(P.reject||[]).includes(s);res[level]=(P.soft?(ok?'ok   ':'soft '):(ok?'PASS ':'FAIL '))+s;if(!P.soft){n++;pass+=ok;}}
  console.log(P.name.padEnd(24),'sharp:',res.sharp.padEnd(22),'expert:',res.expert);
  if(deep){const G=build(P,'expert'),X=E.expertSearch(G,P.seat);X.step(+process.argv[3]||150);
    X.cands.map((c,i)=>[sig(c),X.tot[i]/X.n[i],X.se(i)]).sort((a,b)=>b[1]-a[1]).slice(0,6).forEach(([s,v,se])=>console.log('     ',s.padEnd(18),v.toFixed(1),'±'+se.toFixed(1)));}}
console.log(pass+'/'+n+' passed');
