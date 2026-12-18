'use strict'
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const crypto=require('node:crypto')
const {Host,STREAMS}=require('./host.cjs')
const {Sink,Walker,Memo}=require('./hash.cjs')
const {bridge,prelude}=require('./moved.cjs')

// Node reports a rejection nobody handled only after the synchronous run
// returns, so it cannot be placed in a frame. It is counted, not hashed,
// and kept from ending the process as it would by default.
const unhandled=[]
process.on('unhandledRejection',reason=>unhandled.push(reason))

const compiled=new Map()
const builds=new Map()

// Scripts are compiled once per distinct source and shared by every context,
// with the document URL and HTML line offset a browser would report.
function readBuild(file){
 file=path.resolve(file);
 const stat=fs.statSync(file),key=file+':'+stat.mtimeMs+':'+stat.size;
 if(builds.has(key))return builds.get(key);
 const html=fs.readFileSync(file,'utf8'),scripts=[];
 const re=/<script>([\s\S]*?)<\/script>/g;
 let m,line=0,last=0;
 while((m=re.exec(html))){
  for(let i=last;i<m.index;i++)if(html.charCodeAt(i)===10)line++;
  last=m.index;
  const open=m.index+'<script>'.length;
  let lineOffset=line;for(let i=m.index;i<open;i++)if(html.charCodeAt(i)===10)lineOffset++;
  const source=m[1],digest=crypto.createHash('sha1').update(source).digest('hex');
  scripts.push({source,digest,lineOffset,sdk:source.includes('OpenGameClient')})
 }
 const build={file,scripts,digest:crypto.createHash('sha1').update(html).digest('hex').slice(0,16)};
 builds.set(key,build);
 return build
}
function compile(s,url){
 const key=s.digest+':'+s.lineOffset+':'+url;
 let script=compiled.get(key);
 if(!script){script=new vm.Script(s.source,{filename:url,lineOffset:s.lineOffset});compiled.set(key,script)}
 return script
}

function loadProjection(file){
 const resolved=require.resolve(path.resolve(file||path.join(__dirname,'projection.cjs')));
 return require(resolved)
}

class Game{
 constructor(file,env={},opts={}){
  this.build=readBuild(file);
  this.projection=opts.projection&&typeof opts.projection==='object'?opts.projection:loadProjection(opts.projection);
  this.host=new Host(env,{plainGlobal:opts.plainGlobal});
  // Off only for performance runs: records and state are not hashed, so the
  // time spent is the game's own plus the mocks', not the net's.
  this.capture=opts.capture!==false;
  if(!this.capture)for(const n of STREAMS)this.host.streams[n].rec=()=>{};
  this.frameIndex=-1;
  this.dumpFrame=opts.dumpFrame;
  this.captureState=opts.captureState;
  this.captured=null;
  this.segments=[];
  this.walker=new Walker(this.host.labels);
  this.getters=new Map();
  this.env=this.makeEnv();
  this.tickCount=0
 }

 makeEnv(){
  const game=this;
  return {
   get(name){return game.getter(name)()},
   has(name){try{game.getter(name)();return true}catch(e){if(e?.name==='ReferenceError')return false;throw e}},
   memo:items=>new Memo(items),
   realm:()=>game.host.realm
  }
 }
 getter(expr){
  let g=this.getters.get(expr);
  if(!g){g=this.compile('()=>('+expr+')');this.getters.set(expr,g)}
  return g
 }
 bridged(){
  if(this.moved===undefined){
   const state=vm.runInContext(bridge,this.host.ctx);
   this.moved=state.native?null:{state,evaluate:vm.runInContext('(__state,__code)=>{'+prelude+'return eval(__code)}',this.host.ctx)}
  }
  return this.moved
 }
 compile(source){
  const m=this.bridged();
  return m?vm.runInContext('(__state)=>{'+prelude+'return '+source+'}',this.host.ctx)(m.state):vm.runInContext(source,this.host.ctx)
 }

 load(){
  const host=this.host;
  host.createContext('wildshift:'+path.basename(this.build.file));
  this.walker.plain=host.realm.Object.prototype;
  this.beginFrame('load');
  for(const s of this.build.scripts){
   if(s.sdk)continue;
   host.pending=null;
   const script=compile(s,host.options.url);
   try{script.runInContext(host.ctx)}catch(e){host.report(e)}
  }
  this.installHooks();
  this.segment('load');
  return this.endFrame()
 }

 installHooks(){
  const game=this,hooks=this.projection.hooks||{};
  const swap=(expr,make)=>{
   let original;
   try{original=this.getter(expr)()}catch{original=undefined}
   if(typeof original!=='function')throw Error('net harness: hook '+expr+' is not a function in '+this.build.file+'; update hooks in the projection file');
   const set=vm.runInContext('(f)=>{'+expr+'=f}',this.host.ctx);
   set(make(original))
  };
  if(hooks.tick)swap(hooks.tick,orig=>function(dt){
   const r=orig.apply(this,arguments);
   game.tickCount++;
   game.segment('t'+(game.ticksInFrame++));
   return r
  });
  const fx=this.host.streams.fx;
  if(hooks.fx)swap(hooks.fx,orig=>function(){fx.rec('fx',arguments);return orig.apply(this,arguments)})
 }

 stateDigest(){
  const value=this.projection.project(this.env);
  const record={rng:this.host.rngCalls(),state:value};
  if(this.captureState&&this.captureState.frame===this.frameIndex&&this.captureState.segment===this.segments.length)
   this.captured=this.walker.list(record);
  const sink=new Sink();
  this.walker.hash(sink,record);
  return sink.digest()
 }

 beginFrame(){
  this.segments=[];this.ticksInFrame=0;
  const dump=this.dumpFrame===this.frameIndex;
  for(const n of STREAMS)this.host.streams[n].lines=dump?[]:null;
  this.lines=dump?[]:null
 }
 segment(label){
  if(!this.capture){this.segments.push([label]);return}
  const streams=this.host.streams,seg=[label,this.stateDigest()];
  for(const n of STREAMS){
   const s=streams[n];
   seg.push(s.sink.digest());
   if(s.lines){for(const l of s.lines)this.lines.push([this.segments.length,label,n,l]);s.lines=[]}
  }
  this.segments.push(seg)
 }
 endFrame(){
  const out={frame:this.frameIndex,segments:this.segments};
  if(this.lines)out.lines=this.lines;
  if(this.captured){out.state=this.captured;this.captured=null}
  for(const n of STREAMS)this.host.streams[n].lines=null;
  this.lines=null;
  return out
 }

 frame(interval,events=[]){
  const host=this.host;
  this.frameIndex++;
  this.beginFrame();
  const target=host.now+interval;
  let ran=host.runTasks(target);
  host.now=target;
  if(host.audio){host.audio.pump();ran+=host.runTasks(target)}
  if(ran)this.segment('tasks');
  if(events.length){
   for(const ev of events)host.enter(()=>host.input(ev));
   this.segment('input')
  }
  if(host.runRaf())this.segment('post');
  if(host.runIdle())this.segment('idle');
  if(!this.segments.length)this.segment('idle');
  return this.endFrame()
 }

 read(expr){return this.getter(expr)()}
 eval(code){
  const m=this.bridged();
  return m?m.evaluate(m.state,code):vm.runInContext(code,this.host.ctx)
 }
}

module.exports={Game,readBuild,loadProjection,unhandled}
