// Exercise the standalone game with in-memory DOM, Web Audio and WebGL calls.
// These tests cover the simulation and controls. They do not time GPU work.
const fs=require('fs'), vm=require('vm'),assert=require('node:assert/strict')
const event={}, storage={}, pressed={},queue=[]
// Seed 0 is the original obstacle layout, which these tests were written against.
Object.defineProperty(global,'crypto',{configurable:true,writable:true,value:{getRandomValues:a=>a.fill(0)}})
global.innerWidth=1366;global.innerHeight=768;global.devicePixelRatio=1
let densityUploads=0,bufferId=0,nextId=0,bakedSize=0,mipCount=0,bufferTarget=0
const meshBuffers=new Map(),staticUsage=35044
function captureBuffer(target,data,usage){
 if(usage===staticUsage)meshBuffers.set(bufferTarget,data)
 else if(!data.every(Number.isFinite))throw Error("Non-finite graphics buffer")
}
const mock=new Proxy({
 STATIC_DRAW:staticUsage,createBuffer:()=>++bufferId,
 bindBuffer:(kind,buffer)=>{bufferTarget=buffer},
 bufferData:captureBuffer,
 texImage3D(target,level,format,w,h,d,border,layout,type,data){
  assert.deepEqual([level,w,h,d,border],[0,256,256,256,0])
  assert(data instanceof Uint8Array&&data.length===w*h*d)
  let low=255,high=0
  for(let i=0;i<data.length;i+=197){
   low=Math.min(low,data[i]);high=Math.max(high,data[i])
  }
  assert(low<60&&high>192,'Missing variation in the 3D turbulence field')
  densityUploads++
 },
 texStorage2D(target,levels,format,w,h){assert.equal(w,h);bakedSize=w;mipCount=levels},
 getShaderParameter:()=>true,getProgramParameter:()=>true,getParameter:()=>8192,FRAMEBUFFER_COMPLETE:36053,checkFramebufferStatus:()=>36053},{get:(s,k)=>s[k]||(()=>++nextId)})
const addEventListener=(k,f)=>event[k]=f
global.window=global;global.localStorage={getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v};global.addEventListener=addEventListener;global.requestAnimationFrame=f=>{queue.push(f)}
global.document={getElementById:()=>({getContext:()=>mock,style:{},appendChild(){},append(){},addEventListener,setPointerCapture(){}}),createElement:()=>({setAttribute(k,t){pressed[t]=this},style:{},addEventListener(){},remove(){}}),addEventListener}
let samples=0,rendered=[],ambient=[],streetSources=[],fieldSources=[],impacts=[]
function param(){return {value:0,setValueAtTime(v,t){assert(Number.isFinite(v+t));this.value=v},exponentialRampToValueAtTime(v,t){assert(v>0&&Number.isFinite(v+t))},setTargetAtTime(v,t){assert(Number.isFinite(v+t));this.value=v}}}
let listening=null
const boostVoices=[]
function source(){return {playbackRate:param(),pan:param(),gain:param(),threshold:param(),ratio:param(),knee:param(),attack:param(),release:param(),frequency:param(),delayTime:param(),connect(node){this.output=node},start(t,offset=0){
 if(listening){listening.push(this);this.startTime=t}
 samples++;this.offset=offset
 if((this.buffer?.sampleRate===14700||this.buffer?.sampleRate===22050)&&this.buffer.length===Math.round(3.29*this.buffer.sampleRate))boostVoices.push(this)
 if(this.buffer?.sampleRate===32000&&ambient.includes(this.buffer.getChannelData(0)))streetSources.push(this)
 if(this.buffer?.sampleRate===16000)fieldSources.push(this)
 if(this.buffer?.sampleRate===22050&&this.buffer.length===Math.round(22050*1.55))impacts.push(this)
},stop(){this.stopped=true}}}
let device;
global.AudioContext=class {
constructor(){device=this;this.currentTime=0;this.sampleRate=44100;this.createStereoPanner=this.createDynamicsCompressor=this.createOscillator=this.createGain=this.createBiquadFilter=this.createBufferSource=this.createDelay=source}
createBuffer(channels,length,sampleRate){let data=new Float32Array(length);if(sampleRate===24000)rendered.push(data);return {sampleRate,length,getChannelData:()=>data}}
}
// Exercise an upgrade with separate personal bests and an unlocked jacket.
Object.assign(storage,{
 'wildshift.shield':'1','skybreak.best':'14','skybreak.frontier':'876','skybreak.mute':'1',
 'skybreak.log':JSON.stringify({stamps:1,coat:1,duels:2,flow:4})
})
let run=s=>vm.runInThisContext(s)
// The bundled SDK needs a real page, so tests skip it and use this stub.
const openGameScores=global.openGameScores=[]
global.OpenGame={og:{init:async()=>{},ready(){},leaderboard:board=>({submit(value,meta){openGameScores.push([board,value,meta]);return Promise.resolve({ok:true})}})}}
