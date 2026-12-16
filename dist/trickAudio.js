'use strict';
// Short contact recordings, made once alongside the score and fall
// library. Durations include the decay of the resonating material.
const trickClips={
 tread:.158,grip:.134,ply:.129,deck:.169,wheels:.217,hub:.278,
 strut:.313,tyre:.194,dirt:.249,blade:.291,edge:.243,powder:.427,
 hull:.224,foam:.462,paddle:.332,cloth:.189,sail:.368,
 air:1.417,wash:1.563,eddy:.361,
 aura:.216,brake:.411,metal:.273,ice:.319,rock:.328,wood:.301,produce:.336,wing:.308,
 carriage:.782,buck:.431,scatter:.259,rigging:.192,shriek:.837,holler:.747,
 whoop:.776,bawl:.72,yelp:.338,skid:.548,buffet:.443,plunge:.506,
 arc:.216,cable:.463,sear:.397,shards:.376,pock:.181,clatter:.31
};
// This whole function also runs inside the sample worker.
function trickSample(name,rate,duration){
 const {PI,sin,cos,exp,min,max,abs,sqrt}=Math,TAU=PI*2;
 const n=Math.round(rate*duration),data=new Float32Array(n);
 const ramp=(l,h,x)=>{const v=min(1,max(0,(x-l)/(h-l)));return v*v*(3-2*v)};
 let seed=435197+n;
 const random=()=>{seed=Math.imul(1664525,seed)+1013904223|0;return seed/2147483648};
 let bass=0,low=0,band=0,high=0,prev=0;
 // A clipped intake and two different vowel shapes. Drive the moving
 // vocal resonances with a glottal pulse, breath and unstable closure.
 function rider(bright,hoarse){
  const brief=name==='yelp',tract=bright?(hoarse?.98:1.09):brief?1.04:hoarse?1.055:.954;
  const bands=[153,197,277,364].map((w,i)=>{
   const r=exp(-PI*w/rate);
   return {r,a:0,b:0,k:0,level:(1-r)*[.78,.84,1.06,.67][i]}
  });
  let phase=0,flutter=0,drift=0,cycle=1,strength=1,seal=.16,z1=0,z2=0;
  for(let i=0;i<n;i++){
   const t=i/rate,u=t/duration,q=random();
   flutter+=.097*(q-flutter);drift+=.006*(q-drift);
   const lift=ramp(.016,bright?.168:.21,u),close=ramp(.55,1,u);
   const split=exp(-((u-(hoarse?.612:bright?.398:.54))**2)/.0013);
   const jaw=ramp(0,.165,u)*(1-.43*close)-.21*split;
   const pitch=hoarse?(bright?239+165*ramp(.019,.323,u)-84*close+41*sin(17*u):
     206+166*lift-116*ramp(.269,.817,u)+36*sin(21*u))-46*split:
     bright?298+224*lift-79*split-132*close-38*ramp(.22,.44,u):
     brief?185+179*lift-133*ramp(.22,.957,u):151+169*lift-47*split-108*close+22*sin(13*u);
   phase+=pitch*cycle*(1+.018*sin(39*t+1.27*sin(27*t))+.177*drift)/rate;
   if(phase>=1){phase--;cycle=1+(.037+.089*split)*random();strength=.84+.24*random();seal=.124+.047*random()}
   // The glottis shuts faster than it opens. A brief register break
   // lets rough aspiration through the tongue and mouth.
   const open=(hoarse?.444:.386)+.04*drift-.066*jaw;
   const pulse=phase<open?sin(PI*phase/open):phase<open+seal?-open/seal*sin(PI*(phase-open)/seal):0;
   const air=ramp(0,.026,u)*(1-ramp(.032,.118,u));
   const gate=ramp(.028,.104,u)*(1-.42*split)*(.86+.091*sin(65*t)+.23*flutter);
   const x=gate*(strength*pulse+q*((hoarse?.673:.514)+.577*split+.21*close))+air*q*.81;
   if(!(i&7)){
    const shape=[476+399*jaw,bright!==hoarse?1910-443*jaw:757+397*jaw,2416+339*jaw,3430+193*jaw];
    for(let j=0;j<4;j++)bands[j].k=2*bands[j].r*cos(TAU*shape[j]*tract/rate)
   }
   let v=0;
   for(const b of bands){
    const y=b.k*b.a-b.r*b.r*b.b+b.level*(x-z2);
    b.b=b.a;b.a=y;v+=y
   }
   z2=z1;z1=x;
   const range=(1-.54*ramp(.21,.83,u))*ramp(1,.62,u);
   data[i]=range*(.76*Math.tanh(v*2.41)+.105*x+.079*air*q)
  }
 }
 if(name==='shriek'||name==='holler'||name==='yelp')rider(name==='shriek',false);
 else if(name==='whoop'||name==='bawl')rider(name==='whoop',true);
 else for(let i=0;i<n;i++){
  const t=i/rate,q=random(),a=TAU*t;
  bass+=.018*(q-bass);low+=.081*(q-low);band+=.297*(q-band);high+=.663*(q-high);
  const body=low-bass,grain=band-low,air=high-band;
  // Contact force falls with the compression of the surface. The
  // initial pitch bend is the fast part of the spring's return.
  const sink=1-exp(-98*t);
  let y;
  switch(name){
   case 'arc':{
    // A pair of contacts open under load. The current breaks and
    // re-strikes before the field collapses.
    const slit=ramp(.068,.071,t)*ramp(.113,.092,t);
    const field=sin(60*a+1.64*low+.76*sin(911*t));
    const snap=exp(-132*t)+.81*exp(-248*abs(t-.076))+.58*exp(-217*abs(t-.137));
    y=snap*(1.33*grain+air)+ramp(0,.006,t)*ramp(.188,.128,t)*(1-.91*slit)*
     (.103*Math.tanh(17*field)+(.136+.757*abs(field))*(.824*grain+.69*air));break
   }
   case 'cable':{
    // Turns slap the rim of the drum as the last length pays out.
    const tooth=(.5+.5*cos(a*(43-36*t)+1.38*sin(33*t)+2*low))**7;
    const drag=ramp(0,.033,t)*ramp(.462,.17,t);
    y=drag*((.26+tooth)*(1.39*body+.66*grain+.153*air)+.103*sin((172-102*t)*a+3.46*low));
    y+=.39*(data[i-(29+Math.floor(59*t))]||0);break
   }
   case 'sear':{
    const spit=ramp(0,.009,t)*ramp(.39,.13,t)*(.76+.28*sin(31*t+4.87*bass));
    y=spit*(.182*body+.71*grain+.77*air)*(.64+1.63*abs(low))+.31*exp(-22*t)*sin(82*a+6*sink);
    break
   }
   case 'shards':
    y=exp(-35*t)*(.55*air+1.21*grain+.44*sin(638*a+2.61*low));break;
   case 'pock':{
    // Thin plastic gives, then the air in the shell pushes back.
    const shell=sin(224*a+6.87*sink)+.44*sin(381*a+9.67*sink+1.61*low);
    y=exp(-34*t)*(.59*shell+.43*body)+exp(-96*t)*(.819*grain+.43*air+.273*sin(779*a+6.42*sink));
    y-=.32*(data[i-129]||0);break
   }
   case 'clatter':{
    const tap=exp(-72*t)+.63*exp(-88*abs(t-.059))+.52*exp(-67*abs(t-.153));
    y=tap*(.83*grain+.37*air+.18*sin(263*a+4.1*low));
    y+=.43*(data[i-59]||0)-.34*(data[i-102]||0);break
   }
   case 'buck':{
    // A short pressure front in the underframe, followed by a
    // hollow return. Keep enough upper body for a phone speaker.
    const chamber=sin(56*a+2.87*(1-exp(-41*t)))+.49*sin(a*117+1.7*low)+.24*sin(a*171+4.1*bass);
    const burst=ramp(0,.006,t)*exp(-11.42*t);
    y=burst*(.71*chamber+2.79*bass+1.46*body)+exp(-38*t)*(.51*grain+.23*air);
    y+=.26*(data[i-899]||0)-.16*(data[i-1627]||0);break
   }
   case 'scatter':{
    const call=t<.129?t:t-.129,k=t<.129?1:.78;
    const throat=TAU*call*k*(1333-1871*call)+1.83*sin(119*call)+2.31*low;
    y=ramp(0,.018,call)*ramp(.117,.048,call)*(.31*sin(throat)+.139*sin(2*throat)+.69*grain);
    break
   }
   case 'carriage':{
    // Front and rear wheelsets break contact. The shell shudders
    // around the coupling as the displaced air rolls past.
    const truck=exp(-34*t)+.88*exp(-55*abs(t-.042))+.68*exp(-51*abs(t-.099))+.46*exp(-62*abs(t-.173));
    const shell=sin(73*a+5.72*sink)+.62*sin(127*a+2.61*low)+.31*sin(246*a);
    const shunt=.31*sin(412*a)+.22*sin(765*a)+.19*sin(1553*a);
    const rush=ramp(0,.117,t)*exp(-3.83*t);
    y=truck*(shunt+.77*body+.87*grain+.51*air)+exp(-7.1*t)*.49*shell
      +rush*(2.34*bass+2.08*body+.681*grain)*(.78+.23*cos(a*17+3.2*low));
    y+=.32*(data[i-711]||0)-.197*(data[i-1133]||0);break
   }
   case 'rigging':{
    // Two lashings part, with a splinter of wicker in the return.
    const crack=exp(-136*t)+.84*ramp(.035,.037,t)*exp(-119*max(0,t-.037));
    const line=exp(-19*t)*sin(247*a+18.2*(1-exp(-192*t))+3.18*body);
    y=crack*(1.64*grain+1.5*air+.44*sin(a*1456))+.27*line+.24*(data[i-257]||0);break
   }
   case 'skid':{
    // A loaded tyre chatters and unloads. Engine races under it.
    const rev=a*117-24.41*(1-exp(-17*t));
    const tyre=sin(a*(774-481*t)+5.1*sin(119*t)+3.7*body);
    y=ramp(0,.024,t)*ramp(.54,.122,t)*((.13*tyre+.48*grain+.319*air)*(.63+.39*cos(2.51*rev))
      +.21*sin(rev)+.14*sin(2*rev+1.26*low)+.61*body);break
   }
   case 'buffet':{
    // A rapid pair of wing strokes as a flock scatters.
    const wing=exp(-22*abs(t-.052))+.81*exp(-21*abs(t-.178))+.44*exp(-19*abs(t-.309));
    y=wing*(.97*body+.44*grain+.28*air)*(.73+.32*cos(a*56+2.38*low));break
   }
   case 'plunge':{
    // Displaced water closes over a pocket of trapped air.
    const lip=ramp(0,.021,t)*exp(-15*t);
    y=lip*(1.76*body+.72*grain+.35*sin(121*a+4.1*sink))
      +ramp(0,.094,t)*exp(-7.66*t)*(1.38*bass+.72*body+.11*grain);break
   }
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
 const chips={shards:[31,2371,.042],sear:[15,1278,.023],ice:[21,1692,.056],rock:[11,341,.104],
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
 if(name==='wash'||name==='eddy'||name==='paddle'||name==='plunge'){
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
 bus.gain.value=1.34;bus.connect(output);
 let active=null;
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
  // Do not let a queued splash or shout start during the fade.
  if(v.at>=now){
   v.gain.gain.setValueAtTime(0,now);v.source.stop(now);return
  }
  v.gain.gain.setTargetAtTime(0,now,.008);
  v.source.stop(now+.045)
 }
 function stop(){
  for(const v of voices)fade(v);
  active=null
 }
 function voice(name,level,rate,pan,delay=0,offset=0,clock=ctx.currentTime){
  const source=ctx.createBufferSource(),gain=ctx.createGain(),side=ctx.createStereoPanner?.();
  source.buffer=clip('move'+name);source.playbackRate.value=rate;
  source.connect(gain);gain.gain.value=level;
  if(side){gain.connect(side);side.pan.value=pan;side.connect(bus)}else gain.connect(bus);
  const v={source,gain,side,at:clock+delay};
  voices.add(v);source.onended=()=>voices.delete(v);
  source.start(v.at,offset);
  return v
 }
 function stance(t){
  const s=t.section,id=s.wild?10+s.index:s.id,dir=t.direction||1;
  const p=s.wild?frontier[s.index]:coast[s.id];
  const weight=clamp(speed/87),ramp=!!line.flight;
  const pitch=1+.047*sin(D*1.714)-.039*ramp+.029*weight;
  const scale=(1.184+.079*weight)*(ramp?1.13:1);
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
 // Ordinary inputs have a single, lighter contact. Reserve the
 // rotation, catch and second axle for a committed trick.
 function move(sec,type){
  const id=sec.wild?10+sec.index:sec.id;
  const kit=sec.wild?frontier[sec.index]:coast[sec.id];
  const pitch=1+.043*sin(1.581*D)+.031*step(21,112,speed);
  const side=clamp(.076*runner.x,-.22,.22);
  if(type==='dive'){
   // A dive can begin in midair, before the surface is within reach.
   if(runner.airTime)return voice('cloth',.105,1.16*pitch,side);
   if(sec.id===1||id===15)return voice('sail',.159,(id===17?.714:1.12)*pitch,side);
   if(sec.id===3)return voice('paddle',.134,(id===13?.857:1.21)*pitch,side);
   if(id===0)return voice('grip',.102,.683*pitch,side);
   if(id===4||id===21)return voice('grip',.134,.956*pitch,side);
   if(id===2||id===7||id===19||id===20)return voice('edge',.153,(id===2||id===19?.721:1.236)*pitch,side);
   return voice('cloth',.132,.857*pitch,side)
  }
  const land=type==='touchdown';
  if(!land&&id===4)return voice('deck',.159,1.248*pitch,side);
  const cue=land?kit.contact:kit.push;
  if(cue)voice(cue[0],cue[1]*(land?.918:.874),pitch*cue[2],side)
 }
 // A single front tyre meets the road. Only suspended forks compress.
 function wheelDown(i){
  const side=clamp(.1*runner.x,-.31,.31);
  voice('tyre',i===8?.119:.139,i===0?1.23:i===6?.78:.96,side);
  if(i!==0)voice('strut',.082,i===6?.91:1.38,side,.018)
 }
 // At a transfer the new ride is already rolling. The shoe loads
 // the deck or pedal first, then the trucks or freehub take the weight.
 function mount(id,perfect){
  const level=perfect?1.153:1.338;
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
 // Release, flight and secondary contacts. The last two entries in a
 // layer are the playback rate and the direction of the moving part.
 const breakup={
  feeder:[['arc',.055,.247,1,-.61],['metal',.197,.127,.82]],
  reels:[['cable',.046,.185,1.08,-.57],['wheels',.083,.134,.82],['rigging',.327,.128,.87]],
  pipes:[['clatter',.056,.212,.798],['clatter',.179,.137,1.169,-.72]],
  sleepers:[['deck',.061,.186,.83,-.69],['wood',.145,.164,1.14],['deck',.244,.121,.72]],
  gantry:[['strut',.045,.196,.82,-.47],['metal',.177,.166,.729]],
  pallet:[['rigging',.048,.149,1.24,-1],['deck',.133,.183,.79],['ply',.239,.121,.94,-.66]],
  timber:[['rigging',.051,.18,.71,-1],['deck',.167,.202,.633]],
  log:[['hull',.077,.169,.817],['wood',.219,.121,1.22,-.67]],
  sled:[['blade',.071,.19,1.028,-.63],['rigging',.218,.158,.839]],
  snowman:[['powder',.124,.146,1.24,-1],['cloth',.183,.133,.89]],
  snowBank:[['powder',.109,.177,.79,-1]],
  snowGate:[['sail',.064,.18,1.14,-1],['ply',.164,.117,1.261]],
  ice:[['shards',.062,.203,.91,-.76],['ice',.199,.134,1.24]],
  iceGate:[['blade',.042,.157,.863],['shards',.124,.186,1.13,-1]],
  salt:[['dirt',.103,.163,.88,-.71],['shards',.172,.118,.54]],
  basalt:[['sear',.056,.147,.81,-.68],['rock',.152,.174,.747]],
  sign:[['ply',.052,.148,1.14],['metal',.144,.188,1.19,-.96]],
  scaffold:[['clatter',.035,.214,.918,-1],['metal',.143,.172,.74],['clatter',.219,.133,1.234,.67]],
  work:[['hull',.071,.174,.874,-.74],['pock',.192,.14,.764]],
  pier:[['wood',.04,.192,.779,-.79],['deck',.133,.167,.688],['plunge',.36,.15,.871,-.51]],
  snag:[['rigging',.044,.167,.717,-.79],['wood',.114,.164,.891],['plunge',.319,.132,.946]],
  planks:[['ply',.043,.154,.795,-.79],['deck',.161,.159,.891],['paddle',.304,.147,1.21,-.57]],
  driftwood:[['wood',.04,.159,1.1,-.79],['paddle',.23,.144,1.11],['plunge',.36,.124,.98,-.51]],
  awning:[['sail',.064,.208,.869,-1],['rigging',.137,.116,1.15]],
  stall:[['wood',.051,.146,.82,-1],['sail',.111,.145,1.169],['produce',.391,.142,1.06,-.61]],
  cart:[['wheels',.062,.166,.796],['produce',.383,.151,.941,-.66],['pock',.271,.111,.802]],
  castle:[['dirt',.192,.194,.812],['pock',.44,.175,1.296,-1],['pock',.552,.168,1.014]]
 };
 function deflect(material,sign,kind,place=D,called=false,shoulder=sign){
  // Keep the first pressure pulse local. Send the moving object's
  // response to the side where its parts actually land.
  const sub=material==='underwater',pace=clamp(speed/132),pan=Math.sign(sign)||0;
  const pitch=.938+.086*pace+.041*sin(D*.271),gain=.937+.064*pace;
  const now=ctx.currentTime,weight=gain*1.066;
  voice('aura',gain*(sub?.309:.334),pitch*(sub?.78:1),-.096*pan,0,0,now);
  // Start at the point of contact, then follow the moving part.
  // The audio clock keeps secondary beats separate even on a slow frame.
  // Paired parts have their own release order. The skid always
  // follows the vehicle that threw them.
  const ball=kind==='tubes'||kind==='cooler'||kind==='board';
  const split=ball||kind==='castle'||kind==='rescue'||kind==='floats'||kind==='car'||kind==='bus'||kind==='engine';
  function away(name,delay,level,rate=1,side=1,drop=.13,turn=.047,seat=0){
   const axis=split&&name!=='skid'?1:pan;
   const at=now+delay,v=voice(name,level*weight,rate,.143*side*axis+seat,delay,0,now);
   v.side?.pan.setTargetAtTime(.76*side*axis+.43*seat,at,.103);
   v.source.playbackRate.setTargetAtTime(rate*(1-drop),at+turn,.077+.389*turn)
  }
  if(kind==='balloon'){
   // The canopy lifts against the falling basket. Each rider catches
   // a breath separately, then both recede as the basket drops away.
   // The row position is stable across frame rates and rewind.
   // These are still the left and right faces, in animation order.
   const pair=floor(place/7),left=pair&1,right=pair&2;
   const pilot=(left?.979:1.03)+.06*sin(pair*2.056);
   const passenger=(right?1.017:1.008)+.054*cos(.741*pair);
   away('rigging',.055,.267,1,.52,0);
   away('sail',.094,.212,.79,-.89,-.39);
   away(left?'whoop':'shriek',.13,.267,pilot,.87,.248,.144,-.087);
   away(right?'bawl':'holler',.23,.232,passenger,.87,.243,.094,.087);
   return
  }
  if(kind==='train'||kind==='tram'){
   const tram=kind==='tram';
   away('carriage',0,.214,tram?1.05:1,1,.206,.128);
   away('brake',.039,.163,tram?1.18:.94,-.38,.21);
   away('buck',.08,tram?.157:.239,tram?1.17:.944,.33,.082);
   away(tram?'metal':'wheels',.174,.152,tram?1.34:.863,.69);
   if(!tram)away('wheels',.281,.132,1.177,-1);
   return
  }
  if(kind==='fire'||kind==='well'||kind==='steam'){
   const vapor=kind==='steam';
   away('metal',.011,.183,.93);
   away(vapor?'sear':'foam',kind==='fire'?.04:.06,.189,.79,-.63);
   if(kind==='well')away('hull',.097,.147,.841);
   away(vapor?'brake':'plunge',.192,.171,vapor?1.318:1.07);return
  }
  if(kind==='jelly'||kind==='ray'||kind==='turtle'){
   const ray=kind==='ray',jet=kind==='jelly';
   away('eddy',.016,.189,jet?1.37:ray?.75:.97,-.29);
   away(ray?'eddy':'plunge',ray?.19:jet?.12:.063,ray?.266:.207,jet?1.34:ray?.62:.84,1,.19);
   if(kind==='turtle')away('paddle',.268,.137,.73,-.62);
   return
  }
  const detail=debris[material];
  if(!Array.isArray(detail))return;
  const [name,level,rate,extra,amount,shift]=detail;
  const tail=voice(name,gain*level,pitch*rate,.157*pan,.012,0,now);
  tail.side?.pan.setTargetAtTime(.72*pan,now+.018,.068);
  tail.source.playbackRate.setTargetAtTime(pitch*rate*(.95-.075*pace),now+.021,.084);
  if(extra)voice(extra,amount*gain,pitch*shift,.46*pan,.049-.021*pace,0,now);
  if(ball){
   const tube=kind==='tubes',box=kind==='cooler',side=tube?-1:1;
   away(tube?'tyre':box?'pock':'deck',.091,.217,box?.787:1.18,-side);
   away('pock',.415,.181,box?.92:1.084,side);
   away('pock',.715,.112,box?1.01:1.17,side);return
  }
  const layers=kind==='iceGate'&&material==='wood'?breakup.timber:breakup[kind];
  if(Array.isArray(layers)){
   for(const [sample,at,level,rate,side] of layers)away(sample,at,level,rate*pitch,side);
   return
  }
  switch(kind){
   case 'plane':away('wing',.203,.175,.88,1,-.47);away('wing',.45,.149,1.32,1,.44);break;
   case 'bird':
    away('buffet',.039,.204,1.21*pitch,-.91);
    if(!called)away('scatter',.077,.137,pitch);
    break;
   case 'pilot':away('sail',.044,.127,1.21,-1);away('yelp',.14,.191,1.16);break;
   case 'rescue':
    away('yelp',.095,.171,pitch*1.09,-.72);away('yelp',.17,.14,.77,.72);break;
   case 'guest':case 'parasol':case 'surfer':
    if(!called)away('yelp',.075,.171,pitch*(kind==='guest'?.94:1.09));
    if(kind==='parasol')away('sail',.09,.197,.94,-1);
    if(kind==='surfer'){away('deck',.06,.118,.83,-shoulder*pan);away('plunge',.594,.199,1.17)}
    break;
   case 'boat':away('hull',.048,.209,.72);away('tyre',.097,.108,1.46,-1);away('foam',.565,.223,1.32);break;
   case 'porpoise':away('eddy',.08,.161,1.34);away('plunge',.62,.206,1.2);break;
   case 'floats':away('rigging',.045,.127,1.31,.34*pan);away('paddle',.493,.177,1.27,-1);away('paddle',.567,.154,.97);break;
   case 'car':case 'engine':case 'pursuit':case 'bus':case 'kart':{
    const kart=kind==='kart',bus=kind==='bus',engine=kind==='engine';
    away('skid',.013,.147,kart?1.33:bus?.76:1);
    if(kart){away('wheels',.08,.143,1.31);away('tyre',.5,.151,.97);away('tyre',.768,.074,1.18)}
    else if(bus)for(let i=0;i<3;i++)away('hub',.08+.06*i,.144,1.32-.22*i,i===1?-.31*pan:1-i);
    else if(kind==='pursuit')away('metal',.107,.144,1.39,-1);
    else{
     away('metal',engine?.04:.06,.119,engine?.86:1.43,-.77);
     away('metal',engine?.11:.12,.098,engine?1.05:1.19,.74)
    }
    break
   }
   case 'stop':
    away('cloth',.07,.148,1.46,-.72);away('strut',.105,.147,.93,-.72);away('buffet',.22,.144,1.44);break;
   case 'fir':case 'snowFir':
    away('rigging',.045,.197,.69,-.61);
    away(kind==='fir'?'buffet':'powder',.14,.17,.78);away('deck',.35,.14,.61);break;
  }
 }
 // The fall already carries the ride, snow and bubbles. Let the
 // feathers or broken water line pass the listener without the Aura.
 function spray(q){
  if(!q)return;
  const wing=q.kind==='bird';
  if(!wing&&q.kind!=='fire'&&q.kind!=='well')return;
  const v=wing?voice('buffet',.293,1.25,-.36*q.side,.077):
   voice('foam',.277,.771,-.36*q.side,.09);
  v.side?.pan.setTargetAtTime(.59*q.side,v.at+.065,.112)
 }
 function update(){
  const t=line.roll,now=ctx.currentTime;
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
  gain.gain.setTargetAtTime(p.rush*1.346*a.scale*force,now,.029);
  source.playbackRate.setTargetAtTime(p.rate*(1.071-.177*u+.107*turn),now,.044);
  if(side)side.pan.setTargetAtTime(-a.dir*a.arc*turn*(a.whip?lobe:1),now,.029)
 }
 return {start,land,move,mount,wheelDown,deflect,spray,update,stop}
}
