// Bound the rotated title and tagline together. The plate can go between
// the controls or below them, leaving the rider visible in either case.
run(`{
 for(let w of [280,320,360,390,430,480,512,568,690,768,844,915,984,1024,1280,1440,1920,2560,3200]){
  for(let h of [265,300,320,360,385,412,480,540,600,612,666,724,765,800,844,915,1032,1170,1280,1440,1880,2160]){
   if(w/h>2.6||w/h<.39)continue;
   const k=hudScale(w,h),margin=max(9,24*k),{y,scale}=titleLayout(w,h,margin,k);
   const top=h/2-y-46*scale,left=w/2-250*scale,bottom=h/2-y+76*scale;
   if(!(scale>0&&top>0&&left>0&&bottom<h*(w/h>1.11?.33:.4)))
    throw Error('Title outside safe area '+w+'x'+h);
   if(top<margin+52*k+6&&left<margin+144*k+6)
    throw Error('Title overlaps controls '+w+'x'+h)
   const home=homeLayout(w,h,margin,k,{y,scale});
   if(home.x<122*home.card||home.x+122*home.card>w/2||home.playY-31*home.size< -h/2)
    throw Error('Tour select outside title '+w+'x'+h)
  }
 }
}`)
console.log('Title, Flow and Kite tips leave room for the controls on phone, tablet and desktop.')
// Measure real glyph advances and actual hit rectangles simultaneously.
run(`{
 const drawText=text3,shape=round,rawDraw=draw;
 const vw=W,vh=H,oldFps=uiState.showFPS,oldBest=best;
 let labels=[],panels=[],rects=[],controls=[],frames=0;
 const rect=(x,y,w,h,name)=>[x-w/2,y-h/2,x+w/2,y+h/2,name];
 const intersects=(a,b,pad=0)=>a[0]<b[2]+pad&&a[1]<b[3]+pad&&a[2]>b[0]-pad&&a[3]>b[1]-pad;
 const inside=(a,b)=>a[0]>=b[0]-.1&&a[1]>=b[1]-.1&&a[2]<=b[2]+.1&&a[3]<=b[3]+.1;
 const screenRect=(x,y,w,h,name)=>rect(M[0]*x+M[1]*y+M[3],M[4]*x+M[5]*y+M[7],
   abs(M[0]*w)+abs(M[1]*h),abs(M[4]*w)+abs(M[5]*h),name);
 text3=(str,x,y,z,h,c,it=0,align=0,shade,tr)=>{
   const span=textWidth(str,tr)*h;
   labels.push(screenRect(x-align*span*.5,y,span+h*abs(it),1.13*h,str));
 };
 round=(x,y,z,w,h,...q)=>{
   if(w>=55&&h>=17&&z===0)panels.push(screenRect(x,y,w,h,'Panel'));
 };
 draw=(o,x,y,z,w,h,d,c,...q)=>{
   if((o===cube&&h<=9&&w>2)||(o===bolt&&w>=10))rects.push(screenRect(x,y,w,h,'Meter'));
 };
 const frameCheck=()=>{
  labels=[];panels=[];rects=[];controls=[];
  drawHud(W,H);frames++;
  const screen=rect(0,0,W,H,'Screen');
  for(const [id,button] of hot){
   const {left,top,width,height}=button.style;
   const x=parseFloat(left),y=parseFloat(top),w=parseFloat(width),h=parseFloat(height);
   controls.push(rect(x+(w-W)/2,(H-h)/2-y,w,h,id))
  }
  const fail=(kind,a,b='')=>{throw Error(uiState.mode+' '+W+'x'+H+' '+kind+' '+a+' / '+b)};
  for(const group of [labels,controls,panels]){
   for(let i=0;i<group.length;i++){
    const a=group[i];
    if(!inside(a,screen))fail('off screen',a);
    for(const b of group.slice(i+1))if(intersects(a,b,.1)&&!(group===panels&&(inside(a,b)||inside(b,a))))fail('overlap',a,b)
   }
  }
  for(const label of labels){
   for(const p of panels)if(intersects(label,p)&&!inside(label,p))fail('clipped',label,p);
   if(uiState.mode==='play')for(const p of rects)if(intersects(label,p))fail('over meter',label,p)
  }
 };
 const widths=[280,320,360,375,390,414,430,480,518,620,768,844,912,980,1024,1218,1366,1920,2560,3440];
 const heights=[266,320,360,390,430,512,568,620,736,780,844,896,960,1080,1176,1440,1920];
 ready();play();
 best=888888888;D=courseAt(D).bore+125;elapsed=time=timeAt(D);speed=speedAt(D);extend();
 runState.note='COMPASS BONUS';runState.noteTime=1;runner.shield=true;runState.score=999999999;
 const l=line,f=l.forks.get(section(D).start);
 Object.assign(l,{label:'PERFECT CORKSCREW  +12',flash:1,chain:112,flow:8,roll:{},trialScore:8});
 Object.assign(f,{trial:1,goal:27});
 for(const w of widths)for(const h of heights){
  if(w/h>3.5||w/h<.34)continue;
  W=w;H=h;uiState.mode='play';
  uiState.showFPS=true;l.flow=8;l.charge=boostCost;frameCheck();
  l.roll={land:true,section:section(D)};runner.buffer='down';frameCheck();
  l.roll={};runner.buffer=null;
  uiState.showFPS=false;l.flow=0;l.chain=2;l.charge=1;frameCheck();
  const cruise=speed;
  speed=114.6;runState.practice={slot:5,start:D-99};frameCheck();
  if(!labels.some(q=>q[4]==='114.6'))throw Error('Five-minute speed missing');
  l.thrust=1;frameCheck();
  if(!labels.some(q=>q[4]==='143.3'))throw Error('Boost speed missing');
  l.thrust=0;speed=cruise;runState.practice=null;
  reel.stop=0;reel.left=2;
  for(const name of ['fall','rewind','home','pause','over','scores','log','shields','help','dev','rides']){
   uiState.mode=name;frameCheck()
  }
 }
 // Follow the same text meshes as the stacked cards move off-screen.
 for(const [w,h] of [[320,568],[390,844],[768,1024],[512,512]]){
  W=w;H=h;ready();drawHud(w,h);play();
  for(const t of [0,.08,.16,.24,.38]){
   elapsed=t;labels=[];panels=[];drawHud(w,h);
   const playLabel=labels.find(q=>q[4]==='PLAY');
   if(!playLabel||panels.filter(q=>q[1]>playLabel[3]).length<2)
    throw Error('Tour cards crossed Play at '+w+'x'+h+' '+t)
  }
  elapsed=.6;drawHud(w,h);
  for(const screen of ['rewind','over']){
   uiState.mode=screen;drawHud(w,h);
   uiState.mode='play';elapsed=.03;labels=[];drawHud(w,h);
   if(labels.some(q=>q[4]==='PLAY'))throw Error('Title returned after '+screen)
  }
 }
 console.log('Checked',frames,'HUD and menu layouts, label widths, button bounds and meter clearance.');
 text3=drawText;draw=rawDraw;round=shape;
 W=vw;H=vh;best=oldBest;uiState.showFPS=oldFps;ready()
}
`)
