'use strict';
// Load the controls on the opening surge, then settle into a speed
// stance. Weight comes off before the release, duck or aerial catch.
function waterBoostContact(o){
 const ride=o.id===3?o.jet:o.id===5?o.swim:o.id===9?o.surf:o.id===8?o.atv:o.id===4?o.skate:0;
 return step(.62,.992,ride)*step(.584,.023,o.hop)*step(.49,.018,o.gather||0)
}
function waterBoostPose(m,p,o){
 if(o.studio||o.neutral||p.fall)return;
 const power=waterBoostContact(o)*line.thrust*step(.467,.052,p.low)*step(.429,.023,p.jump);
 if(power<.001)return;
 const t=boostSeconds-line.surge;
 const load=m.waterLoad=power*(1+.321*step(.053,.211,t)*step(.667,.253,t));
 const cycle=sin(t*8.76+.23);
 if(o.id===3){
  // Keep a firm seat. The hands stay on the bars as the chest comes
  // forward over them, with a second response when the hull lands.
  m.lean-=load*(.147+.051*m.r.impact);
  m.roll-=load*.046*m.r.bank
 }else if(o.id===5){
  // One hard scissor kick into the surge, then streamline both fins.
  m.finDrive=1+power*mix(.409,-.544,step(.253,.971,t));
  m.lean-=.084*load;
  m.roll+=.065*power*sin(t*4.38)
 }else if(o.id===8){
  // Take some weight on the pegs without detaching from the saddle.
  m.hips+=load*(.024+.009*cycle);
  m.lean-=load*(.173+.046*m.r.impact);
  m.shoulder-=.058*power*m.r.steer
 }else{
  const surf=o.id===9;
  const pump=m.waterPump=surf?sin(7.77*t+.286):.21*cycle;
  const weight=load*(.87+.268*pump);
  m.hips-=weight*(surf?.117:.107);
  m.lean-=weight*(surf?.177:.242);
  m.spine=(m.spine||0)-weight*(surf?.138:.171);
  m.shoulder-=weight*(surf?.067:.184);
  m.roll+=.074*power*m.r.bank+(surf?.064*pump*power:0)
 }
}
function waterBoostArms(m,o,a,hand,elbow){
 const w=m.waterLoad;
 if(o.id===4){
  // The low front arm covers the forward knee, the rear arm tucks
  // into the slipstream. Open up to counter a lane change.
  const k=clamp(w*(.873-.327*m.effort));
  hand[0]=mix(hand[0],a*(a>0?.519:.431),k);
  hand[1]=mix(hand[1],a>0?.243:.159,k);
  hand[2]=mix(hand[2],a>0?-.317:.417,k);
  elbow[0]+=a*.222*k
 }else if(o.id===9){
  hand[0]-=.047*w*a;
  hand[1]+=w*(.136*a-.102+.098*m.waterPump);
  hand[2]-=.142*w*a;
  elbow[0]+=a*.132*w;
  if(m.gear[a]){
   const knee=mount(m.gear.hip,...m.gear[a].B);
   const clear=step(.422,.116,Math.hypot(hand[1]-knee[1],hand[2]-knee[2]))*clamp(w);
   hand[0]+=a*clear*clamp(.247+a*(knee[0]-hand[0]),0,.33);
   hand[1]+=.171*clear;elbow[0]+=.38*clear*a
  }
 }else elbow[0]+=a*w*(o.id===5?.077:.156)
}

// Use the actual wet prints, rear axle samples or scooter nozzles.
// Resample in metres. A droplet belongs to a location in the course,
// including after a hard opposite-lane correction or a replayed turn.
function waterBoostWake(o){
 if(o.wild||!(o.id===3||o.id===4||o.id===5||o.id===8||o.id===9))return false;
 const id=o.id,reef=id===5,pier=id===4;
 const contact=runner.jump+(pier?line.grind+abs(line.kickY||0):0);
 const power=waterBoostContact(o)*line.thrust*(reef?1:step(pier?.089:.326,.01,contact));
 if(power<.001)return true;
 const prior=occlusion,oldLayer=layer;
 layer=2;
 if(pier)wheelLamps(power);
 for(let a of signs){
  const rail=reef?jets[(a+1)/2]:pier?line.stream:tracks;
  const last=rail.at(-1);
  if(!last||last.k!==undefined&&last.k!==id)continue;
  const start=D-last.s+(pier?last.rear:0);
  const reach=min(reef?5.912:3.853,cam.z-1.168-start);
  if(reach<=.147)continue;
  const n=(reef?19:13)+floor(geomDetail*(reef?12:9));
  const spacing=(reef?5.928:3.879)/n;
  const head=floor(last.s/spacing);
  let index=rail.length-1,prev=null;
  for(let j=0;j<n;j++){
   const i=head-j,s=i*spacing,d=last.s-s;
   if(d>=reach)break;
   while(index>0&&rail[index-1].s>s)index--;
   const b=rail[index],c=rail[index-1]||b;
   if((c===b&&s<b.s-.03)||(c.k!==undefined&&c.k!==id)||b.s-c.s>max(1.05,speed*.044))break;
   const f=clamp((s-c.s)/max(.0001,b.s-c.s)),u=d/reach;
   const x=mix(c.x,b.x,f),z=D-s;
   const phase=i*2.632+a*1.954;
   const q=.5+.5*sin(i*34.69+a*5.113),v=.5+.5*cos(i*13.23-1.67*a);
   const k=power*step(.997,.618,u)*step(0,.133,d);
   if(reef){
    const y=mix(c.y,b.y,f)-trackY;
    propellerBoost(a,x,y,z,d,k,phase,q,v);
    continue
   }
   const surf=id===9,dx=surf?.19:mix(c.dx,b.dx,f),ds=surf?0:mix(c.ds,b.ds,f);
   const side=x+a*dx,back=z-a*ds;
   if(pier){
    const tail=back+mix(c.rear,b.rear,f);
    prev=wheelBoost(a,side,height(D-tail)-trackY,tail,d,k,q,v,prev);
    continue
   }
   const turn=surf?runner.ride.bank+.386*sin(7.77*(boostSeconds-line.surge)+.286)-.17:mix(c.turn,b.turn,f);
   if(id===8)tyreBoost(a,side,back,d,k,phase,q,v,turn);
   else planingBoost(a,side,back,d,k,phase,q,v,turn,surf)
  }
 }
 occlusion=prior;layer=oldLayer;
 return true
}
// A steel-blue central thrust jet and two thinner curtains off the
// chine. On the bore, only the weighted rail lifts the tall spray.
function planingBoost(a,x,z,d,k,t,q,v,bank,surf){
 const cut=clamp(-a*bank),load=surf?.49+1.17*cut:.76+.39*cut;
 const spread=surf?.372+.41*cut:.32+.12*cut;
 const dx=.047+(.85+.34*q)*spread*d;
 const side=x+a*dx,h=surf?boreLevel(side,z):waveY(side,D-z,time);
 const rise=max(0,load*d*(.337+.318*v)-.071*d*d);
 const y=h+.062+rise;
 const tint=surf?0xddffef:0xb3eaff;
 const r=(.019+.033*v)*(1+.069*d);
 occlusion=1-k*(.43+.36*q);
 draw(gem,side,y,z,r,.018+r*v,r*2.17,tint,8.042);
 occlusion=1-.854*k;
 draw(gem,x+a*(dx+d*.139*q),y+.19*v*d,z+.122*q,r*.39,r*.72,r*1.491,0xe4fffe,8.042);
 if(sin(t)>.032||surf){
  const width=.36+.236*d;
  occlusion=1-k*(.47+.29*v);
  draw(fleck,side,h+.036+.44*rise,z,width,.172+.75*rise,width*.91,tint,8.31);
  if(surf&&cut>.044){
   occlusion=1-.873*k*cut;
   draw(fleck,side+a*.13*rise,h+.089+.863*rise,z,.188+.194*d,.164+.187*rise,.481,tint,8.32)
  }
 }
 if(!surf){
  const x0=x-.418*a+a*d*(.11+.119*q);
  const fy=waveY(x0,D-z-.46,time);
  const thrust=.13+d*(.397-.09*d+.081*v);
  occlusion=1-k*(.58+.31*q);
  draw(fleck,x0,fy+thrust*.67,z+.459,.204+.211*d,.257+.191*d,.821,0xd2f3ff,8.32);
  occlusion=1-k*.84;
  draw(gem,x0,fy+thrust+.19*q*d,z+.493,.031,.057,.188,0xdeffff,8.042)
 }
}
// Bubbles counter-rotate about each nozzle, then shear out behind the
// fins. Older bubbles rise clear of the blade tips instead of swivelling
// with the pilot. Never draw a trail above the waterline.
function propellerBoost(a,x,y,z,d,k,t,q,v){
 const phase=a*(d*2.688-time*8.42+.156*sin(t)),radius=.095+d*(.046+.023*q);
 const side=x+a*.069*d+radius*sin(phase);
 const lift=y+d*.071+radius*cos(phase);
 const r=.084+.071*v+.013*d;
 const strength=k*step(.14,.69,height(courseAt(D).dive-5)-trackY-lift);
 occlusion=1-.978*strength;
 draw(fleck,side,lift,z,r,r*1.064,r*1.263,0x8eedff,8.38);
 occlusion=1-.486*strength;
 draw(gem,x+a*.059*d+.201*cos(t),y+.087*d+.161*sin(t),z,.024,.026,.175+.19*v,0x6cf1ff,8.042);
 if(q>.627){
  occlusion=1-.45*strength;
  draw(fleck,x+a*.086*d,y+.071*d,z,.279+.122*d,.253+.116*d,.742,0x69cbee,8.32)
 }
}
// Sand leaves the rear tread in short, dense fans. Coarse clumps drop
// first, with just a little suspended grit close to the tyre.
function tyreBoost(a,x,z,d,k,t,q,v,bank){
 const cut=clamp(-a*bank),spread=.218+.204*cut;
 const side=x+a*(d*spread*(.571+.663*q)+.117*sin(t));
 const rise=.054+d*(.17+.32*v+.162*cut)-d*d*.076;
 const size=.026+.032*q;
 if(rise>.015){
  occlusion=1-k*.94;
  draw(gem,side,rise,z,size*(.57+v),size*.87,size*1.76,q>.53?0xa16c44:0xebbd77,7.12);
  occlusion=1-k*.788;
  draw(gem,side+a*d*.167,rise+.139*q*d,z+.04,.039,.037,.12,0xffdd99,8.042)
 }
 occlusion=1-k*.659;
 draw(fleck,side,.153+.119*d,z,.463+.269*d,.284+.213*d,.726+.178*d,0xdfad71,8.31);
 if(q>.53){
  occlusion=1-.85*k;
  draw(gem,side+a*d*.129,.126+.311*d-.068*d*d,z,.047,.078,.184,0xb58054,7.12)
 }
}
// Low under-truck lights sweep past the board seams. Short reflections
// break into droplets on a wet deck and kicked grit on a dry one.
function wheelBoost(a,x,y,z,d,k,q,v,prev){
 const side=x+a*.034*d,wet=skyState.wet>.24;
 const point=[side,y+.043+.011*q,z];
 const c=wet?0x7dffff:0xffbc47;
 k*=step(2.831,.882,d);
 if(prev){
  occlusion=1-k*.361;
  rod(prev,point,.078+.039*q,c,.93,6,8.042);
  occlusion=1-k*(.48+.42*q);
  rod(prev,point,.028,0xffefbe,1.03,6,8.042)
 }
 const h=.031+d*(.076+.248*v)-.067*d*d;
 if(h>.018){
  occlusion=1-k*(.457+.519*q);
  draw(gem,side+a*d*(.065+.259*q),y+h,z,.023,.026,.093+.057*v,wet?0xe4ffff:0xffca7b,8.042)
 }
 return point
}
// The illuminated wheel cores show through the urethane at their rims.
// Match the actual deck yaw and the small independent truck deflection.
function wheelLamps(power){
 const p=runner,r=p.ride;
 const tint=skyState.wet>.24?0x71eaff:0xffb22d;
 const strength=power*step(.058,.008,p.jump)*step(.08,.002,line.grind||0);
 if(strength<.002)return;
 at(p.x,0,0,tilt(D),0,0,()=>at(0,0,0,0,r.yaw+.155*p.low,0,()=>{
  for(let a of signs)at(0,.084,.41*a,0,a*.204*r.steer,0,()=>{
   for(let b of signs){
    occlusion=1-.728*strength;
    rod([.187*b,0,.079],[.246*b,0,.079],.031,tint,1,8,8.042);
    occlusion=1-.421*strength;
    draw(fleck,.217*b,-.059,.087,.114,.024,.326,tint,8.042)
   }
  })
 }))
}
