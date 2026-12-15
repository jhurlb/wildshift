'use strict';
// A single physical clock runs through all nine modes. Snap boundaries to
// complete 20 m tiles, extending later runs to keep time in each landscape.
const routes=[
 {name:"CLIFFSIDE",ride:"RUN",seconds:35,sky:0x749cd2,fog:0xb0c9e2},
 {name:"CLOUD SEA",ride:"WINGSUIT",seconds:39,sky:0x36638c,fog:0xb9cfd9},
 {name:"FROSTLINE",ride:"SNOWBOARD",seconds:36,sky:0x436d90,fog:0xc7d3de},
 {name:"GLASS BAY",ride:"JET SKI",seconds:34,sky:0x436d96,fog:0xe4ded0},
 {name:"SUNSET PIER",ride:"SKATEBOARD",seconds:27,sky:0x536d90,fog:0xf0c290},
 {name:"TIDAL GARDENS",ride:"SEA SCOOTER",seconds:32,sky:0x057cc5,fog:0x9ce9ed},
 {name:"PORT CIRCUIT",ride:"GO KART",seconds:30,sky:0x597799,fog:0xebd7be},
 {name:"HIGH STREET",ride:"INLINE",seconds:32,sky:0x426189,fog:0xd4d5d3},
 {name:"COPPER STRAND",ride:"ATV",seconds:34,sky:0x487fae,fog:0xf4e1c3}
];
const order=[0,1,2,3,5,8,4,6,7],startD=34,startSpeed=18.6,acceleration=.16;
const LANE=2.85,lanes=[-1,0,1],signs=[-1,1],mod=(x,n)=>((x%n)+n)%n;
const positionAt=t=>startD+t*(startSpeed+acceleration*t*.5);
const speedAt=d=>sqrt(startSpeed**2+2*acceleration*(d-startD));
const timeAt=d=>(speedAt(d)-startSpeed)/acceleration;
const courses=[];
function makeCourse(){
 const last=courses.at(-1),base=last?.finish||0;
 let t=last?.until||0,edges=[base];
 for(const id of order){
  t+=routes[id].seconds;
  edges.push(Math.round(positionAt(t)/20)*20)
 }
 const [,cliff,summit,lake,dive,beach,pier,circuit,city,finish]=edges;
 const datum=last?last.datum+drop(base,last):0;
 courses.push({cliff,summit,lake,dive,beach,pier,circuit,city,finish,base,edges,until:t,round:courses.length,datum})
}
function courseAt(d){
 if(expedition)return frontierCourse(d);
 while(!courses.length||d>=courses.at(-1).finish)makeCourse();
 let i=courses.length-1;
 while(i>0&&d<courses[i].base)i--;
 return courses[i]
}
function section(d){
 if(expedition)return frontierSection(d);
 const track=courseAt(d),edges=track.edges;
 let i=0;while(d>=edges[i+1])i++;
 const start=edges[i],finish=edges[i+1];
 return {id:order[i],next:order[(i+1)%order.length],u:d-start,end:finish-d,len:finish-start,start,finish,round:track.round,track}
}
function curveInt(s,l){return s<=0?0:s>=l?s-l*.5:s*s*s/(l*l)*(1-s/(2*l))}
function drop(d,{cliff,summit,lake,dive,beach}){
 // A long descent through the reef's central channel. Both joins have
 // zero slope, and the optical waterline stays at the harbour datum.
 const u=(d-dive)/(beach-dive);
 const channel=step(.166,.418,u)*step(.89,.628,u);
 const diveDepth=(8+3.24*channel)*step(dive-5,dive+51,d)*step(beach,beach-52,d);
 return -.47*curveInt(d-cliff,52)+.292*curveInt(d-summit+35,70)+.178*curveInt(d-lake+70,70)-diveDepth
}
function height(d){if(expedition)return wildHeight(d);const c=courseAt(d);return c.datum+drop(d,c)+(line?.forks.size?branchHeight(d,section(d)):0)}
function tilt(d){return Math.atan((height(d+1)-height(d-1))*.5)}
const skyState={};
function weather(d){
 const {id,end,u,next,track}=section(d),a=routes[id],b=routes[next],t=step(98,0,end);
 const {cliff,summit,lake,dive,beach,circuit}=track;
 const submerged=step(dive-3,dive+23,d)*step(beach+2,beach-26,d);
 const phase=.62+elapsed*TAU/151;
 const elev=sin(phase),day=step(-.27,.29,elev),gold=1-step(.025,.46,abs(elev-.035));
 const s=d,snowfall=step(summit-128,summit+36,s)*step(lake+16,lake-80,s);
 const squall=sin(elapsed*.258-2.43)*.72+cos(elapsed*.108-2.15)*.44;
 const rain=step(.26,1.05,squall)*step(7,13,elapsed)*(1-snowfall)*(1-submerged);
 const wet=max(rain,snowfall*(.15+.51*step(-.6,.97,squall)));
 let blue=fade(a.sky,b.sky,t),pale=fade(a.fog,b.fog,t);
 pal.sky=fade(fade(0x06102b,blue,day),0x876b81,gold*.56);
 pal.haze=fade(fade(0x32476c,pale,day),0xf5b37d,gold*.79);
 pal.sky=fade(pal.sky,fade(0x151d36,0x647d97,day),wet*.93);
 pal.haze=fade(pal.haze,fade(0x405378,0xcfe0ec,day),wet*.76);
 pal.light=fade(fade(0x648ec8,0xfff5d9,day),0xff9e60,gold*.85);
 pal.light=fade(pal.light,0x7794b2,wet*.7);
 const glow=fade(0x384e79,0xaabdd6,day);
 const hemi=rgb(fade(fade(fade(glow,0xb798ac,gold*.57),pal.haze,wet*.17),0xa1d8eb,submerged*.83));
 hemi[1]+=(1-day)*.073*(1-wet);
 hemi[2]+=(1-day)*.053*(1-wet);
 const ground=rgb(fade(fade(0x222945,0x98765e,day),pal.haze,snowfall*.43));
 const az=.91*cos(phase)+(1.29+.15*step(0,26,elapsed))*step(0,28,elev*48)*day;
 const airAlt=.151+.717*abs(elev);
 const alt=mix(airAlt,Math.acos(.75*cos(airAlt)),submerged);
 const sun=[sin(az)*cos(alt),sin(alt),-cos(az)*cos(alt)];
 const side=[cos(az),0,sin(az)],up=[-sin(az)*sin(alt),cos(alt),cos(az)*sin(alt)];
 let street=(1-day*.91)*step(0,27,u)*step(0,27,end);
 const lamps=id===7?[street,20,5.62]:id===4?[street,10,4.65]:[0,20,5];
 const flight=step(cliff-96,cliff+35,s)*step(summit+24,summit-52,s);
 const alpine=step(summit-258,summit+32,s)*step(lake+120,lake-96,s);
 const bay=step(lake-85,lake+64,s)*step(circuit-2,circuit-122,s)*(1-submerged);
 const band=mod(drop(s,track)-drop(cliff+130,track)+51.7,103.4)-51.7;
 const seaMist=(.3+.52*rain+.38*gold+.32*(1-day))*bay;
 const region=[flight,alpine,bay],airData=[band,seaMist,gold];
 Object.assign(skyState,{submerged,region,airData,sun,side,up,day,gold,wet,rain,snowfall,lamps,hemi,ground})
 skyState.blackout=0;
 if(expedition)wildWeather(d);
 const state=line?.forks.get(section(d).start),fx=state?.fx||0;
 if(fx>0){
  const k=section(d).wild?.incident??id;
  if(k===7){
   pal.sky=fade(pal.sky,0x101b35,fx*.92);pal.haze=fade(pal.haze,0x283443,fx*.84);
   skyState.blackout=fx;skyState.day*=1-.89*fx;
   skyState.hemi=hemi.map(h=>h*(1-.57*fx));pal.light=fade(pal.light,0x4f657a,fx*.74)
  }
  if(k===8||k===2)pal.haze=fade(pal.haze,k===8?0xd39253:0xe2f0ff,.67*fx)
 }
}
function heavens(){
 if(skyState.submerged>.99)return;
 const {sun,day,gold,rain,snowfall}=skyState;
 const br=1-rain*.82;
 const body=fade(0xd8edff,fade(0xffb243,0xfffbe3,day),step(.24,.78,day));
 const c=fade(pal.haze,body,br);
 const radius=10+gold*6;
 // Keep the disc just above the horizon at twilight.
 const elevation=mix(.037,.079+abs(sun[1]-.172)*.41,day);
 ball(sun[0]*149,elevation*149,sun[2]*149,radius,radius,radius,c,-1.45);
 if(day<.65&&quality>0&&(!expedition||skyState.snowfall>.1)){
  at(0,-5+min(0,tilt(D)+.21)*72,0,0,.32*sin(time*.058),0,()=>draw(polarLights,0,0,0,1,1,1,0xffffff,-3))
 }
 if(day<.62){
  seed=19327;
  for(let i=0;i<328;i++){
   let x=(rnd()-.5)*308,y=rnd()*72-24,z=-119-rnd()*31;
   let size=(.09+rnd()*.5)*(.81+.18*sin(i+time*2.1));
   draw(gem,x,y,z,size,size,size,fade(pal.sky,0xe6fbff,(1-day/.62)*(.46+.5*rnd())*br),-1.45)
  }
 }
 if(rain>.016){
  seed=119219;
  const count=floor((180+detail*540)*rain);
  for(let i=0;i<count;i++){
   let z=mod(D+rnd()*32,32)-29,x=mod(24*rnd()+time*2.15,24)-12,y=mod(16*rnd()-time*20,16);
   let w=.006+rnd()*.015,streak=.14+rnd()*.28;
   const sec=section(D-z),bay=sec.u%120;
   if(sec.id===0&&y<9&&(abs(bay-85)<3||abs(bay-43.4)<1.86&&x<3.18))continue;
   draw(gem,x,y+height(D-z)-trackY,z,w,streak,w,fade(pal.haze,0xb6dff0,.44),-1.21)
  }
 }
}
const ink=0x202a30,cream=0xe7e0cd,ice=0xb9d6e6,yellow=0xda9926,orange=0xca5023,turq=0x48bcb9,sea=0x286982,berry=0xad452e;
let D=0,time=0,trackY=0;
function here(s,fn){let grade=(height(s+5)-height(s-5))*.1;at(0,(height(s+5)+height(s-5))*.5-trackY,D-s,Math.atan(grade),0,0,fn,1,1,sqrt(1+grade*grade))}
function coin(x,y,z,r,angle,ui=false){
 at(x,y,z,0,angle,0,()=>{
  at(0,0,0,half,0,0,()=>{
   cyl(0,0,0,2,.194,0xb07a27,1,32,6.82);
   cyl(0,0,0,1.87,.228,0xf4ce6f,1,32,6.82);
   cyl(0,0,0,1.649,.246,0xb88839,1,32,6.82);
   cyl(0,0,0,1.53,.26,0xdba947,1,32,6.82)
  });
  for(let a of signs){
   const milled=step(26,13,abs(M[11]));
   if(!ui&&milled)for(let j=0;j<20;j++){
    const q=j*TAU/20;
    draw(gem,.912*cos(q),.912*sin(q),a*.125,.058*milled,.058*milled,.027*milled,0xffdf9b,6.82)
   }
   for(let j=-1;j<=1;j++)at(j*.273,j*.013,a*.151,0,0,-.369,()=>box(0,0,0,.146,j===0?1.07:.72,.059,0xfde1a0,6.82))
  }
 },r)
}
function starShape(n,r=.46){let p=[],t=[];for(let i=0;i<2*n;i++){let a=PI*i/n,k=i%2?.5*r:.5;p.push([-sin(a)*k,cos(a)*k])}
 for(let j=1;j<2*n;j+=2){let q=(j+2)%(2*n);t.push([j,(j+1)%(2*n),q]);if(j>1&&q>1)t.push([1,j,q])}
 return prism(p,t)
}
const star=starShape(5,.53),twinkle=starShape(4,.27);
function palm(x,y,z,h,dir){
 const tier=geomLevel(abs(M[11]+z),9,34,78),crown=[x+dir*.14*h,y+h,z],mid=[x+dir*.1*h,y+.48*h,z];
 rod([x,y,z],mid,.061*h,0x8b4d33,.78,10,3.04);
 rod(mid,crown,.048*h,0x996344,.65,10,3.04);
 if(tier>0)for(let j=0;j<18;j++){
  let t=j/18,offset=t<.48?t*.1/.48:.1+(t-.48)*.04/.52;
  cyl(x+dir*offset*h,y+h*t,z,h*(.064-.03*t),.016*h*min(1,tier),0x61381d,.92,9)
 }
 at(...crown,0,rnd()*4,0,()=>{
  for(let i=0;i<10;i++){
   let green=pick([0x365637,0x5b713b,0x768849,0x27523e,0x63743b]);
   at(0,0,0,.11*sin(i*3.1),i*2.4,i%2?.36+.15*sin(i):-.18+.22*cos(i),()=>{
    drawLOD(fronds,tier,0,0,0,.83+.18*sin(i*1.25),1,1.06,green,3.52)
   })
  }
  for(let j=0;j<6;j++)draw(pebble,sin(j*2.1)*.038,-.1+j*.012,cos(j*2.1)*.038,.049,.071,.05,j%2?0x603018:0x8e5c14)
 },h)
}
function bush(x,y,z,w){
 let level=lod(z);
 for(let j=-1;j<=1;j++){
  let h=w*(.5+rnd()*.2),color=pick([0x2d8c39,0x92bb24,0x479925,0x067153,0x33893c]);
  draw(pebble,x+j*w*.31,y+(1-abs(j))*.15*w,z,w*.58,h,w*.68,color,3.51);
  if(level===2&&j===0)draw(shrub,x,y+h*.16,z,w*1.23,h*1.13,w*.72,fade(color,0xbdfe50,.28),3.55)
 }
}
function pine(x,y,z,h,snow=true){
 let tier=geomLevel(abs(M[11]+z),7,31,79);
 cyl(x,y+h*.28,z,h*.062,h*.56,0x613b30,.66,7,3.01);
 drawLOD(firs[0],tier,x,y,z,h,h,h,0x0c574e,3.53);
 if(snow)drawLOD(firs[1],tier,x,y,z,h,h,h,0xd6e7fc,2.69)
}
function boulder(x,y,z,w,h,d,color){
 let level=geomLevel(Math.hypot(M[11]+z,M[3]+x)/clamp(w*.398,.31,1.33),6,23,58);
 drawLOD(crag,level,x,y,z,w,h,d,color,3.45)
}
function house(x,y,z,w,h,d,side,near){
 const wall=pick([0xffb23f,0xffe2a1,0xf47955,0xffde8b,0xff9661,0xffcc68,0xffecd6,0x49bfc4]),trim=0xfff6d9;
 at(x,y,z,0,side<0?half:-half,0,()=>{
  box(0,h*.5,0,w,h,d,wall,3.23);box(0,h-.32,0,w+.2,.23,d+.22,trim);
  box(0,h+.08,0,w+.38,.3,d+.38,0xc34730);box(0,h+.36,0,w*.89,.34,d*.9,0xf06b38);
  box(-w*.25,h+.7,0,.66,1.1,.65,wall);box(-w*.25,h+1.31,0,.82,.17,.84,0xffeabf);
  if(near){
   round(0,1.124,-d*.5-.039,1.438,2.296,.117,.056,0x394e57,3.04);
   box(.448,1.154,-d*.5-.137,.091,.429,.083,alloy,6.51);
   for(let j=h-1.65;j>2.5&&j>h-12;j-=2.85)for(const a of signs){
    box(a*w*.286,j,-d*.5-.036,1.276,1.727,.133,trim);
    box(a*w*.286,j,-d*.5-.101,1.071,1.524,.081,0x195079,1.57);
    box(a*w*.286,j,-d*.5-.17,.066,1.552,.066,trim);
    box(-side*(w*.5+.035),j,a*d*.263,.125,1.523,1.211,0x195079,1.57)
   }
  }
  for(let k=0;k<(near?2:1);k++){
   let width=k?d:w,depth=k?w:d;
   at(0,0,0,0,k?side*half:0,0,()=>{
    for(let j=h-1.65;j>1&&j>h-(near?12:6);j-=2.85){
     let balcony=rnd()>.4;
     if(balcony&&near){box(0,j-1,depth*.5+.32,width*.86,.18,.88,trim);box(0,j-.56,depth*.5+.7,width*.84,.1,.1,0x155970)}
     for(let i=-1;i<=1;i++){
      let u=i*width*.29,q=depth*.5;
      box(u,j,q+.027,1.27,1.86,.095,trim);box(u,j,q+.1,1.01,1.56,.085,0x195079,1.57);
      if(!near)continue;
      if(lod(0)===2){
       for(let side of signs){
        box(u+.78*side,j,q+.103,.289,1.65,.08,0x14616b);
        box(u+.78*side,j+.64,q+.157,.262,.074,.052,0x14444d);
        box(u+.78*side,j-.64,q+.157,.262,.074,.052,0x14444d);
        if(quality>1)for(let a=0;a<5;a++)box(u+.78*side,j-.45+.22*a,q+.153,.254,.043,.039,0x428484)
       }
       box(u,j+.969,q+.092,1.589,.114,.258,trim);
       box(u,j-.36,q+.159,1.04,.059,.046,trim);
       if(balcony){
        for(let j1=-2;j1<=2;j1++)box(u+j1*.25,j-.778,q+.699,.023,.39,.027,0x133c47);
       }else if(j<h-5&&i===0){
        at(u,j+.83,q+.59,.33,0,0,()=>{
         for(let j1=-4;j1<=4;j1++)box(j1*.228,0,0,.229,.061,1.124,j1%2===0?0xdd4726:cream,3.64)
        })
       }
      }
      box(u,j+.15,q+.17,.052,1.32,.07,trim);box(u,j+.35,q+.16,1.04,.072,.07,trim);
      box(u,j-.86,q+.215,1.44,.13,.37,trim);
      if(balcony)for(let a of [-.6,0,.6])box(u+a,j-.75,q+.69,.05,.46,.06,0x05546c);
      else if(rnd()<.48){box(u,j-.68,q+.34,.94,.32,.3,0xcc5736);stone(u,j-.44,q+.37,1.12,.43,.48,0x36ad50);stone(u+.17,j-.3,q+.47,.36,.29,.26,0xff2556)}
     }
    }
   })
  }
 },1)
}
function fence(s,side,wood=false){
 const x=side*(wood?5.15:4.96),dark=wood?0x384043:0x146075;
 box(x,.21,0,.38,.46,10,wood?0x705239:0xffecc5);
 for(let j=0;j<4;j++){
  let z=4.96-j*2.5;
  box(x,.82,z,.16,1.08,.17,dark);
  box(x,1.4,z,.21,.16,.24,wood?cream:0xffab21)
 }
 for(let h of [.75,1.27])box(x,h,0,.115,.103,10,dark);
 if(!wood)box(x-side*.21,.23,0,.075,.14,10,0xf3ae38)
}
function pennants(s,h,w,colorful=true){
 let last=[-w,h,0];
 for(let i=1;i<=18;i++){
  let u=i/18,next=[(2*u-1)*w,h-4*u*(1-u)*1.06,0];
  rod(last,next,.029,ink,1,5);
  if(colorful){
   let x=(last[0]+next[0])/2,y=(last[1]+next[1])/2;
   let wind=.231+.247*(skyState.wet||0)+.161*sin(4.7*time+i*.48+s);
   at(x,y,0,wind,.072*sin(time*3.6+i),.067*sin(i+time*5.7),()=>{
    draw(flag,0,-.292,0,.41,.61,.04,[berry,cream,turq,yellow][i%4])
   })
  }
  last=next
 }
}
const flag=prism([[0,-.5],[.5,.5],[-.5,.5]]);
function surf(s,sec){
 const {id,u,end}=sec;
 if(id===8)return strandSurface(s,sec);
 if(id>=5)return newSurface(s,sec);
 if(id===0)railway(s,sec);
 if(id===1){
  if(end<32){
   let summit=sec.finish;
   for(let a of signs)stone(a*8,-1.76,1,6,3.21,13,0xd1efff);
   for(let j=0;j<5;j++){
    let s0=s-5+j*2,y=height(s0)-.019*(summit-s0)**2;
    let s1=s0+2,z=height(s1)-.019*(summit-s1)**2;
    let m=M;M=identity;
    at(0,.5*(y+z)-trackY,D-s0-1,Math.atan((z-y)*.5),0,0,()=>{
     box(0,-4,0,18,8,Math.hypot(2,z-y)+.05,0xcfe8ff,2.61)
    });M=m
   }
  }
  for(let k of [-1.5,-.5,.5,1.5])for(let i=0;i<3;i++)draw(gem,k*LANE,-.07,3.32-i*3.32,.058,.04,1.76,0xa4dbec,1.86);
  if((u-5)%30===0&&end>20)for(let k of signs){
   rod([k*5,.6,0],[k*5,3.5,0],.24,cream,.55);draw(gem,k*5,1,0,.45,2.9,.45,0x00c9cd);draw(gem,k*5,3.78,0,.34,.62,.34,yellow)
  }
 }
 if(id===2){
  box(0,-1.5,0,16,3,10,0xcfe8ff,2.6);
  // Lane dye is embedded in the snow material so cuts can pass over it.
  for(let a of signs){
   const clearing=yetiClearing(sec,s,a);
   for(let j=0;j<3;j++){
    const x=6+rnd(),h=.98+rnd();
    if(!clearing)stone(a*x,-.29,3.3-j*3.3,4,h,5,0xf3fcff)
   }
   if(clearing)continue;
   cyl(a*4.83,.87,0,.089,1.87,ink);
   box(a*4.68,1.6,0,.48,.51,.07,a>0?orange:0x099dcb,1.88);
   box(a*4.68,1.6,.048,.4,.078,.022,cream,3.93);
   ball(a*4.83,1.925,0,.112,.133,.112,0xffec98,3.93)
  }
  for(let i=0;i<7;i++)draw(gem,rnd()*8-4,.015,rnd()*9-4.5,.06,.025,1.4,0xbddef9)
 }
 if(id===3){
  draw(seaSurface[1],0,-.62,0,42,1.24,10,0x079cc8,2.16);
  for(let a of signs)box(a*41.52,-.559,0,41.1,1,10,0x079cc8,2.105);
  for(let a of signs){
   for(let z of [-3,0,3])draw(gem,a*LANE*.5,.027+waveY(a*LANE*.5,s-z,time),z,.068,.033,1.56,ice);
   at(a*5.2,waveY(a*5.2,s,time),0,.058*cos(s+time*3),0,.072*sin(time*2+s),()=>{
    buoy()
   })
  }

 }
 if(id===4){
  for(let i=0;i<14;i++)box(0,-.29,(i-6.5)*10/14,10.53,.58,.702,pick([0x9b7155,0x996e4d,0xb8855d]),3.03);
  const rivet=step(33,14,abs(M[11])/(.55+.45*geomDetail));
  if(rivet)for(let a of signs)for(let i=0;i<14;i++)cyl(a*4.01,.012,(i-6.5)*10/14,.058*rivet,.028,0x622d20,1,7,3.14);
  box(0,-.88,0,10.56,.66,10,0x673746);
  for(let a of signs){
   fence(s,a,true);box(a*4.53,.015,0,.11,.036,10,cream);
   for(let i=0;i<4;i++)box(a*LANE*.5,.017,i*2.5-3.75,.095,.038,1.44,cream);
   cyl(a*5.33,2.5,0,.135,5.36,ink);cyl(a*5.33,4.72,0,.61,.89,0xffdc69,.93,16,3.93);
   cyl(a*5.33,5.27,0,.89,.36,ink,.13);
  }
  if(u%40===25){
   for(let a of signs){box(a*5.33,6.14,0,.123,2.66,.123,ink);ball(a*5.33,7.52,0,.26,.26,.26,yellow)}
   pennants(s,7.45,5.31)
  }
 }
}
function backdrop(s,sec,near){
 if(sec.id===8)return strand(s,sec,near);
 if(sec.id>=5)return newScenery(s,sec,near);
 let {id,u,end}=sec;
 if(id===0){
  promenade(s,sec,near)
 }else if(id===1){
  for(let a of signs){
   let x=a*(27+rnd()*22),h=rnd()*24+12;
   if(a===1&&(u===205||u===725))skyViaduct();
   if(u>35&&end>70&&(a===1?u%30===5:u%40===25)){
    summitMesh(s,x,-99,0,58,104,55,end<330);
    ledge(x,a,u)
   }
  }
 }else if(id===2){
  box(0,-9,0,26,15.4,10,0x83b7d2);
  for(let a of signs){
   const cabin=mod(u-205,290);
   if(cabin===0&&a===1)mountainLodge(a);
   if(a===1&&min(cabin,290-cabin)<10)continue;
   let tramZone=abs(mod(u-62+48,96)-48)<11; let h=tramZone?6+rnd()*2.5:rnd()*14+6;
   let shoulder=.8+.24*h;
   if(!tramZone)summitMesh(s,18*a,-11,0,23,shoulder+11,31,true);
   if((u+(a<0?0:10))%30===5){
    summitMesh(s,a*(33+3*cos(u)), -20,0,41,43+17*cos(u*.034)+5*sin(s),57,true)
   }
   boulder(a*13.3,-2,0,9.5,7.2+.23*h,14,0xa5bac9);
   for(let i=-1;i<=1;i++){
    let x=(yetiClearing(sec,s,a,27)?10.5:7.4)+rnd()*2.8;
    let h=4+rnd()*(tramZone?2:5),snow=end>65||rnd()<.42;if(i===0||rnd()<.69)pine(a*x,-1,i*3.33,h,snow)
   }
  }
 }else if(id===3){
  for(let a of signs){
   let x=17+rnd()*4,h=1+13*step(540,0,u);
   stone(a*x,-1,0,14,3+h,16,u<295?0x68778c:0xd89160);
   stone(a*x,h*.42,0,12,3.4,14,0x496a51);
   if(u<320)for(let j=-1;j<=1;j++)pine(a*(x+j*2.53),h*.44,0,4+rnd()*5,false);
   else if(u%20===5&&(a>0||abs(u-850)>13))palm(x*a,1,0,6+rnd()*3,-a);
   if(end>40&&u>346&&u%40===35&&(a>0||abs(u-850)>12))sailboat(a*8.87,0,0)
  }
 }else{
  if(end>60&&u%40===5)sailboat(11,-2.5,0);
  if(u%20===5)at(-12,0,-4.95,0,half,0,()=>bayArch(8.916,6.889,1.32,5.9,1.085));
  box(-15.7,.88,0,2.43,15+6*sin(.091*s),10,vermilion,6.2);
  if(u%40===15)spire(-20,-4,0,8.2,17+9*sin(.12*s))
  seed=(s+37)*72117;if(u%20===15)palm(-7.67,-2,0,8.33,1);
  box(-7.4,-.96,0,5,.9,10,0x796d61);
  if(end<=60&&u%20===15){
   boulder(8,-3.43,0,6.681,4.27,9,0x826c54);
   palm(8,-1.756,0,9,-1)
  }
  for(let a of signs)cyl(a*4.6,-4,0,.76,7.5,0x604937)
 }
}
function sailboat(x,y,z){
 at(x,y+.12*sin(time+x),z,0,.2,.068*sin(time*1.4+z),()=>{
  sloop()
 })
}
function wheelCab(c,k=1){
 round(0,-.482,0,1.941,.663,1.464,.178,c,4.01);
 round(0,.031,0,1.811,.832,1.326,.125,0x28485d,3.84);
 round(0,.524,0,1.939,.218,1.476,.091,linen);
 if(k)for(const a of signs){
  box(a*.39,.097,0,.059*k,.84,1.364,graphite);
  box(0,-.348,a*.733,1.48,.094*k,.029,0xffe39f,3.93)
 }
}
function wheel(){
 at(25,10.37,0,0,-.5,0,()=>{
  const k=step(64,30,abs(M[11]));
  box(0,-12.83,0,16,.96,5.4,0x824453);
  for(const a of signs)for(const b of signs)beam([a*6,-12.36,b*2],[0,0,b*1.256],.55,0xd0522c);
  rod([0,0,-1.688],[0,0,1.688],1.832,vermilion,1,18);
  at(0,0,0,0,0,time*.14,()=>{
   for(let i=0;i<16;i++){
    const p=(j,a)=>[11*sin(j*TAU/16),11*cos(j*TAU/16),a],c=i%2?turq:berry;
    for(let a of signs){
     beam(p(i,a),p(i+1,a),.197,0xffb338,cube,.204,1.89);
     beam([0,0,a],p(i,a),.087,cream);
     ball(...p(i,a),.424,.424,.351,0xffb455,3.93)
    }
    rod(p(i,-1.099),p(i,1.099),.153,alloy);
    at(...p(i,0),0,0,-time*.14,()=>wheelCab(c,k))
   }
  })
 })
}
const zeppelin=hullMesh([[-7.8,0,0],[-7.14,1.41,1.34],[-5,2.473,2.361],[-1.8,2.864,2.624],
 [1.4,2.745,2.541],[4.7,2.047,1.851],[6.9,1.023,.979],[7.77,0,0]],24,3);
function airship(x,y,z){
 at(x,y+.48*sin(time*.54),z,.037*sin(time*.52),.56*Math.sign(x),0,()=>{
  hull(zeppelin,limestone,6.53);
  at(0,0,0,half,0,0,()=>draw(zeppelin,0,0,0,1.011,.995,.877,vermilion,6.216));
  for(const side of signs)rod([0,0,side*6.74],[0,0,side*6.95],side<0?3.41:2.32,graphite,.914,24);
  round(0,-2.39,-.192,1.44,.944,4.32,.343,carbon,6.29);
  for(let a of signs){
   for(let j=-3;j<=3;j++)box(a*.721,-2.345,.56*j,.044,.34,.401,0xffd681,1.86);
   at(0,0,6.258,0,0,.79*a,()=>round(0,0,0,.221,7.32,2.181,.109,vermilion,6.216));
   rod([.56*a,-2.41,.8],[1.473*a,-2.389,.8],.123,alloy);
   rod([1.469*a,-2.39,.51],[1.469*a,-2.39,1.15],.368,carbon,.56);
   at(1.469*a,-2.39,1.12,0,0,time*19,()=>box(0,0,0,.136,1.434,.095,graphite))
  }
 })
}
function whale(x,y,z,t,scale){
 at(x,y+1.4*sin(t),z,.06*sin(t),-.33,.08*cos(t),()=>{
  cetacean(t)
 },scale)
}
function mountains(s,sec){
 if(sec.id>=5)return;
 if(sec.id===0){
  railShore(s,sec);
  return
 }
 let {id,u,end}=sec;
 for(let a of signs){
  let x=a*(42+rnd()*32),r=21+rnd()*16;
  let snow=id===2||id===1&&end<100||id===3&&u<50;
  if(snow){
   let h=58+rnd()*46;
   summitMesh(s,x+a*12,-24,0,r*2.41,h,r*2.8,true)
  }else if(id===3||id===8||id===4){
   // Broken headlands above the bay and the beach, with layered foothills.
   let h=11+rnd()*16;
   summitMesh(s,x+a*14,-10,0,r*1.71,h,r*1.53,false);
   summitMesh(s+10,x+a*37,-12,8,r*1.77,h*1.294,r*1.71,false)
  }else if(id!==1){
   let h=(id===0&&a===-1?32:14)+rnd()*18;
   for(let j=0;j<3;j++){
    let y=-12+j*h*.18;
    stone(x,y,0,r*(1.33-j*.24),h*(1-j*.21),r*1.2,[0x397495,0x18888d,0x37af76][j])
   }
  }
 }
}
function world(close){
 if(expedition)return frontierWorld(close);
 // A tile owns structures beyond its 10 m of track. In particular the
 // cantilever reaches 27 m ahead, and the projecting piers cast shadows.
 const start=max(5,floor((D-55)/10)*10+5);
 for(let s=start;s<D+156;s+=10){
  const ahead=s-D;
  if((ahead<61)!==close)continue;
  const sec=section(s);
  occlusion=step(110,156,ahead);
  if(ahead>=-15){
   seed=(s+44)*78431;
   // The rider starts descending five metres before the dive. Hold
   // the last bay tile level with the water above the reef.
   if(sec.id===3&&sec.end<10)at(0,height(sec.finish-5)-trackY,D-s,0,0,0,()=>surf(s,sec));
   else here(s,()=>surf(s,sec))
  }
  const overhang=sec.id===0&&(sec.u%120===45||sec.u%100===15||sec.u%120===85);
  if(ahead< -(overhang?55:sec.id===0?35:45))continue;
  seed=(s+202)*45871;
  if(stageAt(s))here(s,()=>sideRoute(s,sec));
  else at(0,height(s)-trackY,-ahead,0,0,0,()=>backdrop(s,sec,step(104,62,ahead)))
 }
 occlusion=0
}
function distanceScenery(){
 if(expedition)return frontierDistance();
 layer=0;
 // Keep the bases of large mountains in view after passing their centres.
 for(let s=max(10,floor((D-70)/20)*20+10);s<D+234;s+=20){
  seed=(s+925)*7411;
  let sec=section(s),{id,u,end}=sec;
  occlusion=step(158,234,s-D);
  at(0,height(s)-trackY,D-s,0,0,0,()=>{
   mountains(s,sec);
   if(s<D-30&&id!==1)return;
   if(id===0||id===4){
    box(0,id===4?-3.05:-3.31,0,210,1,20,0x236380,2.08);
    if(id===4&&u===350)beacon(23,-2.5);
    if(id===4&&u%460===110&&end>60)wheel()
   }
   if(id===1){
    airScape(s,u,end);
    if(u%260===70&&end>85)airship(-15,7,0);
    if(u%160===50&&end>70)balloon(u===210?21:14,1,0,1.48)
   }
   if(id===3&&u===850)beacon(-12.7,0);
   if(id===3&&u%480===190)airship(17,14,0);
   if(id===1&&end<60){
    stone(0,-25,0,46,24,38,0x6698bb);
    for(let a of signs){
     stone(a*13,-17,0,19,25,25,0x6580a0);
     stone(a*13,-5,0,17,7,23,0xdef4ff)
    }
   }

  })
 }
 occlusion=0;layer=1;
 underflight();
 // The high horizon used at ground level is above the rail camera.
 // Keep it out of the descent. Flight banks live at persistent stations.
 const sec=section(D);
 const cover=sec.id===0||sec.id===1?0:sec.id===2?step(0,104,sec.u):
   sec.next===0?step(0,103,sec.end):1;
 if(cover>0&&skyState.submerged<.95){
  seed=5738;occlusion=1-cover;
  for(let j=0;j<16;j++){
   const x=(j-8)*23,y=12+rnd()*24,tower=j%3===0;
   const z=tower?-121-rnd()*35:-109-rnd()*39;
   const r=tower?14+rnd()*11:12+rnd()*13;
   cloudBank(x,y,z,r,tower,true)
  }
  occlusion=0
 }
 heavens();box(cam.x,cam.y,cam.z,444,444,444,0xffffff,-2)
}
function barrier(low=true,wood=false){
 for(let a of signs){
  box(a*1.05,low?.59:1.64,0,.14,low?1.13:3.27,.23,wood?0x824437:ink);
  box(a*1.05,.17,0,.39,.28,.74,ink);
  if(!low)box(a*1.05,1.15,.03,.16,.27,.26,yellow)
 }
 const y=low?.81:2.29,h=low?.73:1.31;
 const trim=wood?0x744125:graphite;
 round(0,y,0,2.54,h,.31,.068,wood?0xcf9251:cream,wood?3.03:1.92);
 for(let i=-2;i<=2;i++)at(i*.464,y,.166,0,0,-.46,()=>box(0,0,0,.231,low?.521:1.073,.043,wood?0x7c2720:0xc74a20,1.92));
 for(const a of signs){
  box(0,y+a*h*.49,0,2.524,.073,.373,a>0?(wood?cream:yellow):trim,wood?3.04:6.52);
  box(a*1.139,y,-.176,.091,h,.061,trim);
  beam([0,y+h*.391,-.183],[a*1.108,y-h*.379,-.183],.079,trim,cube,.061,wood?3.03:6.53);
  for(const b of signs){
   beam([a*1.051,.463,0],[a*1.051,.155,b*.302],.073,trim);
   rod([a*1.187,y+b*h*.351,.156],[a*1.187,y+b*h*.351,.207],.067,alloy,1,8,6.51)
  }
  if(!low)beam([0,y-.22,.213],[a*.38,y+.152,.213],.123,ink)
 }
}
function balloon(x,y,z,s){
 at(x,y+.16*sin(time*1.8+z),z,0,0,.05*sin(time),()=>{
  wickerBalloon()
 },s)
}
const birdColors=[cream,0xb7c2c6,0x967c67,0xded4be];
function bird(y,t,sz,c=cream){
 at(0,y,0,0,0,.07*sin(t),()=>gull(t,c),sz)
}
function plane(c=orange){propPlane(c)}
// Keel, strakes and raised foredeck share a tapered bow.
function boat(o,s){
 const power=o.drive?clamp(closingSpeed(o,s)/10):0;
 const c=o.color||orange;
 at(0,.28+waveY(o.l*LANE,s,time),0,-.064*power+.032*sin(3*time+o.s),0,.043*sin(2.6*time+o.s),()=>{
  at(0,0,0,half,0,0,()=>draw(launchHull,0,0,0,1,1,1,linen,3.16));
  at(0,.184,0,half,0,0,()=>draw(launchHull,0,0,0,1.016,1.009,.688,c,3.13));
  round(0,.978,-.26,1.68,1.15,2.05,.22,linen);
  round(0,1.389,-.216,1.599,.641,1.991,.13,0x1b3643,3.84);
  for(let a of signs){
   box(a*.732,1.436,.739,.064,.566,.099,cream);
   round(a*.67,1.066,.819,.228,.131,.116,.051,cream,3.92);
   rod([a*.91,.46,.726],[a*.91,.962,.726],.047,alloy);
   rod([a*.91,.962,.726],[0,1.051,1.91],.048,cream);
   rod([a*.46,.526,1.28],[a*.46,1,1.28],.042,alloy);
   rod([a*.91,.962,.726],[a*.94,.922,-1.65],.043,alloy);
   rod([a*.831,.281,-1.61],[a*.94,.922,-1.65],.047,alloy);
   rod([a*.927,.272,-.438],[a*.923,.945,-.438],.037,alloy);
   box(a*.772,1.374,-1.19,.123,.689,.1,linen);
   box(a*.798,1.421,-.47,.087,.635,.084,linen);
   box(a*.484,1.425,-1.226,.062,.567,.068,linen);
   box(a*.665,1.894,.684,.138,.097,.27,a>0?0x18ae89:0xde3328,3.93);
   rod([a*.94,.922,-1.65],[0,.877,-1.797],.043,alloy);
   round(a*.484,.247,-1.943,.49,.757,.411,.111,graphite);
   box(a*.484,.364,-2.159,.342,.091,.042,c);
   rod([a*.484,.151,-2],[a*.484,-.404,-2.119],.228,graphite,.63);
   rod([a*.484,-.384,-2.069],[a*.484,-.384,-2.262],.139,carbon);
   at(a*.484,-.384,-2.23,0,0,a*time*power*9,()=>ball(0,0,0,.342,.059,.047,alloy))
  }
  box(0,1.443,.783,.049,.582,.07,cream);
  round(0,1.761,-.224,1.854,.151,2.21,.062,linen);
  box(0,1.847,-.226,1.745,.038,2.15,c);
  cyl(.32,2.133,0,.078,.62,ink);ball(.32,2.47,0,.212,.192,.217,berry);
  if(o.variant%2)cyl(0,1.979,-.49,.459,.24,linen)
 });
 if(power<.02)return;
 for(const a of signs){
  let prev;
  for(let j=0;j<19;j++){
   const t=j/18,age=t*1.36;
   const x=a*(.65+step(0,.17,t)*.46+t*1.63),z=1.45-age*6.3;
   const spray=.045*sin(j*3.89+time*13+a);
   const v=[x,waveY(o.l*LANE+x,s-z,time)+.063+power*(.22*sin(t*PI*4)*step(.33,0,t)+spray),z];
   if(prev)rod(prev,v,power*(1-.78*t)*(.235+spray),0xc2edf0,1.05,6,1.805);
   if(t<.55)draw(softPuff,...v,.38*power,(.176+spray)*power,.66*power,ice,1.805);
   prev=v
  }
 }
}
function hazard(o,s=obstacleS(o)){
 let {id,type,l}=o,x=l*LANE,offset=D-s;
 const phase=time+o.s,plumage=birdColors[o.variant%4];
 at(x,height(s)-trackY,offset,tilt(s),0,0,()=>{
  if(o.chapter!==undefined)return wildHazard(o,s);
  if(id===8)return strandObstacle(o,s);
  if(id>=5)return newHazard(o,s);
  if(id===0){if(type===0){
    train({flash:headlamps(o),travel:o.s-s,stripe:o.coach?vermilion:o.color});
    if(o.coach){
     round(0,1.982,-9.225,2.16,2.531,.58,.273,carbon);
     at(0,0,-13.5,0,0,0,coach)
    }
   }else barrier(type===1)}
  if(id===1){
   if(type===0)balloon(0,-.34,0,.91);
   if(type===1)bird(1.03+.09*sin(phase*3),phase,.99,plumage);
   if(type===2)at(0,2.47+.062*sin(phase*2),0,0,0,.125*sin(phase*1.6),()=>plane(liveries[o.variant]))
  }
  if(id===2){
   if(type===0)snowman(o.variant);
   if(type===1){boulder(0,.309,0,2.3,1.57,1.31,0x536b92);stone(.07,.87,0,1.76,.62,1.12,0xe0f7ff)}
   if(type===2)barrier(false,true)
  }
  if(id===3){
   if(type===0)boat(o,s);
   if(type===1)at(0,waveY(x,s,time),0,0,0,.031*sin(2*time+s),channelBoom);
   if(type===2)bird(2.29+.094*sin(phase*2),phase,1,plumage)
  }
  if(id===4){if(type>0)barrier(type===1,true);else{
   cargoBox();at(0,1.218,0,0,.019,0,cargoBox)
  }}
 })
}
// Trams swing above the piste while their support cables stay anchored.
function gondola(s){
 let y=height(s)-trackY;
 function anchor(a){return [a,10.5+.144*a+1.55*(a/18)**2,D-s-.28*a]}
 for(let a of signs){
  let u=12*a;
  rod([u,y-4,D-s-.28*u-1.86],[u,y+10.5+.144*u+1.55*(u/18)**2,D-s-.28*u-1.86],.36,ink,.57);
  box(u,y+10.5+.144*u+1.55*(u/18)**2,D-s-.28*u-.92,.7,.36,2.17,orange)
 }
 at(0,y,0,0,0,0,()=>{
  for(let j=-12;j<12;j++)rod(anchor(2*j),anchor(2*j+2),.075,ink,1,5);
  for(let i=0;i<3;i++){
   let x=mod(i*16+time*2.63,48)-24;
   at(...anchor(x),0,.273,.07*sin(time*2+x),cableCab)
  }
 })
}
function atmosphere(pose){
 if(skyState.submerged>.01)oceanLife(skyState.submerged);
 let {summit,lake,pier,circuit}=courseAt(D);
 for(let s=summit+62;s<lake-36;s+=96)if(!expedition&&s>D-25&&s<D+146){
  occlusion=step(98,146,s-D);gondola(s);occlusion=0
 }
 let snow=step(summit-120,summit+38,pose.s)*step(lake+10,lake-72,pose.s);
 if(snow>0){
  seed=9271;
  for(let i=0;i<96+geomDetail*210;i++){
   let z=mod(D+rnd()*46,46)-37,x=rnd()*28-14+sin(time+z*.06),y=mod(rnd()*15-time*(.82+rnd()*.86),15);
   let r=(.018+rnd()*.055)*snow*clamp(96+geomDetail*210-i);
   draw(gem,x,y+height(D-z)-trackY,z,r,r,r,0xffffff,-.22)
  }
 }
 let sunset=step(pier-80,pier+30,pose.s)*step(circuit-7,circuit-98,pose.s);
 if(sunset>0){
  
  
  for(let j=0;j<25;j++){
   let t=j*2.48,a=mod(t*7+time*1.6,75),x=sin(t)*14+(j%2?22:-22);
   at(x,8+a*.25,-6-a,0,0,.104*sin(t+time),()=>{
    cyl(0,0,0,.59,.86,j%2?0xffca35:0xff6042,.89,8,-.2);cyl(0,-.431,0,.37,.15,0xfff481,1,8,-.4)
   },sunset)
  }
 }
}
// Landmark spans live outside the lane envelope. All supports are beyond x=5,
// and the overhead crossbeams sit above the highest chase-camera position.
function skyViaduct(){
 const rust=0xd16339,shade=0x884034;
 for(let a of signs){
  let x=13.8*a;
  boulder(x,-9,0,10.2,40,14,0x536586);
  boulder(x,10.05,0,9.7,4.7,13,0x29a589);
  box(x,12,0,1.54,18,1.11,rust);
  box(x,21.19,0,2.27,.4,1.65,shade);
  ball(x,21.63,0,.55,.58,.55,orange,3.92);
  for(let z of [-1.24,1.24]){
   for(let j=1;j<6;j++){
    let p=j/6;rod([x,20.77,z*.39],[a*(13.8-p*14),12.8,z],.081,cream,1,6)
   }
   rod([x,20.77,z*.39],[27*a,12.8,z],.171,cream,1,6)
  }
 }
 box(0,12.46,0,54,.77,3.22,shade);
 box(0,12.62,1.63,54,.43,.19,rust);
 for(let j=-12;j<=12;j++){
  box(j*2,13.23,1.42,.085,1.17,.09,ink);
  if(j%2===0)ball(j*2,13.87,1.42,.21,.21,.21,0xffd74b,3.92)
 }
 box(0,13.57,1.42,54,.089,.1,ink)
}
function mountainLodge(a){
 at(a*11.82,.32,0,0,-a*.47,0,()=>{
  box(0,1.28,0,7,5.21,6,0x693827,3.04);
  for(let i=-1;i<=1;i++){
   box(i*2,2,3.04,1.31,1.61,.117,cream);box(i*2,2,3.132,1.093,1.383,.086,0xf3a445,3.91);
   box(i*2,2,3.21,.09,1.42,.057,ink);box(i*2,2,3.2,1.19,.083,.057,ink)
  }
  for(const a of signs){
   for(const j of signs){
    box(a*3.501,1.996,j*1.381,.103,1.471,1.212,linen);
    box(a*3.568,2,j*1.381,.058,1.31,1.057,0xf3a445,3.91);
    box(a*3.601,2,j*1.381,.044,1.422,.091,ink);
    box(a*1.904,2,-3.046,1.21,1.37,.114,0x1c3442,3.84)
   }
  }
  box(0,.325,-3.041,1.314,3.174,.177,0x4a3029,3.04);
  for(let s of signs){
   beam([0,5.433,0],[s*4,3.486,0],7.29,0x3f2c30,cube,.316);
   beam([0,5.715,0],[s*4,3.768,0],7.38,0xe8f5ff,cube,.39)
  }
  for(let j=0;j<7;j++)box(0,3.86+j*.21,0,6.27-j*.909,.245,6,0x753c2c,3.04);
  box(1.86,5.42,-.63,.84,2.08,.86,0x4e3431);box(1.86,6.54,-.63,1.058,.236,1.04,ice);
  box(0,.75,3.33,7.27,.18,.85,cream);
  for(let i=-6;i<=6;i++)box(i*.55,1.18,3.67,.112,.853,.102,0x522d2c);
  box(0,1.69,3.67,7.14,.153,.189,ice)
 })
}
function beacon(x,level){
 at(x,level,0,0,0,0,()=>{
  boulder(0,-.54,0,9.4,3.966,9,0x745349);
  for(let j=0;j<5;j++){
   let r=3.844-j*.362;
   cyl(0,2.1+j*2.18,0,r,2.18,j%2?0xb93425:0xffefc6,(r-.362)/r,22,3.22);
   if(j%2===0)round(0,2.06+j*2.18,r*.475,.336,.641,.168,.128,ink)
  }
  cyl(0,12.2,0,3.14,.39,ink,1,24);
  for(let i=0;i<16;i++){
   const p=j=>[1.462*cos(j*PI/8),13.245,1.462*sin(j*PI/8)];
   rod(p(i),p(i+1),.061,ink);
   rod(p(i),[p(i)[0],12.357,p(i)[2]],.055,ink)
  }
  cyl(0,13.01,0,1.856,1.32,0xffd676,1,16,3.93);
  for(let j=0;j<8;j++)cyl(sin(j*PI/4),13.05,cos(j*PI/4),.093,1.35,ink);
  cyl(0,14.26,0,3.16,1.27,0xc33b1e,.05,24);
  ball(0,14.97,0,.247,.247,.247,cream,3.93)
 })
}
