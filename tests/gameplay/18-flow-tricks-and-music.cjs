// New mechanics use the same input queue, collision system and clock as
// the main game. Keep these after the original five-lap regression run.
run(`{
 const advance=n=>{for(let j=0;j<n;j++)tick(1/120)};
 const must=(ok,s)=>{if(!ok)throw Error(s+' at '+D)};
 play();muted=true;entities.hazards=[];entities.tokens=[];
 for(let j=0;j<3;j++){
  action('up');advance(18);action('up');advance(57);
  must(line.roll&&!line.roll.land,'No aerial trick');
  action('down');advance(38);
  must(line.perfect===j+1,'Landing failed');
 }
 must(line.flow&&line.peak===3,'Chain did not start Flow');
 const before=runState.score;
 spawnCoin(D,0);detect();detect();must(runState.score===before+2,'Pickup multiplier');
 spawnHazard(D,0,0,0,0);runner.shield=true;detect();
 must(uiState.mode==='play'&&!line.flow&&!line.chain,'Shield retained chain');
 play();entities.hazards=[];entities.tokens=[];
 action('trick');advance(31);
 const angle=trickPhase(line.roll);
 action('down');advance(1);
 must(Math.abs(trickPhase(line.roll)-angle)<.08,'Cancel snapped the rider around');
 advance(60);
 must(!line.chain&&!line.roll,'Interrupted trick rewarded');
 // Two distinct taps, one for the landing and one for the next gate.
 // Reversing a queued direction must still produce exactly one move.
 for(const cmd of ['up','down'])for(const boosted of [false,true]){
  play();entities.hazards=[];entities.tokens=[];
  if(boosted){line.charge=boostCost;action('boost')}
  action('trick');
  while(runner.airTime<.599)advance(1);
  action('down');
  must(line.roll.land&&!runner.buffer&&!runner.low,'Lock consumed a second input');
  action(cmd==='up'?'down':'up');action(cmd);
  must(line.roll.land&&runner.buffer===cmd&&!runner.crouch,'Queued move interrupted landing');
  advance(43);
  must(line.perfect===1&&line.roll===null&&!runner.buffer,'Landing lost the lock or replayed a move');
  must(cmd==='up'?runner.jump>.3&&!runner.low:runner.low>.6&&!runner.jump,'Lost queued '+cmd);
  advance(130);
  must(!runner.airTime&&!runner.crouch&&!runner.buffer,'Landing fired twice')
 }
 play();entities.hazards=[];entities.tokens=[];
 spawnHazard(D+1,1,0,0,0);const h=entities.hazards[0];
 runner.x=1.21;D=h.s;detect();
 must(!runState.score&&h.pass,'Close pass paid at the nose');
 D=h.s+obstacleDepth(h)+.15;detect();detect();
 must(line.chain===1&&runState.score===4,'Close pass not paid exactly once');
 play();entities.hazards=[];entities.tokens=[];
 const boundary=courseAt(0).cliff;
 D=boundary-7;time=elapsed=timeAt(D);speed=speedAt(D);extend();
 entities.hazards=[];entities.tokens=[];action('up');advance(42);
 must(line.perfect===1&&line.chain===1,'Missed transfer bonus');
 ready();choose('log');choose('frontier');choose('close');
 must(runState.expedition&&uiState.mode==='home'&&posture(D).index===0,'Tour selection');
 play();advance(13);pause();const t=elapsed;advance(75);
 must(elapsed===t,'Clock ran on pause');unpause();
 for(const boosted of [false,true])for(const alt of [true,false]){
  runState.expedition=alt;ready();play();let uses=0;
  const keys=new Set(),end=courseAt(0).finish;
  let last=null,elapsedFrames=0;
  while(D<end){
   const sec=section(D),f=line.forks.get(sec.start);
   if(boosted&&!line.surge&&line.charge===boostCost){action('boost');uses++}
   must(f&&f.event.length===3&&f.mid.s>f.from&&f.mid.s<f.to,'Missing or unreachable gates');
   if(sec.start!==last){keys.add(f.item);last=sec.start}
   const next=f.rows.find(a=>a.s>D+1.35);
   if(next&&next.s-D<speed*.66&&runner.shift===1&&next.l!==runner.target)
    action(next.l<runner.target?'left':'right');
   for(const q of [f.gate,f.mid]){
    const t=(q.s-D)/speed;
    if(t>.4&&t<.413&&!runner.airTime)action('up')
   }
   if(f.trial===1&&line.trialScore<f.goal){
    must(f.gap>=4.59,'Kite fell behind before the target on '+f.title);
    must(f.goal>=4&&Number.isInteger(f.goal),'Invalid Kite target')
   }
   if(D>f.mid.s+3)must(f.stamp,'Missed compass '+f.title);
   if(D>=f.event[0].s&&D<f.event.at(-1).s){
    if(!alt&&(sec.id===8||sec.id===1))must(!f.incident&&f.fx===0,'Unexpected event on '+f.title);
    else must(f.incident&&f.fx>0,'Missing event on '+f.title);
   }
   if(D>f.event.at(-1).s+3)must(f.won===3,'Unreachable event '+f.incident);
   runner.shield=false;
   tick(1/120);
   must(uiState.mode==='play','No open path on '+f.title);
   if(elapsedFrames++%31===0)weather(D);
   if(elapsedFrames%491===0)frame(1/60);
   must(elapsedFrames<60000,'Tour did not finish')
  }
  must(line.wins===keys.size,'Open coin line missed a Kite target '+line.wins+'/'+keys.size);
  if(boosted)must(uses>10,'Not enough boosts to test the course');
  must(keys.size===(alt?frontierOrder.length:order.length)&&line.stamp===keys.size,'Incorrect stage or compass count')
 }
 must(stampCount()===22&&unlocked()===finishes.length,'Gear progression incomplete');
 choose('log');choose('dye6');choose('frontier');choose('close');play();
 must(journal.coat===6&&line.stamp===0,'Progress lost on retry');
 for(let i=0;i<12;i++){
  const s=frontierCourse(0).edges[i],sec=section(s);
  const end=sec.finish;
  must(sec.index===frontierOrder[i]&&sec.slot===i,'Broken Frontier slot');
  must(sec.prev===frontier[frontierOrder[(i+11)%12]]&&sec.after===section(end).wild,'Wrong transfer');
  must(Math.abs(height(end-.01)-height(end+.01))<.001,'Discontinuous Frontier terrain');
  must(line.forks.get(s)?.item===9+sec.index||s>=runState.through,'Compass ID changed');
  for(let v of [s+122,sec.finish-4,sec.finish+.1,sec.finish+7]){
   D=v;elapsed=time=timeAt(v);speed=speedAt(D);extend();
   const o=posture(D);
   frame(1/60);
   must(M===identity&&!items.some(o=>o.i),'Unbalanced Frontier transforms');
   must(Number.isFinite(height(D)+o.cross+o.hop),'Invalid grade')
  }
 }
 runState.expedition=false;journal.coat=0;ready()
}`)
console.log('Verified Flow, close passes, cancel, landing, transfers, all 22 side routes and compasses with and without boosts, no shields, unlocks and Frontier handoffs.')

// Observe actual clips through the game input, air motion and landing.
run(`{
 const saved=cueBank.get,heard=[],variants=new Set();
 function configureTrickTest(far,slot){
  runState.expedition=far;ready(slot);play();
  const tr=courseAt(0);
  D=mix(tr.edges[slot],tr.edges[slot+1],.126);
  elapsed=time=timeAt(D);speed=speedAt(D);extend();
  entities.hazards=[];entities.tokens=[];heard.length=0
 }
 function advanceTrickAudio(n){while(n--){tick(1/120);audio.update()}}
 try{
  muted=false;audio.volume();
  cueBank.get=function(key){
   if(key.startsWith('move'))heard.push({name:key.slice(4),phase:line.roll?trickClock(line.roll):-1});
   return saved.call(this,key)
  };
  for(const far of [false,true])for(let j=0;j<(far?frontierOrder:order).length;j++){
   configureTrickTest(far,j);
   const sec=section(D);
   action('trick');audio.update();advanceTrickAudio(109);
   const voices=heard.map(h=>h.name);
   if(line.roll||heard.length<3||heard[0].phase!==0||heard.at(-1).phase!==-1||
      voices.filter(k=>k==='air'||k==='wash').length!==1)throw Error('Trick voices '+voices);
   if(sec.id===4){
    const caught=heard.filter(h=>h.name==='deck'&&h.phase>0);
    if(caught.length!==1||caught[0].phase<.745||caught[0].phase>.758)throw Error('Loose deck catch');
   }
   if(sec.id===5&&voices.some(k=>k!=='wash'&&k!=='eddy'))throw Error('Dry sound underwater');
   variants.add(voices.join(' '))
  }
  if(variants.size!==22)throw Error('Repeated ride sounds');
  // A regular jump loads the ride once at each end. The flight rigs
  // never touch ground. Surf and reef use their separate wet cues.
  const hops=['tread/tread sail edge/powder paddle/foam deck/wheels - tyre/tyre wheels/wheels dirt/strut -',
    'tyre/tyre grip/tyre foam/foam paddle/hull foam/foam wheels/tyre strut/strut cloth strut/strut edge/powder blade/blade deck/wheels'];
  for(const far of [false,true]){
   const rides=far?frontierOrder:order;
   for(const [slot,ride] of rides.entries()){
    configureTrickTest(far,slot);action('up');advanceTrickAudio(110);
    const expected=hops[+far].split(' ')[ride];
    if((heard.map(v=>v.name).join('/')||'-')!==expected||heard.some(v=>v.phase>=0))
     throw Error('Unexpected ordinary contact for '+ride+' '+JSON.stringify(heard))
   }
  }
  const park=order.indexOf(4);
  configureTrickTest(false,park);action('trick');advanceTrickAudio(32);action('down');advanceTrickAudio(94);
  if(heard.some(q=>q.name==='deck'&&q.phase>0))throw Error('Catch after abort');
  configureTrickTest(false,park);action('up');advanceTrickAudio(24);action('right');advanceTrickAudio(33);
  pause();unpause();advanceTrickAudio(62);
  if(heard.some(q=>q.name==='ply')||heard.filter(q=>q.name==='grip').length!==1||
      heard.filter(q=>q.name==='deck'&&q.phase>0).length!==1)throw Error('Repeated contact on resume')
 }finally{delete cueBank.get;runState.expedition=false;audio.setLive(false);ready()}
}`)
console.log('Verified 22 trick sounds, deck catch, underwater pressure, ordinary jumps, abort and resume.')

// Watch the live gain targets and source lifetimes. A late gesture can
// start a new game while reward notes are still queued in Web Audio.
{
 run('runState.expedition=false;ready();muted=false;play();audio.volume();entities.hazards=[];entities.tokens=[];audio.update()')
 const bank=run('cueBank')
 const oldPulse=bank.get('pulse')
 try{
  listening=[]
  bank.delete('pulse')
  run("audio.fx('ring')")
  assert.equal(listening.length,4,'Cold Aura pickup missed its notes')
  assert(listening.every(s=>s.buffer===bank.get('pulse')))
  run('pause()')
  assert(listening.every(s=>s.stopped),'Paused reward continued')
  run('unpause()')
  for(const stop of ['pause();unpause()', "choose('audio');choose('audio')", 'audio.setLive(true,true)']){
   listening=[]
   run("audio.fx('flow',5,1,'PERFECT SHIFT')")
   assert(listening.some(s=>s.buffer===bank.get('unison')),'Lost Flow cue on a perfect landing')
   assert(listening.some(s=>s.startTime>.34),'No scheduled answer')
   const phrase=listening.slice()
   run(stop)
   assert(phrase.every(s=>s.stopped),'Delayed reward crossed '+stop)
  }
  listening=[]
  run("line.charge=boostCost;fireBoost();audio.update()")
  const push=listening.find(s=>s.buffer===bank.get('surge'))
  const ride=listening.find(s=>s.buffer===bank.get('drive0'))
  const kit=listening.find(s=>s.buffer===bank.get('floorKick'))
  const master=kit.output.output
  const levels=()=>[master.gain.value,push.output.gain.value,ride.output.gain.value]
  const clean=levels()
  assert(clean.every(v=>v>0)&&clean[0]===1)
  run("audio.fx('horn',{id:0,s:D+3,l:0,type:0});audio.update()")
  assert.deepEqual(levels(),clean,'A warning lowered the song or Boost')
  run('pause()')
  assert.equal(master.gain.value,0)
  run('unpause();audio.update()')
  assert.equal(master.gain.value,1,'Music stayed muted after pause')
 }finally{
  listening=null;bank.set('pulse',oldPulse);run('audio.setLive(false);ready()')
 }
}
console.log('Verified cold pickup, interrupted reward phrases, Flow, steady music and Boost through an in-lane warning.')


