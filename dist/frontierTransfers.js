'use strict';
// The last stretch of each ride and the first stretch of the next share
// a site. Each moving part has a fixed station on the course. The time to
// the handoff controls a single action there, even on a very fast lap.
const frontierTransfer=(()=>{
 const pulse=t=>4*t*(1-t);
 const row=(n,part)=>fittings(Array.from({length:n},(_,j)=>part(j)));
 function apron(x,w,h,depth=3){
  box(x,.5*h-.5*depth,0,w,h+depth,10,0x827965,6.08);
  box(x,h,0,w+.611,.311,10,0xbaa78c,6.07)
 }
 function spray(x,y,z,scale,warm=false){
  const old=occlusion;
  for(let j=0;j<4;j++){
   const t=mod(time*(warm?.61:1.177)+j*.25,1),w=scale*(.71+1.117*t);
   occlusion=1-(1-old)*pulse(t)*(warm?.136:.257);
   draw(softPuff,x+Math.sign(x)*t*.54*scale,y+scale*t*(warm?2.44:.617),z+.623*scale*sin(2.423*j),
        w,w*(warm?1.63:.834),w*1.23,warm?0xaaa19c:0xcfe5ef,8.31)
  }
  occlusion=old
 }

 // The harbour opens on a freighter moored alongside the final quay.
 // Its hull sits in the basin. Solid rubber fenders protect the jetty
 // and each spring line runs from a fairlead to the nearest bollard.
 const carrier=hullMesh([[-24,0,0,2.2],[-23.7,3.7,3.457,1.71],[-21,5.198,3.64,1.71],
  [-16,5.437,3.695,1.747],[13,5.444,3.698,1.747],[19,4.817,3.921,1.941],
  [23.51,2.817,3.697,2.341],[25,.083,.027,5.886]],14,2,.377);
 const bridgeWindows=row(9,j=>[j*.861-3.445,.013,0,.711,1.037,.157]);
 function freighter(s,near){
  at(16.454,-2.317,0,0,0,0,()=>{
   at(0,0,0,0,0,0,()=>hull(carrier,0x20414c,6.18),1.21,1,1);
   box(0,-1.973,0,11.88,4.867,34.119,0x913c29,6.18);
   for(let j=0;j<8;j++)box(-6.49,2.637,2.911*j-8.446,.219,.737,1.189,0x162634,6.33);
   for(const a of signs){
    const z=12.62*a;
    cyl(-5.424,9.11,z,.541,7.281,0xdd8137,.886,9,6.18);
    girder([-5.41,8.111,z],[-7.433,14.524,z+3.242],.431,.69,0xf4b144,6.18);
    rod([-5.424,12.69,z],[-7.433,14.524,z+3.242],.074,graphite,.984,6);
    rod([-7.433,14.524,z+3.242],[-7.433,10.421,z+3.242],.081,ink,1,6);
    box(-7.433,10.312,z+3.242,.491,.843,.641,oxide,6.18)
   }
   box(0,5.37,-1.136,12.737,.396,40.451,0x994537,6.19);
   for(const a of signs){
    box(a*6.527,4.363,-1.053,.179,.412,35.526,0xe2c898,6.18);
    box(a*4.875,6.071,17.93,.304,1.431,.317,graphite,6.29);
    box(4.817*a,4.486,18.911,.759,.678,.594,graphite,6.29)
   }
   for(let j=-1;j<=1;j++)for(const a of signs){
    const x=a*2.214,b=j+1+(a>0?2:0);
    for(let k=0;k<2+(a>0&&j<1);k++){
     const paint=[0xbf4d2c,0x357675,0x9e5839,0xc98e38,0x5c697b][(k*2+b)%5];
     box(x,6.829+k*2.639,j*9.606+2.947,4.301,2.594,9.48,paint,6.23);
     if(near&&j===1)draw(loadingLocks,x,6.821+k*2.639,17.351,1.587*near,1,.94,alloy,6.29)
    }
   }
   box(0,10.663,-15.773,7.741,10.331,7.538,linen,6.19);
   box(0,15.147,-15.011,9.291,2.599,6.279,limestone,6.18);
   box(0,16.491,-15.111,9.891,.317,6.786,graphite,6.29);
   draw(bridgeWindows,0,15.43,-11.872,1,1,1,0x344858,6.33);
   for(let j=0;j<3;j++)box(-3.869,8.19+1.79*j,-15.77,.17,.673,5.719,0x41575b,1.57);
   cyl(0,19.147,-14.266,.239,5.021,cream,.687,8,6.18);
   at(0,21.634,-14.266,0,time*1.157,0,()=>box(0,0,0,2.89,.372,.297,limestone,6.18));
   for(const j of signs){
    const z=16.751*j;
    cyl(-4.873,6.079,z,.317,1.391,graphite,.974,8,6.29);
    rod([-4.873,6.391,z],[-10.105,3.285+height(s-20.883*j)-height(s),z+4.132*j],.141,0xce9966,1,6,3.63)
   }
  })
 }
 function berth(s,sec,d,near,fine){
  const k=floor(sec.u/10);
  at(0,0,0,0,0,0,()=>{
   seed=(s+1180)*97457;
   coastalRoad(s,sec,k,-1,mod(k*7-3,13),near,fine,null,false)
  },-1,1,1);
  railDeck(0x275264,limestone);
  box(37.791,-6.225,0,64.111,2,10,sea,2.08);
  box(6.264,-3.876,0,2.311,7.782,10,0x786e60,6.07);
  box(7.753,-2.794,.103,1.389,5.386,1.473,ink,4.12);
  if(d===35)plumb(()=>{
   freighter(s,near);
   for(const j of signs){
    const z=j*20.883;
    const h=height(s-z)-height(s);
    cyl(6.349,h+.287,z,.498,2.121,graphite,.911,9,6.29);
    cyl(6.349,h+1.338,z,.731,.211,oxide,.944,9,6.18)
   }
  });
  return true
 }

 // At the hydro plant the counterweight lifts the intake screen. Its
 // lowest edge is above all three lanes through the full stroke.
 const grille=row(18,j=>[j*.598-5.083,0,0,.151,3.427,.177]);
 const gripTeeth=row(9,j=>[0,j*.579,0,.427,.213,.416]);
 function intake(d,clock,near){
  for(const a of signs){
   const x=8.621*a;
   apron(21.777*a,29.711,2.17);
   box(x,4.84,0,4.081,13.968,10,0x797f78,6.06);
   box(a*6.58,5.5,0,.717,12.9,1.898,limestone,6.08);
   box(a*6.21,1.191,0,.487,3.281,10,0x647473,6.18);
   box(x,11.923,0,4.712,.441,10,0xb3b5af,6.09);
   draw(frontierRail,6.545*a,11.97,0,1,.91,1,oxide,6.19);
   if(d===5){
    const rise=step(-1.944,-.243,clock);
    box(a*6.368,9.533,.419,1.817,12.661,2.154,0x9d988a,6.08);
    box(a*5.845,9.029,1.618,.767,11.619,.381,graphite,6.29);
    box(a*5.887,9.103+3.91*rise,1.924,.241,7.541,.271,0xc18c4a,6.19);
    draw(gripTeeth,a*5.887,6.163+4.471*rise,1.941,1,1,1,alloy,6.29);
    at(a*5.914,12.437,2.312,half,0,0,()=>{
     cyl(0,0,0,1.967,.496,oxide,1,12,6.18);
     cyl(0,-.28,0,1.412,.169,graphite,1,12,6.29);
     at(0,-.394,0,0,a*3.378*rise,0,()=>box(0,0,0,1.35,.196,.392,alloy,6.29))
    })
   }else{
    box(6.572*a,5.617,-.813,.991,2.741,5.814,0x223839,6.29);
    box(6.179*a,4.406,-.813,1.019,.433,6.114,0xb4a594,6.06);
    for(let j=-1;j<=1;j++)draw(runnel,6.161*a,4.366,-.81+j*1.589,-.185*a,.131,1.587,0x9bdbed,5.71);
    for(let j=-1;j<=1;j++)draw(softPuff,5.326*a,.101,j*1.53-.813,1.159,.681,2.716,0xb4e1ed,1.805);
    if(near)spray(5.719*a,.116,-.8,1.069*near)
   }
  }
  if(d===5){
   const h=6.897+4.537*step(-1.944,-.243,clock);
   box(0,14.519,.207,13.871,1.423,1.943,graphite,6.18);
   box(0,h,1.235,11.411,3.494,.587,0x2d5864,6.23);
   draw(grille,0,h,1.589,1,1,1,0x85988e,6.29);
   for(const j of signs)box(0,h+j*1.709,1.41,11.817,.471,.683,0xd86229,6.18);
   box(0,h-1.933,1.37,10.338,.101,.317,0xffe0ab,3.93)
  }
  return true
 }

 // A working overshot mill behind the first few houses of the estuary.
 const rim=lathe([[-.5,.416],[-.5,.5],[.5,.5],[.5,.416],[-.5,.416]],28);
 const millBlade=fittings([[0,2.721,0,.239,.893,1.684,.247],[0,1.417,0,.139,2.716,.311]]);
 function waterMill(near){
  box(10.403,4.593,-2.254,8.184,12.691,5.393,0x96684e,6.07);
  draw(pitchedRoof,10.407,11.917,-2.079,1.417,1.479,6.283,oxide,6.18);
  draw(vergeGable,10.411,10.829,.337,8.164,2.443,.277,0x946044,6.07);
  for(let j=-1;j<=1;j++){
   box(10.21+j*2.44,9.26,.489,1.384,1.872,.136,0x395369,1.57);
   box(10.23+j*2.44,8.174,.533,1.846,.241,.517,limestone,6.07)
  }
  box(10.421,7.539,.543,8.427,.371,.451,0x653c29,3.03);
  box(10.421,7.331,.689,8.161,.101,.16,0xe8a456,3.92);
  at(9.118,3.091,1.878,0,0,-time*.737,()=>{
   for(const a of signs)at(0,0,a*.759,half,0,0,()=>draw(rim,0,0,0,6.239,.199,6.239,0xe99c49,3.03));
   for(let j=0;j<14;j++)at(0,0,0,0,0,j*TAU/14,()=>{
    draw(millBlade,0,0,0,1,1,1,0xbc6d32,3.04)
   })
  });
  rod([9.118,3.091,0],[9.118,3.091,3.661],.919,graphite,.946,12,6.29);
  for(const j of signs){
   girder([9.118+j*1.931,-.562,3.294],[9.118,3.296,3.294],.341,.369,0x654630,3.03);
   cyl(9.118+j*1.914,-.201,3.289,.91,1.833,0x716453,.737,8,6.08)
  }
  box(12.323,6.589,1.332,3.947,.241,2.701,0x674635,3.03);
  box(12.328,6.822,1.373,3.94,.249,2.414,0x81c9e4,5.71);
  draw(runnel,10.417,6.769,1.816,-.076,.026,1.061,0x8dcedf,5.71);
  draw(runnel,12.144,3.037,1.864,.061,.093,1.177,0x8dcedf,5.71);
  if(near){
   spray(10.314,5.919,1.827,.697*near);
   spray(12.497,.111,1.892,1.194*near)
  }
 }
 function millQuay(d,near,fine){
  for(const a of signs)at(0,0,0,0,0,0,()=>{
   apron(26.011,17.73,.469);
   if(a>0){
    if(d===25)at(-1.441,0,0,0,0,0,()=>waterMill(near),1.276,1.276,1);
    else{
     apron(14.217,6.481,.58);
     draw(frontierRail,11.316,.693,0,1,.891,1,0x64432f,3.03);
     for(const j of signs)cyl(10.547,.039,j*3.69,.454,3.341,0x6e4a2f,.887,7,3.03)
    }
    return
   }
   apron(12.393,10.218,.548);
   harbourHouse(9.074,.678,d===15?3:2,d===15?0xab7d56:0xc59064,0x384442,near,fine);
   draw(frontierRail,7.424,.634,0,.914,.876,.714,0x684e33,3.04);
   if(a<0&&d===5)onlooker(7.981,.703,1.971,8)
  },a,1,1);
  return true
 }
 // Ibises lift out of the tidal shallows on broad, asynchronous strokes.
 // The legs trail after liftoff. No bird flies down a playable lane.
 function ibis(t,seed){
  const wings=step(.001,.194,t),red=seed%3?0xde482e:0xffac6c;
  hull(gullBody,red,5.37);
  rod([0,-.011,.213],[0,.363,.533],.156,red,.666,7,5.37);
  draw(pebble,0,.378,.561,.237,.252,.266,red,5.37);
  rod([0,.379,.658],[0,.337,.944],.091,ink,.613,7);
  rod([0,.337,.944],[0,.234,1.074],.058,ink,.196,6);
  for(const a of signs){
   rod([.103*a,0,0],[a*.109,-.487+.341*wings,-.761*wings],.043,0x8e3e2a,.616,6);
   const stroke=1.277*(1-wings)+wings*(.814*sin(time*9.124+seed)+.171);
   at(.083*a,.011,0,0,a*(1-wings)*1.437,a*stroke,()=>{
    wing(gullArm,a,red,5.37);
    at(a*.722,.029,-.062,0,0,-a*.261,()=>wing(gullHand,a,0x3a2933,5.37))
   },1,.331+.669*wings,1)
  }
 }
 function wetland(s,d,near){
  const timeTo=(D-s)/speedAt(s);
  for(const a of signs)at(0,0,0,0,0,0,()=>{
   draw(softPuff,13.611,-.98,0,15.07,4.297,14.793,0x5b6434,3.45);
   draw(pebble,7.791,-.449,1.487,4.831,1.144,7.114,0x6a633a,3.45);
   draw(riverReeds,7.688,.014,-.977,3.183,1.483,5.41,0x82904a,3.51);
   if(near)draw(broadLeaves,9.133,.293,2.174,3.871,1.991*near,3.884,0x72883e,3.51);
   if(d===-15||d===-35){
    for(let j=0;j<2;j++){
     const v=(s%13)+a*2+j;
     const t=step(-1.931+.183*j+.181*a,.247+.134*j,timeTo);
     const x=6.103+.481*t-13.261*step(.631,1,t);
     // Separate the two banks in depth and height as the flocks cross.
     const h=.511+t*(9.673+.721*sin(v)+1.751*a);
     at(x,h,3.834*j-2.183+3.769*a-9.754*t,-.346*pulse(t),-2.671+.871*t,.183*sin(v)*t,()=>ibis(t,v),1.28)
    }
   }
   if(d===-45||a<0&&d===-15)palm(12.728,.511,-1.312,7.118+a,1)
  },a,1,1);
  return true
 }

 // Brine concentrates as it descends the scalloped terraces. The raised
 // lips and submerged ledges share the same contour as the coloured pools.
 const poolPoint=(a,r,y)=>{
  const scallop=r*(1+.083*sin(4*a)+.063*cos(6*a));
  return [scallop*sin(a),y,scallop*cos(a)]
 };
 const lip=surface(17,6,(j,a)=>poolPoint(a,[0,.987,.931,1.021,.967,.886,.729][j],
   [-.3,-.28,.718,.914,1,.988,.51][j]+.026*sin(6*a+j)));
 const brine=surface(13,1,(j,a)=>poolPoint(a,.921*(1-j),.916));
 // An inflated parafoil, including the lower skin. Each suspension line
 // uses the same wing-tip coordinates as the outer rib.
 const foil=surface(10,14,(j,t)=>{
  const u=j/7-1,v=1-u*u;
  const k=j===0||j===14?.013:.728+.272*v;
  return [3.714*u,.991*v-.261*k*sin(t),k*(.533*v+1.219*cos(t))]
 });
 function kite(d,clock,a,tint){
  const phase=.159*d,release=step(-1.489,.118,clock);
  const h=7.742+.916*sin(time*.937+phase)+1.844*release;
  // Concrete anchor block and twin-power lines, clear of the salt rims.
  box(6.071,.287,0,.971,.817,1.367,0xc8c1ad,6.08);
  box(6.071,.737,0,.661,.316,1.021,graphite,6.29);
  let wing;
  at(10.311+.926*sin(time*.697+phase),h,-1.313,.873+.284*release,.113*a,
     .422+.283*sin(1.39*time+phase),()=>{
   wing=M;
   draw(foil,0,0,0,1,1,1,tint,3.63);
   for(let j=-2;j<=2;j++){
    const u=j/3,v=1-u*u;
    at(3.714*u,.991*v,.533*v,0,0,-.493*u,()=>{
     draw(pebble,0,-.069,0,j%2?.331:.078,.451,1.847+.61*v,j%2?linen:graphite,3.63)
    })
   }
  });
  for(const j of signs){
   const x=6.071+ j*.237;
   rod([x,.757,0],mount(wing,3.714*j,0,0),.027,0x483d32,1,5);
   rod([x,.757,0],mount(wing,1.857*j,.659,.369),.019,cream,1,5)
  }
 }
 function mineral(s,d,clock,near){
  for(const a of signs)at(0,0,0,0,0,0,()=>{
   const v=mod(floor(s/10)+3*a,5);
   const height=step(-73,17,d)*step(109,34,d);
   const h=.647+.417*height+.181*sin(s);
   const count=(d<-40||d>60?1:2)+(v%2);
   for(let j=0;j<count;j++){
    const x=11.889+6.289*j+1.06*sin(2.34*j+s+a);
    const rise=(h+j*(.974+.887*height))*(1+.329*sin(v*2.31+j));
    const w=4.249+.998*j;
    draw(lip,x,-.216,0,w,rise,6.479,[0xe3d6c0,0xc3ac98,0xd0bfab][j],3.27);
    const c=[0xa54f38,0x15756d,0xdf6f48,0x339fa8,0xbd644c][(v+j)%5];
    draw(brine,x,-.216,0,w,rise,6.479,c,3.17)
   }
   if(d<0){
    box(6.836,-.408,0,.586,1.942,10,0x806045,3.03);
    for(const j of signs)cyl(6.531,.226,j*2.34,.274,1.614,0x7f6348,.931,7,3.03)
   }else if((a>0&&d===15)||(a<0&&d===35)||a>0&&d===65)
    kite(d,clock,a,d===15?0xd54e27:d===35?0x14728e:0xd9972d);
   else if(d>64&&v%2===0){
    draw(saltHeap,8.427,-.273,.479,4.174,2.028+.611*cos(s),6.31,0xeee8d6,3.27)
   }
   if(near&&v>1){
    for(let j=-1;j<=1;j++){
     const x=6.643+.477*sin(v+2.82*j);
     draw(pebble,x,.016,j*2.196,1.361,.374*near,1.411,0xedecdc,3.27)
    }
   }
  },a,1,1);
  return true
 }

 // Fractured cone and glowing channels use identical stations. The
 // lip of each lava channel follows each radial break in the bedrock.
 function flank(i,t){
  const R=[16.1,14.8,12.641,11.3,8.717,6.281,5.344,4.231,3.176,1.848,0];
  const H=[-5,-.421,1.836,2.39,7.331,11.131,14.411,16.381,16.141,14.616,13.521];
  const r=R[i]*(1+.047*sin(4*t)+.049*cos(7*t+i*.18)+.096*sin(5*t+i*.261));
  return [r*sin(t)+.871*sin(i*.56),H[i]+.921*cos(t*4+i*.17)+.537*sin(t*10-i*.19),r*cos(t)]
 }
 const cone=surface(32,10,flank);
 const lava=(()=>{
  const data=[];
  for(let j=0;j<6;j++){
   const a=(j*3-11)*PI/16;
   const point=(i,q)=>{
    const p=flank(i,a);
    const side=sin(i*1.557+j)*.658;
    const n=flank(i,a+Math.sign(side)*PI/16);
    for(let k=0;k<3;k++)p[k]=mix(p[k],n[k],abs(side));
    p[0]+=.144*sin(a)+q*.145*cos(a);
    p[1]+=.131;
    p[2]+=.144*cos(a)-q*.145*sin(a);
    return p
   };
   for(let i=2+j%3;i<8;i++)quad(data,point(i,-1),point(i,1),point(i+1,1),point(i+1,-1))
  }
  return mesh(data)
 })();
 function eruption(clock){
  const t=step(-2.909,-.917,clock);
  draw(cone,19.449,-.537,0,.894,.991,.978,0x68493c,3.45);
  draw(lava,19.449,-.537,0,.894,.991,.978,0xe94c1f,3.92);
  for(let j=0;j<2;j++)spray(18.641,14.408,1.22*sin(j*2.371),2.061+1.119*t+j*.216,true);
  for(let j=0;j<21;j++){
   const f=mod(.638*time+.391*j,1),angle=j*2.39;
   const spread=f*(3.811+1.711*sin(j*3.197));
   const y=15.407+f*(1-f)*(9.871+13.62*t)-2.691*f;
   const r=.138+.198*sin(PI*f);
   draw(gem,19.113+spread*cos(angle),y,spread*sin(angle),r,r*1.511,r,j%3?0xf76322:0xffc465,3.93)
  }
 }
 function vents(s,d,clock,near){
  for(const a of signs)at(0,0,0,0,0,0,()=>{
   const v=mod(floor(s/10)+a,5);
   const h=step(-83,20,d);
   if(a>0){
    draw(stacks[v].stack[0],22.883,-3.911,0,15.138,5.774+5.929*h,17.611,0x583e36,3.45);
    draw(basaltColumns,7.461,-.295,0,1.229,2.213+v*.76,1.567,0x594837,3.45)
   }else{
    if(d===5)plumb(()=>eruption(clock));
    draw(stacks[v].stack[0],9.861,-1.861,0,6.191,2.811+v*.437,11.94,0x503d30,3.45)
   }
   if(near&&v%2===1){
    draw(pebble,6.398,.113,0,2.42,.751,2.537,0x6f5647,3.45);
    draw(pebble,6.366,.337,.14,1.711,.472,1.618,0xd94b17,3.92);
    spray(6.621,.411,.147,.973*near,true)
   }
  },a,1,1);
  return true
 }

 // An eroded span at the lip of the launch. The arch is part of the two
 // walls at either end, with a tilted seam of light stone under the crown.
 const stoneSpan=surface(14,30,(i,t)=>{
  const u=i*PI/30,b=sin(u),x=cos(u),z=sin(t);
  const rough=1+.121*sin(t*3+u*7)+.074*sin(5*t+u*11);
  const r=rough*(3.156+.638*cos(8*u+.969))*(1.131-.134*b);
  return [x*(15.431+r*cos(t)),1.371+b*(10.227+r*cos(t))+.922*sin(3*u-.451)+.649*cos(5*u),-z*r*1.491-1.761*x]
 });
 function narrows(){
  draw(stoneSpan,0,0,0,1,1,1,0xa65a31,2.676);
  for(const a of signs){
   draw(stacks[mod(a+5,5)].stack[0],a*15.941,-43,-1.676*a,16.081,49.021,17.793,0x9e502d,2.676);
   draw(stacks[2].stack[0],a*21.171,-44,.711,13.129,56.319,18.763,0xbf663d,2.676);
   for(let j=-1;j<=1;j++)draw(pebble,a*(14.378+j),5.141-.287*j,1.321*j,6.941,6.147,8.741,
     0xa8552c,2.676)
  }
 }

 // A ridge-to-ridge tramway emerges from the avalanche shelters.
 // Sample the trolley on the same sagging rope we draw, including each
 // join between spans. The cabin is free to rock below its hanger.
 const colonnade=row(6,j=>[0,0,j*1.427-3.567,.264,1,.142]);
 function cableway(clock,near){
  const width=14.512;
  function anchor(x,z=0){return [x,10.968+.00987*x*x,z]}
  const pos=13.911*(step(-2.813,.471,clock)*2-1);
  let p=anchor(-width);
  for(let j=1;j<=12;j++){
   const q=anchor(width*(j/6-1));
   rod(p,q,.098,ink,1,6,6.29);
   if(pos>=p[0]&&pos<q[0]){
    const y=mix(p[1],q[1],(pos-p[0])/(q[0]-p[0]));
    at(pos,y,0,.029*sin(time*2.401),0,.052*sin(time*1.843),cableCab,1.461)
   }
   p=q
  }
  for(const a of signs)at(0,0,0,0,0,0,()=>{
   draw(stacks[2+a].stack[0],19.773,-44,0,18.571,53.684,16.911,0x718292,2.676);
   draw(stacks[2-a].stack[0],26.225,-43,.139,16.813,63.528+2.11*a,21.319,0x79878e,2.676);
   box(17.876,1.996,0,7.812,14.096,8.451,0x716f68,6.08);
   box(17.15,8.336,0,9.513,.638,8.986,limestone,6.06);
   box(19.174,11.416,0,6.871,5.514,8.514,0x98503b,6.18);
   box(15.727,10.967,0,.109,4.606,3.337,0x142331,6.06);
   box(width,13.363,0,4.069,.531,.357,graphite,6.29);
   for(const j of signs){
    girder([15.014,6.317,j*3.641],[12.792,8.203,j*3.641],.469,.412,0x7f9399,6.29);
    box(13.183,11.179,j*3.679,.457,5.173,.453,0xad4d2a,6.18);
    box(16.315,11.275,j*4.256,5.297,2.177,.181,0x2a4958,3.84);
    box(16.421,10.091,j*4.367,5.584,.194,.132,0xf6b246,3.92)
   }
   box(16.979,13.965,0,9.959,.807,9.617,graphite,6.29);
   box(17.217,14.293,0,10.161,.514,9.746,0xe4f0fd,2.69);
   box(11.936,13.969,0,.114,.14,8.584,0xffb348,3.92);
   if(near){
    for(const j of signs){
     draw(colonnade,12.594,9.136,j*2.863,.393,1.013*near,.311,graphite,6.29);
     box(12.594,9.593,j*2.863,.177,.163*near,2.356,0xbb542b,6.18)
    }
   }
  },a,1,1)
 }

 // A hanging glacier fractures into fluted blue columns, then opens
 // out onto the fjord. The upper ring swells into an overhanging lip.
 const serac=surface(9,5,(j,t)=>{
  const r=[1.141,.753,.844,1,.821,.001][j];
  const y=[-.263,.167,.427,.84,.995,.991][j];
  const u=r*(1+.093*sin(4*t+.23*j)+.124*cos(6*t-.19*j));
  return [u*sin(t)-.102*y,y+.058*cos(3*t+j*.123),u*cos(t)]
 });
 function icefall(s,d,near){
  for(const a of signs)at(0,0,0,0,0,0,()=>{
   const wall=step(-82,-31+17*a,d)*step(36+21*a,-11+11*a,d);
   const v=mod(floor(s/10)+2*a,5);
   const shelf=4.564+wall*(12.744+3.25*sin(4.187*v));
   draw(stacks[v].stack[0],17.758,-4,0,13.143,shelf+3.341,16.886,0x49819d,2.64);
   for(let j=0;j<2;j++){
    const phase=s+j*4.719+a*2.681;
    const w=1.563+.638*wall+.453*sin(2.176*phase);
    const tilt=-.086+.251*sin(phase*3.151);
    const h=shelf*(.747+.362*sin(phase))*(j===0?.817:1);
    const x=9.919+1.127*cos(phase)+.739*w+max(0,tilt*h);
    const z=5.071*(j-.5)+.34*sin(phase);
    at(x,-.279,z,.147*cos(phase*2),.479*sin(phase),tilt,()=>{
     draw(serac,0,0,0,w*1.401,h,3.628,fade(0x417993,0xa5e7f1,(v+j)/7),2.64);
     draw(pebble,-.141,h*.969-.061,0,w*2.419,h*.167,6.116,0xe1f6ff,2.69)
    })
   }
   draw(softPuff,10.447,-.466,0,10.631,2.614+1.821*wall,14.261,0xcde6f9,2.69);
   if(v%2&&wall>.57)pressureRidge(floor(d/10),v,1.331+1.762*wall);
   if(near){
    draw(pebble,6.368,-.041,-2.781,2.35,near*(1.124+.316*cos(s)),3.147,0x99bdd4,2.64);
    if(v%2===0)spray(6.371,.537,-1.14,1.213*near)
   }
  },a,1,1);
  return true
 }

 // The thaw opens onto a herd browsing at the tree line. Each animal
 // turns at its own approach distance. Only the neck and head animate,
 // so the short winter hooves never skate against the ice.
 const flankFur=hullMesh([[-.849,.014,.037,1.161],[-.674,.244,.281,1.116],
  [-.359,.293,.361,1.056],[.167,.278,.357,1.033],[.514,.263,.358,1.105],
  [.661,.232,.273,1.119],[.784,.041,.024,1.154]],10);
 const muzzle=hullMesh([[-.211,.016,.029,.014],[-.087,.154,.211,.074],[.147,.141,.174,.044],
  [.339,.088,.113,-.023],[.471,.072,.076,-.041],[.493,.014,.023,-.052]],10);
 function deer(s,v,x,z,scale,buck,near){
  const fur=buck?0x9a6238:0xab7347;
  const phase=x*.747+s+z;
  const alert=step(-1.183-.231*cos(phase),-.517,(D-s+z)/speedAt(s));
  const turn=-.917-.401*cos(phase);
  at(x,.016,z,0,turn,0,()=>{
   hull(flankFur,fur,3.62);
   draw(pebble,0,1.088,-.731,.366,.42,.216,0xe3d5b8,3.62);
   rod([0,1.31,-.721],[0,1.093,-.934+.078*sin(phase+4*time)],.136,fur,.672,7,3.62);
   for(const a of signs)for(const j of signs){
    const toe=.551*j+.093*a+.079*sin(j+v);
    const hip=[.193*a,1.11,j*.493];
    const knee=[.218*a,.519,toe-.118+(j<0?-.084:.048)];
    const foot=[a*.211,.061,toe];
    rod(hip,knee,j<0?.276:.211,fur,.324,7,3.62);
    rod(knee,foot,.094,0x583a2d,.733,6,3.62);
    draw(pebble,foot[0],.041,toe+.027,.12,.127,.184,ink)
   }
   at(0,1.159,.492,0,-.154*alert,0,()=>{
    const t=mix(-.814,buck?1.183:.998,alert)+.047*sin(phase+3*time);
    const y=.796*sin(t),z=.796*cos(t);
    rod([0,0,0],[0,y,z],.516,buck?0x614031:fur,.547,9,3.62);
    at(0,y,z,mix(.954,.358,alert),alert*(-1.31-turn+.143*sin(phase+2*time)),0,()=>{
     hull(muzzle,fur,3.62);
     draw(pebble,0,-.053,.461,.174,.141,.167,ink);
     for(const a of signs){
      const ear=.271+.033*sin(phase+6*time+a);
      rod([a*.107,.129,-.079],[a*ear,.278,-.196],.122,fur,.121,6,3.62);
      if(near){
       draw(pebble,a*.128,.103,.136,.066*near,.061,.069,ink);
       draw(pebble,a*.259,.226,-.161,.059*near,.114,.089,linen)
      }
      if(!buck)continue;
      let p=[a*.079,.152,-.041];
      for(let j=0;j<4;j++){
       const q=[a*(.246+.217*j-.045*j*j),.344+.187*j,-.076-.23*j+.039*j*j];
       rod(p,q,.073-.011*j,0xd3be92,.817,6,3.03);
       if(j)rod(p,[p[0]+.114*a,p[1]+.163,p[2]+.222],.051,0xd3be92,.067,5,3.03);
       p=q
      }
     }
     if(near&&alert>.91){
      const old=occlusion;
      for(let j=0;j<3;j++){
       const r=mod(time*.861+phase+.194*j,1);
       occlusion=1-(1-old)*near*pulse(r)*.316*step(.913,1,alert);
       const w=.286+.511*r;
       draw(softPuff,.073*r,-.081+.419*r*r,.731+r*.651,w,w*.694,w,0xddf1fa,8.31)
      }
      occlusion=old
     }
    })
   })
  },scale)
 }
 function forestEdge(s,d,near){
  for(const a of signs)at(0,0,0,0,0,0,()=>{
   const v=mod(floor(s/10)+3*a,7);
   draw(softPuff,15.814,-.197,0,12.822,2.918,15.317,0xc9dde9,2.69);
   if(v%3!==1)plumb(()=>slopeFir(13.215,.09,1.54*cos(v),9.472+v*.893,true,.652));
   if(d>0){
    const thaw=step(-5,42,d);
    draw(pebble,8.764,-.156,1.332,5.67,1.87,10.74,0x897762,3.45);
    draw(softPuff,8.903,.162,1.211,5.929,1.62-.774*thaw,10.634-3.46*thaw,0xe0f0fb,2.69);
    if(v%3===1){
     rod([6.734,.127,-3.731],[8.69,.913,3.193],.633,0x7b563d,.941,8,3.03);
     rod([8.69,.913,3.193],[8.708,.918,3.276],.568,0xa9815b,.981,8,3.03)
    }
    if(near)draw(riverReeds,6.063,-.041,-1.291,1.384,.816*near,2.641,0x72803d,3.51);
    return
   }
   const buck=a>0&&d===-35||a<0&&d===-65;
   const calf=a<0&&d===-15||a>0&&d===-55;
   if(buck||calf){
    deer(s,v,7.979,.414,1.224,buck,near);
    if(calf)deer(s,v+1,7.381,-1.787,.789,false,near);
    if(near)draw(riverReeds,6.436,-.019,1.279,1.147,.462*near,.972,0x96814b,3.51)
   }else{
    draw(pebble,8.526,-.127,1.812,5.173,1.418,6.373,0xe0ecf3,2.69);
    if(v%4===0)snowMarker(5.596,-1.211)
   }
  },a,1,1);
  return true
 }

 // Retractable market shades run in pairs of steel tracks. At the
 // restraints the fabric is taut, between them the folds deepen as
 // their spacing shortens. Drips fall outboard of the riding surface.
 const canvas=surface(6,16,(i,t)=>{
  const u=i/16;
  const fold=.138*sin(i*half);
  return [-u,(fold-.173*sin(PI*u))*sin(t)**2+.041*sin(t),3.119*cos(t)]
 });
 function marketShade(s,d,a,v,h,tint,near){
  const x=6.241,roof=6.451+.417*sin(d*.073);
  const t=step(-.883,-.117,(D-s)/speedAt(s));
  const reach=5.794-3.738*t+.288*sin(s+a);
  for(const j of signs){
   const z=3.119*j;
   box(x,.5*(roof+h),z,.152,roof-h+.347,.164,graphite,6.29);
   box(x,h+.41,z,.365,.85,.356,0x84715f,6.08);
   girder([x,roof-.914,z],[x+1.683,roof,z],.121,.156,0x804b37,6.18);
   box(x+1.817,roof,z,3.881,.211,.243,0x985233,6.18);
   if(a>0)box(0,roof,z+.071*j,2*x,.091,.102,0x32424a,6.29);
   if(near&&skyState.rain>.046){
    for(let i=0;i<4;i++){
     const w=.046*near*sqrt(skyState.rain);
     const f=mod(1.173*time+.247*i+v*.42,1);
     draw(gem,x-.192+.042*sin(i*5.19),roof-(roof-h-.32)*f*f,z+.083*sin(i*7.14),w,.771*f,w,ice,1.805)
    }
   }
  }
  draw(canvas,x,roof,0,reach,1+1.471*t,1,tint,3.63);
  box(x-reach,roof-.041,0,.127,.133,6.441,0xe0c4a1,6.18);
  box(x,roof,0,.386,.439,6.477,0x9b5040,6.18);
  box(x-.154,roof-.216,0,.162,.147,6.116,0xffb068,3.93)
 }
 function oldArcade(s,d,near,fine){
  const h=.229+1.091*step(-3,-44,d);
  for(const a of signs)at(0,0,0,0,0,0,()=>{
   const v=mod(floor(s/10)+a,7);
   const tint=[0xad4032,0x275e6e,0xd48e38,0xad5535,0x13665f,0x923f38,0xc86a41][v];
   const cut=d<0?5.729:4.79;
   apron(cut+5.82,11.646,h-.153,2.187);
   box(cut,h-.143,0,.251,.337,10,limestone,6.06);
   if(d<0||v%2)plumb(()=>harbourHouse(9.514,h-.265,3,0x947261,graphite,near,fine));
   else plumb(()=>at(.881,h-.218,0,0,0,0,()=>marketShop(v,near,fine)));
   if(d<0||v%2){
    draw(marketCanopy,8.203,h+3.187,0,1.326,1,1.147,tint,3.63);
    box(6.658,h+2.678,0,.111,.443,8.641,tint,3.63);
    box(6.653,h+2.453,0,.122,.074,8.581,0xffad59,3.93);
    box(8.271,h+.454,0,1.299,.977,6.487,0x855634,3.03);
    box(8.267,h+.966,0,1.619,.131,6.614,0xcd8e55,3.04);
    if(near)for(let j=-2;j<=2;j++){
     const z=j*1.281,k=mod(j+v,3);
     box(8.216,h+1.127,z,1.428,.256*near,1.232,0x9d694a,3.04);
     draw(pebble,8.127,h+1.317,z,1.201,.424*near,1.143,[0xf89523,0x95a942,0xc13229][k],3.62)
    }
   }
   marketShade(s,d,a,v,h,tint,near);
   if(v===1||v===6)onlooker(6.733,h,1.113,12+v,'visitor',-half)
  },a,1,1);
  return true
 }

 // A reach stacker makes the last lift of the shift. The pivot and
 // two hydraulic cylinders share the same articulated head as the load.
 function reachStacker(clock,near,fine){
  const lift=step(-1.642,-.343,clock);
  const x=7.651+.351*lift,y=.216+4.371*lift;
  const paint=0xe69d31;
  yardContainer(x,y,0,0xab3e27,near,fine);
  box(x,y+2.814,0,1.913,.464,9.761,paint,6.19);
  box(x,y+3.119,0,1.581,.314,5.84,graphite,6.29);
  for(const a of signs){
   box(x,y+2.793,a*4.521,2.979,.449,.449,graphite,6.29);
   box(x-1.262,y+2.924,a*4.519,.24,.271,.463,cream,1.85);
   box(x-1.499,y+2.806,a*4.514,.124,.126,.311,0xffce75,3.93)
  }
  const head=[x,y+3.679,0],pivot=[15.893,2.856,0];
  cyl(x,y+3.386,0,.867,.821,graphite,.967,9,6.29);
  girder(pivot,head,.639,.741,paint,6.18);
  girder(pivot,pivot.map((p,i)=>mix(p,head[i],.623)),.761,.849,0xbf7622,6.19);
  for(const a of signs){
   const attach=[mix(pivot[0],x,.597),mix(pivot[1],head[1],.597),a*.39];
   const socket=[13.117,1.718,a*.526];
   const joint=socket.map((p,i)=>mix(p,attach[i],.517));
   rod(socket,joint,.293,paint,1,8,6.18);
   rod(joint,attach,.176,alloy,1,8,6.29);
   box(pivot[0],2.221,a*.424,.771,1.567,.211,graphite,6.29)
  }
  rod([15.892,2.856,-.679],[15.892,2.856,.679],.297,alloy,1,8,6.29);
  at(13.576,0,0,0,half,0,()=>{
   box(0,1.367,0,2.947,1.223,6.522,0x393e42,6.29);
   box(0,1.894,.449,3.452,.818,6.128,paint,6.19);
   box(0,1.109,3.486,3.521,1.797,.884,graphite,6.29);
   for(const a of signs){
    for(const j of signs)tire(a*1.438,.918,j*2.176,.921,.794,paint);
    box(a*1.719,1.983,.327,.227,.197,5.641,ink);
    box(a*1.848,1.928,.266,.039,.119,4.269,0xffb14a,1.84);
    box(a*1.486,2.186,-2.766,.387,.269,.247,0xffd05b,3.93)
   }
   // Fork-side cab, offset from the boom for a clear view of the corners.
   box(-1.124,2.468,-.841,1.322,.619,2.406,graphite,6.29);
   box(-1.132,4.142,-.864,1.392,.197,2.548,paint,6.19);
   box(-1.115,3.337,.236,1.204,1.597,.139,0x314959,6.33);
   for(const a of signs)for(const j of signs)
    box(-1.142+a*.571,3.329,-.886+j*1.037,.131,1.616,.148,ink);
   at(-1.157,2.981,-.811,0,PI,0,()=>{
    draw(shirt,0,.189,0,.564,.613,.384,0xe9681d,3.63);
    guestHead(.643,.044,0x9e6843,0x372920,0,near,true);
    for(const a of signs)rod([a*.199,.306,0],[a*.236,.107,.511],.131,0xc66823,.731,6,3.61);
    box(0,.026,.581,.951,.181,.331,graphite,6.29)
   });
   cyl(-1.574,4.343,-.061,.253,.224,0xf09932,.714,8,3.93)
  })
 }
 function loadingBay(d,clock,near,fine){
  for(const a of signs)at(0,0,0,0,0,0,()=>{
   apron(14.983,19.712,.037,1.147);
   if(a>0){
    if(d===-25)reachStacker(clock,near,fine);
    if(d===-15||d===-35){
     box(10.417,.198,0,10.214,.028,.179,0xd6a052,1.84);
     for(const j of signs){
      cyl(6.079,.849,j*2.612,.316,1.339,oxide,.861,8,6.29);
      cyl(6.079,1.121,j*2.612,.318,.211,limestone,.981,8,1.84)
     }
    }
    yardContainer(20.146,.194,0,0x3b5966,0,0)
   }else{
    const v=mod(d,7);
    for(let j=0;j<=v%3;j++)yardContainer(10.719,.194+2.591*j,0,
      [0xad4b2f,0x335c67,0xb67d39][(j+v)%3],near,0);
    draw(frontierRail,5.813,.227,0,1,.868,.976,graphite,6.29);
    if(d===-15)onlooker(7.389,.193,2.521,8,'crew')
   }
  },a,1,1);
  return true
 }
 return function frontierTransfer(s,sec,branch){
  if(branch||min(sec.u,sec.end)>104)return false;
  const d=sec.u<sec.end?sec.u:-sec.end,edge=s-d;
  if(!edge)return false;
  const i=d>0?frontierOrder[mod(sec.slot-1,12)]:sec.index;
  const dist=abs(s-D)/(.64+.36*geomDetail);
  const near=step(68,26,dist),fine=step(37,13,dist);
  const clock=(D-edge)/speedAt(edge);
  switch(i){
   case 0:if(d>0&&d<68)return berth(s,sec,d,near,fine);break;
   case 1:if(d>0&&d<20)return intake(d,clock,near);break;
   case 4:if(d>0&&d<31)return millQuay(d,near,fine);break;
   case 3:if(d<0&&d>-54)return wetland(s,d,near);break;
   case 2:if(d>-60&&d<100)return mineral(s,d,clock,near);break;
   case 5:if(d>-48&&d<58)return vents(s,d,clock,near);break;
   case 6:if(d===35){plumb(narrows);return true}break;
   case 7:if(d===-25){plumb(()=>cableway(clock,near));return true}break;
   case 9:if(d>-70&&d<50)return icefall(s,d,near);break;
   case 10:if(d>-80&&d<40)return forestEdge(s,d,near);break;
   case 8:if(d>-30&&d<40)return oldArcade(s,d,near,fine);break;
   case 11:if(d>-50&&d<0)return loadingBay(d,clock,near,fine);break;
  }
  return false
 }
})();
