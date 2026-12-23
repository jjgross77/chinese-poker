// Any Expert setting on vs off (env ON / OFF as JSON, default bomb reading; CALLER=1 = only decisions with an opposing caller still in): where Expert's choice changes, finish the real deal R times with each choice (Sharp finishing).
// usage: node bombread.js hist|deal N SEED R OUT [history.json]
const E=require(process.env.ENGINE||'../src/engine.js'),fs=require('fs');const [mode,N,S0,R,OUT,HF]=[process.argv[2],...process.argv.slice(3,6).map(Number),process.argv[6],process.argv[7]];
let s=S0;const rnd=()=>{s=s*16807%2147483647;return (s-1)/2147483646;};E.setRNG(rnd);const T=E.TUNE;T.xMixP=0;
const sig=cs=>cs?cs.map(c=>c.r).sort((a,b)=>a-b).join(','):'pass',bomb=cs=>cs&&E.classify(cs).bomb;const res=[];let dec=0;const ON=JSON.parse(process.env.ON||'{"xBomb":true}'),OFF=JSON.parse(process.env.OFF||'{"xBomb":false}'),FIN=JSON.parse(process.env.FIN||'{}');
function fin(G,cs,me){const X=E.cloneG(G);X.target=1e9;if(cs)E.doPlay(X,me,cs);else E.doPass(X,me);let g=0;while(X.phase==='play'&&g++<500){const q=X.turn,a=E.botAct(X,q);if(a.cards)E.doPlay(X,q,a.cards);else E.doPass(X,q);}return [X.result.rows[me].total,X.result.first===me?1:0];}
function look(G,p,hand){if(process.env.CALLER&&!G.called.some((c,q)=>c&&q!==p&&!G.out[q]))return;const lv=G.levels[p];G.levels[p]='expert';dec++;const seed=Math.floor(rnd()*2e9)+1;
  Object.assign(T,OFF);s=seed;const off=E.botAct(G,p).cards;Object.assign(T,ON);s=seed;const on=E.botAct(G,p).cards;Object.assign(T,OFF,FIN);G.levels[p]=lv;
  if(sig(on)!==sig(off)){let d=0,f=0;for(let k=0;k<R;k++){const a=fin(G,on,p),b=fin(G,off,p);d+=a[0]-b[0];f+=a[1]-b[1];}
    res.push({hand,d:d/R,f:f/R,n:G.hands[p].length,pts:G.trick.points,lead:!G.trick.top,on:on?(bomb(on)?'bomb':'play'):'pass',off:off?(bomb(off)?'bomb':'play'):'pass',onS:sig(on),offS:sig(off)});}Object.assign(T,OFF);}
function save(h){const n=res.length||1,m=res.reduce((t,x)=>t+x.d,0)/n,by={};res.forEach(x=>by[x.hand]=(by[x.hand]||0)+x.d-m);const se=Math.sqrt(Object.values(by).reduce((t,x)=>t+x*x,0))/n;
  fs.writeFileSync(OUT,`hands ${h} decisions ${dec} changed ${res.length} | on minus off ${m.toFixed(1)} ± ${se.toFixed(1)} pts per changed decision, first-out ${(100*res.reduce((t,x)=>t+x.f,0)/n).toFixed(1)}%\n`+JSON.stringify(res));}
if(mode==='deal')for(let i=0;i<N;i++){const G=E.newGame({levels:['sharp','sharp','sharp'],target:1e9,memory:'human'});E.dealHand(G);const me=i%3;
  while(G.phase==='play'){const p=G.turn;if(p===me&&!(G.firstLead))look(G,p,i);const a=E.botAct(G,p);if(a.call)E.doCall(G,p);if(a.cards)E.doPlay(G,p,a.cards);else E.doPass(G,p);}save(i+1);}
else{const H=JSON.parse(fs.readFileSync(HF)).hands.filter(x=>x.lv[1]==='expert'&&x.lv[2]==='expert').reverse();
  for(let i=0;i<Math.min(N,H.length);i++){const x=H[i],G=E.newGame({levels:['human','sharp','sharp'],target:1e9,memory:'human'});E.dealHand(G);const u=new Set(),take=k=>{const c=G.deck.find(c=>c.r*4+c.s===k&&!u.has(c.id));u.add(c.id);return c;};
    G.hands=x.start.hands.map(h=>h.map(take));G.turn=x.start.turn;G.need3D=false;const me=1+i%2;
    for(const [p,w] of x.acts){if(w==='call'){E.doCall(G,p);continue;}if(p===me&&!G.firstLead)look(G,p,i);
      if(w==='pass')E.doPass(G,p);else{const z=new Set();E.doPlay(G,p,w.map(k=>{const c=G.hands[p].find(c=>c.r*4+c.s===k&&!z.has(c.id));z.add(c.id);return c;}));}}save(i+1);}}
