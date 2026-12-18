// The oncoming line, overhead clearance, work sites and Sky Walk all
// use the final lane schedule, including later, faster laps.
run(`{
 const streets=new Set();
 let d=0;
 for(let i=0;i<5;i++){
  const trip=courseAt(d),sec=section(trip.city);
  d=trip.finish+1;
  ready();entities.hazards=[];entities.tokens=[];generate(sec);
  const plan=line.forks.get(sec.start);
  // The four asphalt corners of the through road must also be the
  // ends of its neighbours on either side of the painted crossing.
  if(!i){
   const old=draw,spans=[];
   draw=(o,x,y,z,w,h,l,c,g)=>{if(g===3.32)spans.push([x,z,w,l])};
   const s=sec.start+265;
   try{portRoad(s,section(s))}finally{draw=old}
   const main=spans.find(([x,z,w,l])=>!x&&!z&&l===10);
   if(!main||main[2]>10||!signs.every(a=>spans.some(([x,z,w])=>
      a*x>0&&abs(a*x-w*.5-main[2]*.5)<.0001)))throw Error('Broken curved crossing seam')
  }
  for(const h of entities.hazards){
   const role=h.street;
   if(!Number.isFinite(streetLength[role])||h.bus!==(role==='bus')||
    h.type!==(role==='work'?1:role==='scaffold'?2:0))throw Error('Wrong road collision class '+role);
   streets.add(role);
   const end=h.s+obstacleDepth(h)+(h.drive?.room||0);
   const next=h.s+mod(25-(h.s-sec.start),60);
   if(end>next-3.99||h.s<next-54.51)throw Error('Obstructed zebra crossing '+role);
   // A cross street must not put a passing bus in front of the
   // next obstacle just as the player has to start the turn.
   const before=D;
   D=positionAt(timeAt(h.s)-.89);
   for(let s=next-60;s+2>D;s-=60){
    const car=crossingVehicle(s,section(s));
    if(car&&car.x*car.a-(car.bus?7.84:4.06)<4.4)throw Error('Blind intersection before '+role)
   }
   D=before;
   if(!plan.rows.some(r=>r.s===h.s&&r.l!==h.l))throw Error('Obstructed city route');
   if(role==='tram'&&(h.l!==0||end>plan.from&&h.s<plan.to))throw Error('Tram off its conductor');
   if(role==='scaffold'&&(!h.l||h.l>0&&portPromenade(section(h.s))))throw Error('No adjacent storefront');
   if(h.type&&h.l&&!reservedCurb(h.s,h.l,sec))throw Error('Open work site');
   const parked=role==='stop'||role==='fire';
   if(parked&&(h.drive||!h.l||!reservedCurb(h.s,h.l,sec)||end>plan.from&&h.s<plan.to))
    throw Error('Parked crew outside its reserved curb');
   if(role==='fire'){
    const bay=section(h.window);
    if(bay.u%60===25||bay.u%300===195||h.l>0&&portPromenade(bay)||abs(h.window-h.s)>5)
     throw Error('Fire without a window');
   }
   if((role==='pursuit'||role==='engine')&&!h.drive)throw Error('Stationary emergency response');
   if(h.drive&&h.type)throw Error('Moving roadworks')
  }
 }
 for(const role of Object.keys(streetLength))
  if(!streets.has(role))throw Error('Missing city encounter '+role);
 ready()
}`)
console.log('Verified five city laps of curb closures, trams, work sites and intersection clearance.')

// The meeting point is fixed, but both drawing and collision use the
// moving nose. The cleared tail must be safe before the old static tail.
run(`{
 play();
 let events=[];
 const report=audio.fx;
 audio.fx=(event,...args)=>{events.push(event);report(event,...args)};
 for(let d of [0,courseAt(0).city]){
  const sec=section(d);entities.hazards=[];entities.tokens=[];generate(sec);
  const fleet=entities.hazards.filter(h=>h.drive);
  if(!fleet.length||sec.id===7&&(!fleet.some(h=>h.bus)||!fleet.some(h=>!h.bus)))throw Error('Missing traffic');
  for(let h of fleet){
   const approach=obstacleS(h,h.s-21),pass=obstacleS(h,h.s+1);
   if(!(approach>h.s&&pass<h.s&&obstacleS(h,h.s)===h.s))throw Error('Incorrect motion');
   if(sec.id===7){
    const next=h.s+mod(25-(h.s-sec.start),60);
    if(h.s+h.drive.room+obstacleDepth(h)>next-3.99)throw Error('Cross traffic conflict');
   }
  }
  for(const h of sec.id===0?[fleet[0]]:[fleet.find(h=>h.bus),fleet.find(h=>!h.bus)]){
   resetTraffic();entities.hazards=[h];events=[];
   const approach=(gap,x)=>{
    D=h.s-gap;elapsed=time=timeAt(D);speed=speedAt(D);
    runner.x=x;trafficTick()
   };
   const lane=h.l*LANE,beside=h.l===0?LANE:0;
   approach(40,lane);
   approach(17,lane);
   if(obstacleS(h)-D<=18)throw Error('Test needs the actual cab beyond the warning range');
   approach(9,beside);
   approach(9,(lane+beside)/2);
   if(events.length||h.beep!==undefined)throw Error('Horn from outside the lane or range');
   approach(9,lane);trafficTick();
   approach(8,beside);approach(7,lane);
   if(events.join()!=='horn')throw Error('Missing or repeated horn');
   const drawModel=h.id===0?train:traffic;
   let z;
   if(h.id===0)train=()=>z=M[11];else traffic=()=>z=M[11];
   hazard(h);
   if(h.id===0)train=drawModel;else traffic=drawModel;
   if(Math.abs(z-(D-obstacleS(h)))>.00001)throw Error('Vehicle hitbox drift');
   D=h.s+obstacleDepth(h)-.21;detect();
   if(uiState.mode!=='play')throw Error('Invisible tail');
   D=h.s;runner.shield=true;runner.inv=0;detect();
   if(runner.shield||!h.hit||runner.inv<=0)throw Error('Vehicle missed meeting point');
  }
 }
 play();events=[];
 // The old automatic crossing call happened here, including from the centre.
 D=courseAt(0).city+13;elapsed=time=timeAt(D);speed=speedAt(D);entities.hazards=[];
 for(let lane of lanes){runner.x=lane*LANE;trafficTick()}
 if(events.length)throw Error('Sidewalk shout');
 D=courseAt(0).beach+122;elapsed=time=timeAt(D);speed=speedAt(D);
 const guest={id:8,l:-1,s:D+13,type:0};
 entities.hazards=[guest];runner.x=-LANE;trafficTick();
 guest.s=D+9;runner.x=0;trafficTick();
 runner.x=-LANE/2;trafficTick();
 if(events.length||guest.call!==undefined)throw Error('Shout from outside the lane or range');
 runner.x=-LANE;trafficTick();trafficTick();
 elapsed+=.2;
 if(events.join()!=='shout'||!crowdReaction(guest))throw Error('Missing or repeated call');
 resetTraffic();events=[];
 entities.hazards=[{...guest,s:D-1,call:undefined},{...guest,hit:true,call:undefined},{...guest,type:1,call:undefined}];
 trafficTick();
 if(events.length)throw Error('Warning from passed or inactive obstacle');
 audio.fx=report
}`)
// Instruments share the warning sample rate. Identify buffers by name.
ambient=run("Object.keys(cueSpecs).filter(k=>cueSpecs[k][0]===32000&&!scoreLengths[k]).map(k=>cueBank.get(k).getChannelData(0))")
assert.equal(ambient.length,17)
for(const a of ambient){
 const peak=a.reduce((s,x)=>Math.max(s,Math.abs(x)),0)
 assert(peak>.15&&peak<.5&&a.every(Number.isFinite))
}
console.log('Verified lane and proximity gates, silent sidewalks, vehicle hitboxes and all seventeen pass buffers.')

// Exercise the actual first express warning, then dodge right and let
// the cab pass. The voice must follow the original train after the dodge.
run(`{
 play();const cab=entities.hazards.find(h=>h.drive);
 D=cab.s-10;elapsed=time=timeAt(D);speed=speedAt(D);
 trafficTick();audio.update()
}`)
const trainSound=streetSources.at(-1)
assert.equal(trainSound.buffer.getChannelData(0),ambient[1])
const trainFilter=trainSound.output,trainGain=trainFilter.output,trainPan=trainGain.output
const approachRate=trainSound.playbackRate.value,approachGain=trainGain.gain.value
assert(approachRate>1&&approachRate<1.2)
assert.equal(trainPan.pan.value,0)
key('ArrowRight');advance(.5);run('audio.update()')
assert(trainPan.pan.value<-.5&&trainGain.gain.value>approachGain)
advance(.34);run('audio.update()')
assert(trainSound.playbackRate.value<1&&trainSound.playbackRate.value>.78)
assert(trainGain.gain.value<approachGain&&trainFilter.frequency.value<3200)
assert.equal(streetSources.at(-1),trainSound)
run('pause()');assert(trainSound.stopped)
run('unpause()')
console.log('Verified approach and retreat pitch, stereo pass, distance attenuation and pause.')

// The physical clock can advance many substeps per rendered frame.
// Listen for two feet per gait and one deck accent per group of joints.
run(`{
 const old=audio.fx;
 try{
  for(const i of [0,4,21]){
   runState.expedition=i===21;ready();play();reel.left=0;
   let c=courseAt(0);
   for(let j=0;j<4;j++)c=courseAt(c.finish+1);
   const slot=runState.expedition?frontierOrder.indexOf(11):order.indexOf(i);
   D=mix(c.edges[slot],c.edges[slot+1],.49);time=elapsed=timeAt(D);speed=speedAt(D);
   runState.through=c.edges[slot];extend();entities.tokens=[];entities.hazards=[];runner.age=1;
   const taps=[];
   audio.fx=(k,n)=>{if(k===(i?'seam':'stride'))taps.push([elapsed,n])};
   if(i){line.charge=boostCost;fireBoost()}
   for(let j=0;j<120;j++){
    const n=Math.ceil(speed/.61/60*(line.surge?1+boostGain:1));
    for(let k=0;k<n;k++)tick(1/60/n)
   }
   if(i){
    if(taps.length<14||taps.length>21||taps.some(([t],k)=>k&&t-taps[k-1][0]<.079))
     throw Error('Unbounded deck accents')
   }else if(abs(taps.length-4*cadence())>1||taps.some(([,leg],k)=>k&&leg===taps[k-1][1]))
    throw Error('Unexpected third footfall')
   if(passDoppler(343,-.99,0,-.7*speed)>=1||passDoppler(343,.99,0,-.7*speed)<=1)
    throw Error('Late race pitch reversed')
  }
 }finally{audio.fx=old;runState.expedition=false;ready()}
}`)
{
 const before=streetSources.length
 run(`{
  play();const train=entities.hazards.find(h=>h.drive);entities.hazards=[train];entities.tokens=[];
  D=train.s-10;time=elapsed=timeAt(D);speed=speedAt(D);
  trafficTick();D+=1.4;time=elapsed=timeAt(D);
  pause();unpause();audio.update();audio.update()
 }`)
 assert.equal(streetSources.length,before+2)
 assert(streetSources.at(-1).offset>0)
 run('pause();runner.x=LANE;unpause();audio.update()')
 assert.equal(streetSources.length,before+2,'A missed-lane horn resumed')
 run('pause();ready()')
}
console.log('Late board and foot cadence, race Doppler, in-lane warning resume and off-lane silence verified.')

// The run turns toward the new lane and settles into a planted step.
run(`{
 for(const a of signs){
  ready();play();
  D=161;elapsed=time=timeAt(D);speed=speedAt(D);extend();entities.hazards=[];entities.tokens=[];
  const p=runner;
  action(a>0?'right':'left');
  let push=0,catchFoot=0;
  for(let j=0;j<96;j++){
   tick(1/120);const m=rigPose(p,posture(D));
   push=max(push,m.push*a);catchFoot=max(catchFoot,m.plant*a);
   if(j===12&&!(a*m.yaw<-.24&&a*m.roll<-.257&&m.effort>.61))throw Error('Runner turned away from the new lane')
  }
  if(push<.55||catchFoot<.51||p.x!==a*LANE||abs(p.ride.transfer)>.005)throw Error('Missing push or planted catch');
 }
 ready()
}
`)
// A turn takes a different amount of time on each ride. Redirecting it
// while loaded preserves momentum and resolves exactly on the new lane.
run(`{
 const p=runner,timings=new Set(),stepMany=n=>{for(let i=0;i<n;i++)tick(1/120)};
 for(const d of courseAt(0).edges.slice(1,-1).filter(s=>section(s).id!==2).map(s=>s+182)){
  play();D=d;elapsed=time=timeAt(D);speed=speedAt(D);extend();entities.hazards=[];entities.tokens=[];
  const id=section(D).id,r=p.ride;
  action('right');timings.add(p.pace);stepMany(13);
  if(!(p.lineV>10&&r.yaw<-.125&&r.bank>.1&&r.steer>0))throw Error('Unloaded turn '+id);
  const prior=p.x;
  action('left');tick(1/120);
  if(p.x<prior||p.x>prior+.16)throw Error('Lost momentum '+id);
  stepMany(46);
  if(p.shift!==1||p.x!==0)throw Error('Missed lane centre '+id);
  if(id===3||id===8||id===6){
   action('left');stepMany(14);
   const last=entities.tracks.at(-1),rear=id===3?.96:id===8?.658:.671;
   if(last.k!==id||abs(last.x-p.x-rear*sin(r.yaw))>.001||
      abs(D-last.s-rear*cos(r.yaw))>.001)throw Error('Trail outside contact patch '+id);
   if(id===3&&!(r.pitch>0&&entities.particles.some(b=>b.droplet)))throw Error('Dry hull');
   if(id===8&&!r.shock)throw Error('Rigid suspension');
   action('up');stepMany(48);
   if(entities.tracks.at(-1)!==last||r.grip||r.load>.003)throw Error('Airborne contact '+id);
   stepMany(62);
   if(entities.tracks.at(-1)===last||r.impact<.1)throw Error('No landing load '+id)
  }
  for(let i=0;i<36;i++){
   action(i%4<2?'right':'left');stepMany(6);
   if(abs(p.x)>LANE+.00001)throw Error('Escaped lane '+id)
  }
 }
 if(timings.size!==8)throw Error('Shared handling');
 play();
 if(p.ride.yaw||p.ride.bank||p.ride.load||p.ride.impact||entities.tracks.length)throw Error('Stale steering')
}`)
console.log('Verified ride timing, steering reversals, takeoffs and contact patches.')

// Verify proximity using the actual position along the course, including
// the case where a rival is already near but the meeting point is farther.
run(`{
 const report=audio.fx,events=[],heard=new Set();
 audio.fx=(kind,h)=>{events.push(kind);report(kind,h)};
 for(const s of courseAt(0).edges.slice(0,-1)){
  const sec=section(s),id=sec.id;
  if(![0,1,3,5,6,8,9].includes(id))continue;
  play();entities.hazards=[];entities.tokens=[];generate(sec);
  const actors=entities.hazards.slice(),solid=actors.filter(h=>!h.type);
  if([0,3].includes(id)&&(!solid.some(h=>h.drive)||!solid.some(h=>!h.drive&&!h.coach)))throw Error('No parked or moving fleet');
  if(id===8&&new Set(solid.map(h=>h.activity)).size!==6)throw Error('Beach variety');
  if(id===9){
   if(!solid.length||solid.some(h=>h.activity!=='lineup'||h.drive))throw Error('Moving or missing line-up');
   for(const activity of ['paddler','planks','log','porpoise']){
    const group=actors.filter(h=>h.activity===activity);
    if(!group.length||group.some(h=>h.type!==1))throw Error('Missing low river encounter '+activity);
    if(activity==='paddler'&&group.some(h=>!(h.drive?.speed<0)))throw Error('Paddling against the wave')
   }
  }
  if(id===6&&new Set(solid.map(h=>h.color)).size<4)throw Error('Grid variety');
  if(id===5)for(const k of [0,1,2])for(const a of signs)
    if(!actors.some(h=>h.type===k&&h.drive.speed*a>0))throw Error('One-way reef');
  for(const h of actors){
   if(id===6&&!h.type&&!h.race)throw Error('Parked rival');
   if(id===1&&h.type&&!(h.drive.speed>0))throw Error('Static air traffic');
   if(h.drive||h.race){
    const sign=h.race?-1:Math.sign(h.drive.speed);
    const a=obstacleS(h,h.s-9),b=obstacleS(h,h.s+9);
    if((a-h.s)*sign<=0||(h.s-b)*sign<=0||obstacleS(h,h.s)!==h.s)throw Error('Missed rendezvous');
    if(sign<0&&!(a>h.s-9&&b<h.s+9))throw Error('Faster than player');
   }
   const kind=signalFor(h);
   if(!kind||kind==='horn'||kind==='shout')continue;
   entities.hazards=[h];resetTraffic();events.length=0;
   const close=(gap,x)=>{D=h.s-gap;elapsed=time=timeAt(D);speed=speedAt(D);runner.x=x;trafficTick()};
   close(51,h.l*LANE);
   close(4,(h.l?0:1)*LANE);
   if(events.length)throw Error('Spurious warning '+kind);
   close(4,h.l*LANE);trafficTick();
   if(events.length!==1||events[0]!==kind)throw Error('Warning count '+kind);
   heard.add(kind);audio.update();
   D=h.s+4;audio.update();pause();unpause();
   D=h.s;runner.shield=true;detect();
   if(!h.hit)throw Error('Missing hitbox '+kind)
  }
 }
 audio.fx=report;
 if(heard.size!==11||!heard.has('raptor')||!heard.has('wingsail'))throw Error('Missing sound '+[...heard])
}`)
assert.equal(new Set(ambient.slice(6).map(a=>Buffer.from(a.buffer).toString('base64'))).size,11)
console.log('Verified mixed traffic, beach activities, both swimming directions, slower karts and eleven proximity sounds.')

// The wingsuit gate line must stay clear of cargo and parachutes.
run(`{
 ready(1);play();
 const start=courseAt(0).cliff;D=start;extend();const f=line.forks.get(start);
 if(!f||f.incident||f.event.length!==3)throw Error('Wingsuit event');
 D=f.event[0].s;speed=speedAt(D);stageTick(section(D),1/120);
 if(!f.started||f.fx)throw Error('Wingsuit gates');ready()
}`)
// Check same-lane separation while the actors are moving. Include the
// start grid and the section just past the player's chase camera.
run(`{
let samples=0;
for(let lap=0;lap<5;lap++){
 const track=courseAt(lap?courses[lap-1].finish:0);
 for(const base of track.edges.slice(0,-1)){
  const sec=section(base);entities.hazards=[];entities.tokens=[];generate(sec);
  for(let s=base-137;s<sec.finish;s+=.059*speedAt(s)){
   const last=[null,null,null];
   D=s;speed=speedAt(D);
   for(const h of entities.hazards){
    const at=obstacleS(h);if(at-s>138||at-s< -10-obstacleDepth(h))continue;
    const i=h.l+1;
    if(last[i]){
     const gap=at-last[i].end;
     if(gap<.2)throw Error([s,sec.id,at,gap,h.l,last[i].s,h.s]);
     samples++
    }
    last[i]={end:at+obstacleDepth(h),s:h.s};
    if(h.race&&!(closingSpeed(h,at)<0&&-closingSpeed(h,at)<speed))throw Error("Wrong pace")
   }
  }
 }
}
if(samples<1000)throw Error('Insufficient pairs');
}`)
console.log('Checked the spacing of moving obstacles over five laps.')

// A clean pass is decided at the rear bumper. The race, the player's
// place and the unclaimed point value all travel back with the reel.
run(`{
 const saved=audio.fx,events=[];
 audio.fx=(name,value)=>{if(name==='gridGreen'||name==='raceFinish')events.push([name,value])};
 for(const foul of [false,true]){
  ready(8);play();events.length=0;
  const {circuit,city}=courseAt(0);
  D=circuit;speed=speedAt(D);extend();
  const field=entities.hazards.filter(h=>h.race);
  const position=()=>line.forks.get(circuit);
  if(position().starters!==32||field.length!==31||new Set([27,...field.map(h=>kartField[h.racer].plate)]).size!==32||
     new Set(field.map(h=>h.color)).size!==31)throw Error('Duplicate race entry');
  const gate=s=>{D=s;time=elapsed=timeAt(D);circuitTick(position(),section(D))};
  gate(circuit+.5);if(events.length)throw Error('Jump start');
  gate(circuit+1);gate(circuit+4);
  if(events.length!==1||events[0][0]!=='gridGreen')throw Error('Wrong start');
  entities.hazards=field;entities.tokens=[];
  for(const [i,h] of field.entries()){
   D=h.s;time=elapsed=timeAt(D);
   runner.x=position().rows.find(q=>abs(q.s-h.s)<.13*speed).l*LANE;
   if(i===0&&foul){runner.x=h.l*LANE;runner.shield=true}
   if(i===1)recordFrame(true);
   const before=position().place;
   detect();if(position().place!==before)throw Error('Pass before tail');
   D+=6;detect();detect();
   if(position().place!==before-(i||!foul?1:0))throw Error('Wrong settlement');
   if(i===1){
    restoreFrame(reel.frames.at(-1));
    if(position().place!==before||entities.hazards[i].settled)throw Error('Rewind should reopen pass');
    D+=6;detect()
   }
  }
  if(position().place!==1+Number(foul)||line.style!==310-(foul?10:0))throw Error('Race classification');
  gate(city-29.1);if(events.length!==1)throw Error('Premature finish');
  gate(city-28.9);gate(city-5);
  if(!position().finished||line.style!==(foul?420:560)||events.length!==2||events[1][0]!=='raceFinish'||
     events[1][1]!==position().place)throw Error('Wrong chequered flag')
 }
 audio.fx=saved;ready()
}`)
console.log('Verified individual race entries, clean-win points, contact penalty, timing and rewind.')

