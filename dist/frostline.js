'use strict';
// Sculpt the snow from nested grids. The middle and top lumps are packed
// down slightly where they meet, so the head sits inside the wool scarf.
const packedSnow=refinements((n,parent)=>roundedRock(n,.011,.96,parent),5);
const snowHat=loft([[-.056,.4],[.05,.446],[.141,.436],[.23,.388],[.308,.312],[.376,.225],[.407,.014]],32,.017);
const snowWrap=loft([[-.107,.281],[-.106,.441],[-.062,.467],[.028,.465],[.103,.429],[.112,.266]],26,.011);
function snowman(variant=0){
 const [wool,stripe]=[[0xb32615,0xffce58],[0x087477,0xffd797],[0x232f53,0xfa6429],[0xda4c15,0xffefd2]][variant%4];
 const lean=variant%2?1:-1,coal=0x232029,wood=0x62402b;
 const detail=geomLevel(abs(M[11]),8,26,69);
 function pack(x,y,z,w,h,d,color=0xedf6ff){drawLOD(packedSnow,detail,x,y,z,w,h,d,color,2.69)}
 pack(0,.513,0,1.54,1.42,1.4,0xd6e9fe);
 modelPart(1);
 pack(.021*lean,1.438,0,1.195,1.18,1.16);
 modelPart(2);
 pack(0,2.29,.018,.977,.971,.96,0xf3faff);
 modelPart(1);
 for(let j=0;j<3;j++){
  const h=.222*(j-1);
  draw(rock,.053*lean,1.438+h,.573*sqrt(1-(h/.59)**2),.122,.126,.105,coal,3.24)
 }
 for(const a of signs){
  modelPart(1);
  const joint=[a*.83,1.63,.04],fork=[a*1.035,1.846,a*.081];
  rod([a*.41,1.48,0],joint,.106,wood,.74,8,3.03);
  rod(joint,fork,.081,wood,.71,8,3.03);
  rod(fork,[a*1.138,2.121,a*.113],.059,wood,.56,7,3.03);
  rod(fork,[a*1.286,1.926,a*.055],.048,wood,.64,7,3.03);
  rod(joint,[a*.829,1.877,.044],.054,wood,.52,7,3.03);
  modelPart(2);
  ball(a*.165,2.363,.462,.117,.135,.091,coal,3.18);
  ball(a*.165-.017,2.384,.503,.026,.026,.014,cream)
 }
 // A crooked carrot and a crescent of embedded charcoal chips.
 rod([0,2.268,.438],[.077*lean,2.29,.914],.175,0xff6721,.063,14,3.02);
 for(let j=-2;j<=2;j++){
  const x=j*.094,y=-.154+.017*j*j;
  draw(rock,x,2.29+y,.012+sqrt(.234-x*x-y*y),.073,.079,.071,coal,3.23)
 }
 modelPart(1);
 at(0,1.923,.012,0,0,.075*lean,()=>{
  draw(snowWrap,0,0,0,1,1,1,wool,3.65);
  draw(snowWrap,0,.023,0,1.018,.155,1.018,stripe,3.65)
 });
 at(.295*lean,1.897,.353,-.341,0,.29*lean,()=>{
  // The tail follows the curved chest, with loose wool tassels.
  const knot=[0,0,0],fold=[0,-.251,.035],tail=[.045*lean,-.622,-.041];
  beam(knot,fold,.211,wool,form.jacket,.116,3.64);
  beam(fold,tail,.218,wool,form.jacket,.118,3.64);
  ball(0,-.242,.033,.208,.097,.106,wool,3.64);
  ball(0,.018,-.018,.295,.216,.226,wool,3.64);
  for(let j=-2;j<=2;j++){
   const x=tail[0]+j*.035;
   rod([x,-.58,-.037],[x+.039*lean,-.728+.023*cos(j),-.055],.026,j%2?stripe:wool,.76,6,3.64)
  }
 });
 modelPart(3);
 at(0,2.552,.017,0,0,-.136*lean,()=>{
  draw(snowHat,0,0,0,1,1,1,wool,3.65);
  draw(snowWrap,0,.008,0,1.038,.87,1.038,wool,3.65);
  draw(snowWrap,0,.024,0,1.049,.225,1.049,stripe,3.66);
  pack(.026*lean,.441,0,.247,.229,.251,stripe)
 })
}

// The visitor stands halfway between rows on an open patch of snow.
// Pick once during generation. Scenery, animation and sound share this mark.
function chooseYeti(sec,plan){
 const options=[],reserve=[];
 for(let j=2;j<plan.rows.length-1;j++){
  const prev=plan.rows[j],s=(prev.s+plan.rows[j+1].s)*.5,u=s-sec.start;
  if(u<.106*sec.len||s>(plan.event[0]?.s??sec.finish)-4.11*speedAt(s))continue;
  if(abs(mod(u-62+48,96)-48)<13)continue;
  if([plan.gate,plan.mid,plan.skill].some(q=>abs(s-q.s)<speedAt(s)*1.22))continue;
  const lodge=lodgeSite(sec,u);
  for(const side of signs){
   if(lodge?.side===side&&abs(lodge.delta)<21)continue;
   const blocked=hazards.some(h=>h.s===prev.s&&h.l===side);
   (blocked?reserve:options).push({s,side})
  }
 }
 const sites=options.length?options:reserve;
 const spot=sites[floor(Math.random()*sites.length)];
 if(spot)return {...spot,at:timeAt(spot.s),x:spot.side*6.69}
}
function yetiClearing(sec,s,side,approach=10){
 const visitor=line?.forks.get(sec.start)?.yeti;
 return visitor?.side===side&&visitor.s-s<approach&&s-visitor.s<10||slideClearing(sec,s,side,4)
}
// Shaggy upper coat with long, swept locks overlapping the shoulders.
const yetiCoat=loft([[-.17,.13],[0,.54,.44],[.23,.606,.485],[.65,.774,.546],[1.05,.984,.638],
 [1.37,1.083,.653,-.056],[1.551,.906,.625,-.121],[1.748,.623,.464,-.119],[1.88,.12,.1]],36,.034);
const tuft=loft([[-.487,.042,.023,.11],[-.26,.361,.19,.088],[.06,.419,.27],[.282,.399,.246],[.471,.08,.047]],9,.042);
const pelt=loft([[-.568,.072],[-.456,.361],[-.236,.484],[.024,.489],[.322,.409],[.499,.22],[.56,.052]],18,.058);
const fur=0xd9e6e9,ruff=0xede8dc,undercoat=0xa3b8c7,yetiSkin=0x38405a;
function lock(x,y,z,w,length,angle,color,twist=0){
 at(x,y,z,.033,twist,angle,()=>draw(tuft,0,0,0,w,length,w,color,5.64))
}
function yetiHead(open,t,breath){
 const dark=0x1b1d2d;
 draw(pelt,0,.075,-.071,1.369,1.434,1.254,fur,5.64);
 ball(0,-.003,.273,1.012,1.071,.72,yetiSkin,3.18);
 // The muzzle lifts and the hinged lower jaw drops with the bellow.
 const jaw=-.325-.24*open;
 ball(0,jaw+.121*open,.596,.625,.112+.367*open,.267,0x260f21);
 ball(0,jaw,.632,.683,.227,.311,yetiSkin,3.18);
 ball(0,jaw+.069,.694,.429,.122,.192,0x994451);
 for(const a of signs){
  ball(.526*a,.077,.021,.296,.422,.148,undercoat,5.64);
  for(let j=0;j<4;j++){
   const u=j/3;
   lock(a*(.455+.08*sin(j)),.131-.179*j,.254-.06*sin(j),.451-.104*u,.69+.2*u,a*(.74-.57*u),j%2?fur:ruff,a*.76)
  }
  ball(a*.202,.091,.58,.32,.212,.147,dark);
  ball(a*.198,.08,.647,.155,.109,.053,0xfdb139,3.93);
  ball(a*.188,.081,.673,.042,.079,.024,ink);
  at(a*.23,.208,.533,0,0,a*(.26+open*.11),()=>ball(0,0,0,.556,.204,.276,ruff,5.64));
  ball(a*.176,-.164,.586,.356,.194,.272,0x636675,3.18);
  rod([a*.224,-.209,.724],[a*.198,-.354-.022*open,.74],.097,cream,.09,10);
  rod([a*.254,jaw+.012,.718],[a*.284,jaw+.16,.732],.075,cream,.1,10);
  for(let j=0;j<2;j++)ball(a*(.043+.082*j),-.229,.731,.077,.094,.051,cream)
 }
 ball(0,-.067,.682,.382,.199,.181,dark);
 for(const a of signs)ball(a*.088,-.083,.752,.091,.058,.071,ink);
 for(let j=-2;j<=2;j++)lock(.14*j,.454-.044*abs(j),.286,.279,.58,.16*j,ruff,j*.24)
 if(breath&&open>.05){
  const old=occlusion;
  for(let j=0;j<7;j++){
   const age=mod(1.62*t+j*.143,1),span=.192+.671*age;
   occlusion=1-(1-old)*open*.27*sin(PI*age);
   draw(softPuff,.17*sin(j*1.72)*age,-.37+.11*age,.813+1.86*age,span,.64*span,span*1.43,0xc7deee,8.32)
  }
  occlusion=old
 }
}
function yetiModel(t,turn=0,breath=false){
 const rise=step(-1.08,-.421,t)*step(1.52,.657,t);
 const reach=step(-.7,-.121,t)*step(1.08,.353,t);
 const open=step(-.516,-.172,t)*step(.759,.236,t)*(.938+.062*cos(32*t));
 const sway=.042*sin(3.91*t);
 ball(0,1.198,0,1.45,.939,1.085,undercoat,5.64);
 for(const a of signs){
  const hip=[a*.382,1.294,0],knee=[a*.527,.711,.142],ankle=[a*.63,.217,.041];
  beam(hip,knee,.824,undercoat,pelt,.81,5.64);
  beam(knee,ankle,.718,fur,pelt,.681,5.64);
  ball(...knee,.676,.668,.716,fur,5.64);
  ball(...ankle,.636,.435,.627,undercoat,5.64);
  ball(a*.629,.138,.239,.739,.319,.879,yetiSkin,3.18);
  for(let j=-1;j<=1;j++)ball(a*(.631+.18*j),.116,.61,.193,.192,.293,0x53546a,3.18);
  for(let j=0;j<3;j++)lock(a*(.47+.158*j),.545,.323,.312,.579,a*(.13+.12*j),fur,a*j*.44)
 }
 at(0,1.121+.154*rise+.023*cos(t*3.8),0,.204-.219*rise+.075*reach,turn*.33,sway,()=>{
  draw(yetiCoat,0,0,0,1,1,1,undercoat,5.64);
  ball(0,1.202,-.106,2.272,1.531,1.349,fur,5.64);
  ball(0,.847,.237,1.68,1.107,.868,fur,5.64);
  ball(0,1.147,-.289,1.834,1.261,1.014,fur,5.64);
  for(let j=-4;j<=4;j++){
   const u=abs(j)/4;
   const l=.045*sin(j*7.38);
   lock(.177*j,.728+.203*u+l,.582-.246*u,.481,.748+l,j*.121,fur,j*.181);
   lock(.182*j,1.046+.282*u+l,.613-.226*u,.53,.698-l,j*.148,ruff,j*.221);
   lock(.184*j,1.017+.284*u+l,-.706+.282*u,.51,.889,.103*j,fur,PI-j*.188)
  }
  for(const a of signs){
   const shoulder=[a*.96,1.386,.021],elbow=[a*(1.257+.275*reach),.608+.553*reach,.181],
    wrist=[a*(1.245+.392*reach),-.078+1.977*reach,.599+.18*rise+.244*sin(PI*reach)];
   ball(...shoulder,.97,1.079,1.044,fur,5.64);
   beam(shoulder,elbow,.811,fur,pelt,.839,5.64);
   ball(...elbow,.648,.67,.713,undercoat,5.64);
   beam(elbow,wrist,.742,undercoat,pelt,.796,5.64);
   for(let j=0;j<4;j++){
    const u=j/3;
    lock(a*(.817+.441*u),1.42-.186*u,.364-.125*u,.472,.798,a*(.18+.31*u),ruff,a*u);
    lock(elbow[0]+a*.164,.767-.121*u+.549*reach,elbow[2]+.166*u,.366,.61,a*(.346+.213*u),fur,a*(1-u))
   }
   at(...wrist,-.14-.32*reach,0,a*2.51*reach,()=>{
    ball(0,-.053,0,.53,.515,.422,yetiSkin,3.18);
    for(let j=-1;j<=2;j++){
     const x=(j-.5)*.107;
     rod([x,-.138,.104],[x*1.31,-.397+.028*abs(j),.157],.128,yetiSkin,.84,8,3.18);
     ball(x*1.31,-.369+.028*abs(j),.164,.117,.134,.125,0x56536a)
    }
    ball(-.234*a,-.082,.124,.2,.326,.183,0x53546a)
   })
  }
  at(0,1.664+.077*rise,.42,.037-.264*open,turn*.65,-sway,()=>yetiHead(open,t,breath))
 })
}
const yetiTime=v=>timeAt(D)-v.at;
function drawYeti(v){
 const z=D-v.s;
 if(z< -117||z>6)return;
 const saved=occlusion,t=yetiTime(v);
 occlusion=max(step(78,117,-z),step(1,6,z));
 const yaw=atan2(runner.x-v.x,max(1,-z));
 at(v.x,height(v.s)-trackY,z,tilt(v.s),0,0,()=>{
  draw(packedSnow[1],0,-.191,0,3.78,.757,4.71,0xd4e6f9,2.69);
  at(0,.077,0,0,-.288*v.side,0,()=>{
   for(const a of signs)draw(packedSnow[0],a*.622,.017,.11,1.04,.324,1.29,0xdfeffa,2.69);
   yetiModel(t,yaw+.288*v.side,true)
  });
 },1.084);
 occlusion=saved
}

// Two release zones and a sympathetic slide on the second face. Their
// stations stay fixed while the clock advances, including through Boost.
function avalanchePlan(sec,marks){
 if(!marks.length)return;
 const first=marks[0].s,mid=(marks[1]||marks[0]).s,last=marks.at(-1).s;
 const split=max(first+46,(mid+first)*.5+15);
 function chute(a,from,to,at,echo=0){
  const count=Math.ceil((to-from)/9);
  return {a,from,to,at,echo,count,span:(to-from)/count}
 }
 const out=[chute(-1,max(first-26,sec.start+sec.len*.69),split,timeAt(first)-2.19)];
 if(marks.length>1)out.push(chute(1,split-11,min(sec.finish-68,last+34),timeAt(mid)-2.35,
    last>mid?timeAt(last)-2.08:0));
 return out
}
function slideClearing(sec,s,a=0,margin=0){
 const slides=line?.forks.get(sec.start)?.slides;
 if(!slides)return false;
 for(const q of slides)if((!a||a===q.a)&&s>=q.from-margin&&s<=q.to+margin)return true;
 return false
}
// All pieces share the same folded crown. The exposed blue face is
// initially buried by the moving slab, down to the matching fracture.
const chuteBank=(()=>{
 const bed=[],flank=[],lip=[],cover=[],slab=[],face=[],crack=[];
 const depth=x=>(x-6)*.814;
 function row(z,k=0){
  const j=6*(.5-z),f=j/6;
  const x=sin(PI*f)*(1.62*(1-2*k)+.917*sin(j*3.7+2.41*k)+.446*cos(j*5.2+k));
  const h=2.188+.356*sin(TAU*f)+.482*sin(PI*f)*cos(4*j+k);
  const p=(u,y)=>[u,u*.814+y,z];
  return {a:p(x-6.45,.073),b:p(x-5.99,1.5),c:p(x,h),d:p(7.1,-.09),
   e:p(x,-.29),h:p(x-.14,h+.072),i:p(x+.53,h-.105)}
 }
 for(let j=0;j<4;j++){
  const a=row(.5-j*.25),b=row(.5-(j+1)*.25);
  const pt=(x,h=depth(x))=>[x,h,a.a[2]],pt2=(x,h=depth(x))=>[x,h,b.a[2]];
  const cols=[[4.03,-.72],[5.28,-.04],[6.45,.316],[8.29],[16],[24],[33],[39,28],[52,13],[57,-8]];
  for(let i=1;i<cols.length;i++){
   const c=cols[i-1],d=cols[i];
   quad(bed,pt(...c),pt(...d),pt2(...d),pt2(...c));
   if(!j){
    const u=pt(...c),v=pt(...d);
    quad(flank,u,[u[0],-8,.79],[v[0],-8,.79],v)
   }
  }
 }
 // Interpolate the contours per section, sharing one draw per layer.
 for(let k=0;k<2;k++){
  const skin=[],plate=[],wall=[],seam=[],tear=[];
  for(let j=0;j<6;j++){
   const a=row(.5-j/6,k),b=row(.5-(j+1)/6,k);
   quad(skin,a.c,a.d,b.d,b.c);
   quad(wall,a.e,a.c,b.c,b.e);
   quad(plate,a.a,a.b,b.b,b.a);quad(plate,a.b,a.c,b.c,b.b);
   quad(plate,a.c,a.e,b.e,b.c);
   if(!j)quad(plate,a.a,a.e,a.c,a.b);
   if(j===5)quad(plate,b.b,b.c,b.e,b.a);
   quad(seam,a.h,a.i,b.i,b.h);
   // The crack branches across the weaker layer beneath the crown.
   const fissure=(v,s)=>{
    const x=.68*v.c[0]+s*(.42+.19*cos(v.c[0]*3.22));
    return [x,x*.814+.066,v.c[2]]
   };
   quad(tear,fissure(a,0),fissure(a,1),fissure(b,1),fissure(b,0));
   if(j===1||j===4){
    const [x,y,z]=fissure(a,0);
    tri(tear,[x+.13,y+.066,z],[x+.39,y+.23,z-.081],[x-1.61,y-1.31,z-.27])
   }
  }
  cover.push(skin);slab.push(plate);face.push(wall);lip.push(seam);crack.push(tear)
 }
 return {bed:mesh(bed),flank:mesh(flank),lip:mesh(...lip),cover:mesh(...cover),
  slab:mesh(...slab),face:mesh(...face),crack:mesh(...crack)}
})();
function avalancheScene(slides){
 const before=occlusion,pass=layer,now=timeAt(D),fine=step(.21,.73,geomDetail);
 for(const q of slides){
  if(D<q.from-184||D>q.to+25)continue;
  const {a,span}=q;
  const high=min(q.count-1,floor((D+177-q.from)/span));
  for(let j=high;j>=0;j--){
   const s=q.from+span*(j+.5),d=s-D;
   if(d< -24)break;
   if(d>177)continue;
   const f=(j+.5)/q.count,k=.5+.49*sin(j*2.46+a);
   const crown=(a<0?20.74:22.184),depth=(crown-6)*.814;
   const start=q.echo?mix(q.at,q.echo,step(.346,.692,f)):q.at;
   const delay=.143+.396*abs(f-.394)+.171*sin(j*1.39)+.092*f;
   // On later laps there is more slope between the same three gates.
   // Let a longer face tear progressively along the rider's approach.
   const roll=step(45,133,speed),exposed=timeAt(s)-1.63;
   const age=now-mix(start,exposed,roll)-delay;
   const u=clamp(age/1.921),fall=u*u;
   const face=step(178,116,d),h=height(s)-trackY,slope=tilt(s);
   occlusion=1-face;layer=pass;
   // Local +X points uphill. The pieces move in tangent space down a
   // continuous bed. A narrow seam opens in advance of each release.
   at(0,h,-d,slope,0,0,()=>{
    draw(chuteBank.bed,0,0,0,1,1,span,0xa8bed5,2.69);
    draw(chuteBank.cover,crown,depth,0,1,1,span,0xdff4ff,2.69,k);
    if(age>-.082)draw(chuteBank.face,crown,depth,0,1,1,span,0x20465c,2.69,k);
    if(age>-.27&&age<1.38){
     occlusion=1-face*step(-.27,.019,age)*step(1.38,.771,age);
     draw(chuteBank.crack,12.81,5.544,0,1,1,span,0x2a495f,2.69,k);
     occlusion=1-face
    }
    if(age>-.19){
     occlusion=1-face*step(-.19,.041,age);
     draw(chuteBank.lip,crown,depth,0,1,1,span,0x142b46,3.28,k);
     occlusion=1-face
    }
    if(u<.92){
     const x=(crown-11.8)*fall+1.264*step(-.084,.318,age);
     draw(chuteBank.slab,crown-x,depth-x*.814-3.06*step(.58,.91,u),-.67*fall,1,1,span,0xe7f6ff,2.69,k)
    }
    draw(crag[0],36,23.86,0,12.3,14+5.63*sin(j*1.7),16.67,0x7d9ab3,2.43);
    if(j%4===1)draw(crag[1],31.69,20.76,0,7.8,10.43+2.1*cos(j),10.3,0x5c7b92,2.43);
    // Sheet ice builds up in scoops below the lip, broken by dark
    // buttresses on either side of the runout and teeth of exposed rock.
    const edge=j===0||j===q.count-1,cap=j? -1:1;
    if(edge){
     draw(chuteBank.flank,0,0,0,1,1,cap*span,0x687f93,2.43);
     draw(crag[1],29.23,10.2,cap*span*.59,15.4,18.1,12.08,0x6e839a,2.43);
     draw(crag[1],20.97,2.42,cap*span*.56,15.11,8.87,14.31,0x7d95a8,2.43);
     draw(crag[1],12.46,.85,cap*span*.77,11.91,5.27,13.68,0x798693,2.43);
     draw(crag[0],7.28,-.21,cap*span*.61,4.76,2.76,12.21,0xbfd5ec,2.69)
    }
    for(let i=0;i<4;i++){
     const v=i*4.61+j*1.729,rock=i===0||i===3&&sin(j)>0;
     const r=rock?9.4+2.1*cos(v):7.64+1.47*sin(v);
     const y=(r-6)*.814-.37;
     at(r,y,span*.46*sin(v*2),.039*sin(v),.19*sin(v),.62+.215*cos(v),()=>{
      draw(crag[0],0,0,0,min(6.6+2.78*cos(v),2.14*(r-4.74)),1.74+1.14*cos(1.54*v),
        3.74+1.52*sin(v*.6),rock?0x8297aa:0xbed8ec,rock?2.43:2.69)
     })
    }
    // Chunks of wind-packed snow remain attached to the upper lip.
    for(let i=0;i<3;i++){
     const v=i*2.71+j*6.81,r=crown+2.304+1.279*cos(v*1.3);
     const h=(r-6)*.814+1.39;
     at(r,h,span*.426*sin(v),.11*sin(v),.12*cos(v),.758+.138*cos(v),()=>{
      draw(crag[0],0,0,0,2.16+1.34*sin(v),1.24+.67*sin(v),3.2+1.36*cos(v),0xcbdced,2.69)
     })
    }
    if(age<=0||d>134)return;
    const lip=(crown-7.23)*fall,x=crown-lip,y=(x-6)*.814;
    const momentum=step(.04,.88,u);
    // Fault blocks separate into a tumbling lead, chips and settled snow.
    for(let i=0;i<9;i++){
     const theta=7.23*j+i*3.477,wave=sin(theta),pin=cos(theta*2.3);
     const jump=clamp((age-.11*(i%4))/1.98);
     if(!jump||i>5&&!fine)continue;
     const size=(i<3?1.106+.417*wave:.496+.237*wave)*step(.014,.22,jump)*(i>5?fine:1)*step(134,99,d);
     const end=i<3?5.59+.426*pin:4.61+.36*pin;
     const flight=step(.04,.93,jump);
     const startX=crown-3.173-2.677*pin;
     const r=mix(startX,end,flight);
     const spin=clamp(jump*1.17);
     const bounce=abs(sin(PI*jump*(2+i%3)))*(1-jump)*(.84+.31*pin)*3.34;
     const v=max(0,(r-6)*.814)+size*.149+bounce;
     const z=wave*span*.49-flight*(5.12+1.78*pin);
     at(r,v,z,spin*6.21,wave*spin*3.11,spin*(3.6+pin*5.27),()=>{
      draw(i<3?crag[0]:pebble,0,0,0,size*1.63,size*.735,size*1.17,i%3?0xf1faff:0xb2d7eb,2.69)
     })
    }
    const coast=clamp((age-1.8)*.7),crest=momentum*(1-.57*coast);
    const rise=step(.061,.75,u)*step(4.47,2.18,age)*step(134,94,d);
    if(rise>0){
     layer=2;
     if(j%2===0){
      // Reserve the expensive volume integration for the rolling head.
      const width=5.6+crest*6.47,ht=4.53+crest*(7.37+1.36*sin(j*1.74));
      occlusion=1-rise*.94*step(129,69,d);
      draw(cloudCell,x+2.65,y+2.74+crest*1.38,-fall*4.37,width,ht,span*2.87,
        mod((j+5)*2298097,0xffffff),1.3)
     }
     for(let i=0;i<5;i++){
      const puff=i<3?rise:rise*fine;
      if(!puff)continue;
      const theta=11.26*j+i*2.459,roll=age*3.16+theta;
      const span0=2.02+crest*3.16+.98*sin(theta*1.4);
      const px=max(3.965+span0*.49,x+1.98*sin(roll)+i*.334),py=.21+(1+cos(roll))*crest*1.43+.37*i;
      const z=sin(theta)*4.3-fall*6.9;
      occlusion=1-puff*(.47+.198*sin(theta*1.45));
      draw(softPuff,px,y+py,z,span0,span0*.92,span0*1.71,0xc5e0f2,8.31);
      const spritz=sin(roll*1.17);
      occlusion=1-puff*.38;
      draw(softPuff,max(x-2.74+spritz,4.61),y+1.024+spritz*.62,z-2.49,
       2.41,1.35+spritz*.46,3.92,0xdcf5ff,8.31)
     }
     if(d<69){
      const air=step(69,28,d)*rise*step(.49,.88,u);
      for(let i=0;i<3;i++){
       const swirl=mod(.94*age+j*2.116+i*.32,1);
       occlusion=1-air*.39*sin(PI*swirl);
       draw(softPuff,6.427-2.59*swirl,.174+sin(PI*swirl)*(.41+.18*i),
        (i-1)*2.89-3.2*swirl,2.06,1.06,4.33,0xd1e5fd,8.31)
      }
     }
     occlusion=1-face;layer=pass;
     if(d<65){
      const fade=rise*step(65,39,d);
      for(let i=0;i<11;i++){
       if(i>5&&!fine)break;
       const seed=j*1.81+i*3.228,flight=mod(age*1.477+seed,1);
       const size=(.085+.039*cos(seed*2.41))*fade*sin(PI*flight)*(i>5?fine:1);
       const h0=(3.06+1.86*sin(seed))*4*flight*(1-flight);
       const xx=max(3.75,x-3.41*flight+.46*cos(seed));
       draw(pebble,xx,y*.86+h0,sin(seed*5.441)*4.25-fall*5.14,size*1.16,size*1.61,size,0xe5f5ff,1.805)
      }
     }
    }
   },a,1,1/cos(slope))
  }
 }
 occlusion=before;layer=pass
}
