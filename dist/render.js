'use strict'
import { uiState } from './failsafe.js'
import { bakeMaterials } from './materials.js'
import { makeVapour, volumeShader } from './volumes.js'
import { createMirror, reflectScene } from './reflections.js'
import { submergedShader } from './subsea.js'
import { boreVertex, waterShader } from './water.js'
import { frontierSurface } from './frontier.js'
import { tumbleContact } from './impacts.js'
import {
  acceleration,
  boulder,
  height,
  mod,
  runState,
  section,
  signs,
  skyState,
  speedAt,
  startD,
  startSpeed
} from './route.js'
import { bindWash, seaGlass, shieldGlass } from './dynamics.js'
import { posture, runner } from './rider.js'
import { beams } from './traffic.js'
import { stageAt } from './stages.js'
import { reel, rewindPower } from './rewind.js'
import { exhaustLight } from './coastBoost.js'
import { railHeat } from './derailment.js'
export const canvas = document.getElementById('game'),
  gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' })
if (!gl) {
  document.getElementById('msg').textContent = 'Wildshift needs WebGL 2. Enable graphics acceleration to play.'
  throw Error('WebGL2 unavailable')
}
export const { PI, sin, cos, abs, sqrt, max, min, floor, atan2, pow, exp } = Math,
  TAU = 2 * PI,
  half = PI / 2,
  clamp = (v, a = 0, b = 1) => min(b, max(a, v)),
  mix = (a, b, t) => a + (b - a) * t,
  ease = t => t * t * (3 - 2 * t),
  step = (a, b, x) => ease(clamp((x - a) / (b - a))),
  damp = (a, b, k, dt) => mix(a, b, 1 - exp(-k * dt))
export function rnd() {
  seed = (Math.imul(seed, 1664525) + 1013904223) | 0
  return (seed >>> 0) / 4294967296
}
export function pick(a) {
  return a[floor(a.length * rnd())]
}
export const rgb = c => [(c >>> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255]
export function fade(a, b, t) {
  let v = 1 - t
  return (
    (((a >> 16) * v + (b >> 16) * t) << 16) +
    ((((a >> 8) & 255) * v + ((b >> 8) & 255) * t) << 8) +
    floor((a & 255) * v + (b & 255) * t)
  )
}
export const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in vec4 r0;
layout(location=3) in vec4 r1;
layout(location=4) in vec4 r2;
layout(location=5) in vec4 col;
layout(location=6) in vec3 parentPos;
layout(location=7) in vec3 parentNorm;
layout(location=8) in float collapse;
layout(location=9) in float hiddenFraction;
layout(location=10) in vec2 profile;
flat out float masked;
uniform float mirrorLevel;
uniform vec3 view,eye; // camera pitch, vertical FOV scale, aspect
uniform vec3 screen,flow,curve;
uniform highp int pass;
out vec3 world,normal,sm,local,modelRay,airLine;
uniform vec3 solar,lightSide,lightUp,gridOffset;
out vec4 color;
out float localY;
${boreVertex}
// STUDIO_COORDINATES
// The centreline is surveyed in metres at each station. Its amplitude
// depends on the station's design speed, never on the player or a boost.
// The same sampler supplies the eye and the visibility bounds in JS.
uniform vec3 heading; // centreline easting, cosine and sine of the tangent
uniform vec3 design; // speed at origin, twice acceleration, design speed for turns
vec3 roadFrame(float z){
 float s=curve.z-z;
 float v=sqrt(max(1.,design.x*design.x-design.y*z));
 // Integrate the same station profile as roadStation(). On the long
 // bends evaluate the local difference directly to retain precision.
 vec2 extra=max(vec2(0.),vec2(v,design.x)-design.z);
 float offset=min(v,design.x)>design.z?-z*(2.*design.z)/(v+design.x):
              -z-dot(extra,vec2(extra.x,-extra.y))/design.y;
 vec2 phase=curve.xy+offset*vec2(.022,.041);
 float a=clamp((s-35.)/75.,0.,1.),b=clamp((v-56.)/74.,0.,1.);
 float start=.79+.21*a*a*(3.-2.*a),end=1.-.52*b*b*(3.-2.*b);
 float f=dot(sin(phase),vec2(9.7,3.51));
 float change=.0168*a*(1.-a)-(1.56/74.)*design.y*b*(1.-b)/v;
 float k=start*end;
 float slope=k*min(1.,design.z/v)*dot(cos(phase),vec2(.2134,.14391))+change*f;
 return vec3(-k*f,normalize(vec2(1.,slope)));
}
vec3 sunView(vec3 p){
 p.z+=13.;
 return (vec3(dot(p,lightSide),dot(p,lightUp),-dot(p,solar)*.24)+gridOffset)/23.;
}
void main(){
 // Geomorph before bending the road and before the shadow pass.
 local=mix(pos,parentPos,collapse);
 vec3 normal0=mix(norm,parentNorm,collapse);
 // Reuse one rounded prism for every corner radius, and one tube per
 // side count. Adjust the normals before applying the instance scale.
 if(profile.x>0.){
  vec2 corner=sign(pos.xy)*.5;
  local.xy=corner+(pos.xy-corner)*(4.*profile);
  normal0.xy*=profile.yx;
 }else if(profile.x<0.){
  if(pos.y>0.)local.xz*=profile.y;
  normal0.y+=(1.-profile.y)*dot(normal0.xz,pos.xz);
 }
 vec4 v=vec4(local,1.);
 world=vec3(dot(v,r0),dot(v,r1),dot(v,r2));
 vec3 a=vec3(r0.x,r1.x,r2.x),b=vec3(r0.y,r1.y,r2.y),c=vec3(r0.z,r1.z,r2.z);
 vec3 N=a*normal0.x/dot(a,a)+b*normal0.y/dot(b,b)+c*normal0.z/dot(c,c);
 normal=dot(N,N)>.0000000001?normalize(N):vec3(0.,1.,0.);
#ifdef STUDIO
 studyCoordinates();
 vec3 samplePoint=coursePoint;
 vec3 upright=normalize(b)/studioFit.x;
#else
 vec3 samplePoint=world;
 vec3 upright=vec3(0.,1.,0.);
#endif
 color=col; localY=local.y; masked=hiddenFraction;
 if(col.a>1.46&&col.a<1.8)localY=floor(r0.w*2.)+.37*floor(r2.w-flow.x+.5);
 if(col.a>2.201&&col.a<2.205){
  float x=world.x,u=pos.y;
  world=turnOver(x,u);
  vec3 dx=turnOver(x+.014,u)-world,du=turnOver(x,u+.002)-world;
  vec3 face=cross(du,dx);
  normal=dot(face,face)>1.e-13?normalize(face):vec3(0.,1.,0.);
  local.yz=vec2(.829+.31*sin(6.283*u),.557+.21*cos(6.283*u));
 }else if(col.a>2.15&&col.a<2.24&&pos.y>0.){
  float x=samplePoint.x,z=samplePoint.z-flow.x,t=flow.y;
  if(col.a>2.195&&col.a<2.205){
   vec2 P=samplePoint.xz;
   vec3 wave=breakingWater(P);
   float dx=breakingWater(P+vec2(.057,0.)).x-wave.x;
   float dz=breakingWater(P+vec2(0.,.057)).x-wave.x;
   normal=normalize(vec3(-dx,.057,-dz));
   local.yz=wave.yz;
   float ripple=.049*sin(.89*x+z*.71+t*2.44)+.029*sin(1.44*x-z*1.22+t*3.54)+.014*cos(x*3.03+z*2.19+t*5.33);
   float level=wave.x+(1.-smoothstep(0.,7.,boreBounds.x-P.y))*ripple;
   float outlet=boreBounds.y+P.y;
   if(outlet<36.&&x>5.){
    float tide=-.094+.05*sin(.59*z+1.44*t+1.58*(x-11.88))+.013*cos(z*1.9-t);
    level=mix(level,mix(tide,-.1055,smoothstep(24.91,25.715,x)),smoothstep(5.,10.905,x)*(1.-smoothstep(0.,36.,outlet)));
   }
   world+=upright*level;
  }else if(col.a>2.168&&col.a<2.17){
   world+=upright*breakingWater(samplePoint.xz).x;
  }else if(col.a>2.17&&col.a<2.19){
   world+=upright*(.05*sin(.59*z+1.44*t+1.58*(x-11.88))+.013*cos(z*1.9-t));
  }else world+=upright*(.049*sin(.89*x+z*.71+t*2.44)+.029*sin(1.44*x-z*1.22+t*3.54)+.014*cos(x*3.03+z*2.19+t*5.33));
 }
 if(pass==2){gl_Position=vec4(world.xy*screen.xy,-world.z*.002,1.);return;}
 // Keep course coordinates for materials and contacts. All passes see
 // the same physical positions relative to the current floating origin.
 vec3 point=world;
 vec3 camera=eye;
 bool bank=col.a>1.23&&col.a<1.45;
 bool angular=col.a< -1.38||(bank&&col.a>1.35);
#ifndef STUDIO
 camera.xz=mat2(heading.y,-heading.z,heading.z,heading.y)*eye.xz;
 if(angular){
  // The sky dome, sun, stars, aurora and far cloud shells have angles,
  // not locations a lane change or a jump could bring us closer to.
  camera=vec3(0.);
 }else if(bank){
  // Translate the whole cloud from its fixed station as one rigid body.
  // Only the observer changes the path through the density field.
  point.x+=roadFrame(r2.w).x-heading.x;
 }else{
  float x=abs(world.x);
  point.x-=heading.x;
  if(x<64.){
   vec3 r=roadFrame(world.z);
   // Follow the curved line in the corridor and leave the far mountain
   // ranges in geographic space. A smooth shoulder keeps seams closed.
   point.x+=r.x*(1.-smoothstep(20.,64.,x));
   float shoulder=1.-smoothstep(10.,32.,x);
   vec2 lateral=mix(vec2(1.,0.),r.yz,shoulder);
   point.xz+=world.x*vec2(lateral.x-1.,-lateral.y);
   normal.xz=mat2(lateral.x,-lateral.y,lateral.y,lateral.x)*normal.xz;
  }
 }
#endif
 vec3 sp=sunView(point);
 sm=sp*.5+.5;
 if(pass==1){gl_Position=vec4(sp,1.);return;}
 airLine=point-camera;
 modelRay=vec3(0.);
 if(bank||(col.a>8.42&&col.a<8.48)){
#ifdef STUDIO
  vec3 path=world-eye;
#else
  vec3 path=bank?airLine:world-eye;
#endif
  modelRay=vec3(dot(a,path)/dot(a,a),dot(b,path)/dot(b,b),dot(c,path)/dot(c,c));
 }
 vec3 p=airLine;
#ifndef STUDIO
 p.xz=mat2(heading.y,heading.z,-heading.z,heading.y)*p.xz;
#endif
 if(pass==3)p.y=2.*mirrorLevel-world.y-eye.y;
 float f=cos(view.x),s=sin(view.x);
 float d=-p.z*f-p.y*s;
 vec2 xy=vec2(p.x,p.y*f-p.z*s);
 float k=screen.z;
 xy=mat2(cos(k),sin(k),-sin(k),cos(k))*xy;
 gl_Position=vec4(xy*view.y/vec2(view.z,1.),d*1.0006-.24007,d);
 // Put the angular clouds beyond all terrain but in front of the stars.
 if(bank&&angular)gl_Position.z=gl_Position.w*.999903;
 // The globe occludes stars. Both lie behind the distant cloud bank.
 if(col.a< -1.38)gl_Position.z=gl_Position.w*(col.a< -2.5?.999947:col.a< -1.5?.99998:col.a< -1.44?.999924:.999931);
}`
const fragment = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 world,normal,sm,local,modelRay,airLine;
uniform vec3 airOrigin,bulbRay[10],disc;
in vec4 color;
in float localY;
#ifdef STUDIO
in vec3 coursePoint,courseNormal,courseLook;
#endif
flat in float masked;
out vec4 res;
uniform vec3 sky,haze,eye,sunlight,flow,riderContact,contactPoint,solar,climate,hemi,groundLight,locals;
uniform vec3 region,airData,frontBeam,backBeam,storm,cloudDeck;
uniform highp int pass;
uniform float shadowStep,immersed,fieldTime,approachLight,aurora;
uniform vec3 laneVisibility;
uniform vec3 backspin;
uniform vec3 leftPipe,rightPipe;
uniform float pipePower;
uniform sampler2DShadow shadowMap;
uniform sampler2D surfaceMap;
uniform float hasMaterial;
float sq(float a){return a*a;}
float hash(vec3 p){
 p=fract(p*vec3(.1031,.103,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float noise(vec3 p){
 vec3 f=fract(p),i=floor(p); f=f*f*(3.-2.*f);
 vec2 h=vec2(1.,0.);
 vec4 a=mix(vec4(hash(i),hash(i+h.yxy),hash(i+h.yyx),hash(i+h.yxx)),
            vec4(hash(i+h.xyy),hash(i+h.xxy),hash(i+h.xyx),hash(i+1.)),f.x);
 return mix(mix(a.x,a.y,f.y),mix(a.z,a.w,f.y),f.z);
}
float spill(vec3 light){
 if(light.z==0.)return 0.;
 vec3 delta=world-vec3(light.x,.83,light.y);
 float reach=smoothstep(-.25,1.28,delta.z)*(1.-smoothstep(2.,13.,delta.z));
 float width=.69+.31*max(0.,delta.z);
 vec2 v=vec2(abs(delta.x)-.78,delta.y+.132*delta.z)/width;
 return light.z*reach*exp(-dot(v,v)*1.6);
}
// Only adjust light loss on the approaching subject. The path and
// silhouette stay in world space and attenuation is always monotonic.
float approachDepth(float d){
 float u=max(0.,d-26.);
 return d-.824*approachLight*u*u/(u+17.);
}
float hazeAmount(float d){
 // Humid coastal air scatters noticeably before the far clipping distance.
 float coast=1.-max(region.x,region.y);
 float air=1.-exp2(-max(0.,d-6.)*(.0062+.0012*coast+.011*climate.y));
 return min(.995,mix(air,1.,smoothstep(49.,152.-climate.y*39.,d)));
}
vec3 atmosphere(vec3 dir){
 float up=max(0.,dir.y+.016);
 vec3 zenith=sky*vec3(.69,.834,.98);
 vec3 c=mix(haze,mix(sky,zenith,smoothstep(0.,1.,up)),1.-exp(-up*5.7));
 c=mix(c,sky,smoothstep(.13,1.,-dir.y)*.58);
 float sun=max(0.,dot(dir,solar));
 c+=sunlight*cloudDeck.z*(.18*pow(sun,7.)+.37*pow(sun,83.)+.42*pow(sun,460.));
 return c;
}
${submergedShader}
// Work in radii of the visible globe, whose elevation is lower than
// the broad daylight key. The ray, limb and vapour stay in sky space.
vec3 discGlow(vec3 ray){
 vec3 r=ray*max(0.,dot(ray,disc))-disc;
 float q=dot(r,r);
 vec3 tint=mix(vec3(.46,.68,.96),sunlight,climate.x);
 return tint*cloudDeck.z*(.31/(.69+q)+.076/(1.+q*.062));
}
vec3 discSurface(vec3 ray,vec3 body){
 // Intersect the sight line with the near face of the closed sphere.
 // Both sides use the same depth band, irrespective of triangle order.
 vec3 p=ray*dot(ray,disc)-disc;
 float face=sqrt(max(0.,1.-dot(p,p)));
 vec3 sun=body*mix(vec3(1.,.94,.864),vec3(1.056,1.055,1.043),mix(face,sqrt(face),.42));
 float dawn=smoothstep(.18,.74,climate.x);
 if(dawn>=1.)return sun;
 vec3 east=normalize(vec3(-disc.z,0.,disc.x)),up=normalize(cross(east,disc));
 vec3 stone=vec3(dot(p,east),dot(p,up),face);
 // Fixed basalt basins on the near hemisphere. Rough their shorelines
 // with the same 3D field used for vapour, sampled in rock coordinates.
 float basin=texture(vapour,stone*.473+vec3(.37,.217,.81),-.81).r-.5;
 float rock=texture(vapour,stone*1.54,-.96).r-.5;
 float dust=texture(vapour,stone*3.46,-.94).r-.5;
 vec2 x=stone.xy;
 vec2 a=(x+vec2(.43,-.23))*vec2(2.43,2.38);
 vec2 b=(x-vec2(.17,.39))*vec2(4.16,3.91);
 vec2 d=(x-vec2(.451,.097))*vec2(3.98,4.62);
 vec2 e=(x+vec2(.23,.19))*vec2(3.6,4.9);
 float sea=min(min(dot(a,a),dot(e,e)),min(dot(b,b),dot(d,d)));
 float basalt=1.-smoothstep(.36,1.36,sea+basin*3.12+rock*2.45);
 float light=clamp(.81*face+.32*x.y-.41*x.x+.264,0.,1.);
 vec3 regolith=vec3(1.064,1.044,1.008)-basalt*vec3(.176,.144,.115);
 regolith+=.19*basin+.37*rock+.335*dust;
 vec3 moon=mix(.89*haze,body*regolith,.45+.55*sqrt(light));
 return mix(moon,sun,dawn);
}

// The overhead cloud base extends ahead of the rain shaft. Its leading
// edge advances up the sky as the rider enters. Ray is in world space, so
// neither the cloud texture nor the wind rotates on bends.
vec3 overcast(vec3 air,vec3 ray){
 float distant=mix(cloudDeck.y,cloudDeck.x,smoothstep(-.73,.73,-ray.z));
 float extent=(1.-smoothstep(.012,.473,ray.y))*abs(ray.z);
 float cover=mix(storm.x,distant,extent);
 if(cover<.001||ray.y<-.113)return air;
 float h=max(0.,ray.y);
 vec3 column=ray*(.306/(h+.171))+vec3(.028,.392,.063)+vec3(-.00284,.00073,.00082)*flow.y;
 float shelf=textureLod(vapour,column,2.29).r;
 float billow=textureLod(vapour,column*2.51,1.65).r;
 float ragged=textureLod(vapour,column*5.03+vec3(.096,.173,0.),.89).r;
 float depth=smoothstep(.312,.711,.662*shelf+.247*billow+.091*ragged);
 float overhang=smoothstep(-.049,.153,ray.y+.059*(billow-.5));
 float sun=max(0.,dot(ray,solar));
 float seam=smoothstep(.14,.53,depth)*(1.-smoothstep(.46,.78,depth));
 vec3 light=.759*hemi+.145*haze+.159*sunlight*pow(sun,4.);
 vec3 base=mix(light,.673*sky,.201+.799*depth);
 base+=hemi*(.071*seam+.09*(ragged-.5));
 float sheet=max(0.,dot(ray,vec3(sign(storm.y)*.42,.327,-.846)));
 base+=vec3(.215,.274,.327)*abs(storm.y)*pow(sheet,6.)*(.316+.684*depth);
 base=mix(haze,base,overhang)+discGlow(ray)*(.94-.87*depth);
 float density=smoothstep(.128,.923,cover+(depth-.5)*.263);
 return mix(air,base,density*smoothstep(-.113,-.019,ray.y));
}
vec3 aerial(vec3 c,vec3 dir,float d){
 float day=climate.x;
 float sun=max(0.,dot(dir,solar));
 // The floodlights face the track. Soft, depth-tested spill catches
 // the spray and rain without painting halos over passing vehicles.
 if(locals.y>32.&&locals.x>.01&&dir.z<-.08&&dir.y>-.036){
  for(int j=0;j<4;j++){
   vec3 point=bulbRay[j];
   float along=dot(point,dir);
   vec3 delta=point-dir*along;
   float glow=smoothstep(3.,12.,along)*(1.-smoothstep(50.,80.,along));
   c+=vec3(.43,.746,1.)*(.39+.21*climate.y)*locals.x*glow*smoothstep(-.8,.49,d-along)*exp(-dot(delta,delta)*.296);
  }
 }
 if(region.x+region.y+region.z<.001)return c;
 // Single scattering around the actual lights along the pier.
 if(locals.x>.14&&locals.y<14.&&dir.z<-.11){
  for(int j=0;j<10;j++){
   vec3 point=bulbRay[j];
   float along=dot(point,dir);
   vec3 delta=point-dir*along;
   float glow=smoothstep(0.,2.,along)*(1.-smoothstep(37.,48.,along));
   c+=vec3(1.,.522,.102)*.29*locals.x*glow*smoothstep(-.46,.52,d-along)*exp(-dot(delta,delta)*.77);
  }
 }
 float mist=0.;
 if(region.x>.002 && abs(airData.x)<44.){
  // Follow the same world-space ray through the fog, including on a
  // turn. The atmospheric layer and visible banks share one camera origin.
  vec3 line=normalize(airLine);
  float y=eye.y+airData.x;
  float crossing=clamp(-y*line.y/(.00032+line.y*line.y),0.,min(94.,length(airLine)));
  vec3 w=vec3(airOrigin.x,y,airOrigin.y)+line*crossing;
  vec3 cell=w*.094;
  float drift=textureLod(vapour,cell*.168,1.79).r;
  float fine=textureLod(vapour,cell*.536,2.11).r;
  float depth=abs(w.y+(drift-.5)*13.+(fine-.5)*3.);
  float edge=1.-smoothstep(17.,44.,abs(airData.x));
  float density=(1.-smoothstep(1.,15.,depth))*(.41+.52*drift+.22*fine);
  float inside=(1.-smoothstep(1.,12.,abs(y)))*(.035+.075*fine);
  mist+=region.x*edge*(inside+(.424*smoothstep(5.,69.,d)+.093*smoothstep(2.,22.,d))*density);
 }
 if(region.y>.01||airData.y>.01){
  // Thin spindrift and salt spray hug the terrain. The wind sweeps these
  // eddies sideways instead of pinning them to the camera.
  float layer=region.y*.229+airData.y*.39;
  float path=min(62.,d*.78);
  vec3 p=vec3(airOrigin.x,eye.y,airOrigin.y)+dir*path;
  // Noise lives in geographic space. Only the local depth of this
  // sample contributes to the ground plane relative to the rider.
  float alt=p.y+(p.z-airOrigin.y+eye.z)*storm.z;
  float breeze=.6;
  if(climate.z>.35)breeze=noise(vec3(p.x-flow.y*1.14,alt*4.,p.z)*.055);
  mist+=layer*(.37+breeze)*smoothstep(4.,55.,d)*(1.-smoothstep(.1,10.,abs(alt-.7)));
 }
 vec3 milk=mix(hemi,sunlight,.37+.18*sun)*(.63+.34*day)+.054*haze;
 milk+=sunlight*(.04+.24*pow(sun,10.))*(.32+.68*day);
 return mix(c,milk,clamp(mist,0.,.83));
}
// The 3D curtain and its reflection share one folded lower hem. Uneven
// bands of rays climb from the turquoise fringe into a violet afterglow.
vec3 polarGlow(float q,float h){
 float t=flow.y;
 float roll=sin(19.*q+.161*t),fold=cos(38.*q-.18*t);
 float x=q+.009*roll+.006*fold+h*(.016*roll-.012*fold);
 float base=.053+.022*roll+.018*fold;
 float rise=max(0.,h-base);
 float fine=sin(544.*x+2.44*h-.319*t);
 float silk=.693+.094*roll+.096*fold+.092*sin(112.*x+.23*t)+.115*sin(238.*x-.32*t)+.068*fine;
 float hem=1.-smoothstep(.016,.114,abs(rise-.104-.058*fold));
 float veil=smoothstep(0.,.057,rise)*pow(1.-h,2.23)*(1.-smoothstep(.69,.95,abs(q)));
 vec3 light=mix(vec3(.056,.691,.492),vec3(.439,.237,.851),smoothstep(.103,.614,h));
 light+=vec3(.135,.283,.197)*hem;
 return light*silk*veil*aurora;
}

${volumeShader}
${waterShader}
void main(){
 vec3 c=color.rgb;
 bool aura=color.a>26.;
 bool animal=color.a>11.&&!aura;
 float g=aura?color.a-32.:animal?color.a-16.:color.a;
 // Masks 0–1 are ordinary opacity loss. The lane pass uses 2–3
 // so it can share every mesh and material with the scenery.
 bool laneActor=masked>1.5;
 float opacity=(laneActor?3.:1.)-masked;
 float arc=0.;
 if(masked>3.5&&masked<9.5){
  // The Aura parts a narrow path through a long vehicle. Advance a
  // fractured edge over the actual metal, leaving the rider in view.
  // One pair of mask units per lane, without an extra uniform or pass.
  float lane=floor((masked-4.)*.5),age=masked-4.-2.*lane;
  vec3 q=world-vec3((lane-1.)*2.85,1.23,0.);
  vec3 chip=vec3(q.xy*6.,q.z*.59-age*7.);
  float cut=length(vec2(q.x,q.y*.84-.29*q.z))-.5-2.64*age
            +.046*max(-q.z,0.)+.175*(noise(chip)-.5);
  arc=1.-smoothstep(.024,.24,abs(cut));
  opacity=smoothstep(-.13,.041,cut)*(1.-smoothstep(.66,1.,age));
 }
 if(pass==2){
   if(g< -3.){
    // Enamel, chamfer and recessed walls of the title share one solid mesh.
    vec3 n=normalize(normal);
    float face=smoothstep(.78,.96,n.z),h=clamp(local.y/60.+.5,0.,1.);
    float glint=max(0.,1.-abs(local.x-.46*local.y+318.-mod(flow.y*252.,1600.))/58.);
    vec3 edge=c*(.39+.28*n.z+.38*n.y-.14*n.x)+vec3(.18*max(0.,n.y));
    vec3 enamel=mix(c*vec3(.9,.81,.78),c*1.04+vec3(.04),h);
    res=vec4(mix(edge,enamel,face)+glint*glint*.18,1.);return;
   }
   // In the pickup models g is a material number, not a gradient.
   // Give the raised faces and rims a fixed light from the upper left.
   if(g>1.){
    vec3 n=normalize(normal);
    float bevel=.72+.29*n.z+.19*n.y-.085*n.x;
    res=vec4(c*bevel+vec3(.083*max(0.,n.y)),1.);return;
   }
   float f=clamp(localY+.5,0.,1.);
   c*=1.+g*(f-.45);if(g>.24)c.r+=.26*(1.-f);
   res=vec4(c,1.);return;
 }
#ifdef STUDIO
 vec3 dir=world-eye;
#else
 vec3 dir=airLine;
#endif
 float dist=length(dir);
 dir/=max(.001,dist);
 if(masked>9.5){
  // A single cool glass finish across the whole pacer, including
  // footwear and mount. Preserve depth against passing obstacles.
  vec3 face=normalize(normal);
  float edge=1.-abs(dot(dir,face));
  float luma=dot(c,vec3(.228,.672,.1));
  float light=clamp(.234+.328*face.y+.418*luma+.184*dot(face,solar),0.,1.);
  vec3 tint=mix(vec3(.109,.332,.552),vec3(.187,.946,.891),light);
  tint+=vec3(.644,.588,.511)*edge*edge;
  res=vec4(tint,(11.-masked)*(.632+.439*edge));return;
 }
 if(color.a>54.){
  float rim=1.-abs(dot(normalize(normal),dir));
  float light=.12+.25*clamp(normal.y,0.,1.)+.71*rim*rim;
  vec3 streak=mix(vec3(.04,.92,.92),vec3(1.,.42,.074),step(75.,color.a));
  res=vec4(streak+light*vec3(.62,.78,.82),opacity*(.46+light));return;
 }
 if(immersed>.0&&g< -1.38){
  res=vec4(mix(atmosphere(dir),ocean(dir),immersed),opacity);return;
 }
 if(g< -2.5){
  vec3 base=upperSky(dir);
  float q=atan(local.x,-local.z)/1.28;
  float foot=8.+5.1*sin(4.*q+.57)+6.*cos(7.*q)+4.5*sin(1.86*q);
  float h=clamp((local.y-foot)/34.,0.,1.);
  vec3 glow=polarGlow(q,h);
  res=vec4(aerial(overcast(base+glow,dir),dir,dist),1.);return;
 }
 if(g< -1.5){res=vec4(aerial(overcast(upperSky(dir),dir),dir,dist),1.);return;}
 if(g< -1.38){
  // Keep the disc, stars and aurora behind exactly the same stratus.
  vec3 source=g< -1.44?discSurface(dir,c):c;
  vec3 body=cirrus(dir,mix(atmosphere(dir),source,cloudDeck.z));
  res=vec4(aerial(overcast(body,dir),dir,dist),1.);return;
 }
 if(g>1.23&&g<1.45){res=cloudVolume(dir,dist,opacity,c);return;}
 vec3 n=normalize(normal);
 if(g>8.01&&g<8.16){
  float facing=abs(dot(n,dir));
  vec3 highlight=vec3(.948,1.,.984);
  if(g<8.09){
   float streak=pow(.5+.5*cos(6.8*local.z-fieldTime*9.),3.);
   float shine=(1.-facing)*.28+.39*streak;
   res=vec4(mix(c,highlight,shine),opacity);return;
  }
  float rim=1.-smoothstep(.046,.45,abs(n.z));
  float stripe=smoothstep(.32,.47,abs(local.x))+smoothstep(.29,.46,abs(local.y));
  float glint=pow(.5+.5*sin(local.x*2.63-local.y*3.71+fieldTime*2.78),6.);
  vec3 film=mix(c,vec3(.569,.369,1.),.718*(1.-facing));
  film=mix(film,highlight,.675*rim+.311*glint);
  res=vec4(film,opacity*min(.94,.118+rim*.63+stripe*.156+.162*glint));return;
 }
 if(g>8.17&&g<8.24){
  // A lobed, closed gas volume. Advect density along its local axis so
  // a turn, jump or camera change cannot move a flame off its outlet.
  float face=dot(n,-dir);
  if(face<=0.){res=vec4(0.);return;}
  float d=clamp(local.y,0.,1.);
  vec3 field=local*vec3(.37,.55,.37);
  float eddy=textureLod(vapour,field-vec3(0.,fieldTime*2.46,0.),.86).r;
  float depth=d+(eddy-.5)*.49*d;
  float body=smoothstep(.01,.44,face+.087);
  float base=1.-smoothstep(.0,.37,depth);
  vec3 flame=mix(vec3(1.,.954,.591),c,smoothstep(.18,.66,depth));
  flame=mix(flame,vec3(1.,.242,.031),smoothstep(.48,.92,depth));
  flame=mix(flame,vec3(.293,.636,1.),base*.94);
  if(g<8.2)flame=mix(c,vec3(.972,1.,1.),smoothstep(.09,.87,depth));
  res=vec4(flame,opacity*body*(1.-smoothstep(.51,1.04,depth)));return;
 }
 // Soft, air-filled snow crushed against the glass. Sample in the
 // clump's own volume so the grains turn and slide with the slush.
 if(g>8.346&&g<8.359){
  float face=dot(n,-dir);
  if(face<=0.){res=vec4(0.);return;}
  float clump=textureLod(vapour,local*1.64,.34).r-.5;
  float dust=textureLod(vapour,local*4.7+clump,.12).r-.5;
  float crust=smoothstep(.02,.63,face+clump*1.81+dust);
  float scatter=.79+.186*clamp(.48+.56*n.y+clump,0.,1.)+.328*dust;
  vec3 flake=c*scatter+vec3(.067,.091,.119);
  flake*=mix(vec3(.758,.806,.891),vec3(1.),smoothstep(.0,.79,climate.x));
  res=vec4(flake,opacity*crust);return;
 }
 if(g>8.365&&g<8.41){
  float face=dot(n,-dir);
  if(face<0.){res=vec4(0.);return;}
  float rim=1.-smoothstep(.11,.86,face);
  vec3 r=reflect(dir,n);
  float glint=pow(max(0.,dot(r,solar)),8.);
  float upper=smoothstep(.04,.8,n.y);
  vec3 shell=mix(vec3(.046,.352,.458),c,.21+.78*upper);
  shell+=vec3(.88,.94,1.)*(glint+.43*rim*upper);
  res=vec4(shell,opacity*min(1.,.11+rim*.78+glint+.06*upper));return;
 }
 if(g>8.42&&g<8.48){res=releaseVolume(dir,opacity,c,g>8.45);return;}
 if(g>2.164&&g<2.17){
  // Keep the froth in the water's frame as the bow travels through it.
  float lod=.54+2.9*smoothstep(8.,54.,dist);
  vec3 eddy=vec3(world.x*.473,(world.z-flow.x)*.276,flow.y*.341);
  float churn=textureLod(vapour,eddy,lod).r;
  float bubbles=textureLod(vapour,eddy*7.74+churn*.211,lod+.12).r;
  float crest=smoothstep(.311,.461,local.y);
  float lace=smoothstep(.358,.681,.494*churn+.506*bubbles+.094*crest);
  float age=1.-smoothstep(1.81,7.1,-local.z+1.526*(churn-.47));
  float veil=smoothstep(.32,.401,local.y+.114*(bubbles-.47))*age*lace;
  vec3 foam=mix(vec3(.137,.501,.562),c,.54*crest+.46*lace)*(.693+.198*climate.x+.398*bubbles);
  res=vec4(foam,opacity*veil);return;
 }
 if(g>8.241&&g<8.249){
  // Clear tensioned film. Follow the camber and filter the crossed
  // reinforcing fibres away once they project below a pixel.
  vec2 fibres=(local.xy*mat2(1.,1.,1.,-1.))*4.63;
  vec2 threads=1.-smoothstep(vec2(.0),vec2(.04),abs(fract(fibres)-.5));
  threads*=1.-smoothstep(vec2(.049),vec2(.33),fwidth(fibres));
  float rim=pow(1.-abs(dot(dir,n)),3.);
  float sheen=.5+.5*sin(6.4*local.x+local.y*3.11+6.*n.x);
  float glint=.187*sheen+rim*.6+.28*max(threads.x,threads.y);
  res=vec4(mix(c,vec3(.955,.976,1.),glint),opacity*(.476+glint));return;
 }
 if(g>8.26&&g<8.28){
  // Thin sheets of whitewater tear into spray at their upper edge.
  // Density travels with the expanding mesh, independent of the camera.
  float y=max(0.,local.y);
  vec3 eddy=local*vec3(2.231,1.136,2.231)-vec3(0.,fieldTime*.847,0.);
  float curl=textureLod(vapour,eddy,.96).r;
  float flecks=textureLod(vapour,eddy*3.517+curl*.23,.21).r;
  float field=.56*curl+.44*flecks;
  float veil=(1.-smoothstep(.024,.92,y+(field-.49)*1.319))*.83;
  vec3 foam=c*(.569+.291*climate.x+.464*field);
  res=vec4(foam,opacity*veil*smoothstep(.226,.63,field+.103*(1.-y)));return;
 }
 if(g>8.25&&g<8.5){
  float rim=dot(n,-dir);
  if(rim<=0.){res=vec4(0.);return;}
   float eddy=textureLod(vapour,vec3(world.x*2.,world.z-flow.x,world.y*2.-flow.y),1.).r;
   float mist=rim*rim*(g<8.315?.39+.92*smoothstep(.27,.69,eddy):.47+eddy*.61);
  res=vec4(c*mix(vec3(.8,.883,.96),vec3(1.),climate.x),opacity*mist);return;
 }
 if(g>8.5){
  float facing=dot(n,-dir);
  if(facing<0.){res=vec4(0.);return;}
  float v=2.*local.y;
  float t=fieldTime;
  float line=v+.19*sin(local.x*6.+fieldTime*2.35)+.109*local.z;
  float curve=abs(fract(line*1.86-t*.48)-.5);
  float sweep=1.-smoothstep(.0,.025,curve);
  float rim=pow(1.-facing,2.2);
  float sheen=.52+.48*sin(local.y*13.+local.x*4.+t*3.17);
  vec3 tint=mix(vec3(.22,.52,1.),vec3(.022,.97,.91),c.b);
  vec3 shine=mix(tint,vec3(.835,1.,1.),min(1.,rim+.23*sheen+c.g*.56));
  float alpha=.027+rim*1.55+sweep*(.084+.77*rim)+.045*sheen+c.g*.193;
  // The shield material carries the jet ski blend above its base value.
  float ski=clamp(g-8.55,0.,1.);
  float visibility=1.-ski*smoothstep(.2,.94,v);
  res=vec4(shine,c.r*min(.98,alpha)*visibility);return;
 }
#ifdef STUDIO
 vec3 p=coursePoint+vec3(0.,flow.z,-flow.x);
 vec3 axis=courseNormal;
 vec3 waterLook=normalize(courseLook);
#else
 vec3 p=world+vec3(0.,flow.z,-flow.x);
 vec3 axis=n;
 vec3 waterLook=dir;
#endif
 float day=climate.x, wet=climate.y, detail=climate.z;
 // Anchor masonry to the course and fabric to the moving rig.
 if(g>2.21&&g<2.24&&immersed>.999){
  res=seaShade(p,waterLook,dist,g,vec3(1.),1.,0.,0.,opacity);return;
 }
 bool machine=g>4.&&g<4.8;
 bool textile=g>3.59&&g<3.8;
 bool organic=g>5.28&&g<5.6;
 bool reefSurface=g>5.1&&g<5.22;
 bool mineral=reefSurface||g>2.4&&g<2.5||g>3.2&&g<3.5||g>6.&&g<6.26;
 bool timber=g>3.&&g<3.1;
 bool glazing=g>3.8&&g<3.9||g>6.3&&g<6.4;
 bool alloy=g>6.26&&g<6.6;
 bool pavement=g>3.31&&g<3.33;
 bool powder=g>2.59&&g<2.615;
 bool stripe=g>3.334&&g<3.34;
 bool forest=g>3.5&&g<3.56;
 bool skin=g>3.57&&g<3.58;
 bool pelt=g>5.63&&g<5.65;
 bool fibre=textile||organic||skin||pelt;
 bool rockFace=g>3.4&&g<3.5;
 bool marine=g>2.455&&g<2.47;
 vec2 plane=abs(axis.y)>.68?p.xz:vec2(abs(axis.x)>.68?p.z:p.x,p.y);
 vec2 attached=local.xy+local.z*vec2(.671,.313);
 vec2 coords=fibre||forest||g==0.?attached:plane*.125;
 if(reefSurface)coords=(p.xz+p.y*vec2(.44,.67))*.235;
 if(machine)coords=(g>4.49&&g<4.6)?local.zx*vec2(.272,.991):
                   mat2(.61,.161,-.161,.61)*(local.xy+local.z*vec2(.623,-.812));
 if(alloy||glazing||g>6.214&&g<6.22)coords=(local.xy+local.z*vec2(.61,-.087))*vec2(.431,.886);
 if(g>7.)coords=mat2(.113,.057,-.057,.113)*plane;
 if(g>2.4&&g<2.5)coords=(p.xy+p.z*vec2(.341,.13))*.026;
 if(marine)coords=vec2(.61*p.x-.79*p.z,p.y-.156*p.x-.073*p.z)*vec2(.17,.246);
 if(powder||pavement||stripe)coords=mat2(.146,.059,-.059,.146)*p.xz;
 if(rockFace)coords=(p.xy+p.z*vec2(.461,.247))*.162;
 // The planks lie across the pier. Mobile wooden props carry their grain.
 if(timber)coords=g>3.027&&g<3.039?p.xz*vec2(.089,.148):attached*vec2(.39,.54);
 if(g>6.8&&g<7.)coords=local.xy;
 vec4 field=hasMaterial>.5?texture(surfaceMap,coords)-.5:vec4(0.);
 float micro=1.-smoothstep(12.,82.,dist);
 float relief=field.r*.294+field.a*.369;
 float finish=smoothstep(.14,.47,detail)*micro;
 // Height derivatives follow the surface rather than the camera. Filter
 // the slope before normalizing, especially at thin welded edges.
 if(detail>.14&&(machine||fibre||mineral||powder||g>7.||alloy||timber)){
   float scale=fibre?.00096:machine?(g<4.1?.00042:.00141):alloy?.00041:
               powder?.0062:pavement?.0048:marine?.047:rockFace?.024:timber?.0032:.0036;
   float h=(fibre?.58*field.g+.19*field.r+.23*field.a:
            timber?.17*field.r+.69*field.b+.14*field.a:
            .41*field.r+.11*field.b+.48*field.a)*scale;
   vec3 dx=dFdx(airLine),dy=dFdy(airLine);
   vec3 x=cross(dy,n),y=cross(n,dx);
   float det=dot(dx,x);
   vec3 grad=(x*dFdx(h)+y*dFdy(h))*sign(det)/max(.0000001,abs(det));
   n=normalize(n-clamp(grad,vec3(-.239),vec3(.239))*finish);
 }
 if(textile)c*=1.+micro*(field.g*.217+field.r*.17+field.a*.137);
 if(mineral)c*=1.+(.57+.43*micro)*relief;
 if(timber)c*=1.+micro*(.394*field.b+.159*field.r);
 if(alloy)c*=1.+(.147*field.b+.075*field.a)*micro;
 if(g>2.5&&g<3.)c*=1.+.25*micro*relief;
 if(g==0.)c*=1.+micro*(.117*field.r+.093*field.a);
 if(g>3.13&&g<3.2)c*=.99+micro*field.a*.095;
 float ndl=dot(n,solar);
 float sh=1.;
 if(ndl>0. && shadowStep>0. && max(abs(sm.x-.5),abs(sm.y-.5))<.5 && g>=0.){
   vec3 b=sm;
   b.z-=.000185+shadowStep*.31*(1.-ndl);
   vec2 o=vec2(shadowStep*.57,0.);
   if(detail>.58)sh=(texture(shadowMap,b+o.xyy)+texture(shadowMap,b-o.xyy)+texture(shadowMap,b+o.yxy)+texture(shadowMap,b-o.yxy))*.25;
   else sh=texture(shadowMap,b);
   sh=mix(1.,sh,smoothstep(.132,.35,detail)*(1.-smoothstep(.43,.5,max(abs(sm.x-.5),abs(sm.y-.5)))));
 }
 bool inbound=animal&&region.x>0.;
 sh=mix(sh,1.,.627*storm.x);
 float fog=hazeAmount((inbound||(g>6.8&&g<7.))?approachDepth(dist):dist);
 float ndv=clamp(dot(n,-dir),0.,1.);
 float glint=pow(max(0.,dot(n,normalize(solar-dir))),32.);
 float rim=sq(1.-ndv)*max(0.,ndl+.24);
 float gloss=(g<1.2?max(0.,g):0.)+.047;
 vec3 emission=vec3(0.);
 vec3 reflection=reflect(dir,n);
 float lamp=0.;
 if(locals.x>.01){
   // Pool of spill light below each pair of actual track or boardwalk lamps.
   if(locals.y>32.){
    // Broad, overlapping throws keep the lane readable at race speed.
    // The same 40 m grid is used for the masts, pools and halos.
    float dz=mod(-p.z-15.+20.,40.)-20.;
    vec3 offset=vec3(abs(p.x)-5.93,world.y-locals.z,dz);
    float beam=1.-smoothstep(7.,25.,abs(p.x));
    lamp=locals.x*beam*(.68+.32*cos(dz*.15707963))*(.52+.48*max(0.,n.y));
    lamp*=1.-smoothstep(7.,17.,world.y);
    if(g>3.31&&g<3.33){
     vec3 ray=normalize(vec3(sign(p.x)*offset.x,offset.y,dz));
     float catchLight=max(0.,dot(reflection,-ray));
     emission+=vec3(.31,.53,.77)*lamp*(.38+.62*wet)*pow(catchLight,21.);
    }
   }else{
    float dz=mod(-p.z-5.+locals.y*.5,locals.y)-locals.y*.5;
    vec3 offset=vec3(abs(p.x)-4.69,world.y-locals.z,dz);
    lamp=locals.x*max(0.,1.-dot(offset,offset)*.006);
    lamp=lamp*lamp*(.45+.55*max(0.,n.y));
   }
 }
 if(g>3. && g<3.96){
   // Grain follows the surface in world space. Woven material stays in the garment's own space.
   float nearDetail=(1.-smoothstep(9.,45.,dist))*smoothstep(.18,.38,detail);
   float fac=1.;
   if(g<3.1){
    // Earlywood, latewood and broken end grain. Distort the rings
    // around infrequent knots instead of striping every board alike.
    vec2 board=vec2(p.x*.311,p.z*1.4);
    vec2 cell=floor(board);
    float id=hash(vec3(cell,.64));
    vec2 knot=fract(board)-.5+.55*(vec2(id,hash(vec3(cell,.163)))-.5);
    knot.x*=1.8;
    float hole=exp(-59.*dot(knot,knot))*smoothstep(.43,.72,id);
    float curl=sin(113.*p.z+3.6*field.r+.81*sin(p.x*1.54)+7.41*hole);
    float rings=.044*curl*(1.-smoothstep(.012,.042,fwidth(p.z)));
    float edge=1.-smoothstep(.0,.069,.5-abs(local.z));
    if(g>3.027&&g<3.039){
     fac+=nearDetail*(.29*field.r+.086*field.a+rings-.42*hole+.104*field.b)-.177*edge;
     c=mix(c,vec3(.23,.206,.19),.09+.11*smoothstep(2.76,5.1,abs(p.x)));
    }else fac+=nearDetail*(.31*field.b+.24*field.r-.071*edge);
    float wax=sq(1.-ndv)*(.041+.257*wet+.058*max(field.b,0.));
    emission+=wax*(hemi+.47*sunlight)*sh;
    gloss=.101+.32*wet;
   }else if(g<3.2){
    gloss=.64;
    c*=.932+.121*field.r;
    emission+=atmosphere(reflection)*(.147+.38*sq(1.-ndv))*sh;
    c+=.075*smoothstep(.43,.50,abs(local.x));
   }else if(g<3.5){
    if(rockFace){
     // Continuous strata wrap around the rock, independent of orientation.
     vec3 ledge=p*vec3(.066,.153,.081);
     float bed=textureLod(vapour,ledge,1.6).r;
     float chip=textureLod(vapour,ledge*3.22+bed*.17,1.+(1.-micro)*2.5).r;
     float vein=abs(bed+.286*chip-.629);
     float quartz=1.-smoothstep(.003,.023+fwidth(vein),vein);
     float cracks=1.-smoothstep(.0,.018+fwidth(chip),abs(chip-.31));
     float moss=smoothstep(.34,.8,n.y)*smoothstep(.48,.65,bed+.34*field.r);
     // The upper caldera breaks clear of the salt mist. Leave its
     // submerged roots and the low shelf in the denser layer.
     if(abs(g-3.495)<.001)fog*=1.-.329*smoothstep(.42,9.,world.y-reefEnds.z);
     fac*=.714+.298*bed+.216*chip+micro*(.284*field.r-.21*cracks+.216*field.a);
     c+=vec3(.136,.134,.122)*quartz*micro;
     if(region.y<.8&&immersed<.1)c=mix(c,vec3(.228,.327,.186),.44*moss*(1.-region.y));
     if(region.y>.1)c=mix(c,vec3(.83,.903,.986),region.y*smoothstep(.65,.96,n.y+.48*(chip-.46)));
     fac*=1.-.267*exp(-abs(world.y)*2.)*region.z;
    }else if(!pavement){
     fac+=nearDetail*(.213*field.r+.245*field.a+.093*field.b);
    }
    fac*=1.-.17*(1.-smoothstep(-.63,1.18,world.y));
   }else if(g>3.57&&g<3.58){
    float stubble=1.-smoothstep(-.15,-.072+.022*abs(local.x)*7.,local.y);
    float shade=.51+.71*field.a+.61*field.r;
    c*=1.+.108*field.a*micro;
    c+=vec3(.061,.023,.012)*max(0.,-ndl)*sq(1.-ndv);
    c*=mix(vec3(1.),vec3(.768,.804,.843),stubble*(.61+.64*shade));
    emission+=vec3(.079,.029,.011)*sunlight*sq(1.-ndv);
    gloss=.049;
   }else if(g<3.6){
    fac=.9+.22*local.y;
    emission=c*sunlight*max(0.,-ndl)*.26;
   }else if(g<3.8){
    // Broad seam shadows and directional yarn at different scales.
    // The mip chain absorbs the weave before it aliases in motion.
    float weave=field.r+.31*field.g;
    float crease=textureLod(vapour,local*vec3(1.87,3.04,1.61),1.16).r;
    float tuck=1.-smoothstep(.018,.137,abs(crease-.38));
    float fuzz=pow(1.-ndv,3.)*(.14+.09*field.g);
    c*=1.+micro*(.18*(crease-.5)-.087*tuck+.075*field.b);
    emission+=fuzz*mix(hemi,c,.39)*(.36+.64*sh);
    if(wet>.02){
     float soaked=wet*smoothstep(.39,.64,crease-.09*tuck);
     c*=1.-.173*soaked;emission+=.14*soaked*glint*sunlight;
    }
    vec3 uv=local*vec3(5.7,7.3,6.28);
    float fold=sin(uv.y*4.1+uv.x*1.73+.79*sin(uv.z*3.)+weave*2.26);
    fac=1.+micro*(.067*fold-.115*smoothstep(.53,.96,fold)+.102*weave);
    if(g<3.69){
     float seam=abs(abs(local.x)-.165+.021*sin(local.y*7.));
     float aa=min(.02,.0018+fwidth(local.x));
     float stitch=(1.-smoothstep(.002,.002+aa,seam))*(1.-smoothstep(.005,.019,aa));
     float thread=sin(426.*local.y+.64*field.a)*(1.-smoothstep(.004,.016,fwidth(local.y)));
     fac*=1.-(.206+.112*thread)*stitch;
    }
    if(g>3.78){
     float flecks=noise(local*32.);
     fac*=.68+flecks*.51;
     emission+=.057*smoothstep(.63,.91,flecks)*sunlight;
    }
    gloss=g>3.78?.069:g>3.7?.182:.086;
    emission+=(.009+.018*(1.-day))*vec3(.93,.94,1.)+.047*sq(1.-ndv);
   }else if(g<3.9){
    float refl=clamp(reflection.y*.65+.42,0.,1.);
    c=mix(c*.58,atmosphere(reflection),.1+.42*refl);
    c+=vec3(.055,.096,.13)*step(.58,refl);
    gloss=.85;
   }else emission=c*vec3(1.16,1.01,.84)*(1.2-.59*day);
   c*=fac;
 }
 // Vehicle finishes use a local grain direction, a diffuse body and a
 // separate reflection lobe. Dirt stays in the part's coordinate system.
 if(machine){
   float fresnel=.043+.957*pow(1.-ndv,4.);
   float horizon=smoothstep(-.25,.31,reflection.y);
   vec3 env=mix(groundLight*vec3(.32,.29,.26),atmosphere(reflection),horizon);
   float strip=smoothstep(.81,.98,cos(7.*reflection.x+2.*reflection.z));
   env+=hemi*(.15*strip+.12)*smoothstep(.17,.75,reflection.y);
   float grain=field.a+.39*field.r;
   float ridge=smoothstep(.14,.44,field.b+field.r*.42);
   float wear=smoothstep(.14,.33,.81*field.r+.39*field.a-.33*field.b);
   float direct=clamp(dot(n,normalize(solar-dir)),0.,1.);
   if(g<4.1){
    // Powder-coated body panels. Keep the pigment under the clear coat.
    float abrasion=smoothstep(.12,.31,abs(field.r)+.44*field.a);
    c*=.918+micro*(.122*grain+.077*field.b-.107*abrasion);
    emission+=.136*env*sq(1.-ndv)+.094*micro*sunlight*smoothstep(.24,.49,field.a)*glint;
    c=mix(c,c*.57+vec3(.213,.173,.147),micro*wear*.55);
    emission+=env*(.066+.41*fresnel+.042*wet);
    emission+=sh*sunlight*(.48*pow(direct,104.)+.125*pow(direct,19.))*(1.-.56*ridge);
    gloss=.074;
   }else if(g<4.2){
    // Satin rubber and moulded grips.
    c*=.812+(.477*grain+.158*field.g)*micro;
    c+=vec3(.082,.071,.063)*micro*smoothstep(.163,.362,field.b-.24*field.a);
    emission+=env*(.022+.113*fresnel)+vec3(.083,.066,.044)*wear*micro;
    gloss=.083+.071*wet;
   }else if(g<4.3){
    // Brushed alloy catches a wide reflection broken by fine striations.
    c*=.39+.133*field.r;
    emission+=env*(.34+.31*fresnel+.26*field.b*micro);
    gloss=.42;
   }else if(g<4.4){
    c*=.89+micro*(.21*grain+.071*field.g);
    emission+=.25*fresnel*env;
    gloss=.156;
   }else if(g<4.5){
    c*=.76+micro*(.83*grain+.16*field.b);
    emission+=.118*env*fresnel+.21*max(0.,grain-.311);
    gloss=.069;
   }else if(g<4.6){
    // Sintered base and pressed maple share the same inlaid emblem.
    bool snow=g<4.52;
    vec2 uv=local.xz*vec2(5.68,snow?1.079:1.41);
    float v=uv.y-.22*uv.x;
    float edge=smoothstep(.78,.92,abs(uv.x));
    vec3 resin=mix(vec3(.049,.111,.124),vec3(.104,.32,.311),step(0.,v));
    if(!snow)resin=mix(vec3(.46,.179,.064),vec3(.716,.343,.121),.56+field.b*.48);
    float band=abs(fract(1.62*v)-.5);
    resin=mix(resin,vec3(.943,.74,.427),1.-smoothstep(.012,.03,band));
    float mark=abs(uv.x)*.47+abs(uv.y);
    resin=mix(resin,vec3(.89,.282,.066),1.-smoothstep(.32,.344,mark));
    resin=mix(resin,vec3(.97,.792,.511),1.-smoothstep(.019,.039,abs(mark-.206)));
    c=mix(resin,vec3(.069,.079,.087),edge)*(.902+micro*(.155*grain+.27*field.b));
    c+=.089*wear*micro;
    gloss=.18;emission+=env*(.085+.16*fresnel);
   }else{
    c*=.913+micro*(.239*grain+.104*field.g);
    emission+=env*(.094*fresnel+.025);
    gloss=.09;
   }
 }
 // Animal markings stay in the local mesh coordinates as limbs articulate.
 // Hexagonal keratin plates, stippling, countershading and ventral pleats.
 if(pelt){
   // The coat follows the local direction of each limb and lock.
   vec3 comb=local*vec3(.49,.068,.47);
   comb.xz+=.013*sin(local.y*12.+comb.zx*5.);
   float strands=textureLod(vapour,comb,1.+3.*(1.-micro)).r-.5;
   c*=.974+micro*(.59*strands+.23*field.r+.19*field.a);
   emission+=.116*hemi*sq(1.-ndv)+.063*c*(1.-day);
   gloss=.037;
 }
 if(g>5.28&&g<5.6){
   float grain=field.r+.42*field.a;
   float scales=textureLod(vapour,local*vec3(2.41,1.861,1.497),1.34).r;
   c*=1.+micro*(.202*(scales-.5)+.077*field.g);
   if(g<5.53)emission+=.062*sq(1.-ndv)*hemi;
  float life=1.-smoothstep(11.,44.,dist);
  c*=1.+life*(grain*.247+field.b*.117);
  if(g<5.4){
   if(g<5.32){
    vec2 uv=local.xy*vec2(3.69,3.13)+.064*field.rg;
    vec2 unit=vec2(1.,1.732);
    vec2 a=mod(uv,unit)-.5*unit,b=mod(uv+.5*unit,unit)-.5*unit;
    vec2 q=abs(dot(a,a)<dot(b,b)?a:b);
    float d=max(q.x,dot(q,vec2(.5,.866)));
    float ring=sin(49.*d+4.6*grain);
    float edge=smoothstep(.403,.487,d);
    c=mix(c,vec3(.254,.166,.084),.59*edge);
    c*=1.+life*(.068*ring+.218*(1.-2.*d)+.628*grain);
    c+=.081*smoothstep(.45,.498,d);
   }else if(g<5.345||g>5.38){
    vec2 uv=(local.xy+local.zz*vec2(.64,-.86))*vec2(12.,9.);
    vec2 q=fract(uv)-.5+.147*field.rb;
    float dots=1.-smoothstep(.081,.192,length(q));
    vec3 spot=g<5.345?vec3(.92,.762,.447):vec3(.819,.872,.911);
    c=mix(c,spot,.76*life*dots*(1.-smoothstep(.3,.74,fwidth(uv.x))));
   }else if(g>5.373){
    // Follow the curved quill of a loose feather. Each side sweeps
    // toward the tip. Filter the barbs before they get subpixel.
    float t=(local.y+.148)/.395;
    float side=local.z-.021+.104*t*t;
    float w=abs(side)/(1.+.296*t*sign(side));
    float stem=t-1.423*w;
    float barb=stem*45.+1.6*w+.19*grain;
    float strand=cos(6.28318*barb)*(1.-smoothstep(.17,.56,fwidth(barb)));
    float shaft=1.-smoothstep(.001,.0037+min(.004,fwidth(w)),w+.0017*stem);
    c*=.948+.16*strand+.112*cos(23.*stem+6.*w)+.14*smoothstep(.74,1.,stem);
    c=mix(c,vec3(1.,.857,.624),.75*shaft);
    emission+=.056*hemi*(.43+.57*strand);
   }else if(g>5.368){
    float strand=sin(97.*local.z+11.*local.y+8.*grain);
    c*=1.+.106*strand*life;
   }else if(g>5.36){
    // A sweep of dark pigment follows the spine, leaving a pale
    // belly visible against the water during a porpoise's breach.
    float flank=.027+.123*smoothstep(-.689,-.296,local.y)-.094*smoothstep(.284,.781,local.y);
    float back=smoothstep(flank-.014,flank+.012,-local.z);
    c=mix(c,.38*c+vec3(.056,.092,.136),back);
    c=mix(c,vec3(.93,.85,.77),smoothstep(.134,.183,local.z+flank));
   }
  }else if(g<5.44){
   float stripe=sin(local.y*15.+local.z*2.9+grain*.51);
   c=mix(c,vec3(.938,.854,.632),.82*smoothstep(.66,.78,stripe));
  }else if(g<5.49){
   float a=atan(local.x,local.z);
   float veins=pow(abs(cos(a*6.+local.y*.21)),24.);
   emission+=c*(.14+.33*sq(1.-ndv)+.23*life*veins);
  }else if(g<5.525){
    // The humpback hull's Y axis is its length. Pleats fan out from
    // the chin and narrow into the mottling behind the pectoral fins.
    float patchy=noise(local*vec3(3.88,1.27,3.88));
    if(g<5.515){
      float throat=1.-smoothstep(-1.24,2.24,local.y);
      float ventral=smoothstep(.15,.29,local.z+.083*patchy+.021*grain);
      float angle=atan(local.x,max(.054,local.z));
      float groove=angle*(31.-smoothstep(-5.,-2.,local.y)*5.);
      float flute=pow(.5+.5*cos(groove),2.)*(1.-smoothstep(1.4,3.,fwidth(groove)));
      vec3 pale=vec3(.884,.905,.866)*(.974-.251*flute+.11*grain);
      c=mix(c,pale,ventral*throat);
    }else if(g>5.522){
      // A broken ivory band along the trailing edge of each fluke.
      float trailing=local.z-.149*sq(max(0.,local.y-.239));
      float pale=smoothstep(.203,.487,trailing+.273*(patchy-.416)+.144*grain);
      c=mix(c,vec3(.863,.914,.879),pale);
    }
    c*=.857+.32*patchy+.181*grain;
    float sheen=.368*sq(1.-ndv)+.161*smoothstep(.38,.965,reflection.y);
    emission+=vec3(.41,.72,.93)*sheen+(1.-day)*c*.295;

  }else{
   vec2 uv=local.xy*vec2(46.,28.);
   float fibre=sin(uv.x*3.14+1.17*sin(uv.y*3.14))*cos(uv.y*3.14);
   c*=.97+.21*life*fibre*(1.-smoothstep(.26,.81,fwidth(uv.x)));
  }
  gloss=.085;
 }
 if(reefSurface){
   float polyp=textureLod(vapour,p*vec3(.83,.47,.89),1.057).r;
   if(g>5.2){
     // Long, asymmetric oscillation ripples in the bed of the channel.
     float wash=textureLod(vapour,vec3(.047*p.x,.014*p.z,.48),1.54).r-.5;
     float sweep=p.x*2.04+p.z*7.04+sin(.79*p.x+.249*p.z)+4.13*wash;
     float ripples=sin(sweep)-.4*sin(2.*sweep+.719);
     float ridges=1.-smoothstep(.41,2.3,fwidth(sweep));
     float shelf=smoothstep(3.7,6.12,abs(p.x)+.45*wash);
     c=mix(c,vec3(.364,.54,.574),.49+.29*wash);
     c*=.757+.647*wash+.09*ripples*ridges+.31*field.a+.15*field.b;
     c*=1.-shelf*.56;
     c+=vec3(.234,.17,.111)*smoothstep(.65,.89,polyp)*micro;
     gloss=.049;
   }else if(g<5.12){
     float crack=textureLod(vapour,p*vec3(.126,.487,.122),1.17).r;
     float waterline=smoothstep(.31,.64,.78*crack+.41*polyp);
     c=mix(c,vec3(.115,.341,.273),.289*waterline);
     c*=.69+.577*crack+.12*polyp+micro*(field.a*.41+field.b*.25);
     c*=.74+.26*smoothstep(-.12,.7,local.y);
     gloss=.09;
   }else{
     float radius=length(local.xz);
     float rim=g<5.15?smoothstep(.55,.97,local.y):smoothstep(.29,.501,radius);
     vec2 cups=coords*135.+.42*field.rb;
     float reach=length(fract(cups)-.5);
     float fade=(1.-smoothstep(.21,.81,fwidth(cups.x)+fwidth(cups.y)))*micro;
     c*=.79+.35*polyp+micro*(field.a*.44+field.b*.27+field.r*.39);
     c+=fade*(.198*smoothstep(.09,.31,reach)-.124);
     if(g>5.15)c*=1.+.116*sin(145.*radius+field.r*6.)*(1.-smoothstep(.007,.023,fwidth(radius)));
     c=mix(c,vec3(1.,.785,.519),(.146+.23*polyp)*rim*rim);
     emission+=c*(.085+.213*rim+(g>5.18?.264+.18*(1.-day):0.));
     gloss=.135;
   }
 }
 if(stripe){
   // Worn, bead-filled road paint. Soften the damage past the first crossing.
   float edge=smoothstep(.31,.496,max(abs(local.x),abs(local.z)));
   float exposure=abs(field.r)*.64+field.a*.52+.088*edge;
   float chip=smoothstep(.109,.248,exposure)*micro;
   c=mix(c,vec3(.133,.151,.177),chip*.79);
   c*=.891+.396*field.a+.16*field.b;
   emission+=c*(.078+.17*(1.-day)+.22*field.a*glint);
   gloss=.24+.41*wet;
 }
 if(pavement){
   // Wheel polishing, tar repairs and damp aggregate on the road.
   float lane=abs(mod(p.x+.076*sin(p.z*.075)+1.425,2.85)-1.425);
   float tire=1.-smoothstep(.088,.31,abs(lane-.684));
   vec3 tar=vec3(p.x*.046,p.z*.04,.283);
   float batch=textureLod(vapour,tar,1.+2.*(1.-micro)).r;
   float repairArea=smoothstep(.558,.605,batch+.127*field.r);
   float rubber=sin(13.*lane+sin(p.z*.46)*.664);
   float fleck=smoothstep(.111,.279,field.a+.52*field.r-.246*field.b);
   c+=vec3(.138,.137,.125)*micro*fleck;
   c*=1.+(batch-.5)*.36+tire*micro*(.105*rubber-.057);
   float crack=abs(field.r-.093+.064*sin(.26*p.z+.58*p.x));
   float seam=(1.-smoothstep(.001,.006+fwidth(crack),crack))*(1.-smoothstep(.003,.032,fwidth(crack)));
   c*=.97+micro*(.73*field.a+.21*field.b-.175*repairArea-.319*seam)-.178*tire;
   float slick=(.16*tire+.31*wet+.081*repairArea)*sq(1.-ndv);
   emission+=slick*(.29*hemi+.28*atmosphere(reflection));
   if(capture.z>.001&&wet>.05){
    float pooling=smoothstep(-.152,.13,.121*field.b-.84*field.r+.27*(wet-.44));
    vec4 reflected=reflectionAt(vec2(field.a*.019,.022*field.b+.006*field.r));
    float layer=capture.z*reflected.a*sq(1.-ndv)*pooling;
    emission+=reflected.rgb*layer*.66;
    c*=1.-.34*wet*pooling;
   }
   gloss=.087+.21*wet;
 }
 if(powder){
   // Windpacks and older lines are in the slope, under the fresh carve.
   float drift=textureLod(vapour,vec3(p.x*.071,p.z*.031,.409),1.16).r-.5;
   float crosswind=p.x+.051*sin(p.z*.42)+field.r*.042;
   float grooves=sin(116.*crosswind)*(1.-smoothstep(.007,.028,fwidth(crosswind)));
   float berm=smoothstep(1.96,5.38,abs(p.x)+drift*2.4);
   float ski=abs(p.x+1.91*sin(p.z*.153+drift*.28)+.67*sin(p.z*.21));
   float skiEdge=abs(ski-.168);
   float oldTrack=1.-smoothstep(.008,.065+fwidth(ski),skiEdge);
   float trail=oldTrack*(1.-smoothstep(.072,.2,fwidth(ski)))*smoothstep(-.165,.114,field.r+drift);
   float driftLine=sin(9.*p.x-3.1*p.z+7.*drift+field.r*1.29);
   float blueDye=1.-smoothstep(.018,.116+fwidth(p.x),abs(abs(p.x)-1.425)+.022*field.r);
   float glitter=smoothstep(.195,.386,field.a+.36*field.b);
   c*=.987+micro*(.193*field.r+.173*field.b+.119*field.a+.052*grooves*(1.-berm)
          +berm*(.052*driftLine-.076)+drift*.24-.181*trail);
   c=mix(c,vec3(.314,.631,.84),blueDye*(.62+.51*field.r));
   emission+=(sunlight*sh+.19*hemi)*micro*glitter*.54;
   emission+=hemi*vec3(.023,.046,.084)*(berm+.28);
   gloss=.117+.06*blueDye;
 }else if(abs(g-2.636)<.0005){
   // Old glacier ice. Bent layers of entrained air cross the finer
   // pressure cracks. Keep both fields attached to the buried wall.
   vec3 v=p*vec3(.026,.039,.032);
   float fold=textureLod(vapour,v,1.32+2.61*(1.-micro)).r-.5;
   float grit=textureLod(vapour,v*4.71+vec3(.61,.4,.23),1.28+2.67*(1.-micro)).r-.5;
   float strata=.121*p.y-.044*p.x+.037*p.z+.911*fold+.122*grit;
   float band=sin(6.28318*strata)*(1.-smoothstep(.06,.42,fwidth(strata)));
   float seam=abs(fold+.37*grit-.039);
   float vein=1.-smoothstep(.001,.008+fwidth(seam),seam);
   float frost=smoothstep(-.13,.219,fold+.33*grit+.053*band+.27*n.y);
   vec3 blue=mix(vec3(.09,.293,.396),vec3(.53,.834,.873),frost);
   c=mix(blue,c,.43)+.13*grit+.037*band+vein*micro*.126;
   float through=smoothstep(-.28,.95,-ndl)*(.42+.58*day)+.27*sq(1.-ndv);
   emission+=vec3(.058,.219,.289)*(.367+through)*(.84+.3*frost);
   gloss=.39+.13*frost;
 }else if(g>2.62&&g<2.66&&abs(g-2.628)>.0005&&abs(g-2.644)>.0005){
   float fissure=abs(field.r+.31*field.b);
   float ice=1.-smoothstep(.0,.009+fwidth(fissure),fissure);
   emission+=hemi*(.212*sq(1.-ndv)+.084*ice*micro);
   c*=vec3(.89,.95,.97)+.24*field.b;
   gloss=.56;
 }else if(g>2.68&&g<2.7){
   c*=.87+.23*smoothstep(-.3,.76,n.y)+micro*(.28*field.r+.13*field.b);
   emission+=.085*hemi*sq(1.-ndv);
 }
 // Soft crests reflect skylight and break up along the moving surface.
 if(g>5.8&&g<5.84){
   float panel=atan(local.x,local.z)*.95493;
   vec3 paint=local.x>0.?vec3(.839,.251,.103):vec3(.124,.493,.582);
   float stripe=1.-smoothstep(.484,.516,fract(panel));
   c=mix(c,paint,stripe*(1.-smoothstep(.459,.479,abs(local.y))));
   c*=1.-.16*(1.-smoothstep(.0,.026,abs(fract(panel*2.+.5)-.5)));
   gloss=.48;
 }
 if(g>5.75&&g<5.79){
   // Compress the axial texture coordinate with depth. Strands of
   // foam accelerate with gravity and disperse before the lower fog.
   float depth=max(-local.y-2.79,0.);
   float travel=8.2*sqrt(depth+.414)-flow.y*16.1;
   float along=local.z+.14*sin(.812*local.x)+.31*abs(local.x);
   vec3 tuft=vec3(along*.117,travel*.023,local.x*.086);
   float rope=textureLod(vapour,tuft,1.).r;
   float rain=textureLod(vapour,tuft*vec3(4.1,2.21,3.4)+rope*.173,1.61).r;
   float air=smoothstep(.291,.754,.51*rain+.51*rope+.056*(1.-ndv));
   air+=.31*smoothstep(1.,19.,depth)+.19*(1.-smoothstep(.12,1.15,depth));
   if(g>5.77)air=.56+rain*.54;
   c=mix(c*.72,vec3(.742,.858,.881),min(1.,air))*(.721+.385*rain);
   emission+=c*(.14+.17*day+.091*air);
   gloss=.33;
   fog=mix(fog,1.,.61*smoothstep(29.,98.,depth));
 }
 if(g>5.69&&g<5.75){
   // Moving thin sheets, with separate highlights on the aerated edge.
   vec3 fall=vec3(local.z*3.,local.y*.64+flow.y*4.3,local.x*1.61);
   float streams=textureLod(vapour,fall*vec3(.196,.166,.21),1.51).r;
   float bubbles=textureLod(vapour,fall*vec3(.919,.479,.369)+flow.y*.091,1.31).r;
   c+=vec3(.09,.116,.141)*smoothstep(.34,.66,streams+.12*bubbles);
   float spray=smoothstep(.47,.92,.67*streams+.39*bubbles+.24*(1.-ndv));
   c=mix(c*.91,vec3(.89,.982,1.),spray);
   emission+=c*(.126+.157*spray);
   gloss=.43;
 }
 if(g>1.8&&g<1.81){
   emission+=c*(.18+.16*day+.24*field.g);
   gloss=.41;
 }
 // Retroreflective hazard paint and navigation lights, strongest after dusk.
 if(g>1.81&&g<1.98){
   emission+=c*(.16+.62*(1.-day));
   gloss=.25;
 }
 if(g>1.46&&g<1.8){
   // Offset the back wall and blinds in the direction of the sight line.
   // Room indices follow the actual floor and external mullions.
   bool side=abs(axis.x)>abs(axis.z);
   float span=side?local.z:local.x;
   float along=side?dir.z:dir.x;
   float bay=span*5.42+.5;
   vec2 uv=vec2(fract(bay),local.y+.5);
   vec3 room=vec3(floor(bay),floor(p.y/3.104),floor(localY+.5));
   float id=hash(room),lampType=hash(room+1.34);
   vec2 back=uv+vec2(along,dir.y)*(.22/max(.224,ndv));
   vec2 inner=abs(back-.5);
   float wall=smoothstep(.43,.51,max(inner.x,inner.y));
   float shade=smoothstep(.377,.49,abs(uv.x-.5)+.14*id);
   float blind=smoothstep(.97-.33*lampType,1.-.33*lampType,uv.y);
   float ceiling=1.-smoothstep(.017,.064,abs(back.y-.82));
   float bevel=1.-smoothstep(.005,.019+fwidth(bay)*.4,abs(uv.x-.5)-.473);
   float lit=(1.-day*.946)*smoothstep(.55,.64,id)*(1.-airOrigin.z);
   vec3 tint=mix(vec3(1.,.56,.271),vec3(.61,.831,.976),smoothstep(.54,.94,lampType));
   vec3 sky=atmosphere(reflection);
   c=mix(c*.67,sky,.163+.226*sq(1.-ndv)+.13*reflection.y)*(.838+.306*id);
   float interior=.432+.381*uv.y-.284*wall+.311*ceiling-.193*shade-.194*blind;
   emission=tint*lit*interior;
   emission+=sky*(.057+.192*sq(1.-ndv))*(.68+.32*id);
   emission*=mix(1.,bevel,micro);
   gloss=.34;
 }
 if(forest){
   float across=local.x+local.z*.65;
   float ribs=sin(across*88.+local.y*28.+3.4*field.r);
   float weight=(1.-smoothstep(.012,.038,fwidth(across)))*micro;
   float clusters=textureLod(vapour,local*1.62+vec3(.4,.05,.19),1.+3.*(1.-micro)).r;
   float tip=smoothstep(.51,.72,clusters+local.y*.14);
   c*=.621+.31*field.r+.139*weight*ribs+.264*smoothstep(-.42,.38,local.y)+.47*clusters;
   c+=vec3(.132,.107,.008)*tip;
   emission+=c*(.073+.34*max(0.,-ndl)+.196*sq(1.-ndv))*sunlight;
 }
 if(marine){
   // The cliff, the smaller skerries and the foot of the tower share
   // one system of sloping beds and near-vertical joints in metre space.
   float far=smoothstep(24.,138.,dist);
   // Combine the mesh normals with the true fracture planes. Retain
   // some smooth shading across eroded edges and the backs of ridges.
   vec3 facet=cross(dFdx(airLine),dFdy(airLine));
   facet*=inversesqrt(max(1.e-17,dot(facet,facet)));
   if(dot(facet,n)<0.)facet=-facet;
   n=normalize(mix(n,facet,g>2.463?.17:.613));
   ndl=dot(n,solar);
   float y=p.y-.213*p.x+.047*p.z;
   float across=p.x*.61-p.z*.79;
   vec3 rock=vec3(across,y,p.x*.79+p.z*.61);
   float bed=textureLod(vapour,rock*vec3(.043,.136,.067),1.54+2.51*far).r;
   float cleft=textureLod(vapour,rock*vec3(.138,.034,.12),1.21+3.4*far).r;
   float scarp=textureLod(vapour,rock*vec3(.279,.426,.316),1.22+3.86*far).r;
   float block=cleft+.141*scarp+.079*field.b;
   float jac=abs(block-.528);
   float fissure=(1.-smoothstep(.004,.032+fwidth(jac)*.52,jac))*(1.-smoothstep(.047,.147,fwidth(jac)));
   float cut=y*.641+.719*bed+.108*scarp;
   float line=abs(fract(cut+.5)-.5);
   float bedding=(1.-smoothstep(.018,.059+fwidth(cut),line))*(1.-smoothstep(.11,.51,fwidth(cut)));
   float warm=smoothstep(.437,.726,bed+.127*field.b+.14*(scarp-.5));
   vec3 base=mix(vec3(.331,.379,.448),vec3(.763,.712,.621),warm);
   base=mix(base,c,.254);
   float breaks=smoothstep(.34,.67,block);
   float strata=sin(6.28318*cut)*(1.-smoothstep(.17,.54,fwidth(cut)));
   float occlude=.887+.202*breaks+.046*strata-.56*fissure-.229*bedding;
   base*=occlude*(.798+.398*scarp+.169*field.b);
   // Dark pockets hold moisture. The raised lip catches sunlight and
   // accumulates chalk where the two directions of fracture intersect.
   float lip=smoothstep(.518,.61,block)*(1.-smoothstep(.61,.664,block));
   base+=vec3(.158,.139,.119)*lip*(1.-far);
   float crust=textureLod(vapour,rock*vec3(.84,.51,.873),.86+3.5*far).r;
   base*=.73+.535*crust+.155*(field.r+.83*field.b);
   float turf=smoothstep(.421,.683,cleft-.19*bed+.15*(crust-.54))
             *smoothstep(.53,.91,n.y+.33*(scarp-.47))
             *smoothstep(.19,.76,localY+.215*field.r);
   base=mix(base,mix(vec3(.073,.128,.113),vec3(.258,.301,.147),scarp),turf*.91);
   if(g>2.463){
    base=mix(base,vec3(.102,.203,.218),.316+.29*scarp);
    ndl*=.74;
   }
   #ifdef STUDIO
   float seaLevel=coursePoint.y+2.81;
   #else
   float seaLevel=world.y+2.81;
   #endif
   float shore=seaLevel+.121*(scarp-.5);
   float salt=(1.-smoothstep(.065,.48,abs(shore-.86+.43*(bed-.47))))*(1.-far);
   float damp=1.-smoothstep(.17,.72,shore);
   c=mix(base,vec3(.817,.782,.703),salt*.263);
   c=mix(c,c*vec3(.349,.406,.493),damp);
   c+=vec3(.289,.431,.468)*(1.-smoothstep(.015,.108,abs(shore)))*(.72+.27*sin(across*2.8+flow.y*1.6));
   ndl=clamp(ndl+.39*(cleft-.5)+.384*(scarp-.5)+.439*(crust-.5),-.2,1.);
   emission+=hemi*vec3(.057,.069,.096)*(.58+.39*breaks);
   gloss=.026+.193*damp;
   fog=min(.975,1.-exp2(-dist*((g>2.463?.0072:.0057)+.004*wet)));
 }else if(g>2.4&&g<2.5){
   if(g<2.47){
    // Accumulation follows slope and elevation, with wind-cut stone ribs.
    float fold=detail>.24?mix(.5,noise(p*vec3(.33,.102,.29)),smoothstep(.24,.44,detail)):.5;
    float grit=detail>.56?mix(.5,noise(p*1.83),smoothstep(.56,.71,detail)):.5;
    vec3 face=p*vec3(.086,.038,.079);
    face.x+=face.y*.59;
    float fracture=textureLod(vapour,face,1.+smoothstep(23.,120.,dist)*2.73).r;
    float seam=abs(fracture+fold*.29-.604);
    float flake=1.-smoothstep(.0,.029+fwidth(seam),seam);
    fold=clamp(fold+.84*(fracture-.5),0.,1.);
    float snowLine=g>2.42?.29:.88;
    float snow=smoothstep(snowLine,snowLine+.1,localY*.33+n.y*.42+.38*(fold-.4)+.13*(grit-.48));
    vec3 stone=mix(vec3(.153,.248,.333),vec3(.485,.565,.647),fold);
    if(g<2.42){
     float canopy=textureLod(vapour,face*4.7,1.+smoothstep(40.,156.,dist)*2.).r;
     float cover=smoothstep(.13,.639,n.y+.71*(canopy-.4)+.29*(fold-.4));
     vec3 woods=mix(vec3(.056,.158,.122),vec3(.296,.431,.223),smoothstep(.28,.67,canopy));
     stone=mix(stone*vec3(.946,.893,.876),woods,cover);
    }
    stone*=.668+.739*fracture-.214*flake;
    vec3 drift=mix(vec3(.635,.797,.955),vec3(.904,.968,1.05),smoothstep(.17,.746,fracture+.144*grit));
    c=mix(stone*(.73+grit*.44),drift,snow);
    emission+=vec3(.046,.061,.096)*(.45+.55*snow);
    gloss=snow*.31;
   }else{
    // The valley floor is seen through breaks in the clouds. Anchor
    // patches of forest and exposed gravel to the same grade as the river.
    float grove=textureLod(vapour,p*vec3(.022,.014,.019),2.24).r;
    if(g>2.485){
     c=mix(vec3(.063,.382,.377),vec3(.32,.753,.817),smoothstep(.18,.71,grove+.22*field.a));
     gloss=.26;
    }else{
     float leaf=textureLod(vapour,p*.173,1.42).r;
     float sunbreak=smoothstep(.31,.698,grove+.345*(leaf-.49));
     c=mix(vec3(.042,.176,.117),vec3(.431,.561,.228),sunbreak)*(.57+.8*leaf);
     c=mix(vec3(.647,.549,.361),c,smoothstep(.003,.034,localY+.009*(leaf-.5)));
    }
   }
   fog=min(.97,1.-exp2(-dist*(.0074+.004*wet)));
 }
 if(g>7.){
  // Beach sand. Wide wind ripples, raked wheel lines and small grains
  // share the same course coordinates through all road bends.
  float x=p.x,z=p.z;
  float ripple=sin(14.*x+3.6*z+2.78*field.r+.74*sin(z*2.17-x*.86));
  float streak=sin(x*34.+3.*sin(.31*z)+.63*field.a);
  // Old quad tracks drift, cross footpaths and break where the
  // wind has re-filled them. They are pressed into the sand.
  float lane=floor(x/2.85+.5);
  float wobble=.138*sin(z*.18-lane)+.108*cos(z*.401+lane*5.6);
  float groove=abs(x-2.85*lane+wobble+.047*field.b);
  float ruts=(1.-smoothstep(.057,.158,abs(groove-.656)))*(1.-smoothstep(4.15,4.38,abs(x)));
  float lugs=smoothstep(.26,.32,sin(z*31.51+x*17.13))*(1.-smoothstep(5.,17.,dist));
  float tide=.676*sin(.57*z+flow.y*1.44)+.311*sin(1.61*z)+field.r;
  float edge=smoothstep(9.67,11.61,x+.56*tide);
  if(g<7.107){
   float swash=world.z+boreBounds.y+.38*x-.61*sin(.83*x);
   edge=max(edge,smoothstep(-10.,-1.,swash+field.r*2.35+.56*sin(x*1.2)));
  }
  float roll=1.-smoothstep(14.,36.,dist);
  vec4 loose=hasMaterial>.5?texture(surfaceMap,mat2(.41,-.23,.23,.41)*p.xz)-.5:vec4(0.);
  float grit=field.a*.39+field.r*.146+field.b*.105+.164*loose.r+.374*loose.a;
  float shade=.831+.021*ripple*roll+.022*streak*roll+grit*micro-.188*edge+.132*field.r;
  float raked=.42+.52*smoothstep(-.75,.54,sin(.24*z+lane*3.41)+.9*field.r);
  float ridge=1.-smoothstep(.03,.087,abs(abs(groove-.656)-.153));
  shade+=raked*(.049*ridge*(1.-smoothstep(4.,4.41,abs(x)))-ruts*(.113+.083*lugs));
  c*=g>7.13?1.+grit*.45:shade;
  if(g<=7.13){
   float shell=smoothstep(.163,.32,loose.a+.63*field.b+.78*field.r);
   c=mix(c,vec3(.916,.762,.627),shell*micro*.48);
   c*=1.-.163*edge;
   emission+=edge*atmosphere(reflection)*(.069+.54*sq(1.-ndv));
  }
  gloss=.04+.45*edge+wet*.079;
  emission+=c*micro*max(0.,field.a-.321)*.51;
 }else if(g>=6.){
  float near=1.-smoothstep(16.,68.,dist);
  if(g<6.26){
   // Precast concrete and the thinner oxidised metal cladding use different
   // panel modules. World-space casting marks keep seams aligned over arches.
   bool paint=g>6.15;
   bool livery=g>6.214&&g<6.22;
   vec2 coord=plane;
   if(livery)coord=attached;
   vec2 uv=coord/(paint?vec2(1.76,3.24):vec2(2.23,1.34));
   vec2 edge=abs(fract(uv)-.5);
   vec2 aa=max(fwidth(uv),vec2(.0001));
   vec2 line=smoothstep(.496-aa,.499+aa,edge)*min(vec2(1.),.006/aa);
   float value=1.-.34*max(line.x,line.y)+.056*(hash(vec3(floor(uv),.7))-.5);
   if(detail>.2&&near>.01){
    float grainCast=noise(vec3(coord.x*3.2,coord.y*.402,3.));
    float grit=livery?.5+field.a:noise(p*39.);
    vec2 holes=(edge-vec2(.38,.343))*vec2(1.6,1.);
    float tie=1.-smoothstep(.008,.018+aa.x,length(holes));
    value+=smoothstep(.2,.43,detail)*near*(.139*(grainCast-.57)+.128*(grit-.5)-.55*tie*min(1.,.012/aa.x));
   }
   // Fine runoff below joints, and pigment lost at exposed corners.
   float runoff=textureLod(vapour,vec3(coord*vec2(.48,.028),.64),1.54+2.4*(1.-near)).r;
   float damp=smoothstep(.47,.739,runoff)*near;
   float rust=smoothstep(.49,.79,runoff+.44*field.r+.53*field.a);
   if(paint){
    float rim=max(edge.x,edge.y);
    c=mix(c,vec3(.389,.196,.117),rust*near*(.194+.46*smoothstep(.36,.496,rim)));
    if(g>6.227){
     // Folded shipping container skins, rolled edges and a strip of grime.
     float face=abs(axis.z)>.67?local.x*13.:local.z*30.;
     float flute=fract(face);
     float band=(smoothstep(.081,.165,flute)-smoothstep(.47,.541,flute))*.197;
     float glint=smoothstep(.65,.87,flute)-smoothstep(.84,.96,flute);
     value*=1.+(.045-band+.184*glint)*(1.-smoothstep(.16,.56,fwidth(face)));
     value*=.74+.26*smoothstep(-.48,-.27,local.y);
    }
    if(livery)value=1.+.163*field.b+.19*field.a-.107*rust;
   }else{
    float mark=smoothstep(.31,.48,edge.x)*smoothstep(.24,.43,edge.y);
    value+=near*(.114*field.r+.26*field.a-.131*mark);
   }
   value*=(1.-.168*damp)*(.79+.21*smoothstep(-.53,2.3,world.y));
   if(g<6.08){
    vec4 wear=hasMaterial>.5?texture(surfaceMap,p.xz*vec2(.51,.172))-.5:vec4(0.);
    float chipped=smoothstep(.084,.31,wear.a-.54*wear.r);
    float stain=smoothstep(.058,.38,wear.r+.31*wear.b);
    value*=1.+near*(.416*wear.r+.14*wear.b+.212*wear.a-.222*chipped);
    c=mix(c,vec3(.302,.244,.181),stain*near*.58);
    value*=.71+.29*smoothstep(.0,.17,abs(abs(mod(p.x+1.425,2.85)-1.425)-.765));
    float streak=smoothstep(.18,.46,wear.r+.46*wear.b-.38*field.r);
    c=mix(c,vec3(.43,.272,.139),streak*near);
   }
   c*=value;
   gloss=paint?.32:.078;
   if(!paint&&wet>.001){
    float film=wet*smoothstep(.457,.893,n.y)*(.64+.36*smoothstep(-.066,.239,field.r));
    c*=1.-.475*film;
    emission+=hemi*film*(.023+.38*sq(1.-ndv));
   }
  }else if(g<6.6){
   float y=reflection.y;
   vec3 env=mix(vec3(.124,.113,.087),atmosphere(reflection),smoothstep(-.14,.23,y));
   float s=reflection.x*2.5+.51*reflection.z+.43*reflection.y;
   // A broad band of warm architecture under a cooler sky. Keep the
   // brightest highlights confined to the upper rim and machined edges.
   env*=.773+.227*smoothstep(.02,.74,sin(s*5.8)+.64*y);
   env+=.153*sunlight*smoothstep(.53,.97,cos(4.8*s+1.87*y))*smoothstep(-.41,.35,y);
   float f=sq(1.-ndv);
   if(g>6.3&&g<6.4){
    float blueSky=smoothstep(.12,.63,y+.08*reflection.x);
    c=c*.39+env*(.275+.408*f+.279*blueSky)+vec3(.029,.046,.061);
    c+=.15*vec3(.78,.81,.84)*smoothstep(.51,1.,cos(s*3.98+reflection.y*4.2))*near;
    if(g<6.35)c+=.052*smoothstep(.63,.71,fract(local.x*3.31+local.y*.27));
    c+=.041*field.b*micro;
   }else{
    float stripe=.036*sin(local.y*19.)+.136*smoothstep(.08,.42,local.y);
    float band=smoothstep(-.28,.79,cos(s*2.8+reflection.y*6.3));
    c=c*(.425+.176*y+stripe)+env*(.26+.32*f+.24*band);
    float scuff=smoothstep(.096,.337,.77*field.r+.48*field.a-.46*field.b);
    c*=1.+micro*(.159*field.b-.166*scuff);
    emission+=sh*sunlight*pow(max(0.,dot(normalize(solar-dir),n)),91.)*.287;
    if(g>6.56){
     float patina=smoothstep(.13,.32,field.b*.52+field.r);
     c=mix(c,vec3(.35,.211,.097),.36+.27*patina);
     float crown=smoothstep(.66,.74,n.y);
     c+=vec3(.231,.249,.276)*crown;
     emission+=wet*crown*(.121+.496*f)*env;
    }
   }
   if(g>6.3&&g<6.4)c*=g>6.35?.426:.576;
   if(g>6.35&&g<6.4){
    float glimmer=smoothstep(.35,.95,reflection.y)*.223;
    emission+=vec3(.131,.15,.176)*(.218+glimmer)*day;
   }
   gloss=g>6.3&&g<6.4?.041:.182;
  }else if(g<6.8){
   c*=1.-.37*wet;
   // Fractured ballast. Use the second closest stone to darken the
   // gap between facets. Mip-filter the tonal variation past the sleepers.
   if(near>.0){
    vec2 uv=mat2(10.7,8.47,-8.47,10.7)*p.xz;
    vec2 cell=floor(uv);
    float nearest=2.,other=2.,seed=0.,light=0.;
    for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){
     vec2 grid=cell+vec2(a,b);
     float id=hash(vec3(grid,3.));
     vec2 delta=grid+.058+.884*vec2(id,hash(vec3(grid,8.)))-uv;
     float d=dot(delta,delta)+.126*abs(delta.y);
     if(d<nearest){
      other=nearest;nearest=d;seed=id;
      light=.49*delta.x-.51*delta.y;
     }else other=min(other,d);
    }
    float joints=1.-smoothstep(.011,.119,other-nearest);
    float faceted=1.-smoothstep(.37,1.41,length(fwidth(uv)));
    float gravel=.712+.51*seed+light-.39*joints-.213*smoothstep(.19,.61,nearest);
    vec4 grit=hasMaterial>.5?texture(surfaceMap,p.xz*vec2(.61,.475))-.5:vec4(0.);
    c=mix(c,vec3(.445,.321,.227),.64*faceted*smoothstep(.71,.936,seed));
    c*=.907+micro*(.52*grit.a+.25*grit.r+.18*grit.b);
    c*=mix(1.,gravel,near*faceted);
   }
  }else{
   float edge=pow(1.-ndv,2.);
   c*=.91+.23*edge+.23*max(0.,reflection.y);
   gloss=.91;
   float foil=.322+.47*smoothstep(.21,.69,reflection.y)+.55*edge;
   float ring=length(local.xz);
   float cut=cos(137.*ring)*(1.-smoothstep(.009,.04,fwidth(ring)));
   c*=.98+.31*field.b+.047*cut;
   float gleam=smoothstep(.16,.48,reflection.x*local.x+local.z*.76);
   emission=c*(foil+.61*(1.-day))+.19*vec3(1.,.69,.17)*edge;
   emission+=vec3(1.,.845,.575)*(.21*gleam+.1*max(0.,sin(local.z*66.)));
  }
 }
 ${frontierSurface}
 // Diffuse sky irradiance, warm lower-hemisphere bounce and direct sunlight.
 float horizon=clamp(.54+.46*n.y,0.,1.);
 vec3 indirect=mix(groundLight,hemi,horizon);
 float ao=1.-.102*(1.-smoothstep(.03,.78,world.y))*step(-.5,world.y)*(1.-abs(n.y));
 // Cool open-sky fill and warm raking light. Occluded corners retain
 // some bounce from the ground. Keep the night exposure independent.
 vec3 lit=indirect*ao*(1.-.412*day+.264*day*storm.x)+sunlight*(max(0.,ndl)*sh*(.72+.392*day)+.036);
 lit+=vec3(.063,.043,.031)*day*max(0.,-n.y);
 if(g>6.&&g<6.8&&world.y<.33&&world.y>-.17){
  float rail=abs(abs(mod(p.x+1.425,2.85)-1.425)-.799);
  lit*=1.-.36*(1.-smoothstep(.05,.264,rail))*(1.-smoothstep(.15,.25,world.y));
  lit*=1.-.23*(1.-smoothstep(.0,.11,world.y));
 }
 lit+=(locals.y>32.?vec3(.441,.739,.956):vec3(.83,.49,.205))*lamp;
 if(frontBeam.z>0.&&world.y<2.4&&world.y>-.4){
  float light=spill(frontBeam)+spill(backBeam);
  emission+=vec3(.94,.81,.554)*(.31+.166*wet)*light;
 }
 // Light from the rider's headlamp and a faint warm secondary bounce off the lane.
 vec3 toRider=contactPoint+vec3(0.,1.56,0.)-world;
 float falloff=1./(1.+dot(toRider,toRider)*.004);
 float focus=1.-smoothstep(2.,7.,abs(toRider.x));
 float fill=(1.-day)*focus*falloff*max(0.,dot(n,normalize(toRider))*.51+.49)*(.42+.58*smoothstep(0.,5.,toRider.z));
 lit+=vec3(.48,.42,.32)*fill;
 lit+=vec3(.16,.164,.19)*(1.-day)*(1.-smoothstep(.42,2.25,length(toRider)));
 if(g>3.59&&g<3.81)lit+=vec3(.178,.131,.079)+vec3(.084,.076,.062)*(1.-sh)+vec3(.095,.106,.16)*(1.-day);
 
 vec3 V=c*lit+emission+gloss*sunlight*(glint*sh*cloudDeck.z+.42*rim);
 if(riderContact.z>0. && dot(toRider,toRider)<5.){
  float glow=1.-smoothstep(.62,2.21,dot(toRider,toRider));
  V+=riderContact.z*vec3(.037,.51,.63)*glow*(.079+.53*sq(1.-ndv));
 }
 // Transient warm light from the kart outlets or a rail impact.
 if(pipePower>0.&&(leftPipe.z<0.?abs(world.z-leftPipe.z)<4.5:world.z>-.2&&world.z<4.5)){
  vec3 a=leftPipe-world,b=rightPipe-world;
  a.z+=.287;b.z+=.287;
  vec2 energy=1./(1.+vec2(dot(a,a),dot(b,b))*(leftPipe.z<0.?.526:4.42));
  vec2 facing=clamp(.56+vec2(dot(n,a),dot(n,b)),.17,1.);
  float heat=dot(energy*energy,facing);
  V+=vec3(1.,.33,.048)*pipePower*heat*(.91+.619*climate.y);
 }
 if(g<0.)V=c*(g> -1.?1.125:1.);
 if(g>2. && g<2.4){
   vec4 sea=seaShade(p,waterLook,dist,g,lit,sh,lamp,fog,opacity);
   if(g>2.21){res=sea;return;}
   V=sea.rgb;if(g>2.201&&g<2.205)opacity=sea.a;
 }
 float shadow=length(toRider.xz*vec2(1.07,.841));
 if(world.y<contactPoint.y+.2&&world.y>contactPoint.y-.6&&shadow<1. && n.y>.6)V*=1.-.43*riderContact.y*(1.-smoothstep(.04,1.,shadow));
 if(g< -1.1)fog*=.48;
 if(g<-.1)fog*=.76;
 V=V/(1.+max(V-.89,vec3(0.))*.69);
 if(inbound){
  // Moonlight on a wing is most legible before the final bank.
  float k=(1.-day)*approachLight*smoothstep(29.,83.,dist);
  V+=k*(.41*c+vec3(.049,.063,.072));
 }else if(animal&&immersed<.97){
  // Open sky above the gorge and reflected green light off the water.
  // The broad rim keeps a dolphin or a wing legible against dark reeds.
  float edge=pow(1.-abs(dot(n,dir)),2.13);
  float rise=.55+.45*n.y;
  vec3 light=c*(.13+.24*rise+.116*(1.-day));
  light+=edge*vec3(.231,.287,.316)*(.68+.32*rise);
  light+=vec3(.09,.22,.196)*(1.-rise)*.78;
  float catchLight=(1.-day)*smoothstep(9.,30.,dist);
  light+=catchLight*(c*vec3(.296,.268,.224)+vec3(.222,.178,.104)*(.107+edge));
  // A broad white launch needs less reflected light than a narrow
  // swimmer or a gull. Preserve the paint and shadows on the hull.
  bool launch=boreBounds.x-world.z<0.&&g<5.3;
  bool river=world.z+reefEnds.y<0.&&world.z+boreBounds.y>0.;
  V+=light*(launch?.332-.276*day:river&&g>5.36&&g<5.373?.431:1.);
  fog*=1.-.411*catchLight;
  if(river){
   // Small subjects at the waterline disappear into the bright
   // estuary mist. Retain the separation of plumage, timber and skin
   // from their reflections, releasing to natural light up close.
   float k=smoothstep(12.,60.,dist);
   V=mix(V,clamp(1.36*c-.188,.026,1.),.599*k);
   fog*=1.-.7*k;
  }
 }
 if(laneActor&&dist>32.){
  // Rain can turn even a fully opaque vehicle into the colour of
  // the sky. Compress only the distant part of its atmospheric path.
  float k=laneVisibility.x*smoothstep(32.,85.,dist);
  fog=mix(fog,min(fog,hazeAmount(approachDepth(dist))),k);
 }
 if(aura){
  float f=1.-clamp(dot(n,-dir),0.,1.);
  float shimmer=pow(.5+.5*cos(7.*world.y-3.44*fieldTime+world.z*2.61),4.);
  vec3 halo=mix(vec3(.027,.912,.794),vec3(.664,.908,1.),shimmer);
  float strength=smoothstep(.23,.96,f)*.87+.18*shimmer+.08;
  V=mix(V,halo+.18*V,min(1.,strength)*riderContact.z);
 }
 // A pulse travels through world geometry, including vehicles, instead
 // of crossing the picture like a screen wipe. Keep warm objects in colour.
 if(backspin.x>0.){
  float wave=length(toRider*vec3(1.,.86,.77));
  float front=mod(wave+34.*backspin.y,14.);
  float band=1.-smoothstep(.04,.94,abs(front-6.));
  float L=dot(V,vec3(.21,.7,.09));
  float rimLight=1.-abs(dot(normalize(normal),dir));
  vec3 cool=vec3(.18,.54,.71)*(L+.09)+vec3(.066,.138,.16)*rimLight;
  float away=smoothstep(.75,2.6,wave);
  V=mix(V,cool,backspin.x*away*.76);
  V+=vec3(.054,.71,.69)*(band*(.42+rimLight)+.083*rimLight)*backspin.x*away;
 }
 if(immersed>.001){
  vec3 wet=submerge(V,c,dir,dist,p,n,g,animal);
  if(immersed>=.999){res=vec4(wet,opacity);return;}
  V=mix(V,wet,immersed);fog*=1.-immersed;
 }
 vec3 fogColor=mix(haze,hemi,.36*smoothstep(0.,.35,dir.y));
 // Far roofs and cliff tops recede into the same cloud base, without
 // another volume lookup for every solid pixel.
 fogColor=mix(fogColor,mix(haze,.527*sky+.319*hemi,smoothstep(-.041,.181,dir.y)),storm.x);
 fogColor+=sunlight*.117*pow(max(0.,dot(solar,dir)),6.);
 vec3 result=aerial(mix(V,fogColor,fog),dir,dist);
 float luma=dot(result,vec3(.2126,.7152,.0722));
 result=mix(vec3(luma),result,.866);
 result=result*(.941+.074*smoothstep(.1,.89,luma))+vec3(.016,.017,.018);
 result*=.91+.09*smoothstep(.41,1.,-dir.z);
 if(arc>0.){
  vec3 heat=mix(vec3(.02,.94,.88),vec3(.97,1.,.87),arc*arc);
  result=mix(result,heat,arc);
 }
 res=vec4(result,opacity);
}
`
export function program(vs, fs) {
  const p = gl.createProgram()
  for (const [src, type] of [
    [vs, gl.VERTEX_SHADER],
    [fs, gl.FRAGMENT_SHADER]
  ]) {
    const sh = gl.createShader(type)
    gl.shaderSource(sh, src)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh))
    gl.attachShader(p, sh)
  }
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p))
  return p
}
const materialTexture = bakeMaterials(),
  vapourTexture = makeVapour()
const mainShader = program(vertex, fragment),
  depthShader = program(vertex, '#version 300 es\nprecision highp float;void main(){}')
const locations = new Map()
export function uniform(name, v) {
  let cache = locations.get(used)
  if (!cache) locations.set(used, (cache = {}))
  if (!(name in cache)) cache[name] = gl.getUniformLocation(used, name)
  let loc = cache[name]
  if (loc === null) return
  if (name === 'pass' || name === 'surfaceMap' || name === 'vapour' || name === 'mirrorMap') gl.uniform1i(loc, v)
  else if (typeof v === 'number') gl.uniform1f(loc, v)
  else gl.uniform3fv(loc, v)
}
// The controller responds to sustained frame times and uses a slower recovery window.
export let displayFPS = 0,
  frameSum = 0,
  totalFrames = 0,
  qualityDwell = 460
// After a lost graphics context, start one tier lower.
const startTier = (() => {
  try {
    return +sessionStorage.getItem('wildshift.lost') ? 1 : 3
  } catch {
    return 3
  }
})()
export let W,
  H,
  ss = [512, 768, 1152, 1536][startTier],
  quality = startTier,
  detail = [0.12, 0.38, 0.71, 1][startTier],
  geomDetail = detail,
  frameCost = 16.6,
  frameCount = 0,
  fastFrames = 0
// Frame cost is judged against the display's own interval, so 50 Hz and 30 fps capped screens keep full quality.
let refreshMs = 16.7
export function qualityControl(ms) {
  if (document.hidden || ms <= 0 || ms > 500) return
  frameSum += ms
  totalFrames++
  // Only menus and pauses may raise the interval: a slow frame in play counts against the GPU.
  if (ms < refreshMs || uiState.mode !== 'play')
    refreshMs = clamp(mix(refreshMs, ms, ms < refreshMs ? 0.2 : 0.02), 16.7, 35)
  if (frameSum > 600) {
    displayFPS = Math.round((totalFrames * 1000) / frameSum)
    frameSum = totalFrames = 0
  }
  if (uiState.mode !== 'play') return
  geomDetail = damp(geomDetail, detail, 4.1, min(ms, 50) * 0.001)
  // One late callback (a first impact, GC or a tab switch) should
  // not resize the canvas and shadows for the next several seconds.
  // Count at most two refreshes in this estimate. Keep the raw FPS.
  frameCost = mix(frameCost, min(ms, max(1000 / 30, refreshMs * 2)), 0.074)
  const pace = refreshMs / 16.7
  fastFrames = frameCost < 17.55 * pace ? fastFrames + 1 : 0
  if (++frameCount < 54) return
  let next = quality
  if (frameCost > 18.3 * pace && quality > 0) {
    next--
    qualityDwell = min(2400, qualityDwell * 1.5)
  } else if (fastFrames > qualityDwell && quality < 3) next++
  if (next === quality) return
  quality = next
  detail = [0.12, 0.38, 0.71, 1][quality]
  frameCount = fastFrames = 0
  frameCost = 16.6
  // Scale the depth pass separately so lowering render resolution also
  // lowers shadow fill rate. The minimum tier keeps only contact shading.
  let target = [512, 768, 1152, 1536][quality]
  if (ss !== target) {
    ss = target
    gl.bindTexture(tex, depth)
    gl.texImage2D(tex, 0, gl.DEPTH_COMPONENT24, ss, ss, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null)
  }
  resize()
}
function resize() {
  let r = min(devicePixelRatio || 1, 2, sqrt([600000, 1040000, 1650000, 2780000][quality] / (innerWidth * innerHeight)))
  W = innerWidth
  H = innerHeight
  canvas.width = floor(W * r)
  canvas.height = floor(H * r)
}
resize()
window.addEventListener('resize', resize)
const fb = gl.createFramebuffer(),
  depth = gl.createTexture(),
  tex = gl.TEXTURE_2D
gl.bindTexture(tex, depth)
gl.texImage2D(tex, 0, gl.DEPTH_COMPONENT24, ss, ss, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null)
for (let [p, v] of [
  [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
  [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
  [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
  [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
  [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]
])
  gl.texParameteri(tex, p, v)
gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, tex, depth, 0)
gl.drawBuffers([gl.NONE])
gl.readBuffer(gl.NONE)
gl.bindFramebuffer(gl.FRAMEBUFFER, null)
gl.enable(gl.DEPTH_TEST)
export const mirror = createMirror()
export const items = [],
  BA = gl.ARRAY_BUFFER
// Index identical corners once at construction time. Keep both normals and
// the parent's coordinates in the key so hard edges and CLOD seams survive.
function indexCorners(data, parent) {
  const vertices = new Float32Array(data),
    coarse = parent ? new Float32Array(parent) : null
  const count = vertices.length / 6
  if (count > 65535 || count < 4) return { vertices, coarse, indices: null }
  const indices = new Uint16Array(count),
    key = new Uint32Array(vertices.buffer)
  let capacity = 8
  while (capacity < 2 * count) capacity *= 2
  const slots = new Uint32Array(capacity)
  let end = 0
  for (let i = 0; i < count; i++) {
    const src = i * 6
    let h = key[src]
    for (let j = 1; j < 6; j++) h = Math.imul(h ^ key[src + j], 16777619)
    let slot = (h ^ (h >>> 16)) & (capacity - 1)
    while (slots[slot]) {
      const dst = slots[slot] - 1
      let k = 0
      for (; k < 6; k++) {
        if (key[dst + k] !== key[src + k] || (coarse && coarse[dst + k] !== coarse[src + k])) break
      }
      if (k === 6) break
      slot = (slot + 1) & (capacity - 1)
    }
    if (!slots[slot]) {
      slots[slot] = end + 1
      for (let k = 0; k < 6; k++) {
        vertices[end] = vertices[src + k]
        if (coarse) coarse[end] = coarse[src + k]
        end++
      }
    }
    indices[i] = (slots[slot] - 1) / 6
  }
  return { vertices: vertices.subarray(0, end), coarse: coarse?.subarray(0, end), indices }
}
export function submitInstances(o, count) {
  gl.bindVertexArray(o.v)
  if (o.indices) gl.drawElementsInstanced(gl.TRIANGLES, o.n, gl.UNSIGNED_SHORT, 0, count)
  else gl.drawArraysInstanced(gl.TRIANGLES, 0, o.n, count)
}
export function mesh(data, parent = null, profile = false) {
  const { vertices, coarse, indices } = indexCorners(data, parent)
  // Only meshes that have a coarser parent carry the extra attributes.
  const stride = profile ? 19 : parent ? 18 : 17
  let obj = {
    stride,
    casters: 0,
    vertexCount: vertices.length / 6,
    v: gl.createVertexArray(),
    n: data.length / 6,
    b: gl.createBuffer(),
    i: 0,
    u: new Float32Array(16 * stride)
  }
  let x0 = Infinity,
    y0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity,
    z1 = -Infinity
  for (let coords of [vertices, coarse])
    if (coords)
      for (let j = 0; j < coords.length; j += 6) {
        x0 = min(x0, coords[j])
        x1 = max(x1, coords[j])
        y0 = min(y0, coords[j + 1])
        y1 = max(y1, coords[j + 1])
        z0 = min(z0, coords[j + 2])
        z1 = max(z1, coords[j + 2])
      }
  // A canopy may overhang only one side of its model's origin.
  obj.weatherBox = [
    (x1 + x0) * 0.5,
    (y1 + y0) * 0.5,
    (z1 + z0) * 0.5,
    (x1 - x0) * 0.5,
    (y1 - y0) * 0.5,
    (z1 - z0) * 0.5
  ]
  const x = max(-x0, x1),
    y = max(-y0, y1),
    z = max(-z0, z1)
  obj.extentX = x
  obj.extentY = y
  obj.extentZ = z
  gl.bindVertexArray(obj.v)
  obj.vertices = gl.createBuffer()
  gl.bindBuffer(BA, obj.vertices)
  gl.bufferData(BA, vertices, gl.STATIC_DRAW)
  for (let i = 0; i < 6; i++) {
    if (i === 2) gl.bindBuffer(BA, obj.b)
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, i < 2 ? 3 : 4, gl.FLOAT, false, i < 2 ? 24 : stride * 4, i < 2 ? i * 12 : (i - 2) * 16)
    if (i >= 2) gl.vertexAttribDivisor(i, 1)
  }
  gl.enableVertexAttribArray(9)
  gl.vertexAttribPointer(9, 1, gl.FLOAT, false, stride * 4, 64)
  gl.vertexAttribDivisor(9, 1)
  if (profile) {
    gl.enableVertexAttribArray(10)
    gl.vertexAttribPointer(10, 2, gl.FLOAT, false, stride * 4, 68)
    gl.vertexAttribDivisor(10, 1)
  }
  if (parent) {
    if (parent.length !== data.length) throw Error('Invalid geomorph correspondence')
    gl.enableVertexAttribArray(8)
    gl.vertexAttribPointer(8, 1, gl.FLOAT, false, stride * 4, 68)
    gl.vertexAttribDivisor(8, 1)
    obj.coarse = gl.createBuffer()
    gl.bindBuffer(BA, obj.coarse)
    gl.bufferData(BA, coarse, gl.STATIC_DRAW)
    for (let i = 6; i <= 7; i++) {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, (i - 6) * 12)
    }
  }
  if (indices) {
    obj.indices = gl.createBuffer()
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, obj.indices)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW)
  }
  items.push(obj)
  return obj
}
export function tri(out, a, b, c, n) {
  if (!n) {
    let x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2],
      u = c[0] - a[0],
      v = c[1] - a[1],
      w = c[2] - a[2]
    n = [y * w - z * v, z * u - x * w, x * v - y * u]
  }
  out.push(...a, ...n, ...b, ...n, ...c, ...n)
}
export function quad(out, a, b, c, d, n) {
  tri(out, a, b, c, n)
  tri(out, c, d, a, n)
}
export function prism(points, indices, profile = false) {
  let o = [],
    A = points.map(([x, y]) => [x, y, 0.5]),
    B = points.map(([x, y]) => [x, y, -0.5])
  for (let i = 0; i < A.length; i++) {
    let j = (i + 1) % A.length
    quad(o, A[i], B[i], B[j], A[j])
    if (i > 0 && j > 0 && !indices) {
      tri(o, A[0], A[i], A[j], [0, 0, 1])
      tri(o, B[0], B[j], B[i], [0, 0, -1])
    }
  }
  if (indices)
    for (let [i, j, k] of indices) {
      tri(o, A[i], A[j], A[k], [0, 0, 1])
      tri(o, B[i], B[k], B[j], [0, 0, -1])
    }
  return mesh(o, null, profile)
}
// Separate streams let the same box shape serve three different passes.
const unitBox = () =>
  prism([
    [0.5, 0.5],
    [-0.5, 0.5],
    [-0.5, -0.5],
    [0.5, -0.5]
  ])
export const cube = unitBox(),
  skyHull = unitBox(),
  cloudCell = unitBox()
function roundedPrism() {
  const points = []
  for (let i = 0; i < 4; i++)
    for (let j = 0; j <= 5; j++) {
      const t = half * (i + j / 5)
      points.push([0.25 * ((i === 0 || i === 3 ? 1 : -1) + cos(t)), 0.25 * ((i < 2 ? 1 : -1) + sin(t))])
    }
  return prism(points, null, true)
}
const curvedBlock = roundedPrism()
export function lathe(rings, N = 12, smooth = false, profile = false) {
  let a = []
  function pt(j, i) {
    let [y, r] = rings[j],
      t = (i * TAU) / N
    return [sin(t) * r, y, cos(t) * r]
  }
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < N; i++) {
      let A = pt(j, i),
        B = pt(j, i + 1),
        C = pt(j + 1, i + 1),
        D = pt(j + 1, i)
      if (smooth) {
        for (let p of [A, B, C, C, D, A]) a.push(...p, ...p)
      } else {
        if (rings[j][1]) tri(a, A, B, C)
        if (rings[j + 1][1]) tri(a, C, D, A)
      }
    }
  return mesh(a, null, profile)
}
const tubeCache = {}
export function tubeGeom(n) {
  return (tubeCache[n] ??= lathe(
    [
      [-0.5, 0],
      [-0.5, 0.5],
      [0.5, 0.5],
      [0.5, 0]
    ],
    n,
    false,
    true
  ))
}
export function globe(n, smooth) {
  let a = []
  for (let i = 0; i <= n; i++) {
    let t = (PI * i) / n - half
    a.push([0.5 * sin(t), i && i < n ? 0.5 * cos(t) : 0])
  }
  return lathe(a, n * 2, smooth)
}
export const skyGlobe = globe(24, true)
export const sphere = globe(7, true),
  rock = globe(4, false),
  gem = globe(3, false)
export function transform(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  let a = cos(rx),
    b = sin(rx),
    c = cos(ry),
    d = sin(ry),
    e = cos(rz),
    f = sin(rz),
    m = M,
    o = []
  for (let i = 0; i <= 8; i += 4) {
    let u = m[i],
      v = m[i + 1],
      w = m[i + 2],
      p = u * e + v * f,
      q = v * e - u * f,
      h = p * d + w * c
    o.push((p * c - w * d) * sx, (q * a + h * b) * sy, (h * a - q * b) * sz, u * x + v * y + w * z + m[i + 3])
  }
  return o
}
export function at(x, y, z, rx, ry, rz, fn, sx = 1, sy = sx, sz = sx) {
  let m = M
  M = transform(x, y, z, rx, ry, rz, sx, sy, sz)
  fn()
  M = m
}
// Draw fading instances over the opaque scene in depth bands. Each mesh
// reuses its existing VAO and streams only the visible instance records.
const translucent = [[], [], [], []]
// A 24-slot ring covers the visible stretch, including projecting piers.
// Store only the rigid fittings in each 10 m bay. The camera-relative
// translation, current fade, shadows and reflections are reapplied on
// every draw. Moving subjects and adaptive meshes stay out of this path.
export function sceneryBays() {
  const slots = []
  return (s, variant, build) => {
    const m = M
    if (buildingBay || abs(m[0]) !== 1 || m[5] !== 1 || m[10] !== 1) return build()
    const n = floor(s / 10) % 24
    let slot = slots[n]
    if (
      !slot ||
      slot.s !== s ||
      slot.variant !== variant ||
      slot.seed !== seed ||
      slot.origin !== m[3] ||
      slot.sign !== m[0]
    ) {
      const prior = occlusion
      slot = slots[n] = { s, variant, seed, origin: m[3], sign: m[0], parts: [] }
      buildingBay = new Map()
      M = m.slice()
      M[7] = M[11] = occlusion = 0
      try {
        build()
        for (const [mesh, { i, u }] of buildingBay) slot.parts.push({ mesh, data: u.subarray(0, i) })
        slot.end = seed
      } finally {
        buildingBay = null
        M = m
        occlusion = prior
      }
    }
    seed = slot.end
    for (let k = 0; k < slot.parts.length; k++) {
      const { mesh, data } = slot.parts[k],
        o = occlusion ? fadingBatch(mesh) : mesh
      const end = o.i + data.length
      if (end > o.u.length) {
        const buffer = new Float32Array(max(end, o.u.length * 2))
        buffer.set(o.u)
        o.u = buffer
      }
      const a = o.u,
        y = m[7],
        z = m[11]
      a.set(data, o.i)
      for (let j = o.i; j < end; j += o.stride) {
        a[j + 7] += y
        a[j + 11] += z
        a[j + 16] = occlusion
      }
      o.i = end
    }
  }
}
function fadingBatch(o) {
  o.layers ??= []
  const b = (o.layers[layer] ??= { mesh: o, stride: o.stride, i: 0, u: new Float32Array(o.stride * 4) })
  if (!b.i) translucent[layer].push(b)
  return b
}
export function draw(o, x, y, z, w, h, l, c, g = 0, collapse = 0, px = 0, py = 0) {
  if (!w || !h || !l || occlusion >= 1) return
  if (buildingBay) {
    let bucket = buildingBay.get(o)
    if (!bucket) {
      // Tagged loose parts are often only one or two instances.
      const capacity = fractureFrames && fractureFrames.length > 1 ? 2 : 8
      bucket = { stride: o.stride, i: 0, u: new Float32Array(o.stride * capacity) }
      buildingBay.set(o, bucket)
    }
    o = bucket
  } else if (occlusion) o = fadingBatch(o)
  if (o.i === o.u.length) {
    let a = new Float32Array(o.i * 2)
    a.set(o.u)
    o.u = a
  }
  let a = o.u,
    p = o.i,
    m = M
  for (let j = 0; j < 12; j += 4) {
    let u = m[j],
      v = m[j + 1],
      r = m[j + 2]
    a[p++] = u * w
    a[p++] = v * h
    a[p++] = r * l
    a[p++] = u * x + v * y + r * z + m[j + 3]
  }
  a[p++] = (c >> 16) / 255
  a[p++] = ((c >> 8) & 255) / 255
  a[p++] = (c & 255) / 255
  a[p++] = g + animalPass + suitLight
  a[p++] = occlusion + laneSubject
  if (o.stride === 18) a[p++] = collapse
  if (o.stride === 19) {
    a[p++] = px
    a[p++] = py
  }
  o.i = p
}
export const box = (x, y, z, w, h, d, c, g) => draw(cube, x, y, z, w, h, d, c, g)
export const ball = (x, y, z, w, h, d, c, g) => draw(sphere, x, y, z, w, h, d, c, g)
export const stone = (...p) => boulder(...p)
export function round(x, y, z, w, h, d, r, c, g = 0) {
  draw(curvedBlock, x, y, z, w, h, d, c, g, 0, min(0.495, r / w), min(0.495, r / h))
}
export function cyl(x, y, z, w, h, c, t = 1, n = 10, g = 0) {
  draw(tubeGeom(n), x, y, z, w, h, w, c, g, 0, -1, t)
}
export function beam(a, b, w, c, shape = cube, d = w, g = 0, taper = 1) {
  let x = b[0] - a[0],
    y = b[1] - a[1],
    z = b[2] - a[2],
    l = sqrt(x * x + y * y + z * z),
    m = M
  M = transform(a[0] + x * 0.5, a[1] + y * 0.5, a[2] + z * 0.5, atan2(sqrt(x * x + z * z), y), atan2(x, z), 0)
  draw(shape, 0, 0, 0, w, l, d, c, g, 0, -1, taper)
  M = m
}
export function rod(a, b, w, c, t = 1, n = 8, g = 0) {
  beam(a, b, w, c, tubeGeom(n), w, g, t)
}
// Leave the opening bends untouched. Beyond this design speed, longer
// curves limit the rate of heading changes without moving any station
// when a boost starts or ends. d(station)/ds = min(1, turnSpeed/v).
const turnSpeed = 94
function roadStation(s, v) {
  const extra = max(0, v - turnSpeed)
  return s - (extra * extra) / (2 * acceleration)
}
function turnScale(s = D, v = speedAt(s)) {
  return (0.79 + 0.21 * step(35, 110, s)) * (1 - 0.52 * step(56, 130, v))
}
export let cam = { x: 0, y: 3.3, z: 6, pitch: 0.23, fov: 1, roll: 0 },
  pal = { sky: 0x008df4, haze: 0xfff5cf, light: 0xffffff }
// Snap the shadow projection to the light's texel grid in course space.
// This keeps shadows on rails and trees steady as the floating origin moves.
function shadowGrid(axis, x) {
  const texel = 46 / ss,
    dist = axis[0] * x + axis[1] * trackY - axis[2] * (D + 13)
  return dist - Math.round(dist / texel) * texel
}
// Horizontal course profile and its unit tangent. This is the CPU
// counterpart of roadFrame() in the vertex shader.
export function roadFrame(s, out = {}) {
  const v = sqrt(max(1, startSpeed ** 2 + 2 * acceleration * (s - startD)))
  const a = clamp((s - 35) / 75),
    b = clamp((v - 56) / 74)
  const u = roadStation(s, v),
    k = turnScale(s, v)
  const f = 9.7 * sin(u * 0.022) + 3.51 * sin(u * 0.041)
  // The two amplitude ramps are disjoint. Include the rate of change of
  // the phase as well as the amplitude when finding the tangent.
  const change = 0.0168 * a * (1 - a) - ((3.12 / 74) * acceleration * b * (1 - b)) / v
  const slope = k ? k * min(1, turnSpeed / v) * (0.2134 * cos(u * 0.022) + 0.14391 * cos(u * 0.041)) + change * f : 0
  out.x = -k * f
  out.c = 1 / sqrt(1 + slope * slope)
  out.s = slope * out.c
  out.flat = !k
  return out
}
// Lamp halos are integrated along the same world rays as clouds. Sample
// each bracket at its actual station, including the raised Arcade deck.
const bulbRays = new Float32Array(30)
function bindAtmosphere(b) {
  const x = b.x + b.c * cam.x + b.s * cam.z,
    z = b.c * cam.z - b.s * cam.x
  uniform('airOrigin', [x, z - D, skyState.blackout || 0])
  uniform('disc', skyState.disc)
  uniform('aurora', skyState.aurora)
  const grid = skyState.grid > 0
  if (grid ? skyState.grid <= 0.01 : skyState.lamps[0] <= 0.14 || skyState.lamps[1] >= 14) return
  const offset = grid ? 15 : 5,
    spacing = grid ? 40 : 10
  const first = Math.ceil((D - z - offset) / spacing) * spacing + offset
  const width = grid ? 5.936 : 4.962
  let i = 0
  for (let s = first; s < first + (grid ? 80 : 50); s += spacing) {
    const r = roadFrame(s),
      y = height(s) - trackY + (grid ? 8.309 : 4.689) - cam.y
    const hidden = grid && stageAt(s)
    for (const a of signs) {
      bulbRays[i++] = r.x + r.c * a * width - x
      bulbRays[i++] = hidden ? 500 : y
      bulbRays[i++] = D - s - r.s * a * width - z
    }
  }
  uniform('bulbRay[0]', bulbRays)
}
export function bindProjection(v) {
  uniform('heading', [v.x, v.c, v.s])
  const v0 = speedAt(D),
    u = roadStation(D, v0)
  uniform('curve', [mod(u * 0.022, TAU), mod(u * 0.041, TAU), D])
  uniform('design', [v0, 2 * acceleration, turnSpeed])
}
// Compute each half-metre cell once for conservative visibility tests.
// The shader always uses the exact station, including fractional motion.
const bendCache = Array.from({ length: 2048 }, () => ({ stamp: 0 }))
let viewStamp = 0
function viewBounds() {
  const f = cos(cam.pitch),
    t = sin(cam.pitch),
    c = cos(cam.roll),
    r = sin(cam.roll)
  const tan = Math.tan(cam.fov * 0.5),
    basis = roadFrame(D)
  const flat = basis.flat
  return { f, t, c, r, tan, horizontal: (tan * W) / H, basis, flat, stamp: ++viewStamp }
}
function visibleInstances(o, batch, v, cast) {
  const a = batch.u,
    stride = o.stride
  const shadowLimit = cast ? o.casters : 0
  const X = o.extentX,
    Y = o.extentY,
    Z = o.extentZ
  const side = skyState.side,
    up = skyState.up
  let size = 0,
    shadows = 0
  for (let i = 0; i < batch.i; i += stride) {
    const x = a[i + 3],
      y = a[i + 7],
      z = a[i + 11],
      g = a[i + 15]
    const bank = o === cloudCell
    const sky = g < -1.38 || (bank && g > 1.35)
    const curved = !sky && !v.flat,
      B = v.basis,
      ax = abs(x)
    let px = x,
      pz = z
    if (curved) {
      px -= B.x
      if (bank || ax < 64) {
        const index = Math.round(z * 2),
          p = bendCache[index & 2047]
        if (p.stamp !== v.stamp || p.index !== index) {
          roadFrame(D - index * 0.5, p)
          p.stamp = v.stamp
          p.index = index
        }
        if (bank) px += p.x
        else {
          const offset = ax < 10 ? x : x * (1 - step(10, 32, ax))
          px += p.x * (ax < 20 ? 1 : 1 - step(20, 64, ax)) + offset * (p.c - 1)
          pz -= offset * p.s
        }
      }
    }
    const xx = B.c * px - B.s * pz - (sky ? 0 : cam.x),
      dy = y - (sky ? 0 : cam.y)
    const dz = (sky ? 0 : cam.z) - B.s * px - B.c * pz
    const depth = dz * v.f - dy * v.t,
      yy = dy * v.f + dz * v.t
    const sx = abs(v.c * xx - v.r * yy),
      sy = abs(v.r * xx + v.c * yy)
    // A visible centre is already sufficient. Expand to the complete
    // bounds only when an edge could change either clipping decision.
    let visible = g < -1.5 || (depth > 0.11 && sx <= v.horizontal * depth && sy <= v.tan * depth)
    let lx = 0,
      ly = 0,
      shadow = false
    if (i < shadowLimit) {
      lx = abs(px * side[0] + (pz + 13) * side[2])
      ly = abs(px * up[0] + y * up[1] + (pz + 13) * up[2])
      shadow = lx <= 23.06 && ly <= 23.06
    }
    if (!visible || (i < shadowLimit && !shadow)) {
      // Bounds cover both mesh resolutions, both ends of a tapered tube
      // and the largest displacement of the animated water surface.
      const t = stride === 19 && a[i + 17] < 0 ? max(1, abs(a[i + 18])) : 1
      const w = (X * abs(a[i]) + Z * abs(a[i + 2])) * t + Y * abs(a[i + 1])
      const h =
        (X * abs(a[i + 4]) + Z * abs(a[i + 6])) * t +
        Y * abs(a[i + 5]) +
        (g > 2.195 && g < 2.205 ? 4 : g > 2.15 && g < 2.24 ? 0.1 : 0)
      const l = (X * abs(a[i + 8]) + Z * abs(a[i + 10])) * t + Y * abs(a[i + 9])
      let wx = w,
        wz = l
      if (curved) {
        if (bank) wx += 0.12
        else if (ax < 64 + w) {
          // Include derivatives across the curved mesh and half-cell
          // rounding of the visibility test's centreline sample.
          wx = (ax + w < 10 ? w : 1.57 * w) + 0.54 * l + 0.18
          wz = (ax + w < 10 ? 0.4 : 0.57) * w + 1.23 * l + 0.08
        }
      }
      if (!visible) {
        const hx = B.c * wx + abs(B.s) * wz + 0.01,
          hz = B.c * wz + abs(B.s) * wx
        const far = depth + hz * v.f + h * abs(v.t) + 0.025
        const hy = h * v.f + hz * abs(v.t)
        visible =
          far > 0.11 &&
          sx <= v.horizontal * far + v.c * hx + abs(v.r) * hy &&
          sy <= v.tan * far + abs(v.r) * hx + v.c * hy
      }
      if (i < shadowLimit)
        shadow =
          lx <= 23.06 + wx * abs(side[0]) + wz * abs(side[2]) &&
          ly <= 23.06 + wx * abs(up[0]) + h * abs(up[1]) + wz * abs(up[2])
    }
    if (shadow) {
      // The two passes can share a single upload while the shadow casters
      // form a prefix of the visible instances. Split only on divergence.
      if (!visible || size !== shadows || o.separate) {
        if (!o.separate) {
          if (!o.depthData || o.depthData.length < shadowLimit) o.depthData = new Float32Array(a.length)
          o.depthData.set(a.subarray(0, shadows))
          o.separate = true
        }
        for (let k = 0; k < stride; k++) o.depthData[shadows + k] = a[i + k]
      }
      shadows += stride
    }
    if (!visible) continue
    if (size !== i) for (let k = 0; k < stride; k++) a[size + k] = a[i + k]
    size += stride
  }
  batch.i = size
  if (cast) o.casters = shadows
}
export function uploadBatch(o, data, length) {
  gl.bindBuffer(BA, o.b)
  gl.bufferData(BA, data.subarray(0, length), gl.DYNAMIC_DRAW)
}
export function flush(ui = false) {
  const active = [],
    cast = !ui && geomDetail > 0.132,
    view = ui ? null : viewBounds()
  const strength = ui ? 0 : reflectScene(view)
  for (let o of items)
    if (o.i) {
      o.separate = false
      if (!ui) visibleInstances(o, o, view, cast)
      if (o.separate) uploadBatch(o, o.depthData, o.casters)
      else if (o.i) uploadBatch(o, o.u, o.i)
      if (o !== skyHull) active.push(o)
    }
  // Let solid scenery fill the depth buffer before shading the sky.
  // Clouds, glass and spray still blend over the finished background.
  if (skyHull.i) active.push(skyHull)
  for (let pass of ui ? [2] : cast ? [1, 0] : [0]) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, pass === 1 ? fb : null)
    gl.viewport(0, 0, pass === 1 ? ss : canvas.width, pass === 1 ? ss : canvas.height)
    gl.clear(gl.DEPTH_BUFFER_BIT | (pass === 0 ? gl.COLOR_BUFFER_BIT : 0))
    used = pass === 1 ? depthShader : mainShader
    gl.useProgram(used)
    if (pass !== 2) bindWash(pass === 1)
    if (pass === 0) {
      uniform('fieldTime', uiState.mode === 'shields' ? shieldTime : time)
      uniform('backspin', [rewindPower(), reel.age, 0])
    }
    uniform('mirrorMap', 3)
    uniform('capture', [1 / canvas.width, 1 / canvas.height, strength])
    uniform('vapour', 2)
    uniform('surfaceMap', 1)
    uniform('hasMaterial', materialTexture ? 1 : 0)
    if (view) bindProjection(view.basis)
    uniform('immersed', skyState.submerged)
    if (pass === 0) {
      uniform('approachLight', step(52, 126, speed))
      const glow = railHeat.power > 0 ? railHeat : exhaustLight
      uniform('pipePower', glow.power)
      if (glow.power) {
        uniform('leftPipe', glow.left)
        uniform('rightPipe', glow.right)
      }
    }
    if (!ui) {
      uniform('frontBeam', beams[0])
      uniform('backBeam', beams[1])
    }
    uniform('pass', pass)
    uniform('eye', [cam.x, cam.y, cam.z])
    uniform('screen', [2 / W, 2 / H, cam.roll])
    uniform('view', [cam.pitch, 1 / Math.tan(cam.fov / 2), W / H])
    if (pass !== 2)
      uniform('gridOffset', [shadowGrid(skyState.side, view.basis.x), shadowGrid(skyState.up, view.basis.x), 0])
    uniform('solar', skyState.sun)
    uniform('lightSide', skyState.side)
    uniform('lightUp', skyState.up)
    uniform('hemi', skyState.hemi)
    uniform('groundLight', skyState.ground)
    uniform('locals', skyState.lamps)
    uniform('region', skyState.region)
    uniform('airData', skyState.airData)
    if (pass === 0) bindAtmosphere(view.basis)
    uniform('climate', [skyState.day, skyState.wet, geomDetail])
    uniform('storm', skyState.storm || [0, 0, 0])
    if (pass === 0) {
      // Traffic keeps its full sightline. On the Coast the far deck can
      // otherwise appear as a rectangle before its banks come into view.
      const k = step(103, 170, speed),
        sec = section(D)
      uniform('laneVisibility', runState.expedition ? [k, k, -1] : [k, k * step(0, 96, sec.u), sec.end])
    }
    uniform('cloudDeck', skyState.deck || [0, 0, 1])
    uniform('flow', [D % 64000, time, trackY % 8192])
    const fall = runner.fall ? tumbleContact : null,
      pose = posture(D)
    uniform('contactPoint', fall ? [fall.x, fall.y, fall.z] : [runner.x, 0, 0])
    uniform('riderContact', [
      runner.x,
      fall ? fall.weight : 1 - clamp(runner.jump + pose.hop + pose.air),
      runner.shield || uiState.mode === 'shields' ? 1 : 0.3 * step(0, 0.36, runner.inv)
    ])
    uniform('sky', rgb(pal.sky))
    uniform('haze', rgb(pal.haze))
    uniform('sunlight', rgb(pal.light))
    uniform('shadowStep', cast ? 1 / ss : 0)
    for (let o of active) {
      if (o === seaGlass || o === shieldGlass) continue
      let count = pass === 1 ? o.casters : o.i
      if (!count) continue
      if (pass === 0 && o.separate) uploadBatch(o, o.u, count)
      submitInstances(o, count / o.stride)
    }
    if (pass === 0) {
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      // Powder and the shield test against the opaque world without
      // masking each other. Keeping discard out of the main shader lets
      // opaque fragments benefit from early depth rejection.
      for (const group of translucent) {
        if (group === translucent[2]) gl.depthMask(false)
        // Draw the water between the submerged wake and the air-side spray.
        if (group === translucent[3] && seaGlass.i) submitInstances(seaGlass, seaGlass.i / seaGlass.stride)
        for (const batch of group) {
          const o = batch.mesh
          visibleInstances(o, batch, view, false)
          if (!batch.i) continue
          if (o === cloudCell) {
            // At most a few dozen banks. Sort their offsets, then copy the
            // complete transforms far to near without sorting other effects.
            const order = [],
              u = batch.u,
              stride = o.stride
            for (let i = 0; i < batch.i; i += stride) order.push(i)
            order.sort((a, b) => (u[b + 15] > 1.35) - (u[a + 15] > 1.35) || u[a + 11] - u[b + 11])
            if (!o.sorted || o.sorted.length < u.length) o.sorted = new Float32Array(u.length)
            for (let i = 0; i < order.length; i++) o.sorted.set(u.subarray(order[i], order[i] + stride), i * stride)
            batch.u = o.sorted
            o.sorted = u
            gl.depthMask(false)
          }
          uploadBatch(o, batch.u, batch.i)
          submitInstances(o, batch.i / o.stride)
          if (o === cloudCell && group !== translucent[2]) gl.depthMask(true)
          batch.i = 0
        }
        group.length = 0
      }
      if (shieldGlass.i) submitInstances(shieldGlass, shieldGlass.i / shieldGlass.stride)
      gl.depthMask(true)
      gl.disable(gl.BLEND)
    }
  }
  for (let o of active) {
    o.i = 0
    o.casters = 0
  }
}
export function sealShadows() {
  for (let o of items) o.casters = o.i
}
