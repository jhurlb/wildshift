'use strict';
// Integrate from the speed at impact. A rewind can visit the same
// loose wheel at arbitrary points along its bounce.
function trafficDeflection(q,t){
 const {h,kind,side:a}=q;
 const pass=layer,mask=occlusion,subject=laneSubject;
 const v=max(startSpeed,speed-acceleration*t),s=obstacleS(h);
 // Contact cuts an active boost. When a reserve is fired immediately
 // afterwards, transfer most of its extra travel to airborne objects.
 const carry=.93*max(0,D-q.d-t*(v+.5*acceleration*t));
 const id=h.racer??h.variant??0;
 const lane=h.l,drift=lane?.32:2.16;
 // Leave the next street row clear, even on a banked boost. At low
 // speeds the original arc of the hat and loose papers ends first.
 const incident=kind==='fire'||kind==='stop';
 const clear=incident?step(.561,.65,(D-q.d)/max(148,v)):0;
 if(clear===1)return;
 const surge=u=>1-exp(-7.1*u);
 const arc=u=>max(0,4*u*(1-u));
 // A brief lead puts the performance in front of the rider. The
 // vehicles run out of momentum sooner than their loose fittings.
 const rail=kind==='tram',engine=kind==='engine',bus=kind==='bus';
 const lead=rail?36.1:engine||bus?29.7:21.6;
 const flight=u=>u*(v+lead-29*u)+max(0,q.d-q.nose)*surge(2*u);
 const sprung=u=>1.982*(1-exp(-13*u))*(1-.031*sin(23*u));
 const trigger=step(.014,.139,t)*step(.667,.431,t);
 function visible(f,draw,cut=0){
  if(f>=1)return;
  laneSubject=cut?4+2*(1+lane):0;
  occlusion=cut?max(.008,cut,f):f;
  layer=occlusion?2:pass;
  draw();
  layer=pass;occlusion=mask;laneSubject=subject
 }
 // The same pivot serves the whole body and any part that breaks free
 // from it. Use the pivot at the instant the clip opens for the latter.
 function pivot(body,u,draw){
  const g=arc(u),e=surge(u);
  if(body==='tram')return at(0,sprung(u),0,0,0,0,draw);
  if(!body)return draw();
  let x=a*drift*e,y=3.01*g,pitch=-.217*g,yaw=.053*a*g,roll=-a*TAU*step(.09,.82,u);
  let cy=.764,cz=-2.03;
  if(body==='kart'){
   cy=.677;cz=-.03;y=2.73*g;
   yaw=-a*TAU*step(.03,.765,u);pitch=.317*g;
   roll=a*.496*sin(8.89*u)*g
  }else if(body==='bus'||body==='engine'){
   cy=1.496;cz=bus?-3.92:-3.76;
   x=a*(lane?.036:1.922)*e;
   y=(bus?2.162:2.085)*arc(1.184*u);
   roll=-a*(bus?1.58*step(.16,.535,u):.359*sin(8.7*u)*g);
   pitch=-.041*g;yaw=.021*a*g
  }else if(body==='patrol'){
   // The cruiser banks on its side behind the tumbling getaway car.
   cz-=cityCab(h);x=lane?-.194*a*e:-1.97*a*e;
   pitch=-.31*g;roll=a*1.09*g;y=2.47*g
  }
  at(x,cy+y,cz,pitch,yaw,roll,()=>at(0,-cy,-cz,0,0,0,draw))
 }
 function launch(body,draw){
  const fade=rail?step(.336,.583,t):step(.485,.684,t);
  const opening=.438*step(.42,1.16,q.d-q.nose)*step(.227,.133,t);
  visible(fade,()=>impactLocal(q,flight(t)+carry,()=>pivot(body,t,draw)),opening)
 }
 // Detach in the original vehicle frame, then fly in course space.
 // The road grade is sampled again at the part's own current station.
 function loose(body,delay,x,y,z,dx,dy,dz,rx,ry,rz,draw,end=.83){
  const f=max(clear,step(end-.207,end,t));
  if(t<delay||f>=1)return;
  const u=t-delay;
  const station=(body?flight(delay):0)+u*(v+dz-21*u);
  visible(f,()=>impactLocal(q,station+carry,()=>at(dx,dy,0,0,0,0,()=>{
   pivot(body,delay,()=>at(x,y,z,rx,ry,rz,draw))
  })))
 }
 function cap(body,delay,x,y,z,colour){
  const u=t-delay;
  const rise=u*(body?7.54-9.86*u:10.634-12.392*u);
  loose(body,delay,x,y,z,(body?2.711:-2.893)*a*surge(u),rise,body?13.8:24.06,
   8.8*u,4*u,11*a*u,()=>{
   at(0,0,0,0,0,0,()=>{
    cyl(0,0,0,.429,.032,colour,1,16,3.62);
    cyl(0,.059,0,.301,.122,colour,.81,14,3.62);
    cyl(0,.026,0,.309,.033,0x613426,.987,14,3.61)
   },body?.831:1)
  },.935)
 }
 function cone(x,z,r,delay){
  const u=t-delay,b=Math.sign(x);
  const h=u*(11.139-13.73*u);
  if(u<0)return impactLocal(q,0,()=>at(x,0,z,0,0,0,()=>trafficPylon(0,0,r),lane,1,1));
  if(h<0)return;
  const dx=b*(lane===b?.106:.718)*surge(u);
  const throwSpeed=kind==='stop'?7.86:z<0?16.53:13.47;
  loose(null,delay,x,.318,z,dx,h,throwSpeed+x,11.74*u,u*5.1,-b*9.17*u,()=>{
   at(0,-.318,0,0,0,0,()=>trafficPylon(0,0,r),kind==='fire'?lane:1,1,1);
   // For a moment the cones themselves become spinning sprinklers.
   if(kind==='fire'&&u>.038&&u<.681){
    const size=step(.038,.141,u)*step(.681,.414,u),tip=.013+.624*r-.318;
    for(let j=-1;j<=1;j++){
     const p=23*u+j+b;
     rod([0,tip,0],[size*j*.153,tip+size*(.473+.145*sin(p)),size*.134*cos(p)],
      size*.074,j?0xb3e4fb:linen,.337,6,1.807)
    }
   }
  },.806)
 }
 if(kind==='kart'){
  const turn=clamp(roadBend(s)*32+.087*cos(s*.052+2.63*(h.racer??0)),-.4,.4);
  launch(kind,()=>goKart(h.color,turn,false,s,id,trigger,t>=.08?a:0));
  // The outside tyre bounces straight past its driver and keeps racing.
  const u=t-.08;
  if(u>=0){
   const b=u-.42,c=b-.268;
   const jump=b<0?u*(31*(-b)-.757/.42):
    c<0?27.1*b*(-c)-.757:18.11*c*(.202-c)-.757;
   loose(kind,.08,a*.688,.247,.671,a*surge(u)*(lane?.838:2.006),
    jump,16.8,-27*u,.149*sin(17*u),-.346*a*sin(14*u),
    ()=>goKart.looseWheel(id,a,s-3.88*u),.921)
  }
  return
 }
 if(kind==='car'||kind==='bus'){
  launch(kind,()=>traffic(h.color,bus,h.s-s,headlamps(h),t));
  if(bus){
   // All three ventilation grilles come unclipped in a short ripple.
   for(let j=-1;j<=1;j++){
    const delay=.14-.06*j,u=t-delay,b=j||-a;
    loose(kind,delay,0,3.094,-4.6+j*1.224,(j*1.753-.514*a)*surge(u),
     (.447+.104*j)*surge(3.15*u)-4.325*u*u,12.78-2.19*j,7.73*b*u,14.19*u,j*9.651*u,()=>roofFan(1))
   }
  }else for(const b of signs){
   const delay=b<0?.06:.12,u=t-delay;
   loose(kind,delay,b*1.103,.345,-.751,b*surge(u)*(lane===b?.314:1.227),
    u*(10.66-13.52*u),19.8+2.1*b,16.4*u,b*u*8.32,-b*u*11.05,()=>{
     rod([0,0,0],[.042*b,0,0],.373,0x9aa5b0,1,16,6.52);
     rod([.042*b,0,0],[.071*b,0,0],.178,graphite,1,12,4.12);
     for(let j=0;j<5;j++){
      const w=j*TAU/5;
      rod([.043*b,.079*sin(w),.079*cos(w)],[.045*b,.157*sin(w),.157*cos(w)],.026,ink,1,5)
     }
    },.899)
  }
  return
 }
 if(kind==='tram'){
  const lift=sprung(t);
  launch(kind,()=>impactModel(q,{...h,rebound:true,buck:lift,startle:trigger,lostCap:t>=.043,offRoute:t>.099}));
  cap(kind,.043,-.438,2.302,-.568,navy);
  // The diamond folds down as the body bucks up. Copper flashes at the
  // contact shoe and where each wheel meets the rail.
  for(const delay of [0,.042,.099,.173]){
   const age=t-delay;
   if(age<=0||age>.2)continue;
   visible(step(.066,.2,age),()=>impactLocal(q,flight(delay),()=>{
    for(const b of signs)for(let j=0;j<3;j++){
     const x=j?b*(.799+age*(1+j)):b*.251;
     const y=j?.034+age*(6+j-18*age):5.65-5.279*age;
     const z=(j?-1.336:-5.224)+age*(2.9+j);
     rod([x,y,z],[x+b*.191,y+(j?.11:-.18),z-.19],.031,j?0xffbc4c:0x97f8ff,.16,5,8.046)
    }
   }))
  }
  return
 }
 if(kind==='pursuit'){
  launch('car',()=>impactModel(q,{...h,rebound:true,leadOnly:true}));
  launch('patrol',()=>impactModel(q,{...h,rebound:true,patrolOnly:true,lostLight:t>=.1}));
  const u=t-.1;
  loose('patrol',.1,-.161*sin(h.s+(time-u)*1.57),1.54,-cityCab(h)-2.147,
   -a*1.76*surge(u),u*(9.36-13.52*u),10.54,4.3*u,-a*11.64*u,9.18*u,
   ()=>cityResponse.roofLight(0,0,0,1.436,true,h.s),.927);
  return
 }
 if(kind==='engine'){
  launch(kind,()=>impactModel(q,{...h,rebound:true,spill:t}));
  for(const b of signs){
   const delay=b<0?.04:.11,u=t-delay;
   loose(kind,delay,b*.707,3.019,-4.923,b*(lane===b?.456:1.319)*surge(u),
    u*(9.172-13.99*u),17+2.79*b,.174*sin(9*u),b*.072*sin(8.7*u),9.314*u*b,
    cityResponse.ladder,.854)
  }
  return
 }
 // Parked incidents. The officer, hose operator and burning windows
 // stay at their address while the vehicles spring out of the lane.
 const fire=kind==='fire',delay=min(.081,3.252/(v+18.2));
 const passed=D-q.nose,reach=fire?6.33:8.23;
 if(passed<cam.z+reach){
  const startle=step(0,3.354,D-q.d);
  const model={...h,scattered:true,spurt:startle,startle,lostCap:t>=delay,lostPad:t>=delay};
  visible(step(cam.z+reach-2,cam.z+reach,passed),()=>impactLocal(q,0,()=>impactModel(q,model)))
 }
 const advance=t*(v+17.9-21*t)+carry+max(0,q.d-q.nose)*surge(2*t);
 const opening=.467*step(.37,1.36,q.d-q.nose)*step(.191,.081,t);
 function hop(distance,z,rise,pitch,bank,shift,draw){
  visible(max(clear,step(.439,.591,t)),()=>impactLocal(q,distance,()=>{
   const y=fire?1.55:.782;
   at(lane*shift,y+rise,z,pitch,0,lane*bank,()=>at(0,-y,-z,0,0,0,draw))
  }),opening)
 }
 if(!fire){
  // The first bumper sends a jolt up the queue. The second car
  // rolls away before its tail kicks up and its nose goes vertical.
  const u=max(0,t-.084),g=arc(1.36*t),e=arc(1.32*u);
  const kick=s=>step(0,.123,s)*step(.364,.121,s);
  // Wait for both rear bumpers to clear the officer and the vehicles
  // beside them before fanning out across the road.
  const outside=.552*step(.098,.291,t)*step(8.39,12.6,advance);
  hop(advance,-2.09,2.393*g+.31*kick(t),.74*kick(t)-.416*step(.198,.533,t),
   .171*g*sin(12*t),-.074*surge(4*t)+outside,()=>cityResponse.parked(h,1,true));
  const surgeAhead=advance-.541*(1-exp(-advance/.541))+5.77*step(.014,.44,t);
  const across=3.586*step(.024,.206,t)*step(5.598,8.591,surgeAhead);
  hop(surgeAhead,-7.516,2.51*e,-.56*kick(u)+1.427*step(.159,.492,u),
   -.172*e,.047*surge(t)-across,()=>cityResponse.parked(h,1,false));
  cone(lane*.741,.177,.927,0);
  cone(-lane*.936,.177,.945,0);
  cap(null,delay,1.623*lane,1.695,-7.682,0x13263d);
  if(t<delay)return;
  for(let j=0;j<12;j++){
   const u=t-delay,n=mod(j*.618,1),b=j%2?1:-1,w=sin(9.54*u+j);
   loose(null,delay,1.004*lane,1.118+.016*j,-7.761,(.46+2.51*n)*b*surge(u)*(lane===b?.221:1),
    u*(8.16+4.87*n-12.916*u)+.237*w*surge(u),18.18+3.68*n,
    -.57+2.24*u+1.691*w*surge(u),5.271*b*u,j*.49*u,()=>{
     box(0,0,0,.171,.246,.012,0xfff4d9,4.34);
     for(const a of signs){
      box(0,.071,.007*a,.145,.034,.004,0xe9462c,4.02);
      for(let row=0;row<3;row++)box(.007,-.062+.031*row,.007*a,.119,.008,.004,0x264059,4.14)
     }
    },.758+.135*n)
  }
 }else{
  // The rear springs kick as the line pulls free of the nozzle.
  const kick=step(0,.123,t)*step(.411,.128,t),g=arc(1.44*t);
  hop(advance,-6.035,1.62*g+.34*kick+.294*step(.401,.537,t),-.263*kick+.127*step(.196,.512,t),
   .138*sin(14.19*t)*g,-.097*surge(t),()=>{
    cityResponse.tender(h,s,1);
    at(0,0,0,0,0,0,()=>cityResponse.supply(h,t,advance),lane,1,1)
   });
  cone(-.921*lane,.147,1,0);cone(.309*lane,.147,1,0);
  cone(-1.064*lane,-1.361,.978,min(.013,.31/v));
  if(t<.015||t>.711)return;
  // Water spun off by the inverted cones catches the street lights.
  visible(max(clear,step(.421,.711,t)),()=>impactLocal(q,t*(v+16.31-21*t)+carry,()=>{
   for(let j=0;j<33;j++){
    const b=j%2?1:-1,u=mod(j*.618,1),z=sin(j*17.08);
    const y=.278+t*(7.91+4.238*u-13.72*t);
    if(y<.04)continue;
    const x=b*(.37+.341*u+t*(.617+.71*u)),size=.034+.042*u;
    rod([x,y,z],[x+.166*b,y+.285-.376*t,z-.134],size,j%4?0xc0e9f9:linen,.316,5,1.807)
   }
  }))
 }
}
