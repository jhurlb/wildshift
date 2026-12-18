'use strict'
import {
  PI,
  TAU,
  abs,
  at,
  atan2,
  box,
  clamp,
  cos,
  cube,
  cyl,
  draw,
  fade,
  floor,
  gem,
  geomDetail,
  half,
  lathe,
  max,
  mesh,
  min,
  mix,
  quad,
  rnd,
  rod,
  sin,
  sqrt,
  step
} from './render.js'
import { drawLOD, pebble, refinements, sampleKeys, softPuff, surface } from './models.js'
import { cetacean, fleck, reefFish } from './worldModels.js'
import { LANE, coastBed, height, mod, section, signs, speedAt, timeAt } from './route.js'
import { viaduct } from './coast.js'
import { girder } from './crossings.js'
import { stageAt } from './stages.js'
// Tidal Gardens. Build each colony as an instanced volume rather than a
// draw submission for every fork, stem and polyp. The high mesh carries the
// exact lower silhouette plus twigs that recede into their parent branches.
function coralForks(fan) {
  const base = [],
    fine = [],
    parent = []
  function fork(a, b, r, t, secondary = null) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      span = Math.hypot(dx, dy, dz)
    const x = dx / span,
      y = dy / span,
      z = dz / span,
      h = Math.hypot(x, y) || 1
    const n = secondary ? 3 : 4
    r *= fan ? 1.474 : 1.373
    t *= fan ? 1.891 : 1.516
    function spoke(i) {
      const c = cos((i * TAU) / n),
        s = sin((i * TAU) / n)
      const normal = [(y * c - x * z * s) / h, (-x * c - y * z * s) / h, h * s]
      const offset = (p, w) => p.map((v, k) => v + w * normal[k])
      return [offset(a, r), offset(b, t), normal]
    }
    let [p, q, m] = spoke(0)
    for (let j = 1; j <= n; j++) {
      const [u, v, o] = spoke(j)
      for (const [k, d] of [
        [p, m],
        [q, m],
        [u, o],
        [q, m],
        [v, o],
        [u, o]
      ]) {
        fine.push(...k, ...d)
        parent.push(...(secondary || k), ...d)
        if (!secondary) base.push(...k, ...d)
      }
      p = u
      q = v
      m = o
    }
  }
  const root = [0, -0.09, 0]
  if (fan) {
    const hub = [0, 0.158, 0]
    fork(root, hub, 0.044, 0.036)
    let last
    for (let j = -5; j <= 5; j++) {
      const a = j * 0.237 + 0.017 * sin(j * 17),
        len = 0.806 + 0.106 * cos(a * 2) + 0.043 * sin(j * 3.76)
      const point = (u, angle) => [
        len * u * 0.872 * sin(angle) + 0.028 * sin(angle * 5 + u * 12) * u,
        hub[1] + len * u * cos(angle),
        (0.13 * sin(angle * 4 + 0.58) + 0.035 * sin(angle * 11 + u * 10)) * u
      ]
      let from = hub
      for (let i = 1; i <= 3; i++) {
        const next = point(i / 3, a)
        fork(from, next, 0.025 - 0.004 * i, 0.021 - 0.005 * i)
        for (let sign of signs) {
          const tip = point((i + 0.08) / 3, a + 0.139 * sign)
          const centre = from.map((x, k) => mix(x, next[k], 0.41))
          fork(centre, tip, 0.0107, 0.0028, centre)
          if (i > 1) fork(tip, point(i / 3 + 0.107, a + 0.094 * sign), 0.006, 0.001, centre)
        }
        from = next
      }
      if (last) fork(last, from, 0.005, 0.004, last)
      last = from
    }
  } else {
    const hub = [0.012, 0.16, -0.024]
    fork(root, hub, 0.077, 0.062)
    for (let j = 0; j < 9; j++) {
      const a = j * 2.39996,
        reach = 0.2 + 0.22 * sin(j * 4.2) ** 2,
        h = 0.97 - 0.64 * reach + 0.081 * cos(a * 1.35)
      const p = (w, y, t = 0) => [w * cos(a + t), y, w * sin(a + t)]
      const elbow = p(reach * 0.74, 0.36 + 0.1 * cos(a * 2)),
        neck = p(reach, h - 0.102, 0.12)
      fork(hub, elbow, 0.048, 0.033)
      fork(elbow, neck, 0.033, 0.018)
      fork(neck, p(reach, h, 0.21), 0.019, 0.003)
      for (let i = 0; i < 4; i++) {
        const u = 0.14 + i * 0.203,
          side = i % 2 ? 1 : -1
        const joint = elbow.map((v, k) => mix(v, neck[k], u))
        const branch = p(reach * (0.84 + u * 0.24) + 0.098 * cos(a * 2), joint[1] + 0.089, side * 0.39)
        const tip = p(
          reach * (0.84 + u * 0.24) + 0.096 * cos(a * 2),
          branch[1] + 0.092 + 0.087 * sin(i * 7.52 + a),
          side * 0.498
        )
        fork(joint, branch, 0.021, 0.012, joint)
        fork(branch, tip, 0.013, 0.002, joint)
      }
    }
  }
  return [mesh(base), mesh(fine, parent)]
}
// Interleaved ribbon blades twist around a common holdfast. The small
// blades retract into the root as coverage falls below a few pixels.
function ribbonGrass() {
  const base = [],
    fine = [],
    parent = []
  for (let i = 0; i < 13; i++) {
    const a = 2.4 * i,
      r = 0.17 + 0.19 * sin(i * 9.27),
      length = 1 - 0.044 * i,
      w = 0.037 + 0.01 * cos(a * 2.21)
    function point(j, t) {
      const u = j / 5,
        s = a + 0.62 * sin(i + u * 4),
        v = r * (u + 0.22) + 0.12 * u * u
      const blade = w * t * (0.08 + sin(0.55 + u * 2.58) ** 2),
        curl = 0.088 * u * sin(5.6 * u + i)
      return [
        v * sin(s) + blade * cos(s) + curl,
        length * u - 0.057 - 0.12 * blade * t,
        v * cos(s) - blade * sin(s) + 0.037 * u * u
      ]
    }
    for (let j = 0; j < 5; j++) {
      const k = fine.length
      for (let side of signs) {
        const a = point(j, 0),
          b = point(j + 1, 0),
          c = point(j + 1, side),
          d = point(j, side)
        if (side < 0) quad(fine, a, b, c, d)
        else quad(fine, d, c, b, a)
      }
      for (let t = k; t < fine.length; t++) {
        parent.push(i < 5 || t % 6 > 2 ? fine[t] : 0)
        if (i < 5) base.push(fine[t])
      }
    }
  }
  return [mesh(base), mesh(fine, parent)]
}
// Short, thick finger colonies carpet the ledges between the isolated
// larger fans. A single instance contains all the projecting corallites.
const fingerColony = (() => {
  const out = []
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      r = sqrt(i / 15),
      x = sin(a) * 0.337 * r,
      z = cos(a) * 0.319 * r
    const h = 0.73 + 0.19 * sin(2.16 * a) - r * 0.23
    const end = [x * 1.223, h + 0.071, z * 1.271, 0, 1, 0]
    function point(j, t) {
      const b = (j * TAU) / 5 + 0.312 * i,
        u = sin(b),
        v = cos(b)
      return [
        x * (1 + 0.223 * t) + u * (0.142 - 0.036 * t),
        mix(-0.247, h - 0.038, t),
        z * (1 + 0.271 * t) + v * (0.141 - 0.034 * t),
        u,
        0.08 + t * 0.513,
        v
      ]
    }
    for (let j = 0; j < 5; j++) {
      const l = point(j, 0),
        r = point(j + 1, 0),
        u = point(j, 1),
        v = point(j + 1, 1)
      out.push(...l, ...r, ...v, ...v, ...u, ...l, ...u, ...v, ...end)
    }
  }
  return mesh(out)
})()
function encrust(x, y, z, wide, h, c) {
  draw(fingerColony, x, y, z, wide, h, wide * 0.881, c, 5.13)
}

const archRim = (() => {
  const out = []
  const p = (j, r, z) => [(6.218 + r) * cos((PI * j) / 34), 3.129 + (3.163 + r) * sin((PI * j) / 34), z]
  for (let j = 0; j < 34; j++) {
    const a = p(j, 0.015, 0.906),
      b = p(j + 1, 0.015, 0.906),
      c = p(j + 1, 0.327, 0.906),
      d = p(j, 0.327, 0.906)
    const e = p(j, 0.128, 1.046),
      f = p(j + 1, 0.128, 1.046)
    quad(out, a, b, f, e)
    quad(out, e, f, c, d)
  }
  return mesh(out)
})()

const reefMeshes = {
  antlers: coralForks(false),
  fan: coralForks(true),
  grass: ribbonGrass(),
  // An undercut limestone buttress with a rough crown. Every second
  // section on the detailed mesh maps onto the coarse grid.
  ledge: refinements(
    (n, p) =>
      surface(
        n * 2,
        n,
        (i, t) => {
          const u = i / n,
            k = u * 6
          const [y, r] = sampleKeys(
            [
              [-0.39, 0.01],
              [-0.17, 0.49],
              [0.23, 0.455],
              [0.42, 0.376],
              [0.72, 0.483],
              [0.94, 0.306],
              [0.96, 0.001]
            ],
            k,
            false
          )
          const q = r * (1 + 0.101 * sin(3 * t + u) + 0.071 * cos(5 * t - u * 3.43) + 0.087 * sin(7 * t + u * 7))
          const notch = 0.054 * sin(t * 6.1 + u * 2.7) * sin(t * 4.2 - u * 6.3)
          return [
            q * sin(t) + 0.044 * u,
            y + r * (0.11 * cos(3 * t + 0.5) + notch + 0.04 * cos(12 * t + u * 2)),
            q * cos(t)
          ]
        },
        p
      ),
    5,
    2
  ),
  plate: refinements(
    (n, p) =>
      surface(
        n * 2,
        n,
        (i, t) => {
          const [r, y] = sampleKeys(
            [
              [0, -0.16],
              [0.242, -0.082],
              [0.493, 0.029],
              [0.494, 0.053],
              [0.394, 0.025],
              [0.001, -0.016]
            ],
            (i * 5) / n,
            false
          )
          const f = r * (1 + 0.067 * sin(4 * t) + 0.062 * cos(7 * t + 0.5) + 0.057 * sin(11 * t + 0.6))
          return [
            f * sin(t),
            y + f * (0.106 * sin(t) + 0.097 * sin(3 * t + 0.49) + 0.051 * cos(6 * t + 1.1)),
            f * cos(t)
          ]
        },
        p
      ),
    5,
    2
  ),
  sponge: surface(9, 7, (j, t) => {
    const [y, r] = [
      [-0.18, 0.293],
      [0.16, 0.31],
      [0.52, 0.362],
      [0.9, 0.486],
      [1, 0.483],
      [1.007, 0.361],
      [0.824, 0.346],
      [0.525, 0]
    ][j]
    const f = r * (1 + 0.063 * sin(t * 3 + y * 1.7))
    return [f * sin(t) + 0.12 * y * y, y + 0.073 * y * y * cos(3 * t), f * cos(t)]
  })
}
export function reefSeed(n) {
  let h = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

// Long sand ripples drift off the banks and subside at each tile seam.
// Full-width ends use matching vertices, even on the two graded approaches.
const bedX = [-24, -12, -7, -5.4, -4.3, -3.7, -2.8, -1.42, 0, 1.42, 2.8, 3.7, 4.3, 5.4, 7, 12, 24]
const bedGrid = bedX.map(x =>
  Array.from({ length: 13 }, (_, j) => {
    const u = j / 12
    const y =
      sin(PI * u) ** 2 *
      (0.042 * sin(x * 2.1 + u * TAU * 2) + step(3.3, 5.2, abs(x)) * (0.18 + 0.135 * sin(x * 0.69 - u * TAU)))
    return [x, y, u * 10 - 5]
  })
)
export const gardenBed = (() => {
  const data = []
  for (let i = 1; i < bedX.length; i++)
    for (let j = 1; j <= 12; j++) quad(data, bedGrid[i - 1][j - 1], bedGrid[i - 1][j], bedGrid[i][j], bedGrid[i][j - 1])
  return mesh(data)
})()
// Sample the same triangle as the sand mesh, including the diagonal.
// Shells remain partly buried on the ripples and both sloping joins.
function sandAt(x, z) {
  let i = 0
  while (i < bedX.length - 2 && bedX[i + 1] < x) i++
  const t = clamp((z + 5) * 1.2, 0, 12),
    j = min(11, floor(t))
  const u = (x - bedX[i]) / (bedX[i + 1] - bedX[i]),
    v = t - j
  const a = bedGrid[i],
    b = bedGrid[i + 1]
  return (1 - max(u, v)) * a[j][1] + min(u, v) * b[j + 1][1] + (u > v ? b[j][1] : a[j + 1][1]) * abs(u - v)
}
export function reefFloor(s, sec) {
  const bed = t => height(t) - 1.37 * (1 - step(0, 45, min(t - sec.start, sec.finish - t)))
  const y0 = bed(s - 5),
    y1 = bed(s + 5),
    parent = M
  M = identity
  at(0, (y0 + y1) * 0.5 - trackY, D - s, atan2(y1 - y0, 10), 0, 0, () => {
    const span = Math.hypot(10, y1 - y0)
    if (occlusion === 1) return coastBed(s, cube, 0, -0.5, 48, 1, span, 0xd7b575, 5.21)
    coastBed(s, gardenBed, 0, 0, 1, 1, span * 0.1, 0xd7b575, 5.21)
    const detail = step(76, 32, abs(s - D) / (0.49 + 0.51 * geomDetail))
    for (let a of signs) {
      // Lines of luminous shell fragments follow the bottom, including slopes.
      for (let i = -1; i <= 1; i++) {
        const x = a * LANE * 0.5,
          z = i * 3.33
        draw(gem, x, 0.024 + sandAt(x, (z * 10) / span), z, 0.142, 0.09, 1.86, 0x71f5de, 1.92)
        if (detail)
          draw(
            gem,
            x,
            0.027 + sandAt(x, ((z + 1.19) * 10) / span),
            z + 1.19,
            0.111 * detail,
            0.087,
            0.27,
            0xacffe9,
            1.86
          )
      }
      if (!detail) continue
      for (let i = 0; i < 10; i++) {
        const x = a * (i < 2 ? 0.57 + rnd() * 2.68 : 3.26 + rnd() * 1.53),
          z = rnd() * 9.68 - 4.84
        const w = detail * (0.047 + 0.239 * rnd())
        draw(
          pebble,
          x,
          0.073 * w + sandAt(x, (z * 10) / span),
          z,
          w,
          w * 0.53,
          w * 0.82,
          i % 3 ? 0xae9572 : 0xeeb379,
          5.11
        )
      }
    }
  })
  M = parent
}

function antlers(x, y, z, h, col) {
  const tier = step(36, 14, abs(M[11] + z) / (0.41 + 0.59 * geomDetail))
  at(x, y, z, 0, 0.41 * sin(x + z), 0, () => drawLOD(reefMeshes.antlers, tier, 0, 0, 0, h, h, h, col, 5.13))
}
function ribbonPatch(x, y, z, h, c, phase, tier) {
  const drift = time * 1.76 + phase
  at(x, y, z, 0.061 * cos(drift), phase + 0.107 * sin(drift), 0.104 * sin(drift + 0.72), () => {
    drawLOD(reefMeshes.grass, tier, 0, 0, 0, 0.72, h, 0.86, c, 3.52)
  })
}
const reefTints = [
  [0xff7244, 0xe94757, 0xebac3d, 0xd46055, 0xf5a27c],
  [0xff763c, 0xe14f25, 0xfbc356, 0xb83737, 0xf28b43],
  [0xe9768e, 0xaa61d0, 0xffb162, 0xf55475, 0xe292b9],
  [0x875eb2, 0x4655a3, 0xef5593, 0x4c9fa8, 0xc76ec9],
  [0xea6263, 0xe39742, 0x6fa866, 0xd67c76, 0xf39167]
]
// Establish separate stands of like species. Put the taller fans on the
// upper shelf and let each colony grow around a shared central stalk.
function coralStand(x, y, z, h, key, theme, tier) {
  const a = x < 0 ? -1 : 1,
    q = reefSeed(key),
    p = reefSeed(key + 1),
    kind = reefSeed(key + 3)
  const col = reefTints[theme][floor(q * 5)]
  if (kind < (theme === 1 ? 0.54 : 0.182)) {
    // A gorgonian fan has a thin profile edge-on, with through-holes.
    const w = min(h * 1.136, (abs(x) - 4.32) * 1.375)
    at(x, y, z, 0.112 * p, 0.153 * a + 0.416 * sin(key), 0.064 * a * cos(time * 0.7 + key), () => {
      drawLOD(reefMeshes.fan, tier, 0, 0, 0, w, h, w, col, 5.13)
    })
  } else if (kind < 0.62) {
    antlers(x, y, z, h, col)
    if (tier > 0)
      encrust(x - 0.273 * a, y - 0.061, z + 0.341, h * 0.658 * tier, h * 0.49 * tier, fade(col, 0xf19347, 0.51))
  } else if (kind < 0.88) {
    const n = 3 + floor(p * 2)
    const w = h * 0.933
    cyl(x, y + 0.196 * w, z, 0.183 * w, w * 0.68, fade(col, 0x584335, 0.62), 0.59, 6, 5.13)
    for (let i = 0; i < n; i++) {
      const r = i * 2.39 + key,
        span = w * (0.83 + 0.18 * cos(r))
      at(
        x + 0.188 * w * cos(r),
        y + (0.057 + i * 0.154) * w,
        z + 0.193 * w * sin(r),
        0.063 * sin(r),
        r,
        0.094 * cos(r),
        () => {
          drawLOD(reefMeshes.plate, tier, 0, 0, 0, span, span, span, fade(col, 0xf9ad7b, 0.107 * i), 5.17)
        }
      )
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const off = i * 2.39 + key,
        r = h * (0.29 + 0.068 * i)
      at(x + 0.327 * cos(off), y - 0.132, z + 0.331 * sin(off), 0.216 * sin(off), off, 0.14 * cos(off), () => {
        draw(reefMeshes.sponge, 0, 0, 0, r * 0.4, r, r * 0.47, fade(col, 0xff9e37, i * 0.2), 5.19)
      })
    }
  }
}
// Time to pass is constant across laps. This also locates the blue-water
// windows in the ridge where the two humpbacks come into view.
function whaleStation(track, side) {
  const mark = side > 0 ? track.dive : (track.dive + track.bore) * 0.5
  return mark + (side > 0 ? 1.9 : 2.3) * speedAt(mark)
}
export function reef(s, sec, wreck = false) {
  wreck = wreck === true
  const delta = s - D
  if (delta < -17) return
  const depth = step(0, 57, min(sec.u, sec.end))
  const range = abs(delta) / (0.409 + 0.591 * geomDetail)
  const tier = step(32, 12, range),
    near = step(43, 21, range),
    detail = step(68, 43, range)
  const zone = sec.u / sec.len,
    index = floor(s / 10)
  for (let a of signs) {
    const k = (index * 3 + a) * 79,
      cove = step(43, 16, abs(s - whaleStation(sec.track, a)))
    const r = reefSeed(k),
      f = reefSeed(k + 1),
      h = reefSeed(k + 2)
    const peak = 0.5 + 0.5 * sin(s * 0.055 + a * 1.75 + sin(s * 0.117))
    const wall = (1 - cove) * (2.017 + peak * 3.193 + r * 1.047)
    const gap = 1.56 * (1 - peak) + 1.09 * f
    // Walls undulate out of phase. A low window in each ridge admits
    // blue water and a travelling humpback as the other side closes in.
    const high = 1.021 + wall
    draw(reefMeshes.ledge[0], a * (14.261 + gap), -0.222, 1, 12.51, high, 16.87, 0x32484a, 5.11)
    if (index % 2 === 0)
      draw(
        reefMeshes.ledge[0],
        a * (22 + 3 * h),
        -0.34,
        -1,
        18,
        (3.15 + 4.48 * f) * (1 - 0.74 * cove),
        29,
        0x27485b,
        5.11
      )
    const shoulder = 1.37 + 0.38 * peak + wall * 0.608
    const ledge = a * (9.734 + gap * 0.54)
    at(ledge, -0.159, 0.334, 0, 0.352 * sin(k), 0, () => {
      drawLOD(reefMeshes.ledge, tier, 0, 0, 0, 6.12, shoulder, 10.087, 0x504d3c, 5.11)
    })
    if (delta > 85) continue
    const theme = clamp(floor((zone + 0.031 * sin(0.063 * s + a)) * 5), 0, 4)
    const colour = reefTints[theme][floor(5 * h)]
    if (wall > 1.69) {
      const root = shoulder * 0.784
      coralStand(ledge - a * 0.84, root, 0.553, min(7.36 - root, 1.781 + f * 1.163), k + 31, theme, tier)
      if (detail) {
        encrust(ledge - a * 1.065, root - 0.222, -0.823, detail * 1.877, detail * 1.17, colour)
        ribbonPatch(
          ledge - 0.361 * a,
          root - 0.242,
          1.748,
          detail * min(7.38 - root, 2.17 + f),
          0x6c9b45,
          k + 0.48,
          tier
        )
      }
    }
    if (wreck) continue
    for (let j = 0; j < 2; j++) {
      const key = k + 6 + 18 * j,
        b = reefSeed(key),
        m = reefSeed(key + 1),
        n = reefSeed(key + 2)
      const z = 2.38 - 4.84 * j + 1.29 * (m - 0.5)
      const x = a * (6.944 + gap * 0.43 + 0.43 * b)
      const y = (0.916 + (0.884 * peak + 0.81) * b) * (1 - 0.316 * cove)
      const size = (1.588 + 1.226 * n) * (1 - cove * 0.48)
      const color = b < 0.35 ? 0x76594c : b < 0.76 ? 0x485138 : 0x683b33
      at(x, 0, z, 0, 0.388 * sin(key), 0, () => {
        drawLOD(reefMeshes.ledge, tier, 0, 0, 0, 4.073, y, 5.651, color, 5.11)
      })
      const root = y * 0.819
      coralStand(x - 0.483 * a, root, z, size, key + 6, theme, tier)
      if (!detail) continue
      const c = reefTints[theme][floor(5 * m)]
      const toe = a * (5.221 + 0.622 * n + gap * 0.146)
      const mount = detail * (0.61 + m * 0.81)
      draw(reefMeshes.ledge[0], toe, -0.042, z - 1.177, detail * 1.688, mount, detail * 2.758, 0x704f3b, 5.11)
      if (b < 0.652)
        coralStand(
          toe + 0.219 * a,
          mount * 0.786 - 0.059,
          z - 1.205,
          detail * (1.123 + 0.464 * b),
          key + 11,
          theme,
          tier
        )
      else ribbonPatch(toe, mount * 0.772 - 0.053, z - 1.142, detail * (1.311 + 0.773 * n), 0x78944a, key, tier)
      encrust(x - 0.386 * a, root - 0.126, z + 0.991, detail * 1.519, detail * (0.845 + 0.442 * b), c)
      if (m > 0.464)
        encrust(x - 0.771 * a, root - 0.171, z - 0.967, detail * 1.33, detail * (0.714 + 0.572 * b), colour)
      if (near) {
        const rock = a * (5.236 + 0.334 * b)
        draw(
          reefMeshes.ledge[0],
          rock,
          -0.068,
          z + 1.248,
          1.647 * near,
          near * (0.48 + 0.419 * b),
          2.66 * near,
          0x4f5040,
          5.11
        )
        encrust(rock, near * (0.337 + 0.368 * b) - 0.081, z + 1.091, 1.148 * near, (0.48 + 0.425 * n) * near, colour)
        for (let i = 0; i < 3; i++) {
          const v = key + i * 2.4,
            r = (0.146 + 0.196 * reefSeed(key + i + 4)) * near
          draw(
            pebble,
            rock + near * 0.401 * sin(v),
            near * (0.303 + 0.251 * b) - 0.068,
            z + 1.249 + 0.492 * near * cos(v),
            r * 1.24,
            r,
            r,
            c,
            5.11
          )
        }
        ribbonPatch(
          rock - a * 0.361 * near,
          near * (0.248 + 0.241 * b) - 0.067,
          z + 1.248 - 0.571 * near,
          (0.812 + 0.802 * m) * near,
          0x8f9d41,
          -key,
          tier
        )
        if (h > 0.32)
          ribbonPatch(
            x - 0.799 * a,
            root - 0.157,
            z - 0.566,
            min(3.37, 2.26 + n) * near * (1 - 0.577 * cove),
            0x42753c,
            key + 3,
            tier
          )
      }
    }
  }
  if (!wreck && depth > 0.92) reefMonuments(s, sec, tier)
}

// The old estuary viaduct reappears below the waterline. A few pairs
// of piers still carry a full span. Later only the springers remain.
export function gardenSpan(sec) {
  const i = floor(sec.u / 10),
    cells = sec.len / 10
  const run = i - floor(0.349 * cells),
    ruin = i - floor(0.669 * cells)
  if (run === 0 || run === 3 || run === 6) return 2
  if (ruin === 0 || ruin === 2) return -1
  if (i === floor(0.149 * cells) || ruin === 5) return 1
  return 0
}
function reefMonuments(s, sec, tier) {
  const span = gardenSpan(sec)
  if (!span) return
  const full = span === 2,
    stone = 0x8d8870
  const start = 3.129,
    rise = 3.163,
    top = start + rise * 1.29
  if (full) {
    draw(viaduct, 0, start, 0, 6.22, rise, 1.795, stone, 5.11)
    draw(archRim, 0, 0, 0, 1, 1, 1, 0xd6bf8a, 5.11)
    box(0, top - 0.112, 0, 15.681, 0.371, 2.127, 0x746955, 5.11)
    box(0, top - 0.368, 0.914, 0.642, 0.91, 0.461, 0xc4b18b, 5.11)
  }
  for (let a of signs) {
    if (!full && a !== span) continue
    const x = a * 6.998
    box(x, (top - 0.5) * 0.5, 0, 1.578, top + 0.5, 1.832, stone, 5.11)
    if (full) {
      draw(viaduct, a * 12.511, start, 0, 4.741, rise, 1.68, stone, 5.11)
      box(a * 17.961, top * 0.471, 0, 1.471, top * 1.058, 1.812, stone, 5.11)
    } else
      at(x, 0, -5.52, 0, half, 0, () => {
        draw(viaduct, 0, start, 0, 4.746, rise, 1.257, stone, 5.11)
        box(5.527, top * 0.469, 0, 1.583, top * 1.062, 1.637, stone, 5.11)
      })
    for (let j = 0; j < 4; j++) {
      const f = 0.86 + 0.293 * sin(j * 2.48)
      box(x - a * 0.813, 0.379 + j * 0.656, 0.015, 0.169, 0.632, 1.651 * f, 0x716552, 5.11)
    }
    box(x, start, 0, 2.213, 0.334, 2.487, 0x897356, 5.11)
    box(x, top - 0.07, 0, 1.927, 0.409, 2.197, 0x786c56, 5.11)
    if (!full) {
      // The fractured edge ends above the camera even on the outer lane.
      at(x - a * 0.58, top - 0.34, 0, 0, 0, 0.076 * a, () => {
        box(-a * 0.843, 0, 0, 1.996, 0.73, 1.767, stone, 5.11)
        draw(reefMeshes.ledge[0], -1.736 * a, -0.273, 0, 1.259, 0.78, 1.74, 0x786958, 5.11)
      })
    }
    if (s - D > 69) continue
    for (let j = -1; j <= 1; j++) {
      const fx = x + 0.513 * j
      cyl(fx, 4.855, 1.057, 0.253, 3.781, 0xbba682, 0.83, 7, 5.11)
      cyl(fx, 6.83, 1.057, 0.331, 0.245, 0x8b7257, 1.169, 7, 5.11)
    }
    encrust(x + 0.104 * a, start + 0.094, 1.03, 1.47, 0.83, 0xf99543)
    antlers(x - a * 0.838, start + 0.027, 0.536, 1.023, 0xd55f7e)
    for (let j = 0; j < 3; j++) {
      const z = 0.94 + (j % 2) * 0.163
      drawLOD(reefMeshes.plate, tier, x - a * 0.57, 2.17 + j * 0.26, z, 1.44 - j * 0.15, 1, 1.23, 0xc35a3a, 5.17)
    }
    at(x, 2.286, 1.033, 0.317, 0, 0, () => drawLOD(reefMeshes.fan, tier, 0, 0, 0, 1.753, 1.89, 1, 0x934d2f, 5.13))
    ribbonPatch(x - a * 0.967, 0.03, 1.078, 1.61, 0x4b8248, s, tier)
  }
}

// A side route through a flooded iron hull. A single reusable annular
// plate has a real opening and a separate rounded brass coaming.
const hullPanel = surface(24, 3, (i, t) => {
  const outer = 1 / max(abs(sin(t)) / 0.774, abs(cos(t)) / 1.25)
  const r = i === 0 || i === 3 ? outer : 0.464
  return [sin(t) * r, i < 2 ? -0.079 : 0.079, cos(t) * r]
})
const openingRim = lathe(
  [
    [0.071, 0.47],
    [0.076, 0.564],
    [0.144, 0.559],
    [0.203, 0.497],
    [0.19, 0.464],
    [0.068, 0.47]
  ],
  20
)
export function lostHull(s, sec) {
  if (s - D < -14) return
  if (abs(s - whaleStation(sec.track, -1)) < 24) return reef(s, sec)
  reef(s, sec, true)
  const i = floor(sec.u / 10),
    near = step(51, 23, abs(s - D) / (0.42 + 0.58 * geomDetail))
  const iron = 0x46342f,
    bronze = 0xc58b4b,
    colour = 0x986044
  for (let a of signs) {
    const bay = mod(i + a * 2, 7),
      breach = bay === 1 || bay === 2
    const x = a * 5.868,
      side = a * 5.532
    const panel = bay === 3 ? 0x565555 : colour
    // Solid lower strake, then a row of portholes or the broken gap.
    box(x, 0.717, 0, 0.178, 2.628, 10, panel, 6.29)
    box(x - a * 0.093, 1.927, 0, 0.201, 0.146, 10, iron, 6.29)
    if (!breach) {
      box(x, 4.659, 0, 0.179, 2.173, 10, panel, 6.29)
      for (let j = 0; j < 4; j++) {
        const z = 3.75 - 2.5 * j
        at(x, 2.802, z, 0, 0, a * half, () => {
          draw(hullPanel, 0, 0, 0, 1, 1, 1, panel, 6.29)
          draw(openingRim, 0, 0, 0, 1, 1, 1, bronze, 6.52)
          if (near)
            for (let k = 0; k < 8; k++) {
              const t = (TAU * k) / 8
              draw(fleck, 0.524 * sin(t), 0.146, 0.524 * cos(t), 0.058 * near, 0.084 * near, 0.058 * near, iron, 6.52)
            }
        })
      }
      box(x - a * 0.082, 3.666, 0, 0.163, 0.135, 10, iron, 6.29)
    }
    const c = i % 3 === 0 ? 0x513b35 : 0x6d4934
    for (let z of [-2.532, 2.468]) {
      // Ribs bend inwards above head height. Run a second flange on the
      // inside edge to catch a thin line of light from the open deck.
      const rib = [
        [side, -0.22, z],
        [side, 4.03, z],
        [side * 0.904, 5.11, z],
        [side * 0.721, 5.972, z],
        [side * 0.518, 6.426, z],
        [0, 6.84, z]
      ]
      for (let j = 1; j < rib.length; j++) {
        girder(rib[j - 1], rib[j], 0.349, 0.248, c, 6.29)
        if (near) girder(rib[j - 1], rib[j], 0.429, 0.071 * near, iron, 6.29)
      }
      box(side, 1.437, z, 0.641, 0.8, 0.522, iron, 6.29)
      if (near)
        for (let j = 0; j < 3; j++)
          draw(fleck, side - 0.291 * a, 1.179 + 0.229 * j, z, 0.152, 0.101, 0.101, bronze, 6.52)
    }
    // Deck damage alternates across the channel, leaving long skylights.
    if (!breach && bay !== 4) {
      at(4.304 * a, 6.359, 0, 0, 0, -a * 0.452, () => box(0, 0, 0, 3.247, 0.27, 10, panel, 6.29))
      if (bay !== 0) at(1.482 * a, 7.165, 0, 0, 0, -a * 0.142, () => box(0, 0, 0, 3, 0.238, 10, panel, 6.29))
    }
    box(a * 2.911, 6.762, 0, 0.139, 0.448, 10, iron, 6.29)
    for (let j = 0; j < 2; j++) {
      let prev = [x - 0.728 * a, 4.83 - j * 0.126, 2.468]
      for (let k = 1; k <= 6; k++) {
        const u = k / 6,
          loop = sin(u * PI)
        const p = [
          x - a * (0.728 + 0.214 * loop),
          4.83 - j * 0.126 - loop * (0.78 + 0.284 * sin(i + a) + 0.418 * j),
          2.468 - u * 5
        ]
        rod(prev, p, 0.072, iron, 1, 5, 6.29)
        prev = p
      }
    }
    if (s - D > 83) continue
    box(a * 5.347, -0.038, 0, 0.676, 0.632, 10, 0x5d4b41, 6.29)
    const seed = i * 72 + a * 5
    for (let j = 0; j < 3; j++) {
      const z = 3.54 - 3.61 * j + 0.37 * sin(seed + j)
      const x = a * (5.169 + 0.086 * cos(seed + j)),
        h = 0.51 + 0.43 * reefSeed(seed + j)
      drawLOD(reefMeshes.ledge, near, x, 0, z, 1.396, h, 1.93, 0x535644, 5.11)
      if (j === 1) ribbonPatch(x, h * 0.823, z, 1.439, 0x598257, seed * 0.152, near)
      else coralStand(x, h * 0.82, z, 0.846, seed + 13 * j, 3, near)
    }
    if (near)
      for (let j = 0; j < 4; j++) {
        const t = reefSeed(seed + j + 86)
        if (t < 0.416) continue
        const w = reefSeed(seed + j + 44),
          z = 3.991 - j * 2.5 - w * 0.51,
          y = 1.128 + 0.881 * w
        const c = reefTints[3][floor(reefSeed(seed + j + 64) * 5)]
        const r = near * (0.876 + 0.888 * t)
        drawLOD(reefMeshes.plate, near, x - a * 0.132 * near, y, z, r, r * 0.672, r * 0.851, 0x985537, 5.17)
        if (w < 0.64) encrust(x - 0.183 * a * r, y + 0.014 * r, z, r * 0.571, near * (0.296 + 0.521 * w), c)
        else ribbonPatch(x - a * 0.179 * near, y, z, near * (0.534 + 0.292 * t), 0x5a975f, seed + j, near)
      }
    if (breach)
      at(x, 1.697, 0, 0, a * 0.77, 0.06 * cos(s + time), () => {
        drawLOD(reefMeshes.fan, near, 0, 0, 0, 1.614, 2.24, 1.016, 0xe25c25, 5.13)
      })
  }
}

// Small fish travel in loose shoals over the lanes. Keep them high and
// cool-coloured so a single warm silhouette below means a real hazard.
export function reefSchoolClear(s) {
  return !stageAt(s) && !gardenSpan(section(s)) && !gardenSpan(section(s - 4)) && !gardenSpan(section(s + 4))
}
export function gardenShoal(s, track) {
  const sway = time * 0.7 + s
  const side = (s - track.dive) % 124 === 48 ? 1 : -1
  const x = side * 2 + 2.55 * sin(sway),
    y = height(s) - trackY + 5.329
  const yaw = -atan2(1.785 * cos(sway), 0.62)
  const n = 21 + 18 * geomDetail
  for (let j = 0; j < n; j++) {
    const u = j * 2.4 + s,
      phase = time * 2.09 + u
    const r = reefSeed(s + j),
      v = reefSeed(s + 2 * j + 31) - 0.5
    const dx = 1.67 * sin(u) * r,
      dz = 2.19 * r * cos(u) + 0.46 * sin(phase)
    const dy = v * 1.461 + 0.141 * sin(phase + dx)
    const c = j % 3 === 0 ? 0xc4d2ad : 0x72a8b3
    at(
      x + dx,
      y + dy,
      D - s + dz,
      0.114 * cos(phase),
      yaw + 0.123 * sin(phase),
      0.218 * sin(u + sway),
      () => reefFish(phase, c),
      0.381 + 0.389 * r
    )
  }
}
export function baitBall(f) {
  const d = f.event[0].s,
    last = f.event.at(-1).s
  const saved = occlusion
  for (let s = d, j = 0; s < last + 26; s += 33, j++) {
    const ahead = s - D
    if (ahead < -9 || ahead > 62) continue
    occlusion = 1 - (1 - saved) * step(62, 33, ahead)
    const scale = j % 2 ? 1 : -1,
      cx = 1.78 * scale
    const n = 36 + 43 * geomDetail
    for (let i = 0; i < n; i++) {
      const u = i * 2.4 + j,
        seed = reefSeed(i + 18 * j)
      const a = u + time * (1.119 + seed * 0.214)
      const r = 1.19 + 2.341 * seed,
        h = 0.604 * sin(2 * a) + 0.496 * cos(u * 3)
      const x = cx + r * sin(a),
        y = 5.151 + h,
        z = D - s + r * cos(a) + 0.112 * h
      // Bank on the tangent to the torus, folding up into its hollow core.
      at(
        x,
        y,
        z,
        0.331 * cos(2 * a),
        a - half,
        0.318 * sin(a),
        () => reefFish(2 * time + u, i % 5 === 0 ? 0x79b3bc : 0x9bbcc2),
        0.394 + seed * 0.339
      )
    }
  }
  occlusion = saved
}
export function reefWhales(track) {
  for (let a of signs) {
    const s = whaleStation(track, a),
      ahead = s - D
    if (ahead < -19 || ahead > 90) continue
    const t = timeAt(D) - timeAt(s),
      travel = clamp(t * 1.44, -4, 0.5)
    const y = height(s) - trackY + 4.819 + 0.132 * sin(1.35 * t)
    at(
      a * (9.544 - travel),
      y,
      D - s - travel * 0.497,
      0.073 * cos(t),
      a * 1.094 - half,
      -0.065 * a,
      () => cetacean(0.947 * t + a),
      0.874
    )
  }
}
export function bubbleVents(track) {
  const old = occlusion,
    group = layer
  layer = 2
  const first = track.dive + 94,
    level = height(track.dive - 5) - trackY
  for (let s = first + max(0, Math.ceil((D - first - 10) / 43)) * 43; s < min(D + 54, track.bore - 38); s += 43) {
    if (gardenSpan(section(s))) continue
    const x = (s - first) % 86 === 0 ? -4.47 : 4.47,
      z = D - s
    for (let j = 0; j < 8 + 10 * geomDetail; j++) {
      const rand = reefSeed(s + j),
        t = mod(time * (0.237 + 0.151 * rand) + j * 0.617, 1)
      const p = TAU * t + j,
        r = (0.044 + 0.107 * rand) * (0.72 + 0.39 * t)
      const y = height(s) - trackY + 0.116 + t * 5.419
      const dx = 0.231 * sin(p) + t * 0.116 * sin(2 * p),
        dz = 0.273 * cos(p)
      occlusion = 1 - (0.26 + 0.454 * rand) * step(1, 0.76, t) * step(54, 31, -z) * step(0.129, 0.579, level - y)
      draw(softPuff, x + dx, y, z + dz, r, r * 1.089, r, 0x91dbeb, 8.38)
    }
  }
  occlusion = old
  layer = group
}
