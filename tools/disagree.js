// Where does the player (seat 0) differ from Expert, and who was right?
// For each of seat 0's plays in a hand history: ask Expert what it would do. Where it differs, replay the rest of the hand
// from that spot R times with each choice, on the real deal (Sharp bots finishing for everyone), and record seat 0's points.
// usage: node disagree.js history.json R out.json
const E=require(process.env.ENGINE||'../src/engine.js');const fs=require('fs');
const H=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).hands,R=+process.argv[3]||40,OUT=process.argv[4];const res=[];
const sig=cs=>cs?cs.map(c=>c.r*4+c.s).sort((a,b)=>a-b).join(','):'pass';
function finish(G,first){const X=E.cloneG(G);X.hands=G.hands.map(h=>h.slice());X.levels=['sharp','sharp','sharp'];
  first(X);let g=0;while(X.phase==='play'&&g++<500){const q=X.turn,a=E.botAct(X,q);if(a.call)E.doCall(X,q);if(a.cards)E.doPlay(X,q,a.cards);else E.doPass(X,q);}
  return {pts:X.result.rows[0].total,first:X.result.first===0,last:X.outOrder.length>=2&&!X.outOrder.includes(0),wp:E.winP(G.scores.map((x,q)=>x+X.result.rows[q].total),0,G.target)};}
for(const h of H){
  const G=E.newGame({levels:['expert','expert','expert'],target:h.target||1000,memory:'human'});E.dealHand(G);G.callWin=G.callLose=h.stake||50;
  const used=new Set(),take=code=>{const c=G.deck.find(c=>c.r*4+c.s===code&&!used.has(c.id));used.add(c.id);return c;};
  G.hands=h.start.hands.map(x=>x.map(take));G.turn=h.start.turn;G.scores=h.start.scores.slice();G.need3D=false;
  for(const [p,w] of h.acts){
    if(w==='call'){E.doCall(G,p);continue;}
    const cards=w==='pass'?null:(()=>{const u=new Set();return w.map(code=>{const c=G.hands[p].find(c=>c.r*4+c.s===code&&!u.has(c.id));u.add(c.id);return c;});})();
    if(p===0&&G.phase==='play'){const n=G.hands[0].length;let mine=cards;
      // Expert's choice here
      const a=E.botAct(G,0);const ex=a.cards?a.cards.map(c=>G.hands[0].find(d=>d.id===c.id)):null;
      if(sig(ex)!==sig(mine)){
        const top=G.trick.top,lead=!top;let sy={pts:0,first:0,last:0,wp:0},sx={pts:0,first:0,last:0,wp:0};
        for(let k=0;k<R;k++){const y=finish(G,Z=>{if(mine)E.doPlay(Z,0,mine);else E.doPass(Z,0);}),x=finish(G,Z=>{if(ex)E.doPlay(Z,0,ex);else E.doPass(Z,0);});
          for(const f of ['pts','first','last','wp']){sy[f]+=y[f]/R;sx[f]+=x[f]/R;}}
        const kind=c=>c?(E.classify(c)||{}).type:'pass';
        res.push({g:h.g,h:h.h,lead,top:top?top.type:null,topBomb:top?!!top.bomb:false,n,out:G.outOrder.length,scores:G.scores,
          you:kind(mine),youBomb:mine?!!(E.classify(mine)||{}).bomb:false,ex:kind(ex),exBomb:ex?!!(E.classify(ex)||{}).bomb:false,
          youCards:mine?mine.map(c=>'3456789TJQKA2'[c.r]).join(''):'pass',exCards:ex?ex.map(c=>'3456789TJQKA2'[c.r]).join(''):'pass',y:sy,x:sx});
        fs.writeFileSync(OUT,JSON.stringify(res));}}
    if(G.phase!=='play')break;if(w==='pass')E.doPass(G,p);else E.doPlay(G,p,cards);}}
fs.writeFileSync(OUT,JSON.stringify(res));
