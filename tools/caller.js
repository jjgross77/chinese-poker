// Sharp with settings V vs defaults on the same deals, counting only hands where someone called. Seat `me` never calls (so calls stay equal).
// Reports per hand-with-a-caller and per hand where the setting changed `me`'s play. usage: node caller.js HANDS SEED '{"waitCaller":0.5}'
const E=require(process.env.ENGINE||'../src/engine.js');const [N,S0,V]=[+process.argv[2],+process.argv[3],JSON.parse(process.argv[4])];const T=E.TUNE,D={};for(const k in V)D[k]=T[k];
function play(seed,me,on){let s=seed;E.setRNG(()=>{s=s*16807%2147483647;return (s-1)/2147483646;});const G=E.newGame({levels:['sharp','sharp','sharp'],target:1e9,memory:'human'});E.dealHand(G);const mv=[];
  while(G.phase==='play'){const p=G.turn;if(on&&p===me)Object.assign(T,V);const a=E.botAct(G,p);Object.assign(T,D);if(p===me)mv.push(a.cards?a.cards.map(c=>c.id).join():'-');if(a.call&&p!==me)E.doCall(G,p);if(a.cards)E.doPlay(G,p,a.cards);else E.doPass(G,p);}
  return {t:G.result.rows[me].total,f:G.result.first===me,l:!G.outOrder.slice(0,2).includes(me),c:G.called.some(x=>x),m:mv.join('|')};}
let n=0,k=0,d=0,q=0,f=0,l=0;for(let i=0;i<N;i++){const seed=(S0+i*7919)%2147483646+1,me=i%3,b=play(seed,me,false);if(!b.c)continue;n++;const a=play(seed,me,true);if(a.m===b.m)continue;const x=a.t-b.t;k++;d+=x;q+=x*x;f+=a.f-b.f;l+=a.l-b.l;}
console.log(JSON.stringify(V),`hands with a caller ${n} | changed ${k} | per changed ${(d/k).toFixed(1)} ±${Math.sqrt((q/k-(d/k)**2)/k).toFixed(1)} | per caller-hand ${(d/n).toFixed(2)} | first ${(100*f/k).toFixed(1)}% last ${(100*l/k).toFixed(1)}%`);
