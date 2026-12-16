'use strict';
// The jump clock is also the replay clock. Each stroke and steering
// correction can be evaluated in either direction without accumulating
// a second set of angles on the ride.
function frontierTrickFrame(p,o,k){
 if(!o.wild)return false;
 const {a,u,force,shape,push,open}=k;
 const lift=step(.021,.293,u)*step(.649,.363,u)*force;
 const settle=step(.38,.666,u)*step(.946,.71,u)*force;
 const r=o.index;
 let pivot=1.97*p.jump,pitch,yaw,bank;
 if(r===4){
  // Rebound off an inflated tube and plant the other blade to square up.
  pivot+=.409+p.ride.heave;
  pitch=.287*lift+.136*shape-.119*settle;
  yaw=a*(.117*push-.391*shape+.104*open);
  bank=a*(.291*lift-.267*settle)
 }else if(r===3){
  // A last power stroke lifts the bow. Hinge at the hips on the way
  // through the crest, then flatten the hull for a planing landing.
  pivot+=.338+p.ride.heave;
  pitch=.354*lift+.239*shape-.173*settle;
  yaw=a*(.072*push-.232*lift+.105*open);
  bank=-a*(.161*shape+.142*settle-.079*open)
 }else if(r===2){
  // Let the stern swing out, then catch the slide with the rudders.
  pivot+=.542+p.ride.heave;
  pitch=.181*lift-.072*settle;
  yaw=a*(.836*shape-.116*push-.175*open);
  bank=-a*(.282*shape-.143*open)
 }else if(r===5){
  pivot+=.583;
  pitch=.152*lift-.051*settle;
  yaw=-a*(.205*shape-.093*open);
  bank=-a*(.289*shape-.065*open)
 }else if(r===7){
  // Wingover about the hang point. Climb into a bank, turn at the
  // crest, unload into the dive and level the wing before the exit.
  pivot=1.64*p.jump+1.812;
  pitch=.286*lift-.326*settle+.069*open;
  yaw=-a*(.327*shape+.19*settle);
  bank=-a*(.941*shape-.12*open)
 }else if(r===9){
  // The track kicks out behind the rider. Spot the landing with
  // the skis first, then bring the track back into their line.
  pivot+=.717;
  pitch=.253*lift-.131*settle;
  yaw=a*(.819*shape-.123*push-.157*open);
  bank=a*(.328*shape-.168*open)
 }else return false;
 // Keep the low edge of the banked craft clear over a jumpable obstacle.
 const clearance=o.wild.water?.227:r===7?.124:r===5?.069:.143;
 const rise=clearance*step(.003,.176,u)*step(.993,.81,u)*force;
 const slope=tilt(o.s);
 M=transform(p.x,0,0,slope,0,0);
 M=transform(0,pivot+rise,0,pitch,0,bank);
 M=transform(0,0,0,0,yaw,0);
 M=transform(0,-pivot,0,-slope,0,0);
 M=transform(-p.x,0,0);
 return true
}

// The gear builders use this pose's steering and grip transforms. A
// shortened jump retracts the blade, trims the sail and centres the skis
// on the same interval as the airframe, before releasing the trick.
function frontierAirPose(m,p,o){
 const k=m.air,{a,u,force,shape:w,open}=k;
 const r=o.index;
 const drive=step(0,.217,u)*step(.574,.287,u)*force;
 const spot=step(.341,.609,u)*step(.944,.73,u)*force;
 if(r===3||r===4){
  const raft=r===4;
  const hold=step(.002,.222,u)*step(.991,.803,u)*force;
  const brace=step(.349,.694,u);
  // Slide the shaft across the bow in one piece. The low blade is
  // feathered on recovery, then presented flat for the landing brace.
  k.paddle={hold,
   x:a*mix(.069,.119,brace),
   y:mix(1.148,raft?1.031:.941,brace),
   z:mix(-.581,-.541,brace),
   yaw:a*(raft?mix(-.206,.221,brace):mix(.346,-.238,brace)),
   bank:a*mix(raft?.39:-.521,raft?-.377:-.411,brace),
   feather:mix(.139,1.197,brace)*hold};
  m.lean+=(raft?.034:.116)*drive-(raft?.239:.386)*spot;
  m.roll+=a*((raft?.105:-.095)*drive-.197*spot);
  m.shoulder+=a*(raft?-.127*drive+.156*spot:.226*drive-.224*spot);
  m.pelvis+=a*(.051*spot-.029*drive);
  m.look=a*(.162*w-.179*spot);
  m.neckLift=.083*spot
 }else if(r===2){
  k.rudder=clamp(m.corner+a*(.919*w-.416*open),-1,1);
  k.pilotSteer=clamp(p.ride.steer+a*(.628*w-.417*open),-1,1);
  m.pelvis-=.102*a*w;
  m.roll+=.262*a*w;
  m.lean-=.167*w+.079*open;
  m.shoulder-=a*(.223*w-.117*open);
  m.look=-a*.393*w
 }else if(r===5){
  // Ease the sheet to spill wind before takeoff, then haul the clew
  // in as the pilot hikes to windward. The mast foot never moves.
  k.sheet={load:step(.002,.18,u)*step(.964,.666,u)*force,
   angle:a>0?1.399-.116*spot:.95-.643*spot};
  m.steering=clamp(m.steering+a*(.581*w-.38*open),-1,1);
  m.pelvis-=.101*a*w;
  m.roll+=.368*a*w;
  m.lean-=.168*drive+.081*spot;
  m.shoulder-=a*(.132*drive-.167*spot);
  m.look=a*(.207*w-.159*open)
 }else if(r===7){
  // Shift under the keel before banking. The wing carries less of
  // the ordinary lane lean during the steepest part of the turn.
  m.chassisRoll*=1-.796*w;
  m.roll=mix(m.roll,.114*a,w);
  m.pelvis=mix(mix(m.pelvis,.078*a,drive),.056*a,spot);
  m.cycleBack=-.027*drive;
  m.lean+=.071*drive-.103*spot;
  m.shoulder+=a*(.019*drive-.071*spot);
  m.look=-a*(.347*drive+.283*spot);
  m.neckLift=.153*spot-.072*drive
 }else if(r===9){
  k.droop=.063*w;
  m.steering=clamp(m.steering+a*(.751*w-.314*open),-1,1);
  const stand=w*step(.268,0,m.duck);
  m.hips+=.124*stand-.036*open;
  m.cycleBack+=.037*stand;
  m.pelvis+=.076*a*stand;
  m.roll-=.257*a*stand;
  m.lean-=.216*stand-.077*open;
  m.shoulder-=a*(.187*stand-.122*open);
  m.look=-a*(.461*stand+.077*open);
  m.neckLift=.114*w
 }
}
