// Same deal twice: seat `me` played by Expert with settings A, then with settings B; opponents Sharp.
const E=require('./engine.js');const H=+process.argv[2],S0=+process.argv[3],A=JSON.parse(process.argv[4]),B=JSON.parse(process.argv[5]),OUT=process.argv[6];
const fs=require('fs');const D={};for(const k of new Set([...Object.keys(A),...Object.keys(B)]))D[k]=E.TUNE[k];
let d=0,dq=0,n=0,fa=0,fb=0,diff=0;
function play(seed,me,cfg){Object.assign(E.TUNE,D,cfg);let s=seed;E.setRNG(()=>{s=s*16807%2147483647;return (s-1)/2147483646;});
  const levels=['sharp','sharp','sharp'];levels[me]='expert';const G=E.newGame({levels,target:1e9,memory:'human'});E.dealHand(G);const mv=[];
  while(G.phase==='play'){const p=G.turn,a=E.botAct(G,p);if(p===me)mv.push(a.cards?a.cards.map(c=>c.id).join(','):'-');if(a.call)E.doCall(G,p);if(a.cards)E.doPlay(G,p,a.cards);else E.doPass(G,p);}
  return {r:G.result,mv:mv.join('|')};}
for(let i=0;i<H;i++){const seed=(S0+i*7919)%2147483646+1,me=i%3;const a=play(seed,me,A),b=play(seed,me,B);
  const x=a.r.rows[me].total-b.r.rows[me].total;d+=x;dq+=x*x;n++;fa+=a.r.first===me;fb+=b.r.first===me;if(a.mv!==b.mv)diff++;
  if(n%10===0){const m=d/n,se=Math.sqrt((dq/n-m*m)/n);fs.writeFileSync(OUT,`hands ${n}  A minus B ${m.toFixed(1)} ± ${se.toFixed(1)} pts/hand  first A ${(100*fa/n).toFixed(1)}% B ${(100*fb/n).toFixed(1)}%  play differed in ${diff}\n`);}}
