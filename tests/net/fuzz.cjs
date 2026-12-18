#!/usr/bin/env node
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads')
const replays=require('./replay.cjs')
const {Game}=require('./loader.cjs')
const {compareBuilds}=require('./compare.cjs')
const {driver}=require('./scenarios.cjs')

const GENERATOR='wildshift-fuzz@1'
const DEFAULT_SECONDS=12
const DEFAULT_SEEDS='1-10'

function rng(seed){
 let a=0x9e3779b9,b=0x243f6a88,c=0xb7e15162,d=seed>>>0;
 const next=()=>{
  a>>>=0;b>>>=0;c>>>=0;d>>>=0;
  let t=(a+b)|0;a=b^b>>>9;b=c+(c<<3)|0;c=c<<21|c>>>11;d=d+1|0;t=t+d|0;c=c+t|0;
  return (t>>>0)/4294967296
 };
 for(let i=0;i<16;i++)next();
 const r={
  next,
  range:(lo,hi)=>lo+next()*(hi-lo),
  int:(lo,hi)=>lo+Math.floor(next()*(hi-lo+1)),
  chance:p=>next()<p,
  pick:list=>list[Math.floor(next()*list.length)],
  weighted(table){
   let total=0;for(const [w] of table)total+=w;
   let x=next()*total;
   for(const [w,v] of table)if((x-=w)<0)return v;
   return table.at(-1)[1]
  },
  fork:()=>rng(Math.floor(next()*4294967296))
 };
 return r
}

const devices=[
 [6,{width:1366,height:768},[1,1,2],0],[4,{width:1920,height:1080},[1,2],0],[3,{width:1280,height:720},[1,2],0],
 [2,{width:2560,height:1440},[1,2],0],[1,{width:1024,height:640},[1,2],0],[1,{width:3440,height:1440},[1],0],
 [4,{width:390,height:844},[3],5,{top:47,bottom:34}],[3,{width:360,height:800},[2,3],5,{top:24}],
 [2,{width:414,height:896},[2,3],5,{top:44,bottom:34}],[2,{width:375,height:667},[2],5],
 [2,{width:844,height:390},[3],5,{left:47,right:47,bottom:21}],[1,{width:667,height:375},[2],5],
 [2,{width:768,height:1024},[2],5],[2,{width:1180,height:820},[2],5,{bottom:20}],[1,{width:320,height:568},[2],5]
]

const corrupt=['','NaN','null','undefined','-1','{','[','"text"','[null,{}]','{"stamps":"x","coat":-9}',
 '{"stamps":4294967295,"coat":99,"duels":-5,"flow":1e20}','[{"metres":1.5,"coins":-2,"style":0,"peak":0}]','9'.repeat(40),'x'.repeat(3000),'7']
// These stop the render loop on the title (an Infinity best score reaches the
// mesh font), which ends the seed's coverage, so they are kept rare.
const fatal=['1e400','Infinity','-Infinity']

function runRows(r){
 const rows=[];
 for(let i=r.int(0,12);i>0;i--)rows.push({metres:r.int(0,9000),coins:r.int(0,400),style:r.int(0,30000),peak:r.int(0,60)});
 return JSON.stringify(rows)
}
function makeStorage(r){
 const kind=r.weighted([[40,'empty'],[30,'returning'],[14,'corrupt'],[10,'legacy'],[6,'mixed']]);
 if(kind==='empty')return {kind,storage:{}};
 const values={
  best:()=>String(r.int(0,6000)),frontier:()=>String(r.int(0,6000)),mute:()=>r.pick(['0','1']),
  log:()=>JSON.stringify({stamps:r.int(0,(1<<22)-1)&r.pick([0,0x3ff,0x3fffff,r.int(0,(1<<22)-1)]),coat:r.int(0,6),duels:r.int(0,40),flow:r.int(0,300)}),
  'runs.coast':()=>runRows(r),'runs.frontier':()=>runRows(r),'shield.v2':()=>String(r.int(0,4))
 };
 const storage={},keys=Object.keys(values).filter(()=>r.chance(.7));
 for(const k of keys){
  const bad=kind==='corrupt'||kind==='mixed'&&r.chance(.4);
  const prefix=kind==='legacy'||kind==='mixed'&&r.chance(.3)?'skybreak.':'wildshift.';
  storage[prefix+k]=bad?r.chance(.03)?r.pick(fatal):r.pick(corrupt):values[k]()
 }
 if(kind==='mixed'&&r.chance(.5))storage['wildshift.best']=String(r.int(0,6000)),storage['skybreak.best']=String(r.int(0,6000));
 return {kind,storage}
}

function makeEnv(r){
 const [,viewport,dprs,touch,insets]=r.weighted(devices.map(d=>[d[0],d]));
 const env={seed:r.int(1,2147483646),viewport:{...viewport,dpr:r.pick(dprs)}};
 if(touch&&r.chance(.85))env.maxTouchPoints=touch;
 if(insets&&r.chance(.7))env.insets=insets;
 const {kind,storage}=makeStorage(r);
 if(Object.keys(storage).length)env.storage=storage;
 if(r.chance(.08))env.session={'wildshift.lost':'1'};
 env.sampleRate=r.weighted([[6,48000],[4,44100],[1,96000],[1,22050],[1,16000]]);
 env.worker=r.chance(.7);
 env.activated=r.chance(.3);
 if(r.chance(.3))env.start=Math.round(r.range(0,5e6)*1000)/1000;
 if(r.chance(.25))env.hardwareConcurrency=r.pick([1,2,4,6,12,16]);
 if(r.chance(.2))env.decodeMs=r.pick([0,5,250,1200]);
 if(r.chance(.2))env.workerMs=r.pick([1,16,120]);
 if(r.chance(.2))env.idleBudgetMs=r.pick([0.5,2,16,50]);
 if(r.chance(.08))env.openGame=false;
 return {env,storage:kind}
}

function makeClock(r){
 const hz=r.weighted([[10,60],[3,50],[3,30],[3,120],[3,144],[1,75],[1,90]]);
 const jitter=r.weighted([[5,0],[3,.03],[3,.12],[1,.45]]);
 const stall=r.weighted([[3,0],[4,1/1200],[2,1/300]]);
 const change=r.chance(.2)?{at:r.range(3000,20000),hz:r.pick([30,60,120,144,240])}:null;
 const clock={hz,jitter,stall,change,override:[],now:0,
  next(){
   let ms;
   if(clock.override.length)ms=clock.override.shift();
   else if(stall&&r.chance(stall))ms=r.range(60,900);
   else{
    const f=change&&clock.now>=change.at?change.hz:hz;
    ms=1000/f*(1+jitter*(2*r.next()-1))
   }
   ms=Math.max(1,Math.round(ms*1000)/1000);
   clock.now+=ms;return ms
  }
 };
 return clock
}

const playKeys=[[8,'ArrowLeft'],[8,'ArrowRight'],[6,'ArrowUp'],[5,'ArrowDown'],[3,'KeyA'],[3,'KeyD'],[2,'KeyW'],[2,'KeyS'],
 [4,'Space'],[3,'ShiftLeft'],[1,'ShiftRight'],[3,'KeyX'],[1,'Enter'],[1,'KeyF'],[1,'KeyM'],[1,'KeyR'],[1,'KeyP'],[1,'Escape'],[1,'KeyQ'],[1,'Tab']]
const menuKeys=[[4,'ArrowLeft'],[4,'ArrowRight'],[2,'ArrowUp'],[2,'ArrowDown'],[3,'Enter'],[3,'Space'],[3,'Escape'],[2,'KeyP'],[1,'KeyM'],[1,'KeyF'],[1,'KeyR'],[1,'KeyA'],[1,'KeyD']]
const swipeVector={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}

const RIDES=22,COAST_RIDES=10
const tap=code=>[{type:'keydown',code},{type:'keyup',code}]

// Inputs come from a director over the lane-steering driver. It reads the
// baseline game while recording; only the events it emits are kept.
class Director{
 constructor(r,env,seed){
  this.r=r;this.env=env;this.queue=[];this.busy=0;this.dwell=0;this.mode=null;this.since=0;
  this.touch=!!env.maxTouchPoints;this.noDodge=-1;this.coverage={modes:new Set(),rides:new Set(),practice:[],actions:{}};
  this.drive=driver({seed:r.int(1,1e9),swipeShare:this.touch?r.pick([.7,1]):r.pick([0,0,.2,.5]),
   jumpEvery:r.pick([[1.4,3.2],[.8,2],[2.5,5]]),lazy:r.int(0,3),dodge:(g,frame)=>frame>=this.noDodge});
  this.chaos=r.pick([.15,.35,.6,1.1]);
  this.style=r.weighted([[55,'hop'],[20,'stay'],[15,'title'],[10,'menus']]);
  this.stay=[r.range(1,2),r.range(2.5,4.5)];
  // Practice targets are not random: the first two of seed s are rides 7s
  // and 7s+11 (mod 22), so seeds 1-11 between them aim at every ride once.
  // Only the title style starts without one.
  this.seed=seed;this.targets=0;this.slotKey=null;this.hopAt=Infinity;
  this.size={width:env.viewport.width,height:env.viewport.height}
 }
 nextTarget(){const j=this.targets++,g=(7*this.seed+11*j+3*Math.floor(j/2))%RIDES;return {frontier:g>=COAST_RIDES,slot:g<COAST_RIDES?g:g-COAST_RIDES}}
 note(name){this.coverage.actions[name]=(this.coverage.actions[name]||0)+1}
 at(frame,item){this.queue.push([frame,item])}
 hold(f,frames){this.busy=Math.max(this.busy,f+frames)}
 tap(frame,code,hold=this.r.int(1,6),extra={}){this.at(frame,{type:'keydown',code,...extra});this.at(frame+hold,{type:'keyup',code})}
 click(re){return game=>{const l=game.host.labelsInUI().filter(x=>re.test(x));return l.length?{type:'click',label:this.r.pick(l)}:null}}
 when(mode,fn){return game=>game.read('uiState.mode')===mode?fn(game):null}
 point(){
  const {width,height}=this.size;
  return [Math.round(width*this.r.range(.15,.85)),Math.round(height*this.r.range(.3,.85))]
 }
 swipe(frame,dir,{pointerType=this.touch?'touch':this.r.pick(['mouse','touch','pen']),steps=this.r.int(1,4)}={}){
  const [x,y]=this.point(),[vx,vy]=swipeVector[dir],len=this.r.range(30,160),id=this.r.int(2,40);
  this.at(frame,{type:'pointerdown',x,y,pointerType,id});
  for(let i=1;i<=steps;i++)this.at(frame+i,{type:'pointermove',x:Math.round(x+vx*len*i/steps),y:Math.round(y+vy*len*i/steps),pointerType,id,buttons:1});
  this.at(frame+steps+1,this.r.chance(.1)?{type:'pointercancel',x,y,pointerType,id}:{type:'pointerup',x:Math.round(x+vx*len),y:Math.round(y+vy*len),pointerType,id})
 }

 // From the ride browser or the developer panel to a practice start of the
 // next target; each step checks the mode it expects and otherwise skips.
 toRide(f){
  const r=this.r,t=this.nextTarget();
  let k=f;
  this.at(k,this.when('rides',g=>g.read('runState.expedition')!==t.frontier?tap(r.pick(['Escape','KeyP'])):null));
  k+=r.int(3,15);
  // KeyD would be taken as the start of DEVMODE here, so Frontier is ArrowRight only.
  this.at(k,this.when('dev',g=>g.read('runState.expedition')!==t.frontier||r.chance(.2)?tap(t.frontier?'ArrowRight':r.pick(['ArrowLeft','KeyA'])):null));
  k+=r.int(3,15);
  this.at(k,this.when('dev',g=>r.chance(.6)?tap(r.pick(['Enter','Space'])):this.click(/^BROWSE RIDES$/)(g)??tap('Enter')));
  k+=r.int(4,25);
  this.at(k,this.when('rides',g=>{
   const n=g.read('rideList().length'),slot=Math.min(t.slot,n-1);
   if(r.chance(.55)){
    const label='Practice '+g.eval('(runState.expedition?frontier:routes)[rideList()['+slot+']].name');
    if(g.host.labelsInUI().includes(label))return {type:'click',label}
   }
   const c=g.read('uiState.rideCursor'),d=((slot-c)%n+n)%n,right=d<=n/2,out=[];
   for(let i=right?d:n-d;i>0;i--)out.push(...tap(right?r.pick(['ArrowRight','KeyD']):r.pick(['ArrowLeft','KeyA'])));
   return [...out,...tap(r.pick(['Enter','Space']))]
  }));
  this.hold(f,k-f+4);this.note('ride');
  return k
 }
 practiceStart(f){
  const r=this.r;
  let k=f;
  for(const code of ['KeyD','KeyE','KeyV','KeyM','KeyO','KeyD','KeyE']){this.tap(k,code,1);k+=r.int(2,5)}
  this.toRide(k+r.int(3,12));this.note('practice')
 }
 hop(f){
  const r=this.r,how=r.pick(['Escape','KeyP','label']);
  if(how==='label')this.at(f,this.click(/^Pause$/));else this.tap(f,how,1);
  const k=f+r.int(4,20);
  this.at(k,this.click(/^Change practice ride$/));
  this.toRide(k+r.int(4,20));this.note('hop')
 }
 ridePick(f){
  if(this.r.chance(.75))return this.toRide(f);
  let k=f;
  for(let i=this.r.int(0,8);i>0;i--){this.tap(k,this.r.pick(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown']),1);k+=this.r.int(2,6)}
  this.tap(k,this.r.pick(['Enter','Space']));this.hold(k,4)
 }

 chaosAction(f,game,clock){
  const r=this.r;
  const kind=r.weighted([[30,'key'],[14,'swipe'],[9,'label'],[8,'pause'],[18,'crash'],[3,'rewind'],[5,'resize'],[4,'blur'],
   [4,'hidden'],[1,'context'],[3,'repeat'],[2,'modifier'],[2,'touch'],[2,'secondary'],[2,'tap']]);
  this.note(kind);
  if(kind==='key')this.tap(f,r.weighted(playKeys));
  else if(kind==='swipe')this.swipe(f,r.pick(['left','right','up','down']));
  else if(kind==='label'){this.at(f,this.click(/./));this.hold(f,2)}
  else if(kind==='pause'){
   const how=r.pick(['Escape','KeyP','label']);
   if(how==='label')this.at(f,this.click(/^Pause$/));else this.tap(f,how);
   this.hold(f,r.int(10,180))
  }
  else if(kind==='crash'){this.noDodge=f+r.int(90,480);this.hold(f,30)}
  else if(kind==='rewind'){this.tap(f,'KeyR');this.hold(f,10)}
  else if(kind==='resize'){
   const {width,height}=this.size,rotate=r.chance(.5);
   const w=rotate?height:Math.max(280,Math.round(width*r.range(.5,1.4))),h=rotate?width:Math.max(240,Math.round(height*r.range(.5,1.4)));
   const ev={type:'resize',width:w,height:h};
   if(r.chance(.25))ev.dpr=r.pick([1,1.5,2,3]);
   this.size={width:w,height:h};this.at(f,ev)
  }
  else if(kind==='blur'){this.at(f,{type:'blur'});this.at(f+r.int(1,120),{type:'focus'});this.hold(f,10)}
  else if(kind==='hidden'){
   const gaps=r.int(1,12);
   this.at(f,{type:'visibilitychange',hidden:true});
   this.at(f+1,()=>{for(let i=0;i<gaps;i++)clock.override.push(r.pick([250,1000,1000,1000,5000]));return null});
   this.at(f+gaps+2,{type:'visibilitychange',hidden:false});this.hold(f,gaps+4)
  }
  else if(kind==='context'){
   this.at(f,{type:'event',target:'canvas',name:'webglcontextlost',cancelable:true,fields:{statusMessage:''}});
   if(r.chance(.5))this.at(f+r.int(5,90),{type:'event',target:'canvas',name:'webglcontextrestored',fields:{statusMessage:''}});
   this.hold(f,20)
  }
  else if(kind==='repeat'){
   const code=r.pick(['ArrowLeft','ArrowRight','ArrowUp','Space']),n=r.int(2,8);
   this.at(f,{type:'keydown',code});
   for(let i=1;i<=n;i++)this.at(f+i*2,{type:'keydown',code,repeat:true});
   this.at(f+n*2+1,{type:'keyup',code})
  }
  else if(kind==='modifier'){
   const mod=r.pick(['ctrl','alt','meta','shift']);
   this.tap(f,r.pick(['ArrowLeft','ArrowRight','KeyR','KeyM','Space']),2,{[mod]:true})
  }
  else if(kind==='touch'){
   const [x,y]=this.point(),id=r.int(0,5);
   this.at(f,{type:'touchstart',touches:[{id,x,y}]});
   this.at(f+r.int(1,6),{type:'touchend',touches:[],changed:[{id,x,y}]})
  }
  else if(kind==='secondary'){
   const [x,y]=this.point();
   this.at(f,{type:'pointerdown',x,y,pointerType:'touch',id:91,primary:false});
   this.at(f+1,{type:'pointermove',x:x+80,y,pointerType:'touch',id:91,primary:false,buttons:1});
   this.at(f+2,{type:'pointerup',x:x+80,y,pointerType:'touch',id:91,primary:false})
  }
  else if(kind==='tap'){
   const [x,y]=this.point(),pointerType=this.touch?'touch':'mouse';
   this.at(f,{type:'pointerdown',x,y,pointerType,id:5});this.at(f+1,{type:'pointerup',x,y,pointerType,id:5})
  }
 }

 menu(f,game,mode,stuck){
  const r=this.r,leave=stuck||r.chance(this.style==='menus'?.25:.6);
  if(mode==='home'){
   if(!leave){
    const what=r.weighted([[3,'tour'],[3,'label'],[1,'mute'],[1,'fps']]);
    if(what==='tour')this.tap(f,r.pick(['ArrowLeft','ArrowRight']));
    else if(what==='label')this.at(f,this.click(/^(How to play|Mute|Unmute|COAST RUN|FRONTIER|Gear and field log|Best runs)$/));
    else this.tap(f,what==='mute'?'KeyM':'KeyF');
    return
   }
   const how=(this.style==='hop'||this.style==='stay')&&!stuck?'practice':r.weighted([[30,'key'],[20,'play'],[this.style==='title'?0:50,'practice'],[15,'tour']]);
   this.note('start-'+how);
   if(how==='key')this.tap(f,r.pick(['Space','Enter']));
   else if(how==='play')this.at(f,this.click(/^PLAY$/));
   else if(how==='practice')this.practiceStart(f);
   else{this.tap(f,r.pick(['ArrowLeft','ArrowRight']));this.at(f+r.int(3,20),this.click(/^PLAY$/))}
   return
  }
  if(mode==='fall'){
   const how=r.weighted([[3,'wait'],[6,'KeyR'],[2,'label'],[3,'Enter'],[1,'Space']]);
   this.note('fall-'+how);
   if(how==='label')this.at(f,this.click(/^Rewind/));else if(how!=='wait')this.tap(f,how);
   return
  }
  if(mode==='over'){
   const how=r.weighted([[5,'retry'],[3,'Space'],[2,'Enter'],[1,'home'],[1,'scores'],[this.style==='hop'?4:1,'rides'],[1,'KeyR'],[1,'any']]);
   this.note('over-'+how);
   if(how==='retry')this.at(f,this.click(/^TRY AGAIN$/));
   else if(how==='home')this.at(f,this.click(/^Main menu$/));
   else if(how==='scores')this.at(f,this.click(/^Best runs$/));
   else if(how==='rides'){this.at(f,this.click(/^Change practice ride$/));this.toRide(f+r.int(4,30))}
   else if(how==='any')this.at(f,this.click(/./));
   else this.tap(f,how);
   return
  }
  if(mode==='pause'){
   const how=r.weighted([[3,'Escape'],[2,'KeyP'],[2,'Space'],[1,'Enter'],[3,'resume'],[1,'any']]);
   if(how==='resume')this.at(f,this.click(/^RESUME$/));else if(how==='any')this.at(f,this.click(/./));else this.tap(f,how);
   return
  }
  if(mode==='rewind'){
   if(r.chance(.15)){this.tap(f,r.pick(['Escape','KeyP']));this.tap(f+r.int(5,60),r.pick(['Escape','Space','Enter']));return}
   if(r.chance(.2))this.at(f,this.click(/^Resume rewind$/));
   if(this.touch&&r.chance(.6))this.swipe(f,r.pick(['left','right','up','down']));
   else this.tap(f,r.pick(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown']));
   return
  }
  if(mode==='rides'){
   if(leave&&r.chance(.1)){this.tap(f,r.pick(['Escape','KeyP']));return}
   return this.ridePick(f)
  }
  if(mode==='dev'){
   if(!leave){
    if(r.chance(.5))this.tap(f,r.pick(['ArrowLeft','ArrowRight']));else this.at(f,this.click(/./));
    return
   }
   if(r.chance(.85))this.toRide(f);else this.tap(f,'Escape');
   return
  }
  if(!leave){
   if(r.chance(.5))this.tap(f,r.weighted(menuKeys));else this.at(f,this.click(/./));
   return
  }
  if(mode==='shields'){
   if(r.chance(.5))this.tap(f,r.pick(['Enter','Space','Escape','KeyP']));
   else this.at(f,this.click(/^(USE AURA|Cancel aura selection)$/));
   return
  }
  if(r.chance(.5))this.tap(f,r.pick(['Escape','KeyP','Enter','Space']));
  else this.at(f,this.click(/^(Back|BACK|DONE|GOT IT|RESULTS|Main menu)$/))
 }

 step(game,f,clock){
  const r=this.r,mode=game.read('uiState.mode'),out=[];
  if(mode!==this.mode){this.mode=mode;this.since=f;this.dwell=r.int(...(mode==='play'?[0,0]:mode==='fall'?[20,90]:[8,this.style==='menus'?160:80]));this.coverage.modes.add(mode)}
  if(mode==='play'){
   const p=game.eval("runState.practice&&[runState.expedition?'F':'C',runState.practice.slot,runState.practice.start]"),key=p&&p.join(':');
   if(key!==this.slotKey){
    this.slotKey=key;
    if(p){this.coverage.practice.push(p[0]+p[1]);this.hopAt=this.style==='hop'?f+Math.round(r.range(...this.stay)*clock.hz):Infinity}
   }
   if(f%30===0)this.coverage.rides.add(game.eval("runState.expedition?'F'+frontierSection(runState.D).index:'C'+section(runState.D).id"))
  }
  for(const ev of this.drive(game,f))out.push(ev);
  const idle=f>=this.busy&&!this.queue.some(([at])=>at>=f);
  if(idle){
   if(mode==='play'){
    if(f>=this.hopAt){this.hopAt=Infinity;this.hop(f)}
    else if(r.chance(this.chaos/clock.hz))this.chaosAction(f,game,clock)
   }
   else if(f-this.since>=this.dwell){
    const stuck=f-this.since>360;
    this.menu(f,game,mode,stuck);
    this.since=f;this.dwell=r.int(6,mode==='rewind'?20:70)
   }
  }
  const due=this.queue.filter(([at])=>at<=f);
  this.queue=this.queue.filter(([at])=>at>f);
  due.sort((a,b)=>a[0]-b[0]);
  for(const [,item] of due){
   const ev=typeof item==='function'?item(game):item;
   if(Array.isArray(ev))out.push(...ev);else if(ev)out.push(ev)
  }
  return out
 }
}

function generate(build,seed,{seconds=20}={}){
 const root=rng(seed),setup=root.fork(),timing=root.fork(),inputs=root.fork();
 const {env,storage}=makeEnv(setup);
 const clock=makeClock(timing);
 const director=new Director(inputs,env,seed);
 const replay={format:replays.FORMAT,name:'fuzz-'+seed,about:GENERATOR+' seed '+seed+', '+seconds+' s; '+
  clock.hz+' Hz, jitter '+clock.jitter+(clock.change?', '+clock.change.hz+' Hz from '+Math.round(clock.change.at)+' ms':'')+', storage '+storage,
  env,frames:[],events:[]};
 const game=new Game(build,env,{projection:{hooks:{},project:()=>null}});
 game.load();
 const boot=inputs.int(15,150);
 for(let f=0;clock.now<seconds*1000;f++){
  const events=f<boot?[]:director.step(game,f,clock);
  const ms=clock.next();
  const last=replay.frames.at(-1);
  if(last&&last[1]===ms)last[0]++;else replay.frames.push([1,ms]);
  for(const ev of events)replay.events.push([f,ev]);
  game.frame(ms,events)
 }
 const c=director.coverage;
 const coverage={style:director.style,modes:[...c.modes].sort(),rides:[...c.rides].sort(),practice:c.practice,actions:c.actions,errors:game.host.errors.length,
  end:game.read('uiState.mode'),score:game.read('runState.score')};
 return {replay,coverage}
}

// The driver's observations touch memoized game state (bendSample), so a
// recording run is not a baseline run: both builds replay the fixed input.
function fuzzSeed(baseline,candidate,seed,{seconds,fields=8,detail=true}){
 const t0=Date.now();
 const {replay,coverage}=generate(baseline,seed,{seconds});
 const t1=Date.now();
 const r=compareBuilds(baseline,candidate,replay,{fields,detail});
 const stats={seed,simulatedMs:replay.frames.reduce((n,[c,dt])=>n+c*dt,0),events:replay.events.length,coverage,timing:{recordMs:t1-t0,compareMs:Date.now()-t1}};
 return r.equal?{...stats,...r}:{...stats,...r,replay}
}

const root=path.resolve(__dirname,'../..')
const help=`Wildshift differential fuzzing: random but reproducible sessions on two builds.

Usage: node tests/net/fuzz.cjs --baseline A.html --candidate B.html [options]
       node tests/net/fuzz.cjs gen --baseline A.html --seeds N [--seconds S] [--out DIR]

Each seed fixes an environment (viewport and dpr, storage contents including
records and corrupt values, sample rate, Worker, activation), a frame-interval
profile (30-144 Hz, jitter, stalls, hidden-tab gaps) and an input director
(lane-steering driver mixed with keys, swipes, menu clicks, pauses, crashes,
rewinds, practice starts, resizes, blur, visibility and context loss). The
director plays the baseline build once to record a fixed replay; both builds
then run that replay in lockstep and the first differing phase is reported.

Options
  --baseline FILE   build that records the input (default: Wildshift.html)
  --candidate FILE  build to compare (default: --baseline, a self-check)
  --seeds SPEC      seeds such as 1-200, 7 or 1,5,20-30 (default ${DEFAULT_SEEDS}, the per-commit budget)
  --seconds N       simulated seconds per seed (default ${DEFAULT_SECONDS})
  --jobs N          worker threads (default 2)
  --out DIR         where failing replays are written (default tests/net/fuzz-out)
  --fields N        state fields listed at a divergence (default 8)
  --keep-going      run every seed and report all divergences
  --quiet           print only divergences and the summary

gen writes the replays of the given seeds (recorded on --baseline) to --out,
or prints one replay to stdout without --out.

Exit status: 0 when every seed matches, 1 on a divergence, 2 on an error.
`

function parse(argv){
 const o={_:[]};
 for(let i=0;i<argv.length;i++){
  const a=argv[i];
  if(a==='--help'||a==='-h')o.help=true;
  else if(a==='--keep-going')o.keepGoing=true;
  else if(a==='--quiet')o.quiet=true;
  else if(a.startsWith('--')){const v=argv[++i];if(v===undefined)throw Error('missing value for '+a);o[a.slice(2).replace(/-([a-z])/g,(m,c)=>c.toUpperCase())]=v}
  else o._.push(a)
 }
 return o
}
function parseSeeds(spec){
 const out=[];
 for(const part of String(spec).split(',')){
  const m=/^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(part);
  if(!m)throw Error('bad --seeds '+spec);
  const a=+m[1],b=m[2]===undefined?a:+m[2];
  for(let s=a;s<=b;s++)out.push(s)
 }
 return [...new Set(out)]
}
const shown=file=>{const rel=path.relative(process.cwd(),file);return rel&&!rel.startsWith('..')?rel:file}

function describe(r){
 const c=r.coverage,rides=c.practice.length?' practice '+c.practice.join(' '):c.rides.length?' rides '+c.rides.join(' '):'';
 return 'seed '+r.seed+': '+(r.equal?'identical':'DIVERGED')+', '+(r.simulatedMs/1000).toFixed(1)+' s simulated, '+r.frames+' frames, '+r.ticks+' ticks, '+
  r.events+' events, '+c.style+rides+', modes '+c.modes.join('/')+(c.errors?', '+c.errors+' game errors':'')+' ('+(r.ms/1000+r.timing.recordMs/1000).toFixed(1)+' s)'
}
function report(r){
 const d=r.divergence,lines=[];
 lines.push('seed '+r.seed+': DIVERGED at '+(d.frame==='load'?'load':'frame '+d.frame)+', phase '+d.phase+(d.tick!=null?' (tick '+d.tick+')':'')+', after '+r.frames+' frames');
 if(d.structure)lines.push('  phases differ: '+d.phase);
 if(d.streams?.length)lines.push('  streams: '+d.streams.join(', '));
 if(d.state)lines.push('  state differs');
 for(const [k,v] of Object.entries(d.detail||{})){
  if(!v){lines.push('  '+k+': no record difference captured');continue}
  if(k==='state'){
   if(!v.length)lines.push('  state: digests differ but listings match (memoized snapshot differs)');
   v.forEach((f,i)=>{lines.push('  state field '+f.path+(i?'':' (first)')+':');lines.push('    A: '+f.a);lines.push('    B: '+f.b)})
  }else{
   lines.push('  '+k+' record '+v.record+' of '+v.countA+' (B has '+v.countB+'):');
   for(const b of v.before)lines.push('       '+b);
   lines.push('    A: '+v.a);lines.push('    B: '+v.b)
  }
 }
 return lines.join('\n')
}

// A game that has started its audio is never freed by its thread (about
// 85 MB each, three per seed), so threads are replaced after RECYCLE seeds,
// and one job runs on a thread too.
const RECYCLE=5
class Threads{
 constructor(size,data){this.size=size;this.data=data;this.threads=new Set()}
 run(seeds,onResult,stop){
  return new Promise((resolve,reject)=>{
   const todo=[...seeds];let busy=0;
   const spawn=()=>{
    const t=new Worker(__filename,{workerData:this.data});
    t.done=0;this.threads.add(t);
    t.on('message',m=>{
     busy--;t.done++;
     try{onResult(m)}catch(e){return reject(e)}
     if(t.done>=RECYCLE&&todo.length&&!stop()){this.threads.delete(t);t.terminate();feed(spawn())}else feed(t)
    });
    t.on('error',reject);
    return t
   };
   const feed=t=>{
    if(stop()||!todo.length){if(!busy)resolve();return}
    busy++;t.postMessage(todo.shift())
   };
   for(let i=0;i<Math.min(this.size,todo.length);i++)feed(spawn())
  })
 }
 close(){for(const t of this.threads)t.terminate();this.threads.clear()}
}

async function fuzz(o){
 const baseline=path.resolve(o.baseline||path.join(root,'Wildshift.html'));
 const candidate=path.resolve(o.candidate||baseline);
 for(const f of [baseline,candidate])if(!fs.existsSync(f))throw Error('no build at '+f);
 const seeds=parseSeeds(o.seeds||DEFAULT_SEEDS),seconds=o.seconds?+o.seconds:DEFAULT_SECONDS,fields=o.fields?+o.fields:8;
 const jobs=Math.max(1,Math.min(o.jobs?+o.jobs:2,seeds.length));
 const out=path.resolve(o.out||path.join(__dirname,'fuzz-out'));
 if(!o.quiet)console.log('fuzz '+seeds.length+' seeds x '+seconds+' s: baseline '+shown(baseline)+', candidate '+shown(candidate)+', '+jobs+' thread'+(jobs>1?'s':''));
 const t0=Date.now(),results=[],failed=[];
 const take=m=>{
  if(m.error)throw Object.assign(Error('seed '+m.seed+': '+m.error.split('\n')[0]),{stack:m.error});
  const r=m.result;results.push(r);
  if(!r.equal)failed.push(r);
  if(!o.quiet||!r.equal)console.log(describe(r))
 };
 const stop=()=>failed.length>0&&!o.keepGoing;
 const pool=new Threads(jobs,{baseline,candidate,seconds,fields});
 try{await pool.run(seeds,take,stop)}finally{pool.close()}
 const ms=Date.now()-t0,sim=results.reduce((n,r)=>n+r.simulatedMs,0);
 failed.sort((a,b)=>a.seed-b.seed);
 for(const r of failed){
  fs.mkdirSync(out,{recursive:true});
  const file=path.join(out,r.replay.name+'.json');
  fs.writeFileSync(file,replays.format(r.replay));
  console.log('\n'+report(r));
  console.log('  replay saved to '+shown(file));
  console.log('  reproduce: node tests/net/fuzz.cjs --baseline '+shown(baseline)+' --candidate '+shown(candidate)+' --seeds '+r.seed+' --seconds '+seconds+(o.out?' --out '+shown(out):'')+' --jobs 1');
  console.log('         or: node tests/net/run.cjs check '+shown(file)+' --build '+shown(baseline)+' --against '+shown(candidate)+' --jobs 1')
 }
 console.log((failed.length?'FAILED: '+failed.length+' of ':'')+results.length+' seeds run, '+(results.length-failed.length)+' identical; '+
  (sim/1000).toFixed(0)+' s simulated in '+(ms/1000).toFixed(1)+' s ('+(results.length/(ms/60000)).toFixed(1)+' seeds/min with '+jobs+' thread'+(jobs>1?'s':'')+')');
 return failed.length?1:0
}

function gen(o){
 const build=path.resolve(o.baseline||path.join(root,'Wildshift.html'));
 const seeds=parseSeeds(o.seeds||'1'),seconds=o.seconds?+o.seconds:DEFAULT_SECONDS;
 if(!o.out&&seeds.length!==1)throw Error('gen of several seeds needs --out');
 for(const seed of seeds){
  const {replay,coverage}=generate(build,seed,{seconds});
  if(!o.out){process.stdout.write(replays.format(replay));continue}
  fs.mkdirSync(path.resolve(o.out),{recursive:true});
  const file=path.join(path.resolve(o.out),replay.name+'.json');
  fs.writeFileSync(file,replays.format(replay));
  console.log(replay.name+': '+replays.frameCount(replay)+' frames, '+replay.events.length+' events, '+coverage.style+' '+coverage.practice.join(' ')+' -> '+shown(file))
 }
 return 0
}

async function main(argv){
 const o=parse(argv);
 if(o.help){console.log(help);return 0}
 if(o._[0]==='gen')return gen(o);
 if(o._.length)throw Error('unknown command '+o._[0]+'; see --help');
 return await fuzz(o)
}

if(!isMainThread&&parentPort){
 const {baseline,candidate,seconds,fields}=workerData;
 parentPort.on('message',seed=>{
  try{parentPort.postMessage({seed,result:fuzzSeed(baseline,candidate,seed,{seconds,fields})})}
  catch(e){parentPort.postMessage({seed,error:e?.stack||String(e)})}
 })
}else if(require.main===module){
 main(process.argv.slice(2)).then(code=>{process.exitCode=code},e=>{console.error(e.stack||e.message);process.exitCode=2})
}

module.exports={generate,fuzzSeed,rng,parseSeeds,GENERATOR}
