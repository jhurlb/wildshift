'use strict'
import {
  PI,
  TAU,
  abs,
  at,
  atan2,
  ball,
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
  max,
  mesh,
  min,
  rnd,
  rock,
  rod,
  round,
  sceneryBays,
  sin,
  sqrt,
  step,
  tri
} from './render.js'
import { drawLOD, pebble, refinements, softPuff, surface } from './models.js'
import { sloop } from './worldModels.js'
import {
  LANE,
  coastBed,
  cream,
  height,
  mod,
  orange,
  palm,
  section,
  signs,
  skyState,
  timeAt,
  turq,
  yellow
} from './route.js'
import { runner } from './rider.js'
import { carbon, cement, limestone, spire, viaduct } from './coast.js'
import { beachSkins, linen } from './strand.js'
import { reservedCurb, tramWay } from './highStreet.js'
import { crossTraffic, crossingSignal, pedestrian, planter, spectator } from './districts.js'
import { alloy, concrete, girder, graphite, oxide } from './crossings.js'
import { text3 } from './interface.js'
import { branchHeight, stageAt } from './stages.js'
// Port Circuit and High Street share the same quay, with a service road
// above the tide and an elevated return line that rests on the quay.
export function portPromenade(sec) {
  const u = sec.u / sec.len
  return sec.id === 6
    ? (u < 0.224 && !((sec.u > 10 && sec.u < 40) || (sec.u > 120 && sec.u < 150))) ||
        (u > 0.397 && u < 0.622) ||
        (u > 0.722 && u < 0.856)
    : (u > 0.079 && u < 0.222) || (u > 0.38 && u < 0.546) || (u > 0.73 && u < 0.858)
}
export function portDetail(s, from, to) {
  return step(from, to, abs(D - s) / (0.502 + 0.498 * geomDetail))
}
// Surfaces and sidewalks are separate. A side road ends one half metre
// behind its stop island, with the near corner clear for the crossing bus.
export const walkTop = 0.178
function quayBase(s, sec, kart, cross, upper) {
  const open = portPromenade(sec)
  const edge = open ? 10.61 : 39
  box((edge - 39) * 0.5, -3.49, 0, 39 + edge, 6.74, 10, 0x706e66, 6.1)
  // Share the pier water's unbent outer vertices on both sides.
  box(0, -3.05, 0, 210, 1, 10, 0x236380, 2.08)
  harbourSpan(s, sec)
  if (open) {
    box(10.456, -1.785, 0, 0.35, 3.813, 10, 0xa59179, 6.1)
    if (kart || !cross) harbourRail(9.853, 0.178, 0, 10)
    if (!cross && sec.u % 40 === 15 && s - D < 89) {
      const z = 2.17 * sin(s)
      at(
        21 + 3.131 * cos(s),
        -2.52 + 0.089 * sin(time + s),
        z,
        0.026 * sin(time + s),
        0.422 * sin(s),
        0.048 * cos(time + s),
        sloop,
        1.481
      )
    }
  }
  if (kart && sec.u === 5)
    for (let a of signs)
      for (let j = 0; j < (open && a > 0 ? 1 : 6); j++) {
        const x = a * (6.73 + 4.89 * j)
        cyl(x, -3.36, 5.04, 0.739, 6.42, 0x3f3830)
        box(x, -0.231, 5.27, 1.24, 0.616, 0.77, graphite, 6.29)
      }
  if (kart) {
    for (const a of signs) {
      const width = a > 0 && open ? 5.494 : 10.121
      box(a * (5.09 + width * 0.5), -0.184, 0, width, 0.724, 10, 0x918579, 6.1)
    }
  } else {
    if (cross) {
      // Only the side streets extend beyond the kerbs. One 74 m slab
      // would put its corners outside the road bend, opening a wedge at
      // the seam. Share the asphalt edges all the way to the sidewalk.
      for (const a of signs) {
        box(a * 7.6725, -0.36, -2.742, 5.767, 0.72, 4.516, 0x3a4450, 3.32)
        box(a * 23.778, -0.36, -2.742, 26.444, 0.72, 4.516, 0x3a4450, 3.32)
      }
      if (open)
        for (let i = 0; i < 3; i++) {
          const x = 14.625 + i * 8.84
          box(x, -1.727, -2.757, 0.868, 3.037, 3.978, cement, 6.1)
        }
    }
    for (const a of signs) {
      const len = cross ? 5.479 : 10,
        z = (10 - len) * 0.5
      box(a * 7.667, -0.181, z, 5.778, 0.718, len, 0xa79f8d, 6.1)
      const n = cross ? 3 : 5
      for (let j = 0; j < n; j++)
        box(a * 4.829, 0.117, z + len * ((j + 0.5) / n - 0.5), 0.204, 0.167, len / n - 0.021, 0xbcc1ba, 6.1)
      if (cross) {
        box(a * 5.047, 0.179, 1.94, 0.467, 0.021, 2.911, 0xcf9b3e, 6.18)
        box(a * 7.766, 0.129, -0.461, 5.529, 0.146, 0.093, 0xa99f87, 6.1)
      }
    }
  }
  if (upper && sec.u % 20 === 5) {
    const rise = branchHeight(s, sec)
    if (rise > 0.82) {
      for (let a of signs) box(a * 3.55, (rise - 0.93) * 0.5, 0, 0.985, rise - 0.49, 1.355, cement, 6.1)
      box(0, rise - 0.816, 0, 10.552, 0.791, 1.782, limestone, 6.1)
    }
  }
}
// Four spans per tile follow the eased grade within a centimetre at the
// steepest city ramp. Paint and tyre kerbs share the same local frame.
function rampPavement(s, kart) {
  const parent = M
  M = identity
  for (let i = 0; i < 4; i++) {
    const cut = s - 5 + i * 2.5,
      y0 = height(cut),
      y1 = height(cut + 2.5)
    at(
      0,
      (y0 + y1) * 0.5 - trackY,
      D - cut - 1.25,
      atan2(y1 - y0, 2.5),
      0,
      0,
      () => {
        box(0, -0.192, 0, kart ? 10.251 : 9.841, 0.384, 2.5, 0x3a4450, 3.32)
        for (let a of signs) {
          box(a * 4.42, 0.012, 0, 0.112, 0.024, 2.5, kart ? cream : yellow, 3.335)
          const length = i < 2 ? (i === 0 ? 1.316 : 1.416) : i === 2 ? 1.416 : 1.316
          box(a * LANE * 0.5, 0.013, (i % 2 ? 1 : -1) * (1.25 - 0.5 * length), 0.095, 0.026, length, 0xf3f0db, 3.335)
          if (kart)
            for (let j of signs) box(a * 4.76, 0.041, 0.625 * j, 0.53, 0.094, 1.242, j < 0 ? 0xd5cec0 : 0x9f3422, 6.18)
        }
      },
      1,
      1,
      Math.hypot(2.5, y1 - y0) * 0.4
    )
  }
  M = parent
}

function portAsphalt(s, kart) {
  coastBed(s, cube, 0, -0.175, kart ? 10.26 : 9.578, 0.35, 10, 0x3a4450, 3.32)
}
export function portRoad(s, sec) {
  const kart = sec.id === 6
  if (occlusion === 1) return portAsphalt(s, kart)
  const branch = stageAt(s),
    cross = !kart && !branch && sec.u % 60 === 25
  if (branch) {
    // The road follows the incline. The sea and street-level foundations
    // keep their datum throughout the climb, even on the two eased ends.
    const parent = M
    M = identity
    at(0, height(s) - branchHeight(s, sec) - trackY, D - s, 0, 0, 0, () => quayBase(s, sec, kart, false, true))
    M = parent
    box(0, -0.682, 0, kart ? 18.922 : 11.343, 1.021, 10, cement, 6.1)
    for (let a of signs) box(a * (kart ? 9.37 : 5.641), -0.468, 0, 0.38, 1.034, 10, graphite, 6.29)
    // Over a ten-metre bay the maximum error of a straight chord on
    // this cubic is 75 * rise / ramp². Subdivide above one centimetre.
    if (branch.ramp ** 2 < 7500 * branch.rise && min(s - branch.from, branch.to - s) < branch.ramp + 5)
      return rampPavement(s, kart)
  } else quayBase(s, sec, kart, cross, false)
  if (!kart && !branch) tramWay(s, sec, cross)
  portAsphalt(s, kart)
  if (cross) {
    for (let i = -6; i <= 6; i++) {
      if (abs(i) !== 1) box(i * 0.725, 0.017, 1.86, 0.466, 0.034, 3.123, cream, 3.335)
      else {
        box(i * 0.594, 0.017, 1.86, 0.204, 0.034, 3.123, cream, 3.335)
        box(i * 0.923, 0.017, 1.86, 0.071, 0.034, 3.123, cream, 3.335)
      }
    }
    box(0, 0.014, 4.211, 9.58, 0.026, 0.207, cream, 3.335)
  }
  for (let a of signs) {
    if (!cross) {
      box(a * 4.42, 0.012, 0, 0.112, 0.024, 10, kart ? cream : yellow, 3.335)
      for (let z of [-2.45, 2.45]) box(a * LANE * 0.5, 0.013, z, 0.095, 0.026, 2.731, 0xf3f0db, 3.335)
    }
    if (kart) {
      for (let j = 0; j < 8; j++)
        box(a * 4.76, 0.041, j * 1.25 - 4.375, 0.53, 0.094, 1.242, j % 2 ? 0xe0d8c9 : 0xa83324, 6.18)
    }
  }
}
export function harbourRail(x, y, z, length) {
  const n = Math.ceil(length * 0.5)
  for (let j = 0; j < n; j++) {
    const p = z - length * 0.5 + ((j + 0.5) * length) / n
    box(x, y + 0.493, p, 0.099, 1.012, 0.098, graphite, 6.29)
    box(x, y + 0.099, p, 0.231, 0.201, 0.228, carbon)
  }
  for (let j = 1; j <= 3; j++)
    box(x, y + j * 0.337, z, 0.116, 0.082, length, j === 3 ? 0x87582f : alloy, j === 3 ? 3.04 : 6.53)
}

// Each articulated group of a seated spectator is one indexed mesh.
// The feet and seat stay planted when a spectator raises a scarf.
const grandstandPeople = (() => {
  function segment(out, a, b, r, l, n = 5) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      span = Math.hypot(dx, dy, dz)
    const x = dx / span,
      y = dy / span,
      z = dz / span
    const k = Math.hypot(y, z),
      normal = i => {
        const u = cos((i * TAU) / n),
          v = sin((i * TAU) / n)
        return [u * k, (v * z - u * x * y) / k, (-v * y - u * x * z) / k]
      }
    const p = (a, r, i) => {
      const v = normal(i)
      return [...a.map((m, j) => m + v[j] * r), ...v]
    }
    for (let i = 0; i < n; i++) {
      const s = p(a, r, i),
        t = p(a, r, i + 1),
        u = p(b, l, i + 1),
        v = p(b, l, i)
      out.push(...s, ...t, ...u, ...u, ...v, ...s)
    }
  }
  const trousers = [],
    boots = [],
    arms = [],
    raised = []
  for (let a of signs) {
    const knee = [a * 0.125, 0.055, 0.409]
    segment(trousers, [a * 0.097, 0.068, 0], knee, 0.106, 0.079)
    segment(trousers, knee, [a * 0.14, -0.422, 0.448], 0.079, 0.058)
    segment(boots, [a * 0.14, -0.415, 0.383], [a * 0.14, -0.426, 0.619], 0.065, 0.052)
    const upper = [0.191 * a, 0, 0],
      elbow = [a * 0.238, -0.242, 0.203],
      hand = [a * 0.082, -0.294, 0.386]
    segment(arms, upper, elbow, 0.077, 0.059)
    segment(arms, elbow, hand, 0.062, 0.045)
    const b = [a * 0.302, 0.222, 0.089]
    segment(raised, upper, b, 0.077, 0.062)
    segment(raised, b, [a * 0.285, 0.518, 0.145], 0.063, 0.049)
  }
  return { trousers: mesh(trousers), boots: mesh(boots), arms: mesh(arms), raised: mesh(raised) }
})()
// At distance keep the same hem and shoulders. Collapse the other
// two rings while the hands and caps blend out in the same interval.
const spectatorTorso = refinements(
  (n, parent) => {
    const body = [
      [-0.013, 0.174, 0.151],
      [0.44, 0.23, 0.135],
      [0.538, 0.221, 0.131],
      [0.609, 0.081, 0.083],
      [0.61, 0.0001, 0.0001]
    ]
    return surface(
      n,
      n / 2,
      (i, t) => {
        const [y, w, d] = body[(i * 8) / n]
        return [w * sin(t), y, d * cos(t)]
      },
      parent
    )
  },
  4,
  2
)
export function raceSpectator(col, i, k) {
  const skin = beachSkins[mod(i, 6)],
    lean = 0.031 * sin(i * 13),
    lift = mod(i, 11) < 2
  draw(grandstandPeople.trousers, 0, 0, 0, 1, 1, 1, i % 3 ? 0x262b32 : 0x565852, 3.63)
  drawLOD(spectatorTorso, k, 0, 0, 0, 1, 1, 1, col, 3.63)
  draw(rock, lean, 0.715, 0.027, 0.287, 0.337, 0.299, skin)
  if (k <= 0) return
  const cap = i % 3 ? 0x2e2926 : i % 2 ? linen : col
  draw(rock, lean, 0.818, 0.005, 0.313 * k, 0.181 * k, 0.333 * k, cap)
  if (i % 3 === 0) box(lean, 0.794, 0.177, 0.224 * k, 0.036 * k, 0.159 * k, cap)
  draw(grandstandPeople.boots, 0, 0.0187, 0, k, 1, 1, carbon, 3.61)
  const phase = time * (2.68 + 0.637 * sin(i)) + i * 13
  at(0, 0.477, 0.026, lift ? 0.253 * sin(phase) : 0.041 * cos(phase), 0, lift ? 0.211 * cos(phase) : 0, () => {
    draw(lift ? grandstandPeople.raised : grandstandPeople.arms, 0, 0, 0, k, k, k, col, 3.63)
    if (lift) {
      box(0, 0.52 * k, 0.132 * k, 0.872 * k, 0.136 * k, 0.05 * k, i % 3 ? orange : cream, 3.62)
      for (let a of signs) {
        box(a * 0.321 * k, 0.52 * k, 0.139 * k, 0.061 * k, 0.139 * k, 0.054 * k, 0x233b4b, 3.63)
        draw(gem, a * 0.278 * k, 0.515 * k, 0.157 * k, 0.138 * k, 0.113 * k, 0.157 * k, skin)
      }
    }
  })
  if (k > 0.39) {
    const f = step(0.39, 1, k)
    box(lean, 0.729, 0.168, 0.198 * f, 0.044 * f, 0.037 * f, carbon)
    if (!lift) for (let a of signs) draw(gem, 0.079 * a, 0.173, 0.426, 0.113 * f, 0.098 * f, 0.133 * f, skin)
  }
}
const raceColours = [0x812a23, 0xba8341, 0xb5aba1, 0x265e75, 0x447f76, 0xcb542c, 0x4e507a]
function raceStand(s, a, k) {
  const trim = k % 2 ? 0x1f4d66 : 0x334957
  const distance = abs(M[11]),
    fine = portDetail(s, 37, 17)
  const visible = step(98, 61, distance / (0.742 + 0.258 * geomDetail))
  // The stair in the middle leaves two banks of four seats, with a
  // clear landing on the service walk between the wall and first row.
  for (let j = 0; j < 5; j++) {
    const x = 7.974 + 0.964 * j,
      y = walkTop + 0.515 * j
    box(a * (x + 0.788), y + 0.123, 0, 1.012, 0.768, 10, 0x716f69, 6.1)
    for (let b of signs) {
      box(a * (x + 0.097), y + 0.354, 2.832 * b, 0.504, 0.218, 4.257, trim, 6.18)
      box(a * (x + 0.331), y + 0.641, 2.832 * b, 0.062, 0.583, 4.257, trim, 6.18)
    }
    for (let stepNo = 0; stepNo < 2; stepNo++) {
      const sx = a * (x + 0.067 + stepNo * 0.202),
        sy = y + 0.127 + stepNo * 0.256
      box(sx, sy, 0, 0.202, 0.253, 1.422, 0xb8ae94, 6.1)
      box(sx - a * 0.091, sy + 0.125, 0, 0.038, 0.039 * max(0.02, visible), 1.409, 0xf6c96c, 6.18)
    }
    if (!visible) continue
    const old = occlusion
    occlusion = 1 - (1 - old) * visible
    for (let i = 0; i < 8; i++) {
      const code = floor(s / 10) * 413 + j * 31 + i * 67
      const n = mod(code * 6067, 257)
      if (n % 8 === 1) continue
      const col = raceColours[n % 7],
        sway = sin(code * 2.063)
      const z = (i < 4 ? -1 : 1) * (1.142 + (i % 4) * 1.061) + 0.049 * sway
      at(
        a * (x - 0.004),
        y + 0.458,
        z,
        0,
        -a * half + 0.074 * sway,
        0,
        () => spectator(col, code, fine),
        0.946 + 0.085 * sway,
        1,
        1
      )
    }
    occlusion = old
  }
  box(a * 13.029, 1.331, 0, 1.732, 2.831, 10, 0x565f62, 6.1)
  box(a * 13.778, 3.147, 0, 0.201, 0.953, 10, 0x647a82, 6.29)
  for (const b of signs) {
    const p = [a * 7.695, 0.973, b * 0.678],
      q = [a * 12.35, 3.615, b * 0.678]
    rod(p, q, 0.077, alloy, 1, 6, 6.52)
    for (let j = 0; j < 3; j++) {
      const x = a * (7.695 + 2.3275 * j),
        y = 0.178 + j * 1.287
      cyl(x, y + 0.441, b * 0.678, 0.07, 0.998, alloy, 1, 6, 6.52)
    }
  }
  box(a * 14.338, 3.571, 0, 0.379, 7.196, 0.632, graphite, 6.29)
  // The wall carries the cantilever. Tie its free end back to the mast.
  for (const b of signs) {
    rod([a * 14.338, 4.168, 0], [a * 8.229, 7.244, b * 3.816], 0.182, alloy, 1, 7, 6.29)
    at(a * 11, 7.145, b * 4.691, 0, 0, -a * 0.087, () => {
      box(0, -0.132, 0, 7.168, 0.151, 0.239, graphite, 6.29)
      box(0, -0.207, 0, 6.516, 0.056, 0.149, 0xffd6a2, 3.93)
    })
  }
  at(a * 11, 7.145, 0, 0, 0, -a * 0.087, () => {
    box(0, 0, 0, 8.331, 0.221, 9.97, 0xb6af99, 6.1)
    box(-a * 4.149, -0.057, 0, 0.218, 0.519, 9.988, 0x80432d, 6.18)
    box(-a * 4.257, -0.231, 0, 0.051, 0.079, 9.984, 0xe99c46, 1.89)
  })
}
function raceWall(a, fence) {
  const x = 5.267 * a
  box(x, 0.416, 0, 0.45, 0.848, 10, 0x535a60, 6.1)
  for (let j = -2; j <= 2; j++) box(x - a * 0.224, 0.468, j * 2, 0.069, 0.463, 1.969, j % 2 ? 0xd5cbbb : 0x9c3625, 6.18)
  box(x, 0.825, 0, 0.479, 0.11, 10, 0x2b3239, 6.29)
  // The track's luminous timing strip sits below the fence. Leave a
  // service joint between sections, clear of the red and white kerbs.
  const live = skyState.grid || 0
  if (live > 0) box(5.018 * a, 0.825, 0, 0.034, 0.071, 9.69, fade(0x10161d, 0x57dceb, live), 3.93)
  if (fence) {
    for (let i = -1; i <= 1; i++) box(a * 5.391, 1.491, i * 3.333, 0.061, 1.367, 0.076, graphite, 6.29)
    for (let j = 0; j < 4; j++) box(a * 5.392, 1.101 + 0.346 * j, 0, 0.035, 0.035, 10, alloy, 6.51)
  }
}
function trackLights(a) {
  const x = a * 6.126
  cyl(x, 4.297, 0, 0.183, 8.367, graphite, 0.787, 8, 6.29)
  cyl(x, 0.628, 0, 0.429, 1.023, graphite, 0.823, 8, 6.29)
  at(x, 8.36, 0, 0, 0, a * 0.261, () => {
    box(0, 0, 0, 0.367, 1.253, 2.884, graphite, 6.29)
    for (let i = -1; i <= 1; i++)
      for (let j of signs)
        box(-a * 0.197, j * 0.289, i * 0.874, 0.122, 0.471, 0.724, fade(0xffebc1, 0xcceaff, skyState.grid || 0), 3.93)
  })
}
function timingBridge(s, index) {
  const f = line?.forks.get(section(s).start),
    live = skyState.grid || 0
  for (let a of signs) {
    const x = a * 6.038
    box(x, 3.864, 0, 0.582, 7.9, 0.75, concrete, 6.1)
    box(x - a * 0.291, 3.675, 0, 0.126, 6.28, 0.376, 0x963623, 6.18)
    box(a * 3.219, 7.416, 0, 6.438, 1.132, 1.217, 0x952d1c, 6.18)
    for (let j = 0; j < 4; j++)
      for (let i of signs)
        box(
          a * (4.478 + j * 0.461),
          7.426 + i * 0.224,
          0.636,
          0.455,
          0.444,
          0.068,
          (j + (i > 0 ? 1 : 0)) % 2 ? cream : carbon,
          6.18
        )
    for (let j = 0; j < 3; j++)
      at(a * (2.189 + 0.413 * j), 7.428, 0.651, 0, 0, -0.439, () => {
        box(0, 0, 0, 0.203, 0.788, 0.122, fade(0xffcb6b, 0x4cecd4, live), 3.93)
      })
  }
  box(0, 7.411, 0.637, 2.776, 0.937, 0.171, carbon, 6.29)
  // The transponder updates only when the player's rear bumper clears
  // a rival. Both the HUD and these physical scoring bridges use it.
  if (f?.place) {
    text3('P' + f.place, 0, 7.411, 0.751, 0.751, f.place === 1 ? 0xffcc54 : 0xe0faff, 0.08, 0, 3.93)
    for (const a of signs) {
      const x = 3.726 * a
      box(x, 7.411, 0.653, 0.617, 0.958, 0.143, carbon, 6.29)
      for (let j = -1; j <= 1; j++)
        ball(x, 7.411 + 0.284 * j, 0.737, 0.372, 0.219, 0.16, fade(index % 2 ? 0xffbe4e : turq, 0x37ff9b, live), 3.93)
    }
  } else
    for (let j = -2; j <= 2; j++) ball(j * 0.479, 7.411, 0.749, 0.291, 0.302, 0.155, index % 2 ? 0xffbe4e : turq, 3.93)
}

// The open workshops have a real recess, not a dark pane painted across
// the face. A clear metre at the back of the apron serves both doors.
export function spareKart(c) {
  box(0, 0.211, 0, 1.272, 0.197, 2.172, 0x242b31, 4.12)
  box(0, 0.315, -0.739, 0.411, 0.259, 0.756, c, 4.02)
  box(0, 0.251, -1.021, 1.441, 0.171, 0.19, c, 4.02)
  box(0, 0.251, 1.064, 1.363, 0.227, 0.172, c, 4.02)
  box(0, 0.501, 0.316, 0.608, 0.533, 0.126, graphite, 4.13)
  box(0, 0.404, 0.751, 0.829, 0.279, 0.416, alloy, 4.22)
  rod([0, 0.318, -0.701], [0, 0.779, -0.478], 0.071, graphite, 1, 7, 4.13)
  at(0, 0.782, -0.486, -0.586, 0, 0, () => cyl(0, 0, 0, 0.426, 0.058, 0x2e2d2b, 1, 12, 4.13))
  for (let a of signs) {
    box(0.626 * a, 0.299, 0.012, 0.17, 0.316, 0.944, c, 4.02)
    for (let b of signs)
      at(0.692 * a, 0.247, 0.746 * b, 0, 0, half, () => {
        cyl(0, 0, 0, 0.494, 0.251, carbon, 1, 12, 4.12)
        cyl(0, 0, 0, 0.31, 0.262, alloy, 1, 8, 4.22)
      })
  }
}
function portGarage(s, a, index, elevated) {
  const tint = index % 3 ? 0xa83624 : 0x286a74,
    near = portDetail(s, 54, 22)
  const wall = a * 12.652,
    front = a * 7.867
  box(wall, 1.91, 0, 0.267, 3.746, 10, 0x526173, 6.1)
  box(a * 10.133, 3.96, 0, 5.637, 0.416, 10, 0xbdb6a8, 6.1)
  box(a * 7.413, 3.962, 0, 0.242, 0.682, 10, tint, 6.18)
  box(a * 7.633, 3.705, 0, 0.131, 0.123, 9.366, 0xffcf87, 3.93)
  for (let i = -1; i <= 1; i++) {
    box(front, 1.983, i * 4.801, 0.415, 3.796, 0.371, cement, 6.1)
    box(front - 0.206 * a, 0.758, i * 4.801, 0.112, 1.159, 0.41, graphite, 6.29)
    box(front - 0.256 * a, 1.241, i * 4.801, 0.042, 0.17, 0.415, orange, 1.86)
    box(front - 0.211 * a, 2.593, i * 4.801, 0.112, 0.816, 0.117, 0xffd4a6, 3.93)
    if (i !== 0) box(a * 10.253, 1.822, i * 4.901, 5.127, 3.872, 0.187, 0x49535c, 6.1)
  }
  for (let b of signs) {
    const z = 2.37 * b,
      id = index * 3 + b,
      open = mod(id, 5) !== 0
    box(a * 8.11, open ? 3.46 : 1.936, z, 0.186, open ? 0.712 : 3.546, 4.428, 0x636d70, 6.235)
    box(a * 8.119, open ? 3.1 : 0.224, z, 0.213, 0.131, 4.418, graphite, 6.29)
    box(a * 8.006, 3.264, z, 0.037, 0.128, 4.372, open ? 0xe7ae6a : 0x704034, 1.86)
    if (!open) continue
    box(a * 9.646, 3.713, z, 0.179, 0.097, 3.926, 0xffe2a4, 3.93)
    box(wall - a * 0.141, 1.804, z, 0.079, 1.413, 3.656, 0x1c323b, 6.33)
    box(wall - a * 0.151, 2.61, z, 0.057, 0.122, 3.649, tint, 6.18)
    if (near <= 0) continue
    const colour = raceColours[mod(id, 7)]
    at(a * 9.96, 0.178, z, 0, a * (half + 0.278 * cos(id)), 0, () => spareKart(colour), near)
    if (mod(id, 3) === 1) {
      const x = a * 8.14
      for (let j = 0; j < 3; j++) {
        cyl(x, 0.178 + (0.12 + 0.248 * j) * near, z + b * 1.54, 0.611 * near, 0.249 * near, carbon, 1, 11, 4.12)
        cyl(x, 0.178 + (0.057 + 0.248 * j) * near, z + b * 1.54, 0.618 * near, 0.029 * near, 0x928467, 1, 11, 4.12)
      }
    } else {
      const x = a * 11.709
      box(x, 0.178 + 0.501 * near, z + b * 1.041, near * 0.71, 1.004 * near, 1.43 * near, tint, 6.18)
      for (let j = 0; j < 4; j++)
        box(
          x - a * 0.362 * near,
          0.186 + (0.409 + 0.157 * j) * near,
          z + b * 1.041,
          0.033 * near,
          0.048 * near,
          near * 1.187,
          alloy,
          6.51
        )
    }
  }
  if (!elevated) {
    // Continuous upper gallery with rail and landings along the rear.
    box(a * 10.785, 5.508, 0, 3.901, 2.657, 9.976, 0x6c7778, 6.1)
    box(a * 8.806, 5.558, 0, 0.073, 2.048, 9.626, 0x325678, 1.57)
    for (let j = -2; j <= 2; j++) box(a * 8.722, 5.512, j * 1.818, 0.152, 2.633, 0.145, graphite, 6.29)
    box(a * 10.265, 6.889, 0, 5.156, 0.228, 9.98, limestone, 6.1)
    harbourRail(a * 7.827, 4.171, 0, 9.998)
  }
}
function serviceContainers(s, a, index) {
  const count = 1 + mod(index * 13 + floor(index / 4), 3)
  const tones = [0x8b3024, 0xb0522c, 0x355967, 0x266062, 0x756b57]
  for (let j = 0; j < count; j++) {
    const x = a * 10.029,
      y = 1.448 + j * 2.527
    box(x, y, 0, 4.519, 2.492, 9.769, tones[mod(index + j, 5)], 6.235)
    for (const b of signs) {
      box(x, y + b * 1.209, 0, 4.592, 0.119, 9.889, graphite, 6.29)
      box(x, y, b * 4.869, 4.538, 2.351, 0.109, 0x3f4848, 6.29)
      for (let l = -1; l <= 1; l++) box(x + l * 1.729, y, b * 4.972, 0.079, 2.344, 0.091, alloy, 6.51)
    }
    for (let i = -4; i <= 4; i++) box(x - a * 2.269, y, i, 0.067, 2.412, 0.11, 0x445158, 6.29)
  }
}
function loadingCrane(s) {
  const rust = 0x9c4d2c
  box(8.29, 0.421, 0, 2.744, 0.508, 4.21, cement, 6.1)
  for (let b of signs) {
    for (let a of signs)
      girder([8.36 + a * 1.154, 0.517, b * 1.93], [8.36 + a * 0.576, 9.38, b * 0.784], 0.35, 0.352, rust, 6.18)
    box(8.36, 7.744, b * 1.047, 1.826, 0.308, 0.426, rust, 6.18)
    const tip = [21.93, 12.692, b * 0.651]
    girder([6.711, 9.136, b * 0.753], tip, 0.28, 0.298, orange, 6.18)
    girder([6.669, 10.851, b * 0.753], tip, 0.239, 0.242, rust, 6.18)
    let last = [7.033, 9.261, b * 0.753]
    for (let j = 1; j <= 12; j++) {
      const u = j / 12,
        to = [7.033 + u * 14.897, 12.692 - (1 - u) * (j % 2 ? 1.842 : 3.431), b * (0.753 - 0.102 * u)]
      girder(last, to, 0.161, 0.151, rust, 6.18)
      last = to
    }
    rod(tip, [21.919, 6.409, b * 0.271], 0.048, graphite, 1, 6, 6.29)
  }
  box(8.422, 9.271, 0, 4.129, 0.412, 2.176, rust, 6.18)
  box(8.087, 8.232, 0, 1.711, 1.577, 1.635, 0x344c57, 6.33)
  box(21.93, 6.373, 0, 0.687, 0.354, 0.863, orange, 6.18)
  box(6.937, 11.011, 0, 1.03, 0.996, 1.851, graphite, 6.29)
  draw(gem, 6.937, 11.587, 0, 0.296, 0.24, 0.293, 0xff3d19, 3.93)
}
function circuitBlock(i, a) {
  return a > 0 && i < 4 ? 2 : a > 0 && i < 15 ? 3 : mod(floor(i / 6) + (a > 0 ? 3 : 0), 8)
}
export function spectatorBay(sec, a, open = a > 0 && portPromenade(sec), block = circuitBlock(floor(sec.u / 10), a)) {
  return !open && sec.end > 32 && (block === 0 || block === 1 || block === 4 || block === 6)
}
export function circuitDistrict(s, sec) {
  if (s - D < -13) return
  const i = floor(sec.u / 10),
    bridge = sec.u % 180 === 65 && sec.end > 58
  const quay = portPromenade(sec)
  if (bridge) timingBridge(s, i)
  if (sec.end < 31) cityConcourse(s)
  for (let a of signs) {
    const open = a > 0 && quay
    const block = circuitBlock(i, a)
    const stand = spectatorBay(sec, a, open, block)
    raceWall(a, stand)
    // This offset never shares a tile with a scoring bridge. Anchor
    // it to course space, in phase with the spill and mist in render.
    if (s % 40 === 15 && sec.end > 29) trackLights(a)
    if (sec.end < 31) continue
    if (open) {
      if (sec.u % 240 === 85) loadingCrane(s)
      continue
    }
    if (stand) raceStand(s, a, i)
    else if (block === 2 || block === 5) serviceContainers(s, a, i)
    else portGarage(s, a, i, false)
    if (i > 1 && i % 5 === 1) spire(a * 22, -0.167, 0, 8.272, 17 + 12 * (1 + sin(s * 0.019 + a)))
  }
}
export function pitRoad(s, sec) {
  if (s - D < -13) return
  const f = stageAt(s),
    i = floor((s - f.from) / 10),
    u = (s - f.from) / (f.to - f.from)
  const covered = u < 0.265 || u > 0.729 || mod(i, 13) === 4
  for (let a of signs) {
    // Upper aprons meet the garage floor. Set their piles back from
    // the painted kerbs on the two long ramps.
    box(a * 8.967, -0.19, 0, 7.792, 0.736, 10, 0x77787a, 6.1)
    raceWall(a, false)
    const garage = a < 0 || covered
    if (garage) portGarage(s, a, i, true)
    else {
      harbourRail(a * 9.11, 0.181, 0, 10)
      if (i % 5 === 1) trackLights(a)
    }
    if (!covered) continue
    box(5.851 * a, 3.168, 0, 0.401, 6.317, 0.462, graphite, 6.29)
    girder([5.84 * a, 4.082, 0], [3.841 * a, 6.24, 0], 0.216, 0.218, oxide, 6.18)
    box(a * 3.079, 6.256, 0, 6.163, 0.323, 0.396, graphite, 6.29)
    box(a * 4.376, 6.578, 0, 3.963, 0.349, 9.982, 0x787576, 6.1)
    box(a * 3.079, 6.041, 0, 0.194, 0.138, 8.217, i % 3 ? 0xffdc9a : 0x91d9de, 3.94)
  }
}

// Streetside elevations face the pavement. Step the upper floors back
// in groups, retaining the vertical line of the structural piers.
const blockColours = [0xb8a38a, 0x938074, 0x9eaaae, 0x819196, 0xc8bb9e, 0x76665f]
const blockGlass = [0x295375, 0x356371, 0x50758b, 0x3e5361]
function streetBulb(c) {
  return fade(c, 0x0b1116, skyState.blackout || 0)
}
function glazedStore(type, near) {
  const cloth = [0x9e3224, 0x39555a, 0xae6a32, 0x224d61][type]
  box(5.07, 1.659, 0, 8.836, 3.774, 9.692, 0x645d57, 6.1)
  box(0.397, 3.328, 0, 1.422, 0.494, 9.782, 0xa4947d, 6.1)
  box(0.24, 1.568, 0, 0.111, 2.711, 1.975, 0x17343f, 6.33)
  box(0.153, 1.581, 0, 0.079, 2.769, 0.069, graphite, 6.29)
  box(0.156, 2.97, 0, 0.328, 0.158, 1.904, alloy, 6.51)
  box(0.256, 0.163, 0, 0.937, 0.085, 1.926, 0x8b8479, 6.1)
  for (let a of signs) {
    box(0.251, 1.691, a * 1.116, 0.578, 3.319, 0.357, limestone, 6.1)
    box(0.247, 1.691, a * 4.668, 0.613, 3.319, 0.361, limestone, 6.1)
    box(0.405, 1.696, a * 2.893, 0.127, 2.834, 3.312, 0x334956, 1.57)
    box(0.287, 0.478, a * 2.894, 0.282, 0.632, 3.244, cloth, 6.18)
    box(0.271, 1.871, a * 2.892, 0.151, 2.214, 0.067, graphite, 6.29)
    if (type % 2 === 0) {
      at(-0.628, 2.922, a * 2.882, 0, 0, 0.293, () => {
        box(0, 0, 0, 1.614, 0.102, 3.388, cloth, 3.63)
        if (near) for (let i = -3; i <= 3; i++) box(0, 0.045, 0.471 * i, 1.607, 0.038, near * 0.153, linen, 3.63)
      })
      box(-1.383, 2.61, a * 2.882, 0.094, 0.211, 3.375, cloth, 3.62)
      box(-0.209, 2.974, a * 2.868, 0.083, 0.077, 2.951, streetBulb(0xffb163), 3.93)
    } else {
      box(-0.94, 3.017, a * 2.881, 2.128, 0.225, 3.456, cloth, 6.18)
      box(-1.844, 2.913, a * 2.881, 0.123, 0.094, 3.427, streetBulb(0xffc786), 3.93)
      if (near)
        for (let i of signs)
          rod(
            [0.023, 2.436, a * 2.881 + i * 1.446],
            [-1.618, 2.913, a * 2.881 + i * 1.446],
            0.063 * near,
            alloy,
            1,
            6,
            6.51
          )
    }
    if (!near) continue
    box(0.176, 1.432, a * 0.122, 0.099, 0.689, 0.044 * near, 0x987947, 6.58)
    box(-0.074, 2.223, a * 1.121, 0.159, 0.602 * near, 0.219, graphite, 6.29)
    box(-0.153, 2.212, a * 1.121, 0.129, 0.495 * near, 0.184, streetBulb(0xffba79), 3.93)
    for (let j = 0; j < 3; j++) box(-0.023, 0.731 + j * 0.694, a * 1.126, 0.125, 0.043 * near, 0.389, 0xb5ada5, 6.1)
  }
}
export function towerFloors(y, from, width, depth, n, type, wall, near) {
  const h = n * 3.104,
    cx = from + width * 0.5
  const glass = blockGlass[type]
  box(cx, y + h * 0.5, 0, width, h, depth, wall, 6.1)
  for (let j = 0; j < n; j++) {
    const floor = y + 1.522 + j * 3.104
    box(from - 0.038, floor, 0, 0.112, 2.409, depth - 0.677, glass, 1.57)
    box(cx, floor, depth * 0.5 + 0.031, width - 0.716, 2.402, 0.079, glass, 1.57)
    if (near && j < 4) {
      box(from - 0.128, floor - 1.275, 0, 0.416 * near, 0.156, depth - 0.281, wall, 6.1)
      box(cx, floor - 1.277, depth * 0.5 + 0.081, width - 0.491, 0.151, 0.316 * near, wall, 6.1)
    }
  }
  for (let j = -2; j <= 2; j++) {
    const lip = type === 0 ? 0.361 : 0.184
    box(from - 0.121, y + h * 0.5, j * depth * 0.179, lip, h, 0.169, wall, 6.1)
    box(cx + j * width * 0.178, y + h * 0.5, depth * 0.5 + 0.073, 0.161, h, 0.194, wall, 6.1)
  }
  box(cx, y + h - 0.101, 0, width + 0.391, 0.361, depth + 0.178, 0x8a8171, 6.1)
  if (type === 1 || type === 3) {
    for (let a of signs)
      box(from - 0.056, y + h * 0.473, a * (depth * 0.5 - 0.149), 0.379, h * 0.991, 0.324, 0x455366, 6.29)
  }
  return y + h
}
function boulevardBlock(s, a, sec) {
  const i = floor(sec.u / 10),
    type = mod(floor(i / 2) + (a > 0 ? 2 : 1), 4)
  const wall = blockColours[mod(i * 7 + a, 6)]
  const n = 6 + floor(6.44 * (1 + cos(s * 0.047 + a * 1.41)))
  const retreat = n >= 10 ? 6 : n
  const near = portDetail(s, 66, 34)
  at(
    a * 9.47,
    0,
    0,
    0,
    0,
    0,
    () => {
      glazedStore(type, near)
      let y = towerFloors(3.515, 0, 9.381, 9.481, retreat, type, wall, near)
      if (n > retreat) y = towerFloors(y, 1.362, 7.843, 8.899, n - retreat, type, wall, 0)
      box(5.32, y + 0.574, 0, 5.854, 1.433, 5.256, 0x49515a, 6.1)
      if (type === 3) {
        cyl(5.291, y + 2.319, 0, 0.159, 2.717, graphite, 0.733, 6, 6.29)
        draw(gem, 5.291, y + 3.737, 0, 0.211, 0.239, 0.219, 0xff3413, 3.93)
      }
      if (type === 0 || type === 2) {
        // An open terrace over the shop windows. The trough projects just
        // past its supporting slab. Each shrub is planted inside it.
        box(-0.574, 3.476, 0, 1.329, 0.196, 9.583, wall, 6.1)
        box(-1.087, 3.818, 0, 0.368, 0.599, 9.478, 0x985439, 6.18)
        box(-1.038, 4.395, 0, 0.083, 0.071, 9.543, alloy, 6.51)
        for (let i = -2; i <= 2; i++) {
          box(-1.041, 4.246, i * 2.296, 0.062, 0.376, 0.089, graphite, 6.29)
          draw(
            softPuff,
            -1.12,
            4.098,
            i * 1.89,
            0.891,
            0.716 + 0.276 * sin(i + s),
            2.11,
            i % 2 ? 0x4d6736 : 0x366044,
            3.51
          )
          if (near)
            for (let j = 0; j < 3; j++) {
              const h = 0.318 + 0.154 * sin(j + s + i)
              draw(
                pebble,
                -1.442,
                4.07 + 0.131 * sin(i + j),
                1.89 * i + 0.419 * (j - 1),
                near * h,
                near * h,
                near * 0.619,
                type ? 0xe7814f : 0xba3758,
                3.63
              )
            }
        }
      }
    },
    a,
    1,
    1
  )
}
function avenueLight(a) {
  const x = a * 5.489
  cyl(x, 2.558, 0, 0.17, 5.18, graphite, 0.714, 8, 6.29)
  cyl(x, 0.322, 0, 0.281, 0.694, graphite, 0.841, 8, 6.29)
  girder([x, 5.081, 0], [x - 0.674 * a, 5.397, 0], 0.128, 0.147, graphite, 6.29)
  round(x - 0.891 * a, 5.416, 0, 0.922, 0.137, 0.318, 0.061, graphite, 6.29)
  box(x - 1.012 * a, 5.349, 0, 0.534, 0.044, 0.224, streetBulb(0xffe2b1), 3.93)
}
function districtBridge(s, sec, upper) {
  // A recessed glass connector between two complete buildings. The
  // upper deck has a full headroom bay over the inclined road.
  const y = upper ? 18.996 : 9.697
  box(0, y, 0, 19.328, 0.488, 3.421, limestone, 6.1)
  box(0, y + 1.529, 0, 19.161, 2.677, 3.223, 0x45647a, 1.57)
  box(0, y + 2.978, 0, 19.311, 0.351, 3.509, 0x968362, 6.1)
  for (let i = -4; i <= 4; i++) box(i * 2.098, y + 1.482, 1.671, 0.155, 2.842, 0.153, alloy, 6.51)
  box(0, y - 0.221, 1.553, 18.902, 0.132, 0.137, streetBulb(0xffc584), 3.93)
  for (let a of signs) {
    girder([a * 9.517, y - 3.209, 0], [a * 6.018, y - 0.132, 0], 0.375, 0.691, 0x916634, 6.58)
    box(a * 9.412, y - 3.211, 0, 0.491, 0.633, 1.097, cement, 6.1)
  }
}
function sidewalkWalker(s, a, side, index) {
  const toward = index % 3 === 1 ? -1 : 1
  const d = portDetail(s, 67, 41)
  if (!d) return
  const walk = clamp(timeAt(D) - timeAt(s), -2.904, 1.201) * (1.013 + 0.275 * sin(index))
  // Fade at street scale. A distance-dependent body scale pulls both
  // feet back towards the pelvis and breaks their contact with the curb.
  const size = 0.902 + 0.043 * cos(index),
    phase = walk / (0.997 * size) + index * 0.347
  const old = occlusion
  occlusion = 1 - (1 - old) * d
  at(a * side, walkTop, toward * walk, 0, toward > 0 ? PI : 0, 0, () => pedestrian(index, 0, phase), size)
  occlusion = old
}
export function highStreet(s, sec, upper = false) {
  if (s - D < -13) return
  const i = floor(sec.u / 10),
    quay = portPromenade(sec)
  const cross = !upper && sec.u % 60 === 25
  const occupied = cross && crossTraffic(s, sec)
  const near = portDetail(s, 53, 27)
  const portal = sec.end < 12 || sec.u < 9
  if (portal) cityConcourse(s)
  if (!quay && !cross && sec.u % 300 === 195 && sec.end > 21) districtBridge(s, sec, upper)
  for (let a of signs) {
    const open = quay && a > 0
    if (!cross && !open && !portal) boulevardBlock(s, a, sec)
    if (!open && !cross && !portal && sec.u % 60 === 55) spire(a * 26, -0.13, 0, 9.411, 47 + 38 * rnd())
    if (cross) {
      serviceArcade(a, quay)
      at(0, walkTop, 0, 0, 0, 0, () => crossingSignal(a, occupied))
      // Distinct queues face each other across the zebra crossing.
      const wave = step(13, 4, s - D) * step(-5, 1, s - D) * step(1.5, 2.8, runner.x * a)
      const count = 2 + (mod(i + a, 3) === 0 ? 1 : 0)
      for (let j = 0; j < count; j++) {
        const k = i * 11 + j * 7 + (a > 0 ? 1 : 3)
        at(
          a * (5.794 + j * 0.854),
          walkTop,
          1.971 + 0.696 * sin(s * 4 + j * 1.71),
          0,
          a * half + 0.136 * sin(k),
          0,
          () => pedestrian(k, j === 0 ? wave : 0),
          0.901 + 0.057 * cos(k)
        )
      }
    } else if (!portal) {
      const site = reservedCurb(s, a, sec)
      if (!upper && i % 2 === 0 && site?.fire !== s) at(0, walkTop, 0, 0, 0, 0, () => avenueLight(a))
      // Keep pedestrians and street furniture outside the work site.
      if (site) continue
      if ((!upper || branchHeight(s, sec) > 6.51) && (i + a) % 3 === 0) {
        at(0, walkTop - 0.074, 1.727, 0, 0, 0, () => planter(a))
      } else if (!upper && open && i % 3 === 0) at(a * 7.234, walkTop, 2.08, 0, 0, 0, () => palm(0, 0, 0, 6.729, 0.27))
      if (!upper && near && i % 3 === 1) {
        box(a * 5.418, walkTop + 0.414, -3.29, 0.203, 0.836, 0.157, graphite, 6.29)
        box(a * 5.418, walkTop + 0.741, -3.29, 0.219, 0.093, 0.179, 0xca9f55, 1.89)
      }
      if (mod(i * 3 + a, 5) !== 2) sidewalkWalker(s, a, 8.183, i * 13 + a + 17)
    }
  }
}
export function skyWalk(s, sec) {
  if (s - D < -12) return
  const rise = branchHeight(s, sec),
    i = floor(sec.u / 10)
  // The street stays vertical and the viaduct rises between its buildings.
  const parent = M
  M = identity
  at(0, height(s) - rise - trackY, D - s, 0, 0, 0, () => highStreet(s, sec, true))
  M = parent
  for (let a of signs) {
    box(a * 5.173, 0.343, 0, 0.591, 0.712, 10, 0x6e7374, 6.1)
    box(a * 4.899, 0.437, 0, 0.082, 0.112, 10, 0xcf9049, 1.88)
    box(a * 5.136, 1.231, 0, 0.121, 0.093, 10, 0x907044, 6.58)
    for (let j = -2; j <= 2; j++) box(a * 5.136, 0.964, j * 2, 0.071, 0.534, 0.089, graphite, 6.29)
    // Suspended side cables stop at a mast, including the first and
    // last partial bays. Adjacent chords coincide at their tile cuts.
    const offset = mod(i - 1, 5) * 10
    for (let j = 0; j < 4; j++) {
      const start = -5 + j * 2.5,
        left = offset === 0 && start < 0 ? 50 : offset
      if (!stageAt(s - left) || !stageAt(s - left + 50)) continue
      const point = t => {
        const u = (left + t) * 0.02
        return [a * 5.631, 6.683 - 16.881 * u * (1 - u), -t]
      }
      const p = point(start)
      rod(p, point(start + 2.5), 0.145, alloy, 1, 6, 6.51)
      if (j % 2 && offset !== 0) rod([p[0], 0, p[2]], p, 0.06, graphite, 1, 5, 6.29)
    }
    if (i % 5 === 1) {
      const cap = a * 5.631
      girder([a * 5.364, -0.54, 0], [cap, 6.72, 0], 0.473, 0.412, alloy, 6.52)
      box(cap, 6.741, 0, 0.62, 0.721, 0.558, 0x9e5831, 6.18)
      box(cap - a * 0.319, 6.746, 0, 0.079, 0.339, 0.321, streetBulb(0xffcd8b), 3.93)
      girder([cap, 6.714, 0], [a * 3.721, 7.641, 0], 0.292, 0.211, alloy, 6.52)
      box(a * 1.934, 7.628, 0, 3.892, 0.231, 0.264, graphite, 6.29)
    }
  }
}

// The coastal shuttle viaduct runs behind both districts. Adjacent bays
// meet on the piers and carry a narrow deck above the boat masts.
function harbourSpan(s, sec) {
  const stepNo = floor((s - sec.track.circuit) / 30)
  if (mod(s - sec.track.circuit, 30) !== 15) return
  // Complete the viaduct at a covered terminal behind the city hall.
  // Lap lengths are multiples of twenty, so the last bay can be 20,
  // 30 or 40 m. Meet the preceding pier and finish at the seawall.
  if (sec.id === 7 && sec.end < 30) {
    const len = sec.end + 15,
      h = 3.03 + 8.17 * 1.29 + 0.3765
    at(43.496, 0, 15 - len * 0.5, 0, 0, 0, () => {
      box(0, (h - 6) * 0.5, 0, 9.358, h + 6, len, 0x83776b, 6.1)
      draw(viaduct, 0, h + 3.162, 0, 2.082, 1.574, len, limestone, 6.1)
      for (const a of signs) {
        box(a * 3.381, h + 2.59, 0, 2.601, 5.185, len, 0x9b5035, 6.18)
        box(a * 3.989, h + 2.62, len * 0.5, 0.453, 4.856, 0.215, limestone, 6.1)
        box(a * 1.427, h + 3.898, 0, 0.112, 0.085, len - 0.261, streetBulb(0xffc087), 3.93)
      }
      box(0, h + 5.298, 0, 9.691, 0.327, len, limestone, 6.1)
      box(0, h + 5.604, 0, 9.208, 0.293, len, 0x344648, 6.29)
      box(-4.681, h * 0.601, 0, 0.117, 3.222, len - 0.203, 0x314457, 6.33)
      box(-4.699, h * 0.459, 0, 0.143, 0.24, len - 0.224, limestone, 6.1)
    })
    return
  }
  at(43.496, 0, 0, 0, half, 0, () => {
    draw(viaduct, 0, 3.03, 0, 13.726, 8.17, 3.121, 0xb7aea0, 6.1)
    const y = 3.03 + 8.17 * 1.29
    box(0, y + 0.161, 0, 30, 0.431, 3.556, 0x726655, 6.1)
    for (let a of signs) {
      const x = a * 14.358
      box(x, (y - 6) * 0.5, 0, 1.284, y + 6, 3.249, limestone, 6.1)
      box(x, 1.916, 0, 1.305, 2.391, 3.96, 0x8c8270, 6.1)
      box(x, 8.611, -1.687, 0.571, 9.846, 0.309, 0x684f41, 6.18)
      box(x, 3.481, -1.594, 1.337, 0.379, 0.494, 0x897454, 6.1)
      box(x, y + 0.313, -1.765, 0.406, 0.231, 0.171, 0xffba5e, 3.92)
    }
    box(0, y - 0.213, -1.647, 30, 0.463, 0.296, 0x864932, 6.18)
    box(0, y + 0.678, -1.64, 30, 0.725, 0.229, 0xb7ab98, 6.1)
    if (stepNo % 3 === 0)
      for (let z of signs) {
        box(14.918, 15.417, z * 2.181, 2.952, 8.44, 1.332, cement, 6.1)
        box(14.918, 17.268, z * 2.868, 0.741, 7.216, 0.134, 0x946244, 6.18)
        box(14.918, 20.258, z * 2.29, 1.711, 1.386, 1.287, limestone, 6.1)
        draw(gem, 14.918, 21.017, z * 2.29, 0.317, 0.278, 0.311, 0xff7a4b, 3.94)
      }
  })
}
// Piers at the water side of the crossing carry an access arcade.
// Its full-length covered bay hides arriving vehicles until they emerge.
function serviceArcade(a, open) {
  if (open && a > 0) {
    box(29.69, -0.613, -1.993, 15.584, 1.17, 6.293, 0x8b7968, 6.1)
    for (let b of signs) {
      box(16.395, -0.359, -2.548 + b * 2.106, 11.667, 0.731, 0.379, 0x827763, 6.1)
      box(16.395, 0.663, -2.548 + b * 2.106, 11.677, 0.097, 0.107, graphite, 6.29)
      for (let k = 0; k < 5; k++)
        box(11.936 + k * 2.198, 0.354, -2.548 + b * 2.106, 0.119, 0.724, 0.097, graphite, 6.29)
    }
  }
  at(29.472 * a, 0, -2, 0, half, 0, () => {
    draw(viaduct, 0, 3.374, 0, 2.091, 1.648, 15.166, 0x9f9683, 6.1)
    for (let b of signs) box(2.463 * b, 2.687, 0, 0.761, 5.734, 15.188, 0xa69a89, 6.1)
    box(0, 5.627, 0, 5.842, 0.37, 15.297, 0x78452c, 6.18)
    box(0, 6.852, 0, 5.529, 2.248, 15.118, 0x6f767b, 6.1)
    box(0, 6.861, -a * 7.582, 4.613, 1.732, 0.086, 0x426472, 1.57)
    box(0, 8.102, 0, 5.827, 0.392, 15.439, limestone, 6.1)
    box(-2.798, 6.881, 0, 0.093, 1.641, 14.978, 0x345379, 1.57)
    box(-2.848, 3.682, 0, 0.148, 1.89, 14.993, 0x41566c, 1.57)
    for (let j = -3; j <= 3; j++) {
      box(-2.907, 6.856, j * 2.434, 0.253, 2.172, 0.166, cement, 6.1)
      box(-2.921, 2.667, j * 2.434, 0.31, 5.793, 0.252, limestone, 6.1)
      box(-3.065, 2.236, j * 2.434, 0.087, 0.321, 0.14, streetBulb(0xffba6b), 3.93)
    }
    for (let b of signs) box(b * 1.678, 3.922, 0, 0.127, 0.091, 13.335, streetBulb(0xffcd87), 3.93)
  })
}
// A single concourse continues on either side of the city portals. Its
// steps start behind the viaduct piers and lead up to recessed doors.
const concourseBays = sceneryBays()
function cityConcourse(s) {
  concourseBays(s, 0, concourseBay)
}
function concourseBay() {
  for (let a of signs)
    at(
      a * 9.514,
      0,
      0,
      0,
      0,
      0,
      () => {
        box(5.687, 2.934, 0, 10.024, 6.423, 9.958, 0x8f8371, 6.1)
        box(3.401, 5.896, 0, 9.872, 0.814, 9.998, 0xb9ad95, 6.1)
        box(-1.452, 5.861, 0, 0.196, 0.388, 10, 0x71442e, 6.18)
        box(0.519, 2.629, 0, 0.342, 3.889, 7.587, 0x243849, 1.57)
        for (let i = -2; i <= 2; i++) {
          box(0.231, 2.482, i * 1.783, 0.321, 3.887, 0.099, alloy, 6.52)
          box(-0.535, 4.245, i * 1.794, 1.963, 0.127, 0.164, 0xffcc83, 3.94)
        }
        for (let j = 0; j < 3; j++)
          box(-0.336 + 0.332 * j, 0.261 + 0.078 * j, 0, 0.361, 0.177 + 0.156 * j, 7.564, limestone, 6.1)
        box(-0.477, 4.648, 0, 2.311, 0.69, 8.332, graphite, 6.29)
        for (let b of signs) {
          box(-0.212, 2.508, b * 4.225, 1.052, 6.153, 0.794, limestone, 6.1)
          box(-0.784, 2.516, b * 4.225, 0.184, 4.356, 0.367, oxide, 6.18)
          box(-0.862, 2.628, b * 4.225, 0.131, 2.871, 0.164, streetBulb(0xffc68a), 3.93)
          box(0.51, 5.142, b * 2.061, 0.426, 1.083, 4.413, cement, 6.1)
          rod([-0.416, 1.031, b * 3.731], [0.428, 1.555, b * 3.731], 0.055, alloy, 1, 6, 6.52)
          for (let p of signs) cyl(0.004 + 0.417 * p, 0.847 + 0.214 * p, b * 3.731, 0.058, 0.893, alloy, 1, 6, 6.52)
        }
      },
      a,
      1,
      1
    )
}

// Ragged evergreen crowns. Each terminal spray has a closed folded
// leaf profile, so the outer silhouette catches sunlight from both sides.
const streetCrown = refinements(
  (n, p) =>
    surface(
      n * 2,
      n,
      (i, t) => {
        const v = i / n,
          a = PI * v
        const r =
          0.475 * sin(a) * (1 + 0.136 * sin(t * 5 + v * 13) + 0.091 * cos(t * 7 - v * 22) + 0.134 * sin(t * 3 - v * 4))
        return [r * sin(t), -0.481 * cos(a) + 0.091 * r * cos(t * 4 + v * 11), r * cos(t) + 0.064 * v]
      },
      p
    ),
  4,
  2
)
const streetLeaves = (() => {
  const out = []
  for (let i = 0; i < 39; i++) {
    const a = i * 2.4,
      y = -0.317 + (0.681 * (i % 17)) / 17,
      r = sqrt(0.209 - y * y),
      x = r * sin(a),
      z = r * cos(a)
    const u = [x * 0.718, y * 0.659, z * 0.716],
      v = [x * 1.264, y * 1.573 + 0.034 * cos(i), z * 1.266]
    const l = [x + 0.09 * cos(a), y + 0.015, z - 0.107 * sin(a)],
      b = [x, y - 0.081, z],
      q = [x - 0.09 * cos(a), y + 0.015, z + 0.107 * sin(a)]
    for (let [e, f] of [
      [l, q],
      [q, b],
      [b, l]
    ]) {
      tri(out, u, e, f)
      tri(out, f, e, v)
    }
  }
  return mesh(out)
})()
export function streetTree(a, x) {
  const key = Math.round(D - M[11]) + a * 8
  const k = step(43, 17, abs(M[11]) / (0.441 + 0.559 * geomDetail))
  for (let i = 0; i < 5; i++) {
    const p = 2.39 * i + key,
      r = i === 0 ? 0.047 : 0.719
    const dx = r * 0.826 * sin(p),
      z = r * cos(p),
      y = 3.39 + 0.289 * sin(i * 2.3 + key) + (i === 0 ? 0.889 : 0)
    const tint = [0x376846, 0x50682e, 0x637737, 0x365a35, 0x405339][mod(key + i, 5)]
    rod([x, 1.851 + 0.116 * i, 0], [x + dx, y - 0.182, z], 0.134, 0x7b5034, 0.512, 6, 3.04)
    at(x + dx, y, z, 0.191 * sin(p), p + 0.044 * sin(time * 0.812 + i), 0.119 * cos(p), () => {
      drawLOD(streetCrown, k, 0, 0, 0, 1.711, 1.904, 1.919, tint, 3.51)
      if (k) draw(streetLeaves, 0, 0, 0, 1.746 * k, 2.048 * k, 2.011 * k, fade(tint, 0x85a451, 0.41), 3.51)
    })
  }
}
