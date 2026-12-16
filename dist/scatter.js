'use strict';
// The impact and the chase camera have different frames on a curve.
// Aim only the lightest pieces at the margins of the lens. The trajectory
// between them stays in 3D and is occluded by the rider and equipment.
function sprayFrame(){
 const f=cos(cam.pitch),s=sin(cam.pitch),c=cos(cam.roll),r=sin(cam.roll);
 const tan=Math.tan(cam.fov*.5),aspect=W/H,b=roadFrame(D),scratch={};
 return {
  unit:tan*min(aspect,1),
  point(x,y,d){
   const u=x*aspect*tan*d,v=y*tan*d,h=-r*u+c*v;
   const right=cam.x+c*u+r*v,back=cam.z-f*d-s*h;
   const px=b.x+b.c*right+b.s*back,pz=b.c*back-b.s*right;
   // Invert the bend at the target, not the centre of the course.
   let z=pz,dx;
   for(let i=0;i<2;i++){
    const a=roadFrame(D-z,scratch);
    dx=(px-a.x)/a.c;z=pz+a.s*dx
   }
   return [dx,cam.y+f*h-s*d,z]
  }
 }
}

// Cup the two vanes around a curved shaft. A tear opens near the tip
// of the broad vane. The quill and the barbs turn with the same mesh.
const flightVane=surface(12,24,(i,t)=>{
 const f=i/24,h=cos(t),fluff=sin(PI*f),spread=pow(max(0,fluff),.436);
 const tear=(i===9||i===17?.46:i===13?.27:0)*pow(abs(h),3)*(h<0?1:.3);
 const side=spread*h*(h<0?.077:.047)*(1-.29*f)*(1-tear);
 const z=.021-.104*f*f;
 return [.0079*spread*sin(t)-.186*abs(side),f*.395-.148+.562*abs(side),z+side]
});
function looseFeather(hawk,j){
 const dark=j%4<2,quill=dark?0xfbd5a6:0xcb9966;
 const base=hawk?dark?0x553530:j%3?0xd99451:0xffe8c0:dark?0x435369:0xfffbef;
 draw(flightVane,0,0,0,1,1,1,base,5.375);
 let p=[0,-.237,.024];
 for(let k=0;k<4;k++){
  const f=k*.31,v=[0,f*.395-.148,.021-.104*f*f];
  rod(p,v,.014-.003*k,quill,.73,6,3.02);
  p=v
 }
}
function powderBurst(q,t){
 if(t<=0||t>.543)return;
 const snowman=q.kind==='snowman',heavy=snowman||q.kind==='snowFir';
 const f=t/.543,rise=1-exp(-14*t),scale=snowman?1:heavy?.848:.76;
 // The first cloud forms around the base. A pair of slower wings
 // rolls out from the shoulders, leaving the landing visible.
 for(let j=0;j<(heavy?5:3);j++){
  const a=j===0?0:j%2?-1:1,u=mod(.597*j+q.nose*.437,1),v=mod(.733*j+q.nose*.27,1);
  const b=max(0,t-(j>2?.047:.009));
  if(!b)continue;
  const spread=1-exp(-11.4*b),size=scale*(1.27+2.66*spread);
  const z=q.d-q.nose-.44*rise-t*(4.88-5.4*t)+.38*v;
  const x=q.x+a*(.37+(1.14+.782*v)*rise+1.124*t);
  const y=height(D-z)-trackY+(j>2?1.467:.329)+scale*(.735+.66*u)*spread;
  occlusion=1-(a?.774:.594)*step(0,.047,b)*step(.516,j?.168:.071,t);
  if(occlusion<1)releaseGas(x,y,z,size*(j?1.06:1.568),size*(j?.939:.68),size,f,u,v)
 }
 for(let j=0;j<32;j++){
  const u=mod(.594*j+.129*q.h.s,1),v=mod(.371*j+.426*q.h.s,1),a=j%2?1:-1;
  const life=.286+.242*v;
  if(t>=life)continue;
  const x=q.x+a*(.24+.526*v+rise*(1.41*u+.317)+t*3.01*u);
  const z=q.d-q.nose+.55*t-v*(.26+1.827*rise);
  const y=height(D-z)-trackY+.116+.949*u+scale*t*(2.4+7.69*v-13.2*t);
  const w=.037+.168*u;
  occlusion=1-.961*step(life,life*.627,t);
  at(x,y,z,j+7*t,6.37*t,u+t*5,()=>draw(softPuff,0,0,0,w*1.43,w,w*1.13,0xe5f5ff,8.352))
 }
}

// Clumps travel all the way to the glass. A few compress on contact,
// break into granules and slip down the edge before blowing away.
function snowOnLens(q,t,eye){
 for(let j=0;j<18;j++){
  const u=mod(q.nose*.1297+j*.657,1),v=mod(.2567*q.nose+.427*j,1);
  const a=(j%2?1:-1)*q.side;
  const start=.008+.075*v,hit=.159+.137*u;
  const f=(t-start)/(hit-start);
  if(f<=0)continue;
  const stick=j<3,slip=max(0,t-hit);
  if(stick?slip>.428:f>1.126)continue;
  const pop=step(0,.037,slip);
  const d=stick?.364:.65+.369*u;
  const edge=a*(.668+.287*u+.48*slip*slip);
  const y0=j<2?.077+.409*v:j<4?-.573+.275*v:v*1.47-.74;
  const fall=slip*(.266+.432*v+1.9*slip);
  const [x,y,z]=eye.point(edge,y0-fall,d);
  const g=stick?min(f,1):f,arc=g*(1-g);
  const w=d*eye.unit*(stick?.164+.121*v:.064+.099*v)*(1+.46*pop);
  const from=q.x+a*(.238+.426*u);
  const y1=height(D)-trackY+1.182+.846*v;
  occlusion=1-(stick?.928:.959)*step(0,.31,g)*(stick?step(.399,.153,slip):step(1.1,.973,g));
  const flat=step(.79,1,g);
  at(mix(from,x,g)+a*.916*arc,mix(y1,y,g)+2.73*arc,mix(q.d-q.nose,z,g),
   mix(1.837*g,-cam.pitch,flat),.94*sin(j+5*g)*(1-flat),a*(u*4+3.562*g),()=>{
    const depth=w*(1-.583*pop);
    draw(stick?cloudPuff:softPuff,0,0,0,w*1.37,w,depth,0xe9f7ff,8.352);
    if(!stick)return;
    for(let k=0;k<22;k++){
     const angle=2.39996*k,jitter=sin(7.531*k+52*u);
     const spread=k<7?.426+.14*jitter+.04*pop:.549+(.188+.143*jitter)*(.4+1.76*pop);
     const size=w*(k<7?.533+.137*jitter:.091+.057*jitter);
     draw(softPuff,sin(angle)*spread*w*1.167,cos(angle)*spread*w,depth*.215,size,size*1.24,size*.734,
      k%2?0xffffff:0xe2efff,8.352)
    }
   })
 }
}
function wingScatter(q,t,eye){
 const {h}=q,hawk=h.id===1||h.chapter===7;
 const y0=hawk?1.369:h.id===9?1.7+boreLevel(q.x,q.d-q.nose):1.884;
 const total=hawk?28:22;
 for(let j=0;j<total;j++){
  const u=mod(q.nose*.3471+j*.618,1),v=mod(.1547*q.nose+.417*j,1);
  const a=j%2?1:-1;
  const f=(t-.041*v)/(.183+.236*u);
  if(f<=0||f>1.09)continue;
  const near=j<8,d=.973+.874*v;
  const [x,y,z]=eye.point(a*(near?.562+.423*u:1.446+.971*v),v*1.46-.792,d);
  const arc=f*(1-f),w=(near?1.06:.761)*min(1.26,eye.unit*2.23)*(.68+.432*u);
  // A lofted vane first cups the air, then stalls and rolls flat.
  const beat=j*1.7+f*(8.27+2.1*v);
  // The rider's wake entrains the spray after the initial burst.
  // Carry its centre with a dodge so the vanes split around the
  // view instead of sweeping across the newly selected lane.
  const drift=step(.16,.813,f);
  const wake=mix(q.x,cam.x,drift);
  const px=mix(wake+a*(.184+.491*u),x,f)+arc*(a*(near?1.04:2.16)+sin(beat));
  const py=mix(y0+(u-.5)*.624,y,f)+arc*(.963+3.773*u+1.797*sin(j*3.719)+.331*sin(beat));
  const pz=mix(q.d-q.nose-v,z,f);
  occlusion=1-.984*step(0,.13,f)*step(1.074,.937,f);
  at(px,py,pz,.32*cos(beat),half+.859*sin(beat),j+f*(6.76+2.34*u),()=>looseFeather(hawk,j),w)
 }
}
function mistOnLens(q,t,eye){
 const bubbles=q.kind==='jelly';
 for(let j=0;j<(bubbles?16:29);j++){
  const u=mod(q.nose*.167+j*.618,1),v=mod(.178*q.nose+.467*j,1);
  const roll=mod((q.nose+.755*j)*(.452*j+3.86),1);
  const f=(t-(bubbles?.096:.064)-.119*roll)/(.291+.221*u);
  if(f<=0||f>=1)continue;
  const a=j%2?1:-1,d=.812+.303*v;
  const drift=step(.53,1,f);
  const edge=a*(.483+.226*u+.142*roll+(bubbles?.26:.437)*drift);
  const [x,y,z]=eye.point(edge,1.372*v-.694+.238*(roll-.5)+drift*(bubbles?.463:-.236),d);
  const size=d*eye.unit*(bubbles?.086+.177*u:.019+.063*roll);
  occlusion=1-(bubbles?.975:.855)*step(.01,.412,f)*step(1,.832,f);
  const approach=1-(1-f)*(1-f);
  const py=mix(bubbles?1.369:.839,y,approach)+approach*(1-approach)*(bubbles?.667:2.479+1.422*u);
  const px=mix(q.x+.36*a,x,approach)+.261*sin(u+f*8.36)*f*(1-f);
  const pz=mix(q.d-q.nose,z,approach);
  at(px,py,pz,0,0,bubbles?0:-a*(.564+2.1*f),()=>{
   draw(bubbles?cloudPuff:softPuff,0,0,0,size,size*(bubbles?1:1.918-.71*roll),size,0xe4fbff,8.39);
   if(!bubbles&&j%3===0)draw(softPuff,0,-size*.932,0,size*.358,size*.441,size*.36,0xffffff,8.39)
  })
 }
}
function impactSpray(q,t){
 if(t<=0||t>.746)return;
 const old=occlusion,pass=layer,light=animalPass;
 // A turning feather has solid front and back faces. Keep depth
 // writes on for the vane and quill, even when fading at the edge.
 layer=q.kind==='bird'?1:2;
 switch(q.kind){
  case 'snowman':case 'snowFir':case 'snowBank':
   powderBurst(q,t);
   if(q.kind==='snowman')snowOnLens(q,t,sprayFrame());
   break;
  case 'bird':animalPass=16;wingScatter(q,t,sprayFrame());break;
  case 'fire':case 'well':case 'jelly':mistOnLens(q,t,sprayFrame());break
 }
 occlusion=old;layer=pass;animalPass=light
}

// The two pieces in the front corners of the tray are already in the
// model. Carry their stems and paint with them and keep the rest of
// the load on the far side of the rider.
const fruitLeaf=loft([[0,0],[.022,.004,.012,.001],[.056,.003,.017,-.005],[.098,0,0,-.024]],9,.029);
const citrus=surface(20,18,(i,a)=>{
 const u=PI*i/18,p=sin(u),r=.499*p*(1+.023*sin(6*a)*cos(u));
 const height=.5-.056*exp(-27*p*p);
 return [sin(a)*r,-cos(u)*height,cos(a)*r]
});
function passingFruit(q,n,parts,t){
 const a=n===8?-1:1,stem=q.h.chapter===11;
 const fruit=parts.find(p=>p.mesh===sphere||p.mesh===fleck||p.mesh===pebble);
 const [x,y,z]=pieceCenter(fruit),pitch=tilt(q.nose);
 const age=t/(a>0?.362:.292);
 if(age>1.084)return;
 const frame=sprayFrame(),d=(stem?1.198:1.038)*max(1,.409/frame.unit);
 const [px,py,pz]=frame.point(a*(.687+.341*step(.892,1.074,age)),a>0?-.276:.054,d);
 const arc=age*(1-age);
 const fade=occlusion,light=animalPass;
 occlusion=step(.978,1.084,age);
 if(age>.038)animalPass=16;
 const bx=q.x+x,by=height(q.nose)-height(q.d)+cos(pitch)*y-sin(pitch)*z;
 const bz=q.d-q.nose+sin(pitch)*y+cos(pitch)*z;
 at(mix(bx,px,age)+a*1.996*arc,mix(by,py,age)+5.211*arc,mix(bz,pz,age),
  pitch+13.391*t,-a*11.65*t,-a*t*9.384,()=>{
   at(-x,-y,-z,0,0,0,()=>drawPieces(parts,age>.038?fruit.mesh:null,citrus));
   const unfold=step(.064,.321,age);
   if(!unfold)return;
   const tip=stem?[.056,.162,0]:[.021,.136,.006];
   if(!stem)rod([0,.095,0],tip,.014*unfold,0x61522e,.787,7);
   at(...tip,.511,a*.587,-1.215,()=>draw(fruitLeaf,0,0,0,1,1,1,0x5f8d29,5.37),unfold)
  });
 occlusion=fade;animalPass=light
}
