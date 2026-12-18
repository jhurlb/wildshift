'use strict'
import {
  H,
  PI,
  TAU,
  W,
  abs,
  at,
  box,
  cam,
  clamp,
  cos,
  cube,
  cyl,
  draw,
  ease,
  floor,
  geomDetail,
  half,
  max,
  mesh,
  min,
  mix,
  quad,
  rnd,
  rod,
  round,
  sceneryBays,
  sin,
  sphere,
  step,
  transform,
  tri
} from './render.js'
import { drawLOD, loft, pebble, refinements, roundedRock, shrub, softPuff, surface } from './models.js'
import { hull, hullMesh } from './worldModels.js'
import { LANE, boulder, coastBed, height, ink, mod, palm, sailboat, signs } from './route.js'
import { seaSurface } from './dynamics.js'
import { bendJoint, mixPoint } from './motion.js'
import { carbon, cement, fixedRods, limestone, spire, vermilion, viaduct } from './coast.js'
import { alloy, girder, graphite, oxide } from './crossings.js'
import { actorX, crowdReaction } from './traffic.js'
import { branchHeight, stageAt } from './stages.js'
import { resortMullions, resortRails } from './cliff.js'
import { beachBreakers } from './breakers.js'
import { inletSurface } from './inlet.js'
import { beachPile, dayAtBeach, footprints, rescueCrew, strandWalk } from './promenade.js'
import { startledFace } from './livingDeflection.js'
import { modelPart } from './deflection.js'
// Copper Strand. Each stretch of sand has separate space for traffic,
// walking, lounge groups and the hotel terraces above the waterline.
export const resort = [0x207482, 0xc84728, 0xe5a539, 0x1d536a, 0x9c4532, 0x488d7d],
  linen = 0xf5e8cc
export const beachSkins = [0x875137, 0xbf8057, 0x80482a, 0xdfa276, 0xb36a40, 0x643829]
// Separate silhouette and close detail for the many people on the sand.
export const guestRound = refinements((n, p) => roundedRock(n, 0, 1, p), 3, 2)
export const shirt = loft(
  [
    [-0.5, 0.321, 0.327],
    [-0.428, 0.404, 0.426],
    [-0.138, 0.393, 0.408],
    [0.224, 0.491, 0.48],
    [0.35, 0.516, 0.416],
    [0.437, 0.318, 0.311],
    [0.5, 0.173, 0.236]
  ],
  12,
  0.013
)
export const workTape = (() => {
  const out = []
  const point = (j, h, v) => {
    const lo = min(5, floor(h)),
      a = shirt.grid[lo * 12 + mod(j, 12)],
      b = shirt.grid[(lo + 1) * 12 + mod(j, 12)]
    const c = shirt.grid[lo * 12 + mod(j + 1, 12)],
      d = shirt.grid[(lo + 1) * 12 + mod(j + 1, 12)]
    const p = a.map((n, i) => mix(mix(n, b[i], h - lo), mix(c[i], d[i], h - lo), v))
    return [0.497 * p[0] + 0.004 * p[3], 0.264 + 0.674 * p[1] + 0.004 * p[4], 0.363 * p[2] + 0.004 * p[5]]
  }
  function panel(j, h, v, k, w) {
    quad(out, point(j, h, v), point(j, h, w), point(j, k, w), point(j, k, v))
  }
  for (let j = 0; j < 12; j++) panel(j, 1.62, 0, 1.9, 1)
  for (const j of [1, 5, 7, 11])
    for (let i = 1; i < 6; i++) {
      const from = Math.max(i, 1.9)
      panel(j - 1, from, 0.74, i + 1, 1)
      panel(j, from, 0, i + 1, 0.19)
    }
  return mesh(out)
})()
export function beachOval(x, y, z, w, h, d, c, g = 0) {
  const d0 = abs(M[11] + z) / (0.553 + 0.447 * geomDetail)
  drawLOD(guestRound, step(17, 8, (d0 * 0.214) / max(w, h, d)), x, y, z, w, h, d, c, g)
}
function canopySkin(odd, n, snap) {
  const out = []
  const point = (i, k) => {
    const angle = ((i + (snap ? k - (k % 2) : k) / n) * TAU) / 12
    return (r, h) => [r * sin(angle), h, r * cos(angle)]
  }
  for (let i = odd; i < 12; i += 2)
    for (let k = 0; k < n; k++) {
      const u = point(i, k),
        v = point(i, k + 1)
      const normal = [0.41 * sin(((i + 0.5) * TAU) / 12), 1, 0.41 * cos(((i + 0.5) * TAU) / 12)]
      tri(out, u(0, 0.46), u(0.63, 0.312), v(0.63, 0.312), normal)
      quad(out, u(0.63, 0.312), u(1, 0.107), v(1, 0.107), v(0.63, 0.312), normal)
      const edge = j => 0.018 - 0.076 * sin(((snap ? j - (j % 2) : j) * PI) / n)
      quad(out, u(1, 0.107), u(1, edge(k)), v(1, edge(k + 1)), v(1, 0.107), [normal[0], 0.02, normal[2]])
    }
  return out
}
const parasolFabric = [0, 1].map(odd => [
  mesh(canopySkin(odd, 2, false)),
  mesh(canopySkin(odd, 4, false), canopySkin(odd, 4, true))
])
export function parasol(x, z, r, h, col, angle) {
  cyl(x, h * 0.5, z, 0.068, h, 0xb47c49, 1, 8, 3.02)
  at(x, h - 0.34 * r, z, 0.053 * sin(time * 0.94 + z), angle, 0.084 * sin(angle), () => {
    const cloth = step(32, 16, abs(M[11]) - 17 * geomDetail)
    drawLOD(parasolFabric[0], cloth, 0, 0, 0, r, r, r, col, 3.62)
    drawLOD(parasolFabric[1], cloth, 0, 0, 0, r, r, r, linen, 3.63)
    beachOval(0, 0.48 * r, 0, 0.132, 0.162, 0.132, 0xb19b66, 6.5)
    const k = step(38, 18, abs(M[11]))
    if (k > 0)
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6
        rod([0, 0.231 * r, 0], [0.989 * r * sin(a), 0.083 * r, 0.989 * r * cos(a)], 0.021 * k, alloy, 0.76, 5)
      }
  })
}
const guestFace = loft(
  [
    [-0.164, 0, 0, 0.063],
    [-0.147, 0.064, 0.069, 0.052],
    [-0.09, 0.1, 0.112, 0.019],
    [-0.02, 0.122, 0.14],
    [0.074, 0.126, 0.141, -0.009],
    [0.143, 0.09, 0.099, -0.016],
    [0.176, 0]
  ],
  12,
  0,
  0.87
)
const guestHair = loft(
  [
    [-0.106, 0, 0, -0.092],
    [-0.065, 0.098, 0.06, -0.084],
    [0.032, 0.138, 0.121, -0.047],
    [0.077, 0.142, 0.161, -0.017],
    [0.139, 0.119, 0.142, -0.029],
    [0.184, 0.071, 0.082, -0.038],
    [0.197, 0]
  ],
  12,
  0.036
)
// Brims, liners and the crown are all measured in the animated head
// frame. Under a hat, only the nape and sideburns need a hair mesh.
const tuckedHair = loft(
  [
    [-0.102, 0, 0, -0.093],
    [-0.067, 0.093, 0.055, -0.086],
    [0.015, 0.135, 0.112, -0.056],
    [0.073, 0.136, 0.15, -0.018],
    [0.105, 0.122, 0.135, -0.017],
    [0.122, 0]
  ],
  12,
  0.018
)
const crownProfile = [
  [0.061, 0],
  [0.062, 0.158, 0.177, -0.006],
  [0.073, 0.162, 0.185, -0.008],
  [0.099, 0.157, 0.184, -0.01],
  [0.125, 0.151, 0.18, -0.012],
  [0.177, 0.128, 0.157, -0.013],
  [0.208, 0.09, 0.11, -0.015],
  [0.221, 0.057, 0.067, -0.016],
  [0.226, 0, 0, -0.016]
]
const crewCrown = surface(24, crownProfile.length - 1, (i, t) => {
  const [y, w, d = 0, z = 0] = crownProfile[i],
    x = w * sin(t),
    a = cos(t)
  const ridge = step(0.131, 0.204, y) * step(0.039, 0.012, abs(x))
  return [x, y + 0.011 * ridge, z + d * a + 0.008 * a * ridge * step(0.226, 0.172, y)]
})
const crewPeak = loft(
  [
    [0.052, 0],
    [0.054, 0.183, 0.224, 0.019],
    [0.067, 0.185, 0.226, 0.019],
    [0.079, 0.173, 0.198, 0.003],
    [0.083, 0.151, 0.176, -0.006],
    [0.084, 0]
  ],
  20,
  0,
  0.88
)
function hardHat(k) {
  draw(crewCrown, 0, 0, 0, 1, 1, 1, 0xffbc32, 4.36)
  draw(crewPeak, 0, 0, 0, 1, 1, 1, 0xffab19, 4.32)
  if (k > 0.01) {
    for (const a of signs) {
      round(a * 0.159, 0.085, -0.004, 0.019 * k, 0.036, 0.089, 0.006, 0xe39624, 4.33)
      round(a * 0.163, 0.091, -0.025, 0.017 * k, 0.014, 0.037, 0.003, 0xffedbd, 6.21)
    }
    round(0, 0.064, -0.184, 0.114, 0.026 * k, 0.016, 0.006, 0x444848, 4.12)
  }
}
export function guestHead(y, z, skin, hair, cap, k, crew = false, neck = true) {
  if (neck) rod([0, y - 0.29, z], [0, y - 0.09, z], 0.134, skin, 1, 7)
  if (k > 0.001 || cap || crew) {
    draw(guestFace, 0, y, z, 1, 1, 1, skin)
    draw(crew || cap ? tuckedHair : guestHair, 0, y, z, 1, 1, 1, hair, 3.63)
  } else {
    draw(guestRound[0], 0, y, z + 0.009, 0.292, 0.365, 0.337, skin)
    draw(guestRound[0], 0, y + 0.096, z - 0.046, 0.304, 0.221, 0.349, hair, 3.63)
  }
  if (crew) at(0, y, z, 0, 0, 0, () => hardHat(k))
  else if (cap) {
    cyl(0, y + 0.102, z, 0.429, 0.032, cap, 1, 16, 3.62)
    cyl(0, y + 0.161, z, 0.301, 0.122, cap, 0.81, 14, 3.62)
    if (k > 0.01) cyl(0, y + 0.128, z, 0.309, 0.033 * k, 0x613426, 0.987, 14, 3.61)
  } else if (hair === 0x3b271d) beachOval(0, y + 0.102, z - 0.167, 0.153, 0.185, 0.178, hair)
  if (k > 0.001) {
    beachOval(0, y - 0.031, z + 0.136, 0.044 * k, 0.07 * k, 0.058 * k, skin)
    box(0, y - 0.079, z + 0.133, 0.055 * k, 0.009 * k, 0.008 * k, 0x67372a)
    box(0, y + 0.008, z + 0.148, 0.056 * k, 0.011 * k, 0.01 * k, carbon)
    for (let a of signs) {
      beachOval(a * 0.121, y - 0.019, z, 0.044 * k, 0.073 * k, 0.051 * k, skin)
      at(a * 0.063, y + 0.001, z + 0.136, 0, a * 0.222, 0, () => {
        round(0, 0, 0, 0.107, 0.073 * k, 0.026, 0.021, carbon)
        round(0, 0.002, 0.009, 0.093, 0.058 * k, 0.022, 0.017, 0x192f40, 6.33)
      })
      rod([a * 0.109, y + 0.013, z + 0.123], [a * 0.127, y + 0.017, z], 0.011 * k, carbon, 1, 5)
    }
  }
}
export const shortsWaist = loft(
  [
    [-0.107, 0.119, 0.078],
    [-0.075, 0.181, 0.132],
    [0.028, 0.193, 0.141],
    [0.096, 0.176, 0.131],
    [0.098, 0]
  ],
  11,
  0.018
)
const guestShoe = hullMesh(
  [
    [-0.137, 0, 0, 0.034],
    [-0.106, 0.061, 0.06, 0.052],
    [-0.053, 0.073, 0.072, 0.069],
    [0.019, 0.068, 0.05, 0.048],
    [0.09, 0.072, 0.039, 0.037],
    [0.142, 0.053, 0.03, 0.028],
    [0.149, 0, 0, 0.024]
  ],
  10,
  1,
  0.77
)
export function guestFoot(x, y, z, c, shoe = false) {
  hull(guestShoe, c, shoe ? 3.61 : 0, x, y, z)
  if (shoe) hull(guestShoe, 0x6b6256, 3.62, x, y - 0.023, z)
}
export function guestArm(arm, elbow, hand, c, skin, k) {
  rod(arm, elbow, 0.154, c, 0.76, 8, 3.63)
  rod(elbow, hand, 0.115, skin, 0.69, 8)
  beachOval(...hand, 0.096, 0.143, 0.093, skin)
  if (k > 0.001) {
    beachOval(...arm, 0.161 * k, 0.156 * k, 0.166 * k, c, 3.63)
    beachOval(...elbow, 0.115 * k, 0.12 * k, 0.115 * k, skin)
    beachOval(
      hand[0] - 0.035 * k * Math.sign(hand[0]),
      hand[1],
      hand[2] + 0.026 * k,
      0.047 * k,
      0.075 * k,
      0.055 * k,
      skin
    )
    rod(mixPoint(arm, elbow, 0.783), mixPoint(arm, elbow, 0.87), 0.132 * k, linen, 0.99, 8, 3.63)
  }
}
export const longboard = loft(
  [
    [-1.117, 0],
    [-1.104, 0.141, 0.034],
    [-0.893, 0.209, 0.054],
    [-0.419, 0.267, 0.064],
    [0.188, 0.289, 0.061],
    [0.642, 0.25, 0.053, 0.016],
    [0.973, 0.147, 0.031, 0.054],
    [1.118, 0, 0, 0.108]
  ],
  20
)
function surfboard(c) {
  draw(longboard, 0, 0, 0, 1, 1, 1, linen, 3.14)
  draw(longboard, 0, 0, 0, 0.791, 0.984, 1.082, c, 3.14)
  for (const a of signs) {
    rod([a * 0.061, -1.031, 0.035], [a * 0.061, 0.617, 0.075], 0.016, linen)
    rod([a * 0.094, -0.847, -0.019], [a * 0.094, -0.954, -0.179], 0.083, graphite, 0.16, 8)
  }
}
// Keep the stance and the towel layout through every level of detail.
// Only people stopped on the beach share these lower limbs. Walkers
// and runners still articulate both legs independently.
export const beachPose = (() => {
  const thighs = [],
    shins = [],
    soles = [],
    rest = [],
    feet = [],
    knees = []
  for (const a of signs) {
    const foot = [a * 0.164, 0.083, -a * 0.079],
      hip = [a * 0.102, 0.892, 0]
    const knee = bendJoint(hip, foot, [0, 0, 1], 0.411, 0.413)
    thighs.push([hip, knee, 0.199, 0.827, 8])
    shins.push([knee, foot, 0.156, 0.619, 7])
    knees.push(knee)
    feet.push(foot)
    soles.push([[foot[0], 0.074, foot[2] - 0.066], [foot[0], 0.063, foot[2] + 0.177], 0.129, 0.882, 6])
    const raised = [a * 0.135, 0.256 + (a > 0 ? 0.123 : 0), 0.53]
    rest.push([[a * 0.102, 0.203, 0.16], raised, 0.182, 0.79, 8], [raised, [a * 0.157, 0.129, 0.969], 0.141, 0.672, 8])
  }
  // Match the standing arm pose where the close animation eases in.
  const arms = [0, 1, 2].map(kind => {
    const ribs = []
    for (const a of signs) {
      const reach = 1.21 + (kind === 1 && a > 0 ? 0.64 * 2.34 : 0)
      const elbow = [a * 0.265, 1.394 - 0.337 * cos(reach - 0.99), 0.053 + 0.337 * sin(reach - 0.99)]
      const hand =
        kind === 2 && a > 0
          ? [0.48, 1.025, 0.165]
          : [a * 0.22, elbow[1] - 0.304 * cos(reach - 0.79), elbow[2] + 0.304 * sin(reach - 0.79)]
      ribs.push([[a * 0.174, 1.388, 0], elbow, 0.154, 0.76, 5], [elbow, hand, 0.115, 0.69, 5])
    }
    return fixedRods(ribs)
  })
  return {
    thighs: fixedRods(thighs),
    shins: fixedRods(shins),
    legs: fixedRods(shins.concat(soles)),
    rest: fixedRods(rest),
    feet,
    knees,
    arms
  }
})()
const farBeachBody = loft(
  [
    [-0.03, 0.17, 0.128],
    [0.365, 0.222, 0.146],
    [0.51, 0.217, 0.127],
    [0.613, 0.081, 0.078]
  ],
  7
)
function beachGroupSilhouette(id, c, rest, board, hit, skin, hair, pants) {
  if (rest) {
    box(0, 0.027, 0, 0.927, 0.054, 2.246, c, 3.63)
    box(0, 0.166, -0.754, 0.548, 0.2, 0.416, linen, 3.63)
    draw(guestRound[0], 0, 0.41, -0.719, 0.308, 0.347, 0.372, skin)
    draw(guestRound[0], 0, 0.408, -0.824, 0.304, 0.285, 0.261, hair, 3.63)
    box(0, 0.252, -0.31, 0.424, 0.283, 0.695, linen, 3.61)
    box(0, 0.201, 0.09, 0.425, 0.283, 0.367, 0x203b48, 3.62)
    draw(beachPose.rest, 0, 0, 0, 1, 1, 1, skin)
  } else {
    draw(farBeachBody, 0, 0.886, 0, 1, 1, 1, c, 3.63)
    draw(guestRound[0], 0, 1.685, 0.047, 0.292, 0.365, 0.337, skin)
    draw(guestRound[0], 0, 1.781, -0.008, 0.304, 0.221, 0.349, hair, 3.63)
    if (id % 3 === 0) cyl(0, 1.811, 0.038, 0.43, 0.099, linen, 0.72, 8, 3.62)
    draw(beachPose.thighs, 0, 0, 0, 1, 1, 1, pants, 3.62)
    draw(beachPose.legs, 0, 0, 0, 1, 1, 1, skin)
    if (hit) {
      const a = 1.21 + hit * 2.34 - 0.86
      for (const side of signs)
        rod(
          [0.194 * side, 1.378, 0],
          [side * 0.259, 1.379 - 0.617 * cos(a), 0.041 + 0.619 * sin(a)],
          0.143,
          skin,
          0.683,
          5
        )
    } else draw(beachPose.arms[board ? 2 : id % 7 === 0 ? 1 : 0], 0, 0, 0, 1, 1, 1, skin)
    if (board) at(0.488, 1.13, 0.067, 0.121, 0, -0.086, () => draw(longboard, 0, 0, 0, 1, 1, 1, 0xe35a2c, 3.14))
  }
}
export function beachGuest(id, c, rest = false, board = false, hit = 0, actor = false, sit = 0) {
  let depth = abs(M[11]) / (0.567 + 0.433 * geomDetail)
  // Keep off-screen bystanders as complete shadow casters, but omit
  // facial and finger animation once well outside the widest fringe.
  if (!actor && depth < 37 && M[11] > -20) {
    const tan = (Math.tan(cam.fov * 0.5) * W) / H
    const gap = abs(M[3] - cam.x) + (M[11] - cam.z) * tan
    if (gap > 5 + 2 * tan) depth += 38 * step(5, 7, gap - 2 * tan)
  }
  const skin = beachSkins[mod(id, 6)],
    hair = [0x241c17, 0x3b271d, 0x805632, 0x402518][mod(id, 4)]
  const shorts = [0x213c48, 0x9d6543, 0x34464a, 0x583337][mod(id, 4)]
  if (!actor && depth > 37) return beachGroupSilhouette(id, c, rest, board, hit, skin, hair, shorts)
  const k = step(24, 12, depth),
    cap = id % 3 === 0 ? linen : null
  const swing = sin(time * 2.1 + id) * (actor ? 1 : step(37, 26, depth)),
    phase = 0.064 * swing
  if (rest) {
    // Head is on the raised end, with a slight lift under the knees.
    box(0, 0.024, 0, 0.927, 0.048, 2.246, linen, 3.64)
    box(0, 0.052, 0, 0.867, 0.018, 2.183, c, 3.63)
    for (let j of [-1, 1]) for (let i of [0, 1]) box(0, 0.063, j * (0.99 - i * 0.075), 0.852, 0.01, 0.034, linen)
    round(0, 0.164, -0.754, 0.553, 0.195, 0.419, 0.092, linen, 3.63)
    const bed = M
    if (sit) {
      M = transform(0, 0.201, 0, sit)
      M = transform(0, -0.201, 0)
    }
    at(0, 0.411 + hit * 0.092, -0.724, -1.192 + hit * 0.368, 0, 0, () => {
      guestHead(0, 0, skin, hair, null, k)
      if (sit) startledFace(0, 0, clamp(sit))
    })
    at(0, 0.25, -0.303, -1.39, 0, 0, () => draw(shirt, 0, 0, 0, 0.424, 0.695, 0.29, linen, 3.61))
    const torso = M
    M = bed
    round(0, 0.201, 0.09, 0.425, 0.283, 0.367, 0.123, 0x203b48, 3.62)
    draw(beachPose.rest, 0, 0, 0, 1, 1, 1, skin)
    for (let a of signs) {
      const knee = [a * 0.135, 0.256 + (a > 0 ? 0.123 : 0), 0.53]
      beachOval(...knee, 0.145, 0.146, 0.147, skin)
      beachOval(a * 0.157, 0.166, 0.985, 0.103, 0.197, 0.126, skin)
      M = torso
      guestArm([a * 0.181, 0.288, -0.511], [a * 0.319, 0.167, -0.19], [a * 0.337, 0.135, 0.143], linen, skin, k)
      M = bed
    }
    return
  }
  at(0, 0.899, 0, 0.024, phase, 0.031 * swing, () => {
    draw(shirt, 0, 0.284, 0, 0.481, 0.633, 0.349, c, 3.63)
    if (k > 0.001 && id % 4 === 0)
      for (let j = 0; j < 3; j++) beachOval(0, 0.343 + j * 0.069, 0, 0.475, 0.038 * k, 0.341, linen, 3.63)
    guestHead(0.786, 0.019, skin, hair, cap, k)
    for (let a of signs) {
      const wave = board ? 0 : hit || (a === 1 && id % 7 === 0 ? 0.64 + 0.061 * swing : 0)
      const reach = 1.21 + wave * 2.34,
        angle = reach - 0.99
      const elbow = [a * (0.265 + 0.031 * swing), 0.495 - 0.337 * cos(angle), 0.053 + 0.337 * sin(angle)]
      const hand =
        board && a > 0
          ? [0.48, 0.126, 0.165]
          : [a * 0.22 + phase * 0.37, elbow[1] - 0.304 * cos(reach - 0.79), elbow[2] + 0.304 * sin(reach - 0.79)]
      guestArm([a * 0.174, 0.489, 0], elbow, hand, c, skin, k)
    }
  })
  draw(shortsWaist, 0, 0.86, 0, 1, 1, 1, shorts, 3.61)
  draw(beachPose.thighs, 0, 0, 0, 1, 1, 1, shorts, 3.62)
  draw(beachPose.shins, 0, 0, 0, 1, 1, 1, skin)
  if (k) for (const knee of beachPose.knees) beachOval(...knee, 0.151 * k, 0.164 * k, 0.155 * k, skin)
  for (const foot of beachPose.feet) guestFoot(foot[0], 0.008, foot[2] + 0.047, skin)
  if (board) at(0.488, 1.13, 0.067, 0.121, 0, -0.086, () => surfboard(0xe35a2c))
}
export function cooler(x, z, c, split = false) {
  const t = step(27, 14, abs(M[11] + z) - 9 * geomDetail)
  if (!t) {
    box(x, 0.29, z, 0.918, 0.539, 0.577, c, 3.23)
    if (split) modelPart(3)
    box(x, 0.574, z, 0.952, 0.119, 0.611, linen, 3.26)
    return
  }
  round(x, 0.29, z, 0.918, 0.539, 0.577, 0.062 * t, c, 3.23)
  if (split) modelPart(3)
  round(x, 0.574, z, 0.952, 0.119, 0.611, 0.039 * t, linen, 3.26)
  if (split) modelPart(1)
  const prior = occlusion
  occlusion = 1 - (1 - prior) * t
  for (let a of signs) box(x + a * 0.29, 0.484, z + 0.302, 0.094, 0.174, 0.051, ink)
  box(x, 0.211, z + 0.311, 0.314, 0.091, 0.038, linen)
  for (const a of signs) {
    box(x + a * 0.299, 0.532, z - 0.296, 0.144, 0.095, 0.052, alloy, 6.51)
    round(x + a * 0.466, 0.394, z, 0.047, 0.103, 0.33, 0.019, carbon)
    box(x + a * 0.47, 0.356, z, 0.058, 0.032, 0.311, linen)
    for (const b of signs) cyl(x + a * 0.351, 0.021, z + b * 0.199, 0.091, 0.043, carbon)
  }
  occlusion = prior
}
export function beachBall(x, y, z, r) {
  // One continuous sphere. Contrast panels follow the meridians.
  draw(sphere, x, y, z, r, r, r, linen, 5.82)
}
// Stride phase comes from distance travelled, so a planted foot stays
// put in the sand while the walker changes speed.
export function walkingGuest(o, id, c, s, fling) {
  const { activity: act } = o,
    run = act === 'run',
    dog = act === 'dog',
    bag = act === 'cooler',
    board = act === 'surf'
  const travel = (s - o.s) * (o.drive?.speed < 0 ? 1 : -1),
    stepLength = run ? 2.48 : 1.45
  const drift = o.cross ? actorX(o, s) - o.l * LANE : 0
  const diagonal = o.cross ? o.cross * (1 - (drift / 1.31) ** 2) : 0
  const cycle = (Math.sign(travel) * Math.hypot(travel, drift)) / stepLength + id * 0.341,
    beat = TAU * cycle
  const skin = beachSkins[id % 6],
    hair = [0x241c17, 0x402518, 0x805632, 0x3b271d][id % 4]
  const k = step(39, 12, abs(M[11])),
    react = crowdReaction(o)
  const bob = (run ? 0.073 : 0.033) * cos(2 * beat),
    y = 0.902 + bob
  const x = (dog ? -0.35 : bag || board ? -0.187 : 0) * (o.drive?.speed < 0 ? -1 : 1)
  at(x, 0, 0, 0, (o.drive?.speed < 0 ? PI : 0) - Math.atan(diagonal), 0, () => {
    const shorts = id % 2 ? 0x263d4e : 0x71372a
    draw(shortsWaist, 0, y - 0.026, 0, 1, 1, 1, shorts, 3.61)
    at(0, y, 0, run ? 0.196 : 0.043, -0.109 * sin(beat), 0.031 * cos(beat), () => {
      draw(shirt, 0, 0.284, 0, 0.47, 0.628, 0.341, c, 3.63)
      const cap = run || id % 3 === 0
      guestHead(0.781, 0.023, skin, hair, cap && !fling ? linen : null, k)
      if (fling) {
        startledFace(0.781, 0.023, fling.cry)
        if (cap) fling.hat()
      }
    })
    for (const a of signs) {
      const u = mod(cycle + (a < 0 ? 0.5 : 0), 1),
        stride = run ? 0.34 : 0.55
      const back = clamp((u - stride) / (1 - stride)),
        lift = sin(PI * back)
      const ankle = [
        a * 0.121,
        0.078 + lift * (run ? 0.343 : 0.112),
        stepLength * (stride * 0.5 - min(u, stride) + stride * ease(back)) - 0.126 * lift
      ]
      if (fling) fling.leg(a, ankle)
      const hip = [a * 0.097, y - 0.028, 0],
        knee = bendJoint(hip, ankle, [0, 0, 1], 0.46, 0.465)
      rod(hip, knee, 0.208, shorts, 0.75, 9, 3.62)
      rod(knee, ankle, 0.153, skin, 0.59, 8)
      at(...ankle, 0.84 * lift * (1 - back), 0, 0, () =>
        guestFoot(0, run ? -0.047 : -0.07, 0.042, run ? linen : skin, run)
      )
      const reach = a * cos(beat),
        wave = a < 0 ? react : 0
      const arm = [a * 0.211, y + 0.466, (run ? 0.105 : 0.018) + a * 0.029 * sin(beat)]
      const carry = a > 0 && (dog || bag || board)
      const hand = carry
        ? [board ? 0.413 : bag ? 0.497 : 0.412, y + (dog ? 0.081 : board ? 0.045 : -0.092), 0.101 + 0.051 * reach]
        : [
            a * (0.293 + 0.216 * wave),
            y + (run ? 0.19 - 0.139 * reach : -0.11 + 0.091 * reach * reach) + wave * 0.855,
            (run ? 0.245 : 0.103) - reach * (run ? 0.353 : 0.286)
          ]
      const grip = fling && bag && carry ? hand.slice() : hand
      if (fling) fling.arm(a, arm, hand)
      const elbow = bendJoint(arm, hand, [a * 0.4, -0.63, -1], 0.338, 0.331)
      guestArm(arm, elbow, hand, c, skin, k)
      if (k > 0.01) beachOval(...knee, 0.154 * k, 0.156 * k, 0.158 * k, skin)
      if (!carry) continue
      const pose = M
      if (fling && (bag || board)) {
        M = transform(...fling.prop(y, board))
        M = transform(0, -y, 0)
      }
      if (bag)
        at(
          ...grip,
          0,
          half,
          0.056 * reach,
          () => {
            for (let b of signs) rod([0, 0, 0], [b * 0.374, -0.321, 0], 0.043, carbon)
            at(0, -0.932, 0, 0, 0, 0, () => cooler(0, 0, id % 2 ? 0x296f8b : vermilion))
          },
          0.724
        )
      if (board)
        at(0.463, y + 0.205, 0.039, -1.426, 0, 0, () => {
          at(0, 0, 0, 0, -half, 0, () => surfboard(id % 2 ? 0xe36e32 : 0x118390))
        })
      M = pose
      if (dog) beachDog(hand, travel, id, fling)
    }
  })
}
function beachDog(hand, d, id, fling) {
  if (fling) d += fling.steps
  const fur = [0xb87139, 0x51392c, 0xd9b078][id % 3],
    beat = (TAU * d) / 0.931
  const x = 0.923 + 0.059 * sin(d * 2),
    base = 0.413 + 0.027 * cos(beat * 2),
    y = base + (fling?.bound || 0),
    z = 0.207 + 0.041 * cos(beat)
  if (hand) {
    const collar = [x, y + 0.149, z + 0.26],
      mid = mixPoint(hand, collar, 0.5)
    mid[1] -= 0.101
    rod(hand, mid, 0.019, carbon)
    rod(mid, collar, 0.019, carbon)
  }
  at(x, y, z, 0, 0, 0, () => {
    beachOval(0, 0, 0, 0.318, 0.339, 0.74, fur)
    rod([0, 0.013, 0.144], [0, 0.212, 0.328], 0.27, fur, 0.8)
    cyl(0, 0.149, 0.26, 0.293, 0.044, vermilion, 1, 10)
    beachOval(0, 0.248, 0.335, 0.298, 0.292, 0.344, fur)
    beachOval(0, 0.209, 0.471, 0.198, 0.151, 0.243, linen)
    beachOval(0, 0.238, 0.578, 0.091, 0.059, 0.072, ink)
    const tip = [0.15 * sin(beat), 0.218, -0.497]
    rod([0, 0.054, -0.273], tip, 0.121, fur, 0.72)
    rod(tip, [0.219 * sin(beat - 0.39), 0.345, -0.563], 0.084, linen, 0.28)
    beachOval(0, 0.132, 0.403, 0.052, 0.075, 0.027, 0xd09f42, 6.51)
    beachOval(0, -0.049, 0.164, 0.279, 0.311, 0.371, linen)
    for (const a of signs) {
      beachOval(a * 0.141, 0.261, 0.299, 0.104, 0.229, 0.151, 0x4e3429)
      beachOval(a * 0.077, 0.288, 0.474, 0.037, 0.043, 0.031, ink)
      for (const b of signs) {
        const t = a * b * cos(beat),
          z = b * 0.223
        const paw = [a * 0.096, 0.036 - base + 0.077 * max(0, a * b * sin(beat)), z + 0.151 * t]
        const elbow = [a * 0.103, -0.171, z + 0.069 * t - 0.047 * b]
        rod([a * 0.09, 0, z], elbow, 0.124, fur, 0.72)
        rod(elbow, paw, 0.092, fur, 0.64)
        beachOval(...elbow, 0.097, 0.102, 0.098, fur)
        beachOval(...paw, 0.101, 0.074, 0.151, linen)
      }
    }
  })
}
export function strandObstacle(o, s) {
  const j = mod(floor(o.s / 3), 31),
    c = resort[j % 6]
  if (o.type === 0) {
    if (o.relax) {
      // The opening field catches the canopy, pivoting it at the foot.
      const gust = o.brace || 0
      at(-0.54, 0, -0.18, -0.36 * gust, 0.31 * gust, 0.502 * gust, () => parasol(0, 0, 0.775, 2.111, c, j))
      at(0.192, 0, 0, 0, 0.038, 0, () => beachGuest(j, c, true, false, crowdReaction(o), true), 0.92)
    } else walkingGuest(o, j, c, s)
  } else if (o.type === 1) beachPile(j, c)
  else rescueCrew(j, o.brace)
}
function wetShore() {
  // A broad stripe of wet sand at the water's edge.
  at(12.826, -0.642, 0, 0, 0, -0.083, () => box(0, 0, 0, 4.037, 0.938, 10, 0xc49769, 7.12))
}
export function strandSurface(s, sec) {
  if (sec.u < 10 && occlusion < 1) return inletSurface()
  coastBed(s, cube, -4.112, -1.102, 29.984, 2.204, 10, 0xe2bd87, 7.11)
  if (occlusion === 1) return
  if (!stageAt(s)) wetShore()
  footprints(floor(sec.u / 10), s)
  const close = step(39, 12, abs(D - s) / (0.51 + 0.49 * geomDetail))
  if (close > 0)
    for (let j = 0; j < 47; j++) {
      const x = (rnd() - 0.5) * 18
      if (abs(x) < 4.61 && abs(x - LANE * Math.round(x / LANE)) < 1.21) continue
      const r = close * (0.036 + 0.132 * rnd())
      draw(pebble, x, 0.073 * r, rnd() * 10 - 5, r, 0.46 * r, r * 1.32, j % 2 ? 0xffe2ad : 0xb98d5c, 7.12)
    }
}
export function lookout(x, z, c) {
  at(x, 0, z, 0, half - 0.28, 0, () => {
    for (let a of signs)
      for (let b of signs) {
        rod([a * 1.347, 0, b * 1.097], [a * 1.144, 2.774, b * 0.971], 0.196, linen, 1, 8, 3.01)
        box(a * 1.633, 3.146, b * 1.613, 0.106, 0.961, 0.101, linen)
      }
    box(0, 2.54, 0, 3.677, 0.226, 3.524, c, 3.02)
    for (let a of signs) girder([a * 1.31, 0.26, 1.081], [-a * 1.181, 2.451, 0.988], 0.086, 0.118, 0x976231, 3.02)
    box(0, 3.268, -0.476, 2.826, 1.479, 1.841, linen, 3.02)
    box(0, 4.429, -0.476, 2.762, 0.983, 1.797, 0x314951, 6.33)
    box(0, 5.015, -0.356, 3.491, 0.247, 2.785, c, 3.02)
    for (let i = -3; i <= 3; i++) box(0.431 * i, 4.476, 0.44, 0.078, 1.09, 0.062, linen)
    for (let j = 0; j < 8; j++) box(1.46, 0.289 + j * 0.296, 3.271 - 0.211 * j, 0.832, 0.171, 0.321, 0x976231, 3.02)
    girder([1.859, 0.862, 3.334], [1.859, 3.381, 1.544], 0.074, 0.074, linen, 3.02)
    for (let k = 0; k < 3; k++) cyl(1.859, 0.588 + 1.147 * k, 3.179 - 0.806 * k, 0.067, 1.164, linen, 1, 7, 3.02)
    for (let a of signs) {
      const x = 1.46 + a * 0.309
      girder([x, 0.022, 3.371], [x, 2.421, 1.564], 0.124, 0.153, 0x785438, 3.03)
    }
    for (let a of signs) {
      box(a * 1.69, 3.56, 0, 0.114, 0.096, 3.391, linen)
      box(a * 0.879, 3.349, 0.486, 0.557, 0.509, 0.122, c)
    }
    cyl(0, 5.937, -0.276, 0.077, 1.927, graphite)
    box(0.53, 6.54, -0.276, 1.043, 0.606, 0.088, 0xd65926, 3.62)
  })
}
export function volley(j, col) {
  // Ballistic arcs between the two players. The court stays entirely
  // outside the playable lanes and behind its own pair of boundary posts.
  const cycle = mod(time * 0.714 + j * 0.416, 2),
    u = 1 - abs(cycle - 1)
  for (let a of signs) {
    const hit = step(0.37, 0.04, a < 0 ? u : 1 - u)
    at(8.29, 0, a * 3.445, 0, a > 0 ? PI : 0, 0, () => beachGuest(j + a, col, false, false, hit))
    cyl(8.29 + a * 2.021, 1.205, 0, 0.079, 2.41, oxide)
    for (let i = 0; i < 2; i++)
      box(8.29 + (i ? 0 : a * 2.121), 0.012, a * (i ? 4.12 : 0), i ? 4.39 : 0.067, 0.026, i ? 0.07 : 8.33, linen)
  }
  for (let i = 0; i <= 5; i++) box(8.29, 1.412 + i * 0.172, 0, 4.02, i === 5 ? 0.082 : 0.026, 0.025, linen)
  for (let j = -9; j <= 9; j++) box(8.29 + j * 0.205, 1.861, 0, 0.017, 0.861, 0.023, carbon)
  beachBall(8.29, 2.127 + 8.59 * u * (1 - u), (2 * u - 1) * 3.35, 0.367)
}
export function cabana(x, z, col) {
  at(x, 0, z, 0, half, 0, () => {
    box(0, 0.14, 0, 4.35, 0.28, 3.725, 0x9a714d, 3.02)
    for (let a of signs) {
      for (let b of signs) cyl(a * 1.942, 1.809, b * 1.553, 0.107, 3.37, 0x885635, 1, 9, 3.03)
      box(a * 1.952, 3.31, 0, 0.157, 0.172, 3.958, 0x795331, 3.02)
      for (let b of signs)
        girder([a * 1.947, 2.594, b * 1.56], [a * 1.323, 3.524, b * 1.56], 0.073, 0.121, 0x805838, 3.02)
      at(a * 1.193, 3.64, 0, 0, 0, -0.316 * a, () => {
        for (let j = -4; j <= 4; j++) box(0, 0, j * 0.451, 2.499, 0.127, 0.449, j % 2 ? col : linen, 3.63)
      })
      box(a * 1.923, 2.129, -0.661, 0.095, 2.33, 1.615, linen, 3.63)
      at(0.912 * a, 0.28, 0.07, 0, 0, 0, () => beachGuest(a + 11, col, true))
    }
  })
}
// Recess the ground floor behind the line of arches. The promenade has
// a continuous parapet with openings at each accessible stair landing.
function strandArcade(s, i, stairs) {
  box(-24.76, 0.591, 0, 18.2, 5.98, 10, 0xb8ab94, 6.1)
  box(-15.608, 3.491, 0, 0.768, 0.238, 10, limestone, 6.1)
  at(-15.481, 0, 0, 0, half, 0, () => {
    draw(viaduct, 0, 1.286, 0, 3.479, 1.629, 0.381, limestone, 6.1)
    for (let a of signs) {
      box(4.215 * a, 1.571, 0, 1.512, 3.726, 0.438, cement, 6.1)
      box(3.712 * a, 1.421, 0.247, 0.423, 3.199, 0.17, 0xc69c72, 6.1)
      box(3.714 * a, 0.361, 0.32, 0.547, 0.774, 0.176, 0xae7149, 6.1)
      box(1.824 * a, 1.124, -0.142, 2.197, 1.979, 0.163, 0x304957, 1.57)
      box(0.473 * a, 1.218, -0.136, 0.869, 2.261, 0.151, 0x35565c, 6.33)
      box(0.074 * a, 1.193, -0.041, 0.033, 0.677, 0.083, alloy, 6.51)
      box(2.661 * a, 1.064, 0.074, 0.111, 2.134, 0.272, 0x674532, 3.02)
    }
    box(0, 2.471, -0.114, 3.541, 0.144, 0.099, 0xb3ad97, 6.1)
    box(0, 0.049, 0.189, 2.047, 0.113, 0.666, limestone, 6.1)
  })
  if (stairs) {
    box(-14.774, 3.444, -4.173, 2.755, 0.331, 1.656, limestone, 6.1)
    for (let j = 0; j < 18; j++) {
      const y = ((j + 1) * 3.6) / 18
      box(-14.58, y * 0.5, 4.53 - j * 0.448, 1.967, y, 0.448, 0xac9471, 6.1)
      box(-14.58, y - 0.017, 4.731 - j * 0.448, 2.011, 0.067, 0.081, limestone, 6.1)
    }
    for (let a of signs) {
      const x = -14.584 + a * 0.907
      rod([x, 1.061, 4.532], [x, 4.464, -3.086], 0.077, alloy, 1, 7, 6.52)
      for (let j = 0; j <= 17; j += j === 15 ? 2 : 3)
        cyl(x, 0.623 + j * 0.2, 4.53 - j * 0.448, 0.067, 0.967, graphite, 1, 6, 6.29)
    }
  }
  const len = stairs ? 8.041 : 10,
    mid = 5 - len * 0.5
  for (let j = -2; j <= 2; j++) box(-15.604, 4.026, mid + (j * len) / 5, 0.085, 0.954, 0.09, graphite, 6.29)
  box(-15.604, 4.481, mid, 0.127, 0.09, len, alloy, 6.52)
  if (!stairs) {
    box(-15.693, 3.823, 0, 0.614, 0.539, 9.721, 0x9e7548, 6.18)
    for (let j = -2; j <= 2; j++) {
      draw(softPuff, -15.472, 4.068, j * 1.866, 1.136, 0.731 + 0.241 * sin(i + j), 2.063, 0x3e672e, 3.51)
    }
  }
}
function strandHotel(s, sec) {
  const block = floor(sec.u / 20) % 6,
    rooms = 2 + (block % 4),
    wall = block % 2 ? limestone : cement
  const z = -5,
    facade = block % 3 === 1 ? 0x934227 : 0x446066
  if (block === 2 || block === 4) spire(-30.494, 3.493, z, 6.473, 21.234 + 4.597 * cos(s))
  const h = rooms * 3.104 + 0.21
  box(-22.663, 3.546 + h * 0.5, z, 8.411, h, 19.621, wall, 6.1)
  box(-22.663, 3.596 + h, z, 8.701, 0.267, 19.793, limestone, 6.1)
  for (const a of signs) box(-23.042, 4.091 + h, z + a * 4, 4.146, 0.778, 3.626, 0x344751, 6.29)
  for (let i = 0; i < rooms; i++) {
    const y = 3.63 + i * 3.104
    box(-26.876, y + 1.581, z, 0.085, 2.134, 18.144, 0x354959, 1.57)
    for (const a of signs) {
      box(-22.3, y + 1.511, z + a * 9.835, 6.061, 1.899, 0.064, 0x365369, 1.57)
      box(-22.4, y + 1.513, z + a * 9.879, 0.176, 2.107, 0.074, limestone, 6.1)
    }
    box(-16.588, y + 1.089, z, 0.093, 0.074, 19.34, alloy, 6.51)
    draw(resortRails, -16.592, y + 0.697, z, 1, 1, 1, graphite, 6.29)
    box(-18.398, y + 1.618, z, 0.197, 2.266, 18.471, 0x375c66, 1.57)
    box(-17.489, y + 0.127, z, 2.226, 0.351, 19.413, linen, 6.1)
    draw(resortMullions, -18.271, y + 1.493, z, 1, 1, 1, wall, 6.1)
  }
  for (let k = -2; k <= 2; k++) {
    box(-17.797, 3.58 + h * 0.5, z + k * 3.87, 0.419, h + 0.116, 0.521, facade, 6.18)
    if (k % 2 === 0) box(-17.766, 3.665 + h, z + k * 3.87, 0.756, 0.294, 1.211, wall, 6.1)
  }
  box(-17.53, 3.681 + h, z, 2.738, 0.252, 19.691, wall, 6.1)
}
function strandWater(s, sec) {
  draw(seaSurface[0], 18.31, -0.714, 0, 14.81, 1.24, 10, 0x0d8a9f, 2.18)
  box(69.607, -0.722, 0, 87.898, 1.233, 10, 0x0d8a9f, 2.102)
  if (sec.u % 80 === 35 && sec.end > 38) sailboat(47.615 + 1.81 * sin(s), -0.138, 0)
  if (s === clamp(floor(D / 10) * 10 + 5, sec.start + 5, sec.finish - 5)) beachBreakers(s, sec)
}
function shoreSwimmers(s, i) {
  const amount = step(71, 51, s - D) * step(-13, -8, s - D)
  if (!amount) return
  const fade = occlusion
  occlusion = 1 - (1 - fade) * amount
  for (let j = 0; j < 3; j++) {
    const phase = time * 1.7 + i + j * 2.43,
      x = 14.12 + j * 1.71 + 0.468 * sin(phase * 0.61),
      z = -2.77 + j * 2.683
    const skin = beachSkins[mod(i + j, 6)],
      c = resort[mod(5 * i + j, 6)]
    const y = -0.102 + 0.058 * sin(0.59 * (z - s) + 1.44 * time + 1.58 * (x - 11.88))
    at(x, y, z, 0, -half + 0.583 * sin(i + j), 0.067 * sin(phase), () => {
      draw(shirt, 0, -0.073, 0, 0.46, 0.645, 0.374, c, 3.63)
      guestHead(0.341, 0.026, skin, 0x35251b, j === 1 ? linen : null, 0)
      for (let a of signs) {
        const elbow = [0.46 * a, 0.041 + 0.045 * sin(phase), 0.084]
        const hand = [0.751 * a, 0.064 * sin(phase), 0.136 * sin(0.773 * phase + a)]
        guestArm([0.193 * a, 0.121, 0.018], elbow, hand, c, skin, 0)
      }
    })
  }
  occlusion = fade
}
export function rentalRack(i) {
  at(-6.291, 0, -0.27, 0, half + 0.034, 0, () => {
    for (let a of signs) {
      box(a * 1.828, 0.852, 0, 0.143, 1.807, 0.164, 0x7f4d2b, 3.03)
      box(a * 1.828, 0.079, 0, 0.186, 0.181, 1.471, 0x865436, 3.03)
      box(0, 1.475, 0.182 * a, 3.744, 0.152, 0.196, 0x906348, 3.03)
    }
    for (let j = -2; j <= 2; j++) at(0.684 * j, 1.123, 0.016, -0.057, 0, 0, () => surfboard(resort[mod(i + j, 6)]))
  })
}
const resortBays = sceneryBays()
function resortFront(s, sec, i, stairs) {
  const { u, end } = sec
  const access = stairs || u < 10 || end < 10
  resortBays(s, access, () => {
    strandWalk.bays(sec, i, access)
    at(-3.23, 1.12, 0, 0, 0, 0, () => {
      strandArcade(s, i, stairs)
      if (u % 20 === 5 && u > 10 && end > 20) strandHotel(s, sec)
    })
  })
  strandWalk.traffic(s, sec)
  const bloom = stairs ? 0 : step(62, 43, s - D)
  if (bloom)
    for (let j = -2; j <= 2; j++)
      for (let k = 0; k < 3; k++)
        draw(
          pebble,
          -18.206,
          5.043 + 0.203 * sin(j + k + s),
          j * 1.866 + (k - 1) * 0.517,
          0.39 * bloom,
          0.434 * bloom,
          0.69 * bloom,
          i % 2 ? 0xc23653 : 0xec8a58,
          3.63
        )
}
export function strand(s, sec, near) {
  if (s - D < -16) return
  const { u, end } = sec,
    i = floor(u / 10),
    stairs = (i % 7 === 3 || i % 17 === 4) && end > 24
  strandWater(s, sec)
  resortFront(s, sec, i, stairs)
  if (u < 10 || end < 10) return
  if (i % 5 === 2 || i % 9 === 6) shoreSwimmers(s, i)
  if (!stairs && i % 13 !== 4 && (i % 4 === 0 || i % 7 === 2)) palm(-10.476, 0, 4.322, 7.41 + rnd() * 1.327, 2.288)
  dayAtBeach(s, sec, stairs)
}
// Green Cut. Build the slopes once. Both ends share the exact elevation
// of the adjoining sand, and the water and terraces stay at sea level.
const cutProfile = [4.49, 5.321, 6.03, 7.295, 8.44, 9.362, 10.81, 11.381]
const duneFaces = [-0.027, 0.084, 0.475, 1, 0.936, 0.679, 0.481, -0.183]
function strandBank(a, n) {
  const out = [],
    rows = []
  function vertex(k, j) {
    const x = cutProfile[k],
      z = -5 + 2 * j,
      d = n * 10 + 5 - z
    const r = step(0, 74, d),
      wave = sin(j * PI * 0.2)
    const crest = n <= 8 ? 0.076 : [0.268, -0.881, 0.571, -0.413][n - 9]
    const base = -1.8 * r,
      shelf = 1.479 + wave * (crest + 0.193 * sin(k * 0.91 + j * 0.6 + n * 1.8))
    let h = mix(base, shelf * r, duneFaces[k])
    if (k === 7) h = -0.173
    if (k === 0) h = base - 0.08
    return [a * (x + 0.291 * wave * cos(k * 1.83 + j * 0.72 + n) * sin((PI * k) / 7)), h, z]
  }
  for (let j = 0; j <= 5; j++) rows.push(cutProfile.map((x, k) => vertex(k, j)))
  for (let j = 0; j < 5; j++)
    for (let k = 0; k < 7; k++) {
      const u = rows[j][k],
        v = rows[j][k + 1],
        w = rows[j + 1][k],
        q = rows[j + 1][k + 1]
      if (a === 1) quad(out, u, w, q, v)
      else quad(out, u, v, q, w)
    }
  return { face: mesh(out), rows }
}
const duneBanks = signs.map(a => Array.from({ length: 13 }, (_, n) => strandBank(a, n)))
// A rosette of folded succulent leaves, with wider older foliage outside.
const agave = (() => {
  const data = []
  for (let i = 0; i < 19; i++) {
    const q = i / 19,
      theta = i * 2.401,
      r = 0.149 + 0.572 * q
    const x = cos(theta),
      z = sin(theta),
      y = 0.956 - 0.592 * q + 0.077 * sin(i)
    const ankle = [0.053 * x, -0.049, 0.053 * z],
      tip = [r * x, y, r * z]
    const mid = [r * x * 0.415, y * 0.636, r * z * 0.415]
    for (const a of signs) {
      const b = [mid[0] - a * z * 0.102, mid[1] - 0.061, mid[2] + a * x * 0.102]
      const normal = [-0.63 * x - a * z * 0.514, 0.611 + 0.357 * q, -0.63 * z + a * x * 0.514]
      quad(data, ankle, b, tip, mid, normal)
    }
  }
  return mesh(data)
})()
function duneFlora(bank, a, i, dir, lush) {
  // Anchor each plant to a point along one of the actual mesh edges.
  const root = (k, j, t) => {
    const p = bank.rows[j][k],
      q = bank.rows[j + 1][k]
    return [mix(p[0], q[0], t), mix(p[1], q[1], t), dir * mix(p[2], q[2], t)]
  }
  if (lush) {
    const [x, y, z] = root(3, 1 + mod(i + a, 3), 0.19 + 0.592 * rnd())
    palm(x, y - 0.141, z, 6.291 + 3.617 * rnd(), -a * (0.253 + 0.917 * rnd()))
  }
  for (let k = 0; k < 5; k++) {
    const n = mod(i * 3 + a + k, 4)
    if (n % 3 === 0) {
      const [x, y, z] = root(1, k, 0.12 + 0.736 * rnd()),
        w = 0.612 + 0.831 * rnd()
      boulder(x, y - 0.097, z, w, 0.558 + 0.442 * rnd(), 1.231 + 0.713 * rnd(), k % 2 ? 0xcca578 : 0xba9262)
    }
    const [x, y, z] = root(n % 2 === 1 && lush ? 3 : 2, k, 0.18 + 0.622 * rnd())
    const r = 0.72 + 0.733 * rnd(),
      col = n === 2 ? 0x437151 : 0x5f824a
    const spacing = abs(M[11] + z)
    at(x, y - 0.067, z, 0, i + 0.769 * k, a * 0.463, () => draw(agave, 0, 0, 0, r, r, r, col, 3.52))
    if (n === 1 && spacing < 64) {
      const top = [x - 0.194 * a, y + 1.361 * r, z + 0.183]
      rod([x, y, z], top, 0.047, 0x6c812f, 0.771, 5, 3.55)
      for (let j = 0; j < 3; j++)
        draw(
          pebble,
          top[0] + 0.068 * sin(j * 3),
          top[1] - 0.129 * j,
          top[2],
          0.207,
          0.324,
          0.19,
          j ? 0xe47634 : 0xddad49,
          3.63
        )
    }
    if (lush || k === 1) {
      const [x, y, z] = root(4, k, rnd())
      const w = 1.498 + rnd()
      draw(agave, x, y - 0.086, z, w, w * 0.812, w, k % 2 ? 0x487437 : 0x547e36, 3.52)
      draw(shrub, x, y + 0.173, z, w * 1.36, w * 0.681, w * 1.191, k % 3 ? 0x71903f : 0x387143, 3.55)
    }
  }
}
// The timber crossings span the whole riding corridor. Their stairways
// turn along the dune crest before meeting the paths below.
function strandCrossing(i) {
  const deck = 4.71,
    wood = 0x825033
  box(0, deck - 0.193, 0, 16.674, 0.383, 2.248, wood, 3.02)
  for (let a of signs) {
    const z = a * 0.973
    box(0, deck - 0.389, z, 16.744, 0.323, 0.212, 0x623c28, 3.02)
    for (let b of signs) {
      for (let x of [5.631, 8.119]) cyl(b * x, 1.312, z, 0.27, 6.693, wood, 1, 10, 3.03)
      girder([b * 5.632, 3.02, z], [b * 3.99, deck - 0.289, z], 0.218, 0.199, 0x915d3d, 3.03)
    }
    const span = a > 0 ? 6.481 : 8.195
    for (let j = -6; j <= 6; j++) box((j * span) / 6, deck + 0.462, z, 0.091, 1.121, 0.098, wood, 3.02)
    for (let y of [0.413, 0.973]) box(0, deck + y, z, 2 * span + 0.102, 0.121, 0.134, y > 0.6 ? linen : wood, 3.02)
    const x = 7.338 * a
    box(8.195 * a, deck + 0.973, 0, 0.138, 0.132, 2.093, linen, 3.02)
    box(8.195 * a, deck + 0.443, 0.973, 0.103, 1.119, 0.097, wood, 3.02)
    for (let j = 0; j < 16; j++) box(x, deck - 0.266 - 0.2 * j, 1.232 + j * 0.236, 1.742, 0.134, 0.252, 0xb17b4a, 3.02)
    for (let b of signs) {
      const edge = x + 0.857 * b
      girder([edge, deck - 0.188, 1.046], [edge, 1.149, 4.868], 0.137, 0.253, wood, 3.02)
      girder([edge, deck + 0.973, 1.019], [edge, 2.471, 4.816], 0.118, 0.129, linen, 3.02)
      for (let j = 1; j <= 4; j++) cyl(edge, deck + 0.211 - 0.8 * j, 1.047 + j * 0.946, 0.098, 1.516, wood, 1, 7, 3.02)
    }
    at(a * 2.812, deck, 0.389, 0, -a * 0.384, 0, () => beachGuest(1 + mod(i + a, 6), resort[mod(i + 2 * a, 6)]))
  }
}
export function duneTrack(s, sec) {
  if (s - D < -16) return
  const { u, end } = sec,
    i = floor(u / 10),
    f = stageAt(s),
    start = s - f.from,
    finish = f.to - s
  const length = min(start, finish)
  const bridge = start % 190 === 135 && length > 88
  const save = M
  M = identity
  at(0, height(s) - branchHeight(s, sec) - trackY, D - s, 0, 0, 0, () => {
    strandWater(s, sec)
    wetShore()
    box(-13.275, -1.178, 0, 7.72, 2.321, 10, 0xe2bd87, 7.11)
    resortFront(s, sec, i, false)
    if (bridge) strandCrossing(i)
    if (i % 11 === 5) shoreSwimmers(s, i)
    for (let j = 0; j < 2; j++) {
      const a = signs[j]
      const lush = (i + 3 * j) % 5 !== 1
      const variant = bridge ? 8 : 9 + (lush ? mod(i + j, 3) : 3)
      const bank = duneBanks[j][length < 80 ? floor(length / 10) : variant],
        dir = start > finish ? -1 : 1
      draw(bank.face, 0, 0, 0, 1, 1, dir, 0xe2bd87, 7.11)
      if (!bridge && length > 19) duneFlora(bank, a, i, dir, lush && length > 35)
    }
  })
  M = save
}
