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
// Size labels by their actual mesh advances. Character counts understate a
// wide M, a 2 or the space needed by a sheared final glyph.
function textWidth(str,tracking=.032){
 let w=0;
 for(const ch of String(str))w+=glyphs[ch][0]/714+tracking;
 return w
}
function fitText(str,x,y,z,h,width,color=white,italic=0,align=0){
 return text3(str,x,y,z,min(h,width/(textWidth(str)+abs(italic)+.08)),color,italic,align)
}
function text3(str,x,y,z,h,col=white,italic=0,align=0,tint=0,tracking=.032){
 str=String(str);const w=textWidth(str,tracking)*h;
 x-=(align===0?w/2:align===1?w:0);
 let old=M;
 if(italic){M=old.slice();for(let i=0;i<12;i+=4)M[i+1]+=italic*old[i];x-=italic*y}
 for(let s of str){
  if(s!==' ')draw(glyph(s),x,y,z,h,h,max(.14,h*.07),col,tint);
  x+=(glyphs[s][0]/714+tracking)*h
 }
 M=old;return w
}
const signal=0xe6602b;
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
const ticket=prism([[-115,-.5],[102,-.5],[115,.5],[-102,.5]]);
const arrowhead=prism([[-8,11],[-1,11],[9,0],[-1,-11],[-8,-11],[2,0]],[[0,1,5],[1,2,5],[2,3,5],[3,4,5]]);
function playButton(id,title,x,y,s){
 const q=mode==='play'?1:hit(id,title,x,y,230*s,62*s);
 const label=expedition?hudInk:white,play=id==='play';
 at(x,y,125,0,0,0,()=>{
  draw(ticket,0,-3,0,1,62,4,0x101a21);
  draw(ticket,0,0,4,1,62,3,expedition?seaGlassUI:signal,.12);
  box(6,30,6,215,1.4,1,expedition?0xc9ffed:0xffae77);
  text3(title,play?-9:-7,0,8,play?25:19,label,.16);
  draw(arrowhead,play?69:83,0,8,1,1,2,label);
  if(play)draw(arrowhead,82,0,8,1,1,2,label)
 },s*q)
}
function hudScale(w,h){
 return clamp(min(w/855,h/645),w>h?clamp(h/489,.54,.76):.76,1.32)
}
// Keep the tips visually separate from actions. On phones they share
// the free space below the masthead rather than covering the rider's feet.
function startTipLayout(w,h,margin,k,title,size,stacked){
 const phone=w/h<.8&&w<620;
 const scale=phone?min((w-2*margin-7)/402,1.11,h/619):
   min((w*.355-margin)/201,max(w/1030,.87),h/434,1.48);
 let y=-h*.5+margin+70*size+48*scale;
 if(stacked)y=phone?title.y-title.scale*76-min(32,h*.019)-38*scale:
  max(-h*.09,-h*.5+margin+145*size+44*scale);
 return {x:w*.5-margin-100.5*scale,y,scale}
}
function startTips(layout,slide){
 const {x,y,scale}=layout;
 if(slide>=1||scale<=0)return;
 for(const side of signs){
  const flow=side<0;
  at(side*(x+slide*(W*.5-x+104*scale)),y,27,0,0,0,()=>{
   round(0,0,0,201,76,2,4,0x122029);
   const accent=flow?0xffc36c:seaGlassUI;
   if(flow){
    for(let j=0;j<3;j++)box(-81+j*7,20,3,4,11,1,accent)
   }else{
    at(-74,20,3,0,0,PI,()=>draw(flag,0,0,0,14,12,1,accent))
   }
   text3(flow?'FLOW':'KITE',-57,20,3,14,accent,.1,-1);
   text3(flow?'CHAIN 3 MOVES':'BEAT THE TEAL GHOST',-84,-3,3,10.8,white,0,-1);
   text3(flow?'2X COINS FOR 7S':'WITH COINS + TRICKS',-84,-21,3,10.8,white,0,-1)
  },scale)
 }
}
// Symmetric margins keep the action centred, including in landscape when
// the camera cutout may be at either edge. Read CSS only after a resize.
let insetX=0,insetY=0,measureInsets=true;
window.addEventListener('resize',()=>measureInsets=true);
function hud(dt){
 if(measureInsets&&window.getComputedStyle){
  const css=getComputedStyle(ui);
  insetX=max(parseFloat(css.paddingLeft)||0,parseFloat(css.paddingRight)||0);
  insetY=max(parseFloat(css.paddingTop)||0,parseFloat(css.paddingBottom)||0);
  measureInsets=false
 }
 drawHud(W-2*min(W*.16,insetX),H-2*min(H*.16,insetY));
 flush(true)
}
function fpsBadge(x,y,k){
 at(x,y,245,0,0,0,()=>{
  round(0,0,0,100,30,3,4,hudInk);
  fitText(displayFPS+' FPS',0,0,5,13,88,displayFPS>=59?turq:cream,.04)
 },k)
}
function drawHud(W,H){
 seen.clear();
 let k=uiScale=hudScale(W,H),margin=max(9,24*k),r=26*k;
 let x=-W*.5+margin,y=H*.5-margin-r;
 function topButtons(first){
  disc('audio',-x-r,y,r);disc(first,-x-r-64*k,y,r)
 }
 let menu=mode==='home',enter=mode==='play'&&elapsed<.56;
 let fpsY=-H*.5+margin+15*k;
 if(menu||enter){
  const start=menu?0:elapsed;
  const title=titleLayout(W,H,margin,k);
  masthead(title,step(0,.5,start));
  const stacked=W/H<.84||W<440;
  const size=stacked?min(W/360,H/682,1.37):min(max(W/940,min(.84,W/690)),H/495,1.48);
  const slide=step(0,.4,start);
  const tips=startTipLayout(W,H,margin,k,title,size,stacked);
  startTips(tips,step(0,.329,start));
  const left=stacked?0:x+115*size-(250*size+margin)*slide;
  const bottom=-(H*.5-margin-35*size)-(stacked?(155*size+margin)*slide:0);
  fpsY=max(fpsY,bottom+(stacked?107:31)*size+24*k);
  if(!stacked)fpsY=max(fpsY,tips.y+38*tips.scale+23*k);
  playButton('play','PLAY',left,bottom,size);
  tourButton(-left,bottom+(stacked?76*size:0),size)
 }
 if(menu){
  at(x+72*k,y,6,0,0,0,()=>{
   plate(0,0,0,144,52);
   box(-59,0,8,3,28,1,signal);
   text3('BEST',-47,10,10,10,0xb8c7ca,0,-1);
   fitText(best+' M',-47,-8,10,17,110,white,0,-1)
  },k);
  topButtons('help');
 }else if(mode==='play'||mode==='fall'){
  runHud(W,H)
 }else if(mode==='log')journalPage(W,H);
 else if(mode==='rides')ridePicker(W,H);
 else if(mode==='shields')shieldPanel(W,H);
 else{
  let help=mode==='help',dead=mode==='over',s=min(W/434,H/480,1.33);
  at(0,0,60,0,0,0,()=>{
   plate(0,0,0,386,416,33);
   at(0,181,15,0,0,0,wordmark,.245);
   text3(help?'HOW TO PLAY':dead?'RUN OVER':'PAUSED',0,141,10,30,white,.124);
   if(help){
    text3('SWIPE OR USE ARROW KEYS',0,98,10,13,turq);
    for(let [i,key,cmd] of [[0,'LEFT / RIGHT','SWITCH LANES'],[1,'UP','JUMP / CLIMB'],[2,'DOWN','DUCK / DIVE']]){
     round(-83,57-i*43,10,141,30,2,9,midInk);
     text3(key,-83,57-i*43,13,12);text3(cmd,1,57-i*43,12,13,white,0,-1)
    }
    text3('DOUBLE UP OR X / TRICK',0,-64,12,12,seaGlassUI);
    text3('DOWN ON THE CUE / PERFECT LANDING',0,-86,12,10,cream);
    text3('SHIFT OR TAP FULL METER TO BOOST',0,-106,12,10,0xffca75)
   }else{
    fitText(distance()+' M',0,70,15,47,340,0xffd234,.1);
    if(dead){
     fitText('CHAIN '+line.peak+'  /  PERFECT '+line.perfect+'  /  WINS '+line.wins,0,29,14,10,350,cream);
     const coins=score+' COINS',size=min(16,280/textWidth(coins));
     coin(-7-textWidth(coins)*size/2,-2,22,13,.23,true);text3(coins,14,-2,18,size,cream);
     text3(practice?'PRACTICE':record?'NEW BEST!':'BEST   '+best+' M',0,-42,16,15,turq,.09);text3(failureTip,0,-68,13,11,0xc5dadb)
    }else{
     text3('LEFT / RIGHT   SWITCH LANES',0,16,13,12);
     text3('UP TWICE TO TRICK / DOWN TO DUCK',0,-4,14,10.5);
     text3('SHIFT OR TAP FULL METER TO BOOST',0,-22,14,9.6,0xffca75);
     shieldButton(-55,s)
    }
   }
  },s);
  playButton(help?'close':dead?'retry':'resume',help?'GOT IT':dead?'TRY AGAIN':'RESUME',0,-(help?151:117)*s,.88*s);
  if(!help){
   const x=practice?88*s:0;
   const q=hit('home','Main menu',x,-176*s,156*s,41*s);
   text3('MAIN MENU',x,-176*s,125,s*q*13,0xd1d9d8);
   if(practice){
    const v=hit('rides','Change practice ride',-x,-176*s,167*s,41*s);
    text3('TRY A RIDE',-x,-176*s,125,s*v*13,seaGlassUI)
   }
  }
 }
 for(let [id,b] of hot)if(!seen.has(id)){b.remove();hot.delete(id)}
 if(menu&&showFPS&&W/H>1.29&&fpsY<y-68*k)fpsBadge(x+50*k,fpsY,k)
}
