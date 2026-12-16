'use strict';
// Cross sections follow the trajectory. Turn the section normal with
// the tangent so a jet crest never flattens into a row of droplets.
const brineArc=surface(13,28,(i,theta)=>{
 const u=i/28,x=.417+5.812*u,y=3.849-4.922*u;
 const radius=(.223-.158*u)*(.941+.138*sin(7.1*u+theta*3)+.073*sin(15.73*u-theta*5));
 const r=i===28?.002:radius,w=r*sin(theta)/Math.hypot(x,y);
 return [-(.417+2.906*u)*u+w*y,(3.849-2.461*u)*u+w*x,.241*u+r*cos(theta)]
});
// Steam cut, salt works and spillway. Follow the course with the loose
// fittings, but keep the supply lines and foundations at their station.
function pressureDeflection(q,t,cast){
 const {kind,side}=q,travel=D-q.d,passed=D-q.nose;
 const fade=max(step(.447,.617,t),step(.505,.601,travel/max(34,speed)));
 const leave=step(cam.z-2.11,cam.z-.217,passed);
 const move=v=>travel+t*(v-20*t),age=t/.705,lift=4*age*(1-age);
 const open=1-exp(-11*t),vent=step(.011,.063,t)*step(.398,.207,t)*(1-fade);
 const prior=occlusion;
 function vapor(x,y,z,w,h,power,u){
  if(power<=0)return;
  occlusion=1-.593*power;
  releaseGas(x,y,z,w,h,w,min(.97,t*1.666),u,.366);
  occlusion=prior
 }
 cast(0,{fade:leave});
 if(kind==='pier'){
  // The hollow gate shears off at the footing, takes on water and
  // dives under its freed fenders. Only the old wash stays behind.
  cast(14,{y:waveY(q.x,q.nose,time)-waveY(q.x,q.nose,time-t),fade:leave});
  if(fade>=1)return;
  const sink=step(.044,.186,t);
  cast(1,{advance:move(21.7),y:-2.36*sink,fade:max(fade,step(.134,.19,t))});
  for(const a of signs){
   const first=a===-side,hit=first?.36:.419;
   const advance=move(first?18.4:19.8),x=a*.181*open,px=a;
   const u=min(1,t/hit),r=max(0,t-hit),skip=sin(27*r)*exp(-10*r);
   const surface=waveY(q.x+px+x,q.nose+advance,time);
   // Ignore passing ripples until the fender nears the water.
   const y=(.158-.584)*u+surface*step(.73,1,u)+(first?4.07:5.06)*u*(1-u)+.31*skip;
   cast(a<0?2:3,{advance,px,py:.584,x,y,rz:-a*(half*step(.12,hit-.026,t)+.19*skip),fade});
   if(r>0)impactLocal(q,advance,()=>{
    const front=px+x+a*.518;
    occlusion=max(fade,.17);
    landingSpray(t,hit,front,waveY(q.x+front,q.nose+advance,time),0,.913);
    occlusion=prior
   });
   const loose=max(0,t-(first?.04:.133));
   cast(a<0?4:5,{advance:move(22.8+a),px:a*.46,py:2.255,pz:.031,
    x:a*.681*open,y:(first?2.09:1.588)*lift,rz:a*22*loose,fade});
   cast(a<0?6:7,{advance:move(17.4),px:a*.264,py:1.363,pz:.99,
    x:a*.412*open,y:.787*lift,rx:a*14*max(0,t-.133),rz:-a*.281*lift,fade})
  }
  // The rungs unzip from the bottom, alternating left and right.
  for(let j=0;j<6;j++){
   const a=side*(j%2?1:-1),loose=max(0,t-.04-j*.0186);
   cast(8+j,{advance:move(13.8-.151*j),py:.659+.303*j,pz:1.044-.024*j,
    x:a*.793*step(0,.32,loose),y:(.557+.206*j)*lift,ry:a*18*loose,fade:max(fade,step(.401,.538,t))})
  }
  return
 }
 if(fade>=1)return;
 if(kind==='steam'){
  // The two flanges uncouple. Residual pressure spins the elbows
  // in opposite directions before blowing the safety cap at .192.
  const advance=move(21.1),y=.85*lift,r=max(0,t-.192);
  cast(1,{advance,py:2.166,y,rx:16*r,fade});
  cast(4,{advance:advance+4*r,py:2.604,x:side*2.55*r,y:y+r*(11-18*r),rz:side*19*r,fade});
  const relief=step(0,.053,r)*step(.177,.073,r);
  if(relief)impactLocal(q,advance,()=>at(0,2.166+y,0,16*r,0,0,()=>{
   vapor(0,.242+.846*relief,0,1.373,2.35*relief,relief,.572)
  }));
  for(const a of signs){
   const px=.944*a,py=2.14,dx=a*.414*open,dy=(a===side?1.55:1.24)*lift;
   const push=move(17.9+a),rx=a*11*t,rz=-a*(3.1*t+10*r);
   cast(a<0?2:3,{advance:push,px,py,x:dx,y:dy,rx,rz,fade});
   if(vent)impactLocal(q,push,()=>at(px+dx,py+dy,0,rx,0,rz,()=>{
    vapor(a*.129,-.14-.67*vent,0,1.136,2.11*vent,vent*(a===side?.85:1),a>0?.229:.618);
    const eddy=step(.041,.19,t)*vent;
    vapor(a*.209,-1.453*vent,.218,1.848,1.641,eddy,a>0?.672:.117)
   }));
   if(vent&&passed<cam.z-2.83)impactLocal(q,0,()=>{
    vapor(a*1.073,2.41,0,.766,1.44,vent*step(cam.z-2.83,cam.z-4.31,passed),a>0?.714:.089)
   });
   for(let j=-1;j<=1;j++)cast((a<0?6:9)+j,{advance:move(14.6+j),px:.657*a,py:2.166+.137*j,
    pz:.287-.029*j*j,x:a*(.558+.223*j)*open,y:(1.44+.81*j)*lift,rx:28*t,fade})
  }
  return
 }
 // The well launches its drum and short risers. The handwheel first
 // spins on the valve stem, then slips off towards the open shoulder.
 const advance=move(22),y=.686*lift,r=max(0,t-.097);
 const split=step(.011,.224,r),rise=r*(11.91-18*r);
 const x=side*1.073*step(.024,.243,r);
 cast(1,{advance,x,y,fade});
 cast(2,{advance:advance+4.77*r,py:1.84,x:-side*1.08*split,y:y+rise,rx:9.31*r*split,fade});
 cast(3,{advance:advance-7*r,py:2.017,pz:.671,x:side*1.14*split,y:y+.785*rise,rz:side*22*t,fade});
 for(const a of signs){
  cast(a<0?4:5,{advance:move(16.42+a),px:a*.876,py:.866,x:a*.463*open,
   y:(a===side?1.28:.951)*lift,rz:-a*11*t,fade});
  for(let j=0;j<3;j++)cast((a<0?6:9)+j,{advance:advance-(2.3+j)*t,
   x:a*(.577+.221*j)*open,y:(2.23-.602*j)*lift,fade})
 }
 if(vent)impactLocal(q,advance,()=>{
  vapor(x-side*.777,y+.922,0,.963,1.125,vent,.178)
 });
 const plume=step(0,.095,r)*step(.423,.191,r)*(1-fade);
 if(plume)impactLocal(q,advance,()=>{
  // Side load bends the riser. Peel the brine over the open pipe,
  // then separate the sheet into drops before it falls back to earth.
  const lip=1.769+y;
  const jet=u=>[x-side*plume*(.417+2.906*u)*u,
   lip+plume*u*(3.849-2.461*u),.241*plume*u*side];
  const p=jet(1);
  for(let j=0;j<3;j++){
   const wobble=sin(31*t+13.26*j),arc=j?.717+.061*wobble:1;
   occlusion=1-(j?.471:.694)*plume;
   at(x,lip,0,0,(side>0?0:PI)+j*.087*wobble,j*.076-.019*wobble,()=>{
    draw(brineArc,0,0,0,arc,1+j*.066,1,j?0xa9edfb:0x469eb7,j?8.39:1.805)
   },plume)
  }
  for(let j=0;j<8;j++){
   const u=mod(t*5.13+j*.379,1),r=.297+.389*u;
   occlusion=1-.703*plume*step(.01,.214,u);
   draw(softPuff,...jet(u),r*1.55,r,r,0xffffff,8.31)
  }
  for(let j=0;j<24;j++){
   const u=mod(q.nose*.322+.617*j,1),v=mod(.319*q.nose+.399*j,1);
   const life=.209+.097*v,f=(r-.031-.124*u)/life;
   if(f<=0||f>=1)continue;
   const o=jet(.698+.293*v);
   const dx=-side*(.031+.668*u+1.613*f),dy=.16+.552*u+f*(1.678+u-4.126*f);
   const w=(.035+.089*v)*step(1,.701,f);
   occlusion=1-.936*step(0,.122,f)*step(1,.718,f)*plume;
   at(o[0]+dx,o[1]+dy,o[2]+(.813+f)*(v-.5),0,0,side*(.967+1.449*f),()=>{
    draw(softPuff,0,0,0,w,w*(2.6+.67*u),w,j%3?0xc0e5e5:0x55aec6,j%3?1.805:8.39)
   })
  }
  occlusion=prior;
  vapor(p[0],p[1],p[2],2.817,2.091,plume,.721)
 });
 if(vent&&passed<cam.z-2.83)impactLocal(q,0,()=>{
  vapor(0,1.032,0,1.05,1.717,vent*step(cam.z-2.83,cam.z-4.31,passed),.403)
 })
}
