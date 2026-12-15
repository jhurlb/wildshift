'use strict';
// Wildshift / "Following the tide" — a nine-ride arrangement on one clock.
const audio=(()=>{
 let ambience,ctx,mixBus,musicBus,filter,music=false,echo,noise,motor,motorGain,tick=0,when=0,wind,gust,surface,surfaceGain,active=false,prev=-1;
 const chords=[[50,57,61,64,66],[52,56,59,62,66],[49,56,59,64,68],[47,54,57,61,64],[50,54,57,64,69],[52,59,62,66,68],[54,57,61,64,69],[52,56,59,62,66]],
 melody=[0,,3,4,,3,,,2,,1,,,2,,1, 0,,,3,,4,,2,,,1,,2,,,4, 3,,,2,1,,0,,,3,,2,1,,,, 2,,3,,,4,,3,,1,,,0,,,];
 // One contact, a ringing tongue and a second, lighter strike against the rim.
 // Bake these nine original instruments once. During a run, each hit needs
 // only a buffer voice, a gain envelope and an optional stereo pan.
 let coins=[],harmony=0,previousHarmony=0,changeAt=0,lastStrike=-1;
 const phrase=[2,0,1,3,2,4,3,5, 4,2,3,1,0,2,4,3];
 function mint(k){
  // Modes of the resonator, decay time, wind, upward pitch scoop.
  const [overtone,decay,air,bend]=[
   [2.712,.046,.017,.06], [2.012,.065,.045,.11], [3.196,.068,.009,.023],
   [2.414,.049,.022,.34], [3.91,.033,.032,.064],
   [1.997,.073,.029,.46], [2.583,.029,.031,.074], [3.011,.052,.024,.036],
   [2.378,.048,.054,.242]
  ][k];
  const rate=24000,buffer=ctx.createBuffer(1,rate*.36,rate),data=buffer.getChannelData(0);
  const omega=TAU*note(74);
  let rnd=4171,prev=0,soft=0;
  for(let i=0;i<data.length;i++){
   const t=i/rate,tail=max(0,t-.021),gate=(1-exp(-t*1500))*step(.36,.29,t);
   rnd=Math.imul(rnd,1664525)+1013904223|0;
   let n=rnd/2147483648;
   soft+=.42*((n-prev)-soft);prev=n;
   const phase=omega*(t+bend*.009*exp(-t/.009));
   const contact=.14*soft*exp(-t/.0038)+.071*sin(omega*5.19*t)*exp(-t/.005);
   const body=.106*sin(phase+.97*exp(-t/.012)*sin(phase*1.46))*exp(-t/decay);
   const rim=(.038*sin(overtone*phase)+.024*sin((overtone+.026)*phase))*exp(-t/(decay*.47));
   const flick=(1-exp(-tail*950))*exp(-tail/(decay*.68))*
     (.042*sin(omega*2.003*tail)+.022*sin(omega*3.014*tail));
   data[i]=gate*(contact+body+rim+flick+air*soft*exp(-t/.043))
  }
  return buffer
 }
 function pickup(t,n,lane,accent=false){
  const c=chords[t<changeAt?previousHarmony:harmony];
  const tones=[c[1]+12,c[2]+12,c[0]+24,c[3]+12,c[4]+12,c[1]+24];
  const midi=tones[accent?5:phrase[n%phrase.length]];
  const fast=t-lastStrike<.125,src=ctx.createBufferSource(),env=ctx.createGain();
  src.buffer=coins[section(D).id];
  src.playbackRate.value=note(midi)/note(74);
  const volume=(fast?.74:1)*(n%4===0?1.08:.94);
  env.gain.setValueAtTime(volume,t);
  env.gain.exponentialRampToValueAtTime(.0001,t+(fast?.32:.72));
  src.connect(env);
  if(lane&&ctx.createStereoPanner){
   const pan=ctx.createStereoPanner();pan.pan.value=.29*lane;
   env.connect(pan);pan.connect(mixBus)
  }else env.connect(mixBus);
  if(accent||n%8===7)env.connect(echo);
  src.start(t);lastStrike=t
 }
 // Bake the horns and exclamations once so they can share the game's
 // stereo mix, pause and mute controls on browsers without voice services.
 const calls=[],horns=[];
 // Five air bells share the same valve. The heavier reeds start later,
 // and the higher bells lose pressure first as the valve closes.
 function railHorn(data,rate,random){
  const bells=[
   [184.7,1,.041,.832],[220.4,.86,.028,.808],[277.6,.71,.019,.783],
   [329.2,.59,.011,.761],[370.8,.44,.015,.738]
  ];
  for(const [hz,weight,delay,release] of bells){
   let phase=0,flutter=0;
   for(let i=floor(delay*rate);i<data.length;i++){
    const t=i/rate,age=t-delay;
    const pressure=step(0,.068,age)*step(release+.118,release,t);
    flutter+=.019*(random()-flutter);
    const wander=.0027*sin(31*t+hz)+.0016*sin(56*t+hz*.24)+.011*flutter;
    const pitch=1-.056*exp(-age*68)-.036*step(release,release+.163,t)+wander;
    phase+=TAU*hz*pitch/rate;
    // Brass harmonics build as the air column fills, then ring down.
    const f=sin(phase),c=2*cos(phase),second=f*c,third=second*c-f;
    const fourth=third*c-second,fifth=fourth*c-third,sixth=fifth*c-fourth;
    const body=f+.69*second+.48*third+.23*fourth;
    const bite=.29*fifth+.192*sixth+.14*(sixth*c-fifth);
    const ring=exp(-max(0,t-release)*26)*step(0,.034,age);
    data[i]+=weight*(.134*ring*f+pressure*(body+pressure*bite)*(.89+.17*flutter))
   }
  }
  // The initial air rush and the short returns off the viaduct are
  // part of the sample, so a passing train uses a single source node.
  let slow=0,fast=0;
  for(let i=0;i<data.length;i++){
   const t=i/rate,n=random();
   slow+=.057*(n-slow);fast+=.57*(n-fast);
   const hiss=.42*exp(-t*19)+.101*step(.89,.72,t)+.22*exp(-abs(t-.817)*27);
   const direct=Math.tanh(data[i]*.57)+(fast-slow)*hiss*step(0,.009,t);
   const early=i>=1696?data[i-1696]:0,late=i>=3104?data[i-3104]:0;
   data[i]=(direct+.194*early+.106*late)*step(1.19,1.025,t)
  }
 }
 function streetSample(k,voice){
  const rate=32000,duration=voice?[.52,.63,.45][k]:[1.19,.49,.74][k];
  const buffer=ctx.createBuffer(1,Math.round(rate*duration),rate),data=buffer.getChannelData(0);
  let seed=441+k;
  const random=()=>{seed=Math.imul(seed,1664525)+1013904223|0;return seed/2147483648};
  if(voice){
   // Glottal pulses through four moving vocal resonances. The opening
   // breath, vowel and closing glide differ for "hey", "whoa" and "oi".
   const [f0,start,open,end]=[
    [245,[590,1630,2440],[776,1920,2730],[312,2410,2980]],
    [182,[312,675,2080],[697,1070,2470],[333,746,2220]],
    [301,[592,940,2610],[747,1040,2830],[382,2550,3170]]
   ][k];
   const banks=[90,128,175,235].map((w,j)=>({a:0,b:0,r:exp(-PI*w/rate),amp:[1,.66,.31,.12][j]}));
   let phase=0,drift=0;
   for(let i=0;i<data.length;i++){
    const t=i/rate,u=t/duration;
    drift=.975*drift+.025*random();
    const pitch=f0*(.79+.51*step(.043,.32,u)-.62*step(.36,.968,u)+.11*drift+.018*sin(39*t));
    phase=(phase+pitch/rate)%1;
    const breath=step(0,.045,u)*step(.26,.063,u);
    const gate=step(k===0?.085:0,.21,u)*step(.995,.52,u);
    const excitation=gate*((phase<.49?sin(phase*TAU/.49):0)+.039*random())+breath*random()*(k===0?.55:.082);
    let v=0;
    for(let j=0;j<banks.length;j++){
     const b=banks[j];
     const freq=j===3?3570:mix(mix(start[j],open[j],step(.053,.33,u)),end[j],step(.39,.87,u));
     const y=excitation*(1-b.r)+2*b.r*cos(TAU*freq/rate)*b.a-b.r*b.r*b.b;
     b.b=b.a;b.a=y;v+=y*b.amp
    }
    data[i]=v+.022*breath*random()
   }
  }else if(k===0){
   railHorn(data,rate,random)
  }else{
   const pipes=k===1?[405,506]:[293,369];
   const phases=pipes.map(()=>0);
   for(let i=0;i<data.length;i++){
    const t=i/rate,u=t/duration,flutter=.004*sin(35*t)+.004*random();
    const gate=(a,b)=>step(a,a+.03,t)*step(b+.055,b,t);
    const air=gate(0,k===1?.386:.625);
    let v=.055*random();
    for(let j=0;j<pipes.length;j++){
     const f=pipes[j]*(1+flutter-.034*(1-air));
     const a=phases[j]+=TAU*f/rate;
     v+=(sin(a)+.57*sin(a*2)+.296*sin(a*3)+.23*sin(a*4)+.139*sin(a*6)+.057*sin(a*9))/(1+j*.28)
    }
    data[i]=air*Math.tanh(.794*v)*(.76+.24*u);
   }
  }
  let peak=0;
  for(let i=0;i<data.length;i++)peak=max(peak,abs(data[i]));
  const scale=(voice?.44:k===0?.293:.216)/peak;
  for(let i=0;i<data.length;i++)data[i]*=scale;
  return buffer
 }
 // Short mono sources. Spatial gain, filtering and pitch are applied by
 // the same live pass model as the train, after synthesis.
 const encounters={},lengths={fog:1.37,gull:.69,prop:1.02,rival:.79,plume:.52,paddle:.61,glide:.79};
 function encounterSample(kind){
  const rate=32000,duration=lengths[kind],buffer=ctx.createBuffer(1,Math.round(duration*rate),rate);
  const data=buffer.getChannelData(0);
  let seed=883,phase=0,lo=0,hi=0,peak=0;
  const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return seed/2147483648};
  const bubbles=Array.from({length:kind==='plume'?17:8},()=>[(noise()+1)*duration*.36,510+(1+noise())*470]);
  for(let i=0;i<data.length;i++){
   const t=i/rate,u=t/duration,n=noise();
   lo+=(n-lo)*.024;hi+=(n-hi)*.26;
   let x=0;
   if(kind==='fog'){
    // Two slightly mistuned low reeds, their overtones and a long
    // harbour reflection keep the bass audible on small speakers.
    const breath=step(0,.13,t)*step(1.07,.841,t);
    phase+=TAU*(91.7+4.1*breath+.43*sin(t*18)+lo)/rate;
    for(const ratio of [1,1.476]){
     const a=phase*ratio;
     x+=sin(a)+.53*sin(2*a+.27)+.28*sin(3*a)+.115*sin(5*a)+.079*sin(7*a)
    }
    x=breath*(Math.tanh(x*.69)+.21*lo)+.193*(data[i-5919]||0)+.104*(data[i-8267]||0)
   }else if(kind==='gull'){
    const v=t<.445?t/.445:(t-.445)/.245;
    const f=(t<.445?1:.79)*(1390+307*step(0,.18,v)-767*step(.16,1,v)+45*sin(57*t));
    phase+=TAU*f/rate;
    x=step(0,.117,v)*step(1,.533,v)*(.63*sin(phase)+.233*sin(2*phase)+.11*sin(3*phase)+.145*hi)
   }else if(kind==='prop'||kind==='rival'){
    const kart=kind==='rival';
    const rev=kart?138+31*u+5*sin(t*17):49.3+2.64*u+1.11*sin(t*13);
    phase+=TAU*(rev+lo*3)/rate;
    const blades=.5+.5*cos(phase*2);
    const engine=sin(phase)+.52*sin(phase*2)+.41*sin(phase*4)+.24*sin(phase*7)+.146*sin(phase*11);
    x=Math.tanh(.77*engine)+.94*lo+.34*hi+(kart?.19*sin(phase*5.03):blades*(.38*hi+.33*sin(phase*3)))
   }else{
    // Fin strokes, displacement and rising bubbles, rather than voices.
    const ray=kind==='glide',pulse=sin(PI*u*(kind==='paddle'?2:1))**2;
    x=lo*(ray?4.9:2.3)*(.22+pulse)+.18*hi*pulse;
    for(const [start,freq] of bubbles){
     const a=t-start;
     if(a>0&&a<.087)x+=(ray?.12:.372)*sin(TAU*freq*a*(1+2*a))*exp(-65*a)*step(0,.003,a)
    }
   }
   const sample=x*step(0,kind==='prop'?.115:.021,t)*step(1,.764,u);
   data[i]=sample;peak=max(peak,abs(sample))
  }
  const gain=({fog:.312,gull:.173,prop:.262,rival:.21,glide:.188,paddle:.194,plume:.17})[kind]/peak;
  for(let i=0;i<data.length;i++)data[i]*=gain;
  return buffer
 }
 // Each warning starts once, then follows its source even if the rider
 // dodges or the obstacle leaves the course's active list.
 const passing=new Set();
 function followSource(sound,now,initial=false){
  const {h,src,gain,pan,filter,pitch}=sound;
  const nose=obstacleS(h),dz=nose-D,dx=h.l*LANE-runner.x;
  const distance=sqrt(dx*dx+dz*dz+2.25);
  const forward=dz/distance,side=dx/distance;
  // Differentiate the approach curve used by obstacleS. The lane change
  // contributes to receiver velocity along the same line of sight.
  const vehicle=closingSpeed(h,nose);
  const listener=speed*forward+runner.lineV*side;
  const wave=h.id===5?1480:343;
  const doppler=clamp((wave+listener)/(wave-vehicle*forward),.78,1.24);
  const level=(.84+.19*forward)/sqrt(1+.006*distance*distance);
  const brightness=(h.id===5?.35:1)*(2850+4750*step(-1,.35,forward));
  function target(param,value){
   if(initial)param.setValueAtTime(value,now);
   else param.setTargetAtTime(value,now,.021)
  }
  target(src.playbackRate,pitch*doppler);
  target(gain.gain,level);
  target(filter.frequency,brightness);
  if(pan)target(pan.pan,.94*side)
 }
 function playStreet(h,voice,kind){
  const src=ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
  const pan=ctx.createStereoPanner?ctx.createStereoPanner():null;
  src.buffer=encounters[kind]||(voice?calls[mod(floor(h.s/5),3)]:horns[h.id===0?0:h.bus?2:1]);
  filter.type='lowpass';src.connect(filter);filter.connect(gain);
  gain.connect(pan||mixBus);if(pan)pan.connect(mixBus);
  const pitch=voice ? .92+.156*Math.random() : encounters[kind] ? .945+.016*(h.variant??3) : 1;
  const sound={h,src,gain,pan,filter,pitch};
  followSource(sound,ctx.currentTime,true);
  passing.add(sound);src.onended=()=>passing.delete(sound);src.start()
 }
 function stopStreet(){
  const now=ctx.currentTime;
  for(const {src,gain} of passing){
   gain.gain.setTargetAtTime(0,now,.009);src.stop(now+.054)
  }
  passing.clear()
 }
 function open(){
  try{
   if(!ctx){
    ctx=new (window.AudioContext||window.webkitAudioContext)();
    let master=ctx.createDynamicsCompressor();master.threshold.value=-17;master.ratio.value=5;master.connect(ctx.destination);
    mixBus=ctx.createGain();mixBus.gain.value=muted?0:.58;mixBus.connect(master);
    ambience=createAmbience(ctx,mixBus);
    musicBus=ctx.createGain();filter=ctx.createBiquadFilter();filter.type='lowpass';
    musicBus.connect(filter);filter.connect(mixBus);
    echo=ctx.createDelay();echo.delayTime.value=.352;let fb=ctx.createGain();fb.gain.value=.24;echo.connect(fb);fb.connect(echo);fb.connect(mixBus);
    noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);let n=noise.getChannelData(0);for(let i=0;i<n.length;i++)n[i]=Math.random()*2-1;
    coins=routes.map((_,k)=>mint(k));
    for(let k=0;k<3;k++){
     calls[k]=streetSample(k,true);horns[k]=streetSample(k,false)
    }
    for(const name of Object.keys(lengths))encounters[name]=encounterSample(name);
    // Keep a quiet engine note under the score, dropping an octave on the dive.
    motor=ctx.createOscillator();motor.type='triangle';
    motorGain=ctx.createGain();motorGain.gain.value=0;
    motor.connect(motorGain);motorGain.connect(mixBus);motor.start();
    let w=ctx.createBufferSource();w.buffer=noise;w.loop=true;wind=ctx.createBiquadFilter();wind.type='lowpass';gust=ctx.createGain();gust.gain.value=0;
    w.connect(wind);wind.connect(gust);gust.connect(mixBus);w.start();
    surface=ctx.createBiquadFilter();surface.type='bandpass';
    surfaceGain=ctx.createGain();surfaceGain.gain.value=0;
    w.connect(surface);surface.connect(surfaceGain);surfaceGain.connect(mixBus);
   }
   if(ctx.state==='suspended')ctx.resume()
  }catch(e){ctx=null}
 }
 function tone(t,f,d,v,wave='sine',end=0,del=false,cut=0,attack=.008){
  if(!ctx)return;
  let osc=wave==='noise'?ctx.createBufferSource():ctx.createOscillator(),env=ctx.createGain();
  if(wave==='noise')osc.buffer=noise;
  else{osc.type=wave;osc.frequency.setValueAtTime(f,t);if(end)osc.frequency.exponentialRampToValueAtTime(end,t+d)}
  env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(v,t+attack);env.gain.exponentialRampToValueAtTime(.0001,t+d);
  if(cut){
   let fl=ctx.createBiquadFilter();fl.type=cut>0?'lowpass':'highpass';fl.frequency.setValueAtTime(abs(cut),t);
   if(cut>0)fl.frequency.exponentialRampToValueAtTime(max(100,cut*.23),t+d);
   osc.connect(fl);fl.connect(env)
  }else osc.connect(env);
  env.connect(music?musicBus:mixBus);if(del)env.connect(echo);osc.start(t);osc.stop(t+d+.01)
 }
 function note(n){return 440*2**((n-69)/12)}
 function bar(t,i,k){
  let c=chords[floor(i/16)%8],j=i%16,b=i%4,sky=k===1,beach=k>=3;
  // Playback runs ahead. Keep using the old harmony until the downbeat actually sounds.
  if(!j){previousHarmony=harmony;harmony=floor(i/16)%8;changeAt=t}
  const l=line,hand=section(D).end/speed;
  const airborne=runner.jump>.63||hand<.51;
  const rush=clamp((speed-18)/40);
  if(l.boost>.04||rush>.3){
   // A bowed fifth and a syncopated octave follow the same bar as the
   // main arrangement. Bring up the answer as the chain builds.
   const amount=.17*rush+.83*l.boost;
   if([2,5,8,11,13,15].includes(j)){
    const f=note(c[1+floor(i/3)%4]+(b===3?12:0));
    tone(t,f,.255,.109*amount,'triangle',f*.994,false,1850,.013);
    tone(t+.031,f*2.003,.174,.036*amount,'sine')
   }
   if(!airborne&&[0,3,6,10,14].includes(j))tone(t,note(c[0]-12),.19,.246*amount,'sine');
   if(!airborne&&b===1)tone(t,0,.061,.041*amount,'noise',0,false,-5700,.002)
  }
  if(!airborne&&!b&&(!sky||!j||j===8)){
   tone(t,141,.28,.59,'sine',32,false,0,.002);
   tone(t,0,.036,.061,'noise',0,false,3800,.001)
  }
  if(!airborne&&((j===4||j===12)&&!sky||sky&&j===8)){
   tone(t,184,.16,.175,'triangle',106);
   tone(t,0,.22,.153,'noise',0,false,-1800,.004);tone(t+.027,0,.13,.085,'noise',0,false,-2200)
  }
  if(!airborne&&(b===2||beach&&b===3||j===15))tone(t,0,b===2?.113:.058,b===2?.064:.025,'noise',0,false,-7500,.002);
  if(j===0||j===6||j===10||j===14&&!sky||j===3&&beach){
   let f=note(c[0]-(j===14?0:12));
   tone(t,f,.44,.32,'triangle',0,false,590);
   tone(t,f*.997,.33,.136,'sine')
  }
  if(j===0||j===7&&!sky||j===11&&beach){
   c.slice(1).forEach((v,a)=>{
    tone(t+a*.011,note(v),sky?2.05:.64,sky?.076:.054,sky?'triangle':'sawtooth',0,sky,sky?1700:970,sky?.24:.032);
    tone(t+a*.012,note(v)*1.004,sky?1.85:.5,.039,'sine',0,false,0,.023)
   })
  }
  let m=melody[i%64];
  if(m!==undefined&&(k!==2||b%2===0||i%64>24)){
   let f=note(c[m]+(k===3?24:12));
   tone(t,f,sky?.89:.38,k===3?.048:.091,k===4?'triangle':'sine',0,true,0,.009);
   tone(t,f*2.005,.132,.029,'sine',0,true)
  }
  if(k===2&&i%2===0||k===4&&i%2===1)tone(t,note(c[(i>>1)%4+1]+12),.276,.064,'triangle',0,true,2600);
  if(beach&&[3,7,10,13].includes(j))tone(t,444,.095,.122,'sine',199,true)
 }
 function update(){
  if(!ctx||!active||muted)return;
  let now=ctx.currentTime,k=section(D).id;
  for(const sound of passing)followSource(sound,now);
  if(when<now-.15)when=now+.016;
  const p=runner,r=p.ride,o=posture(D);
  if(k!==prev){
   gust.gain.setTargetAtTime([.013,.205,.08,.079,.03,.136,.071,.046,.056][k],now,.42);
   wind.frequency.setTargetAtTime([230,765,1480,880,310,240,630,930,715][k],now,.45);prev=k
  }
  if(k===2||k===1){
   const edge=k===2?p.pressure:abs(r.bank);
   gust.gain.setTargetAtTime(k===2?.047+.229*edge:.193+.127*edge,now,.046);
   wind.frequency.setTargetAtTime(k===2?903+3100*edge:722+690*edge+240*p.low,now,.038)
  }
  // Continuous throttle follows speed, turns, impacts and wheel lift.
  ambience.update(now,passing.size>0);
  const pull=clamp((speed-19)/62),cut=r.load,air=1-r.grip;
  const motorLevel=o.wild?([2,6,9].includes(o.index)?.083:0):.085*o.atv+.057*o.kart+.05*o.jet+.024*o.swim;
  motorGain.gain.setTargetAtTime(motorLevel*(1+.19*cut+.15*air),now,.092);
  if(motorLevel){
   const revs=79*o.atv+121*o.kart+105*o.jet+49*o.swim;
   motor.frequency.setTargetAtTime(revs*(1+.34*pull+.148*air-.134*cut+.041*r.impact+.012*sin(17*time)),now,.059)
  }
  const wet=skyState.wet||0;
  const roll=o.skate+o.inline;
  const spray=(o.wild?.water?1:o.jet)*(.112+.192*cut+.156*r.impact);
  const rumble=o.atv*(.096+.113*cut)+o.kart*(.023+.083*cut)+roll*(.043+.052*cut+.033*wet);
  surfaceGain.gain.setTargetAtTime((spray+rumble)*r.grip+o.swim*(.04+.047*abs(r.bank)),now,.046);
  surface.frequency.setTargetAtTime(327+o.jet*(1410+1190*cut)+o.atv*(302+515*cut)+o.kart*(835+860*cut)+roll*(1271+536*cut)+o.swim*172,now,.052);
  const release=section(D).end/speed;
  const breath=step(1.03,.22,release);
  filter.frequency.setTargetAtTime(mix(14800,910,o.swim),now,.17);
  musicBus.gain.setTargetAtTime((1-.86*breath)*(1-.14*o.swim),now,.082);
  music=true;
  while(when<now+.16){bar(when,tick++,k);when+=15/(128+min(12,D*.003))}
  music=false
 }
 function fx(type,n=0,lane=0){
  if(!ctx||muted)return;let t=ctx.currentTime;
  if(type==='flow'||type==='style'||type==='spin'||type==='event'){
   const c=chords[t<changeAt?previousHarmony:harmony],f=note(c[0]);
   if(type==='spin')tone(t,0,.49,.089,'noise',0,false,2200,.17);
   if(type==='style')tone(t,note(c[n%4+1]+12),.25,.096,'triangle',0,true,3100);
   if(type==='event'){tone(t,0,1.72,.27,'noise',0,false,580,.34);tone(t,f*.92,1.55,.181,'sine',39)}
   if(type==='flow'){
    tone(t,133,.45,.34,'sine',43);
    c.slice(1).forEach((v,i)=>tone(t+i*.059,note(v+12),.71,.104,'triangle',0,true,3110,.031))
   }
  }else if(type==='horn'||type==='shout'||encounters[type]){
   playStreet(n,type==='shout',type)
  }else if(type==='coin'){
   pickup(t,n,lane)
  }else if(type==='finishLine'){
   let f=note(chords[t<changeAt?previousHarmony:harmony][0]+24);
   pickup(t,n,lane,true);tone(t+.047,f,.33,.087,'triangle',0,true,2150);
   tone(t+.112,f*2,.46,.076,'sine',0,true)
  }else if(type==='approach'){
   // Air intake, ice shimmer, spilling water, bridge hoist and a passing train.
   const f=[220,1046,137,98,330,155,230,439,294][n];
   tone(t,0,1.16,.117,'noise',0,false,[2600,4800,1800,850,1600,920,2060,1440,1840][n],.54);
   tone(t,f,.66,.065,n===1?'sine':'triangle',f*[2,1.5,.5,1.48,.75,2.5,.49,.84,1.47][n],true,2200,.24)
  }else if(type==='crash'){
   tone(t,180,.65,.56,'triangle',33);tone(t,0,.43,.31,'noise',0,false,3810);
   tone(t+.23,493,.78,.15,'triangle',146,true)
  }else if(type==='jump'||type==='dive'){
   tone(t,0,.27,.124,'noise',0,false,2050,.066);tone(t,type==='jump'?235:470,.234,.068,'sine',type==='jump'?785:122)
  }else if(type==='seam'){
   tone(t,199,.048,.043,'triangle',99,false,1100,.002);
   tone(t+.027,0,.051,.036,'noise',0,false,1610,.001)
  }else if(type==='stride'){
   tone(t,114+9*n,.062,.057,'sine',61,false,0,.0015);
   tone(t+.004,0,.054,.032,'noise',0,false,1300+260*n,.002)
  }else if(type==='touchdown'){
   tone(t,132,.132,.174,'triangle',52,false,0,.003);
   tone(t+.004,0,n===3?.38:n===2?.25:.11,.14,'noise',0,false,n===3?2320:n===2?3200:1240,.011)
  }else if(type==='shift'){
   let surface=section(D).id;
   tone(t,0,surface===1?.26:.144,.069,'noise',0,false,1230,.027);
   if((surface===4||surface===2)&&runner.jump<.1)tone(t,0,.21,.072,'noise',0,false,surface===4?2430:4490,.032)
  }
  else if(type==='pop'){tone(t,0,.38,.192,'noise',0,false,-1200);tone(t,944,.38,.1,'triangle',226)}
  else {
   let chord=type==='ring'?[81,85,88,93]:[66,69,73,76,81];
   chord.forEach((nn,i)=>tone(t+.064*i,note(nn),.54,.146,'triangle',0,true,3100));
   if(type==='land')tone(t,0,.38,.183,'noise',0,false,1659)
  }
 }
 function setLive(b,reset=false){
  if(!ctx)return;
  if(!b||reset){stopStreet();ambience.stop()}
  active=b;prev=-1;if(b)when=ctx.currentTime+.045;
  if(reset){tick=harmony=previousHarmony=changeAt=0;lastStrike=-1}
  surfaceGain.gain.setTargetAtTime(0,ctx.currentTime,.04);
  gust.gain.setTargetAtTime(0,ctx.currentTime,.08);motorGain.gain.setTargetAtTime(0,ctx.currentTime,.049);
  volume()
 }
 function volume(){
  if(!ctx)return;
  if(muted){stopStreet();ambience.stop()}
  mixBus.gain.setTargetAtTime(muted?0:active?.58:.32,ctx.currentTime,.037)
 }
 return {open,fx,setLive,volume,update}
})();
