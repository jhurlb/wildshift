'use strict'
import { frontier, frontierCourse, frontierGrade, frontierOrder, wildHeight } from './frontier.js'
import {
  PI,
  TAU,
  abs,
  at,
  ball,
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
  lathe,
  max,
  mesh,
  min,
  mix,
  pick,
  pow,
  prism,
  quad,
  rnd,
  rock,
  rod,
  round,
  sin,
  sqrt,
  step,
  tri
} from './render.js'
import { drawLOD, firs, geomLevel, leafMass, pebble, softPuff, surface, trailFir } from './models.js'
import { hull } from './worldModels.js'
import {
  LANE,
  cream,
  heavens,
  height,
  ice,
  ink,
  mod,
  orange,
  palm,
  plumb,
  sailboat,
  sea,
  section,
  signs,
  skyState,
  speedAt,
  turq,
  yellow
} from './route.js'
import { basin, cloud, headlands, ranges, runnel, summitMesh } from './terrain.js'
import { stacks } from './shoreline.js'
import { waterTile, waveY } from './dynamics.js'
import { runner } from './rider.js'
import { cement, limestone, vermilion } from './coast.js'
import { linen } from './strand.js'
import { pedestrian, spectator, streetLamp } from './districts.js'
import { alloy, girder, graphite, oxide } from './crossings.js'
import { liveries } from './traffic.js'
import { branchHeight, sqJS } from './stages.js'
import { frontierTransfer } from './frontierTransfers.js'
import { tender } from './travel.js'
import { frontierEvent } from './frontierEvents.js'
// The same ten metre sections carry the road and the verges, including
// optional lines. Mirror the local X axis so both verges face the rider.
// Give every verge its own random stream. Skipping a distant detail must
// never move the next building, tree, boat, or the opposite bank.
export function frontierScene(s, sec, branch) {
  if (frontierTransfer(s, sec, branch)) return
  const { index: i, u, end } = sec,
    k = floor(u / 10)
  const d = abs(s - D) / (0.64 + 0.36 * geomDetail),
    near = step(68, 26, d),
    fine = step(37, 13, d)
  const airshow = (i === 1 || i === 7) && u > sec.len * 0.67 && end > sec.len * 0.046
  for (const a of signs) {
    seed = (s + 317 * a + 1497) * 97457
    const v = mod(7 * k + 3 * a, 13)
    at(
      0,
      0,
      0,
      0,
      0,
      0,
      () => {
        if (i === 0 && !branch) frontierEvent.yard(s, sec)
        if (i === 8 && frontierEvent.rockFace(s, sec, a, v, near)) return
        switch (i) {
          case 0:
            freightYard(k, a, v, near, fine, branch, end)
            break
          case 1:
            coastalRoad(s, sec, k, a, v, near, fine, branch, airshow)
            break
          case 2:
            mangroveBank(k, v, near, fine, branch, end)
            break
          case 3:
            estuaryQuay(s, sec, k, a, v, near, fine, branch)
            break
          case 4:
            spillway(s, k, a, v, near, fine, branch, u, end, line.forks.get(sec.start)?.fx || 0)
            break
          case 5:
            saltPan(k, a, v, near, branch, u, end)
            break
          case 6:
            lavaField(k, a, v, near, fine, branch, u, end)
            break
          case 7:
            sandstoneSlot(k, a, v, near, branch, airshow, u, end)
            break
          case 8:
          case 9:
            alpineTrail(k, a, v, near, fine, branch, u, end, i === 9)
            break
          case 10:
            frozenHarbour(k, a, v, near, branch, u, end)
            break
          case 11:
            nightMarket(s, sec, k, a, v, near, fine, branch, u, end)
            break
        }
      },
      a,
      1,
      1
    )
  }
}

// Repeated fittings are single indexed meshes. The last two optional
// offsets shear a box in X (bracing) and Y (pitched roofs or awnings).
export function fittings(parts) {
  const out = []
  for (const [x, y, z, w, h, d, lean = 0, pitch = 0] of parts) {
    const pt = (i, j, k) => [x + w * i + lean * j, y + h * j + pitch * i, z + d * k]
    const row = k => [pt(-0.5, -0.5, k), pt(0.5, -0.5, k), pt(0.5, 0.5, k), pt(-0.5, 0.5, k)]
    const a = row(0.5),
      b = row(-0.5)
    quad(out, ...a)
    quad(out, ...b.slice().reverse())
    for (let j = 0; j < 4; j++) {
      const r = (j + 1) % 4
      quad(out, a[j], b[j], b[r], a[r])
    }
  }
  return mesh(out)
}
export const frontierRail = fittings(
  Array.from({ length: 5 }, (_, j) => [0, 0.75, 2 * j - 4, 0.112, 1.27, 0.118]).concat([
    [0, 1.36, 0, 0.17, 0.119, 10],
    [0, 0.82, 0, 0.065, 0.085, 10]
  ])
)
export const loadingLocks = fittings([-1, -0.25, 0.25, 1].map(x => [x, 0, 0.015, 0.064, 2.17, 0.083]))
export const louvres = fittings(Array.from({ length: 8 }, (_, j) => [0, j * 0.12 - 0.42, 0, 0.102, 0.069, 1, 0, 0.054]))
const ironRungs = fittings(
  Array.from({ length: 15 }, (_, j) => [0, j * 0.37, 0, 0.081, 0.076, 0.57]).concat([
    [0, 2.59, 0.325, 0.097, 5.61, 0.075],
    [0, 2.59, -0.325, 0.097, 5.61, 0.075]
  ])
)
export const pitchedRoof = fittings([
  [1.58, 0, 0, 3.16, 0.22, 1, 0, -1.69],
  [-1.58, 0, 0, 3.16, 0.22, 1, 0, 1.69]
])
const archSpan = (() => {
  const o = []
  function point(j, r, z) {
    return [r * cos((j * PI) / 24), r * sin((j * PI) / 24), z]
  }
  for (let j = 0; j < 24; j++) {
    const face = z => [point(j, 1, z), point(j, 1.14, z), point(j + 1, 1.14, z), point(j + 1, 1, z)]
    const a = face(0.5),
      b = face(-0.5)
    quad(o, ...a)
    quad(o, ...b.slice().reverse())
    quad(o, a[0], a[3], b[3], b[0])
    quad(o, a[2], a[1], b[1], b[2])
  }
  return mesh(o)
})()
function stoneArc(rise, radius, base, depth, color, mat) {
  draw(archSpan, 0, base, 0, radius, rise, depth, color, mat)
  for (const a of signs) {
    box(a * radius * 1.07, (base - 1.1) * 0.5, 0, 0.14 * radius, base + 1.14, depth, color, mat)
    box(a * radius * 1.07, base, 0, 0.194 * radius, 0.35, depth + 0.33, limestone, 3.21)
  }
}
export function railDeck(metal, trim) {
  box(5.31, 0.134, 0, 1.26, 0.3, 10, trim, 6.08)
  draw(frontierRail, 5.63, 0.139, 0, 1, 1, 1, metal, 6.29)
  box(4.745, 0.18, 0, 0.16, 0.116, 10, metal, 1.85)
}
export function yardContainer(x, y, z, color, near, fine) {
  // The material's folded steel flutes run down the long sides. The end
  // doors, locking bars, corner posts and carrier plate project beyond them.
  box(x, y + 1.295, z, 2.72, 2.57, 9.65, color, 6.23)
  box(x, y + 2.51, z, 2.83, 0.14, 9.764, fade(color, alloy, 0.37), 6.29)
  if (!near) return
  box(x - 1.374, y + 0.116, z, 0.091 * near, 0.204, 9.76, fade(color, ink, 0.37), 6.29)
  for (const side of signs) box(x - 1.382, y + 1.301, z + side * 4.751, 0.146 * near, 2.45, 0.159, color, 6.29)
  draw(loadingLocks, x, y + 1.294, z + 4.846, 1, 1, near, alloy, 6.29)
  box(x - 1.386, y + 1.979, z + 3.571, 0.092 * near, 0.549, 1.279, linen, 6.18)
  if (fine)
    for (let j = 0; j < 3; j++)
      box(x - 1.436, y + 1.987, z + 3.864 - 0.289 * j, 0.029 * fine, 0.364, 0.169, graphite, 6.18)
}
function freightYard(k, a, v, near, fine, branch, end) {
  const stack = (x, n) => {
    for (let j = 0; j < n; j++) yardContainer(x, 2.59 * j, 0, pick(liveries), near, x < 10 ? fine : 0)
  }
  if (branch) {
    // Bonded warehouse with a sawtooth roof and amber guide strips.
    box(5.87, 3.89, 0, 0.548, 8.01, 10, 0x435564, 6.23)
    box(5.61, 0.34, 0, 0.59, 0.74, 10, 0xca7e37, 6.08)
    box(5.45, 4.18, 0, 0.29, 8.44, 0.37, graphite, 6.29)
    girder([5.45, 5.32, 0], [2.21, 8.51, 0], 0.29, 0.27, alloy, 6.29)
    box(3.41, 7.535, 0, 0.29, 0.156, 8.17, k % 3 ? 0xffc66e : turq, 3.94)
    for (const j of signs) box(3.41, 7.899, j * 3.4, 0.077, 0.609, 0.082, graphite, 6.29)
    box(2.81, 8.37, 0, 5.62, 0.391, 10, 0x596773, 6.13)
    if (v % 2) draw(louvres, 5.529, 3.79, -2, near, 1.74, 3.7, alloy, 6.29)
    if (near) box(5.395, 0.51, 0, 0.174 * near, 0.082, 10, cream, 1.87)
    return
  }
  if (end < 55) {
    railDeck(0x275264, limestone)
    if (end > 25) stack(10.079, (v % 2) + 1)
    else {
      box(13.31, 0.117, 0, 13.717, 0.333, 9.988, 0x898c87, 6.06)
      // An incoming and an outgoing weigh station occupy opposite sides
      // of the quay. Leave a loading apron facing each inspection window.
      if (end > 12 && end > 20 === a < 0) {
        box(7.852, 1.577, 0, 2.561, 2.633, 4.376, 0x9c6444, 6.18)
        box(7.852, 2.113, 0, 2.615, 1.028, 4.411, 0x304752, 6.33)
        box(7.852, 2.956, 0, 2.977, 0.216, 4.722, cement, 6.1)
        for (const j of signs) {
          box(7.852 + 1.211 * j, 2.167, 0, 0.114, 1.321, 4.473, graphite, 6.29)
          box(7.852, 2.167, 2.124 * j, 2.683, 1.264, 0.081, graphite, 6.29)
        }
        box(7.851, 2.168, 0, 0.071, 1.26, 4.489, graphite, 6.29)
        box(7.849, 1.553, 0, 2.687, 0.151, 4.453, oxide, 6.18)
        onlooker(7.41, 0.288, 3.318, k, 'crew')
      } else if (end > 12) {
        const x = 8.417
        for (const b of signs) {
          box(x, 0.397, 2.687 * b, 2.832, 0.249, 2.113, graphite, 6.29)
          for (const c of signs) {
            cyl(x + 0.733 * c, 1.044, 2.687 * b, 0.483, 1.064, oxide, 1, 10, 6.18)
            cyl(x + 0.733 * c, 1.549, 2.687 * b, 0.641, 0.21, cream, 1, 10, 6.29)
          }
        }
        if (a > 0) yardContainer(13.773, 0.271, 0, 0x317374, near, 0)
        else onlooker(8.092, 0.288, 0.21, k + 8, 'crew', 2.269)
      }
    }
    return
  }
  const crane = k % 11 === 4
  if (crane) {
    // Gantry legs straddle the racing line. One trolley and one load per span.
    box(9.641, 7.37, 0, 1.07, 14.74, 1.63, orange, 6.19)
    box(9.641, 0.527, 0, 2.17, 1.19, 3.72, graphite, 6.29)
    girder([9.641, 14.64, 0], [1.66, 11.031, 0], 0.14, 0.192, ink, 6.29)
    girder([9.641, 6.62, 0], [6.11, 10.339, 0], 0.63, 0.75, orange, 6.19)
    if (a > 0) {
      box(0, 10.616, 0, 26.82, 1.328, 1.9, orange, 6.19)
      box(0, 9.961, 0, 26.92, 0.227, 2.13, alloy, 6.29)
      const x = 3.41 * sin(0.217 * time + k)
      box(x, 9.694, 0, 3.47, 0.449, 2.08, graphite, 6.29)
      for (const j of signs) {
        box(x + 1.172 * j, 8.505, 0, 0.056, 2.12, 0.104, ink)
        box(j * 9.64, 14.939, 0, 0.33, 0.42, 0.39, 0xff7762, 3.92)
      }
      box(x, 7.399, 0, 3.19, 0.364, 1.146, yellow, 6.18)
      for (let n = -3; n <= 3; n++)
        at(x + n * 0.426, 7.389, 0.59, 0, 0, -0.51, () => box(0, 0, 0, 0.169, 0.274, 0.079, ink))
    }
  } else if (v < 8) {
    stack(6.967, 1 + (v % 3))
    if (v % 2 === 0) stack(9.91, 3)
  } else {
    box(10.367, 0.102, 0, 10.31, 0.231, 9.89, 0x838b88, 6.09)
    if (v === 8 || v === 12) onlooker(7.691, 0.217, 1.92, k + v, 'crew')
    if (v === 9 || v === 11) {
      const x = 7.37
      cyl(x, 4.651, 0, 0.23, 9.227, alloy, 0.68, 8, 6.29)
      box(x, 8.953, 0, 0.388, 1.38, 3.968, graphite, 6.29)
      for (let j = -2; j <= 2; j++) box(x - 0.227, 8.881, j * 0.721, 0.158, 0.768, 0.537, 0xfce8bf, 3.93)
    }
    for (let j = -1; j <= 1; j++) {
      const x = 5.81
      cyl(x, 0.55, j * 3.751, 0.24, 0.99, oxide, 0.87, 7, 6.29)
      cyl(x, 0.81, j * 3.751, 0.237, 0.195, cream, 0.98, 7, 1.83)
    }
  }
  if (k % 2 === 0) stack(13.794, 1 + (crane ? v % 3 : v % 4))
}

function harbourBeacon(x, y, h) {
  cyl(x, y + h * 0.45, 0, 2.573, h * 0.956, limestone, 0.673, 12, 6.06)
  cyl(x, y + h * 0.72, 0, 2.031, 0.16 * h, oxide, 0.941, 12, 6.18)
  cyl(x, y + h * 0.961, 0, 2.827, 0.29, graphite, 1, 12, 6.29)
  cyl(x, y + h * 0.961 + 0.688, 0, 1.506, 1.136, 0xffde96, 1, 10, 3.92)
  for (const a of signs) cyl(x + 0.736 * a, y + h * 0.961 + 0.68, 0, 0.113, 1.188, ink, 1, 6)
  cyl(x, y + h * 0.961 + 1.607, 0, 2.457, 0.891, oxide, 0.087, 12, 6.18)
}
const harbourBays = fittings([-3, 0, 3].map(z => [0, 0, z, 0.104, 1, 1.498]))
const shutterPairs = fittings([-3, 0, 3].flatMap(z => signs.map(a => [0, 0, z + a * 0.993, 0.145, 1, 0.421])))
const galleryBars = fittings(
  Array.from({ length: 15 }, (_, j) => [0, 0.412, j * 0.513 - 3.591, 0.073, 0.812, 0.062]).concat([
    [0, 0.841, 0, 0.114, 0.084, 7.34]
  ])
)
export function harbourHouse(x, y, floors, wall, trim, near, fine) {
  const h = 2.901 * floors
  box(x + 3.1, y + h * 0.5 - 0.33, 0, 6.2, h + 0.66, 8.79, wall, 6.06)
  draw(pitchedRoof, x + 3.1, y + h + 0.79, 0, 1.114, 1, 9.351, 0x9e4f39, 6.18)
  // Matching gables seal the ends of the pitched roof.
  for (const z of signs) draw(vergeGable, x + 3.1, y + h, 4.31 * z, 6.185, 1.551, 0.19, wall, 6.06)
  box(x + 3.26, y + h + 1.79, -2, 0.79, 1.772, 0.813, wall, 6.08)
  box(x + 3.26, y + h + 2.743, -2, 0.937, 0.152, 0.913, oxide, 6.16)
  for (let j = 0; j < floors; j++) {
    const yy = y + 1.453 + j * 2.901
    draw(harbourBays, x - 0.052, yy, 0, 1, 1.83, 1, 0x334d5c, 1.57)
    draw(shutterPairs, x - 0.063, yy, 0, 1, 1.96, 1, trim, 6.21)
    box(x + 3.153, yy, 4.387, 4.91, 1.719, 0.117, 0x36505b, 1.57)
    box(x - 0.13, yy - 1.068, 0, 0.361, 0.163, 8.907, limestone, 6.09)
    if (j === 1 && near) {
      box(x - 0.471 * near, yy - 1.053, 0, 1.012 * near, 0.175, 7.761, limestone, 6.06)
      draw(galleryBars, x - 0.913 * near, yy - 0.99, 0, near, 1, 1, trim, 6.29)
      for (const a of signs) {
        box(x - 0.473 * near, yy - 0.152, 3.578 * a, 0.922 * near, 0.081, 0.09, trim, 6.29)
        if (fine) draw(pebble, x - 0.459 * near, yy - 0.71, 2.711 * a, 0.74 * fine, 0.631 * fine, 1.31, 0x496538, 3.51)
      }
    }
  }
}
export const vergeGable = prism([
  [-0.5, 0],
  [0.5, 0],
  [0, 1]
])
// The moorings and the intake occupy level basins. The viaduct may
// climb or turn over them, but its grade must never tilt the water.
// Sample the two ends of every bay from the same main-route profile.
function basinHeight(s, sec) {
  const datum = sec.track.heights[sec.slot]
  const open = datum + frontierGrade(sec.wild, s - sec.start, sec.len) - 5.21
  if (s < sec.start + 166) return mix(datum - 5.21, open, step(71, 166, s - sec.start))
  const outlet = sec.track.heights[sec.slot + 1] - 0.093
  return mix(open, outlet, step(149, 93, sec.finish - s))
}
export function coastalBasin(s, sec, x, w) {
  const b = basinHeight(s - 5, sec),
    f = basinHeight(s + 5, sec)
  const datum = (b + f) * 0.5 - trackY - M[7]
  plumb(() => {
    M[6] = (b - f) * 0.1
    box(x, datum - 1, 0, w, 2, 10, sea, 2.08)
  })
  return datum
}
export function coastalRoad(s, sec, k, a, v, near, fine, branch, airshow) {
  if (sec.end < 96) {
    // The viaduct narrows between the reservoir inlet towers.
    const rise = step(101, 0, sec.end)
    railDeck(0x275264, limestone)
    coastalBasin(s, sec, 34.81, 58.09)
    box(4.866, -4.326, 0, 1.119, 7.164, 2.02, cement, 6.06)
    const h = 8.347 * rise + 0.331
    box(9.127, 0.5 * h - 1.616, 0, 4.15, h + 3.368, 10, 0x878c83, 6.08)
    box(7.182, h, 0, 1.631, 0.386, 10, limestone, 6.08)
    box(6.793, h * 0.5, 0.974, 0.619, h, 1.371, 0x9c9485, 6.08)
    if (sec.end < 41) {
      box(6.843, h * 0.619, -1.977, 0.551, h * 0.451, 2.744, 0x26383c, 6.29)
      for (let j = -2; j <= 2; j++) box(6.521, h * 0.626, -1.977 + j * 0.51, 0.124, h * 0.472, 0.166, oxide, 6.18)
    }
    return
  }
  if (a === 1) {
    const water = coastalBasin(s, sec, 43, 87)
    railDeck(0x275264, limestone)
    // Pilings remain long enough under the higher alternate viaduct.
    box(4.741, -8.87, 0, 1.397, 15.88, 1.764, cement, 6.09)
    if (branch && k % 4 === 0) {
      girder([5.719, 0.28, 0], [7.937, 8.251, 0], 0.414, 0.386, limestone, 6.06)
      girder([7.937, 8.251, 0], [-0.13, 9.166, 0], 0.367, 0.432, 0x60737d, 6.29)
      rod([7.941, 8.153, 0], [5.64, 0.74, 4.829], 0.091, alloy, 0.91, 7, 6.29)
      rod([7.941, 8.153, 0], [5.64, 0.74, -4.829], 0.091, alloy, 0.91, 7, 6.29)
    }
    if (airshow || sec.end < 41) return
    if (k % 7 === 4) plumb(() => sailboat(23 + v * 0.651, water, 0))
    if (k % 7 === 1 || k % 7 === 2) {
      draw(stacks[v % 5].stack[0], 16 + v * 0.32, water, 0, 9, 3.714 + sin(k), 11, 0x938f79, 2.46)
      if (k % 14 === 1)
        plumb(() => {
          const x = 16 + v * 0.32
          harbourBeacon(x, water + 0.54, 8.21)
          // A landing and bolted ladder give the tender a way to reach the light.
          box(x - 4.279, water + 0.395, 1.232, 3.772, 0.376, 1.299, 0x816048, 3.03)
          for (const j of signs)
            cyl(x - 5.961, water + 0.231, 1.232 + j * 0.611, 0.217, 1.789, 0x533f2b, 0.916, 6, 3.03)
          draw(ironRungs, x - 3.233, water + 0.524, 1.232, 1, 0.677, 1, alloy, 6.29)
        })
      if (near) draw(stacks[v % 5].surf[0], 16 + v * 0.32, water + 0.017, 0, 9, 0.026 * near, 11, 0x236380, 2.089)
    }
    return
  }
  railDeck(0x38545b, limestone)
  box(24, -9.843, 0, 37.32, 19.417, 10, 0x87796a, 3.45)
  box(7.264, -0.233, 0, 3.222, 0.614, 10, 0xa49883, 6.07)
  if (branch && k % 4 === 0) {
    girder([5.719, 0.28, 0], [7.937, 8.251, 0], 0.414, 0.386, limestone, 6.06)
    girder([7.937, 8.251, 0], [0.13, 9.166, 0], 0.367, 0.432, 0x60737d, 6.29)
    return
  }
  if (airshow) {
    draw(softPuff, 23, -0.611, 0, 15.41, 5.364, 14.1, 0x6c7941, 2.678)
    draw(pebble, 7.71, -0.061, 0, 2.177, 1.147 + v * 0.071, 9.849, 0x73894d, 2.678)
    draw(stacks[v % 5].stack[0], 25, -4, 0, 10.13, 11 + (v % 3), 13.14, 0xad9878, 2.46)
    return
  }
  const cypress = () => {
    const h = 5.2 + v * 0.211
    cyl(7.162, h * 0.238, 0, 0.231, h * 0.74, 0x695038, 0.7, 7, 3.03)
    draw(softPuff, 7.162, h * 0.621, 0, 1.589, h * 0.891, 1.761, 0x305a41, 2.678)
  }
  if (v < 5) {
    draw(stacks[v].stack[0], 15.91, -4, 0, 16, 10 + v, 13, 0x988f79, 2.46)
    if (v % 2) cypress()
    else if (k % 3 === 0) palm(7.091, -0.368, 0, 8, 1)
  } else
    plumb(() => {
      box(11.69, -0.728, 0, 6.971, 1.479, 9.739, 0xa79880, 6.1)
      harbourHouse(
        8.6,
        0,
        2 + (v % 2),
        [0xe9be84, 0xe3b397, 0xe0caaa, 0xce815d][v % 4],
        v % 3 ? 0x256b67 : 0x395c7b,
        near,
        fine
      )
      cypress()
    })
  if (v === 5 || v === 8 || v === 11) onlooker(7.114, 0.071, 2.517, k + v)
}

// Distant watersheds stay at fixed stations, including across lap edges.
// The low saddle of one ridge reveals a higher shoulder on the next.
// A deep lee slope reaches the surrounding terrain even on the climb.
const frontierWatershed = (() => {
  function bank(phase) {
    // The seam is buried. Keep its normals shared over the windward
    // terraces, even where an exposed buttress joins a softer spur.
    return surface(10, 32, (j, a) => {
      const u = j / 32,
        t = u * TAU + phase
      const face = cos(a),
        h = max(0, 0.42 + 0.58 * sin(a))
      const crest = 0.87 + 0.147 * sin(1.668 * t) + 0.126 * cos(3.712 * t) + 0.088 * sin(6.17 * t + 0.56)
      const rise = pow(max(0.0001, sin(PI * u)), 0.514) * 0.894 * crest
      const tooth = sin(13 * t + 1.897 * h) + 0.626 * cos(19.79 * t - h)
      const x = 0.49 + 0.334 * face + 0.078 * cos(3.7 * t + h) + 0.034 * tooth + 0.086 * h
      const y = sin(a) < -0.72 ? -0.476 : rise * (h + 0.037 * tooth + 0.041 * cos(6 * a - t * 4))
      return [x, y, u - 0.5 + 0.033 * h * sin(3 * t + 0.228 * a) + 0.014 * tooth * h]
    })
  }
  const hills = [bank(0.38), bank(2.37)]
  // Width of the valley floor, relief above it and exposed rock colour.
  const basins = [
    [46, 24, 0x576b63],
    [42, 32, 0x4a6b48],
    [28, 19, 0x355b47],
    [34, 37, 0x536449],
    [32, 46, 0x59684e],
    [36, 16, 0xb49375],
    [37, 42, 0x6b4940],
    [39, 61, 0x985332],
    [33, 44, 0x325342],
    [34, 89, 0x608099],
    [33, 77, 0x546f89],
    [37, 36, 0x535969]
  ]
  // Grade comes from the valley floor. A late branch choice never
  // pitches the horizon onto the elevated path.
  const datum = s => height(s) - branchHeight(s, section(s))
  return function frontierWatershed() {
    for (let s = floor((D - 55) / 90) * 90 + 45; s < D + 318; s += 90) {
      if (s < 0) continue
      const sec = section(s),
        { index: i, u, end, slot, track } = sec
      // Beyond the approach, most basins are entirely behind their
      // existing high ridges, canopy or skyline. Keep open flats visible.
      if (min(u, end) > 151 && i !== 5 && i !== 1 && i !== 6) continue
      const [x, h, tint] = basins[i]
      const [ox, oh, other] = basins[frontierOrder[mod(slot + (u < end ? -1 : 1), 12)]]
      const mixIn = step(156, 0, min(u, end)) * 0.5
      const snow = step(track.summit - 621, track.summit - 216, s) * step(track.lake + 293, track.lake - 21, s)
      const y = datum(s) - trackY
      const grade = (datum(s + 60) - datum(s - 60)) / 120
      occlusion = step(211, 318, s - D)
      for (const a of signs) {
        if ((a < 0 && i === 1) || (i === 0 && u < 151)) continue
        const v = mod(floor(s / 90) + a * 3, 7)
        const w = i === 1 && a > 0 ? 74 : mix(x, ox, mixIn)
        const rise = (mix(h, oh, mixIn) + snow * 23) * (1.077 + 0.228 * sin(2.441 * v + s))
        const c = fade(fade(tint, other, mixIn), 0x657f9d, snow)
        at(
          a * (w + 3.411 * sin(v)),
          y - 8.331,
          D - s + 13 * a,
          0,
          0,
          0,
          () => {
            M[6] = -grade
            draw(hills[v % 2], 0, 0, 0, 59 + 4.33 * v, rise, 159.7, c, 2.6795)
          },
          a,
          1,
          1
        )
      }
    }
    occlusion = 0
  }
})()

export function frontierDistance() {
  layer = 0
  frontierWatershed()
  canyonFloor()
  for (let s = floor((D - 31) / 40) * 40 + 20; s < D + 231; s += 40) {
    if (s < 0) continue
    seed = (s + 379) * 73134
    occlusion = step(154, 231, s - D)
    const sec = section(s),
      i = sec.index,
      k = floor(s / 40)
    const datum = height(s) - branchHeight(s, sec)
    at(0, datum - trackY, D - s, 0, 0, 0, () => {
      for (const a of signs) {
        const z = sin(s + a) * 4.31,
          n = mod(k + 3 * a, 5)
        if (i === 0 || (i === 3 && sec.end >= 72) || i === 11) {
          if (min(sec.u, sec.end) < 19) continue
          // Bright fogged towers used to resolve as blank white silhouettes.
          // Veil them before their material loses all contrast to the sky.
          occlusion = step(85, 142, s - D)
          const town = i === 11,
            port = i === 0,
            h = town ? (31 + 3 * n) * (0.342 + 0.658 * step(0, 104, sec.u)) : port ? 13 + n : 6 + n
          const x = port ? 24 : town ? 30 : 25,
            w = port ? 11 : 14
          box(a * x, h * 0.5 - 4, z, w, h + 8, 27, port ? 0x737c82 : town ? 0x4e626f : 0x927e64, 6.07)
          for (let j = 2; j < h - 1; j += town ? 3.183 : 3.71) {
            box(a * (x - w * 0.5), j, z, 0.182, 1.994, 24, 0x476474, 1.57)
            box(a * x, j, z + 13.51, w - 0.71, 1.994, 0.16, 0x365369, 1.57)
          }
          if (town) {
            box(a * x, h + 1.438, z, 6.31, 3.092, 10.4, graphite, 6.18)
            cyl(a * x, h + 6.971, z, 0.171, 10.517, alloy, 0.47, 6, 6.29)
            box(a * x, h + 12.243, z, 0.346, 0.359, 0.336, 0xff695d, 3.92)
          } else if (port) {
            box(a * 38.37, 0.176, z, 17.784, 0.42, 12.559, cement, 6.06)
            for (const j of signs) {
              const y = 11.41 + 1.21 * n
              cyl(a * (38.37 + j * 4.124), y - 4, z, 7.72, 2 * y + 8, 0xb1b6b2, 1, 10, 6.19)
              cyl(a * (38.37 + j * 4.124), 2 * y - 1.72, z, 7.77, 1.126, oxide, 1, 10, 6.19)
            }
          } else {
            draw(pitchedRoof, a * x, h + 1.417, z, 2.34, 2, 27.33, oxide, 6.18)
            for (const b of signs) draw(vergeGable, a * x, h - 0.127, z + 13.39 * b, 14, 3.051, 0.29, 0x927e64, 6.07)
          }
        } else if (i === 2 || (i === 3 && sec.end < 72)) {
          if (i === 2 && sec.end < 56) continue
          // A low unbroken treeline closes the horizon behind open channels.
          draw(pebble, a * 26, -3.24, z, 23, 9.61, 61, 0x3c5532, 3.45)
          for (let j = 0; j < 3; j++) {
            const h = 6 + 3 * rnd(),
              u = a * (23 + 6 * rnd()),
              v = z + j * 13 - 13
            cyl(u, h * 0.41, v, 1.211, h * 0.91, 0x513d2e, 0.71, 6, 3.04)
            draw(softPuff, u, h, v, 15.89, 7 + 3 * rnd(), 21, 0x285442, 2.678)
          }
        } else if (i === 1 && a > 0) {
          if (k % 3 === 1) draw(headlands[n % 2], 65, -11.1, z, 41, 23 + n, 44, 0x869177, 2.46)
        } else if (i === 5) {
          // Low escarpments leave room for a reflected horizon.
          draw(ranges[n % 4][0], a * (64 + n), -6, z, 67, 11 + 2.5 * n, 77, n % 2 ? 0xad8879 : 0xd3b09f, 2.6795)
        } else if (i === 6 || i === 7) {
          const volcano = i === 6
          const snow = volcano ? 0 : step(481, 72, sec.end)
          const h = 55 + rnd() * 34
          draw(
            stacks[n].stack[0],
            a * 49,
            -42,
            z,
            53,
            h * (1 - 0.332 * snow),
            76,
            volcano ? 0x644f47 : fade(0xaa653d, 0x6c8095, snow),
            2.6795
          )
          if (snow > 0.01) summitMesh(s, a * 62.311, -26, z, 74.27, 31 + snow * (h - 11), 83, true)
        } else {
          const snow = i >= 9 ? 1 : i === 8 ? step(299, 51, sec.u) : 0
          const h = 31 + 26 * rnd() + snow * (44 - n)
          summitMesh(s, 65 * a, -18, z, 75, h, 89, snow > 0.387)
          if (i >= 9 && n === 1) {
            // Keep the mast socket on the summit even as ridge detail changes.
            const ridge = mod(floor(s / 10) + (a > 0 ? 1 : 2), 4) * 2.697
            peakRelay(a * 65 + 0.116 * 75 * sin(ridge + 1), h - 18, z + 0.116 * 89 * cos(ridge + 0.7))
          }
        }
      }
      occlusion = step(154, 231, s - D)
      if (mod(s, 120) === 20) cloud((rnd() - 0.5) * 131, 32 + rnd() * 26, 0, 24 + 17 * rnd())
    })
  }
  occlusion = 0
  layer = 1
  heavens()
}

// Intertwined prop roots are a single 3D instanced mesh. The flare, knee
// and taper over the water keep the roots readable against reflections.
export const inlandWater = waterTile(11),
  broadLeaves = leafMass(59)
export const mangroveRoots = (() => {
  const out = []
  for (let j = 0; j < 9; j++) {
    const t = j * 2.4
    const ring = (x, y, r, a) => {
      const yaw = t + a
      return Array.from({ length: 5 }, (_, n) => {
        const q = (n * TAU) / 5
        return [x * cos(yaw) + r * cos(q), y + 0.12 * sin(q), x * sin(yaw) + r * sin(q)]
      })
    }
    const r = 2.08 + 0.37 * sin(j * 4.1)
    const sections = [
      ring(0.09, 2.412, 0.25, 0),
      ring(0.68, 1.65, 0.178, 0.27),
      ring(r * 0.81, 1.09, 0.113, 0.26),
      ring(r, -0.57, 0.097, 0.14)
    ]
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 5; k++) {
        const p = (k + 1) % 5,
          a = sections[i],
          b = sections[i + 1]
        quad(out, a[k], a[p], b[p], b[k])
      }
  }
  return mesh(out)
})()
export const riverReeds = (() => {
  const out = []
  for (let j = 0; j < 21; j++) {
    const t = j * 2.4,
      x = 0.42 * cos(t) * sin(j),
      z = 0.41 * sin(t)
    const h = 0.859 + 0.411 * cos(t * 3.17),
      top = [1.51 * x + 0.137, h, 1.42 * z + 0.071 * cos(t)]
    const dx = 0.023 * cos(t * 4.29),
      dz = 0.031 * sin(t * 4.29)
    const a = [x - dx, 0, z - dz],
      b = [x + dx, 0, z + dz]
    const bend = [1.116 * x + 0.048, h * 0.677, 1.164 * z]
    const c = [bend[0] + 0.713 * dx, bend[1], bend[2] + 0.713 * dz]
    const d = [bend[0] - 0.713 * dx, bend[1], bend[2] - 0.713 * dz]
    quad(out, a, b, c, d)
    tri(out, d, c, top)
  }
  return mesh(out)
})()
function mangroveBank(k, v, near, fine, branch, end) {
  if (end < 67) {
    // Brackish channels narrow to boarded pans. Low bunds keep the salt
    // piles dry, even with a wave crest against the timber facing.
    const salt = step(71, 0, end)
    box(21.528, -0.731, 0, 29.361, 2.463, 10, fade(0x84765c, 0xb7aca3, salt), 3.45)
    box(6.904, -0.41, 0, 0.327, 2.198, 10, 0x7c5e42, 3.03)
    for (let j = -1; j <= 1; j++) {
      const z = j * 3.324
      cyl(6.612, -0.011, z, 0.277, 1.969, 0x805c42, 0.931, 7, 3.03)
      if (near) cyl(6.612, 0.846, z, 0.309, 0.111, graphite, 0.997, 7, 6.29)
    }
    if (v % 3 !== 0 || end < 37) {
      draw(saltHeap, 11.814, 0.443, -1.472, 7.311, 1.85 + 0.187 * v, 6.197, 0xe5e0d5, 3.27)
      if (v % 2 === 1) draw(saltHeap, 16.913, 0.429, 1.573, 9.81, 3.41, 7.41, 0xd9d7c6, 3.27)
    }
    if (end > 24)
      for (let j = 0; j < 3; j++)
        draw(
          riverReeds,
          7.66 + 0.481 * cos(v + j),
          0.439,
          2.741 * j - 2.432,
          2.159,
          1.448 - salt,
          2.391,
          0x939146,
          3.51
        )
    return
  }
  const x = 8.12 + rnd() * 2.01,
    z = 1.22 * sin(k + v)
  const wall = branch || v % 4 !== 2
  if (wall) {
    draw(softPuff, 12.43, -0.651, 0, 11.772, 3.41 + sin(v), 13.14, 0x4d5f39, 3.45)
    if (end < 91) {
      box(14.814, 0.077, 0, 4.979, 0.935, 9.041, 0x847259, 3.03)
      for (const j of signs) cyl(12.279, 0.219, 3.94 * j, 0.247, 2.541, 0x795b43, 0.88, 7, 3.03)
    }
    draw(pebble, 8.32, -0.268, 2.61, 4.31, 0.96, 4.17, 0x586739, 3.45)
    draw(riverReeds, 7.177, 0.012, 3.19, 2.81, 0.78 + v * 0.024, 1.85, 0x799650, 3.51)
    if (near) {
      draw(riverReeds, 7.83, -0.136, -3.08, 1.84, near * 1.31, 3.51, 0x4d7637, 3.51)
      draw(broadLeaves, 11.15, 0.74, -2, 4.27, 2.47 * near, 4.19, 0x46703c, 3.51)
    }
  }
  if (v === 6 && !branch) return
  const h = branch ? 9.141 + v * 0.124 : 5.59 + v * 0.238
  const tx = branch ? 5.17 : 8.51 + rnd() * 1.71
  draw(mangroveRoots, x, 0, z, 1, 1, 1, 0x70523a, 3.03)
  const knee = [x, 1.81, z],
    fork = [x - 0.291, h * 0.572, z - 0.4]
  rod(knee, fork, 0.662, 0x614431, 0.68, 8, 3.04)
  for (let j = -1; j <= 1; j++) {
    const xx = tx + 1.42 * j,
      yy = h + 0.83 * sin(v + 3 * j),
      zz = z + 2.21 * j
    const leaf = [0x395d37, 0x325841, 0x52733b, 0x617d3b][(v + j + 1) % 4]
    rod(fork, [xx, yy, zz], 0.294, 0x664733, 0.41, 6, 3.03)
    draw(softPuff, xx, yy, zz, branch ? 8.41 : 6.641, 3.18, 5.477, leaf, 2.678)
    if (near) {
      draw(broadLeaves, xx, yy + 0.317, zz, 6.41, 3.04 * near, 5.641, fade(leaf, 0xabc861, 0.23), 3.51)
      if (branch || j === -1)
        rod(
          [xx - 0.94, yy - 0.491, zz],
          [xx - 1.32, yy - 1.081 - near * (1.42 + 0.72 * cos(v + j)), zz + 0.23],
          0.087 * near,
          0x5a742d,
          0.44,
          5,
          3.04
        )
    }
  }
  if (branch) {
    rod(fork, [0.18, h + 0.051, z], 0.31, 0x5f4630, 0.62, 7, 3.02)
    draw(softPuff, 1.453, h + 0.33, z, 6.41, 3.29, 8.42, 0x436437, 2.678)
  } else if (end >= 91 && k % 3 === 1 && v < 10) palm(13.1, 0.03, -1.46, 8.11 + v * 0.461, 1)
  if (fine && wall)
    for (let j = 0; j < 5; j++) {
      const xx = 6.21 + sin(j * 2.41) * 0.49,
        zz = 2.16 + 0.21 * j
      const y = waveY(xx * M[0], D - M[11] - zz, time)
      draw(pebble, xx, y + 0.047, zz, 0.56 * fine, 0.079, 0.423 * fine, 0x68913e, 3.51)
      if (j === 2) draw(gem, xx, y + 0.121, zz, 0.119 * fine, 0.171, 0.137 * fine, 0xffecd3, 1.87)
    }
  if (near > 0.01 && skyState.day < 1)
    for (let j = 0; j < 5; j++) {
      const angle = v + 2.41 * j + 0.69 * time
      const r = near * (1 - skyState.day) * (0.051 + 0.046 * sin(2.971 * angle))
      draw(gem, 6.45 + 0.67 * sin(angle), 1.64 + 0.869 * cos(angle * 1.43), 2.6 * sin(j), r, r, r, 0xf8eb82, 3.93)
    }
}

function estuaryQuay(s, sec, k, a, v, near, fine, branch) {
  // Leave a basin for the breaching whale, including the full fluke sweep.
  const event = line.forks.get(sec.start)?.event,
    mark = event?.[1] || event?.[0]
  const opening = mark && abs(s - mark.s - 18) < 31,
    basin = a > 0 && opening
  // The same quay carries the buildings behind the basin. Never put a
  // distant facade straight into the water when the near street opens up.
  box(26.119, -0.35, 0, 17.682, 1.787, 10, 0x807768, 6.07)
  if (!basin && sec.end < 75) {
    // Reclaimed reed islands replace the last warehouses at the river mouth.
    draw(softPuff, 13.31, -0.937, 0, 14.51, 4.349, 14.173, 0x766648, 3.45)
    for (let j = -1; j <= 1; j++) {
      draw(
        riverReeds,
        8.772 + 0.841 * sin(v + j),
        -0.059,
        j * 3.33,
        3.317,
        1.343 + 0.389 * cos(v + j),
        2.772,
        (v + j) % 2 ? 0x5d7d46 : 0x829649,
        3.51
      )
      if (near) draw(broadLeaves, 11.133, 0.847, 2.41 * j, 3.751, near * 1.621, 2.853, 0x68824c, 3.51)
    }
    if (v % 3 === 1) palm(13.187, 0.537, 1.319, 7.741, 1)
    else if (sec.end < 41) {
      draw(mangroveRoots, 10.491, 0, 1.471, 1, 1, 1, 0x70523a, 3.03)
      rod([10.491, 1.81, 1.471], [10.191, 5.544, 1.471], 0.617, 0x674e3a, 0.631, 7, 3.04)
      draw(softPuff, 10.214, 5.269, 1.179, 6.71, 3.51, 7.31, 0x3d693c, 2.678)
    }
    return
  }
  const pier = basin ? 17.91 : 7.581
  if (!basin) box(pier + 5.14, -0.41, 0, 10.24, 1.84, 10, 0x717770, 6.07)
  box(pier + 5.1, 0.558, 0, 10.74, 0.341, 10, 0xbaafa0, 6.1)
  if (basin) return
  const arch = !opening && (branch ? k % 2 === 0 : k % 14 === 5)
  if (arch) {
    if (a > 0) {
      stoneArc(3.543, 6.023, 3.973, 3.11, 0xb8a68d, 6.09)
      box(0, 8.372, 0, 15.179, 0.911, 3.804, limestone, 6.08)
      for (const j of signs) {
        girder([j * 7.651, 0.261, 0], [j * 6.69, 3.926, 0], 0.94, 2.48, cement, 6.07)
        box(j * 6.43, 2.268, 1.587, 0.233, 2.776, 0.146, graphite, 6.29)
        box(j * 6.43, 2.268, 1.684, 0.127, 2.371, 0.066, 0xffc183, 3.93)
      }
      for (let n = -5; n <= 5; n++) box(1.31 * n, 9.144, 1.79, 0.152, 0.879, 0.163, oxide, 6.09)
      box(0, 9.593, 1.79, 14.6, 0.186, 0.156, oxide, 6.09)
    }
    // The bridge reaches a broad landing on each quay.
    box(8.857, 4.322, 0, 3.128, 8.89, 4.521, 0xcaac8c, 6.09)
    box(8.797, 8.741, 0, 3.741, 0.416, 4.954, limestone, 6.08)
    cyl(8.841, 10.327, 0, 2.719, 3.041, 0xac875c, 1, 8, 6.18)
    cyl(8.841, 13.151, 0, 3.987, 2.851, 0x365d59, 0.123, 8, 6.29)
    box(7.518, 10.572, 0, 0.137, 1.831, 1.082, 0xffcc82, 3.93)
    return
  }
  const watch = v === 6 || v === 10
  if (v === 3 || v === 7 || v === 11) onlooker(8.084, 0.728, -1.586, k + v)
  if (watch) harbourBeacon(10.743, 0.712, 8.47 + v * 0.228)
  else {
    const paint = [0xc98658, 0xab7766, 0xd2b897, 0xaaad9b, 0x758584][v % 5]
    harbourHouse(9.793, 0.779, 2 + (v % 3), paint, v % 2 ? 0x345052 : 0x652f29, near, fine)
    if (v % 2 === 0) {
      box(9.245, 2.817, 0.03, 1.711, 0.215, 8.349, oxide, 6.19)
      for (const j of signs) box(8.62, 1.792, j * 3.47, 0.176, 2.159, 0.173, 0x4d3b2c, 3.03)
    }
  }
  for (const j of signs) {
    cyl(7.129, 0.359, j * 3.777, 0.32, 2.841, 0x5f432f, 0.91, 7, 3.04)
    cyl(7.129, 1.472, j * 3.777, 0.349, 0.389, cream, 1, 8, 1.86)
  }
  if (v % 3 === 1) {
    const lift = waveY(a * 6.177, s, time),
      h = 0.137 + lift
    at(
      6.177,
      h,
      0,
      0,
      0.061,
      0.094 * sin(time * 1.42 + k),
      () => {
        hull(tender, v % 2 ? 0xaa4b33 : 0x367274)
        if (v === 7) at(0, 0.321, -0.59, 0, 0, 0, () => spectator(0xcd733b, 3 + (k % 5), 0.869), 0.709, 0.752, 0.597)
        draw(softPuff, 0, 0.247, 0, 0.717, 0.093, 2.341, 0x442e25, 3.04)
        for (const j of signs) box(0, 0.277, j * 0.59, 0.711, 0.076, 0.154, 0xbd995e, 3.03)
      },
      1.41,
      1.33,
      1.674
    )
    if (near)
      for (const j of signs) rod([6.177, 0.44 + h, j * 2.57], [7.123, 1.092, j * 3.77], 0.034 * near, linen, 1, 5)
  } else {
    draw(frontierRail, 7.601, 0.643, 0, 0.981, 0.801, 0.663, graphite, 6.29)
    box(7.53, 1.671, 0, 0.083, 0.061, 6.431, 0xffbe83, 3.93)
    if (near && v % 2)
      for (let j = -1; j <= 1; j++) box(8.262, 1.133, j * 1.217 + 2.614, 1.24, 0.83 * near, 1.149, 0x845337, 3.03)
  }
}
export function spillOutlet(k, a, branch, end) {
  if (end <= 73 || (branch ? k % 3 === 2 : k % 8 === 1)) return false
  return mod(k + (a > 0 ? 2 : 0), 4) === 1 || (branch && k % 2 === 0)
}
function spillway(s, k, a, v, near, fine, branch, u, end, release) {
  const h = 7.12 + 2.63 * sin(0.04 * s) + 1.71 * step(86, 0, u)
  const gates = branch ? k % 3 === 2 : k % 8 === 1 && end > 69
  const parapet = max(8.54, h) * (0.129 + 0.871 * step(0, 109, end))
  box(9.021, parapet * 0.5 - 1.031, 0, 4.11, parapet + 2.051, 10, 0x848c8b, 6.08)
  box(23.216, -2.719, 0, 25.183, 9.696, 10, 0x726655, 3.45)
  box(6.817, parapet - 0.14, 0, 0.846, 0.42, 10, 0xb7b6a8, 6.06)
  box(6.468, parapet * 0.5 - 0.886, 4.073, 0.993, parapet + 1.719, 1.47, 0x9f998a, 6.06)
  box(6.831, 0.392, 0, 0.43, 1.263, 10, 0x546b69, 6.09)
  if (gates) {
    box(5.98, 4.231, 0, 0.918, 9.34, 1.515, 0x6e7878, 6.1)
    girder([5.981, 5.271, 0], [3.277, 8.426, 0], 0.44, 0.52, oxide, 6.18)
    if (a > 0) {
      box(0, 8.323, 0, 13.17, 0.591, 2.397, graphite, 6.29)
      box(0, 8.682, 1.263, 13.17, 0.236, 0.21, orange, 6.18)
      for (const j of signs) {
        draw(frontierRail, j * 6.438, 8.479, 0, 0.71, 0.817, 0.232, orange, 6.19)
        box(j * 4.562, 7.889, 0.051, 1.292, 0.266, 1.183, 0xffddae, 3.94)
      }
      for (const j of signs)
        at(0, 8.514, j * 1.173, 0, half, 0, () => {
          draw(frontierRail, 0, 0, 0, 1, 0.74, 1.304, orange, 6.18)
        })
      if (v % 3 === 1) onlooker(-2.414, 8.621, 0, k, 'crew', PI)
      box(2.161, 9.741, 0, 4.431, 2.821, 2.143, 0x536677, 6.18)
      box(2.161, 9.863, 1.099, 4.084, 1.497, 0.142, 0x305164, 1.57)
      box(2.161, 11.202, 0, 4.921, 0.226, 2.777, alloy, 6.29)
    }
  }
  if (spillOutlet(k, a, branch, end)) {
    // Lip sits inside the fall's head. The toe throws a low wake into the
    // channel without crossing the player's clear strip between the buoys.
    const y = 3.481 + (v % 3) * 0.509
    box(6.823, y, -2.132, 0.747, 2.09, 3.217, graphite, 6.29)
    box(6.36, y - 0.692, -2.132, 0.764, 0.239, 3.317, cement, 6.06)
    box(6.423, y + 1.121, -2.132, 0.963, 0.262, 3.482, orange, 6.19)
    const jet = 0.293 + 0.131 * release
    box(6.452, y - 0.295, -2.132, 0.354, 0.479, 2.517, 0x9bd3eb, 5.71)
    for (let j = -1; j <= 1; j++)
      draw(runnel, 6.486, y - 0.62, -2.132 + j * 0.815, -jet, (y - 0.392) / 31.86, 0.848, 0x99daef, 5.71)
    const old = occlusion
    occlusion = 0.29 + 0.71 * old
    for (let j = 0; j < 4; j++)
      draw(
        softPuff,
        6.486 - 4.035 * jet,
        0.109,
        -3.192 + j * 0.768,
        1.987,
        0.732 + 0.24 * sin(time * 4 + j),
        2.101,
        0xc0e9ed,
        8.35
      )
    occlusion = old
    if (fine)
      for (let j = 0; j < 10; j++) {
        const t = mod(j * 0.118 + 0.97 * time, 1)
        draw(
          gem,
          6.486 - 3.673 * jet - 0.711 * t,
          0.194 + 2.51 * t * (1 - t),
          -2.15 + sin(j * 2.1),
          0.116 * fine,
          0.159 * fine,
          0.11 * fine,
          ice,
          1.805
        )
      }
    if (release) frontierEvent.sluice(s, a, near, release)
  } else {
    rod([6.71, 0.341, -2.854], [6.71, parapet - 0.47, -2.854], 0.491, 0x507785, 0.963, 9, 6.18)
    for (let j = 1; j < parapet - 0.5; j += 2.67) cyl(6.71, j, -2.854, 0.59, 0.187, alloy, 1, 8, 6.29)
    if (near && parapet > 6.631) {
      draw(ironRungs, 6.713, 1.211, -1.104, near, 1, 1, orange, 6.18)
      for (const j of signs) box(6.863, 3.819 + j * 2.346, -1.104, 0.378, 0.115 * near, 0.742, graphite, 6.29)
    }
  }
  if (near)
    for (let j = 0; j < 3; j++) {
      const z = 2.063 * sin(k + j * 1.77),
        x = 4.876 + j * 0.393
      draw(
        pebble,
        x,
        waveY(x * a, s - z, time) + 0.008,
        z,
        0.252 * near,
        0.043,
        1.421 + 0.21 * sin(time * 4 + j),
        0x9fd6df,
        1.805
      )
    }
}

// The salt flats are deliberately open. Harvest mounds, wind vanes and
// staggered turbines make parallax legible without fencing in the yacht.
export const saltHeap = lathe(
  [
    [0, 0.49],
    [0.29, 0.421],
    [0.66, 0.232],
    [0.97, 0.079],
    [1, 0.011]
  ],
  11
)
const turbineBlade = prism([
  [-0.071, 0],
  [0.091, 0],
  [0.237, 0.27],
  [0.032, 1],
  [-0.028, 1],
  [-0.194, 0.29]
])
function windmill(x, z, h, phase) {
  cyl(x, h * 0.491, z, h * 0.058, h, limestone, 0.438, 10, 6.18)
  cyl(x, 0.58, z, h * 0.084, 1.21, graphite, 0.78, 10, 6.29)
  at(x, h, z, 0, -0.47, 0, () => {
    round(0, 0, 0, 1.249, 0.981, 2.39, 0.318, limestone, 6.19)
    ball(0, 0, 1.614, 1.164, 1.134, 1.421, linen, 6.52)
    for (let j = 0; j < 3; j++)
      at(0, 0, 1.422, 0, 0, 0.775 * time + phase + (j * TAU) / 3, () => {
        draw(turbineBlade, 0, 0, 0, 1.694, h * 0.416, 0.143, linen, 6.19)
        box(0, h * 0.375, 0, 0.141, 0.41, 0.168, oxide, 6.18)
      })
    box(0, 0.631, -0.717, 0.249, 0.267, 0.252, 0xff7164, 3.92)
  })
}
function saltPan(k, a, v, near, branch, u, end) {
  const cone = end < 111
  if (cone) {
    const h = step(119, 0, end)
    draw(
      stacks[v % 5].stack[0],
      13.784,
      -2.637,
      -0.36,
      13,
      5.17 + h * (v * 0.61),
      12,
      fade(0xb19e87, 0x544440, h),
      3.45
    )
  } else if (k % 4 === (a > 0 ? 3 : 1)) {
    const x = 19.131 + v * 0.849
    windmill(x, 1.54 * sin(k), 14 + v * 0.327, v * 0.633)
  } else if (v % 3 === 0 || u < 69) {
    const n = 1 + (v % 4)
    for (let j = 0; j < n; j++)
      draw(
        saltHeap,
        10.45 + j * 4.761,
        -0.21,
        j % 2 ? -0.61 : 1.341,
        6.751,
        2.55 + (j % 3) * 0.982,
        6.815,
        0xe5e0d5,
        3.27
      )
    if (near) draw(pebble, 7.546, 0.056, 2.437, 2.641, 0.721 * near, 2.357, 0xd1cdc3, 3.27)
  }
  if (branch && k % 2 === 1) {
    box(5.937, 3.61, 0, 0.205, 7.299, 0.294, oxide, 6.18)
    box(5.937, 0.711, 0, 0.468, 1.531, 0.54, graphite, 6.29)
    if (a > 0) {
      let p = [-5.937, 7.126, 0]
      for (let n = 0; n < 14; n++) {
        const u = (n + 1) / 14
        const q = [(2 * u - 1) * 5.937, 7.126 - 2.93 * u * (1 - u), 0]
        rod(p, q, 0.041, graphite, 1, 5)
        const t = 0.28 * sin(time * 3 + n * 0.61)
        at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0.018, t, 0, PI, () => {
          draw(vergeGable, 0, 0, 0, 0.72, 0.68, 0.056, [vermilion, cream, 0x217680][n % 3], 3.63)
        })
        p = q
      }
    }
  } else if (v === 4 || v === 8) {
    cyl(6.482, 1.831, 0, 0.085, 3.713, alloy, 0.741, 7, 6.29)
    // A sock under load reacts to the gust, keeping its mouth on the mast.
    const p = [6.482, 3.692, 0]
    let last = p
    for (let j = 0; j < 5; j++) {
      const t = (j + 1) * 0.2
      const q = [p[0] + 1.51 * t, p[1] - 0.46 * t * t + 0.227 * t * sin(3.11 * time - t * 4 + k), -0.77 * t]
      rod(last, q, 0.431 - 0.057 * j, j % 2 ? cream : vermilion, 0.883, 9, 3.63)
      last = q
    }
  }
}

export const basaltColumns = (() => {
  const out = []
  for (let i = 0; i < 11; i++) {
    const x = (i % 3) * 1.441,
      z = floor(i / 3) * 1.621 + (i % 3 === 1 ? 0.81 : 0) - 2.51
    const h = 0.719 + 0.19 * sin(i * 3.772) + 0.087 * cos(i * 1.523)
    function pt(j, top) {
      const a = (j * TAU) / 6
      return [x + cos(a) + 0.27 * top, top * (h + 0.037 * sin(a)), z + 0.938 * sin(a)]
    }
    for (let j = 0; j < 6; j++) {
      quad(out, pt(j, 0), pt(j, 1), pt(j + 1, 1), pt(j + 1, 0))
      tri(out, [x + 0.27, h, z], pt(j + 1, 1), pt(j, 1))
    }
  }
  return mesh(out)
})()
function lavaField(k, a, v, near, fine, branch, u, end) {
  const rise = step(0, 111, u) * step(0, 64, end)
  const h = (3.41 + v * 0.46) * rise + 1.774
  draw(stacks[v % 5].stack[0], 16.161, -3, 1.264, 15.519, h + 4.422, 17.677, 0x4b4240, 3.45)
  if (branch) {
    draw(basaltColumns, 7.684, -1.231, 0, 1.182, 13.419, 1.627, 0x453b39, 3.45)
    draw(stacks[v % 5].stack[0], 4.191, 7.841, 0, 12.079, 6.32, 14.017, 0x423731, 3.45)
    if (k % 4 === 1 && a > 0) stoneArc(2.391, 6.733, 5.756, 4.224, 0x453835, 3.45)
  } else if (v < 6) draw(basaltColumns, 8.012, -0.21, 0, 0.919, h * 1.054, 1.397, 0x493e3b, 3.45)
  if (v % 4 === 1) {
    const x = 6.814
    draw(pebble, x, 0.311, 0.389, 2.81, 1.581, 2.486, 0x493b32, 3.45)
    draw(pebble, x, 0.91, 0.359, 1.439, 0.328, 1.399, 0xf26922, 3.92)
    if (!near) return
    const prev = occlusion
    for (let j = 0; j < 3; j++) {
      const f = mod(0.326 * time + 0.331 * j + k * 0.227, 1)
      occlusion = 1 - (1 - prev) * near * f * (1 - f) * 0.627
      draw(softPuff, x + f * 1.369, 0.918 + f * 4, 0.41 + f, 1.797 + f * 2.15, 2.487 + f, 1.942 + f, 0xc7b7aa, 8.32)
    }
    occlusion = prev
    if (fine)
      for (let j = 0; j < 9; j++) {
        const t = mod(j * 0.478 + time * 0.649, 1),
          r = 0.063 * fine * (1 - t)
        draw(gem, x + t * sin(j * 2.41), 1.03 + 3.119 * t, 0.28 + t * cos(j), r, r * 2.681, r, 0xff8026, 3.94)
      }
  } else if (near) {
    for (let j = 0; j < 4; j++) {
      const size = 1.214 + 0.741 * sin(j * 4.34 + v)
      draw(pebble, 6.792 + sin(j), -0.047, 2.011 * j - 2.891, size, 0.816 * size * near, 1.597 * size, 0x544940, 3.45)
    }
  }
}

// Sample both ends of each long valley section from the main grade. The
// optional slot lowers the glider alone, never the river under its wings.
function canyonFloor() {
  const course = frontierCourse(D),
    from = course.edges[7],
    to = course.edges[8]
  if (D < from - 241 || D > to + 73) return
  const datum = s => wildHeight(s) - branchHeight(s, section(s))
  for (let a = from + 120 * max(0, floor((D - from - 53) / 120)); a < min(to, D + 227); a += 120) {
    const b = min(a + 120, to),
      u = datum(a),
      v = datum(b)
    const snow = step(479, 127, to - (a + b) * 0.5)
    // A meltwater stream drains the ice field back into the warm basin.
    // Shear the river bed with the water to avoid leaving steps in it.
    at(0, 0.5 * (u + v) - trackY - 37, D - 0.5 * (a + b), 0, 0, 0, () => {
      M[6] = (u - v) / (b - a)
      draw(basin[0], 0, 0, 0, 116, 26, b - a, fade(0x855436, 0xb5c3ce, snow), 3.45)
      box(0, -1.71, 0, 111, 3.811, b - a, fade(0x347485, 0x77c1ce, snow), 2.08)
    })
  }
}
function sandstoneSlot(k, a, v, near, branch, airshow, u, end) {
  if (min(u, end) < 41) return
  const inner = branch ? 16.59 : 18.747 + v * 0.464
  const cold = step(439, 87, end)
  const h = mix((branch ? 17.148 : 1.514 + sin(0.55 * k + 1.41 * a) * 12) + 0.439 * v, 7 + 7 * sin(0.47 * k + a), cold)
  const color = fade([0xb2653d, 0x984f32, 0xab5c3a][v % 3], 0x748491, cold)
  const flank = stacks[v % 5].stack
  drawLOD(flank, near, inner, -41, 0.641, 15.358, 41 + h, 18, color, 2.676)
  if (cold > 0.32 && v % 4 !== 0) {
    // Ribs of grounded blue ice climb out of the gorge. Snow lands on
    // the actual shelf normals in the rock shader, without separate caps.
    const crest = cold * (0.41 + v * 0.491 + 1.616 * sin(k * 1.47))
    const width = 8.411 + 0.241 * v
    draw(stacks[mod(v + 2, 5)].stack[0], 13.817, -31, -1.173, width, 31 + crest, 16.541, 0x69a0bb, 2.676)
  }
  if (airshow || cold > 0.091) return
  const arch = k % (branch ? 5 : 18) === 3
  if (arch) {
    // An eroded span with a tapered foot below each springing point.
    if (a > 0) draw(archSpan, 0, 4.361, 0, 7.66, 5.23, 6.843, 0xb7734d, 2.676)
    draw(flank[0], 10.841, -41, 0, 6.63, 48, 11.77, color, 2.676)
    draw(softPuff, 9.468, 4.789, 0.31, 4.841, 6.436, 8.237, color, 2.676)
    draw(softPuff, 6.721, 8.351, 0.536, 5.311, 3.351, 7.577, color, 2.676)
  } else if (v % 3 === 1 || branch) {
    const top = branch ? 8.57 + v * 0.627 : -3.46 + v
    const x = branch ? 11.897 : 13.457
    draw(flank[0], x, -41, 0, 7.939, 41 + top, 11.4, color, 2.676)
    draw(
      stacks[(v + 3) % 5].stack[0],
      x,
      top - 2.357,
      0,
      7.371 + 0.132 * v,
      2.911 + 0.36 * sin(k),
      8.612,
      0xb9754b,
      2.676
    )
    if (near && v % 2 === 1) draw(riverReeds, x - 0.78, top - 0.39, 0.51, 2.841, 1.131 * near, 2.144, 0x697044, 3.51)
  }
}
export function slopeFir(x, y, z, h, snow, thin = 0.794) {
  const w = min(h * thin, (x - 4.879) * 2.38)
  const level = geomLevel(Math.hypot(M[11] + z, x), 5, 22, 49)
  cyl(x, y + 0.285 * h, z, h * 0.049, h * 0.656, 0x604835, 0.651, 7, 3.03)
  drawLOD(firs[0], level, x, y, z, w, h, w, snow ? 0x294e42 : 0x254b32, 3.53)
  if (snow) drawLOD(firs[1], level, x, y, z, w, h, w, 0xd3e6fc, 2.69)
}
export function snowMarker(x, z) {
  const timber = 0x89553a
  for (const side of signs) box(x, 0.81, z + 2.367 * side, 0.201, 1.827, 0.181, timber, 3.03)
  for (let j = 0; j < 3; j++) box(x - 0.08, 0.556 + 0.469 * j, z, 0.14, 0.17, 5.04, j === 2 ? oxide : timber, 3.03)
  box(x - 0.08, 1.607, z, 0.174, 0.079, 5.079, 0xdaebfe, 2.69)
}
// The short climb from the fjord jetty and the steeper bank above the
// pass share their treads. Deep risers disappear into the snow bank.
const cabinSteps = [4, 7].map(n =>
  fittings(
    Array.from({ length: n }, (_, j) => {
      const y = (j + 1) / n
      return [(j + 0.5) / n, 0.5 * y - 0.323, 0, 1 / n, y + 0.646, 1.438]
    })
  )
)
function winterCabin(x, y, v, near, base = 0) {
  const tint = v % 3 === 0 && v > 6 ? 0x37575b : v % 2 ? 0x714d36 : 0x974831
  box(x + 3.1, y + 1.398, 0, 6.2, 4.278, 7.741, tint, 3.03)
  box(x + 3.1, y - 0.914, 0, 6.31, 2.452, 7.84, 0x756c63, 6.08)
  draw(pitchedRoof, x + 3.1, y + 4.631, 0, 1.18, 1.36, 9.021, 0xe6f4ff, 2.69)
  draw(pitchedRoof, x + 3.1, y + 4.419, 0, 1.22, 1.33, 9.19, 0x5f4034, 3.03)
  for (const j of signs) draw(vergeGable, x + 3.1, y + 3.478, 3.751 * j, 6.184, 1.947, 0.306, tint, 3.03)
  // Leave the uphill window. The downhill bay opens to a stepped porch.
  const threshold = y + 0.077,
    z = 2.419
  const high = y > 1,
    run = high ? 2.119 : 1.418
  draw(cabinSteps[+high], x - run - 0.302, base, z, run, threshold - base, 1, 0x69503e, 3.03)
  box(x - 0.138, threshold - 0.112, z, 0.399, 0.218, 1.519, 0x594334, 3.03)
  box(x - 0.076, threshold + 1.107, z, 0.169, 2.224, 1.242, 0x473830, 3.03)
  box(x - 0.161, threshold + 1.099, z, 0.096, 2.107, 1.037, tint, 3.03)
  box(x - 0.219, threshold + 1.617, z, 0.039, 0.713, 0.76, 0xffba66, 3.92)
  const rail = z + 0.623
  rod([x - 0.43, threshold + 0.876, rail], [x - run - 0.159, base + 1.021, rail], 0.097, 0x523d32, 1, 7, 3.04)
  for (const [u, h] of [
    [x - 0.43, threshold],
    [x - run - 0.159, base + 0.145]
  ])
    box(u, h + 0.42, rail, 0.093, 0.918, 0.107, 0x5b4332, 3.04)
  if (near) box(x - 0.248, threshold + 0.981, z + 0.372, 0.085 * near, 0.21, 0.049, alloy, 6.52)
  for (let j = -1; j <= 0; j++) {
    box(x - 0.067, y + 2.157, 2.29 * j, 0.192, 1.247, 1.234, 0xfea859, 3.92)
    if (near) {
      box(x - 0.194, y + 2.155, 2.29 * j, 0.124 * near, 1.313, 0.097, graphite)
      box(x - 0.194, y + 2.173, 2.29 * j, 0.124 * near, 0.112, 1.267, graphite)
    }
  }
  box(x - 0.169, y + 3.289, 0, 0.372, 0.161, 7.379, graphite, 6.29)
  box(x - 0.314, y + 3.163, 0, 0.097, 0.112, 7.089, 0xffb259, 3.93)
  box(x + 1.852, y + 4.679, -1.317, 0.711, 3.126, 0.784, 0x825d46, 6.07)
  box(x + 1.852, y + 6.287, -1.317, 0.911, 0.291, 0.977, limestone, 6.08)
}
function alpineTrail(k, a, v, near, fine, branch, u, end, snow) {
  if (!snow && end < 77) {
    // Cut-stone retaining terraces and the first low houses lead the
    // mountain track into Rain Steps before the shopfronts appear.
    const city = step(88, 0, end)
    const h = 0.144 + city * 1.692
    box(11.147, h * 0.5 - 0.639, 0, 10.499, h + 1.273, 10, 0x7b766d, 6.09)
    box(6.127, h, 0, 0.697, 0.251, 10, limestone, 6.08)
    draw(frontierRail, 6.021, h + 0.071, 0, 1, 0.797, 1, graphite, 6.29)
    plumb(() => {
      if (end < 38 && v % 3 !== 1) harbourHouse(8.447, h - 0.407, 1 + (v % 2), 0x8d7667, graphite, near, fine)
      else slopeFir(9.977, h - 0.461, -0.091, 7.391 + 0.416 * v, false)
    })
    if (near)
      for (let j = 0; j < 3; j++)
        draw(riverReeds, 5.474, -0.046, j * 3.61 - 3.351, 1.144, near * 0.71, 1.981, 0x6b804e, 3.51)
    return
  }
  const depth = branch ? 1.267 : 1
  const dust = snow || (u < 171 && v < 14 - u * 0.081)
  const base = dust ? 0xd1e6f4 : 0x525839
  const lodge = snow && !branch && u > 88 && end > 65 && k % 17 === (a > 0 ? 5 : 13)
  const iceFall = snow && branch
  const y = 0.231 + 0.056 * v
  if (lodge) {
    const approach = M[6] * 2.419
    draw(softPuff, 13.202, -0.378, 0, 8.761, 3.187 + y, 14.743, base, 2.6)
    draw(pebble, 7.734, -0.318, -2.262, 2.817, 1.73 + y, 4.783, 0xc9dfef, 2.6)
    plumb(() => winterCabin(8.717, 1.523, v, near, approach))
    snowMarker(5.983, -1.613)
    return
  }
  draw(softPuff, 11.61, -0.031, 0, 10.251, 3.187 + y, 14.743, base, dust ? 2.6 : 3.45)
  draw(pebble, 7.297, -0.249, 2.764, 3.37, 1.73 + y, 6.313, dust ? 0xc9dfef : 0x64604d, dust ? 2.6 : 3.45)
  if (snow && (u < 82 || end < 73)) {
    // Above the tree line the wind strips snow from the blue ice.
    const rim = step(89, 0, min(u, end))
    draw(stacks[v % 5].stack[0], 15.37, -3.97, 0, 13.74, 5 + rim * (4 + 0.614 * v), 15.972, 0x6797b3, 2.64)
    if (v % 3 !== 2) pressureRidge(k, v, 1.051 + 1.331 * rim)
    if (k % 4 === 1) snowMarker(5.948, 0.371)
    return
  }
  if (iceFall) {
    draw(stacks[v % 5].stack[0], 13.34, -1.529, 0, 10.877, 8.86 + v * 0.61, 14.319, 0x74afc5, 2.64)
    pressureRidge(k, v, 3.77)
    if (k % 4 === 0) snowMarker(5.918, 0.329)
    return
  }
  plumb(() => {
    const id = 11 * k + 4 * a
    const cabin = a > 0 ? 5 : 13
    const clear = snow && !branch ? (k % 17 === cabin - 1 ? 1 : k % 17 === cabin + 1 ? -1 : 0) : 0
    const young = sin(id * 3.461),
      gap = 1.08 * cos(id * 5.379)
    trailFir(
      9.037 + gap + (!dust && v % 3 === 1 ? 0.953 : 0),
      -0.16,
      clear ? 1.074 * clear : 2.71 * young,
      depth * (11.79 + 3.79 * sin(id * 2.682)),
      dust,
      0.81,
      id
    )
    if (v % 3 !== 0)
      trailFir(
        13.474 + 0.89 * young,
        0.06,
        clear ? 0.418 * clear : -2.06 + 0.91 * sin(id * 0.894),
        depth * (13.39 + 4.919 * cos(id * 4.322)),
        dust,
        0.755,
        id + 1
      )
    if (v % 3 === 0 || branch)
      trailFir(
        18.716 + 1.452 * young,
        -0.362,
        clear ? 1.739 * clear : 3.061 * cos(id * 3.543),
        depth * (20.03 + 5.74 * cos(id * 4.798)),
        dust,
        0.842,
        id + 2
      )
    if (!dust) draw(pebble, 20.739, -1.128, 0, 14.43, 7.266 + 3.611 * cos(id * 1.84), 16.752, 0x36482c, 3.45)
  })
  if (snow || dust) {
    if (v % 4 === 1) snowMarker(5.924, 0.31)
    if (near) draw(pebble, 6.317, -0.094, -1.481, 2.518, near * 1.692, 5.721, 0xe2eff5, 2.6)
  } else {
    if (v % 3 === 1) {
      rod([6.461, 0.268, -4.11], [7.823, 1.352, 3.981], 0.751, 0x66462b, 0.811, 9, 3.03)
      rod([7.823, 1.352, 3.981], [7.824, 1.355, 4.019], 0.521, 0xb18554, 1, 9, 3.03)
    }
    if (near)
      for (let j = 0; j < 4; j++) {
        const b = 1.748 * k + 1.916 * a + 2.237 * j
        const z = j * 2.23 - 3.41 + 0.318 * cos(b)
        const x = 6.391 + 0.773 * sin(b),
          thick = 0.61 + 0.358 * sin(b * 1.337)
        draw(riverReeds, x, -0.069, z, 1.699 * near, near * thick, 1.362 * near, 0x5c7840, 3.51)
        if (j % 2 === 0)
          draw(broadLeaves, x + 2.29, 0.553, z, 3.46 * near, near * (1.87 + thick), 2.739 * near, 0x334f2a, 3.51)
        else if (fine)
          draw(broadLeaves, x + 0.133, 0.143, z, 1.967 * fine, (0.648 + thick) * fine, 2.271 * fine, 0x47622f, 3.51)
      }
  }
}

// Broken sheets are asymmetric across the pressure ridge. Leaning one
// plate against another breaks up the near silhouette and catches the sun.
export const iceSlab = prism([
  [-0.56, -0.41],
  [0.52, -0.47],
  [0.56, 0.19],
  [0.16, 0.526],
  [-0.382, 0.427],
  [-0.5, 0.293]
])
export function pressureRidge(k, v, scale) {
  const salt = 2.341 * k + v
  for (let j = 0; j < 4; j++) {
    const f = salt + 2.41 * j
    const h = scale * (1.26 + 0.811 * cos(f)),
      t = 0.413 * sin(f * 2.36)
    const x = 7.99 + 0.81 * sin(f) + 0.31 * h
    at(x, 0.181 * h, 2.29 * j - 3.63, 0.283 * sin(f), 0.396 * cos(f), t, () => {
      draw(iceSlab, 0, 0, 0, 2.661, h, 2.718, 0x85b4c9, 2.64)
      draw(iceSlab, 0, 0.301 * h, 0, 2.451, h * 0.551, 2.441, 0xc0daed, 2.64)
    })
  }
}
function frozenHarbour(k, a, v, near, branch, u, end) {
  if (branch) {
    draw(stacks[v % 5].stack[0], 14.443, -2.121, 0, 13.13, 14.116 + 0.727 * v, 14.353, 0x74b4cd, 2.64)
    pressureRidge(k, v, 1.458)
    if (k % 3 === 0 && a > 0) {
      stoneArc(4.151, 6.449, 3.811, 5.321, 0x8bc4dd, 2.64)
      draw(archSpan, 0, 3.811, 0.051, 6.636, 4.256, 5.391, 0xcef0ff, 2.64)
      if (near)
        for (let j = -6; j <= 6; j++) {
          const r = 6.487,
            x = j * 0.729,
            y = 3.811 + 4.193 * sqrt(1 - sqJS(x / r))
          const h = (0.311 + 0.74 * abs(sin(j * 2.619 + k))) * near
          cyl(x, y - 0.436 * h, 1.859, 0.063, h, 0xb7eaff, 4.31, 7, 2.64)
        }
    }
    return
  }
  if (end < 117) {
    const shore = step(125, 0, end)
    if (end > 68 && v % 2 === 1) {
      draw(softPuff, 14.641, -0.467, 0, 10.867, 2.347 + shore, 15.338, 0xc8dae9, 2.6)
      winterCabin(9.71, 0.594, v, near)
    } else {
      draw(softPuff, 12.31, -0.367, 0, 12.815, 2.347 + shore, 15.338, 0xc8dae9, 2.6)
      slopeFir(9.927, 0.279, 1.964, 7.11 + 0.499 * v, true)
      slopeFir(14.524, 0.043, -1.037, 10.197 + 0.481 * v, true)
      if (end < 77) draw(pebble, 7.176, -0.41, -2.153, 4.17, 1.461, 6.381, 0xe0f4fd, 2.6)
    }
    if (k % 2 === 1) snowMarker(5.983, 0.181)
    return
  }
  if (v === 3 || v === 9) {
    draw(softPuff, 14.211, -0.363, 0, 14.61, 2.241, 13.77, 0xd7e9f6, 2.6)
    winterCabin(10.08, 0.737, v, near, 0.3165)
    box(8.683, 0.118, 0, 2.135, 0.397, 9.447, 0x654a36, 3.03)
    draw(frontierRail, 7.886, 0.177, 0, 1, 0.848, 0.91, 0x925f42, 3.03)
    slopeFir(19.812, 0.079, -3.211, 6.493, true)
  } else if (v % 4 === 0 || u < 66) {
    pressureRidge(k, v, 1.31 + 0.103 * v)
    draw(stacks[v % 5].stack[0], 17.827, -2.347, 0, 15.289, 6.437 + v * 0.274, 13.11, 0xb2cedc, 2.64)
  } else {
    // A broad patch of clear ice exposes the reflected village and skyline.
    draw(pebble, 13.471, -0.069, 0, 10.141, 1.278 + v * 0.28, 10.781, 0xc7e2f7, 2.6)
    if (v % 3 === 1) draw(iceSlab, 8.727, 0.371, -1.98, 3.513, 1.324, 4.68, 0xa0c5d3, 2.64)
  }
}
export const marketCanopy = fittings([[0, 0, 0, 2.38, 0.137, 7.47, 0, 0.568]])
const shopPillars = fittings(Array.from({ length: 6 }, (_, j) => [0, 1.534, j * 1.611 - 4.026, 0.201, 3.12, 0.129]))
// Storefronts stay vertical even on a grade. The lower edges of the
// posts and flower boxes extend into the pitched pavement below them.
export function marketShop(v, near, fine, pavement = 0.2265, slope = 0) {
  const accent = [0xd45433, 0xca8442, 0x347575, 0x9d483d][v % 4]
  const wall = [0x867267, 0x5d6d79, 0x735955, 0x605b61][v % 4]
  const floors = 3 + (v % 4)
  const h = 3.241 + floors * 2.937
  box(13.066, h * 0.5 - 1.07, 0, 8.413, h + 2.077, 9.24, wall, 6.09)
  box(8.784, 1.841, 0, 0.238, 2.925, 8.684, 0x476371, 1.57)
  const sill = pavement - 4.132 * abs(slope) - 0.035
  const stretch = (3.348 - sill) / 3.12
  draw(shopPillars, 8.67, sill + 0.026 * stretch, 0, 1, stretch, 1, 0x342f32, 6.29)
  for (let j = 0; j < floors; j++) {
    const y = 4.812 + j * 2.937
    box(8.801, y, 0, 0.214, 1.917, 8.576, 0x456273, 1.57)
    box(12.841, y, 4.645, 6.973, 1.817, 0.136, 0x45596b, 1.57)
    box(8.681, y - 1.24, 0, 0.484, 0.279, 9.433, graphite, 6.18)
    if (j === 0 || j === 2) draw(galleryBars, 8.367, y - 1.178, 0, 1, 1, 1.193, graphite, 6.29)
  }
  box(12.651, h + 0.171, 0, 9.317, 0.47, 9.532, 0x74695f, 6.09)
  draw(marketCanopy, 7.811, 3.217, 0, 1, 1, 1, accent, 3.64)
  box(6.622, 2.768, 0, 0.107, 0.357, 7.47, accent, 3.63)
  const glow = c => fade(c, 0x171d22, skyState.blackout)
  box(6.614, 2.653, 0, 0.148, 0.085, 7.486, glow(0xffab5a), 3.93)
  for (const j of signs) {
    const foot = pavement + 3.541 * j * slope - 0.043,
      top = 3.026
    const y = pavement + 2.649 * j * slope,
      depth = 0.969 + 0.817 * abs(slope)
    box(6.791, (foot + top) * 0.5, 3.541 * j, 0.133, top - foot, 0.157, graphite, 6.29)
    box(7.648, y + 0.924 - depth * 0.5, 2.649 * j, 1.611, depth, 1.582, 0x7a4c34, 3.03)
    if (near) {
      box(7.631, y + 0.937, 2.653 * j, 1.799, 0.157 * near, 1.757, limestone, 6.07)
      draw(broadLeaves, 7.611, y + 1.074, 2.643 * j, 1.821, 0.921 * near, 1.781, 0x578445, 3.51)
    }
  }
  if (v % 2) {
    // An exposed blade sign, brackets and luminous ribs. The light strips
    // sit on metal rather than floating in front of the upper stores.
    const tint = glow(v % 3 ? 0xf27153 : 0x4db6b7)
    box(7.536, 6.25, 3.76, 2.136, 4.418, 0.54, graphite, 6.29)
    for (let j = 0; j < 4; j++) box(7.536, 4.953 + j * 0.811, 4.044, 1.097 + 0.236 * (j % 2), 0.238, 0.081, tint, 3.94)
    for (const j of signs) {
      box(8.653, 6.29 + j * 1.637, 3.761, 1.169, 0.15, 0.214, alloy, 6.29)
    }
    box(6.47, 6.291, 3.761, 0.143, 4.429, 0.607, tint, 3.94)
  } else if (near) {
    for (let j = -2; j <= 2; j++) box(7.641, 3.053, j * 1.411, 1.467, 0.157 * near, 0.117, glow(0xffac67), 3.93)
  }
}
function nightMarket(s, sec, k, a, v, near, fine, branch, u, end) {
  if (branch) {
    // The upper deck looks down through the guardrail at lit shop windows.
    railDeck(0x3b535f, 0x88847d)
    box(5.487, 1.519, 0, 0.129, 0.117, 10, 0x4ec4bd, 3.94)
    if (k % 3 === 0) {
      girder([5.87, 0.217, 0], [7.971, 9.967, 0], 0.441, 0.622, 0x535761, 6.29)
      rod([7.921, 9.781, 0], [5.81, 0.649, -4.873], 0.089, alloy, 0.89, 7, 6.29)
      if (a > 0) {
        box(0, 9.774, 0, 16.545, 0.493, 0.649, 0xb5936e, 6.29)
        box(0, 9.514, 0.031, 11.147, 0.118, 0.24, 0xfeae72, 3.93)
      }
    }
    // The sidewalk keeps its original grade below both ramp ends.
    // A vertical offset in the rising bridge frame would pull adjacent
    // shops apart in Z, and tip the shopfronts with the viaduct.
    const parent = M
    const base = sec.track.heights[sec.slot] + frontierGrade(sec.wild, u, sec.len) - trackY
    const slope = -sec.wild.grade,
      n = 1 / Math.hypot(1, slope)
    M = [a, 0, 0, parent[3], 0, n, slope, base, 0, -slope * n, 1, parent[11]]
    box(9.735, 0.065, 0, 3.603, 0.523, 10, cement, 6.07)
    if (v % 3 !== 0) plumb(() => at(2, 0, 0, 0, 0, 0, () => marketShop(v, near, fine, 0.3265 / n, slope)))
    if (v === 7 || v === 8) onlooker(8.543, 0.326, -1.183, k + v, 'rain')
    M = parent
    return
  }
  box(7.496, 0.096, 0, 5.493, 0.261, 10, 0x766d68, 6.05)
  box(4.801, 0.192, 0, 0.281, 0.169, 10, limestone, 6.06)
  if (k % 2 === 0 && u > 16) plumb(() => streetLamp(1))
  if (a > 0 && frontierEvent.switchgear(s, sec)) return
  if (u < 58) {
    box(7.576, 0.548, 0, 1.33, 0.742, 7.691, 0x776b64, 6.09)
    plumb(() => {
      if (u < 41) slopeFir(7.548, 0.491, 0.014, 5.136 + 0.226 * v, false, 0.604)
      harbourHouse(10.172, -0.084, 2 + (v % 2), 0x8d756c, graphite, near, fine)
    })
    for (const j of signs) draw(broadLeaves, 7.576, 0.886, 2.516 * j, 1.934, 1.489, 2.71, 0x5d723c, 3.51)
    return
  }
  if (v % 5 !== 4 && end >= 91) {
    const pavement = 0.2265 / M[5],
      slope = M[6]
    plumb(() => marketShop(v, near, fine, pavement, slope))
    const guest = k * 7 + v + 11 * a + 21
    if (v % 3 === 0) onlooker(6.086, 0.226, -1.291, guest, 'rain', 1.369)
    if (v % 4 === 1 || v === 3) onlooker(6.451, 0.226, 1.219, guest + 3, 'visitor', 1.752)
  } else if (end < 91) {
    yardContainer(8.172, 0.216, 0, v % 2 ? 0x23636a : oxide, near, fine)
    if (v % 2) yardContainer(8.172, 2.804, 0, 0xc79146, near, fine)
  } else {
    draw(frontierRail, 5.878, 0.087, 0, 1, 1, 1, 0x4e6571, 6.29)
    box(11.84, 0.214, -1.91, 4.151, 1.047, 2.813, graphite, 6.19)
    for (let j = -1; j <= 1; j++)
      draw(broadLeaves, 11.83 + j * 1.36, 0.949, -1.913, 2.136, 1.163, 3.179, 0x52714a, 3.51)
  }
}
// Aim for the wheel paths on land, slalom floats in the estuary and
// drifting pairs of air currents below the hang glider. Everything is
// authored in course space, so markers never slide with the camera.
const slalomFloat = lathe(
  [
    [-0.131, 0.031],
    [-0.041, 0.137],
    [0.034, 0.143],
    [0.097, 0.093],
    [0.113, 0.021]
  ],
  8
)
const updraft = surface(6, 8, (i, t) => {
  const u = i / 8,
    r = 0.002 + 0.078 * sin(PI * u)
  return [0.123 * sin(TAU * u) + r * sin(t), 0.466 * (u * u - 0.3) + r * cos(t), u - 0.5]
})
export function frontierGuides(s, sec) {
  const { index: i, wild: w, u, end } = sec
  const road = i < 2 || i === 11
  for (const a of signs) {
    const x = a * LANE * 0.5
    if (road) {
      if (i === 1 && end < 20) continue
      for (const z of [-2.5, 2.5]) box(x, 0.014, z, 0.096, 0.023, 2.654, linen, 3.335)
      box(a * 4.51, 0.011, 0, 0.119, 0.021, 10, 0xebaf4f, 3.335)
    } else if (w.water) {
      const z = 0.481 * sin(s * 1.891),
        y = waveY(x, s - z, time)
      at(x, y, z, 0, 0, 0.184 * cos(time * 2 + s + a), () => {
        draw(slalomFloat, 0, 0, 0, 1, 1, 1, a > 0 ? 0xd25825 : 0x21af86, 1.86)
        cyl(0, 0.091, 0, 0.204, 0.114, 0xffedd0, 0.67, 7, 1.87)
      })
    } else if (i === 7) {
      const wind = 0.781 * time + 0.347 * s
      const old = occlusion
      occlusion = 1 - (1 - old) * (0.517 + 0.171 * sin(wind))
      at(x + 0.096 * sin(wind), -0.184 + 0.347 * sin(0.43 * wind), 0.92 * sin(s), 0, 0, a * 0.317 * cos(wind), () => {
        draw(updraft, 0, 0, 0, 1, 1, 4.724 + 1.54 * sin(3.76 * s), 0xc5e6e7, 1.86)
        draw(pebble, 0.113 * a, 0.196, -2.451, 0.092, 0.056, 0.369, 0xe5ede6, 1.805)
      })
      occlusion = old
    } else {
      if ((i === 8 || i === 6) && s - D < 65) {
        const size = step(65, 29, s - D)
        for (let j = 0; j < 3; j++) {
          const q = s + 4.353 * j + a
          const d = size * (0.084 + 0.112 * abs(sin(q)))
          draw(
            pebble,
            x + 0.17 * sin(q * 3.14),
            -0.013,
            j * 3.042 - 2.91 + sin(q),
            d,
            0.59 * d,
            d * 1.51,
            i === 8 ? 0xa98b57 : 0x937166,
            3.45
          )
        }
      }
      if (u % 20 === 15 && !(i === 10 && end < 117)) {
        const alpine = i >= 9,
          tint = a > 0 ? vermilion : alpine ? 0x216b89 : cream
        cyl(a * 4.95, 0.629, 0, 0.069, 1.418, graphite, 1, 6)
        cyl(a * 4.95, 1.279, 0, 0.101, 0.179, cream, 1, 6, 1.86)
        at(a * 4.95, 1.091, 0, 0.06 * sin(3 * time + s), 0.17 * sin(time + s), 0, () => {
          draw(vergeGable, 0.173 * a, 0, 0, 0.427, 0.291, 0.034, tint, 3.63)
        })
      }
    }
  }
}

// Spectators only occupy paved shoulders, quays and service platforms.
// Their gestures stay local, separate from the obstacle warning system.
const rainCanopy = lathe(
  [
    [0, 0.703],
    [0.127, 0.556],
    [0.211, 0.331],
    [0.262, 0.082],
    [0.27, 0.003]
  ],
  12
)
export function onlooker(x, y, z, id, kind = 'visitor', yaw = half) {
  const d = abs(M[11] + M[8] * x + M[9] * y + M[10] * z)
  const amount = step(76, 46, d / (0.78 + 0.22 * geomDetail))
  if (!amount) return
  const previous = occlusion
  occlusion = 1 - (1 - previous) * amount
  const stand = () =>
    at(0, 0, 0, 0, yaw + 0.093 * sin(id * 4.13), 0, () => {
      const watching = step(18, 6, d) * step(1.17, 2.769, runner.x * Math.sign(M[3]))
      pedestrian(id, kind === 'visitor' ? watching : 0, null, kind === 'crew')
      if (kind === 'rain') {
        const col = [0xb74634, 0x285164, 0xa57d3c, 0x345656, 0x977284][id % 5]
        // The hand sways on the same hip joint as the spectator's shoulders.
        const shift = 0.062 * sin(id * 2 + time * 1.8)
        at(0, 0.914, 0, -0.052, shift, shift, () => {
          rod([0.276, -0.231, -0.063], [0.276, 1.293, -0.063], 0.029, alloy, 1, 6, 6.29)
          rod([0.276, -0.217, -0.063], [0.276, 0.033, -0.063], 0.049, graphite, 1, 7)
          at(0.276, 1.035, -0.063, -0.031, 0, 0.058, () => {
            draw(rainCanopy, 0, 0, 0, 1, 1, 1, col, 3.63)
            cyl(0, 0.286, 0, 0.047, 0.067, alloy, 1, 6, 6.29)
          })
        })
      }
    })
  // Anchor the stance to the actual walkway, then restore a vertical
  // torso and umbrella. Preserve the rotation of level station platforms.
  at(x, y - 0.007, z, 0, 0, 0, () => (abs(M[6]) > 0.001 ? plumb(stand) : stand()))
  occlusion = previous
}
function peakRelay(x, y, z) {
  cyl(x, y + 0.311, z, 0.74, 3.461, graphite, 0.793, 8, 6.21)
  cyl(x, y + 4.711, z, 0.219, 6.471, oxide, 0.569, 8, 6.18)
  for (const j of signs) box(x + j * 0.591, y + 4.847, z, 0.819, 0.277, 0.533, limestone, 6.06)
  const light = step(0.48, 0.971, sin(time * 2.287 + x))
  draw(rock, x, y + 8.113, z, 0.446, 0.514, 0.446, fade(oxide, 0xff481b, light), 3.93)
}

// The bare face below the marked snow shelf is a ribbed fall of blue
// ice. Match adjoining rows, taper the crests to leave room above the
// lip, and sink the broken toe into the meltwater at the valley floor.
const glacierFace = Array.from({ length: 6 }, (_, k) => {
  const out = [],
    cap = []
  const point = (i, row) => {
    if (!k && row === 1 / 3) row += 0.074 * sin(i * 1.615) + 0.041 * sin(i * 0.71) + 0.071 * cos(i * 0.427)
    const t = k + row,
      f = step(0, 1.861, t),
      x = i - 9
    const edge = step(5, 9, abs(x)),
      rib = 0.51 + 0.49 * cos(3.927 * i + 0.87 * t + 2 * sin(t * 2.641 + i * 2.171))
    const h = (1.514 + 4.77 * edge) * rib + 0.413 * sin(4.17 * t + i) - 0.531
    const toe = step(4.72 + 0.44 * sin(i * 2.397), 6, t)
    const w = 7.7 + f * (6.85 + 1.557 * sin(0.917 * t + 0.2 * x) + 2.177 * toe)
    return [(x * w) / 9 + 0.361 * f * sin(5.14 * t + 4.779 * i), f * h - 10 * toe, 10 * row - 5]
  }
  for (let i = 0; i < 18; i++)
    for (let j = 0; j < 3; j++)
      quad(k || j ? out : cap, point(i, j / 3), point(i, (j + 1) / 3), point(i + 1, (j + 1) / 3), point(i + 1, j / 3))
  for (const i of [0, 18])
    for (let j = 0; j < 3; j++) {
      const a = point(i, j / 3),
        b = point(i, (j + 1) / 3)
      quad(out, a, b, [b[0], -24, b[2]], [a[0], -24, a[2]], [i ? 1 : -1, 0, 0])
    }
  return { ice: mesh(out), cap: cap.length ? mesh(cap) : null }
})

// Hold each shore level under its departing/arriving vehicle. The lip
// follows the changing grade exactly, then curves down to the river bed.
export function gliderShelf(s, sec, bankFade = occlusion) {
  const landing = sec.end < sec.u,
    d = min(sec.u, sec.end)
  const apron = clamp(0.34 * speedAt(landing ? sec.finish : sec.start), 17, 41)
  if (d > apron + 69) return
  const top = t => -34 * step(apron, apron + 65, t)
  const back = top(d + (landing ? 5 : -5)),
    front = top(d + (landing ? -5 : 5))
  const rock = landing ? 0x778798 : 0x76533a
  // Shear vertically so two neighbouring slabs always share their edge,
  // including the two slabs where slope changes sign.
  const slope = M[6]
  plumb(() => {
    at(0, (back + front) * 0.5, 0, 0, 0, 0, () => {
      M[6] = slope + (back - front) / 10
      const lip = floor((d - apron - 5) / 10)
      if (landing && lip >= 0) {
        const face = glacierFace[lip]
        if (!face) return
        draw(face.ice, 0, 0, 0, 1, 1, 1, lip ? 0x86b3c8 : 0xd0e5f4, 2.636)
        if (face.cap) draw(face.cap, 0, 0, 0, 1, 1, 1, frontier[9].ground, 2.6)
      } else {
        box(0, -1.98, 0, 15.4, 3.96, 10, landing ? frontier[9].ground : 0x9d5733, landing ? 2.6 : 2.674)
        box(0, -20.59, 0, 15.319, 37.91, 10, rock, 3.45)
      }
    })
    if (d < apron + 14)
      for (const a of signs) {
        if (landing && a > 0 && d < 26) continue
        if (landing) {
          const h = 1.362 * sin(0.183 * d + a)
          draw(pebble, a * 11.611, top(d) - 3.23, 1, 9.317, 9.77 + h, 10.52, 0xb3d8e2, h > 0 ? 2.69 : 2.636)
        } else draw(pebble, a * 11.611, top(d) - 1.43, 1, 9.317, 6.17, 10.52, 0x8a5e48, 3.45)
      }
    occlusion = bankFade
    if (bankFade < 1)
      for (const a of signs) {
        const flank = stacks[mod(floor(s / 10) + a, 5)].stack[0]
        draw(flank, a * 20.84, -45, 0, 25.786, 47 + top(d), 17, rock, 3.45)
      }
  })
}
// A scalloped contact between water and mineral crust, or lake and
// snow. The sloping edge dips into the earlier surface as waves rise.
const shoreLip = (() => {
  const out = []
  const point = (j, k) => {
    const a = sin(j * 0.871) + 0.678 * cos(j * 1.4)
    return [
      j - 14,
      [-0.158, 0.013, 0.022, -0.062][k] + step(4.677, 6.978, abs(j - 14)) * (k === 2 ? 0.181 : k === 1 ? 0.113 : 0),
      [2.83 + 0.61 * a, 1.483 + 0.47 * a, 0.57 + 0.333 * a, -1.531][k]
    ]
  }
  for (let j = 0; j < 28; j++)
    for (let k = 0; k < 3; k++) quad(out, point(j, k), point(j + 1, k), point(j + 1, k + 1), point(j, k + 1))
  return mesh(out)
})()
const windSock = surface(9, 6, (i, t) => {
  const r = 0.32 - i * 0.026
  return [r * cos(t), r * sin(t) - 0.009 * i * i, i * 0.413]
})
export function frontierHandoff(s, sec) {
  const { u, end, index: i } = sec
  if (i === 7 && (u === 5 || end === 5)) {
    for (const a of signs) {
      const x = a * 6.953
      cyl(x, 1.431, -2.719, 0.114, 3.911, graphite, 0.86, 7, 6.29)
      cyl(x, 0.064, -2.719, 0.57, 0.557, alloy, 0.812, 8, 6.29)
      at(x, 3.296, -2.719, 0.091 * sin(time * 4 + s), 0.221 * sin(time + s), 0, () => {
        draw(windSock, 0, 0, 0, 1, 1, 1, vermilion, 3.63)
        rod([0, 0, -0.043], [0, 0, 0.046], 0.684, cream, 1, 9, 1.86)
      })
    }
  }
  if (end !== 5) return
  if (i === 0 || i === 1 || i === 8 || i === 11) {
    box(0, 0.011, -4.833, 9.357, 0.039, 0.229, graphite, 6.29)
    box(0, 0.026, -4.904, 9.373, 0.022, 0.063, alloy, 6.29)
  }
  if (i === 1) {
    draw(shoreLip, 0, 0.019, -5.131, 0.334, 0.091, 0.391, 0x91b3b5, 5.71)
  }
  if (i === 2 || i === 9 || i === 10) {
    draw(shoreLip, 0, 0.013, -4.952, 1, 1, 1, i === 2 ? 0xd2d6c4 : 0xc9e5ec, i === 2 ? 3.27 : 2.6)
  }
  if (i === 1 || i === 3 || i === 4 || i === 2) {
    for (const a of signs) {
      const x = a * 5.417
      cyl(x, 0.012, -3.194, 0.701, 1.36, 0x7b7767, 0.96, 8, 6.06)
      cyl(x, 1.559, -3.194, 0.167, 2.211, graphite, 0.847, 8, 6.29)
      for (let j = 0; j < 4; j++)
        cyl(x, 1.653 + 0.282 * j, -3.194, 0.208, 0.267, j % 2 ? cream : a > 0 ? oxide : 0x139784, 1, 8, 1.86)
    }
  }
}
