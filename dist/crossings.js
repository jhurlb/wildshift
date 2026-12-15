'use strict';
const concrete=0xd7cbb7,oxide=0xaf4625,graphite=0x31393d,alloy=0x869297;
function girder(a,b,w,d,c=graphite,g=3.21){beam(a,b,w,c,cube,d,g)}
function cliffGantry(t){
 for(let a of signs){
  const x=a*5.96;
  box(x,3.79,0,1.14,8.53,2.18,concrete,3.26);
  box(x,4.72,1.118,.736,7.07,.17,oxide,3.22);
  rod([x,8.21,-1.44],[x,8.21,1.44],.86,alloy,1,22,3.12);
  at(x,8.21,0,0,0,-a*step(-1.68,-.204,t)*1.461,()=>{
   box(-a*2.91,0,0,5.82,.46,1.18,graphite);
   for(let j=0;j<6;j++){
    box(-a*(j+.47)*.96,0,.622,.911,.411,.081,oxide);
    box(-a*(j+.47)*.96,0,.685,.67,.097,.045,step(-1.31+j*.115,-1.21+j*.115,t)>.5?0x53ede0:0xff9344,3.93)
   }
  });
  for(let i=0;i<5;i++){
   let r=step(-1.52,.67,t);
   at(a*(4.85+7*r+i*.66),1.65+i*.48+4.8*r,-8-i*3-14*r,0,.34*a,a*r*.42,()=>bird(0,time+i,.62))
  }
 }
}
function iceVault(){
 for(let a of signs){
  for(let j=0;j<4;j++){
   let x=a*(8.36+j*.989);
   boulder(x,1.17,-j*1.5,6.12,21+j,9.4,0x89bbd0);
   rod([x,0,1],[a*(6.2+j*.95),11-j,1],1.91,0xb7e9fc,.34,6,2.63)
  }
 }
 boulder(0,11.75,0,25,5.89,7.93,0x6f9eac);
 boulder(0,13.14,.222,26,4.43,8.24,0xeeffff);
 for(let j=-17;j<=17;j++){
  let r=.266+.36*abs(sin(j*78));
  rod([j*.43,11.416,1.934],[j*.43+.071*sin(j),8.417+.37*cos(j)-.67*sin(j*37.35),2.138],r,ice,.062,8,2.64)
 }
}
const waterfall=surface(28,19,(i,t)=>{
 const u=i/19,z=3.787*cos(t),lip=1.-sqrt(1.-u);
 return [.421*sin(t)+.89*lip+.177*cos(z*4.44+u)+.084*sin(z*7-u*3),12.61*u-.31,z]
});
function cascades(t){
 for(let a of signs){
  boulder(a*12,2,-3,9.36,24,14,0x6e8082);
  boulder(a*11,11.5,-3,9,2.87,14,0xd4edf1);
  draw(waterfall,a*6.191,0,-2.12,a,1,1,0x73becb,5.71);
  for(let i=0;i<11;i++){
   let z=1-i*.64,x=a*(6.92+.22*sin(i*1.73));

   let y=mod(i*2.94-time*13,11);
   draw(softPuff,x-a*(1.101-.061*y),y,z,.164,1.13+.081*i,.201,0xb9ebef,5.71)
  }
  const fadeMist=occlusion;
  for(let j=0;j<30;j++){
   const t=mod(time*.88+j*.139,1),z=cos(j*12.79)*3.871-2;
   const arc=4*t*(1-t),x=5.911+.36*sin(j*2.26)-.963*t;
   occlusion=1-(1-fadeMist)*arc*.317;
   draw(softPuff,a*x,.12+t*.673,z,1.14+.84*t,.594+t,1.58+.34*t,ice,8.32);
   occlusion=fadeMist;
   draw(gem,a*(x-.219),.044+arc*(.433+.219*sin(j*1.621)),z,.057,.114,.069,ice,1.805)
  }
 }
}
function diveScene(t){
 const u=step(-1.64,.18,t),leap=sin(PI*u);
 // The whale breaches outside the route and returns to the bay under its own wake.
 if(u>0&&u<1){
  at(10.83,-3.31+6.106*leap,7.81-u*12,.13,1.29,1.03*(u*2-1),()=>whale(0,0,0,0,1.16));
  for(let j=0;j<68;j++){
   let q=mod(time*.819+j*.081,1);
   draw(gem,10.41+2.51*sin(j),leap*10*q*(1-q),7.25-u*12+3.96*cos(j),.13,.312,.151,ice,1.87)
  }
 }
 for(let a of signs){
  for(let i=0;i<5;i++){
   let z=2.91*i-1.4,x=a*(6.72+.46*sin(i));
   cyl(x,1.325,z,.334,3.56,oxide);
   cyl(x,2.631,z,.375,.431,concrete);
   ball(x,3.24,z,.235,.316,.235,0xffbc76,3.92)
  }
  for(let i=0;i<33;i++){
   let q=mod(i*.21+time*.81,1);
   draw(gem,a*(5.34+1.61*sin(i)),5.26*q*(1-q),sin(i*.87)*7,.153,.346,.134,ice,1.87)
  }
 }
}
function crossings(){
 const current=section(D);
 const next=current.u<42&&current.start>0?section(current.start-1):current;
 if(next.finish-D>156||D-next.finish>41)return;
 const s=next.finish,t=(D-s)/speedAt(s);
 occlusion=step(110,156,s-D);
 at(0,height(s)-trackY,D-s,0,0,0,()=>{
  switch(next.id){
   case 0:cliffGantry(t);break;
   case 1:iceVault();break;
   case 2:cascades(t);break;
   case 3:diveScene(t);break;
   case 5:boreMouth(t);break;
   case 9:shoreLaunch(t);break;
   default:coastUrbanTransfer(next.id,t,s);break
  }
 })
 occlusion=0
}
