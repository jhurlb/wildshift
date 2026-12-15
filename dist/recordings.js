'use strict';
// Three eight-bar takes each from Wildshift Vol. 3, Vol. 1 and Vol. 2.
// The three stereo sections in each stream contain kit + bass (one
// channel each), guitar, then synth. Percussion is mixed into the kit.
// Decoding at 32 kHz leaves 60 ms of clean audio before the first beat.
const recordRate=32000,recordHead=1920;
const recordGrid=[
 {bpm:113,frames:547840}, // Vol. 3, bars 25, 73, 81
 {bpm:110,frames:562560}, // Vol. 1, bars 17, 33, 65
 {bpm:108,frames:572800}  // Vol. 2, bars 17, 25, 49
];
const recordChords=[
 [47,54,59,62,66], // B minor
 [43,50,55,59,62], // G
 [40,47,52,55,59], // E minor
 [42,49,54,57,61], // F sharp minor
 [43,50,55,58,62], // G minor
 [51,58,63,67,70], // E flat
 [41,48,53,57,60], // F
 [48,55,60,64,67], // C
 [48,55,60,63,67], // C minor
 [41,48,53,55,60]  // F suspended
];
// Anchor pickups to the roots, fifths and shared tones of each passage.
const recordChanges=['00000000','00001111','22110000','44444444','55446666',
 '88554444','99998888','99998888','99998888'];
const recordTrim=[
 [.996,1.033,1.016,1.303],[.826,.95,.84,1.303],[.747,.879,1.115,1.303],
 [.956,1.147,1.479,1.166],[.962,1.084,1.245,1.072],[.823,1.173,1.479,.804],
 [.909,.919,1.479,1.303],[.975,.981,1.222,1.303],[1.019,1.02,1.453,1.303]
];
// Select by ride, independent of the order of the two tours. Each line
// is a sequence of takes followed by the four faders for that setting.
const recordSet=[
 ['012345678',1,1,1.16,.85],['345678012',.94,.92,.93,1.14],['534867201',1.02,1,1.12,.91],
 ['678345012',1,.99,1.03,1.06],['786012345',1.06,1.06,1.14,.78],['876354012',.89,1.07,.73,1.11],
 ['120453876',1.06,1.05,1.17,.87],['435687012',.98,1.03,1.07,1.06],['201543786',1.03,1,1.08,.95],
 ['354786201',.98,1.07,1.03,1.05],
 ['687345120',1.06,1.03,1.15,.81],['453867120',.95,.95,1.04,1.06],['534786012',1.03,1,1.05,.99],
 ['345867201',.92,1.02,.87,1.14],['867345120',1.04,.99,1.13,.95],['354678012',1.01,1,1.01,1.1],
 ['102534687',1.04,1.06,1.14,.92],['435678012',.95,.93,.93,1.11],['021345678',1.06,1,1.15,.88],
 ['210345687',1.05,1.01,1.14,.96],['543876012',.92,.98,.86,1.12],['786120453',1.01,1.04,1.06,1.02]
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
   if(b.numberOfChannels!==2||b.sampleRate!==recordRate||abs(b.length-recordGrid[floor(id/3)].frames*3)>2)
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
   if(!failed){warmStretch(read(0));return load(+recordSet[10][0][0])}
  });
  return first
 }
 return {prepare,read,load,bad,get enabled(){return !!decoder&&!failed}}
})();
const stretchWork={};
function warmStretch(clip){
 if(!clip)return;
 const n=Math.ceil(recordRate*60/recordGrid[0].bpm),l=new Float32Array(n-547),r=new Float32Array(n-547);
 const left=clip.getChannelData(0),right=clip.getChannelData(1);
 for(let i=0;i<2;i++)stretchBeat(left,right,recordHead,n,l,r,stretchWork)
}
function createPerformance(ctx,cache=recordings){
 // Size the shared work buffers for the longest source beat (108 BPM).
 const size=Math.ceil(recordRate*60/min(...recordGrid.map(q=>q.bpm))),tail=144;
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
  ({take,part,phrase,levels,carry,next}=beat);
  clip=cache.read(take);
  if(next>=0)cache.load(next);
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
  if(k<30){
   const pace=speed*(1+boostGain*line.thrust);
   follow(sec.end/pace<(32-k)*seconds?scorePart(section(sec.finish)):ride)
  }
  const bias=recordSet[ride],push=clamp(line.thrust+.63*line.boost+.19*line.flow);
  const trims=recordTrim[take];
  const target=[
   trims[0]*bias[1],trims[1]*bias[2],
   trims[2]*bias[3]*(1+.092*push),trims[3]*bias[4]*(1+.135*push)
  ];
  if(!levels||!k)levels=target;
  const a=clip.getChannelData(0),b=clip.getChannelData(1);
  const group=floor(take/3),{bpm,frames:layer}=recordGrid[group];
  const recordBeat=recordRate*60/bpm;
  const pos=Math.round(k*recordBeat),n=Math.round((k+1)*recordBeat)-pos;
  const from=pos+recordHead;
  const [kit,bass,guitar,synth]=levels;
  const dk=(target[0]-kit)/n,db=(target[1]-bass)/n,dg=(target[2]-guitar)/n,ds=(target[3]-synth)/n;
  for(let j=0;j<n+tail;j++){
   const t=from+j,h=min(n,j);
   const centre=a[t]*(kit+dk*h)+b[t]*(bass+db*h),g=guitar+dg*h,s=synth+ds*h;
   left[j]=centre+a[t+layer]*g+a[t+2*layer]*s;
   right[j]=centre+b[t+layer]*g+b[t+2*layer]*s
  }
  // A quiet ghost stroke of the live kit on the last offbeat joins
  // different keys. The pitched parts never overlap by more than the
  // de-click window and the kick and bass continue at full level.
  if(k===31&&next>=0&&floor(next/3)!==group){
   const off=n>>1;
   for(let j=0;j<off;j++){
    const tap=a[from+j]*target[0]*.247*step(0,84,j)*step(off,off-426,j);
    left[off+j]+=tap;right[off+j]+=tap
   }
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
  return {buffer,take,part,phrase,levels,carry,next,span:m/recordRate,
   chord:+recordChanges[take][k>>2],tick:i,stereo:true,level:.644,pitch:1,side:0}
 }
 return {render,seek}
}
