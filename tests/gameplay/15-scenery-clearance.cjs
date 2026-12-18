// The same water mesh must cast and receive its wave shadow. Leaving the
// first pass at the default waterline casts a box over the entire trough.
run(`{
 ready();play();quality=3;geomDetail=detail=1;
 const set=uniform;
 for(const edge of [courseAt(0).bore+54,courseAt(0).beach-43]){
  D=edge;time=elapsed=timeAt(D);speed=speedAt(D);extend();
  const seen=new Map();
  uniform=(key,v)=>{
   if(key==='boreBounds')seen.set(used,v);
   set(key,v)
  };
  frame(1/60);
  const a=seen.get(depthShader),b=seen.get(mainShader);
  if(!a||!b||a.some((x,i)=>x!==b[i])||a[0]!==D-courseAt(D).bore||a[1]!==courseAt(D).beach-D)
   throw Error('Wave and shadow disagree at '+D)
 }
 uniform=set;ready()
}`)
console.log('Checked that the bore and its shadow share a waterline at the reef and the beach.')

// Measure the actual crossing consist against the 7.827 m rail head.
// Covered cars enter at a fixed separation and stay above the girders.
run(`(buffers=>{
 let cars=0,prior,lowest=Infinity,head=0,tail=0;
 const coach=expressCar,emit=draw;
 expressCar=(x,first,last,near)=>{
  if(!Number.isFinite(x)||abs(x)>=29||prior!==undefined&&abs(prior-x-9.129)>1e-6)
   throw Error('Express spacing at '+D);
  prior=x;head+=+first;tail+=+last;
  draw=(o,x,y,z,w,h,d,...args)=>{
   const vertices=buffers.get(o.vertices),v=pointInFrame(M,[x,y,z])[1];
   if(max(abs(w),abs(h),abs(d))>11)throw Error('Oversized express part at '+D);
   for(let i=0;i<vertices.length;i+=6){
    const yWorld=v+M[4]*w*vertices[i]+M[5]*h*vertices[i+1]+M[6]*d*vertices[i+2];
    if(!(yWorld>=7.826))throw Error('Train cuts into bridge at '+D);
    lowest=min(lowest,yWorld)
   }
   return emit(o,x,y,z,w,h,d,...args)
  };
  coach(x,first,last,near);cars++;draw=emit
 };
 for(let delta of [-85,-57,-22,-8,0,14,36]){
  prior=undefined;D=courseAt(0).finish+delta;speed=speedAt(D);trackY=height(D);
  crossings();
  for(const shape of items)shape.i=0
 }
 if(cars<16||!head||!tail||lowest>7.846)throw Error('Missing or floating elevated train '+cars+' '+lowest);
 expressCar=coach
})`)(meshBuffers)
console.log('Verified elevated train clearance across the return to the tracks.')

// A low tip used to reach the snowboarder's outer lane in Cedar Bowl.
// Inspect the rotated branches above the actual grade, including snow.
run(`(buffers=>{
 const emit=draw,trees=new Set(trailFirs.flatMap(t=>[...t.green,...t.white]));
 runState.expedition=false;ready();play();
 const first=courseAt(0).summit;
 D=first;extend();
 const f=line.forks.get(first);f.choice=1;
 let count=0;
 try{
  draw=(o,x,y,z,w,h,d)=>{
   if(!trees.has(o))return;
   if(abs(M[5]-1)>1e-6)throw Error('Fir leaning with the piste');
   const v=buffers.get(o.vertices);
   for(let i=0;i<v.length;i+=6){
    const X=M[3]+M[0]*(x+w*v[i])+M[2]*(z+d*v[i+2]);
    if(!(abs(X)>5.7))throw Error('Bough inside the Cedar Bowl markers at '+D)
   }
   count++
  };
  for(let s=first+5;s<f.to;s+=10)if(stageAt(s)){
   D=s;trackY=height(s);seed=(s+202)*45871;
   here(s,()=>sideRoute(s,section(s)))
  }
  if(count<100)throw Error('Missing Cedar Bowl forest')
 }finally{draw=emit;ready()}
})`)(meshBuffers)
console.log('Checked the snow-laden boughs over both edges of Cedar Bowl.')

// Long, irregular spurs need actual vertex clearance at the reservoir.
// A bounds check on the instance origins misses their tallest points.
run(`(buffers=>{
 const emit=draw;
 runState.expedition=false;ready();play();
 D=courseAt(0).cliff;time=elapsed=timeAt(D);speed=speedAt(D);trackY=height(D);
 let tested=0;
 draw=(shape,x,y,z,w,h,d,c,g)=>{
  if(g>=8||g===1.805)return;
  const vertices=buffers.get(shape.vertices);
  for(let i=0;i<vertices.length;i+=6){
   const [u,t,b]=pointInFrame(M,[x+w*vertices[i],y+h*vertices[i+1],z+d*vertices[i+2]]);
   if(!Number.isFinite(t+u+b))throw Error('Non-finite cliff');
   if(abs(u)<5.2&&b>=-.1&&b<20&&t>-.08)throw Error('Rock through the terminal walk');
   if(abs(u)<4.59&&b<0&&b>-105&&t>height(D-b)-trackY-.39)throw Error('Cliff in the flight lane');
   tested++
  }
 };
 reservoirEdge();
 draw=emit;
 if(tested===0||M!==identity)throw Error('Missing reservoir');
 for(const rim of rimBanks){
  const points=buffers.get(rim.apron.vertices);
  for(let i=4;i<points.length;i+=6)if(points[i]<-.000001)throw Error('Folded water surface')
 }
})`)(meshBuffers)
console.log('Checked the reservoir walk, open flight corridor and water winding.')

// Run the full scene around each boundary on both tiers.
run(`{
 for(const tier of [0,3]){
  play();quality=tier;geomDetail=detail=tier?1:.12;runner.age=1;
  for(const s of courseAt(0).edges.slice(1))for(const offset of [-53,-6,0,13,45]){
   D=s+offset;elapsed=time=timeAt(D);speed=speedAt(D);extend();
   notifyGame(routes[section(D).id].name);
   frame(1/60);
   if(M!==identity||items.some(o=>o.i))throw Error("Unflushed scene at "+D)
  }
 }
 for(let i=0;i<5;i++){
  if(!courses[i])makeCourse();
  const route=section(courses[i].city);
  entities.hazards=[];entities.tokens=[];generate(route);
  for(let h of entities.hazards){
   let u=mod(h.s-route.start-25,60);
   if(u<5.49||u+obstacleDepth(h)>55)throw Error("Obstructed intersection at "+h.s)
  }
 }
}`)
console.log("Checked the complete handoff scenes at both detail extremes and five laps of street clearance.")

