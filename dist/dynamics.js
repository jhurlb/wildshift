'use strict';
// Fixed-substep cloth simulation. Webbing uses position constraints, while the
// ram-air cells share pressure along the wing and spring back under tension.
function newCloth(){
 return {
  wet:0,lastLift:0,liftRate:0,flutter:0,velocity:0,
  sides:signs.map(a=>({
   a,web:Array.from({length:7},(_,i)=>{
    const x=.151*a,y=-.173-i*.044,z=.137;
    return {x,y,z,px:x,py:y,pz:z}
   }),ribs:Array.from({length:11},()=>({lift:0,rate:0}))
  }))
 }
}
function clothStep(p,o,dt){
 const rig=p.cloth,flight=o.fly,board=o.snow+o.skate;
 const air=clamp(speed/29+.26*(line?.boost||0)),load=air*air*(1-.28*p.low),now=time;
 const soak=max((skyState.rain||0)*.9,o.swim,o.jet*.73,o.snow*.17,(o.surf||0)*.86);
 rig.wet=damp(rig.wet,soak,soak>rig.wet?1.86:.128,dt);
 const lift=p.jump*jumpHeight(o,1.9)+o.hop,rate=(lift-rig.lastLift)/dt;
 const impulse=clamp((rig.liftRate-rate)*.24,-1,1);
 rig.liftRate=rate;rig.lastLift=lift;
 const dtRatio=dt/(rig.prevDt||dt);rig.prevDt=dt;
 const gust=.7*sin(now*8.52)+.31*sin(now*22.51+1.62)+.21*sin(now*38.7);
 const pressure=load*(1+.44*flight)*(1-.42*rig.wet);
 rig.velocity+=dt*(166*(pressure*(.48+.3*gust)+impulse-rig.flutter)-11*rig.velocity);
 rig.flutter+=dt*rig.velocity;
 for(let {a,web,ribs} of rig.sides){
  const lateral=-p.roll*.76-.53*board+sin(now*2.7)*.183;
  const drag=dtRatio*exp(-dt*(8+8*rig.wet+4*pressure));
  for(let j=1;j<web.length;j++){
   let v=web[j],f=j/6;
   let wave=sin(now*18.26-j*.79+1.18*a)+.34*sin(now*35.4-j*1.17);
   let x=v.x+(v.x-v.px)*drag+dt*dt*(load*(lateral*12+wave*4+a*1.42));
   let y=v.y+(v.y-v.py)*drag+dt*dt*(-9.81-3*rig.wet-pressure*18*flight+pressure*wave*7+impulse*52);
   let z=v.z+(v.z-v.pz)*drag+dt*dt*(1.7+pressure*(23-14*flight+gust*3.2));
   v.px=v.x;v.py=v.y;v.pz=v.z;
   v.x=x;v.y=y;v.z=max(z,.13+.052*f)
  }
  for(let it=0;it<5;it++)for(let j=1;j<web.length;j++){
   let u=web[j-1],v=web[j],x=v.x-u.x,y=v.y-u.y,z=v.z-u.z;
   let k=(1-.044/max(.0001,Math.hypot(x,y,z)))*(j===1?1:.5);
   if(j>1){u.x+=k*x;u.y+=k*y;u.z+=k*z}
   v.x-=k*x;v.y-=k*y;v.z-=k*z
  }
  if(flight<.001)continue;
  for(let j=1;j<10;j++){
   let r=ribs[j],neighbors=ribs[j-1].lift+ribs[j+1].lift-2*r.lift;
   const target=pressure*sin(j*.1*PI)*(.056+.012*gust+.011*sin(23*now+a-j*.72)-.016*p.roll*a);
   r.rate+=dt*(358*(target-r.lift)+155*neighbors-18*r.rate);
   r.lift+=r.rate*dt
  }
 }
}
// Use the same surface function for hull movement, spray and water vertices.
function waveY(x,s,t){
 let z=-s;
 return .049*sin(.89*x+z*.71+t*2.44)+.029*sin(1.44*x-z*1.22+t*3.54)+.014*cos(x*3.03+z*2.19+t*5.33)
}
function waterTile(n,skin=false,rows=n){
 // Match all vertices shared by neighbouring tiles, including the tops
 // of the side walls. A straight cap would emerge through every trough.
 // The translucent sheet has the same central span plus two outer strips.
 const data=[],cols=n*4,wing=skin?10:0,w=cols+wing*2;
 const x=i=>!skin?i/cols-.5:i<wing?i/(wing*3)-.5:
    i>wing+cols?.5-(w-i)/(wing*3):((i-wing)/cols-.5)/3;
 const p=(i,j)=>[x(i),.5,j/rows-.5];
 for(let i=0;i<w;i++)for(let j=0;j<rows;j++)quad(data,p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),[0,1,0]);
 if(skin)return mesh(data);
 const wall=(v,b,direction)=>quad(data,[v[0],-.5,v[2]],[b[0],-.5,b[2]],b,v,direction);
 for(const a of signs){
  const col=a<0?0:w,row=a<0?0:rows;
  for(let j=0;j<rows;j++)wall(p(col,j),p(col,j+1),[a,0,0]);
  for(let i=0;i<w;i++)wall(p(i,row),p(i+1,row),[0,0,a])
 }
 quad(data,[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5],[0,-1,0]);
 return mesh(data)
}
const seaSurface=[waterTile(7),waterTile(15),waterTile(25)];
// Keep every shared edge vertex. Only the interior wave rows drop out
// beyond the detailed banks, where each ten-metre bay is a few pixels.
const farWater=[waterTile(7,false,1),waterTile(11,false,1),waterTile(15,false,1)];
// Only the free surface is translucent. Draw it after all opaque geometry.
const seaGlass=waterTile(15,true);
function waterline(){
 const {dive,bore}=courseAt(D);
 if(D<dive-144||D>bore+30)return;
 const y=height(dive-5)-trackY;
 for(let s=max(dive+5,floor((D-11)/10)*10+5);s<min(bore,D+138);s+=10){
  draw(seaGlass,0,y-.62,D-s,126,1.24,10,0x137689,2.23)
 }
}
let tracks=[],vortices=[];
// Four samples of the real hull trail supply the water's foam mask.
// Interpolate by distance instead of age so it follows a turn at any speed.
function bindWash(depthOnly=false){
 const {dive,bore,beach}=courseAt(D);
 // Displace the depth pass with the same swell as the visible water.
 // A flat shadow caster would darken the moving trough underneath it.
 if(!expedition){
  uniform('boreBounds',[D-bore,beach-D,boreEvent()]);
  if(D>bore-245&&D<beach+90)uniform('boreShape',boreShape())
 }
 if(depthOnly)return;
 uniform('reefEnds',[dive-D,bore-D,expedition||D<dive-144||D>bore+30?0:height(dive-5)-trackY]);
 if(skyState.submerged>0&&typeof animalContact!=='undefined')uniform('animalContact[0]',animalContact);
 const last=tracks.at(-1);
 if(!last||last.k!==3&&last.k!==9||D-last.s>7){
  uniform('stern',[0,0,9]);return
 }
 let j=tracks.length-1,z=1;
 for(const name of ['stern','trailA','trailB','trailC']){
  while(j>0&&tracks[j-1].k===last.k&&D-tracks[j-1].s<z)j--;
  const a=tracks[j],b=j>0&&tracks[j-1].k===last.k?tracks[j-1]:a;
  const t=clamp((z-D+a.s)/max(.001,a.s-b.s));
  uniform(name,[mix(a.x,b.x,t),mix(a.slide,b.slide,t),D-last.s]);
  z+=2
 }
}
const jets=[[],[]];
function resetTrails(){tracks=[];vortices=[];for(const trail of jets)trail.length=0}
// Store the exhaust positions after banking and trim, so bubbles left
// behind during a lane change never swivel with the shoulders.
function nozzleTrace(){
 for(const a of signs){
  const trail=jets[(a+1)/2];
  if(trail.at(-1)?.t===time)continue;
  const pos=i=>M[i+3]+M[i]*a*.628-M[i+1]*.117;
  trail.push({x:pos(0),y:pos(4)+trackY,s:D-pos(8),t:time})
 }
}
function scooterWash(){
 const {dive,bore,inletRate,outletRate}=courseAt(D);
 const inlet=(D-dive+5)*inletRate-5,outlet=(bore-D)*outletRate;
 const level=height(dive-5),oldLayer=layer,fade=occlusion;
 layer=2;
 for(const a of signs){
  const trail=jets[(a+1)/2];
  while(trail.length&&(D-trail[0].s>8||time-trail[0].t>.32))trail.shift();
  if(!trail.length)continue;
  // Spread emissions by distance, including at frame rates below 60 Hz.
  // An index stays with its bubble for the whole life of the plume.
  let k=trail.length-1;
  const last=trail[k],n=floor(last.s*10);
  for(let j=0;j<48;j++){
   const i=n-j,s=i*.1,d=last.s-s;
   if(k&&d>0)while(k>0&&trail[k-1].s>s)k--;
   const p=trail[k],u=trail[k-1]||p;
   const w=u===p?1:clamp((s-u.s)/max(.01,p.s-u.s));
   const age=max(time-mix(u.t,p.t,w),d/speed),f=step(.01,.98,d/4.6);
   const weight=step(4.5,1.2,d)*step(.31,.07,age);
   if(weight<=0)continue;
   const x=mix(u.x,p.x,w)+a*.21*f;
   const y=mix(u.y,p.y,w)+f*.39+age*.55;
   if((inlet<44||outlet<48)&&i%3===0&&s>=trail[0].s-.11)
    surfaceFan(a,s,x,y,age,level,weight);
   const wet=step(-.076,.255,level-y);
   if(wet<=0)continue;
   for(let h=0;h<1+floor(1.25*geomDetail);h++){
    const phase=i*2.4+a*1.27+time*6.2+h*3.21;
    const variation=.5+.5*sin(i*12.77+h*2.58+a);
    const radius=(.087+.093*variation)*(1.+1.54*f);
    const r=(.027+.05*variation)*(.96+.24*f)*wet;
    let z=D-s+.12*cos(i*1.63+h);
    occlusion=1-.86*wet*weight;
    draw(gem,x+radius*sin(phase),y-trackY+radius*cos(phase),z,r*1.05,r,r*1.22,0xb9efff,8.38)
   }
   if(j%4===0){
    const r=(.19+.267*f)*wet;
    occlusion=1-.248*wet*weight;
    draw(softPuff,x,y-trackY,D-s,r,r*.81,1.61*r,0xa7eaff,8.32)
   }
  }
 }
 // At the surface entrained air rises past the lens in a pair of plumes.
 const plunge=step(5,19,inlet)*step(60,27,inlet);
 const rise=step(39,18,outlet)*step(-5,11,outlet);
 const strength=max(plunge,rise);
 if(strength>.001){
  for(let i=0;i<34+92*geomDetail;i++){
   const a=i%2?1:-1,z=mod(D+i*.81834,11)-6;
   const y=level-mod(i*7.367-time*(1.25+.7*sin(i)),5.3);
   const x=runner.x+a*(.81+2.2*mod(i*.8873,1))+.23*sin(i+time*3.);
   const r=(.044+.035*sin(i*16.17))*strength;
   occlusion=1-.88*strength*step(5.,2.,z);
   draw(gem,x,y-trackY,z,r*1.14,r,r*1.18,0xeaffff,8.38)
  }
 }
 layer=oldLayer;occlusion=fade
}
function wingTip(a,Q){
 const pos=i=>M[i]*Q[0]+M[i+1]*Q[1]+M[i+2]*Q[2]+M[i+3];
 const s=D-pos(8);
 let v={x:pos(0),y:pos(4)+trackY,s,t:time};
 if(a===-1){
  if(vortices.length&&vortices.at(-1).t===time)return;
  vortices.push({t:time,left:v})
 }else if(vortices.length)vortices.at(-1).right=v
}
// Refractive-looking shell and a pair of counter-rotating currents. All
// sparks and their trailing fragments are world-space, depth-tested meshes.
const shieldGlass=globe(25,true);
function shieldShape(p,o){
 const prone=clamp(o.air+o.fly),seat=clamp(o.kart+o.atv);
 const lift=o.hop+jumpHeight(o)*p.jump;
 const y=1.10+.25*o.jet+(o.surf||0)*(p.ride.heave+.04)+.18*o.atv-.21*seat+.43*prone-.37*p.low*(1-prone)-.11*o.snow;
 const w=1.015+.42*prone+.27*seat+.17*(o.snow+o.skate);
 const h=1.184-.395*prone-.164*seat-.32*p.low*(1-prone);
 const d=1.016+.51*prone+.64*o.jet+.573*seat+.225*(o.snow+o.skate)+.342*(o.surf||0)+.18*p.low;
 // Follow the hull through the chop and keep the crown below the sightline.
 // The Frontier airboat shares the jet rig but has a taller seating position.
 const ski=o.wild?0:o.jet;
 const radius=.88-.135*p.low;
 return {y:mix(y,radius+p.ride.heave,ski)+lift,w,h:mix(h,radius,ski),d,ski}
}
function fieldEffect(p,o){
 const {y,w,h,d,ski}=shieldShape(p,o);
 const preview=mode==='shields',full=preview||p.shield,life=full?1:step(0,.47,p.inv);
 const clock=preview?shieldTime:time,style=shieldIndex();
 const pulse=preview?0:full?1-step(0,.49,elapsed-p.charged):step(1.29,1.65,p.inv);
 const r=1+mix(.14,.032,ski)*pulse+.018*sin(clock*5.2);
 const power=(full?1:.39+.11*cos(p.inv*18))*life;
 if(style){
  styleShield(style,w,h,d,y,r,clock,pulse,power);
  if(pulse<.01)return
 }
 // Keep the top arc clear of a prone rider's view.
 const clear=max(ski,o.swim,.87*(o.wild?o.jet:0));
 const color=(Math.round(power*(style?pulse:1)*255)<<16)+(Math.round(pulse*255)<<8)+(full?255:0);
 draw(shieldGlass,0,y,0,2*w*r,2*h*r,2*d*r,color,8.55+clear);
 if(style)return;
 for(let a of signs){
  for(let j=0;j<17;j++){
   const t=clock*(1.86+.31*cos(j*1.6))*a+j*2.39996;
   const v=(.796-.24*clear)*sin(.87*t+j*.34)-.14*clear,q=sqrt(1-v*v);
   const x=w*q*r*cos(t),z=d*q*r*sin(t);
   const size=(.025+.03*(.5+.5*sin(j*6.7+clock*7.7)))*power;
   at(x,y+h*v*r,z,.22*t,-t,.4*t,()=>{
    draw(gem,0,0,0,size,size*1.47,size*2.41,j%4===0?cream:a===1?0x5ffff3:0x32baff,-.53)
   })
  }
 }
}
function shieldTrail(p,o,dt){
 const {y,w,h}=shieldShape(p,o);
 const burst=elapsed-p.charged<.24;
 let n=floor((burst?171:shieldStyle?30:68)*dt+Math.random());
 while(n-->0){
  const a=signs[floor(Math.random()*2)],t=Math.random()*TAU;
  const r=.39+.57*Math.random();
  particles.push({x:p.x+a*w*(.691+.265*r),y:y+h*.43*sin(t),s:D-.138,
   vx:a*(.4+1.65*r),vy:1.5*cos(t)+.829,vz:-speed*.55,
   sz:.019+.044*r,c:r>.71?0x7dfff9:0x25caff,life:.136+.154*r,spark:true})
 }
}
function snowTrace(p,dt,turn=null){
 const last=tracks.at(-1),r=p.ride,sled=!!turn;
 const load=sled?r.load:p.pressure,edge=sled?-r.bank:p.edge;
 const bearing=sled?r.yaw+turn.crab:p.bearing,reach=sled?1.084:.51;
 const cs=cos(bearing),sn=sin(bearing),grade=sled?cos(tilt(D)):1;
 const s=D-reach*cs*grade,x=p.x+reach*sn;
 if(!last||s-last.s>.154){
  const cut={x,s,t:time,k:2,edge,slide:load,sled};
  if(sled){
   // Follow the heel of each steering ski. During a turn its arc differs
   // from the centre belt by both the wheelbase and the steering input.
   const angle=bearing-.389*turn.steering;
   cut.tipX=p.x-.791*sn+.527*sin(angle);
   cut.tipS=D+(.791*cs-.527*cos(angle))*grade;
   cut.dx=.47*cs;cut.ds=.47*sn*grade
  }
  tracks.push(cut)
 }
 // Crystals leave the trailing edge tangent to the turn. A heavier
 // landing throws powder off both edges at once.
 const land=clamp(p.land*5.9);
 for(let a of signs){
  const cut=load*clamp(.43-a*edge*1.1);
  let n=floor(dt*(18+geomDetail*22+(cut+land)*361)+Math.random());
  while(n-->0){
   const r=Math.random(),k=Math.random(),dust=r<.47;
   const strength=.156+1.13*cut+.91*land;
   const life=.155+.21*k;
   particles.push({x:x+a*((sled?.249*cs:.117)+.053*k),s:s+.19-r*.39+(sled?a*.249*sn*grade:0),y:.071,
    vx:a*(1.48+7.61*k)*strength+(sled?p.lineV:p.snowV)*.391,vy:.51+(3.3+5.38*r)*strength,vz:-speed*(.42+.245*r),
    life,age:0,sz:dust?(.217+.298*k)*(.74+.37*strength):.018+.054*k,c:r<.28?0xc7e2fc:r<.66?0xe2faff:0xffffff,powder:true,dust})
  }
 }
}
function groove(u,v,w){
 const edge=p=>p.sled?0:.135*p.edge,x=p=>p.x+edge(p);
 const point=(p,a,y)=>[x(p)+a,height(p.s)-trackY+y,D-p.s];
 if(v.sled){
  // A wide compacted belt between two narrow ski cuts.
  beam(point(u,0,.011),point(v,0,.011),.534*w,0x9cbcd9,cube,.017,2.63);
  for(const a of signs){
   const ski=p=>{
    const s=p.tipS+a*p.ds;
    return [p.tipX+a*p.dx,height(s)-trackY+.013,D-s]
   };
   beam(ski(u),ski(v),.116*w,0xb2cfe6,cube,.016,2.63)
  }
  return
 }
 const width=(.238-.125*abs(v.edge)+.11*v.slide)*w;
 // A packed bed with a sharp edge and two uneven lips of displaced snow.
 beam(point(u,0,.011),point(v,0,.011),width,0x90b1d1,cube,.014,2.63);
 for(let a of signs){
  const side=a*width*.51,cut=clamp(.5-a*v.edge);
  const lip=w*(.022+cut*v.slide*.109);
  rod(point(u,side,.022),point(v,side,.022),lip,cut>.44?0xe3f5ff:0xb9d8f5,1,5,2.62)
 }
}
// Loose grit comes off the single back tire. A loaded turn cuts a
// darker furrow in soil. Smooth pavement only throws water when wet.
function cycleTrace(i,p,dt){
 const dirt=i===6||i===8,moto=i===6,wet=skyState.wet;
 if(!dirt&&wet<.17)return;
 const r=p.ride,load=clamp(r.load+.47*r.impact);
 const rear=moto?.714:i===1?.541:.59;
 const x=p.x+rear*sin(r.yaw),s=D-rear*cos(r.yaw)*cos(tilt(D));
 if(dirt&&load>.086){
  const last=tracks.at(-1);
  if(!last||s-last.s>.154)tracks.push({x,s,t:time,k:8,cycle:true,moto,slide:load})
 }
 const damp=wet>.23;
 const force=dirt?.23+.77*load:wet*(.51+.49*load);
 let n=floor(dt*force*(38+39*geomDetail)+Math.random());
 while(n-->0){
  const q=Math.random(),wind=Math.random()-.5;
  const dust=dirt&&!damp&&q<.31;
  const color=dirt?(moto?0x9e7361:0x9e8460):0xb6d8ef;
  particles.push({x,y:.027,s,vx:.291*p.lineV+wind*3.661,vy:.33+1.241*q+1.039*load,
   vz:-speed*(.29+.216*q),life:.136+.064*q,sz:dust?.109+.194*q:.019+.036*q,
   c:color,powder:dust,dust,age:0,chip:!dust&&dirt,droplet:!dirt})
 }
}
// Each edge records its own contact after ankle IK, just as the underwater
// wash samples the two nozzles. A lifted skate leaves a gap in its track.
function bladeTrace(a){
 let mark=tracks.at(-1);
 if(!mark?.blades||mark.t!==time){
  mark={s:D,t:time,k:7,blades:true};
  tracks.push(mark)
 }
 const [x,y,z]=pointInFrame(M,[0,-.119,.139]),s=D-z;
 const pressure=step(.056,.008,y+trackY-height(s));
 if(pressure)mark[a]={x,s,pressure}
}
function iceCuts(u,v,w){
 const prev=occlusion;
 for(const a of signs){
  const p=u[a],q=v[a];
  if(!p||!q)continue;
  const load=w*min(p.pressure,q.pressure);
  const point=b=>[b.x,height(b.s)-trackY+.007,D-b.s];
  occlusion=1-.796*load;
  beam(point(p),point(q),.031,0xceeff7,cube,.009,1.805);
  const size=.063*load;
  if(cos(q.s*3.92)>.247)
   draw(gem,q.x+.093*a,.043+.137*(1-w),D-q.s,size,size*.813,size*1.44,0xd6f3fe,1.805)
 }
 occlusion=prev
}
function trailTick(o,dt){
 const p=runner,r=p.ride;
 if(p.jump>=.03||o.hop>=.11)return;
 if(o.surf>.91){boreTrace(p,dt);return}
 if(o.snow>.93&&o.id===2){snowTrace(p,dt);return}
 if(o.index===10)return; // The ice blade itself records each edge.
 if(o.wild&&(line.grind>.006||abs(line.kickY||0)>.012))return;
 if(o.wild?.cycle){cycleTrace(o.index,p,dt);return}
 const turn=o.wild?frontierSteering(p,o):null;
 if(o.index===9){snowTrace(p,dt,turn);return}
 const jet=o.wild?.water||o.jet>.93&&o.id===3,atv=o.atv>.94,kart=o.kart>.93&&!jet;
 const skating=o.skate>.93||o.inline>.93;
 if(!(jet||atv||kart||skating))return;
 // Take a course-space print of the stern or rear axle. Keep each print
 // fixed to its surface, including when the chassis changes heading.
 const yaw=r.yaw+(turn?turn.crab:o.skate>.93?.155*p.low:0),sn=sin(yaw),cs=cos(yaw);
 const kayak=o.index===3,tube=o.index===4||o.index===2,salt=o.index===5,board=o.index===11;
 const back=kayak?1.134:tube?1.034:jet?.96:salt?.59:board?.41*1.34:atv?.658:kart?.671:.41;
 const track=kayak?.309:tube?.818:jet?.426:salt?.919:board?.216:atv?.656:kart?.688:.175;
 const grade=o.wild?.grade?cos(tilt(D)):1;
 const s=D-back*cs*grade,x=p.x+back*sn,impact=r.impact;
 const dx=track*(board?cos(yaw+r.steer*.204):cs);
 const dz=track*(board?sin(yaw+r.steer*.204):sn)*grade;
 const slide=clamp(r.load+.21*p.low+.32*impact),last=tracks.at(-1);
 if(!skating&&(!last||s-last.s>.158)){
  const mark={x,s,t:time,k:o.id,slide,turn:r.bank,dx,ds:dz,grade:o.index===4};
  if(salt){mark.bowX=p.x-1.04*sn;mark.bowS=D+1.04*cs}
  tracks.push(mark)
 }
 for(let a of signs){
  const outside=clamp(-a*r.bank),cut=slide*(.33+.91*outside);
  const sx=x+a*dx,ds=s+a*dz;
  if(jet){
   const power=(.28+cut+.73*impact)*(kayak?.536:o.index===4?.783:1);
   const rate=(94+87*detail)*(1+.68*power)*(kayak?.68:1);
   let n=floor(dt*rate+Math.random());
   while(n-->0){
    const v=Math.random(),f=Math.random(),mist=v<.36;
    const x=sx+a*(v-.5)*.137,s=ds+.9*v;
    const b={x,y:.054+waveY(x,s,time),s,wash:true,
     vx:p.lineV*.46+a*(2.3+5.7*power*f),vy:1.51+6.15*power*f,vz:-speed*(.7+.133*v),
     life:.15+.12*f,sz:mist?.147+.207*f:.01+.039*f,
     c:mist?0xb6dee5:f>.63?0xe0faff:0x99cedc};
    if(mist){b.powder=b.dust=true;b.age=0}else b.droplet=true;
    particles.push(b)
   }
  }else if(atv){
   let n=floor(dt*(48+46*detail+cut*147+84*impact)+Math.random());
   while(n-->0){
    const v=Math.random(),f=Math.random(),dust=v<.34;
    particles.push({x:sx+a*(f-.5)*.29,s:ds,y:.058,vx:a*(.68+2.11*v+cut*3.1)+.54*p.lineV,
     vy:1.14+1.86*v+cut*2.56+1.24*impact,vz:-speed*(.49+.24*v),life:.14+.11*f,
     sz:dust?.133+.176*f:.019+.05*f,c:v<.54?0xb79469:v<.8?0xe9bf84:0xf1d2a3,chip:!dust,powder:dust,dust,age:0})
   }
  }else if(salt){
   if(Math.random()<dt*(14+67*cut)){
    const q=Math.random();
    particles.push({x:sx,y:.031,s:ds,vx:.183*p.lineV+a*(.45+1.24*q),vy:.46+.88*q+1.11*cut,
     vz:-speed*.417,life:.117+.073*q,sz:.026+.028*q,c:q<.5?0xe2ddc6:0xfaf7ed,chip:true})
   }
  }else if(kart||skating){
   const wet=skyState.wet>.26;
   if(!wet&&cut<.27)continue;
   if(Math.random()<dt*(wet?38+36*cut:cut*39)){
    const v=Math.random();
    particles.push({x:sx,y:.043,s:ds,vx:a*(.62+v*2)*cut+.38*p.lineV,vy:.52+v*1.21,vz:-speed*.41,
     life:.128+.072*v,sz:.016+.032*v,c:wet?0xb3e6f6:kart?0x242528:0xc59660,chip:true})
   }
  }
 }
}
function drawTrails(){
 if(jets[0].length)scooterWash();
 while(tracks.length&&(D-tracks[0].s>10||time-tracks[0].t>.68))tracks.shift();
 while(vortices.length&&time-vortices[0].t>.29)vortices.shift();
 for(let i=1;i<vortices.length;i++){
  for(let side of ['left','right']){
   let u=vortices[i-1][side],v=vortices[i][side];
   if(!u||!v)continue;
   let point=h=>[h.x+.049*sin(21*h.t),h.y-trackY+.47*(time-h.t),D-h.s];
   let w=step(.29,.04,time-v.t);
   if(w>.02)rod(point(u),point(v),.021*w,0xd6f8ff,1.045,5,-1.3)
  }
 }
 for(let i=1;i<tracks.length;i++){
  let u=tracks[i-1],v=tracks[i];
  if(v.k!==u.k||v.s-u.s>max(.7,speed*(v.blades?.057:.02)))continue;
  let jet=v.k===3,snow=v.k===2,w=step(9,3,D-v.s);
  if(w<.001)continue;
  if(snow){groove(u,v,w);continue}
  if(v.blades){iceCuts(u,v,w);continue}
  if(v.cycle){
   const point=p=>[p.x,height(p.s)-trackY+.009,D-p.s];
   const old=occlusion;
   occlusion=1-.683*w*min(v.slide,u.slide);
   beam(point(u),point(v),v.moto?.137:.089,v.moto?0x422e24:0x583922,cube,.011,3.27);
   occlusion=old;continue
  }
  if(v.bowS!==undefined){
   // Salt-crust impressions follow the yacht's three tire contacts.
   const old=occlusion;
   occlusion=1-w*(.249+.166*v.slide);
   for(let a=-1;a<=1;a++){
    const point=p=>{
     const s=a?p.s+a*p.ds:p.bowS;
     return [a?p.x+a*p.dx:p.bowX,height(s)-trackY+.008,D-s]
    };
    beam(point(u),point(v),a?.132:.089,0xb8b6aa,cube,.011,3.27)
   }
   occlusion=old;continue
  }
  for(let a of signs){
   if(jet){
    // The sheet below handles aerated water. Reserve geometry for spray
    // thrown out of the water, with a stronger lip on the outside of a turn.
    const age=time-v.t,cut=v.slide*max(0,-a*v.turn);
    const x=v.x+a*(v.dx+age*(4.67+3.1*cut)+.064*sin(v.s*7.74));
    const z=D-v.s-a*v.ds;
    const spray=.096+.146*cut+.014*sin(v.s*2.51);
    // The whitewater reach drops almost a metre across a wake.
    const y=waveY(x,D-z,time)+spray*.63+(v.grade?height(D-z)-trackY:0);
    if(sin(v.s*16.2+a)>.12){
     const old=occlusion,prev=layer;
     layer=2;occlusion=.61;
     draw(softPuff,x,y,z,.263*w,spray*1.6*w,.323*w,0xb7e6f4,8.31);
     layer=prev;occlusion=old
    }
   }else if(v.k===8){
    for(let j of [0,1]){
     const point=p=>[p.x+a*(p.dx+.094*j),height(p.s+a*p.ds)-trackY+.011+j*.013,D-p.s-a*p.ds];
     beam(point(u),point(v),(.172-.118*j)*w,j?0xf1d399:0xa37949,cube,.022,3.27)
    }
   }else if(v.k===6&&v.slide>.26){
    const point=p=>[p.x+a*p.dx,height(p.s+a*p.ds)-trackY+.01,D-p.s-a*p.ds];
    const rubber=w*(.06+.124*clamp(.39-a*v.turn))*step(.26,.72,v.slide);
    beam(point(u),point(v),rubber,0x16181a,cube,.012,3.27)
   }
  }
 }
}
