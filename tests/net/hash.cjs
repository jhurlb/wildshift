'use strict'
const crypto=require('node:crypto')

const T={undef:0,nul:1,no:2,yes:3,num:4,str:5,big:6,arr:7,obj:8,view:9,map:10,set:11,ref:12,host:13,fn:14,buf:15,sym:16,date:17,other:18}
const toStr=Object.prototype.toString
const keyBytes=new Map()

function fmtNum(x){return Object.is(x,-0)?'-0':String(x)}
function bitsOf(x){const b=Buffer.alloc(8);b.writeDoubleLE(x);return b.readBigUInt64LE().toString(16).padStart(16,'0')}
function shortHash(bytes){return crypto.createHash('sha1').update(bytes).digest('hex').slice(0,16)}
function viewBytes(v){return Buffer.from(v.buffer,v.byteOffset,v.byteLength)}

class Sink{
 constructor(){this.buf=Buffer.allocUnsafe(1<<16);this.n=0;this.h=null;this.count=0}
 hash(){return this.h||(this.h=crypto.createHash('sha1'))}
 room(k){if(this.n+k>this.buf.length)this.flush()}
 flush(){if(this.n){this.hash().update(this.buf.subarray(0,this.n));this.n=0}}
 u8(x){this.room(1);this.buf[this.n++]=x}
 u32(x){this.room(4);this.buf.writeUInt32LE(x>>>0,this.n);this.n+=4}
 f64(x){this.room(8);this.buf.writeDoubleLE(x,this.n);this.n+=8}
 str(s){
  if(s.length>8192){const b=Buffer.from(s,'utf8');this.u32(b.length);this.flush();this.hash().update(b);return}
  this.room(4+3*s.length);
  const at=this.n;this.n+=4;
  const len=this.buf.write(s,this.n,'utf8');
  this.buf.writeUInt32LE(len,at);this.n+=len
 }
 key(s){
  let b=keyBytes.get(s);
  if(!b){const raw=Buffer.from(s,'utf8');b=Buffer.alloc(raw.length+4);b.writeUInt32LE(raw.length);raw.copy(b,4);if(keyBytes.size<1e5)keyBytes.set(s,b)}
  this.room(b.length);b.copy(this.buf,this.n);this.n+=b.length
 }
 bytes(b){this.u32(b.length);this.flush();this.hash().update(b)}
 digest(){
  this.flush();
  if(!this.h)return '';
  const d=this.h.digest('hex').slice(0,16);this.h=null;return d
 }
}

// One traversal serves both the hash and the path listing, so a reported
// path always names the value that changed the hash.
class Walker{
 constructor(labels,plain=null){this.labels=labels;this.plain=plain;this.seen=null;this.out=null;this.sink=null;this.memo=new WeakMap();this.order=new WeakMap()}
 // Plain-object keys are sorted, so a refactor that only changes the order in
 // which properties are created keeps its hash. Maps and Sets keep insertion
 // order, because the game iterates them and that order is behaviour.
 sortedKeys(v){
  const keys=Object.keys(v),c=this.order.get(v);
  if(c&&c.keys.length===keys.length){
   let same=true;for(let i=0;i<keys.length;i++)if(c.keys[i]!==keys[i]){same=false;break}
   if(same)return c.sorted
  }
  const sorted=keys.slice().sort();
  this.order.set(v,{keys,sorted});
  return sorted
 }
 hash(sink,v){
  const outer=[this.sink,this.seen];
  this.sink=sink;this.seen=new Map();this.walk(v,'');[this.sink,this.seen]=outer
 }
 list(v){this.out=[];this.seen=new Map();this.walk(v,'');this.seen=null;const out=this.out;this.out=null;return out}
 walk(v,path){
  const s=this.sink;
  switch(typeof v){
   case 'number':return this.out?this.out.push([path,fmtNum(v)]):(s.u8(T.num),s.f64(v))
   case 'string':return this.out?this.out.push([path,JSON.stringify(v)]):(s.u8(T.str),s.str(v))
   case 'boolean':return this.out?this.out.push([path,String(v)]):s.u8(v?T.yes:T.no)
   case 'undefined':return this.out?this.out.push([path,'undefined']):s.u8(T.undef)
   case 'bigint':return this.out?this.out.push([path,v+'n']):(s.u8(T.big),s.str(v.toString()))
   case 'symbol':return this.out?this.out.push([path,String(v)]):(s.u8(T.sym),s.str(String(v.description)))
   case 'function':return this.out?this.out.push([path,'function']):s.u8(T.fn)
  }
  if(v===null)return this.out?this.out.push([path,'null']):s.u8(T.nul)
  const label=this.labels?.get(v);
  if(label!==undefined)return this.out?this.out.push([path,'<'+label+'>']):(s.u8(T.host),s.str(label))
  const id=this.seen.get(v);
  if(id!==undefined)return this.out?this.out.push([path,'@'+id]):(s.u8(T.ref),s.u32(id))
  this.seen.set(v,this.seen.size);
  if(Array.isArray(v)){
   if(this.out){this.out.push([path,'['+v.length+']']);for(let i=0;i<v.length;i++)this.walk(v[i],path+'['+i+']');return}
   s.u8(T.arr);s.u32(v.length);
   for(let i=0;i<v.length;i++){
    const x=v[i];
    if(typeof x==='number'){s.room(9);s.buf[s.n++]=T.num;s.buf.writeDoubleLE(x,s.n);s.n+=8}
    else this.walk(x,'')
   }
   return
  }
  const proto=Object.getPrototypeOf(v);
  if(proto===this.plain&&proto!==null&&!this.out)return this.object(v,s);
  if(ArrayBuffer.isView(v)){
   const kind=toStr.call(v).slice(8,-1);
   if(this.out)return this.out.push([path,kind+'['+(v.length??v.byteLength)+']#'+shortHash(viewBytes(v))]);
   s.u8(T.view);s.key(kind);s.bytes(viewBytes(v));return
  }
  const tag=toStr.call(v);
  if(tag==='[object Map]'){
   if(this.out)this.out.push([path,'Map('+v.size+')']);else{s.u8(T.map);s.u32(v.size)}
   let i=0;
   for(const [k,x] of v){
    if(this.out){const name=typeof k==='object'&&k!==null?'#'+i:fmtKey(k);this.walk(k,path+'<key '+name+'>');this.walk(x,path+'<'+name+'>')}
    else{this.walk(k,'');this.walk(x,'')}
    i++
   }
   return
  }
  if(tag==='[object Set]'){
   if(this.out)this.out.push([path,'Set('+v.size+')']);else{s.u8(T.set);s.u32(v.size)}
   let i=0;for(const x of v)this.walk(x,this.out?path+'{'+(i++)+'}':'');
   return
  }
  if(tag==='[object ArrayBuffer]'){
   if(this.out)return this.out.push([path,'ArrayBuffer['+v.byteLength+']#'+shortHash(Buffer.from(v))]);
   s.u8(T.buf);s.bytes(Buffer.from(v));return
  }
  if(tag==='[object Date]')return this.out?this.out.push([path,'Date('+fmtNum(v.getTime())+')']):(s.u8(T.date),s.f64(v.getTime()));
  if(v instanceof Memo){
   if(this.out){this.out.push([path,'['+v.items.length+']']);v.items.forEach((x,i)=>this.walk(x,path+'['+i+']'));return}
   s.u8(T.other);s.u32(v.items.length);
   for(const x of v.items){
    let d=this.memo.get(x);
    if(d===undefined){const sub=new Sink();this.hash(sub,x);d=sub.digest();if(typeof x==='object'&&x)this.memo.set(x,d)}
    s.str(d)
   }
   return
  }
  if(this.out){
   this.out.push([path,tag==='[object Object]'?'{}':tag]);
   for(const k of this.sortedKeys(v)){const x=v[k];if(typeof x!=='function')this.walk(x,path+'.'+k)}
   return
  }
  this.object(v,s)
 }
 object(v,s){
  const keys=this.sortedKeys(v);
  s.u8(T.obj);
  for(const k of keys){
   const x=v[k];
   if(typeof x==='function')continue;
   s.u8(1);s.key(k);
   if(typeof x==='number'){s.room(9);s.buf[s.n++]=T.num;s.buf.writeDoubleLE(x,s.n);s.n+=8}
   else this.walk(x,'')
  }
  s.u8(0)
 }
}
// Items are hashed once when first seen and then stand in by digest. Only
// for snapshots the game never mutates after taking them (rewind frames).
class Memo{constructor(items){this.items=items}}
function fmtKey(k){return typeof k==='string'?JSON.stringify(k):typeof k==='number'?fmtNum(k):String(k)}

function repr(v,labels,depth=0){
 switch(typeof v){
  case 'number':return fmtNum(v)
  case 'string':return JSON.stringify(v.length>160?v.slice(0,160)+'…('+v.length+')':v)
  case 'function':return 'function'
  case 'undefined':return 'undefined'
  case 'object':break
  default:return String(v)
 }
 if(v===null)return 'null'
 const label=labels?.get(v);
 if(label!==undefined)return '<'+label+'>'
 if(ArrayBuffer.isView(v))return toStr.call(v).slice(8,-1)+'['+(v.length??v.byteLength)+']#'+shortHash(viewBytes(v))
 if(depth>3)return '…'
 if(Array.isArray(v))return '['+(v.length>64?v.slice(0,64).map(x=>repr(x,labels,depth+1)).join(',')+',…('+v.length+')':v.map(x=>repr(x,labels,depth+1)).join(','))+']'
 const tag=toStr.call(v);
 if(tag==='[object Map]')return 'Map{'+[...v].map(([k,x])=>repr(k,labels,depth+1)+'=>'+repr(x,labels,depth+1)).join(',')+'}'
 if(tag==='[object Set]')return 'Set{'+[...v].map(x=>repr(x,labels,depth+1)).join(',')+'}'
 if(tag==='[object ArrayBuffer]')return 'ArrayBuffer['+v.byteLength+']#'+shortHash(Buffer.from(v))
 return '{'+Object.keys(v).sort().filter(k=>typeof v[k]!=='function').map(k=>k+':'+repr(v[k],labels,depth+1)).join(',')+'}'
}

class Stream{
 constructor(name,labels){this.name=name;this.labels=labels;this.sink=new Sink();this.walker=new Walker(labels);this.lines=null}
 rec(op,args){
  const s=this.sink;
  s.key(op);s.u32(args.length);
  for(let i=0;i<args.length;i++){
   const x=args[i];
   if(typeof x==='number'){s.room(9);s.buf[s.n++]=T.num;s.buf.writeDoubleLE(x,s.n);s.n+=8}
   else this.walker.hash(s,x)
  }
  if(this.lines)this.lines.push(op+'('+Array.prototype.map.call(args,x=>repr(x,this.labels)).join(', ')+')')
 }
 digest(){return this.sink.digest()}
}

module.exports={Sink,Walker,Stream,Memo,repr,fmtNum,bitsOf,shortHash,viewBytes}
