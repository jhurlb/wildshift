'use strict';
// Construct one real game assembly per entry. The studio takes a snapshot
// once, so wind, cloth, traffic, random details and poses match on all sides.
const catalog=[];
function collection(group,rows){
 for(const [name,build,yaw=PI,period=0] of rows){
  const file=name.replaceAll(' ','-');
  catalog.push({name,file,group,build,yaw,period})
 }
}
function sampleTile(id,u,build){
 const start=courseAt(0).edges[order.indexOf(id)],s=start+u;
 D=s;trackY=height(s);seed=(s+202)*45871;
 build(s,section(s),1)
}
// Crop only continuous ground/water at a tile edge. For an assembly such
// as a stand, keep every member on that side, including its moving parts.
function tileView(id,u,build,include,extent=Infinity){
 return ()=>{
  const emit=draw;
  try{
   draw=(mesh,x,y,z,w,h,d,...more)=>{
    const X=M[0]*x+M[1]*y+M[2]*z+M[3];
    if(include&&!include(X,w,y,h,z))return;
    emit(mesh,x,y,z,min(w,extent),h,d,...more)
   };
   sampleTile(id,u,build)
  }finally{draw=emit}
 }
}
function prop(id,type,extra={}){
 return ()=>sampleTile(id,145,s=>hazard({id,type,s,l:0,variant:2,color:oxide,...extra},s))
}
function beachWalk(activity,n=5){
 return f=>{
  const s=6105,t=activity==='run'?2.48:1.45;
  walkingGuest({activity,s},n,resort[n%6],s-t*f)
 }
}
collection('Rail and road',[
 ['Express train',()=>train({stripe:vermilion,travel:time*12}),PI,1],
 ['Passenger coach',coach],
 ['Train operator',operatorCab],
 ['Saloon',()=>traffic(0x277787,false,time*6),PI,1],
 ['City bus',()=>traffic(oxide,true,time*7),PI,1],
 ['Rival kart',f=>goKart(0x19737a,.45*sin(f*TAU),false,time*8,1),0,1],
 ['Low barricade',()=>barrier(true)],
 ['Clearance gate',()=>barrier(false)],
 ['Timber gate',()=>barrier(false,true)],
 ['Low timber rail',()=>barrier(true,true)],
 ['Cargo crates',prop(4,0)],
 ['Circuit drums',prop(6,1)],
 ['Shade gate',prop(8,2)],
 ['Cooler and ball',prop(8,1)]
]);
collection('Sky and sea',[
 ['Prop plane',()=>plane(0xdc6129),PI,.3],
 ['Balloon',()=>balloon(0,0,0,1),PI,4],
 ['Airship',()=>airship(0,0,0),0,1.2],
 ['Motor launch',prop(3,0,{variant:1,color:0xbd5227}),PI,3],
 ['Sailboat',()=>sailboat(0,0,0),half-.2,4],
 ['Floating boom',prop(3,1),PI,2],
 ['Gondola line',()=>sampleTile(2,205,gondola),PI,16/2.63]
]);
collection('Wildlife',[
 ['Gull',()=>bird(0,time,1),PI,TAU/7],
 ['Humpback',()=>whale(0,0,0,time,1),-half+.33,TAU],
 ['Green turtle',()=>turtle(1),PI,TAU/3.2],
 ['Eagle ray',()=>rayFish(),PI,TAU/3.1],
 ['Jellyfish',()=>jelly(time,0xcd72a4),PI,TAU/3],
 ['Reef fish',()=>fish(0,0,0,time,0xd77923,1),-half,TAU],
 ['Staghorn coral',()=>antlers(0,0,0,2.1,0xde6944)],
 ['Reef garden',tileView(5,165,reef,x=>x>0&&x<9),PI,3]
]);
collection('People and beach',[
 ['Walker',beachWalk('walk',2),PI,1.1],
 ['Runner',beachWalk('run',3),PI,.78],
 ['Dog walker',beachWalk('dog',6),PI,1.1],
 ['Surfer',beachWalk('surf',1),PI,1.24],
 ['Cooler carrier',beachWalk('cooler',4),PI,1.25],
 ['Beach guest',()=>beachGuest(7,0x18696d),PI,3],
 ['Standing surfer',()=>beachGuest(8,0xc96625,false,true),PI,3],
 ['Sunbather',()=>beachGuest(2,0x277482,true)],
 ['Beach lounge',prop(8,0,{relax:true})],
 ['Pedestrian',f=>pedestrian(3,sin(PI*f)),0,1.4],
 ['Parasol',()=>parasol(0,0,1.65,2.6,0x1d7377,0),PI,5],
 ['Cooler',()=>cooler(0,0,oxide)],
 ['Beach ball',()=>beachBall(0,0,0,1)],
 ['Cabana',()=>cabana(0,0,0x227887),half],
 ['Lifeguard tower',()=>lookout(0,0,oxide),half+.28],
 ['Volleyball court',()=>volley(5,0xbb5231),PI,2/.714]
]);
collection('Architecture',[
 ['Coastal arch',()=>bayArch(7.38,7.48,1.33,5.53,1.006)],
 ['Upper gallery',gallery],
 ['Coastal spire',()=>spire(0,0,0,4.3,19)],
 ['Coastal house',()=>house(0,0,0,7,5,7,1,1),-half],
 ['Rail viaduct',tileView(0,45,(s,sec)=>{promenade(s,sec,1);for(let j=-1;j<=3;j++)at(0,0,-j*10,0,0,0,()=>{railway(s+j*10,sec);if(j)promenade(s+j*10,{...sec,u:0},1)})},(x,w,y,h,z)=>h<19)],
 ['Suspension bridge',skyViaduct],
 ['Mountain lodge',()=>mountainLodge(1),PI+.47],
 ['Lighthouse',()=>beacon(0,0)],
 ['Observation wheel',wheel,PI+.5,5],
 ['Beach terraces',tileView(8,105,strand,x=>x< -9.35),half,2],
 ['Office tower',()=>tower(-9,0,8,22,8,0x998879,1)],
 ['Signal crossing',tileView(7,145,(s,sec)=>{surf(s,sec);boulevard(s,sec,1)},x=>abs(x)<9,18)],
 ['City street',tileView(7,45,(s,sec)=>{surf(s,sec);boulevard(s,sec,1)},null,37)],
 ['Grandstand',tileView(6,25,paddock,x=>x< -7),half],
 ['Pit buildings',tileView(6,135,paddock,x=>x>7),-half],
 ['Port gantry',tileView(6,65,paddock,(x,w,y)=>abs(x)<7&&y>.74)]
]);
collection('Terrain and plants',[
 ['Palm',()=>palm(0,0,0,8,1)],
 ['Coastal shrub',()=>bush(0,0,0,2.45)],
 ['Forest fir',()=>pine(0,0,0,6,false)],
 ['Snow fir',()=>pine(0,0,0,6,true)],
 ['Piste tree',()=>{pine(0,-.2,0,4.12);stone(.24,.12,0,2.33,.72,1.83,0xd9f1ff)}],
 ['Snow boulder',prop(2,1)],
 ['Granite',()=>boulder(0,0,0,6,3.8,4.8,0x697980)],
 ['Headland',()=>draw(headlands[0],0,-8,0,86,38,37,0x747f86,2.465)],
 ['Alpine ridge',()=>summitMesh(40,0,0,0,32,17,31,true)],
 ['River valley',()=>{draw(basin[1],0,0,0,298,68,210,0x62927b,2.48);box(0,-.9,0,292,1.8,210,0x64ceea,2.49)}],
 ['Cumulus',()=>cumulus(0,0,0,7)],
 ['Cloud bank',()=>cloud(0,0,0,8)],
 ['Cloudfall ledge',()=>ledge(0,-1,5),PI,3.9],
 ['Limestone stacks',()=>at(0,-2.81,0,0,0,0,()=>outcrop(4,16,8.1,14,false))]
]);
collection('Course surfaces',[
 ['Rail bed',()=>sampleTile(0,25,railway)],
 ['Flight markers',()=>sampleTile(1,65,surf)],
 ['Piste markers',()=>sampleTile(2,65,surf)],
 ['Buoy channel',tileView(3,385,surf,x=>abs(x)<16,14),PI,3],
 ['Reef floor',()=>sampleTile(5,145,surf)],
 ['Strand',()=>sampleTile(8,265,surf)],
 ['Pier deck',()=>sampleTile(4,25,surf)],
 ['Pier rail',()=>fence(0,1,true)],
 ['Seawall rail',()=>fence(0,1)],
 ['Bunting',()=>pennants(11,2.4,5.3),PI,2],
 ['Kart circuit',tileView(6,105,surf,null,17)],
 ['Street pavement',tileView(7,45,surf,null,21)],
 ['Zebra crossing',tileView(7,25,surf,null,17)]
]);
collection('Transfers',[
 ['Cliff gantry',f=>cliffGantry(2*f-1.7),PI,2],
 ['Ice vault',iceVault],
 ['Waterfalls',cascades,PI,2],
 ['Dive posts',f=>diveScene(f*2-1.53),PI,2],
 ['Landing dock',shoreLaunch,PI,1],
 ['Drawbridge',f=>hingeBridge(-2+2*f),PI,2],
 ['Start lights',f=>startGrid(-1.75+2*f),PI,2],
 ['City underpass',f=>metroCut(f,false),0],
 ['Elevated railway',f=>metroCut(f*1.2-.35,true),PI,1.2]
]);
collection('Pickups and effects',[
 ['Coin',f=>coin(0,0,0,1,f*TAU),PI,1],
 ['Lightning ring',f=>boostRing(0,0,0,1,f*TAU),PI,1],
 ['Protective field',()=>fieldEffect({...runner,shield:true},posture(D)),0,2],
 ['Transfer marker',()=>transferMarker(0,0,0),PI,TAU/1.51]
]);
collection('Close-ups',[
 ['Lift cabin',cableCab],
 ['Wheel cabin',()=>wheelCab(oxide)],
 ['Channel buoy',buoy],
 ['Cargo box',cargoBox],
 ['Dog',f=>beachDog(null,f*.931,3),PI,1],
 ['Longboard',()=>surfboard(oxide)],
 ['Crossing light',f=>crossingSignal(1,f>.5),PI,2],
 ['Street lamp',()=>streetLamp(1)],
 ['Planter',()=>planter(1)],
 ['Spectator',()=>spectator(oxide,2,1)],
 ['Containers',tileView(6,25,paddock,x=>x>7),-half],
 ['Hotel',tileView(8,105,strand,(x,w,y)=>x< -16.37&&y>2),half],
 ['Kelp',()=>kelp(1,11),PI,TAU/1.76],
 ['Canopy',tileView(0,45,promenade,(x,w,y,h,z)=>z>4.6&&h<7&&abs(x)<6)],
 ['Signal flare',()=>draw(twinkle,0,0,0,.22,.332,.064,cream,-.27)]
]);
// Reference poses share the game clothing, head, limb and footwear meshes.
function guestStudy(street){
 const c=street?0x764153:resort[0],skin=beachSkins[2],pants=street?0x293039:0x263d4e;
 draw(shortsWaist,0,.873,0,1,1,1,pants,3.61);
 draw(shirt,0,1.172,0,.477,.637,.343,c,3.63);
 guestHead(1.673,.018,skin,0x402518,street?null:linen,1);
 for(const a of signs){
  const knee=[a*.117,.477,0],ankle=[a*.121,.086,0];
  rod([a*.097,.872,0],knee,.198,pants,.79,9,3.62);
  rod(knee,ankle,.156,street?pants:skin,.63,8);
  guestFoot(a*.121,street?.026:.003,.036,street?carbon:skin,street);
  guestArm([a*.207,1.359,0],[a*.523,1.359,0],[a*.828,1.359,0],c,skin,1)
 }
}
collection('People and beach',[
 ['Bather T-pose',()=>guestStudy(false)],
 ['Pedestrian T-pose',()=>guestStudy(true)]
]);
// Inspect Frontier rigs with the same hand, pedal and foot constraints used in play.
const frontierLabels=['BMX','Road bike','Airboat','Kayak','Raft','Land yacht','Motocross','Hang glider','Downhill MTB','Snowmobile','Ice skates','Longboard'];
function wildStudy(index,gear,phase){
 const prev=[expedition,D,trackY];
 expedition=true;
 try{
  D=frontierCourse(0).edges[index]+162;
  trackY=height(D);
  time=TAU*(phase+.22)/7.7;
  const o=wildPose(D),p={...runner,x:0,ride:newRide(),age:1,cloth:newCloth()};
  o.studio=true;p.ride.stroke=TAU*(phase+.22);
  const m=rigPose(p,o);
  if(!gear)avatar(p,o);
  else if(index===10)studioEquipment(7,m,o);
  else wildGear(p,o,m)
 }finally{[expedition,D,trackY]=prev}
}
for(let gear of [false,true]){
 collection(gear?'Frontier gear':'Frontier riders',frontierLabels.map((label,index)=>
  [label+(gear?' gear':' rider'),phase=>wildStudy(index,gear,phase),0,1]))
}
collection('Frostline',[
 ['Snowman',()=>snowman(0)],
 ['Yeti',f=>yetiModel(mod(2.81*f+.98,2.81)-1.12),PI,2.81]
]);
