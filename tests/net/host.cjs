'use strict'
const vm=require('node:vm')
const {Stream,Sink,Walker}=require('./hash.cjs')
const {Events,Dom,makeEvent,buildDocument,S}=require('./dom.cjs')
const {createGL}=require('./webgl.cjs')
const {Audio}=require('./audio.cjs')

// Worker replies depend only on the worker source, its seed and the message,
// so identical work is done once per process and replayed to later contexts.
const workerMemo=new Map()
function digestOf(v){const s=new Sink();new Walker(null).hash(s,v);return s.digest()}

const outerRealm={Promise,Error,TypeError,RangeError,Float32Array,Float64Array,Int32Array,Uint8Array,Uint16Array,Uint32Array,Int8Array,Int16Array,Uint8ClampedArray,ArrayBuffer,Array,Object,Map,Set,array:Array.from}
const STREAMS=['gl','audio','fx','dom','storage','og','log']
const DEFAULTS={
 seed:1,viewport:{width:1366,height:768,dpr:1},storage:{},session:{},openGame:true,
 start:0,audio:true,sampleRate:48000,worker:true,decodeMs:40,decodeFail:false,workerMs:0,idleBudgetMs:8,
 hardwareConcurrency:8,maxTouchPoints:0,insets:{top:0,right:0,bottom:0,left:0},activated:false,
 url:'file:///Wildshift.html'
}
function normalizeEnv(env={}){
 const o={...DEFAULTS,...env};
 o.viewport={...DEFAULTS.viewport,...env.viewport};
 o.insets={...DEFAULTS.insets,...env.insets};
 return o
}

const realmSource=`(function(seed,clock,epoch){
 'use strict';
 const mix=x=>{x=x+0x9e3779b9|0;let z=x;z=Math.imul(z^z>>>16,0x85ebca6b);z=Math.imul(z^z>>>13,0xc2b2ae35);return [x,(z^z>>>16)>>>0]};
 let a,b,c,d,s=seed|0;[s,a]=mix(s);[s,b]=mix(s);[s,c]=mix(s);[s,d]=mix(s);
 let calls=0;
 const random=function random(){
  calls++;
  a>>>=0;b>>>=0;c>>>=0;d>>>=0;
  let t=(a+b)|0;a=b^b>>>9;b=c+(c<<3)|0;c=c<<21|c>>>11;d=d+1|0;t=t+d|0;c=c+t|0;
  return ((t>>>0)*4294967296+((a^c)>>>11)*2048)/18446744073709551616
 };
 Object.defineProperty(Math,'random',{value:random,writable:true,configurable:true});
 const Real=Date;
 const now=()=>Math.floor(epoch+clock());
 function VirtualDate(...args){
  if(!new.target)return new Real(now()).toString();
  return args.length?new Real(...args):new Real(now())
 }
 Object.setPrototypeOf(VirtualDate,Real);
 VirtualDate.prototype=Real.prototype;
 VirtualDate.now=now;
 Object.defineProperty(globalThis,'Date',{value:VirtualDate,writable:true,configurable:true});
 return {calls:()=>calls}
})`

function realmOf(ctx){
 const r=vm.runInContext('({Promise,Error,TypeError,RangeError,Float32Array,Float64Array,Int32Array,Uint8Array,Uint16Array,Uint32Array,Int8Array,Int16Array,Uint8ClampedArray,ArrayBuffer,Array,Object,Map,Set})',ctx);
 r.array=x=>r.Array.from(x);
 return r
}

function cloneInto(v,realm,seen=new Map()){
 if(typeof v!=='object'||v===null)return typeof v==='function'?undefined:v;
 if(seen.has(v))return seen.get(v);
 let out;
 if(ArrayBuffer.isView(v)){
  const kind=Object.prototype.toString.call(v).slice(8,-1);
  out=kind==='DataView'?new DataView(v.buffer.slice(0)):new realm[kind](v);
 }else if(Object.prototype.toString.call(v)==='[object ArrayBuffer]'){out=new realm.ArrayBuffer(v.byteLength);new realm.Uint8Array(out).set(new Uint8Array(v))}
 else if(Array.isArray(v)){out=new realm.Array(v.length);seen.set(v,out);for(let i=0;i<v.length;i++)out[i]=cloneInto(v[i],realm,seen);return out}
 else if(Object.prototype.toString.call(v)==='[object Map]'){out=new realm.Map();seen.set(v,out);for(const [k,x] of v)out.set(cloneInto(k,realm,seen),cloneInto(x,realm,seen));return out}
 else if(Object.prototype.toString.call(v)==='[object Set]'){out=new realm.Set();seen.set(v,out);for(const x of v)out.add(cloneInto(x,realm,seen));return out}
 else{out=new realm.Object();seen.set(v,out);for(const k of Object.keys(v))out[k]=cloneInto(v[k],realm,seen);return out}
 seen.set(v,out);return out
}

class Storage{
 constructor(host,area,initial){
  const data=new Map(Object.entries(initial||{}).map(([k,v])=>[k,String(v)])),stream=host.streams.storage;
  const api={
   getItem:k=>data.has(String(k))?data.get(String(k)):null,
   setItem:(k,v)=>{k=String(k);v=String(v);stream.rec('set',[area,k,v]);data.set(k,v)},
   removeItem:k=>{k=String(k);stream.rec('remove',[area,k]);data.delete(k)},
   clear:()=>{stream.rec('clear',[area]);data.clear()},
   key:i=>[...data.keys()][i]??null
  };
  Object.defineProperty(api,'length',{get:()=>data.size});
  host.labels.set(api,area);
  this.api=api;this.data=data
 }
}

const keyNames={Space:' ',Enter:'Enter',Escape:'Escape',Tab:'Tab',Backspace:'Backspace',ShiftLeft:'Shift',ShiftRight:'Shift',
 ControlLeft:'Control',ControlRight:'Control',AltLeft:'Alt',AltRight:'Alt',MetaLeft:'Meta',MetaRight:'Meta'}
function keyFor(code,shift){
 if(keyNames[code])return keyNames[code];
 if(/^Key[A-Z]$/.test(code))return shift?code[3]:code[3].toLowerCase();
 if(/^Digit[0-9]$/.test(code))return code[5];
 return code
}

class Host{
 constructor(env,{plainGlobal=false}={}){
  this.options=normalizeEnv(env);
  // A contextified global answers every global lookup through an interceptor,
  // which makes the game's calls to its own top-level functions far slower
  // than in a browser. A plain global (no sandbox object) keeps browser costs.
  this.contextKind=plainGlobal?vm.constants.DONT_CONTEXTIFY:null;
  this.now=this.options.start;
  this.labels=new WeakMap();
  this.streams=Object.fromEntries(STREAMS.map(n=>[n,new Stream(n,this.labels)]));
  this.events=new Events(this);
  this.tasks=[];this.seq=0;
  this.rafs=[];this.rafId=0;this.idles=[];this.idleId=0;this.timers=new Map();this.timerId=0;
  this.activated=!!this.options.activated;this.activationWaiters=[];
  this.hidden=false;this.blurred=false;
  this.viewport={width:this.options.viewport.width,height:this.options.viewport.height,dpr:this.options.viewport.dpr};
  this.audioBuffers=new WeakMap();
  this.blobs=new Map();this.blobCount=0;
  this.errors=[];this.reporting=false;this.pending=null;this.workers=0
 }

 createContext(name){
  const ctx=vm.createContext(this.contextKind??{},{name,microtaskMode:'afterEvaluate',codeGeneration:{strings:true,wasm:false}});
  this.ctx=ctx;
  const g=this.global=vm.runInContext('globalThis',ctx);
  this.realm=realmOf(ctx);
  const rng=vm.runInContext(realmSource,ctx)(this.options.seed,()=>this.now,1767225600000);
  this.rngCalls=rng.calls;
  this.trampoline=new vm.Script('__netHarnessRun()');
  Object.defineProperty(g,'__netHarnessRun',{value:()=>{const f=this.pending;this.pending=null;try{f()}catch(e){this.report(e)}}});
  this.install(g);
  return ctx
 }

 enter(fn){this.pending=fn;this.trampoline.runInContext(this.ctx)}

 report(err){
  const name=err?.name??'Error',message=err?.message??String(err);
  this.errors.push({name,message,stack:err?.stack,at:this.now});
  this.streams.log.rec('error',[name,message]);
  if(this.reporting)return;
  this.reporting=true;
  try{this.fire(this.global,'error',{message:name+': '+message,filename:this.options.url,lineno:0,colno:0,error:err,cancelable:true})}
  finally{this.reporting=false}
 }

 fire(target,type,fields={}){
  const e=makeEvent(type,fields,this.now);
  return this.events.dispatch(target,e)
 }

 queue(delay,fn,label){
  const t={due:this.now+Math.max(0,+delay||0),seq:++this.seq,fn,label,cancelled:false};
  let i=this.tasks.length;
  while(i>0&&(this.tasks[i-1].due>t.due))i--;
  this.tasks.splice(i,0,t);
  return t
 }
 onActivation(fn){this.activationWaiters.push(fn)}
 activate(){
  if(this.activated)return;
  this.activated=true;
  for(const fn of this.activationWaiters.splice(0))this.queue(0,fn,'activation')
 }

 runTasks(until){
  let ran=0;
  while(this.tasks.length&&this.tasks[0].due<=until){
   const t=this.tasks.shift();
   if(t.cancelled)continue;
   if(t.due>this.now)this.now=t.due;
   this.enter(t.fn);ran++
  }
  return ran
 }
 runRaf(){
  if(this.hidden)return 0;
  const list=this.rafs;this.rafs=[];
  const now=this.now;
  for(const r of list)if(!r.cancelled)this.enter(()=>r.fn(now));
  return list.length
 }
 runIdle(){
  const list=this.idles;this.idles=[];
  const budget=this.options.idleBudgetMs;
  for(const r of list)if(!r.cancelled)this.enter(()=>r.fn({didTimeout:false,timeRemaining:()=>budget}));
  return list.length
 }

 install(g){
  const host=this,realm=this.realm,o=this.options;
  this.events.of(g).parent=null;
  this.dom=new Dom(this);
  const document=buildDocument(this,this.dom);
  this.events.of(document).parent=()=>g;
  this.labels.set(g,'window');
  this.local=new Storage(this,'local',o.storage);
  this.session=new Storage(this,'session',o.session);
  if(o.audio){this.audio=new Audio(this);this.audio.install(g)}
  this.createGL=(canvas,attrs)=>createGL(this,canvas,attrs);
  const define=(name,value)=>Object.defineProperty(g,name,{value,writable:true,configurable:true,enumerable:false});
  const getter=(name,get)=>Object.defineProperty(g,name,{get,configurable:true,enumerable:false});
  define('window',g);define('self',g);define('top',g);define('parent',g);define('frames',g);
  define('document',document);
  getter('innerWidth',()=>this.viewport.width);getter('innerHeight',()=>this.viewport.height);
  getter('outerWidth',()=>this.viewport.width);getter('outerHeight',()=>this.viewport.height);
  getter('devicePixelRatio',()=>this.viewport.dpr);
  define('screen',{get width(){return host.viewport.width},get height(){return host.viewport.height},get availWidth(){return host.viewport.width},get availHeight(){return host.viewport.height},orientation:{type:'landscape-primary',angle:0,addEventListener(){}}});
  define('localStorage',this.local.api);define('sessionStorage',this.session.api);
  define('navigator',{hardwareConcurrency:o.hardwareConcurrency,maxTouchPoints:o.maxTouchPoints,userAgent:'Mozilla/5.0 (X11; Linux x86_64) net-harness',
   language:'en-US',languages:realm.array(['en-US']),onLine:true,platform:'Linux x86_64',vendor:'',
   userActivation:{get hasBeenActive(){return host.activated},get isActive(){return host.activated}}});
  const loc={href:o.url,origin:'null',protocol:'file:',host:'',hostname:'',port:'',pathname:new URL(o.url).pathname,search:'',hash:'',
   reload(){host.dom.rec('call',loc,'reload')},assign(u){host.dom.rec('call',loc,'assign',u)},replace(u){host.dom.rec('call',loc,'replace',u)},toString(){return o.url}};
  this.labels.set(loc,'location');
  define('location',loc);
  define('performance',{now:()=>this.now,timeOrigin:1767225600000,mark(){},measure(){},getEntriesByName(){return realm.array([])},getEntriesByType(){return realm.array([])}});
  define('setTimeout',(fn,delay,...args)=>{
   const id=++this.timerId;
   if(typeof fn!=='function')return id;
   const t=this.queue(delay,()=>{this.timers.delete(id);fn(...args)},'timeout');
   this.timers.set(id,t);return id
  });
  define('setInterval',(fn,delay,...args)=>{
   const id=++this.timerId,every=Math.max(1,+delay||0);
   if(typeof fn!=='function')return id;
   const run=()=>{this.timers.set(id,this.queue(every,run,'interval'));fn(...args)};
   this.timers.set(id,this.queue(every,run,'interval'));return id
  });
  const clear=id=>{const t=this.timers.get(id);if(t){t.cancelled=true;this.timers.delete(id)}};
  define('clearTimeout',clear);define('clearInterval',clear);
  define('requestAnimationFrame',fn=>{const id=++this.rafId;this.rafs.push({id,fn,cancelled:false});return id});
  define('cancelAnimationFrame',id=>{for(const r of this.rafs)if(r.id===id)r.cancelled=true});
  define('requestIdleCallback',(fn,opts)=>{const id=++this.idleId;this.idles.push({id,fn,cancelled:false});return id});
  define('cancelIdleCallback',id=>{for(const r of this.idles)if(r.id===id)r.cancelled=true});
  define('queueMicrotask',fn=>{realm.Promise.resolve().then(fn)});
  define('atob',s=>atob(s));define('btoa',s=>btoa(s));
  define('TextEncoder',TextEncoder);define('TextDecoder',TextDecoder);
  define('getComputedStyle',el=>{
   const i=o.insets,isUI=el?.[S]?.name==='nav#ui';
   const css={paddingTop:(isUI?i.top:0)+'px',paddingRight:(isUI?i.right:0)+'px',paddingBottom:(isUI?i.bottom:0)+'px',paddingLeft:(isUI?i.left:0)+'px'};
   css.getPropertyValue=k=>css[k.replace(/-([a-z])/g,(m,c)=>c.toUpperCase())]??'';
   return css
  });
  define('matchMedia',q=>({matches:false,media:String(q),onchange:null,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}));
  define('addEventListener',(t,f,opt)=>this.events.listen(g,t,f,opt));
  define('removeEventListener',(t,f,opt)=>this.events.unlisten(g,t,f,opt));
  define('dispatchEvent',e=>this.events.dispatch(g,e));
  define('focus',()=>{});define('blur',()=>{});define('scrollTo',()=>{});
  define('alert',()=>{});define('confirm',()=>false);define('prompt',()=>null);
  const log=this.streams.log,text=a=>typeof a==='string'?a:a instanceof Error||a?.stack&&a?.message!==undefined?(a.name+': '+a.message):(()=>{try{return JSON.stringify(a)}catch{return String(a)}})();
  const consoleApi={};
  for(const level of ['log','info','warn','error','debug','trace'])consoleApi[level]=(...args)=>{
   const line=args.map(text);
   log.rec('console',[level,...line]);
   if(o.echoConsole)process.stderr.write('[game '+level+'] '+line.join(' ')+'\n')
  };
  define('console',consoleApi);
  class Blob{constructor(parts=[],opts={}){this.text=parts.map(String).join('');this.type=opts.type||'';this.size=this.text.length}}
  const NodeURL=URL;
  class URLShim extends NodeURL{
   static createObjectURL(b){const u='blob:null/'+(++host.blobCount);host.blobs.set(u,b);host.dom.rec('call',loc,'createObjectURL',b?.type);return u}
   static revokeObjectURL(u){host.blobs.delete(u)}
  }
  define('Blob',Blob);define('URL',URLShim);
  if(o.worker)define('Worker',this.workerClass());
  if(o.openGame)define('OpenGame',this.openGame());
  for(const name of ['HTMLElement','Element','Node','Event','KeyboardEvent','PointerEvent','MouseEvent','TouchEvent','EventTarget'])
   define(name,function(){throw new realm.TypeError('Illegal constructor')});
 }

 openGame(){
  const host=this,realm=this.realm,stream=this.streams.og;
  const ok=v=>realm.Promise.resolve(v);
  const board=name=>new Proxy({submit(value,meta){stream.rec('submit',[name,value,meta]);return ok({ok:true})}},{
   get(o,k){if(k in o||typeof k!=='string'||k==='then')return o[k];return (...a)=>{stream.rec('board.'+k,[name,...a]);return ok(undefined)}}
  });
  const og=new Proxy({
   init(...a){stream.rec('init',a);return ok(undefined)},
   ready(...a){stream.rec('ready',a)},
   leaderboard(name){stream.rec('leaderboard',[name]);return board(name)}
  },{get(o,k){if(k in o||typeof k!=='string'||k==='then')return o[k];return (...a)=>{stream.rec(k,a);return ok(undefined)}}});
  host.labels.set(og,'OpenGame.og');
  return {og}
 }

 // Workers run in their own vm context inside this process. A message is
 // handled when posted and its replies arrive as main-thread tasks, so the
 // game takes the same worker path as in a browser, in a fixed order.
 workerClass(){
  const host=this;
  return class Worker{
   constructor(url){
    const id='worker#'+(++host.workers);
    host.labels.set(this,id);
    host.dom.rec('call',host.global.location,'Worker',id);
    const blob=host.blobs.get(String(url));
    const fail=e=>host.queue(host.options.workerMs,()=>host.fire(this,'error',{message:String(e?.message??e),error:null,cancelable:true}),'worker error');
    Object.defineProperties(this,{
     onmessage:{set:f=>host.events.handler(this,'message',f),get:()=>null},
     onerror:{set:f=>host.events.handler(this,'error',f),get:()=>null}
    });
    this._dead=false;this._ctx=null;
    if(!blob){fail(Error('Failed to load worker script'));return}
    const ctx=vm.createContext(host.contextKind??{},{name:id,microtaskMode:'afterEvaluate'});
    const g=vm.runInContext('globalThis',ctx),realm=realmOf(ctx);
    // Seeded by worker index, not by the replay seed, so baked audio is
    // shared by every replay in a process.
    const seed=0x51ed+host.workers;
    vm.runInContext(realmSource,ctx)(seed,()=>host.now,1767225600000);
    this._key=digestOf([blob.text,seed]);this._capture=null;
    Object.defineProperties(g,{
     self:{value:g},
     postMessage:{value:(data)=>{if(this._capture&&!this._dead)this._capture.push(cloneInto(data,outerRealm))}},
     close:{value:()=>{this._dead=true}},
     console:{value:host.global.console}
    });
    try{vm.runInContext(blob.text,ctx,{filename:id})}catch(e){fail(e);return}
    this._ctx=ctx;this._g=g;this._realm=realm
   }
   postMessage(data){
    if(this._dead||!this._ctx)return;
    host.dom.rec('call',this,'postMessage');
    const key=this._key+':'+digestOf(data);
    let replies=workerMemo.get(key);
    if(!replies){
     const g=this._g;
     replies=[];this._capture=replies;
     Object.defineProperty(g,'__netMessage',{value:{data:cloneInto(data,this._realm)},configurable:true});
     try{vm.runInContext('typeof onmessage==="function"&&onmessage(__netMessage)',this._ctx)}
     catch(e){replies.error=String(e?.message??e)}
     this._capture=null;
     if(!replies.error)workerMemo.set(key,replies)
    }
    let delay=0;
    for(const reply of replies){
     const copy=cloneInto(reply,host.realm);
     host.queue(host.options.workerMs*(++delay),()=>{if(!this._dead)host.fire(this,'message',{data:copy})},'worker message')
    }
    if(replies.error)host.queue(host.options.workerMs*(++delay),()=>host.fire(this,'error',{message:replies.error,error:null,cancelable:true}),'worker error')
   }
   terminate(){host.dom.rec('call',this,'terminate');this._dead=true}
   addEventListener(t,f,o){host.events.listen(this,t,f,o)}
   removeEventListener(t,f,o){host.events.unlisten(this,t,f,o)}
  }
 }

 target(spec){
  const d=this.dom;
  if(spec===undefined||spec==='canvas')return d.byId.get('game');
  if(spec==='window')return this.global;
  if(spec==='document')return d.document;
  if(spec==='body')return d.document.body;
  if(spec==='active')return d.activeElement||d.document.body;
  if(typeof spec==='object'&&spec.label!==undefined){
   const found=this.findLabel(spec.label);
   if(!found)throw Error('No element with aria-label '+JSON.stringify(spec.label));
   return found
  }
  if(typeof spec==='object'&&spec.id!==undefined)return d.byId.get(spec.id);
  throw Error('Unknown event target '+JSON.stringify(spec))
 }
 findLabel(label){
  const walk=el=>{
   if(el[S].attrs.get('aria-label')===label)return el;
   for(const c of el[S].children){const f=walk(c);if(f)return f}
   return null
  };
  return walk(this.dom.document.documentElement)
 }
 labelsInUI(){return this.dom.byId.get('ui')[S].children.map(c=>c[S].attrs.get('aria-label'))}

 input(ev){
  const type=ev.type;
  if(type==='keydown'||type==='keyup'){
   if(type==='keydown'&&ev.code!=='Escape')this.activate();
   const target=ev.target?this.target(ev.target):this.target('active');
   return this.fire(target,type,{bubbles:true,cancelable:true,code:ev.code,key:ev.key??keyFor(ev.code,ev.shift),repeat:!!ev.repeat,
    ctrlKey:!!ev.ctrl,shiftKey:!!ev.shift,altKey:!!ev.alt,metaKey:!!ev.meta,location:0,isComposing:false,keyCode:0,which:0})
  }
  if(type.startsWith('pointer')){
   const pointerType=ev.pointerType??'mouse';
   if(type==='pointerdown'&&pointerType==='mouse'||type==='pointerup'&&pointerType!=='mouse')this.activate();
   const x=ev.x??0,y=ev.y??0,down=type==='pointerdown'||(type==='pointermove'&&ev.buttons);
   return this.fire(this.target(ev.target),type,{bubbles:type!=='pointerenter'&&type!=='pointerleave',cancelable:type!=='pointerenter'&&type!=='pointerleave',
    clientX:x,clientY:y,pageX:x,pageY:y,screenX:x,screenY:y,offsetX:x,offsetY:y,x,y,movementX:0,movementY:0,
    pointerId:ev.id??1,pointerType,isPrimary:ev.primary??true,button:type==='pointermove'?-1:(ev.button??0),buttons:ev.buttons??(down?1:0),
    pressure:down?.5:0,width:1,height:1,tiltX:0,tiltY:0,twist:0,ctrlKey:false,shiftKey:false,altKey:false,metaKey:false})
  }
  if(type.startsWith('touch')){
   if(type==='touchend')this.activate();
   const touch=t=>({identifier:t.id??0,clientX:t.x,clientY:t.y,pageX:t.x,pageY:t.y,screenX:t.x,screenY:t.y,radiusX:1,radiusY:1,force:1});
   const target=this.target(ev.target),touches=(ev.touches||[]).map(touch),changed=(ev.changed||ev.touches||[]).map(touch);
   return this.fire(target,type,{bubbles:true,cancelable:true,touches,targetTouches:touches,changedTouches:changed})
  }
  if(type==='click'){
   this.activate();
   return this.fire(this.target(ev.target??{label:ev.label}),'click',{bubbles:true,cancelable:true,clientX:ev.x??0,clientY:ev.y??0,button:0,buttons:0,detail:1,pointerType:ev.pointerType??'mouse'})
  }
  if(type==='resize'){
   if(ev.width!==undefined)this.viewport.width=ev.width;
   if(ev.height!==undefined)this.viewport.height=ev.height;
   if(ev.dpr!==undefined)this.viewport.dpr=ev.dpr;
   return this.fire(this.global,'resize',{})
  }
  if(type==='blur'||type==='focus'){this.blurred=type==='blur';return this.fire(this.global,type,{})}
  if(type==='visibilitychange'){this.hidden=!!ev.hidden;return this.fire(this.dom.document,'visibilitychange',{bubbles:true})}
  if(type==='event')return this.fire(this.target(ev.target),ev.name,{bubbles:!!ev.bubbles,cancelable:!!ev.cancelable,...ev.fields});
  throw Error('Unknown replay event type '+JSON.stringify(type))
 }
}

module.exports={Host,STREAMS,DEFAULTS,normalizeEnv,cloneInto}
