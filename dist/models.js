'use strict'
import {
  PI,
  TAU,
  abs,
  at,
  clamp,
  cos,
  detail,
  draw,
  fade,
  floor,
  geomDetail,
  globe,
  half,
  max,
  mesh,
  min,
  mix,
  pow,
  quad,
  quality,
  sin,
  sqrt,
  step,
  tri
} from './render.js'
import { mod } from './route.js'
// Build shared, closed surfaces once. Adjacent rings get smooth normals, including
// their seam, so detail holds up at the intro camera's short focal distance.
export function surface(sides, rows, sample, parent = null) {
  const out = [],
    pts = [],
    smooth = []
  for (let i = 0; i <= rows; i++) for (let j = 0; j < sides; j++) pts.push(sample(i, (j * TAU) / sides))
  function idx(i, j) {
    return clamp(i, 0, rows) * sides + ((j + sides) % sides)
  }
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j < sides; j++) {
      const p = pts[idx(i, j)],
        l = pts[idx(i, j - 1)],
        r = pts[idx(i, j + 1)],
        b = pts[idx(i - 1, j)],
        a = pts[idx(i + 1, j)]
      let u = r[0] - l[0],
        v = r[1] - l[1],
        w = r[2] - l[2],
        x = a[0] - b[0],
        y = a[1] - b[1],
        z = a[2] - b[2]
      const n = [v * z - w * y, w * x - u * z, u * y - v * x],
        m = Math.hypot(...n) || 1
      smooth.push([...p, ...n.map(k => k / m)])
    }
  const coarse = parent ? [] : null
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < sides; j++) {
      const a = idx(i, j),
        b = idx(i, j + 1),
        c = idx(i + 1, j + 1),
        d = idx(i + 1, j)
      for (let k of [a, b, c, c, d, a]) {
        out.push(...smooth[k])
        // Nested grids share every second row and column. At full collapse
        // redundant triangles have zero area and the remaining ones coincide
        // with the coarse mesh, including normals and the wraparound seam.
        if (coarse) coarse.push(...parent.grid[(floor(k / (sides * 2)) * sides) / 2 + floor((k % sides) / 2)])
      }
    }
  const o = mesh(out, coarse)
  o.grid = smooth
  return o
}
export function loft(rings, n = 28, crease = 0, exponent = 1) {
  const bend = v => Math.sign(v) * pow(abs(v), exponent)
  return surface(n, rings.length - 1, (i, t) => {
    let [y, w, d = w, z = 0] = rings[i]
    let r = 1 + crease * (sin(t * 5 + i * 0.55) + 0.46 * sin(8 * t - i * 1.91) + 0.72 * cos(t * 3 - i * 1.7))
    return [bend(sin(t)) * max(0.0001, w) * r, y, bend(cos(t)) * max(0.0001, d) * r + z]
  })
}
// Subdivide the pattern along the limb. Bias the creases toward the
// elbows, knees and hem, with a broad fold and a sharper seam beneath it.
function garment(rings, sides, crinkle) {
  const rows = (rings.length - 1) * 3
  return surface(sides, rows, (i, a) => {
    const j = min(floor(i / 3), rings.length - 2),
      t = i / 3 - j
    const one = rings[j],
      two = rings[j + 1]
    const y = mix(one[0], two[0], t),
      x = mix(one[1], two[1], t)
    const z = mix(one[2] ?? one[1], two[2] ?? two[1], t),
      u = i / rows
    const warp = sin(4 * a + 9 * u) + 0.64 * sin(7 * a - 16 * u) + 0.43 * cos(3 * a + 11 * u)
    const bias = sin(a * 2 + u * 5.34) * 2.57 + 0.74 * sin(4 * a - 8 * u)
    const phase = TAU * u * 5.83 + bias
    const fold = sin(phase) + 0.38 * sin(2 * phase + 0.75)
    const mask = sin(PI * u) * (0.61 + 0.39 * sin(11 * u + cos(a * 3)))
    const r = 1 + crinkle * (warp + 1.41 * mask * fold + 0.38 * sin(11 * a + phase))
    return [x * r * sin(a), y + 0.006 * mask * warp, z * r * cos(a) + (one[3] || 0)]
  })
}
export function sampleKeys(keys, x, loop) {
  let i = floor(x),
    t = x - i
  const key = j => keys[loop ? mod(i + j, keys.length) : clamp(i + j, 0, keys.length - 1)]
  const a = key(-1),
    b = key(0),
    c = key(1),
    d = key(2)
  return b.map(
    (v, k) =>
      v + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + t * (3 * (v - c[k]) + d[k] - a[k])))
  )
}
// Horizontal sections through the jaw, temples and brow. Model relief in
// the front half of the surface so the cheekbones blend into the eye sockets.
function faceMesh() {
  const sections = [
    [-0.182, 0, 0, -0.079],
    [-0.179, 0.052, 0.059, -0.083],
    [-0.164, 0.084, 0.107, -0.046],
    [-0.138, 0.111, 0.127, -0.022],
    [-0.102, 0.122, 0.146, -0.004],
    [-0.075, 0.132, 0.145, 0.002],
    [-0.043, 0.138, 0.154, 0.009],
    [0, 0.136, 0.15, 0.011],
    [0.034, 0.136, 0.157, 0.009],
    [0.064, 0.139, 0.163, 0.012],
    [0.114, 0.134, 0.152, 0.017],
    [0.156, 0.116, 0.125, 0.017],
    [0.184, 0.08, 0.088, 0.011],
    [0.198, 0, 0, 0.011]
  ]
  const rows = (sections.length - 1) * 4
  return surface(64, rows, (i, a) => {
    const [y, w, d, z] = sampleKeys(sections, i / 4, false)
    const x = sin(a) * w,
      u = abs(x)
    const lump = (xc, yc, sx, sy) => Math.exp(-(((u - xc) / sx) ** 2 + ((y - yc) / sy) ** 2))
    const brow = 0.009 * lump(0.062, 0.022, 0.052, 0.021)
    const temple = -0.008 * lump(0.113, -0.006, 0.021, 0.036)
    const eye = -0.012 * lump(0.059, -0.01, 0.036, 0.018)
    const cheek = 0.012 * lump(0.076, -0.052, 0.043, 0.026)
    const bridge = 0.03 * lump(0, -0.042, 0.016, 0.049) + 0.023 * lump(0, -0.067, 0.021, 0.017)
    const mouth = 0.01 * lump(0, -0.11, 0.057, 0.029)
    return [x, y, cos(a) * d + z - max(0, -cos(a)) ** 2 * (brow + temple + eye + cheek + bridge + mouth)]
  })
}
export const form = {
  arm: loft(
    [
      [-0.515, 0.266],
      [-0.483, 0.449],
      [-0.293, 0.483],
      [-0.111, 0.458],
      [0.236, 0.359],
      [0.43, 0.343],
      [0.512, 0.312]
    ],
    22,
    0.004,
    0.92
  ),
  suit: garment(
    [
      [-0.028, 0.03],
      [-0.005, 0.192, 0.141],
      [0.028, 0.271, 0.192],
      [0.098, 0.253, 0.187],
      [0.142, 0.246, 0.181],
      [0.179, 0.225, 0.165],
      [0.231, 0.231, 0.177],
      [0.255, 0.213, 0.157],
      [0.331, 0.219, 0.149],
      [0.393, 0.235, 0.165],
      [0.48, 0.244, 0.163],
      [0.559, 0.26, 0.159],
      [0.6, 0.258, 0.152],
      [0.645, 0.226, 0.123],
      [0.686, 0.151, 0.112],
      [0.702, 0.077, 0.073]
    ],
    52,
    0.049
  ),
  jacket: garment(
    [
      [-0.5, 0.28],
      [-0.478, 0.462],
      [-0.42, 0.483],
      [-0.279, 0.471],
      [-0.086, 0.445],
      [0.082, 0.396],
      [0.18, 0.393],
      [0.21, 0.458],
      [0.278, 0.42],
      [0.329, 0.367],
      [0.376, 0.412],
      [0.433, 0.384],
      [0.49, 0.294],
      [0.51, 0.21]
    ],
    24,
    0.042
  ),
  forearm: garment(
    [
      [-0.51, 0.25],
      [-0.493, 0.401],
      [-0.444, 0.503],
      [-0.38, 0.45],
      [-0.346, 0.48],
      [-0.24, 0.446],
      [-0.1, 0.46],
      [0.057, 0.401],
      [0.199, 0.412],
      [0.23, 0.37],
      [0.32, 0.391],
      [0.42, 0.362],
      [0.49, 0.32],
      [0.5, 0.17]
    ],
    24,
    0.041
  ),
  thigh: garment(
    [
      [-0.53, 0.29],
      [-0.476, 0.452],
      [-0.36, 0.498],
      [-0.225, 0.461],
      [-0.14, 0.473],
      [0.02, 0.44],
      [0.13, 0.4],
      [0.22, 0.382],
      [0.28, 0.41],
      [0.32, 0.389],
      [0.4, 0.41],
      [0.499, 0.32],
      [0.54, 0.204]
    ],
    28,
    0.034
  ),
  calf: garment(
    [
      [-0.54, 0.194],
      [-0.49, 0.363],
      [-0.425, 0.434],
      [-0.372, 0.412],
      [-0.318, 0.449],
      [-0.272, 0.426],
      [-0.1, 0.469],
      [0.04, 0.48],
      [0.123, 0.434],
      [0.297, 0.36],
      [0.364, 0.412],
      [0.408, 0.363],
      [0.449, 0.389],
      [0.501, 0.26]
    ],
    28,
    0.038
  ),
  shoe: loft(
    [
      [0.053, 0.068, 0.136, -0.037],
      [0.079, 0.091, 0.188, -0.055],
      [0.105, 0.093, 0.188, -0.056],
      [0.131, 0.086, 0.18, -0.051],
      [0.155, 0.077, 0.134, -0.029],
      [0.173, 0.073, 0.103, -0.014],
      [0.183, 0.052, 0.071, -0.014],
      [0.185, 0.002, 0.002]
    ],
    24,
    0.015,
    0.76
  ),
  collar: loft(
    [
      [-0.037, 0.055, 0.069],
      [-0.016, 0.083, 0.094],
      [0.022, 0.093, 0.101],
      [0.066, 0.093, 0.099],
      [0.106, 0.091, 0.097],
      [0.119, 0.093, 0.096],
      [0.147, 0.086, 0.09],
      [0.151, 0.073, 0.078],
      [0.144, 0.065, 0.068],
      [0.069, 0.062, 0.068]
    ],
    22,
    0.016,
    0.81
  ),
  sole: loft(
    [
      [0.013, 0, 0, -0.056],
      [0.013, 0.068, 0.154, -0.056],
      [0.023, 0.09, 0.18, -0.058],
      [0.05, 0.098, 0.196, -0.056],
      [0.084, 0.097, 0.194, -0.056],
      [0.095, 0.086, 0.178, -0.056],
      [0.096, 0, 0, -0.056]
    ],
    24,
    0,
    0.67
  ),
  pack: loft(
    [
      [-0.31, 0.089, 0.064],
      [-0.289, 0.171, 0.105],
      [-0.226, 0.204, 0.122],
      [-0.112, 0.211, 0.122],
      [0.065, 0.199, 0.119],
      [0.215, 0.176, 0.1],
      [0.27, 0.151, 0.09],
      [0.31, 0.099, 0.049],
      [0.312, 0, 0]
    ],
    36,
    0.013,
    0.56
  ),
  hem: loft(
    [
      [-0.056, 0.203, 0.143, 0],
      [-0.049, 0.271, 0.195, 0.001],
      [-0.035, 0.281, 0.2, 0.003],
      [-0.017, 0.279, 0.198, 0],
      [0.012, 0.271, 0.194, 0],
      [0.032, 0.262, 0.187, 0],
      [0.043, 0.25, 0.18, 0]
    ],
    48,
    0.026
  ),
  hood: loft(
    [
      [-0.112, 0.036, 0.031, 0.097],
      [-0.078, 0.144, 0.172, 0.043],
      [-0.061, 0.193, 0.18, 0.039],
      [-0.03, 0.218, 0.19, 0.046],
      [0.007, 0.224, 0.21, 0.038],
      [0.054, 0.191, 0.21, 0.021],
      [0.102, 0.166, 0.179, 0.016],
      [0.136, 0.191, 0.195, 0.02],
      [0.161, 0.151, 0.151, 0.02],
      [0.126, 0.107, 0.104, 0.02]
    ],
    40,
    0.037
  ),
  skull: faceMesh(),
  cap: loft(
    [
      [-0.024, 0.17, 0.188],
      [-0.013, 0.182, 0.199],
      [0.018, 0.185, 0.202],
      [0.047, 0.184, 0.2],
      [0.086, 0.178, 0.193],
      [0.127, 0.157, 0.172],
      [0.149, 0.135, 0.152],
      [0.17, 0.102, 0.121],
      [0.192, 0.066, 0.076],
      [0.202, 0, 0]
    ],
    48,
    0.008
  ),
  pad: loft(
    [
      [-0.46, 0.11],
      [-0.425, 0.365],
      [-0.277, 0.471],
      [0.184, 0.47],
      [0.324, 0.448],
      [0.474, 0.33],
      [0.48, 0.1]
    ],
    22,
    0.01,
    0.52
  )
}
export function roundedRock(n, roughness, facets = 1, parent = null) {
  return surface(
    2 * n,
    n,
    (i, t) => {
      const a = (PI * i) / n - half,
        r = max(0.001, cos(a))
      let x = sin(t) * r,
        y = sin(a),
        z = cos(t) * r
      let peak =
        sin(x * 8.4 + z * 4.7) * cos(y * 9.36) +
        0.58 * sin(y * 16.71 + z * 10.25) * sin(15.2 * x + 2.6 * z) +
        0.33 * cos(x * 21 - y * 19 + z * 9)
      let f = 0.5 + peak * roughness
      const shape = v => Math.sign(v) * pow(abs(v), facets) * f
      return [shape(x), shape(y), shape(z)]
    },
    parent
  )
}
export function refinements(make, n, count = 3) {
  const levels = []
  while (levels.length < count) {
    const parent = levels.at(-1)
    levels.push(make(n, parent))
    n *= 2
    if (parent) delete parent.grid
  }
  delete levels.at(-1).grid
  return levels
}
export function geomLevel(distance, near, mid, far) {
  const d = distance / (0.48 + 0.52 * geomDetail)
  return step(far, mid, d) + step(mid, near, d)
}
export function drawLOD(levels, f, x, y, z, w, h, d, c, g) {
  const level = Math.ceil(f)
  draw(levels[level], x, y, z, w, h, d, c, g, level - f)
}
export const crag = refinements((n, p) => roundedRock(n, 0.037, 0.84, p), 4),
  puffs = refinements((n, p) => roundedRock(n, 0.017, 1, p), 5, 2),
  [softPuff, cloudPuff] = puffs,
  pebble = roundedRock(3, 0.068, 0.81),
  hairCurl = surface(10, 5, (i, t) => {
    const ang = (i * PI) / 5 - half,
      warp = sin(3 * t + ang * 4.7)
    const r = max(0.001, cos(ang)) * (0.484 + 0.067 * warp)
    return [r * sin(t) + 0.12 * sin(ang * 2), 0.5 * sin(ang) + 0.039 * warp, r * cos(t) + 0.079 * cos(ang * 3)]
  }),
  crown = globe(13, true)
function palmLeaf(level) {
  const data = [],
    parent = level ? [] : null
  const axis = t => [0.52 * t, 0.2 * sin(t * 2.94) - 0.106 * t, 0]
  for (let i = 0; i < 9; i++) {
    const b = axis(i / 9),
      d = axis((i + 1) / 9)
    quad(data, [b[0], b[1], -0.003], b, d, [d[0], d[1], -0.003], [0, 1, 0])
  }
  if (parent) parent.push(...data)
  for (let layer = 0; layer <= level; layer++) {
    const n = [9, 9, 18][layer]
    for (let j = 0; j < n; j++) {
      const t = 0.032 + (0.924 * (j + [0, 0.5, 0.5][layer])) / n
      const b = axis(t),
        d = axis(t + 0.671 / n),
        k = 0.083 * pow(sin(PI * t), 0.59)
      for (let s of [-1, 1]) {
        const x = b[0] + k * 0.87,
          y = b[1] - 0.037 - 0.092 * t,
          z = s * k * 1.16
        const l = [x, y, z],
          r = [x + 0.226 / n, y - 0.01, z * 0.85]
        const tip = [x + k * 0.67, y - 0.054 - sin(j * 24 + t) * 0.024, z * 1.39]
        const start = data.length
        quad(data, b, d, r, l, [0.31, 0.72, s * 0.56])
        tri(data, l, r, tip, [-0.31, 0.72, s * 0.49])
        if (parent)
          for (let i = start; i < data.length; i++) parent.push(layer === level && i % 6 < 3 ? b[i % 6] : data[i])
      }
    }
  }
  return mesh(data, parent)
}
export const fronds = [0, 1, 2].map(palmLeaf)
function firCrown(level, snow) {
  const data = [],
    parent = level ? [] : null
  for (let layer = 0; layer <= level; layer++) {
    const clusters = [7, 8, 11][layer]
    for (let i = 0; i < 5; i++) {
      const t = (i + [0, 0.48, 0.24][layer]) / 5.44,
        h = 0.156 + t * 0.79 + (snow ? 0.025 : 0)
      for (let j = 0; j < clusters; j++) {
        const a = (j * TAU) / clusters + 2.4 * i + 0.17 * sin(i + j * 723) + layer * 0.51
        const width = 0.304 * (1 - t * 0.83) * (1 + 0.215 * sin(j * 3.23 + i * 7.2)) * (snow ? 0.914 : 1)
        const pt = (d, r, y) => [width * d * sin(a + r), h + y, width * d * cos(a + r)]
        const lift = 0.051 * sin(j * 6.51 + i * 7.84 + layer)
        const tip = pt(1, 0, -0.044 + lift),
          ridge = pt(0.54, 0, 0.062 + lift),
          top = pt(0.01, 0, 0.199 + lift)
        const start = data.length
        for (let side of [-1, 1]) {
          let flank = pt(0.58, side * 0.438, 0.019 + lift),
            outer = pt(0.826, side * 0.194, -0.023 + lift)
          let normal = [sin(a + side * 0.74), 0.71, cos(a + side * 0.74)]
          tri(data, top, ridge, flank, normal)
          tri(data, ridge, flank, outer, normal)
          tri(data, ridge, outer, tip, normal)
          const tuft = pt(0.903, side * 0.264, -0.086 + lift)
          tri(data, ridge, outer, tuft, [normal[0], snow ? 0.51 : 0.07, normal[2]])
          if (!snow) tri(data, top, flank, tip, [normal[0], 0.06, normal[2]])
        }
        if (parent)
          for (let k = start; k < data.length; k += 6) {
            const p = layer === level ? top : data.slice(k, k + 3)
            parent.push(...p, data[k + 3], data[k + 4], data[k + 5])
          }
      }
    }
  }
  return mesh(data, parent)
}
export const firs = [false, true].map(snow => [0, 1, 2].map(level => firCrown(level, snow)))
// Two crown shapes for the mountain trails. Boughs spiral around
// a tapered trunk, with a short wind-bent leader and hanging tips.
// Keep the main crown through every detail level. Extra sprays
// grow from their own branch collars as the camera approaches.
export const trailFirs = [0, 1].map(kind => {
  const bark = [],
    leaves = [],
    caps = [],
    green = [],
    white = []
  const axis = y => [0.047 * y * y + 0.009 * y * sin(y * 11), y, (kind ? -0.031 : 0.039) * y * y]
  const ring = (y, a, r) => {
    const p = axis(y)
    return [p[0] + r * sin(a), y, p[2] + r * cos(a)]
  }
  const wood = [
    [-0.064, 0.046],
    [0.119, 0.04],
    [0.33, 0.025],
    [0.638, 0.016],
    [0.925, 0.006],
    [0.996, 0.001]
  ]
  const p = (i, j) => {
    const [y, r] = wood[i]
    return ring(y, (TAU * j) / 6 + 0.142 * i, r * (j % 2 || i > 1 ? 1 : 1.205))
  }
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 5; i++) {
      quad(bark, p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j))
    }
  const base = kind ? 0.283 : 0.388
  for (let j = 0; j < 4; j++) {
    const y = base * (0.613 + j * 0.141),
      a = j * 2.399
    const tip = ring(y - 0.027 + 0.031 * sin(5.377 * j), a, 0.086 + 0.044 * sin(j * 1.372))
    const top = axis(y + 0.012),
      bottom = axis(y - 0.016)
    for (const side of [-1, 1]) {
      const arm = ring(y, a + side * 0.31, 0.034)
      tri(bark, top, tip, arm)
      tri(bark, bottom, arm, tip)
    }
  }
  let extent = 0
  for (let level = 0; level < 3; level++) {
    const old = level ? leaves.slice() : null,
      dust = level ? caps.slice() : null
    const n = [31, 41, 61][level]
    for (let i = 0; i < n; i++) {
      const j = i + level * 47 + kind * 137
      const t = (i + 0.32 + 0.184 * cos(j * 6.873)) / n
      const a = 2.399963 * j + 0.14 * cos(j * 3.471),
        u = sin(a),
        v = cos(a)
      const height = 0.997 - (0.997 - base) * pow(1 - t, 1.246),
        p = axis(height)
      const span = (0.285 + 0.057 * kind) * (1 - 0.88 * pow(t, 1.571)) * (1 + 0.228 * sin(j * 3.654) - level * 0.128)
      const drop = (0.147 + 0.052 * kind) * (1 - 0.695 * t) * (1 + 0.33 * cos(j * 1.867))
      const bend = 0.123 * sin(3.774 * j)
      const point = (r, w, h) => {
        const d = span * r,
          x = span * (w + bend * r * r)
        const q = [p[0] + d * u + x * v, height + h * drop, p[2] + d * v - x * u]
        extent = max(extent, Math.hypot(q[0], q[2]))
        return q
      }
      const root = point(0.018, 0, 0.016),
        ridge = point(0.49, 0, 0.09)
      const tip = point(1, 0, -0.459 - 0.16 * cos(j * 2.483))
      const start = leaves.length,
        snow = caps.length
      for (const side of [-1, 1]) {
        const w = side * (0.311 + 0.093 * sin(j * 4.413 + side))
        const shoulder = point(0.518, w, -0.25),
          wing = point(0.836, w * 0.61, -0.389),
          tail = point(0.722, w * 0.97, -0.781 - 0.232 * sin(j * 4.132 + side))
        const top = [u + side * 0.61 * v, 0.785, v - side * 0.61 * u],
          shade = [u + side * 0.75 * v, -0.12, v - side * 0.75 * u]
        tri(leaves, root, ridge, shoulder, top)
        tri(leaves, ridge, shoulder, wing, top)
        tri(leaves, ridge, wing, tip, top)
        tri(leaves, wing, shoulder, tail, shade)
        const lift = (q, h) => [q[0], q[1] + h, q[2]]
        const rootIce = lift(root, 0.0008),
          peak = lift(ridge, 0.0068),
          edge = lift(shoulder, 0.0012)
        tri(caps, rootIce, peak, edge, top)
        tri(caps, peak, edge, lift(wing, 0.0009), top)
        tri(caps, peak, lift(wing, 0.0009), lift(tip, 0.0008), top)
      }
      if (level)
        for (const [next, last, from] of [
          [leaves, old, start],
          [caps, dust, snow]
        ])
          for (let k = from; k < next.length; k += 6) last.push(...p, next[k + 3], next[k + 4], next[k + 5])
    }
    green.push(mesh(leaves, old))
    white.push(mesh(caps, dust))
  }
  return { trunk: mesh(bark), green, white, extent }
})
export function drawTrailFir(tree, w, h, level, tint, snow) {
  draw(tree.trunk, 0, 0, 0, w, h, w, 0x573a28, 3.03)
  drawLOD(tree.green, level, 0, 0, 0, w, h, w, tint, 3.53)
  if (snow) drawLOD(tree.white, level, 0, 0, 0, w, h, w, 0xc8ddeb, 2.69)
}
export function trailFir(x, y, z, h, snow, thin, id, clearance = 5.051) {
  const tree = trailFirs[+(sin(5.763 * id) > 0.23)]
  const tint = fade(snow ? 0x204638 : 0x183d2e, snow ? 0x3d685e : 0x315337, 0.5 + 0.5 * cos(id * 3.316))
  // Bound even the longest bough, regardless of yaw or detail.
  const w = min(h * thin, (abs(x) - clearance) / tree.extent)
  const level = geomLevel(Math.hypot(M[11] + z, x), 5, 22, 49)
  at(x, y, z, 0, id * 2.399963, 0, () => drawTrailFir(tree, w, h, level, tint, snow))
}
export function leafMass(count) {
  const o = []
  for (let j = 0; j < count; j++) {
    let angle = j * 2.399963,
      dy = (j + 0.45) / count,
      rad = sqrt(1 - dy * dy),
      x = rad * cos(angle) * 0.49,
      y = 0.48 * dy,
      z = rad * sin(angle) * 0.49
    const p = [x * 0.69, y * 0.66, z * 0.69],
      a = [x - z * 0.2, y + 0.04, z + x * 0.19],
      b = [x + z * 0.21, y - 0.007, z - x * 0.2],
      tip = [x * 1.19, y + 0.039 * sin(j), z * 1.19]
    tri(o, p, a, tip, [x * 2, 0.5 + y, z])
    tri(o, tip, b, p, [x, 0.24 + y, z * 2])
  }
  return mesh(o)
}
export const shrub = leafMass(129)
export function lod(z) {
  let d = abs(M[11] + z)
  return d < 18 + 15 * detail && quality > 0 ? 2 : d < 52 + 12 * detail ? 1 : 0
}
// Thin but closed, undulating arcs behind the ridgeline. They are drawn with the
// rest of the 3D sky and inherit the same sky radiance as the atmosphere.
function polarArc() {
  const data = []
  function point(i, k, h) {
    let t = i / 68,
      q = t * 1.28,
      r = 144 + 10 * sin(4.1 * t) + 7.2 * sin(8.1 * t)
    let height = 8 + 5.1 * sin(4 * t + 0.57) + 6 * cos(7 * t) + 4.5 * sin(1.86 * t)
    return [sin(q) * (r + k), height + h * 34, -cos(q) * (r + k)]
  }
  for (let i = -68; i < 68; i++) {
    for (let k of [-1, 1]) {
      quad(data, point(i, k, 0), point(i + 1, k, 0), point(i + 1, k, 1), point(i, k, 1))
      quad(
        data,
        point(i, -1, (k + 1) * 0.5),
        point(i, 1, (k + 1) * 0.5),
        point(i + 1, 1, (k + 1) * 0.5),
        point(i + 1, -1, (k + 1) * 0.5)
      )
    }
  }
  return mesh(data)
}
export const polarLights = polarArc()
