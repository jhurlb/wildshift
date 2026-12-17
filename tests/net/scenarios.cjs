'use strict'
const {Builder,record,outcome}=require('./replay.cjs')

const observeSource=`(()=>{
 const out={mode,D,speed,target:runner.target,x:runner.x,jump:runner.jump,low:runner.low,lane:LANE,hz:[]};
 if(mode!=='play')return out;
 for(const h of hazards){
  if(h.hit)continue;
  const n=obstacleS(h);
  if(n<D-6||n>D+speed*1.8+24)continue;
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
    const mode=game.read('mode');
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

module.exports={scenarios,driver,observeSource}
