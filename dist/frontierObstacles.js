'use strict';
// Shared with the matching Aura pivots. The high road's feet leave
// room for an outstretched longboard glove in a shallow tuck.
const roadGatePost=1.289;
function frontierBirdHeight(i){return i===7?1.398:i===2?1.862:1.677}

// h.s is the scheduled meeting point. Only the approach and waterline
// depend on the moving station s. Keep markings, wear and animation
// phases tied to this particular obstacle through boosts and rewinds.
const wildHazard=(()=>{
 const safety=0xef6a24,brass=0xe6ab46,cedar=0x76503b,rope=0xdab787;
 const stoneBlue=0x6b919d,deepIce=0x487989;
 const heads=[0x1e5b65,0x943f26,0xad7b35,0x285176];
 const stripe=[0x166474,0xaf3922,0xab6819,0x446255];
 const wood=[0x8f603d,0x9b643a,0x885535];
 const basalt=prism([[.07,.54],[-.386,.424],[-.5,.122],[-.463,-.31],[-.056,-.518],[.404,-.441],[.499,.19]]);
 // At speed the canopy and banner can become visible before their
 // supports resolve to a pixel. Broaden only the distant posts and
 // fittings. Keep the same centres and clearance within 32 metres.
 function postGauge(limit=.24){
  const u=max(0,-M[11]-32);
  return step(103,166,speed)*min(limit,.00182*u*u/(u+3))
 }
 // Shared close fittings grow out of a rigid parent as it approaches.
 function shoe(a,x,w,d,c){
  box(a*x,.061,0,w,.139,d,c,4.12);
  box(a*x,.162,0,.656*w,.084,.59*d,alloy,6.19)
 }
 function cleat(x,y,z,w,c){
  cyl(x,y+.099,z,.128*w,.206,c,1,8,6.3);
  rod([x-.191*w,y+.198,z],[x+.191*w,y+.198,z],.084,c,1,8,6.3)
 }
 // The carrier can be worked from either side. The front is open for
 // a fork. Continuous webbing holds the load down across the top.
 function pallet(v,detail){
  const coat=heads[v%4];
  for(let j=-1;j<=1;j++)box(j*.849,.088,0,.192,.195,1.721,cedar,3.04);
  box(0,.205,0,2.093,.111,1.797,0xa87d52,3.04);
  for(let j=0;j<2;j++){
   modelPart(j+1);
   const y=.756+j*.986;
   round(0,y,0,1.944,.999,1.662,.107,j===0?coat:wood[v%3],j?3.04:4.23);
   for(const a of signs){
    box(0,y+a*.446,.835,1.956,.083,.048,0xb6986e,3.03);
    box(.937*a,y,.822,.097,.952,.093,0xdec293,3.03);
    if(j)beam([0,y-.352,.866],[a*.826,y+.353,.866],.084,0xbf9564,cube,.055,3.04);
    else for(let i=1;i<5;i++)box(a*.195*i,y,.825,.088,.806,.069,coat,4.01)
   }
   if(detail){
    round(.088,y+.083,.88,.397*detail,.208,.116,.011,linen,4.21);
    for(let n=-1;n<=1;n++)box(.088,y+.086+n*.042,.941,(n?.232:.113)*detail,.019,.007,ink)
   }
  }
  for(const a of signs){
   for(const b of signs){
    modelPart((a<0?3:6)+(b>0));
    box(.623*a,1.216,.893*b,.104,2.129,.041,brass,5.37);
    if(b>0)for(const y of [.823,1.874])box(.623*a,y,.917,.104,.401,.013,0xffce61,1.88);
    if(b>0&&detail)round(a*.623,.536,.921,.125*detail,.135,.041,.022,graphite,6.31)
   }
   modelPart(a<0?5:8);
   box(a*.623,2.261,0,.104,.032,1.81,brass,5.37)
  }
 }
 function pipes(v,detail){
  box(0,.072,0,2.249,.158,.896,0x795336,3.03);
  for(let j=0;j<2;j++){
   modelPart(j+1);
   const y=.289+.261*j,c=j?heads[v%4]:0x515c61;
   rod([-1.137,y,0],[1.137,y,0],.293,c,1,12,4.21);
   for(let a of signs){
    rod([a*1.137,y,0],[a*1.149,y,0],.216,ink,1,10);
    rod([a*.842,y,0],[a*1.036,y,0],.314,brass,1,12,1.88)
   }
  }
  for(let a of signs){
   modelPart(a<0?3:4);
   // A reflective edge on the carrier distinguishes its low, flat
   // silhouette from the webbing of a stacked load.
   box(a*.55,.085,.448,.986,.101,.017,safety,1.88);
   // The buckle follows the outside of the pipe bundle.
   for(const b of signs)round(.676*a,.401,b*.169,.085,.616,.038,.016,safety,5.34);
   round(.676*a,.711,0,.085,.037,.364,.018,safety,5.34);
   if(detail)box(a*.676,.164,.203,.123*detail,.103,.062,alloy,6.3)
  }
 }
 function hoist(v,detail){
  const c=v%2?0xc98125:0xcd4e2b,extra=postGauge();
  for(const a of signs){
   shoe(a,1.115,.342,.956,ink);
   box(a*1.115,1.235,0,.173+extra,2.241,.204,c,6.18);
   for(const b of signs){
    beam([a*1.115,.213,b*.411],[a*1.115,1.316,b*.064],.081,c);
    if(detail)cyl(a*1.115,.126,b*.342,.195*detail,.214,ink)
   }
   beam([a*1.115,1.613,0],[a*.727,2.27,0],.115,c);
   box(a*1.115,1.384,.105,.174+extra,.221,.028,linen,1.88)
  }
  modelPart(1);
  box(0,2.412,0,2.597,.361,.288,c,4.2);
  box(0,2.412,.146,2.588,.268,.01,brass,1.89);
  for(let a of signs)for(let j=0;j<3;j++)at(a*(.633+.217*j),2.414,.155,0,0,a*.396,()=>{
   box(0,0,0,.098,.274,.026,0x292a29,4.12)
  });
  for(let j of signs)box(0,2.414+.158*j,0,2.604,.061,.412,graphite,6.19);
  modelPart(2);
  const x=.188*sin(v*3.92);
  round(x,2.179,0,.649,.451,.496,.074,brass,4.24);
  for(const j of signs){
   rod([x+j*.19,2.266,.222],[x+j*.19,2.266,.293],.153,ink,1,10);
   beam([x+j*.196,2.177,.262],[x,2.014,.262],.082,ink,cube,.04)
  }
 }
 function laneWorks(high,v,detail){
  // Weighted temporary delineators around a road maintenance bay.
  const y=high?2.153:.448,post=high?roadGatePost:1.082,c=v%2?0xd34822:0xc75627,extra=high?postGauge():0;
  for(const a of signs){
   modelPart(a<0?2:3);
   shoe(a,post,high?.239:.361,.734,graphite);
   cyl(a*post,y*.5+.14,0,.115+extra,y+.11,0x596163,1,8,6.27);
   if(high)for(let j=0;j<3;j++)cyl(a*post,.641+j*.311,0,.131+extra,.161,j===1?cream:c,1,8,1.88)
  }
  modelPart(1);
  box(0,y,0,high?2.581:2.474,.496,.206,linen,4.31);
  for(let j=-2;j<=2;j++)at(.467*j,y,.115,0,0,j<0?.647:-.647,()=>box(0,0,0,.194,.493,.042,c,1.9));
  for(const a of signs){
   box(0,y+.241*a,0,high?2.603:2.496,.066,.231,graphite);
   if(high){
    modelPart(a<0?4:5);
    round(post*a,y+.319,0,.232,.172,.198,.052,ink);
    round(post*a,y+.412,0,.171,.116,.153,.047,brass,1.87);
    modelPart(1)
   }
   if(detail)box(.568*a,y+.241,.12,.244*detail,.049,.019,0xbfcbd0,4.23)
  }
 }
 function barrow(v,detail){
  // A low wheeled tray outside the fruit stalls.
  const color=[0xd34020,0x92b132,0xea9923][v%3];
  for(let a of signs){
   modelPart(a<0?35:36);
   rod([a*.741,.136,-.341],[a*.741,.136,.421],.283,ink,1,10,4.12);
   rod([a*.741,.136,.422],[a*.741,.136,.438],.134,alloy);
   modelPart(0);
   box(a*.997,.394,0,.112,.349,.852,cedar,3.03);
   box(0,.352,.388*a,2.094,.218,.094,0xdba15a,3.03);
   box(a*.713,.363,.439,.128,.243,.028,0xe4cda5,1.9)
  }
  // Passive reflectors still catch the rider's light in a power cut.
  box(0,.367,.44,1.213,.134,.023,0xf9ba54,1.9);
  box(0,.28,0,2.053,.117,.803,cedar,3.04);
  for(let j=-4;j<=4;j++)for(let k of signs){
   const y=.488+.032*cos(j*4+v*k);
   modelPart(13+2*j+(k>0));
   draw(pebble,j*.204,y,.159*k,.259,.306,.279,k>0?color:0xe09124,4.03);
   if(k>0&&detail)rod([j*.204,y+.097,.159],[j*.204+.063*detail,y+.178,.159],.025*detail,0x345428)
  }
 }
 function awning(v,detail){
  const c=stripe[v%4],extra=postGauge();
  for(const a of signs){
   shoe(a,1.254,.252,1.041,0x523525);
   for(const b of signs)rod([a*1.254,.12,b*.366],[a*1.254,2.138-.086*b,b*.42],.087+extra,cedar,1,7,3.04);
   rod([a*1.254,.781,.384],[a*1.254,1.073,.393],.105+extra,linen,1,7,1.9);
   if(detail)beam([1.254*a,1.178,.363],[1.254*a,1.956,-.398],.049*detail,cedar)
  }
  for(const b of signs){
   modelPart(b<0?2:1);
   rod([-1.31,2.122-.087*b,b*.441],[1.31,2.122-.087*b,b*.441],.111,cedar,1,8,3.03)
  }
  for(let j=-4;j<=4;j++){
   modelPart(j+7);
   const x=j*.301,color=j%2?linen:c;
   at(x,2.213,0,.193,0,0,()=>box(0,0,0,.3,.089,1.164,color,3.63));
   round(x,1.948,.552,.301,.328+.027*cos(v+2*j),.061,.112,color,3.63)
  }
  for(let a of signs){
   modelPart(7+a);
   round(.283*a,1.724,.555,.123,.303,.061,.059,c,3.63)
  }
 }
 // A cross-current seam gathers against the obstruction. Use the
 // actual wave surface, including the drop through the spillway.
 function wash(h,s,radius,near){
  if(!near)return;
  for(const a of signs){
   let last;
   for(let j=0;j<=6;j++){
    const u=j/6,phase=14*u-time*5+h.s;
    const x=a*radius*(.694+.398*sin(u*2.03))+.045*sin(phase);
    const z=.725-1.812*u;
    const p=[x,waveY(x+h.l*LANE,s-z,time)+.045+.027*sin(phase),z];
    if(last)rod(last,p,near*(.162-.139*u),0xc6e4e2,.81,5,1.805);
    last=p
   }
  }
 }
 function sluice(v,detail){
  // Seat the armoured gate on its low waterline footing.
  box(0,.023,0,1.691,.312,1.744,0x495a50,6.08);
  modelPart(1);
  box(0,1.073,0,1.674,1.789,1.727,0x687d75,6.17);
  box(0,2.046,0,1.824,.223,1.859,0x9da294,6.07);
  box(0,1.124,.867,1.311,1.614,.188,0x333b38,4.12);
  for(const a of signs){
   modelPart(1);
   box(.527*a,1.119,.969,.196,1.632,.073,brass,1.89);
   if(detail)for(let j=0;j<4;j++)
    box(.734*a,1.832-j*.233,.871,.168,.057*detail,.071,j===1?oxide:cream);
   // Reflective bands wrap each fender and show the direction of roll.
   modelPart(a<0?2:3);
   round(a,.584,0,.311,1.711,1.131,.091,graphite,4.12);
   for(const y of [.481,1.233])round(a,y,0,.329,.13,1.151,.045,y>1?brass:cream,1.83);
   modelPart(a<0?4:5);
   cleat(.46*a,2.156,.031,.921,0x544438);
   if(detail){
    modelPart(a<0?6:7);
    rod([.264*a,.511,1.054],[.264*a,2.216,.924],.062*detail,alloy);
    rod([.264*a,.556,1.053],[.264*a,.556,.92],.06*detail,graphite)
   }
  }
  if(detail)for(let j=0;j<6;j++){
   modelPart(8+j);
   const y=.659+.303*j,z=1.044-.024*j;
   rod([-.271,y,z],[.271,y,z],.046*detail,alloy)
  }
  modelPart(14) // the wash around the footing
 }
 function snag(v,detail){
  const side=v%2?1:-1;
  draw(pebble,0,.178,0,2.09,1.477,2.066,0x544c3b,3.45);
  draw(mangroveRoots,0,-.011,0,.468,.678,.504,0x694635,3.03);
  const fork=[side*.121,2.227,-.086];
  modelPart(1);
  rod([0,1.225,0],fork,.668,cedar,.517,8,3.04);
  // The flood peeled the upstream bark. A bromeliad grows in the fork.
  rod([.012*side,1.304,.215],[.046*side,1.642,.184],.094,0xeebf83,2.326,7,3.04);
  rod([.046*side,1.642,.184],[.077*side,2.182,.103],.241,0xf7d099,.173,7,3.04);
  for(const a of signs){
   const eye=[a*.084,2.199,.094];
   rod(eye,[a*.544,2.461,.111],.147,0x818934,.09,5,3.51);
   rod(eye,[a*.198,2.638,.156],.193,a<0?0xcd4b27:0xf47a2b,.16,6,3.51);
   if(detail)rod(eye,[a*.412,2.234,.429],.139*detail,0x868d42,.12,5,3.51)
  }
  for(let a of signs){
   const live=a===side;
   const limb=[a*.522,live?3.976:2.842,.124*a];
   modelPart(live?2:3);
   rod(fork,limb,live?.334:.246,0x835135,.61,7,3.04);
   if(live){
    const stem=[-.133*a,3.387,.091];
    modelPart(4);
    rod([a*.277,2.918,.013],stem,.157,cedar,.39,7,3.03);
    modelPart(2);
    draw(softPuff,a*.351,4.011,.112,1.527,.976,1.823,0x3c522b,2.678);
    draw(broadLeaves,a*.084,4.016,.174,1.91,1.06,1.733,0x829b45,3.51);
    modelPart(4);
    draw(broadLeaves,...stem,1.21,.617,1.119,0x677b38,3.51);
    modelPart(2);
    if(detail)rod(limb,[a*.762,3.258,-.166],.039*detail,0x708332,.482,5,3.04)
   }else{
    rod(limb,[a*.567,2.963,.154*a],.151,0xe2bb81,.271,6,3.03);
    rod(limb,[a*.453,2.926,.168*a],.097,0xbe9059,.104,5,3.03)
   }
   modelPart(0);
   draw(riverReeds,a*.651,.243,.21*a,.905,.925,.821,0x859041,3.51)
  }
 }
 function moored(h,s,detail){
  // Share the open helm with Bay launches under way. Moored fishing
  // boats have a closed cabin and a line over the bow.
  boat(h,s,!!h.drive);
  if(h.drive)return;
  // Fenders hang from the rail. The anchor warp disappears into the
  // estuary below the bow and never extends across another lane.
  at(0,.28+waveY(h.l*LANE,s,time),0,.032*sin(3*time+h.s),0,.043*sin(2.6*time+h.s),()=>{
   for(const a of signs){
    rod([a*.919,.957,.64],[a*1.053,.217,.653],.029,rope);
    rod([a*1.018,.568,.651],[a*1.062,.106,.653],.183,orange,1,10,3.16);
    if(detail)rod([a*1.037,.375,.65],[a*1.048,.279,.65],.195*detail,cream)
   }
   rod([0,1.045,1.908],[.117,.341,2.076],.036,rope);
   rod([.117,.341,2.076],[.292,-.691,2.173],.036,rope)
  })
 }
 function waterLine(i,h,s,v,detail){
  const fling=h.fling;
  const x=h.l*LANE,y=waveY(x,s,time);
  const roll=.529*(waveY(x+.93,s,time)-waveY(x-.93,s,time));
  at(0,y,0,.057*sin(h.s+2.49*time),0,roll,()=>{
   if(i===2){
    // A waterlogged limb. Leave the two fresh breaks above the water.
    const dir=v%2?1:-1;
    // At contact only, cut the bark and its pale scar on the same
    // plane. Match both diameters so the taper has no step at the break.
    function branch(p,q,w,c,taper,n,g){
     if(!fractureFrames)return rod(p,q,w,c,taper,n,g);
     const u=p[0]/(p[0]-q[0]),mid=mixPoint(p,q,u),neck=mix(1,taper,u);
     modelPart(1);rod(p,mid,w,c,neck,n,g);
     modelPart(2);rod(mid,q,w*neck,c,taper/neck,n,g)
    }
    branch([-1.168,.071,0],[1.126,.161,0],.646,0x966239,.782,11,3.03);
    branch([-.476,.174,.221],[.544,.259,.189],.217,0xf4c988,.82,8,3.04);
    for(const a of signs){
     const y=.116+a*.045;
     modelPart(a<0?1:2);
     rod([a*1.082,y,0],[a*1.186,y,0],a<0?.461:.393,0xb28453,.914,9,3.04);
     at(a*.583,.21+.062*a,.219-.033*a,0,0,.055*a,()=>{
      draw(fleck,0,0,0,.762,.181,.157,0xffde98,3.04)
     });
     modelPart(a<0?3:4);
     const tip=[.774*a,.414-.052*a*dir,-.039];
     rod([.516*a,.139,.048],tip,.225,cedar,.764,7,3.03);
     rod(tip,[.842*a,tip[1]+.064,.04],.157,0xffdc9b,.561,6,3.04);
     modelPart(a<0?1:2);
     rod([a*.319,.116+.012*a,0],[a*.445,.116+.015*a,0],a<0?.626:.591,0xc19b6c,.978,9,3.04);
     modelPart(a<0?3:4);
     if(detail)draw(riverReeds,.471*a,.291,-.02,.533,.181*detail,.529,0x8a9929,3.51)
    }
   }else if(i===3){
    // The net drums are tethered by lines below their floats.
    if(!fling)rod([-1.099,.088,0],[1.099,.088,0],.076,rope);
    for(let a of signs){
     const frame=M;
     if(fling)M=transform(...fling(a,a*.523,0,0)),M=transform(-a*.523,0,0);
     const c=a<0?0x9d4226:0xb5752d;
     rod([a*.121,.178,0],[a*.926,.178,0],.633,c,.873,12,3.14);
     for(const j of [.235,.73])rod([a*j,.178,0],[a*(j+.127),.178,0],.664,0xffe2aa,1,12,1.89);
     draw(pebble,a*1.061,.136,0,.397,.462,.401,safety,1.88);
     if(!fling)rod([a*.956,.118,0],[a*.911,-.667,-.162],.054,rope);
     if(detail)for(let j=-2;j<=2;j++)
      rod([a*.17,.16+.125*j,.283-.026*j*j],[a*.814,.16+.109*j,.267-.025*j*j],.031*detail,rope)
     M=frame
    }
   }else{
    if(!fling)rod([-1.1,.158,0],[1.1,.158,0],.152,graphite);
    for(let j=-1;j<=1;j++){
     const x=j*.749,frame=M;
     if(fling)M=transform(...fling(j,x,0,0)),M=transform(-x,0,0);
     rod([x-.347,.164,0],[x+.347,.164,0],.669,j?oxide:brass,1,12,3.16);
     for(let a of signs)rod([x+a*.167,.164,0],[x+a*.291,.164,0],.69,j?brass:ink,1,12,1.89)
     M=frame
    }
    if(!fling)for(let a of signs){
     rod([a*1.062,.168,0],[a*1.201,-.756,-.321],.071,graphite);
     if(detail)rod([a*1.067,.17,0],[a*1.123,.17,0],.384*detail,alloy)
    }
   }
  })
 }
 // The flight path uses the meeting point, not the moving world Z,
 // as its phase seed. Fold the primaries into a glide over the cockpit.
 function birdPass(i,h,s,detail){
  const t=time+h.s,near=step(4+.313*(speed+9),2.7,abs(s-D));
  if(i===7){
   // A solitary raptor rides the canyon wall, then folds its wings
   // beneath a climbing pilot. Keep its shoulders visible at dusk.
   const dive=near*step(2.725,.79,abs(h.l*LANE-runner.x))*step(.008,.426,runner.jump);
   const warm=h.variant%2;
   at(0,frontierBirdHeight(i)-.438*dive,0,.107*(1-near),.076*sin(t),.177*sin(t*1.1)*(1-near),()=>{
    cliffKite(t,warm?0x573420:0x362e36,warm?0xf1b972:0xffdaa1,detail,near)
   },.974);
   return
  }
  // The raft and kayak sit lower than the fan cage. Level the gull
  // at the helmet of each upright rider, clear of a tucked one.
  const y=mix(2.316+.093*sin(h.s+time*2),frontierBirdHeight(i),near);
  const body=i===2?0xe9dec5:0xe4e5dd,pinion=0x313b49;
  const stroke=t*6.53,strokeSize=1-.934*near;
  const inner=.226+.415*sin(stroke)*strokeSize,outer=-.266+.353*sin(stroke-.855)*strokeSize;
  at(0,y,0,0,.129*sin(t*1.73)*strokeSize,.116*sin(t)*strokeSize,()=>{
   hull(gullBody,body,5.37);
   draw(fleck,0,.136,.389,.374,.351,.387,0xfff5d5,5.37);
   rod([0,.132,.484],[0,.093,.723],.118,0xe9ad49,.296,8);
   for(const a of signs){
    if(detail)draw(fleck,a*.149,.177,.462,.087*detail,.058*detail,.111,ink);
    at(0,.039,0,0,0,a*inner,()=>{
     at(0,0,0,0,0,0,()=>wing(gullArm,a,body,5.37),1,1.44,1.171);
     draw(fleck,.397*a,.013,.226,.524,.143,.171,0xfff6e0,5.37);
     at(a*.696,0,-.028,.091*cos(stroke)*strokeSize,0,a*outer,()=>{
      wing(gullHand,a,pinion,5.37);
      draw(fleck,.121*a,-.009,-.031,.139,.056,.338,0x647082,5.37);
      if(detail)for(let j=0;j<5;j++)
       at(a*(.218+.062*j),-.007,-.211-.023*j,0,-a*(.61+.119*j),0,()=>{
        draw(fleck,0,0,-.061*detail,.101,.036,.323*detail,pinion,5.37)
       })
     })
    });
    at(0,.044,-.333,0,-a*.296,0,()=>draw(fleck,.059*a,0,-.172,.26,.048,.447,0xa6adb3,5.37))
   }
  },.922)
 }
 // The brine well sits on a salt-encrusted plinth. A handwheel is
 // connected to the valve stem above the two flanged take-offs.
 function brineWell(v,detail,spin=0){
  const c=v%2?0x26777a:0x97462f;
  box(0,.176,0,1.977,.383,1.347,0xb4a494,6.07);
  cyl(0,.384,0,1.127,.104,c,1,12,6.19);
  cyl(0,.463,0,1.237,.143,0x525e5f,1,12,6.27);
  cyl(0,.535,0,.883,.026,ink,1,12);
  for(const a of signs){
   cyl(a*.954,.211,0,.491,.668,c,1,8,6.19);
   cyl(a*.954,.542,0,.537,.085,graphite,1,8);
   draw(saltHeap,.631*a,-.136,.613,1.127,.587,.723,0xe7ddd7,3.27)
  }
  modelPart(1);
  cyl(0,1.144,0,1.131,1.254,c,.944,12,6.19);
  cyl(0,1.437,0,1.106,.163,cream,.991,12,1.88);
  cyl(0,1.766,0,.869,.026,ink,1,12);
  modelPart(2);
  cyl(0,1.819,0,1.237,.143,0x525e5f,1,12,6.27);
  cyl(0,1.984,0,.377,.315,alloy,1,10,6.53);
  rod([0,2.019,.075],[0,2.019,.693],.147,graphite);
  modelPart(3);
  const hub=[0,2.017,.671];
  const rim=j=>[.366*sin(j*PI/6+spin),2.017+.366*cos(j*PI/6+spin),.671];
  rod([0,2.017,.597],[0,2.017,.753],.189,brass,1,8,1.88);
  for(let j=0;j<12;j++){
   rod(rim(j),rim(j+1),.072,0xea311f,1,6);
   if(!(j%3))rod(hub,rim(j),.047,graphite)
  }
  for(const a of signs){
   modelPart(a<0?4:5);
   rod([a*.472,.942,0],[a*.931,.942,0],.46,c);
   cyl(a*.954,.797,0,.493,.54,c,1,8,6.19);
   rod([a*.632,.942,0],[a*.711,.942,0],.617,graphite);
   if(detail)for(let j=0;j<3;j++){
    modelPart((a<0?6:9)+j);
    cyl(.548*a*cos(j*.61),1.917,.548*sin(j*.61),.071,.067*detail,ink,1,6)
   }
  }
 }
 function survey(v,detail){
  const extra=postGauge(.193);
  for(const a of signs){
   const x=a*1.275;
   shoe(a,1.275,.244,.844,graphite);
   cyl(x,1.36,0,.127+extra,2.578,0x9d4430);
   for(let j=0;j<3;j++)cyl(x,.512+.439*j,0,.149+extra,.228,cream,1,8,1.89);
   if(detail)for(const b of signs)rod([x,.183,b*.348],[x,1.094,0],.034*detail,ink)
  }
  // Instrument cups turn above the wire, clear of a reefed sail.
  modelPart(2);
  rod([-1.28,2.147,0],[1.28,2.147,0],.086,graphite);
  modelPart(3);
  const post=v%2?-1.275:1.275;
  at(post,2.559,0,0,4.319*time+v,0,()=>{
   for(let j=0;j<3;j++){
    const p=[.111*sin(j*TAU/3),0,.111*cos(j*TAU/3)];
    rod([0,0,0],p,.026,graphite);draw(fleck,...p,.083,.114,.084,ink)
   }
  });
  modelPart(1);
  round(0,1.998,0,2.278,.374,.189,.061,0x194b60,4.25);
  box(0,1.847,0,2.227,.089,.241,brass,1.88);
  for(let j=-2;j<=2;j++){
   modelPart(j+6);
   round(.436*j,1.998,.118,.386,.224,.069,.037,0x26384a,3.84)
  }
  modelPart(1);
  for(let a of signs){
   box(a*1.249,1.672,0,.124,.283,.134,safety,1.88);
   if(detail)for(let j=0;j<3;j++)
    box(a*(.631+.143*j),2.019,.162,.041*detail,.186,.022,alloy,6.19)
  }
 }
 function fracture(i,low,v,detail){
  const salt=i===5,winter=i===10;
  const material=winter?2.64:salt?3.27:3.45;
  const colors=winter?[0x92bcca,0x6198ae,deepIce]:salt?[0xd9c7ae,0xc4b99a,0xad936a]:[0x4a3533,0x5e4239,0x644239];
  const top=winter?0xecfcff:salt?0xfff2d6:0x9a593b;
  const ground=winter?0x72a4ba:salt?0x9c815e:0x403333;
  draw(pebble,0,.071,0,2.067,.571,low?1.013:1.679,ground,material);
  for(let j=-1;j<=1;j++){
   modelPart(j+2);
   const t=(v+j+4)*3.693,side=abs(j);
   const y=low?.531+.131*cos(t):2.897-side*1.57+.409*sin(t);
   const w=.941-.254*side,depth=(low?.842:1.411)-side*.223;
   const c=colors[(v+j+1)%3],angle=(winter?.29:.101)*sin(t);
   const x=.703*j,z=.118*cos(t);
   if(low||winter){
    at(x,y*.314,z,.073*cos(t),(!low&&winter?.283:.097)*sin(t),angle,()=>{
     draw(iceSlab,0,0,0,w,1.047*y,depth,c,material);
     modelPart(j+5);
     // Bring the crushed lip over the face of the ridge. A shorter
     // cap disappears into the parent slab from the chase camera.
     draw(iceSlab,0,.398*y,0,w*.937,.318*y,depth*1.039,top,winter?2.636:material);
     modelPart(j+2);
     if(i===6){
      const seam=u=>{
       const p=x+u*w;
       return [u*w,y*(.158*sin(4.29*p+v)+.091*cos(9.17*p-v)),.5*depth]
      };
      const neck=.097*sin(3.61*t);
      rod(seam(-.471),seam(-.147+neck),.057,0xe54b1a,1.413,5,3.93);
      rod(seam(-.147+neck),seam(.132+neck),.095,side?0xfc7427:0xffa031,.877,6,3.93);
      rod(seam(.132+neck),seam(.468),.078,0xf2591d,.283,5,3.93)
     }else if(winter){
      const dir=j||(sin(t)<0?1:-1);
      const ice=(u,h)=>[dir*u*w,h*y,.504*depth];
      const mid=ice(.056,.018);
      rod(mid,ice(-.292,-.164),.043,0xb4efff,.283,6,2.636);
      rod(mid,ice(.163,.267),.062,0xcaf3ff,.348,6,2.636);
      if(!side)rod(mid,ice(.357,.119),.033,0xb4efff,.441,5,2.636)
     }
    })
   }else{
    at(x,-.171,z,0,0,.102*sin(t),()=>{
     at(0,.5*y,0,half,.223*sin(t),0,()=>{
      draw(basalt,0,0,0,w,depth,y,c,3.45);
      // A fissure follows two facets of the same broken column.
      const crack=(u,h)=>[(.07+u*(u<0?.456:.429))*w,(.54-abs(u)*(u<0?.116:.35))*depth,h*y];
      const dir=sin(t)>0?1:-1;
      const first=crack(.472*dir,-.304+.07*cos(t)),root=crack(0,-.194);
      const split=crack(-.366*dir,-.096+.059*sin(t));
      rod(crack(.741*dir,-.461),first,.035,0xe7571a,2.071,6,3.93);
      rod(first,root,.085,0xff8e29,1.07,6,3.93);
      rod(root,split,.094,0xfc6c1d,.714,6,3.93);
      rod(split,crack(-.811*dir,-.136+.152*sin(t)),.065,0xe85b1c,.235,5,3.93);
      if(!side){
       const foot=crack(-.251*dir,.053);
       rod(split,foot,.041,0xe6571b,.739,5,3.93);
       rod(foot,crack(-.537*dir,.192),.029,0xe0521b,.271,5,3.93)
      }
     });
     modelPart(j+5);
     at(0,y-.042,0,half,.223*sin(t),.089*cos(t),()=>draw(basalt,0,0,0,w*.962,depth*.951,.193,top,3.45));
     modelPart(2);
     if(!side){
      draw(pebble,0,.281*y,.299,w*1.194,.87*y,1.178,0x633f39,3.45);
      draw(pebble,-.171,.153*y,.437,w*.979,.471*y,.996,0x75513e,3.45)
     }
    })
   }
   if(detail)for(let a of signs){
    modelPart(7+(j+1)*2+(a>0));
    const k=.309*sin(t+a);
    draw(pebble,x+k,.096,a*depth*.474,.373,.379*detail,.287,a<0?c:top,material)
   }
  }
 }
 function steamPipe(v,detail){
  const copper=0xcb8152;
  for(const a of signs){
   const x=a*1.073;
   draw(pebble,x,.087,0,.531,.603,.855,0x53433a,3.45);
   cyl(x,.96,0,.298,1.941,0x788282,1,10,6.18);
   for(const y of [.671,1.931])cyl(x,y,0,.378,.157,y<1?graphite:oxide,1,10,6.28);
   cyl(x,1.535,0,.316,.145,brass,1,10,1.88);
   cyl(x,2.009,0,.227,.021,ink)
  }
  modelPart(1);
  rod([-.661,2.166,0],[.661,2.166,0],.468,copper,1,12,6.19);
  for(const a of signs)rod([a*.336,2.166,0],[a*.469,2.166,0],.484,brass,1,12,1.88);
  for(const a of signs){
   modelPart(a<0?2:3);
   rod([a*.656,2.166,0],[a*1.073,2.166,0],.468,copper,1,12,6.19);
   cyl(a*1.073,2.133,0,.444,.289,copper,1,10,6.19);
   cyl(a*1.073,2.271,0,.473,.157,oxide,1,10,6.28);
   rod([a*.601,2.166,0],[a*.721,2.166,0],.596,graphite,1,12,6.28);
   if(detail)for(let j=-1;j<=1;j++){
    modelPart((a<0?6:9)+j);
    box(.657*a,2.166+.137*j,.287-.029*j*j,.099*detail,.061,.038,alloy)
   }
  }
  modelPart(4);
  cyl(0,2.504,0,.153,.36,alloy);
  cyl(0,2.701,0,.374,.117,safety)
 }
 function trailTree(snow,v,detail){
  const h=4.596+.154*(v%3),tint=snow?0xe2f2f8:0x5b623f;
  // A broken bank fills the footprint under the overhanging branches.
  draw(softPuff,0,.281,0,2.146,1.672,1.797,tint,snow?2.6:3.45);
  draw(pebble,-.448,.593,.155,1.173,1.541,1.361,snow?stoneBlue:0x4d4335,3.45);
  modelPart(1);
  // Keep the root pivot and the full crown inside its collision lane.
  const tree=trailFirs[v%3===0?0:1],level=geomLevel(abs(M[11]),7,31,79);
  at(v%2?.173:-.173,.693,-.097,0,2.399963*v,0,()=>{
   drawTrailFir(tree,.99/tree.extent,h,level,snow?0x1f514a:0x1e6042,snow)
  });
  for(const a of signs){
   modelPart(a<0?2:3);
   if(snow){
    rod([.071,1.163,-.046],[a*.806,.208,.555],.337,0xe1f1fb,.632,7,2.6);
    draw(pebble,a*.47,.834,.0983,1.226,.929,1.276,0xe9f7fe,2.6)
   }else{
    const root=[.397*a,.566+.102*sin(v+3*a),.671+.062*a];
    rod([.071,1.097,.116],root,.352,cedar,.716,7,3.04);
    rod(root,[a*.861,.114,.794],.287,cedar,.762,7,3.04);
    rod([root[0],root[1],root[2]+.108],[a*.857,.126,.863],.166,0xe1b77e,.231,7,3.04);
    if(detail)draw(riverReeds,a*.758,.151,.441,.66,.661*detail,.637,0x859445,3.51)
   }
  }
 }
 function snowBank(v,detail){
  const c=0xe3f0fa;
  modelPart(2);
  draw(pebble,0,.211,0,2.237,.781,1.269,deepIce,2.64);
  for(const a of signs){
   const x=.437*a+.081*sin(v);
   modelPart(a<0?1:3);
   draw(pebble,x,.153,.399,1.019,.578,.501,0x37586c,2.64);
   modelPart(a<0?4:6);
   draw(softPuff,x+.071,.394+.044*a,.356,1.084,.298,.537,c,2.6)
  }
  modelPart(5);
  draw(softPuff,.136*cos(v),.372,.033,1.927,.553,1.092,c,2.6);
  for(const a of signs){
   modelPart(a<0?7:8);
   draw(pebble,a*.794,.232,.018,.718,.669,.947,c,2.6);
   if(detail)draw(pebble,a*.526,.199,.455,.401,.389*detail,.313,0xbacfd9,2.6)
  }
 }
 function snowBeam(v,detail){
  const c=v%2?0x195588:0xbf4130,extra=postGauge();
  for(const a of signs){
   draw(pebble,1.122*a,.064,0,.494,.567,.674,0xe0edf3,2.6);
   cyl(a*1.122,1.219,0,.135+extra,2.581,c);
   for(let j=0;j<3;j++)cyl(1.122*a,.698+j*.359,0,.144+extra,.159,cream,1,8,1.89)
  }
  for(const j of signs){
   modelPart(j<0?2:3);
   rod([-1.121,2.101+.248*j,0],[1.121,2.101+.248*j,0],.061,graphite)
  }
  modelPart(1);
  round(0,2.103,.012,2.257,.52,.097,.057,c,3.63);
  for(const a of signs)for(let j=-1;j<=1;j++)
   beam([a*.192+.663*j,2.219,.062],[.663*j,1.996,.062],.031,linen,cube,.094,1.88);
  modelPart(4);
  if(detail)draw(pebble,-.239,2.382,0,1.713,.102*detail,.196,0xe7f3fa,2.6)
 }
 function iceSurvey(detail){
  const extra=postGauge();
  // A sample truss over the pressure seam on the glacier shortcut.
  for(const a of signs){
   draw(iceSlab,1.114*a,.083,0,.406,.507,.521,0x5492aa,2.64);
   rod([1.124*a,.128,0],[1.124*a,2.212,0],.149+extra,brass,1,8,1.89);
   beam([1.124*a,1.337,0],[.693*a,2.041,0],.094,ink);
   if(detail)for(let j=0;j<3;j++)cyl(1.124*a,.544+j*.293,0,.161+extra,.091*detail,ink)
  }
  for(let y of [1.887,2.166]){
   modelPart(y<2?1:2);
   rod([-1.194,y,0],[1.194,y,0],.127,0x356578)
  }
  for(let j=-4;j<=4;j++){
   modelPart(8+j);
   beam([.231*j,1.894,0],[.231*j+(j%2?.223:-.221),2.167,0],.089,cream,cube,.076,1.88)
  }
  modelPart(3);
  round(0,2.013,.026,.559,.511,.277,.113,oxide);
  cyl(0,2.276,0,.279,.116,alloy);
  box(0,2.011,.163,.346,.091,.041,0xb4faf9,1.86)
 }
 function fishRack(v,detail){
  const extra=postGauge();
  for(const a of signs){
   for(const b of signs)rod([a*1.114,-.063,.469*b],[a*1.114,2.279,-.105*b],.129+extra,cedar,.883,7,3.03);
   // Pale rope coils bind the crossed legs of the drying rack.
   cyl(a*1.114,1.825,0,.221+extra,.224,rope,1,8,3.04)
  }
  for(const a of signs){
   modelPart(a<0?1:2);
   rod([0,2.083,0],[a*1.286,2.083,0],.206,0x9f6f4a,1,8,3.03);
   draw(pebble,a*.662,2.173,-.013,1.167,.118,.209,0xcbe0e4,2.636)
  }
  for(let j=-4;j<=4;j++){
   modelPart(7+j);
   const x=j*.217;
   at(x,2.08,0,.041+.129*sin(time*2+j),.406*sin(v+j),.077*cos(v+j*3),()=>{
    rod([0,.024,0],[0,-.149,0],.024,rope);
    const c=(v+j)%2?0xf4b067:0xe0ddca;
    draw(pebble,0,-.244,0,.174,.271,.077,c,5.4);
    if(detail)draw(fanFin,0,-.109,.003,.352*detail,.327,.066,0xb96a37,5.4)
   })
  }
 }
 function timber(high,v,detail){
  const y=high?2.13:.288,extra=high?postGauge():0;
  if(high)for(const a of signs){
   rod([a*1.105,-.097,-.111],[a*1.059,2.447,-.064],.203+extra,cedar,.717,8,3.03);
   rod([a*1.062,1.548,-.067],[a*1.069,2.369,.418],.141,0x705038,.772,7,3.04);
   draw(pebble,a*1.079,.069,-.024,.54,.651,.751,0x525e39,3.45)
  }
  modelPart(1);
  at(0,y,high?.128:0,0,.068*cos(v),.046*sin(v),()=>{
   rod([-1.292,0,0],[1.26,0,0],.612,0x926142,.872,11,3.03);
   // Pale exposed wood on the torn face catches the light under the firs.
   at(0,.071,.251,0,.024,.027+.072*sin(v*3),()=>{
    draw(fleck,.095,.018,.016,1.165,.241,.122,0xffd290,3.04);
    rod([-.77,.063,-.021],[-.227,.016,.019],.084,0xf7c884,1.834,7,3.04);
    rod([.394,-.031,.036],[.933,-.093,-.007],.13,0xeaac67,.174,7,3.04)
   });
   for(const a of signs){
    modelPart(1);
    rod([a*1.216,0,0],[a*1.305,0,0],.466,0xbc8550,1,9,3.04);
    modelPart(a<0?2:3);
    rod([a*.533,.09,.031],[a*.724,.34,0],.166,cedar,.83,7,3.03);
    rod([a*.719,.336,.007],[a*.764,.398,.044],.147,0xffdaa2,.768,7,3.04);
    if(high){
     modelPart(a<0?4:5);
     rod([a*.741,.011,0],[a*.846,0,0],a<0?.623:.579,0xc76a29,1,11,1.88)
    }
    if(detail){
     modelPart(a<0?2:3);
     draw(pebble,a*.359,.267,.065,.611,.199*detail,.409,0x5f702c,3.51);
     draw(broadLeaves,a*.524,.272,.099,.712,.224*detail,.494,0x788742,3.51)
    }
   }
  })
 }
 return function wildHazard(h,s){
  const i=h.chapter,type=h.type,v=h.variant??0;
  const dist=abs(s-D)/(.597+.403*geomDetail),detail=step(52,18,dist);
  // Share the Coast flight and water lighting. Under the canopy the
  // same soft rim separates pale wood from the trunks on the banks.
  const light=animalPass;
  if(i===7||i===8||i===2||i===3&&type!==1||i===4&&type===2)animalPass=16;
  if(i===7){
   if(!type)balloonRig(h,detail);
   else if(type===1)birdPass(i,h,s,detail);
   else at(0,2.558,0,0,.039*sin(time+h.s),.123*sin(time+.766*v),()=>plane(liveries[v]),.966,1,1);
  }else if(i>=2&&i<=4){
   if(type===2)birdPass(i,h,s,detail);
   else if(type===1)waterLine(i,h,s,v,detail);
   else if(i===3)moored(h,s,detail);
   else{
    if(i===4)sluice(v,detail);else snag(v,detail);
    wash(h,s,i===4?.966:.924,detail)
   }
  }else if(i===0){
   if(!type)pallet(v,detail);else if(type===1)pipes(v,detail);else hoist(v,detail)
  }else if(i===1||i===11){
   if(!type)traffic(h.color,false,h.s-s,headlamps(h));
   else if(i===1||stageAt(h.s))laneWorks(type===2,v,detail);
   else if(type===1)barrow(v,detail);else awning(v,detail)
  }else if(i===8){
   if(!type)trailTree(false,v,detail);else timber(type===2,v,detail)
  }else if(i===9){
   if(!type)trailTree(true,v,detail);else if(type===1)snowBank(v,detail);else snowBeam(v,detail)
  }else if(type===2){
   if(i===5)survey(v,detail);
   else if(i===6)steamPipe(v,detail);
   else if(stageAt(h.s))iceSurvey(detail);
   else fishRack(v,detail)
  }else if(i===5&&!type)brineWell(v,detail,3.71*(h.brace||0));
  else fracture(i,type===1,v,detail);
  animalPass=light
 }
})();
