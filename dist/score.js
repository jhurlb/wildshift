'use strict';
// Concert A, MIDI 45 for rhythm power chords, 64 for lead, 33 for bass.
// Alternate takes use an independent pick position, attack and tuning.
const rockLengths={
 rockKick:.43,synthBass:.68,drive:1.58,leadBend:1.81,driveAlt:1.58,hat:.103,
 palm:.32,palmAlt:.32,rockSnare:.39,lead:1.81,leadAlt:1.81,openHat:.41,
 pulse:.46,polysaw:1.97,crash:1.66,tom:.56
};

// Mono dry takes. Keep all dependencies local for the title worker.
function rockSample(name,rate,duration){
 const {PI,sin,cos,exp,sqrt,max,min,abs}=Math,TAU=2*PI;
 const n=Math.round(rate*duration),pcm=new Float32Array(n),dt=1/rate;
 const ramp=(a,b,x)=>{const u=min(1,max(0,(x-a)/(b-a)));return u*u*(3-2*u)};
 let seed=719091;
 for(let k=0;k<name.length;k++)seed=Math.imul(131,seed)^name.charCodeAt(k);
 function noise(){seed=Math.imul(seed,1664525)+1013904223|0;return seed/2147483648}
 let peak=.8,edge=.00031,fade=.033;
 // In-place second-order filters. A gain in dB selects a peaking band.
 function eq(buf,type,f,q,db=0,r=rate){
  const a=TAU*f/r,c=cos(a),g=sin(a)/(2*q),A=10**(db/40);
  let a0=1+g,a1=-2*c,a2=1-g,b0,b1,b2;
  if(type==='low'){b0=b2=(1-c)*.5;b1=1-c}
  else if(type==='high'){b0=b2=(1+c)*.5;b1=-1-c}
  else if(type==='band'){b0=g;b2=-g;b1=0}
  else{a0=1+g/A;a2=1-g/A;b0=1+g*A;b1=a1;b2=1-g*A}
  b0/=a0;b1/=a0;b2/=a0;a1/=a0;a2/=a0;
  let p=0,v=0;
  for(let i=0;i<buf.length;i++){
   const x=buf[i],y=x*b0+p;
   p=x*b1+v-y*a1;v=x*b2-y*a2;buf[i]=y
  }
  return buf
 }
 function grit(f,q){
  const a=new Float32Array(n);
  for(let i=0;i<n;i++)a[i]=noise();
  return eq(a,'band',f,q)
 }
 // Integrate the soft knee between samples to reduce foldover under
 // heavy drive. Its primitive is sqrt(1+x*x).
 function drive(buf,level,offset=0){
  let last=offset,old=sqrt(1+offset*offset);
  const dc=offset/old;
  for(let i=0;i<buf.length;i++){
   const v=buf[i]*level+offset,d=sqrt(1+v*v);
   buf[i]=(v+last)/(d+old)-dc;
   old=d;last=v
  }
 }
 const size=2048,mask=size-1;
 function harmonic(table,h,level,phase){
  const a=TAU*h/size,p=cos(a),q=sin(a);
  let x=level*cos(phase),y=level*sin(phase);
  for(let i=0;i<size;i++){
   table[i]+=x;
   const next=p*x-q*y;y=q*x+p*y;x=next
  }
 }
 function read(table,x){
  const a=x|0,j=a&mask;
  return table[j]+(x-a)*(table[(j+1)&mask]-table[j])
 }
 function guitar(){
  const lead=name.startsWith('lead'),palm=name.startsWith('palm');
  const alt=name.endsWith('Alt'),bend=name==='leadBend';
  peak=lead?.75:palm?.81:.79;
  fade=palm?.043:lead?.289:.212;
  // Excite the transverse modes at the pick point and sense them under
  // the pickup. Higher modes stretch slightly and die before the body.
  function string(hz,offset,level,pick,pickup){
   const body=new Float32Array(size),tip=new Float32Array(size),ring=new Float32Array(size);
   const phase=noise()*.091,tilt=lead?.041:.018;
   const count=min(52,Math.floor(5940/hz));
   for(let h=1;h<=count;h++){
    const string=sin(PI*h*pick);
    const coil=.84*sin(PI*h*pickup)+.29*sin(PI*h*(pickup+.073));
    const aperture=1/(1+(h*hz/3980)**2);
    const weight=(string*coil/h**1.134+(h===1?(lead?.119:.105):0))*aperture;
    const attack=phase*h+noise()*.09;
    const tail=exp(-tilt*(h-1)**1.51);
    harmonic(body,h,weight*tail,attack);
    harmonic(tip,h,weight*(1.31-tail),attack);
    harmonic(ring,h,weight*(h>4?.238:.101),attack+1.36+noise()*.32)
   }
   const start=Math.round(rate*offset),pitch=size*hz*dt;
   const air=lead?.44:palm?13.6:.94,damping=lead?6.57:palm?46:8.57;
   const decay=exp(-air*dt),damp=exp(-damping*dt),letGo=exp(-39*dt);
   const sharp=(palm?.022:lead?.006:.012)+.002*noise();
   const spread=(1+noise()*.23)*(lead?.00081:.00117);
   let p=0,b=0,r=0,amp=level,bright=1,pull=1,shake=0,fret=0;
   for(let i=start;i<n;i++){
    const t=(i-start)*dt;
    let ratio=1+sharp*pull;
    if(lead){
     // Push up two frets, touch sharp and relax into an uneven vibrato.
     const sweep=bend?1-.1091013*(1-ramp(.013,.172,t))+.0053*ramp(.135,.169,t)*ramp(.24,.169,t):1;
     const depth=ramp(alt?.183:.114,alt?.45:.33,t)*(bend?.0136:alt?.0076:.0091);
     shake+=dt*TAU*((alt?5.33:5.79)+.42*sin(9.63*t)+.67*ramp(1.07,1.51,t));
     ratio=sweep*(ratio+depth*(sin(shake)+.13*sin(2*shake+1.12))-.004*ramp(1.4,1.78,t))
    }
    p+=ratio*pitch;b+=ratio*pitch*(1+spread);r+=ratio*pitch*(1-spread*.59);
    const string=read(body,p)+bright*read(tip,b)+read(ring,r)*(.54+.46*bright);
    const pickNoise=noise();fret+=.38*(pickNoise-fret);
    const rake=(pickNoise-fret)*pull*pull*pull*(lead?.132:.142);
    const excite=ramp(0,.0017,t);
    pcm[i]+=amp*(excite*string+rake);
    amp*=decay;bright*=damp;pull*=letGo
   }
  }
  if(lead)string(329.627557,0,1,alt?.267:bend?.198:.224,alt?.171:.197);
  else{
   // Separate attacks and tiny fretting errors prevent the fifth from
   // simply reinforcing the third harmonic of the root.
   const offset=alt?.00467:.00316;
   string(alt?110.143:109.921,alt?offset*1.77:0,1,alt?.196:.174,alt?.108:.126);
   string(alt?164.558:165.019,offset,.786,alt?.172:.209,alt?.119:.139);
   string(alt?219.809:220.243,alt?0:offset*2.13,palm?.332:.563,alt?.214:.233,alt?.147:.173)
  }
  const scrape=grit(lead?2540:3080,.96);
  const bite=lead?.162:palm?.226:.203;
  for(let i=0;i<n;i++){
   const t=i*dt;
   pcm[i]+=bite*scrape[i]*exp(-t*136)
  }
  eq(pcm,'high',lead?231:102,.7);
  eq(pcm,'peak',lead?1450:1080,.83,lead?4.28:5.76);
  // A biased preamp, a softer output pair and a closed-back cabinet.
  // Twice-rate shaping keeps string intermodulation under control.
  const hi=new Float32Array(n*2);
  for(let i=0;i<n;i++){
   const x=pcm[i],y=pcm[i+1]||0;
   hi[2*i]=x;hi[2*i+1]=.5625*(x+y)-.0625*((pcm[i-1]||0)+(pcm[i+2]||0))
  }
  drive(hi,lead?6.97:palm?8.11:6.2,.173);
  eq(hi,'high',lead?158:71,.68,0,rate*2);
  eq(hi,'low',lead?5160:6540,.76,0,rate*2);
  drive(hi,lead?2.14:2.71,-.065);
  eq(hi,'low',lead?4020:4820,.573,0,rate*2);
  eq(hi,'low',lead?4020:4820,1.003,0,rate*2);
  for(let i=0;i<n;i++)pcm[i]=hi[2*i];
  eq(pcm,'high',lead?175:86,.723);
  eq(pcm,'peak',lead?315:143,.92,lead?-2.17:palm?2.14:.61);
  eq(pcm,'peak',lead?557:386,1.13,lead?-1.97:-3.87);
  eq(pcm,'peak',lead?973:835,1.08,lead?2.8:1.53);
  eq(pcm,'peak',lead?2230:2110,.891,lead?3.56:5.68);
  eq(pcm,'peak',lead?3210:3590,2.72,lead?1.86:3.45);
  eq(pcm,'low',lead?4230:5140,.703);
  const a=Math.round(rate*(alt?.00039:.000331)),b=Math.round(rate*(alt?.00083:.00076));
  // Read back to front so these two early cabinet returns have no tail.
  for(let i=n-1;i>=0;i--){
   const t=i*dt,body=pcm[i]-.131*(pcm[i-a]||0)+.095*(pcm[i-b]||0);
   const release=palm?exp(-7.83*t)*ramp(.272,.15,t):lead?exp(-.338*t):exp(-.738*t);
   pcm[i]=body*release*(1+.136*exp(-t*72))
  }
 }
 function bass(){
  peak=.8;fade=.076;
  const saw=new Float32Array(size),square=new Float32Array(size);
  for(let h=1;h<=116;h++){
   harmonic(saw,h,1/h,-PI*.5);
   harmonic(square,h,sin(.424*PI*h)/h,-.51*PI)
  }
  const pick=grit(1822,.73);
  const pitch=55*dt*size;
  let p=0,low=0,band=0;
  for(let i=0;i<n;i++){
   const t=i*dt;
   p+=pitch*(1+.025*exp(-t*73));
   // Snapping the filter shut leaves a centered, phase-locked sub.
   const f=TAU*dt*(277+1932*exp(-t*14.85));
   const x=.827*read(saw,p)+.424*read(square,p);
   low+=f*band;band+=f*(x-low-.847*band);
   const y=.416*sin(p*TAU/size+.115)+.128*sin(p*2*TAU/size+.102)+.73*low+.192*pick[i]*exp(-t*89);
   pcm[i]=y*ramp(0,.0025,t)
  }
  drive(pcm,1.492,.133);
  eq(pcm,'high',33,.671);
  eq(pcm,'peak',476,.919,2.071);
  eq(pcm,'low',2840,.721);
  for(let i=0;i<n;i++){
   const t=i*dt;
   pcm[i]*=(.804+.196*exp(-t*23))*exp(-1.776*t)*ramp(duration,.438,t)
  }
 }
 function kick(){
  peak=.93;
  const beater=grit(3113,1.16),skin=grit(814,.976);
  for(let i=0;i<n;i++){
   const t=i*dt,a=exp(-229*t),b=exp(-65*t),c=exp(-20*t);
   const p=TAU*(50.7*t+.871*(1-a)+1.738*(1-b)+1.07*(1-c));
   const body=sin(p)+.197*sin(2*p+.283)*c+.116*sin(3.142*p)*b;
   const shell=.234*sin(TAU*(104*t+.194*(1-b)))*exp(-t*26);
   const strike=1.24*beater[i]*exp(-t*216)+.646*skin[i]*exp(-t*114);
   pcm[i]=(body*exp(-9*t)+shell)*ramp(0,.0019,t)+strike
  }
  drive(pcm,1.073,.041);
  eq(pcm,'high',34,.678);
  eq(pcm,'peak',286,1.12,-3.17);
  eq(pcm,'peak',3160,.86,3.48);
  for(let i=0;i<n;i++)pcm[i]*=exp(-2.76*i*dt)
 }
 function snare(){
  peak=.88;fade=.054;
  const wires=grit(5360,.661),head=grit(2210,1.32),body=grit(798,1.24);
  eq(wires,'high',1724,.71);
  for(let i=0;i<n;i++){
   const t=i*dt;
   const p=TAU*(186*t+.581*(1-exp(-127*t))+.291*(1-exp(-44*t)));
   const skin=.905*sin(p)*exp(-20*t)+.533*sin(p*1.723+.83)*exp(-27*t)
    +.361*sin(p*2.846+.71)*exp(-31*t)+.33*sin(p*4.384+.214)*exp(-61*t);
   // The snare wires catch in three quick bursts and close together.
   const buzz=exp(-12*t)*(1+.62*ramp(.006,.008,t)+.51*ramp(.016,.018,t));
   const gate=(.128+.872*ramp(.291,.183,t));
   const snap=body[i]*.73*exp(-29*t)+head[i]*(1.081*exp(-93*t)+.664*exp(-12*t));
   pcm[i]=skin+1.02*gate*buzz*wires[i]+snap
  }
  drive(pcm,1.43,.072);
  eq(pcm,'high',131,.744);
  eq(pcm,'peak',213,1.21,1.32);
  eq(pcm,'peak',4160,.821,1.97);
 }
 function tom(){
  peak=.82;
  const stick=grit(2410,.9);
  for(let i=0;i<n;i++){
   const t=i*dt,p=TAU*(146.832384*t+.326*(1-exp(-t*88))+.513*(1-exp(-t*29)));
   const hit=.779*stick[i]*exp(-t*110);
   const tone=sin(p)+.349*sin(1.553*p+.18)*exp(-t*9)+.226*sin(2.176*p)*exp(-t*16)+.106*sin(3.271*p+.45)*exp(-t*18);
   pcm[i]=tone*ramp(0,.0017,t)*exp(-7.17*t)+hit
  }
  drive(pcm,1.39,.031);
  eq(pcm,'high',99,.72);
  eq(pcm,'peak',328,1.267,-2.183)
 }
 function cymbal(){
  const open=name==='openHat',crash=name==='crash';
  peak=crash?.72:open?.58:.56;edge=crash?.00161:.00103;
  fade=crash?.326:open?.086:.027;
  const shimmer=grit(crash?4480:5740,.832),splash=grit(crash?2680:3680,1.501);
  // Closely spaced, inharmonic plate modes beat against filtered air.
  // Each oscillator has a different decay, avoiding a pitched tail.
  const modes=crash?47:28;
  for(let j=0;j<modes;j++){
   const x=(j+.5+.471*noise())/modes;
   const hz=crash?1218+5860*x:3186+4161*x;
   const u=TAU*hz*dt,decay=exp(-dt*(crash?2.18+3.71*x+1.24*noise():open?6+4*x+2*noise():41+12*x+16*noise()));
   const a=cos(u)*decay,b=sin(u)*decay;
   let v=.063*noise(),w=.063*noise();
   for(let i=0;i<n;i++){
    pcm[i]+=w;
    const next=a*v-b*w;w=b*v+a*w;v=next
   }
  }
  for(let i=0;i<n;i++){
   const t=i*dt;
   const wash=crash?(.783+.217*ramp(.003,.03,t))*exp(-2.566*t):exp(-(open?6.93:46)*t);
   const air=shimmer[i]*(1.269*wash+.903*exp(-t*249))+splash[i]*(.687*wash+.483*exp(-t*94));
   pcm[i]=pcm[i]*.52+air*(1+.064*sin(43.8*t)+.043*cos(71.4*t))
  }
  eq(pcm,'high',crash?1110:3610,.697);
  eq(pcm,'peak',crash?5270:6810,1.24,crash?1.36:2.51)
 }
 // A chorused pair of detuned saws and a moving-width pulse. Build
 // directly from harmonics so the high lead notes stay band-limited.
 function polysynth(){
  const chord=name==='polysaw',f=chord?220:329.627557;
  const length=chord?21:17;
  for(let j=1;j<=length;j++){
   const w=f*TAU*dt*j,b=1/j;
   const dull=exp(-j*(chord?.168:.34)),bright=exp(-j*.061);
   const pan=j*.271;
   for(let i=0;i<n;i++){
    const t=i*dt,a=w*i,v=pan*sin(3.37*t);
    const osc=.37*sin(a*1.0039+pan)+.34*sin(a*.9957-pan)+
     .32*(sin(a)-sin(a+PI*j*.77+v));
    pcm[i]+=osc*b*(dull+(bright-dull)*exp(-t*(chord?4.7:17)))
   }
  }
  for(let i=0;i<n;i++){
   const t=i*dt;
   pcm[i]*=chord?(.72+.25*sin(6.22*t))*exp(-.53*t):exp(-8.1*t)
  }
  eq(pcm,'high',chord?210:252,.704);
  edge=chord?.053:.003;fade=chord?.14:.056;peak=chord?.73:.77
 }
 if(name==='polysaw'||name==='pulse')polysynth();
 else if(name==='synthBass')bass();
 else if(name==='rockKick')kick();
 else if(name==='rockSnare')snare();
 else if(name==='tom')tom();
 else if(name==='hat'||name==='openHat'||name==='crash')cymbal();
 else guitar();
 // Zero-phase windowed sinc gives even a 1.8x playback rate room below
 // Nyquist at 32 kHz. Symmetry halves the work in the inner loop.
 const span=35,co=2*min(.227,7270*dt),tap=new Float32Array(span+1);
 for(let j=1;j<=span;j++){
  const w=PI*j/span;
  tap[j]=sin(PI*j*co)/(PI*j)*(.42+.5*cos(w)+.08*cos(2*w))
 }
 const filtered=new Float32Array(n);
 let top=.00001;
 for(let i=0;i<n;i++){
  let y=pcm[i]*co;
  const m=min(i,n-1-i,span);
  for(let j=1;j<=m;j++)y+=tap[j]*(pcm[i-j]+pcm[i+j]);
  for(let j=m+1;j<=span;j++)y+=tap[j]*((pcm[i-j]||0)+(pcm[i+j]||0));
  const t=i*dt;
  y*=ramp(0,edge,t)*ramp((n-1)*dt,(n-1)*dt-fade,t);
  filtered[i]=y;top=max(top,abs(y))
 }
 const gain=peak/top;
 for(let i=0;i<n;i++)filtered[i]*=gain;
 return filtered
}

// "Wake Current". Four sixteen-bar changes in E minor, with the
// occasional major V for the pull back into the main riff. All movement
// rewards use the same voicings as the band, one octave higher.
const scoreChords=[
 [40,47,52,55,59], // Em
 [48,55,60,64,67], // C
 [43,50,55,59,62], // G
 [50,57,62,66,69], // D
 [45,52,57,60,64], // Am
 [47,54,59,62,66], // Bm
 [47,54,59,63,66]  // B
];
const scoreChanges=[
 [0,0,1,3,0,2,4,6, 1,3,0,2,1,4,5,6],
 [1,2,3,0,1,2,4,3, 4,1,2,3,1,3,0,0],
 [0,4,1,5,0,4,3,6, 0,3,1,1,4,2,5,6],
 [0,1,2,3,0,1,2,5, 4,4,0,0,1,1,3,6]
];
// Each cell is [sixteenth, MIDI note, length, bend]. The rhythm
// guitars trade time with the lead. Leave space for the answering riff.
const scoreLines=[
 [[0,64,4,1],[5,67,1.8],[7,69,3.5],[11,67,1],[12,64,3.6]],
 [[2,59,1.8],[4,62,1.35],[6,64,7,1],[14,62,1.8]],
 [[0,72,4.5],[5,71,1.8],[7,67,3.6],[11,64,4.8]],
 [[1,69,2.7],[4,67,1.8],[6,66,4.65],[11,62,2.8],[14,59,1.75]],
 [[2,64,2],[4,67,6,1],[10,71,2],[13,69,1],[14,67,1.8]],
 [[0,67,6.4],[7,62,2.7],[10,59,4.7]],
 [[0,64,1.95],[2,69,3.85],[6,72,4.6],[11,71,2.7],[14,69,1.8]],
 [[0,66,5.8],[6,63,1.7],[8,59,5.9],[14,63,1.9]],
 [[0,64,2.75],[3,67,2.75],[6,72,7.5,1]],
 [[0,69,2.65],[3,66,2.81],[6,62,5.7],[12,66,3.7]],
 [[0,71,7.7,1],[8,69,1.3],[10,67,4.75],[15,64,.97]],
 [[0,62,3.85],[4,67,3.8],[8,71,2.85],[11,67,4.75]],
 [[0,67,6,1],[7,64,4.6],[12,60,3.76]],
 [[1,64,2.73],[4,60,1.82],[6,57,6.75],[13,64,1],[14,69,1.8]],
 [[0,71,3.8],[5,66,2.7],[8,62,5.7],[14,66,1.8]],
 [[0,66,4.2],[5,63,2.7],[8,59,1.8],[10,63,1.8],[12,66,3.8,1]]
];
const scorePhrases=[[0,1,4,10],[2,8,12],[5,11],[3,9],[6,13],[14],[7,15]];
// Kick, open downstrokes and muted upstrokes. A dot is a rest.
const scoreGrooves=[
 ['X.....X.X..X..X.','X.....X.....X...','..X.X....XX...X.'], // rail
 ['X...X...X...X...','X.........X.....','......X......X.X'], // flight
 ['X..X..X.X.X....X','X..X....X.....X.','.....XX...X.X...'], // carving
 ['X..X....X..X.X..','X.....X....X....','..X.X...X....XX.'], // wakes
 ['X...X..XX...X.X.','X......XX.....X.','..X.X.....X.X...'], // boards
 ['X.....X....X....','X..........X....','......X.........'], // below
 ['X..XX...X.X.X..X','X.....X.X.....X.','.XX.X....XX.X...'], // motors
 ['X...X...X...X..X','X..X......X.....','..X...X.XX..X.X.'], // streets
 ['X..X..X.X..X..X.','X.....X....X..X.','..X.X...X....X..'], // shore
 ['X.....X.X..X.X..','X..X....X..X....','.....XX......XX.']  // bore
];
// Groove, changes, hook offset. Variants share a tonal centre so notes
// can finish across the cut without re-triggering the backing track.
const scoreParts=[
 [0,0,0],[1,1,1],[2,2,1],[3,3,0],[4,1,2],[5,2,3],[6,0,2],[7,3,2],[8,1,0],[9,0,1],
 [4,2,0],[7,1,0],[8,3,1],[3,2,2],[9,3,2],[1,3,0],[6,2,1],[1,0,2],[0,2,2],[2,3,0],[5,1,2],[7,0,3]
];
function scoreTempo(v,thrust){
 return (116+1.13*(max(startSpeed,v)-startSpeed))*(1+boostGain*thrust)
}
function scorePart(sec){return sec.wild?10+sec.index:sec.id}
function scoreHarmony(part,bar){
 return scoreChanges[scoreParts[part][1]][bar%16]
}
function scoreStep(play,t,i,dt,part,harmony,power,thrust,lift){
 const [groove,,variation]=scoreParts[part];
 const bar=floor(i/16),j=i%16,b=j%4,halfTime=groove===5;
 const run=groove===6||groove===7,air=groove===1,wet=part===5;
 const drum=scoreGrooves[groove],c=scoreChords[harmony];
 const cycle=bar%16,bridge=cycle===6||cycle===13,turn=bar%4===3;
 const fill=turn&&j>=12&&(bar%8===7||run||thrust>.5);
 const off=(i&4)?-1:1,ratio=n=>2**(n/12);
 const kick=drum[0][j]==='X'||(thrust>.4&&!b);
 const crash=!j&&bar%4===0,accent=b===0||j===6||j===14;
 const intensity=.91+.09*power,drive=wet?.74:air?.86:1;
 if(kick&&!fill)play(t,'rockKick',.281*(b?.86:1),halfTime?.935:1);
 if((halfTime?j===8:j===4||j===12)&&!fill)
  play(t+.003,'rockSnare',halfTime?.32:.356,halfTime?.889:(i&16)?.988:1.008);
 if(crash)play(t,'crash',.196,.966+.024*variation,off);
 if(fill){
  const tail=j-12;
  play(t,tail===0||tail===3&&cycle===7?'rockSnare':'tom',
   .242+.029*tail,tail===0?1.05:1.49-.202*tail,tail<2?-1:1)
 }else if(!crash&&(!(j%2)||run&&(!b||j===7||j===15)||power>.77&&j%4===3)){
  const open=j===14||!halfTime&&(j===6||run&&b===2);
  play(t+.004,open?'openHat':'hat',open?.194:b===2?.167:!b?.124:.089,
   (j&2?1.034:.976)+.014*variation,open?-1:1,false,dt*(open?1.82:.91))
 }
 // Short octave jumps and pickups lead the bass into the next bar.
 if(!fill&&(!b||j%2===0&&!halfTime||kick||halfTime&&j===14)){
  const up=j===14&&turn||run&&j===10;
  const root=c[0]-12;
  play(t+.002,'synthBass',(kick?.218:.27)*(halfTime?.93:1),
   ratio(root-33+(up&&root<=31?12:up&&root<=36?7:0)),0,false,dt*(halfTime?3.45:b?1.33:1.87))
 }
 const mute=drum[2][j]==='X',strike=drum[1][j]==='X';
 if(!fill&&(strike||mute||thrust>.63&&j%4===2)){
  let next=j+1;
  while(next<16&&drum[1][next]!=='X'&&drum[2][next]!=='X')next++;
  const gap=next-j;
  const chug=!strike||!air&&!halfTime&&bridge&&j>0;
  const gate=dt*(chug?(run?1.04:1.26):gap+.057);
  const strum=ratio(c[0]-45),a=chug?.217:.239;
  const vol=a*(accent?1:.836)*drive*intensity;
  play(t,chug?'palm':'drive',vol,strum,-off,false,gate);
  if(!chug||!halfTime)
   play(t+(chug?.011:.014),chug?'palmAlt':'driveAlt',vol*.967,strum,off,false,gate)
 }
 // Wide, slow attack synth behind the leads and a moving pulse that
 // takes the offbeats when the guitars rest.
 if(!j||j===8&&(air||halfTime||run||power>.48)){
  for(let k=0;k<3;k++){
   const n=c[k+2]===69?57:c[k+2];
   play(t,'polysaw',(k===1?.079:.070)*(air||halfTime?1.32:1),
    ratio(n-57)*(1+.002*(k-1)),k-1,false,dt*(halfTime||air?8.6:7.6))
  }
 }
 if(!fill&&(j%4===2||j%4===3&&(power>.33||run)||halfTime&&j%4===1)){
  const n=c[[0,2,1,3,0,4,1,2][(floor(j*.5)+variation)%8]];
  const arp=n<51?n+24:n<61?n+12:n;
  play(t+.007,'pulse',(.117+.046*power)*(kick?.77:1),ratio(arp-64),-off,!b,dt*1.41)
 }
 if((cycle===5||cycle===13)&&power<.48&&!lift||fill)return;
 const options=scorePhrases[harmony];
 const which=part===0&&bar<16?cycle:options[(bar+variation+floor(bar/16))%options.length];
 for(const [step,n,len,bend] of scoreLines[which]){
  if(j!==step||halfTime&&len<=2.2||bridge&&len<2&&!lift)continue;
  const alt=(i&2)!==0||bar%4===1;
  const tempoGate=dt*(len+.13),pitch=ratio(n-64);
  play(t+.004,bend?'leadBend':alt?'leadAlt':'lead',
   (halfTime?.224:.261)*(len>3?1:.866)*(lift?1.12:1),pitch,0,len>=2.62,tempoGate);
  if((thrust>.32||power>.77||lift)&&len>=2.6){
   // Answer in diatonic thirds, dropping a sixth at the top of the neck.
   const scale=harmony===6?[59,63,66,71]:[57,59,60,62,64,66,67,69,71,72,74,76];
   const slot=scale.indexOf(n),top=scale[slot+(n>69?-2:2)];
   if(slot>=0&&top!=null)play(t+.021,alt?'lead':'leadAlt',.107,
    ratio(top-64),-off,false,tempoGate*.955)
  }
 }
}
