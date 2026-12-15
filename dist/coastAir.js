'use strict';
// A kerb hop has the same hang time as the ordinary jump. Its height is
// the ballistic rise under gravity for that interval. Each physical proxy
// follows the same profile, easing back out during the two transfers.
function jumpHeight(o,normal=1.97-.33*(o.fly+o.swim)){
 if(o.wild||o.studio||!o.kart)return normal;
 return mix(normal,.917,kartContact(o))
}
const coastLate={1:'KNIFE EDGE',3:'RAIL SLAP',5:'FIN SWEEP',6:'APEX CHECK',8:'CROSS UP'};

// Anticipation, rotation, sighting and correction overlap. Keep the
// angular velocity at the release frame when the player dives early.
function coastTechnique(k,o,t){
 const {u,force}=k,prone=o.id===1||o.id===5;
 const beat=(lo,inAt,outAt,hi)=>force*step(lo,inAt,u)*step(hi,outAt,u);
 const wind=beat(0,.126,.139,.394);
 const cast=beat(.024,.329,.391,.739);
 const hold=beat(.096,.387,.571,.873);
 const spot=beat(.391,.651,.714,.938);
 const settle=beat(.719,.866,.887,1);
 let roll=k.v,brake=0;
 if(t.abort){
  const v=t.returning,q=clamp((u-.029)/.873);
  const slope=min(1,q/.211,(1-q)/.283)/(.873*.753);
  const coast=v*(1-v)**2;
  roll+=coast*slope*t.abort.duration/(.865-t.from);
  brake=sin(PI*v)**2*step(.03,.27,u)
 }
 return {wind,cast,hold,spot,settle,prone,roll,brake}
}
function coastTrickFrame(p,o,k){
 const {a,late,ramp}=k;
 const {wind,cast,hold,spot,settle,roll,brake}=k.cue;
 const r=p.ride;
 let pitch,yaw,bank,pivot;
 if(o.id===1){
  // Drop one leading edge, let the shoulders pull the hips through
  // and open both arm wings early enough to stop the roll.
  const phase=roll+.026*sin(TAU*roll);
  pivot=1.551;
  bank=-a*(late?1.579*hold-.19*settle:TAU*phase);
  yaw=-a*(.138*wind-.126*spot);
  pitch=.092*wind-.145*hold+.064*spot-.053*brake
 }else if(o.id===5){
  // Initial resistance, followed by a tighter orbit as the propellers
  // pull the scooter across. A late call only sweeps the fins through.
  const phase=roll-.049*(1-cos(TAU*roll));
  pivot=1.609;
  bank=-a*(late?.868*hold-.103*settle:TAU*phase);
  yaw=-a*(.189*cast-.211*spot);
  pitch=-.157*wind+.198*hold-.09*spot-.093*brake
 }else if(o.id===3){
  // Unload the bow, send the stern out once and let the outside
  // sponson meet the water just before the hull comes level.
  pivot=.512+r.heave;
  pitch=.147*wind-.107*cast+.104*spot-.066*brake;
  yaw=-a*((late?.46:.917)*cast-.113*wind-.186*spot);
  bank=-a*((late?.529:.387)*hold+.221*spot+.172*settle-.074*wind-.106*brake)
 }else if(o.id===6){
  // The rigid rear axle lifts one tyre first. Correct the angle of
  // attack before turning the wheel back into line with the kerb.
  pivot=.351;
  pitch=.057*wind-.079*spot+.031*settle;
  yaw=-a*((late?.243:.329)*cast-.106*spot);
  bank=a*(.159*wind+.107*cast-.079*spot+.031*settle-.04*brake)
 }else{
  // Pull the machine across the jump, stay above the outside foot
  // and unwind the steering as the back wheels come underneath.
  pivot=.654;
  pitch=.104*wind-.162*hold+.062*settle-.118*brake;
  yaw=-a*((late?.577:ramp?.793:.675)*cast-.147*wind-.124*spot);
  bank=a*((late?.326:ramp?.664:.521)*hold-.082*spot-.115*brake)
 }
 pivot+=p.jump*jumpHeight(o);
 const grade=tilt(o.s);
 M=transform(p.x,0,0,grade,0,0);
 M=transform(0,pivot,0,pitch,yaw,0);
 M=transform(0,0,0,0,0,bank);
 M=transform(0,-pivot,0,-grade,0,0);
 M=transform(-p.x,0,0)
}
function coastTrickBody(m,o,k){
 const {a,cue}=k;
 const {wind,cast,hold,spot,settle,brake}=cue;
 const r=m.r;
 let rack;
 if(o.id===1){
  m.yaw*=1-.77*hold;
  m.pelvis+=a*(.061*cast-.086*spot);
  m.shoulder+=a*(.198*wind-.129*hold+.092*spot);
  m.roll=m.roll*(1-.663*hold)-a*(.239*wind-.167*spot);
  m.lean+=.077*wind-.182*hold+.066*spot;
  m.look=-a*(.383*wind-.289*spot);
  m.neckLift=.117*spot;
  return
 }
 if(o.id===5){
  m.yaw+=a*(-.189*wind+.124*spot);
  m.shoulder+=a*(-.211*cast+.139*spot);
  m.roll+=a*(.164*wind-.134*hold+.186*spot);
  m.lean+=.135*wind-.156*cast+.083*spot;
  m.look=-a*(.276*wind-.324*spot);
  m.neckLift=.108*spot;
  // Hold both grips on the actual DPV. The leading wrist pulls in
  // first. Straighten the scooter before the fins finish the kick.
  const pull=.71*cast+.402*spot,steer=cast-.546*spot;
  cue.arm={x:a*.021*steer,y:1.207-.123*pull,z:-.273-.196*pull,
   pitch:.129*cast,roll:-a*.118*steer,yaw:a*.091*steer};
  return
 }
 if(o.id===3){
  const brace=brake*(.417+.583*step(0,.341,m.duck));
  m.hips+=.142*wind+.124*cast+.089*brace-.017*spot;
  m.cycleBack=.097*brace;
  m.lean+=.163*brace;
  m.pelvis+=a*(.063*cast-.079*spot);
  m.roll+=a*(.173*hold+.152*spot-.079*settle);
  m.shoulder+=a*(.174*cast-.162*spot);
  m.lean-=.217*wind+.172*hold+.163*spot;
  rack=a*(.407*wind-.713*cast+.549*spot-.142*settle)
 }else if(o.id===6){
  // Let the wheel travel under the shoulders. Rolling the whole
  // torso again with the chassis would put a shoulder on the knee.
  const grip=step(0,.104,k.u)*step(1,.81,k.u)*(1-k.back);
  m.pelvis+=a*(.015*wind-.013*spot);
  m.roll=mix(m.roll,-.104*m.turn,grip)-a*(.081*wind+.068*cast-.073*spot);
  m.shoulder+=a*(.077*wind-.128*cast+.107*spot);
  m.lean+=.077*wind+.039*cast-.026*hold-.043*settle;
  rack=a*(.419*wind-.742*cast+.517*spot-.191*settle)
 }else{
  m.hips+=.061*wind+.049*hold-.037*settle;
  m.pelvis+=a*(.053*hold-.043*spot);
  m.roll-=a*(.139*wind+.237*hold-.061*spot);
  m.shoulder-=a*(.143*cast-.118*spot);
  m.lean-=.176*wind+.234*hold+.152*spot;
  rack=a*(.207*wind-.871*cast+.361*spot-.088*settle)
 }
 m.look=-a*(.182*wind-.268*hold-.359*spot);
 m.neckLift=.068*spot;
 // One pose-local steering value drives the tyre angles, steering
 // mechanism and both grip targets. The lane springs stay independent.
 m.r={...r,steer:clamp(r.steer*(1-.514*hold)+rack+.112*a*brake,-1,1)}
}
function coastTrickBoot(m,o,a,C,angle){
 const {cue:k,a:dir,late}=m.air;
 const {wind,cast,hold,spot,settle}=k;
 const side=dir*a;
 if(o.id===1){
  const pull=side*(.117*wind-.085*hold+.133*spot);
  C[0]+=a*(.064*cast+.039*spot);
  C[1]+=pull+.062*hold;
  C[2]-=.087*hold+.048*abs(pull);
 }else{
  // The thigh initiates a scissor. Its toe reverses last, just after
  // the opposite knee has started the recovery stroke.
  const reach=(late?.113:.061)*hold;
  const y=side*(.274*cast-.311*spot+.127*settle);
  const spread=.044*hold+.087*cast;
  C[0]+=a*spread;
  C[1]+=y-.043*hold;
  C[2]-=reach+.148*abs(y);
 }
 return {C,angle}
}
// The soles follow the solved shins. Once the knees straighten the
// existing foot stroke takes over, with a little lag at the blade tip.
function coastFinPitch(m,o,a,B,C,angle){
 const {u,back}=m.air;
 const foot=step(0,.273,u)*step(1,.71,u)*(1-back);
 const trim=o.id===5?.124+.107*sin(kickPhase(a)-.89):.219;
 return mix(angle,-PI-atan2(C[1]-B[1],C[2]-B[2])+trim,foot)
}
function coastTrickGrip(m,o,a,hand,elbow){
 const {a:dir,cue:k,force,u}=m.air,inside=a===dir;
 const {wind,hold,spot}=k;
 if(o.id===1){
  const tuck=inside?wind+.836*hold:spot;
  const catchUp=inside?spot:wind;
  const weight=step(0,.168,u)*step(.991,.799,u)*force;
  const target=[a*(.949-.172*tuck),.576-.273*tuck+.049*catchUp,-.185*tuck+.063*catchUp];
  hand=mixPoint(hand,target,weight);
  elbow=mixPoint(elbow,[a*.142,-.769,.481],weight)
 }else if(o.id===8){
  // Stay wide at the bend as the knee rises toward the lowered grip.
  const pressure=step(0,.173,u)*step(.976,.733,u)*force;
  elbow=mixPoint(elbow,[a*1.693,.168,.724],pressure)
 }
 return {hand,elbow}
}
