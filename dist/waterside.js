'use strict';
// The striped juice kiosks on Sunset Pier are supplied by handcart.
// Identical running gear under both loads keeps the deck contact legible.
function pierMarketHazard(h){
 const gate=h.type===2,stall=!h.type,v=h.variant||0;
 const paint=[0x117767,0xc83f25,0x1a5980,0xbc4639][v%4];
 const brass=0xbf8646,wood=0xa8713b,enamel=v%2?0x0a4751:0x16304c;
 const detail=step(48,17,abs(M[11])/(.61+.39*geomDetail));
 if(gate){
  // Ballasted legs outside even the skater's trailing hand. The cloth
  // hem hangs just below standing height and above the legal duck.
  for(const a of signs){
   const x=a*1.302;
   box(x,.074,-.026,.221,.148,.799,graphite,6.28);
   cyl(x,.196,-.026,.174,.201,brass,.85,9,6.51);
   cyl(x,1.364,-.026,.108,2.373,paint,.836,10,6.217);
   for(const y of [.709,1.695,2.37])cyl(x,y,-.026,.124,.074,brass,1,8,6.51);
   rod([x,2.432,-.434],[x,2.436,.316],.099,wood,1,7,3.04);
   beam([x,2.261,-.026],[a*1.067,2.426,-.026],.066,brass)
  }
  modelPart(2);
  box(0,2.424,.041,2.641,.102,.193,wood,3.03);
  modelPart(1);
  box(0,2.172,.139,2.558,.633,.103,paint,3.62);
  round(0,2.159,.205,1.523,.569,.069,.116,ink,6.28);
  for(const a of signs){
   box(0,2.174+a*.303,.206,2.562,.058,.073,linen,3.62);
   beam([-.033*a,1.981,.252],[.418*a,2.319,.252],.119,0xffe4ac,cube,.054,3.93);
   for(const b of signs)rod([1.194*a,2.187+b*.212,.173],[1.194*a,2.187+b*.212,.217],.058,brass,1,8,6.5)
  }
 }else{
  for(const a of signs)for(const b of signs){
   const x=a*.787,z=b*.283-.032;
   modelPart(a<0?35:36);
   rod([x,.125,z-.061],[x,.125,z+.061],.25,ink,1,12,4.24);
   if(detail){
    rod([x,.125,z],[x,.125,z+b*.069],.123*detail,alloy,1,8,6.51);
    modelPart(0);
    box(x,.197,z+b*.074,.061*detail,.16,.027,graphite)
   }
  }
  modelPart(0);
  round(0,.301,-.036,2.062,.091,.786,.034,stall?paint:enamel,6.217);
  box(0,.332,.361,2.013,.043,.032,brass,6.51);
  const base=stall?1.047:.345;
  if(stall){
   round(0,.691,-.032,1.956,.712,.75,.062,paint,3.03);
   box(0,1.027,-.031,2.174,.073,.816,linen,3.04);
   for(const a of signs){
    modelPart(2);
    cyl(a*.974,1.768,-.144,.067,1.493,brass,1,8,6.51);
    modelPart(0);
    box(a*.874,.686,.346,.057,.616,.029,brass,6.51);
    for(let j=0;j<2;j++)box(a*.611,.631+j*.107,.354,.321,.038,.034,linen,3.03);
    modelPart(2);
    beam([a*.973,2.073,-.144],[a*.617,2.457,-.144],.048,brass)
   }
   modelPart(1);
   box(0,2.453,-.144,2.056,.067,.079,wood,3.04);
   for(const a of signs)rod([a*.973,2.432,-.434],[a*.973,2.436,.316],.099,wood,1,7,3.04);
   // Bottle rack behind the fruit distinguishes the solid kiosk from
   // the open walk-through awning even when both share a colour.
   modelPart(2);
   round(0,1.825,-.354,1.864,1.536,.081,.092,paint,3.03);
   for(const a of signs)box(a*.917,1.835,-.235,.084,1.539,.207,wood,3.04);
   for(let j=0;j<2;j++){
    const y=1.493+.42*j;
    box(0,y,-.227,1.825,.063,.214,brass,6.51);
    for(let i=-3;i<=3;i++){
     const c=(i+j)%2?0xff9c39:0xf2d458;
     modelPart(24+7*j+i);
     cyl(.224*i,y+.161,-.211,.142,.27,c,.845,8,4.24);
     cyl(.224*i,y+.319,-.211,.072,.065,linen,1,7,4.24)
    }
    modelPart(2);
   }
   modelPart(0);
   // Raised citrus emblem on the cabinet.
   rod([0,.673,.334],[0,.673,.374],.544,linen,1,18);
   rod([0,.673,.365],[0,.673,.383],.466,0xee8119,1,18);
   if(detail)for(let j=0;j<6;j++){
    const a=j*PI/3;
    rod([0,.673,.384],[sin(a)*.236,.673+cos(a)*.236,.384],.018*detail,linen,1,5)
   }
  }else{
   // The folded push bar is part of the chassis. Its amber reflectors
   // break up the outline of the low load against the sunset planks.
   for(const a of signs){
    rod([a*.946,.302,.326],[a*.893,.682,.524],.057,brass,1,8,6.51);
    rod([a*.902,.679,.521],[a*.609,.679,.521],.066,enamel,1,8,6.217);
    box(a*.82,.296,.369,.269,.063,.032,0xff9926,6.86)
   }
   rod([-.66,.679,.521],[.66,.679,.521],.072,0xfff1c7,1,10,-1.137)
  }
  for(const a of signs){
   const x=a*.485,fruit=a>0?0xff7213:v%2?0xd2c828:0xffc818;
   modelPart(a<0?3:4);
   // A recessed tray with a real open top. The fruit rests on the tray
   // and the raised rims stay with each crate when the load scatters.
   const sides=stall?wood:enamel,material=stall?3.03:6.217;
   box(x,base+.093,-.024,.879,.186,.593,sides,material);
   for(const b of signs)box(x+b*.447,base+.146,-.024,.034,.292,.598,sides,material);
   box(x,base+.144,-.322,.928,.288,.022,sides,material);
   box(x,base+.146,.286,.922,.292,.038,sides,material);
   box(x,base+.137,.307,.906,.234,.031,stall?paint:0x95fce1,stall?3.62:-1.137);
   round(x,base+.163,.323,.272,.057,.018,.021,ink);
   box(x,base+.284,.295,.949,.06,.063,stall?linen:enamel,stall?3.04:6.217);
   if(!stall&&detail){
    const logo=x+.309*a;
    rod([logo,base+.122,.322],[logo,base+.122,.334],.137*detail,0xf1781a,1,12,4.21);
    at(logo,base+.172,.334,0,0,-a*.49,
     ()=>draw(crown,a*.026,.032,0,.088,.041,.017,enamel,4.21),detail)
   }
   for(let j=0;j<4;j++)for(const b of signs){
    const y=base+.289+.002*cos(j*13.77+b);
    modelPart((a<0?5:13)+2*j+(b>0));
    const u=x+(j-1.5)*.214,z=b*.148-.054;
    ball(u,y,z,.207,.209,.208,j===v%4?0xff9d10:fruit,4.17);
    if(detail&&(j+b+v)%3===0)at(u,y+.099,z,.164,v+j,.329*a,
     ()=>draw(crown,.033,.012,0,.113,.021,.052,0x458738,1.63),detail)
   }
  }
  modelPart(stall?1:0)
 }
 if(!gate&&!stall)return;
 // The canvas panels meet at the ridge. Narrow hanging scallops flutter
 // about the front rail while the solid arch keeps a stable lower edge.
 if(gate)modelPart(0);
 const span=gate?2.79:2.31,z=-.027;
 for(const a of signs){
  const x=a*(gate?1.302:.973);
  for(const b of signs)rod([x,2.437,z+.381*b],[x,2.646,z],.074,wood,1,7,3.04)
 }
 for(let j=-4;j<=4;j++){
  const c=j%2?linen:paint;
  if(gate)modelPart(7+j);
  const x=j*span/9;
  for(let a of signs)at(x,2.578,z+a*.232,.419*a,0,0,()=>box(0,0,0,span/9,.105,.512,c,3.62));
  at(x,2.497,.383,.066*sin(h.s+time*3+j*.53),0,0,()=>{
   draw(fleck,0,-.101,0,span*.124,.292,.093,c,3.62)
  })
 }
}
// Closed crests peel away from the bow and a low churn trails the twin
// outboards. All vertices share the channel's displacement. Keep local
// Y positive and lower the keel of each crest into the water at draw time.
const launchCrest=surface(10,28,(i,t)=>{
 const u=i/28,edge=step(0,.054,u)*step(1,.83,u);
 const bow=step(0,.064,u)*step(.39,.127,u);
 const x=.545+.401*step(0,.107,u)+1.823*u+.037*edge*sin(34*u);
 const w=.004+edge*(.129+.338*u+.134*bow);
 const h=.002+edge*(.089-.041*u+.116*bow);
 return [x+w*sin(t),.31+h*cos(t),1.604-8.852*u]
});
const propWash=surface(10,18,(i,t)=>{
 const u=i/18,edge=step(0,.163,u)*step(1,.71,u);
 return [(.003+edge*(.584+.506*u))*sin(t),.31+(.002+.118*edge)*cos(t),-1.863-5.72*u]
});
function launchWake(o,s,power){
 const old=occlusion,group=layer,pass=animalPass;
 const density=(1-old)*power*step(99,46,abs(M[11]));
 if(!density)return;
 layer=2;animalPass=0;
 const near=step(51,18,abs(M[11])/(.7+.3*geomDetail));
 occlusion=1-.78*density;
 draw(propWash,0,-.31*power,0,1,power,1,0xabe2e9,2.167);
 for(const a of signs){
  occlusion=1-.959*density;
  draw(launchCrest,0,-.31*power,0,a,power,1,0xc4ebef,2.167);
  if(!near)continue;
  // Short ballistic arcs over the pressure ridge, with a veil of spray.
  for(let j=0;j<7;j++){
   const f=mod(3.13*time+j*.391+a*.21,1),rise=4*f*(1-f);
   const x=a*(.885+f*(.857+.148*sin(j*4.1))),z=1.51-2.464*f-.127*j;
   const y=waveY(o.l*LANE+x,s-z,time)+power*(.116+rise*(.206+.082*cos(j*2.7)));
   occlusion=1-density*near*rise*.683;
   draw(gem,x,y,z,.042,.047,.076,ice,1.805);
   if(j%2===0){
    occlusion=1-density*near*rise*.289;
    draw(softPuff,x,y-.086*rise,z,.387,.246,.729,ice,8.32)
   }
  }
 }
 occlusion=old;layer=group;animalPass=pass
}
// Bay launches have an open helm. Under way the pilot watches the bow.
// At a mooring the fenders hang over the rail and the line dives under.
function bayWheelhouse(o,loose){
 const v=o.variant||0,k=step(49,19,abs(M[11])/(.63+.37*geomDetail));
 const c=o.color||oxide;
 round(0,.758,-.26,1.68,.718,2.05,.166,linen,4.17);
 round(0,1.397,-1.078,1.567,.626,.264,.093,0x1b3643,3.84);
 round(0,1.115,.612,1.519,.066,.286,.026,ink,6.29);
 for(const a of signs){
  box(.809*a,1.063,-.219,.071,.092,1.988,c,4.23);
  box(.772*a,1.649,-.218,.094,.108,1.988,linen);
  rod([a*.747,1.123,.545],[a*.765,1.672,-.066],.042,alloy,1,6,6.51)
 }
 rod([0,1.05,1.907],[0,1.217,1.906],.049,alloy,.76,7,6.51);
 if(!loose)at(0,1.008,1.899,0,0,.19,()=>lifeBuoy(0,0,0),.544);
 // Pilot leans across the wheel to sound a warning, with both hands
 // anchored to its rim. The shoulder radio stays inside the cabin.
 const alert=o.beep===undefined?0:step(0,.16,elapsed-o.beep)*step(.67,.23,elapsed-o.beep);
 const skin=beachSkins[v%6],y=1.447-.023*alert,jacket=v%2?0xebb12f:0xe46925;
 at(-.349,0,.327,0,-.079*sin(time+o.s),0,()=>{
  draw(shirt,0,1.112,0,.451,.473,.331,jacket,3.63);
  at(0,y,.048*alert,0,.104*cos(1.153*time+v),0,()=>{
   guestHead(0,0,skin,0x35201a,0x294957,k,false);
   if(loose)startledFace(0,0,.93)
  },.859);
  draw(inletRing,0,1.171,.227,.346,.273,.35,graphite,4.24);
  for(const a of signs){
   rod([a*.177,1.241,0],[a*.137,1.153,.223],.107,jacket,.823,7,3.63);
   draw(fleck,a*.125,1.167,.223,.099,.103,.097,skin)
  }
 });
 // White whip aerial and either a spinning scanner or a sealed radome.
 rod([-.573,1.852,-.551],[-.565,2.746,-.673],.037,linen,.35,7);
 cyl(-.562,1.906,-.551,.117,.114,ink,1,8);
 if(v%2){
  cyl(0,1.976,-.548,.149,.233,alloy,1,9,6.51);
  at(0,2.122,-.546,0,1.69*time+v,0,()=>round(0,0,0,.792,.136,.147,.043,linen,4.03))
 }else cyl(0,1.979,-.49,.459,.24,linen,.827,12,4.03);
 if(o.drive)return;
 // Idle craft show the line and fenders even before their motors would
 // have become audible. The tether starts on the pulpit and ends below
 // the lowest wave trough, staying within the bow's collision envelope.
 for(const a of signs){
  rod([a*.926,.946,-.438],[a*1.136,.495,-.438],.036,linen,1,6,3.63);
  draw(crown,a*1.123,.303,-.438,.226,.551,.228,cream,4.17);
  cyl(a*1.123,.463,-.438,.203,.069,0x144366,1,9)
 }
 if(loose)return;
 const a=v%2?1:-1;
 rod([a*.349,1.011,1.451],[a*.741,.316,1.638],.039,0xe0ae66,1,6,3.62);
 rod([a*.741,.316,1.638],[a*.97,-.819,1.754],.038,0xe0ae66,1,6,3.62);
 draw(crown,.793*a,-.113,1.667,.483,.573,.483,0xe35424,4.23);
 cyl(.793*a,-.066,1.667,.496,.088,linen,1,13,4.23)
}
// Independent sealed floats ride the local wave instead of pivoting as
// one rigid bar. The cable continues under water at its anchored ends.
function bayBoom(x,s,fling){
 let previous;
 for(let j=-1;j<=1;j++){
  const u=.813*j,h=waveY(x+u,s,time);
  const roll=atan2(waveY(x+u+.38,s,time)-waveY(x+u-.38,s,time),.76);
  at(...(fling?fling(j,u,h,roll):[u,h,0,0,0,roll]),()=>{
   const p=(w,y=.114,z=0)=>[w,y,z];
   rod(p(-.364),p(.364),.594,0xc0471a,1,16,3.16);
   for(let a of signs){
    rod(p(a*.144),p(a*.253),.608,0xf3b031,1,16,1.89);
    rod(p(a*.315),p(a*.365),.616,graphite,1,16,3.16);
    rod(p(a*.082),p(a*.102),.61,cream,1,16,3.63)
   }
   draw(fleck,0,.413,0,.173,.088,.167,ink,4.2)
  });
  if(fling)continue;
  const p=[u,h+.128,0];
  if(previous)rod(previous,p,.147,graphite);
  previous=p;
  if(j){
   rod(p,[j*1.269,h+.142,0],.129,ink);
   rod([j*1.263,h+.142,0],[j*1.301,h-.349,-.069],.053,0xd2a35e,1,7,3.62)
  }
 }
}
// As the gull reaches the wave it stops beating its wings and glides
// just over a tucked rider. Light from the surface catches its breast.
function skimGull(h,s,river){
 const x=h.l*LANE,z=D-s,t=time+h.s,glide=step(-25,-2,z);
 const w=river?boreLevel(x,z):waveY(x,s,time)*.43;
 const y=w+(river?1.666:1.912)+(.109-.095*glide)*sin(4.37*t);
 const color=fade(0xfff6df,birdColors[h.variant%4]||cream,.32);
 at(0,y,0,-.053,-.119*cos(t*1.51),(.148-.1*glide)*sin(t*1.72),()=>gull(t,color,glide,river),.98);
 if(river)trailingSkimmers(t,y,z,color)
}
// Young birds follow a few wingbeats behind. They climb clear before
// the crossing and continue overhead even if the adult hits the Aura.
function trailingSkimmers(t,y,z,color){
 for(const a of signs){
  const up=step(-48+5*a,-5,z),u=t+a*.336;
  const dy=1.041+.146*a+.124*sin(3.83*u)+3.119*up;
  at(a*(.724+.337*up),y+dy,-2.202+a*.663,
   -.052-.199*sin(PI*up),a*.171,-a*.211*sin(3.76*u),
   ()=>gull(u*1.15,color,.14,true,true),.563)
 }
}

// Some surfers in the line-up are holding station on broad paddleboards.
// Weight moves over the buried blade. Both feet stay on the same deck
// and both hands follow the shaft as it feathers through the water.
function standingBoarder(v,t,signal,k,fling){
 const a=v===2?-1:1,phase=t*2.17,brace=sin(phase);
 const paint=riverSuits[v],skin=beachSkins[(v+3)%6],dark=0x163341;
 if(!fling)at(0,0,0,0,0,0,()=>riderFoil(paint,k),1.25,1.66,1);
 const hip=[a*(.051+.039*brace),.924-.039*cos(2*phase)-.056*signal,-.047];
 const torso=.164+.094*cos(phase),roll=-a*(.111+.101*brace);
 const frame=jointFrame(M,...hip,torso,0,roll);
 const hand=[a*(.121+.042*brace),1.693-.066*signal,.448+.103*cos(phase)];
 const tip=[a*(.784+.077*brace),-.264,.493*brace+.083];
 const grip=mixPoint(hand,tip,.335);
 rod(hand,tip,.037,graphite,1,7,6.28);
 rod([hand[0]-.077,hand[1],hand[2]],[hand[0]+.077,hand[1],hand[2]],.05,ink);
 const blade=mixPoint(hand,tip,.88);
 const dx=hand[0]-tip[0],dy=hand[1]-tip[1],dz=hand[2]-tip[2];
 at(...blade,atan2(dz,Math.hypot(dx,dy)),0,-atan2(dx,dy),()=>at(0,0,0,0,.51*brace,0,()=>{
  draw(crown,0,0,0,.226,.563,.051,paint,4.03);
  draw(crown,0,-.029,0,.178,.321,.058,linen,4.03)
 }));
 at(...hip,torso,0,roll,()=>{
  draw(shortsWaist,0,0,0,1,1,1,dark,3.63);
  draw(shirt,0,.293,0,.533,.637,.347,dark,3.63);
  draw(shirt,0,.311,.002,.575,.529,.414,paint,3.62);
  draw(waveStripe,0,.311,.002,.575,.529,.414,linen,3.62);
  at(0,.771,0,-torso,.208*brace,-roll,()=>{
   guestHead(0,0,skin,0x3c2118,linen,k);
   if(fling)startledFace(0,0,fling.cry)
  })
 });
 for(const b of signs){
  const C=[b*.168,.153,b*a*.163],A=[hip[0]+b*.103,hip[1],hip[2]];
  if(fling)fling.leg(b,C);
  const B=bendJoint(A,C,[b*.21,0,1],.429,.443);
  rod(A,B,.204,dark,.738,9,3.63);rod(B,C,.152,dark,.623,8,3.65);
  beachOval(...B,.166,.169,.166,dark,3.63);
  guestFoot(C[0],fling?C[1]-.069:.084,C[2],dark);
  const upper=mount(frame,b*.216,.489,0),wrist=b===a?grip:hand;
  const elbow=bendJoint(upper,wrist,b===a?[b,.18,-.57]:[b,-.49,.53],.334,.342);
  guestArm(upper,elbow,wrist,dark,skin,k)
 }
}
// Both the broken pier section and the log settle onto the local wave
// plane. The off-axis samples follow a yawing piece through the crest.
function riverDebris(h,x,z,t,k){
 const log=h.activity==='log',yaw=.139*sin(h.s)+.085*sin(t*.43);
 const p=(u,v)=>boreLevel(x+cos(yaw)*u+sin(yaw)*v,z-sin(yaw)*u+cos(yaw)*v);
 const l=p(-.878,0),r=p(.878,0),b=p(0,.35),f=p(0,-.35);
 const pitch=atan2(f-b,.7)+.031*cos(.72*t),roll=atan2(r-l,1.756)+.02*sin(.63*t);
 const y=(l+r+b+f+3*p(0,0))/7;
 at(0,y,0,0,yaw,0,()=>at(0,0,0,pitch,0,roll,()=>{
  if(!log)return looseTimber(h,t,k);
  // Pale breaks in the bark and a splintered branch replace painted
  // safety stripes on a natural, tide-borne piece of mangrove.
  const bark=0x81472b,wood=0xdfa45e;
  modelPart(1);
  rod([-1.13,.111,0],[.293,.145,-.051],.506,bark,.893,11,3.04);
  modelPart(2);
  rod([.265,.145,-.051],[1.18,.161,.019],.453,0x995435,.84,10,3.06);
  modelPart(1);
  rod([-.66,.21,.01],[-.517,.408,.032],.209,bark,.779,9,3.04);
  modelPart(3);
  rod([-.517,.408,.032],[-.248,.574,.186],.176,bark,.663,8,3.04);
  rod([-.301,.536,.157],[-.232,.589,.201],.122,wood,.88,8,3.11);
  rod([-.545,.39,.021],[-.68,.55,-.124],.12,0x764327,.395,7,3.04);
  modelPart(2);
  rod([.568,.17,.062],[.737,.321,.306],.164,bark,.773,8,3.04);
  for(const a of signs){
   const x=a<0?-1.13:1.18,y=a<0?.111:.161;
   modelPart(a<0?1:2);
   rod([x-.02*a,y,0],[x+.023*a,y,0],a<0?.423:.315,wood,.969,11,3.11)
  }
  modelPart(1);
  if(k>.001)for(let j=0;j<8;j++){
   const m=.38+j*1.371,u=-.685+j*.091,r=.241-.021*j/7;
   const spot=(x,r)=>[x,.136+.024*x+r*cos(m),-.041-.033*x+r*sin(m)];
   rod(spot(u-.303,r),spot(u+.212,r-.019),k*(j%3?.051:.069),j%3?0x64331f:wood,.39,6,3.06)
  }
 }));
 modelPart(0);
 if(k)for(const a of signs)for(let j=0;j<6;j++){
  const q=mod(t*.376+j*.319+a*.14,1);
  const u=a*(.964+.208*sin(q*PI)),v=.409-.83*q;
  const r=.088*k*sin(q*PI);
  if(r>.003)draw(gem,u,boreLevel(x+u,z+v)+.035,v,1.76*r,r,r*2.19,linen,1.88)
 }
}

// A family's snorkelling kit on a woven mat. Stacked tubes leave the
// same jump window as the cooler or castle elsewhere on the strand.
function poolKit(c){
 box(0,.018,0,2.119,.036,1.338,linen,3.63);
 for(let a of signs)for(let j=0;j<2;j++)box(a*(.817+.112*j),.038,0,.071,.006,1.333,c,3.62);
 const tubes=[0xf5892c,0xffefc6,0xe44b23];
 for(let j=0;j<3;j++){
  const x=.462+.029*sin(j*2),y=.144+.211*j;
  modelPart(4+j);
  at(x,y,-.041,half,0,0,()=>draw(inletRing,0,0,0,1.192,1.192,1.277,tubes[j],4.03));
  cyl(x+.417,y+.073,.074,.06,.074,navy,1,6,4.03)
 }
 for(const a of signs)at(-.558+a*.198,.073,.122,0,a*.098,0,()=>{
  modelPart(a<0?1:3);
  round(0,.003,.116,.261,.07,.754,.031,c,4.17);
  round(0,.049,-.209,.199,.132,.346,.043,graphite,4.23);
  round(0,.113,-.237,.131,.032,.186,.014,ink);
  for(const b of signs)rod([b*.098,.05,-.122],[b*.119,.041,.463],.028,linen,1,7,4.03)
 });
 modelPart(2);
 beachBall(-.56,.214,-.46,.356)
}
