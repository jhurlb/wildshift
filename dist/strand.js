'use strict';
// Copper Strand. Each stretch of sand has separate space for traffic,
// walking, lounge groups and the hotel terraces above the waterline.
const resort=[0x207482,0xc84728,0xe5a539,0x1d536a,0x9c4532,0x488d7d],linen=0xf5e8cc;
const beachSkins=[0x875137,0xbf8057,0x80482a,0xdfa276,0xb36a40,0x643829];
// Separate silhouette and close detail for the many people on the sand.
const guestRound=refinements((n,p)=>roundedRock(n,0,1,p),3,2);
const shirt=loft([[-.5,.321,.327],[-.428,.404,.426],[-.138,.393,.408],[.224,.491,.48],[.35,.516,.416],[.437,.318,.311],[.5,.173,.236]],12,.013);
const workTape=(()=>{
 const out=[];
 const point=(j,h,v)=>{
  const lo=min(5,floor(h)),a=shirt.grid[lo*12+mod(j,12)],b=shirt.grid[(lo+1)*12+mod(j,12)];
  const c=shirt.grid[lo*12+mod(j+1,12)],d=shirt.grid[(lo+1)*12+mod(j+1,12)];
  const p=a.map((n,i)=>mix(mix(n,b[i],h-lo),mix(c[i],d[i],h-lo),v));
  return [.497*p[0]+.004*p[3],.264+.674*p[1]+.004*p[4],.363*p[2]+.004*p[5]]
 };
 function panel(j,h,v,k,w){
  quad(out,point(j,h,v),point(j,h,w),point(j,k,w),point(j,k,v))
 }
 for(let j=0;j<12;j++)panel(j,1.62,0,1.9,1);
 for(const j of [1,5,7,11])for(let i=1;i<6;i++){
  const from=Math.max(i,1.9);
  panel(j-1,from,.74,i+1,1);panel(j,from,0,i+1,.19)
 }
 return mesh(out)
})();
function beachOval(x,y,z,w,h,d,c,g=0){
 const d0=abs(M[11]+z)/(.553+.447*geomDetail);
 drawLOD(guestRound,step(17,8,d0*.214/max(w,h,d)),x,y,z,w,h,d,c,g)
}
function canopySkin(odd,n,snap){
 const out=[];
 const point=(i,k)=>{
  const angle=(i+(snap?k-k%2:k)/n)*TAU/12;
  return (r,h)=>[r*sin(angle),h,r*cos(angle)]
 };
 for(let i=odd;i<12;i+=2)for(let k=0;k<n;k++){
  const u=point(i,k),v=point(i,k+1);
  const normal=[.41*sin((i+.5)*TAU/12),1,.41*cos((i+.5)*TAU/12)];
  tri(out,u(0,.46),u(.63,.312),v(.63,.312),normal);
  quad(out,u(.63,.312),u(1,.107),v(1,.107),v(.63,.312),normal);
  const edge=j=>.018-.076*sin((snap?j-j%2:j)*PI/n);
  quad(out,u(1,.107),u(1,edge(k)),v(1,edge(k+1)),v(1,.107),[normal[0],.02,normal[2]])
 }
 return out
}
const parasolFabric=[0,1].map(odd=>[
 mesh(canopySkin(odd,2,false)),mesh(canopySkin(odd,4,false),canopySkin(odd,4,true))
]);
function parasol(x,z,r,h,col,angle){
 cyl(x,h*.5,z,.068,h,0xb47c49,1,8,3.02);
 at(x,h-.34*r,z,.053*sin(time*.94+z),angle,.084*sin(angle),()=>{
  const cloth=step(32,16,abs(M[11])-17*geomDetail);
  drawLOD(parasolFabric[0],cloth,0,0,0,r,r,r,col,3.62);
  drawLOD(parasolFabric[1],cloth,0,0,0,r,r,r,linen,3.63);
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
// Brims, liners and the crown are all measured in the animated head
// frame. Under a hat, only the nape and sideburns need a hair mesh.
const tuckedHair=loft([[-.102,0,0,-.093],[-.067,.093,.055,-.086],
 [.015,.135,.112,-.056],[.073,.136,.15,-.018],[.105,.122,.135,-.017],[.122,0]],12,.018);
const crownProfile=[[.061,0],[.062,.158,.177,-.006],[.073,.162,.185,-.008],
 [.099,.157,.184,-.01],[.125,.151,.18,-.012],[.177,.128,.157,-.013],
 [.208,.09,.11,-.015],[.221,.057,.067,-.016],[.226,0,0,-.016]];
const crewCrown=surface(24,crownProfile.length-1,(i,t)=>{
 const [y,w,d=0,z=0]=crownProfile[i],x=w*sin(t),a=cos(t);
 const ridge=step(.131,.204,y)*step(.039,.012,abs(x));
 return [x,y+.011*ridge,z+d*a+.008*a*ridge*step(.226,.172,y)]
});
const crewPeak=loft([[.052,0],[.054,.183,.224,.019],[.067,.185,.226,.019],
 [.079,.173,.198,.003],[.083,.151,.176,-.006],[.084,0]],20,0,.88);
function hardHat(k){
 draw(crewCrown,0,0,0,1,1,1,0xffbc32,4.36);
 draw(crewPeak,0,0,0,1,1,1,0xffab19,4.32);
 if(k>.01){
  for(const a of signs){
   round(a*.159,.085,-.004,.019*k,.036,.089,.006,0xe39624,4.33);
   round(a*.163,.091,-.025,.017*k,.014,.037,.003,0xffedbd,6.21)
  }
  round(0,.064,-.184,.114,.026*k,.016,.006,0x444848,4.12)
 }
}
function guestHead(y,z,skin,hair,cap,k,crew=false,neck=true){
 if(neck)rod([0,y-.29,z],[0,y-.09,z],.134,skin,1,7);
 if(k>.001||cap||crew){
  draw(guestFace,0,y,z,1,1,1,skin);
  draw(crew||cap?tuckedHair:guestHair,0,y,z,1,1,1,hair,3.63)
 }else{
  draw(guestRound[0],0,y,z+.009,.292,.365,.337,skin);
  draw(guestRound[0],0,y+.096,z-.046,.304,.221,.349,hair,3.63)
 }
 if(crew)at(0,y,z,0,0,0,()=>hardHat(k));
 else if(cap){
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
  beachOval(hand[0]-.035*k*Math.sign(hand[0]),hand[1],hand[2]+.026*k,.047*k,.075*k,.055*k,skin);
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
// Keep the stance and the towel layout through every level of detail.
// Only people stopped on the beach share these lower limbs. Walkers
// and runners still articulate both legs independently.
const beachPose=(()=>{
 const thighs=[],shins=[],soles=[],rest=[],feet=[],knees=[];
 for(const a of signs){
  const foot=[a*.164,.083,-a*.079],hip=[a*.102,.892,0];
  const knee=bendJoint(hip,foot,[0,0,1],.411,.413);
  thighs.push([hip,knee,.199,.827,8]);shins.push([knee,foot,.156,.619,7]);
  knees.push(knee);feet.push(foot);
  soles.push([[foot[0],.074,foot[2]-.066],[foot[0],.063,foot[2]+.177],.129,.882,6]);
  const raised=[a*.135,.256+(a>0?.123:0),.53];
  rest.push([[a*.102,.203,.16],raised,.182,.79,8],[raised,[a*.157,.129,.969],.141,.672,8])
 }
 // Match the standing arm pose where the close animation eases in.
 const arms=[0,1,2].map(kind=>{
  const ribs=[];
  for(const a of signs){
   const reach=1.21+(kind===1&&a>0?.64*2.34:0);
   const elbow=[a*.265,1.394-.337*cos(reach-.99),.053+.337*sin(reach-.99)];
   const hand=kind===2&&a>0?[.48,1.025,.165]:
    [a*.22,elbow[1]-.304*cos(reach-.79),elbow[2]+.304*sin(reach-.79)];
   ribs.push([[a*.174,1.388,0],elbow,.154,.76,5],[elbow,hand,.115,.69,5])
  }
  return fixedRods(ribs)
 });
 return {thighs:fixedRods(thighs),shins:fixedRods(shins),legs:fixedRods(shins.concat(soles)),
  rest:fixedRods(rest),feet,knees,arms}
})();
const farBeachBody=loft([[-.03,.17,.128],[.365,.222,.146],[.51,.217,.127],[.613,.081,.078]],7);
function beachGroupSilhouette(id,c,rest,board,hit,skin,hair,pants){
 if(rest){
  box(0,.027,0,.927,.054,2.246,c,3.63);
  box(0,.166,-.754,.548,.2,.416,linen,3.63);
  draw(guestRound[0],0,.41,-.719,.308,.347,.372,skin);
  draw(guestRound[0],0,.408,-.824,.304,.285,.261,hair,3.63);
  box(0,.252,-.31,.424,.283,.695,linen,3.61);
  box(0,.201,.09,.425,.283,.367,0x203b48,3.62);
  draw(beachPose.rest,0,0,0,1,1,1,skin)
 }else{
  draw(farBeachBody,0,.886,0,1,1,1,c,3.63);
  draw(guestRound[0],0,1.685,.047,.292,.365,.337,skin);
  draw(guestRound[0],0,1.781,-.008,.304,.221,.349,hair,3.63);
  if(id%3===0)cyl(0,1.811,.038,.43,.099,linen,.72,8,3.62);
  draw(beachPose.thighs,0,0,0,1,1,1,pants,3.62);
  draw(beachPose.legs,0,0,0,1,1,1,skin);
  if(hit){
   const a=1.21+hit*2.34-.86;
   for(const side of signs)rod([.194*side,1.378,0],[side*.259,1.379-.617*cos(a),.041+.619*sin(a)],.143,skin,.683,5)
  }else draw(beachPose.arms[board?2:id%7===0?1:0],0,0,0,1,1,1,skin);
  if(board)at(.488,1.13,.067,.121,0,-.086,()=>draw(longboard,0,0,0,1,1,1,0xe35a2c,3.14))
 }
}
function beachGuest(id,c,rest=false,board=false,hit=0,actor=false){
 let depth=abs(M[11])/(.567+.433*geomDetail);
 // Keep off-screen bystanders as complete shadow casters, but omit
 // facial and finger animation once well outside the widest fringe.
 if(!actor&&depth<37&&M[11]>-20){
  const tan=Math.tan(cam.fov*.5)*W/H;
  const gap=abs(M[3]-cam.x)+(M[11]-cam.z)*tan;
  if(gap>5+2*tan)depth+=38*step(5,7,gap-2*tan)
 }
 const skin=beachSkins[mod(id,6)],hair=[0x241c17,0x3b271d,0x805632,0x402518][mod(id,4)];
 const shorts=[0x213c48,0x9d6543,0x34464a,0x583337][mod(id,4)];
 if(!actor&&depth>37)return beachGroupSilhouette(id,c,rest,board,hit,skin,hair,shorts);
 const k=step(24,12,depth),cap=id%3===0?linen:null;
 const swing=sin(time*2.1+id)*(actor?1:step(37,26,depth)),phase=.064*swing;
 if(rest){
  // Head is on the raised end, with a slight lift under the knees.
  box(0,.024,0,.927,.048,2.246,linen,3.64);
  box(0,.052,0,.867,.018,2.183,c,3.63);
  for(let j of [-1,1])for(let i of [0,1])box(0,.063,j*(.99-i*.075),.852,.01,.034,linen);
  round(0,.164,-.754,.553,.195,.419,.092,linen,3.63);
  at(0,.411+hit*.092,-.724,-1.192+hit*.368,0,0,()=>guestHead(0,0,skin,hair,null,k));
  at(0,.25,-.303,-1.39,0,0,()=>draw(shirt,0,0,0,.424,.695,.29,linen,3.61));
  round(0,.201,.09,.425,.283,.367,.123,0x203b48,3.62);
  draw(beachPose.rest,0,0,0,1,1,1,skin);
  for(let a of signs){
   const knee=[a*.135,.256+(a>0?.123:0),.53];
   beachOval(...knee,.145,.146,.147,skin);
   beachOval(a*.157,.166,.985,.103,.197,.126,skin);
   guestArm([a*.181,.288,-.511],[a*.319,.167,-.19],[a*.337,.135,.143],linen,skin,k)
  }
  return
 }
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
 draw(beachPose.thighs,0,0,0,1,1,1,shorts,3.62);
 draw(beachPose.shins,0,0,0,1,1,1,skin);
 if(k)for(const knee of beachPose.knees)beachOval(...knee,.151*k,.164*k,.155*k,skin);
 for(const foot of beachPose.feet)guestFoot(foot[0],.008,foot[2]+.047,skin);
 if(board)at(.488,1.13,.067,.121,0,-.086,()=>surfboard(0xe35a2c))
}
function cooler(x,z,c){
 const t=step(27,14,abs(M[11]+z)-9*geomDetail);
 if(!t){
  box(x,.29,z,.918,.539,.577,c,3.23);
  box(x,.574,z,.952,.119,.611,linen,3.26);
  return
 }
 round(x,.29,z,.918,.539,.577,.062*t,c,3.23);
 round(x,.574,z,.952,.119,.611,.039*t,linen,3.26);
 const prior=occlusion;occlusion=1-(1-prior)*t;
 for(let a of signs)box(x+a*.29,.484,z+.302,.094,.174,.051,ink);
 box(x,.211,z+.311,.314,.091,.038,linen);
 for(const a of signs){
  box(x+a*.299,.532,z-.296,.144,.095,.052,alloy,6.51);
  round(x+a*.466,.394,z,.047,.103,.33,.019,carbon);
  box(x+a*.47,.356,z,.058,.032,.311,linen);
  for(const b of signs)cyl(x+a*.351,.021,z+b*.199,.091,.043,carbon)
 }
 occlusion=prior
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
   at(...ankle,.84*lift*(1-back),0,0,()=>guestFoot(0,run?-.047:-.07,.042,run?linen:skin,run));
   const reach=a*cos(beat),wave=a<0?react:0;
   const arm=[a*.211,y+.466,(run?.105:.018)+a*.029*sin(beat)];
   const carry=a>0&&(dog||bag||board);
   const hand=carry?[board?.413:bag?.497:.412,y+(dog?.081:board?.045:-.092),.101+.051*reach]:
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
   at(.192,0,0,0,.038,0,()=>beachGuest(j,c,true,false,crowdReaction(o),true),.92)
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
function wetShore(){
 // A broad stripe of wet sand at the water's edge.
 at(12.826,-.642,0,0,0,-.083,()=>box(0,0,0,4.037,.938,10,0xc49769,7.12));
}
function strandSurface(s,sec){
 box(-4.112,-1.102,0,29.984,2.204,10,0xe2bd87,7.11);
 if(!stageAt(s))wetShore();
 draw(strandDashes,0,.009,0,1,1,1,0xfff2d2,7.14);
 for(let a of signs){
  box(a*4.48,.012,0,.092,.024,10,0xaf6038,7.14);
  cyl(a*4.747,.43,0,.081,.982,0x754526,.86,8,3.03);
  cyl(a*4.747,.759,0,.096,.183,linen,1,8,1.86)
 }
 const close=step(39,12,abs(D-s)/(.51+.49*geomDetail));
 if(close>0)for(let j=0;j<47;j++){
  const x=(rnd()-.5)*18;
  if(abs(x)<4.61&&abs(x-LANE*Math.round(x/LANE))<1.21)continue;
  const r=close*(.036+.132*rnd());
  draw(pebble,x,.073*r,rnd()*10-5,r,.46*r,r*1.32,j%2?0xffe2ad:0xb98d5c,7.12)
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
  for(let a of signs)girder([a*1.31,.26,1.081],[-a*1.181,2.451,.988],.086,.118,0x976231,3.02);
  box(0,3.268,-.476,2.826,1.479,1.841,linen,3.02);
  box(0,4.429,-.476,2.762,.983,1.797,0x314951,6.33);
  box(0,5.015,-.356,3.491,.247,2.785,c,3.02);
  for(let i=-3;i<=3;i++)box(.431*i,4.476,.44,.078,1.09,.062,linen);
  for(let j=0;j<8;j++)box(1.46,.289+j*.296,3.271-.211*j,.832,.171,.321,0x976231,3.02);
  girder([1.859,.862,3.334],[1.859,3.381,1.544],.074,.074,linen,3.02);
  for(let k=0;k<3;k++)cyl(1.859,.588+1.147*k,3.179-.806*k,.067,1.164,linen,1,7,3.02);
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
   for(let b of signs)cyl(a*1.942,1.809,b*1.553,.107,3.37,0x885635,1,9,3.03);
   box(a*1.952,3.31,0,.157,.172,3.958,0x795331,3.02);
   for(let b of signs)girder([a*1.947,2.594,b*1.56],[a*1.323,3.524,b*1.56],.073,.121,0x805838,3.02);
   at(a*1.193,3.64,0,0,0,-.316*a,()=>{
    for(let j=-4;j<=4;j++)box(0,0,j*.451,2.499,.127,.449,j%2?col:linen,3.63)
   });
   box(a*1.923,2.129,-.661,.095,2.33,1.615,linen,3.63);
   at(.912*a,.28,.07,0,0,0,()=>beachGuest(a+11,col,true))
  }
 })
}
// Recess the ground floor behind the line of arches. The promenade has
// a continuous parapet with openings at each accessible stair landing.
function strandArcade(s,i,stairs){
 box(-24.76,.591,0,18.2,5.98,10,0xb8ab94,6.1);
 box(-15.608,3.491,0,.768,.238,10,limestone,6.1);
 at(-15.481,0,0,0,half,0,()=>{
  draw(viaduct,0,1.286,0,3.479,1.629,.381,limestone,6.1);
  for(let a of signs){
   box(4.215*a,1.571,0,1.512,3.726,.438,cement,6.1);
   box(3.712*a,1.421,.247,.423,3.199,.17,0xc69c72,6.1);
   box(3.714*a,.361,.32,.547,.774,.176,0xae7149,6.1);
   box(1.824*a,1.124,-.142,2.197,1.979,.163,0x304957,1.57);
   box(.473*a,1.218,-.136,.869,2.261,.151,0x35565c,6.33);
   box(.074*a,1.193,-.041,.033,.677,.083,alloy,6.51);
   box(2.661*a,1.064,.074,.111,2.134,.272,0x674532,3.02)
  }
  box(0,2.471,-.114,3.541,.144,.099,0xb3ad97,6.1);
  box(0,.049,.189,2.047,.113,.666,limestone,6.1)
 });
 if(stairs){
  box(-14.774,3.444,-4.173,2.755,.331,1.656,limestone,6.1);
  for(let j=0;j<18;j++){
   const y=(j+1)*3.6/18;
   box(-14.58,y*.5,4.53-j*.448,1.967,y,.448,0xac9471,6.1);
   box(-14.58,y-.017,4.731-j*.448,2.011,.067,.081,limestone,6.1)
  }
  for(let a of signs){
   const x=-14.584+a*.907;
   rod([x,1.061,4.532],[x,4.464,-3.086],.077,alloy,1,7,6.52);
   for(let j=0;j<=17;j+=j===15?2:3)cyl(x,.623+j*.2,4.53-j*.448,.067,.967,graphite,1,6,6.29)
  }
 }
 const len=stairs?8.041:10,mid=5-len*.5;
 for(let j=-2;j<=2;j++)box(-15.604,4.026,mid+j*len/5,.085,.954,.09,graphite,6.29);
 box(-15.604,4.481,mid,.127,.09,len,alloy,6.52);
 if(!stairs){
  box(-15.693,3.823,0,.614,.539,9.721,0x9e7548,6.18);
  for(let j=-2;j<=2;j++){
   draw(softPuff,-15.472,4.068,j*1.866,1.136,.731+.241*sin(i+j),2.063,0x3e672e,3.51);
  }
 }
}
function strandHotel(s,sec){
 const block=floor(sec.u/20)%6,rooms=2+(block%4),wall=block%2?limestone:cement;
 const z=-5,facade=block%3===1?0x934227:0x446066;
 if(block===2||block===4)spire(-30.494,3.493,z,6.473,21.234+4.597*cos(s));
 const h=rooms*3.104+.21;
 box(-22.663,3.546+h*.5,z,8.411,h,19.621,wall,6.1);
 box(-22.663,3.596+h,z,8.701,.267,19.793,limestone,6.1);
 for(const a of signs)box(-23.042,4.091+h,z+a*4,4.146,.778,3.626,0x344751,6.29);
 for(let i=0;i<rooms;i++){
  const y=3.63+i*3.104;
  box(-26.876,y+1.581,z,.085,2.134,18.144,0x354959,1.57);
  for(const a of signs){
   box(-22.3,y+1.511,z+a*9.835,6.061,1.899,.064,0x365369,1.57);
   box(-22.4,y+1.513,z+a*9.879,.176,2.107,.074,limestone,6.1)
  }
  box(-16.588,y+1.089,z,.093,.074,19.34,alloy,6.51);
  draw(resortRails,-16.592,y+.697,z,1,1,1,graphite,6.29);
  box(-18.398,y+1.618,z,.197,2.266,18.471,0x375c66,1.57);
  box(-17.489,y+.127,z,2.226,.351,19.413,linen,6.1);
  draw(resortMullions,-18.271,y+1.493,z,1,1,1,wall,6.1)
 }
 for(let k=-2;k<=2;k++){
  box(-17.797,3.58+h*.5,z+k*3.87,.419,h+.116,.521,facade,6.18);
  if(k%2===0)box(-17.766,3.665+h,z+k*3.87,.756,.294,1.211,wall,6.1)
 }
 box(-17.53,3.681+h,z,2.738,.252,19.691,wall,6.1)
}
// The remains of an old bathing pavilion mark several headlands. Keep
// the outermost boats on the shoreward side of the stone foundations.
function swimmingPavilion(s){
 at(44.465,0,0,0,half+.253,0,()=>{
  draw(viaduct,0,2.671,0,11.62,8.414,3.476,limestone,6.1);
  const roof=2.671+8.414*1.29;
  box(0,roof+.092,0,27.432,.412,3.976,cement,6.1);
  box(0,roof-.086,-1.787,27.416,.531,.194,0x905234,6.18);
  for(let a of signs){
   const x=13.636*a;
   box(x,4.51,0,4.074,18.429,4.333,limestone,6.1);
   spire(x,10.823,0,4.661,9.872);
   box(x,1.34,0,4.802,1.618,5.072,cement,6.1);
   for(let j=-1;j<=1;j++)
    box(x+.853*j,7.786,-2.178,.283,11.531,.359,0x986b4a,6.18);
   draw(crag[1],x,-1.177,0,9.594,5.028,10.476,0x827565,3.45)
  }
 })
}
function strandWater(s,sec){
 draw(seaSurface[0],18.31,-.714,0,14.81,1.24,10,0x0d8a9f,2.18);
 box(62.107,-.722,0,72.898,1.233,10,0x0d8a9f,2.102);
 if(sec.u%80===35&&sec.end>38)sailboat(25.3+5.849*sin(s),-.152,0);
 if(sec.u%370===165&&sec.end>51)swimmingPavilion(s)
}
function shoreSwimmers(s,i){
 const amount=step(71,51,s-D)*step(-13,-8,s-D);
 if(!amount)return;
 const fade=occlusion;occlusion=1-(1-fade)*amount;
 for(let j=0;j<3;j++){
  const phase=time*1.7+i+j*2.43,x=14.12+j*1.71+.468*sin(phase*.61),z=-2.77+j*2.683;
  const skin=beachSkins[mod(i+j,6)],c=resort[mod(5*i+j,6)];
  const y=-.102+.058*sin(.59*(z-s)+1.44*time+1.58*(x-11.88));
  at(x,y,z,0,-half+.583*sin(i+j),.067*sin(phase),()=>{
   draw(shirt,0,-.073,0,.46,.645,.374,c,3.63);
   guestHead(.341,.026,skin,0x35251b,j===1?linen:null,0);
   for(let a of signs){
    const elbow=[.46*a,.041+.045*sin(phase),.084];
    const hand=[.751*a,.064*sin(phase),.136*sin(.773*phase+a)];
    guestArm([.193*a,.121,.018],elbow,hand,c,skin,0)
   }
  })
 }
 occlusion=fade
}
function rentalRack(i){
 at(-11.368,0,-.27,0,half+.116,0,()=>{
  for(let a of signs){
   box(a*1.828,.852,0,.143,1.807,.164,0x7f4d2b,3.03);
   box(a*1.828,.079,0,.186,.181,1.471,0x865436,3.03);
   box(0,1.475,.182*a,3.744,.152,.196,0x906348,3.03)
  }
  for(let j=-2;j<=2;j++)at(.684*j,1.123,.016,-.057,0,0,()=>surfboard(resort[mod(i+j,6)]))
 })
}
function strandGuests(s,sec,stairs){
 const u=sec.u,j=floor(u/10),col=resort[j%6],other=resort[mod(j*5+1,6)];
 const station=u%90===45;
 if(station)lookout(-11.33,.083,col);
 else if(stairs)rentalRack(j);
 else if(j%4===1)cabana(-11.895,.661,col);
 else{
  parasol(-11.338,.09,2.243,3.15,col,j);
  for(let a of signs)at(-11.21+a*1.21,0,.433,0,.27,0,()=>beachGuest(j+3+a,other,true))
 }
 for(let a of signs){
  if(a>0&&j%6===2){volley(j,col);continue}
  if(a<0&&station)continue;
  const face=a===1?-1.47:1.369;
  if((a<0&&j%5!==0)||(a>0&&j%3!==1)){
   const hue=resort[mod(j*7+(a<0?2:floor(j/5)),6)];
   parasol(7.491*a,-1.76,1.586,2.413,hue,j*.69);
   at(6.767*a,0,-1.79,0,.132*a,0,()=>beachGuest(j+2,linen,true));
   cooler(a*8.514,-1.298,col)
  }else{
   at(7.181*a,.006,-1.707,0,face,0,()=>beachGuest(j,other,false,true));
   beachBall(a*8.654,.343,-1.638,.686)
  }
  for(let k=0;k<2+mod(j+a,2);k++){
   const phase=sin(time*.79+j*2.82+k);
   const x=(5.851+1.137*k)*a+.051*phase,z=2.216+.839*cos(k*2.45+j)+phase*.419;
   at(x,0,z,0,face+(k===0?2.26:0)+.69*sin(j+k*2.19)+phase*.18,0,
    ()=>beachGuest(j*3+k+(a>0?5:0),resort[mod(j+2*k+a,6)]),.814+.082*(k+1))
  }
  if(a>0&&j%2)at(9.711,0,1.814,0,1.07,0,()=>beachGuest(j,other,true),.841);
  if(j%2===0&&j%4!==1)at(a*9.184,0,3.356,0,-face,0,()=>beachGuest(j+7,col))
 }
}
const resortBays=sceneryBays();
function resortFront(s,sec,i,stairs){
 const {u,end}=sec;
 resortBays(s,stairs,()=>{
  strandArcade(s,i,stairs);
  if(u%20===5&&u>10&&end>20)strandHotel(s,sec)
 });
 const bloom=stairs?0:step(62,43,s-D);
 if(bloom)for(let j=-2;j<=2;j++)for(let k=0;k<3;k++)
  draw(pebble,-14.976,3.923+.203*sin(j+k+s),j*1.866+(k-1)*.517,
   .39*bloom,.434*bloom,.69*bloom,i%2?0xc23653:0xec8a58,3.63);
}
function strand(s,sec,near){
 if(s-D< -16)return;
 const {u,end}=sec,i=floor(u/10),stairs=i%8===7&&u%90!==45&&end>24;
 strandWater(s,sec);
 resortFront(s,sec,i,stairs);
 if(!stairs&&u%90!==45&&u%20===5&&u>10&&end>19)palm(-14.128,0,3.411,7.41+rnd()*1.327,2.288);
 if(u<10||end<10)return;
 if(i%8===6)shoreSwimmers(s,i);
 strandGuests(s,sec,stairs)
}
// Green Cut. Build the slopes once. Both ends share the exact elevation
// of the adjoining sand, and the water and terraces stay at sea level.
const cutProfile=[4.49,5.321,6.03,7.295,8.44,9.362,10.81,11.381];
const duneFaces=[-.027,.084,.475,1,.936,.679,.481,-.183];
function strandBank(a,n){
 const out=[],rows=[];
 function vertex(k,j){
  const x=cutProfile[k],z=-5+2*j,d=n*10+5-z;
  const r=step(0,74,d),wave=sin(j*PI*.2);
  const crest=n<=8?.076:[.268,-.881,.571,-.413][n-9];
  const base=-1.8*r,shelf=1.479+wave*(crest+.193*sin(k*.91+j*.6+n*1.8));
  let h=mix(base,shelf*r,duneFaces[k]);
  if(k===7)h=-.173;
  if(k===0)h=base-.08;
  return [a*(x+.291*wave*cos(k*1.83+j*.72+n)*sin(PI*k/7)),h,z]
 }
 for(let j=0;j<=5;j++)rows.push(cutProfile.map((x,k)=>vertex(k,j)));
 for(let j=0;j<5;j++)for(let k=0;k<7;k++){
  const u=rows[j][k],v=rows[j][k+1],w=rows[j+1][k],q=rows[j+1][k+1];
  if(a===1)quad(out,u,w,q,v);else quad(out,u,v,q,w)
 }
 return {face:mesh(out),rows}
}
const duneBanks=signs.map(a=>Array.from({length:13},(_,n)=>strandBank(a,n)));
// A rosette of folded succulent leaves, with wider older foliage outside.
const agave=(()=>{
 const data=[];
 for(let i=0;i<19;i++){
  const q=i/19,theta=i*2.401,r=.149+.572*q;
  const x=cos(theta),z=sin(theta),y=.956-.592*q+.077*sin(i);
  const ankle=[.053*x,-.049,.053*z],tip=[r*x,y,r*z];
  const mid=[r*x*.415,y*.636,r*z*.415];
  for(const a of signs){
   const b=[mid[0]-a*z*.102,mid[1]-.061,mid[2]+a*x*.102];
   const normal=[-.63*x-a*z*.514,.611+.357*q,-.63*z+a*x*.514];
   quad(data,ankle,b,tip,mid,normal)
  }
 }
 return mesh(data)
})();
function duneFlora(bank,a,i,dir,lush){
 // Anchor each plant to a point along one of the actual mesh edges.
 const root=(k,j,t)=>{
  const p=bank.rows[j][k],q=bank.rows[j+1][k];
  return [mix(p[0],q[0],t),mix(p[1],q[1],t),dir*mix(p[2],q[2],t)]
 };
 if(lush){
  const [x,y,z]=root(3,1+mod(i+a,3),.19+.592*rnd());
  palm(x,y-.141,z,6.291+3.617*rnd(),-a*(.253+.917*rnd()))
 }
 for(let k=0;k<5;k++){
  const n=mod(i*3+a+k,4);
  if(n%3===0){
   const [x,y,z]=root(1,k,.12+.736*rnd()),w=.612+.831*rnd();
   boulder(x,y-.097,z,w,.558+.442*rnd(),1.231+.713*rnd(),k%2?0xcca578:0xba9262)
  }
  const [x,y,z]=root(n%2===1&&lush?3:2,k,.18+.622*rnd());
  const r=.72+.733*rnd(),col=n===2?0x437151:0x5f824a;
  const spacing=abs(M[11]+z);
  at(x,y-.067,z,0,i+.769*k,a*.463,()=>draw(agave,0,0,0,r,r,r,col,3.52));
  if(n===1&&spacing<64){
   const top=[x-.194*a,y+1.361*r,z+.183];
   rod([x,y,z],top,.047,0x6c812f,.771,5,3.55);
   for(let j=0;j<3;j++)draw(pebble,top[0]+.068*sin(j*3),top[1]-.129*j,top[2],.207,.324,.19,j?0xe47634:0xddad49,3.63)
  }
  if(lush||k===1){
   const [x,y,z]=root(4,k,rnd());
   const w=1.498+rnd();
   draw(agave,x,y-.086,z,w,w*.812,w,k%2?0x487437:0x547e36,3.52);
   draw(shrub,x,y+.173,z,w*1.36,w*.681,w*1.191,k%3?0x71903f:0x387143,3.55)
  }
 }
}
// The timber crossings span the whole riding corridor. Their stairways
// turn along the dune crest before meeting the paths below.
function strandCrossing(i){
 const deck=4.71,wood=0x825033;
 box(0,deck-.193,0,16.674,.383,2.248,wood,3.02);
 for(let a of signs){
  const z=a*.973;
  box(0,deck-.389,z,16.744,.323,.212,0x623c28,3.02);
  for(let b of signs){
   for(let x of [5.631,8.119])cyl(b*x,1.312,z,.27,6.693,wood,1,10,3.03);
   girder([b*5.632,3.02,z],[b*3.99,deck-.289,z],.218,.199,0x915d3d,3.03)
  }
  const span=a>0?6.481:8.195;
  for(let j=-6;j<=6;j++)box(j*span/6,deck+.462,z,.091,1.121,.098,wood,3.02);
  for(let y of [.413,.973])box(0,deck+y,z,2*span+.102,.121,.134,y>.6?linen:wood,3.02);
  const x=7.338*a;
  box(8.195*a,deck+.973,0,.138,.132,2.093,linen,3.02);
  box(8.195*a,deck+.443,.973,.103,1.119,.097,wood,3.02);
  for(let j=0;j<16;j++)box(x,deck-.266-.2*j,1.232+j*.236,1.742,.134,.252,0xb17b4a,3.02);
  for(let b of signs){
   const edge=x+.857*b;
   girder([edge,deck-.188,1.046],[edge,1.149,4.868],.137,.253,wood,3.02);
   girder([edge,deck+.973,1.019],[edge,2.471,4.816],.118,.129,linen,3.02);
   for(let j=1;j<=4;j++)cyl(edge,deck+.211-.8*j,1.047+j*.946,.098,1.516,wood,1,7,3.02)
  }
  at(a*2.812,deck,.389,0,-a*.384,0,()=>beachGuest(1+mod(i+a,6),resort[mod(i+2*a,6)]))
 }
}
function duneTrack(s,sec){
 if(s-D< -16)return;
 const {u,end}=sec,i=floor(u/10),f=stageAt(s),start=s-f.from,finish=f.to-s;
 const length=min(start,finish);
 const bridge=start%190===135&&length>88;
 const save=M;M=identity;
 at(0,height(s)-branchHeight(s,sec)-trackY,D-s,0,0,0,()=>{
  strandWater(s,sec);
  wetShore();
  box(-13.275,-1.178,0,7.72,2.321,10,0xe2bd87,7.11);
  resortFront(s,sec,i,false);
  if(bridge)strandCrossing(i);
  if(i%11===5)shoreSwimmers(s,i);
  for(let j=0;j<2;j++){
   const a=signs[j];
   const lush=(i+3*j)%5!==1;
   const variant=bridge?8:9+(lush?mod(i+j,3):3);
   const bank=duneBanks[j][length<80?floor(length/10):variant],dir=start>finish?-1:1;
   draw(bank.face,0,0,0,1,1,dir,0xe2bd87,7.11);
   if(!bridge&&length>19)duneFlora(bank,a,i,dir,lush&&length>35)
  }
 });
 M=save
}
