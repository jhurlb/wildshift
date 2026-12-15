'use strict';
// Sculpt the snow from nested grids. The middle and top lumps are packed
// down slightly where they meet, so the head sits inside the wool scarf.
const packedSnow=refinements((n,parent)=>roundedRock(n,.011,.96,parent),5);
const snowHat=loft([[-.056,.4],[.05,.446],[.141,.436],[.23,.388],[.308,.312],[.376,.225],[.407,.014]],32,.017);
const snowWrap=loft([[-.107,.281],[-.106,.441],[-.062,.467],[.028,.465],[.103,.429],[.112,.266]],26,.011);
function snowman(variant=0){
 const [wool,stripe]=[[0xb32615,0xffce58],[0x087477,0xffd797],[0x232f53,0xfa6429],[0xda4c15,0xffefd2]][variant%4];
 const lean=variant%2?1:-1,coal=0x232029,wood=0x62402b;
 const detail=geomLevel(abs(M[11]),8,26,69);
 function pack(x,y,z,w,h,d,color=0xedf6ff){drawLOD(packedSnow,detail,x,y,z,w,h,d,color,2.69)}
 pack(0,.513,0,1.54,1.42,1.4,0xd6e9fe);
 pack(.021*lean,1.438,0,1.195,1.18,1.16);
 pack(0,2.29,.018,.977,.971,.96,0xf3faff);
 for(let j=0;j<3;j++){
  const h=.222*(j-1);
  draw(rock,.053*lean,1.438+h,.573*sqrt(1-(h/.59)**2),.122,.126,.105,coal,3.24)
 }
 for(const a of signs){
  const joint=[a*.83,1.63,.04],fork=[a*1.035,1.846,a*.081];
  rod([a*.41,1.48,0],joint,.106,wood,.74,8,3.03);
  rod(joint,fork,.081,wood,.71,8,3.03);
  rod(fork,[a*1.138,2.121,a*.113],.059,wood,.56,7,3.03);
  rod(fork,[a*1.286,1.926,a*.055],.048,wood,.64,7,3.03);
  rod(joint,[a*.829,1.877,.044],.054,wood,.52,7,3.03);
  ball(a*.165,2.363,.462,.117,.135,.091,coal,3.18);
  ball(a*.165-.017,2.384,.503,.026,.026,.014,cream)
 }
 // A crooked carrot and a crescent of embedded charcoal chips.
 rod([0,2.268,.438],[.077*lean,2.29,.914],.175,0xff6721,.063,14,3.02);
 for(let j=-2;j<=2;j++){
  const x=j*.094,y=-.154+.017*j*j;
  draw(rock,x,2.29+y,.012+sqrt(.234-x*x-y*y),.073,.079,.071,coal,3.23)
 }
 at(0,1.923,.012,0,0,.075*lean,()=>{
  draw(snowWrap,0,0,0,1,1,1,wool,3.65);
  draw(snowWrap,0,.023,0,1.018,.155,1.018,stripe,3.65)
 });
 at(.295*lean,1.897,.353,-.341,0,.29*lean,()=>{
  // The tail follows the curved chest, with loose wool tassels.
  const knot=[0,0,0],fold=[0,-.251,.035],tail=[.045*lean,-.622,-.041];
  beam(knot,fold,.211,wool,form.jacket,.116,3.64);
  beam(fold,tail,.218,wool,form.jacket,.118,3.64);
  ball(0,-.242,.033,.208,.097,.106,wool,3.64);
  ball(0,.018,-.018,.295,.216,.226,wool,3.64);
  for(let j=-2;j<=2;j++){
   const x=tail[0]+j*.035;
   rod([x,-.58,-.037],[x+.039*lean,-.728+.023*cos(j),-.055],.026,j%2?stripe:wool,.76,6,3.64)
  }
 });
 at(0,2.552,.017,0,0,-.136*lean,()=>{
  draw(snowHat,0,0,0,1,1,1,wool,3.65);
  draw(snowWrap,0,.008,0,1.038,.87,1.038,wool,3.65);
  draw(snowWrap,0,.024,0,1.049,.225,1.049,stripe,3.66);
  pack(.026*lean,.441,0,.247,.229,.251,stripe)
 })
}

// The visitor stands halfway between rows on an open patch of snow.
// Pick once during generation. Scenery, animation and sound share this mark.
function chooseYeti(sec,plan){
 const options=[],reserve=[];
 for(let j=2;j<plan.rows.length-1;j++){
  const prev=plan.rows[j],s=(prev.s+plan.rows[j+1].s)*.5,u=s-sec.start;
  if(u<.106*sec.len||s>(plan.event[0]?.s??sec.finish)-2.32*speedAt(s))continue;
  if(abs(mod(u-62+48,96)-48)<13)continue;
  if([plan.gate,plan.mid,plan.skill].some(q=>abs(s-q.s)<speedAt(s)*1.22))continue;
  const lodge=lodgeSite(sec,u);
  for(const side of signs){
   if(lodge?.side===side&&abs(lodge.delta)<21)continue;
   const blocked=hazards.some(h=>h.s===prev.s&&h.l===side);
   (blocked?reserve:options).push({s,side})
  }
 }
 const sites=options.length?options:reserve;
 const spot=sites[floor(Math.random()*sites.length)];
 if(spot)return {...spot,at:timeAt(spot.s),x:spot.side*6.69}
}
function yetiClearing(sec,s,side,approach=10){
 const visitor=line?.forks.get(sec.start)?.yeti;
 return visitor?.side===side&&visitor.s-s<approach&&s-visitor.s<10
}
// Shaggy upper coat with long, swept locks overlapping the shoulders.
const yetiCoat=loft([[-.17,.13],[0,.54,.44],[.23,.606,.485],[.65,.774,.546],[1.05,.984,.638],
 [1.37,1.083,.653,-.056],[1.551,.906,.625,-.121],[1.748,.623,.464,-.119],[1.88,.12,.1]],36,.034);
const tuft=loft([[-.487,.042,.023,.11],[-.26,.361,.19,.088],[.06,.419,.27],[.282,.399,.246],[.471,.08,.047]],9,.042);
const pelt=loft([[-.568,.072],[-.456,.361],[-.236,.484],[.024,.489],[.322,.409],[.499,.22],[.56,.052]],18,.058);
const fur=0xd9e6e9,ruff=0xede8dc,undercoat=0xa3b8c7,yetiSkin=0x38405a;
function lock(x,y,z,w,length,angle,color,twist=0){
 at(x,y,z,.033,twist,angle,()=>draw(tuft,0,0,0,w,length,w,color,5.64))
}
function yetiHead(open,t,breath){
 const dark=0x1b1d2d;
 draw(pelt,0,.075,-.071,1.369,1.434,1.254,fur,5.64);
 ball(0,-.003,.273,1.012,1.071,.72,yetiSkin,3.18);
 // The muzzle lifts and the hinged lower jaw drops with the bellow.
 const jaw=-.325-.24*open;
 ball(0,jaw+.121*open,.596,.625,.112+.367*open,.267,0x260f21);
 ball(0,jaw,.632,.683,.227,.311,yetiSkin,3.18);
 ball(0,jaw+.069,.694,.429,.122,.192,0x994451);
 for(const a of signs){
  ball(.526*a,.077,.021,.296,.422,.148,undercoat,5.64);
  for(let j=0;j<4;j++){
   const u=j/3;
   lock(a*(.455+.08*sin(j)),.131-.179*j,.254-.06*sin(j),.451-.104*u,.69+.2*u,a*(.74-.57*u),j%2?fur:ruff,a*.76)
  }
  ball(a*.202,.091,.58,.32,.212,.147,dark);
  ball(a*.198,.08,.647,.155,.109,.053,0xfdb139,3.93);
  ball(a*.188,.081,.673,.042,.079,.024,ink);
  at(a*.23,.208,.533,0,0,a*(.26+open*.11),()=>ball(0,0,0,.556,.204,.276,ruff,5.64));
  ball(a*.176,-.164,.586,.356,.194,.272,0x636675,3.18);
  rod([a*.224,-.209,.724],[a*.198,-.354-.022*open,.74],.097,cream,.09,10);
  rod([a*.254,jaw+.012,.718],[a*.284,jaw+.16,.732],.075,cream,.1,10);
  for(let j=0;j<2;j++)ball(a*(.043+.082*j),-.229,.731,.077,.094,.051,cream)
 }
 ball(0,-.067,.682,.382,.199,.181,dark);
 for(const a of signs)ball(a*.088,-.083,.752,.091,.058,.071,ink);
 for(let j=-2;j<=2;j++)lock(.14*j,.454-.044*abs(j),.286,.279,.58,.16*j,ruff,j*.24)
 if(breath&&open>.05){
  const old=occlusion;
  for(let j=0;j<7;j++){
   const age=mod(1.62*t+j*.143,1),span=.192+.671*age;
   occlusion=1-(1-old)*open*.27*sin(PI*age);
   draw(softPuff,.17*sin(j*1.72)*age,-.37+.11*age,.813+1.86*age,span,.64*span,span*1.43,0xc7deee,8.32)
  }
  occlusion=old
 }
}
function yetiModel(t,turn=0,breath=false){
 const rise=step(-1.08,-.421,t)*step(1.52,.657,t);
 const reach=step(-.7,-.121,t)*step(1.08,.353,t);
 const open=step(-.516,-.172,t)*step(.759,.236,t)*(.938+.062*cos(32*t));
 const sway=.042*sin(3.91*t);
 ball(0,1.198,0,1.45,.939,1.085,undercoat,5.64);
 for(const a of signs){
  const hip=[a*.382,1.294,0],knee=[a*.527,.711,.142],ankle=[a*.63,.217,.041];
  beam(hip,knee,.824,undercoat,pelt,.81,5.64);
  beam(knee,ankle,.718,fur,pelt,.681,5.64);
  ball(...knee,.676,.668,.716,fur,5.64);
  ball(...ankle,.636,.435,.627,undercoat,5.64);
  ball(a*.629,.138,.239,.739,.319,.879,yetiSkin,3.18);
  for(let j=-1;j<=1;j++)ball(a*(.631+.18*j),.116,.61,.193,.192,.293,0x53546a,3.18);
  for(let j=0;j<3;j++)lock(a*(.47+.158*j),.545,.323,.312,.579,a*(.13+.12*j),fur,a*j*.44)
 }
 at(0,1.121+.154*rise+.023*cos(t*3.8),0,.204-.219*rise+.075*reach,turn*.33,sway,()=>{
  draw(yetiCoat,0,0,0,1,1,1,undercoat,5.64);
  ball(0,1.202,-.106,2.272,1.531,1.349,fur,5.64);
  ball(0,.847,.237,1.68,1.107,.868,fur,5.64);
  ball(0,1.147,-.289,1.834,1.261,1.014,fur,5.64);
  for(let j=-4;j<=4;j++){
   const u=abs(j)/4;
   const l=.045*sin(j*7.38);
   lock(.177*j,.728+.203*u+l,.582-.246*u,.481,.748+l,j*.121,fur,j*.181);
   lock(.182*j,1.046+.282*u+l,.613-.226*u,.53,.698-l,j*.148,ruff,j*.221);
   lock(.184*j,1.017+.284*u+l,-.706+.282*u,.51,.889,.103*j,fur,PI-j*.188)
  }
  for(const a of signs){
   const shoulder=[a*.96,1.386,.021],elbow=[a*(1.257+.275*reach),.608+.553*reach,.181],
    wrist=[a*(1.245+.392*reach),-.078+1.977*reach,.599+.18*rise+.244*sin(PI*reach)];
   ball(...shoulder,.97,1.079,1.044,fur,5.64);
   beam(shoulder,elbow,.811,fur,pelt,.839,5.64);
   ball(...elbow,.648,.67,.713,undercoat,5.64);
   beam(elbow,wrist,.742,undercoat,pelt,.796,5.64);
   for(let j=0;j<4;j++){
    const u=j/3;
    lock(a*(.817+.441*u),1.42-.186*u,.364-.125*u,.472,.798,a*(.18+.31*u),ruff,a*u);
    lock(elbow[0]+a*.164,.767-.121*u+.549*reach,elbow[2]+.166*u,.366,.61,a*(.346+.213*u),fur,a*(1-u))
   }
   at(...wrist,-.14-.32*reach,0,a*2.51*reach,()=>{
    ball(0,-.053,0,.53,.515,.422,yetiSkin,3.18);
    for(let j=-1;j<=2;j++){
     const x=(j-.5)*.107;
     rod([x,-.138,.104],[x*1.31,-.397+.028*abs(j),.157],.128,yetiSkin,.84,8,3.18);
     ball(x*1.31,-.369+.028*abs(j),.164,.117,.134,.125,0x56536a)
    }
    ball(-.234*a,-.082,.124,.2,.326,.183,0x53546a)
   })
  }
  at(0,1.664+.077*rise,.42,.037-.264*open,turn*.65,-sway,()=>yetiHead(open,t,breath))
 })
}
const yetiTime=v=>timeAt(D)-v.at;
function drawYeti(v){
 const z=D-v.s;
 if(z< -117||z>6)return;
 const saved=occlusion,t=yetiTime(v);
 occlusion=max(step(78,117,-z),step(1,6,z));
 const yaw=atan2(runner.x-v.x,max(1,-z));
 at(v.x,height(v.s)-trackY,z,tilt(v.s),0,0,()=>{
  draw(packedSnow[1],0,-.191,0,3.78,.757,4.71,0xd4e6f9,2.69);
  at(0,.077,0,0,-.288*v.side,0,()=>{
   for(const a of signs)draw(packedSnow[0],a*.622,.017,.11,1.04,.324,1.29,0xdfeffa,2.69);
   yetiModel(t,yaw+.288*v.side,true)
  });
 },1.084);
 occlusion=saved
}
