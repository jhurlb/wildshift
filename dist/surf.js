'use strict';
// One oblique front follows the river. The breaking end moves over to
// the other bank at the narrows, the wharves and the last sandbar.
// The same three values go to the surface, its shadow and the riders.
function boreEvent(){return line.forks.get(courseAt(D).bore)?.fx||0}
const boreState={shape:[0,1,2.6]};
const boreSide=u=>1-2*step(.128,.296,u)+2*step(.476,.677,u)-2*step(.792,.971,u);
function boreShape(t=time){
 const {bore,beach}=courseAt(D),event=line.forks.get(bore)?.fx||0;
 const b=boreState;
 if(b.t===t&&b.s===D&&b.event===event&&b.start===bore)return b.shape;
 b.t=t;b.s=D;b.event=event;b.start=bore;
 const u=(D-bore)/(beach-bore);
 b.shape[0]=boreSide(u);
 b.shape[1]=.966+.078*sin(.629*t+.364*sin(.416*t))+.106*event;
 b.shape[2]=2.81+.352*sin(.763*t+.318*sin(.431*t));
 return b.shape
}
function boreReach(x,side){
 return step(3.4,8.47,abs(x))*step(.01,.929,Math.sign(x)*side)
}
function boreWall(x,side){
 const rim=step(3.46,6.49,abs(x))*step(11.66,7.13,abs(x));
 return rim*(.057+.943*step(.01,.929,Math.sign(x)*side))
}
// Sample the same continuous face as breakingWater() in the vertex
// shader. Keep short chop on the normals, never on the board's trim.
// A narrow strip inherits the surface of the reef at the reef seam.
function boreLevel(x,z,t=time){
 const {bore,beach}=courseAt(D),s=D-z,bank=abs(x);
 const band=step(0,24,s-bore)*step(0,39,beach-s);
 const shape=boreShape(t),side=shape[0],set=shape[1],wall=boreWall(x,side);
 const skew=side*x,offset=shape[2]-.39*skew;
 const dz=z-offset+boreReach(x,side)*(9.38+1.64*set);
 const sheet=z+3.48+.381*skew;
 const front=.5+.5*sheet/sqrt(68+sheet*sheet);
 const crest=1/(1+dz*dz*(.031+.019*wall));
 const shoulder=(.467+2.328*wall)*set*crest;
 const level=(-.254+.487*front+shoulder)*step(17.8,9,bank);
 return band*level+(s-bore<7?waveY(x,s,t)*step(7,0,s-bore):0)
}
// All distances share precisely the same cross-section. The shore can
// extend well beyond the piers without tessellating the whole estuary.
function riverGrid(res,outlet=false){
 const out=[],X=[-72,-44,-27,-19,-15,-13,-11.5,-10.5,-9.75];
 for(let j=-36;j<=36;j++)X.push(j*.25);
 if(outlet){
  X.push(9.75,10.5);
  // Match the edge vertices of the first beach water tile.
  for(let i=0;i<=28;i++)X.push(10.905+i*14.81/28);
  X.push(27,44,72,113.556)
 }else X.push(9.75,10.5,11.5,13,15,19,27,44,72);
 // The outer sheet at Copper Strand has no intermediate vertices.
 // Collapse its last row to those same corners to keep the seam shut
 // where the bend flattens towards the horizon.
 const p=(i,j)=>{
  let x=X[i];
  if(outlet&&!j&&x>25.716)x=113.556;
  if(outlet&&j===res&&x>10.5&&x<27)x=x<12?11.5:x<14?13:x<17?15:x<23?19:27;
  return [x,.5,j*10/res-5]
 };
 for(let i=0;i<X.length-1;i++)for(let j=0;j<res;j++){
  quad(out,p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),[0,1,0])
 }
 return mesh(out)
}
const riverSkin=[riverGrid(6),riverGrid(16),riverGrid(32)],farRiver=riverGrid(1);
function boreSurface(s,sec){
 // Continue the last reef tile underneath the sill. The chase camera
 // can still see below the first few river tiles as the rider surfaces.
 if(sec.u<31&&D<sec.start+5)draw(gardenBed,0,-1.37,0,1,1,1,0xd7b575,5.21);
 const n=s-D>46?0:s-D>19||geomDetail<.4?1:2;
 coastBed(s,occlusion===1?farRiver:sec.end<10?inletWater:riverSkin[n],0,-.5,1,1,1,0x147f80,2.20);
 if(occlusion===1)return;
 if(sec.end<80)inletSand(sec.end);
 if(sec.u<25||sec.end<22)return;
 // Moor each survey float on the sheltered bank. Choose that bank at
 // the anchor station, so a passing wave never moves a buoy across lanes.
 if(sec.u%80===25){
  const a=boreSide(sec.u/sec.len)>0?-1:1;
  const x=5.316*a,z=D-s,h=boreLevel(x,z);
  at(x,h,0,.107*sin(s+time*2.43),0,.151*cos(2.4*time+a),()=>{
   cyl(0,.164,0,.366,.467,0xe04e16,.79,12,4.34);
   cyl(0,.333,0,.318,.09,linen,.95,12,4.28);
   cyl(0,.526,0,.046,.309,graphite,1,8,4.46);
   cyl(0,.699,0,.082,.071,0xffdd7d,1,9,3.92)
  })
 }
}
function boreTrace(p,dt){
 const r=p.ride,f=r.bite||0,back=.81,cs=cos(r.yaw),sn=sin(r.yaw);
 const x=p.x+back*sn,s=D-back*cs,l=tracks.at(-1);
 if(!l||l.k!==9||s-l.s>.118)tracks.push({x,s,t:time,k:9,slide:f});
 // An edged board sends a denser, backward fan out from its loaded rail.
 for(const a of signs){
  const cut=clamp(.25+f*.33-.62*a*r.bank,0,1.34),y=boreLevel(x,D-s);
  let n=floor(dt*(58+145*detail)*(.53+cut)+Math.random());
  while(n-->0){
   const h=Math.random(),q=Math.random();
   const dx=.23+q*.43,back=s+.5*h;
   const v={x:x+a*dx*cs,y:y+.091+.32*q*cut,s:back,
    vx:a*(1.4+cut*8.4*h)+p.lineV*.47,vy:1.15+cut*(3.3+4.27*q)+.64*r.impact,
    vz:-speed*(.68+.21*h),life:.179+.12*h,sz:.017+q*.042,c:0xcbfbff};
   if(q>.75){v.powder=v.dust=true;v.sz=.123+.205*h;v.age=0}
   else v.droplet=true;
   particles.push(v)
  }
 }
}

// A 7'2" swallowtail. The soft rail, convex bottom and slight nose rocker
// share the same longitudinal profile as the traction blocks on top.
const waveRocker=u=>.158*pow(max(0,-u),3.44)+.072*pow(max(0,u),3.25);
const foilWidth=u=>.316*sqrt(max(0,1-u*u*.929))*(.98+.014*cos(PI*u*2))*sqrt(step(-1,-.88,u));
const deckFoil=surface(32,62,(i,a)=>{
 const u=i/31-1,x=-sin(a),y=cos(a),v=step(.83,1,u);
 const w=foilWidth(u)+.091*v;
 return [x*w,waveRocker(u)+y*.041*(1-.56*abs(u)**3)*step(-1,-.96,u)*step(1,.966,u),1.109*u-.096*v*(1-abs(x))]
});
const surfFootYaw=a=>half-(a===1?.556:.094);
function surfFoot(a){
 const z=a===1?-.353:.394;
 return [a*.012,waveRocker(z/1.109)+(a===1?.135:.154),z]
}
function surfboardModel(){
 draw(deckFoil,0,0,0,1,1,1,0xf7e9c4,4.36);
 // Inlaid tail, wax and stringer follow the rocker. Alternating fin
 // mounts and a kicked block under the rear heel show the board's direction.
 for(let j=-13;j<=12;j++){
  const z=j*.075,u=z/1.109,w=foilWidth(u),lift=waveRocker(u);
  const dir=atan2(waveRocker(u-.034)-waveRocker(u+.034),.075);
  const d=.041*(1-.56*abs(u)**3);
  at(0,lift,z,dir,0,0,()=>{
   box(0,d+.001,0,.014,.006,.076,0x886242,4.61);
   if(j< -7||j>=7)for(const a of signs){
    box(a*.51*w,d*.834,.001,.532*w,.014,.076,
     j===10||j===-10?ink:j===8||j===-12?0xf3b648:0xe3531b,4.52)
   }
  })
 }
 for(const a of signs){
  for(let i=0;i<9;i++){
   const z=.23+.054*i;
   at(a*.129,waveRocker(z/1.109)+.049,z,-.088,-a*.071,0,()=>{
    round(0,0,0,.214,.023,.047,.01,i===8?0x197979:graphite,4.12)
   })
  }
  at(a*.136,.068,.725,-.27,0,0,()=>round(0,0,0,.218,.079,.113,.027,ink,4.21));
  at(a*.169,-.085,.626,-.34,-a*.119,-a*.214,()=>draw(gem,0,0,0,.024,.218,.215,0xff6024,4.52))
 }
 at(0,-.092,.857,-.45,0,0,()=>draw(gem,0,0,0,.03,.264,.187,graphite,4.52));
 at(0,.131,-.923,.284,0,0,()=>draw(bolt,0,0,0,.096,.017,.173,ink,4.62));
 cyl(0,.103,.919,.044,.034,graphite,1,11,4.12)
}
// Roll and yaw are decoupled. The rider sets an edge, the fins bite,
// then the nose steers back while the outside rail throws spray.
const surfPump=p=>sin(time*1.79+.092*p.x+.43*sin(time*.71));
const surfTurn=p=>p.ride.bank*(.35+.65*step(.036,.49,abs(p.roll)));
function surfTick(p,o,dt){
 const r=p.ride;
 const inWater=step(.219,0,p.jump+o.hop)*o.surf;
 const pump=surfPump(p),cross=clamp(p.lineV/12,-1,1);
 // Lean into a line change, then unload the rail. A bend by itself
 // needs very little rudder while the board is planing straight.
 const turn=surfTurn(p);
 const steer=clamp(.79*turn+.34*cross+.058*pump,-1,1);
 r.rail=damp(r.rail,-.543*steer*(.52+.48*inWater),16,dt);
 r.fin=damp(r.fin,clamp(-.534*steer-.24*cross-.12*line.lean,-.764,.764),12.2,dt);
 const bite=clamp(.96*abs(steer)+.181*p.low+.187*abs(pump)+.73*p.land);
 r.bite=damp(r.bite,bite*inWater,13.71,dt);
 r.yaw=mix(r.yaw,r.fin,o.surf);
 const h=surfAttitude(p.x,0,r.yaw,r.rail);
 r.heave=h.y;r.pitch=h.pitch;r.roll=h.bank
}
function surfAttitude(x,z,yaw,edge){
 const c=cos(yaw),s=sin(yaw);
 const y=(u,v)=>boreLevel(x+c*u+s*v,z-s*u+c*v);
 const front=y(0,-.866),tail=y(0,.774),left=y(-.274,0),right=y(.274,0);
 const base=(front+tail+left+right+2*y(0,0))/6;
 const pitch=atan2(front-tail,1.64);
 const bank=atan2(right-left,.548)*.75;
 return {y:base+.019+.067*abs(sin(edge)),pitch,bank}
}
function surfRider(m,p,o){
 const r=p.ride,k=o.surf;
 const edged=r.rail||0,turn=surfTurn(p),bite=r.bite||0;
 const yaw=r.yaw,pump=surfPump(p);
 const water=surfAttitude(p.x,D-o.s,yaw,edged);
 const grip=1-step(.023,.65,p.jump+o.hop);
 m.breaker=water;
 m.base+=k*(water.y+.062);
 m.pelvis+=k*(turn*.212+.038*pump);
 m.yaw+=k*(1.322+yaw+.082*pump);
 m.roll+=k*(.044*sin(time*1.29)-.28*turn+.63*water.bank);
 m.lean-=k*(.238+.156*bite+.033*pump);
 m.hips+=k*(.031-.105*bite+.038*pump-.095*m.duck);
 m.shoulder+=k*(.112-.274*turn);
 m.turn=mix(m.turn,turn,k);
 m.edgeLift=grip*edged
}
function surfEquipment(m,p,o){
 const entry=step(-34,-22,o.bore),exit=step(14,3,o.shore);
 const ride=entry*exit;
 if(!ride)return;
 const {bore,beach}=courseAt(o.s);
 // A parked board is caught in the first breaker. It stays on the water
 // after the launch into the quad, peeling away under its own inertia.
 const entryT=(o.s-bore)/speedAt(bore),exitT=(o.s-beach)/speedAt(beach);
 const catchUp=step(-.73,-.08,entryT),leave=step(-.23,-.09,exitT);
 const near=catchUp*(1-leave);
 const approach=1-catchUp;
 const ahead=entryT<-.171?-entryT:entryT<.171?(.171-entryT)**2/.684:0;
 const lag=exitT<-.23?0:exitT<-.09?(exitT+.23)**2/.28:exitT+.16;
 const x=-p.x*approach+.53*leave,z=lag*speedAt(beach)-ahead*speedAt(bore);
 if(z>12)return;
 const g=m.gear,r=p.ride,a=near;
 const pitch=(m.breaker?.pitch||0)+.206*m.leap*cos(PI*m.jumpPhase)+.148*approach;
 const roll=(r.rail||0)+(m.breaker?.bank||0);
 const base=m.breaker?.y||0;
 const level=height(bore)-height(o.s);
 const y=mix(boreLevel(p.x+x,D-o.s+z)+level,base+level,near)+m.jump*a;
 const old=occlusion;
 occlusion=1-(1-old)*ride;
 at(x,y,z,0,r.yaw*a-.221*approach+.386*leave,0,()=>{
  at(0,0,0,pitch*a,0,roll*a,()=>{
   if(o.surf>.001){g.surfboard=true;g.deck=M;g.contact=step(.12,.96,o.surf)*step(.791,.096,o.hop)}
   surfboardModel()
  })
 });
 occlusion=old
}

// The low river hazards have broad silhouettes and a visible wake. The
// pod alternates direction and a diverging splash telegraphs each breach.
const porpoiseHull=hullMesh([[-.807,0,0,-.083],[-.691,.066,.073,-.052],
 [-.519,.114,.131,.026],[-.296,.204,.211,.074],[-.041,.241,.235,.085],
 [.197,.224,.226,.079],[.437,.168,.192,.054],[.54,.132,.14,.024],
 [.607,.088,.063,-.046],[.819,.071,.039,-.044],[.876,0,0,-.031]],24,3);
const fluke=loft([[-.026,.067,.152,0],[.141,.037,.179,-.042],[.28,.023,.111,-.124],
 [.379,.009,.052,-.24],[.455,.002,.008,-.315]],12);
const tailStock=hullMesh([[-.421,0,0,-.025],[-.339,.066,.031,-.021],
 [-.251,.068,.051,-.017],[-.12,.062,.076,-.014],[-.034,.071,.08,-.003],
 [.037,.079,.078,.017],[.098,0,0,.021]],13);
const dorsal=loft([[0,.05,.203,0],[.112,.034,.118,-.071],[.227,.019,.068,-.14],[.291,.006,.013,-.226]],14);
function riverDolphin(t,k,c){
 hull(porpoiseHull,c,5.365);
 const flex=.51*sin(t),back=fade(c,0x172638,.62);
 at(0,.247,-.064,0,0,0,()=>draw(dorsal,0,0,0,1,1,1,back,5.37));
 at(0,-.036,-.651,flex,0,0,()=>{
  hull(tailStock,back,5.37);
  for(let a of signs)at(0,-.018,-.306,.1,0,.128*a,()=>wing(fluke,a,back,5.37),.84)
 });
 for(let a of signs){
  at(.174*a,-.024,.196,0,0,a*(-.507+.139*sin(t+.231)),()=>wing(fluke,a,back,5.37),.81);
  ball(.156*a,.065,.449,.045,.043,.04,ink,4.3);
  if(k>.01){
   ball(.17*a,.076,.456,.017*k,.014*k,.014*k,cream);
   rod([a*.07,-.055,.763],[a*.139,-.026,.493],.011*k,carbon,.88,6);
   rod([a*.068,-.054,.805],[a*.07,-.055,.763],.011*k,carbon,1,6)
  }
 }
 ball(0,.291,.282,.048,.021,.031,ink,4.17)
}
// Longboards in the line-up are deliberately broad, with a round nose
// and a bright rail visible a few seconds before the encounter.
function longboardSection(t,a){
 const w=(1-.12*t)*sqrt(max(0,1-t**4));
 return [-.346*w*sin(a),.074*t**4+.042*w*cos(a),t*1.241]
}
const riverLongboard=surface(20,36,(j,a)=>longboardSection(sin(half*(j/18-1)),a));
// The transverse bands share rings with the deck, even on the rocker.
const riverBands=[11,14].map(i=>surface(20,2,(j,a)=>longboardSection((i+j*.6)/18,a)));
const riverSuits=[0xfc5834,0xead039,0x2273d1,0xb63085,0xed6225,0x4f47a0,0xef3c54,0xf4b62c];
// Cut the stripe from the same rings as the rash guard. It bends over
// both shoulder blades rather than floating above the swimmer's back.
const waveStripe=(()=>{
 const out=[];
 function p(j,t){
  const a=shirt.grid[24+mod(j,12)],b=shirt.grid[36+mod(j,12)];
  return [0,1,2].map(i=>mix(a[i],b[i],t)+.019*mix(a[i+3],b[i+3],t))
 }
 for(let j=0;j<12;j++){
  const h=.06+.168*abs(3-j%6),l=.06+.168*abs(3-(j+1)%6);
  quad(out,p(j,h),p(j+1,l),p(j+1,l+.301),p(j,h+.301))
 }
 return mesh(out)
})();
function strokePhase(h){return (time+h.s*.381)*(h.variant%2?4.94:5.25)}
function riderFoil(c,k){
 draw(riverLongboard,0,0,0,1,1,1,c,4.33);
 draw(riverLongboard,0,.013,0,.908,.936,.973,0xfff7db,4.33);
 for(const a of signs)at(0,0,0,0,a<0?PI:0,0,()=>{
  draw(riverBands[0],0,.018,0,.899,.943,.973,ink,4.33);
  draw(riverBands[1],0,.018,0,.881,.943,.973,c,4.33)
 });
 if(k>.02)at(0,-.037,.906,-.53,0,0,()=>draw(gem,0,0,0,.035,.226,.203,c,4.21))
}
function riverSwimmer(h,s,k,fling){
 const paddle=h.activity==='paddler',v=h.variant,t=time+h.s*.381;
 const phase=strokePhase(h),c=riverSuits[v],skin=beachSkins[(v+3)%6];
 const dark=v%2?0x132e42:0x262335,cap=v%3===2?0xffb934:0;
 const rail=riverSuits[(v+5)%8],hair=[0x27222a,0x5d3019,0x4b2923,0x342a25][v%4];
 const z=D-s,x=h.l*LANE,signal=h.beep===undefined?0:
    step(0,.13,elapsed-h.beep)*step(.72,.45,elapsed-h.beep);
 const yaw=paddle?.062*sin(phase):.379*sin(t*.67)+.23*(v%2?1:-1);
 const edge=paddle?.081*sin(phase):.053*cos(t*1.74);
 const surface=fling?.surface||surfAttitude(x,z,yaw,edge);
 at(0,surface.y,0,0,yaw,0,()=>at(0,0,0,surface.pitch,0,surface.bank+edge,()=>{
  if(!paddle&&v%4===2)return standingBoarder(v,t,signal,k,fling);
  if(!fling)riderFoil(rail,k);
  // Keep the hips on the pad. Opposite legs flutter as each hand pulls.
  const seat=paddle?.185:.154,back=paddle?.192:-.081;
  const chest=paddle?-1.318+.048*cos(phase*2):.039+.086*cos(t*1.36);
  const roll=paddle?.168*sin(phase):.12*sin(t*1.33);
  const body=jointFrame(M,0,seat,back,chest,0,roll);
  at(0,seat,back,chest,0,roll,()=>{
   draw(shortsWaist,0,.003,0,1,1,1,dark,3.63);
   draw(shirt,0,.303,0,.525,.623,.329,c,3.62);
   if(k>.01){
    draw(waveStripe,0,.303,0,.525,.623,.329,v%3===1?dark:linen,3.62);
    cyl(0,.596,0,.222,.044,dark,1,11,4.25)
   }
  });
  for(const a of signs){
   const A=[.104*a,seat,back];
   const kick=a*sin(phase+.31);
   const B=paddle?[a*.127,.18+.032*kick,.604]:[a*.445,.116,.182];
   const C=paddle?[a*.159,.239+.082*kick,1.005]:[a*.49,-.272,.214+.063*kick];
   if(fling)fling.kick(a,A,B,C);
   rod(A,B,.212,dark,.84,9,3.63);
   rod(B,C,.163,dark,.62,8,3.67);
   beachOval(...B,.181,.166,.182,dark,3.63);
   at(...C,paddle?-.188*kick:.299,0,0,()=>beachOval(0,0,.082,.116,.103,.251,dark,3.65));
   const upper=mount(body,.199*a,.493,0);
   const u=phase+(a>0?0:PI),water=sin(u);
   const arm=paddle?[a*(.438+.148*water*water),.198-.375*water,-.337-.509*cos(u)]:
    [a*(.655-.154*signal+.035*kick),.497+.123*kick+(a>0?.684:.237)*signal,.186];
   if(fling)fling.arm(a,upper,arm);
   const elbow=bendJoint(upper,arm,[a,.44,paddle?.67:-.48],.329,.345);
   const yoke=mixPoint(upper,elbow,.677);
   rod(upper,yoke,.162,c,.9,8,3.63);rod(yoke,elbow,.15,dark,.852,8,3.63);
   rod(elbow,arm,.131,dark,.66,8,3.65);
   if(k>.01)rod(mixPoint(elbow,arm,.301),mixPoint(elbow,arm,.301+.126*k),.123,rail,.95,8,3.64);
   beachOval(...upper,.161,.157,.161,c,3.63);
   beachOval(...elbow,.136,.136,.136,dark,3.63);
   at(...arm,paddle?.254-.37*water:0,0,-a*.346,()=>{
    beachOval(0,0,0,.104,paddle?.074:.143,paddle?.16:.088,skin);
    if(k>.01)beachOval(-.04*a,.017,.015,.061*k,.087*k,.055*k,skin)
   });
   if(paddle&&!fling&&k>0){
    // Each catch throws water from that hand, then sheds a short fan
    // of droplets behind the forearm as it lifts out of the trough.
    const force=step(.01,.52,water);
    for(let j=0;j<10;j++){
     const f=mod(t*3.5+.37*j,1),r=.048*k*force*sin(PI*f);
     if(r>.001)draw(gem,arm[0]+a*f*(.183+.113*sin(j)),.039+.186*4*f*(1-f),arm[2]+.34*f,
       r,1.44*r,2.35*r,0xe1fbff,1.87)
    }
   }
  }
  const head=mount(body,0,.748,0);
  if(paddle){
   // The neck follows the arched upper back while the chin lifts forward.
   head[1]+=.084;
   rod(mount(body,0,.559,0),[head[0],head[1]-.043,head[2]],.148,skin,.91,8)
  }
  at(...head,paddle?.321:0,paddle?PI+.19*sin(phase)+.836*signal:-.28*sin(t)-.119*signal,
    -.27*roll,()=>{
   guestHead(0,0,skin,hair,0,k,false,!paddle);
   if(fling)startledFace(0,0,fling.cry);
   if(cap){
    beachOval(0,.104,-.029,.318,.226,.39,cap,3.65);
    cyl(0,.063,-.021,.328,.029,dark,1,14,3.65)
   }
  });
 }));
 if(fling)return;
 for(const a of signs)for(let j=0;j<8;j++){
  const f=mod(.113*j+time*(paddle?1.6:.51)+a*.317,1);
  const l=(paddle?-.66:.33)+f*(paddle?2.52:.851),q=a*(.284+.33*f+.062*sin(17.66*j));
  const r=.052*sin(f*PI)*step(78,32,-z);
  if(r>.002)draw(gem,q,boreLevel(x+q,z+l)+.026,l,r*1.7,r,(paddle?4.71:2.8)*r,linen,1.88)
 }
}
function looseTimber(h,t,k){
 // A loose section of wharf, split at one end. The battens and knotted
 // line distinguish it from both a vehicle and an upright obstacle.
 at(0,.063,0,0,0,0,()=>{
  for(let j=-1;j<=1;j++){
   modelPart(j+2);
   const l=1.816+.19*sin(h.variant+j*4);
   at(.099*j,.085,.24*j,.026*j,-.027*j,0,()=>{
    round(0,0,0,l,.141,.226,.016,j?0x905833:0xba7438,3.06);
    if(k>.01)for(const a of signs){
     cyl(.577*a,.076,0,.038,.016,ink,1,6,6.31);
     box(l*.5,.03,a*.05,k*(.094+.075*sin(j*2+a)),.062,.039,0xcc9762,3.05)
    }
   })
  }
  for(const a of signs){
   modelPart(a<0?4:5);
   round(.6*a,-.037,0,.128,.113,.852,.019,0x543221,3.08);
   cyl(.61*a,.164,0,.161,.184,0xf38429,.783,9,4.32);
   rod([.61*a,.248,0],[.418*a,.257,.256],.053,cream,1,6,3.63)
  }
  modelPart(6);
  rod([-.418,.257,.256],[.418,.257,.256],.052,cream,1,6,3.63)
 })
}
// Keep the nose tangent to a winding path through the centre of the
// lane. Sample it again on contact so an Aura vault starts in this pose.
function porpoiseGlide(h,s,z,t){
 const angle=.841*(h.s-s),bend=h.variant%2?-1:1;
 const drift=.634*bend*sin(angle);
 const yaw=(h.drive?.speed>0?0:PI)+Math.atan(.533*bend*cos(angle));
 const tilt=step(-28,-8,z)-step(-8,3,z);
 const rise=step(-114,-39,z)*step(1,-13,z);
 const up=-.013+.479*rise+(.018+.063*rise)*sin(t);
 const color=[0x75bfd1,0xe29672,0x94adbc,0xe69e8d][h.variant%4];
 return {drift,yaw,tilt,rise,up,color}
}
function boreActor(h,s){
 const x=h.l*LANE,z=D-s,t=time*4.48+h.s,k=step(59,20,-z);
 if(h.activity==='gull')return skimGull(h,s,true);
 if(h.activity==='lineup'||h.activity==='paddler')return riverSwimmer(h,s,k);
 if(h.activity==='planks'||h.activity==='log')return riverDebris(h,x,z,t,k);
 // The pod crests in advance of the board, then noses back into the
 // river. At the crossing the dorsal fin is below an early legal jump.
 const {drift,yaw,tilt,rise,up,color}=porpoiseGlide(h,s,z,t);
 const w=boreLevel(x+drift,z);
 at(drift,w+up,0,.086*sin(t),yaw,.042*sin(.65*t),()=>{
  at(0,0,0,-.115+.432*tilt,0,0,()=>riverDolphin(t,k,color),1.174)
 });
 const foam=step(-112,-61,z);
 if(foam){
  const pass=animalPass,group=layer,old=occlusion;
  animalPass=0;layer=2;occlusion=1-(1-old)*foam;
  const lift=.643+.927*rise;
  at(drift,0,0,0,yaw,0,()=>{
   for(const a of signs)draw(launchCrest,0,-.31*lift,-.477*rise,.346*a,lift,.186,0xb8f5ff,2.169)
  });
  animalPass=pass;layer=group;occlusion=old
 }
 for(let i=0;i<24;i++){
  const q=mod(time*2.1+i*.293,1),a=(i%2)*2-1,m=sin(.39*i);
  const r=(.023+.046*rise)*sin(PI*q)*foam;
  if(r>.001)draw(gem,drift+a*(.479+.56*q),w+.045+4*q*(1-q)*(.203+.38*rise),m*.546,r,r*2.16,r,0xc0f7ff,1.87)
 }
}

// Parametric cross sections of the overturning lip. Both skins meet at
// the falling edge. The root and tips are submerged in the main mesh.
const curlingFoam=(()=>{
 const out=[],point=(i,j)=>[4.34+i*4.06/84,j/18,0];
 for(let i=0;i<84;i++)for(let j=0;j<18;j++)
  quad(out,point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),[0,1,0]);
 const face=mesh(out);
 face.openSurface=true;face.extentZ=11;
 return face
})();
// Spindrift forms at the lip on the breaking side of the bore. Spawn in
// wave space along the crest and let each droplet fall back under gravity.
function boreSpray(o){
 const {bore,beach}=courseAt(D),scale=step(9,45,D-bore)*step(8,55,beach-D);
 if(scale<.02)return;
 const old=layer,alpha=occlusion,shape=boreShape();
 layer=2;
 const count=14+36*geomDetail;
 for(let a of signs){
  const side=boreWall(6.63*a,shape[0]);
  if(side<.173)continue;
  occlusion=.242;
  draw(curlingFoam,0,0,-7,a,1,1,0x84cabe,2.203);
  occlusion=alpha;
  for(let j=0;j<count;j++){
   const phase=j*1.931+a*1.29;
   const ft=mod(time*(1.91+.396*sin(phase))+phase,1),age=ft*.43;
   const bank=6.47+1.43*cos(phase*1.09);
   const lip=shape[2]-.39*shape[0]*a*bank-boreReach(a*bank,shape[0])*(9.38+1.64*shape[1]);
   const x=a*(bank-ft*(.94+side*.47)),z=lip+sin(phase*.613)*.79-ft*1.63;
   const rise=age*((4.51+.99*sin(phase))*(.55+side*.51)-9.53*age);
   const h=boreLevel(a*bank,lip)+.247*side+rise;
   if(h<boreLevel(x,z)-.045)continue;
   const sz=scale*(.039+.053*side)*sin(PI*ft)*step(.17,.51,side);
   if(sz<=.004)continue;
   if(j%3===0)draw(gem,x,h,z,sz*.84,sz*(1.18+.54*ft),sz,0xd8faf8,1.875);
   else{
    occlusion=.34+.61*ft;
    const puff=sz*(11.2+ft*9);
    draw(softPuff,x,h-.054,z,puff,puff*.62,puff*1.45,0xe0ffff,8.31);occlusion=alpha
   }
  }
 }
 layer=old
}
