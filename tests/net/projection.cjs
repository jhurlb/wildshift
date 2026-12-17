'use strict'
const hooks={tick:'tick',fx:'audio.fx'}

const run=['mode','D','time','elapsed','speed','score','record','best','combo','lastCoin','note','noteTime','through','usedControls','failureTip',
 'muted','expedition','practice','prevTime','trackY','seed']
const world=['hazards','tokens','particles','line','runner','cam','pal','skyState','courses','frontierLaps','warningTimes','tracks','vortices','jets',
 'exhaustLight','railHeat','tumbleContact','bendSample','rewardTraffic','animalContact','buildingBay','fractureFrames']
const progress=['journal','bestRuns','runResult','viewTour','boardOrigin','shieldStyle','shieldOrigin','shieldDraft','shieldTime']
const interfaceState=['swipe','titleVisible','seen','hover','down','uiScale','insetX','insetY','measureInsets','rideCursor','rideColumns','dev','hot','failureShown']
const display=['W','H','ss','quality','detail','geomDetail','frameCost','frameCount','fastFrames','refreshMs','showFPS','displayFPS','frameSum','totalFrames',
 'qualityDwell','occlusion','layer','animalPass','suitLight','laneSubject','viewStamp']

// Rewind frames are snapshots: each one is hashed once, when it is first
// seen, instead of on every tick for the 2.5 s it stays in the reel.
function project(env){
 const out={};
 for(const name of [...run,...world,...progress,...interfaceState,...display])out[name]=env.get(name);
 const reel=env.get('reel');
 out.reel={...reel,frames:env.memo(reel.frames)};
 return out
}

module.exports={hooks,project,names:{run,world,progress,interfaceState,display,snapshots:['reel']}}
