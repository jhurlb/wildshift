'use strict';
// The studio shares all meshes, materials, joint solves and steering with
// the game. Level the course, freeze travel, then rotate around each rig.
turnScale=()=>0;
tilt=()=>0;
const viewNames=['FRONT','BACK','LEFT','RIGHT','TOP','BOTTOM'];
const angles=[[0,PI],[0,0],[0,half],[0,-half],[half,0],[-half,0]];
const stations=[140,1200,2140,3311,7726,4813,9466,11273,6135,140];
const sheetNames=['Run','Wingsuit','Snowboard','Jet-ski','Skateboard','Sea-scooter','Go-kart','Inline','ATV','Character-T-pose'];
const say=s=>document.getElementById(s);
const labels=['Run','Wingsuit','Snowboard','Jet ski','Skateboard','Sea scooter','Go-kart','Inline skates','ATV','T-pose'];
function studioPose(id,kind,frame){
 if(id===9)kind='neutral';
 play();D=stations[id];speed=speedAt(D);time=elapsed=timeAt(D);extend();hazards=[];tokens=[];
 for(let i=0;i<25;i++)tick(1/120);
 if(kind==='turn')action('right');
 if(kind==='tuck')action('down');
 if(kind==='jump'||kind==='land')action('up');
 const steps=({turn:13,tuck:31,jump:51,land:111})[kind]||0;
 for(let i=0;i<steps;i++)tick(1/120);
 const p=runner;
 if(!steps){
  p.stride=TAU*(frame+.21);
  p.ride.stroke=TAU*(frame+.22);
  if(id===5)time=(80+frame)*TAU/6;
 }
 if(kind==='crash')p.fall=.61;
 p.x=0;const pose=posture(D);pose.studio=true;
 if(id===9){
  pose.neutral=true;p.cloth=newCloth();
  p.age=1;p.chest=p.bank=p.cut=p.cloth.flutter=0
 }
 elapsed=3;weather(120);trackY=height(D);
 Object.assign(skyState,{day:.85,wet:.07,sun:[-.42,.646,.637],side:[.835,0,.551],up:[.356,.764,-.54],
                         hemi:[1.07,1.119,1.155],ground:[.81,.82,.85],submerged:0});
 pal.light=0xfff2df;
 return pose
}
function studioEquipment(id,m,pose){
 const r=newRide();
 switch(id){
 case 0:case 7:
  for(const a of signs)at(.146*a,0,0,0,0,0,()=>footwear(m,a,{sole:M,cuff:M}));
  break;
 case 1:avatar(runner,{...pose,suitOnly:true});break;
 case 2:snowDeck({...m,edge:0,bearing:0,edgeLift:0});break;
 case 3:jet(0);break;
 case 4:skateDeck(r,{});break;
 case 5:
  at(0,0,-.192,-half,0,0,()=>seaScooter(r,false));
  for(const a of signs)at(a*.239,0,.1,-PI,0,0,()=>footwear(m,a,{sole:M,cuff:M}));
  break;
 case 6:goKart(orange,0,{},D);break;
 case 8:fourWheeler(0,0,D)
 }
}
// Take bounds after posing. A dive can lower the hands by a metre.
 // Use the same world scale and centre for all six projections.
function modelBounds(model){
 const lo=[Infinity,Infinity,Infinity],hi=lo.map(v=>-v);
 model();
 for(const shape of items){
  const u=shape.u;
  for(let p=0;p<shape.i;p+=shape.stride)for(let k=0;k<3;k++){
   const i=p+4*k;
   const h=abs(u[i])*shape.extentX+abs(u[i+1])*shape.extentY+abs(u[i+2])*shape.extentZ;
   lo[k]=min(lo[k],u[i+3]-h);hi[k]=max(hi[k],u[i+3]+h)
  }
  shape.i=0
 }
 const span=max(...hi.map((v,i)=>v-lo[i]));
 return {span,center:hi.map((v,i)=>.5*(v+lo[i]))}
}
// Save the renderer's real instance records before rotating the assembly.
// A repeated call to the source builder could advance the random sequence,
// alter detail levels, or reset the course transform in the middle of a tile.
function snapshot(entry,phase){
 const oldSeed=seed,oldM=M;
 time=.37+entry.period*phase;seed=67112;
 entry.build(phase);M=oldM;seed=oldSeed;
 const parts=[],low=[Infinity,Infinity,Infinity],high=low.map(x=>-x);
 const sy=sin(entry.yaw),cy=cos(entry.yaw);
 function take(o,b){
  if(!b.i)return;
  const u=b.u,vertices=o.studyVertices;
  for(let i=0;i<b.i;i+=o.stride){
   const frame=Array.from(u.subarray(i,i+12));
   for(let j=0;j<4;j++){
    const x=frame[j],z=frame[j+8];
    frame[j]=x*cy+z*sy;frame[j+8]=z*cy-x*sy
   }
   const trim=o.stride===19?u[i+17]:0,taper=o.stride===19?u[i+18]:0;
   for(let j=0;j<vertices.length;j+=6){
    let x=vertices[j],y=vertices[j+1],z=vertices[j+2];
    if(trim<0&&y>0){x*=taper;z*=taper}
    if(trim>0){
     const a=Math.sign(x)*.5,b=Math.sign(y)*.5;
     x=a+4*trim*(x-a);y=b+4*taper*(y-b)
    }
    for(let k=0;k<3;k++){
     const h=4*k,p=frame[h]*x+frame[h+1]*y+frame[h+2]*z+frame[h+3];
     low[k]=min(low[k],p);high[k]=max(high[k],p)
    }
   }
   parts.push({o,frame,data:u.slice(i+12,i+o.stride)})
  }
  b.i=0
 }
 for(const o of items)take(o,o);
 for(const list of translucent){
  for(const b of list)take(b.mesh,b);
  list.length=0
 }
 const span=max(...high.map((v,i)=>v-low[i]));
 if(!Number.isFinite(span)||span<.001)throw Error('Invalid model bounds for '+entry.name);
 const center=low.map((v,i)=>(v+high[i])*.5),ratio=2/span;
 const model=()=>{
  for(const {o,frame:f,data:u} of parts){
   const matrix=[];
   for(let i=0;i<12;i+=4){
    for(let j=0;j<4;j++){
     matrix.push((j===3?M[i+3]:0)+ratio*(M[i]*(f[j]-(j===3?center[0]:0))+
       M[i+1]*(f[j+4]-(j===3?center[1]:0))+M[i+2]*(f[j+8]-(j===3?center[2]:0))))
    }
   }
   const parent=M;M=matrix;occlusion=u[4];
   const color=(Math.round(u[0]*255)<<16)|(Math.round(u[1]*255)<<8)|Math.round(u[2]*255);
   draw(o,0,0,0,1,1,1,color,u[3],o.stride===18?u[5]:0,u[5],u[6]);
   M=parent;occlusion=0
  }
 };
 model.span=span;model.center=center;model.count=parts.length;
 return model
}
let studyFit,studyCenter,studyPan;
function bindStudio(){
 uniform('studioFit',studyFit);
 uniform('studioCenter',studyCenter);
 uniform('studioPan',studyPan)
}
function inspectRide(id,gear=false,kind='ride',view=-1,phase=0,zoom=1,dx=0,dy=0){
 const entry=catalog[id-10];
 const pose=studioPose(entry?0:id,gear?"ride":kind,gear?0:phase),m=rigPose(runner,pose);
 const name=entry?entry.name:labels[id];
 gear=gear&&hasEquipment(id);
 const sheet=view<0,cols=sheet?3:1,rows=sheet?2:1;
 const cellW=W/cols,cellH=H/rows;
 const model=entry?snapshot(entry,phase):()=>gear?studioEquipment(id,m,pose):avatar(runner,pose);
 if(entry){
  // Hold highlights on the light hulls and snow in the neutral studio.
  skyState.hemi=[.906,.96,1.018];skyState.ground=[.764,.78,.811];pal.light=0xe2d7cb
 }
 const {span,center:[cx,cy,cz]}=entry?{span:2,center:[0,0,0]}:modelBounds(model);
 const scale=min(cellW*.963,cellH*.87)/span*zoom;
 const height=H/scale,width=W/scale;
 studyFit=[entry?model.span*.5:1,entry?entry.yaw:0,view];
 studyCenter=entry?model.center:[cx,cy,cz];studyPan=[dx,dy-.018,0];
 Object.assign(cam,{x:0,y:0,z:8,pitch:0,roll:0,fov:2*Math.atan(.5*height)});
 for(let i=0;i<cols*rows;i++){
  const [rx,ry]=angles[sheet?i:view];
  const x=(i%cols+.5)*cellW-W*.5,y=H*.5-(.5+floor(i/cols))*cellH;
  at((x+dx*cellW)/scale,(y+dy*cellH-.018*cellH)/scale,0,rx,ry,0,()=>{
   at(-cx,-cy,-cz,0,0,0,model)
  })
 }
 sealShadows();
 box(0,0,-4,width*1.1,height*1.1,.12,0xd5dee0,-1.44);
 flush();
 const line=0x9aaab0,ink=0x223139;
 const fontSize=.029*min(cellW,cellH);
 for(let i=0;i<cols*rows;i++){
  const x=(i%cols)*cellW-W*.5,y=H*.5-floor(i/cols)*cellH;
  box(x+.5*cellW,y-1,1,cellW,2,1,line);box(x+1,y-.5*cellH,1,2,cellH,1,line);
  box(x+1.21*fontSize,y-1.61*fontSize,3,.33*fontSize,fontSize,1,signal);
  text3(viewNames[sheet?i:view],x+1.81*fontSize,y-1.61*fontSize,3,fontSize,ink,0,-1);
  text3(name.toUpperCase(),x+cellW-fontSize,y-1.61*fontSize,3,fontSize*.81,midInk,0,1)
 }
 flush(true)
}
function hasEquipment(id){return id<9}
const studioOrder=[9,...order];
function openStudio(){
 let ride=9,gear=false,view=-1,kind='ride',phase=0,zoom=1;
 let dx=0,dy=0;
 const group=say('collection'),picker=say('asset');
 const option=(label,value)=>{
  const node=document.createElement('option');node.textContent=label;node.value=value;return node
 };
 for(const heading of new Set(catalog.map(row=>row.group)))group.append(option(heading,heading));
 let subset=[];
 function selectModel(index){
  ride=subset[mod(index,subset.length)];
  picker.value=ride;gear=false;zoom=1;phase=0;kind='ride';say('phase').value=0;say('pose').value=kind;
  drawStudio()
 }
 function fillModels(){
  subset=[];picker.replaceChildren();
  catalog.forEach((row,i)=>{
   if(row.group===group.value){subset.push(i+10);picker.append(option(row.name,i+10))}
  });
 }
 group.onchange=()=>{
  if(!group.value){ride=9;zoom=1;drawStudio();return}
  fillModels();selectModel(0)
 };
 picker.onchange=()=>selectModel(subset.indexOf(Number(picker.value)));
 say('prev').onclick=()=>selectModel(subset.indexOf(ride)-1);
 say('next').onclick=()=>selectModel(subset.indexOf(ride)+1);
 const choices=say('rides'),panel=say('stage');
 for(const id of studioOrder){
  const button=document.createElement('button');
  button.textContent=labels[id];button.onclick=()=>{ride=id;if(!hasEquipment(id))gear=false;zoom=1;drawStudio()};choices.append(button)
 }
 function drawStudio(){
  const single=view>=0,entry=catalog[ride-10];
  choices.hidden=!!entry;say('kit').hidden=say('posewrap').hidden=!!entry;
  for(const control of ['prev','next','pick'])say(control).hidden=!entry;
  say('count').textContent=entry?(subset.indexOf(ride)+1)+' / '+subset.length:'';
  if(zoom<=1)dx=dy=0;
  panel.classList.toggle('single',single);
  panel.classList.toggle('drag',zoom>1);
  say('kit').disabled=!hasEquipment(ride);
  say('kit').textContent=gear&&hasEquipment(ride)?'Show rider':'Equipment only';
  say('pose').disabled=ride===9||gear&&hasEquipment(ride);
  say('phase').disabled=entry?!entry.period:ride===9||gear&&hasEquipment(ride)||![0,5,7].includes(ride);
  say('zoom').disabled=!single;
  say('angle').value=view;
  say('zoom').value=zoom;
  for(let i=0;i<studioOrder.length;i++)choices.children[i].setAttribute('aria-pressed',studioOrder[i]===ride);
  W=canvas.clientWidth;H=canvas.clientHeight;
  const dpr=Math.min(2.5,Math.max(1.5,devicePixelRatio),Math.sqrt(5600000/(W*H)));
  canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
  inspectRide(ride,gear,kind,view,phase,zoom,dx,dy)
 }
 say('kit').onclick=()=>{gear=!gear;zoom=1;drawStudio()};
 say('pose').onchange=e=>{kind=e.target.value;drawStudio()};
 say('angle').onchange=e=>{view=Number(e.target.value);zoom=1;drawStudio()};
 say('zoom').oninput=e=>{zoom=Number(e.target.value);drawStudio()};
 say('phase').oninput=e=>{phase=Number(e.target.value);kind='ride';say('pose').value=kind;drawStudio()};
 say('save').onclick=()=>{
  const w=canvas.width,h=canvas.height;
  canvas.width=view<0?3072:2048;canvas.height=2048;
  W=canvas.width;H=canvas.height;
  inspectRide(ride,gear,kind,view,phase,zoom,dx,dy);
  const a=document.createElement('a');
  a.download=(catalog[ride-10]?.file||sheetNames[ride])+(gear&&hasEquipment(ride)?'-gear':'')+'-'+(view<0?'views':viewNames[view].toLowerCase())+'.png';
  a.href=canvas.toDataURL('image/png');a.click();
  canvas.width=w;canvas.height=h;drawStudio()
 };
 let start=null,dragged=false;
 canvas.onpointerdown=e=>{
  dragged=false;
  if(view<0||zoom<=1)return;
  start={x:e.clientX,y:e.clientY,dx,dy};
  canvas.setPointerCapture(e.pointerId)
 };
 canvas.onpointermove=e=>{
  if(!start)return;
  const du=e.clientX-start.x,dv=e.clientY-start.y;
  if(!dragged&&Math.hypot(du,dv)<4)return;
  dragged=true;
  const extent=.5*(zoom-1)+.09;
  dx=clamp(start.dx+du/canvas.clientWidth,-extent,extent);
  dy=clamp(start.dy-dv/canvas.clientHeight,-extent,extent);
  drawStudio()
 };
 canvas.onpointerup=canvas.onpointercancel=()=>{start=null};
 canvas.onclick=e=>{
  if(dragged)return;
  const b=canvas.getBoundingClientRect();
  const col=clamp(floor((e.clientX-b.left)*3/b.width),0,2);
  const row=clamp(floor((e.clientY-b.top)*2/b.height),0,1);
  view=view<0?col+3*row:-1;
  zoom=1;drawStudio()
 };
 function followLink(){
  const key=window.location?.hash.slice(1);
  const index=catalog.findIndex(entry=>entry.file===key);
  if(index<0){drawStudio();return}
  group.value=catalog[index].group;
  fillModels();view=-1;
  selectModel(subset.indexOf(10+index))
 }
 window.addEventListener('hashchange',followLink);
 window.addEventListener('resize',drawStudio);followLink()
}
if(typeof snap==='undefined')openStudio()
