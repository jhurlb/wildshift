// Every run draws its own obstacles, a rewind keeps them, and seed 0 is the original course.
run(`{
 const source=globalThis.crypto,old=[runState.expedition,uiState.mode];
 let next=0;
 const layout=()=>hazardList().map(h=>[h.s.toFixed(3),h.l,h.type].join()).join('|');
 try{
  globalThis.crypto={getRandomValues:a=>a.fill(next)};
  for(const wild of [false,true]){
   runState.expedition=wild;
   const seen=new Set();
   for(next of [0,1,2,0xffffffff]){
    ready();const first=layout();
    ready();if(layout()!==first)throw Error('A seed must repeat its layout');
    seen.add(first)
   }
   if(seen.size!==4)throw Error('Seeds share a layout');
   next=0;ready();const original=layout();
   globalThis.crypto=undefined;ready();
   if(layout()!==original)throw Error('No random source must give the original layout');
   globalThis.crypto={getRandomValues:a=>a.fill(next)}
  }
  runState.expedition=false;next=77;ready();play();
  for(let i=0;i<120;i++)tick(1/60);
  next=78;finish();runner.fall=1;uiState.mode='over';rewindRun();
  if(uiState.mode!=='rewind')throw Error('Rewind unavailable');
  for(let i=0;i<90;i++)tick(1/60);
  if(runState.seed!==77)throw Error('Rewind changed the layout');
  ready();if(runState.seed!==78)throw Error('A new run kept the old layout')
 }finally{
  globalThis.crypto=source;
  [runState.expedition,uiState.mode]=old;ready()
 }
}`)
console.log('Verified a new obstacle layout per run, repeatable seeds, the original layout at seed 0 and the same layout after a rewind.')
