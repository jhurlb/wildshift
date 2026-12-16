'use strict';
// Coastal express line. Individual cast concrete bays use true curved
// intradoses. Caps, recesses and shadow joints are separate volumes.
const limestone=0xded6c7,cement=0xb3afa5,carbon=0x303437,vermilion=0xb44a27;
function archShell(halfSpan=false){
 let out=[];
 const pt=(i,side,top)=>[cos(i*PI/34),top?1.29:sin(i*PI/34),side*.5];
 for(let i=halfSpan?17:0;i<34;i++){
  for(let side of signs){
   let a=pt(i,side,0),b=pt(i+1,side,0),u=pt(i,side,1),v=pt(i+1,side,1);
   quad(out,a,u,v,b,[0,0,side])
  }
  quad(out,pt(i,1,0),pt(i+1,1,0),pt(i+1,-1,0),pt(i,-1,0),
       [-cos((i+.5)*PI/34),-sin((i+.5)*PI/34),0])
 }
 const end=halfSpan?0:1;
 quad(out,[-1,1.29,.5],[end,1.29,.5],[end,1.29,-.5],[-1,1.29,-.5],[0,1,0]);
 if(halfSpan)quad(out,[0,1,.5],[0,1.29,.5],[0,1.29,-.5],[0,1,-.5],[1,0,0]);
 return mesh(out)
}
const viaduct=archShell(),overhang=archShell(true);
function bayArch(radius,rise,foot,depth,width=2){
 let roof=foot+rise*1.29;
 draw(viaduct,0,foot,0,radius,rise,depth,limestone,6.1);
 for(let a of signs){
  const x=(radius+width*.5)*a;
  box(x,(roof-8)*.5,0,width,roof+8,depth,limestone,6.1);
  box(x,roof*.39,depth*.505,width*.628,roof*.91,.11,cement,6.1)
 }
 box(0,roof+.085,0,2*(radius+width),.17,depth+.12,carbon,6.28);
 box(0,roof+.55,0,2*(radius+width),.763,depth+.265,limestone,6.1)
}
function spire(x,y,z,r,h){
 const body=pick([cement,limestone,0xc5c0b9,0xb5b8b8]);
 at(x,y,z,0,0,0,()=>{
  for(let k=0;k<3;k++){
   let d=r*(1-.216*k),b=h*[0,.67,.89][k],v=h*[.67,.22,.11][k];
   round(0,b+v/2,0,d,v,d,.34,body,6.1);
   draw(spireGlazing,0,b+.496*v,0,d,v,d,0x2a363b,6.29);
   box(0,b+v-.096,0,d+.056,.199,d+.072,alloy,6.5)
  }
  rod([0,h,0],[0,h*1.099,0],.082,carbon,.28)
 })
}
// Sculpt a changing radius into the outer parapet. The upper deck is a
// single continuous extrusion so it keeps its silhouette through the bend.
function terraceSpan(){
 const out=[];
 const sectionPoint=(i,x,y)=>{
  const t=i/40;
  const wave=step(0,.72,t)*2.94+.32*sin(t*TAU);
  return [-5.29+x+wave,y+.56*cos(t*PI),-2.21-t*24.64]
 };
 const profile=[[-2,5.66],[1.31,5.66],[1.68,5.85],[1.822,6.017],[1.822,6.87],[1.735,6.87],[1.735,6.44],[-2,6.44]];
 for(let k=0;k<profile.length;k++){
  const p=profile[k],q=profile[(k+1)%profile.length];
  for(let i=0;i<40;i++)quad(out,sectionPoint(i,...p),sectionPoint(i+1,...p),sectionPoint(i+1,...q),sectionPoint(i,...q))
 }
 for(let i of [0,40])for(let j=1;j<profile.length-1;j++)
  tri(out,sectionPoint(i,...profile[0]),sectionPoint(i,...profile[j]),sectionPoint(i,...profile[j+1]),[0,0,i?-1:1]);
 return mesh(out)
}
const promenadeDeck=terraceSpan();
// Bake rigid sets of tapered rods once, in local space. The endpoints,
// radial seams and end caps match rod(), so they can share a moving rig.
function fixedRods(parts){
 const out=[];
 for(const [a,b,w,t=1,n=8] of parts){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
  const basis=transform(0,0,0,atan2(Math.hypot(x,z),y),atan2(x,z),0);
  const point=(end,r,j)=>{
   const q=TAU*j/n;
   return end.map((v,i)=>v+.5*r*(basis[4*i]*sin(q)+basis[4*i+2]*cos(q)))
  };
  for(let j=0;j<n;j++){
   const k=(j+1)%n,p=point(a,w,j),q=point(a,w,k),r=point(b,w*t,k),s=point(b,w*t,j);
   quad(out,p,q,r,s);tri(out,a,q,p);tri(out,s,r,b)
  }
 }
 return mesh(out)
}
const galleryPost=(t,y)=>[-3.54+step(0,.72,t)*2.94+.32*sin(t*TAU),y+.56*cos(t*PI),-2.21-t*24.64];
const galleryRails=(()=>{
 const posts=[],rails=[],brackets=[];
 for(let i=0;i<=20;i++){
  const t=i/20;
  posts.push([galleryPost(t,6.842),galleryPost(t,7.377),.066,1,6]);
  if(!i)continue;
  for(let y of [7.35,7.048])rails.push([galleryPost(t-.05,y),galleryPost(t,y),.067,1,6]);
  if(i%2===0)brackets.push([galleryPost(t-.003,6.856),galleryPost(t-.003,5.92),.038,1,5])
 }
 return [fixedRods(posts),fixedRods(rails),fixedRods(brackets)]
})();
function gallery(){
 draw(promenadeDeck,0,0,0,1,1,1,limestone,6.1);
 draw(galleryRails[0],0,0,0,1,1,1,carbon);
 draw(galleryRails[1],0,0,0,1,1,1,alloy,6.5);
 draw(galleryRails[2],0,0,0,1,1,1,cement);
 for(let j=0;j<3;j++){
  const t=.16+j*.384,z=-2.21-t*24.64;
  const target=galleryPost(t,5.74);
  rod([-5.94,3.61,z],[target[0]-.44,target[1],z],.54,limestone,1.22,12,6.1);
  box((-5.94+target[0])/2,target[1]-.221,z,target[0]+5.94,.32,.596,cement,6.1);
  box(-4.98,target[1]-.398,z,.42,.081,.368,0xffc27d,3.93)
 }
}
const railBays=sceneryBays();
function promenade(s,sec,near){
 const u=sec.u;
 const f=line.forks.get(sec.start),pivot=f?.event[1]?.s??f?.event[0]?.s;
 const range=pivot===undefined?Infinity:pivot-s;
 const island=abs(range)>27&&u%240===85&&sec.end>38;
 const galleryBay=(range< -21||range>38)&&u%240===45&&sec.end>39;
 const quay=u%240===205&&sec.end>34&&abs(range)>28;
 const depot=u%20===15&&sec.end>44&&abs(range-5)>15;
 railBays(s,pivot,()=>promenadeFrame(s,sec,range,island,galleryBay,quay,depot));
 if(galleryBay)gallery();
 if(quay)surveyLaunch(s);
 if(!near)return;
 // Keep the loading crew on the approach side of the pallet. The
 // diagonal station pier cuts across the far end of every fourth bay.
 if(depot&&floor(u/20)%3===0)
  onlooker(-7.409,.141,-2.644,floor(u/20)+7,'crew',-.988);
 if(island)at(0,0,0,0,.21,0,()=>onlooker(11.49,11.921,1.456,floor(u/20),'visitor',.211));
 if(quay)surveyCrew(s)
}
function promenadeFrame(s,sec,range,island,galleryBay,quay,depot){
 const u=sec.u;
 if(range>=-5&&range<5)at(0,-.618,-range,0,0,0,expressBridge);
 box(0,-10.74,0,12.973,19.28,10,cement,6.1);
 box(0,-.721,0,12.979,.858,10,limestone,6.1);
 if(sec.end<14||u<10)return;
 // A double deck viaduct on the landward side, open sea on the right.
 box(-8.72,-3.06,0,6.53,4.71,10,cement,6.1);
 if(depot){
  at(-8.18,0,-4.99,0,half,0,()=>bayArch(8.9,7.7,2.21,3.36,1.102));
  const tall=20+13*sin(u*.071);
  round(-13.2,6.4,0,6.1,22,19.98,.51,carbon,6.29);
  round(-11.02,8,0,2.83,19.38,18.2,.2,vermilion,6.2);
  draw(depotSlats,-9.575,8,0,1,1,1,0x48291e);
  for(let j=-1;j<=1;j++)box(-9.496,12.85,7.7+j*.29,.084,8.47,.131,alloy,6.5);
  if(u%60===15)spire(-17.1,-2.47,0,7.66,tall+15);
  railwayDepot(floor(u/20))
 }
 if(island)stationBridge(u);
 if(quay)surveyQuay();
 if(galleryBay){
  // The retaining wall lifts into a cantilever above the train.
  box(-7.46,3.213,1.6,2.21,9.71,3.26,vermilion,6.2);
  box(-6.23,1.937,1.6,.353,5.78,3.6,limestone,6.1);
  draw(overhang,3.18,2.71,1.6,9.24,5.628,3.688,limestone,6.1);
  box(-2.09,10.082,1.6,10.83,.248,4.11,carbon,6.29);
  box(-2.09,10.52,1.6,10.83,.68,4.01,limestone,6.1);
  endGallery();
  spire(-6.21,6.53,-11.41,3.28,11.728);
  for(let j=0;j<2;j++){
   let x=-4.49+j*1.78,z=-12.49-j*5.226;
   cyl(x,9.11,z,2.068,5.546,vermilion,.947,24,6.2);
   for(let i=0;i<14;i++){
    const a=TAU*i/14;
    cyl(x+1.002*sin(a),10.861,z+1.002*cos(a),.131,7.72,alloy,1,7,6.51)
   }
   cyl(x,11.72,z,2.918,.438,vermilion,1,32,6.2);
   cyl(x,7.231,z,2.751,.398,limestone,1,32,6.1)
  }
  for(let j=0;j<3;j++){
   const z=-5.18-j*9.41;
   cyl(-5.94,2.79,z,.434,6.13,vermilion,.868,16,6.2);

  }
  cyl(-6.21,12.78,-11.41,4.56,.926,vermilion,1,32,6.2);
  spire(-6.47,6.54,-18.19,3.43,13.88);
  // Thin shade fins cross the approach above the loading gauge.
  for(let i=0;i<5;i++){
   let z=5.06+i*1.862;
   box(0,5.72,z,11.91,.22,.574,cement,6.1);
   box(0,5.594,z,11.92,.064,.513,carbon,6.29)
  }
  for(let a of signs){
   box(5.76*a,5.65,8.81,.365,.408,8.562,carbon,6.29);
   for(let z of [7.27,12.47]){
    if(u===45&&z===7.27)continue;
    box(5.76*a,2.897,z,.19,5.511,.245,carbon,6.29);
    box(5.76*a,.392,z,.358,.731,.385,alloy,6.5)
   }
  }
 }
 if(u%40===25&&sec.end>24&&abs(range)>7){
  const j=floor(u/40);
  waysideSignal(j%3===1?-1:1,j)
 }
}
// Crushed track ballast has split faces instead of rounded river stones.
// Reuse three asymmetric profiles. Their buried bases seat in the rail bed.
const ballastChips=[0,1,2].map(kind=>{
 const low=[],high=[],out=[],phase=kind*2.4;
 for(let i=0;i<5;i++){
  const a=i*TAU/5+phase+.16*sin(i*7.6+phase);
  const r=.47+.062*cos(3*a+phase),x=r*sin(a),z=r*cos(a);
  low.push([x,-.32,z]);
  high.push([x*.79+.08,.379+.179*sin(a+phase),z*.71-.06])
 }
 for(let i=0;i<5;i++){
  const j=(i+1)%5;
  quad(out,low[i],low[j],high[j],high[i]);
  tri(out,high[i],high[j],[.109,.7,.024]);
  tri(out,low[j],low[i],[0,-.39,0])
 }
 return out
});
const ballastTones=[0x55504a,0x6d6864,0x4d5050,0x918a7d,0x737170];
function railway(s,sec){
 if(sec.end<20)terminalBay(s,sec);
 else{
  box(0,-.21,0,10.65,.491,10,0x64615a,6.72);
  railFittings(s,sec);
  if(sec.end===25)at(0,0,-25,0,0,0,railEnds)
 }
 for(let a of signs){
  box(a*5.401,-.084,0,1.34,.52,10,limestone,6.1);
  box(a*4.89,.19,0,.111,.06,10,0x9e7853,6.2);
  box(a*5.619,.342,0,.46,.34,10,0x9f998e,6.1);
  draw(railFence,a*5.63,0,0,1,1,1,carbon,6.29);
  draw(railCaps,a*5.63,0,0,1,1,1,alloy,6.5);
  if(sec.end<45)for(let z of [-3,0,3])box(a*5.26,.207,z,.16,.066,1.58,0xffb458,3.93)
 }
}
// Cross sections of the cab. Sweep the windscreen back under a curved
// crown, with a rounder plan view at the glass than the frame below.
function cabSection(profile){
 const out=[];
 const sample=([y,r,z,depth],i)=>{
  let a=(i/28-.5)*PI;
  return [r*sin(a),y,z-depth*(1-cos(a))]
 };
 for(let j=1;j<profile.length;j++)for(let i=0;i<28;i++){
  const lo=profile[j-1],hi=profile[j],a=sample(lo,i),b=sample(lo,i+1);
  const c=sample(hi,i+1),d=sample(hi,i);
  const normal=k=>{
   const theta=(k/28-.5)*PI;
   const x=sin(theta)*lo[3],z=cos(theta)*lo[1];
   const y=((lo[1]-hi[1])*sin(theta)*x+
    ((lo[2]-hi[2])-(1-cos(theta))*(lo[3]-hi[3]))*z)/(hi[0]-lo[0]);
   return [x,y,z]
  };
  const l=normal(i),r=normal(i+1);
  out.push(...a,...l,...b,...r,...c,...r,...c,...r,...d,...l,...a,...l);
  if(!i||i===27){
   let p=i?b:a,q=i?c:d;
   quad(out,p,q,[q[0],q[1],-1.47],[p[0],p[1],-1.47],[i?1:-1,0,0])
  }
 }
 return mesh(out)
}
const cabBottom=cabSection([[.51,1.062,.198,.72],[.66,1.194,.361,.88],[1.42,1.234,.401,.92],[1.72,1.222,.385,.927],[1.8,1.198,.358,.936]]);
const cabGlass=cabSection([[1.8,1.198,.358,.936],[2.89,1.117,.016,.832],[3.031,1.074,-.061,.83]]);
const cabRoof=cabSection([[3.031,1.074,-.061,.83],[3.113,1.051,-.093,.86],[3.281,.965,-.26,.847],[3.4,.772,-.42,.829],[3.46,.524,-.618,.71],[3.47,.001,-.697,.749]]);
function coach(){
 round(0,2.048,0,2.411,2.824,7.96,.478,0xa39a8c,6.51);
 round(0,2.36,0,2.433,1.14,7.774,.109,0x20252a,6.33);
 round(0,.713,0,1.789,.67,7.99,.121,carbon,6.29);
 for(const b of signs){
  round(0,3.482,b*1.951,1.275,.23,2.452,.076,alloy,6.51);
  for(let j=-4;j<=4;j++)box(0,3.598,b*1.951+j*.203,1.061,.036,.082,graphite);
  round(0,1.952,b*3.978,1.132,2.372,.115,.057,carbon);
  box(0,1.981,b*4.044,.96,2.147,.038,alloy,6.51);
  round(0,2.383,b*4.069,.733,.922,.031,.015,0x253240,6.33);
  for(const a of signs)box(a*.869,1.282,b*3.988,.18,.153,.056,red,3.93)
 }
 for(let a of signs){
  for(let z of [-3.04,-1.95,1.95,3.04])tire(a*.799,.613,z,.326,.206,carbon);
  box(a*1.212,1.407,0,.049,.59,7.806,vermilion,6.2);
  for(let j=-3;j<4;j++)box(a*1.223,2.39,j*1.096,.041,1.37,.084,alloy,6.51);
  for(let j of signs)box(a*1.233,1.86,j*2.74,.061,2.42,.04,carbon,6.29)
 }
}
function operatorCab(){
 // Recessed bulkhead, desk and controls behind a swept, tinted windscreen.
 round(0,2.369,-1.398,2.16,1.299,.136,.121,0x161c24);
 box(0,.813,-.622,1.992,.092,1.424,graphite);
 box(0,1.286,-1.341,2.014,.888,.105,0x242c38);
 round(0,1.817,-.14,1.931,.168,.55,.061,0x23282c);
 for(let a of signs){
  box(a*.48,1.283,-.231,.821,.944,.221,0x242d36);
  cyl(a*.479,1.243,-.844,.168,.813,carbon);
  round(a*.479,1.568,-.841,.512,.184,.481,.067,0x292d37);
  round(a*.479,2.071,-1.071,.524,.949,.151,.136,0x20232b);
  box(a*.48,1.945,-.245,.556,.134,.165,carbon);
  for(let j=0;j<4;j++)box(a*.48+(j-1.5)*.112,1.989,-.151,.063,.026,.029,j===0?orange:0x7ca9b0,1.91)
 }
 at(.447,1.782,-.744,0,-.134,0,()=>{
  draw(shirt,0,.211,0,.486,.613,.331,0x5f7b88,3.61);
  guestHead(.656,.033,0xab7051,0x2f2120,0,1);
  for(let a of signs){
   rod([a*.187,.382,0],[a*.262,.109,.122],.139,0x5f7b88,.93);
   rod([a*.262,.109,.122],[a*.19,.215,.39],.097,0xab7051,.74);
   beachOval(a*.19,.214,.397,.109,.079,.134,0xab7051);
   rod([a*.099,-.078,0],[a*.129,-.195,.344],.205,ink,.82);
   rod([a*.129,-.195,.344],[a*.129,-.827,.314],.163,ink,.69);
   round(a*.129,-.848,.369,.153,.129,.259,.051,carbon)
  }
 })
}
// The steel is straight between the two ends of each ten-metre bay.
// A tangent to the mathematical curve at the nose can leave the last
// axle a handspan above the rails as a carriage enters Low Station.
function railLevel(s){
 const a=10*floor(s/10);
 return mix(height(a),height(a+10),(s-a)*.1)
}
function trainFrame(s){
 const f=line.forks.get(section(s).start);
 if(f?.choice!==1||s+9<=f.from||s>=f.to+1)return;
 // Include the last partial bay beyond either end of the incline.
 if(s>=f.from+f.ramp+10&&s+9<=f.to-f.ramp-10)return;
 const first=railLevel(s+1.36),last=railLevel(s+7.45);
 const grade=(last-first)/6.09,pitch=Math.atan(grade),c=cos(pitch);
 const y=first-1.36*grade,axles=[];
 // Let each wheelset travel on its suspension when spanning a joint.
 for(let i=0;i<4;i++){
  const d=(1.36+i*2.03)*c;
  axles.push(.613+(railLevel(s+d)-y-d*grade)/c)
 }
 return {y,pitch,axles}
}
function train({flash=0,travel=0,stripe=vermilion,axles}={}){
 round(0,2.056,-5.198,2.427,2.812,7.57,.605,0x9c9a92,6.51);
 round(0,2.398,-5.232,2.451,1.186,7.492,.149,0x20252a,6.33);
 draw(cabBottom,0,0,0,1,1,1,0xa69f8e,6.51);
 const fadeCab=occlusion,visibility=step(41,14,abs(M[11]));
 if(visibility)operatorCab();
 occlusion=1-(1-fadeCab)*(1-.32*visibility);
 draw(cabGlass,0,0,0,1,1,1,0x14212e,6.36);
 occlusion=fadeCab;
 draw(cabRoof,0,0,0,1,1,1,0xa7a399,6.53);
 round(0,.545,-4.199,1.479,.426,8.919,.109,carbon,6.29);
 round(0,.524,.109,2.074,.278,.314,.086,graphite,6.29);
 for(let j=-6;j<=6;j++)box(.141*j,.487,.284,.083,.169,.077,0x151b21,0);
 round(0,.511,.35,.61,.235,.174,.027,0x242524);
 round(0,.508,.439,.451,.147,.029,.031,0x41434a,6.51);
 box(0,.503,.459,.313,.076,.018,0x14181f);
 for(let a of signs){
  box(a*.682,.523,.29,.46,.076,.035,0x484344,6.51);
  box(a*.827,.535,.317,.061,.038,.027,alloy,6.51);
 }
 round(0,1.56,.401,.586,.24,.026,.019,alloy,6.51);
 round(0,1.561,.417,.537,.211,.038,.021,stripe,6.216);
 rod([0,1.771,.37],[0,3.029,-.049],.047,alloy,1,10,6.5);
 for(let a of signs){
  for(let k of [.8,1.385]){
   const u=sin(k)*a,v=1-cos(k);
   rod([1.21*u,1.78,.38-.936*v],[1.081*u,3.04,-.044-.83*v],.052,alloy,1,10,6.5)
  }
  rod([a*.721,1.904,.187],[a*.14,2.176,.272],.021,carbon);
  rod([a*.114,2.052,.309],[a*.439,2.481,.097],.021,graphite);
  cyl(a*.71,1.894,.21,.055,.051,alloy,1,8,6.51);
  at(.617*a,1.193,.307,0,.388*a,0,()=>{
   round(0,0,0,.53,.227,.109,.097,graphite);
   lampMist(0,0,.123);
   for(let b of signs)at(.111*b,0,.05,half,0,0,()=>{
    cyl(0,0,0,.189,.036,alloy,1,18,6.51);
    cyl(0,.038,0,.138+.048*flash,.055,flash>.1?0xffffff:0xffe4be,1,18,3.94)
   })
  });
  for(let j=0;j<2;j++){
   const door=-1.88-j*5.11;
   round(a*1.254,1.86,door,.061,2.405,.801,.018,0x766f61,6.51);
   box(a*1.291,2.334,door,.023,.947,.671,0x1c2736,6.33);
   box(a*1.292,1.425,door,.023,.61,.716,stripe,6.216);
   box(a*1.316,1.834,door,.021,2.357,.024,carbon);
   box(a*1.275,.67,door,.163,.061,.84,carbon)
  }
  box(a*1.218,1.439,-4.879,.071,.59,8.002,stripe,6.216);
  for(let j=0;j<4;j++)box(a*1.221,.706+j*.102,-4.912,.047,.044,7.961,alloy,6.53);
  for(let j=0;j<6;j++)box(a*1.231,2.411,-1.484-j*1.443,.081,1.196,.096,0xb5ada0,6.5);
  for(let j=0;j<3;j++)box(a*1.214,1.75,-1.479-j*2.88,.129,2.633,.094,alloy,6.5);
  const trim=step(26,14,abs(M[11]));
  if(trim)for(let j=0;j<3;j++){
   const d=1.34+j*.143;
   const pt=q=>[1.234*a*sin(q),d,.401-.919*(1-cos(q))+.008];
   for(let i=0;i<10;i++)rod(pt(i*.151),pt((i+1)*.151),.008*trim,j===1?carbon:alloy,1,5,6.51)
  }
  for(let j=0;j<4;j++)tire(a*.799,axles?.[j]??.613,-1.36-j*2.03,.326,.206,carbon,travel);
  for(let j=0;j<3;j++)box(a*.54,.803+j*.071,.342,.455,.027,.068,0x3b4143)
 }
 // Recessed vestibule on the unpowered end, inside the coupler length.
 round(0,1.958,-8.982,1.236,2.498,.153,.072,carbon);
 round(0,1.986,-9.053,1.072,2.324,.084,.036,0x837f79,6.51);
 round(0,2.403,-9.096,.843,.958,.048,.022,0x24333d,6.33);
 for(const a of signs){
  box(a*.838,1.301,-8.981,.261,.155,.074,red,3.93);
  box(a*.886,2.613,-8.976,.118,.148,.085,cream,1.88);
  box(a*.451,1.573,-9.112,.051,.414,.048,alloy,6.52)
 }
 if(flash)round(0,3.146,-.083,.56*flash,.097,.137,.03,cream,3.94);
 for(let j=0;j<9;j++)box(0,3.465,-1.81-j*.675,1.226,.091,.296,graphite,6.29)
}
