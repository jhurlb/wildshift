'use strict'
import {
  PI,
  TAU,
  abs,
  at,
  box,
  cloudCell,
  cos,
  draw,
  floor,
  geomDetail,
  max,
  mesh,
  min,
  mix,
  pow,
  quad,
  rnd,
  sin,
  sqrt,
  step,
  stone,
  tri
} from './render.js'
import { drawLOD, geomLevel, loft, refinements, softPuff, surface } from './models.js'
import { courseAt, height, mod, pine, plumb, signs } from './route.js'
// Profile the peaks with folded ridges. The same creases survive across detail
// levels since each resolution samples the same angular height field.
function massif(n, variant, parent) {
  return surface(
    n * 2,
    n,
    (i, a) => {
      const t = i / n,
        v = variant * 2.697
      const spine = sin(a * 3 + v + 1.54 * t) + 0.63 * sin(a * 6 - t + v * 1.41) + 0.53 * cos(11 * a + v + 4 * t)
      const ribs = abs(sin(a * 15.0 + sin(a * 5 + v) + t * 4.6))
      const r = 0.423 * pow(max(0.0000004, 1 - t), 0.57 + 0.12 * sin(v)) * (0.97 + 0.113 * spine + 0.08 * ribs)
      const y = t + sin(PI * t) * (0.044 * spine + 0.033 * ribs)
      return [r * sin(a) + 0.116 * t * t * sin(v + 1), y, r * cos(a) + 0.116 * t * cos(v + 0.7)]
    },
    parent
  )
}
export const ranges = Array.from({ length: 4 }, (_, i) => refinements((n, p) => massif(n, i, p), 8))
// A long wall of folded marine rock. The seaward faces recede in steps
// and the gullies taper toward the summit. Both ends dive into the water.
function coastRange(phase) {
  const out = [],
    points = []
  for (let i = 0; i <= 76; i++) {
    const u = i / 76,
      x = u - 0.5,
      q = u * TAU + phase
    const tooth = 0.075 * cos(q * 4) + 0.032 * sin(9 * q) + 0.017 * cos(24 * q) + 0.013 * sin(31 * q)
    const top = (0.73 + 0.147 * sin(1.7 * q) + tooth) * sqrt(max(0.001, sin(u * PI)))
    const fold = 0.069 * sin(q * 3) + 0.044 * cos(q * 6) + 0.031 * sin(15 * q) + 0.022 * cos(q * 22)
    const row = []
    for (let j = 0; j <= 12; j++) {
      const h = j / 12
      const z = 0.51 - 0.51 * h + fold * (1.04 - 0.58 * h) + 0.015 * sin(q * 14 + h * 15) + 0.008 * cos(13 * q - h * 11)
      row.push([x + 0.043 * h * sin(3 * q) + 0.0033 * sin(j * 4 + q), top * h + 0.014 * sin(4 * j - q * 21), z])
    }
    // A shallower lee slope closes the ridge behind its crest.
    row.push([x, top * 0.56, -0.166 + fold * 0.39], [x, -0.04, -0.341 + fold * 0.33], [x, -0.075, 0.118])
    points.push(row)
  }
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i]
    for (let j = 0; j < a.length; j++) {
      const k = (j + 1) % a.length
      quad(out, a[j], b[j], b[k], a[k])
    }
  }
  for (const edge of [points[0], points[76]]) {
    for (let j = 0; j < edge.length; j++) tri(out, [edge[0][0], -0.012, 0.041], edge[j], edge[(j + 1) % edge.length])
  }
  return mesh(out)
}
export const headlands = [coastRange(0.73), coastRange(3.1)]
export function summitMesh(s, x, y, z, w, h, d, alpine) {
  const kind = mod(floor(s / 10) + (x > 0 ? 1 : 2), 4)
  const r = ranges[kind],
    dist = abs(M[11] + z)
  if (y === -99) {
    x -= 0.116 * w * sin(kind * 2.697 + 1)
    z -= 0.116 * d * cos(kind * 2.697 + 0.7)
  }
  let level = geomLevel(Math.hypot(dist, 0.92 * x), 18, 48, 129)
  drawLOD(r, level, x, y, z, w, h, d, alpine ? 0x6582a6 : 0x15786a, alpine === 2 ? 2.46 : alpine ? 2.43 : 2.41)
}
// On wide terrain a single quad has both corners beyond the bend.
// Sample the running surface across the lanes and down the grade so
// the dirt track, salt crust, lava shoulders and snow stay underfoot.
export const broadCourseTile = (() => {
  const o = [],
    xs = [-0.5, -0.32, -0.19, -0.083, 0, 0.083, 0.19, 0.32, 0.5]
  const pt = (i, j, y) => [xs[i], y, j * 0.25 - 0.5]
  for (let i = 1; i < xs.length; i++)
    for (let j = 1; j <= 4; j++) {
      const a = pt(i - 1, j - 1, 0.5),
        b = pt(i - 1, j, 0.5),
        c = pt(i, j, 0.5),
        d = pt(i, j - 1, 0.5)
      const e = pt(i - 1, j - 1, -0.5),
        f = pt(i - 1, j, -0.5),
        g = pt(i, j, -0.5),
        h = pt(i, j - 1, -0.5)
      quad(o, a, b, c, d)
      quad(o, e, h, g, f)
      if (i === 1) quad(o, a, e, f, b)
      if (i === xs.length - 1) quad(o, d, c, g, h)
      if (j === 1) quad(o, a, d, h, e)
      if (j === 4) quad(o, b, f, g, c)
    }
  return mesh(o)
})()
// A continuous valley far below the flight path. The meandering river is
// exposed where the displaced ground falls below water level.
function valleyMesh(cols, rows, fine = false) {
  const vs = []
  for (let i = 0; i <= rows; i++) {
    const z = i / rows,
      a = z * TAU
    let center = 0.13 * sin(a) + 0.065 * sin(a * 2 + 0.48) + 0.02 * sin(a * 5 + 0.5)
    for (let j = 0; j <= cols; j++) {
      // Follow the bend with the central columns. A uniform grid cut the
      // narrow river into triangles or even dammed it at the lower LOD.
      const q = j / cols - 0.5,
        x = q + center * step(0.5, 0.074, abs(q))
      const r = abs(x - center) * (0.913 + 0.168 * sin(3 * a - 0.71) + 0.066 * cos(7 * a))
      const h = 0.31 + 0.15 * sin(a * 2 + x * 29) + 0.107 * sin(x * 69 - a * 4) + 0.054 * cos(x * 95 + a * 9)
      let y = (0.62 + 1.13 * r) * step(0.013, 0.234, r) * h + 0.096 * step(0.001, 0.057, r) - 0.041
      vs.push([x, y, z - 0.5])
    }
  }
  function shell(grid) {
    const data = [],
      stride = cols + 1
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        const k = i * stride + j
        tri(data, grid[k], grid[k + stride], grid[k + 1])
        tri(data, grid[k + stride], grid[k + stride + 1], grid[k + 1])
      }
    // Close the underside and exposed edges at the valley floor.
    const foot = v => [v[0], -0.074, v[2]]
    const skirt = (a, b) => quad(data, a, b, foot(b), foot(a))
    for (let j = 0; j < cols; j++) {
      const i = rows * stride + j
      skirt(grid[j + 1], grid[j])
      skirt(grid[i], grid[i + 1])
    }
    for (let j = 0; j < rows; j++) {
      const i = j * stride,
        k = i + cols
      skirt(grid[i], grid[i + stride])
      skirt(grid[k + stride], grid[k])
    }
    quad(data, foot(grid[0]), foot(grid[cols]), foot(grid.at(-1)), foot(grid.at(-stride)))
    return data
  }
  // Collapse the meander and the elevation to the same coarse diagonal.
  const parent = fine
    ? vs.map(([x, y, z], i) => {
        const k = ((i % (cols + 1)) % 2) - (cols + 1) * (floor(i / (cols + 1)) % 2)
        return [0.5 * (vs[i - k][0] + vs[i + k][0]), 0.5 * (vs[i - k][1] + vs[i + k][1]), z]
      })
    : null
  return mesh(shell(vs), parent && shell(parent))
}
export const basin = [valleyMesh(38, 30), valleyMesh(76, 60, true)]
// Cross sections of a limestone rib in the Lens. Each station gives the
// inner and outer edge in metres and the half-depth. Carry the same skin
// up one flank, across the opening and down the other to the valley floor.
function lensStone(arch) {
  const rings = [
    [58, -145, 58, -145, 0],
    [35, -133, 78, -132, 18],
    [30, -96, 69, -98, 21],
    [25, -72, 57, -69, 17],
    [21, -49, 47, -52, 15],
    [17, -33, 42, -32, 13],
    [16, -28, 41, -29, 14],
    [13, -23, 38, -22, 11],
    [12, -16, 36, -15, 12],
    [10, -9, 31, -8, 10],
    [10.6, -6, 29, -6, 9],
    [9.4, -1, 28, -1, 8],
    [9.8, 2, 24, 2, 8.3],
    [9.5, 6, 23, 6, 7.8]
  ]
  if (arch)
    rings.push(
      [9.2, 8, 22, 10, 8],
      [8.8, 9.6, 20, 14, 7.6],
      [7.6, 11, 17, 16.9, 6],
      [6.2, 11.7, 15.3, 18.7, 6.4],
      [4.2, 12.8, 10.7, 21.5, 5.7],
      [2.6, 13.4, 6.8, 19.5, 5],
      [1.5, 14.1, 3.2, 18.6, 5.6],
      [0, 14.2, 0, 18.9, 4.8]
    )
  else
    rings.push(
      [11, 9, 22, 10, 7],
      [13.1, 10, 20, 11, 6.8],
      [12.9, 13, 19, 14, 5],
      [14.6, 15, 18.9, 17, 3.2],
      [16, 17, 18, 18, 2],
      [17.6, 18.4, 17.6, 18.4, 0]
    )
  const n = rings.length - 1
  return surface(26, arch ? 2 * n : n, (i, t) => {
    const j = i > n ? 2 * n - i : i
    const [x, y, u, v, d] = rings[j],
      side = i > n ? 1 : -1
    const a = sin(t),
      b = cos(t),
      corner = pow(a ** 4 + b ** 4, -0.25)
    const bed = sin(3 * t + 0.29 * i) + 0.64 * cos(7 * t - 0.43 * i) + 0.38 * sin(13 * t + 1.37 * i)
    const cut = pow(0.5 + 0.5 * cos(5 * t + 0.28 * i + sin(3 * t)), 6)
    const r = corner * (1 + 0.071 * bed - 0.22 * cut)
    const f = 0.5 - 0.5 * a * r,
      z = d * (r * b + 0.113 * sin(0.58 * i))
    const chip = d ? (0.42 * bed - 0.48 * cut) * min(1, d * 0.4) : 0
    const brow = arch ? 0.14 * side * u * step(6, 14, v) : 0
    return [side * mix(x, u, f), (mix(y, v + brow, f) + chip + 0.116 * z) / 128, z]
  })
}
const lensArch = lensStone(true),
  lensSpur = lensStone(false)
export function lensPass(s, sec) {
  const { from, to } = line.forks.get(sec.start)
  const i = floor((s - from) / 10),
    count = (to - from) / 10
  // Keep the crossings separated in time on long laps. Between them,
  // stagger the outcrops to frame the river and leave open sky on turns.
  const bridge = i === floor(0.048 * count) || i === floor(0.418 * count) || i === floor(0.734 * count)
  if (!bridge && i % 2) return
  plumb(() => {
    const phase = 0.123 * s
    if (bridge) {
      const side = i > count * 0.25 && i < count * 0.6 ? -1 : 1
      draw(
        lensArch,
        0,
        0,
        0,
        side * (1.14 + 0.128 * cos(phase)),
        143 + 15 * sin(phase),
        1 + 0.131 * sin(phase),
        0x677471,
        2.41
      )
      // A broken fin on the high shoulder continues down into the same bed.
      draw(lensSpur, 5.14 * side, 8.4, 4.65, -side, 129, 0.77, 0x677471, 2.41)
    } else {
      const side = i % 4 ? -1 : 1,
        x = 8 + 6.5 * sin(phase),
        y = -9 + 15 * sin(0.673 * phase)
      draw(
        lensSpur,
        x * side,
        y,
        0,
        -side * (1.12 + 0.25 * cos(0.74 * phase)),
        128,
        1.18 + 0.37 * cos(phase),
        0x677471,
        2.41
      )
      if (i % 6 === 2) draw(lensSpur, (x + 7) * side, y - 5, -7, -side, 140, 0.83, 0x677471, 2.41)
    }
  })
}
export function underflight() {
  const { cliff, summit } = courseAt(D)
  if (D < cliff - 179 || D > summit + 18) return
  const datum = height(cliff),
    pitch = Math.atan(-0.47),
    length = 190 / cos(pitch)
  const fade = max(step(cliff - 108, cliff - 179, D), step(summit - 28, summit + 18, D))
  // Adjacent slabs share the same grade at both ends, even under a
  // raised line or the last metres of the landing flare. Fade the far
  // end in through the haze before its leading edge enters clear air.
  for (let s = cliff + 95; s < summit + 95; s += 190) {
    if (s - D < -114 || s - D > 306) continue
    const y = datum - 0.47 * (s - cliff - 26) - trackY - 86
    occlusion = max(fade, step(224, 306, s - D), step(-79, -114, s - D))
    at(0, y, D - s, pitch, 0, 0, () => {
      drawLOD(basin, step(0.129, 0.38, geomDetail), 0, 0, 0, 298, 68, length, 0x62927b, 2.48)
      box(0, -0.9, 0, 292, 1.8, length, 0x64ceea, 2.49)
    })
  }
  occlusion = 0
}
// Blend the cloud boxes back to front before any spray or shield layers.
// Their density, lighting and wind are evaluated inside the bounds.
export function cloudBank(x, y, z, r, tower, horizon = false) {
  const old = occlusion,
    depth = layer
  const seed = (x + (horizon ? M[3] : 0)) * 0.732 + r * 0.819
  const phase = i => floor(255 * (0.5 + 0.496 * sin(seed * i)))
  const key = (phase(15) << 16) | (phase(7) << 8) | phase(23)
  occlusion = 1 - (1 - old) * 0.998
  layer = 0
  draw(
    cloudCell,
    x,
    y + (tower ? 0.218 : -0.015) * r,
    z,
    (tower ? 2.81 : 3.83) * r,
    (tower ? 1.893 : 1.143) * r,
    (tower ? 2.23 : 1.998) * r,
    key,
    horizon ? 1.37 : 1.33
  )
  occlusion = old
  layer = depth
}
function cumulus(x, y, z, r) {
  cloudBank(x, y, z, r, true)
}
export function cloud(x, y, z, r) {
  cloudBank(x, y, z, r, false)
}
// A weathered shoulder connects the trees to the narrowing summit.
// Thin cascades spill from the lip and spread as they fall into mist.
const shoulder = loft(
  [
    [-32, 0],
    [-31, 7.6, 7.1],
    [-24, 7.87, 6.4],
    [-15, 7.2, 6.61],
    [-9, 6.81, 5.74],
    [-5, 6.63, 5.6],
    [-4.67, 6.91, 5.41],
    [-1.7, 6.373, 5.22],
    [1.3, 6.36, 5.01],
    [3.4, 6.04, 4.97],
    [4.01, 5.26, 4.18],
    [4.57, 4.3, 3.79],
    [4.61, 0]
  ],
  32,
  0.073,
  0.86
)
export const runnel = surface(10, 24, (i, t) => {
  const v = i / 24,
    w = 0.17 + v * 0.113 + 0.049 * cos(13 * v),
    r = 0.51 + 0.381 * v + 0.073 * sin(16 * v)
  return [w * sin(t) + 3.41 * sqrt(v) + v * 1.59 + 0.062 * cos(v * 14), 4.4 - 38 * v, r * cos(t) + 0.178 * sin(v * 7.4)]
})
export function ledge(x, a, u) {
  draw(shoulder, x, 0, 0, 1, 1, 1, 0x586664, 3.45)
  stone(x, 4.06, 0, 10.89, 1.92, 8.92, 0x5b743e)
  for (let j = -1; j <= 1; j++) pine(x + j * 2.35, 4.47, 0, 3 + rnd() * 3, false)
  if (u % 30 !== 5) return
  draw(runnel, x - a * 5.68, 0, 0, -a, 1, 1, 0x77bfda, 5.71)
  draw(runnel, x - a * 5.66, 0, 0.67, -a * 0.842, 1.04, 0.453, 0xa4d9e7, 5.71)
  const before = occlusion
  for (let k = 0; k < 4; k++) {
    occlusion = 1 - (1 - before) * (0.29 - 0.038 * k)
    const drift = sin(k * 2.39 + time * 1.61)
    draw(
      softPuff,
      x - a * (9.53 + 0.42 * k),
      -18 - 4 * k + drift,
      0.72 * drift,
      1.95 + 0.73 * k,
      6.03,
      3 + k,
      0xd5edf6,
      5.71
    )
  }
  occlusion = before
}
export function airScape(s, u, end) {
  if (end < 42) return
  const v = mod(u, 220)
  // Lateral towers leave a corridor for the pilot. Camera-level cloud density
  // between them is integrated along the viewing ray in the material shader.
  if (u > 70 && end > 65) {
    if (u % 40 === 10) {
      const a = u % 80 === 10 ? -1 : 1,
        r = 9 + 4 * rnd()
      cumulus(a * (r * 1.24 + 6 + rnd() * 8), -7 + rnd() * 8, 0, r)
    }
    if (v === 130) {
      for (let a of signs) cumulus(a * 24, -6, 0, 14.3)
    }
  }
  if (u % 40 === 30) {
    let a = u % 80 === 30 ? 1 : -1
    cumulus(a * (24 + rnd() * 24), -34 - rnd() * 10, 0, 15 + 5 * rnd())
    if (v < 60) cumulus(-a * 9, -36, 0, 16)
  }
  // High banks have their own stations and altitude. They crest above
  // the descent and leave the centre of the flight corridor clear.
  if (u % 60 === 50 && end > 102) {
    const oldSeed = seed
    seed = (s + 231) * 87371
    const side = sin(s * 0.028) > 0.1 ? 1 : -1
    const r = 23 + 13 * rnd(),
      x = side * (39 + 66 * rnd())
    cloud(x, 37 + r * 0.55 + 13 * rnd(), 0, r)
    if (u % 180 === 110) cumulus(-side * 91, 43 + 12 * rnd(), 17, r * 0.83)
    seed = oldSeed
  }
  if (end < 330 || (u < 166 && u > 98)) {
    let a = u % 40 === 10 ? -1 : 1
    summitMesh(s, 48 * a, -94, 0, 79, (end < 330 ? 106 : 74) + 20 * sin(u * 0.057), 83, end < 330)
  }
}
