'use strict';
// Both tours use the same aircraft. The pilot, passenger and burner
// travel with the wicker gondola. Only the load tapes and the crown
// travel with the envelope. The same rig also flies over the valley.
function balloonPassenger(a,v,t,detail){
 const second=a>0;
 const skin=second?0xae663f:0xf0ad7a,hair=second?0x292523:0x50382b;
 const coat=second?0xffb236:0x237d84;
 const u=max(0,t-(second?.173:.074)),reach=step(0,.124,u);
 const cry=step(.028,.074,u),wave=sin(29*u+v)*reach;
 at(a*.307,1.233+.104*reach,.231,-.064*reach,-.08*a,a*(.037+.068*wave),()=>{
  draw(shirt,0,.018,0,.481,.585,.358,coat,3.62);
  for(const b of signs)box(b*.119,.076,.143,.093,.309,.067,second?0x4c3733:0x143f54,4.12);
  at(0,.427,.028,-.251*reach,.18*a*wave,.087*wave,()=>{
   guestHead(0,0,skin,hair,0,detail);
   if(cry)beachOval(0,-.084,.136,.091*cry,.103*cry,.039,0x371e20)
  });
  for(const b of signs){
   // Uncurl the elbow before the wrist, then windmill in the slipstream.
   const outside=b===a;
   const hand=step(.021,.163,u);
   const armAngle=mix(-.422,(outside?.771:1.147)+.31*wave,reach);
   const wrist=mix(.037,1.693+.441*wave+.211*b,hand);
   const p=[b*.166,.162,.062];
   const elbow=[p[0]+b*(outside?.188:.113)*cos(armAngle),p[1]+.253*sin(armAngle),.234+.075*reach];
   const grip=[elbow[0]+b*.099*cos(wrist)-b*.126,elbow[1]+.256*sin(wrist),elbow[2]+.094+.169*cos(wrist)];
   guestArm(p,elbow,grip,coat,skin,detail)
  }
 },.954)
}
function balloonHat(){
 cyl(0,0,0,.424,.035,0xd88c36,1,16,3.63);
 cyl(0,.07,0,.31,.131,0xfbb44e,.819,14,3.63);
 cyl(0,.05,0,.304,.047,0x812e1f,.96,14,3.61)
}
function wickerBasket(v,t,detail){
 const cane=0xae723e,trim=0x4d3022;
 round(0,.777,0,1.413,1.007,1.038,.122,cane,5.53);
 for(let i=0;i<3;i++)round(0,.304+i*.471,0,1.469,.101,1.081,.05,trim,4.63);
 for(const a of signs){
  for(const b of signs)box(a*.521,.776,b*.523,.066,.926,.038,0x653e23,4.62);
  const x=a*.614;
  // The burner stays on its padded rear stanchions, clear of the crew.
  rod([x,1.221,-.277],[x,2.117,-.159],.079,graphite,1,8);
  rod([x,1.223,-.277],[x,1.683,-.209],.102,0x653d26,1,8);
  if(detail){
   draw(pebble,a*.723,.871,.146,.267,.437*detail,.253,0xe0b477,5.53);
   rod([a*.706,.996,.146],[x,1.267,.112],.048*detail,trim)
  }
  balloonPassenger(a,v,t,detail)
 }
 rod([-.641,2.104,-.161],[.641,2.104,-.161],.069,graphite);
 for(const a of signs)rod([a*.617,1.914,-.18],[a*.405,2.103,-.159],.035,alloy);
 cyl(0,2.144,-.151,.293,.183,alloy,1.179,12,6.52);
 cyl(0,2.23,-.151,.341,.081,graphite,.963,12,4.19);
 const burn=(.311+.082*cos(19*time+v)+.527*step(0,.063,t))*step(.216,.126,t);
 if(burn){
  draw(crown,0,2.259+burn*.408,-.118,.213,burn,.213,orange,3.93);
  draw(crown,0,2.258+burn*.212,-.064,.139,burn*.563,.159,cream,3.94)
 }
}
function balloonRig(o,detail,t=0,a=1){
 const v=o?.variant??0,desert=o?.chapter===7,phase=time+(o?.s||0);
 // Warm envelopes mark the flight line. Only the high sightseeing
 // baskets use blue. Keep a craft's paint and sway when its rig breaks.
 const colour=desert?[0xbf4628,0xd48321,0x396d86,0x953a35][v%4]:
  o?[0xb84620,0xcb7719,0xb82d38,0xa12e58][v%4]:0x2d758a;
 const bob=desert?-.32+.139*sin(time*1.8+v):-.34+.16*sin(time*1.8+v);
 const yaw=desert?.164*sin(.733*phase):.101*cos(.94*phase);
 const roll=desert?.036*sin(phase):.05*sin(phase);
 const u=max(0,t-.093);
 const bump=(desert?.96:1.242)*(1-exp(-19*t));
 // Let the basket sweep underneath the much wider hang-glider wing.
 const swing=step(.073,.308,t);
 const rise=bump+u*(10.3+16*u),drop=bump+u*(1.26-24.3*u)-(desert?.78*swing:0);
 const push=a*(desert?2.59:2.144)*(1-exp(-11*t));
 const split=a*u*(5.4+3.6*u);
 at(0,bob,0,0,yaw,roll,()=>{
  if(t<.772)at(push-1.24*split,rise,0,0,.25*split,.13*split,()=>{
   at(0,.704,0,0,0,0,()=>{
    for(let j=0;j<2;j++)draw(gores[j],0,0,0,1,1,1,j?linen:colour,3.66)
   });
   cyl(0,5.995,0,.412,.059,colour,.951,20,3.63);
   cyl(0,2.514,0,.638,.142,0x473638,1,20,4.12);
   for(const x of signs)for(const z of signs){
    const atSnap=x*z===1?.055:.092;
    const f=step(atSnap,atSnap+.154,t);
    const bow=.078*f*sin(37*t+x+z);
    const line=[x*(.493-.166*f),1.891+.09*f,z*.406+bow];
    rod([x*.189,2.511,z*.19],line,.033,0xdbbd84,1,7);
    rod(line,[x*(.643-.52*f)+bow,1.247+.099*f,z*.448+.213*f],.032,0x886a4d,.721,7);
    if(detail)rod([x*.189,2.511,z*.19],[x*.623,3.538,z*.66],.02*detail,0x604333,1,6)
   }
  });
  if(t<.949)at(push+.58*split,1+drop,(desert?1.361:1.017)*swing-.14*abs(split),.39*u+.158*sin(17*u),-.36*split-.278*split*step(.21,.614,u),-a*.56*sin(13*u),()=>{
   at(0,-1,0,0,0,0,()=>wickerBasket(v,t,detail))
  });
  // Leave the passenger's hat hanging in the updraft for a beat.
  const opacity=occlusion;
  occlusion=max(opacity,step(.654,.843,t));
  if(occlusion<1)at(-.317+push+1.136*split,1.772+bump+u*(6.84-9.73*u),.254+2.28*u,
   11*u,-.087-5*u,-.043+16*u,balloonHat);
  occlusion=opacity
 },o?.91:1)
}
function balloonDeflection(q,t){
 const advance=D-q.d+3.47*(1-exp(-8.4*t));
 const old=animalPass;
 if(q.h.chapter===undefined)animalPass=16;
 impactLocal(q,advance,()=>balloonRig(q.h,1,t,q.side));
 animalPass=old
}
