'use strict'
const {Worker,isMainThread,parentPort}=require('node:worker_threads')
const os=require('node:os')

if(!isMainThread&&parentPort){
 const replays=require('./replay.cjs')
 const {captureFrame}=require('./compare.cjs')
 parentPort.on('message',({id,task})=>{
  try{
   const replay=replays.load(task.replay);
   if(task.kind==='play'){
    const run=replays.play(task.build,replay,{keepAll:false,projection:task.projection});
    parentPort.postMessage({id,result:{frames:run.frames.map(f=>({frame:f.frame,segments:f.segments})),
     stats:{...run.stats,errors:run.stats.errors.map(e=>({name:e.name,message:e.message}))}}})
   }else if(task.kind==='capture'){
    parentPort.postMessage({id,result:captureFrame(task.build,replay,task.frame,task.segment,task.projection)})
   }else throw Error('unknown task '+task.kind)
  }catch(e){parentPort.postMessage({id,error:e?.stack||String(e)})}
 })
}

// Each thread keeps its own process-wide caches (compiled scripts, baked
// audio), so a pool pays the bake once per thread, not once per replay.
class Pool{
 constructor(size=Math.max(1,Math.min(4,os.availableParallelism?.()??os.cpus().length))){
  this.size=size;this.threads=[];this.queue=[];this.waiting=new Map();this.next=0
 }
 start(){
  while(this.threads.length<this.size){
   const t=new Worker(__filename);
   t.busy=false;
   t.on('message',({id,result,error})=>{
    const w=this.waiting.get(id);this.waiting.delete(id);t.busy=false;
    error?w.reject(Object.assign(Error(error),{stack:error})):w.resolve(result);
    this.pump()
   });
   t.on('error',e=>{for(const w of this.waiting.values())w.reject(e);this.waiting.clear()});
   this.threads.push(t)
  }
 }
 run(task){
  this.start();
  return new Promise((resolve,reject)=>{this.queue.push({id:++this.next,task,resolve,reject});this.pump()})
 }
 pump(){
  for(const t of this.threads){
   if(t.busy||!this.queue.length)continue;
   const job=this.queue.shift();
   t.busy=true;this.waiting.set(job.id,job);
   t.postMessage({id:job.id,task:job.task})
  }
 }
 close(){for(const t of this.threads)t.terminate();this.threads=[]}
}

module.exports={Pool}
