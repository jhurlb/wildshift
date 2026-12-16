'use strict';
// Each builder tags the fastenings, cargo and framework separately.
// A released object receives the rider's advance plus its own initial
// velocity and drag. Uneven release times let the load peel apart.
function gateDeflection(q,t,cast){
 const {h,kind,side}=q,lane=h.l,v=h.variant||0;
 const travel=D-q.d,passed=D-q.nose;
 const age=t/.717,lift=4*age*(1-age),kick=1-exp(-7.33*t);
 const turn=step(0,.633,t),split=step(.025,.293,t);
 // Clear the nearest following row, including a boost fired on contact.
 const fade=max(step(.444,.635,t),step(.546,.655,travel/max(34,speed)));
 const stage=kind==='scaffold';
 const leave=step(cam.z-(stage?4.16:1.42),cam.z-.114,passed);
 function part(n,pose){
  if(q.parts[n]?.length&&pose.fade<1)cast(n,pose)
 }
 const move=rate=>travel+t*(rate-20*t);
 function fly(n,rate,pose){part(n,{advance:move(rate),fade,...pose})}
 // Keep the roadside crew and compressor in their own bay. Only the
 // torso moves on a brace, so the boots stay on the deck or pavement.
 const brace=step(0,1.814,travel)*step(.374,.158,t);
 if(h.street){
  const away=step(cam.z+.127,cam.z+1.932,passed);
  part(13,{fade:away});
  part(14,{fade:away,px:lane*(6.728-LANE),py:walkTop+.962*.914,pz:-2.746,
   rz:-lane*.109*brace,ry:lane*.28*brace})
 }
 const rail=kind==='gantry'&&h.chapter===undefined;
 const rolling=rail?{advance:move(13.63),fade:max(fade,step(.345,.534,t))}:{fade:leave};
 part(0,rolling);
 if(fade>=1)return;
 if((kind==='work'||stage)&&!h.street){
  fly(1,18.2,{py:stage?2.29:.81,y:1.61*lift,rx:5.64*turn,rz:.31*side*lift});
  return
 }
 if(stage){
  // The warning board folds out on its top hinge. The deck and side
  // braces stay bolted down while the cargo goes through the back.
  part(1,{fade:leave,py:2.228,pz:.192,rx:-1.58*brace});
  for(const a of signs)fly(a<0?2:3,15.5+a,{
   px:a*1.037,py:2.351,pz:.134,x:a*.347*kick,y:1.69*lift,rz:-a*13.5*t});
  if(v%2===0){
   part(6,{fade:leave,px:.141*lane,py:2.317+.887*.914,pz:-.817,
    rx:-.154*brace,ry:.411*lane*brace,rz:-.08*lane*brace});
   const tip=step(1.277,2.383,move(16.4));
   const p={px:-.684*lane,pz:-.846};
   fly(4,16.4,{...p,py:2.483,x:-lane*.654*split,y:1.04*lift*tip,rx:-6.947*t*tip});
   fly(5,20.7,{...p,py:2.633,x:lane*.643*split,y:2.27*lift*tip,ry:22.8*t*tip,rz:3.11*t*tip})
  }else{
   for(let j=0;j<2;j++){
    fly(10+j,22.82+j*2,{py:2.929+j*.451,pz:-1.634,y:(.38+j*.792)*lift,ry:side*(j?7:-5)*turn});
    const a=j?1:-1;
    for(let k=0;k<2;k++)fly(4+j+2*k,18.92-2.577*j+.746*k,{
     py:2.484+k*.298,pz:-.81+a*(k?.246:.283),y:(.61+.881*k+.167*j)*lift,rx:20*t,rz:a*.114*lift});
    fly(8+j,13.81+.327*j,{px:a*.567,py:2.74,pz:-.6,x:.833*a*kick,y:2.164*lift,rz:a*10.83*max(0,t-.072)})
   }
  }
  return
 }
 if(kind==='work'){
  // The stripe cartwheels off its short legs. Keep trench feet and
  // cradles in place. The real load determines what rolls off them.
  fly(1,13.61,{py:.568,pz:.256,y:1.974*lift,rx:10.28*t,rz:side*.298*lift});
  for(const a of signs)fly(a<0?2:3,14.63+.23*a,{
   px:.824*a,py:.371,pz:.169,x:.486*a*split,y:1.049*lift,rx:14.48*t,rz:1.2*a*turn});
  const job=v%4;
  if(job===0){
   for(let j=-3;j<=3;j++){
    const delay=.019*(j*side+3),u=max(0,t-delay);
    fly(j+7,19.08+.81*j,{px:.215*j,py:.288,pz:-.56,x:.104*j*split,
     y:.27*lift+u*(10.52-.663*abs(j)-12.731*u),rx:(j%2?15:-14)*u})
   }
  }else if(job===1){
   for(let k=0;k<2;k++)for(let j=0;j<3-k;j++)fly(4+j+3*k,16.52+j*2.61,{
    py:.288+k*.256,pz:-.179-j*.31-k*.155,y:(.343+.132*j+1.008*k)*lift,rx:32*t,rz:(j-1)*.086*lift});
   for(const a of signs)fly(a<0?9:10,21.4,{px:a*.583,py:.691,pz:-.511,
    x:a*.88*kick,y:2.422*lift,rz:-a*21.41*t})
  }else if(job===2){
   // The centre drum bounds over its neighbours. Each lid keeps spinning.
   for(let j=-1;j<=1;j++){
    const px=.764*j,pz=-.44;
    fly(5+j,18.6+j*2.17,{px,py:.395,pz,x:j*.43*split,
     y:(j?.577:1.792)*abs(sin(t*(j?13.2:7.6)))+.116*lift,rx:t*(j?15:9)});
    fly(j+8,20.05+j*2.53,{px,py:.734,pz,x:j*.711*kick,
     y:(j?2.206:3.17)*lift,rx:10.527*max(0,t-.137),ry:23.6*t,rz:j*3.414*t})
   }
   return
  }
  if(job===0||job===3)for(const a of signs){
   const trench=job===0;
   fly((trench?11:4)+(a>0?1:0),16.23+.493*a,{
    px:a*(trench?.991:.961),py:.349,pz:trench?-.131:-.455,x:a*.443*kick,y:2.89*lift,rz:a*13.6*t});
   if(!trench){
    const px=a*.46,pz=-.512;
    fly(a<0?6:7,18.91+2*a,{px,py:.263,pz,y:.903*lift,rx:10*t,rz:.727*a*turn});
    fly(a<0?8:9,20.93+a,{px,py:.493,pz,x:.21*a*kick,y:1.92*lift,ry:8.68*a*t,rx:3.41*turn})
   }
  }
  return
 }
 if(rail){
  // The rolling skates coast on the rails. The bridge, work lights,
  // winch or tool cases leave in three separate layers.
  const style=floor(h.s/34)%3;
  part(1,rolling);
  const flip=max(0,t-.134);
  if(style===1)part(2,{...rolling,py:2.193,pz:.25,rx:1.122*step(0,.388,t)});
  else fly(2,24.96,{py:2.95,y:1.019*lift,rx:8.43*flip,rz:side*.124*lift});
  for(let j=0;j<2;j++){
   const a=j?1:-1,spool=style===2&&!j;
   const px=style===2?(j?-.579:.337):a*(style?.529:.497);
   const py=style===2?(j?2.304:2.409):style?2.19:2.417;
   const pz=style===2?(j?-.041:-.026):-.037;
   const x=Math.sign(px)*.588*step(.139,.351,t);
   const y=(j?.518:.74)*lift,rate=j?18.551:20.852;
   fly(3+j,rate,{px,py,pz,x,y,rz:spool?31.5*t:a*7.85*flip,rx:spool?0:-9.94*flip});
   if(spool&&t>.014){
    // A live coil unwinds sideways from the original axle.
    const old=occlusion;occlusion=fade;
    impactLocal(q,move(rate),()=>{
     const tail=u=>[px+x+.161*sin(16*t+u*7)*u,py+y-.316-.894*u,pz+1.04*u];
     for(let n=0;n<6;n++)rod(tail(kick*n/6),tail(kick*(n+1)/6),.037,ink,1,5,6.29)
    });
    occlusion=old
   }
  }
  return
 }
 if(kind==='sign'){
  // Weighted feet alternately catch the tarmac. The whole chevron
  // waddles away, each shoe gaining half a stride on the other.
  const w=t*27.45,rock=.179*sin(w),pace=.224*abs(sin(w));
  fly(1,17.41,{py:.448,y:pace*.68,rz:rock,ry:.25*sin(2*w)});
  for(const a of signs)fly(a<0?2:3,17.41,{
   px:1.082*a,py:.429,advance:move(17.41)+.266*a*sin(2*w),
   y:.024*kick+max(0,a*.376*sin(w)),rx:.54*max(0,a*sin(w)),ry:.252*a*sin(w)})
  return
 }
 if(kind==='gantry'){
  if(h.chapter===0){
   const px=.188*sin(v*3.92);
   fly(1,20.3,{py:2.412,y:1.469*lift,rx:10.6*t,ry:side*2.32*turn});
   fly(2,15.67,{px,py:2.179,x:side*1.13*lift,y:.437*lift,rz:-17.51*side*t})
  }else if(h.chapter===5){
   const px=v%2?-1.275:1.275;
   fly(1,17.7,{py:1.998,y:.731*lift,rx:-6.23*turn});
   fly(2,22.2,{py:2.147,y:1.546*lift,ry:7.58*turn});
   // The anemometer takes off like a rotor. Individual dials follow it.
   fly(3,16.347,{px,py:2.559,x:-px*.441*lift,y:2.309*lift,ry:49.5*t,rz:side*.38*lift});
   for(let j=-2;j<=2;j++)fly(j+6,13.79+.674*j,{
    px:j*.436,py:1.998,pz:.118,x:j*.158*split,y:(1.676+.261*cos(j*1.9))*lift,rx:14*t,rz:j*4.91*t})
  }else{
   fly(1,18.77,{py:2.153,y:1.474*lift,ry:side*4.4*turn,rx:4.63*t});
   for(const a of signs){
    part(a<0?2:3,{fade:leave,px:roadGatePost*a,py:.129,rx:.577*brace});
    fly(a<0?4:5,15.92+a,{px:roadGatePost*a,py:2.512,x:a*.318*kick,y:2.04*lift,rz:13.41*t*a})
   }
  }
  return
 }
 if(kind==='awning'){
  const pier=h.chapter===undefined;
  fly(1,12.812,{py:pier?2.172:2.035,pz:pier?.143:.441,y:.707*lift*step(.092,.257,t),rx:9.31*max(0,t-.167),rz:.171*side*lift});
  fly(2,24.186,{py:pier?2.424:2.209,pz:pier?.041:-.441,y:1.968*lift,ry:-3.17*turn*side});
  // The entire striped roof peels off from one edge. Keep the hem,
  // hanging ties and scallops travelling with their matching panel.
  for(let j=-4;j<=4;j++){
   const u=max(0,t-.016*(4+j*side)),bend=1-exp(-8*u);
   const flap=sin(13*u+j*.317)*bend;
   fly(j+7,17.68+j*.771,{px:j*(pier?.31:.301),py:pier?2.578:2.213,pz:pier?-.027:0,
    x:j*.051*split,y:.478*step(0,.137,t)+u*(9.008-.6*abs(j)-12.13*u)+.414*flap,
    rx:2.82*bend+flap*.78,rz:j*.026*split})
  }
  return
 }
 if(kind==='snowGate'){
  if(h.chapter===undefined){
   // The sewn centre gives way first. Both fabric halves lift like
   // sails, following opposite folds while the poles stay planted.
   for(const a of signs)fly(a<0?1:2,16.71+side*a*1.62,{
    px:.613*a,py:2.178,x:a*.391*split,y:1.689*lift+.292*kick*sin(18*t+a),
    rx:1.169*kick+.472*lift*sin(21*t+a),ry:a*.695*sin(9.7*t),rz:-a*5.72*turn})
  }else{
   fly(1,15.79,{py:2.103,y:1.353*lift,rz:side*.37*lift,rx:8.11*t});
   for(const a of signs)fly(a<0?2:3,19.74+a*1.65,{
    py:2.101+a*.248,y:(1.133+.649*a)*lift,ry:a*5.001*turn});
   fly(4,18.093,{py:2.382,x:-side*.933*kick,y:2.38*lift,rz:-4.56*turn})
  }
  return
 }
 if(kind==='timber'){
  if(h.chapter===undefined){
   // A zipper of boards pops out from the bottom up. The metal badge
   // and the snow crest continue on their own flatter trajectories.
   for(let j=0;j<4;j++){
    const u=max(0,t-.031*j);
    fly(1+j,14.93+2.694*j,{py:1.874+.238*j,pz:.118,
     y:u*(5.77+1.18*j-10.31*u),rx:(j%2?11:-12)*u,rz:.137*side*lift})
   }
   fly(5,24.36,{py:2.779,pz:.098,y:1.988*lift,rx:7.03*t});
   fly(6,13.595,{py:2.236,pz:.204,x:.58*side*lift,y:2.134*lift,rz:15.82*side*t});
   for(const a of signs)fly(a<0?7:8,16.41+a*1.31,{px:.943*a,py:2.554,pz:.244,
    y:1.871*lift,x:.657*a*kick,rz:a*13.146*t})
  }else{
   // A trunk rolls out of its fork, shedding both collars and clumps
   // of moss. Delay the end-over-end turn until the branches clear.
   fly(1,17.908,{py:2.13,pz:.128,y:.879*lift,rx:12*t,ry:side*4.03*step(.118,.571,t)});
   for(const a of signs){
    fly(a<0?2:3,22.517+1.01*a,{px:a*.534,py:2.367,pz:.225,
     x:a*.472*kick,y:1.822*lift,rx:-8.554*t,rz:a*7.2*turn});
    fly(a<0?4:5,13.683+1.23*a,{px:a*.795,py:2.13,pz:.128,
     x:a*.644*step(0,.106,t),y:1.26*lift,ry:a*14.79*max(0,t-.233)})
   }
  }
  return
 }
 // Ice samples ride the raised shortcut. On the open ice the drying
 // rail snaps at the centre and the individual catches take flight.
 if(q.parts[12]?.length){
  for(let j=0;j<2;j++)fly(1+j,19.4+j*2.92,{
   py:1.887+.279*j,y:(.341+j*1.531)*lift,ry:side*(j?3.52:-4.47)*turn});
  fly(3,14.72,{py:2.013,y:2.557*lift,rz:side*12.7*t});
  for(let j=-4;j<=4;j++)fly(8+j,17.293+.53*j,{
   px:.231*j,py:2.033,x:j*.108*step(.009,.158,t),y:(1.526-.131*abs(j))*lift,rz:(j%2?1:-1)*14.1*max(0,t-.055)})
 }else{
  for(const a of signs)fly(a<0?1:2,21.13+a*.421,{
   px:.643*a,py:2.083,x:a*.416*split,y:1.638*lift,rz:7.338*a*t});
  for(let j=-4;j<=4;j++){
   const u=max(0,t-.021*abs(j));
   fly(j+7,16.729+side*j*.864,{px:.217*j,py:1.87,x:.154*j*split,
    y:u*(10.188-.713*abs(j)-12.776*u),rx:2.294*lift+4.617*u,
    ry:j*.27*lift+.406*sin(28*u),rz:(j%2?-1:1)*11.05*u})
  }
 }
}
