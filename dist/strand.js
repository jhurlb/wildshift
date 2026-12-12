'use strict';
// Copper Strand. Each stretch of sand has separate space for traffic,
// walking, lounge groups and the hotel terraces above the waterline.
const resort=[0x207482,0xc84728,0xe5a539,0x1d536a,0x9c4532,0x488d7d],linen=0xf5e8cc;
const beachSkins=[0x875137,0xbf8057,0x80482a,0xdfa276,0xb36a40,0x643829];
// Separate silhouette and close detail for the many people on the sand.
const guestRound=refinements((n,p)=>roundedRock(n,0,1,p),3,2);
const shirt=loft([[-.5,.321,.327],[-.428,.404,.426],[-.138,.393,.408],[.224,.491,.48],[.35,.516,.416],[.437,.318,.311],[.5,.173,.236]],12,.013);
function beachOval(x,y,z,w,h,d,c,g=0){
 drawLOD(guestRound,step(29,9,abs(M[11]+z)),x,y,z,w,h,d,c,g)
}
function canopyPanel(odd){
 const out=[];
 const point=(i,k)=>{
  const angle=(i+k/4)*TAU/12;
  return (r,h)=>[r*sin(angle),h,r*cos(angle)]
 };
 for(let i=odd;i<12;i+=2)for(let k=0;k<4;k++){
  const u=point(i,k),v=point(i,k+1);
  const n=[.41*sin((i+.5)*TAU/12),1,.41*cos((i+.5)*TAU/12)];
  tri(out,u(0,.46),u(.63,.312),v(.63,.312),n);
  quad(out,u(.63,.312),u(1,.107),v(1,.107),v(.63,.312),n);
  quad(out,u(1,.107),u(1,.018-.076*sin(k*PI/4)),v(1,.018-.076*sin((k+1)*PI/4)),v(1,.107),[n[0],.02,n[2]])
 }
 return mesh(out)
}
const parasolFabric=[canopyPanel(0),canopyPanel(1)];
function parasol(x,z,r,h,col,angle){
 cyl(x,h*.5,z,.068,h,0xb47c49,1,8,3.02);
 at(x,h-.34*r,z,.053*sin(time*.94+z),angle,.084*sin(angle),()=>{
  draw(parasolFabric[0],0,0,0,r,r,r,col,3.62);
  draw(parasolFabric[1],0,0,0,r,r,r,linen,3.63);
  beachOval(0,.48*r,0,.132,.162,.132,0xb19b66,6.5);
  const k=step(38,18,abs(M[11]));
  if(k>0)for(let i=0;i<12;i++){
   const a=i*PI/6;
   rod([0,.231*r,0],[.989*r*sin(a),.083*r,.989*r*cos(a)],.021*k,alloy,.76,5)
  }
 })
}
const guestFace=loft([[-.164,0,0,.063],[-.147,.064,.069,.052],[-.09,.1,.112,.019],
 [-.02,.122,.14],[.074,.126,.141,-.009],[.143,.09,.099,-.016],[.176,0]],12,0,.87);
const guestHair=loft([[-.106,0,0,-.092],[-.065,.098,.06,-.084],[.032,.138,.121,-.047],
 [.077,.142,.161,-.017],[.139,.119,.142,-.029],[.184,.071,.082,-.038],[.197,0]],12,.036);
function guestHead(y,z,skin,hair,cap,k){
 rod([0,y-.29,z],[0,y-.09,z],.134,skin,1,7);
 draw(guestFace,0,y,z,1,1,1,skin);
 draw(guestHair,0,y,z,1,1,1,hair,3.63);
 if(cap){
  cyl(0,y+.102,z,.429,.032,cap,1,16,3.62);
  cyl(0,y+.161,z,.301,.122,cap,.81,14,3.62);
  if(k>.01)cyl(0,y+.128,z,.309,.033*k,0x613426,.987,14,3.61)
 }else if(hair===0x3b271d)beachOval(0,y+.102,z-.167,.153,.185,.178,hair);
 if(k>.001){
  beachOval(0,y-.031,z+.136,.044*k,.07*k,.058*k,skin);
  box(0,y-.079,z+.133,.055*k,.009*k,.008*k,0x67372a);
  box(0,y+.008,z+.148,.056*k,.011*k,.01*k,carbon);
  for(let a of signs){
   beachOval(a*.121,y-.019,z,.044*k,.073*k,.051*k,skin);
   at(a*.063,y+.001,z+.136,0,a*.222,0,()=>{
    round(0,0,0,.107,.073*k,.026,.021,carbon);
    round(0,.002,.009,.093,.058*k,.022,.017,0x192f40,6.33)
   });
   rod([a*.109,y+.013,z+.123],[a*.127,y+.017,z],.011*k,carbon,1,5)
  }
 }
}
const shortsWaist=loft([[-.107,.119,.078],[-.075,.181,.132],[.028,.193,.141],[.096,.176,.131],[.098,0]],11,.018);
const guestShoe=hullMesh([[-.137,0,0,.034],[-.106,.061,.06,.052],[-.053,.073,.072,.069],
 [.019,.068,.05,.048],[.09,.072,.039,.037],[.142,.053,.03,.028],[.149,0,0,.024]],10,1,.77);
function guestFoot(x,y,z,c,shoe=false){
 hull(guestShoe,c,shoe?3.61:0,x,y,z);
 if(shoe)hull(guestShoe,0x6b6256,3.62,x,y-.023,z)
}
function guestArm(arm,elbow,hand,c,skin,k){
 rod(arm,elbow,.154,c,.76,8,3.63);
 rod(elbow,hand,.115,skin,.69,8);
 beachOval(...hand,.096,.143,.093,skin);
 if(k>.001){
  beachOval(...arm,.161*k,.156*k,.166*k,c,3.63);
  beachOval(...elbow,.115*k,.12*k,.115*k,skin);
  beachOval(hand[0]-.042*Math.sign(hand[0]),hand[1],hand[2]+.033,.047*k,.075*k,.055*k,skin);
  rod(mixPoint(arm,elbow,.783),mixPoint(arm,elbow,.87),.132*k,linen,.99,8,3.63)
 }
}
const longboard=loft([[-1.117,0],[-1.104,.141,.034],[-.893,.209,.054],[-.419,.267,.064],
 [.188,.289,.061],[.642,.25,.053,.016],[.973,.147,.031,.054],[1.118,0,0,.108]],20);
function surfboard(c){
 draw(longboard,0,0,0,1,1,1,linen,3.14);
 draw(longboard,0,0,0,.791,.984,1.082,c,3.14);
 for(const a of signs){
  rod([a*.061,-1.031,.035],[a*.061,.617,.075],.016,linen);
  rod([a*.094,-.847,-.019],[a*.094,-.954,-.179],.083,graphite,.16,8)
 }
}
// The same body proportions are used for walkers, bathers and paddlers.
function beachGuest(id,c,rest=false,board=false,hit=0){
 const skin=beachSkins[mod(id,6)],hair=[0x241c17,0x3b271d,0x805632,0x402518][mod(id,4)];
 const k=step(32,12,abs(M[11])),cap=id%3===0?linen:null;
 const swing=sin(time*2.1+id),phase=.064*swing;
 if(rest){
  // Head is on the raised end, with a slight lift under the knees.
  box(0,.024,0,.927,.048,2.246,linen,3.64);
  box(0,.052,0,.867,.018,2.183,c,3.63);
  for(let j of [-1,1])for(let i of [0,1])box(0,.063,j*(.99-i*.075),.852,.01,.034,linen);
  round(0,.164,-.754,.553,.195,.419,.092,linen,3.63);
  at(0,.411+hit*.092,-.724,-1.192+hit*.368,0,0,()=>guestHead(0,0,skin,hair,null,k));
  at(0,.25,-.303,-1.39,0,0,()=>draw(shirt,0,0,0,.424,.695,.29,linen,3.61));
  round(0,.201,.09,.425,.283,.367,.123,0x203b48,3.62);
  for(let a of signs){
   const knee=[a*.135,.256+(a>0?.123:0),.53];
   rod([a*.102,.203,.16],knee,.182,skin,.79,8);
   beachOval(...knee,.145,.146,.147,skin);
   rod(knee,[a*.157,.129,.969],.141,skin,.672,8);
   beachOval(a*.157,.166,.985,.103,.197,.126,skin);
   guestArm([a*.181,.288,-.511],[a*.319,.167,-.19],[a*.337,.135,.143],linen,skin,k)
  }
  return
 }
 const shorts=[0x213c48,0x9d6543,0x34464a,0x583337][mod(id,4)];
 at(0,.899,0,.024,phase,.031*swing,()=>{
  draw(shirt,0,.284,0,.481,.633,.349,c,3.63);
  if(k>.001&&id%4===0)for(let j=0;j<3;j++)beachOval(0,.343+j*.069,0,.475,.038*k,.341,linen,3.63);
  guestHead(.786,.019,skin,hair,cap,k);
  for(let a of signs){
   const wave=board?0:hit||(a===1&&id%7===0?.64+.061*swing:0);
   const reach=1.21+wave*2.34,angle=reach-.99;
   const elbow=[a*(.265+.031*swing),.495-.337*cos(angle),.053+.337*sin(angle)];
   const hand=board&&a>0?[.48,.126,.165]:[a*.22+phase*.37,elbow[1]-.304*cos(reach-.79),elbow[2]+.304*sin(reach-.79)];
   guestArm([a*.174,.489,0],elbow,hand,c,skin,k)
  }
 });
 draw(shortsWaist,0,.86,0,1,1,1,shorts,3.61);
 for(let a of signs){
  const knee=[a*.132,.461,.049+a*(.081+.051*sin(id))];
  rod([a*.093,.881,0],knee,.202,shorts,.872,9,3.62);
  rod(knee,[a*.169,.077,-a*.082],.159,skin,.58,8);
  guestFoot(a*.169,.003,.043-a*.082,skin)
 }
 if(board)at(.54,1.13,.067,.121,0,-.086,()=>surfboard(0xe35a2c))
}
function cooler(x,z,c){
 round(x,.29,z,.918,.539,.577,.062,c,3.23);
 round(x,.574,z,.952,.119,.611,.039,linen,3.26);
 for(let a of signs)box(x+a*.29,.484,z+.302,.094,.174,.051,ink);
 box(x,.211,z+.311,.314,.091,.038,linen);
 for(const a of signs){
  box(x+a*.299,.532,z-.296,.144,.095,.052,alloy,6.51);
  round(x+a*.466,.394,z,.047,.103,.33,.019,carbon);
  box(x+a*.47,.356,z,.058,.032,.311,linen);
  for(const b of signs)cyl(x+a*.351,.021,z+b*.199,.091,.043,carbon)
 }
}
function beachBall(x,y,z,r){
 // One continuous sphere. Contrast panels follow the meridians.
 draw(sphere,x,y,z,r,r,r,linen,5.82)
}
// Stride phase comes from distance travelled, so a planted foot stays
// put in the sand while the walker changes speed.
function walkingGuest(o,id,c,s){
 const {activity:act}=o,run=act==='run',dog=act==='dog',bag=act==='cooler',board=act==='surf';
 const travel=(s-o.s)*(o.drive?.speed<0?1:-1),stepLength=run?2.48:1.45;
 const cycle=travel/stepLength+id*.341,beat=TAU*cycle;
 const skin=beachSkins[id%6],hair=[0x241c17,0x402518,0x805632,0x3b271d][id%4];
 const k=step(39,12,abs(M[11])),react=crowdReaction(o);
 const bob=(run?.073:.033)*cos(2*beat),y=.902+bob;
 const x=(dog?-.35:bag||board?-.187:0)*(o.drive?.speed<0?-1:1);
 at(x,0,0,0,o.drive?.speed<0?PI:0,0,()=>{
  const shorts=id%2?0x263d4e:0x71372a;
  draw(shortsWaist,0,y-.026,0,1,1,1,shorts,3.61);
  at(0,y,0,run?.196:.043,-.109*sin(beat),.031*cos(beat),()=>{
   draw(shirt,0,.284,0,.47,.628,.341,c,3.63);
   guestHead(.781,.023,skin,hair,run||id%3===0?linen:null,k)
  });
  for(const a of signs){
   const u=mod(cycle+(a<0?.5:0),1),stride=run?.34:.55;
   const back=clamp((u-stride)/(1-stride)),lift=sin(PI*back);
   const ankle=[a*.121,.078+lift*(run?.343:.112),stepLength*(stride*.5-min(u,stride)+stride*ease(back))-.126*lift];
   const hip=[a*.097,y-.028,0],knee=bendJoint(hip,ankle,[0,0,1],.46,.465);
   rod(hip,knee,.208,shorts,.75,9,3.62);rod(knee,ankle,.153,skin,.59,8);
   at(...ankle,.84*lift*(1-back),0,0,()=>guestFoot(0,run?-.051:-.075,.042,run?linen:skin,run));
   const reach=a*cos(beat),wave=a<0?react:0;
   const arm=[a*.211,y+.466,(run?.105:.018)+a*.029*sin(beat)];
   const carry=a>0&&(dog||bag||board);
   const hand=carry?[board?.345:.412,y+(dog?.081:board?.045:-.092),.101+.051*reach]:
     [a*(.293+.216*wave),y+(run?.19-.139*reach:-.11+.091*reach*reach)+wave*.855,(run?.245:.103)-reach*(run?.353:.286)];
   const elbow=bendJoint(arm,hand,[a*.4,-.63,-1],.338,.331);
   guestArm(arm,elbow,hand,c,skin,k);
   if(k>.01)beachOval(...knee,.154*k,.156*k,.158*k,skin);
   if(!carry)continue;
   if(bag)at(...hand,0,half,.056*reach,()=>{
    for(let b of signs)rod([0,0,0],[b*.374,-.321,0],.043,carbon);
    at(0,-.932,0,0,0,0,()=>cooler(0,0,id%2?0x296f8b:vermilion))
   },.724);
   if(board)at(.463,y+.205,.039,-1.426,0,0,()=>{
    at(0,0,0,0,-half,0,()=>surfboard(id%2?0xe36e32:0x118390))
   });
   if(dog)beachDog(hand,travel,id)
  }
 })
}
function beachDog(hand,d,id){
 const fur=[0xb87139,0x51392c,0xd9b078][id%3],beat=TAU*d/.931;
 const x=.923+.059*sin(d*2),y=.413+.027*cos(beat*2),z=.207+.041*cos(beat);
 if(hand){
  const collar=[x,y+.149,z+.26],mid=mixPoint(hand,collar,.5);mid[1]-=.101;
  rod(hand,mid,.019,carbon);rod(mid,collar,.019,carbon)
 }
 at(x,y,z,0,0,0,()=>{
  beachOval(0,0,0,.318,.339,.74,fur);
  rod([0,.013,.144],[0,.212,.328],.27,fur,.8);
  cyl(0,.149,.26,.293,.044,vermilion,1,10);
  beachOval(0,.248,.335,.298,.292,.344,fur);
  beachOval(0,.209,.471,.198,.151,.243,linen);
  beachOval(0,.238,.578,.091,.059,.072,ink);
  const tip=[.15*sin(beat),.218,-.497];
  rod([0,.054,-.273],tip,.121,fur,.72);
  rod(tip,[.219*sin(beat-.39),.345,-.563],.084,linen,.28);
  beachOval(0,.132,.403,.052,.075,.027,0xd09f42,6.51);
  beachOval(0,-.049,.164,.279,.311,.371,linen);
  for(const a of signs){
   beachOval(a*.141,.261,.299,.104,.229,.151,0x4e3429);
   beachOval(a*.077,.288,.474,.037,.043,.031,ink);
   for(const b of signs){
    const t=a*b*cos(beat),z=b*.223;
    const paw=[a*.096,.036-y+.077*max(0,a*b*sin(beat)),z+.151*t];
    const elbow=[a*.103,-.171,z+.069*t-.047*b];
    rod([a*.09,0,z],elbow,.124,fur,.72);rod(elbow,paw,.092,fur,.64);
    beachOval(...elbow,.097,.102,.098,fur);
    beachOval(...paw,.101,.074,.151,linen)
   }
  }
 })
}
function strandObstacle(o,s){
 const j=mod(floor(o.s/3),31),c=resort[j%6];
 if(o.type===0){
  if(o.relax){
   parasol(-.54,-.18,.775,2.111,c,j);
   at(.192,0,0,0,.038,0,()=>beachGuest(j,c,true,false,crowdReaction(o)),.92)
  }else walkingGuest(o,j,c,s)
 }else if(o.type===1){
  cooler(-.247,0,vermilion);beachBall(.57,.347,-.018,.694);
  for(let a of signs)rod([-.247,.654,.026],[a*.301-.247,.654,.026],.043,carbon)
 }else{
  for(let a of signs){
   cyl(a*1.189,1.711,0,.085,3.422,0x6f5032,1,8,3.03);
   box(a*1.189,1.132,0,.165,2.23,.183,0xe38038,3.6);
   rod([a*.372,2.367,.134],[0,2.04,.134],.106,linen,1,8,1.89)
  }
  box(0,2.261,0,2.431,.796,.16,0x17626c,3.62);
  box(0,1.903,0,2.45,.093,.183,0xf8aa3d,1.86);
  for(let a of signs)for(let i=0;i<3;i++)box(a*(.686+i*.191),2.272,.092,.09,.713,.026,linen,3.63)
 }
}
function strandSurface(s,sec){
 box(-4.112,-1.102,0,29.984,2.204,10,0xe2bd87,7.11);
 // A broad stripe of wet sand at the water's edge.
 at(12.826,-.642,0,0,0,-.083,()=>box(0,0,0,4.037,.938,10,0xc49769,7.12));
 for(let a of signs){
  for(let j=-2;j<=2;j++)box(a*LANE*.5,.009,j*2,.085,.017,1.129,0xfff2d2,7.14);
  box(a*4.48,.012,0,.092,.024,10,0xaf6038,7.14);
  cyl(a*4.747,.43,0,.081,.982,0x754526,.86,8,3.03);
  cyl(a*4.747,.759,0,.096,.183,linen,1,8,1.86)
 }
 const close=step(39,12,abs(D-s));
 if(close>0)for(let j=0;j<47;j++){
  const x=(rnd()-.5)*18;
  if(abs(x)<4.61&&abs(x-LANE*Math.round(x/LANE))<1.21)continue;
  const r=close*(.036+.132*rnd());
  draw(pebble,x,.012,rnd()*10-5,r,.46*r,r*1.32,j%2?0xffe2ad:0xb98d5c,7.12)
 }
}
function shoreLaunch(t){
 for(let a of signs){
  const x=a*5.736;
  box(x,.31,0,1.735,1.47,8.92,0x956744,3.02);
  for(let j=-2;j<=2;j++){
   cyl(x+a*.694,1.12,j*2,.231,3.23,0x6a4126,1,10,3.03);
   cyl(x+a*.694,2.425,j*2,.24,.27,linen)
  }
  at(x,2.916,0,.034*sin(4*time),0,.025*sin(time),()=>{
   box(0,.07,0,.116,5.51,.123,carbon);
   for(let j=0;j<6;j++)box(.471*a,2.429-.319*j,.092*sin(j+3*time),.899,.323,.117,j%2?oxide:linen,3.62)
  });
  for(let k=0;k<22;k++){
   let q=mod(k*.671+time*1.21,1),r=.146*(1-q);
   draw(gem,a*(4.32-q*1.81),.04+5.81*q*(1-q),-2.57+sin(k)*4,r,r*2,r,ice,1.86)
  }
 }
}
function lookout(x,z,c){
 at(x,0,z,0,half-.28,0,()=>{
  for(let a of signs)for(let b of signs){
   rod([a*1.347,0,b*1.097],[a*1.144,2.774,b*.971],.196,linen,1,8,3.01);
   box(a*1.633,3.146,b*1.613,.106,.961,.101,linen)
  }
  box(0,2.54,0,3.677,.226,3.524,c,3.02);
  box(0,3.268,-.476,2.826,1.479,1.841,linen,3.02);
  box(0,4.429,-.476,2.762,.983,1.797,0x314951,6.33);
  box(0,5.015,-.356,3.491,.247,2.785,c,3.02);
  for(let i=-3;i<=3;i++)box(.431*i,4.476,.44,.078,1.09,.062,linen);
  for(let j=0;j<8;j++)box(1.46,.289+j*.296,3.271-.211*j,.832,.171,.321,0x976231,3.02);
  for(let a of signs){
   const x=1.46+a*.309;
   girder([x,.022,3.371],[x,2.421,1.564],.124,.153,0x785438,3.03)
  }
  for(let a of signs){
   box(a*1.69,3.56,0,.114,.096,3.391,linen);
   box(a*.879,3.349,.486,.557,.509,.122,c)
  }
  cyl(0,5.937,-.276,.077,1.927,graphite);
  box(.53,6.54,-.276,1.043,.606,.088,0xd65926,3.62)
 })
}
function volley(j,col){
 // Ballistic arcs between the two players. The court stays entirely
 // outside the playable lanes and behind its own pair of boundary posts.
 const cycle=mod(time*.714+j*.416,2),u=1-abs(cycle-1);
 for(let a of signs){
  const hit=step(.37,.04,a<0?u:1-u);
  at(8.29,0,a*3.445,0,a>0?PI:0,0,()=>beachGuest(j+a,col,false,false,hit));
  cyl(8.29+a*2.021,1.205,0,.079,2.41,oxide);
  for(let i=0;i<2;i++)box(8.29+(i?0:a*2.121),.012,a*(i?4.12:0),i?4.39:.067,.026,i?.07:8.33,linen)
 }
 for(let i=0;i<=5;i++)box(8.29,1.412+i*.172,0,4.02,i===5?.082:.026,.025,linen);
 for(let j=-9;j<=9;j++)box(8.29+j*.205,1.861,0,.017,.861,.023,carbon);
 beachBall(8.29,2.127+8.59*u*(1-u),(2*u-1)*3.35,.367)
}
function cabana(x,z,col){
 at(x,0,z,0,half,0,()=>{
  box(0,.14,0,4.35,.28,3.725,0x9a714d,3.02);
  for(let a of signs){
   for(let b of signs)cyl(a*1.942,1.683,b*1.553,.093,3.17,0x885635,1,9,3.03);
   at(a*1.193,3.64,0,0,0,-.316*a,()=>{
    for(let j=-4;j<=4;j++)box(0,0,j*.451,2.499,.127,.449,j%2?col:linen,3.63)
   });
   box(a*1.923,2.129,-.661,.095,2.33,1.615,linen,3.63);
   at(.912*a,.28,.07,0,0,0,()=>beachGuest(a+11,col,true))
  }
 })
}
function strand(s,sec,near){
 const u=sec.u;
 draw(seaSurface[0],18.31,-.714,0,14.81,1.24,10,0x0d8a9f,2.18);
 box(62.107,-.711,0,72.898,1.233,10,0x0d8a9f,2.102);
 if(u%80===35&&sec.end>38)sailboat(27+8*sin(s),-.152,0);
 box(-19.37,1.191,0,7.42,4.78,10,0xb8ab94,6.1);
 box(-15.81,3.712,0,.596,.361,10,limestone,6.1);
 if(u%20===5&&u>10&&sec.end>21){
  const block=floor(u/20)%6;
  const v=[10.41,15.303,6.23,8.154,14.193,9.84][block]+2.01*sin(.019*s);
  if(block===2||block===4)spire(-28.551,0,-4.84,5.942,22.669+6.029*cos(s));
  if(block===5||block===3){
   const wall=block===3?oxide:0x8b9b8c;
   for(let k=-2;k<=2;k++)box(-17.797,3.8+v*.488,-4.841+k*3.87,.419,v*.99,.662,wall,6.2)
  }
  box(-22.6,3.58+v*.5,-4.84,8.36,v,19.525,block%2?limestone:cement,6.1);
  box(-22.6,3.661+v,-4.84,8.72,.217,19.729,limestone,6.1);
  for(const a of signs)box(-23.042,4.091+v,-4.84+a*4,4.146,.741,3.626,0x344751);
  for(let k=0;k<v-2;k+=3.18){
   box(-26.791,5.083+k,-4.841,.085,2.134,18.144,0x354959,1.57);
   for(const a of signs){
    box(-22.3,5.084+k,-4.841+a*9.765,6.061,1.899,.059,0x365369,1.57);
    box(-22.4,5.084+k,-4.841+a*9.793,.176,1.993,.089,limestone,6.1)
   }
   box(-16.832,4.913+k,-4.841,.063,.064,19.301,alloy,6.51);
   for(let j=-5;j<=5;j++)box(-16.832,4.498+k,-4.841+1.889*j,.056,.834,.063,graphite);
   box(-18.395,5.081+k,-4.841,.198,2.169,18.461,0x375c66,6.33);
   box(-17.658,3.933+k,-4.841,1.753,.401,19.302,linen,6.1);
   for(let j=-4;j<=4;j++)box(-18.08,5.182+k,-4.86+1.94*j,.281,2.216,.121,cement,6.1)
  }
  palm(-15.019,.076,0,10.81+rnd()*3.17,1)
 }
 if(u<10||sec.end<10)return;
 const j=floor(u/10),col=resort[j%6],other=resort[(j*5+1)%6];
 if(u%90===45)lookout(-11.33,.083,col);
 else if(j%4===1)cabana(-11.895,.661,col);
 else{
  parasol(-11.83,.09,2.243,3.15,col,j);
  for(let a of signs)at(-11.21+a*1.21,0,.433,0,.27,0,()=>beachGuest(j+3+a,other,true))
 }
 for(let a of signs){
  if(a>0&&j%6===2){volley(j,col);continue}
  const face=a===1?-1.47:1.369;
  if(a<0&&u%90===45)continue;
  if((a<0&&j%5!==0)||(a>0&&j%3!==1)){
   parasol(7.491*a,-1.76,1.586,2.413,a<0?other:col,j*.69);
   at(6.767*a,0,-1.79,0,.132*a,0,()=>beachGuest(j+2,linen,true));
   cooler(a*8.514,-1.298,col)
  }else{
   at(7.181*a,.011,-1.707,0,face,0,()=>beachGuest(j,other,false,true));
   beachBall(a*8.654,.343,-1.638,.686)
  }
  for(let k=0;k<2+mod(j+a,2);k++){
   let phase=sin(time*.79+j*2.82+k);
   const x=(5.976+.997*k)*a+.134*phase,z=2.216+.934*cos(k*2.45+j)+phase*.54;
   at(x,0,z,0,face+(k===0?2.26:0)+.69*sin(j+k*2.19)+phase*.18,0,()=>beachGuest(j*3+k+(a>0?5:0),resort[mod(j+2*k+a,6)]),.814+.082*(k+1))
  }
  if(j%2===0&&j%4!==1)at(a*9.184,0,3.356,0,-face,0,()=>beachGuest(j+7,col));
  if(a>0&&j%2)at(10.329,0,1.362,0,1.33,0,()=>beachGuest(j,other,true),.892)
 }
}
