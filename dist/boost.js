'use strict';
// Build one boost through moves and coins. A pickup grants an extra full
// boost and keeps the progress already earned, even during a sprint.
const boostCost=50,boostSeconds=3,boostGain=.25;
function chargeBoost(n){
 if(mode!=='play'||line.surge>0||line.charge>=boostCost)return;
 line.charge=min(boostCost,line.charge+n);
 if(line.charge===boostCost)audio.fx('charged')
}
function bankBoost(){
 if(line.reserve===boostCost){
  score+=15;notifyGame('+15 COINS')
 }else{
  line.reserve=line.charge;line.charge=boostCost;
  notifyGame(line.reserve===boostCost?'2 BOOSTS READY':line.surge?'BOOST BANKED':'BOOST READY')
 }
 audio.fx('boostCell')
}
function takeCoin(){
 score+=(line.flow?2:1)+(line.surge>0?1:0);
 line.trialScore++;
 chargeBoost(1)
}
function fireBoost(){
 if(mode!=='play'||line.charge!==boostCost||line.surge>0)return;
 line.charge=line.reserve;line.reserve=0;line.surge=boostSeconds;
 line.stream.length=0;
 audio.fx('surge')
}
function cutBoost(){
 if(!line.surge)return;
 line.surge=0;line.stream.length=0;
 audio.fx('cancelSurge')
}
// Integrate the cubic ease rather than adding a distance per rendered
// frame. Input windows, launch trajectories and contacts use this same dt.
function boostIntegral(t){
 function ramp(x,width){
  if(x<=0)return 0;
  if(x>=width)return x-.5*width;
  const u=x/width;
  return width*u*u*u*(1-.5*u)
 }
 return ramp(t,.29)-ramp(t-(boostSeconds-.48),.48)
}
function boostStep(dt){
 if(!line.surge){
  line.thrust=damp(line.thrust,0,14,dt);
  if(line.thrust<.001)line.thrust=0;
  return dt
 }
 const a=boostSeconds-line.surge;
 line.surge=max(0,line.surge-dt);
 const b=boostSeconds-line.surge;
 line.thrust=step(0,.29,b)*step(boostSeconds,boostSeconds-.48,b);
 if(line.surge<1e-8){line.surge=0;line.thrust=0;line.stream.length=0}
 return dt+boostGain*(boostIntegral(b)-boostIntegral(a))
}
// Width in radians, camera travel in metres and response to thrust.
// A propeller or a carving edge takes longer to load than a race engine.
const boostViews=[
 [.086,.213,-.11], // run
 [.108,.224,-.49], // wingsuit
 [.093,.274,-.32], // snowboard
 [.107,.345, .24], // jet ski
 [.087,.242, .02], // skateboard
 [.072,.176,-.56], // sea scooter
 [.110,.356, .44], // kart
 [.082,.216,-.14], // inline
 [.101,.349, .31], // ATV
 [.091,.265,-.39], // surf
 [.095,.274, .17], // BMX
 [.088,.246,-.06], // road bike
 [.102,.321, .07], // airboat
 [.074,.193,-.34], // kayak
 [.081,.231,-.23], // raft
 [.099,.282,-.57], // land yacht
 [.109,.344, .39], // motocross
 [.103,.220,-.52], // hang glider
 [.096,.293, .05], // downhill bike
 [.105,.344, .21], // snowmobile
 [.079,.197,-.27], // ice skates
 [.093,.256,-.08]  // longboard
];
function boostCamera(sec,slope,portrait){
 const t=line.thrust;
 if(!t)return;
 let [width,back,response]=boostViews[scorePart(sec)];
 const edge=sec.u<sec.end?sec.start:sec.finish;
 const cross=edge?step(.72,-.72,abs(D-edge)/speedAt(edge)):0;
 if(cross){
  const other=boostViews[scorePart(section(D<edge?edge:edge-1))];
  width=mix(width,other[0],cross);back=mix(back,other[1],cross);
  response=mix(response,other[2],cross)
 }
 // The lens leads the pull. Both meet the same endpoints in either
 // direction, so easing out or rewinding needs no extra camera history.
 const ease=t*(1-t),gain=(1-.14*portrait)*(1-.13*line.boost);
 const drive=mix(response,.4,.8*t);
 const pull=back*gain*(t+ease*(drive-.1));
 cam.z+=pull;cam.y+=pull*(.40-slope);
 cam.fov+=width*gain*(t+ease*(drive+.1))
}
function boostMeter({edge,strip,k}){
 const active=line.surge>0,full=line.charge===boostCost,ready=full&&!active;
 const width=132,x=(edge-width/2)*k,y=strip*k;
 const press=ready?hit('boost','Activate three second speed boost',x,y,k*width,51*k):1;
 const touch=globalThis.navigator?.maxTouchPoints>0;
 const warm=0xffb442;
 const amount=active?line.surge/boostSeconds:line.charge/boostCost;
 at(x,y,22,0,0,0,()=>{
  const glow=ready?.5+.5*sin(time*6.78):0;
  const color=ready?hudInk:active?0xffdd8d:white;
  round(0,0,0,width,39,2,4,ready?fade(warm,0xffdf98,glow*.73):hudInk);
  boostMark(-47+glow,3,7,11.9+glow,ready);
  const status=active?(full?'NEXT READY':'BOOST +1'):
   ready&&line.reserve===boostCost?'2 BOOSTS':
   ready&&!touch?'SHIFT / GO':'BOOST';
  fitText(status,10,3,4,12,89,color,.062);
  round(0,-11,4,108,4,1,1.9,ready?0x784519:midInk);
  if(amount>.001)round(-54*(1-amount),-11,6,108*amount,4,1,1.9,ready?white:warm);
  const saved=(active?line.charge:line.reserve)/boostCost;
  if(saved>.001)round(-54*(1-saved),-16,6,108*saved,1.9,1,.89,ready?hudInk:warm)
 },k*press)
}
// Samples stay at fixed positions along the track so a turn leaves a curl
// behind the rider. The two streamers start at the active contact rig.
function traceBoost(o){
 const l=line,p=runner,v=l.stream;
 if(!l.surge)return;
 if(o.wild)return frontierBoostTrace();
 const last=v.at(-1);
 if(last&&D-last.s<.296)return;
 const r=p.ride,sea=o.surf?boreLevel(p.x,0)*o.surf:0;
 const bike=o.wild?.cycle?o.atv:0;
 const board=o.snow+o.skate+o.surf;
 const y=height(D)+.536+1.89*p.jump+1.04*o.air-.18*p.low+.065*o.atv-.16*bike
       -.15*(o.kart+o.jet)-.34*board-.27*o.inline+o.hop+sea+(l.kickY||0)+l.grind+l.lift*p.jump;
 const w=.196+.648*o.fly+.196*o.swim+.29*o.jet+.419*(o.atv-bike)+.34*o.kart-.081*board;
 const angle=o.snow?p.bearing:r.yaw;
 const rear=(.664*o.jet+.589*o.atv+.55*o.kart+.32*o.skate+.463*o.swim+.431*o.snow+.556*o.surf);
 v.push({x:p.x+rear*sin(angle),y,s:D,w,bank:r.bank*w*.39,rear:rear*cos(angle)});
 while(v.length>19||D-v[0].s>6.2)v.shift()
}
function boostWake(o){
 exhaustLight.power=0;
 const intensity=line.thrust;
 if(intensity<.002||mode==='shields'||mode==='over'||mode==='fall')return;
 if(o.wild)return frontierBoostWake(o);
 const oldLayer=layer,saved=occlusion;
 layer=2;
 const wet=o.swim>.5,cold=o.snow>.5||[9,10].includes(o.index);
 const light=wet?0xa3ffff:cold?0xf4f9ff:0xffde87,heat=wet?0x43c4ff:cold?0x588dff:0xff5c17;
 const v=line.stream,reach=clamp(cam.z-1.72,1.5,4.36);
 if(o.id===6)coastBoostWake(o);
 else if(!waterBoostWake(o))for(const a of signs){
  let prev=null,prior=0;
  for(let j=v.length-1;j>=0;j--){
   const q=v[j],z=D-q.s+q.rear,u=(z-q.rear)/(reach-q.rear);
   if(u>=1)break;
   const twist=sin(2.1*q.s+.9*a),splay=u*(.29+.123*twist)+.119*sin(PI*u);
   const point=[q.x+a*(q.w+splay),q.y-trackY-a*q.bank+u*(.233+.082*twist),z+.14];
   const size=(1-.96*u)*(.46+.65*step(0,.23,u))+.085;
   if(prev){
    const strength=(1-u)*intensity;
    occlusion=1-.34*strength;
    rod(prev,point,.16*prior,heat,size/prior,6,8.042);
    occlusion=1-.97*strength;
    rod(prev,point,.048*prior,light,size/prior,6,8.042);
    if(sin(3.112*q.s)>.13){
     occlusion=1-.74*strength;
     draw(gem,point[0]+a*size*(.095+.035*twist),point[1]+.114*twist,point[2],
           .025*size,.028*size,.21*size,light,8.04)
    }
   }
   prior=size;prev=point
  }
 }
 // Sparse wind shear at the outer edges. Each fleck is a closed 3D mesh,
 // depth-tested against the entire scene, never a screen-aligned streak.
 for(let i=0;i<57;i++){
  const a=i%2?1:-1,phase=mod(D/23+i*.61803399,1);
  const across=2.62+1.97*sin(.83*i)*sin(.83*i),z=-19+23*phase;
  const p=height(D-z)-trackY;
  const y=p+2.78+3.14*sin(17.213*i)+.55*o.air;
  const k=step(0,.24,phase)*step(.99,.71,phase)*intensity;
  if(!k)continue;
  occlusion=1-k*(i%5?.49:.79);
  const x=cam.x+a*across;
  at(x,y,z,tilt(D-z),0,0,()=>{
   draw(gem,0,0,0,.016+.012*k,.024,1.93+1.926*phase,i%5?light:heat,8.042)
  })
 }
 layer=oldLayer;occlusion=saved
}
