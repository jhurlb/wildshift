'use strict';
// The cross streets are always open. Each address reserves space for
// the entire scene, including a second car behind the leading one.
const streetLength={car:4.106,bus:7.877,tram:10.49,work:1.147,scaffold:1.825,
 pursuit:10.176,stop:9.619,engine:7.568,fire:9.804};
// On a bend the first coins in the safe lane can cover both headlights
// one lane over. Check once when laying the row, from the previous lane
// nine coin intervals out (about .71 s), so steering never resizes them.
function coversCar(h,previous,safe,gap){
 if(h.street!=='car')return false;
 const from=h.s-9*gap,nose=obstacleS(h,from);
 const eye=roadFrame(from).x+.76*previous*LANE;
 const car=roadFrame(nose).x+h.l*LANE;
 const guide=roadFrame(h.s-3*gap).x+safe*LANE;
 return abs(guide-mix(eye,car,(6*gap+5)/(nose-from+5)))<.72
}
function planStreet(sec,row,group){
 const h=group[0],bay=mod(row+7*sec.round,32);
 const u=h.s-sec.start,at=u/sec.len;
 const open=portPromenade({...sec,u});
 const middle=group.find(o=>!o.l);
 const side=group.find(o=>o.l<0)||group.find(o=>o.l>0&&!open);
 // The centre tracks stay clear of scaffold posts. A narrow curb
 // site can carry a gantry, a rolling site only carries small tools.
 for(let i=0;i<group.length;i++){
  const o=group[i];
  if(!o.type)o.street=mod(row+3*i+sec.round,5)<2?'bus':'car';
  else if(o.type===1)o.street='work';
  else o.street=o===side?'scaffold':'car'
 }
 if(group.length>1&&group.every(o=>o.street==='scaffold'||o.street==='work')){
  const change=group.find(o=>o!==side);
  change.street=bay%3?'car':'bus'
 }
 if(middle&&(at<.236||at>.737)&&bay%2===1)middle.street='tram';
 if(bay===0&&group.length>1)group[1].street='bus';
 if(bay===1&&middle)middle.street='car';
 // Some addresses have a second story after the ordinary rush hour.
 // A stopped crew always has a sidewalk and a genuine target window.
 const streetLevel=at<.216||at>.753;
 const curb=group.find(o=>o.l!==0);
 if([4,31].includes(bay)&&streetLevel&&side){
  const target=fireAddress(side,sec);
  if(target){side.street='fire';side.window=target}
 }else if((bay===6||bay===27)&&curb&&streetLevel){
  curb.street='stop'
 }else if([7,16,25].includes(bay)){
  (middle||h).street='pursuit'
 }else if([2,17,28].includes(bay)){
  (curb||h).street='engine'
 }
 for(const o of group){
  o.type=o.street==='work'?1:o.street==='scaffold'?2:0;
  o.bus=o.street==='bus'
 }
}
// A low-flange track set flush with the street. The conductor and its
// suspension use the same height as the collector on the cars below.
function tramWay(s,sec,cross){
 const span=sec.u===5||sec.end===5;
 // The last pair ends against the station sill.
 if(sec.end!==5)for(const a of signs){
  const x=.799*a;
  box(x,.006,0,.172,.016,10,0x171e21,6.29);
  box(x+a*.022,.014,0,.079,.012,10,0xb69e82,6.55);
  box(x-a*.056,.011,0,.023,.011,10,0x8d8b80,6.53)
 }
 const start=stageAt(s-10),end=stageAt(s+10);
 const last=span||start||end;
 if(!span){
  box(0,5.68,0,.032,.033,10,graphite,6.53);
  box(0,6.079,0,.022,.022,10,0x525053,6.53);
  if(cross)rod([0,5.68,0],[0,6.08,0],.017,graphite)
 }
 if(sec.u%60!==5&&!last)return;
 const z=start?4.98:end?-4.98:sec.end===5?4.98:sec.u===5?-4.98:0;
 for(const a of signs){
  const x=a*5.018;
  cyl(x,3.175,z,.143,6.08,graphite,.662,8,6.29);
  cyl(x,.56,z,.3,.772,ink,.697,10,6.29);
  cyl(x,6.084,z,.22,.109,alloy,1,10,6.53);
  rod([x,6.085,z],[0,5.681,z],.031,graphite,1,6,6.51);
  rod([x,6.085,z],[0,6.079,z],.027,graphite,1,6,6.51)
 }
 if(last)rod([0,5.68,z],[0,6.08,z],.053,graphite,1,8);
 if(line.forks.get(sec.start)?.feeder===s)tramFeeder(s)
}
// The flash stays at the live end of the insulator. Fragments drop
// against the sky beyond the right lane and burn out above head height.
function tramFeeder(s){
 const x=4.39,y=6.084,t=timeAt(D)-timeAt(s)+.353;
 for(let i=-2;i<=2;i++)at(x+.092*i,y,0,0,0,half,()=>{
  cyl(0,0,0,.226,.072,cream,.786,8,6.19)
 });
 rod([x+.23,y,0],[5.018,5.489,0],.081,alloy,1,6,6.52);
 if(t<=0||t>.46)return;
 const old=occlusion,pass=layer;
 layer=2;
 const flash=step(.193,.024,t)*step(0,.034,t);
 occlusion=1-(1-old)*flash;
 draw(softPuff,x-.259,y,0,1.611,1.46,1.177,0xc9f4ff,8.31);
 for(let j=0;j<35;j++){
  const age=t-.132*mod(j*.383,1);
  if(age<=0||age>.389)continue;
  const a=j*2.4,v=1.62+2.193*cos(j*3.687);
  const p=u=>[x-.259+u*v*sin(a),y-u*(5.72+3.91*sin(j*1.544)+4.9*u),u*v*cos(a)];
  occlusion=1-(1-old)*step(.389,.169,age);
  rod(p(age),p(max(0,age-.051)),.052,age<.116?0xcaedff:0xff913c,.314,5,3.94)
 }
 occlusion=old;layer=pass
}
function fleetMark(str,x,y,z,size,colour,material=4.34){
 // Thin extruded letters anchored to the body panel.
 at(x,y,z,0,0,0,()=>text3(str,0,0,0,size,colour,0,0,material),1,1,.082)
}
function tram(o,detail){
 const paint=[0x117b72,0x1b4f73,0x9b372a,0x397563][o.variant%4];
 const amber=0xffb42d,L=10.342,steel=0x18262c,lift=o.buck||0,brace=o.startle||0;
 at(0,0,-5.224,0,0,0,()=>{
  for(const z of [-3.08,3.08]){
   // The Aura stretches the suspension. Bogies stay on the two rails.
   box(0,.354-lift,z,1.902,.27,2.55,graphite,4.13);
   if(lift)for(const a of signs){
    rod([a*.816,.402-lift,z],[a*.816,.578,z],.123,alloy,1,8,6.52);
    rod([a*.816,.402-lift,z],[a*.816,.534-.53*lift,z],.191,steel,1,8,4.12)
   }
   for(const a of signs)for(const b of signs){
    at(.799*a,.324-lift,z+b*.808,0,0,half,()=>{
     cyl(0,0,0,.611,.158,steel,1,16,4.12);
     cyl(0,-a*.089,0,.45,.036,alloy,1,12,6.54);
     cyl(0,-a*.124,0,.247,.089,graphite,1,12,6.52)
    })
   }
  }
  round(0,.805,0,2.366,.778,L,.214,paint,4.04);
  round(0,1.984,-.417,2.383,1.804,L-.974,.248,0xf1dfad,4.34);
  round(0,2.047,-.417,2.405,1.304,L-.896,.193,0x183641,3.84);
  round(0,2.959,0,2.403,.318,L-.186,.132,paint,4.04);
  round(0,3.12,.024,2.195,.217,9.833,.104,0xe2d5b0,4.31);
  for(const a of signs){
   const x=a*1.206;
   box(x,1.217,0,.057,.082,9.857,amber,4.03);
   for(let j=-4;j<=4;j++)box(x,2.044,j*1.093,.061,1.345,.068,0xeedda9,4.31);
   for(const z of [-3.311,3.311]){
    round(x,1.601,z,.074,2.337,1.237,.029,steel,4.12);
    for(const b of signs){
     box(a*1.25,1.592,z+b*.287,.026,2.202,.544,paint,4.03);
     round(a*1.27,1.959,z+b*.287,.025,1.253,.464,.012,0x1b3641,3.83)
    }
    box(x,.439,z,.15,.087,1.247,alloy,6.51)
   }
   const z=5.131*a;
   for(const b of signs){
    box(b*.883,2.058,z,.096,1.379,.114,0xffebba,4.31);
    round(b*.759,.934,z+.054*a,.342,.189,.102,.039,steel,4.12);
    if(a>0)lampMist(b*.759,.94,z+.135);
    round(b*.759,.94,z+.112*a,.281,.117,.039,.018,a>0?linen:red,3.93)
   }
   box(0,.617,z+.05*a,2.173,.154,.086,steel,4.12);
   box(0,.795,z+.059*a,1.08,.163,.057,0xf5d999,4.03);
   box(0,1.264,z+.038*a,2.036,.119,.047,amber,4.14);
   round(0,2.688,z+.014*a,1.853,.388,.111,.044,steel,4.12)
  }
  // A recessed cab leaves room for a seated driver, dash and mirrors.
  round(0,1.374,4.648,2.344,.448,.972,.097,0xf2e1b5,4.31);
  round(0,2.721,4.654,2.341,.341,.963,.123,0xf2e1b5,4.31);
  for(const a of signs){
   box(a*1.102,2.047,4.606,.103,1.21,.703,0x183641,3.84);
   rod([a*1.091,2.529,4.933],[a*1.282,2.31,5.118],.047,graphite);
   round(a*1.282,2.217,5.107,.129,.269,.095,.041,graphite,4.13);
   box(a*.917,1.457,5.157,.149,.071,.028,a<0?0xffcd57:0xcedbe9,3.93)
  }
  box(0,1.611,5.012,1.953,.144,.264,graphite,4.12);
  box(0,1.607,5.159,1.912,.097,.053,0x869086,6.53);
  if(detail){
   const old=occlusion;occlusion=1-(1-old)*detail;
   fleetMark(o.offRoute?'MY BAD':'14  QUAY',0,2.687,5.212,.216,0xffc35b,3.93);
   fleetMark(String(402+o.variant),0,.954,5.193,.104,linen);
   const x=-.438;
   round(x,1.911,4.387,.482,.711,.151,.056,0x2d3541,4.12);
   ball(x,1.789,4.602,.479,.729,.384,0x275589,3.63);
   at(x,2.216,4.656,0,.104*sin(time*2.03),0,()=>guestHead(0,0,beachSkins[o.variant%4],ink,o.lostCap?0:navy,detail),.831);
   for(const b of signs){
    const v=x+b*.197,hand=[v+b*.077*brace,1.73+.545*brace,4.941-.116*brace];
    rod([v,1.975,4.625],[hand[0],hand[1]+.016,hand[2]-.023],.107,0x23446c,.883,7,3.63);
    ball(...hand,.119,.114,.115,beachSkins[o.variant%4],5.41);
    rod([b*.67,1.677,5.161],[b*.28+x*.22,2.107,5.167],.029,steel,1,6,4.13)
   }
   for(const z of [-3.21,3.21]){
    round(0,3.291,z,1.481,.19,2.029,.088,0x929c95,4.33);
    for(let i=-3;i<=3;i++)box(0,3.393,z+.215*i,1.07,.022,.13,graphite,4.12)
   }
   occlusion=old
  }
  // Diamond collector. The sliding shoe meets the wire at 5.66 m.
  box(0,3.31,0,1.139,.171,1.609,steel,4.12);
  for(const a of signs)for(const b of signs){
   const joint=[a*.375,4.472-.49*lift,(1.031+.31*lift)*b];
   rod([a*.438,3.363,.454*b],joint,.063,graphite,1,7,6.53);
   rod(joint,[a*.306,5.559-lift,0],.057,graphite,1,7,6.53)
  }
  box(0,5.586-lift,0,1.39,.112,.157,steel,4.14);
  box(0,5.655-lift,0,1.328,.017,.128,0xbc8043,6.52)
 })
}
function streetEncounter(o,s){
 const detail=o.rebound?1:portDetail(s,62,33),travel=o.s-s;
 if(o.street==='tram')return tram(o,detail);
 if(o.street==='engine'||o.street==='fire'||o.street==='pursuit'||o.street==='stop')
  return cityResponse(o,s,detail);
 if(o.street==='work'||o.street==='scaffold')return streetWorks(o,s,detail);
 traffic(o.color,o.bus,travel,headlamps(o))
}
const worksOrange=0xee561d,worksWhite=0xffedc2;
function trafficPylon(x,z,scale=1){
 at(x,.013,z,0,0,0,()=>{
  round(0,.04,0,.387,.08,.387,.032,carbon,4.12);
  const rings=[.077,.263,.374,.481,.555,.617];
  for(let j=0;j<5;j++){
   const y=rings[j],next=rings[j+1],w=.319-.414*y;
   cyl(0,(y+next)/2,0,w,next-y,j%2?worksWhite:worksOrange,(.319-.414*next)/w,12,j%2?6.23:4.03)
  }
  cyl(0,.62,0,.043,.008,graphite,1,10)
 },scale)
}
function worksBoard(y,z,down,width=2.353){
 const plate=down?.34:.354;
 // Only the facing sheet reflects the headlights. The reverse
 // exposes an unlit ribbed moulding and the two mounting sockets.
 round(0,y,z-.002,width,plate,.08,.028,0xbb4723,4.13);
 round(0,y,z+.04,width-.04,plate-.008,.004,.024,worksWhite,1.92);
 for(const a of signs){
  box(0,y+a*.109,z-.048,width-.154,.022,.015,0x8f391d,4.13);
  round(a*.824,y,z-.045,.119,.276,.012,.017,graphite,6.29);
  for(const b of signs)
   rod([a*.824,y+.081*b,z-.048],[a*.824,y+.081*b,z-.064],.047,alloy,1,6,6.51)
 }
 // Painted stripes are separate shallow solids on a rigid plank.
 for(let j=-4;j<=4;j++){
  if(down&&abs(j)<2)continue;
  beam([.237*j-.068,y-.449*plate,z+.048],[.237*j+.068,y+.449*plate,z+.048],
   .011,worksOrange,cube,.116,1.92)
 }
 if(down)for(const a of signs)
  beam([0,y-.104,z+.052],[a*.27,y+.096,z+.052],.012,ink,cube,.084,4.12);
 for(const a of signs){
  box(a*(width/2-.039),y,z,.058,plate+.016,.107,alloy,6.53);
  rod([a*.995,y,z+.047],[a*.995,y,z+.068],.045,ink,1,7,4.12)
 }
}
function streetWorks(o,s,detail){
 const v=o.variant,j=o.l;
 if(j&&detail&&!stageAt(s)){
  modelPart(13);streetCrew(o,s,detail);modelPart(0)
 }
 if(o.street==='scaffold'){
  // Only the curb lanes carry scaffolding. A steel cradle and a
  // walkable deck support the load above a clear skating passage.
  const roof=2.272;
  for(const a of signs){
   const x=1.267*a;
   for(const z of [.016,-1.634]){
    box(x,.043,z,.24,.086,.28,carbon,4.13);
    cyl(x,1.764,z,.092,3.407,alloy,1,8,6.53);
    cyl(x,.644,z,.143,1.143,0xe2a01f,1,8,4.03);
    for(let k=0;k<3;k++)cyl(x,.415+.295*k,z,.147,.109,ink,1,8,4.13);
    cyl(x,roof,z,.16,.243,graphite,1,8,4.12)
   }
   rod([x,.346,-1.634],[x,1.967,.016],.069,alloy,1,7,6.52);
   rod([x,1.967,-1.634],[x,.346,.016],.069,alloy,1,7,6.52);
   for(let y of [roof,roof+.671,roof+1.121])
    rod([x,y,-1.634],[x,y,.016],.075,graphite,1,8,6.52)
  }
  for(const z of [.027,-1.634]){
   box(0,2.067,z,2.586,.338,.205,0xd69823,6.18);
   box(0,1.903,z,2.553,.062,.251,graphite,6.29);
   for(const dy of [.657,1.122]){
    if(z<0&&v%2)modelPart(dy<1?10:11);
    rod([-1.27,roof+dy,z],[1.27,roof+dy,z],.062,alloy,1,8,6.53)
   }
   modelPart(0)
  }
  for(let i=0;i<6;i++)box(0,2.261,.159-.164-.283*i,2.676,.111,.28,0xaa7446,3.04);
  modelPart(1);
  worksBoard(2.058,.192,true);
  for(const a of signs){
   modelPart(a<0?2:3);
   box(a*1.037,2.291,.134,.174,.1,.146,graphite,6.29);
   const beacon=amberLight(o,a);
   cyl(a*1.037,2.394,.134,.116,.132,beacon,.89,10,3.94);
   lampMist(a*1.037,2.394,.225,beacon,1.124)
  }
  if(v%2===0){
   modelPart(0);
   at(.141*j,2.317,-.817,0,half*j+.406,0,()=>pedestrian(7+v,.179,null,true,6),.887);
   modelPart(4);
   round(-.684*j,2.483,-.846,.425,.332,.68,.035,0xcd4723,4.02);
   modelPart(5);
   box(-.684*j,2.633,-.846,.45,.071,.692,graphite,4.13)
  }else{
   for(let b of signs){
    modelPart(b<0?4:5);
    rod([-1,2.484,-.81+.283*b],[1,2.484,-.81+.283*b],.317,graphite,1,12,6.29);
    modelPart(b<0?6:7);
    rod([-1,2.782,-.81+.246*b],[1,2.782,-.81+.246*b],.286,0xc8803c,1,12,6.11);
    modelPart(b<0?8:9);
    box(b*.567,2.951,-.81,.079,.047,.976,worksOrange);
    box(b*.567,2.626,-.347,.079,.636,.043,worksOrange)
   }
  }
  return
 }
 const top=.066;
 // Low trench, cable drums, conduit bundles and fresh concrete forms.
 // All four versions share a reflective edge at the real jump height.
 box(0,.031,-.368,2.389,.062,1.374,0x2b2c30,3.36);
 const job=v%4;
 if(job===0){
  for(let a of signs){
   modelPart(a<0?11:12);
   trafficPylon(a*.991,-.131,1.058)
  }
  for(let i=-3;i<=3;i++){
   modelPart(i+7);
   const x=i*.215;
   box(x,.261,-.56,.197,.411,.704,0x817364,6.17);
   box(x,.527,-.581,.196,.093,.182,0x52453b,6.19)
  }
 }else if(job===1){
  for(let a of signs)for(let b of signs)
   box(.762*a,.118,-.484+.346*b,.154,.106,.287,0xa17346,3.04);
  for(let k=0;k<2;k++)for(let i=0;i<3-k;i++){
   modelPart(4+i+3*k);
   const y=.288+k*.256,z=-.179-i*.31-k*.155;
   rod([-1.115,y,z],[1.115,y,z],.292,0x8f5c35,1,14,6.55);
   for(let a of signs)rod([a*1.114,y,z],[a*1.137,y,z],.221,carbon,1,10)
  }
  for(let a of signs){
   modelPart(a<0?9:10);
   box(a*.583,.691,-.511,.128,.042,.724,0xfca527,6.23)
  }
 }else if(job===2){
  for(let j=-1;j<=1;j++)at(j*.764,top,-.44,0,0,0,()=>{
   modelPart(j+5);
   cyl(0,.329,0,.607,.658,worksOrange,1,16,4.03);
   for(const y of [.211,.47])cyl(0,y,0,.617,.132,worksWhite,1,16,6.23);
   modelPart(j+8);
   cyl(0,.668,0,.626,.049,graphite,1,16,4.12);
   cyl(.081,.695,.182,.143,.015,alloy,1,8,6.53)
  })
 }else{
  for(const a of signs){
   const x=.961*a;
   modelPart(a<0?4:5);
   trafficPylon(x,-.455,1.029);
   modelPart(a<0?6:7);
   box(a*.46,.263,-.512,.611,.395,.848,0xd59125,4.03);
   modelPart(a<0?8:9);
   box(a*.46,.493,-.512,.623,.089,.839,graphite,4.12)
  }
 }
 for(let a of signs){
  modelPart(a<0?2:3);
  const x=a*.824;
  box(x,.356,.169,.083,.597,.083,graphite,6.29);
  box(x,.114,.169,.268,.098,.272,ink,4.13);
  box(x,.733,.158,.118,.166,.097,ink,4.12);
  const beacon=amberLight(o,a);
  ball(x,.78,.233,.117,.102,.076,beacon,3.94);
  lampMist(x,.78,.331,beacon,1.124)
 }
 modelPart(1);
 worksBoard(.568,.256,false)
}
function amberLight(o,a){
 return fade(0xb44816,0xffcb55,step(.01,.659,a*sin(time*7.4+o.s)))
}

// Occupy only the sidewalk on the closed side of the roadworks. Keep
// these reservations after the collision row drops out of view.
function reserveCurbs(sec){
 const plan=line.forks.get(sec.start);
 if(!plan)return;
 plan.closed=hazards.filter(h=>h.street&&h.l&&h.s>=sec.start&&h.s<sec.finish&&
   ['work','scaffold','stop','fire'].includes(h.street)).map(h=>({a:h.l,s:h.s,until:h.s+9,fire:h.window}))
}
function reservedCurb(s,a,sec){
 const list=line.forks.get(sec.start)?.closed;
 if(list)for(const zone of list)if(a===zone.a&&s>zone.s-5&&s<zone.until+5)return zone;
 return false
}
function streetCrew(o,s,detail){
 const a=o.l,v=o.variant;
 const old=occlusion;
 occlusion=1-(1-old)*detail;
 at(a*(6.537-LANE),walkTop,-3.51,0,0,0,()=>{
  // A protected repair bay and a compressor sit behind the lamps.
  for(const side of signs){
   trafficPylon(1.08*a,side*2.063,1.04);
   trafficPylon(-.458*a,side*2.195,.969)
  }
  for(let z of [-1.43,1.478]){
   box(.985*a,.556,z,.098,1.112,.093,ink,4.12);
   box(.985*a,.051,z,.47,.102,.356,carbon,4.13)
  }
  for(let y of [.617,.934])
   rod([.985*a,y,-1.43],[.985*a,y,1.478],.052,worksOrange,1,7,1.92);
  const paint=0xdca137;
  round(.148*a,.414,-.712,1.093,.686,1.264,.123,paint,4.03);
  box(.149*a,.498,-.055,.768,.322,.082,ink,4.12);
  for(let j=-3;j<=3;j++)box(.151*a+.095*j,.483,-.009,.05,.262,.035,graphite,4.12);
  box(.148*a,.754,-.729,.872,.066,.91,graphite,4.12);
  for(const x of [-.296,.602])box(x*a,.116,-.712,.113,.232,1.117,carbon,4.13);
  at(.191*a,0,.764,0,a*1.177,0,()=>pedestrian(19+v,.205+.176*sin(2*time+v),null,true,14),.962)
 });
 occlusion=old
}
