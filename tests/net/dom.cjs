'use strict'
const S=Symbol('net.dom')

class Events{
 constructor(host){this.host=host;this.records=new WeakMap()}
 of(target){let r=this.records.get(target);if(!r)this.records.set(target,r={list:[],handlers:new Map(),parent:null});return r}
 listen(target,type,fn,opts){
  if(typeof fn!=='function'&&!(fn&&typeof fn.handleEvent==='function'))return;
  const capture=typeof opts==='boolean'?opts:!!opts?.capture,once=typeof opts==='object'&&!!opts?.once;
  const r=this.of(target);
  if(r.list.some(e=>e.type===type&&e.fn===fn&&e.capture===capture&&!e.removed))return;
  r.list.push({type,fn,capture,once,removed:false})
 }
 unlisten(target,type,fn,opts){
  const capture=typeof opts==='boolean'?opts:!!opts?.capture;
  const r=this.of(target),i=r.list.findIndex(e=>e.type===type&&e.fn===fn&&e.capture===capture&&!e.removed);
  if(i>=0){r.list[i].removed=true;r.list.splice(i,1)}
 }
 // An on<type> handler keeps the list position of its first assignment,
 // as in browsers, so it interleaves correctly with addEventListener.
 handler(target,type,fn){
  const r=this.of(target);let entry=r.handlers.get(type);
  if(typeof fn!=='function'){if(entry){entry.removed=true;r.list.splice(r.list.indexOf(entry),1);r.handlers.delete(type)}return}
  if(entry){entry.fn=fn;return}
  entry={type,fn,capture:false,once:false,removed:false,prop:true};
  r.handlers.set(type,entry);r.list.push(entry)
 }
 path(target){
  const out=[];
  for(let t=target;t;t=this.of(t).parent?.())out.push(t);
  return out
 }
 dispatch(target,event){
  const path=this.path(target);
  event.target=target;
  const run=(t,phase)=>{
   const r=this.records.get(t);if(!r)return;
   event.currentTarget=t;event.eventPhase=phase;
   for(const e of r.list.slice()){
    if(e.removed||e.type!==event.type)continue;
    if(phase===1&&!e.capture||phase===3&&e.capture)continue;
    if(e.once)this.unlisten(t,e.type,e.fn,e.capture);
    try{typeof e.fn==='function'?e.fn.call(t,event):e.fn.handleEvent(event)}catch(err){this.host.report(err)}
    if(event._stopNow)break
   }
  };
  for(let i=path.length-1;i>0&&!event._stop;i--)run(path[i],1);
  if(!event._stop){
   const r=this.records.get(target);
   if(r){
    event.currentTarget=target;event.eventPhase=2;
    for(const e of [...r.list.filter(e=>e.capture),...r.list.filter(e=>!e.capture)]){
     if(e.removed||e.type!==event.type)continue;
     if(e.once)this.unlisten(target,e.type,e.fn,e.capture);
     try{typeof e.fn==='function'?e.fn.call(target,event):e.fn.handleEvent(event)}catch(err){this.host.report(err)}
     if(event._stopNow)break
    }
   }
  }
  if(event.bubbles)for(let i=1;i<path.length&&!event._stop;i++)run(path[i],3);
  event.currentTarget=null;event.eventPhase=0;
  return !event.defaultPrevented
 }
}

function makeEvent(type,fields,timeStamp){
 const e={type,bubbles:false,cancelable:false,composed:false,isTrusted:true,defaultPrevented:false,timeStamp,
  target:null,currentTarget:null,eventPhase:0,_stop:false,_stopNow:false,
  preventDefault(){if(this.cancelable)this.defaultPrevented=true},
  stopPropagation(){this._stop=true},
  stopImmediatePropagation(){this._stop=this._stopNow=true},
  composedPath(){return []}};
 return Object.assign(e,fields)
}

class Dom{
 constructor(host){
  this.host=host;this.events=host.events;this.stream=host.streams.dom;this.count=0;this.byId=new Map();
  this.document=null;this.activeElement=null
 }
 rec(op,...args){this.stream.rec(op,args)}
 element(tag,id){
  const dom=this,host=this.host,name=(id?tag+'#'+id:tag+'.'+(++this.count));
  const state={tag:tag.toUpperCase(),name,dom,parent:null,children:[],attrs:new Map(),styleData:{}};
  const target=Object.create(ElementProto);
  target[S]=state;
  const style=new Proxy(state.styleData,{
   set(o,k,v){if(typeof k==='string')dom.rec('style',proxy,k,v);o[k]=v;return true},
   get(o,k){if(k==='setProperty')return (p,v)=>{dom.rec('style',proxy,p,v);o[p]=v};if(k==='getPropertyValue')return p=>o[p]??'';if(k==='removeProperty')return p=>{dom.rec('style',proxy,p,null);delete o[p]};return o[k]??(typeof k==='string'?'':undefined)}
  });
  state.style=style;
  const proxy=new Proxy(target,{
   set(o,k,v){
    if(typeof k!=='string')return Reflect.set(o,k,v);
    if(k==='style'){dom.rec('style',proxy,'cssText',v);state.styleData.cssText=v;return true}
    dom.rec('set',proxy,k,v);
    if(k.startsWith('on'))dom.events.handler(proxy,k.slice(2),v);
    if(k==='textContent'||k==='innerText'||k==='innerHTML'){for(const c of state.children)c[S].parent=null;state.children=[]}
    if(k==='id'){dom.byId.set(v,proxy)}
    o[k]=v;return true
   }
  });
  state.self=proxy;
  host.labels.set(proxy,'el:'+name);host.labels.set(style,'style:'+name);
  this.events.of(proxy).parent=()=>state.parent||(state.root?dom.document:null);
  if(id)this.byId.set(id,proxy);
  if(tag==='canvas'){target.width=300;target.height=150}
  return proxy
 }
 create(tag){const el=this.element(String(tag).toLowerCase());this.rec('create',el,el[S].tag);return el}
 attach(parent,child){
  if(typeof child!=='object'||!child?.[S]){this.rec('text',parent,String(child));return}
  const c=child[S];
  if(c.parent){const list=c.parent[S].children;list.splice(list.indexOf(child),1)}
  c.parent=parent;parent[S].children.push(child)
 }
}

const ElementProto={
 get tagName(){return this[S].tag},
 get nodeName(){return this[S].tag},
 get nodeType(){return 1},
 get parentNode(){return this[S].parent},
 get parentElement(){return this[S].parent},
 get children(){return this[S].children.slice()},
 get childNodes(){return this[S].children.slice()},
 get firstChild(){return this[S].children[0]??null},
 get isConnected(){let s=this[S];while(s.parent)s=s.parent[S];return !!s.root},
 get style(){return this[S].style},
 get ownerDocument(){return this[S].dom.document},
 get clientWidth(){return this[S].dom.host.viewport.width},
 get clientHeight(){return this[S].dom.host.viewport.height},
 get offsetWidth(){return this[S].dom.host.viewport.width},
 get offsetHeight(){return this[S].dom.host.viewport.height},
 getBoundingClientRect(){const v=this[S].dom.host.viewport;return {x:0,y:0,left:0,top:0,right:v.width,bottom:v.height,width:v.width,height:v.height}},
 appendChild(c){this[S].dom.rec('append',this,c);this[S].dom.attach(this,c);return c},
 append(...cs){this[S].dom.rec('append',this,...cs);for(const c of cs)this[S].dom.attach(this,c)},
 removeChild(c){this[S].dom.rec('removeChild',this,c);const list=this[S].children,i=list.indexOf(c);if(i>=0){list.splice(i,1);c[S].parent=null}return c},
 remove(){
  const s=this[S];s.dom.rec('remove',this);
  if(s.dom.activeElement&&this.contains(s.dom.activeElement))s.dom.activeElement=null;
  if(s.parent){const list=s.parent[S].children;list.splice(list.indexOf(this),1);s.parent=null}
 },
 setAttribute(k,v){const s=this[S];v=String(v);s.dom.rec('attr',this,k,v);s.attrs.set(k,v);if(k==='id')s.dom.byId.set(v,this)},
 getAttribute(k){return this[S].attrs.get(k)??null},
 hasAttribute(k){return this[S].attrs.has(k)},
 removeAttribute(k){const s=this[S];s.dom.rec('rmattr',this,k);s.attrs.delete(k)},
 addEventListener(t,f,o){this[S].dom.events.listen(this,t,f,o)},
 removeEventListener(t,f,o){this[S].dom.events.unlisten(this,t,f,o)},
 dispatchEvent(e){return this[S].dom.events.dispatch(this,e)},
 focus(){const s=this[S];s.dom.rec('call',this,'focus');s.dom.activeElement=this},
 blur(){const s=this[S];s.dom.rec('call',this,'blur');if(s.dom.activeElement===this)s.dom.activeElement=null},
 click(){const s=this[S];s.dom.rec('call',this,'click');s.dom.host.fire(this,'click',{bubbles:true,cancelable:true})},
 setPointerCapture(id){this[S].dom.rec('call',this,'setPointerCapture',id)},
 releasePointerCapture(id){this[S].dom.rec('call',this,'releasePointerCapture',id)},
 hasPointerCapture(){return false},
 getContext(kind,attrs){
  const s=this[S];s.dom.rec('call',this,'getContext',kind,attrs);
  if(s.tag!=='CANVAS')return null;
  if(kind!=='webgl2')return null;
  return s.gl??=s.dom.host.createGL(this,attrs)
 },
 querySelector(){return null},
 querySelectorAll(){return []},
 contains(o){for(let t=o;t;t=t[S]?.parent)if(t===this)return true;return false}
}

function buildDocument(host,dom){
 const doc={};
 const html=dom.element('html','html'),head=dom.element('head','head'),body=dom.element('body','body');
 html[S].root=true;dom.attach(html,head);dom.attach(html,body);
 for(const [tag,id] of [['canvas','game'],['div','msg'],['nav','ui']])dom.attach(body,dom.element(tag,id));
 Object.defineProperties(doc,{
  hidden:{get:()=>host.hidden,enumerable:true},
  visibilityState:{get:()=>host.hidden?'hidden':'visible',enumerable:true},
  body:{value:body},documentElement:{value:html},head:{value:head},
  activeElement:{get:()=>dom.activeElement||body},
  readyState:{value:'complete'},
  getElementById:{value:id=>dom.byId.get(String(id))??null},
  createElement:{value:tag=>dom.create(tag)},
  createTextNode:{value:t=>String(t)},
  addEventListener:{value:(t,f,o)=>host.events.listen(doc,t,f,o)},
  removeEventListener:{value:(t,f,o)=>host.events.unlisten(doc,t,f,o)},
  dispatchEvent:{value:e=>host.events.dispatch(doc,e)},
  hasFocus:{value:()=>!host.blurred},
  querySelector:{value:()=>null},
  querySelectorAll:{value:()=>[]}
 });
 host.labels.set(doc,'document');
 dom.document=doc;
 return doc
}

module.exports={Events,Dom,makeEvent,buildDocument,S}
