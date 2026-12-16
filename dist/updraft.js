'use strict';
// Two birds trail the leader in a shallow V on the same updraft.
// Keep the feathers inside one lane. The birds bank against the thermals
// on their own clocks, independent of the camera and of closing speed.
const kiteChest=hullMesh([[-.659,0,0,.03],[-.377,.116,.108,-.021],[-.084,.177,.192,-.016],
 [.213,.198,.197,.015],[.37,.152,.154,.094],[.531,.087,.09,.152],[.551,0,0,.17]],16);
const kiteWing=loft([[-.058,.073,.234], [.129,.106,.353,.013],[.413,.087,.388,.032],
 [.62,.079,.344,.044],[.789,.052,.281,.071]],16);
const kiteWrist=loft([[-.067,.057,.267,.019],[.101,.074,.274,.011],
 [.276,.044,.259,-.068],[.452,.03,.153,-.134],[.514,0,0,-.179]],14);
const kiteFeather=loft([[-.039,.017,.084],[.103,.022,.082,-.024],[.291,.016,.064,-.086],
 [.398,.009,.024,-.113],[.439,0,0,-.123]],8);
function cliffKite(t,coat,breast,near,level=0){
 const moon=1-skyState.day;
 const shoulder=fade(breast,0xffe9b8,.94*moon);
 const flap=sin(t*6.9),glide=step(-.72,.546,sin(t*2.519));
 const arm=mix(.31+.19*glide+flap*(.368-.237*glide),.179+.064*flap,level);
 const wrist=mix(.328*sin(t*6.9-1.203)-.506+.11*glide,-.326,level);
 const tips=0x171927,ink=0x18131b;
 hull(kiteChest,coat,5.37);
 at(0,.047,.314,.31,0,0,()=>draw(crown,0,0,0,.358,.357,.486,shoulder,5.4));
 draw(crown,0,.18,.463,.318,.292,.342,0xfce7ba,5.38);
 rod([0,.184,.515],[0,.161,.702],.139,0xffae28,.357,9,5.44);
 rod([0,.163,.691],[0,.101,.693],.05,0x853b21,.35,8);
 for(const a of signs){
  if(near>.01){
   at(a*.107,.204,.553,0,a*.581,-a*.309,()=>{
    draw(crown,0,0,0,.166,.065,.091,ink,5.44);
    ball(0,.013,.041,.046,.035,.023,0xffbc38,5.43);
    ball(0,.013,.052,.018,.019,.012,ink)
   },near);
   at(a*.065,.066,.579,0,-a*.413,-a*.34,()=>draw(crown,0,0,0,.022,.11,.017,ink))
  }
  // Shoulder, elbow, wrist and individual swept flight feathers.
  at(a*.042,.031,-.027,.321+.086*flap,0,a*(arm+a*.09*sin(2.12*t)),()=>{
   wing(kiteWing,a,coat,5.32);
   at(.35*a,.047,.26,0,-.084*a,0,()=>draw(crown,0,0,0,.729,.136,.254,shoulder,5.43));
   at(.394*a,.083,.128,0,-.074*a,0,()=>draw(crown,0,0,0,.659,.092,.153,0xf8e7c3,5.39));
   if(near>.01)for(let i=0;i<7;i++){
    const y=.157+.082*i;
    at(y*a,.018,.043,-.113,-a*(.076*i),0,()=>{
     draw(sphere,0,0,-.271,.139*near,.091*near,(.412-.007*i)*near,i>3?tips:coat,5.37)
    })
   }
   at(a*.749,0,.071,-.174,a*.168,a*wrist,()=>{
    wing(kiteWrist,a,tips,5.37);
    at(.087*a,.019,.027,0,.278*a,0,()=>draw(crown,0,0,0,.128,.137,.536,0xf0d8a1,5.34));
    for(let i=0;i<6;i++)at(a*(.213-.017*i),.019-.008*i,.169-.073*i,
     .12*sin(t*6+i*.565),a*(.05+.161*i),a*(.116-.021*i),()=>wing(kiteFeather,a,tips,5.37))
   })
  });
  at(.073*a,.012,-.296,-.078,-a*.268,0,()=>{
   draw(crown,0,0,-.356,.286,.085,.839,0x583328,5.38);
   if(near>.01)for(let i=0;i<4;i++)at(0,.011,-.133,0,a*(.099*i-.153),0,()=>{
    draw(sphere,0,0,-.301,.138*near,.056*near,(.781-.098*i)*near,coat,5.37)
   })
  })
 }
}
function mountainFlight(o,s){
 const t=time+o.s,d=s-D,near=step(45,22,d);
 if(o.activity==='glider')return speedWing(t,o.variant,near);
 const warm=o.variant&1;
 const lean=.131*sin(t*2.014);
 // Flatten into a glide at the pass so even the high primary
 // feathers clear a player who just made the climb.
 const level=step(15,4,d),low=1.278+.072*sin(t*2.711)-.083*level;
 at(0,low,0,.064+.087*sin(t*1.765),.069*sin(1.59*t),lean,
  ()=>cliffKite(t,warm?0x392325:0x2b2934,warm?0xd76d26:0xe48a30,near,level),.968);
 for(const a of signs){
  const y=.527+.17*sin(t*1.913+a)-.269*step(13,2,d);
  at(.686*a,y,-1.967+a*.396,.056,.107*a,-a*.178-.617*lean,
   ()=>cliffKite(t+.717*a,0x2a2025,0xbd7134,near),.448)
 }
}

function airFront(h){
 if(!h.type)return 1.17;
 if(h.type===2)return 1.73;
 return h.activity==='glider'?.94:.72
}

// A compact swept delta for the low line. The dark underside and
// staggered tip panels keep it distinct from the higher prop planes.
const speedWingCuts=[
 [0,.074,.889,-.066],[.22,.122,.801,-.043],[.548,.094,.617,.039],
 [.826,.063,.469,.103],[.951,.053,.399,.201],[1.11,.05,.307,.286],
 [1.169,.04,.272,.342],[1.311,.033,.137,.476],[1.338,0,0,.496]
];
const speedCanopy=[[0,4],[4,5],[5,6],[6,8]].map(([a,b])=>loft(speedWingCuts.slice(a,b+1),14));
const flightColours=[0xe12d0e,0xff4912,0xbe2442,0xf05b17];
function speedWing(t,variant,detail){
 const jacket=flightColours[variant%4],side=variant&1?1:-1;
 const roll=side*(.143+.125*sin(t*2.13)),sway=.103*sin(t*1.79);
 at(0,1.329+.082*sin(t*1.571),0,-.288+.037*sin(2*t),PI+.061*sway,roll,()=>{
  for(const a of signs){
   at(0,0,0,0,0,-a*.26,()=>{
    const panel=variant%3===1&&a===-1?0xf47718:jacket;
    for(let i=0;i<4;i++)wing(speedCanopy[i],a,[panel,linen,graphite,panel][i],3.64);
    if(detail>.01)for(let j=1;j<=4;j++){
     const [x,h,w,z]=speedWingCuts[j];
     rod([a*x,h*.11,z-w],[a*x,h*1.026,z],.011*detail,0xfdad63,.608,6,3.62);
     rod([a*x,h*1.026,z],[a*x,h*.11,z+w],.011*detail,0xff9e52,.396,6,3.62)
    }
   });
   rod([a*.075,-.045,-.511],[a*.534,-.607,-.694],.032,alloy);
   rod([0,-.605,-.695],[a*.557,-.607,-.694],.044,ink);
   rod([a*.534,-.607,-.694],[a*1.18,-.317,.339],.016,ink);
   rod([.231*a+sway*.67,-.454,-.384],[.299*a,-.609,-.679],.133,0x242c35);
   rod([.231*a+sway*.67,-.454,-.384],[.082*a+sway,-.373,-.296],.163,jacket,.9,10,3.63);
   ball(.299*a,-.607,-.688,.123,.119,.099,graphite);
   rod([0,-.058,-.228],[sway+a*.12,-.348,-.143],.033,carbon)
  }
  at(sway,-.367,-.011,0,-.127*sway,.34*roll,()=>{
   draw(crown,0,-.026,.213,.346,.341,1.539,0x17202a,3.61);
   draw(crown,0,.008,-.263,.431,.362,.727,jacket,3.66);
   ball(0,.071,-.665,.354,.377,.405,cream);
   ball(0,.065,-.795,.321,.209,.297,0x223447,3.82);
   if(detail>.01)for(const a of signs){
    rod([a*.084,.072,-.542],[a*.156,.066,-.245],.038*detail,carbon);
    ball(a*.145,.063,-.647,.084*detail,.13*detail,.132*detail,jacket)
   }
  })
 })
}
