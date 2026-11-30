// Same deal twice: seat `me` uses TUNE variant V (JSON) vs base; others base. Reports diff over all hands and affected hands.
const E=require('../src/engine.js');const H=+process.argv[2],S0=+process.argv[3],V=JSON.parse(process.argv[4]);
const base={};for(const k in V)base[k]=E.TUNE[k];
function play(seed,me,useV){let s=seed;E.setRNG(()=>{s=s*16807%2147483647;return (s-1)/2147483646;});
  const G=E.newGame({levels:['sharp','sharp','sharp'],target:1e9,memory:'human'});E.dealHand(G);
  Object.assign(E.TUNE,useV?V:base);const sig=JSON.stringify(E.makePlan(G.hands[me]));Object.assign(E.TUNE,base);
  while(G.phase==='play'){const p=G.turn;Object.assign(E.TUNE,useV&&p===me?V:base);const a=E.botAct(G,p);Object.assign(E.TUNE,base);
    if(a.call)E.doCall(G,p);if(a.cards)E.doPlay(G,p,a.cards);else E.doPass(G,p);}
  return {r:G.result,sig};}
let d=0,dq=0,n=0,da=0,dqa=0,na=0,fa=0,fb=0;
for(let i=0;i<H;i++){const seed=(S0+i*7919)%2147483646+1,me=i%3;const a=play(seed,me,true),b=play(seed,me,false);
  const x=a.r.rows[me].total-b.r.rows[me].total;d+=x;dq+=x*x;n++;if(a.sig!==b.sig){da+=x;dqa+=x*x;na++;fa+=a.r.first===me;fb+=b.r.first===me;}}
const se=(s,q,k)=>Math.sqrt((q/k-(s/k)**2)/k);
console.log(JSON.stringify(V),'all',n,(d/n).toFixed(2),'±'+se(d,dq,n).toFixed(2),'| affected',na,(da/Math.max(1,na)).toFixed(1),'±'+se(da,dqa,Math.max(1,na)).toFixed(1),'first',fa,'vs',fb);
