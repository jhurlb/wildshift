'use strict';
// Only the live rider gets a set of thrust contacts. This short-lived
// reference stays on this frame's pose, never on an echo or a rewind save.
function coastBoostPose(m,p,o){
 if(o.studio||o.neutral||p.fall)return;
 const ride=o.id===6?o.kart:0;
 const contact=step(.62,.992,ride)*step(.58,.021,o.hop)*step(.49,.018,o.gather||0);
 if(contact<.001)return;
 const seconds=boostSeconds-line.surge,k=contact*line.thrust;
 const shove=step(.036,.19,seconds)*step(.641,.263,seconds);
 const load=k*(1+.234*shove)*step(.477,.024,m.duck)*step(.313,.026,m.leap);
 o.boostGear=m.gear;
 m.gear.boost={k,contact,load};
 if(!load)return;
 // Brace over the wheel. The pedals, wheel and seat keep the same mounts.
 m.lean-=.184*load;
 m.shoulder-=.038*m.r.steer*load;
 m.neckLift=.066*load
}
function coastBoostWake(o){
 const gear=o.boostGear;
 if(!gear?.boost)return;
 if(o.id===6&&gear.kart)kartFlames(gear)
}

// Pressure pulses share the five attacks in the engine sound.
// The two outlets are also the sources of the warm local light.
const exhaustLight={power:0,left:[0,0,0],right:[0,0,0]};
const exhaustPlume=hullMesh([[0,0,0],[.015,.29,.28],[.151,.383,.369],
 [.278,.467,.452],[.471,.381,.418],[.652,.334,.275],[.81,.177,.213],[1,0,0]],12,2);
function kartFlames(g){
 const t=boostSeconds-line.surge;
 let pop=0;
 for(const strike of kartSpits){
  const d=t-strike;
  if(d>-.012&&d<.172)pop=max(pop,step(-.012,.008,d)*step(.172,.009,d))
 }
 const {k,contact}=g.boost;
 const power=clamp(k+contact*pop*.901*step(0,.075,line.surge));
 if(power<.006)return;
 exhaustLight.power=power*(.89+.516*pop+.089*cos(t*39.4));
 const m=M;
 M=g.kart;
 for(const a of signs){
  const tip=kartOutlet(a);
  exhaustLight[a<0?'left':'right']=pointInFrame(M,tip);
  const pulse=.077*sin(t*41+a*2.5)+.106*sin(t*23-a);
  const len=(.957+.458*pop+pulse)*(.52+.48*power);
  const dia=(.261+.079*pop+.043*pulse)*(.46+.54*power);
  // A blue root, hot core and separate shearing tongues. The hot gas
  // leaves parallel to the silencer, then curls into the moving air.
  at(...tip,-.139,.018*a,0,()=>{
   occlusion=1-.41*power;
   draw(softPuff,0,.008,.156,.476,.467,.669,0xff7829,8.32);
   for(let j=0;j<5;j++){
    const phase=21*t+2.05*a+j*2.44;
    const q=sin(phase),r=cos(1.479*phase);
    const angle=j===0?0:j===1?-.072:.092*r+.063*(j-3);
    const spread=j<2?.011*q:.114*q+.028*a;
    const size=j===0?.524:j===1?1:.392+.046*q;
    const l=j===0?.316:j===1?1:.681+.188*r;
    occlusion=1-power*(j===0?.952:j===1?.917:.694);
    at(0,0,-.008,half+angle,spread,.089*q,()=>{
     draw(exhaustPlume,0,0,0,dia*size,len*l,dia*size,
       j===0?0x6ad6ff:j===1?0xff8226:0xff510d,j===0?8.181:8.214)
    })
   }
   for(let j=0;j<6+6*geomDetail;j++){
    const u=mod(4.36*t+j*.618034+.381*a,1);
    const z=(.246+u*1.314)*len;
    const dx=(.061+u*.214)*sin(24.346*j+a),dy=(.067+.124*u)*cos(j*13.74)+.104*u*u;
    occlusion=1-.855*power*step(1,.473,u)*step(0,.249,u);
    draw(gem,dx,dy,z,.014,.014,.062+.127*u,j%3?0xffb32c:0xff6630,8.042)
   }
  })
 }
 M=m
}
