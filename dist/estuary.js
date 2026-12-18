'use strict'
import {
  PI,
  TAU,
  abs,
  at,
  box,
  clamp,
  cos,
  cyl,
  draw,
  fade,
  floor,
  gem,
  geomDetail,
  half,
  max,
  mesh,
  pow,
  prism,
  quad,
  rod,
  sceneryBays,
  sin,
  step,
  tri
} from './render.js'
import { drawLOD, leafMass, loft, pebble, softPuff, surface } from './models.js'
import { gullArm, gullHand, hull, hullMesh, wing } from './worldModels.js'
import { boulder, cream, ink, mod, palm, signs } from './route.js'
import { ranges } from './terrain.js'
import { mixPoint } from './motion.js'
import { carbon, fixedRods } from './coast.js'
import { beachSkins, guestRound, linen, shirt } from './strand.js'
import { alloy, girder } from './crossings.js'
import { stageAt } from './stages.js'
import { fittings } from './frontierScenes.js'
import { boreLevel } from './surf.js'
import { inletBank } from './inlet.js'
// Tidal Bore. The moving span runs between four fixed guide rails.
// Both ropes travel over a sheave. The weights fall as the deck rises.
export const tidalSteel = 0x255059,
  tidalRust = 0xa74428,
  pileWood = 0x6b4631
export function boreBridge(sec) {
  return sec.start + 10 + 20 * floor((sec.len * 0.609) / 20)
}
export function boreLift(d) {
  return step(114, 32, d)
}
function boreSheave(x, y, z, t) {
  at(x, y, z, 0, 0, t, () => {
    rod([0, 0, -0.396], [0, 0, 0.396], 0.487, 0xc87b34, 1, 13, 6.51)
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8,
        b = ((i + 1) * PI) / 8
      const u = [1.649 * cos(a), 1.649 * sin(a), 0],
        v = [1.649 * cos(b), 1.649 * sin(b), 0]
      girder(u, v, 0.16, 0.172, tidalRust, 6.19)
      if (!(i % 2)) girder([0, 0, 0], u, 0.129, 0.139, tidalSteel, 6.29)
    }
  })
}
function boreCrossing(s, sec) {
  const d = s - D,
    lift = boreLift(d),
    travel = 5.739 * lift
  const deck = 9.081 + travel,
    top = 23.43,
    span = 12.064
  const rail = 0xdac797
  box(0, deck - 0.257, 0, 24.214, 0.512, 4.74, 0x566165, 6.06)
  for (let j = -3; j <= 3; j++) box(j * 3, deck + 0.006, 0, 1.744, 0.016, 0.112, linen, 6.18)
  for (let a of signs) {
    const z = a * 2.347
    box(0, deck - 0.442, z, 24.314, 0.624, 0.401, tidalSteel, 6.29)
    box(0, deck + 2.461, z, 24.361, 0.267, 0.264, tidalRust, 6.18)
    box(0, deck + 0.601, z, 0.19 + 2 * span, 0.087, 0.117, rail, 6.51)
    for (let j = -4; j <= 4; j++) {
      const x = (j * span) / 4
      box(x, deck + 1.114, z, 0.193, 2.719, 0.24, tidalSteel, 6.29)
      box(x, deck + 2.374, z + a * 0.146, 0.433, 0.37, 0.061, tidalRust, 6.18)
      if (j !== 4) {
        const p = [x, deck + (j % 2 ? 2.419 : -0.084), z],
          q = [x + span * 0.25, deck + (j % 2 ? -0.084 : 2.419), z]
        girder(p, q, 0.176, 0.144, tidalRust, 6.18)
      }
    }
    box(a * 14.48, 2.771, 0, 5.921, 11.294, 8.411, 0x938b76, 6.1)
    box(a * 14.48, 8.466, 0, 6.128, 0.427, 8.607, 0xc4baa6, 6.1)
    box(a * 14.48, 0.414, 0, 6.241, 1.663, 8.797, 0x61635d, 6.1)
    // Clear off the causeway and lower both barriers before releasing
    // the locks. The operator's landing shares the approach elevation.
    box(a * 17.941, 8.814, 0, 11.592, 0.534, 4.712, 0x696760, 6.06)
    box(a * 19.427, 8.848, 3.712, 4.768, 0.469, 3.228, 0x887b6d, 6.1)
    for (const b of signs) {
      cyl(a * (19.374 + 1.99 * b), 3.284, 4.978, 0.47, 10.948, 0x766550, 1, 9, 6.29)
      box(a * 19.504, 9.516, 5.223, 0.096, 0.898, 0.095, tidalSteel, 6.29)
      box(a * (19.447 + 2.244 * b), 9.501, 5.223, 0.099, 0.92, 0.099, tidalSteel, 6.29)
      const zz = 2.527 * b
      const wheel = 13.713 * a
      const weight = 17.438 - travel
      for (let j = 0; j < 2; j++) {
        const xx = a * (12.636 + 3.782 * j)
        box(xx, 15.853, b * 3.349, 0.714, 15.877, 0.681, tidalSteel, 6.19)
        box(xx, 21.567, b * 3.349, 0.781, 0.763, 0.766, rail, 6.18)
        box(xx, 9.544, b * 3.349, 0.846, 1.97, 0.866, tidalRust, 6.19)
      }
      for (let j = 0; j < 5; j++) {
        const q = 10.083 + 2.71 * j
        girder(
          [a * (j % 2 ? 12.636 : 16.418), q, 3.349 * b],
          [a * (j % 2 ? 16.418 : 12.636), q + 2.71, 3.349 * b],
          0.347,
          0.319,
          tidalSteel,
          6.19
        )
      }
      box(a * 14.511, 23.444, b * 3.349, 4.436, 0.827, 0.851, tidalSteel, 6.19)
      box(a * 14.548, 23.863, b * 3.349, 4.772, 0.158, 0.924, rail, 6.18)
      rod([wheel, top, 2.086 * b], [wheel, top, 3.481 * b], 0.478, tidalSteel, 1, 10, 6.29)
      boreSheave(wheel, top, zz, (-a * travel) / 1.649)
      rod([a * span, deck + 2.38, zz], [a * span, top, zz], 0.083, carbon, 1, 6, 6.51)
      rod([a * 15.362, weight, zz], [a * 15.362, top, zz], 0.083, carbon, 1, 6, 6.51)
      box(a * 15.362, weight, zz, 1.767, 3.752, 0.726, 0x545450, 6.29)
      for (const q of signs) box(a * 15.362, weight + q * 1.649, zz, 1.837, 0.207, 0.768, rail, 6.18)
      box(a * 11.537, 3.482, b * 3.413, 0.174, 7.747, 0.831, tidalSteel, 6.29)
      for (let j = 0; j < 3; j++) box(a * 11.421, 2.86 + j * 0.633, b * 3.413, 0.091, 0.297, 0.822, rail, 6.18)
      // Four piers on each side carry the sloped approaches down to land.
      girder([a * 23.592, 8.647, b * 1.846], [a * 70.417, 3.016, b * 1.846], 0.739, 0.808, tidalSteel, 6.29)
      girder([a * 23.551, 9.922, b * 2.291], [a * 70.374, 4.308, b * 2.291], 0.124, 0.134, rail, 6.51)
      for (let j = 0; j < 16; j++) {
        const x = 23.622 + j * 2.92,
          h = 8.902 - 0.351 * j
        box(a * x, h + 0.466, 2.291 * b, 0.113, 1.136, 0.097, tidalSteel, 6.29)
        if (j % 4 === 0) cyl(a * x, h * 0.5 - 1.46, b * 1.853, 0.826, h + 2.512, 0x988d79, 1, 8, 6.1)
      }
    }
    girder([a * 23.522, 8.816, 0], [a * 70.426, 3.174, 0], 4.788, 0.473, 0x716053, 6.06)
    box(a * 76.77, -1.591, 0, 17.36, 9.747, 19.171, 0x75664f, 3.45)
    box(a * 19.488, 9.977, 5.223, 4.651, 0.122, 0.111, rail, 6.51)
    // Tie the two towers below the sheaves, clear of the moving spokes.
    box(a * 14.246, 21.184, 0, 1.428, 0.364, 6.742, tidalSteel, 6.29)
    for (let x of [12.634, 16.417]) box(x * a, 21.157, 0, 0.529, 0.676, 6.772, tidalSteel, 6.29)
    box(a * 18.664, 9.598, -2.151, 0.471, 1.216, 0.518, 0xe19032, 6.18)
    at(a * 18.664, 10.139, -2.154, -half * step(117, 143, d), 0, 0, () => {
      for (let i = 0; i < 10; i++) box(0, 0, 0.204 + i * 0.416, 0.094, 0.114, 0.417, i % 2 ? tidalRust : linen, 6.18)
    })
    box(a * 18.421, 9.635, 3.691, 2.282, 1.132, 2.286, 0xe5d7ad, 6.18)
    box(a * 18.421, 10.743, 3.691, 2.239, 1.104, 2.276, 0x315358, 6.33)
    box(a * 18.421, 11.375, 3.691, 2.664, 0.231, 2.625, tidalRust, 6.18)
    box(a * 19.558, 10.078, 3.677, 0.113, 2.018, 0.884, tidalSteel, 6.18)
    for (let b of signs)
      for (let c of signs) box(a * 18.421 + b * 1.078, 10.775, 3.691 + c * 1.128, 0.111, 1.249, 0.107, rail, 6.18)
    // Paired navigation boards on the piers point to the opening.
    box(a * 13.274, 6.437, 4.233, 1.651, 1.983, 0.179, tidalSteel, 6.29)
    for (let b of signs)
      girder([a * 13.791, 6.437 + b * 0.71, 4.347], [a * 12.777, 6.437, 4.347], 0.188, 0.113, rail, 6.18)
  }
}
// Tilted beds of ferruginous sandstone with a shallow, undercut notch
// just above high water. Nested rings retain the same joint lines as
// the cliffs come into view. Flat ledges support scree and vegetation.
function boreButtress(kind) {
  const phase = kind * 2.384
  const strata = [
    [-0.53, 0],
    [-0.49, 0.537],
    [-0.062, 0.561],
    [0.034, 0.532],
    [0.073, 0.452],
    [0.12, 0.447],
    [0.134, 0.509],
    [0.163, 0.494],
    [0.237, 0.481],
    [0.269, 0.427],
    [0.473, 0.421],
    [0.518, 0.445],
    [0.593, 0.434],
    [0.619, 0.364],
    [0.705, 0.336],
    [0.727, 0.37],
    [0.788, 0.356],
    [0.83, 0.286],
    [0.968, 0.281],
    [1, 0.259],
    [1, 0]
  ]
  const shape = (i, t) => {
    const [h, r] = strata[i],
      q = max(0, h)
    const x = sin(t),
      z = cos(t)
    const corner = pow(x * x * x * x + z * z * z * z, -0.25)
    const joints = 0.12 * cos(3 * t + phase) + 0.061 * sin(7 * t - phase) + 0.031 * cos(13 * t + phase)
    const fault = 0.124 * pow(0.5 + 0.5 * sin(8 * t + 0.31 * sin(h * 5) + phase), 6)
    const grind = 0.025 * sin(i * 1.95 + 5 * t) + 0.019 * cos(i * 0.719 - 13 * t + phase)
    const w = corner * r * (0.994 + joints - fault + grind)
    return [
      w * x + 0.094 * q * sin(phase * 3),
      h + w * (0.093 * z + 0.064 * x + 0.047 * joints),
      w * z + 0.074 * q * cos(phase)
    ]
  }
  const parent = surface(18, 10, (i, t) => shape(i * 2, t))
  const close = surface(36, 20, shape, parent)
  delete parent.grid
  delete close.grid
  return [parent, close]
}
const borePillars = Array.from({ length: 4 }, (_, i) => boreButtress(i))
export const tidalShale = [0xbc7651, 0x925942, 0xab7051, 0x995f47]
export function boreMesa(k, x, y, z, w, h, d, col) {
  const tier = step(71, 32, Math.hypot(M[11] + z, M[3] + x) / (0.434 + 0.566 * geomDetail))
  drawLOD(borePillars[k], tier, x, y, z, w, h, d, col, 3.45)
}
const boreLeaves = leafMass(49)
function tidalFoliage(j, t) {
  const p = PI * (j / 6 - 0.5),
    r = 0.479 * cos(p) * (1 + 0.113 * sin(t * 5 + 0.4 * j) + 0.077 * cos(7 * t + 2.156 * j))
  return [r * sin(t), 0.421 * sin(p) + r * (0.236 * sin(3 * t + j) + 0.084 * sin(5 * t)), r * cos(t)]
}
const tidalCrown = [surface(6, 3, (j, t) => tidalFoliage(2 * j, t))]
tidalCrown.push(surface(12, 6, tidalFoliage, tidalCrown[0]))
delete tidalCrown[0].grid
delete tidalCrown[1].grid
export function boreBrush(x, y, z, w, h, d, k) {
  const col = [0x577842, 0x385e38, 0x506933, 0x316248][mod(k, 4)]
  const d0 = abs(M[11] + z) / (0.632 + 0.368 * geomDetail)
  drawLOD(tidalCrown, step(49, 26, d0), x, y, z, w, h, d, col, 2.678)
  const t = step(83, 53, d0)
  if (t > 0) draw(boreLeaves, x, y, z, 1.158 * w * t, 1.215 * h * t, 1.077 * d * t, fade(col, 0xabc75b, 0.29), 3.53)
}
// The natural arch has a crooked soffit. Its low ends are buried in the
// two matching rock pillars. Upper stones meet the continuous cap below.
const boreArch = (() => {
  const out = [],
    sections = []
  for (let i = 0; i <= 22; i++) {
    const u = i / 11 - 1,
      r = u * u,
      x = u * 17.72
    const top = 21.132 + 1.832 * sin(i * 0.75) + 0.643 * cos(2.88 * i)
    const foot = 14.52 - 6.277 * r + 1.12 * sin(i * 0.736) + 0.249 * cos(i * 4)
    const z = 1.41 * sin(i * 0.411),
      w = 3.493 + 0.83 * sin(2.813 * i)
    const v = [
      [x, top, z - w * 0.65],
      [x, top + 0.71, z + w * 0.66],
      [x, top - 1.845, z + w],
      [x, foot + 1.371, z + w * 1.048],
      [x, foot, z + w * 0.681],
      [x, foot - 0.383, z - 0.391 * w],
      [x, foot + 0.628, z - w],
      [x, top - 1.73, z - w * 1.21]
    ]
    sections.push(v)
  }
  for (let i = 0; i < 22; i++)
    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8,
        p = sections[i],
        q = sections[i + 1]
      quad(out, p[j], p[k], q[k], q[j])
    }
  for (let i of [0, 22])
    for (let j = 1; j < 7; j++) {
      const v = sections[i]
      tri(out, v[0], v[j], v[j + 1], [i ? 1 : -1, 0, 0])
    }
  return mesh(out)
})()
function boreCliffs(s, sec, i, a) {
  const u = sec.u,
    q = u / sec.len
  const throat = abs(u - 165) < 9
  const phase = i * 2.683 + a * 1.784,
    k = mod(i + a, 4)
  const rise = step(2, 108, u) * step(0.281, 0.156, q)
  const h = throat ? 25.48 : 6.284 + (13.428 + 7.062 * sin(0.546 * i + a)) * rise + 2.22 * sin(phase)
  const x = throat ? 16.414 : 17.352 + 3.792 * sin(i * 0.431 + a) - 2.131 * rise
  const w = throat ? 14.5 : clamp((x - 7.516) * 1.434, 5.328, 17.722)
  const z = sin(phase) * 1.786
  boreMesa(k, x * a, -0.184, z, w, h, 18.418, tidalShale[k])
  boreBrush(
    (x + w * 0.069 * sin(k * 2.384 * 3)) * a,
    h - 0.355,
    z,
    w * 0.621,
    1.381 + 1.141 * abs(cos(phase)),
    8.716,
    k
  )
  if (q < 0.221 && mod(i + 2 * a, 7) !== 3 && mod(i + 2 * a, 7) !== 2) {
    const walls = 1 - (i % 3) * 0.221,
      hh = 3.61 + walls * (5.773 * rise + 0.614 * sin(phase))
    const xx = 9.917 + 0.877 * cos(phase)
    boreMesa((k + 1) % 4, xx * a, -0.212, -2.311, 3.18, hh, 6.124, tidalShale[(k + 1) % 4])
    if (i % 3) boreBrush(xx * a, hh - 0.241, -2.31, 2.219, 1.281, 3.238, k + 1)
  }
  for (let j = 0; j < 4; j++) {
    const xx = 8.834 + 1.153 * sin(phase + j * 3.41) + 0.928 * j
    boulder(
      a * xx,
      0.163 + j * 0.139,
      (j - 1.5) * 2.38,
      1.671 + 0.414 * j,
      1.737 + 0.582 * j,
      3.631,
      tidalShale[mod(k + j, 4)]
    )
  }
  if (throat && a > 0) {
    draw(boreArch, 0, 0, 0, 1, 1, 1, 0xb27349, 3.45)
    for (let j = -5; j <= 5; j++) {
      const h = 21.132 + 1.832 * sin((11 + 2 * j) * 0.75) + 0.643 * cos(2.88 * (11 + 2 * j))
      boreBrush(j * 3.221, h - 0.048, 0.817, 5.371, 2.637, 4.317, j + 3)
      if (j % 2) boulder(j * 3.221, h + 0.537, 0, 4.351, 3.137, 4.323, 0x985338)
    }
  }
}
// The trees root in banks of mud. The entire prop root system uses one
// indexed mesh. Angular section ribs follow the sweep of the root knees.
const tidalRoots = (() => {
  const out = []
  const section = (p, q, r, s) => {
    const ring = (c, d, j) => [c[0] + d * cos((j * PI) / 3), c[1], c[2] + d * sin((j * PI) / 3)]
    for (let j = 0; j < 6; j++) quad(out, ring(p, r, j), ring(p, r, j + 1), ring(q, s, j + 1), ring(q, s, j))
  }
  for (let i = 0; i < 11; i++) {
    const b = i * 2.4,
      x = cos(b),
      z = sin(b),
      r = 1.173 + 0.486 * cos(i * 8.73)
    const t = [0, 2.681 + 0.673 * sin(i), 0],
      p = [0.57 * r * x, 1.973 + 0.548 * sin(i), 0.652 * r * z]
    const q = [x * r, 0.984 + 0.253 * cos(i), z * r]
    section(t, p, 0.116, 0.139)
    section(p, q, 0.139, 0.092)
    section(q, [x * r * 1.47, -1.972, z * r * 1.43], 0.092, 0.037)
    if (i % 2) section(q, [1.13 * x + 0.373 * z, -1.931, 1.126 * z - 0.477 * x], 0.073, 0.043)
  }
  return mesh(out)
})()
export const tidalMud = loft(
  [
    [-0.47, 0],
    [-0.38, 0.542],
    [-0.03, 0.519],
    [0.122, 0.446],
    [0.21, 0.291],
    [0.226, 0]
  ],
  16,
  0.052,
  0.773
)
export const spartina = (() => {
  const out = []
  for (let j = 0; j < 27; j++) {
    const a = j * 2.396,
      x = cos(a),
      z = sin(a),
      r = 0.416 * cos(j * 1.751)
    const h = 0.621 + 0.327 * sin(j * 1.09)
    const l = [x * r - 0.046, -0.043, z * r + 0.019],
      b = [x * r + 0.044, -0.041, z * r - 0.016]
    const tip = [x * (r * 1.38) + 0.124, h, z * r * 1.48]
    const p = [x * r * 1.123 - 0.037, h * 0.657, z * r * 1.14 + 0.041],
      q = [x * r * 1.117 + 0.038, h * 0.657, z * r * 1.14 - 0.033]
    const n = [x, 0.44, z]
    quad(out, l, b, q, p, n)
    tri(out, p, q, tip, n)
  }
  return mesh(out)
})()
function boreMangrove(x, z, k, a) {
  const green = mod(k, 4),
    y = 6.411 + 1.811 * sin(1.36 * k)
  const knee = [x, 2.017, z],
    trunk = [x + 0.293 * a, 3.744, z - 0.172]
  draw(tidalRoots, x, 0, z, 0.911, 1, 1, 0x6c402a, 3.03)
  rod([x, 1.119, z], trunk, 0.697, 0x62412a, 0.822, 8, 3.04)
  for (let j = 0; j < 3; j++) {
    const dir = j ? 1 : -1,
      v = k + j * 2.297
    const crown = [a * max(10.983, a * x + dir * 1.693 + 0.632 * sin(v)), y + 0.72 * cos(v), z + 2.443 * cos(v)]
    const fork = mixPoint(trunk, crown, 0.576)
    fork[2] += 0.667 * sin(k - j * 1.96)
    rod(trunk, fork, 0.371, 0x735033, 0.67, 7, 3.04)
    rod(fork, crown, 0.273, 0x684129, 0.518, 6, 3.04)
    const side = [a * max(9.742, a * fork[0] + 1.626 * cos(v)), fork[1] + 1.072, fork[2] + 1.638 * sin(v)]
    rod(fork, side, 0.162, 0x70402e, 0.616, 6, 3.04)
    boreBrush(...crown, 5.38 + 0.68 * sin(v), 2.827, 5.578, green + j)
    boreBrush(...side, 3.719, 2.493, 3.763, green + 1)
    if (j === 1) {
      const tip = [knee[0] + 1.154 * a, -1.821, knee[2] - 1.458]
      rod(trunk, [x + 1.244 * a, 2.537, z - 1.312], 0.182, 0x654431, 0.72, 6, 3.04)
      rod([x + 1.244 * a, 2.537, z - 1.312], tip, 0.137, 0x68432a, 0.33, 6, 3.04)
    }
  }
}
function boreSwamp(s, sec, i, a) {
  const k = mod(i + 3 * a, 11),
    dry = k === 3 || k === 8
  const x = 12.976 + 1.244 * sin(i * 0.746 + a)
  draw(tidalMud, 18.314 * a, 0.014, 0, 14.411, 7.274, 13.784, 0x6b6539, 3.45)
  draw(tidalMud, 12.158 * a, -0.162, 1.726, 6.997, 4.718, 7.676, 0x82673d, 3.45)
  const landing = (sec.u + 10) / sec.len >= 0.342 + 0.028 * a || stageAt(s + 10)
  if (!dry && !landing) boreMangrove(x * a, -0.11 + 2.618 * sin(k), k, a)
  boreMangrove((18.76 + 0.753 * cos(i)) * a, landing ? 2.315 : -2.355 * cos(k * 0.94), i + 8, a)
  for (let j = -1; j <= 1; j++) {
    const z = 1.264 + 1.248 * j,
      xx = 9.917 + 0.638 * sin(i + j * 3.6)
    draw(spartina, xx * a, 0.197, z, 1.719, 0.792 + 0.491 * sin(k + 3.58 * j), 1.824, j % 2 ? 0x758844 : 0x698136, 3.52)
  }
  if (dry) {
    const x = 10.362 * a
    cyl(x, -0.213, -1.851, 0.423, 4.241, pileWood, 0.864, 7, 3.03)
    boreEgret(x, 1.896, -1.851, k, -a)
  }
}
// Egrets rest on separate piles at the water's edge. A subtle neck
// movement and small heading changes keep the feet planted.
export function boreEgret(x, y, z, id, a) {
  const coat = id % 2 ? 0xdce2d1 : 0xddd6c1
  const u = time * 1.272 + id
  at(x, y, z, 0, a * 1.165 + 0.312 * sin(0.532 * u), 0, () => {
    for (let j of signs) {
      const k = [j * 0.078, 0.229, -0.137]
      rod([j * 0.067, 0.002, 0.022], k, 0.034, carbon, 1, 5)
      rod(k, [j * 0.08, 0.517, -0.029], 0.046, carbon, 1, 5)
      rod([j * 0.069, 0.017, -0.056], [j * 0.079, 0.011, 0.132], 0.033, 0x96783b, 0.474, 5)
    }
    draw(softPuff, 0, 0.552, 0, 0.416, 0.414, 0.779, coat, 5.37)
    for (let j of signs) draw(softPuff, j * 0.151, 0.562, -0.089, 0.198, 0.312, 0.742, 0xbac7c3, 5.37)
    const neck = [0, 0.834, 0.332],
      bend = [0, 1.087, 0.215 + 0.147 * sin(u)],
      head = [0, 1.244 + 0.053 * cos(u), 0.421 + 0.187 * sin(u)]
    rod([0, 0.539, 0.174], neck, 0.21, coat, 0.763, 9)
    rod(neck, bend, 0.16, coat, 0.652, 8)
    rod(bend, head, 0.142, coat, 0.84, 8)
    draw(softPuff, ...head, 0.186, 0.187, 0.282, coat, 5.37)
    rod(head, [0, head[1] - 0.114, head[2] + 0.477], 0.109, 0xd0952c, 0.116, 7)
    for (let j of signs) draw(pebble, 0.083 * j, head[1] + 0.026, head[2] + 0.038, 0.041, 0.036, 0.041, carbon)
  })
}
function boreFlock(i) {
  if (abs(M[11]) > 147) return
  for (let j = 0; j < 7; j++) {
    const t = 0.453 * time + i,
      angle = t + j * 0.49
    const x = 4.824 * cos(angle),
      y = 10.137 + 0.765 * sin(i + j),
      z = 4.593 * sin(angle) + 2.132 * j
    const stroke = 0.393 * sin(6.664 * time + j * 2.442)
    at(x, y, z, 0, -angle, 0.193 * cos(t), () => {
      draw(softPuff, 0, 0, 0, 0.187, 0.187, 0.755, 0xe1dbca, 5.37)
      rod([0, 0.032, 0.173], [0, 0.023, 0.576], 0.091, 0x8d592f, 0.16, 5)
      for (let a of signs) {
        at(0, 0.011, 0, 0, 0, a * stroke, () => {
          wing(gullArm, a, 0xdcdcca, 5.37)
          at(a * 0.711, 0, 0, 0, 0, -a * 0.283, () => wing(gullHand, a, 0x3c4d55, 5.37))
        })
      }
    })
  }
}
// The fishing settlement. Set the boardwalk over the highest crest and
// leave two kinds of spacing at its edge for the davits and moored skiffs.
const fleetPaint = [0x287076, 0x984a32, 0xe2d4ac, 0x507369, 0xc08031, 0x546572]
export const boatGable = prism([
  [-0.5, 0],
  [0.5, 0],
  [0, 1]
])
export const fishHull = hullMesh(
  [
    [-3.48, 0, 0, 0.242],
    [-3.11, 0.694, 0.356, 0.143],
    [-2.97, 0.891, 0.524, 0.165],
    [-1.342, 1.037, 0.574, 0.137],
    [0.93, 1.036, 0.547, 0.169],
    [2.412, 0.754, 0.471, 0.351],
    [3.184, 0.291, 0.279, 0.593],
    [3.412, 0, 0, 0.821]
  ],
  14,
  2,
  0.653
)
const trawlRing = surface(12, 4, (j, t) => {
  const a = (TAU * j) / 4,
    r = 0.421 + 0.081 * cos(a)
  return [r * cos(t), -0.081 * sin(a), r * sin(t)]
})
function skiffPose(a, z) {
  // A moored trawler carries its weight over a longer reach than a board.
  // Sample across two neighbouring swells to keep the spar from flicking
  // sideways when the lip sweeps under the nearer chine.
  const x = 10.794
  const sample = (u, v) => boreLevel(a * (x + u), z + v)
  const fore = sample(0, 5.793),
    aft = sample(0, -5.793)
  const left = sample(-0.642, 0),
    right = sample(0.642, 0)
  const bob = 0.278 * (aft + fore) + 0.222 * (left + right) + 0.036
  return { x, bob, pitch: Math.atan((aft - fore) / 13.47), roll: 0.175 * Math.atan((right - left) * 0.95) }
}
function boreSkiff(i, a, edge) {
  const { x, bob, pitch, roll } = skiffPose(a, M[11])
  const c = fleetPaint[mod(i, 6)]
  at(x, bob - 0.436, 0, pitch, 0, roll, () => {
    hull(fishHull, c, 6.18)
    at(0, 0.167, 0, 0, 0, 0, () => hull(fishHull, linen, 3.02), 0.966, 0.832, 0.979)
    box(0, 0.783, -0.178, 1.754, 0.113, 4.717, 0x946437, 3.03)
    box(0, 1.329, -0.889, 1.596, 1.09, 1.914, c, 6.18)
    box(0, 1.972, -0.889, 1.511, 0.698, 1.815, 0x24434a, 6.33)
    box(0, 2.372, -0.889, 1.949, 0.172, 2.069, linen, 6.18)
    box(0, 2.089, 0.026, 0.061, 0.693, 0.076, c, 6.18)
    cyl(0, 3.273, -1.506, 0.114, 1.942, carbon, 1, 8, 6.29)
    rod([-0.69, 3.815, -1.516], [0.69, 3.815, -1.516], 0.091, alloy, 1, 6, 6.51)
    for (let a of signs) {
      for (let b of signs) box(a * 0.746, 2.049, -0.891 + b * 0.897, 0.112, 0.671, 0.111, c, 6.18)
      rod([a * 0.823, 0.726, 1.693], [a * 0.687, 3.798, -1.513], 0.031, carbon, 1, 5)
      rod([a * 0.813, 0.772, 1.921], [0, 0.851, 3.296], 0.096, linen, 1, 7)
      at(1.017 * a, 0.49, 0.823, 0, 0, half, () => draw(trawlRing, 0, 0, 0, 0.691, 1.089, 0.691, ink, 4.11))
    }
    box(0, 0.992, 1.272, 1.095, 0.334, 0.907, 0x34777e, 6.18)
    box(0, 1.163, 1.272, 1.17, 0.107, 0.972, linen, 3.63)
  })
  // The ends terminate in fairleads on the upriver side of the deck.
  for (let a of signs) {
    const z = 2.557 * a,
      v = 0.671 * cos(pitch) - z * sin(pitch)
    const eye = [
      x + 0.574 * cos(roll) - v * sin(roll),
      bob - 0.436 + 0.574 * sin(roll) + v * cos(roll),
      0.671 * sin(pitch) + z * cos(pitch)
    ]
    rod(eye, [edge + 0.272, 2.97, a * 3.472], 0.047, 0xc3ae83, 1, 6, 3.63)
  }
}
const potRibs = fixedRods(
  Array.from({ length: 8 }, (_, j) => {
    const t = (j * PI) / 4
    return [[0.568 * cos(t), 0.033, 0.568 * sin(t)], [0.456 * cos(t), 0.638, 0.456 * sin(t)], 0.038, 1, 5]
  })
)
function borePot(x, y, z, c) {
  cyl(x, y + 0.336, z, 1.083, 0.642, c, 0.843, 10, 6.29)
  for (let a of signs)
    draw(trawlRing, x, y + 0.312 + a * 0.258, z, a > 0 ? 1.069 : 1.226, 0.724, a > 0 ? 1.069 : 1.226, 0x765835, 3.03)
  draw(potRibs, x, y, z, 1, 1, 1, 0x998b6b)
}
function boreDavit(k) {
  const base = 10.283,
    z = -1.438,
    t = 0.823 * time + k
  cyl(base, 4.078, z, 0.324, 3.186, 0x976142, 1, 8, 3.04)
  cyl(base, 3.373, z, 0.437, 0.439, tidalSteel, 1, 10, 6.29)
  at(base, 5.442, z, 0, 0.383 * sin(t), 0, () => {
    const reach = 2.273,
      y = -3.773 + 0.384 * sin(1.371 * t)
    girder([0.348, 0, 0], [-reach, 0.641, 0], 0.174, 0.229, tidalRust, 6.18)
    girder([0, 1.271, 0], [-reach, 0.641, 0], 0.102, 0.117, tidalSteel, 6.29)
    girder([0, -0.429, 0], [0, 1.344, 0], 0.192, 0.183, tidalSteel, 6.29)
    rod([-reach, 0.741, 0], [-reach, y + 1.292, 0], 0.032, 0xceba82, 1, 6, 3.62)
    for (let a of signs) rod([-reach, y + 1.294, 0], [-reach + a * 0.451, y + 0.584, 0], 0.047, 0xd0b577, 1, 6, 3.62)
    borePot(-reach, y, 0, 0x395f54)
  })
}
const gableFins = fittings(Array.from({ length: 11 }, (_, i) => [0, 0, 0.486 * (i - 5), 0.132, 0.619, 0.058]))
function boreStore(k, far) {
  const wall = fleetPaint[k % 6],
    roof = k % 3 ? 0x364c54 : 0x8f422a
  const height = k % 4 === 0 ? 5.491 : 3.329,
    rise = 1.661 + 0.411 * sin(k)
  const floor = 2.686,
    top = floor + height,
    mid = 17.382
  box(mid, floor + 0.5 * height, 0, 6.612, height, 7.876, wall, 3.02)
  at(mid, top - 0.071, 0, 0, half, 0, () => draw(boatGable, 0, 0, 0, 7.869, rise, 6.601, wall, 3.02))
  const roofLength = Math.hypot(4.475, rise)
  for (let side of signs) {
    const z = side * 2.237
    at(mid, top + 0.46 * rise, z, side * Math.atan(rise / 4.475), 0, 0, () =>
      box(0, 0, 0, 7.433, 0.197, roofLength + 0.074, roof, 6.23)
    )
    box(mid, top - 0.101, side * 4.416, 7.416, 0.212, 0.146, 0xb49970, 3.03)
    for (let i = 0; i < 2; i++) {
      const x = 15.721 + i * 3.061
      box(x, floor + 1.629, side * 3.941, 2.132, 1.244, 0.086, 0x315258, 6.33)
      box(x, floor + 1.625, side * 3.994, 0.082, 1.351, 0.098, linen, 3.02)
    }
    box(14.046, top - 0.5 * height, 3.912 * side, 0.146, height, 0.179, pileWood, 3.03)
    for (let j = 0; j < 3; j++) {
      const x = 14.141 + j * 3.249
      cyl(x, 0.139, 3.539 * side, 0.398, 5.081, pileWood, 0.843, 8, 3.04)
    }
  }
  box(mid, top + 0.945 * rise, 0, 7.56, 0.218, 0.23, roof, 6.18)
  box(14.035, 3.881, -1.961, 0.207, 2.369, 1.499, 0x2c4346, 3.02)
  box(13.904, 3.805, -1.486, 0.13, 0.499, 0.095, alloy, 6.51)
  box(14.027, 4.371, 1.492, 0.179, 1.117, 2.716, 0x284f59, 6.33)
  for (let j = -1; j <= 1; j++) box(13.912, 4.398, 1.492 + j * 1.203, 0.121, 1.317, 0.102, linen, 3.02)
  box(13.888, 3.827, 1.501, 0.273, 0.144, 2.918, linen, 3.02)
  if (height > 4) {
    box(14.042, 6.661, 0, 0.152, 1.264, 6.198, 0x2f4b54, 6.33)
    for (let j = -2; j <= 2; j++) box(13.977, 6.682, j * 1.337, 0.149, 1.375, 0.121, linen, 3.02)
  }
  // A supported porch awning always spans the front entrance.
  at(13.109, 5.414, -0.552, 0, 0, 0.174, () => box(0, 0, 0, 2.114, 0.137, 6.196, roof, 6.23))
  for (let b of signs) cyl(12.597, 3.969, -0.552 + b * 2.744, 0.144, 2.836, pileWood, 1, 7, 3.03)
  if (k % 3 === 2) {
    cyl(19.337, top + 1.482, 1.863, 0.449, 3.354, 0x595654, 1, 9, 6.29)
    cyl(19.337, top + 3.129, 1.863, 0.643, 0.227, tidalRust, 1, 9, 6.18)
  }
  if (!far) {
    draw(gableFins, 14.038, top + 0.311, 0, 1, 1, 1, 0x745338, 3.02)
    for (let j = 0; j < 3; j++)
      box(12.593, 2.854 + j * 0.336, 1.098, 0.809, 0.337, 1.034, j % 2 ? 0xbd854e : 0x367175, 6.23)
  }
}
// Boots and apron for the people working the piles. Limit small moving
// details to the distance where they cover several pixels.
export function wharfWorker(x, y, z, k) {
  const d = abs(M[11] + z),
    amount = step(74, 49, d / (0.672 + 0.328 * geomDetail))
  if (amount <= 0) return
  const prior = occlusion
  occlusion = 1 - (1 - prior) * amount
  const waterproof = k % 2 ? 0xe19a32 : 0xd1632d,
    pants = k % 3 ? 0x2d484a : 0x263946
  const skin = beachSkins[mod(k, 6)],
    shift = 0.091 * sin(time * 1.477 + 1.731 * k)
  const wave = k % 4 === 0 ? step(32, 12, d) : 0
  at(x, y, z, 0, -half + 0.624 * sin(3.127 * k), 0, () => {
    for (let a of signs) {
      const foot = [a * 0.136, 0.107, a * 0.108]
      box(a * 0.136, 0.084, a * 0.108 + 0.059, 0.168, 0.171, 0.286, 0x212728, 3.62)
      rod(foot, [a * 0.115, 0.953, 0], 0.193, pants, 1.188, 7, 3.61)
    }
    at(0, 0.873, 0, 0.107 + 0.5 * shift, shift, 0.532 * shift, () => {
      draw(shirt, 0, 0.312, 0, 0.583, 0.849, 0.489, waterproof, 3.62)
      draw(shirt, 0, 0.157, 0.064, 0.521, 0.611, 0.448, pants, 3.61)
      for (let a of signs) {
        const q = a < 0 ? wave : 0
        const elbow = [0.34 * a, 0.226 + q * 0.423, 0.092]
        const hand = [a * (0.276 + q * 0.25), 0.154 + q * (0.871 + 0.079 * sin(shift * 4)), 0.333]
        rod([a * 0.226, 0.537, 0.042], elbow, 0.211, waterproof, 0.772, 7, 3.62)
        rod(elbow, hand, 0.171, waterproof, 0.79, 6, 3.62)
        draw(guestRound[0], ...hand, 0.134, 0.172, 0.151, pants, 3.61)
        const belt = step(40, 28, d)
        if (belt) rod([a * 0.151, 0.345, 0.232], [a * 0.158, 0.637, 0.076], 0.052 * belt, pants, 1, 5, 3.61)
      }
      rod([0, 0.553, 0], [0, 0.813, 0], 0.161, skin, 1, 6)
      draw(guestRound[0], 0, 0.828, 0.039, 0.311, 0.382, 0.354, skin)
      cyl(0, 0.925, 0.011, 0.447, 0.049, waterproof, 0.884, 10, 3.62)
      cyl(0, 0.984, 0.011, 0.322, 0.161, waterproof, 0.621, 9, 3.62)
      const face = step(49, 37, d)
      if (face) {
        draw(guestRound[0], 0, 0.805, 0.198, 0.057 * face, 0.091 * face, 0.068 * face, skin)
        box(0, 0.853, 0.181, 0.243 * face, 0.044 * face, 0.061 * face, carbon, 3.84)
      }
    })
  })
  occlusion = prior
}
const fishingBays = [sceneryBays(), sceneryBays()]
function boreVillage(s, sec, i, a, inland = false) {
  const k = mod(i + 8 * a + 5 * floor(i / 17), 13),
    skiff = !inland && (k === 5 || k === 11)
  const edge = skiff ? 12.294 : 9.512 + (inland ? 0 : 0.321 * sin(i + a))
  const davit = !inland && (k === 2 || k === 9)
  fishingBays[a < 0 ? 0 : 1](s, inland, () => villageFrame(i, k, edge, skiff, davit, inland))
  if (inland) return
  if (skiff) boreSkiff(i, a, edge)
  if (davit) boreDavit(i)
  if (!skiff && k % 5 !== 1) wharfWorker(edge + 0.52, 2.686, 1.121, i + 1)
  if (k % 7 === 1 && s - D < 83) {
    const fade = occlusion
    occlusion = 1 - (1 - fade) * step(83, 59, s - D)
    boreEgret(edge + 0.272, 3.244, 3.472, i, -1)
    occlusion = fade
  }
}
function villageFrame(i, k, edge, skiff, davit, inland) {
  box(24.69, 0.084, 0, 8.454, 5.158, 10, 0x8e765a, 6.1)
  box((21.111 + edge) * 0.5, 2.531, 0, 21.111 - edge, 0.311, 10, 0xac7b4f, 3.03)
  box(edge + 0.097, 2.413, 0, 0.241, 0.347, 10, 0x70442b, 3.03)
  for (let b of signs) {
    const z = 3.472 * b
    cyl(edge + 0.272, 0.323, z, 0.399, 5.839, pileWood, 0.907, 9, 3.04)
    cyl(edge + 0.272, 3.091, z, 0.409, 0.213, 0xe0d3ab, 1, 8, 6.18)
    girder([edge + 0.277, 0.042, z], [edge + 3.129, 2.421, z], 0.221, 0.212, pileWood, 3.02)
    girder([edge + 0.279, 0.188, z], [edge + 0.279, 2.468, z * 0.207], 0.157, 0.227, 0x845335, 3.03)
    box((edge + 20.348) * 0.5, 2.341, z, 20.348 - edge, 0.314, 0.193, pileWood, 3.03)
    if (!inland && !davit && k % 3 === 0)
      at(edge - 0.008, 1.973, z, 0, 0, half, () => draw(trawlRing, 0, 0, 0, 1, 1.334, 1, 0x282724, 4.11))
  }
  if (k === 3 || k === 7) {
    for (let b of signs)
      for (let j = 0; j < 3; j++) cyl(14.1 + j * 3.089, 0.133, b * 3.553, 0.361, 5.082, pileWood, 0.949, 8, 3.04)
    for (let j = 0; j < 2; j++)
      box(16.512, 3.491 + j * 1.61, 0, 4.219, 1.611, 5.724, j ? tidalSteel : fleetPaint[(i + j) % 6], 6.23)
  } else if (skiff || k === 0 || k === 6) {
    const space = 2.391 + 1.012 * cos(i)
    box(21.111 + space * 0.5, 2.531, 0, space, 0.311, 10, 0xac7b4f, 3.03)
    at(space, 0, 0, 0, 0, 0, () => boreStore(k, inland))
  } else boreStore(k, inland)
  if (!davit && !skiff && !inland && k % 3 === 1) boreLadder(edge)
  if (!inland && k % 3 === 1 && !skiff) {
    borePot(10.721, 2.686, -1.614, tidalSteel)
    borePot(10.721, 2.686, -2.847, 0x725230)
  }
}
// The suspended net is woven from folded, narrow ribbons. Both warp and
// weft are curved in three dimensions. Its four ties carry it with the spar.
const ebbNet = (() => {
  const out = []
  const point = (u, v) => [u, 0.688 * (u * u + v * v) - 1.376, v]
  for (let i = 0; i < 15; i++)
    for (let j = 0; j < 8; j++) {
      const x = i / 7 - 1,
        z = j * 0.25 - 1
      quad(out, point(x, z), point(x, z + 0.25), point(x + 0.013, z + 0.25), point(x + 0.013, z))
      quad(out, point(z, x), point(z, x + 0.01), point(z + 0.25, x + 0.01), point(z + 0.25, x))
    }
  return mesh(out)
})()
function boreDipNet(i) {
  const x = 14.876,
    t = 0.789 * time + i * 2.188,
    ang = 0.169 + 0.332 * sin(t)
  const height = 5.618,
    r = 5.438
  const net = x - r * cos(ang),
    tip = height + r * sin(ang)
  const basket = tip - 3.106
  for (let b of signs) {
    const apex = [x, height, b * 0.266]
    for (let c of signs) girder([x + 0.921 * c, 2.534, b * 1.316], apex, 0.231, 0.238, 0x80523e, 3.03)
    girder(
      [net, tip, b * 0.141],
      [x + 2.697 * cos(ang), height - 2.697 * sin(ang), b * 0.282],
      0.164,
      0.141,
      tidalSteel,
      6.19
    )
    for (let c of signs)
      rod([net, tip, b * 0.131], [net + 1.957 * c, basket, 2.813 * b], 0.06, 0x9f713b, 0.697, 6, 3.02)
    rod([net - 1.957, basket, 2.813 * b], [net + 1.957, basket, 2.813 * b], 0.046, 0xbeaa78, 1, 5)
    rod([net + 1.957 * b, basket, -2.813], [net + 1.957 * b, basket, 2.813], 0.043, 0xbeaa78, 1, 5)
  }
  rod([x, height, -0.546], [x, height, 0.546], 0.357, tidalRust, 1, 9, 6.18)
  box(x + 2.67 * cos(ang), height - 2.67 * sin(ang), 0, 0.689, 0.727, 0.871, 0x804328, 6.19)
  draw(ebbNet, net, basket, 0, 1.957, 1, 2.813, 0x4c623b, 3.62)
}
const oysterBays = [sceneryBays(), sceneryBays()]
function oysterPier(i, edge, net) {
  box(edge * 0.5 + 11.089, 2.527, 0, 22.178 - edge, 0.318, net ? 4.514 : 1.84, 0x986d47, 3.03)
  for (let b of signs) {
    for (let j = 0; j < 3; j++) {
      const x = edge + 0.198 + j * 4.319,
        z = b * (net ? 1.951 : 0.754)
      cyl(x, 0.292, z, 0.316, 5.342, pileWood, 1, 8, 3.03)
      girder([x, 1.018, z], [x + 1.621, 2.47, z], 0.153, 0.173, 0x895c36, 3.03)
    }
  }
  if (net) return
  for (let j of signs) {
    const z = 2.88 * j,
      x = 8.517
    for (let c of signs) {
      cyl(x + c * 0.893, 0.115, z, 0.15, 3.673, pileWood, 0.883, 7, 3.03)
      cyl(x + c * 0.893, 1.882, z, 0.221, 0.197, j > 0 ? 0xe97d38 : linen, 0.972, 8, 6.18)
      box(x + c * 0.763, 1.583, z, 0.122, 0.192, 3.569, 0x8b603a, 3.03)
      for (let h of signs) cyl(x + c * 0.766, -0.343, z + h * 1.553, 0.116, 3.951, pileWood, 0.768, 6, 3.03)
      box(x, 1.553, z + c * 1.423, 1.757, 0.127, 0.134, 0x866038, 3.03)
    }
    for (let k = -1; k <= 1; k++) {
      const zz = z + k * 0.933
      box(x, 1.342, zz, 1.727, 0.133, 0.768, 0x324c45, 6.29)
      box(x, 1.421, zz, 1.536, 0.146, 0.689, 0x38453f, 6.23)
      for (let h of signs) box(x, 1.426, zz + h * 0.352, 1.669, 0.223, 0.072, 0x344d48, 6.29)
    }
    const xx = 14.821
    for (let k = 0; k < 3; k++) {
      cyl(xx + k * 2.662, 0.071, z, 0.174, 4.07, pileWood, 0.879, 6, 3.03)
      draw(guestRound[0], xx + k * 2.662, 1.562, z, 0.61, 0.591, 0.609, (k + j) % 3 ? 0xc96a2d : linen, 3.13)
    }
    rod([xx, 1.904, z], [xx + 5.324, 1.904, z], 0.078, 0xbaac8e, 1, 5)
  }
  borePot(edge + 0.824, 2.686, 0, 0x3b5950)
}
function boreOysters(s, sec, i, a) {
  const net = mod(i + 2 * a + floor(i / 7), 5) === 0
  const edge = net ? 12.704 : 10.867
  // Behind the working beds the original village remains accessible
  // along a second quay at the same elevation as each pier.
  at(12.666, 0, 0, 0, 0, 0, () => boreVillage(s, sec, i, a, true))
  oysterBays[a < 0 ? 0 : 1](s, net, () => oysterPier(i, edge, net))
  if (net) {
    boreDipNet(i)
    wharfWorker(edge + 5.701, 2.686, 1.311, i)
  } else {
    wharfWorker(edge + 2.183, 2.686, 0.18, i + 7)
    const detail = step(24, 13, abs(M[11]) - 9 * geomDetail)
    if (detail)
      for (let j of signs)
        for (let k = -1; k <= 1; k++)
          for (let l = -3; l <= 3; l++) {
            const m = mod(i + k + l, 5),
              zz = 2.88 * j + k * 0.933
            draw(
              gem,
              8.517 + 0.199 * l,
              1.488,
              zz + 0.112 * cos(i + l),
              0.218,
              (0.137 + m * 0.037) * detail,
              0.398,
              l % 2 ? 0x857467 : 0xb3a78e,
              3.45
            )
          }
  }
}

// Salt marsh. A piston rod follows the eccentric on each wind pump.
// The trussed tower sits on the same landing as the intake and ladder.
const pumpVane = prism([
  [-0.139, 1.01],
  [0.088, 0.972],
  [0.446, 3.587],
  [-0.312, 3.712]
])
function tidePump(i) {
  const steel = 0x55726f,
    cap = 0xd1c6aa
  const phase = 0.922 * time + 0.438 * sin(0.342 * time) + i,
    axis = 12.764
  box(0, 2.063, 0, 5.236, 0.382, 5.283, 0xb39266, 3.03)
  for (let a of signs)
    for (let b of signs) {
      const x = 2.212 * a,
        z = 2.173 * b
      cyl(x, -0.33, z, 0.453, 5.141, pileWood, 0.914, 9, 3.04)
      girder([x, 2.163, z], [a * 0.536, axis, b * 0.536], 0.199, 0.177, steel, 6.29)
      for (let j = 0; j < 4; j++) {
        const p = 2.212 - j * 0.419,
          q = p - 0.419,
          y = 2.163 + j * 2.65
        girder([a * p, y, b * p], [a * q, y + 2.65, -b * q], 0.093, 0.088, steel, 6.29)
        if (j % 2) girder([a * p, y, b * p], [-a * q, y + 2.65, b * q], 0.112, 0.097, steel, 6.29)
      }
    }
  box(0, 11.852, 0, 2.243, 0.244, 2.237, 0xa46c46, 3.03)
  box(0, axis, 0, 1.371, 1.718, 1.779, tidalSteel, 6.19)
  box(0, axis + 0.973, 0, 1.666, 0.291, 2.114, cap, 6.18)
  rod([0, axis, -3.181], [0, axis, 2.154], 0.434, 0x875441, 1, 11, 6.51)
  at(0, axis, 1.963, 0, 0, phase, () => {
    for (let j = 0; j < 16; j++)
      at(0, 0, 0, 0, 0, (j * PI) / 8, () => {
        at(0, 0, 0, 0, 0.41, 0, () => draw(pumpVane, 0, 0, 0, 1, 1, 0.063, j % 4 === 0 ? tidalRust : cap, 6.18))
        rod([0, 0.077, 0], [0, 3.424, 0], 0.073, steel, 1, 5, 6.29)
        rod([0, 3.42, 0], [1.312, 3.167, 0], 0.057, steel, 1, 5, 6.29)
      })
    rod([0, 0, -0.153], [0, 0, 0.292], 1.268, tidalRust, 1, 16, 6.18)
    rod([0, 0, 0.271], [0, 0, 0.577], 0.479, cream, 0.611, 9, 6.18)
  })
  rod([0, axis, -3.227], [0, axis, -2.968], 1.387, tidalRust, 1, 12, 6.18)
  const crank = [0.551 * cos(phase), axis + 0.551 * sin(phase), -3.341]
  rod([crank[0], crank[1], -3.123], crank, 0.161, tidalSteel, 1, 7, 6.29)
  rod(crank, [0, 3 + 0.551 * sin(phase), -3.341], 0.114, tidalSteel, 1, 7, 6.29)
  cyl(0, 0.811, -3.341, 0.632, 5.82, 0x8e5b37, 1, 9, 6.18)
  girder([0, 1.877, -3.341], [0, 1.877, 0], 0.387, 0.322, steel, 6.29)
  for (let a of signs) {
    girder([a * 0.371, 2.186, 1.112], [a * 0.371, 12.558, 1.112], 0.064, 0.066, steel, 6.29)
    girder([a * 0.372, 5.716, 1.112], [a * 1.671, 5.716, 1.549], 0.068, 0.091, steel, 6.29)
  }
  for (let j = 0; j < 28; j++) box(0, 2.611 + 0.362 * j, 1.112, 0.776, 0.063, 0.068, cap, 6.29)
}
function boreMarsh(s, sec, i, a) {
  if (sec.end < 80) return inletBank(s, sec, i, a)
  const k = mod(i + 2 * a, 7),
    r = step(72, 141, sec.end)
  const pump = sec.end === (a < 0 ? 205 : 325)
  const x = 13.773 + 1.762 * sin(i * 0.717 + a),
    z = 1.048 * cos(i * 0.786)
  const sand = sec.end < 110
  draw(tidalMud, x, -0.079, z, 9.773, 5.978, 12.018, sand ? 0xcdac76 : 0x80734b, 3.45)
  if (sec.end >= 91 || a < 0) draw(tidalMud, 21.342, -0.064, 0, 15.873, 8.089, 15.34, sand ? 0xedcb89 : 0x75673f, 3.45)
  if (pump) at(16, 0, 0, 0, 0, 0, () => tidePump(i))
  if (k === 3 && !pump && sec.end > 122) boreMangrove(16.493, -1.65, i, 1)
  if (sec.end <= 30) return
  for (let j = 0; j < 9; j++) {
    const u = i * 1.71 + j * 2.4,
      t = sin(u),
      xx = x - 1.179 + 1.97 * t,
      zz = z + 3.391 * cos(u)
    const height = 1.34 + 0.572 * sin(i + j * 1.46)
    const col = j % 2 ? 0x72834a : 0x9a9448
    draw(spartina, xx, 0.332, zz, 2.451, height, 2.541, sand ? 0xb69851 : col, 3.51)
    if (k % 3 === 0 && j % 3 === 0) draw(boreLeaves, xx, 0.773, zz, 2.337, 1.791, 2.038, 0xb07039, 3.51)
  }
  if (k % 3 === 1) {
    const x = 10.392 + 0.22 * sin(i)
    cyl(x, -0.204, -1.321, 0.34, 4.151, pileWood, 0.862, 7, 3.03)
    boreEgret(x, 1.867, -1.321, i, -1)
  }
  if (!pump && k % 4 === 1 && sec.end < 165 && sec.end > 64) palm(12.693, 0.384, 0, 7.171 + r, 0.876)
}

// Warehouses and silos on a second terrace read through the breaks
// between piers. A continuous apron links every yard to the sea wall.
function tideYard(k, a, bridge) {
  const j = mod(k + 2 * a, 5),
    base = 2.986
  box(47.239, -0.168, 0, 11.318, 6.308, 20, 0x827864, 6.1)
  if (bridge) return
  const wall = fleetPaint[mod(k, 6)]
  if (j < 3) {
    const h = 4.771 + j * 3.748
    box(47.853, base + h * 0.5, 0, 9.971, h, 18.719, wall, 6.23)
    box(47.729, base + h, 0, 10.787, 0.429, 19.239, cream, 6.18)
    for (let a of signs) {
      box(42.833, base + 1.992, a * 4.817, 0.133, 4.068, 5.633, 0x3a4c52, 6.23)
      box(47.727, base + h - 1.121, a * 9.358, 8.828, 1.316, 0.113, 0x294852, 6.33)
    }
    if (j) box(42.821, base + h - 1.353, 0, 0.168, 1.376, 17.891, 0x2e4855, 6.33)
  } else if (j === 3) {
    for (let b of signs) {
      const z = b * 4.316
      cyl(47.306, base + 6.429, z, 6.627, 12.869, 0xcbbea1, 1, 14, 6.18)
      cyl(47.306, base + 13.718, z, 6.916, 1.971, tidalRust, 0.156, 14, 6.19)
      for (let j = 0; j < 3; j++) cyl(47.306, base + 3.314 + j * 3.339, z, 6.719, 0.272, tidalSteel, 1, 14, 6.29)
      box(44.061, base + 1.361, z, 0.383, 2.761, 1.693, tidalSteel, 6.18)
    }
  }
}
function marshVista(s, sec, k, a) {
  const z = sin(k * 0.654 + a) * 3.236
  if ((a > 0 && sec.end < 91) || (a < 0 && sec.end < 61)) return
  draw(tidalMud, 34.143, -0.611, z, 22.137, 11.062, 30.643, 0x766a3b, 3.45)
  for (let j = 0; j < 3; j++)
    boreBrush(28.473 + j * 2.321, 1.511, z - 7.72 + 7.731 * j, 8.698, 3.512 + sin(k * 3.13 + j), 9.821, k + j)
  if (sec.end > 112 && mod(k + a, 3) === 1) boreMangrove(32.926, z, k + a, 1)
}
const wharfRungs = fixedRods(
  Array.from({ length: 9 }, (_, j) => [[0, 0.254 + j * 0.306, -1.271], [0, 0.254 + j * 0.306, -0.471], 0.069, 1, 5])
)
function boreLadder(edge) {
  for (let b of signs) cyl(edge - 0.184, 1.693, b * 0.371 - 0.871, 0.082, 3.173, 0xc6bca9, 1, 6, 6.51)
  draw(wharfRungs, edge - 0.185, 0, 0, 1, 1, 1, tidalSteel, 6.29)
  for (let b of signs)
    rod(
      [edge - 0.184, 2.514, b * 0.371 - 0.871],
      [edge + 0.091, 2.514, b * 0.371 - 0.871],
      0.083,
      tidalSteel,
      1,
      6,
      6.29
    )
}

export function estuaryBank(s, sec, near) {
  if (s - D < -23) return
  const i = floor(sec.u / 10),
    q = sec.u / sec.len
  for (const a of signs) {
    if (stageAt(s) && abs(s - boreBridge(sec)) > 9) at(0, 0.436, 0, 0, 0, 0, () => boreOysters(s, sec, i, a), a, 1, 1)
    else if (q < 0.216 + 0.019 * a) boreCliffs(s, sec, i, a)
    else if (q < 0.342 + 0.028 * a) boreSwamp(s, sec, i, a)
    else if (q < 0.784 - 0.027 * a && abs(s - boreBridge(sec)) > 9)
      at(0, 0.436, 0, 0, 0, 0, () => boreVillage(s, sec, i, a), a, 1, 1)
    else if (q >= 0.784 - 0.027 * a) at(0, 0, 0, 0, 0, 0, () => boreMarsh(s, sec, i, a), a, 1, 1)
  }
}
export function estuaryVista(s, sec) {
  const q = sec.u / sec.len,
    k = floor(sec.u / 20)
  if (s === boreBridge(sec)) boreCrossing(s, sec)
  if (sec.u === 70 || sec.u === 20 * floor((sec.len * 0.296) / 20) + 10 || sec.end === 130) boreFlock(k)
  for (let a of signs) {
    const r = step(0.376, 0.189, q)
    if (q < 0.421) {
      const h = 10 + 25 * r + 12 * r * cos(k * 1.99 + a)
      boreMesa(
        mod(k + 2 * a, 4),
        a * (34.71 + 2.91 * sin(k) + 23.436 * step(0.221, 0.304, q)),
        -3,
        0,
        25.37,
        h,
        32.74,
        tidalShale[mod(k + a, 4)]
      )
    }
    if (q > 0.396 && q < 0.786) at(0, 0, 0, 0, 0, 0, () => tideYard(k, a, abs(s - boreBridge(sec)) < 14), a, 1, 1)
    else if (q >= 0.786) at(0, 0, 0, 0, 0, 0, () => marshVista(s, sec, k, a), a, 1, 1)
    if (mod(k + a, 3) === 1 && sec.end > (a > 0 ? 99 : 39) && sec.u > 24) {
      const j = mod(k + 2 * a, 4)
      draw(
        ranges[j][0],
        a * (112.62 + 14.1 * cos(k * 0.83)),
        -7.66,
        0,
        108.36,
        38.195 + 8.52 * cos(0.339 * k + a) + 33.71 * r,
        147.525,
        0x46614c,
        2.41
      )
    }
  }
}
