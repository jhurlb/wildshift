'use strict';
// Short contact recordings, made once alongside the score and fall
// library. Durations include the decay of the resonating material.
const trickClips={
 tread:.158,grip:.134,ply:.129,deck:.169,wheels:.217,hub:.278,
 strut:.313,tyre:.194,dirt:.249,blade:.291,edge:.243,powder:.427,
 hull:.224,foam:.462,paddle:.332,cloth:.189,sail:.368,
 air:1.417,wash:1.563,eddy:.361,
 aura:.216,brake:.411,metal:.273,ice:.319,rock:.328,wood:.301,produce:.336,wing:.308
};
// This whole function also runs inside the sample worker.
function trickSample(name,rate,duration){
 const {PI,sin,cos,exp,min,max,abs,sqrt}=Math,TAU=PI*2;
 const n=Math.round(rate*duration),data=new Float32Array(n);
 const ramp=(l,h,x)=>{const v=min(1,max(0,(x-l)/(h-l)));return v*v*(3-2*v)};
 let seed=435197+n;
 const random=()=>{seed=Math.imul(1664525,seed)+1013904223|0;return seed/2147483648};
 let bass=0,low=0,band=0,high=0,prev=0;
 for(let i=0;i<n;i++){
  const t=i/rate,q=random(),a=TAU*t;
  bass+=.018*(q-bass);low+=.081*(q-low);band+=.297*(q-band);high+=.663*(q-high);
  const body=low-bass,grain=band-low,air=high-band;
  // Contact force falls with the compression of the surface. The
  // initial pitch bend is the fast part of the spring's return.
  const sink=1-exp(-98*t);
  let y;
  switch(name){
   case 'aura':{
    // A taut skin unloads, then the air rolls back over the rim.
    const fold=ramp(0,.009,t)*exp(-22*t),snap=exp(-89*t);
    const pressure=sin(94*a+8.9*(1-exp(-92*t))+2.3*low);
    const rim=(.53+.47*cos(a*28+3.1*exp(-39*t)))**2;
    y=fold*(.43*pressure+1.48*body+.49*grain+.88*grain*rim)
      +snap*(.93*air+.84*grain+.22*sin(473*a+6.3*low));
    y+=.36*(data[i-137]||0)-.21*(data[i-241]||0);break
   }
   case 'metal':case 'brake':{
    const brake=name==='brake',chatter=cos(a*47+1.68*sin(a*27)+4.1*low);
    const flex=.51*sin(a*168+2.2*body)+.31*sin(a*461)+.173*sin(a*994);
    y=exp(-29*t)*(flex+1.2*grain+.51*air)+ramp(0,.026,t)*exp(-7*t)
      *(brake?1.62*grain+.73*air:1.13*body+.731*grain)*(.72+.28*chatter);
    // Spring-back of the panel trails the initial strike.
    if(!brake&&t>.082)y+=.27*exp(-27*(t-.082))*(flex+grain)*ramp(.082,.087,t);
    y+=.32*(data[i-(brake?303:168)]||0);break
   }
   case 'wing':{
    const gust=ramp(0,.021,t)*exp(-13*t),blade=cos(a*(83-97*t)+.84*low);
    y=gust*(.51+blade*blade)*(.99*bass+1.67*body+.28*grain+.21*sin(a*71+3.41*low));
    break
   }
   case 'ice':case 'rock':case 'wood':case 'produce':
    y=exp(-26*t)*(1.47*body+.83*grain+.46*air);
    if(name==='produce')y+=exp(-13*t)*grain*(.62+.58*sin(a*107+3.48*low));
    break;
   case 'tread':
    y=.81*exp(-32*t)*sin(a*87+6.38*sink)+(.71*grain+.46*air)*exp(-54*t)
      +(.22*grain+.063*sin(1140*a+1.7*body))*exp(-29*t);break;
   case 'grip':{
    const slip=ramp(0,.016,t)*exp(-24*t);
    y=slip*(.59*grain+.78*air)*(.68+.33*cos(114*t+2.9*sin(9*t)));
    break
   }
   case 'ply':
    y=exp(-46*t)*(.591*sin(a*473)+.37*sin(a*841)+.187*sin(a*1653))
      +exp(-143*t)*(1.26*air+.83*grain+.37*sin(a*2213));break;
   case 'deck':
    y=exp(-33*t)*(.49*sin(a*186+1.33*sink)+.32*sin(a*314)+.139*sin(a*695))
      +(.73*grain+.29*air)*exp(-67*t);break;
   case 'wheels':{
    // Hard urethane chatters on the surface before it rolls freely.
    const phase=a*29+3.87*(1-exp(-43*t));
    const chatter=(.5+.5*cos(phase+.24*sin(a*13)))**6;
    y=exp(-12*t)*((.3+chatter)*(1.31*body+.67*grain+.233*air)
      +.26*chatter*sin(a*713+4.1*body)+.111*sin(a*294+7.61*low));
    break
   }
   case 'hub':{
    // The pawls slow slightly as the wheel coasts under no load.
    const tooth=(.5+.5*cos(a*(51-14*t)+.28*sin(11.41*a)))**12;
    y=(.32+.69*tooth)*(.27*grain+.23*air)+tooth*(.38*grain+.134*sin(a*2067));
    y*=ramp(0,.017,t)*ramp(duration,.139,t);break
   }
   case 'strut':{
    const oil=ramp(0,.031,t)*exp(-12*t);
    y=exp(-22*t)*(.63*sin(a*78+5.35*sink)+.28*sin(a*167+3.41*sink))
     +oil*(.84*body+.47*grain+.25*air)+.36*exp(-57*t)*grain;
    break
   }
   case 'tyre':
    y=exp(-26*t)*(.62*sin(a*94+6.02*sink)+.29*sin(a*219+1.64*sink)
      +1.34*body+.41*grain)+.097*air*exp(-54*t);break;
   case 'dirt':
    y=exp(-12*t)*(.98*body+.32*grain+.09*air)*(.64+.57*sin(113*t+6.13*low)**4);
    y+=.28*(data[i-239]||0)+.17*(data[i-384]||0);break;
   case 'blade':{
    const bite=.67+.36*cos(a*71+5.13*sin(t*9.7)+.71*low);
    y=exp(-10*t)*bite*(.61*grain+.247*air+.281*low*sin(a*(851-496*t)))
      +exp(-69*t)*(.134*sin(a*1218)+.237*sin(a*511));
    break
   }
   case 'edge':
    y=ramp(0,.007,t)*exp(-12*t)*(.57*body+.51*grain+.277*air)
      *(.76+.29*cos(77*t+2.11*sin(t*12)));break;
   case 'powder':{
    const cloud=ramp(0,.048,t)*exp(-8.26*t);
    y=exp(-18*t)*(.37*sin(a*64+4.92*sink)+1.29*body)
      +cloud*(.94*grain+.43*air+.42*body)*(.81+.193*sin(55*t));
    break
   }
   case 'hull':
    y=exp(-24*t)*(.63*sin(a*124+2.73*sink)+.34*sin(a*206)
     +.14*sin(a*386))+.77*grain*exp(-49*t);
    y+=.22*(data[i-361]||0);break;
   case 'foam':{
    const bow=ramp(0,.007,t)*exp(-19*t),spray=ramp(.014,.079,t)*exp(-7.8*t);
    y=bow*(.42*sin(a*71+5.2*sink)+1.27*body+.26*grain)
     +spray*(1.49*body+.914*grain+.39*air)*(.79+.22*cos(51*t+2.16*sin(14*t)));
    y+=.241*(data[i-791]||0);break
   }
   case 'paddle':{
    const lip=ramp(0,.014,t)*exp(-11*t);
    y=lip*(1.33*body+.47*grain+.19*air)
      +exp(-34*t)*.19*sin(a*(224+747*t));break
   }
   case 'cloth':{
    const fold=sin(33*t+.37*sin(84*t))**2;
    y=ramp(0,.008,t)*exp(-14*t)*(.68*body+.44*grain+.19*air)*(.36+.93*fold);break
   }
   case 'sail':{
    const flap=(.5+.5*cos(a*17+1.37*sin(39*t)))**4;
    y=ramp(0,.014,t)*exp(-7*t)*((1.14*body+.29*grain)*(.53+flap)
      +flap*(.18*sin(a*128+3.81*low)+.083*sin(a*223)));break
   }
   case 'air':
    y=(1.71*bass+1.13*body+.41*grain+.133*air)*(.86+.14*cos(63*t+.71*sin(41*t)))
      +.173*(data[i-649]||0);break;
   case 'eddy':case 'wash':
    prev+=.044*(low-prev);
    y=(1.227*bass+.79*prev+.66*body+.09*grain)*(.86+.14*sin(31*t))
      +.237*(data[i-462]||0);
    if(name==='eddy')y*=ramp(0,.052,t)*exp(-8*t);
    break
  }
  data[i]=y
 }
 // Irregular clumps break away from the contact. Higher, smaller
 // fragments ring for less time. Fruit gives with a damp, soft thud.
 const chips={ice:[21,1692,.056],rock:[11,341,.104],
  wood:[8,633,.062],produce:[15,191,.069]}[name];
 if(chips){
  const [count,hz,life]=chips;
  for(let k=0;k<count;k++){
   const u=(k+.5+.47*random())/count,start=Math.floor(n*(.037+.759*u*u));
   const freq=hz*(1+.59*random()),d=life*(1+.32*random());
   const level=(1-.72*u)*(.59+.29*random());
   const end=min(n,start+Math.round(rate*d));
   for(let j=start;j<end;j++){
    const t=(j-start)/rate,p=t*TAU*freq;
    const grit=sin(1.613*p)+.46*sin(2.381*p)+1.25*random();
    data[j]+=level*ramp(0,.00076,t)*exp(-6*t/d)*(sin(p)+grit*exp(-13*t/d))
   }
  }
 }
 if(name==='wash'||name==='eddy'||name==='paddle'){
  // Cavitation sheds small pressure pulses at irregular intervals.
  const deep=name!=='paddle';
  for(let i=0;i<(name==='wash'?82:13);i++){
   const r=.5+.5*random(),freq=(deep?253:579)+(deep?526:1391)*r;
   const from=Math.floor(n*(.51+.462*random()));
   const end=min(n,from+Math.round(.093*rate));
   for(let j=from;j<end;j++){
    const t=(j-from)/rate;
    data[j]+=(.124-.048*r)*ramp(0,.002,t)*exp(-(54+51*r)*t)*sin(TAU*freq*t*(1+1.76*t))
   }
  }
 }
 // Tame the brightest band before pitching up a wheel or a freehub.
 // A soft knee keeps the short impacts audible against the beat.
 let power=0,peak=.0001,edge=0,soft=0;
 const tight=name==='wheels'||name==='blade'||name==='sail'||name==='hub';
 const drive=tight?8.41:.95;
 for(let i=0;i<n;i++){
  edge+=.62*(data[i]-edge);soft+=.714*(edge-soft);
  const s=soft/sqrt(1+drive*soft*soft)*ramp(0,.0016*rate,i)*ramp(0,min(n*.218,.06*rate),n-1-i);
  data[i]=s;power+=s*s;peak=max(peak,abs(s))
 }
 const gain=min(.84/peak,.155/sqrt(power/n));
 for(let i=0;i<n;i++)data[i]*=gain;
 return data
}

// Read the same linear time as the pose. The animation may speed up
// under boost and slow down for a moment at the end of a rewind.
function trickRev(){
 const t=line.roll;
 if(!t||t.abort)return 1;
 const u=trickClock(t);
 // Free spin, throttle lift, then power on as the wheels line up.
 return 1+.097*step(0,.16,u)-.261*step(.23,.67,u)+.197*step(.71,.99,u)
}
function createTrickAudio(ctx,output,clip){
 const bus=ctx.createGain(),voices=new Set();
 bus.gain.value=1;bus.connect(output);
 let active=null,quiet=false;
 // A material, force and pitch at four physical events. The final
 // number on each airborne cue is its position in the animation.
 const kit=(push,turn,catchAt,contact,rush,rate)=>({push,turn,catchAt,contact,rush,rate});
 const coast=[
  kit(['tread',.196,1.14],['cloth',.141,.93,.24],null,['tread',.241,.87],.097,.97), // Running
  kit(['sail',.174,1.23],['cloth',.14,1.18,.33],['sail',.161,1.34,.71],null,.193,.87), // Wingsuit
  kit(['edge',.219,1.08],['cloth',.126,.92,.25],null,['powder',.257,1.17],.114,.92), // Snowboard
  kit(['paddle',.174,1.22],null,null,['foam',.228,1.06],.12,.83), // Jet ski
  kit(['ply',.216,.981],['grip',.194,1.23,.112],['deck',.179,1.29,.745],['wheels',.226,1.12],.086,1.1),
  kit(['eddy',.193,1.11],null,null,null,.229,.87), // Submerged DPV
  kit(['tyre',.146,1.16],null,null,['tyre',.223,1.24],.108,1.03), // Kart
  kit(['wheels',.176,1.36],['cloth',.146,1.16,.31],null,['wheels',.233,1.42],.107,1.1), // Inline
  kit(['dirt',.177,.91],['strut',.134,1.26,.046],null,['strut',.231,.87],.117,.78), // Quad
  kit(['foam',.174,1.39],['cloth',.097,1.15,.25],null,['foam',.249,1.28],.096,1.18) // Surf
 ];
 const frontier=[
  kit(['tyre',.184,1.04],['hub',.21,.85,.17],['grip',.12,.91,.67],['tyre',.233,1.08],.097,.98), // BMX
  kit(['grip',.129,1.24],['hub',.174,1.42,.24],null,['tyre',.207,1.42],.112,1.19), // Road
  kit(['foam',.181,.91],null,['cloth',.124,.79,.62],['foam',.225,.82],.112,.76), // Airboat
  kit(['paddle',.212,.92],['cloth',.098,1.17,.33],null,['hull',.202,.99],.077,1.13), // Kayak
  kit(['foam',.167,1.29],['grip',.132,.78,.35],null,['foam',.257,.92],.091,.86), // Raft
  kit(['wheels',.14,.88],['sail',.209,.86,.087],['sail',.199,1.12,.65],['tyre',.181,1.27],.151,.95), // Yacht
  kit(['strut',.166,1.24],['hub',.139,.713,.22],null,['strut',.225,1.14],.117,1.09), // Moto
  kit(['cloth',.161,.77],['sail',.247,.83,.13],['cloth',.16,1.02,.76],null,.18,.71), // Glider
  kit(['strut',.146,1.42],['hub',.198,1.15,.147],['grip',.111,1.27,.71],['strut',.221,1.19],.091,1.11), // MTB
  kit(['edge',.186,.72],['strut',.126,.84,.031],null,['powder',.22,.89],.12,.73), // Snowmobile
  kit(['blade',.213,1.17],['cloth',.19,1.26,.24],null,['blade',.245,.89],.091,1.23), // Ice
  kit(['deck',.171,.87],['grip',.143,.81,.156],['deck',.191,1.08,.745],['wheels',.217,.77],.098,1.03) // Longboard
 ];
 function fade(v){
  if(!v||!voices.delete(v))return;
  const now=ctx.currentTime;
  v.gain.gain.setTargetAtTime(0,now,.008);
  v.source.stop(now+.045)
 }
 function stop(){
  for(const v of voices)fade(v);
  active=null
 }
 function voice(name,level,rate,pan,delay=0,offset=0){
  const source=ctx.createBufferSource(),gain=ctx.createGain(),side=ctx.createStereoPanner?.();
  source.buffer=clip('move'+name);source.playbackRate.value=rate;
  source.connect(gain);gain.gain.value=level;
  if(side){gain.connect(side);side.pan.value=pan;side.connect(bus)}else gain.connect(bus);
  const v={source,gain,side};
  voices.add(v);source.onended=()=>voices.delete(v);
  source.start(ctx.currentTime+delay,offset);
  return v
 }
 function stance(t){
  const s=t.section,id=s.wild?10+s.index:s.id,dir=t.direction||1;
  const p=s.wild?frontier[s.index]:coast[s.id];
  const weight=clamp(speed/87),ramp=!!line.flight;
  const pitch=1+.047*sin(D*1.714)-.039*ramp+.029*weight;
  const scale=(.924+.079*weight)*(ramp?1.14:1);
  const whip=s.wild?['atv','kart','jet'].includes(s.wild.rig):id===3||id===6||id===8;
  const arc=id===4||id===21?.39:id===1||id===17||id===5?.79:.58;
  return {t,p,id,dir,pitch,scale,whip,arc,prev:trickClock(t)}
 }
 function hit(a,cue,side=0,delay=0){
  if(cue)voice(cue[0],cue[1]*a.scale,cue[2]*a.pitch,a.dir*side,delay)
 }
 function start(t,ground){
  if(active?.t===t)return;
  fade(active?.sweep);
  const a=active=stance(t);
  if(ground)hit(a,a.p.push,-.22)
 }
 function land(t){
  const a=active?.t===t?active:stance(t);
  fade(a.sweep);active=null;
  if(t.abort){a.scale*=.61;hit(a,a.p.contact,.18);return}
  if(t.land)a.scale*=.89; // Leave space for the perfect-landing chord.
  const axle=clamp(1.41/speed,.018,.063);
  hit(a,a.p.contact,.16);
  switch(a.id){
   case 0:hit(a,['tread',.118,1.21],-.31,.069);break;
   case 1:case 17:hit(a,['cloth',.128,.89],.47);break;
   case 2:hit(a,['edge',.157,.891],-.46,.059);break;
   case 3:case 12:hit(a,['hull',.125,a.id===12?.69:.837],-.16,.014);break;
   case 4:case 21:hit(a,['deck',.149,a.id===4?.953:.779],-.24,axle);break;
   case 5:hit(a,['eddy',.158,.861],.44);break;
   case 6:hit(a,['wheels',.143,.926],-.38,axle);break;
   case 7:hit(a,['wheels',.168,1.11],-.43,.063);break;
   case 8:case 16:case 18:hit(a,['dirt',.179,a.id===8?.79:a.id===16?1.15:1.33],-.37,axle);break;
   case 9:hit(a,['paddle',.142,1.47],-.51,.087);break;
   case 10:case 11:hit(a,['tyre',.117,a.id===10?1.28:1.58],-.29,axle);break;
   case 13:hit(a,['paddle',.208,.843],-.48,.019);break;
   case 14:hit(a,['paddle',.198,1.17],-.59,.073);break;
   case 15:hit(a,['dirt',.123,1.41],-.52,axle);break;
   case 19:hit(a,['strut',.168,.793],-.19,.032);break;
   case 20:hit(a,['tread',.106,1.33],-.16);break
  }
 }
 // At a transfer the new ride is already rolling. The shoe loads
 // the deck or pedal first, then the trucks or freehub take the weight.
 function mount(id,perfect){
  const level=perfect?.86:1;
  if(id===4||id===21){
   const long=id===21;
   voice('deck',(long?.218:.199)*level,long?.76:1.14,.18);
   voice('wheels',.209*level,long?.782:1.178,-.13,long?.026:.016)
  }else if(id===10){
   const side=cos(crankAngle(0))>0?1:-1;
   voice('grip',.226*level,.91,.23*side);
   voice('hub',.162*level,.949,.22,.024)
  }else if(id===20){
   const side=sin(runner.ride.stroke)>0?-1:1;
   voice('blade',.187*level,1.02,.31*side);
   voice('edge',.129*level,1.27,-.28*side,.065)
  }else if(id===1||id===17){
   voice('sail',.131*level,id===17?.73:1.14,.19)
  }else if(id===5){
   voice('eddy',.189*level,.76,-.17)
  }else{
   const [material,gain,pitch]=(id>=10?frontier[id-10]:coast[id]).contact;
   voice(material,.72*gain*level,pitch,.09);
   if(id===11||id===18)voice('hub',.12*level,id===11?1.26:.88,-.2,.038);
   if(id===15)voice('sail',.109*level,1.04,-.24,.041);
   if(id===14)voice('hull',.133*level,.814,-.15,.03)
  }
 }
 // The pressure pulse stays with the rider. Follow the object with
 // the quieter material layer as it leaves the lane.
 const debris={
  train:['brake',.201,.92,'strut',.098,.81],metal:['metal',.204,1.04],
  snow:['powder',.185,1.06,'edge',.108,1.14],ice:['ice',.229,1.06],
  rock:['rock',.217,.96,'dirt',.12,1.27],wood:['wood',.226,.93],
  produce:['produce',.229,1.08,'ply',.127,.84],
  plane:['wing',.229,1.01,'cloth',.11,1.14],balloon:['sail',.238,.89,'cloth',.13,1.13],
  sand:['dirt',.183,.87,'cloth',.173,.97],splash:['foam',.221,1.18,'paddle',.143,1.07],
  underwater:['eddy',.209,.9,'paddle',.127,.71]
 };
 function deflect(material,sign){
  // The movement bus ducks under warnings. Preserve a softer pulse
  // when the horn or shout is still passing the rider.
  const sub=material==='underwater',pace=clamp(speed/132),pan=Math.sign(sign)||0;
  const pitch=.938+.086*pace+.041*sin(D*.271),gain=(.95+.05*pace)*(quiet?1.55:1);
  voice('aura',gain*(sub?.309:.334),pitch*(sub?.78:1),-.096*pan);
  const detail=debris[material];
  if(!Array.isArray(detail))return;
  const [name,level,rate,extra,amount,shift]=detail;
  const tail=voice(name,gain*level,pitch*rate,.157*pan,.012);
  tail.side?.pan.setTargetAtTime(.72*pan,ctx.currentTime+.018,.068);
  tail.source.playbackRate.setTargetAtTime(pitch*rate*(.95-.075*pace),ctx.currentTime+.021,.084);
  if(extra)voice(extra,amount*gain,pitch*shift,.46*pan,.049-.021*pace)
 }
 function update(warning){
  const t=line.roll,now=ctx.currentTime;
  if(warning!==quiet){
   bus.gain.setTargetAtTime(warning?.49:1,now,warning?.016:.126);quiet=warning
  }
  if(!t||t.abort){
   if(active){fade(active.sweep);active=null}
   return
  }
  // Resume in place. Previously passed contact points stay silent.
  if(active?.t!==t)start(t,false);
  const a=active,u=trickClock(t),p=a.p;
  if(p.turn&&a.prev<p.turn[3]&&u>=p.turn[3])hit(a,p.turn,-.52);
  if(p.catchAt&&a.prev<p.catchAt[3]&&u>=p.catchAt[3])hit(a,p.catchAt,.38);
  a.prev=u;
  if(!a.sweep)a.sweep=voice(a.id===5?'wash':'air',0,p.rate,0,0,.171+.099*sin(D));
  const v=trickPhase(t),lobe=sin(PI*v),turn=sin(TAU*v);
  // A yawing chassis reverses direction over the lip. The canopy
  // and rider instead expose their full area in one longer sweep.
  const force=a.whip?lobe*(1-.48*turn*turn):lobe*(.704+.296*lobe);
  const {source,gain,side}=a.sweep;
  gain.gain.setTargetAtTime(p.rush*a.scale*force,now,.029);
  source.playbackRate.setTargetAtTime(p.rate*(1.071-.177*u+.107*turn),now,.044);
  if(side)side.pan.setTargetAtTime(-a.dir*a.arc*turn*(a.whip?lobe:1),now,.029)
 }
 return {start,land,mount,deflect,update,stop}
}
