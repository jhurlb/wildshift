// Verify the geometry that leaves the balloon, including the two riders,
// and the still-attached position when revisiting the frame before a snap.
run(`{
 for(runState.expedition of [false,true]){
  ready();play();
  const s=courseAt(0).edges[runState.expedition?7:1]+146;
  const h={s,id:1,l:-1,variant:2,type:0,chapter:runState.expedition?7:undefined};
  D=s;time=elapsed=timeAt(s);speed=speedAt(s);trackY=height(D);
  entities.hazards=[h];entities.tokens=[];runner.x=-LANE;runner.shield=true;detect();
  const q=line.impacts[0];
  function balloonFrame(t){
   elapsed=time=q.at+t;D=positionAt(time);trackY=height(D);
   buildingBay=new Map();
   try{
    balloonDeflection(q,t);
    const faces=buildingBay.get(guestFace),silk=buildingBay.get(gores[0]).u;
    if(faces.i!==2*guestFace.stride)throw Error('Missing balloon passengers');
    return [silk[7],faces.u[7],faces.u[7+guestFace.stride]]
   }finally{buildingBay=null}
  }
  const joined=balloonFrame(.038),top=balloonFrame(.151),fall=balloonFrame(.469);
  if(fall[0]-top[0]<4||fall[1]>top[1]-1.5||fall[2]>top[2]-1.5||
     joined.some((v,i)=>v!==balloonFrame(.038)[i]))throw Error('Balloon separation or rewind')
 }
 runState.expedition=false;ready()
}`)
console.log('Verified both balloon rigs separate, carry their passengers down and reassemble on rewind.')

// On the open causeway the whole car rolls above its wheels. Inside
// Low Station the cab separates and the middle of the track opens up.
run(`{
 for(const site of [0,1,2]){
  runState.expedition=false;ready();play();
  const f=line.forks.get(0),s=[92,f.from+43,f.to-5.5][site],covered=site>0;
  f.choice=covered?1:-1;
  D=s;time=elapsed=timeAt(D);speed=speedAt(D);trackY=height(D);
  entities.hazards=[];entities.tokens=[];spawnHazard(s,0,0,0,vermilion);runner.shield=true;
  detect();
  const q=line.impacts[0];
  if(q.burst!==covered||!q.parts[carriage.cab].some(p=>p.mesh===cabGlass)||
     q.parts.length!==carriage.axle+8||q.parts.slice(-8).some(g=>g.length<4))
   throw Error('Carriage partition or headroom');
  // At the lip of the exit the rear wheels are already on level steel.
  // Compare all eight hubs before and after detaching the wheelsets.
  function hubs(draw){
   buildingBay=new Map();
   try{
    draw();
    const wheel=tubeGeom(16),{u,i}=buildingBay.get(wheel),out=[];
    for(let j=0;j<i;j+=wheel.stride)if(abs(abs(u[j+1])-.206)<.001){
     const at=D-u[j+11],a=10*floor(at/10),grade=(height(a+10)-height(a))*.1;
     const gap=(u[j+7]+trackY-height(a)-grade*(at-a))/Math.hypot(1,grade);
     if(abs(gap-.613)>.004)throw Error('Wheel lifted off the steel at '+at);
     out.push([u[j+3],u[j+7],at])
    }
    if(out.length!==8)throw Error('Missing wheelset');
    return out.sort((a,b)=>a[0]-b[0]||a[2]-b[2]).flat()
   }finally{buildingBay=null}
  }
  const attached=hubs(()=>hazard(q.h)),loose=hubs(()=>drawDeflections());
  if(attached.some((v,i)=>abs(v-loose[i])>.001))throw Error('Wheel jumped on Aura contact');
  function inspect(t){
   elapsed=time=q.at+t;D=positionAt(time);trackY=height(D);weather(D);
   const p=posture(D);camera(p);
   const fov=cam.fov;
   camera(p);if(fov!==cam.fov)throw Error('Accumulating hit camera');
   buildingBay=new Map();
   try{
    drawDeflections();
    const cap=buildingBay.get(cabRoof)?.u;
    return {x:cap?.[3],y:cap?.[7],power:railHeat.power,fov}
   }finally{buildingBay=null}
  }
  const intact=inspect(0),hot=inspect(.085),later=inspect(.282),end=inspect(1.201);
  if(intact.power||hot.power<.5||hot.fov<=intact.fov||end.power||end.y!==undefined)
   throw Error('Impact lighting or timing');
  if(covered?abs(later.x)<1.83:later.y<2.45)throw Error('Cab did not leave track');
  if(inspect(.282).y!==later.y)throw Error('Carriage rewind')
 }
 ready()
}`)
console.log('Verified carriage headroom, eight wheel sets, cab launch, track lighting and camera recovery.')

// Check the optics on both shores. The channel is continuous even at
// changes in slope. A passive school never inherits the hazard light.
run(`{
 ready();play();const {dive,bore}=courseAt(D);
 const datum=height(dive-5);
 for(let i=0;i<=100;i++){
  const s=mix(dive-5,bore,i/100);
  if(height(s)>datum+.0001||abs(tilt(s))>.244)throw Error('Reef grade '+s)
 }
 if(abs(height(bore)-datum)>.001||datum-height((bore+dive)*.5)<11)throw Error('Reef basin');
 // Sample from each waterline toward the bed at 60 Hz. A fixed-length
 // chute can have a gentle grade yet traverse eight metres in a blink.
 for(let lap=0,c=courseAt(0);lap<3;lap++,c=courseAt(c.finish+1)){
  const level=height(c.dive-5);
  if(abs(height(c.bore)-level)>.001)throw Error('Shifted estuary datum');
  for(const edge of [c.dive,c.bore]){
   const t=timeAt(edge),direction=edge===c.dive?1:-1;
   let prior=level-height(edge),crossing=0;
   for(let frame=1;frame<=60;frame++){
    const depth=level-height(positionAt(t+direction*frame/60));
    if(depth<prior-.0001||depth-prior>.38)throw Error('Abrupt reef grade on lap '+lap+' at '+edge);
    if(depth>2&&depth<6)crossing++;
    prior=depth
   }
   if(crossing<10||abs(prior-8)>.001)throw Error('Short reef passage on lap '+lap+' at '+edge)
  }
 }
 D=dive+250;speed=speedAt(D);elapsed=time=timeAt(D);trackY=height(D);extend();weather(D);
 const original=draw;
 let marked=0,other=0;
 draw=(o,x,y,z,w,h,d,c,g=0)=>{if(animalPass===16)marked++;else other++};
 try{
  for(let type=0;type<3;type++){
   const old=marked;
   newHazard({id:5,s:D+20,type,variant:type},D+20);
   if(marked===old||animalPass||other)throw Error('Unlit or leaking obstacle')
  }
  const n=marked;reefFish(.6,0x88bbaa);
  if(!other||marked!==n)throw Error('School and lane material mismatch')
 }finally{draw=original}
 for(let j=0;j<3;j++){
  frame(1/60);tick(1/60)
 }
 if(entities.jets.some(v=>v.length!==3||!v.every(q=>Number.isFinite(q.s+q.y+q.x))))throw Error('Scooter wash not attached');
 if(entities.jets[1][0].x-entities.jets[0][0].x<.98)throw Error('Scooter jet alignment');
 ready();
 if(entities.jets.some(v=>v.length))throw Error('Old wake on retry')
}`)
console.log('Tidal Gardens waterline, lane animal contrast flags, scooter nozzles and trail reset passed.')

// Check the visible model, since some Frontier rides share controls
// with a different vehicle on Coast.
run(`{
 runState.expedition=true;ready();
 for(const i of [1,7,10,11]){
  const sec=section(courseAt(0).edges[frontierOrder.indexOf(i)]);
  entities.hazards=[];entities.tokens=[];generate(sec);
  const subjects=entities.hazards.filter(h=>h.type===(i===7?1:0));
  if(!subjects.length)throw Error('No Frontier fixture '+i);
  for(const h of subjects){
   if(i===10&&(h.drive||signalFor(h)||obstacleDepth(h)!==1.12||obstacleS(h,h.s-10)!==h.s))throw Error('Mobile ice');
   if(i===11&&(h.drive||signalFor(h)||obstacleDepth(h)!==4.08))throw Error('Rain Steps parking');
   if(i===1&&(!h.drive||signalFor(h)!=='horn'||obstacleDepth(h)!==4.08))throw Error('Azure traffic');
   if(i===7&&signalFor(h)!=='raptor')throw Error('Canyon hawk')
  }
 }
 runState.expedition=false;ready()
}`)
console.log('Verified fixed fjord ice, Rain Steps bumpers, Azure traffic and the canyon hawk.')

