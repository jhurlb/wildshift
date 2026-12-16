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
const breakable=new Set([
 'snowman','pallet','reels','pipes','salt','basalt','ice','snowBank','castle','planks',
 'board','cooler','tubes','stall','cart','work','scaffold','gantry','steam','snowGate',
 'timber','iceGate','awning','sign','feeder','sleepers','sled','log','driftwood'
]);
function deflect(h,nose,spend){
 const kind=contactModel(h,nose),sound=contactSounds[kind]||'metal';
 const x=actorX(h,nose);
 // Favour the open shoulder. In a pair, steer clear of the neighbour,
 // including a rival kart staggered just behind this row.
 let side=h.l||Math.sign(x-runner.x)||((h.variant||0)%2?1:-1);
 if(!h.l&&hazards.some(o=>o!==h&&!o.hit&&o.l===side&&abs(obstacleS(o)-nose)<8))side=-side;
 const q={kind,sound,side,spend,at:elapsed,d:D,x,nose,h:{...h}};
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
function drawDeflections(){
 railHeat.power=0;
 for(const q of line.impacts){
  const t=elapsed-q.at;
  if(t<0||t>=contactLife)continue;
  if(q.kind==='balloon')balloonDeflection(q,t);
  else if(q.kind==='train')railDeflection(q,t);
  else collisionBody(q,t);
  if(t<.57)impactWake(q,t)
 }
}

// A short compression and release of the chase camera. Evaluate it from
// the impact time so pausing, scrubbing and replaying have the same pose.
function impactCamera(slope){
 if(!line.impacts.length)return;
 for(const q of line.impacts){
  const t=elapsed-q.at;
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
 const airborne=k==='bird'||k==='plane'||k==='pilot';
 const low=h.id===5||h.id===9||k==='floats';
 // Transfer part of the closing momentum to a free body. Drag on
 // clothing and water sheds it quickly. Trees and moorings stay put.
 const carry=airborne?.91:low?.84:k==='kart'?.69:k==='boat'&&h.drive?.41:0;
 const glide=carry*(travel+q.nose-s)*exp(-3.91*t);
 const passed=D-s-glide;
 const depth=obstacleDepth(h);
 if(!q.parts&&passed>depth+cam.z+1.2)return;
 const push=1-exp(-10*t-.246*travel);
 const kick=push*(1-.5*push)*2,hit=kick*step(.43,.12,t);
 const actor=k==='guest'||k==='parasol'||k==='rescue'||k==='fire'||k==='stop'||k==='well';
 const model=actor?{...h,brace:hit,call:q.at-.144}:h;
 const gap=step(max(1.2,cam.z-4.6),cam.z-1,passed-depth*.52);
 const grade=tilt(s),x=actorX(h,s),y=height(s)-trackY;
 // A change of pivot keeps tyres, keels, roots and feet in contact.
 function move(dx,dy,dz,pitch,yaw,roll,py=0,pz=0,fade=gap){
  if(fade>=1)return;
  const before=occlusion;
  occlusion=fade;
  at(x,height(s+glide)-trackY,passed,grade,0,0,()=>{
   at(dx,py+dy,pz-dz,pitch,yaw,roll,()=>{
    at(0,-py,-pz,-grade,0,0,()=>at(-x,-y,s-D,0,0,0,()=>hazard(model,s)))
   })
  });
  occlusion=before
 }
 switch(k){
  case 'bird':case 'pilot':case 'plane':{
   const wing=k==='plane';
   move(a*push*2.46,push*(wing?2.71:2.39),.5*kick,
    -.51*hit,a*.48*push,-a*(wing?.74:.96)*hit,wing?2.64:1.47);
   break
  }
  case 'jelly':case 'turtle':case 'ray':{
   const dive=k==='turtle',ray=k==='ray';
   move(a*push*(ray?1.84:2.31),(dive?-1.49:ray?1.14:.79)*push,.11*push,
    (dive?.58:-.38)*hit,a*.71*push,-a*(ray?.94:.46)*hit,dive?1:ray?2.33:1.5);
   break
  }
  case 'guest':case 'parasol':case 'rescue':{
   if(k==='guest')move(a*push*1.697,.104*sin(PI*push),.16*push,0,a*hit*.579,0);
   else move(0,0,0,0,0,0);
   break
  }
  case 'surfer':case 'boat':case 'porpoise':case 'floats':{
   const boat=k==='boat',dive=k==='porpoise'||k==='floats';
   const slide=boat?h.drive?2.17:.53:dive?.47:2.06;
   const dx=a*slide*push,dz=(boat?.43:.17)*push;
   const rise=h.id===9?boreLevel(x+dx,passed-dz)-boreLevel(x,D-s):0;
   move(dx,rise+(dive?-.99:boat?.21:.43)*hit,dz,(dive?.42:-.21)*hit,
    a*hit*(boat?.32:.53),a*hit*(boat?.32:.48),0,boat?-1.29:0,boat?max(gap,.94*step(.18,3.27,passed)):gap);
   break
  }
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
  case 'kart':
   move(a*push*2.44,.071*hit,1.27*hit,.047*hit,-a*push*1.58,a*.095*hit);
   break;
  case 'tram':case 'car':case 'engine':case 'bus':case 'pursuit':case 'stop':case 'fire':{
   const rail=k==='tram',parked=k==='fire'||k==='stop',car=k==='car';
   // Brake the consist along its rails. A road vehicle yaws at the
   // rear axle. Keep the pump, its crew and the street facade together.
   const turn=rail||parked?0:car?.37:.07;
   const fade=clamp(.015+t*3.61+max(0,passed)*.073);
   const subject=laneSubject,pass=layer;
   laneSubject=4+2*(h.l+1);layer=2;
   move(parked?0:a*push*(rail?.064:car?.82:.28),parked?0:hit*(rail?.105:.16),
    parked?0:push*(rail?1.38:.95),parked?0:-hit*(rail?.02:.054),a*turn*push,
    parked?0:-a*hit*(rail?.046:.139),0,-min(depth*.59,4.17),max(gap,fade));
   laneSubject=subject;layer=pass;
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
  case 'pallet':
   if(abs(abs(x)-.623)<.01&&abs(z)>.86)return 3;
   return y<.259?0:y<1.257?1:2;
  case 'reels':
   if(y<.531||z>.301||abs(x)>.911)return 0;
   return 2+Math.round(x/.683);
  case 'pipes':return y<.156?0:y<.42?1:2;
  case 'salt':case 'basalt':case 'ice':
   if(y<.077)return 0;
   return x<-.36?1:x>.36?2:y<.94&&!q.h.type?3:4;
  case 'snowBank':case 'castle':case 'planks':
   return 1+(x<-.21?0:x>.21?1:2)+(y>.34?3:0);
  case 'board':case 'cooler':
   if(y<.04)return 0;
   return mesh===sphere&&x>.45?2:z>.227&&x<-.435?3:1;
  case 'tubes':
   if(y<.053)return 0;
   if(x<0)return mesh===sphere?2:x<-.56?1:3;
   return 4+clamp(Math.round((y-.155)/.211),0,2);
  case 'stall':case 'cart':
   if(mesh===fleck&&y<1.45||q.h.chapter===11&&(mesh===pebble||y>.54&&y<.67&&abs(x)<.939))
    return 4+Math.round((x+1)*4.8)+(z<0?12:0);
   if(y>2.32)return 2;
   return 1;
  case 'work':
   if(abs(x)>1.51||y<.05)return 0;
   return z>.192?1:x<-.46?2:x>.46?3:4;
  case 'scaffold':
   return abs(x)<1.273&&z>.153&&y<2.287?1:0;
  case 'gantry':case 'steam':case 'snowGate':case 'timber':case 'iceGate':case 'awning':
   if(q.kind==='snowGate'&&raceBanner.includes(mesh))return 1;
   return y>=1.61?1:0;
  case 'sign':return y>.183?1:0;
  default:return 1
 }
}
function looseParts(q){
 const cache=buildingBay,origin=M,prior=[occlusion,layer,laneSubject,animalPass,seed];
 const {x,nose:s}=q,angle=tilt(s);
 try{
  buildingBay=new Map();
  M=identity;
  at(0,0,0,-angle,0,0,()=>at(-x,trackY-height(s),s-D,0,0,0,()=>hazard(q.h,s)));
  const groups=[];
  for(const [mesh,{i,u}] of buildingBay){
   for(let p=0;p<i;p+=mesh.stride){
    const j=fractureGroup(q,mesh,u[p+3],u[p+7],u[p+11]);
    const c=(Math.round(255*u[p+12])<<16)|(Math.round(255*u[p+13])<<8)|Math.round(255*u[p+14]);
    const items=groups[j]??=[];
    items.push({mesh,m:u.slice(p,p+mesh.stride),c})
   }
  }
  return groups
 }finally{
  buildingBay=cache;M=origin;
  [occlusion,layer,laneSubject,animalPass,seed]=prior
 }
}
function drawPieces(items){
 const frame=M,part=[];
 for(const {mesh,m,c} of items){
  for(let j=0;j<=8;j+=4){
   const x=frame[j],y=frame[j+1],z=frame[j+2];
   for(let i=0;i<4;i++)part[j+i]=x*m[i]+y*m[i+4]+z*m[i+8];
   part[j+3]+=frame[j+3]
  }
  M=part;
  const fade=occlusion;
  if(m[16]>0&&m[16]<=1)occlusion=1-(1-fade)*(1-m[16]);
  draw(mesh,0,0,0,1,1,1,c,m[15],m[17],m[17],m[18]);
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
   case 'snowman':
    if(j===1){py=1.43;toss(.91,-a*2.31,.78)}
    else if(j===2){py=2.29;toss(.34,a*2.34,.94);rx*=.49}
    else{py=2.598;toss(1.33,a*.92,1.06);rz=spin*5.2}
    break;
   case 'pallet':
    py=j===1?.756:1.752;
    toss(j===1?.85:1.55,j===1?-a*1.96:a*2.23,j===1?.61:.82);
    rx*=.49;rz*=.58;break;
   case 'stall':case 'cart':
    if(j>=4){
     px=((j-4)%12)/4.8-1;py=k==='stall'?1.336:.56;
     toss(.65+1.28*abs(wobble),(px>0?1:-1)*(1.05+.86*abs(px)+.61*wobble),.8+.24*wobble)
    }else if(j===2){py=2.46;toss(.88,-a*.89,.52)}
    else{x=a*push*1.47;z=1.91*push;ry=a*push*.83;rz=-a*.093*hit;y=.094*hit}
    break;
   case 'gantry':case 'steam':case 'snowGate':case 'timber':case 'iceGate':case 'awning':case 'scaffold':case 'sign':
    py=k==='sign'?.26:k==='scaffold'?2.209:2.414;
    rx=(k==='sign'?-1.62:1.63)*hit;rz=a*.142*hit;
    y=hit*(k==='sign'?.18:k==='scaffold'?.16:.91);z=.43*hit;
    break;
   case 'log':case 'driftwood':case 'pipes':case 'feeder':case 'sleepers':case 'sled':
    py=k==='feeder'||k==='sleepers'?.71:.39;
    toss(k==='sled'?.51:.784,a*(j===2?-1:1)*1.735,.82);
    rx=spin*(k==='sled'?.62:3.72);ry=-x*.66;rz*=.61;break;
   case 'reels':
    px=(j-2)*.683;py=.787;toss(1.84-.89*abs(j-2),j===2?a*1.01:(j-2)*1.678,.94);
    rz=spin*3.81;break;
   case 'board':case 'cooler':case 'tubes':
    py=.309;px=pieces[0].m[3];toss(j===2?1.81:.77,dir*1.97,.91);
    if(k==='board'&&j===1)rz*=.38;
    if(k==='tubes'&&j>=4){x=(j-5)*1.47*spin;y*=1+.31*(j-4);rz=(j-4.75)*spin}break;
   default:
    px=pieces[0].m[3];py=pieces[0].m[7];
    toss((k==='castle'?.38:.82)+.43*abs(wobble),dir*(1.72+wobble*.43),.67+.21*wobble)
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
    else if(sand||snow)draw(rock,0,0,0,size*1.4,size,size*1.81,sand?0xf2bc69:0xe3faff,snow?2.69:7.12);
    else if(wood)box(0,0,0,size*.577,size*.52,size*(s+3.67),u<.32?0x874a28:0xf1b671,3.04);
    else if(k==='produce')draw(fleck,0,0,0,size,size*1.41,size*1.23,u>.54?0xffca27:0xd23b11,4.17);
    else if(k==='ice')draw(iceSlab,0,0,0,size*1.54,size*2.91,size,0xb8f7ff,2.64);
    else draw(rock,0,0,0,size*1.94,size*1.88,size*1.21,q.kind==='salt'?0xffe9c2:u<.32?0xff6421:0x4e332c,3.45)
   })
  }
 }
 occlusion=mask;layer=back
}
