'use strict';
// Sky crossings are survey points in the valley. The approach, abutment,
// main span and opposing lanes all share the same station and deck datum.
const flightBridges=[205,725],deckHeight=12.89,bridgeHalf=29,portalX=43;
const bridgeApproach=u=>min(abs(u-flightBridges[0]),abs(u-flightBridges[1]));
function crossingRoad(x,length,finish,rail=true){
 const y=deckHeight;
 box(x,y-.138,0,length,.276,8.22,0x3c444b,3.318);
 box(x,y-.636,0,length,.732,7.927,0x51585c,6.27);
 const count=Math.round(length/3.64),pitch=length/count;
 for(let i=0;i<count;i++)
  box(x+(i+.5)*pitch-length*.5,y+.013,0,1.74,.025,.105,0xffd17b,3.337);
 for(const a of signs){
  box(x,y+.018,a*3.272,length,.035,.102,linen,3.337);
  box(x,y+.072,a*3.868,length,.191,.466,cement,6.1);
  box(x,y-.348,a*4.063,length,.494,.152,finish,6.28);
  if(!rail)continue;
  box(x,y+.774,a*3.986,length,.112,.112,alloy,6.5);
  for(let i=0;i<count;i++){
   const s=x+(i+.5)*pitch-length*.5;
   box(s,y+.446,a*3.986,.1,.641,.107,alloy,6.5);
   if(i%2===0)box(s,y+.664,a*4.071,.223,.104,.08,0xffdfa8,3.94)
  }
 }
}
function skyViaduct(snow=false){
 const rust=snow?0x2f5966:0xc45134,shade=snow?0x28404b:0x803628;
 crossingRoad(0,bridgeHalf*2,rust);
 for(const a of signs){
  const x=a*14.39,y=deckHeight;
  // Forked pylons straddle the carriageway. Each stay lands on a
  // cantilever outside the curb instead of running through traffic.
  box(x,10.922,0,2.414,1.958,10.039,cement,6.08);
  box(x,3.82,0,2.04,12.64,5.583,0xaca799,6.06);
  box(x,-2.4,0,3.786,1.081,6.801,0x726e66,6.06);
  box(x,y+8.74,0,1.18,.93,7.765,rust,6.29);
  box(x,y+8.12,0,.694,.28,7.84,shade,6.28);
  for(const b of signs){
   const top=[x,24.31,3.371*b],base=[x,11.73,4.491*b];
   girder(base,top,1.127,.856,rust,6.29);
   rod([x,23.78,3.416*b],[x,24.68,3.33*b],.464,shade,1,8,6.52);
   ball(x,24.78,3.33*b,.247,.28,.247,0xff5833,3.94);
   for(const direction of signs){
    const n=snow?5:6;
    for(let i=1;i<=n;i++){
     const end=x+direction*(1.02+i*12.79/n);
     const target=[end,12.83,4.232*b];
     const anchor=[x,22.44+i*.253,(3.608-.019*i)*b];
     rod(anchor,target,.084,0xe9dfbf,1,6,6.54);
     box(end,12.626,4.118*b,.313,.609,.52,shade,6.28)
    }
   }
   // A depth-separated lower flange and braces make the underside legible.
   box(a*14.5,11.94,2.96*b,29,.31,.407,rust,6.28);
   for(let j=0;j<7;j++){
    const at=a*(j+.5)*4.12;
    girder([at,11.881,2.94*b],[at+a*1.71,12.303,4.012*b],.211,.154,shade,6.29)
   }
  }
 }
 for(let i=-4;i<=4;i++){
  const x=5.98*i;
  box(x,11.812,0,.274,.224,6.274,graphite,6.29);
  if(i%2===0)box(x,11.689,0,.116,.071,2.18,0xffdca2,3.93)
 }
}
function gorgePortal(a,s,snow){
 const y=deckHeight,rock=snow?0x839298:0x666661;
 // The road enters a six-metre-deep cut under a stone lintel. Within
 // the aperture the liner runs all the way to the dark return wall.
 at(a*portalX,y,0,0,-a*half,0,()=>{
  const radius=4.36;
  draw(viaduct,0,2.7,-3.28,radius,2.96,7.7,0x636763,6.08);
  draw(viaduct,0,2.692,.695,radius,2.91,.339,0xbcb6a4,6.08);
  box(0,2.87,-7.21,8.831,6.11,.254,0x111922,-1.19);
  box(0,6.64,-.381,11.316,.313,2.58,0x807b6d,6.1);
  box(0,6.928,-.42,11.672,.131,2.96,limestone,6.08);
  for(const b of signs){
   box(5.07*b,2.73,-3.26,1.42,7.58,7.736,0x575958,6.06);
   box(5.065*b,2.837,.763,1.356,7.79,.297,0xb0a990,6.08);
   box(5.1*b,.42,1.21,1.48,1.826,1.7,cement,6.1);
   box(4.94*b,3.91,.953,.391,.56,.117,graphite,6.32);
   box(4.951*b,3.996,1.031,.208,.19,.062,0x8dffba,3.93);
   for(const z of [-1.25,-4.86])box(2.17*b,5.099,z,.213,.143,1.129,0xffcf87,3.94);
   // Buttresses leave the entire arch clear, even at their widest LOD.
   boulder(b*10.297,.021,-5.291,10.46,16.86,16.192,rock);
   boulder(b*14.278,3.017,-9.99,15.478,29.21,26.53,rock);
   boulder(b*7.085,6.951,-8.63,7.02,8.57,13.31,rock);
   for(let i=0;i<3;i++)pine(b*(6.74+2.05*i),6.45+.27*i,-1.51-1.39*i,3.26+1.57*sin(i+s),snow)
  }
  boulder(0,12.55,-7.4,19.59,11.89,14.92,rock);
  boulder(0,8.692,-3.34,12.93,4.537,7.45,snow?0xced9e3:0x606748);
  for(let j=-1;j<=1;j++)pine(j*2.47,9.534,-1.05-abs(j)*.52,3.9+1.18*cos(j+s),snow)
 });
 crossingRoad(a*(portalX+bridgeHalf)*.5,portalX-bridgeHalf,cement);
 crossingRoad(a*(portalX+3.58),7.16,0x5a6264,false);
 box(31.417*a,5.043,0,4.85,13.77,9.02,0x8f8e85,6.1);
 box(32.45*a,11.52,0,6.913,.804,9.27,cement,6.08);
 box(a*41.869,6.162,0,15.5,11.25,8.272,0x8f8b80,6.08);
 for(const b of signs){
  box(31.203*a,4.69,3.224*b,5.162,14.432,1.047,0x9a9687,6.08);
  boulder(a*39.874,-1.441,8.318*b,15.322,23.39,15.535,rock)
 }
 // Pier rock spurs continue down into the valley floor, including from
 // a view above the cloud bank. Break up the exposed shoulders.
 for(const b of signs){
  boulder(14.39*a,-33.415,1.22*b,10.94,69.28,12.26,rock);
  boulder(16.19*a,-70.38,2.95*b,17.57,71.244,22.93,rock)
 }
 boulder(14.4*a,-2.397,0,8.146,4.16,10.53,snow?0xc3d5db:0x5a6a47);
 boulder(a*39.741,-31.33,0,27.6,87.4,33.19,rock);
 boulder(a*44.15,-70.317,0,42.7,82.94,45.77,rock);
 summitMesh(s,a*74.4,-103,.53,81,154+7.63*a,103,snow);
 summitMesh(s+13,a*98,-110,12,83,174-4.87*a,97,snow)
}
// Low-cost instances for vehicles seen from the air. Their paths carry
// them fully behind both portals before wrapping. They never sound a horn.
function overpassVehicle(color,bus){
 const l=bus?6.92:3.86,r=bus?.349:.294;
 if(bus){
  round(0,1.21,0,2.21,2.06,l,.136,color,4.04);
  round(0,1.81,0,2.232,.806,l+.017,.065,0x233747,3.84);
  round(0,2.32,0,2.18,.204,l-.031,.093,linen,4.02);
  box(0,2.481,-.54,1.08,.173,2.39,0xa6abb3,4.21);
  for(let i=-2;i<3;i++)box(0,1.822,i*1.219,2.253,.851,.076,linen)
 }else{
  round(0,.626,0,1.792,.602,l,.187,color,4.03);
  round(0,1.032,-.23,1.551,.727,2.394,.207,0x314757,3.84);
  round(0,1.389,-.238,1.46,.109,2.084,.092,color,4.02);
  box(0,1.049,-.281,1.595,.684,.09,graphite)
 }
 for(let b of signs){
  const axle=bus?1.13:.929;
  rod([-axle,r,b*l*.318],[axle,r,b*l*.318],r*2,0x272727,1,10,4.12);
  rod([-axle-.018,r,b*l*.318],[axle+.018,r,b*l*.318],r*1.179,alloy,1,8,4.21);
  for(const t of signs)box(b*.617,.634,t*l*.499,.297,.161,.068,t>0?0xffeed1:0xe93621,3.94)
 }
}
function mountainCrossing(s,sec){
 const snow=sec.end<398;
 skyViaduct(snow);
 for(const a of signs){
  gorgePortal(a,s,snow);
  for(let i=0;i<4;i++){
   const x=mod(time*(a<0?15.31:12.93)+i*28.2+3*sin(s+i*2.981)+a*6.117,112.8)-56.4;
   if(abs(x)>53.93)continue;
   const bus=a<0&&i===2;
   at(a*x,deckHeight,a*1.621,0,a*half,0,()=>overpassVehicle(liveries[mod(s+2*i+a,8)],bus))
  }
 }
}
// Moored wind markers show the outside edges of the flight line. Only
// the canopy responds to the gust, with the anchor fixed down in the gorge.
const kiteSkin=loft([[-.79,0],[-.732,.096,.096],[-.493,.26,.26],
 [-.148,.428,.428],[.207,.44,.44],[.422,.325,.325],[.536,.168,.168],[.57,0]],12);
function skyMarkers(s,sec){
 const old=M,saved=occlusion,group=layer;
 // Two pale threads of condensation define the three channels. Keep the
 // outer edges open so the passing slopes and jet trails remain visible.
 layer=2;
 for(const a of signs)for(let i=-1;i<=1;i++){
  const z=i*3.323,sway=.032*sin(time*1.434+.718*(s-z)+a);
  occlusion=1-(1-saved)*(.52+.182*cos(.72*(s-z)));
  draw(softPuff,a*LANE*.5+sway,-.059+.051*cos(s-z),z,.105,.079,2.331,0xc5ebfa,8.31)
 }
 layer=group;occlusion=saved;
 if(sec.u%40!==5||sec.end<=28||sec.u<=20||bridgeApproach(sec.u)<10)return;
 M=identity;
 for(const a of signs){
  const wind=sin(s*.767+time*1.61+a),x=(5.76+.123*wind)*a,y=height(s)-trackY,z=D-s;
  const color=a<0?0xc74429:0x0d827e;
  const top=y+3.13+wind*.226;
  const anchor=[a*9.16,y-98,z];
  rod(anchor,[x,top-.746,z],.028,0x59493e,.816,5);
  at(x,top,z,.139*wind,0,a*.03*wind,()=>{
   draw(kiteSkin,0,0,0,1,1,1,color,3.62);
   cyl(0,.07,0,.891,.139,linen,1.002,12,3.62);
   cyl(0,.141,0,.899,.037,0xf8cf7a,1,12,3.93);
   cyl(0,-.751,0,.134,.13,graphite,1,8,6.28)
  });
  let p=[x,top-.77,z];
  for(let j=1;j<=5;j++){
   const q=j*.2,next=[x+a*(.057*sin(2.13*time-j)*q),top-.77-1.65*q,z+.42*q+.212*sin(3.241*time-j)*q];
   beam(p,next,(1.22-q)*.227,j%2?linen:color,cube,.038,3.62);
   p=next
  }
 }
 M=old
}
