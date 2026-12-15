'use strict';
// All visible interface components use an orthographic 3D pass.
// Empty semantic buttons supply accessible focus, pointer and touch targets.
const ui=document.getElementById("ui"),icons={},hudInk=0x172025,midInk=0x3c494c,white=0xf6f4ed;
const hot=new Map();
let seen=new Set(),hover="",down="",uiScale=1;
function hit(id,label,x,y,w,h){
 seen.add(id);let b=hot.get(id);
 if(!b){
  b=document.createElement('button');ui.appendChild(b);hot.set(id,b);
  b.onclick=e=>{e.stopPropagation();down='';hover='';choose(id);b.blur?.()};
  b.onpointerenter=e=>{if(e.pointerType==='mouse')hover=id};
  b.onpointerleave=()=>{hover=down=''};b.onpointerdown=()=>{down=id};
  b.onpointerup=b.onpointercancel=()=>{down=''};
 }
 b.setAttribute('aria-label',label);
 Object.assign(b.style,{width:w+'px',height:h+'px',left:W/2+x-w/2+'px',top:H/2-y-h/2+'px'});
 return down===id?.944:hover===id?1.055:1
}
function glyph(c){
 if(!icons[c]){
  let [w,pts,inds,paths]=glyphs[c],o=[],A=pts.map(([x,y])=>[x/714,y/714-.5,.5]),B=A.map(([x,y])=>[x,y,-.5]);
  for(let i=0;i<inds.length;i+=3){
   let a=inds[i],b=inds[i+1],d=inds[i+2];
   tri(o,A[a],A[b],A[d],[0,0,1]);tri(o,B[d],B[b],B[a],[0,0,-1])
  }
  for(let path of paths)for(let j=0;j<path.length;j++){
   let a=path[j],b=path[(j+1)%path.length];quad(o,A[a],B[a],B[b],A[b])
  }
  icons[c]=mesh(o)
 }
 return icons[c]
}
function text3(str,x,y,z,h,col=white,italic=0,align=0,tint=0){
 str=String(str);let w=0;
 for(let s of str)w+=(glyphs[s][0]/714+.032)*h;
 x-=(align===0?w/2:align===1?w:0);
 let old=M;
 if(italic){M=old.slice();for(let i=0;i<12;i+=4)M[i+1]+=italic*old[i];x-=italic*y}
 for(let s of str){
  if(s!==' ')draw(glyph(s),x,y,z,h,h,max(.14,h*.07),col,tint);
  x+=(glyphs[s][0]/714+.032)*h
 }
 M=old;return w
}
// A compact transit sign, positioned outside the rider silhouette.
const signal=0xe6602b;
function masthead(x,y,k){
 at(x,y,43,0,0,0,()=>{
  round(0,-2,0,330,64,3,3,hudInk);
  box(0,30,3,330,1.2,1,0xa9b3af);
  for(let i=0;i<3;i++)at(-139+i*10,0,6,0,0,-.3,()=>box(0,0,0,6,30,3,signal));
  text3('WILDSHIFT',22,0,8,29,white,.056)
 },k)
}
function plate(x,y,z,w,h,r=4){
 r=min(5,r);
 round(x,y-1,z,w,h,3,r,0x101618);
 round(x,y,z+3,w,h,2,r,0x657071);
 round(x,y,z+5,w-2,h-2,1,r-1,hudInk,.09)
}
function disc(id,x,y,r){
 let q=hit(id,id==='audio'?(muted?'Unmute':'Mute'):id==='pause'?'Pause':id==='close'?'Back':'How to play',x,y,2*r,2*r);
 at(x,y,10,0,0,0,()=>{
  plate(0,0,0,52,52,17);
  if(id==='help')text3("?",0,0,8,25);
  else if(id==='audio'){
   box(-10,0,9,9,12,2,white);
   at(-5,0,9,0,0,half,()=>draw(flag,0,0,0,28,15,2,white));
   if(!muted)for(let k=0;k<2;k++)for(let j=0;j<7;j++){
    let p=i=>[cos(i*.258-.903)*(8+k*6.2)+.5,sin(i*.258-.903)*(8+k*6.2),10];
    rod(p(j),p(j+1),3,white)
   }else for(let a of signs)beam([6,a*5,10],[16,-a*5,10],3.1,white)
  }else if(id==='pause')for(let a of signs)round(a*5.6,0,8,7.1,21,2,2.2,white);
  else for(let a of signs)at(0,0,10,0,0,a*.785,()=>round(0,0,0,26,5.5,2,2,white))
 },q*r/26)
}
function playButton(id,title,x,y,s){
 const q=mode==='play'?1:hit(id,title,x,y,230*s,62*s);
 at(x,y,125,0,0,0,()=>{
  round(0,-3,0,230,62,3,4,0x251e1b);
  round(0,0,3,230,61,3,4,signal,.119);
  box(0,29,6,224,1.2,1,0xfea26e);
  text3(title,0,0,8,19,white,.047);
  for(let a of signs)girder([82,9*a,7],[91,0,7],3.5,3.5,white,0)
 },s*q)
}
function hud(dt){
 seen.clear();
 let k=uiScale=clamp(min(W/855,H/645),W>H?clamp(H/489,.54,.76):.76,1.32),margin=max(9,24*k),r=26*k;
 let x=-W*.5+margin,y=H*.5-margin-r,mobile=W<620*k;
 function topButtons(first){
  disc('audio',-x-r,y,r);disc(first,-x-r-64*k,y,r)
 }
 let menu=mode==='home',enter=mode==='play'&&elapsed<.56;
 if(menu||enter){
  let slide=menu?0:step(0,.55,elapsed);
  const compact=W/H<1.16,signSize=min(W/(compact?430:1020),H/583,1.48);
  const sh=step(0,.4,menu?0:elapsed);
  if(compact){
   masthead(0,H*(.308+.38*slide),signSize);
   playButton('play','PLAY',0,-H*(.42+.226*sh),min(W/351,H/662,1.37))
  }else{
   const sx=x-(340*signSize+margin)*sh;
   masthead(sx+165*signSize,-H*.5+margin+112*signSize,signSize);
   playButton('play','PLAY',sx+115*signSize,-H*.5+margin+35*signSize,signSize)
  }
 }
 if(menu){
  at(x+72*k,y,6,0,0,0,()=>{
   plate(0,0,0,144,52);
   box(-59,0,8,3,28,1,signal);
   text3('BEST',-47,10,10,10,0xb8c7ca,0,-1);
   text3(best+' M',-47,-8,10,best>99999?14:17,white,0,-1)
  },k);
  topButtons('help');
  
 }else if(mode==='play'||mode==='fall'){
  at(x+76*k,y,10,0,0,0,()=>{
   plate(0,0,0,152,55);
   text3(distance()+' M',-61,8,10,distance()>9999?16:19,white,.08,-1);
   coin(-52,-13,12,8,.26,true);
   text3(score,-36,-13,12,12,0xe6bc7f,0,-1);
   if(runner.shield)draw(bolt,54,-8,13,17,20,2,turq)
  },k);
  topButtons('pause');
  let t=section(D),rte=routes[t.id];
  let w=min(W*.38,214*k,W-366*k);if(mobile)w=min(W*.42,214*k);
  at(0,(mobile?y-62*k:y)+(1-step(.37,.95,elapsed))*154*k,8,0,0,0,()=>{
   plate(0,0,0,w,36*k,15*k);
   text3(rte.ride,0,4*k,12,12*k,white,.08);
   round(0,-9*k,11,w-28*k,4*k,1,1.8*k,midInk);
   let n=(w-28*k)*max(.025,t.u/t.len);
   round(-w*.5+14*k+n*.5,-9*k,13,n,4*k,1,1.8*k,signal)
  });
  if(!usedControls&&elapsed>.6&&elapsed<4.4&&mode==='play'){
   let m=step(.6,.95,elapsed)*step(4.4,4,elapsed);
   if(m>0)at(0,-H*.391,32,0,0,0,()=>{
    let touch=navigator.maxTouchPoints>0;
    round(0,0,0,231,38,3,4,hudInk,.14);
    text3(touch?'SWIPE TO MOVE':'USE ARROW KEYS',0,1,5,14,white,.056)
   },m*k)
  }
  if(noteTime>0){
   let a=step(0,.16,noteTime)*step(1.7,1.51,noteTime);
   if(a>0)at(0,min(H*.293,y-(mobile?110:50)*k),27,0,0,0,()=>{
    let w=note.length*14+38;
    round(0,0,0,w,41,3,4,hudInk);text3(note,0,1,6,14,white,.04)
   },a*k)
  }
 }else{
  let help=mode==='help',dead=mode==='over',s=min(W/434,H/480,1.33);
  at(0,0,60,0,0,0,()=>{
   plate(0,0,0,386,416,33);
   text3(help?'HOW TO PLAY':dead?'RUN OVER':'PAUSED',0,152,10,30,white,.124);
   if(help){
    text3('SWIPE OR USE ARROW KEYS',0,98,10,13,turq);
    for(let [i,key,cmd] of [[0,'LEFT / RIGHT','SWITCH LANES'],[1,'UP','JUMP / CLIMB'],[2,'DOWN','DUCK / DIVE']]){
     round(-83,57-i*43,10,141,30,2,9,midInk);
     text3(key,-83,57-i*43,13,12);text3(cmd,1,57-i*43,12,13,white,0,-1)
    }
    draw(bolt,-132,-82,15,23,24,2,turq);
    text3('RINGS BLOCK ONE HIT',20,-82,12,14,0xb3d2d1)
   }else{
    text3(distance()+' M',0,70,15,distance()>9999?37:48,0xffd234,.1);
    if(dead){
     coin(-66,-2,22,14,.23,true);text3(score+' COINS',16,-2,18,16,cream);
     text3(record?'NEW BEST!':'BEST   '+best+' M',0,-42,16,15,turq,.09);text3(failureTip,0,-68,13,11,0xc5dadb)
    }else{
     text3('SWIPE OR USE ARROW KEYS',0,1,12,14,turq);
     text3('LEFT / RIGHT   SWITCH LANES',0,-34,13,12);
     text3('UP   JUMP       DOWN   DUCK',0,-61,14,12)
    }
   }
  },s);
  playButton(help?'close':dead?'retry':'resume',help?'GOT IT':dead?'TRY AGAIN':'RESUME',0,-(help?151:117)*s,.88*s);
  if(!help){
   let q=hit('home','Main menu',0,-176*s,145*s,31*s);text3('MAIN MENU',0,-176*s,125,s*q*13,0xd1d9d8)
  }
 }
 for(let [id,b] of hot)if(!seen.has(id)){b.remove();hot.delete(id)}
 if(showFPS){
  at(-W*.5+margin+50*k,-H*.5+margin+15*k,245,0,0,0,()=>{
   round(0,0,0,100,30,3,10,hudInk);
   text3(displayFPS+' FPS',0,0,5,13,displayFPS>=59?turq:cream,.04)
  },k)
 }
 flush(true)
}
