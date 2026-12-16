'use strict';
// Only the live rider gets a set of thrust contacts. This short-lived
// reference stays on this frame's pose, never on an echo or a rewind save.
function coastBoostPose(m,p,o){
 if(o.studio||o.neutral||p.fall)return;
 if(o.id!==6)return coastDrivePose(m,p,o);
 const ride=o.kart;
 const contact=step(.62,.992,ride)*step(.58,.021,o.hop)*step(.49,.018,o.gather||0);
 if(contact<.001)return;
 const seconds=boostSeconds-line.surge,k=contact*line.thrust;
 const shove=step(.036,.19,seconds)*step(.641,.263,seconds);
 const load=k*(1+.234*shove)*step(.477,.024,m.duck)*step(.313,.026,m.leap);
 o.boostGear=m.gear;
 m.gear.boost={k,contact,load};
 if(!load)return;
 // Brace over the wheel. The pedals, wheel and seat keep the same mounts.
 m.lean-=.184*load;
 m.shoulder-=.038*m.r.steer*load;
 m.neckLift=.066*load
}
function coastBoostWake(o){
 const gear=o.boostGear;
 if(!gear?.boost)return;
 if(o.id===6){if(gear.kart)kartFlames(gear);return}
 if(o.id===1)wingMist(gear.boost);
 else if(o.id===2)shearSnow(gear);
 else pushWake(gear,o.id===7)
}

// Pressure pulses share the five attacks in the engine sound.
// The two outlets are also the sources of the warm local light.
const exhaustLight={power:0,left:[0,0,0],right:[0,0,0]};
const exhaustPlume=hullMesh([[0,0,0],[.015,.29,.28],[.151,.383,.369],
 [.278,.467,.452],[.471,.381,.418],[.652,.334,.275],[.81,.177,.213],[1,0,0]],12,2);
function kartFlames(g){
 const t=boostSeconds-line.surge;
 let pop=0;
 for(const strike of kartSpits){
  const d=t-strike;
  if(d>-.012&&d<.172)pop=max(pop,step(-.012,.008,d)*step(.172,.009,d))
 }
 const {k,contact}=g.boost;
 const power=clamp(k+contact*pop*.901*step(0,.075,line.surge));
 if(power<.006)return;
 exhaustLight.power=power*(.89+.516*pop+.089*cos(t*39.4));
 const m=M;
 M=g.kart;
 for(const a of signs){
  const tip=kartOutlet(a);
  exhaustLight[a<0?'left':'right']=pointInFrame(M,tip);
  const pulse=.077*sin(t*41+a*2.5)+.106*sin(t*23-a);
  const len=(.957+.458*pop+pulse)*(.52+.48*power);
  const dia=(.261+.079*pop+.043*pulse)*(.46+.54*power);
  // A blue root, hot core and separate shearing tongues. The hot gas
  // leaves parallel to the silencer, then curls into the moving air.
  at(...tip,-.139,.018*a,0,()=>{
   occlusion=1-.41*power;
   draw(softPuff,0,.008,.156,.476,.467,.669,0xff7829,8.32);
   for(let j=0;j<5;j++){
    const phase=21*t+2.05*a+j*2.44;
    const q=sin(phase),r=cos(1.479*phase);
    const angle=j===0?0:j===1?-.072:.092*r+.063*(j-3);
    const spread=j<2?.011*q:.114*q+.028*a;
    const size=j===0?.524:j===1?1:.392+.046*q;
    const l=j===0?.316:j===1?1:.681+.188*r;
    occlusion=1-power*(j===0?.952:j===1?.917:.694);
    at(0,0,-.008,half+angle,spread,.089*q,()=>{
     draw(exhaustPlume,0,0,0,dia*size,len*l,dia*size,
       j===0?0x6ad6ff:j===1?0xff8226:0xff510d,j===0?8.181:8.214)
    })
   }
   for(let j=0;j<6+6*geomDetail;j++){
    const u=mod(4.36*t+j*.618034+.381*a,1);
    const z=(.246+u*1.314)*len;
    const dx=(.061+u*.214)*sin(24.346*j+a),dy=(.067+.124*u)*cos(j*13.74)+.104*u*u;
    occlusion=1-.855*power*step(1,.473,u)*step(0,.249,u);
    draw(gem,dx,dy,z,.014,.014,.062+.127*u,j%3?0xffb32c:0xff6630,8.042)
   }
  })
 }
 M=m
}

// Give each sport its own impulse without retiming a planted leg.
function coastDrivePose(m,p,o){
 const id=o.id,run=id===0,wing=id===1,snow=id===2;
 // Use posture's normalized transfer distances. Let the hands and feet
 // finish the catch before the new stance takes over.
 const entry=run?step(-8,-16,o.a)*step(0,max(3.1,.26*speed),section(D).u):
  wing?step(14,24,o.a)*step(-19,-27,o.b):
  snow?step(0,8,o.b)*step(-12,-21,o.c):
  id===7?step(5,13,o.street)*step(-9,-17,o.end):0;
 const k=entry*line.thrust;
 if(k<.001)return;
 const t=boostSeconds-line.surge;
 const peak=run?.183:wing?.422:snow?.332:.264;
 const strike=step(.026,peak,t)*step(peak+.482,peak,t);
 const off=abs(line.kickY||0)+line.grind;
 const planted=step(.087,.009,p.jump+off);
 o.boostGear=m.gear;
 m.gear.boost={k:wing?k:k*planted,strike,feet:run||id===7,plane:run?m.base-m.jump-o.hop:0};
 const open=wing?step(.136,.759,line.surge):1;
 const brace=snow?(1-m.duck)*step(.743,.016,m.leap):step(.629,.024,m.duck)*step(.387,.014,m.leap);
 const load=m.coastDrive=k*open*brace*
  step(.44,.026,off)*(1-.646*m.effort)*(1+.287*strike);
 if(!load)return;
 if(run){
  const press=.5+.5*cos(p.stride*2-1.38);
  // The knees already compress on landing. Recover the sprint lean
  // as the planted leg straightens, keeping the chest off the thigh.
  const land=step(.011,.19,m.compressed);
  m.hips-=load*(.019+.018*press)*(1-land);
  m.lean-=load*(.142+.041*press)*(1-.63*land);
  m.shoulder-=.109*load*m.swing;
  m.neckLift=.072*load
 }else if(wing){
  // Flatten from the sternum. Arms and cloth share the same wrists.
  m.lean-=.149*load;
  m.roll-=.086*load*m.turn;
  m.neckLift=.047*load
 }else if(snow){
  const compress=load*(.787+.287*m.pressure+.13*strike);
  m.hips-=.126*compress;
  m.lean-=.226*compress;
  m.shoulder-=.211*compress;
  m.roll-=.087*m.edge*compress;
  m.neckLift=.075*load
 }else{
  const push=sin(m.r.stroke);
  m.hips-=load*(.046+.023*push*push);
  m.lean-=load*(.209+.046*push*push);
  m.roll+=.078*load*push;
  m.shoulder+=.114*load*cos(m.r.stroke);
  m.neckLift=(m.neckLift||0)+.093*load
 }
}
function coastDriveArms(m,o,a,hand,elbow){
 const w=m.coastDrive;
 if(o.id===0){
  const front=step(.243,-.363,hand[2]);
  hand[0]+=a*w*(.057-.078*front+.375*m.slide);
  hand[1]+=w*(.146*front-.037);
  hand[2]+=w*(.081-.126*front);
  elbow[0]+=.056*w*a
 }else if(o.id===1){
  // Sweep the tips aft without shortening the sewn trailing edge.
  hand[0]-=a*.167*w;
  hand[1]-=w*(.336+.055*a*m.turn);
  hand[2]+=.054*w;
  elbow[0]+=.218*a*w
 }else if(o.id===2){
  // Let the outside arm open on edge. Keep the trailing glove beside
  // the hip, so releasing a boost doesn't swing it through the pack.
  const tuck=clamp(w*(.837-.397*abs(m.edge)));
  hand[0]=mix(hand[0],a*(a>0?.531:.489),tuck);
  hand[1]=mix(hand[1],a>0?.156:.238,tuck);
  hand[2]=mix(hand[2],a>0?-.334:.092,tuck);
  elbow[0]+=.232*w*a
 }else{
  // The skating arm recovers behind the hip while its opposite drives.
  const front=step(.147,-.426,hand[2]);
  // Leave room for the knee until the arm has cleared the hip.
  const width=clamp(w);
  hand[0]+=a*width*(2-width)*(.101+.045*front);
  hand[1]+=w*(.064+.085*front);
  hand[2]+=w*(.151-.195*front);
  elbow[0]+=.078*w*a
 }
}

// Walk fixed stations on the actual contact path. Never connect across
// a jump, an old take, or a different vehicle. Geometry has a bounded
// cost even if a previous frame spanned several metres.
function coastWakePath(path,key,spacing,margin,emit){
 let j=path.length-1;
 const at=i=>key?path[i]?.[key]:path[i],tip=at(j);
 if(!tip)return;
 const reach=min(5.7,cam.z-margin-(D-tip.s));
 if(reach<.35)return;
 const first=floor(tip.s/spacing);
 for(let i=first;i>first-34;i--){
  const s=i*spacing,d=tip.s-s;
  if(d>=reach)break;
  while(j>0&&at(j-1)?.s>s)j--;
  const b=at(j),c=at(j-1);
  if(!c||!b||s<c.s||b.s<=c.s||b.s-c.s>max(1.67,speed*.101))break;
  const t=(s-c.s)/(b.s-c.s),fade=step(reach,.607*reach,d);
  emit(c,b,t,mix(c.x,b.x,t),D-s,d,i,fade)
 }
}
// The ram-air suit already records the seam at each wrist. Lift rolls
// opposite ways off these two tips, with droplets separating in the curl.
function wingMist(h){
 for(const a of signs){
  const side=a<0?'left':'right',tip=vortices.at(-1)?.[side];
  if(!tip||tip.t!==time)continue;
  let prev=[tip.x,tip.y-trackY,D-tip.s],size=.081;
  coastWakePath(vortices,side,.216,1.34,(c,b,t,x,z,d,i,fade)=>{
   const r=d*(.057+.026*h.strike);
   const phase=d*2.79+1.87*mix(c.t,b.t,t);
   const y=mix(c.y,b.y,t)-trackY;
   const curl=[x+a*r*(1.538+cos(phase)),y+r*(sin(phase)-.47),z];
   const w=.083+.193*step(0,1.8,d)+.049*sin(2.78*d);
   const k=h.k*fade;
   if(d>.012){
    occlusion=1-.869*k;
    rod(prev,curl,size,0xc8e5f4,w/size,7,8.32);
    // A narrow sunlit rim appears only on the outside of each roll.
    occlusion=1-k*(.41+.28*cos(phase));
    rod(prev,curl,.033,0xefffff,1.13,6,8.042);
    size=w;prev=curl
   }
   const f=.5+.5*sin(i*11.56+a);
   occlusion=1-.785*k*step(.06,.88,d);
   draw(fleck,curl[0]+a*r*f,curl[1]-.074*d*f,z,.171+r,.149+r,.57+.131*d,0xc1dcea,8.31)
  })
 }
}
// Use the same centre, width and edge pressure as the physical groove.
// A hard heel-side cut throws a sheet across the outside of the turn.
function shearSnow(g){
 const h=g.boost,last=tracks.at(-1);
 if(!h.k||!g.deck||g.binding<.99||!last||last.k!==2||last.sled||D-last.s>.92)return;
 coastWakePath(tracks,null,.219,1.29,(c,b,t,x,z,d,i,fade)=>{
  if(c.k!==2||b.k!==2)return;
  const edge=mix(c.edge,b.edge,t),slide=mix(c.slide,b.slide,t);
  const edgeWidth=.51*(.238-.125*abs(edge)+.11*slide);
  const snow=height(D-z)-trackY;
  for(const a of signs){
   const cut=clamp(.5-a*edge),power=.29+cut*(.537+.684*slide)+.189*h.strike;
   const q=.5+.5*sin(i*47.63+a),v=.5+.5*cos(i*36.17-a*3);
   const k=h.k*fade*step(0,.28,d);
   const lip=x+.135*edge+a*edgeWidth;
   const side=lip+a*d*(.116+power*(.124+.176*v));
   const rise=max(.025,d*(power*(.356+.191*q)-.119*d));
   const deep=.14+.34*rise;
   occlusion=1-.816*k*clamp(.56+power);
   draw(fleck,side,snow+.076+.466*rise,z,.233+.221*d,deep+rise,.536+.216*d,0xd3e8fd,8.31);
   occlusion=1-.786*k;
   draw(fleck,side+a*.057*d,snow+.087+rise,z,deep,.157+.292*rise,.494+.237*d,0xf7fcff,8.32);
   if(v>.26){
    occlusion=1-k*(.592+.387*q);
    draw(gem,side+a*(q-.28)*.21*d,snow+.095+rise*(.52+v),z,.027+.027*q,.032,.103+.086*v,0xedffff,8.042)
   }
  }
 })
}
// Find the bottom of a banked wheel or the rounded tread in the track
// frame. Contact transfers from heel to toe before the ankle lifts.
function drivePrint(g,a,skate){
 const sole=g.boost[a],up=axisOf(g.track,1);
 const vertical=dot3(up,axisOf(sole,1)),pitch=dot3(up,axisOf(sole,2));
 let x=0,y,z,push;
 if(skate){
  // Project the wheel radius into the plane of the canted axle.
  const lateral=dot3(up,axisOf(sole,0));
  const radius=.047/max(.001,Math.hypot(vertical,pitch));
  x=-.028*clamp(lateral*57,-1,1);
  y=-.173-radius*vertical;
  z=mix(.108,-.183,step(.002,.032,pitch))-radius*pitch;
  push=step(.038,.396,abs(lateral))
 }else{
  // Pick the supporting arc of the same outsole used by soleRise().
  const r=sqrt(pitch*pitch+.000061),lean=-pitch/r;
  push=step(.026,.584,pitch);
  y=-.09;z=.154*lean-.056;
  if(.026*r>.01*vertical-.002*pitch){y=-.08;z=.18*lean-.058}
  if(.016*r>.027*vertical+.002*pitch){y=-.053;z=.196*lean-.056}
 }
 const pos=pointInFrame(sole,[x,y,z]);
 const gap=dot3(up,pos.map((v,i)=>v-g.track[4*i+3]))-g.boost.plane;
 return {s:D,x:pos[0],back:pos[2],pressure:step(.038,.009,gap)*g.boost.k,push}
}
function pushWake(g,skate){
 const h=g.boost,path=line.stream;
 if(!h[-1]||!h[1])return;
 const last=path.at(-1);
 if(mode==='play'&&line.surge&&(!last||D-last.s>.079)){
  path.push({s:D,[-1]:drivePrint(g,-1,skate),1:drivePrint(g,1,skate)});
  // Keep a bracketing pair even at 30 Hz on a fast later lap.
  while(path.length>43||path.length>2&&D-path[1].s>6.2)path.shift()
 }
 if(!h.k)return;
 const wet=step(.086,.398,skyState.wet||0);
 const tone=fade(0xffbe58,skate?0xd0faff:0xe9ffff,wet);
 const glint=fade(skate?0xffbf5d:0xffdf9a,0xd6ffff,wet);
 const grit=fade(0xecbd82,0xc8eded,wet);
 for(const a of signs){
  const pressure=path.at(-1)?.[a]?.pressure;
  if(skate&&pressure>.05){
   // The four bearing caps sit just outside the real wheel hubs.
   const m=M;
   M=h[a];occlusion=1-.856*pressure;
   for(let j=0;j<4;j++){
    const z=-.183+j*.097;
    rod([a*.048,-.173,z],[a*.052,-.173,z],.036,glint,1,8,8.042)
   }
   M=m
  }
  coastWakePath(path,a,skate?.211:.174,2.06,(c,b,t,x,z,d,i,fade)=>{
   const k=mix(c.pressure,b.pressure,t)*fade;
   if(k<.027)return;
   z+=mix(c.back,b.back,t);
   const push=mix(c.push,b.push,t),y=height(D-z)-trackY;
   const q=.5+.5*sin(i*13.7+a*1.4),v=.5+.5*cos(i*18.13-a);
   if(skate){
    // The sideways push strips water or loose road grit off the edge.
    const dx=d*(.06+(.089+.187*push)*q);
    const rise=max(.018,d*(.113+.231*v+.137*push-.091*d));
    const strength=k*(.58+.317*push);
    occlusion=1-strength;
    draw(gem,x+a*dx,y+.036+rise,z,.031,.034,.169+.232*v,tone,8.042);
    if(wet){
     occlusion=1-strength*wet;
     draw(fleck,x+a*dx*.6,y+.062+.484*rise,z,.169+.157*d,.141+rise,.539,0xb6deea,8.31)
    }
    if(wet<1){
     occlusion=1-strength*(1-wet);
     draw(gem,x+a*dx*.534,y+.029,z,.047,.021,.296,tone,8.042)
    }
   }else{
    // Ballast and rain kick out in short fans on alternating footfalls.
    const force=.706+.356*push+.136*h.strike;
    const dx=.047+d*(.121+.184*q)*force,rise=max(.031,d*(force*(.276+.394*v)-.137*d));
    const lift=y+.137+rise;
    occlusion=1-k*.729;
    draw(fleck,x+a*.714*dx,lift,z,.222+.146*d,.181+rise,.434+.088*d,grit,8.31);
    occlusion=1-k*.945;
    draw(gem,x+a*dx,lift+.113*q,z,.052,.045,.091+.176*q,tone,8.042);
    if(v>.45)draw(gem,x-a*.459*dx,lift+.107*v,z,.031,.033,.078+.19*v,glint,8.042)
   }
  })
 }
}
