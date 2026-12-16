'use strict';
// Four drivers per team share a chassis and a power unit. Each of them
// has an individual racing number, helmet and paint scheme.
const kartHero={number:27,paint:0xed5a24,accent:0xffc338,dark:0x15313d,cap:0xf4a329,form:4};
function kartOutlet(a){return [a*.361,.527,1.186]}
const kartTeams=[
 {number:11,paint:0x129eac,accent:0xddf4db,dark:0x11344a,cap:0x1095ac,form:0},
 {number:34,paint:0xba2433,accent:0xffede1,dark:0x281f2b,cap:0xebe3d8,form:1},
 {number:46,paint:0xf8bb25,accent:0x203748,dark:0x142b3b,cap:0xf7ba26,form:2},
 {number:58,paint:0x6443b0,accent:0xb8ed43,dark:0x302052,cap:0x6846bd,form:3},
 {number:64,paint:0xd1e1e7,accent:0x2c5fce,dark:0x1e345d,cap:0xf4f1de,form:1},
 {number:73,paint:0x207752,accent:0xf8cd63,dark:0x0e302b,cap:0x258561,form:2},
 {number:86,paint:0x194699,accent:0xff733b,dark:0x16243f,cap:0xfe6e32,form:0},
 {number:91,paint:0xd33f83,accent:0xf7d8cc,dark:0x491d38,cap:0xd68bb0,form:3}
];

const kartField=Array.from({length:32},(_,j)=>{
 const team=kartTeams[j%8],mate=floor(j/8);
 const {number,paint,dark,cap,accent}=team;
 const plate=number+mate;
 if(mate===1)return {...team,plate,mate,paint:fade(dark,paint,.37),accent:paint,cap:accent};
 if(mate===2)return {...team,plate,mate,paint:fade(accent,0xfffdf1,.16),accent:paint,cap:dark};
 if(mate===3)return {...team,plate,mate,paint:fade(paint,0xffecba,.31),accent:dark,cap:fade(cap,dark,.46)};
 return {...team,plate,mate}
});

const goKart=(()=>{
 // Small fillets are shared across the entire field. Two samples
 // per quarter-round are enough at the size of the lamp holders.
 const fairEdge=prism(Array.from({length:12},(_,j)=>{
  const u=floor(j/3),t=half*(u+j%3*.5);
  return [.25*((u===0||u===3?1:-1)+cos(t)),.25*((u<2?1:-1)+sin(t))]
 }),null,true);
 function round(x,y,z,w,h,d,r,c,g){
  draw(fairEdge,x,y,z,w,h,d,c,g,0,min(.495,r/w),min(.495,r/h))
 }
 const rubber=0x22252a,matte=0x1c252e,steel=0xa5aeb3;
 // The low and high casing share their outer radius, shoulders and
 // inner bead. The intermediate rings add two narrow circumferential
 // grooves. Roll only the rims so the casing keeps a continuous contact.
 const profile=[[-.134,.091],[-.136,.198],[-.109,.241],[-.079,.247],
  [-.063,.247],[-.058,.236],[0,.247],[.058,.236],[.063,.247],
  [.079,.247],[.109,.241],[.136,.198],[.134,.091]];
 const casing=refinements((level,parent)=>surface(8*level,6*level,(j,t)=>{
  const [x,r]=profile[j*2/level];
  return [x,r*cos(t),r*sin(t)]
 },parent),1,2);
 const wheelSpokes=(()=>{
  const data=[];
  for(let i=0;i<5;i++){
   const t=i*TAU/5;
   const point=(q,r,s)=>[.139+.011*s-.082*r,r*cos(t+q),r*sin(t+q)];
   const face=s=>[point(-.294,.024,s),point(.037,.116,s),point(.244,.116,s),point(.371,.024,s)];
   const back=face(0),front=face(1);
   quad(data,...front);quad(data,...back.slice().reverse());
   for(let j=0;j<4;j++){
    const k=(j+1)%4;
    quad(data,front[j],back[j],back[k],front[k])
   }
  }
  const ring=(t,r)=>[.14,r*cos(t),r*sin(t)];
  for(let j=0;j<20;j++){
   const p=j*TAU/20,q=(j+1)*TAU/20;
   quad(data,ring(p,.109),ring(p,.123),ring(q,.123),ring(q,.109))
  }
  return mesh(data)
 })();
 function wheel(team,a,z,turn,travel,mid,fine){
  const angle=z<0?-.283*turn*(1+a*turn*.143):0;
  at(.688*a,.247,z,0,angle,0,()=>{
   drawLOD(casing,fine,0,0,0,1,1,1,rubber,4.12);
   rod([-.137,0,0],[.135,0,0],.224,0x373e45,1,8,4.33);
   if(!fine)return;
   at(0,0,0,-travel/.247,0,0,()=>{
    draw(wheelSpokes,0,0,0,1,fine,fine,team.form===4?0xffb54e:alloy,4.22);
    rod([.124,0,0],[.16,0,0],.082*fine,matte,1,8,4.21);
    rod([.159,0,0],[.173,0,0],.046*fine,alloy,1,6,6.52);
    for(let j=0;j<3;j++){
     const t=.31+j*TAU/3;
     const y=.156*cos(t),z=.156*sin(t);
     rod([.133,y,z],[.137,y,z],.016*fine,team.accent,1,6,1.86)
    }
   })
  },a,1,1)
 }
 // The front bumper curves back toward the wheels, with a lower lip
 // that the open tie rods clamp onto from behind. The pods stop short
 // of the steered tyre envelope and leave the pedal box clear.
 function bumperForm(j,t){
  const u=sin((j/6-1)*half),w=1-u*u;
  const edge=min(j,12-j),k=!edge?.008:edge<2?.781:.914+.086*w;
  return [.819*u,.028*(1-w)+.101*k*sin(t),-.058*w-.077*k*cos(t)]
 }
 const bumper=surface(8,12,bumperForm),lip=surface(6,8,(j,t)=>bumperForm(j*1.5,t));
 const racingBand=inlay(bumper,8,[[2,3,-1,1],[5,7,-1,1],[9,10,-1,1]]);
 const nose=hullMesh([[-1.144,.061,.017,.26],[-1.024,.161,.069,.297],
  [-.691,.149,.119,.34],[-.376,.174,.106,.314],[-.236,.099,.043,.216]],10,1,.544);
 const pod=hullMesh([[-.448,.009,.031,.227],[-.362,.111,.081,.262],[-.21,.148,.142,.306],
  [.148,.151,.182,.323],[.317,.132,.146,.333],[.389,.019,.061,.307]],10,1,.61);
 const fairingStripe=inlay(pod,10,[[1,4,4,5]]);
 const noseStripe=inlay(nose,10,[[1,3,4,6]]);
 const slots=fittings(Array.from({length:4},(_,j)=>[-.119+j*.079,0,0,.033,.084,.017,-.039]));
 const floorPan=prism([[-.421,-1.093],[.421,-1.093],[.476,-.817],[.533,-.316],
  [.471,.416],[.419,.817],[-.419,.817],[-.471,.416],[-.533,-.316],[-.476,-.817]]);
 const pedals=fittings(Array.from({length:4},(_,j)=>[0,0,-.189+j*.045,.183,.006,.012]));
 const podFit=[.868,1.012,.942,.93,1];
 function chassis(team,mid,fine){
  const {paint,accent,dark,form}=team;
  at(0,.114,0,half,0,0,()=>draw(floorPan,0,0,0,1,1,.083,matte,4.32));
  draw(bumper,0,.227,-1.138,1,1,1,paint,4.02);
  draw(lip,0,.151,-1.143,.971,.421,1,dark,4.32);
  draw(racingBand,0,.227,-1.138,1,1,1,accent,4.03);
  hull(nose,paint,4.02);
  hull(noseStripe,accent,4.03);
  round(0,.337,.057,.632,.08,.593,.039,graphite,4.12);
  at(0,.575,.294,.119,0,0,()=>round(0,0,0,.685,.532,.13,.054,matte,4.61));
  for(const a of signs){
   // Hold the hips at the back. Leave the full sweep of both thighs clear.
   at(.329*a,.527,.241,-.31,0,a*.13,()=>round(0,0,0,.082,.312,.217,.038,dark,4.61));
   at(.619*a,.011,0,0,0,0,()=>{
    hull(pod,paint,4.02);
    hull(fairingStripe,accent,4.03);
    if(fine){
     box(.146,.311,.028,.032,.108*fine,.376,dark,4.32);
     at(.165,.311,.028,0,half,0,()=>draw(slots,0,0,0,1,fine,1,accent,4.02))
    }
   },a,podFit[form],form===1?.886:1);
   if(fine){
    rod([a*.463,.071,-.927],[a*.477,.071,.908],.076*fine,steel,1,8,4.22);
    rod([a*.462,.071,-.915],[a*.465,.241,-1.142],.073*fine,steel,1,7,4.22);
    rod([a*.476,.071,.906],[a*.498,.288,1.082],.075*fine,steel,1,7,4.22);
    rod([a*.297,.21,-.767],[a*.683,.247,-.767],.078*fine,matte,1,7,4.32);
    rod([a*.348,.162,.219],[a*.353,.716,.301],.047*fine,ink,1,7,4.32);
   }
   if(mid){
    at(a*.335,.448,-.728,pedalPitch,0,0,()=>{
     round(0,-.107,-.06,.215,.032,.352,.014,graphite,3.23);
     if(fine)draw(pedals,0,-.09,0,fine,1,1,carbon,4.12)
    })
   }
   if(fine)rod([a*.072,.297,-.814],[a*.523,.261,-.717],.026*fine,steel,1,6,4.22)
  }
  rod([-.745,.247,.671],[.745,.247,.671],.097,steel,1,8,4.22);
 }
 const steeringRim=surface(7,18,(j,t)=>{
  const angle=TAU*j/18,r=.248+.027*cos(t);
  return [r*cos(angle),r*sin(angle),-.027*sin(t)]
 });
 function steering(team,turn,player,mid){
  if(!mid&&!player)return;
  rod([0,.327,-.76],[0,.805,-.551],.086,ink,.811,8,4.22);
  at(0,.805,-.552,-.53,0,0,()=>at(0,0,0,0,0,-turn*.64,()=>{
   if(player)player.wheel=M;
   draw(steeringRim,0,0,0,1,1,1,0x171f25,4.12);
   for(let j=0;j<3;j++){
    const t=TAU*j/3-half;
    rod([0,0,0],[.239*cos(t),.239*sin(t),0],.052,steel,.612,6,4.22)
   }
   rod([0,0,-.028],[0,0,.026],.134,ink,1,8,4.32);
   box(0,.242,.013,.054,.051,.047,team.accent,1.88)
  }))
 }

 // A damped number panel sits behind the motor. Scale the extrusion
 // down to millimetres while keeping the letters as solid meshes.
 function numberPlate(team,mid){
  const face=team===kartHero?0xffce4d:0xfff2d9;
  at(0,.419,1.179,-.234,0,0,()=>{
   round(0,0,0,.553,.367,.081,.058,matte,4.33);
   round(0,0,.043,.496,.303,.024,.037,face,1.84);
   if(mid)for(const a of signs)rod([a*.219,.122,.047],[a*.219,.122,.062],.022*mid,steel,1,6,4.22);
   if(mid)at(0,.005,.057,0,0,0,()=>{
    text3(team.plate??team.number,0,0,0,.234*min(1,mid*2.71),0x16212a,.142,0,4.32,.006)
   },1,1,.067)
  })
 }
 const heatSink=fittings(Array.from({length:10},(_,i)=>[
  (i-4.5)*.041,.638,.773,.019,.097,.389]));
 const airSlots=fittings(Array.from({length:5},(_,i)=>[
  0,i*.043-.082,0,.179,.019,.047]));
 const tailFender=hullMesh([[.346,.019,.014,.514],[.491,.078,.058,.584],
  [.689,.113,.079,.612],[.933,.12,.102,.638],[1.08,.138,.071,.673],
  [1.123,.043,.019,.664]],10,1,.579);
 const fenderStripe=inlay(tailFender,10,[[1,5,4,5]]);
 function silencer(a,fine){
  const x=a*.361;
  rod([a*.291,.471,.719],[x,.494,1.033],.182,0x818487,.941,10,4.22);
  rod([x,.494,1.014],[x,.524,1.18],.152,steel,1.089,12,6.52);
  rod([x,.509,1.128],[x,.526,1.184],.119,0x1b1f24,1,12,4.12);
  if(fine){
   rod([x,.513,1.108],[x,.514,1.122],.181*fine,0xb98b52,1,12,4.22);
   rod([x,.525,1.179],kartOutlet(a),.091*fine,0x080f15,1,12)
  }
 }
 function motor(team,mid,fine){
  const {paint,accent,dark,form}=team;
  // Keep the heat shield and axle visible through the open rear frame.
  round(0,.386,.724,.887,.328,.651,.062,matte,4.32);
  round(0,.517,.766,.467,.229,.443,.039,steel,4.22);
  if(mid&&form!==3&&team.number!==73)draw(heatSink,0,-.067*(1-mid),0,1,1,1,0x7b858c,4.22);
  for(const a of signs){
   const exhaust=form===4||a===(team.number%2?1:-1);
   if(exhaust)silencer(a,fine);
   else{
    box(a*.359,.477,1.036,.198,.261,.207,ink,4.32);
    draw(airSlots,a*.36,.486,1.147,1,1,1,steel,4.22)
   }
   if(fine&&form!==3){
    rod([a*.294,.451,.453],[a*.291,.683,.632],.167*fine,matte,.781,9,4.33);
    rod([a*.291,.673,.628],[a*.291,.686,.637],.128*fine,team.paint,.844,9,4.02);
    rod([a*.263,.44,.729],[a*.301,.462,.956],.212*fine,matte,.926,9,4.12)
   }
  }
  // A lift-off cover on 58, opposed inlet scoops on 91, an open
  // cooling stack on 73, a split stabilizer on 86 and a full one on 11.
  if(team.number===11){
   draw(lip,0,.665,.983,.814,.511,-1,accent,4.03)
  }else if(team.number===86){
   for(const a of signs)at(.549*a,.645,.998,-.176,0,.151*a,()=>{
    round(0,0,0,.468,.072,.243,.033,accent,4.03);
    round(a*.209,.057,0,.04,.164,.27,.018,dark,4.32)
   })
  }else if(team.number===73){
   round(0,.645,.78,.386,.137,.453,.066,paint,4.03);
   if(mid)for(let k=-1;k<=1;k++)round(k*.114,.718,.777,.063*mid,.041,.334,.019,accent,4.03)
  }else if(form===3){
   at(0,.618,.731,.034,0,0,()=>{
    round(0,0,0,.832,.187,.643,.084,dark,4.03);
    if(team.number===58){
     round(0,.069,0,.471,.103,.651,.036,paint,4.03);
     for(const a of signs)box(a*.261,.089,.016,.067,.029,.54,accent,4.03)
    }else{
     for(const a of signs)at(a*.194,.13,0,.11,0,0,()=>{
      round(0,0,0,.325,.164,.618,.052,paint,4.03);
      round(0,.02,.314,.222,.063,.036,.029,accent,4.03)
     })
    }
   })
  }
 }
 function tail(team,mid,fine){
  const {paint,accent,dark,form}=team;
  motor(team,mid,fine);
  draw(bumper,0,.264,1.064,1,.879,-1,paint,4.02);
  draw(lip,0,.178,1.068,.981,.437,-1,matte,4.31);
  draw(racingBand,0,.264,1.064,1,.879,-1,accent,4.03);
  for(const a of signs)at(0,0,0,0,0,0,()=>{
   if(form===4||form===1){
    // Separate sprung body covers follow the wheel arches. There is
    // daylight above each rear tyre at the full steering deflection.
    at(.617,form===1?.033:0,0,0,0,0,()=>{
     hull(tailFender,form===1?accent:paint,4.02);
     hull(fenderStripe,form===1?paint:accent,4.03)
    });
    rod([.464,.255,.324],[.613,.556,.439],.063,ink,1,7,4.33);
    rod([.643,.279,1.057],[.617,.661,1.046],.061,ink,1,7,4.33);
    if(team.number===64){
     at(.601,.732,.934,.176,0,0,()=>round(0,0,0,.097,.154,.318,.043,dark,4.03))
    }else if(form===4){
     at(.724,.675,1.019,-.309,0,0,()=>{
      round(0,0,0,.059,.132,.309,.026,dark,4.32)
     })
    }else{
     round(.616,.641,1.058,.264,.086,.103,.034,dark,4.32)
    }
   }else if(form===2){
    at(.614,.414,1.032,0,0,.11,()=>{
     round(0,0,0,.279,.377,.159,.043,accent,4.02);
     box(0,.052,.076,.232,.132,.038,matte,4.32)
    })
   }else{
    round(.569,.438,1.033,.193,.421,.172,.059,form===3?accent:dark,4.03)
   }
   const h=form===4||form===1?.627:form===2?.437:.571;
   const z=form===4||form===1?1.094:1.121;
   round(.599,h,z,.308,.089,.073,.041,0x3b252b,4.32);
   round(.599,h,z+.037,.257,.042,.016,.018,0xff3923,3.93);
   if(mid){
    rod([.419,.213,.794],[.551,.164,1.198],.052*mid,alloy,1,7,6.52);
    rod([.556,.164,1.198],[0,.164,1.213],.054*mid,alloy,1,7,6.52);
    if(fine)rod([.494,.315,1.035],[.638,.358,1.047],.064*fine,matte,1,6,4.32)
   }
  },a,1,1);
  numberPlate(team,mid)
 }

 // Fairings and helmet bands follow the normals on their parent skin.
 // Keep the shared ring vertices so the projection is flush in silhouette.
 function inlay(skin,sides,windows,lift=.0035){
  const out=[];
  function add(i,j){
   const [x,y,z,u,v,w]=skin.grid[i*sides+mod(j,sides)];
   out.push(x+lift*u,y+lift*v,z+lift*w,u,v,w)
  }
  for(const [bottom,top,left,right] of windows)
   for(let i=bottom;i<top;i++)for(let j=left;j<right;j++){
    add(i,j);add(i,j+1);add(i+1,j+1);
    add(i+1,j+1);add(i+1,j);add(i,j)
   }
  return mesh(out)
 }
 const helmet=loft([[-.251,.143,.166,.002],[-.228,.207,.269,-.044],
  [-.135,.252,.307,-.039],[-.087,.268,.309,-.027],[.031,.278,.306,-.017],
  [.119,.261,.279,.004],[.154,.245,.254,.009],[.231,.172,.183,.014],
  [.264,.095,.098,.008],[.275,.001,.001,.008]],16,0,.9);
 const visor=inlay(helmet,16,[[3,5,4,12]],.006);
 const brow=inlay(helmet,16,[[5,6,4,12]],.005);
 const helmets=[
  [[1,2,-4,4],[2,9,-1,1],[6,9,7,9]],
  [[1,2,-5,5],[4,6,-4,4],[6,9,1,3],[6,9,13,15],[6,9,5,7],[6,9,9,11]],
  [[1,2,-4,4],[2,4,-2,2],[4,9,-1,1],[6,9,7,9]],
  [[1,2,-5,5],[3,4,-4,4],[4,5,-3,3],[5,6,-2,2],[6,9,-1,1],[6,9,7,9]],
  [[2,3,-5,5],[3,6,-2,-1],[3,6,1,2],[6,9,-1,1],[6,9,7,9]],
  [[1,2,-5,5],[2,5,-4,-2],[2,5,2,4],[5,6,-4,4],[6,8,-3,3]],
  [[1,3,-4,4],[3,6,-2,2],[6,9,-1,1],[6,9,7,9]],
  [[2,3,-5,5],[3,9,-3,-2],[3,9,2,3],[3,5,-1,1],[6,9,5,6],[6,9,10,11]]
 ].map(pattern=>inlay(helmet,16,pattern));
 const chinVent=fittings([[-.037,0,0,.016,.042,.016,.017],[.037,0,0,.016,.042,.016,-.017],
  [0,0,0,.016,.042,.016]]);
 function raceHelmet(team,mid,fine){
  const {form,cap,dark,accent}=team;
  const stripe=team.mate===3?0xfdf2d2:team.mate?accent:team.number===34||team.number===86||team.number===91?team.paint:accent;
  const band=team.number===64?4:team.number===73?5:team.number===86?6:team.number===91?7:form;
  draw(helmet,0,0,0,1,1,1,cap,4.03);
  draw(helmets[(band+team.mate*3)%8],0,0,0,1,1,1,stripe,4.03);
  draw(visor,0,0,0,1,1,1,0x172e3c,3.86);
  if(mid){
   draw(brow,0,0,0,1,1,1,dark,4.32);
   for(const a of signs){
    rod([a*.249,.044,-.014],[a*.289,.044,-.014],.102*mid,dark,1,9,4.32);
    if(fine)rod([a*.286,.044,-.014],[a*.291,.044,-.014],.059*fine,steel,1,8,4.22)
   }
   if(fine)at(0,-.141,-.346,-.214,0,0,()=>draw(chinVent,0,0,0,fine,fine,1,matte,4.32))
  }
 }
 const pad=globe(4,true);
 function driver(team,turn,mid,fine,flail){
  const {paint,accent,dark}=team,h=-.64*turn;
  at(0,.454,-.006,-.143,0,-.061*turn,()=>{
   draw(shirt,0,.316,0,.581,.612,.45,dark,3.62);
   cyl(0,.582,0,.321,.182,matte,1,10,4.12);
   if(mid){
    cyl(0,.563,0,.345,.071*mid,paint,1,10,3.62);
    for(const a of signs)rod([a*.116,.537,-.109],[a*.137,.187,-.159],.077*mid,paint,1,6,3.62)
   }
  });
  at(.053*turn,1.288,-.077,-.102+.218*flail,-.224*turn+.49*flail,-.176*turn,()=>raceHelmet(team,mid,fine));
  for(const a of signs){
   const grip=[a*.248*cos(h),.805+a*.248*sin(h)*cos(.53),-.552-a*.248*sin(h)*sin(.53)];
   const shoulder=[a*.237+.031*turn,.944-a*.014*turn,-.069];
   if(flail){
    // Both boots stay braced on the pedals. Release the wheel and
    // reach clear of the helmet before throwing the hands in the air.
    grip[0]+=a*(.278*flail+.149*sin(PI*flail));
    grip[1]=mix(grip[1],1.49+.048*a,flail);
    grip[2]=mix(grip[2],-.187,flail)
   }
   const elbow=bendJoint(shoulder,grip,[a*.88,-.777,.069],.331,.342);
   rod(shoulder,elbow,.189,paint,.84,8,3.62);
   draw(pad,...shoulder,.204,.196,.193,paint,3.62);
   draw(pad,...elbow,.154,.158,.162,dark,3.62);
   rod(elbow,grip,.158,dark,.735,8,3.62);
   draw(pad,...grip,.14,.151,.137,paint,4.12);
   if(fine){
    rod(mixPoint(shoulder,elbow,.427),mixPoint(shoulder,elbow,.629),.181*fine,accent,.989,8,3.62);
    rod(mixPoint(elbow,grip,.626),mixPoint(elbow,grip,.821),.146*fine,paint,.925,8,3.62)
   }
   const hip=[a*.139,.481,-.062],foot=[a*.335,.448,-.728];
   const knee=bendJoint(hip,foot,[a*.531,1,0],.402,.416);
   rod(hip,knee,.237,dark,.847,8,3.62);
   draw(pad,...knee,.217,.206,.224,dark,3.62);
   rod(knee,foot,.192,dark,.644,8,3.62);
   if(mid){
    rod(mixPoint(knee,foot,.124),mixPoint(knee,foot,.279),.193*mid,paint,.957,8,3.62);
    at(...foot,pedalPitch,0,0,()=>at(0,-.068,-.042,0,PI,0,()=>guestFoot(0,0,0,paint,!!fine)))
   }
  }
 }
 function goKart(c,turn=0,player=null,travel=D,variant=0,flail=0,lost=0){
  const team=player?kartHero:kartField[mod(variant,kartField.length)];
  const range=Math.hypot(M[3],M[11])/(.51+.49*geomDetail);
  const mid=step(32,15,range),fine=step(10.91,4,range);
  chassis(team,mid,fine);
  for(const a of signs)for(const z of [-.767,.671])if(a!==lost||z<0)wheel(team,a,z,turn,travel,mid,fine);
  steering(team,turn,player,mid);
  tail(team,mid,fine);
  if(!player)driver(team,turn,mid,fine,flail)
 }
 goKart.looseWheel=(variant,a,travel)=>at(-a*.688,-.247,-.671,0,0,0,()=>{
  wheel(kartField[mod(variant,kartField.length)],a,.671,0,travel,1,1)
 });
 return goKart
})();
