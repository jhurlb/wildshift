'use strict'
// Surface gradients share the three gravity waves sampled by waveY() for
// boat motion. Only the short, wind-driven capillaries are shader detail.
// Height and direction of the bore correspond to boreLevel in surf.js.
// A single face peels along one shoulder. The opposite shoulder trails
// behind the board. The wash rides the wave instead of the riverbed.
export const boreVertex = `
uniform vec3 boreBounds,boreShape;
float peel(float x){
 return smoothstep(.01,.929,sign(x)*boreShape.x);
}
float boreLip(float x){
 float reach=smoothstep(3.4,8.47,abs(x))*peel(x);
 return boreShape.z-.39*boreShape.x*x-reach*(9.38+1.64*boreShape.y);
}
vec3 breakingWater(vec2 p){
 float x=p.x,z=p.y,bank=abs(x);
 float entry=smoothstep(0.,24.,boreBounds.x-z);
 float exit=smoothstep(0.,39.,boreBounds.y+z);
 float band=entry*exit;
 float side=boreShape.x,set=boreShape.y,skew=side*x;
 float rim=smoothstep(3.46,6.49,bank)*(1.-smoothstep(7.13,11.66,bank));
 float wall=rim*(.057+.943*peel(x));
 float dz=z-boreLip(x);
 float sheet=z+3.48+.381*skew;
 float front=.5+.5*sheet*inversesqrt(68.+sheet*sheet);
 float crest=1./(1.+dz*dz*(.031+.019*wall));
 float shoulder=(.467+2.328*wall)*set*crest;
 float level=(-.254+.487*front+shoulder)*(1.-smoothstep(9.,17.8,bank));
 float white=crest*crest*(.409+.969*wall)*set;
 return vec3(band*level,band*white,band*(.093+.49*front+.27*wall));
}
// Project a short folded sheet over the lip on the breaking side. Vary
// its throw along the seam and over time so the edge breaks in patches.
vec3 turnOver(float x,float u){
 float z=boreLip(x),b=abs(x),t=flow.y;
 float h=breakingWater(vec2(x,z)).x;
 float cut=smoothstep(4.36,5.76,b)*(1.-smoothstep(7.14,8.39,b));
 float open=smoothstep(.25,.91,peel(x))*smoothstep(32.,70.,boreBounds.x)*smoothstep(45.,77.,boreBounds.y);
 float wave=.17*sin(4.63*b+2.87*t)+.112*sin(15.51*b-5.06*t)+.074*sin(11.71*b+4.9*t);
 float power=cut*open*boreShape.y;
 float v=1.-abs(2.*u-1.),lift=sin(v*3.14159),back=sin(6.283185*u);
 float reach=(v*v*(3.-2.*v)+.07*lift)*power*(.71+.63*wave);
 float trough=breakingWater(vec2(x-sign(x)*reach*.951,z-1.29*reach)).x;
 float y=mix(h,trough,v*v)-.416+(.566*lift+.179+wave*(.73+.496*lift))*power;
 y+=.111*back*power;
 return vec3(x-sign(x)*reach*.951,y,z-1.29*reach);
}
`
export const waterShader = `
uniform highp sampler2D mirrorMap;
uniform vec3 capture,stern,trailA,trailB,trailC,boreBounds;
float wash(vec2 p,vec2 detail,float bubbles){
 float z=world.z;
 if(z<.32||z>7.||z<stern.z-.39)return 0.;
 float v=clamp((z-1.)*.5,0.,3.);
 vec3 trace=v<1.?mix(stern,trailA,v):v<2.?mix(trailA,trailB,v-1.):mix(trailB,trailC,v-2.);
 float age=clamp(z-1.,0.,6.);
 float x=abs(p.x-trace.x+detail.x*.58);
 float spread=.39+age*.134+.045*trace.y;
 float side=1.-smoothstep(.049,.26+age*.058,abs(x-spread+.36*detail.y));
 float main=1.-smoothstep(.076,.47+age*.104,x);
 float churn=textureLod(vapour,vec3(p.x*6.,p.y*3.3,flow.y*.86),.78).r;
 float line=(.78*side+.66*main)*smoothstep(.24,.671,churn+.81*(bubbles-.446));
 return clamp(line*1.33,0.,.98)*smoothstep(stern.z-.39,stern.z+.4,z)*(1.-smoothstep(3.,7.,age));
}
vec4 reflectionAt(vec2 distortion){
 vec2 uv=gl_FragCoord.xy*capture.xy+distortion;
 vec2 edge=smoothstep(vec2(0.),vec2(.044),min(uv,1.-uv));
 vec4 sampleColor=textureLod(mirrorMap,uv,0.);
 sampleColor.a*=edge.x*edge.y*capture.z;
 return sampleColor;
}
vec2 chop(vec2 position,float t,float d,float rough){
 // Drift the two wave trains in different directions. Trilinear mips
 // filter the smallest ripples as the surface flattens at grazing angles.
 vec2 a=vec2(dot(position,vec2(.193,.051)),dot(position,vec2(-.11,.487)));
 vec2 b=vec2(dot(position,vec2(.39,-.224)),dot(position,vec2(.37,.73)));
 float lod=clamp(log2(1.+d*d*.008),0.,5.);
 vec3 drift=vec3(.027,-.084,.011)*t;
 float slopes=textureLod(vapour,vec3(a,.291)*.673+drift,lod).r;
 float crossChop=textureLod(vapour,vec3(b,.43)*.54-drift.zxy,lod).r;
 float crosswind=textureLod(vapour,vec3(a*1.76,.51)+drift*1.76,lod+.78).r;
 float narrow=textureLod(vapour,vec3(position*vec2(.718,2.48),.19)+drift*3.,lod+1.).r;
 return vec2(.86*crossChop-.49*slopes-.185,.88*slopes+.46*crossChop+.51*crosswind-.925+.87*(narrow-.5))*rough;
}
vec4 seaShade(vec3 p,vec3 dir,float d,float g,vec3 lit,float sh,float lamp,float fog,float opacity){
 float t=flow.y,x=p.x,z=p.z;
 bool bore=g>2.195&&g<2.205;
 bool coast=g<2.095;
 bool breaker=g>2.105&&g<2.107;
 float outlet=world.z+boreBounds.y;
 float fan=bore?smoothstep(5.6,10.905,x)*(1.-smoothstep(0.,48.,outlet)):0.;
 float beach=(g>2.101&&g<2.104||g>2.17&&g<2.19||breaker)?1.:fan;
 float wet=climate.y,day=climate.x;
 float close=1.-smoothstep(14.,84.,d);
 // Follow the drift of water on the face. Keep the slower ripples in
 // the channel independent of the foam and the high-speed scenery.
 vec2 current=p.xz;
 if(bore&&fan<.98){
  current.y=world.z-2.43*t+.21*x;
  z=current.y;
 }
 vec3 phase=vec3(.89*x+.71*z+2.44*t,1.44*x-1.22*z+3.54*t,3.03*x+2.19*z+5.33*t);
 vec2 grad=vec2(.89,.71)*.049*cos(phase.x)
          +vec2(1.44,-1.22)*.029*cos(phase.y)
          -vec2(3.03,2.19)*.014*sin(phase.z);
 vec2 fine=chop(current,t,d,.64+.58*wet);
 vec2 slope=grad+fine*(.14+.48*close);
 vec2 fast=vec2(dot(current,vec2(.69,3.8)),dot(current,vec2(-3.91,1.31)));
 float capillary=textureLod(vapour,vec3(fast*.61,flow.y*.053)+vec3(.131,.14,.0)*t,1.71+3.77*smoothstep(7.,31.,d)).r-.5;
 slope+=vec2(.54,1.)*capillary*close*.39;
 vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
 if(bore||breaker){
  vec3 face=normalize(normal);
  vec3 tilted=normalize(face+vec3(-slope.x,.0,-slope.y)*mix(.93,.338,close));
  float tilt=breaker?smoothstep(.044,.29,local.y):smoothstep(0.,8.,boreBounds.x-world.z)*(1.-fan);
  N=normalize(mix(N,tilted,tilt));
 }
 vec3 r=reflect(dir,N);
 if(g>2.21&&immersed>.999){
  float crest=.44*sin(phase.x)+.377*sin(phase.y)+.19*cos(phase.z);
  float alpha=opacity*.994*smoothstep(.06,.704,d)*(1.-smoothstep(65.,123.,d));
  return vec4(underSurface(dir,p,d,N,crest,fine),alpha);
 }
 float ndv=clamp(abs(dot(dir,N)),.001,1.);
 float f=.034+.91*pow(1.-ndv,4.45);
 float inlet=mix(13.4-abs(x),x-11.49,beach);
 float shallow=coast?0.:1.-smoothstep(.18,mix(10.9,8.2,beach),inlet+fine.y*5.);
 vec3 deep=mix(vec3(.006,.317,.381),vec3(.039,.656,.569),shallow);
 if(bore||g>2.21){
  float mist=bore?smoothstep(.21,1.35,local.y):0.;
  float ramp=bore?1.-fan:1.-smoothstep(0.,36.,world.z+reefEnds.y);
  vec3 channel=mix(vec3(.014,.238,.265),vec3(.048,.57,.493),.22+.42*mist+.22*shallow);
  deep=mix(deep,channel,ramp);
  if(bore){
   float bar=1.-smoothstep(4.,53.,outlet+1.73*sin(phase.x)+fine.y*4.1);
   deep=mix(deep,vec3(.086,.617,.619),bar*.63*(1.-fan));
  }
 }
 if(coast)deep=vec3(.038,.187,.251);
 float ridge=.44*sin(phase.x)+.377*sin(phase.y)+.19*cos(phase.z);
 vec3 scatter=deep*(.75*lit+.28*hemi)*(.96+.15*ridge+.21*fine.x);
 scatter+=vec3(.016,.143,.129)*hemi*sh*smoothstep(.06,.85,ridge)*(.48+.52*shallow);
 vec3 env=atmosphere(r);
 float glimmer=pow(max(0.,dot(r,normalize(vec3(.149,.29,-.931)))),13.);
 env+=vec3(.063,.132,.201)*glimmer*(1.-day);
 float skyBand=smoothstep(-.083,.26,r.y);
 env=mix(haze*.75,env,skyBand);
 env+=.103*hemi*skyBand*(.5+fine.y);
 if(!coast)env=mix(env,hemi*vec3(.12,.206,.229),.51*(1.-skyBand)*region.z*(1.-beach));
 vec4 reflected=vec4(0.);
 if(capture.z>.001){
  vec2 distortion=vec2((N.x+.087*capillary)*.092,(N.z+.19*capillary)*.21)*mix(.42,1.,close);
  reflected=reflectionAt(distortion);
  env=mix(env,reflected.rgb,reflected.a);
 }
 float weight=clamp(.12+.76*f+reflected.a*.26,.0,.91);
 vec3 water=mix(scatter,env,weight);
 vec3 lightRay=normalize(vec3(solar.x,mix(.037,.079+abs(solar.y-.172)*.41,day),solar.z));
 float glint=max(0.,dot(r,lightRay));
 vec3 sparkle=sunlight*(.26*pow(glint,64.)+1.76*pow(glint,788.));
 water+=sparkle*sh*cloudDeck.z*(1.-wet*.68)*(.53+.47*day);
 float flicker=smoothstep(.114,.28,capillary+.48*fine.y+.098*ridge);
 water+=sh*hemi*(.59*glimmer+.158)*flicker*(.22+.78*close);
 water+=hemi*vec3(.52,.81,.978)*(.121*fine.y+.65*capillary*.11)*close;
 // Broken foam marks steep shoulders, not every undulation of the sea.
 float froth=textureLod(vapour,vec3(current*.81,t*.131),1.46).r;
 float caps=smoothstep(.827,1.11,.56*ridge+froth*.62+.71*abs(fine.y)+.52*capillary);
 if(beach>.001){
  float front=x-11.93+.57*sin(.59*z+1.44*t)+.127*cos(z*1.9-t)+.64*fine.x;
  caps+=beach*(bore?1.-smoothstep(0.,6.,outlet):1.)*(1.14*(1.-smoothstep(.042,.28,abs(front)))+.63*(1.-smoothstep(.08,.42,abs(front-1.4+.35*ridge))));
  water=mix(water,vec3(.059,.61,.563)*hemi,.55*shallow*beach);
  caps+=beach*(bore?1.-smoothstep(0.,6.,outlet):1.)*smoothstep(.27,.58,froth+.29*ridge)*(1.-smoothstep(0.,1.31,abs(front)));
 }
 if(!coast&&beach<1.){
  caps+=.26*shallow*(1.-beach)*smoothstep(.49,.8,froth+ridge*.23);
 }
 water=mix(water,.81*hemi+.21*sunlight,clamp(caps*(.41+wet*.15+.42*shallow)*close,0.,.91));
 if(breaker){
  // The turned lip and the face share a translucent green shoulder.
  // White water follows the actual crest, then shreds down its front.
  float face=local.y+.105*ridge+.437*(froth-.5);
  float rim=smoothstep(.62,.94,face);
  float spray=smoothstep(.40,.85,face)*smoothstep(.25,.73,froth+.33*fine.y);
  vec3 glass=vec3(.053,.721,.652)*hemi*(.77+.32*fine.y);
  water=mix(water,glass,.52*smoothstep(.09,.792,face));
  water=mix(water,vec3(.76,.93,.91)*hemi+.28*sunlight,.95*max(rim,spray));
 }
 if(g>2.087&&g<2.091){
  // A thin lace of wash on the submerged perimeter. Let the edge
  // dissolve back to the surrounding waves between arriving crests.
  float pulse=.5+.5*sin(x*1.13+z*.85+t*2.71+2.6*froth);
  float front=local.y-.26*fine.y-.257*pulse-.261*froth;
  float lace=smoothstep(.36,.76,.79*froth+.38*pulse+.116*ridge);
  float surf=(1.-smoothstep(.021,.472,front))*(.33+.67*lace);
  water=mix(water,mix(hemi*vec3(.27,.769,.749),hemi+sunlight*.29,lace),surf*close*smoothstep(.12,.45,climate.z));
 }
// Disturbed plankton lights up on the steep sides of the flooded
// caldera. The last bay tile and the reef skin share the same field.
 if(g>2.15&&g<2.17||g>2.21||bore){
  float entry=-world.z-reefEnds.x,shore=reefEnds.y+world.z;
  float inlet=1.-smoothstep(12.,69.,abs(entry));
  float outlet=1.-smoothstep(4.,36.,abs(shore));
  if(inlet>.001||outlet>.001){
   float crest=fine.x+.68*fine.y+.57*ridge;
   float bank=abs(x+.43*crest+.29*sin(.346*z+t));
   float swell=textureLod(vapour,vec3(.122*x,.073*z,t*.041),2.13).r;
   float edge=bank+3.86*(swell-.5);
   float flank=smoothstep(3.58,7.61,edge)*(1.-smoothstep(9.4,14.1,edge));
   float stria=textureLod(vapour,vec3(p.xz*vec2(2.1,.651),.194*t),.93+2.3*(1.-close)).r;
   float salt=smoothstep(.29,.72,.51*froth+.49*stria+.37*crest);
   float foam=flank*(.08+.92*salt)*(.19+.84*smoothstep(.27,.78,swell+.23*crest));
   float glints=smoothstep(.51,.75,.39*stria+.43*froth+.256*crest+.28*capillary);
   vec3 live=vec3(.024,.849,.796)*(1.-.74*day);
   water+=live*inlet*(.57*foam+.31*glints)*(.33+.67*close);
   // Broken standing ripples arrive below the sill. Carry their
   // whiteness into the existing crest without covering its shoulders.
   float shear=abs(shore+1.73*sin(1.31*x+t)+1.18*crest-.89*abs(x));
   float sill=1.-smoothstep(.21,2.39,shear);
   float run=outlet*(.75*foam+(.106+.59*salt)*sill);
   water=mix(water,hemi*.84+.36*sunlight,clamp(run,0.,.86));
  }
 }
 if(g>2.15&&g<2.17||g>2.21){
  float wake=wash(p.xz,fine,froth);
  vec3 washColor=vec3(.78,.96,.994)*(.49+.494*hemi+.29*capillary);
  float bloom=(1.-smoothstep(2.,63.,abs(world.z+reefEnds.x)))*(1.-day);
  water=mix(water,washColor+vec3(.017,.312,.284)*bloom,wake);
 }
 if(bore){
  // Shear the foam along the river, tearing its perimeter into filaments.
  vec2 uv=vec2(x,world.z-1.426*t+.23*x)+fine*.42;
  float churn=textureLod(vapour,vec3(uv*vec2(1.38,.93),t*.65),.61+3.*(1.-close)).r;
  float lace=textureLod(vapour,vec3(uv*vec2(4.39,2.56),t*1.38),1.12+3.*(1.-close)).r;
  float spume=local.y*.73+local.z*.364+(churn-.5)*1.14+(lace-.5)*.439;
  if(g>2.201){
   // Broken streaks of aerated water wrap over the falling sheet.
   float tear=textureLod(vapour,vec3(.63*x+.12*world.z,world.z*.343+t*.61,local.x*.052),1.81).r;
   spume+=1.1*(tear-.52)+.39*capillary;
  }
  float foam=smoothstep(.435,.874,spume);
  float veil=clamp(.72*local.y+.13*local.z,0.,1.)*(1.-fan);
  water=mix(water,vec3(.028,.703,.586)*(.29*hemi+.76*lit),veil*.54);
  vec3 surf=(.68*hemi+.47*lit)*vec3(.85,.978,1.05)*(.85+.26*lace);
  // Current filaments collect along moving eddies. Keep the calm
  // shallows free of a fixed dashed line between the landing jetties.
  float trail=textureLod(vapour,vec3(.588*x+.042*z,.077*z,t*.182)+fine.x*.076,1.54).r;
  float floss=smoothstep(.555,.742,trail+.266*(churn+froth-1.));
  float currentTrail=floss*(.067+.392*veil)*smoothstep(5.,34.,outlet);
  float wake=wash(current,fine,froth);
  foam=max(foam*close+currentTrail*smoothstep(0.,9.,boreBounds.x-world.z),1.15*wake);
  if(g>2.201){
   // Light through the aerated crest, shaded by the water underneath.
   surf=mix(surf,vec3(.71,.91,.964)*(.54*hemi+.59*sunlight),.72);
   foam=max(foam,.432+.57*lace);
   opacity*=smoothstep(.37,1.01,spume)*(.5+.5*smoothstep(.474,.743,local.z));
  }
  water=mix(water,surf,clamp(foam,0.,.961)*(1.-fan));
  // The wet sand and wash share an oblique swash line. A second
  // retreating rim breaks into lace. Both disappear in the open sea.
  if(outlet<16.&&x<11.){
   float shore=outlet+.38*x-.61*sin(.83*x);
   float land=shore+1.47*fine.x+.26*sin(x*1.62+t*1.21);
   float ramp=(1.-smoothstep(.0,10.,land))*(1.-fan);
   float edge=abs(land-.45-.68*churn+.57*sin(.46*x+1.78*t));
   float rim=abs(land-2.46+.67*churn-.421*sin(.83*x-1.65*t));
   float foam=(1.-smoothstep(.064,1.06,edge))+.47*(1.-smoothstep(.045,.463,rim));
   water=mix(water,vec3(.696,.556,.324)*lit,ramp*.77);
   water=mix(water,surf,clamp(ramp*(.19+foam*(.49+.71*lace)),0.,1.));
  }
 }
 water+=lamp*vec3(.56,.26,.078)*max(0.,ridge+.14);
 float alpha=opacity;
 if(g>2.21){
  float below=smoothstep(-.56,.56,world.y-eye.y);
  vec3 up=underSurface(dir,p,d,N,ridge,fine);
  // One continuous waterline. Blend the solid bay into the clear
  // surface over the actual entry channel, then let it run up the sand.
  float entry=-world.z-reefEnds.x,shore=reefEnds.y+world.z;
  float reveal=smoothstep(.13,17.,entry);
  float depth=shore-.72+.52*sin(x*1.43+t)+.91*fine.y+.27*ridge;
  float mouth=1.-smoothstep(2.,44.,shore);
  float swash=(1.-smoothstep(.29,2.34,depth))*(1.-below)*(1.-mouth);
  float scum=smoothstep(.246,.74,froth+.24*ridge+.26*sin(4.7*depth));
  water=mix(water,hemi+sunlight*.114,swash*(.219+.764*scum));
  float cover=mix(1.,.42+.52*f,reveal);
  // Across the horizon the water reflects the sky almost completely.
  // Fade before high-frequency crests overlap in screen space.
  cover=mix(cover,1.,smoothstep(22.,47.,d));
  cover=mix(max(cover,swash*scum),1.,mouth);
  alpha*=mix(cover,.994,below)*mix(smoothstep(.26,2.55,d),smoothstep(.06,.704,d),below)*(1.-smoothstep(65.,123.,d));
  water=mix(mix(water,haze,max(fog,smoothstep(38.,101.,d))),up,below);
 }
 return vec4(water,alpha);
}
`
