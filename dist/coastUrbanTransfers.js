'use strict';
// The urban transfers share the course's fixed waterline, timber piles,
// kerbs and concourse steps. The crossing callback has already set up
// the station, height and visibility of each site.
const coastUrbanTransfer=(()=>{
 const row=(n,part)=>fittings(Array.from({length:n},(_,i)=>part(i)));
 const mirrored=fn=>{for(const a of signs)at(0,0,0,0,0,0,()=>fn(a),a,1,1)};

 // Sunset Pier opens on a live demo. Both the coping and the board
 // use the same circular transition as the laminated timber ramp.
 const radius=3.921,flat=1.571,lip=flat+radius;
 const pipePoint=(angle,z)=>[Math.sign(angle)*(flat+radius*sin(abs(angle))),
                            .466+radius*(1-cos(angle)),z];
 const rampKit=(()=>{
  const top=[],sides=[],band=[];
  for(const a of signs)for(let i=0;i<14;i++){
   const angle=a*half*i/14,next=a*half*(i+1)/14;
   const p=pipePoint(angle,3.116),q=pipePoint(next,3.116);
   if(!i){p[0]=a*flat;p[1]=.466}
   const back=v=>[v[0],v[1],-v[2]];
   const pts=[p,q,back(q),back(p)];
   quad(top,...(a>0?pts:pts.reverse()));
   for(const b of signs){
    const z=3.116*b;
    const corner=[p[0],0,z],upper=[p[0],p[1],z],end=[q[0],q[1],z];
    const side=[corner,[q[0],0,z],end,upper];
    quad(sides,...(a===b?side:side.reverse()));
    const stripe=t=>[t[0],t[1]-.258,z+b*.014];
    const line=[stripe(upper),stripe(end),[q[0],q[1]-.083,z+b*.014],[p[0],p[1]-.083,z+b*.014]];
    quad(band,...(a===b?line:line.reverse()))
   }
  }
  return [mesh(top),mesh(sides),mesh(band)]
 })();
 const parkDeck=prism([[-.559,.046],[-.399,-.031],[.399,-.031],[.559,.046],
  [.537,.078],[.384,.021],[-.384,.021],[-.537,.078]],
   [[0,1,6],[0,6,7],[1,2,5],[1,5,6],[2,3,4],[2,4,5]]);
 function parkSkater(t){
  // Integrate a constant deceleration on the curved wall into a
  // free-flight parabola. Match position and velocity at both ends.
  const g=9.81,v=4.981,hang=v/g;
  const arc=(sqrt(v*v+g*PI*radius)-v)/g,run=v+g*arc;
  const beat=2*(hang+arc+flat/run);
  const clock=t+.104,n=Math.round(clock/beat),dt=clock-n*beat;
  const a=n%2?1:-1,elapsed=abs(dt);
  const ground=clamp(elapsed-hang,0,arc);
  const angle=a*(half-(v*ground+.5*g*ground*ground)/radius);
  const [px,py]=pipePoint(angle,0);
  const x=elapsed>=hang+arc?a*(flat-run*(elapsed-hang-arc)):px;
  const launch=step(-hang,hang,dt);
  const air=elapsed<hang?.5*g*(hang*hang-dt*dt):0;
  const tuck=.134*step(.472,.011,abs(elapsed-hang))+.211*air;
  const bend=.022*step(0,.119,abs(angle));
  const turn=PI*(n+launch);
  at(x,py+air,0,0,0,angle,()=>at(0,bend,0,0,turn,0,()=>{
   draw(parkDeck,0,.144,0,1,1,.348,0xd5803e,4.53);
   box(0,.172,0,.799,.021,.336,graphite,4.42);
   for(const b of signs){
    const j=.342*b;
    rod([j,.062,-.187],[j,.062,.187],.036,alloy,1,6,6.29);
    box(j,.093,0,.078,.063,.137,ink);
    for(const c of signs)rod([j,.062,c*.124],[j,.062,c*.196],.124,linen,1,7,4.12)
   }
   const hips=1.005-tuck;
   const knee=sqrt(max(.001,.401**2-((hips-.259)*.5)**2-.012));
   const skin=0xa55b39,col=0xe4512a;
   for(const j of signs){
    const k=[.239*j,(hips+.259)*.5,knee-.079];
    rod([.128*j,hips,-.062],k,.221,navy,.777,7,3.63);
    rod(k,[.321*j,.259,.011],.171,navy,.726,7,3.63);
    at(.321*j,.192,.019,0,.227*j,0,()=>guestFoot(0,0,0,linen))
   }
   at(0,hips,-.062,.149+tuck,0,.116*sin(time*4),()=>{
    draw(shirt,0,.266,0,.524,.697,.372,col,3.63);
    guestHead(.743,.031,skin,0x38271c,0,0);
    draw(guestRound[0],0,.861,.031,.43,.297,.461,0xe8bc39,4.16);
    for(const j of signs){
     const rise=j*(.261*sin(time*4)+.172*air);
     const elbow=[j*.499,.454+rise,.161];
     rod([j*.201,.467,0],elbow,.147,col,.841,7,3.63);
     rod(elbow,[j*.728,.441+1.77*rise,.244],.104,skin,.774,6);
     draw(pebble,j*.728,.441+1.77*rise,.244,.102,.129,.157,skin)
    }
   })
  },1.177))
 }
 function skatePark(t){
  // The last beach tile is higher than the tidal basin. A sea wall
  // carries the path into the viewing apron and hides the water seam.
  box(57.834,-1.693,.137,94.267,4.106,1.041,0x8b8068,6.1);
  box(57.834,.343,.137,94.384,.253,1.213,limestone,6.1);
  for(let j=0;j<3;j++)draw(pebble,22.617+j*10.431,-1.117,-.957,
    12.738,4.071+sin(j*2.134),4.187,0x857462,3.45);
  box(12.826,-.316,-10.943,15.118,.611,21.884,0xb58557,3.03);
  for(let j=0;j<4;j++){
   const z=-1.134-6.492*j;
   box(12.853,-.765,z,15.311,.432,.516,0x654638,3.04);
   for(let k=0;k<3;k++)cyl(7.329+k*5.936,-2.611,z,.729,3.956,0x6e4c36,.839,9,3.03)
  }
  pierRail(20.179,0,-10.941,21.721,half,9);
  pierRail(12.903,0,-21.789,14.203,0,6);
  pierRail(15.523,.422,.147,9.458,0,4);
  at(12.586,0,-10.717,0,0,0,()=>{
   draw(rampKit[0],0,0,0,1,1,1,0xc38750,3.03);
   draw(rampKit[1],0,0,0,1,1,1,0x26615d,6.18);
   draw(rampKit[2],0,0,0,1,1,1,0xffb750,1.87);
   box(0,.218,0,flat*2,.496,6.232,0xb77746,3.03);
   for(const a of signs){
    box(a*(lip+.575),2.169,0,1.152,4.429,6.227,0x295760,6.18);
    rod([a*lip,4.371,-3.132],[a*lip,4.371,3.132],.084,alloy,1,8,6.52);
    box(a*(lip+.595),4.361,0,1.134,.079,6.334,ink);
    box(a*(lip+.564),4.177,3.132,1.149,.184,.081,0xffc462,1.85);
    for(const b of signs){
     const x=a*(lip+1.039);
     box(x,4.937,b*2.847,.1,1.134,.1,graphite,6.29);
     box(x,5.23+.25*b,0,.091,.097,5.781,graphite,6.29)
    }
   }
   parkSkater(t)
  });
  sightseer(8.144,0,-5.347,2.794,72,.821);
  sightseer(9.391,0,-5.547,2.83,14,.317);
  sightseer(11.631,0,-5.934,-2.811,17,.657);
  for(let j=0;j<3;j++)box(0,.011,.318*j-.289,9.391,.042,.306,
    j===1?0xb8895a:0x97704a,3.03);
  for(const a of signs)box(a*4.447,.027,.029,.115,.028,.951,cream,1.86)
 }

 // The starter post is on the inner quay. One arm reaches over the
 // track, so the boardwalk's open shoulder can run into the grandstand.
 const checkers=row(24,i=>[(i%12-5.5)*.719+.359*(floor(i/12)-.5),0,
  (floor(i/12)-.5)*.359,.358,.007,.358]);
 const startHoods=row(5,i=>[(i-2)*.855,0,0,.757,.107,.362]);
 const greenCloth=surface(8,10,(i,t)=>{
  const u=i/10,flutter=u*.233*sin(u*8.61+cos(t)*.83);
  return [-1.109*u,.761*(.5+.5*cos(t))-.136*u,flutter+.018*sin(t)]
 });
 function marshal(t){
  const signal=step(-.71,-.458,t);
  // The return stroke stays outside the fence. The hand, pole and
  // bound edge of the flag turn about the same shoulder.
  const swing=signal*sin((t+.576)*8.264);
  at(6.976,1.353,-8.097,0,0,0,()=>{
   box(0,-.196,0,1.956,.331,2.337,0x4c626a,6.29);
   for(const a of signs){
    for(const j of signs){
     box(a*.868,-.641,j*1.001,.157,1.184,.146,ink);
     box(a*.859,.461,j*.993,.094,1.043,.101,graphite,6.29)
    }
    box(a*.862,.957,0,.123,.094,2.161,oxide,6.18);
    box(a*.861,.473,0,.084,.073,2.132,graphite,6.29)
   }
   box(0,.941,1.007,1.778,.099,.098,oxide,6.18);
   box(0,.381,1.007,1.686,.852,.077,0x263e47,6.18);
   box(0,.358,1.053,1.611,.105,.031,cream,1.86);
   for(let i=0;i<3;i++)box(.304,-.253-.343*i,1.288+i*.268,.89,.347,.281,cement,6.07);
   const skin=0xb46b45;
   for(const a of signs){
    rod([a*.121,.914,0],[a*.193,.101,a*.08],.184,ink,.789,6,3.63);
    box(a*.193,.034,.05+a*.08,.147,.126,.271,navy)
   }
   draw(shirt,0,1.171,0,.551,.723,.422,0xf36b24,3.63);
   draw(workTape,0,.913,0,1.137,1.02,1.181,0xffdc7e,1.87);
   guestHead(1.671,.013,skin,0x332a24,graphite,0);
   guestArm([.196,1.427,0],[.311,1.121,.113],[.291,1.123,.383],oxide,skin,0);
   const hand=[-.557,1.486+.233*signal+.063*swing,.432+.223*swing];
   guestArm([-.193,1.437,0],[-.392,1.231+.189*signal,.226],hand,oxide,skin,0);
   at(...hand,.792*swing-.197,.181*swing,.147+.199*signal+.098*swing,()=>{
    cyl(0,.573,0,.055,1.632,alloy,.794,7,6.29);
    draw(greenCloth,0,.621,0,.136+.864*signal,1,.217+.783*signal+.574*swing,
      fade(0x183f34,0x25cb68,signal),1.887)
   })
  })
 }
 function racingStart(t){
  const red=0xff391d,green=0x3ef88f;
  const go=step(-.629,-.55,t);
  // The paint sits just above the inlaid lane markers.
  box(0,.031,-.761,8.667,.007,.753,0x182834,6.19);
  draw(checkers,0,.039,-.761,1,1,1,linen,6.18);
  for(const l of lanes){
   const z=-4.812-(l+1)*2.341,x=l*LANE;
   box(x,.017,z,1.756,.02,.114,cream,3.335);
   for(const a of signs)box(x+a*.836,.017,z+.456,.099,.021,.909,cream,3.335)
  }
  at(0,0,-1.707,0,0,0,()=>{
   box(6.359,.956,0,1.188,1.614,1.491,cement,6.08);
   box(6.369,4.898,0,.634,7.81,.724,ink,6.29);
   box(6.362,4.587,.377,.449,5.371,.132,0xc8512b,6.19);
   girder([6.356,4.316,0],[4.814,6.859,0],.334,.371,oxide,6.18);
   for(const j of signs)rod([6.354,8.632,.244*j],[-2.084,7.446,.294*j],.079,alloy,1,6,6.29);
   box(1.259,7.243,0,11.016,.534,.756,0xcb562c,6.19);
   box(1.112,7.316,.384,10.236,.106,.064,cream,1.86);
   box(0,6.256,0,4.799,1.872,.743,graphite,6.29);
   box(0,6.27,.361,4.574,1.681,.156,0x101b21,6.29);
   for(const a of signs){
    draw(startHoods,0,6.692+.39*a,.568,1,1,1,0x293339,6.29);
    box(a*3.174,6.36,0,1.692,1.212,.616,ink);
    for(let i=0;i<6;i++){
     const x=a*(2.562+.396*(i%2*2+floor(i/2)%2));
     box(x,6.75-floor(i/2)*.389,.33,.394,.387,.067,cream,6.18)
    }
   }
   for(let j=0;j<5;j++){
    const wait=step(-1.961+.237*j,-1.916+.237*j,t);
    for(const a of signs){
     const lit=a>0?wait*(1-go):go;
     const color=fade(a>0?0x461f21:0x18332e,a>0?red:green,lit);
     const x=(j-2)*.855,y=6.27+a*.391;
     rod([x,y,.422],[x,y,.57],.689,ink,.964,12,6.29);
     draw(sphere,x,y,.581,.546,.546,.181,color,lit>.01?3.94:6.33)
    }
   }
  });
  marshal(t)
 }

 // The station roof bears directly on the cornices of the concourse.
 // The four bays leave a continuous sight line to the first crossing.
 function archPoint(i,t,z){
  const a=(i/16-.5)*PI;
  return [(8.914+t)*sin(a),6.619+(4.816+t)*cos(a),z]
 }
 const arcadeKit=(()=>{
  const rib=[],panes=[];
  for(let i=0;i<16;i++){
   const p=(j,r,z)=>archPoint(i+j,r,z);
   for(const a of signs){
    const z=a*.143;
    const wall=[p(0,-.161,z),p(1,-.161,z),p(1,.163,z),p(0,.163,z)];
    quad(rib,...(a>0?wall:wall.reverse()));
    const t=.161*a;
    const skin=[p(0,t,.143),p(1,t,.143),p(1,t,-.143),p(0,t,-.143)];
    quad(rib,...(a>0?skin:skin.reverse()));
    const sheet=[p(0,a*.022,4.91),p(1,a*.022,4.91),p(1,a*.022,-4.91),p(0,a*.022,-4.91)];
    quad(panes,...(a>0?sheet:sheet.reverse()))
   }
  }
  return [mesh(rib),mesh(panes)]
 })();
 function stationVault(){
  const old=occlusion;
  for(let i=0;i<4;i++){
   occlusion=1-(1-old)*.431;
   draw(arcadeKit[1],0,0,10*i-5,1,1,1,0x528293,6.33);
   occlusion=old
  }
  for(let j=0;j<=4;j++)draw(arcadeKit[0],0,0,9.905*j-9.811,1,1,1,0x4c5960,6.29);
  for(let j=1;j<16;j++){
   const [x,y]=archPoint(j,-.021,0);
   box(x,y,10,.116,.136,39.964,graphite,6.29);
   if(j%4===0)box(x,y-.077,10,.117,.049,39.94,0xffd693,3.93)
  }
  mirrored(()=>{
   box(8.687,6.477,10,1.046,.377,39.945,0x28484d,6.18);
   box(8.164,6.479,10,.138,.126,39.918,0xffcd87,3.93)
  })
 }
 function photoFinish(t,s){
  // The boom tracks across the pit wall. Its yaw bearing is fixed and
  // the optical axis follows the actual lane, even at the outer kerbs.
  const yaw=1.118*step(-1.58,.238,t)-.608;
  const a=[-7.133,4.634,14.173],b=[a[0]+6.018*cos(yaw),6.861,a[2]-6.018*sin(yaw)];
  const bearing=point=>a.map((p,i)=>mix(p,b[i],point));
  cyl(a[0],.492,a[2],1.464,.641,graphite,.807,10,6.29);
  cyl(a[0],2.457,a[2],.958,3.511,orange,.741,10,6.18);
  cyl(a[0],4.342,a[2],1.087,.923,ink,.964,10,6.29);
  girder(bearing(-.091),bearing(.713),.551,.618,0xf19829,6.19);
  girder(bearing(.662),b,.393,.424,carbon,6.29);
  rod([a[0],3.226,a[2]],bearing(.337),.311,alloy,.819,8,6.29);
  const [x,y,z]=b;
  cyl(x,y-.357,z,.491,.89,ink,.921,8,6.29);
  const dx=runner.x-x,dz=s-D-z;
  const pitch=atan2(y-2.122,Math.hypot(dx,dz));
  // Slow the pan at nadir as the subject passes beneath the lens.
  const pan=mix(atan2(dx,max(.984,dz)),PI-atan2(dx,max(.984,-dz)),step(4.619,-4.619,dz));
  at(x,y-.907,z,pitch,pan,0,()=>{
   round(0,0,0,1.469,.981,1.126,.193,0x242830,6.29);
   for(const a of signs){
    box(.759*a,0,0,.136,.741,.78,0x9b5631,6.19);
    box(.834*a,.074,0,.043,.116,.637,0xf29248,1.88)
   }
   rod([0,0,.421],[0,0,.903],.869,0x3a4348,.931,12,6.29);
   rod([0,0,.894],[0,0,.961],.797,alloy,1,12,6.29);
   rod([0,0,.954],[0,0,.985],.679,0x184055,1,12,6.33);
   draw(pebble,0,0,.993,.428,.423,.081,0x39799e,6.33);
   box(-.523,.321,.562,.183,.113,.063,0xff261c,3.93)
  })
 }
 function pitCrew(t){
  const rising=step(-1.886,-.618,t);
  at(7.074,0,14.311,0,0,0,()=>{
   const h=.799+.639*rising;
   box(0,.277,0,1.816,.222,2.753,graphite,6.29);
   box(0,h,0,1.848,.176,2.799,oxide,6.18);
   for(const a of signs){
    const z=sqrt(2.391**2-(h-.408)**2)*.5;
    for(const j of signs)
     girder([a*.711,.362,j*z],[a*.711,h-.046,-j*z],.14,.173,j>0?alloy:yellow,6.29);
    box(.912*a,h,0,.037,.083,2.763,0xffc863,1.86)
   }
   at(0,h+.088,0,0,0,0,()=>spareKart(0xce3521))
  });
  box(7.918,4.461,14.318,.133,.064,7.793,0xffc474,3.92);
  onlooker(6.938,.178,16.159,4,'crew',.224);
  onlooker(6.483,.178,11.841,13,'crew',2.866);
  for(let j=0;j<3;j++)cyl(6.941,.316+.267*j,18.441,.674,.261,ink,.999,10,4.12)
 }
 function finishHall(t,s){
  stationVault();
  photoFinish(t,s);
  pitCrew(t);
  for(const a of signs){
   box(6.81*a,.182,14.617,2.381,.008,10.378,0xaeab9f,6.08);
   box(5.674*a,.191,14.617,.126,.011,10.356,0xf1bf54,1.84)
  }
 }

 // The upper line passes through two real station halls. The lower
 // concourse already occupies x=8..20 and supports the near ends.
 // Match its 6.30 m cornice and the express bogies' rail-head datum.
 const stationWindows=row(6,j=>[4.276*(j-2.5),9.897,3.161,3.771,1.841,.109]);
 const clockTicks=fittings(Array.from({length:12},(_,i)=>{
  const t=i*TAU/12;
  return [1.596*sin(t),1.596*cos(t),.092,.131,.132,.079]
 }));
 function stationTime(){
  const hand=TAU*time/33;
  rod([0,0,-.842],[0,0,0],4.016,graphite,1,24,6.29);
  rod([0,0,0],[0,0,.052],3.674,0xf7d39a,1,24,1.85);
  draw(clockTicks,0,0,0,1,1,1,carbon,6.29);
  for(const a of signs){
   const t=a>0?hand:hand/12+.823,r=a>0?1.441:.984;
   girder([0,0,.129+.041*a],[r*sin(t),r*cos(t),.129+.041*a],.126,.083,carbon,6.29)
  }
  rod([0,0,.114],[0,0,.284],.31,oxide,1,9,6.18)
 }
 function stationMouth(a){
  // A continuous shed masks the train's entry and exit. The track
  // sits behind the window band, above the open arches.
  const width=26.571,x=24.898;
  box(29.177,2.881,0,18.036,6.897,6.178,0x8b8276,6.09);
  for(let j=0;j<4;j++){
   const u=22.363+j*4.351;
   box(u,3.136,3.119,3.894,3.933,.119,0x3a4344,1.57);
   box(u,5.127,3.167,4.113,.238,.317,limestone,6.1)
  }
  box(x,6.758,0,width,1.001,6.341,0x938976,6.1);
  at(x,0,0,0,half,0,()=>draw(viaduct,0,10.432,0,2.087,1.861,width,limestone,6.1));
  for(const b of signs){
   box(x,9.927,2.638*b,width,5.711,1.098,0x95654e,6.18);
   box(x,10.914,2.097*b,width-.089,.173,.113,0xffbb63,3.93);
   box(11.56,9.691,2.644*b,.512,6.233,1.227,limestone,6.1);
   box(11.243,9.529,2.659*b,.154,5.494,.373,0x9b4934,6.18)
  }
  draw(stationWindows,x,0,.057,1,1,1,0x344758,1.57);
  box(x,8.633,3.224,width,.218,.358,limestone,6.1);
  box(x,12.968,0,width+.39,.431,6.788,limestone,6.1);
  box(x,13.312,0,width+.182,.319,6.216,0x324d4e,6.18);
  if(a>0){
   box(13.873,13.819,.028,4.77,4.417,6.171,0x77513c,6.18);
   box(13.871,15.982,.038,5.39,.391,6.663,limestone,6.1);
   box(13.881,16.419,.042,4.917,.488,6.268,0x305456,6.18);
   at(13.88,13.547,3.734,0,0,0,stationTime)
  }
 }
 function elevatedExpress(t){
  at(0,0,4.864,0,0,0,()=>{
   box(0,7.358,0,76.227,.432,3.929,0x414848,6.29);
   draw(expressSleepers,0,0,0,.928,1,1,0x644c3a,3.04);
   for(const a of signs){
    box(0,7.756,.799*a,76.25,.142,.136,alloy,6.58);
    box(0,7.518,1.88*a,23.692,.36,.196,cement,6.1);
    draw(expressBrace,0,0,a*1.662,1,1,1,oxide,6.18);
    box(0,6.286,a*1.668,14.493,.229,.324,oxide,6.18);
    box(0,7.162,a*1.668,14.598,.17,.319,oxide,6.18);
    box(0,6.179,a*1.713,12.565,.084,.117,0xffd080,3.93)
   }
   mirrored(a=>{
    box(7.193,3.147,0,1.277,6.112,3.472,0x978977,6.1);
    box(7.191,5.993,0,1.428,.411,3.861,limestone,6.1);
    box(7.19,3.213,1.832,.381,4.613,.27,0x9f442d,6.18);
    box(7.191,3.481,2.019,.127,3.487,.117,0xeeb267,3.93);
    box(9.469,6.779,0,5.126,.992,3.758,0x776c5e,6.1);
    for(const j of signs)
     girder([7.036,4.647,j*1.223],[5.361,6.278,j*1.223],.332,.673,0xb8afa3,6.1);
    stationMouth(a)
   });
   for(let j=-2;j<=2;j++){
    box(j*2.29,6.987,0,.138,.321,3.528,graphite,6.29);
    box(j*2.29,6.773,0,.127,.133,2.314,0xf7cca2,3.93)
   }
   const lead=26.784+t*19.671;
   for(let j=0;j<4;j++){
    const x=lead-j*9.129;
    if(abs(x)<29)expressCar(x,j===0,j===3,M[11]>-51)
   }
  });
  // The six embedded approach strips meet the six rails in Cliffside.
  for(const l of lanes)for(const a of signs){
   const x=l*LANE+.799*a;
   box(x,.012,1.443,.178,.026,2.889,graphite,6.29);
   box(x,.026,1.441,.094,.011,2.887,alloy,6.58)
  }
 }

 return function coastUrbanTransfer(id,t,s){
  if(id===8)skatePark(t)
  else if(id===4)racingStart(t)
  else if(id===6)finishHall(t,s)
  else if(id===7)elevatedExpress(t)
 }
})();
