'use strict'
const fs=require('node:fs')
const crypto=require('node:crypto')
const {Game}=require('./loader.cjs')
const {STREAMS}=require('./host.cjs')

const FORMAT='wildshift-replay@1'

function load(file){
 const r=JSON.parse(fs.readFileSync(file,'utf8'));
 if(r.format!==FORMAT)throw Error(file+': expected format '+FORMAT+', found '+r.format);
 return r
}
function digest(replay){return crypto.createHash('sha1').update(JSON.stringify({env:replay.env,frames:replay.frames,events:replay.events})).digest('hex').slice(0,16)}

function* schedule(replay){
 const byFrame=new Map();
 for(const [f,ev] of replay.events||[]){if(!byFrame.has(f))byFrame.set(f,[]);byFrame.get(f).push(ev)}
 let index=0;
 for(const [count,interval] of replay.frames)for(let i=0;i<count;i++,index++)yield {index,interval,events:byFrame.get(index)||[]}
}
function format(replay){
 const {frames,events,...head}=replay,j=JSON.stringify;
 return '{'+Object.entries(head).map(([k,v])=>j(k)+':'+j(v)).join(',\n')+',\n"frames":'+j(frames)+',\n"events":['+
  events.map(e=>'\n'+j(e)).join(',')+(events.length?'\n':'')+']}\n'
}
function frameCount(replay){return replay.frames.reduce((n,[c])=>n+c,0)}

function play(file,replay,opts={}){
 const t0=process.hrtime.bigint();
 const game=new Game(file,replay.env,opts);
 const frames=[game.load()];
 const tLoad=process.hrtime.bigint();
 for(const step of schedule(replay)){
  const f=game.frame(step.interval,step.events);
  frames.push(opts.keepAll===false&&!f.lines&&!f.state?{frame:f.frame,segments:f.segments}:f);
  if(opts.until!==undefined&&step.index>=opts.until)break
 }
 const t1=process.hrtime.bigint();
 return {frames,game,stats:{loadMs:Number(tLoad-t0)/1e6,runMs:Number(t1-tLoad)/1e6,ticks:game.tickCount,errors:game.host.errors,
  simulatedMs:replay.frames.reduce((n,[c,dt])=>n+c*dt,0)}}
}

function frameDigests(frame){
 const out={state:crypto.createHash('sha1')};
 for(const n of STREAMS)out[n]=crypto.createHash('sha1');
 for(const seg of frame.segments){
  out.state.update(seg[0]+':'+seg[1]+';');
  STREAMS.forEach((n,i)=>out[n].update(seg[i+2]+';'))
 }
 const result={};
 for(const k of Object.keys(out))result[k]=k!=='state'&&frame.segments.every((s,i)=>!s[STREAMS.indexOf(k)+2])?'00000000':out[k].digest('hex').slice(0,8);
 return result
}
function summarize(run,replay,file){
 const streams={state:'',...Object.fromEntries(STREAMS.map(n=>[n,'']))};
 for(const f of run.frames){const d=frameDigests(f);for(const k of Object.keys(streams))streams[k]+=d[k]}
 return {format:'wildshift-hashes@1',replay:replay.name,replayDigest:digest(replay),node:process.version,frames:run.frames.length-1,
  ticks:run.stats.ticks,streams}
}

class Builder{
 constructor(name,env={}){this.replay={format:FORMAT,name,env:JSON.parse(JSON.stringify(env)),frames:[],events:[]};this.index=0;this.interval=1000/60}
 get frame(){return this.index}
 rate(hz){this.interval=1000/hz;return this}
 wait(frames,interval=this.interval){
  if(frames<=0)return this;
  const last=this.replay.frames.at(-1);
  if(last&&last[1]===interval)last[0]+=frames;else this.replay.frames.push([frames,interval]);
  this.index+=frames;return this
 }
 seconds(s,interval=this.interval){return this.wait(Math.round(s*1000/interval),interval)}
 event(ev){this.replay.events.push([this.index,ev]);return this}
 keydown(code,extra={}){return this.event({type:'keydown',code,...extra})}
 keyup(code,extra={}){return this.event({type:'keyup',code,...extra})}
 press(code,hold=2){this.keydown(code);this.wait(hold);return this.keyup(code)}
 click(label){return this.event({type:'click',label})}
 swipe(dx,dy,{x=683,y=500,pointerType='touch',frames=3}={}){
  this.event({type:'pointerdown',x,y,pointerType});
  for(let i=1;i<=frames;i++){this.wait(1);this.event({type:'pointermove',x:x+dx*i/frames,y:y+dy*i/frames,pointerType,buttons:1})}
  this.wait(1);return this.event({type:'pointerup',x:x+dx,y:y+dy,pointerType})
 }
 toJSON(){if(this.index===0)throw Error('replay '+this.replay.name+' has no frames');return this.replay}
}

// Closed-loop recording: the policy sees the live game before each frame
// and returns that frame's input events, which become a plain replay.
function record(file,builder,policy,{frames,interval=builder.interval,opts={}}={}){
 const game=new Game(file,builder.replay.env,{...opts,projection:opts.projection||{hooks:{},project:()=>null}});
 game.load();
 const seen=[...schedule(builder.replay)];
 for(const step of seen)game.frame(step.interval,step.events);
 for(let i=0;i<frames;i++){
  const pending=builder.replay.events.filter(([f])=>f===builder.frame).map(([,ev])=>ev);
  const events=policy(game,builder.frame,i)||[];
  for(const ev of events)builder.event(ev);
  game.frame(interval,[...pending,...events]);
  builder.wait(1,interval)
 }
 return game
}

function outcome(game){return Object.entries({mode:'uiState.mode',D:'runState.D',elapsed:'runState.elapsed',score:'runState.score'}).map(([k,e])=>k+' '+game.read(e)).join(', ')+', rng '+game.host.rngCalls()}
function verify(file,replay,expected){
 const game=new Game(file,replay.env,{projection:{hooks:{},project:()=>null}});
 game.load();
 for(const step of schedule(replay))game.frame(step.interval,step.events);
 const got=outcome(game);
 if(got!==expected)throw Error('replay '+replay.name+' does not reproduce its recording: recorded '+expected+', replayed '+got);
 return got
}

module.exports={FORMAT,outcome,verify,load,digest,schedule,format,frameCount,play,summarize,frameDigests,Builder,record}
