// Preview on the current ride without advancing the course, changing
// equipment or giving the player protection. Cancel leaves the save intact.
run(`{
 shieldStyle=preferredShield();ready();choose('log');choose('shields');const t=time,d=D;
 if(shieldIndex()!==4)throw Error('Preview must open on Aura');
 choose('shieldNext');
 for(let i=0;i<5;i++){
  tick(.12);frame(.01);
  if(!hot.has('shieldApply')||!hot.has('shieldCancel')||!hot.has('shieldPrev')||!hot.has('shieldNext'))throw Error('Missing shield controls');
  if(shieldIndex()!==i||runner.shield||time!==t||D!==d||occlusion||suitLight)throw Error('Preview changed the run');
  choose('shieldNext')
 }
 choose('shieldPrev');choose('shieldApply');
 if(uiState.mode!=='log'||shieldStyle!==4||savedValue(shieldPreference)!=='4')throw Error('Preview did not save');
 choose('close');play();pause();choose('shields');choose('shieldNext');tick(.07);frame(0);
 choose('shieldCancel');
 if(uiState.mode!=='pause'||shieldStyle!==4||runner.shield||savedValue(shieldPreference)!=='4')throw Error('Preview cancel');
 choose('shields');choose('shieldNext');choose('shieldApply');unpause();
 if(uiState.mode!=='play'||shieldStyle!==0||preferredShield()!==0)throw Error('Explicit Classic choice lost');
 for(let j=0;j<5;j++){
  shieldStyle=j;runner.shield=true;runner.inv=0;entities.hazards=[];entities.tokens=[];
  spawnHazard(D,0,0,0,0);detect();frame(.01);
  if(runner.shield||runner.inv<=0||!entities.hazards[0].hit||uiState.mode!=='play')throw Error('Shield failed '+j)
 }
 shieldStyle=4;ready()
}`)
console.log('Five shield previews, save and cancel, single-hit protection, and return to play passed.')

// Every ride must react to an Aura save with its own obstacle geometry.
// Capture the same instance data that would reach the GPU, after culling
// the original row. Make sure a save can't replay during recovery.
run(`{
 const sounds=new Set(),kinds=new Set(),events=[],fx=audio.fx;
 const check=(ok,label)=>{if(!ok)throw Error('Aura '+label)};
 const visual=(action=null)=>{
  const m=M,s=seed;
  buildingBay=new Map();
  let count=0;
  try{
   if(action)action();else drawDeflections();
   for(const {u,i} of buildingBay.values()){
    check(u.subarray(0,i).every(Number.isFinite),'invalid part');
    count+=i
   }
  }finally{buildingBay=null}
  check(m===M&&!occlusion&&!animalPass&&!laneSubject&&layer===1,'leaked draw state');
  check(s===seed,'changed scenery seed');
  return count
 };
 audio.fx=(name,material,dir,kind)=>{if(name==='deflect')events.push([material,dir,kind])};
 for(runState.expedition of [false,true]){
  ready();play();
  const edges=courseAt(0).edges;
  for(const edge of edges.slice(0,-1)){
   const sec=section(edge);
   line.forks.clear();entities.hazards=[];entities.tokens=[];generate(sec);entities.tokens=[];
   const rows=entities.hazards;
   for(const h of rows){
    D=h.s;speed=speedAt(D);time=elapsed=timeAt(D);trackY=height(D);weather(D);
    const k=contactModel(h,h.s);if(kinds.has(k))continue;
    camera(posture(D));
    kinds.add(k);const before=events.length;
    line.impacts=[];entities.hazards=[h];runner.x=actorX(h,h.s);
    runner.shield=true;runner.inv=0;detect();detect();
    const q=line.impacts[0];
    check(q&&q.kind===k&&q.spend&&h.hit&&!runner.shield&&runner.inv===1.65,k+' missed');
    check(events.length===before+1&&events[before][0]===q.sound&&events[before][1]===q.side&&events[before][2]===k,k+' sound');
    sounds.add(q.sound);
    if(q.parts){
     const pieces=q.parts.flat(),size=pieces.reduce((n,item)=>n+item.mesh.stride,0);
     check(pieces.length&&new Set(pieces.map(p=>p.m)).size===1&&pieces[0].m.length===size,k+' contact storage');
     check(new Set(pieces.map(p=>p.p)).size===pieces.length,k+' shared part offset')
    }
    if(k==='snowman'){
     check(q.parts.length===4&&q.parts[3].some(p=>p.mesh===snowHat),'hat');
     check(q.parts[2].filter(p=>p.mesh===sphere).length===4,'eyes');
    }
    const motion=propMotion.get(k);
    if(motion===pisteDeflection||motion===mineralDeflection||motion===snowmanDeflection){
     // A split should start from the visible mesh, including the
     // disjoint detail groups, before the caps or rigging lift.
     const open=t=>{
      const parts=new Map();
      motion(q,t,(n,pose)=>{if(q.parts[n])parts.set(n,pose)});
      return parts
     };
     const initial=open(0);
     q.parts.forEach((pieces,n)=>{
      const p=initial.get(n);
      check(p&&['x','y','advance','rx','ry','rz','fade'].every(v=>Math.abs(p[v]??0)<1e-6),k+' initial pose '+n)
     });
     if(k==='sled'){
      const latch=open(.2),free=open(.314);
      check(latch.get(1)===latch.get(2)&&latch.get(1)===latch.get(5),'premature release');
      check(free.get(2).advance>free.get(1).advance&&free.get(1).advance>free.get(5).advance,'stuck pack')
     }
    }
    const light=['snowman','snowFir','snowBank','bird','jelly','fire','well'].includes(k);
    const spray=t=>visual(()=>{
     const submit=draw;
     try{
      draw=(mesh,...args)=>{
       if(mesh===flightVane&&occlusion)check(layer<2,'feather depth writes');
       submit(mesh,...args)
      };
      impactSpray(q,t)
     }finally{draw=submit}
     if(k==='bird'&&t===.223)check(buildingBay.has(flightVane),'wing feathers')
    });
    const bits=spray(.223);
    check((bits>0)===light&&bits===spray(.223)&&!spray(.751),k+' material spray');
    if(k==='snowman')check(spray(.574)>0,'snow left glass early');
    entities.hazards=[];elapsed+=.031;D+=speed*.031;trackY=height(D);
    const count=visual();
    check(count>0&&visual()===count,k+' contact');
    // Check the actors themselves after the opening flash, even when
    // the game has already discarded the original traffic row.
    if(k!=='balloon'&&k!=='train'){
     const actor=q.parts?rigidDeflection:roadContact.has(k)?trafficDeflection:livingDeflection;
     const shot=t=>{
      elapsed=time=q.at+t;D=positionAt(elapsed);trackY=height(D);
      return visual(()=>actor(q,t))
     };
     if(k==='cart'||k==='stall'){
      const oranges=spend=>visual(()=>{
       actor({...q,spend},.267);
       check((buildingBay.get(citrus)?.i||0)===(spend?2*citrus.stride:0),'loose fruit')
      });
      oranges(true);oranges(false)
     }
     const air=shot(.266);
     check(air>0&&shot(.122)>0&&shot(.266)===air,k+' lost actor')
    }
    elapsed+=contactLife;check(visual()===0,k+' expiration')
   }
  }
 }
 check(sounds.size===12&&kinds.size===57,'incomplete coverage');
 runState.expedition=false;ready();play();entities.hazards=[];entities.tokens=[];runner.shield=true;
 spawnHazard(D,0,0,0,0);spawnHazard(D,1,1,0,0);
 const before=events.length;recordFrame(true);detect();recordFrame(true);
 const a=line.impacts[0];check(a.side===-1,'wrong exit');
 runner.x=LANE;runner.shield=true;detect();
 check(line.impacts.length===2&&!line.impacts[1].spend&&runner.shield&&events.length===before+1,'duplicate pulse');
 pause();const t=elapsed;tick(.33);check(elapsed===t,'pause');unpause();
 for(let i=0;i<Math.ceil(120*contactLife)+2;i++)tick(1/120);
 check(!line.impacts.length,'retained fragments');
 restoreFrame(reel.frames[1]);
 check(line.impacts.length===1&&line.impacts[0]===a&&!runner.shield&&entities.hazards[0].hit,'rewind after');
 restoreFrame(reel.frames[0]);
 check(!line.impacts.length&&runner.shield&&!entities.hazards[0].hit&&events.length===before+1,'rewind before');
 // A previous save can still be moving when the clock stops for
 // the next crash. Its last pose should never hang over the results.
 restoreFrame(reel.frames[1]);
 runner.fall=0;
 const saved=visual();
 runner.fall=1;
 check(saved>0&&visual()===0,'frozen fragments on results');
 runner.fall=0;check(visual()===saved,'lost fragments in rewind');
 // At the outside rail the third drum used to cross into a train.
 // Check the entire hub, then recheck with an immediate reserve boost.
 ready(0);play();entities.hazards=[];entities.tokens=[];
 D=34*5+.85;time=elapsed=timeAt(D);speed=speedAt(D);trackY=height(D);
 spawnHazard(D,-1,1,0,0);spawnHazard(D,0,0,0,0);spawnHazard(D+20,0,1,0,0);
 runner.x=-LANE;runner.shield=true;detect();
 const reels=line.impacts[0];
 check(reels.kind==='reels'&&reels.rightBusy&&!reels.leftBusy&&reels.clearance===20,'rail clearance');
 for(const extra of [0,boostGain])for(const u of [.089,.183,.257,.346]){
  D=reels.d+speed*(u+extra*boostIntegral(u));
  let drum=false;
  freightDeflection(reels,u,(n,p)=>{
   if(n!==3)return;
   drum=true;check(p.px+p.x+.191<LANE*.5,'reel in train')
  });
  check(drum,'lost near reel')
 }
 // An unprotected hit has the same light debris. Keep it out of
 // earlier samples on rewind and out of a fresh run.
 for(const id of [2,1]){
  ready(id);play();entities.hazards=[];entities.tokens=[];
  const edge=courseAt(0).edges[id];
  D=edge+183;time=elapsed=timeAt(D);trackY=height(D);weather(D);
  spawnHazard(D,0,id===2?0:1,id,0);entities.hazards[0].variant=0;
  const at=elapsed;
  time=elapsed=at-.49;D=positionAt(elapsed);recordFrame(true);
  time=elapsed=at;D=positionAt(elapsed);detect();tick(.232);
  check(uiState.mode==='fall'&&runner.collision?.kind===(id===2?'snowman':'bird'),'crash tag');
  check(visual()>0&&!line.impacts.length,'wipeout spray');
  tick(.688);check(!visual(),'stale wipeout');
  const collision=runner.collision;
  rewindRun();tick(.13);
  check(uiState.mode==='rewind'&&runner.fall>0&&elapsed<at&&runner.collision===collision&&visual()>0,'early cut on rewind');
  tick(.04);
  check(!runner.fall&&!runner.collision&&!visual(),'stale rewind');
  tick(rewindDuration);check(uiState.mode==='play'&&!runner.collision&&!visual(),'stale resume');
  ready();check(!runner.collision&&!visual(),'stale restart')
 }
 audio.fx=fx;ready()
}`)
console.log('Verified Aura reactions, finite part transforms, material sounds, immunity, pause, expiry and rewind.')
// A collision with the first carriage can occur a fifth of a second
// into play. Give that whole sequence a head start over the long loops.
run(`for(const recorded of [true,false]){
 const jobs=audioJobs(recorded);
 const keys=new Set(jobs.map(([name,rate])=>rate+'/'+name));
 if(keys.size!==jobs.length||keys.size!==Object.keys(cueSpecs).length+Object.keys(fieldLengths).length)throw Error('Missing or duplicate audio job');
 const [calls,motion]=audioQueues(jobs,true);
 if(audioQueues(jobs,false)[0]!==jobs||calls.length+motion.length!==jobs.length||
    new Set([...calls,...motion]).size!==jobs.length||!calls.some(([k])=>k==='streetWarnFire')||
    !motion.some(([k])=>k==='movecarriage'))throw Error('Audio worker split lost a cue');
 const first=jobs.slice(0,10).map(([name])=>name);
 for(const k of ['coin0','horn0','fall0','fall10','moveaura','movecarriage','movebrake','movebuck','movewheels'])
  if(!first.includes(k))throw Error('Late opening sound '+k);
 const order=key=>jobs.findIndex(([name])=>name===key);
 if(recorded&&order('raptor')>order('movewing'))throw Error('Late airborne warning');
 if((order('moveshriek')<order('floorKick'))!==recorded)throw Error('Wrong score priority');
 const urgent=jobs.slice(0,15).filter(([,rate])=>rate===fieldRate).map(([name])=>name);
 for(const k of ['streetWarnFire','streetWarnPatrol','streetWarnTram','roar','fracture'])
  if(!urgent.includes(k))throw Error('Warning queued behind ambient loops '+k);
 for(const [key,rate,len] of jobs){
  const [hz,duration]=rate===fieldRate?[fieldRate,fieldLengths[key]]:cueSpecs[key];
  if(hz!==rate||duration!==len)throw Error('Bad worker job '+key)
 }
}`)
// Check actual audio scheduling independently of drawing the props.
run(`{
 const ctx=new AudioContext(),played=[];
 const make=ctx.createBufferSource.bind(ctx),at=ctx.currentTime;
 ctx.createBufferSource=()=>{
  const src=make(),start=src.start;
  src.start=function(t,offset){
   played.push({key:src.buffer.key,t:t-at,src,pitch:src.playbackRate.value});
   return start.call(src,t,offset)
  };
  return src
 };
 const bank=new Map();
 const read=key=>{
  if(!bank.has(key)){
   const spec=cueSpecs[key];if(!spec)throw Error('Unregistered material '+key);
   const [rate,duration]=spec,pcm=cueSample(key,rate,duration);
   if(pcm.length!==Math.round(rate*duration)||pcm[0]||pcm.at(-1)||!pcm.every(x=>Number.isFinite(x)&&abs(x)<.841)||!pcm.some(x=>abs(x)>.15))
    throw Error('Invalid deflection sample '+key);
   const b=ctx.createBuffer(1,pcm.length,rate);b.key=key.slice(4);bank.set(key,b)
  }
  return bank.get(key)
 };
 const mixer=createTrickAudio(ctx,ctx.createGain(),read);
 const expected={
  train:{carriage:0,buck:.08,wheels:.174},sled:{blade:.071,rigging:.218},
  balloon:{rigging:.055,sail:.094,shriek:.13,holler:.23},
  boat:{foam:.565},floats:{paddle:.493},surfer:{plunge:.594},porpoise:{plunge:.62},
  stall:{produce:.391},cart:{produce:.383},castle:{dirt:.192},
  kart:{tyre:.5},ray:{eddy:.19},jelly:{plunge:.12},rescue:{yelp:.17}
 };
 for(const side of [-1,1])for(const k in expected){
  played.length=0;
  mixer.deflect(contactSounds[k]||'metal',side,k,28);
  if(played.length>6||played.filter(v=>v.key==='aura').length!==1)throw Error('Stacked Aura '+k);
  for(const [key,t] of Object.entries(expected[k])){
   const hit=played.find(v=>v.key===key&&abs(v.t-t)<.0001);
   if(!hit)throw Error('Missed '+key+' on '+k);
   if(key==='shriek'||key==='holler'){
    if(hit.src.playbackRate.value>=hit.pitch*.84||hit.src.output.output.pan.value*side<.4)
     throw Error('Basket departure '+key)
   }
  }
  mixer.stop();
  if(played.some(v=>!v.src.stopped||v.src.output.gain.value!==0))throw Error('Pending effect remained after stop')
 }
 // A direct hit uses the ride's fall. Only the dry scenes with
 // flying feathers or spray need a small, separate pass by the ear.
 for(const [kind,key,at] of [['bird','buffet',.077],['fire','foam',.09],['well','foam',.09],['snowman'],['jelly']]){
  played.length=0;mixer.spray({kind,side:-1});
  if(played.length!==Number(!!key)||key&&(played[0].key!==key||played[0].t!==at))throw Error('Wipeout spray '+kind);
  mixer.stop();
  if(played.some(h=>!h.src.stopped||h.src.output.gain.value))throw Error('Late wipeout spray '+kind)
 }
 for(const [material,parts] of [['wood','aura wood rigging deck'],['ice','aura ice blade shards']]){
  played.length=0;mixer.deflect(material,1,'iceGate',28);
  if(played.map(x=>x.key).join(' ')!==parts)throw Error('Lake gate materials '+material);
  mixer.stop()
 }
 const cast=new Set();
 for(const place of [0,7,14,21]){
  played.length=0;mixer.deflect('balloon',1,'balloon',place);
  const pair=played.filter(q=>q.t===.13||q.t===.23);
  if(pair.length!==2||!['shriek','whoop'].includes(pair[0].key)||!['bawl','holler'].includes(pair[1].key))
   throw Error('Balloon voice order');
  cast.add(pair.map(x=>x.key).join(' '));mixer.stop()
 }
 if(cast.size!==4)throw Error('Repeated passenger pair')
 // Check contact identity at one fixed speed, position and shoulder.
 const props=('feeder sleepers reels gantry pallet pipes snowman snowFir snowBank snowGate sled ice iceGate '+
  'basalt salt fir log timber pier snag planks steam well driftwood tubes board castle cooler awning stall cart sign scaffold work').split(' ');
 for(const side of [-1,1]){
  const combinations=new Set();
  for(const k of props){
   played.length=0;mixer.deflect(contactSounds[k]||'metal',side,k,28);
   if(played.length>6||played.filter(x=>x.key==='aura').length!==1)throw Error('Prop layers '+k);
   combinations.add(played.map(x=>x.key+x.t).join(' '));
   if(k==='feeder'&&!played.some(x=>x.key==='arc'&&x.t===.055))throw Error('Arc timing');
   if(k==='castle')for(const [t,dir] of [[.44,-1],[.552,1]]){
    const pail=played.find(x=>x.key==='pock'&&x.t===t);
    if(!pail||Math.sign(pail.src.output.output.pan.value)!==dir)throw Error('Pail contact '+t)
   }
   if(k==='tubes'||k==='board'||k==='cooler')for(const t of [.415,.715]){
    const b=played.find(x=>x.key==='pock'&&x.t===t);
    if(!b||Math.sign(b.src.output.output.pan.value)!==(k==='tubes'?-1:1))throw Error('Ball contact '+k)
   }
   mixer.stop()
  }
  if(combinations.size!==props.length)throw Error('Repeated prop reaction')
 }
}`)
console.log('Verified Aura sample levels, voice counts, two basket voices, timed impacts and stopping scheduled tails.')
run(`{
 const get=cueBank.get,heard=[],mute=muted;
 try{
  muted=false;audio.open();audio.volume();
  cueBank.get=function(k){heard.push(k);return get.call(this,k)};
  ready();play();D=courseAt(0).edges[1]+150;
  time=elapsed=timeAt(D);speed=speedAt(D);trackY=height(D);
  entities.hazards=[{s:D,l:0,id:1,type:1,activity:'flock'}];entities.tokens=[];heard.length=0;
  detect();
  if(uiState.mode!=='fall'||!heard.includes('fall1')||heard.filter(k=>k.startsWith('move')).join()!=='movebuffet')
   throw Error('Unprotected flock '+heard);
  // A lane change may trigger the warning and collision between two
  // updates of the mixer. Only that actor's call replaces the yelp.
  for(const person of [{id:8,type:0},{id:8,type:0,relax:true},{id:9,type:0,activity:'paddler'},{id:1,type:1}]){
   for(const own of [true,false]){
    ready();play();D=courseAt(0).edges[order.indexOf(person.id)]+150;
    elapsed=time=timeAt(D);speed=speedAt(D);trackY=height(D);
    const actor={...person,s:D+.27,l:0};
    entities.hazards=[actor];entities.tokens=[];runner.shield=true;audio.update();
    const cue=actor.type?'movescatter':'moveyelp';
    heard.length=0;
    if(own)trafficTick();
    else{
     audio.fx('horn',{s:actor.s,id:7,l:1,type:0});
     audio.update()
    }
    detect();detect();
    const call=signalFor(actor);
    const warnings=heard.filter(k=>call==='shout'?/^call[0-9]$/.test(k):k===call);
    if(!own&&!heard.includes("horn1")||warnings.length!==Number(own)||heard.filter(k=>k===cue).length!==Number(!own)||
       heard.filter(k=>k==='moveaura').length!==1)
     throw Error('Overlapping calls '+call+' '+own+' '+heard)
   }
  }
 }finally{delete cueBank.get;muted=mute;audio.setLive(false);ready()}
}`)
console.log('Verified single Aura calls on late lane changes and independent reactions beside another warning.')

