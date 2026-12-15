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
function bicycleWheel(x,y,z,r,thick,accent){
 at(x,y,z,-D/r,0,0,()=>{
  draw(racingRim,0,0,0,r*thick,r,r,ink,4.12);
  draw(racingRim,0,0,0,r*.81,r*.834,r*.834,graphite,6.52);
  rod([-.09,0,0],[.09,0,0],.082,alloy,1,12,6.5);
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
function cycleModel(i,r,gear,p){
 const moto=i===6,bmx=i===0,road=i===1;
 const wheel=bmx?.265:.345,span=moto?.714:road?.541:.59;
 const tireWidth=road?.61:moto?2.18:bmx?1.16:1.42;
 const c=road?0xaed9df:moto?vermilion:bmx?0xd6a92f:0x399b8e;
 const seat=moto?.961:.935,crank=[0,.337,.067],head=[0,.79,-.411],saddle=[0,seat,.104];
 const pipe=(a,b,w=.057,col=c)=>rod(a,b,w,col,1,12,4.03);
 const hub=[0,wheel,span];
 bicycleWheel(...hub,wheel,tireWidth,c);
 at(0,0,-span,0,-.23*r.steer,0,()=>bicycleWheel(0,wheel,0,wheel,tireWidth,c));
 pipe(crank,head,.089);pipe(crank,saddle,.061,graphite);pipe(head,saddle,.061);
 for(const a of signs){
  const rear=[.091*a,wheel,span],front=[.084*a,wheel,-span];
  pipe(rear,saddle,.033);pipe(rear,crank,.031,graphite);
  pipe(head,front,.052,graphite);
  pipe(front,mixPoint(front,head,.57),.034,alloy);
  if(!road&&!bmx)pipe(rear,[a*.124,.593,.117],.057,alloy)
 }
 round(0,seat,.106,moto?.325:.227,.116,moto?.7:.321,.05,carbon,4.12);
 pipe(head,[0,1.083,-.46],.049,alloy);
 grabBar(gear,road?1.03:1.129,-.44,road?.254:.355,r.steer);
 if(moto){
  round(0,.552,.014,.327,.429,.49,.09,graphite,4.32);
  for(let j=0;j<7;j++)box(0,.49+j*.036,.054,.391,.016,.334,alloy,6.52);
  rod([.167,.516,.18],[.218,.83,.699],.114,alloy,1.34,14,6.5);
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
  // High mudguard, number board, shock tubes and an exhaust shield.
  at(0,.813,-.677,.139,0,0,()=>round(0,0,0,.239,.069,.669,.03,c,4.02));
  at(0,.924,-.519,-.21,0,0,()=>{
   round(0,0,0,.352,.314,.074,.061,cream,4.02);
   box(0,0,-.042,.16,.11,.021,carbon,6.29)
  });
  for(const a of signs){
   rod([a*.091,.346,-span],[a*.091,.832,-.411],.067,0xc69853,1,12,6.52);
   round(.238*a,.658,.106,.026,.203,.3,.012,cream,4.01)
  }
 }
 const pedals=[];
 const phase=moto?0:time*(road?9:7.7)+.4;
 for(const a of signs){
  const y=.336+(moto?0:a*cos(phase)*.153),z=.067+(moto?0:a*sin(phase)*.153);
  const x=a*(moto?.265:.172);
  pipe([0,.337,.067],[x,y,z],.044,alloy);
  box(x,y,z,.143,.032,.118,ink,4.12);
  pedals.push([x,y+.115,z+.065])
 }
 gear.pegs={frame:M,points:pedals}
}
function oars(gear,r){
 const t=r.stroke;
 at(0,.852+.052*cos(t*2),-.501-.053*sin(t),0,.66*cos(t),.49*sin(t),()=>{
  rod([-1.4,0,0],[1.4,0,0],.042,graphite,1,14,6.29);
  for(let a of signs){
   rod([a*.278,0,0],[a*.444,0,0],.05,ink);
   ball(a*1.241,0,0,.54,.246,.054,0xf58032,4.03)
  }
  gear.bars={frame:M,points:[[-.36,0,0],[.36,0,0]]}
 })
}
function waterRig(i,r,gear){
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
  oars(gear,r)
 }else{
  for(let a of signs)rod([.44*a,.21,.787],[.21*a,.994,1.006],.078,alloy);
  at(0,1.04,1.02,0,0,0,()=>{
   for(let j=0;j<20;j++){
    const ring=n=>[sin(n*PI/10)*.708,cos(n*PI/10)*.708,.052];
    rod(ring(j),ring(j+1),.031,alloy);
    if(!(j%2))rod([0,0,.054],ring(j),.011,ink)
   }
   for(let j=0;j<3;j++)at(0,0,-.044,0,0,time*35+j*TAU/3,()=>{
    round(0,.364,0,.116,.608,.062,.027,graphite);
    box(0,.621,0,.119,.075,.072,orange)
   });
   ball(0,0,0,.304,.304,.317,ink,4.12)
  });
  rod([0,.24,-.65],[0,1.076,-.49],.064,graphite);
  grabBar(gear,1.146,-.47,.363,r.steer);
  gear.pegs={frame:M,points:signs.map(a=>[a*.364,.347,-.086])}
 }
}
// The luff lies directly on the mast. Tension and wind bow the
// leech outwards, with sewn battens crossing the curved panels.
function sailPanel(u,v){
 const full=.185*sin(PI*u);
 return [v*(1.44*(1-u)+full),.624+u*2.8,.05*u+.19*sin(v*PI)*(1-u)]
}
function sailStrip(j){
 const out=[];
 for(let n=0;n<8;n++){
  const p=(a,b)=>sailPanel((j+a)/9,(n+b)/8);
  quad(out,p(0,0),p(0,1),p(1,1),p(1,0));
  quad(out,p(0,0),p(1,0),p(1,1),p(0,1))
 }
 return mesh(out)
}
const canvasStrips=Array.from({length:9},(_,i)=>sailStrip(i));
function sailCart(r,gear){
 round(0,.244,0,.821,.259,1.91,.096,0x147783,4.02);
 rod([-1.03,.233,.59],[1.03,.233,.59],.066,alloy);
 for(let a of signs)tire(a,.235,.59,.234,.151,cream,D);
 tire(.001,.235,-1.04,.234,.122,cream,D);
 round(0,.382,.134,.628,.096,.521,.04,ink,4.12);
 at(0,.59,.38,.251,0,0,()=>round(0,0,0,.61,.54,.083,.04,carbon,4.12));
 for(let a of signs){
  rod([a*.291,.39,-.528],[a*.97,.218,.589],.059,alloy);
  rod([0,3.39,-.708],[a*.89,.27,.589],.009,graphite,1,5);
  rod([a*.317,.405,-.616],[a*.318,.261,-.802],.054,graphite)
 }
 const yaw=.61+.213*r.steer;
 rod([1.454*cos(yaw),.62,-.766-1.454*sin(yaw)],[.76,.235,.59],.017,graphite);
 at(0,0,-.766,0,yaw,0,()=>{
  rod([0,.241,0],[0,3.46,.051],.063,graphite,.72,14);
  for(let j=0;j<9;j++){
   draw(canvasStrips[j],0,0,0,1,1,1,j===7||j===1?0x197788:j===2||j===8?cream:0xe9a139,3.63);
   if(j%2===0)rod(sailPanel(j/9,0),sailPanel(j/9,1),.019,linen,1,6)
  }
  rod([0,.62,0],[1.454,.62,0],.038,ink);
 });
 grabBar(gear,.828,-.582,.27,r.steer);
 gear.pegs={frame:M,points:signs.map(a=>[a*.279,.426,-.738])}
}
const sledBody=hullMesh([[-1.19,0,0,.34],[-1.06,.228,.111,.417],[-.78,.389,.334,.548],
 [-.344,.415,.366,.544],[.079,.306,.256,.531],[.74,.312,.194,.47],[1.149,.266,.072,.679],[1.22,0,0,.71]],22,3,.76);
function snowSled(r,gear){
 hull(sledBody,0x197689);
 at(0,.464,-.291,-.083,0,0,()=>hull(sledBody,orange),.96,.64,.654);
 at(0,.877,-.597,-.41,0,0,()=>round(0,0,0,.601,.431,.067,.079,0x38495a,3.84));
 at(0,.833,.312,.078,0,0,()=>round(0,0,0,.439,.218,.95,.094,ink,4.12));
 round(0,.18,.504,.519,.302,1.169,.124,carbon,4.12);
 round(0,.675,1.113,.362,.066,.09,.03,berry,3.94);
 for(let j=0;j<10;j++)
  box(0,.047,.031+.112*mod(j-D*8.93,10),.551,.069,.042,ink,4.12);
 for(const a of signs){
  rod([0,.52,-.63],[a*.471,.096,-.8],.067,graphite);
  rod([a*.24,.551,-.514],[a*.471,.096,-.8],.049,alloy,1,10,6.52);
  at(a*.47,.067,-.791,0,-.246*r.steer,0,()=>{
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
 grabBar(gear,1.189,-.491,.378,r.steer);
 gear.pegs={frame:M,points:signs.map(a=>[a*.424,.437,.038])}
}
function deltaWing(gear){
 for(const a of signs){
  at(0,2.42,-.375,0,0,a*.12,()=>wing(gliderCloth,a,a===1?0xe29130:cream,3.63));
  rod([0,2.41,-.721],[a*.79,1.32,-1.04],.044,alloy);
  rod([a*.771,1.32,-1.04],[a*2.61,2.74,.14],.012,ink);
  rod([0,2.43,-.58],[a*.152,1.61,0],.054,graphite)
 }
 rod([-.79,1.32,-1.04],[.79,1.32,-1.04],.054,ink);
 gear.bars={frame:M,points:signs.map(a=>[a*.46,1.32,-1.04])}
}
function wildGear(p,o,m){
 const r=p.ride,gear=m.gear;
 const phase=o.dt;
 for(const next of [false,true]){
  const w=next?o.other:o.wild,i=frontier.indexOf(w);
  if(i===10||next&&o.cross<=0)continue;
  const a=next?o.cross:1-o.cross;
  const leaving=next?phase>0:phase<0;
  const entry=o.cross?(leaving?1:-1)*21*max(0,.36+(leaving?phase:-phase))**2:0;
  const seat=w.water?r.heave:0;
  const lean=w.cycle?-.204*r.bank:w.water?r.roll-.146*r.bank:i===7?-.35*r.bank:0;
  const mount=next?{}:gear;
  // Gear approaches along the course as the rider springs between seats.
  const v=next?step(0,.19,a):1;
  const old=occlusion;
  occlusion=1-(1-old)*v;
  at(0,m.jump+seat+(i===7?o.hop*1.56:0),entry,w.water?bowAngle(p):.167*m.leap*cos(m.jumpPhase*PI),r.yaw,lean,()=>{
   if(w.cycle)cycleModel(i,r,mount,p);
   if(w.water)waterRig(i,r,mount);
   if(i===5)sailCart(r,mount);
   if(i===7)deltaWing(mount);
   if(i===9)snowSled(r,mount);
   if(i===11)at(0,0,0,0,0,0,()=>skateDeck(r,mount),1,1,1.34)
  });
  occlusion=old
 }
 gear.lock=1-step(0,.4,o.cross)
}
function iceBlade(){
 for(let z of [-.117,.084])box(0,-.045,z,.056,.083,.069,carbon,4.12);
 round(0,-.092,-.047,.015,.055,.409,.007,alloy,6.52)
}
