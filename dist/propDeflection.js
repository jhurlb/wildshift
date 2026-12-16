'use strict';
// A cast keeps a group of original instance transforms together, until
// the assembly leaves the chase camera or its last moving part settles.
function rigidDeflection(q,t){
 const {side:a,kind:k}=q,travel=D-q.d;
 const initial=occlusion,pass=layer;
 function cast(n,{advance=0,x=0,y=0,rx=0,ry=0,rz=0,px=0,py=0,pz=0,fade=0}={}){
  const parts=q.parts[n],back=D-q.nose-advance;
  if(!parts||fade>=1||back>cam.z+2)return;
  if(q.spend&&(k==='cart'||k==='stall')&&(n===8||n===18)){
   passingFruit(q,n,parts,t);return
  }
  if(q.h.id===9)y+=boreLevel(q.x+x,back)-boreLevel(q.x,q.d-q.nose);
  const old=occlusion;
  occlusion=fade;
  impactLocal(q,advance,()=>{
   at(px+x,py+y,pz,rx,ry,rz,()=>at(-px,-py,-pz,0,0,0,()=>drawPieces(parts)))
  });
  occlusion=old
 }
 layer=2;
 if(k==='snowman'){
  // The middle ball takes the blow. Its twig arms cartwheel uphill
  // while the head looks back and the loose hat catches the wind.
  const f=1-exp(-6.49*t),fling=t*(13.46-15.4*t);
  const drop=step(.362,.649,t);
  cast(0,{x:-a*.27*f,y:-.456*f,rx:-.28*f,fade:step(.03,.182,t)});
  cast(1,{advance:travel+fling,py:1.438,x:-a*(2.537*f+1.51*t),
   y:t*(6.22-13.82*t),rx:-3.15*t,ry:a*1.218*t,rz:a*6.27*t,fade:max(drop,step(.414,.562,t))});
  cast(2,{advance:travel+fling+.824*f,py:2.29,x:a*(2.749*f+1.744*t),
   y:t*(4.32-10.74*t),rx:-.364*f+.22*t,ry:-a*.276*f,rz:-a*(2.26*t+.62*f),fade:drop});
  cast(3,{advance:travel+fling*1.34,py:2.622,x:-a*(.657*f+7.941*t*t),
   y:t*(9.579-13.77*t),rx:3.1*t,ry:-a*2.13*t,rz:a*10.45*t,fade:step(.395,.681,t)})
 }else if(beachProps.has(k))beachCargo(q,t,cast);
 else if(gateProps.has(k))gateDeflection(q,t,cast);
 else if(freightProps.has(k))freightDeflection(q,t,cast);
 layer=pass;occlusion=initial
}
