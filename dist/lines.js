'use strict';
// Distance and the soundtrack use one uninterrupted clock. All timing
// windows here are measured in seconds, including on much faster laps.
let expedition=false;
// Import each old save once, leaving the original available to older builds.
function saveValue(key,value){
 try{localStorage.setItem('wildshift.'+key,String(value))}catch{}
}
function savedValue(key){
 try{
  const value=localStorage.getItem('wildshift.'+key);
  if(value!=null)return value;
  const legacy=localStorage.getItem('skybreak.'+key);
  if(legacy!=null)saveValue(key,legacy);
  return legacy
 }catch{return null}
}
const journal={stamps:0,coat:0,duels:0,flow:0};
try{
 const old=JSON.parse(savedValue('log')||'{}');
 for(const key of Object.keys(journal))journal[key]=clamp(floor(+old[key]||0),0,2147483647)
}catch{}
function storeJournal(){saveValue('log',JSON.stringify(journal))}
const finishes=[
 ['AMBER',0xd29127,0],['JADE',0x17a397,1],['VERMILION',0xe14527,3],
 ['ULTRAMARINE',0x396cca,6],['ALPINE',0xe4f2e9,10],['ORCHID',0xbf527f,15],['TITANIUM',0x66717b,21]
];
const stampCount=()=>journal.stamps.toString(2).split('1').length-1;
const unlocked=()=>finishes.filter(f=>f[2]<=stampCount()).length;
journal.coat=mod(journal.coat,unlocked());
const moves=['VAULT SPIN','BARREL ROLL','CORK 360','TAIL WHIP','KICKFLIP','CORKSCREW','KART WHIP','MISTY 360','QUAD WHIP','AIR REVERSE'];
let line;
function resetLine(){
 line={style:0,personal:false,charge:0,surge:0,thrust:0,stream:[],chain:0,peak:0,until:0,flow:0,boost:0,roll:null,stamp:0,perfect:0,wins:0,
  basic:0,lastBasic:-10,slidePaid:false,
  label:'',flash:0,last:-10,cut:-20,drift:0,lean:0,transfer:-1,accent:0,pass:0,
  catchAir:0,forks:new Map(),trialScore:0,wind:0,traction:0,grind:0,lift:0}
}
function callout(label,duration=1.12){
 line.label=label;line.flash=duration
}
function loseLine(){
 line.basic=line.chain=line.flow=line.until=line.drift=0;
 line.roll=null;line.pass=0;line.launch=undefined
}
function link(name,points=2,plain=false){
 if(mode!=='play'||runner.inv>0)return;
 const l=line,active=l.flow>0;
 // Three simple spins can start Flow. Sustain it with a timed landing,
 // an obstacle clear or a change of move. Passive race results and
 // checkpoint bonuses shouldn't re-arm a run of identical spins.
 if(plain){
  l.lastBasic=elapsed;
  if(l.basic>=3){
   if(l.basic===3)callout('LAND WITH DOWN',.94);
   l.basic=4;
   return
  }
  l.basic++
 }else if(name!=='KITE BEATEN'&&name!=='CLEAN ESCAPE'&&name!=='SIDE ROUTE'&&name!=='BRASS COMPASS')l.basic=0;
 l.chain++;l.peak=max(l.chain,l.peak);l.until=elapsed+4.8;l.last=elapsed;
 if(l.chain>=3)l.flow=active?min(9,l.flow+1.65):7;
 const award=points*(active?2:1);
 score+=award;chargeBoost(plain?2:clamp(points,3,7));
 l.trialScore+=2;
 l.accent=1;
 const bonus=stylePoints(name,l.chain);
 l.style+=bonus;
 callout((!active&&l.flow?'FLOW X2':name)+'  +'+bonus+' PTS');
 audio.fx(!active&&l.flow?'flow':'style',l.chain,runner.target,name);
 if(!active&&l.flow)puff(runner.x,1.15,D,0x6debe3,18,1.4)
}
function startTrick(dir){
 const p=runner,l=line,t=p.airTime;
 if(t<.008||t>.44||l.roll||p.crouch||p.inv>0)return;
 const sec=section(D);
 if(min(sec.end,sec.u)<1.45*speed||!expedition&&sec.id===6&&t>.32)return;
 l.roll={direction:dir||p.lead,from:t,section:sec,land:false,early:t<.31};
 audio.fx('spin')
}
function touchdown(){
 const t=line.roll;line.roll=null;
 if(!t)return;
 if(t.abort||!t.early&&!t.land){loseLine();callout('MISSED LANDING');return}
 const title=t.section.wild?.trick||moves[t.section.id];
 if(t.land){
  line.perfect++;
  link('PERFECT '+title,6);
  puff(runner.x,.27,D,0x6aede1,12,1.12)
 }else link(title,3,true)
}
function lineInput(a){
 const p=runner,l=line,s=section(D),dt=s.end/speedAt(s.finish);
 const request=s.id===1||s.id===3||s.id===5?'down':'up';
 // During the handoff the rider is already airborne. Accent that
 // motion directly instead of stacking a second jump on top of it.
 if(a===request&&dt>.11&&dt<.59&&l.transfer!==s.finish){
  l.transfer=s.finish;l.pass=1;l.launch=elapsed;audio.fx('spin');return true
 }
 if(a==='up'&&!p.airTime){
  const f=l.forks.get(s.start);
  if(f?.move==='LAUNCH'&&abs(p.x-f.skill.l*LANE)<1.06&&abs(f.skill.s-D)/speed<.36&&!f.bonus){
   l.lift=.59;f.bonus=true;link('WAVE LAUNCH',5)
  }
 }
 if(a==='down'&&l.roll&&!l.roll.abort){
  if(p.airTime>=.559&&!l.roll.land){l.roll.land=true;return true}
  // A dive mirrors the vertical arc. Keep the angular phase independent
  // of that jump in time and unwind toward the nearest upright pose.
  l.roll.abort={phase:trickPhase(l.roll),height:p.jump}
 }
 if(p.airTime&&(a==='left'||a==='right'||a==='up'||a==='trick')){
  startTrick(a==='left'?-1:a==='right'?1:0);
  if(a==='up'&&l.roll)return true
 }
 if(a==='trick'){
  if(!p.airTime){action('up');if(p.airTime){p.airTime=.008;startTrick(p.lead)}}
  return true
 }
 return false
}
// Apply the rotation to the whole contact rig, around its airborne
// centre of mass. A dive unwinds the figure before landing.
function trickPhase(t){
 if(t.abort){
  const {phase,height}=t.abort;
  return mix(Math.round(phase),phase,step(0,max(.01,height),runner.jump))
 }
 return ease(clamp((runner.airTime-t.from)/(.844-t.from)))
}
function trickFrame(p,pose){
 const t=line.roll;
 if(!t||p!==runner||mode!=='play'&&mode!=='pause'&&mode!=='rewind')return;
 const v=trickPhase(t);
 const w=sin(PI*v),a=t.direction;
 const roll=pose.fly+pose.swim,vehicle=pose.jet+pose.atv+pose.kart;
 const bike=pose.wild?.cycle;
 const whip=vehicle||bike;
 const spin=whip?1.57*sin(TAU*v)*w:roll||pose.skate>.9?0:TAU*v;
 const pivot=mix(1.97,1.64,roll)*p.jump+.83+.69*roll-.33*vehicle;
 M=transform(p.x,pivot,0,(-.31+pose.inline*.54)*w,a*spin,
    a*(roll?TAU*v:(pose.snow?.59:pose.atv?.37:.21)*w));
 M=transform(-p.x,-pivot,0)
}
const hitWidth=h=>h.id===0&&!h.type?1.39:1.17;
function closePass(h,nose,front,back){
 if(h.hit||h.paid||runner.inv>0||mode!=='play')return;
 // Hold the wheel in the rival's wake through the approach. A glancing
 // lane crossing, or leaving before the pack closes, earns no draft.
 if(h.race&&nose>D){
  const gap=(nose-D)/max(1,speed+closingSpeed(h,nose));
  if(gap<1.14&&occupiesLane(h)&&!runner.airTime){
   h.tow??=elapsed;
   if(gap<.365&&elapsed-h.tow>=.29)h.pass='SLIPSTREAM'
  }else h.tow=undefined
 }
 const z=D-nose,x=abs(runner.x-actorX(h,nose))-hitWidth(h);
 if(z< -front-.65||z>back+.99)return;
 if(z>=-front&&z<=back){
  if(x<=0){
   if(h.type===1&&runner.jump>.44||h.type===2&&runner.low>.48)
    h.pass=h.type===1?'CLEARANCE':'UNDERCUT'
  }else if(x<.64&&h.pass!=='SLIPSTREAM')h.pass='NEAR MISS'
 }
 // Only settle on the far side. A shield hit on a train's tail
 // cancels the close call even if its nose was dodged successfully.
 if(z>back&&h.pass){
  h.paid=true;
  if(elapsed-line.cut>.24){
   link(h.pass,h.pass==='SLIPSTREAM'?5:h.pass==='NEAR MISS'?4:2);
   line.cut=elapsed
  }
 }
}
function lineTick(dt,o,last){
 const p=runner,l=line,s=section(D);
 if(!p.airTime)l.lift=0;
 l.flash=max(0,l.flash-dt);l.accent=max(0,l.accent-dt*2.9);
 l.flow=max(0,l.flow-dt);
 if(!l.flow&&elapsed>=l.until)l.chain=0;
 if(l.basic&&(elapsed-l.lastBasic>=4.8||s.start!==last.start))l.basic=0;
 l.boost=damp(l.boost,l.flow?1:0,4.6,dt);
 l.catchAir=l.launch===undefined?0:step(0,.31,elapsed-l.launch)*step(1.04,.49,elapsed-l.launch);
 if(s.start!==last.start&&l.pass&&l.transfer===s.start){
  l.pass=0;l.perfect++;link('PERFECT TRANSFER',10);
  for(const a of signs)puff(p.x+a*.81,1.05+o.air,D,0x86efe3,13,1.33)
 }
 if(l.transfer<D)l.pass=0;
 // The grip change is bounded and tapers to zero at the lane centre.
 const slick=o.skate+o.kart+o.inline+o.atv+.7*o.snow+.89*(o.surf||0);
 const storm=l.forks.get(s.start)?.fx||0;
 l.traction=damp(l.traction,slick*max(skyState.wet||0,.81*storm),3,dt);
 l.wind=damp(l.wind,(o.fly+o.swim+storm*.41)*(sin(D*.059)+.42*sin(D*.11)),2.9,dt);
 const slide=p.low>.42&&abs(p.lineV)>2&&slick>.6&&!p.jump;
 l.lean=damp(l.lean,slide?Math.sign(p.lineV):0,10,dt);
 // One continuous slide pays once, even if it crosses multiple lanes.
 if(slide)l.drift+=abs(p.lineV)*dt;
 else if(p.shift===1||p.low<.14){
  if(!l.slidePaid&&l.drift>1.51&&elapsed-l.cut>.42){
   l.slidePaid=true;
   link(o.surf?'RAIL CUT':o.kart?'POWER SLIDE':o.snow?'DEEP CARVE':'DRIFT',3);l.cut=elapsed
  }
  l.drift=0
 }
 if(p.low<.14)l.slidePaid=false;
 if(l.boost>.15&&Math.random()<dt*24*l.boost){
  const a=Math.random()<.5?-1:1;
  particles.push({x:p.x+a*(.51+.4*Math.random()),y:.55+o.air+p.jump*1.84,s:D-.45,
   vx:a*.41,vy:1.1,vz:speed*.24,life:.24,sz:.042,spark:true,c:0x85ebde})
 }
 stageTick(s,dt);
 const target=topPoints(expedition);
 if(target&&!practice&&!l.personal&&pointsNow()>target&&l.flash<=0&&noteTime<=0){
  l.personal=true;
  callout('NEW TOP SCORE',1.32);
  audio.fx('style',l.chain,0,'PERSONAL BEST')
 }
}
function saveRecord(){
 journal.flow=max(journal.flow,line.peak);
 storeJournal()
}
