// Inspect the environmental mix independently of the in-lane warnings.
// The audio mock exposes the most recent target for each parameter.
{
 const names=run('fieldLengths'),bank=run('fieldBank'),sampleRate=run('fieldRate')
 const label=s=>Object.keys(names).find(key=>Math.round(names[key]*sampleRate)===s.buffer.length)
 const playing=name=>fieldSources.filter(s=>!s.stopped&&(!name||name===label(s)))
 const level=s=>s.output.output.gain.value,pan=s=>s.output.output.output.pan.value
 const bus=s=>s.output.output.output.output.gain.value
 assert.equal(bank.size,Object.keys(names).length)
 for(const [name,data] of bank){
  assert.equal(data.length,Math.round(names[name]*sampleRate))
  assert(data.every(Number.isFinite))
  const power=data.reduce((sum,x)=>sum+x*x,0)/data.length
  assert(power>.006&&power<.024&&data.every(x=>Math.abs(x)<.87),name)
  if(name==='whale'||name==='roar')assert(!data[0]&&!data.at(-1))
  else assert(Math.abs(data[0]-data.at(-1))<.24,'Loop seam '+name)
 }
 // Randomness belongs to the encounter alone. All three lanes must stay
 // usable at the sighting, even on the side route.
 run(`{
  muted=false;runState.expedition=false;
  const random=Math.random,visit=new Set(),banks=new Set();
  const oldPine=pine,oldSnowman=snowman;
  try{
   const first=courseAt(0).summit;
   let pattern;
   for(let i=0;i<32;i++){
    Math.random=()=>i/32;
    play();D=first;extend();
    const f=line.forks.get(first),v=f.yeti;
    if(!v||v.s>=f.event[0].s||abs(v.x)<6||f.rows.some(q=>abs(v.s-q.s)<10))
     throw Error('Invalid snowbank position');
    if([...line.forks.values()].some(q=>q!==f&&q.yeti))throw Error('Yeti outside Frostline');
    visit.add(v.s);banks.add(v.side);
    const rows=JSON.stringify(f.rows);if(pattern&&rows!==pattern)throw Error('Yeti changed rows');pattern=rows
   }
   if(visit.size<2||banks.size!==2)throw Error('Fixed yeti encounter');
   let count=0;
   pine=()=>{throw Error('Tree still in the lane')};snowman=()=>count++;
   const blocks=entities.hazards.filter(h=>h.id===2&&!h.type);
   for(const h of blocks)hazard(h);
   if(!blocks.length||count!==blocks.length)throw Error('Missing snowmen');
   const f=line.forks.get(first);
   D=f.yeti.s;
   for(const choice of [-1,1])for(const a of lanes){
    f.choice=choice;runner.x=a*LANE;detect();
    if(uiState.mode!=='play'||!yetiClearing(section(D),D,f.yeti.side))throw Error('Blocked by yeti')
   }
   D=blocks[0].s;runner.x=blocks[0].l*LANE;runner.shield=false;
   runner.jump=1;detect();
   if(uiState.mode!=='fall')throw Error('Snowman should require a lane change')
  }finally{Math.random=random;pine=oldPine;snowman=oldSnowman;ready()}
 }`)
 for(const side of [-1,1]){
  run(`{
   play();D=courseAt(0).summit;extend();
   const v=line.forks.get(D).yeti;
   v.side=${side};v.x=v.side*abs(v.x);runner.x=-v.side*LANE;
   D=positionAt(v.at-.7);speed=speedAt(D);time=elapsed=timeAt(D);weather(D);audio.update()
  }`)
  assert.equal(playing('roar').length,0)
  run('D=positionAt(timeAt(D)+.69);audio.update();audio.update()')
  const cry=playing('roar')[0]
  assert(cry&&!cry.loop&&pan(cry)*side>.7&&playing('roar').length===1)
  run('pause()');assert(cry.stopped)
  run('D+=6;unpause();audio.update()')
  assert(playing('roar')[0].offset>cry.offset)
  run('D=positionAt(timeAt(D)+2);audio.update()')
  assert.equal(playing('roar').length,0)
 }
 console.log('Verified snowman collisions, randomized off-lane yeti sightings and one spatial roar per pass.')
 run(`muted=false;runState.expedition=false;ready();play();entities.hazards=[];entities.tokens=[];
  D=55;time=elapsed=timeAt(D);speed=speedAt(D);weather(D);
  entities.hazards=[{s:78,id:0,type:0,l:1}];audio.update()`)
 assert(!playing('rail').length&&!playing('rain').length)
 const priorWarnings=streetSources.length
 run('entities.hazards[0].drive={room:19,at:timeAt(78),speed:14.8};trafficTick();audio.update()')
 const rail=playing('rail')[0],far=level(rail)
 assert(rail.playbackRate.value>1)
 run('D=80;elapsed=time=timeAt(D);trafficTick();audio.update()')
 assert(playing('rail')[0]===rail&&level(rail)>far&&pan(rail)>.6)
 const beside=level(rail)
 run('D=92;elapsed=time=timeAt(D);audio.update()')
 assert(rail.playbackRate.value<1&&level(rail)<beside)
 assert.equal(streetSources.length,priorWarnings,'An adjacent pass triggered a warning')
 run('entities.hazards=[];skyState.rain=.32;audio.update()')
 const rain=playing('rain'),light=level(rain[0])
 assert(rail.stopped&&rain.length===2&&pan(rain[0])*pan(rain[1])<0)
 run('skyState.rain=1;audio.update()')
 assert(level(rain[0])>light)
 run('skyState.rain=0;skyState.wet=1;audio.update()')
 assert(rain.every(s=>s.stopped),'Wet ground alone produced rain')
 run(`D=courseAt(0).lake+260;time=elapsed=timeAt(D);speed=speedAt(D);weather(D);
  entities.hazards=[{s:D+4,id:3,type:0,l:-1}];audio.update()`)
 assert.equal(playing('launch').length,0)
 run('entities.hazards[0].drive={room:18,at:timeAt(D+4),speed:11};audio.update()')
 assert(pan(playing('launch')[0])<0)
 run(`{
  extend();entities.hazards=[];
  const f=line.forks.get(courseAt(0).lake);
  D=crossingStation(f)-66;speed=speedAt(D);time=elapsed=timeAt(D);weather(D);audio.update();
  if(abs(crossingAge(f))>.001)throw Error('The whale missed its channel');
  // Sweep both animations against the reserved channels. The flukes
  // are much wider than the back once the tail is vertical.
  const saveDraw=draw,eye=trackY,mark=D;
  let n=0;
  try{
   trackY=height(D);
   for(const dive of [false,true]){
    const outer=dive?16.1:24.5,sea=dive?height(courseAt(D).dive-5):height(D);
    draw=(o,x,y,z,w,h,d)=>{
     if(o!==whaleBack&&o!==whaleFluke&&o!==whaleArm)return;
     for(const point of o.grid){
      const p=pointInFrame(M,point);
      if(p[1]+trackY<sea-.31)continue;
      if(p[0]<5.5||p[0]>outer)throw Error('Whale outside clear water '+p);
      n++
     }
    };
    for(let i=-45;i<23;i++){
     if(dive)at(0,height(courseAt(D).dive)-trackY,0,0,0,0,()=>diveScene(i/20));
     else{D=positionAt(timeAt(mark)+i/20);whaleCrossing(f)}
    }
    if(n<1000)throw Error('No whale surfaced');
    n=0
   }
  }finally{D=mark;draw=saveDraw;trackY=eye}
 }`)
 const call=playing('whale')[0]
 assert(call&&!call.loop&&pan(call)>.51&&!playing('breakers').length)
 run('D=positionAt(timeAt(D)+.612);speed=speedAt(D);time=elapsed=timeAt(D);weather(D);audio.update()')
 assert(playing('whale')[0]===call&&playing('breakers').some(s=>pan(s)>.62&&level(s)>.104),'Breach wash out of sync')
 run(`D=courseAt(0).dive-24;time=elapsed=timeAt(D);speed=speedAt(D);entities.hazards=[];weather(D);audio.update()`)
 const song=playing('whale')[0]
 assert(song&&!song.loop&&song.offset>0)
 run(`D+=42;time=elapsed=timeAt(D);weather(D);audio.update()`)
 assert(playing('whale')[0]===song&&playing('reef').length&&!playing('rain').length)
 run('pause()');assert(!playing().length)
 run('unpause();audio.update()')
 assert(playing('whale')[0].offset>song.offset,'Whale restarted on resume')
 run(`D=courseAt(0).dive+48+62*5;time=elapsed=timeAt(D);speed=speedAt(D);weather(D);audio.update();
  if(!skyState.submerged)throw Error('Reef location')`)
 assert.equal(playing('fin').length,1,'Missing shoal')
 run(`D=courseAt(0).dive+48+62*4.5;time=elapsed=timeAt(D);speed=speedAt(D);weather(D);
  entities.hazards=[0,1,2].map((type,i)=>({id:5,type,l:i-1,s:D+2,drive:{room:9,at:timeAt(D+2),speed:i-1}}));
  audio.update()`)
 assert.equal(playing('fin').length,3)
 assert.equal(new Set(playing('fin').map(q=>q.playbackRate.value)).size,3)
 assert(!playing('whale').length)
 run(`D=courseAt(0).city+300;time=elapsed=timeAt(D);speed=speedAt(D);weather(D);
  entities.hazards=Array.from({length:16},(_,i)=>({s:D+i,l:i%2?1:-1,id:7,type:0,bus:i%2===0,
   drive:{room:9,at:timeAt(D+i),speed:12}}));audio.update()`)
 const engines=playing('road')
 assert(engines.length>1&&playing().length<=8)
 assert(playing().reduce((sum,s)=>sum+level(s)**2,0)*bus(engines[0])**2<.021)
 const normal=bus(engines[0])
 run('audio.fx("horn",entities.hazards[0]);audio.update()')
 assert.equal(bus(engines[0]),normal,'Warning changed the ambient bed')
 run('choose("audio");audio.update()')
 assert(!playing().length)
 run('choose("audio");audio.update()')
 assert(playing().length)
 run('finish();ready()');assert(!playing().length)
 {
  const prior=streetSources.length
  const drive=(gap,lane)=>run(`D=entities.hazards[0].s-(${gap});time=elapsed=timeAt(D);speed=speedAt(D);
   runner.x=${lane}*LANE;trafficTick();audio.update()`)
  const alerts=()=>playing().filter(s=>label(s).startsWith('streetWarn'))
  for(const [kind,bed,alarm] of [
   ['tram','Tram','Tram'],['pursuit','Cruiser','Patrol'],['engine','Diesel','Fire'],
   ['work','Drill'],['scaffold','Rig'],['stop','Stop'],['fire','Hose']
  ]){
   run(`{
    muted=false;runState.expedition=false;ready();play();entities.tokens=[];
    const s=courseAt(0).city+306;
    entities.hazards=[{s,l:1,id:7,type:0,street:'${kind}',variant:3}];
    if(${!!alarm})entities.hazards[0].drive={room:21,at:timeAt(s),speed:14};
    runner.lineV=0;skyState.rain=skyState.submerged=0
   }`)
   drive(kind==='pursuit'?12:17,1)
   drive(8,0)
   const body=playing('street'+bed)[0]
   assert(body&&body.loop&&pan(body)>.51,kind)
   assert(!alerts().length&&run('entities.hazards[0].beep===undefined'),kind+' off-lane or out of range')
   drive(6,1)
   if(!alarm){assert(!alerts().length&&run('entities.hazards[0].beep===undefined'));continue}
   const call=alerts()[0]
   assert(call&&!call.loop&&label(call)==='streetWarn'+alarm)
   const pitch=call.playbackRate.value
   drive(-9,0)
   assert(alerts().length===1&&alerts()[0]===call&&call.playbackRate.value<pitch,kind+' Doppler')
   run('pause()');assert(!playing().length)
   run('unpause();audio.update()')
   assert(alerts()[0]?.offset>0,kind+' resumed at attack')
   drive(-44,0);assert(!alerts().length)
  }
  // An emergency vehicle can be struck between trafficTick and
  // audio.update. Its single stamped warning must outlive the row.
  run(`{
   ready();play();D=courseAt(0).city+300;time=elapsed=timeAt(D);speed=speedAt(D);
   entities.tokens=[];runner.shield=true;
   const h={s:D+.15,l:0,id:7,type:0,street:'engine',variant:3};
   h.drive={room:21,at:timeAt(h.s),speed:14};entities.hazards=[h];weather(D);
   trafficTick();detect();
   if(!h.hit)throw Error('Expected emergency contact');
   audio.update()
  }`)
  const emergency=alerts()[0]
  assert(emergency&&label(emergency)==='streetWarnFire')
  run('entities.hazards=[];D+=21;elapsed+=.155;audio.update()')
  assert.equal(alerts()[0],emergency)
  run('D+=69;elapsed+=.57;audio.update()')
  assert(!alerts().length)
  // At fourth-tour speed a single slow frame can cross the entire
  // warning window, consume Aura and cull the row before audio.update.
  const latePass=run(`state=>{
   ready(9);play();
   let tr=courseAt(0);
   for(let i=0;i<3;i++)tr=courseAt(tr.finish);
   entities.hazards=[];generate(section(tr.city));
   const h=entities.hazards.find(h=>h.street==='pursuit'&&h.drive);
   entities.hazards=[h];entities.tokens=[];runState.through=tr.finish;
   runner.x=runner.lineX=runner.from=h.l*LANE;runner.target=h.l;
   const approach=gap=>{D=h.s-gap;time=elapsed=timeAt(D);speed=speedAt(D);trackY=height(D);weather(D)};
   if(state==='fail'){approach(143);recordFrame(true)}
   approach(13);runner.shield=state!=='fail';
   if(state==='mute')choose('audio');
   audio.update();
   const dt=.079,n=Math.ceil(dt*max(120,speed/.61));
   for(let j=0;j<n;j++)tick(dt/n);
   if(h.beep===undefined||state!=='fail'&&(!h.hit||entities.hazards.includes(h)))throw Error('Late warning setup');
   audio.update();audio.update()
  }`)
  latePass('play')
  assert.equal(alerts().length,1,'Culled pursuit lost its siren')
  assert(label(alerts()[0])==='streetWarnPatrol'&&alerts()[0].offset>0,'Culled siren lost its place')
  run('pause()');assert(!alerts().length)
  run('unpause();audio.update()')
  assert(!alerts().length,'Stale siren after pause')
  latePass('mute');assert(!alerts().length)
  run('choose("audio");audio.update()')
  assert(!alerts().length,'Muted pass leaked after unmute')
  latePass('fail')
  assert(run('canRewind()')&&!alerts().length,'Siren continued into a failure')
  run('rewindRun();rewindTick(rewindDuration);audio.update()')
  assert(!alerts().length&&run('entities.hazards[0].beep===undefined'),'Rewound siren replayed early')
  drive(6,run('entities.hazards[0].l'))
  assert.equal(alerts().length,1,'Restored actor did not warn on its next approach')
  run('D+=3;time=elapsed=timeAt(D);choose("audio");audio.update()')
  assert(!alerts().length,'Live siren survived mute')
  run('choose("audio");audio.update();trafficTick();audio.update()')
  assert(alerts().length===1&&alerts()[0].offset>0,'Live siren restarted on unmute')
  assert.equal(streetSources.length,prior,'Duplicate car horn')
  assert(run("!isCityScenario({street:'tram',id:7,chapter:0})&&signalFor({street:'bus',id:7,drive:{},type:0})==='horn'"))
  run('finish();ready()')
  console.log('High Street workers and parked crews, three gated warnings, cruiser spacing, Doppler and resume passed.')
 }
 {
  run(`muted=false;runState.expedition=false;ready(8);play();entities.hazards=[];entities.tokens=[];skyState.submerged=0;
    D=courseAt(0).circuit+7;time=elapsed=timeAt(D);speed=speedAt(D);weather(D);
    audio.fx('gridGreen');audio.update()`)
  const hero=playing('kart27')[0],idle=hero.playbackRate.value
  run("time=elapsed+=.6;audio.update()")
  assert(hero.playbackRate.value>1.34*idle&&!playing('road').length&&!playing('motor').length)
  run("D=courseAt(0).circuit+540;time=elapsed=timeAt(D);speed=speedAt(D);weather(D);skyState.rain=0")
  const tones=new Set(),prior=streetSources.length
  for(let i=0;i<8;i++){
   const number=run('kartTeams['+i+'].number'),side=i%2?1:-1
   run(`D=courseAt(0).circuit+540;time=elapsed=timeAt(D);
    entities.hazards=[{id:6,type:0,l:${side},variant:${i},s:D+37,race:{pace:.54,grid:D-200}}];
    trafficTick();audio.update()`)
   const src=playing('kart'+number)[0],far=level(src),coming=src.playbackRate.value
   tones.add(src.buffer)
   run("D+=37;time=elapsed=timeAt(D);trafficTick();audio.update()")
   assert(level(src)>far*1.6&&pan(src)*side>.78&&!src.stopped)
   run("D+=32;time=elapsed=timeAt(D);audio.update()")
   assert(coming>src.playbackRate.value&&playing().length<=8,'Kart Doppler '+number)
  }
  assert.equal(tones.size,8)
  assert.equal(streetSources.length,prior,'Adjacent kart should never issue a warning')
  run(`entities.hazards=[];D=courseAt(0).city-35;time=elapsed=timeAt(D);audio.update();
   audio.fx('raceFinish',9);time=elapsed+=.3;audio.update()`)
  const stands=()=>playing('grandstand').reduce((sum,s)=>sum+level(s),0)
  const tail=stands()
  run("audio.fx('raceFinish',1);time=elapsed+=.3;audio.update()")
  assert(tail>.09&&stands()>tail*1.23)
  run("pause()");assert(!playing().length)
  run("unpause();audio.update()");assert(stands()>tail)
  run("D=courseAt(0).city+220;time=elapsed+=4;audio.update()")
  assert(!stands()&&!playing('kart27').length)
  run(`{
   const c=courseAt(courseAt(0).finish+1);
   D=c.circuit-.19*speedAt(c.circuit);time=elapsed=timeAt(D);
   speed=speedAt(D);weather(D);audio.update()
  }`)
  assert(playing('kart27')[0].playbackRate.value<1,'Next grid inherited top gear')
  run("D=courseAt(D).circuit+.25;speed=speedAt(D);time=elapsed=timeAt(D);audio.update()")
  assert(playing('kart27')[0].playbackRate.value<1,'One-frame surge before green')
  run(`muted=true;audio.volume();D+=1;time=elapsed=timeAt(D);
   audio.fx('gridGreen');muted=false;audio.volume();audio.update()`)
  assert(playing('kart27')[0].playbackRate.value<1,'Unmuting inherited top gear')
  run("time=elapsed+=.67;audio.update()")
  assert(playing('kart27')[0].playbackRate.value>1.09,'Missed green while muted')
  run("finish();ready()")
 }
 // Listen at the actual source, then seek beyond the level change.
 // Relay snaps and rocks are one-shots. Surface wakes replace the
 // underwater bubbles until the sea scooter submerges.
 for(const [slot,expected] of [[-9,'relay'],[11,'relay'],[10,'talus'],[2,'torrent'],
   [4,'scour'],[5,'scour'],[6,'fumarole'],[8,'scour']]){
  run(`{
   runState.expedition=${slot>0};ready();play();D=courseAt(0).edges[${Math.abs(slot)}]+11;
   speed=speedAt(D);extend();entities.hazards=[];entities.tokens=[];
   const sec=section(D),f=line.forks.get(sec.start);
   const mark=f.event[1].s;
   D=f.feeder??(sec.index===11?frontierEvent.switchStation(f.event[0]):
    sec.index===8?frontierEvent.rockStation(f.event[1]):mark);
   if(sec.index===4)D=sec.start+80*floor((D-sec.start)/80)+37;
   // The listener is directly beside the source. Both short sounds
   // must still be in progress and play from their current offset.
   time=elapsed=timeAt(D);speed=speedAt(D);trackY=height(D);
   f.fx=1;weather(D);audio.update()
  }`)
  const cue=playing(expected).sort((a,b)=>level(b)-level(a))[0];
  assert(cue&&level(cue)>.046,'Missing '+expected+' in ride '+slot+' '+playing().map(q=>label(q)+' '+level(q)))
  if(slot===2)assert(pan(cue)>.64&&level(cue)>.109,'Wrong outlet bank')
  if(slot===2||slot===4)assert(playing('bowWave').length&&!playing('water').length)
  if(expected==='talus'||expected==='relay'){
   assert(!cue.loop&&cue.offset>=0&&cue.offset<names[expected])
   assert((expected==='relay'?1:-1)*pan(cue)>.55,expected+' bearing '+pan(cue)+' on '+slot)
   run('pause();unpause();audio.update()')
   assert(cue.stopped&&Math.abs(playing(expected)[0].offset-cue.offset)<.001)
  }
  run('finish();runState.expedition=false;ready()')
 }
 // Sample the true air-traffic passes. A rescue helicopter stays
 // to the right and recedes. The air show splits across the stereo field.
 for(const slot of [-1,7,1]){
  const station=run(`(()=>{
   runState.expedition=${slot>=0};ready();play();
   D=courseAt(0).edges[${slot<0?1:slot}]+5;speed=speedAt(D);extend();
   entities.hazards=[];const sec=section(D),f=line.forks.get(sec.start);f.fx=1;
   if(!runState.expedition)return sec.start+valleyStation(3,sec.len);
   const mark=f.event[1];
   return sec.index===7?frontierEvent.liftStation(mark,.42):mark.s+29
  })()`)
  const listen=d=>run(`D=${station+d};trackY=height(D);speed=speedAt(D);
   time=elapsed=timeAt(D);weather(D);audio.update()`)
  listen(-31)
  if(slot===1){
   listen(0)
   const formation=playing('prop');
   assert.equal(formation.length,3)
   assert(Math.min(...formation.map(pan))<-.25&&Math.max(...formation.map(pan))>.53)
   assert(!playing('rotor').length)
  }else{
   const v=playing('rotor')[0],approach=v.playbackRate.value;
   listen(0)
   assert(level(v)>.099&&pan(v)>.53&&!playing('prop').length,'Rescue at '+slot)
   listen(21)
   assert(!v.stopped&&approach-v.playbackRate.value>.12,'Rotor did not pass')
  }
  listen(221);assert(!playing('rotor').length&&!playing('prop').length)
  run('finish();runState.expedition=false;ready()')
 }
 console.log('Verified ambient levels, adjacent passes, rain, creature strokes, whale continuity, rescue aircraft, voice cap, warning priority, pause and mute.')
}

