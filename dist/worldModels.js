'use strict';
// Section profiles are shared, indexed meshes. Stations run along the
// length of a body. Width, depth and centre offset interpolate at each ring.
function hullMesh(stations,sides=20,steps=2,shape=1){
 const curve=v=>Math.sign(v)*pow(abs(v),shape);
 return surface(sides,(stations.length-1)*steps,(i,a)=>{
  const j=i/steps,k=min(floor(j),stations.length-2);
  const [,w,h,y]=sampleKeys(stations,j,false);
  return [curve(sin(a))*max(.00001,w),mix(stations[k][0],stations[k+1][0],j-k),
          curve(cos(a))*max(.00001,h)-(y||0)]
 })
}
function hull(body,c,g=4.03,x=0,y=0,z=0){
 at(x,y,z,half,0,0,()=>draw(body,0,0,0,1,1,1,c,g))
}
// Wings use Y as their span, X for thickness and Z for chord.
function wing(mesh,a,c,g=4.01){
 at(0,0,0,0,0,-a*half,()=>draw(mesh,0,0,0,1,1,1,c,g))
}
const gullBody=hullMesh([[-.59,0,0,.053],[-.36,.082,.066,.008],[-.12,.149,.127,.01],
 [.158,.16,.139,.015],[.344,.112,.119,.053],[.451,.074,.091,.103],[.47,0,0,.106]],16);
const gullArm=loft([[-.024,.036,.176,.078],[.17,.058,.265,.064],[.48,.044,.25,.033],[.74,.027,.173,-.028]],13);
const gullHand=loft([[-.073,.029,.193,.004],[.095,.031,.205,-.037],[.292,.021,.142,-.168],[.476,.007,.058,-.311],[.503,0,0,-.332]],13);
function gull(t,c){
 const stroke=t*7;
 hull(gullBody,c,5.37);
 ball(0,.154,.388,.292,.273,.323,linen,5.37);
 rod([0,.145,.483],[0,.121,.747],.093,0xdb8627,.235,9);
 rod([0,.121,.732],[0,.089,.742],.032,0xaa5021,.42,7);
 for(const a of signs){
  ball(a*.117,.187,.456,.046,.048,.04,ink);
  at(0,.038,0,0,0,a*(.119+.52*sin(stroke)),()=>{
   wing(gullArm,a,c,5.37);
   at(a*.696,0,-.028,.1*cos(stroke),0,a*(-.24+.39*sin(stroke-.88)),()=>{
    wing(gullHand,a,0x39454d,5.37);
    for(let j=0;j<5;j++){
     at(a*(.205+.064*j),-.003,-.211-.026*j,0,-a*(.61+.119*j),0,()=>{
      draw(crown,0,0,-.073,.102,.027,.345-.009*j,j>2?0x253541:0x56626b,5.37)
     })
    }
    draw(crown,.27*a,.016,-.119,.146,.023,.086,cream,5.37)
   })
  });
  at(0,.044,-.333,0,-a*.325,0,()=>draw(crown,0,0,-.17,.152,.036,.417,0xa7a9a3,5.37))
 }
}
const aircraftBody=hullMesh([[-1.581,0,0,.124],[-1.472,.065,.111,.121],[-1.11,.097,.14,.096],
 [-.53,.205,.206,.038],[-.07,.318,.341,0],[.55,.369,.364,-.031],[.99,.352,.327,-.048],
 [1.26,.318,.294,-.039],[1.379,.289,.261,-.03],[1.395,0,0,-.03]],22);
const flightDeck=hullMesh([[-.398,0,0,.197],[-.098,.246,.151,.262],[.241,.309,.196,.309],
 [.48,.294,.178,.317],[.791,.259,.095,.255],[.93,0,0,.216]],16,2,.76);
const aerofoil=loft([[-.089,.072,.441,.046],[.451,.098,.413,.032],[1.108,.06,.346,-.014],[1.343,.034,.309,-.031],[1.406,.018,.22,-.052],[1.417,0,0,-.072]],16,0,.75);
const tailplane=loft([[-.05,.039,.293],[.31,.043,.263,-.021],[.699,.029,.161,-.134],[.781,0,0,-.159]],12);
function propPlane(c){
 hull(aircraftBody,0xe5d5b4);hull(flightDeck,0x264963,3.86);
 const axial=(z1,z2,d,col,g)=>rod([0,-.03,z1],[0,-.03,z2],d,col,1,24,g);
 axial(1.11,1.377,.645,c,4.01);axial(1.378,1.398,.606,graphite,4.12);
 axial(1.387,1.49,.139,alloy,4.2);
 for(const a of signs){
  at(0,.114,0,0,0,a*.064,()=>{
   wing(aerofoil,a,c);
   for(const x of [1.08,1.205])at(a*x,0,-.008,0,0,0,()=>draw(crown,0,0,0,.083,.133,.676,linen,4.04));
   round(a*1.374,0,.021,.063,.091,.21,.03,a<0?0xb02e22:0x218576,3.94)
  });
  at(0,.12,-1.209,0,0,0,()=>wing(tailplane,a,c));
  rod([a*.235,-.249,.437],[a*.477,-.531,.406],.061,alloy,1,9,4.21);
  rod([a*.224,-.213,.753],[a*.477,-.531,.406],.043,graphite);
  rod([a*.417,-.526,.408],[a*.546,-.526,.408],.275,ink,1,18,4.14);
  rod([a*.541,-.526,.408],[a*.559,-.526,.408],.151,alloy,1,12,4.21);
  rod([a*.237,-.188,.632],[a*1.05,.141,.07],.032,alloy,1,7,4.21);
  rod([a*.309,.184,.378],[a*.245,.485,.389],.04,c);
  rod([a*.244,.476,.385],[a*.193,.272,.785],.03,c);
  rod([a*.215,.038,-.456],[a*.103,.096,-1.21],.042,c,.35,7);
  rod([.041*a,-.059,-1.014],[.041*a,-.196,-1.136],.032,graphite)
 }
 rod([-.04,-.21,-1.136],[.04,-.21,-1.136],.141,ink,1,12,4.13);
 at(0,.109,-1.266,-.279,0,0,()=>draw(tailplane,0,0,0,1.41,.857,.988,c,4.02));
 at(0,-.03,1.489,0,0,time*22,()=>{
  for(let i=0;i<3;i++)at(0,0,0,0,0,i*TAU/3,()=>{
   draw(crown,.012,.448,0,.118,.803,.063,0x182128,4.33);
   round(.012,.783,0,.079,.071,.049,.019,yellow,4.03)
  });
  ball(0,0,.063,.237,.237,.334,alloy,4.2)
 })
}
function envelopePanel(cut){
 const rings=[[1.796,.297],[2.144,.398],[2.727,.866],[3.283,1.165],[3.924,1.257],[4.424,1.204],[4.91,.924],[5.24,.45],[5.293,.198],[5.301,0]];
 const o=[];
 for(let j=cut;j<16;j+=2){
  const point=(i,k)=>{
   let [h,r]=sampleKeys(rings,i/2,false);
   const a=TAU*(j+k/4)/16;
   r*=1+.039*sin(PI*k/4);
   return [sin(a)*r,h,cos(a)*r]
  };
  for(let i=0;i<18;i++)for(let k=0;k<4;k++)quad(o,point(i,k),point(i,k+1),point(i+1,k+1),point(i+1,k))
 }
 return mesh(o)
}
const gores=[envelopePanel(0),envelopePanel(1)];
function wickerBalloon(){
 for(let j=0;j<2;j++)draw(gores[j],0,0,0,1,1,1,j?linen:0xb84620,3.66);
 cyl(0,5.29,0,.412,.059,oxide,.951,20,3.63);
 for(const a of signs)for(const b of signs){
  rod([a*.398,.926,b*.389],[a*.181,1.861,b*.191],.028,navy,1,7);
  rod([a*.189,1.807,b*.19],[a*.623,2.834,b*.66],.012,0x68534b,1,6)
 }
 cyl(0,1.81,0,.638,.142,0x473638,1,20,4.12);
 cyl(0,1.47,0,.235,.183,graphite,1,10,4.22);
 draw(crown,0,1.67,0,.162+.021*cos(time*8),.35,.162,orange,3.93);
 round(0,.71,0,.812,.819,.812,.092,0xb17a48,5.53);
 for(let i=0;i<3;i++)round(0,.301+i*.398,0,.866,.079,.862,.034,0x4d3725,4.63);
 for(const a of signs)for(const b of signs)box(.35*a,.731,.408*b,.059,.779,.028,0x643518,4.62);
 rod([-.335,1.346,0],[.335,1.346,0],.049,graphite);
 for(let a of signs)rod([a*.335,1.05,.334],[a*.335,1.346,0],.032,alloy)
}

// Wildlife. Use continuous section sweeps through the spine and separate
// lifting surfaces. Joint roots overlap inside the body throughout the stroke.
const swimmer=hullMesh([[-.552,0,0,.012],[-.49,.079,.084,.016],[-.263,.15,.247,0],
 [-.053,.145,.261,.007],[.19,.091,.157,.007],[.411,.031,.045,.018],[.459,0,0,.018]],10,1);
const fanFin=prism([[-.06,0],[.201,-.204],[.154,0],[.201,.204]]);
function reefFish(phase,c){
 hull(swimmer,c,5.42);
 at(0,.018,.411,0,.514*sin(phase*3),0,()=>at(0,0,0,0,-half,0,()=>draw(fanFin,0,0,0,1,1,.055,c,5.42)));
 for(const a of signs){
  ball(.111*a,.062,-.351,.047,.066,.061,ink);
  at(.116*a,-.023,-.063,.23,-a*.21,0,()=>draw(sphere,a*.039,0,.059,.043,.125,.248,0xde8635,5.42))
 }
 draw(sphere,0,.195,-.011,.053,.183,.49,c,5.42)
}
const carapace=hullMesh([[-.739,0,0,.137],[-.673,.236,.109,.103],[-.455,.441,.217,.097],
 [-.183,.566,.281,.118],[.114,.598,.298,.121],[.423,.533,.258,.093],[.609,.401,.159,.058],[.687,0,0,.052]],24,2);
const flipper=loft([[-.191,.057,.106,.036],[.011,.096,.161],[.201,.081,.16,-.041],[.466,.056,.133,-.162],[.748,.028,.069,-.427],[.796,0,0,-.506]],12);
function seaTurtle(t,shell){
 hull(carapace,shell,5.31);
 draw(crown,0,-.054,0,1.119,.339,1.299,0xdbac6e,5.35);
 rod([0,.063,.423],[0,.104,.789],.258,0x75804e,1.07,12,5.34);
 at(0,.091,.789,.091*sin(t*2.4),0,0,()=>{
  draw(crown,0,.033,.033,.37,.328,.529,0x687344,5.34);
  draw(crown,0,-.043,.074,.329,.18,.461,0xd2b780,5.35);
  for(let a of signs){
   ball(.141*a,.068,.157,.082,.088,.084,0xbb9d66);
   ball(.157*a,.077,.181,.061,.067,.061,ink);
   ball(.048*a,.058,.277,.021,.017,.017,ink);
   rod([a*.126,-.014,.197],[a*.038,-.013,.294],.016,0x56382c)
  }
 });
 for(let a of signs){
  at(.447*a,.005,.392,.093*cos(t*3.2),a*.15,.57*a*sin(t*3.2),()=>{
   wing(flipper,a,0x7d8953,5.34)
  });
  at(.334*a,-.042,-.421,0,-.521*a,.134*a*cos(t*3.2),()=>{
   draw(crown,.101*a,0,-.169,.299,.098,.577,0x647447,5.34)
  })
 }
 rod([0,0,-.567],[0,-.052,-.837],.122,0x778450,.04,8,5.34)
}
const rayBody=hullMesh([[-.903,0,0,0],[-.576,.114,.059,0],[-.114,.392,.165,0],
 [.291,.491,.189,.023],[.591,.379,.097,.031],[.681,0,0,.036]],20);
const rayWing=loft([[-.174,.106,.415,-.057],[.048,.123,.482,.012],[.313,.082,.341,.055],
 [.798,.039,.155,.053],[1.106,.024,.089,.019],[1.187,.006,.016,-.056],[1.193,0,0,-.063]],16);
function eagleRay(t,c){
 hull(rayBody,c,5.39);
 draw(crown,0,-.089,.089,.839,.233,1.17,0xd8dacf,5.35);
 for(let a of signs){
  at(a*.198,0,.019,0,0,a*(.044+.336*sin(t*3.1)),()=>wing(rayWing,a,c,5.39));
  rod([a*.218,.045,.478],[a*.233,.029,.779],.147,0x4f6974,.26,12,5.39);
  ball(.292*a,.134,.376,.134,.081,.181,c,5.39);
  ball(.316*a,.153,.421,.065,.058,.062,ink);
  for(let j=0;j<4;j++)rod([a*.144,-.188,.261-j*.112],[a*.279,-.168,.237-j*.105],.022,0x334142,.59,6)
 }
 let prev=[0,0,-.635];
 for(let j=1;j<=7;j++){
  const u=j/7,next=[u*u*.28*sin(t*3-u*1.73),-.107*sin(u*PI),-.635-1.425*u];
  rod(prev,next,.067-.007*j,navy,.83,7);prev=next
 }
}
const bell=surface(28,9,(i,a)=>{
 const u=i/9,theta=u*half,r=cos(theta)*(.963+.035*sin(12*a)+.027*cos(7*a));
 return [r*sin(a),.816*sin(theta)+.069*cos(12*a)*(1-u),r*cos(a)]
});
function jellyBell(t,c){
 const pulse=sin(t*3),r=1-.074*pulse,h=2.117+.073*pulse;
 at(0,h,0,0,0,0,()=>{
  draw(bell,0,0,0,r,1+.12*pulse,r,c,5.47);
  draw(crown,0,.082,0,r*1.839,.477,r*1.839,fade(c,linen,.43),5.46);
  for(let j=0;j<12;j++){
   const a=j*TAU/12;
   draw(sphere,.821*r*sin(a),-.011,.821*r*cos(a),.221,.173,.221,c,5.46)
  }
 });
 for(let j=0;j<11;j++){
  const a=j*2.39996,length=1.52+.291*cos(6.51*j)+.208*sin(4.51*j),w=j<4?.141:.044;
  const rad=j<4?.327:.799;
  let last=[r*rad*sin(a),h+.078,r*rad*cos(a)];
  for(let k=1;k<=5;k++){
   const u=k*.2,offset=a+.27*u*sin(3.12*t-u*5+a);
   const x=rad*sin(offset)*(1-.157*u)+.089*u*cos(3*t-u*5);
   const next=[x,h-u*length+.078,rad*cos(offset)+.077*u*sin(t*3-u*6)];
   rod(last,next,w*(1-.133*k),fade(c,linen,k*.098),.87,6,5.46);last=next
  }
  draw(gem,...last,.057,.097,.063,0xff9878,1.89)
 }
}
const whaleBack=hullMesh([[-5.164,0,0,0],[-4.873,.95,.849,-.012],[-4.04,1.305,1.143,.035],[-2.451,1.476,1.436,-.038],
 [-.23,1.421,1.455,0],[2.397,1.034,1.091,.124],[4.113,.571,.627,.248],[5.877,.303,.282,.416],[6.763,.197,.159,.46],[6.908,0,0,.455]],28,3);
const whaleFluke=loft([[-.221,.109,.48],[.302,.166,.617],[1.45,.109,.491,.33],[2.21,.062,.339,.744],[2.922,.008,.021,1.418]],14);
const whaleArm=loft([[-.382,.098,.449],[.35,.195,.578],[1.302,.143,.511,.372],[2.452,.114,.399,1.107],[3.44,.051,.214,1.72],[3.68,0,0,1.99]],14);
function cetacean(t){
 at(0,0,0,0,half,0,()=>{
  hull(whaleBack,0x2f5062,5.51);
  draw(crown,0,-.57,-2.213,2.752,2.032,5.68,0xbccbc8,5.52);
  for(let a of signs){
   at(1.131*a,-.333,-1.81,0,0,a*(-.18+.24*sin(t)),()=>wing(whaleArm,a,0x567686,5.51));
   at(0,.463,6.396,.197*sin(t*2),0,a*.101,()=>wing(whaleFluke,a,0x314d58,5.51));
   ball(1.416*a,.027,-2.957,.234,.197,.217,ink);
   ball(1.515*a,.076,-2.967,.045,.045,.053,linen);
   let last=[0,-.18,-5.081];
   for(let j=1;j<=9;j++){
    const u=j/9,p=[a*1.478*sqrt(1-(1-u)**2),-.17-.1*u,-5.03+u*2.56];
    rod(last,p,.051,navy,1,7);last=p
   }
  }
  at(0,1.084,2.53,0,0,0,()=>draw(whaleArm,0,0,0,1,.231,.65,0x314958,5.51));
  for(let j=0;j<5;j++)ball(.053*sin(j*2.4),1.371,-1.37+j*.051,.072,.091,.145,navy)
 })
}

// Marine equipment and cabin fittings. The sails have a curved section
// and a sewn outer edge so that they remain visible from the bow.
const launchHull=hullMesh([[-1.942,0,0,.014],[-1.888,.826,.443,.015],[-1.522,1,.561,.003],
 [-.41,1.097,.629,0],[.63,1.04,.667,.054],[1.35,.789,.604,.118],[1.91,.193,.384,.26],[2.04,0,0,.407]],24,2,.63);
const cutSail=surface(14,12,(i,t)=>{
 const u=i/12,v=(1+cos(t))/2,w=(1-u)*v;
 return [.042+1.52*w,4.45*u+.082*w,.299*sin(v*PI)*(1-u)+sin(t)*.034*(1-u)]
});
function sloop(){
 at(0,.18,0,0,half,0,()=>drawSloopKeel());
 function drawSloopKeel(){
  at(0,0,0,half,0,0,()=>draw(launchHull,0,0,0,.745,.927,.793,linen,3.16));
  at(0,.099,0,half,0,0,()=>draw(launchHull,0,0,0,.759,.933,.477,0x215871,3.13))
 }
 cyl(0,2.937,0,.079,5.54,ink,.59,10);
 round(0,.604,0,1.681,.421,1.041,.202,linen);
 for(const a of signs){
  round(0,.676,a*.518,1.259,.193,.053,.024,0x293c46,6.33);
  rod([0,5.56,0],[a*1.59,.57,0],.023,alloy,1,5);
  const h=a>0?.816:1;
  draw(cutSail,0,1.074,0,a*.908,h,a,a>0?vermilion:linen,3.62);
  rod([0,1.074,0],[a*1.46,1.151,0],.049,graphite)
 }
}
function buoy(){
 cyl(0,.018,0,.623,.237,graphite,1,16,3.16);
 cyl(0,.196,0,.593,.383,orange,.63,16,3.13);
 cyl(0,.291,0,.481,.117,cream,.86,16,1.85);
 cyl(0,.403,0,.394,.05,carbon,.93,16);
 ball(0,.487,0,.158,.197,.158,orange,3.92);
 for(const b of signs)rod([b*.117,.396,0],[b*.065,.565,0],.025,alloy,1,6,6.51)
}
function transferMarker(x,y,z){
 at(x,y,z,0,time*1.51,0,()=>{
  draw(gem,0,0,0,.104,.165,.104,turq,-.51);
  for(const a of signs)rod([0,a*.024,0],[0,a*.055,0],.122,0xeab356,.587,8,6.82)
 })
}
function channelBoom(){
 rod([-1.299,.279,0],[1.299,.279,0],.244,carbon);
 for(let i=-1;i<=1;i++){
  const p=(v,y=.282,z=0)=>[i*.819+v,y,z];
  rod(p(-.384),p(.384),.826,0xb94120,1,20,3.16);
  for(let a of signs){
   rod(p(a*.171),p(a*.28),.84,yellow,1,20,1.89);
   rod(p(a*.331),p(a*.38),.856,ink,1,20,3.16);
   rod(p(a*.178,.542),p(a*.16,.78),.049,carbon)
  }
  rod(p(-.178,.78),p(.178,.78),.055,carbon)
 }
}
function cableCab(){
 rod([0,0,0],[0,-1.12,0],.12,ink);
 rod([-.29,-.041,0],[.29,.041,0],.162,alloy,1,10,6.51);
 round(0,-1.71,0,2.19,1.78,1.48,.32,berry,4.01);
 round(0,-1.52,0,2.23,.99,1.52,.23,0x1a3948,3.84);
 for(let a of signs){
  box(a*1.114,-1.511,0,.037,.975,.067,carbon);
  box(0,-2.21,a*.743,1.94,.143,.052,cream);
  box(0,-1.68,a*.758,.072,1.657,.063,graphite);
  for(let b of signs){
   box(b*.763,-1.642,a*.751,.054,1.532,.077,ink);
   box(b*.134,-2.061,a*.773,.158,.044,.053,alloy,6.51);
   box(b*.562,-.819,a*.456,.412,.087,.128,graphite)
  }
 }
 round(0,-.929,0,1.95,.24,1.297,.099,cream);
 round(0,-2.588,0,1.613,.113,1.134,.05,carbon)
}
function cargoBox(){
 box(0,.609,0,1.872,1.081,1.277,0x8c5226,3.04);
 for(let a of signs){
  for(let j=-3;j<=3;j++)box(j*.26,.611,a*.641,.255,1.041,.039,0xb97845,3.03);
  for(let b of signs){
   beam([0,.221,a*.679],[b*.783,.994,a*.679],.102,0xe3a861,cube,.077,3.04);
   box(b*.853,.604,a*.675,.112,1.152,.093,0xe4ba84,3.03);
   box(a*.944,.604,b*.479,.069,1.189,.082,graphite,6.51);
   box(0,.605+b*.527,a*.696,1.846,.125,.085,0xe5b276,3.03);
   box(0,.605+b*.566,0,1.902,.077,1.31,0xba7742,3.03);
   box(b*.553,.605+a*.576,0,.081,.069,1.35,ink)
  }
  round(0,.86,a*.681,.377,.185,.056,.021,linen);
  box(0,.86,a*.718,.213,.042,.027,ink)
 }
}
