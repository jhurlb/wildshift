'use strict';
// Tidal Bore. The moving span runs between four fixed guide rails.
// Both ropes travel over a sheave. The weights fall as the deck rises.
const tidalSteel=0x255059,tidalRust=0xa74428,pileWood=0x6b4631;
function boreBridge(sec){return sec.start+10+20*floor(sec.len*.609/20)}
function boreLift(d){return step(114,32,d)}
function boreSheave(x,y,z,t){
 at(x,y,z,0,0,t,()=>{
  rod([0,0,-.396],[0,0,.396],.487,0xc87b34,1,13,6.51);
  for(let i=0;i<16;i++){
   const a=i*PI/8,b=(i+1)*PI/8;
   const u=[1.649*cos(a),1.649*sin(a),0],v=[1.649*cos(b),1.649*sin(b),0];
   girder(u,v,.16,.172,tidalRust,6.19);
   if(!(i%2))girder([0,0,0],u,.129,.139,tidalSteel,6.29)
  }
 })
}
function boreCrossing(s,sec){
 const d=s-D,lift=boreLift(d),travel=5.739*lift;
 const deck=9.081+travel,top=23.43,span=12.064;
 const rail=0xdac797;
 box(0,deck-.257,0,24.214,.512,4.74,0x566165,6.06);
 for(let j=-3;j<=3;j++)box(j*3,deck+.006,0,1.744,.016,.112,linen,6.18);
 for(let a of signs){
  const z=a*2.347;
  box(0,deck-.442,z,24.314,.624,.401,tidalSteel,6.29);
  box(0,deck+2.461,z,24.361,.267,.264,tidalRust,6.18);
  box(0,deck+.601,z,.19+2*span,.087,.117,rail,6.51);
  for(let j=-4;j<=4;j++){
   const x=j*span/4;
   box(x,deck+1.114,z,.193,2.719,.24,tidalSteel,6.29);
   box(x,deck+2.374,z+a*.146,.433,.37,.061,tidalRust,6.18);
   if(j!==4){
    const p=[x,deck+(j%2?2.419:-.084),z],q=[x+span*.25,deck+(j%2?-.084:2.419),z];
    girder(p,q,.176,.144,tidalRust,6.18)
   }
  }
  box(a*14.48,2.771,0,5.921,11.294,8.411,0x938b76,6.1);
  box(a*14.48,8.466,0,6.128,.427,8.607,0xc4baa6,6.1);
  box(a*14.48,.414,0,6.241,1.663,8.797,0x61635d,6.1);
  // Clear off the causeway and lower both barriers before releasing
  // the locks. The operator's landing shares the approach elevation.
  box(a*17.941,8.814,0,11.592,.534,4.712,0x696760,6.06);
  box(a*19.427,8.848,3.712,4.768,.469,3.228,0x887b6d,6.1);
  for(const b of signs){
   cyl(a*(19.374+1.99*b),3.284,4.978,.47,10.948,0x766550,1,9,6.29);
   box(a*19.504,9.516,5.223,.096,.898,.095,tidalSteel,6.29);
   box(a*(19.447+2.244*b),9.501,5.223,.099,.92,.099,tidalSteel,6.29);
   const zz=2.527*b;
   const wheel=13.713*a;
   const weight=17.438-travel;
   for(let j=0;j<2;j++){
    const xx=a*(12.636+3.782*j);
    box(xx,15.853,b*3.349,.714,15.877,.681,tidalSteel,6.19);
    box(xx,21.567,b*3.349,.781,.763,.766,rail,6.18);
    box(xx,9.544,b*3.349,.846,1.97,.866,tidalRust,6.19)
   }
   for(let j=0;j<5;j++){
    const q=10.083+2.71*j;
    girder([a*(j%2?12.636:16.418),q,3.349*b],[a*(j%2?16.418:12.636),q+2.71,3.349*b],.347,.319,tidalSteel,6.19)
   }
   box(a*14.511,23.444,b*3.349,4.436,.827,.851,tidalSteel,6.19);
   box(a*14.548,23.863,b*3.349,4.772,.158,.924,rail,6.18);
   rod([wheel,top,2.086*b],[wheel,top,3.481*b],.478,tidalSteel,1,10,6.29);
   boreSheave(wheel,top,zz,-a*travel/1.649);
   rod([a*span,deck+2.38,zz],[a*span,top,zz],.083,carbon,1,6,6.51);
   rod([a*15.362,weight,zz],[a*15.362,top,zz],.083,carbon,1,6,6.51);
   box(a*15.362,weight,zz,1.767,3.752,.726,0x545450,6.29);
   for(const q of signs)box(a*15.362,weight+q*1.649,zz,1.837,.207,.768,rail,6.18);
   box(a*11.537,3.482,b*3.413,.174,7.747,.831,tidalSteel,6.29);
   for(let j=0;j<3;j++)box(a*11.421,2.86+j*.633,b*3.413,.091,.297,.822,rail,6.18);
   // Four piers on each side carry the sloped approaches down to land.
   girder([a*23.592,8.647,b*1.846],[a*70.417,3.016,b*1.846],.739,.808,tidalSteel,6.29);
   girder([a*23.551,9.922,b*2.291],[a*70.374,4.308,b*2.291],.124,.134,rail,6.51);
   for(let j=0;j<16;j++){
    const x=23.622+j*2.92,h=8.902-.351*j;
    box(a*x,h+.466,2.291*b,.113,1.136,.097,tidalSteel,6.29);
    if(j%4===0)cyl(a*x,h*.5-1.46,b*1.853,.826,h+2.512,0x988d79,1,8,6.1)
   }
  }
  girder([a*23.522,8.816,0],[a*70.426,3.174,0],4.788,.473,0x716053,6.06);
  box(a*76.77,-1.591,0,17.36,9.747,19.171,0x75664f,3.45);
  box(a*19.488,9.977,5.223,4.651,.122,.111,rail,6.51);
  // Tie the two towers below the sheaves, clear of the moving spokes.
  box(a*14.246,21.184,0,1.428,.364,6.742,tidalSteel,6.29);
  for(let x of [12.634,16.417])box(x*a,21.157,0,.529,.676,6.772,tidalSteel,6.29);
  box(a*18.664,9.598,-2.151,.471,1.216,.518,0xe19032,6.18);
  at(a*18.664,10.139,-2.154,-half*step(117,143,d),0,0,()=>{
   for(let i=0;i<10;i++)box(0,0,.204+i*.416,.094,.114,.417,i%2?tidalRust:linen,6.18)
  });
  box(a*18.421,9.635,3.691,2.282,1.132,2.286,0xe5d7ad,6.18);
  box(a*18.421,10.743,3.691,2.239,1.104,2.276,0x315358,6.33);
  box(a*18.421,11.375,3.691,2.664,.231,2.625,tidalRust,6.18);
  box(a*19.558,10.078,3.677,.113,2.018,.884,tidalSteel,6.18);
  for(let b of signs)for(let c of signs)box(a*18.421+b*1.078,10.775,3.691+c*1.128,.111,1.249,.107,rail,6.18);
  // Paired navigation boards on the piers point to the opening.
  box(a*13.274,6.437,4.233,1.651,1.983,.179,tidalSteel,6.29);
  for(let b of signs)girder([a*13.791,6.437+b*.71,4.347],[a*12.777,6.437,4.347],.188,.113,rail,6.18)
 }
}
// Tilted beds of ferruginous sandstone with a shallow, undercut notch
// just above high water. Nested rings retain the same joint lines as
// the cliffs come into view. Flat ledges support scree and vegetation.
function boreButtress(kind){
 const phase=kind*2.384;
 const strata=[[-.53,0],[-.49,.537],[-.062,.561],[.034,.532],[.073,.452],
  [.12,.447],[.134,.509],[.163,.494],[.237,.481],[.269,.427],[.473,.421],
  [.518,.445],[.593,.434],[.619,.364],[.705,.336],[.727,.37],[.788,.356],
  [.83,.286],[.968,.281],[1,.259],[1,0]];
 const shape=(i,t)=>{
  const [h,r]=strata[i],q=max(0,h);
  const x=sin(t),z=cos(t);
  const corner=pow(x*x*x*x+z*z*z*z,-.25);
  const joints=.12*cos(3*t+phase)+.061*sin(7*t-phase)+.031*cos(13*t+phase);
  const fault=.124*pow(.5+.5*sin(8*t+.31*sin(h*5)+phase),6);
  const grind=.025*sin(i*1.95+5*t)+.019*cos(i*.719-13*t+phase);
  const w=corner*r*(.994+joints-fault+grind);
  return [w*x+.094*q*sin(phase*3),h+w*(.093*z+.064*x+.047*joints),w*z+.074*q*cos(phase)]
 };
 const parent=surface(18,10,(i,t)=>shape(i*2,t));
 const close=surface(36,20,shape,parent);
 delete parent.grid;delete close.grid;
 return [parent,close]
}
const borePillars=Array.from({length:4},(_,i)=>boreButtress(i));
const tidalShale=[0xbc7651,0x925942,0xab7051,0x995f47];
function boreMesa(k,x,y,z,w,h,d,col){
 const tier=step(71,32,Math.hypot(M[11]+z,M[3]+x)/(.434+.566*geomDetail));
 drawLOD(borePillars[k],tier,x,y,z,w,h,d,col,3.45)
}
const boreLeaves=leafMass(49);
function tidalFoliage(j,t){
 const p=PI*(j/6-.5),r=.479*cos(p)*(1+.113*sin(t*5+.4*j)+.077*cos(7*t+2.156*j));
 return [r*sin(t),.421*sin(p)+r*(.236*sin(3*t+j)+.084*sin(5*t)),r*cos(t)]
}
const tidalCrown=[surface(6,3,(j,t)=>tidalFoliage(2*j,t))];
tidalCrown.push(surface(12,6,tidalFoliage,tidalCrown[0]));
delete tidalCrown[0].grid;delete tidalCrown[1].grid;
function boreBrush(x,y,z,w,h,d,k){
 const col=[0x577842,0x385e38,0x506933,0x316248][mod(k,4)];
 const d0=abs(M[11]+z)/(.632+.368*geomDetail);
 drawLOD(tidalCrown,step(49,26,d0),x,y,z,w,h,d,col,2.678);
 const t=step(83,53,d0);
 if(t>0)draw(boreLeaves,x,y,z,1.158*w*t,1.215*h*t,1.077*d*t,fade(col,0xabc75b,.29),3.53)
}
// The natural arch has a crooked soffit. Its low ends are buried in the
// two matching rock pillars. Upper stones meet the continuous cap below.
const boreArch=(()=>{
 const out=[],sections=[];
 for(let i=0;i<=22;i++){
  const u=i/11-1,r=u*u,x=u*17.72;
  const top=21.132+1.832*sin(i*.75)+.643*cos(2.88*i);
  const foot=14.52-6.277*r+1.12*sin(i*.736)+.249*cos(i*4);
  const z=1.41*sin(i*.411),w=3.493+.83*sin(2.813*i);
  const v=[[x,top,z-w*.65],[x,top+.71,z+w*.66],[x,top-1.845,z+w],
   [x,foot+1.371,z+w*1.048],[x,foot,z+w*.681],[x,foot-.383,z-.391*w],
   [x,foot+.628,z-w],[x,top-1.73,z-w*1.21]];
  sections.push(v)
 }
 for(let i=0;i<22;i++)for(let j=0;j<8;j++){
  const k=(j+1)%8,p=sections[i],q=sections[i+1];
  quad(out,p[j],p[k],q[k],q[j])
 }
 for(let i of [0,22])for(let j=1;j<7;j++){
  const v=sections[i];tri(out,v[0],v[j],v[j+1],[i?1:-1,0,0])
 }
 return mesh(out)
})();
function boreCliffs(s,sec,i,a){
 const u=sec.u,q=u/sec.len;
 const throat=abs(u-165)<9;
 const phase=i*2.683+a*1.784,k=mod(i+a,4);
 const rise=step(2,108,u)*step(.281,.156,q);
 const h=throat?25.48:(6.284+(13.428+7.062*sin(.546*i+a))*rise+2.22*sin(phase));
 const x=throat?16.414:17.352+3.792*sin(i*.431+a)-2.131*rise;
 const w=throat?14.5:clamp((x-7.516)*1.434,5.328,17.722);
 const z=sin(phase)*1.786;
 boreMesa(k,x*a,-.184,z,w,h,18.418,tidalShale[k]);
 boreBrush((x+w*.069*sin(k*2.384*3))*a,h-.355,z,w*.621,1.381+1.141*abs(cos(phase)),8.716,k);
 if(q<.221&&mod(i+2*a,7)!==3&&mod(i+2*a,7)!==2){
  const walls=1-(i%3)*.221,hh=3.61+walls*(5.773*rise+.614*sin(phase));
  const xx=9.917+.877*cos(phase);
  boreMesa((k+1)%4,xx*a,-.212,-2.311,3.18,hh,6.124,tidalShale[(k+1)%4]);
  if(i%3)boreBrush(xx*a,hh-.241,-2.31,2.219,1.281,3.238,k+1)
 }
 for(let j=0;j<4;j++){
  const xx=8.834+1.153*sin(phase+j*3.41)+.928*j;
  boulder(a*xx,.163+j*.139,(j-1.5)*2.38,1.671+.414*j,1.737+.582*j,3.631,tidalShale[mod(k+j,4)])
 }
 if(throat&&a>0){
  draw(boreArch,0,0,0,1,1,1,0xb27349,3.45);
  for(let j=-5;j<=5;j++){
   const h=21.132+1.832*sin((11+2*j)*.75)+.643*cos(2.88*(11+2*j));
   boreBrush(j*3.221,h-.048,.817,5.371,2.637,4.317,j+3);
   if(j%2)boulder(j*3.221,h+.537,0,4.351,3.137,4.323,0x985338)
  }
 }
}
// The trees root in banks of mud. The entire prop root system uses one
// indexed mesh. Angular section ribs follow the sweep of the root knees.
const tidalRoots=(()=>{
 const out=[];
 const section=(p,q,r,s)=>{
  const ring=(c,d,j)=>[c[0]+d*cos(j*PI/3),c[1],c[2]+d*sin(j*PI/3)];
  for(let j=0;j<6;j++)quad(out,ring(p,r,j),ring(p,r,j+1),ring(q,s,j+1),ring(q,s,j))
 };
 for(let i=0;i<11;i++){
  const b=i*2.4,x=cos(b),z=sin(b),r=1.173+.486*cos(i*8.73);
  const t=[0,2.681+.673*sin(i),0],p=[.57*r*x,1.973+.548*sin(i),.652*r*z];
  const q=[x*r,.984+.253*cos(i),z*r];
  section(t,p,.116,.139);section(p,q,.139,.092);
  section(q,[x*r*1.47,-1.972,z*r*1.43],.092,.037);
  if(i%2)section(q,[1.13*x+.373*z,-1.931,1.126*z-.477*x],.073,.043)
 }
 return mesh(out)
})();
const tidalMud=loft([[-.47,0],[-.38,.542],[-.03,.519],[.122,.446],[.21,.291],[.226,0]],16,.052,.773);
const spartina=(()=>{
 const out=[];
 for(let j=0;j<27;j++){
  const a=j*2.396,x=cos(a),z=sin(a),r=.416*cos(j*1.751);
  const h=.621+.327*sin(j*1.09);
  const l=[x*r-.046,-.043,z*r+.019],b=[x*r+.044,-.041,z*r-.016];
  const tip=[x*(r*1.38)+.124,h,z*r*1.48];
  const p=[x*r*1.123-.037,h*.657,z*r*1.14+.041],q=[x*r*1.117+.038,h*.657,z*r*1.14-.033];
  const n=[x,.44,z];
  quad(out,l,b,q,p,n);tri(out,p,q,tip,n)
 }
 return mesh(out)
})();
function boreMangrove(x,z,k,a){
 const green=mod(k,4),y=6.411+1.811*sin(1.36*k);
 const knee=[x,2.017,z],trunk=[x+.293*a,3.744,z-.172];
 draw(tidalRoots,x,0,z,.911,1,1,0x6c402a,3.03);
 rod([x,1.119,z],trunk,.697,0x62412a,.822,8,3.04);
 for(let j=0;j<3;j++){
  const dir=j?1:-1,v=k+j*2.297;
  const crown=[a*max(10.983,a*x+dir*1.693+.632*sin(v)),y+.72*cos(v),z+2.443*cos(v)];
  const fork=mixPoint(trunk,crown,.576);
  fork[2]+=.667*sin(k-j*1.96);
  rod(trunk,fork,.371,0x735033,.67,7,3.04);
  rod(fork,crown,.273,0x684129,.518,6,3.04);
  const side=[a*max(9.742,a*fork[0]+1.626*cos(v)),fork[1]+1.072,fork[2]+1.638*sin(v)];
  rod(fork,side,.162,0x70402e,.616,6,3.04);
  boreBrush(...crown,5.38+.68*sin(v),2.827,5.578,green+j);
  boreBrush(...side,3.719,2.493,3.763,green+1);
  if(j===1){
   const tip=[knee[0]+1.154*a,-1.821,knee[2]-1.458];
   rod(trunk,[x+1.244*a,2.537,z-1.312],.182,0x654431,.72,6,3.04);
   rod([x+1.244*a,2.537,z-1.312],tip,.137,0x68432a,.33,6,3.04)
  }
 }
}
function boreSwamp(s,sec,i,a){
 const k=mod(i+3*a,11),dry=k===3||k===8;
 const x=12.976+1.244*sin(i*.746+a);
 draw(tidalMud,18.314*a,.014,0,14.411,7.274,13.784,0x6b6539,3.45);
 draw(tidalMud,12.158*a,-.162,1.726,6.997,4.718,7.676,0x82673d,3.45);
 const landing=(sec.u+10)/sec.len>=.342+.028*a||stageAt(s+10);
 if(!dry&&!landing)boreMangrove(x*a,-.11+2.618*sin(k),k,a);
 boreMangrove((18.76+.753*cos(i))*a,landing?2.315:-2.355*cos(k*.94),i+8,a);
 for(let j=-1;j<=1;j++){
  const z=1.264+1.248*j,xx=9.917+.638*sin(i+j*3.6);
  draw(spartina,xx*a,.197,z,1.719,.792+.491*sin(k+3.58*j),1.824,j%2?0x758844:0x698136,3.52)
 }
 if(dry){
  const x=10.362*a;
  cyl(x,-.213,-1.851,.423,4.241,pileWood,.864,7,3.03);
  boreEgret(x,1.896,-1.851,k,-a)
 }
}
// Egrets rest on separate piles at the water's edge. A subtle neck
// movement and small heading changes keep the feet planted.
function boreEgret(x,y,z,id,a){
 const coat=id%2?0xdce2d1:0xddd6c1;
 const u=time*1.272+id;
 at(x,y,z,0,a*1.165+.312*sin(.532*u),0,()=>{
  for(let j of signs){
   const k=[j*.078,.229,-.137];
   rod([j*.067,.002,.022],k,.034,carbon,1,5);
   rod(k,[j*.08,.517,-.029],.046,carbon,1,5);
   rod([j*.069,.017,-.056],[j*.079,.011,.132],.033,0x96783b,.474,5)
  }
  draw(softPuff,0,.552,0,.416,.414,.779,coat,5.37);
  for(let j of signs)draw(softPuff,j*.151,.562,-.089,.198,.312,.742,0xbac7c3,5.37);
  const neck=[0,.834,.332],bend=[0,1.087,.215+.147*sin(u)],head=[0,1.244+.053*cos(u),.421+.187*sin(u)];
  rod([0,.539,.174],neck,.21,coat,.763,9);
  rod(neck,bend,.16,coat,.652,8);
  rod(bend,head,.142,coat,.84,8);
  draw(softPuff,...head,.186,.187,.282,coat,5.37);
  rod(head,[0,head[1]-.114,head[2]+.477],.109,0xd0952c,.116,7);
  for(let j of signs)draw(pebble,.083*j,head[1]+.026,head[2]+.038,.041,.036,.041,carbon)
 })
}
function boreFlock(i){
 if(abs(M[11])>147)return;
 for(let j=0;j<7;j++){
  const t=.453*time+i,angle=t+j*.49;
  const x=4.824*cos(angle),y=10.137+.765*sin(i+j),z=4.593*sin(angle)+2.132*j;
  const stroke=.393*sin(6.664*time+j*2.442);
  at(x,y,z,0,-angle,.193*cos(t),()=>{
   draw(softPuff,0,0,0,.187,.187,.755,0xe1dbca,5.37);
   rod([0,.032,.173],[0,.023,.576],.091,0x8d592f,.16,5);
   for(let a of signs){
    at(0,.011,0,0,0,a*stroke,()=>{
     wing(gullArm,a,0xdcdcca,5.37);
     at(a*.711,0,0,0,0,-a*.283,()=>wing(gullHand,a,0x3c4d55,5.37))
    })
   }
  })
 }
}
// The fishing settlement. Set the boardwalk over the highest crest and
// leave two kinds of spacing at its edge for the davits and moored skiffs.
const fleetPaint=[0x287076,0x984a32,0xe2d4ac,0x507369,0xc08031,0x546572];
const boatGable=prism([[-.5,0],[.5,0],[0,1]]);
const fishHull=hullMesh([[-3.48,0,0,.242],[-3.11,.694,.356,.143],[-2.97,.891,.524,.165],
 [-1.342,1.037,.574,.137],[.93,1.036,.547,.169],[2.412,.754,.471,.351],
 [3.184,.291,.279,.593],[3.412,0,0,.821]],14,2,.653);
const trawlRing=surface(12,4,(j,t)=>{
 const a=TAU*j/4,r=.421+.081*cos(a);
 return [r*cos(t),-.081*sin(a),r*sin(t)]
});
function skiffPose(a,z){
 // A moored trawler carries its weight over a longer reach than a board.
 // Sample across two neighbouring swells to keep the spar from flicking
 // sideways when the lip sweeps under the nearer chine.
 const x=10.794;
 const sample=(u,v)=>boreLevel(a*(x+u),z+v);
 const fore=sample(0,5.793),aft=sample(0,-5.793);
 const left=sample(-.642,0),right=sample(.642,0);
 const bob=.278*(aft+fore)+.222*(left+right)+.036;
 return {x,bob,pitch:Math.atan((aft-fore)/13.47),roll:.175*Math.atan((right-left)*.95)}
}
function boreSkiff(i,a,edge){
 const {x,bob,pitch,roll}=skiffPose(a,M[11]);
 const c=fleetPaint[mod(i,6)];
 at(x,bob-.436,0,pitch,0,roll,()=>{
  hull(fishHull,c,6.18);
  at(0,.167,0,0,0,0,()=>hull(fishHull,linen,3.02),.966,.832,.979);
  box(0,.783,-.178,1.754,.113,4.717,0x946437,3.03);
  box(0,1.329,-.889,1.596,1.09,1.914,c,6.18);
  box(0,1.972,-.889,1.511,.698,1.815,0x24434a,6.33);
  box(0,2.372,-.889,1.949,.172,2.069,linen,6.18);
  box(0,2.089,.026,.061,.693,.076,c,6.18);
  cyl(0,3.273,-1.506,.114,1.942,carbon,1,8,6.29);
  rod([-.69,3.815,-1.516],[.69,3.815,-1.516],.091,alloy,1,6,6.51);
  for(let a of signs){
   for(let b of signs)box(a*.746,2.049,-.891+b*.897,.112,.671,.111,c,6.18);
   rod([a*.823,.726,1.693],[a*.687,3.798,-1.513],.031,carbon,1,5);
   rod([a*.813,.772,1.921],[0,.851,3.296],.096,linen,1,7);
   at(1.017*a,.49,.823,0,0,half,()=>draw(trawlRing,0,0,0,.691,1.089,.691,ink,4.11))
  }
  box(0,.992,1.272,1.095,.334,.907,0x34777e,6.18);
  box(0,1.163,1.272,1.17,.107,.972,linen,3.63)
 });
 // The ends terminate in fairleads on the upriver side of the deck.
 for(let a of signs){
  const z=2.557*a,v=.671*cos(pitch)-z*sin(pitch);
  const eye=[x+.574*cos(roll)-v*sin(roll),bob-.436+.574*sin(roll)+v*cos(roll),.671*sin(pitch)+z*cos(pitch)];
  rod(eye,[edge+.272,2.97,a*3.472],.047,0xc3ae83,1,6,3.63)
 }
}
const potRibs=fixedRods(Array.from({length:8},(_,j)=>{
 const t=j*PI/4;
 return [[.568*cos(t),.033,.568*sin(t)],[.456*cos(t),.638,.456*sin(t)],.038,1,5]
}));
function borePot(x,y,z,c){
 cyl(x,y+.336,z,1.083,.642,c,.843,10,6.29);
 for(let a of signs)draw(trawlRing,x,y+.312+a*.258,z,a>0?1.069:1.226,.724,a>0?1.069:1.226,0x765835,3.03);
 draw(potRibs,x,y,z,1,1,1,0x998b6b)
}
function boreDavit(k){
 const base=10.283,z=-1.438,t=.823*time+k;
 cyl(base,4.078,z,.324,3.186,0x976142,1,8,3.04);
 cyl(base,3.373,z,.437,.439,tidalSteel,1,10,6.29);
 at(base,5.442,z,0,.383*sin(t),0,()=>{
  const reach=2.273,y=-3.773+.384*sin(1.371*t);
  girder([.348,0,0],[-reach,.641,0],.174,.229,tidalRust,6.18);
  girder([0,1.271,0],[-reach,.641,0],.102,.117,tidalSteel,6.29);
  girder([0,-.429,0],[0,1.344,0],.192,.183,tidalSteel,6.29);
  rod([-reach,.741,0],[-reach,y+1.292,0],.032,0xceba82,1,6,3.62);
  for(let a of signs)rod([-reach,y+1.294,0],[-reach+a*.451,y+.584,0],.047,0xd0b577,1,6,3.62);
  borePot(-reach,y,0,0x395f54)
 })
}
const gableFins=fittings(Array.from({length:11},(_,i)=>[0,0,.486*(i-5),.132,.619,.058]));
function boreStore(k,far){
 const wall=fleetPaint[k%6],roof=k%3?0x364c54:0x8f422a;
 const height=k%4===0?5.491:3.329,rise=1.661+.411*sin(k);
 const floor=2.686,top=floor+height,mid=17.382;
 box(mid,floor+.5*height,0,6.612,height,7.876,wall,3.02);
 at(mid,top-.071,0,0,half,0,()=>draw(boatGable,0,0,0,7.869,rise,6.601,wall,3.02));
 const roofLength=Math.hypot(4.475,rise);
 for(let side of signs){
  const z=side*2.237;
  at(mid,top+.46*rise,z,side*Math.atan(rise/4.475),0,0,
   ()=>box(0,0,0,7.433,.197,roofLength+.074,roof,6.23));
  box(mid,top-.101,side*4.416,7.416,.212,.146,0xb49970,3.03);
  for(let i=0;i<2;i++){
   const x=15.721+i*3.061;
   box(x,floor+1.629,side*3.941,2.132,1.244,.086,0x315258,6.33);
   box(x,floor+1.625,side*3.994,.082,1.351,.098,linen,3.02)
  }
  box(14.046,top-.5*height,3.912*side,.146,height,.179,pileWood,3.03);
  for(let j=0;j<3;j++){
   const x=14.141+j*3.249;
   cyl(x,.139,3.539*side,.398,5.081,pileWood,.843,8,3.04)
  }
 }
 box(mid,top+.945*rise,0,7.56,.218,.23,roof,6.18);
 box(14.035,3.881,-1.961,.207,2.369,1.499,0x2c4346,3.02);
 box(13.904,3.805,-1.486,.13,.499,.095,alloy,6.51);
 box(14.027,4.371,1.492,.179,1.117,2.716,0x284f59,6.33);
 for(let j=-1;j<=1;j++)box(13.912,4.398,1.492+j*1.203,.121,1.317,.102,linen,3.02);
 box(13.888,3.827,1.501,.273,.144,2.918,linen,3.02);
 if(height>4){
  box(14.042,6.661,0,.152,1.264,6.198,0x2f4b54,6.33);
  for(let j=-2;j<=2;j++)box(13.977,6.682,j*1.337,.149,1.375,.121,linen,3.02)
 }
 // A supported porch awning always spans the front entrance.
 at(13.109,5.414,-.552,0,0,.174,()=>box(0,0,0,2.114,.137,6.196,roof,6.23));
 for(let b of signs)cyl(12.597,3.969,-.552+b*2.744,.144,2.836,pileWood,1,7,3.03);
 if(k%3===2){
  cyl(19.337,top+1.482,1.863,.449,3.354,0x595654,1,9,6.29);
  cyl(19.337,top+3.129,1.863,.643,.227,tidalRust,1,9,6.18)
 }
 if(!far){
  draw(gableFins,14.038,top+.311,0,1,1,1,0x745338,3.02);
  for(let j=0;j<3;j++)box(12.593,2.854+j*.336,1.098,.809,.337,1.034,j%2?0xbd854e:0x367175,6.23)
 }
}
// Boots and apron for the people working the piles. Limit small moving
// details to the distance where they cover several pixels.
function wharfWorker(x,y,z,k){
 const d=abs(M[11]+z),amount=step(74,49,d/(.672+.328*geomDetail));
 if(amount<=0)return;
 const prior=occlusion;occlusion=1-(1-prior)*amount;
 const waterproof=k%2?0xe19a32:0xd1632d,pants=k%3?0x2d484a:0x263946;
 const skin=beachSkins[mod(k,6)],shift=.091*sin(time*1.477+1.731*k);
 const wave=k%4===0?step(32,12,d):0;
 at(x,y,z,0,-half+.624*sin(3.127*k),0,()=>{
  for(let a of signs){
   const foot=[a*.136,.107,a*.108];
   box(a*.136,.084,a*.108+.059,.168,.171,.286,0x212728,3.62);
   rod(foot,[a*.115,.953,0],.193,pants,1.188,7,3.61)
  }
  at(0,.873,0,.107+.5*shift,shift,.532*shift,()=>{
   draw(shirt,0,.312,0,.583,.849,.489,waterproof,3.62);
   draw(shirt,0,.157,.064,.521,.611,.448,pants,3.61);
   for(let a of signs){
    const q=a<0?wave:0;
    const elbow=[.34*a,.226+q*.423,.092];
    const hand=[a*(.276+q*.25),.154+q*(.871+.079*sin(shift*4)),.333];
    rod([a*.226,.537,.042],elbow,.211,waterproof,.772,7,3.62);
    rod(elbow,hand,.171,waterproof,.79,6,3.62);
    draw(guestRound[0],...hand,.134,.172,.151,pants,3.61);
    const belt=step(40,28,d);
    if(belt)rod([a*.151,.345,.232],[a*.158,.637,.076],.052*belt,pants,1,5,3.61)
   }
   rod([0,.553,0],[0,.813,0],.161,skin,1,6);
   draw(guestRound[0],0,.828,.039,.311,.382,.354,skin);
   cyl(0,.925,.011,.447,.049,waterproof,.884,10,3.62);
   cyl(0,.984,.011,.322,.161,waterproof,.621,9,3.62);
   const face=step(49,37,d);
   if(face){
    draw(guestRound[0],0,.805,.198,.057*face,.091*face,.068*face,skin);
    box(0,.853,.181,.243*face,.044*face,.061*face,carbon,3.84)
   }
  })
 });
 occlusion=prior
}
const fishingBays=[sceneryBays(),sceneryBays()];
function boreVillage(s,sec,i,a,inland=false){
 const k=mod(i+8*a+5*floor(i/17),13),skiff=!inland&&(k===5||k===11);
 const edge=skiff?12.294:9.512+(inland?0:.321*sin(i+a));
 const davit=!inland&&(k===2||k===9);
 fishingBays[a<0?0:1](s,inland,()=>villageFrame(i,k,edge,skiff,davit,inland));
 if(inland)return;
 if(skiff)boreSkiff(i,a,edge);
 if(davit)boreDavit(i);
 if(!skiff&&k%5!==1)wharfWorker(edge+.52,2.686,1.121,i+1);
 if(k%7===1&&s-D<83){
  const fade=occlusion;
  occlusion=1-(1-fade)*step(83,59,s-D);
  boreEgret(edge+.272,3.244,3.472,i,-1);
  occlusion=fade
 }
}
function villageFrame(i,k,edge,skiff,davit,inland){
 box(24.69,.084,0,8.454,5.158,10,0x8e765a,6.1);
 box((21.111+edge)*.5,2.531,0,21.111-edge,.311,10,0xac7b4f,3.03);
 box(edge+.097,2.413,0,.241,.347,10,0x70442b,3.03);
 for(let b of signs){
  const z=3.472*b;
  cyl(edge+.272,.323,z,.399,5.839,pileWood,.907,9,3.04);
  cyl(edge+.272,3.091,z,.409,.213,0xe0d3ab,1,8,6.18);
  girder([edge+.277,.042,z],[edge+3.129,2.421,z],.221,.212,pileWood,3.02);
  girder([edge+.279,.188,z],[edge+.279,2.468,z*.207],.157,.227,0x845335,3.03);
  box((edge+20.348)*.5,2.341,z,20.348-edge,.314,.193,pileWood,3.03);
  if(!inland&&!davit&&k%3===0)at(edge-.008,1.973,z,0,0,half,()=>draw(trawlRing,0,0,0,1,1.334,1,0x282724,4.11))
 }
 if(k===3||k===7){
  for(let b of signs)for(let j=0;j<3;j++)cyl(14.1+j*3.089,.133,b*3.553,.361,5.082,pileWood,.949,8,3.04);
  for(let j=0;j<2;j++)box(16.512,3.491+j*1.61,0,4.219,1.611,5.724,j?tidalSteel:fleetPaint[(i+j)%6],6.23)
 }else if(skiff||k===0||k===6){
  const space=2.391+1.012*cos(i);
  box(21.111+space*.5,2.531,0,space,.311,10,0xac7b4f,3.03);
  at(space,0,0,0,0,0,()=>boreStore(k,inland))
 }else boreStore(k,inland);
 if(!davit&&!skiff&&!inland&&k%3===1)boreLadder(edge);
 if(!inland&&k%3===1&&!skiff){
  borePot(10.721,2.686,-1.614,tidalSteel);
  borePot(10.721,2.686,-2.847,0x725230)
 }
}
// The suspended net is woven from folded, narrow ribbons. Both warp and
// weft are curved in three dimensions. Its four ties carry it with the spar.
const ebbNet=(()=>{
 const out=[];
 const point=(u,v)=>[u,.688*(u*u+v*v)-1.376,v];
 for(let i=0;i<15;i++)for(let j=0;j<8;j++){
  const x=i/7-1,z=j*.25-1;
  quad(out,point(x,z),point(x,z+.25),point(x+.013,z+.25),point(x+.013,z));
  quad(out,point(z,x),point(z,x+.01),point(z+.25,x+.01),point(z+.25,x))
 }
 return mesh(out)
})();
function boreDipNet(i){
 const x=14.876,t=.789*time+i*2.188,ang=.169+.332*sin(t);
 const height=5.618,r=5.438;
 const net=x-r*cos(ang),tip=height+r*sin(ang);
 const basket=tip-3.106;
 for(let b of signs){
  const apex=[x,height,b*.266];
  for(let c of signs)girder([x+.921*c,2.534,b*1.316],apex,.231,.238,0x80523e,3.03);
  girder([net,tip,b*.141],[x+2.697*cos(ang),height-2.697*sin(ang),b*.282],.164,.141,tidalSteel,6.19);
  for(let c of signs)rod([net,tip,b*.131],[net+1.957*c,basket,2.813*b],.06,0x9f713b,.697,6,3.02);
  rod([net-1.957,basket,2.813*b],[net+1.957,basket,2.813*b],.046,0xbeaa78,1,5);
  rod([net+1.957*b,basket,-2.813],[net+1.957*b,basket,2.813],.043,0xbeaa78,1,5)
 }
 rod([x,height,-.546],[x,height,.546],.357,tidalRust,1,9,6.18);
 box(x+2.67*cos(ang),height-2.67*sin(ang),0,.689,.727,.871,0x804328,6.19);
 draw(ebbNet,net,basket,0,1.957,1,2.813,0x4c623b,3.62)
}
const oysterBays=[sceneryBays(),sceneryBays()];
function oysterPier(i,edge,net){
 box(edge*.5+11.089,2.527,0,22.178-edge,.318,net?4.514:1.84,0x986d47,3.03);
 for(let b of signs){
  for(let j=0;j<3;j++){
   const x=edge+.198+j*4.319,z=b*(net?1.951:.754);
   cyl(x,.292,z,.316,5.342,pileWood,1,8,3.03);
   girder([x,1.018,z],[x+1.621,2.47,z],.153,.173,0x895c36,3.03)
  }
 }
 if(net)return;
 for(let j of signs){
  const z=2.88*j,x=8.517;
  for(let c of signs){
   cyl(x+c*.893,.115,z,.15,3.673,pileWood,.883,7,3.03);
   cyl(x+c*.893,1.882,z,.221,.197,j>0?0xe97d38:linen,.972,8,6.18);
   box(x+c*.763,1.583,z,.122,.192,3.569,0x8b603a,3.03);
   for(let h of signs)cyl(x+c*.766,-.343,z+h*1.553,.116,3.951,pileWood,.768,6,3.03);
   box(x,1.553,z+c*1.423,1.757,.127,.134,0x866038,3.03)
  }
  for(let k=-1;k<=1;k++){
   const zz=z+k*.933;
   box(x,1.342,zz,1.727,.133,.768,0x324c45,6.29);
   box(x,1.421,zz,1.536,.146,.689,0x38453f,6.23);
   for(let h of signs)box(x,1.426,zz+h*.352,1.669,.223,.072,0x344d48,6.29);
  }
  const xx=14.821;
  for(let k=0;k<3;k++){
   cyl(xx+k*2.662,.071,z,.174,4.07,pileWood,.879,6,3.03);
   draw(guestRound[0],xx+k*2.662,1.562,z,.61,.591,.609,(k+j)%3?0xc96a2d:linen,3.13)
  }
  rod([xx,1.904,z],[xx+5.324,1.904,z],.078,0xbaac8e,1,5)
 }
 borePot(edge+.824,2.686,0,0x3b5950)
}
function boreOysters(s,sec,i,a){
 const net=mod(i+2*a+floor(i/7),5)===0;
 const edge=net?12.704:10.867;
 // Behind the working beds the original village remains accessible
 // along a second quay at the same elevation as each pier.
 at(12.666,0,0,0,0,0,()=>boreVillage(s,sec,i,a,true));
 oysterBays[a<0?0:1](s,net,()=>oysterPier(i,edge,net));
 if(net){
  boreDipNet(i);
  wharfWorker(edge+5.701,2.686,1.311,i)
 }else{
  wharfWorker(edge+2.183,2.686,.18,i+7);
  const detail=step(24,13,abs(M[11])-9*geomDetail);
  if(detail)for(let j of signs)for(let k=-1;k<=1;k++)for(let l=-3;l<=3;l++){
   const m=mod(i+k+l,5),zz=2.88*j+k*.933;
   draw(gem,8.517+.199*l,1.488,zz+.112*cos(i+l),.218,(.137+m*.037)*detail,
    .398,l%2?0x857467:0xb3a78e,3.45)
  }
 }
}

// Salt marsh. A piston rod follows the eccentric on each wind pump.
// The trussed tower sits on the same landing as the intake and ladder.
const pumpVane=prism([[-.139,1.01],[.088,.972],[.446,3.587],[-.312,3.712]]);
function tidePump(i){
 const steel=0x55726f,cap=0xd1c6aa;
 const phase=.922*time+.438*sin(.342*time)+i,axis=12.764;
 box(0,2.063,0,5.236,.382,5.283,0xb39266,3.03);
 for(let a of signs)for(let b of signs){
  const x=2.212*a,z=2.173*b;
  cyl(x,-.33,z,.453,5.141,pileWood,.914,9,3.04);
  girder([x,2.163,z],[a*.536,axis,b*.536],.199,.177,steel,6.29);
  for(let j=0;j<4;j++){
   const p=2.212-j*.419,q=p-.419,y=2.163+j*2.65;
   girder([a*p,y,b*p],[a*q,y+2.65,-b*q],.093,.088,steel,6.29);
   if(j%2)girder([a*p,y,b*p],[-a*q,y+2.65,b*q],.112,.097,steel,6.29)
  }
 }
 box(0,11.852,0,2.243,.244,2.237,0xa46c46,3.03);
 box(0,axis,0,1.371,1.718,1.779,tidalSteel,6.19);
 box(0,axis+.973,0,1.666,.291,2.114,cap,6.18);
 rod([0,axis,-3.181],[0,axis,2.154],.434,0x875441,1,11,6.51);
 at(0,axis,1.963,0,0,phase,()=>{
  for(let j=0;j<16;j++)at(0,0,0,0,0,j*PI/8,()=>{
   at(0,0,0,0,.41,0,()=>draw(pumpVane,0,0,0,1,1,.063,j%4===0?tidalRust:cap,6.18));
   rod([0,.077,0],[0,3.424,0],.073,steel,1,5,6.29);
   rod([0,3.42,0],[1.312,3.167,0],.057,steel,1,5,6.29)
  });
  rod([0,0,-.153],[0,0,.292],1.268,tidalRust,1,16,6.18);
  rod([0,0,.271],[0,0,.577],.479,cream,.611,9,6.18)
 });
 rod([0,axis,-3.227],[0,axis,-2.968],1.387,tidalRust,1,12,6.18);
 const crank=[.551*cos(phase),axis+.551*sin(phase),-3.341];
 rod([crank[0],crank[1],-3.123],crank,.161,tidalSteel,1,7,6.29);
 rod(crank,[0,3+.551*sin(phase),-3.341],.114,tidalSteel,1,7,6.29);
 cyl(0,.811,-3.341,.632,5.82,0x8e5b37,1,9,6.18);
 girder([0,1.877,-3.341],[0,1.877,0],.387,.322,steel,6.29);
 for(let a of signs){
  girder([a*.371,2.186,1.112],[a*.371,12.558,1.112],.064,.066,steel,6.29);
  girder([a*.372,5.716,1.112],[a*1.671,5.716,1.549],.068,.091,steel,6.29)
 }
 for(let j=0;j<28;j++)box(0,2.611+.362*j,1.112,.776,.063,.068,cap,6.29)
}
function boreMarsh(s,sec,i,a){
 if(sec.end<80)return inletBank(s,sec,i,a);
 const k=mod(i+2*a,7),r=step(72,141,sec.end);
 const pump=sec.end===(a<0?205:325);
 const x=13.773+1.762*sin(i*.717+a),z=1.048*cos(i*.786);
 const sand=sec.end<110;
 draw(tidalMud,x,-.079,z,9.773,5.978,12.018,sand?0xcdac76:0x80734b,3.45);
 if(sec.end>=91||a<0)
  draw(tidalMud,21.342,-.064,0,15.873,8.089,15.34,sand?0xedcb89:0x75673f,3.45);
 if(pump)at(16,0,0,0,0,0,()=>tidePump(i));
 if(k===3&&!pump&&sec.end>122)boreMangrove(16.493,-1.65,i,1);
 if(sec.end<=30)return;
 for(let j=0;j<9;j++){
  const u=i*1.71+j*2.4,t=sin(u),xx=x-1.179+1.97*t,zz=z+3.391*cos(u);
  const height=1.34+.572*sin(i+j*1.46);
  const col=j%2?0x72834a:0x9a9448;
  draw(spartina,xx,.332,zz,2.451,height,2.541,sand?0xb69851:col,3.51);
  if(k%3===0&&j%3===0)draw(boreLeaves,xx,.773,zz,2.337,1.791,2.038,0xb07039,3.51)
 }
 if(k%3===1){
  const x=10.392+.22*sin(i);
  cyl(x,-.204,-1.321,.34,4.151,pileWood,.862,7,3.03);
  boreEgret(x,1.867,-1.321,i,-1)
 }
 if(!pump&&k%4===1&&sec.end<165&&sec.end>64)palm(12.693,.384,0,7.171+r,.876)
}

// Warehouses and silos on a second terrace read through the breaks
// between piers. A continuous apron links every yard to the sea wall.
function tideYard(k,a,bridge){
 const j=mod(k+2*a,5),base=2.986;
 box(47.239,-.168,0,11.318,6.308,20,0x827864,6.1);
 if(bridge)return;
 const wall=fleetPaint[mod(k,6)];
 if(j<3){
  const h=4.771+j*3.748;
  box(47.853,base+h*.5,0,9.971,h,18.719,wall,6.23);
  box(47.729,base+h,0,10.787,.429,19.239,cream,6.18);
  for(let a of signs){
   box(42.833,base+1.992,a*4.817,.133,4.068,5.633,0x3a4c52,6.23);
   box(47.727,base+h-1.121,a*9.358,8.828,1.316,.113,0x294852,6.33)
  }
  if(j)box(42.821,base+h-1.353,0,.168,1.376,17.891,0x2e4855,6.33)
 }else if(j===3){
  for(let b of signs){
   const z=b*4.316;
   cyl(47.306,base+6.429,z,6.627,12.869,0xcbbea1,1,14,6.18);
   cyl(47.306,base+13.718,z,6.916,1.971,tidalRust,.156,14,6.19);
   for(let j=0;j<3;j++)cyl(47.306,base+3.314+j*3.339,z,6.719,.272,tidalSteel,1,14,6.29);
   box(44.061,base+1.361,z,.383,2.761,1.693,tidalSteel,6.18)
  }
 }
}
function marshVista(s,sec,k,a){
 const z=sin(k*.654+a)*3.236;
 if(a>0&&sec.end<91||a<0&&sec.end<61)return;
 draw(tidalMud,34.143,-.611,z,22.137,11.062,30.643,0x766a3b,3.45);
 for(let j=0;j<3;j++)boreBrush(28.473+j*2.321,1.511,z-7.72+7.731*j,8.698,3.512+sin(k*3.13+j),9.821,k+j);
 if(sec.end>112&&mod(k+a,3)===1)boreMangrove(32.926,z,k+a,1)
}
const wharfRungs=fixedRods(Array.from({length:9},(_,j)=>[[0,.254+j*.306,-1.271],[0,.254+j*.306,-.471],.069,1,5]));
function boreLadder(edge){
 for(let b of signs)cyl(edge-.184,1.693,b*.371-.871,.082,3.173,0xc6bca9,1,6,6.51);
 draw(wharfRungs,edge-.185,0,0,1,1,1,tidalSteel,6.29);
 for(let b of signs)rod([edge-.184,2.514,b*.371-.871],[edge+.091,2.514,b*.371-.871],.083,tidalSteel,1,6,6.29)
}

function estuaryBank(s,sec,near){
 if(s-D< -23)return;
 const i=floor(sec.u/10),q=sec.u/sec.len;
 for(const a of signs){
  if(stageAt(s)&&abs(s-boreBridge(sec))>9)at(0,.436,0,0,0,0,()=>boreOysters(s,sec,i,a),a,1,1);
  else if(q<.216+.019*a)boreCliffs(s,sec,i,a);
  else if(q<.342+.028*a)boreSwamp(s,sec,i,a);
  else if(q<.784-.027*a&&abs(s-boreBridge(sec))>9)
   at(0,.436,0,0,0,0,()=>boreVillage(s,sec,i,a),a,1,1);
  else if(q>=.784-.027*a)at(0,0,0,0,0,0,()=>boreMarsh(s,sec,i,a),a,1,1)
 }
}
function estuaryVista(s,sec){
 const q=sec.u/sec.len,k=floor(sec.u/20);
 if(s===boreBridge(sec))boreCrossing(s,sec);
 if(sec.u===70||sec.u===20*floor(sec.len*.296/20)+10||sec.end===130)boreFlock(k);
 for(let a of signs){
  const r=step(.376,.189,q);
  if(q<.421){
   const h=10+25*r+12*r*cos(k*1.99+a);
   boreMesa(mod(k+2*a,4),a*(34.71+2.91*sin(k)+23.436*step(.221,.304,q)),-3,0,25.37,h,32.74,tidalShale[mod(k+a,4)])
  }
  if(q>.396&&q<.786)
   at(0,0,0,0,0,0,()=>tideYard(k,a,abs(s-boreBridge(sec))<14),a,1,1);
  else if(q>=.786)at(0,0,0,0,0,0,()=>marshVista(s,sec,k,a),a,1,1);
  if(mod(k+a,3)===1&&sec.end>(a>0?99:39)&&sec.u>24){
   const j=mod(k+2*a,4);
   draw(ranges[j][0],a*(112.62+14.1*cos(k*.83)),-7.66,0,108.36,38.195+8.52*cos(.339*k+a)+33.71*r,147.525,0x46614c,2.41)
  }
 }
}
