'use strict';
const seaGlassUI=0x77e5d6;
function tourButton(x,y,scale){
 const q=mode==='play'?1:hit('log','Choose tour and jacket',x,y,230*scale,62*scale);
 at(x,y,62,0,0,0,()=>{
  draw(ticket,0,-3,0,1,62,4,0x101a21);
  draw(ticket,0,0,3,1,62,2,0x859498);
  draw(ticket,0,0,5,.99,60,1,hudInk);
  text3('TOURS + GEAR',-81,12,9,11,seaGlassUI,0,-1);
  text3(expedition?'FRONTIER':'COAST RUN',-84,-9,10,16,white,.09,-1);
  draw(arrowhead,80,0,9,.82,.82,2,white)
 },q*scale)
}
function journalPage(){
 const s=min(W/469,H/608,1.32),count=stampCount(),open=unlocked();
 function entry(id,label,y,active){
  const q=hit(id,label,0,y*s,362*s,58*s);
  at(0,y,11,0,0,0,()=>{
   round(0,0,0,362,58,2,4,active?0x1b554f:0x303b41);
   box(-179,0,3,4,56,1,active?seaGlassUI:0x647479);
   text3(label,-159,10,6,17,white,.07,-1);
   text3(id==='coast'?'10 RIDES / START ON FOOT':'12 RIDES / START ON BMX',-159,-12,6,9,active?seaGlassUI:0xc8d2cf,0,-1);
   const n=id==='coast'?order.length:frontier.length;
   for(let j=0;j<n;j++){
    const k=id==='coast'?(order[j]===9?21:order[j]):frontierOrder[j]+9;
    box(48+j*10,0,5,6,18,1,(journal.stamps>>k)&1?0xffba55:0x152328)
   }
  },q)
 }
 at(0,0,56,0,0,0,()=>{
  plate(0,0,0,420,574);
  text3('FIELD LOG',-181,243,12,29,white,.09,-1);
  text3(count+' / 22',179,249,12,17,0xffbd5b,0,1);
  text3('COMPASSES',179,227,12,9,cream,0,1);
  entry('coast','COAST RUN',170,!expedition);
  entry('frontier','FRONTIER',101,expedition);
  text3('JUMP THROUGH TEAL GATES FOR SIDE ROUTES',0,38,12,10,seaGlassUI);
  text3('JUMP FOR THE COMPASS TO EARN GEAR',0,17,12,10,white);
  for(let i=0;i<finishes.length;i++){
   const [name,c,price]=finishes[i],x=(i-3)*52;
   if(i<open)hit('dye'+i,name+' jacket',s*x,-31*s,46*s,45*s);
   if(i===journal.coat)round(x,-31,9,46,44,1,4,white);
   round(x,-31,11,39,37,2,3,i>=open?fade(c,ink,.59):c);
   if(i>=open)text3(price,x,-31,14,11,white)
  }
  text3(finishes[journal.coat][0]+' JACKET',0,-74,11,12,white);
  shieldButton(-118,s);
  text3('BEST CHAIN  '+journal.flow+'     /     RACE WINS  '+journal.duels,0,-166,12,11,seaGlassUI)
 },s);
 playButton('close','DONE',0,-227*s,1.02*s)
}
function lineHud(k,x,y,mobile,t){
 const l=line,f=l.forks.get(t.start);
 if(elapsed<.56)return;
 const edge=y-(mobile?106:54)*k;
 at(x+76*k,edge,15,0,0,0,()=>{
  const on=l.flow>0;
  round(0,0,0,152,32,2,4,hudInk);
  text3(on?'X2 FLOW':l.chain?'FLOW '+l.chain:'FLOW',-61,0,5,10,on?seaGlassUI:cream,0,-1);
  if(l.chain&&!on){
   const w=120*clamp((l.until-elapsed)/4.8);
   if(w>.01)box(-60+w/2,-11,4,w,1.4,1,seaGlassUI)
  }
  for(let j=0;j<3;j++){
   const x=7+27*j;
   box(x,0,3,23,7,1,midInk);
   const fill=on?clamp(l.flow/3-j):+(j<l.chain);
   if(fill)box(x-11.5*(1-fill),0,4,23*fill,7,1,seaGlassUI)
  }
 },k);
 let cue='',tone=seaGlassUI,wait=0;
 function timing(q,title,key,early,late,lead){
  const left=(q.s-D)/speed,dir=['LEFT','CENTRE','RIGHT'][q.l+1];
  if(left>early){wait=clamp((left-early)/(lead-early));tone=cream}
  return dir+' / '+(wait||left<late?title:key+' NOW')
 }
 const timeTo=t.end/speedAt(t.finish);
 if(timeTo<1.6&&timeTo>.1){
  const down=[1,3,5].includes(t.id);
  const now=timeTo<.59;
  wait=l.pass?0:clamp((timeTo-.59)/1.01);
  cue=l.pass?'TRANSFER LOCKED':(down?'DOWN':'UP')+(now?' NOW':' AT LAUNCH');
  if(!now&&!l.pass)tone=white
 }else if(l.roll){
  cue=l.roll.abort?'TUCK':l.roll.land?'LOCKED':runner.airTime<.559?'GET READY':'DOWN NOW';
  if(runner.airTime<.559){tone=white;wait=clamp((.559-runner.airTime)/.559)}
 }else if(f){
  const ahead=(f.gate.s-D)/speed,brass=(f.mid.s-D)/speed;
  if(!f.choice&&ahead<1.8&&ahead>0)cue=timing(f.gate,'SIDE ROUTE','UP',.69,.093,1.8);
  else if(f.choice===1&&brass<1.66&&brass>0){cue=timing(f.mid,'COMPASS','UP',.62,.12,1.66);tone=0xffca62}
  else if((f.skill.s-D)/speed<1.45&&(f.skill.s-D)/speed>-.08&&!f.bonus)
   cue=timing(f.skill,f.move,f.move==='LAUNCH'?'UP':'DOWN',f.move==='LAUNCH'?.34:.48,.04,1.45);
  else if(f.trial===1)cue='KITE / COINS + STYLE   '+min(f.goal,floor(l.trialScore))+' / '+f.goal;
  else if(f.started&&f.idx<f.event.length){cue='ORANGE GATES   '+f.won+' / '+f.event.length;tone=0xffb16d}
  else if(!t.start&&elapsed>10&&elapsed<13&&!l.peak)cue='UP TWICE TO TRICK'
 }
 if(!cue&&l.flash>0)cue=l.label;
 if(!usedControls&&elapsed<4.4)cue='';
 if(cue){
  const width=max(144,16+cue.length*11.4),size=min(k,W/(width+20));
  at(0,-H*.386,33,0,0,0,()=>{
   round(0,0,0,width,35,2,5,hudInk);
   text3(cue,0,.6,5,12,tone,.036);
   if(wait>0)for(const a of signs)box(a*(width-6)*wait*.5,-15,5,(width-6)*wait*.5,2,1,seaGlassUI)
  },size)
 }
}
