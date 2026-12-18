'use strict'
const hooks={tick:'tick',fx:'audio.fx'}

const run={mode:'uiState.mode',D:'D',time:'time',elapsed:'elapsed',speed:'speed',score:'runState.score',record:'runState.record',best:'best',combo:'runState.combo',lastCoin:'runState.lastCoin',note:'runState.note',noteTime:'runState.noteTime',through:'runState.through',usedControls:'runState.usedControls',failureTip:'runState.failureTip',
 muted:'muted',expedition:'runState.expedition',practice:'runState.practice',prevTime:'prevTime',trackY:'trackY',seed:'seed'}
const world={hazards:'entities.hazards',tokens:'entities.tokens',particles:'entities.particles',line:'line',runner:'runner',cam:'cam',pal:'pal',skyState:'skyState',courses:'courses',frontierLaps:'frontierLaps',warningTimes:'warningTimes',tracks:'entities.tracks',vortices:'entities.vortices',jets:'entities.jets',
 exhaustLight:'exhaustLight',railHeat:'railHeat',tumbleContact:'tumbleContact',bendSample:'bendSample',rewardTraffic:'rewardTraffic',animalContact:'animalContact',buildingBay:'buildingBay',fractureFrames:'fractureFrames'}
const progress={journal:'journal',bestRuns:'bestRuns',runResult:'runResult',viewTour:'viewTour',boardOrigin:'boardOrigin',shieldStyle:'shieldStyle',shieldOrigin:'shieldOrigin',shieldDraft:'shieldDraft',shieldTime:'shieldTime'}
const interfaceState={swipe:'uiState.swipe',titleVisible:'uiState.titleVisible',seen:'uiState.seen',hover:'uiState.hover',down:'uiState.down',uiScale:'uiState.uiScale',insetX:'uiState.insetX',insetY:'uiState.insetY',measureInsets:'uiState.measureInsets',rideCursor:'uiState.rideCursor',rideColumns:'uiState.rideColumns',dev:'dev',hot:'hot',failureShown:'uiState.failureShown'}
const display={W:'W',H:'H',ss:'ss',quality:'quality',detail:'detail',geomDetail:'geomDetail',frameCost:'frameCost',frameCount:'frameCount',fastFrames:'fastFrames',refreshMs:'refreshMs',showFPS:'uiState.showFPS',displayFPS:'displayFPS',frameSum:'frameSum',totalFrames:'totalFrames',
 qualityDwell:'qualityDwell',occlusion:'occlusion',layer:'layer',animalPass:'animalPass',suitLight:'suitLight',laneSubject:'laneSubject',viewStamp:'viewStamp'}

const fields=Object.entries({...run,...world,...progress,...interfaceState,...display})

// Rewind frames are snapshots: each one is hashed once, when it is first
// seen, instead of on every tick for the 2.5 s it stays in the reel.
function project(env){
 const out={};
 for(const [name,expr] of fields)out[name]=env.get(expr);
 const reel=env.get('reel');
 out.reel={...reel,frames:env.memo(reel.frames)};
 return out
}

module.exports={hooks,project,names:{run:Object.keys(run),world:Object.keys(world),progress:Object.keys(progress),interfaceState:Object.keys(interfaceState),display:Object.keys(display),snapshots:['reel']}}
