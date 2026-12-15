'use strict';
const coralTints=[0xf69668,0xed4e59,0xffb331,0xd86aa8,0x9c66dd];
function antlers(x,y,z,h,col){
 const near=step(42,17,abs(M[11]+z)/(.48+.52*geomDetail));
 at(x,y,z,0,.36*sin(x+z),0,()=>{
  rod([0,0,0],[0,.66,0],.131,col,.53,8,5.13);
  for(let a of signs)for(let j=0;j<3;j++){
   const bend=sin(31*j+7*x+z*9+a);
   const dx=a*(.394-.084*j+.063*bend),dy=.153+.213*j+.053*bend,dz=.193*sin(j*9.31+a*x+z);
   rod([0,dy,0],[dx,dy+.121,dz],.094,col,.69,7,5.13);
   for(let k of [1,.56]){
    if(k<1&&!near)continue;
    const b=[dx*k+a*(.056+.089*bend),dy+.314+.116*sin(21*dx+k*8),dz*k+.083*cos(k*8+x)];
    rod([dx*k,dy+.121*k,dz*k],b,.076*(k<1?near:1),col,.51,6,5.13);
    if(near)draw(gem,...b,.058*near,.077*near,.059*near,fade(col,cream,.45),5.13)
   }
  }
 },h)
}
function kelp(a,s){
 const near=step(61,27,abs(M[11])/(.5+.5*geomDetail));
 for(let i=0;i<5;i++){
  let x=a*(7.15+i*.33),z=i*1.1-3,prev=[x,0,z];
  for(let j=1;j<=6;j++){
   const phase=i+j*.74+time*1.76;
   const to=[x+.41*sin(phase),j*(.74+.24*cos(i+s)),z+.19*cos(time+j)];
   const c=i%2?0x2bbe7b:0x058970;
   rod(prev,to,.128-.016*j,c,.8,5,3.52);
   const side=j%2?1:-1;
   if(near)rod(prev,[to[0]+side*(.276+.104*cos(phase)),to[1]-.082,to[2]+.149],.163*near,c,.07,5,3.52);
   prev=to
  }
 }
}
function reef(s,sec){
 const near=step(55,26,abs(s-D)/(.56+.44*geomDetail));
 for(let a of signs){
  let scale=step(0,54,min(sec.u,sec.end)),x=a*(10+1.84*sin(.051*s));
  const wall=1.72+scale*(4.2+3.07*sin(s*.081+a));
  boulder(x+a*3,-1,0,9,wall*2,13,0x146a75);
  boulder(x+a*7,1.11,1,13,wall*3.34,14,0x184766);
  for(let j=0;j<4;j++){
   let z=3.81-j*2.53,h=.65+rnd()*1.77,f=a*(5.99+rnd()*.65);
   boulder(f,.032,z,2.89,h,3.61,0x246576);
   const c=pick(coralTints),r=1.26+rnd()*1.55;
   if(j%2){
    antlers(f,h*.34,z,r,c);
    if(near)at(f+a*.94,h*.39,z+.34,-.066,-a*.52,.11,()=>antlers(0,0,0,r*1.13*near,fade(c,0xff672b,.63)))
   }
   else for(let i=0;i<5;i++){
    let u=i*2.36;
    drawLOD(puffs,near,f+.52*sin(u),h*.42+i*.146,z+.65*cos(u),r*.87,.29,r*.79,c,5.17);
    if(near)draw(softPuff,f+.52*sin(u),h*.42+i*.146+.073*near,z+.65*cos(u),r*.778*near,.227*near,r*.72*near,fade(c,berry,.36),5.17)
   }
   if(near&&j%2===0)for(let k=0;k<6;k++){
    let px=f-a*(1.1+.27*sin(k*2.3)),pz=z+.42*cos(k*2.3),len=(.38+.33*sin(k*1.25))*near;
    cyl(px,.089*near+len*.5,pz,.219*near,len+.216*near,0xa859bd,1.41);
    cyl(px,len+.214*near,pz,.322*near,.06*near,0xffd077,1,10,1.86);
    cyl(px,len+.248*near,pz,.196*near,.018*near,0x66305b)
   }
  }
  if(scale>.4)kelp(a,s);
  if(sec.u%30===5){
   boulder(a*8.99,-.451,.18,4.232,6.71,12,0x196375);
   for(let j=0;j<5;j++)antlers(a*(7.71+j*.19),1.029+j*.313,-3.98+j*1.71,1.6+j*.176,coralTints[j])
  }
  if(sec.u%40===15&&scale>.66){
   at(a*(6+.5*sin(time+s)),4+.67*cos(time+s),0,.13,-a*1.05,.157,()=>turtle(1.18))
  }
 }
}
function fish(x,y,z,phase,c,r){
 at(x,y,z,.052*sin(phase),half+.21*sin(phase),.073*cos(phase),()=>{
  reefFish(phase,c)
 },r)
}
function turtle(r,t=time,shell=0x926636){
 at(0,0,0,0,0,0,()=>seaTurtle(t,shell),r)
}
function rayFish(t=time,c=0x2763a0){eagleRay(t,c)}
function jelly(t,c){jellyBell(t,c)}
function oceanLife(k){
 seed=823388;
 for(let i=0;i<65+117*detail;i++){
  const x=rnd()*22-11,z=mod(D+51*rnd(),51)-46,y=mod(rnd()*14+time*(.76+.79*rnd()),14);
  let r=k*(.018+rnd()*.058);
  draw(gem,x+.32*sin(y+i),y,z,r,r*1.144,r,0x9dbed8,1.86)
 }
 let {dive,beach}=courseAt(D);
 for(let s=dive+48;s<beach-48;s+=62){
  if(s<D-9||s>D+90)continue;
  let dir=(s-dive)%124===48?1:-1;
  for(let i=0;i<14;i++){
   let phase=time*2.53+i*13.2;
   fish(dir*(6-i*.624)+2.55*sin(time*.7+s),height(s)-trackY+5.54+.55*sin(phase)+i%3*.44,D-s+2*cos(i*12.42),phase,i%3?0xffba43:ice,.62+.224*sin(i))
  }
 }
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
 if(hazards.some(h=>h.s<line+2.66&&h.s+obstacleDepth(h)>line-2.66))return;
 const a=sec.u%120===25?1:-1,bus=sec.u%180===85;
 const ahead=timeAt(line)-timeAt(D);
 const x=a*22*((bus?1.013:.84)-ahead);
 if(abs(x)<31)return {x,a,bus}
}
function crossTraffic(s,sec){
 const vehicle=crossingVehicle(s,sec);
 if(!vehicle)return false;
 const {x,a,bus}=vehicle;
 at(x,0,-2,0,a*half,0,()=>traffic(bus?oxide:0xc5b399,bus,a*x));
 return a*x>-5&&a*x<(bus?13:9)
}
function streetLamp(a){
 const x=a*5.35;
 cyl(x,2.85,0,.149,5.77,ink,.72);
 cyl(x,.497,0,.271,.775,graphite,.72);
 rod([x,5.022,0],[a*4.59,5.611,0],.081,ink);
 round(a*4.972,5.711,0,1.063,.183,.396,.084,ink);
 box(a*4.879,5.611,0,.789,.052,.287,0xffdc9c,3.93)
}
function planter(a){
 const x=a*6.79;
 box(x,.39,0,1.496,.641,1.52,0x414f56,6.1);
 box(x,.697,0,1.581,.121,1.631,alloy);
 box(x,.767,0,1.443,.048,1.476,0x422c24);
 cyl(x,1.738,0,.216,2.106,0x765638,.63,8,3.04);
 for(let i=-1;i<=1;i++){
  rod([x,1.671,0],[x+i*.38,3,.466*i],.118,0x765638,.62,6,3.04);
  const k=step(41,14,abs(M[11]));
  drawLOD(puffs,k,x+.38*i,3.617+.42*i,.466*i,1.977,2.481,2.152,i?0x346b51:0x528843,3.51);
  if(k)for(let j=0;j<5;j++){
   const angle=j*2.52+2.13*i;
   draw(softPuff,x+.38*i+.851*sin(angle),3.61+.42*i+.433*sin(j*8),.466*i+.85*cos(angle),
    .94*k,1.127*k,1.019*k,(i+j)%2?0x366249:0x548256,3.51)
  }
 }
}
function crossingSignal(a,occupied){
 const x=a*5.34,post=0x364658;
 cyl(x,2.712,3.99,.154,5.424,post);
 cyl(x,.436,3.99,.379,.874,post,.747);
 rod([x,5.3,3.99],[a*3.89,5.3,3.99],.146,ink);
 rod([x,4.89,3.99],[a*4.769,5.297,3.99],.078,ink);
 round(a*3.91,4.85,3.99,.453,1.22,.286,.071,ink);
 for(let j=-1;j<=1;j++){
  const lit=j===(occupied?1:-1);
  round(a*3.91,5.003+j*.362,4.184,.391,.048,.189,.024,carbon);
  ball(a*3.91,4.85+j*.362,4.141,.296,.286,.086,lit?(occupied?0xff3819:0x21edaa):0x4a3631,lit?3.93:0)
 }
}
function boulevard(s,sec,near){
 let crossing=sec.u%60===25;
 const occupied=crossing&&crossTraffic(s,sec);
 for(let a of signs){
  const h=16+(1+cos(s*.063+a))*16+10*rnd();
  if(!crossing&&sec.end>14){
   tower(a*13.74,0,8.9,h,9.368,pick([0xa99f89,0x8592a5,0x8a6f62,0xc9c6b9,0x687682]),near);
   if(sec.u%60===55)tower(a*26,0,12,42+48*rnd(),12,0x687986,false)
  }
  if(crossing){
   crossingSignal(a,occupied);
   // Bystanders can look up from the pavement but never sound a warning.
   const wave=step(13,4,s-D)*step(-5,1,s-D)*step(1.5,2.8,runner.x*a);
   for(let j=0;j<3;j++)at(a*(5.98+j*.61),0,2.11+.55*sin(s+j),0,a*half,0,()=>pedestrian(j+floor(s/10),j===0?wave:0))
  }else if(sec.u%20===5){
   streetLamp(a);planter(a)
  }
 }
}
function pedestrian(j,react){
 const c=[0xbf823d,0xbf5b42,0x4684a4,0x764153,0xccc8a7,0x354144][j%6];
 const skin=beachSkins[(j+4)%6],trousers=j%3?0x293039:0x5e6061;
 const shift=.062*sin(j*2+time*1.8);
 for(let a of signs){
  const knee=[.097*a,.449,a*.088-.066];
  rod([.105*a,.883,0],knee,.17,trousers,.95);
  rod(knee,[.135*a,.094,a*.099],.156,trousers,.68);
  at(.135*a,.028,a*.099-.036,0,PI,0,()=>guestFoot(0,0,0,carbon,true))
 }
 draw(shortsWaist,0,.848,0,1,1,1,trousers,3.61);
 at(0,.847,0,-.056,shift,shift-.082*react,()=>{
  draw(shirt,0,.262,0,.486,.649,.341,c,3.63);
  for(let a of signs){
   const u=react*(a===1?1:.52);
   const elbow=[a*(.252+.094*u),.193+.36*u,.087-.18*u];
   const hand=[a*(.276+.126*u),-.112+.929*u,-.063-.14*u];
   guestArm([a*.192,.47,0],elbow,hand,c,skin,step(32,12,abs(M[11])))
  }
  at(0,.764,0,.046-.16*react,PI-.32*react,0,()=>guestHead(0,0,skin,j%2?0x29202a:0x4d3429,null,step(33,11,abs(M[11]))))
 })
}
// A seated crowd. Reuse a coarse outline at long range and reveal the
// legs, folded arms and caps as the stands come into view.
const fanTorso=loft([[-.013,.174,.151],[.44,.23,.135],[.538,.221,.131],[.609,.081,.083],[.61,0]],8);
function spectator(col,i,k){
 const skin=beachSkins[i%6],lean=.021*sin(i*13);
 draw(fanTorso,0,0,0,1,1,1,col,3.63);
 draw(rock,lean,.722,.027,.292,.341,.313,skin);
 if(!k)return;
 const cap=i%3?ink:i%2?linen:col;
 draw(rock,lean,.823,.008,.309*k,.192*k,.34*k,cap);
 if(i%3===0)box(lean,.807,.171,.238*k,.033*k,.179*k,cap);
 if(k>.6){
  const w=step(.6,1,k);
  box(lean,.735,.17,.218*w,.044*w,.043*w,carbon);
  rod([lean,.682,.163],[lean,.723,.215],.052*w,skin,.65,5)
 }
 for(const a of signs){
  const knee=[a*.129,.063,.421],elbow=[a*.218,.214,.207];
  rod([a*.082,.029,.022],knee,.186*k,graphite,.894,6);
  rod(knee,[a*.139,-.418,.454],.154*k,graphite,.63,6);
  box(a*.139,-.434,.511,.132*k,.102*k,.217*k,carbon);
  rod([a*.161,.496,0],elbow,.14*k,col,.79,6);
  const hand=[a*.068,.165,.394];
  rod(elbow,hand,.113*k,skin,.72,6);
  draw(rock,...hand,.106*k,.091*k,.113*k,skin)
 }
}
function paddock(s,sec,near){
 for(let a of signs){
  const x=5.26*a;
  box(x,.374,0,.456,.763,10,0x26303a);
  for(let j=-2;j<=2;j++)box(x-a*.222,.52,j*2,.067,.296,1.976,j%2?cream:0xdb402b,1.88);
  if(sec.u%180===65&&sec.end>60){
   box(a*6.42,3.864,0,.63,7.9,.75,concrete,6.1);
   box(a*3.34,7.8,0,6.685,1.088,1.21,vermilion,6.2);
   for(let j=0;j<7;j++)box(a*(.52+j*.76),7.83,.642,.321,.611,.111,j%2?cream:carbon,1.88)
  }
  if(sec.u%40===5){
   cyl(a*6.22,3.93,0,.163,8.16,ink);
   box(a*6.22,8.126,0,.49,.97,2.62,ink);
   for(let i=-1;i<=1;i++)box(a*6.013,8.19,i*.82,.154,.682,.698,0xffedd3,3.93)
  }
  if(sec.u%80===15&&sec.end>11){
   spire(a*25,-.86,0,8.63,16+12*(1+sin(s*.019)));
  }
  if((floor(sec.u/80)+(a>0?1:0))%3===0){
   for(let j=0;j<6;j++){
    box(a*(8.2+j*.96),.416+j*.3385,0,.96,.881+j*.677,10,0x596677);
    box(a*(8.2+j*.96),.982+j*.677,0,.96,.251,9.94,j%3?0x1a5174:0xd65033);
    // Vertical risers clear the lower legs. Feet rest on narrow treads.
    box(a*(7.53+j*.96),.538+j*.677,0,.381,.137,9.966,0x586270);
    if(j===0)box(a*7.535,.215,0,.322,.537,9.965,graphite);
    for(let i=0;i<8;i++){
     const col=pick([0x823930,0xb69550,0xbbb6a3,0x1a425e,0x558375,0xc35936,0x545179]);
     if(!near)continue;
     const k=step(31,14,abs(M[11]))*near;
     const person=floor(s/10)+j*31+i*67;
     const q=sin(person*2.063);
     at(a*(8.034+j*.96),1.091+j*.677,i*1.229-4.34+.141*q,0,-a*half+.065*q,0,
        ()=>spectator(col,person,k),near*(.957+.095*q),near,near)
    }
   }
   box(a*14.16,3.79,0,.453,7.89,.454,ink);
   for(const b of signs){
    rod([a*14.16,5.063,0],[a*8.306,8.409,b*3.746],.152,ink);
    at(a*11,8.102,b*4.836,0,0,-a*.111,()=>box(0,-.158,0,5.762,.081,.179,0xffdaa9,3.93))
   }
   at(a*11,8.102,0,0,0,-a*.111,()=>box(0,0,0,8.91,.26,9.97,0xb6bfc2))
  }else{
   if((floor(sec.u/80)+(a>0?1:0))%3===2){
    box(a*10,1.91,0,4.6,4.236,10,limestone,6.1);
    box(a*10,4.108,0,4.734,.212,9.991,ink);
    box(a*10,4.364,0,5.1,.368,10,oxide,6.2);
    box(a*7.65,2.36,0,.18,2.12,9.558,0x25404b,6.33);
    for(let j=-3;j<4;j++)box(a*7.493,2.36,1.27*j,.174,2.16,.077,alloy,6.54);
   }else for(let j=0;j<=2;j++)at(a*10,1.294+j*2.57,0,0,0,0,()=>{
    box(0,0,0,4.5,2.487,9.87,pick([0x9a3327,0xa35e35,0x365570,0x215256]),6.235);
    for(const b of signs){
     for(let i=-4;i<=4;i++)box(b*2.26,0,i,.068,2.341,.103,0x454c51);
     box(0,b*1.227,0,4.565,.12,9.937,ink);
     for(let j=-1;j<=1;j++)box(j*1.323,0,b*4.94,.082,2.343,.088,alloy,6.52)
    }
   })
  }
 }
}
function newSurface(s,sec){
 let {id,u}=sec;
 if(id===5){
  const depth=step(0,45,min(sec.u,sec.end));
  // Fit each end of the sand bed to its neighbour, including in the shallows.
  const bed=t=>height(t)-1.37*(1-step(0,45,min(t-sec.start,sec.finish-t)))*step(0,12,sec.finish-t);
  const y0=bed(s-5),y1=bed(s+5),parent=M;
  M=identity;
  at(0,.5*(y0+y1)-trackY,D-s,atan2(y1-y0,10),0,0,()=>{
   const ramp=sec.end<11;
   box(0,ramp?-1.247:-1.256,0,28,2.494,Math.hypot(10,y1-y0),
       ramp?0xe2bd87:0xdab57b,ramp?7.11:3.27)
  });
  M=parent;
  for(let a of signs){
   for(let j=-1;j<=1;j++)draw(gem,a*LANE*.5,.086,j*3.31,.137,.091,2.31,0x52ffec,1.92);
   for(let i=0;i<9;i++)draw(pebble,a*(1.85+3.51*rnd()),.034-1.37*(1-depth),9*rnd()-4.5,.3*rnd(),.143,.274,0xa68c77)
  }
  return
 }
 const kart=id===6,crossing=!kart&&u%60===25;
 // A continuous quay supports the port buildings and the street grid.
 box(0,-3.45,0,75,6.63,9.996,0x706e66,6.1);
 if(kart&&u===5)for(let a of signs){
  for(let j=0;j<6;j++){
   const x=a*(6.73+4.89*j);
   cyl(x,-3.36,5.04,.739,6.42,0x3f3830);
   box(x,-.231,5.27,1.24,.616,.77,graphite,6.29)
  }
 }
 box(0,-.525,0,crossing?64:17,1.05,10,0x3a4450,3.32);
 if(crossing){
  for(let i=-6;i<=6;i++)box(i*.725,.017,1.86,.466,.034,3.123,cream,3.335);
  box(0,.014,4.211,9.58,.026,.207,cream,3.335)
 }
 for(let a of signs){
  if(!crossing){
   box(a*4.42,.012,0,.112,.024,10,kart?cream:yellow,1.86);
   for(let z of [-2.45,2.45])box(a*LANE*.5,.013,z,.095,.026,2.731,0xf3f0db,3.335)
  }
  if(kart){
   for(let j=0;j<8;j++)box(a*4.76,.041,j*1.25-4.375,.53,.094,1.242,j%2?cream:0xd0251c,1.86)
  }else if(!crossing){
   box(a*7.563,-.135,0,5.588,.629,10,0x9ba8a4,6.1);
   for(let j=-2;j<=2;j++)box(a*4.817,.122,j*2,.26,.173,1.952,0xbcc1ba)
  }
 }
}
function newScenery(s,sec,near){
 if(sec.id===5){
  const depth=step(0,47,min(sec.u,sec.end));
  at(0,-1.76*(1-depth),0,0,0,0,()=>reef(s,sec),1,.33+.67*depth,1)
 }
 if(sec.id===6)paddock(s,sec,near);
 if(sec.id===7)boulevard(s,sec,near)
}
function newHazard(o,s){
 if(o.id===5){
  const t=time+o.s,i=o.variant%4;
  const yaw=(o.drive?.speed<0?PI:0)+.085*sin(2.18*t);
  if(o.type===0)jelly(t,[0xed6fae,0xfd9568,0x9993ef,0x60d1c7][i]);
  if(o.type===1)at(0,.998+.123*sin(t*2.46),0,.08*cos(2.46*t),yaw,.092*sin(t*2),()=>turtle(.967,t,[0x926636,0x5d7637,0x997335,0x4e5d29][i]));
  if(o.type===2)at(0,2.381+.125*sin(t*2),0,.068*sin(t*3),yaw,.122*cos(t*1.74),()=>rayFish(t,[0x235068,0x52638f,0x286778,0x57637e][i]))
 }else if(!o.type){
  if(o.id===6)goKart(o.color,clamp(roadBend(s)*32,-.4,.4),false,s,o.variant);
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
