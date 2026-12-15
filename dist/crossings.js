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
const waterfall=surface(28,19,(i,t)=>{
 const u=i/19,z=3.787*cos(t),lip=1.-sqrt(1.-u);
 return [.421*sin(t)+.89*lip+.177*cos(z*4.44+u)+.084*sin(z*7-u*3),12.61*u-.31,z]
});
function crossings(){
 const current=section(D);
 const next=current.u<42&&current.start>0?section(current.start-1):current;
 if(next.finish-D>156||D-next.finish>41)return;
 const s=next.finish,t=(D-s)/speedAt(s);
 occlusion=step(110,156,s-D);
 at(0,height(s)-trackY,D-s,0,0,0,()=>{
  switch(next.id){
   case 0:cliffGantry(t);break;
   case 1:glacierMouth();break;
   case 2:glacierRunoff();break;
   case 3:diveScene(t);break;
   case 5:boreMouth(t);break;
   case 9:shoreLaunch(t);break;
   default:coastUrbanTransfer(next.id,t,s);break
  }
 })
 occlusion=0
}
