'use strict'
// Distances to the two shores, then the level of the water relative to
// trackY. The eye, diver, seabed and free surface cross independently.
export const submergedShader = `
uniform highp sampler3D vapour;
uniform vec3 reefEnds;
// At most two obstacles per row. Contact marks use the same centre as
// collision and are projected on the sloping bed, not on free geometry.
uniform vec3 animalContact[6];
float sandShadow(){
 float shadow=0.;
 for(int i=0;i<6;i++){
   vec3 at=animalContact[i];
   vec2 v=world.xz-at.xy;
   vec2 size=at.z<.5?vec2(.76,.79):at.z<1.5?vec2(.72,.82):vec2(.64,.91);
   float d2=dot(v*size,v*size);
   shadow=max(shadow,(1.-smoothstep(.02,1.,d2))*(1.-smoothstep(32.,51.,-at.y)));
 }
 return 1.-.45*shadow;
}
float trench(){
 float u=clamp(-reefEnds.x/max(1.,reefEnds.y-reefEnds.x),0.,1.);
 return smoothstep(.16,.44,u)*(1.-smoothstep(.62,.93,u));
}
vec3 ocean(vec3 dir){
 float high=smoothstep(-.34,.36,dir.y);
 float light=.66+.34*climate.x;
 vec3 bed=mix(vec3(.008,.167,.246),vec3(.005,.064,.149),trench());
 vec3 shallows=mix(vec3(.025,.49,.64),vec3(.018,.319,.523),trench());
 vec3 blue=mix(bed,shallows,high);
 float sun=max(0.,dot(dir,solar));
 return (blue+vec3(.14,.28,.286)*sun*sun)*light;
}
// Integrate parallel shafts along a view ray. The occluders move with
// the swell in course space. Keep their frequency low in the direction
// of travel so rapid riding never causes a full-screen strobe.
float lightCurtain(vec3 dir,float d){
 vec2 k=solar.xz/max(.38,solar.y);
 vec2 uv=airOrigin.xy+(reefEnds.z-eye.y)*k;
 vec2 v=dir.xz-dir.y*k;
 vec3 drift=vec3(.014,.008,.011)*flow.y;
 float sum=0.;
 for(int i=0;i<3;i++){
   vec2 q=uv+v*min(30.,d)*(.28+.32*float(i));
   vec3 f=vec3(.043*q.x+.0011*q.y,.0023*q.y,.114)+drift;
   float fan=textureLod(vapour,f,1.66).r;
   float beam=textureLod(vapour,f*3.31-1.4*drift,1.75).r;
   sum+=smoothstep(.434,.679,fan)*(.11+.89*smoothstep(.423,.638,beam));
 }
 return sum*.406*(.25+.75*smoothstep(-.27,.23,dir.y));
}
vec3 submerge(vec3 c,vec3 base,vec3 dir,float d,vec3 p,vec3 n,float g,bool animal){
 float t=flow.y;
 float depth=max(0.,reefEnds.z-world.y),water=clamp(depth/.82,0.,1.);
 float day=climate.x;
 float trenchDepth=trench();
 // A diver light returns some of the red attenuated in open water. Let
 // moving lane wildlife break the blue haze before the lane-change point.
 float z=-world.z;
 vec2 offset=world.xy-vec2(riderContact.x,1.55);
 vec2 cone=(offset+vec2(0.,.038*z))/(1.3+max(0.,z)*.247);
 float lamp=exp2(-dot(cone,cone)*1.69)*smoothstep(-.8,1.,z)*(1.-smoothstep(5.,32.,z));
 float direct=clamp(dot(n,solar),0.,1.);
 vec3 filtered=c*vec3(.689,.917,1.039);
 vec3 caustic=vec3(0.);
 if(d<48.){
   // Advect a pair of refracted wave fields in the same light projection
   // on the sand, diver and walls. Mips and widening avoid distant sparkle.
   vec2 uv=p.xz+solar.xz*depth/max(.38,solar.y);
   vec3 q=vec3(uv*vec2(.062,.047),.021*t);
   float lod=clamp(log2(1.+d*.036),0.,3.);
   float a=textureLod(vapour,q+vec3(.024*t,0.,0.),lod).r-.5;
   float b=textureLod(vapour,q.yxz*1.27+vec3(-.012,.013,.017)*t,lod).r-.5;
   vec2 w=uv+1.19*vec2(a,b)+.34*sin(uv.yx*1.73+.58*t);
   vec2 grid=sin(w*vec2(2.65,2.24)+.69*t)+.64*cos(w.yx*vec2(2.13,3.22)-.47*t);
   float crest=abs(grid.x*grid.y+.7*a+.12);
   float lens=1.-smoothstep(.01,.168+d*.004,crest);
   float intensity=(.075*grid.x+.073*grid.y+.181*a+.346*lens);
   caustic=(vec3(.92,1.,1.03)*c+vec3(.027,.104,.12))*intensity*
           (.12+.88*direct)*(.47+.53*day)*(1.-smoothstep(12.,43.,d));
 }
 float optical=animal?approachDepth(d):d;
 float range=max(0.,optical-4.6);
 float illumination=clamp(1.06-.027*depth-.109*trenchDepth,.58,1.03);
 vec3 lit=filtered*illumination+caustic+vec3(.0,.016,.029)*water;
 lit+=lamp*(base*vec3(.265,.232,.19)+vec3(.019,.037,.034))*(1.2-.56*day);
 if(animal){
  // Warm scales and a narrow grazing highlight stay separate from the
  // cool schools. Keep real shadows, rather than tinting the silhouette.
  float facing=clamp(dot(-dir,n),0.,1.);
  float edge=sq(1.-facing);
  float distanceLight=smoothstep(7.,33.,d);
  lit=c*vec3(.727,.804,.887)+base*vec3(.325,.297,.243)*(.69+.64*distanceLight)+.32*caustic;
  lit+=vec3(.91,.94,.849)*(.012+edge*(.156+.121*distanceLight))+vec3(.09,.044,.013)*direct;
  range*=.49+.51*smoothstep(43.,94.,optical);
  // Preserve the amber plates against the blue bed before the jump.
  if(g>5.3&&g<5.354){
   lit+=base*vec3(.339,.135,.038)*distanceLight;
   range*=1.-.532*distanceLight;
  }
  // Countershading wraps across the same mesh as the ray's back.
  // Its pale belly and fin margins return the diver light at range.
  float pearl=0.;
  if(g>5.394&&g<5.4){
   pearl=smoothstep(-.031,.023,local.z+.017*cos(local.y*15.));
   lit=mix(lit,vec3(.411,.494,.513)+.242*lit+.143*edge+.152*direct+.234*caustic,pearl);
  }else if(g>5.354&&g<5.36)pearl=1.;
  lit+=vec3(.223,.363,.296)*(distanceLight*pearl);
  range*=1.-.448*(distanceLight*pearl);
 }else if(abs(world.z)<2.3&&length(offset)<2.85&&world.y>.12){
  float suit=1.-smoothstep(1.15,2.3,abs(world.z));
  lit+=suit*(base*vec3(.328,.251,.193)+vec3(.032,.044,.062)*(.48+.52*direct));
 }
 bool coral=g>5.12&&g<5.2;
 bool school=g>5.402&&g<5.435;
 bool whale=g>5.496&&g<5.528;
 if(coral){
   // Fluorescent proteins in living coral return warmer wavelengths.
   // Keep these local to a branch, never over the silhouette of an actor.
   float bloom=g>5.18?.21:.0;
   lit+=base*vec3(.376+bloom,.177+.41*bloom,.162)+caustic*.36;
   range*=.818;
 }else if(school){
   float flash=max(0.,dot(reflect(dir,n),solar));
   lit+=vec3(.15,.209,.22)+vec3(.81,.915,.905)*pow(flash,5.);
   range*=.744;
 }else if(whale){
   lit+=base*vec3(.219,.286,.281)+vec3(.028,.071,.091)*(.35+direct);
   range*=.752;
 }
 vec3 transmission=exp2(-vec3(coral?.061:.087,.051,.043)*range);
 float horizon=smoothstep(45.,84.,optical);
 transmission*=1.-horizon;
 float cloud=lightCurtain(dir,d);
 vec3 scatter=ocean(dir);
 vec3 ray=vec3(.419,.656,.722)*cloud*(.54+.46*day);
 vec3 wet=mix(scatter,lit,transmission);
 wet+=ray*(1.-exp2(-d*.071))*(animal?.21:1.);
 // Blue bounce in the shadow of the reef, pale green in the shallows.
 float lane=step(5.2,g)*(1.-step(5.22,g));
 wet*=mix(vec3(1.),vec3(.633,.838,1.04),lane);
 wet+=vec3(.0,.019,.057)*lane;
 wet=mix(wet,vec3(wet.r*.885,wet.g*.939,wet.b*1.102+.029),animal||coral?0.:.79);
 wet=(wet-.24)*1.065+.24;
 wet=wet/(1.+max(wet-.871,vec3(0.))*.628);
 if(g>5.2&&g<5.22)wet*=sandShadow();
 // Keep the lit hoop and centre mark as readable as the gold anchors.
 if((g>=6.8&&g<7.)||abs(g+.45)<.001)wet=mix(wet,c,.69);
 return wet;
}
// The underside of the moving skin. The reflected reef dominates at a
// glancing angle, with a compressed window of blue sky near the normal.
vec3 underSurface(vec3 dir,vec3 p,float d,vec3 N,float ridge,vec2 fine){
 float t=flow.y;
 // Wide swells and a shorter cross sea. Warp the specular lobe in two
 // axes to keep the reflected surface from reading as straight stripes.
 vec2 q=p.xz*vec2(.053,.027);
 float lod=clamp(log2(.71+d*.051),0.,3.);
 float swell=textureLod(vapour,vec3(q,.009*t),lod).r-.5;
 float fold=textureLod(vapour,vec3(q.yx*.87+.21*swell,.146+.035*t),lod).r-.5;
 vec2 current=vec2(swell,.85*fold)+.16*vec2(sin(p.x*.92-.22*p.z+t),sin(p.x*.35+.459*p.z+.7*t));
 vec3 normal=normalize(N-vec3(fine.x*.71+current.x,0.,fine.y*.963+current.y));
 float incidence=dot(dir,normal);
 float window=smoothstep(.451,.675,incidence+.143*swell);
 float near=1.-smoothstep(21.,62.,d);
 vec3 r=reflect(dir,normal);
 vec2 ref=p.xz+r.xz*(5.2/max(.31,-r.y));
 float echo=textureLod(vapour,vec3(.037*ref,.013*t),1.81).r;
 float blue=smoothstep(.18,.84,echo+.29*swell+.19*fold);
 float sky=clamp(.713+.317*fold+.529*fine.y,0.,1.);
 vec3 wall=mix(vec3(.013,.093,.169),vec3(.073,.424,.591),blue);
 vec3 up=mix(wall,vec3(.191,.593,.744)+vec3(.519,.39,.24)*sky,window);
 // Beyond the critical angle the sky contracts into bright, broken arcs.
 float rim=1.-smoothstep(.024,.126,abs(incidence-.592));
 float streak=1.-smoothstep(.023,.119,abs(incidence+.143*ridge-.382));
 float light=pow(max(0.,dot(-r,solar)),18.);
 up+=vec3(.715,.863,.946)*(.45*rim+.49*light+.143*streak+.106*ridge);
 up*=.55+.45*climate.x;
 float shafts=lightCurtain(dir,d);
 vec3 result=mix(ocean(dir),up,.95*near)+vec3(.29,.489,.545)*shafts;
 result*=1.-.185*trench();
 return result;
}
`
