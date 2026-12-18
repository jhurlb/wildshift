// One missed presentation shouldn't lower detail for an entire row.
// Frequent misses and sustained slowdowns must still step down promptly.
run(`{
 play();
 for(const spike of [50,100,400]){
  for(let i=0;i<90;i++)qualityControl(1000/60);
  qualityControl(spike);
  if(quality!==3||ss!==1536||geomDetail!==1)throw Error('Isolated frame dropped quality')
 }
 for(let i=0;i<60;i++)qualityControl(1000/60);
 for(let i=0;i<18;i++)qualityControl(i%4?1000/60:1000/30)
}`)
expect('quality',2)
run('for(let i=0;i<210;i++)qualityControl(31)')
expect('quality',0)
run('for(let i=0;i<8300;i++)qualityControl(1000/60)')
expect('quality',3)
expect('displayFPS',60)
run(`{
 for(const ms of [20,1000/30]){
  uiState.mode='home';for(let i=0;i<400;i++)qualityControl(ms);
  play();for(let i=0;i<900;i++)qualityControl(ms);
  if(quality!==3)throw Error('Display pace '+ms+' lowered quality');
  uiState.mode='home';for(let i=0;i<60;i++)qualityControl(1000/60);
 }
 if(refreshMs>17)throw Error('Display pace stuck at '+refreshMs);
 play();for(let i=0;i<210;i++)qualityControl(31);
 if(quality>=3)throw Error('Slow GPU kept full quality');
 for(let i=0;i<8300;i++)qualityControl(1000/60)
}`)
expect('quality',3)

// Track both knees in the course frame at 360 samples per stride.
// The bend plane must stay forward even when the pelvis turns.
run(`{
 play();runner.age=1;D=121;elapsed=time=timeAt(D);
 const solve=solveLeg,prior=new Map();
 let lift=0,brace=0;
 solveLeg=(m,o,a,track,p)=>{
  const result=solve(m,o,a,track,p);
  const point=q=>[0,4,8].map(k=>M[k]*q[0]+M[k+1]*q[1]+M[k+2]*q[2]+M[k+3]);
  const knee=point(result.B),foot=point(result.C);
  if(m.slide>.995){
   if(a===p.lead)lift=foot[2];else brace=foot[2]
  }else if(!m.slide){
   if(a*knee[0]<.065||a*knee[0]>.141)throw Error('Knee left the running plane');
   if(prior.has(a)&&Math.abs(prior.get(a)-knee[0])>.003)throw Error('Knee snapped laterally');
   prior.set(a,knee[0])
  }
  return result
 };
 const pose=posture(D);
 for(let v of [18.6,96]){
  speed=v;
  for(let j=0;j<=360;j++){
   runner.stride=j*TAU/360;avatar(runner,pose);
   for(let o of items)o.i=0
  }
 }
 for(let lead of [-1,1]){
  runner.lead=lead;runner.low=1;
  avatar(runner,pose);
  if(lift>-.78||brace<-.57||brace>-.21)throw Error('Slide lost its lead heel');
  for(let o of items)o.i=0
 }
 solveLeg=solve;
}`)
// Check the soft sleeve as well as the elbow as the chest dips over a
// high knee. The last lane out of a train's path uses a narrower swing.
run(`{
 const leg=solveLeg,arm=solveArm,paint=draw,knees={};
 play();D=374;speed=speedAt(D);elapsed=time=timeAt(D);runner.age=1;
 draw=()=>{};
 solveLeg=(m,o,a,t,p)=>{
  const z=leg(m,o,a,t,p);
  knees[a]=pointInFrame(M,z.B);
  return z
 };
 solveArm=(m,o,a,p)=>{
  const z=arm(m,o,a,p),elbow=pointInFrame(M,z.E),glove=pointInFrame(M,z.Q);
  const v=glove.map((x,i)=>x-elbow[i]),u=knees[a].map((x,i)=>x-elbow[i]);
  const t=clamp(dot3(u,v)/dot3(v,v));
  if(Math.hypot(...u.map((x,i)=>x-t*v[i]))<.181-.02*t)throw Error('Sleeve through knee');
  return z
 };
 try{
  const pose=posture(D);
  for(const press of [0,.113,.2])for(const turn of [0,-1,1]){
   runner.roll=turn*.91;runner.bank=turn*.72;runner.cut=.719*turn;
   runner.land=press;runner.ride.pass=turn===1?turn:0;
   line.thrust=1;line.surge=boostSeconds-.183;
   for(let j=0;j<96;j++){runner.stride=j*TAU/96;avatar(runner,pose)}
  }
 }finally{solveLeg=leg;solveArm=arm;draw=paint;ready()}
}`)
for(let [type,jump,low,expected] of [[0,1,0,'fall'],[0,0,1,'fall'],[1,.8,0,'play'],[2,0,.9,'play'],[2,0,0,'fall']]){
 run('play();D=courseAt(0).beach+130;entities.hazards=[{id:8,l:0,s:D,type:'+type+'}];runner.jump='+jump+';runner.low='+low+';detect()')
 expect('uiState.mode',expected)
}
console.log("Knee alignment, both lead heels and beach collisions passed.")

// Check the low edge at both ends of the actual skate. One blade
// supports the rider even during a bank or a full tuck.
run(`{
 const blade=iceBlade,paint=draw;
 let support,high=0;
 try{
  runState.expedition=true;ready(frontierOrder.indexOf(10));play();
  D=courseAt(0).edges[runState.practice.slot]+232;elapsed=time=timeAt(D);speed=speedAt(D);
  extend();entities.hazards=[];entities.tokens=[];draw=()=>{};
  iceBlade=gear=>{
   const up=axisOf(gear.track,1),y=dot3(up,axisOf(gear.track,3));
   let edge=Infinity;
   for(const x of [-.0075,.0075])for(const z of [-.2515,.1575])
    edge=min(edge,dot3(up,pointInFrame(M,[x,-.1195,z]))-y);
   support=min(support,edge);high=max(high,edge)
  };
  for(let i=0;i<204;i++){
   if(i===24||i===123)action(i===24?'right':'left');
   if(i===101)action('down');
   tick(1/120);trackY=height(D);support=Infinity;avatar(runner,posture(D));
   if(!(abs(support)<.001))throw Error('Lost skate edge '+support)
  }
  if(high<.085)throw Error('No heel recovery')
 }finally{iceBlade=blade;draw=paint;runState.expedition=false;ready()}
}`)

// Compare the three yacht prints to the centres of the rendered tires
// in both directions. An airborne wheel must leave no new print.
run(`{
 const wheel=tire,emit=draw;
 let seen=0,windows=0;
 try{
  runState.expedition=true;ready(frontierOrder.indexOf(5));play();
  D=courseAt(0).edges[runState.practice.slot]+427;speed=speedAt(D);elapsed=time=timeAt(D);
  extend();entities.hazards=[];entities.tokens=[];
  draw=(mesh)=>{
   if(mesh===yachtSail[3]){
    if(layer!==2||occlusion<.45||occlusion>.78)throw Error('Sail obscures the next lane');
    windows++
   }
  };
  tire=(x,y,z)=>{
   const t=entities.tracks.at(-1),q=pointInFrame(M,[x,y,z]),a=abs(x)>.2?Math.sign(x):0;
   const dx=a?t.x+a*t.dx:t.bowX,ds=a?t.s+a*t.ds:t.bowS;
   if(!(Math.hypot(dx-q[0],D-ds-q[2])<.006))throw Error('Yacht track missed wheel');
   seen++
  };
  for(let i=0;i<101;i++){
   if(i===28||i===61)action(i===28?'left':'right');
   tick(1/120);trackY=height(D);avatar(runner,posture(D))
  }
  const mark=entities.tracks.at(-1);
  action('up');for(let i=0;i<44;i++)tick(1/120);
  if(mark!==entities.tracks.at(-1)||seen!==303||windows!==101)throw Error('Missing yacht contacts or window')
 }finally{
  tire=wheel;draw=emit;runState.expedition=false;ready()
 }
}`)
console.log('Checked the clear sail panel and all three tire prints through a reversal.')

// Include early cancellations and late half turns on a banked deck.
run(`{
 const leg=solveLeg,paint=draw,quiet=muted;
 let flipping=false,banked=0;
 muted=true;draw=()=>{};
 solveLeg=(m,o,a,t,p)=>{
  const z=leg(m,o,a,t,p),g=m.gear,k=m.air;
  if(dot3(axisOf(z.shoe.cuff,1),axisOf(z.shoe.sole,1))<.26)
   throw Error('Ankle folded through its deck');
  if(k&&g.freeFeet){
   flipping=true;
   if(k.late&&k.u>.83&&!k.back&&abs(m.r.bank)>.14){
    if(dot3(axisOf(g.deck,1),axisOf(z.shoe.sole,1))<.99999)
     throw Error('Banked catch missed the soles');
    banked++
   }
  }
  return z
 };
 for(const wild of [false,true])for(const late of [false,true]){
  runState.expedition=wild;
  const i=runState.expedition?frontierOrder.indexOf(11):order.indexOf(4);
  ready(i);play();
  const s=section(courseAt(0).edges[i]);
  D=s.start+.212*s.len;elapsed=time=timeAt(D);speed=speedAt(D);extend();
  entities.hazards=[];entities.tokens=[];line.forks.get(s.start).kickers=[];
  const moves=late?{10:'up',56:'left',92:'right'}:{9:'down',48:'up',69:'left',101:'down'};
  for(let j=0;j<62;j++)tick(1/120);
  flipping=false;banked=0;
  for(let j=0;j<166;j++){
   if(moves[j])action(moves[j]);
   tick(1/120);trackY=height(D);avatar(runner,posture(D))
  }
  if(!flipping||late&&!banked)throw Error('Skipped active catch '+i)
 }
 solveLeg=leg;draw=paint;muted=quiet;runState.expedition=false;ready()
}`)
console.log("Checked crouch-to-flip, fast landing and banked late catch on both street decks.")

// Check the actual rider assembly after the vehicle's bank, suspension and
// steering have been applied. All positions are in metres.
run(`{
 const leg=solveLeg,arm=solveArm,fin=swimFin,rail=rod;
 let fins=0,contacts=0,hands=0,foot=null,track=null,rails=0;
 const close=(a,b,msg)=>{
  if(!(Math.hypot(...a.map((x,i)=>x-b[i]))<.0005))throw Error(msg+' at '+D)
 };
 solveLeg=(m,o,a,path,p)=>{
  const result=leg(m,o,a,path,p),g=m.gear,{sole,cuff}=result.shoe;
  const knee=pointInFrame(M,result.B),ankle=pointInFrame(M,result.C);
  close(axisOf(cuff,3),ankle,'Detached high-top');
  close(axisOf(sole,3),ankle,'Detached sole');
  close(axisOf(cuff,1),unit3(knee.map((v,i)=>v-ankle[i])),'Collar missed shin');
  for(const frame of [sole,cuff]){
   close(cross3(axisOf(frame,0),axisOf(frame,1)),axisOf(frame,2),'Shoe skew');
  }
  let mountFrame=null;
  if(result.binding===1)mountFrame=g.freeFeet?g.freeFeet[a>0?1:0]:g.surfboard?jointFrame(g.deck,...surfFoot(a),0,surfFootYaw(a)):jointFrame(g.deck,0,o.snow?.174:.163,-a*.295,0,bindingYaw(a,o.snow));
  if(o.jet===1)mountFrame=jointFrame(g.jet,a*.399,.509,.058);
  if(o.kart===1)mountFrame=jointFrame(g.kart,a*.335,.448,-.728,pedalPitch);
  if(o.atv===1)mountFrame=jointFrame(g.quad,a*.434,.401,-.013);
  if(mountFrame){
   contacts++;
   for(let j=0;j<4;j++)close(axisOf(sole,j),axisOf(mountFrame,j),'Missed foot mount');
  }
  foot=ankle;track=path;
  return result
 };
 swimFin=(a,t)=>{
  let last=[null,null],count=0;
  rod=(u,v,w,...rest)=>{
   if(w===.022){
    const side=count%2,b=pointInFrame(M,v);
    if(last[side])close(pointInFrame(M,u),last[side],'Gap in fin rail');
    last[side]=b;count++;rails++;
    if(count>=9&&!(dot3(axisOf(track,2),b.map((x,i)=>x-foot[i]))>.49))throw Error('Blade no longer trails the foot')
   }
   return rail(u,v,w,...rest)
  };
  fin(a,t);rod=rail;
  if(count!==10)throw Error('Missing fin segment');
  fins++
 };
 solveArm=(m,o,a,p)=>{
  const result=arm(m,o,a,p),c=m.gear.control;
  if(o.kart===1||o.swim===1||o.atv===1||o.jet===1){
   if(c?.t!==1)throw Error('Lost grip');
   const f=c.frame;
   const pos=o.kart?mount(f,.247*a,0,0):o.jet?mount(f,.389*a,0,0):o.atv?
    mount(f,.394*a,1.156,-.479+a*m.r.steer*.079):mount(f,.419*a,0,0);
   close(result.Q,pos,'Hand missed control');
   if((o.jet===1||o.atv===1)&&Math.hypot(...result.P.map((v,i)=>v-pos[i]))<.172)
    throw Error('Shoulder folded into the bars');
   hands++
  }
  return result
 };
 for(const s of courseAt(0).edges.slice(0,-1).map(s=>s+145)){
  for(const move of ['turn','down','up']){
   play();D=s;elapsed=time=timeAt(D);speed=speedAt(D);extend();entities.hazards=[];entities.tokens=[];
   for(let j=0;j<145;j++){
    if(j===8&&move!=='turn')action(move);
    if(j===15||j===65)action(j===15?'right':'left');
    tick(1/120);
    if(j%3===0){
     avatar(runner,posture(D));
     for(const shape of items)shape.i=0
    }
   }
  }
 }
 if(contacts!==1764||hands!==1176||fins!==294||rails!==2940)throw Error('Incomplete rider sampling');
 solveLeg=leg;solveArm=arm;swimFin=fin;rod=rail
}`)
console.log('Checked 1,764 foot contacts, 1,176 grips and 294 articulated fin poses across turns, jumps and tucks.')

// At cruise the board rides the continuous face. A 60 Hz camera and
// a seated surfer must not inherit the high-frequency capillary waves.
run(`{
 let shells=0,samples=0,next=0;
 ready(5);play();
 for(let lap=0;lap<3;lap++){
  const {bore,beach,finish}=courseAt(next),from=timeAt(bore),span=timeAt(beach)-from;
  next=finish;
  for(const l of lanes){
   const x=l*LANE;
   let prior,old;
   for(let j=0;j<60*(span-4);j++){
    time=elapsed=from+2+j/60;D=positionAt(time);speed=speedAt(D);
    const now=surfAttitude(x,0,0,0),ahead=boreLevel(x,-16);
    if(!(abs(now.y-boreLevel(x,0))<.04&&abs(now.pitch)<.132&&abs(now.bank)<.076))
     throw Error('Bad contact or running trim on the bore');
    if(prior&&max(abs(now.y-prior.y),abs(now.pitch-prior.pitch),abs(now.bank-prior.bank),abs(ahead-old))>.004)
     throw Error('Chop moved the board between frames');
    const side=boreShape()[0];
    if(min(boreWall(6.7,side),boreWall(-6.7,side))>.065)throw Error('Simultaneous breakers');
    const surge=max(boreWall(6.7,side),boreWall(-6.7,side));
    if(surge>.97)shells++;
    prior=now;old=ahead;samples++
   }
  }
 }
 if(shells<samples*.37)throw Error('Missing the main breaker');
 console.log('Checked',samples,'surf contacts, rolling trim and the peeling wave on three laps.');
 ready()
}`)

// The wave under the surfboard must never tip or move the waiting ATV.
run(`{
 play();runner.age=1;
 const vehicle=fourWheeler,{beach,pier}=courseAt(0);
 let seen=0;
 fourWheeler=(...args)=>{
  let floorY=M[7]+height(D),axle=Math.hypot(M[0],M[4],M[8]);
  if(Math.abs(floorY-height(beach))>.001||Math.abs(axle-1)>.001)throw Error("Quad left its ground plane");
  vehicle(...args);seen++
 };
 for(let s of [beach-36,beach-12,beach+1,beach+16,pier-1]){
  D=s;speed=speedAt(D);avatar(runner,posture(D));
  for(let o of items)o.i=0
 }
 if(seen!==5)throw Error("Missing shore transfer");
 fourWheeler=vehicle
}`)

// Every occupied cockpit keeps both hands and feet on the controls.
// Check the release separately, with bent knees passing under the wrists.
run(`{
 const arm=solveArm,leg=solveLeg,face=head,paint=draw,quiet=muted;
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
 const knees=[],hands=[];
 let fixed,catching=0,samples=0;
 runState.expedition=true;muted=true;draw=()=>{};
 const check=(g,a,p,part)=>{
  if(g&&fixed&&distance(p,pointInFrame(g.frame,g.points[a>0?1:0]))>.001)
   throw Error('Lost '+part+' on '+section(D).wild.ride)
 };
 solveLeg=(m,o,a,t,p)=>{
  const z=leg(m,o,a,t,p);
  fixed=m.gear.lock===1;
  knees[a]=pointInFrame(M,z.B);
  check(m.gear.pegs,a,pointInFrame(M,z.C),'foothold');
  return z
 };
 solveArm=(m,o,a,p)=>{
  const z=arm(m,o,a,p);
  hands[a]=pointInFrame(M,z.Q);
  check(m.gear.bars,a,hands[a],'grip');
  if(!fixed&&o.dt<0&&o.cross>.08&&o.cross<.3){
   catching++;
   if(distance(hands[a],knees[a])<.146)throw Error('Wrist through knee on release')
  }
  return z
 };
 head=()=>{
  if(!fixed)return;
  const h=pointInFrame(M,[0,.078,-.039]);
  for(const a of signs)if(distance(h,hands[a])<.246)throw Error('Hand through visor on '+section(D).wild.ride);
  samples++
 };
 for(const i of [2,3,4,5,7,8])for(const transfer of [false,true]){
  ready(i);play();
  const s=section(courseAt(0).edges[i]);
  D=transfer?positionAt(timeAt(s.finish)-1.13):s.start+.587*s.len;
  elapsed=time=timeAt(D);speed=speedAt(D);extend();
  entities.hazards=[];entities.tokens=[];runner.age=1;
  for(const f of line.forks.values())f.kickers=[];
  if(i!==7){line.charge=boostCost;action('boost')}
  if(!transfer)for(let n=0;n<62;n++)tick(1/120);
  const moves=transfer?{20:'right',41:'left',61:'left'}:{9:'down',40:'right',55:'trick',82:'left',142:'down'};
  for(let n=0;n<169;n++){
   if(moves[n])action(moves[n]);
   tick(1/120);trackY=height(D);avatar(runner,posture(D))
  }
 }
 if(!catching||samples<800)throw Error('Missing active cockpit or release');
 solveArm=arm;solveLeg=leg;head=face;draw=paint;muted=quiet;runState.expedition=false;ready()
}`)
console.log("Checked cockpit clearance, controls and boot contact through six Frontier rides and transfers.")

// The character and gear are evaluated in every handoff, including while
// the rider changes lanes, lands, crouches or jumps across the boundary.
run(`{
 play();
 runner.age=1; speed=30;
 const checkArm=solveArm,gearFrames=new Set();
 solveArm=(m,o,a,p)=>{
  const arm=checkArm(m,o,a,p);
  for(const key of ['deck','jet','kart','quad','scooter']){
   const frame=m.gear[key];
   if(!frame)continue;
   gearFrames.add(key);
   for(let i=0;i<3;i++)if(abs(Math.hypot(...axisOf(frame,i))-1)>.0005)
    throw Error('Resized equipment during handoff '+key+' at '+D)
  }
  return arm
 };
 for(let edge of courseAt(0).edges.slice(1)){
  for(let offset=-45;offset<=45;offset+=.75){
   D=edge+offset;
   runner.roll=sin(offset*.24);
   runner.stride=mod(D*.57,TAU);
   runner.low=step(.32,.95,sin(offset*.22));
   runner.airTime=mod(offset*.02,.865);
   let t=runner.airTime/.865;runner.jump=4*t*(1-t);
   let pose=posture(D);
   weather(D);clothStep(runner,pose,1/120);
   avatar(runner,pose);
   for(let o of items){
    for(let k=0;k<o.i;k++)if(!Number.isFinite(o.u[k]))throw Error('Invalid instance at '+D);
    o.i=0
   }
   if(M!==identity)throw Error('Unbalanced transform stack at '+D)
  }
 }
 solveArm=checkArm;
 if(gearFrames.size!==5)throw Error('Missing equipment '+[...gearFrames]);
}`)

// Project all four wheels back onto the road, including the outside edge
// as the axle banks. One loaded skate should support the entire stroke.
run(`{
 play();D=courseAt(0).city+173;elapsed=time=timeAt(D);runner.age=1;
 const pose=posture(D),solve=solveLeg;
 let contact,shared=0,spread=0,heel=0;
 solveLeg=(m,o,a,track,p)=>{
  const result=solve(m,o,a,track,p),shoe=result.shoe.sole;
  const n=axisOf(track,1),normal=i=>dot3(n,axisOf(shoe,i));
  const height=normal(3)-dot3(n,axisOf(track,3));
  const side=normal(0),up=normal(1),along=normal(2);
  const tire=height-.173*up-.047*Math.hypot(up,along)-.028*abs(side);
  const back=tire+.108*along,front=tire-.183*along,gap=min(back,front);
  if(!(gap>=-.0001))throw Error('Inline edge below road');
  if(gap<.019)contact++;
  heel=max(heel,back);spread=max(spread,abs(m.pelvis));
  return result
 };
 for(let j=0;j<240;j++){
  runner.ride.stroke=j*TAU/240;contact=0;
  avatar(runner,pose);
  if(!contact)throw Error('Inline lost support');
  if(contact===2)shared++;
  for(let o of items)o.i=0
 }
 if(shared>60||shared<8||spread<.14||heel<.22)throw Error('Inline push lost recovery');
 solveLeg=solve
}`)
console.log('Verified rolling support, weight transfer and heel recovery across 240 inline poses.')

