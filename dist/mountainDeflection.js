'use strict';
// The probes are planted in the piste. They bend from the foot while
// the material between them breaks loose and slides downhill.
function pisteDeflection(q,t,cast){
 if(t>.719)return;
 const {side:a,kind:k}=q;
 const {flight,fade,hop,span,snap,toss}=projectiles(q,t,cast,.932);
 const behind=D-q.nose;
 const ground=max(step(cam.z-3.94,cam.z-1.95,behind),step(.417,.547,t));
 cast(0,{fade:ground});
 for(const b of signs){
  const push=step(.008,.18,t)-.296*hop(t-.206,.255);
  cast(b<0?10:11,{px:1.184*b,rx:-1.411*push,rz:-b*.264*push,fade:ground})
 }
 if(k==='snowBank'){
  // Low rocks cleave apart. The crust pulls off in much lighter
  // sheets and rolls over the cloud of loose powder.
  for(let n=1;n<=8;n++){
   if(!q.parts[n])continue;
   const [px,py,pz]=pieceCenter(q.parts[n][0]);
   const lid=n>=4&&n<=6,b=n===2||n===5?0:px>0?1:-1;
   const heavy=n>6;
   const speed=lid?b?16.8:22.6:heavy?17.7:b?11.7:31.29;
   const x=b?span(b,lid?2.197:heavy?2.102:1.883)*snap:0;
   const y=lid?(b?2.742:3.811)*hop(t,b?.522:.661):
    heavy?.667*hop(t,.289)+.246*hop(t-.289,.165):
    (b?1.029:.309)*hop(t,.316)+.339*hop(t-.316,.13);
   const turn=b||a;
   toss(n,speed,{px,py,pz,x,y,rx:t*(lid?9.63:-13.6),
    ry:turn*t*(heavy?3.91:1.377),rz:-turn*t*(lid?6.62:heavy?5.16:2.574)},lid?.411:.359)
  }
  return
 }
 if(k==='log'){
  const press=step(.048,.406,t);
  const py=q.h.chapter===undefined?.366:.288;
  // A longitudinal roll on the trunk, much faster cartwheels on
  // the two broken branches. Keep the cut ends on the trunk.
  toss(1,20.647,{py,x:span(a,1.654)*press,rx:-t*(29.62-14.82*t),ry:-a*1.3*press,
   y:.817*hop(t,.219)+.321*hop(t-.219,.176)+.088*hop(t-.395,.115)},.452);
  for(const b of signs)toss(b<0?2:3,11.698+b*.925,{px:.602*b,py:py+.13,
   x:span(b,2.367)*snap,y:(1.877-.494*b)*hop(t,.509),
   rx:12.567*t,rz:-b*15.63*t,ry:b*4.03*t},.392);
  toss(4,14.162,{px:.307,py:.483,pz:.321,x:span(-a,1.947)*step(.086,.4,t),
   y:3.28*hop(t,.58),rx:-9.67*t,rz:15.22*a*t},.435);
  toss(5,23.466,{py:.633,x:span(-a,1.795)*step(.076,.457,t),
   y:2.744*hop(t,.54),rx:10.16*t,rz:-a*4.383*t},.435);
  return
 }
 // A stuck brake tears off first. Hold the straps, rolled litter
 // and first aid pouch together until the rigging gives way.
 const advance=flight(16.89,.493);
 const kick=hop(t,.218);
 const u=max(0,t-.218),spin=step(0,.303,u);
 const chassis={advance,py:.303,x:span(-a,1.454)*spin,rx:-.281*kick,
  ry:-a*1.5*spin,y:.841*kick+.294*hop(u,.149)+.071*hop(u-.149,.141),fade:fade(advance,.493)};
 cast(1,chassis);
 for(const b of signs){
  const age=max(0,t-.071),brake=advance-min(2.688,14.23*age);
  cast(b<0?3:4,{advance:brake,px:b*.792,py:.028,x:span(b,1.21)*step(.063,.337,t),
   y:.138*step(.018,.106,t)+.889*hop(age,.288),rz:b*12.81*age,rx:8.232*age,fade:fade(brake,.274)})
 }
 const flung=(v,end,pose)=>{
  if(!u)return chassis;
  const d=flight(16.89,end)+u*v;
  return {advance:d,fade:fade(d,end),...pose}
 };
 const roll=flung(9.748,.541,{py:.655,x:span(-a,1.883)*spin,y:2.923*hop(u,.482),
  rx:16.317*u,ry:a*6.14*u,rz:-a*.619*spin});
 cast(2,roll);
 cast(5,flung(-5.674,.558,{py:.486,pz:.531,x:span(a,2.677)*step(0,.298,u),
  y:1.956*hop(u,.364),rx:5.58*u,ry:-a*3.63*u,rz:-a*16.812*u}))
}

// Dense stone stays low, glacial plates pitch apart and slide,
// and salt crumbles in a trailing veil of dust. No lens overlay.
function mineralDeflection(q,t,cast){
 if(t>.687)return;
 const ice=q.kind==='ice',heat=q.kind==='basalt';
 const tall=!q.h.type,a=q.side;
 const {span,toss,snap,hop,flight,fade}=projectiles(q,t,cast,tall?1.535:ice||heat?1.008:1.613,1.264);
 cast(0,{fade:step(.013,.077,t),y:-.328*snap});
 for(const b of lanes){
  const n=b+2;
  const [px,py,pz]=pieceCenter(q.parts[n][0]);
  const [cx,cy,cz]=pieceCenter(q.parts[n+3][0]);
  const wing=b||a;
  const force=ice?1.163:heat?.801:1;
  const v=(b?16.107+b:tall?39.07:28.5)+(ice?1.69:0);
  const turn=step(.044,.419,t);
  const split=b?span(b,2.092):0;
  const bounce=heat?.152:ice?.199:.172;
  const y=(b?.699:.616)*force*hop(t,bounce)+.261*hop(t-bounce,.171);
  const tip=tall?step(.028,.364,t):0;
  const body=flight(v,.423);
  const x=split*snap;
  cast(n,{px,py,pz,x,y:y+tip*(b?.335:.463),advance:body,fade:fade(body,.423),
   rx:tall?-(b?1.798:1.526)*tip:-(ice?4.46:13.229)*t,
   ry:wing*(tall?.237:1.294)*turn,rz:-wing*(b?.527:.138)*turn});
  toss(n+3,b?21.214+b:tall?45.74:32.5,{px:cx,py:cy,pz:cz,x:split*.867*snap,
   y:(b?2.662:3.576)*hop(t,b?.498:.599),
   rx:11.749*max(0,t-.087),ry:wing*2.371*t,rz:wing*max(0,t-.079)*(b?7.689:5.216)},.432);
  // Pebbles from the front and back skirt take opposite trajectories.
  for(const r of signs){
   const m=7+(b+1)*2+(r>0);
   if(!q.parts[m])continue;
   const [px,py,pz]=pieceCenter(q.parts[m][0]);
   const dir=b||r;
   const lead=flight((r>0?9.541:tall?50.798:36.798)+b,.397);
   cast(m,{advance:lead,px,py,pz,
    x:span(dir,b?2.522:.719)*snap,y:(b?1.98+b*.426:.414)*hop(t,.4),
    rx:8.735*r*t,ry:3.634*dir*t,rz:14.224*r*t,fade:fade(lead,.238)})
  }
  if(t<.033||t>=.394||b===0)continue;
  const f=(t-.033)/.361;
  const old=occlusion;
  occlusion=max(fade(body),1-.738*step(0,.137,f)*step(1,.593,f));
  if(occlusion<1)impactLocal(q,body,()=>{
   const r=.427+1.238*f;
   const dx=px+x*.859;
   if(heat)releaseGas(dx,y+.351+r*.407,.547,1.462*r,1.735*r,1.592*r,f,b>0?.238:.629,.413,true);
   else if(ice){
    for(let j=0;j<3;j++){
     const size=.063+.149*step(.618,.088,f);
     at(dx+b*f*(1.388-j*.545),y+.414+f*(1-f)*(4.81+j*2.328),.866+f*1.403,
      f*6.23,j+f*3.09,2*j+b*5.636*f,()=>{
       draw(iceSlab,0,0,0,size,.439+j*.116,size*.5,0xd8f6ff,2.64);
       draw(gem,0,0,.024,size*.246,.478+j*.091,.036,0xcbf7ff,8.041)
     })
    }
   }else draw(softPuff,dx,.26+.493*r,.588,1.59*r,.968*r,r,0xf6d5a5,8.31)
  });
  occlusion=old
 }
}
