'use strict';
// Local motion clips made for this rig. The phase starts at heel strike. Time
// is shared between opposite limbs so changes of pace never restart the gait.
const strideKeys=[
 // travel (z), heel rise, shoe pitch, upper-arm angle, elbow flexion
 [-.298,.019, .084,  .96,1.43],
 [-.083,.002,-.002,  .91,1.31],
 [ .174,.009,-.093,  .74,1.23],
 [ .383,.115,-.472,  .41,1.17],
 [ .541,.277,-.897,  .09,1.26],
 [ .579,.468,-1.19, -.28,1.39],
 [ .465,.585,-1.33, -.61,1.53],
 [ .245,.614,-1.36, -.85,1.69],
 [ .023,.556,-1.21, -.94,1.79],
 [-.153,.463,-.94,  -.84,1.89],
 [-.301,.352,-.581, -.641,1.9],
 [-.397,.242,-.31,  -.279,1.89],
 [-.437,.138,-.087,  .142,1.72],
 [-.407,.067, .072,  .621,1.55]
];
// Horizontal ankle travel, sole clearance, pitch and two arm angles.
// Pressure travels from the heel to the forefoot before the leg folds.
// The boot pivots around the loaded part of the actual outsole.
const sprintKeys=[
 [-.234,.003, .046, 1.11,1.322],
 [-.037,0,    .002, 1.016,1.249],
 [ .167,0,   -.112, .777,1.154],
 [ .369,0,   -.399, .376,1.132],
 [ .538,.009,-.766,-.027,1.238],
 [ .625,.074,-1.116,-.39,1.411],
 [ .609,.202,-1.327,-.68,1.608],
 [ .484,.32,-1.438,-.86,1.784],
 [ .287,.365,-1.39,-.904,1.941],
 [ .079,.326,-1.154,-.787,2.023],
 [-.106,.287,-.831,-.579,2.004],
 [-.258,.235,-.521,-.271,1.884],
 [-.356,.166,-.219, .096,1.754],
 [-.409,.098,-.013, .494,1.638],
 [-.418,.055, .083, .819,1.519],
 [-.371,.022, .09, 1.03,1.427]
].map(([z,gap,t,arm,forearm])=>[z,gap+soleRise(t)-shoeHeight,t,arm,forearm]);
function soleRise(t){
 const s=sin(t),c=cos(t),r=sqrt(s*s+.000061);
 return .0007+max(.09*c+.154*r-.056*s,.08*c+.18*r-.058*s,.053*c+.196*r-.056*s)
}
function sprintSample(u){
 return sampleKeys(sprintKeys,u*sprintKeys.length,true)
}

// Each leg sets down under the chest. The wheels roll through the
// outside edge, transfer to the inside edge, and return heel-first.
// Lateral and fore-aft ankle travel, wheel gap, heel pitch, heading,
// lean, and the three coordinates of the counter-swinging wrist.
const inlineKeys=[
 [.061,-.198,.006,    0,.022,-.081, .412,-.026, .267],
 [.098,-.184,0,     0, .026,-.108, .391,-.023, .22],
 [.121,-.148,0,     0, .041,-.11,  .406, .003, .126],
 [.151,-.103,0,     0, .063,-.079, .432,-.011,-.029],
 [.206,-.038,0,     0, .102,-.022, .438, .038,-.214],
 [.281, .038,0,     0, .139, .069, .398, .127,-.376],
 [.396, .119,0,     0, .176, .179, .289, .295,-.504],
 [.512, .192,0,     0, .216, .295, .206, .468,-.536],
 [.595, .233,.005, -.059,.239,.394, .182, .567,-.515],
 [.626, .269,.038, -.209,.25, .447, .169, .596,-.472],
 [.58,  .312,.101, -.347,.228,.412, .201, .52, -.468],
 [.491, .361,.152, -.396,.166,.346, .257, .363,-.471],
 [.32,  .305,.157, -.371,.089,.246, .314, .212,-.407],
 [.171, .159,.115, -.318,.042,.214, .371, .142,-.237],
 [.075,-.032,.057, -.115,.027,.052, .414, .071,-.033],
 [.048,-.159,.029, -.025,.021,-.03, .433, .009, .148]
];
function inlineStroke(m,o,k){
 const weight=m.glideHand=k*o.inline*(1-(o.gather||0));
 const u=m.glide=weight*step(.84,.026,m.duck)*step(.59,.085,m.leap);
 if(!u)return;
 const phase=m.r.stroke,q=sin(phase),c=cos(phase),beat=sin(phase*2);
 const load=u*(1-.648*m.effort);
 m.blades=[sampleKeys(inlineKeys,phase*16/TAU,true),sampleKeys(inlineKeys,8+phase*16/TAU,true)];
 m.lean-=load*(.284+.029*beat+m.skim*.79);
 m.hips-=load*(.034+.023*beat+.016*cos(phase*2));
 m.pelvis-=load*(.059*q+.043*c);
 m.roll+=load*(.121*q+.073*c);
 m.yaw+=load*(.085*q-.021*c);
 m.shoulder+=load*(.127*q+.196*c);
 m.neckLift=.097*load
}

// One asymmetric vault. The lead leg mirrors based on the last planted foot.
// Each row holds lead and trailing ankle (travel, lift, pitch), spine pitch and
// twist, then the path of each wrist in shoulder space.
const vaultKeys=[
 [-.29,.00,.08, .29,.13,-.31, .02, .00, .35,.23,.18, .35,.44,-.43],
 [-.23,.11,.06, .51,.12,-.59, .10, .09, .43,.29,.48, .36,.68,-.57],
 [-.26,.43,-.49,.71,.22,-.98,-.08, .21, .51,.22,.55, .45,.81,-.63],
 [-.20,.58,-.86,.68,.39,-1.2,-.24, .23, .61,.06,.33, .57,.87,-.56],
 [-.12,.60,-.91,.53,.49,-1.3,-.39, .13, .54,-.06,.16,.69,.77,-.52],
 [-.04,.56,-.93,.38,.57,-1.3,-.46,-.01, .47,-.05,.09,.81,.71,-.34],
 [-.13,.47,-.69,.28,.55,-1.2,-.39,-.18, .51,.04,-.16,.88,.64,-.04],
 [-.35,.33,-.31,.23,.47,-1.1,-.25,-.22, .68,.24,-.37,.75,.55,.27],
 [-.46,.21,-.03,.26,.36,-.86,-.09,-.14, .71,.38,-.19,.56,.42,.43],
 [-.31,.08,.08, .34,.35,-.61, .00,-.06, .55,.21,.08, .49,.28,-.05],
 [-.09,.00,.01, .13,.58,-1.2,-.10, .00, .39,.11,.23, .41,.61,-.35]
];
function strideSample(phase){
 // Periodic time warp has a continuous value and derivative at toe-off.
 const u=TAU*(phase-.092),rate=.27+.15*step(19,51,speed);
 const warp=rate*sin(u)/(TAU*(1+3.8*(1-cos(u))));
 return sampleKeys(strideKeys,mod(phase+warp,1)*strideKeys.length,true)
}
function mixPoint(a,b,t){return [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]}
// Convert the boot or grip mount to the current joint's unscaled coordinate frame.
function mount(frame,x,y,z){
 const p=i=>frame[i]*x+frame[i+1]*y+frame[i+2]*z+frame[i+3]-M[i+3];
 const u=p(0),v=p(4),w=p(8);
 return [M[0]*u+M[4]*v+M[8]*w,M[1]*u+M[5]*v+M[9]*w,M[2]*u+M[6]*v+M[10]*w]
}
// Analytic two-bone solve. The hint controls the plane of the knee or elbow.
// Reach is clamped just inside extension to prevent flips at the straight pose.
function bendJoint(a,b,hint,upper,lower){
 let x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
 const d=max(.00001,Math.hypot(x,y,z)),l=clamp(d,abs(upper-lower)+.002,upper+lower-.002);
 x/=d;y/=d;z/=d;
 if(l!==d){b[0]=a[0]+x*l;b[1]=a[1]+y*l;b[2]=a[2]+z*l}
 const dot=x*hint[0]+y*hint[1]+z*hint[2];
 const q=hint[0]-x*dot,r=hint[1]-y*dot,s=hint[2]-z*dot;
 const reach=(l*l+upper*upper-lower*lower)/(2*l);
 const h=sqrt(max(0,upper*upper-reach*reach))/max(.001,Math.hypot(q,r,s));
 return [a[0]+x*reach+q*h,a[1]+y*reach+r*h,a[2]+z*reach+s*h]
}
function cadence(){return 1.84+min(speed,38)*.028}
// Follow a tangent-continuous line between the lane centres. Keep the
// incoming velocity if the rider changes their mind halfway through a turn.
function steer(p,o,dt){
 const prior=p.x,prev=p.lineX;
 if(p.shift<1)p.shift=min(1,p.shift+dt/p.pace);
 const t=p.shift,v=p.startV*p.pace;
 p.lineX=mix(p.from,p.target*LANE,ease(t))+v*t*(1-t)**2;
 p.lineV=p.shift===1?0:(p.lineX-prev)/dt;
 // Shallow linked turns keep the edge working even on a straight run.
 const phase=elapsed*3.19+.34*sin(elapsed*1.62);
 p.x=p.lineX+.264*o.snow*sin(phase);
 const vx=(p.x-prior)/dt;
 p.roll=damp(p.roll,clamp(vx*.057,-1,1),13,dt);
 if(!o.snow){
  p.edge=p.bearing=p.pressure=p.snowV=0;
  return
 }
 const response=steeringSpeed(),slopeSpeed=response/cos(tilt(D));
 const contact=step(.26,0,o.hop+p.jump);
 const bend=roadBend(D);
 const arc=clamp(bend*response*response*.034,-.46,.46);
 const steer=clamp((vx-p.snowV)/dt*.018,-1,1);
 const load=clamp(steer+arc-.31*sin(phase),-1,1);
 p.snowV=vx;
 // Change edges before the tail comes round. Relax the edge in flight.
 p.edge=damp(p.edge,load*contact*(1-.21*p.low),18.4,dt);
 const target=-atan2(vx,slopeSpeed)-.091*p.edge;
 p.bearing=damp(p.bearing,target,contact?34:9,dt);
 p.pressure=damp(p.pressure,contact*clamp(.61*abs(p.edge)+.51*abs(vx)/12+.38*p.low+3.7*max(0,p.land)),21,dt)
}
// An escape at the last moment needs a tighter stride than an open lane.
function closeVehicle(p,pose){
 const dir=Math.sign(p.lineV),reach=.26*speed;
 let close=0;
 for(const h of hazards){
  if(h.hit||h.type||h.id!==pose.id||h.s>D+reach)continue;
  const side=(p.x-h.l*LANE)*dir;
  if(side<0||side>=LANE)continue;
  const z=obstacleS(h)-D;
  if(z+obstacleDepth(h)>0)close=max(close,step(reach,.1*speed,z)*step(LANE,1.48,side))
 }
 return close*dir
}
function poseTick(p,pose,dt){
 let runnerWeight=pose.run;
 const phase=p.stride,r=p.ride;
 // A manual dive mirrors the ascending half of the jump in game.js.
 // Remember where it started, including a release between render frames.
 if(!p.airTime||!p.crouch||line?.roll?.abort)r.diveAt=0;
 else if(p.airTime>r.jumpClock+dt*2.48+.00001){
  r.diveAt=p.airTime;r.diveFrom=r.jumpClock
 }
 // A solo jump can span a transfer. Remember the takeoff even if a
 // dive changes its clock or another jump starts on the landing tick.
 if(pose.wild){
  if(!p.airTime)r.takeoff=null;
  else if(!r.jumpClock||p.airTime<r.jumpClock){
   r.takeoff=pose.dt>=0&&!pose.cross?null:pose.dt-min(dt,p.airTime)
  }
 }
 r.jumpClock=p.airTime;
 // Down can reverse the collision parabola immediately. Continue the
 // visual vault from the current pose while the player descends.
 if(!pose.wild&&(pose.id===0||pose.id===7)){
  p.jointJump=p.crouch?max(p.jump,(p.jointJump||0)-4.56*dt):p.jump;
  p.vaultClock=p.crouch&&p.jointJump?min(p.airTime||.865,(p.vaultClock||0)+2.48*dt):p.airTime;
  // Finish the step smoothly even after the vehicle leaves the scene.
  const pass=p.shift<1?closeVehicle(p,pose):0;
  if(pass||abs(r.pass)+abs(r.passRate)>.00001)r.pass=coastSpring(r,'pass','passRate',pass,37,dt)
 }
 p.stride=mod(phase+dt*TAU*cadence()*runnerWeight*(1-.74*p.low)*(1-.91*p.jump),TAU);
 // Match the leading foot to mid-stance during the fully airborne part
 // of the clip. Release the phase on impact so the next stride carries on.
 if(p.airTime>.196&&runnerWeight>.97&&(!p.crouch||pose.wild||pose.id!==0||p.jump>.62))p.stride=.51+(p.lead<0?PI:0);
 if(!p.airTime&&p.age>.7&&runnerWeight>.96&&p.jump<.04&&p.low<.3&&pose.hop<.05&&
    floor((phase-.49)/PI)<floor((p.stride-.49)/PI))audio.fx('stride',phase>PI?1:0);
 p.cut=damp(p.cut,p.impulse,54,dt);
 p.impulse=damp(p.impulse,0,9,dt);
 p.bankVelocity+=dt*(157*(p.roll-p.bank)-16.9*p.bankVelocity);
 p.bank+=p.bankVelocity*dt;
 p.landVelocity+=dt*(-274*p.land-19.5*p.landVelocity);
 p.land+=p.landVelocity*dt;
 if(p.lastHop>0&&pose.hop===0&&pose.fly<.6)p.landVelocity=6.35;
 p.lastHop=pose.hop;
 p.chest=damp(p.chest,p.roll,7.4,dt)
}
// The cut starts a little before the crest, but the last push still
// needs the metal underfoot. A held slide must unload before takeoff.
function launchLoad(o){
 return !o.wild&&!o.studio&&o.a>-8&&o.a<17?step(-8,-3.94,o.a)*step(16,5,o.a):0
}
// Ease the crouch into its limit as the board comes up to meet the rider.
function boardKneeRoom(m,minHeight,weight){
 const start=minHeight+.074;
 if(m.hips<start)m.hips=mix(m.hips,start-.074*Math.tanh((start-m.hips)/.074),weight)
}
function rigPose(p,pose){
 const {fly,snow,jet,skate,hop,air,a,end,swim,kart,inline,atv}=pose;
 const board=snow+skate+(pose.surf||0),run=pose.run*p.age,duck=p.low*(1-.83*(pose.gather||0))*(1-launchLoad(pose));
 const easeReturn=!pose.wild&&!pose.studio&&p.crouch&&(pose.id===0||pose.id===7);
 const leap=easeReturn?max(p.jump,p.jointJump||0):p.jump;
 const r=p.ride,drive=jet+atv+kart,angle=ridingLine(r,pose),stroke=sin(r.stroke);
 const phase=p.stride/TAU,stepBeat=sin(p.stride),swing=cos(p.stride);
 const cycle=run&&!pose.wild&&!pose.studio&&!pose.neutral?sprintSample:strideSample;
 const feet=[cycle(phase+.5),cycle(phase)];
 const jumpPhase=airbornePhase(p),tuck=step(.01,.32,jumpPhase)*step(.963,.59,jumpPhase);
 const vaultPhase=easeReturn&&p.vaultClock&&pose.id===0?p.vaultClock/.865:jumpPhase;
 const vault=vaultPhase?sampleKeys(vaultKeys,vaultPhase*(vaultKeys.length-1),false):null;
 const soaring=run*step(0,.155,vaultPhase)*step(1,.827,vaultPhase)*(1-duck)*(easeReturn?step(0,.382,leap):1);
 const readyJump=step(0,.043,jumpPhase)*step(.115,.043,jumpPhase);
 const walking=run*(1-step(.01,.62,leap))*(1-duck)*(1-clamp(hop*1.3));
 const compressed=clamp(p.land,-.043,.209);
 const edge=p.edge*snow,bearing=p.bearing*snow,pressure=p.pressure*snow;
 const edgeLift=.015+.165*abs(sin(.573*edge));
 const turn=mix(mix(clamp(.53*p.roll+.57*p.bank+.12*p.cut,-1,1),r.bank,clamp(1-pose.run)),p.edge,snow);
 const weight=abs(turn),lift=.128*(step(0,-2,a)+step(-4,0,end));
 const skim=sin(2.67*time+.73)*.034*(1-leap);
 const carve=(.043*sin(3.5*time)+.69*turn)*board;
 const jump=p.jump*jumpHeight(pose);
 const slide=pose.run*duck*(1-leap);
 const crouch=duck*(.465+.22*(fly+swim)-.439*jet-.302*board-.443*kart-.437*atv-.278*inline)+.331*slide;
 const shock=r.shock;
 const bob=walking*(-.031*cos(p.stride*2-.84)-.028)+.013*sin(time*3.63)*(1-walking);
 const hips=1.015+bob+atv*(shock+.036-.024*r.load)-.56*kart-.164*inline+.048*inline*cos(2*r.stroke)-.249*board-.527*jet-.986*air-crouch
            -(.107*leap+.45*compressed+.068*weight)*(1-.88*slide)*(1-.83*drive)+.021*kart+.078*atv-.017*jet-.128*readyJump*(1-drive)
            -.063*skate*(.5+.5*cos(time*6.7)+r.load)-.074*pressure+.019*snow*sin(time*6.38)
            +jet*(r.heave-.028*r.impact+.057*r.load+.044*leap)+.036*atv*leap;
 const lean=-.119-.249*(1-p.age)-.225*walking-(.99-.68*(fly+swim)-.752*jet-.804*kart-.647*atv-.394*board-.622*inline)*duck+1.935*slide-.24*atv-1.23*fly-1.32*swim-.21*inline-.18*board-.231*jet
            -.123*kart-.066*jet-.091*r.load*(drive+skate)+jet*bowAngle(p)-.191*tuck*(1-fly-swim)*(1-run)*(1-.81*drive)+(vault?vault[6]*soaring:0)-.37*compressed-.064*weight-.15*readyJump*(1-drive)+skim;
 const twist=.096*swing*walking+.145*p.cut+.069*p.roll-.091*p.chest+(vault?vault[7]*p.lead*soaring:0);
 const yaw=1.59*skate+1.57*snow+.82*bearing+.085*(1-p.age)-.108*slide*p.lead+twist*(1-drive)+.1*tuck*(1-drive)+angle;
 const roll=-turn*(.165+.667*fly+.224*swim+.22*jet+.11*atv+.186*inline+.166*skate-.078*kart)-.041*swing*walking+.188*slide*p.lead-.198*edge+.54*jet*r.roll;
 const pelvis=inline*(-.102*stroke*(1-duck)+.108*turn)+.024*stepBeat*walking+weight*p.roll*.064*(1-drive)+.191*edge+
              jet*(.314*r.bank-.52*r.roll)+.097*atv*turn+.038*kart*turn+.168*skate*turn;
 const shoulder=-.267*inline*stroke-.79*board-.331*swing*walking-(.2*p.bank+.31*p.cut)*(1-drive-.76*air)+.187*slide*p.lead-.42*bearing+.14*edge-.148*r.steer*drive;
 const crash=p.fall||0;
 const base=lift+(.079+edgeLift)*snow+.209*skate+.412*jet+.13*inline+1.53*air+hop+jump;
 const m={r,swim,edge,bearing,pressure,edgeLift,inline,slide,shock,vault,soaring,feet,turn,carve,phase,jump,duck,walking,leap,board,run,lean,hips,roll,yaw,shoulder,pelvis,base,
         crash,tuck,jumpPhase,compressed,skim,stepBeat,swing,gear:{},stride:phase}
 m.air=m.gear.air=trickMotion(p,pose);
 coastPose(m,p,pose);
 if(!pose.wild&&pose.jet)m.lean-=.245*step(.58,.993,jet)*step(.016,.638,duck);
 if(!pose.wild&&pose.atv)m.lean-=.294*atv*step(.016,.651,duck);
 if(pose.gather){
  m.base+=pose.launch;
  if(pose.overJet)m.hips+=.189*pose.overJet*pose.gather;
  m.lean-=pose.gather*(.17+.094*(pose.overKart||0));
  m.shoulder+=.062*pose.gather;
 }
 if(p===runner&&line.catchAir&&!pose.studio){
  m.shoulder-=.25*line.catchAir*(1-drive);
  m.lean-=line.catchAir*.213*(1-drive);
  m.hips-=.081*line.catchAir*(1-drive)
 }
 if(pose.surf)surfRider(m,p,pose);
 if(!pose.wild&&p===runner&&line?.thrust){
  waterBoostPose(m,p,pose);
  coastBoostPose(m,p,pose)
 }
 if(pose.wild){
  m.ice=pose.inline;
  m.hips-=(pose.wild.cycle?.007:.067)*pose.atv;
  m.lean-=.19*pose.atv;
  m.hips+=.102*pose.kart;
  if(pose.wild.water&&pose.kart)m.hips+=r.heave;
  frontierRidePose(m,p,pose)
 }
 if(m.air)airBody(m,p,pose);
 if(pose.surf){
  // Follow the banking deck on a low cutback. Keep both knees over
  // the board until the rider rolls the shoulders into an aerial grab.
  const stay=pose.surf*(1-(m.air?.grab||0));
  const low=step(.68,.35,m.hips)*stay;
  boardKneeRoom(m,.51,stay);
  m.pelvis=mix(m.pelvis,-.674*sin((r.rail||0)+m.breaker.bank),.918*low);
  m.yaw=mix(m.yaw,r.yaw+1.381,.434*low)
 }
 if(skate){
  // A deep carve, boost and crouch can stack. Keep the pelvis over
  // the trucks as the knees fold, then extend through the pop so the
  // front shin doesn't follow the nose down through the deck.
  const k=m.air,weight=skate*(1-(m.transfer||0));
  const rise=step(.041,.46,leap);
  const pop=k?step(0,.112,k.u)*step(.48,.222,k.u)*k.force:0;
  const balance=mix(step(.682,.391,m.hips),1,rise)*weight;
  const low=.51+.14*rise+.136*pop;
  boardKneeRoom(m,low,weight);
  m.pelvis*=1-.55*balance;
  m.roll*=1-.55*balance;
  if(k)m.pelvis-=k.a*.109*step(.031,.159,k.u)*step(.61,.247,k.u)*k.force*weight
 }
 if(!pose.wild&&(jet||atv)){
  // Crouch away from the bars instead of folding the shoulders into
  // the grips. Follow the vehicle's jump and steering from the saddle.
  const fit=m.saddle=jet?jetContact(pose):quadContact(pose);
  m.cycleYaw=r.yaw*fit;
  m.cyclePitch=(jet?bowAngle(p):.197*leap*cos(jumpPhase*PI))*fit;
  if(jet)m.lean-=m.cyclePitch;
  const bank=jet?jetBank(r):.062*r.bank;
  const low=step(.478,1.025,-m.lean)*fit;
  if(m.lean<-.945)m.lean+=fit*(-.945-.08*Math.tanh((-.945-m.lean)/.08)-m.lean);
  m.cycleBack=(m.cycleBack||0)+.228*low;
  m.pelvis=mix(m.pelvis,jet?-.855*bank:.017*m.turn,.594*low);
  // Resolve the seat along its banked normal. The rear of the ski
  // rises under the rider as they shift back into a tuck.
  const seat=jet?.918+.112*m.cycleBack:1.109;
  const cushion=jet?r.heave:m.shock;
  const floor=cushion+(seat+sin(bank)*m.pelvis)/cos(bank);
  m.hips+=fit*max(0,floor-(m.base+m.hips-jump));
  m.roll=mix(m.roll,bank,.705*low);
  m.spine=(m.spine||0)+(.117*r.bank+.108*p.chest)*.5*low;
  m.shoulder*=1-.84*low;
  m.neckLift=(m.neckLift||0)+.13*low
 }
 if(!pose.wild&&pose.kart){
  // Settle into the bucket. Keep the hips on its centreline as the
  // chassis swings out, and let the shoulder turn follow the wheel
  // without stacking the full standing lean on top of the seated one.
  const fit=kartContact(pose);
  m.pelvis=mix(m.pelvis,.061*sin(r.yaw),fit);
  m.cycleBack=(.061*cos(r.yaw)-.052)*fit;
  m.hips+=.68*fit*max(0,.474-m.hips);
  m.spine=(m.spine||0)+fit*(.108*p.chest+.117*r.bank-.31*m.roll);
  m.shoulder*=1-.19*fit;
  if(m.lean<-.369)m.lean=mix(m.lean,-.369-.155*Math.tanh((-.369-m.lean)/.155),fit)
 }
 if(pose.neutral)Object.assign(m,{base:0,hips:shoeHeight+1.004,lean:0,roll:0,yaw:0,pelvis:0,shoulder:0,walking:0,stepBeat:0,turn:0});
 return m
}
// Weight follows the line in three phases. A runner drives off the outside
// leg, crosses over it and brakes on the leading foot. Mounted riders let
// the steering run ahead of the shoulders and load the inside rail.
function coastPose(m,p,o){
 const k=p.echo?0:coastWeight(o);
 m.cut=p.cut;
 m.push=m.drive=m.plant=m.effort=m.sprint=0;
 if(!k)return;
 const r=m.r,drive=m.drive=r.transfer*k,push=m.push=r.push*k,plant=m.plant=r.catch*k;
 const effort=m.effort=r.effort*k;
 const cut=m.cut=mix(p.cut,r.accent,k);
 const seated=o.atv+o.kart+o.jet;
 m.yaw+=.145*(cut-p.cut)*(1-seated);
 m.shoulder-=.31*(cut-p.cut)*(1-seated-.76*o.air);
 if((o.run||o.inline)&&abs(r.pass)>.0001){
  // Lead with the hips and recover the outside skate under the body.
  const stride=(m.walking+o.inline*(1-m.duck))*(1-m.leap);
  const tuck=m.dodge=Math.sign(r.pass)*ease(abs(r.pass))*stride;
  m.pelvis+=.181*tuck;
  m.hips-=.021*abs(tuck);
  m.roll-=.058*tuck
 }
 if(o.run){
  const u=m.sprint=m.walking*k;
  m.roll+=u*(.165*m.turn-.351*drive-.143*push+.162*plant);
  m.yaw+=u*(-.145*cut-.069*p.roll+.091*p.chest-.326*drive-.131*push+.069*plant);
  m.shoulder+=u*(.241*drive+.112*push);
  m.hips-=u*(.073*effort+.042*abs(push)+.023*abs(plant));
  // Compress at midstance and extend through the last toe contact.
  const pressure=cos(p.stride*2-1.33),stride=u*(1-.83*effort);
  m.hips-=stride*(.011+.009*pressure);
  m.lean-=u*.079*effort+stride*(.052+.021*pressure+.84*m.skim);
  m.yaw+=stride*.032*m.swing;
  m.shoulder-=stride*.063*m.swing;
  m.pelvis+=stride*(.022*m.swing-.005*m.stepBeat);
  m.pelvis+=u*(.091*drive+.058*push-.091*plant);
  m.turn=mix(m.turn,.91*drive+.202*push-.19*plant,u)
 }
 if(o.fly){
  m.roll+=o.fly*(.123*k*r.bank-.071*push);
  m.yaw-=.087*o.fly*drive
 }
 if(o.swim){
  m.roll-=.069*o.swim*drive;
  m.yaw+=.078*o.swim*drive;
  m.shoulder-=.147*o.swim*drive
 }
 if(o.atv){
  // Keep the pelvis centred on the saddle. Lead the bank with the
  // shoulders, so the knee on the low side stays outside the tank.
  m.pelvis-=.079*m.turn*o.atv;
  m.roll-=.097*m.turn*o.atv
 }
 if(seated){
  m.lean-=effort*(.057*o.jet+.124*o.atv+.039*o.kart)+.057*o.atv*r.bank*r.bank*k;
  m.roll-=drive*(.037*o.jet+.007*o.atv+.056*o.kart);
  m.pelvis+=drive*(.02*o.jet-.029*o.atv+.008*o.kart)
 }
 if(o.skate){
  m.lean+=.085*o.skate*drive;
  m.roll-=.132*o.skate*drive;
  m.hips-=.061*o.skate*effort;
  m.shoulder-=.168*o.skate*drive;
  m.pelvis+=.058*o.skate*drive
 }
 if(o.inline){
  inlineStroke(m,o,k);
  m.hips-=.069*o.inline*effort;
  m.roll-=.122*o.inline*drive;
  m.pelvis+=.082*o.inline*drive
 }
}
function solveLeg(m,o,a,track,p){
 const {board,duck,walking,leap,hips,tuck,turn,gear,base,jumpPhase}=m;
 const stride=m.feet[a>0?1:0],takeoff=1-clamp(board+o.jet+o.fly+o.swim+o.kart+o.atv+o.inline);
 const lead=a===p.lead,loading=clamp(.83*o.hop);
 const transfer=o.gather?0:step(.27,.94,o.hop)*step(10,4,min(abs(o.shore),abs(o.e)));
 const A=[a*.106,0,0];
 if(o.neutral){
  const B=[a*.106,-.491,0],C=[a*.106,-1.004,0];
  const sole=jointFrame(M,...C);
  return {A,B,C,angle:0,binding:0,shoe:{sole,cuff:sole}}
 }
 let x=a*(.096+.023*(1-p.age)+.044*abs(turn))-.044*turn;
 const readyToe=(1-p.age)*(a>0?1:0);
 let z=walking*stride[0]+(1-p.age)*(.398*a+.173);
 let y=base+shoeHeight+.28*readyToe+walking*(m.sprint?stride[1]:max(0,stride[1]));
 let angle=walking*stride[2]-1.341*readyToe;
 if(m.sprint){
  const {push,drive,plant,sprint}=m;
  const weight=sprint*m.effort;
  const brace=step(.078,1.023,.589*abs(drive)+max(-a*push,a*plant));
  const recover=.001+.143*(1-brace);
  x+=a*.175*weight+sprint*(-.12*push+.145*plant);
  z=mix(z,-a*.106*drive+.149*abs(push)-.121*abs(plant),weight*.769);
  y=mix(y,base+shoeHeight+recover,weight);
  angle=mix(angle,-recover*1.1,weight)
 }
 if(duck){
  // A heel-led slide. The other foot plants under a bent knee for recovery.
  const u=duck*takeoff;
  z=mix(z,lead?-.953:-.362,u);
  x+=u*a*(lead?.013:.073);
  angle+=u*(lead?.82:.046);
  if(!o.wild&&!o.studio){
   const compress=.49*sin(PI*u);
   y=mix(y,base+shoeHeight,compress);
   angle*=1-compress
  }
  y+=u*(lead?.089:.012)
 }
 if(m.sprint||m.slide&&!o.wild&&!o.studio){
  // Press the heel down in a slide. Ease the sole into contact
  // so the planted ankle does not change velocity abruptly.
  const h=base+soleRise(angle),gap=y-h-m.slide*(lead?.041:.01);
  y=h+.5*(gap+sqrt(gap*gap+.000009))
 }
 if(loading>0){
  let kick=loading*takeoff;
  y+=kick*(lead?.469:.316);
  z=mix(z,lead?-.182:.593,kick);
  angle+=kick*(lead?-.37:-1.11);
  x+=kick*a*.066
 }
 if(m.soaring>0){
  const v=m.vault,i=lead?0:3,k=m.soaring;
  z=mix(z,v[i],k);y=mix(y,base+.091+v[i+1],k);angle=mix(angle,v[i+2],k);
  x+=k*a*.062
 }
 if(o.inline>0){
  const u=mod(m.r.stroke/TAU+(a===1?.5:0),1);
  const plant=step(0,.59,u),recovery=step(.59,1,u),push=plant-recovery;
  const lift=sin(PI*recovery),k=o.inline*(1-duck);
  const inside=a*m.drive,outside=.5*(m.effort-inside),bend=1-.58*m.effort;
  let across=.427*push-.029,along=.638*push-.296,rise=.182*lift,tip=-.286*lift;
  if(m.glide){
   const q=m.blades[a>0?1:0],t=m.glide;
   across=mix(across,q[0]-.096,t);along=mix(along,q[1],t);
   // Let pressure leave the front wheel continuously at lift-off.
   const gap=max(0,q[2]),pitch=min(0,q[3]);
   rise=mix(rise,gap*gap/sqrt(gap*gap+.00011),t);
   tip=mix(tip,-pitch*pitch/sqrt(pitch*pitch+.00028),t)
  }
  x+=k*a*(across*bend+.185*outside+.051*m.effort);
  z+=k*(along*bend-.197*inside);
  y+=k*(rise*bend+.012*max(0,a*m.plant));
  angle+=k*tip*bend;
  if(m.glideHand&&leap){
   // Gather the wheels into a staggered landing instead of hanging
   // from the last push while the torso turns above the street.
   const air=m.glideHand*step(.084,.795,leap)*(1-duck);
   x=mix(x,.169*a-.042*turn,.71*air);
   y+=air*(lead?.213:.156);
   z=mix(z,lead?-.24:.092,.78*air);
   angle=mix(angle,lead?.038:-.337,.87*air)
  }
  const tuck=o.inline*duck;
  z+=tuck*(a===p.lead?-.267:-.012);
  x+=tuck*a*.066;
  y+=o.inline*.007*abs(turn);
  if(m.ice&&!o.studio){
   // Level the loaded blade along its length as the ankle banks.
   // Its edge is .2185 m below the ankle and .0075 m off centre.
   const [heading,camber]=inlineAngles(m,a);
   const edge=sin(camber)*sin(heading),level=cos(camber);
   const weight=step(.846,1,o.inline)*step(.21,.047,leap);
   angle+=weight*atan2(edge,level);
   const seat=.2185*sqrt(level*level+edge*edge)+.0075*abs(sin(camber)*cos(heading));
   y+=weight*(seat-shoeHeight-.13-.007*abs(turn))
  }else if(!o.wild&&!o.studio){
   const [heading,camber]=inlineAngles(m,a);
   // Roll onto the edge without losing the level wheelbase. Include
   // the low edge of each wheel as the heel lifts off the back pair.
   if(m.glide)angle+=m.glide*atan2(sin(camber)*sin(heading),cos(camber));
   const along=sin(camber)*sin(heading)*cos(angle)-cos(camber)*sin(angle);
   const side=sin(camber)*cos(heading);
   const down=sin(camber)*sin(heading)*sin(angle)+cos(camber)*cos(angle);
   const seat=.173*down+.047*sqrt(max(0,1-side*side))+.028*abs(side)+max(.183*along,-.108*along);
   if(m.glide)y+=m.glide*(seat-.22);
   y=max(y,base-.13+seat)
  }
 }
 if(transfer){
  y+=transfer*(lead?.234:.318);
  z+=transfer*(lead?-.258:.246);
  angle-=transfer*(lead?.16:.76)
 }
 if(o.gather){
  // The boots clear the spoiler and then straddle the steering column.
  const rail=o.overKart||0,bar=o.overQuad||o.overJet||0;
  const tuck=o.gather,split=.127*a;
  x=mix(x,a*(.251+.173*rail+.212*bar),tuck);
  z=mix(z,-.077+split*(1-.76*bar)-.258*rail+.213*bar,tuck);
  y=mix(y,base+shoeHeight+o.reach+.071*a*(1-.67*bar),tuck);
  // Let both heels drop after clearing the wheel, before rotating the knees forward.
  if(rail)y-=tuck*rail*(.205+.062*a)*(.7+.3*step(-9,-5,o.street));
  if(o.c>-12&&o.c<3){
   const push=step(-10.4,-4.67,o.c)*step(2.58,-1,o.c);
   y+=push*(.044+.068*a);z+=push*(.029+.095*a)
  }
  angle=mix(angle,-.326+.196*rail+.194*bar,tuck)
 }
 if(m.transfer){
  const weight=m.transfer*(1-.84*o.fly);
  x=mix(x,a*.245,weight);
  // Keep a stagger through the crest, then reach down for the
  // new rig instead of straightening both legs together mid-vault.
  const tuck=(o.atv+o.kart+o.jet)*step(.163,.462,o.cross);
  y+=weight*(.145-.062*a+.229*tuck);
  z=mix(z,-.041-.207*a,weight);
  angle=mix(angle,-.376+.211*a,weight)
 }
 if(m.dodge)x=mix(x,a*.133,abs(m.dodge))+.269*m.dodge;
 let C=mount(track,x,y,z);
 // While straddling a banked saddle the heel must clear the actual
 // fairing. Track-space offsets alone would cut through the inside panel.
 function clearSeat(frame,w,amount){
  if(amount<=0)return;
  const center=mount(frame,0,0,0),edge=mount(frame,a,0,0);
  const out=edge.map((u,j)=>u-center[j]);
  const inside=max(0,w-dot3(out,C.map((u,j)=>u-center[j])));
  for(let j=0;j<3;j++)C[j]+=out[j]*amount*inside
 }
 // Pull both heels toward the seat while leaving a sideways deck.
 // A track-space tuck at this angle can put one foot behind both knees.
 const gather=o.gather?step(0,.82,o.gather)*max(step(.11,.69,board),step(-13,-8.5,o.c)*step(4.8,1.73,o.c)):0;
 if(gather){
  C=mixPoint(C,[a*.238,-.511-.071*a,-.146-.095*a],gather);
  angle=mix(angle,-.093+.082*a,gather)
 }
 let binding=0,seated=0,quad=0;
 if(gear.deck){
  binding=gear.surfboard?gear.contact:o.wild?gear.lock:gear.binding;
  const boot=gear.freeFeet?mount(gear.freeFeet[a>0?1:0],0,0,0):gear.surfboard?mount(gear.deck,...surfFoot(a)):
    mount(gear.deck,0,o.snow>0?.174:.163,-a*(o.wild?.34438:.295));
  C=mixPoint(C,boot,binding);angle=mix(angle,0,binding)
 }
 if(gear.jet){
  seated=jetContact(o);
  C=mixPoint(C,mount(gear.jet,a*.399,.509,.058),seated);angle*=1-seated;
  if(o.overJet)clearSeat(gear.jet,.473,step(.005,.129,1-seated)*step(-.77,-2.74,o.dive)*step(1,4,o.c))
 }
 C=mixPoint(C,[a*(.264+turn*.029+.047*m.effort),-.044+.038*sin(time*3.1+a)+.088*a*m.drive,.976-.023*m.effort],o.fly*(1-binding));
 angle=mix(angle,-2.79,o.fly*(1-binding));
 if(!o.wild&&!o.studio&&o.a> -7.72&&o.a<19){
  // Plant one boot through the forefoot, then sweep both heels back.
  // The actual jump height stays additive for a manual vault at the lip.
  const q=o.a,plant=step(-7.72,-4.03,q),rise=step(-4.91,-2.44,q);
  const kick=step(-3.14,3.52,q),flare=step(-.35,11.91,q);
  const pitch=a>0?-.334-.672*rise:-.036-.89*rise;
  const foot=mount(track,a*.154-.05*turn,m.jump+.128+soleRise(pitch)+(a>0?.147+.236*rise:0),
   a>0?-.205-.067*rise:.079+.484*rise);
  const t=.646+1.068*flare,split=(a>0?-.208:.144)*(1-flare);
  const trail=[a*(.154+.111*flare),-.787*cos(t)-.027+split*.596,.973*sin(t)+split];
  const load=plant*step(19,12.7,q)*(1-.857*m.leap*(1-kick));
  C=mixPoint(C,mixPoint(foot,trail,kick),load);
  angle=mix(angle,mix(pitch,-1.69-1.10*flare,kick),load)
 }
 if(gear.quad){
  quad=quadContact(o);
  C=mixPoint(C,mount(gear.quad,a*.434,.401,-.013),quad);
  angle=mix(angle,0,quad);
  if(o.overQuad){
   // Keep the feet outside the rack as its suspension unloads.
   const tuck=o.overQuad*step(.99,.29,quad);
   C=mixPoint(C,[a*.457,-.579-.078*a,-.101-.104*a],tuck);
   clearSeat(gear.quad,.456,o.overQuad*step(0,.16,1-quad))
  }
 }
 if(gear.kart){
  const weight=kartContact(o);
  const arc=o.kart*(1-weight)*(1-(o.gather||0))*step(-1,-3.4,o.street);
  C=mixPoint(C,mount(track,a*.461,base+.192,-.324),arc);
  C=mixPoint(C,mount(gear.kart,a*.335,.448,-.728),weight);
  if(o.overKart&&weight>0&&weight<1){
   const arc=4*weight*(1-weight);
   C=mixPoint(C,mount(gear.kart,a*.469,base+.236-m.jump*weight,-.594),arc*.72)
  }
  if(o.overKart)clearSeat(gear.kart,.456,step(.008,.183,1-weight)*step(-1,1,o.f)*step(-3,-5,o.street));
  angle=mix(angle,pedalPitch,weight)
 }
 if(o.swim>0){
  // Hip leads the flutter. Keep the leg near extension, with the heel
  // recovering a little later and the toe trailing the calf.
  const phase=kickPhase(a),kick=m.finDrive||1;
  const thigh=.189*kick*sin(phase)-.129+.076*a*m.drive;
  const calf=.237*kick*sin(phase-.76)+.106;
  const y=.491*sin(thigh)+.513*sin(calf);
  const spread=.034*m.effort+.031*a*m.drive;
  const z=sqrt(.491**2-(.067+spread)**2-(.491*sin(thigh))**2)+sqrt(.513**2-(.076+spread)**2-(.513*sin(calf))**2);
  C=mixPoint(C,[a*(.249+2*spread),y,z],o.swim);
  angle=mix(angle,-PI+.15-.263*sin(phase-1.13),o.swim)
 }
 if(gear.pegs){
  const g=gear.pegs;
  C=mixPoint(C,mount(g.frame,...g.points[a>0?1:0]),gear.lock);
  angle*=1-gear.lock
 }
 if(m.solo&&gear.pegs){
  const float=.583*m.solo*(1-(m.transfer||0));
  C=mixPoint(C,[a*.288,-.554-.073*a,.081-.173*a],float);
  angle=mix(angle,-.237+.135*a,float)
 }
 if(m.clearBar){
  const forward=o.index===5?.141:.117;
  C=mixPoint(C,[a*.324,-.364-.057*a,forward-.109*a],m.clearBar);
  angle=mix(angle,-.141+.077*a,m.clearBar)
 }
 if(m.air&&(o.run||o.inline||m.air.cue?.prone))({C,angle}=airLeg(m,o,p,a,C,angle));
 // Build a forward knee bend perpendicular to the hip-to-ankle vector
 // and the track's right axis, then express it in the pelvis frame.
 const side=[0,1,2].map(i=>M[i]*track[0]+M[4+i]*track[4]+M[8+i]*track[8]);
 const v=[C[0]-A[0],C[1],C[2]];
 const hinge=[side[1]*v[2]-side[2]*v[1],side[2]*v[0]-side[0]*v[2],side[0]*v[1]-side[1]*v[0]];
 const splay=o.wild&&(o.index===3||o.index===4)?.079:o.wild?.cycle?(o.index===6?.23:.044):.087+.16*board+.65*o.jet+(o.wild?.534:1.377)*o.atv+.251*o.kart;
 const spread=m.transfer?mix(splay,.153,m.transfer):splay;
 const legPlane=mixPoint([a*spread,.23,-1],[a*.026,-1,-.05],o.fly+o.swim);
 let pole=mixPoint(legPlane,hinge,o.run);
 if(o.surf&&a>0&&m.air?.grab&&gear.deck){
  // The lead foot points down the line. Keep its knee over the toe
  // throughout the grab, independently of the twist in the shoulders.
  const deck=gear.deck;
  const axis=[0,4,8].map(i=>-deck[i]+.61*deck[i+1]-.71*deck[i+2]);
  pole=mixPoint(pole,[0,1,2].map(i=>dot3(axisOf(M,i),axis)),.615*m.air.grab)
 }
 if(gather)pole=mixPoint(pole,[a*.353,.59,-.948],gather);
 if(m.bikeAir)pole=pedalPole(m,a,pole);
 if(o.kart&&!o.wild){
  // The kneecaps point up and out on either side of the wheel. Express
  // that direction in seat space, including when the chassis tilts.
  // On faster laps the kart can still be beyond the draw distance mid-vault.
  const frame=gear.kart||gear.track;
  const origin=mount(frame,0,0,0),toward=mount(frame,1,0,0);
  const axis=toward.map((v,i)=>v-origin[i]);
  const bend=unit3(cross3(axis,v));
  const guide=clamp(o.kart+(1-o.kart)*(o.overKart||0)*(o.gather||0))*step(-1,-4,o.street);
  pole=mixPoint(pole,bend.map((v,i)=>v+a*1.684*axis[i]),guide)
 }
 if(m.slide&&!o.wild&&!o.studio){
  // Ease the front leg into extension before the heel takes the load.
  const d=sqrt(dot3(v,v));
  if(d>.932){
   const soft=.932+.07*(1-exp(-((d-.932)/.07)));
   C=mixPoint(A,C,mix(1,soft/d,m.slide))
  }
 }
 let B=bendJoint(A,C,pole,.491,.513);
 if(m.air?.cue?.prone)angle=coastFinPitch(m,o,a,B,C,angle);
 const shoe=soleFrame(m,o,a,B,C,angle,binding,seated,quad);
 if(gear.boost?.feet)gear.boost[a]=shoe.sole;
 return {A,B,C,angle,binding,shoe}
}
function solveArm(m,o,a,p){
 const {board,walking,tuck,duck,turn,gear,run,skim}=m;
 const stride=m.feet[a>0?1:0],P=[a*.244,.556,0];
 if(o.neutral)return {P,E:[P[0]+a*.373,P[1],0],Q:[P[0]+a*.741,P[1],0]};
 const set=1-p.age;
 const swing=walking+(!o.wild&&!o.studio?m.slide*p.age:0);
 let upper=mix((a*.929-.251)*set,-stride[3],swing),lower=upper+mix(.37+.487*set,stride[4],swing);
 // Positive arm angles swing the wrist forward in the direction of travel.
 const Q=[a*(.349+.045*abs(turn)+.131*set),.556-.374*cos(upper)-.352*cos(lower),
          -.374*sin(upper)-.352*sin(lower)];
 let reach=clamp(board+o.hop*.68);
 let lead=a===p.lead;
 let wrist=[a*(.856+.106*tuck),.352+skim*a+.116*sin(time*4+a)+a*turn*.182+(lead?.157:-.142)*tuck,-.27+a*.215-.109*turn];
 let hand=mixPoint(Q,wrist,reach);
 if(m.soaring>0){
  const v=m.vault,i=lead?8:11;
  hand=mixPoint(hand,[a*v[i],v[i+1],v[i+2]],m.soaring)
 }
 if(m.slide>0){
  const brace=mount(gear.track,a*.415,m.base+(o.wild||o.studio?.09:.103),.754);
  const reach=mount(gear.track,a*.422,m.base+.424,-.22);
  hand=mixPoint(hand,lead?reach:brace,m.slide)
 }
 hand[0]+=a*(abs(turn)*.115+.072*m.compressed);
 hand[1]+=turn*a*.115*(o.wild||o.studio||lead?1:1-m.slide);
 if(m.sprint){
  const outside=max(0,-a*m.drive);
  hand[0]+=a*m.sprint*(.042+.047*a*m.swing)*(1-m.effort);
  hand[0]+=a*m.sprint*(.11*m.effort+.091*outside);
  hand[1]+=m.sprint*(.078*m.effort+.142*outside);
  hand[2]+=m.sprint*.141*a*m.drive;
  const counter=[a*(.589+.068*outside),.366-.097*a*m.drive,-.124+.319*a*m.drive];
  hand=mixPoint(hand,counter,.487*m.sprint*m.effort)
 }
 if(o.skate){
  hand[1]-=.194*o.skate*a*m.drive;
  hand[2]+=.209*o.skate*m.drive
 }
 if(o.surf&&gear.surfboard){
  const balance=mix(m.r.bank,-1.77*(m.r.rail||0),.58),inside=a*balance;
  const reach=[a*(.819+.132*abs(balance)-.13*duck),
   .431+.276*inside+.134*a+.142*sin(time*2.3+a*1.8)-.38*duck,
   -.198+.21*a-.32*balance];
  const rail=mount(gear.deck,-a*.29,.097,-a*.589);
  const grab=duck*step(.51,.17,o.hop)*(.56+.44*abs(balance))*step(.062,-.715,inside-.117);
  hand=mixPoint(hand,mixPoint(reach,rail,grab),o.surf);
  // Flare the elbow around the front knee before reaching for a rail.
  const low=o.surf*duck;
  hand[0]+=a*low*(1-grab)*.201;
  if(low>.001&&gear[a]){
   const knee=mount(gear.hip,...gear[a].B);
   const clearance=step(.26,.091,hand[1]-knee[1])*low;
   const target=max(0,a*(knee[0]-hand[0])+.251);
   hand[0]+=a*clearance*target;
   hand[1]+=clearance*max(0,knee[1]+.034-hand[1])
  }
 }
 let fold=0;
 if(o.snow){
  const inside=max(0,a*m.edge);
  hand[1]-=inside*.514+.076*m.pressure;
  hand[2]+=.26*inside+.19*m.bearing;
  // Bring the trailing forearm in as the hips cross the fall line.
  // Both arms tuck through a gate, then open for the next edge.
  fold=mix(.367*duck,1,step(.008,.696,-a*p.roll))*o.snow*step(.88,.15,m.leap+o.hop);
  hand=mixPoint(hand,[a*.496,.274+.123*duck,a>0?-.343:.137+.134*duck],fold)
 }
 hand=mixPoint(hand,[a*1.045-.098*m.drive,.541+.045*sin(time*2.88+a)-.16*duck-.11*a*m.drive,
                     -.013+.119*a*m.drive],o.fly);
 if(!o.wild&&!o.studio){
  // Lead with the hands during a dive. On a vault keep both forearms
  // clear until the boots have passed the wheel or handlebar.
  const dive=step(-6,-4.74,o.dive)*step(.82,.19,o.swim)*step(-13,-17,o.bore);
  if(dive)hand=mixPoint(hand,[a*.591,.832,-.563],dive);
  if(o.a> -7.48&&o.a<13.8){
   // Throw the opposite arm forward and open the wing from the wrists.
   const swing=step(-4.65,.47,o.a),open=step(-.72,9.9,o.a);
   const weight=step(-7.48,-4.51,o.a)*step(13.8,7.61,o.a)*(1-.781*m.leap);
   const low=a>0?[a*.419,.079,.177]:[a*.428,.576,-.447];
   const wing=[a*(.601+.39*open),.52+.123*sin(PI*open),-.417+.375*open];
   hand=mixPoint(hand,mixPoint(low,wing,swing),weight)
  }
  if(o.c> -10&&o.c<4.82){
   // Reach out for balance off the board, then forward to the bars.
   const t=step(-9.62,-4.8,o.c)*step(4.82,.86,o.c);
   const forward=step(-6.84,2.94,o.c);
   hand=mixPoint(hand,[a*(.838-.294*forward),.352+.226*sin(PI*forward)+.102*a*(1-forward),
    -.106-.408*forward+.153*a*(1-forward)],t)
  }
  const approach=step(-3,2,o.c)*step(9,6,o.c);
  if(approach)hand=mixPoint(hand,[a*.644,.516,-.53],approach);
  const vault=step(-8,-4,o.shore)*step(7,3,o.shore);
  if(vault)hand=mixPoint(hand,[a*.795,.549,-.347],vault);
  const sit=step(-9,-4,o.f)*step(8,5,o.f)+step(-11,-7,o.street)*step(4,0,o.street);
  if(sit)hand=mixPoint(hand,[a*.51,.95,-.475],sit)
 }
 gear.control=null;
 function grasp(frame,x,y,z,index,t,axis=frame){
  if(t<=0)return;
  hand=mixPoint(hand,mount(frame,x,y,z),t);
  gear.control={frame:axis,index,t:step(o.wild?.928:gear.quad?.9:.74,1,t)}
 }
 if(gear.jet){
  const bar=jointFrame(gear.jet,0,1.13,-.46,0,-.219*m.r.steer,0);
  grasp(bar,a*.389,0,0,0,jetContact(o))
 }
 if(gear.quad){
  grasp(gear.quad,a*.394,1.156,-.479+a*m.r.steer*.079,0,step(3.26,8,o.shore)*step(-6.5,-9,o.e));
  // Carry the wrists around the knees as the quad drops away.
  const lift=step(-8.4,-6.62,o.e)*step(.85,-4.64,o.e);
  hand[0]+=a*.274*lift;
  hand[1]+=.326*lift;
  hand[2]-=.19*lift
 }
 if(gear.kart)grasp(gear.wheel,a*.247,0,0,1,step(.61,6,o.f)*step(-6.314-.916*p.jump,-9,o.street));
 if(gear.scooter)grasp(gear.scooter,a*.419,0,0,1,step(.066,.561,o.swim));
 if(o.inline>0)hand=mixPoint(hand,[a*(.425+.213*abs(turn)+.16*m.effort),.211+.24*duck+.209*a*m.drive,
                                     -.136-.541*a*sin(m.r.stroke)*(1-.44*m.effort)-.177*a*m.drive],o.inline*(1-.876*(o.gather||0)));
 if(o.inline&&o.gather)hand[0]+=a*.138*o.gather*o.inline;
 if(m.glideHand&&m.leap){
  const air=[a*(.741+.086*m.tuck),.324+.131*a*m.drive+.141*a*p.lead,-.175-.231*a*p.lead];
  hand=mixPoint(hand,air,m.glideHand*step(.034,.623,m.leap))
 }
 if(m.glideHand&&duck){
  const reach=.5*(m.effort+a*m.drive);
  const tuck=[a*(.319+.319*m.effort),-.026+.309*m.effort,.267-.512*reach];
  hand=mixPoint(hand,tuck,m.glideHand*step(.04,.846,duck))
 }
 if(m.glide){
  const q=m.blades[a>0?1:0];
  hand=mixPoint(hand,[a*q[6],q[7],q[8]],m.glide*(1-.892*m.effort))
 }
 const vault=m.transfer||0;
 const loose=gear.bars&&m.solo?mix(vault,1,m.solo):vault;
 if(loose){
  const t=step(-.271,.292,o.dt);
  const swing=[a*(.782+.071*a*(1-t)),.369-.092*a,-.166-.144*a-.176*t];
  hand=mixPoint(hand,swing,loose)
 }
 if(gear.bars){
  grasp(gear.bars.frame,...gear.bars.points[a>0?1:0],0,gear.lock);
  // The hands sweep past the knees on the release and catch.
  if(o.cross||m.solo){
   const sweep=step(.973,.698,gear.lock)*step(.329,.144,o.cross)*step(.029,.076,o.cross+(m.solo||0));
   hand[0]+=a*.251*sweep;
   hand[1]+=.084*sweep
  }
 }
 const braking=!o.wild&&!o.studio&&!lead?step(.25,.715,m.slide)*step(.44,0,o.hop):0;
 if(board+o.inline>.01||braking){
  // Keep fingers clear of the board and road in a tight tuck.
  const ground=gear.track;
  const height=dot3(axisOf(ground,1),pointInFrame(M,hand).map((v,i)=>v-ground[i*4+3]));
  let lift=max(0,m.jump+o.hop+.197+.126*board-height)*clamp(board+o.inline);
  if(braking)lift=max(lift,braking*(m.base+.213-.11*step(.43,.95,m.slide)-height));
  for(let j=0;j<3;j++)hand[j]+=lift*dot3(axisOf(ground,1),axisOf(M,j))
 }
 let elbow=mixPoint([a*(.36+.65*o.kart+.31*o.atv+.24*o.jet),-.66,1.09-.51*o.kart],[a*.27,-cos(upper),-sin(upper)],walking);
 if(o.kart&&!o.wild){
  // Raise the bend plane over the shin as that hand rotates down.
  // The basis follows the chassis, independent of the shoulders.
  const brace=o.kart*step(-1,-4,o.street);
  const frame=gear.kart||gear.track,rise=.47*a*m.r.steer-.111;
  const pole=[0,4,8].map(i=>a*frame[i]+rise*frame[i+1]);
  elbow=mixPoint(elbow,[0,1,2].map(i=>dot3(axisOf(M,i),pole)),brace)
 }
 if(o.surf)elbow=mixPoint(elbow,[a*1.07,.174,.512],duck*o.surf);
 if(o.wild&&gear.bars&&gear.lock){
  // The elbows tuck alongside the ribs. The bend pole belongs to the
  // handlebar frame so a low torso cannot flip the elbows up over the back.
  const frame=gear.bars.frame;
  const paddle=o.index===3||o.index===4;
  const pressure=paddle?step(.039,.396,-a*frame[4]):0;
  const side=o.index===1?.64:o.wild.cycle?.85:paddle?.763:o.index===9?2.463:o.index===5?1.42:1.104;
  const up=o.wild.cycle?-.25:paddle?-.186+1.291*pressure:o.index===9?1.11:o.index===2?.318:o.index===5?.169:-.119;
  const pole=[0,1,2].map(i=>side*a*frame[4*i]+up*frame[4*i+1]+frame[4*i+2]);
  elbow=mixPoint(elbow,[0,1,2].map(i=>dot3(axisOf(M,i),pole)),gear.lock)
 }
 if(m.bikeAir)elbow=cycleElbow(m,o.index,a,elbow);
 if((m.slide||m.sprint||m.soaring)&&!o.wild&&!o.studio){
  // Keep the elbow clear of the ribs when the braking hand travels
  // behind the hip and crosses its usual forearm bend plane.
  const spread=m.soaring*step(.28,.62,a*hand[0]);
  const direction=[a*(.082+.316*m.slide+.156*m.effort+.067*m.soaring),
   hand[2]+.034-.554*spread,P[1]-hand[1]+.47*spread];
  elbow=mixPoint(elbow,direction,clamp(m.slide+m.sprint+m.soaring))
 }
 if(m.glideHand){
  // Keep a bent elbow through recovery, even in a deep tuck.
  const turn=mixPoint([a*.273,hand[2]-.129,.652-hand[1]],[a*.403,-.425,.782],m.effort);
  elbow=mixPoint(elbow,turn,m.glideHand)
 }
 if(m.glideHand||o.snow&&!gear.control){
  const d=Math.hypot(hand[0]-P[0],hand[1]-P[1],hand[2]-P[2]);
  if(d>.634)hand=mixPoint(P,hand,mix(1,(.634+.093*Math.tanh((d-.634)/.093))/d,m.glideHand||o.snow))
 }
 if(m.coastDrive)coastDriveArms(m,o,a,hand,elbow);
 if(m.waterLoad)waterBoostArms(m,o,a,hand,elbow);
 if(o.snow&&!gear.control){
  const brace=a>0?[.711,.273,-.35]:[-.425,.105,.92];
  elbow=mixPoint(elbow,brace,.46*o.snow+.54*fold)
 }
 if(m.air)({hand,elbow}=airArms(m,o,p,a,hand,elbow));
 if(m.saddle&&(gear.jet||gear.quad)){
  // Keep the elbow bend outside the knee, even when a landing turns
  // the line from shoulder to grip almost parallel to the torso.
  const frame=gear.jet||gear.quad;
  const pole=[0,4,8].map(i=>a*frame[i]-.179*frame[i+1]+.58*frame[i+2]);
  elbow=mixPoint(elbow,[0,1,2].map(i=>dot3(axisOf(M,i),pole)),m.saddle)
 }
 // Carry the wrist around the knee through takeoff, tuck and landing.
 if(m.glide&&(m.leap||m.duck||p.land>.002)&&gear[a]){
  const knee=mount(gear.hip,...gear[a].B);
  const sweep=step(.411,.199,Math.hypot(knee[1]-hand[1],knee[2]-hand[2]))*step(.027,.61,m.glide);
  hand[0]+=a*step(.002,.129,m.leap+m.duck+max(0,p.land))*sweep*clamp(.209+a*(knee[0]-hand[0]),0,.245)
 }
 // A dive from a spin can bring the knees over the wrists very quickly.
 // Sweep the free hand round the outside as the knee comes up.
 if(duck>.01&&(o.surf||(o.run||o.inline)&&m.air)&&gear[a]){
  const knee=mount(gear.hip,...gear[a].B);
  const along=Math.hypot(knee[1]-hand[1],knee[2]-hand[2]);
  const clear=o.inline?step(.65,.26,along)*step(.024,.19,duck):step(.437,.135,along)*step(.024,.487,duck);
  hand[0]+=a*clear*clamp(.226+a*(knee[0]-hand[0]),0,.322);
  if(o.surf)hand[1]+=.184*clear;
  if(o.inline)hand[0]+=a*.198*clear;
  elbow[0]+=a*.471*clear
 }
 if(m.dodge&&a*m.dodge<0){
  hand=mixPoint(hand,[a*.239,mix(hand[1],.413,.68),mix(hand[2],-.32,.49)],abs(m.dodge));
  elbow=mixPoint(elbow,[a*.208,-.52,.601],abs(m.dodge))
 }
 if(m.sprint){
  // Counter the rising knee with the outside elbow. In a narrow
  // escape the glove lifts along the chest instead of swinging wide.
  const swing=.5-.5*a*cos(p.stride-.743);
  const gather=max(0,-a*(m.dodge||0));
  const load=step(.041,.589,abs(m.turn))+step(0,.098,m.compressed)+.66*(m.coastDrive||0)+.32*abs(m.dodge||0);
  const lift=m.sprint*swing*step(.013,.956,load);
  hand[0]+=a*lift*(.038+.009*gather);
  hand[1]+=lift*(.033+.166*gather);
  elbow[0]+=a*lift*(.144+.023*gather)
 }
 let E=bendJoint(P,hand,elbow,.373,.368);
 return {P,E,Q:hand}
}
