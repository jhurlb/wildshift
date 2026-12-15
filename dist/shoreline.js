'use strict';
// Closed blocks cut from the same tilted beds. The broad planar faces
// come from the angular profile. Successive ledges retreat at different
// heights but carry the same vertical joints all the way to the tide.
function seaStack(kind){
 const phase=kind*2.39996,lean=.136*sin(phase+1.82);
 const rings=[[-.28,0],[-.27,1.19],[-.048,1.119],[.082,1.032],[.162,.868],
  [.191,.89],[.308,.886],[.37,.84],[.391,.726],[.623,.771],[.667,.774],
  [.749,.646],[.83,.622],[.928,.567],[.95,.484],[.986,.369],[1.,0]];
 function station(i,t){
  const [level,radius]=rings[i],y=max(0,level);
  const a=t+.067*y*sin(t*3+phase);
  const x=sin(a),z=cos(a);
  const corner=pow(pow(abs(x),6)+pow(abs(z),6),-1/6);
  const face=sin(3*a+phase)+.52*cos(7*t+.64*phase)+.27*sin(14*t+phase);
  const fault=pow(.5+.5*cos(6*t+.7*phase+.48*sin(4*t)),5);
  const chip=.021*sin(13*t+1.884*i+.4*phase)+.018*cos(7*t-i*1.3+phase);
  const notch=.087*step(.29,.82,y)*sin(phase-t*5);
  const r=.474*radius*corner*(1+.131*face-.241*fault+chip+notch);
  const ledge=r*(.31*x+.173*z+.163*face-.328*fault);
  return [x*r+lean*y,level+ledge*step(-.08,.38,level),z*r+.083*y*cos(phase+.2)]
 }
 const stack=[],surf=[];
 // Nested grids share the silhouette, including the waterline. Use
 // the very same collapse weight for the stone and its breaking wave.
 for(let level=0;level<2;level++){
  const sides=20<<level,rows=8<<level,bands=1<<level;
  const solid=surface(sides,rows,(i,t)=>station(i*(2-level),t),stack[0]);
  stack.push(solid);
  surf.push(surface(sides,bands,(i,t)=>{
   // Work from the outer rim inward to face up while collapsing
   // toward the same angular neighbour as the rock.
   let j=Math.round(t*sides/TAU);
   while(solid.grid[j][1]<0)j+=sides;
   const a=solid.grid[j-sides],b=solid.grid[j],f=-a[1]/(b[1]-a[1]);
   const v=1-i/bands,k=mix(.918,1.206,v);
   return [mix(a[0],b[0],f)*k,v,mix(a[2],b[2],f)*k]
  },surf[0]))
 }
 return {stack,surf}
}
const stacks=Array.from({length:5},(_,i)=>seaStack(i));
const chalk=[0x989187,0x918e88,0x777d81,0x8f8a80,0xa19e95];
// Recessed fracture planes, stepped buttresses and skerries on the
// exposed edge. Use only station-derived variation, independent of LOD.
function outcrop(id,w,h,d,water=true){
 function block(j,x,z,width,height,depth,angle){
  const k=mod(id*7+j*3,stacks.length);
  const {stack,surf}=stacks[k];
  at(w*x,0,d*z,0,angle,0,()=>{
   const sx=w*width,sy=h*height,sz=d*depth;
   const distance=Math.hypot(M[3],M[11]);
   const reach=clamp(10*max(sx,sy,sz),23,118)*(.34+.66*geomDetail);
   const level=step(reach,reach*.5,distance);
   drawLOD(stack,level,0,0,0,sx,sy,sz,chalk[k],2.46);
   // The material fades out by 84 m. Allow for the full radius of
   // the largest shelf before removing the band.
   if(water&&geomDetail>.12&&distance<110)
    drawLOD(surf,level,0,.017,0,sx,.026,sz,0x236380,2.089)
  })
 }
 const side=id%2?1:-1,phase=id*2.178;
 block(0,0,0,1,1,1,.066*sin(phase));
 block(1,-.251,.283,.371,.716+.291*cos(phase),.628,.23);
 block(2,.312,-.064,.396,.612+.386*sin(phase),.937,-.084);
 block(3,-.402,-.132,.247,.492,.673,.167);
 block(4,.073,.436,.251,.461+.274*cos(phase*.81),.37,.158);
 block(10,-.132,.459,.11,.56+.25*sin(phase*1.16),.34,.34);
 block(11,.212,.461,.128,.37+.19*sin(phase),.24,.139);
 block(5,.314,.433,.24,.317,.346,.514);
 block(6,-.517,.268,.189,.261,.412,-.211);
 block(7,-.387,.536,.313,.175,.266,.172);
 block(8,.448*side,.623,.171,.148,.185,-.29);
 block(9,-.526*side,.589,.129,.096,.194,.27)
}
// Back the harbour with long ridges running parallel to the coast.
// Breaks between the nearer shelves frame the towers across open water.
function railShore(s,sec){
 const u=sec.u;
 if(u%80===50&&sec.end>58){
  const i=floor(u/80);
  at(85+11*sin(i*2.64),-8,0,0,-half+.087*cos(i),0,()=>{
   draw(headlands[i%2],0,0,0,133,34+9*sin(i*1.37),40,0x747f86,2.465)
  });
  at(119+9*cos(i*2.15),-8,-27,0,-half+.19*sin(i),0,()=>{
   draw(headlands[1-i%2],0,0,0,152,54+14*cos(i*1.1),48,0x77848b,2.465)
  })
 }
 const berth=mod(u,240);
 if(berth===150&&sec.end>45){
  const f=line.forks.get(sec.start),cross=f?.event[1]||f?.event[0];
  if(!cross||abs(s-cross.s)>26){
   const x=17.36+1.72*cos(s),y=-2.816+waveY(x,s,time)*.66;
   at(x,y,0,.037*sin(time),-.46,.047*cos(time+s),sloop,1.165);
   at(x+4.71,y,-4.136,.116*sin(time),0,.04*cos(time),buoy,.86)
  }
 }
 if(u%40!==10)return;
 const i=floor(u/40);
 const event=line.forks.get(sec.start)?.event;
 const clear=!event?.length||abs((event[1]||event[0]).s-s)>30;
 if(sec.end>87&&i%4!==2&&clear){
  const x=56+8*sin(i*2.76),h=7+3.4*(1+sin(3.71*i));
  at(x,-2.81,-4+6*cos(i*3.11),0,-.719+.42*sin(i*4.78),0,()=>{
   outcrop(i+21,20+5*cos(i*2.4),h,17+4*sin(i*1.62))
  })
 }
 summitMesh(s,-52,-11,0,43,38+16*rnd(),57,true)
}
