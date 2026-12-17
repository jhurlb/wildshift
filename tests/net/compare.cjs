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
function detail(fileA,fileB,replay,hit,opts){
 const frame=hit.frame==='load'?-1:hit.frame;
 const capture={frame,segment:hit.segment};
 const runTo=(file,projection)=>{
  const g=new Game(file,replay.env,{projection,dumpFrame:frame,captureState:capture});
  let f=g.load();
  if(frame>=0)for(const step of schedule(replay)){f=g.frame(step.interval,step.events);if(step.index>=frame)break}
  return f
 };
 const fa=runTo(fileA,opts.projectionA),fb=runTo(fileB,opts.projectionB);
 const out={};
 for(const s of hit.streams){
  const pick=f=>(f.lines||[]).filter(l=>l[0]===hit.segment&&l[2]===s).map(l=>l[3]);
  out[s]=firstLineDifference(pick(fa),pick(fb))
 }
 if(hit.state&&fa.state&&fb.state)out.state=stateDifferences(fa.state,fb.state,opts.fields||8);
 return out
}

function compareBuilds(fileA,fileB,replay,opts={}){
 const t0=process.hrtime.bigint();
 const a=new Game(fileA,replay.env,{projection:opts.projectionA}),b=new Game(fileB,replay.env,{projection:opts.projectionB});
 let fa=a.load(),fb=b.load(),ticks=0,frames=0,hit=null;
 const check=()=>{
  const d=segmentDiff(fa,fb);
  if(d){
   const label=d.label[0]===d.label[1]?d.label[0]:d.label.join(' vs ');
   hit={...where(fa.frame,d.segment,ticks,d.label[0]),phase:label,streams:d.streams,state:d.state,structure:d.structure};
   return true
  }
  ticks+=fa.segments.filter(s=>/^t\d+$/.test(s[0])).length;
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

module.exports={compareBuilds,compareExpected,stateDifferences,firstLineDifference}
