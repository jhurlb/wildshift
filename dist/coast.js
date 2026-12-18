'use strict'
import {
  PI,
  TAU,
  abs,
  at,
  atan2,
  box,
  cos,
  cube,
  cyl,
  draw,
  floor,
  half,
  mesh,
  pick,
  quad,
  rod,
  round,
  sceneryBays,
  sin,
  step,
  transform,
  tri
} from './render.js'
import { bayLevel, coastBed, cream, ink, orange, section, signs } from './route.js'
import { red } from './rider.js'
import { tire } from './vehicles.js'
import { beachOval, guestHead, shirt } from './strand.js'
import { alloy, graphite } from './crossings.js'
import { lampMist } from './traffic.js'
import { onlooker } from './frontierScenes.js'
import {
  depotSlats,
  endGallery,
  expressBridge,
  railCaps,
  railFence,
  railFittings,
  railwayDepot,
  spireGlazing,
  stationBridge,
  surveyCrew,
  surveyLaunch,
  surveyQuay,
  waysideSignal
} from './cliff.js'
import { railEnds, terminalBay } from './falls.js'
// Coastal express line. Individual cast concrete bays use true curved
// intradoses. Caps, recesses and shadow joints are separate volumes.
export const limestone = 0xded6c7,
  cement = 0xb3afa5,
  carbon = 0x303437,
  vermilion = 0xb44a27
function archShell(halfSpan = false) {
  let out = []
  const pt = (i, side, top) => [cos((i * PI) / 34), top ? 1.29 : sin((i * PI) / 34), side * 0.5]
  for (let i = halfSpan ? 17 : 0; i < 34; i++) {
    for (let side of signs) {
      let a = pt(i, side, 0),
        b = pt(i + 1, side, 0),
        u = pt(i, side, 1),
        v = pt(i + 1, side, 1)
      quad(out, a, u, v, b, [0, 0, side])
    }
    quad(out, pt(i, 1, 0), pt(i + 1, 1, 0), pt(i + 1, -1, 0), pt(i, -1, 0), [
      -cos(((i + 0.5) * PI) / 34),
      -sin(((i + 0.5) * PI) / 34),
      0
    ])
  }
  const end = halfSpan ? 0 : 1
  quad(out, [-1, 1.29, 0.5], [end, 1.29, 0.5], [end, 1.29, -0.5], [-1, 1.29, -0.5], [0, 1, 0])
  if (halfSpan) quad(out, [0, 1, 0.5], [0, 1.29, 0.5], [0, 1.29, -0.5], [0, 1, -0.5], [1, 0, 0])
  return mesh(out)
}
export const viaduct = archShell(),
  overhang = archShell(true)
export function bayArch(radius, rise, foot, depth, width = 2) {
  let roof = foot + rise * 1.29
  draw(viaduct, 0, foot, 0, radius, rise, depth, limestone, 6.1)
  for (let a of signs) {
    const x = (radius + width * 0.5) * a
    box(x, (roof - 8) * 0.5, 0, width, roof + 8, depth, limestone, 6.1)
    box(x, roof * 0.39, depth * 0.505, width * 0.628, roof * 0.91, 0.11, cement, 6.1)
  }
  box(0, roof + 0.085, 0, 2 * (radius + width), 0.17, depth + 0.12, carbon, 6.28)
  box(0, roof + 0.55, 0, 2 * (radius + width), 0.763, depth + 0.265, limestone, 6.1)
}
export function spire(x, y, z, r, h) {
  const body = pick([cement, limestone, 0xc5c0b9, 0xb5b8b8])
  at(x, y, z, 0, 0, 0, () => {
    for (let k = 0; k < 3; k++) {
      let d = r * (1 - 0.216 * k),
        b = h * [0, 0.67, 0.89][k],
        v = h * [0.67, 0.22, 0.11][k]
      round(0, b + v / 2, 0, d, v, d, 0.34, body, 6.1)
      draw(spireGlazing, 0, b + 0.496 * v, 0, d, v, d, 0x2a363b, 6.29)
      box(0, b + v - 0.096, 0, d + 0.056, 0.199, d + 0.072, alloy, 6.5)
    }
    rod([0, h, 0], [0, h * 1.099, 0], 0.082, carbon, 0.28)
  })
}
// Sculpt a changing radius into the outer parapet. The upper deck is a
// single continuous extrusion so it keeps its silhouette through the bend.
function terraceSpan() {
  const out = []
  const sectionPoint = (i, x, y) => {
    const t = i / 40
    const wave = step(0, 0.72, t) * 2.94 + 0.32 * sin(t * TAU)
    return [-5.29 + x + wave, y + 0.56 * cos(t * PI), -2.21 - t * 24.64]
  }
  const profile = [
    [-2, 5.66],
    [1.31, 5.66],
    [1.68, 5.85],
    [1.822, 6.017],
    [1.822, 6.87],
    [1.735, 6.87],
    [1.735, 6.44],
    [-2, 6.44]
  ]
  for (let k = 0; k < profile.length; k++) {
    const p = profile[k],
      q = profile[(k + 1) % profile.length]
    for (let i = 0; i < 40; i++)
      quad(out, sectionPoint(i, ...p), sectionPoint(i + 1, ...p), sectionPoint(i + 1, ...q), sectionPoint(i, ...q))
  }
  for (let i of [0, 40])
    for (let j = 1; j < profile.length - 1; j++)
      tri(out, sectionPoint(i, ...profile[0]), sectionPoint(i, ...profile[j]), sectionPoint(i, ...profile[j + 1]), [
        0,
        0,
        i ? -1 : 1
      ])
  return mesh(out)
}
const promenadeDeck = terraceSpan()
// Bake rigid sets of tapered rods once, in local space. The endpoints,
// radial seams and end caps match rod(), so they can share a moving rig.
export function fixedRods(parts) {
  const out = []
  for (const [a, b, w, t = 1, n = 8] of parts) {
    const x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2]
    const basis = transform(0, 0, 0, atan2(Math.hypot(x, z), y), atan2(x, z), 0)
    const point = (end, r, j) => {
      const q = (TAU * j) / n
      return end.map((v, i) => v + 0.5 * r * (basis[4 * i] * sin(q) + basis[4 * i + 2] * cos(q)))
    }
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n,
        p = point(a, w, j),
        q = point(a, w, k),
        r = point(b, w * t, k),
        s = point(b, w * t, j)
      quad(out, p, q, r, s)
      tri(out, a, q, p)
      tri(out, s, r, b)
    }
  }
  return mesh(out)
}
const galleryPost = (t, y) => [
  -3.54 + step(0, 0.72, t) * 2.94 + 0.32 * sin(t * TAU),
  y + 0.56 * cos(t * PI),
  -2.21 - t * 24.64
]
const galleryRails = (() => {
  const posts = [],
    rails = [],
    brackets = []
  for (let i = 0; i <= 20; i++) {
    const t = i / 20
    posts.push([galleryPost(t, 6.842), galleryPost(t, 7.377), 0.066, 1, 6])
    if (!i) continue
    for (let y of [7.35, 7.048]) rails.push([galleryPost(t - 0.05, y), galleryPost(t, y), 0.067, 1, 6])
    if (i % 2 === 0) brackets.push([galleryPost(t - 0.003, 6.856), galleryPost(t - 0.003, 5.92), 0.038, 1, 5])
  }
  return [fixedRods(posts), fixedRods(rails), fixedRods(brackets)]
})()
function gallery() {
  draw(promenadeDeck, 0, 0, 0, 1, 1, 1, limestone, 6.1)
  draw(galleryRails[0], 0, 0, 0, 1, 1, 1, carbon)
  draw(galleryRails[1], 0, 0, 0, 1, 1, 1, alloy, 6.5)
  draw(galleryRails[2], 0, 0, 0, 1, 1, 1, cement)
  for (let j = 0; j < 3; j++) {
    const t = 0.16 + j * 0.384,
      z = -2.21 - t * 24.64
    const target = galleryPost(t, 5.74)
    rod([-5.94, 3.61, z], [target[0] - 0.44, target[1], z], 0.54, limestone, 1.22, 12, 6.1)
    box((-5.94 + target[0]) / 2, target[1] - 0.221, z, target[0] + 5.94, 0.32, 0.596, cement, 6.1)
    box(-4.98, target[1] - 0.398, z, 0.42, 0.081, 0.368, 0xffc27d, 3.93)
  }
}
const railBays = sceneryBays()
export function promenade(s, sec, near) {
  const u = sec.u
  const f = line.forks.get(sec.start),
    pivot = f?.event[1]?.s ?? f?.event[0]?.s
  const range = pivot === undefined ? Infinity : pivot - s
  const island = abs(range) > 27 && u % 240 === 85 && sec.end > 38
  const galleryBay = (range < -21 || range > 38) && u % 240 === 45 && sec.end > 39
  const quay = u % 240 === 205 && sec.end > 34 && abs(range) > 28
  const depot = u % 20 === 15 && sec.end > 44 && abs(range - 5) > 15
  railBays(s, pivot, () => promenadeFrame(s, sec, range, island, galleryBay, quay, depot))
  if (galleryBay) gallery()
  if (quay) surveyLaunch(s)
  if (!near) return
  // Keep the loading crew on the approach side of the pallet. The
  // diagonal station pier cuts across the far end of every fourth bay.
  if (depot && floor(u / 20) % 3 === 0) onlooker(-7.409, 0.141, -2.644, floor(u / 20) + 7, 'crew', -0.988)
  if (island) at(0, 0, 0, 0, 0.21, 0, () => onlooker(11.49, 11.921, 1.456, floor(u / 20), 'visitor', 0.211))
  if (quay) surveyCrew(s)
}
function promenadeFrame(s, sec, range, island, galleryBay, quay, depot) {
  const u = sec.u
  if (range >= -5 && range < 5) at(0, -0.618, -range, 0, 0, 0, expressBridge)
  box(0, -10.74, 0, 12.973, 19.28, 10, cement, 6.1)
  box(0, -0.721, 0, 12.979, 0.858, 10, limestone, 6.1)
  if (sec.end < 14 || u < 10) return
  // A double deck viaduct on the landward side, open sea on the right.
  box(-8.72, -3.06, 0, 6.53, 4.71, 10, cement, 6.1)
  if (depot) {
    at(-8.18, 0, -4.99, 0, half, 0, () => bayArch(8.9, 7.7, 2.21, 3.36, 1.102))
    const tall = 20 + 13 * sin(u * 0.071)
    round(-13.2, 6.4, 0, 6.1, 22, 19.98, 0.51, carbon, 6.29)
    round(-11.02, 8, 0, 2.83, 19.38, 18.2, 0.2, vermilion, 6.2)
    draw(depotSlats, -9.575, 8, 0, 1, 1, 1, 0x48291e)
    for (let j = -1; j <= 1; j++) box(-9.496, 12.85, 7.7 + j * 0.29, 0.084, 8.47, 0.131, alloy, 6.5)
    if (u % 60 === 15) spire(-17.1, -2.47, 0, 7.66, tall + 15)
    railwayDepot(floor(u / 20))
  }
  if (island) stationBridge(u)
  if (quay) surveyQuay()
  if (galleryBay) {
    // The retaining wall lifts into a cantilever above the train.
    box(-7.46, 3.213, 1.6, 2.21, 9.71, 3.26, vermilion, 6.2)
    box(-6.23, 1.937, 1.6, 0.353, 5.78, 3.6, limestone, 6.1)
    draw(overhang, 3.18, 2.71, 1.6, 9.24, 5.628, 3.688, limestone, 6.1)
    box(-2.09, 10.082, 1.6, 10.83, 0.248, 4.11, carbon, 6.29)
    box(-2.09, 10.52, 1.6, 10.83, 0.68, 4.01, limestone, 6.1)
    endGallery()
    spire(-6.21, 6.53, -11.41, 3.28, 11.728)
    for (let j = 0; j < 2; j++) {
      let x = -4.49 + j * 1.78,
        z = -12.49 - j * 5.226
      cyl(x, 9.11, z, 2.068, 5.546, vermilion, 0.947, 24, 6.2)
      for (let i = 0; i < 14; i++) {
        const a = (TAU * i) / 14
        cyl(x + 1.002 * sin(a), 10.861, z + 1.002 * cos(a), 0.131, 7.72, alloy, 1, 7, 6.51)
      }
      cyl(x, 11.72, z, 2.918, 0.438, vermilion, 1, 32, 6.2)
      cyl(x, 7.231, z, 2.751, 0.398, limestone, 1, 32, 6.1)
    }
    for (let j = 0; j < 3; j++) {
      const z = -5.18 - j * 9.41
      cyl(-5.94, 2.79, z, 0.434, 6.13, vermilion, 0.868, 16, 6.2)
    }
    cyl(-6.21, 12.78, -11.41, 4.56, 0.926, vermilion, 1, 32, 6.2)
    spire(-6.47, 6.54, -18.19, 3.43, 13.88)
    // Thin shade fins cross the approach above the loading gauge.
    for (let i = 0; i < 5; i++) {
      let z = 5.06 + i * 1.862
      box(0, 5.72, z, 11.91, 0.22, 0.574, cement, 6.1)
      box(0, 5.594, z, 11.92, 0.064, 0.513, carbon, 6.29)
    }
    for (let a of signs) {
      box(5.76 * a, 5.65, 8.81, 0.365, 0.408, 8.562, carbon, 6.29)
      for (let z of [7.27, 12.47]) {
        if (u === 45 && z === 7.27) continue
        box(5.76 * a, 2.897, z, 0.19, 5.511, 0.245, carbon, 6.29)
        box(5.76 * a, 0.392, z, 0.358, 0.731, 0.385, alloy, 6.5)
      }
    }
  }
  if (u % 40 === 25 && sec.end > 24 && abs(range) > 7) {
    const j = floor(u / 40)
    waysideSignal(j % 3 === 1 ? -1 : 1, j)
  }
}
// Crushed track ballast has split faces instead of rounded river stones.
// Reuse three asymmetric profiles. Their buried bases seat in the rail bed.
export const ballastChips = [0, 1, 2].map(kind => {
  const low = [],
    high = [],
    out = [],
    phase = kind * 2.4
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5 + phase + 0.16 * sin(i * 7.6 + phase)
    const r = 0.47 + 0.062 * cos(3 * a + phase),
      x = r * sin(a),
      z = r * cos(a)
    low.push([x, -0.32, z])
    high.push([x * 0.79 + 0.08, 0.379 + 0.179 * sin(a + phase), z * 0.71 - 0.06])
  }
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5
    quad(out, low[i], low[j], high[j], high[i])
    tri(out, high[i], high[j], [0.109, 0.7, 0.024])
    tri(out, low[j], low[i], [0, -0.39, 0])
  }
  return out
})
export const ballastTones = [0x55504a, 0x6d6864, 0x4d5050, 0x918a7d, 0x737170]
export function railway(s, sec) {
  if (sec.end < 20 && occlusion < 1) terminalBay(s, sec)
  else {
    coastBed(s, cube, 0, -0.21, 10.65, 0.491, 10, 0x64615a, 6.72)
    if (occlusion === 1) return
    railFittings(s, sec)
    if (sec.end === 25) at(0, 0, -25, 0, 0, 0, railEnds)
  }
  for (let a of signs) {
    box(a * 5.401, -0.084, 0, 1.34, 0.52, 10, limestone, 6.1)
    box(a * 4.89, 0.19, 0, 0.111, 0.06, 10, 0x9e7853, 6.2)
    box(a * 5.619, 0.342, 0, 0.46, 0.34, 10, 0x9f998e, 6.1)
    draw(railFence, a * 5.63, 0, 0, 1, 1, 1, carbon, 6.29)
    draw(railCaps, a * 5.63, 0, 0, 1, 1, 1, alloy, 6.5)
    if (sec.end < 45) for (let z of [-3, 0, 3]) box(a * 5.26, 0.207, z, 0.16, 0.066, 1.58, 0xffb458, 3.93)
  }
}
// Cross sections of the cab. Sweep the windscreen back under a curved
// crown, with a rounder plan view at the glass than the frame below.
function cabSection(profile) {
  const out = []
  const sample = ([y, r, z, depth], i) => {
    let a = (i / 28 - 0.5) * PI
    return [r * sin(a), y, z - depth * (1 - cos(a))]
  }
  for (let j = 1; j < profile.length; j++)
    for (let i = 0; i < 28; i++) {
      const lo = profile[j - 1],
        hi = profile[j],
        a = sample(lo, i),
        b = sample(lo, i + 1)
      const c = sample(hi, i + 1),
        d = sample(hi, i)
      const normal = k => {
        const theta = (k / 28 - 0.5) * PI
        const x = sin(theta) * lo[3],
          z = cos(theta) * lo[1]
        const y =
          ((lo[1] - hi[1]) * sin(theta) * x + (lo[2] - hi[2] - (1 - cos(theta)) * (lo[3] - hi[3])) * z) /
          (hi[0] - lo[0])
        return [x, y, z]
      }
      const l = normal(i),
        r = normal(i + 1)
      out.push(...a, ...l, ...b, ...r, ...c, ...r, ...c, ...r, ...d, ...l, ...a, ...l)
      if (!i || i === 27) {
        let p = i ? b : a,
          q = i ? c : d
        quad(out, p, q, [q[0], q[1], -1.47], [p[0], p[1], -1.47], [i ? 1 : -1, 0, 0])
      }
    }
  return mesh(out)
}
const cabBottom = cabSection([
  [0.51, 1.062, 0.198, 0.72],
  [0.66, 1.194, 0.361, 0.88],
  [1.42, 1.234, 0.401, 0.92],
  [1.72, 1.222, 0.385, 0.927],
  [1.8, 1.198, 0.358, 0.936]
])
const cabGlass = cabSection([
  [1.8, 1.198, 0.358, 0.936],
  [2.89, 1.117, 0.016, 0.832],
  [3.031, 1.074, -0.061, 0.83]
])
const cabRoof = cabSection([
  [3.031, 1.074, -0.061, 0.83],
  [3.113, 1.051, -0.093, 0.86],
  [3.281, 0.965, -0.26, 0.847],
  [3.4, 0.772, -0.42, 0.829],
  [3.46, 0.524, -0.618, 0.71],
  [3.47, 0.001, -0.697, 0.749]
])
export function coach() {
  round(0, 2.048, 0, 2.411, 2.824, 7.96, 0.478, 0xa39a8c, 6.51)
  round(0, 2.36, 0, 2.433, 1.14, 7.774, 0.109, 0x20252a, 6.33)
  round(0, 0.713, 0, 1.789, 0.67, 7.99, 0.121, carbon, 6.29)
  for (const b of signs) {
    round(0, 3.482, b * 1.951, 1.275, 0.23, 2.452, 0.076, alloy, 6.51)
    for (let j = -4; j <= 4; j++) box(0, 3.598, b * 1.951 + j * 0.203, 1.061, 0.036, 0.082, graphite)
    round(0, 1.952, b * 3.978, 1.132, 2.372, 0.115, 0.057, carbon)
    box(0, 1.981, b * 4.044, 0.96, 2.147, 0.038, alloy, 6.51)
    round(0, 2.383, b * 4.069, 0.733, 0.922, 0.031, 0.015, 0x253240, 6.33)
    for (const a of signs) box(a * 0.869, 1.282, b * 3.988, 0.18, 0.153, 0.056, red, 3.93)
  }
  for (let a of signs) {
    for (let z of [-3.04, -1.95, 1.95, 3.04]) tire(a * 0.799, 0.613, z, 0.326, 0.206, carbon)
    box(a * 1.212, 1.407, 0, 0.049, 0.59, 7.806, vermilion, 6.2)
    for (let j = -3; j < 4; j++) box(a * 1.223, 2.39, j * 1.096, 0.041, 1.37, 0.084, alloy, 6.51)
    for (let j of signs) box(a * 1.233, 1.86, j * 2.74, 0.061, 2.42, 0.04, carbon, 6.29)
  }
}
function operatorCab() {
  // Recessed bulkhead, desk and controls behind a swept, tinted windscreen.
  round(0, 2.369, -1.398, 2.16, 1.299, 0.136, 0.121, 0x161c24)
  box(0, 0.813, -0.622, 1.992, 0.092, 1.424, graphite)
  box(0, 1.286, -1.341, 2.014, 0.888, 0.105, 0x242c38)
  round(0, 1.817, -0.14, 1.931, 0.168, 0.55, 0.061, 0x23282c)
  for (let a of signs) {
    box(a * 0.48, 1.283, -0.231, 0.821, 0.944, 0.221, 0x242d36)
    cyl(a * 0.479, 1.243, -0.844, 0.168, 0.813, carbon)
    round(a * 0.479, 1.568, -0.841, 0.512, 0.184, 0.481, 0.067, 0x292d37)
    round(a * 0.479, 2.071, -1.071, 0.524, 0.949, 0.151, 0.136, 0x20232b)
    box(a * 0.48, 1.945, -0.245, 0.556, 0.134, 0.165, carbon)
    for (let j = 0; j < 4; j++)
      box(a * 0.48 + (j - 1.5) * 0.112, 1.989, -0.151, 0.063, 0.026, 0.029, j === 0 ? orange : 0x7ca9b0, 1.91)
  }
  at(0.447, 1.782, -0.744, 0, -0.134, 0, () => {
    draw(shirt, 0, 0.211, 0, 0.486, 0.613, 0.331, 0x5f7b88, 3.61)
    guestHead(0.656, 0.033, 0xab7051, 0x2f2120, 0, 1)
    for (let a of signs) {
      rod([a * 0.187, 0.382, 0], [a * 0.262, 0.109, 0.122], 0.139, 0x5f7b88, 0.93)
      rod([a * 0.262, 0.109, 0.122], [a * 0.19, 0.215, 0.39], 0.097, 0xab7051, 0.74)
      beachOval(a * 0.19, 0.214, 0.397, 0.109, 0.079, 0.134, 0xab7051)
      rod([a * 0.099, -0.078, 0], [a * 0.129, -0.195, 0.344], 0.205, ink, 0.82)
      rod([a * 0.129, -0.195, 0.344], [a * 0.129, -0.827, 0.314], 0.163, ink, 0.69)
      round(a * 0.129, -0.848, 0.369, 0.153, 0.129, 0.259, 0.051, carbon)
    }
  })
}
export function trainFrame(s) {
  const f = line.forks.get(section(s).start)
  if (f?.choice !== 1 || s + 9 <= f.from || s >= f.to + 1) return
  // Include the last partial bay beyond either end of the incline.
  if (s >= f.from + f.ramp + 10 && s + 9 <= f.to - f.ramp - 10) return
  const first = bayLevel(s + 1.36),
    last = bayLevel(s + 7.45)
  const grade = (last - first) / 6.09,
    pitch = Math.atan(grade),
    c = cos(pitch)
  const y = first - 1.36 * grade,
    axles = []
  // Let each wheelset travel on its suspension when spanning a joint.
  for (let i = 0; i < 4; i++) {
    const d = (1.36 + i * 2.03) * c
    axles.push(0.613 + (bayLevel(s + d) - y - d * grade) / c)
  }
  return { y, pitch, axles }
}
export function train({ flash = 0, travel = 0, stripe = vermilion, axles } = {}) {
  round(0, 2.056, -5.198, 2.427, 2.812, 7.57, 0.605, 0x9c9a92, 6.51)
  round(0, 2.398, -5.232, 2.451, 1.186, 7.492, 0.149, 0x20252a, 6.33)
  draw(cabBottom, 0, 0, 0, 1, 1, 1, 0xa69f8e, 6.51)
  const fadeCab = occlusion,
    visibility = step(41, 14, abs(M[11]))
  if (visibility) operatorCab()
  occlusion = 1 - (1 - fadeCab) * (1 - 0.32 * visibility)
  draw(cabGlass, 0, 0, 0, 1, 1, 1, 0x14212e, 6.36)
  occlusion = fadeCab
  draw(cabRoof, 0, 0, 0, 1, 1, 1, 0xa7a399, 6.53)
  round(0, 0.545, -4.199, 1.479, 0.426, 8.919, 0.109, carbon, 6.29)
  round(0, 0.524, 0.109, 2.074, 0.278, 0.314, 0.086, graphite, 6.29)
  for (let j = -6; j <= 6; j++) box(0.141 * j, 0.487, 0.284, 0.083, 0.169, 0.077, 0x151b21, 0)
  round(0, 0.511, 0.35, 0.61, 0.235, 0.174, 0.027, 0x242524)
  round(0, 0.508, 0.439, 0.451, 0.147, 0.029, 0.031, 0x41434a, 6.51)
  box(0, 0.503, 0.459, 0.313, 0.076, 0.018, 0x14181f)
  for (let a of signs) {
    box(a * 0.682, 0.523, 0.29, 0.46, 0.076, 0.035, 0x484344, 6.51)
    box(a * 0.827, 0.535, 0.317, 0.061, 0.038, 0.027, alloy, 6.51)
  }
  round(0, 1.56, 0.401, 0.586, 0.24, 0.026, 0.019, alloy, 6.51)
  round(0, 1.561, 0.417, 0.537, 0.211, 0.038, 0.021, stripe, 6.216)
  rod([0, 1.771, 0.37], [0, 3.029, -0.049], 0.047, alloy, 1, 10, 6.5)
  for (let a of signs) {
    for (let k of [0.8, 1.385]) {
      const u = sin(k) * a,
        v = 1 - cos(k)
      rod([1.21 * u, 1.78, 0.38 - 0.936 * v], [1.081 * u, 3.04, -0.044 - 0.83 * v], 0.052, alloy, 1, 10, 6.5)
    }
    rod([a * 0.721, 1.904, 0.187], [a * 0.14, 2.176, 0.272], 0.021, carbon)
    rod([a * 0.114, 2.052, 0.309], [a * 0.439, 2.481, 0.097], 0.021, graphite)
    cyl(a * 0.71, 1.894, 0.21, 0.055, 0.051, alloy, 1, 8, 6.51)
    at(0.617 * a, 1.193, 0.307, 0, 0.388 * a, 0, () => {
      round(0, 0, 0, 0.53, 0.227, 0.109, 0.097, graphite)
      lampMist(0, 0, 0.123)
      for (let b of signs)
        at(0.111 * b, 0, 0.05, half, 0, 0, () => {
          cyl(0, 0, 0, 0.189, 0.036, alloy, 1, 18, 6.51)
          cyl(0, 0.038, 0, 0.138 + 0.048 * flash, 0.055, flash > 0.1 ? 0xffffff : 0xffe4be, 1, 18, 3.94)
        })
    })
    for (let j = 0; j < 2; j++) {
      const door = -1.88 - j * 5.11
      round(a * 1.254, 1.86, door, 0.061, 2.405, 0.801, 0.018, 0x766f61, 6.51)
      box(a * 1.291, 2.334, door, 0.023, 0.947, 0.671, 0x1c2736, 6.33)
      box(a * 1.292, 1.425, door, 0.023, 0.61, 0.716, stripe, 6.216)
      box(a * 1.316, 1.834, door, 0.021, 2.357, 0.024, carbon)
      box(a * 1.275, 0.67, door, 0.163, 0.061, 0.84, carbon)
    }
    box(a * 1.218, 1.439, -4.879, 0.071, 0.59, 8.002, stripe, 6.216)
    for (let j = 0; j < 4; j++) box(a * 1.221, 0.706 + j * 0.102, -4.912, 0.047, 0.044, 7.961, alloy, 6.53)
    for (let j = 0; j < 6; j++) box(a * 1.231, 2.411, -1.484 - j * 1.443, 0.081, 1.196, 0.096, 0xb5ada0, 6.5)
    for (let j = 0; j < 3; j++) box(a * 1.214, 1.75, -1.479 - j * 2.88, 0.129, 2.633, 0.094, alloy, 6.5)
    const trim = step(26, 14, abs(M[11]))
    if (trim)
      for (let j = 0; j < 3; j++) {
        const d = 1.34 + j * 0.143
        const pt = q => [1.234 * a * sin(q), d, 0.401 - 0.919 * (1 - cos(q)) + 0.008]
        for (let i = 0; i < 10; i++)
          rod(pt(i * 0.151), pt((i + 1) * 0.151), 0.008 * trim, j === 1 ? carbon : alloy, 1, 5, 6.51)
      }
    for (let j = 0; j < 4; j++) tire(a * 0.799, axles?.[j] ?? 0.613, -1.36 - j * 2.03, 0.326, 0.206, carbon, travel)
    for (let j = 0; j < 3; j++) box(a * 0.54, 0.803 + j * 0.071, 0.342, 0.455, 0.027, 0.068, 0x3b4143)
  }
  // Recessed vestibule on the unpowered end, inside the coupler length.
  round(0, 1.958, -8.982, 1.236, 2.498, 0.153, 0.072, carbon)
  round(0, 1.986, -9.053, 1.072, 2.324, 0.084, 0.036, 0x837f79, 6.51)
  round(0, 2.403, -9.096, 0.843, 0.958, 0.048, 0.022, 0x24333d, 6.33)
  for (const a of signs) {
    box(a * 0.838, 1.301, -8.981, 0.261, 0.155, 0.074, red, 3.93)
    box(a * 0.886, 2.613, -8.976, 0.118, 0.148, 0.085, cream, 1.88)
    box(a * 0.451, 1.573, -9.112, 0.051, 0.414, 0.048, alloy, 6.52)
  }
  if (flash) round(0, 3.146, -0.083, 0.56 * flash, 0.097, 0.137, 0.03, cream, 3.94)
  for (let j = 0; j < 9; j++) box(0, 3.465, -1.81 - j * 0.675, 1.226, 0.091, 0.296, graphite, 6.29)
}
