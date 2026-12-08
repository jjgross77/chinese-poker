// P(win the game) for player 0 from scores (a, b, c), simulated with hand results sampled from bot self-play.
// The same random hand sequences are used for every starting score (common random numbers), so neighbouring cells are smooth.
const H=require('/tmp/hs1.json').concat(require('/tmp/hs2.json'));const M=+process.argv[2]||3000,T=1000;
const G=[0,50,100,150,200,250,300,350,400,450,500,550,600,650,700,750,800,850,900,950,990];const K=G.length;
let s=12345;const rnd=()=>{s=s*16807%2147483647;return (s-1)/2147483646;};
const L=40,seq=[];for(let m=0;m<M;m++){const q=[];for(let k=0;k<L;k++){const h=H[Math.floor(rnd()*H.length)],perm=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]][Math.floor(rnd()*6)];q.push(perm.map(i=>h[i]));}seq.push(q);}
const out=new Uint16Array(K*K*K);
for(let i=0;i<K;i++)for(let j=0;j<K;j++)for(let k=0;k<K;k++){let w=0;
  for(let m=0;m<M;m++){let a=G[i],b=G[j],c=G[k];const q=seq[m];
    for(let t=0;t<L;t++){const h=q[t];a+=h[0];b+=h[1];c+=h[2];if(a>=T||b>=T||c>=T){const mx=Math.max(a,b,c);if(a===mx)w+=1/((a===mx)+(b===mx)+(c===mx));break;}}}
  out[(i*K+j)*K+k]=Math.round(65535*w/M);}
require('fs').writeFileSync('/tmp/wintab.b64',Buffer.from(out.buffer).toString('base64'));
const P=(i,j,k)=>out[(i*K+j)*K+k]/65535;
console.log('start',P(0,0,0).toFixed(3),'| 980 vs 680/740:',P(20,13,14).toFixed(3),'(approx 990/650/750)','| Jasper view 740 vs 980/680:',P(14,20,13).toFixed(3),'| Jasper 720 vs 890/790:',P(14,17,15).toFixed(3));
