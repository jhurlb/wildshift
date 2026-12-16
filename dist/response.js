'use strict';
// The incident is tied to a particular lit bay of a real building.
// Cross streets, the viaduct, concourse and open quay have no windows.
function fireAddress(h,sec){
 const u=10*floor((h.s-sec.start)*.1)+5;
 if(u%60===25||u%60===5||u%300===195||u<15||u>sec.len-15||
   h.l>0&&portPromenade({...sec,u}))return 0;
 return sec.start+u
}
// One street address owns each convoy, its obstacle span and the
// positions used for sound. Positive local Z points back at the skater.
const cityResponse=(()=>{
 const enamel=0xd52823,vanilla=0xffeed2,midnight=0x13263d,iron=0x252f36;
 const silver=0xa7b8c1,lemon=0xeff45a,brass=0xc39352;
 function roofLight(x,y,z,w,patrol,t){
  round(x,y,z,w,.082,.246,.039,carbon,4.12);
  for(const a of signs){
   const blue=patrol&&a>0;
   // Low-frequency rotating reflectors, with a continuously lit lens.
   const pulse=step(-.76,.859,a*sin(9.74*time+t));
   const lens=blue?fade(0x1a44ec,0x68caff,pulse):fade(0xb61517,0xff4429,pulse);
   round(x+a*w*.294,y+.089,z,w*.398,.125,.223,.051,lens,3.93);
   box(x+a*w*.27,y+.103,z,w*.361,.053,.228,fade(lens,0xffedd3,pulse*.76),3.94);
   lampMist(x+a*w*.294,y+.089,z+.149*Math.sign(M[10]),lens,.918+.393*pulse,true)
  }
  round(x,y+.081,z,w*.166,.083,.21,.028,0x91a1aa,4.32)
 }
 function patrolCar(o,travel,detail){
  traffic(midnight,false,travel,headlamps(o));
  if(!o.lostLight)roofLight(0,1.54,-2.147,1.436,true,o.s);
  // High contrast door panels, yellow waist stripe and roof numbers.
  for(const a of signs){
   const x=a*.998;
   round(x,.681,-2.037,.039,.462,1.659,.018,vanilla,4.34);
   box(a*1.022,.573,-2.041,.014,.056,1.637,0xfdbb26,4.06);
   box(a*1.024,.711,-2.287,.014,.372,.028,graphite,4.12);
   rod([a*.279,.346,.012],[a*.279,.869,.049],.051,graphite,1,8,4.12);
   if(detail){
    rod([a*.703,1.485,-2.661],[a*.751,1.953,-2.821],.021,carbon,.48,6);
    at(a*1.024,.736,-1.811,0,a*half,0,()=>fleetMark('POLICE',0,0,0,.134,midnight));
    box(a*.698,.656,-4.099,.252,.079,.039,a<0?0xff3122:0x3e8bff,3.93)
   }
  }
  for(const y of [.39,.801])rod([-.311,y,.053],[.312,y,.053],.043,graphite);
  round(0,.791,-4.099,1.044,.252,.034,.011,vanilla,4.33);
  if(detail){
   at(0,.805,-4.125,0,PI,0,()=>fleetMark('POLICE',0,0,0,.17,midnight));
   at(0,1.519,-2.531,-half,0,0,()=>fleetMark('P  '+(21+o.variant),0,0,0,.246,vanilla))
  }
 }
 function chase(o,travel,detail){
  // Both vehicles stay entirely inside the lane. The pursuer takes
  // the opposite side of the same line to look past the lead car.
  const lean=.161*sin(o.s+time*1.57);
  if(!o.patrolOnly)at(lean,0,0,0,0,0,()=>{
   const colour=[0xe14a22,0xf6a012,0x9e2360,0x2ba48a][(o.variant+floor(o.s/600))%4];
   traffic(colour,false,travel);
   for(let a of signs){
    box(a*.152,1.517,-2.264,.178,.012,1.061,ink,4.14);
    rod([a*.553,.907,-3.671],[a*.593,1.167,-3.799],.071,carbon,1,7,4.13);
    box(a*.901,1.188,-3.771,.046,.182,.314,ink,4.13)
   }
   box(0,1.163,-3.78,1.809,.067,.203,carbon,4.13);
   round(0,.399,.037,1.819,.104,.139,.035,ink,4.13)
  });
  if(!o.leadOnly)at(-lean,0,-cityCab(o),0,0,0,()=>patrolCar(o,travel,detail))
 }
 function officer(o,detail){
  const skin=beachSkins[o.variant%6],sway=sin(time*3+o.s),duck=o.startle||0;
  for(const a of signs){
   const x=a*.109,z=.127*a;
   rod([x,.827,0],[x,.448,z+.046],.181,navy,.939,8,3.61);
   rod([x,.448,z+.046],[.156*a,.118,z],.171,midnight,.752,8,3.61);
   guestFoot(.156*a,.031,z+.044,carbon,true)
  }
  draw(shortsWaist,0,.852,0,1,1,1,navy,3.61);
  at(0,.851,0,.193+.037*sway-.436*duck,.084*sway+.509*duck,0,()=>{
   draw(shirt,0,.302,0,.486,.654,.338,midnight,3.63);
   round(0,.064,0,.462,.104,.345,.071,carbon,4.13);
   box(0,.068,.178,.108,.067,.021,silver,6.53);
   box(.128,.44,.157,.077,.093,.018,0xfaba24,6.54);
   box(-.143,.477,.118,.097,.148,.128,iron,4.13);
   rod([-.153,.505,.142],[-.192,.646,.138],.019,carbon,.71,6);
   guestHead(.764,.029,skin,0x2f231e,o.lostCap?0:midnight,detail);
   guestArm([.201,.479,0],[.264+.174*duck,.253+.268*duck,.18],[.118+.292*duck,.327+.466*duck,.382-.196*duck],navy,skin,detail);
   guestArm([-.203,.472,0],[-.257-.166*duck,.251+.222*duck,.196],[-.019-.353*duck,.413+.066*sway+.35*duck,.401-.183*duck],navy,skin,detail);
   if(!o.lostPad)at(.078,.358,.391,-.57,.23,0,()=>box(0,0,0,.167,.187,.035,vanilla,4.34))
  })
 }
 function warningCone(o,x,z,r=1){
  if(o.scattered)return;
  const t=o.brace||0,a=Math.sign(x);
  at(x+a*1.06*t,.937*t,z-.647*t,1.717*t,0,-a*2.47*t,()=>trafficPylon(0,0,r))
 }
 function parked(o,detail,patrol){
  if(patrol)at(-.124*o.l,0,-4.12,0,PI,0,()=>patrolCar(o,0,detail));
  else at(-.201*o.l,0,-9.546,0,PI,0,()=>traffic(o.color,false))
 }
 function stop(o,detail){
  const a=o.l;
  if(!o.scattered){parked(o,detail,true);parked(o,detail,false)}
  at(1.578*a,0,-7.682,0,-a*half,0,()=>officer(o,detail));
  warningCone(o,a*.741,.177,.927);
  warningCone(o,-a*.936,.177,.945)
 }
 // Combined meshes for repeated slats and ladder rungs, shared by
 // every engine in the city. The opening at the rear is a pump bay.
 const shutters=fittings(Array.from({length:11},(_,j)=>[0,.115*j-.575,0,.021,.029,1.294]));
 const rungs=fittings(Array.from({length:16},(_,j)=>[0,0,.286*j-2.145,.527,.052,.047]));
 const grille=fittings(Array.from({length:6},(_,j)=>[0,.066*j-.165,0,1.159,.029,.067]));
 function ladder(){
  for(const b of signs)box(b*.249,0,0,.069,.148,4.801,silver,6.51);
  draw(rungs,0,.005,0,1,1,1,silver,6.51)
 }
 function pump(o,s,k){
  const travel=o.s-s,red=o.variant%3?0xc7281f:0xe94221;
  const paint=o.variant%2?lemon:vanilla;
  const code=12+o.variant;
  round(0,.545,-3.695,1.968,.344,7.019,.099,graphite,4.12);
  // Bumper, crew cab, pump body and a row of equipment shutters.
  round(0,.509,-.176,2.409,.338,.339,.104,silver,6.52);
  round(0,1.098,-1.289,2.373,1.283,2.339,.166,red,4.04);
  round(0,1.55,-1.213,2.394,.224,2.233,.084,vanilla,4.34);
  round(0,2.234,-1.526,2.36,1.508,1.808,.151,red,4.04);
  round(0,2.135,-1.409,2.372,.917,1.582,.122,0x173342,3.85);
  round(0,2.839,-1.287,2.402,.327,2.316,.138,vanilla,4.34);
  round(0,1.755,-4.923,2.35,2.175,4.85,.113,red,4.04);
  round(0,1.307,-7.363,2.344,1.918,.186,.063,red,4.04);
  round(0,.481,-7.267,2.431,.205,.412,.062,silver,6.52);
  roofLight(0,3.022,-.414,1.946,false,o.s);
  // Driver and two-piece front glass recessed behind the frame.
  box(0,1.719,-.374,2.079,.147,.492,iron,4.13);
  box(0,2.218,-.195,.071,1.012,.147,red,4.04);
  box(0,1.707,-.119,2.016,.065,.064,red,4.04);
  for(const a of signs){
   box(1.084*a,2.167,-.494,.118,1.104,.742,red,4.04);
   rod([a*1.076,2.556,-.266],[a*1.281,2.514,-.114],.053,graphite,1,7,6.51);
   round(1.28*a,2.277,-.109,.151,.516,.188,.056,iron,4.12);
   rod([.936*a,1.76,-.102],[.283*a,1.916,-.09],.034,iron,1,6);
   const x=a*1.192;
   for(const z of [-1.314,-5.645]){
    tire(a*1.015,.479,z,.479,.309,silver,travel);
    for(let i=0;i<9;i++){
     const q=(i+.5)*PI/9;
     at(1.114*a,.479+.544*sin(q),z+.544*cos(q),-q,0,0,()=>box(0,0,0,.195,.208,.087,iron,4.12))
    }
   }
   for(let j=0;j<3;j++){
    const z=-3.328-j*1.521;
    round(x,1.857,z,.061,1.444,1.39,.029,0x868f8d,6.51);
    if(k)draw(shutters,x+.034*a,1.854,z,k,1,1,iron,6.53);
    box(a*1.243,1.247,z,.058,.068,.453,carbon,4.12)
   }
   box(x,2.71,-4.945,.054,.092,4.46,paint,1.91);
   box(x,.976,-3.572,.078,.122,2.289,paint,1.89);
   box(x,.631,-3.547,.131,.127,2.375,silver,6.51);
   // Two narrow extension ladders clipped to brackets on the roof.
   const rx=a*.707;
   for(const b of signs)box(rx,2.918,-4.923+b*1.749,.607,.152,.139,iron,4.12);
   if(!(o.spill>=(a<0?.04:.11)))at(rx,3.019,-4.923,0,0,0,ladder);
   // Front marker lamps, equipment hooks and reflective chevrons.
   const lit=.37+.63*step(-.31,.941,a*sin(time*9.74+o.s));
   round(a*.884,.992,-.103,.498,.51,.118,.056,iron,4.13);
   for(let b of signs){
    round(a*.881+.094*b,.906,-.035,.164,.153,.041,.02,vanilla,3.93);
    beam([a*(.275+b*.134),.373,-.001],[a*(.584+b*.134),.635,-.001],.017,
      b<0?red:paint,cube,.148,b<0?4.04:1.94)
   }
   lampMist(a*.881,.906,.003);
   box(a*.887,1.122,-.036,.379,.102,.049,fade(0xda2819,0xffcc85,lit),3.94);
   box(a*1.067,2.829,-.147,.157,.109,.094,0xff9821,3.94);
   box(a*.931,1.173,-7.447,.303,.473,.057,0xbc2514,3.93);
   if(k){
    const right=a*.533;
    box(right,1.879,-.632,.411,.517,.085,iron);
    draw(shirt,right,1.903,-.488,.434,.526,.298,navy,3.63);
    at(right,2.241,-.475,0,.101*cos(time+a),0,()=>
      guestHead(0,0,beachSkins[(o.variant+1+a)%6],0x352316,0,k,true),.924);
    for(const b of signs)
     guestArm([right+.174*b,2.063,-.443],[right+.216*b,1.844,-.369],
       [right+.149*b,1.829,-.211],navy,beachSkins[(o.variant+1+a)%6],k);
    at(1.198*a,1.265,-1.296,0,a*half,0,()=>fleetMark('FIRE  '+code,0,0,0,.194,vanilla,1.89))
   }
  }
  round(0,1.039,-.098,1.339,.562,.131,.061,silver,6.53);
  box(0,1.039,-.031,1.213,.432,.053,iron,4.12);
  draw(grille,0,1.039,-.023,1,1,1,silver,6.51);
  round(0,1.483,-.067,1.64,.248,.131,.051,red,4.04);
  if(k){
   const old=occlusion;occlusion=1-(1-old)*k;
   fleetMark('FIRE   '+code,0,1.482,.009,.176,vanilla,1.92);
   for(let j=-1;j<=1;j++)box(j*.289,2.911,-.141,.165,.082,.092,0xffb238,3.93);
   occlusion=old
  }
  // High-pressure lines end in real couplings on the back panel.
  for(const a of signs){
   const u=a*.948;
   roofLight(u,2.382,-7.345,.41,false,o.s+a);
   for(let j=0;j<3;j++)
    beam([a*.132,.6+.09*j,-7.466],[a*.751,.61+.128*j,-7.466],.04,
     j===1?red:paint,cube,.103,j===1?4.04:1.94);
   round(a*.88,1.68,-7.464,.135,.328,.068,.024,vanilla,1.92)
  }
  if(k)at(0,2.203,-7.465,0,PI,0,()=>fleetMark('ENGINE   '+code,0,0,0,.197,vanilla,1.93));
  round(0,1.437,-7.449,1.414,1.164,.076,.026,iron,4.12);
  for(const a of signs){
   rod([a*.36,1.729,-7.466],[a*.36,1.729,-7.503],.291,silver,1,10,6.52);
   rod([a*.33,1.143,-7.456],[a*.33,1.143,-7.568],.244,brass,1,10,6.52)
  }
 }
 function buildingFire(o,z,k){
  // Fire rolls across two adjacent window bays above the shop.
  const x=9.367-LANE,t=time+.126*o.s;
  for(const a of signs){
   const c=z+a*.843;
   round(x,8.141,c,.052,2.357,1.489,.025,0xb33111,1.87);
   for(let j=-2;j<=2;j++){
    const u=j*.271,lick=t*5.639+j*2+a,reach=1.378+.461*cos(lick)+.804*sin(lick*.718);
    const foot=[x-.128,7.029,c+u];
    const mid=[x-.405+.198*cos(lick),8.195,c+u+.11*sin(lick)];
    const tip=[x-.419+.239*sin(lick*1.33),8.256+reach,c+.951*u+.207*sin(lick*.891)];
    rod(foot,mid,.489,j%2?0xff6315:0xfe781b,1.04,8,3.94);
    rod(mid,tip,.487,j%2?0xfe5516:0xed3310,.019,8,3.94);
    rod([x-.328,7.031,c+u],[mid[0]-.25,mid[1]+.53*reach,mid[2]],.374,
      j%2?0xffb723:0xffdc6a,.063,8,1.94)
   }
  }
  // Drift is tied to the incident's clock and address, never the camera.
  const old=occlusion;
  for(let j=0;j<16;j++){
   const u=mod(j*.618+t*.249,1),w=.569+u*2.893;
   occlusion=1-(1-old)*step(0,.15,u)*step(1,.757,u)*.832;
   const c=fade(0x6b4238,0x4b5059,u);
   draw(softPuff,x-.693-.934*u+.253*sin(j+t),8.557+u*9.703,
     z+1.23*sin(j*17+2*u)+1.32*u,1.79*w,1.495*w,1.865*w,c,3.45)
  }
  for(let j=0;j<12;j++){
   const u=mod(j*.393+t*.79,1);
   occlusion=1-(1-old)*k*step(1,.712,u);
   draw(fleck,x-.532-u*.84+.231*sin(t+j),8.079+u*3.534,z+sin(8*j+u*1.4)*1.365,
     .041,.116,.039,0xffac37,3.94)
  }
  occlusion=old
 }
 function hoseLine(points){
  for(let j=1;j<points.length;j++){
   const a=points[j-1],b=points[j];
   rod(a,b,.105,0xd69a49,1,7,3.63);
   ball(...b,.111,.111,.111,0xd69a49,3.63)
  }
 }
 function branchPose(o,clock){
  const bay=o.s-o.window;
  const z=bay+clamp(Math.round((-1-bay)/1.697),-1,1)*1.697;
  const t=clock*3.673+o.s;
  // The hose kicks toward vertical. Feet and building stay at their
  // original address and both hand targets follow the live nozzle.
  const spurt=o.spurt||0;
  const hip=[1.162,.576,-1.031],wall=9.128-LANE;
  const sill=z+(z<-.887?.847:-.847)+.244*sin(t);
  const heading=atan2(wall-hip[0],sill-hip[2]);
  const tx=mix(wall,2.16,spurt),tz=mix(hip[2],sill,(tx-hip[0])/(wall-hip[0]));
  const ty=5.49+.231*cos(.716*t)+2.13*spurt;
  const tilt=atan2(ty-1.074+1.513,Math.hypot(tx-hip[0],tz-hip[2])-.469);
  const barrel=u=>[.165,1.074+u*sin(tilt),.469+u*cos(tilt)];
  return {tx,ty,tz,hip,heading,barrel,z}
 }
 // The feed belongs to the tender. Its latch comes off the branch
 // pipe, leaving a live line that whips from the pump's rear outlet.
 function supply(o,t=0,advance=0){
  const {hip,heading,barrel}=branchPose(o,time-t);
  const socket=transform(hip[0],0,hip[2],0,heading,0);
  const b=mount(socket,...barrel(-.396)),c=mount(socket,...barrel(-.257));
  const line=[[.33,1.143,-2.209],[.33,1.063,-1.946],[.39,.758,-1.804],
   [.547,.377,-1.722],[.739,.13,-1.702],[1.013,.094,-1.699],
   [1.194,.215,-1.843],mount(socket,.489,.557,.168),b,c];
  const pull=step(.74,4.174,advance);
  if(pull){
   // Bend each link without stretching it. The wave takes a little
   // longer to reach the brass coupling than the first fold.
   let last=line[0];
   for(let j=1;j<line.length;j++){
    const end=line[j],p=line[j-1],w=19.4*t-j*.414;
    const dx=end[0]-last[0],dy=end[1]-last[1],dz=end[2]-last[2];
    const len=Math.hypot(dx,dy,dz);
    const f=step(0,.622+j*.047,pull);
    const x=mix(dx/len,-.541*sin(w),f);
    const y=mix(dy/len,.463*cos(w)-.137,f);
    const z=mix(dz/len,.86,f),r=len/Math.hypot(x,y,z);
    last=end;line[j]=[p[0]+x*r,p[1]+y*r,p[2]+z*r]
   }
  }
  hoseLine(line);
  const tip=line[9],stem=line[8];
  rod(stem,tip,.174,brass,1,10,6.52);
  rod(mixPoint(stem,tip,.78),tip,.196,silver,1,12,6.52);
  const jet=step(.035,.109,t)*step(.576,.414,t);
  if(jet){
   const spray=u=>{
    const p=mixPoint(stem,tip,1+10.1*u*jet);
    p[1]-=.482*jet*u*u;return p
   };
   for(let j=0;j<7;j++)rod(spray(j/7),spray((j+1)/7),(.12+.016*j)*jet,0xb3e4fb,1.04,6,1.807);
   for(let j=0;j<13;j++){
    const u=mod(j*.635+t*3.6,1),a=spray(u),b=spray(u+.094);
    for(const p of [a,b]){p[0]+=.311*u*sin(j);p[1]+=.247*u*cos(j)}
    rod(a,b,.063*jet,linen,.216,5,1.89)
   }
  }
 }
 function brigade(o,k){
  const {z,tx,ty,tz,hip,heading,barrel}=branchPose(o,time);
  at(0,-3.104,0,0,0,0,()=>buildingFire(o,z,k));
  // One knee planted on the road. Both hands follow the swivelling
  // branch pipe and the feed line curls back to the delivery outlet.
  let pipe;
  at(hip[0],0,hip[2],0,heading,0,()=>{
   const jacket=0x303435;
   for(let a of signs){
    const knee=[.174*a,a<0?.107:.483,a<0?-.038:.384];
    const ankle=[.174*a,.118,a<0?-.442:.412];
    rod([.107*a,.579,0],knee,.209,jacket,.972,8,3.64);
    rod(knee,ankle,.191,jacket,.853,8,3.64);
    ball(...knee,.212,.202,.211,iron,4.13);
    rod(mixPoint(knee,ankle,.473),mixPoint(knee,ankle,.653),.195,lemon,.989,7,1.88);
    guestFoot(ankle[0],.044,ankle[2]+.028,carbon,true)
   }
   draw(shortsWaist,0,.577,0,1.093,1,1.047,jacket,3.64);
   draw(shirt,0,.857,.032,.535,.675,.382,jacket,3.64);
   round(0,.723,.04,.514,.068,.381,.034,lemon,1.89);
   cyl(0,.977,-.197,.193,.487,0xd79834,.948,9,6.51);
   at(0,1.331,.071,-.269,0,0,()=>guestHead(0,0,beachSkins[3],ink,0,k,true));
   rod(barrel(-.257),barrel(.304),.113,iron,1,10,6.52);
   rod(barrel(.258),barrel(.386),.127,brass,.62,9,6.52);
   for(const a of signs){
    const arm=[.222*a,1.041,0],elbow=a>0?[.456,.94,.241]:[-.182,1.083,.367];
    const hand=barrel(a>0?-.011:.163);
    rod(arm,elbow,.187,jacket,.839,8,3.64);
    rod(elbow,mixPoint(elbow,hand,.878),.147,jacket,.803,8,3.64);
    rod(mixPoint(elbow,hand,.487),mixPoint(elbow,hand,.696),.153,lemon,1,8,1.89);
    ball(...hand,.139,.135,.131,ink,4.13)
   }
   pipe=M
  });
  const n=mount(pipe,...barrel(.39));
  if(!o.scattered)supply(o);
  // After the quick release only the water already in flight remains.
  const residue=o.spurt||0;
  if(residue>=.999)return;
  const old=occlusion;
  if(residue)occlusion=1-(1-old)*step(1,.264,residue);
  const aim=v=>{
   const u=mix(residue,1,v);
   return [mix(n[0],tx,u),mix(n[1],ty,u)+1.638*u*(1-u),mix(n[2],tz,u)]
  };
  for(let j=0;j<12;j++)rod(aim(j/12),aim((j+1)/12),.087+.064*j/12,0xb3e4fb,1.02,6,1.807);
  const mist=occlusion;
  for(let j=0;j<31;j++){
   const u=mod(j*.7095+time*1.986,1),p=aim(u);
   const r=.039+.181*u*u;
   const offset=[r*sin(j),r*cos(j*1.17),r*cos(j)];
   const q=aim(min(1,u+.025));
   rod(p.map((v,i)=>v+offset[i]),q.map((v,i)=>v+offset[i]),.045,linen,.61,5,1.89)
  }
  for(let j=0;j<12;j++){
   const u=mod(j*.72+time*1.437,1),r=.356+u*.55;
   occlusion=1-(1-mist)*step(1,.157,u)*.708;
   draw(softPuff,tx-u*.866,ty+u*(1.692*sin(j)-.572),tz+1.475*u*cos(j),r,r,r,0xd6edee,1.807)
  }
  occlusion=old;
  for(const x of [-.921,.309])warningCone(o,x,.147);
  warningCone(o,-1.064,-1.361,.978)
 }
 function tender(o,s,k){
  at(0,0,-9.777,0,PI,0,()=>pump(o,s,k))
 }
 function dispatch(o,s,k){
  if(o.street==='pursuit')return chase(o,o.s-s,k);
  if(o.street==='stop')return stop(o,k);
  if(o.street==='engine')return pump(o,s,k);
  if(!o.scattered)tender(o,s,k);
  at(0,0,0,0,0,0,()=>brigade(o,k),o.l,1,1)
 }
 return Object.assign(dispatch,{ladder,roofLight,parked,tender,supply})
})();
