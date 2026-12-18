// Observe the real obstacle submission pass. A late double should be
// fully visible at least 0.57 s before contact even at boost speed.
run(`{
 const old=hazard;
 try{
  runState.expedition=true;ready();play();
  const lap=courseAt(courseAt(0).finish+1);
  const start=lap.edges[frontierOrder.indexOf(11)];
  D=start+613;elapsed=time=timeAt(D);speed=speedAt(D);extend();
  const seen=[],range=sightRange();
  if(range<speed*(1+boostGain)*.57)throw Error('Short view of the longboard descent');
  const pair=[0,1].map(l=>({s:D+range-1,l,type:l,chapter:11,id:7,variant:l}));
  entities.hazards=[...pair,{...pair[0],s:D+range+20.5},{...pair[0],s:D+range+44}];
  hazard=(h,s)=>seen.push([h,occlusion,laneSubject]);
  line.charge=boostCost;fireBoost();line.thrust=1;frame(0);
  if(sightRange()!==range||seen.length!==3||seen[0][1]||seen[1][1]||
     abs(seen[2][1]-.5)>.001||!seen[1][2]||laneSubject||occlusion)throw Error('Unstable hazard range or fade');
  // The gate and its first safe coin should be visible along with
  // the pair of obstacles. Test the marker itself, not just the HUD.
  const mint=coin,bar=girder,guide=D+range-1;
  let minted=0,directions=0;
  try{
   coin=(x,y,z)=>{if(abs(M[11]+z+range-1)<.01&&!occlusion&&laneSubject===2)minted++};
   entities.tokens=[];spawnCoin(guide,0);entities.tokens[0].guide=1;
   frame(0);
   girder=()=>{if(!occlusion&&laneSubject===2)directions++};
   checkpoint(guide,0,1,0);
   if(!minted||!directions||laneSubject||occlusion)throw Error('Late gate or pickup lost its sightline')
  }finally{coin=mint;girder=bar}
  const third=courseAt(lap.finish+1),i=frontierOrder.indexOf(9);
  speed=speedAt(mix(third.edges[i],third.edges[i+1],.5));
  if(sightRange()<speed*(1+boostGain)*.57)throw Error('Short view of the third North Pass');
 }finally{
  hazard=old;runState.expedition=false;ready();play()
 }
 if(sightRange()!==96||laneSubject)throw Error('Changed opening visibility')
}`)
console.log('Checked boosted late-tour doubles, far fade and opening visibility.')

// Follow the actual road submissions through the end of the actor fade.
// Neither the rail terminus nor the launch shelf may span the flight.
run(`{
 const submit=draw,bays=[];
 const inspect=d=>{
  D=d;time=elapsed=timeAt(D);speed=speedAt(D);
  runState.through=section(D).start;extend();bays.length=0;frame(0);
  if(laneSubject||occlusion)throw Error('Leaked surface mask')
 };
 try{
  draw=(...args)=>{if(laneSubject===-2&&occlusion<1)bays.push(D-M[11]);submit(...args)};
  for(runState.expedition of [false,true]){
   ready();play();
   for(let i=0,c=courseAt(courseAt(0).finish);i<2;i++,c=courseAt(c.finish)){
    inspect(c.cliff-81);
    if(bays.some(s=>s>c.cliff+(runState.expedition?110:0)))throw Error('Road across flight');
    inspect((c.city+c.finish)*.5);
    const last=D+sightRange()+40+(runState.expedition?0:streetLength.tram);
    if(!bays.some(s=>abs(s-last)<=5))throw Error('Unsupported traffic at '+last)
   }
  }
 }finally{draw=submit;runState.expedition=false;ready();play()}
}`)

// The runner can clear a whole train in the time it takes the chase
// camera to leave the centre lane. Check the opaque and faded passes.
run(`{
 const saved=hazard;
 try{
  runState.expedition=false;ready();play();D=246;time=elapsed=timeAt(D);speed=speedAt(D);
  runner.x=LANE;runner.target=1;cam.x=.56;
  const seen=[];
  hazard=(h,s)=>seen.push([h.l,occlusion]);
  const look=(v,at)=>{
   entities.hazards=[0,-1].map(l=>({...v,l,type:0,s:D-at}));
   seen.length=0;frame(0);
   if(!seen.some(([lane,fade])=>lane===-1&&fade===0))throw Error('Adjacent vehicle faded');
   return seen.find(([lane])=>lane===0)?.[1]??1
  };
  for(const h of [{id:0,coach:true},{id:7,bus:true,street:'bus'},{id:7,street:'tram'},{id:8,chapter:9}]){
   if(look(h,-.4)||look(h,0)||look(h,4.72)!==1)throw Error('Camera passed into an obstacle');
   const mid=look(h,1.73);
   if(mid<=0||mid>=1)throw Error('Camera cut instead of fading');
   cam.x=LANE*.763;
   if(look(h,4.72))throw Error('Faded a clear sightline');
   cam.x=.56
  }
  // A portrait camera can cross out through the side of the coach.
  // Keep the same object until the tail clears, like the actual run.
  look({id:0,coach:true},4.72);
  D+=4;cam.x=2.17;seen.length=0;frame(0);
  if(seen.some(([lane])=>lane===0))throw Error('Train reappeared through the side window')
 }finally{hazard=saved;ready()}
}`)
console.log('Verified the chase camera at a late train, bus, tram and tree dodge.')

// Check both sides of the old deletion boundary by watching the full cantilever
// in course coordinates, independently of the shadow and colour passes.
run(`{
 play();
 const build=gallery;
 let anchors=[];
 gallery=()=>{anchors.push(D-M[11]);build()};
 // Two alternating 120 m bays now hold a gallery and a survey quay.
 for(let split of [60,300,540]){
  const quay=split+120;D=quay;elapsed=time=timeAt(D);speed=speedAt(D);extend();anchors=[];
  frame(0);
  if(anchors.includes(quay-15))throw Error('Gallery cuts into the quay');
  for(let delta of [-.000025,.000025,8,12]){
   D=split+delta;elapsed=time=timeAt(D);speed=speedAt(D);extend();anchors=[];
   frame(0);
   if(!anchors.includes(split-15))throw Error('Vanishing upper gallery at '+D);
   if(occlusion||translucent.some(group=>group.length))throw Error('Fade state leaked');
  }
 }
 gallery=build;
}`)
console.log('All opening galleries stay loaded while the forward spans are in view.')

