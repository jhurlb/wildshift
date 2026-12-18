// Exercise the standalone game with in-memory DOM, Web Audio and WebGL calls.
// These tests cover the simulation and controls. They do not time GPU work.
const fs=require('fs'), vm=require('vm'),assert=require('node:assert/strict')
const event={}, storage={}, pressed={},queue=[]
global.innerWidth=1366;global.innerHeight=768;global.devicePixelRatio=1
let densityUploads=0,bufferId=0,nextId=0,bakedSize=0,mipCount=0,bufferTarget=0
const meshBuffers=new Map(),staticUsage=35044
function captureBuffer(target,data,usage){
 if(usage===staticUsage)meshBuffers.set(bufferTarget,data)
 else if(!data.every(Number.isFinite))throw Error("Non-finite graphics buffer")
}
const mock=new Proxy({
 STATIC_DRAW:staticUsage,createBuffer:()=>++bufferId,
 bindBuffer:(kind,buffer)=>{bufferTarget=buffer},
 bufferData:captureBuffer,
 texImage3D(target,level,format,w,h,d,border,layout,type,data){
  assert.deepEqual([level,w,h,d,border],[0,256,256,256,0])
  assert(data instanceof Uint8Array&&data.length===w*h*d)
  let low=255,high=0
  for(let i=0;i<data.length;i+=197){
   low=Math.min(low,data[i]);high=Math.max(high,data[i])
  }
  assert(low<60&&high>192,'Missing variation in the 3D turbulence field')
  densityUploads++
 },
 texStorage2D(target,levels,format,w,h){assert.equal(w,h);bakedSize=w;mipCount=levels},
 getShaderParameter:()=>true,getProgramParameter:()=>true,getParameter:()=>8192,FRAMEBUFFER_COMPLETE:36053,checkFramebufferStatus:()=>36053},{get:(s,k)=>s[k]||(()=>++nextId)})
const addEventListener=(k,f)=>event[k]=f
global.window=global;global.localStorage={getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v};global.addEventListener=addEventListener;global.requestAnimationFrame=f=>{queue.push(f)}
global.document={getElementById:()=>({getContext:()=>mock,style:{},appendChild(){},append(){},addEventListener,setPointerCapture(){}}),createElement:()=>({setAttribute(k,t){pressed[t]=this},style:{},addEventListener(){},remove(){}}),addEventListener}
let samples=0,rendered=[],ambient=[],streetSources=[],fieldSources=[],impacts=[]
function param(){return {value:0,setValueAtTime(v,t){assert(Number.isFinite(v+t));this.value=v},exponentialRampToValueAtTime(v,t){assert(v>0&&Number.isFinite(v+t))},setTargetAtTime(v,t){assert(Number.isFinite(v+t));this.value=v}}}
let listening=null
const boostVoices=[]
function source(){return {playbackRate:param(),pan:param(),gain:param(),threshold:param(),ratio:param(),knee:param(),attack:param(),release:param(),frequency:param(),delayTime:param(),connect(node){this.output=node},start(t,offset=0){
 if(listening){listening.push(this);this.startTime=t}
 samples++;this.offset=offset
 if((this.buffer?.sampleRate===14700||this.buffer?.sampleRate===22050)&&this.buffer.length===Math.round(3.29*this.buffer.sampleRate))boostVoices.push(this)
 if(this.buffer?.sampleRate===32000&&ambient.includes(this.buffer.getChannelData(0)))streetSources.push(this)
 if(this.buffer?.sampleRate===16000)fieldSources.push(this)
 if(this.buffer?.sampleRate===22050&&this.buffer.length===Math.round(22050*1.55))impacts.push(this)
},stop(){this.stopped=true}}}
let device;
global.AudioContext=class {
constructor(){device=this;this.currentTime=0;this.sampleRate=44100;this.createStereoPanner=this.createDynamicsCompressor=this.createOscillator=this.createGain=this.createBiquadFilter=this.createBufferSource=this.createDelay=source}
createBuffer(channels,length,sampleRate){let data=new Float32Array(length);if(sampleRate===24000)rendered.push(data);return {sampleRate,length,getChannelData:()=>data}}
}
// Exercise an upgrade with separate personal bests and an unlocked jacket.
Object.assign(storage,{
 'wildshift.shield':'1','skybreak.best':'14','skybreak.frontier':'876','skybreak.mute':'1',
 'skybreak.log':JSON.stringify({stamps:1,coat:1,duels:2,flow:4})
})
let run=s=>vm.runInThisContext(s)
// The bundled SDK needs a real page, so tests skip it and use this stub.
const openGameScores=global.openGameScores=[]
global.OpenGame={og:{init:async()=>{},ready(){},leaderboard:board=>({submit(value,meta){openGameScores.push([board,value,meta]);return Promise.resolve({ok:true})}})}}
// A device may be unavailable at load and on the first gesture. Keep the
// run live and make sure the next input restores the mix without a pause.
const openingSources=samples,AudioDevice=global.AudioContext;
global.AudioContext=class {constructor(){throw Error('Audio device not ready')}};
for(let [,s] of fs.readFileSync(require('node:path').join(__dirname,'../Wildshift.html'),'utf8').matchAll(/<script>([\s\S]+?)<\/script>/g))if(!s.includes('OpenGameClient'))run(s)
assert.equal(run('muted'),true)
assert.equal(run("choose('play');audio.update();uiState.mode"),'play')
assert.equal(samples,openingSources)
global.AudioContext=AudioDevice;
run("audio.fx('surge');runState.elapsed=.5;line.surge=boostSeconds-runState.elapsed")
run('audio.prime()')
assert.equal(samples,openingSources,'Preparing audio must leave the title silent')
run('audio.open()')
const openedSources=samples;
run('audio.update()')
assert.equal(samples,openedSources,'Recovery must respect the saved mute setting')
listening=[]
run('muted=false;audio.volume()')
device.state='suspended'
run("for(let i=0;i<11;i++){audio.fx('coin',i);audio.update()}")
assert.equal(listening.length,0,'Sounds queued while the audio clock was suspended')
device.state='running'
run('audio.update()')
const firstKick=run("cueBank.get('floorKick')")
assert(listening.some(s=>s.buffer===firstKick),'The score did not recover')
assert(listening.some(s=>s.buffer?.sampleRate===16000),'The surroundings stayed quiet')
assert.equal(boostVoices.at(-1).offset,.5,'A late device missed an active Boost')
device.state='interrupted'
listening=[]
run("audio.update();audio.fx('ring');runState.elapsed=.75;line.surge=boostSeconds-runState.elapsed;audio.update()")
assert.equal(listening.length,0,'Interruption queued a late pickup')
assert(boostVoices.every(s=>s.stopped))
device.state='running'
run('audio.update()')
assert.equal(boostVoices.at(-1).offset,.75,'An interrupted Boost fell out of sync')
listening=null
run('muted=true;audio.setLive(false);ready()')
assert.equal(run('best'),14)
assert.equal(run('shieldStyle'),4,'Aura should replace pre-update styles')
assert.deepEqual(run('journal'),{stamps:1,coat:1,duels:2,flow:4})
run("choose('frontier')")
assert.equal(run('best'),876)
run("choose('coast');choose('close')")
for(const name of ['best','frontier','mute','log'])assert.equal(storage['wildshift.'+name],storage['skybreak.'+name])
run("choose('audio')")
assert.equal(run("savedValue('mute')"),'0')
assert.equal(storage['skybreak.mute'],'1')
run("Object.assign(journal,{stamps:0,coat:0,duels:0,flow:0});storeJournal()")
assert.equal(JSON.parse(storage['wildshift.log']).stamps,0)
assert.equal(JSON.parse(storage['skybreak.log']).stamps,1)
console.log('Both tour records, audio and Field Log imported. New saves take priority and leave the original intact.')
// Bound the rotated title and tagline together. The plate can go between
// the controls or below them, leaving the rider visible in either case.
run(`{
 for(let w of [280,320,360,390,430,480,512,568,690,768,844,915,984,1024,1280,1440,1920,2560,3200]){
  for(let h of [265,300,320,360,385,412,480,540,600,612,666,724,765,800,844,915,1032,1170,1280,1440,1880,2160]){
   if(w/h>2.6||w/h<.39)continue;
   const k=hudScale(w,h),margin=max(9,24*k),{y,scale}=titleLayout(w,h,margin,k);
   const top=h/2-y-46*scale,left=w/2-250*scale,bottom=h/2-y+76*scale;
   if(!(scale>0&&top>0&&left>0&&bottom<h*(w/h>1.11?.33:.4)))
    throw Error('Title outside safe area '+w+'x'+h);
   if(top<margin+52*k+6&&left<margin+144*k+6)
    throw Error('Title overlaps controls '+w+'x'+h)
   const home=homeLayout(w,h,margin,k,{y,scale});
   if(home.x<122*home.card||home.x+122*home.card>w/2||home.playY-31*home.size< -h/2)
    throw Error('Tour select outside title '+w+'x'+h)
  }
 }
}`)
console.log('Title, Flow and Kite tips leave room for the controls on phone, tablet and desktop.')
// Measure real glyph advances and actual hit rectangles simultaneously.
run(`{
 const drawText=text3,shape=round,rawDraw=draw;
 const vw=W,vh=H,oldFps=uiState.showFPS,oldBest=best;
 let labels=[],panels=[],rects=[],controls=[],frames=0;
 const rect=(x,y,w,h,name)=>[x-w/2,y-h/2,x+w/2,y+h/2,name];
 const intersects=(a,b,pad=0)=>a[0]<b[2]+pad&&a[1]<b[3]+pad&&a[2]>b[0]-pad&&a[3]>b[1]-pad;
 const inside=(a,b)=>a[0]>=b[0]-.1&&a[1]>=b[1]-.1&&a[2]<=b[2]+.1&&a[3]<=b[3]+.1;
 const screenRect=(x,y,w,h,name)=>rect(M[0]*x+M[1]*y+M[3],M[4]*x+M[5]*y+M[7],
   abs(M[0]*w)+abs(M[1]*h),abs(M[4]*w)+abs(M[5]*h),name);
 text3=(str,x,y,z,h,c,it=0,align=0,shade,tr)=>{
   const span=textWidth(str,tr)*h;
   labels.push(screenRect(x-align*span*.5,y,span+h*abs(it),1.13*h,str));
 };
 round=(x,y,z,w,h,...q)=>{
   if(w>=55&&h>=17&&z===0)panels.push(screenRect(x,y,w,h,'Panel'));
 };
 draw=(o,x,y,z,w,h,d,c,...q)=>{
   if((o===cube&&h<=9&&w>2)||(o===bolt&&w>=10))rects.push(screenRect(x,y,w,h,'Meter'));
 };
 const frameCheck=()=>{
  labels=[];panels=[];rects=[];controls=[];
  drawHud(W,H);frames++;
  const screen=rect(0,0,W,H,'Screen');
  for(const [id,button] of hot){
   const {left,top,width,height}=button.style;
   const x=parseFloat(left),y=parseFloat(top),w=parseFloat(width),h=parseFloat(height);
   controls.push(rect(x+(w-W)/2,(H-h)/2-y,w,h,id))
  }
  const fail=(kind,a,b='')=>{throw Error(uiState.mode+' '+W+'x'+H+' '+kind+' '+a+' / '+b)};
  for(const group of [labels,controls,panels]){
   for(let i=0;i<group.length;i++){
    const a=group[i];
    if(!inside(a,screen))fail('off screen',a);
    for(const b of group.slice(i+1))if(intersects(a,b,.1)&&!(group===panels&&(inside(a,b)||inside(b,a))))fail('overlap',a,b)
   }
  }
  for(const label of labels){
   for(const p of panels)if(intersects(label,p)&&!inside(label,p))fail('clipped',label,p);
   if(uiState.mode==='play')for(const p of rects)if(intersects(label,p))fail('over meter',label,p)
  }
 };
 const widths=[280,320,360,375,390,414,430,480,518,620,768,844,912,980,1024,1218,1366,1920,2560,3440];
 const heights=[266,320,360,390,430,512,568,620,736,780,844,896,960,1080,1176,1440,1920];
 ready();play();
 best=888888888;runState.D=courseAt(runState.D).bore+125;runState.elapsed=runState.time=timeAt(runState.D);runState.speed=speedAt(runState.D);extend();
 runState.note='COMPASS BONUS';runState.noteTime=1;runner.shield=true;runState.score=999999999;
 const l=line,f=l.forks.get(section(runState.D).start);
 Object.assign(l,{label:'PERFECT CORKSCREW  +12',flash:1,chain:112,flow:8,roll:{},trialScore:8});
 Object.assign(f,{trial:1,goal:27});
 for(const w of widths)for(const h of heights){
  if(w/h>3.5||w/h<.34)continue;
  W=w;H=h;uiState.mode='play';
  uiState.showFPS=true;l.flow=8;l.charge=boostCost;frameCheck();
  l.roll={land:true,section:section(runState.D)};runner.buffer='down';frameCheck();
  l.roll={};runner.buffer=null;
  uiState.showFPS=false;l.flow=0;l.chain=2;l.charge=1;frameCheck();
  const cruise=runState.speed;
  runState.speed=114.6;runState.practice={slot:5,start:runState.D-99};frameCheck();
  if(!labels.some(q=>q[4]==='114.6'))throw Error('Five-minute speed missing');
  l.thrust=1;frameCheck();
  if(!labels.some(q=>q[4]==='143.3'))throw Error('Boost speed missing');
  l.thrust=0;runState.speed=cruise;runState.practice=null;
  reel.stop=0;reel.left=2;
  for(const name of ['fall','rewind','home','pause','over','scores','log','shields','help','dev','rides']){
   uiState.mode=name;frameCheck()
  }
 }
 // Follow the same text meshes as the stacked cards move off-screen.
 for(const [w,h] of [[320,568],[390,844],[768,1024],[512,512]]){
  W=w;H=h;ready();drawHud(w,h);play();
  for(const t of [0,.08,.16,.24,.38]){
   runState.elapsed=t;labels=[];panels=[];drawHud(w,h);
   const playLabel=labels.find(q=>q[4]==='PLAY');
   if(!playLabel||panels.filter(q=>q[1]>playLabel[3]).length<2)
    throw Error('Tour cards crossed Play at '+w+'x'+h+' '+t)
  }
  runState.elapsed=.6;drawHud(w,h);
  for(const screen of ['rewind','over']){
   uiState.mode=screen;drawHud(w,h);
   uiState.mode='play';runState.elapsed=.03;labels=[];drawHud(w,h);
   if(labels.some(q=>q[4]==='PLAY'))throw Error('Title returned after '+screen)
  }
 }
 console.log('Checked',frames,'HUD and menu layouts, label widths, button bounds and meter clearance.');
 text3=drawText;draw=rawDraw;round=shape;
 W=vw;H=vh;best=oldBest;uiState.showFPS=oldFps;ready()
}
`)
// The shared worker mesh must follow the head at every camera tier.
run(`{
 const before=runState.time,tier=geomDetail,drawMesh=draw;
 let face,crown,brim;
 draw=(o,...args)=>{
  if(o===guestFace)face=M;
  if(o===crewCrown)crown=M;
  if(o===crewPeak)brim=M;
 };
 for(geomDetail of [.12,1])for(const z of [-46,-21,-4]){
  for(let j=0;j<32;j++){
   runState.time=j*.21;face=crown=brim=null;
   onlooker(-7,.214,z,j,'crew',j*.31);
   if(!face||!brim||!crown||face.some((x,i)=>x!==brim[i]||x!==crown[i]))throw Error('Detached hardhat')
  }
 }
 // Upper face and tucked hair fit inside the smallest inscribed section
 // at that height. The reinforcing ridge can only increase the clearance.
 for(const head of [guestFace,tuckedHair])for(const [x,y,z] of head.grid){
  if(y<.071)continue;
  const j=crownProfile.findIndex(row=>row[0]>y);
  if(j<1)throw Error('Exposed scalp');
  const a=crownProfile[j-1],b=crownProfile[j],sample=k=>mix(a[k],b[k],(y-a[0])/(b[0]-a[0]));
  if(Math.hypot(x/sample(1),(z-sample(3))/sample(2))>cos(PI/24)-.025)throw Error('Hardhat penetration')
 }
 draw=drawMesh;runState.time=before;geomDetail=tier
}
`)
assert.equal(bakedSize,4096)
assert.equal(mipCount,13)
expectMaterials()
function expectMaterials(){
 // Expand the actual indexed mesh buffers for a triangle-level comparison.
 function expand(o,buffer){
  const source=meshBuffers.get(buffer);
  if(!o.indices)return source;
  const indices=meshBuffers.get(o.indices),out=new Float32Array(o.n*6);
  assert.equal(indices.length,o.n);
  for(let i=0;i<indices.length;i++){
   const offset=indices[i]*6;
   assert(offset+6<=source.length);
   out.set(source.subarray(offset,offset+6),i*6)
  }
  return out
 }
 // Check the actual intersection of every stack profile with sea level.
 // The inner edge of the foam must be inside that contour, the outer
 // edge outside it, including the smallest blocks in the assembly.
 const profiles=run('stacks')
 assert(profiles.length>=3)
 for(const profile of profiles)for(const [level,stack] of profile.stack.entries()){
  const surf=profile.surf[level]
  for(const mesh of [stack,surf]){
   const data=meshBuffers.get(mesh.vertices)
   assert(data.every(Number.isFinite))
   assert(mesh.extentX<.8&&mesh.extentZ<.8&&mesh.extentY<=1.25)
  }
  const sides=surf.grid.length/(2+level)
  for(let k=0;k<sides;k++){
   let j=k
   while(stack.grid[j][1]<0)j+=sides
   const a=stack.grid[j-sides],b=stack.grid[j],t=-a[1]/(b[1]-a[1])
   const x=a[0]+t*(b[0]-a[0]),z=a[2]+t*(b[2]-a[2]),r2=x*x+z*z
   for(let edge=0;edge<2;edge++){
    const [u,,v]=surf.grid[k+(1-edge)*sides*(1+level)]
    const scale=(x*u+z*v)/r2
    assert(Math.abs(x*v-z*u)<1e-6 && (edge?scale>1&&scale<1.4:scale<1&&scale>.8))
   }
  }
 }
 console.log('Verified the surf bands meet all five limestone profiles at sea level.')
 const levels=run('[...ranges,crag,puffs,guestRound,fronds,...firs,...trailFirs.flatMap(t=>[t.green,t.white]),...stacks.flatMap(s=>[s.stack,s.surf])]')
 // Compare the actual uploaded edge vertices, in metres. The two
 // meshes have different widths but share the full 42 m dive channel.
 function waterEdge(mesh,z,width,wall=false){
  const vertices=meshBuffers.get(mesh.vertices)
  const points=new Set()
  for(let k=0;k<vertices.length;k+=6){
   if(vertices[k+1]!==.5||vertices[k+2]!==z)continue
   if(wall?vertices[k+5]!==-1:vertices[k+4]!==1)continue
   const x=Math.round(vertices[k]*width*10000)
   if(Math.abs(x)<=210000)points.add(x)
  }
  return [...points].sort((a,b)=>a-b)
 }
 const [sea,clear]=run('[seaSurface[1],seaGlass]')
 const joint=waterEdge(sea,-.5,42)
 assert.equal(joint.length,61)
 assert.deepEqual(waterEdge(sea,-.5,42,true),joint)
 assert.deepEqual(waterEdge(clear,.5,126),joint)
 console.log("Verified the matching wave grid on the bay, side walls and dive surface.")
 const key=(data,i)=>Array.from(data.subarray(i,i+6)).join(',')
 function triangles(data){
  const out=[]
  for(let i=0;i<data.length;i+=18){
   let a=key(data,i),b=key(data,i+6),c=key(data,i+12)
   if(a!==b&&b!==c&&c!==a)out.push(a+'|'+b+'|'+c)
  }
  return out.sort()
 }
 for(let chain of levels)for(let i=1;i<chain.length;i++){
  const coarse=expand(chain[i-1],chain[i-1].vertices)
  const fine=expand(chain[i],chain[i].vertices)
  const collapsed=expand(chain[i],chain[i].coarse)
  assert(collapsed&&fine&&coarse)
  assert.equal(collapsed.length,fine.length)
  const a=triangles(coarse),b=triangles(collapsed)
  assert.equal(a.length,b.length)
  assert(a.every((t,j)=>t===b[j]),'Collapsed mesh must match its parent')
 }
 console.log("Verified 4096 material allocation and",levels.length,"continuous mesh families.")
}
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
advance(1.25);let t=run('runState.time')
click("PLAY");frame();assert(run('runState.time')>t);expect('uiState.mode','play')
key("ArrowRight");advance(.26);expect('runner.x',2.85);key("KeyA");advance(.26);expect('runner.x',0)
event.pointerdown({isPrimary:true,pointerId:1,clientX:60,clientY:50});event.pointermove({isPrimary:true,clientX:120,clientY:50});advance(.26);expect('runner.x',2.85)
key("ArrowLeft");advance(.26);expect("runner.x",0);key("ArrowUp");advance(.3);assert(run('runner.jump')>.65);key("ArrowDown");advance(.33);assert(run('runner.low')>.8)
frame();click("Pause");frame();let d=run('runState.D');advance(1);expect('runState.D',d);expect("uiState.mode","pause");click("RESUME");frame();expect("uiState.mode","play")
advance(5);frame();expect("uiState.mode","over");assert(Number(storage["wildshift.best"])>50);click("TRY AGAIN");frame();expect('runState.score',0);expect("uiState.mode","play");event.blur();frame();expect("uiState.mode","pause");click("Main menu");frame();expect("uiState.mode","home")
key("Space");advance(1);expect("uiState.mode","play");key("Escape");frame();expect("uiState.mode","pause");key("Escape");expect("uiState.mode","play")
run('runner.shield=true');advance(4);expect('runner.shield',false);expect("uiState.mode","play");frame()
for(let i of run('courseAt(0).edges.slice(1,-1).map(s=>s+175)')){run('runState.D='+i+';extend()');frame()}
for(let line of ['play();hazards=[{s:34,l:0,id:0,type:2}];runner.low=.7;detect()','play();hazards=[{s:34,l:0,id:0,type:1}];runner.jump=.9;detect()']){run(line);expect("uiState.mode","play")}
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
   ready(i);play();hazards=[];tokens=[];stepN(571);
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
   muted=false;runState.expedition=!!${wild};ready(${i});play();hazards=[];tokens=[];
   for(let j=0;j<310;j++)tick(1/120);
   const s=section(runState.D),origin=runState.D,clock=runState.time;
   finish();
   for(const dt of [.084,.32,.41,.42,.239]){
    tick(dt);frame(1/60);
    if(uiState.mode!=='fall'||runState.D!==origin||runState.time!==clock||M!==identity||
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
 const timer=()=>run('[runState.elapsed,runState.score,runState.D]');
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
 assert(run('runState.score')<points&&Math.abs(run('runState.elapsed')-end+2)<.12);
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
   ready(i);play();hazards=[];line.charge=boostCost;fireBoost();
   line.chain=3;line.flow=6;
   steps(259);
   const boundary=courseAt(0).edges[i];
   if(i&&runState.D<=boundary)throw Error('Failed to enter ride');
   finish();
   if(reel.frames.length>121||reel.stop<0)throw Error('Bad history length');
   const q=reel.frames[reel.stop],start=q.D,points=q.score,gain=q.route.surge;
   rewindRun();tick(.41);frame(1/60);const past=runState.D;
   tick(.45);frame(1/60);
   if(!(runState.D<past&&runState.D>start&&rewindPower()>.05))throw Error('Rewind did not travel');
   tick(.5);
   if(uiState.mode!=='play'||runState.D!==start||!runner.ride||reel.left!==1||runState.score!==points||
      line.surge!==gain||gain<=0||line.flow<=0||runState.practice.slot!==i||
      Math.abs(runState.through-q.through)>.001||i&&runState.D>=boundary)throw Error('Partial restore '+i);
   steps(290);if(uiState.mode!=='play'||i&&runState.D<=boundary)throw Error('Cannot resume transfer '+i)
  }
 }
 runState.expedition=false;ready();play();
 // Rewind across a side-route choice, a collected ramp token and a
 // previously paid near miss. Replaying them must not earn both outcomes.
 const f=line.forks.get(0),h=hazards[1],before=journal.duels,stamps=journal.stamps;
 hazards=[h];tokens=[{s:runState.D+24,l:0,y:1.04,collected:false,line:{count:16}}];
 const coin=tokens[0],air=f.kickers?.[0]?.coins[0];
 steps(35);const a=runState.score;
 f.choice=1;f.stamp=true;f.idx=2;h.hit=h.paid=true;h.call=runState.elapsed;
 if(air)air.collected=true;
 journal.duels++;journal.stamps|=1;storeJournal();steps(224);
 if(coin.line.count!==17||runState.score!==a+11)throw Error('Rewind bonus setup');
 finish();rewindRun();tick(1.5);
 const old=line.forks.get(0);
 if(old.choice||old.stamp||old.idx||hazards[0].hit||hazards[0].paid||
    hazards[0].call!==undefined||coin.line.count!==16||coin.collected||
    journal.duels!==before||journal.stamps!==stamps||runState.score!==a||
    old.kickers?.[0]?.coins[0].collected)throw Error('Award rollback');
 steps(190);
 if(runState.score!==a+11||coin.line.count!==17)throw Error('Double-counted transfer');
 ready()
}`)
console.log('Verified limited saves, pause, touch, keyboard, buffered recovery, reward rollback and boosted reversals for 22 rides.')

// Practice must use the real approaches, preserve all progress and start
// again on the same approach. Exercise the entire real picker, including
// one won race, one compass and one crash per ride.
{
 const prior=run('JSON.stringify(journal)'),saved=storage['wildshift.log'];
 const records=[storage['wildshift.best'],storage['wildshift.frontier']];
 run(`{
  for(const wild of [false,true]){
   uiState.mode='dev';choose(wild?'frontier':'coast');
   for(let slot=0;slot<rideList().length;slot++){
    if(uiState.mode!=='rides')choose('rides');choose('ride'+slot);
    const start=runState.D,origin=best,course=courseAt(0),edge=course.edges[slot];
    if(uiState.mode!=='play'||slot!==runState.practice?.slot||distance()||start>edge&&slot)throw Error('Wrong practice entry');
    if(!line.forks.has(edge))throw Error('Practice route missing on entry');
    if(slot&&abs(timeAt(edge)-timeAt(start)-1.79)>1e-6)throw Error('Missing approach');
    while(runState.D<edge+8&&uiState.mode==='play')tick(1/120);
    if(uiState.mode!=='play'||section(runState.D).start!==edge)throw Error('Practice handoff');
    const sec=section(runState.D),f=line.forks.get(edge);
    f.trial=1;f.goal=2;line.trialScore=5;
    f.choice=1;runState.D=f.mid.s;runner.jump=.9;runner.x=f.mid.l*LANE;
    stageTick(section(runState.D),1/120);
    if(!f.stamp||!line.wins)throw Error('Practice disabled the challenge');
    finish();tick(2);play();
    if(!runState.practice||runState.D!==start||runState.record||best!==origin||distance()||line.stamp)throw Error('Wrong practice retry');
    pause();choose('rides');
    if(uiState.mode!=='rides'||uiState.rideCursor!==slot)throw Error('Picker navigation');
   }
  }
  choose('coast');choose('close');
  if(runState.practice||uiState.mode!=='home')throw Error('Stuck in practice mode')
 }`)
 assert.equal(prior,run('JSON.stringify(journal)'))
 assert.equal(storage['wildshift.log'],saved)
 assert.deepEqual([storage['wildshift.best'],storage['wildshift.frontier']],records)
 console.log('All 22 practice entries, retries, race wins and compasses leave tour records intact.')
}
// Run with real input commands at two time-step rates. Flow and pauses
// keep their wall-clock durations and the baseline speed never resets.
{
 const distances=[];
 for(const rate of [90,240]){
  run("play();hazards=[];tokens=[];runState.elapsed=1;runState.time=1;runState.D=positionAt(1);runState.speed=speedAt(runState.D)")
  key('ShiftLeft');expect('line.surge',0)
  run('for(let n=0;n<boostCost;n++)takeCoin()');frame()
  expect('line.charge',run('boostCost'))
  if(rate===90)key('ShiftRight')
  else click('Activate three second speed boost')
  expect('line.charge',0)
  const begin=run("({s:runState.D,t:runState.elapsed,score:runState.score})")
  run("line.flow=7;takeCoin();chargeBoost(100);action('boost')")
  expect('runState.score',begin.score+3);expect('line.charge',0)
  run('pause();tick(.4);unpause()');expect('line.surge',3)
  run('for(let n=0;n<'+3*rate+';n++)tick(1/'+rate+')')
  expect('line.surge',0);expect('line.stream.length',0)
  assert(run("Math.abs(runState.speed-(startSpeed+acceleration*runState.elapsed))<1e-8&&Math.abs(line.flow-4)<1e-6"))
  const delta=run('runState.D-positionAt(runState.elapsed)')
  assert(delta>12&&delta<14)
  distances.push(delta)
 }
 assert(Math.abs(distances[1]-distances[0])<.003)
 run("play();line.charge=boostCost;action('boost');hazards=[{s:runState.D,l:0,type:0,id:0}];detect()")
 expect("uiState.mode","fall");expect("line.surge",0)
 run("play()");expect("line.charge",0)
 console.log('Boost timing, extra distance, pause, collision, charge, touch button and Shift passed.')
}
// An active Boost carries its camera across each transfer with no
// extra roll or pitch, even on a steep grade and at lap boundaries.
run(`{
 const profiles=new Set(),slope=-.47;
 function lens(d,thrust,portrait){
  runState.D=d;line.thrust=thrust;Object.assign(cam,{y:0,z:0,fov:0,pitch:0,roll:0});
  boostCamera(section(runState.D),slope,portrait);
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
    hazards=[];tokens=[];line.forks.clear();generate(sec);
    const f=line.forks.get(start),items=tokens.filter(o=>o.boost);
    const expected=[0,2,5,8].includes(stage++%11);
    must(items.length===+expected,'Boost ring count '+tour+' '+start+' / '+items.length);
    if(!items.length)continue;
    seen++;rides.add(sec.wild?sec.index:sec.id);
    const b=items[0],s=b.s,l=b.l;
    must(!b.ring&&!b.line&&f.rows.some(r=>r.l===l&&r.s===s),'Boost ring off route');
    must(!hazards.some(o=>o.s===s&&o.l===l),'Blocked Boost ring');
    must(tokens.every(o=>o===b||o.l!==l||abs(s-o.s)>1.5*max(2.7,speedAt(s)*.079)),'Crowded Boost ring');
    for(const q of [f.gate,f.mid,f.skill,...f.event,...(f.kickers||[]),...tokens.filter(o=>o.ring)])
     must(abs(timeAt(q.s)-timeAt(s))>=.58,'Stacked objectives');
   }
   edge=track.finish
  }
  must(seen===rides.size*4&&rides.size===(tour?12:10),'Skipped ride');
 }
 runState.expedition=false;ready();play();hazards=[];
 const b=tokens.find(o=>o.boost);tokens=[b];runState.D=b.s;runState.time=runState.elapsed=timeAt(runState.D);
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
   ready(slot);play();runState.D=courseAt(0).edges[slot]+126;runState.time=runState.elapsed=timeAt(runState.D);
   hazards=[];tokens=[];line.charge=boostCost;fireBoost();audio.update()
  }`)
  const [pulse,drive]=boostVoices
  assert.equal(boostVoices.length,2)
  assert.equal(pulse.buffer,run("cueBank.get('surge')"))
  assert.equal(drive.buffer,run("cueBank.get('drive"+id+"')"))
  const data=drive.buffer.getChannelData(0)
  assert(data[0]===0&&data.at(-1)===0&&data.every(x=>Math.abs(x)<.8))
  pcms.add(data.slice(312,318).join())
  run("runState.elapsed+=.86;pause();unpause();audio.update()")
  assert(pulse.stopped&&drive.stopped&&boostVoices.length===4)
  const prior=boostVoices[3]
  assert(prior.buffer===drive.buffer&&Math.abs(prior.offset-.86)<1e-6)
  run("runState.D=section(runState.D).finish+1;runState.elapsed+=.52;audio.update()")
  const next=boostVoices.at(-1)
  assert(prior.stopped&&boostVoices.length===5&&Math.abs(next.offset-1.38)<1e-6)
  assert.equal(next.buffer,run("cueBank.get('drive'+scorePart(section(runState.D)))"))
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
 runState.D=sec.start+sec.len*.23;runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);runner.age=1;
 extend();tokens=[];hazards=[];line.charge=boostCost;action('boost');
 const hits=new Set(),initial=M,depth=layer,fade=occlusion;
 for(let j=0;j<360;j++){
  if(j===23)action('right');
  if(j===43)action('trick');
  if(j===81)action('left');
  tick(1/120);runState.trackY=height(runState.D);
  const o=posture(runState.D);avatar(runner,o);boostWake(o);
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
  runState.D=sec.start+sec.len*.24;runState.elapsed=runState.time=timeAt(runState.D);runState.speed=speedAt(runState.D);
  runner.age=1;runState.through=sec.start;line.forks.clear();extend();tokens=[];hazards=[];
  line.forks.get(sec.start).kickers=[];line.charge=boostCost;fireBoost();
  let visible=0;
  for(let j=0;j<32;j++){
   if(j===11)action('right');
   if(j===24)action('up');
   const n=Math.ceil(max(120,runState.speed/.61)*(1+boostGain)/30);
   for(let k=0;k<n;k++)tick(1/(30*n));
   const o=posture(runState.D);runState.trackY=height(runState.D);camera(o);avatar(runner,o);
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
 runState.D=courseAt(runState.D).pier+95;runner.x=-.78;runner.low=.73;line.surge=2;
 const r=runner.ride,submit=rod;
 let count=0;
 for(const a of signs)for(const b of signs){
  r.yaw=.38*a;r.steer=.83*b;
  line.stream.length=0;traceBoost(posture(runState.D));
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
// The band has its own gentle climb. Even late boosts need room below 140 BPM.
run(`{
 const themes=new Set,voices=new Set;
 for(const name of Object.keys(scoreLengths))
  if(warningLengths[name]||instrumentLengths[name]||fieldLengths[name])
   throw Error('Music masks an environmental cue '+name);
 for(let p=0;p<scoreParts.length;p++){
  const theme=[],kicks=[];
  for(let j=0;j<256;j++){
   const h=scoreHarmony(p,floor(j/16));
   const play=(t,key,gain,rate=1,side=0,delay=false,gate=0)=>{
    if(!(scoreLengths[key]&&gain>0&&rate>.66&&rate<=1.8&&abs(side)<=1&&gate>=0&&Number.isFinite(t)))
     throw Error('Invalid voice in arrangement '+p+' step '+j+' '+key);
    if(key==='floorKick'){
     if(t!==j*.117||side||rate!==1)throw Error('Shifted downbeat');
     kicks.push(j)
    }
    voices.add(key);theme.push([j,key,rate,side,gate])
   };
   scoreStep(play,j*.117,j,.117,p,h,.91,1,j%19===0)
  }
  if(kicks.length!==64||kicks.some((v,i)=>v!==4*i))throw Error('Lost four-on-the-floor pulse');
  themes.add(JSON.stringify(theme))
 }
 if(themes.size!==22||voices.size!==Object.keys(scoreLengths).length)throw Error('Missing score variations');
 for(const key of voices){
  const b=cueBank.get(key),pcm=b.getChannelData?b.getChannelData(0):b;
  const peak=pcm.reduce((a,x)=>max(a,abs(x)),0);
  if(!(peak>.4&&peak<1&&abs(pcm[0])+abs(pcm.at(-1))<1e-6))throw Error('Bad mix on '+key)
 }
 let last=scoreTempo(startSpeed,0);
 if(last!==110)throw Error('Unexpected opening tempo');
 for(let i=1;i<=220;i++){
  const x=startSpeed+i*3,beat=scoreTempo(x,0),push=scoreTempo(x,1);
  if(!(last<beat&&beat<=130&&beat-last<1&&push<140&&abs(push-beat-8)<1e-8&&
       abs(scoreTempo(x,.5)-beat-4)<1e-8))throw Error('Tempo drift at '+x);
  last=beat
 }
}`)
console.log('Checked 22 synth arrangements, the kick grid, gated voices, cue names, sample peaks, acceleration and boost tempo.')
// Drive the stereo mixer without requiring a media codec in Node.
// Independent waves in each channel expose swaps and timing drift.
run(`{
 const stems=stemBank.map(t=>atob(t.slice(0,160)));
 if(stems.length!==13||stems.some(t=>!t.startsWith('OggS')||!t.includes('OpusHead')))throw Error('Missing recorded part');
 const buffer=(n,rate)=>{const c=[new Float32Array(n),new Float32Array(n)];
  return {getChannelData:i=>c[i],length:n,duration:n/rate,sampleRate:rate}};
 const ctx={createBuffer:(channels,n,rate)=>buffer(n,rate)};
 const b=buffer(max(...recordGrid.map(g=>g.frames))*3,recordRate);
 for(let a=0;a<2;a++){
  const pcm=b.getChannelData(a);
  for(let i=0;i<pcm.length;i++)pcm[i]=.21*sin((a?.019:.041)*i)+.11*cos((a?.097:.25)*i)
 }
 const cache={read:()=>b,load:()=>{},bad:new Set()};
 const tune=[0,1,2,3,4,5,8,9,10,11,12,6,7],seen=new Set(),mixes=new Set();
 if(recordOrder.join()!==tune.join()||introBeats!==8)throw Error('Missing musical bridge');
 const segment=part=>({end:5000,id:part,wild:part>=10,index:part-10});
 // The first beat can be ready at the title. Test both opening tracks
 // against live renders, including the samples carried into beat two.
 const state=[line.thrust,line.boost,line.flow];
 line.thrust=line.boost=line.flow=0;
 for(const part of [0,10]){
  const sec=segment(part),span=60/scoreTempo(startSpeed+acceleration/60,0);
  const first=createPerformance(ctx,cache,part).render(0,sec,span);
  const primed={...cache,starts:{[part]:first}};
  const hot=createPerformance(ctx,primed,part),cold=createPerformance(ctx,cache,part);
  for(let j=0;j<4;j++){
   const duration=60/scoreTempo(startSpeed+acceleration*(1/90+j*span),0);
   const a=hot.render(j*4,sec,duration),b=cold.render(j*4,sec,duration);
   if(!j&&(a===first||a.buffer!==first.buffer))throw Error('Beat reused timing or missed the prepared buffer');
   if(a.span!==b.span||a.carry!==b.carry||a.take!==b.take)throw Error('First beat changed the music clock');
   for(let ch=0;ch<2;ch++){
    const y=b.buffer.getChannelData(ch);
    if(a.buffer.getChannelData(ch).some((v,k)=>v!==y[k]))throw Error('Prepared beat changed stereo samples')
   }
  }
  const quick=createPerformance(ctx,primed,part).render(0,sec,.48);
  if(quick.buffer===first.buffer||quick.span!==.48)throw Error('Wrong tempo used a prepared beat')
 }
 [line.thrust,line.boost,line.flow]=state;
 for(let part=0;part<22;part++){
  const sec=segment(part),music=createPerformance(ctx,cache,part);
  const start=tune.indexOf(recordSet[part][0]);
  let sum=0,expected=0,spot;
  mixes.add(recordSet[part].slice(1).join());
  if(start<0)throw Error('Missing intro');
  for(let phrase=0;phrase<=tune.length;phrase++){
   const take=tune[(start+phrase)%tune.length];seen.add(take);
   for(const k of phrase?[0,9,21,31]:[24,25,31]){
    const bpm=110+(part*27+k*9+phrase*3)%29,i=32*phrase+k-24;
    const time=60/bpm,frame=music.render(i*4,sec,time);
    if(take!==frame.take||!recordChords[frame.chord]||frame.chord!==+recordChanges[take][k>>2])
     throw Error('Recording or harmony changed off the bar');
    const {bpm:original,frames:len}=recordGrid[recordVolume(take)],beat=recordRate*60/original;
    if(recordHead+Math.round(beat*32)+144>len)throw Error('Insufficient guard interval');
    sum+=frame.span;expected+=time;
    if(abs(sum-expected)*recordRate>.501)throw Error('Recording drift');
    for(const side of [0,1]){
     const samples=frame.buffer.getChannelData(side);
     if(samples[0]!==0||abs(samples.at(-1))>.0004||!samples.every(Number.isFinite))throw Error('Bad overlap');
     // Position 241 falls after the two beat edges overlap and before
     // the first stretch operation. Check all four channels separately.
     const j=recordHead+Math.round(k*beat)+241,L=b.getChannelData(0),R=b.getChannelData(1),p=side?R:L;
     const gains=recordTrim[recordPassage(take)];
     const [kit,bass,riff,pad]=frame.faders.map((x,j)=>x*gains[j]);
     const n=Math.round((k+1)*beat)-Math.round(k*beat);
     const fade=i?1:.33+.67*step(0,n*.63,241);
     if(abs(samples[241]-(L[j]*kit+R[j]*bass+fade*(p[j+len]*riff+p[j+2*len]*pad)))>.00001)
      throw Error('Shifted attack or stereo image')
    }
    if(k===9)spot=frame
   }
  }
  music.seek(spot);
  const next=music.render(spot.tick+4,sec,60/138);
  if(next.take!==spot.take||next.tick!==spot.tick+4)throw Error('Lost the restored recording')
 }
 if(mixes.size!==22||seen.size!==13)throw Error('Missing recorded variations');
 // A different ride on every beat must not cut the song. Replaying a
 // change of recording after a rewind must reproduce both channels.
 const live=createPerformance(ctx,cache,0);
 let anchor;
 for(let j=0;j<9;j++){
  const frame=live.render(4*j,segment((j*7)%22),60/118);
  if(frame.take!==(j===8?0:7))throw Error('Transfer skipped the intro');
  if(j===7)anchor=frame;
  if(j===8){
   live.seek(anchor);
   const again=live.render(4*j,segment((j*7)%22),60/118);
   for(const side of [0,1])if(!frame.buffer.getChannelData(side).every((n,k)=>n===again.buffer.getChannelData(side)[k]))
    throw Error('Rewind failed at a phrase change')
  }
 }
 const next=createPerformance(ctx,{...cache,bad:new Set([7,0,2])},0);
 if(next.render(0,segment(0),.5).take!==1||next.render(32,segment(0),.5).take!==3)
  throw Error('Skipping damaged recordings');
}`)
console.log('Verified three volumes, 104 bars, 22 continuous mixes, stereo attacks, timing, intro, rewind and skipped decodes.')
// The synthesized coin strikes must be unique, finite and free of clipped peaks.
assert.equal(rendered.length,10)
assert.equal(new Set(rendered.map(buf=>Buffer.from(buf.buffer).toString('base64'))).size,10)
for(let buf of rendered){
 assert(buf.every(Number.isFinite))
 let peak=buf.reduce((p,x)=>Math.max(p,Math.abs(x)),0)
 assert(peak>.05&&peak<.6&&Math.abs(buf.at(-1))<1e-5)
}
// No bonus below the threshold, then one award for the entire line.
run(`{
 play();hazards=[];tokens=tokens.filter(o=>o.line);
 if(tokens.length!==22)throw Error("Missing handoff trail");
 for(let [i,o] of tokens.entries()){
  runner.x=o.l*LANE;runState.D=o.s;runState.elapsed=timeAt(runState.D);detect();detect();
  if(runState.score!==i+1+(i>=16?10:0))throw Error("Incorrect bonus at "+i)
 }
}`)
expect('runState.score',32)
console.log('Checked all ten pickup sounds and the 17-of-22 transition bonus.')

// The first interaction points to the first open trail, as its
// coins branch away from the centre. Leave returning riders alone.
run(`{
 const saved=best,boards=bestRuns.slice();
 best=0;bestRuns[0]=[];bestRuns[1]=[];
 for(runState.expedition of [false,true]){
  ready();play();
  const r=line.forks.get(0).rows[0];
  if(movePrompt(section(runState.D)).cue)throw Error('Hint before the opening line');
  runState.D=r.s-speedAt(r.s);runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);
  const cue=()=>movePrompt(section(runState.D)).cue;
  if(!cue().includes(r.l===1?'RIGHT':'LEFT'))throw Error('Unsafe first gesture');
  reel.left--;
  if(cue())throw Error('Hint repeated after rewind');
  reel.left++;action('right');
  if(cue())throw Error('First hint survived input')
 }
 bestRuns[0]=boards[0];bestRuns[1]=boards[1];best=saved;runState.expedition=false;ready()
}`)

// Keep the cue in sync with the actual handoff input window. Once
// airborne on the correct line, another Up would start a trick.
run(`{
 for(const alt of [false,true]){
  runState.expedition=alt;ready();play();runState.usedControls=true;
  const track=courseAt(0);
  for(const start of track.edges.slice(0,-1)){
   const sec=section(start);
   hazards=[];tokens=[];generate(sec);
   const f=line.forks.get(start);
   const command=(s,gap)=>{
    runState.D=s-gap*speedAt(s);runState.speed=speedAt(runState.D);runState.elapsed=timeAt(runState.D);
    return movePrompt(section(runState.D)).cue
   };
   line.pass=0;line.transfer=-1;
   const previous=f.rows[f.rows.indexOf(f.gate)-1];
   if(f.gate.s-previous.s<1.2*speedAt(f.gate.s)&&hazards.some(h=>h.s===previous.s&&h.l===f.gate.l)
      &&command(f.gate.s,1.48)!=='SIDE ROUTE AHEAD')throw Error('Steering into an intervening obstacle');
   if(!command(f.gate.s,.4).endsWith('UP NOW'))throw Error('Missing side cue');
   runner.target=f.gate.l;runner.airTime=.2;
   if(command(f.gate.s,.23))throw Error('Redundant side jump');
   runner.airTime=.30;
   if(command(f.gate.s,.62))throw Error('Second Up would start a trick');
   runner.airTime=.63;
   if(!command(f.gate.s,.48).endsWith('UP NOW'))throw Error('Missed a viable queued jump');
   runner.buffer='up';
   if(command(f.gate.s,.48))throw Error('Repeated a queued jump');
   runner.buffer=null;runner.airTime=0;
   if(command(f.gate.s,.055))throw Error('Expired gate hint');
   f.choice=1;
   if(!command(f.mid.s,.41).endsWith('UP NOW')||command(f.mid.s,.082))throw Error('Late compass hint');
   f.stamp=true;
   if(command(f.mid.s,.38))throw Error('Claimed compass hint');
   const key=transferKey(sec.id);
   if(!command(sec.finish,.82).endsWith('AT LAUNCH')||command(sec.finish,.105))throw Error('Early or late transfer');
   if(command(sec.finish,.38)!==key.toUpperCase()+' NOW'||!lineInput(key)||
      command(sec.finish,.072)!=='TRANSFER LOCKED')throw Error('Wrong transfer key')
  }
 }
 runState.expedition=false;ready()
}`)
console.log('Checked jump, compass and transfer instructions across all rides.')

// A second swipe across the whole channel used to overlap the Down
// gesture for a perfect landing and send the surfer into driftwood.
run(`{
 let checked=0;
 for(const alt of [false,true]){
  runState.expedition=alt;ready();play();
  for(let s=0;section(s).round<4;s=section(s).finish){
   const sec=section(s);
   if(featureMove(sec)!=='LAUNCH')continue;
   hazards=[];tokens=[];generate(sec);
   const {skill,rows}=line.forks.get(sec.start),i=rows.indexOf(skill);
   for(const q of [rows[i-1],rows[i+1]]){
    if(abs(q.l-skill.l)!==1||hazards.some(h=>h.s===q.s&&h.l===q.l))
     throw Error('No single-swipe path at wave launch '+skill.s)
   }
   checked++
  }
 }
 if(checked!==20)throw Error('Expected five wave launches on each lap');
 runState.expedition=false;ready()
}`)

// Follow the optional move in its marked lane, then pass through without
// taking it. An aerial or a duck should still be read by the normal input
// path, and no bike should lift both tires onto a board rail.
run(`{
 const all=new Set();
 for(const alt of [false,true]){
  runState.expedition=alt;
  const expected=alt?
   'WHEELIE TUCK LAUNCH LAUNCH LAUNCH TUCK WHEELIE SKIM TUCK GLIDE WHEELIE GRIND':
   'SLIDE SKIM GRIND LAUNCH SKIM LAUNCH TUCK GRIND TUCK GRIND';
  const order=expected.split(' ');
  for(const take of [false,true])for(const [slot,name] of order.entries()){
   ready();play();
   const sec=section(courseAt(0).edges[slot]);
   generate(sec);
   const f=line.forks.get(sec.start),q=f.skill;
   if(f.move!==name)throw Error('Feature suited to wrong ride '+name);
   all.add(f.move);f.choice=1;
   hazards=[];runState.through=sec.finish;
   runState.elapsed=runState.time=timeAt(q.s)-.31;runState.D=positionAt(runState.time);runState.speed=speedAt(runState.D);
   const wake=name==='LAUNCH',row=tokens.filter(o=>o.l===q.l&&o.s>runState.D&&o.s<=q.s+4*coinGap(q.s)+.001);
   tokens=wake?row.slice():[];
   runner.x=runner.lineX=runner.from=q.l*LANE;runner.target=q.l;
   if(wake){
    if(!movePrompt(section(runState.D)).cue.endsWith('UP NOW'))throw Error('Late water cue');
    runner.x+=1.26;
    if(movePrompt(section(runState.D)).cue.endsWith('UP NOW'))throw Error('Wrong lane for takeoff');
    runner.x=q.l*LANE
   }
   if(take)action(wake?'up':'down');
   let lift=0,wheel=0,contacts=0;
   const sound=audio.fx;
   audio.fx=(type,id,...rest)=>{
    if(type==='wheelDown'){
     if(id!==sec.index||line.wheelie>.061||runner.airTime)throw Error('Early front contact');
     contacts++
    }else sound(type,id,...rest)
   };
   try{for(let n=0;n<102;n++){
    tick(1/120);
    lift=max(lift,line.grind);wheel=max(wheel,line.wheelie);
    if(n===38&&take&&name==='WHEELIE'){
     const paint=draw,hub=bicycleWheel,up=[0,cos(tilt(runState.D)),sin(tilt(runState.D))];
     let front,rear;
     draw=()=>{};
     bicycleWheel=(x,y,z,r,thick)=>{
      const rise=dot3(pointInFrame(M,[x,y,z]),up)-r-(thick>1.34?.0114:0);
      if(z<0)front=rise;else rear=rise
     };
     try{avatar(runner,posture(runState.D))}finally{draw=paint;bicycleWheel=hub}
     if(!(front>.37&&front<.61&&abs(rear)<.006))throw Error('Wheel lift '+front+' / '+rear)
    }
    if(n===29){
     if(wake&&take&&pickupY(row.at(-1))<2.7)throw Error('Flat launch trail');
     const prior=M;
     runState.trackY=height(runState.D);buildingBay=new Map();
     try{
      featureModel(f);
      if(!buildingBay.size||prior!==M||laneSubject||occlusion)throw Error('Missing or leaking '+name);
      for(const batch of buildingBay.values())if(!batch.u.every(Number.isFinite))throw Error('Invalid bonus marker')
     }finally{buildingBay=null}
    }
   }}finally{audio.fx=sound}
   if(contacts!==+(take&&name==='WHEELIE'))throw Error('Front tyre accents '+name);
   if(wake&&(row.length<4||row.some(c=>!c.collected)||line.wake))throw Error('Unreachable wake pickups');
   if(!!f.bonus!==take||line.chain!==+take)throw Error('Missed or duplicated '+name);
   if((name==='GRIND')!==(lift>.162)||line.grind)throw Error('Coping height '+name);
   if((take&&name==='WHEELIE')!==(wheel>.92)||line.wheelie>.002)throw Error('Wheel contact '+name)
  }
 }
 if(all.size!==7)throw Error('Missing feature');
 runState.expedition=false;ready()
}`)
console.log('Rode and bypassed each marked line, including wheelies, slides, glides and grinds.')


// Observe the real obstacle submission pass. A late double should be
// fully visible at least 0.57 s before contact even at boost speed.
run(`{
 const old=hazard;
 try{
  runState.expedition=true;ready();play();
  const lap=courseAt(courseAt(0).finish+1);
  const start=lap.edges[frontierOrder.indexOf(11)];
  runState.D=start+613;runState.elapsed=runState.time=timeAt(runState.D);runState.speed=speedAt(runState.D);extend();
  const seen=[],range=sightRange();
  if(range<runState.speed*(1+boostGain)*.57)throw Error('Short view of the longboard descent');
  const pair=[0,1].map(l=>({s:runState.D+range-1,l,type:l,chapter:11,id:7,variant:l}));
  hazards=[...pair,{...pair[0],s:runState.D+range+20.5},{...pair[0],s:runState.D+range+44}];
  hazard=(h,s)=>seen.push([h,occlusion,laneSubject]);
  line.charge=boostCost;fireBoost();line.thrust=1;frame(0);
  if(sightRange()!==range||seen.length!==3||seen[0][1]||seen[1][1]||
     abs(seen[2][1]-.5)>.001||!seen[1][2]||laneSubject||occlusion)throw Error('Unstable hazard range or fade');
  // The gate and its first safe coin should be visible along with
  // the pair of obstacles. Test the marker itself, not just the HUD.
  const mint=coin,bar=girder,guide=runState.D+range-1;
  let minted=0,directions=0;
  try{
   coin=(x,y,z)=>{if(abs(M[11]+z+range-1)<.01&&!occlusion&&laneSubject===2)minted++};
   tokens=[];money(guide,0);tokens[0].guide=1;
   frame(0);
   girder=()=>{if(!occlusion&&laneSubject===2)directions++};
   checkpoint(guide,0,1,0);
   if(!minted||!directions||laneSubject||occlusion)throw Error('Late gate or pickup lost its sightline')
  }finally{coin=mint;girder=bar}
  const third=courseAt(lap.finish+1),i=frontierOrder.indexOf(9);
  runState.speed=speedAt(mix(third.edges[i],third.edges[i+1],.5));
  if(sightRange()<runState.speed*(1+boostGain)*.57)throw Error('Short view of the third North Pass');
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
  runState.D=d;runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);
  runState.through=section(runState.D).start;extend();bays.length=0;frame(0);
  if(laneSubject||occlusion)throw Error('Leaked surface mask')
 };
 try{
  draw=(...args)=>{if(laneSubject===-2&&occlusion<1)bays.push(runState.D-M[11]);submit(...args)};
  for(runState.expedition of [false,true]){
   ready();play();
   for(let i=0,c=courseAt(courseAt(0).finish);i<2;i++,c=courseAt(c.finish)){
    inspect(c.cliff-81);
    if(bays.some(s=>s>c.cliff+(runState.expedition?110:0)))throw Error('Road across flight');
    inspect((c.city+c.finish)*.5);
    const last=runState.D+sightRange()+40+(runState.expedition?0:streetLength.tram);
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
  runState.expedition=false;ready();play();runState.D=246;runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);
  runner.x=LANE;runner.target=1;cam.x=.56;
  const seen=[];
  hazard=(h,s)=>seen.push([h.l,occlusion]);
  const look=(v,at)=>{
   hazards=[0,-1].map(l=>({...v,l,type:0,s:runState.D-at}));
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
  runState.D+=4;cam.x=2.17;seen.length=0;frame(0);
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
 gallery=()=>{anchors.push(runState.D-M[11]);build()};
 // Two alternating 120 m bays now hold a gallery and a survey quay.
 for(let split of [60,300,540]){
  const quay=split+120;runState.D=quay;runState.elapsed=runState.time=timeAt(runState.D);runState.speed=speedAt(runState.D);extend();anchors=[];
  frame(0);
  if(anchors.includes(quay-15))throw Error('Gallery cuts into the quay');
  for(let delta of [-.000025,.000025,8,12]){
   runState.D=split+delta;runState.elapsed=runState.time=timeAt(runState.D);runState.speed=speedAt(runState.D);extend();anchors=[];
   frame(0);
   if(!anchors.includes(split-15))throw Error('Vanishing upper gallery at '+runState.D);
   if(occlusion||translucent.some(group=>group.length))throw Error('Fade state leaked');
  }
 }
 gallery=build;
}`)
console.log('All opening galleries stay loaded while the forward spans are in view.')

// Track an actual carve, including the early edge change, mid-turn
// reversal, loss of snow contact and the first fresh mark after landing.
run(`{
 const sample=n=>{for(let i=0;i<n;i++)tick(1/120)};
 play();runState.D=courseAt(0).summit+236;runState.elapsed=runState.time=timeAt(runState.D);runState.speed=speedAt(runState.D);extend();
 hazards=[];tokens=[];sample(18);
 action('right');sample(15);
 if(runner.bearing>=-.18||runner.edge<=.22||runner.pressure<.31)throw Error('No loaded turn');
 if(!tracks.some(p=>p.k===2&&p.slide>.28)||!particles.some(b=>b.powder))throw Error('No carve trace');
 const before=runner.x;
 action('left');sample(1);
 if(runner.x<before||runner.x>before+.14)throw Error('Abrupt carve reversal');
 sample(52);
 if(runner.target!==0||Math.abs(runner.x)>.27)throw Error('Missed centre lane');
 action('up');sample(14);let last=tracks.at(-1);
 sample(39);
 if(!runner.jump||tracks.at(-1)!==last||runner.pressure>.015)throw Error('Airborne edge contact');
 sample(66);
 if(runner.jump||tracks.at(-1)===last||runner.land<=0)throw Error('No landing');
 shieldStyle=0;runner.shield=true;sample(12);
 if(!particles.some(b=>b.spark))throw Error('Missing active shield trail');
 avatar(runner,posture(runState.D));
 if(shieldGlass.i!==shieldGlass.stride)throw Error('Missing shield shell');
 for(let o of items)o.i=0
}`)
console.log('Snowboard steering, edge pressure, fresh tracks, shield particles and landing passed.')

// Inspect the drawn shell at peak pickup expansion, including a wave crest.
// Its lower edge should follow the hull while the top stays out of the lane ahead.
run(`{
 play();
 const ski=posture(courseAt(0).lake+195);
 const p={...runner,ride:newRide(),shield:true,charged:runState.elapsed};
 runState.time=PI/(2*5.2);
 for(const low of [0,1])for(const heave of [-.08,.08]){
  p.low=low;p.ride.heave=heave;
  fieldEffect(p,ski);
  const center=shieldGlass.u[7],radius=shieldGlass.u[5]/2;
  if(shieldGlass.i!==shieldGlass.stride||!(radius>.7&&center+radius-heave<1.82-.25*low))
   throw Error('Jet ski shield obstructs the lane');
  if(abs(center-radius-heave)>.05)throw Error('Shield detached from hull');
  for(const obj of items)obj.i=0
 }
 const jump=shieldShape({...p,jump:1},ski).y-shieldShape(p,ski).y;
 if(abs(jump-1.97)>.001)throw Error('Shield left behind during jump');
 if(shieldShape(p,{...ski,wild:frontier[2]}).ski)throw Error('Airboat received jet ski shield');
}`)
console.log('Jet ski shield clearance, hull tracking and jump passed.')

// Check contact through both steering directions, including the instant a
// gate starts to count as cleared. Measure in the leaning torso frame.
run(`{
 const originalArm=solveArm,originalLeg=solveLeg;
 const diff=(q,r)=>Math.hypot(...q.map((n,j)=>n-r[j]));
 let checks=0;
 solveArm=(m,o,a,p)=>{
  const joint=originalArm(m,o,a,p),b=m.gear.bars;
  const point=b.points[a===1?1:0];
  if(diff(joint.Q,mount(b.frame,...point))>.001)throw Error('Hand came off bike');
  for(let j=0;j<=10;j++){
   const [x,y,z]=mount(b.frame,...mixPoint([0,-.04,-.092],point,j/10));
   if(y>0&&y<.70&&Math.hypot(x/.279,z/.183)<1.145)throw Error('Chest struck the handlebars');
  }
  checks++;return joint
 };
 solveLeg=(m,o,a,t,p)=>{
  const joint=originalLeg(m,o,a,t,p),pegs=m.gear.pegs;
  if(diff(joint.C,mount(pegs.frame,...pegs.points[a===1?1:0]))>.001)throw Error('Missed bike pedal');
  return joint
 };
 runState.expedition=true;
 for(const edge of frontierCourse(0).edges.slice(0,-1)){
  if(!section(edge).wild.cycle)continue;
  ready();play();runState.D=edge+202;runState.speed=speedAt(runState.D);runState.time=runState.elapsed=timeAt(runState.D);
  extend();runner.age=1;tokens=[];hazards=[];action('right');
  for(let j=0;j<36;j++){
   if(j===12)action('left');
   tick(1/90);
   if(j%3===0)for(let low of [0,.25,.481,.78,1]){
    avatar({...runner,low},posture(runState.D));
    for(let o of items)o.i=0
   }
  }
 }
 if(checks!==480)throw Error('Missing bike poses');
 solveArm=originalArm;solveLeg=originalLeg;runState.expedition=false;ready()
}`)
console.log('Checked 480 handlebar and pedal contacts on the four bike rigs through duck and reversal.')

// Drive the joins at simulation rate. Check the boot and hand in each
// moving rig's frame, including a duck followed by a steering reversal.
run(`{
 const leg=solveLeg,arm=solveArm,fin=swimFin,dpv=seaScooter;
 const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 let previous,grips=0,boots=0,fins=0,plant=0;
 solveLeg=(m,o,a,t,p)=>{
  const q=leg(m,o,a,t,p),g=m.gear;
  if(g.pegs&&g.lock===1){
   if(dist(q.C,mount(g.pegs.frame,...g.pegs.points[a>0?1:0]))>.001)throw Error('Loose footrest '+runState.D);
   boots++
  }
  if(!o.wild&&o.a> -4.4&&o.a< -2.5){
   const h=dot3(axisOf(t,1),axisOf(q.shoe.sole,3).map((v,i)=>v-t[4*i+3]));
   if(h<.19)throw Error('Foot through takeoff grate');
   plant++
  }
  return q
 };
 solveArm=(m,o,a,p)=>{
  const q=arm(m,o,a,p),g=m.gear;
  if(g.bars&&g.lock===1){
   if(dist(q.Q,mount(g.bars.frame,...g.bars.points[a>0?1:0]))>.001)throw Error('Lost grip '+runState.D);
   grips++
  }
  const e=pointInFrame(M,q.E);e[0]-=p.x;
  if(previous[a]&&dist(e,previous[a])>.26)throw Error('Elbow snapped '+runState.D);
  previous[a]=e;
  return q
 };
 swimFin=seaScooter=()=>{
  if(runState.D<=courseAt(runState.D).dive)throw Error('Dive equipment deployed above the bay');
  fins++
 };
 for(const alt of [false,true]){
  runState.expedition=alt;
  for(const i of alt?[3,4,5,6,7,8,9]:[1,3,4]){
   ready();play();previous={};
   runState.elapsed=runState.time=timeAt(courseAt(0).edges[i])-.95;
   runState.D=positionAt(runState.time);runState.speed=speedAt(runState.D);extend();runner.age=1;tokens=[];hazards=[];
   for(let j=-114;j<=98;j++){
    if(j===-88)action('down');
    if(j===-36||j===21)action('left');
    if(j===-14)action('right');
    avatar(runner,posture(runState.D));
    for(const shape of items)shape.i=0;
    tick(1/120)
   }
  }
 }
 if(!plant||!fins||!grips||!boots)throw Error('Missed transfer checks');
 solveArm=arm;solveLeg=leg;swimFin=fin;seaScooter=dpv;runState.expedition=false;ready()
}`)
console.log('Checked takeoff, submerged gear and Frontier controls through duck and reversal.')

// Inspect the rendered grip and sole matrices through both spins. An
// airborne skateboard must be able to rotate without taking the shoes
// with it. After the catch both soles should align with the deck again.
run(`{
 const arm=solveArm,leg=solveLeg,render=draw,quiet=muted;
 const gap=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
 let contacts,caught,released,stroke,deck;
 draw=()=>{};muted=true;
 solveLeg=(m,o,a,t,p)=>{
  const z=leg(m,o,a,t,p),g=m.gear,k=m.air;
  if(k&&g.freeFeet){
   deck=g.deck;
   if(abs(Math.hypot(...axisOf(deck,2))-1)>.001)throw Error('Spinning deck stretched');
   const normal=axisOf(deck,1),pt=axisOf(z.shoe.sole,3);
   const lift=dot3(normal,pt.map((v,j)=>v-deck[j*4+3]));
   if(k.u>.83&&!k.back){
    if(abs(lift-.163)>.001||dot3(normal,axisOf(z.shoe.sole,1))<.999)throw Error('Missed board catch');
    caught++
   }
   if(k.u>.31&&k.u<.56&&
      (o.wild?dot3(axisOf(deck,2),axisOf(g.track,2))<-.63:dot3(normal,axisOf(z.shoe.sole,1))<-.63))released++
  }
  return z
 };
 solveArm=(m,o,a,p)=>{
  const z=arm(m,o,a,p),g=m.gear,k=m.air;
  if(k&&a===k.a){
   stroke=max(stroke,k.shape);
   let target;
   if(k.grab===1){
    const q=g.railGrip;
    target=mount(g.deck,q.x,q.y,q.z)
   }else if(!o.wild&&o.inline&&k.shape===1){
    const c=g[a].C;
    target=mount(g.hip,c[0]+.117*a,c[1]+.089,c[2]-.021)
   }
   if(target){
    if(gap(z.Q,target)>.001)throw Error('Missed grab');
    contacts++
   }
  }
  return z
 };
 for(const slot of [0,2,5,7,9,19,21])for(const dir of [1,-1]){
  runState.expedition=slot>=10;
  const i=slot%10+(slot>=20?10:0);
  ready(i);play();
  const s=section(courseAt(0).edges[i]);
  runState.D=s.start+.27*s.len;runState.speed=speedAt(runState.D);runState.elapsed=runState.time=timeAt(runState.D);
  hazards=[];tokens=[];line.forks.get(s.start).kickers=[];
  contacts=caught=released=stroke=0;deck=null;
  action('trick');line.roll.direction=dir;
  for(let j=0;j<113;j++){
   if(j===73)action('down');
   tick(1/120);runState.trackY=height(runState.D);
   if(j%2===0)avatar(runner,posture(runState.D))
  }
  if(stroke<.99||!line.perfect||line.roll)throw Error('Missed landing '+slot);
  if((slot===2||slot===5||slot===9)&&!contacts)throw Error('Skipped grab '+slot);
  if((slot===7||slot===21)&&(!deck||!released||!caught))throw Error('Skipped flip or catch '+slot)
 }
 draw=render;solveArm=arm;solveLeg=leg;runState.expedition=false;muted=quiet;ready()
}`)
console.log('Verified both spin directions, real grab points, independent flips, board catches and perfect landings.')

// A turn of the fork must move the grips without letting go of the pedals.
run(`{
 const leg=solveLeg,arm=solveArm,near=(q,g,a)=>{
  const h=mount(g.frame,...g.points[a>0?1:0]);
  if(!(Math.hypot(...q.map((x,j)=>x-h[j]))<.001))throw Error('Missed bicycle contact at '+runState.D)
 };
 let peak=0;
 solveLeg=(m,o,a,t,p)=>{
  const q=leg(m,o,a,t,p);
  if(m.bikeAir)near(q.C,m.gear.pegs,a);
  return q
 };
 solveArm=(m,o,a,p)=>{
  const q=arm(m,o,a,p);
  if(m.bikeAir){
   near(q.Q,m.gear.bars,a);
   peak=max(peak,-m.bikeAir.a*m.bikeAir.bar)
  }
  return q
 };
 runState.expedition=true;
 for(const [id,minTurn] of [[0,.30],[1,.8],[6,.44],[8,3.08]])for(const dir of signs){
  ready();play();peak=0;
  runState.elapsed=runState.time=timeAt(courseAt(0).edges[frontierOrder.indexOf(id)]+244);
  runState.D=positionAt(runState.time);runState.speed=speedAt(runState.D);extend();runner.age=1;hazards=[];tokens=[];
  runner.lead=dir;action('trick');
  for(let j=0;j<109;j++){
   if(j===23)action(dir>0?'left':'right');
   if(dir<0&&j===53)action('down');
   avatar(runner,posture(runState.D));
   for(const shape of items)shape.i=0;
   tick(1/120)
  }
  if(!(peak>minTurn)||line.roll)throw Error('Incomplete bike trick '+id)
 }
 solveArm=arm;solveLeg=leg;runState.expedition=false;ready()
}`)
console.log('Verified moving grips and pedals through eight bicycle tricks and recoveries.')

// A foot can remain attached even with the crank running in reverse.
run(`{
 const oldTime=runState.time;
 for(const rig of [0,1,6,8]){
  let previous;
  for(let k=0;k<=120;k++){
   runState.time=k/90;
   const gear={};
   cycleModel(rig,gear,0);
   const now=gear.pegs.points.map(([x,y,z])=>[y-.115-.337,z-.065-.067]);
   const [[ay,az],[by,bz]]=now;
   if(Math.hypot(ay+by,az+bz)>1e-7)throw Error('Cranks out of phase');
   for(const [j,[y,z]] of now.entries()){
    if(abs(Math.hypot(y,z)-(rig===6?0:.153))>1e-7)throw Error('Bad pedal radius');
    if(previous&&rig!==6&&previous[j][0]*z-previous[j][1]*y>=0)
     throw Error('Pedal moves backward on bike '+rig)
   }
   previous=now;for(const mesh of items)mesh.i=0
  }
 }
 runState.time=oldTime
}`)
console.log('Checked forward crank rotation, opposed pedals and the fixed motocross pegs.')

// Seek to each launch under real gravity. The arc is optional, including
// when a player is already holding a tuck on the approach.
run(`{
 const rides=new Set();let launched=0;
 for(const wild of [false,true]){
  runState.expedition=wild;ready();play();
  for(const start of courseAt(0).edges.slice(0,-1)){
   runState.D=start+36;runState.speed=speedAt(runState.D);runState.elapsed=runState.time=timeAt(runState.D);extend();
   const plan=line.forks.get(start);
   for(const k of plan.kickers||[]){
    if(k.l===k.row.l||hazards.some(h=>h.s===k.row.s&&h.l===k.l))throw Error('Obstructed kicker');
    rides.add((wild?'f':'c')+(wild?section(start).index:plan.id));
    for(const boost of [false,true])for(const bypass of [true,false]){
     for(const c of k.coins)c.collected=false;
     if(boost){line.charge=boostCost;action('boost')}
     runState.D=k.from-1;runState.speed=speedAt(runState.D);runState.time=runState.elapsed=timeAt(runState.D);
     const x=k.l*LANE;
     Object.assign(runner,{x,lineX:x,target:k.l,from:x,age:1,shift:1,low:0,crouch:0,inv:0,airTime:0,jump:0});
     if(bypass)action('down');
     let crest=0;
     while(runState.D<k.s+.49*speedAt(k.s)){
      if(uiState.mode!=='play')throw Error('Lost on ramp');
      tick(1/90);
      crest=max(crest,runner.jump);
     }
     if(bypass?crest>0:crest<.99||!k.coins.every(c=>c.collected))throw Error('Kicker launch or bypass');
     line.flight=null;line.kickY=0;cutBoost();
    }
    launched++
   }
  }
 }
 if(rides.size!==8||launched<8)throw Error('Missing jump sites');
 runState.expedition=false;ready()
}`)
console.log('Eight rides have optional ramps. Checked the bypass and all three airborne coins at every first-lap jump.')

// Preview on the current ride without advancing the course, changing
// equipment or giving the player protection. Cancel leaves the save intact.
run(`{
 shieldStyle=preferredShield();ready();choose('log');choose('shields');const t=runState.time,d=runState.D;
 if(shieldIndex()!==4)throw Error('Preview must open on Aura');
 choose('shieldNext');
 for(let i=0;i<5;i++){
  tick(.12);frame(.01);
  if(!hot.has('shieldApply')||!hot.has('shieldCancel')||!hot.has('shieldPrev')||!hot.has('shieldNext'))throw Error('Missing shield controls');
  if(shieldIndex()!==i||runner.shield||runState.time!==t||runState.D!==d||occlusion||suitLight)throw Error('Preview changed the run');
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
  shieldStyle=j;runner.shield=true;runner.inv=0;hazards=[];tokens=[];
  put(runState.D,0,0,0,0);detect();frame(.01);
  if(runner.shield||runner.inv<=0||!hazards[0].hit||uiState.mode!=='play')throw Error('Shield failed '+j)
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
   line.forks.clear();hazards=[];tokens=[];generate(sec);tokens=[];
   const rows=hazards;
   for(const h of rows){
    runState.D=h.s;runState.speed=speedAt(runState.D);runState.time=runState.elapsed=timeAt(runState.D);runState.trackY=height(runState.D);weather(runState.D);
    const k=contactModel(h,h.s);if(kinds.has(k))continue;
    camera(posture(runState.D));
    kinds.add(k);const before=events.length;
    line.impacts=[];hazards=[h];runner.x=actorX(h,h.s);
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
    hazards=[];runState.elapsed+=.031;runState.D+=runState.speed*.031;runState.trackY=height(runState.D);
    const count=visual();
    check(count>0&&visual()===count,k+' contact');
    // Check the actors themselves after the opening flash, even when
    // the game has already discarded the original traffic row.
    if(k!=='balloon'&&k!=='train'){
     const actor=q.parts?rigidDeflection:roadContact.has(k)?trafficDeflection:livingDeflection;
     const shot=t=>{
      runState.elapsed=runState.time=q.at+t;runState.D=positionAt(runState.elapsed);runState.trackY=height(runState.D);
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
    runState.elapsed+=contactLife;check(visual()===0,k+' expiration')
   }
  }
 }
 check(sounds.size===12&&kinds.size===57,'incomplete coverage');
 runState.expedition=false;ready();play();hazards=[];tokens=[];runner.shield=true;
 put(runState.D,0,0,0,0);put(runState.D,1,1,0,0);
 const before=events.length;recordFrame(true);detect();recordFrame(true);
 const a=line.impacts[0];check(a.side===-1,'wrong exit');
 runner.x=LANE;runner.shield=true;detect();
 check(line.impacts.length===2&&!line.impacts[1].spend&&runner.shield&&events.length===before+1,'duplicate pulse');
 pause();const t=runState.elapsed;tick(.33);check(runState.elapsed===t,'pause');unpause();
 for(let i=0;i<Math.ceil(120*contactLife)+2;i++)tick(1/120);
 check(!line.impacts.length,'retained fragments');
 restoreFrame(reel.frames[1]);
 check(line.impacts.length===1&&line.impacts[0]===a&&!runner.shield&&hazards[0].hit,'rewind after');
 restoreFrame(reel.frames[0]);
 check(!line.impacts.length&&runner.shield&&!hazards[0].hit&&events.length===before+1,'rewind before');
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
 ready(0);play();hazards=[];tokens=[];
 runState.D=34*5+.85;runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);runState.trackY=height(runState.D);
 put(runState.D,-1,1,0,0);put(runState.D,0,0,0,0);put(runState.D+20,0,1,0,0);
 runner.x=-LANE;runner.shield=true;detect();
 const reels=line.impacts[0];
 check(reels.kind==='reels'&&reels.rightBusy&&!reels.leftBusy&&reels.clearance===20,'rail clearance');
 for(const extra of [0,boostGain])for(const u of [.089,.183,.257,.346]){
  runState.D=reels.d+runState.speed*(u+extra*boostIntegral(u));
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
  ready(id);play();hazards=[];tokens=[];
  const edge=courseAt(0).edges[id];
  runState.D=edge+183;runState.time=runState.elapsed=timeAt(runState.D);runState.trackY=height(runState.D);weather(runState.D);
  put(runState.D,0,id===2?0:1,id,0);hazards[0].variant=0;
  const at=runState.elapsed;
  runState.time=runState.elapsed=at-.49;runState.D=positionAt(runState.elapsed);recordFrame(true);
  runState.time=runState.elapsed=at;runState.D=positionAt(runState.elapsed);detect();tick(.232);
  check(uiState.mode==='fall'&&runner.collision?.kind===(id===2?'snowman':'bird'),'crash tag');
  check(visual()>0&&!line.impacts.length,'wipeout spray');
  tick(.688);check(!visual(),'stale wipeout');
  const collision=runner.collision;
  rewindRun();tick(.13);
  check(uiState.mode==='rewind'&&runner.fall>0&&runState.elapsed<at&&runner.collision===collision&&visual()>0,'early cut on rewind');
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
  ready();play();runState.D=courseAt(0).edges[1]+150;
  runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);runState.trackY=height(runState.D);
  hazards=[{s:runState.D,l:0,id:1,type:1,activity:'flock'}];tokens=[];heard.length=0;
  detect();
  if(uiState.mode!=='fall'||!heard.includes('fall1')||heard.filter(k=>k.startsWith('move')).join()!=='movebuffet')
   throw Error('Unprotected flock '+heard);
  // A lane change may trigger the warning and collision between two
  // updates of the mixer. Only that actor's call replaces the yelp.
  for(const person of [{id:8,type:0},{id:8,type:0,relax:true},{id:9,type:0,activity:'paddler'},{id:1,type:1}]){
   for(const own of [true,false]){
    ready();play();runState.D=courseAt(0).edges[order.indexOf(person.id)]+150;
    runState.elapsed=runState.time=timeAt(runState.D);runState.speed=speedAt(runState.D);runState.trackY=height(runState.D);
    const actor={...person,s:runState.D+.27,l:0};
    hazards=[actor];tokens=[];runner.shield=true;audio.update();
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

// Verify the geometry that leaves the balloon, including the two riders,
// and the still-attached position when revisiting the frame before a snap.
run(`{
 for(runState.expedition of [false,true]){
  ready();play();
  const s=courseAt(0).edges[runState.expedition?7:1]+146;
  const h={s,id:1,l:-1,variant:2,type:0,chapter:runState.expedition?7:undefined};
  runState.D=s;runState.time=runState.elapsed=timeAt(s);runState.speed=speedAt(s);runState.trackY=height(runState.D);
  hazards=[h];tokens=[];runner.x=-LANE;runner.shield=true;detect();
  const q=line.impacts[0];
  function balloonFrame(t){
   runState.elapsed=runState.time=q.at+t;runState.D=positionAt(runState.time);runState.trackY=height(runState.D);
   buildingBay=new Map();
   try{
    balloonDeflection(q,t);
    const faces=buildingBay.get(guestFace),silk=buildingBay.get(gores[0]).u;
    if(faces.i!==2*guestFace.stride)throw Error('Missing balloon passengers');
    return [silk[7],faces.u[7],faces.u[7+guestFace.stride]]
   }finally{buildingBay=null}
  }
  const joined=balloonFrame(.038),top=balloonFrame(.151),fall=balloonFrame(.469);
  if(fall[0]-top[0]<4||fall[1]>top[1]-1.5||fall[2]>top[2]-1.5||
     joined.some((v,i)=>v!==balloonFrame(.038)[i]))throw Error('Balloon separation or rewind')
 }
 runState.expedition=false;ready()
}`)
console.log('Verified both balloon rigs separate, carry their passengers down and reassemble on rewind.')

// On the open causeway the whole car rolls above its wheels. Inside
// Low Station the cab separates and the middle of the track opens up.
run(`{
 for(const site of [0,1,2]){
  runState.expedition=false;ready();play();
  const f=line.forks.get(0),s=[92,f.from+43,f.to-5.5][site],covered=site>0;
  f.choice=covered?1:-1;
  runState.D=s;runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);runState.trackY=height(runState.D);
  hazards=[];tokens=[];put(s,0,0,0,vermilion);runner.shield=true;
  detect();
  const q=line.impacts[0];
  if(q.burst!==covered||!q.parts[carriage.cab].some(p=>p.mesh===cabGlass)||
     q.parts.length!==carriage.axle+8||q.parts.slice(-8).some(g=>g.length<4))
   throw Error('Carriage partition or headroom');
  // At the lip of the exit the rear wheels are already on level steel.
  // Compare all eight hubs before and after detaching the wheelsets.
  function hubs(draw){
   buildingBay=new Map();
   try{
    draw();
    const wheel=tubeGeom(16),{u,i}=buildingBay.get(wheel),out=[];
    for(let j=0;j<i;j+=wheel.stride)if(abs(abs(u[j+1])-.206)<.001){
     const at=runState.D-u[j+11],a=10*floor(at/10),grade=(height(a+10)-height(a))*.1;
     const gap=(u[j+7]+runState.trackY-height(a)-grade*(at-a))/Math.hypot(1,grade);
     if(abs(gap-.613)>.004)throw Error('Wheel lifted off the steel at '+at);
     out.push([u[j+3],u[j+7],at])
    }
    if(out.length!==8)throw Error('Missing wheelset');
    return out.sort((a,b)=>a[0]-b[0]||a[2]-b[2]).flat()
   }finally{buildingBay=null}
  }
  const attached=hubs(()=>hazard(q.h)),loose=hubs(()=>drawDeflections());
  if(attached.some((v,i)=>abs(v-loose[i])>.001))throw Error('Wheel jumped on Aura contact');
  function inspect(t){
   runState.elapsed=runState.time=q.at+t;runState.D=positionAt(runState.time);runState.trackY=height(runState.D);weather(runState.D);
   const p=posture(runState.D);camera(p);
   const fov=cam.fov;
   camera(p);if(fov!==cam.fov)throw Error('Accumulating hit camera');
   buildingBay=new Map();
   try{
    drawDeflections();
    const cap=buildingBay.get(cabRoof)?.u;
    return {x:cap?.[3],y:cap?.[7],power:railHeat.power,fov}
   }finally{buildingBay=null}
  }
  const intact=inspect(0),hot=inspect(.085),later=inspect(.282),end=inspect(1.201);
  if(intact.power||hot.power<.5||hot.fov<=intact.fov||end.power||end.y!==undefined)
   throw Error('Impact lighting or timing');
  if(covered?abs(later.x)<1.83:later.y<2.45)throw Error('Cab did not leave track');
  if(inspect(.282).y!==later.y)throw Error('Carriage rewind')
 }
 ready()
}`)
console.log('Verified carriage headroom, eight wheel sets, cab launch, track lighting and camera recovery.')

// Check the optics on both shores. The channel is continuous even at
// changes in slope. A passive school never inherits the hazard light.
run(`{
 ready();play();const {dive,bore}=courseAt(runState.D);
 const datum=height(dive-5);
 for(let i=0;i<=100;i++){
  const s=mix(dive-5,bore,i/100);
  if(height(s)>datum+.0001||abs(tilt(s))>.244)throw Error('Reef grade '+s)
 }
 if(abs(height(bore)-datum)>.001||datum-height((bore+dive)*.5)<11)throw Error('Reef basin');
 // Sample from each waterline toward the bed at 60 Hz. A fixed-length
 // chute can have a gentle grade yet traverse eight metres in a blink.
 for(let lap=0,c=courseAt(0);lap<3;lap++,c=courseAt(c.finish+1)){
  const level=height(c.dive-5);
  if(abs(height(c.bore)-level)>.001)throw Error('Shifted estuary datum');
  for(const edge of [c.dive,c.bore]){
   const t=timeAt(edge),direction=edge===c.dive?1:-1;
   let prior=level-height(edge),crossing=0;
   for(let frame=1;frame<=60;frame++){
    const depth=level-height(positionAt(t+direction*frame/60));
    if(depth<prior-.0001||depth-prior>.38)throw Error('Abrupt reef grade on lap '+lap+' at '+edge);
    if(depth>2&&depth<6)crossing++;
    prior=depth
   }
   if(crossing<10||abs(prior-8)>.001)throw Error('Short reef passage on lap '+lap+' at '+edge)
  }
 }
 runState.D=dive+250;runState.speed=speedAt(runState.D);runState.elapsed=runState.time=timeAt(runState.D);runState.trackY=height(runState.D);extend();weather(runState.D);
 const original=draw;
 let marked=0,other=0;
 draw=(o,x,y,z,w,h,d,c,g=0)=>{if(animalPass===16)marked++;else other++};
 try{
  for(let type=0;type<3;type++){
   const old=marked;
   newHazard({id:5,s:runState.D+20,type,variant:type},runState.D+20);
   if(marked===old||animalPass||other)throw Error('Unlit or leaking obstacle')
  }
  const n=marked;reefFish(.6,0x88bbaa);
  if(!other||marked!==n)throw Error('School and lane material mismatch')
 }finally{draw=original}
 for(let j=0;j<3;j++){
  frame(1/60);tick(1/60)
 }
 if(jets.some(v=>v.length!==3||!v.every(q=>Number.isFinite(q.s+q.y+q.x))))throw Error('Scooter wash not attached');
 if(jets[1][0].x-jets[0][0].x<.98)throw Error('Scooter jet alignment');
 ready();
 if(jets.some(v=>v.length))throw Error('Old wake on retry')
}`)
console.log('Tidal Gardens waterline, lane animal contrast flags, scooter nozzles and trail reset passed.')

// Check the visible model, since some Frontier rides share controls
// with a different vehicle on Coast.
run(`{
 runState.expedition=true;ready();
 for(const i of [1,7,10,11]){
  const sec=section(courseAt(0).edges[frontierOrder.indexOf(i)]);
  hazards=[];tokens=[];generate(sec);
  const subjects=hazards.filter(h=>h.type===(i===7?1:0));
  if(!subjects.length)throw Error('No Frontier fixture '+i);
  for(const h of subjects){
   if(i===10&&(h.drive||signalFor(h)||obstacleDepth(h)!==1.12||obstacleS(h,h.s-10)!==h.s))throw Error('Mobile ice');
   if(i===11&&(h.drive||signalFor(h)||obstacleDepth(h)!==4.08))throw Error('Rain Steps parking');
   if(i===1&&(!h.drive||signalFor(h)!=='horn'||obstacleDepth(h)!==4.08))throw Error('Azure traffic');
   if(i===7&&signalFor(h)!=='raptor')throw Error('Canyon hawk')
  }
 }
 runState.expedition=false;ready()
}`)
console.log('Verified fixed fjord ice, Rain Steps bumpers, Azure traffic and the canyon hawk.')

// The oncoming line, overhead clearance, work sites and Sky Walk all
// use the final lane schedule, including later, faster laps.
run(`{
 const streets=new Set();
 let d=0;
 for(let i=0;i<5;i++){
  const trip=courseAt(d),sec=section(trip.city);
  d=trip.finish+1;
  ready();hazards=[];tokens=[];generate(sec);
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
  for(const h of hazards){
   const role=h.street;
   if(!Number.isFinite(streetLength[role])||h.bus!==(role==='bus')||
    h.type!==(role==='work'?1:role==='scaffold'?2:0))throw Error('Wrong road collision class '+role);
   streets.add(role);
   const end=h.s+obstacleDepth(h)+(h.drive?.room||0);
   const next=h.s+mod(25-(h.s-sec.start),60);
   if(end>next-3.99||h.s<next-54.51)throw Error('Obstructed zebra crossing '+role);
   // A cross street must not put a passing bus in front of the
   // next obstacle just as the player has to start the turn.
   const before=runState.D;
   runState.D=positionAt(timeAt(h.s)-.89);
   for(let s=next-60;s+2>runState.D;s-=60){
    const car=crossingVehicle(s,section(s));
    if(car&&car.x*car.a-(car.bus?7.84:4.06)<4.4)throw Error('Blind intersection before '+role)
   }
   runState.D=before;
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
  const sec=section(d);hazards=[];tokens=[];generate(sec);
  const fleet=hazards.filter(h=>h.drive);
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
   resetTraffic();hazards=[h];events=[];
   const approach=(gap,x)=>{
    runState.D=h.s-gap;runState.elapsed=runState.time=timeAt(runState.D);runState.speed=speedAt(runState.D);
    runner.x=x;trafficTick()
   };
   const lane=h.l*LANE,beside=h.l===0?LANE:0;
   approach(40,lane);
   approach(17,lane);
   if(obstacleS(h)-runState.D<=18)throw Error('Test needs the actual cab beyond the warning range');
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
   if(Math.abs(z-(runState.D-obstacleS(h)))>.00001)throw Error('Vehicle hitbox drift');
   runState.D=h.s+obstacleDepth(h)-.21;detect();
   if(uiState.mode!=='play')throw Error('Invisible tail');
   runState.D=h.s;runner.shield=true;runner.inv=0;detect();
   if(runner.shield||!h.hit||runner.inv<=0)throw Error('Vehicle missed meeting point');
  }
 }
 play();events=[];
 // The old automatic crossing call happened here, including from the centre.
 runState.D=courseAt(0).city+13;runState.elapsed=runState.time=timeAt(runState.D);runState.speed=speedAt(runState.D);hazards=[];
 for(let lane of lanes){runner.x=lane*LANE;trafficTick()}
 if(events.length)throw Error('Sidewalk shout');
 runState.D=courseAt(0).beach+122;runState.elapsed=runState.time=timeAt(runState.D);runState.speed=speedAt(runState.D);
 const guest={id:8,l:-1,s:runState.D+13,type:0};
 hazards=[guest];runner.x=-LANE;trafficTick();
 guest.s=runState.D+9;runner.x=0;trafficTick();
 runner.x=-LANE/2;trafficTick();
 if(events.length||guest.call!==undefined)throw Error('Shout from outside the lane or range');
 runner.x=-LANE;trafficTick();trafficTick();
 runState.elapsed+=.2;
 if(events.join()!=='shout'||!crowdReaction(guest))throw Error('Missing or repeated call');
 resetTraffic();events=[];
 hazards=[{...guest,s:runState.D-1,call:undefined},{...guest,hit:true,call:undefined},{...guest,type:1,call:undefined}];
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
 play();const cab=hazards.find(h=>h.drive);
 runState.D=cab.s-10;runState.elapsed=runState.time=timeAt(runState.D);runState.speed=speedAt(runState.D);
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
   runState.D=mix(c.edges[slot],c.edges[slot+1],.49);runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);
   runState.through=c.edges[slot];extend();tokens=[];hazards=[];runner.age=1;
   const taps=[];
   audio.fx=(k,n)=>{if(k===(i?'seam':'stride'))taps.push([runState.elapsed,n])};
   if(i){line.charge=boostCost;fireBoost()}
   for(let j=0;j<120;j++){
    const n=Math.ceil(runState.speed/.61/60*(line.surge?1+boostGain:1));
    for(let k=0;k<n;k++)tick(1/60/n)
   }
   if(i){
    if(taps.length<14||taps.length>21||taps.some(([t],k)=>k&&t-taps[k-1][0]<.079))
     throw Error('Unbounded deck accents')
   }else if(abs(taps.length-4*cadence())>1||taps.some(([,leg],k)=>k&&leg===taps[k-1][1]))
    throw Error('Unexpected third footfall')
   if(passDoppler(343,-.99,0,-.7*runState.speed)>=1||passDoppler(343,.99,0,-.7*runState.speed)<=1)
    throw Error('Late race pitch reversed')
  }
 }finally{audio.fx=old;runState.expedition=false;ready()}
}`)
{
 const before=streetSources.length
 run(`{
  play();const train=hazards.find(h=>h.drive);hazards=[train];tokens=[];
  runState.D=train.s-10;runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);
  trafficTick();runState.D+=1.4;runState.time=runState.elapsed=timeAt(runState.D);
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
  runState.D=161;runState.elapsed=runState.time=timeAt(runState.D);runState.speed=speedAt(runState.D);extend();hazards=[];tokens=[];
  const p=runner;
  action(a>0?'right':'left');
  let push=0,catchFoot=0;
  for(let j=0;j<96;j++){
   tick(1/120);const m=rigPose(p,posture(runState.D));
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
  play();runState.D=d;runState.elapsed=runState.time=timeAt(runState.D);runState.speed=speedAt(runState.D);extend();hazards=[];tokens=[];
  const id=section(runState.D).id,r=p.ride;
  action('right');timings.add(p.pace);stepMany(13);
  if(!(p.lineV>10&&r.yaw<-.125&&r.bank>.1&&r.steer>0))throw Error('Unloaded turn '+id);
  const prior=p.x;
  action('left');tick(1/120);
  if(p.x<prior||p.x>prior+.16)throw Error('Lost momentum '+id);
  stepMany(46);
  if(p.shift!==1||p.x!==0)throw Error('Missed lane centre '+id);
  if(id===3||id===8||id===6){
   action('left');stepMany(14);
   const last=tracks.at(-1),rear=id===3?.96:id===8?.658:.671;
   if(last.k!==id||abs(last.x-p.x-rear*sin(r.yaw))>.001||
      abs(runState.D-last.s-rear*cos(r.yaw))>.001)throw Error('Trail outside contact patch '+id);
   if(id===3&&!(r.pitch>0&&particles.some(b=>b.droplet)))throw Error('Dry hull');
   if(id===8&&!r.shock)throw Error('Rigid suspension');
   action('up');stepMany(48);
   if(tracks.at(-1)!==last||r.grip||r.load>.003)throw Error('Airborne contact '+id);
   stepMany(62);
   if(tracks.at(-1)===last||r.impact<.1)throw Error('No landing load '+id)
  }
  for(let i=0;i<36;i++){
   action(i%4<2?'right':'left');stepMany(6);
   if(abs(p.x)>LANE+.00001)throw Error('Escaped lane '+id)
  }
 }
 if(timings.size!==8)throw Error('Shared handling');
 play();
 if(p.ride.yaw||p.ride.bank||p.ride.load||p.ride.impact||tracks.length)throw Error('Stale steering')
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
  play();hazards=[];tokens=[];generate(sec);
  const actors=hazards.slice(),solid=actors.filter(h=>!h.type);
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
   hazards=[h];resetTraffic();events.length=0;
   const close=(gap,x)=>{runState.D=h.s-gap;runState.elapsed=runState.time=timeAt(runState.D);runState.speed=speedAt(runState.D);runner.x=x;trafficTick()};
   close(51,h.l*LANE);
   close(4,(h.l?0:1)*LANE);
   if(events.length)throw Error('Spurious warning '+kind);
   close(4,h.l*LANE);trafficTick();
   if(events.length!==1||events[0]!==kind)throw Error('Warning count '+kind);
   heard.add(kind);audio.update();
   runState.D=h.s+4;audio.update();pause();unpause();
   runState.D=h.s;runner.shield=true;detect();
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
 const start=courseAt(0).cliff;runState.D=start;extend();const f=line.forks.get(start);
 if(!f||f.incident||f.event.length!==3)throw Error('Wingsuit event');
 runState.D=f.event[0].s;runState.speed=speedAt(runState.D);stageTick(section(runState.D),1/120);
 if(!f.started||f.fx)throw Error('Wingsuit gates');ready()
}`)
// Check same-lane separation while the actors are moving. Include the
// start grid and the section just past the player's chase camera.
run(`{
let samples=0;
for(let lap=0;lap<5;lap++){
 const track=courseAt(lap?courses[lap-1].finish:0);
 for(const base of track.edges.slice(0,-1)){
  const sec=section(base);hazards=[];tokens=[];generate(sec);
  for(let s=base-137;s<sec.finish;s+=.059*speedAt(s)){
   const last=[null,null,null];
   runState.D=s;runState.speed=speedAt(runState.D);
   for(const h of hazards){
    const at=obstacleS(h);if(at-s>138||at-s< -10-obstacleDepth(h))continue;
    const i=h.l+1;
    if(last[i]){
     const gap=at-last[i].end;
     if(gap<.2)throw Error([s,sec.id,at,gap,h.l,last[i].s,h.s]);
     samples++
    }
    last[i]={end:at+obstacleDepth(h),s:h.s};
    if(h.race&&!(closingSpeed(h,at)<0&&-closingSpeed(h,at)<runState.speed))throw Error("Wrong pace")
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
  runState.D=circuit;runState.speed=speedAt(runState.D);extend();
  const field=hazards.filter(h=>h.race);
  const position=()=>line.forks.get(circuit);
  if(position().starters!==32||field.length!==31||new Set([27,...field.map(h=>kartField[h.racer].plate)]).size!==32||
     new Set(field.map(h=>h.color)).size!==31)throw Error('Duplicate race entry');
  const gate=s=>{runState.D=s;runState.time=runState.elapsed=timeAt(runState.D);circuitTick(position(),section(runState.D))};
  gate(circuit+.5);if(events.length)throw Error('Jump start');
  gate(circuit+1);gate(circuit+4);
  if(events.length!==1||events[0][0]!=='gridGreen')throw Error('Wrong start');
  hazards=field;tokens=[];
  for(const [i,h] of field.entries()){
   runState.D=h.s;runState.time=runState.elapsed=timeAt(runState.D);
   runner.x=position().rows.find(q=>abs(q.s-h.s)<.13*runState.speed).l*LANE;
   if(i===0&&foul){runner.x=h.l*LANE;runner.shield=true}
   if(i===1)recordFrame(true);
   const before=position().place;
   detect();if(position().place!==before)throw Error('Pass before tail');
   runState.D+=6;detect();detect();
   if(position().place!==before-(i||!foul?1:0))throw Error('Wrong settlement');
   if(i===1){
    restoreFrame(reel.frames.at(-1));
    if(position().place!==before||hazards[i].settled)throw Error('Rewind should reopen pass');
    runState.D+=6;detect()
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

// One missed presentation shouldn't lower detail for an entire row.
// Frequent misses and sustained slowdowns must still step down promptly.
run(`{
 play();
 for(const spike of [50,100,400]){
  for(let i=0;i<90;i++)qualityControl(1000/60);
  qualityControl(spike);
  if(quality!==3||ss!==1536||geomDetail!==1)throw Error('Isolated frame dropped quality')
 }
 for(let i=0;i<60;i++)qualityControl(1000/60);
 for(let i=0;i<18;i++)qualityControl(i%4?1000/60:1000/30)
}`)
expect('quality',2)
run('for(let i=0;i<210;i++)qualityControl(31)')
expect('quality',0)
run('for(let i=0;i<8300;i++)qualityControl(1000/60)')
expect('quality',3)
expect('displayFPS',60)
run(`{
 for(const ms of [20,1000/30]){
  uiState.mode='home';for(let i=0;i<400;i++)qualityControl(ms);
  play();for(let i=0;i<900;i++)qualityControl(ms);
  if(quality!==3)throw Error('Display pace '+ms+' lowered quality');
  uiState.mode='home';for(let i=0;i<60;i++)qualityControl(1000/60);
 }
 if(refreshMs>17)throw Error('Display pace stuck at '+refreshMs);
 play();for(let i=0;i<210;i++)qualityControl(31);
 if(quality>=3)throw Error('Slow GPU kept full quality');
 for(let i=0;i<8300;i++)qualityControl(1000/60)
}`)
expect('quality',3)

// Track both knees in the course frame at 360 samples per stride.
// The bend plane must stay forward even when the pelvis turns.
run(`{
 play();runner.age=1;runState.D=121;runState.elapsed=runState.time=timeAt(runState.D);
 const solve=solveLeg,prior=new Map();
 let lift=0,brace=0;
 solveLeg=(m,o,a,track,p)=>{
  const result=solve(m,o,a,track,p);
  const point=q=>[0,4,8].map(k=>M[k]*q[0]+M[k+1]*q[1]+M[k+2]*q[2]+M[k+3]);
  const knee=point(result.B),foot=point(result.C);
  if(m.slide>.995){
   if(a===p.lead)lift=foot[2];else brace=foot[2]
  }else if(!m.slide){
   if(a*knee[0]<.065||a*knee[0]>.141)throw Error('Knee left the running plane');
   if(prior.has(a)&&Math.abs(prior.get(a)-knee[0])>.003)throw Error('Knee snapped laterally');
   prior.set(a,knee[0])
  }
  return result
 };
 const pose=posture(runState.D);
 for(let v of [18.6,96]){
  runState.speed=v;
  for(let j=0;j<=360;j++){
   runner.stride=j*TAU/360;avatar(runner,pose);
   for(let o of items)o.i=0
  }
 }
 for(let lead of [-1,1]){
  runner.lead=lead;runner.low=1;
  avatar(runner,pose);
  if(lift>-.78||brace<-.57||brace>-.21)throw Error('Slide lost its lead heel');
  for(let o of items)o.i=0
 }
 solveLeg=solve;
}`)
// Check the soft sleeve as well as the elbow as the chest dips over a
// high knee. The last lane out of a train's path uses a narrower swing.
run(`{
 const leg=solveLeg,arm=solveArm,paint=draw,knees={};
 play();runState.D=374;runState.speed=speedAt(runState.D);runState.elapsed=runState.time=timeAt(runState.D);runner.age=1;
 draw=()=>{};
 solveLeg=(m,o,a,t,p)=>{
  const z=leg(m,o,a,t,p);
  knees[a]=pointInFrame(M,z.B);
  return z
 };
 solveArm=(m,o,a,p)=>{
  const z=arm(m,o,a,p),elbow=pointInFrame(M,z.E),glove=pointInFrame(M,z.Q);
  const v=glove.map((x,i)=>x-elbow[i]),u=knees[a].map((x,i)=>x-elbow[i]);
  const t=clamp(dot3(u,v)/dot3(v,v));
  if(Math.hypot(...u.map((x,i)=>x-t*v[i]))<.181-.02*t)throw Error('Sleeve through knee');
  return z
 };
 try{
  const pose=posture(runState.D);
  for(const press of [0,.113,.2])for(const turn of [0,-1,1]){
   runner.roll=turn*.91;runner.bank=turn*.72;runner.cut=.719*turn;
   runner.land=press;runner.ride.pass=turn===1?turn:0;
   line.thrust=1;line.surge=boostSeconds-.183;
   for(let j=0;j<96;j++){runner.stride=j*TAU/96;avatar(runner,pose)}
  }
 }finally{solveLeg=leg;solveArm=arm;draw=paint;ready()}
}`)
for(let [type,jump,low,expected] of [[0,1,0,'fall'],[0,0,1,'fall'],[1,.8,0,'play'],[2,0,.9,'play'],[2,0,0,'fall']]){
 run('play();runState.D=courseAt(0).beach+130;hazards=[{id:8,l:0,s:runState.D,type:'+type+'}];runner.jump='+jump+';runner.low='+low+';detect()')
 expect('uiState.mode',expected)
}
console.log("Knee alignment, both lead heels and beach collisions passed.")

// Check the low edge at both ends of the actual skate. One blade
// supports the rider even during a bank or a full tuck.
run(`{
 const blade=iceBlade,paint=draw;
 let support,high=0;
 try{
  runState.expedition=true;ready(frontierOrder.indexOf(10));play();
  runState.D=courseAt(0).edges[runState.practice.slot]+232;runState.elapsed=runState.time=timeAt(runState.D);runState.speed=speedAt(runState.D);
  extend();hazards=[];tokens=[];draw=()=>{};
  iceBlade=gear=>{
   const up=axisOf(gear.track,1),y=dot3(up,axisOf(gear.track,3));
   let edge=Infinity;
   for(const x of [-.0075,.0075])for(const z of [-.2515,.1575])
    edge=min(edge,dot3(up,pointInFrame(M,[x,-.1195,z]))-y);
   support=min(support,edge);high=max(high,edge)
  };
  for(let i=0;i<204;i++){
   if(i===24||i===123)action(i===24?'right':'left');
   if(i===101)action('down');
   tick(1/120);runState.trackY=height(runState.D);support=Infinity;avatar(runner,posture(runState.D));
   if(!(abs(support)<.001))throw Error('Lost skate edge '+support)
  }
  if(high<.085)throw Error('No heel recovery')
 }finally{iceBlade=blade;draw=paint;runState.expedition=false;ready()}
}`)

// Compare the three yacht prints to the centres of the rendered tires
// in both directions. An airborne wheel must leave no new print.
run(`{
 const wheel=tire,emit=draw;
 let seen=0,windows=0;
 try{
  runState.expedition=true;ready(frontierOrder.indexOf(5));play();
  runState.D=courseAt(0).edges[runState.practice.slot]+427;runState.speed=speedAt(runState.D);runState.elapsed=runState.time=timeAt(runState.D);
  extend();hazards=[];tokens=[];
  draw=(mesh)=>{
   if(mesh===yachtSail[3]){
    if(layer!==2||occlusion<.45||occlusion>.78)throw Error('Sail obscures the next lane');
    windows++
   }
  };
  tire=(x,y,z)=>{
   const t=tracks.at(-1),q=pointInFrame(M,[x,y,z]),a=abs(x)>.2?Math.sign(x):0;
   const dx=a?t.x+a*t.dx:t.bowX,ds=a?t.s+a*t.ds:t.bowS;
   if(!(Math.hypot(dx-q[0],runState.D-ds-q[2])<.006))throw Error('Yacht track missed wheel');
   seen++
  };
  for(let i=0;i<101;i++){
   if(i===28||i===61)action(i===28?'left':'right');
   tick(1/120);runState.trackY=height(runState.D);avatar(runner,posture(runState.D))
  }
  const mark=tracks.at(-1);
  action('up');for(let i=0;i<44;i++)tick(1/120);
  if(mark!==tracks.at(-1)||seen!==303||windows!==101)throw Error('Missing yacht contacts or window')
 }finally{
  tire=wheel;draw=emit;runState.expedition=false;ready()
 }
}`)
console.log('Checked the clear sail panel and all three tire prints through a reversal.')

// Include early cancellations and late half turns on a banked deck.
run(`{
 const leg=solveLeg,paint=draw,quiet=muted;
 let flipping=false,banked=0;
 muted=true;draw=()=>{};
 solveLeg=(m,o,a,t,p)=>{
  const z=leg(m,o,a,t,p),g=m.gear,k=m.air;
  if(dot3(axisOf(z.shoe.cuff,1),axisOf(z.shoe.sole,1))<.26)
   throw Error('Ankle folded through its deck');
  if(k&&g.freeFeet){
   flipping=true;
   if(k.late&&k.u>.83&&!k.back&&abs(m.r.bank)>.14){
    if(dot3(axisOf(g.deck,1),axisOf(z.shoe.sole,1))<.99999)
     throw Error('Banked catch missed the soles');
    banked++
   }
  }
  return z
 };
 for(const wild of [false,true])for(const late of [false,true]){
  runState.expedition=wild;
  const i=runState.expedition?frontierOrder.indexOf(11):order.indexOf(4);
  ready(i);play();
  const s=section(courseAt(0).edges[i]);
  runState.D=s.start+.212*s.len;runState.elapsed=runState.time=timeAt(runState.D);runState.speed=speedAt(runState.D);extend();
  hazards=[];tokens=[];line.forks.get(s.start).kickers=[];
  const moves=late?{10:'up',56:'left',92:'right'}:{9:'down',48:'up',69:'left',101:'down'};
  for(let j=0;j<62;j++)tick(1/120);
  flipping=false;banked=0;
  for(let j=0;j<166;j++){
   if(moves[j])action(moves[j]);
   tick(1/120);runState.trackY=height(runState.D);avatar(runner,posture(runState.D))
  }
  if(!flipping||late&&!banked)throw Error('Skipped active catch '+i)
 }
 solveLeg=leg;draw=paint;muted=quiet;runState.expedition=false;ready()
}`)
console.log("Checked crouch-to-flip, fast landing and banked late catch on both street decks.")

// Check the actual rider assembly after the vehicle's bank, suspension and
// steering have been applied. All positions are in metres.
run(`{
 const leg=solveLeg,arm=solveArm,fin=swimFin,rail=rod;
 let fins=0,contacts=0,hands=0,foot=null,track=null,rails=0;
 const close=(a,b,msg)=>{
  if(!(Math.hypot(...a.map((x,i)=>x-b[i]))<.0005))throw Error(msg+' at '+runState.D)
 };
 solveLeg=(m,o,a,path,p)=>{
  const result=leg(m,o,a,path,p),g=m.gear,{sole,cuff}=result.shoe;
  const knee=pointInFrame(M,result.B),ankle=pointInFrame(M,result.C);
  close(axisOf(cuff,3),ankle,'Detached high-top');
  close(axisOf(sole,3),ankle,'Detached sole');
  close(axisOf(cuff,1),unit3(knee.map((v,i)=>v-ankle[i])),'Collar missed shin');
  for(const frame of [sole,cuff]){
   close(cross3(axisOf(frame,0),axisOf(frame,1)),axisOf(frame,2),'Shoe skew');
  }
  let mountFrame=null;
  if(result.binding===1)mountFrame=g.freeFeet?g.freeFeet[a>0?1:0]:g.surfboard?jointFrame(g.deck,...surfFoot(a),0,surfFootYaw(a)):jointFrame(g.deck,0,o.snow?.174:.163,-a*.295,0,bindingYaw(a,o.snow));
  if(o.jet===1)mountFrame=jointFrame(g.jet,a*.399,.509,.058);
  if(o.kart===1)mountFrame=jointFrame(g.kart,a*.335,.448,-.728,pedalPitch);
  if(o.atv===1)mountFrame=jointFrame(g.quad,a*.434,.401,-.013);
  if(mountFrame){
   contacts++;
   for(let j=0;j<4;j++)close(axisOf(sole,j),axisOf(mountFrame,j),'Missed foot mount');
  }
  foot=ankle;track=path;
  return result
 };
 swimFin=(a,t)=>{
  let last=[null,null],count=0;
  rod=(u,v,w,...rest)=>{
   if(w===.022){
    const side=count%2,b=pointInFrame(M,v);
    if(last[side])close(pointInFrame(M,u),last[side],'Gap in fin rail');
    last[side]=b;count++;rails++;
    if(count>=9&&!(dot3(axisOf(track,2),b.map((x,i)=>x-foot[i]))>.49))throw Error('Blade no longer trails the foot')
   }
   return rail(u,v,w,...rest)
  };
  fin(a,t);rod=rail;
  if(count!==10)throw Error('Missing fin segment');
  fins++
 };
 solveArm=(m,o,a,p)=>{
  const result=arm(m,o,a,p),c=m.gear.control;
  if(o.kart===1||o.swim===1||o.atv===1||o.jet===1){
   if(c?.t!==1)throw Error('Lost grip');
   const f=c.frame;
   const pos=o.kart?mount(f,.247*a,0,0):o.jet?mount(f,.389*a,0,0):o.atv?
    mount(f,.394*a,1.156,-.479+a*m.r.steer*.079):mount(f,.419*a,0,0);
   close(result.Q,pos,'Hand missed control');
   if((o.jet===1||o.atv===1)&&Math.hypot(...result.P.map((v,i)=>v-pos[i]))<.172)
    throw Error('Shoulder folded into the bars');
   hands++
  }
  return result
 };
 for(const s of courseAt(0).edges.slice(0,-1).map(s=>s+145)){
  for(const move of ['turn','down','up']){
   play();runState.D=s;runState.elapsed=runState.time=timeAt(runState.D);runState.speed=speedAt(runState.D);extend();hazards=[];tokens=[];
   for(let j=0;j<145;j++){
    if(j===8&&move!=='turn')action(move);
    if(j===15||j===65)action(j===15?'right':'left');
    tick(1/120);
    if(j%3===0){
     avatar(runner,posture(runState.D));
     for(const shape of items)shape.i=0
    }
   }
  }
 }
 if(contacts!==1764||hands!==1176||fins!==294||rails!==2940)throw Error('Incomplete rider sampling');
 solveLeg=leg;solveArm=arm;swimFin=fin;rod=rail
}`)
console.log('Checked 1,764 foot contacts, 1,176 grips and 294 articulated fin poses across turns, jumps and tucks.')

// At cruise the board rides the continuous face. A 60 Hz camera and
// a seated surfer must not inherit the high-frequency capillary waves.
run(`{
 let shells=0,samples=0,next=0;
 ready(5);play();
 for(let lap=0;lap<3;lap++){
  const {bore,beach,finish}=courseAt(next),from=timeAt(bore),span=timeAt(beach)-from;
  next=finish;
  for(const l of lanes){
   const x=l*LANE;
   let prior,old;
   for(let j=0;j<60*(span-4);j++){
    runState.time=runState.elapsed=from+2+j/60;runState.D=positionAt(runState.time);runState.speed=speedAt(runState.D);
    const now=surfAttitude(x,0,0,0),ahead=boreLevel(x,-16);
    if(!(abs(now.y-boreLevel(x,0))<.04&&abs(now.pitch)<.132&&abs(now.bank)<.076))
     throw Error('Bad contact or running trim on the bore');
    if(prior&&max(abs(now.y-prior.y),abs(now.pitch-prior.pitch),abs(now.bank-prior.bank),abs(ahead-old))>.004)
     throw Error('Chop moved the board between frames');
    const side=boreShape()[0];
    if(min(boreWall(6.7,side),boreWall(-6.7,side))>.065)throw Error('Simultaneous breakers');
    const surge=max(boreWall(6.7,side),boreWall(-6.7,side));
    if(surge>.97)shells++;
    prior=now;old=ahead;samples++
   }
  }
 }
 if(shells<samples*.37)throw Error('Missing the main breaker');
 console.log('Checked',samples,'surf contacts, rolling trim and the peeling wave on three laps.');
 ready()
}`)

// The wave under the surfboard must never tip or move the waiting ATV.
run(`{
 play();runner.age=1;
 const vehicle=fourWheeler,{beach,pier}=courseAt(0);
 let seen=0;
 fourWheeler=(...args)=>{
  let floorY=M[7]+height(runState.D),axle=Math.hypot(M[0],M[4],M[8]);
  if(Math.abs(floorY-height(beach))>.001||Math.abs(axle-1)>.001)throw Error("Quad left its ground plane");
  vehicle(...args);seen++
 };
 for(let s of [beach-36,beach-12,beach+1,beach+16,pier-1]){
  runState.D=s;runState.speed=speedAt(runState.D);avatar(runner,posture(runState.D));
  for(let o of items)o.i=0
 }
 if(seen!==5)throw Error("Missing shore transfer");
 fourWheeler=vehicle
}`)

// Every occupied cockpit keeps both hands and feet on the controls.
// Check the release separately, with bent knees passing under the wrists.
run(`{
 const arm=solveArm,leg=solveLeg,face=head,paint=draw,quiet=muted;
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
 const knees=[],hands=[];
 let fixed,catching=0,samples=0;
 runState.expedition=true;muted=true;draw=()=>{};
 const check=(g,a,p,part)=>{
  if(g&&fixed&&distance(p,pointInFrame(g.frame,g.points[a>0?1:0]))>.001)
   throw Error('Lost '+part+' on '+section(runState.D).wild.ride)
 };
 solveLeg=(m,o,a,t,p)=>{
  const z=leg(m,o,a,t,p);
  fixed=m.gear.lock===1;
  knees[a]=pointInFrame(M,z.B);
  check(m.gear.pegs,a,pointInFrame(M,z.C),'foothold');
  return z
 };
 solveArm=(m,o,a,p)=>{
  const z=arm(m,o,a,p);
  hands[a]=pointInFrame(M,z.Q);
  check(m.gear.bars,a,hands[a],'grip');
  if(!fixed&&o.dt<0&&o.cross>.08&&o.cross<.3){
   catching++;
   if(distance(hands[a],knees[a])<.146)throw Error('Wrist through knee on release')
  }
  return z
 };
 head=()=>{
  if(!fixed)return;
  const h=pointInFrame(M,[0,.078,-.039]);
  for(const a of signs)if(distance(h,hands[a])<.246)throw Error('Hand through visor on '+section(runState.D).wild.ride);
  samples++
 };
 for(const i of [2,3,4,5,7,8])for(const transfer of [false,true]){
  ready(i);play();
  const s=section(courseAt(0).edges[i]);
  runState.D=transfer?positionAt(timeAt(s.finish)-1.13):s.start+.587*s.len;
  runState.elapsed=runState.time=timeAt(runState.D);runState.speed=speedAt(runState.D);extend();
  hazards=[];tokens=[];runner.age=1;
  for(const f of line.forks.values())f.kickers=[];
  if(i!==7){line.charge=boostCost;action('boost')}
  if(!transfer)for(let n=0;n<62;n++)tick(1/120);
  const moves=transfer?{20:'right',41:'left',61:'left'}:{9:'down',40:'right',55:'trick',82:'left',142:'down'};
  for(let n=0;n<169;n++){
   if(moves[n])action(moves[n]);
   tick(1/120);runState.trackY=height(runState.D);avatar(runner,posture(runState.D))
  }
 }
 if(!catching||samples<800)throw Error('Missing active cockpit or release');
 solveArm=arm;solveLeg=leg;head=face;draw=paint;muted=quiet;runState.expedition=false;ready()
}`)
console.log("Checked cockpit clearance, controls and boot contact through six Frontier rides and transfers.")

// The character and gear are evaluated in every handoff, including while
// the rider changes lanes, lands, crouches or jumps across the boundary.
run(`{
 play();
 runner.age=1; runState.speed=30;
 const checkArm=solveArm,gearFrames=new Set();
 solveArm=(m,o,a,p)=>{
  const arm=checkArm(m,o,a,p);
  for(const key of ['deck','jet','kart','quad','scooter']){
   const frame=m.gear[key];
   if(!frame)continue;
   gearFrames.add(key);
   for(let i=0;i<3;i++)if(abs(Math.hypot(...axisOf(frame,i))-1)>.0005)
    throw Error('Resized equipment during handoff '+key+' at '+runState.D)
  }
  return arm
 };
 for(let edge of courseAt(0).edges.slice(1)){
  for(let offset=-45;offset<=45;offset+=.75){
   runState.D=edge+offset;
   runner.roll=sin(offset*.24);
   runner.stride=mod(runState.D*.57,TAU);
   runner.low=step(.32,.95,sin(offset*.22));
   runner.airTime=mod(offset*.02,.865);
   let t=runner.airTime/.865;runner.jump=4*t*(1-t);
   let pose=posture(runState.D);
   weather(runState.D);clothStep(runner,pose,1/120);
   avatar(runner,pose);
   for(let o of items){
    for(let k=0;k<o.i;k++)if(!Number.isFinite(o.u[k]))throw Error('Invalid instance at '+runState.D);
    o.i=0
   }
   if(M!==identity)throw Error('Unbalanced transform stack at '+runState.D)
  }
 }
 solveArm=checkArm;
 if(gearFrames.size!==5)throw Error('Missing equipment '+[...gearFrames]);
}`)

// Project all four wheels back onto the road, including the outside edge
// as the axle banks. One loaded skate should support the entire stroke.
run(`{
 play();runState.D=courseAt(0).city+173;runState.elapsed=runState.time=timeAt(runState.D);runner.age=1;
 const pose=posture(runState.D),solve=solveLeg;
 let contact,shared=0,spread=0,heel=0;
 solveLeg=(m,o,a,track,p)=>{
  const result=solve(m,o,a,track,p),shoe=result.shoe.sole;
  const n=axisOf(track,1),normal=i=>dot3(n,axisOf(shoe,i));
  const height=normal(3)-dot3(n,axisOf(track,3));
  const side=normal(0),up=normal(1),along=normal(2);
  const tire=height-.173*up-.047*Math.hypot(up,along)-.028*abs(side);
  const back=tire+.108*along,front=tire-.183*along,gap=min(back,front);
  if(!(gap>=-.0001))throw Error('Inline edge below road');
  if(gap<.019)contact++;
  heel=max(heel,back);spread=max(spread,abs(m.pelvis));
  return result
 };
 for(let j=0;j<240;j++){
  runner.ride.stroke=j*TAU/240;contact=0;
  avatar(runner,pose);
  if(!contact)throw Error('Inline lost support');
  if(contact===2)shared++;
  for(let o of items)o.i=0
 }
 if(shared>60||shared<8||spread<.14||heel<.22)throw Error('Inline push lost recovery');
 solveLeg=solve
}`)
console.log('Verified rolling support, weight transfer and heel recovery across 240 inline poses.')

// The same water mesh must cast and receive its wave shadow. Leaving the
// first pass at the default waterline casts a box over the entire trough.
run(`{
 ready();play();quality=3;geomDetail=detail=1;
 const set=uniform;
 for(const edge of [courseAt(0).bore+54,courseAt(0).beach-43]){
  runState.D=edge;runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);extend();
  const seen=new Map();
  uniform=(key,v)=>{
   if(key==='boreBounds')seen.set(used,v);
   set(key,v)
  };
  frame(1/60);
  const a=seen.get(depthShader),b=seen.get(mainShader);
  if(!a||!b||a.some((x,i)=>x!==b[i])||a[0]!==runState.D-courseAt(runState.D).bore||a[1]!==courseAt(runState.D).beach-runState.D)
   throw Error('Wave and shadow disagree at '+runState.D)
 }
 uniform=set;ready()
}`)
console.log('Checked that the bore and its shadow share a waterline at the reef and the beach.')

// Measure the actual crossing consist against the 7.827 m rail head.
// Covered cars enter at a fixed separation and stay above the girders.
run(`(buffers=>{
 let cars=0,prior,lowest=Infinity,head=0,tail=0;
 const coach=expressCar,emit=draw;
 expressCar=(x,first,last,near)=>{
  if(!Number.isFinite(x)||abs(x)>=29||prior!==undefined&&abs(prior-x-9.129)>1e-6)
   throw Error('Express spacing at '+runState.D);
  prior=x;head+=+first;tail+=+last;
  draw=(o,x,y,z,w,h,d,...args)=>{
   const vertices=buffers.get(o.vertices),v=pointInFrame(M,[x,y,z])[1];
   if(max(abs(w),abs(h),abs(d))>11)throw Error('Oversized express part at '+runState.D);
   for(let i=0;i<vertices.length;i+=6){
    const yWorld=v+M[4]*w*vertices[i]+M[5]*h*vertices[i+1]+M[6]*d*vertices[i+2];
    if(!(yWorld>=7.826))throw Error('Train cuts into bridge at '+runState.D);
    lowest=min(lowest,yWorld)
   }
   return emit(o,x,y,z,w,h,d,...args)
  };
  coach(x,first,last,near);cars++;draw=emit
 };
 for(let delta of [-85,-57,-22,-8,0,14,36]){
  prior=undefined;runState.D=courseAt(0).finish+delta;runState.speed=speedAt(runState.D);runState.trackY=height(runState.D);
  crossings();
  for(const shape of items)shape.i=0
 }
 if(cars<16||!head||!tail||lowest>7.846)throw Error('Missing or floating elevated train '+cars+' '+lowest);
 expressCar=coach
})`)(meshBuffers)
console.log('Verified elevated train clearance across the return to the tracks.')

// A low tip used to reach the snowboarder's outer lane in Cedar Bowl.
// Inspect the rotated branches above the actual grade, including snow.
run(`(buffers=>{
 const emit=draw,trees=new Set(trailFirs.flatMap(t=>[...t.green,...t.white]));
 runState.expedition=false;ready();play();
 const first=courseAt(0).summit;
 runState.D=first;extend();
 const f=line.forks.get(first);f.choice=1;
 let count=0;
 try{
  draw=(o,x,y,z,w,h,d)=>{
   if(!trees.has(o))return;
   if(abs(M[5]-1)>1e-6)throw Error('Fir leaning with the piste');
   const v=buffers.get(o.vertices);
   for(let i=0;i<v.length;i+=6){
    const X=M[3]+M[0]*(x+w*v[i])+M[2]*(z+d*v[i+2]);
    if(!(abs(X)>5.7))throw Error('Bough inside the Cedar Bowl markers at '+runState.D)
   }
   count++
  };
  for(let s=first+5;s<f.to;s+=10)if(stageAt(s)){
   runState.D=s;runState.trackY=height(s);seed=(s+202)*45871;
   here(s,()=>sideRoute(s,section(s)))
  }
  if(count<100)throw Error('Missing Cedar Bowl forest')
 }finally{draw=emit;ready()}
})`)(meshBuffers)
console.log('Checked the snow-laden boughs over both edges of Cedar Bowl.')

// Long, irregular spurs need actual vertex clearance at the reservoir.
// A bounds check on the instance origins misses their tallest points.
run(`(buffers=>{
 const emit=draw;
 runState.expedition=false;ready();play();
 runState.D=courseAt(0).cliff;runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);runState.trackY=height(runState.D);
 let tested=0;
 draw=(shape,x,y,z,w,h,d,c,g)=>{
  if(g>=8||g===1.805)return;
  const vertices=buffers.get(shape.vertices);
  for(let i=0;i<vertices.length;i+=6){
   const [u,t,b]=pointInFrame(M,[x+w*vertices[i],y+h*vertices[i+1],z+d*vertices[i+2]]);
   if(!Number.isFinite(t+u+b))throw Error('Non-finite cliff');
   if(abs(u)<5.2&&b>=-.1&&b<20&&t>-.08)throw Error('Rock through the terminal walk');
   if(abs(u)<4.59&&b<0&&b>-105&&t>height(runState.D-b)-runState.trackY-.39)throw Error('Cliff in the flight lane');
   tested++
  }
 };
 reservoirEdge();
 draw=emit;
 if(tested===0||M!==identity)throw Error('Missing reservoir');
 for(const rim of rimBanks){
  const points=buffers.get(rim.apron.vertices);
  for(let i=4;i<points.length;i+=6)if(points[i]<-.000001)throw Error('Folded water surface')
 }
})`)(meshBuffers)
console.log('Checked the reservoir walk, open flight corridor and water winding.')

// Run the full scene around each boundary on both tiers.
run(`{
 for(const tier of [0,3]){
  play();quality=tier;geomDetail=detail=tier?1:.12;runner.age=1;
  for(const s of courseAt(0).edges.slice(1))for(const offset of [-53,-6,0,13,45]){
   runState.D=s+offset;runState.elapsed=runState.time=timeAt(runState.D);runState.speed=speedAt(runState.D);extend();
   notifyGame(routes[section(runState.D).id].name);
   frame(1/60);
   if(M!==identity||items.some(o=>o.i))throw Error("Unflushed scene at "+runState.D)
  }
 }
 for(let i=0;i<5;i++){
  if(!courses[i])makeCourse();
  const route=section(courses[i].city);
  hazards=[];tokens=[];generate(route);
  for(let h of hazards){
   let u=mod(h.s-route.start-25,60);
   if(u<5.49||u+obstacleDepth(h)>55)throw Error("Obstructed intersection at "+h.s)
  }
 }
}`)
console.log("Checked the complete handoff scenes at both detail extremes and five laps of street clearance.")

// Follow an available lane at each obstacle row with the shield disabled.
const stats=run(`(()=>{
 play();muted=true;
 let peak=0,split=0,first20=null,splits=[];
 for(let j=0;j<120*1700&&section(runState.D).round<5;j++){
  let h=hazards.find(o=>o.s>60&&o.s>=runState.D+1.35);
  if(h&&h.s-runState.D<runState.speed*.66&&runner.shift===1){
   // Read the coin line across both bumpers of a staggered kart pair.
   const tolerance=h.race?.14*runState.speed:.075;
   let open=lanes.filter(l=>!hazards.some(a=>abs(a.s-h.s)<tolerance&&a.l===l));
   let line=tokens.find(o=>abs(o.s-h.s)<tolerance&&open.includes(o.l));
   let target=line?.l??open[0];
   if(target!==runner.target)action(target<runner.target?'left':'right')
  }
  let before=section(runState.D);
  runner.shield=false;
  tick(1/120);
  if(uiState.mode!=='play')throw Error('Lost the clear path at '+runState.D);
  if(runState.speed>=20&&first20===null)first20=runState.elapsed;
  if((j+1)%36000===0){
   const minutes=(j+1)/7200;
   if(abs(runState.speed-(18.6+minutes*19.2))>1e-6||abs(runState.D-positionAt(60*minutes))>1e-4)
    throw Error('Five-minute pace or distance drift at '+minutes);
  }
  if(section(runState.D).id!==before.id){splits.push(runState.elapsed-split);split=runState.elapsed}
  if(runState.speed<=peak||abs(runState.speed-(startSpeed+runState.elapsed*acceleration))>.000001)throw Error('Speed discontinuity');
  peak=max(peak,runState.speed);
  if(j%2===0)weather(runState.D);
  if(j%6===0)for(let {web} of runner.cloth.sides){
   for(let k=1;k<web.length;k++){
    let u=web[k-1],v=web[k];
    if(!(Math.hypot(v.x-u.x,v.y-u.y,v.z-u.z)<.057))throw Error('Unstable cloth at '+runState.D)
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
 const levels=[],saved=[runState.D,geomDetail,skyState.rain,mirror.complete]
 function probe(id,detail,rain=0,offset=56){
  runState.D=courseAt(0).edges[order.indexOf(id)]+offset
  geomDetail=detail;weather(runState.D);skyState.rain=rain
  levels.push(reflectScene(viewBounds()))
 }
 for(const id of [0,3,4,8])probe(id,1)
 probe(3,.12);probe(3,.38);probe(3,.71);probe(3,1,0,0)
 for(const id of [1,2,5,6,7])probe(id,1)
 probe(7,1,1);probe(6,1,1)
 mirror.complete=false;probe(3,1)
 ;[runState.D,geomDetail,skyState.rain,mirror.complete]=saved
 return levels
})()`)
assert.deepEqual(reflections,[1,1,1,1,0,0,1,0,0,0,0,0,0,1,1,0])
assert.equal(densityUploads,1)
console.log('Verified the single 3D density upload, reflection tiers, rain, crossings and framebuffer fallback.')

// Reconstruct absolute cloud centres, sizes and density seeds from
// submissions shared by two cameras on the same descent.
const banks=run(`(()=>{
 const original=draw,saved=[runState.D,runState.trackY,runState.time,geomDetail,seed,layer,occlusion];
 const {cliff,summit}=courseAt(0);
 function clouds(start,advance,tier){
  runState.D=start+advance;runState.time=timeAt(runState.D);runState.trackY=height(runState.D);geomDetail=tier;weather(runState.D);
  const cells=[];
  draw=(o,x,y,z,w,h,d,key,g)=>{
   if(o!==cloudCell)return;
   if(g!==1.33)throw Error("Camera-relative bank in flight at "+runState.D);
   const [u,v,t]=pointInFrame(M,[x,y,z]),station=runState.D-t;
   if(station>=start&&station<=start+135)
    cells.push([u,v+runState.trackY,station,w,h,d,key].map(value=>Math.round(value*1e5)))
  };
  distanceScenery();
  return cells
 }
 try{
  return [cliff+101,cliff+320,summit-212,summit-49].map(start=>
   [clouds(start,0,1),clouds(start,40,.12)])
 }finally{
  draw=original;
  [runState.D,runState.trackY,runState.time,geomDetail,seed,layer,occlusion]=saved;weather(runState.D)
 }
})()`)
for(const [i,[a,b]] of banks.entries()){
 assert.deepEqual(a,b,'Clouds drift or change shape during descent')
 if(i<3)assert(a.length>=3,'Cloud banks missing')
}
console.log('Verified fixed cloud positions, dimensions and seeds across flight, turns and approach on both tiers.')

// Recover the physical camera anchor for both tours. Boosting changes
// when we arrive at a bend, never its location or its tangent.
run(`{
 const old=[runState.D,runState.speed,runState.time,runState.elapsed,runState.trackY,runState.expedition,quality,draw,layer,occlusion,seed,uniform],camera={...cam};
 try{
  runState.time=runState.elapsed=119;quality=3;
  const u={};uniform=(n,v)=>{u[n]=v};
  for(const tour of [false,true]){
   runState.expedition=tour;
   const edges=courseAt(0).edges;
   for(let j=0;j<edges.length-1;j++)for(let k=0;k<9;k++){
    runState.D=mix(edges[j],edges[j+1],(k+.37)/9);
    runState.speed=speedAt(runState.D)*1.3;runState.trackY=height(runState.D);weather(runState.D);
    Object.assign(cam,{x:sin(k)*2.8,z:5+cos(k)});
    const r=roadFrame(runState.D),dx=(roadFrame(runState.D+.001).x-roadFrame(runState.D-.001).x)/.002;
    const basis=viewBounds().basis;
    bindProjection(basis);bindAtmosphere(basis);
    const [x,c,s]=u.heading,[ox,oz]=u.airOrigin;
    const error=Math.max(abs(c*c+s*s-1),abs(dx+s/c),abs(x-r.x),
     abs(ox-x-c*cam.x-s*cam.z),abs(oz+runState.D-c*cam.z+s*cam.x));
    if(!(error<1e-7))throw Error('Camera or sky left the course tangent at '+runState.D)
   }
  }
  runState.expedition=false;
  function shell(s,x,y,z){
   runState.D=s;runState.speed=speedAt(runState.D);runState.trackY=height(runState.D);Object.assign(cam,{x,y,z});weather(runState.D);
   const cells=[];
   draw=(o,x,y,z,w,h,d,key,g)=>{
    if(g< -1.38||g===1.37)cells.push([...pointInFrame(M,[x,y,z]),w,h,d,key,g])
   };
   distanceScenery();return cells
  }
  // Stay in the same rain band. Crossing the storm edge legitimately
  // changes the moon and star colours even with time held still.
  const {lake,dive}=courseAt(0);
  const a=shell(mix(lake,dive,.418),-2.4,5.1,4.2),b=shell(mix(lake,dive,.508),2.4,2.9,7.1);
  if(!a.some(p=>p.at(-1)===1.37)||!a.some(p=>p.at(-1)===-1.45)||
     JSON.stringify(a)!==JSON.stringify(b))throw Error('Horizon moved with camera')
  // Cross the North Pass snow line at about two metres per frame.
  // Check both the submitted curtain and the strength used on the ice.
  runState.expedition=true;
  const north=courseAt(0).summit;
  let arc=0;
  draw=o=>{if(o===polarLights)arc=u.aurora};
  for(let d=north-320;d<=north;d+=2){
   const prev=arc;
   arc=0;runState.D=d;runState.speed=speedAt(d);runState.trackY=height(d);weather(d);
   bindAtmosphere(viewBounds().basis);heavens();
   if(!(abs(arc-prev)<.04))throw Error('Aurora popped on the North Pass approach at '+d)
  }
  if(!(arc>.5))throw Error('Aurora missing over North Pass')

 }finally{
  [runState.D,runState.speed,runState.time,runState.elapsed,runState.trackY,runState.expedition,quality,draw,layer,occlusion,seed,uniform]=old;
  Object.assign(cam,camera);weather(runState.D)
 }
}`)
console.log('Checked the sky, light rays and camera tangent through 22 rides and a frozen moonlit turn.')


// Compare the centreline, its tangent and the steering cue on both tours.
// A boost changes arrival time. Its speed cannot change a turn itself.
run(`{
 const state=[runState.expedition,runState.D,runState.speed];
 try{
  for(runState.expedition of [false,true]){
   let base=0;
   for(let lap=0;lap<4;lap++){
    const c=courseAt(base);
    base=c.finish;
    for(let i=0;i<c.edges.length-1;i++)for(let j=0;j<19;j++){
     runState.D=mix(c.edges[i],c.edges[i+1],(j+.188)/19);
     runState.speed=speedAt(runState.D);
     const u=roadFrame(runState.D),bend=roadBend(runState.D);
     const dx=(roadFrame(runState.D+.01).x-roadFrame(runState.D-.01).x)/.02;
     const dd=(roadFrame(runState.D+.1).x+roadFrame(runState.D-.1).x-2*u.x)*100;
     const next=roadFrame(runState.D+runState.speed*(1+boostGain)/60);
     const change=abs(atan2(u.s,u.c)-atan2(next.s,next.c));
     runState.speed*=.79;
     if(!(abs(dx+u.s/u.c)<1e-6&&abs(dd-bend)<.000002&&bend===roadBend(runState.D)&&change<.017))
      throw Error('Unstable turn at '+runState.D)
    }
   }
  }
 }finally{[runState.expedition,runState.D,runState.speed]=state}
}`)
console.log('Matched road position, steering and camera turns through four laps of each tour.')

// At speed the far side of a raised road can hide both occupied lanes.
// Trace the camera's line of sight to bumper height on the actual rows.
run(`{
 for(const far of [false,true]){
  runState.expedition=far;ready();play();
  for(let lap=0,c=courseAt(0);lap<3;lap++,c=courseAt(c.finish+1)){
   const sec=section(c.edges.at(-2));
   hazards=[];tokens=[];generate(sec);
   const f=line.forks.get(sec.start);f.choice=1;
   line.surge=line.thrust=1;
   for(const h of hazards){
    if(h.s<f.from||h.s>f.to+speedAt(f.to))continue;
    runState.elapsed=runState.time=timeAt(h.s)-.65*(1+boostGain);
    runState.D=positionAt(runState.time);runState.speed=speedAt(runState.D);weather(runState.D);camera(posture(runState.D));
    const nose=obstacleS(h),at=runState.D-cam.z,eye=height(runState.D)+cam.y;
    const slope=(height(nose)+.35-eye)/(nose-at);
    for(let s=runState.D+2.5;s<nose;s+=2.5)
     if(!(eye+(s-at)*slope>height(s)+.03))throw Error('Blind crest in '+f.title+' at '+h.s)
   }
  }
 }
 runState.expedition=false;ready()
}`)
console.log('Checked boosted sightlines on Sky Walk and Upper Deck through three laps.')

// At the apex of a gate jump, trace the next lane's warning lights
// over the skater's hair using the actual head transform.
run(`{
 const original=head,state=[runState.expedition,W,H];
 try{
  W=1600;H=900;
  for(runState.expedition of [false,true]){
   ready();play();line.thrust=1;
   const c=courseAt(courseAt(0).finish),i=runState.expedition?frontierOrder.indexOf(10):order.indexOf(7);
   runState.D=mix(c.edges[i],c.edges[i+1],.55);runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);
   runner.age=runner.jump=1;runner.airTime=.34;
   const pose=posture(runState.D);runState.trackY=height(runState.D);weather(runState.D);camera(pose);
   let clear;
   head=()=>{
    const span=cam.z+.65*runState.speed*(1+boostGain);
    clear=cam.y-(cam.y-.35)*(cam.z-M[11])/span>M[7]+.22
   };
   avatar(runner,pose);
   if(!clear)throw Error('Skater hides the next lane at '+runState.D)
  }
 }finally{head=original;[runState.expedition,W,H]=state;ready()}
}`)
console.log('Checked the view over both skaters at the apex of a late boosted jump.')

// New mechanics use the same input queue, collision system and clock as
// the main game. Keep these after the original five-lap regression run.
run(`{
 const advance=n=>{for(let j=0;j<n;j++)tick(1/120)};
 const must=(ok,s)=>{if(!ok)throw Error(s+' at '+runState.D)};
 play();muted=true;hazards=[];tokens=[];
 for(let j=0;j<3;j++){
  action('up');advance(18);action('up');advance(57);
  must(line.roll&&!line.roll.land,'No aerial trick');
  action('down');advance(38);
  must(line.perfect===j+1,'Landing failed');
 }
 must(line.flow&&line.peak===3,'Chain did not start Flow');
 const before=runState.score;
 money(runState.D,0);detect();detect();must(runState.score===before+2,'Pickup multiplier');
 put(runState.D,0,0,0,0);runner.shield=true;detect();
 must(uiState.mode==='play'&&!line.flow&&!line.chain,'Shield retained chain');
 play();hazards=[];tokens=[];
 action('trick');advance(31);
 const angle=trickPhase(line.roll);
 action('down');advance(1);
 must(Math.abs(trickPhase(line.roll)-angle)<.08,'Cancel snapped the rider around');
 advance(60);
 must(!line.chain&&!line.roll,'Interrupted trick rewarded');
 // Two distinct taps, one for the landing and one for the next gate.
 // Reversing a queued direction must still produce exactly one move.
 for(const cmd of ['up','down'])for(const boosted of [false,true]){
  play();hazards=[];tokens=[];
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
 play();hazards=[];tokens=[];
 put(runState.D+1,1,0,0,0);const h=hazards[0];
 runner.x=1.21;runState.D=h.s;detect();
 must(!runState.score&&h.pass,'Close pass paid at the nose');
 runState.D=h.s+obstacleDepth(h)+.15;detect();detect();
 must(line.chain===1&&runState.score===4,'Close pass not paid exactly once');
 play();hazards=[];tokens=[];
 const boundary=courseAt(0).cliff;
 runState.D=boundary-7;runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);extend();
 hazards=[];tokens=[];action('up');advance(42);
 must(line.perfect===1&&line.chain===1,'Missed transfer bonus');
 ready();choose('log');choose('frontier');choose('close');
 must(runState.expedition&&uiState.mode==='home'&&posture(runState.D).index===0,'Tour selection');
 play();advance(13);pause();const t=runState.elapsed;advance(75);
 must(runState.elapsed===t,'Clock ran on pause');unpause();
 for(const boosted of [false,true])for(const alt of [true,false]){
  runState.expedition=alt;ready();play();let uses=0;
  const keys=new Set(),end=courseAt(0).finish;
  let last=null,elapsedFrames=0;
  while(runState.D<end){
   const sec=section(runState.D),f=line.forks.get(sec.start);
   if(boosted&&!line.surge&&line.charge===boostCost){action('boost');uses++}
   must(f&&f.event.length===3&&f.mid.s>f.from&&f.mid.s<f.to,'Missing or unreachable gates');
   if(sec.start!==last){keys.add(f.item);last=sec.start}
   const next=f.rows.find(a=>a.s>runState.D+1.35);
   if(next&&next.s-runState.D<runState.speed*.66&&runner.shift===1&&next.l!==runner.target)
    action(next.l<runner.target?'left':'right');
   for(const q of [f.gate,f.mid]){
    const t=(q.s-runState.D)/runState.speed;
    if(t>.4&&t<.413&&!runner.airTime)action('up')
   }
   if(f.trial===1&&line.trialScore<f.goal){
    must(f.gap>=4.59,'Kite fell behind before the target on '+f.title);
    must(f.goal>=4&&Number.isInteger(f.goal),'Invalid Kite target')
   }
   if(runState.D>f.mid.s+3)must(f.stamp,'Missed compass '+f.title);
   if(runState.D>=f.event[0].s&&runState.D<f.event.at(-1).s){
    if(!alt&&(sec.id===8||sec.id===1))must(!f.incident&&f.fx===0,'Unexpected event on '+f.title);
    else must(f.incident&&f.fx>0,'Missing event on '+f.title);
   }
   if(runState.D>f.event.at(-1).s+3)must(f.won===3,'Unreachable event '+f.incident);
   runner.shield=false;
   tick(1/120);
   must(uiState.mode==='play','No open path on '+f.title);
   if(elapsedFrames++%31===0)weather(runState.D);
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
   runState.D=v;runState.elapsed=runState.time=timeAt(v);runState.speed=speedAt(runState.D);extend();
   const o=posture(runState.D);
   frame(1/60);
   must(M===identity&&!items.some(o=>o.i),'Unbalanced Frontier transforms');
   must(Number.isFinite(height(runState.D)+o.cross+o.hop),'Invalid grade')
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
  runState.D=mix(tr.edges[slot],tr.edges[slot+1],.126);
  runState.elapsed=runState.time=timeAt(runState.D);runState.speed=speedAt(runState.D);extend();
  hazards=[];tokens=[];heard.length=0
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
   const sec=section(runState.D);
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
 run('runState.expedition=false;ready();muted=false;play();audio.volume();hazards=[];tokens=[];audio.update()')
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
  run("audio.fx('horn',{id:0,s:runState.D+3,l:0,type:0});audio.update()")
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
    play();runState.D=first;extend();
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
   const blocks=hazards.filter(h=>h.id===2&&!h.type);
   for(const h of blocks)hazard(h);
   if(!blocks.length||count!==blocks.length)throw Error('Missing snowmen');
   const f=line.forks.get(first);
   runState.D=f.yeti.s;
   for(const choice of [-1,1])for(const a of lanes){
    f.choice=choice;runner.x=a*LANE;detect();
    if(uiState.mode!=='play'||!yetiClearing(section(runState.D),runState.D,f.yeti.side))throw Error('Blocked by yeti')
   }
   runState.D=blocks[0].s;runner.x=blocks[0].l*LANE;runner.shield=false;
   runner.jump=1;detect();
   if(uiState.mode!=='fall')throw Error('Snowman should require a lane change')
  }finally{Math.random=random;pine=oldPine;snowman=oldSnowman;ready()}
 }`)
 for(const side of [-1,1]){
  run(`{
   play();runState.D=courseAt(0).summit;extend();
   const v=line.forks.get(runState.D).yeti;
   v.side=${side};v.x=v.side*abs(v.x);runner.x=-v.side*LANE;
   runState.D=positionAt(v.at-.7);runState.speed=speedAt(runState.D);runState.time=runState.elapsed=timeAt(runState.D);weather(runState.D);audio.update()
  }`)
  assert.equal(playing('roar').length,0)
  run('runState.D=positionAt(timeAt(runState.D)+.69);audio.update();audio.update()')
  const cry=playing('roar')[0]
  assert(cry&&!cry.loop&&pan(cry)*side>.7&&playing('roar').length===1)
  run('pause()');assert(cry.stopped)
  run('runState.D+=6;unpause();audio.update()')
  assert(playing('roar')[0].offset>cry.offset)
  run('runState.D=positionAt(timeAt(runState.D)+2);audio.update()')
  assert.equal(playing('roar').length,0)
 }
 console.log('Verified snowman collisions, randomized off-lane yeti sightings and one spatial roar per pass.')
 run(`muted=false;runState.expedition=false;ready();play();hazards=[];tokens=[];
  runState.D=55;runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);weather(runState.D);
  hazards=[{s:78,id:0,type:0,l:1}];audio.update()`)
 assert(!playing('rail').length&&!playing('rain').length)
 const priorWarnings=streetSources.length
 run('hazards[0].drive={room:19,at:timeAt(78),speed:14.8};trafficTick();audio.update()')
 const rail=playing('rail')[0],far=level(rail)
 assert(rail.playbackRate.value>1)
 run('runState.D=80;runState.elapsed=runState.time=timeAt(runState.D);trafficTick();audio.update()')
 assert(playing('rail')[0]===rail&&level(rail)>far&&pan(rail)>.6)
 const beside=level(rail)
 run('runState.D=92;runState.elapsed=runState.time=timeAt(runState.D);audio.update()')
 assert(rail.playbackRate.value<1&&level(rail)<beside)
 assert.equal(streetSources.length,priorWarnings,'An adjacent pass triggered a warning')
 run('hazards=[];skyState.rain=.32;audio.update()')
 const rain=playing('rain'),light=level(rain[0])
 assert(rail.stopped&&rain.length===2&&pan(rain[0])*pan(rain[1])<0)
 run('skyState.rain=1;audio.update()')
 assert(level(rain[0])>light)
 run('skyState.rain=0;skyState.wet=1;audio.update()')
 assert(rain.every(s=>s.stopped),'Wet ground alone produced rain')
 run(`runState.D=courseAt(0).lake+260;runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);weather(runState.D);
  hazards=[{s:runState.D+4,id:3,type:0,l:-1}];audio.update()`)
 assert.equal(playing('launch').length,0)
 run('hazards[0].drive={room:18,at:timeAt(runState.D+4),speed:11};audio.update()')
 assert(pan(playing('launch')[0])<0)
 run(`{
  extend();hazards=[];
  const f=line.forks.get(courseAt(0).lake);
  runState.D=crossingStation(f)-66;runState.speed=speedAt(runState.D);runState.time=runState.elapsed=timeAt(runState.D);weather(runState.D);audio.update();
  if(abs(crossingAge(f))>.001)throw Error('The whale missed its channel');
  // Sweep both animations against the reserved channels. The flukes
  // are much wider than the back once the tail is vertical.
  const saveDraw=draw,eye=runState.trackY,mark=runState.D;
  let n=0;
  try{
   runState.trackY=height(runState.D);
   for(const dive of [false,true]){
    const outer=dive?16.1:24.5,sea=dive?height(courseAt(runState.D).dive-5):height(runState.D);
    draw=(o,x,y,z,w,h,d)=>{
     if(o!==whaleBack&&o!==whaleFluke&&o!==whaleArm)return;
     for(const point of o.grid){
      const p=pointInFrame(M,point);
      if(p[1]+runState.trackY<sea-.31)continue;
      if(p[0]<5.5||p[0]>outer)throw Error('Whale outside clear water '+p);
      n++
     }
    };
    for(let i=-45;i<23;i++){
     if(dive)at(0,height(courseAt(runState.D).dive)-runState.trackY,0,0,0,0,()=>diveScene(i/20));
     else{runState.D=positionAt(timeAt(mark)+i/20);whaleCrossing(f)}
    }
    if(n<1000)throw Error('No whale surfaced');
    n=0
   }
  }finally{runState.D=mark;draw=saveDraw;runState.trackY=eye}
 }`)
 const call=playing('whale')[0]
 assert(call&&!call.loop&&pan(call)>.51&&!playing('breakers').length)
 run('runState.D=positionAt(timeAt(runState.D)+.612);runState.speed=speedAt(runState.D);runState.time=runState.elapsed=timeAt(runState.D);weather(runState.D);audio.update()')
 assert(playing('whale')[0]===call&&playing('breakers').some(s=>pan(s)>.62&&level(s)>.104),'Breach wash out of sync')
 run(`runState.D=courseAt(0).dive-24;runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);hazards=[];weather(runState.D);audio.update()`)
 const song=playing('whale')[0]
 assert(song&&!song.loop&&song.offset>0)
 run(`runState.D+=42;runState.time=runState.elapsed=timeAt(runState.D);weather(runState.D);audio.update()`)
 assert(playing('whale')[0]===song&&playing('reef').length&&!playing('rain').length)
 run('pause()');assert(!playing().length)
 run('unpause();audio.update()')
 assert(playing('whale')[0].offset>song.offset,'Whale restarted on resume')
 run(`runState.D=courseAt(0).dive+48+62*5;runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);weather(runState.D);audio.update();
  if(!skyState.submerged)throw Error('Reef location')`)
 assert.equal(playing('fin').length,1,'Missing shoal')
 run(`runState.D=courseAt(0).dive+48+62*4.5;runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);weather(runState.D);
  hazards=[0,1,2].map((type,i)=>({id:5,type,l:i-1,s:runState.D+2,drive:{room:9,at:timeAt(runState.D+2),speed:i-1}}));
  audio.update()`)
 assert.equal(playing('fin').length,3)
 assert.equal(new Set(playing('fin').map(q=>q.playbackRate.value)).size,3)
 assert(!playing('whale').length)
 run(`runState.D=courseAt(0).city+300;runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);weather(runState.D);
  hazards=Array.from({length:16},(_,i)=>({s:runState.D+i,l:i%2?1:-1,id:7,type:0,bus:i%2===0,
   drive:{room:9,at:timeAt(runState.D+i),speed:12}}));audio.update()`)
 const engines=playing('road')
 assert(engines.length>1&&playing().length<=8)
 assert(playing().reduce((sum,s)=>sum+level(s)**2,0)*bus(engines[0])**2<.021)
 const normal=bus(engines[0])
 run('audio.fx("horn",hazards[0]);audio.update()')
 assert.equal(bus(engines[0]),normal,'Warning changed the ambient bed')
 run('choose("audio");audio.update()')
 assert(!playing().length)
 run('choose("audio");audio.update()')
 assert(playing().length)
 run('finish();ready()');assert(!playing().length)
 {
  const prior=streetSources.length
  const drive=(gap,lane)=>run(`runState.D=hazards[0].s-(${gap});runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);
   runner.x=${lane}*LANE;trafficTick();audio.update()`)
  const alerts=()=>playing().filter(s=>label(s).startsWith('streetWarn'))
  for(const [kind,bed,alarm] of [
   ['tram','Tram','Tram'],['pursuit','Cruiser','Patrol'],['engine','Diesel','Fire'],
   ['work','Drill'],['scaffold','Rig'],['stop','Stop'],['fire','Hose']
  ]){
   run(`{
    muted=false;runState.expedition=false;ready();play();tokens=[];
    const s=courseAt(0).city+306;
    hazards=[{s,l:1,id:7,type:0,street:'${kind}',variant:3}];
    if(${!!alarm})hazards[0].drive={room:21,at:timeAt(s),speed:14};
    runner.lineV=0;skyState.rain=skyState.submerged=0
   }`)
   drive(kind==='pursuit'?12:17,1)
   drive(8,0)
   const body=playing('street'+bed)[0]
   assert(body&&body.loop&&pan(body)>.51,kind)
   assert(!alerts().length&&run('hazards[0].beep===undefined'),kind+' off-lane or out of range')
   drive(6,1)
   if(!alarm){assert(!alerts().length&&run('hazards[0].beep===undefined'));continue}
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
   ready();play();runState.D=courseAt(0).city+300;runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);
   tokens=[];runner.shield=true;
   const h={s:runState.D+.15,l:0,id:7,type:0,street:'engine',variant:3};
   h.drive={room:21,at:timeAt(h.s),speed:14};hazards=[h];weather(runState.D);
   trafficTick();detect();
   if(!h.hit)throw Error('Expected emergency contact');
   audio.update()
  }`)
  const emergency=alerts()[0]
  assert(emergency&&label(emergency)==='streetWarnFire')
  run('hazards=[];runState.D+=21;runState.elapsed+=.155;audio.update()')
  assert.equal(alerts()[0],emergency)
  run('runState.D+=69;runState.elapsed+=.57;audio.update()')
  assert(!alerts().length)
  // At fourth-tour speed a single slow frame can cross the entire
  // warning window, consume Aura and cull the row before audio.update.
  const latePass=run(`state=>{
   ready(9);play();
   let tr=courseAt(0);
   for(let i=0;i<3;i++)tr=courseAt(tr.finish);
   hazards=[];generate(section(tr.city));
   const h=hazards.find(h=>h.street==='pursuit'&&h.drive);
   hazards=[h];tokens=[];runState.through=tr.finish;
   runner.x=runner.lineX=runner.from=h.l*LANE;runner.target=h.l;
   const approach=gap=>{runState.D=h.s-gap;runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);runState.trackY=height(runState.D);weather(runState.D)};
   if(state==='fail'){approach(143);recordFrame(true)}
   approach(13);runner.shield=state!=='fail';
   if(state==='mute')choose('audio');
   audio.update();
   const dt=.079,n=Math.ceil(dt*max(120,runState.speed/.61));
   for(let j=0;j<n;j++)tick(dt/n);
   if(h.beep===undefined||state!=='fail'&&(!h.hit||hazards.includes(h)))throw Error('Late warning setup');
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
  assert(!alerts().length&&run('hazards[0].beep===undefined'),'Rewound siren replayed early')
  drive(6,run('hazards[0].l'))
  assert.equal(alerts().length,1,'Restored actor did not warn on its next approach')
  run('runState.D+=3;runState.time=runState.elapsed=timeAt(runState.D);choose("audio");audio.update()')
  assert(!alerts().length,'Live siren survived mute')
  run('choose("audio");audio.update();trafficTick();audio.update()')
  assert(alerts().length===1&&alerts()[0].offset>0,'Live siren restarted on unmute')
  assert.equal(streetSources.length,prior,'Duplicate car horn')
  assert(run("!isCityScenario({street:'tram',id:7,chapter:0})&&signalFor({street:'bus',id:7,drive:{},type:0})==='horn'"))
  run('finish();ready()')
  console.log('High Street workers and parked crews, three gated warnings, cruiser spacing, Doppler and resume passed.')
 }
 {
  run(`muted=false;runState.expedition=false;ready(8);play();hazards=[];tokens=[];skyState.submerged=0;
    runState.D=courseAt(0).circuit+7;runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);weather(runState.D);
    audio.fx('gridGreen');audio.update()`)
  const hero=playing('kart27')[0],idle=hero.playbackRate.value
  run("runState.time=runState.elapsed+=.6;audio.update()")
  assert(hero.playbackRate.value>1.34*idle&&!playing('road').length&&!playing('motor').length)
  run("runState.D=courseAt(0).circuit+540;runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);weather(runState.D);skyState.rain=0")
  const tones=new Set(),prior=streetSources.length
  for(let i=0;i<8;i++){
   const number=run('kartTeams['+i+'].number'),side=i%2?1:-1
   run(`runState.D=courseAt(0).circuit+540;runState.time=runState.elapsed=timeAt(runState.D);
    hazards=[{id:6,type:0,l:${side},variant:${i},s:runState.D+37,race:{pace:.54,grid:runState.D-200}}];
    trafficTick();audio.update()`)
   const src=playing('kart'+number)[0],far=level(src),coming=src.playbackRate.value
   tones.add(src.buffer)
   run("runState.D+=37;runState.time=runState.elapsed=timeAt(runState.D);trafficTick();audio.update()")
   assert(level(src)>far*1.6&&pan(src)*side>.78&&!src.stopped)
   run("runState.D+=32;runState.time=runState.elapsed=timeAt(runState.D);audio.update()")
   assert(coming>src.playbackRate.value&&playing().length<=8,'Kart Doppler '+number)
  }
  assert.equal(tones.size,8)
  assert.equal(streetSources.length,prior,'Adjacent kart should never issue a warning')
  run(`hazards=[];runState.D=courseAt(0).city-35;runState.time=runState.elapsed=timeAt(runState.D);audio.update();
   audio.fx('raceFinish',9);runState.time=runState.elapsed+=.3;audio.update()`)
  const stands=()=>playing('grandstand').reduce((sum,s)=>sum+level(s),0)
  const tail=stands()
  run("audio.fx('raceFinish',1);runState.time=runState.elapsed+=.3;audio.update()")
  assert(tail>.09&&stands()>tail*1.23)
  run("pause()");assert(!playing().length)
  run("unpause();audio.update()");assert(stands()>tail)
  run("runState.D=courseAt(0).city+220;runState.time=runState.elapsed+=4;audio.update()")
  assert(!stands()&&!playing('kart27').length)
  run(`{
   const c=courseAt(courseAt(0).finish+1);
   runState.D=c.circuit-.19*speedAt(c.circuit);runState.time=runState.elapsed=timeAt(runState.D);
   runState.speed=speedAt(runState.D);weather(runState.D);audio.update()
  }`)
  assert(playing('kart27')[0].playbackRate.value<1,'Next grid inherited top gear')
  run("runState.D=courseAt(runState.D).circuit+.25;runState.speed=speedAt(runState.D);runState.time=runState.elapsed=timeAt(runState.D);audio.update()")
  assert(playing('kart27')[0].playbackRate.value<1,'One-frame surge before green')
  run(`muted=true;audio.volume();runState.D+=1;runState.time=runState.elapsed=timeAt(runState.D);
   audio.fx('gridGreen');muted=false;audio.volume();audio.update()`)
  assert(playing('kart27')[0].playbackRate.value<1,'Unmuting inherited top gear')
  run("runState.time=runState.elapsed+=.67;audio.update()")
  assert(playing('kart27')[0].playbackRate.value>1.09,'Missed green while muted')
  run("finish();ready()")
 }
 // Listen at the actual source, then seek beyond the level change.
 // Relay snaps and rocks are one-shots. Surface wakes replace the
 // underwater bubbles until the sea scooter submerges.
 for(const [slot,expected] of [[-9,'relay'],[11,'relay'],[10,'talus'],[2,'torrent'],
   [4,'scour'],[5,'scour'],[6,'fumarole'],[8,'scour']]){
  run(`{
   runState.expedition=${slot>0};ready();play();runState.D=courseAt(0).edges[${Math.abs(slot)}]+11;
   runState.speed=speedAt(runState.D);extend();hazards=[];tokens=[];
   const sec=section(runState.D),f=line.forks.get(sec.start);
   const mark=f.event[1].s;
   runState.D=f.feeder??(sec.index===11?frontierEvent.switchStation(f.event[0]):
    sec.index===8?frontierEvent.rockStation(f.event[1]):mark);
   if(sec.index===4)runState.D=sec.start+80*floor((runState.D-sec.start)/80)+37;
   // The listener is directly beside the source. Both short sounds
   // must still be in progress and play from their current offset.
   runState.time=runState.elapsed=timeAt(runState.D);runState.speed=speedAt(runState.D);runState.trackY=height(runState.D);
   f.fx=1;weather(runState.D);audio.update()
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
   runState.D=courseAt(0).edges[${slot<0?1:slot}]+5;runState.speed=speedAt(runState.D);extend();
   hazards=[];const sec=section(runState.D),f=line.forks.get(sec.start);f.fx=1;
   if(!runState.expedition)return sec.start+valleyStation(3,sec.len);
   const mark=f.event[1];
   return sec.index===7?frontierEvent.liftStation(mark,.42):mark.s+29
  })()`)
  const listen=d=>run(`runState.D=${station+d};runState.trackY=height(runState.D);runState.speed=speedAt(runState.D);
   runState.time=runState.elapsed=timeAt(runState.D);weather(runState.D);audio.update()`)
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

// Measure the actual WebGL commands issued by the renderer over a
// repeatable course sample. This is a work count, independent of GPU speed.
if(process.argv.includes('--profile')){
 let stats
 const submitted=(n,count)=>{
  assert(Number.isSafeInteger(count)&&count>0)
  stats.calls++;stats.instances+=count;stats.triangles+=n*count/3
 }
 mock.drawElementsInstanced=(type,n,format,offset,count)=>submitted(n,count)
 mock.drawArraysInstanced=(type,start,n,count)=>submitted(n,count)
 console.log('Mean per frame, including shadows, effects and HUD')
 console.log('Tier | Ride | Draws | Instances | Triangles')
 const newRides=run('frontierCourse(0).edges.slice(0,-1).map(s=>s+124)')
 for(const tier of [3,0])for(const wild of [false,true])for(const start of wild?newRides:run('courses[0].edges.slice(0,-1).map(s=>s?s+124:42)')){
  stats={calls:0,instances:0,triangles:0}
  run(`{
   runState.expedition=${wild};ready();play();runner.age=1;runState.usedControls=true;uiState.showFPS=false;
   quality=${tier};geomDetail=detail=quality?1:.12;
   for(let j=17;j<117;j++){
    runState.D=${start}+j*.73;runState.speed=speedAt(runState.D);runState.time=runState.elapsed=timeAt(runState.D);
    extend();frame(1/60)
   }
  }`)
  console.log([tier,run('(section(runState.D).wild||routes[section(runState.D).id]).ride'),...Object.values(stats).map(n=>Math.round(n/100))].join(' | '))
 }
}

// Daylight on the approaches may vary, but the named events should
// still be visible at the gates. Catch lights leaking into other rides.
run(`{
 const saved=runState.expedition;
 for(const wild of [false,true]){
  runState.expedition=wild;ready();play();
  for(let lap=0,d=0;lap<3;lap++){
   const edges=courseAt(d).edges;
   for(const s of edges.slice(0,-1)){
    runState.D=s||startD;runState.speed=speedAt(runState.D);extend();
    const sec=section(runState.D),f=line.forks.get(sec.start);
    if(!f?.incident)continue;
    f.fx=1;runState.D=f.event[1].s;runState.trackY=height(runState.D);runState.time=runState.elapsed=timeAt(runState.D);
    weather(runState.D);
    const w=skyState,i=sec.index;
    if(wild&&i===10&&(w.day>.01||w.snowfall<=.1||w.deck[2]<.2))throw Error('Polar lights hidden');
    if(wild&&i===9&&w.snowfall<.91)throw Error('No snow in whiteout');
    if(wild&&i===0&&w.lamps[0]<.9)throw Error('Yard lights failed');
    if((wild?i===11:sec.id===7)&&(w.lamps[0]||w.blackout!==1))throw Error('Lamp pools during outage');
    if(!wild&&sec.id===6&&(w.day>.02||w.grid!==1||w.lamps[1]!==40||w.lamps[2]!==8.36))
     throw Error('No night sprint or floodlights');
    if(!wild&&sec.id===7){
     if(f.feeder<=f.to+10||(f.feeder-s)%60!==5||f.feeder>=f.event[0].s)throw Error('Fault off the tram span');
     if(streetBulb(0xffcc68)!==0x0b1116)throw Error('Live shop in the blackout');
     const emit=draw,lights=[];
     draw=(mesh,x,y,z,w,h,l,c,g)=>{if(mesh===sphere&&g===3.93)lights.push(c)};
     try{crossingSignal(1,false);crossingSignal(-1,true)}finally{draw=emit}
     if(lights.join()!==[0xff9d14,0xff3819].join())throw Error('Wrong caution or stop in the outage')
    }
    // Leave no unsubmitted geometry in the weather test's cover grid.
    const frame=M,mask=occlusion,pass=layer,emit=draw;
    draw=()=>{};
    try{if(!f.slides)incidentScene(sec,f)}finally{draw=emit}
    if(M!==frame||occlusion!==mask||layer!==pass)throw Error('Leaked event state '+f.incident);
    f.fx=0;weather(runState.D);
    if(w.blackout||w.grid||streetBulb(0xffcc68)!==0xffcc68)throw Error('Power did not recover')
   }
   d=edges.at(-1)+1
  }
 }
 runState.expedition=saved;ready()
}`)
console.log('Checked lamp outages, weather cues and event state on both tours across three laps.')

// Keep rain local to a front and to the uncovered part of the course.
run(`{
 const saved=[runState.expedition,quality,detail,geomDetail,draw,weatherBand.shower];
 try{
  for(const tour of [false,true]){
   runState.expedition=tour;ready();play();
   for(let lap=0,start=0;lap<3;lap++){
    const route=courseAt(start),e=route.edges;
    for(let i=0;i<e.length-1;i++){
     let clear=false,wet=false;
     for(let j=0;j<99;j++){
      runState.D=mix(e[i],e[i+1],(j+.42)/99);runState.elapsed=runState.time=timeAt(runState.D);weather(runState.D);
      const sec=section(runState.D),f=skyState.front;
      if(![f.rain,f.snowfall,f.glow,f.wet,...skyState.storm,...skyState.deck].every(Number.isFinite))
       throw Error('Invalid weather at '+runState.D);
      if((tour?[5,6].includes(sec.index):[5,8].includes(sec.id))&&(f.rain||f.snowfall||f.wet))
       throw Error('Weather leaked into a dry or underwater stretch at '+runState.D);
      if((f.rain>0||f.snowfall>.63)&&skyState.deck[2]!==0)
       throw Error('Sun visible through precipitation at '+runState.D);
      if(!tour&&!i&&!lap&&j===0&&(f.rain||skyState.deck[2]!==1))throw Error('Overcast start');
      if(f.rain>.18)wet=true;
      if(f.rain<.01)clear=true
     }
     if((tour?i===11:i===3||!i)&&(!wet||!clear))throw Error('No wet/dry contrast at '+e[i])
    }
    start=route.finish
   }
  }
  runState.expedition=false;ready();play();
  runState.D=mix(courseAt(0).lake,courseAt(0).dive,.497);runState.elapsed=runState.time=timeAt(runState.D);runState.speed=speedAt(runState.D);extend();
  hazards=[];tokens=[];
  const f=line.forks.get(section(runState.D).start);
  let count=0,showers=false;
  weatherBand.shower=()=>{showers=true;saved[5]();showers=false};
  draw=(o,x,y,z,w,h,d,c,g,...etc)=>{
   if(showers&&g===-.82){
    const [px,py,pz]=pointInFrame(M,[x,y,z]);
    const water=height(runState.D-pz)-runState.trackY+waveY(px,runState.D-pz,runState.time);
    if(abs(py-water)>.037)throw Error('Splash detached from water');
    count++
   }
   saved[4](o,x,y,z,w,h,d,c,g,...etc)
  };
  for(const tier of [0,3]){
   quality=tier;geomDetail=detail=tier?1:.12;
   f.choice=0;count=0;frame(1/60);
   if(skyState.shelter>.05||!count)throw Error('No exposed water contacts');
   f.choice=1;count=0;frame(1/60);
   if(skyState.shelter<.96||count)throw Error('Rain passed through grotto')
  }
 }finally{
  [runState.expedition,quality,detail,geomDetail,draw,weatherBand.shower]=saved;
  ready()
 }
}`)
console.log('Verified weather over three laps of both routes and rain contacts on exposed and covered water at both detail extremes.')

// Points, records and the displaced tenth place all rewind together.
run(`{
 const old=bestRuns.slice();
 try{
  const seed=Array.from({length:10},(_,j)=>({metres:100-j*7,coins:1,style:0,peak:2}));
  storeRuns(false,seed);storeRuns(true,[]);
  runState.expedition=false;ready();play();
  for(let i=0;i<180;i++){hazards=[];tokens=[];tick(1/120)}
  link('VAULT SPIN',3,true);link('PERFECT TRANSFER',10);
  const n=pointsNow();
  if(line.style!==175||n!==distance()+5*runState.score+175)throw Error('Score breakdown');
  openGameScores.length=0;
  finish();finishScore();
  if(JSON.stringify(openGameScores)!==JSON.stringify([['coast',n,{combo:line.peak}]]))throw Error('OpenGame coast score');
  if(runResult.rank!==1||topPoints(false)!==n||readRuns(false).length!==10||readRuns(true).length)throw Error('Rank');
  uiState.mode='over';choose('scores');choose('frontierScores');
  if(!viewTour||runState.expedition)throw Error('Board changed active tour');
  choose('scoreBack');rewindRun();
  if(uiState.mode!=='rewind'||JSON.stringify(readRuns(false))!==JSON.stringify(seed))throw Error('Lost last place');
  for(let i=0;i<160;i++)tick(1/120);
  if(line.style||pointsNow()>=n||runResult)throw Error('Leaked score');
  ready(0);play();runState.score=5000;finish();
  if(topPoints(false)!==105)throw Error('Practice leaked');
  runState.expedition=true;ready();play();runState.score=68;finish();
  if(topPoints(true)!==340||topPoints(false)!==105)throw Error('Separate scores');
  if(openGameScores.length!==2||openGameScores[1][0]!=='frontier'||openGameScores[1][1]!==340)throw Error('OpenGame boards');
  saveValue(runKey(true),'[{"metres":2},{"coins":"3"},null]');
  if(readRuns(true).length)throw Error('Invalid records accepted');
  storeRuns(true,seed);viewTour=true;uiState.mode='scores';
  frame(1/60)
 }finally{
  storeRuns(false,old[0]);storeRuns(true,old[1]);runState.expedition=false;ready()
 }
}`)
console.log('Verified points, OpenGame submissions, separate top tens, tenth-place restoration, practice, tour switching and corrupt saves.')

// An arriving bather's drawing, warning and contact point move together.
// Cross-lane traffic reaches its intended line before the contact window.
run(`{
 runState.expedition=false;ready();play();const sec=section(courseAt(0).beach);
 hazards=[];tokens=[];generate(sec);
 const crossing=hazards.filter(h=>h.cross);
 if(crossing.length<2)throw Error('No arrivals on the sand');
 for(const h of crossing){
  for(let t=0;t<=3.2;t+=.04){
   runState.D=positionAt(timeAt(h.s)-t);
   const x=actorX(h);
   if(abs(x)<LANE-1e-5||abs(x)>4.17||(!t&&abs(x-h.l*LANE)>1e-6))
    throw Error('Beach traffic path escaped');
   runner.x=x; if(!occupiesLane(h))throw Error('Beach contact missed');
   runner.x=0;if(occupiesLane(h))throw Error('Wrong-lane call');
  }
 }
 ready()
}`)
// The high edge of the ATV helmet must pass below the actual board.
{
 const highest=low=>{
  const active=run(`{
   ready();play();runState.D=courseAt(0).beach+208;runState.speed=speedAt(runState.D);runState.time=runState.elapsed=timeAt(runState.D);extend();
   runner.age=1;runner.low=${low};
   for(const o of items)o.i=0;
   avatar(runner,posture(runState.D));items.filter(o=>o.i)
  }`);
  let top=-Infinity;
  for(const o of active){
   const v=meshBuffers.get(o.vertices),u=o.u;
   for(let i=0;i<o.i;i+=o.stride)for(let j=0;j<v.length;j+=6)
    top=Math.max(top,u[i+4]*v[j]+u[i+5]*v[j+1]+u[i+6]*v[j+2]+u[i+7]);
   o.i=0
  }
  return top
 };
 const lip=run('2.169+Math.min(...rescueBoard.grid.map(q=>q[2]))');
 assert(highest(0)>lip+.018&&highest(.48)<lip-.035&&highest(1)<lip-.1)
 run('ready()')
}
console.log('Verified beach arrivals, lane occupancy and measured quad clearance under the rescue board.')
