'use strict';
// A fall uses only normalized impact time. No simulation state, clocks or
// random streams advance while the player is looking at the last frame.
const frontierFall=(()=>{
 const arch=t=>4*t*(1-t);
 const thump=(u,start,period)=>u<start?0:sin((u-start)*TAU/period)*Math.exp(-9*(u-start));
 function local(p,draw){at(p.x,0,0,tilt(D),0,0,draw)}
 function axle(q,x,y,z,rx,ry,rz,draw,pivot=0){
  // Steer first, then rotate about the wheel axis. This keeps the contact
  // height independent of heading on a skid.
  fallFrame(q,x,y,z,0,ry,0,()=>fallFrame(q,0,0,0,rx,0,rz,draw,pivot))
 }
 function mist(x,y,z,w,h,d,color,alpha){
  const saved=occlusion;
  occlusion=1-(1-saved)*alpha;
  draw(softPuff,x,y,z,w,h,d,color,8.31);
  occlusion=saved
 }
 function landing(p,u){
  const release=step(0,.246,u),weight=step(.051,.392,u),r=p.ride;
  const q={...p,impactJump:p.jump,fall:0,shield:false,inv:0,ride:{...r}};
  for(const k of ['low','lineV','roll','cut','chest','bank','land'])q[k]*=1-release;
  q.jump*=1-weight;
  for(const k of ['yaw','bank','steer','shock','roll','trim','pitch','load','impact'])q.ride[k]*=1-release;
  return q
 }

 // Draw the ride once. The actual bar, pedal, and deck frames provide
 // the first sample of the release, including a mid-turn or tucked start.
 function separate(q,o,t,vehicle,body,feet,hands,prop){
  const original=rigPose(q,o);
  vehicle(()=>local(q,()=>wildGear(q,o,original)));
  const source=original.gear;
  const pose={...o,cross:.5*t};
  for(const k of ['atv','skate','air','fly','kart','jet'])pose[k]*=1-t;
  pose.released=(p,o,m)=>{
   const g=m.gear;
   g.lock=1;
   if(!t){Object.assign(g,source);return}
   if(source.deck){
    if(t<.5){g.deck=source.deck;g.lock=1-step(0,.5,t);return}
    g.lock=step(.5,1,t)
   }
   function targets(type,fn){
    if(!fn)return;
    const grip=source[type],points=signs.map(a=>fn(a,m));
    let frame=M;
    if(grip&&t<1){
     // Blend the contact basis as well as its position so the wrists
     // and cuffs retain their roll during the first few samples.
     const axis=j=>unit3(mixPoint(axisOf(grip.frame,j),axisOf(M,j),t));
     const X=axis(0),Z=unit3(cross3(X,axis(1))),Y=cross3(Z,X),origin=axisOf(M,3);
     frame=frameAxes(X,Y,Z,origin);
     for(let j=0;j<2;j++){
      const start=pointInFrame(grip.frame,grip.points[j]),end=pointInFrame(M,points[j]);
      const delta=mixPoint(start,end,t).map((v,k)=>v-origin[k]);
      points[j]=[dot3(delta,X),dot3(delta,Y),dot3(delta,Z)]
     }
    }
    g[type]={points,frame}
   }
   targets('pegs',feet);targets('bars',hands);
   if(prop)prop(g,m)
  };
  body(()=>renderRider(q,pose))
 }
 function burst(u,x,z,kind,strength=1){
  if(u<=0||u>=1)return;
  const wet=kind==='spray',snow=kind==='snow',leaves=kind==='leaf';
  const count=leaves?19:29;
  for(let j=0;j<count;j++){
   const h=sin(j*1.915),a=2.4*j;
   const t=clamp((u-.071*(1+h))/(.779+.136*cos(2.7*j)));
   if(!t||t===1)continue;
   const r=(.64+1.44*t)*(.89+.34*h);
   const y=arch(t)*(1.391+.61*cos(j*3.13))*strength;
   const size=(.121+.061*h)*(1-t*t)*strength;
   at(x+r*sin(a),y,z+r*cos(a),j+9*t,4*t+a,a+t*2,()=>{
    if(leaves)draw(pebble,0,0,0,2.11*size,.297*size,size,j%2?0x88ac54:0x527a34,3.51);
    else draw(gem,0,0,0,size,size*(wet?2.73:.91),size,wet?0xbbe8ee:snow?0xe3efff:0xba8055,
              wet?1.805:snow?2.6:3.45)
   })
  }
 }
 function ripple(u,x,z,scale,c){
  if(u<=0||u>=1)return;
  const r=(.263+1.31*u)*scale,w=.136*(1-u*u);
  for(let j=0;j<15;j++){
   const a=j*TAU/15;
   at(x+r*sin(a),.031,z+r*cos(a),0,a,0,()=>{
    draw(pebble,0,0,0,r*.43,w,w*2,c,1.805)
   })
  }
 }

 function parcel(u){
  const open=step(.141,.389,u),wall=0xab6c3e;
  box(0,.037,0,1.495,.083,1.351,wall,3.03);
  for(const j of signs){
   box(.716*j,.421,0,.063,.837,1.34,wall,3.03);
   box(0,.417,.644*j,1.38,.833,.067,0xbc8550,3.03);
   for(const b of signs)box(b*.439,.416,.684*j,.067,.824,.019,0x3c554d,3.63);
   box(0,.524,.688*j,.417,.236,.021,cream,3.63);
   box(.097,.52,.706*j,.048,.158,.023,graphite);
   box(-.078,.52,.706*j,.183,.043,.022,graphite);
   at(j*.716,.846,0,0,0,j*(1.552-3.341*open+.19*thump(u,.38,.217)),()=>{
    box(0,.351,0,.035,.714,1.319,0xcf9661,3.03)
   })
  }
 }
 function crate(q,o,u,a){
  const leave=step(.015,.198,u),travel=step(.048,.672,u),flight=arch(travel);
  const roll=step(.235,.612,u),spin=step(.081,.611,u);
  const endo=.893*arch(step(0,.387,u)),side=1.284*roll;
  const X=.932*a,Z=-1.931;
  local(q,()=>{
   const size=step(0,.114,u);
   if(size)at(X,-.011,Z,0,.261*a,0,()=>parcel(u),size)
  });
  fallContact(q,X*travel,Z*travel,flight);
  separate(q,o,leave,
   draw=>axle(q,-.284*a*roll,.59*sin(endo)+.265*(1-cos(endo))+.186*roll,-.472*roll,
                  -endo,.462*a*roll,side*a,draw),
   draw=>fallFrame(q,X*travel,1.539*flight-.396*travel-.069*thump(u,.678,.196),Z*travel,
                 -.459*flight,2.724*a*spin,.307*a*flight,draw,1.019),
   j=>[.183*j,.652+.265*flight,-.361-.187*flight],
   j=>[j*(.475+.284*flight),1.418+.281*flight,-.311]
  )
 }
 function hitchhiker(u,a){
  // Brake noise startles a gull. It folds its wings and plants both feet
  // on the stalled bicycle's handlebar as the skid comes to a stop.
  const f=step(.136,.754,u),rest=step(.636,.812,u);
  if(!f)return;
  const size=step(0,.192,f);
  at(1.833*a*(1-f),1.232+1.447*(1-f),-.631-2.391*(1-f),0,0,0,()=>{
   ball(0,0,0,.391,.319,.544,0xe9e7db,5.37);
   at(0,.14,-.189,.119,.617*sin(u*14),0,()=>{
    ball(0,0,0,.263,.245,.26,linen,5.37);
    for(const j of signs)ball(j*.111,.033,-.05,.047,.051,.053,ink);
    rod([0,0,-.093],[0,-.031,-.327],.098,orange,.219,7)
   });
   for(const j of signs){
    rod([.107*j,-.081,.024],[.134*j,-.219,.153],.035,0xbf7735,.83,7);
    rod([.134*j,-.219,.153],[.134*j,-.221,.214],.056,orange,.63,7);
    at(j*.129,.054,-.043,0,-j*1.438*rest,j*.822*sin(39*u)*(1-rest),()=>{
     draw(pebble,j*.201,0,0,.524,.101,.235,0xabbfc8,5.37);
     draw(pebble,j*.422,0,.031,.174,.071,.133,0x30444c,5.37)
    })
   }
  },size)
 }
 function coastBrake(q,o,u,a){
  const skid=step(0,.571,u),shake=thump(u,.49,.272);
  const wheel=.392*arch(step(0,.427,u));
  const steer=a*(2.351*skid+.174*shake);
  const x=.657*a*skid,z=-1.41*skid;
  fallContact(q,x,z,wheel);
  q.ride.steer+=a*(.672*arch(skid)+.313*shake);
  q.low=clamp(q.low+.61*arch(skid));
  q.chest+=a*.664*step(.528,.93,u);
  q.ride.bank+=.257*shake;
  axle(q,x,.541*sin(wheel)+.345*(1-cos(wheel)),z,-wheel,steer,0,()=>{
   renderRider(q,o);
   local(q,()=>hitchhiker(u,a))
  });
  local(q,()=>{
   // A tyre mark unfurls behind the panicked skid.
   for(let j=0;j<19;j++){
    const t=skid*(j+.5)/19;
    const angle=2.351*a*t;
    draw(pebble,.657*a*t+.541*sin(angle),.009,-1.41*t+.541*cos(angle),
         .087*skid,.014,.182*skid,graphite,4.12)
   }
  })
 }
 function duckling(t){
  const gold=0xf3b331;
  ball(0,.152,0,.373,.324,.473,gold,4.04);
  draw(pebble,0,.218,-.183,.286,.188,.284,gold,4.04);
  for(const j of signs)ball(j*.153,.169,-.02,.117,.161,.289,0xe98f23,4.04);
  at(0,.328,.128,0,.281*sin(15*t),.127*cos(t*9),()=>{
   ball(0,0,0,.313,.33,.317,gold,4.04);
   ball(0,-.028,.161,.217,.088,.181,0xf0651b,4.04);
   for(const j of signs)ball(j*.119,.046,.092,.047,.055,.049,ink)
  })
 }
 function whitewater(q,o,u,a){
  const toss=arch(step(.01,.55,u)),swing=step(.096,.678,u),bounce=thump(u,.537,.256);
  q.low=clamp(q.low+.747*step(.293,.56,u)*step(.88,.641,u));
  fallFrame(q,a*.46*swing,.773*toss-.238*bounce,-1.052*swing,.621*toss*cos(6*u)+.201*bounce,
            -2.491*a*swing,a*(.383*toss-.284*bounce),()=>renderRider(q,o),.151);
  local(q,()=>{
   burst(1.78*u,0,.123,'spray');
   burst((u-.491)*1.932,.286*a,-1.072,'spray',1.23);
   ripple((u-.483)*1.894,.426*a,-.878,1.482,0xbce8eb);
   for(let j=0;j<4;j++){
    const f=clamp((u-.431-j*.056)/.351);
    if(f===0)continue;
    const size=[1.439,1.156,.937,.814][j];
    const x=a*(1.174-.669*j),z=.897+.211*j;
    at(x,-.414*(1-f)+.061+1.194*arch(f)+.041*sin(16*u+j),z,.189*cos(12*u+j),a*(4*f-1+j*.232),
       -.46*arch(f),()=>duckling(u+j),size)
   }
  })
 }
 function trout(t){
  const cyan=0x55959b;
  ball(0,0,0,.172,.254,.771,cyan,5.37);
  ball(0,-.057,.021,.173,.152,.695,0xd7d9b8,5.37);
  draw(vergeGable,0,.047,-.182,.051,.151,.22,cyan,5.37);
  for(const j of signs){
   ball(.063*j,.025,.247,.042,.061,.067,ink);
   draw(pebble,j*.081,-.043,-.037,.083,.053,.184,0xcf7442,4.02);
   at(0,0,-.327,.46*j,.48*sin(26*t),0,()=>draw(pebble,0,.012,-.121,.062,.125,.358,0xd67343,4.02))
  }
 }
 function rollKayak(q,o,u,a){
  const roll=step(.041,.729,u),wake=thump(u,.697,.251);
  q.low=clamp(q.low+.91*arch(roll));
  q.ride.stroke+=2.733*roll;
  fallFrame(q,a*(.41*roll+.574*arch(roll)),.071*arch(roll)+.093*wake,-.713*roll,0,-.617*a*roll,
            a*(TAU*roll+.183*wake),()=>{
   renderRider(q,o);
   const leap=step(.609,.946,u);
   if(leap)local(q,()=>{
    at(a*1.241*(1-leap),.323+1.083*arch(leap),.841,-.341*arch(leap),
       a*(.456+1.297*arch(leap)),a*1.456*leap,()=>trout(u),1.237*step(0,.149,leap))
   })
  },.234);
  local(q,()=>{
   burst((u-.103)*1.721,.514*a,-.241,'spray',1.18);
   burst((u-.517)*1.954,-.561*a,-.547,'spray',1.14);
   ripple((u-.367)*1.583,.271*a,-.63,1.49,0xb2d3dd);
   for(let j=0;j<3;j++){
    const t=clamp((u-.088-.131*j)/.563);
    if(!t||t===1)continue;
    at(a*(3.328*t-1.291),arch(t)*(1.866+.183*j)-.199,-1.541+1.286*j,
       0,a*half,a*(1.231-2.462*t),()=>trout(u+j),1.131-.137*j)
   }
  })
 }
 function frog(u){
  ball(0,.123,0,.327,.209,.428,0x577f25,5.37);
  ball(0,.149,.101,.354,.197,.242,0xadc14d,5.37);
  for(const j of signs){
   ball(j*.136,.099,-.117,.129,.177,.296,0x719338,5.37);
   ball(j*.121,.228,.128,.129,.133,.131,0xa4b83c,5.37);
   ball(j*.121,.234,.181,.067,.019+.073*step(.023,.077,abs(u-.912)),.039,ink);
   for(let n=-1;n<=1;n++)ball(j*(.171+.039*n),.034,.142,.049,.054,.147,0xe28c34,5.37)
  }
 }
 function propWash(q,o,u,a){
  const yaw=step(0,.706,u),turn=-a*(2.422*yaw+.408*thump(u,.594,.392));
  const x=a*(.474*yaw+.287*arch(yaw)),z=-1.151*yaw;
  q.ride.steer+=a*arch(yaw);
  fallFrame(q,x,.191*arch(yaw),z,.173*sin(u*14)*(1-yaw),turn,.369*a*arch(yaw),()=>{
   renderRider(q,o);
   local(q,()=>{
    const s=step(.217,.429,u);
    if(s){
     // Reeds caught on the fan cage and one last amphibious stowaway.
     for(let j=0;j<9;j++){
      const t=2.41*j,b=.676*sin(t),y=1.04+.676*cos(t);
      rod([b,y,1.049],[b+.126*s,y+s*(.133+.194*sin(j*5)),1.247],.029*s,0x729135,1,6,3.04);
      draw(pebble,b+.094*s,y+s*.107,1.181,.162*s,.109*s,.211*s,0x648838,3.51)
     }
     const jump=step(.561,.883,u);
     if(jump)at(-1.183*(1-jump),.362+.916*arch(jump),-.963,.167*sin(12*u),2.931,0,
      ()=>frog(u),1.711*step(0,.135,jump))
    }
   })
  });
  local(q,()=>{
   burst((u-.024)*1.81,0,-.557,'spray');
   burst((u-.221)*1.341,x,-.29,'leaf',1.346);
   ripple(u,x,z,1.31,0xbfe2c8)
  })
 }
 function gust(q,o,u,a){
  // Pivot on the leeward wheels. The sail almost tips, catches a
  // second gust and rights itself, with one smaller rebound.
  const t=step(0,.638,u),gust=arch(t),land=thump(u,.556,.26);
  const heel=(.884*gust+.167*abs(land))*a;
  const x=a*(.626*t+.481*gust);
  q.ride.steer+=.697*gust*a;q.low=clamp(q.low+.417*gust);
  fallContact(q,x,-1.187*t,.47*gust);
  axle(q,x,.993*abs(sin(heel)),-1.187*t,0,-a*2.411*t,heel,()=>renderRider(q,o));
  local(q,()=>{
   burst((u-.331)*1.638,x,-1.171,'snow',.811);
   for(let j=0;j<9;j++){
    const f=clamp((u-.101-.027*j)/.652);
    if(!f||f===1)continue;
    const d=sin(PI*f);
    mist(a*(2.676*f-.754),.045+.197*f,.311*sin(1.519*j)-.171*j,1.421*d,.421*d,.917*d,0xf7eedf,.157*d)
   }
  })
 }
 function pressure(q,o,u,a){
  // A burst from the vent lifts the front wheel. The swingarm takes
  // the second landing while the newly cooled stones bounce clear.
  const wheel=1.141*arch(step(.011,.471,u)),bounce=thump(u,.547,.24);
  const gust=arch(step(.121,.581,u)),travel=step(.05,.653,u);
  const x=a*(.414*travel+.24*gust),z=-1.238*travel;
  q.ride.shock-=.161*thump(u,.552,.227);
  q.low=clamp(q.low+.549*arch(step(.477,.856,u)));
  q.ride.bank+=.317*bounce*a;
  fallContact(q,x,z,.67*gust);
  axle(q,x,.714*sin(wheel)+.345*(1-cos(wheel))+.619*gust,z,
       wheel,-a*2.43*travel,a*.147*gust,()=>renderRider(q,o));
  local(q,()=>{
   burst((u-.331)*1.611,x,z,'ash');
   for(let j=0;j<8;j++){
    const r=.421+.129*sin(2.41*j),phase=j*2.4;
    const t=clamp((u-.017*j)/.47);
    const size=r*step(0,.25,t);
    const X=.483*sin(phase),Z=.163+.46*cos(phase);
    if(size){
     draw(pebble,X,.187*arch(t),Z,size,.91*size,size*1.234,0x483f3a,3.45);
     draw(pebble,X,.157*arch(t)+size*.386,Z,size*.727,.207*size,size*.787,0xfa6123,3.92)
    }
    if(t&&t<1){
     const w=sin(t*PI);
     mist(.414*sin(j)+a*t,t*2.77,.11+.34*cos(j),.693*w,1.637*w,.993*w,0xb4997f,.113*w)
    }
   }
  })
 }
 // Paired silk gores make one vented, scalloped canopy. The lines run
 // from the actual grip locations to the seams that take their tension.
 const gore=(()=>{
  const out=[];
  function point(i,j){
   const angle=i*TAU/36,t=j/7*.485*PI;
   const r=.167+1.517*sin(t),s=.057*sin(PI*i/3);
   return [r*sin(angle),.973*cos(t)+s*t,r*cos(angle)]
  }
  for(let i=0;i<3;i++)for(let j=0;j<7;j++)
   quad(out,point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1));
  return mesh(out)
 })();
 function reserve(q,o,u,a){
  const h=step(.071,.334,u),open=step(.173,.498,u),depart=step(.012,.572,u);
  const lower=step(0,.483,u),rock=thump(u,.349,.491);
  const x=a*(.61*lower+.161*rock);
  separate(q,o,h,
   draw=>fallFrame(q,-a*.707*depart,-8.166*depart,-3.741*depart,
                  -.374*depart,.613*a*depart,a*1.382*depart,draw,1.421),
   draw=>fallFrame(q,x,(1.037+.39*q.impactJump)*lower+.28*arch(lower)+.193*rock,-1.551*lower,.136*rock,
                   a*2.633*step(.234,.926,u),.281*rock*a,draw,1.447),
   null,j=>[.423*j,2.031,-.243],
   gear=>{
    if(!open)return;
    const r=.137+.863*open,y=1.744+1.157*open,z=.024;
    at(0,y,z,0,0,0,()=>{
     for(let j=0;j<12;j++)at(0,0,0,0,j*PI/6,0,()=>{
      draw(gore,0,0,0,r,open,r,j%2?linen:vermilion,3.63)
     })
    });
    for(let j=0;j<12;j++){
     const t=j*PI/6,side=j<6?1:0;
     const atGrip=mount(gear.bars.frame,...gear.bars.points[side]);
     rod(atGrip,[1.682*r*sin(t),y+.046*open,z+1.682*r*cos(t)],.016*open,linen,1,5,3.63)
    }
    for(const j of signs){
     const atGrip=mount(gear.bars.frame,...gear.bars.points[j===1?1:0]);
     rod([j*.173,1.341,0],atGrip,.059*open,graphite,1,7,3.63)
    }
   }
  )
 }
 function snowFriend(u){
  const swing=thump(u,.714,.268);
  const base=step(.119,.43,u),chest=step(.297,.573,u),head=step(.495,.764,u);
  if(base)ball(0,.427*base,0,1.14*base,1.119*base,1.143*base,0xdfedf7,2.6);
  if(!chest)return;
  at(0,.521+.631*chest,0,0,0,.126*swing,()=>{
   ball(0,0,0,.936,.912,.916,0xe5f6ff,2.6);
   for(const j of signs){
    rod([.316*j,0,0],[.791*j,.399+.183*j*swing,.016],.067,0x684031,.71,6,3.03);
    rod([.636*j,.264+.133*j*swing,0],[.592*j,.454+.116*j*swing,0],.052,0x714435,.6,6,3.03);
    ball(0,.147*j,.422,.114,.098,.067,ink)
   }
   if(!head)return;
   at(0,.648+.714*arch(head),0,-.243*arch(head),-.451*step(.761,1,u),.417*swing,()=>{
    ball(0,0,0,.776,.763,.779,0xeefaff,2.6);
    for(const j of signs)ball(.144*j,.061,.354,.094,.104,.078,ink);
    rod([0,-.029,.364],[.046,.049,.763],.143,orange,.046,9,4.01);
    cyl(0,-.294,0,.777,.128,0xcf3c24,.93,14,3.63);
    cyl(0,.303,0,.731,.073,0x175273,1,14,3.63);
    cyl(0,.431,0,.592,.247,0x237398,.621,14,3.63);
    ball(0,.611,0,.249,.254,.249,linen,3.63)
   },head)
  },chest)
 }
 function snowball(q,o,u,a){
  const t=step(0,.491,u),jolt=thump(u,.414,.297);
  q.low=clamp(q.low+.96*arch(step(.193,.719,u)));
  q.chest+=a*.793*step(.589,.96,u);
  const x=-.193*a*t,z=-1.211*t;
  fallContact(q,x,z,.352*arch(t));
  axle(q,x,.352*arch(t),z,-.247*arch(t)+.017*jolt,-2.659*a*t,.052*a*jolt,()=>renderRider(q,o));
  local(q,()=>{
   burst((u-.112)*1.554,.641*a,-.286,'snow',1.481);
   for(let j=-4;j<=4;j++){
    const r=step(.132+.016*abs(j),.514,u);
    if(r)draw(softPuff,.352*j+.441*a,-.047,.461*cos(j)-.927,.917*r,(.639+.417*cos(j))*r,
              1.516*r,0xdeedf8,2.6)
   }
   at(1.381*a,0,-.547,0,-a*.277,0,()=>snowFriend(u))
  })
 }
 function undergrowth(q,o,u,a){
  const land=step(.045,.628,u),turn=step(.104,.647,u),roll=step(.136,.532,u),kick=thump(u,.608,.301);
  const lift=1.023*arch(land);
  const X=1.211*a,Z=-1.453;
  const angle=-.462*arch(roll),bank=a*1.28*roll;
  fallContact(q,X*land,Z*land,lift);
  separate(q,o,step(.041,.216,u),
   draw=>axle(q,-.191*a*roll,.59*sin(-angle)+.345*(1-cos(angle))+.167*roll,-.629*roll,
                   angle,-.307*a*roll,bank,draw),
   draw=>fallFrame(q,X*land,lift+.106*land+.078*kick,Z*land,-3.303*turn+.37*kick,-.78*a*turn,
                   -.321*a*arch(turn),draw,1.011),
   j=>[j*(.182+.072*turn),.241+.12*sin(24*u+j*1.5)*turn,-.283+.171*cos(22*u+j*1.51)*turn],
   j=>[j*.477,1.421,-.36]
  );
  local(q,()=>{
   const rise=step(.01,.182,u);
   if(!rise)return;
   at(X,0,Z,.074*kick,0,.113*a*kick,()=>{
    draw(softPuff,0,.283,0,2.241,1.129,2.173,0x486230,2.678);
    for(let j=0;j<7;j++){
     const t=j*2.41;
     draw(broadLeaves,.543*sin(t),.381,.563*cos(t),1.526,.913+.073*sin(t)+.128*kick,1.277,
       j%2?0x4e8035:0x88a546,3.51)
    }
   },rise);
   burst((u-.393)*1.651,X,Z,'leaf')
  })
 }
 function seal(u){
  const rise=step(.316,.719,u);
  if(!rise)return;
  const y=rise-.117+.093*thump(u,.659,.393);
  draw(pebble,0,.011,0,1.389*rise,.039,1.469*rise,0x153542,3.84);
  for(let j=0;j<8;j++){
   const t=.7854*j;
   draw(iceSlab,.617*sin(t),.053,.652*cos(t),.431*rise,.239*rise,.366*rise,0x9cbfd4,2.64)
  }
  at(0,y,0,-.128,-.398,.161*sin(9*u),()=>{
   ball(0,-.611,-.119,.816,1.483,.86,0x526170,5.37);
   ball(0,-.421,.133,.612,.947,.463,0xb9c5c3,5.37);
   ball(0,0,0,.73,.746,.745,0x819294,5.37);
   for(const j of signs){
    ball(.174*j,.067,.31,.098,.023+.101*step(.001,.055,abs(u-.857)),.081,ink);
    ball(j*.079,-.051,.349,.227,.196,.217,0xeacfb2,5.37);
    at(j*.314,-.356,0,0,0,(-.394+.417*cos(19*u))*j,()=>{
     draw(pebble,j*.241,0,0,.634,.148,.276,0x425565,5.37)
    });
    for(let n=0;n<3;n++)
     rod([j*.084,-.051,.422],[j*.371,.061-.087*n,.503],.013,cream,.35,5)
   }
   ball(0,.018,.417,.134,.094,.109,ink)
  },rise)
 }
 function pirouette(q,o,u,a){
  const t=step(0,.768,u),slip=step(.316,.702,u),drop=step(.491,.722,u);
  const x=-.271*a*t,z=-1.159*t;
  fallContact(q,x,z,.198*arch(t));
  q.ride.stroke+=2.61*arch(t);
  q.chest+=a*.546*step(.684,.954,u);
  const s={...o};
  if(slip)s.released=(p,o,m)=>{
   m.gear.lock=step(0,.33,slip);
   m.gear.pegs={frame:M,points:signs.map(j=>[.299*j,.213+.578*drop+.231*arch(slip),-.779*slip])};
   m.gear.bars={frame:M,points:signs.map(j=>[j*(.41+.33*arch(slip)),1.019+.779*arch(slip),.257])}
  };
  fallFrame(q,x,.198*arch(t)-.552*drop-.017*thump(u,.684,.24),z,.14*arch(t),a*8.911*t,.379*arch(t)*a,
            ()=>renderRider(q,s),.367);
  local(q,()=>{
   for(let j=0;j<28;j++){
    const v=t*j/28,angle=8.911*v;
    if(!v)continue;
    at(-.271*a*v+.597*sin(angle),.009,-1.159*v+.597*cos(angle),0,angle,0,()=>{
     draw(pebble,0,0,0,.268*t,.019,.054,0xdaefff,2.6)
    })
   }
   burst((u-.553)*2.316,x,z,'snow',.711);
   at(1.184*a,0,-.677,0,-a*.511,0,()=>seal(u))
  })
 }
 function brolly(u,a,grip){
  const open=step(.299,.741,u),size=step(.183,.471,u);
  if(!size)return;
  const reach=.957*size;
  at(...grip,0,0,-a*(.369+.105*thump(u,.663,.273)),()=>{
   rod([0,-.158,0],[0,reach+.244,0],.043,alloy,1,9,6.52);
   rod([0,-.162,0],[0,.147,0],.072,graphite,1,8,4.12);
   at(0,reach,0,0,u*1.611,0,()=>{
    const r=size*(.061+.587*open);
    for(let j=0;j<12;j++)at(0,0,0,0,PI*j/6,0,()=>{
     draw(gore,0,0,0,r,.652-.222*open,r,j%2?0x137b80:0xd74d34,3.63);
     rod([0,0,0],[0,.029,1.679*r],.016,alloy,1,5,6.18)
    });
    cyl(0,.433,0,.069,.246,graphite,1,8,6.29)
   })
  })
 }
 function slide(q,o,u,a){
  const pop=step(0,.503,u),hop=step(.047,.684,u),settle=step(.563,.793,u),spin=step(.091,.586,u);
  const x=.711*a*hop,z=-1.296*hop;
  q.chest+=.391*a*settle;
  fallContact(q,x,z,.847*arch(hop));
  separate(q,o,step(.026,.212,u),
   draw=>axle(q,-.636*a*pop,.893*arch(pop),-.417*pop,0,.713*a*pop,TAU*a*pop,draw,.141+1.97*q.jump),
   draw=>fallFrame(q,x,.847*arch(hop)-.03*thump(u,.683,.244),z,-.341*arch(hop),
                   a*2.819*spin,.194*a*arch(hop),draw,1.021),
   j=>[j*.254,.121+.513*arch(hop),-.287*j],
   j=>j===a?[.398*j,1.371,-.137]:[.631*j,1.247+.431*arch(hop),-.133],
   gear=>brolly(u,a,gear.bars.points[a>0?1:0])
  );
  local(q,()=>{
   burst((u-.427)*1.857,-.522*a,-.417,'spray',.53);
   burst((u-.586)*2.412,x,z,'spray',.686)
  })
 }
 const plays=[crate,coastBrake,propWash,rollKayak,whitewater,gust,pressure,reserve,undergrowth,
              snowball,pirouette,slide];
 return function frontierFall(p,o,u,a){
  plays[o.index](landing(p,u),o,u,a)
 }
})();
