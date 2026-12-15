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
 const first=max(5,Math.ceil((D-27)/10)*10+5);
 for(let s=first;s<D+166;s+=10){
  if((s-D<61)!==close)continue;
  const sec=section(s);
  occlusion=step(118,166,s-D);
  seed=(s+97)*41761;
  here(s,()=>{
   wildTrack(s,sec);
   frontierScene(s,sec,stageAt(s))
  })
 }
 occlusion=0
}
function wildTrack(s,sec){
 const {index:i,wild:w,u,end}=sec,flight=i===7;
 const mat=[6.06,3.32,2.16,2.16,2.16,2.628,2.674,0,2.671,2.6,2.644,3.32][i];
 const prev=frontier[mod(i-1,12)],adjacent=u<end?prev:sec.after;
 const overlap=step(72,0,min(u,end))*.5;
 const ground=fade(w.ground,adjacent.ground,overlap);
 if(w.water){
  draw(quality?inlandWater:seaSurface[0],0,-.62,0,42,1.24,10,ground,2.16);
  for(let a of signs){
   box(a*38,-.564,0,34,1,10,0x266281,2.105);
   if(u%20===15)at(4.98*a,waveY(a*5,s,time),0,0,0,.12*cos(s+time),buoy,.75)
  }
 }else if(!flight){
  const span=i===1||i===11?11.6:i===0?96:82;
  box(0,-1.2,0,span,2.4,10,ground,mat);
  // Support the settlement and the two lips of the ravine down to the valley floor.
  if(i===11){
   const y=branchHeight(s,sec);
   // Shops and towers stay rooted in the street below the raised deck.
   box(0,-9.25-y,0,81,18.24,10,0x53545a,3.32);
   if(y>2.16)for(const a of signs){
    box(a*3.772,-.5*(y+2.166),0,1.237,y-1.81,2.761,0x736e64,6.07);
    box(a*3.736,-2.471,0,3.071,.731,3.446,0x534d44,6.09)
   }
  }
  if(i===8&&u<70||i===6&&end<70)box(0,-24,0,81.94,46,10,0x79533c,3.45);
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
 frontierGuides(s,sec);
 if(u===5&&sec.start)for(let a of signs){
  const x=flight||i===8?6.58:5.35;
  if(flight)box(a*x,-1.54,0,.68,3.2,.74,graphite,6.29);
  box(a*x,3.91,0,.39,8.6,.52,ink,6.29);
  for(let j=0;j<4;j++)box(a*x,4.5+j*.74,.275,.26,.53,.073,j%2?turq:cream,3.94);
  girder([a*x,7,0],[a*(x-1.92),8.6,0],.24,.29,turq,6.29)
 }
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
   const y=frontier[i].cycle?2.084:1.886;
   for(const a of signs)rod([a*1.09,0,0],[a*1.03,y+.261,0],.22,0x705745,.76,8,3.03);
   rod([-1.19,y,0],[1.19,y,0],.52,0x684634,.91,13,3.03);
   for(const a of signs)box(.57*a,y+.031,.244,.23,.2,.05,0xf96529,3.91)
  }else if(frontier[i].cycle)at(0,0,0,0,0,0,()=>barrier(false),1,1.126,1);
  else if(i===5)at(0,0,0,0,0,0,()=>barrier(false),1.19,1,1);
  else barrier(false);
  return
 }
 if(type===1){
  if(water)at(0,waveY(h.l*LANE,s,time),0,0,0,0,channelBoom,1,.759,1);
  else if(snow||i===8||i===6){
   boulder(0,.208,0,2.14,1.009,1.341,snow?ice:0x635246);
   if(snow)stone(0,.587,0,1.86,.316,1,0xe2faff)
  }else at(0,0,0,0,0,0,()=>barrier(true),1,.659,1);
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

// Stable course coordinates let the glints move with the eye without the
// fractures swimming underneath. Both surfaces use the same optional mirror.
const frontierSurface=`
 if(abs(g-2.628)<.0005||abs(g-2.644)<.0005){
   bool pan=g<2.63;
   vec2 q=mat2(.96,-.28,.28,.96)*p.xz;
   float shore=textureLod(vapour,vec3(p.x*.035,p.z*.018,.489),1.61).r;
   vec2 warp=vec2(textureLod(vapour,vec3(q*.073,.358),1.68).r,shore)-.5;
   float sheen;
   if(pan){
     // Polygons of raised salt rim the shallow brine pools.
     vec2 r=q*.544+.246*warp+.035*field.ra;
     vec2 cell=vec2(1.,1.73205);
     vec2 a=mod(r,cell)-.5*cell,b=mod(r+.5*cell,cell)-.5*cell;
     vec2 h=abs(dot(a,a)<dot(b,b)?a:b);
     float edge=.5-max(h.x,dot(h,vec2(.5,.8660254)));
     float aa=clamp(fwidth(edge)*.61,.006,.12);
     float crust=(1.-smoothstep(.012,.03+aa,edge))*.04/(.04+aa);
     float crack=1.-smoothstep(.001,.006+aa,edge);
     float pool=smoothstep(.437,.582,shore+.051*field.b+.164*warp.x);
     vec3 salt=c*(.94+.19*shore+.392*field.r+.134*field.b);
     salt+=micro*(.247*crust-.24*crack);
     c=mix(salt,vec3(.41,.56,.61),.77*pool);
     sheen=.11+.78*pool;
     emission+=.35*micro*sunlight*sh*smoothstep(.25,.52,field.a+.41*field.r)*(1.-pool);
   }else{
     // Pressure cracks under clear ice, crossed by hairline skating arcs.
     vec2 v=q*vec2(.81,.429)+warp*1.09+field.ra*.032;
     float seam=abs(sin(v.x+.61*v.y)+.473*cos(v.y*1.643));
     float split=abs(sin(v.y-.127*v.x+.5*warp.x)+.216*cos(v.x*3.4));
     float width=.017+clamp(fwidth(seam),.01,.21);
     float crack=(1.-smoothstep(0.,width,seam))*.051/(.051+width);
     crack+=.44*(1.-smoothstep(.003,.045,split))*smoothstep(.38,.59,shore);
     float groove=abs(sin(p.x*6.71+sin(p.z*.27)*2.6+.087*p.z+.32*field.b));
     float scratches=(1.-smoothstep(.011,.13,groove))*smoothstep(-.22,.162,field.r);
     float bloom=smoothstep(.44,.71,shore+warp.x*.29+.169*field.g);
     float frost=clamp(bloom+.47*smoothstep(3.84,7.,abs(p.x))+.138*field.r,0.,1.);
     c=mix(c*vec3(.52,.741,.821),vec3(.8,.931,.96),.83*frost);
     c+=vec3(.81,.99,1.)*micro*(.73*crack+.097*scratches+.153*field.a);
     sheen=.738-.4*frost;
     emission+=hemi*vec3(.012,.066,.117)*(1.-frost);
   }
   vec3 image=atmosphere(reflection);
   if(capture.z>.001){
     vec4 seen=reflectionAt(.003*field.rb+warp*.004);
     image=mix(image,seen.rgb,capture.z*seen.a);
   }
   // Shallow grooves in the salt crust and overlapping skate cuts.
   float track=abs(mod(p.x+.068*sin(p.z*.36)+1.425,2.85)-1.425);
   float scar=pan?abs(track-.87):abs(track-.218-.14*sin(.601*p.z));
   float cut=(1.-smoothstep(pan?.036:.011,(pan?.069:.023)+.68*fwidth(scar),scar))*micro;
   float compacted=1.-smoothstep(.74,1.337,track);
   float race=1.-smoothstep(3.971,4.671,abs(p.x));
   c*=1.-race*((pan?.21:-.136)*cut+.053*compacted);
   sheen*=1.-race*(.331*cut+.121*compacted);
   float fresnel=sheen*(.17+.71*sq(1.-ndv));
   emission+=image*fresnel;
   c*=1.-.81*fresnel;
   gloss=.088+.51*sheen;
 }else if(abs(g-2.671)<.0005||abs(g-2.674)<.0005){
   // The worn line is wide in the ash field and narrows under the firs.
   bool basalt=g>2.673;
   float humus=textureLod(vapour,vec3(p.x*.107,p.z*.074,.249),1.55).r-.5;
   float wander=.105*sin(.36*p.z)+.058*sin(.12*p.z+1.31);
   float lane=abs(mod(p.x+wander+1.425,2.85)-1.425);
   float rut=(1.-smoothstep(.04,.274,lane+.14*humus))*(1.-smoothstep(3.4,4.,abs(p.x)));
   float bank=smoothstep(3.11,5.91,abs(p.x)+1.61*humus+.51*field.r);
   vec3 edge=basalt?vec3(.194,.142,.127):vec3(.267,.318,.185);
   c=mix(c,edge,.924*bank);
   c*=1.+micro*(.821*field.a+.35*field.r+.105*field.g-.19*rut)+humus*.39;
   c+=micro*.097*smoothstep(.157,.423,field.r+.406*field.b);
   float trail=1.-smoothstep(3.818,4.82,abs(p.x));
   float rill=abs(lane-1.341)+.149*humus+.108*field.r;
   float gravel=1.-smoothstep(.056,.329,rill);
   float border=1.-smoothstep(.027,.116,rill);
   float grain=sin(22.*p.z+abs(p.x+2.*humus)*9.);
   float tread=(1.-smoothstep(.07,.16,fwidth(p.z)))*smoothstep(-.17,.68,grain);
   c+=trail*micro*(gravel*.094+border*.053)*(1.+2.2*field.a+.38*humus);
   c*=1.-trail*(.154*(1.-smoothstep(.31,.991,lane))+.103*rut*tread);
   if(basalt){
     float gap=abs(humus*.84+.137*field.r+.093*field.a);
     float seam=(1.-smoothstep(.002,.032,gap))*bank;
     float heat=smoothstep(-.15,.24,sin(.337*p.z+1.02*p.x)+field.a);
     emission+=vec3(1.,.244,.058)*heat*(1.22*seam+.129*bank)*micro;
   }
   gloss=.035+wet*.167;
 }else if(abs(g-2.676)<.0005){
   float erosion=textureLod(vapour,p*vec3(.071,.24,.069),1.54+2.4*(1.-micro)).r;
   float bed=p.y+.512*erosion+.033*p.z+.12*field.r;
   float band=sin(2.87*bed)+.41*cos(13.462*bed);
   float vein=1.-smoothstep(.08,.23+fwidth(bed),abs(sin(.71*bed)));
   c*=.846+.097*band+.452*field.a+.118*field.b+.232*erosion;
   c+=vec3(.21,.147,.089)*vein;
   c+=vec3(.091,.073,.053)*smoothstep(.356,.78,n.y);
   emission+=c*(.087+.12*(1.-day));
 }else if(abs(g-2.678)<.0005){
   // Larger leaf clumps use mottled light instead of single frond veins.
   float bunch=textureLod(vapour,p*.157,1.39+2.*(1.-micro)).r;
   float tips=smoothstep(.344,.719,bunch+.29*field.r+.23*field.a+.24*local.y);
   c*=.74+.289*field.g+tips*.45;
   c+=vec3(.087,.104,.015)*tips;
   emission+=c*(.062+.21*max(0.,-ndl)+.104*sq(1.-ndv))*sunlight;
 }
`;
