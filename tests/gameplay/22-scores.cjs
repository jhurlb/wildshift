// Points, records and the displaced tenth place all rewind together.
run(`{
 const old=bestRuns.slice();
 try{
  const seed=Array.from({length:10},(_,j)=>({metres:100-j*7,coins:1,style:0,peak:2}));
  storeRuns(false,seed);storeRuns(true,[]);
  runState.expedition=false;ready();play();
  for(let i=0;i<180;i++){entities.hazards=[];entities.tokens=[];tick(1/120)}
  link('VAULT SPIN',3,true);link('PERFECT TRANSFER',10);
  const n=pointsNow();
  if(line.style!==175||n!==distance()+5*runState.score+175)throw Error('Score breakdown');
  openGameScores.length=0;
  finish();finishScore();
  if(JSON.stringify(openGameScores)!==JSON.stringify([['coast',n,{combo:line.peak}]]))throw Error('OpenGame coast score');
  if(runResult.rank!==1||topPoints(false)!==n||readRuns(false).length!==10||readRuns(true).length)throw Error('Rank');
  uiState.mode='over';choose('scores');choose('frontierScores');
  if(!viewTour||runState.expedition)throw Error('Board changed active tour');
  choose('scoreBack');rewindRun();
  if(uiState.mode!=='rewind'||JSON.stringify(readRuns(false))!==JSON.stringify(seed))throw Error('Lost last place');
  for(let i=0;i<160;i++)tick(1/120);
  if(line.style||pointsNow()>=n||runResult)throw Error('Leaked score');
  ready(0);play();runState.score=5000;finish();
  if(topPoints(false)!==105)throw Error('Practice leaked');
  runState.expedition=true;ready();play();runState.score=68;finish();
  if(topPoints(true)!==340||topPoints(false)!==105)throw Error('Separate scores');
  if(openGameScores.length!==2||openGameScores[1][0]!=='frontier'||openGameScores[1][1]!==340)throw Error('OpenGame boards');
  saveValue(runKey(true),'[{"metres":2},{"coins":"3"},null]');
  if(readRuns(true).length)throw Error('Invalid records accepted');
  storeRuns(true,seed);viewTour=true;uiState.mode='scores';
  frame(1/60)
 }finally{
  storeRuns(false,old[0]);storeRuns(true,old[1]);runState.expedition=false;ready()
 }
}`)
console.log('Verified points, OpenGame submissions, separate top tens, tenth-place restoration, practice, tour switching and corrupt saves.')

