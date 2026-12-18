'use strict'
const moved={
 uiState:['uiScale','failureShown','titleVisible','insetX','insetY','seen','measureInsets','rideColumns','hover','down','rideCursor','swipe','showFPS','mode'],
 runState:['failureTip','usedControls','record','note','noteTime','lastCoin','combo','through','practice','expedition','score'],
 entities:['particles','hazards','tokens','tracks','vortices','jets']
}

const access=n=>'get '+n+'(){return __real&&'+JSON.stringify(n)+' in __real?__real.'+n+':'+n+'},'+
 'set '+n+'(v){if(__real&&'+JSON.stringify(n)+' in __real)__real.'+n+'=v;else '+n+'=v}'
const holder=(o,names)=>'{const __real=typeof '+o+'==="object"&&'+o+'!==null?'+o+':null;'+
 '__state.'+o+'=__real&&'+JSON.stringify(names)+'.every(n=>n in __real)?__real:{'+names.map(access).join(',')+'};'+
 'if(__state.'+o+'!==__real)__state.native=false}'
const bridge='(()=>{const __state={native:true};'+Object.entries(moved).map(([o,names])=>holder(o,names)).join('')+'return __state})()'
const prelude=Object.keys(moved).map(o=>'const '+o+'=__state.'+o+';').join('')

module.exports={moved,bridge,prelude}
