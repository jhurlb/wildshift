#!/usr/bin/env node
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const v8=require('node:v8')
const {spawnSync}=require('node:child_process')
const replays=require('./replay.cjs')
const {Game}=require('./loader.cjs')
const {driver}=require('./scenarios.cjs')

const root=path.resolve(__dirname,'../..')
const workloadDir=path.join(__dirname,'perf')
const RIDES=[
 {name:'bmx',tour:'frontier',slot:0,ride:'BMX'},
 {name:'run',tour:'coast',slot:0,ride:'RUN'},
 {name:'kayak',tour:'frontier',slot:3,ride:'KAYAK'},
 {name:'surf',tour:'coast',slot:5,ride:'SURF'},
 {name:'skateboard',tour:'coast',slot:7,ride:'SKATEBOARD'},
 {name:'atv',tour:'coast',slot:6,ride:'ATV'}
]
const WARMUP_S=2,MEASURE_S=8
const LIMITS={time:.03,ride:.06,alloc:.05}
const PARTS=[['tick','tick'],['frame','frame'],['audio','audio.update']]
const NULL_PROJECTION={hooks:{},project:()=>null}

const help=`Wildshift performance budget: game JavaScript time and allocation of a
candidate build against a baseline, on fixed practice-ride workloads.

Usage
  node tests/net/perf.cjs --baseline A.html --candidate B.html [options]
  node tests/net/perf.cjs gen [--build FILE]

Compare
  Runs every workload in tests/net/perf/ on both builds in separate child
  processes (node --single-threaded, so GC and compilation run on the measured
  thread), one at a time, alternating the order (AB, BA, AB, ...). Each child
  loads the build without capture and with a plain (browser-like) global,
  plays each ride's practice start and a ${WARMUP_S} s warm-up, then measures
  ${MEASURE_S} s of steady 60 Hz frames:
    time    CPU time of every frame. The reps replay identical frames, so each
            frame's least time over the reps is summed (the envelope), which
            strips most interference from other processes. The interval is
            the range of the envelope ratio with any one rep of either build
            left out.
    alloc   bytes allocated on the V8 heap over the window (GC profiler), which
            is nearly deterministic: median of the paired rep ratios, with an
            order-statistic interval (all pairs for 5 reps).
  "all" is the six rides together. Exit 1 if, for "all" or any ride:
    time    the whole leave-one-out range is above the limit;
    alloc   the median is above the limit and the interval is above 0.
  The limits sit below the budget (+5% time, +10% allocation) so that a change
  of that size fails on every run, not on half of them.

  --reps N         child pairs (default 5, the least for an allocation interval)
  --rides a,b      only these workloads
  --time-limit P   overall CPU time limit in percent (default ${LIMITS.time*100})
  --ride-limit P   per-ride CPU time limit in percent (default ${LIMITS.ride*100})
  --alloc-limit P  allocation limit in percent, overall and per ride (default ${LIMITS.alloc*100})
  --json           print the verdict, table and raw samples as JSON
  --samples FILE   judge the samples of an earlier --json run instead of running

Gen
  Records the workloads into tests/net/perf/ from --build (default
  Wildshift.html): title, DEVMODE, tour, ride picker, practice start, then a
  closed-loop driver. A driver seed that crashes within the window is skipped.

Workloads (${RIDES.map(r=>r.name).join(', ')})
`

function args(argv){
 const o={_:[]};
 for(let i=0;i<argv.length;i++){
  const a=argv[i];
  if(a==='--json')o.json=true;
  else if(a==='--help'||a==='-h')o.help=true;
  else if(a.startsWith('--'))o[a.slice(2)]=argv[++i];
  else o._.push(a)
 }
 return o
}

function rideName(game){return game.eval('runState.expedition?section(runState.D).wild.ride:routes[section(runState.D).id].ride')}

function makeWorkload(build,spec,seed){
 const b=new replays.Builder('perf-'+spec.name,{seed});
 b.seconds(1.5);
 for(const c of ['KeyD','KeyE','KeyV','KeyM','KeyO','KeyD','KeyE'])b.press(c,2).wait(2);
 b.wait(10);
 if(spec.tour==='frontier')b.press('ArrowRight').wait(10);
 b.press('Enter').wait(10);
 for(let i=0;i<spec.slot;i++)b.press('ArrowRight').wait(3);
 b.press('Enter');
 const start=b.frame,warm=start+WARMUP_S*60,end=warm+MEASURE_S*60;
 const drive=driver({seed});
 let ok=true;
 const game=replays.record(build,b,(g,frame,i)=>{if(i&&g.read('uiState.mode')!=='play')ok=false;return drive(g,frame)},{frames:end-start});
 if(!ok||game.read('uiState.mode')!=='play')return null;
 const ride=rideName(game);
 if(ride!==spec.ride)throw Error(spec.name+': practice slot '+spec.slot+' rides '+ride+', expected '+spec.ride);
 return {...b.toJSON(),ride,window:[warm,end],outcome:replays.outcome(game)}
}

function gen(o){
 const build=path.resolve(o.build||path.join(root,'Wildshift.html'));
 fs.mkdirSync(workloadDir,{recursive:true});
 for(const spec of RIDES.filter(r=>!o.rides||o.rides.split(',').includes(r.name))){
  let w=null,seed=21;
  for(;seed<40&&!w;seed++)w=makeWorkload(build,spec,seed);
  if(!w)throw Error(spec.name+': every driver seed crashed');
  fs.writeFileSync(path.join(workloadDir,spec.name+'.json'),replays.format(w));
  console.log(spec.name+': '+w.ride+', seed '+(seed-1)+', window frames '+w.window.join('-')+', '+w.outcome)
 }
}

function heapUsed(){return v8.getHeapStatistics().used_heap_size}

function measure(build,file){
 const replay=replays.load(file),[from,to]=replay.window;
 const game=new Game(build,replay.env,{capture:false,plainGlobal:true,projection:NULL_PROJECTION});
 game.load();
 const parts={};
 for(const [key,expr] of PARTS){
  let orig;try{orig=game.read(expr)}catch{orig=null}
  if(typeof orig!=='function')continue;
  const acc=parts[key]={ms:0,calls:0},set=game.eval('(f)=>{'+expr+'=f}');
  set(function(){const t=performance.now();try{return orig.apply(this,arguments)}finally{acc.ms+=performance.now()-t;acc.calls++}})
 }
 const steps=[...replays.schedule(replay)];
 for(const s of steps.slice(0,from))game.frame(s.interval,s.events);
 for(const p of Object.values(parts)){p.ms=0;p.calls=0}
 globalThis.gc();
 const profiler=new v8.GCProfiler(),used0=heapUsed(),cpu0=process.cpuUsage(),t0=performance.now();
 const frameWall=[],frameCpu=[];
 profiler.start();
 for(const s of steps.slice(from,to)){
  const w=performance.now(),c=process.cpuUsage();
  game.frame(s.interval,s.events);
  const c1=process.cpuUsage(c);
  frameWall.push(Math.round((performance.now()-w)*1000));frameCpu.push(c1.user+c1.system)
 }
 const wall=performance.now()-t0,cpu=process.cpuUsage(cpu0),used1=heapUsed();
 const gcs=profiler.stop().statistics;
 let freed=0,gcMs=0;
 for(const g of gcs){freed+=g.beforeGC.heapStatistics.usedHeapSize-g.afterGC.heapStatistics.usedHeapSize;gcMs+=g.cost/1000}
 return {ride:replay.ride,frames:to-from,cpuMs:(cpu.user+cpu.system)/1000,wallMs:wall,allocBytes:used1-used0+freed,gcMs,gcs:gcs.length,
  parts,frameWall,frameCpu,outcome:replays.outcome(game),errors:game.host.errors.length}
}

function child(build,names){
 const out={};
 for(const name of names)out[name]=measure(build,path.join(workloadDir,name+'.json'));
 process.stdout.write(JSON.stringify(out))
}

function runChild(build,names){
 const r=spawnSync(process.execPath,['--expose-gc','--single-threaded',__filename,'--child',build,names.join(',')],
  {encoding:'utf8',maxBuffer:1<<26,stdio:['ignore','pipe','inherit']});
 if(r.status!==0)throw Error('perf child failed for '+build+' (exit '+r.status+')');
 return JSON.parse(r.stdout)
}

const median=xs=>{const s=[...xs].sort((a,b)=>a-b),n=s.length;return n%2?s[n>>1]:(s[n/2-1]+s[n/2])/2}
// Order-statistic interval for the median of n paired ratios: the k-th
// smallest and k-th largest, with k the largest rank whose binomial tail
// keeps coverage at or above 90%. Needs no assumption about the noise.
function interval(xs){
 const s=[...xs].sort((a,b)=>a-b),n=s.length;
 let k=0,tail=0,c=1;
 for(let i=0;i<n;i++){
  tail+=c/2**n;
  if(2*tail>.10)break;
  k=i+1;c=c*(n-i)/(i+1)
 }
 return k?[s[k-1],s[n-k]]:[-Infinity,Infinity]
}
// Every rep replays the same frames, so a frame's least time over the reps
// is its cost with the least interference from other processes. Summing
// those minima is far steadier under load than any per-rep total.
function envelope(runs,ride,key){
 const n=runs[0][ride][key].length;let t=0;
 for(let f=0;f<n;f++){let m=Infinity;for(const run of runs)m=Math.min(m,run[ride][key][f]);t+=m}
 return t
}
// Leaving out any one rep of either build gives reps*reps estimates. A
// breach must hold for all of them, so one odd process (a different JIT
// path, a burst of load) can neither cause nor hide a failure.
function leaveOneOut(samples,list,key){
 const drop=runs=>runs.map((_,i)=>runs.filter((_,j)=>j!==i));
 const total=runs=>list.reduce((t,n)=>t+envelope(runs,n,key),0);
 const a=drop(samples.baseline).map(total),b=drop(samples.candidate).map(total),out=[];
 for(const x of a)for(const y of b)out.push(y/x);
 return [Math.min(...out),Math.max(...out)]
}

function compare(o){
 const saved=o.samples&&JSON.parse(fs.readFileSync(o.samples,'utf8'));
 const baseline=saved?saved.baseline:path.resolve(o.baseline),candidate=saved?saved.candidate:path.resolve(o.candidate);
 if(!saved)for(const f of [baseline,candidate])if(!fs.existsSync(f))throw Error('no such build: '+f);
 const reps=saved?saved.reps:+(o.reps||5),names=o.rides?o.rides.split(','):saved?Object.keys(saved.samples.baseline[0]):RIDES.map(r=>r.name);
 if(!(reps>=5))throw Error('--reps must be at least 5');
 for(const n of names)if(!fs.existsSync(path.join(workloadDir,n+'.json')))throw Error('no workload '+n+' in '+workloadDir+' (run gen)');
 const pct=(key,d)=>+(o[key]??d*100)/100;
 const limits={time:pct('time-limit',LIMITS.time),ride:pct('ride-limit',LIMITS.ride),alloc:pct('alloc-limit',LIMITS.alloc)};
 const samples=saved?saved.samples:{baseline:[],candidate:[]},started=Date.now();
 for(let i=0;i<(saved?0:reps);i++){
  const order=i%2?['candidate','baseline']:['baseline','candidate'];
  for(const which of order){
   const t=Date.now();
   samples[which].push(runChild(which==='baseline'?baseline:candidate,names));
   process.stderr.write('rep '+(i+1)+'/'+reps+' '+which+' '+((Date.now()-t)/1000).toFixed(0)+' s\n')
  }
 }
 const rows=[],warnings=[];
 const timeRow=(key,list)=>{
  const a=list.reduce((t,n)=>t+envelope(samples.baseline,n,key),0),b=list.reduce((t,n)=>t+envelope(samples.candidate,n,key),0);
  const totals=samples.baseline.map(run=>list.reduce((t,n)=>t+run[n][key].reduce((x,y)=>x+y,0),0));
  return {baseline:a/1000,candidate:b/1000,ratio:b/a,spread:(Math.max(...totals)-Math.min(...totals))/median(totals)}
 };
 const allocRow=list=>{
  const get=run=>list.reduce((t,n)=>t+run[n].allocBytes,0);
  const a=samples.baseline.map(get),b=samples.candidate.map(get),ratios=a.map((x,i)=>b[i]/x);
  return {baseline:median(a),candidate:median(b),ratio:median(ratios),ci:interval(ratios),spread:(Math.max(...a)-Math.min(...a))/median(a)}
 };
 for(const n of ['all',...names]){
  const list=n==='all'?names:[n];
  rows.push({ride:n,frames:list.reduce((t,r)=>t+samples.baseline[0][r].frames,0),
   time:{...timeRow('frameCpu',list),ci:leaveOneOut(samples,list,'frameCpu')},wall:timeRow('frameWall',list),alloc:allocRow(list)});
  if(n==='all')continue;
  const oa=samples.baseline[0][n].outcome,ob=samples.candidate[0][n].outcome,recorded=replays.load(path.join(workloadDir,n+'.json')).outcome;
  if(oa!==recorded)warnings.push(n+': the baseline does not reproduce the recorded workload ('+oa+' / recorded '+recorded+'); rerun gen');
  if(oa!==ob)warnings.push(n+': the workload ends differently on the two builds, so it is not the same work ('+oa+' / '+ob+')');
  for(const s of [...samples.baseline,...samples.candidate])if(s[n].errors){warnings.push(n+': the game reported errors');break}
 }
 const breaches=[];
 for(const r of rows){
  r.fail=[];
  for(const [m,limit] of [['time',r.ride==='all'?limits.time:limits.ride],['alloc',limits.alloc]]){
   const x=r[m];
   if(m==='time'?x.ci[0]>1+limit:x.ratio>1+limit&&x.ci[0]>1){r.fail.push(m);breaches.push(r.ride+' '+m+' +'+((x.ratio-1)*100).toFixed(1)+'% (limit '+(limit*100).toFixed(0)+'%)')}
  }
 }
 const parts=names.map(n=>{
  const p={ride:n};
  for(const [key] of PARTS){
   const ms=w=>samples[w].map(run=>run[n].parts[key]?.ms).filter(x=>x!==undefined);
   const a=ms('baseline'),b=ms('candidate'),frames=samples.baseline[0][n].frames;
   p[key]=a.length===reps&&b.length===reps?{baseline:median(a)/frames,candidate:median(b)/frames}:null
  }
  return p
 });
 const result={baseline,candidate,reps,limits,rows,parts,warnings,breaches,pass:!breaches.length,seconds:saved?saved.seconds:(Date.now()-started)/1000};
 if(o.json){result.samples=samples;console.log(JSON.stringify(result))}
 else print(result);
 return result.pass
}

function print(r){
 const pct=x=>(x>=1?'+':'')+((x-1)*100).toFixed(1)+'%';
 const ci=c=>Number.isFinite(c[0])?pct(c[0])+'..'+pct(c[1]):'n/a';
 const pad=(s,n)=>String(s).padEnd(n),lpad=(s,n)=>String(s).padStart(n);
 console.log('baseline  '+r.baseline+'\ncandidate '+r.candidate+'\n'+r.reps+' rep pairs, '+r.seconds.toFixed(0)+' s. Limits: time +'+(r.limits.time*100)+'% overall, +'+
  (r.limits.ride*100)+'% per ride; allocation +'+(r.limits.alloc*100)+'%. Time breaches need the whole interval above the limit, allocation breaches the median above it and the interval above 0.\n');
 console.log(pad('ride',11)+lpad('cpu ms/frame',14)+lpad('change',8)+lpad('interval',16)+lpad('wall',8)+lpad('alloc MB/s',14)+lpad('change',8)+lpad('interval',16)+lpad('rep spread',12)+'  verdict');
 for(const x of r.rows){
  console.log(pad(x.ride,11)+lpad((x.time.baseline/x.frames).toFixed(2)+' > '+(x.time.candidate/x.frames).toFixed(2),14)+lpad(pct(x.time.ratio),8)+lpad(ci(x.time.ci),16)+
   lpad(pct(x.wall.ratio),8)+lpad((x.alloc.baseline/x.frames*6e-5).toFixed(0)+' > '+(x.alloc.candidate/x.frames*6e-5).toFixed(0),14)+lpad(pct(x.alloc.ratio),8)+lpad(ci(x.alloc.ci),16)+
   lpad((x.time.spread*100).toFixed(0)+'%/'+(x.alloc.spread*100).toFixed(1)+'%',12)+'  '+(x.fail.length?'FAIL '+x.fail.join(', '):'ok'))
 }
 console.log('\ncpu ms/frame: per-frame least CPU time over the reps, summed. rep spread: range of single-rep\ntotals on the baseline (time/alloc), i.e. the noise the envelope removes.');
 console.log('\nwall ms/frame by part, median over reps (baseline > candidate)');
 console.log(pad('ride',11)+PARTS.map(([k])=>lpad(k,16)).join(''));
 for(const p of r.parts)console.log(pad(p.ride,11)+PARTS.map(([k])=>lpad(p[k]?p[k].baseline.toFixed(2)+' > '+p[k].candidate.toFixed(2):'-',16)).join(''));
 for(const w of r.warnings)console.log('warning: '+w);
 console.log('\n'+(r.pass?'PASS: within the performance budget':'FAIL: '+r.breaches.join('; ')))
}

function main(){
 const argv=process.argv.slice(2);
 if(argv[0]==='--child')return child(argv[1],argv[2].split(','));
 const o=args(argv);
 if(o.help||!argv.length){process.stdout.write(help);return}
 if(o._[0]==='gen')return gen(o);
 if(!o.samples&&(!o.baseline||!o.candidate)){process.stderr.write(help);process.exit(2)}
 process.exitCode=compare(o)?0:1
}
main()
