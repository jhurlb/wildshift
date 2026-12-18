// Run with real input commands at two time-step rates. Flow and pauses
// keep their wall-clock durations and the baseline speed never resets.
{
 const distances=[];
 for(const rate of [90,240]){
  run("play();entities.hazards=[];entities.tokens=[];elapsed=1;time=1;D=positionAt(1);speed=speedAt(D)")
  key('ShiftLeft');expect('line.surge',0)
  run('for(let n=0;n<boostCost;n++)takeCoin()');frame()
  expect('line.charge',run('boostCost'))
  if(rate===90)key('ShiftRight')
  else click('Activate three second speed boost')
  expect('line.charge',0)
  const begin=run("({s:D,t:elapsed,score:runState.score})")
  run("line.flow=7;takeCoin();chargeBoost(100);action('boost')")
  expect('runState.score',begin.score+3);expect('line.charge',0)
  run('pause();tick(.4);unpause()');expect('line.surge',3)
  run('for(let n=0;n<'+3*rate+';n++)tick(1/'+rate+')')
  expect('line.surge',0);expect('line.stream.length',0)
  assert(run("Math.abs(speed-(startSpeed+acceleration*elapsed))<1e-8&&Math.abs(line.flow-4)<1e-6"))
  const delta=run('D-positionAt(elapsed)')
  assert(delta>12&&delta<14)
  distances.push(delta)
 }
 assert(Math.abs(distances[1]-distances[0])<.003)
 run("play();line.charge=boostCost;action('boost');entities.hazards=[{s:D,l:0,type:0,id:0}];detect()")
 expect("uiState.mode","fall");expect("line.surge",0)
 run("play()");expect("line.charge",0)
 console.log('Boost timing, extra distance, pause, collision, charge, touch button and Shift passed.')
}
// An active Boost carries its camera across each transfer with no
// extra roll or pitch, even on a steep grade and at lap boundaries.
run(`{
 const profiles=new Set(),slope=-.47;
 function lens(d,thrust,portrait){
  D=d;line.thrust=thrust;Object.assign(cam,{y:0,z:0,fov:0,pitch:0,roll:0});
  boostCamera(section(D),slope,portrait);
  if(cam.pitch||cam.roll||abs(cam.y-(.4-slope)*cam.z)>1e-8)throw Error('Boost moved horizon');
  return [cam.z,cam.fov]
 }
 for(runState.expedition of [false,true]){
  ready();
  for(const edge of courseAt(0).edges.slice(1)){
   const sec=section(edge-.1);
   profiles.add(scorePart(sec));
   for(const portrait of [0,1]){
    let back=-1,width=-1;
    for(let j=0;j<=10;j++){
     const [z,f]=lens((sec.start+edge)/2,j/10,portrait);
     if(!(z>back&&f>width&&f<=.12&&z<=.4))throw Error('Reversing Boost');
     back=z;width=f
    }
    const before=lens(edge-.0001,.49,portrait),after=lens(edge+.0001,.49,portrait);
    if(before.some((n,i)=>abs(n-after[i])>1e-5))throw Error('Boost cut at '+edge)
   }
  }
 }
 if(profiles.size!==22)throw Error('Missing Boost ride');
 runState.expedition=false;ready()
}`)
// A rare Boost ring replaces a grounded coin in an already safe lane. No
// extra RNG calls, hazard edits, trial coins or overlapping rewards.
run(`{
 const must=(ok,why)=>{if(!ok)throw Error(why)};
 for(const tour of [false,true]){
  runState.expedition=tour;ready();play();
  const rides=new Set();
  let seen=0,stage=0;
  for(let round=0,edge=0;round<11;round++){
   const track=courseAt(edge);
   for(const start of track.edges.slice(0,-1)){
    const sec=section(start);
    entities.hazards=[];entities.tokens=[];line.forks.clear();generate(sec);
    const f=line.forks.get(start),items=entities.tokens.filter(o=>o.boost);
    const expected=[0,2,5,8].includes(stage++%11);
    must(items.length===+expected,'Boost ring count '+tour+' '+start+' / '+items.length);
    if(!items.length)continue;
    seen++;rides.add(sec.wild?sec.index:sec.id);
    const b=items[0],s=b.s,l=b.l;
    must(!b.ring&&!b.line&&f.rows.some(r=>r.l===l&&r.s===s),'Boost ring off route');
    must(!entities.hazards.some(o=>o.s===s&&o.l===l),'Blocked Boost ring');
    must(entities.tokens.every(o=>o===b||o.l!==l||abs(s-o.s)>1.5*max(2.7,speedAt(s)*.079)),'Crowded Boost ring');
    for(const q of [f.gate,f.mid,f.skill,...f.event,...(f.kickers||[]),...entities.tokens.filter(o=>o.ring)])
     must(abs(timeAt(q.s)-timeAt(s))>=.58,'Stacked objectives');
   }
   edge=track.finish
  }
  must(seen===rides.size*4&&rides.size===(tour?12:10),'Skipped ride');
 }
 runState.expedition=false;ready();play();entities.hazards=[];
 const b=entities.tokens.find(o=>o.boost);entities.tokens=[b];D=b.s;time=elapsed=timeAt(D);
 runner.x=(b.l?0:1)*LANE;line.charge=19;detect();
 must(!b.collected&&line.charge===19,'Remote Boost ring');
 runner.x=b.l*LANE;recordFrame(true);detect();detect();
 must(b.collected&&line.charge===boostCost&&line.reserve===19&&!line.surge&&!runState.score,'Boost ring bank');
 must(runState.noteTime>0&&runState.note===boostNotice.ready,'Missing pickup notice');
 action('boost');
 must(!runState.noteTime,'Ready notice survived activation');
 must(line.charge===19&&line.surge===boostSeconds&&!line.reserve,'Lost partial charge');
 restoreFrame(reel.frames.at(-1));
 must(!b.collected&&line.charge===19&&!line.reserve&&!line.surge,'Rewound Boost ring state');
 line.charge=boostCost;detect();detect();
 must(line.reserve===boostCost&&!runState.score,'Full bank');
 must(runState.noteTime>0&&runState.note===boostNotice.pair,'Missing second Boost notice');
 bankBoost();must(runState.score===15,'Full bank overflow');
 fireBoost();boostStep(1);fireBoost();
 must(runState.noteTime>0&&runState.note==='+15 COINS','Activation hid an unrelated award');
 must(line.surge===boostSeconds-1&&line.charge===boostCost&&!line.reserve,'Boost stacked mid-surge');
 boostStep(2);fireBoost();boostStep(.5);bankBoost();fireBoost();
 must(line.surge===boostSeconds-.5&&line.charge===boostCost,'Boost ring during sprint');
 must(runState.noteTime>0&&runState.note===boostNotice.queued,'Missing banked Boost notice');
 boostStep(2.5);action('boost');
 must(!runState.noteTime,'Banked notice survived activation');
 must(line.surge===boostSeconds&&!line.charge&&!line.reserve,'Queued Boost ring');
 ready()
}`)
console.log('Verified all 22 Boost ring sites across 11 laps, collection, saved charge, double Boost, active Boost and rewind.')
// A transfer changes only the material. Pauses and rewinds resume the
// pull at the original offset without restarting the pressure attack.
{
 const pcms=new Set
 for(let id=0;id<22;id++){
  boostVoices.length=0
  run(`{
   runState.expedition=${id>=10};const slot=runState.expedition?frontierOrder.indexOf(${id-10}):order.indexOf(${id});
   ready(slot);play();D=courseAt(0).edges[slot]+126;time=elapsed=timeAt(D);
   entities.hazards=[];entities.tokens=[];line.charge=boostCost;fireBoost();audio.update()
  }`)
  const [pulse,drive]=boostVoices
  assert.equal(boostVoices.length,2)
  assert.equal(pulse.buffer,run("cueBank.get('surge')"))
  assert.equal(drive.buffer,run("cueBank.get('drive"+id+"')"))
  const data=drive.buffer.getChannelData(0)
  assert(data[0]===0&&data.at(-1)===0&&data.every(x=>Math.abs(x)<.8))
  pcms.add(data.slice(312,318).join())
  run("elapsed+=.86;pause();unpause();audio.update()")
  assert(pulse.stopped&&drive.stopped&&boostVoices.length===4)
  const prior=boostVoices[3]
  assert(prior.buffer===drive.buffer&&Math.abs(prior.offset-.86)<1e-6)
  run("D=section(D).finish+1;elapsed+=.52;audio.update()")
  const next=boostVoices.at(-1)
  assert(prior.stopped&&boostVoices.length===5&&Math.abs(next.offset-1.38)<1e-6)
  assert.equal(next.buffer,run("cueBank.get('drive'+scorePart(section(D)))"))
  run("choose('audio');audio.update()")
  assert(next.stopped&&boostVoices.length===5)
  run("choose('audio');audio.update();audio.fx('surge',.72)")
  assert(boostVoices.length===9&&boostVoices[6].stopped&&Math.abs(boostVoices.at(-1).offset-.72)<1e-6)
  run('cutBoost()')
  assert(boostVoices.every(s=>s.stopped))
 }
 assert.equal(pcms.size,22)
 run('runState.expedition=false;ready();play()')
 console.log('Boost material, phase, mute, pause, transfer, restore and cut verified across all 22 rides.')
}
// The two exhausts remain in the chassis frame under steering, aerial
// correction and pitch. The next ride cannot inherit either hot spot.
run(`{
 const saveDraw=draw;
 let jetsSeen=0,fireballs=0;
 draw=(o,x,y,z,w,h,d,c,g)=>{
  if(o!==exhaustPlume)return;
  const p=pointInFrame(M,[x,y,z]);
  const s=exhaustLight;
  if(Math.min(...[s.left,s.right].map(q=>Math.hypot(...q.map((v,i)=>p[i]-v))))>.01)throw Error('Detached exhaust');
  fireballs++
 };
 runState.expedition=false;ready(8);play();
 const sec=section(courseAt(0).circuit);
 D=sec.start+sec.len*.23;time=elapsed=timeAt(D);speed=speedAt(D);runner.age=1;
 extend();entities.tokens=[];entities.hazards=[];line.charge=boostCost;action('boost');
 const hits=new Set(),initial=M,depth=layer,fade=occlusion;
 for(let j=0;j<360;j++){
  if(j===23)action('right');
  if(j===43)action('trick');
  if(j===81)action('left');
  tick(1/120);trackY=height(D);
  const o=posture(D);avatar(runner,o);boostWake(o);
  if(exhaustLight.power>0){
   if(!o.boostGear?.kart)throw Error('Unseated kart thrust');
   for(const a of signs){
    const v=pointInFrame(o.boostGear.kart,kartOutlet(a));
    const q=exhaustLight[a<0?'left':'right'];
    if(v.some((x,i)=>Math.abs(x-q[i])>1e-6))throw Error('Bad exhaust light mount')
   }
   jetsSeen++;
   for(const at of kartSpits)if(Math.abs(at-(boostSeconds-line.surge))<.016&&exhaustLight.power>.7)hits.add(at)
  }
  if(M!==initial||occlusion!==fade||layer!==depth)throw Error('Leaked boost draw state')
 }
 if(exhaustLight.power||jetsSeen<330||fireballs!==jetsSeen*10||hits.size!==5)throw Error('Incomplete kart boost');
 draw=saveDraw;ready()
}`)
console.log('Checked five synchronized exhaust bursts, chassis mounts and shutoff.')
// The snow, heel and wheel contacts must stay on the surface. A long
// frame can travel farther than the entire visible tail on lap three.
run(`{
 const keep=draw,leg=solveLeg,saveM=M,depth=layer,fade=occlusion;
 let emitting=false,marks=0;
 draw=(o,x,y,z,w,h,d)=>{
  if(!emitting||occlusion>=1)return;
  if(![x,y,z,w,h,d,occlusion,...M].every(Number.isFinite))throw Error('Invalid boost geometry');
  marks++
 };
 solveLeg=(m,o,a,track,p)=>{
  const r=leg(m,o,a,track,p);
  if(m.gear.boost?.feet&&m.gear.boost[a]!==r.shoe.sole)throw Error('Detached heel');
  return r
 };
 runState.expedition=false;
 const third=courseAt(courseAt(0).finish).finish;
 for(const start of [0,third])for(const id of [0,1,2,7]){
  ready();play();
  const sec=section(courseAt(start).edges[order.indexOf(id)]);
  D=sec.start+sec.len*.24;elapsed=time=timeAt(D);speed=speedAt(D);
  runner.age=1;runState.through=sec.start;line.forks.clear();extend();entities.tokens=[];entities.hazards=[];
  line.forks.get(sec.start).kickers=[];line.charge=boostCost;fireBoost();
  let visible=0;
  for(let j=0;j<32;j++){
   if(j===11)action('right');
   if(j===24)action('up');
   const n=Math.ceil(max(120,speed/.61)*(1+boostGain)/30);
   for(let k=0;k<n;k++)tick(1/(30*n));
   const o=posture(D);trackY=height(D);camera(o);avatar(runner,o);
   marks=0;emitting=true;boostWake(o);emitting=false;drawTrails();
   if(j>=8&&j<24&&marks>0)visible++;
   if(id!==1&&runner.jump>.2&&marks)throw Error('Airborne surface wake');
   if(M!==saveM||occlusion!==fade||layer!==depth||line.stream.length>43)throw Error('Boost state leak')
  }
  if(visible<10)throw Error('Missing contact wake '+id+' at '+start)
 }
 draw=keep;solveLeg=leg;ready()
}`)
console.log('Verified loaded Boost contacts, takeoff and third-lap trail sampling at 30 Hz.')
// Measure the actual rear contact patches through a countersteered turn.
run(`{
 runState.expedition=false;ready();play();
 D=courseAt(D).pier+95;runner.x=-.78;runner.low=.73;line.surge=2;
 const r=runner.ride,submit=rod;
 let count=0;
 for(const a of signs)for(const b of signs){
  r.yaw=.38*a;r.steer=.83*b;
  line.stream.length=0;traceBoost(posture(D));
  const q=line.stream[0];
  rod=(from,to,w)=>{
   if(w!==.161||M[11]<0)return;
   const dir=Math.sign(from[0]),p=pointInFrame(M,mixPoint(from,to,.5));
   if(abs(p[0]-q.x-dir*q.dx)>1e-6||abs(p[2]-q.rear+dir*q.ds)>1e-6)throw Error('Detached Boost trail');
   count++
  };
  at(runner.x,0,0,0,r.yaw+.155*runner.low,0,()=>skateDeck(r,{}))
 }
 rod=submit;
 if(count!==8)throw Error('Missing rear wheel');
 ready()
}`)
