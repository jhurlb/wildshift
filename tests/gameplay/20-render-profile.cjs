// Measure the actual WebGL commands issued by the renderer over a
// repeatable course sample. This is a work count, independent of GPU speed.
if(process.argv.includes('--profile')){
 let stats
 const submitted=(n,count)=>{
  assert(Number.isSafeInteger(count)&&count>0)
  stats.calls++;stats.instances+=count;stats.triangles+=n*count/3
 }
 mock.drawElementsInstanced=(type,n,format,offset,count)=>submitted(n,count)
 mock.drawArraysInstanced=(type,start,n,count)=>submitted(n,count)
 console.log('Mean per frame, including shadows, effects and HUD')
 console.log('Tier | Ride | Draws | Instances | Triangles')
 const newRides=run('frontierCourse(0).edges.slice(0,-1).map(s=>s+124)')
 for(const tier of [3,0])for(const wild of [false,true])for(const start of wild?newRides:run('courses[0].edges.slice(0,-1).map(s=>s?s+124:42)')){
  stats={calls:0,instances:0,triangles:0}
  run(`{
   runState.expedition=${wild};ready();play();runner.age=1;runState.usedControls=true;uiState.showFPS=false;
   quality=${tier};geomDetail=detail=quality?1:.12;
   for(let j=17;j<117;j++){
    D=${start}+j*.73;speed=speedAt(D);time=elapsed=timeAt(D);
    extend();frame(1/60)
   }
  }`)
  console.log([tier,run('(section(D).wild||routes[section(D).id]).ride'),...Object.values(stats).map(n=>Math.round(n/100))].join(' | '))
 }
}

