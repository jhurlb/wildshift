'use strict'
const crypto=require('node:crypto')
const {viewBytes}=require('./hash.cjs')

const paramSpecs={
 gain:{gain:1},
 bufferSource:{playbackRate:1,detune:0},
 oscillator:{frequency:440,detune:0},
 biquadFilter:{frequency:350,Q:1,gain:0,detune:0},
 stereoPanner:{pan:0},
 delay:{delayTime:0},
 dynamicsCompressor:{threshold:-24,knee:30,ratio:12,attack:.003,release:.25},
 constantSource:{offset:1},
 convolver:{},waveShaper:{},analyser:{},channelSplitter:{},channelMerger:{},destination:{}
}
const nodeDefaults={
 bufferSource:{buffer:null,loop:false,loopStart:0,loopEnd:0},
 oscillator:{type:'sine'},biquadFilter:{type:'lowpass'},
 convolver:{buffer:null,normalize:true},waveShaper:{curve:null,oversample:'none'},
 dynamicsCompressor:{reduction:0},destination:{maxChannelCount:2}
}

function audioError(realm,name,message){const e=new realm.Error(message);e.name=name;return e}

class Audio{
 constructor(host){this.host=host;this.stream=host.streams.audio;this.nodes=0;this.buffers=0;this.starts=0;this.contexts=[];this.sources=new Set()}
 rec(op,...args){this.stream.rec(op,args)}

 install(global){
  const audio=this,host=this.host,realm=host.realm;
  function AudioContext(options){
   if(!new.target)throw new realm.Error("Failed to construct 'AudioContext': Please use the 'new' operator");
   return audio.context(false,options?.sampleRate||host.options.sampleRate,2)
  }
  function OfflineAudioContext(a,b,c){
   if(!new.target)throw new realm.Error("Failed to construct 'OfflineAudioContext': Please use the 'new' operator");
   const o=typeof a==='object'?a:{numberOfChannels:a,length:b,sampleRate:c};
   return audio.context(true,o.sampleRate,o.numberOfChannels,o.length)
  }
  global.AudioContext=AudioContext;global.OfflineAudioContext=OfflineAudioContext
 }

 context(offline,sampleRate,channels,length){
  const audio=this,host=this.host,realm=host.realm;
  if(!(sampleRate>=3000&&sampleRate<=768000))throw audioError(realm,'NotSupportedError','sampleRate '+sampleRate+' is outside the supported range');
  const id=(offline?'oac#':'ac#')+(this.contexts.length+1);
  const ctx={};
  const st={id,offline,sampleRate,state:offline?'suspended':host.activated?'running':'suspended',accum:0,since:host.now};
  host.labels.set(ctx,id);
  this.contexts.push({ctx,st});
  const frames=()=>{
   if(offline)return 0;
   const ms=st.accum+(st.state==='running'?host.now-st.since:0);
   return Math.floor(ms*sampleRate/1000/128)*128
  };
  const setState=s=>{
   if(st.state===s)return;
   if(st.state==='running')st.accum+=host.now-st.since;
   st.state=s;st.since=host.now;
   audio.rec('state',ctx,s);
   host.fire(ctx,'statechange',{})
  };
  const promise=()=>{let ok,no;const p=new realm.Promise((a,b)=>{ok=a;no=b});return {p,ok,no}};
  Object.defineProperties(ctx,{
   sampleRate:{value:sampleRate,enumerable:true},
   currentTime:{get:()=>frames()/sampleRate,enumerable:true},
   state:{get:()=>st.state,enumerable:true},
   baseLatency:{value:offline?0:256/sampleRate},outputLatency:{value:0},
   length:{value:offline?length:undefined},
   onstatechange:{set:f=>host.events.handler(ctx,'statechange',f),get:()=>null},
   addEventListener:{value:(t,f,o)=>host.events.listen(ctx,t,f,o)},
   removeEventListener:{value:(t,f,o)=>host.events.unlisten(ctx,t,f,o)},
   resume:{value(){
    audio.rec('resume',ctx);
    const q=promise();
    if(st.state==='closed'){q.no(audioError(realm,'InvalidStateError','Cannot resume a closed AudioContext'));return q.p}
    const attempt=()=>{if(host.activated||offline){if(st.state!=='closed')setState('running');q.ok()}else host.onActivation(attempt)};
    host.queue(0,attempt,'audio resume');
    return q.p
   }},
   suspend:{value(){
    audio.rec('suspend',ctx);
    const q=promise();
    host.queue(0,()=>{if(st.state!=='closed')setState('suspended');q.ok()},'audio suspend');
    return q.p
   }},
   close:{value(){audio.rec('close',ctx);const q=promise();host.queue(0,()=>{setState('closed');q.ok()},'audio close');return q.p}},
   createBuffer:{value:(n,len,rate)=>audio.buffer(ctx,n,len,rate)},
   decodeAudioData:{value(data,success,failure){
    audio.rec('decode',ctx,data?.byteLength);
    const q=promise();
    host.queue(host.options.decodeMs,()=>{
     let b;
     try{
      if(host.options.decodeFail)throw Error('Unable to decode audio data');
      b=audio.decode(ctx,data,sampleRate)
     }catch(e){
      const err=audioError(realm,'EncodingError',e.message);
      if(typeof failure==='function')failure(err);
      q.no(err);return
     }
     if(typeof success==='function')success(b);
     q.ok(b)
    },'decodeAudioData');
    return q.p
   }},
   startRendering:{value(){audio.rec('startRendering',ctx);const q=promise();host.queue(0,()=>q.ok(audio.buffer(ctx,channels,length,sampleRate)),'startRendering');return q.p}},
   createPeriodicWave:{value:(re,im,o)=>{const w={};host.labels.set(w,'wave#'+(++audio.nodes));audio.rec('periodicWave',w,re,im,o);return w}}
  });
  for(const [method,kind] of [['createGain','gain'],['createBufferSource','bufferSource'],['createOscillator','oscillator'],['createBiquadFilter','biquadFilter'],
   ['createStereoPanner','stereoPanner'],['createDelay','delay'],['createDynamicsCompressor','dynamicsCompressor'],['createConstantSource','constantSource'],
   ['createConvolver','convolver'],['createWaveShaper','waveShaper'],['createAnalyser','analyser'],['createChannelSplitter','channelSplitter'],['createChannelMerger','channelMerger']])
   Object.defineProperty(ctx,method,{value:(...args)=>audio.node(ctx,st,kind,args)});
  Object.defineProperty(ctx,'destination',{value:audio.node(ctx,st,'destination',[]),enumerable:true});
  Object.defineProperty(ctx,'listener',{value:{}});
  audio.rec('context',ctx,offline,sampleRate,channels,length);
  st.frames=frames;
  return ctx
 }

 param(node,label,name,value){
  const audio=this,realm=this.host.realm,p={};
  const check=(method,args,checks)=>{
   for(const a of args)if(typeof a!=='number'||!Number.isFinite(a))throw new realm.TypeError("Failed to execute '"+method+"' on 'AudioParam': The provided value is non-finite.");
   if(checks)checks()
  };
  const time=(method,t)=>{if(t<0)throw new realm.RangeError("Failed to execute '"+method+"' on 'AudioParam': The start time provided ("+t+") is less than the minimum bound (0).")};
  const id=label+'.'+name;
  this.host.labels.set(p,id);
  Object.defineProperties(p,{
   value:{get:()=>value,set:v=>{audio.rec('value',p,v);if(Number.isFinite(+v))value=+v},enumerable:true},
   defaultValue:{value},
   setValueAtTime:{value(v,t){audio.rec('setValueAtTime',p,v,t);check('setValueAtTime',[v,t],()=>time('setValueAtTime',t));return p}},
   linearRampToValueAtTime:{value(v,t){audio.rec('linearRampToValueAtTime',p,v,t);check('linearRampToValueAtTime',[v,t],()=>time('linearRampToValueAtTime',t));return p}},
   exponentialRampToValueAtTime:{value(v,t){
    audio.rec('exponentialRampToValueAtTime',p,v,t);
    check('exponentialRampToValueAtTime',[v,t],()=>{
     time('exponentialRampToValueAtTime',t);
     if(Math.abs(v)<1.40130e-45)throw new realm.RangeError("Failed to execute 'exponentialRampToValueAtTime' on 'AudioParam': The float target value provided ("+v+") should not be in the range (-1.40130e-45, 1.40130e-45).")
    });return p
   }},
   setTargetAtTime:{value(v,t,c){
    audio.rec('setTargetAtTime',p,v,t,c);
    check('setTargetAtTime',[v,t,c],()=>{time('setTargetAtTime',t);if(c<0)throw new realm.RangeError("Failed to execute 'setTargetAtTime' on 'AudioParam': Time constant must be non-negative.")});return p
   }},
   setValueCurveAtTime:{value(curve,t,d){audio.rec('setValueCurveAtTime',p,curve,t,d);check('setValueCurveAtTime',[t,d],()=>time('setValueCurveAtTime',t));return p}},
   cancelScheduledValues:{value(t){audio.rec('cancelScheduledValues',p,t);check('cancelScheduledValues',[t],()=>time('cancelScheduledValues',t));return p}},
   cancelAndHoldAtTime:{value(t){audio.rec('cancelAndHoldAtTime',p,t);check('cancelAndHoldAtTime',[t],()=>time('cancelAndHoldAtTime',t));return p}}
  });
  return p
 }

 node(ctx,st,kind,args){
  const audio=this,host=this.host,realm=host.realm;
  const label=kind+'#'+(++this.nodes);
  const target=Object.create(NodeProto);
  const data={kind,label,ctx,st,started:false,stopped:false,end:Infinity,startAt:0,audio};
  target._n=data;
  for(const [name,v] of Object.entries(paramSpecs[kind]))target[name]=this.param(target,label,name,v);
  Object.assign(target,nodeDefaults[kind]);
  if(kind==='delay')target.delayTime.maxValue=args[0]??1;
  const proxy=new Proxy(target,{
   set(o,k,v){
    if(typeof k!=='string')return Reflect.set(o,k,v);
    if(paramSpecs[kind][k]!==undefined)return true;
    audio.rec('set',proxy,k,v);
    if(k.startsWith('on'))host.events.handler(proxy,k.slice(2),v);
    if(k==='buffer'&&v&&!host.audioBuffers.has(v))throw new realm.TypeError("Failed to set the 'buffer' property on 'AudioBufferSourceNode': The provided value is not of type 'AudioBuffer'.");
    o[k]=v;return true
   }
  });
  data.self=proxy;
  host.labels.set(proxy,label);
  audio.rec('create',ctx,proxy,...args);
  return proxy
 }

 buffer(ctx,channels,length,rate){
  const realm=this.host.realm;
  if(!(channels>=1&&channels<=32))throw audioError(realm,'NotSupportedError','The number of channels provided ('+channels+') is outside the range [1, 32].');
  if(!(length>=1))throw audioError(realm,'NotSupportedError','The number of frames provided ('+length+') is less than or equal to the minimum bound (0).');
  if(!(rate>=3000&&rate<=768000))throw audioError(realm,'NotSupportedError','The sample rate provided ('+rate+') is outside the range [3000, 768000].');
  const b=this.makeBuffer(channels,length,rate);
  this.rec('buffer',ctx,b,channels,length,rate);
  return b
 }
 makeBuffer(channels,length,rate){
  const realm=this.host.realm,data=[];
  for(let i=0;i<channels;i++)data.push(new realm.Float32Array(length));
  const b={};
  Object.defineProperties(b,{
   numberOfChannels:{value:channels,enumerable:true},length:{value:length,enumerable:true},
   sampleRate:{value:rate,enumerable:true},duration:{value:length/rate,enumerable:true},
   getChannelData:{value:i=>{if(!(i>=0&&i<channels))throw audioError(realm,'IndexSizeError','channel index '+i+' out of range');return data[i]}},
   copyToChannel:{value:(src,i,off=0)=>{data[i].set(src.subarray(0,Math.max(0,length-off)),off)}},
   copyFromChannel:{value:(dst,i,off=0)=>{dst.set(data[i].subarray(off,off+dst.length))}}
  });
  this.host.labels.set(b,'abuf#'+(++this.buffers));
  this.host.audioBuffers.set(b,data);
  return b
 }
 digest(b){
  const h=crypto.createHash('sha1');
  for(const ch of this.host.audioBuffers.get(b))h.update(viewBytes(ch));
  return h.digest('hex').slice(0,16)
 }

 // Recorded stems are Ogg Opus. Without a codec the decode returns the
 // layout the container declares, filled with noise seeded by the bytes,
 // so the stretch and mixing code still runs on stable, nonzero data.
 decode(ctx,data,rate){
  const bytes=Buffer.from(data);
  let off=0,last=-1n,preSkip=0,channels=0;
  while(off+27<=bytes.length){
   if(bytes.toString('latin1',off,off+4)!=='OggS')throw Error('Unable to decode audio data');
   const granule=bytes.readBigInt64LE(off+6),segments=bytes[off+26];
   let len=0;for(let k=0;k<segments;k++)len+=bytes[off+27+k];
   const body=off+27+segments;
   if(bytes.toString('latin1',body,body+8)==='OpusHead'){channels=bytes[body+9];preSkip=bytes.readUInt16LE(body+10)}
   if(granule>=0n)last=granule;
   off=body+len
  }
  if(!channels||last<0n)throw Error('Unable to decode audio data');
  const length=Math.round((Number(last)-preSkip)*rate/48000);
  const b=this.makeBuffer(channels,length,rate),seed=crypto.createHash('sha1').update(bytes).digest();
  let s0=seed.readUInt32LE(0)|1,s1=seed.readUInt32LE(4)|1;
  for(let c=0;c<channels;c++){
   const out=b.getChannelData(c);
   for(let i=0;i<length;i++){
    s0^=s0<<13;s0^=s0>>>17;s0^=s0<<5;s1=Math.imul(s1,1664525)+1013904223|0;
    out[i]=((s0^s1)|0)/2147483648*.3
   }
  }
  this.rec('decoded',ctx,b,channels,length,rate,seed.toString('hex').slice(0,16));
  return b
 }

 pump(){
  const due=[];
  for(const n of this.sources){
   const t=n.st.frames()/n.st.sampleRate;
   if(n.st.state==='running'&&n.end<=t)due.push(n)
  }
  due.sort((a,b)=>a.end-b.end||a.order-b.order);
  for(const n of due){
   this.sources.delete(n);
   this.host.queue(0,()=>{this.rec('ended',n.self);this.host.fire(n.self,'ended',{})},'ended '+n.label)
  }
 }
}

const NodeProto={
 connect(dest,output=0,input=0){
  const n=this._n,labels=n.audio.host.labels;
  n.audio.rec('connect',this,dest,output,input);
  if(!labels.has(dest))throw new n.audio.host.realm.TypeError("Failed to execute 'connect' on 'AudioNode': Overload resolution failed.");
  return dest&&dest._n?dest:undefined
 },
 disconnect(...args){this._n.audio.rec('disconnect',this,...args)},
 start(when=0,offset,duration){
  const n=this._n,audio=n.audio,realm=audio.host.realm;
  const content=this.buffer?audio.digest(this.buffer):null;
  audio.rec('start',this,when,offset,duration,this.buffer??null,content);
  if(n.started)throw audioError(realm,'InvalidStateError',"Failed to execute 'start' on 'AudioScheduledSourceNode': cannot call start more than once.");
  for(const a of [when,offset??0,duration??0])if(!Number.isFinite(a))throw new realm.TypeError("Failed to execute 'start' on 'AudioScheduledSourceNode': The provided double value is non-finite.");
  if(when<0)throw new realm.RangeError("Failed to execute 'start' on 'AudioScheduledSourceNode': The start time provided ("+when+") is less than the minimum bound (0).");
  n.started=true;n.order=++audio.starts;
  const now=n.st.frames()/n.st.sampleRate,begin=Math.max(when,now);
  n.startAt=begin;
  if(n.kind==='bufferSource'){
   const b=this.buffer,rate=Math.max(1e-6,Math.abs(this.playbackRate.value));
   if(!b)n.end=begin;
   else if(!this.loop){
    const left=Math.max(0,b.duration-(offset??0));
    n.end=begin+Math.min(left,duration??Infinity)/rate
   }else if(duration!==undefined)n.end=begin+duration/rate
  }
  audio.sources.add(n)
 },
 stop(when=0){
  const n=this._n,audio=n.audio,realm=audio.host.realm;
  audio.rec('stop',this,when);
  if(!n.started)throw audioError(realm,'InvalidStateError',"Failed to execute 'stop' on 'AudioScheduledSourceNode': cannot call stop without calling start first.");
  if(!Number.isFinite(when))throw new realm.TypeError("Failed to execute 'stop' on 'AudioScheduledSourceNode': The provided double value is non-finite.");
  if(when<0)throw new realm.RangeError("Failed to execute 'stop' on 'AudioScheduledSourceNode': The stop time provided ("+when+") is less than the minimum bound (0).");
  const now=n.st.frames()/n.st.sampleRate;
  n.end=Math.min(n.end,Math.max(when,now,n.startAt))
 },
 addEventListener(t,f,o){this._n.audio.host.events.listen(this,t,f,o)},
 removeEventListener(t,f,o){this._n.audio.host.events.unlisten(this,t,f,o)},
 get context(){return this._n.ctx},
 get numberOfInputs(){return this._n.kind==='bufferSource'||this._n.kind==='oscillator'?0:1},
 get numberOfOutputs(){return this._n.kind==='destination'?0:1},
 getFloatFrequencyData(){},getByteFrequencyData(){},getFloatTimeDomainData(){},getByteTimeDomainData(){},
 setPeriodicWave(w){this._n.audio.rec('setPeriodicWave',this,w)}
}

module.exports={Audio}
