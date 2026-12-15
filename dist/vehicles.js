'use strict';
function tire(x,y,z,r,w,trim,travel){
 const a=Math.sign(x);
 const disk=(dx,radius,depth,c,g=0)=>rod([x+a*dx,y,z],[x+a*(dx+depth),y,z],radius*2,c,1,16,g);
 disk(-w*.5,r,w,0x1b1e22,4.12);
 disk(w*.48,r*.74,.024,0x263340);
 disk(w*.53,r*.54,.035,trim,4.24);
 disk(w*.56,r*.264,.044,ink);
 const trimScale=step(27,14,abs(M[11]+z));
 if(travel!==undefined&&trimScale){
  const angle=travel/r;
  if(r<.26){
   const t=.013*trimScale;
   for(let k of signs)disk(k*w*.269-t*.5,r+.001,t,0x0c0f12,4.12)
  }
  for(let i=0;i<5;i++){
   const t=angle+i*TAU/5;
   const lug=k=>[x+a*(w*.53+.038),y+k*r*cos(t),z+k*r*sin(t)];
   rod(lug(.26),lug(.51),.031*trimScale,graphite,1,5)
  }
 }
}
function goKart(c,turn=0,player=null,travel=D,variant=0){
 const trim=c===orange?0xfccc44:0xb5f5ee;
 round(0,.202,0,1.22,.207,2.18,.104,0x152235,4.32);
 // Recessed seat, engine, cross-braces and curved crash rails.
 round(0,.346,.057,.632,.085,.593,.042,graphite,4.12);
 at(0,.575,.294,.119,0,0,()=>round(0,0,0,.685,.532,.13,.054,0x1d272c,4.61));
 round(0,.421,.674,.797,.309,.606,.097,0x3a4140,4.22);
 round(0,.264,-1.096,1.373,.153,.148,.07,c,4.02);
 for(const a of signs){
  rod([a*.19,.228,-.785],[a*.523,.258,-1.108],.063,graphite);
  rod([a*.512,.071,-.927],[a*.512,.071,.906],.076,graphite,1,12,4.22);
  rod([a*.512,.071,-.927],[a*.512,.24,-1.069],.083,graphite);
  rod([a*.512,.071,.906],[a*.506,.312,1.072],.083,graphite);
  for(let z of [-.813,.001,.71])box(a*.19,.094,z,.12,.031,.086,alloy,4.22);
  at(.32*a,.474,.096,-.31,0,a*.13,()=>round(0,0,0,.082,.312,.514,.038,0x313b3f,4.61))
 }
 round(0,.309,-.68,.365,.302,.81,.111,c,4.02);
 box(0,.466,-.73,.28,.033,.57,cream);
 for(let a of signs){
  at(a*.335,.448,-.728,pedalPitch,0,0,()=>{
   round(0,-.107,-.06,.215,.032,.352,.014,graphite,3.23);
   for(let j=0;j<4;j++)box(0,-.09,-.189+j*.045,.183,.006,.012,carbon)
  });
  for(let z of [-.767,.671]){
   const angle=z<0?-.283*turn*(1+a*turn*.143):0;
   at(a*.688,.247,z,0,angle,0,()=>tire(a*.001,0,0,.247,.271,trim,-travel));
   rod([a*.18,.214,z],[a*.68,.228,z],.095,0x272e33);
  }
  round(a*.596,.314,0,.289,.357,.779,.11,c,4.02);
  box(a*.744,.318,0,.015,.072,.628,graphite,4.33);
  for(let k=0;k<3;k++)at(a*.755,.32,.123+k*.086,-.33,0,0,()=>box(0,0,0,.011,.125,.037,trim));
  box(a*.596,.466,0,.185,.062,.41,trim);
  rod([a*.39,.214,.22],[a*.389,.83,.333],.068,ink);
  box(a*.49,.55,.864,.065,.534,.133,ink);
  round(a*.504,.427,1.113,.297,.125,.055,.046,red,3.93);
  for(let i=0;i<4;i++)box(a*(.19+i*.062),.511,.79,.034,.129,.348,0x384555,3.12)
 }
 round(0,.322,1.092,1.31,.18,.173,.078,c,4.02);
 for(let a of signs){
  rod([a*.32,.508,.711],[a*.32,.508,1.166],.21,alloy,1,16,6.5);
  rod([a*.32,.508,1.145],[a*.32,.508,1.192],.147,carbon,1,16);
  for(let j=0;j<6;j++)box(a*.686,.295+j*.021,.945,.226,.012,.062,carbon)
 }
 for(let j=-4;j<=4;j++)box(j*.047,.598,.92,.023,.282,.121,alloy,6.5);
 round(0,.818,.891,1.61,.088,.347,.03,c,4.01);
 for(const a of signs){
  round(a*.789,.818,.891,.058,.171,.347,.027,graphite,4.33);
  rod([a*.49,.511,.834],[a*.498,.839,.916],.069,carbon);
 }
 box(0,.868,.901,1.26,.012,.069,trim);
 rod([0,.327,-.76],[0,.805,-.551],.086,ink);
 at(0,.805,-.552,-.53,0,0,()=>at(0,0,0,0,0,-turn*.64,()=>{
  if(player)player.wheel=M;
  for(let j=0;j<12;j++){
   const p=k=>[.248*cos(k*PI/6),.248*sin(k*PI/6),0];
   rod(p(j),p(j+1),.055,j===3?trim:ink);
   if(j%4===0)rod([0,0,0],p(j),.029,ink)
  }
 }));
 rod([-.787,.241,.667],[.787,.241,.667],.094,alloy,1,10,6.51);
 for(const a of signs){
  rod([a*.49,.232,.349],[a*.577,.253,1.241],.059,alloy,1,9,6.52);
  rod([a*.579,.253,1.241],[0,.253,1.241],.059,alloy,1,9,6.52)
 }
 if(!player){
  round(0,.726,.051,.639,.723,.466,.19,0x172333);
  at(.055*turn,1.214,-.032,-.094,-turn*.19,-turn*.15,()=>{
   for(const a of signs)ball(a*.269,-.012,-.084,.043,.126,.132,alloy,6.51);
   ball(0,0,0,.564,.563,.598,variant%2?c:linen);
   ball(0,0,-.116,.589,.263,.452,ink,3.86);
   ball(0,0,0,.149,.578,.619,variant%2?linen:c,3.13)
  });
  for(const a of signs){
   const grip=pointInWheel(a),elbow=[a*.354,.676,-.244];
   rod([a*.249,.93,0],elbow,.178,0x26424d,.92);
   ball(...elbow,.168,.166,.166,0x26424d);
   rod(elbow,grip,.158,0x26424d,.77);
   ball(...grip,.142,.163,.152,carbon);

   rod([a*.164,.469,-.074],[a*.236,.587,-.479],.241,0x172333,.83);
   rod([a*.236,.587,-.479],[a*.252,.341,-.776],.188,0x172333,.705)
  }
  function pointInWheel(a){
   const h=-turn*.64;
   return [a*.248*cos(h),.805+a*.248*sin(h)*cos(.53),-.552-a*.248*sin(h)*sin(.53)]
  }
 }
}
function inlineWheels(){
 for(const z of [-.144,.075])round(0,-.006,z,.121,.036,.113,.016,graphite,4.12);
 for(const a of signs){
  round(a*.034,-.043,-.037,.015,.068,.361,.006,0x454e54,4.21);
  box(a*.043,-.031,-.037,.006,.013,.301,0xac4822,4.01)
 }
 for(let j=0;j<4;j++){
  const z=-.183+j*.097;
  rod([-.028,-.074,z],[.028,-.074,z],.094,0xe36b24,1,18,4.11);
  rod([-.032,-.074,z],[.032,-.074,z],.064,0xebc590,1,14,4.33);
  rod([-.045,-.074,z],[.045,-.074,z],.042,graphite,1,12,4.11);
  rod([-.047,-.074,z],[.047,-.074,z],.021,alloy,1,6,4.21)
 }
}
function seaScooter(rider,wash=true){
 // The diver's shoulder frame has its Y axis pointing along the dive.
 for(let a of signs){
  rod([a*.115,.065,0],[a*.626,.059,0],.089,0xffae19);
  rod([a*.419,-.079,0],[a*.419,.124,0],.097,0x1d304c);
  cyl(a*.628,.193,0,.404,.338,0xd74c16,1.09,28,4.01);
  cyl(a*.628,.363,0,.423,.035,graphite,1,28,4.12);
  cyl(a*.628,.381,0,.354,.02,0x121d20,1,28,4.12);
  cyl(a*.628,.4,0,.129,.044,alloy,.66,16,4.23);
  for(let j=0;j<9;j++){
   const t=TAU*j/9;
   rod([a*.628,.406,0],[a*.628+.179*sin(t),.388,.179*cos(t)],.016,0x556169,1,6,4.22)
  }
  cyl(a*.628,-.072,0,.151,.082,graphite,.78,20,4.12);
  for(let j=0;j<4;j++){
   const t=half*j+.42;
   rod([a*.628,-.111,0],[a*.628+.182*sin(t),-.053,.182*cos(t)],.021,alloy,1,8,4.22)
  }
  cyl(a*.628,.013,0,.421,.071,navy,1,28,4.11);
  cyl(a*.628,.193,0,.439,.076,graphite,1,28,4.22);
  cyl(a*.628,-.033,0,.387,.038,alloy,1,28,4.22);
  at(a*.628,-.064,0,0,a*(time*30+rider.stroke*.31),0,()=>{for(let j=0;j<3;j++)at(0,0,0,0,j*TAU/3,0,()=>box(.089,0,0,.156,.017,.054,0x2b4349,4.23))})
 }
 if(wash)nozzleTrace();
 draw(crown,0,.228,0,.495,.925,.491,0xd74c16,4.03);
 cyl(0,-.116,0,.337,.054,ink,1,24,4.13);
 for(let j=-2;j<=2;j++)box(j*.042,-.148,0,.021,.012,.166,0x61848b,4.22);
 cyl(0,.22,0,.51,.107,ink,1,24);
 cyl(0,.22,0,.516,.037,ice,1,24,3.93);
 for(let a of signs)ball(.098*a,.614,.091,.138,.122,.126,ice,3.93)
}
function diveMask(t){
 const old=occlusion,slide=1-step(.05,.78,t);
 occlusion=1-(1-old)*step(.05,.46,t);
 at(0,-.028+.143*slide,-.109+.038*slide,.49*slide,0,0,()=>{
  round(0,0,-.009,.332,.158,.159,.062,ink);
  round(0,0,-.086,.294,.109,.031,.036,0x13d4db,3.86);
  ball(0,-.105,-.068,.123,.123,.109,navy);
  rod([.016,-.129,-.064],[.177,-.229,.171],.039,ink)
 });
 occlusion=old
}
// Pressed lower body and swept cabin. Inset sills leave clearance for
// both tire shoulders. The nose stays at the obstacle's meeting point.
const saloonBody=hullMesh([[-2.021,0,0,.635],[-1.993,.813,.221,.649],[-1.886,.944,.318,.671],[-1.431,.991,.36,.675],
 [-.54,.994,.359,.664],[.797,.995,.341,.654],[1.374,.981,.331,.632],[1.817,.939,.269,.603],[1.997,.818,.188,.593],[2.009,0,0,.593]],24,2,.387);
const windscreen=hullMesh([[-1.683,0,0,.93],[-1.546,.631,.086,.982],[-1.054,.799,.286,1.127],
 [-.79,.821,.315,1.156],[.294,.826,.323,1.154],[.964,.852,.144,.997],[1.143,.807,.059,.947],[1.17,0,0,.916]],20,2,.457);
function traffic(c,bus,travel=0,flash=0){
 const L=bus?7.84:4.06,w=bus?2.35:2.08;
 at(0,0,-L*.5,0,0,0,()=>{
  const z=L*.5,near=step(46,21,abs(M[11])/(.58+.42*geomDetail)),wheel=bus?.394:.345;
  round(0,.312,0,w-.433,.213,L-.29,.081,0x192128,4.12);
  if(bus){
   round(0,.736,0,w-.09,.835,L,.14,c,4.02);
   round(0,1.843,0,w,1.89,L-.084,.133,0xe7dfc2,4.34);
   round(0,1.867,0,w+.021,1.156,L-.033,.093,0x183042,3.84);
   round(0,2.75,0,w+.018,.268,L-.027,.104,c,4.04);
   round(0,2.97,-.66,1.55,.249,3.99,.094,0x94a19d,4.33);
   for(let i=-1;i<=1;i++){
    cyl(0,3.094,-.68+i*1.224,.926,.054,0x253139,1,14,4.13);
    if(near)for(let b=-2;b<=2;b++)box(.151*b,3.13,-.68+i*1.224,.026*near,.037,.844-.051*b*b,alloy,4.21)
   }
   box(0,2.373,z,1.94,.299,.053,ink);
   for(let j=-6;j<=6;j++)box(j*.095,2.389,z+.034,.055,.122,.027,0xffb63c,3.94);
   box(0,1.843,z,.042,.76,.063,ink);
   for(let j=-3;j<=3;j++)box(0,.994+.07*j,-z,.976,.04,.047,graphite,4.12)
  }else{
   hull(saloonBody,c);hull(windscreen,0x152837,3.86);
   round(0,1.469,-.233,1.463,.09,1.135,.043,c,4.04);
   round(0,.622,z-.056,1.579,.355,.126,.061,0x21272b,4.13);
   round(0,.448,-z+.068,1.704,.155,.158,.076,graphite,4.12);
   for(let j=-1;j<=1;j++)box(0,.689+j*.059,z+.018,.752,.018,.037,alloy,4.21);
   round(0,.779,-z+.033,1.631,.15,.096,.041,0x451c1a,4.31);
   box(0,.767,-z-.019,1.644,.032,.017,0xd33722,3.92);
   for(const a of signs){
    rod([.772*a,1.421,.287],[.874*a,.966,1.114],.06,c,1,8,4.01);
    rod([.76*a,1.426,-.833],[.892*a,.96,-1.549],.091,c,1,9,4.01);
    round(a*.827,1.199,-.268,.049,.464,.107,.022,graphite,4.13);
    rod([a*.811,1.082,.658],[a*1.036,1.122,.651],.06,graphite);
    round(a*1.029,1.134,.652,.214,.109,.168,.05,c,4.02);
    if(near){
     for(let i of [-.94,.032])round(.982*a,.878,i,.048,.038,.192*near,.013,alloy,4.22);
     box(a*.995,.698,-.22,.012,.496,.016*near,0x242526);
     box(a*.979,.452,0,.061,.042,1.633,graphite,4.12)
    }
   }
  }
  round(0,.464,z+.024,.492,.138,.044,.012,cream,4.31);
  round(0,.594,-z-.008,.457,.154,.031,.014,yellow,4.33);
  for(const a of signs){
   const wx=a*(w*.5-.067);
   for(const b of signs){
    tire(wx,wheel,b*z*.63,wheel,.246,0x9aa5b0,travel);
    if(near){
     for(let i=0;i<7;i++){
      const q=(i+.5)*PI/7;
      at(wx+.016*a,wheel+(wheel+.037)*sin(q),b*z*.63+(wheel+.037)*cos(q),-q,0,0,
        ()=>box(0,0,0,.197*near,.193,.035,graphite,4.12))
     }
     rod([0,wheel,b*z*.63],[wx,wheel,b*z*.63],.128,carbon,1,8,4.12)
    }
   }
   const lampZ=bus?z:z-.051;
   round(.736*a,.779,lampZ,.408,.192,.139,.054,graphite,4.12);
   round(.736*a,.793,lampZ+.069,.337+.045*flash,.088+.035*flash,.046,.021,flash>.15?0xffffff:linen,3.92);
   box(a*.789,.726,lampZ+.071,.181,.026,.032,0xff7520,3.93);
   round(a*.786,.774,-z+.01,.253,.107,.074,.028,red,1.89);
   if(bus){
    for(let j=-3;j<=3;j++)box(a*(w*.5+.017),1.875,j*1.024,.056,1.193,.078,0x193044);
    box(a*(w*.5+.022),1.131,0,.04,.143,L-.2,c,4.01);
    box(a*1.134,.466,0,.079,.138,3.839,graphite,4.14);
    rod([1.08*a,2.481,3.36],[1.299*a,2.387,3.832],.053,navy);
    round(1.302*a,2.177,3.846,.127,.435,.168,.055,graphite);
    if(a>0)for(let u of [-1.024,3.434]){
     round(1.21,1.318,u,.069,2.117,.823,.029,ink,4.12);
     for(const b of signs)box(1.249,1.465,u+b*.185,.029,1.714,.321,0x17435a,3.86);
     box(1.248,.33,u,.051,.066,.799,yellow,4.02)
    }
   }
  }
 })
}
// A sand quad with independent steering, exposed half-shafts, suspension,
// a rear rack and two low-pressure tires on each axle.
function fourWheeler(turn,shock,wheelDistance,bank=0,gear=null){
 // The tire contact patches stay on the sand. Both inner wishbone pins
 // and the upper damper eye follow the sprung chassis through a turn.
 const roll=.062*bank;
 const sprung=jointFrame(M,0,shock,0,0,0,roll);
 for(let a of signs){
  for(let b of signs){
   const x=a*.656,z=b*.658;
   at(x,.369,z,0,b<0?-.274*turn:0,0,()=>{
    rod([-.171,0,0],[.171,0,0],.673,0x191d1f,1,28,4.11);
    rod([-.188,0,0],[.188,0,0],.577,0x28292a,1,28,4.11);
    at(0,0,0,-mod(wheelDistance/.366,TAU),0,0,()=>{
     for(let i=0;i<16;i++){
      at(0,0,0,i*TAU/16,0,0,()=>{
       for(let k of signs)at(k*.093,.339,k*.022,0,k*.46,0,()=>box(0,0,0,.207,.062,.067,0x302e2a,4.11))
      })
     }
     rod([a*.18,0,0],[a*.2,0,0],.381,alloy,1,20,6.52);
     rod([a*.196,0,0],[a*.21,0,0],.313,carbon,1,18,6.52);
     for(let j=0;j<6;j++)rod([a*.211,0,0],[a*.211,.154*cos(j*PI/3),.154*sin(j*PI/3)],.043,0xc4a272,1,6,6.52)
    })
   });
   for(let k of signs)rod(mount(sprung,a*.186,.455+.12*k,z),[x,.371+.073*k,z],.059,carbon,1,8,6.52);
   const eye=mount(sprung,a*.271,.749,z+.038),hub=[a*.49,.327,z];
   rod(eye,hub,.082,alloy,1,10,6.52);
   for(let i=0;i<7;i++){
    const u=.129+i*.105;
    rod(mixPoint(eye,hub,u),mixPoint(eye,hub,u+.054),.136,oxide,.962,9,6.2)
   }
  }
 }
 at(0,shock,0,0,0,roll,()=>{
  if(gear)gear.quad=M;
  round(0,.54,0,.653,.459,1.757,.149,graphite,4.33);
  round(0,.265,.015,.569,.143,1.491,.066,graphite,4.12);
  for(let j=-3;j<=3;j++)box(0,.187,j*.17,.352,.017,.053,alloy,4.22);
  round(0,.699,-.88,.668,.43,.131,.061,graphite,4.12);
  for(let j=0;j<6;j++)box(0,.551+.044*j,-.953,.522,.021,.025,0x59707b,4.21);
  for(const a of signs){
   at(.411*a,.847,-.999,0,-.23*a,0,()=>{
    round(0,0,0,.302,.134,.14,.06,graphite,4.13);
    round(0,0,-.078,.246,.079,.026,.011,cream,3.92);
    box(a*.112,0,-.089,.048,.068,.022,orange,4.03)
   });
   rod([a*.217,.383,-.858],[a*.464,.508,-1.074],.071,alloy,1,12,4.21);
   rod([a*.464,.508,-1.074],[a*.463,.671,-1.074],.068,alloy,1,12,4.21);
   rod([a*.463,.671,-1.074],[a*.32,.676,-.91],.06,graphite);
   rod([a*.277,.459,.438],[a*.493,.412,.991],.058,graphite);
   for(let j=-1;j<=1;j++)box(a*.487,.312,.082*j,.216,.026,.026,0x4a4845,4.12)
  }
  rod([-.464,.508,-1.074],[.464,.508,-1.074],.073,alloy,1,14,4.21);
  rod([0,.933,-.542],[0,1.104,-.531],.146,carbon);
  round(0,1.101,-.531,.236,.093,.136,.04,graphite,4.13);
  at(0,1.143,-.539,-.23,0,0,()=>{
   round(0,0,0,.169,.031,.106,.014,ink,4.13);
   box(0,.018,0,.136,.007,.076,0x346877,3.86);
   for(const a of signs)cyl(a*.097,.01,.024,.018,.013,alloy,1,6,4.21)
  });
  round(0,.804,.033,.492,.397,1.163,.151,0x282326,4.61);
  for(const a of signs){
   // Side covers, cylinder fins, transmission case and frame gussets.
   at(.306*a,.736,-.072,-.097,0,0,()=>{
    round(0,0,0,.084,.159,.659,.034,0xb64818,4.03);
    box(.044*a,.027,-.074,.007,.021,.412,linen);
    for(let j=0;j<3;j++)box(.045*a,-.022,-.201+j*.063,.011,.053,.034,0x22292a,4.12)
   });
   for(let j=0;j<6;j++)box(a*.334,.452+j*.032,-.139,.058,.014,.212,0x594f45,4.21);
   rod([.311*a,.474,.107],[.353*a,.474,.107],.266,0x52483e,1,20,4.21);
   rod([.353*a,.474,.107],[.364*a,.474,.107],.194,0x373d43,1,20,4.21);
   for(let j=0;j<6;j++)rod([.356*a,.474+.109*cos(j*PI/3),.107+.109*sin(j*PI/3)],
     [.364*a,.474+.109*cos(j*PI/3),.107+.109*sin(j*PI/3)],.021,alloy,1,6,4.21);
   rod([.351*a,.317,.193],[.353*a,.683,.303],.049,graphite,1,8,4.33)
  }
  round(0,.881,-.579,.662,.351,.753,.141,0xbc541f,4.03);
  round(0,.88,.71,1.338,.218,.563,.072,0xca5723,4.03);
  for(let a of signs){
   round(a*.546,.931,-.69,.363,.068,.556,.034,graphite,4.12);
   for(let j=0;j<4;j++)box(a*.547,.966,-.836+j*.091,.297,.022,.051,0x434746,4.22);
   rod([a*.601,.942,-.371],[a*.584,.946,-.985],.035,graphite);
   for(let z of [-.932,-.39])cyl(a*.591,.97,z,.028,.011,alloy,1,7,4.21)
  }
  for(let a of signs){
   round(a*.434,.269,-.063,.369,.081,.535,.031,carbon);
   for(let b of signs){
    at(.594*a,.898,b*.636,.063*b,0,-.047*a,()=>{
     round(0,0,0,.544,.118,.837,.044,0xcc4c19,4.03);
     box(0,-.067,0,.53,.056,.854,ink);
     box(a*.168,.066,0,.032,.013,.791,linen)
    })
   }
   round(a*.46,.786,1.025,.275,.159,.096,.041,0x351515);
   round(a*.46,.789,1.079,.211,.092,.043,.032,0xff3a14,3.94);
   rod([a*.477,.99,.413],[a*.477,.99,.934],.049,carbon,1,9,6.52);
   rod([0,1.102,-.531],[a*.394,1.156,-.479+a*turn*.079],.052,alloy,1,8,6.52);
   rod([a*.296,1.156,-.479+a*turn*.079],[a*.479,1.156,-.479+a*turn*.079],.072,carbon)
  }
  for(let j=0;j<5;j++)rod([-.475,.998,.439+j*.119],[.475,.998,.439+j*.119],.041,graphite,1,8,6.5);
  box(0,.723,1.031,.314,.169,.051,0xd8ba7b);
  for(let a of signs)box(a*.068,.729,1.069,.057,.11,.027,graphite);
  rod([.258,.578,.544],[.317,.578,1.084],.161,alloy,1,16,6.5);
  rod([.308,.578,1.073],[.317,.578,1.11],.112,ink,1,12)
 })
}

// Moulded crown, visor peak, reflective panels and rear vent slats.
const helmetShell=loft([[-.19,.125,.175],[-.13,.207,.218],[-.047,.225,.251],[.081,.228,.253],
 [.18,.174,.203],[.236,.095,.111],[.247,.001,.001]],28,0,.87);
function roadHelmet(){
 draw(helmetShell,0,.003,0,1,1,1,0x273338,4.02);
 draw(helmetShell,0,.008,0,1.031,1.014,.94,0xe7debc,4.02);
 draw(helmetShell,0,.012,0,.338,1.014,.967,0x993923,4.03);
 draw(crown,0,-.043,-.124,.459,.215,.336,0x203338,6.33);
 at(0,.076,-.221,-.138,0,0,()=>round(0,0,0,.444,.029,.286,.013,oxide,6.2));
 for(let a of signs){
  rod([a*.185,-.041,-.04],[a*.187,-.169,-.216],.071,graphite,1,8,6.51);
  for(let i=0;i<3;i++)box(.064*a,.017+i*.029,.245-i*.002,.091,.016,.021,carbon)
 }
 round(0,-.137,.182,.248,.054,.071,.017,oxide,6.2)
}
