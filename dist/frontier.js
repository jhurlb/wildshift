'use strict';
// A second itinerary. Adjacent chapters share water, snow or terrain
// at each transfer. 'id' selects a handling and audio family only.
const frontier=[
 // name, ride, family, rig, sky, fog, surface, grade, route, event, move, branch, incident
 ['BREAKBULK','BMX',8,'atv',0x7695ac,0xbdced1,0x777779,0,'BONDED SHED','YARD LIGHTS','TABLETOP',6,6],
 ['AZURE COAST','ROAD BIKE',7,'atv',0x507fa9,0xd8dece,0x585760,-.062,'HIGH ROAD','AIR SHOW','CROSS UP',7,1],
 ['ROOT SOUND','AIRBOAT',3,'jet',0x88a89c,0xa7c3b1,0x157d81,0,'CANOPY','SQUALL','FAN TURN',8,8],
 ['OLD ESTUARY','KAYAK',3,'kart',0x577f8d,0xb3cbd0,0x2f9094,0,'ARCHES','WHALE SONG','BOOF',1,3],
 ['SPILLWAY','RAFT',3,'kart',0x6c8694,0xc4d4d5,0x3b757d,-.073,'OUTLET','WHITEWATER','REBOUND',3,2],
 ['SALT MIRROR','LAND YACHT',6,'kart',0x669bd4,0xe6e2df,0xdacfc2,0,'WIND GATES','DUST FRONT','SAIL TRIM',4,8],
 ['CINDER CONE','MOTOCROSS',8,'atv',0x947674,0xcca995,0x55403a,.093,'LAVA TUBE','ASH FALL','MOTO WHIP',1,8],
 ['RED NARROWS','HANG GLIDER',1,'fly',0x518caa,0xe5b391,0x9d5733,-.214,'SLOT CANYON','AIRLIFT','WINGOVER',1,1],
 ['FIR LINE','DOWNHILL MTB',8,'atv',0x6592ac,0xc5d8d1,0x755642,-.138,'OLD GROWTH','ROCKFALL','X UP',2,2],
 ['NORTH PASS','SNOWMOBILE',8,'atv',0x5e7794,0xccd6e8,0xc8e1ef,-.081,'BLUE ICE','WHITEOUT','SLED WHIP',2,2],
 ['STILL FJORD','ICE SKATES',7,'inline',0x537f9f,0xc7deeb,0x88b9c8,0,'ICE PALACE','POLAR LIGHTS','AXEL',1,4],
 ['RAIN STEPS','LONGBOARD',4,'skate',0x56657d,0x92a7b8,0x3e4c57,-.105,'UPPER DECK','POWER CUT','BOARD SPIN',7,7]
].map(([name,ride,id,rig,sky,fog,ground,grade,path,event,trick,branch,incident],i)=>({
 name,ride,id,rig,sky,fog,ground,grade,path,event,trick,branch,incident,
 cycle:[0,1,6,8].includes(i),water:i>=2&&i<=4,rise:[2,6,0,0,0,0,5,-6,-4,-3,0,7][i]
}));
const frontierLaps=[];
function frontierCourse(d){
 while(!frontierLaps.length||d>=frontierLaps.at(-1).finish){
  const prev=frontierLaps.at(-1),base=prev?.finish||0,edges=[base],heights=[prev?.heights.at(-1)||0];
  let until=prev?.until||0;
  for(const ride of frontier){
   until+=ride.water?34:33;
   const end=Math.round(positionAt(until)/20)*20;
   heights.push(heights.at(-1)+ride.grade*(end-edges.at(-1)-60));edges.push(end)
  }
  const finish=edges.at(-1);
  frontierLaps.push({base,finish,edges,until,heights,round:frontierLaps.length,
   cliff:edges[7],summit:edges[9],lake:edges[11],pier:finish+300,circuit:finish+500,
   dive:finish+800,beach:finish+900,city:edges[11]})
 }
 let i=frontierLaps.length-1;
 while(i&&d<frontierLaps[i].base)i--;
 return frontierLaps[i]
}
function frontierSection(d){
 const track=frontierCourse(d),e=track.edges;
 let index=0;
 while(d>=e[index+1])index++;
 const wild=frontier[index],start=e[index],finish=e[index+1],after=frontier[(index+1)%frontier.length];
 return {start,finish,u:d-start,end:finish-d,len:finish-start,track,index,wild,after,
         id:wild.id,next:after.id,round:track.round}
}
function wildHeight(d){
 const sec=frontierSection(d),{index,track,u,len,wild}=sec;
 return track.heights[index]+wild.grade*(curveInt(u,60)-curveInt(u-len+60,60))+branchHeight(d,sec)
}
function wildPose(s){
 const sec=section(s),{index,wild,id}=sec;
 const dt=sec.u<sec.end?sec.u/speedAt(sec.start):-sec.end/speedAt(sec.finish);
 const prev=frontier[mod(index-1,12)],other=dt>=0?prev:sec.after;
 const cross=sec.start||dt<0?step(.54,-.54,abs(dt)):0;
 const hop=sec.start||dt<0?step(.66,0,abs(dt))*(wild.water&&other.water?.56:1.08):0;
 const o={s,id,wild,index,other,cross,dt,hop,fly:0,inline:0,run:0,snow:0,jet:0,skate:0,swim:0,atv:0,kart:0,
  a:70,b:50,c:45,dive:-45,shore:45,e:40,f:-40,street:-40,end:-40};
 o[wild.rig]=1-cross;o[other.rig]+=cross;o.air=o.fly;
 return o
}
function wildWeather(s){
 const {index,wild,after,end,u,start}=section(s),next=(index+1)%12;
 const t=step(100,0,end);
 const local=(i,j)=>+(i===j)*step(0,66,u)*step(0,71,end);
 const w=skyState;
 w.rain=clamp(w.rain*.41+local(index,11)*.92+.36*local(index,2));
 w.wet=max(w.rain,w.snowfall*.48,local(index,10)*.84);
 w.region[0]=local(index,7);
 w.region[1]=local(index,9)+local(index,10)*.51;
 w.region[2]=mix(+wild.water,+after.water,t);
 w.airData[1]=.47*w.region[2];
 w.submerged=0;
 const day=.24+.76*w.day;
 pal.sky=fade(pal.sky,fade(wild.sky,after.sky,t),day*.73);
 pal.haze=fade(pal.haze,fade(wild.fog,after.fog,t),day*.71)
}
function frontierWorld(close){
 const first=max(5,floor((D-41)/10)*10+5);
 for(let s=first;s<D+166;s+=10){
  if((s-D<61)!==close)continue;
  const sec=section(s);
  occlusion=step(118,166,s-D);
  seed=(s+97)*41761;
  here(s,()=>{
   wildTrack(s,sec);
   if(stageAt(s))sideRoute(s,sec);
   else wildScenery(s,sec,step(79,34,s-D))
  })
 }
 occlusion=0
}
function wildTrack(s,sec){
 const {index:i,wild:w,u,end}=sec,flight=i===7;
 const mat=[6.06,3.32,2.16,2.16,2.16,3.27,6.72,0,7.11,2.6,3.87,3.32][i];
 const prev=frontier[mod(i-1,12)],adjacent=u<end?prev:sec.after;
 const overlap=step(72,0,min(u,end))*.5;
 const ground=fade(w.ground,adjacent.ground,overlap);
 if(w.water){
  draw(seaSurface[1],0,-.62,0,42,1.24,10,ground,2.16);
  for(let a of signs){
   box(a*38,-.564,0,34,1,10,0x266281,2.105);
   if(u%20===5)at(4.98*a,waveY(a*5,s,time),0,0,0,.12*cos(s+time),buoy,.75)
  }
 }else if(!flight){
  const span=i===1?15:i===11?19:i===0?32:82;
  box(0,-1.2,0,span,2.4,10,ground,mat);
  // Support the settlement and the two lips of the ravine down to the valley floor.
  if(i===11||i===1)box(i===11?0:-12,-9.25,0,i===11?42:38,18.24,10,0x746b62,3.45);
  if(i===8&&u<70||i===6&&end<70)box(0,-24,0,81.94,46,10,0x79533c,3.45);
  if(i===10)for(let j=0;j<5;j++){
   const x=rnd()*13-6.5;
   rod([x,.011,-4],[x+.88,.011,-2.93],.018,0xd2f1ec,1,5)
  }
 }else{
  if(min(u,end)<60){
   for(const a of signs){
    const d=min(u,end),edge=mod(floor(s/10)+a,5);
    draw(stacks[edge].stack[0],a*20,-45,0,31,47-34*step(0,57,d),18,0x845b3c,3.45);
    if(d<22)for(let j=0;j<3;j++)
     boulder(a*(9.7+j*7.7),1.41+sin(j+s)-d*.175,j-2,8.46,5.4+j,10.7,0x69594b)
   }
   const shelfHeight=d=>-2-32*step(0,57,d);
   const a=shelfHeight(min(u-5,end+5)),b=shelfHeight(min(u+5,end-5));
   box(0,min(a,b)-17.45,0,14.91,35.74,10,0x614230,3.45);
   at(0,(a+b)/2,0,atan2(b-a,10),0,0,()=>box(0,0,0,15,4,Math.hypot(b-a,10)+.2,ground,6.06))
  }
 }
 for(const a of signs){
  for(const j of [-1,0,1]){
   const x=a*1.425,z=j*3.333,y=w.water?.047+waveY(x,s-z,time):.015;
   if(flight||w.water)draw(gem,x,y,z,.093,.061,1.95,0xc1dfed,1.86);
   else if(i!==9)box(x,y,z,.072,.014,1.84,i===5?oxide:linen,6.18)
  }
  if(!w.water&&!flight){
   box(a*4.51,.011,0,.119,.021,10,i===10?cream:orange,6.17);
   if(u%20===5){
    cyl(a*4.95,.69,0,.075,1.54,graphite,1,6);
    box(a*4.94,1.33,0,.152,.44,.115,a===1?orange:cream,3.93)
   }
  }
 }
 if(u===5&&sec.start)for(let a of signs){
  if(flight)girder([a*5.35,0,0],[a*10,-2,0],.55,.47,graphite,6.29);
  box(a*5.35,3.91,0,.39,8.6,.52,ink,6.29);
  for(let j=0;j<4;j++)box(a*5.35,4.5+j*.74,.275,.26,.53,.073,j%2?turq:cream,3.94);
  girder([a*5.35,7,0],[a*3.43,8.6,0],.24,.29,turq,6.29)
 }
}
function wildScenery(s,sec,near){
 const {index:i,u}=sec,k=floor(u/10);
 for(const a of signs){
  const x=a*(7.74+rnd()*3.36);
  if(i===0){
   for(let j=0;j<2+k%3;j++)at(a*8.31,j*2.58,0,0,half,0,()=>{
    box(0,1.27,0,9.63,2.5,2.72,pick(liveries),6.18);
    for(let q=-8;q<=8;q++)box(q*.55,1.23,1.367*a,.094,2.33,.062,graphite,6.29);
    box(0,2.46,0,9.69,.112,2.81,alloy,6.29)
   });
   if(k%5===2){
    box(a*11,10.41,0,1.63,20.82,2.11,orange,6.18);
    box(a*8.33,17,0,16.59,1.34,1.6,yellow,6.18);
    girder([a*11,20,0],[a*1,17.6,0],.17,.14,ink);
    box(a*2.5,15.26,0,2.41,2.2,2.02,oxide,6.1)
   }
  }else if(i===1||i===11){
   fence(s,a,false);
   if(a<0||i===11){
    if(k%2===0)house(a*12,-.65,0,13,7+4*rnd(),7,a,near);
    if(k%3===1)palm(a*6.54,-.6,0,7,a)
   }else{
    box(41,-5.2,0,79,2,10,sea,2.08);
    if(k%6===3)sailboat(25,-4.21,0);
    if(k%4===0)draw(stacks[k%5].stack[0],16,-4.2,1,9,5.61,11,0x8d8d81,2.46)
   }
   if(i===11&&k%3===0)streetLamp(a)
  }else if(i===2){
   const h=4+4*rnd();
   cyl(x,h*.52,0,.79,h,0x654536,.57,10,3.03);
   for(let n=0;n<7;n++){
    const z=sin(n*2.4)*3.6,dx=cos(n*2.4)*2.28;
    rod([x,1.4,0],[x+dx*.78,1.11,z*.68],.233,0x573a24,.72,7,3.02);
    rod([x+dx*.78,1.11,z*.68],[x+dx,-.31,z],.17,0x594930,.7,7,3.02);
    if(n<4)boulder(x+dx,h-.31+rnd(),z,6.32,3.8,5.9,n%2?0x486b35:0x315338)
   }
   palm(a*14,-.6,2,10+rnd()*6,a)
  }else if(i===3){
   const h=4+6*rnd();
   if(k%4===1){
    box(x,h*.42,0,3.07,h+2,3.1,0xaca68e,6.05);
    cyl(x,h+1,0,4.88,3.22,0x42665a,.024,8,6.29)
   }else house(a*10.71,-4,0,8.41,h+3,7.9,a,near);
   cyl(a*6.17,.28,2,.24,2.34,oxide,1,8,3.02)
  }else if(i===4){
   box(a*8,4,0,4,13+sin(s*.03)*3,10,0x8b9493,6.06);
   box(a*6,4,.67,1,14,.86,0x90867b,6.09);
   if(k%4===1){
    box(a*3,9.68,0,6,1.02,3.21,graphite,6.29);
    for(let j=0;j<3;j++)draw(runnel,a*5.93,2.22,-2+j,-.17*a,.21,.68,0x99daef,5.71)
   }
  }else if(i===5){
   if(sec.end<86)boulder(x,.07,0,4.7,5*step(86,0,sec.end),7.2,0x705c4f);
   if(k%3===1){
    const xx=a*(14+13*rnd()),r=5;
    cyl(xx,8,0,.56,16,ice,.44,12,6.51);
    for(let b=0;b<3;b++)at(xx,16,.17,0,.31,time*.74+b*TAU/3,()=>rod([0,0,0],[0,r,0],.48,cream,.09,8,6.5))
   }
   box(x,.02,1,2.24,.035,3.71,0x91aab3,3.87)
  }else if(i===6||i===7){
   const canyon=i===7;
   const j=mod(k+a,5),color=canyon?0xab5831:0x494448;
   drawLOD(stacks[j].stack,near,a*(15+rnd()*2),canyon?-26:-3,0,14,
    canyon?37+14*sin(k*.77):6+4*rnd(),21,color,3.45);
   if(!canyon)for(let n=0;n<4;n++){
    const z=n*2.2-4;
    rod([x,.044,z],[x+sin(n+1),.044,z+2.26],.19,0xff5819,.74,7,3.93)
   }
  }else if(i===8||i===9){
   const snow=i===9||sec.end<63&&k%3;
   if(i===8&&u<70)for(let n=0;n<3;n++)pine(a*(14+6*n),-.32,3.2*sin(s+n),10+4*cos(s*.71+n),false);
   for(let j=0;j<3;j++){
    const h=5+rnd()*8;
    pine(a*(6.52+5.31*rnd()),-.43,j*3.51-3.6,h,snow)
   }
   boulder(x,.65,0,4.51,2.57,7.3,snow?0xe1f3ff:0x56634a)
  }else{
   if(sec.end<65){fence(s,a,false);if(k%2===0)streetLamp(a)}
   draw(stacks[k%5].stack[0],x,-2.3,0,5.11,(4.6+4*rnd())*mix(.39,1,step(0,72,sec.end)),7.3,0xd5eeff,2.43);
   if(k%6===1)at(a*14,.23,0,0,0,0,()=>mountainLodge(a))
  }
 }
}
function frontierDistance(){
 layer=0;
 for(let s=floor((D-61)/40)*40+20;s<D+231;s+=40){
  if(s<0)continue;
  seed=(s+379)*73134;occlusion=step(154,231,s-D);
  const sec=section(s),i=sec.index,ice=i===9||i===10;
  at(0,height(s)-trackY,D-s,0,0,0,()=>{
   for(const a of signs){
    if(i===1&&a===1||i===2||i===5&&a===-1)continue;
    const z=sin(s)*11;
    if(i===0||i===11||i===3)tower(a*(27+13*rnd()),z,14,12+33*rnd(),21,0x65707a,0);
    else if(i===6||i===7){
     draw(stacks[mod(floor(s/40),5)].stack[0],a*49,-42,z,53,67+rnd()*31,76,0x9a4f34,3.45)
    }else summitMesh(s,65*a,-18,z,75,ice?88:31+26*rnd(),89,ice)
   }
   if(i===7)box(0,-43,0,120,2,40,0x905534,3.45);
   if(mod(s,120)===20)cloud((rnd()-.5)*131,32+rnd()*26,0,24+17*rnd())
  })
 }
 occlusion=0;layer=1;
 heavens();box(cam.x,cam.y,cam.z,444,444,444,0xffffff,-2)
}
function wildHazard(h,s){
 const i=h.chapter,type=h.type;
 const snow=i===9||i===10,water=i>=2&&i<=4;
 if(i===7){
  if(!type)balloon(0,-.32,0,.91);
  else if(type===1)bird(1.02,time+s,1.09,0xae7f55);
  else at(0,2.54,0,0,0,.13*sin(time),()=>plane(liveries[h.variant]));
  return
 }
 if(type===2){
  if(water)bird(2.31+.084*sin(s+time*2),time+s,1.24,0xf3eaca);
  else if(snow||i===8||i===6){
   for(const a of signs)rod([a*1.09,0,0],[a*1.03,2,0],.22,0x705745,.76,8,3.03);
   rod([-1.19,1.57,0],[1.19,1.57,0],.52,0x684634,.91,13,3.03);
   for(const a of signs)box(.57*a,1.61,.244,.23,.2,.05,0xf96529,3.91)
  }else barrier(false);
  return
 }
 if(type===1){
  if(water)at(0,waveY(h.l*LANE,s,time),0,0,0,0,channelBoom);
  else if(snow||i===8||i===6){
   boulder(0,.31,0,2.14,1.46,1.35,snow?ice:0x635246);
   if(snow)stone(0,.82,0,1.86,.46,1,0xe2faff)
  }else barrier(true);
  return
 }
 if(water){
  if(i===2||i===4){
   boulder(0,.44,0,2.46,2.28,2.58,0x4b4a39);
   if(i===2)palm(0,.71,0,4.73,1)
  }else boat(h,s)
 }else if(i===1||i===11)traffic(h.color,false,h.s-s,headlamps(h));
 else if(i===8||i===9)pine(0,0,0,4.45,snow);
 else if(i===6||i===10)draw(stacks[h.variant%5].stack[0],0,-.04,0,2,3.1,1.62,snow?0xbce0ea:0x63382e,3.45);
 else{
  cargoBox();at(0,1.24,0,0,.08,0,cargoBox)
 }
}
