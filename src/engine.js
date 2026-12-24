// ===== ENGINE: Big Two family variant =====
const RN=['3','4','5','6','7','8','9','10','J','Q','K','A','2'];
const SUIT=['♠','♥','♣','♦'];
const RED=[false,true,false,true];
const ptsR=r=>(r===7||r===10)?10:(r===2?5:0);
const ptsOf=cs=>cs.reduce((a,c)=>a+ptsR(c.r),0);
const is3D=c=>c.r===0&&c.s===3;
let RNG=Math.random;

function makeDeck(){const d=[];let id=0;
  for(let s=0;s<4;s++)for(let r=0;r<13;r++)d.push({id:id++,r,s});
  for(const s of [0,1])for(let r=0;r<13;r++)d.push({id:id++,r,s});
  return d;}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(RNG()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const sortCards=cs=>cs.sort((a,b)=>a.r-b.r||a.s-b.s||a.id-b.id);
function countsOf(cs){const c=Array(13).fill(0);for(const x of cs)c[x.r]++;return c;}

// ---- classification ----
function classify(cards){
  const n=cards.length;if(!n)return null;
  const cnt=countsOf(cards),ranks=[];for(let r=0;r<13;r++)if(cnt[r])ranks.push(r);
  const mk=(type,top,x)=>Object.assign({type,top,size:n,bomb:type==='bomb'||type==='sflush'},x||{});
  if(ranks.length===1)return mk(n===1?'single':n===2?'pair':n===3?'triple':'bomb',ranks[0]);
  const hi=ranks[ranks.length-1];
  const consec=hi<=11&&ranks.every((r,i)=>!i||r===ranks[i-1]+1);
  const all=k=>ranks.every(r=>cnt[r]===k);
  if(consec&&all(1)&&n>=5){const flush=cards.every(c=>c.s===cards[0].s);return mk(flush?'sflush':'straight',hi,flush?{suit:cards[0].s}:{});}
  if(consec&&all(2))return mk('pairs',hi);
  if(consec&&all(3))return mk('triples',hi);
  if(n===5&&ranks.length===2){const t=ranks.find(r=>cnt[r]===3);if(t!==undefined)return mk('fullhouse',t);}
  if(n%5===0&&n>=10){const k=n/5;
    for(let s=11-k+1;s>=0;s--){let ok=true;for(let i=0;i<k;i++)if(cnt[s+i]<3){ok=false;break;}
      if(!ok)continue;const rem=cnt.slice();for(let i=0;i<k;i++)rem[s+i]-=3;
      if(rem.every(x=>x%2===0))return mk('fullhouses',s+k-1,{k});}}
  return null;}

function beats(a,b){
  if(!b)return true;
  if(a.bomb){if(!b.bomb)return true;
    if(a.size!==b.size)return a.size>b.size;
    const ka=a.type==='bomb'?2:1,kb=b.type==='bomb'?2:1;
    if(ka!==kb)return ka>kb;return a.top>b.top;}
  if(b.bomb)return false;
  return a.type===b.type&&a.size===b.size&&a.top>b.top;}

const NAMES={single:'Single',pair:'Pair',triple:'Three of a kind',pairs:'Consecutive pairs',triples:'Consecutive triples',
  fullhouse:'Full house',fullhouses:'Consecutive full houses',straight:'Straight',bomb:'Bomb',sflush:'Straight flush bomb'};
function describe(c){
  const R=RN[c.top];
  switch(c.type){
    case 'single':return R;
    case 'pair':return 'Pair of '+R+'s';
    case 'triple':return 'Three '+R+'s';
    case 'bomb':return 'Bomb: '+['','','','','four','five','six'][c.size]+' '+R+'s';
    case 'pairs':return (c.size/2)+' consecutive pairs to '+R;
    case 'triples':return (c.size/3)+' consecutive triples to '+R;
    case 'fullhouse':return 'Full house, '+R+'s';
    case 'fullhouses':return c.k+' full houses to '+R+'s';
    case 'straight':return c.size+'-card straight to '+R;
    case 'sflush':return c.size+'-card straight flush to '+R+SUIT[c.suit];}
  return '';}
function typeReq(c){ // what kind of hand beats c, for status text
  if(c.bomb)return 'a bigger bomb';
  const t={single:'a higher single',pair:'a higher pair',triple:'a higher three of a kind',fullhouse:'a higher full house',
    pairs:(c.size/2)+' higher consecutive pairs',triples:(c.size/3)+' higher consecutive triples',
    fullhouses:c.k+' higher consecutive full houses',straight:'a higher '+c.size+'-card straight'}[c.type];
  return t+' (or a bomb)';}

// ---- generation of plays from a hand ----
function byRank(hand){const b=Array.from({length:13},()=>[]);for(const c of hand)b[c.r].push(c);return b;}
function sfRuns(hand){ // maximal straight-flush runs per suit: [{s,lo,hi}]
  const out=[];for(let s=0;s<4;s++){const has=Array(12).fill(false);for(const c of hand)if(c.s===s&&c.r<12)has[c.r]=true;
    let r=0;while(r<12){if(!has[r]){r++;continue;}let e=r;while(e+1<12&&has[e+1])e++;if(e-r+1>=5)out.push({s,lo:r,hi:e});r=e+1;}}
  return out;}
function sfCards(hand,s,lo,hi){const out=[];for(let r=lo;r<=hi;r++)out.push(hand.find(c=>c.s===s&&c.r===r));return out;}
// pick cards: needs = array of [rank,m]; avoid = Set of ids preferred not to use; force3D
function pick(hand,needs,avoid,force3D){
  const b=byRank(hand),out=[];
  for(const [r,m] of needs){
    const list=b[r].slice().sort((x,y)=>(force3D&&is3D(y)?1:0)-(force3D&&is3D(x)?1:0)||((avoid&&avoid.has(x.id))?1:0)-((avoid&&avoid.has(y.id))?1:0));
    if(list.length<m)return null;out.push(...list.slice(0,m));}
  return out;}

// all plays in hand that beat `top` (top null => not used)
function genBeats(hand,top,avoid){
  const c=countsOf(hand),res=[],add=cs=>{if(!cs)return;const cb=classify(cs);if(cb&&beats(cb,top))res.push({cards:cs,combo:cb});};
  if(!top.bomb){
    const t=top.type,n=top.size;
    if(t==='single'||t==='pair'||t==='triple'){const m=n;for(let r=top.top+1;r<13;r++)if(c[r]>=m)add(pick(hand,[[r,m]],avoid));}
    if(t==='pairs'||t==='triples'||t==='straight'){const m=t==='pairs'?2:t==='triples'?3:1,L=n/m;
      for(let s=0;s+L-1<=11;s++){const hi=s+L-1;if(hi<=top.top)continue;let ok=true;for(let r=s;r<=hi;r++)if(c[r]<m){ok=false;break;}
        if(ok){const nd=[];for(let r=s;r<=hi;r++)nd.push([r,m]);add(pick(hand,nd,avoid));}}}
    if(t==='fullhouse'){for(let tr=top.top+1;tr<13;tr++)if(c[tr]>=3)for(let p=0;p<13;p++)if(p!==tr&&c[p]>=2)add(pick(hand,[[tr,3],[p,2]],avoid));}
    if(t==='fullhouses'){const k=top.k;
      for(let s=0;s+k-1<=11;s++){const hi=s+k-1;if(hi<=top.top)continue;let ok=true;for(let r=s;r<=hi;r++)if(c[r]<3){ok=false;break;}
        if(!ok)continue;const rem=c.slice();for(let r=s;r<=hi;r++)rem[r]-=3;
        const nd=[];for(let r=s;r<=hi;r++)nd.push([r,3]);
        // choose k pairs: prefer ranks with exactly 2 left, low first, then others
        const order=[];for(let r=0;r<13;r++)if(rem[r]>=2)order.push(r);
        order.sort((a,b)=>((rem[a]===2||rem[a]===4)?0:1)-((rem[b]===2||rem[b]===4)?0:1)||a-b);
        let need=k;const extra={};for(const r of order){while(need&&rem[r]>=2){rem[r]-=2;extra[r]=(extra[r]||0)+2;need--;}if(!need)break;}
        if(need)continue;
        const nd2=nd.map(([r,m])=>[r,m+(extra[r]||0)]);for(const r in extra)if(!nd2.find(x=>x[0]===+r))nd2.push([+r,extra[r]]);
        add(pick(hand,nd2,avoid));}}
  }
  for(let r=0;r<13;r++)for(let m=4;m<=c[r];m++)add(pick(hand,[[r,m]],avoid));
  for(const run of sfRuns(hand))for(let lo=run.lo;lo<=run.hi-4;lo++)for(let hi=lo+4;hi<=run.hi;hi++)add(sfCards(hand,run.s,lo,hi));
  return res;}

// ---- planning: split a hand into combos, minimising cost ----
function unitCost(type,top,m){
  if(type==='bomb')return W.bomb-(TUNE.bombBig||0)*Math.max(0,(m||4)-4); // a fifth or sixth card makes a bomb much harder to beat
  if(type==='sflush')return W.bomb;
  if(type==='single'&&top===12)return TUNE.two1;
  if(type==='pair')return (1-W.sgl*top/12)*TUNE.pairMul;
  if(type==='single'||type==='pair')return 1-W.sgl*top/12;
  if(type==='triple'||type==='fullhouse')return W.trB-W.trS*top/12;
  return W.seqB-W.seqS*top/11;}
// Every hand-set number the Sharp bots use, in one place (so they can be tuned by self-play).
// Tuned by self-play (vs. Sharp and mixed Sharp/Easy tables).
const W={sgl:0.7,trB:0.741,trS:0.6,seqB:0.575,seqS:0.513,bomb:-0.658,
  tempo:0.3,ptw:0.05,spend2:0.217,urg:0.35,urgLast:0.393,bombPen:0.5,bombPenS:0.12,endB:2.116,playMin:0.132,
  lSize:0,lPts:0.022,lBoss:0.6,lEq:1.6,lSingle:1.051,lOver:0.068,lUnder:-0.067,thr:0.72};
let MEMO=new Map();
function dfs(c){
  let r=0;while(r<13&&!c[r])r++;
  if(r===13)return {cost:0,list:[]};
  const key=c.join('')+(TUNE.dfsFHs?'|H':'')+(TUNE.bombBig?'|'+TUNE.bombBig:'')+(TUNE.dfsFH?'|F':'');const hit=MEMO.get(key);if(hit)return hit;
  let best=null;
  const tryC=(combo,ranks,m)=>{for(const x of ranks)c[x]-=m;const sub=dfs(c);for(const x of ranks)c[x]+=m;
    const tot=unitCost(combo.type,combo.top,combo.m)+sub.cost;if(!best||tot<best.cost)best={cost:tot,list:[combo].concat(sub.list)};};
  const m0=c[r];
  tryC({type:m0===1?'single':m0===2?'pair':m0===3?'triple':'bomb',top:r,lo:r,m:m0},[r],m0);
  if(TUNE.split2&&r===12&&m0>=2&&m0<=3)tryC({type:'single',top:r,lo:r,m:1},[r],1); // keep a 2 as a lone control
  if(TUNE.dfsFH&&!TUNE.noFH){ // a full house is one play: cost it as one, instead of a triple plus a separate pair
    const pmax=TUNE.fhsTop??9;
    // exact triples and pairs only: never pull cards out of a bomb
    if(m0===3)for(let q=r+1;q<=pmax;q++)if(c[q]===2||c[q]===3){c[r]-=3;c[q]-=2;const sub=dfs(c);c[r]+=3;c[q]+=2;
      const tot=unitCost('fullhouse',r)+sub.cost;if(tot<best.cost)best={cost:tot,list:[{type:'fullhouse',top:r,lo:r,m:3,pair:q}].concat(sub.list)};}
    if((m0===2||m0===3)&&r<=pmax)for(let q=r+1;q<=12;q++)if(c[q]===3){c[r]-=2;c[q]-=3;const sub=dfs(c);c[r]+=2;c[q]+=3;
      const tot=unitCost('fullhouse',q)+sub.cost;if(tot<best.cost)best={cost:tot,list:[{type:'fullhouse',top:q,lo:q,m:3,pair:r}].concat(sub.list)};}}
  if(TUNE.dfsFHs&&!TUNE.noFH&&m0===3&&r<=10&&c[r+1]===3){ // consecutive full houses as one play: runs of exact triples plus one pair each
    let L=1;while(r+L<=11&&c[r+L]===3)L++;
    for(let len=2;len<=Math.min(L,3);len++){const hi=r+len-1,Q=[];for(let q=hi+1;q<=(TUNE.fhsTop??11);q++)if(c[q]===2||c[q]===3)Q.push(q);
      const pick=(start,chosen)=>{if(chosen.length===len){for(let x=r;x<=hi;x++)c[x]-=3;for(const q of chosen)c[q]-=2;const sub=dfs(c);for(let x=r;x<=hi;x++)c[x]+=3;for(const q of chosen)c[q]+=2;
          const tot=unitCost('fullhouses',hi,3)+sub.cost;if(tot<best.cost)best={cost:tot,list:[{type:'fullhouses',top:hi,lo:r,m:3,k:len,pairsR:chosen.slice()}].concat(sub.list)};return;}
        for(let i=start;i<Q.length;i++){chosen.push(Q[i]);pick(i+1,chosen);chosen.pop();}};
      pick(0,[]);}}
  if(r<=11)for(const [m,minL,type] of [[1,5,'straight'],[2,2,'pairs'],[3,2,'triples']]){
    if(c[r]<m)continue;let L=0;while(r+L<=11&&c[r+L]>=m)L++;
    for(let len=minL;len<=L;len++){const rs=[];for(let i=0;i<len;i++)rs.push(r+i);tryC({type,top:r+len-1,lo:r,m},rs,m);}}
  if(MEMO.size>400000)MEMO.clear();
  MEMO.set(key,best);return best;}
function finalize(list){
  list=list.map(x=>Object.assign({},x));
  const pairs=list.filter(x=>x.type==='pair'&&x.top<=9).sort((a,b)=>a.top-b.top);
  const used=new Set(),out=[];
  const trips=list.filter(x=>x.type==='triple').sort((a,b)=>a.top-b.top);
  if(!TUNE.noFH)for(const t of trips){const p=pairs.find(q=>!used.has(q));if(p){used.add(p);t.type='fullhouse';t.pair=p.top;}}
  if(TUNE.fhBreak&&!TUNE.noFH){const bare=trips.filter(t=>t.type==='triple');
    for(const run of list.filter(x=>x.type==='pairs'&&x.top<=9&&!used.has(x))){const L=run.top-run.lo+1;if(L>3||bare.length<L)continue;
      used.add(run);for(let r=run.lo;r<=run.top;r++){const t=bare.shift();t.type='fullhouse';t.pair=r;}}}
  const pairsHi=list.filter(x=>x.type==='pair'&&x.top>9&&x.top<=(TUNE.fhsTop??9)).sort((a,b)=>a.top-b.top);
  for(const t of list.filter(x=>x.type==='triples')){const k=t.top-t.lo+1;let avail=pairs.filter(q=>!used.has(q));if(avail.length<k)avail=avail.concat(pairsHi.filter(q=>!used.has(q)));
    if(avail.length>=k){t.type='fullhouses';t.pairsR=avail.slice(0,k).map(q=>{used.add(q);return q.top;});}}
  for(const x of list)if(!used.has(x))out.push(x);
  out.cost=out.reduce((a,x)=>a+unitCost(x.type,x.top,x.m),0);return out;}
function needsOf(p){
  if(p.type==='sflush')return null;
  if(p.type==='single'||p.type==='pair'||p.type==='triple'||p.type==='bomb')return [[p.top,p.m]];
  if(p.type==='fullhouse')return [[p.top,3],[p.pair,2]];
  const nd=[];for(let r=p.lo;r<=p.top;r++)nd.push([r,p.m]);
  if(p.type==='fullhouses')for(const r of p.pairsR){const e=nd.find(x=>x[0]===r);if(e)e[1]+=2;else nd.push([r,2]);}
  return nd;}
function makePlan(hand){
  let best=finalize(dfs(countsOf(hand)).list);best.sf=null;
  for(const run of sfRuns(hand)){
    const cards=sfCards(hand,run.s,run.lo,run.hi),ids=new Set(cards.map(c=>c.id));
    const rest=hand.filter(c=>!ids.has(c.id));const pl=finalize(dfs(countsOf(rest)).list);
    const cost=pl.cost+unitCost('sflush');
    if(cost<best.cost-0.3){pl.push({type:'sflush',top:run.hi,lo:run.lo,s:run.s,cards});pl.cost=cost;pl.sf=ids;best=pl;}}
  return best;}
const planCost=h=>h.length?makePlan(h).cost:-5;
// A player committed to a grouping: the units still intact, plus a fresh plan for any loose cards.
function fixedPlan(G,p){const F=G.fix&&G.fix[p];if(!F)return null;let pool=G.hands[p].slice();const out=[];
  // straight flushes claim their exact cards first, so another unit can't take one of them
  for(const u of F.filter(u=>u.type==='sflush').concat(F.filter(u=>u.type!=='sflush'))){if(u.type==='sflush'){if(u.cards.every(c=>pool.some(x=>x.id===c.id))){out.push(u);const ids=new Set(u.cards.map(c=>c.id));pool=pool.filter(c=>!ids.has(c.id));}continue;}
    const cs=pick(pool,needsOf(u));if(cs){out.push(u);const ids=new Set(cs.map(c=>c.id));pool=pool.filter(c=>!ids.has(c.id));}}
  if(pool.length)out.push(...finalize(dfs(countsOf(pool)).list));out.sf=null;return out;}
const playSig=cs=>{const c=classify(cs);return (c&&c.type==='sflush'?'f'+c.suit:'')+cs.map(x=>x.r).sort((a,b)=>a-b).join(',');};
function planToPlays(hand,plan,force3D){
  // turn the plan into actual cards; each card can only be used once (straight flushes claim theirs first)
  const avoid=plan.sf||new Set(),out=[];let pool=hand.slice();
  const order=plan.map((p,i)=>i).sort((a,b)=>(plan[a].type==='sflush'?0:1)-(plan[b].type==='sflush'?0:1));
  for(const i of order){const p=plan[i];
    const cards=p.type==='sflush'?p.cards:pick(pool,needsOf(p),avoid,force3D);
    if(!cards)continue;const ids=new Set(cards.map(c=>c.id));pool=pool.filter(c=>!ids.has(c.id));
    const cb=classify(cards);if(cb)out.push({i,cards,combo:cb,unit:p});}
  return out.sort((a,b)=>a.i-b.i);}

// ---- knowledge for bots ----
// What a bot remembers. 'perfect' tracks every card; 'human' (the default) always tracks 2s and point cards (5, 10, K),
// remembers aces, queens and jacks only some of the time, forgets other played cards once their trick is cleared,
// and only knows an opponent's card count once it is down to 5 or fewer (the house rule).
const recall=(p,c)=>{if(c.r===12||ptsR(c.r))return true;if(c.r===11||c.r===9||c.r===8)return ((c.id*31+p*17)%100)<50;return false;};
function remembers(G,p,c){return G.memory==='perfect'||recall(p,c)||(G.trick.cards||[]).some(x=>x.id===c.id);}
function unseenFor(G,p){const mine=new Set(G.hands[p].map(c=>c.id));return G.deck.filter(c=>!mine.has(c.id)&&!(G.playedIds[c.id]&&remembers(G,p,c)));}
function visCount(G,p,q){const n=G.hands[q].length;if(G.memory==='perfect'||n<=5)return n;
  if(TUNE.fuzzy)return n<=10?8:15; // a person can tell roughly: a handful left (6-10) or lots
  return 12;}
function liveFrac(G,p){if(!TUNE.passBomb||!G.trick.top)return 1;let n=0,live=0;
  for(let q=0;q<G.n;q++){if(q===p||G.out[q])continue;n++;const a=G.trick.acts[q];live+=(a&&a.pass)?TUNE.passBomb:1;}return n?live/n:1;}
function threat(G,p,combo){ // estimate how likely combo holds, from the cards p can't see
  const opp=[];for(let q=0;q<G.n;q++)if(q!==p&&!G.out[q])opp.push(visCount(G,p,q));
  if(!opp.length)return {k:0,bomb:false,wp:1};
  const maxOpp=Math.max(...opp);
  const U=unseenFor(G,p),u=countsOf(U);let k=0;
  // chance that one particular opponent holds at least n of the u unseen copies of a rank
  const sizes=opp,UN=Math.max(1,U.length),oppIds=[];for(let q=0;q<G.n;q++)if(q!==p&&!G.out[q])oppIds.push(q);
  // lowest play of this exact kind each opponent has passed on this hand: they probably can't beat anything above it
  const floor=q=>{let f=99;if(TUNE.infer)for(const x of G.passLog||[])if(x.p===q&&x.type===combo.type&&x.size===combo.size)f=Math.min(f,x.top);return f;};
  const holdP=(u,n,r)=>{let all=1;oppIds.forEach((qq,j)=>{const sz=sizes[j],q=Math.min(1,sz/UN);let pr=0;for(let k=n;k<=u;k++){let c=1;for(let i=0;i<k;i++)c=c*(u-i)/(i+1);pr+=c*Math.pow(q,k)*Math.pow(1-q,u-k);}
    if(r!==undefined&&r>floor(qq))pr*=TUNE.infer;all*=1-pr;});return 1-all;};
  if(TUNE.hyper&&!combo.bomb&&combo.size<=maxOpp&&['single','pair','triple','fullhouse'].includes(combo.type)){
    const U2=unseenFor(G,p),u=countsOf(U2),n=combo.type==='fullhouse'?3:combo.size;let hold=1;
    for(let r=combo.top+1;r<13;r++)if(u[r]>=n)hold*=1-0.85*holdP(u[r],n,r)*(combo.type==='fullhouse'?0.9:1);
    let bomb=false;if(maxOpp>=4){for(let r=0;r<13;r++)if(u[r]>=4&&holdP(u[r],4)>0.15){bomb=true;break;}}
    return {k:0,bomb,wp:hold*(1-(bomb?0.1:0)*liveFrac(G,p))};}
  if(!combo.bomb&&combo.size<=maxOpp){
    const t=combo.type,n=combo.size;
    if(t==='single'||t==='pair'||t==='triple'){for(let r=combo.top+1;r<13;r++)if(u[r]>=n)k+= u[r]>=n+1?1:0.7;}
    else if(t==='pairs'||t==='triples'||t==='straight'){const m=t==='pairs'?2:t==='triples'?3:1,L=n/m;
      for(let hi=combo.top+1;hi<=11;hi++){const s=hi-L+1;if(s<0)continue;let ok=true,ph=1;for(let r=s;r<=hi;r++){if(u[r]<m){ok=false;break;}if(TUNE.chainHold&&m>1)ph*=holdP(u[r],m);}if(ok)k+=TUNE.chainHold&&m>1?Math.min(0.6,ph):0.6;}}
    else if(t==='fullhouse'){for(let tr=combo.top+1;tr<13;tr++)if(u[tr]>=3)k+=0.6;}
    else if(t==='fullhouses'){for(let hi=combo.top+1;hi<=11;hi++){const s=hi-combo.k+1;if(s<0)continue;let ok=true,ph=1;for(let r=s;r<=hi;r++){if(u[r]<3)ok=false;else if(TUNE.chainHold)ph*=holdP(u[r],3);}if(ok)k+=TUNE.chainHold?Math.min(0.5,ph):0.5;}}} // one opponent must hold every rank of the chain
  if(TUNE.infer&&k>0&&oppIds.every(q=>floor(q)<=combo.top))k*=0.4;
  let bomb=false;
  if(maxOpp>=4){for(let r=0;r<13;r++)if(u[r]>=4&&beats({type:'bomb',top:r,size:u[r],bomb:true},combo)){bomb=true;break;}
    if(!bomb)for(const run of sfRuns(U))if(beats({type:'sflush',top:run.hi,size:run.hi-run.lo+1,bomb:true},combo)){bomb=true;break;}}
  const m0=bomb?(combo.bomb?0.75:0.88):1;const wp=Math.pow(W.thr,k)*(1-(1-m0)*liveFrac(G,p));
  return {k,bomb,wp};}

// ---- hand evaluation (same as the practice panel): controls vs low plays, calibrated against the bots ----
const HE={"R":{"fullhouse 3-7":[0.202,0.162],"6-card straight low":[0.475,0.568],"7+-card straight high":[0.728,0.701],"single 8-J":[0.149,0.067],"5-card straight low":[0.404,0.432],"single Q-A":[0.446,0.23],"2 consec pairs low (to 7)":[0.296,0.28],"fullhouse Q-A":[0.599,0.413],"fullhouse 2":[0.858,0.789],"bomb":[0.964,0.842],"7+-card straight low":[0.573,0.5],"5-card straight high":[0.678,0.658],"triple Q-A":[0.748,0.615],"2 consec triples":[0.745,0.747],"single 3-7":[0.031,0.018],"fullhouse 8-J":[0.356,0.262],"triple 3-7":[0.323,0.203],"3 consec pairs low (to 7)":[0.482,0.475],"2 consec pairs mid":[0.589,0.395],"2 consec pairs high (Q+)":[0.757,0.717],"6-card straight high":[0.719,0.678],"pair 2":[0.932,0.88],"consec full houses":[0.743,0.476],"pair Q-A":[0.614,0.387],"pair 8-J":[0.36,0.209],"single 2":[0.949,0.895],"pair 3-7":[0.127,0.055],"4 consec pairs low (to 7)":[0.715,0.5],"8 consec pairs high (Q+)":[0.5,0.5],"3 consec pairs mid":[0.683,0.534],"4 consec triples":[0.5,0.5],"3 consec pairs high (Q+)":[0.765,0.682],"triple 8-J":[0.632,0.397],"triple 2":[0.807,0.934],"4 consec pairs mid":[0.775,0.5],"3 consec triples":[0.815,0.5],"5 consec pairs low (to 7)":[0.762,0.5],"6 consec pairs mid":[0.5,0.5],"5 consec pairs high (Q+)":[0.5,0.5],"7 consec pairs mid":[0.5,0.5],"5 consec pairs mid":[0.5,0.5],"7 consec pairs high (Q+)":[0.5,0.5],"11 consec pairs high (Q+)":[0.5,0.5],"4 consec pairs high (Q+)":[0.72,0.644],"5 consec triples":[0.5,0.5],"6 consec pairs high (Q+)":[0.5,0.5],"8 consec pairs mid":[0.5,0.5],"7 consec triples":[0.5,0.5]},"Q":[-4.75,-2.83,-2.58,-2.42,-2.12,-1.82,-1.75,-1.68,-1.62,-1.58,-1.53,-1.46,-1.42,-1.32,-1.22,-1,-0.93,-0.87,-0.82,-0.79,-0.76,-0.74,-0.71,-0.68,-0.65,-0.62,-0.6,-0.58,-0.56,-0.53,-0.48,-0.44,-0.42,-0.36,-0.28,-0.16,-0.08,0,0.04,0.06,0.1,0.11,0.14,0.18,0.2,0.22,0.24,0.25,0.27,0.29,0.31,0.34,0.36,0.38,0.4,0.42,0.45,0.49,0.54,0.58,0.65,0.76,0.86,0.92,0.96,1,1.04,1.06,1.09,1.11,1.14,1.16,1.19,1.21,1.24,1.25,1.28,1.3,1.34,1.38,1.42,1.45,1.54,1.67,1.8,1.88,1.93,1.99,2.04,2.07,2.11,2.14,2.2,2.26,2.34,2.57,2.82,2.94,3.07,3.36,4.92],"fit":[-1.0,0.468]};
function heKind(x){const t=x.type,L=x.top-(x.lo??x.top)+1,band=r=>r<=4?'3-7':r<=8?'8-J':r<=11?'Q-A':'2';
  if(t==='bomb'||t==='sflush')return 'bomb';
  if(t==='single'||t==='pair'||t==='triple'||t==='fullhouse')return t+' '+band(x.top);
  if(t==='pairs')return L+' consec pairs '+(x.top<=4?'low (to 7)':x.top<=8?'mid':'high (Q+)');
  if(t==='triples')return L+' consec triples';if(t==='fullhouses')return 'consec full houses';
  return (L>=7?'7+':L)+'-card straight '+(x.top<=7?'low':'high');}
function heScore(pl,leading){let ctl=0,low=0;for(const x of pl){const rt=HE.R[heKind(x)]||[.5,.5];if(rt[1]>=0.6)ctl+=rt[1];if(rt[0]<0.4)low++;}return {ctl,low,sc:ctl-low+(leading?0.8:0)};}
// Point cards add value beyond the hand's structure (fitted on 1,900 hands replayed 30-60 times each):
// about 0.11 points of expected score per point held loose, and 0.24 per point inside a bomb of 5s, 10s or Ks
// (a point bomb usually wins its own trick). Returned in heScore units (7.45 points of score per unit).
// Points-outlook correction by number of 2s held (points, from 36,000 Sharp-vs-Sharp seat-hands; the plan undervalues many 2s)
const TW2=[-4.3,-3.3,3.1,-3.6,8.2,19.0,37.6];
const PT0=6.302,PTQ=[-3.429, -2.839, -2.603, -2.334, -2.122, -2.001, -1.91, -1.832, -1.756, -1.677, -1.604, -1.516, -1.42, -1.319, -1.222, -1.15, -1.086, -1.037, -0.992, -0.946, -0.906, -0.859, -0.829, -0.785, -0.75, -0.71, -0.671, -0.623, -0.57, -0.522, -0.473, -0.417, -0.358, -0.302, -0.247, -0.2, -0.157, -0.119, -0.083, -0.05, -0.019, 0.009, 0.036, 0.061, 0.094, 0.125, 0.152, 0.18, 0.214, 0.242, 0.274, 0.31, 0.345, 0.384, 0.431, 0.477, 0.529, 0.58, 0.632, 0.684, 0.733, 0.782, 0.82, 0.858, 0.894, 0.93, 0.958, 0.988, 1.017, 1.046, 1.08, 1.111, 1.145, 1.179, 1.218, 1.255, 1.302, 1.35, 1.405, 1.467, 1.529, 1.598, 1.668, 1.735, 1.801, 1.854, 1.903, 1.954, 2.004, 2.063, 2.122, 2.194, 2.279, 2.383, 2.515, 2.655, 2.792, 2.932, 3.11, 3.429, 4.041];
function ptAdj(hand,pl){const pv=r=>r===2?5:(r===7||r===10)?10:0;let all=0,bp=0;for(const c of hand)all+=pv(c.r);for(const x of pl)if(x.type==='bomb')bp+=pv(x.top)*x.m;
  return {all,bp,adj:(0.107*(all-bp)+0.241*bp-PT0)/7.45};}
const heCallP=sc=>1/(1+Math.exp(-(HE.fit[0]+HE.fit[1]*sc))); // chance of going out first if you call (fitted on hands that called)


// Richer calling model (fitted on ~9,000 called hands): controls, low plays, leading, bombs, 2s, aces, loose low cards, plays
const CALLW=[-0.0523,0.3286,-0.1838,0.5894,-0.0936,0.0634,0.0539,-0.1731,0.043,-0.0816,-0.1589];
function callFeatures(hand,leading){const pl=makePlan(hand),sc=heScore(pl,leading),c=countsOf(hand);
  const bombs=pl.filter(x=>x.type==='bomb'||x.type==='sflush').length,nonbomb=pl.length-bombs;
  return [1,sc.ctl,sc.low,leading?1:0,bombs,c[12],c[11],pl.filter(x=>x.type==='single'&&x.top<=7).length,pl.filter(x=>x.type==='pair'&&x.top<=7).length,nonbomb,Math.max(0,nonbomb-bombs-1)];}
function callChance(hand,leading){const x=callFeatures(hand,leading);return 1/(1+Math.exp(-x.reduce((a,v,i)=>a+v*CALLW[i],0)));}
// Playout estimate for one specific hand: call it, play the hand out k times against random opponents (Sharp bots everywhere).
// The calling estimates play the hand out against Sharp opponents. Expert (and a strong human) stops a caller more often:
// in bot games vs two Experts the true chance ran ~0.6 logits below the estimate. Shift per strong opponent.
function oppShift(G,p){let s=0;for(let q=0;q<G.n;q++)if(q!==p&&(G.levels[q]==='expert'||G.levels[q]==='human'))s+=TUNE.xCallShift;return s;}
function adjCallP(G,p,x,k){const sh=oppShift(G,p)*(k??1);if(!sh)return x;x=Math.min(0.999,Math.max(0.001,x));return 1/(1+Math.exp(-(Math.log(x/(1-x))+sh)));}
function callSim(G,p){const base=cloneG(G),mine=new Set(G.hands[p].map(c=>c.id)),unseen=G.deck.filter(c=>!mine.has(c.id)&&!G.playedIds[c.id]);
  const S={n:0,first:0,wc:0,wn:0,ga:false,wcF:0,wnF:0,wcN:0,wnN:0};S.step=k=>{for(let it=0;it<k;it++){const u=unseen.slice();for(let i=u.length-1;i>0;i--){const j=Math.floor(RNG()*(i+1));[u[i],u[j]]=[u[j],u[i]];}
    let o=0;const H=cloneG(base);H.hands=base.hands.map((h,q)=>{if(q===p)return h.slice();const g=u.slice(o,o+h.length);o+=h.length;return g;});
    // an opponent who called holds a strong hand: re-deal until their starting hand is one worth calling
    for(let q=0;q<G.n;q++)if(q!==p&&G.called[q]){const played=G.log.filter(e=>e.t==='play'&&e.p===q).flatMap(e=>e.cards),led=G.log.find(e=>e.t==='play');
      for(let tries=0;tries<60&&callChance(H.hands[q].concat(played),led?led.p===q:false)<0.52;tries++){
        const pool=H.hands.filter((h,r)=>r!==p).flat();for(let i=pool.length-1;i>0;i--){const j=Math.floor(RNG()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
        let k=0;H.hands=H.hands.map((h,r)=>{if(r===p)return h;const g=pool.slice(k,k+h.length);k+=h.length;return g;});}}
    if(!H.called[p])doCall(H,p);let guard=0;while(H.phase==='play'&&guard++<400){const q=H.turn,a=botAct(H,q);if(a.call&&q!==p)doCall(H,q);if(a.cards)doPlay(H,q,a.cards);else doPass(H,q);}
    S.n++;if(H.result&&H.result.first===p)S.first++;
    // chance to win the game after this hand, with the call and without it (same playout, the call's ±stake taken out)
    if(H.result&&gameOn(G)){const fin=G.scores.map((x,q)=>x+H.result.rows[q].total);const a=winP(fin,p,G.target);S.wc+=a;
      const nc=fin.slice();nc[p]-=H.result.rows[p].call||0;const b=winP(nc,p,G.target);S.wn+=b;S.ga=true;if(H.result.first===p){S.wcF+=a;S.wnF+=b;}else{S.wcN+=a;S.wnN+=b;}}}};return S;}

// ---- bot decisions ----
function minOppCards(G,p){let m=99;for(let q=0;q<G.n;q++)if(q!==p&&!G.out[q])m=Math.min(m,visCount(G,p,q));return m;}
function botLead(G,p,level){
  const hand=G.hands[p];const force=G.firstLead&&G.need3D;
  if(level!=='easy'&&denyWin(G,p)&&hand.length>1){ // lead a lone low card and keep the rest
    const lo=hand.slice().sort((a,b)=>a.r-b.r)[0];return [lo];}
  const whole=classify(hand);if(whole&&!(force&&!hand.some(is3D)))return hand.slice();
  const plan=fixedPlan(G,p)||makePlan(hand);let plays=planToPlays(hand,plan,force);
  if(force){plays=plays.filter(x=>x.cards.some(is3D));if(!plays.length)return [hand.find(is3D)];}
  if(level==='easy'){plays.sort((a,b)=>(a.combo.bomb-b.combo.bomb)||a.combo.top-b.combo.top||b.cards.length-a.cards.length);
    return (RNG()<0.8?plays[0]:plays[Math.floor(RNG()*Math.min(3,plays.length))]).cards;}
  for(const x of plays)x.th=threat(G,p,x.combo);
  const minO=minOppCards(G,p);
  const boss=plays.filter(x=>x.th.wp>0.97),weak=plays.filter(x=>x.th.wp<=0.97&&!x.combo.bomb);
  if(!force&&boss.length&&weak.length<=1&&plays.length>1){
    boss.sort((a,b)=>a.combo.bomb-b.combo.bomb||b.cards.length-a.cards.length);return boss[0].cards;}
  // two plays left besides bombs: the last one goes out whether or not it could be beaten, so lead the safer one first
  const nonB=plays.filter(x=>!x.combo.bomb);
  if(TUNE.last2&&!force&&nonB.length===2&&nonB[0].th.wp!==nonB[1].th.wp)return (nonB[0].th.wp>nonB[1].th.wp?nonB[0]:nonB[1]).cards;
  let best=null,bs=1e9;
  for(const x of plays){const c=x.combo;
    let s=c.top/12-W.lSize*(c.size-1)+ptsOf(x.cards)*W.lPts;
    if(x.th.wp>0.97)s+=W.lBoss;if(c.bomb)s+=3;
    if(c.size===minO)s+=W.lEq*(1-x.th.wp); // someone could go out over it
    if(TUNE.leadExit&&!c.bomb&&c.size>=TUNE.leadExitMin&&plays.length>1&&x.th.wp<=0.97)for(let q=0;q<G.n;q++)if(q!==p&&!G.out[q]&&visCount(G,p,q)===c.size)s+=TUNE.leadExit; // last cards are usually one play: don't lead their exact size
    if(minO<=2&&c.type==='single'&&x.th.wp<0.9)s+=W.lSingle*(1-c.top/12);
    // shape: an opponent with k cards can't answer a lead bigger than k (except with a bomb, which needs 4+ cards)
    for(let q=0;q<G.n;q++){if(q===p||G.out[q])continue;const k=visCount(G,p,q);if(k>5)continue;
      if(c.size>k&&(k<4||c.bomb))s-=W.lOver;else if(c.size<k)s+=W.lUnder*(1-x.th.wp);
      if(TUNE.seat&&c.size===k)s+=(q===nextActive(G,p)?1:-0.4)*TUNE.seat*W.lEq*(1-x.th.wp);}
    if(TUNE.lowStr&&c.type==='straight'&&c.top<=6&&hand.length>=TUNE.lowStrMin)s+=TUNE.lowStr*W.lEq; // hold a low straight back early: others' higher straights go first, then it can't be beaten
    if(TUNE.lDup&&!x.combo.bomb){ // several plays of one kind compete for the same chances to be dumped on others' leads: lead one
      const mid=c=>!TUNE.lDupMid||(c.top>=3&&c.top<=9);    // only middle plays (6..Q) compete: low ones rarely follow, high ones are controls
      if(mid(x.combo)){const k=plays.filter(y=>y.combo.type===x.combo.type&&!y.combo.bomb&&mid(y.combo)).length;if(k>1)s-=TUNE.lDup*W.lEq*(k-1);}} // several plays of one kind compete for the same chances to follow: lead one
    {const left=hand.length-x.cards.length;if(TUNE.keep4&&hand.length>=4&&left>=1&&left<=3&&k4ok(G,p,left))s+=TUNE.keep4*W.lEq;}
    s+=jit();if(s<bs){bs=s;best=x;}}
  return best.cards;}
// game-level context: how much racing to go out matters vs. trick points, and who to watch on the scoreboard
const TUNE={goDeny:true,hintWin:0.03,hintPts:6,leadExit:0,leadExitMin:2,stopCaller:0,stopN:6,waitCaller:1,waitPts:0,xCaller:false,xCallerMin:0.52,xCallerMiss:0.08,xBomb:false,xBombW:[1.57,3.58,3.5],xBombP:0.64,xBombPts:40,xBombK:16,cpW:0,chainHold:true,last2:true,runSafe:1,runSafeN:2,goOutPts:20,xSpread:true,xMix:0,xMixP:0.35,xCallShift:-0.3,xCallK:0,xCoh:10,goOutN:10,dfsFHs:true,gameAware:true,gaDeny:true,gaCall:true,gaMargin:0.08,gaLate:0.8,gaK:900,gaFirst:100,gaOther:40,runNoPen:true,vsCall:0.17,lowStr:0,lowStrMin:12,lDup:0.5,kick2:2,dfsFH:true,strF:0,keep4:1,keep4NoBomb:true,keep4Min:8,keep4From:7,noise:0.1,xConfirm:true,fhsTop:11,fhBreak:true,passBomb:0.5,xSE:1.5,xTie:1.0,balance:0,deny:true,callModel:2,fuzzy:true,bombRun:1.5,bombUrg:4,xDeals:24,xLead:10,seat:0,infer:0,freeLead:true,duelBomb:0,hyper:true,twoCost:0,medMix:0.2,evalCall:true,callP:0.52,callerBlock:0,waitBomb:false,waitDanger:5,waitMin:10,pairMul:1,split2:false,two1:0.3,looseRule:true,race:1.15,pile:68.181,duelDiv:40,duelPts:2.5,threat:200,block:0.4,callBehind:0.8,callAhead:0.3};
// Holding back from 1-3 cards (no bomb possible, and it signals you're close) only pays while nobody else is near out
function k4ok(G,p,left){let m=99;for(let q=0;q<G.n;q++)if(q!==p&&!G.out[q])m=Math.min(m,visCount(G,p,q));if(m<(TUNE.keep4Min||0))return false;
  if(TUNE.keep4Left&&left>TUNE.keep4Left)return false;
  if(TUNE.keep4From&&G.hands[p].length<TUNE.keep4From)return false;                     // only a big early play that would leave you with 1-3                                   // only when going down to this few cards
  if(TUNE.keep4NoBomb&&G.log.some(e=>e.t==='play'&&e.cards.length>=4&&classify(e.cards).bomb))return false; // only while no bomb has been played this hand
  return true;}
// Decision noise: a little randomness in Sharp's choices, so it isn't perfectly predictable (TUNE.noise = std. dev.)
function jit(){if(!TUNE.noise)return 0;let u=0,v=0;while(!u)u=RNG();v=RNG();return TUNE.noise*Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
function ctx(G,p){
  const outN=G.out.filter(Boolean).length,duel=outN===1&&!G.out[p];
  const stake=G.captured[p]+ptsOf(G.hands[p]); // what I hand over if I finish last
  let RM=TUNE.race+stake/TUNE.pile,PW=1;
  if(duel){RM=1+stake/TUNE.duelDiv;PW=TUNE.duelPts;}
  const tg=G.target||1000;let rival=-1;
  for(let q=0;q<G.n;q++)if(q!==p&&G.scores[q]>=tg-TUNE.threat&&G.scores[q]>G.scores[p]&&(rival<0||G.scores[q]>G.scores[rival]))rival=q;
  return {RM,PW,duel,rival};}
// ---- playing for the game, not just the hand ----
// Chance that player p wins the game from scores s (3 players), from a table simulated with hand results from bot self-play
// (tools/wintable.js). Scores are scaled to a 1000-point game.
const WT_G=[0,50,100,150,200,250,300,350,400,450,500,550,600,650,700,750,800,850,900,950,990];
const WT=(()=>{const b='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';try{const bin=typeof atob==='function'?atob(b):Buffer.from(b,'base64').toString('binary');const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new Uint16Array(u.buffer);}catch(e){return null;}})();
function winP(s,p,tg){const f=1000/(tg||1000);let v=[s[p],s[(p+1)%3],s[(p+2)%3]].map(x=>x*f);
  {const m=Math.min(...v);if(m<0)v=v.map(x=>x-m);} // below zero: keep the gaps (shift everyone up) instead of flooring at 0
  if(v.some(x=>x>=1000)){const mx=Math.max(...v);return v[0]===mx?1/v.filter(x=>x===mx).length:0;}
  if(!WT)return 1/3;const K=WT_G.length,ax=x=>{let i=0;while(i<K-2&&WT_G[i+1]<=x)i++;const t=Math.min(1,Math.max(0,(x-WT_G[i])/(WT_G[i+1]-WT_G[i])));return [i,t];};
  const [i,ti]=ax(v[0]),[j,tj]=ax(v[1]),[k,tk]=ax(v[2]);let r=0;
  for(const [di,wi] of [[0,1-ti],[1,ti]])for(const [dj,wj] of [[0,1-tj],[1,tj]])for(const [dk,wk] of [[0,1-tk],[1,tk]])r+=wi*wj*wk*WT[((i+di)*K+(j+dj))*K+(k+dk)];
  return r/65535;}
const gameOn=G=>TUNE.gameAware&&G.n===3&&(G.target||1000)<1e6;
// End of a game: in the two-player finish, if my going out second hands the game to the player who went out first
// (their haul = the last player's pile), but finishing last myself would not, stay back so the game goes on.
function denyWin(G,p){if(!TUNE.deny||G.out[p]||G.outOrder.length!==1)return false;
  const L=G.outOrder[0],q=[0,1,2].find(x=>x!==p&&x!==L&&!G.out[x]);if(q===undefined)return false;
  const tg=G.target||1000,cw=G.callWin??50,cl=G.callLose??50;
  const callAdj=x=>G.called[x]?(x===L?cw:-cl):0;
  const pile=x=>G.captured[x]+ptsOf(G.hands[x]);
  const final=(lastP)=>{const s=G.scores.slice();for(let x=0;x<3;x++)s[x]+=callAdj(x);
    s[L]+=G.captured[L]+pile(lastP);const sec=lastP===p?q:p;s[sec]+=G.captured[sec];return s;};
  const wins=(s,x)=>s[x]>=tg&&s[x]===Math.max(...s);
  const ifMe2nd=final(q),ifMeLast=final(p);
  if(wins(ifMe2nd,p))return false;              // going out second wins it for me: go
  if(wins(ifMe2nd,L)&&!wins(ifMeLast,L)&&!(ifMeLast.some(x=>x>=tg)))return true;
  if(gameOn(G)&&TUNE.gaDeny&&Math.max(...ifMe2nd)>=tg*TUNE.gaLate)return winP(ifMeLast,p,tg)>winP(ifMe2nd,p,tg)+TUNE.gaMargin; // finishing last can be better for my chance of winning the game
  if(!TUNE.balance)return false;
  // otherwise compare my chance of winning the game after each outcome (scores relative to how much they can still swing)
  const eq=s=>{if(s.some(x=>x>=tg)){const m=Math.max(...s);return s[p]===m&&s[p]>=tg?1:0;}
    const left=Math.max(1,(tg-Math.max(...s))/50),T=45*Math.sqrt(left);const ex=s.map(x=>Math.exp(x/T));return ex[p]/ex.reduce((a,b)=>a+b,0);};
  return eq(ifMeLast)>eq(ifMe2nd)+TUNE.balance;}
function botFollow(G,p,level){
  if(level!=='easy'&&denyWin(G,p))return null; // let the other player go out second
  const hand=G.hands[p],top=G.trick.top;
  const avoid=(makePlan(hand).sf)||new Set();
  let cands=genBeats(hand,top,avoid);
  const fp=fixedPlan(G,p);if(fp){const ok=new Set(planToPlays(hand,fp,false).map(x=>playSig(x.cards)));cands=cands.filter(x=>ok.has(playSig(x.cards)));}
  if(!cands.length)return null;
  const go=cands.find(x=>x.cards.length===hand.length);
  if(go&&TUNE.waitBomb&&go.combo.bomb&&level!=='easy'){
    // Only a bomb left: we can go out whenever we like, so wait for points unless someone could go out first.
    let danger=false;for(let q=0;q<G.n;q++)if(q!==p&&!G.out[q]&&visCount(G,p,q)<=TUNE.waitDanger)danger=true;
    const t=G.trick,active=G.out.filter(x=>!x).length,need=G.out[t.last]?active:active-1;
    const lastChance=t.passes>=need-1; // if we pass now, the trick ends
    if(danger)return go.cards;
    if(lastChance&&t.points>=TUNE.waitMin)return go.cards;
    return null;}
  if(go)return go.cards;
  const table=G.trick.points;
  if(level==='easy'){const nb=cands.filter(x=>!x.combo.bomb).sort((a,b)=>a.combo.top-b.combo.top);
    if(nb.length&&RNG()<0.75)return nb[0].cards;
    if(!nb.length&&table>=30)return cands[0].cards;return null;}
  const base=planCost(hand),minO=minOppCards(G,p),C=ctx(G,p);
  // if whoever played last has gone out and we lead next once everyone passes, winning the trick buys no tempo
  const freeLead=G.out[G.trick.last]&&nextActive(G,G.trick.last)===p;
  const lastCards=G.out[G.trick.last]?0:visCount(G,p,G.trick.last);
  let best=null,bv=W.playMin+jit();
  const seen=new Set();
  for(const x of cands){
    const key=x.cards.map(c=>c.id).sort().join(',');if(seen.has(key))continue;seen.add(key);
    const rest=hand.filter(c=>!x.cards.includes(c));
    const rp=makePlan(rest);const progress=base-rp.cost;
    const th=threat(G,p,x.combo),wp=th.wp,cp=ptsOf(x.cards);
    let v=progress*C.RM+wp*((table+TUNE.cpW*cp)*W.ptw*C.PW+W.tempo*C.RM)-(1-wp)*TUNE.cpW*cp*W.ptw*C.PW; // cpW: how much banking our own point cards counts
    if(x.combo.top>=11&&!x.combo.bomb&&hand.length>8&&table<10)v-=W.spend2;
    if(TUNE.kick2&&!x.combo.bomb&&x.combo.top<12&&hand.length>8&&table<15)v-=TUNE.kick2*W.spend2*x.cards.filter(c=>c.r===12).length; // 2s used as filler (e.g. the pair in a full house)
    if(TUNE.twoCost&&!x.combo.bomb&&hand.length>8&&table<15)v-=TUNE.twoCost*x.cards.filter(c=>c.r===12).length; // 2s are future controls
    if(minO<=3)v+=wp*(4-minO)*W.urg*C.RM;
    if(TUNE.seat){const nx=nextActive(G,p);if(nx!==G.trick.last){const k=visCount(G,p,nx);if(k<=3)v+=TUNE.seat*wp*(4-k)*W.urg*C.RM;}}
    if(lastCards&&lastCards<=3)v+=W.urgLast*(4-lastCards)*wp*C.RM;
    const runOut=x.combo.bomb&&(()=>{const nb=rp.filter(u=>u.type==='bomb'||u.type==='sflush').length;
      // plays that rarely lose the lead when led (e.g. a long chain of full houses) don't need a bomb to win it back
      const other=rp.filter(u=>u.type!=='bomb'&&u.type!=='sflush'&&!(TUNE.runSafe&&u.type==='fullhouses'&&u.m>=TUNE.runSafeN)).length;return other<=nb+1;})();
    if(x.combo.bomb&&rest.length>6&&!C.duel&&!(TUNE.bombUrg&&minO<=TUNE.bombUrg)&&!(TUNE.runNoPen&&runOut))v-=W.bombPen+W.bombPenS*x.combo.size;
    if(TUNE.bombRun&&x.combo.bomb){ // run-out: enough bombs left to retake control before each remaining play
      const nb=rp.filter(u=>u.type==='bomb'||u.type==='sflush').length,other=rp.filter(u=>u.type!=='bomb'&&u.type!=='sflush'&&!(TUNE.runSafe&&u.type==='fullhouses'&&u.m>=TUNE.runSafeN)).length;if(other<=nb+1&&rp.length>nb)v+=TUNE.bombRun*wp;}
    if(TUNE.duelBomb&&x.combo.bomb&&C.duel&&rest.length>3)v-=TUNE.duelBomb*(W.bombPen+W.bombPenS*x.combo.size); // still a lost control in the finish
    if(TUNE.freeLead&&freeLead)v-=W.tempo*C.RM*wp; // passing already hands us the lead
    if(C.rival>=0&&G.trick.last===C.rival)v+=TUNE.block*wp;
    if(rp.length===1&&wp>0.9)v+=W.endB;
    if(G.called.some((c,q)=>c&&q!==p&&!G.out[q]))v+=0.15*wp;
    if(TUNE.waitCaller&&x.combo.bomb&&rest.length&&table>=TUNE.waitPts){const nx=nextActive(G,p);if(nx!==G.trick.last&&nx!==p&&G.called[nx])v-=TUNE.waitCaller;} // a caller acts next: let them spend a bomb first
    if(TUNE.stopCaller&&x.combo.bomb&&G.called[G.trick.last]&&!G.out[G.trick.last]&&visCount(G,p,G.trick.last)<=TUNE.stopN)v+=TUNE.stopCaller*wp; // a caller about to go out: spend a bomb to stop them
    if(TUNE.callerBlock&&G.called[G.trick.last]&&G.trick.last!==p&&!G.out[G.trick.last])v+=TUNE.callerBlock*wp; // stop a caller winning the lead
    if(TUNE.debug)console.log('   cand',x.cards.map(c=>RN[c.r]).join(''),'v',v.toFixed(3),'progress',progress.toFixed(3),'wp',wp.toFixed(2),'restCost',rp.cost.toFixed(2),'base',base.toFixed(2));
    if(TUNE.keep4&&hand.length>=4&&rest.length>=1&&rest.length<=3&&k4ok(G,p,rest.length))v-=TUNE.keep4*W.tempo*C.RM;
    if(TUNE.strF&&x.combo.type==='straight')v-=TUNE.strF*W.tempo*C.RM; // reluctance to follow a straight with a straight
    v+=jit();if(v>bv){bv=v;best=x;}}
  return best?best.cards:null;}
function botCall(G,p,level){
  if(level==='easy')return false;
  const pl=makePlan(G.hands[p]);
  // loose low cards: singles/pairs of 10 or lower that don't fit a run or full house. The best single predictor.
  const loose=pl.filter(x=>(x.type==='single'||x.type==='pair')&&x.top<=7).length;
  const leading=G.turn===p&&G.firstLead;
  // leading first (holding the 3♦ before any play) is worth about a third of a play
  const lead=G.turn===p&&G.firstLead?0.3:0;
  let thr=G.callThreshold;const tg=G.target||1000,others=G.scores.filter((s,q)=>q!==p),top=Math.max(...others);
  if(top>=tg-250&&G.scores[p]<top-150)thr+=TUNE.callBehind;   // far behind late: gamble
  if(G.scores[p]>=tg-250&&G.scores[p]>top)thr-=TUNE.callAhead; // ahead late: protect the lead
  if(TUNE.evalCall){
    const p0=adjCallP(G,p,TUNE.callModel===2?callChance(G.hands[p],leading):heCallP(heScore(pl,leading).sc),TUNE.xCallK); /* the quick model is already flatter at the top, so a smaller shift */const cw=G.callWin??50,cl=G.callLose??50;let need=cl/(cw+cl)+(TUNE.callP-0.5)+(level==='medium'?0.05:0); // break-even follows the stakes
    if(top>=tg-250&&G.scores[p]<top-150)need-=0.08;   // far behind late: gamble
    if(G.scores[p]>=tg-250&&G.scores[p]>top)need+=0.05; // ahead late: protect the lead
    const callers=G.called.filter((c,q)=>c&&q!==p).length; // someone already called: they hold a strong hand
    if(gameOn(G)&&TUNE.gaCall&&(level==='sharp'||level==='expert')){ // weigh the call by what it does to my chance of winning the game
      const q=p0-TUNE.vsCall*callers,S=G.scores,at=d=>winP(S.map((x,k)=>k===p?x+d:x),p,tg);
      const gain=at(TUNE.gaFirst+cw)-at(TUNE.gaFirst),loss=at(TUNE.gaOther)-at(TUNE.gaOther-cl);
      return q*gain>(1-q)*loss*(need/(1-need))*((cw/(cw+cl))/(cl/(cw+cl)))&&q>=0.4;}
    return p0-TUNE.vsCall*callers>=need;}
  if(TUNE.looseRule){const ok=pl.cost<thr+1+(thr-G.callThreshold)&&(loose===0||(leading&&loose<=1));return ok;}
  return pl.cost-lead<thr;}
function goOutNow(G,p){if(!TUNE.goOutN||(TUNE.goDeny&&denyWin(G,p)))return null;const h=G.hands[p],minO=Math.min(...[0,1,2].filter(q=>q!==p&&!G.out[q]).map(q=>G.hands[q].length));
  if(minO>TUNE.goOutN&&!(G.trick.top&&G.trick.points>=TUNE.goOutPts))return null;const k=classify(h);return k&&(!G.trick.top||beats(k,G.trick.top))&&!(G.need3D&&!h.some(c=>c.r===0&&c.s===3))?h.slice():null;}
function botAct(G,p){const lv=G.levels[p];
  const call=!G.hasPlayed[p]&&!(G.hasPassed&&G.hasPassed[p])&&!G.called[p]&&botCall(G,p,lv);
  // go out now when it's possible and an opponent is getting close (10 cards or fewer): waiting for more points risks the finish
  if(lv==='sharp'||lv==='expert'){const go=goOutNow(G,p);if(go)return {call,cards:go};}
  // Medium: thinks like Sharp most of the time, but sometimes just makes the simple, obvious play
  if(lv==='expert'){const S=expertSearch(G,p);S.step(TUNE.xDeals);const b=S.best(true);
    // the best of many noisy options looks better than it is: re-check it against Sharp's choice on fresh deals
    if(b===S.sharp||!TUNE.xConfirm)return {call,cards:b};
    const C=expertSearch(G,p,{cands:[S.sharp,b],sharp:S.sharp});C.step(TUNE.xDeals);return {call,cards:C.best(true)};}
  const how=lv==='medium'?(RNG()<TUNE.medMix?'easy':'sharp'):lv;
  const cards=G.trick.top?botFollow(G,p,how):botLead(G,p,how);
  return {call,cards};}
// ---- Expert: Monte Carlo search over guessed deals, Sharp bots play every seat in the playouts ----
function cloneG(G){const t=G.trick;
  return Object.assign({},G,{hands:G.hands.map(h=>h.slice()),playedIds:Object.assign({},G.playedIds),captured:G.captured.slice(),
    capCards:G.capCards.map(x=>x.slice()),out:G.out.slice(),outOrder:G.outOrder.slice(),called:G.called.slice(),hasPlayed:G.hasPlayed.slice(),
    hasPassed:(G.hasPassed||[]).slice(),scores:G.scores.slice(),log:[],passLog:(G.passLog||[]).slice(),bigPass:null,pl:null,history:[],memory:'perfect',
    levels:G.levels.map(()=>'sharp'),trick:Object.assign({},t,{acts:t.acts.slice(),cards:t.cards.slice(),plays:(t.plays||[]).slice()})});}
function expertCands(G,p){
  const hand=G.hands[p],out=[],seen=new Set();
  const add=cs=>{if(!cs)return;const k=cs.map(c=>c.r+'.'+(c.s)).sort().join(',');const k2=classify(cs);const sig=k2?k2.type+':'+cs.map(c=>c.r).sort((a,b)=>a-b).join(',')+(k2.type==='sflush'?':'+k2.suit:''):k;if(seen.has(sig))return;seen.add(sig);out.push(cs);};
  const sharp=G.trick.top?botFollow(G,p,'sharp'):botLead(G,p,'sharp');
  if(G.trick.top){add(sharp);const c=genBeats(hand,G.trick.top,makePlan(hand).sf||new Set());
    const nb=c.filter(x=>!x.combo.bomb).sort((a,b)=>a.combo.top-b.combo.top),bb=c.filter(x=>x.combo.bomb).sort((a,b)=>a.combo.size-b.combo.size||a.combo.top-b.combo.top);
    if(!TUNE.xSpread){for(const x of nb.slice(0,10))add(x.cards);}else{
    // non-bombs: a spread across ranks (up to 3 kicker choices per rank, best leftover hand first), plus every variant of Sharp's own rank
    const st=sharp?classify(sharp):null,by=new Map();for(const x of nb){const k=x.combo.top;if(!by.has(k))by.set(k,[]);by.get(k).push(x);}
    const rc=x=>makePlan(hand.filter(c=>!x.cards.includes(c))).cost+0.01*ptsOf(x.cards);
    for(const [k,g] of by){g.sort((a,b)=>rc(a)-rc(b));if(st&&!st.bomb&&k===st.top)g.slice(0,3).forEach(x=>add(x.cards));}
    let left=10;for(let round=0;round<2&&left>0;round++)for(const [k,g] of by){if(left<=0)break;if(g[round]){const n0=out.length;add(g[round].cards);if(out.length>n0)left--;}}}
    for(const x of bb.slice(0,4))add(x.cards);out.push(null);} // null = pass
  else{add(sharp);const force=G.firstLead&&G.need3D;for(const x of planToPlays(hand,makePlan(hand),force))if(!force||x.cards.some(is3D))add(x.cards);
    if(!force){const b=byRank(hand),sf=makePlan(hand).sf||new Set(),loose=c=>!(sf.has(c.id)||sf.has(c));for(const r of [0,1,2,10,11,12])if(b[r].length)add([b[r].find(loose)||b[r][0]]);}}
  return {cands:out,sharp};}
function expertSearch(G,p,only){const S0=expertSearch0(G,p,only),st=S0.step;
  // playouts may model opponents as a little noisy (TUNE.xNoise), separately from how the bots really play
  S0.step=k=>{const n=TUNE.noise;if(TUNE.xNoise!=null)TUNE.noise=TUNE.xNoise;try{st(k);}finally{TUNE.noise=n;}};return S0;}
// ---- guessing opponents' hands late in a hand ----
// Real holdings late in a hand are far more coherent than random cards: with 5 cards left about half can go out in one play
// (random: 1%). COH[n] = share of real n-card holdings that need 1, 2, 3... plays (your logged games and the bots').
const COH={2:[0.609,0.391],3:[0.188,0.647,0.165],4:[0.777,0.126,0.085,0.012],5:[0.52,0.351,0.095,0.03,0.003],6:[0.168,0.608,0.148,0.06,0.016],
  7:[0.09,0.463,0.367,0.032,0.048],8:[0.1,0.355,0.379,0.152,0.005,0.009],9:[0.009,0.444,0.303,0.171,0.06,0.013],10:[0.02,0.258,0.464,0.183,0.044,0.032]};
// a random play of exactly s cards that the counts c allow, as [[rank,copies],...]
function randPlayOfSize(c,s){const opts=[];
  const kind=m=>{for(let r=0;r<13;r++)if(c[r]>=m)opts.push([[r,m]]);};
  const run=(m,L)=>{for(let r=0;r+L-1<=11;r++){let ok=true;for(let x=r;x<r+L;x++)if(c[x]<m){ok=false;break;}if(ok){const a=[];for(let x=r;x<r+L;x++)a.push([x,m]);opts.push(a);}}};
  const fh=L=>{for(let r=0;r+L-1<=11;r++){let ok=true;for(let x=r;x<r+L;x++)if(c[x]<3)ok=false;if(!ok)continue;
    const Q=[];for(let q=0;q<13;q++)if((q<r||q>=r+L)&&c[q]>=2)Q.push(q);if(Q.length<L)continue;
    for(let i=Q.length-1;i>0;i--){const j=Math.floor(RNG()*(i+1));[Q[i],Q[j]]=[Q[j],Q[i]];}
    const a=[];for(let x=r;x<r+L;x++)a.push([x,3]);for(const q of Q.slice(0,L))a.push([q,2]);opts.push(a);}};
  switch(s){case 1:kind(1);break;case 2:kind(2);break;case 3:kind(3);break;case 4:kind(4);run(2,2);break;
    case 5:run(1,5);fh(1);kind(5);break;case 6:run(1,6);run(2,3);run(3,2);kind(6);break;case 7:run(1,7);break;
    case 8:run(1,8);run(2,4);break;case 9:run(1,9);run(3,3);break;case 10:run(1,10);run(2,5);fh(2);break;}
  return opts.length?opts[Math.floor(RNG()*opts.length)]:null;}
// n cards from pool built out of plays, with the number of plays drawn from COH; null if it can't be done
function coherentHand(pool,n){const T=COH[n];if(!T)return null;let r=RNG(),k=1;for(;k<T.length;k++){r-=T[k-1];if(r<0)break;}
  for(let tries=0;tries<12;tries++){const c=countsOf(pool),parts=[];let m=n,j=k,ok=true;
    while(m>0){const s=j<=1?m:1+Math.floor(RNG()*Math.min(m-(j-1),10));const pl=randPlayOfSize(c,s);if(!pl){ok=false;break;}
      for(const [rk,cnt] of pl)c[rk]-=cnt;parts.push(pl);m-=s;j--;}
    if(!ok)continue;const byR={};for(const x of pool)(byR[x.r]=byR[x.r]||[]).push(x);
    for(const rk in byR){const a=byR[rk];for(let i=a.length-1;i>0;i--){const j2=Math.floor(RNG()*(i+1));[a[i],a[j2]]=[a[j2],a[i]];}}
    const hand=[];for(const pl of parts)for(const [rk,cnt] of pl)for(let i=0;i<cnt;i++)hand.push(byR[rk].pop());return hand;}
  return null;}
// Bomb reading: players keep their bombs while they shed loose cards, and rarely pass a big trick they could bomb.
// Draw several guesses and pick one in proportion to how well it fits both habits (weights fitted on Jonathan's games vs Expert).
const bombKey=k=>k.bomb?k.size*100+(k.type==='bomb'?50:0)+k.top:-1;
function bombStats(h){const c=new Array(13).fill(0),su=[0,0,0,0];let n=0,b=-1;for(const x of h){c[x.r]++;su[x.s]|=1<<x.r;}
  for(let r=0;r<13;r++)if(c[r]>=4){n++;b=Math.max(b,c[r]*100+50+r);}
  for(let q=0;q<4;q++){let run=0;for(let r=0;r<12;r++){run=su[q]>>r&1?run+1:0;if(run===5)n++;if(run>=5)b=Math.max(b,run*100+r);}}
  return {n,best:b};}
function guessW(G,p,g){let w=1;const led=TUNE.xCaller&&G.log.find(e=>e.t==='play');for(let q=0;q<G.n;q++){if(q===p||G.out[q])continue;const m=g[q].length;
    if(TUNE.xCaller&&G.called[q]&&callChance(g[q].concat(G.pl[q]),led?led.p===q:G.turn===q)<TUNE.xCallerMin)w*=TUNE.xCallerMiss;
    if(!TUNE.xBomb)continue;
    const f=TUNE.xBombW[m>=18?0:m>=11?1:2];w*=Math.pow(f,bombStats(g[q]).n);
    for(const e of G.bigPass||[])if(e.p===q&&bombStats(g[q].concat(G.pl[q].slice(e.k))).best>e.top)w*=TUNE.xBombP;}
  return w;}
function readGuess(G,p,u){const anyC=TUNE.xCaller&&G.called.some((c,q)=>c&&q!==p&&!G.out[q]);if(!TUNE.xBomb&&!anyC)return guessHands(G,p,u);const gs=[],ws=[];let t=0;
  for(let k=0;k<TUNE.xBombK;k++){const v=u.slice();for(let i=v.length-1;i>0;i--){const j=Math.floor(RNG()*(i+1));[v[i],v[j]]=[v[j],v[i]];}
    const g=guessHands(G,p,v),w=guessW(G,p,g);gs.push(g);ws.push(w);t+=w;}
  let r=RNG()*t;for(let k=0;k<gs.length;k++){r-=ws[k];if(r<0)return gs[k];}return gs[gs.length-1];}
// Expert's guess at everyone's hands from the shuffled unseen cards u: an opponent with TUNE.xCoh or fewer cards gets a coherent hand
function guessHands(G,p,u){
  if(TUNE.xCoh){const small=[0,1,2].filter(q=>q!==p&&!G.out[q]&&G.hands[q].length>1&&G.hands[q].length<=TUNE.xCoh);
    if(small.length){if(small.length===2&&RNG()<0.5)small.reverse();const q0=small[0],h=coherentHand(u,G.hands[q0].length);
      if(h){const ids=new Set(h.map(c=>c.id)),rest=u.filter(c=>!ids.has(c.id));let o=0;
        return G.hands.map((hh,q)=>{if(q===p)return hh.slice();if(q===q0)return h;const g=rest.slice(o,o+hh.length);o+=hh.length;return g;});}}}
  let o=0;return G.hands.map((h,q)=>{if(q===p)return h.slice();const g=u.slice(o,o+h.length);o+=h.length;return g;});}
function expertSearch0(G,p,only){const G0=G;
  const {cands,sharp}=only||expertCands(G,p);G=cloneG(G);const GA=gameOn(G);const S={cands,sharp,GA,pts:cands.map(()=>0),wp:cands.map(()=>0),tot:cands.map(()=>0),n:cands.map(()=>0),done:0,last:cands.map(()=>0),dsum:cands.map(()=>0),dsq:cands.map(()=>0)};
  const si0=cands.findIndex(c=>c===sharp||(c===null&&sharp===null));
  const mine=new Set(G.hands[p].map(c=>c.id));const human=!!(only&&only.human);const unseen=human?unseenFor(G0,p):G.deck.filter(c=>!mine.has(c.id)&&!G.playedIds[c.id]); // hints: only what a person would remember
  S.step=k=>{if(cands.length<2)return;
    for(let it=0;it<k;it++){ // one guessed deal, every candidate played out on it (same deal for all = fairer comparison)
      const u=unseen.slice();for(let i=u.length-1;i>0;i--){const j=Math.floor(RNG()*(i+1));[u[i],u[j]]=[u[j],u[i]];}
      const guess=readGuess(G0,p,u);
      cands.forEach((cs,ci)=>{const H=cloneG(G);H.hands=guess.map(h=>h.slice());
        if(human){H.memory='human';for(const h of H.hands)for(const c of h)delete H.playedIds[c.id];}
        if(cs)doPlay(H,p,cs);else doPass(H,p);let guard=0;
        while(H.phase==='play'&&guard++<400){const q=H.turn,a=botAct(H,q);if(a.call)doCall(H,q);if(a.cards)doPlay(H,q,a.cards);else doPass(H,q);}
        const r=H.result?H.result.rows[p]:null;let v=(r?r.total:0)+(H.result&&H.result.first===p?TUNE.xLead:0);
        S.pts[ci]+=r?r.total:0;if(GA&&H.result){const w=winP(G.scores.map((x,q)=>x+H.result.rows[q].total),p,G.target);S.wp[ci]+=w;v=TUNE.gaK*w+(H.result.first===p?TUNE.xLead:0);}S.tot[ci]+=v;S.n[ci]++;S.last[ci]=v;});
      if(si0>=0)cands.forEach((c,ci)=>{const d=S.last[ci]-S.last[si0];S.dsum[ci]+=d;S.dsq[ci]+=d*d;});
      S.done++;}};
  // uncertainty of (option minus Sharp's choice), from the paired results
  S.se=i=>{const n=S.done;if(n<2||si0<0)return 99;const m=S.dsum[i]/n;return Math.sqrt(Math.max(0,S.dsq[i]/n-m*m)/n);};
  S.sharpIdx=si0;
  S.best=mix=>{if(cands.length<2)return cands.length?cands[0]:null;let bi=0,bv=-1e9;const val=i=>S.tot[i]/Math.max(1,S.n[i]);cands.forEach((c,i)=>{const v=val(i);if(v>bv){bv=v;bi=i;}});
    // near-ties go to Sharp's choice: playouts can't tell them apart, and Sharp's habits break ties sensibly
    const si=si0,tie=si>=0&&bv-val(si)<Math.max(TUNE.xTie,TUNE.xSE*S.se(bi)),pick=tie?si:bi;
    // close-call mixing (bots only): when another option is within a few points, sometimes play it, so the bot is harder to read
    if(mix&&cands[pick]&&cands[pick].length===G.hands[p].length)mix=false; // never mix away from going out
    if(mix&&TUNE.xMixP&&Math.random()<TUNE.xMixP){const alt=cands.map((c,i)=>i).filter(i=>i!==pick&&((TUNE.xMix>0&&bv-val(i)<=TUNE.xMix)||(tie&&i===bi)));
      if(alt.length)return cands[alt[Math.floor(Math.random()*alt.length)]];} /* own random stream, so paired tests stay paired */
    return cands[pick];};
  return S;}
// Does playing cs tear up something the hand is built around (a bomb, a straight, a chain)? Splitting 2s or swapping a full house's cards is normal.
function breaksUp(hand,cs,strict){if(!cs||cs.length===hand.length)return false;const ids=new Set(cs.map(c=>c.id)),pool=hand.filter(c=>!ids.has(c.id));
  // the groups not fully played must all still fit in what's left (straight flushes claim their cards first)
  const plays=planToPlays(hand,makePlan(hand),false).filter(x=>x.cards.some(c=>!ids.has(c.id))).sort((a,b)=>(b.combo.type==='sflush')-(a.combo.type==='sflush'));
  const same=x=>cs.length===x.cards.length&&classify(cs)?.type===x.combo.type&&classify(cs).top===x.combo.top; // an equal group played with other suits
  const done=plays.findIndex(same);if(done>=0)plays.splice(done,1);
  for(const x of plays){const t=x.combo.type;if(x.cards.length<4||(t==='fullhouse'&&!strict)||(t==='bomb'&&x.combo.top===12))continue;
    for(const c of x.cards){const k=pool.findIndex(d=>d.r===c.r&&(t!=='sflush'||d.s===c.s));if(k<0)return true;pool.splice(k,1);}}
  return false;}
// Hints favour the play a person would make: one that tears up the hand must clearly beat the best play that doesn't,
// and one that splits any planned group must clearly beat Sharp's natural choice.
function hintPick(G,p,S){let b=S.best();if(!S.cands.length)return b;const v=i=>S.tot[i]/Math.max(1,S.n[i]),m=S.GA?TUNE.hintWin*TUNE.gaK:TUNE.hintPts,hand=G.hands[p];
  if(b&&breaksUp(hand,b)){let k=-1;S.cands.forEach((c,i)=>{if(!breaksUp(hand,c)&&(k<0||v(i)>v(k)))k=i;});if(k>=0&&v(S.cands.indexOf(b))-v(k)<m)b=S.cands[k];}
  const si=S.sharpIdx;if(si>=0&&b!==S.cands[si]&&breaksUp(hand,b,true)&&v(S.cands.indexOf(b))-v(si)<m)return S.cands[si];return b;}
// Expert arrangement: several different groupings, each played out (sticking to it) over guessed deals.
const ARR_VARIANTS=[['standard grouping',{},{}],['2s kept as singles',{split2:true,two1:0.02},{}],['pairs favoured',{pairMul:0.5},{}],
  ['straights favoured',{},{seqB:0.35}],['bombs broken into runs',{},{bomb:0.6}],['no full houses',{noFH:true},{}],['bigger bombs kept',{bombBig:0.6},{}],['bombs kept whole',{},{bomb:-1.6}],['bombs kept whole, 2s as singles',{split2:true,two1:0.02},{bomb:-1.6}],['full houses formed last',{dfsFH:false},{}]];
function planVariants(hand){const out=[],seen=new Set();
  for(const [name,t,w] of ARR_VARIANTS){const ot={},ow={};for(const k in t){ot[k]=TUNE[k];TUNE[k]=t[k];}for(const k in w){ow[k]=W[k];W[k]=w[k];}MEMO=new Map();
    let pl;try{pl=makePlan(hand);}finally{Object.assign(TUNE,ot);Object.assign(W,ow);MEMO=new Map();}
    const plays=planToPlays(hand,pl,false);if(plays.reduce((a,x)=>a+x.cards.length,0)!==hand.length)continue;
    const sig=plays.map(x=>playSig(x.cards)).sort().join('|');if(seen.has(sig))continue;seen.add(sig);
    out.push({name,plan:pl,plays});}
  // every way to keep a straight flush (shorter runs and different windows too), with the rest planned around it: the 3 cheapest
  const sfv=[];for(const run of sfRuns(hand))for(let lo=run.lo;lo<=run.hi-4;lo++)for(let hi=lo+4;hi<=run.hi;hi++){
    const cards=sfCards(hand,run.s,lo,hi);if(!cards)continue;const ids=new Set(cards.map(c=>c.id));MEMO=new Map();
    const pl=finalize(dfs(countsOf(hand.filter(c=>!ids.has(c.id)))).list);pl.push({type:'sflush',top:hi,lo,s:run.s,cards});pl.sf=ids;pl.cost+=unitCost('sflush');
    const plays=planToPlays(hand,pl,false);if(plays.reduce((a,x)=>a+x.cards.length,0)!==hand.length)continue;
    const sig=plays.map(x=>playSig(x.cards)).sort().join('|')+'#sf';if(seen.has(sig))continue;seen.add(sig); // ranks alone can't tell a straight flush from a plain straight
    sfv.push({name:RN[lo]+'\u2013'+RN[hi]+' '+SUIT[run.s]+' straight flush kept',plan:pl,plays});}
  MEMO=new Map();sfv.sort((a,b)=>a.plan.cost-b.plan.cost);return out.concat(sfv.slice(0,3));}
function arrangeSearch(G,p){const V=planVariants(G.hands[p]);G=cloneG(G);const S={V,tot:V.map(()=>0),n:V.map(()=>0),done:0};
  const mine=new Set(G.hands[p].map(c=>c.id)),unseen=G.deck.filter(c=>!mine.has(c.id)&&!G.playedIds[c.id]);
  S.step=k=>{if(V.length<2)return;for(let it=0;it<k;it++){const u=unseen.slice();for(let i=u.length-1;i>0;i--){const j=Math.floor(RNG()*(i+1));[u[i],u[j]]=[u[j],u[i]];}
    let o=0;const guess=G.hands.map((h,q)=>{if(q===p)return h.slice();const g=u.slice(o,o+h.length);o+=h.length;return g;});
    V.forEach((v,vi)=>{const H=cloneG(G);H.hands=guess.map(h=>h.slice());H.fix={[p]:v.plan.slice()};let guard=0;
      while(H.phase==='play'&&guard++<400){const q=H.turn,a=botAct(H,q);if(a.call)doCall(H,q);if(a.cards)doPlay(H,q,a.cards);else doPass(H,q);}
      const r=H.result?H.result.rows[p]:null;S.tot[vi]+=(r?r.total:0)+(H.result&&H.result.first===p?TUNE.xLead:0);S.n[vi]++;});S.done++;}};
  S.ranked=()=>V.map((v,i)=>({name:v.name,plays:v.plays,avg:S.tot[i]/Math.max(1,S.n[i])})).sort((a,b)=>b.avg-a.avg);
  return S;}
function hintFor(G,p){return G.trick.top?botFollow(G,p,'sharp'):botLead(G,p,'sharp');}

// ---- game state (plain JSON) ----
function newGame(opts){
  const G={n:3,names:opts.names||['You','Ruby','Jasper'],levels:opts.levels||['human','sharp','sharp'],
    target:opts.target||1000,memory:opts.memory||'human',rule3D:opts.rule3D===true,callThreshold:opts.callThreshold??0.5,
    scores:[0,0,0],handNo:0,history:[],phase:'idle'};
  return G;}
function dealHand(G){
  MEMO=new Map();
  G.deck=shuffle(makeDeck());G.hands=[];for(let i=0;i<G.n;i++)G.hands.push(sortCards(G.deck.slice(i*26,i*26+26)));
  G.deck=sortCards(G.deck.slice());
  G.playedIds={};G.captured=Array(G.n).fill(0);G.capCards=Array.from({length:G.n},()=>[]);G.out=Array(G.n).fill(false);G.outOrder=[];
  G.bigPass=[];G.pl=Array.from({length:G.n},()=>[]);G.passLog=[];G.called=Array(G.n).fill(false);G.hasPlayed=Array(G.n).fill(false);G.hasPassed=Array(G.n).fill(false);
  G.handNo++;const d3=G.hands.findIndex(h=>h.some(is3D));
  G.turn=(G.handNo>1&&G.nextLead!=null)?G.nextLead:d3;G.need3D=G.rule3D&&G.turn===d3&&!(G.handNo>1&&G.nextLead!=null);G.firstLead=true;
  G.trick={top:null,last:-1,passes:0,points:0,acts:Array(G.n).fill(null),cards:[]};
  G.log=[];G.phase='play';G.result=null;return G;}
function nextActive(G,p){for(let i=1;i<=G.n;i++){const q=(p+i)%G.n;if(!G.out[q])return q;}return -1;}
function legal(G,p,cards){
  if(G.phase!=='play'||G.turn!==p)return {ok:false,why:'Not your turn'};
  const cb=classify(cards);if(!cb)return {ok:false,why:'Not a valid hand'};
  if(G.firstLead&&G.need3D&&!cards.some(is3D))return {ok:false,why:'First play must include the 3♦',combo:cb};
  if(G.trick.top&&!beats(cb,G.trick.top))return {ok:false,why:'Needs '+typeReq(G.trick.top),combo:cb};
  return {ok:true,combo:cb};}
function doCall(G,p){if(G.hasPlayed[p]||(G.hasPassed&&G.hasPassed[p])||G.called[p]||G.phase!=='play')return false;G.called[p]=true;G.log.push({p,t:'call'});return true;}
function doPlay(G,p,cards){
  const L=legal(G,p,cards);if(!L.ok)throw new Error(L.why);
  const ids=new Set(cards.map(c=>c.id));
  G.hands[p]=G.hands[p].filter(c=>!ids.has(c.id));for(const c of cards)G.playedIds[c.id]=1;
  if(G.pl)G.pl[p].push(...cards);
  G.firstLead=false;G.hasPlayed[p]=true;
  const t=G.trick;t.top=L.combo;t.last=p;t.passes=0;t.points+=ptsOf(cards);t.acts[p]={cards:sortCards(cards.slice()),combo:L.combo};t.cards.push(...cards);t.plays=(t.plays||[]).concat([{p,cards:sortCards(cards.slice()),d:describe(L.combo)}]);
  G.log.push({p,t:'play',cards:sortCards(cards.slice()),d:describe(L.combo)});
  if(!G.hands[p].length){G.out[p]=true;G.outOrder.push(p);G.log.push({p,t:'out',place:G.outOrder.length});
    if(G.out.filter(x=>!x).length<=1)return endHand(G);}
  G.turn=nextActive(G,p);return {ev:'play'};}
function doPass(G,p){
  if(G.phase!=='play'||G.turn!==p||!G.trick.top)throw new Error('Cannot pass');
  const t=G.trick;t.passes++;if(G.hasPassed)G.hasPassed[p]=true;
  if(G.bigPass&&t.points>=TUNE.xBombPts)G.bigPass.push({p,top:bombKey(t.top),k:G.pl[p].length});
  if(t.top&&!t.top.bomb)(G.passLog=G.passLog||[]).push({p,type:t.top.type,size:t.top.size,top:t.top.top});t.acts[p]={pass:true};G.log.push({p,t:'pass'});
  const active=G.out.filter(x=>!x).length,need=G.out[t.last]?active:active-1;
  if(t.passes>=need){const w=t.last;G.captured[w]+=t.points;G.capCards[w].push(...t.cards.filter(c=>ptsR(c.r)));
    G.log.push({p:w,t:'win',pts:t.points});
    const lead=G.out[w]?nextActive(G,w):w;
    const done={ev:'trick',winner:w,pts:t.points};
    G.trick={top:null,last:-1,passes:0,points:0,acts:Array(G.n).fill(null),cards:[]};G.turn=lead;return done;}
  G.turn=nextActive(G,p);return {ev:'pass'};}
function endHand(G){
  const t=G.trick;G.captured[t.last]+=t.points;G.capCards[t.last].push(...t.cards.filter(c=>ptsR(c.r))); // the unfinished trick goes to whoever played last
  const first=G.outOrder[0],last=G.out.findIndex(x=>!x);
  const left=ptsOf(G.hands[last]);
  const rows=[];for(let p=0;p<G.n;p++){
    const r={p,captured:G.captured[p],place:G.outOrder.indexOf(p)+1||G.n,transfer:0,call:0};
    if(p===first)r.transfer=G.captured[last]+left;if(p===last){r.transfer=-G.captured[last];r.left=left;}
    if(G.called[p])r.call=p===first?(G.callWin??50):-(G.callLose??50);
    r.total=r.captured+r.transfer+r.call;rows.push(r);}
  for(const r of rows)G.scores[r.p]+=r.total;
  G.result={rows,first,last};G.nextLead=first;G.history.push(rows.map(r=>r.total));
  G.phase=G.scores.some(s=>s>=G.target)?'over':'handover';
  G.log.push({t:'end'});return {ev:'end'};}

if(typeof module!=='undefined')module.exports={hintPick,breaksUp,unseenFor,bombStats,readGuess,TW2,HE,heKind,botCall,oppShift,adjCallP,coherentHand,guessHands,winP,cloneG,expertCands,ptAdj,PTQ,denyWin,callSim,callChance,arrangeSearch,planVariants,expertSearch,planToPlays,heScore,heCallP,W,TUNE,unseenFor,countsOf,RN,SUIT,RED,ptsR,ptsOf,makeDeck,classify,beats,describe,genBeats,makePlan,planCost,
  newGame,dealHand,legal,doCall,doPlay,doPass,botAct,hintFor,is3D,setRNG:f=>{RNG=f;},
  get MEMO(){return MEMO;}};
