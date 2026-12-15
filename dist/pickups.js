'use strict';
// Pickup artwork is shared by the course, the meter and the small HUD
// counters. Each strip of metal has a back, edge walls and turned bevels.
const prizes=(()=>{
 function plate(out,face,rim,depth,bevel){
  const n=face.length;
  for(const side of signs){
   const top=face.map(([x,y])=>[x,y,depth*side]);
   const lip=rim.map(([x,y])=>[x,y,(depth-bevel)*side]);
   for(let i=0;i<n;i++){
    const j=(i+1)%n;
    if(i>0&&j>0){
     if(side>0)tri(out,top[0],top[i],top[j],[0,0,1]);
     else tri(out,top[0],top[j],top[i],[0,0,-1])
    }
    if(side>0)quad(out,top[i],lip[i],lip[j],top[j]);
    else{
     quad(out,top[j],lip[j],lip[i],top[i]);
     const edge=p=>[p[0],p[1],-p[2]];
     quad(out,edge(lip[i]),lip[i],lip[j],edge(lip[j]))
    }
   }
  }
 }
 // Cut all three pieces from the same radius. The two slots pass all
 // the way through the coin, even in the distance and on its reverse.
 const gold=[];
 function slices(b,part){
  const r=1-b,arc=(from,to,n)=>Array.from({length:n+1},(_,i)=>{
   const a=mix(from,to,i/n);return [r*cos(a),r*sin(a)]
  });
  const cut=Math.asin((.368+b)/r),edge=Math.asin((.237-b)/r);
  if(part>0)return arc(cut,PI-cut,23);
  if(part<0)return arc(PI+cut,TAU-cut,23);
  return [...arc(-edge,edge,5),...arc(PI-edge,PI+edge,5)]
 }
 for(const part of [-1,0,1])plate(gold,slices(.024,part),slices(0,part),.111,.026);
 const token=mesh(gold);

 // Sealed brass rim, recessed enamel and a luminous glass channel. The
 // three cream saddles sit astride the rim with a bolt on each side.
 const medal=lathe([[-.15,.692],[-.15,.954],[-.123,.997],[.123,.997],
  [.15,.954],[.15,.692],[.117,.662],[-.117,.662],[-.15,.692]],60);
 const enamel=lathe([[-.158,.745],[-.158,.933],[-.15,.953],[.15,.953],
  [.158,.933],[.158,.745],[.15,.729],[-.15,.729],[-.158,.745]],60);
 const collar=lathe([[-.118,.704],[-.125,.657],[-.11,.618],[.11,.618],
  [.125,.657],[.118,.704],[-.118,.704]],60);
 const neon=lathe([[-.052,.606],[.096,.606],[.129,.617],[.139,.635],
  [.131,.654],[.088,.664],[-.088,.664],[-.131,.654],[-.139,.635],[-.129,.617],[-.096,.606],[-.052,.606]],60);
 const band=lathe([[-.069,.35],[-.057,.36],[.057,.36],[.069,.35],[.069,0],[-.069,0],[-.069,.35]],40);
 const crystal=lathe([[-.145,0],[-.139,.286],[-.125,.328],[-.089,.354],
  [.089,.354],[.125,.328],[.139,.286],[.145,0]],40);
 const clampFace=[[-.105,.58],[.105,.58],[.128,.612],[.189,.985],[.17,1.031],
   [.129,1.051],[-.129,1.051],[-.17,1.031],[-.189,.985],[-.128,.612]];
 const saddle=[];
 plate(saddle,clampFace.map(([x,y])=>[x*.879,.806+(y-.806)*.887]),clampFace,.218,.028);

 // Five spans of a folded stripe. The darker return faces sit behind
 // the leading panels. All corners have the same rolled edge radius.
 function slab(points,d=.053,b=.018){
  const out=[],inset=points.map(([x,y],j)=>{
   const normal=pt=>{
    const dx=pt[0]-x,dy=pt[1]-y,k=b/Math.hypot(dx,dy);
    return [-dy*k,dx*k]
   };
   const [u,v]=normal(points[(j+1)%points.length]);
   const [w,t]=normal(points[mod(j-1,points.length)]);
   const f=1/max(.15,1-(u*w+v*t)/(b*b));
   return [x+(u-w)*f,y+(v-t)*f]
  });
  plate(out,inset,points,d,b);return mesh(out)
 }
 const crown=slab([[-.742,.246],[.419,.612],[.75,.994],[-.443,.626]]);
 const body=slab([[-.75,-.51],[.397,-.089],[.367,.241],[-.509,-.115]]);
 const point=slab([[-.726,-.999],[-.012,-.413],[-.302,-.35]],.047,.012);
 const upper=slab([[-.726,.237],[.265,.014],[.362,.229],[-.554,.471]],.049,.011);
 const lower=slab([[-.738,-.501],[-.363,-.617],[-.026,-.436],[-.618,-.31]],.039,.011);
 // The four folds meet on the short edges. Span their depths with
 // rounded returns so the strip also reads as a single object in profile.
 const hinges=mesh((()=>{
  const out=[];
  for(const [a,b,u,v,h] of [
   [-.721,.264,-.564,.467,.098],[.337,.182,.314,.043,.076],
   [-.703,-.463,-.554,-.301,.076],[-.328,-.551,-.101,-.444,.069]
  ]){
   const k=.029/Math.hypot(u-a,v-b),x=k*(b-v),y=k*(u-a);
   const p=[[a-x,b-y],[u-x,v-y],[u+x,v+y],[a+x,b+y]];
   const q=p.map(([i,j])=>[mix(i,(a+u)*.5,.12),mix(j,(b+v)*.5,.12)]);
   plate(out,q,p,h,.012)
  }
  return out
 })());
 const bar=(a,b,c,d)=>slab([a,b,c,d],.005,.002);
 const crownLine=bar([-.667,.355],[.24,.642],[.266,.688],[-.64,.392]);
 const bendLine=bar([.24,.642],[.477,.908],[.43,.89],[.266,.688]);
 const bodyLine=bar([-.646,-.345],[.38,.034],[.376,.076],[-.618,-.293]);
 return {token,medal,enamel,collar,neon,band,crystal,saddle:mesh(saddle),
  crown,body,point,upper,lower,hinges,crownLine,bendLine,bodyLine}
})();
function coin(x,y,z,r,angle,ui=false){
 at(x,y,z,ui?-.096:-.14,angle,.439,()=>{
  draw(prizes.token,0,0,0,1,1,1,0xffb72e,6.84)
 },r)
}
function brassAura(x,y,z,r,turn,ui=false){
 const t=ui?0:turn;
 at(x,y,z,-.055,ui?-.132:-.296+.235*sin(1.263*t),.145*sin(.781*t),()=>{
  function ring(mesh,color,material){
   at(0,0,0,half,0,0,()=>draw(mesh,0,0,0,1,1,1,color,material))
  }
  ring(prizes.medal,0xd39542,6.85);
  ring(prizes.enamel,0x05626b,6.86);
  ring(prizes.collar,0x034f46,6.86);
  ring(prizes.neon,0x03fed2,6.88);
  for(let j=0;j<3;j++)at(0,0,0,0,0,TAU*j/3,()=>{
   draw(prizes.saddle,0,0,0,1,1,1,0xf9e1b8,6.86);
   if(ui)return;
   at(0,.766,0,half,0,0,()=>{
    cyl(0,0,0,.114,.439,0x49382a,1,12,6.86);
    cyl(0,0,0,.081,.446,0xcb9957,1,12,6.85);
    cyl(0,0,0,.043,.451,0x40332b,1,6,6.86)
   });
   round(0,1.051,0,.197,.007,.163,.012,0x584939,6.86)
  });
  at(0,0,0,.813+.16*sin(1.91*t),.064+.339*sin(1.22*t),.701,()=>{
   draw(prizes.crystal,0,0,0,1,1,1,0x59dfb9,6.87);
   draw(prizes.band,0,0,0,1,1,1,0xefad3e,6.85)
  })
 },r)
}
function slipstreamBolt(x,y,z,r,yaw=0,ui=false){
 at(x,y,z,ui?0:-.098,yaw,0,()=>{
  const add=(shape,z,c,g=6.89)=>draw(shape,0,0,z,1,1,1,c,g);
  add(prizes.hinges,-.044,0xbf390d);
  add(prizes.upper,-.103,0xa32b0b);
  add(prizes.lower,-.098,0xa42c0d);
  add(prizes.point,-.001,0xff5a0c);
  add(prizes.body,.024,0xff5304);
  add(prizes.crown,.051,0xff5504);
  add(prizes.crownLine,.105,0xfff4d7,6.90);
  add(prizes.bendLine,.106,0xfff4d7,6.90);
  add(prizes.bodyLine,.078,0xfff4d7,6.90)
 },r)
}
