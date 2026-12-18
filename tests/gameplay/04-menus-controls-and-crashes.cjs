let now=0,frame=()=>{queue.shift()(now+=16.667)},key=code=>event.keydown({code,target:{tagName:'BODY'},preventDefault(){}}),click=n=>pressed[n].onclick({stopPropagation(){}}),expect=(s,n)=>assert.equal(run(s),n,s),advance=t=>run('for(let n=0;n<'+t+'*120;n++)tick(1/120)')
frame();expect('uiState.mode','home');
for(const id of ['coast','frontier','log','play'])assert(run('hot.has("'+id+'")'));
assert(!run('hot.has("rides")'));
key('ArrowRight');frame();expect('runState.expedition',true);expect('uiState.mode','home');
click('COAST RUN');frame();expect('runState.expedition',false);expect('uiState.mode','home');
const typeDev=(word,gap)=>[...word].forEach((c,i)=>event.keydown({
 code:'Key'+c,key:c.toLowerCase(),timeStamp:i*gap,target:{tagName:'BODY'},preventDefault(){}}))
typeDev('DEVMODE',834);expect('uiState.mode','home');expect('muted',false);
typeDev('DEVXMODE',333);expect('uiState.mode','home');
const muteBefore=run('muted');
typeDev('DEVMODE',833);frame();expect('uiState.mode','dev');expect('muted',muteBefore);
click('BROWSE RIDES');frame();expect('uiState.mode','rides');key('Escape');expect('uiState.mode','dev');
typeDev('DEVMODE',500);frame();expect('uiState.mode','home');
if(run('muted'))key('KeyM');
key("KeyF");expect("uiState.showFPS",true);click("How to play");frame();expect("uiState.mode","help");click("GOT IT");frame()
expect("uiState.mode","home");click("Mute");frame();expect("muted",true);click("Unmute");frame()
advance(1.25);let t=run('time')
click("PLAY");frame();assert(run('time')>t);expect('uiState.mode','play')
key("ArrowRight");advance(.26);expect('runner.x',2.85);key("KeyA");advance(.26);expect('runner.x',0)
event.pointerdown({isPrimary:true,pointerId:1,clientX:60,clientY:50});event.pointermove({isPrimary:true,clientX:120,clientY:50});advance(.26);expect('runner.x',2.85)
key("ArrowLeft");advance(.26);expect("runner.x",0);key("ArrowUp");advance(.3);assert(run('runner.jump')>.65);key("ArrowDown");advance(.33);assert(run('runner.low')>.8)
frame();click("Pause");frame();let d=run('D');advance(1);expect('D',d);expect("uiState.mode","pause");click("RESUME");frame();expect("uiState.mode","play")
advance(5);frame();expect("uiState.mode","over");assert(Number(storage["wildshift.best"])>50);click("TRY AGAIN");frame();expect('runState.score',0);expect("uiState.mode","play");event.blur();frame();expect("uiState.mode","pause");click("Main menu");frame();expect("uiState.mode","home")
key("Space");advance(1);expect("uiState.mode","play");key("Escape");frame();expect("uiState.mode","pause");key("Escape");expect("uiState.mode","play")
run('runner.shield=true');advance(4);expect('runner.shield',false);expect("uiState.mode","play");frame()
for(let i of run('courseAt(0).edges.slice(1,-1).map(s=>s+175)')){run('D='+i+';extend()');frame()}
for(let line of ['play();entities.hazards=[{s:34,l:0,id:0,type:2}];runner.low=.7;detect()','play();entities.hazards=[{s:34,l:0,id:0,type:1}];runner.jump=.9;detect()']){run(line);expect("uiState.mode","play")}
console.log('Offline HTML loaded. Keyboard, pointer swipe, guidance, mute, play, pause/resume, jump and low clearance, shield, collision, retry and best storage passed.',samples,'audio sources started.')

// The running slide plants one foot even while the stride clock advances.
// Both an immediate jump and a second slide must launch from that foot.
run(`{
 for(const cmd of ['up','down']){
  ready();play();action('down');const held=runner.lead;
  for(let i=0;i<120;i++){
   tick(1/120);
   if(runner.duckPhase>.1&&cos(runner.stride)*held<0&&
      (cmd==='up'?runner.low>.78:!runner.crouch))break
  }
  if(!runner.duckPhase||cos(runner.stride)*held>=0)throw Error('Slide test setup');
  action(cmd);
  if(runner.lead!==held)throw Error('Foot switched on '+cmd+' during a slide')
 }
 ready()
}`);

// A fast turn back and an early Down change the game input on this
// tick. Keep the load on the rider and the trim of the bow continuous.
run(`{
 const stepN=n=>{for(let i=0;i<n;i++)tick(1/240)};
 for(const wild of [false,true]){
  runState.expedition=wild;
  for(let i=0;i<rideList().length;i++){
   ready(i);play();entities.hazards=[];entities.tokens=[];stepN(571);
   action('right');stepN(31);
   const r=runner.ride,load=r.effort,bank=r.bank;
   action('left');stepN(1);
   if(wild&&(!(load>.1)||abs(r.effort-load)>.12||abs(r.bank-bank)>.12))
    throw Error('Lost steering load on reversal '+i);
   stepN(120);action('up');stepN(43);
   const trim=bowAngle(runner);
   action('down');stepN(1);
   if(!(runner.airTime>.5&&abs(bowAngle(runner)-trim)<.035))
    throw Error('Pitch snapped on dive '+i);
   stepN(78);
   if(r.diveAt||runner.airTime)throw Error('Stale dive '+i)
  }
 }
 runState.expedition=false;ready()
}`);

// The impact clip and the rig use the ride's permanent ID, including
// Frontier rides which share their handling with other vehicles.
{
 const seen=new Set(),prior=run('muted')
 for(const wild of [0,1])for(let i=0;i<(wild?12:10);i++){
  const id=run(`(()=>{
   muted=false;runState.expedition=!!${wild};ready(${i});play();entities.hazards=[];entities.tokens=[];
   for(let j=0;j<310;j++)tick(1/120);
   const s=section(D),origin=D,clock=time;
   finish();
   for(const dt of [.084,.32,.41,.42,.239]){
    tick(dt);frame(1/60);
    if(uiState.mode!=='fall'||D!==origin||time!==clock||M!==identity||
       !Object.values(tumbleContact).every(Number.isFinite))throw Error('Impact state');
   }
   if(!s.wild&&s.id===2&&tumbleContact.z> -1.85)throw Error('Snowman left its shadow');
   return s.wild?10+s.index:s.id
  })()`)
  const take=impacts.at(-1)
  assert(take&&!take.stopped&&take.buffer===run('cueBank.get("fall'+id+'")'))
  const pcm=take.buffer.getChannelData(0)
  assert(pcm.every(Number.isFinite)&&!pcm[0]&&!pcm.at(-1)&&Math.max(...pcm)>.11)
  seen.add(Buffer.from(pcm.buffer).toString('base64'))
  if(i%3===0)run('rewindRun();tick(.084);frame(1/60)')
  else if(i%3===1)run('choose("audio")')
  else{key('Space');expect('uiState.mode','over')}
  assert(take.stopped)
 }
 assert.equal(seen.size,22)
 run('runState.expedition=false;muted='+prior+';saveValue("mute",muted?1:0);ready()')
}
console.log('Checked 22 wipeouts, contact shadows, distinct clips and mid-impact rewind, mute and skip.')

// Spend charges both during the fall and on the results screen. A replay
// of the same stretch must be worth exactly the same number of coins.
{
 const timer=()=>run('[elapsed,runState.score,D]');
 run("ready();play()");advance(3.15);expect('uiState.mode','fall');frame();
 const [end,points,stop]=timer();
 assert(points>0);assert(run("hot.has('rewind')"));
 key("KeyR");expect('uiState.mode','rewind');expect('reel.left',1);
 advance(.336);frame();const r=timer();assert(r[2]<stop);
 event.blur();advance(.35);assert.deepEqual(timer(),r);
 const bank=run('cam.roll');
 for(let i=0;i<4;i++)frame();
 assert.equal(run('cam.roll'),bank,'Camera turning during a paused rewind');
 key("KeyP");
 advance(.94);frame();expect('uiState.mode','play');
 assert(run('runState.score')<points&&Math.abs(run('elapsed')-end+2)<.12);
 advance(4);frame();expect('uiState.mode','over');expect('runState.score',points);
 click('Rewind two seconds, 1 remaining');expect('uiState.mode','rewind');
 advance(1.32);expect('uiState.mode','play');expect('reel.left',0);
 advance(4);frame();expect('uiState.mode','over');expect('runState.score',points);
 key("KeyR");expect('uiState.mode','over');assert(!run("hot.has('rewind')"));
 click("TRY AGAIN");expect('reel.left',2);advance(3.1);key("KeyR");
 advance(1.02);key("ArrowRight");advance(.64);
 expect('runner.target',1);expect('runner.x',2.85);
 advance(1.98);expect('uiState.mode','play');run('ready()')
}
run(`{
 const steps=n=>{for(let j=0;j<n;j++)tick(1/120)};
 // The history crosses a real equipment handoff in every developer ride.
 for(const wild of [false,true]){
  runState.expedition=wild;
  for(let i=0;i<rideList().length;i++){
   ready(i);play();entities.hazards=[];line.charge=boostCost;fireBoost();
   line.chain=3;line.flow=6;
   steps(259);
   const boundary=courseAt(0).edges[i];
   if(i&&D<=boundary)throw Error('Failed to enter ride');
   finish();
   if(reel.frames.length>121||reel.stop<0)throw Error('Bad history length');
   const q=reel.frames[reel.stop],start=q.D,points=q.score,gain=q.route.surge;
   rewindRun();tick(.41);frame(1/60);const past=D;
   tick(.45);frame(1/60);
   if(!(D<past&&D>start&&rewindPower()>.05))throw Error('Rewind did not travel');
   tick(.5);
   if(uiState.mode!=='play'||D!==start||!runner.ride||reel.left!==1||runState.score!==points||
      line.surge!==gain||gain<=0||line.flow<=0||runState.practice.slot!==i||
      Math.abs(runState.through-q.through)>.001||i&&D>=boundary)throw Error('Partial restore '+i);
   steps(290);if(uiState.mode!=='play'||i&&D<=boundary)throw Error('Cannot resume transfer '+i)
  }
 }
 runState.expedition=false;ready();play();
 // Rewind across a side-route choice, a collected ramp token and a
 // previously paid near miss. Replaying them must not earn both outcomes.
 const f=line.forks.get(0),h=entities.hazards[1],before=journal.duels,stamps=journal.stamps;
 entities.hazards=[h];entities.tokens=[{s:D+24,l:0,y:1.04,collected:false,line:{count:16}}];
 const coin=entities.tokens[0],air=f.kickers?.[0]?.coins[0];
 steps(35);const a=runState.score;
 f.choice=1;f.stamp=true;f.idx=2;h.hit=h.paid=true;h.call=elapsed;
 if(air)air.collected=true;
 journal.duels++;journal.stamps|=1;storeJournal();steps(224);
 if(coin.line.count!==17||runState.score!==a+11)throw Error('Rewind bonus setup');
 finish();rewindRun();tick(1.5);
 const old=line.forks.get(0);
 if(old.choice||old.stamp||old.idx||entities.hazards[0].hit||entities.hazards[0].paid||
    entities.hazards[0].call!==undefined||coin.line.count!==16||coin.collected||
    journal.duels!==before||journal.stamps!==stamps||runState.score!==a||
    old.kickers?.[0]?.coins[0].collected)throw Error('Award rollback');
 steps(190);
 if(runState.score!==a+11||coin.line.count!==17)throw Error('Double-counted transfer');
 ready()
}`)
console.log('Verified limited saves, pause, touch, keyboard, buffered recovery, reward rollback and boosted reversals for 22 rides.')

