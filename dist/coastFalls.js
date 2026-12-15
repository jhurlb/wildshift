'use strict';
// The simulation stops on impact. Keep all ten reactions on that clock
// and in the local frame of the grade, including the secondary action.
const coastFall=(()=>{
 const arc=t=>4*t*(1-t);
 const beat=(u,start,end)=>arc(clamp((u-start)/(end-start)));
 const spring=(u,start,period,decay=11)=>u<start?0:
  sin((u-start)*TAU/period)*exp(-decay*(u-start));
 function local(q,fn){at(q.x,0,0,tilt(D),0,0,fn)}
 function opacity(v,fn){
  if(v<=0)return;
  const old=occlusion;
  occlusion=1-(1-old)*clamp(v);
  fn();occlusion=old
 }
 function response(p,u){
  const relax=1-step(.004,.246,u),land=1-step(.031,.394,u);
  const q={...p,fall:0,inv:0,shield:false,impact:p.jump,impactYaw:p.ride.yaw,ride:{...p.ride}};
  for(const k of ['cut','lineV','low','bank','roll','chest','edge','pressure','bearing','land'])
   q[k]*=relax;
  for(const k of ['jump','airTime','vaultClock','jointJump'])q[k]=(p[k]||0)*land;
  for(const k of ['yaw','bank','steer','roll','pitch','trim','rail','load','shock','bite','impact',
   'push','transfer','catch','accent','effort'])q.ride[k]=(p.ride[k]||0)*relax;
  return q
 }
 // Grip positions belong to the tilted track frame inside renderRider.
 // Use the regular knee, elbow, sole and cuff solves during every fall.
 function targets(m,w,feet,hands,frame=M){
  const g=m.gear;
  g.lock=w;
  if(feet)g.pegs={frame,points:signs.map(a=>feet(a,m))};
  if(hands)g.bars={frame,points:signs.map(a=>hands(a,m))}
 }
 function free(q,o,w,feet,hands){
  renderRider(q,{...o,released:(p,r,m)=>targets(m,w,feet,hands)})
 }
 // The pack and head anchors follow the upper body even while the
 // rider is banking or ducking. Return them in rider space.
 function upper(q,o){
  const m=rigPose(q,o),fly=o.fly;
  const hip=jointFrame(identity,m.pelvis,m.base+m.hips,.114*o.inline*m.duck,
    m.lean*fly*.05+q.ride.trim*(fly+o.swim),m.yaw,m.roll);
  const body=jointFrame(hip,0,0,0,m.lean*(1-fly*.054),m.shoulder,-q.chest*.108);
  const head=jointFrame(body,0,.874,-.042,-m.lean*.57+.37*(fly+o.swim)-.117*m.tuck+(m.neckLift||0),
   -.23*m.cut-.22*q.chest,.094*m.turn);
  return {body,head}
 }
 function fragments(t,x,y,z,c,kind=0){
  if(t<=0||t>=1)return;
  for(let j=0;j<27;j++){
   const a=2.39996*j,f=clamp((t-.146*(.5+.5*sin(j)))/(.761+.091*cos(j)));
   if(!f||f>=1)continue;
   const r=(.216+1.461*f)*(1+.316*sin(j*13)),Y=arc(f)*(1.396+.645*cos(j*2.49));
   const w=(.099+.036*sin(j*1.424))*(1-f*f);
   at(x+sin(a)*r,y+Y,z+cos(a)*r,f*4,a+f,2*f,()=>{
    draw(gem,0,0,0,w,w*(kind===1?2.261:1.12),w,c,kind===1?1.805:kind?7.12:2.6)
   })
  }
 }
 function ripple(t,x,y,z,r){
  if(t<=0||t>=1)return;
  const radius=r*(.13+.87*t),w=.146*(1-t*t);
  for(let j=0;j<16;j++){
   const a=j*TAU/16;
   at(x+radius*sin(a),y+.037,z+radius*cos(a),0,a,0,()=>{
    draw(pebble,0,0,0,.477*radius,w,2.341*w,0xcaeff1,1.805)
   })
  }
 }
 function puff(x,y,z,w,h,d,c,k){
  opacity(k,()=>draw(softPuff,x,y,z,w,h,d,c,8.31))
 }

 // Cliffside. A porter trolley catches a forward dive. The wheels
 // run between the rails and a loose suitcase takes a second bounce.
 function casework(c){
  round(0,.148,0,.899,.289,.582,.082,c,3.05);
  round(0,.296,0,.888,.041,.581,.031,0x593926,3.04);
  round(0,.347,0,.899,.119,.582,.079,c,3.05);
  for(const a of signs){
   box(.267*a,.204,0,.074,.417,.591,0x473b30,3.04);
   box(.267*a,.305,.304,.101,.087,.034,0xdcb469,6.52);
   box(.098*a,.299,.339,.032,.031,.099,alloy,6.52)
  }
  box(0,.297,.378,.23,.043,.041,ink,4.12)
 }
 function baggage(q,o,u,a){
  const run=step(.011,.768,u),vault=step(.021,.564,u),land=step(.071,.552,u);
  const hit=spring(u,.546,.231),z=-2.277+1.561*run;
  const spin=a*1.354*step(.289,.837,u),kick=beat(u,.497,.816);
  local(q,()=>{
   opacity(step(0,.113,u),()=>at(0,0,z,0,spin,0,()=>{
    for(const j of signs){
     for(const k of signs)at(.349*j,.223,.471*k,0,0,0,()=>{
      rod([-.061,0,0],[.061,0,0],.247,carbon,1,14,4.12);
      box(0,.116,0,.059,.227,.11,alloy,6.52);
      at(.069*j,0,0,run*9.8,0,0,()=>box(0,0,0,.028,.172,.029,alloy,6.51))
     });
     box(.527*j,.417,0,.067,.126,1.641,oxide,6.18);
     box(.497*j,.613,-.763,.052,.473,.061,graphite,6.29)
    }
    box(0,.847,-.763,1.049,.058,.064,graphite,6.29);
    round(0,.409,0,1.13,.108,1.614,.049,0x9b6c47,3.04);
    for(const j of signs)at(0,.463,.339*j,.108*j*hit,0,0,()=>casework(j>0?0xac4923:0x2b696e));
   }));
   const toss=step(.104,.337,u),hop=beat(u,.078,.503),bounce=beat(u,.503,.714);
   opacity(step(0,.113,u),()=>at(a*(.201+1.483*toss),.886-.764*toss+.887*hop+.184*bounce,
       z+.097+.694*toss,-.748*hop,.874*a*toss,a*(1.191*hop+.332*bounce),
       ()=>casework(0xc69b3e),.83))
  });
  const height=(.696-.248*q.impact)*arc(vault)+.033*land-.043*hit;
  fallContact(q,0,z*vault,height*.26);
  fallFrame(q,0,height,z*vault,-1.534*land+.112*hit,spin+.103*a*arc(vault),.127*a*arc(vault),
   ()=>free(q,{...o,run:1-land},step(.043,.376,u),
    (j,m)=>[.208*j,m.jump+.247+.164*sin(21*u+1.56*j),.493+.321*kick*j+.136*arc(vault)],
    (j,m)=>[.446*j,m.jump+1.738+.051*j,-.037+.213*hit-.211*arc(vault)]),1.127)
 }

 // Cloud Sea. The startled gull matches the roll, flares and folds
 // its wings over its tail. Its webbed feet settle on the backpack.
 function passenger(u){
  const fold=step(.541,.798,u),touch=step(.392,.672,u);
  at(0,.286,0,0,0,0,()=>{
   hull(gullBody,linen,5.37);
   at(0,.173,.383,.053+.321*spring(u,.681,.281),.879*sin(12*u),0,()=>{
    ball(0,0,0,.298,.286,.32,linen,5.37);
    rod([0,-.012,.091],[0,-.041,.359],.109,orange,.223,9);
    for(const j of signs){
     ball(j*.117,.014,.071,.061,.065,.063,ink);
     ball(j*.129,.027,.095,.021,.021,.018,cream)
    }
   });
   for(const j of signs){
    rod([j*.071,-.069,0],[j*.097,-.257,-.193*(1-touch)],.047,orange,.77,6);
    draw(pebble,j*.097,-.267,.061-.193*(1-touch),.117,.073,.226,orange,4.03);
    at(j*.135,.044,.083,-.164,-j*1.672*fold,j*(1-fold)*(.515+.571*sin(47*u)),()=>{
     draw(softPuff,.218*j,0,0,.649,.192,.484,0xb1c1c5,5.37);
     draw(pebble,.551*j,0,-.126,.467,.132,.473,0x303940,5.37);
     for(let i=0;i<4;i++)draw(pebble,(.657+.058*i)*j,0,-.251-.063*i,.281,.066,.134,0x4a5056,5.37)
    })
   }
  })
 }
 function hitch(q,o,u,a){
  const roll=step(0,.542,u),touch=step(.314,.696,u),hit=spring(u,.682,.298);
  const x=.381*a*roll,z=-.766*roll;
  q.ride.bank+=.314*a*hit;
  fallFrame(q,x,.646*arc(roll)-.127*hit,z,.131*hit,
   .198*a*arc(roll),a*(TAU*roll+.124*hit),()=>{
    renderRider(q,o);
    local(q,()=>{
     const pos=pointInFrame(upper(q,o).body,[0,.32,.378]);
     const far=1-touch;
     opacity(step(.267,.391,u),()=>{
      at(pos[0]+a*2.659*far,pos[1]+1.356*far,pos[2]-1.547*far,
       -.099-.158*hit,-a*.617*far,.097*a*hit,()=>passenger(u),1.051)
     })
    })
   },1.541)
 }

 // Frostline. Loose powder rolls up with the board, then packs into
 // the foot of a snowman as the last loose flakes settle.
 function powder(q,o,u,a){
  const roll=step(.021,.617,u),pile=step(.091,.461,u),up=step(.564,.871,u);
  const z=-2.041*roll,x=.593*a*roll;
  q.low=clamp(q.low+beat(u,0,.44));
  const radius=.812+.226*pile;
  const above=.271*arc(roll)+.284*beat(u,.029,.281)+.146*beat(u,.185,.447);
  fallContact(q,x,z,above);
  opacity(1-step(.25,.431,u),()=>{
   fallFrame(q,x,above,z,-TAU*roll,-a*.926*roll,.238*a*arc(roll),()=>renderRider(q,o),.814)
  });
  local(q,()=>{
   const puffed=pile*(1-step(.602,.821,u));
   if(puffed){
    at(x,radius-.136+.112*arc(roll),z,-TAU*roll,0,.073*roll,()=>{
     const size=2.381;
     drawLOD(packedSnow,1.42,0,0,0,size,size,size,0xddedf6,2.69);
     for(let j=0;j<16;j++){
      const phi=j*2.4,t=(j-8)*.112,r=sqrt(1-t*t);
      draw(softPuff,.982*r*sin(phi),t,.982*r*cos(phi),.427,.331,.493,0xecf6ff,2.6)
     }
    },puffed)
   }
   if(up){
    const touch=spring(u,.864,.26),s=.817*(1+.061*touch);
    at(x,.087,z,0,.177*a,.064*a*touch,()=>snowman(1),s,.812*up,s);
    opacity(step(.569,.699,u),()=>at(x,.004,z,0,1.188*a,0,()=>snowDeck({gear:{},edge:0,bearing:0,edgeLift:0})))
   }
   fragments((u-.063)*1.934,x,.037,z,ice);
   fragments((u-.538)*2.169,x,.079,z,0xeaf7ff);
   for(let j=0;j<13;j++){
    const t=clamp((u-.216-.015*j)/.537),w=sin(t*PI);
    if(!t||t===1)continue;
    puff(x+.87*sin(j*2.58),.316+.917*t,z+cos(j*2.58)*.633,1.619*w,1.64*w,1.479*w,0xedf6ff,.443*w)
   }
  })
 }

 // Glass Bay. A pressure jet lifts the stern into a half-turn. A
 // smaller pulse rocks the hull once more as it regains the water.
 const spout=surface(16,14,(j,t)=>{
  const u=j/14,r=.283+.153*sin(5*u+3*t)+.031*cos(t*5-11*u)+.294*u*u;
  return [r*sin(t),u,r*cos(t)]
 });
 function plume(q,o,u,a){
  const turn=step(.037,.674,u),kick=beat(u,.012,.571),bob=spring(u,.572,.286);
  const x=.632*a*turn,z=-.264*turn,h=(1.514-.267*q.impact)*kick+.224*beat(u,.643,.873);
  const yaw=-a*2.723*turn;
  q.ride.heave*=1-step(.057,.309,u);
  q.ride.steer+=.538*a*kick;
  q.low=clamp(q.low+.573*beat(u,.49,.827));
  fallFrame(q,x,h-.138*bob,z,0,yaw,0,()=>{
   fallFrame(q,0,0,0,.434*kick-.238*bob,0,.164*a*kick,()=>renderRider(q,o))
  });
  local(q,()=>{
   if(h>.013){
    at(x,-.147,z,0,u*7,0,()=>draw(spout,0,0,0,1.279,h+.287,1.276,0x78d8e1,5.71));
    for(let j=0;j<17;j++){
     const r=.49+.213*sin(j*2.718),f=mod(7*u+j*.381,1),v=sin(f*PI);
     const px=x+r*sin(j*2.4),pz=z+r*cos(j*2.4);
     puff(px,h*f,pz,.943,(h+.823)*v,.89,0xb9f3ff,.79*v*step(.003,.371,h));
     draw(gem,px+r*.621*sin(6*j),h*f*1.23,pz+.247*cos(3*j),.128*v,.52*v,.165*v,0xb8ebef,1.805)
    }
   }
   fragments(u*1.727,x,.039,z,0xc3f6ff,1);
   fragments((u-.443)*1.981,x,.039,z,0xd5fcff,1);
   ripple(u*1.482,x,0,z,2.332);ripple((u-.468)*1.902,x,0,z,2.721)
  })
 }
 // Sunset Pier. The deck kicks back up between the rider's heels,
 // lands a parting tap, then rebounds off one truck and rolls away.
 function slap(q,o,u,a){
  const stepOff=step(.001,.237,u),tap=step(.169,.419,u),skip=step(.414,.747,u);
  const recoil=spring(u,.41,.297),flight=beat(u,.016,.367),coast=step(.459,.998,u);
  const feet=step(.08,.245,u),flinch=beat(u,.399,.582),grab=step(.395,.716,u);
  const x=a*(.211*stepOff-.198*coast),z=-.717*stepOff-.132*grab;
  const board={},r=q.ride;
  const pop=.717*(tap-skip),bounce=.234*beat(u,.74,.918);
  const tiltDeck=pop+bounce;
  const move=.858*stepOff-.297*tap+.623*skip+.711*coast;
  const height=max(.418*sin(tiltDeck),.745*sin(tiltDeck)-.241*cos(tiltDeck))
   +.127*beat(u,.418,.734)+.037*beat(u,.741,.904);
  const yaw=r.yaw+.155*q.low-a*(.257*beat(u,.147,.391)+1.158*skip);
  local(q,()=>{
   at(x+1.661*a*coast,1.97*q.jump+height,z+move,
     q.jump*(.198+.208*cos(clamp(q.airTime/.865)*PI))+tiltDeck,yaw,0,()=>{
      skateDeck(r,board,D-move-1.931*coast)
     })
  });
  q.low=clamp(q.low+.296*flinch);
  q.chest-=.691*a*grab;
  fallContact(q,x,z,.65*flight);
  fallFrame(q,x,(.517-.192*q.impact)*flight+.174*q.impact*beat(u,.016,.263)+.251*flinch-.024*recoil,z,
   -.109*flinch,-a*1.071*grab,.051*a*recoil,()=>{
    renderRider(q,{...o,skate:1-stepOff,released:(p,g,m)=>{
     m.gear.deck=board.deck;m.gear.binding=1-step(.005,.122,u);
     targets(m,feet,j=>[j*(.236+.194*flight+.084*tap),shoeHeight+m.jump+.073*flight,.059*j-.099*flinch],
      j=>[j*mix(.832,.196,grab),mix(1.762+.431*flinch,1.071,grab),mix(-.139,.277,grab)])
    }})
   },shoeHeight)
 }

 // Tidal Gardens. A porcupinefish takes a sharp breath and swells to
 // twice its size. Each bubble follows its own curved ascent.
 function puffer(u,a){
  const swell=step(.467,.664,u),wobble=spring(u,.639,.232),k=swell+.113*wobble;
  const width=.536+.619*k,height=.468+.713*k;
  const spot=0x98481d;
  draw(crown,0,0,0,width,height,1.062,0xe3a132,5.37);
  draw(crown,0,-.172*height,.011,.905*width,.782*height,.972,0xffedbd,5.37);
  at(0,.012,-.428,.073,-half+.341*sin(37*u),0,()=>{
   draw(fanFin,-.169,0,0,1.464,.993,.082,0xe1651b,5.42)
  });
  for(let h=0;h<34;h++){
   const t=(h-14)*.048,r=sqrt(1-t*t),phi=h*2.4;
   const b=[r*sin(phi),t,r*cos(phi)];
   if(b[2]>.548||b[2]<-.932)continue;
   const l=[.474*width*b[0],.474*height*b[1],.513*b[2]];
   draw(fleck,...l,.096,.088,.09,spot,5.37);
   if(k>.002)rod(l,l.map((v,j)=>v+b[j]*.093*k),.054,0xffecb3,.13,6,5.37)
  }
  for(const j of signs){
   at(j*.424*width,-.027,-.162,.615,j*(.383+.481*sin(49*u)),0,()=>{
    draw(pebble,j*.124,0,0,.391,.086,.266,0xefa038,5.42)
   });
   at(j*.222*width,.163*height,.402,0,j*.424,0,()=>{
    ball(0,0,0,.237,.255,.241,0x4d311c,5.37);
    ball(0,0,.019,.228,.235,.241,0xe4eee4,5.37);
    ball(-a*.037,0,.097,.131,.14,.107,0x11121b,4.22);
    ball(-a*.05,.028,.141,.045,.046,.032,cream)
   })
  }
  ball(0,-.023,.491,.224,.135,.127,0xff7227,5.37);
  ball(0,-.037,.543,.119,.084,.063,0x311c13,5.37)
 }
 function bubbles(t,x,y,z,r){
  if(t<=0)return;
  for(let j=0;j<29;j++){
   const f=(t-j*.017)/(.654+.273*sin(j*3.672));
   if(f<=0||f>1)continue;
   const w=(.081+.045*sin(j*2.813))*sin(PI*f);
   const b=j*2.4+f*2.793,spread=.143+r*f;
   const X=x+spread*sin(b),Y=y+f*(2.732+.357*cos(b)),Z=z+.372*spread*cos(b);
   opacity(.94,()=>draw(sphere,X,Y,Z,w,.91*w,w,0x9de6fb,8.38));
   draw(fleck,X-.226*w,Y+.254*w,Z+.293*w,w*.37,w*.33,w*.36,cream,3.91)
  }
 }
 function school(q,o,u,a){
  const loop=step(.014,.634,u),face=step(.067,.695,u);
  const x=-a*.374*face,y=.389*arc(loop)+.272*step(.638,.966,u),z=-.379*face;
  q.low=clamp(q.low+.243*beat(u,.178,.482));
  q.ride.trim+=.162*beat(u,.479,.773);
  fallFrame(q,x,y,z,0,-a*2.413*face,0,()=>{
   fallFrame(q,0,0,0,.128*arc(face),0,a*(loop*TAU-.121*face),()=>renderRider(q,o),1.541)
  });
  local(q,()=>{
   const turn=step(.169,.736,u),exit=step(.749,1,u);
   const px=a*(3.733-2.086*turn+.32*exit);
   const py=1.669+.224*sin(6*u),pz=-2.587+3.617*turn+.361*exit;
   opacity(step(.073,.294,u),()=>at(px,py,pz,.063*sin(8*u),
    a*(-1.323*turn+1.146*exit),.178*a*sin(8*u),()=>puffer(u,a)));
   for(let j=0;j<6;j++){
    const t=(u-.014-.037*j)/.707;
    if(t<0||t>1)continue;
    opacity(step(0,.181,t)*step(1,.843,t),()=>{
     at(a*(4.293-8.105*t),.738+.482*j+.177*sin(11*t+j),-1.949+.614*cos(j),
      .22*cos(j+14*t),a*(1.237+.152*cos(j+19*t)),.239*sin(11*t),()=>{
       reefFish(t*7+j,j%2?0x45cdca:0xffad2e)
      },.827+.224*sin(j*7))
    })
   }
   bubbles(u,x,.799,z,1.979);bubbles((u-.471)*1.752,1.124*a,1.787,.792,.798)
  })
 }

 // Port Circuit. The live rear axle scrubs a complete loop. Keep
 // the rider on the actual pedals and wheel through the countersteer.
 function tirePath(t,a,start){
  const n=step(0,.879,t),arc=n*(TAU+2.551),slide=.512*beat(t,0,.874);
  const yaw=-a*(arc+slide)+start*(1-step(.004,.246,t));
  return {x:a*.663*(1-cos(arc)),z:-.663*sin(arc)-.764*n,yaw,arc}
 }
 function donut(q,o,u,a){
  const start=q.impactYaw;
  const path=tirePath(u,a,start),{x,z,yaw}=path;
  const slide=beat(u,0,.895),press=beat(u,.003,.382),jolt=spring(u,.851,.236);
  q.ride.steer+=a*(.923*press-.671*slide+.233*jolt);
  q.ride.bank+=a*(.613*slide+.278*jolt);
  q.low=clamp(q.low+.653*press+.312*beat(u,.735,.992));
  q.chest+=.738*a*slide;
  fallContact(q,x,z);
  fallFrame(q,x,0,z,0,yaw-q.ride.yaw,0,()=>{
   renderRider(q,{...o,released:(p,g,m)=>{
    at(0,m.jump,0,.136*m.leap*cos(m.jumpPhase*PI),m.r.yaw,0,()=>{
     m.gear.kart=M;
     goKart(orange,m.r.steer,m.gear,D+.965*path.arc)
    })
   }})
  });
  local(q,()=>{
   const down=.054+.325*q.impact;
   for(const j of signs){
    let from=null;
    for(let i=0;i<=44;i++){
     const t=down+i*.018;
     if(t>u||t>.865)break;
     const age=(u-t)/.532,r=tirePath(t,a,start),sx=.688*j;
     const px=r.x+sx*cos(r.yaw)+.671*sin(r.yaw),pz=r.z+.671*cos(r.yaw)-sx*sin(r.yaw);
     if(from){
      const dx=px-from[0],dz=pz-from[1];
      const len=Math.hypot(dx,dz);
      if(len>.012)at(px-dx*.5,.012+.00008*i,pz-dz*.5,0,atan2(dx,dz),0,
       ()=>draw(pebble,0,0,0,.226,.008,len+.152,0x20252a,4.12))
     }
     from=[px,pz];
     if(age>=1||i%2||age<.002)continue;
     const w=.237+1.176*age,rise=.168+age*(1.134+.363*sin(i));
     puff(px+age*.584*sin(i+j),rise,pz+.597*age,w,.626*w,w*1.237,0xc1c2c4,.843*(1-age*age))
    }
   }
  })
 }
 // High Street. A road cone pinwheels into a hat. Put its rim on
 // the animated crown of the head before the rider raises both hands.
 function trafficCone(){
  round(0,.033,0,.625,.067,.625,.043,graphite,4.12);
  round(0,.064,0,.547,.041,.547,.037,ink,4.2);
  cyl(0,.125,0,.482,.081,orange,.947,18,4.31);
  const levels=[.161,.33,.466,.552,.658,.773],r=y=>.457-(y-.161)*.527;
  for(let i=0;i<5;i++){
   const low=levels[i],high=levels[i+1];
   cyl(0,(low+high)*.5,0,r(low),high-low,i%2?cream:orange,r(high)/r(low),22,i%2?3.93:4.31)
  }
  cyl(0,.774,0,.156,.042,orange,1,20,4.31);
  cyl(0,.798,0,.104,.013,0x5f2d24,1,20,4.12)
 }
 function cap(q,o,u,a){
  const spin=step(.023,.551,u),flop=step(.127,.544,u),putOn=step(.139,.732,u);
  const hit=spring(u,.539,.241),tap=spring(u,.731,.181),hold=step(.666,.889,u);
  const x=a*.743*spin,z=-1.14*step(.002,.773,u),twist=-a*2.977*spin;
  const hop=.214*beat(u,.025,.494);
  q.chest+=.371*a*beat(u,.435,.731);
  q.low=clamp(q.low+.248*flop+.173*beat(u,.72,.929));
  const m=rigPose(q,o),lower=flop*(.208+m.jump-m.hips-m.base)-.066*hit;
  const {head}=upper(q,o);
  const hat=pointInFrame(head,[0,.143,0]);
  fallContact(q,x,z,hop);
  fallFrame(q,x,hop+lower,z,0,twist,0,()=>{
   free(q,o,step(.014,.151,u),
    j=>[j*(.196+.139*flop),.221+m.jump-lower,-.879*flop+.045*j],
    j=>[mix(j*.784,hat[0]+j*.274,hold),mix(1.347+.316*j*arc(spin),hat[1]-.076,hold),
      mix(-.273,hat[2],hold)]);
   local(q,()=>{
    const t=1-putOn,flight=beat(u,.134,.73);
    opacity(step(.019,.124,u),()=>{
     at(mix(hat[0],1.152*a,t),mix(hat[1],.019-lower-hop,t)+2.073*flight+.152*abs(tap),
      mix(hat[2],-1.298,t),-TAU*t+.043*putOn,.27*a*putOn,a*(.051*putOn-.924*flight+.132*tap),trafficCone)
    })
   })
  })
 }

 // Copper Strand. The rear suspension unloads around the front axle.
 // The quad settles on four tires while a fiddler crab spots the landing.
 function fiddler(u,a){
  const shell=0xbe381c,tip=0xff8b34;
  const blink=1-.821*beat(u,.796,.857);
  const snap=beat(u,.68,.868)+.618*beat(u,.892,.996),shuffle=step(.535,.891,u);
  const phase=shuffle*29;
  const y=.232+.025*sin(phase*2);
  for(const side of signs){
   for(let j=0;j<4;j++){
    const t=.164-.107*j,angle=phase+side*1.3+j*PI;
    const root=[side*.156,y,t],bend=[side*(.293+.039*cos(angle)),.241+.074*sin(angle),t*1.72];
    const toe=[side*(.421+.069*cos(angle)),.003+.074*max(0,sin(angle)),t*2.41];
    rod(root,bend,.057,shell,.89,7,5.37);rod(bend,toe,.049,tip,.158,7,5.37)
   }
   const big=a===side,k=big?1:.621;
   const elbow=[side*.337,y+.039,.17],wrist=[side*.474,y+.156+.154*k*snap,.259];
   rod([side*.141,y,.097],elbow,.093,shell,.76,7,5.37);
   rod(elbow,wrist,.072,tip,1.174,8,5.37);
   at(...wrist,.074,side*.167,-side*(.327+.495*snap),()=>{
    draw(crown,0,.038,0,.259,.263,.137,0xff5b21,5.37);
    for(const j of signs){
     const a=j*(.71-.449*snap);
     rod([.065*j,.072,0],[.066*j+.193*sin(a),.068+.194*cos(a),0],.108,
       tip,.317,8,5.37)
    }
   },k);
   rod([side*.079,y+.019,.062],[side*.111,y+.221,.126],.065,tip,.791,8);
   ball(side*.111,y+.212,.133,.117,.131*blink,.127,cream,5.37);
   ball(side*.103,y+.212,.181,.067,.079*blink,.059,ink,5.37)
  }
  draw(crown,0,y,0,.478,.281,.431,shell,5.37);
  draw(crown,0,y-.049,.028,.427,.207,.406,tip,5.37)
 }
 function beach(q,o,u,a){
  const brake=beat(u,.015,.438),settle=step(.081,.474,u),release=step(.004,.128,u);
  const springBack=beat(u,.441,.585),nod=spring(u,.521,.251);
  const turn=a*.647*settle,gear={},r=q.ride;
  const lift=.478*brake+.113*springBack;
  const fork=.658*sin(lift)+.369*(1-cos(lift));
  r.steer+=a*.727*brake;r.shock+=-.051*brake+.024*nod;
  local(q,()=>{
   at(-a*.417*settle,q.jump*1.97+fork,.139*settle,
      .197*q.jump*cos(q.airTime/.865*PI)-lift,r.yaw+turn,0,()=>{
    fourWheeler(r.steer,r.shock,D+.891*settle,r.bank,gear)
   })
  });
  const dive=step(.026,.546,u),spread=step(.213,.445,u);
  const x=1.271*a*step(.057,.523,u),z=-1.672*dive;
  const h=(1.293-.187*q.impact)*beat(u,.017,.536)-.713*dive+.214*beat(u,.536,.723);
  const kick=.414*beat(u,.452,.886)+.094*abs(nod);
  fallContact(q,x,z,h);
  fallFrame(q,x,h,z,-1.213*dive+.134*nod,-a*.916*dive,-.185*a*arc(dive),()=>{
   renderRider(q,{...o,released:(p,g,m)=>{
    if(!release){m.gear.quad=gear.quad;return}
    // Lift both boots outboard of the fenders before the roll. Only
    // start extending the knees once they have cleared the saddle.
    const track=M,level=step(.068,.231,u);
    const side=unit3(mixPoint(axisOf(gear.quad,0),axisOf(track,0),level));
    const up=mixPoint(axisOf(gear.quad,1),axisOf(track,1),level);
    const back=unit3(cross3(side,up));
    M=frameAxes(side,cross3(back,side),back,axisOf(track,3));
    targets(m,1,j=>{
     const boot=mount(gear.quad,j*(.434+.142*release),.401+.898*release,-.013+.045*release);
     const clear=mount(track,.666*j,m.jump+.664,.093);
     const reach=mount(track,.271*j,m.jump+.203+.173*kick,.19+kick*(1+.24*j));
     return mixPoint(boot,mixPoint(clear,reach,spread),step(.104,.196,u))
    },j=>{
     const grip=mount(gear.quad,.394*j,1.156,-.479+j*r.steer*.079);
     const reach=mount(track,.531*j,m.jump+1.782,-.347-.152*arc(dive));
     return mixPoint(grip,reach,step(.017,.217,u))
    });
    M=track
   }})
  },1.127+1.97*q.jump);
  local(q,()=>{
   fragments((u-.073)*2.934,0,.023,-.741,0xe1b677,2);
   fragments((u-.483)*2.287,x,.026,z,0xf5d49d,2);
   const sand=step(.459,.638,u);
   if(sand){
    for(let j=0;j<12;j++){
     const angle=j*2.4;
     draw(pebble,x+.991*arc(sand*.515)*sin(angle),-.043,z+.697*cos(angle),
      .567,.361*sand,.694,0xe0bc85,7.12)
    }
   }
   const crab=step(.516,.906,u);
   opacity(step(.472,.614,u),()=>at(a*(3.211-.674*crab),0,-1.597+.718*crab,0,
    -.548*a*crab,0,()=>fiddler(u,-a),1.46))
  })
 }

 // Tidal Bore. The board leaves the rider and kicks up through a
 // standing breaker. Rejoin the moving water using the board's own
 // four contact samples, including the steeper shoulders of the bore.
 function breach(q,o,u,a){
  const release=step(.003,.184,u),dive=step(.037,.528,u),breathe=step(.562,.885,u);
  const turn=step(.091,.759,u),roll=step(.188,.731,u),kick=beat(u,.12,.731);
  const x=a*(1.217*step(.026,.359,u)+.523*turn),z=-.469*turn+.286*beat(u,.029,.613);
  const yaw=q.ride.yaw+a*1.936*turn;
  const h=surfAttitude(q.x+x,z,yaw,q.ride.rail);
  const y=h.y+1.97*q.jump+(.863-.374*q.impact)*kick+.186*beat(u,.712,.932);
  const pitch=h.pitch+.206*q.jump*cos(PI*q.airTime/.865)+1.368*kick;
  let deck;
  local(q,()=>{
   at(x,y,z,0,yaw,0,()=>{
    at(0,0,0,pitch,0,h.bank+q.ride.rail+TAU*roll*a,()=>{deck=M;surfboardModel()})
   })
  });
  const cx=-a*(.397*step(.009,.261,u)+.149*dive),cz=-.261*dive;
  const level=boreLevel(q.x+cx,cz),rise=beat(u,.003,.428);
  const drop=level*release-1.331*dive+.435*breathe+.083*spring(u,.879,.237);
  fallFrame(q,cx,drop+rise*(.522-.248*q.impact),cz,-.557*arc(dive),
   -2.626*a*step(.063,.699,u),.215*a*arc(dive),()=>{
    renderRider(q,{...o,surf:1-release,released:(p,g,m)=>{
     m.gear.deck=deck;m.gear.surfboard=true;m.gear.contact=1-step(.001,.119,u);
     targets(m,step(.082,.238,u),
      j=>[j*.247,m.jump+.192+.217*rise,.13+.369*arc(dive)],
      j=>[j*(.719+.178*breathe),1.766-.544*arc(dive),-.364+.262*breathe])
    }})
   },1.158);
  local(q,()=>{
   const froth=beat(u,.185,.816);
   if(froth)for(let j=0;j<18;j++){
    const phase=2.4*j,k=.545+.512*sin(u*11+phase);
    const px=cx+(1.363+.203*k)*sin(phase),pz=cz+.954*cos(phase);
    const h=boreLevel(q.x+px,pz),w=(.818+.341*k)*froth;
    puff(px,h+.454*w,pz,w*1.085,2.173*w,w*.763,0xebffff,.757*froth);
    opacity(.627*froth,()=>draw(softPuff,px,h+.057*w,pz,w*1.249,w*(.357+.553*k),w*.763,0xc4eafe,8.38))
   }
   fragments((u-.222)*2.021,cx,level,cz,0xc4f6ff,1);
   fragments((u-.627)*2.877,x,h.y,z,0xdcfcff,1)
  })
 }
 const plays=[baggage,hitch,powder,plume,slap,school,donut,cap,beach,breach];
 return function coastFall(p,o,u,a){
  plays[o.id](response(p,u),o,u,a)
 }
})();
