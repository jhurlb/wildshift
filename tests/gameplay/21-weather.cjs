// Daylight on the approaches may vary, but the named events should
// still be visible at the gates. Catch lights leaking into other rides.
run(`{
 const saved=runState.expedition;
 for(const wild of [false,true]){
  runState.expedition=wild;ready();play();
  for(let lap=0,d=0;lap<3;lap++){
   const edges=courseAt(d).edges;
   for(const s of edges.slice(0,-1)){
    D=s||startD;speed=speedAt(D);extend();
    const sec=section(D),f=line.forks.get(sec.start);
    if(!f?.incident)continue;
    f.fx=1;D=f.event[1].s;trackY=height(D);time=elapsed=timeAt(D);
    weather(D);
    const w=skyState,i=sec.index;
    if(wild&&i===10&&(w.day>.01||w.snowfall<=.1||w.deck[2]<.2))throw Error('Polar lights hidden');
    if(wild&&i===9&&w.snowfall<.91)throw Error('No snow in whiteout');
    if(wild&&i===0&&w.lamps[0]<.9)throw Error('Yard lights failed');
    if((wild?i===11:sec.id===7)&&(w.lamps[0]||w.blackout!==1))throw Error('Lamp pools during outage');
    if(!wild&&sec.id===6&&(w.day>.02||w.grid!==1||w.lamps[1]!==40||w.lamps[2]!==8.36))
     throw Error('No night sprint or floodlights');
    if(!wild&&sec.id===7){
     if(f.feeder<=f.to+10||(f.feeder-s)%60!==5||f.feeder>=f.event[0].s)throw Error('Fault off the tram span');
     if(streetBulb(0xffcc68)!==0x0b1116)throw Error('Live shop in the blackout');
     const emit=draw,lights=[];
     draw=(mesh,x,y,z,w,h,l,c,g)=>{if(mesh===sphere&&g===3.93)lights.push(c)};
     try{crossingSignal(1,false);crossingSignal(-1,true)}finally{draw=emit}
     if(lights.join()!==[0xff9d14,0xff3819].join())throw Error('Wrong caution or stop in the outage')
    }
    // Leave no unsubmitted geometry in the weather test's cover grid.
    const frame=M,mask=occlusion,pass=layer,emit=draw;
    draw=()=>{};
    try{if(!f.slides)incidentScene(sec,f)}finally{draw=emit}
    if(M!==frame||occlusion!==mask||layer!==pass)throw Error('Leaked event state '+f.incident);
    f.fx=0;weather(D);
    if(w.blackout||w.grid||streetBulb(0xffcc68)!==0xffcc68)throw Error('Power did not recover')
   }
   d=edges.at(-1)+1
  }
 }
 runState.expedition=saved;ready()
}`)
console.log('Checked lamp outages, weather cues and event state on both tours across three laps.')

// Keep rain local to a front and to the uncovered part of the course.
run(`{
 const saved=[runState.expedition,quality,detail,geomDetail,draw,weatherBand.shower];
 try{
  for(const tour of [false,true]){
   runState.expedition=tour;ready();play();
   for(let lap=0,start=0;lap<3;lap++){
    const route=courseAt(start),e=route.edges;
    for(let i=0;i<e.length-1;i++){
     let clear=false,wet=false;
     for(let j=0;j<99;j++){
      D=mix(e[i],e[i+1],(j+.42)/99);elapsed=time=timeAt(D);weather(D);
      const sec=section(D),f=skyState.front;
      if(![f.rain,f.snowfall,f.glow,f.wet,...skyState.storm,...skyState.deck].every(Number.isFinite))
       throw Error('Invalid weather at '+D);
      if((tour?[5,6].includes(sec.index):[5,8].includes(sec.id))&&(f.rain||f.snowfall||f.wet))
       throw Error('Weather leaked into a dry or underwater stretch at '+D);
      if((f.rain>0||f.snowfall>.63)&&skyState.deck[2]!==0)
       throw Error('Sun visible through precipitation at '+D);
      if(!tour&&!i&&!lap&&j===0&&(f.rain||skyState.deck[2]!==1))throw Error('Overcast start');
      if(f.rain>.18)wet=true;
      if(f.rain<.01)clear=true
     }
     if((tour?i===11:i===3||!i)&&(!wet||!clear))throw Error('No wet/dry contrast at '+e[i])
    }
    start=route.finish
   }
  }
  runState.expedition=false;ready();play();
  D=mix(courseAt(0).lake,courseAt(0).dive,.497);elapsed=time=timeAt(D);speed=speedAt(D);extend();
  entities.hazards=[];entities.tokens=[];
  const f=line.forks.get(section(D).start);
  let count=0,showers=false;
  weatherBand.shower=()=>{showers=true;saved[5]();showers=false};
  draw=(o,x,y,z,w,h,d,c,g,...etc)=>{
   if(showers&&g===-.82){
    const [px,py,pz]=pointInFrame(M,[x,y,z]);
    const water=height(D-pz)-trackY+waveY(px,D-pz,time);
    if(abs(py-water)>.037)throw Error('Splash detached from water');
    count++
   }
   saved[4](o,x,y,z,w,h,d,c,g,...etc)
  };
  for(const tier of [0,3]){
   quality=tier;geomDetail=detail=tier?1:.12;
   f.choice=0;count=0;frame(1/60);
   if(skyState.shelter>.05||!count)throw Error('No exposed water contacts');
   f.choice=1;count=0;frame(1/60);
   if(skyState.shelter<.96||count)throw Error('Rain passed through grotto')
  }
 }finally{
  [runState.expedition,quality,detail,geomDetail,draw,weatherBand.shower]=saved;
  ready()
 }
}`)
console.log('Verified weather over three laps of both routes and rain contacts on exposed and covered water at both detail extremes.')

