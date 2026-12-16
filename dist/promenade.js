'use strict';
// The arcade's shop floor, bike path and boardwalk share one datum,
// including the stretch where Green Cut drops down behind the dunes.
const strandWalk=(()=>{
 const deck=1.12,rail=-11.231,curb=-12.994;
 const wood=0xa37451,trim=0xf1d8b5,post=0x75543b,asphalt=0x547775;
 const planks=fittings(Array.from({length:40},(_,j)=>[0,0,(j-19.5)*.25,1,.112,.241]));
 const legs=fittings(Array.from({length:5},(_,j)=>[0,.364,(j-2)*2,.196,1.612,.193]));
 const pathMark=fittings([[-.19,0,-2.9,.084,.016,.74],[-.19,0,2.1,.084,.016,.74]]);
 function fence(z,length){
  for(let i=0;i<Math.ceil(length/2.2);i++)
   box(rail,deck+.419,z+(.5-(i+.5)/Math.ceil(length/2.2))*length,.108,1.193,.116,post,3.02);
  for(const y of [.327,.613,.999])
   box(rail,deck+y,z,y>.9?.157:.071,y>.9?.083:.047,length,y>.9?trim:wood,3.03)
 }
 function stairs(){
  for(let j=0;j<6;j++){
   const x=rail+.253+.333*j,y=deck-(j+1)*.16;
   box(x,y-.052,0,.339,.107,2.046,wood,3.02);
   box(x+.145,y-.11,0,.056,.137,2.057,trim,3.03)
  }
  for(const a of signs){
   const z=.953*a;
   girder([rail-.06,deck-.108,z],[rail+2.225,-.099,z],.174,.178,post,3.04);
   girder([rail,deck+1,z],[rail+2.066,1.024,z],.118,.127,trim,3.03);
   for(let j=0;j<3;j++)box(rail+j*1.009,deck+.41-.539*j,z,.105,1.183,.111,post,3.02);
   // An opening, not a slat through the stair.
   fence(3.018*a,3.964)
  }
 }
 function bays(sec,i,access){
  box(-15.111,deck-.179,0,8.125,.187,10,post,3.02);
  box(-16.862,.223,0,4.106,1.438,10,0xb3a18d,6.1);
  draw(planks,-12.035,deck-.056,0,1.971,1,1,0xc89466,3.02);
  draw(planks,-17.398,deck-.056,0,3.136,1,1,0xc0946d,3.02);
  box(-14.416,deck-.057,0,2.836,.114,10,asphalt,6.31);
  for(const a of signs)box(-14.416+1.336*a,deck+.007,0,.057,.014,10,trim);
  draw(pathMark,-14.226,deck+.003,0,1,1,1,0xe9b951);
  for(const x of [rail,curb])draw(legs,x,0,0,1,.84,1,post,3.02);
  box(rail,deck-.289,0,.22,.115,10,wood,3.02);
  if(access)stairs();
  else fence(0,10);
  for(const a of signs)if(a<0?sec.end<10:sec.u<10){
   for(const x of [-18.227,-16.21,-14.486,-12.832,rail])box(x,deck+.416,a*4.912,.113,1.193,.12,post,3.02);
   for(const y of [.539,.997])box(-14.76,deck+y,a*4.912,7.12,.085,.101,trim,3.02)
  }
  if(!access&&i%2===1){
   // Recessed cafe awnings sit behind the pedestrian and cycle traffic.
   const c=resort[mod((i-1)/2,6)];
   for(let j=-3;j<=3;j++){
    const col=j%2?c:linen;
    at(-17.898,deck+2.654,.632*j,0,0,-.211,()=>box(0,0,0,1.914,.082,.633,col,3.61));
    box(-16.969,deck+2.341,.632*j,.085,.26,.634,col,3.63)
   }
   for(const a of signs)girder([-18.435,deck+1.951,a*1.975],[-17.111,deck+2.454,a*1.975],.062,.063,alloy,6.28)
  }
 }
 // A small step-through commuter. Wheels roll with distance, the outside
 // heel follows the crank, and both hands meet the swept handlebar.
 function bicycle(j,path,k){
  const col=resort[mod(j*5,6)],skin=beachSkins[mod(1+j,6)],frame=resort[mod(2+j,6)];
  const arm=path*1.323+j,ink=0x27323a;
  const crank=[0,.341,.041],saddle=[0,.91,.126],head=[0,.826,-.441];
  for(const a of signs){
   const hub=[0,.319,a*.573];
   at(...hub,-path/.319,0,0,()=>{
    draw(racingRim,0,0,0,.178,.319,.319,ink,4.12);
    if(k>.01){
     draw(racingRim,0,0,0,.145,.277,.277,alloy,6.27);
     for(let n=0;n<5;n++)at(0,0,0,n*PI*.2,0,0,()=>box(0,0,0,.01*k,.56,.015*k,alloy,6.29))
    }
   });
   const top=a<0?head:saddle;
   for(const b of signs)rod([b*.046,hub[1],hub[2]],top,.036,frame,1,6,4.01);
   if(a>0)rod(hub,crank,.032,ink,1,5)
  }
  rod(saddle,crank,.051,frame);rod(head,crank,.064,frame);
  rod(head,[0,.622,.078],.039,frame);rod(head,[0,1.073,-.467],.052,alloy);
  rod([-.3,1.071,-.453],[.3,1.071,-.453],.033,ink);
  box(0,.937,.113,.192,.069,.277,ink,4.12);
  box(0,.869,-.629,.385,.282,.242,0xba8955,3.02);
  box(0,1.007,-.629,.412,.039,.272,post,3.02);
  draw(guestRound[0],0,1.033,-.632,.296,.114,.204,col,3.62);
  at(0,1.041,.123,.429,PI,0,()=>{
   draw(shortsWaist,0,0,0,1,1,1,navy,3.61);
   draw(shirt,0,.294,0,.486,.625,.335,col,3.62);
   at(0,.781,.008,-.333,0,0,()=>guestHead(0,0,skin,0x302623,j%2?linen:null,0))
  });
  for(const a of signs){
   const peg=[.148*a,.341+.16*a*cos(arm),.041-.16*a*sin(arm)];
   const foot=[peg[0],peg[1]+.093,peg[2]+.021],hip=[.124*a,1.012,.102];
   const knee=bendJoint(hip,foot,[a*.039,0,-1],.437,.432);
   rod(crank,peg,.031,ink,1,6);box(...peg,.129,.024,.081,ink);
   rod(hip,knee,.213,navy,.764,7,3.61);rod(knee,foot,.141,skin,.59,7);
   draw(guestRound[0],foot[0],foot[1]-.043,foot[2]-.041,.121,.092,.243,linen);
   const elbow=[a*.282,1.283,-.197],hand=[.238*a,1.075,-.447];
   guestArm([a*.179,1.485,-.093],elbow,hand,col,skin,0)
  }
 }
 function traffic(s,sec){
  // Agents belong to absolute positions, independent of the submitting
  // tile. Neighbours travel in separate bands and never reset at a seam.
  for(let n=0;n<4;n++){
   const a=n%2?1:-1,bike=n<2;
   const spacing=[31.82,37.79,16.86,21.41][n],v=[4.187,4.551,1.196,1.382][n];
   const t=time*v,origin=13.741*n+t*a,j=Math.round((s-origin)/spacing);
   const station=j*spacing+origin,z=s-station;
   if(z< -5||z>=5)continue;
   const view=step(bike?76:64,bike?53:47,station-D)*step(-17,-7,station-D);
   const ends=step(2.09,9.184,min(station-sec.start,sec.finish-station));
   if(view*ends<=0)continue;
   const x=bike?-14.416+a*.664:-12.089+a*.452;
   const k=step(31,17,(station-D)/(.56+.44*geomDetail)),prior=occlusion;
   occlusion=1-(1-prior)*view*ends;
   const id=mod(j*13+n*7,43);
   at(x,deck,z,0,a>0&&bike?0:bike?PI:0,0,()=>{
    if(bike)bicycle(id,t,k);
    else walkingGuest({activity:'walk',s:0,drive:{speed:-a}},id,resort[id%6],t*a)
   });
   occlusion=prior
  }
 }
 return {bays,traffic}
})();

// Faint, uneven trails cross the previous wheel ruts. Each step has a
// compacted sole, toe marks and a raised crescent of displaced sand.
const sandStep=(()=>{
 const heel=[],lip=[];
 function pad(x,z,w,h){
  const pt=(a,r,y)=>[x+r*w*sin(a),y,z+r*h*cos(a)];
  for(let i=0;i<9;i++){
   const a=TAU*i/9,b=TAU*(i+1)/9;
   tri(heel,pt(a,0,.005),pt(a,1,.009),pt(b,1,.009));
   quad(lip,pt(a,1,.009),pt(a,1.26,.018),pt(b,1.26,.018),pt(b,1,.009));
   quad(lip,pt(a,1.26,.018),pt(a,1.46,-.006),pt(b,1.46,-.006),pt(b,1.26,.018))
  }
 }
 pad(0,-.074,.042,.059);pad(.006,.039,.056,.066);
 for(let j=0;j<4;j++)pad((j-1.6)*.027,.12-.004*j*j,.016-.0017*j,.018-.002*j);
 return [mesh(heel),mesh(lip)]
})();
function footprints(i,s){
 const amount=step(29,8,(s-D)/(.58+.42*geomDetail));
 if(!amount)return;
 for(let j=0;j<(i%7===2?2:1);j++){
  const cross=j===0&&i%4!==0;
  const n=cross?23:12,dir=(i+2*j)%3?1:-1;
  const heading=(dir<0?PI:0)+(cross?half-.284*sin(.743*i):.432*sin(17*i));
  const size=.865+.282*cos(i*1.811+3.14*j);
  for(let k=0;k<n;k++){
   const d=(k-(n-1)*.5)*.665,q=(k%2?1:-1),f=.124*q+.219*sin(i+.612*d);
   const z=cos(heading)*d-sin(heading)*f+1.14*sin(i*.1493+2*j);
   if(abs(z)>4.82)continue;
   const x=sin(heading)*d+cos(heading)*f+(cross?1.57*cos(i):5.02*sin(i*13.43+4.73*j));
   const scale=amount*size*(.841+.121*sin(i*2+k*5.6));
   if(scale<.035)continue;
   at(x,0,z,0,heading+.113*q+.084*cos(k),0,()=>{
    draw(sandStep[0],0,0,0,scale,scale,scale,0xca9767,7.12);
    draw(sandStep[1],0,0,0,scale,scale,scale,0xf6d299,7.12)
   })
  }
 }
}
function tideFort(c,withFlag){
 // Castle with a bucket, sun-baked courses and a trench.
 const sand=0xd59f64,cap=0xf0c486;
 draw(pebble,0,.02,0,1.934,.24,1.29,0xcf995f,7.12);
 for(const a of signs){
  modelPart(a<0?1:2);
  box(0,.239,.381*a,1.18,.376,.184,sand,7.12);
  modelPart(a<0?3:4);
  box(.615*a,.239,0,.177,.374,.707,sand,7.12);
  for(const b of signs){
   modelPart((a<0?5:7)+(b>0));
   cyl(.609*b,.293,.367*a,.345,.583,sand,.814,9,7.12);
   cyl(.609*b,.573,.367*a,.308,.086,cap,1,9,7.12)
  }
 }
 modelPart(9);
 cyl(0,.391,0,.56,.763,sand,.75,11,7.12);
 for(let i=0;i<5;i++)box(.167*sin(i*1.257),.795,.167*cos(i*1.257),.102,.127,.12,cap,7.12);
 if(withFlag){
  modelPart(10);
  cyl(0,.977,0,.026,.441,0x693c26,1,6);
  draw(flag,.122,1.123,0,.25,.155,.031,c,3.63)
 }
}
function beachPail(x,z,c){
 cyl(x,.151,z,.31,.29,c,1.194,12,4.01);
 cyl(x,.292,z,.39,.053,linen,1,12,4.01);
 cyl(x,.318,z,.333,.012,0xdeae7e,1,10,7.12);
 for(const a of signs)rod([x+.172*a,.249,z],[x+.069*a,.465,z],.021,alloy);
 rod([x-.077,.463,z],[x+.077,.463,z],.032,navy)
}
function dayAtBeach(s,sec,access){
 const j=floor(sec.u/10),col=resort[(j*5)%6],other=resort[mod(floor(j/4)+1,6)];
 // One activity occupies a rectangle on each side. The players move
 // inside it and leave the neighbours' towels and access stairs clear.
 for(const a of signs){
  const salt=j+(a>0?101:0),n=mod(floor(17.32*salt+12.01*sin(9.72*salt)),13);
  const z=.614*sin(salt*14.93),x=a*(7.55+.423*cos(salt*2.545));
  const turn=sin(j*1.761+a*3.487)*.21;
  if(a<0&&access){
   rentalRack(j);
   at(-6.492,0,2.83,0,-.42,0,()=>beachGuest(j,col,false,true));
   at(-5.384,0,-2.46,0,-1.33,0,()=>beachGuest(j+2,other));
   continue
  }
  if(a>0&&n===11){volley(j,col);continue}
  if(a<0&&j%13===4){
   lookout(-8.675,.29,col);
   at(-5.33,0,-2.741,0,-1.73,0,()=>beachGuest(j,other,false,true));
   continue
  }
  if(a<0&&n===12){cabana(-8.26,z,other);continue}
  if(n<=4||n===12){
   const y=2.492+.318*cos(j*3.481);
   const radius=1.56+.34*sin(j*4.11+a);
   parasol(x,z-.91,radius,y,col,j*2.63);
   for(const b of signs)at(x+b*.952,0,z-.781+.563*b,0,turn-.214*b,0,
      ()=>beachGuest(salt+3+b,b===a?other:linen,true),b<0?.87:.967);
   cooler(x+a*1.179,z+1.637,col);
   if(n%2)beachPail(x-a*1.616,z+.915,other);
   at(x-.721*a,0,z+2.35,0,half*a+.341,0,()=>beachGuest(salt+2,other));
   if(n<3)at(x-1.659*a,0,z+3.025,0,1.84*a,0,()=>beachGuest(salt+7,col),.887)
  }else if(n===5||n===6){
   at(x,0,z,0,turn,0,()=>tideFort(col,true),1.23);
   beachPail(x+a*1.516,z+.85,other);
   beachBall(x-a*1.613,.267,z-2.108,.534);
   for(const b of signs){
    at(x+a*b*.806,0,z+1.411*b,0,(b>0?PI:0)+.37*a,0,
     ()=>beachGuest(salt+3+b,b>0?col:other,false,false,.269),b>0?.687:.739)
   }
   at(x+.407,0,z+3.042,0,PI-.231,0,()=>beachGuest(salt+3,linen))
  }else if(n===7||n===9){
   const t=mod(time*.586+j*.413,2),p=1-abs(1-t);
   for(const b of signs){
    const hit=step(.251,0,b<0?p:1-p);
    at(x+b*.947,0,z+3.135*b,0,(b>0?PI:0)+.302,0,()=>beachGuest(salt+4+b,b>0?col:other,false,false,.431+hit*.57))
   }
   const y=1.876+p*(1-p)*5.07;
   at(x+(p*2-1)*.945,y,z+(p*2-1)*2.8,.097,.31,.24*sin(t*PI),()=>{
    if(n===9)beachBall(0,0,0,.474);
    else cyl(0,0,0,.351,.052,0xfe4b16,.818,14,4.01)
   });
   at(x-a*1.822,0,z+.328,0,half*a+.147,0,()=>beachGuest(salt+5,linen))
  }else{
   // Walking toward the water with boards. A loose cluster avoids
   // framing a second straight corridor with rows of parasols.
   for(let i=0;i<3;i++){
    at(x+a*(1.41*sin(j+3.279*i)),.001,z+(i-1)*2.551,0,1.572+turn+.081*i,0,
     ()=>beachGuest(salt+i,resort[(salt+i*2)%6],false,i===1))
   }
   if(a>0&&n===10)at(9.971,0,z-1.066,0,-.088,0,()=>beachGuest(j+4,other,true),.826)
  }
 }
}

// Two lifeguards lifting a wide rescue board over the route. Its lower
// edge is the duck cue. The carriers leave room for the quad's tyres.
const rescueBoard=loft([
 [-1.372,0,0,.018],[-1.345,.161,.062,.011],[-1.259,.243,.103],
 [-1.155,.284,.117],[-.836,.371,.117],[0,.426,.117],[.836,.371,.117],
 [1.155,.284,.117],[1.251,.248,.11,.014],[1.321,.174,.093,.062],
 [1.371,.096,.057,.104],[1.405,0,0,.149]
],28,0,.754);
const rescueBand=loft([[-.051,.394,.121],[.051,.389,.121]],28,0,.754);
function rescueCrew(j,release=0,fling){
 const phase=j+time*1.84,lift=.018*sin(phase)+.021*release;
 const alert=step(-25,-5,M[11]),vest=j%3?0xffc225:0xfce047;
 for(const a of signs)at(...(fling?fling.guard(a):[a*1.139,0,0,0,0,0]),()=>{
  const skin=beachSkins[mod(j+a,6)],k=step(24,9,abs(M[11]));
  draw(shortsWaist,0,.861,0,1,1,1,0xb22c19,3.61);
  draw(beachPose.thighs,0,0,0,1,1,1,0xc63e1e,3.62);
  draw(beachPose.shins,0,0,0,1,1,1,skin);
  for(const foot of beachPose.feet)guestFoot(foot[0],.008,foot[2]+.047,skin);
  // The pair share the lift but glance independently toward the break.
  // Snug sun visors leave both forearms clear of the brim.
  const sway=.024*sin(phase+.42*a);
  at(0,.908,0,.023*cos(phase),0,sway,()=>{
   draw(shirt,0,.289,.015,.474,.621,.332,vest,3.63);
   draw(waveStripe,0,.289,.015,.474,.621,.332,0xb82215,3.62);
   cyl(0,.017,0,.363,.068,graphite,1,10,3.62);
   at(0,.774,.028,0,(.43+.092*sin(phase+a))*(1-alert)-a*.173*alert,-sway,()=>{
    guestHead(0,0,skin,0x402119,0,k);
    if(fling)startledFace(0,0,fling.yell(a));
    beachOval(0,.123,-.016,.321,.198,.356,0xcf2f1c,3.62);
    round(0,.083,.153,.263,.027,.194,.029,0xe53318,3.62)
   })
  });
  for(const b of signs){
   const arm=[b*.17-.47*sway,1.395,.019],hand=[-a*.126+b*.144,2.021+lift,.036];
   if(fling)fling.wave(a,b,arm,hand);
   const elbow=bendJoint(arm,hand,[b*(b===a?.45:1),.103,.863],.346,.342);
   guestArm(arm,elbow,hand,0xd3351e,skin,k)
  }
 });
 // Hands remain within reach. The board and all its grab loops lift
 // free of both carriers together when the Aura waves it overhead.
 at(...(fling?fling.board:[0,.819*release,-.496*release,0,.36*release,.163*release]),()=>{
  if(fling)M=transform(0,-2.169,0);
  at(0,2.169+lift,0,0,half,half,()=>{
   draw(rescueBoard,0,0,0,1,1,1,0xec5221,4.03);
   for(const a of signs)at(0,.589*a,0,0,0,a===1?0:PI,()=>{
    draw(rescueBand,0,0,0,1,1,1,linen,4.03)
   })
  });
  // Front grab straps double as the duck cue.
  for(let a of signs){
   girder([a*.327,2.248+lift,.368],[0,2.126+lift,.429],.064,.069,linen,1.85);
   for(const b of signs){
    const x=a*1.013+b*.144;
    rod([x,2.088+lift,-.161],[x,2.032+lift,.024],.039,navy,1,7,3.63);
    rod([x,2.032+lift,.024],[x,2.11+lift,.156],.039,navy,1,7,3.63)
   }
  }
 })
}
function beachPile(j,c){
 if(j%4===0){
  at(0,0,0,0,0,0,()=>tideFort(c,true),.889,.614,.889);
  modelPart(12);beachPail(.924,.336,c);
  modelPart(11);beachPail(-.919,-.078,0xde4b26);
  modelPart(13);
  at(-.807,.078,.256,.267,0,.304,()=>round(0,0,0,.139,.221,.029,.027,0xea5626,4.03));
  rod([-.81,.093,.262],[-.961,.565,.381],.044,0xcc5131,1,7);
  rod([-.98,.561,.298],[-.952,.568,.451],.061,linen,1,8)
 }else if(j%4===1){
  modelPart(1);
  at(0,.094,-.224,0,half,half,()=>{
   draw(longboard,0,0,0,1.21,.983,1.7,c,4.03);
   draw(longboard,0,0,.038,1.115,.942,1.5,linen,4.03)
  });
  modelPart(3);
  beachPail(-.833,.514,resort[(j+2)%6]);
  modelPart(2);
  beachBall(.537,.274,.484,.548)
 }else if(j%4===3)poolKit(c);
 else{
  modelPart(1);cooler(-.292,.054,c,true);
  modelPart(3);
  for(let a of signs)rod([-.292,.654,.076],[a*.301-.292,.654,.076],.043,carbon);
  modelPart(2);
  beachBall(.612,.342,-.069,.684);
  modelPart(0);
  at(.112,.023,0,0,-.07,0,()=>box(0,0,0,1.938,.041,1.354,linen,3.62))
 }
}
