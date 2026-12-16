'use strict';
// A single jump clock drives the body, any loose board and the landing.
// Integrate a ramp up to constant angular velocity, then brake. The
// rotation finishes early enough to spot the landing and open the knees.
function spinArc(u,from=.029,to=.902,easeIn=.211,easeOut=.283){
 const t=clamp((u-from)/(to-from)),area=1-(easeIn+easeOut)*.5;
 if(t<easeIn)return t*t/(2*easeIn*area);
 if(t>1-easeOut)return 1-(1-t)*(1-t)/(2*easeOut*area);
 return (t-easeIn*.5)/area
}
function trickClock(t){
 return t.abort?t.abort.u:clamp((runner.airTime-t.from)/(.865-t.from))
}
function trickPhase(t){
 return t.abort?mix(t.abort.phase,t.abort.end,ease(t.returning)):
    spinArc(trickClock(t))
}
function releaseTrick(t,p){
 // A quick dive mirrors the physical jump. Remember the actual pose
 // before that change, including how far the loose board has turned.
 const u=trickClock(t),phase=trickPhase(t);
 const start=max(p.airTime,.865-p.airTime),end=phase>.354?1:0;
 t.abort={u,phase,end,start,clock:p.airTime,duration:max(.042,(.865-start)*.578,.367*abs(end-phase))};
 t.returning=0
}
function diveTrick(t,p,dt){
 t.returning=min(1,t.returning+dt/t.abort.duration);
 p.airTime=mix(t.abort.start,.865,t.returning*(.626+.374*t.returning))
}
function trickMotion(p,o){
 const t=line?.roll;
 if(!t||p!==runner||o.studio||mode!=='play'&&mode!=='pause'&&mode!=='rewind')return null;
 const u=trickClock(t),v=trickPhase(t),a=t.direction;
 const back=t.abort?ease(t.returning):0,force=(1-back)*(1-.342*step(.217,.443,t.from));
 const shape=step(.035,.39,u)*step(.93,.593,u)*force;
 const ramp=!!line.flight;
 const k={u,v,a,back,shape,force,ramp,late:!t.early,exit:step(.53,.86,u),
  push:step(0,.091,u)*step(.285,.106,u)*force,
  open:step(.539,.801,u)*step(1,.82,u)*force};
 if(!o.wild&&coastLate[o.id])k.cue=coastTechnique(k,o,t);
 return k
}
function trickTitle(t){
 const {id,wild,index}=t.section;
 // A late call leaves time for a grab or a short rotation.
 if(!t.early){
  if(wild&&index===11)return 'SHUVIT';
  if(!wild){
   if(coastLate[id])return coastLate[id];
   if(id===0)return 'SIDE VAULT';
   if(id===2)return t.direction===1?'NOSE GRAB':'TAIL GRAB';
   if(id===7)return 'SAFETY GRAB';
   if(id===9)return 'RAIL GRAB'
  }
 }
 return wild?.trick||moves[id]
}
function trickFrame(p,o){
 if(o.wild?.cycle)return;
 const k=trickMotion(p,o);
 if(!k)return;
 if(k.cue)return coastTrickFrame(p,o,k);
 if(o.wild&&frontierTrickFrame(p,o,k))return;
 const {a,u,v,shape:w,force,push,open,ramp,late}=k;
 let x=0,y=0,z=0;
 let pivot=1.97*p.jump+.83;
 if(o.run){
  // Vault. Drive the lead knee through before drawing the arms in.
  y=a*((late?.853*w:TAU*v)-.159*push);x=-.339*w+.147*open;z=-a*.403*w
 }else if(o.inline){
  if(o.wild){
   // Ice. A split leap opens across the ice and closes on one edge.
   y=a*(.831*w-.143*open);z=-a*(.128*w-.071*open);x=.079*w
  }else{
   y=a*(late?.624*w:TAU*v);z=a*(.486*w-.124*open);x=-.168*w
  }
 }else if(o.snow||o.surf){
  const snow=o.snow;
  pivot+=.167*(o.surf?boreLevel(p.x,0):0);
  // A low banked spin on the wave. More off-axis on a snow kicker.
  x=snow?-.257*w+.118*open:.117*w-.163*open;
  z=a*(snow?-(ramp?.953:.691)*w:.322*w-.161*open);
  y=a*((late?1.277*w:TAU*v)-.167*push+.133*open)
 }else if(o.skate){
  // The rider stays above the trucks while the board rotates freely.
  y=a*(-.209*push+.126*w-.053*open);
  z=a*(.137*w-.049*open);x=.067*w
 }
 // Rotate about the travelling centre of mass, parallel to the slope.
 // The outside ramp transform adds lift but never changes the axis.
 const incline=tilt(o.s);
 M=transform(p.x,0,0,incline,0,0);
 M=transform(0,pivot,0,x,0,z);
 M=transform(0,0,0,0,y,0);
 M=transform(0,-pivot,0,-incline,0,0);
 M=transform(-p.x,0,0)
}

// Work in the local pelvis and chest frames. Build the contact rig from
// this pose, then solve the soles and grips on the moving equipment.
function airBody(m,p,o){
 const k=m.air;
 if(k.cue)return coastTrickBody(m,o,k);
 const {u,a,shape:w,push,open,force}=k;
 const wind=step(0,.118,u)*step(.39,.126,u)*force;
 const spot=step(.421,.695,u)*step(.991,.742,u)*force;
 if(o.run||o.inline){
  const split=o.inline&&o.wild;
  m.shoulder+=a*((split?.233:.529)*wind-.304*w+.38*spot);
  m.look=a*(.337*wind+.242*w+.414*spot);
  m.neckLift=(m.neckLift||0)+.096*spot;
  m.hips-=.071*push+(.128*o.run+.099*o.inline)*w+.071*open;
  m.lean+=split?.376*w-.136*open:-.125*push-.172*w+.098*open;
  m.roll+=a*(split?.095:-.113)*w;
  m.pelvis+=a*(.06*wind-.089*open)
 }else if(o.skate){
  m.shoulder+=a*(.302*wind-.213*w+.195*spot);
  m.hips+=.128*w-.026*push-.032*open;
  m.lean+=.119*w-.091*push-.13*open;
  m.roll-=a*(.092*wind-.142*w);
  m.look=-a*(.21*wind-.262*open);
  m.neckLift=(m.neckLift||0)-.178*w
 }else if(o.snow||o.surf){
  // Fold toward the toe edge, pull the board toward the hand and
  // let the head find the exit before letting go of the grab.
  const grab=k.grab=step(.083,.388,u)*step(.859,.563,u)*(1-k.back);
  m.hips+=.088*open-.091*push;
  m.hips=mix(m.hips,.436,grab);
  m.lean=mix(m.lean,-1.047,grab);
  m.roll=mix(m.roll,-a*.148,grab);
  m.pelvis=mix(m.pelvis,.048,grab);
  m.yaw=mix(m.yaw,1.574,grab);
  m.shoulder=mix(m.shoulder+a*(.487*wind+.413*spot),-.678*a,grab);
  m.spine=-a*.426*grab;
  m.look=.212*grab+a*(.168*wind+.476*spot);
  m.neckLift=(m.neckLift||0)+.147*spot
 }
}
function airLeg(m,o,p,a,C,angle){
 if(m.air.cue)return coastTrickBoot(m,o,a,C,angle);
 const k=m.air,w=k.shape,lead=a===k.a;
 let foot=null,tip=0;
 if(o.run){
  // One knee leads the vault. The trailing heel stays up and behind.
  foot=lead?[a*.151,-.513,-.293]:[a*.204,-.428,.394];
  tip=lead?-.292:-1.357
 }else if(o.inline){
  if(o.wild){
   foot=lead?[a*.146,-.309,-.903]:[a*.131,-.297,.843];
   tip=lead?.33:-1.196
  }else{
   foot=lead?[a*.248,-.286,-.073]:[a*.181,-.449,-.423];
   tip=lead?-.378:.211
  }
 }
 if(foot){
  C=mixPoint(C,foot,w);
  angle=mix(angle,tip,w)
 }
 return {C,angle}
}
function airArms(m,o,p,a,hand,elbow){
 if(m.air.cue)return coastTrickGrip(m,o,a,hand,elbow);
 const k=m.air,{shape:w,open,push}=k,lead=a===k.a,g=m.gear;
 let target=null,bend=[a*.709,-.262,.719],weight=w;
 if(o.run){
  target=lead?[a*.128,.637,-.388]:[a*.214,.496,-.381];
  bend=[a*.94,.013,.071];
  hand=mixPoint(hand,[.81*a,.423+.274*a*k.a,-.275],open*.784)
 }else if(o.inline){
  if(o.wild){
   target=[.914*a,lead?.491:.729,lead?-.296:.137];
   bend=[a*.316,-.604,.53]
  }else if(lead&&g[a]){
   weight=step(.035,.39,k.u)*step(.93,.593,k.u)*(1-k.back);
   // Grab the outside of the raised cuff, never the spinning wheels.
   const c=g[a].C;
   target=mount(g.hip,c[0]+.117*a,c[1]+.089,c[2]-.021);
   bend=[a*1.167,-.185,.122]
  }else target=[a*.632,.714,-.356];
  hand=mixPoint(hand,[a*.856,.461,.162],open*.647)
 }else if(o.skate){
  target=[a*(lead?.761:.931),lead?.841:.488,lead?-.349:.157];
  hand=mixPoint(hand,[.551*a,.178,-.167],push*.716)
 }else if(o.snow||o.surf){
  if(lead&&g.deck){
   const z=-a*(o.surf?.702:.673);
   const x=o.surf?-foilWidth(z/1.109)-.041:-.216;
   const y=o.surf?.134+waveRocker(z/1.109):.143;
   target=mount(g.deck,x,y,z);
   g.railGrip={a,x,y,z};
   weight=k.grab;
   // Swing around the bent knee on the way to the rail and back.
   // The blend reaches the measured grip exactly at full extension.
   hand[0]+=a*.412*weight;
   hand[1]+=.226*weight;
   bend=[a*1.437,.211,.241]
  }else target=[a*.794,.921,.059]
 }
 if(target){
  hand=mixPoint(hand,target,weight);
  elbow=mixPoint(elbow,bend,weight)
 }
 return {hand,elbow}
}

// A street deck rolls a kickflip. A longer deck spins flat, wheels down.
// The feet follow the original deck only through the pop and the catch.
// Keep the long wheelbase out of the rotation so the board stays rigid.
function freeDeck(g,bank,len){
 const k=g.air,{a,u,back,push,force}=k;
 const long=len>1;
 const spin=spinArc(u,.148,.717,.19,.241);
 const turn=mix(spin,spin>.41?1:0,back);
 const loose=step(.101,.254,u)*step(.757,.571,u)*force;
 const float=max(loose,sin(PI*turn));
 // The takeoff frame has already lifted the nose. Add a short tail
 // pop, then let the front toe extend as soon as it leaves the tape.
 const pitch=(long?.123:.135)*push-.094*float;
 const tail=.41*len;
 M=transform(0,0,tail,pitch,0,0);
 M=transform(0,0,-tail);
 const support=jointFrame(M,0,.167,0,0,0,bank);
 const flick=step(.065,.191,u)*step(.493,.229,u)*force;
 const scoop=step(.13,.264,u)*step(.621,.297,u)*force;
 const lead=(long?.116:.201)*a;
 g.freeFeet=signs.map(j=>{
  const front=j>0;
  const up=(front?.126:.139)*float+(long?0:.057*float*(1-float))+(front?.063*flick:.097*scoop);
  const side=long?(front?.112:-.186)*scoop*a:front?-lead*flick:.081*scoop*a;
  const z=-j*(long?.344:.295)+(front?-.136*flick:.086*push-.044*float);
  const shoe=jointFrame(support,side,up+.163,z,-(front?.302:.22)*float,
     bindingYaw(j,0)+(front?-.182*flick:.153*scoop)*a,front?-.126*flick*a:.079*scoop*a);
  return shoe
 });
 M=transform(.044*float*a,.155-(long?.108:.174)*float,.082*float,
    (long?.087:.109)*float,long?a*(k.late?PI:TAU)*turn:0,long?0:a*TAU*turn);
 M=transform(0,-.155,0);
 // A half-turn swaps the deck's edges. Keep the soles and deck on
 // the same bank as the wheels turn back into the landing line.
 return long&&k.late?cos(PI*turn):1
}
