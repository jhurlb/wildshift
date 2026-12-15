'use strict';
const fallDuration=1.55;

// The contact frame follows the pitch of the track. Undo its origin
// before drawing so the rig can use its ordinary foot and hand solves.
function fallFrame(p,x,y,z,rx,ry,rz,draw,pivotY=0){
 const saved=M,a=tilt(D);
 M=transform(p.x,0,0,a,0,0);
 M=transform(x,y+pivotY,z,rx,ry,rz);
 M=transform(0,-pivotY,0);
 M=transform(0,0,0,-a,0,0);
 M=transform(-p.x,0,0);
 draw();M=saved
}
// Use the resting point of the board, wheel or body. A displaced
// shadow makes a grounded object look as though it is still airborne.
const tumbleContact={x:0,y:0,z:0,weight:0};
function fallContact(q,x,z,lift=0){
 const r=tilt(D),f=tumbleContact;
 f.x=q.x+x;f.y=-z*sin(r);f.z=z*cos(r);
 f.weight=1-clamp(q.jump+.69*max(0,lift))
}
function wipeout(p,pose){
 fallContact(p,0,0,2);
 const side=p.x>.6?-1:p.x<-.6?1:p.lead||1;
 const react=pose.wild?frontierFall:coastFall;
 react(p,pose,p.fall,side)
}

// One contact sequence per ride, keyed by Coast ID or 10 + Frontier index.
// The timing of each contact is a fraction of its animation.
function fallSample(name,rate,duration){
 const scene=+name.slice(4),out=new Float32Array(Math.round(rate*duration));
 const {imul,cos,sin,exp,sqrt,PI,min,max,abs}=Math;
 const n=out.length,k=2*PI/rate;
 let seed=imul(scene+117,157187)+283|0;
 function rand(){seed=imul(seed,1664525)+1013904223|0;return seed/2147483648}
 // A moving band of friction noise. The last two arguments control the
 // position of the loudest point and the irregularity of the contact.
 function rub(u,d,lo,hi,level,peak=.025,grain=.23){
  const first=n*u|0,len=rate*d|0,end=min(n-first,len),attack=max(12,len*peak);
  let b=0,a=0,p=0,v=0,g=1,dg=0;
  for(let i=0;i<end;i++){
   const x=i/len;
   if(!(i&63)){
    const f=k*(lo+(hi-lo)*x),q=sin(f)*.66;
    b=q/(1+q);a=2*cos(f)/(1+q);
    dg=(1+grain*rand()-g)/64
   }
   const white=rand(),y=b*white+p;
   p=a*y+v;v=(2*b-1)*y-b*white;
   g+=dg;
   const e=i<attack?i/attack:(len-i)/(len-attack);
   out[first+i]+=y*level*g*e*e
  }
 }
 // Three contact modes. A short, rough onset gives way to a wider
 // body resonance. Higher modes die out first.
 function hit(u,d,hz,level,r=2.37){
  const first=n*u|0,end=min(n-first,rate*d|0),f=k*hz*(1+.04*rand());
  const c=exp(-9/(rate*d)),b=c*c;
  const s=2*cos(f)*c,t=2*cos(f*r)*b,h=b*b;
  const z=2*cos(f*1.36)*c;
  let x=0,y=-sin(f),v=0,w=-sin(f*r),m=0,l=-sin(f*1.36);
  for(let i=0;i<end;i++){
   const low=x*s-b*y,high=v*t-w*h,mid=m*z-b*l;
   y=x;x=low;w=v;v=high;l=m;m=mid;
   out[first+i]+=(low+.41*high-.43*mid)*level*.85*min(1,i*.062)
  }
  rub(u,min(.163,d*.82),min(2463,hz*2.6),hz*.78,level*1.1,.079,.54);
  rub(u,min(.069,d*.48),min(5927,hz*9),min(3572,hz*3),level*.8,.068,.47)
 }
 function ticks(u,v,num,hz,level,d=.049){
  for(let j=0;j<num;j++){
   const x=(j+.25*rand()+.25)/num;
   hit(u+(v-u)*x,d*(1+.28*rand()),hz*(1+.31*rand()),level*(1-.49*x)*(1+.43*rand()))
  }
 }
 // A cavity in water rings higher as it contracts.
 function drops(u,v,num,hz,level){
  for(let j=0;j<num;j++){
   const x=(j+.5+.47*rand())/num,start=n*(u+x*(v-u))|0;
   const f=k*hz*(1+.64*rand()),d=.084+.04*rand(),end=min(n-start,rate*d|0);
   let a=level*(.84-.36*x+.29*rand()),p=0,pull=.29;
   const decay=exp(-6/(d*rate));
   for(let i=0;i<end;i++){
    p+=f*(1-pull);pull*=.9966;
    out[start+i]+=a*sin(p)*min(1,i*.029);a*=decay
   }
  }
 }
 function wash(u,d,level,bright=1){
  rub(u,d*.73,495,108,level*1.76,.074,.67);
  rub(u+.014,d*.7,932,2260,level*.63,.19,.51);
  rub(u+.034,d,2980,5470,level*bright*.49,.27,.39);
  rub(u+.023,d*.67,1727,688,level*.84,.24,.89);
  drops(u+.042,u+d*.57,17,1586,level*.196)
 }
 // One noisy exciter can become an engine, a vocal fold or tyre
 // chatter. Its modulation stays independent of the pitch envelope.
 function call(u,d,lo,hi,peak,level,kind){
  const start=n*u|0,len=rate*d|0,end=min(n-start,len);
  const motor=kind==='motor',skid=kind==='tyre',frog=kind==='frog';
  const duck=kind==='duck',gull=kind==='gull';
  const beat=motor?12:frog?31:duck?42:skid?16:23;
  const focus=gull?2.071:duck?3.33:frog?5.35:motor?3.87:skid?1.049:4.42;
  const jitter=motor?.19:skid?.57:duck?.33:frog?.11:gull?.133:.24;
  const pitch=1+.038*rand(),gate=motor?.85:skid?.72:frog?.56:.78;
  let p=0,breath=0,shake=0,wind=0;
  for(let i=0;i<end;i++){
   const x=i/len,z=2*x-1,arc=1-z*z;
   wind+=.12*(rand()-wind);breath+=.024*(wind-breath);
   const hz=lo+x*(hi-lo)+peak*arc;
   shake+=k*beat*(1+breath);
   p+=k*hz*pitch*(1+breath*jitter+.013*sin(shake));
   const e=min(1,i/(rate*.019),3.6*(1-x))*(gate+(1-gate)*sin(shake))*level;
   const phase=p+wind*(skid?1.25:motor?.07:frog?.87:.56);
   const v=sin(phase)+.55*sin(phase*2)+.31*sin(phase*3);
   const nasal=sin(phase*focus)+.39*sin(phase*(focus+1));
   const grit=motor?sin(phase*6.027)*.19+sin(phase*9.014)*.17+wind:.36*wind;
   out[start+i]+=e*(v*(motor?.54:.43)+nasal*(skid?.3:motor?.36:.61)+grit)
  }
 }
 function tyres(u,d,hz,level){
  rub(u,d,hz*1.7,hz*.59,level,.19,.68);
  rub(u,d*.73,3094,1203,level*.47,.14,.62);
  rub(u,d*.81,287,125,level*1.27,.31,.43);
  call(u,d,hz,hz*.8,hz*.119,level*.347,'tyre')
 }
 function motor(u,d,hz,level){
  rub(u,d,299,94,level*1.19,.071,.67);
  rub(u,d*.76,1247,278,level*.59,.21,.67);
  call(u,d,hz,hz*.47,hz*.134,level,'motor')
 }
 function gull(u,level){
  call(u,.241,678,513,535,level,'gull');
  call(u+.163,.129,717,545,283,level*.69,'gull')
 }
 function wings(u,count){
  for(let j=0;j<count;j++){
   const t=u+.081*j;
   rub(t,.132,578,122,1.04-.077*j,.33,.42);
   rub(t+.021,.088,1820,3420,.28-.017*j,.12,.38)
  }
 }
 function snow(u,d,level){
  rub(u,d,767,169,level,.18,.71);
  rub(u,d*1.34,4230,896,level*.53,.28,.62);
  ticks(u,u+d*.42,12,633,level*.14,.025)
 }
 switch(scene){
 case 0: // The loose suitcase hits first. The loaded cart pivots on its casters.
  rub(0,.21,1878,548,.57);hit(.012,.15,109,.49);
  hit(.104,.268,227,.55);hit(.111,.238,810,.246,2.83);
  hit(.118,.287,1363,.167);hit(.131,.178,1661,.134);
  call(.352,.312,1232,727,153,.114,'tyre');
  rub(.114,.966,360,173,.69,.11,.43);
  rub(.124,.933,1779,512,.313,.246,.89);
  for(let j=0;j<13;j++){
   const t=.111+.024*j+.00208*j*j+.006*rand();
   hit(t,.073,297+93*rand(),.139);hit(t+.011+.005*rand(),.049,843+207*rand(),.127)
  }
  hit(.503,.184,157,.44);hit(.546,.359,87,.88);rub(.536,.322,1109,283,.69,.11);
  hit(.566,.146,425,.276);rub(.693,.317,2780,902,.275,.27,.61);
  hit(.714,.119,164,.29);hit(.793,.111,236,.134);break;
 case 1: // A roll of suit fabric. Each downstroke approaches the backpack.
  rub(0,.841,933,215,.73,.39);rub(.024,.587,2490,1121,.268,.461);
  for(let j=0;j<4;j++){
   const t=.296+j*2*PI/47,level=[.656,.84,1,.349][j];
   rub(t,.148,658,176,level,.32,.52);rub(t+.018,.09,1620,3172,.32*level,.18)
  }
  hit(.682,.186,157,.538);hit(.703,.123,243,.288);
  gull(.728,.336);break;
 case 2: // A rolling snowball packs down and springs upright on its board.
  snow(0,.467,.932);hit(.17,.353,87,.67);snow(.257,.284,.68);
  hit(.419,.229,107,.481);snow(.536,.448,.744);rub(.351,.439,374,144,.58,.32,.93);
  rub(.57,.387,628,2106,.617,.42);
  hit(.864,.176,209,.471);drops(.862,.874,1,643,.266);snow(.888,.142,.274);break;
 case 3: // Pump cuts, water lifts the hull, then the stern lands twice.
  motor(0,.312,127,.56);hit(.011,.25,77,.585);
  wash(.018,.71,.707);rub(.019,.739,152,841,.894,.529,.53);
  rub(.171,.45,142,424,.693,.462,.91);rub(.332,.362,2130,373,.51,.487,.59);
  hit(.572,.256,86,.731);wash(.554,.512,.977,1.15);
  hit(.873,.149,122,.351);drops(.781,.963,17,1923,.163);break;
 case 4: // Maple tail, two soles, a parting tap and the trucks skittering away.
  hit(.005,.17,185,.644);hit(.021,.079,551,.33);
  rub(.024,.421,1067,306,.663,.27,.58);ticks(.032,.251,14,412,.249,.031);rub(.04,.418,1103,409,.441,.23,.879);
  hit(.193,.108,342,.36);rub(.233,.271,544,2135,.369,.526);
  hit(.367,.16,105,.41);hit(.382,.136,139,.317);
  hit(.41,.201,168,.698);hit(.422,.091,493,.369);
  rub(.479,.39,1343,322,.419,.29);
  hit(.741,.174,245,.53);hit(.759,.097,504,.259);
  ticks(.748,.994,9,419,.196,.039);hit(.918,.117,349,.37);break;
 case 5: // The pufferfish takes a deep breath, swells and lets tiny bubbles out.
  motor(.002,.419,103,.4);rub(.049,.87,268,96,1.38,.24,.52);
  drops(.094,.498,33,793,.37);drops(.19,.72,26,1432,.193);
  rub(.439,.317,221,517,.879,.75,.51);
  call(.467,.242,93,243,22,.139,'frog');drops(.496,.617,6,373,.32);
  hit(.639,.211,157,.557,1.771);drops(.639,.649,1,354,.58);
  rub(.752,.251,432,131,.639,.31);drops(.73,.963,7,584,.423);break;
 case 6: // The rear axle loads up, breaks away and catches again.
  call(0,1.317,153,93,50,.429,'motor');
  rub(.049,.956,261,74,.529,.13);
  tyres(.044,.528,665,.81);
  tyres(.31,.69,549,.639);tyres(.671,.283,803,.43);
  rub(.709,.409,1630,228,.53,.19,.47);hit(.851,.181,97,.493);
  motor(.848,.195,94,.216);rub(.786,.317,3544,936,.371,.14,.63);break;
 case 7: // Cone spins, skater sits, hollow rubber settles on the helmet.
  tyres(0,.263,876,.49);rub(.055,.437,1096,359,.491,.28,.54);
  ticks(.009,.216,11,785,.146);hit(.134,.177,191,.421,1.61);
  rub(.211,.586,356,1529,.454,.55);
  hit(.539,.287,101,.634,2.429);rub(.514,.263,1643,319,.458,.263);
  hit(.731,.241,141,.68,1.63);hit(.817,.107,231,.226,1.66);
  call(.837,.166,433,277,66,.114,'tyre');break;
 case 8: // Chassis rebound, landing in sand, fiddler crab and two claw snaps.
  motor(0,.632,107,.56);rub(.052,.561,1797,377,.745,.32,.61);
  rub(.108,.464,4578,1710,.42,.35,.64);ticks(.099,.394,26,798,.118,.033);
  hit(.438,.23,104,.527);hit(.536,.316,82,.756);
  rub(.499,.342,1027,210,.719,.152,.69);ticks(.513,.731,13,773,.096,.026);
  for(let j=0;j<8;j++){
   const t=.544+.044*j+.006*rand();
   hit(t,.044,762,.159);hit(t+.013,.041,542,.113)
  }
  hit(.774,.083,1031,.396);hit(.781,.075,677,.243);
  hit(.944,.062,1241,.346);hit(.949,.071,847,.231);break;
 case 9: // The breaker closes over the rider. The board lands on the shoulder.
  rub(0,.473,1569,412,.647,.287,.476);hit(.131,.168,231,.471,1.72);
  wash(.185,.717,.837);rub(.188,.747,217,84,.734,.41,.58);hit(.427,.256,91,.703);
  rub(.34,.686,387,78,1.04,.45,.57);drops(.347,.668,13,575,.211);
  hit(.73,.226,185,.576);wash(.695,.399,.578);
  drops(.828,.955,13,1531,.184);hit(.932,.092,214,.28);break;
 case 10: // BMX front tyre catches, carton flaps part and buckle.
  tyres(.013,.284,421,.46);hit(.054,.146,111,.51);ticks(.071,.313,9,896,.17);
  for(let j=0;j<2;j++){
   const u=.151+.112*j;
   rub(u,.232,1810,434,.57,.18,.67);hit(u+.031,.117,287,.31)
  }
  hit(.535,.237,353,.39);ticks(.546,.709,8,1195,.13);
  hit(.665,.36,83,.76);rub(.64,.346,2117,301,.73,.17,.71);
  ticks(.684,.863,11,558,.18,.04);break;
 case 11: // Road brake, front-wheel judder, a gull on the bars.
  tyres(.008,.762,887,.59);ticks(.049,.397,11,1530,.102,.021);
  wings(.157,6);hit(.431,.15,109,.39);hit(.497,.119,167,.27);
  hit(.713,.114,331,.26);hit(.789,.115,433,.173);gull(.724,.392);break;
 case 12: // Airboat fan packs with reeds, marsh frog objects.
  motor(0,.987,96,.383);wash(.024,.39,.551);
  rub(.176,.337,3417,794,.586,.33,.67);
  ticks(.217,.445,16,556,.239,.023);hit(.592,.218,119,.41);
  call(.656,.244,117,93,32,.439,'frog');
  call(.842,.19,122,88,25,.354,'frog');drops(.863,.938,3,805,.26);break;
 case 13: // Kayak roll. Spray darkens underwater, each trout lands separately.
  hit(.014,.166,187,.49);wash(.089,.449,.61);
  rub(.209,.623,261,83,1.16,.383,.54);drops(.198,.513,12,571,.294);
  wash(.514,.419,.563);
  for(const u of [.648,.779,.91]){
   hit(u,.102,226,.314);rub(u,.073,3124,899,.414);
   drops(u,u+.063,4,926,.21)
  }
  hit(.94,.089,157,.54);rub(.918,.11,1865,572,.47,.31);break;
 case 14: // Raft slaps down in front of a family of ducks.
  wash(0,.474,.596);hit(.053,.256,89,.53,1.78);
  rub(.174,.44,994,207,.526,.47);wash(.49,.36,.69);
  hit(.536,.221,107,.57,1.7);hit(.602,.117,154,.32);
  for(let j=0;j<4;j++){
   const t=.594+.096*j;
   call(t,.147,269+j*42,187+j*37,69,.349-j*.028,'duck');
   drops(.782+j*.055,.814+j*.055,3,1023,.176)
  }break;
 case 15: // Land yacht heels, sheets creak, the leeward wheels rebound.
  rub(.001,.925,122,525,.84,.34,.47);
  rub(.035,.436,1443,428,.572,.28,.67);hit(.081,.247,132,.419);
  call(.158,.471,229,178,142,.177,'tyre');
  rub(.324,.483,3437,846,.51,.28,.74);ticks(.347,.539,11,1084,.129,.037);
  hit(.552,.24,124,.796);hit(.639,.168,157,.421);hit(.716,.109,171,.281);
  rub(.619,.48,384,1082,.416,.25,.6);break;
 case 16: // Motocross, a hot steam vent, then jets of grit off the shocks.
  motor(0,.612,146,.424);rub(.023,.728,278,2428,.87,.34,.251);
  rub(.125,.56,5880,2803,.46,.31,.37);
  ticks(.33,.593,11,705,.183);hit(.544,.343,73,.763);
  rub(.538,.279,1749,379,.63,.095,.59);hit(.611,.184,187,.312);
  motor(.686,.443,74,.317);break;
 case 17: // Harness releases. Lines draw tight, reserve silk snaps and flutters.
  rub(.005,.831,331,992,.746,.243,.42);hit(.082,.087,769,.274,2.79);
  rub(.098,.348,2867,611,.447,.17,.47);ticks(.121,.29,6,912,.117,.045);
  rub(.168,.413,1386,171,.659,.63,.69);hit(.346,.341,86,.769);
  hit(.372,.186,237,.339);rub(.351,.637,2047,458,.52,.13,.69);
  for(let j=0;j<5;j++)rub(.47+j*.098,.227,548,168, .55-j*.056,.267,.78);
  break;
 case 18: // MTB, freehub ticks and two layers of undergrowth.
  rub(.004,.47,611,217,.67,.17,.6);hit(.06,.161,134,.69);
  ticks(.009,.351,18,1354,.161,.033);
  rub(.222,.503,2447,486,.62,.14,.8);hit(.427,.241,397,.346,1.619);
  ticks(.42,.62,9,498,.174);hit(.603,.329,89,.696);
  for(let j=0;j<5;j++)rub(.557+j*.068,.232,3677,1212,.47-j*.06,.271,.92);
  break;
 case 19: // Snowmobile leaves a stack of snowballs.
  motor(0,.559,141,.42);snow(.103,.387,.855);hit(.413,.301,77,.711);
  for(let j=0;j<3;j++){
   const t=[.432,.57,.749][j];
   snow(t,.17,.544-j*.067);hit(t,.186,134+j*36,.463-j*.048)
  }
  hit(.77,.139,337,.29);rub(.832,.18,2253,769,.269,.341);break;
 case 20: // Steel on ice, the hole opens, a seal applauds the landing.
  for(let j=0;j<3;j++){
   const t=.023+j*.213;
   rub(t,.334,3984,873,.54-j*.052,.35,.39);
   call(t,.321,1479,1069,147,.096,'tyre')
  }
  wash(.321,.44,.39);ticks(.55,.691,12,1874,.128,.041);hit(.683,.292,88,.641);
  call(.72,.253,203,121,88,.414,'seal');
  for(const t of [.757,.899]){
   hit(t,.099,321,.283);rub(t,.084,3029,1567,.414)
  }break;
 case 21: // Longboard, umbrella ribs extend and the rider lands in a puddle.
  hit(.008,.176,185,.497);ticks(.013,.201,9,739,.148);
  rub(.054,.414,307,1087,.439,.51);
  for(let j=0;j<4;j++)hit(.19+j*.068,.078,832+129*j,.197);
  wash(.424,.341,.456);hit(.443,.172,218,.421);
  rub(.308,.558,1728,316,.487,.67,.64);
  wash(.576,.512,.673);hit(.664,.277,96,.769);hit(.698,.119,351,.287);
  ticks(.716,.984,17,1294,.117,.036);break
 }
 // First reflections provide a sense of space without an echo tail.
 const interior=scene===0||scene===7;
 const mix=interior?.182:scene===5?.157:.097;
 const early=interior?279:419,late=interior?663:1032;
 // Sand, compacted snow and the waterline damp the sharpest contacts.
 const tone=[.581,.631,.523,.577,.579,.559,.628,.582,.561,.547][scene]||.687;
 let dc=0,top=.001,power=0,air=0;
 for(let i=0;i<n;i++){
  let x=out[i];
  if(i>=early)x+=out[i-early]*mix;
  if(i>=late)x-=out[i-late]*mix*.68;
  air+=tone*(x-air);
  const a=air/sqrt(1+air*air);
  dc+=.008*(a-dc);
  const y=(a-dc)*min(1,i/31,(n-1-i)/471);
  out[i]=y;top=max(top,abs(y));power+=y*y
 }
 const scale=min(.61/top,.089*sqrt(n/power));
 for(let i=0;i<n;i++)out[i]*=scale;
 return out
}
