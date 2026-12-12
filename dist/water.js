'use strict';
// Surface gradients share the three gravity waves sampled by waveY() for
// boat motion. Only the short, wind-driven capillaries are shader detail.
const waterShader=`
uniform highp sampler2D mirrorMap;
uniform vec3 capture,stern,trailA,trailB,trailC,reefEnds;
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
 bool coast=g<2.095;
 bool beach=g>2.101&&g<2.104||g>2.17&&g<2.19;
 float wet=climate.y,day=climate.x;
 float close=1.-smoothstep(14.,84.,d);
 vec3 phase=vec3(.89*x+.71*z+2.44*t,1.44*x-1.22*z+3.54*t,3.03*x+2.19*z+5.33*t);
 vec2 grad=vec2(.89,.71)*.049*cos(phase.x)
          +vec2(1.44,-1.22)*.029*cos(phase.y)
          -vec2(3.03,2.19)*.014*sin(phase.z);
 vec2 fine=chop(p.xz,t,d,.64+.58*wet);
 vec2 slope=grad+fine*(.14+.48*close);
 vec2 fast=vec2(dot(p.xz,vec2(.69,3.8)),dot(p.xz,vec2(-3.91,1.31)));
 float capillary=textureLod(vapour,vec3(fast*.61,flow.y*.053)+vec3(.131,.14,.0)*t,1.71+3.77*smoothstep(7.,31.,d)).r-.5;
 slope+=vec2(.54,1.)*capillary*close*.39;
 vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
 vec3 r=reflect(dir,N);
 float ndv=clamp(abs(dot(dir,N)),.001,1.);
 float f=.034+.91*pow(1.-ndv,4.45);
 float inlet=beach?x-11.49:13.4-abs(x);
 float shallow=coast?0.:1.-smoothstep(.18,beach?8.2:10.9,inlet+fine.y*5.);
 vec3 deep=mix(vec3(.006,.317,.381),vec3(.039,.656,.569),shallow);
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
 if(!coast&&!beach)env=mix(env,hemi*vec3(.12,.206,.229),.51*(1.-skyBand)*region.z);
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
 water+=sparkle*sh*(1.-wet*.68)*(.53+.47*day);
 float flicker=smoothstep(.114,.28,capillary+.48*fine.y+.098*ridge);
 water+=sh*hemi*(.59*glimmer+.158)*flicker*(.22+.78*close);
 water+=hemi*vec3(.52,.81,.978)*(.121*fine.y+.65*capillary*.11)*close;
 // Broken foam marks steep shoulders, not every undulation of the sea.
 float froth=textureLod(vapour,vec3(p.xz*.81,t*.131),1.46).r;
 float caps=smoothstep(.827,1.11,.56*ridge+froth*.62+.71*abs(fine.y)+.52*capillary);
 if(beach){
  float front=inlet-.44+.57*sin(.59*z+1.44*t)+.127*cos(z*1.9-t)+.64*fine.x;
  caps+=1.14*(1.-smoothstep(.042,.28,abs(front)))+.63*(1.-smoothstep(.08,.42,abs(front-1.4+.35*ridge)));
  water=mix(water,vec3(.059,.61,.563)*hemi,.55*shallow);
  caps+=smoothstep(.27,.58,froth+.29*ridge)*(1.-smoothstep(0.,1.31,abs(front)));
 }else if(!coast){
  caps+=.26*shallow*smoothstep(.49,.8,froth+ridge*.23);
 }
 water=mix(water,.81*hemi+.21*sunlight,clamp(caps*(.41+wet*.15+.42*shallow)*close,0.,.91));
 if(g>2.087&&g<2.091){
  // A thin lace of wash on the submerged perimeter. Let the edge
  // dissolve back to the surrounding waves between arriving crests.
  float pulse=.5+.5*sin(x*1.13+z*.85+t*2.71+2.6*froth);
  float front=local.y-.26*fine.y-.257*pulse-.261*froth;
  float lace=smoothstep(.36,.76,.79*froth+.38*pulse+.116*ridge);
  float surf=(1.-smoothstep(.021,.472,front))*(.33+.67*lace);
  water=mix(water,mix(hemi*vec3(.27,.769,.749),hemi+sunlight*.29,lace),surf*close*smoothstep(.12,.45,climate.z));
 }
 if(g>2.15&&g<2.17){
  float wake=wash(p.xz,fine,froth);
  water=mix(water,vec3(.78,.96,.994)*(.49+.494*hemi+.29*capillary),wake);
 }
 water+=lamp*vec3(.56,.26,.078)*max(0.,ridge+.14);
 float alpha=opacity;
 if(g>2.21){
  float below=smoothstep(-.56,.56,world.y-eye.y);
  float window=smoothstep(.571,.767,dot(dir,N));
  vec3 up=mix(vec3(.015,.17,.23),vec3(.19,.668,.712),.3+.7*dir.y+.39*ridge+.86*fine.y);
  up=mix(up,vec3(.742,.951,.974),window*(.57+.24*ridge+.36*fine.x));
  float gleam=smoothstep(.27,.76,abs(N.z)*1.35+froth*.48+.79*capillary+.31*ridge);
  up+=vec3(.192,.337,.401)*gleam;
  up=mix(up,ocean(dir),smoothstep(12.,96.,d));
  // One continuous waterline. Blend the solid bay into the clear
  // surface over the actual entry channel, then let it run up the sand.
  float entry=-world.z-reefEnds.x,shore=reefEnds.y+world.z;
  float reveal=smoothstep(.13,17.,entry);
  float depth=shore-.72+.52*sin(x*1.43+t)+.91*fine.y+.27*ridge;
  float swash=(1.-smoothstep(.29,2.34,depth))*(1.-below);
  float scum=smoothstep(.246,.74,froth+.24*ridge+.26*sin(4.7*depth));
  water=mix(water,vec3(.16,.731,.641)*hemi,.53*(1.-smoothstep(1.,11.,shore)));
  water=mix(water,hemi+sunlight*.114,swash*(.219+.764*scum));
  float cover=mix(1.,.42+.52*f,reveal);
  // Across the horizon the water reflects the sky almost completely.
  // Fade before high-frequency crests overlap in screen space.
  cover=mix(cover,1.,smoothstep(22.,47.,d));
  cover=max(cover,swash*scum)*smoothstep(.0,1.21,depth)*smoothstep(.0,.46,shore);
  alpha*=mix(cover,.93,below)*smoothstep(.26,2.55,d)*(1.-smoothstep(65.,123.,d));
  water=mix(mix(water,haze,max(fog,smoothstep(38.,101.,d))),up,below);
 }
 return vec4(water,alpha);
}
`;
