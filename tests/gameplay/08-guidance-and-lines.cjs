// The first interaction points to the first open trail, as its
// coins branch away from the centre. Leave returning riders alone.
run(`{
 const saved=best,boards=bestRuns.slice();
 best=0;bestRuns[0]=[];bestRuns[1]=[];
 for(runState.expedition of [false,true]){
  ready();play();
  const r=line.forks.get(0).rows[0];
  if(movePrompt(section(D)).cue)throw Error('Hint before the opening line');
  D=r.s-speedAt(r.s);time=elapsed=timeAt(D);speed=speedAt(D);
  const cue=()=>movePrompt(section(D)).cue;
  if(!cue().includes(r.l===1?'RIGHT':'LEFT'))throw Error('Unsafe first gesture');
  reel.left--;
  if(cue())throw Error('Hint repeated after rewind');
  reel.left++;action('right');
  if(cue())throw Error('First hint survived input')
 }
 bestRuns[0]=boards[0];bestRuns[1]=boards[1];best=saved;runState.expedition=false;ready()
}`)

// Keep the cue in sync with the actual handoff input window. Once
// airborne on the correct line, another Up would start a trick.
run(`{
 for(const alt of [false,true]){
  runState.expedition=alt;ready();play();runState.usedControls=true;
  const track=courseAt(0);
  for(const start of track.edges.slice(0,-1)){
   const sec=section(start);
   entities.hazards=[];entities.tokens=[];generate(sec);
   const f=line.forks.get(start);
   const command=(s,gap)=>{
    D=s-gap*speedAt(s);speed=speedAt(D);elapsed=timeAt(D);
    return movePrompt(section(D)).cue
   };
   line.pass=0;line.transfer=-1;
   const previous=f.rows[f.rows.indexOf(f.gate)-1];
   if(f.gate.s-previous.s<1.2*speedAt(f.gate.s)&&entities.hazards.some(h=>h.s===previous.s&&h.l===f.gate.l)
      &&command(f.gate.s,1.48)!=='SIDE ROUTE AHEAD')throw Error('Steering into an intervening obstacle');
   if(!command(f.gate.s,.4).endsWith('UP NOW'))throw Error('Missing side cue');
   runner.target=f.gate.l;runner.airTime=.2;
   if(command(f.gate.s,.23))throw Error('Redundant side jump');
   runner.airTime=.30;
   if(command(f.gate.s,.62))throw Error('Second Up would start a trick');
   runner.airTime=.63;
   if(!command(f.gate.s,.48).endsWith('UP NOW'))throw Error('Missed a viable queued jump');
   runner.buffer='up';
   if(command(f.gate.s,.48))throw Error('Repeated a queued jump');
   runner.buffer=null;runner.airTime=0;
   if(command(f.gate.s,.055))throw Error('Expired gate hint');
   f.choice=1;
   if(!command(f.mid.s,.41).endsWith('UP NOW')||command(f.mid.s,.082))throw Error('Late compass hint');
   f.stamp=true;
   if(command(f.mid.s,.38))throw Error('Claimed compass hint');
   const key=transferKey(sec.id);
   if(!command(sec.finish,.82).endsWith('AT LAUNCH')||command(sec.finish,.105))throw Error('Early or late transfer');
   if(command(sec.finish,.38)!==key.toUpperCase()+' NOW'||!lineInput(key)||
      command(sec.finish,.072)!=='TRANSFER LOCKED')throw Error('Wrong transfer key')
  }
 }
 runState.expedition=false;ready()
}`)
console.log('Checked jump, compass and transfer instructions across all rides.')

// A second swipe across the whole channel used to overlap the Down
// gesture for a perfect landing and send the surfer into driftwood.
run(`{
 let checked=0;
 for(const alt of [false,true]){
  runState.expedition=alt;ready();play();
  for(let s=0;section(s).round<4;s=section(s).finish){
   const sec=section(s);
   if(featureMove(sec)!=='LAUNCH')continue;
   entities.hazards=[];entities.tokens=[];generate(sec);
   const {skill,rows}=line.forks.get(sec.start),i=rows.indexOf(skill);
   for(const q of [rows[i-1],rows[i+1]]){
    if(abs(q.l-skill.l)!==1||entities.hazards.some(h=>h.s===q.s&&h.l===q.l))
     throw Error('No single-swipe path at wave launch '+skill.s)
   }
   checked++
  }
 }
 if(checked!==20)throw Error('Expected five wave launches on each lap');
 runState.expedition=false;ready()
}`)

// Follow the optional move in its marked lane, then pass through without
// taking it. An aerial or a duck should still be read by the normal input
// path, and no bike should lift both tires onto a board rail.
run(`{
 const all=new Set();
 for(const alt of [false,true]){
  runState.expedition=alt;
  const expected=alt?
   'WHEELIE TUCK LAUNCH LAUNCH LAUNCH TUCK WHEELIE SKIM TUCK GLIDE WHEELIE GRIND':
   'SLIDE SKIM GRIND LAUNCH SKIM LAUNCH TUCK GRIND TUCK GRIND';
  const order=expected.split(' ');
  for(const take of [false,true])for(const [slot,name] of order.entries()){
   ready();play();
   const sec=section(courseAt(0).edges[slot]);
   generate(sec);
   const f=line.forks.get(sec.start),q=f.skill;
   if(f.move!==name)throw Error('Feature suited to wrong ride '+name);
   all.add(f.move);f.choice=1;
   entities.hazards=[];runState.through=sec.finish;
   elapsed=time=timeAt(q.s)-.31;D=positionAt(time);speed=speedAt(D);
   const wake=name==='LAUNCH',row=entities.tokens.filter(o=>o.l===q.l&&o.s>D&&o.s<=q.s+4*coinGap(q.s)+.001);
   entities.tokens=wake?row.slice():[];
   runner.x=runner.lineX=runner.from=q.l*LANE;runner.target=q.l;
   if(wake){
    if(!movePrompt(section(D)).cue.endsWith('UP NOW'))throw Error('Late water cue');
    runner.x+=1.26;
    if(movePrompt(section(D)).cue.endsWith('UP NOW'))throw Error('Wrong lane for takeoff');
    runner.x=q.l*LANE
   }
   if(take)action(wake?'up':'down');
   let lift=0,wheel=0,contacts=0;
   const sound=audio.fx;
   audio.fx=(type,id,...rest)=>{
    if(type==='wheelDown'){
     if(id!==sec.index||line.wheelie>.061||runner.airTime)throw Error('Early front contact');
     contacts++
    }else sound(type,id,...rest)
   };
   try{for(let n=0;n<102;n++){
    tick(1/120);
    lift=max(lift,line.grind);wheel=max(wheel,line.wheelie);
    if(n===38&&take&&name==='WHEELIE'){
     const paint=draw,hub=bicycleWheel,up=[0,cos(tilt(D)),sin(tilt(D))];
     let front,rear;
     draw=()=>{};
     bicycleWheel=(x,y,z,r,thick)=>{
      const rise=dot3(pointInFrame(M,[x,y,z]),up)-r-(thick>1.34?.0114:0);
      if(z<0)front=rise;else rear=rise
     };
     try{avatar(runner,posture(D))}finally{draw=paint;bicycleWheel=hub}
     if(!(front>.37&&front<.61&&abs(rear)<.006))throw Error('Wheel lift '+front+' / '+rear)
    }
    if(n===29){
     if(wake&&take&&pickupY(row.at(-1))<2.7)throw Error('Flat launch trail');
     const prior=M;
     trackY=height(D);buildingBay=new Map();
     try{
      featureModel(f);
      if(!buildingBay.size||prior!==M||laneSubject||occlusion)throw Error('Missing or leaking '+name);
      for(const batch of buildingBay.values())if(!batch.u.every(Number.isFinite))throw Error('Invalid bonus marker')
     }finally{buildingBay=null}
    }
   }}finally{audio.fx=sound}
   if(contacts!==+(take&&name==='WHEELIE'))throw Error('Front tyre accents '+name);
   if(wake&&(row.length<4||row.some(c=>!c.collected)||line.wake))throw Error('Unreachable wake pickups');
   if(!!f.bonus!==take||line.chain!==+take)throw Error('Missed or duplicated '+name);
   if((name==='GRIND')!==(lift>.162)||line.grind)throw Error('Coping height '+name);
   if((take&&name==='WHEELIE')!==(wheel>.92)||line.wheelie>.002)throw Error('Wheel contact '+name)
  }
 }
 if(all.size!==7)throw Error('Missing feature');
 runState.expedition=false;ready()
}`)
console.log('Rode and bypassed each marked line, including wheelies, slides, glides and grinds.')


