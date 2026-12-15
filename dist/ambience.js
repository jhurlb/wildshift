'use strict';
// Short, reusable mono recordings synthesized locally. Keep the noise
// generator separate from the course, particles and musical phrasing.
const fieldRate=16000;
const fieldLengths={rain:4.71,surf:6.37,leaves:4.53,reef:3.89,water:2.76,
 rail:2.4,road:2.18,launch:2.57,prop:2.19,fin:1.87,cycle:1.32,ice:2.7,whale:4.29,roar:2.12};
function fieldSample(name,rate,seconds){
 const {sin,cos,abs,exp,sqrt,max,min,floor}=Math,TAU=Math.PI*2;
 const mix=(a,b,t)=>a+(b-a)*t;
 function step(a,b,x){const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
 const n=Math.round(seconds*rate),call=name==='whale'||name==='roar';
 const overlap=call?0:Math.round(rate*.128);
 const raw=new Float32Array(n+overlap);
 let seed=73117+n;
 function rand(){seed=Math.imul(seed,1664525)+1013904223|0;return seed/2147483648}
 // Subtract neighbouring filter bands to separate wash, spray and hiss.
 let bass=0,low=0,mid=0,high=0,phase=0;
 const throat=name==='roar'?[ [364,132,1],[773,193,.89],[1461,256,.68],[2230,336,.37] ].map(
  ([frequency,width,gain])=>({frequency,gain,r:exp(-Math.PI*width/rate),a:0,b:0})):null;
 for(let i=0;i<raw.length;i++){
  const t=i/rate,x=rand();
  bass+=.014*(x-bass);low+=.074*(x-low);mid+=.29*(x-mid);high+=.69*(x-high);
  const rumble=low-bass,foam=mid-low,hiss=high-mid;
  let y;
  switch(name){
   case 'rain':
    y=(.61*foam+.28*hiss+.78*rumble+.3*bass)*(.9+.07*sin(t*4.13)+.06*sin(t*8.12));break;
   case 'surf':{
    const swell=.5-.5*cos(2.16*t+.48*sin(1.82*t));
    y=rumble*(1.23+swell)+foam*(.18+.66*swell*swell)+.19*hiss*swell;break
   }
   case 'leaves':
    y=rumble+(.33*foam+.18*hiss)*(.76+.37*sin(t*3.84)+.19*cos(t*8.17)+.1*sin(t*16.3));break;
   case 'water':y=(.59+.28*sin(13*t)+.17*cos(t*7.1))*(1.37*rumble+.74*foam+.25*hiss);break;
   case 'reef':y=2.11*bass+.68*rumble;break;
   case 'fin':y=(.67+.28*cos(t*11.31))*(2.38*rumble+.2*foam);break;
   case 'ice':y=(foam+.66*hiss)*(.57+.23*cos(37*t)+.19*sin(t*14))+.24*rumble;break;
   case 'cycle':y=.17*foam+.31*rumble;break;
   case 'rail':
    phase+=TAU*(81.7+.74*sin(7*t)+1.84*bass)/rate;
    y=2.32*bass+1.4*rumble+.61*foam+.127*hiss+
      .081*sin(phase*2)+.048*sin(phase*5.106)+.026*sin(phase*12.84);break;
   case 'launch':case 'road':case 'prop':{
    const boat=name==='launch',plane=name==='prop';
    phase+=TAU*(boat?43:plane?52:64)*(1+.016*sin(t*5.11)+.021*low)/rate;
    const pulse=.64+.36*cos(phase*(plane?3:2));
    const motor=sin(phase)+.83*sin(2*phase)+.47*sin(3*phase+.32)+.26*sin(5*phase)+.14*sin(8*phase+.73);
    const churn=boat?pulse*(1.46*rumble+.65*foam):plane?pulse*(.87*rumble+.77*foam):.76*rumble+.54*foam+.21*hiss;
    y=.35*Math.tanh(.85*motor)+churn+.71*bass;break
   }
   case 'roar':{
    // Unequal glottal pulses and turbulent air excite a widening vocal
    // tract. The pitch crests just before the rider passes the snowbank.
    const jaw=step(.04,.34,t)*step(1.38,.73,t);
    const growl=step(.014,.21,t)*step(1.58,.86,t);
    const pitch=49+44*step(.034,.31,t)-36*step(.34,1.22,t)+3.2*sin(22*t)+27*bass;
    phase+=TAU*pitch/rate;
    const pulse=max(0,sin(phase+.21*sin(.491*phase)))**5;
    const air=(pulse-.166)*(.92+.41*sin(.5*phase))+.22*foam+.104*x;
    let body=.168*sin(phase)+.083*sin(phase*.498);
    for(const b of throat){
     const a=TAU*b.frequency*(.81+.211*jaw+.025*sin(17*t))/rate;
     const v=air*(1-b.r)+2*b.r*cos(a)*b.a-b.r*b.r*b.b;
     b.b=b.a;b.a=v;
     body+=v*b.gain
    }
    y=growl*(.67+.3*jaw+.053*sin(t*49))*Math.tanh(1.95*body+.622*rumble);
    y+=.23*(raw[i-3531]||0)+.121*(raw[i-5721]||0);
    y*=step((n-1)/rate,1.55,t);break
   }
   case 'whale':{
    // A descending moan with an airy upper partial and a quieter reply.
    const a=step(.03,.65,t)*step(2.69,1.54,t),b=step(2.18,2.72,t)*step(4.18,3.16,t);
    const pitch=108+49*step(0,.76,t)-78*step(.72,2.32,t)+115*step(2.17,3.37,t)-43*step(3.12,4.13,t);
    phase+=TAU*(pitch+1.73*sin(10*t)+.59*sin(17*t)+bass)/rate;
    const overtone=sin(phase*2+.6*sin(3*t))+.37*sin(phase*3)+.22*sin(phase*4);
    y=(a+.47*b)*(.59*sin(phase)+(.33+.21*sin(3.1*t))*overtone+.22*rumble)+
      .24*(raw[i-2881]||0)+.13*(raw[i-5089]||0);
    y*=step((n-1)/rate,3.89,t);break
   }
  }
  raw[i]=y
 }
 // Individual close drops and trapped bubbles ride over the diffuse bed.
 if(['rain','reef','fin','water'].includes(name)){
  const rain=name==='rain',water=name==='water';
  const count=(rain?61:water?26:11)*seconds;
  for(let k=0;k<count;k++){
   const start=floor((1+rand())*.5*raw.length),hz=(rain?1060:water?640:370)*(1+.64*rand());
   const amp=(rain?.44:water?.52:.35)*(1+.68*rand());
   const life=(rain?.012:.032)*(1+.51*rand());
   for(let j=0;j<rate*life*4&&start+j<raw.length;j++){
    const t=j/rate,v=t/life;
    const tone=sin(TAU*hz*t*(1+(rain?-.057:.14)*v));
    raw[start+j]+=amp*step(0,.12,v)*exp(-v)*(rain?.78*rand()+.56*tone:tone+.21*rand())
   }
  }
 }
 // Two axles per bogie. Excite the steel after each joint click.
 if(name==='rail'||name==='cycle'){
  const rail=name==='rail',period=rail?.6:.047;
  for(let at=.014;at<raw.length/rate;at+=period){
   for(const offset of rail?[0,.096,.364,.449]:[0]){
    const start=floor(rate*(at+offset+.002*rand())),level=(rail?.85:.29)*(1+.21*rand());
    for(let j=0;j<rate*(rail?.108:.016)&&start+j<raw.length;j++){
     const u=j/rate;
     const metal=rail?sin(824*u)+.54*sin(2089*u)+.31*sin(4981*u):sin(8109*u);
     raw[start+j]+=level*step(0,.002,u)*(metal*exp(-(rail?47:370)*u)+(rail?.93:1.39)*rand()*exp(-(rail?129:480)*u))
    }
   }
  }
 }
 // Blend the tail through the start so the wrap is a continuous waveform.
 const samples=raw.subarray(0,n);
 for(let i=0;i<overlap;i++){
  const a=step(0,overlap,i);
  samples[i]=mix(raw[n+i],raw[i],a)/sqrt(a*a+(1-a)*(1-a))
 }
 // Round off the brief metal transients before matching overall levels.
 if(name==='rail')for(let i=0;i<n;i++)samples[i]=Math.tanh(samples[i]*.83);
 let sum=0,peak=0;
 for(let i=0;i<n;i++){sum+=samples[i]*samples[i];peak=max(peak,abs(samples[i]))}
 const scale=min(.86/peak,.15/sqrt(sum/n));
 for(let i=0;i<n;i++)samples[i]*=scale;
 return samples
}

// Work ahead while the title scene is open. The worker needs neither
// audio permission nor a network request, even on a local file URL.
const fieldBank=new Map();
function prepareAmbience(){
 if(!window.AudioContext&&!window.webkitAudioContext)return;
 const bake=()=>{
  for(const [key,seconds] of Object.entries(fieldLengths))
   fieldBank.set(key,fieldSample(key,fieldRate,seconds))
 };
 if(!window.Worker){bake();return}
 let url,worker;
 function done(){
  if(worker)worker.terminate();
  if(url)URL.revokeObjectURL(url)
 }
 try{
  const code=fieldSample.toString()+'\nonmessage=({data:[rate,lengths]})=>{'+
    'const bank=Object.entries(lengths).map(([key,len])=>[key,fieldSample(key,rate,len)]);'+
    'postMessage(bank,bank.map(([,a])=>a.buffer))}';
  url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  worker=new Worker(url);
  worker.onmessage=e=>{done();for(const [name,data] of e.data)fieldBank.set(name,data)};
  worker.onerror=()=>{done();bake()};
  worker.postMessage([fieldRate,fieldLengths])
 }catch{done();bake()}
}

// The game clock chooses what to hear. The audio clock smooths the
// controls between frames. Warnings have their own lane and range rules.
function createAmbience(ctx,output){
 const bus=ctx.createGain(),buffers=new Map(),live=new Map(),mixList=[];
 bus.gain.value=0;bus.connect(output);
 function retire(v,now){
  v.gain.gain.setTargetAtTime(0,now,.026);
  v.source.stop(now+.18)
 }
 function stop(){
  const now=ctx.currentTime;
  for(const voice of live.values())retire(voice,now);
  live.clear();bus.gain.setTargetAtTime(0,now,.018)
 }
 function add(key,name,level,pan=0,rate=1,cutoff=6100,offset=0){
  if(level<.0004)return;
  mixList.push({key,name,level,pan,rate,cutoff,offset})
 }
 function start(q,now){
  if(!buffers.has(q.name)){
   const data=fieldBank.get(q.name);
   if(!data)return;
   const b=ctx.createBuffer(1,data.length,fieldRate);
   b.getChannelData(0).set(data);buffers.set(q.name,b)
  }
  const source=ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
  const pan=ctx.createStereoPanner?.();
  source.buffer=buffers.get(q.name);source.loop=q.name!=='whale'&&q.name!=='roar';
  source.playbackRate.value=q.rate;gain.gain.value=0;
  filter.type='lowpass';filter.frequency.value=q.cutoff;
  source.connect(filter);filter.connect(gain);
  if(pan){pan.pan.value=q.pan;gain.connect(pan);pan.connect(bus)}else gain.connect(bus);
  source.start(now,q.offset);
  const v={source,filter,gain,pan};
  live.set(q.key,v);
  return v
 }
 function mixFrame(now,warning){
  // Preserve the loudest sources through a pack. Cap their combined
  // power and leave extra room for an in-lane horn or a shouted warning.
  if(mixList.length>8){
   for(const q of mixList)q.priority=q.level*(live.has(q.key)?1.14:1);
   mixList.sort((a,b)=>b.priority-a.priority);mixList.length=8
  }
  let power=0;
  for(const q of mixList){
   const v=live.get(q.key)||start(q,now);
   if(!v)continue;
   v.keep=true;
   power+=q.level*q.level;
   v.source.playbackRate.setTargetAtTime(q.rate,now,.041);
   v.filter.frequency.setTargetAtTime(q.cutoff,now,.061);
   v.gain.gain.setTargetAtTime(q.level,now,.048);
   if(v.pan)v.pan.pan.setTargetAtTime(q.pan,now,.035)
  }
  for(const [key,v] of live){
   if(!v.keep){retire(v,now);live.delete(key)}
   else v.keep=false
  }
  bus.gain.setTargetAtTime((warning?.56:1)*min(1,.143/sqrt(power+.000001)),now,warning?.056:.32);
  mixList.length=0
 }
 // Rolling stock is heard along its full length. An anchored boat or
 // parked train never produces a moving engine or wheel sound.
 function moving(h){
  if(h.hit||(!h.race&&(!h.drive||h.s-D>58)))return;
  let name,amp,rate=1;
  const wet=h.id===5;
  if(wet){
   name='fin';
   const stroke=cos((time+h.s)*[3,3.2,3.1][h.type]);
   amp=[.049,.071,.084][h.type]*(.52+.48*stroke*stroke);
   rate=[1.31,1.03,.68][h.type]
  }else if(h.id===0&&!h.type){name='rail';amp=.111}
  else if((h.id===7&&!h.type)||h.race){name='road';amp=h.bus?.096:.085;rate=h.race?2.13:h.bus?.71:1.18}
  else if(h.id===3&&!h.type){name='launch';amp=.099}
  else if(h.id===1&&h.type===2){name='prop';amp=.081}
  else return;
  const s=obstacleS(h),length=h.id===0||h.id===7?obstacleDepth(h):0;
  const z=s-D+clamp(D-s,0,length),x=h.l*LANE-runner.x;
  const d=sqrt(x*x+z*z+5),ahead=z/d,side=x/d;
  const range=wet?23:h.race?21:47;
  if(d>=range)return;
  const v=closingSpeed(h,s),wave=wet?1480:343;
  const shift=clamp((wave+speed*ahead+runner.lineV*side)/(wave-v*ahead),.79,1.23);
  const approach=wet?1:.68+.32*clamp(abs(v)/9);
  const level=amp*approach*step(range,range*.34,d)/sqrt(1+d*d*(wet?.027:.013));
  const shade=step(-1,.42,ahead)*step(range,4,d);
  const pitch=rate*shift*(.95+.014*(h.variant??3));
  add(h,name,level,.9*side,pitch,wet?790+970*shade:1140+4140*shade,mod(h.s*.073,fieldLengths[name]))
 }
 function whale(key,age,pan,amp,rate){
  const offset=age*rate;
  if(offset>=0&&offset<fieldLengths.whale)add(key,'whale',amp,pan,rate,1450,offset)
 }
 function landmarks(sec,f){
  const {id,index,track}=sec;
  if(!expedition){
   const dive=(D-track.dive)/speedAt(track.dive);
   // The breach peaks 0.73 s before submersion. Let the quieter answer
   // carry on below the surface instead of cutting it at the handoff.
   whale('dive',dive+1.74,.43,.083,.86);
   add('splash','water',.083*step(-.94,-.13,dive)*step(.91,.06,dive),.56,.88);
   const falls=abs((D-track.lake)/speedAt(track.lake));
   add('cascade','surf',.085*step(1.41,.13,falls),-.21,1.53);
   if(id===5){
    const middle=(track.dive+track.beach)*.5;
    whale('deep',(D-middle)/speedAt(middle),-.58,.046,.72);
    const school=track.dive+48+62*Math.round((D-track.dive-48)/62);
    if(school>=track.dive+48&&school<track.beach-48){
     const x=((school-track.dive)%124===48?2:-2)+2.55*sin(time*.7+school);
     add('shoal','fin',.045*step(21,1,abs(D-school)),x*.15,1.61,1930)
    }
   }
   if(id===7){
    for(let s=track.city+25+60*Math.ceil((D-track.city-42)/60);s<min(track.finish,D+95);s+=60){
     if(s<track.city||stageAt(s))continue;
     const v=crossingVehicle(s,section(s));
     if(!v)continue;
     const dx=v.x-runner.x,d=Math.hypot(dx,s+2-D);
     add('cross'+s,'road',.051*step(69,11,d)*step(31,19,abs(v.x)),.76*dx/max(14,abs(dx)),v.bus?.72:1.1,2150)
    }
   }
   // A four-car train crosses the last street above the player.
   const edge=id===0&&track.round?track.base:track.finish;
   const t=(D-edge)/speedAt(edge);
   add('metro','rail',.09*step(1.49,.11,abs(t)),.68*clamp(t,-1,1),1.1-.11*t,2900)
  }
  if(f?.yeti){
   const v=f.yeti,offset=yetiTime(v)+.52;
   if(offset>=0&&offset<fieldLengths.roar){
    const x=v.x-runner.x,z=v.s-D;
    const pan=.87*x/Math.hypot(x,z,1.45);
    const rear=step(1,-14,z);
    const level=.149*step(112,32,z)*(1-.26*rear)/(1+.022*abs(x));
    add(v,'roar',level,pan,1,3970-2290*rear,offset)
   }
  }
  if(!f?.event.length)return;
  const k=sec.wild?.incident??id,mark=f.event[1]||f.event[0];
  const t=(D-mark.s)/speedAt(mark.s),fx=f.fx||0;
  if(k===3){
   whale('breach',t+1.36,.49,.081,index===3?.92:1.03);
   add('breachFoam','water',.061*step(-.2,.61,t)*step(1.6,.66,t),.58,1.16)
  }
  if(!fx)return;
  if(k===0)add('express','rail',.086*fx*step(1.86,.15,abs(t)),.56*clamp(t,-1,1),1-.08*t,3100);
  if(k===1)add('flyby','prop',.062*fx*step(2.29,.18,abs(t-.62)),.43*sin(1.7+t),.97-.088*t,2760);
  if(k===5)add('school','fin',.053*fx,.51*sin(1.67*t),1.4,1630);
  if(k===2||k===8)add('squall','surf',.054*fx,.26*sin(2*t),index===4?1.48:.53,1800)
 }
 function update(now,warning){
  const sec=section(D),{id,index:i,wild}=sec,r=runner.ride;
  const sub=skyState.submerged||0;
  const rain=step(.016,.98,skyState.rain||0)**.54*(1-sub);
  const sideRoute=stageAt(D),roof=sideRoute&&[0,5,6].includes(wild?.branch??id);
  // Two uncorrelated stretches of rain, more muted under cover.
  for(const a of signs)add('rain'+a,'rain',.049*rain*(roof?.54:1),a*.73,1+.023*a,roof?1440:6120,1.3+.97*a);
  const fade=step(0,1.16,min(sec.u,sec.end)/speed);
  const coast=wild?[.017,.045,.028,.034,.058,0,0,0,0,0,.013,0][i]:
                   [.024,.013,.015,.05,.046,0,0,0,.057][id];
  const shore=coast*(1-sub)*fade*(.87+.13*sin(.88*time));
  add('coast','surf',shore,.47,.88,3700);
  add('undertow','surf',shore*.67,-.53,.71,2060,3.73);
  const city=wild?i===0||i===11:id===7||id===6;
  if(city)add('traffic','road',.017*fade*(1-.64*(skyState.blackout||0)),.2*sin(time*.47),.79+.06*sin(time*.86),470);
  add('deepWater','reef',.065*sub,-.22,.87,1410);
  if(wild?[2,8,9].includes(i):id===2||id===8){
   add('trees','leaves',.04*fade*(.81+.18*cos(1.18*time)),.54*sin(time*.86),.84,3560)
  }
  if(wild?.cycle&&i!==6){
   add('hub','cycle',fade*r.grip*(.023+.018*abs(r.bank)),.16,.78+min(.55,speed*.007),4180)
  }
  if(i===3||i===4){
   const blade=sin(r.stroke);
   add('oars','water',fade*r.grip*(.012+.072*blade**4),-.57*blade,1.17,4080)
  }
  if(i===10||!wild&&id===2){
   const edge=i===10?sin(r.stroke):runner.edge;
   add('blade','ice',fade*r.grip*(.012+.051*edge*edge),.35*edge,i===10?1.19:.69,4510)
  }
  for(const h of hazards)moving(h);
  landmarks(sec,line.forks.get(sec.start));
  mixFrame(now,warning)
 }
 return {update,stop}
}
