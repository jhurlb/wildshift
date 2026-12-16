'use strict';
// Classify the visible obstacle at contact. Chapter IDs describe the
// physical course. A handling ID alone can mean a kart or a brine well.
function contactModel(h,s){
 const {id,type:t,chapter:i,activity:a,street}=h;
 if(i!==undefined){
  if(i===7)return ['balloon','bird','plane'][t];
  if(i>=2&&i<=4){
   if(t===2)return 'bird';
   if(t===1)return i===2?'driftwood':'floats';
   return i===3?'boat':i===4?'pier':'snag'
  }
  if(i===0)return ['pallet','pipes','gantry'][t];
  if(i===1||i===11){
   if(!t)return 'car';
   if(i===1||stageAt(h.s))return t===2?'gantry':'sign';
   return t===1?'cart':'awning'
  }
  if(i===8)return ['fir','log','timber'][t];
  if(i===9)return ['snowFir','snowBank','snowGate'][t];
  if(i===10)return t===2?'iceGate':'ice';
  if(i===5)return ['well','salt','gantry'][t];
  return t===2?'steam':'basalt'
 }
 if(id===0){
  if(!t)return 'train';
  if(t===2)return 'gantry';
  return ['feeder','sleepers','reels'][floor(s/34)%3]
 }
 if(id===1)return !t?'balloon':t===2?'plane':a==='glider'?'pilot':'bird';
 if(id===2){
  const style=floor(s/35)%3;
  return !t?'snowman':t===2?(style===1?'timber':'snowGate'):['snowBank','log','sled'][style]
 }
 if(id===3)return ['boat','floats','bird'][t];
 if(id===4)return ['stall','cart','awning'][t];
 if(id===5)return ['jelly','turtle','ray'][t];
 if(id===6)return 'kart';
 if(id===7)return street||(t===2?'scaffold':t===1?'work':h.bus?'bus':'car');
 if(id===8){
  if(!t)return h.relax?'parasol':'guest';
  return t===2?'rescue':['castle','board','cooler','tubes'][mod(floor(h.s/3),31)%4]
 }
 if(a==='gull')return 'bird';
 return a==='log'?'driftwood':a==='porpoise'||a==='planks'?a:'surfer'
}
const contactSounds={
 train:'train',tram:'train',snowman:'snow',snowFir:'snow',snowBank:'snow',snowGate:'snow',sled:'snow',
 ice:'ice',iceGate:'ice',basalt:'rock',salt:'rock',fir:'wood',pallet:'wood',sleepers:'wood',log:'wood',timber:'wood',
 stall:'produce',cart:'produce',awning:'wood',plane:'plane',pilot:'plane',bird:'plane',balloon:'balloon',
 guest:'sand',parasol:'sand',rescue:'sand',castle:'sand',board:'sand',cooler:'sand',tubes:'sand',
 boat:'splash',pier:'splash',floats:'splash',surfer:'splash',porpoise:'splash',snag:'splash',driftwood:'splash',planks:'splash',
 jelly:'underwater',turtle:'underwater',ray:'underwater'
};
const contactLife=1.2;
const roadContact=new Set(['kart','car','tram','engine','bus','pursuit','stop','fire']);
const beachProps=new Set(['cart','stall','castle','board','cooler','tubes']);
const gateProps=new Set(['work','scaffold','sign','gantry','awning','snowGate','timber','iceGate']);
const freightProps=new Set(['feeder','sleepers','reels','pallet','pipes']);
const breakable=new Set([
 'snowman','pallet','reels','pipes','salt','basalt','ice','snowBank','castle','planks',
 'board','cooler','tubes','stall','cart','work','scaffold','gantry','steam','snowGate',
 'timber','iceGate','awning','sign','feeder','sleepers','sled','log','driftwood'
]);
function deflect(h,nose,spend){
 const kind=contactModel(h,nose);
 // The frozen lake has a timber drying rack on the main route and
 // survey instruments on its raised alternate line.
 const sound=kind==='iceGate'&&!stageAt(h.s)?'wood':contactSounds[kind]||'metal';
 const x=actorX(h,nose);
 // Favour the open shoulder. In a pair, steer clear of the neighbour,
 // including a rival kart staggered just behind this row.
 let side=h.l||Math.sign(x-runner.x)||((h.variant||0)%2?1:-1);
 if(!h.l&&hazards.some(o=>o!==h&&!o.hit&&o.l===side&&abs(obstacleS(o)-nose)<8))side=-side;
 const q={kind,sound,side,spend,at:elapsed,d:D,x,nose,h:{...h}};
 if(freightProps.has(kind)){
  q.clearance=Infinity;
  for(const o of hazards){
   if(o.s>h.s+.5)q.clearance=min(q.clearance,o.s-nose);
   if(o===h||o.hit||abs(h.l-o.l)!==1)continue;
   const gap=obstacleS(o)-nose;
   if(gap>4||gap< -obstacleDepth(o))continue;
   if(o.l<h.l)q.leftBusy=true;else q.rightBusy=true
  }
 }
 if(kind==='train'){
  q.burst=railCovered(q);
  if(!q.burst)q.side=side=1
 }
 if(kind==='train'||breakable.has(kind))q.parts=looseParts(q);
 // Rows may be culled within two frames at race speed. The immutable
 // contact list lives on the run and can be shared by rewind samples.
 line.impacts=line.impacts.filter(o=>elapsed-o.at<contactLife).concat(q);
 if(spend)audio.fx('deflect',sound,side,kind,h)
}
// A wipeout pauses the course clock. Finish any earlier reactions
// during the tumble, then wind them back with the recovered pose.
function contactAge(q){return elapsed-q.at+runner.fall*fallDuration}
function drawDeflections(){
 railHeat.power=0;
 for(const q of line.impacts){
  const t=contactAge(q);
  if(t<0||t>=contactLife)continue;
  if(roadContact.has(q.kind))trafficDeflection(q,t);
  else if(q.kind==='balloon')balloonDeflection(q,t);
  else if(q.kind==='train')railDeflection(q,t);
  else if(q.kind==='snowman'||beachProps.has(q.kind)||gateProps.has(q.kind)||freightProps.has(q.kind))rigidDeflection(q,t);
  else if(!livingDeflection(q,t))collisionBody(q,t);
  if(t<.57)impactWake(q,t);
  if(q.spend)impactSpray(q,t)
 }
 if(runner.fall&&runner.collision){
  const q=runner.collision,t=runner.fall*fallDuration;
  if(q.parts&&t<contactLife)rigidDeflection(q,t);
  impactSpray(q,t)
 }
}

// A short compression and release of the chase camera. Evaluate it from
// the impact time so pausing, scrubbing and replaying have the same pose.
function impactCamera(slope){
 if(!line.impacts.length)return;
 for(const q of line.impacts){
  const t=contactAge(q);
  if(!q.spend||t<0||t>.564)continue;
  const power=q.sound==='train'?1:q.sound==='metal'||q.sound==='rock'?.786:
   q.sound==='underwater'?.315:q.sound==='sand'||q.sound==='splash'?.42:.555;
  const strike=step(0,.079,t)*step(.469,.086,t)*power;
  const recovery=power*step(.196,.386,t)*step(.564,.386,t);
  const back=.371*strike-.049*recovery;
  cam.z+=back;cam.y+=.066*strike-slope*back;
  cam.pitch-=.018*strike-.002*recovery;
  cam.fov+=.059*strike-.007*recovery
 }
}

// Positive advance moves down the course from the contact point.
// Keep the same height, bank and bend as the current length of track.
function impactLocal(q,advance,draw){
 const s=q.nose+advance;
 at(q.x,height(s)-trackY,D-s,tilt(s),0,0,draw)
}
// Draw the original model at the local origin, cancelling its normal
// course transform without changing its animation or phase seed.
function impactModel(q,model=q.h){
 const s=obstacleS(q.h);
 at(0,0,0,-tilt(s),0,0,()=>{
  at(-actorX(model,s),trackY-height(s),s-D,0,0,0,()=>hazard(model,s))
 })
}

// Use the actual models, including working props, wingbeats, skippers,
// passengers and their equipment. Displace in the road frame *before*
// the renderer turns it around a bend. Large bodies never follow the eye.
function collisionBody(q,t){
 const {h,kind:k,side:a}=q,s=obstacleS(h),travel=D-q.d;
 const passed=D-s;
 const depth=obstacleDepth(h);
 if(!q.parts&&passed>depth+cam.z+1.2)return;
 const push=1-exp(-10*t-.246*travel);
 const kick=push*(1-.5*push)*2,hit=kick*step(.43,.12,t);
 const actor=k==='well';
 const model=actor?{...h,brace:hit,call:q.at-.144}:h;
 const gap=step(max(1.2,cam.z-4.6),cam.z-1,passed-depth*.52);
 const grade=tilt(s),x=actorX(h,s),y=height(s)-trackY;
 // A change of pivot keeps tyres, keels, roots and feet in contact.
 function move(dx,dy,dz,pitch,yaw,roll,py=0,pz=0,fade=gap){
  if(fade>=1)return;
  const before=occlusion;
  occlusion=fade;
  at(x,height(s)-trackY,passed,grade,0,0,()=>{
   at(dx,py+dy,pz-dz,pitch,yaw,roll,()=>{
    at(0,-py,-pz,-grade,0,0,()=>at(-x,-y,s-D,0,0,0,()=>hazard(model,s)))
   })
  });
  occlusion=before
 }
 switch(k){
  case 'well':case 'pier':{
   const subject=laneSubject,pass=layer;
   laneSubject=4+2*(h.l+1);layer=2;
   move(0,0,0,.053*hit,0,-a*.051*hit,0,0,clamp(.013+4.5*t+max(0,passed)*.159));
   laneSubject=subject;layer=pass;
   break
  }
  case 'fir':case 'snowFir':case 'snag':{
   const bend=.56;
   move(0,0,0,.57*bend*hit,0,-a*bend*hit,0,0,max(gap,.93*step(.2,3.2,passed)));
   break
  }
  default:breakApart(q,t,push,hit)
 }
}

// Only the loose, rigid props use the instance recorder. Record them
// once at impact, in the local frame of the actual obstacle, so the
// carrot and face travel with the head, labels with crates, and so on.
function fractureGroup(q,mesh,x,y,z){
 switch(q.kind){
  case 'train':return railPart(x,y,z);
  case 'snowman':
   if(abs(x)>.58)return 1;
   return y>2.5?3:y>2?2:y>.96?1:0;
  case 'salt':case 'basalt':case 'ice':
   if(y<.077)return 0;
   return x<-.36?1:x>.36?2:y<.94&&!q.h.type?3:4;
  case 'snowBank':case 'planks':
   return 1+(x<-.21?0:x>.21?1:2)+(y>.34?3:0);
  case 'steam':return y>=1.61?1:0;
  default:return 1
 }
}
// A group can span multiple meshes and disjoint calls to a shared
// builder. During ordinary rendering a tag doesn't change batching.
function modelPart(n){
 if(fractureFrames)buildingBay=fractureFrames[n]??=new Map()
}
function looseParts(q){
 const prev=fractureFrames;
 const cache=buildingBay,origin=M,prior=[occlusion,layer,laneSubject,animalPass,seed];
 const {x,nose:s}=q,angle=tilt(s);
 try{
  fractureFrames=[];modelPart(0);
  M=identity;
  at(0,0,0,-angle,0,0,()=>at(-x,trackY-height(s),s-D,0,0,0,()=>hazard(q.h,s)));
  // Rewind shares immutable hits. Give each one a single compact
  // store and free the builders' spare capacity.
  let count=0;
  for(const frame of fractureFrames)if(frame)for(const bucket of frame.values())count+=bucket.i;
  const groups=[],m=new Float32Array(count);
  let offset=0;
  for(const [slot,frame] of fractureFrames.entries())for(const [mesh,{i,u}] of frame||[]){
   m.set(u.subarray(0,i),offset);
   for(let p=0;p<i;p+=mesh.stride){
    const j=fractureFrames.length>1?slot:fractureGroup(q,mesh,u[p+3],u[p+7],u[p+11]);
    const c=(Math.round(255*u[p+12])<<16)|(Math.round(255*u[p+13])<<8)|Math.round(255*u[p+14]);
    const items=groups[j]??=[];
    items.push({mesh,m,p:offset+p,c})
   }
   offset+=i
  }
  return groups
 }finally{
  fractureFrames=prev;buildingBay=cache;M=origin;
  [occlusion,layer,laneSubject,animalPass,seed]=prior
 }
}
function pieceCenter({m,p}){return [m[p+3],m[p+7],m[p+11]]}
function drawPieces(items,coarse=null,fine=null){
 const frame=M,part=[];
 for(const {mesh,m,p,c} of items){
  for(let j=0;j<=8;j+=4){
   const x=frame[j],y=frame[j+1],z=frame[j+2];
   for(let i=0;i<4;i++)part[j+i]=x*m[p+i]+y*m[p+i+4]+z*m[p+i+8];
   part[j+3]+=frame[j+3]
  }
  M=part;
  const fade=occlusion,mask=m[p+16],u=mesh.stride>17?m[p+17]:0;
  if(mask>0&&mask<=1)occlusion=1-(1-fade)*(1-mask);
  draw(mesh===coarse?fine:mesh,0,0,0,1,1,1,c,m[p+15],u,u,mesh.stride===19?m[p+18]:0);
  occlusion=fade
 }
 M=frame
}

// Bulky cargo takes a short shove. Loose items pick up forward
// momentum from the contact and lose it independently to air drag.
function breakApart(q,t,push,hit){
 const {kind:k,side:a,h}=q,travel=D-q.d,fade=occlusion;
 const spin=1-exp(-9*t-.093*travel),r=sin(PI*spin);
 for(let j=0;j<q.parts.length;j++){
  const pieces=q.parts[j];if(!pieces)continue;
  let x=0,y=0,z=0,rx=0,ry=0,rz=0,py=0,px=0;
  const wobble=sin(h.s+12.24*j),dir=j===1?-1:j===2?1:(j%2?1:-1)*a;
  const toss=(lift,drift,back=.6)=>{
   x=drift*spin;y=lift*r+.42*spin;
   z=back*(travel*exp(-2.95*t)+2.71*push);
   rx=spin*(1.63+.43*wobble);ry=-drift*.41*spin;rz=-drift*.58*spin
  };
  if(j)switch(k){
   case 'steam':
    py=2.414;rx=1.63*hit;rz=a*.142*hit;
    y=hit*.91;z=.43*hit;break;
   case 'log':case 'driftwood':case 'sled':
    py=.39;
    toss(k==='sled'?.51:.784,a*(j===2?-1:1)*1.735,.82);
    rx=spin*(k==='sled'?.62:3.72);ry=-x*.66;rz*=.61;break;
   default:
    [px,py]=pieceCenter(pieces[0]);
    toss(.82+.43*abs(wobble),dir*(1.72+wobble*.43),.67+.21*wobble)
  }
  const s=q.nose+z,back=D-s;
  if(back>cam.z+.33)continue;
  if(h.id===9)y+=boreLevel(q.x+x,back)-boreLevel(q.x,q.d-q.nose);
  // A raised girder passes above the rider but below the chase eye.
  const high=h.type===2&&j;
  occlusion=max(step(.32,.51,t),high?step(.33,2.66,back):step(cam.z-3.9,cam.z-.64,back));
  if(occlusion>=1)continue;
  at(q.x,height(s)-trackY,back,tilt(s),0,0,()=>{
   at(px+x,py+y,0,rx,ry,rz,()=>at(-px,-py,0,0,0,0,()=>drawPieces(pieces)))
  })
 }
 occlusion=fade
}

// The impulse leaves a pair of broken arcs where the Aura opened.
// Every spark, splinter, bubble and droplet is a solid 3D instance.
// All trajectories are functions of the impact time, even in reverse.
function impactWake(q,t){
 const {h,side,spend,sound:k}=q,travel=D-q.d;
 const back=layer,mask=occlusion;
 const wet=k==='splash',sub=k==='underwater',snow=k==='snow',wood=k==='wood',sand=k==='sand';
 const spark=k==='metal'||k==='train',aerial=k==='plane'||k==='balloon';
 const low=wet?.13:sub?1.42:aerial?1.56:h.type===2?1.91:h.type===1?.527:spark?.47:.83;
 const swell=(x,z)=>h.id===9?boreLevel(x,z):0;
 layer=2;
 if(spend&&t<.29){
  const f=1-exp(-10*t),w=1.04+1.465*f,z=.47-2.61*f+travel*(1-exp(-.63*t));
  const cy=height(D-z)-trackY+swell(q.x,z)+clamp(low,.76,1.62);
  const hot=step(.29,.073,t);
  occlusion=1-.9*hot;
  for(const a of signs){
   const rim=(j,r=w)=>[q.x+a*r*cos(j),cy+r*.721*sin(j),z-.322*sin(1.9*j)];
   for(let j=-2;j<4;j++){
    if(!j)continue;
    const u=.353*j-.082-.28*f;
    rod(rim(u),rim(u+.259),.051*(1-.57*f),j===1?0xffe39c:0x60fff2,.56,6,8.043);
    if(j%2)rod(rim(u-.123,w+.167),rim(u+.038,w+.167),.022,0xfff8dc,.47,5,8.042)
   }
  }
 }
 if(spend&&spark&&t<.371){
  // Glowing scales are peeled off the edge in front of the player.
  // Vary the material between enamel, brass and hot bare metal.
  const rail=k==='train';
  for(let i=0;i<(rail?24:13);i++){
   const a=i%2?1:-1,u=mod(.618*i+h.s*.195,1),v=mod(.357*i+.173*h.s,1);
   const f=(t-.049*u)/(.21+.106*v);
   if(f<=0||f>=1)continue;
   const x=q.x+a*(.65+.27*u+(1.53+2.1*v)*f);
   const z=travel*(1-exp(-.75*t))-.57-1.66*f*(2-v);
   const y=height(D-z)-trackY+low+(rail?1.336:1.03)*u+f*(1.36+v)-f*f*2.342;
   const size=(rail?.188:.124)*(.53+.91*v);
   occlusion=1-.963*step(1,.56,f);
   at(x,y,z,6.73*f+i,7.196*u+5.12*f,a*(1.31+f*4.71),()=>{
    draw(glassScale,0,0,0,size*.471,size,.022,i%3?i%4?alloy:0xf0ba59:h.color||0xe07229,6.52);
    if(i%3===1)draw(gem,0,0,.01,size*.183,size*.85,.038,0x88fff5,8.041)
   })
  }
 }
 const count=spend?(spark||snow?43:34):14;
 for(let j=0;j<count;j++){
  const a=(j%2?1:-1)*side,u=mod(h.s*.057+j*.618,1),v=mod(j*.3729+h.s*.113,1);
  const life=.265+.298*v;
  if(t>=life)continue;
  const f=t/life,glow=step(1,.61,f),drift=.28+.72*u;
  const dx=.24+.63*v+t*(3.46+7.52*u)*(1-.31*f);
  const x=q.x+a*dx;
  const z=travel*(1-exp(-(.37+1.02*v)*t))-(.49+.59*v)-t*(2.2+11.6*u);
  if(z>cam.z-.39)continue;
  const y0=low+.14*sin(5.35*j);
  const g=sub?-1.4:snow||sand?10.1:14.9;
  const y1=y0+(sub?2.2*u:1.43+v*7.34)*t-g*t*t;
  if(y1<0&&!sub)continue;
  const y=y1+height(D-z)-trackY+swell(x,z);
  occlusion=1-glow*(spend?.94:.67)*step(cam.z-.39,cam.z-2.37,z);
  const size=(.039+.084*drift)*glow;
  const s=sin(j*19+q.nose);
  if(j%6===0||spark||aerial){
   const amber=spark&&j%3||j%7===0;
   const c=amber?u>.58?0xfff2a4:0xff8827:u>.61?cream:0x5cfada;
   const stretch=.21+.62*(1-f)*v;
   rod([x,y,z],[x+a*stretch*.63,y+stretch*(.65-1.22*f),z+stretch],
    size*(spark?.407:.47),c,.098,5,8.045);
  }else if(sub){
   draw(softPuff,x,y,z,size*1.56,size*1.65,size*1.59,0xcaffff,8.39)
  }else if((snow||sand||wet)&&j%3===1){
   const r=size*(2.29+4.41*f);
   occlusion=1-(1-occlusion)*.67;
   draw(softPuff,x,y,z,r*1.36,r,r*1.94,sand?0xffcc82:0xe8f9ff,8.31)
  }else{
   at(x,y,z,j+7*t,4.6*t*s,a*(1.81*t-1.02),()=>{
    if(wet)draw(gem,0,0,0,size*.67,size*1.65,size,0xb9ecff,1.805);
    else if(snow)draw(softPuff,0,0,0,size*1.4,size,size*1.32,0xe9f8ff,8.352);
    else if(sand)draw(rock,0,0,0,size*1.4,size,size*1.81,0xf2bc69,7.12);
    else if(wood)box(0,0,0,size*.577,size*.52,size*(s+3.67),u<.32?0x874a28:0xf1b671,3.04);
    else if(k==='produce')draw(fleck,0,0,0,size,size*1.41,size*1.23,u>.54?0xffca27:0xd23b11,4.17);
    else if(k==='ice')draw(iceSlab,0,0,0,size*1.54,size*2.91,size,0xb8f7ff,2.64);
    else draw(rock,0,0,0,size*1.94,size*1.88,size*1.21,q.kind==='salt'?0xffe9c2:u<.32?0xff6421:0x4e332c,3.45)
   })
  }
 }
 occlusion=mask;layer=back
}
