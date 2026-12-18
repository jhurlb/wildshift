'use strict'
import {
  H,
  W,
  abs,
  bindProjection,
  cam,
  geomDetail,
  gl,
  items,
  min,
  mirror,
  pal,
  program,
  rgb,
  step,
  submitInstances,
  uniform,
  uploadBatch,
  vertex
} from './render.js'
import { section, skyState } from './route.js'
import { seaGlass, shieldGlass } from './dynamics.js'
import { branchHeight } from './stages.js'
// Project large opaque instances through the same camera and curved road
// transform as the main pass. Clear pixels leave the reflected sky visible.
const mirrorFragment = `#version 300 es
precision highp float;
in vec3 world,normal,airLine;
in vec4 color;
uniform vec3 solar,sunlight,hemi,eye,haze;
uniform float mirrorLevel;
out vec4 res;
void main(){
 if(world.y<mirrorLevel-.035)discard;
 float g=color.a,light=max(dot(normalize(normal),solar),0.);
 vec3 c=color.rgb*(.51*hemi+sunlight*(.07+.69*light));
 if(g>3.9&&g<4.||g>1.81&&g<1.98)c=color.rgb*1.64;
 if(g>1.46&&g<1.8||g>3.8&&g<3.9||g>6.3&&g<6.4)c+=.151*hemi;
 float d=length(airLine);
 res=vec4(mix(c,haze,.39*smoothstep(11.,86.,d)),1.-smoothstep(52.,96.,d));
}`
export function createMirror() {
  const target = gl.createFramebuffer(),
    size = 512
  gl.bindFramebuffer(gl.FRAMEBUFFER, target)
  gl.activeTexture(gl.TEXTURE3)
  const init = (format, type, layout, attachment, filter) => {
    const t = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, layout, size, size, 0, format, type, null)
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, filter)
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, attachment, gl.TEXTURE_2D, t, 0)
    return t
  }
  const z = init(gl.DEPTH_COMPONENT, gl.UNSIGNED_SHORT, gl.DEPTH_COMPONENT16, gl.DEPTH_ATTACHMENT, gl.NEAREST)
  const image = init(gl.RGBA, gl.UNSIGNED_BYTE, gl.RGBA8, gl.COLOR_ATTACHMENT0, gl.LINEAR)
  const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.activeTexture(gl.TEXTURE0)
  return { target, z, image, size, complete, shader: program(vertex, mirrorFragment) }
}
export function reflectScene(view) {
  if (!mirror.complete || geomDetail <= 0.39) return 0
  const sec = section(D),
    { id, u, end, wild, index } = sec
  const flat = wild && (index === 5 || index === 10)
  if (wild && !wild.water && id !== 7 && !flat) return 0
  const bay = id === 3 || id === 9,
    coast = id === 8 || id === 4 || id === 0,
    road = (id === 7 || id === 6) && skyState.rain > 0.08
  if (!bay && !coast && !road && !flat) return 0
  const weight =
    step(0.39, 0.7, geomDetail) * step(0, 18, min(u, end)) * (road && !flat ? step(0.08, 0.34, skyState.rain) : 1)
  if (weight < 0.002) return 0
  const level = id === 4 || id === 0 ? (id === 4 ? -2.55 : -2.81) - branchHeight(D, sec) : id === 8 ? -0.094 : 0
  const { target, size, shader } = mirror
  gl.bindFramebuffer(gl.FRAMEBUFFER, target)
  gl.viewport(0, 0, size, size)
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
  used = shader
  gl.useProgram(used)
  uniform('mirrorLevel', level)
  uniform('pass', 3)
  uniform('eye', [cam.x, cam.y, cam.z])
  uniform('screen', [2 / W, 2 / H, cam.roll])
  uniform('view', [cam.pitch, 1 / view.tan, W / H])
  bindProjection(view.basis)
  uniform('solar', skyState.sun)
  uniform('hemi', skyState.hemi)
  uniform('haze', rgb(pal.haze))
  uniform('sunlight', rgb(pal.light))
  // Restrict the second draw to visible silhouettes. Tiny fittings, foam
  // and lights from the HUD never enter the capture. Geometry outside the
  // normal frustum can appear in the water, so filter before compaction.
  for (const o of items) {
    if (!o.i || o === seaGlass || o === shieldGlass) continue
    const u = o.u,
      s = o.stride
    let n = 0
    for (let i = 0; i < o.i; i += s) {
      const g = u[i + 15],
        x = u[i + 3],
        y = u[i + 7],
        z = u[i + 11]
      if (flat && (abs(g - 2.628) < 0.0005 || abs(g - 2.644) < 0.0005)) continue
      if (g < 0 || (g > 1.79 && g < 1.81) || (g > 2 && g < 2.4) || g > 6.79 || z < -109 || z > 10) continue
      const h = abs(u[i + 4]) * o.extentX + abs(u[i + 5]) * o.extentY + abs(u[i + 6]) * o.extentZ
      const w = abs(u[i]) * o.extentX + abs(u[i + 1]) * o.extentY + abs(u[i + 2]) * o.extentZ
      const l = abs(u[i + 8]) * o.extentX + abs(u[i + 9]) * o.extentY + abs(u[i + 10]) * o.extentZ
      const d = cam.z - z
      if (
        y + h <= level + 0.039 ||
        d + l < 0.1 ||
        d - l > 96 ||
        y - h - level + cam.y - level > (d + l) * (view.tan + 0.5)
      )
        continue
      if (w + h + l < 0.089 + 0.0088 * d || abs(x - cam.x) > w + (d + l) * (view.horizontal + 0.47) + 1.2) continue
      if ((id === 8 && x + w < 6) || (id === 0 && x + w < 4)) continue
      if (!o.reflected || o.reflected.length < u.length) o.reflected = new Float32Array(u.length)
      for (let k = 0; k < s; k++) o.reflected[n++] = u[i + k]
    }
    if (!n) continue
    uploadBatch(o, o.reflected, n)
    submitInstances(o, n / s)
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  return weight
}
