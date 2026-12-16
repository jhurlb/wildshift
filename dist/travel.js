'use strict';
// The bike, boat and glider builders publish their actual moving
// attachment frames. Limb IK consumes them in the pelvis coordinate system.
const tender=hullMesh([[-1.77,0,0,.36],[-1.54,.207,.156,.24],[-1.07,.349,.228,.1],
 [-.3,.434,.233,.081],[.54,.389,.224,.081],[1.37,.215,.144,.131],[1.66,0,0,.19]],24,3,.82);
const outrigger=hullMesh([[-1.52,0,0,.27],[-1.39,.19,.18,.16],[-.87,.222,.232,0],
 [.91,.219,.228,0],[1.27,.184,.194,.041],[1.48,0,0,.09]],18,2);
const gliderCloth=loft([[0,.067,1.05,-.04],[.54,.12,.846,-.17],[1.11,.083,.67,-.017],
 [1.65,.07,.475,.14],[2.36,.054,.313,.42],[2.67,.032,.09,.52]],20);
const racingRim=surface(28,8,(i,t)=>{
 const q=i*TAU/8;
 return [.093*sin(q),(.91+.09*cos(q))*cos(t),(.91+.09*cos(q))*sin(t)]
});
function bicycleWheel(x,y,z,r,thick,accent,travel=D){
 at(x,y,z,-travel/r,0,0,()=>{
  draw(racingRim,0,0,0,r*thick,r,r,ink,4.12);
  draw(racingRim,0,0,0,r*.81,r*.834,r*.834,graphite,6.52);
  const axle=thick>1.8?.118:.096;
  rod([-axle,0,0],[axle,0,0],.082,alloy,1,12,6.5);
  for(let j=0;j<16;j++){
   let t=j*PI/8;
   rod([j%2?.049:-.049,0,0],[0,.803*r*cos(t),.803*r*sin(t)],.009,alloy,1,5,6.51);
   if(thick>1.34)at(0,r*cos(t),r*sin(t),t,0,0,()=>box(0,0,0,r*thick*.155,.021,.073,carbon,4.12))
  }
  at(0,r*.86,0,0,0,0,()=>box(0,0,0,.063,.02,.149,accent,3.93))
 })
}
function grabBar(gear,y,z,width,turn){
 at(0,y,z,0,-turn*.191,0,()=>{
  const points=[];
  for(const a of signs){
   rod([0,-.04,-.092],[a*(width-.092),0,0],.036,alloy,1,10,6.52);
   rod([a*(width-.105),0,0],[a*(width+.096),0,0],.046,ink,1,12,4.12);
   rod([a*(width-.11),0,0],[a*(width-.014),-.062,-.093],.013,graphite);
   points.push([width*a,0,0])
  }
  gear.bars={frame:M,points}
 })
}
// Rotation about +X must decrease. The top of each wheel and crank
// advances toward the vanishing point (-Z), including on the left side.
function crankAngle(i,clock=time){return -.4-clock*(i===1?9:7.7)}
function cycleModel(i,gear,steer,air=null){
 const moto=i===6,bmx=i===0,road=i===1;
 const wheel=bmx?.265:.345,span=moto?.714:road?.541:.59;
 const tireWidth=road?.61:moto?2.18:bmx?1.16:1.42;
 const c=road?0xaed9df:moto?vermilion:bmx?0xd6a92f:0x399b8e;
 const barY=road?1.052:moto?1.111:bmx?1.087:1.118,rake=moto?.296:road?.226:bmx?.19:.217;
 const seat=moto?.961:.935,crank=[0,.337,.067],head=[0,.79,-.44+(.79-barY)*Math.tan(rake)],saddle=[0,seat,.104];
 const pipe=(a,b,w=.057,col=c)=>rod(a,b,w,col,1,12,4.03);
 const hub=[0,wheel,span];
 bicycleWheel(...hub,wheel,tireWidth,c,gear.travel);
 pipe(crank,head,.089);pipe(crank,saddle,.061,graphite);pipe(head,saddle,.061);
 for(const a of signs){
  // Run the rear stays past the tire, inside the crank arms.
  const rear=[a*(moto?.111:.091),wheel,span];
  const seatEnd=i===8?[a*.058,.721,.091]:[a*(moto?.098:.058),seat,.104];
  pipe(rear,seatEnd,.033);
  pipe(rear,[a*(moto?.109:.055),crank[1],crank[2]],moto?.042:.023,graphite);
  if(moto)pipe(rear,[a*.124,.593,.117],.057,alloy)
 }
 if(i===8){
  // Link the swingarm to a compact shock inside the front triangle.
  rod([-.072,.721,.091],[.072,.721,.091],.058,ink);
  pipe([0,.721,.091],[0,.753,-.081],.049,graphite);
  pipe([0,.753,-.081],[0,.517,-.162],.036,alloy);
  pipe([0,.753,-.081],[0,.604,-.132],.081,carbon)
 }
 round(0,seat,.106,moto?.325:.227,.116,moto?.7:.321,.05,carbon,4.12);
 // The fork, axle and stem share a steering axis through the headset.
 const frontSpan=road?.604:i===8?.61:span;
 function fork(){
  const side=moto?.111:road?.066:.087;
  bicycleWheel(0,wheel,-frontSpan,wheel,tireWidth,c,gear.travel);
  pipe([-side,head[1],head[2]],[side,head[1],head[2]],moto?.078:.056,graphite);
  for(const a of signs){
   const front=[a*side,wheel,-frontSpan],yoke=[a*side,head[1],head[2]];
   if(bmx||road)pipe(front,yoke,road?.036:.044,c);
   else{
    const joint=mixPoint(front,yoke,moto?.435:.587);
    pipe(front,joint,moto?.061:.055,graphite);
    rod(joint,yoke,moto?.053:.036,moto?0xc69853:alloy,1,12,6.52)
   }
  }
  const stem=[0,barY-.062,-.472];
  pipe(head,stem,.049,alloy);
  pipe(stem,[0,barY-.04,-.532],.042,graphite);
  grabBar(gear,barY,-.44,road?.305:i===8?.292:.355,0);
  if(moto){
   at(0,.813,-.677,.139,0,0,()=>round(0,0,0,.239,.069,.669,.03,c,4.02));
   at(0,.924,-.519,-.21,0,0,()=>{
    round(0,0,0,.352,.314,.074,.061,cream,4.02);
    box(0,0,-.042,.16,.11,.021,carbon,6.29)
   });
  }
 }
 const turn=(air?.bar||0)-.191*steer;
 if(turn){
  at(0,barY,-.44,rake,0,0,()=>at(0,0,0,-rake,turn,0,()=>at(0,-barY,.44,0,0,0,fork)))
 }else fork();
 if(moto){
  round(0,.552,.014,.327,.429,.49,.09,graphite,4.32);
  for(let j=0;j<7;j++)box(0,.49+j*.036,.054,.391,.016,.334,alloy,6.52);
  rod([.167,.516,.18],[.218,.83,.699],.114,alloy,1.34,14,6.5);
  rod([.218,.83,.697],bikeOutlet,.113,graphite,.778,12,6.52);
  rod([.221,.84,.792],bikeOutlet,.094,alloy,1,12,6.5);
  rod([.221,.845,.829],[.221,.845,.841],.069,ink,1,10);
  for(const a of signs)round(.188*a,.79,-.102,.091,.325,.719,.039,c,4.02);
  round(0,.826,.57,.31,.112,.469,.052,c,4.01);
  round(0,.889,.799,.209,.059,.069,.022,0xf55323,3.94)
 }
 if(!moto){
  // Drive-side sprocket, chain and return run.
  rod([.044,.337,.067],[.077,.337,.067],.187,graphite,1,16,6.29);
  for(let a of signs)rod([.062,.337+a*.089,.067],[.062,wheel+.043*a,span],.017,ink,1,5);
  rod([.039,wheel,span],[.074,wheel,span],.092,alloy,1,12,6.51);
  round(0,seat+.052,.154,.188,.047,.174,.011,0x7b4227,4.11)
 }else{
  for(const a of signs)round(.238*a,.658,.106,.026,.203,.3,.012,cream,4.01)
 }
 const pedals=[];
 const phase=moto?0:crankAngle(i,gear.pedalTime)+(air?.crank||0);
 if(!moto)pipe([-.107,crank[1],crank[2]],[.107,crank[1],crank[2]],.06,alloy);
 for(const a of signs){
  const y=crank[1]+(moto?0:a*cos(phase)*.153),z=crank[2]+(moto?0:a*sin(phase)*.153);
  const x=a*(moto?.265:.172);
  if(moto)pipe([0,y,z],[x,y,z],.044,alloy);
  else{
   // Each arm runs outside the chainring. The free spindle lets the
   // platform stay horizontal while the arm and foot orbit together.
   const ax=a*.099;
   pipe([ax,crank[1],crank[2]],[ax,y,z],.036,alloy);
   pipe([ax,y,z],[a*.245,y,z],.025,alloy);
   for(const end of signs)box(x,y+.015,z+.049*end,.127,.009,.019,graphite,6.3)
  }
  box(x,y,z,.143,.032,.118,ink,4.12);
  pedals.push([x,y+.115,z+.065])
 }
 gear.pegs={frame:M,points:pedals}
}
// A blade on each end of one shaft. At a transfer it settles onto
// the bow clips before the boat and its paddler go separate ways.
function oars(gear,r,turn,tuck,dock,raft){
 const t=r.stroke,q=sin(t),c=cos(t),row=1-dock;
 for(const a of signs){
  const x=(raft?.549:.219)*a;
  rod([x,.236,-1.204],[x,.461,-1.204],.034,alloy,1,7);
  round(x,.441,-1.204,.093,.049,.096,.018,graphite,6.51)
 }
 // Slide toward the working side. A steeper stroke keeps the short
 // blade in the current while the shaft clears the inflated tube.
 const drive=gear.boost?.load||0;
 const stroke=row*(1-.819*tuck);
 const y=1.036-.319*tuck-.107*q*q*(1-tuck)+.016*c*c;
 // Send the high hand over the bow. Shorten the reach as the
 // low blade bites so the opposite elbow stays soft at full bank.
 const reach=-.557-.29*tuck-.018*q*q-drive*(.051+.009*c);
 const x=-(.214+.063*drive)*q*stroke;
 const yaw=(.144*c+.327*q+.094*turn)*stroke,bank=((.736+.061*drive)*q+.009*turn)*stroke;
 const blade=gear.air?.paddle;
 const hold=blade?blade.hold*(1-.642*tuck):0;
 const brace=(v,key)=>hold?mix(v,blade[key],hold):v;
 at(brace(x,'x'),brace(mix(.483,y,row),'y'),brace(mix(-1.204,reach,row),'z'),
    blade?.feather||0,brace(yaw,'yaw'),brace(bank,'bank'),()=>{
  rod([-1.148,0,0],[1.148,0,0],.042,graphite,1,14,6.29);
  for(let a of signs){
   rod([a*.297,0,0],[a*.534,0,0],.05,ink);
   ball(a*1.137,0,0,.475,.244,.054,0xf58032,4.03)
  }
  gear.bars={frame:M,points:[[-.417,0,0],[.417,0,0]]}
 })
}
function waterRig(i,r,gear,turn,tuck,dock,fold,spin){
 const raft=i===4,fan=i===2;
 if(raft||fan){
  for(let a of signs){
   hull(outrigger,raft?orange:0x4a6864,4.01,a*.61,.16);
   for(let j=-2;j<=2;j++){
    rod([a*.616,.391,j*.451],[a*.616,.391,j*.451+.12],.042,ink);
    rod([a*.815,.17,j*.451],[a*.822,.17,j*.451+.089],.104,navy)
   }
   at(0,.18,a*1.17,0,half,0,()=>hull(outrigger,raft?orange:graphite,4.02),1,.91,.44)
  }
  round(0,.104,0,1.25,.244,2.54,.106,graphite,4.12)
 }else{
  hull(tender,0xe66623);
  ball(0,.3,.04,.623,.134,1.583,ink,4.12);
  for(const a of signs)rod([.27*a,.326,.5],[.27*a,.326,-.48],.047,cream)
 }
 round(0,.334,.146,.637,.142,.508,.051,ink,4.12);
 round(0,.523,.332,.561,.53,.106,.05,navy,4.12);
 for(const a of signs){
  rod([a*.244,.158,.29],[a*.244,.412,.29],.046,ink);
  if(raft||fan)rod([a*.39,.25,-.56],[a*.39,.26,.8],.034,alloy);
  else for(let z of [-1.04,.89])rod([a*.224,.308,z],[0,.328,z+.22],.014,graphite)
 }
 if(!fan){
  gear.pegs={frame:M,points:signs.map(a=>[a*.184,.381,-.76])};
  for(const a of signs)round(a*.184,.261,-.732,.181,.054,.23,.018,graphite,4.12);
  oars(gear,r,turn,tuck,dock,raft)
 }else{
  // Lower the fan aft over the transom for boarding. The bracket,
  // shroud, propeller and rudders all turn on the same hinge.
  rod([-.51,.277,.811],[.51,.277,.811],.082,alloy,1,9);
  at(0,.277,.811,1.22*fold,0,0,()=>at(0,-.277,-.811,0,0,0,()=>{
    for(let a of signs)rod([.44*a,.31,.811],[.21*a,.994,1.006],.078,alloy);
    at(0,1.04,1.02,0,0,0,()=>{
     if(gear.boost){gear.boost.fan=M;gear.boost.spin=spin}
     for(let j=0;j<20;j++){
      const ring=n=>[sin(n*PI/10)*.708,cos(n*PI/10)*.708,.052];
      rod(ring(j),ring(j+1),.031,alloy);
      if(!(j%2))rod([0,0,.054],ring(j),.011,ink)
     }
     for(let j=0;j<3;j++)at(0,0,-.044,0,0,spin+j*TAU/3,()=>{
      round(0,.364,0,.116,.608,.062,.027,graphite);
      box(0,.621,0,.119,.075,.072,orange)
     });
     ball(0,0,0,.304,.304,.317,ink,4.12);
     for(const a of signs)at(a*.286,0,.16,0,-.424*(gear.air?.rudder??turn),0,()=>{
      round(0,0,0,.041,1.16,.179,.017,0x5a6865,6.18);
      box(0,0,.101,.039,1.121,.034,orange,6.18)
     })
    });
  }));
  for(const a of signs)round(a*.364,.24,-.136,.182,.035,.289,.013,graphite,4.12);
  rod([0,.24,-.801],[0,1.106,-.732],.064,graphite);
  grabBar(gear,1.146,-.64,.363,gear.air?.pilotSteer??r.steer);
  gear.pegs={frame:M,points:signs.map(a=>[a*.364,.347,-.086])}
 }
}
// The luff lies directly on the mast. Tension and wind bow the
// leech outwards, with sewn battens crossing the curved panels.
function sailPanel(u,v){
 const full=.185*sin(PI*u);
 return [v*(1.44*(1-u)+full),.624+u*2.8,.05*u+.19*sin(v*PI)*(1-u)]
}
// Windsurf-style monofilm between the reinforced foot and top. Split
// the cloth along shared vertices so there is no second skin under
// the window. Preserve the mast, battens and boom when the sail reefs.
const yachtSail=(()=>{
 const panels=[[],[],[],[]];
 for(let j=0;j<18;j++)for(let k=0;k<14;k++){
  const point=(a,b)=>sailPanel((j+a)/18,(k+b)/14);
  const window=j>=4&&j<13&&k<12-(j===4||j===12?1:0);
  const band=j===2||j===14||j>=4&&j<14&&k===13;
  const index=window?3:band?1:j===3||j===13||j>=17?2:0;
  const panel=panels[index];
  quad(panel,point(0,0),point(0,1),point(1,1),point(1,0));
  if(!window)quad(panel,point(0,0),point(1,0),point(1,1),point(0,1))
 }
 return panels.map(p=>mesh(p))
})();
function sailCart(gear,turn,tuck,steer,dock){
 round(0,.244,0,.821,.259,1.91,.096,0x147783,4.02);
 rod([-.922,.233,.59],[.922,.233,.59],.066,alloy);
 const axle=-(gear.travel??D);
 for(let a of signs)tire(.919*a,.235,.59,.234,.151,cream,axle);
 at(0,.235,-1.04,0,-.389*steer,0,()=>tire(.001,0,0,.234,.122,cream,axle));
 round(0,.382,.134,.628,.096,.521,.04,ink,4.12);
 at(0,.59,.38,.251,0,0,()=>round(0,0,0,.61,.54,.083,.04,carbon,4.12));
 for(let a of signs){
  rod([a*.291,.39,-.528],[a*.891,.218,.589],.059,alloy);
  rod([a*.317,.405,-.616],[a*.318,.261,-.802],.054,graphite)
 }
 // Reef the battens down the telescoping spar at a low gate. The
 // sheet stays attached throughout the change in trim. A free-standing
 // mast bears against the reinforced bow socket, clear of the crew.
 let sail;
 const reef=mix(1-.656*tuck,.064,dock);
 const sheet=gear.air?.sheet;
 const slack=mix(.679+.216*steer+.147*turn+.037*sin(3.21*time)+.194*(gear.boost?.load||0),.933,tuck);
 const yaw=sheet?mix(slack,sheet.angle,sheet.load):slack;
 at(0,.241,-.962,0,yaw,-.143*turn,()=>at(0,-.241,0,0,0,0,()=>{
  sail=M;
  if(gear.boost)gear.boost.sail=M;
  rod([0,.241,0],[0,3.46,.051],.063,graphite,.72,14);
  draw(yachtSail[0],0,0,0,1,1,1,0xeb9d25,3.63);
  draw(yachtSail[1],0,0,0,1,1,1,0x116a76,3.63);
  draw(yachtSail[2],0,0,0,1,1,1,cream,3.63);
  const alpha=occlusion,pass=layer;
  layer=2;occlusion=1-(1-alpha)*.398;
  draw(yachtSail[3],0,0,0,1,1,1,0x3391a4,8.245);
  occlusion=alpha;layer=pass;
  for(const j of [4,13]){
   for(let n=0;n<7;n++)rod(sailPanel(j/18,n/7),sailPanel(j/18,(n+1)/7),.017,linen,1,6)
  }
  rod([0,.62,0],[1.454,.62,0],.038,ink)
 }),1,reef,1);
 for(const a of signs)rod([0,.416,-.962],[a*.316,.318,-.668],.034,alloy,1,8);
 cyl(0,.325,-.962,.115,.159,graphite,1,12);
 rod(mount(sail,1.454,.62,0),[.76,.235,.59],.017,graphite);
 rod([0,.318,-.723],[0,.936,-.598],.049,graphite,1,10);
 grabBar(gear,.988,-.527,.391,steer);
 gear.pegs={frame:M,points:signs.map(a=>[a*.279,.426,-.738])}
}
const sledBody=hullMesh([[-1.19,0,0,.34],[-1.06,.228,.111,.417],[-.78,.389,.334,.548],
 [-.344,.415,.366,.544],[.079,.306,.256,.531],[.74,.312,.194,.47],[1.149,.266,.072,.679],[1.22,0,0,.71]],22,3,.76);
function snowSled(gear,steer){
 hull(sledBody,0x197689);
 at(0,.464,-.291,-.083,0,0,()=>hull(sledBody,orange),.96,.64,.654);
 at(0,.877,-.597,-.41,0,0,()=>round(0,0,0,.601,.431,.067,.079,0x38495a,3.84));
 at(0,.833,.312,.078,0,0,()=>round(0,0,0,.439,.218,.95,.094,ink,4.12));
 round(0,.18,.504,.519,.302,1.169,.124,carbon,4.12);
 round(0,.675,1.113,.362,.066,.09,.03,berry,3.94);
 // Cold exhaust exits under the tail cowl, alongside the track.
 rod([-.211,.48,.673],sledOutlet,.149,graphite,.89,12,6.51);
 rod([-.242,.466,1.048],sledOutlet,.136,alloy,1,12,6.52);
 rod([-.243,.462,1.119],[-.243,.462,1.142],.106,ink,1,12);
 for(let j=0;j<10;j++)
  box(0,.047,.031+.112*mod(j+(gear.travel??D)/.112,10),.551,.069,.042,ink,4.12);
 for(const a of signs){
  const droop=gear.air?.droop||0;
  const ballJoint=[a*.471,.096-droop,-.8];
  rod([0,.52,-.63],ballJoint,.067,graphite);
  rod([a*.24,.551,-.514],ballJoint,.049,alloy,1,10,6.52);
  at(a*.47,.067-droop,-.791,droop*1.16,-.389*steer,0,()=>{
   if(gear.boost)gear.boost[a]=M;
   round(0,0,0,.151,.076,1.061,.033,ink);
   rod([0,0,-.474],[0,.143,-.648],.09,ink);
   rod([0,.143,-.648],[0,.093,-.353],.034,orange)
  });
  for(let z of [.19,.51,.8,1.003]){
   rod([a*.201,.18,z],[a*.286,.18,z],.243,graphite,1,12,6.29);
   rod([a*.285,.18,z],[a*.303,.18,z],.137,alloy,1,12,6.51)
  }
  for(let k=0;k<6;k++)at(a*.398,.55,-.41-k*.052,-.31,0,0,()=>box(0,0,0,.045,.137,.023,ink));
  rod([a*.429,.349,.069],[a*.323,.488,-.561],.046,graphite);
  box(a*.404,.307,.011,.216,.046,.749,graphite);
  rod([a*.076,.632,-.377],[a*.122,1.155,-.522],.053,graphite);
  box(a*.175,.667,-.969,.176,.084,.065,cream,3.93)
 }
 grabBar(gear,1.187,-.492,.391,steer);
 gear.pegs={frame:M,points:signs.map(a=>[a*.424,.437,.038])}
}
// Two linked spars change sweep ahead of a tight gap. The leading edge
// stays pinned at the keel and each support cable goes to its actual tip.
function deltaWing(gear,o,turn,tuck){
 let sweep=0;
 // Approach and open out using the planned meeting points. Live actors
 // disappear behind the camera before the trailing edge has opened.
 if(!o.studio&&o.index===7){
  const plan=line.forks.get(section(o.s).start);
  if(plan)for(const row of plan.rows){
   const gap=abs(row.s-o.s);
   sweep=max(sweep,step(53,8,gap));
   if(row.s>o.s+53)break
  }
 }
 const span=1-.519*sweep;
 const bar=1.374+.341*tuck;
 for(const a of signs){
  let frame;
  at(0,2.42,-.375,0,0,a*(.12+.057*sweep)+.036*turn,()=>{
   // Shear only the span axis aft so the centre seam and root chord stay put.
   for(let row=0;row<=8;row+=4)M[row]+=M[row+2]*a*.312*sweep;
   frame=M;
   if(gear.boost)gear.boost[a]=M;
   wing(gliderCloth,a,a===1?0xe29130:cream,3.63)
  },span,1,1+.303*sweep);
  // A swept centre leaves headroom between the two handgrips.
  rod([a*.203,2.412,-1.167],[a*.844,bar,-1.054],.044,alloy);
  rod([a*.844,bar,-1.054],[a*.433,bar,-1.054],.054,ink);
  rod([a*.433,bar,-1.054],[a*.206,bar-.128,-1.334],.054,ink);
  rod([a*.821,bar,-1.054],mount(frame,a*2.613,0,.51),.012,ink);
  rod([0,2.43,-.58],[a*.152,1.61+.304*tuck,0],.054,graphite)
 }
 rod([-.206,bar-.128,-1.334],[.206,bar-.128,-1.334],.054,ink);
 gear.bars={frame:M,points:signs.map(a=>[a*.467,bar,-1.054])}
}
// Sample the same ten-metre planes as here(). The two axle contacts
// ease the pitch through a grade change under a detached vehicle.
function transferTrack(d){
 const s=10*floor(d/10);
 return mix(height(s),height(s+10),(d-s)*.1)
}
function wildGear(p,o,m){
 const r=p.ride,gear=m.gear,phase=o.dt;
 // A jump off the departing mount never carries the incoming one
 // into the air. Close the grip as the soles reach the new mount.
 const solo=p.airTime&&r.takeoff!=null&&o.index!==7&&!o.studio?
  phase>=0&&r.takeoff<0?1:step(.455,.392,abs(r.takeoff)):0;
 m.solo=solo*step(0,.55,p.jump);
 const unlock=step(.009,.282,o.cross);
 if(o.index===10&&p===runner&&!o.studio&&mode==='play'&&!p.fall)gear.traceIce=true;
 for(const next of [false,true]){
  const w=next?o.other:o.wild,i=frontier.indexOf(w);
  if(i===10||next&&o.cross<=0)continue;
  const leaving=next?phase>=0:phase<0;
  const free=next?1:max(unlock,m.solo);
  const side=leaving?1:-1,age=side*phase;
  const reach=2.722,release=.36;
  let entry=0;
  if(o.cross){
   if(i===7){
    // A released glider sails ahead as the rider drops to the sled.
    // Pulling it back over the rider would clip the helmet with the bar.
    entry=(leaving?-.61:-1)*21*max(0,.36+age)**2
   }else if(next&&!o.studio){
    // Wait on the correct side of the seam at any speed. Match the
    // position and velocity of the cubic at the instant of exchange.
    const sec=section(o.s),edge=phase<0?sec.finish:sec.start;
    const stop=2.214,roll=reach-stop;
    const rate=max(0,speedAt(edge)-3*reach/release);
    entry=side*(abs(o.s-edge)+stop+roll*exp(-rate*age/roll))
   }else entry=side*reach*max(0,1+age/release)**3;
   // The salt crust shelves out over the water. Leave the bow afloat
   // while the rider clears the fan and jumps to the yacht.
   if(i===2&&leaving)entry+=3.016*step(-.15,0,age)
  }
  const turn=next?0:m.corner,tuck=next?0:m.tuckLoad;
  const lean=next?0:m.chassisRoll,lift=next?(i===6||i===8?.0114:0):m.chassisLift;
  const bike=!next&&m.bikeAir;
  const steer=next?0:m.steering*(1-free),yaw=bike?m.cycleYaw:r.yaw*(1-free)+(next?0:m.crab);
  // With the pilot's weight off the bar, the wing flares above the
  // chase camera. Keep both the lift and pitch tangent at release.
  const flare=i===7&&leaving?step(-.112,.261,phase):0;
  const mount=next?{}:gear;
  mount.travel=o.s-entry;
  // The last two bays of the coastal road are a ribbed launch slip.
  const deck=i===1&&leaving&&o.cross ? .024*step(21.1,19.72,section(mount.travel).end):0;
  const seat=w.water?r.heave*(1-free):i===7?o.hop*1.56-1.034*tuck+4.771*flare:lift+deck;
  if(o.cross&&w.cycle){
   // Coast on the freewheel as the feet leave the pedals. Integrating
   // the cadence ramp keeps both pedal angles continuous at the seam.
   const pedal=max(0,age+.32);
   mount.pedalTime=time-side*(pedal<.22?pedal*pedal/.44:pedal-.11)
  }
  // Gear approaches along the course as the rider springs between seats.
  const v=next?step(0,.19,o.cross)*step(166,118,-entry)*step(16,10,entry):1,old=occlusion;
  if(!v)continue;
  occlusion=1-(1-old)*v;
  // Heading rotates around the road normal. Banking inside that frame keeps
  // both axles grounded even when a steering correction opposes the lean.
  const pivot=i===7?1.65:0;
  const airborne=i===7?(next?step(.247,.019,abs(phase)):1):next?0:(1-unlock)*(1-solo);
  const pitch=airborne*(bike?m.cyclePitch:w.water?bowAngle(p):.167*m.leap*cos(m.jumpPhase*PI))+.294*flare;
  const liftOff=m.jump*airborne;
  const placed=free&&i!==7&&!o.studio;
  const vehicle=()=>at(0,liftOff+seat+pivot,placed?0:entry,0,yaw,0,()=>at(0,0,0,pitch,0,lean,()=>{
   if(bike)at(0,1.069+bike.lift,.073,bike.pitch,bike.tail,bike.bank,()=>at(0,-1.069,-.073,0,0,0,()=>cycleModel(i,mount,steer,bike)));
   else if(w.cycle)cycleModel(i,mount,steer);
   if(w.water){
    const dock=next?1:max(step(.042,.219,o.cross),m.solo);
    const fold=leaving?0:next?1:step(.613,.296,phase);
    // Start the fan as its cage locks upright. Integrate the spool-up
    // so the angle joins the running motor without a jump.
    const runUp=max(0,.622-phase);
    const spin=35*(time+(leaving?0:runUp<.296?runUp*runUp/.592:runUp-.148));
    waterRig(i,r,mount,turn,tuck,dock,fold,spin)
   }
   if(i===5)sailCart(mount,turn,tuck,steer,next?1:step(.002,.117,o.cross));
   if(i===7)at(0,-pivot,0,0,0,0,()=>deltaWing(mount,o,turn,tuck));
   if(i===9)snowSled(mount,steer);
   if(i===11){
    if(mount.boost)mount.boost.trucks=M;
    const trucks=free?{bank:r.bank*(1-free),steer:r.steer*(1-free)}:r;
    skateDeck(trucks,mount,mount.travel,1.34)
   }
  }));
  if(placed){
   const d=mount.travel,angle=tilt(o.s);
   const fore=i===5?1.04:i===9?.793:w.water?1.04:.633;
   const aft=i===9?1.076:w.water?.97:.59;
   let front=transferTrack(d+fore),back=transferTrack(d-aft);
   if(next&&w.water){
    // The free hull settles in its own water, away from the rider’s wake.
    const wash=step(0,.063,age);
    front+=wash*waveY(p.x,d+fore,time);
    back+=wash*waveY(p.x,d-aft,time)
   }
   const grade=(front-back)/(fore+aft);
   const y=mix(-entry*Math.tan(angle),back+grade*aft-height(o.s),free);
   const slope=mix(angle,Math.atan(grade),free);
   at(0,0,0,-angle,0,0,()=>at(0,y,entry,slope,0,0,vehicle))
  }else vehicle();
  occlusion=old
 }
 gear.lock=(1-unlock)*(1-m.solo)
}
function iceBlade(gear,a){
 if(gear?.traceIce)bladeTrace(a);
 if(gear?.boost)gear.boost[a]=M;
 for(let z of [-.117,.084])box(0,-.045,z,.056,.083,.069,carbon,4.12);
 round(0,-.092,-.047,.015,.055,.409,.007,alloy,6.52)
}

// Load the pedals, lead with the front end, hold the shape and sight
// along the landing. Angles are relative to the rider's line of travel.
function cycleAir(m,i){
 const {u,a,force,back}=m.air;
 const bump=(x,y,z,t)=>step(x,y,u)*step(t,z,u)*force;
 const pull=bump(0,.16,.176,.426),float=bump(.022,.247,.657,.944);
 const show=bump(.064,.417,.536,.925),catchUp=bump(.465,.718,.729,.976);
 const bmx=i===0,road=i===1,moto=i===6,mtb=i===8;
 const body=bmx?.638:road?.931:moto?1.147:1.054;
 const bank=bmx?1.214:road?-.34:moto?.581:.252;
 const whip=bmx?.128:road?.047:moto?.226:.086;
 const yaw=a*(body*show-.189*pull-.127*catchUp);
 const target=mtb?bump(.123,.452,.505,.816):bump(.084,.394,.46,.736);
 const bar=step(.783,.126,back)*a*(bmx?-.312:road?-.958:moto?-.491:-3.119)*target;
 const hold=min(1,max(float,show)+(mtb?.375:road?.433:0)*abs(bar)*back),twist=sin(abs(bar))**2;
 // Ease onto the nearer level stance, then spin the cranks back up
 // when the front hub has come back into line.
 const t=line.roll,rate=road?9:7.7;
 const mid=-.4-rate*(t.start+.447*(.865-t.from));
 const level=a*half-(mtb?.487:0);
 const pedal=level+TAU*Math.round((mid-level)/TAU);
 const lock=step(0,.206,u)*step(.981,.733,u);
 let crank=(pedal-crankAngle(i))*lock;
 if(back){
  // On a dive, unwind the grips before bringing the near knee up.
  // Choose the shortest route back to the moving pedal phase.
  const lost=rate*max(0,time-t.start-u*(.865-t.from));
  const wait=mtb?.408:road?.158:0;
  const goal=rate*t.abort.duration*.5*(1+wait)*lock;
  const arc=crank-lost*lock+goal;
  crank=(atan2(sin(arc),cos(arc))+lost*lock-goal)*step(1,wait,t.returning)
 }
 const lift=bmx?.052:road?.013:moto?.024:.01;
 m.bikeAir={a,bar,hold,bank:a*bank*show,tail:a*whip*show,
  lift:lift*float,pitch:(mtb?.097:road?.135:0)*float,crank,splay:bmx?.163:road?.23:moto?.424:.32};
 const pitch=(bmx?.321:road?.244:moto?.206:.255)*pull-.191*catchUp;
 m.cycleYaw+=yaw;
 m.yaw=mix(m.yaw+yaw,m.cycleYaw-a*(moto?.089:bmx?.125:road?.06:-.041),hold);
 m.cyclePitch=.167*m.leap*cos(PI*mix(mix(t.from/.865,1,u),1,back))+pitch;
 m.steering*=1-hold;
 m.chassisRoll*=1-hold;
 m.roll=mix(m.roll,a*(bmx?.517:road?-.221:moto?.352:.252),hold);
 m.pelvis=mix(m.pelvis,a*(bmx?-.079:road?.021:moto?-.054:-.014),hold);
 m.hips=mix(m.hips,bmx?1.147:road?1.186:moto?1.199:1.155,hold);
 m.cycleBack=mix(m.cycleBack,bmx?.092:road?.178:moto?.126:.308+.032*twist,hold);
 m.lean=mix(m.lean,bmx?-.896:road?-.919:moto?-.792:-.911,hold);
 m.shoulder=mix(m.shoulder,a*(bmx?-.054:road?-.137:moto?-.117:-.018),hold);
 m.neckLift+=.128*float;
 // Spot the touchdown while the rear wheel is still swinging back.
 m.look=a*(.118*pull-.41*body*show-.267*catchUp);
 m.turn=mix(m.turn,a*.25,show)
}
function pedalPole(m,a,hint){
 const {hold,splay}=m.bikeAir,f=m.gear.pegs.frame;
 const v=[0,1,2].map(i=>a*splay*f[4*i]+.23*f[4*i+1]-f[4*i+2]);
 return mixPoint(hint,[0,1,2].map(i=>dot3(axisOf(M,i),v)),hold)
}
function cycleElbow(m,i,a,hint){
 const {hold,bar}=m.bikeAir;
 const across=i===8?step(.125,1.684,abs(bar)):0;
 const arm=m.bikeAir.a*a;
 const wide=[a*.991,.019,.619];
 // During the X-up one forearm crosses high, the other below it.
 const overlap=arm>0?[-a*.38,-1.57,-1.07]:[-a*.288,.892,-.953];
 return mixPoint(hint,mixPoint(wide,overlap,across),hold)
}
// Lateral speed loads the outside contact. The sprung body and steering
// follow different parts of the same turn, including a mid-swipe reversal.
function frontierSteering(p,o){
 const r=p.ride,i=o.index;
 const pass=(1-(p.fall||0))*(1-step(.029,.439,o.cross||0));
 const drive=r.transfer;
 const corner=clamp(.575*r.bank+.422*(p.roll||0)+.284*drive,-1,1)*pass;
 const steering=clamp(.719*r.steer+.514*drive,-1,1);
 // The stern or tail slides farther out than the steering axis. Share the
 // actual angle with the wake, ski grooves and rear truck spray.
 const slip=o.wild.water?(i===2?.132:i===4?.082:.055):i===7?.084:i===9?.081:i===11?.138:0;
 return {pass,corner,steering,crab:-slip*corner}
}
function frontierRidePose(m,p,o){
 const r=p.ride,rig=o.index;
 const {pass,corner,steering,crab}=frontierSteering(p,o);
 // Leave the pedals and grips together. The route hop leads the
 // release for the camera, so compress against the seat first.
 if(o.hop&&rig!==7&&!o.studio){
  const launch=step(.478,0,abs(o.dt))*(o.wild.water&&o.other.water?.56:1.08);
  m.base+=launch-o.hop
 }
 // Plant before leaving each cockpit, then draw the knees up over the rim.
 if(o.cross&&!o.studio){
  const water=o.wild.water||o.other.water;
  const spring=m.transfer=step(.054,.369,o.cross);
  m.transferGrip=step(0,.088,o.cross);
  m.base+=(water?.341:.143)*spring;
  // Fold the heels under the hips before the departing controls
  // pass under them. Vault from the bucket of the three-wheeler.
  if(o.dt<0&&(o.wild.cycle||rig===9||rig===5||rig===2)){
   m.clearBar=step(.068,.172,o.cross)*step(.461,.316,o.cross);
   if(rig===5)m.base+=.262*m.clearBar
  }
  m.hips+=.134*spring*(o.kart+o.jet);
  m.lean-=spring*(.263-.198*o.fly);
  m.roll+=.081*spring;
  m.shoulder+=.208*spring
 }
 const push=r.effort;
 const grip=(r.grip??1)*pass;
 // The crouch is already eased. A second full smoothstep across half
 // that range could snap a paddle through a shoulder on a quick dive.
 const dip=clamp(m.duck/.541);
 const load=abs(corner),tuck=(o.wild.water||rig===5||rig===7||rig===9?
  dip*(1.477-.477*dip):step(.012,.489,m.duck))*pass;
 const lean=corner*(.46+.54*grip);
 m.corner=corner;
 m.tuckLoad=tuck;
 m.steering=steering;
 m.chassisRoll=0;m.chassisLift=0;m.crab=crab;
 if(o.wild.cycle){
  const bmx=rig===0,road=rig===1,moto=rig===6;
  // Lean around the contact line. The crown of a narrow road tire and
  // the outer tread blocks of a knobby tire have different support radii.
  const roll=-(moto?.472:bmx?.362:road?.448:.426)*lean;
  const radius=bmx?.265:.345,thick=road?.61:moto?2.18:bmx?1.16:1.42;
  const tire=(moto||rig===8)?.0114+.0775*radius*thick*abs(sin(roll)):
   radius*(Math.hypot(.09*cos(roll),.093*thick*sin(roll))-.09*cos(roll));
  m.chassisRoll=roll;m.chassisLift=tire;
  // Hinge from the saddle instead of stacking the vehicle duck, generic
  // crouch and bike lean. Rearward weight keeps the sternum above the
  // stem, and the head stays up to sight the exit below a gate.
  const fold=.961*step(.01,.485,m.duck)+.039*step(.45,1,m.duck);
  const z=.072+(bmx?.143:moto?.096:road?.136:.217)*fold+.014*load;
  const high=(moto?1.146:1.121)+.036*(1-fold)*(bmx||rig===8?1:.35);
  const stroke=moto?0:-.008*cos(2*crankAngle(rig));
  const rise=high+stroke*(1-fold)-.009*load-.013*push;
  m.cycleYaw=r.yaw*pass;
  m.cyclePitch=.167*m.leap*cos(m.jumpPhase*PI)*pass;
  m.cycleBack=z*pass;
  m.hips=mix(m.hips,tire+rise*cos(roll),pass);
  m.pelvis=mix(m.pelvis,-sin(roll)*rise+
   (road?.013:moto?.044:.034)*corner,pass);
  m.roll=mix(m.roll,roll-mix(moto?.172:road?.124:.139,.062,fold)*lean,pass);
  const normal=(road?.781:bmx?.599:moto?.616:.692)+.095*load+.067*push;
  const flat=road?1.279:moto?1.173:bmx?1.213:1.241;
  m.lean=mix(m.lean,-mix(normal,flat,fold)-.021*m.leap,pass);
  m.neckLift=(.095+.224*fold)*pass;
  m.shoulder=mix(m.shoulder,-.045*r.steer-(moto?.088:road?.053:.064)*corner,pass);
  m.turn=mix(m.turn,corner,pass);
  if(p===runner&&!o.studio&&line.wheelie>.0001&&(bmx||moto||rig===8)){
   // Keep pedalling as the chest comes up and the hips settle back.
   const pull=line.wheelie;
   m.wheelie=pull*(moto?.362:bmx?.457:.385);
   m.rearHub=tire+radius*cos(roll);
   m.rearOffset=-radius*sin(roll);
   // Turn the raised wheel inwards and shift the rider across to balance.
   const turn=pull*(line.forks.get(section(o.s).start)?.skill?.l||1);
   m.balance=turn*(moto?.48:.41);
   m.steering-=1.18*turn;
   m.roll-=.20*turn;
   m.pelvis+=.043*turn;
   m.cycleBack+=pull*(moto?.031:.057);
   m.lean+=pull*(moto?.245:.36)
  }
  if(m.air)cycleAir(m,rig)
 }else if(o.wild.water){
  const fan=rig===2,raft=rig===4;
  const roll=r.roll-(fan?.214:raft?.146:.307)*lean;
  m.chassisRoll=roll;
  m.yaw+=m.crab;
  m.roll=mix(m.roll,roll-(fan?.22:raft?.282:.191)*lean,pass);
  m.pelvis=mix(m.pelvis,(fan?.184:.117)*lean-.46*r.roll,pass);
  m.hips-=.043*load+.055*tuck;
  m.lean-=.094*load+.313*tuck;
  m.shoulder-=(fan?.124:.092)*corner;
  m.cycleYaw=(r.yaw+m.crab)*pass;
  m.cyclePitch=bowAngle(p)*pass;
  if(fan){
   m.cycleBack=.059*tuck;
   m.lean-=m.cyclePitch
  }else{
   m.lean+=(.326*m.compressed+.132*load)*pass;
   m.shoulder=mix(m.shoulder,.063*corner,pass);
   m.roll=mix(m.roll,roll-.148*lean,pass);
   m.pelvis=mix(m.pelvis,.078*lean-.39*r.roll,pass)
  }
 }else if(rig===5){
  // The pilot hikes out while the mast unloads. The three wheels stay flat.
  m.pelvis+=.093*lean;
  m.roll-=.336*lean;
  m.hips-=.037*load+.072*tuck;
  m.lean-=.093*load+.362*tuck;
  m.cycleYaw=r.yaw*pass;
  m.cyclePitch=.167*m.leap*cos(m.jumpPhase*PI)*pass;
  m.cycleBack=.113*tuck;
  m.pelvis=mix(m.pelvis,.071*lean,pass);
  m.roll=mix(m.roll,-.289*lean,pass);
  m.shoulder=mix(m.shoulder,-.116*r.steer,pass)
 }else if(rig===7){
  // The wing banks around its suspension point, the pilot shifts underneath.
  m.chassisRoll=-.554*corner*(1-.792*tuck);
  m.yaw+=m.crab;
  // Follow the control frame through the first half of a duck,
  // then settle beneath the keel without overreaching on a turn.
  m.hips-=.202*tuck+.231*(tuck-m.duck*pass);
  m.cycleYaw=(r.yaw+m.crab)*pass;
  m.yaw=mix(m.yaw,m.cycleYaw,pass);
  m.pelvis=mix(m.pelvis,.044*corner,pass);
  m.roll=mix(m.roll,-.592*corner,pass);
  m.shoulder=mix(m.shoulder,-.045*corner,pass)
 }else if(rig===9){
  // Counterweight the sled on the inside running board, skis still planted.
  m.pelvis=mix(m.pelvis,.092*lean,pass);
  m.roll=mix(m.roll,-.324*lean,pass);
  m.hips=mix(m.hips,1.102-.029*load-.012*tuck,pass);
  m.cyclePitch=.167*m.leap*cos(m.jumpPhase*PI)*pass;
  m.cycleBack=(.092+.157*tuck+.039*load)*pass;
  m.lean-=.119*load+.195*tuck;
  m.shoulder=mix(m.shoulder,-.12*r.steer,pass);
  m.cycleYaw=(r.yaw+m.crab)*pass;
  m.yaw+=m.crab
 }else if(rig===10){
  m.turn=mix(m.turn,clamp(1.39*corner,-1,1),pass);
  m.pelvis+=.164*lean;
  m.roll-=.351*lean;
  m.hips-=.153*load+.052*push+.08*tuck;
  m.lean-=.16*load+.163*tuck+.393*(tuck-m.duck*pass);
  m.shoulder-=.283*corner
 }else if(rig===11){
  m.turn=mix(m.turn,clamp(1.286*corner,-1,1),pass);
  m.pelvis+=.126*lean;
  m.roll-=.31*lean;
  m.hips-=.119*load+.056*push+.047*tuck;
  m.lean-=.128*load+.111*tuck+.418*(tuck-m.duck*pass);
  m.shoulder-=.321*corner;
  m.yaw+=m.crab
 }
 if(m.air&&!o.wild.cycle)frontierAirPose(m,p,o);
 if(p===runner&&!o.studio&&line.thrust>.001)frontierBoostPose(m,o);
 // Leave room over the bar as the shoulders drop. A tight turn, boost
 // and the last jolt of a landing can stack over a full crouch.
 if(rig===5){
  const low=step(.279,.668,-m.lean)*pass;
  m.spine=(m.spine||0)+.11*r.bank*pass;
  m.hips+=pass*max(0,.535-m.hips);
  m.roll=mix(m.roll,-.197*lean,.681*low*tuck)
 }
 const flat=rig===9?.932:rig===2?.622:rig===5?.342:rig===7?1.576:o.wild.water?.326+.285*tuck:0;
 if(flat){
  if(m.lean<-flat)m.lean=mix(m.lean,-flat-.084*Math.tanh((-m.lean-flat)/.084),pass);
  m.neckLift=(m.neckLift||0)+.145*tuck
 }
}
