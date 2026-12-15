'use strict';
// A curved sand spit on the south bank, tidal flats under the station
// and a low saddle where the wash runs up across the wheel tracks.
// Coordinates here are relative to the strand, +z back upriver.
const inletWater=riverGrid(8,true);
const inletWash=(()=>{
 const o=[],p=(x,z)=>[x,.5-.37*step(1,5,-z),z];
 const X=Array.from({length:43},(_,i)=>i*.5-11);
 X.push(10.905);
 for(let i=0;i<X.length-1;i++)for(let j=-7;j<7;j++){
  const x=X[i],r=X[i+1],z=j*5/7,h=(j+1)*5/7;
  quad(o,p(x,z),p(x,h),p(r,h),p(r,z),[0,1,0])
 }
 return mesh(o)
})();
function inletHeight(x,z){
 const q=z+.38*x-.61*sin(.83*x);
 const bar=clamp(-.102*q,-.81,.094)*step(-7,-3,z)-.38*step(10.88,13.39,x);
 const bend=-10.85-1.24*cos(.24*z)-.45*sin(.72*z);
 const haul=step(13.6,20.07,z)*step(34,25,z);
 const left=step(bend+2.1-8.1*haul,bend-2.14-8.1*haul,x);
 const rise=.62+.254*sin(x*.54+z*.32)+.087*sin(.81*x-.74*z)+.93*step(-19,-36,x);
 return mix(bar,rise,left*step(-5,7,z))
}
function inletSpit(z){return 13.33+12.6*step(85,32,z)+.69*sin(.34*z)}
const inletStrip=(()=>{
 const X=[-48,-39,-34,-30,-27,-24,-22,-20,-19.104];
 for(let i=-23;i<=19;i++)X.push(i*.82);
 X.splice(X.findIndex(x=>x>10.88),0,10.88);
 const spine=(x,z)=>inletHeight(x,z);
 function sea(x,z){
  const r=(x-inletSpit(z))/(1.57+3.78*step(46,87,z));
  return .91-1.39*r*r-.76*step(53,36,z)+.094*cos(1.3*x+z)
 }
 function skin(x,n,fn,station){
  const o=[],p=(x,z)=>[x,fn(x,z),z-station];
  const node=(x,z)=>{
   const u=fn(x-.14,z)-fn(x+.14,z),v=fn(x,z-.14)-fn(x,z+.14),f=1/Math.hypot(u,.28,v);
   return [...p(x,z),u*f,.28*f,v*f]
  };
  // Shore bends taper laterally at the seawall. Keep the two exact
  // endpoints of the wide strand slab on its boundary, with a fan on
  // the lagoon side, so neither a gap nor a cap appears on a bend.
  const finish=station===-5;
  const left=node(-19.104,-10),right=node(10.88,-10),pivot=node(-4.1,-7);
  if(finish)o.push(...left,...pivot,...right);
  for(let i=0;i<x.length-1;i++)for(let j=0;j<n;j++){
   const z=station-5+j*10/n,b=station-5+(j+1)*10/n;
   const p=node(x[i],z),q=node(x[i],b),r=node(x[i+1],b),t=node(x[i+1],z);
   if(finish&&x[i]>=-19.104&&x[i]<10.88&&z< -7){
    if(j===2)o.push(...(x[i]<-4.1-1e-5?left:right),...q,...r);
    continue
   }
   o.push(...p,...q,...r,...r,...t,...p)
  }
  return o
 }
 return Array.from({length:9},(_,i)=>{
  const z=i*10-5;
  const shelf=z<28?X:X.filter(x=>x< -4);
  const a=skin(shelf,z<16?10:8,spine,z);
  const b=z>=35?skin(Array.from({length:34},(_,j)=>8+j*.67),10,(x,z)=>max(-1.16,sea(x,z)-step(42,33,z)),z):null;
  if(b)for(const v of b)a.push(v);
  return mesh(a)
 })
})();
function inletSand(z){
 const shelf=inletStrip[(z+5)/10];
 draw(shelf,0,0,0,1,1,1,0xe2bd87,z<16?7.104:7.11);
}
function inletSurface(){
 inletSand(-5);
 draw(inletWash,0,-.5,0,1,1,1,0x147f80,2.20)
}
function inletBank(s,sec,i,a){
 const z=sec.end;
 if(a<0&&z<32||a>0&&z<41)return;
 const x=a<0?-13.98+.77*cos(.24*z):inletSpit(z);
 const h=a<0?inletHeight(x,z):.91-.76*step(53,36,z);
 if(z>=70){
  draw(tidalMud,abs(x),-.063,0,10.37,6.086,13.3,0xccaa74,3.45);
  if(a<0)draw(tidalMud,22.307,-.17,0,15.73,8.36,14.71,0xdfb975,3.45)
 }
 if(z>54&&a>0||a<0)for(let j=0;j<8;j++){
  const w=.81+.29*cos(i+j),r=sin(j*2.4+i);
  draw(spartina,abs(x)+.94*r,h-.085,3.37*cos(j*2.4+i),1.23,w,1.9,j%3?0x9a9a46:0xaf984d,3.51)
 }
 if(a<0){
  for(let j=0;j<3;j++)boreBrush(20.8+2.4*j,1.24,3.1*cos(z+j),6.2,3.5+sin(i+j),6.3,i+j);
  if(z===55||z===35)palm(16.9,.63,1,7.3+.7*cos(z),.92);
 }else if(z===45||z===55){
  const b=z===45;
  for(let j=0;j<(b?5:3);j++){
   const u=3.91*cos(j*2.4),r=.98+.64*cos(j*1.2);
   draw(pebble,inletSpit(z+u)+1.05*sin(j*2.4),-.15,u,r*1.74,r,r*1.61,j%2?0x9a825e:0xac865b,2.41)
  }
  boreEgret(x,h+.086*cos(1.3*x+z)-.015,0,i,-1)
 }
}
// The lifesaving station is built over the old haul-out. The ladder
// landing, public lookout and the slip share a solid pile foundation.
const inletDeck=sceneryBays(),raftRed=0xbe3821,wharfBlue=0x185159;
const inletRing=surface(24,8,(j,t)=>{
 const a=TAU*j/8,r=.377+.087*cos(a);
 return [r*cos(t),r*sin(t),.084*sin(a)]
});
function lifeBuoy(x,y,z){
 draw(inletRing,x,y,z,1,1,1,0xd63c1c,3.63);
 for(let a of signs)for(let b of signs)
  rod([x+a*.193,y+b*.33,z],[x+a*.33,y+b*.193,z],.181,linen,1,8,3.63)
}
function inletJetty(a){
 const x=a*6.35,tip=a<0?16.18:11.18,n=a<0?6:4;
 for(let b of signs){
  const r=x+b*.934;
  box(r,.547,(tip+1.18)*.5,.198,.214,tip-1.18,0x724931,3.02);
  girder([r,.58,1.18],[r,-.224,-3.74],.182,.218,0x724931,3.02);
  for(let j=0;j<=n;j++){
   const z=1.18+2.5*j,h=j===n?2.21:j%2?1.052:1.3;
   cyl(r,(h-1.82)*.5,z,.258,h+1.82,pileWood,.98,10,3.03);
   cyl(r,h-.071,z,.267,.154,linen,1,10,3.63);
   if(j===n)for(let k=0;k<2;k++)cyl(r,h-.291-.362*k,z,.268,.193,raftRed,1,10,3.63);
   if(j<n&&j%2===0)girder([r,-.334,z],[r,.458,z+2.5],.154,.128,pileWood,3.03)
  }
 }
 for(let j=0;j<n*6;j++)box(x,.679,1.18+(j+.5)*2.5/6,2.329,.132,.411,j%3?0xb58354:0xc79464,3.02);
 for(let j=0;j<16;j++)box(x,.679-(j+.5)*.05,1.18-(j+.5)*.306,2.33,.134,.301,j%2?0xb5804b:0xc09059,3.02);
 for(let k=0;k<3;k++){
  const z=tip-1.61-3.13*k,b=x+1.18*a;
  rod([b,.657,z],[b,.313,z],.041,linen);
  cyl(b,.136,z,.232,.464,0x325466,1,10,4.35)
 }
}
function inletStation(){
 const frame=0xe7dbc7,wall=0x9e3e2b,steel=0x234751,glass=0x336670;
 // A long shed with two occupied boat bays.
 for(let j=-1;j<=1;j++){
  const x=j*3.924;
  cyl(x,1.37,3.4,.293,5.264,pileWood,.95,10,3.02);
  cyl(x,1.37,-3.4,.293,5.264,pileWood,.95,10,3.02);
  box(x,2.18,3.376,.29,3.71,.324,frame,6.18);
  box(x,2.18,-3.376,.29,3.71,.324,frame,6.18);
  girder([x,2.841,3.36],[x,3.891,5.06],.184,.165,steel,6.29)
 }
 for(let a of signs){
  const x=a*1.962;
  box(x,.799,0,3.89,.347,6.971,0x978570,6.1);
  box(x,2.38,-3.292,3.83,2.911,.24,wall,6.18);
  box(a*3.922,2.381,0,.234,2.912,6.87,wall,6.18);
  for(let k=-3;k<=3;k++)box(a*4.056,2.378,.881*k,.151,2.91,.075,frame,3.02);
  for(let b of signs){
   const r=x+.75*b;
   girder([r,1.008,2.73],[r,.031,9.46],.21,.23,steel,6.29);
   box(r,.679,6.091,.152,1.36,.174,pileWood,3.04);
   girder([r,1.264,-1.72],[r,1.264,2.31],.163,.165,pileWood,3.02)
  }
  // The rescue dories are racked in the dry, bows facing the slip.
  at(x,1.399,-.148,0,0,0,()=>{
   hull(fishHull,a<0?0xe4a632:raftRed);
   for(let b of signs)box(b,.342,0,.156,.13,3.64,carbon,4.03);
   box(0,.727,.39,1.229,.31,1.489,linen,4.16);
   box(0,.987,.428,1.144,.331,.084,glass,6.33)
  },.95,.9,.911)
 }
 box(0,3.907,.53,9.792,.351,9.263,0x795336,3.02);
 box(0,4.084,5.119,9.841,.25,.109,frame,6.17);
 box(0,5.491,-.207,7.31,2.814,6.178,wall,6.18);
 for(let a of signs){
  if(a<0)for(let j=-3;j<=3;j++){
   box(j*1.01,5.824,3.01,.941,1.27,.252,glass,6.33);
   box(j*1.01,5.211,3.15,.967,.083,.079,frame,3.02)
  }
  for(let j=-2;j<=2;j++)if(a<0||j!==-1)box(a*3.692,5.813,.081+1.046*j,.148,1.26,.988,glass,6.33);
  else{
   box(3.694,5.26,-.965,.142,2.294,1.034,frame,6.18);
   box(3.782,5.711,-.965,.062,.952,.843,glass,6.33)
  }
  if(a<0)box(-4.781,4.71,.496,.104,.102,8.973,frame,6.29);
  else{
   box(4.781,4.71,-3.162,.104,.102,1.664,frame,6.29);
   box(4.781,4.71,2.438,.104,.102,5.088,frame,6.29)
  }
  for(let j=0;j<7;j++)if(a<0||j!==2)box(a*4.779,4.448,j*1.468-3.923,.083,.889,.087,steel,6.29);
  for(let b of signs)box(a*3.632,5.536,b*2.944-.154,.211,2.844,.242,frame,6.18)
 }
 for(let j=0;j<9;j++)box((j-4)*1.194,4.591,5.056,.088,1.041,.094,steel,6.29);
 for(let y of [4.53,5.074])box(0,y,5.056,9.652,.086,.095,frame,6.29);
 lifeBuoy(-2.817,4.573,5.121);lifeBuoy(2.817,4.573,5.121);
 // Glazed lookout, sloped storm eaves and radio aerial.
 box(0,6.953,-.097,8.916,.374,7.652,frame,6.18);
 box(0,7.164,-.097,8.795,.123,7.557,raftRed,6.18);
 box(-.743,7.42,.196,4.271,.412,3.683,wall,6.18);
 box(-.743,8.371,.196,4.308,1.607,3.726,0x35707c,6.33);
 for(let a of signs){
  for(let j=0;j<5;j++)box(-2.863+1.061*j,8.364,.197+1.891*a,.11,1.651,.107,frame,6.18);
  for(let j=0;j<3;j++)box(-.744+2.168*a,8.364,.197+(j-1)*.93,.096,1.651,.104,frame,6.18);
  at(-.744+a*1.352,9.542,.172,0,0,-a*.24,()=>{
   box(0,0,0,2.806,.279,4.895,raftRed,6.18);
   box(0,-.094,2.442,2.806,.174,.091,frame,6.29);
   for(let j=-5;j<=5;j++)box(0,.138,j*.438,2.806,.049,.057,wall,6.29)
  });
  draw(boatGable,-.744,9.117,.182+1.874*a,4.452,.634,.187,frame,6.18)
 }
 cyl(1.946,9.69,1.16,.092,5.171,steel,.632,8,6.29);
 for(let j=0;j<3;j++)box(1.946,11.724-.331*j,1.16,.571+j*.319,.054,.054,alloy,6.51)
}
function inletLanding(){
 // The public staircase links the lookout deck to the first landing.
 const x=-10.472,z=10.711;
 for(let j=0;j<15;j++)box(x+j*.234,.745+(15-j)*.218-.09,z,.242,.201,1.674,0xb48358,3.02);
 box(-10.806,3.918,z,1.166,.33,1.718,0xa57145,3.02);
 for(const a of signs){
  const v=z+.806*a;
  girder([x,3.783,v],[x+3.51,.501,v],.137,.19,graphite,6.29);
  girder([x,4.941,v],[x+3.51,1.66,v],.109,.118,linen,6.29);
  for(let j=0;j<=15;j+=3)box(x+j*.234,.94+(15-j)*.218,v,.104,1.424,.119,graphite,6.29)
 }
}
function inletWindsock(){
 const m=9.823;
 cyl(-11.577,6.91,14.313,.071,5.84,graphite,.75,8,6.29);
 for(let a of signs)rod([-11.577,m,14.313],[-11.04,m+.216*a,14.35],.029,alloy,.825,6,6.29);
 let p=[-11.04,m,14.35];
 for(let j=0;j<7;j++){
  const u=j/7,r=time*4.3-4*u;
  const q=[p[0]+.391,p[1]-.046-.083*u+.061*sin(r),p[2]+.136*sin(r*.641)];
  rod(p,q,.437-.209*u,j%2?linen:0xe34619,.92,9,3.61);p=q
 }
}

function inletLights(){
 const alpha=occlusion,night=step(.68,.11,skyState.day);
 if(!night)return;
 occlusion=1-(1-alpha)*night;
 // Warm lookout windows, recessed task lights over the boat racks,
 // and white cap strips on the tide gauges at the heads of both piers.
 at(-16.14,0,11.926,0,0,0,()=>{
  for(let j=0;j<4;j++)box(-2.334+1.061*j,8.349,2.073,.961,1.426,.022,j<2?0xef9d4d:0xb15c26,3.92);
  for(let j=-1;j<=1;j++)box(1.427,8.349,.197+.93*j,.019,1.426,.833,0xb15c26,3.92);
  for(let a of signs)box(a*1.974,3.693,4.071,2.537,.102,.221,0xffdf9d,3.93)
 });
 for(let a of signs)for(let b of signs)cyl(6.35*a+.934*b,2.208,a<0?16.18:11.18,.266,.083,0xe4f5ec,1,10,3.93);
 occlusion=alpha
}
// A lagoon pilot's outrigger. The curved leech and both bamboo spars
// share a single cut. Wind fills the sail without pulling its corners
// off the spars, and the whole craft rides the wash at its own station.
const pilotHull=hullMesh([
 [-6.16,0,0,1.04],[-5.42,.27,.34,.62],[-4.28,.588,.516,.346],[-2.026,.795,.561,.204],
 [1.84,.793,.56,.204],[4.33,.527,.464,.388],[5.681,.216,.322,.787],[6.23,0,0,1.231]
],16,3,.741);
function pilotCloth(u,v){
 const arc=sin(PI*v);
 return [-.912*arc*u*(1.53-.87*u),1.641+u*(1.094+10.51*v),4.261-u*(11.572-5.08*v-.949*arc)]
}
const pilotCanvas=(()=>{
 const panels=[[],[],[],[]],n=32,m=16;
 for(let j=0;j<n;j++)for(let i=0;i<m;i++){
  const k=i<1||j<1||j===n-1?0:
   j<5||j>19?j>23&&j<28||j===4?3:2:1;
  const u=i/m,v=j/n,b=(i+1)/m,d=(j+1)/n;
  const p=pilotCloth(u,v),r=pilotCloth(b,d);
  if(i)tri(panels[k],p,pilotCloth(u,d),r);
  tri(panels[k],r,pilotCloth(b,v),p)
 }
 return panels.map(data=>mesh(data))
})();
function pilotBoat(){
 const x=14.19,z=13.986,yaw=.972+.016*sin(time*1.27);
 const t=time,anchor=M[11],s=D-anchor-z;
 const level=.054*sin(.59*(-s)+1.44*t+1.58*(x-11.88))+.013*cos(-s*1.9-t);
 const height=-.086+level;
 let stern,beam;
 at(x,height,z,.013*cos(1.987*t),yaw,.022*sin(1.42*t),()=>{
  const f=(x,y,z)=>[M[3]+M[0]*x+M[1]*y+M[2]*z,M[4]*x+M[5]*y+M[6]*z,
      M[11]-anchor+M[8]*x+M[9]*y+M[10]*z];
  stern=f(0,1.024,-5.381);beam=f(-.741,.84,-1.681);
  hull(pilotHull,0xbd5126);
  at(0,.157,0,0,0,0,()=>hull(pilotHull,wharfBlue),1.013,.933,1.004);
  box(0,.884,-.106,1.331,.084,6.83,0xa56841,3.02);
  // Float and sprung crossbeams with rope lashings.
  at(3.561,.016,-.366,0,0,0,()=>hull(pilotHull,0xffe5a3),.43,.61,.712);
  for(let a of signs){
   const r=1.681*a;
   rod([-.984,.86,r],[2.91,1.016,r],.171,pileWood,.817,9,3.03);
   rod([2.91,1.016,r],[3.573,.381,r],.137,pileWood,.821,9,3.03);
   for(let j=0;j<3;j++)rod([2.74+j*.055,.963,r-.098],[2.74+j*.055,1.043,r+.096],.044,linen);
   for(let j=0;j<3;j++)rod([-.621,.911,r+j*.019],[.67,.911,r+j*.02],.042,0xba894f)
  }
  const top=pilotCloth(1,1),clew=pilotCloth(1,0),tack=pilotCloth(0,0);
  rod(tack,top,.147,0xb27d3a,.448,10,3.03);
  rod(tack,clew,.124,0x98572a,.67,10,3.03);
  rod([0,.846,.521],pilotCloth(.576,1),.186,0x794833,.72,10,3.03);
  rod(tack,[0,.822,4.32],.095,alloy,.83,8,6.29);
  rod(clew,[0,1.147,-5.751],.043,linen,.71,6);
  for(let a of signs)rod([a*.741,.866,-1.646],pilotCloth(.576,1),.034,0x856036,.72,6,3.64);
  const fill=.916+.126*sin(t*1.28)+.061*sin(3.61*t);
  at(0,0,0,0,0,0,()=>{
   const cloth=[0x244654,0xffe9b2,0xd33d1c,0xf19b2d];
   for(let j=0;j<4;j++)draw(pilotCanvas[j],0,0,0,1,1,1,cloth[j],3.61);
   for(let j=0;j<16;j++)rod(pilotCloth(1,j/16),pilotCloth(1,(j+1)/16),.041,0x7c451d,1,5,3.62);
  },fill,1,1);
  at(-.469,.928,-2.938,.022*cos(3*t),-.622,0,()=>beachGuest(6,0xe69e24))
 });
 // Slack, with the upper endpoints moving with the boat.
 for(const [p,q] of [[beam,[7.284,1.637,11.18]],[stern,[7.284,.889,6.18]]]){
  const b=[mix(p[0],q[0],.5),mix(p[1],q[1],.5)-.269,mix(p[2],q[2],.5)];
  rod(p,b,.052,0xbca47c,1,6,3.64);rod(b,q,.052,0xbca47c,1,6,3.64)
 }
}
// Whitewater kicks out from the two leading piles as the surge hits.
// Use the height at each post, not the height under the rider.
function inletSpray(a){
 const z=a<0?16.18:11.18,x=a*5.416,u=z+M[11];
 if(abs(u)>9)return;
 const h=boreLevel(x,u),w=step(-9,-2,u)*step(9,2,u);
 const group=layer,alpha=occlusion;
 layer=2;
 for(let j=0;j<8+15*geomDetail;j++){
  const p=mod(j*1.735+2.28*time,1),lift=p*(.74-p)*3.17;
  const r=w*(.037+.042*sin(j*2.42)**2)*sin(PI*p);
  const y=h+.044+lift*(.54+.76*sin(7.937*j)**2);
  const xx=x-a*(.17+.823*p+.149*cos(1.28*j)),zz=z+.461*p+.24*sin(1.72*j);
  if(j%5){
   occlusion=alpha;
   draw(gem,xx,y,zz,r,.841*r,1.23*r,0xdef7f4,1.805)
  }else{
   occlusion=1-(1-alpha)*.673*(1-p);
   draw(softPuff,xx,y-.057,zz,9.11*r,6.527*r,11.621*r,0xc3edf1,8.32)
  }
 }
 layer=group;occlusion=alpha
}
// Skimmers break away from the shoal, staying outside the racing
// corridor and on the upriver side of the proa and all its rigging.
function inletFlock(t){
 for(let j=0;j<4;j++){
  const flight=t+1.26-.104*j,stroke=8.93*time+j*2.19;
  const x=11.046+7.3*flight+1.34*j,z=28.17+2.17*j-.578*sin(1.77*time+j);
  const w=step(7.73,9.44,x)*step(20,16,x);
  if(!w)continue;
  const climb=step(-.12,.51,flight),y=.614+climb*(3.41+.24*j)+.14*cos(stroke);
  const alpha=occlusion;occlusion=1-(1-alpha)*w;
  at(x,y,z,-.411*sin(PI*climb),half+.115*cos(flight*2.1),.069*sin(stroke),()=>{
   hull(gullBody,0x384450,5.37);
   rod([0,.148,.316],[0,.074,.79],.111,0xe45423,.106,6);
   for(let a of signs)at(0,.013,0,0,0,a*(.147+.61*sin(stroke)),()=>{
    wing(gullArm,a,0xf5ede1,5.37);
    at(a*.704,0,0,0,0,a*(-.234+.417*sin(stroke-.77)),()=>wing(gullHand,a,0x2c3744,5.37))
   })
  },.707);occlusion=alpha
 }
}
function shoreLaunch(t){
 const saved=seed;seed=477991;
 inletDeck(0,0,()=>{
  for(const a of signs)inletJetty(a);
  at(-16.14,0,11.926,0,0,0,inletStation);
  inletLanding();
  for(let j=0;j<6;j++){
   const x=-21.61-.713*j,z=14.39+j*3.53;
   draw(pebble,x,.572,z,3.394,1.68,4.118,j%2?0xc1a274:0xac8f6c,2.41);
   boreBrush(x-1.478,1.36,z,5.473,2.96+.47*cos(j),4.631,j)
  }
 });
 inletWindsock();inletLights();
 if(M[11]<8){
  palm(-23.104,1.11,17.11,9.192,1.53);
  palm(-27.581,1.11,23.473,10.12,-.88)
 }
 if(M[11]<7)pilotBoat();
 if(M[11]< -18)inletFlock(t);
 wharfWorker(6.414,.747,7.366,4);
 at(-6.221,.748,8.02,0,.61,0,()=>beachGuest(6,0xdd601f));
 at(-6.346,.748,12.477,0,.37,0,()=>beachGuest(2,0xffe17a,false,true));
 for(let a of signs)inletSpray(a);
 seed=saved
}
