'use strict';
// Repeated window bays, slats and railings on the built coast.
const spireGlazing=fittings(signs.flatMap(a=>[-1,0,1].flatMap(j=>[
 [a*.499,0,j*.186,.008,.961,.092],[j*.186,0,a*.499,.092,.961,.008]
])));
const depotSlats=fittings(Array.from({length:9},(_,i)=>[0,0,(i-4)*1.97,.071,19.36,.046]));
const resortRails=fittings(Array.from({length:11},(_,j)=>[0,0,1.874*(j-5),.076,.893,.076]));
const resortMullions=fittings(Array.from({length:9},(_,j)=>[0,0,2.01*(j-4),.282,2.819,.164]));
const strandDashes=fittings(lanes.filter(a=>a!==0).flatMap(a=>
 Array.from({length:5},(_,j)=>[a*LANE*.5,0,(j-2)*2,.085,.017,1.129])));
// A ten-metre bay of the permanent way. Reuse the same hardware on
// every tile. The two tie colours, clips and bolts are separate batches.
const railFence=fittings(Array.from({length:5},(_,i)=>[0,.688,2*i-4,.114,1.146,.115])
 .concat([.68,.899,1.22].map(y=>[0,y,0,.137,y>1?.111:.049,10])));
const railCaps=fittings(Array.from({length:5},(_,i)=>[0,.269,2*i-4,.206,.25,.225]));
const railBed=(()=>{
 const ties=[[],[]],seats=[],studs=[],slabs=[[],[]],anchors=[];
 const rail=[[],[],[],[]];
 for(const lane of lanes){
  const x=lane*LANE;
  if(lane<=0)for(let j=-2;j<=2;j++){
   slabs[+(mod(j+lane,3)===0)].push([x,.055,j*2,1.35,.143,1.984]);
   for(const a of signs)anchors.push([x+a*.48,.0075,j*2+.791,.096,.015,.143])
  }
  for(let j=0;j<12;j++){
   const z=(j-5.5)*10/12;
   ties[+(mod(j+lane,3)===0)].push([x,.031,z,2.41,.126,.285]);
   for(const a of signs){
    const cx=x+a*.799;
    seats.push([cx,.017,z,.297,.074,.219]);
    for(const b of signs)studs.push([cx+.111*b,.061,z,.046,.046,.053])
   }
  }
  for(const a of signs){
   const u=x+a*.799;
   rail[0].push([u,.18,0,.083,.154,10]);
   rail[1].push([u,.152,0,.174,.031,10]);
   rail[2].push([u,.244,0,.132,.061,10]);
   rail[3].push([u,.281,0,.073,.015,10])
  }
 }
 return {ties:ties.map(fittings),seats:fittings(seats),studs:fittings(studs),
         slabs:slabs.map(fittings),anchors:fittings(anchors),rail:rail.map(fittings)}
})();
// Three sleepers per gravel insert. Use a private seed so neither the
// choice of detail level nor the order of draws can disturb the stones.
function gravelInsert(slab,kind){
 const out=[];
 let key=49051+kind*1657;
 const random=()=>((key=Math.imul(key,1664525)+1013904223|0)>>>0)/4294967296;
 for(let j=0;j<3;j++)for(let k=0;k<50;k++){
  const x=-4.96+.2*k+.134*random(),offset=abs(x-LANE*Math.round(x/LANE));
  if(abs(offset-.799)<.172||slab&&x<.78&&offset<.77)continue;
  const z=(j-1)*10/12-.55+.263*random();
  const w=.072+.065*random(),h=.04+.035*random(),d=.069+.055*random();
  const chip=ballastChips[floor(random()*3)];
  for(let i=0;i<chip.length;i+=6)
   out.push(x+chip[i]*w,chip[i+1]*h,z+chip[i+2]*d,chip[i+3]/w,chip[i+4]/h,chip[i+5]/d)
 }
 return mesh(out)
}
const railwayGravel=[false,true].map(b=>[0,1,2].map(i=>gravelInsert(b,i)));
function railFittings(s,sec){
 const slab=sec.u%120<80&&sec.end>30;
 const near=step(36,13,abs(s-D));
 const drawBay=(shape,c,g)=>draw(shape,0,0,0,1,1,1,c,g);
 const kit=railBed;
 drawBay(kit.ties[0],0x968778,6.06);drawBay(kit.ties[1],0x7a6d63,6.06);
 if(slab){
  drawBay(kit.slabs[0],0xb5a696,6.06);drawBay(kit.slabs[1],0xc2b5a2,6.06);
  if(near)draw(kit.anchors,0,.125,0,1,near,1,carbon,6.29)
 }
 if(near){
  const size=near*step(.13,.38,geomDetail);
  draw(kit.seats,0,.094,0,1,near,1,0x3c3d39,6.29);
  if(size)draw(kit.studs,0,.094,0,1,size,1,graphite,6.5);
  const variant=floor(s/10);
  for(let i=0;i<4;i++){
   const z=(i-1.5)*2.5,fade=step(21,9,abs(s-D-z))*size;
   if(!fade)continue;
   const part=railwayGravel[+slab][(variant+i)%3];
   draw(part,0,-.017+.051*fade,z,1,fade,1,ballastTones[(variant+3*i)%5],3.38)
  }
 }
 drawBay(kit.rail[0],0x634731,6.29);drawBay(kit.rail[1],0x573d28,6.29);
 drawBay(kit.rail[2],0x8b674d,6.58);drawBay(kit.rail[3],0xb09b84,6.58);
 if(stageAt(s))lowStation(s,sec)
}

// The causeway is fixed to one survey station, independent of whether
// the event is running. Its end bays are open tunnels for the express.
const expressSleepers=fittings(Array.from({length:76},(_,j)=>[1.08*(j-37.5),7.641,0,.253,.137,2.386]));
const expressBrace=fittings(Array.from({length:10},(_,j)=>[1.366*(j-4.5),6.801,0,.149,1.02,.177,(j%2?1:-1)*1.376]));
const expressWindows=fittings([-2.48,-1.554,-.522,.522,1.554,2.48].map(x=>[x,2.057,1.244,.783,.989,.061]));
const expressVents=fittings(Array.from({length:12},(_,i)=>[(i-5.5)*.317,3.162,0,.153,.063,1.38]));
function expressMouth(x,length){
 box(x,1.378,0,length,11.782,6.71,0x988d7d,6.1);
 at(x,0,0,0,half,0,()=>{
  draw(viaduct,0,10.144,0,2.087,1.934,length,limestone,6.1);
  for(const a of signs){
   box(a*2.699,8.671,0,1.224,3.075,length,cement,6.1);
   box(a*2.699,11.411,0,1.224,2.498,length,limestone,6.1);
   box(a*2.14,10.54,0,.125,.162,length,0xffc989,3.92)
  }
 });
 box(x,12.898,0,length+.16,.544,6.919,0x71665c,6.1);
 for(let j=0;j<5;j++){
  const u=x+length*(j-2)/5;
  box(u,3.082,3.387,length*.167,3.423,.157,0x243d45,6.33);
  for(let i=0;i<3;i++)box(u,2.407+.711*i,3.534,length*.167,.177,.24,0x967054,6.18);
  box(u+length*.086,5.612,3.411,.401,13.871,.489,cement,6.1);
  box(u+length*.086,11.831,3.731,.144,2.194,.176,oxide,6.18)
 }
 box(x,.979,3.47,length,.41,.72,cement,6.1);
 box(x,6.841,3.47,length,.539,.734,limestone,6.1);
 const inner=x-Math.sign(x)*length*.5;
 for(const a of signs){
  box(inner,.947,2.68*a,.554,12.28,1.24,oxide,6.18);
  box(inner,9.971,2.693*a,.331,5.922,.578,oxide,6.18);
  box(inner,7.368,a*2.687,.638,.623,1.318,limestone,6.1)
 }
}
function expressBridge(){
 box(0,7.359,0,82,.431,4.04,0x494e51,6.29);
 draw(expressSleepers,0,0,0,1,1,1,0x644c3a,3.04);
 // Steel heads top out at 7.827. The girder webs stay below the sill
 // of the moving train, leaving the windows visible from the lower line.
 for(const a of signs){
  box(0,7.756,.799*a,82,.142,.136,alloy,6.58);
  box(0,7.533,1.961*a,81.9,.36,.201,cement,6.1);
  for(let j=0;j<3;j++){
   const x=(j-1)*14.557;
   draw(expressBrace,x,0,1.662*a,1,1,1,oxide,6.18);
   box(x,6.282,1.659*a,14.56,.197,.337,oxide,6.18);
   box(x,7.158,1.659*a,14.56,.183,.337,oxide,6.18)
  }
 }
 for(let i=-1;i<=1;i++){
  const x=(i+.5)*14.557;
  box(x,.426,0,1.748,11.461,3.67,0x9c9488,6.1);
  box(x,-1.446,0,2.51,3.976,4.106,0x6d655c,6.1);
  box(x,5.921,0,2.901,.579,4.074,limestone,6.1);
  box(x,3.583,1.869,.538,4.338,.187,oxide,6.18);
  for(let a of signs){
   girder([x+.338*a,4.218,0],[x+2.47*a,6.251,0],.432,2.201,cement,6.1);
   box(x,6.695,a*1.658,.503,.93,.672,graphite,6.29)
  }
 }
 for(let i=-3;i<=3;i++){
  box(i*1.967,7.021,0,.242,.318,3.821,graphite,6.29);
  if(i%2===0)box(i*1.967,6.823,0,.185,.093,1.782,0xfad6a1,3.93)
 }
 expressMouth(-27,28);expressMouth(31.48,19.04);
 // Paired ventilation towers share a masonry plinth above the portal.
 for(const a of signs){
  const x=30+a*3.23;
  box(x,17.31,0,4.76,8.551,5.116,0xb79a77,6.1);
  box(x,20.855,0,5.042,.591,5.583,limestone,6.1);
  for(let j=0;j<4;j++)box(x,19.381-.49*j,2.576,3.62,.236,.092,carbon,6.29);
  cyl(x,22.361,0,2.573,2.867,oxide,.891,16,6.18);
  cyl(x,23.757,0,2.689,.31,graphite,1,16,6.29)
 }
}
function expressCar(x,lead,last,near){
 at(x,7.827,0,0,0,0,()=>{
  round(0,1.784,0,8.904,2.594,2.466,.41,lead?0xc56a30:0xc5b59f,6.51);
  round(0,1.941,0,8.892,1.527,2.495,.254,0x243136,6.33);
  draw(expressWindows,0,0,0,1,1,1,0xffce82,3.92);
  draw(expressVents,0,0,0,1,1,1,graphite,6.29);
  round(0,.869,1.231,8.682,.391,.092,.086,oxide,6.18);
  box(0,.496,0,7.779,.503,1.759,0x202326,6.29);
  if(!last)box(-4.564,1.478,0,.32,2.43,2.117,carbon,6.29);
  for(const a of signs){
   box(3.427*a,1.638,1.25,.947,2.202,.063,lead?0x854625:0x92846f,6.51);
   box(3.427*a,2.081,1.283,.711,.871,.054,0x203840,6.33);
   box(3.427*a,1.593,1.322,.049,2.16,.027,graphite,6.29);
   if(lead||last){
    const end=lead?1:-1;
    box(end*4.409,1.956,.516*a,.123,1.212,.99,0x253133,6.33);
    box(end*4.493,1.061,.787*a,.097,.196,.388,lead?0xffedc2:0xfa4427,3.93)
   }
   for(const b of signs){
    const x=a*2.763+b*.519;
    rod([x,.302,-.913],[x,.302,.913],.604,0x262a2f,1,10,6.29);
    if(near)rod([x,.302,.913],[x,.302,.946],.262,alloy,1,9,6.51)
   }
  }
 })
}
function passingExpress(pivot){
 const delta=timeAt(D)-timeAt(pivot.s),z=D-pivot.s;
 if(z< -156||z>12)return;
 const head=31.45+17.4*delta;
 if(head< -31||head>65)return;
 occlusion=step(110,156,-z);
 at(0,height(pivot.s)-trackY-.618,z,0,0,0,()=>{
  for(let i=0;i<4;i++){
   const x=head-4.51-i*9.129;
   if(x< -31||x>21)continue;
   expressCar(x,i===0,i===3,z> -49)
  }
 },-1,1,1)
}

// Recessed cabinets, duct runs and tiled station walls. Preserve a solid
// foundation beneath every descending tile of the optional lower line.
const stationTiles=fittings(Array.from({length:12},(_,j)=>[0,2.831,(j-5.5)*.811,.062,2.684,.753]));
const ductBars=fittings(Array.from({length:6},(_,j)=>[0,1.704+.193*j,0,.111,.078,3.453]));
const depotDoor=fittings(Array.from({length:14},(_,j)=>[0,.31+.22*j,0,.128,.2,4.182]));
function lowStation(s,sec){
 box(0,-5.87,0,12.964,10.962,10,cement,6.1);
 const i=floor(sec.u/10);
 for(const side of signs){
  const wall=side*6.231;
  draw(stationTiles,wall,0,0,1,1,1,i%3?0xa99172:0xb7aca1,6.1);
  box(wall,4.398,0,.123,.311,10,0x416c6c,6.18);
  box(wall,.953,0,.243,.581,10,0x763c2a,6.18);
  if(i%3===1){
   box(side*6.177,2.483,0,.156,2.421,4.016,graphite,6.29);
   draw(ductBars,side*6.072,.176,0,1,1,1,alloy,6.52)
  }else{
   box(side*6.156,2.49,0,.161,2.621,6.891,0x173339,6.33);
   for(let j=-2;j<=2;j++)box(side*6.071,2.535,j*1.22,.116,2.661,.11,cement,6.1);
   box(side*6.023,3.792,0,.244,.092,6.875,0xffd99a,3.92)
  }
  for(let j=0;j<2;j++)box(side*5.963,5.359+j*.19,0,.154,.139,10,j?alloy:oxide,6.29)
 }
}
function waysideSignal(side,index){
 const x=5.178*side;
 box(x,.384,0,.417,.453,.354,0x7f7768,6.1);
 cyl(x,1.684,0,.123,2.46,graphite,.799,8,6.29);
 round(x,2.963,0,.548,1.244,.211,.137,0x222829,6.29);
 const proceed=index%3!==1;
 for(let j=-1;j<=1;j++){
  const on=proceed?j<0:j===0;
  box(x,3.112+.349*j,.179,.382,.041,.273,graphite,6.29);
  ball(x,2.941+.349*j,.119,.236,.236,.083,on?(proceed?0x6ce6bc:0xffb746):0x523932,on?3.93:6.33)
 }
 box(x,2.038,0,.438,.363,.121,cream,6.1);
 box(x,2.052,.069,.234,.112,.049,ink,6.29)
}
function railwayDepot(i){
 const door=i%3===0;
 box(-8.051,-.254,-4.99,3.841,.789,19.937,0x8a7c6d,6.1);
 at(-9.466,0,-5.621,0,0,0,()=>{
  if(door){
   box(0,1.799,0,.196,3.541,4.743,graphite,6.29);
   draw(depotDoor,.131,0,0,1,1,1,0x667375,6.29);
   box(.479,3.718,0,1.452,.217,5.311,alloy,6.29);
   box(.941,3.536,0,.116,.148,4.376,0xffd4a6,3.92);
   box(1.969,.718,1.016,1.039,1.159,1.017,0x725132,3.04);
   for(const a of signs)box(2.506,.716,1.018+a*.332,.038,1.178,.077,0x322829,6.29);
  }else{
   box(.075,2.249,0,.193,2.263,6.878,0x19383d,6.33);
   for(let j=-2;j<=2;j++)box(.198,2.248,j*1.243,.124,2.472,.129,limestone,6.1);
   box(.343,1.048,0,.682,.248,7.053,cement,6.1);
   box(.317,3.523,0,.65,.239,7.193,cement,6.1);
   box(.24,2.556,0,.099,.109,6.836,limestone,6.1)
  }
  for(const a of signs){
   box(.119,4.341,a*4.79,.537,8.463,.434,0x6b3826,6.18);
   box(.427,3.434,a*4.791,.234,6.532,.352,alloy,6.29)
  }
 })
}
function endGallery(){
 // The upper path turns into the hillside at its far end.
 box(-4.792,5.531,-28.338,8.598,.715,3.011,limestone,6.1);
 box(-4.791,6.054,-29.771,8.661,.431,.193,cement,6.1);
 box(-4.791,6.756,-29.771,8.719,.084,.093,graphite,6.29);
 for(let j=0;j<7;j++)box(-.53-1.395*j,6.448,-29.771,.084,.634,.097,graphite,6.29);
 box(-.543,6.14,-28.338,.17,.571,3.013,cement,6.1);
 box(-.543,6.756,-28.338,.098,.089,3.014,graphite,6.29);
 box(-.543,6.528,-28.339,.082,.492,.084,graphite,6.29);
 girder([-6.317,3.98,-28.348],[-4.939,5.316,-28.348],.362,.642,cement,6.1)
}
function stationBridge(u){
 at(0,0,0,0,.21,0,()=>{
  bayArch(7.38,7.48,1.33,5.54,1.01);
  at(16.778,0,0,0,0,0,()=>bayArch(7.38,7.48,1.33,5.53,1.006));
  for(let a of signs){
   const x=a*8.396;
   box(x,2.1,2.872,1.48,8.5,.35,vermilion,6.2);
   for(let k=0;k<3;k++)box(x+k*.217-.211,7.28,2.895,.11,3.72,.238,alloy,6.5);
   box(8.727,12.889,2.53*a,34.211,.114,.113,carbon,6.29);
   box(8.727,12.26,2.543*a,34.14,.103,.085,alloy,6.29)
  }
  for(let j=0;j<11;j++){
   const q=-6.96+3.097*j;
   box(q,10.87,2.78,1.988,1.07,.062,carbon,6.29);
   box(q,10.87,2.868,.073,1.086,.143,limestone,6.1);
   box(q,11.46,2.801,3.1,.123,.418,cement,6.1);
   for(const a of signs)box(q,12.381,a*2.533,.114,1.017,.116,graphite,6.29)
  }
  // A closed caisson separates the sea from the lift lobby. Its doors
  // open directly onto the deck. The island has no standalone towers.
  box(30.141,3.452,0,10.027,16.915,9.982,0x968a75,6.1);
  box(30.171,-1.373,0,11.251,3.282,10.787,0x736d65,6.1);
  box(30.172,11.703,0,10.119,.437,10.287,limestone,6.1);
  box(30.174,13.761,0,8.816,3.749,9.321,0x8f5841,6.18);
  box(25.738,13.468,0,.198,3.056,3.433,0x232f35,6.33);
  box(25.55,15.06,0,1.173,.27,4.644,limestone,6.1);
  for(const a of signs){
   box(25.057,5.897,3.81*a,.672,11.407,.683,cement,6.1);
   box(30.173,13.839,a*4.683,7.856,1.467,.136,0x21353d,6.33);
   box(25.791,13.512,3.421*a,.257,3.218,.882,limestone,6.1)
  }
  for(let j=0;j<4;j++){
   const x=26.51+j*2.373;
   box(x,5.917,4.998,1.475,8.132,.131,0x6b6259,6.1);
   box(x,5.887,5.098,.477,9.94,.163,oxide,6.18);
   box(x,5.887,5.249,.09,9.97,.163,alloy,6.51)
  }
  spire(30.29,15.459,.015,7.22,19.287+5.6*sin(u));
  spire(-7.39,11.87,.013,3.43,7.54);
  for(const a of signs)draw(stacks[(floor(u/20)+(a+1))%5].stack[0],
    29.117,-2.811,a*7.33,12.46,5.16,8.7,0x908d88,2.46)
 })
}

// A survey launch, winch and instrument shed at the tidal steps.
function surveyQuay(){
 box(9.73,-2.138,0,6.65,4.512,16.745,0x766858,6.1);
 box(9.73,.086,0,6.824,.237,16.907,cement,6.1);
 for(const a of signs){
  for(let i=0;i<3;i++)
   box(7.224+2.76*i,-1.448,a*8.201,.429,3.641,.789,0x503f32,3.04);
  box(9.749,1.244,a*8.132,6.439,.083,.085,graphite,6.29);
  for(let i=0;i<5;i++)box(6.613+i*1.558,.756,a*8.132,.076,1.133,.078,graphite,6.29);
  box(13.081,-1.371,a*2.609,.457,3.541,.494,0x53483c,3.04)
 }
 for(let i=0;i<10;i++)
  box(13.673,-1.226-.115*i,5.193-i*.453,1.422,2.327-i*.221,.463,0xa99b85,6.1);
 box(13.984,-2.385,-1.849,2.134,.457,5.33,0x7c583c,3.04);
 for(let z of [-4.071,.237])cyl(14.69,-2.68,z,.212,2.421,0x745844,1,7,3.04);
 for(const a of signs)rod([14.69,-1.65,-1.99+a*2.112],[15.714,-1.986,-1.647+a*1.41],.034,0x916342,1,6);
 box(9.534,.898,-5.106,4.021,1.42,3.98,0x9d4a2d,6.18);
 box(9.532,2.141,-5.106,3.942,1.214,3.822,0x254453,6.33);
 box(9.532,2.894,-5.106,4.377,.323,4.362,limestone,6.1);
 for(const a of signs)for(const b of signs)box(9.534+1.952*a,2.164,-5.106+1.938*b,.161,1.371,.159,cream,6.1);
 box(8.581,1.4,-3.079,1.115,2.385,.17,0x48433e,6.29);
 box(8.586,1.988,-2.98,.832,.897,.083,0x2e4c50,6.33);
 cyl(10.933,4.72,-5.176,.103,3.789,graphite,.588,7,6.29);
 for(let i=0;i<3;i++)box(10.933,5.616+.48*i,-5.176,1.731-.421*i,.075,.113,alloy,6.52);
 // Pair of outriggers and a suspended sampling frame.
 const mast=11.67;
 cyl(mast,2.751,5.462,.352,5.18,oxide,.812,10,6.18);
 girder([mast,4.996,5.462],[16.118,6.847,5.462],.248,.189,oxide,6.18);
 girder([mast,3.368,5.462],[14.54,6.115,5.462],.166,.197,alloy,6.29);
 cyl(16.088,2.311,5.462,.041,9.117,graphite,1,6);
 cyl(16.088,-2.119,5.462,.791,1.09,orange,.794,10,6.18);
 cyl(16.088,-2.161,5.462,.771,.262,cream,.811,10,6.18);
}
function surveyLaunch(s){
 at(16.591,-2.829,-1.647,.013*sin(time),0,.021*cos(time),()=>boat({s:s+1.647,l:5.82,color:oxide},s+1.647));
}
function surveyCrew(s){
 onlooker(8.569,.207,1.226,floor(s/20),'crew',-.88);
 onlooker(10.893,.207,2.974,floor(s/20)+3,'crew',-.69)
}
function launchCliff(s){
 // The tidal shelf falls away just under the final gantry.
 for(const a of signs){
  draw(stacks[a+2].stack[0],a*5.264,-89,3.61,15,83,19.91,0x68615b,2.46);
  draw(stacks[a+3].stack[0],a*9.177,-12,-3.146,6.267,9.397,11.127,0x7e7771,2.46)
 }
}
