'use strict';
// Seven 8-bar excerpts of the recorded performance. The kick is 13 ms
// inside each beat, leaving room for a short, click-free handover.
const recordRate=32000,recordBeat=recordRate*60/138,layerFrames=449280,recordHead=1920;
const recordChords=[
 [50,57,62,65,69], // D minor
 [46,53,58,62,65], // B flat
 [41,48,53,57,60], // F
 [48,55,60,64,67], // C
 [43,50,55,58,62]  // G minor
];
const recordChanges=['00112233','13001300','44110033','44110000','13001133','00112233','00112233'];
// Kit with percussion, bass, electric guitar and synth. Match the levels
// of the original sections before following gameplay with the faders.
const recordTrim=[
 [1,1,1,1],[.944,.891,.977,1.135],[1,1,.917,1.065],[1,.944,1,.983],
 [.871,.881,1,.964],[.804,.714,.844,.826],[.783,.735,1,.729]
];
// Select by ride, independent of the order of the two tours. Each line
// is a sequence of takes followed by the four faders for that setting.
const recordSet=[
 ['015426',1,1,1.16,.85],['306215',.94,.92,.93,1.14],['251064',1.02,1,1.12,.91],
 ['405162',1,.99,1.03,1.06],['104562',1.06,1.06,1.14,.78],['316024',.89,1.07,.73,1.11],
 ['526014',1.06,1.05,1.17,.87],['640125',.98,1.03,1.07,1.06],['124506',1.03,1,1.08,.95],
 ['406351',.98,1.07,1.03,1.05],
 ['251406',1.06,1.03,1.15,.81],['043156',.95,.95,1.04,1.06],['204653',1.03,1,1.05,.99],
 ['360124',.92,1.02,.87,1.14],['520416',1.04,.99,1.13,.95],['613052',1.01,1,1.01,1.1],
 ['502164',1.04,1.06,1.14,.92],['361540',.95,.93,.93,1.11],['260415',1.06,1,1.15,.88],
 ['524160',1.05,1.01,1.14,.96],['314602',.92,.98,.86,1.12],['605124',1.01,1.04,1.06,1.02]
];
const recordings=(()=>{
 // At most three decoded takes, usually the playing take, its neighbour
 // and the next one. The compact source works offline, even on file URLs.
 let decoder,first,failed=false;
 const ready=new Map(),busy=new Map(),bad=new Set();
 function read(id){
  const b=ready.get(id);
  if(b){ready.delete(id);ready.set(id,b)}
  return b
 }
 function load(id){
  if(failed||bad.has(id)||read(id))return;
  if(busy.has(id))return busy.get(id);
  const pending=Promise.resolve().then(async()=>{
   const data=stemBank[id];
   let bytes;
   if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(data);
   else{
    const text=atob(data);
    bytes=new Uint8Array(text.length);
    for(let i=0;i<bytes.length;i++)bytes[i]=text.charCodeAt(i)
   }
   const b=await decoder.decodeAudioData(bytes.buffer);
   if(b.numberOfChannels!==2||b.sampleRate!==recordRate||abs(b.length-layerFrames*3)>2)
    throw Error('Unexpected stem layout');
   ready.set(id,b);
   if(ready.size>3)ready.delete(ready.keys().next().value)
  }).catch(()=>{
   bad.add(id);
   if(id===0)failed=true
  }).finally(()=>busy.delete(id));
  busy.set(id,pending);
  return pending
 }
 function prepare(){
  if(first||failed)return first;
  try{
   decoder=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,1,recordRate);
   if(!decoder.decodeAudioData||typeof stemBank==='undefined')throw Error('No recording decoder')
  }catch(e){failed=true;return}
  first=load(0).then(()=>{
   if(!failed){warmStretch(read(0));return load(2)}
  });
  return first
 }
 return {prepare,read,load,bad,get enabled(){return !!decoder&&!failed}}
})();
const stretchWork={};
function warmStretch(clip){
 if(!clip)return;
 const n=Math.ceil(recordBeat),l=new Float32Array(n-547),r=new Float32Array(n-547);
 const left=clip.getChannelData(0),right=clip.getChannelData(1);
 for(let i=0;i<2;i++)stretchBeat(left,right,recordHead,n,l,r,stretchWork)
}
function createPerformance(ctx,cache=recordings){
 const size=Math.ceil(recordBeat),tail=144;
 const left=new Float32Array(size+tail),right=new Float32Array(size+tail);
 let take=-1,part=-1,phrase=-1,next=-1,levels=null,carry=0,clip;
 function choose(ride){
  const plan=recordSet[ride][0];
  let index=part===ride?(phrase+1)%plan.length:0;
  if(+plan[index]===take)index=(index+1)%plan.length;
  return {index,id:+plan[index]}
 }
 function follow(ride){
  const id=choose(ride).id;
  if(next!==id){next=id;cache.load(id)}
 }
 function seek(beat){
  ({take,part,phrase,levels,carry}=beat);
  clip=cache.read(take);next=-1;
  if(!clip)cache.load(take)
 }
 function render(i,sec,seconds){
  const ride=scorePart(sec),k=i/4%32;
  if(!k||take<0){
   const {index,id}=choose(ride);
   const wanted=cache.bad.has(id)?0:id;
   const b=cache.read(wanted);
   if(b){take=wanted;clip=b}
   else{
    cache.load(wanted);
    if(!clip)return
   }
   part=ride;phrase=index;next=-1
  }
  if(!clip){
   clip=cache.read(take);
   if(!clip){cache.load(take);return}
  }
  // Preload after the downbeat. If a transfer is imminent, anticipate
  // the next ride so a phrase change is never a synchronous decode.
  if(k<30)follow(sec.end/speed<(32-k)*seconds?scorePart(section(sec.finish)):ride);
  const bias=recordSet[ride],push=clamp(line.thrust+.63*line.boost+.19*line.flow);
  const trims=recordTrim[take];
  const target=[
   trims[0]*bias[1],trims[1]*bias[2],
   trims[2]*bias[3]*(1+.092*push),trims[3]*bias[4]*(1+.135*push)
  ];
  if(!levels||!k)levels=target;
  const a=clip.getChannelData(0),b=clip.getChannelData(1);
  const pos=Math.round(k*recordBeat),n=Math.round((k+1)*recordBeat)-pos;
  const from=pos+recordHead,layer=layerFrames;
  const [kit,bass,guitar,synth]=levels;
  const dk=(target[0]-kit)/n,db=(target[1]-bass)/n,dg=(target[2]-guitar)/n,ds=(target[3]-synth)/n;
  for(let j=0;j<n+tail;j++){
   const t=from+j,h=min(n,j);
   const centre=a[t]*(kit+dk*h)+b[t]*(bass+db*h),g=guitar+dg*h,s=synth+ds*h;
   left[j]=centre+a[t+layer]*g+a[t+2*layer]*s;
   right[j]=centre+b[t+layer]*g+b[t+2*layer]*s
  }
  const exact=recordRate*seconds+carry,m=Math.round(exact);
  carry=exact-m;levels=target;
  const buffer=ctx.createBuffer(2,m+tail,recordRate);
  const l=buffer.getChannelData(0),r=buffer.getChannelData(1);
  stretchBeat(left,right,0,n,l.subarray(0,m),r.subarray(0,m),stretchWork);
  // Overlap the unmodified edges for 4.5 ms. This also covers sub-frame
  // start rounding as the device resamples to 44.1 or 48 kHz.
  for(let j=0;j<tail;j++){
   const u=step(0,tail,j);
   l[j]*=u;r[j]*=u;l[m+j]=left[n+j]*(1-u);r[m+j]=right[n+j]*(1-u)
  }
  return {buffer,take,part,phrase,levels,carry,span:m/recordRate,
   chord:+recordChanges[take][k>>2],tick:i,stereo:true,level:.644,pitch:1,side:0}
 }
 return {render,seek}
}
