const scenes=[
 {name:'title-coast',setup:()=>{},skip:0,render:2,expect:'home'},
 {name:'title-frontier',setup:()=>{choose('frontier')},skip:0,render:2,expect:'home'}
]
// A practice start lands 1.79 s before the transfer. 140 frames puts the
// rider about half a second into the ride, before its first obstacle row.
for(const [tour,wild,count] of [['coast',false,10],['frontier',true,12]])
 for(let slot=0;slot<count;slot++)scenes.push({
  name:`${tour}-ride-${String(slot).padStart(2,'0')}`,
  setup:([wild,slot])=>{runState.expedition=wild;ready();uiState.mode='rides';choose('ride'+slot)},
  args:[wild,slot],skip:140,render:2,expect:'play'
 })
for(const [tour,wild,crash] of [['coast',false,184],['frontier',true,164]])scenes.push(
 {name:`${tour}-crash`,setup:wild=>{runState.expedition=wild;ready();play()},args:wild,skip:crash,render:2,expect:'fall'},
 {name:`${tour}-over`,setup:()=>{},skip:100,render:1,expect:'over'},
 {name:`${tour}-rewind`,setup:()=>{rewindRun()},skip:30,render:2,expect:'rewind'},
 {name:`${tour}-resume`,setup:()=>{},skip:60,render:1,expect:'play'}
)
scenes.forEach((scene,i)=>scene.seed=1+i)
module.exports=scenes
