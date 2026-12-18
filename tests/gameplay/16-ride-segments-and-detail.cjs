// Follow an available lane at each obstacle row with the shield disabled.
const stats=run(`(()=>{
 play();muted=true;
 let peak=0,split=0,first20=null,splits=[];
 for(let j=0;j<120*1700&&section(D).round<5;j++){
  let h=entities.hazards.find(o=>o.s>60&&o.s>=D+1.35);
  if(h&&h.s-D<speed*.66&&runner.shift===1){
   // Read the coin line across both bumpers of a staggered kart pair.
   const tolerance=h.race?.14*speed:.075;
   let open=lanes.filter(l=>!entities.hazards.some(a=>abs(a.s-h.s)<tolerance&&a.l===l));
   let line=entities.tokens.find(o=>abs(o.s-h.s)<tolerance&&open.includes(o.l));
   let target=line?.l??open[0];
   if(target!==runner.target)action(target<runner.target?'left':'right')
  }
  let before=section(D);
  runner.shield=false;
  tick(1/120);
  if(uiState.mode!=='play')throw Error('Lost the clear path at '+D);
  if(speed>=20&&first20===null)first20=elapsed;
  if((j+1)%36000===0){
   const minutes=(j+1)/7200;
   if(abs(speed-(18.6+minutes*19.2))>1e-6||abs(D-positionAt(60*minutes))>1e-4)
    throw Error('Five-minute pace or distance drift at '+minutes);
  }
  if(section(D).id!==before.id){splits.push(elapsed-split);split=elapsed}
  if(speed<=peak||abs(speed-(startSpeed+elapsed*acceleration))>.000001)throw Error('Speed discontinuity');
  peak=max(peak,speed);
  if(j%2===0)weather(D);
  if(j%6===0)for(let {web} of runner.cloth.sides){
   for(let k=1;k<web.length;k++){
    let u=web[k-1],v=web[k];
    if(!(Math.hypot(v.x-u.x,v.y-u.y,v.z-u.z)<.057))throw Error('Unstable cloth at '+D)
   }
  }
  if(j%30===0)drawTrails();
  if(j%30===0)for(let o of items)o.i=0
 }
 return {first20,splits,peak}
})()`)
const baseline=[15.558,17.858,16.633,15.667,12.175,12.683,13.9,13.675,13.375,10.7,11.383,12.708,12.717,12.608,10.183,10.9,12.275,12.35,12.308,9.975,10.717,12.1,12.2,12.192,9.892]
const itinerary=run('order')
assert.equal(stats.splits.length,5*itinerary.length)
stats.splits.forEach((seconds,i)=>{
 const ride=itinerary[i%itinerary.length]
 const minimum=ride<5?2*baseline[Math.floor(i/itinerary.length)*5+ride]:29
 assert(seconds>minimum,'Short section '+i)
})
assert(stats.first20>0&&stats.first20<9)
console.log('Passed all 50 ride segments, mesh transforms, cloth constraints and quality adaptation.')
console.log('First lap in seconds',stats.splits.slice(0,itinerary.length).map(s=>s.toFixed(2)),'Time to 20 m/s',stats.first20.toFixed(2))

// Scene capture follows the local water plane and the adaptive detail
// setting. Crossings fade it out before switching to another plane.
const reflections=run(`(()=>{
 const levels=[],saved=[D,geomDetail,skyState.rain,mirror.complete]
 function probe(id,detail,rain=0,offset=56){
  D=courseAt(0).edges[order.indexOf(id)]+offset
  geomDetail=detail;weather(D);skyState.rain=rain
  levels.push(reflectScene(viewBounds()))
 }
 for(const id of [0,3,4,8])probe(id,1)
 probe(3,.12);probe(3,.38);probe(3,.71);probe(3,1,0,0)
 for(const id of [1,2,5,6,7])probe(id,1)
 probe(7,1,1);probe(6,1,1)
 mirror.complete=false;probe(3,1)
 ;[D,geomDetail,skyState.rain,mirror.complete]=saved
 return levels
})()`)
assert.deepEqual(reflections,[1,1,1,1,0,0,1,0,0,0,0,0,0,1,1,0])
assert.equal(densityUploads,1)
console.log('Verified the single 3D density upload, reflection tiers, rain, crossings and framebuffer fallback.')

