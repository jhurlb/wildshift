'use strict'
import { gl, program } from './render.js'
// Bake four seamless, full-resolution material fields on the GPU. Each
// channel has 4096 x 4096 independent samples. One trilinear lookup fetches
// the whole set, including the appropriate mip level for distant surfaces.
const materialResolution = 4096
export function bakeMaterials() {
  const size = materialResolution
  if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < size) return null
  const texture = gl.createTexture(),
    target = gl.TEXTURE_2D
  const temp = gl.createFramebuffer()
  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(target, texture)
  gl.texStorage2D(target, 13, gl.RGBA8, size, size)
  gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.REPEAT)
  gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.REPEAT)
  gl.bindFramebuffer(gl.FRAMEBUFFER, temp)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, target, texture, 0)
  const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE
  if (complete) {
    const bake = program(
      `#version 300 es
  void main(){
   vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
   gl_Position=vec4(v*2.-1.,0.,1.);
  }`,
      `#version 300 es
  precision highp float;
  out vec4 fields;
  float grain(vec2 q){
   vec3 a=fract(q.xyx*vec3(.1031,.1030,.0973));
   a+=dot(a,a.yzx+33.33);
   return fract((a.x+a.y)*a.z);
  }
  float tile(vec2 uv,vec2 freq){
   vec2 p=uv*freq,base=floor(p),st=fract(p);
   vec2 a=mod(base,freq),b=mod(base+1.,freq);
   st=st*st*(3.-2.*st);
   return mix(mix(grain(a),grain(vec2(b.x,a.y)),st.x),
              mix(grain(vec2(a.x,b.y)),grain(b),st.x),st.y);
  }
  void main(){
   vec2 uv=gl_FragCoord.xy/4096.;
   float dust=grain(floor(gl_FragCoord.xy));
   // Warp the rock octaves before baking. All frequencies are integral
   // so the base level and its smaller mips wrap across each tile edge.
   vec2 warp=vec2(tile(uv,vec2(5.,9.)),tile(uv,vec2(11.,6.)))-.5;
   vec2 stone=uv+warp*.016;
   float layers=tile(stone,vec2(9.,13.));
   float fracture=tile(stone,vec2(38.,27.));
   float grit=tile(stone,vec2(143.,212.));
   float pore=tile(uv,vec2(1171.,943.));
   float strata=.358*layers+.305*fracture+.21*grit+.127*tile(uv,vec2(532.));
   float yarn=tile(uv,vec2(128.,512.));
   vec2 thread=sin(uv*6.283185307*vec2(617.,792.)+yarn*.93);
   float rib=sin(dot(uv,vec2(337.,-417.))*6.283185307+1.66*yarn);
   float twill=.5+.234*thread.x*thread.y+.129*thread.y+.105*rib+.208*(dust-.5);
   vec2 fibre=uv+vec2(0.,.0026*warp.x+.00041*fracture);
   float split=tile(fibre,vec2(22.,1093.));
   float rings=tile(fibre,vec2(13.,231.));
   float grainLine=sin(6.283185307*fibre.y*494.+2.3*rings);
   float mineral=.36*dust+.32*pore+.21*grit+.11*strata;
   mineral+=.318*smoothstep(.69,.88,pore)-.291*(1.-smoothstep(.12,.32,pore));
   fields=vec4(strata+.066*(dust-.5),twill,.56*split+.278*rings+.106*grainLine+.162*dust,mineral);
  }`
    )
    gl.viewport(0, 0, size, size)
    gl.useProgram(bake)
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 3, 1)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.generateMipmap(target)
    gl.useProgram(null)
    gl.deleteProgram(bake)
  } else {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.deleteTexture(texture)
  }
  gl.deleteFramebuffer(temp)
  gl.activeTexture(gl.TEXTURE0)
  return complete ? texture : null
}
