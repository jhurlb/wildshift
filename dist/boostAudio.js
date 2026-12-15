'use strict';
// The shared stereo pressure pulse is accompanied by one close material
// or drivetrain. Bake once, then follow the live pose, contact and load.
const driveRate=14700;
const kartSpits=[.03,.36,1.02,2.05,2.88];
function driveSample(id,rate,seconds){
 const {sin,cos,exp,abs,PI,min,max,round,sqrt}=Math,tau=2*PI,dt=tau/rate;
 const n=round(rate*seconds),out=new Float32Array(n);
 let seed=3026129+721*(id+17)*(id+3);
 function noise(){seed=Math.imul(seed,1664525)+1013904223|0;return seed/2147483648}
 function ramp(a,b,x){const u=min(1,max(0,(x-a)/(b-a)));return u*u*(3-2*u)}
 // Idle, loaded firing rate, pipe reflection, compression and clutch cut.
 // Direct drives keep pulling through the gear changes on the other rigs.
 const motor={
  3:[87,151,39,.7,0],6:[114,181,24,.96,1.024],8:[56,99,56,.82,.73],
  12:[74,116,51,.52,0],16:[102,196,32,1,1.06],19:[91,162,35,.65,0]
 }[id];
 // Bearing pitch, tread, pulley/cassette crossings, roughness.
 const rolling={
  4:[69,.81,0,.44],7:[111,.26,0,.34],10:[41,.89,69,.56],
  11:[28,.33,91,.24],18:[35,.93,59,1],21:[49,.56,0,.61]
 }[id];
 const [idle,top,pipe,heat,shift]=motor||[],[tread,hard,chain,rough]=rolling||[];
 let lo=0,bass=0,mid=0,hi=0,edge=0,p=0,q=0,r=0;
 let drive=0,flow=0,twitch=0,bleed=0,rev=0,cut=0;
 for(let i=0;i<n;i++){
  const t=i/rate,x=noise();
  lo+=.014*(x-lo);bass+=.056*(x-bass);mid+=.203*(x-mid);
  hi+=.458*(x-hi);edge+=.78*(x-edge);
  const body=bass-lo,grain=mid-bass,mist=hi-mid,hiss=edge-hi;
  // Slow controls at ~1.84 kHz. Integrate the oscillators every sample
  // so a shift or the throttle easing off never resets their phase.
  if(!(i&7)){
   const pull=ramp(0,.29,t);
   drive=pull*ramp(3,2.52,t);bleed=ramp(2.58,2.99,t);
   flow=.67+.33*drive;twitch=sin(17*t+3.84*sin(6.1*t+.19*id));
   if(motor){
    rev=.64*pull+.268*ramp(.17,1.44,t)+.12*ramp(1.21,2.56,t);cut=0;
    if(shift)for(let k=1;k<=2;k++){
     const d=t-k*shift;
     cut+=ramp(-.034,.011,d)*ramp(.104,.03,d);
     rev+=.24*ramp(-.47,-.014,d)-.38*ramp(-.013,.048,d)+.14*ramp(.052,.47,d)
    }
   }
  }
  let y;
  if(motor){
   const hz=idle+(top-idle)*(rev-.88*bleed)+2*lo+1.3*twitch;
   p+=dt*hz;q+=dt*hz*1.0031;
   const wave=sin(p),strike=ramp(.25,.975,wave),bounce=ramp(.36,.97,-wave);
   const piston=wave+.399*sin(2*q+.39)+heat*(.34*sin(3*p)+.196*sin(5*p+.52));
   const bite=(.85+.15*sin(.5*p))*(strike+.36*bounce-.38);
   const fire=(.239*piston+heat*.42*bite+.077*sin(q*.5))*(1-.73*cut);
   y=fire+(.66+heat*strike)*(.426*body+.183*grain+.091*mist)
    +(i>=2*pipe?.323*out[i-pipe]-.153*out[i-2*pipe]:0);
   if(id===3){
    // Jetski intake cavitates as the pump comes up on plane.
    y+=.169*sin(4.13*p+.81*bass)+(.73+.27*sin(.24*p))*(.91*grain+.73*mist)
   }else if(id===6){
    y+=(.141*sin(4.09*p+.48*twitch)+.129*sin(8*p)*strike+.198*grain)*(1-.67*cut)
   }else if(id===8){
    y+=.77*bass+.49*grain+.13*mist+.154*sin(p*.5)+.144*sin(3*p+.31*twitch)
   }else if(id===12){
    r+=dt*hz*.651;
    y+=.33*sin(r)+.111*sin(2*r)+(.73+.36*sin(r))*(1.26*body+.541*grain)
   }else if(id===16){
    y+=(.127*sin(4*p+.47)+.136*sin(7*p)+.15*sin(q*.5))*(1-.6*cut)
   }else{
    r+=dt*(184+146*rev);
    y+=.146*sin(r)+(.47+.23*sin(.49*p))*(.69*mist+grain)+.59*bass
   }
  }else if(rolling){
   p+=dt*tread*(flow+.07*body+.024*twitch);
   q+=dt*chain*(flow+.086*body);
   const texture=.674+.3*cos(p+.32*sin(3*p))+.28*twitch;
   const wheel=(.59+hard*texture)*(.76*body+.43*grain+.16*mist);
   const rim=.14*hard*sin(p*2.02)+.064*sin(4.05*p+lo);
   const ratchet=chain?ramp(.67,.989,cos(q))*(.233*sin(9*q)+.655*mist+.334*grain):0;
   y=wheel+rim+ratchet+rough*(1.34*bass+.38*mist+.49*body*twitch);
   if(id===4)y+=.118*sin(4.2*p+mid)+.32*grain;
   if(id===7)y+=.15*mist+.052*sin(8*p+mid)+.105*sin(3*p)+.29*mist*sin(3.81*p);
   if(id===10)y+=.138*sin(8.1*p+mid)+.07*sin(3.37*q)+.34*grain*twitch;
   if(id===11)y+=.86*body+.67*grain+.52*mist+.044*sin(7*q);
   if(id===18)y+=.77*grain*twitch+1.16*body+.61*bass;
   if(id===21)y+=.49*mist+.17*hiss+.106*sin(p*.51)
  }else if(id===0){
   // Air passing through the rail clips, gated live by the two strides.
   p+=dt*(31+14*drive+4*lo);
   y=(.76+.34*sin(2*p)+.17*twitch)*(1.35*bass+grain+.41*mist)+.083*sin(p*5+mid)
  }else if(id===1||id===17||id===15){
   // The suit flutters at the shoulders. A taut cable and a salt-flat
   // sail produce different narrow bands over a much wider wake.
   const suit=id===1,sail=id===15;
   p+=dt*(suit?19:sail?11:27)*(flow+.23*twitch+.5*lo);
   q+=dt*(suit?507:sail?769:1058)*(flow+.017*twitch+.051*bass);
   const flap=.79+.23*sin(p)+.21*sin(2.37*p+sin(t*8));
   y=flap*((suit?2.9:1.76)*bass+.85*body+.42*grain+.24*mist);
   y+=(suit?.026:.107)*sin(q)*(.9+.468*twitch)+.082*sin(p*3.19);
   if(sail)y+=.71*grain+.267*mist+.097*sin(p*7)+.121*sin(p*17)
   else if(!suit)y+=.083*sin(p*8.6+.76*twitch)+.12*sin(.5*q+.47*twitch);
  }else if(id===2||id===20){
   const ice=id===20;
   p+=dt*(ice?813:199)*(flow+.13*lo+.061*twitch);
   const cut=.789+.17*twitch+.127*sin(131*t+.75*grain);
   y=cut*(.73*grain+.63*mist+.319*hiss+.857*body);
   y+=ice?.072*sin(p)+.043*sin(p*2.9)*cut+.38*body:.094*sin(p)+1.297*bass
  }else if(id===5){
   // A sealed electric impeller, with soft bubbles added below.
   p+=dt*(71+67*drive+2*twitch+8*lo);
   y=.24*sin(p)+.169*sin(3*p+.23*sin(p))+.061*sin(4*p)+
    (.83+.17*sin(3*p))*(1.55*bass+.79*body+.146*grain)
  }else{
   const fin=id===9,raft=id===14;
   p+=dt*(fin?169:raft?57:104)*(flow+.13*lo+.043*twitch);
   const lip=.813+.27*sin((fin?14:raft?9:21)*t+.66*twitch)+.29*twitch;
   y=lip*((fin?.57:raft?2.24:1.03)*bass+1.15*body+.64*grain+(fin?.56:.248)*mist);
   y+=(fin?.125:.069)*sin(p)+.107*sin(p*2.1)*twitch;
   if(fin)y+=.112*sin(3.19*p)+.271*hiss;
   else if(raft)y+=1.1*lo+.78*body+.237*mist+.098*sin(1.52*p+.63*twitch);
   else y+=.121*sin(p*2.37)+.084*sin(p*7.411)+.432*grain;
  }
  out[i]=y*(.523+.44*drive+.13*twitch+.166*bleed)
 }
 // A few irregular contacts carry the character of the surface through
 // the long pull. The kart exhaust is locked to the five visible spits.
 const spits=id===6?kartSpits:id===16?[.11,1.087,2.144,2.914]:id===8?[.139,.81,2.78]:null;
 const bubbles=id===5||id===3||id===9||id===13||id===14;
 const fragments=id===2||id===20||id===18||id===21;
 const grit=id===2||id===20;
 const contacts=spits?.length||(bubbles?id===13?121:67:fragments?122:0);
 for(let j=0;j<contacts;j++){
  const at=spits?spits[j]:1.593+1.512*noise();
  const hz=(spits?91:bubbles?id===5?364:id===13?549:921:grit?1640:447)*(1+.42*noise());
  const life=spits?.028:bubbles?.014+.009*noise():.007+.004*noise();
  const amp=(spits?1.21:bubbles?id===13?.466:.303:.256)*(1+.37*noise());
  let phase=0,h=0;
  for(let k=round(at*rate),i=0;i<life*rate*5&&k<n;k++,i++){
   const t=i/rate,u=t/life,impulse=exp(-u),x=noise();
   phase+=dt*hz*(spits?.72+2*impulse:1+.247*u);
   h+=.24*(x-h);
   const transient=spits?1.37*sin(phase)+.59*sin(2.07*phase)+2.42*h+.39*impulse*x:
    sin(phase)+.36*h+(bubbles?.05:.68)*x;
   out[k]+=amp*ramp(0,.0019,t)*impulse*transient
  }
 }
 let peak=0,energy=0,dc=0,first=0,last=0;
 for(let i=0;i<n;i++){
  dc+=.007*(out[i]-dc);
  first+=.74*(out[i]-dc-first);last+=.78*(first-last);
  const fade=i<.026*rate?ramp(0,.026*rate,i):i>n-.41*rate?ramp(n-1,n-.41*rate,i):1;
  const u=last/sqrt(1+last*last*1.182)*fade;
  peak=max(peak,abs(u));energy+=u*u;
  out[i]=u
 }
 const gain=min(.79/peak,.111/sqrt(energy/n));
 for(let i=0;i<n;i++)out[i]*=gain;
 return out
}

function createDriveAudio(ctx,bus,clip){
 let voice;
 function stop(tail=.008){
  if(!voice)return;
  const now=ctx.currentTime;
  voice.gain.setTargetAtTime(0,now,tail);
  voice.src.stop(now+tail*5.3);voice=null
 }
 function update(sec,age,duck){
  const id=scorePart(sec),now=ctx.currentTime;
  if(voice&&voice.id!==id)stop(.035);
  if(!voice){
   // A turbo carried over a transfer starts at the same point in its
   // three-second pull. Resume a muted or rewound thrust the same way.
   const key='drive'+id;
   if(!cueBank.has(key))return;
   const src=ctx.createBufferSource(),amp=ctx.createGain(),side=ctx.createStereoPanner?.();
   src.buffer=clip(key);src.connect(amp);amp.gain.value=0;
   if(side){amp.connect(side);side.connect(bus)}else amp.connect(bus);
   voice={id,src,gain:amp.gain,side};
   src.onended=()=>{if(voice?.src===src)voice=null};
   src.start(now,age)
  }
  const p=runner,r=p.ride,turn=clamp(r.bank,-1,1),load=clamp(r.load);
  const grip=step(.31,.04,p.jump)*r.grip;
  let force=.93+.14*load,bearing=-.183*turn;
  if(id===0){
   const stride=p.stride-.49;
   force=(.69+.43*cos(stride)**6+.18*p.low)*(.54+.46*grip);
   bearing=.177*cos(stride)
  }else if(id===1||id===17||id===15){
   force=.92+.13*abs(turn)+.17*p.low;
   bearing=-.347*turn
  }else if(id===2||id===9||id===20||id===13||id===14){
   const stroke=id===2||id===9?turn:sin(r.stroke);
   force=(.28+.72*grip)*(.81+.307*abs(stroke)+.114*load);
   bearing=-.342*stroke
  }else if(id===4||id===7||id===10||id===11||id===18||id===21){
   force=(.34+.66*grip)*(.89+.21*load+.08*abs(turn))
  }else if(id!==5){
   force=1+.08*(1-grip)-.13*load-.12*abs(turn)
  }
  const level=.583*force*duck*(voice.side?1:.707)*(id===5?1.073:id===20?.862:1);
  if(voice.level!==level)voice.gain.setTargetAtTime(voice.level=level,now,.017);
  if(voice.side&&voice.pan!==bearing)voice.side.pan.setTargetAtTime(voice.pan=bearing,now,.024)
 }
 return {stop,update}
}
