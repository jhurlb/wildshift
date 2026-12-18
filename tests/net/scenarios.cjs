'use strict'
const {Builder,record,outcome}=require('./replay.cjs')

const observeSource=`(()=>{
 const out={mode:uiState.mode,D:runState.D,speed:runState.speed,target:runner.target,x:runner.x,jump:runner.jump,low:runner.low,lane:LANE,hz:[]};
 if(uiState.mode!=='play')return out;
 for(const h of hazards){
  if(h.hit)continue;
  const n=obstacleS(h);
  if(n<runState.D-6||n>runState.D+runState.speed*1.8+24)continue;
  out.hz.push({n,x:actorX(h,n),type:h.type,depth:obstacleDepth(h)})
 }
 return out
})()`

function prng(seed){let s=seed>>>0||1;return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296}}

// A lane-picking driver used only while recording. It sees the live game,
// but only its decisions are stored, so the replay stays build-independent.
function driver({seed=7,jumpEvery=[1.4,3.2],swipeShare=.25,dodge=()=>true,lazy=0}={}){
 const rand=prng(seed);
 let cooldown=0,nextJump=60,releases=[];
 return (game,frame)=>{
  const events=releases.filter(r=>r[0]<=frame).map(r=>r[1]);
  releases=releases.filter(r=>r[0]>frame);
  const s=game.eval(observeSource);
  if(s.mode!=='play'){cooldown=0;return events}
  if(cooldown>0){cooldown--;return events}
  const press=(code,swipe)=>{
   if(swipe&&rand()<swipeShare){
    const d={ArrowLeft:[-90,0],ArrowRight:[90,0],ArrowUp:[0,-90],ArrowDown:[0,90]}[code];
    const x=500+Math.floor(rand()*300),y=420+Math.floor(rand()*120);
    events.push({type:'pointerdown',x,y,pointerType:'touch',id:7},{type:'pointermove',x:x+d[0],y:y+d[1],pointerType:'touch',id:7,buttons:1});
    releases.push([frame+2,{type:'pointerup',x:x+d[0],y:y+d[1],pointerType:'touch',id:7}])
   }else{
    events.push({type:'keydown',code});
    releases.push([frame+3+Math.floor(rand()*4),{type:'keyup',code}])
   }
  };
  const v=Math.max(s.speed,1),threat=l=>{
   let t=Infinity,kind=-1;
   for(const h of s.hz){
    if(Math.abs(h.x-l*s.lane)>1.75)continue;
    const dt=(h.n-s.D)/v;
    if(dt< -(h.depth+1)/v||dt>1.35)continue;
    if(dt<t){t=dt;kind=h.type}
   }
   return {t,kind}
  };
  const here=threat(s.target);
  if(dodge(game,frame,s)&&here.t<1.05){
   const options=[-1,0,1].filter(l=>Math.abs(l-s.target)===1).map(l=>({l,...threat(l)}));
   options.sort((a,b)=>b.t-a.t||Math.abs(a.l)-Math.abs(b.l));
   const best=options[0];
   if(best&&best.t>here.t+.15){press(best.l<s.target?'ArrowLeft':'ArrowRight',true);cooldown=5+lazy;return events}
   if(here.kind===1&&here.t<.42&&!s.jump){press('ArrowUp',true);cooldown=8;return events}
   if(here.kind===2&&here.t<.4){press('ArrowDown',true);cooldown=8;return events}
  }
  if(frame>=nextJump&&here.t>.9){
   press(rand()<.8?'ArrowUp':'ArrowDown',true);
   nextJump=frame+Math.round(60*(jumpEvery[0]+rand()*(jumpEvery[1]-jumpEvery[0])));cooldown=6;return events
  }
  return events
 }
}

const pilotSource=`(()=>{
 const p=runner,out={mode:uiState.mode,D:runState.D,speed:runState.speed,target:p.target,x:p.x,jump:p.jump,low:p.low,air:p.airTime,crouch:p.crouch,shield:p.shield,inv:p.inv,rewinds:reel.left,lane:LANE,hz:[],rows:[],goals:[]};
 if(uiState.mode!=='play')return out;
 const sec=section(runState.D),f=line.forks.get(sec.start),v=Math.max(runState.speed,1);
 out.ride=sec.wild?sec.wild.name:routes[sec.id].name;
 out.end=sec.end/speedAt(sec.finish);out.u=sec.u;out.len=sec.len;out.key=transferKey(sec.id);out.locked=line.transfer===sec.finish;
 out.roll=line.roll?{land:line.roll.land,abort:!!line.roll.abort}:null;
 out.boost=line.charge===boostCost&&!line.surge;
 for(const h of hazards){
  if(h.hit)continue;
  const n=obstacleS(h);
  if(n<runState.D-8||n>runState.D+v*2.2+24)continue;
  out.hz.push({n,x:actorX(h,n),type:h.type,depth:obstacleDepth(h),cv:closingSpeed(h,n)})
 }
 if(f){
  for(const r of f.rows)if(r.s>runState.D+1&&r.s<runState.D+v*2.2)out.rows.push({s:r.s,l:r.l});
  if(!f.choice)out.goals.push({kind:'gate',s:f.gate.s,l:f.gate.l,key:'up',at:.36});
  else if(f.choice===1&&!f.stamp)out.goals.push({kind:'compass',s:f.mid.s,l:f.mid.l,key:'up',at:.38});
  if(!f.bonus)out.goals.push({kind:f.move,s:f.skill.s,l:f.skill.l,key:f.move==='LAUNCH'?'up':'down',at:f.move==='LAUNCH'?.18:.22});
  if(f.idx<f.event.length)out.goals.push({kind:'event',s:f.event[f.idx].s,l:f.event[f.idx].l,key:null});
  out.goals.sort((a,b)=>a.s-b.s)
 }
 return out
})()`

// Plays a ride the way its prompts ask: follows the coin rows, takes the
// side route and compass, the ride's move, the event gates and the transfer,
// lands tricks on the cue and fires Boost. Only the inputs are stored.
// aura: spend each Aura on the next obstacle. fallAt: crash that many seconds
// into the run and rewind with R during the fall.
function pilot({seed=1,swipeShare=0,crashAt=Infinity,fallAt=Infinity,aura=false,tricks=.25,boost=.6,clickBoost=0,touch=false,wasd=false}={}){
 const rand=prng(seed);
 let cooldown=0,releases=[],crashing=false,started=-1,nextTrick=0,falling=false,fell=-1;
 const stats={goals:{},tricks:0,landings:0,transfers:0,boosts:0,swipes:0,rewinds:0};
 const keys=wasd?{ArrowLeft:'KeyA',ArrowRight:'KeyD',ArrowUp:'KeyW',ArrowDown:'KeyS'}:{};
 const swipe=(frame,code)=>{
  const d={ArrowLeft:[-90,0],ArrowRight:[90,0],ArrowUp:[0,-90],ArrowDown:[0,90]}[code];
  const x=Math.round(swipeAt.x+Math.floor(rand()*120)-60),y=Math.round(swipeAt.y+Math.floor(rand()*80)-40);
  releases.push([frame,{type:'pointerdown',x,y,pointerType:'touch',id:7}],[frame,{type:'pointermove',x:x+d[0]/2,y:y+d[1]/2,pointerType:'touch',id:7,buttons:1}],
   [frame,{type:'pointermove',x:x+d[0],y:y+d[1],pointerType:'touch',id:7,buttons:1}],[frame+2,{type:'pointerup',x:x+d[0],y:y+d[1],pointerType:'touch',id:7}]);
  stats.swipes++
 };
 const swipeAt={x:500,y:400};
 const policy=(game,frame)=>{
  const s=game.read(pilotSource);
  if(s.mode!=='play'){cooldown=0}
  else if(started<0){started=frame;nextTrick=frame+90}
  if(started>=0&&(frame-started)/60>=crashAt)crashing=true;
  if(started>=0&&fallAt<Infinity&&(frame-started)/60>=fallAt){fallAt=Infinity;falling=true}
  const plan=[];
  const press=(code,canSwipe=true)=>{
   if(canSwipe&&(touch||rand()<swipeShare)&&code.startsWith('Arrow'))return swipe(frame,code);
   code=keys[code]||code;
   plan.push({type:'keydown',code});
   releases.push([frame+3+Math.floor(rand()*4),{type:'keyup',code}])
  };
  const out=()=>{
   const due=releases.filter(r=>r[0]<=frame).map(r=>r[1]);
   releases=releases.filter(r=>r[0]>frame);
   return [...due,...plan]
  };
  if(falling&&s.mode==='fall'){
   if(fell<0)fell=frame;
   if(frame-fell===24&&s.rewinds>0){plan.push(...['keydown','keyup'].map(type=>({type,code:'KeyR'})));falling=false;fell=-1;stats.rewinds++}
  }
  if(s.mode!=='play')return out();
  if(cooldown>0){cooldown--;return out()}
  const key=a=>({up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'})[a];
  const v=Math.max(s.speed,1);
  const spend=aura&&s.shield&&!s.inv&&!s.air&&!(s.goals[0]&&(s.goals[0].s-s.D)/v<2.4);
  if(crashing||falling||spend){
   const near=s.hz.map(h=>({l:Math.round(h.x/s.lane),t:(h.n-s.D)/Math.max(1,v+h.cv)})).filter(h=>Math.abs(h.l)<=1);
   const ahead=near.some(h=>h.l===s.target&&h.t>-.05&&h.t<.6)?null:near.filter(h=>h.t>.3&&h.t<1.3).sort((a,b)=>a.t-b.t)[0];
   if(ahead&&ahead.l!==s.target){press(ahead.l<s.target?'ArrowLeft':'ArrowRight');cooldown=8}
   if(crashing||falling||ahead||near.some(h=>h.l===s.target&&h.t>-.05&&h.t<.6))return out()
  }
  const threat=l=>{
   let t=Infinity,kind=-1;
   for(const h of s.hz){
    if(Math.abs(h.x-l*s.lane)>1.75)continue;
    const dt=(h.n-s.D)/Math.max(1,v+h.cv);
    if(dt< -(h.depth+1)/v||dt>1.35)continue;
    if(dt<t){t=dt;kind=h.type}
   }
   return {t,kind}
  };
  if(s.roll&&!s.roll.land&&!s.roll.abort&&s.air>=.6){press('ArrowDown');stats.landings++;cooldown=3;return out()}
  if(s.end>.2&&s.end<.5&&!s.locked){press(key(s.key));stats.transfers++;cooldown=4;return out()}
  const here=threat(s.target);
  const goal=s.goals.find(g=>(g.s-s.D)/v>-.05&&(g.s-s.D)/v<2.1);
  const row=s.rows.find(r=>(r.s-s.D)/v<1.6);
  const want=goal?goal.l:row?row.l:s.target;
  const goalT=goal?(goal.s-s.D)/v:0;
  const committed=goal&&goal.key&&goal.l===s.target&&goalT<.6&&here.t>goalT+.25;
  if(here.t<1.05&&!committed){
   // A low or high obstacle can still be jumped or ducked, so a lane
   // that only holds one of those is worth moving into; so is the goal's
   // lane when its next obstacle comes after the goal.
   const room=o=>(o.kind===1||o.kind===2)&&o.t>.45||goal&&goal.key&&o.l===goal.l&&o.t>goalT+.25?o.t+1:o.t;
   const options=[-1,0,1].filter(l=>l!==s.target).map(l=>({l,...threat(l)}))
    .filter(o=>Math.abs(o.l-s.target)===1||threat(0).t>.35);
   options.sort((a,b)=>room(b)-room(a)||Math.abs(a.l-s.target)-Math.abs(b.l-s.target)||Math.abs(a.l-want)-Math.abs(b.l-want));
   const best=options[0];
   // Wait for an obstacle alongside to clear the goal's lane rather than
   // dodging away from the goal (the ROOT SOUND compass).
   if(goal&&goal.key&&Math.abs(goal.l-s.target)===1&&here.t>.5&&threat(goal.l).t<0)return out();
   if(here.kind===1&&here.t<.42&&!s.jump){press('ArrowUp');cooldown=8;return out()}
   if(here.kind===2&&here.t<.4){press('ArrowDown');cooldown=8;return out()}
   if(best&&room(best)>room(here)+.15){press(best.l<s.target?'ArrowLeft':'ArrowRight');cooldown=5;return out()}
  }
  if(want!==s.target){
   const next=s.target+Math.sign(want-s.target);
   if(threat(next).t>.55){press(next<s.target?'ArrowLeft':'ArrowRight');cooldown=5;return out()}
  }
  if(goal&&goal.key&&goal.l===s.target&&Math.abs(s.x-goal.l*s.lane)<.6){
   const left=(goal.s-s.D)/v;
   if(left<goal.at&&left>goal.at-.12&&!(goal.key==='up'&&s.air)){
    press(key(goal.key));stats.goals[goal.kind]=(stats.goals[goal.kind]||0)+1;cooldown=6;return out()
   }
  }
  if(s.boost&&rand()<boost/60){
   if(touch||rand()<clickBoost)plan.push({type:'click',label:'Activate three second speed boost'});else press('ShiftLeft',false);
   stats.boosts++;cooldown=2;return out()
  }
  if(frame>=nextTrick&&here.t>1.2&&!s.air&&!s.crouch&&!(goal&&(goal.s-s.D)/v<1.4)&&s.u>2*v&&s.end>2){
   if(touch){swipe(frame,'ArrowUp');swipe(frame+9,'ArrowUp')}
   else if(rand()<.5)press('KeyX',false);
   else{press('ArrowUp');releases.push([frame+9,{type:'keydown',code:keys.ArrowUp||'ArrowUp'}],[frame+12,{type:'keyup',code:keys.ArrowUp||'ArrowUp'}])}
   stats.tricks++;nextTrick=frame+Math.round(60*(1+rand()*2)/Math.max(.05,tricks));cooldown=14;return out()
  }
  return out()
 };
 policy.stats=stats;
 policy.crash=on=>{crashing=on};
 policy.swipeAt=swipeAt;
 return policy
}

const coastRides=['CLIFFSIDE','CLOUD SEA','FROSTLINE','GLASS BAY','TIDAL GARDENS','TIDAL BORE','COPPER STRAND','SUNSET PIER','PORT CIRCUIT','HIGH STREET'];
const coastSeconds=[35,39,36,34,32,38,34,27,30,32];
const frontierRides=['BREAKBULK','AZURE COAST','SPILLWAY','OLD ESTUARY','ROOT SOUND','SALT MIRROR','CINDER CONE','RED NARROWS','NORTH PASS','STILL FJORD','FIR LINE','RAIN STEPS'];
const frontierSeconds=[33,33,34,34,34,33,33,33,33,33,33,33];

const watchSource=`(()=>{
 const live=uiState.mode==='play'||uiState.mode==='fall'||uiState.mode==='rewind'||uiState.mode==='pause'||uiState.mode==='over';
 const sec=live?section(runState.D):null,f=sec&&line.forks.get(sec.start);
 return {mode:uiState.mode,quality,expedition:runState.expedition,practice:runState.practice?runState.practice.slot:null,left:reel.left,record:runState.record,best,showFPS:uiState.showFPS,muted,shieldStyle,coat:journal.coat,
  ride:sec?(sec.wild?sec.wild.name:routes[sec.id].name)+(sec.round?' #'+(sec.round+1):''):null,
  fork:f?{choice:f.choice,stamp:f.stamp,bonus:!!f.bonus,won:f.won,gates:f.event.length,trial:f.trial}:null,
  flow:line.flow>0,save:runner.inv>0,perfect:line.perfect,wins:line.wins,surge:line.surge>0,personal:line.personal,rank:runResult?runResult.rank:null,
  viewTour,boardOrigin,rideCursor:uiState.rideCursor,rideColumns:uiState.rideColumns,failure:uiState.failureShown,W,H}
})()`

// Records what a scenario reached, frame by frame, so make() can check it.
function watch(policy){
 const seen={modes:[],rides:[],tiers:[],forks:{},flags:new Set(),last:null};
 const wrapped=(game,frame,i)=>{
  const s=game.read(watchSource);
  if(seen.modes.at(-1)!==s.mode)seen.modes.push(s.mode);
  if(s.ride&&s.mode==='play'&&seen.rides.at(-1)!==s.ride)seen.rides.push(s.ride);
  if(seen.tiers.at(-1)!==s.quality)seen.tiers.push(s.quality);
  if(s.fork&&s.mode==='play'){
   const f=seen.forks[s.ride]||{choice:-1,stamp:false,bonus:false,won:0,gates:s.fork.gates,trial:0};
   seen.forks[s.ride]={choice:Math.max(f.choice,s.fork.choice),stamp:f.stamp||s.fork.stamp,bonus:f.bonus||s.fork.bonus,won:Math.max(f.won,s.fork.won),gates:s.fork.gates,trial:Math.max(f.trial,s.fork.trial)}
  }
  for(const k of ['flow','save','surge','personal','showFPS','muted','record','failure'])if(s[k])seen.flags.add(k);
  seen.last=s;
  return policy?policy(game,frame,i,s):[]
 };
 return {seen,policy:wrapped}
}
function need(name,ok,what,seen){
 if(!ok)throw Error('scenario '+name+' did not reach: '+what+'\n  modes '+seen.modes.join(' > ')+'\n  rides '+seen.rides.join(' > ')+'\n  tiers '+seen.tiers.join(' > ')+'\n  last '+JSON.stringify(seen.last))
}
const visits=(seen,...modes)=>{let k=0;for(const m of seen.modes)if(m===modes[k])k++;return k===modes.length};
function finish(name,game,seen){
 seen.final=game.read(watchSource);
 need(name,!game.host.errors.length,'a run without uncaught errors ('+game.host.errors.map(e=>e.message).join('; ')+')',seen);
 return {outcome:outcome(game)}
}

// Steps run in order; each waits for its condition and a minimum delay
// after the previous step, then returns its input events once.
function steps(list,drive,hz=60){
 let k=0,since=0;
 const policy=(game,frame,i,s)=>{
  const events=drive?drive(game,frame,i,s):[];
  while(k<list.length){
   const [after,when,act]=list[k];
   const ready=i-since>=Math.round(after*hz)&&(when==null||(typeof when==='string'?s.mode===when:when(s,game)));
   if(!ready)break;
   const out=typeof act==='function'?act(s,game,i):act;
   if(out)events.push(...[].concat(out));
   k++;since=i;
   if(after>0||when!=null)break
  }
  return events
 };
 policy.done=()=>k>=list.length;
 return policy
}
const key=code=>[{type:'keydown',code},{type:'keyup',code}];
// Continues a closed-loop recording at another frame interval.
function proceed(game,b,policy,frames,interval=b.interval){
 for(let i=0;i<frames;i++){
  const events=policy(game,b.frame,i)||[];
  for(const ev of events)b.event(ev);
  game.frame(interval,events);
  b.wait(1,interval)
 }
 return game
}
const tap=label=>({type:'click',label});
const devmode=b=>{for(const c of 'DEVMODE')b.keydown('Key'+c).wait(2).keyup('Key'+c).wait(2);return b};
const devKeys=()=>[...'DEVMODE'].map(c=>({type:'keydown',code:'Key'+c}));
const columns=(vp,wild)=>vp.width>1.645*vp.height&&vp.height<716?(wild?4:5):2;
const slug=n=>n.toLowerCase().replace(/ /g,'-');

// One practice ride: entered from the developer ride browser, played
// through its side route, move, event gates and the next transfer.
function rideScenario(tour,slot,o={}){
 const wild=tour==='frontier',name=(wild?frontierRides:coastRides)[slot],seconds=(wild?frontierSeconds:coastSeconds)[slot];
 const names=wild?frontierRides:coastRides,next=names[slot+1]||names[0]+' #2';
 const vp={width:1366,height:768,dpr:1,...o.viewport};
 const parts=[o.crash?'rides into '+next+' and crashes there':'rides into '+next,o.entry==='keys'?'picked with arrow keys':o.entry==='switch'?'switched to from another practice ride':'picked by click',
  o.touch?'swipes only':o.swipe?'keys and swipes':o.wasd?'WASD keys':'arrow keys',vp.width+'x'+vp.height+(vp.dpr!==1?' dpr '+vp.dpr:'')].concat(o.note||[]);
 return {
  about:'Practice '+name+' ('+(wild?'Frontier':'Coast Run')+' slot '+slot+'): side route, compass, ride move, Kite, event gates, tricks, Boost, Aura saves on purpose and a crash rewound mid-ride; '+parts.join(', ')+'.',
  make(file){
   const id='ride-'+tour+'-'+slug(name),seed=o.seed??(wild?40:20)+slot;
   const b=new Builder(id,{seed,viewport:vp,...(o.touch?{maxTouchPoints:5}:{}),...o.env});
   b.seconds(1);devmode(b).seconds(.4);
   if(wild)b.press('ArrowRight').seconds(.3);
   b.press('Enter').seconds(.6);
   if(o.entry==='keys'){
    const c=columns(vp,wild);
    for(let j=0;j<Math.floor(slot/c);j++)b.press('ArrowDown').wait(4);
    for(let j=0;j<slot%c;j++)b.press('ArrowRight').wait(4);
    b.seconds(.3).press(o.select||'Enter')
   }else if(o.entry==='switch'){
    const from=o.from??(slot+3)%(wild?12:10);
    b.click('Practice '+(wild?frontierRides:coastRides)[from]).seconds(3).press('KeyP').seconds(.5).click('Change practice ride').seconds(.5).click('Practice '+name)
   }else b.click('Practice '+name);
   const drive=pilot({seed,swipeShare:o.swipe||0,touch:!!o.touch,wasd:!!o.wasd,clickBoost:o.clickBoost||0,crashAt:o.crash?seconds+(slot?1.79:0)+.3:Infinity,aura:true,fallAt:(slot?1.79:0)+.62*seconds});
   drive.swipeAt.x=vp.width/2;drive.swipeAt.y=vp.height*.62;
   const after=o.crash?[[1.5,'over',o.after?tap(o.after):null]]:[];
   const w=watch(steps(after,drive));
   const game=record(file,b,w.policy,{frames:Math.round((seconds+1.79+(o.crash?11:2.6)+4)*60)});
   const seen=w.seen,f=seen.forks[name];
   finish(id,game,seen);
   need(id,seen.rides.includes(name),'the ride '+name,seen);
   need(id,seen.last.practice===slot||o.after,'practice slot '+slot,seen);
   need(id,f&&f.choice===1&&f.stamp,'the side route and compass of '+name,seen);
   need(id,f&&f.trial===2&&f.won>=1,'the Kite race and event gates of '+name,seen);
   need(id,visits(seen,'play','fall','rewind','play')&&seen.flags.has('save'),'an Aura save and a rewound crash',seen);
   need(id,seen.rides.includes(next),'the transfer into '+next,seen);
   if(o.crash)need(id,visits(seen,'play','fall','over'),'a crash into the results screen',seen);
   if(o.after==='Change practice ride')need(id,seen.modes.at(-1)==='rides','the ride browser from the results',seen);
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 }
}

const rideTable=[
 ['coast',0,{}],
 ['coast',1,{viewport:{width:844,height:390,dpr:3},touch:true,entry:'keys',env:{insets:{left:47,right:47,bottom:21}}}],
 ['coast',2,{crash:true,after:'Change practice ride',swipe:.3}],
 ['coast',3,{viewport:{width:1280,height:720,dpr:2},wasd:true,seed:5}],
 ['coast',4,{viewport:{width:2560,height:1080,dpr:1},crash:true,after:'TRY AGAIN'}],
 ['coast',5,{viewport:{width:320,height:568,dpr:2},touch:true,env:{insets:{top:20}}}],
 ['coast',6,{env:{worker:false},crash:true,after:'Main menu',note:'without Worker'}],
 ['coast',7,{entry:'switch',from:5}],
 ['coast',8,{viewport:{width:1920,height:1080,dpr:1},crash:true,swipe:.2}],
 ['coast',9,{viewport:{width:768,height:1024,dpr:2},touch:true,entry:'keys'}],
 ['frontier',0,{entry:'keys',select:'Space'}],
 ['frontier',1,{viewport:{width:390,height:844,dpr:3},touch:true,env:{insets:{top:47,bottom:34}}}],
 ['frontier',2,{crash:true,after:'Change practice ride'}],
 ['frontier',3,{viewport:{width:1280,height:720,dpr:2},swipe:.25}],
 ['frontier',4,{viewport:{width:844,height:390,dpr:3},touch:true,entry:'keys',crash:true}],
 ['frontier',5,{wasd:true}],
 ['frontier',6,{viewport:{width:2560,height:1080,dpr:1},entry:'switch',from:2}],
 ['frontier',7,{crash:true,after:'TRY AGAIN',swipe:.3}],
 ['frontier',8,{viewport:{width:1440,height:900,dpr:2},clickBoost:1}],
 ['frontier',9,{env:{worker:false},note:'without Worker'}],
 ['frontier',10,{viewport:{width:568,height:320,dpr:2},touch:true,crash:true,after:'Main menu'}],
 ['frontier',11,{entry:'keys'}]
];

const scenarios={
 'title-idle':{
  about:'Title screen with no input: 8 s at 60 Hz, 2 s at 30 Hz, then 2 s at 144 Hz.',
  make(){
   const b=new Builder('title-idle');
   b.seconds(8);b.rate(30).seconds(2);b.rate(144).seconds(2);
   return {replay:b.toJSON()}
  }
 },
 'coast-run':{
  about:'Coast Run from the title: Space to start, then about 30 s of driven lane changes, jumps and dives, partly by swipe.',
  make(file){
   const b=new Builder('coast-run',{seed:11});
   b.seconds(1.5).press('Space');
   const game=record(file,b,driver({seed:11}),{frames:60*31});
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 },
 'frontier-touch':{
  about:'Frontier on a touch phone in portrait, without Worker: tour picked and started by tapping, swipes only, hidden tab, resize to landscape, window blur and resume.',
  make(file){
   const b=new Builder('frontier-touch',{seed:3,viewport:{width:390,height:844,dpr:3},maxTouchPoints:5,worker:false,insets:{top:47,bottom:34}});
   b.seconds(1.2).click('FRONTIER').seconds(.8).click('PLAY');
   const drive=driver({seed:3,swipeShare:1,jumpEvery:[1.8,3.5]});
   let step=0;
   const game=record(file,b,(game,frame,i)=>{
    const events=step===2||step===5?[]:drive(game,frame);
    const at=s=>i===Math.round(s*60);
    if(at(8)){events.push({type:'visibilitychange',hidden:true});step=1}
    if(at(9)){events.push({type:'visibilitychange',hidden:false});step=2}
    if(at(9.5)){events.push({type:'click',label:game.host.labelsInUI().find(l=>/resume/i.test(l))});step=3}
    if(at(13))events.push({type:'resize',width:844,height:390});
    if(at(16)){events.push({type:'blur'});step=5}
    if(at(17)){events.push({type:'focus'},{type:'pointerdown',x:420,y:200,pointerType:'touch',id:9},{type:'pointerup',x:420,y:200,pointerType:'touch',id:9},
     {type:'click',label:game.host.labelsInUI().find(l=>/resume/i.test(l))});step=6}
    return events
   },{frames:60*22});
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 },
 'crash-rewind':{
  about:'Coast Run, a deliberate crash, a rewind with R and a recovery input, then a second crash and Try Again.',
  make(file){
   const b=new Builder('crash-rewind',{seed:5,viewport:{width:1280,height:720,dpr:2}});
   b.seconds(1).press('Enter');
   let phase='drive',rewound=0,since=0;
   const drive=driver({seed:5,dodge:()=>phase!=='crash'});
   const game=record(file,b,(game,frame,i)=>{
    const events=drive(game,frame);
    const mode=game.read('uiState.mode');
    if(phase==='drive'&&i>=60*7)phase='crash';
    if(phase==='crash'&&mode==='fall'){phase='fallen';since=i}
    if(phase==='fallen'&&i-since===50){
     if(!rewound++){events.push({type:'keydown',code:'KeyR'});phase='rewinding'}
     else phase='done';
     since=i
    }
    if(phase==='rewinding'&&mode==='rewind'&&i-since===40)events.push({type:'keydown',code:'ArrowLeft'});
    if(phase==='rewinding'&&mode==='play'&&i-since>60){phase='drive2';since=i}
    if(phase==='drive2'&&i-since>60*4)phase='crash';
    if(phase==='done'&&mode==='over'&&i-since>90){events.push({type:'click',label:game.host.labelsInUI().find(l=>/try again/i.test(l))});phase='retry'}
    return events
   },{frames:60*24});
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 }
}

for(const [tour,slot,o] of rideTable)scenarios['ride-'+tour+'-'+slug((tour==='frontier'?frontierRides:coastRides)[slot])]=rideScenario(tour,slot,o);

// A whole tour from the title, as far as the pilot can go, then a crash.
function fullRun(tour,crashAt){
 const wild=tour==='frontier',id=tour+'-full-run';
 return {
  about:(wild?'Frontier':'Coast Run')+' from the title on a fresh device: every ride of the first lap and the first rides of the second, driven through side routes, moves, gates, transfers, tricks, Boost and Aura saves on purpose, then a crash at '+crashAt+' s, a new best and the Best Runs page from the results.',
  make(file){
   const b=new Builder(id,{seed:wild?17:13});
   b.seconds(1.2);if(wild)b.press('ArrowRight').seconds(.4);b.press(wild?'Space':'Enter');
   const drive=pilot({seed:wild?17:13,swipeShare:.12,crashAt,aura:true});
   const w=watch(steps([[2,'over',tap('Best runs')],[1,'scores',key('ArrowRight')],[.8,null,key('ArrowLeft')],[.8,null,tap('RESULTS')]],drive));
   const game=record(file,b,w.policy,{frames:Math.round((crashAt+18)*60)});
   const seen=w.seen,names=wild?frontierRides:coastRides;
   finish(id,game,seen);
   for(const n of names)need(id,seen.rides.includes(n),'ride '+n,seen);
   need(id,seen.rides.includes(names[0]+' #2')&&seen.rides.includes(names[1]+' #2'),'the second lap',seen);
   need(id,Object.values(seen.forks).filter(f=>f.choice===1&&f.stamp).length>=names.length,'every side route and compass',seen);
   need(id,visits(seen,'play','fall','over','scores','over')&&seen.flags.has('record')&&seen.last.rank===1,'a new best on the results and Best Runs',seen);
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 }
}

const runs={
 'coast-full-run':fullRun('coast',400),
 'frontier-full-run':fullRun('frontier',438)
};
Object.assign(scenarios,runs);

const runRow=(metres,coins,style,peak)=>({metres,coins,style,peak});
const lowCoast=JSON.stringify([runRow(150,10,50,2),runRow(90,4,0,1),runRow(60,2,25,1)]);
const highCoast=JSON.stringify(Array.from({length:10},(_,i)=>runRow(9000-i*400,600-i*20,5000-i*200,12-i)));

const recovery={
 'rewind-paths':{
  about:'Coast Run with three stored runs: passes the top score, crashes, skips the fall with Enter, rewinds from the results by click with a hold (Escape) and resume (Space), crashes again and rewinds with R during the fall with a hold (P) and the Resume button and a queued swipe, then crashes with no rewinds left, R does nothing, Best Runs from the results, Try Again and Main Menu.',
  make(file){
   const id='rewind-paths';
   const b=new Builder(id,{seed:23,storage:{'wildshift.runs.coast':lowCoast,'wildshift.best':'150'}});
   b.seconds(1).press('Space');
   const drive=pilot({seed:23,swipeShare:.2});
   const crash=on=>()=>{drive.crash(on);return []};
   const w=watch(steps([
    [14,'play',crash(true)],
    [0,s=>s.mode==='fall',null],
    [.5,null,key('Enter')],
    [.8,'over',tap('Rewind two seconds, 2 remaining')],
    [.4,'rewind',key('Escape')],
    [.6,null,key('Space')],
    [.8,null,key('ArrowLeft')],
    [0,'play',crash(false)],
    [6,'play',crash(true)],
    [.3,'fall',key('KeyR')],
    [.3,'rewind',key('KeyP')],
    [.5,null,tap('Resume rewind')],
    [.85,null,[{type:'pointerdown',x:600,y:450,pointerType:'touch',id:3},{type:'pointermove',x:700,y:450,pointerType:'touch',id:3,buttons:1},{type:'pointerup',x:700,y:450,pointerType:'touch',id:3}]],
    [0,'play',crash(false)],
    [5,'play',crash(true)],
    [0,'fall',null],
    [2.5,'over',key('KeyR')],
    [.6,null,tap('Best runs')],
    [1,'scores',tap('FRONTIER scores')],
    [.8,null,key('Escape')],
    [.8,'over',tap('TRY AGAIN')],
    [0,'play',crash(false)],
    [3,'play',key('KeyP')],
    [.6,'pause',tap('Main menu')]
   ],drive));
   const game=record(file,b,w.policy,{frames:60*48});
   const seen=w.seen;
   finish(id,game,seen);
   need(id,seen.flags.has('personal'),'NEW TOP SCORE during the run',seen);
   need(id,visits(seen,'play','fall','over','rewind','play','fall','rewind','play','fall','over','scores','over','play','pause','home'),'both rewinds, the results, Best Runs, Try Again and Main Menu',seen);
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 },
 'rewind-frontier-touch':{
  about:'Frontier on a touch tablet with no saved data: a crash rewound by tapping Rewind during the fall with a queued swipe, a second crash left to the results with a new best saved, Try Again, a shorter run that sets no record, and Main Menu.',
  make(file){
   const id='rewind-frontier-touch',vp={width:1024,height:768,dpr:2};
   const b=new Builder(id,{seed:29,viewport:vp,maxTouchPoints:5});
   b.seconds(1).click('FRONTIER').seconds(.5).click('PLAY');
   const drive=pilot({seed:29,touch:true});
   drive.swipeAt.x=512;drive.swipeAt.y=480;
   const crash=on=>()=>{drive.crash(on);return []};
   const swipe=(dx,dy)=>[{type:'pointerdown',x:500,y:500,pointerType:'touch',id:4},{type:'pointermove',x:500+dx,y:500+dy,pointerType:'touch',id:4,buttons:1},{type:'pointerup',x:500+dx,y:500+dy,pointerType:'touch',id:4}];
   const w=watch(steps([
    [9,'play',crash(true)],
    [.4,'fall',tap('Rewind two seconds, 2 remaining')],
    [.95,'rewind',swipe(0,-90)],
    [0,'play',crash(false)],
    [6,'play',crash(true)],
    [3,'over',null],
    [1,null,tap('TRY AGAIN')],
    [0,'play',crash(true)],
    [0,'fall',null],
    [3,'over',tap('Main menu')]
   ],drive));
   const game=record(file,b,w.policy,{frames:60*34});
   const seen=w.seen;
   finish(id,game,seen);
   need(id,visits(seen,'play','fall','rewind','play','fall','over','play','fall','over','home'),'rewind by tap, results, retry and Main Menu',seen);
   need(id,seen.flags.has('record'),'a new best distance',seen);
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 },
 'storage-legacy':{
  about:'A device with only Skybreak saves (best distances, mute, a full Field Log, a pre-update aura): the import, every jacket unlocked, a jacket chosen, unmute, a Frontier run and a crash.',
  make(file){
   const id='storage-legacy';
   const b=new Builder(id,{seed:71,storage:{'skybreak.best':'420','skybreak.frontier':'876','skybreak.mute':'1','skybreak.log':JSON.stringify({stamps:4194303,coat:5,duels:3,flow:9}),'wildshift.shield':'1'}});
   const drive=pilot({seed:71});
   const w=watch(steps([
    [1,null,tap('Gear and field log')],[.8,'log',tap('TITANIUM jacket')],[.5,null,tap('FRONTIER')],[.5,null,tap('DONE')],[.5,'home',key('KeyM')],[.5,null,key('Enter')],
    [5,'play',()=>{drive.crash(true);return []}],[0,'fall',null],[3,'over',null]
   ],drive));
   const game=record(file,b,w.policy,{frames:60*16});
   const seen=w.seen;
   finish(id,game,seen);
   need(id,seen.last.coat===6&&seen.last.expedition&&seen.last.mode==='over'&&!seen.last.muted,'imported saves, a jacket and a Frontier crash',seen);
   need(id,game.read("localStorage.getItem('wildshift.frontier')")==='876','the imported Frontier best',seen);
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 },
 'storage-corrupt':{
  about:'Corrupt and out-of-range saves, no Web Audio and no OpenGame: the title, Best Runs for both tours, the Field Log and aura, a Coast Run and a crash to the results.',
  make(file){
   const id='storage-corrupt';
   const b=new Builder(id,{seed:73,audio:false,openGame:false,storage:{'wildshift.best':'abc','wildshift.frontier':'-5','wildshift.mute':'maybe','wildshift.log':'{oops',
    'wildshift.runs.coast':'not json','wildshift.runs.frontier':JSON.stringify([runRow(1e12,1,0,0),{metres:5,coins:'x'},null,runRow(10,2,3,1),runRow(0,0,0,0)]),'wildshift.shield.v2':'7','skybreak.best':'99'}});
   const drive=pilot({seed:73});
   const w=watch(steps([
    [1,null,tap('Best runs')],[.8,'scores',tap('FRONTIER scores')],[.8,null,key('Escape')],[.5,'home',tap('Gear and field log')],[.8,'log',tap('Preview aura styles')],[.6,'shields',key('Escape')],
    [.5,'log',tap('DONE')],[.5,'home',key('Space')],[5,'play',()=>{drive.crash(true);return []}],[0,'fall',null],[3,'over',null]
   ],drive));
   const game=record(file,b,w.policy,{frames:60*17});
   const seen=w.seen;
   finish(id,game,seen);
   need(id,visits(seen,'home','scores','home','log','shields','log','home','play','fall','over'),'menus and a run on corrupt saves',seen);
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 },
 'storage-records':{
  about:'A device with a full top 10 far above reach: a Coast Run that ends short of the table (points to reach the top 10), Best Runs from the results and back.',
  make(file){
   const id='storage-records';
   const b=new Builder(id,{seed:79,storage:{'wildshift.runs.coast':highCoast,'wildshift.best':'9000'}});
   b.seconds(1).press('Enter');
   const drive=pilot({seed:79});
   const w=watch(steps([[6,'play',()=>{drive.crash(true);return []}],[0,'fall',null],[3,'over',tap('Best runs')],[1,'scores',key('Enter')]],drive));
   const game=record(file,b,w.policy,{frames:60*16});
   const seen=w.seen;
   finish(id,game,seen);
   need(id,visits(seen,'play','fall','over','scores','over')&&seen.last.rank===0,'a run outside the top 10',seen);
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 }
};
Object.assign(scenarios,recovery);

const menus={
 'title-menus':{
  about:'Title screen with three compasses and stored runs, by keyboard and mouse: tour selection, mute, FPS, help, Field Log with both tours, jackets and all five aura previews (apply and cancel), Best Runs for both tours, ignored modified, repeated and button-targeted keys, then Play and Main Menu.',
  make(file){
   const id='title-menus';
   const log=JSON.stringify({stamps:7,coat:1,duels:2,flow:5});
   const b=new Builder(id,{seed:31,storage:{'wildshift.log':log,'wildshift.runs.coast':highCoast,'wildshift.runs.frontier':lowCoast,'wildshift.best':'9000','wildshift.frontier':'150'}});
   const w=watch(steps([
    [1,null,key('ArrowRight')],[.5,null,key('ArrowLeft')],[.5,null,tap('FRONTIER')],[.5,null,tap('COAST RUN')],
    [.4,null,key('KeyM')],[.4,null,tap('Unmute')],[.4,null,tap('Mute')],[.4,null,key('KeyM')],[.3,null,key('KeyF')],
    [.4,null,{type:'keydown',code:'Space',ctrl:true}],[.2,null,{type:'keydown',code:'KeyP',repeat:true}],[.2,null,{type:'keydown',code:'Enter',target:{label:'PLAY'}}],
    [.4,null,tap('How to play')],[.8,'help',key('Escape')],[.4,'home',tap('How to play')],[.8,'help',tap('GOT IT')],[.4,'home',tap('How to play')],[.8,'help',key('Enter')],
    [.5,'home',tap('Gear and field log')],[.8,'log',tap('FRONTIER')],[.5,null,tap('COAST RUN')],[.5,null,tap('VERMILION jacket')],[.4,null,tap('AMBER jacket')],
    [.5,null,tap('Preview aura styles')],[.8,'shields',tap('Next aura')],[.6,null,tap('Next aura')],[.6,null,tap('Next aura')],[.6,null,tap('Next aura')],[.6,null,key('ArrowLeft')],[.6,null,key('ArrowRight')],[.5,null,key('Enter')],
    [.5,'log',tap('Preview aura styles')],[.6,'shields',tap('Previous aura')],[.5,null,tap('Cancel aura selection')],
    [.5,'log',tap('Preview aura styles')],[.6,'shields',tap('Previous aura')],[.4,null,key('Escape')],
    [.5,'log',tap('Preview aura styles')],[.6,'shields',tap('USE AURA')],
    [.5,'log',key('Escape')],[.5,'home',tap('Gear and field log')],[.6,'log',key('Space')],[.5,'home',tap('Gear and field log')],[.6,'log',tap('DONE')],
    [.5,'home',tap('Best runs')],[.8,'scores',tap('FRONTIER scores')],[.6,null,key('ArrowLeft')],[.6,null,key('ArrowRight')],[.6,null,key('Enter')],
    [.5,'home',tap('Best runs')],[.6,'scores',{type:'pointerdown',x:0,y:0,target:{label:'BACK'}}],[.2,null,[{type:'pointerup',x:0,y:0,target:{label:'BACK'}},tap('BACK')]],
    [.5,'home',key('KeyF')],[.5,null,key('Space')],[3,'play',key('Escape')],[.6,'pause',tap('Main menu')],[1,'home',key('ArrowRight')],[.5,null,tap('PLAY')],[2,'play',key('KeyP')],[.5,'pause',tap('Main menu')]
   ],pilot({seed:31})));
   b.seconds(.2);
   const game=record(file,b,w.policy,{frames:60*40});
   const seen=w.seen;
   finish(id,game,seen);
   need(id,visits(seen,'home','help','home','help','home','help','home','log','shields','log','shields','log','shields','log','shields','log','home','log','home','log','home','scores','home','scores','home','play','pause','home','play','pause','home'),'every title menu',seen);
   need(id,seen.flags.has('muted')&&seen.flags.has('showFPS')&&seen.last.coat===0&&seen.last.shieldStyle===3&&seen.last.expedition,'mute, FPS, a jacket, the Orbit aura and the Frontier run',seen);
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 },
 'pause-menus':{
  about:'Frontier at 1280x800: pause and resume with P, Escape, Space, Enter and the buttons, by window blur and a hidden tab, mute and FPS in play, the Glass aura chosen from the pause screen, Main Menu, then a Coast Run crash and Main Menu from the results.',
  make(file){
   const id='pause-menus',vp={width:1280,height:800,dpr:1};
   const b=new Builder(id,{seed:37,viewport:vp});
   b.seconds(1).click('FRONTIER').seconds(.4).click('PLAY');
   const drive=pilot({seed:37});
   const w=watch(steps([
    [3,'play',key('KeyP')],[.8,'pause',key('KeyP')],[1.5,'play',key('Escape')],[.8,'pause',key('Space')],[1.5,'play',tap('Pause')],[.8,'pause',tap('RESUME')],
    [1.5,'play',{type:'blur'}],[.8,'pause',{type:'focus'}],[.3,null,key('Enter')],[1.5,'play',{type:'visibilitychange',hidden:true}],[.5,null,{type:'visibilitychange',hidden:false}],
    [.3,'pause',key('Escape')],[1,'play',key('KeyM')],[.5,null,key('KeyF')],[.5,null,tap('Unmute')],[1,'play',tap('Pause')],[.6,'pause',tap('Preview aura styles')],
    [.8,'shields',key('ArrowRight')],[.5,null,key('ArrowRight')],[.5,null,key('ArrowRight')],[.5,null,tap('USE AURA')],[.6,'pause',key('Escape')],[3,'play',key('KeyP')],[.6,'pause',tap('Main menu')],
    [.8,'home',key('ArrowLeft')],[.4,null,key('Enter')],[2,'play',()=>{drive.crash(true);return []}],[0,'fall',null],[3,'over',tap('Main menu')]
   ],drive));
   const game=record(file,b,w.policy,{frames:60*40});
   const seen=w.seen;
   finish(id,game,seen);
   need(id,visits(seen,'play','pause','play','pause','play','pause','play','pause','play','pause','play','pause','shields','pause','play','pause','home','play','fall','over','home'),'every pause path',seen);
   need(id,seen.flags.has('muted')&&seen.flags.has('showFPS')&&seen.last.shieldStyle===2,'mute and FPS in play and the Glass aura',seen);
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 },
 'devmode-panel':{
  about:'Developer panel on a landscape phone (844x390): a broken and a timed-out DEVMODE, FPS toggle, tours by click and arrows, leaving by Escape, by DEVMODE and by button, the ride browser in five and four columns with every arrow key, a practice ride, Change Practice Ride from pause and from the results.',
  make(file){
   const id='devmode-panel',vp={width:844,height:390,dpr:3};
   const b=new Builder(id,{seed:41,viewport:vp,maxTouchPoints:5});
   b.seconds(1);
   for(const c of 'DEX')b.press('Key'+c).wait(3);
   for(const c of 'DEV')b.press('Key'+c).wait(3);
   b.seconds(5.5);
   devmode(b).seconds(.6);
   const drive=pilot({seed:41});
   const w=watch(steps([
    [0,'dev',tap('Toggle frame rate')],[.5,null,tap('Toggle frame rate')],[.4,null,key('KeyF')],[.4,null,key('ArrowRight')],[.5,null,tap('COAST RUN')],[.5,null,tap('FRONTIER')],[.5,null,key('Escape')],
    [.6,'home',devKeys()],[.6,'dev',devKeys()],[.6,'home',devKeys()],[.6,'dev',tap('Exit development mode')],[.6,'home',devKeys()],
    [.6,'dev',tap('BROWSE RIDES')],[.8,'rides',key('ArrowDown')],[.3,null,key('ArrowRight')],[.3,null,key('ArrowUp')],[.3,null,key('ArrowLeft')],[.3,null,key('ArrowLeft')],[.4,null,key('Escape')],
    [.6,'dev',key('ArrowLeft')],[.4,null,key('Space')],[.8,'rides',tap('BACK')],[.6,'dev',key('Enter')],[.8,'rides',key('ArrowDown')],[.3,null,key('Enter')],
    [4,'play',key('KeyP')],[.6,'pause',tap('Change practice ride')],[.8,'rides',tap('Practice HIGH STREET')],
    [3,'play',()=>{drive.crash(true);return []}],[0,'fall',null],[3,'over',tap('Change practice ride')],[.8,'rides',key('KeyP')],[.6,'dev',key('KeyP')]
   ],drive));
   const game=record(file,b,w.policy,{frames:60*34});
   const seen=w.seen;
   finish(id,game,seen);
   need(id,visits(seen,'dev','home','dev','home','dev','home','dev','rides','dev','rides','dev','rides','play','pause','rides','play','fall','over','rides','dev','home'),'the developer panel paths',seen);
   need(id,seen.rides.includes('TIDAL BORE')&&seen.rides.includes('HIGH STREET'),'practice from the browser and a switch',seen);
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 },
 'touch-portrait':{
  about:'Smallest phone portrait (320x568, dpr 2) on a fresh device: stacked title, tours and Play by tap, the swipe tutorial, swiped play with Boost by tap, pause and resume by tap, a crash rewound by tap, a resize to landscape, a crash to the results and the narrow Best Runs page.',
  make(file){
   const id='touch-portrait',vp={width:320,height:568,dpr:2};
   const b=new Builder(id,{seed:67,viewport:vp,maxTouchPoints:5});
   b.seconds(1.5).click('FRONTIER').seconds(.5).click('COAST RUN').seconds(.5).click('PLAY');
   const drive=pilot({seed:67,touch:true});
   drive.swipeAt.x=160;drive.swipeAt.y=360;
   let idle=true;
   const crash=on=>()=>{drive.crash(on);return []};
   const w=watch(steps([
    [0,(s,g)=>g.read('movePrompt(section(runState.D)).cue').startsWith('SWIPE'),null],[.4,null,()=>{idle=false;return []}],[4,'play',tap('Pause')],[.8,'pause',tap('RESUME')],
    [5,'play',crash(true)],[.5,'fall',tap('Rewind two seconds, 2 remaining')],[0,'play',crash(false)],
    [2,null,{type:'resize',width:568,height:320}],[4,'play',crash(true)],[0,'fall',null],[3,'over',tap('Best runs')],[1,'scores',tap('RESULTS')]
   ],(g,frame,i,s)=>idle?[]:drive(g,frame,i,s)));
   const game=record(file,b,w.policy,{frames:60*28});
   const seen=w.seen;
   finish(id,game,seen);
   need(id,visits(seen,'home','play','pause','play','fall','rewind','play','fall','over','scores','over'),'tap play, pause, rewind, results and Best Runs',seen);
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 }
};
Object.assign(scenarios,menus);

const display={
 'tiers-down':{
  about:'Coast Run whose frames slow to 38 fps (26 ms) in play: the graphics tier drops 3 > 2 > 1 > 0; then a 600 ms stall, a pause at 30 fps, play at 30 fps and back to 60 Hz.',
  make(file){
   const id='tiers-down';
   const b=new Builder(id,{seed:43});
   b.seconds(1).press('Space');
   const w=watch(pilot({seed:43})),then=extra=>(g,f,i)=>[...w.policy(g,f,i),...extra];
   const game=record(file,b,w.policy,{frames:60*4});
   proceed(game,b,w.policy,Math.round(12000/26),26);
   proceed(game,b,()=>[],1,600);
   proceed(game,b,then(key('KeyP')),1,1000/30);
   proceed(game,b,w.policy,60,1000/30);
   proceed(game,b,then(key('KeyP')),1,1000/30);
   proceed(game,b,w.policy,150,1000/30);
   proceed(game,b,w.policy,240,1000/60);
   const seen=w.seen;
   finish(id,game,seen);
   need(id,seen.tiers.join()==='3,2,1,0','tiers 3 > 2 > 1 > 0',seen);
   need(id,visits(seen,'play','pause','play'),'pause and resume at 30 fps',seen);
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 },
 'tiers-recover':{
  about:'A session that already lost its graphics context starts at tier 1 and climbs to tiers 2 and 3 in steady 60 Hz Frontier play; a second context loss and restore then shows the failure notice instead of reloading.',
  make(file){
   const id='tiers-recover';
   const b=new Builder(id,{seed:47,session:{'wildshift.lost':'1'}});
   b.seconds(1).press('ArrowRight').seconds(.3).press('Enter');
   const drive=pilot({seed:47});
   const w=watch(steps([
    [0,s=>s.quality===3,null],[1,null,{type:'event',target:'canvas',name:'webglcontextlost',cancelable:true}],[.5,'pause',{type:'event',target:'canvas',name:'webglcontextrestored'}]
   ],drive));
   const game=record(file,b,w.policy,{frames:60*22});
   const seen=w.seen;
   finish(id,game,seen);
   need(id,seen.tiers.join()==='1,2,3','tiers 1 > 2 > 3',seen);
   need(id,seen.flags.has('failure')&&seen.last.mode==='pause','the failure notice after a second loss',seen);
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 },
 'context-lost':{
  about:'Coast Run on a 1366x768 dpr 2 screen: the WebGL context is lost in play (pause) and restored (one reload request), then play resumes with P.',
  make(file){
   const id='context-lost';
   const b=new Builder(id,{seed:53,viewport:{width:1366,height:768,dpr:2}});
   b.seconds(1).press('Enter');
   const w=watch(steps([
    [4,'play',{type:'event',target:'canvas',name:'webglcontextlost',cancelable:true}],[1,'pause',{type:'event',target:'canvas',name:'webglcontextrestored'}],[1,null,key('KeyP')]
   ],pilot({seed:53})));
   const game=record(file,b,w.policy,{frames:60*10});
   const seen=w.seen;
   finish(id,game,seen);
   need(id,visits(seen,'play','pause','play')&&!seen.flags.has('failure')&&game.read("sessionStorage.getItem('wildshift.lost')")==='1','a lost and restored context',seen);
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 },
 'pacing-50hz':{
  about:'Ultrawide 2560x1080 display at 50 Hz: the title adapts the refresh estimate, then 20 s of Frontier play stay at the top tier.',
  make(file){
   const id='pacing-50hz';
   const b=new Builder(id,{seed:59,viewport:{width:2560,height:1080,dpr:1}});
   b.rate(50).seconds(5).click('FRONTIER').seconds(.4).press('Space');
   const w=watch(pilot({seed:59}));
   const game=record(file,b,w.policy,{frames:50*20});
   const seen=w.seen;
   finish(id,game,seen);
   need(id,seen.tiers.join()==='3'&&seen.last.mode==='play','tier 3 throughout 50 Hz play',seen);
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 },
 'pacing-30fps':{
  about:'Landscape phone (844x390, dpr 3, notch insets) capped at 30 fps: the title adapts the refresh estimate, Play by tap, 20 s of swiped Coast Run stay at the top tier, then a resize to portrait.',
  make(file){
   const id='pacing-30fps',vp={width:844,height:390,dpr:3};
   const b=new Builder(id,{seed:61,viewport:vp,maxTouchPoints:5,insets:{left:47,right:47,bottom:21}});
   b.rate(30).seconds(5).click('PLAY');
   const drive=pilot({seed:61,touch:true});
   drive.swipeAt.x=422;drive.swipeAt.y=250;
   const w=watch(steps([[18,null,{type:'resize',width:390,height:844}]],drive,30));
   const game=record(file,b,w.policy,{frames:30*21});
   const seen=w.seen;
   finish(id,game,seen);
   need(id,seen.tiers.join()==='3'&&seen.last.mode==='play'&&seen.last.H===844,'tier 3 throughout 30 fps play and the portrait resize',seen);
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 }
};
Object.assign(scenarios,display);

// Rides with the pilot until a trick fits (and, with aura, until it holds
// an Aura), starts one and dives out of it before the landing window, then
// steers into the next obstacle of the ride being practised, preferring
// one type (0 tall, 1 low, 2 high), and no longer jumps or ducks.
function rammer(seed){
 const drive=pilot({seed,tricks:.01});
 let ride=null,prefer=0,aura=false,cooldown=0,phase=0;
 const held=new Set();
 const policy=(game,frame,i,s)=>{
  // Once the pilot is overruled, pass on only the releases of keys it holds.
  const own=drive(game,frame,i,s),ups=own.filter(e=>e.type==='keyup'&&held.delete(e.code));
  const p=game.read(pilotSource);
  const pass=()=>{for(const e of own)if(e.type==='keydown')held.add(e.code);else if(e.type==='keyup')held.delete(e.code);return own};
  if(p.mode!=='play'||p.ride!==ride)return pass();
  const v=Math.max(p.speed,1);
  const near=p.hz.map(h=>({l:Math.round(h.x/p.lane),type:h.type,t:(h.n-p.D)/Math.max(1,v+h.cv)})).filter(h=>Math.abs(h.l)<=1);
  if(phase===0){
   if(p.end<4)phase=2;
   else if(aura&&!p.shield)return pass();
   else if(!p.air&&p.u>2.2*v&&!near.some(h=>h.l===p.target&&h.t>-.1&&h.t<1)){phase=1;cooldown=4;return [...ups,...key('KeyX')]}
   else return pass()
  }
  if(cooldown>0){cooldown--;return ups}
  if(p.air){
   if(phase===1&&p.roll&&!p.roll.abort&&p.air>=.2){phase=2;cooldown=6;policy.dives++;return [...ups,...key('ArrowDown')]}
   return ups
  }
  phase=2;
  if(p.inv>0)policy.saved.add(ride);
  if(near.some(h=>h.l===p.target&&h.t>-.05&&h.t<.6))return ups;
  const ahead=near.filter(h=>h.t>.3&&h.t<2.2).sort((a,b)=>(a.type!==prefer)-(b.type!==prefer)||a.t-b.t)[0];
  if(ahead&&ahead.l!==p.target){cooldown=8;return [...ups,...key(ahead.l<p.target?'ArrowLeft':'ArrowRight')]}
  return ups
 };
 policy.aim=(name,type,withAura)=>{ride=name;prefer=type;aura=withAura;phase=0};
 policy.dives=0;policy.saved=new Set();
 return policy
}

// Practises every ride of a tour from the developer ride browser and
// crashes on it, letting the fall play out to the results each time.
function crashTour(tour,prefer,aura,seed){
 const wild=tour==='frontier',names=wild?frontierRides:coastRides;
 return {
  about:(wild?'Frontier':'Coast Run')+' from the developer ride browser: practise each ride, dive out of a trick before the landing window, steer into an obstacle (first with an Aura on some rides) and let the whole fall play out to the results, then Change Practice Ride to the next; after the last crash, rewind from the results and queue two moves on both axes as time locks back in.',
  make(file){
   const id='crash-'+tour;
   const b=new Builder(id,{seed});
   b.seconds(1);devmode(b).seconds(.4);
   if(wild)b.press('ArrowRight').seconds(.3);
   b.press('Enter').seconds(.6);
   const ram=rammer(seed),crashed=[];
   const list=names.flatMap((name,k)=>[
    [k?.6:0,'rides',()=>{ram.aim(name,prefer[k],aura.includes(name));return tap('Practice '+name)}],
    [0,'fall',s=>{crashed.push(s.ride)}],
    [1,'over',k<names.length-1?tap('Change practice ride'):null]
   ]).concat([
    [0,null,tap('Rewind two seconds, 2 remaining')],
    [0,(s,g)=>g.read('uiState.mode==="rewind"&&reel.age>=rewindDuration-.25'),[...key('ArrowLeft'),...key('ArrowUp'),...key('ArrowRight')]],
    [1,'play',key('KeyP')]
   ]);
   // Runs until a second after the last step rather than for a fixed time.
   const plan=steps(list,ram),w=watch(plan);
   let k=0;const policy=(g,frame)=>w.policy(g,frame,k++);
   const game=record(file,b,policy,{frames:0});
   for(let n=0;n<14*names.length&&!plan.done();n++)proceed(game,b,policy,60);
   proceed(game,b,policy,60);
   const seen=w.seen;
   finish(id,game,seen);
   need(id,crashed.join()===names.join(),'a crash on every ride ('+crashed.join(', ')+')',seen);
   need(id,ram.dives>=names.length/2,'a dive out of a trick on most rides ('+ram.dives+')',seen);
   need(id,aura.every(n=>ram.saved.has(n)),'an Aura save on '+aura.join(', ')+' ('+[...ram.saved].join(', ')+')',seen);
   need(id,plan.done()&&visits(seen,'over','rewind','play','pause'),'a rewind from the last results with queued moves',seen);
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 }
}

const crashes={
 'crash-coast':crashTour('coast',[0,1,1,1,1,1,1,1,0,0],['CLIFFSIDE','FROSTLINE','HIGH STREET'],67),
 'crash-frontier':crashTour('frontier',[0,0,1,1,1,1,1,1,1,1,1,1],['AZURE COAST','NORTH PASS','FIR LINE'],71)
};
Object.assign(scenarios,crashes);

const huntSource=pred=>`(()=>{
 const p=runner,v=Math.max(runState.speed,1),out={mode:uiState.mode,D:runState.D,target:p.target,shield:p.shield,inv:p.inv,hz:[]};
 if(uiState.mode!=='play')return out;
 const sec=section(runState.D);out.ride=sec.wild?sec.wild.name:routes[sec.id].name;
 for(const h of hazards){
  const n=obstacleS(h);
  if(n<runState.D-8||n>runState.D+v*2.4+24)continue;
  const t=(n-runState.D)/Math.max(1,v+closingSpeed(h,n)),k=contactModel(h,n);
  out.hz.push({key:h.s+':'+h.l+':'+h.type,hit:!!h.hit,l:Math.round(actorX(h,n)/LANE),t,ok:!h.hit&&!!(${pred})(h,n,k,runState.D+v*t)})
 }
 return out
})()`

function hunter(seed,ride,targets){
 const drive=pilot({seed,tricks:.01,boost:0});
 const held=new Set(),done=[],reached=new Set();
 let aim=null,cooldown=0;
 const open=()=>targets.filter(g=>!done.includes(g.name));
 const policy=(game,frame,i,s)=>{
  const own=drive(game,frame,i,s),ups=own.filter(e=>e.type==='keyup'&&held.delete(e.code));
  for(const g of targets)if(g.seen&&!reached.has(g.name)&&game.read(g.seen))reached.add(g.name);
  const pass=()=>{for(const e of own)if(e.type==='keydown')held.add(e.code);else if(e.type==='keyup')held.delete(e.code);return own};
  if(!open().length)return pass();
  if(aim){
   const p=game.read(huntSource(aim.goal.pred)),h=p.hz.find(o=>o.key===aim.key);
   if(p.mode!=='play'||!h||h.hit||h.t< -.2){
    if(h&&h.hit&&p.mode==='play')done.push(aim.goal.name);
    aim=null;return pass()
   }
   if(cooldown>0){cooldown--;return ups}
   if(h.l!==p.target&&Math.abs(h.l)<=1){cooldown=6;return [...ups,...key(h.l<p.target?'ArrowLeft':'ArrowRight')]}
   return ups
  }
  for(const goal of open()){
   const p=game.read(huntSource(goal.pred));
   if(p.mode!=='play')return pass();
   if(p.ride!==(goal.ride??ride))continue;
   // While a spent Aura still protects, a target that arrives in time is
   // deflected as well.
   const h=p.hz.filter(o=>o.ok&&(p.shield||p.inv>o.t+.15)&&Math.abs(o.l)<=1&&o.t>.55&&o.t<2).sort((a,b)=>a.t-b.t)[0];
   if(!h)continue;
   aim={goal,key:h.key};cooldown=0;
   return ups
  }
  return pass()
 };
 policy.done=done;policy.reached=reached;
 policy.finished=()=>done.length===targets.length&&targets.every(g=>!g.seen||reached.has(g.name));
 return policy
}

function huntScenario(id,{tour,ride,seed,targets,seconds,tail=1.5,about}){
 return {
  about,
  make(file){
   const b=new Builder(id,{seed});
   b.seconds(1);devmode(b).seconds(.4);
   if(tour==='frontier')b.press('ArrowRight').seconds(.3);
   b.press('Enter').seconds(.6).click('Practice '+ride).wait(1);
   const hunt=hunter(seed,ride,targets),w=watch(hunt);
   let k=0;const policy=(g,frame)=>w.policy(g,frame,k++);
   const game=record(file,b,policy,{frames:0});
   let left=Math.round(tail*60);
   for(let n=0;n<seconds*60&&left>0;n++){proceed(game,b,policy,1);if(hunt.finished())left--}
   const seen=w.seen;
   finish(id,game,seen);
   need(id,hunt.done.length===targets.length,'every target ('+targets.map(t=>t.name).join(', ')+'), hit '+hunt.done.join(', '),seen);
   for(const t of targets)if(t.seen)need(id,hunt.reached.has(t.name),t.name+' ('+t.seen+')',seen);
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 }
}

// A train rolls off the rails whole only in the open, so the predicted
// contact must stay clear of platforms, galleries, the bridge and an
// undecided side route within a few metres either way.
const openTrain="(h,n,k,at)=>{if(k!=='train'||h.coach)return false;const f=line.forks.get(section(at).start);"+
 "if(f&&f.choice!==-1&&at-3<f.to&&at+16+.552*runState.speed>f.from)return false;return [-3,0,3].every(d=>!railCovered({nose:at+d,d:at+d,h}))}";

const gaps={
 'aura-high-street':huntScenario('aura-high-street',{tour:'coast',ride:'HIGH STREET',seed:83,seconds:80,
  about:'Practice HIGH STREET into CLIFFSIDE #2, keeping each Aura for a target: a trench or pipe-laying work crew and a police stop on the street, then a feeder cabinet, a stack of sleepers and an express train met head-on on the open viaduct, which rolls off the rails whole.',
  targets:[
   {name:'work crew',pred:"(h,n,k)=>k==='work'&&(h.variant%4===0||h.variant%4===3)"},
   {name:'police stop',pred:"(h,n,k)=>k==='stop'"},
   {name:'feeder',ride:'CLIFFSIDE',pred:"(h,n,k)=>k==='feeder'"},
   {name:'sleepers',ride:'CLIFFSIDE',pred:"(h,n,k)=>k==='sleepers'"},
   {name:'train in the open',ride:'CLIFFSIDE',pred:openTrain,seen:"line.impacts.some(q=>q.kind==='train'&&!q.burst)"}
  ]}),
 'aura-copper-strand':huntScenario('aura-copper-strand',{tour:'coast',ride:'COPPER STRAND',seed:97,seconds:45,
  about:'Practice COPPER STRAND keeping each Aura for a target: a rescue crew carrying a board, a cooler and a sandcastle.',
  targets:[
   {name:'sandcastle',pred:"(h,n,k)=>k==='castle'"},
   {name:'rescue crew',pred:"(h,n,k)=>k==='rescue'"},
   {name:'cooler',pred:"(h,n,k)=>k==='cooler'"}
  ]}),
 'aura-cloud-sea':huntScenario('aura-cloud-sea',{tour:'coast',ride:'CLOUD SEA',seed:101,seconds:45,
  about:'Practice CLOUD SEA keeping each Aura for a target: a prop plane and a speed-wing pilot.',
  targets:[
   {name:'prop plane',pred:"(h,n,k)=>k==='plane'"},
   {name:'speed wing',pred:"(h,n,k)=>k==='pilot'"}
  ]}),
 'aura-cinder-cone':huntScenario('aura-cinder-cone',{tour:'frontier',ride:'CINDER CONE',seed:103,seconds:45,
  about:'Practice CINDER CONE keeping each Aura for a target: a steam main that uncouples and vents, and a basalt column.',
  targets:[
   {name:'steam main',pred:"(h,n,k)=>k==='steam'"},
   {name:'basalt',pred:"(h,n,k)=>k==='basalt'"}
  ]}),
 'mouse-synth':{
  about:'A desktop mouse on a device that cannot decode the recorded stems: hover and press on title, tour and pause buttons by mouse (a touch hover is ignored), the synthesized score through the title and a short Coast Run with a pause.',
  make(file){
   const id='mouse-synth';
   const b=new Builder(id,{seed:107,decodeFail:true});
   const pointer=(type,label,pointerType='mouse')=>({type,x:0,y:0,pointerType,target:{label}});
   const press=label=>[pointer('pointerdown',label),pointer('pointerup',label),tap(label)];
   const hovered=new Set();
   const w=watch(steps([
    [1.5,null,pointer('pointerenter','PLAY')],[.4,null,pointer('pointerleave','PLAY')],
    [.3,null,pointer('pointerenter','FRONTIER','touch')],[.3,null,pointer('pointerleave','FRONTIER')],
    [.3,null,pointer('pointerenter','FRONTIER')],[.3,null,pointer('pointerdown','FRONTIER')],[.3,null,[pointer('pointerup','FRONTIER'),pointer('pointerleave','FRONTIER')]],
    [.3,null,pointer('pointerenter','COAST RUN')],[.3,null,press('COAST RUN')],[.4,null,pointer('pointerenter','PLAY')],[.3,null,press('PLAY')],
    [4,'play',key('KeyP')],[.5,'pause',pointer('pointerenter','RESUME')],[.4,null,press('RESUME')],[3,'play',null]
   ],pilot({seed:107})));
   const policy=(g,frame,i)=>{const out=w.policy(g,frame,i),h=g.read('uiState.hover');if(h)hovered.add(h);return out};
   const game=record(file,b,policy,{frames:60*14});
   const seen=w.seen;
   finish(id,game,seen);
   need(id,visits(seen,'home','play','pause','play'),'the title, a run and a pause by mouse',seen);
   need(id,hovered.size>=3,'mouse hover on at least three buttons ('+[...hovered].join(', ')+')',seen);
   need(id,!game.read('recordings.enabled'),'the synthesized score after the stems failed to decode',seen);
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 }
};
const windowSource=`(()=>{
 const p=runner,v=Math.max(runState.speed,1),now=timeAt(runState.D),out={mode:uiState.mode,D:runState.D,target:p.target,shield:p.shield,inv:p.inv,x:p.x/LANE,hz:[]};
 if(uiState.mode!=='play')return out;
 const sec=section(runState.D);out.ride=sec.wild?sec.wild.name:routes[sec.id].name;
 for(const h of hazards){
  const n=obstacleS(h);
  if(n<runState.D-12||n>runState.D+v*3.4+30)continue;
  const back=obstacleDepth(h);
  const front=h.id===9?(h.activity==='paddler'||!h.type?1.25:Math.min(.9,back)):h.id===8?(h.type?1.19:1.73):h.id===3&&!h.type?2.05:h.id===6&&!h.type?1.38:h.id===1?airFront(h):h.id===5?1:.43;
  const solve=off=>{let lo=runState.D,hi=runState.D+v*4+40;if(obstacleS(h,lo)+off<=lo)return lo;for(let j=0;j<48;j++){const m=(lo+hi)/2;if(obstacleS(h,m)+off>m)lo=m;else hi=m}return hi};
  const a=solve(-front),b=solve(back);
  if(b<=runState.D&&!h.hit)continue;
  out.hz.push({key:h.s+':'+h.l+':'+h.type,hit:!!h.hit,l:Math.round(actorX(h,a)/LANE),t0:timeAt(a)-now,t1:timeAt(b)-now,kind:contactModel(h,a)})
 }
 return out
})()`
const wetKinds=['boat','floats','surfer','porpoise'];
const lateSpraySource=`(()=>{
 if(uiState.mode!=='fall')return false;
 const sprays={boat:[[.565,7],[.521,4],[.442,4],[.507,4]],floats:[[.567,4],[.493,4]],surfer:[[.594,7],[.473,4]],porpoise:[[.62,7]]};
 const lands={boat:.565,floats:.567,surfer:.594,porpoise:.62};
 for(const q of line.impacts){
  const land=lands[q.kind],t=contactAge(q);
  if(land===undefined||t<0||t>=contactLife)continue;
  const reach=1-Math.exp(-11.5*t),ahead=t*(25.2-22.72*t)+Math.max(0,q.d-q.nose+.36)*reach,travel=runState.D-q.d,age=Math.max(0,t-land);
  const s=q.nose+travel+mix(ahead,2.38,step(land-.231,land,t))-travel*age*age/((age+.032)*Math.max(.01,t));
  if(Math.max(step(.826,1.147,t),step(cam.z-4.063,cam.z-1.883,runState.D-s))>=1)continue;
  for(const [splash,n] of sprays[q.kind]){
   const a=t-splash+.051;
   if(a<=.394)continue;
   for(const b of [-1,1])for(let j=0;j<n;j++){
    const seed=13.376*j+b*3.441+splash*173.7,u=(a-.026*(1+Math.cos(seed)))/(.301+.061*Math.sin(seed*1.334));
    if(u>0&&u<1)return true
   }
  }
 }
 return false
})()`

// Spends an Aura on an obstacle A timed so that its recovery ends between
// a floating obstacle B and an obstacle C in the next lane of the same
// row: B is deflected, then a late swerve into C ends the run. The fall
// stops the course clock while B's reaction plays on in view.
function splasher(seed,ride,lead){
 const drive=pilot({seed,tricks:.01,boost:0});
 const held=new Set();
 let plan=null,cooldown=0;
 const policy=(game,frame,i,s)=>{
  const own=drive(game,frame,i,s),ups=own.filter(e=>e.type==='keyup'&&held.delete(e.code));
  const pass=()=>{for(const e of own)if(e.type==='keydown')held.add(e.code);else if(e.type==='keyup')held.delete(e.code);return own};
  policy.fine=false;
  if(game.read(lateSpraySource))policy.late=true;
  if(policy.late)return ups;
  if(policy.fell){policy.fine=game.read('line.impacts.some(q=>contactAge(q)>.75&&contactAge(q)<1)');return ups}
  const p=game.read(windowSource);
  if(p.mode==='fall'){policy.fell=true;return ups}
  if(p.mode!=='play'||p.ride!==ride){plan=null;return pass()}
  const find=k=>p.hz.find(o=>o.key===k);
  if(!plan){
   if(!p.shield)return pass();
   const clear=(l,from,to,not)=>!p.hz.some(o=>!o.hit&&o.l===l&&o.t1>from&&o.t0<to&&!not.includes(o.key));
   for(const B of p.hz.filter(o=>!o.hit&&wetKinds.includes(o.kind)&&Math.abs(o.l)<=1&&o.t0>1.9))
    for(const C of p.hz.filter(o=>!o.hit&&Math.abs(o.l-B.l)===1&&Math.abs(o.l)<=1&&o.t1>B.t0+.03&&o.t0<B.t1)){
     const A=p.hz.find(o=>!o.hit&&o!==B&&o!==C&&Math.abs(o.l)<=1&&o.t0>.5&&o.t0+1.65>B.t0+.004&&o.t0+1.65<C.t1-.006&&
      clear(o.l,o.t0-.45,o.t0,[o.key]));
     if(A){plan={A:A.key,B:B.key,C:C.key,step:0};policy.plans++;break}
    }
   if(!plan)return pass()
  }
  const A=find(plan.A),B=find(plan.B),C=find(plan.C);
  if(!B||!C||plan.step===0&&(!A||!A.hit&&A.t1<0)){plan=null;return pass()}
  if(plan.step===0&&A.hit)plan.step=1;
  if(plan.step===0&&!p.shield||plan.step===1&&(p.shield||B.t1<0&&!B.hit)){plan=null;return pass()}
  if(plan.step===1&&B.t0<.5)policy.fine=true;
  if(plan.step===1&&C.t1<=lead){plan.step=2;return [...ups,...key(C.l<B.l?'ArrowLeft':'ArrowRight')]}
  if(plan.step===0&&A.t0>.25+.35*Math.abs(A.l-p.target))return pass();
  if(cooldown>0){cooldown--;return ups}
  // Obstacles met on the way to B are deflected by the spent Aura.
  const lane=plan.step===0?A.l:plan.step===1?B.l:p.target,next=p.target+Math.sign(lane-p.target);
  if(lane!==p.target&&(plan.step>0||!p.hz.some(o=>!o.hit&&o!==A&&o.l===next&&o.t1>-.05&&o.t0<.4))){cooldown=6;return [...ups,...key(lane<p.target?'ArrowLeft':'ArrowRight')]}
  return ups
 };
 policy.plans=0;policy.late=false;policy.fell=false;policy.fine=false;
 return policy
}
function splashScenario(id,{tour,ride,seed,lead,seconds,about}){
 return {
  about,
  make(file){
   const b=new Builder(id,{seed});
   b.seconds(1);devmode(b).seconds(.4);
   if(tour==='frontier')b.press('ArrowRight').seconds(.3);
   b.press('Enter').seconds(.6).click('Practice '+ride).wait(1);
   const sp=splasher(seed,ride,lead),w=watch(sp);
   let k=0;const policy=(g,frame)=>w.policy(g,frame,k++);
   const game=record(file,b,policy,{frames:0});
   // Tenth-frame steps time the swerve and catch the late spray.
   for(let n=0;n<seconds*60&&!sp.late;n++){
    proceed(game,b,policy,1,sp.fine?b.interval/10:b.interval);
    if(sp.fell&&game.read('uiState.mode')!=='fall')break
   }
   if(sp.late)proceed(game,b,policy,30);
   const seen=w.seen;
   finish(id,game,seen);
   need(id,sp.late,'a late landing spray in view during a fall ('+sp.plans+' plans)',seen);
   return {replay:b.toJSON(),outcome:outcome(game)}
  }
 }
}
// The swerve lead was found by trial: .17 s misses the pier and .18 s
// leaves the float's lane before the float is reached.
gaps['splash-spillway']=splashScenario('splash-spillway',{tour:'frontier',ride:'SPILLWAY',seed:89,lead:.175,seconds:60,
 about:'Practice SPILLWAY: an Aura spent on a pier so its recovery ends between a deflected float and the pier beside it, then a late swerve into that pier; the fall stops the course while the float splashes down in view.'});
Object.assign(scenarios,gaps);

module.exports={scenarios,driver,pilot,observeSource,pilotSource}
