'use strict';
// Build shared, closed surfaces once. Adjacent rings get smooth normals, including
// their seam, so detail holds up at the intro camera's short focal distance.
function surface(sides,rows,sample,parent=null){
 const out=[],pts=[],smooth=[];
 for(let i=0;i<=rows;i++)for(let j=0;j<sides;j++)pts.push(sample(i,j*TAU/sides));
 function idx(i,j){return clamp(i,0,rows)*sides+(j+sides)%sides}
 for(let i=0;i<=rows;i++)for(let j=0;j<sides;j++){
  const p=pts[idx(i,j)],l=pts[idx(i,j-1)],r=pts[idx(i,j+1)],b=pts[idx(i-1,j)],a=pts[idx(i+1,j)];
  let u=r[0]-l[0],v=r[1]-l[1],w=r[2]-l[2],x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2];
  const n=[v*z-w*y,w*x-u*z,u*y-v*x],m=Math.hypot(...n)||1;
  smooth.push([...p,...n.map(k=>k/m)])
 }
 const coarse=parent?[]:null;
 for(let i=0;i<rows;i++)for(let j=0;j<sides;j++){
  const a=idx(i,j),b=idx(i,j+1),c=idx(i+1,j+1),d=idx(i+1,j);
  for(let k of [a,b,c,c,d,a]){
   out.push(...smooth[k]);
   // Nested grids share every second row and column. At full collapse
   // redundant triangles have zero area and the remaining ones coincide
   // with the coarse mesh, including normals and the wraparound seam.
   if(coarse)coarse.push(...parent.grid[floor(k/(sides*2))*sides/2+floor(k%sides/2)])
  }
 }
 const o=mesh(out,coarse);
 o.grid=smooth;
 return o
}
function loft(rings,n=28,crease=0,exponent=1){
 const bend=v=>Math.sign(v)*pow(abs(v),exponent);
 return surface(n,rings.length-1,(i,t)=>{
  let [y,w,d=w,z=0]=rings[i];
  let r=1+crease*(sin(t*5+i*.55)+.46*sin(8*t-i*1.91)+.72*cos(t*3-i*1.7));
  return [bend(sin(t))*max(.0001,w)*r,y,bend(cos(t))*max(.0001,d)*r+z]
 })
}
// Subdivide the pattern along the limb. Bias the creases toward the
// elbows, knees and hem, with a broad fold and a sharper seam beneath it.
function garment(rings,sides,crinkle){
 const rows=(rings.length-1)*3;
 return surface(sides,rows,(i,a)=>{
  const j=min(floor(i/3),rings.length-2),t=i/3-j;
  const one=rings[j],two=rings[j+1];
  const y=mix(one[0],two[0],t),x=mix(one[1],two[1],t);
  const z=mix(one[2]??one[1],two[2]??two[1],t),u=i/rows;
  const warp=sin(4*a+9*u)+.64*sin(7*a-16*u)+.43*cos(3*a+11*u);
  const bias=sin(a*2+u*5.34)*2.57+.74*sin(4*a-8*u);
  const phase=TAU*u*5.83+bias;
  const fold=sin(phase)+.38*sin(2*phase+.75);
  const mask=sin(PI*u)*(.61+.39*sin(11*u+cos(a*3)));
  const r=1+crinkle*(warp+1.41*mask*fold+.38*sin(11*a+phase));
  return [x*r*sin(a),y+.006*mask*warp,z*r*cos(a)+(one[3]||0)]
 })
}
function sampleKeys(keys,x,loop){
 let i=floor(x),t=x-i;
 const key=j=>keys[loop?mod(i+j,keys.length):clamp(i+j,0,keys.length-1)];
 const a=key(-1),b=key(0),c=key(1),d=key(2);
 return b.map((v,k)=>v+.5*t*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*(v-c[k])+d[k]-a[k]))))
}
// Horizontal sections through the jaw, temples and brow. Model relief in
// the front half of the surface so the cheekbones blend into the eye sockets.
function faceMesh(){
 const sections=[
  [-.182,0,0,-.079],[-.179,.052,.059,-.083],[-.164,.084,.107,-.046],
  [-.138,.111,.127,-.022],[-.102,.122,.146,-.004],[-.075,.132,.145,.002],
  [-.043,.138,.154,.009],[0,.136,.15,.011],[.034,.136,.157,.009],
  [.064,.139,.163,.012],[.114,.134,.152,.017],[.156,.116,.125,.017],
  [.184,.08,.088,.011],[.198,0,0,.011]
 ];
 const rows=(sections.length-1)*4;
 return surface(64,rows,(i,a)=>{
  const [y,w,d,z]=sampleKeys(sections,i/4,false);
  const x=sin(a)*w,u=abs(x);
  const lump=(xc,yc,sx,sy)=>Math.exp(-(((u-xc)/sx)**2+((y-yc)/sy)**2));
  const brow=.009*lump(.062,.022,.052,.021);
  const temple=-.008*lump(.113,-.006,.021,.036);
  const eye=-.012*lump(.059,-.01,.036,.018);
  const cheek=.012*lump(.076,-.052,.043,.026);
  const bridge=.03*lump(0,-.042,.016,.049)+.023*lump(0,-.067,.021,.017);
  const mouth=.01*lump(0,-.11,.057,.029);
  return [x,y,cos(a)*d+z-max(0,-cos(a))**2*(brow+temple+eye+cheek+bridge+mouth)]
 })
}
const form={
 arm:loft([[-.515,.266],[-.483,.449],[-.293,.483],[-.111,.458],[.236,.359],[.43,.343],[.512,.312]],22,.004,.92),
 suit:garment([[-.028,.03],[-.005,.192,.141],[.028,.271,.192],[.098,.253,.187],[.142,.246,.181],[.179,.225,.165],[.231,.231,.177],[.255,.213,.157],[.331,.219,.149],[.393,.235,.165],[.48,.244,.163],[.559,.26,.159],[.6,.258,.152],[.645,.226,.123],[.686,.151,.112],[.702,.077,.073]],52,.049),
 jacket:garment([[-.5,.28],[-.478,.462],[-.42,.483],[-.279,.471],[-.086,.445],[.082,.396],[.18,.393],[.21,.458],[.278,.42],[.329,.367],[.376,.412],[.433,.384],[.49,.294],[.51,.21]],24,.042),
 forearm:garment([[-.51,.25],[-.493,.401],[-.444,.503],[-.38,.45],[-.346,.48],[-.24,.446],[-.1,.46],[.057,.401],[.199,.412],[.23,.37],[.32,.391],[.42,.362],[.49,.32],[.5,.17]],24,.041),
 thigh:garment([[-.53,.29],[-.476,.452],[-.36,.498],[-.225,.461],[-.14,.473],[.02,.44],[.13,.4],[.22,.382],[.28,.41],[.32,.389],[.4,.41],[.499,.32],[.54,.204]],28,.034),
 calf:garment([[-.54,.194],[-.49,.363],[-.425,.434],[-.372,.412],[-.318,.449],[-.272,.426],[-.1,.469],[.04,.48],[.123,.434],[.297,.36],[.364,.412],[.408,.363],[.449,.389],[.501,.26]],28,.038),
 shoe:loft([[.053,.068,.136,-.037],[.079,.091,.188,-.055],[.105,.093,.188,-.056],[.131,.086,.18,-.051],[.155,.077,.134,-.029],[.173,.073,.103,-.014],[.183,.052,.071,-.014],[.185,.002,.002]],24,.015,.76),
 collar:loft([[-.037,.055,.069],[-.016,.083,.094],[.022,.093,.101],[.066,.093,.099],[.106,.091,.097],[.119,.093,.096],[.147,.086,.09],[.151,.073,.078],[.144,.065,.068],[.069,.062,.068]],22,.016,.81),
 sole:loft([[.013,0,0,-.056],[.013,.068,.154,-.056],[.023,.09,.18,-.058],[.05,.098,.196,-.056],[.084,.097,.194,-.056],[.095,.086,.178,-.056],[.096,0,0,-.056]],24,0,.67),
 pack:loft([[-.31,.089,.064],[-.289,.171,.105],[-.226,.204,.122],[-.112,.211,.122],[.065,.199,.119],[.215,.176,.1],[.27,.151,.09],[.31,.099,.049],[.312,0,0]],36,.013,.56),
 hem:loft([[-.056,.203,.143,0],[-.049,.271,.195,.001],[-.035,.281,.2,.003],
  [-.017,.279,.198,0],[.012,.271,.194,0],[.032,.262,.187,0],[.043,.25,.18,0]],48,.026),
 hood:loft([[-.112,.036,.031,.097],[-.078,.144,.172,.043],[-.061,.193,.18,.039],[-.03,.218,.19,.046],[.007,.224,.21,.038],[.054,.191,.21,.021],[.102,.166,.179,.016],[.136,.191,.195,.02],[.161,.151,.151,.02],[.126,.107,.104,.02]],40,.037),
 skull:faceMesh(),
 cap:loft([[-.024,.17,.188],[-.013,.182,.199],[.018,.185,.202],[.047,.184,.2],[.086,.178,.193],[.127,.157,.172],[.149,.135,.152],[.17,.102,.121],[.192,.066,.076],[.202,0,0]],48,.008),
 pad:loft([[-.46,.11],[-.425,.365],[-.277,.471],[.184,.47],[.324,.448],[.474,.33],[.48,.1]],22,.01,.52)
};
function roundedRock(n,roughness,facets=1,parent=null){
 return surface(2*n,n,(i,t)=>{
  const a=PI*i/n-half,r=max(.001,cos(a));
  let x=sin(t)*r,y=sin(a),z=cos(t)*r;
  let peak=sin(x*8.4+z*4.7)*cos(y*9.36)+.58*sin(y*16.71+z*10.25)*sin(15.2*x+2.6*z)+.33*cos(x*21-y*19+z*9);
  let f=.5+peak*roughness;
  const shape=v=>Math.sign(v)*pow(abs(v),facets)*f;
  return [shape(x),shape(y),shape(z)]
 },parent)
}
function refinements(make,n,count=3){
 const levels=[];
 while(levels.length<count){
  const parent=levels.at(-1);
  levels.push(make(n,parent));n*=2;
  if(parent)delete parent.grid
 }
 delete levels.at(-1).grid;
 return levels
}
function geomLevel(distance,near,mid,far){
 const d=distance/(.48+.52*geomDetail);
 return step(far,mid,d)+step(mid,near,d)
}
function drawLOD(levels,f,x,y,z,w,h,d,c,g){
 const level=Math.ceil(f);
 draw(levels[level],x,y,z,w,h,d,c,g,level-f)
}
const crag=refinements((n,p)=>roundedRock(n,.037,.84,p),4),
 puffs=refinements((n,p)=>roundedRock(n,.017,1,p),5,2),
 [softPuff,cloudPuff]=puffs,pebble=roundedRock(3,.068,.81),
 hairCurl=surface(10,5,(i,t)=>{
  const ang=i*PI/5-half,warp=sin(3*t+ang*4.7);
  const r=max(.001,cos(ang))*(.484+.067*warp);
  return [r*sin(t)+.12*sin(ang*2),.5*sin(ang)+.039*warp,r*cos(t)+.079*cos(ang*3)]
 }),crown=globe(13,true);
function palmLeaf(level){
 const data=[],parent=level?[]:null;
 const axis=t=>[.52*t,.2*sin(t*2.94)-.106*t,0];
 for(let i=0;i<9;i++){
  const b=axis(i/9),d=axis((i+1)/9);
  quad(data,[b[0],b[1],-.003],b,d,[d[0],d[1],-.003],[0,1,0])
 }
 if(parent)parent.push(...data);
 for(let layer=0;layer<=level;layer++){
  const n=[9,9,18][layer];
  for(let j=0;j<n;j++){
   const t=.032+.924*(j+[0,.5,.5][layer])/n;
   const b=axis(t),d=axis(t+.671/n),k=.083*pow(sin(PI*t),.59);
   for(let s of [-1,1]){
    const x=b[0]+k*.87,y=b[1]-.037-.092*t,z=s*k*1.16;
    const l=[x,y,z],r=[x+.226/n,y-.01,z*.85];
    const tip=[x+k*.67,y-.054-sin(j*24+t)*.024,z*1.39];
    const start=data.length;
    quad(data,b,d,r,l,[.31,.72,s*.56]);tri(data,l,r,tip,[-.31,.72,s*.49]);
    if(parent)for(let i=start;i<data.length;i++)
     parent.push(layer===level&&i%6<3?b[i%6]:data[i])
   }
  }
 }
 return mesh(data,parent)
}
const fronds=[0,1,2].map(palmLeaf);
function firCrown(level,snow){
 const data=[],parent=level?[]:null;
 for(let layer=0;layer<=level;layer++){
  const clusters=[7,8,11][layer];
  for(let i=0;i<5;i++){
   const t=(i+[0,.48,.24][layer])/5.44,h=.156+t*.79+(snow?.025:0);
   for(let j=0;j<clusters;j++){
    const a=j*TAU/clusters+2.4*i+.17*sin(i+j*723)+layer*.51;
    const width=.304*(1-t*.83)*(1+.215*sin(j*3.23+i*7.2))*(snow?.914:1);
    const pt=(d,r,y)=>[width*d*sin(a+r),h+y,width*d*cos(a+r)];
    const lift=.051*sin(j*6.51+i*7.84+layer);
    const tip=pt(1,0,-.044+lift),ridge=pt(.54,0,.062+lift),top=pt(.01,0,.199+lift);
    const start=data.length;
    for(let side of [-1,1]){
     let flank=pt(.58,side*.438,.019+lift),outer=pt(.826,side*.194,-.023+lift);
     let normal=[sin(a+side*.74),.71,cos(a+side*.74)];
     tri(data,top,ridge,flank,normal);tri(data,ridge,flank,outer,normal);tri(data,ridge,outer,tip,normal);
     const tuft=pt(.903,side*.264,-.086+lift);
     tri(data,ridge,outer,tuft,[normal[0],snow?.51:.07,normal[2]]);
     if(!snow)tri(data,top,flank,tip,[normal[0],.06,normal[2]])
    }
    if(parent)for(let k=start;k<data.length;k+=6){
     const p=layer===level?top:data.slice(k,k+3);
     parent.push(...p,data[k+3],data[k+4],data[k+5])
    }
   }
  }
 }
 return mesh(data,parent)
}
const firs=[false,true].map(snow=>[0,1,2].map(level=>firCrown(level,snow)));
// Two crown shapes for the mountain trails. Boughs spiral around
// a tapered trunk, with a short wind-bent leader and hanging tips.
// Keep the main crown through every detail level. Extra sprays
// grow from their own branch collars as the camera approaches.
const trailFirs=[0,1].map(kind=>{
 const bark=[],leaves=[],caps=[],green=[],white=[];
 const axis=y=>[.047*y*y+.009*y*sin(y*11),y,(kind?-.031:.039)*y*y];
 const ring=(y,a,r)=>{
  const p=axis(y);
  return [p[0]+r*sin(a),y,p[2]+r*cos(a)]
 };
 const wood=[[-.064,.046],[.119,.04],[.33,.025],[.638,.016],[.925,.006],[.996,.001]];
 const p=(i,j)=>{
  const [y,r]=wood[i];
  return ring(y,TAU*j/6+.142*i,r*(j%2||i>1?1:1.205))
 };
 for(let j=0;j<6;j++)for(let i=0;i<5;i++){
  quad(bark,p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j))
 }
 const base=kind?.283:.388;
 for(let j=0;j<4;j++){
  const y=base*(.613+j*.141),a=j*2.399;
  const tip=ring(y-.027+.031*sin(5.377*j),a,.086+.044*sin(j*1.372));
  const top=axis(y+.012),bottom=axis(y-.016);
  for(const side of [-1,1]){
   const arm=ring(y,a+side*.31,.034);
   tri(bark,top,tip,arm);tri(bark,bottom,arm,tip)
  }
 }
 let extent=0;
 for(let level=0;level<3;level++){
  const old=level?leaves.slice():null,dust=level?caps.slice():null;
  const n=[31,41,61][level];
  for(let i=0;i<n;i++){
   const j=i+level*47+kind*137;
   const t=(i+.32+.184*cos(j*6.873))/n;
   const a=2.399963*j+.14*cos(j*3.471),u=sin(a),v=cos(a);
   const height=.997-(.997-base)*pow(1-t,1.246),p=axis(height);
   const span=(.285+.057*kind)*(1-.88*pow(t,1.571))*(1+.228*sin(j*3.654)-level*.128);
   const drop=(.147+.052*kind)*(1-.695*t)*(1+.33*cos(j*1.867));
   const bend=.123*sin(3.774*j);
   const point=(r,w,h)=>{
    const d=span*r,x=span*(w+bend*r*r);
    const q=[p[0]+d*u+x*v,height+h*drop,p[2]+d*v-x*u];
    extent=max(extent,Math.hypot(q[0],q[2]));return q
   };
   const root=point(.018,0,.016),ridge=point(.49,0,.09);
   const tip=point(1,0,-.459-.16*cos(j*2.483));
   const start=leaves.length,snow=caps.length;
   for(const side of [-1,1]){
    const w=side*(.311+.093*sin(j*4.413+side));
    const shoulder=point(.518,w,-.25),wing=point(.836,w*.61,-.389),tail=point(.722,w*.97,-.781-.232*sin(j*4.132+side));
    const top=[u+side*.61*v,.785,v-side*.61*u],shade=[u+side*.75*v,-.12,v-side*.75*u];
    tri(leaves,root,ridge,shoulder,top);
    tri(leaves,ridge,shoulder,wing,top);
    tri(leaves,ridge,wing,tip,top);
    tri(leaves,wing,shoulder,tail,shade);
    const lift=(q,h)=>[q[0],q[1]+h,q[2]];
    const rootIce=lift(root,.0008),peak=lift(ridge,.0068),edge=lift(shoulder,.0012);
    tri(caps,rootIce,peak,edge,top);
    tri(caps,peak,edge,lift(wing,.0009),top);
    tri(caps,peak,lift(wing,.0009),lift(tip,.0008),top)
   }
   if(level)for(const [next,last,from] of [[leaves,old,start],[caps,dust,snow]])
    for(let k=from;k<next.length;k+=6)last.push(...p,next[k+3],next[k+4],next[k+5])
  }
  green.push(mesh(leaves,old));white.push(mesh(caps,dust))
 }
 return {trunk:mesh(bark),green,white,extent}
});
function drawTrailFir(tree,w,h,level,tint,snow){
 draw(tree.trunk,0,0,0,w,h,w,0x573a28,3.03);
 drawLOD(tree.green,level,0,0,0,w,h,w,tint,3.53);
 if(snow)drawLOD(tree.white,level,0,0,0,w,h,w,0xc8ddeb,2.69)
}
function trailFir(x,y,z,h,snow,thin,id,clearance=5.051){
 const tree=trailFirs[+(sin(5.763*id)>.23)];
 const tint=fade(snow?0x204638:0x183d2e,snow?0x3d685e:0x315337,.5+.5*cos(id*3.316));
 // Bound even the longest bough, regardless of yaw or detail.
 const w=min(h*thin,(abs(x)-clearance)/tree.extent);
 const level=geomLevel(Math.hypot(M[11]+z,x),5,22,49);
 at(x,y,z,0,id*2.399963,0,()=>drawTrailFir(tree,w,h,level,tint,snow))
}
function leafMass(count){
 const o=[];
 for(let j=0;j<count;j++){
  let angle=j*2.399963,dy=(j+.45)/count,rad=sqrt(1-dy*dy),x=rad*cos(angle)*.49,y=.48*dy,z=rad*sin(angle)*.49;
  const p=[x*.69,y*.66,z*.69],a=[x-z*.2,y+.04,z+x*.19],b=[x+z*.21,y-.007,z-x*.2],tip=[x*1.19,y+.039*sin(j),z*1.19];
  tri(o,p,a,tip,[x*2,.5+y,z]);tri(o,tip,b,p,[x,.24+y,z*2])
 }
 return mesh(o)
}
const shrub=leafMass(129);
function lod(z){let d=abs(M[11]+z);return d<18+15*detail&&quality>0?2:d<52+12*detail?1:0}
// Thin but closed, undulating arcs behind the ridgeline. They are drawn with the
// rest of the 3D sky and inherit the same sky radiance as the atmosphere.
function polarArc(){
 const data=[];
 function point(i,k,h){
  let t=i/68,q=t*1.28,r=144+10*sin(4.1*t)+7.2*sin(8.1*t);
  let height=8+5.1*sin(4*t+.57)+6*cos(7*t)+4.5*sin(1.86*t);
  return [sin(q)*(r+k),height+h*34,-cos(q)*(r+k)]
 }
 for(let i=-68;i<68;i++){
  for(let k of [-1,1]){
   quad(data,point(i,k,0),point(i+1,k,0),point(i+1,k,1),point(i,k,1));
   quad(data,point(i,-1,(k+1)*.5),point(i,1,(k+1)*.5),point(i+1,1,(k+1)*.5),point(i+1,-1,(k+1)*.5))
  }
 }
 return mesh(data)
}
const polarLights=polarArc();
