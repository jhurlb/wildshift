// Reconstruct absolute cloud centres, sizes and density seeds from
// submissions shared by two cameras on the same descent.
const banks=run(`(()=>{
 const original=draw,saved=[D,trackY,time,geomDetail,seed,layer,occlusion];
 const {cliff,summit}=courseAt(0);
 function clouds(start,advance,tier){
  D=start+advance;time=timeAt(D);trackY=height(D);geomDetail=tier;weather(D);
  const cells=[];
  draw=(o,x,y,z,w,h,d,key,g)=>{
   if(o!==cloudCell)return;
   if(g!==1.33)throw Error("Camera-relative bank in flight at "+D);
   const [u,v,t]=pointInFrame(M,[x,y,z]),station=D-t;
   if(station>=start&&station<=start+135)
    cells.push([u,v+trackY,station,w,h,d,key].map(value=>Math.round(value*1e5)))
  };
  distanceScenery();
  return cells
 }
 try{
  return [cliff+101,cliff+320,summit-212,summit-49].map(start=>
   [clouds(start,0,1),clouds(start,40,.12)])
 }finally{
  draw=original;
  [D,trackY,time,geomDetail,seed,layer,occlusion]=saved;weather(D)
 }
})()`)
for(const [i,[a,b]] of banks.entries()){
 assert.deepEqual(a,b,'Clouds drift or change shape during descent')
 if(i<3)assert(a.length>=3,'Cloud banks missing')
}
console.log('Verified fixed cloud positions, dimensions and seeds across flight, turns and approach on both tiers.')

// Recover the physical camera anchor for both tours. Boosting changes
// when we arrive at a bend, never its location or its tangent.
run(`{
 const old=[D,speed,time,elapsed,trackY,runState.expedition,quality,draw,layer,occlusion,seed,uniform],camera={...cam};
 try{
  time=elapsed=119;quality=3;
  const u={};uniform=(n,v)=>{u[n]=v};
  for(const tour of [false,true]){
   runState.expedition=tour;
   const edges=courseAt(0).edges;
   for(let j=0;j<edges.length-1;j++)for(let k=0;k<9;k++){
    D=mix(edges[j],edges[j+1],(k+.37)/9);
    speed=speedAt(D)*1.3;trackY=height(D);weather(D);
    Object.assign(cam,{x:sin(k)*2.8,z:5+cos(k)});
    const r=roadFrame(D),dx=(roadFrame(D+.001).x-roadFrame(D-.001).x)/.002;
    const basis=viewBounds().basis;
    bindProjection(basis);bindAtmosphere(basis);
    const [x,c,s]=u.heading,[ox,oz]=u.airOrigin;
    const error=Math.max(abs(c*c+s*s-1),abs(dx+s/c),abs(x-r.x),
     abs(ox-x-c*cam.x-s*cam.z),abs(oz+D-c*cam.z+s*cam.x));
    if(!(error<1e-7))throw Error('Camera or sky left the course tangent at '+D)
   }
  }
  runState.expedition=false;
  function shell(s,x,y,z){
   D=s;speed=speedAt(D);trackY=height(D);Object.assign(cam,{x,y,z});weather(D);
   const cells=[];
   draw=(o,x,y,z,w,h,d,key,g)=>{
    if(g< -1.38||g===1.37)cells.push([...pointInFrame(M,[x,y,z]),w,h,d,key,g])
   };
   distanceScenery();return cells
  }
  // Stay in the same rain band. Crossing the storm edge legitimately
  // changes the moon and star colours even with time held still.
  const {lake,dive}=courseAt(0);
  const a=shell(mix(lake,dive,.418),-2.4,5.1,4.2),b=shell(mix(lake,dive,.508),2.4,2.9,7.1);
  if(!a.some(p=>p.at(-1)===1.37)||!a.some(p=>p.at(-1)===-1.45)||
     JSON.stringify(a)!==JSON.stringify(b))throw Error('Horizon moved with camera')
  // Cross the North Pass snow line at about two metres per frame.
  // Check both the submitted curtain and the strength used on the ice.
  runState.expedition=true;
  const north=courseAt(0).summit;
  let arc=0;
  draw=o=>{if(o===polarLights)arc=u.aurora};
  for(let d=north-320;d<=north;d+=2){
   const prev=arc;
   arc=0;D=d;speed=speedAt(d);trackY=height(d);weather(d);
   bindAtmosphere(viewBounds().basis);heavens();
   if(!(abs(arc-prev)<.04))throw Error('Aurora popped on the North Pass approach at '+d)
  }
  if(!(arc>.5))throw Error('Aurora missing over North Pass')

 }finally{
  [D,speed,time,elapsed,trackY,runState.expedition,quality,draw,layer,occlusion,seed,uniform]=old;
  Object.assign(cam,camera);weather(D)
 }
}`)
console.log('Checked the sky, light rays and camera tangent through 22 rides and a frozen moonlit turn.')


// Compare the centreline, its tangent and the steering cue on both tours.
// A boost changes arrival time. Its speed cannot change a turn itself.
run(`{
 const state=[runState.expedition,D,speed];
 try{
  for(runState.expedition of [false,true]){
   let base=0;
   for(let lap=0;lap<4;lap++){
    const c=courseAt(base);
    base=c.finish;
    for(let i=0;i<c.edges.length-1;i++)for(let j=0;j<19;j++){
     D=mix(c.edges[i],c.edges[i+1],(j+.188)/19);
     speed=speedAt(D);
     const u=roadFrame(D),bend=roadBend(D);
     const dx=(roadFrame(D+.01).x-roadFrame(D-.01).x)/.02;
     const dd=(roadFrame(D+.1).x+roadFrame(D-.1).x-2*u.x)*100;
     const next=roadFrame(D+speed*(1+boostGain)/60);
     const change=abs(atan2(u.s,u.c)-atan2(next.s,next.c));
     speed*=.79;
     if(!(abs(dx+u.s/u.c)<1e-6&&abs(dd-bend)<.000002&&bend===roadBend(D)&&change<.017))
      throw Error('Unstable turn at '+D)
    }
   }
  }
 }finally{[runState.expedition,D,speed]=state}
}`)
console.log('Matched road position, steering and camera turns through four laps of each tour.')

// At speed the far side of a raised road can hide both occupied lanes.
// Trace the camera's line of sight to bumper height on the actual rows.
run(`{
 for(const far of [false,true]){
  runState.expedition=far;ready();play();
  for(let lap=0,c=courseAt(0);lap<3;lap++,c=courseAt(c.finish+1)){
   const sec=section(c.edges.at(-2));
   entities.hazards=[];entities.tokens=[];generate(sec);
   const f=line.forks.get(sec.start);f.choice=1;
   line.surge=line.thrust=1;
   for(const h of entities.hazards){
    if(h.s<f.from||h.s>f.to+speedAt(f.to))continue;
    elapsed=time=timeAt(h.s)-.65*(1+boostGain);
    D=positionAt(time);speed=speedAt(D);weather(D);camera(posture(D));
    const nose=obstacleS(h),at=D-cam.z,eye=height(D)+cam.y;
    const slope=(height(nose)+.35-eye)/(nose-at);
    for(let s=D+2.5;s<nose;s+=2.5)
     if(!(eye+(s-at)*slope>height(s)+.03))throw Error('Blind crest in '+f.title+' at '+h.s)
   }
  }
 }
 runState.expedition=false;ready()
}`)
console.log('Checked boosted sightlines on Sky Walk and Upper Deck through three laps.')

// At the apex of a gate jump, trace the next lane's warning lights
// over the skater's hair using the actual head transform.
run(`{
 const original=head,state=[runState.expedition,W,H];
 try{
  W=1600;H=900;
  for(runState.expedition of [false,true]){
   ready();play();line.thrust=1;
   const c=courseAt(courseAt(0).finish),i=runState.expedition?frontierOrder.indexOf(10):order.indexOf(7);
   D=mix(c.edges[i],c.edges[i+1],.55);time=elapsed=timeAt(D);speed=speedAt(D);
   runner.age=runner.jump=1;runner.airTime=.34;
   const pose=posture(D);trackY=height(D);weather(D);camera(pose);
   let clear;
   head=()=>{
    const span=cam.z+.65*speed*(1+boostGain);
    clear=cam.y-(cam.y-.35)*(cam.z-M[11])/span>M[7]+.22
   };
   avatar(runner,pose);
   if(!clear)throw Error('Skater hides the next lane at '+D)
  }
 }finally{head=original;[runState.expedition,W,H]=state;ready()}
}`)
console.log('Checked the view over both skaters at the apex of a late boosted jump.')

