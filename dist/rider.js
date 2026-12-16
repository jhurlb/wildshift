'use strict';
const red=0xb94126,navy=0x22292c,deep=0x171f24,coat=0xce8829,saffron=0xd29127,skin=0xa76145;
const bolt=prism([[-.45,-.057],[.17,.58],[.057,.155],[.44,.155],[-.19,-.6],[-.058,-.057]],[[0,2,1],[0,5,2],[2,5,3],[5,4,3]]);
// Closed, inflated panels between the arm and leg chains. The panel bases
// follow the actual cuffs, so banking, climbing and folding share one rig.
const panelCell=prism([[0,0],[1,0],[0,1]]);
function fabric(A,B,C,c){
 const x=B[0]-A[0],y=B[1]-A[1],z=B[2]-A[2];
 const u=C[0]-A[0],v=C[1]-A[1],w=C[2]-A[2];
 const i=y*w-z*v,j=z*u-x*w,k=x*v-y*u;
 const area=Math.hypot(i,j,k);
 if(area<.000005)return;
 const mat=M,f=.024/area,m=[];
 for(let n=0;n<9;n+=4){
  const a=mat[n],b=mat[n+1],d=mat[n+2];
  m.push(a*x+b*y+d*z,a*u+b*v+d*w,(a*i+b*j+d*k)*f,a*A[0]+b*A[1]+d*A[2]+mat[n+3])
 }
 M=m;draw(panelCell,0,0,0,1,1,1,c,3.64);M=mat
}
function flightSuit(gear,a,P,E,Q,fly){
 if(fly>.72&&!gear.echo)wingTip(a,Q);
 const ribs=runner.cloth.sides[a===1?1:0].ribs;
 let leg=gear[a],ankle=mount(gear.hip,...leg.C),knee=mount(gear.hip,...leg.B);
 const span=step(.11,.98,fly);
 if(span<.008)return;
 let root=mount(gear.hip,a*.135,.04,0);
 let tip=mixPoint(knee,ankle,.51);
 function rib(u){
  let t=u*span;
  let sleeve=t<.5?mixPoint(P,E,t*2):mixPoint(E,Q,(t-.5)*2);
  let low=mixPoint(root,tip,t);
  low=mixPoint(low,sleeve,.79*pow(t,2.4));
  let mid=mixPoint(low,sleeve,.57);
  mid[2]+=.019*sin(PI*t)+span*ribs[Math.round(u*10)].lift;
  return [sleeve,mid,low]
 }
 let prev=rib(0);
 for(let j=1;j<=10;j++){
  const next=rib(j/10);
  for(let s=0;s<2;s++){
   const col=j===10?graphite:j===9?0xdf9221:j<4+s?0x174e58:j<7+s?0x186470:0xd38820;
   fabric(prev[s],next[s],prev[s+1],col);
   fabric(next[s],next[s+1],prev[s+1],col)
  }
  rod(prev[2],next[2],.027,ink,1,6);
  if(!(j%2))rod(next[1],next[2],.013,0x073e65,1,5);
  prev=next
 }
 if(a===1){
  const legs=signs.map(side=>{
   let p=gear[side],ankle=mount(gear.hip,...p.C);
   return [mount(gear.hip,...p.A),mixPoint(root,ankle,span*.88)]
  });
  const [[l,r],[s,t]]=legs;
  fabric(l,r,t,0x017b99);fabric(l,t,s,0x017b99);
  rod(r,t,.041,orange,1,8)
 }
}

function handPose(Q,E,a,run,amount=1,neutral=false,gait=null,trailing=false){
 if(neutral){
  // In the reference pose local Y points down the arm, +Z toward the palm.
  at(...Q,0,0,-half*a,()=>at(0,0,0,0,half*a,0,()=>{
   draw(form.pad,0,.044,0,.119,.124,.061,skin,.052);
   for(let j=0;j<4;j++){
    const x=(1.5-j)*a*.026,q=x*1.18;
    const reach=[.188,.201,.193,.168][j];
    rod([x,.081,0],[q,.144,.001],.027,skin,.92,9);
    rod([q,.144,.001],[q,reach,.008],.025,skin,.82,9);
    ball(q,reach,.008,.021,.022,.021,skin)
   }
   rod([a*.031,.026,.007],[a*.076,.068,.02],.039,skin,.83,10);
   rod([a*.076,.068,.02],[a*.092,.115,.028],.032,skin,.74,10);
   ball(a*.092,.115,.028,.024,.024,.024,skin)
  }));
  return
 }
 const d=Q.map((v,i)=>v-E[i]);
 const skinTone=fade(navy,skin,run),length=Math.hypot(...d);
 const yaw=atan2(d[0],d[2]);
 const angle=atan2(Math.hypot(d[0],d[2]),d[1]);
 at(...Q,angle,yaw,0,()=>{
  // Swing the relaxed hand with the forearm about the shortest arc,
  // keeping the palm inward even as the wrist passes below the elbow.
  const sprint=gait?.sprint||0,drive=gait?.transferGrip||gait?.run||0;
  if(drive){
   const [x,y,z]=unit3(d),k=(-.96*a*x-.276*y-.28*z)/max(.001,1+.28*a*x-.96*z);
   const u=-.96*a-k*(x+.28*a),v=-.276-k*y,w=-.28-k*(z-.96);
   const side=u*cos(yaw)-w*sin(yaw),palm=(u*sin(yaw)+w*cos(yaw))*cos(angle)-v*sin(angle);
   const roll=atan2(drive*side,mix(1,palm,drive));
   M=transform(0,0,0,0,roll,0)
  }
  if(trailing&&gait?.slide>.34){
   // Turn the braking hand onto its palm before it touches the ground.
   const t=step(.34,.958,gait.slide),track=gait.gear.track;
   const f=axisOf(track,2),x=axisOf(track,0),n=axisOf(track,1);
   const fingers=unit3(f.map((v,i)=>v+.47*a*x[i]-.224*n[i]));
   const Y=unit3(mixPoint(unit3(axisOf(M,1)),fingers,t));
   const palm=mixPoint(unit3(axisOf(M,2)),n.map(v=>-v),t);
   const X=unit3(cross3(Y,palm)),Z=cross3(X,Y);
   const scale=Math.hypot(...axisOf(M,1)),scaled=v=>v.map(q=>q*scale);
   M=frameAxes(scaled(X),scaled(Y),scaled(Z),axisOf(M,3))
  }
  const curl=sprint*(.69+.26*step(-.32,.22,d[1]));
  const open=run*(1-.44*runner.age)*(1-curl);
  draw(form.pad,0,.046,0,.112,.128,.075,skinTone,.071);
  for(let j=0;j<4;j++){
   const gap=j-1.5,x=gap*.023;
   const y=.123+.027*open-.011*abs(gap);
   const b=[x,.08,0],p=[x*(1+.104*open),y-.015*curl,.013+.02*curl];
   const q=[p[0],y+.026*open-.046*curl,.046-.014*open+.004*curl];
   rod(b,p,.025,skinTone,.944,8);
   rod(p,q,.023,skinTone,.892,7);
   ball(...q,.021,.022,.021,skinTone,.123)
  }
  rod([a*.033,.036,.011],[a*.06,.083,.044],.039,skinTone,.74,8);
  ball(a*.06,.083,.044,.025,.035,.032,skinTone,.083)
 },amount*clamp(length/.284,.86,1.14))
}
// Full sidecut, turned-up shovel and tail, camber between the inserts.
// The bottom of the steel edge is the pivot on hard snow.
function boardCore(){
 const out=[],rows=46;
 function point(i,side,top){
  const t=2*i/rows-1,r=abs(t),lift=max(0,(r-.736)/.264);
  const w=(.154+.032*t*t)*sqrt(1-clamp((r-.87)/.13)**2);
  return [w*side,.102*lift*lift+.012*max(0,1-5*t*t)+.034*top,t*.927]
 }
 for(let i=0;i<rows;i++){
  for(let side of signs){
   const a=point(i,side,0),b=point(i+1,side,0),c=point(i+1,side,1),d=point(i,side,1);
   quad(out,a,b,c,d,[side,0,0])
  }
  for(let j=0;j<2;j++){
   const a=point(i,-1,j),b=point(i+1,-1,j),c=point(i+1,1,j),d=point(i,1,j),k=j?1:-1;
   quad(out,a,b,c,d,[0,k,-k*(b[1]-a[1])/(b[2]-a[2])])
  }
 }
 return mesh(out)
}
const snowboard=boardCore();
function snowDeck(m){
 const yaw=m.bearing,roll=-.573*m.edge;
 at(0,m.edgeLift,0,0,yaw,0,()=>at(0,0,0,0,0,roll,()=>{
  m.gear.deck=M;
  draw(snowboard,0,0,0,1,1,1,alloy,4.51);
  draw(snowboard,0,.007,0,.984,1,.997,0x132f42,4.32);
  for(let a of signs){
   at(0,.06,-a*.295,0,bindingYaw(a,true),0,()=>{
    round(0,0,0,.217,.045,.317,.016,graphite,6.29);
    at(0,.111,.139,-.093,0,0,()=>{
     round(0,0,0,.192,.222,.034,.015,0x245159,4.34);
     round(0,.041,.021,.127,.097,.02,.009,graphite,4.13);
     for(let j=-1;j<=1;j++)box(.03*j,.039,.033,.008,.064,.007,alloy,4.22)
    });
    for(let side of signs){
     box(.093*side,.047,.002,.021,.096,.274,graphite);
     rod([side*.099,.079,-.114],[side*.048,.168,-.107],.039,0xc35223,1,8,4.61);
     rod([side*.048,.168,-.107],[0,.177,-.107],.039,0xc35223,1,8,4.61);
     box(.097*side,.071,.093,.029,.036,.071,alloy,6.5)
    }
   });
   for(let j=0;j<3;j++)at(0,.046,a*(.533+.046*j),0,.177,0,()=>box(0,0,0,.294,.008,.033,j===1?cream:orange));
   at(0,.067,a*.761,-a*.309,0,0,()=>box(0,0,0,.298,.013,.061,turq))
  }
 }))
}
// One continuous laminated deck with concavity, rounded kick ends and
// separate grip, maple core and printed underside.
function streetDeck(lo,hi){
 const out=[],n=52;
 const point=(i,j,top)=>{
  const z=i/n*1.49-.745,x=j*.25-1;
  const r=abs(z),w=(.164+.01*cos(z*9))*sqrt(max(.0001,1-clamp((r-.579)/.166)**2));
  const kick=max(0,r-.486);
  return [w*x,.039+.008*x*x+kick*kick*1.29+top,z]
 };
 for(let i=0;i<n;i++){
  for(let j=0;j<8;j++){
   if(!lo||hi===.032){
    const h=lo?hi:0,k=lo?1:-1;
    const a=point(i,j,h),b=point(i,j+1,h),c=point(i+1,j+1,h),d=point(i+1,j,h);
    quad(out,a,b,c,d,[-k*(b[1]-a[1])/(b[0]-a[0]),k,-k*(d[1]-a[1])/(d[2]-a[2])])
   }
   if(i===0||i===n-1){
    const f=i===0?0:n;
    quad(out,point(f,j,lo),point(f,j+1,lo),point(f,j+1,hi),point(f,j,hi),[0,0,f?1:-1])
   }
  }
  for(const j of [0,8])quad(out,point(i,j,lo),point(i+1,j,lo),point(i+1,j,hi),point(i,j,hi),[j?1:-1,0,0])
 }
 return mesh(out)
}
const skateboard=[streetDeck(0,.012),streetDeck(.012,.027),streetDeck(.027,.032)];
function skateDeck(r,gear,travel=D,length=1){
 const old=M;
 const bank=-r.bank*.194,facing=gear.air?freeDeck(gear,bank,length):1;
 for(const a of signs){
  at(0,.084,a*.41*length,0,a*r.steer*.204*facing,0,()=>{
   rod([-.225,0,0],[.225,0,0],.036,alloy,1,12,4.22);
   for(const f of signs){
    const x=.249*f;
    rod([.183*f,0,0],[x,0,0],.161,0xcc511b,1,24,4.12);
    rod([x,0,0],[x+.004*f,0,0],.123,0x9f4117,1,24,4.11);
    rod([x+.005*f,0,0],[x+.011*f,0,0],.081,linen,1,18,4.12);
    rod([x+.012*f,0,0],[x+.023*f,0,0],.046,alloy,1,7,4.21);
    at(x+.005*f,0,0,-travel/.081,0,0,()=>box(0,.052,0,.007,.016,.037,cream));
    rod([.162*f,0,0],[f*.057,.059,.007],.035,alloy,1,9,4.21)
   }
  });
  rod([0,.085,a*.41*length],[0,.198,a*.41*length],.065,graphite);
  cyl(0,.143,a*.41*length,.096,.029,0x994821,1,12,4.11)
 }
 at(0,.167,0,0,0,bank*facing,()=>{
  gear.deck=M;
  at(0,0,0,0,0,0,()=>{
   draw(skateboard[0],0,0,0,1,1,1,0x90542b,4.53);
   draw(skateboard[1],0,0,0,1,1,1,0x9c6132,4.65);
   draw(skateboard[2],0,0,0,1,1,1,graphite,4.42)
  },1,1,length);
  for(let a of signs){
   round(0,.029,a*.41*length,.172,.026,.185,.012,0x474f51,4.22);
   for(const b of signs)for(const j of signs)cyl(.066*b,.075,.41*a*length+.06*j,.021,.008,alloy,1,8,4.22)
  }
 });M=old
}
const skiHull=loft([[-1.513,.01,.02,-.124],[-1.318,.303,.105,-.088],[-.917,.497,.246],[-.35,.597,.33],[.4,.584,.307],[.98,.524,.228],[1.23,.406,.19],[1.31,.375,.164],[1.319,.01,.012]],32,0,.72);
const skiFairing=loft([[-1.408,.004,.003,-.351],[-1.195,.261,.137,-.423],[-.926,.382,.193,-.497],[-.637,.386,.269,-.553],[-.466,.273,.226,-.539],[-.16,.247,.176,-.467],[.739,.252,.204,-.399],[1.167,.413,.167,-.327],[1.328,.34,.098,-.301],[1.341,0,0,-.298]],28,0,.74);
const seatPad=loft([[-.46,0,0,-.474],[-.364,.163,.098,-.535],[-.159,.204,.112,-.543],[.126,.223,.129,-.511],[.393,.24,.136,-.528],[.772,.233,.119,-.56],[.929,.193,.085,-.529],[.969,0,0,-.503]],24,0,.7);
function jet(steer){
 at(0,0,0,half,0,0,()=>{
  draw(skiHull,0,0,-.115,1,1,1,0x17202a,4.33);
  draw(skiHull,0,0,-.211,1.012,1.004,.639,0x131c24,4.13);
  draw(skiHull,0,0,-.251,.993,1.007,.625,0xbc451c,4.03);
  draw(skiFairing,0,0,0,1,1,1,0xc3471b,4.01);
  draw(seatPad,0,0,.106,1,1,1.43,0x242022,4.61)
 });
 round(0,.423,.968,.376,.104,.107,.05,0xb12e13,4.04);
 rod([0,.086,1.254],[0,.086,1.402],.235,alloy,1,20,4.21);
 rod([0,.086,1.406],[0,.086,1.419],.185,carbon,1,20,4.11);
 for(let j=-2;j<=2;j++)box(j*.026,.087,1.42,.009,.111,.018,graphite);
 for(let a of signs){
  round(a*.394,.369,.316,.233,.083,1.071,.035,graphite,4.11);
  for(let i=0;i<9;i++)box(a*.399,.413,-.112+.102*i,.162,.009,.036,carbon,4.46);
  rod([a*.392,.144,.74],[a*.407,.144,1.139],.169,ink,1,12,4.12);
  rod([a*.422,.306,.831],[a*.361,.292,1.187],.055,linen);
  rod([a*.199,.658,.666],[a*.206,.567,1.011],.061,graphite,1,10,4.14);
  rod([a*.206,.567,1.011],[a*.211,.398,1.064],.052,graphite);
  for(let j=0;j<5;j++)box(a*.171,.481-.01*j,1.022+.044*j,.153,.019,.021,ink);
  rod([a*.254,-.115,-.26],[a*.255,-.088,.751],.069,0x253141,1,8,4.32);
  rod([a*.402,.343,-.903],[a*.558,.313,-.223],.058,linen,.32,9);
  at(a*.293,.686,-.677,-.338,.262*a,-.39*a,()=>{
   round(0,0,0,.153,.088,.45,.037,graphite,4.32);
   for(let i=0;i<4;i++)box(0,.046,.04*i-.062,.143,.014,.018,alloy,4.22)
  })
 }
 round(0,-.192,.287,.205,.041,.488,.018,graphite,4.13);
 for(let i=-3;i<=3;i++)box(0,-.211,.287+i*.05,.188,.022,.022,alloy,4.21);
 rod([0,.592,-.738],[0,1.142,-.46],.236,0xc84619,.51,16,4.03);
 at(0,1.038,-.584,-.414,0,0,()=>{
  round(0,0,0,.372,.189,.147,.061,ink,4.12);
  round(0,0,.085,.269,.116,.027,.012,0x32818b,6.36);
  box(0,0,.101,.12,.016,.007,ice,1.86)
 });
 at(0,1.13,-.46,0,-.219*steer,0,()=>{
  rod([-.465,0,0],[.465,0,0],.054,alloy,1,12,4.22);
  for(let a of signs){
   rod([a*.307,0,0],[a*.486,0,0],.079,carbon,1,12,4.11);
   rod([a*.289,0,0],[a*.312,0,0],.106,oxide,1,12,4.02)
  }
 })
}
function head(t,helmet=0,deploy=false){
 draw(form.skull,0,0,0,1,1,1,0xad6849,3.575);
 // Tapered brows and a narrow lid line follow the turn of the temples.
 for(const a of signs){
  ball(.134*a,-.036,.007,.041,.083,.049,skin);
  ball(.15*a,-.035,.006,.013,.048,.027,0x854231);
  ball(.145*a,-.052,-.009,.016,.024,.021,0xb96e47);
  at(.058*a,-.009,-.121,0,-a*.414,0,()=>{
   ball(0,0,0,.052,.017,.018,0xe3c7a6);
   ball(0,.001,-.008,.018,.018,.007,0x593829);
   ball(0,.001,-.012,.011,.013,.003,0x231d1b);
   ball(.003,.004,-.014,.003,.003,.002,cream);
   rod([-.026,.001,0],[0,.009,-.007],.0048,0x543123,.98,6);
   rod([.026,.001,0],[0,.009,-.007],.0048,0x543123,.98,6);
   rod([-.026,0,.001],[0,-.009,-.005],.0044,0x955438,1,6);
   rod([.026,0,.001],[0,-.009,-.005],.0044,0x955438,1,6)
  });
  rod([.022*a,.018,-.148],[.05*a,.026,-.144],.01,0x35201a,1.38,8);
  rod([.05*a,.026,-.144],[.073*a,.029,-.131],.014,0x35201a,.92,8);
  rod([.073*a,.029,-.131],[.104*a,.018,-.096],.013,0x35201a,.28,8);
  ball(.019*a,-.072,-.155,.03,.02,.026,0xa95a3c);
  ball(.014*a,-.078,-.166,.012,.005,.01,0x563326);
  rod([0,-.108,-.161],[.014*a,-.106,-.16],.011,0x864332,1,9);
  rod([.014*a,-.106,-.16],[.045*a,-.113,-.147],.011,0x763e31,.22,9);
  rod([0,-.116,-.159],[.041*a,-.112,-.149],.013,0xb96248,.25,9);
  rod([0,-.111,-.164],[.045*a,-.113,-.148],.004,0x502d24,.34,6)
 }
 // Curls sweep away from the forehead and taper above the nape.
 draw(crown,0,.064,.03,.295,.303,.318,0x201918);
 if(helmet>.001){
  const closed=deploy?helmet:1;
  const old=occlusion;
  occlusion=1-(1-old)*closed;
  at(0,.04+.125*(1-closed),.036*(1-closed),.243*(1-closed),0,0,roadHelmet,deploy?1:helmet);
  occlusion=old
 }
 if(helmet>.988)return;
 const count=155;
 for(let j=0;j<count;j++){
  const a=j*2.39996,u=(j+.5)/count,k=1.559*u-.559,r=sqrt(1-k*k);
  const h=.078+k*.139-max(0,cos(a))*.062*(1-u)+.007*sin(73*j);
  if(cos(a)<-.35&&h<.101-.017*sin(a*3.5))continue;
  const s=.74+.219*u+.153*sin(j*17.26);
  at(.126*r*sin(a)+.021*u,h,.026+.15*r*cos(a),-.39,a,.67*sin(j),()=>{
   draw(hairCurl,0,0,0,.075,.074+.019*u,.077,[0x201917,0x322621,0x281e19,0x1b1716][j%4],3.789);
   if(geomDetail>.21)rod([-.009,.021,.025],[.01,-.025,.033],.004*step(.21,.64,geomDetail),0x50392b,.3,5)
  },s)
 }
}
// Fit the storm flap, shoulder webbing and pocket welts to the jacket.
// Everything here stays in chest space through a tuck or a steering input.
function shellDetails(){
 const seam=[[0,.045,-.213],[0,.143,-.208],[0,.231,-.196],[0,.328,-.173],[0,.448,-.19],[0,.546,-.188],[0,.661,-.157]];
 for(let j=1;j<seam.length;j++){
  const u=seam[j-1],v=seam[j];
  beam(u,v,.028,0x82501b,cube,.023,3.67);
  rod([.006,u[1],u[2]-.011],[.006,v[1],v[2]-.011],.006,0xd09947,1,6,4.2)
 }
 round(.006,.551,-.207,.019,.037,.012,.005,alloy,4.21);
 rod([.006,.538,-.21],[-.009,.487,-.211],.011,ink,.72,6);
 for(const a of signs){
  const strap=[[.174,.654,-.098],[.158,.582,-.152],[.14,.467,-.164],[.159,.35,-.139],[.191,.275,-.113],[.221,.224,-.042],[.222,.193,.089]];
  for(let i=1;i<strap.length;i++){
   const u=strap[i-1],v=strap[i];
   const s=[a*u[0],u[1],u[2]],t=[a*v[0],v[1],v[2]];
   const thickness=i<4?.059:.041;
   rod(s,t,thickness,0x1f2828,1,10,3.73);
   ball(...s,thickness,thickness,thickness,0x1f2828,3.73);
   if(i<4)rod([s[0]+a*.014,s[1],s[2]-.022],[t[0]+a*.014,t[1],t[2]-.022],.007,0x57625b,1,6)
  }
  at(a*.152,.407,-.179,0,-a*.351,a*.134,()=>{
   round(0,0,0,.065,.046,.017,.008,0x6b654f,4.25);
   round(0,.001,-.008,.047,.019,.011,.004,ink,4.18)
  });
  const s=[a*.11,.102,-.189],t=[a*.179,.23,-.143];
  rod(s,t,.017,0x834512,1,7);
  rod([s[0],s[1],s[2]-.008],[t[0],t[1],t[2]-.008],.008,0xb97928,1,6);
  rod(t,[a*.179,.19,-.162],.009,ink,1,6);
  rod([a*.067,.659,-.167],[a*.09,.567,-.191],.008,0x644222,1,6);
  rod([a*.09,.567,-.191],[a*.092,.548,-.192],.012,ink,1,6);
  rod([a*.131,.39,-.163],[a*.032,.39,-.201],.019,graphite,1,7,3.72)
 }
 round(0,.39,-.206,.076,.034,.026,.007,0x202325,4.13);
 box(-.014,.39,-.222,.019,.016,.009,0xb46b28)
}
function pack(){
 at(0,.396,.219,-.06,0,0,()=>{
  draw(form.pack,0,0,0,1.113,1.012,.96,0x111a1b,3.76);
  draw(form.pack,0,0,.037,1,1,1,0x2c3c41,3.63);
  draw(form.pack,0,.023,.062,.96,.893,1,0x3e5564,3.62);
  draw(form.pad,0,-.014,.15,.334,.387,.151,navy,3.73);
  draw(form.pad,0,-.005,.168,.323,.344,.136,0x1d373c,3.64);
  draw(form.pad,0,.016,.181,.284,.299,.127,0x344952,3.67);
  for(let a of signs){
   box(a*.106,.019,.227,.026,.27,.026,0x191f20);
   for(let j=0;j<11;j++)box(a*.114,-.106+.021*j,.242,.004,.008,.005,0x987b51);
   rod([a*.156,.176,.148],[a*.072,.267,.124],.012,0x16181c,1,6);
   round(a*.106,-.057,.247,.039,.066,.015,.007,0x514e44);
   box(a*.106,-.051,.257,.032,.032,.009,0x151d1d)
  }
  for(let i=0;i<3;i++)box(0,.106-i*.049,.242,.167,.012,.006,0x161f1f);
  box(0,-.059,.248,.078,.036,.011,0xa05021);
  round(0,-.176,.207,.234,.071,.034,.021,0x182123,3.7);
  round(0,-.167,.23,.205,.009,.012,.003,0x4e4942);
  for(let i=-5;i<6;i++)box(.016*i,-.165,.239,.006,.012,.006,0xdcd4be,3.16);
  rod([.069,-.17,.242],[.062,-.216,.237],.013,yellow,1.1);
  for(let a of signs){
   rod([a*.087,.241,0],[a*.079,.331,0],.028,ink);
   rod([a*.079,.331,0],[0,.342,0],.024,navy);
   draw(form.pad,a*.196,-.107,.04,.083,.205,.171,0x21282a,3.61);
   for(let j=0;j<2;j++){
    let y=.117-j*.213;
    round(a*.186,y,.116,.057,.039,.072,.008,ink,3.77);
    round(a*.182,y,.155,.037,.025,.01,.004,0x747471);
    box(a*.181,y,.162,.023,.011,.006,ink)
   }
   rod([a*.132,.23,.11],[a*.216,.283,-.126],.024,0x4f4939,1,7);
   rod([a*.179,-.131,.085],[a*.331,-.284,-.092],.049,0x362e24,1,7);
   rod([a*.131,.194,.126],[a*.114,.12,.211],.015,navy);
   rod([a*.141,.201,.119],[a*.132,.119,.2],.007,0xafe5df);
   // Webbing trails behind the pack and lags behind each turn.
   const strip=runner.cloth.sides[a===1?1:0].web;
   for(let j=1;j<strip.length;j++){
    const u=strip[j-1],v=strip[j];
    beam([u.x,u.y,u.z],[v.x,v.y,v.z],.037,j===5?yellow:ink,cube,.017,3.68)
   }
  }
 })
}
let runner={x:0,target:0,roll:0,jump:0,low:0,age:0,stride:0,shield:false,inv:0};
function posture(d){
 if(expedition)return wildPose(d);
 const {id,track}=section(d),s=d;
 // Normalized time on either side of each boundary keeps the physical
 // changeover smooth as the speed goes up. Geometry stays in metres.
 const phase=(edge,scale=1.5)=>(s-edge)/(scale*max(1,speedAt(edge)/32));
 const a=phase(track.cliff,1.48),b=phase(track.summit,1.52),c=phase(track.lake),
       dive=phase(track.dive),bore=phase(track.bore),shore=phase(track.beach),e=phase(track.pier),f=phase(track.circuit),
       street=phase(track.city),end=phase(track.finish);
 const fly=step(-4.56,13.62,a)*step(0,-28,b),snow=step(-20,-1,b)*step(7,-5,c),
 jet=step(-15,2,c)*step(7,-6,dive),skate=step(-7,8,e)*step(0,-10,f),
 swim=step(-6,7,dive)*step(3,-10,bore),surf=step(-10,3,bore)*step(5,-5,shore),atv=step(-5,5,shore)*step(0,-8,e),kart=step(-9,5,f)*step(5,-8,street),
 inline=step(-8,5,street)*step(0,-8,end),air=step(-2,7,a)*step(0,-23,b)+swim;
 const jumpAt=(x,start,end)=>x>start&&x<end?sin(PI*(x-start)/(end-start)):0;
 const hop=jumpAt(a,-5,24)*1.05+jumpAt(b,-21,1)*.52+jumpAt(c,-13,9)*1.45+jumpAt(bore,-9,7)*.871+jumpAt(shore,-8,8)*1.375+jumpAt(e,-9,8)*1.237+jumpAt(f,-11,6)*.72+jumpAt(street,-9,6)*.78+jumpAt(end,-9,0)*.55;
 const run=clamp(1-fly-snow-skate-jet-swim-kart-inline-atv-surf);
 return {id,s,fly,snow,jet,skate,swim,surf,atv,kart,inline,run,hop,air,a,b,c,dive,bore,shore,e,f,street,end}
}
function avatar(p,pose){
 if(p===runner&&!pose.studio&&p.fall>0)return wipeout(p,pose);
 const saved=M;
 if(!pose.studio&&p===runner){
  M=transform(0,line.grind+line.lift*p.jump,0);
  rampFrame(p,pose);trickFrame(p,pose)
 }
 if(!pose.studio&&p===runner&&shieldIndex()===4&&(mode==='shields'||p.shield||p.inv>0))suitLight=32;
 renderRider(p,pose);suitLight=0;M=saved
}
// Keep the riding line, camera and switch clock unchanged. During a
// dismount, support belongs to just one vehicle at a time. The gap
// between supports is a vault, never a fraction of a running stride.
function transferPose(o){
 if(o.wild||o.studio||o.neutral)return o;
 const {c,dive,shore,e,f,street}=o;
 if(c> -15&&c<9){
  const release=step(-13,-7,c),seat=step(-4,8,c);
  return {...o,snow:1-release,jet:seat,run:0,
   gather:release*(1-step(3,9,c)),launch:0,reach:.416,overJet:step(0,4,c)}
 }
 if(dive> -6&&dive<3){
  const launch=step(-6,-3.06,dive)*step(3,-.58,dive);
  return {...o,gather:launch,launch:.584*launch,reach:.272,overJet:1}
 }
 if(shore> -8&&shore<8){
  return {...o,gather:step(-7,-2,shore)*step(8,4,shore),launch:0,reach:.388,overQuad:step(-2,2,shore)}
 }
 if(e> -9&&e<8){
  return {...o,run:0,gather:step(-9,-5,e)*step(8,3,e),launch:0,reach:.376,overQuad:step(-1,-4,e)}
 }
 if(f> -11&&f<6){
  const rise=step(-11,-5,f)*step(4,-.92,f);
  return {...o,run:0,gather:step(-11,-6,f)*step(6,1,f),launch:.309*rise,reach:.374,overKart:step(-7,-2,f)}
 }
 if(street> -9&&street<6){
  const rise=step(-9,-4,street)*step(5,0,street);
  return {...o,gather:step(-9,-4,street)*step(6,1,street),launch:.226*rise,reach:.361,overKart:step(4,-1,street)}
 }
 return o
}
// A waiting vehicle accelerates from rest to match the rider. A released
// one uses the same displacement in reverse, so neither slides backwards
// in world space. Times are in the normalized units used by posture().
function transferGap(t,duration,s){
 if(t<=0)return 0;
 const scale=1.5*max(1,speedAt(s)/32);
 return scale*(t<duration?t*t/(2*duration):t-duration*.5)
}
function pickupGear(p,o,m,worldSpace){
 const {b,c,dive,bore,shore,e,f,street,hop}=o;
 const {jump,leap,duck,gear,r}=m;
 const track=M,course=courseAt(D);
 // All physical mounts keep their actual scale, even while distant.
 // Hide only far equipment and the last metre behind the camera.
 const show=(fade,fn)=>{
  if(fade<=0)return;
  const old=occlusion;
  occlusion=1-(1-old)*fade;fn();occlusion=old
 };
 if(b> -17&&c<3){
  const catchUp=step(-17,-8,b),release=step(-13,-8,c);
  const lag=transferGap(c+12,8,course.lake);
  const z=lag+.64*(1-catchUp);
  const y=mix(hop+jump+.91*o.air-.316*(1-catchUp),0,release);
  const pitch=.18*leap+.1*m.tuck-.212*(1-catchUp);
  gear.binding=step(-15,-6,b)*step(-9,-13,c);
  show(step(-17,-12,b)*step(13,8,z),()=>{
   const [lift,angle]=release&&!o.studio?glideToShelf(course.lake,p.x,z):[0,0];
   at(0,y+release*lift,z,mix(pitch,angle,release),0,0,()=>snowDeck(m))
  })
 }
 if(c> -52&&dive<9){
  const approach=transferGap(5-c,7.5,course.lake);
  const lag=transferGap(dive+3.4,4.2,course.dive);
  const z=lag-approach,steer=step(15,0,approach)*step(12,0,lag);
  // The pickup waits in the selected channel. Only the board's small
  // lateral carve needs to settle out as the rider reaches the saddle.
  const x=mix(p.lineX??p.x,p.x,step(22,2,approach));
  const water=(approach||dive> -6)?height(course.lake)-height(D):0;
  const y=water+r.heave+jump*step(2,8.7,c)*step(.1,-3.45,dive);
  const fade=step(83,62,approach)*step(13,8,lag);
  M=worldSpace;
  show(fade,()=>at(x,y,z,bowAngle(p)*steer,r.yaw*steer,0,()=>{
   at(0,0,0,0,0,jetBank(r)*steer,()=>{gear.jet=M;jet(r.steer*steer)})
  }));
  M=track
 }
 if(bore> -34&&shore<14)surfEquipment(m,p,o);
 if(e> -28&&f<0){
  const approach=transferGap(5-e,7,course.pier);
  const lag=transferGap(f+10,8,course.circuit);
  const z=lag-approach;
  const bind=gear.binding=step(4,8,e)*step(-8,-11,f);
  const steer=step(19,0,approach)*step(10,0,lag);
  const x=-p.x*step(2,23,approach);
  show(step(69,49,approach)*step(13,8,lag),()=>{
   at(x,jump*bind,z,bind*leap*(.198+.208*cos(m.jumpPhase*PI)),(r.yaw+.155*duck)*steer,0,()=>skateDeck(r,gear,D-z))
  })
 }
 // The quad waits in the shallows. It matches our speed as we land,
 // then rolls out of view behind us at the drawbridge. Keep the wheel
 // radius and the ground plane fixed throughout both handoffs.
 const {beach,pier}=course;
 if(D>beach-113&&D<pier+25){
  const dt=(D-beach)/speedAt(beach),leave=(D-pier)/speedAt(pier);
  const parking=dt<-.255?-dt:dt<.255?(.255-dt)**2/1.02:0;
  const lag=leave<-.25?0:leave<.25?(leave+.25)**2:leave;
  const z=speedAt(pier)*lag-speedAt(beach)*parking;
  const x=-p.x*(1-step(-.86,-.12,dt));
  const weight=step(.088,.314,dt)*step(-.226,-.395,leave);
  // The parking area is level, independently of the last wave.
  const riderSpace=M;
  M=worldSpace;
  if(z<13)at(p.x+x,height(D-z)-height(D)+jump*weight,z,.197*leap*cos(m.jumpPhase*PI)*weight,r.yaw*weight,0,()=>{
   fourWheeler(r.steer*weight,m.shock*weight,D-z,r.bank*weight,o.atv>.001?gear:null)
  });
  M=riderSpace
 }
 if(f> -32&&street<12){
  const approach=transferGap(1.15-f,6.5,course.circuit);
  const lag=transferGap(street+4.2,6.8,course.city);
  const z=lag-approach,steer=step(18,0,approach)*step(10,0,lag);
  const x=-p.x*step(2,23,approach);
  const bind=kartContact(o);
  show(step(78,59,approach)*step(13,8,lag),()=>{
   at(x,jump*bind,z,.136*leap*cos(m.jumpPhase*PI)*bind,r.yaw*steer,0,()=>{
    gear.kart=M;goKart(orange,r.steer*steer,gear,D-z)
   })
  })
 }
}
function renderRider(p,source){
 const pose=transferPose(source);
 const {fly,jet:boatRide}=pose;
 const m=rigPose(p,pose);
 if(p===runner&&pose!==source&&pose.boostGear)source.boostGear=pose.boostGear;
 // A well-timed lift belongs to the athlete. Keep the waiting hull,
 // wheels and deck on the surface while the hands and feet are free.
 if(p===runner&&!pose.studio&&line.catchAir){
  const free=pose.wild?step(.036,.407,pose.cross):
    step(.14,.65,max(pose.hop,pose.gather||0))*(1-pose.snow);
  m.base+=.196*line.catchAir*free
 }
 // Pitch from the hips over the final foot plant. A brief tuck pulls
 // the heels off the grate before the suit has enough air to carry it.
 if(!pose.wild&&!pose.studio&&pose.a>-8&&pose.a<17){
  const load=step(-8,-4.91,pose.a)*step(-.25,-4.73,pose.a);
  const push=step(-7,.044,pose.a)*step(16,1.36,pose.a);
  m.lean-=(.202*load+.53*push)*(1-m.slide)*(1-.76*m.leap);
  m.hips-=.114*load*(1-m.slide);
  m.base-=.157*step(-5,-3.24,pose.a)*step(2.48,-1.23,pose.a);
  m.roll+=.072*push*(p.lead||1)
 }
 if(!pose.wild&&!pose.studio&&pose.c>-12&&pose.c<6){
  const u=step(-11.61,-5.7,pose.c)*step(5.8,.15,pose.c);
  m.lean-=.16*u;
  m.shoulder-=.223*u;
  m.yaw+=.137*u
 }
 if(!pose.wild&&!pose.studio&&pose.dive>-4&&pose.dive<16){
  const tip=step(-3.05,2.2,pose.dive)*step(13.7,5.2,pose.dive);
  m.lean-=.495*tip;
  const depth=height(courseAt(pose.s).dive-5)-height(pose.s);
  m.submerge=step(.67,2.42,depth-m.jump)
 }
 const dye=p.echo?0x40e8da:journal.coat&&!pose.studio?finishes[journal.coat][1]:0;
 const {board,turn,duck,leap,jump,hips,lean,base,crash,walking,gear}=m;
 // Keep the hips over the seat when the rider braces against the bars.
 // A free tumble is only possible off the controls.
 const seated=clamp(pose.atv+pose.kart+boatRide);
 const impact=sin(crash*PI),brace=seated*(.175*impact+.121*crash);
 const free=(1-seated)*(1-.47*board-.57*m.slide-.42*pose.inline);
 const kick=impact*free,fall=crash*free,r=p.ride,worldSpace=M;
 at(p.x,0,0,tilt(D),0,0,()=>{
  if(m.wheelie){
   // Carry the rig and both pairs of contacts around the rear axle.
   // Steering is around the course normal, even on the downhill trail.
   const yaw=m.cycleYaw,span=pose.index===6?.714:.59;
   const x=m.rearOffset;
   M=transform(x*cos(yaw)+span*sin(yaw),m.rearHub,span*cos(yaw)-x*sin(yaw),m.wheelie,yaw+m.balance);
   M=transform(-x,-m.rearHub,-span,0,-yaw)
  }
  const track=M;gear.track=track;gear.echo=p.echo;
  if(pose.released)pose.released(p,pose,m,worldSpace);
  else if(pose.wild)wildGear(p,pose,m);
  else pickupGear(p,pose,m,worldSpace);
  // Rotate the bike and its rider about the same steering axis. Applying
  // yaw inside the lean used to move the shoulder through the inside grip.
  const cycleYaw=m.cycleYaw||0,cycleJump=m.cyclePitch?jump:0;
  if(cycleYaw||m.cyclePitch){
   M=transform(0,cycleJump,0,0,cycleYaw,0);
   if(m.cyclePitch)M=transform(0,0,0,m.cyclePitch,0,0)
  }
  at(m.pelvis+.19*kick,base+hips-cycleJump+.23*kick-.43*fall,.065*m.slide+.44*fall+.136*boatRide+.114*pose.inline*duck+.052*pose.kart+(m.cycleBack||0),
     lean*fly*.05+r.trim*(fly+pose.swim)+fall*.78,m.yaw-cycleYaw+.41*kick,m.roll+fall*.89+.34*brace,()=>{
   gear.hip=M;
   draw(form.pad,0,.019,0,.442,.304,.37,navy,3.62);
   for(let a of signs){
    const leg=solveLeg(m,pose,a,track,p),{A,B,C,shoe}=leg;
    if(fly>0||pose.surf||m.air||m.glide)gear[a]=leg;
    beam(A,B,.257,0x303235,form.thigh,.257,3.66);
    draw(crown,...B,.183,.194,.186,0x232729,3.65);
    beam(B,C,.194,0x272a2e,form.calf,.197,3.63);
    const line=(t,w,z)=>[mix(A[0],B[0],t)+a*w,mix(A[1],B[1],t),mix(A[2],B[2],t)+z];
    beam(line(.29,.089,.005),line(.67,.081,.019),.117,0x37393a,form.pad,.191,3.67);
    // Angled cargo flap with double welts, bartacks and a snap.
    beam(line(.272,.109,.005),line(.409,.116,.011),.067,0x3e3e3c,form.pad,.185,3.66);
    rod(line(.397,.144,-.052),line(.397,.144,.065),.009,0x222327,1,6,3.62);
    ball(...line(.335,.149,-.014),.011,.022,.022,0x786d54,4.21);
    rod(line(.23,.112,.016),line(.68,.088,.027),.011,0x3d4140,1,6);
    rod(line(.48,.071,.071),line(.687,.052,.075),.023,0x171c20,1,7);
    const cuff=(t)=>C.map((v,i)=>mix(v,B[i],t));
    rod(C,cuff(.328),.125,0x4c4d45,1.06,14);
    rod(cuff(.286),cuff(.395),.143,ink,1.07,16);
    const seam=step(.29,.63,geomDetail);
    if(seam){
     for(let j=0;j<4;j++){
      const u=.17+.18*j;
      rod(line(u,.102,.044),line(u+.132,.083,.073),.011*seam,0x594f46,1,6)
     }
     rod(cuff(.651),cuff(.698),.174*seam,0x343539,1.06,14,3.61)
    }
    if(!pose.suitOnly)footwear(m,a,shoe);
   }
   at(0,0,0,lean*(1-fly*.054)-.19*kick-brace,m.shoulder,(m.spine||0)-p.chest*.108-.117*r.bank*(pose.atv+pose.kart+boatRide)+.058*m.swing*walking,()=>{
    if(pose.swim>.045){
     const deployed=step(.267,.681,pose.swim)*(m.submerge??1);
     const arm=m.air?.cue?.arm;
    at(arm?.x||0,arm?.y??1.207,arm?.z??-.273,arm?.pitch||0,arm?.roll||0,arm?.yaw||0,()=>{
      gear.scooter=M;
      if(deployed>.001){
       const opacity=occlusion;
       occlusion=1-(1-opacity)*deployed;
       seaScooter(r,!pose.studio&&p===runner);
       occlusion=opacity
      }
     })
    }
    if(gear.boost)gear.boost.coat=M;
    draw(form.suit,0,0,0,1.061,1,1.115,dye||0xb97620,3.62);
    shellDetails();
    at(0,.015,.002,.058*p.cloth.flutter,0,.053*p.bank,()=>{
     draw(form.hem,0,.002,.009,1.007,1.22,1.042,dye||0xb2721a,3.63)
    });
    draw(form.pad,0,.054,0,.493,.113,.342,dye||0x996221,3.63);
    draw(form.pad,0,.031,0,.485,.046,.357,0x342e27,3.68);
    if(pose.suitOnly)cyl(0,.701,.012,.224,.046,navy,.99,24,3.69);
    else cyl(0,.716,-.009,.189,.257,skin,.93,19);
    draw(form.hood,0,.602,.046,1.112,.762,1.054,dye||0xa1600d,3.61);
    const flutter=p.cloth.flutter;
    at(0,.639,.033,-.079*flutter,0,-.035*p.bank,()=>{
     draw(form.hood,0,0,0,1.069,.776+.13*flutter,1.073+.14*flutter,dye||0xd98e23,3.6)
    });
    for(let a of signs){
     rod([a*.178,.658,-.11],[a*.195,.638,.095],.072,ink);
     rod([a*.195,.638,.095],[a*.167,.488,.233],.083,navy);
     rod([a*.171,.44,.213],[a*.222,.193,.089],.041,ink);
     rod([a*.202,.645,.123],[a*.173,.517,.228],.014,0x829fa4);
     draw(crown,a*.238,.552,0,.234,.234,.257,dye||saffron,3.62);
     let {P,E,Q}=solveArm(m,pose,a,p);
     if(!pose.wild&&fly>.11)flightSuit(gear,a,P,E,Q,fly);
     beam(P,E,.227,dye||saffron,form.jacket,.233,3.64);
     if(geomDetail>.36){
      // Gather the shell fabric around the elbow.
      for(let j=0;j<3;j++){
       let u=.69+j*.082;
       const fold=P.map((v,i)=>mix(v,E[i],u));
       const v=E.map((x,i)=>x-P[i]);
       at(...fold,atan2(Math.hypot(v[0],v[2]),v[1])+.149*(j-1),atan2(v[0],v[2]),0,()=>{
        const foldScale=step(.36,.63,geomDetail);
        draw(crown,0,0,0,(.207-.008*j)*foldScale,.051,(.204-j*.007)*foldScale,j===1?0xb67927:0xd69828,3.62)
       })
      }
     }
     draw(crown,...E,.174,.175,.185,0xc18220,3.65);
     const cuff=t=>Q.map((v,i)=>mix(v,E[i],t));
     const bare=pose.run*.79;
     beam(E,cuff(.58*bare),.192,dye||coat,form.forearm,.185,3.65);
     if(bare>.001){
      beam(cuff(.599*bare),Q,.143,skin,form.arm,.141,3.575);
      rod(cuff(.548*bare),cuff(.736*bare),.162,0xb47019,1.1,14,3.66)
     }
     rod(cuff(.029),cuff(.23-.118*bare),.113,0x493621,1.12,16);
     rod(cuff(.191-.118*bare),cuff(.23-.118*bare),.129,alloy,1.01,14);
     const grip=gear.control?.t||0;
     if(!pose.suitOnly&&grip<.985)handPose(Q,E,a,pose.run,1-grip,pose.neutral,pose.studio?null:m,a!==p.lead);
     if(grip>.01)closedGrip(Q,E,a,m)
    }
    at(0,.021*m.stepBeat*walking-.11*m.compressed,0,.035*m.stepBeat*walking,.045*p.chest,.044*p.bank,pack,.802);
    if(!pose.suitOnly)at(0,.874,-.042,-lean*.57+.37*(fly+pose.swim)-.117*m.tuck-.273*m.slide-brace+(m.neckLift||0),
       (m.look||0)-.58*board+.106*sin(time*1.3)*(1-p.age)+.36*(1-p.age)+.18*m.swing*walking-.23*m.cut-.22*p.chest,
       .094*turn+.034*m.swing*walking,()=>{head(time,step(.28,.92,max(pose.atv,pose.kart)),!pose.wild);if(pose.swim>.05)diveMask(pose.swim)},.792)
   })
  })
  M=track;
  suitLight=0;
  if(p.shield||p.inv>0||mode==='shields'&&p===runner)fieldEffect(p,pose)
 })
}
