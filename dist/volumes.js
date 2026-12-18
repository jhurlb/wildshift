'use strict'
import { box, floor, gl } from './render.js'
// One byte per voxel, the same sample count as one 4096² channel.
// Blend periodic noise lattices once at startup, never on the frame path.
// Fill one y/z scanline at a time so all octaves share the same allocation.
export function makeVapour() {
  const n = 256,
    voxels = new Uint8Array(n * n * n)
  let state = 80713
  for (let dim = 4, gain = 107; dim <= 128; dim *= 2, gain *= 0.64) {
    const mask = dim - 1,
      width = n / dim,
      smooth = new Float32Array(width)
    const grid = new Float32Array(dim * dim * dim)
    for (let i = 0; i < grid.length; i++) {
      state = (Math.imul(state, 1664525) + 1013904223) | 0
      grid[i] = ((state >>> 0) / 4294967296 - 0.5) * gain
    }
    for (let i = 0; i < width; i++) {
      const u = i / width
      smooth[i] = u * u * (3 - 2 * u)
    }
    let j = 0
    for (let z = 0; z < n; z++) {
      const iz = floor(z / width),
        w = smooth[z % width]
      const z0 = iz * dim * dim,
        z1 = ((iz + 1) & mask) * dim * dim
      for (let y = 0; y < n; y++) {
        const iy = floor(y / width),
          v = smooth[y % width]
        const y0 = iy * dim,
          y1 = ((iy + 1) & mask) * dim
        const a = z0 + y0,
          b = z0 + y1,
          c = z1 + y0,
          d = z1 + y1
        const e = (1 - w) * (1 - v),
          f = (1 - w) * v,
          g = w * (1 - v),
          h = w * v
        let start = grid[a] * e + grid[b] * f + grid[c] * g + grid[d] * h
        for (let i = 1; i <= dim; i++) {
          const k = i & mask,
            end = grid[a + k] * e + grid[b + k] * f + grid[c + k] * g + grid[d + k] * h
          const bias = dim === 4 ? 128 : 0
          for (let l = 0; l < width; l++) {
            const val = voxels[j] + bias + start + (end - start) * smooth[l] + 0.5
            voxels[j++] = val < 0 ? 0 : val > 255 ? 255 : val
          }
          start = end
        }
      }
    }
  }
  const density = gl.createTexture(),
    target = gl.TEXTURE_3D
  gl.activeTexture(gl.TEXTURE2)
  gl.bindTexture(target, density)
  gl.texImage3D(target, 0, gl.R8, n, n, n, 0, gl.RED, gl.UNSIGNED_BYTE, voxels)
  gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.generateMipmap(target)
  gl.activeTexture(gl.TEXTURE0)
  return density
}
// A volume has a single entry face along a sight line. Integrate extinction
// in its own model coordinates so density follows the bank through the world.
export const volumeShader = `
// A short-lived plume has its own age, asymmetric eddies and a hot
// interior. Integrate only inside its moving 3D envelope. The cold
// variant carries spray or steam from a severed pipe.
vec4 releaseVolume(vec3 ray,float opacity,vec3 params,bool hot){
 if(dot(normal,ray)>=0.)return vec4(0.);
 vec3 v=normalize(modelRay);
 vec3 start=2.*local;
 vec3 delta=(vec3(1.)-sign(v)*start)/max(abs(v),vec3(.00001));
 float travel=min(delta.x,min(delta.y,delta.z));
 float count=climate.z<.4?5.:10.;
 float stride=travel/count,age=params.x;
 vec3 p=start+.5*v*stride;
 vec3 key=vec3(params.y,params.z-age*.38,params.y+age*.13);
 vec3 acc=vec3(0.);
 float trans=1.;
 for(int i=0;i<10;i++){
  if(float(i)>=count||trans<.033)break;
  vec3 q=p*vec3(.52,.564,.513)+key;
  float eddy=textureLod(vapour,q,.69).r-.5;
  float curl=textureLod(vapour,q*2.51+vec3(eddy,-age*.49,0.),.97).r-.5;
  float u=eddy*1.31+curl*.86;
  float radius=dot(p,p);
  float body=.56+u-radius;
  float density=smoothstep(-.028,.238,body)*(1.-smoothstep(.78,.994,radius));
  float cover=1.-exp2(-density*stride*(hot?5.67:3.67));
  float skyward=clamp(.49+.69*p.y-1.56*eddy+.43*curl,0.,1.);
  vec3 light;
  if(hot){
   float fire=.73+.527*u-.346*radius-age*(1.119+.13*params.z)-.122*p.y;
   light=mix(vec3(.077,.071,.075),vec3(.344,.295,.268),skyward);
   light=mix(light,vec3(.92,.176,.033),smoothstep(-.064,.207,fire));
   light=mix(light,vec3(1.,.673,.057),smoothstep(.193,.342,fire));
   light=mix(light,vec3(1.,.994,.798),smoothstep(.32,.533,fire));
  }else light=mix(.58*hemi+.27*haze,vec3(.94,.98,1.),skyward);
  acc+=trans*cover*light;
  trans*=1.-cover;
  p+=v*stride;
 }
 return vec4(acc/max(.009,1.-trans),opacity*(1.-trans));
}
vec3 cirrus(vec3 ray,vec3 air){
 float above=smoothstep(.015,.28,ray.y);
 if(above<.001||hasMaterial<.5)return air;
 // A high, wind-sheared cirrus layer above the navigable clouds.
 vec2 w=ray.xz/(ray.y+.09);
 vec2 uv=mat2(.063,.011,-.021,.272)*w+vec2(flow.y*.0013,.847);
 float bend=textureLod(surfaceMap,uv*.26,3.).r;
 float veil=textureLod(surfaceMap,uv+vec2(.06,.146)*bend,2.).r;
 float fibre=textureLod(surfaceMap,uv*vec2(1.37,3.8)+bend*.235,1.).r;
 float wisps=smoothstep(.46,.81,veil*.56+bend*.23+fibre*.21);
 return mix(air,hemi*.68+sunlight*.32,above*wisps*(.11+.27*climate.x));
}

vec3 upperSky(vec3 ray){
 return cirrus(ray,atmosphere(ray)+discGlow(ray));
}
// Self-shadow and density samples share the same 3D turbulence field.
float cloudBody(vec3 p,vec3 key,float mip){
 vec3 v=p*vec3(1.15,.78,.93);
 v.x+=p.y*(key.x-.5)*.54;
 vec4 x=v.x-vec4(-.61,-.243,.126,.572);
 vec4 y=v.y-vec4(-.211,.042,.136,-.143);
 vec4 z=v.z-vec4(.054,-.092,.11,-.11);
 vec4 d=x*x+z*z*.59+y*y;
 vec4 lobes=vec4(.132,.227,.21,.15)+.128*(key.xyzy-.5)-d;
 float tops=max(max(lobes.x,lobes.y),max(lobes.z,lobes.w));
 float deck=.236-dot(v*v,vec3(.28,0.,.433))-1.52*sq(v.y+.243);
 // Keep the density field still around the peaks. The distant sky
 // outside the flight and the high cirrus retain a slow wind.
 vec3 a=v;
 if(color.a>1.35)a+=vec3(-.008,.003,.002)*flow.y;
 float fluff=textureLod(vapour,a*.783+key,mip).r-.5;
 float body=max(deck,tops)+fluff*1.09;
 return min(body,(v.y+.51+fluff*.263)*1.84);
}
vec4 cloudVolume(vec3 ray,float dist,float opacity,vec3 key){
 if(dot(normal,ray)>=0.||immersed>.998)return vec4(0.);
 vec3 v=normalize(modelRay);
 vec3 start=2.*local;
 vec3 delta=(vec3(1.)-sign(v)*start)/max(abs(v),vec3(.00001));
 float travel=min(delta.x,min(delta.y,delta.z));
 float quality=climate.z;
 float steps=mix(6.,14.,quality)*(1.-.24*smoothstep(58.,136.,dist));
 if(color.a<1.35)steps+=5.*quality*(1.-smoothstep(38.,94.,dist));
 float stride=travel/steps;
 float mip=.44+1.12*(1.-quality)+.74*smoothstep(38.,165.,dist);
 vec3 p=start+v*stride*.5;
 float facing=clamp(dot(ray,solar),0.,1.);
 float gold=airData.z;
 vec3 shade=hemi*vec3(.403,.507,.662)+.142*haze;
 vec3 bright=hemi*.525+sunlight*vec3(.615,.599,.57);
 bright+=gold*vec3(.152,.061,.011);
 bright+=sunlight*.37*pow(facing,9.)*cloudDeck.z;
 // In a shower these banks sit beneath the same dim ceiling as the route.
 shade=mix(shade,.711*sky+.126*haze,.757*storm.x);
 bright=mix(bright,.862*hemi+.101*haze,.741*storm.x);
 vec3 toward=normalize(solar*vec3(.76,1.38,1.));
 float trans=1.,lit=0.;
 for(int i=0;i<19;i++){
  if(float(i)>=steps||trans<.016)break;
  float body=cloudBody(p,key,mip);
  float border=max(abs(p.x),max(abs(p.y),abs(p.z)));
  float density=smoothstep(-.083,.213,body)*(1.-smoothstep(.71,.996,border));
  if(density>.004){
   float blocked=cloudBody(p+toward*.23,key,mip+1.14);
   float diff=clamp(.467+.59*p.y+1.27*(body-blocked),0.,1.);
   float scattering=.72*diff+.28*(1.-smoothstep(-.21,.18,blocked));
   float cover=1.-exp2(-density*stride*9.44);
   lit+=trans*cover*scattering;
   trans*=1.-cover;
  }
  p+=v*stride;
 }
 float alpha=1.-trans;
 if(alpha<.002)return vec4(0.);
 vec3 light=mix(shade,bright,clamp(lit/alpha+.06,0.,1.));
 light+=sunlight*trans*(.053+.29*pow(facing,4.));
 float distanceFade=1.-exp2(-max(0.,dist-8.)*(.003+.004*climate.y));
 light=mix(light,haze,distanceFade);
 if(color.a>1.31)light+=discGlow(ray)*trans*1.06;
 if(color.a<1.31){
  vec3 tint=color.a<1.285?mix(vec3(.39,.201,.089),vec3(.98,.712,.39),lit/alpha):vec3(.84,.944,1.);
  if(color.a<1.26)tint=mix(vec3(.24,.22,.21),vec3(.76,.67,.63),lit/alpha);
  light=light*tint+.142*tint;
 }
 return vec4(aerial(light,ray,dist),alpha*opacity*(1.-immersed));
}
`

// Reuse the instance colour channels for the lifetime and two seed
// coordinates. Layer and opacity are supplied by the emitter.
export function releaseGas(x, y, z, w, h, d, age, u, v, hot = false) {
  const params = (floor(age * 255) << 16) | (floor(u * 255) << 8) | floor(v * 255)
  box(x, y, z, w, h, d, params, hot ? 8.463 : 8.434)
}
