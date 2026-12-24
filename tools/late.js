// One hand from late-game scores, Sharp in every seat, `me` with settings V vs defaults. Scores by me's chance of winning the GAME
// after the hand (win table), counted where V changed a play. usage: node late.js HANDS SEED '{V}'
const E=require(process.env.ENGINE||'../src/engine.js');const [N,S0,V]=[+process.argv[2],+process.argv[3],JSON.parse(process.argv[4])];const T=E.TUNE,D={};for(const k in V)D[k]=T[k];
function play(seed,me,on){let s=seed;const r=()=>{s=s*16807%2147483647;return (s-1)/2147483646;};for(let i=0;i<5;i++)r();E.setRNG(r);
  const G=E.newGame({levels:['sharp','sharp','sharp'],target:1000,memory:'human'});G.scores=[0,1,2].map(()=>5*Math.floor((400+r()*580)/5));if(Math.max(...G.scores)<750)G.scores[Math.floor(r()*3)]=750+5*Math.floor(r()*46);const st=G.scores.slice();E.dealHand(G);const mv=[];
  while(G.phase==='play'){const p=G.turn;if(on&&p===me)Object.assign(T,V);const a=E.botAct(G,p);Object.assign(T,D);if(p===me)mv.push(a.cards?a.cards.map(c=>c.id).join():'-');if(a.call)E.doCall(G,p);if(a.cards)E.doPlay(G,p,a.cards);else E.doPass(G,p);}
  const f=st.map((x,q)=>x+G.result.rows[q].total);return {w:100*E.winP(f,me,1000),t:G.result.rows[me].total,l:!G.outOrder.slice(0,2).includes(me),m:mv.join('|')};}
let k=0,d=0,q=0,t=0,l=0;for(let i=0;i<N;i++){const seed=(S0+i*7919)%2147483646+1,me=i%3,b=play(seed,me,false),a=play(seed,me,true);if(a.m===b.m)continue;const x=a.w-b.w;k++;d+=x;q+=x*x;t+=a.t-b.t;l+=a.l-b.l;}
console.log(JSON.stringify(V),`late hands ${N} | changed ${k} (${(100*k/N).toFixed(1)}%) | game-win change per changed hand ${(d/k).toFixed(1)}% ±${Math.sqrt((q/k-(d/k)**2)/k).toFixed(1)} | points ${(t/k).toFixed(0)} | last ${(100*l/k).toFixed(0)}%`);
