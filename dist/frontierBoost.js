'use strict';
// The intake, sheet and left/right contact frames live only on this
// draw's pose. Neither echoes nor a different frame can donate a mount.
const bikeOutlet=[.221,.845,.841],sledOutlet=[-.243,.462,1.142];
function frontierBoostPose(m,o){
 const i=o.index,k=line.thrust*step(.222,.021,o.cross);
 if(!k)return;
 // Unload the paddle and the seated leans over the takeoff arc.
 const release=i===3||i===4||i===5||i===9?.568:.277;
 const load=k*step(.496,.02,m.duck)*step(release,.009,m.leap)*(1-.37*abs(m.corner));
 o.boostGear=m.gear;
 m.gear.boost={k,load};
 if(!load)return;
 if(o.wild.cycle){
  // Rise out of the saddle on the short bike, settle in over the stem
  // on the drops. The torso rocks against the pedal under load.
  const bmx=i===0,road=i===1,moto=i===6;
  const push=moto?0:sin(crankAngle(i)),sway=(road?.046:bmx?.127:.089)*load*push;
  m.lean-=load*(road?.302:moto?.26:bmx?.243:.207);
  m.hips+=load*((road?-.017:bmx?.063:moto?.092:.042)-.021*push*push);
  m.shoulder+=sway;
  m.pelvis-=.427*sway;
  m.roll+=.719*sway;
  m.cycleBack+=load*(road?.036:moto?-.029:bmx?-.051:.027);
  m.neckLift+=.067*load
 }else if(i===3||i===4){
  const q=sin(m.r.stroke),reach=cos(m.r.stroke),drive=i===3?.136:.164;
  m.lean-=(drive+.048*reach)*load;
  m.shoulder+=.079*reach*load;
  m.roll+=.051*q*load;
  m.pelvis-=.022*q*load;
  m.neckLift=.059*load
 }else if(i===2){
  m.lean-=.218*load;
  m.cycleBack+=.006*load;
  m.shoulder-=.074*m.corner*load;
  m.hips-=.023*load
 }else if(i===5){
  m.pelvis-=.061*load;
  m.roll+=.129*load;
  m.lean-=.183*load;
  m.hips-=.016*load
 }else if(i===7){
  m.cycleBack=-.09*load;
  m.lean-=.116*load;
  m.hips+=.029*load;
  m.neckLift=.044*load
 }else if(i===9){
  m.lean-=.272*load;
  m.hips+=.085*load;
  m.cycleBack+=.034*load;
  m.neckLift=.053*load
 }else if(i===10){
  const push=sin(m.r.stroke)*load;
  m.lean-=.336*load;
  m.hips-=.073*load;
  m.shoulder-=.236*push;
  m.pelvis-=.046*push;
  m.roll+=.118*push;
  m.neckLift=.094*load
 }else{
  m.hips-=.21*load;
  m.lean-=.409*load;
  m.shoulder-=.347*load;
  m.neckLift=.173*load
 }
}
// Course-space samples are immutable. They can safely be shared with any
// number of rewind frames and are independent of the render frequency.
function frontierBoostTrace(){
 const v=line.stream,prev=v.at(-1);
 if(prev&&D-prev.s<.189)return;
 v.push({x:runner.x,s:D,yaw:runner.ride.yaw});
 while(v.length>29||D-v[0].s>6.1)v.shift()
}
function frontierBoostWake(o){
 const p=runner,r=p.ride,i=o.index,g=o.boostGear;
 const saveLayer=layer,hidden=occlusion;
 layer=2;
 const cold=i===9||i===10,wet=o.wild.water,hot=i===6;
 const t=line.thrust,grade=Math.tan(tilt(D)),reach=clamp(cam.z-1.22,2.06,5.21);
 // Speed reads even during a release or tuck. Flecks travel with the
 // grade, outside the pilot's sight line, through the actual weather.
 const mist=cold?0xe9f8ff:wet||i===7||i===1||i===11?0xd7f3ff:hot?0xffaf63:0xffeaba;
 const glow=hot?0xff6128:i===8?0xd0e875:cold?0x92dcff:i===0||i===5?0xffba59:0x72d7ff;
 for(let j=0;j<28+25*geomDetail;j++){
  const a=j%2?1:-1,u=mod(D/21+.618034*j,1);
  const depth=21*u-17,spread=2.619+1.227*(1+sin(1.72*j));
  const y=1.972+.797*o.fly+2.223*sin(17.173*j)-grade*depth;
  const size=t*step(0,.21,u)*step(1,.72,u);
  occlusion=1-size*(j%6?.526:.834);
  if(occlusion>.985)continue;
  at(cam.x+a*spread,y,depth,grade,-.029*sin(j*42),0,()=>{
   draw(gem,0,0,0,.014+.016*size,.024,1.384+u*2.417,j%6?mist:glow,8.042)
  })
 }
 if(g?.boost)emit(g.boost);
 occlusion=hidden;layer=saveLayer;

 function emit(h){
  const {k}=h,trail=line.stream;
  const planted=k*step(.084,.009,p.jump+o.hop+abs(line.kickY||0)+line.grind);
  const rig=g.pegs?.frame;
  const point=(f,x,y,z)=>pointInFrame(f,[x,y,z]);
  const water=(x,z)=>wet?waveY(x,D-z,time):0;
  const ice=i===10,board=i===11,kayak=i===3;
  const snow=i===9,fan=i===2,sail=i===5;
  const dense=.53+.47*geomDetail;
  // Move each piece of the wake onto the line occupied at emission.
  // Use heading as well as position, especially on the swept wing.
  function slip(d,tail){
   const at=D-d;
   let j=trail.length-1;
   while(j>=0&&trail[j].s>at)j--;
   if(j<0)j=0;
   const q=trail[j];
   if(!q)return 0;
   const next=trail[j+1],u=clamp((at-q.s)/max(.001,(next?.s??D)-q.s));
   return mix(q.x,next?.x??p.x,u)-p.x+tail*(mix(q.yaw,next?.yaw??r.yaw,u)-r.yaw)
  }
  function air(start,a,power,range,spread,rise,diameter,spin=0,axis=null){
   if(power<.018)return;
   const length=min(range,reach-start[2]);
   if(length<.08)return;
   let prev=start,width=diameter*.247,coil=start;
   const n=6+floor(6*geomDetail);
   for(let j=1;j<=n;j++){
    const u=j/n,d=length*u,angle=(i===7?2.71:1.79)*(D-d)+a*2.84;
    const size=(.24+step(0,.34,u))*(1-.979*u);
    const radius=spin*u*(2-u),drift=spread*(1-(1-u)**3);
    const aim=axis?d*(1-u)**3:0;
    const x=start[0]+slip(d,start[2])+a*(drift+radius*cos(angle))+(axis?aim*axis[0]:0);
    const y=start[1]+rise*u-grade*d+radius*sin(angle)+(axis?aim*(axis[1]+grade):0);
    const z=start[2]+d,here=[x,y,z];
    const opacity=power*(1-u*.853)*(.762+.208*cos(angle*1.43));
    const hue=sail?0x1294a2:mist;
    occlusion=1-opacity;
    rod(prev,here,width,hue,diameter*size/width,5,8.04);
    if(spin){
     const w=diameter*(3.02+u*10)*size;
     occlusion=1-opacity*.713;
     draw(softPuff,x,y,z,w,w,2.36*length/n,sail?0x137c98:glow,8.32);
     if(i===7||fan){
      const curl=radius*2.289;
      const next=[x-a*curl*cos(angle),y-curl*sin(angle),z];
      occlusion=1-opacity*.638;
      rod(coil,next,.027*size,mist,.794,5,8.04);
      coil=next
     }
    }
    width=diameter*size;prev=here
   }
  }
  // Ballistic spray, sediment and wheel spray share one sampling rule.
  // The age sequence advances by distance. Each shard keeps its size,
  // colour and exit velocity as it moves down the arc.
  function throwOff(start,a,power,n,length,spread,lift,radius,kind){
   if(power<.021)return;
   const dmax=min(length,reach-start[2]);
   if(dmax<.042)return;
   const fluid=kind===1,frozen=kind===2,stone=kind===3,leaf=kind===4,salt=kind===5;
   const pace=D/length;
   for(let j=0;j<n*dense;j++){
    const tick=pace+j*.618034+.293*a,u=mod(tick,1),key=j+floor(tick)*3.406+a*16.17;
    const s=.5+.5*sin(3.754*key),q=.5+.5*cos(2.351*key);
    const d=dmax*u,z=start[2]+d;
    const x=start[0]+slip(d,start[2])+a*spread*u*(.28+.72*s);
    const up=lift*(.29+.71*q);
    const y=-z*grade+water(x,z)+.043+up*u*(2.29-2*u)+.028*sin(8*key);
    const size=radius*(.53+.71*s)*(.69+.32*u);
    const fog=j%4===0&&!ice;
    const alpha=power*step(0,.087,u)*step(1,.619,u);
    if(alpha<.013)continue;
    occlusion=1-alpha*(fog?.579:.916);
    const hue=fluid?(q>.518?0xeaffff:0x8dcdeb):frozen?(q>.523?0xfffcff:0x92c5ec):
      leaf?(s>.49?0xd79e37:0x85923f):stone?(q>.57?0x392b2b:0x7e5041):salt?(q>.544?0x9cbfc5:0xf8eacb):0xbd9564;
    if(fog){
     const w=size*(5.3+u*4.18);
     draw(softPuff,x,y,z,w,w*.83,w*1.43,fluid?0xc0ebfa:frozen?0xeaf6ff:leaf?0xbb946a:stone?0x95847b:hue,8.32)
    }else{
     const rain=fluid||frozen;
     at(x,y,z,rain?grade-(2.29-4*u)*up/dmax:key+4*u,rain?a*spread*s/dmax:key*4-11*u,key,()=>{
      draw(gem,0,0,0,size,leaf?size*.279:size,rain?size*(1.74+u*1.24):leaf?size*2.24:size*1.29,
        hue,rain?j%5?1.805:8.043:salt?3.84:3.48)
     })
    }
   }
  }
  if(i===7){
   // Keep each tip attached through changes in sweep and airframe roll.
   for(const a of signs)air(point(h[a],a*2.613,0,.51),a,k,5.46,.145,-.14,.053,.116);
   return
  }
  if(wet){
   if(fan){
    // A fast spinning propeller exposes a short moving sector of each
    // blade tip. Mist curls aft through the gap between the rudders.
    for(let j=0;j<3;j++){
     let prev;
     for(let n=0;n<=6;n++){
      const t=h.spin+j*TAU/3-n*.215;
      const next=point(h.fan,-.618*sin(t),.618*cos(t),-.028);
      occlusion=1-k*.73*(1-n/7);
      if(prev)rod(prev,next,.057,0xffae32,.86,5,8.041);
      prev=next
     }
    }
    for(const a of signs){
     air(point(h.fan,a*.547,-.197,.061),a,k*.718,3.79,.515,-.253,.071,.142,axisOf(h.fan,2))
    }
   }
   for(const a of signs){
    const hull=point(rig,a*(kayak?.356:.805),.03,kayak?-.351:-.619);
    const press=planted*(.846-.147*a*r.bank);
    throwOff(hull,a,press,fan?36:29,5.24,kayak?.99:fan?1.81:1.503,kayak?.504:fan?1.68:1.187,.057,1);
    if(!fan){
     // A sheet peels off the chine as it leaves the water and breaks
     // up into droplets. No new spray is generated at the crest.
     const lift=k*step(.01,.18,p.jump)*step(.39,.208,p.airTime);
     if(lift>.001)for(let n=0;n<13*dense;n++){
      const f=mod(.618*n+time*3.62,1);
      const x=a*(kayak?.364:.803),z=.791*sin(5.622*n);
      const b=point(rig,x,0,z),w=.021+.02*f;
      occlusion=1-lift*(1-f)*.947;
      draw(gem,b[0]+.414*a*f,b[1]-.714*f-.587*f*f,b[2]+1.529*f,w,w*1.877,w,0x9dd7eb,1.805)
     }
     const blade=point(g.bars.frame,a*1.354,0,0);
     const dig=step(.17,-.026,blade[1]+grade*blade[2]-water(blade[0],blade[2]));
     throwOff(blade,a,planted*dig,32,1.884,.713,.889,.037,1)
    }
   }
   return
  }
  if(sail){
   for(const a of signs)throwOff(point(rig,a*.919,.001,.59),a,planted,37,4.71,.818,.67,.052,5);
   // Two lengths of yarn tied to the leech show the sheet coming in.
   for(const u of [.411,.847]){
    const fixed=pointInFrame(h.sail,sailPanel(u,1));
    let prev=fixed;
    for(let j=1;j<=6;j++){
     const t=j/6,wave=28*time-6*t+u*9;
     const next=[fixed[0]+t*(.257+.097*sin(wave)),fixed[1]-.091*t+.043*t*cos(wave),fixed[2]+t*.91];
     occlusion=1-.968*k;
     rod(prev,next,.034,0xcb371d,.91,5,4.03);prev=next
    }
    air(fixed,1,k*.973,4.863,.583,-.115,.074,.088)
   }
   return
  }
  if(snow){
   const pipe=pointInFrame(rig,sledOutlet),axis=axisOf(rig,2);
   for(let j=0;j<12*dense;j++){
    const u=mod(time*4.36+.618034*j,1),s=.133+.64*u,z=1.641*u;
    const x=pipe[0]+z*axis[0]-.044*u+.075*sin(j*7.41)*u;
    const y=pipe[1]+z*axis[1]+.128*u*u;
    occlusion=1-k*(1-u)*.689;
    draw(softPuff,x,y,pipe[2]+z*axis[2],s,s,s*1.844,0xc9e2e8,8.32)
   }
  }
  if(hot){
   const tip=pointInFrame(rig,bikeOutlet);
   const surge=.64+.21*sin(59*time)+.14*cos(38*time);
   for(let j=0;j<3;j++){
    const z=(.491-.112*j)*k*(1+surge),size=.151-.034*j;
    const end=point(rig,.221+.032*surge,.845+.225*z,bikeOutlet[2]+z);
    occlusion=1-k*(.649+.131*j);
    rod(tip,end,size,j===0?0xff4610:j===1?0xffc839:0xfff7c8,.047,7,8.04)
   }
   for(let j=0;j<9;j++){
    const u=mod(time*6.49+j*.618,1);
    const x=.221+.068*u*sin(4.233*j),y=.845+u*(.13+.218*cos(7.496*j)),z=.866+u*1.579;
    const w=.206*(.36+u);
    const cloud=point(rig,.221,.845+.27*u,z);
    occlusion=1-k*.582*(1-u);
    draw(softPuff,...cloud,w,w,w*1.736,0xff7718,8.32);
    occlusion=1-k*.971*step(.09,.38,u)*step(1,.61,u);
    rod(point(rig,x,y,z),point(rig,x+.009,y+.031,z+.162),.024,0xff9523,.093,5,8.041)
   }
  }
  for(const a of signs){
   if(snow){
    const ski=point(h[a],a*.069,-.03,.201);
    throwOff(ski,a,planted,17,3.23,.725,.314,.042,2);
    throwOff(point(rig,a*.217,.043,1.091),a,planted,41,4.25,.886,1.564,.087,2)
   }else if(ice){
    if(!h[a])continue;
    const blade=point(h[a],0,-.119,.141);
    const weight=planted*step(.092,.01,blade[1]+grade*blade[2]);
    throwOff(blade,a,weight,31,3,.912,.614,.041,2);
    air(blade,a,weight,3.83,.108,.055,.032,.018)
   }else if(board){
    const truck=jointFrame(h.trucks,0,.084,.5494,0,r.steer*.204,0);
    const contact=point(truck,a*.231,-.079,0);
    throwOff(contact,a,planted*(.549+.451*skyState.wet),31,3.53,.847,.398,.04,skyState.wet>.27?1:0)
   }else{
    const print=point(rig,a*(hot?.045:.027),.017,hot?.714:i===1?.541:.59);
    if(hot)throwOff(print,a,planted,31,4.21,.964,1.377,.077,3);
    else if(i===8)throwOff(print,a,planted,25,4.32,.914,1.22,.078,4);
    else if(i===1)throwOff(print,a,planted*skyState.wet,21,3.21,.42,.611,.033,1);
    else throwOff(print,a,planted,18,3.31,.664,.738,.051,0)
   }
   if(!snow&&!hot){
    const shoulder=point(h.coat,a*.304,.552,.079);
    air(shoulder,a,k*.797,4.814,i===1?.268:.414,board?.016:-.031,.039,i===1?.083:.119)
   }
  }
 }
}
