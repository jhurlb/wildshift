// Random layouts put a jump or a duck in the coin lane. No row may ever be solid across all three lanes.
run(`{
 const source=globalThis.crypto,old=[runState.expedition,uiState.mode];
 let seed=0,rows=0,blocked=0,ducks=0,bonus=0;
 try{
  globalThis.crypto={getRandomValues:a=>a.fill(seed)};
  for(let n=0;n<=60;n++)for(const wild of [false,true]){
   seed=Math.imul(n,2654435761)>>>0;runState.expedition=wild;ready();
   for(let d=0;d<positionAt(900);){
    const sec=section(d);clearHazards();clearCoins();generate(sec);d=sec.finish;
    const plan=line.forks.get(sec.start),hazards=hazardList(),trail=hazards.filter(h=>h.trail);
    if((!seed||!wild&&sec.id===6)&&trail.length)throw Error('Blocked the original layout or the kart race');
    if(trail.some(h=>h.type!==1&&h.type!==2||timeAt(h.s)<20))throw Error('Solid or early obstacle in the coin lane');
    if(seed&&(wild||sec.id!==6)){rows+=plan.rows.length;blocked+=trail.length;ducks+=trail.filter(h=>h.type===2).length}
    for(const row of plan.rows){
     const solid=new Set();
     for(const h of hazards){
      if(h.type||h.race)continue;
      const nose=obstacleS(h,row.s);
      if(row.s-nose<=obstacleDepth(h)+2&&nose-row.s<=4)solid.add(h.l)
     }
     if(solid.has(row.l)||solid.size>2)throw Error('No way through at '+row.s+', seed '+seed)
    }
    if(seed&&!sec.start){
     const wide=i=>Math.abs(plan.rows[i].l-(i?plan.rows[i-1].l:0))===2;
     for(let i=1;i<7;i++)if(wide(i)&&wide(i-1))throw Error('Two full-width shifts in a row in the opening, seed '+seed)
    }
    for(const c of coinList()){
     if(!c.bonus)continue;
     bonus++;
     if(!seed||!sec.start&&c.s<plan.rows[2].s)throw Error('Bonus arc in the original layout or the opening')
    }
    for(const h of trail){
     if(h.type!==2)continue;
     const dip=coinList().filter(c=>c.l===h.l&&!c.line&&!c.bonus&&Math.abs(c.s-h.s)<1);
     if(!dip.length||dip.some(c=>c.y>cruisingHeight(sec.id)-.6||c.y<.25))throw Error('Duck coins do not dip')
    }
    let pairs=0;
    for(let i=1;i<plan.rows.length;i++){
     const [a,b,c]=[plan.rows[i-1],plan.rows[i],plan.rows[i+1]];
     if(a.blocked&&b.blocked&&(a.blocked+b.blocked!==4||c?.blocked))throw Error('Jump too close to another blocked row');
     if(a.blocked&&b.blocked&&++pairs>1)throw Error('More than one duck pair in a ride')
    }
   }
  }
  if(blocked/rows<.34||blocked/rows>.44)throw Error('Coin lane share '+blocked/rows);
  if(ducks/blocked<.42||ducks/blocked>.55)throw Error('Duck share '+ducks/blocked);
  if(!bonus)throw Error('No bonus arcs')
 }finally{
  globalThis.crypto=source;[runState.expedition,uiState.mode]=old;ready()
 }
}`)
console.log('Verified an even mix of jumps and ducks in the coin lane, a calm start and an opening through every row of 120 random layouts.')
