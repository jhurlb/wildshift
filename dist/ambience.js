'use strict';
// Short, reusable mono recordings synthesized locally. Keep the noise
// generator separate from the course, particles and musical phrasing.
const fieldRate=16000;
const fieldLengths={rain:4.71,surf:6.37,leaves:4.53,reef:3.89,water:2.76,
 rail:2.4,road:2.18,launch:2.57,prop:2.19,fin:1.87,cycle:1.32,coping:.964,ice:2.7,whale:4.29,roar:2.12,fracture:4.09,
 impeller:2.83,coral:4.23,hull:3.79,wing:3.66,canopy:4.18,crowd:4.47,grit:2.81,
 thunder:6.41,sleet:3.73,torrent:5.123,
 bowWave:3.327,scour:3.563,talus:1.527,relay:.563,
 kart11:1.41,kart34:1.46,kart46:1.51,kart58:1.56,kart64:1.61,kart73:1.66,kart86:1.71,kart91:1.76,kart27:1.81,
 grandstand:4.67,skid:1.42,rotor:3.1416,
 hoist:2.347,vault:2.727,fumarole:3.187,plywood:1.971,
 motor:2.22,floe:4.95,breakers:7.41,railSpray:2.93,colony:6.53,...cityLengths};
function fieldSample(name,rate,seconds){
 const {sin,cos,abs,exp,sqrt,max,min,floor}=Math,TAU=Math.PI*2;
 const mix=(a,b,t)=>a+(b-a)*t;
 function step(a,b,x){const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
 const n=Math.round(seconds*rate),call=name==='whale'||name==='roar'||name==='fracture'||name==='talus'||name==='relay'||name.startsWith('streetWarn');
 const overlap=call?0:Math.round(rate*.128);
 const raw=new Float32Array(n+overlap);
 let seed=73117+n,far=0,close=0;
 function rand(){seed=Math.imul(seed,1664525)+1013904223|0;return seed/2147483648}
 // Subtract neighbouring filter bands to separate wash, spray and hiss.
 let bass=0,low=0,mid=0,high=0,phase=0;
 // Plate number selects a fixed motor. The columns control firing
 // frequency, second stroke, half order, rasp, pipe delay and chain mesh.
 const pipe=name.startsWith('kart')?{
  kart11:[101,.42,.134,.57,42,9], kart34:[141,.25,.111,.67,25,10],
  kart46:[119,.18,.141,.81,31,8], kart58:[89,.24,.173,.64,52,13],
  kart64:[132,.47,.159,.43,29,7], kart73:[112,.36,.118,.95,36,12],
  kart86:[149,.16,.121,.72,28,9], kart91:[97,.51,.116,.74,48,11],
  kart27:[111,.27,.154,.64,41,10]
 }[name]:null;
 const cycles=pipe?4*Math.round(pipe[0]*seconds/4):0;
 const throat=name==='roar'?[ [325,147,.561],[728,213,1.216],[1322,248,1.264],[2196,416,.91] ].map(
  ([frequency,width,gain])=>({frequency,gain,r:exp(-Math.PI*width/rate),a:0,b:0})):null;
 if(name.startsWith('street'))citySample(name,rate,raw);
 else for(let i=0;i<raw.length;i++){
  const t=i/rate,x=rand();
  bass+=.014*(x-bass);low+=.074*(x-low);mid+=.29*(x-mid);high+=.69*(x-high);
  const rumble=low-bass,foam=mid-low,hiss=high-mid;
  let y;
  switch(name){
   case 'thunder':{
    // Two distant, uneven low bands and staggered reflections from
    // the valley. The harder edge dies out long before the pressure.
    far+=.0087*(bass-far);close+=.044*(low-close);
    const crack=step(.091,.157,t)*step(.82,.22,t)+.44*step(1.31,1.46,t)*step(2.07,1.57,t);
    const roll=.78+.14*cos(3.79*t+1.26*sin(2.39*t))+.13*sin(17*t+.77*sin(5.8*t));
    y=(bass-far)*1.96*roll+(close-bass)*(.68*roll+.53*crack)+crack*(.19*rumble+.032*foam);
    y+=.281*(raw[i-2951]||0)+.217*(raw[i-5797]||0)+.167*(raw[i-9278]||0);
    break
   }
   case 'sleet':
    y=(.41*rumble+.14*foam+.062*hiss)*(.76+.19*cos(8.57*t)+.137*sin(t*18));break;
   case 'torrent':{
    // Deep roar on the rock face, fine turbulence at the lip, two
    // irregular echoes reflected from the walls of the basin.
    far+=.0091*(bass-far);close+=.061*(low-close);
    const eddy=.79+.104*cos(3.93*t)+.104*sin(9.71*t+.87*sin(t*3.2));
    y=(1.141*(bass-far)+.837*(close-bass)+.41*rumble)*eddy
      +(.281*foam+.113*hiss)*(.79+.21*sin(13.7*t+8.31*low));
    y+=.234*(raw[i-1607]||0)+.17*(raw[i-3351]||0);
    break
   }
   case 'bowWave':{
    // Water separates from a hull in sheets. Irregular packets of
    // spray break up over the lower pressure pulse at the chine.
    const surge=.55+.219*sin(12.7*t+1.47*sin(4*t))+.19*cos(19.3*t);
    const spray=.77+.15*cos(64*t+1.13*sin(23*t))+.09*sin(119*t);
    const bow=1.28*bass+rumble*(.43+.72*surge);
    y=bow+spray*(.411+.51*surge)*(foam+.49*hiss);
    y+=.231*(raw[i-476]||0)+.176*(raw[i-951]||0);break
   }
   case 'scour':{
    // A crosswind tensions the sail, lifting a lighter ribbon of
    // grains off the salt. Slow pressure changes lead the whistle.
    far+=.022*(low-far);
    const gust=.49+.338*sin(2.08*t+.68*sin(4.71*t))+.124*cos(12.33*t);
    phase+=TAU*(266+134*gust+74*bass+27*low)/rate;
    y=(2.68*far+.79*rumble)*(.48+.53*gust)
     +gust*(.109*sin(phase)+.019*sin(phase*2.034)+.232*foam+.122*hiss);
    y+=.147*(raw[i-631]||0);break
   }
   case 'relay':{
    // A short buzz breaks into sputtering contact, then the line
    // drops away and a single mechanical clack returns from the wall.
    const live=step(0,.007,t)*step(.193,.031,t);
    const spark=(.5+.5*sin(t*TAU*94+2.4*sin(253*t)+3*low))**3;
    const coil=TAU*(131-56*t)*t;
    const pop=step(.102,.108,t)*exp(-max(0,t-.108)*17);
    const off=step(.026,.113,t)*step(.523,.157,t);
    phase+=TAU*(148+252*exp(-6.73*t))/rate;
    y=live*(.231*sin(coil)+.106*sin(3*coil)+(.144+.774*spark)*(foam+.88*hiss))
      +off*(.083*sin(phase)+.041*sin(phase*2.053)+.141*rumble)
      +pop*(.344*sin(691*t)+.19*sin(1812*t)+1.12*rumble+.47*foam);
    y+=.214*(raw[i-907]||0)+.108*(raw[i-1601]||0);
    y=Math.tanh(2.49*y)*step(.559,.411,t);break
   }
   case 'talus':{
    const fall=step(0,.227,t)*step(1.493,.549,t);
    y=fall*(3.14*bass+.72*rumble+.168*foam);break
   }
   case 'rain':
    y=(.61*foam+.28*hiss+.78*rumble+.3*bass)*(.9+.07*sin(t*4.13)+.06*sin(t*8.12));break;
   case 'surf':{
    const swell=.5-.5*cos(2.16*t+.48*sin(1.82*t));
    y=rumble*(1.23+swell)+foam*(.18+.66*swell*swell)+.19*hiss*swell;break
   }
   case 'breakers':{
    // Two unequal sets. Low pressure precedes the lip, white noise
    // peaks as it folds, and a softer band drains back down the face.
    const u=t<3.19?t/3.19:(t-3.19)/(seconds-3.19);
    const front=step(.014,.19,u)*step(.69,.203,u);
    const lip=step(.171,.227,u)*step(.51,.228,u);
    const recede=step(.21,.42,u)*step(.988,.627,u);
    const foamLine=.83+.119*sin(17*t+.33*sin(11*t))+.079*sin(29*t);
    y=(1.26+1.36*front)*bass+(.68+.93*front+.46*recede)*rumble+
      foamLine*((.169+.713*lip+.37*recede)*foam+(.031+.31*lip+.22*recede)*hiss);
    y+=.287*(raw[i-764]||0)+.138*(raw[i-1187]||0);break
   }
   case 'railSpray':{
    // A loaded fin sends uneven jets past the hard edge of the board.
    const flutter=.82+.13*sin(49*t+sin(6.83*t))+.068*sin(181*t);
    y=.713*rumble+flutter*(.66*foam+.31*hiss)+.46*bass;break
   }
   case 'colony':{
    // Distant shorebirds stay over the banks. Their softer falling
    // phrases leave the sharper, approaching gull easy to distinguish.
    const b=t<2.74?t:t<4.58?t-2.74:t-4.58;
    const rise=step(.12,.226,b),song=rise*step(.96,.28,b);
    const f=(t<2.74?1.25:t<4.58?.81:1)*(694+223*rise-324*step(.19,.89,b));
    phase+=TAU*(f+31*sin(t*51)+62*low)/rate;
    y=.19*rumble+.081*foam+song*(.54*sin(phase)+.21*sin(2.03*phase)+.48*low);
    y+=.296*(raw[i-3623]||0);break
   }
   case 'leaves':
    y=rumble+(.33*foam+.18*hiss)*(.76+.37*sin(t*3.84)+.19*cos(t*8.17)+.1*sin(t*16.3));break;
   case 'water':y=(.59+.28*sin(13*t)+.17*cos(t*7.1))*(1.37*rumble+.74*foam+.25*hiss);break;
   case 'reef':y=2.11*bass+.68*rumble;break;
   case 'impeller':{
    // Uneven blade pressure modulates the wake and the winding harmonics.
    phase+=TAU*64*(1+.006*sin(8*t)+.014*bass)/rate;
    const blades=sin(3*phase+.22*sin(phase));
    y=.172*sin(phase)+.157*blades+.075*sin(6*phase)+.041*sin(9*phase+.37)
      +(.83+.23*blades)*(1.53*rumble+.61*foam+.11*hiss);break
   }
   case 'kart11':case 'kart34':case 'kart46':case 'kart58':
   case 'kart64':case 'kart73':case 'kart86':case 'kart91':case 'kart27':{
    // A short exhaust pulse followed by a weaker return, an uneven
    // alternation of strokes, and turbulent air escaping the pipe.
    const q=TAU*cycles*i/n+.152*sin(t*14)+.053*sin(t*41)+.64*bass+.39*rumble;
    const pulse=step(.41,.998,cos(q))+pipe[1]*step(.38,.997,cos(q+3.03));
    const valve=pulse-.22*(1+pipe[1]);
    const pop=.31*sin(q)+.24*sin(2*q+.39)+valve+.17*sin(3*q+1.41);
    y=.342*Math.tanh(1.41*pop)+.67*pipe[2]*sin(.5*q+.39);
    y+=.16*sin(4*q+.72)*pulse+.069*sin(7*q+.41);
    y+=pipe[3]*(rumble+(.32+1.07*pulse)*foam+.31*pulse*hiss);
    y+=.033*sin(pipe[5]*q+.47*sin(19*t))+.31*(raw[i-pipe[4]]||0);break
   }
   case 'skid':{
    phase+=TAU*(1020+83*sin(29*t)+52*cos(76*t)+164*rumble)/rate;
    y=(.79*foam+.24*hiss+.68*rumble+.126*sin(phase)+.052*sin(1.82*phase))*(.76+.24*sin(197*t));break
   }
   case 'motor':{
    phase+=TAU*82*(1+.014*sin(9*t)+.023*rumble+.038*bass)/rate;
    const charge=sin(phase)+.66*sin(2*phase)+.48*sin(3*phase+.57)+.36*sin(5*phase)+.16*sin(8*phase);
    const pulse=(.68+.32*sin(phase))*(.9+.1*sin(phase*.5));
    y=.43*Math.tanh(1.7*charge)*pulse+.14*sin(phase*.5)+pulse*(1.38*rumble+.42*foam)+.52*bass;break
   }
   case 'coral':y=.21*rumble+.113*foam+.022*hiss;break;
   case 'grit':y=.43*rumble+.23*foam+.13*hiss;break;
   case 'hull':{
    const strain=(.5+.5*sin(4.7*t+1.47*sin(1.65*t)))**3;
    phase+=TAU*(101+25*strain+2.3*sin(t*39)+14*low)/rate;
    const strainPulse=max(0,sin(t*51+4*sin(t*6.3)+3.34*strain+2.1*bass))**3;
    y=.69*rumble+.064*foam+.82*bass+(.04*sin(phase)+.038*sin(2.65*phase))*strain+
      strainPulse*strain*(.21*sin(3.14*phase)+.12*sin(7.16*phase)+.25*foam);break
   }
   case 'wing':{
    const flap=sin(t*51+2*sin(t*13)+sin(t*4));
    const pulse=(.42+.58*sin(t*6+.75*cos(t*5.1)))**2;
    y=2.27*bass+rumble*(1.13+.42*flap)+(.39*foam+.11*hiss)*pulse+.09*flap*pulse;break
   }
   case 'canopy':{
    const chorus=.51+.49*sin(t*5.4+1.07*sin(t*3.5));
    phase+=TAU*(3160+53*chorus+39*sin(t*91)+167*low)/rate;
    y=1.27*rumble+.44*foam+.12*hiss+.084*chorus*(.42+.58*sin(t*141))*sin(phase);break
   }
   case 'grandstand':case 'crowd':{
    // Crowd energy sits around two broad formants. No individual words.
    const swell=.78+.16*cos(t*4.03+.91*sin(t*2.5))+.061*sin(t*11);
    phase+=TAU*(332+29*sin(t*5.8+sin(7*t)))/rate;
    y=swell*(.75*rumble+.28*foam+.048*hiss+.91*sin(phase)*low+.67*sin(phase*2.7)*bass);
    y+=.24*(raw[i-817]||0)+.32*(raw[i-1641]||0);break
   }
   case 'floe':{
    // Flexing ice carries distant pitched fractures below the skate noise.
    const u=t/seconds;
    phase+=TAU*(172+103*exp(-3.5*u)+3.5*sin(6*t)+.58*bass)/rate;
    y=.79*rumble+.22*foam+1.37*bass+
      step(.04,.18,u)*step(.76,.29,u)*(.27*sin(phase)+.15*sin(1.98*phase)+.12*sin(3.07*phase));break
   }
   case 'hoist':{
    // Gear train under load. Uneven links excite the short return
    // from the steel enclosure more strongly than the drive motor.
    phase+=TAU*(9.86+.46*sin(7*t)+.63*low)/rate;
    const chain=(.5+.5*cos(phase+.27*sin(2.61*phase)))**9;
    y=.64*rumble+.38*bass+.086*sin(phase*8.23)+.031*sin(phase*30.7)
      +(.084+.53*chain)*foam+chain*(.089*sin(phase*47.3)+.081*hiss);
    y+=.274*(raw[i-263]||0)+.221*(raw[i-479]||0);break
   }
   case 'vault':{
    // Two wind-excited cavities with a diffuse, delayed return.
    far+=.027*(low-far);close+=.105*(mid-close);
    const gust=.78+.14*cos(4.71*t)+.114*sin(11.74*t+sin(5.3*t));
    y=gust*(1.24*(far-bass)+.64*(close-far)+.47*rumble+.14*foam
      +.47*low*sin(1033*t+.7*cos(8*t))+.24*low*cos(2133*t));
    y+=.341*(raw[i-641]||0)+.228*(raw[i-1463]||0);break
   }
   case 'fumarole':{
    // Low turbulent gas with small sputters of scoria above it.
    far+=.008*(bass-far);close+=.051*(low-close);
    const burst=(.5+.5*sin(23.57*t+3.62*cos(9.83*t)+.18*sin(66*t)))**4;
    y=(1.41*(bass-far)+.82*(close-bass)+.73*rumble)*(.88+.19*sin(8.31*t))
      +.089*foam+burst*(.56*rumble+.314*foam+.213*hiss);
    y+=.44*(raw[i-1207]||0)+.19*(raw[i-2433]||0);break
   }
   case 'plywood':{
    // Two axles crossing a seam on the curved wall of the bowl.
    phase+=TAU*(5.42+.86*sin(6.491*t)+.33*low)/rate;
    const tap=(.5+.5*cos(phase))**18+.68*(.5+.5*cos(phase-1.449))**19;
    y=(.65+.42*tap)*rumble+.411*foam+.131*hiss+.26*tap*sin(1114*t+2.21*low);
    y+=.341*(raw[i-101]||0)+.216*(raw[i-283]||0);break
   }
   case 'fin':y=(.67+.28*cos(t*11.31))*(2.38*rumble+.2*foam);break;
   case 'ice':y=(foam+.66*hiss)*(.57+.23*cos(37*t)+.19*sin(t*14))+.24*rumble;break;
   case 'coping':{
    // The edge catches at uneven intervals. Two short reflections
    // carry that texture along the hollow rail.
    const chatter=sin(152*t+sin(33*t)+.27*sin(97*t));
    const rasp=.72+.24*chatter+.13*cos(597*t+1.1*chatter);
    y=rasp*(.39*foam+.18*hiss+.44*rumble)+.29*low;
    y+=.436*(raw[i-31]||0)-.183*(raw[i-13]||0);
    break
   }
   case 'cycle':y=.17*foam+.31*rumble;break;
   case 'rail':
    phase+=TAU*(81.7+.74*sin(7*t)+1.84*bass)/rate;
    y=2.32*bass+1.4*rumble+.61*foam+.127*hiss+
      .081*sin(phase*2)+.048*sin(phase*5.106)+.026*sin(phase*12.84);break;
   case 'rotor':{
    // Three blades at 24 radians per second. One blade loads a little
    // harder on every turn. A second, much shorter beat is the tail.
    const turn=24*t,pass=turn*3+.091*sin(4*t),load=.81+.156*cos(turn);
    const chop=(.5+.5*cos(pass))**6,tail=(.5+.5*cos(78*t))**4;
    const beat=load*chop;
    const slap=beat*(.36*sin(5*pass)+.29*sin(9*pass)+.128*sin(13*pass));
    const wash=(.19+beat)*(2.42*rumble+.611*foam+.121*hiss)+(.19+.73*tail)*bass;
    phase+=TAU*(688+5.34*sin(2*t)+7*sin(6*t)+63*bass)/rate;
    y=wash+slap+.047*sin(phase)+.019*sin(phase*2.317)+tail*(.17*foam+.09*sin(624*t));
    y+=.221*(raw[i-623]||0)+.163*(raw[i-1756]||0);break
   }
   case 'launch':case 'road':case 'prop':{
    const boat=name==='launch',plane=name==='prop';
    phase+=TAU*(boat?43:plane?52:64)*(1+.016*sin(t*5.11)+.021*low)/rate;
    const pulse=.64+.36*cos(phase*(plane?3:2));
    const motor=sin(phase)+.83*sin(2*phase)+.47*sin(3*phase+.32)+.26*sin(5*phase)+.14*sin(8*phase+.73);
    const churn=boat?pulse*(1.46*rumble+.65*foam):plane?pulse*(.87*rumble+.77*foam):.76*rumble+.54*foam+.21*hiss;
    y=.35*Math.tanh(.85*motor)+churn+.71*bass;break
   }
   case 'roar':{
    // Rough, irregular pulses and a noisy false fold excite four bands.
    // The open vowel peaks at the same instant as the visible jaw.
    const jaw=step(.004,.344,t)*step(1.275,.752,t);
    const thrust=step(.002,.156,t)*step(1.317,.648,t);
    const pitch=51+88*step(.008,.252,t)-72*step(.261,.963,t)+
                8*sin(22*t)+4*sin(51*t)+126*bass+18*low;
    phase+=TAU*pitch/rate;
    const growl=sin(.479*phase+.49*sin(.079*phase));
    const glottis=max(0,sin(phase+.658*growl+.291*sin(.376*phase)))**8-.137;
    const rasp=glottis*(.965+.531*growl)+foam*(.623+.47*growl)+.376*rumble+.16*x;
    let body=.183*sin(phase)+.195*growl+.092*foam;
    for(const b of throat){
     const a=TAU*b.frequency*(.667+.43*jaw+.034*sin(14*t)+.077*low)/rate;
     const v=rasp*(1-b.r)+2*b.r*cos(a)*b.a-b.r*b.r*b.b;
     b.b=b.a;b.a=v;
     body+=v*b.gain
    }
    y=thrust*(.58+.34*jaw+.051*sin(t*47)+.127*sin(t*22)+.073*sin(t*9)+.124*growl)*Math.tanh(1.18*body+1.27*rumble);
    y+=.297*(raw[i-2161]||0)+.163*(raw[i-4961]||0);break
   }
   case 'fracture':{
    const fall=step(.026,.689,t)*step(4.046,2.041,t);
    const white=step(.67,1.957,t)*step(3.879,2.21,t);
    const uneven=1+.119*sin(t*9.17+.81*cos(t*4.7))+.068*sin(t*21.61);
    const body=4.47*bass+.975*rumble+.102*foam;
    const powder=(.314*foam+.141*hiss+.32*rumble)*(.78+.248*cos(13*t));
    const strain=step(0,.061,t)*step(.654,.209,t);
    phase+=TAU*(341-165*step(0,.445,t)+374*low+610*bass)/rate;
    const creak=.201*sin(phase)+.136*sin(1.903*phase)+.079*sin(3.213*phase);
    y=(fall*body+white*powder)*uneven+strain*(creak+.175*foam+.67*rumble);break
   }
   case 'whale':{
    // A descending moan with an airy upper partial and a quieter reply.
    const a=step(.03,.65,t)*step(2.69,1.54,t),b=step(2.18,2.72,t)*step(4.18,3.16,t);
    const pitch=108+49*step(0,.76,t)-78*step(.72,2.32,t)+115*step(2.17,3.37,t)-43*step(3.12,4.13,t);
    phase+=TAU*(pitch+1.73*sin(10*t)+.59*sin(17*t)+bass)/rate;
    const overtone=sin(phase*2+.6*sin(3*t))+.37*sin(phase*3)+.22*sin(phase*4);
    y=(a+.72*b)*(.47*sin(phase)+(.45+.21*sin(3.1*t))*overtone+.19*rumble)+
      .24*(raw[i-2881]||0)+.13*(raw[i-5089]||0);
    y*=step((n-1)/rate,3.89,t);break
   }
  }
  raw[i]=y
 }
 if(name==='talus'){
  // Slabs strike the cutting in a cluster. The first hits are deep,
  // then lighter gravel rolls down and rattles the fence.
  for(let j=0;j<68;j++){
   const heavy=j<4,a=.5+.5*rand();
   const at=heavy?[.212,.291,.538,.591][j]:.114+1.172*a;
   const hz=heavy?72+29*rand():529+354*rand(),life=heavy?.174:.026;
   let p=0;
   for(let i=0,k=floor(at*rate);i<life*rate*5&&k<n;i++,k++){
    const u=i/rate,h=exp(-u/life);
    p+=TAU*hz*(.71+.56*h)/rate;
    const strike=.3*sin(p)+.16*sin(1.61*p)+.07*sin(3.38*p)+.72*rand()*h*h*h;
    raw[k]+=step(0,.0031,u)*h*(heavy?1.169-.111*j:.292)*strike
   }
  }
  for(let i=0;i<n;i++){
   const reflected=.29*(raw[i-1401]||0)+.157*(raw[i-2820]||0);
   raw[i]=Math.tanh(1.27*(raw[i]+reflected))*step(n-1,n-.34*rate,i)
  }
 }
 // Dispersed shell snaps and gravel impacts excite different resonances.
 if(name==='coral'||name==='grit'){
  const shell=name==='coral';
  for(let k=0;k<seconds*(shell?68:117);k++){
   const start=floor((1+rand())*.5*raw.length),hz=(shell?2510:1180)*(1+.62*rand());
   const amp=(shell?.26:.41)*(1+.61*rand()),life=(shell?.0034:.0058)*(1+.54*rand());
   for(let j=0;j<life*rate*4&&start+j<raw.length;j++){
    const u=j/rate/life;
    raw[start+j]+=step(0,.13,u)*amp*exp(-u)*(.92*rand()+(shell?.46:.18)*sin(TAU*hz*j/rate))
   }
  }
 }
 // The aerated surface is made of short-lived droplets, not the much
 // longer ringing bubbles that travel beneath it. Scatter tiny impacts
 // in groups so each cut has a different texture.
 if(name==='breakers'||name==='railSpray'||name==='sleet'){
  const spray=name==='railSpray',ice=name==='sleet';
  for(let j=0;j<seconds*(ice?137:spray?186:91);j++){
   const start=floor((rand()+1)*.5*raw.length);
   const life=(ice?.0026:spray?.005:.009)*(1+.69*rand());
   const amp=(ice?.219:spray?.317:.214)*(.58+.58*rand());
   let low=0;
   for(let k=0;k<life*rate*4&&start+k<raw.length;k++){
    const x=rand(),u=k/(life*rate);
    low+=.317*(x-low);
    raw[start+k]+=amp*step(0,.097,u)*exp(-u)*(x-.68*low)
   }
  }
 }
 if(name==='grandstand'){
  // Different vowel pitches, breaths and handclaps overlap in each
  // stand. Offsets and pitch vary between the two sides of the road.
  for(let j=0;j<71;j++){
   const at=floor((.5+.5*rand())*raw.length),span=floor((.57+.32*rand())*rate);
   const f=258+92*rand(),lift=79+44*rand(),gain=.027+.013*rand();
   let p=0;
   for(let i=0;i<span&&at+i<raw.length;i++){
    const u=i/span,a=step(0,.23,u)*step(1,.49,u);
    p+=TAU*(f+lift*a+11*sin(17*u)+8*rand())/rate;
    raw[at+i]+=gain*a*(sin(p)+.67*sin(2*p)+.42*sin(3*p)+.18*sin(4*p))
   }
  }
  for(let j=0;j<219;j++){
   const at=floor((.5+.5*rand())*raw.length);
   for(let i=0;i<.044*rate&&at+i<raw.length;i++)raw[at+i]+=.28*rand()*exp(-i*126/rate)
  }
 }
 // Individual close drops and trapped bubbles ride over the diffuse bed.
 if(['rain','reef','fin','water'].includes(name)){
  const rain=name==='rain',water=name==='water';
  const count=(rain?61:water?26:name==='reef'?19:11)*seconds;
  for(let k=0;k<count;k++){
   const start=floor((1+rand())*.5*raw.length),hz=(rain?1060:water?640:370)*(1+.64*rand());
   const amp=(rain?.44:water?.45:name==='reef'?.164:.22)*(1+.68*rand());
   const life=(rain?.012:.032)*(1+.51*rand());
   for(let j=0;j<rate*life*4&&start+j<raw.length;j++){
    const t=j/rate,v=t/life;
    const tone=sin(TAU*hz*t*(1+(rain?-.057:.14)*v));
    raw[start+j]+=amp*step(0,.12,v)*exp(-v)*(rain?.78*rand()+.56*tone:tone+.21*rand())
   }
  }
 }
 if(name==='bowWave'){
  // A scattering of beads breaks up the close spray. Keep the longer
  // bubble pitches underwater, where they are cues for the vents.
  for(let i=0;i<155;i++){
   const start=floor((1+rand())*.5*raw.length),hz=905+568*rand(),life=.016+.008*rand();
   const weight=.106+.06*rand();
   for(let j=0;j<rate*life*4&&j+start<raw.length;j++){
    const t=j/rate,x=t/life;
    raw[start+j]+=weight*step(0,.19,x)*exp(-x)*(sin(TAU*hz*t*(1-.17*x))+.62*rand())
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
 // A brittle crown tears first. Denser blocks break free over the rumble
 // and the hollow reports reflect off the opposite wall.
 if(name==='fracture'){
  for(let j=0;j<103;j++){
   const split=j<4,place=.5+.5*rand();
   const at=split?[.093,.409,1.26,2.156][j]:j<44?.069+.622*place*place:.396+2.823*place;
   let off=floor(at*rate),p=0,r=0;
   const hz=(split?103:711)*(1+.61*rand()),life=split?.147:.019;
   const strength=split?[.887,.47,.42,.31][j]:(j<44?.176:.135)*(1+.67*rand());
   for(let i=0;i<rate*life*6&&off<n;i++,off++){
    const t=i/rate,u=t/life;
    const sharp=exp(-u*4),tap=rand();
    r+=.148*(tap-r);p+=TAU*hz*(.59+sharp*.851)/rate;
    const core=sin(p)+.47*sin(p*2.413)+.38*sin(p*4.19);
    raw[off]+=strength*step(0,split?.008:.0013,t)*exp(-u)*(.277*core+1.14*r+(split?.433:1.96)*sharp*tap)
   }
  }
  for(let i=0;i<n;i++){
   const echoes=.298*(raw[i-2171]||0)-.173*(raw[i-5636]||0);
   raw[i]=Math.tanh(1.221*(raw[i]+echoes))
  }
 }
 if(name==='roar'||name==='fracture'){
  let slow=0;
  for(let i=0;i<n;i++){
   slow+=.01*(raw[i]-slow);
   raw[i]=(raw[i]-slow)*step(n-1,n-.411*rate,i)
  }
 }
 // Blend the tail through the start so the wrap is a continuous waveform.
 const samples=raw.subarray(0,n);
 for(let i=0;i<overlap;i++){
  const a=step(0,overlap,i);
  samples[i]=mix(raw[n+i],raw[i],a)/(pipe?1:sqrt(a*a+(1-a)*(1-a)))
 }
 if(name==='torrent'){
  // The mist absorbs the hard edge of the upper band. Prime the
  // filter from the tail so each pass through the loop is identical.
  let air=0;
  for(let i=-64;i<n;i++){
   air+=.492*(samples[i<0?n+i:i]-air);
   if(i>=0)samples[i]=air
  }
 }
 // Round off the brief metal transients before matching overall levels.
 if(pipe){
  let dc=0;
  for(let i=0;i<n;i++)dc+=samples[i]/n;
  for(let i=0;i<n;i++)samples[i]-=dc
 }
 if(name==='rail'||name==='coral'||name==='grit'){
  const drive=name==='rail'?.83:1.86;
  for(let i=0;i<n;i++)samples[i]=Math.tanh(samples[i]*drive)
 }
 let sum=0,peak=0;
 for(let i=0;i<n;i++){sum+=samples[i]*samples[i];peak=max(peak,abs(samples[i]))}
 const scale=min(.86/peak,.15/sqrt(sum/n));
 for(let i=0;i<n;i++)samples[i]*=scale;
 return samples
}

// Work ahead while the title scene is open. The worker needs neither
// audio permission nor a network request, even on a local file URL.
const fieldBank=new Map();
const fieldWarning=name=>name==='roar'||name==='fracture'||name.startsWith('streetWarn');
function audioJobs(recorded=recordings.enabled){
 // The opening coin, train and first wipeout can be reached while
 // longer loops are still baking. Any missing cue would be made
 // synchronously at contact, so finish the short reactions first.
 const opening=['coin0','horn0','fall0','moveaura','movecarriage','movebrake','movebuck','movewheels','fall10'];
 const clips=Object.keys(cueSpecs).filter(k=>!opening.includes(k));
 const short=clips.filter(k=>!k.startsWith('drive')&&!k.startsWith('fall'));
 // Put warnings first, followed by impacts and pickups. Keep the
 // sequencer first if the recorded songs cannot play.
 const priority=k=>warningLengths[k]?2:(k.startsWith('move')||k.startsWith('coin'))?1:0;
 if(recorded)short.sort((a,b)=>priority(b)-priority(a));
 const fields=Object.keys(fieldLengths);
 const clipJob=k=>[k,...cueSpecs[k]],fieldJob=k=>[k,fieldRate,fieldLengths[k]];
 // Short calls must be available before a fast approach. Otherwise
 // the source could finish before the ambient bed even starts.
 return [
  ...opening.map(clipJob),
  ...fields.filter(fieldWarning).sort((a,b)=>fieldLengths[a]-fieldLengths[b]).map(fieldJob),
  ...short.map(clipJob),
  ...clips.filter(k=>k.startsWith('fall')).map(clipJob),
  ...fields.filter(k=>!fieldWarning(k)).map(fieldJob),
  ...clips.filter(k=>k.startsWith('drive')).map(clipJob)
 ];
}
// On multi-core machines the movement and crash samples can run
// alongside the warning calls, then finish the longer Boost sounds.
function audioQueues(jobs,parallel){
 if(!parallel)return [jobs];
 const calls=[],motion=[];
 for(const job of jobs){
  const k=job[0];
  if(k.startsWith('move')||k.startsWith('fall')||k.startsWith('drive'))motion.push(job);
  else calls.push(job)
 }
 return [calls,motion]
}
function prepareAmbience(){
 if(!window.AudioContext&&!window.webkitAudioContext)return;
 recordings.prepare();
 const jobs=audioJobs();
 function store(key,rate,data){
  const bank=rate===fieldRate?fieldBank:cueBank;
  if(!bank.has(key))bank.set(key,data)
 }
 function bake(jobs){
  // An offline page can disallow blob workers. Yield between clips when
  // the browser has an idle scheduler, and keep a synchronous fallback.
  let i=0;
  function next(){
   do{
    const [key,rate,len]=jobs[i++],field=rate===fieldRate;
    if(!(field?fieldBank:cueBank).has(key))store(key,rate,(field?fieldSample:cueSample)(key,rate,len));
    if(i<jobs.length&&window.requestIdleCallback){
     window.requestIdleCallback(next,{timeout:160});return
    }
   }while(i<jobs.length)
  }
  next()
 }
 if(!window.Worker){bake(jobs);return}
 const code='const scoreLengths='+JSON.stringify(scoreLengths)+',kartSpits='+JSON.stringify(kartSpits)+';\n'+synthSample.toString()+'\n'+fallSample.toString()+'\n'+trickSample.toString()+'\n'+driveSample.toString()+'\n'+cueSample.toString()+'\n'+citySample.toString()+'\n'+fieldSample.toString()+'\n'+
  'onmessage=({data:[jobs,fieldRate]})=>{'+
   'for(const [key,rate,len] of jobs){'+
    'const pcm=(rate===fieldRate?fieldSample:cueSample)(key,rate,len);'+
    'postMessage([key,rate,pcm],[pcm.buffer])'+
   '}postMessage(null)}';
 function launch(queue){
  let url,worker;
  function done(){
   if(worker)worker.terminate();
   if(url)URL.revokeObjectURL(url)
  }
  function fallback(){
   done();bake(queue)
  }
  try{
   url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
   worker=new Worker(url);
   worker.onmessage=e=>e.data?store(...e.data):done();
   worker.onerror=fallback;
   worker.postMessage([queue,fieldRate])
  }catch{fallback()}
 }
 for(const queue of audioQueues(jobs,window.navigator?.hardwareConcurrency>=6))launch(queue)
}

// The game clock chooses what to hear. The audio clock smooths the
// controls between frames. Warnings have their own lane and range rules.
function createAmbience(ctx,output){
 const bus=ctx.createGain(),buffers=new Map(),live=new Map(),mixList=[];
 bus.gain.value=0;bus.connect(output);
 const calls=new Set();
 let grid=-10,green=-10,flag=-10,place=9;
 const foreground=q=>fieldWarning(q.name);
 function retire(v,now){
  v.gain.gain.setTargetAtTime(0,now,.026);
  v.source.stop(now+.18)
 }
 function stop(reset=false){
  if(reset)grid=green=flag=-10;
  const now=ctx.currentTime;
  for(const voice of live.values())retire(voice,now);
  live.clear();calls.clear();bus.gain.setTargetAtTime(0,now,.018)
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
  // Give the foreground its own headroom so the environment's
  // eight-source limiter cannot bury the roar in the wind.
  const destination=foreground(q)?output:bus;
  source.buffer=buffers.get(q.name);source.loop=q.name!=='whale'&&q.name!=='relay'&&q.name!=='talus'&&!foreground(q);
  source.playbackRate.value=q.rate;gain.gain.value=0;
  filter.type='lowpass';filter.frequency.value=q.cutoff;
  source.connect(filter);filter.connect(gain);
  if(pan){pan.pan.value=q.pan;gain.connect(pan);pan.connect(destination)}else gain.connect(destination);
  source.start(now,q.offset);
  const v={source,filter,gain,pan,rate:q.rate,cutoff:q.cutoff,bearing:q.pan};
  live.set(q.key,v);
  return v
 }
 function mixFrame(now){
  // Reserve the first voices for events. Normalise the remaining bed
  // only against itself, even in a pack or beneath the avalanche.
  if(mixList.length>8){
   for(const q of mixList)q.priority=foreground(q)?2:q.level*(live.has(q.key)?1.14:1)*(q.name==='whale'?1.85:1);
   mixList.sort((a,b)=>b.priority-a.priority);mixList.length=8
  }
  let power=0;
  for(const q of mixList){
   const v=live.get(q.key)||start(q,now);
   if(!v)continue;
   v.keep=true;
   if(!foreground(q))power+=q.level*q.level;
   // Avoid queueing identical filter and position commands every frame.
   if(v.rate!==q.rate)v.source.playbackRate.setTargetAtTime(v.rate=q.rate,now,.041);
   if(v.cutoff!==q.cutoff)v.filter.frequency.setTargetAtTime(v.cutoff=q.cutoff,now,.061);
   if(v.level!==q.level)v.gain.gain.setTargetAtTime(v.level=q.level,now,v.source.loop||q.name==='whale'?.048:.009);
   if(v.pan&&v.bearing!==q.pan)v.pan.pan.setTargetAtTime(v.bearing=q.pan,now,.035)
  }
  for(const [key,v] of live){
   if(!v.keep){retire(v,now);live.delete(key)}
   else v.keep=false
  }
  bus.gain.setTargetAtTime(min(1,.143/sqrt(power+.000001)),now,.32);
  mixList.length=0
 }
 function signal(type,n){
  if(type==='cityWarning')calls.add(n);
  else if(type==='gridGreen'){grid=section(D).track.circuit;green=elapsed;flag=-10}
  else{flag=elapsed;place=n||9}
 }
 function bend(s){return step(.001,.0083,abs(roadBend(s+6)))}
 function kartPass(h){
  const s=obstacleS(h),z=s-D;
  if(abs(z)>38)return;
  const x=actorX(h,s)-runner.x,d=sqrt(x*x+z*z+4.5),ahead=z/d;
  const pace=max(0,-closingSpeed(h,s));
  const shift=clamp(passDoppler(343,ahead,x/d,-pace),.78,1.24);
  const level=.092*step(38,9,d)/sqrt(1+.005*d*d)*(.78+.22*step(-1,.12,ahead));
  const name='kart'+kartTeams[h.variant].number;
  const turn=bend(s),rev=.62+.64*clamp(pace/39)-.12*turn+.023*sin(11*time+h.variant);
  add(h,name,level,.96*x/sqrt(x*x+2.37+.048*z*z),shift*rev,
    960+2880*step(38,3,d)*step(-1,.16,ahead),mod(h.s*.071,fieldLengths[name]))
 }
 function raceTrack(sec,surge){
  // At the next grid the previous lap's green is still in the past.
  // Let the new engine idle until its own green, including after a save.
  const t=(D-sec.track.circuit)/speed,finish=elapsed-flag;
  const age=t<0||grid!==sec.track.circuit||elapsed<green?t:elapsed-green;
  const launch=step(-.3,.17,age)*step(1.89,.29,age);
  const cheer=step(0,.12,finish)*step(2.61,.47,finish);
  const engage=step(-.52,.09,t)*step(0,.38,(sec.track.city-D)/speed);
  if(engage){
   // Flying start, a rapid pull through two gears and then brief
   // throttle lifts at each bend. Let the motor spin free off the deck.
   const r=runner.ride,turn=bend(D);
   const spool=.91+.47*step(0,.66,age)-.212*step(.66,.73,age)+.25*step(.74,1.33,age)
    -.174*step(1.33,1.41,age)+.116*step(1.42,2.43,age);
   const rev=spool*(.957+.022*sin(7*time)+.084*surge+.052*line.boost-.14*turn-.083*r.load+.124*(1-r.grip));
   add('kart27','kart27',(.083+.019*(1-turn)+.009*r.load)*engage,.091*r.bank,rev*trickRev(),1360+806*rev+612*r.load);
   add('skid','skid',(.007+.038*r.load)*r.grip*engage,-.6*r.bank,.84+.16*r.load,2670)
  }
  // Use the occupied bays on the same 10 m grid as the scenery. The
  // loudest bank is always local except for the two race-wide cheers.
  let left=0,right=0;
  const pit=line.forks.get(sec.track.circuit);
  for(let s=floor(D/10)*10-25;s<D+27;s+=10){
   if(s<sec.track.circuit||s>=sec.track.city||pit?.choice===1&&s>=pit.from&&s<pit.to)continue;
   const bay=section(s),near=step(27,5,abs(D-s));
   if(spectatorBay(bay,-1))left=max(left,near);
   if(spectatorBay(bay,1))right=max(right,near)
  }
  for(const a of signs){
   const stands=a<0?left:right;
   const level=.049*stands+.008*engage+.041*launch+(.059+.038*step(7,1,place))*cheer;
   add('stands'+a,'grandstand',level,a*.72,1+a*.064,1540+1630*stands+1840*cheer,1.37+.89*a)
  }
 }
 // Rolling stock is heard along its full length. An anchored boat or
 // parked train never produces a moving engine or wheel sound.
 function moving(h){
  if(h.hit)return;
  if(h.race)return kartPass(h);
  if(isCityScenario(h))return cityPass(h,add);
  if(!h.drive||h.s-D>58)return;
  let name,amp,rate=1;
  const wet=h.id===5;
  if(wet){
   name='fin';
   const stroke=cos((time+h.s)*[3,3.2,3.1][h.type]);
   amp=[.071,.089,.102][h.type]*(.61+.39*stroke*stroke);
   rate=[1.48,1.01,.67][h.type]*(1+.052*stroke)
  }else if(h.id===9){
   const cue=h.activity;
   if(cue==='paddler'){
    const arm=sin(strokePhase(h));
    name='surf';amp=.068*(.32+.68*arm*arm);rate=1.62
   }
   else if(cue==='porpoise'){name='water';amp=.114;rate=1.39}
   else return
  }else if(h.id===0&&!h.type){name='rail';amp=.111}
  else if(h.id===7&&!h.type){name='road';amp=h.bus?.096:.085;rate=h.bus?.71:1.18}
  else if(h.id===3&&!h.type){name='launch';amp=.099}
  else if(h.id===1&&h.type===2){name='prop';amp=.081}
  else return;
  const s=obstacleS(h),length=h.id===0||h.id===7?obstacleDepth(h):0;
  const z=s-D+clamp(D-s,0,length),x=h.l*LANE-runner.x;
  const d=sqrt(x*x+z*z+5),ahead=z/d,side=x/d;
  // Hear the fin displacement as the animal comes into view. The distinct
  // in-lane cue is still gated by the 18 m test in trafficTick.
  const v=closingSpeed(h,s),wave=wet?1480:343;
  const range=wet?clamp((speed+v)*.92,31,51):47;
  if(d>=range)return;
  const shift=clamp(passDoppler(wave,ahead,side,v),.79,1.23);
  const approach=wet?1:.68+.32*clamp(abs(v)/9);
  const level=amp*approach*step(range,range*.34,d)/sqrt(1+d*d*(wet?.006:.013));
  const shade=step(-1,.42,ahead)*step(range,4,d);
  const pitch=rate*shift*(.95+.014*(h.variant??3));
  const pan=wet?.87*x/sqrt(x*x+2.3+.013*z*z):.9*side;
  add(h,name,level,pan,pitch,wet?1080+1630*shade:1140+4140*shade,mod(h.s*.073,fieldLengths[name]))
 }
 function whale(key,age,pan,amp,rate){
  const offset=age*rate;
  if(offset>=0&&offset<fieldLengths.whale)add(key,'whale',amp,pan,rate,1450,offset)
 }
 // A helicopter is a world source, never a lane warning. Widen the
 // audible approach a little on late laps without pitching up the rotor.
 function rotor(x,z,winch=false){
  const reach=clamp(.96*speedAt(D),69,176);
  if(abs(z)>reach)return;
  const lateral=x-runner.x;
  const pan=.815*lateral/Math.hypot(lateral,6,.27*z);
  const strength=step(reach,7,abs(z)),rear=z/Math.hypot(z,lateral,6);
  add('rescue','rotor',strength*(winch?.126:.108),pan,1-.091*rear,
   (1270+2540*strength)*(1-.24*rear),mod(time,fieldLengths.rotor))
 }
 function landmarks(sec,f){
  const {id,index,track}=sec;
  if(!expedition){
   if(id===0||id===1){
    const side=runner.x/LANE;
    for(const a of signs){
     const station=D-track.cliff-(a<0?24:42);
     const reach=Math.hypot(station,18-a*side*4.1);
     const wash=step(107,12,reach)*(.982+.124*a*side);
     const bend=station/reach;
     add('drop'+a,'torrent',.129*wash,.7*a,.979+.026*a-.076*bend,1140+4170*wash,a<0?.413:2.87)
    }
   }
   const dive=(D-track.dive)/speedAt(track.dive);
   // The last whale sounds at the cut. Its quieter reply travels
   // with the diver below the surface.
   whale('dive',dive+1.74,.57,.131,.86);
   add('splash','water',.113*step(-.73,.05,dive)*step(1.4,.32,dive),.56,.88,3600-2220*skyState.submerged);
   const rise=track.bore??track.beach;
   const crest=(D-rise)/speedAt(rise);
   const shore=(D-track.beach)/speedAt(track.beach);
   if(track.bore){
    const launch=step(-1.21,-.19,crest)*step(1.01,.186,crest);
    add('surface','breakers',.112*launch,.47,1.12,4700-3560*skyState.submerged,.71)
   }
   add('break','water',.105*step(-1.18,-.36,shore)*step(.75,.04,shore),-.49,1.14,4500-2860*skyState.submerged);
   const falls=abs((D-track.lake)/speedAt(track.lake));
   add('cascade','surf',.085*step(1.41,.13,falls),-.21,1.53);
   if(id===5){
    // The bubble vents and the fish schools on the two sides of the
    // arches drift past at different intervals.
    const first=track.dive+94,vent=first+43*Math.round((D-first)/43);
    if(vent>=first&&vent<rise-38&&(typeof gardenSpan!=='function'||!gardenSpan(section(vent)))){
     const side=(vent-first)%86===0?-1:1;
     add('vent','water',.057*step(20,2,abs(D-vent)),side*.86,.79+.05*side,1770,mod(vent*.045,fieldLengths.water))
    }
    const middle=(track.dive+rise)*.5;
    whale('deep',(D-middle)/speedAt(middle),-.67,.126,.81);
    const school=track.dive+48+62*Math.round((D-track.dive-48)/62);
    if(school>=track.dive+48&&school<rise-48&&height(track.dive-5)-height(school)>=6.55&&(typeof reefSchoolClear!=='function'||reefSchoolClear(school))){
     const x=((school-track.dive)%124===48?2:-2)+2.55*sin(time*.7+school);
     add('shoal','fin',.064*step(24,1,abs(D-school)),clamp((x-runner.x)*.17,-.84,.84),1.71,2300,mod(school*.37,fieldLengths.fin))
    }
   }
   if(id===1){
    // Tire noise travels across the bridge deck overhead. The traffic
    // is separated from the flight path and never gives a warning.
    const bridge=sec.u<(flightBridges[0]+flightBridges[1])*.5?flightBridges[0]:flightBridges[1];
    const t=(sec.u-bridge)/speed;
    add('overpass','road',.104*step(1.64,.09,abs(t)),.68*clamp(t,-1,1),.97-.091*t,1790);
    const u=valleyStation(3,sec.len);
    if(abs(sec.u-u)<178&&valleyEncounter(u,sec.len)===4){
     const [x,,z]=rescuePosition();
     rotor(x,sec.u-u+z)
    }
   }
   if(id===4){
    const t=(sec.u-175)/speed;
    add('market','crowd',.065*step(2.24,.29,abs(t)),.56,.86,1830);
    add('wheel','hull',.032*step(1.82,.36,abs(t)),.69,.73,1110,1.26)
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
  if(f?.yeti||f?.slides){
   // Keep the calls and cracks aligned with their world positions,
   // even after a pause, seek, or a change in boost speed.
   const pace=speed*(1+boostGain*line.thrust)/speedAt(D);
   if(f.yeti){
    const v=f.yeti,offset=yetiTime(v)+.516;
    if(offset>=0&&offset<fieldLengths.roar){
     const x=v.x-runner.x,z=v.s-D;
     const pan=.89*x/Math.hypot(x,z,1.45);
     const rear=step(1,-14,z),level=.527*(1-.31*rear)/(1+.012*abs(x));
     add(v,'roar',level,pan,pace,4680-2410*rear,offset);
    }
   }
   if(f.slides)for(const q of f.slides){
    const front=(key,t,pitch)=>{
     const offset=t*pitch;
     if(offset<0||offset>=fieldLengths.fracture)return;
     const peak=step(.13,1.932,t)*step(4.007,2.489,t);
     add(key,'fracture',.393,q.a*(.336+.41*peak),pitch*pace,3770+1360*peak,offset);
    };
    front(q,timeAt(D)-q.at,q.a<0?1.031:.93);
    if(q.echo)front(q.echo,timeAt(D)-q.echo,1.097)
   }
  }
  if(!f?.event.length)return;
  const k=sec.wild?.incident??id,mark=f.event[1]||f.event[0];
  const t=(D-mark.s)/speedAt(mark.s),fx=f.fx||0;
  if(k===3){
   // Follow the blow, then the impact. The estuary sits farther up
   // its channel, so time the two washes to the local water contact.
   const age=sec.wild?timeAt(D)-timeAt(mark.s)+.416:crossingAge(f);
   const fall=age-(sec.wild?.303:.418);
   const pan=.354+.412*step(-1.19,.521,age);
   const spout=step(-1.32,-.891,age)*step(-.265,-.763,age);
   const wash=step(-.032,.164,fall)*step(1.27,.334,fall);
   whale('breach',age+1.547,pan,.104,sec.wild?.918:1.133);
   add('spout','water',.058*spout,pan,1.418,5100,.297);
   add('breachFoam','breakers',.138*wash,pan,.765+.173*step(.226,.841,fall),3910,1.17)
  }
  if(f.feeder||index===11){
   const at=f.feeder||frontierEvent.switchStation(f.event[0]);
   const age=timeAt(D)-timeAt(at)+(f.feeder?.353:.416);
   const pitch=f.feeder?1:.914,offset=age*pitch;
   if(offset>=0&&offset<fieldLengths.relay){
    const x=(f.feeder?4.13:6.53)-runner.x;
    const pace=speed*(1+boostGain*line.thrust)/speedAt(D);
    add('trip','relay',.104,.765*x/Math.hypot(x,3,.136*(at-D)),pitch*pace,4670,offset)
   }
  }
  if(!fx)return;
  if(k===0)add('express','rail',.086*fx*step(1.86,.15,abs(t)),.56*clamp(t,-1,1),1-.08*t,3100);
  if(index===7){
   const age=timeAt(D)-timeAt(mark.s);
   rotor(7.462,D-frontierEvent.liftStation(mark,age),true)
  }else if(index===1){
   // The lead plane reaches the rider before its two wingmen peel
   // away. Use their individual paths for sound as well as smoke.
   const age=timeAt(D)-timeAt(mark.s);
   if(age>-2.23&&age<2.73)for(let a=-1;a<=1;a++){
    const [x,y,z]=frontierEvent.flight(mark,a,age),dx=x-runner.x;
    const d=Math.hypot(dx,y,z),gain=step(129,10,d)*fx;
    const pan=.93*dx/Math.hypot(7,dx,.19*z);
    add('plane'+a,'prop',(a?.047:.073)*gain,pan,1+.029*a-.114*z/max(1,d),
     1330+2110*gain,.94+.52*a)
   }
  }
  if(k===5){
   const ring=Math.round((D-f.event[0].s)/33),z=D-f.event[0].s-33*ring;
   const side=ring%2?1:-1;
   add('school','fin',fx*(.025+.051*step(16,2,abs(z))),.63*side,1.22+.18*side,1800)
  }
  if(index===8){
   const pace=speed*(1+boostGain*line.thrust)/speedAt(D);
   for(let i=0;i<f.event.length;i++){
    const s=frontierEvent.rockStation(f.event[i]),age=timeAt(D)-timeAt(s)+.631;
    const pitch=.957+.052*i,offset=age*pitch;
    if(offset<0||offset>=fieldLengths.talus)continue;
    const x=(i%2?-7:7)-runner.x;
    add('scree'+i,'talus',.123*fx,.88*x/Math.hypot(x,3,.11*(s-D)),pitch*pace,3490,offset)
   }
  }else if(index===2||index===5||index===9){
   const sea=index===2,snow=index===9;
   add('gust','scour',fx*(sea?.064:.094),.589*sin(t*1.44),sea?.68:snow?.76:1.083,snow?1170:2310);
   if(sea)add('boughs','leaves',fx*.058,.66*cos(t*2.341),1.59,3380);
   else add('grains','sleet',fx*(snow?.04:.028),-.68,snow?.71:1.647,snow?1760:4220)
  }else if(index===6){
   add('ash','fumarole',fx*.096,-.51,.841,2230);
   add('embers','grit',fx*.029,.68*sin(t*3.16),1.571,4290,.871)
  }
 }
 // Use one world-space source for each landmark as the two vehicles
 // fade. Keep its voice across the boundary, including at lap end.
 function crossingScene(sec){
  const past=sec.u<sec.end,edge=past?sec.start:sec.finish,z=D-edge;
  if(!edge||abs(z)>168)return;
  if(!sec.wild&&edge!==sec.track.summit&&edge!==sec.track.pier)return;
  const v=speedAt(edge),t=z/v,scale=clamp(v/45,.82,1.41);
  function pass(name,station,x,range,level,rate,cutoff){
   const dz=z-station,reach=range*scale;
   if(abs(dz)>=reach||level<=0)return;
   const gain=level*step(reach,.18*reach,abs(dz)),dx=x-runner.x;
   const pan=.83*dx/sqrt(dx*dx+18+.069*dz*dz),recede=dz/sqrt(81+dx*dx+dz*dz);
   add('pass'+name,name,gain,pan,rate*(1-.084*recede),cutoff*(.88-.12*recede),
       mod(.991*edge+.417*station,fieldLengths[name]))
  }
  if(!sec.wild){
   if(edge===sec.track.summit){
    pass('vault',0,-4,49,.094,1.22,3390);
    const contact=runner.ride.grip*step(.36,.043,runner.jump)*step(.013,.24,t);
    pass('ice',14,3,28,.066*contact,.73,4310)
   }else{
    // The halfpipe skater leaves the lip when |t+.104| < v/g.
    const ground=step(.494,.563,abs(t+.104));
    pass('plywood',10.72,12.59,52,.075*ground,1.13,4320);
    pass('crowd',5.41,8.74,57,.064,.98,2790);
    pass('surf',-17,16,66,.045,.82,2540)
   }
   return
  }
  const i=past?frontierOrder[mod(sec.slot-1,frontierOrder.length)]:sec.index;
  switch(i){
   case 0:{ // The crane slews and lowers a launch beside the freighter.
    const lower=step(-.381,2.137,t),turn=step(-3.148,.101,t);
    const drive=4*(turn*(1-turn)+lower*(1-lower));
    pass('hoist',-5,10.931,73,.047+.044*drive,.78+.19*drive,2530);
    pass('hull',12,-11,55,.061,.71,1210);break
   }
   case 1:{
    const rise=step(-1.944,-.243,t);
    pass('hoist',5,-5.89,88,.273*rise*(1-rise),1.24,2940);
    pass('railSpray',9,6.21,62,.086,.79,3820);break
   }
   case 4:{ // Each blade hits the water once per revolution.
    const paddle=.709+.291*cos(time*14*.737);
    pass('water',23.12,9.12,66,.091*paddle,.87,3820);
    pass('hull',25,9.12,64,.063,1.31,2260);
    pass('surf',-19,-6,61,.059,1.37,2650);break
   }
   case 3:{
    const flight=step(-1.75,.247,(z+15)/v);
    pass('wing',-15,6.1-13.26*step(.631,1,flight),59,.057,1.41,3100);
    pass('canopy',-7,-7.7,62,.065,.79,3910);break
   }
   case 2:
    pass('prop',-35,10.49,79,.069,.66,1370);
    pass('wing',15,6.1,58,.072,.97,2130);break;
   case 5:
    pass('fumarole',5,-19.45,92,.109*step(-2.909,-.917,t),.91,2580);
    pass('grit',14,6.62,44,.045,1.24,4390);break;
   case 6:
    pass('fumarole',-21,-7,62,.063,1.47,3110);
    pass('vault',35,7,82,.078,.71,2090);break;
   case 7:{ // The carriage crosses overhead before the rider reaches the station.
    const travel=step(-2.813,.471,t);
    pass('hoist',-25,13.911*(2*travel-1),89,.331*travel*(1-travel),.71,1760);
    pass('wing',-3,-11,63,.048,1.32,1880);break
   }
   case 9:{
    const fall=step(-.574,.041,t)*step(1.463,.218,t);
    pass('floe',-15,-9,71,.087,.78,1580);
    pass('ice',15,9,58,.063*fall,.56,3430);break
   }
   case 10:
    pass('water',-3,5.91,64,.058,1.31,3630);
    pass('leaves',14,-7.3,67,.059,.77,2510);break;
   case 8:
    pass('leaves',-18,-8,61,.053,1.17,2840);
    pass('crowd',11,6.3,69,.077,1.22,2730);break;
   case 11:{
    const lift=step(-1.642,-.343,t);
    pass('motor',-25,10,83,.047+.123*lift*(1-lift),.59+.57*lift*(1-lift),1230);
    pass('hull',-15,-7.5,72,.066,1.21,2120);break
   }
  }
 }
 // A bed of water pressure, a modulated screw and separate left and
 // right colonies deliberately run at incommensurate speeds. In Lost
 // Hull, creaking timber replaces some of the reef's high frequencies.
 function underwater(sub,side,surge){
  const r=runner.ride,bank=abs(r.bank),turn=clamp(.71*bank+.8*abs(r.trim)+r.load*.38);
  const power=clamp((speed-27)/58),wreck=side?step(0,.49,min(D-side.from,side.to-D)/speed):0;
  add('deepWater','reef',sub*(.053+.011*sin(1.21*time)),-.32,.79+.044*turn,1390);
  add('screw','impeller',sub*(.064+.039*turn+.017*runner.low),.27*r.bank,
    .92+.32*power+.17*turn+.078*runner.low+line.boost*.10+.21*surge,1260+940*turn+245*power);
  for(const a of signs){
   const near=.54+.46*sin(.053*D*a+1.2*sin(.018*D)+a*66);
   add('coral'+a,'coral',sub*(.019+.019*near+.002*runner.x*a)*(1-.69*wreck),
     a*(.68+.16*near),.94+.084*a+.044*near,2040+920*near,(a+1)*1.347)
  }
  if(wreck)add('wreck','hull',.069*wreck,.61*sin(.046*D),.76+.018*turn,1130)
 }
 // The steep face and its trailing wash are decorrelated. On a hard
 // cut, pressure follows the engaged edge and spray fans out behind it.
 function estuary(sec,ride,surge,sub){
  const p=runner,r=p.ride,u=sec.u/sec.len,n=sec.start;
  const f=line.forks.get(n),pulse=f?.fx||0;
  const face=clamp(.64*(r.bite||0)+.46*abs(r.bank)+.189*p.low+.19*r.load);
  const turn=clamp(1.13*r.bank+.21*p.lineV/15,-1,1);
  const drift=.57*boreShape()[0];
  const swell=ride*(1-sub),contact=swell*step(.18,0,p.jump);
  const foam=clamp(.23+.67*p.low+.41*pulse);
  const power=clamp((speed-38)/79)+surge*.36;
  add('front','breakers',swell*(.083+.031*pulse+.013*p.low),drift,.948+.083*power,4990-1840*foam);
  add('ebb','surf',swell*(.059+.019*foam),-.34-.5*drift,1.067+.014*pulse,2640,2.17);
  add('edge','railSpray',contact*(.016+.103*face+.029*r.impact),turn*.76,
      .94+.187*face+.141*power,3540+1160*face-961*p.low);
  add('spray','surf',contact*(.033+.059*face+.043*foam+.028*r.impact),-.79*turn,
      1.61+.23*face+.19*power,3290+790*face,1.32);
  const birds=step(.18,.096,u)+step(.867,.918,u)*step(.986,.944,u);
  add('colony','colony',birds*.041*ride,u>.5?-.73:.69,u>.5?.98:1.08,2440,1.847);
  const grove=step(.16,.203,u)*step(.359,.312,u);
  add('roots','canopy',grove*.037,-.6,.941,3480);
  const wharf=step(.314,.423,u)*step(.792,.709,u);
  add('fleet','hull',wharf*(stageAt(D)?.054:.033),.62*sin(.034*D),.83,1770);
  if(typeof boreBridge!=='function')return;
  const d=boreBridge(sec)-D,lift=boreLift(d),chain=4*lift*(1-lift);
  add('hoist','road',.079*chain,-.417,.72+.28*lift,1120);
  add('drive','cycle',.049*chain,.56,.78+lift*.48,2310);
  const echo=step(36,4,abs(d));
  add('underpass','breakers',.062*echo,.67,1.017,1460,3.79)
 }
 // The handling families are shared across tours. The motors are not:
 // for example, neither the pedal bikes nor a kayak should idle at a light.
 const coastEngine={3:1.08,8:.89},frontierEngine={2:.74,6:1.18,9:1.37};
 function surroundings(sec,fade,surge){
  const {id,wild,index:i,u}=sec,r=runner.ride;
  const motor=wild?frontierEngine[i]:coastEngine[id];
  const load=r.load,bank=r.bank,drive=clamp((speed-18)/69),contact=r.grip*fade;
  if(motor){
   const lift=i===6?.146*line.wheelie:0;
   const rev=motor*(.87+lift+.32*drive+.18*(1-r.grip)-.136*load+.082*line.boost+.124*surge+.039*r.impact+.019*sin(7.1*time));
   const engage=sec.start?step(0,.34,min(u,sec.end)/speed):1;
   add('engine','motor',(.09+.027*load+.008*drive)*engage,.11*bank,rev*trickRev(),810+370*rev+460*load)
  }
  if(wild?.water||(!wild&&id===3)){
   const fan=i===2,rapids=i===4,planing=!wild||fan;
   const chop=clamp(.53*load+.74*r.impact+.19*abs(bank));
   add('wake','bowWave',contact*(planing?.048:rapids?.069:.029)*(1+chop),-.44*bank,
     (planing?1.22:.96)+.25*chop+.17*surge,1590+1940*chop,1.57);
   if(fan)add('fan','prop',.041*fade,.11,1.48+.21*drive+.13*load,1600);
   if(rapids){
    const flood=line.forks.get(sec.start)?.fx||0;
    for(const a of signs){
     // Sample the same open mouths as the two spillway walls. The
     // left bank skips every other outlet for its overhead gates.
     let near=0;
     for(let k=floor(u/10)-3;k<=floor(u/10)+3;k++){
      const s=sec.start+k*10+5;
      if(k<0||!spillOutlet(k,a,stageAt(s),sec.finish-s))continue;
      near=max(near,step(29,4,abs(D-s-2.132)))
     }
     add('lock'+a,'torrent',fade*near*(.049+.068*flood),a*.734,
      1.086+.059*a+.212*flood,2540+1730*flood,1.86+.72*a)
    }
   }
   if(i===3)add('jetty','hull',.019*fade,-.61,.94,1450)
  }
  if(id===1||i===5){
   const billow=clamp(.38*abs(line.wind)+.61*abs(bank)+.26*runner.low);
   add('fabric','wing',fade*(.046+.062*billow),-.53*bank,.76+.29*billow,2180+1540*billow);
   if(i===5)add('turbines','prop',.028*fade*(.45+.55*step(15,0,abs(mod(u,30)-15))),.62,.58,680)
  }
  if(!wild&&id===0&&runner.low){
   // The skid lasts only as long as the heel is planted.
   add('heel','grit',.082*contact*step(.16,.94,runner.low),-.13*runner.lead,
     .796+.287*drive+.127*surge,2390+830*drive,mod(time,fieldLengths.grit))
  }
  if((!wild&&id===8)||i===6||i===8){
   add('gravel','grit',contact*(.039+.052*load),-.38*bank,(i===8?.86:.72)+.31*drive,2470+1590*load)
  }
  if((!wild&&id===4)||i===0){
   add('rigging','hull',fade*(i===0?.035:.024),-.57,.93,1790)
  }
  if(!wild&&(id===8||id===7)){
   const street=id===7;
   add('spectators','crowd',(street?.028:.038)*fade,.56*sin(.031*D),.93,street?1150:1690)
  }
  if(i===8||i===2){
   add('grove','canopy',fade*(i===8?.028:.041),-.66,i===2?.94:.68,4230)
  }
  if(i===9||i===10||(!wild&&id===2)){
   add('packIce','floe',fade*(i===10?.039:.021),-.54,.69+.06*drive,1010)
  }
 }
 function update(now,surge=0){
  const sec=section(D),{id,index:i,wild}=sec,r=runner.ride;
  const sub=skyState.submerged||0;
  const rain=step(.016,.98,skyState.rain||0)**.54*(1-sub);
  const sideRoute=stageAt(D),shelter=skyState.shelter||0,f=skyState.front;
  // Wind pushes the edge of the shower across the two banks. The
  // direct hiss softens under bridges and the roof takes the impacts.
  for(const a of signs)add('rain'+a,'rain',.049*rain*(1-.63*shelter)*(1+a*.029*(f?.wind||0)),
    a*.73,1+.023*a+.019*(f?.gust||0),mix(6120,1270,shelter),1.3+.97*a);
  if(f&&!sub){
   const rattle=.026*rain*shelter+.026*f.sleet+.013*f.snowfall*f.gust;
   add('patter','sleet',rattle,.12*f.wind,1.03-.31*shelter,4860-2840*shelter,1.71);
   if(f.thunder&&f.echo>0&&f.echo<5.71){
    const q=f.echo,rate=.95+.084*f.side;
    const roll=step(0,.27,q)*step(5.71,1.14,q)*(.813+.17*cos(3.17*q));
    add('thunder','thunder',.127*roll*f.thunder*(1-.28*shelter),
     f.side*cos(.437*q),rate,1020-480*shelter,q*rate)
   }
  }
  const fade=step(0,1.16,min(sec.u,sec.end)/speed);
  const coast=wild?[.017,.045,.028,.034,.058,0,0,0,0,0,.013,0][i]:
                   [.024,.013,.015,.05,.046,0,0,0,.057,0][id];
  const shore=coast*(1-sub)*fade*(.87+.13*sin(.88*time));
  add('coast','surf',shore,.47,.88,3700);
  add('undertow','surf',shore*.67,-.53,.71,2060,3.73);
  const city=wild?i===0||i===11:id===7;
  if(city)add('traffic','road',.017*fade*(1-.64*(skyState.blackout||0)),.2*sin(time*.47),.79+.06*sin(time*.86),470);
  if(sub>0)underwater(sub,sideRoute,surge);
  if(id===9&&!wild)estuary(sec,fade,surge,sub);
  else if(sub<1)surroundings(sec,fade*(1-sub),surge);
  if(wild?[2,8,9].includes(i):id===2||id===8){
   add('trees','leaves',.04*fade*(.81+.18*cos(1.18*time)),.54*sin(time*.86),.84,3560)
  }
  crossingScene(sec);
  if(line.grind>.004){
   const pitch=id===2?.826:id===7?1.184:wild?.958:1.042;
   add('coping','coping',(.065+.041*runner.low)*step(.004,.131,line.grind),
     clamp(.134*runner.x-.14*r.bank,-.52,.52),pitch+.048*runner.low+.056*surge+.41*line.grind,4350)
  }
  if(line.wake){
   // This wash leaves the lip with the rider. Measure from takeoff
   // so the tail shortens under Boost and restores on rewind.
   const t=(D-line.wake.at)/line.wake.speed;
   add('spray','railSpray',.136*step(0,.038,t)*step(.29,.056,t),
     -.18*runner.target,1.42-.54*t,5520,.263+t)
  }
  if(wild?.cycle&&i!==6){
   add('hub','cycle',fade*r.grip*(.023+.018*abs(r.bank)+.024*line.wheelie),
     .16,.78+min(.55,speed*.007)+.236*line.wheelie,4180)
  }
  if(i===3||i===4){
   const blade=sin(r.stroke);
   add('oars','bowWave',fade*r.grip*(.012+.072*blade**4),-.57*blade,1.17,4080)
  }
  if(i===10||!wild&&id===2){
   const edge=i===10?sin(r.stroke):runner.edge;
   add('blade','ice',fade*r.grip*(.012+.051*edge*edge),.35*edge,i===10?1.19:.69,4510)
  }
  // Restore stamped calls after pause or rewind. The Set also holds
  // calls from trafficTick whose rows have already passed.
  for(const h of hazards){
   if(sub>=1&&h.id!==5)continue;
   if(h.beep!==undefined&&isCityScenario(h))calls.add(h);
   else moving(h)
  }
  for(const h of calls){
   if(!cityPass(h,add,true))calls.delete(h)
  }
  landmarks(sec,line.forks.get(sec.start));
  if(!wild&&(id===6||sec.next===6&&sec.end<max(56,.52*speed)||id===7&&elapsed-flag<2.61))raceTrack(sec,surge);
  mixFrame(now)
 }
 return {update,stop,signal}
}
