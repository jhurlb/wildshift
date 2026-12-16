'use strict';
// The obstruction sits on the same ten-metre chord as its rail or piste.
// Use both endpoints, including where the optional station dips away.
function courseObstacle(h,x,s){
 const tile=10*floor(s/10),a=height(tile),b=height(tile+10),z=D-s;
 const y=mix(a,b,(s-tile)*.1)-trackY;
 const near=step(48,14,abs(z)/(.67+.33*geomDetail));
 const style=floor(s/(h.id?35:34))%3;
 at(x,y,z,Math.atan((b-a)*.1),0,0,()=>{
  if(h.id===0)trackCrew(h,style,near);
  else if(h.type===1)pisteJump(style,near);
  else pisteGate(h,style,near)
 })
}
const serviceGrille=fittings(Array.from({length:9},(_,j)=>[(j-4)*.065,0,0,.033,.15,.018]));
const serviceLadder=fittings(Array.from({length:7},(_,j)=>[0,.746+.298*j,0,.117,.042,.496]));
const surveyBars=fittings(signs.flatMap(a=>[0,1].map(i=>[a*(.733+i*.26),0,0,.147,.203,.031,-a*.107])));
const routeChevron=fittings(signs.map(a=>[a*.224,0,0,.448,.152,.031,0,a*.344]));
function railSkates(high,near){
 // A small flanged wheel at either end of each skate sits on the polished
 // running strip. The gantry feet sit outside the wheel tread.
 for(const a of signs){
  const x=a*.799;
  for(const b of signs){
   const z=b*.257;
   rod([x-.074,.393,z],[x+.074,.393,z],.211,carbon,1,8,6.5);
   if(near)rod([x-.069*a,.393,z],[x-.101*a,.393,z],.211+.024*near,alloy,1,8,6.52)
  }
  box(x,.476,0,.199,.091,.736,graphite,6.29);
  if(high){
   box(.943*a,.536,0,.474,.124,.739,carbon,6.52);
   box(1.072*a,.668,0,.208,.185,.673,0xe2941c,6.22)
  }
 }
}
function serviceStrip(y,z,down,near){
 round(0,y,z,2.293,.348,.132,.032,0xeb5320,1.92);
 draw(surveyBars,0,y,z+.079,1,1.323,1,0xfff2d8,1.93);
 draw(routeChevron,0,y,z+.082,.949,down?.641:-.641,1,cream,1.93);
 if(near)for(const a of signs)box(a*1.105,y,z+.081,.041*near,.179,.044,alloy,6.52)
}
function cableReel(x,y,z,w,near){
 const side=w*.46;
 rod([x,y,z-side],[x,y,z+side],w*.83,graphite,1,14,6.28);
 for(const a of signs){
  const depth=z+a*side;
  rod([x,y,depth-.027],[x,y,depth+.027],w,0xa96637,1,14,3.04);
  rod([x,y,depth],[x,y,depth+a*.048],.413*w,carbon,1,10,6.52);
  if(near)rod([x,y,depth+a*.038],[x,y,depth+a*.062],.187*w*near,alloy,1,8,6.51)
 }
}
function trackCrew(h,style,near){
 const high=h.type===2,coat=[0xe1a42a,0xc6591e,0x277172][style];
 railSkates(high,near);
 if(!high){
  // Portable feeder set, strapped replacement sleepers, cable reels.
  box(0,.54,0,2.233,.124,.756,graphite,6.52);
  if(style===0){
   modelPart(1);
   round(0,.757,-.033,1.976,.383,.578,.063,coat,6.22);
   modelPart(2);
   round(0,.775,.256,1.632,.25,.04,.029,carbon,6.29);
   for(const a of signs)draw(serviceGrille,a*.465,.796,.285,1,1,1,alloy,6.52);
   modelPart(3);
   box(0,.952,-.09,.472,.041,.213,graphite,6.29)
  }else if(style===1){
   for(let j=0;j<2;j++){
    modelPart(j+1);
    round(.018*j,.67+j*.166,-.018,2.162-j*.068,.161,.588,.017,j?0x98603b:0x634031,3.04)
   }
   for(const a of signs){
    modelPart(a<0?7:8);
    box(a*.676,.772,-.012,.111,.362,.635,0x316468,6.29);
    box(a*.676,.831,.316,.149,.089,.034,alloy,6.53)
   }
  }else{
   for(const i of lanes){
    modelPart(2+i);
    cableReel(i*.683,.787,-.031,.381,near)
   }
   modelPart(0);
   for(const a of signs)box(a*.947,.715,0,.092,.271,.587,coat,6.22)
  }
  for(const a of signs){
   modelPart(a<0?4:5);
   box(a*1.073,.7855,-.037,.116,.365,.501,coat,6.22);
   box(a*1.073,.954,-.037,.163,.057,.496,0xfbe1a4,1.91)
  }
  modelPart(6);
  serviceStrip(.651,.447,false,near);
  return
 }
 // A rolling scaffold, inspection bridge or cable lift. Outriggers tuck
 // into the two skates so adjoining trains keep their full loading gauge.
 for(const a of signs){
  const x=1.072*a;
  for(const b of signs)box(x,1.856,b*.251,.102,2.463,.098,coat,6.22);
  if(a<0)draw(serviceLadder,x,0,0,1,1,1,alloy,6.52);
  else for(const b of signs)beam([x,.699,b*.245],[x,1.92,-b*.245],.063,alloy);
  box(x,1.886,0,.198,.163,.72,graphite,6.51);
  box(x,2.969,0,.177,.134,.716,carbon,6.52)
 }
 modelPart(1);
 serviceStrip(2.007,.342,true,near);
 box(0,1.942,-.046,2.221,.17,.613,graphite,6.29);
 modelPart(2);
 if(style===1){
  for(let i=0;i<3;i++)box(0,2.227+i*.323,.25,2.187,.063,.132,coat,6.22);
  for(const a of signs){
   modelPart(2);
   box(a*.648,2.546,.244,.061,1.039,.107,coat,6.22);
   modelPart(a<0?3:4);
   round(a*.529,2.174,-.062,.701,.317,.438,.04,a>0?graphite:yellow,6.53)
  }
 }else{
  round(0,2.953,0,2.443,.244,.65,.046,coat,6.22);
  box(0,2.822,0,2.237,.058,.466,graphite,6.51);
  if(style===2){
   // The axle hangs in a pair of bearing straps, with a winch alongside.
   modelPart(3);
   for(const a of signs)box(.337,2.619,-.026+.407*a,.121,.436,.042,graphite,6.29);
   cableReel(.337,2.409,-.026,.754,near);
   modelPart(4);
   round(-.579,2.304,-.041,.731,.569,.59,.078,0xd8861d,6.22);
   draw(serviceGrille,-.58,2.397,.269,1,1,1,carbon,6.29);
   for(const a of signs)rod([-.754+a*.09,2.524,.01],[-.754+a*.09,2.826,.01],.048,alloy,1,8,6.51)
  }else{
   for(const a of signs){
    modelPart(a<0?3:4);
    box(a*.497,2.414,-.094,.439,.844,.236,graphite,6.5);
    round(a*.497,2.419,0,.83,.672,.533,.068,coat,6.22);
    round(a*.497,2.417,.261,.676,.512,.043,.043,graphite,6.29);
    draw(serviceGrille,a*.497,2.48,.287,1,1.55,1,alloy,6.51);
    box(a*.497,2.252,.307,.316,.046,.033,0xffd994,3.92)
   }
  }
 }
}

// Two folded surfaces of a heavy race banner with the hems and the white
// racing V sewn into the mesh. Both wind poses share the same anchor
// points at their poles, including the fabric on the back of the gate.
const raceBanner=(()=>{
 function weave(wind){
  // The two sewn halves share their centre seam until it parts.
  const cloth=[[],[],[],[]];
  const seam=(i,j,side)=>{
   const u=i/9,hang=1-u*u;
   const v=[0,.047,.093,.149+.433*abs(u),.351+.433*abs(u),.936,1][j];
   const belly=(.077+.123*wind)*(1.26-.449*v)+
    .041*sin(u*9.81+v*1.92+wind*2.9)+.007*sin(u*26-v*5);
   return [1.226*u,1.836+v*1.005-.107*hang+.019*wind*hang,
    hang*belly+.012*side]
  };
  for(let i=-9;i<9;i++)for(let j=0;j<6;j++){
   const out=cloth[(i<0?0:2)+(j%2)];
   const a=seam(i,j,1),b=seam(i+1,j,1),c=seam(i+1,j+1,1),d=seam(i,j+1,1);
   const e=seam(i,j,-1),f=seam(i+1,j,-1),g=seam(i+1,j+1,-1),h=seam(i,j+1,-1);
   quad(out,a,b,c,d);quad(out,f,e,h,g);
   if(!j)quad(out,a,e,f,b);
   if(j===5)quad(out,d,c,g,h);
   if(i===-9)quad(out,e,a,d,h);
   if(i===8)quad(out,b,f,g,c)
  }
  return cloth
 }
 const loose=weave(-1),tight=weave(1);
 return loose.map((data,i)=>mesh(data,tight[i]))
})();
function pisteGate(h,style,near){
 const timber=style===1,coat=timber?0x85422f:style?0xb82217:0x126e98;
 const wind=skyState.front?.gust||0;
 for(const a of signs){
  const x=1.223*a;
  if(timber){
   box(x,1.281,0,.132,3.076,.22,0x764431,3.04);
   box(x,1.329,0,.146,.192,.232,0xe46917,1.93);
   box(x,.508,0,.179,1.11,.276,0x364654,6.29)
  }else{
   cyl(x,1.466,0,.086,3.11,0x22364b,1,8,6.52);
   cyl(x,.734,0,.153,1.414,coat,1,8,3.68);
   cyl(x,1.188,0,.165,.155,cream,1,8,1.94);
   for(const v of [1.87,2.79])cyl(x,v,0,.118,.079,alloy,1,8,6.52)
  }
  draw(softPuff,x,.028,0,.313,.278,.537,0xf2f9ff,2.69)
 }
 if(!timber){
  const flex=.5+(.197+.137*wind)*sin(3.5*time+h.s)+.129*sin(7.73*time+.613*h.s);
  for(let j=0;j<4;j++){
   modelPart(j<2?1:2);
   draw(raceBanner[j],0,0,0,1,1,1,j%2?0xfff4db:coat,j%2?1.93:3.68,flex)
  }
 }else{
  for(let j=0;j<4;j++){
   modelPart(j+1);
   round(0,1.874+.238*j,.118,2.562,.233,.132,.022,[0x875039,0x7f432a,0x996040,0x603a26][j],3.04);
  }
  modelPart(1);
  round(0,1.811,.117,2.554,.121,.157,.033,0x543627,3.04);
  modelPart(4);
  round(0,2.711,.092,2.62,.141,.321,.054,0x433637,6.29);
  modelPart(5);
  for(let j=-2;j<=2;j++)draw(softPuff,j*.479,2.779,.098,.748,.196+.039*cos(j+h.s),.424,0xe3f4ff,2.69);
  modelPart(6);
  round(0,2.236,.204,1.045,.802,.07,.08,0xa43b1a,6.24);
  for(const a of signs){
   modelPart(6);
   draw(routeChevron,0,2.219+a*.146,.254,.814,.76,1,cream,1.92);
   modelPart(a<0?7:8);
   for(let j=0;j<2;j++)cyl(a*(.837+.192*j),2.554,.244,.062,(.233+.16*j)*near,ice,.14,6,2.69);
   if(near)for(const y of [1.916,2.499]){
    modelPart(y<2?1:4);
    rod([1.199*a,y,.166],[1.199*a,y,.225],.058*near,alloy,1,8,6.51)
   }
  }
 }
}
function pisteJump(style,near){
 function cap(x,y,z,w,h,d){
  const detail=geomLevel(abs(M[11])/min(.52*w,1),3,11,35);
  drawLOD(packedSnow,detail,x,y,z,w,h,d,0xe5f3ff,2.69)
 }
 if(style===0){
  // A dark ledge breaking through the wind slab.
  modelPart(1);
  boulder(-.313,.19,0,1.463,.953,.868,0x43465b);
  modelPart(3);
  boulder(.508,.19,-.039,1.091,.862,.739,0x545c68);
  modelPart(4);
  cap(-.26,.548,-.018,1.714,.447,.862);
  modelPart(6);
  cap(.51,.532,0,1.101,.368,.739)
 }else if(style===1){
  // A stripped trunk held across the fall line by a pair of cut limbs.
  modelPart(1);
  rod([-1.091,.331,-.043],[1.109,.401,.061],.664,0x754432,.813,12,3.03);
  modelPart(4);
  rod([.17,.36,.217],[.408,.533,.396],.143,0x503120,.64,8,3.03);
  rod([.385,.517,.38],[.448,.621,.457],.078,0xba9562,.71,8,3.03);
  for(const a of signs){
   modelPart(a<0?2:3);
   rod([.541*a,.358,.148],[.674*a,.32,.34],.226,0x82573c,.81,8,3.04);
   if(near)rod([.656*a,.325,.32],[.697*a,.313,.382],.161*near,0xc0865d,.83,8,3.04)
  }
  modelPart(5);
  cap(.023,.633,-.041,2.113,.292,.543)
 }else{
  // A rescue sled with its brake down. The rolled stretcher and the
  // medical pack are lashed to the two crossbars of the litter.
  for(const a of signs){
   modelPart(1);
   rod([-.892,.051,a*.28],[.892,.051,a*.28],.071,alloy,1,8,6.52);
   for(const b of signs)rod([b*.866,.051,a*.28],[b*1.127,.341,a*.28],.061,alloy,1,8,6.51);
   modelPart(a<0?3:4);
   box(a*.792,.028,0,.08,.263,.68,carbon,6.29)
  }
  modelPart(1);
  round(0,.303,0,2.116,.317,.694,.132,0xcb3615,6.22);
  modelPart(2);
  rod([-.887,.655,0],[.911,.655,0],.399,0x184454,1,14,3.68);
  for(const a of signs){
   round(.641*a,.662,0,.083,.432,.454,.036,0xe3911b,3.68);
   if(near)box(a*.641,.634,.229,.096,.08*near,.025,alloy,6.51)
  }
  modelPart(5);
  round(0,.486,.531,.792,.482,.396,.102,0xcc3613,3.68);
  box(0,.49,.74,.259,.085,.028,cream,1.93);
  box(0,.49,.756,.085,.259,.013,cream,1.93);
  if(near){
   for(const a of signs)box(.123*a,.739,.529,.044*near,.065,.051,carbon,6.29);
   round(0,.773,.529,.285,.045*near,.051,.02,carbon,6.29)
  }
 }
 for(const a of signs){
  // Low avalanche probes mark the two edges even in deep shadow.
  const x=a*1.184;
  modelPart(0);
  cap(.85*a,.023,.011,.771,.397,.937);
  modelPart(a<0?10:11);
  cyl(x,.361,0,.091,.87,0xe26411,1,8,1.92);
  cyl(x,.674,0,.104,.123,cream,1,8,1.93)
 }
}
