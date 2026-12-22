// Random layouts put a jump or a duck in the coin lane. No row may ever be solid across all three lanes.
run(`{
 const source=globalThis.crypto,old=[runState.expedition,uiState.mode];
 let seed=0,rows=0,blocked=0;
 try{
  globalThis.crypto={getRandomValues:a=>a.fill(seed)};
  for(let n=0;n<=60;n++)for(const wild of [false,true]){
   seed=Math.imul(n,2654435761)>>>0;runState.expedition=wild;ready();
   for(let d=0;d<positionAt(900);){
    const sec=section(d);clearHazards();clearCoins();generate(sec);d=sec.finish;
    const plan=line.forks.get(sec.start),hazards=hazardList(),trail=hazards.filter(h=>h.trail);
    if((!seed||!wild&&sec.id===6)&&trail.length)throw Error('Blocked the original layout or the kart race');
    if(trail.some(h=>h.type!==1&&h.type!==2||timeAt(h.s)<20))throw Error('Solid or early obstacle in the coin lane');
    if(seed&&(wild||sec.id!==6)){rows+=plan.rows.length;blocked+=trail.length}
    for(const row of plan.rows){
     const solid=new Set();
     for(const h of hazards){
      if(h.type||h.race)continue;
      const nose=obstacleS(h,row.s);
      if(row.s-nose<=obstacleDepth(h)+2&&nose-row.s<=4)solid.add(h.l)
     }
     if(solid.has(row.l)||solid.size>2)throw Error('No way through at '+row.s+', seed '+seed)
    }
    for(let i=1;i<plan.rows.length;i++){
     const [a,b,c]=[plan.rows[i-1],plan.rows[i],plan.rows[i+1]];
     if(a.blocked&&b.blocked&&(a.blocked+b.blocked!==4||c?.blocked))throw Error('Jump too close to another blocked row')
    }
   }
  }
  if(blocked/rows<.34||blocked/rows>.44)throw Error('Coin lane share '+blocked/rows)
 }finally{
  globalThis.crypto=source;[runState.expedition,uiState.mode]=old;ready()
 }
}`)
console.log('Verified jump and duck obstacles in the coin lane and an opening through every row of 120 random layouts.')
