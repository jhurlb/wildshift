'use strict';
function fish(x,y,z,phase,c,r){
 at(x,y,z,.052*sin(phase),half+.21*sin(phase),.073*cos(phase),()=>{
  reefFish(phase,c)
 },r)
}
function turtle(r,t=time,shell=0x926636){
 at(0,0,0,0,0,0,()=>seaTurtle(t,shell),r)
}
function rayFish(t=time,c=0x2763a0,sail=0){eagleRay(t,c,sail)}
function jelly(t,c){jellyBell(t,c)}
function oceanLife(k){
 const track=courseAt(D),{dive,bore}=track;
 const sea=height(dive-5)-trackY,old=occlusion;
 seed=823388;
 for(let i=0;i<62+103*detail;i++){
  const x=rnd()*19-9.5,z=mod(D+53*rnd(),53)-47;
  const y=height(D-z)-trackY+mod(rnd()*7.64+time*(.43+.38*rnd()),7.64);
  const r=k*(.012+rnd()*.036)*step(.048,.39,sea-y);
  draw(gem,x+.32*sin(y+i),y,z,r,r*1.263,r,0x95b5bd,1.86)
 }
 // Only pass a high shoal over the lanes where the full school can
 // clear the surface. A longer late-lap shelf is too shallow.
 const first=dive+48;
 for(let s=first+max(0,Math.ceil((D-first-10)/62))*62;s<min(bore-48,D+80);s+=62){
  if(sea+trackY-height(s)<6.55||!reefSchoolClear(s))continue;
  occlusion=1-(1-old)*step(80,56,s-D)*step(.14,.75,k);
  gardenShoal(s,track)
 }
 occlusion=old;
 reefWhales(track);
 bubbleVents(track)
}
// Narrow and stepped silhouettes break up the two sides of the boulevard.
function tower(x,z,w,h,d,c,detailLevel){
 const glass=pick([0x305572,0x436d7b,0x56728a,0x29536b]);
 box(x,h*.5,z,w,h,d,c,3.27);
 box(x,h+.23,z,w+.48,.55,d+.48,0xc5beb2);
 box(x,h+.961,z,w*.62,.99,d*.62,0x3b5157);
 const dir=-Math.sign(x);
 const paneX=x+dir*(w*.5+.045),front=z+d*.5+.071;
 for(let floorY=4.71;floorY<h-.85;floorY+=3.104){
  box(paneX,floorY,z,.141,2.42,d-.58,glass,1.57);
  box(x,floorY,front,w-.66,2.42,.091,glass,1.57);
  box(x,floorY,z-d*.5-.028,w-.64,2.42,.08,glass,1.57);
  box(x-dir*(w*.5+.019),floorY,z,.079,2.417,d-.591,glass,1.57);
  if(detailLevel&&floorY<18){
   box(paneX+dir*.132,floorY-1.31,z,.411*detailLevel,.16*detailLevel,d-.29,c);
   box(x,floorY-1.32,front+.14,w-.43,.142*detailLevel,.392*detailLevel,c)
  }
 }
 for(let j=-2;j<=2;j++){
  box(paneX+dir*.111,h*.5,z+j*d*.182,.23,h,.126,c);
  box(x+j*w*.18,h*.5,front+.086,.146,h,.191,c);
  box(x+j*w*.18,h*.5,z-d*.5-.085,.145,h,.121,c);
  box(x-dir*(w*.5+.074),h*.5,z+j*d*.182,.124,h,.141,c)
 }
 if(detailLevel){
  for(const a of signs){
   cyl(x+a*w*.149,h+1.566,z,w*.201,.262,ink,1,10);
   for(let j=-2;j<=2;j++)box(x+a*w*.149,h+1.706,z+j*.249,1.374,.044,.058,alloy);
   box(paneX+dir*.149,1.548,z+a*.589,.115,2.718,1.113,0x355869,6.33);
   box(paneX+dir*.226,1.381,z+a*.14,.091,.782,.041,alloy,6.51)
  }
  for(let j=-3;j<=3;j++)box(paneX+dir*.099,1.598,z+j*d*.141,.129,2.971,.118,ink)
 }
 box(paneX,1.65,z,.162,2.97,d-.24,0x11375a,3.84);
 box(paneX+dir*.66,3.229,z,1.5,.135,d,0x132939);
 box(paneX+dir*1.36,3.11,z,.094,.116,d-.03,0xffba64,3.92)
}
// Moving cross traffic clears the avenue ahead of the player. Leave an
// intersection open if any part of a lane obstacle extends into its path.
function crossingVehicle(s,sec){
 const line=s+2;
 let next=Infinity;
 for(const h of hazards){
  if(h.s<line+2.66&&h.s+obstacleDepth(h)>line-2.66)return;
  if(h.s>=line&&h.s<next)next=h.s
 }
 const a=sec.u%120===25?1:-1,bus=sec.u%180===85;
 const now=timeAt(line),ahead=now-timeAt(D);
 // If the next decision sits just beyond the junction, send cross
 // traffic earlier. The *tail* must clear all three lanes in time to
 // see the avenue, even in a boost. Keep the normal pace on open blocks.
 const extra=next<Infinity?max(0,.51-(timeAt(next)-now)):0;
 const x=a*22*((bus?1.013:.84)+extra-ahead);
 if(abs(x)<31)return {x,a,bus}
}
function crossTraffic(s,sec){
 const vehicle=crossingVehicle(s,sec);
 if(!vehicle)return false;
 const {x,a,bus}=vehicle;
 const old=occlusion;
 occlusion=1-(1-old)*step(31,24,abs(x));
 const colour=bus?oxide:[0xb67e54,0x64818d,0xd0be9d,0x394343][floor(s/10)%4];
 at(x,0,-2,0,a*half,0,()=>traffic(colour,bus,a*x));
 occlusion=old;
 return a*x>-5&&a*x<(bus?13:9)
}
function streetLamp(a){
 const x=a*5.35;
 cyl(x,2.85,0,.149,5.77,ink,.72);
 cyl(x,.497,0,.271,.775,graphite,.72);
 rod([x,5.022,0],[a*4.59,5.611,0],.081,ink);
 round(a*4.972,5.711,0,1.063,.183,.396,.084,ink);
 box(a*4.879,5.611,0,.789,.052,.287,fade(0xffdc9c,0x171d22,skyState.blackout),3.93)
}
function planter(a){
 const x=a*6.79;
 box(x,.39,0,1.496,.641,1.52,0x414f56,6.1);
 box(x,.697,0,1.581,.121,1.631,alloy);
 box(x,.767,0,1.443,.048,1.476,0x422c24);
 cyl(x,1.738,0,.216,2.106,0x765638,.63,8,3.04);
 streetTree(a,x)
}
function crossingSignal(a,occupied){
 const x=a*5.34,post=0x364658;
 cyl(x,2.712,3.99,.154,5.424,post);
 cyl(x,.436,3.99,.379,.874,post,.747);
 rod([x,5.3,3.99],[a*3.89,5.3,3.99],.146,ink);
 rod([x,4.89,3.99],[a*4.769,5.297,3.99],.078,ink);
 round(a*3.91,4.85,3.99,.453,1.22,.286,.071,ink);
 // Battery-backed signals keep a red stop for actual cross traffic.
 // At clear intersections an amber caution replaces the green.
 const caution=skyState.blackout>.45&&!occupied;
 for(let j=-1;j<=1;j++){
  const lit=j===(occupied?1:caution?0:-1);
  round(a*3.91,5.003+j*.362,4.184,.391,.048,.189,.024,carbon);
  ball(a*3.91,4.85+j*.362,4.141,.296,.286,.086,lit?(occupied?0xff3819:caution?0xff9d14:0x21edaa):0x4a3631,lit?3.93:0)
 }
}
function boulevard(s,sec){highStreet(s,sec)}
function pedestrian(j,react,stride=null,crew=false,torso=0){
 const c=[0xbf823d,0xbf5b42,0x4684a4,0x764153,0xccc8a7,0x354144][mod(j,6)];
 const skin=beachSkins[mod(j+4,6)],trousers=j%3?0x293039:0x5e6061;
 const walking=stride!==null,phase=walking?stride*TAU:0;
 const near=step(29,12,abs(M[11])/(.55+.45*geomDetail));
 const detail=step(55,34,abs(M[11])/(.66+.34*geomDetail));
 const hip=walking?.863+.014*sin(2*phase):.914;
 const shift=walking?.071*sin(phase):.062*sin(j*2+time*1.8);
 for(let a of signs){
  const u=mod((stride||0)+(a<0?.5:0),1),swing=clamp((u-.54)/.46);
  const z=walking?-.269+(swing?.538*(1-ease(swing)):u*.997):a*.099;
  const lift=walking?.136*sin(PI*swing):0,ankle=.108+lift;
  // Keep a planted foot still in world space and solve the leg in
  // the sagittal plane. The swing leg lifts clear of the pavement.
  const dy=hip-ankle,midZ=z*.5;
  const len=Math.hypot(dy,z);
  const arc=sqrt(max(0,.412**2-.25*len**2))/len;
  const knee=[a*.115,(hip+ankle)*.5-z*arc,midZ-dy*arc];
  rod([.105*a,hip,0],knee,.175,trousers,.939,6,3.61);
  rod(knee,[.127*a,ankle,z],.173,trousers,.69,6,3.61);
  if(near)at(.127*a,.031+lift,z-.036,.218*sin(TAU*swing),PI,0,
   ()=>guestFoot(0,0,0,carbon,true));
  else box(.127*a,.057+lift,z-.036,.127,.114,.266,carbon,3.61)
 }
 if(detail)draw(shortsWaist,0,hip,0,detail,1,detail,trousers,3.61);
 if(torso)modelPart(torso);
 at(0,hip,0,-.052,shift,shift-.082*react,()=>{
  draw(shirt,0,.264,0,.497,.674,.363,crew?0xe9681d:c,3.63);
  if(crew&&detail){
   const before=occlusion;
   occlusion=1-(1-before)*detail;
   draw(workTape,0,0,0,1,1,1,0xffefca,6.23);
   occlusion=before
  }
  for(let a of signs){
   const u=react*(a===1?1:.52);
   const angle=walking?.186*a*cos(phase):0;
   const elbow=[a*(.252+.085*u),.193+.36*u,.087-.18*u+angle];
   const hand=[a*(.276+.126*u),-.09+.929*u+.044*abs(angle),-.063-.14*u+1.42*angle];
   guestArm([a*.192,.47,0],elbow,hand,c,skin,near);
   if(walking&&j%4===1&&a===1){
    const [x,y,z]=hand;
    box(x,y-.201,z,.146,.344,.468,0x6a3928,3.61);
    box(x,y-.062,z,.131,.097,.218,0x332c2a,3.61)
   }
  }
  at(0,.743,0,.046-.16*react,PI-.32*react+.142*sin(time*.89+j),0,
   ()=>guestHead(0,0,skin,j%2?0x29202a:0x4d3429,null,near,crew))
 });
 if(torso)modelPart(0)
}
// A seated crowd. Reuse a coarse outline at long range and reveal the
// legs, folded arms and caps as the stands come into view.
const fanTorso=loft([[-.013,.174,.151],[.44,.23,.135],[.538,.221,.131],[.609,.081,.083],[.61,0]],8);
function spectator(col,i,k){raceSpectator(col,i,k)}
function paddock(s,sec){circuitDistrict(s,sec)}
function newSurface(s,sec){
 if(sec.id===5)return reefFloor(s,sec);
 portRoad(s,sec)
}
function newScenery(s,sec,near){
 if(sec.id===5){
  if(sec.u<134||sec.end<123)reefPassage(s,sec);
  if(sec.end<10)return;
  const drop=1.37*(1-step(0,45,min(sec.u,sec.end)));
  const depth=height(sec.start-5)-height(s)+drop;
  at(0,-drop,0,0,0,0,()=>reef(s,sec),1,clamp((depth-.43)/7.51,.05,1),1)
 }
 if(sec.id===6)paddock(s,sec,near);
 if(sec.id===7)boulevard(s,sec,near)
}
function newHazard(o,s){
 if(o.street)return streetEncounter(o,s);
 if(o.id===5){
  const t=time+o.s,i=o.variant%4;
  const z=D-s,near=step(-33,-2,z)*step(8,1,z),side=i%2?1:-1;
  const yaw=(o.drive?.speed<0?PI:0)+.092*sin(2.18*t);
  // The jelly turns with the current. Turtles tuck toward the sand,
  // while eagle rays bank to show the pale underside before the dive.
  // Keep both on their scheduled line and within the clearance window.
  animalPass=16;
  if(o.type===0)at(0,.021,0,0,.31*sin(t*.77),0,
   ()=>jelly(t,[0xff2773,0xff653c,0xe32778,0xff4d79][i]));
  if(o.type===1)at(0,.994+.103*sin(t*2.46)-.119*near,0,.078*cos(t*2.46)+.086*near,yaw,.098*sin(2*t),
   ()=>turtle(1,t+.232*step(-34,8,z),[0xd35c14,0xd57421,0xca5324,0xb96414][i]));
  if(o.type===2){
   // Bank into a shallow dive, then flatten the disc for the crossing.
   const sail=step(-5,-18,z),pitch=.097*sin(t*3)-.029*near+(o.drive?.speed<0?.236:-.236)*sail;
   at(0,2.316+(.097-.074*near)*sin(t*2),0,pitch,
    yaw,side*((.15+.065*cos(t*1.74))*(1-.78*near)+.139*sail),
    ()=>rayFish(t+.213*step(-32,9,z),[0x172875,0x155883,0x2655a9,0x413178][i],sail),.961,1.15,.951)
  }
  animalPass=0
 }else if(!o.type){
  if(o.id===6){
   const turn=clamp(roadBend(s)*32+.087*cos(s*.052+2.63*(o.racer??0)),-.4,.4);
   goKart(o.color,turn,false,s,o.racer??o.variant)
  }
  else traffic(o.color,o.bus,o.s-s,headlamps(o))
 }else if(o.type===1&&o.id===6){
  for(let j=-2;j<=2;j++){
   const x=j*.459;
   cyl(x,.463,0,.412,.91,j%2?cream:0xde4421,1,18,1.89);
   for(const y of [.036,.372,.573,.914])cyl(x,y,0,.446,.052,ink,1,18);
   cyl(x,.939,0,.368,.021,graphite,1,16);
   cyl(x,.947,.099,.094,.025,alloy,1,12,6.5)
  }
 }else barrier(o.type===1)
}
