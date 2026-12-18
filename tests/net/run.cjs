#!/usr/bin/env node
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const replays=require('./replay.cjs')
const {compareBuilds,compareExpected,firstDivergence,explain}=require('./compare.cjs')
const {Pool}=require('./pool.cjs')
const {scenarios}=require('./scenarios.cjs')
const {DEFAULTS}=require('./host.cjs')
const {loadProjection,unhandled}=require('./loader.cjs')

const root=path.resolve(__dirname,'../..')
const help=`Wildshift no-gameplay-change net: deterministic headless replays of a built game.

Usage: node tests/net/run.cjs <command> [replays...] [options]

Commands
  check [replays...]    Run each replay on --build. With --against, run the second
                        build side by side in the same process and stop at the first
                        divergence: frame, tick, phase, stream, and the first differing
                        record or state field with both values. Without --against,
                        compare with the hashes recorded in --expected.
  record [replays...]   Run each replay on --build and write <expected>/<name>.hashes.json.
  play <replay>         Run one replay on --build and print timing and final state.
    --dump-frame N|load   print every captured record of that frame, by phase
    --dump-state N:S      print the state listing after segment S of frame N
  gen [scenarios...]    Record the scripted scenarios as replays in --replays.
  list                  List scenarios and replays.

  A replay argument is a file path or a name in --replays. With none, every
  replay in --replays is used.

Options
  --build FILE                built game (default: Wildshift.html at the repo root)
  --against FILE              second build for check
  --projection FILE           state projection for --build (default tests/net/projection.cjs)
  --against-projection FILE   state projection for --against (default: --projection)
  --expected DIR              recorded hashes (default tests/net/expected)
  --replays DIR               replay directory (default tests/net/replays)
  --no-detail                 report the divergent frame without replaying it for records
  --fields N                  state fields to list at a divergence (default 8)
  --jobs N                    worker threads for check and record (default: up to 4 by
                              CPU count; 1 runs in-process, comparing builds in lockstep)
  --json                      print results as JSON

Replay format (${replays.FORMAT})
  {"format":"${replays.FORMAT}","name":"...","env":{...},
   "frames":[[count,intervalMs],...],"events":[[frame,event],...]}
  env (all optional; defaults shown):
    seed ${DEFAULTS.seed}               Math.random seed (sfc32), per context
    viewport {width:${DEFAULTS.viewport.width},height:${DEFAULTS.viewport.height},dpr:${DEFAULTS.viewport.dpr}}
    storage {}  session {}  initial localStorage and sessionStorage strings
    openGame true        install the OpenGame stub (the SDK script is never run)
    start ${DEFAULTS.start}              performance.now() during load, in ms
    audio true           provide AudioContext and OfflineAudioContext
    sampleRate ${DEFAULTS.sampleRate}     AudioContext rate
    worker true          provide Worker (run in-process); false takes the idle-callback path
    decodeMs ${DEFAULTS.decodeMs}         decodeAudioData latency; workerMs ${DEFAULTS.workerMs} per worker reply
    decodeFail false     every decodeAudioData call rejects with an EncodingError
    idleBudgetMs ${DEFAULTS.idleBudgetMs}      timeRemaining() in idle callbacks
    hardwareConcurrency ${DEFAULTS.hardwareConcurrency}  maxTouchPoints ${DEFAULTS.maxTouchPoints}  activated false
    insets {top,right,bottom,left}  safe-area padding seen by getComputedStyle(#ui)
  events:
    {"type":"keydown"|"keyup","code":"ArrowLeft","key"?,"repeat"?,"shift"?,"ctrl"?,"alt"?,"meta"?,"target"?}
    {"type":"pointerdown"|"pointermove"|"pointerup"|"pointercancel","x","y","pointerType"?:"mouse"|"touch"|"pen",
     "id"?,"primary"?,"buttons"?,"target"?}
    {"type":"touchstart"|"touchmove"|"touchend"|"touchcancel","touches":[{"id","x","y"}],"changed"?,"target"?}
    {"type":"click","label":"PLAY"}             button found by aria-label
    {"type":"resize","width","height","dpr"?}  {"type":"blur"} {"type":"focus"}
    {"type":"visibilitychange","hidden":true}    while hidden, rAF callbacks wait
    {"type":"event","target":"canvas","name":"webglcontextlost","cancelable":true,"fields":{}}
    target: "canvas" (default for pointer/touch), "window", "document", "body",
            "active" (default for keys), {"label":"..."} or {"id":"..."}

Frame model
  Load runs every inline script of the build in a fresh vm context (the OpenGame SDK
  block is skipped). Each replay frame then: advances the virtual clock by its
  interval, running due timers, worker replies, decode results and audio "ended"
  events in time order (phase "tasks"); dispatches its input events in order
  (phase "input"); runs the queued requestAnimationFrame callbacks with the frame
  time (phases "t0".."tN" end after each game tick, "post" after the rest of the
  frame); then runs idle callbacks (phase "idle"). Microtasks drain after every
  task and callback. AudioContext time advances in 128-sample quanta while running.

Streams (hashed per phase; numbers by exact 64-bit pattern, typed arrays by bytes)
  state    canonical projection of game state (see projection.cjs) plus the
           Math.random call count, after each phase
  gl       every WebGL2 call and its arguments
  audio    node creation, properties, params and automation, connections,
           start/stop with times and buffer contents, context state changes
  fx       every audio.fx(...) cue
  dom      element creation, property, style and attribute writes, calls
  storage  localStorage and sessionStorage writes
  og       OpenGame stub calls
  log      uncaught errors (name and message) and console output

Library
  replay.cjs   Builder (wait, seconds, rate, keydown, press, click, swipe, event),
               record(build, builder, policy, {frames}) for closed-loop scripts,
               play(build, replay, opts) -> per-frame segments
  compare.cjs  compareBuilds(a, b, replay, opts), compareExpected(...)
  loader.cjs   Game(build, env, {projection, dumpFrame, captureState, capture, plainGlobal}): load(),
               frame(intervalMs, events), read(expr), eval(code)
`

function parse(argv){
 const o={_:[]};
 for(let i=0;i<argv.length;i++){
  const a=argv[i];
  if(a==='--help'||a==='-h')o.help=true;
  else if(a==='--json')o.json=true;
  else if(a==='--no-detail')o.noDetail=true;
  else if(a.startsWith('--')){const v=argv[++i];if(v===undefined)throw Error('missing value for '+a);o[a.slice(2).replace(/-([a-z])/g,(m,c)=>c.toUpperCase())]=v}
  else o._.push(a)
 }
 return o
}

function replayFiles(o,names){
 const dir=path.resolve(o.replays||path.join(__dirname,'replays'));
 if(!names.length)return fs.readdirSync(dir).filter(f=>f.endsWith('.json')).sort().map(f=>path.join(dir,f));
 return names.map(n=>fs.existsSync(n)?path.resolve(n):path.join(dir,n.endsWith('.json')?n:n+'.json'))
}

function printDivergence(name,r){
 const d=r.divergence,lines=[];
 const at=d.frame==='load'?'load':'frame '+d.frame;
 lines.push(name+': DIVERGED at '+at+', phase '+d.phase+(d.tick!==null&&d.tick!==undefined?' (tick '+d.tick+')':'')+
  ', after '+r.frames+' frames, '+(r.ms/1000).toFixed(1)+' s');
 if(d.structure)lines.push('  phases differ: '+d.phase);
 if(d.streams?.length)lines.push('  streams: '+d.streams.join(', '));
 if(d.state)lines.push('  state differs');
 for(const [k,v] of Object.entries(d.detail||{})){
  if(!v){lines.push('  '+k+': no record difference captured');continue}
  if(k==='state'){
   if(!v.length)lines.push('  state: digests differ but listings match (memoized snapshot differs)');
   v.forEach((f,i)=>{lines.push('  state field '+f.path+(i?'':' (first)')+':');lines.push('    A: '+f.a);lines.push('    B: '+f.b)})
  }else{
   lines.push('  '+k+' record '+v.record+' of '+v.countA+' (B has '+v.countB+'):');
   for(const b of v.before)lines.push('       '+b);
   lines.push('    A: '+v.a);lines.push('    B: '+v.b)
  }
 }
 return lines.join('\n')
}

function settings(o){
 const projectionA=o.projection&&path.resolve(o.projection);
 return {
  build:path.resolve(o.build||path.join(root,'Wildshift.html')),
  against:o.against&&path.resolve(o.against),
  projectionA,projectionB:o.againstProjection?path.resolve(o.againstProjection):projectionA,
  expected:path.resolve(o.expected||path.join(__dirname,'expected')),
  fields:o.fields?+o.fields:8,detail:!o.noDetail,
  jobs:o.jobs!==undefined?Math.max(1,+o.jobs):undefined
 }
}
function expectedFor(c,replay,quiet){
 const exp=path.join(c.expected,replay.name+'.hashes.json');
 if(!fs.existsSync(exp))throw Error('no recorded hashes for '+replay.name+' at '+exp+'; run record first or pass --against');
 const expected=JSON.parse(fs.readFileSync(exp,'utf8'));
 if(expected.replayDigest!==replays.digest(replay))throw Error(exp+' was recorded for a different version of '+replay.name);
 if(expected.node!==process.version&&!quiet)console.log('note: hashes were recorded with Node '+expected.node+', this is '+process.version);
 return expected
}
function describe(name,r,o){
 if(o.json)return;
 if(r.against===false){
  console.log(r.equal?name+': matches recorded hashes, '+r.frames+' frames, '+(r.ms/1000).toFixed(1)+' s':
   name+': DIVERGED from recorded hashes at frame '+r.divergence.frame+(r.divergence.note?' ('+r.divergence.note+')':'')+
   ', streams: '+[...(r.divergence.state?['state']:[]),...(r.divergence.streams||[])].join(', ')+(r.divergence.phases?', phases '+r.divergence.phases:'')+
   '\n  rerun with --against <reference build> for the tick, record and field');
  return
 }
 console.log(r.equal?name+': identical, '+r.frames+' frames, '+r.ticks+' ticks, '+(r.ms/1000).toFixed(1)+' s':printDivergence(name,r))
}

function checkSerial(o,c,files){
 const results=[];
 for(const file of files){
  const replay=replays.load(file);
  let r;
  if(c.against)r={...compareBuilds(c.build,c.against,replay,{projectionA:c.projectionA,projectionB:c.projectionB,detail:c.detail,fields:c.fields})};
  else{
   const expected=expectedFor(c,replay,o.json);
   const run=replays.play(c.build,replay,{keepAll:false,projection:c.projectionA});
   r={...compareExpected(c.build,replay,expected,run),frames:run.frames.length-1,ms:run.stats.loadMs+run.stats.runMs,against:false}
  }
  describe(replay.name,r,o);
  results.push({replay:replay.name,...r})
 }
 return results
}

async function checkParallel(o,c,files){
 const pool=new Pool(c.jobs);
 try{
  const jobs=files.map(async file=>{
   const replay=replays.load(file),t0=Date.now();
   if(!c.against){
    const expected=expectedFor(c,replay,o.json);
    const run=await pool.run({kind:'play',build:c.build,replay:file,projection:c.projectionA});
    return {replay,r:{...compareExpected(c.build,replay,expected,run),frames:run.frames.length-1,ms:run.stats.loadMs+run.stats.runMs,against:false}}
   }
   const [a,b]=await Promise.all([pool.run({kind:'play',build:c.build,replay:file,projection:c.projectionA}),pool.run({kind:'play',build:c.against,replay:file,projection:c.projectionB})]);
   const {hit,frames,ticks}=firstDivergence(a.frames,b.frames);
   if(!hit)return {replay,r:{equal:true,frames,ticks,ms:Date.now()-t0}};
   if(c.detail&&hit.frame!=='end'){
    const task=(build,projection)=>pool.run({kind:'capture',build,replay:file,frame:hit.frame,segment:hit.segment,projection});
    const [ca,cb]=await Promise.all([task(c.build,c.projectionA),task(c.against,c.projectionB)]);
    hit.detail=explain(ca,cb,hit,c.fields)
   }
   return {replay,r:{equal:false,frames,ticks,ms:Date.now()-t0,divergence:hit}}
  });
  const results=[];
  for(const job of jobs){const {replay,r}=await job;describe(replay.name,r,o);results.push({replay:replay.name,...r})}
  return results
 }finally{pool.close()}
}

async function check(o,files){
 const c=settings(o),t0=Date.now();
 const results=(c.jobs??Math.min(files.length*(c.against?2:1),new Pool().size))>1?await checkParallel(o,c,files):checkSerial(o,c,files);
 if(o.json)console.log(JSON.stringify(results,null,1));
 else if(files.length>1)console.log(results.filter(r=>r.equal).length+'/'+results.length+' replays unchanged ('+((Date.now()-t0)/1000).toFixed(1)+' s)');
 return results.every(r=>r.equal)?0:1
}

async function record(o,files){
 const c=settings(o);
 fs.mkdirSync(c.expected,{recursive:true});
 const parallel=(c.jobs??new Pool().size)>1&&files.length>1,pool=parallel?new Pool(c.jobs):null;
 try{
  const runs=files.map(file=>parallel?pool.run({kind:'play',build:c.build,replay:file,projection:c.projectionA}):null);
  for(let i=0;i<files.length;i++){
   const replay=replays.load(files[i]);
   const run=parallel?await runs[i]:replays.play(c.build,replay,{keepAll:false,projection:c.projectionA});
   if(run.stats.errors.length)console.log(replay.name+': '+run.stats.errors.length+' uncaught errors, first: '+run.stats.errors[0].name+': '+run.stats.errors[0].message);
   const out=path.join(c.expected,replay.name+'.hashes.json');
   fs.writeFileSync(out,JSON.stringify(replays.summarize(run,replay,c.build),null,1)+'\n');
   console.log(replay.name+': recorded '+(run.frames.length-1)+' frames, '+run.stats.ticks+' ticks to '+path.relative(process.cwd(),out)+
    ' ('+((run.stats.loadMs+run.stats.runMs)/1000).toFixed(1)+' s)')
  }
 }finally{pool?.close()}
 return 0
}

function playOne(o,files){
 if(files.length!==1)throw Error('play takes one replay');
 const build=path.resolve(o.build||path.join(root,'Wildshift.html'));
 const replay=replays.load(files[0]);
 const dumpFrame=o.dumpFrame===undefined?undefined:o.dumpFrame==='load'?-1:+o.dumpFrame;
 let captureState;
 if(o.dumpState){const [f,s]=o.dumpState.split(':');captureState={frame:f==='load'?-1:+f,segment:+(s||0)}}
 const until=Math.max(dumpFrame??-1,captureState?.frame??-1);
 const run=replays.play(build,replay,{keepAll:false,dumpFrame,captureState,projection:o.projection&&path.resolve(o.projection),until:until>=0?until:undefined});
 const g=run.game,s=run.stats;
 if(dumpFrame!==undefined){
  const f=run.frames.find(x=>x.frame===dumpFrame);
  for(const [i,label] of f.segments.map((x,i)=>[i,x[0]])){
   console.log('== segment '+i+' '+label+' state '+f.segments[i][1]);
   for(const l of f.lines.filter(l=>l[0]===i))console.log('  '+l[2].padEnd(7)+' '+l[3])
  }
 }
 if(captureState){
  const f=run.frames.find(x=>x.frame===captureState.frame);
  if(!f?.state)throw Error('frame '+captureState.frame+' has no segment '+captureState.segment);
  for(const [p,v] of f.state)console.log('$'+p+' = '+v)
 }
 if(dumpFrame===undefined&&!captureState){
  const summary={replay:replay.name,frames:run.frames.length-1,ticks:s.ticks,simulatedS:+(s.simulatedMs/1000).toFixed(2),loadS:+(s.loadMs/1000).toFixed(2),runS:+(s.runMs/1000).toFixed(2),
   realtime:+(s.simulatedMs/s.runMs).toFixed(2),mode:g.read('uiState.mode'),distance:g.read('runState.D'),score:g.read('runState.score'),errors:s.errors.map(e=>e.name+': '+e.message)};
  console.log(o.json?JSON.stringify(summary):Object.entries(summary).map(([k,v])=>k.padEnd(10)+' '+(Array.isArray(v)?JSON.stringify(v):v)).join('\n'))
 }
 return 0
}

function gen(o,names){
 const build=path.resolve(o.build||path.join(root,'Wildshift.html'));
 const dir=path.resolve(o.replays||path.join(__dirname,'replays'));
 fs.mkdirSync(dir,{recursive:true});
 for(const name of names.length?names:Object.keys(scenarios)){
  if(!scenarios[name])throw Error('unknown scenario '+name+'; known: '+Object.keys(scenarios).join(', '));
  const t=Date.now(),made=scenarios[name].make(build),replay=made.replay;
  replay.about=scenarios[name].about;
  const result=made.outcome?replays.verify(build,replay,made.outcome):'';
  const file=path.join(dir,name+'.json');
  fs.writeFileSync(file,replays.format(replay));
  console.log(name+': '+replays.frameCount(replay)+' frames, '+replay.events.length+' events -> '+path.relative(process.cwd(),file)+(result?', ends '+result:'')+' ('+((Date.now()-t)/1000).toFixed(1)+' s)')
 }
 return 0
}

async function main(argv){
 const o=parse(argv);
 const [cmd,...rest]=o._;
 if(o.help||!cmd){console.log(help);return cmd||o.help?0:2}
 if(o.projection)loadProjection(o.projection);
 if(cmd==='check')return await check(o,replayFiles(o,rest));
 if(cmd==='record')return await record(o,replayFiles(o,rest));
 if(cmd==='play')return playOne(o,replayFiles(o,rest));
 if(cmd==='gen')return gen(o,rest);
 if(cmd==='list'){
  for(const [k,v] of Object.entries(scenarios))console.log('scenario '+k.padEnd(14)+' '+v.about);
  for(const f of replayFiles(o,[]))console.log('replay   '+path.relative(process.cwd(),f));
  return 0
 }
 console.error('unknown command '+cmd+'\n');console.log(help);return 2
}

main(process.argv.slice(2)).then(code=>{process.exitCode=code},e=>{console.error(e.message);process.exitCode=2})
process.on('beforeExit',()=>{
 if(unhandled.length)console.log('note: '+unhandled.length+' unhandled promise rejection(s) in game code (not hashed): '+unhandled.slice(0,3).map(String).join('; '));
 unhandled.length=0
})
