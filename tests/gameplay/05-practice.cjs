// Practice must use the real approaches, preserve all progress and start
// again on the same approach. Exercise the entire real picker, including
// one won race, one compass and one crash per ride.
{
 const prior=run('JSON.stringify(journal)'),saved=storage['wildshift.log'];
 const records=[storage['wildshift.best'],storage['wildshift.frontier']];
 run(`{
  for(const wild of [false,true]){
   uiState.mode='dev';choose(wild?'frontier':'coast');
   for(let slot=0;slot<rideList().length;slot++){
    if(uiState.mode!=='rides')choose('rides');choose('ride'+slot);
    const start=D,origin=best,course=courseAt(0),edge=course.edges[slot];
    if(uiState.mode!=='play'||slot!==runState.practice?.slot||distance()||start>edge&&slot)throw Error('Wrong practice entry');
    if(!line.forks.has(edge))throw Error('Practice route missing on entry');
    if(slot&&abs(timeAt(edge)-timeAt(start)-1.79)>1e-6)throw Error('Missing approach');
    while(D<edge+8&&uiState.mode==='play')tick(1/120);
    if(uiState.mode!=='play'||section(D).start!==edge)throw Error('Practice handoff');
    const sec=section(D),f=line.forks.get(edge);
    f.trial=1;f.goal=2;line.trialScore=5;
    f.choice=1;D=f.mid.s;runner.jump=.9;runner.x=f.mid.l*LANE;
    stageTick(section(D),1/120);
    if(!f.stamp||!line.wins)throw Error('Practice disabled the challenge');
    finish();tick(2);play();
    if(!runState.practice||D!==start||runState.record||best!==origin||distance()||line.stamp)throw Error('Wrong practice retry');
    pause();choose('rides');
    if(uiState.mode!=='rides'||uiState.rideCursor!==slot)throw Error('Picker navigation');
   }
  }
  choose('coast');choose('close');
  if(runState.practice||uiState.mode!=='home')throw Error('Stuck in practice mode')
 }`)
 assert.equal(prior,run('JSON.stringify(journal)'))
 assert.equal(storage['wildshift.log'],saved)
 assert.deepEqual([storage['wildshift.best'],storage['wildshift.frontier']],records)
 console.log('All 22 practice entries, retries, race wins and compasses leave tour records intact.')
}
