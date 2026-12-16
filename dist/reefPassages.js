'use strict';
// Remnants of a broken caldera stand above the entrance to the reef.
// Folded strata, abraded feet and a much narrower cliff crown share
// vertices between the distant silhouette and its nearest refinement.
const calderaWall=(()=>{
 const rings=[[-.611,0],[-.578,.438],[-.274,.476],[-.078,.487],[-.043,.496],
  [-.019,.473],[.019,.436],[.077,.423],[.105,.478],[.223,.446],[.31,.392],
  [.364,.37],[.49,.353],[.536,.291],[.564,.323],[.671,.301],[.748,.27],
  [.821,.208],[.971,.19],[1,.129],[1,0]];
 function sample(i,t){
  const [h,r]=rings[i],k=clamp(h),s=sin(t),c=cos(t);
  const bend=t+.214*h;
  const fault=.09*cos(4*bend)+.094*sin(9*bend+.24*sin(7*h))+.049*cos(15*bend-.3*h);
  const lobe=.064*sin(.892*i+5*t)+.054*cos(2.41*i-7*t);
  const w=r*(1.+fault+lobe);
  return [w*s+.139*k+.029*sin(k*6.),h+.148*w*(s*.72+c+.272*cos(5*t)),w*c-.086*k]
 }
 const parent=surface(18,10,(i,t)=>sample(2*i,t)),fine=surface(36,20,sample,parent);
 delete parent.grid;delete fine.grid;return [parent,fine]
})();
// Each pair has a different height and a break in a different direction.
// The first two eastern stacks fall back from the whale's landing pool.
const calderaSpurs=[
 [15,10,9,26,17,6],[19,12,23,25,16,14],[26,20,29,17,11,24],
 [23,14,11,16,9,16],[21,14,16,21,13,19],[25,19,25,28,17,34],
 [29,17,17,33,18,26],[31,15,32,37,19,17],[35,18,28,34,17,31],
 [39,22,34,42,21,29],[37,18,18,47,24,20],[47,22,21,54,27,31],[50,24,28,61,27,19]
];
function reefPassage(s,sec){
 const inlet=sec.u<sec.end,local=inlet?sec.u:sec.end;
 const i=floor(local/10);
 // The geological shelf belongs to the sea, not the descending bed.
 const datum=height(sec.start-5)-height(s);
 at(0,datum,0,0,0,0,()=>{
  if(inlet){
   const pair=calderaSpurs[i];
   if(!pair)return;
   for(const a of signs){
    const k=i*5+a,j=a<0?0:3,x=pair[j],w=pair[j+1],h=pair[j+2];
    const d=Math.hypot(x,M[11])/(.49+.51*geomDetail);
    const color=fade(0x354c51,0x526459,.43+.41*cos(k));
    at(a*x,-.11,0,0,.22*cos(k),0,()=>{
     drawLOD(calderaWall,step(76,28,d),0,0,0,a*w,h,19.2,color,3.495);
     boreBrush(a*w*.126,h-.572,-1.67,w*.42,2.08,5.21,k);
     if(i<4&&mod(i+a,3)===1)palm(.108*w*a,h-.74,-1.41,4.53+.34*i,-a);
     // Jointed buttresses break the waterline but leave a deep gap
     // around the offshore whale and the diver's first major turn.
     if(i<5){
      const w0=x-w*.41;
      const hx=clamp(.52*h,3.8,9.72);
      const foot=max(0,(datum+1.72-.57*hx)/1.57);
      drawLOD(calderaWall,step(60,22,d),-.404*w*a,-foot,-.34,4.52*a,hx+foot,7.314,0x43555b,3.45);
      if(w0>9.16){
       boreBrush(-.344*w*a,hx-.38,-.96,2.76,1.17,3.12,k+1);
       for(let b=-1;b<=1;b++){
        const apron=x-.445*w+1.174*cos(4.71*b+k);
        const v=1.475+1.62*sin(.68+k+b)*sin(.68+k+b);
        bayBank((max(8.78,apron)-x)*a,.18-datum*.5,2.874*b,2.54,v+datum,4.08,0x4d5d58)
       }
      }
     }
    })
   }
  }else{
   // The weathered cap stays dry. The same ferruginous cliff descends
   // through the waterline and takes on the estuary's colour above it.
   for(const a of signs){
    const k=mod(i*7+2*a,4),f=step(89,4,local);
    const x=17.661+3.43*cos(i*1.807+a)+(1-f)*14;
    const h=5.94+7.36*f+3.71*sin(i*.711+a);
    const w=clamp(.79*x,9.1,15.14);
    const base=max(0,(datum+1.62-.48*h)/1.48);
    boreMesa(k,x*a,-.117-base,0,w,h+base,16.37,fade(0x4c5652,tidalShale[k],.48+.52*f));
    boreBrush(a*(x+.069*w*sin(k*2.384*3)),h-.57,0,w*.61,2.136,8.217,k);
    if(i<5){
     const edge=8.994+.669*sin(a+i);
     const lip=2.381+1.21*cos(i*.831+a),foot=max(0,(datum+1.64-.474*lip)/1.474);
     boreMesa(mod(k+1,4),a*edge,-.21-foot,.547,3.48,lip+foot,7.518,tidalShale[(k+2)%4]);
     bayBank(a*(edge+.171),-1.3-.5*datum,-3.84,3.84,4.33+datum,5.197,0x765446)
    }
   }
  }
 })
}

// The submerged cone continues offshore as two low arcs of basalt.
// Keep a deep central channel open for the travelling whale. The far
// end of the crescent follows the shelf length on faster laps.
function outerCaldera(s,sec){
 const u=sec.u-130,span=68+28/sec.track.inletRate;
 if(u<0||u>=span||skyState.submerged>=.98)return;
 const sea=height(sec.start-5)-height(s),old=occlusion;
 occlusion=max(old,step(.59,.98,skyState.submerged));
 for(const a of signs){
  const j=u*.05+.613*a;
  const x=33+11*cos(4.18*u/span)+2.34*sin(j*3.2);
  const w=13.14+4.87*cos(j*2.83);
  const top=(12.878+8.13*sin(2.084*j)+4.82*cos(j))*step(span+22,span*.28,u);
  const h=max(2.24,top),bank=a*max(x,16+.57*w);
  const color=fade(0x3a525a,0x687a73,.52+.34*cos(j));
  at(bank,sea-.21,0,0,.281*sin(j*6.),0,()=>{
   draw(calderaWall[0],0,0,0,a*w,h,27.6,color,3.495);
   draw(calderaWall[0],.44*w*a,-.57,4.827,.84*w*a,h*.712,19.4,0x4e6664,3.495)
  })
 }
 occlusion=old
}

// Ballistic spray. The low cloud touches the water at each launch site
// and only the droplets rise to full height. Never chase the camera.
function reefSplash(x,z,t,r,crest,sea,river=false){
 if(t<0||t>1.54)return;
 const alpha=occlusion,group=layer,level=sea+(river?boreLevel(x,M[11]+z):waveY(x,D-M[11]-z,time));
 const n=(river?13:31)+(river?29:69)*geomDetail;
 const tint=fade(river?0x70ced8:0xafcbd8,0xe2fafa,skyState.day);
 layer=2;
 for(let j=0;j<n;j++){
  const a=j*2.3998,v=.5+.5*cos(5.718*j+.54);
  const q=(t-.31*v)/(.624+.581*(.5+.5*sin(j*1.769)));
  if(q<=0||q>=1)continue;
  const height=4*q*(1-q),spread=(.31+.791*q)*r*(.57+.57*v);
  const u=x+spread*cos(a),w=z+spread*sin(a)*1.41;
  const y=level+height*crest*(.214+.788*v);
  const width=(river?.067:.134)*(.41+.79*v)*height;
  if(j%4===0){
   const mist=r*(.27+.39*q);
   occlusion=1-(1-alpha)*.67*height;
   draw(softPuff,u,level+.31*(y-level),w,mist,mist*.747,mist,tint,8.32)
  }
  occlusion=1-(1-alpha)*.83*height;
  draw(gem,u,y,w,width,width*(1.22+2.14*abs(2*q-1)),width,tint,river?1.805:1.817)
 }
 occlusion=alpha;layer=group
}
// A broken crown of water with a rolled lip. Expand the base as the
// sheet collapses, leaving a wash below the last falling droplets.
const breachLip=surface(108,7,(j,a)=>{
 const [r,h]=[[.68,-.31],[.69,.086],[.954,.757],[1.101,.968],
  [1.167,1],[1.165,.921],[1.015,.537],[1.09,-.288]][j];
 const rim=1.073+.136*sin(7*a)+.078*cos(13*a)+.084*sin(22*a)+.023*sin(39*a);
 const l=r*(1+.064*cos(8*a)+.109*sin(3*a)+.049*h*sin(15*a));
 return [l*sin(a),h*rim,l*cos(a)]
});
function breachWash(x,z,t,r,h,sea){
 if(t<0||t>1.43)return;
 const level=sea+waveY(x,D-z,time),alpha=occlusion,group=layer;
 const q=clamp(t/.728),height=4*q*(1-q),width=r*(.378+.782*t);
 layer=2;
 occlusion=1-(1-alpha)*step(0,.127,t)*step(1.408,.503,t)*.95;
 draw(breachLip,x,level-.092,z,width,.478+h*height,width*1.115,0xc3e1eb,8.27);
 if(height){
  for(let j=0;j<17;j++){
   const a=j*2.39996,b=(.794+.148*sin(17*a))*width,m=.909+.337*sin(14*a);
   occlusion=1-(1-alpha)*.78*height;
   const size=1.133+1.452*height*m;
   draw(softPuff,x+b*cos(a),level+.489*height*m,z+b*sin(a),size,size*.837,size,0xc1e1f2,8.32)
  }
 }
 occlusion=alpha;layer=group
}
// A lateral breach on the far side of the channel. Stage the roll
// before the rider is alongside so the pale throat clears the boats.
// All distances, including the cut in the bank, share one world station.
function crossingStation(f){return (f.event[1]||f.event[0]).s+43}
function crossingAge(f){
 const s=crossingStation(f);
 return timeAt(D)-timeAt(s-66)
}
function whaleCrossing(f){
 const s=crossingStation(f),ahead=s-D;
 if(ahead>153||ahead< -16)return;
 const sea=height(s)-trackY,alpha=occlusion;
 const age=crossingAge(f);
 const x=13.82-2.179*age,y=4.34-4.905*age*age,z=-ahead+3.19*age;
 occlusion=1-(1-alpha)*step(153,111,ahead);
 if(abs(age)<1.68){
  // Hold the chin high up to the crest, then lead the flukes back
  // to the surface with the far pectoral fin.
  const pitch=atan2(9.81*(age-.143),5.18);
  const roll=-.26-1.769*step(-.83,.622,age);
  at(x,sea+y,z,0,.594,0,()=>{
   at(0,0,0,roll,0,pitch,()=>{
    cetacean(age*2.446+.7);
    blowhole(age-.384,sea)
   },1.256)
  })
 }
 breachWash(16.113,-ahead-3.28,age+1.324,3.1,2.862,sea);
 reefSplash(15.61,-ahead-3.37,age+1.412,4.316,6.66,sea);
 reefSplash(16.23,-ahead-3.91,age+.811,2.547,4.88,sea);
 breachWash(10.276,-ahead+3.467,age-.364,4.047,3.327,sea);
 reefSplash(10.16,-ahead+3.343,age-.312,4.26,6.81,sea);
 occlusion=alpha
}


function diveScene(t){
 const {dive}=courseAt(D);
 const sea=height(dive-5)-height(dive);
 // A second member of the pod sounds at the flooded pass. The back
 // arches first. The flukes turn towards the rider and disappear just
 // as the rider dives. Keep the full sweep inside the deeper east cut.
 if(t> -2.741&&t<.42){
  const sink=step(-1.19,.234,t),bend=step(-1.395,-.397,t);
  const y=sea-.563-11.954*sink*sink;
  const x=9.502-.145*(t+1),z=3.214+4.21*(t+1);
  at(x,y,z,0,half+.051*(1-bend),0,()=>{
   at(0,0,0,-.088+.283*bend,0,.077+1.334*bend,()=>{
    cetacean(t*1.817-.419);
    blowhole(t,sea+height(dive)-trackY)
   },1.138)
  })
 }
 reefSplash(9.473,5.307,t+1.137,2.583,1.79,sea);
 breachWash(9.252,-2.115,t+.37,2.568,1.554,sea);
 reefSplash(9.542,-2.047,t+.378,3.34,3.07,sea);
}
function boreMouth(t){
 const {bore}=courseAt(D),start=M[11];
 // A small school climbs the rock wall into the light. Cool silver,
 // entirely outside the brighter collision silhouettes.
 const glow=step(-83,-56,start)*step(-18,-31,start);
 if(glow)for(let j=0;j<23+24*geomDetail;j++){
  const a=j%2?1:-1,f=j*2.398;
  const phase=time*4.374+f,z=29.14+3.221*sin(f)-t*2.419;
  const x=a*(4.686+.415*cos(f*3)+.183*sin(phase*.43));
  const y=-1.618+.427*sin(phase*.223)+.315*sin(phase*.563);
  at(x,y,z,.177*cos(f),-.147*sin(phase*.427),.309*sin(f+time),()=>{
   reefFish(phase,j%4?0x8ab9bc:0xc4dad1)
  },glow*(.439+.092*cos(f*2)))
 }
 // A travelling pod rides the first standing wave under the sandstone
 // sill. Keep both fins outboard of the survey floats and collectible line.
 for(let i=0;i<3;i++){
  const sign=i===1?-1:1;
  const lead=[10.1,18.36,31.72][i],when=[-.14,.094,.267][i];
  const scale=i===2?.866:i===0?1.367:1.21;
  const age=t-when,x=sign*(5.742+.278*sin(age*4.66+i));
  const z=-lead-age*6.77,ahead=-start-z;
  if(ahead< -5.6||ahead>51||abs(age)>1.71)continue;
  const up=1.917+.162*i-4.905*age*age;
  const pitch=-atan2(-9.81*age*step(-1.4,-.679,up),6.771);
  const base=boreLevel(x,D-bore+z);
  const y=base+max(-1.02,up);
  at(x,y,z,pitch,PI-sign*.256*cos(age*4.66+i),-.326*sign*cos(age*3.41),()=>{
   riverDolphin(age*6.781,step(34,12,ahead),[0x5791ad,0x7ba5ae,0x6a9eaa][i])
  },scale);
  reefSplash(x,-lead+3.677,age+.744,1.17,1.47,0,true);
  reefSplash(x,-lead-3.677,age-.533,1.37,1.291,0,true)
 }
}

// A whale exhales while the crown breaks the surface. The outlet moves
// with the animal. The drifting spray rises in the vertical direction.
function blowhole(t,seaY){
 const release=step(-1.59,-1.27,t)*step(-.64,-1.121,t);
 if(!release)return;
 const pos=pointInFrame(M,[-1.29,1.37,0]),level=pos[1]-seaY;
 if(level<0)return;
 const alpha=occlusion,group=layer,frame=M;
 M=identity;layer=2;
 for(let j=0;j<17;j++){
  const r=mod(time*1.81+.367*j,1),f=1-(1-r)**2;
  const plume=release*step(0,.53,level)*(1-r);
  const x=pos[0]+f*(.52*sin(j)+.34),y=pos[1]+f*2.84,z=pos[2]+.47*f*cos(j*1.79);
  const w=.147+1.23*f;
  occlusion=1-(1-alpha)*.44*plume;
  draw(softPuff,x,y,z,w,1.17*w+.45,w,0xb8dee8,8.32)
 }
 M=frame;layer=group;occlusion=alpha
}

// The existing scooter trace records the true position of each nozzle
// after turning, jumping and trim. When a trace touches air, the two
// fans separate from the impeller instead of sticking to the rider.
function surfaceFan(a,s,x,y,age,level,weight){
 const surface=level+waveY(x,s,time);
 const depth=surface-y;
 const w=weight*step(-.41,.04,depth)*step(.98,.154,depth)*step(.61,.077,skyState.submerged);
 if(w<.004)return;
 const group=layer,alpha=occlusion;
 const phase=TAU*reefSeed(37*Math.round(s*10)+a*11);
 const arc=age*(6.842-11.36*age);
 const xx=x+a*(.15+age*(6.7+.86*sin(phase)));
 const yy=surface-trackY+.076;
 const r=.132+.419*arc;
 layer=3;
 occlusion=1-.742*w;
 draw(softPuff,xx,yy+.37*arc,D-s,r*1.37,r*1.886,r*2.034,0xc1edee,8.32);
 for(let j=0;j<3;j++){
  const root=sin(phase+j*4.31),size=.038+.018*cos(2.76*phase+j);
  occlusion=1-.88*w;
  draw(gem,xx+a*(.186*root+.61*arc),yy+arc*(1.01+.94*cos(phase*3.09+j)),D-s+.163*cos(phase+j),
   size,size*(1.33+.61*root),size,0xb6f4f1,1.805)
 }
 layer=group;occlusion=alpha
}
