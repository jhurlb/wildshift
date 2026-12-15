'use strict';
// Cosmetics never change collision width, invulnerability or charge.
// Preview reuses the current pose and track, on a separate animation clock.
const shieldNames=['CLASSIC','SLIPSTREAM','GLASS','ORBIT','AURA'];
// Start existing saves on Aura as well. An explicit selection after this
// update still persists, including a deliberate return to Classic.
const shieldPreference='shield.v2';
function preferredShield(){
 const choice=savedValue(shieldPreference);
 return choice!=null&&/^[0-4]$/.test(choice)?Number(choice):4
}
let shieldStyle=preferredShield();
let shieldOrigin='log',shieldDraft=0,shieldTime=0;
const shieldIndex=()=>mode==='shields'?shieldDraft:shieldStyle;
function shieldControl(id){
 if(id==='shields'){
  shieldOrigin=mode;shieldDraft=shieldStyle;shieldTime=time;
  mode='shields';return true
 }
 if(mode!=='shields'||id==='audio')return false;
 if(id==='shieldApply'||id==='shieldCancel'){
  if(id==='shieldApply'){shieldStyle=shieldDraft;saveValue(shieldPreference,shieldStyle)}
  mode=shieldOrigin
 }else if(id==='shieldNext'||id==='shieldPrev'){
  shieldDraft=mod(shieldDraft+(id==='shieldNext'?1:-1),shieldNames.length)
 }
 return true
}
function shieldButton(y,s){
 const q=hit('shields','Preview shield styles',0,y*s,354*s,42*s);
 at(0,y,18,0,0,0,()=>{
  round(0,0,0,354,40,3,4,0x314950);
  draw(bolt,-151,0,5,16,20,2,seaGlassUI);
  text3('SHIELD',-130,0,5,12,white,0,-1);
  text3(shieldNames[shieldStyle],126,0,5,12,seaGlassUI,0,1);
  draw(arrowhead,152,0,6,.58,.58,2,white)
 },q)
}
function shieldPanel(W,H){
 const s=min(1.15,W/416,H/402),top=H*.5-45*s,bottom=-H*.5+42*s;
 at(0,top,16,0,0,0,()=>{
  plate(0,0,0,370,64);
  text3('SHIELD  /  '+(shieldDraft+1)+' OF '+shieldNames.length,0,12,7,10,seaGlassUI);
  text3(shieldNames[shieldDraft],0,-10,7,18,white,.09)
 },s);
 for(const a of signs){
  const id=a<0?'shieldPrev':'shieldNext';
  const q=hit(id,a<0?'Previous shield':'Next shield',a*150*s,top,63*s,60*s);
  at(a*150*s,top,25,0,0,a<0?PI:0,()=>draw(arrowhead,0,0,2,1,1,2,white),q*s)
 }
 const back=hit('shieldCancel','Cancel shield selection',-116*s,bottom,138*s,54*s);
 at(-116*s,bottom,31,0,0,0,()=>{
  plate(0,0,0,138,54);text3('CANCEL',0,0,7,14,white)
 },back*s);
 playButton('shieldApply','USE SHIELD',78*s,bottom,.91*s)
}
// Twin tapering fins are closed triangular sections. A narrow spine catches
// the light even when seen edge-on, without a transparent sheet over the road.
function lightFin(){
 const data=[];
 const point=(j,k)=>{
  const f=j/24,b=.021+.979*pow(sin(PI*f),.63),a=TAU*k/3;
  return [.69+.295*sin(PI*.889*f)+.024*b*cos(a),
   .06+.22*sin(f*5.79)-.184*f+.063*b*sin(a),-.962+2.34*f]
 };
 for(let j=0;j<24;j++)for(let i=0;i<3;i++)quad(data,point(j,i),point(j+1,i),point(j+1,i+1),point(j,i+1));
 for(const j of [0,24])tri(data,point(j,0),point(j,1),point(j,2));
 return mesh(data)
}
const slipFin=lightFin();
const glassScale=prism([[-.49,.17],[-.28,.47],[.334,.412],[.51,.18],[.416,-.32],[.04,-.508],[-.491,-.286]]);
function slipstream(w,h,d,t,pulse,power){
 const a0=layer,k=occlusion;
 layer=2;
 for(const a of signs){
  for(let j=0;j<2;j++){
   const swing=.093*sin(t*3.91+j*.7+a*.57),z=.08*j;
   const y=(.218-.395*j+swing)*h,depth=d*(1.05-.153*j);
   at(0,y,z,.044*sin(t*4.2+a),0,.032*a*cos(t*6.13),()=>{
    occlusion=1-(j?.78:.98)*power;
    draw(slipFin,0,0,0,a*w*(1+.091*j),h*(1-.32*j),depth,j?0xffc85f:0x36fff3,8.04);
    occlusion=1-.163*power;
    draw(slipFin,0,0,0,a*w*(1+.09*j),h*(1.32-.31*j),depth,j?0xff941e:0x14cbe6,8.06);
    for(let i=0;i<5;i++){
     const f=mod(.85*t+.2*i+.12*j+.04*a,1);
     const x=a*w*(1+.091*j)*(.69+.295*sin(PI*.889*f));
     const v=h*(1-.32*j)*(.06+.22*sin(f*5.79)-.184*f);
     const r=.056*(.46+.54*sin(f*PI));
     occlusion=1-.91*power;
     draw(gem,x,v,depth*(-.962+2.34*f),r,r,.274,0xeaffff,8.042)
    }
   })
  }
 }
 layer=a0;occlusion=k
}
function glassField(w,h,d,t,pulse,power){
 const band=layer,k=occlusion;
 layer=2;
 for(const a of signs)for(let i=0;i<5;i++){
  const angle=.46+i*.552;
  const sweep=.049*sin(t*2.08+i*.917+a*.41);
  const x=a*(w+.022)*sin(angle),z=d*cos(angle);
  const y=(.105+.26*sin(angle*1.52-.71)+sweep)*h;
  const span=.558*Math.hypot(w*cos(angle),d*sin(angle));
  const height=h*(.56+.28*sin(angle));
  at(x,y,z,-.21*cos(angle),a*angle,-a*.124,()=>{
   occlusion=1-.90*power;
   draw(glassScale,0,0,0,span,height,.039,i===2?0xa2f7f4:0x80d0ff,8.12);
   occlusion=1-.84*power;
   rod([-.264*span,.472*height,.025],[.319*span,.412*height,.025],.018,i===2?0xffd06d:0xb4fffb,1,6,8.045)
  })
 }
 layer=band;occlusion=k
}
function orbitField(w,h,d,t,pulse,power){
 const band=layer,k=occlusion;
 layer=2;
 for(let i=0;i<3;i++){
  const angle=TAU*i/3+t*2.37,accent=i===0?0xffc252:0x60f8f4;
  const point=f=>[w*1.108*sin(f),h*(.364*sin(f*2.+t*.79)-.093),d*1.107*cos(f)];
  const [x,y,z]=point(angle);
  at(x,y,z,.078*cos(angle),angle-half,.14*sin(angle),()=>{
   occlusion=k+(1-k)*(1-power);
   draw(sphere,0,0,0,.217,.158,.314,0x182d3e,4.23);
   draw(sphere,0,.031,-.049,.218,.131,.218,0xe8dfca,4.33);
   for(const a of signs)at(a*.089,0,-.013,.016,-a*.143,0,()=>{
    round(0,0,0,.04,.103,.194,.019,0x152939,4.12);
    draw(gem,a*.019,0,-.01,.027,.047,.178,accent,8.043)
   });
   draw(sphere,0,0,.134,.126,.106,.076,accent,8.043);
   draw(gem,0,0,.245,.094,.092,.242+.058*sin(30*t+i),accent,8.044)
  });
  let prev=point(angle);
  for(let j=1;j<=25;j++){
   const p=point(angle-j*.072),f=1-j/26;
   occlusion=1-.9*power*f;
   rod(prev,p,.061*f+.006,accent,.97,5,8.043);
   prev=p
  }
 }
 layer=band;occlusion=k
}
// All styles share the same burst on pickup and on a save.
function styleShield(style,w,h,d,y,r,t,pulse,power){
 at(0,y,0,0,0,0,()=>{
  if(style===1)slipstream(w*r,h*r,d*r,t,pulse,power);
  if(style===2)glassField(w*r,h*r,d*r,t,pulse,power);
  if(style===3)orbitField(w*r,h*r,d*r,t,pulse,power);
  if(style===4){
   const old=layer,k=occlusion;
   layer=2;
   for(let i=0;i<22;i++){
    const f=mod(t*.61+i*.618,1),a=t*1.31+i*1.478;
    const x=.836*w*cos(a),z=.825*d*sin(a);
    const sz=.017+.009*cos(a);
    occlusion=1-.946*power*sin(f*PI);
    draw(gem,x,(1.413*f-.74)*h,z,sz,.147,sz,i%3?0x87fff6:0xc0e6ff,8.042)
   }
   layer=old;occlusion=k
  }
 })
}
