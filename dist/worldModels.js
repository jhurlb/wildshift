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
function gull(t,c,glide=0,skimmer=false,young=false){
 const stroke=t*7,beat=1-.83*glide;
 const back=young?0x4f443a:0x27212a;
 if(skimmer){
  // A dark mantle, white throat and longer lower mandible distinguish
  // river skimmers from the gulls crossing the open bay.
  at(0,0,0,0,0,0,()=>hull(gullBody,c,5.37),1.27,1.196,1.13);
  draw(crown,0,.106,-.078,.369,.211,.931,back,5.37);
  ball(0,.161,.439,.342,.324,.361,linen,5.37);
  ball(0,.218,.423,.343,.237,.382,back,5.37);
  rod([0,.141,.547],[0,.097,.766],.124,0xff5b0c,.653,9);
  rod([0,.097,.766],[0,.063,.926],.081,back,.162,9);
  rod([0,.092,.687],[0,.048,.987],.046,back,.236,8)
 }else{
  hull(gullBody,c,5.37);
  ball(0,.154,.388,.292,.273,.323,linen,5.37);
  rod([0,.145,.483],[0,.121,.747],.093,0xdb8627,.235,9);
  rod([0,.121,.732],[0,.089,.742],.032,0xaa5021,.42,7)
 }
 for(const a of signs){
  if(skimmer){
   ball(a*.146,.202,.513,.054,.057,.053,ink);
   if(!young)ball(a*.157,.211,.533,.016,.016,.014,cream)
  }else ball(a*.117,.187,.456,.046,.048,.04,ink);
  at(0,.038,0,skimmer?.254:0,0,a*((skimmer?.223:.119)+.108*glide+.52*beat*sin(stroke)),()=>{
   wing(gullArm,a,skimmer?back:c,5.37);
   at(a*.696,0,-.028,.1*cos(stroke),0,a*(-.24+.136*glide+.39*beat*sin(stroke-.88)),()=>{
    wing(gullHand,a,skimmer?back:0x39454d,5.37);
    if(young)return;
    for(let j=0;j<5;j++){
     at(a*(.205+.064*j),-.003,-.211-.026*j,0,-a*(.61+.119*j),0,()=>{
      draw(crown,0,0,-.073,.102,.027,.345-.009*j,skimmer?back:j>2?0x253541:0x56626b,5.37)
     })
    }
    draw(crown,.27*a,.016,-.119,.146,.023,.086,cream,5.37)
   })
  },1,skimmer?1.38:1,skimmer?1.282:1);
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
   // The nose faces +Z. Starboard is the viewer's left on approach.
   // Seat the lenses on the leading edge, clear of the propeller arc.
   round(a*1.353,0,.19,.119,.114,.203,.049,a<0?0x27e596:0xff3524,3.94);
   rod([a*.887,0,.279],[a*.887,0,.414],.193,graphite,.953,10,4.12);
   rod([a*.887,0,.409],[a*.887,0,.438],.152,0xffefca,1,10,3.93)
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
// A rescue crew holds station above the snow line. The bubble, skid
// gear and tail all rock under the same rotor mast as the pilot banks.
const rescueBody=hullMesh([[-2.25,0,0,.26],[-1.71,.402,.433,.202],[-1.13,.71,.636,.064],
 [-.51,.832,.794,0],[.58,.841,.764,-.031],[1.44,.711,.488,-.176],
 [2.023,.385,.291,-.207],[2.156,0,0,-.182]],18,2,.81);
const rescueGlass=hullMesh([[.134,0,0,.152],[.181,.761,.438,.212],[.759,.869,.551,.232],
 [1.223,.828,.511,.219],[1.734,.736,.446,.123],[2.119,.376,.29,.036],[2.18,0,0,-.024]],18,2,.815);
const rescueArch=loft([[.695,.855,.535,-.226],[.717,.889,.575,-.226],
 [.795,.891,.574,-.231],[.821,.864,.539,-.231]],18,0,.815);
// Trace the mullion along the actual crown of the windscreen. Straight
// struts between the upper rail and the nose sink under the glazing.
const rescueMullion=surface(8,9,(i,a)=>{
 const [,z,y]=rescueGlass.grid[(3+i)*18+9];
 return [-.041*sin(a),z+.033*cos(a),y-.035*cos(a)]
});
function alpineRescue(red=0xd4351e,trim=0xf4e6c3,winch=false){
 const glass=0x203449;
 hull(rescueBody,red,winch?1.857:4.03);
 hull(rescueGlass,glass,3.86);
 hull(rescueArch,trim);hull(rescueMullion,trim);
 round(0,.741,-.441,1.024,.562,1.879,.223,trim,winch?1.86:4.02);
 for(const a of signs){
  rod([a*.286,.767,-1.27],[a*.286,.776,-1.776],.326,alloy,.819,12,6.52);
  rod([a*.286,.776,-1.74],[a*.286,.776,-1.794],.221,ink);
  at(a*.771,.184,-.372,0,a*half,0,()=>{
   round(0,0,0,.964,.704,.182,.136,trim,4.02);
   round(0,0,.085,.85,.59,.049,.101,glass,3.86);
   box(.279,-.418,.073,.215,.056,.061,graphite)
  });
  rod([a*.748,-.312,-.747],[a*.796,-.326,.626],.096,trim);
  for(const z of [-.781,.899])rod([a*.479,-.553,z],[a*.926,-1.145,z],.099,graphite);
  rod([a*.926,-1.145,-1.72],[a*.926,-1.145,1.52],.124,graphite);
  rod([a*.926,-1.145,1.49],[a*.926,-1.037,1.797],.124,graphite,.692);
  round(a*1.112,.383,-4.053,.12,.121,.182,.039,a>0?0xff3a23:0x2fe497,3.94)
 }
 rod([0,.015,2.197],[0,-.207,2.145],.08,trim);
 ball(0,-.554,1.68,.451,.412,.466,graphite);
 ball(0,-.64,1.836,.28,.236,.19,cream,3.94);
 // Leave the swept tip of the fin outside the main rotor disk.
 rod([0,.124,-1.232],[0,.383,-5.715],.812,red,.287,12,4.02);
 rod([0,.31,-4.46],[0,.338,-4.858],.451,trim,.913,12,4.02);
 beam([0,-.25,-5.364],[0,1.822,-5.936],.143,red,cube,.534,4.02);
 round(0,.383,-4.053,2.241,.084,.443,.041,trim,4.02);
 round(0,1.835,-5.959,.145,.15,.326,.063,trim,3.94);
 rod([-.111,.777,-5.711],[.236,.777,-5.711],.209,alloy);
 at(.234,.777,-5.711,time*39,0,0,()=>{
  box(0,0,0,.056,1.69,.123,graphite);
  for(const a of signs)box(0,a*.842,0,.059,.1,.121,trim)
 });
 cyl(0,1.246,-.183,.18,.732,alloy,1,10,6.52);
 cyl(0,1.316,-.183,.394,.096,alloy,1,10,6.52);
 cyl(0,1.571,-.183,.495,.191,graphite,.83);
 for(let j=0;j<3;j++)at(0,1.589,-.183,0,time*24+j*TAU/3,0,()=>{
  rod([.157,-.263,0],[.462,0,0],.053,alloy);
  box(2.421,0,0,4.478,.058,.232,graphite);
  box(4.754,0,0,.188,.059,.232,0xffb325)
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

// Wildlife. Use continuous section sweeps through the spine and separate
// lifting surfaces. Joint roots overlap inside the body throughout the stroke.
const swimmer=hullMesh([[-.552,0,0,.012],[-.49,.064,.071,.016],[-.263,.091,.156,0],
 [-.053,.084,.164,.007],[.19,.067,.109,.007],[.411,.019,.036,.018],[.459,0,0,.018]],8,1);
const fanFin=prism([[-.068,0],[.239,-.187],[.125,0],[.239,.187]]);
const fleck=globe(3,true);
function reefFish(phase,c){
 hull(swimmer,c,5.42);
 at(0,.018,.411,0,-half+.54*sin(phase*3),0,()=>draw(fanFin,0,0,0,1,1,.032,c,5.42));
 const near=step(23,10,abs(M[11])/(.37+.63*geomDetail));
 if(!near)return;
 for(const a of signs){
  draw(fleck,.083*a,.047,-.351,.047*near,.055*near,.061*near,0x091921);
  at(.061*a,-.023,-.063,.23,-a*.21,0,()=>draw(fleck,a*.039,0,.059,.043*near,.124*near,.217,0xc2d7bf,5.42))
 }
 draw(fleck,0,.146,-.011,.033*near,.133*near,.49,c,5.42)
}
const carapace=hullMesh([[-.79,0,0,.074],[-.697,.279,.127,.094],[-.483,.511,.263,.109],
 [-.183,.649,.341,.134],[.114,.671,.351,.129],[.423,.586,.296,.097],[.609,.447,.176,.082],[.719,0,0,.066]],22,2);
const turtleRim=hullMesh([[-.828,0,0,.068],[-.74,.247,.043,.06],[-.456,.567,.058,.054],
 [-.17,.681,.071,.049],[.139,.704,.06,.032],[.441,.618,.051,.039],[.608,.466,.037,.051],[.736,0,0,.083]],16);
const flipper=loft([[-.193,.067,.112,.036],[.011,.129,.181],[.201,.113,.192,-.041],[.466,.087,.162,-.162],[.748,.041,.081,-.427],[.833,0,0,-.557]],12);
function seaTurtle(t,shell){
 const stroke=t*3.2;
 const skin=fade(0x9a912e,shell,.35),creamScales=0xffe29b;
 hull(turtleRim,creamScales,5.35);
 hull(carapace,shell,5.31);
 draw(crown,0,-.082,0,1.273,.446,1.328,0xf3c467,5.35);
 rod([0,.063,.423],[0,.117,.801],.298,skin,1.07,12,5.34);
 at(0,.121,.797,.091*sin(stroke),.103*cos(stroke),0,()=>{
  draw(crown,0,.033,.033,.463,.393,.636,skin,5.34);
  draw(crown,0,-.059,.081,.428,.22,.562,creamScales,5.35);
  for(let a of signs){
   ball(.169*a,.068,.184,.123,.133,.128,0xffcc50);
   ball(.186*a,.077,.211,.084,.091,.094,0x23150b);
   draw(fleck,.187*a,.096,.253,.026,.022,.025,linen);
   draw(fleck,.054*a,.063,.337,.027,.024,.022,ink);
   rod([a*.13,-.017,.261],[a*.028,-.009,.357],.015,0x602612)
  }
 });
 for(let a of signs){
  at(.489*a,.024,.396,.159*cos(stroke),a*.17,a*(.104+.598*sin(stroke)),()=>{
   // Pale outer edge and dark shoulder stay attached through the stroke.
   wing(flipper,a,skin,5.34);
   at(.005*a,-.022,.016,0,0,0,()=>wing(flipper,a,creamScales,5.35),1,.91,1.132)
  });
  at(.377*a,-.055,-.465,0,-.521*a,.178*a*cos(stroke),()=>{
   draw(crown,.119*a,0,-.176,.364,.118,.617,skin,5.34);
   draw(sphere,.117*a,-.017,-.201,.319,.113,.613,0xf4bf67,5.35)
  })
 }
 rod([0,0,-.567],[0,-.052,-.857],.138,skin,.052,8,5.34)
}
const rayBody=hullMesh([[-.906,0,0,0],[-.576,.193,.112,-.004],[-.114,.487,.249,-.008],
 [.291,.496,.239,-.008],[.591,.407,.151,.011],[.692,0,0,.019]],20);
// A travelling bend rolls through each fin from shoulder to tip. Share
// the rest/extended shapes across both sides and morph the normals too.
const rayMembrane=(()=>{
 const wing=[],wingUp=[],band=[],bandUp=[];
 function ring(i,j,rise){
  const u=i/12,a=j*TAU/16,mid=sin(PI*u),v=cos(a);
  const x=.143+1.225*u,span=.51*(1-u**1.47)+.005;
  const y=.273*mid-.24*u+rise*.694*u*u;
  const tangent=(.273*PI*cos(PI*u)-.24+rise*1.388*u)/1.225;
  const z=.071+.083*mid-.252*u*u;
  const h=.011+.142*(1-u);
  return [x,y+h*sin(a),z+span*v,-tangent*sin(a),sin(a),v*h/span]
 }
 for(let i=0;i<12;i++)for(let j=0;j<16;j++){
  const edge=j<=1||j>=14||j>=6&&j<=9||i===11;
  for(let [r,o] of [[0,0],[1,0],[1,1],[1,1],[0,1],[0,0]]){
   (edge?band:wing).push(...ring(i+r,j+o,0));
   (edge?bandUp:wingUp).push(...ring(i+r,j+o,1))
  }
 }
 return [mesh(wing,wingUp),mesh(band,bandUp)]
})();
function eagleRay(t,c,sail){
 const stroke=t*3.1;
 hull(rayBody,c,5.396);
 for(let a of signs){
  at(0,0,0,.076*cos(stroke),0,a*(.168*sin(stroke)-.03+sail*(.184-.047*sin(stroke))),()=>{
   const fold=mix(.5+.5*sin(stroke-1.27),1,.247*sail);
   draw(rayMembrane[0],0,0,0,a,1,1,c,5.39,fold);
   draw(rayMembrane[1],0,0,0,a,1,1,0xc5fbff,5.357,fold)
  });
  rod([a*.222,.045,.478],[a*.257,.022,.846],.202,c,.57,12,5.39);
  rod([a*.257,.022,.838],[a*.198,.054,.917],.123,0xddeeff,.35,10,5.357);
  ball(.336*a,.149,.379,.175,.144,.217,c,5.39);
  ball(.364*a,.163,.444,.081,.093,.098,0xf3b537);
  draw(fleck,.384*a,.174,.461,.069,.068,.077,ink);
  for(let j=0;j<5;j++){
   const y=-.257+.004*(j-2.32)**2,z=.288-.1*j;
   rod([a*.151,y,z],[a*.269,y+.026,z-.014],.024,0x334142,.76,6)
  }
 }
 let prev=[0,0,-.624];
 for(let j=1;j<=7;j++){
  const u=j/7,next=[u*u*.254*sin(stroke-u*1.73),-.131*sin(u*PI),-.624-1.418*u];
  rod(prev,next,.078-.008*j,navy,.83,7);prev=next
 }
}
const bell=surface(36,11,(i,a)=>{
 const u=i/11,theta=u*half,r=cos(theta)*(1.058+.037*sin(12*a)+.028*cos(7*a));
 return [r*sin(a),.874*sin(theta)+.078*cos(12*a)*(1-u),r*cos(a)]
});
const oralArm=surface(7,14,(i,a)=>{
 const u=i/14,r=(.72+.28*cos(5*PI*u))*(1-u*.66);
 return [.073*sin(u*11)+.137*r*sin(a),-u,.055*cos(16*u)+.127*r*cos(a)]
});
function jellyBell(t,c){
 const pulse=sin(t*3),r=1-.086*pulse,h=2.053+.111*pulse;
 at(0,h,0,0,0,0,()=>{
  draw(bell,0,0,0,r,1+.114*pulse,r,c,5.47);
  draw(crown,0,.071,0,r*2.096,.499,r*2.096,0xffad5a,5.46);
  for(let j=0;j<12;j++){
   const a=j*TAU/12;
   draw(sphere,.92*r*sin(a),-.011,.92*r*cos(a),.259,.201,.259,fade(c,0xffecb3,.69),5.46)
  }
 });
 for(let j=0;j<5;j++){
  const a=j*TAU/5,drift=a+sin(t*3+a)*.136;
  at(.373*r*sin(a),h+.067,.373*r*cos(a),.079*sin(drift),drift,.117*cos(drift),()=>{
   draw(oralArm,0,0,0,1,1.72+.181*cos(j*9)+.081*pulse,1,fade(c,0xffde96,.464),5.46)
  })
 }
 for(let j=0;j<9;j++){
  const a=j*2.39996,len=1.483+.274*cos(6.51*j)+.174*sin(4.51*j);
  let last=[r*.853*sin(a),h+.078,r*.853*cos(a)];
  for(let k=1;k<=6;k++){
   const u=k/6,offset=a+.29*u*sin(3*t-u*5+a);
   const x=.854*sin(offset)*(1-.167*u)+.114*u*cos(3*t-u*5);
   const next=[x,h-u*len+.078,.839*cos(offset)+.089*u*sin(t*3-u*6)];
   rod(last,next,.076-.007*k,fade(c,linen,k*.086),.93,5,5.46);last=next
  }
  draw(gem,...last,.064,.126,.067,0xff985f,5.46)
 }
}
// The ventral grooves follow the same hull as the back. A swept lower
// jaw meets the grooves below the eye, with rounded bumps on the crown.
const whaleBack=hullMesh([[-5.164,0,0,0],[-5.047,.544,.39,-.092],[-4.76,.974,.713,-.121],
 [-4.04,1.305,1.143,-.08],[-2.451,1.476,1.476,-.105],[-.23,1.421,1.455,0],
 [2.397,1.034,1.091,.124],[4.113,.571,.627,.248],[5.877,.303,.282,.416],
 [6.763,.197,.159,.46],[6.908,0,0,.455]],36,4);
const whaleFluke=loft([[-.221,.109,.48],[.302,.188,.617],[.944,.162,.581,.079],
 [1.45,.109,.491,.284],[2.21,.069,.367,.687],[2.666,.05,.187,1.119],[2.922,.008,.021,1.418]],16);
const whaleArm=loft([[-.382,.098,.449],[.35,.195,.551],[1.302,.143,.514,.221],
 [1.822,.13,.468,.417],[2.452,.114,.399,.792],[3.14,.084,.327,1.264],
 [3.58,.06,.191,1.684],[3.83,0,0,1.99]],18);
const whaleFin=loft([[-.32,.15,.69],[.23,.175,.559,.113],[.477,.13,.321,.236],
 [.704,.074,.147,.498],[.775,0,0,.757]],12);
function cetacean(t){
 at(0,0,0,0,half,0,()=>{
  hull(whaleBack,0x284256,5.51);
  for(let a of signs){
   at(1.131*a,-.333,-1.81,0,0,a*(-.197+.307*sin(t+a*.36)),()=>wing(whaleArm,a,0xced9d8,5.52));
   at(0,.463,6.396,.197*sin(t*2),0,a*.101,()=>wing(whaleFluke,a,0x365664,5.523));
   ball(1.419*a,-.048,-2.957,.234,.18,.222,ink);
   ball(1.519*a,-.019,-2.967,.038,.038,.046,linen);
   let last=[0,-.084,-5.156];
   for(const [x,y,z] of [[.572,-.103,-5.055],[1.01,-.131,-4.733],[1.196,-.173,-4.439],
    [1.312,-.21,-4.04],[1.396,-.246,-3.621],[1.448,-.262,-3.15],[1.466,-.153,-2.58]]){
    const p=[x*a,y,z];rod(last,p,.063,navy,1,7);last=p;
   }
   for(let j=4;j<17;j+=2){
    const point=whaleBack.grid[j*36+12+(j%4?1:0)];
    ball(.989*a*point[0],-point[2],point[1],.133,.118,.157,0x405866)
   }
  }
  draw(whaleFin,0,1.094,2.723,1,1,1,0x314958,5.52);
  for(let j of signs)draw(fleck,.092*j,1.387,-1.432,.096,.071,.273,navy,4.12)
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
function sloop(paint=vermilion,moored=false){
 at(0,.18,0,0,half,0,()=>drawSloopKeel());
 function drawSloopKeel(){
  at(0,0,0,half,0,0,()=>draw(launchHull,0,0,0,.745,.927,.793,linen,3.16));
  at(0,.099,0,half,0,0,()=>draw(launchHull,0,0,0,.759,.933,.477,moored?paint:0x215871,3.13))
 }
 cyl(0,2.937,0,.079,5.54,ink,.59,10);
 round(0,.604,0,1.681,.421,1.041,.202,linen);
 for(const a of signs){
  round(0,.676,a*.518,1.259,.193,.053,.024,0x293c46,6.33);
  rod([0,5.56,0],[a*1.59,.57,0],.023,alloy,1,5);
  if(moored)continue;
  const h=a>0?.816:1;
  draw(cutSail,0,1.074,0,a*.908,h,a,a>0?paint:linen,3.62);
  rod([0,1.074,0],[a*1.46,1.151,0],.049,graphite)
 }
 if(moored){
  // Furl the headsail around the forestay. Lash the covered mainsail
  // to the boom and leave a white all-round light on the mast.
  rod([0,5.54,0],[1.563,.642,0],.075,linen,1.31,7,3.62);
  rod([0,1.094,0],[-1.338,1.124,0],.085,alloy);
  rod([0,1.174,0],[-1.321,1.19,0],.271,paint,.626,9,3.62);
  for(let j=0;j<3;j++)rod([-.239-.416*j,1.174,0],[-.301-.416*j,1.174,0],.273-.035*j,linen);
  cyl(0,5.738,0,.113,.148,cream,1,8,3.93)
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
