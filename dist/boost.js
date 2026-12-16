'use strict';
// Build one boost through moves and coins. A pickup grants an extra full
// boost and keeps the progress already earned, even during a sprint.
const boostCost=50,boostSeconds=3,boostGain=.25;
function chargeBoost(n){
 if(mode!=='play'||line.surge>0||line.charge>=boostCost)return;
 line.charge=min(boostCost,line.charge+n);
 if(line.charge===boostCost)audio.fx('charged')
}
const boostNotice={ready:'BOOST READY',pair:'2 BOOSTS READY',queued:'BOOST BANKED'};
function bankBoost(){
 if(line.reserve===boostCost){
  score+=15;notifyGame('+15 COINS')
 }else{
  line.reserve=line.charge;line.charge=boostCost;
  notifyGame(line.reserve===boostCost?boostNotice.pair:line.surge?boostNotice.queued:boostNotice.ready)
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
 // A quick activation can beat the pickup banner by almost two seconds.
 // Keep simultaneous coin awards and route notices on screen.
 if(noteTime>0&&Object.values(boostNotice).includes(note))noteTime=0;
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
  const status=active?(full?'NEXT READY':'+1 PER COIN'):
   ready&&line.reserve===boostCost?'2 BOOSTS':
   ready&&!touch?'SHIFT / GO':'BOOST';
  fitText(status,10,3,4,12,89,color,.062);
  round(0,-11,4,108,4,1,1.9,ready?0x784519:midInk);
  if(amount>.001)round(-54*(1-amount),-11,6,108*amount,4,1,1.9,ready?white:warm);
  const saved=(active?line.charge:line.reserve)/boostCost;
  if(saved>.001)round(-54*(1-saved),-16,6,108*saved,1.9,1,.89,ready?hudInk:warm)
 },k*press)
}
// Only the skateboard needs a separate path on Coast. Other rides
// already record footfalls, carving edges, propellers or wheel ruts.
function traceBoost(o){
 if(!line.surge)return;
 if(o.wild)return frontierBoostTrace();
 if(o.id!==4)return;
 const v=line.stream,last=v.at(-1);
 if(last&&D-last.s<.296)return;
 const r=runner.ride,yaw=r.yaw+.155*runner.low,truck=yaw+.204*r.steer;
 // Centre and half-axle in the course frame, including the countersteer.
 v.push({s:D,x:runner.x+.41*sin(yaw),rear:.41*cos(yaw),dx:.216*cos(truck),ds:.216*sin(truck)});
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
 if(o.id===6)coastBoostWake(o);
 else if(!waterBoostWake(o)){
  coastBoostWake(o);
  layer=oldLayer;occlusion=saved;
  return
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
