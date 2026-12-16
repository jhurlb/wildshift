'use strict';
// The two axle frames keep rolling on the rails. Behind the start
// gate the same impulse reaches a parked pallet or a rack of pipes.
function freightDeflection(q,t,cast){
 const {kind:k,side:a,h}=q;
 if(t>=.693)return;
 const travel=D-q.d,snap=1-exp(-12.6*t);
 // Start the shove further forward on a late side contact so the
 // trailing edge clears the runner's knee or the bike's front wheel.
 const shove=max(0,q.d-q.nose+(k==='pallet'?1.479:.762))*step(0,.086,t);
 const flight=(v,drop=.48)=>{
  const age=max(0,t-drop);
  return travel+shove+t*(v-19*t)-travel*age*age/((age+.021)*max(.01,t))
 };
 const fade=(advance,start=.46)=>max(step(start,start+.136,t),
  step(6.31,3.013,q.clearance-advance),
  step(.104,.184,t)*step(-2.937,-1.776,D-q.nose-advance));
 const hop=(u,d)=>u<=0||u>=d?0:4*u*(d-u)/(d*d);
 // Keep long beams and boxes between the adjacent vehicles until
 // they have cleared the row. End their arcs before the next row.
 const blocked=b=>b<0?q.leftBusy:q.rightBusy;
 const span=(b,d)=>b*(blocked(b)?min(d,.363):b===h.l?min(d,.456):d);
 function toss(n,v,pose,end=.478){
  const advance=flight(v,end);
  cast(n,{advance,fade:fade(advance,end),...pose})
 }
 if(k==='pallet'){
  const pull=step(.018,.219,t),tuck=step(.047,.344,t);
  toss(0,11.23,{y:.067*hop(t,.157),ry:.34*a*snap},.181);
  // Both crates lift intact. The lower one skids as the upper one
  // somersaults forward. Labels and corner rails follow their box.
  toss(1,22.164,{py:.756,x:span(-a,1.978)*step(.085,.413,t),
   y:.446*hop(t,.239)-.212*step(.077,.239,t)+.129*hop(t-.239,.141),
   rx:-.105*hop(t,.239),ry:a*1.689*step(.053,.463,t)},.438);
  toss(2,27.69,{py:1.742,x:span(a,1.701)*tuck,y:2.709*hop(t,.613),
   rx:-6.381*step(.098,.648,t),rz:-.827*a*tuck,ry:1.92*a*tuck},.53);
  for(const b of signs){
   const n=b<0?3:6,x=span(b,2.336)*pull;
   for(const c of signs){
    const twist=step(.007,.297,t);
    toss(n+(c>0),c>0?13.44:36.23,{px:b*.623,py:1.216,pz:c*.893,x,
     y:(c>0?.682:1.352)*hop(t,.502),rx:c*1.463*twist,rz:b*4.81*tuck},.421)
   }
   toss(n+2,35.712+b*1.283,{px:b*.623,py:2.261,x:x*1.152,
    y:4.338*hop(t,.621),rx:-b*8.639*step(.044,.611,t),ry:b*tuck,fade:step(.356,.501,t)},.53)
  }
  return
 }
 if(k==='pipes'){
  cast(0,{fade:step(0,.091,t),y:-.117*snap});
  for(const b of signs)toss(b<0?3:4,6.1,{px:b*.676,py:.366,
   y:1.061*hop(t,.377),x:span(b,1.344)*snap,rx:2.37*t,rz:b*17.31*t},.374);
  toss(1,15.39,{py:.289,y:.462*hop(t,.179)+.207*hop(t-.179,.164)-.134*step(.074,.179,t),
   rx:-47.13*t,ry:a*1.248*step(.054,.464,t),x:span(a,1.715)*step(.061,.442,t)},.437);
  toss(2,20.44,{py:.55,y:2.315*hop(t,.578),
   rx:-32.82*t,ry:-a*1.167*step(.033,.49,t),rz:a*PI*step(.088,.45,t),
   x:span(-a,2.052)*step(.053,.412,t)},.484);
  return
 }
 const rail=flight(12.57,.306),rock=hop(t,.184);
 const base={advance:rail,fade:fade(rail,.267)};
 cast(0,base);
 cast(6,{...base,advance:rail-.122*step(0,.067,t),py:.493,pz:.414,rx:1.186*step(0,.149,t)-.462*step(.151,.325,t)});
 for(const b of signs)cast(b<0?4:5,{...base,px:1.073*b,py:.602,y:.039*step(0,.197,t)+.071*rock,
  rz:-b*.625*step(.01,.197,t),rx:-.203*rock});
 if(k==='feeder'){
  // A loose cover breaks the connection at the two copper terminals.
  const advance=flight(19.16),mask=fade(advance);
  const x=span(a,1.898)*step(.056,.457,t),y=1.416*hop(t,.546);
  const rx=-3.2*step(.167,.561,t),rz=-a*1.353*step(.109,.438,t);
  cast(1,{advance,fade:mask,x,y,py:.757,rx,rz});
  toss(2,15.932,{px:0,py:.779,pz:.256,x:span(-a,1.502)*step(.039,.29,t),
   y:.631*hop(t,.411),rx:11.83*t,rz:a*1.216*t},.414);
  toss(3,20.412,{py:.952,pz:-.09,y:2.934*hop(t,.657),rx:19.681*t,rz:1.22*t});
  const charge=step(.024,.055,t)*step(.22,.126,t);
  if(charge)impactLocal(q,advance,()=>at(x,.757+y,0,rx,0,rz,()=>{
   const p=.684*charge,prior=occlusion;
   occlusion=1-.791*charge;
   draw(softPuff,0,.107,.51,.982,.523,.471,0x91f5ff,8.31);
   occlusion=prior;
   for(const b of signs){
    box(.425*b,.031,.269,.077,.11,.052,0xe38d2e,6.52);
    const start=[b*.425,.031,.291];
    let from=start;
    for(let j=1;j<=9;j++){
     const u=j/9,g=sin(u*PI);
     const to=[b*.425*(1-u),.031+g*(.11+.052*sin(92*t+13.2*j+b))*p+u*.171*p,
      .291+g*p*(.49+.144*cos(94*t+8.566*j+b))+.221*u*p];
     occlusion=.47;
     rod(from,to,.047*charge,0x55dfff,1,5,8.046);
     occlusion=prior;
     rod(from,to,.019*charge,0xffffff,1,5,8.044);
     from=to
    }
   }
  }));
  return
 }
 if(k==='sleepers'){
  const slide=step(.062,.428,t);
  toss(1,20.438,{py:.67,x:span(-a,1.688)*slide,y:.838*hop(t,.244)+.477*hop(t-.244,.211)-.248*slide,
   rx:-13.47*t,ry:a*1.427*slide},.456);
  toss(2,26.321,{py:.836,x:span(a,2.006)*slide,y:2.229*hop(t,.572),
   rx:8.19*t,rz:-a*PI*step(.06,.436,t)},.501);
  for(const b of signs)toss(b<0?7:8,7.012+.338*b,{px:b*.676,py:.772,
   x:span(b,1.948)*snap,y:2.714*hop(t,.609),rx:-15.128*max(0,t-.052),rz:b*8.116*max(0,t-.071)});
  return
 }
 // The middle spool pays out a cable above the other two. Its free
 // end lags behind the rim and winds up again as the drum bounces.
 for(const b of lanes){
  const advance=flight(b?16+b:20.88),mask=fade(advance,.467);
  if(mask===1)continue;
  const x=b?span(b,1.453)*snap:a*.361*snap;
  const y=(b?1.16+.197*b:2.637)*hop(t,b?.327:.552)
   +(b?.573*hop(t-.327,.203)-.282*step(.096,.327,t):0);
  const spin=(b||-a)*(t*18.89-6.216*t*t);
  cast(2+b,{advance,px:.683*b,py:.787,pz:-.031,x,y,rz:spin,fade:mask});
  const feed=step(.014,.169,t)*step(.531,.356,t);
  if(!feed)continue;
  impactLocal(q,advance,()=>{
   const old=occlusion;
   occlusion=mask;
   const px=x+b*.683,py=.629+y;
   let last=[px,py,.046];
   for(let j=1;j<=13;j++){
    const u=j/13,v=u*feed,whip=sin(7.653*u+2.77*b-21.43*t);
    const next=[px+v*((b||-a)*(b&&blocked(b)?.109:.641)+.179*whip),max(.327,py-v*(.756+y*.482+.264*whip)),.046+v*(2.001-.409*b)];
    rod(last,next,.034,j>11?0xfa914b:0x302c2d,1,6,6.26);last=next
   }
   occlusion=old
  })
 }
}
