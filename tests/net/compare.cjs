'use strict'
const {Game}=require('./loader.cjs')
const {STREAMS}=require('./host.cjs')
const {schedule,frameDigests}=require('./replay.cjs')
const {bitsOf}=require('./hash.cjs')

function segmentDiff(a,b){
 const n=Math.max(a.segments.length,b.segments.length);
 for(let i=0;i<n;i++){
  const x=a.segments[i],y=b.segments[i];
  if(!x||!y||x[0]!==y[0])return {segment:i,label:[x?.[0]??'(none)',y?.[0]??'(none)'],streams:x&&y?STREAMS.filter((s,k)=>x[k+2]!==y[k+2]):[],state:true,structure:true};
  const streams=STREAMS.filter((s,k)=>x[k+2]!==y[k+2]);
  if(streams.length||x[1]!==y[1])return {segment:i,label:[x[0],y[0]],streams,state:x[1]!==y[1],structure:false}
 }
 return null
}

function where(frame,seg,ticksBefore,label){
 const tick=/^t\d+$/.test(label)?ticksBefore+Number(label.slice(1)):null;
 return {frame:frame===-1?'load':frame,segment:seg,phase:label,tick}
}

function numberNote(text){
 const n=Number(text);
 if(text==='-0')return ' (bits '+bitsOf(-0)+')';
 return text!==''&&!Number.isNaN(n)||text==='NaN'?' (bits '+bitsOf(text==='NaN'?NaN:n)+')':''
}
function stateDifferences(a,b,limit=8){
 const other=new Map(b),mine=new Set(),out=[];
 for(const [p,x] of a){
  mine.add(p);
  if(!other.has(p))out.push({path:'$'+p,a:x+numberNote(x),b:'(missing)'});
  else if(other.get(p)!==x)out.push({path:'$'+p,a:x+numberNote(x),b:other.get(p)+numberNote(other.get(p))});
  if(out.length>=limit)return out
 }
 for(const [p,y] of b)if(!mine.has(p)){out.push({path:'$'+p,a:'(missing)',b:y+numberNote(y)});if(out.length>=limit)break}
 return out
}
function firstLineDifference(a,b,context=2){
 const n=Math.max(a.length,b.length);
 for(let i=0;i<n;i++){
  if(a[i]===b[i])continue;
  return {record:i,a:a[i]??'(no record)',b:b[i]??'(no record)',before:a.slice(Math.max(0,i-context),i),countA:a.length,countB:b.length}
 }
 return null
}

// Replays only as far as the divergent frame, capturing raw records and the
// state listing there; runs are deterministic, so this reproduces the frame.
function captureFrame(file,replay,frame,segment,projection){
 frame=frame==='load'?-1:frame;
 const g=new Game(file,replay.env,{projection,dumpFrame:frame,captureState:{frame,segment}});
 let f=g.load();
 if(frame>=0)for(const step of schedule(replay)){f=g.frame(step.interval,step.events);if(step.index>=frame)break}
 return {lines:f.lines||[],state:f.state||null}
}
function explain(fa,fb,hit,fields=8){
 const out={};
 for(const s of hit.streams){
  const pick=f=>f.lines.filter(l=>l[0]===hit.segment&&l[2]===s).map(l=>l[3]);
  out[s]=firstLineDifference(pick(fa),pick(fb))
 }
 if(hit.state&&fa.state&&fb.state)out.state=stateDifferences(fa.state,fb.state,fields);
 return out
}
function detail(fileA,fileB,replay,hit,opts){
 return explain(captureFrame(fileA,replay,hit.frame,hit.segment,opts.projectionA),captureFrame(fileB,replay,hit.frame,hit.segment,opts.projectionB),hit,opts.fields)
}

function divergenceAt(fa,fb,ticks){
 const d=segmentDiff(fa,fb);
 if(!d)return null;
 const label=d.label[0]===d.label[1]?d.label[0]:d.label.join(' vs ');
 return {...where(fa.frame,d.segment,ticks,d.label[0]),phase:label,streams:d.streams,state:d.state,structure:d.structure}
}
function tickCount(f){return f.segments.filter(s=>/^t\d+$/.test(s[0])).length}
function firstDivergence(framesA,framesB){
 let ticks=0;
 const n=Math.min(framesA.length,framesB.length);
 for(let i=0;i<n;i++){
  const hit=divergenceAt(framesA[i],framesB[i],ticks);
  if(hit)return {hit,frames:i};
  ticks+=tickCount(framesA[i])
 }
 if(framesA.length!==framesB.length)return {hit:{frame:'end',segment:0,phase:'end',tick:null,streams:[],state:false,structure:true},frames:n};
 return {hit:null,frames:n-1,ticks}
}

function compareBuilds(fileA,fileB,replay,opts={}){
 const t0=process.hrtime.bigint();
 const a=new Game(fileA,replay.env,{projection:opts.projectionA}),b=new Game(fileB,replay.env,{projection:opts.projectionB});
 let fa=a.load(),fb=b.load(),ticks=0,frames=0,hit=null;
 const check=()=>{
  hit=divergenceAt(fa,fb,ticks);
  if(hit)return true;
  ticks+=tickCount(fa);
  return false
 };
 if(!check()){
  for(const step of schedule(replay)){
   fa=a.frame(step.interval,step.events);fb=b.frame(step.interval,step.events);frames++;
   if(check())break
  }
 }
 const ms=Number(process.hrtime.bigint()-t0)/1e6;
 if(!hit)return {equal:true,frames,ticks,ms,errors:[a.host.errors.length,b.host.errors.length]};
 hit.detail=opts.detail===false?null:detail(fileA,fileB,replay,hit,opts);
 return {equal:false,frames,ticks,ms,divergence:hit}
}

function compareExpected(file,replay,expected,run){
 const keys=Object.keys(expected.streams);
 for(let f=0;f<run.frames.length;f++){
  const d=frameDigests(run.frames[f]),bad=keys.filter(k=>expected.streams[k].slice(f*8,f*8+8)!==d[k]);
  if(bad.length){
   const segs=run.frames[f].segments.map(s=>s[0]).join(',');
   return {equal:false,divergence:{frame:f===0?'load':f-1,streams:bad.filter(k=>k!=='state'),state:bad.includes('state'),phases:segs}}
  }
 }
 if(expected.frames!==run.frames.length-1)return {equal:false,divergence:{frame:'end',note:'expected '+expected.frames+' frames, ran '+(run.frames.length-1)}};
 return {equal:true}
}

module.exports={compareBuilds,compareExpected,firstDivergence,captureFrame,explain,stateDifferences,firstLineDifference}
