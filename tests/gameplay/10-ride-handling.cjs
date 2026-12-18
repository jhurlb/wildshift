// Track an actual carve, including the early edge change, mid-turn
// reversal, loss of snow contact and the first fresh mark after landing.
run(`{
 const sample=n=>{for(let i=0;i<n;i++)tick(1/120)};
 play();D=courseAt(0).summit+236;elapsed=time=timeAt(D);speed=speedAt(D);extend();
 entities.hazards=[];entities.tokens=[];sample(18);
 action('right');sample(15);
 if(runner.bearing>=-.18||runner.edge<=.22||runner.pressure<.31)throw Error('No loaded turn');
 if(!entities.tracks.some(p=>p.k===2&&p.slide>.28)||!entities.particles.some(b=>b.powder))throw Error('No carve trace');
 const before=runner.x;
 action('left');sample(1);
 if(runner.x<before||runner.x>before+.14)throw Error('Abrupt carve reversal');
 sample(52);
 if(runner.target!==0||Math.abs(runner.x)>.27)throw Error('Missed centre lane');
 action('up');sample(14);let last=entities.tracks.at(-1);
 sample(39);
 if(!runner.jump||entities.tracks.at(-1)!==last||runner.pressure>.015)throw Error('Airborne edge contact');
 sample(66);
 if(runner.jump||entities.tracks.at(-1)===last||runner.land<=0)throw Error('No landing');
 shieldStyle=0;runner.shield=true;sample(12);
 if(!entities.particles.some(b=>b.spark))throw Error('Missing active shield trail');
 avatar(runner,posture(D));
 if(shieldGlass.i!==shieldGlass.stride)throw Error('Missing shield shell');
 for(let o of items)o.i=0
}`)
console.log('Snowboard steering, edge pressure, fresh tracks, shield particles and landing passed.')

// Inspect the drawn shell at peak pickup expansion, including a wave crest.
// Its lower edge should follow the hull while the top stays out of the lane ahead.
run(`{
 play();
 const ski=posture(courseAt(0).lake+195);
 const p={...runner,ride:newRide(),shield:true,charged:elapsed};
 time=PI/(2*5.2);
 for(const low of [0,1])for(const heave of [-.08,.08]){
  p.low=low;p.ride.heave=heave;
  fieldEffect(p,ski);
  const center=shieldGlass.u[7],radius=shieldGlass.u[5]/2;
  if(shieldGlass.i!==shieldGlass.stride||!(radius>.7&&center+radius-heave<1.82-.25*low))
   throw Error('Jet ski shield obstructs the lane');
  if(abs(center-radius-heave)>.05)throw Error('Shield detached from hull');
  for(const obj of items)obj.i=0
 }
 const jump=shieldShape({...p,jump:1},ski).y-shieldShape(p,ski).y;
 if(abs(jump-1.97)>.001)throw Error('Shield left behind during jump');
 if(shieldShape(p,{...ski,wild:frontier[2]}).ski)throw Error('Airboat received jet ski shield');
}`)
console.log('Jet ski shield clearance, hull tracking and jump passed.')

// Check contact through both steering directions, including the instant a
// gate starts to count as cleared. Measure in the leaning torso frame.
run(`{
 const originalArm=solveArm,originalLeg=solveLeg;
 const diff=(q,r)=>Math.hypot(...q.map((n,j)=>n-r[j]));
 let checks=0;
 solveArm=(m,o,a,p)=>{
  const joint=originalArm(m,o,a,p),b=m.gear.bars;
  const point=b.points[a===1?1:0];
  if(diff(joint.Q,mount(b.frame,...point))>.001)throw Error('Hand came off bike');
  for(let j=0;j<=10;j++){
   const [x,y,z]=mount(b.frame,...mixPoint([0,-.04,-.092],point,j/10));
   if(y>0&&y<.70&&Math.hypot(x/.279,z/.183)<1.145)throw Error('Chest struck the handlebars');
  }
  checks++;return joint
 };
 solveLeg=(m,o,a,t,p)=>{
  const joint=originalLeg(m,o,a,t,p),pegs=m.gear.pegs;
  if(diff(joint.C,mount(pegs.frame,...pegs.points[a===1?1:0]))>.001)throw Error('Missed bike pedal');
  return joint
 };
 runState.expedition=true;
 for(const edge of frontierCourse(0).edges.slice(0,-1)){
  if(!section(edge).wild.cycle)continue;
  ready();play();D=edge+202;speed=speedAt(D);time=elapsed=timeAt(D);
  extend();runner.age=1;entities.tokens=[];entities.hazards=[];action('right');
  for(let j=0;j<36;j++){
   if(j===12)action('left');
   tick(1/90);
   if(j%3===0)for(let low of [0,.25,.481,.78,1]){
    avatar({...runner,low},posture(D));
    for(let o of items)o.i=0
   }
  }
 }
 if(checks!==480)throw Error('Missing bike poses');
 solveArm=originalArm;solveLeg=originalLeg;runState.expedition=false;ready()
}`)
console.log('Checked 480 handlebar and pedal contacts on the four bike rigs through duck and reversal.')

// Drive the joins at simulation rate. Check the boot and hand in each
// moving rig's frame, including a duck followed by a steering reversal.
run(`{
 const leg=solveLeg,arm=solveArm,fin=swimFin,dpv=seaScooter;
 const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 let previous,grips=0,boots=0,fins=0,plant=0;
 solveLeg=(m,o,a,t,p)=>{
  const q=leg(m,o,a,t,p),g=m.gear;
  if(g.pegs&&g.lock===1){
   if(dist(q.C,mount(g.pegs.frame,...g.pegs.points[a>0?1:0]))>.001)throw Error('Loose footrest '+D);
   boots++
  }
  if(!o.wild&&o.a> -4.4&&o.a< -2.5){
   const h=dot3(axisOf(t,1),axisOf(q.shoe.sole,3).map((v,i)=>v-t[4*i+3]));
   if(h<.19)throw Error('Foot through takeoff grate');
   plant++
  }
  return q
 };
 solveArm=(m,o,a,p)=>{
  const q=arm(m,o,a,p),g=m.gear;
  if(g.bars&&g.lock===1){
   if(dist(q.Q,mount(g.bars.frame,...g.bars.points[a>0?1:0]))>.001)throw Error('Lost grip '+D);
   grips++
  }
  const e=pointInFrame(M,q.E);e[0]-=p.x;
  if(previous[a]&&dist(e,previous[a])>.26)throw Error('Elbow snapped '+D);
  previous[a]=e;
  return q
 };
 swimFin=seaScooter=()=>{
  if(D<=courseAt(D).dive)throw Error('Dive equipment deployed above the bay');
  fins++
 };
 for(const alt of [false,true]){
  runState.expedition=alt;
  for(const i of alt?[3,4,5,6,7,8,9]:[1,3,4]){
   ready();play();previous={};
   elapsed=time=timeAt(courseAt(0).edges[i])-.95;
   D=positionAt(time);speed=speedAt(D);extend();runner.age=1;entities.tokens=[];entities.hazards=[];
   for(let j=-114;j<=98;j++){
    if(j===-88)action('down');
    if(j===-36||j===21)action('left');
    if(j===-14)action('right');
    avatar(runner,posture(D));
    for(const shape of items)shape.i=0;
    tick(1/120)
   }
  }
 }
 if(!plant||!fins||!grips||!boots)throw Error('Missed transfer checks');
 solveArm=arm;solveLeg=leg;swimFin=fin;seaScooter=dpv;runState.expedition=false;ready()
}`)
console.log('Checked takeoff, submerged gear and Frontier controls through duck and reversal.')

// Inspect the rendered grip and sole matrices through both spins. An
// airborne skateboard must be able to rotate without taking the shoes
// with it. After the catch both soles should align with the deck again.
run(`{
 const arm=solveArm,leg=solveLeg,render=draw,quiet=muted;
 const gap=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
 let contacts,caught,released,stroke,deck;
 draw=()=>{};muted=true;
 solveLeg=(m,o,a,t,p)=>{
  const z=leg(m,o,a,t,p),g=m.gear,k=m.air;
  if(k&&g.freeFeet){
   deck=g.deck;
   if(abs(Math.hypot(...axisOf(deck,2))-1)>.001)throw Error('Spinning deck stretched');
   const normal=axisOf(deck,1),pt=axisOf(z.shoe.sole,3);
   const lift=dot3(normal,pt.map((v,j)=>v-deck[j*4+3]));
   if(k.u>.83&&!k.back){
    if(abs(lift-.163)>.001||dot3(normal,axisOf(z.shoe.sole,1))<.999)throw Error('Missed board catch');
    caught++
   }
   if(k.u>.31&&k.u<.56&&
      (o.wild?dot3(axisOf(deck,2),axisOf(g.track,2))<-.63:dot3(normal,axisOf(z.shoe.sole,1))<-.63))released++
  }
  return z
 };
 solveArm=(m,o,a,p)=>{
  const z=arm(m,o,a,p),g=m.gear,k=m.air;
  if(k&&a===k.a){
   stroke=max(stroke,k.shape);
   let target;
   if(k.grab===1){
    const q=g.railGrip;
    target=mount(g.deck,q.x,q.y,q.z)
   }else if(!o.wild&&o.inline&&k.shape===1){
    const c=g[a].C;
    target=mount(g.hip,c[0]+.117*a,c[1]+.089,c[2]-.021)
   }
   if(target){
    if(gap(z.Q,target)>.001)throw Error('Missed grab');
    contacts++
   }
  }
  return z
 };
 for(const slot of [0,2,5,7,9,19,21])for(const dir of [1,-1]){
  runState.expedition=slot>=10;
  const i=slot%10+(slot>=20?10:0);
  ready(i);play();
  const s=section(courseAt(0).edges[i]);
  D=s.start+.27*s.len;speed=speedAt(D);elapsed=time=timeAt(D);
  entities.hazards=[];entities.tokens=[];line.forks.get(s.start).kickers=[];
  contacts=caught=released=stroke=0;deck=null;
  action('trick');line.roll.direction=dir;
  for(let j=0;j<113;j++){
   if(j===73)action('down');
   tick(1/120);trackY=height(D);
   if(j%2===0)avatar(runner,posture(D))
  }
  if(stroke<.99||!line.perfect||line.roll)throw Error('Missed landing '+slot);
  if((slot===2||slot===5||slot===9)&&!contacts)throw Error('Skipped grab '+slot);
  if((slot===7||slot===21)&&(!deck||!released||!caught))throw Error('Skipped flip or catch '+slot)
 }
 draw=render;solveArm=arm;solveLeg=leg;runState.expedition=false;muted=quiet;ready()
}`)
console.log('Verified both spin directions, real grab points, independent flips, board catches and perfect landings.')

// A turn of the fork must move the grips without letting go of the pedals.
run(`{
 const leg=solveLeg,arm=solveArm,near=(q,g,a)=>{
  const h=mount(g.frame,...g.points[a>0?1:0]);
  if(!(Math.hypot(...q.map((x,j)=>x-h[j]))<.001))throw Error('Missed bicycle contact at '+D)
 };
 let peak=0;
 solveLeg=(m,o,a,t,p)=>{
  const q=leg(m,o,a,t,p);
  if(m.bikeAir)near(q.C,m.gear.pegs,a);
  return q
 };
 solveArm=(m,o,a,p)=>{
  const q=arm(m,o,a,p);
  if(m.bikeAir){
   near(q.Q,m.gear.bars,a);
   peak=max(peak,-m.bikeAir.a*m.bikeAir.bar)
  }
  return q
 };
 runState.expedition=true;
 for(const [id,minTurn] of [[0,.30],[1,.8],[6,.44],[8,3.08]])for(const dir of signs){
  ready();play();peak=0;
  elapsed=time=timeAt(courseAt(0).edges[frontierOrder.indexOf(id)]+244);
  D=positionAt(time);speed=speedAt(D);extend();runner.age=1;entities.hazards=[];entities.tokens=[];
  runner.lead=dir;action('trick');
  for(let j=0;j<109;j++){
   if(j===23)action(dir>0?'left':'right');
   if(dir<0&&j===53)action('down');
   avatar(runner,posture(D));
   for(const shape of items)shape.i=0;
   tick(1/120)
  }
  if(!(peak>minTurn)||line.roll)throw Error('Incomplete bike trick '+id)
 }
 solveArm=arm;solveLeg=leg;runState.expedition=false;ready()
}`)
console.log('Verified moving grips and pedals through eight bicycle tricks and recoveries.')

// A foot can remain attached even with the crank running in reverse.
run(`{
 const oldTime=time;
 for(const rig of [0,1,6,8]){
  let previous;
  for(let k=0;k<=120;k++){
   time=k/90;
   const gear={};
   cycleModel(rig,gear,0);
   const now=gear.pegs.points.map(([x,y,z])=>[y-.115-.337,z-.065-.067]);
   const [[ay,az],[by,bz]]=now;
   if(Math.hypot(ay+by,az+bz)>1e-7)throw Error('Cranks out of phase');
   for(const [j,[y,z]] of now.entries()){
    if(abs(Math.hypot(y,z)-(rig===6?0:.153))>1e-7)throw Error('Bad pedal radius');
    if(previous&&rig!==6&&previous[j][0]*z-previous[j][1]*y>=0)
     throw Error('Pedal moves backward on bike '+rig)
   }
   previous=now;for(const mesh of items)mesh.i=0
  }
 }
 time=oldTime
}`)
console.log('Checked forward crank rotation, opposed pedals and the fixed motocross pegs.')

// Seek to each launch under real gravity. The arc is optional, including
// when a player is already holding a tuck on the approach.
run(`{
 const rides=new Set();let launched=0;
 for(const wild of [false,true]){
  runState.expedition=wild;ready();play();
  for(const start of courseAt(0).edges.slice(0,-1)){
   D=start+36;speed=speedAt(D);elapsed=time=timeAt(D);extend();
   const plan=line.forks.get(start);
   for(const k of plan.kickers||[]){
    if(k.l===k.row.l||entities.hazards.some(h=>h.s===k.row.s&&h.l===k.l))throw Error('Obstructed kicker');
    rides.add((wild?'f':'c')+(wild?section(start).index:plan.id));
    for(const boost of [false,true])for(const bypass of [true,false]){
     for(const c of k.coins)c.collected=false;
     if(boost){line.charge=boostCost;action('boost')}
     D=k.from-1;speed=speedAt(D);time=elapsed=timeAt(D);
     const x=k.l*LANE;
     Object.assign(runner,{x,lineX:x,target:k.l,from:x,age:1,shift:1,low:0,crouch:0,inv:0,airTime:0,jump:0});
     if(bypass)action('down');
     let crest=0;
     while(D<k.s+.49*speedAt(k.s)){
      if(uiState.mode!=='play')throw Error('Lost on ramp');
      tick(1/90);
      crest=max(crest,runner.jump);
     }
     if(bypass?crest>0:crest<.99||!k.coins.every(c=>c.collected))throw Error('Kicker launch or bypass');
     line.flight=null;line.kickY=0;cutBoost();
    }
    launched++
   }
  }
 }
 if(rides.size!==8||launched<8)throw Error('Missing jump sites');
 runState.expedition=false;ready()
}`)
console.log('Eight rides have optional ramps. Checked the bypass and all three airborne coins at every first-lap jump.')

