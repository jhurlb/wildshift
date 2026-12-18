'use strict'
import {
  PI,
  TAU,
  abs,
  at,
  beam,
  box,
  cos,
  cube,
  cyl,
  draw,
  fade,
  floor,
  gem,
  geomDetail,
  half,
  mesh,
  mix,
  pick,
  quad,
  rod,
  round,
  sin,
  step,
  tubeGeom
} from './render.js'
import { pebble } from './models.js'
import { fleck, sloop } from './worldModels.js'
import { LANE, coastBed, cream, fence, height, ink, mod, palm, signs, skyState } from './route.js'
import { carbon, limestone, vermilion } from './coast.js'
import { beachSkins, linen } from './strand.js'
import { fanTorso } from './districts.js'
import { alloy, graphite } from './crossings.js'
import { text3 } from './interface.js'
import { branchHeight, stageAt } from './stages.js'
// Every branch leaves the deck through an opening in its rail. Landings
// share the boardwalk's ten metre grid and the bay's fixed waterline.
export const fairStation = 175,
  breakwaterStation = 345,
  fairX = 22.16,
  fairYaw = -0.493
function pierAccess(sec, side) {
  if (sec.end < 42 || sec.u < 32) return false
  if (stageAt(sec.start + sec.u)) return (sec.u + (side < 0 ? 20 : 0)) % 40 === 15
  return side < 0
    ? sec.u % 80 === 55
    : sec.u === fairStation || sec.u === breakwaterStation || (sec.u > 441 && sec.end > 92 && sec.u % 180 === 135)
}
export function pierRail(x, y, z, w, axis, posts) {
  at(x, y, z, 0, axis, 0, () => {
    for (let j = 0; j <= posts; j++) box((j / posts - 0.5) * w, 0.635, 0, 0.133, 1.29, 0.144, 0x343b3c, 6.28)
    box(0, 1.208, 0, w, 0.107, 0.154, 0x986342, 3.03)
    box(0, 0.608, 0, w, 0.067, 0.086, 0x64615d, 6.29)
  })
}
// The outer brackets put the light above the walkway. At an entrance
// move the post to a jamb, keeping the entire ramp clear for guests.
function pierLamp(x, z, a, reach = 0) {
  const base = z + reach
  cyl(x, 2.348, base, 0.153, 4.798, ink, 0.75, 8, 6.29)
  cyl(x, 0.38, base, 0.306, 0.784, 0x3c484c, 0.73, 8, 6.28)
  beam([x, 4.07, base], [x - 0.803 * a, 4.833, z], 0.108, ink, cube, 0.118, 6.28)
  if (reach) box(x, 4.746, z + reach * 0.5, 0.143, 0.149, abs(reach) + 0.11, ink, 6.28)
  box(x - 0.377 * a, 4.823, z, 1.34, 0.203, 0.536, graphite, 6.29)
  box(x - 0.446 * a, 4.689, z, 1.116, 0.097, 0.423, 0xffcb87, 3.93)
}
function pierEdge(s, sec, a) {
  const opening = pierAccess(sec, a)
  if (opening) {
    for (const k of signs) {
      pierRail(a * 5.15, 0, k * 3.49, 3.011, half, 2)
      box(a * 5.15, 0.668, k * 1.989, 0.193, 1.364, 0.215, 0xba934d, 6.5)
    }
  } else fence(s, a, true)
  const post = opening ? 2.243 : 0
  box(a * 5.275, -0.186, post, 0.71, 0.43, 0.63, 0x744332, 3.04)
  pierLamp(a * 5.408, 0, a, post)
}
export function pierSurface(s, sec) {
  // The shaded subdeck picks up the average plank colour as the boards
  // fade. Give both the same haze to avoid a dark strip at the join.
  const distant = speed > 103 && s - D > 21
  const deck = distant ? fade(0x563a30, 0xa47755, occlusion * (0.36 + 0.64 * skyState.day)) : 0x563a30
  coastBed(s, cube, 0, -0.394, 10.519, 0.747, 10, deck, 3.04)
  if (occlusion === 1) return
  const near = step(33, 14, abs(M[11]) / (0.55 + 0.45 * geomDetail))
  const rise = branchHeight(s, sec)
  pierGantry(s, sec)
  if (sec.u === 25) pierEntry()
  const before = laneSubject
  if (distant) laneSubject = -2
  for (let i = 0; i < 14; i++) {
    const z = ((i - 6.5) * 10) / 14
    box(0, -0.192, z, 10.53, 0.384, 0.702, pick([0x9b7155, 0x996e4d, 0xb8855d]), 3.03)
    if (near) for (const a of signs) cyl(a * 4.01, 0.012, z, 0.058 * near, 0.028, 0x622d20, 1, 7, 3.14)
  }
  laneSubject = before
  box(0, -0.861, 0, 10.641, 0.41, 0.652, 0x573831, 3.04)
  for (const a of signs) {
    pierPile(a * 4.635, rise, 0.77)
    box(a * 5.141, -0.519, 0, 0.263, 0.568, 10, 0x784a30, 3.04)
    beam([a * 4.63, -2.681 - rise, (1.964 + rise) * M[9]], [a * 2.09, -0.955, 0], 0.206, 0x4e403d, cube, 0.257, 3.04)
    pierEdge(s, sec, a)
    box(a * 4.53, 0.015, 0, 0.11, 0.036, 10, cream)
    for (let i = 0; i < 4; i++) box(a * LANE * 0.5, 0.017, i * 2.5 - 3.75, 0.095, 0.038, 1.44, cream)
  }
}
// Compensate for the curved detour's pitch so piles stand upright and
// extend below still water even on the raised part of the gallery.
function pierPile(x, rise, w = 0.536) {
  const len = 3.51 + rise
  beam([x, -0.684, 0], [x, -0.684 - len, M[9] * len], w, 0x533d32, tubeGeom(8), w, 3.01, 0.967)
  cyl(x, -1.083, 0, w + 0.05, 0.192, graphite, 1, 8, 6.28)
}
function pierWing(a, width, rise) {
  const x = a * (5.265 + width * 0.5)
  box(x, -0.269, 0, width, 0.52, 10, 0xb5875c, 3.03)
  box(x, -0.688, 0, width, 0.334, 0.498, 0x574132, 3.04)
  for (let j = 0; j < width / 5.7; j++) pierPile(a * (4.861 + width - 4.893 * j), rise)
  box(a * (5.208 + width), -0.481, 0, 0.223, 0.723, 10, 0x705138, 3.04)
  pierRail(a * (5.074 + width), -0.008, 0, 10, half, 4)
}
// A transverse deck supported by rows of joists. The centre opening
// lines up with the gap cut into the skating lane's rail.
function pierLanding(x1, width) {
  const x0 = 5.265,
    w = x1 - x0,
    x = (x0 + x1) * 0.5,
    n = Math.ceil(w / 4.65),
    pairs = Math.ceil(width / 5.4)
  const wood = 0x6b4736
  box(x, -0.268, 0, w, 0.528, width, 0xa37a54, 3.03)
  for (let i = 0; i <= n; i++) {
    const u = mix(x0 + 0.38, x1 - 0.38, i / n)
    box(u, -0.603, 0, 0.443, 0.341, width + 0.041, wood, 3.04)
    for (let j = 0; j <= pairs; j++) {
      const z = (j / pairs - 0.5) * (width - 0.561)
      cyl(u, -2.82, z, 0.472, 4.32, 0x533d32, 0.963, 8, 3.01)
      if (j === 0 || j === pairs) {
        cyl(u, -1.08, z, 0.504, 0.201, 0x403b38, 1, 8, 6.28)
        if (i < n) beam([u, -2.535, z], [u + 2.172, -0.538, z], 0.219, wood, cube, 0.242, 3.04)
      }
    }
  }
  for (const k of signs) {
    const v = k * width * 0.5
    box(x, -0.334, v, w + 0.031, 0.482, 0.176, wood, 3.04)
    pierRail(x, 0, v, w, 0, n * 2)
  }
  pierRail(x1, -0.004, 0, width, half, Math.ceil(width / 2.4))
}
const pierCoats = [0xc95324, 0xe8ddc7, 0xb78955, 0x11615c, 0xb73e53, 0x334869, 0x8370a4, 0x317490]
// The small bystanders share articulated limbs and a coat, with a fixed
// ground plane. Some point to the wheel or take photos; none enter a lane.
export function sightseer(x, y, z, yaw, id, wave = 0) {
  const stepBack = abs(M[11] + M[8] * x + M[10] * z) / (0.636 + 0.364 * geomDetail)
  if (stepBack > 95) return
  const old = occlusion,
    k = step(95, 64, stepBack)
  occlusion = 1 - (1 - old) * k
  const body = pierCoats[mod(id, 8)],
    skin = beachSkins[mod(id, 6)],
    legs = id % 4 ? 0x354351 : 0x66453a
  const d = step(56, 22, stepBack),
    phase = time * 1.537 + id * 5.166
  const height = 0.948 + 0.068 * sin(id * 34.107)
  const photo = id % 7 === 0
  at(
    x,
    y,
    z,
    0,
    yaw,
    0,
    () => {
      const tilt = 0.027 * sin(phase)
      draw(fanTorso, 0, 0.848, 0, 1.03, 1.062, 1.04, body, 3.63)
      draw(fleck, 0, 1.589, 0.007, 0.29, 0.36, 0.297, skin, 3.575)
      draw(fleck, 0, 1.697, -0.015, 0.315, 0.19, 0.323, id % 2 ? 0x2c2426 : 0x503b31)
      for (const a of signs) {
        const u = wave * (a > 0 ? 0.81 + 0.175 * sin(phase * 2) : 0.09)
        const shoulder = [a * 0.194, 1.353, 0],
          elbow = [a * (0.275 + 0.116 * u), 1.095 + 0.36 * u + (photo ? 0.134 : 0), 0.092 + 0.177 * u]
        const hand = photo ? [a * 0.082, 1.478, 0.356] : [a * (0.316 + 0.171 * u), 0.854 + 0.971 * u, 0.13 + 0.059 * u]
        rod([a * 0.11, 0.92, 0], [a * 0.164, 0.024 + 0.064 * d, a * 0.097 + tilt], 0.182, legs, 0.682, 6, 3.61)
        rod(shoulder, elbow, 0.143, body, 0.791, 6, 3.63)
        rod(elbow, hand, 0.108, skin, 0.72, 6)
        if (d) {
          draw(fleck, ...hand, 0.111 * d, 0.154 * d, 0.103 * d, skin)
          round(a * 0.165, 0.063 * d, a * 0.097 + 0.045 + tilt, 0.152, 0.129 * d, 0.286, 0.049, 0x342e30, 4.12)
          draw(gem, a * 0.062, 1.609, 0.137, 0.022 * d, 0.024 * d, 0.033 * d, ink)
        }
      }
      if (photo) box(0, 1.527, 0.357, 0.164, 0.196, 0.042, ink, 4.21)
    },
    height
  )
  occlusion = old
}
function fairKiosk(x, z, color, title) {
  at(x, 0, z, 0, -0.28, 0, () => {
    box(0, 0.571, 0, 3.626, 1.151, 2.447, color, 3.04)
    box(0, 1.153, 0.007, 3.831, 0.126, 2.693, limestone, 3.03)
    for (const a of signs) for (const b of signs) box(a * 1.682, 1.91, b * 1.084, 0.136, 1.884, 0.143, 0x653829, 3.01)
    box(0, 1.926, -1.119, 3.37, 1.662, 0.171, 0x43352c, 3.01)
    box(0, 2.767, 0, 4.056, 0.256, 2.982, cream, 3.03)
    for (let i = -4; i <= 4; i++) {
      const c = i % 2 ? color : linen
      at(i * 0.453, 2.58, 1.061, 0.227, 0, 0, () => box(0, 0, 0, 0.453, 0.112, 2.403, c, 3.62))
      draw(fleck, i * 0.453, 2.243, 2.227, 0.454, 0.257, 0.166, c, 3.62)
    }
    round(0, 3.167, 0.651, 2.979, 0.713, 0.239, 0.072, 0x203637, 3.01)
    box(0, 3.479, 0.773, 2.716, 0.034, 0.032, 0xc58353, 3.93)
    const sign = step(74, 44, abs(M[11]))
    if (sign) at(0, 3.176, 0.821, 0, 0, 0, () => text3(title, 0, 0, 0, 0.365, 0xffdf9e, 0, 0, 3.93), 1, sign, 1)
    for (const a of signs) {
      box(a * 1.506, 1.901, 1.198, 0.069, 1.41, 0.056, 0xffd79c, 3.94)
      for (let i = 0; i < 3; i++) cyl(a * (0.519 + 0.315 * i), 1.354, 1.11, 0.163, 0.284, 0x9f6244, 0.849, 6, 4.13)
    }
    // Seller inside the window, with counter hiding the lower body.
    draw(fanTorso, 0, 1.064, 0.56, 1.047, 1, 1.061, 0x284950, 3.63)
    draw(fleck, 0, 1.799, 0.614, 0.314, 0.362, 0.334, 0xad6241, 3.575)
    draw(fleck, 0, 1.915, 0.664, 0.382, 0.184, 0.457, color, 3.62)
  })
}
function wheelCab(c, k = 1) {
  round(0, -0.482, 0, 1.941, 0.663, 1.464, 0.178, c, 4.01)
  round(0, 0.031, 0, 1.811, 0.832, 1.326, 0.125, 0x28485d, 3.84)
  round(0, 0.524, 0, 1.939, 0.218, 1.476, 0.091, linen)
  for (const a of signs) {
    box(0, 0.784, a * 0.538, 0.088, 0.401, 0.078, graphite, 6.52)
    if (k) {
      box(a * 0.39, 0.097, 0, 0.059 * k, 0.84, 1.364, graphite)
      box(0, -0.348, a * 0.733, 1.48, 0.079 * k, 0.029, 0xffdf92, 3.93)
    }
  }
}
function wheel() {
  at(fairX, 13.373, 0, 0, fairYaw, 0, () => {
    const k = step(76, 39, abs(M[11]))
    box(0, -13.187, 0, 16, 0.376, 5.967, 0x794036, 3.04)
    for (const a of signs)
      for (const b of signs) {
        const foot = [a * 6, -13.061, b * 2.36],
          hub = [0, 0, b * 1.534]
        beam(foot, hub, 0.581, 0xbc4728, cube, 0.452, 6.29)
        box(a * 6, -12.893, b * 2.36, 0.931, 0.486, 0.878, alloy, 6.28)
        rod([a * 6, -12.741, b * 2.611], [0, 0, b * 1.786], 0.091, 0xffc66b, 1, 6, 3.93)
      }
    rod([0, 0, -2.125], [0, 0, 2.125], 1.977, vermilion, 1, 18, 6.29)
    for (const a of signs) {
      rod([0, 0, a * 2.107], [0, 0, a * 2.258], 1.783, 0xffcd7d, 1, 18, 3.93)
      rod([0, 0, a * 2.261], [0, 0, a * 2.314], 1.39, 0x145a58, 1, 18, 6.29)
    }
    const angle = time * 0.116
    at(0, 0, 0, 0, 0, angle, () => {
      for (let i = 0; i < 16; i++) {
        const p = (j, a, r = 11) => [r * sin((j * TAU) / 16), r * cos((j * TAU) / 16), a]
        const c = [0x176a68, 0xb7364a, 0xeeb659, 0x295476][i % 4]
        for (const a of signs) {
          beam(p(i, a), p(i + 1, a), 0.18, 0xf3ae42, cube, 0.182, 3.93)
          beam(p(i, a, 10.28), p(i + 1, a, 10.28), 0.106, limestone, cube, 0.123, 6.28)
          beam([0, 0, a], p(i, a), 0.118, 0xd6d4b1, cube, 0.129, 6.29)
          beam(p(i, a), p(i + 1, a, 10.28), 0.078, 0x3d686b, cube, 0.086, 6.29)
          draw(fleck, ...p(i, a), 0.427, 0.427, 0.359, i % 3 ? 0xffce76 : 0x83eee2, 3.93)
        }
        rod(p(i, -1.098), p(i, 1.098), 0.159, alloy, 1, 7, 6.28)
        at(...p(i, 0), 0, 0, -angle + 0.028 * sin(2 * time + 0.71 * i), () =>
          at(0, -0.912, 0, 0, 0, 0, () => wheelCab(c, k))
        )
      }
    })
  })
}
export function fairground(s, sec) {
  pierLanding(36.8, 24)
  wheel()
  // Three risers from the ticket queue to the boarding deck.
  at(fairX, 0, 0, 0, fairYaw, 0, () => {
    for (let i = 0; i < 3; i++) {
      box(0, 0.062 * (i + 1), 4.421 - i * 0.573, 5.943, 0.124 * (i + 1), 0.581, 0xbd9361, 3.03)
      box(0, 0.124 * (i + 1) - 0.051, 4.718 - i * 0.573, 5.871, 0.042, 0.036, 0xd59041, 3.93)
    }
    for (const a of signs) {
      pierRail(5.392 * a, 0.378, 2.812, 4.146, 0, 3)
      for (let j = 0; j < 4; j++)
        sightseer(a * (0.45 + 0.89 * j), 0.376, 1.793, PI + 0.47 * sin(j), s + 5 * j + 17 * a, 0.36)
    }
  })
  fairKiosk(10.84, -6.49, 0x19726c, 'TICKETS')
  for (let j = 0; j < 7; j++)
    sightseer(10.43 + 0.137 * j + 0.611 * (j % 2), 0, -2.993 + j * 0.916, Math.PI - 0.323, s + j * 5, 0.21)
  for (const x of [7.89, 19.28, 33.92]) for (const a of signs) pierLamp(x, a * 10.47, x > 19 ? 1 : -1)
  for (let i = 0; i < 3; i++) sightseer(7.2 + 0.379 * i, 0, 1.14 + i * 0.963, -0.584, s + i * 9, 0.81)
  for (const a of signs)
    for (let i = 0; i < 4; i++) sightseer(13.262 + i * 3.091, 0, a * 9.58, PI * (a < 0), s + i + a, 0.23)
}
// Three shopfront types alternate with open viewing terraces. The side
// facing along the pier carries the projecting sign or a glazed corner.
const pierPaint = [0x9e3848, 0x2b655e, 0x255470, 0xb45f39, 0x445567]
const pierTrim = [0xe87f62, 0x63c6be, 0xe4aa5b, 0xff9264, 0x72afbd]
function pierShop(n, corner) {
  const style = mod(n, 5),
    c = pierPaint[style],
    trim = pierTrim[style]
  const tall = style % 2 === 0,
    h = (tall ? 7.293 : 4.873) + 0.369 * sin(n)
  const brick = 0x975838
  const near = step(86, 51, abs(M[11]) / (0.531 + 0.469 * geomDetail))
  at(-10.221, 0, 0, 0, half, 0, () => {
    box(0, h * 0.5 - 0.031, -2.601, 9.95, h, 5.37, c, 6.18)
    box(0, h, -2.595, 9.988, 0.279, 5.719, limestone, 6.09)
    box(0, h + 0.201, -2.556, 9.632, 0.168, 5.414, graphite, 6.21)
    box(0, h - 0.426, 0.178, 9.866, 0.117, 0.296, 0xd6a77e, 6.18)
    box(0, h - 0.611, 0.25, 9.884, 0.092, 0.093, trim, 3.94)
    box(0, 1.809, 0.137, 8.776, 2.421, 0.186, 0x193845, 3.84)
    box(0, 0.549, 0.266, 9.435, 0.186, 0.429, cream, 6.12)
    for (let i = -2; i <= 2; i++) {
      const x = 1.788 * i
      box(x + 0.898, 1.822, 0.283, 0.093, 2.454, 0.127, 0xccac80, 6.29)
      box(x, 2.637, 0.258, 1.611, 0.598, 0.121, mod(i + n, 4) ? 0x9c5835 : 0xd18442, 3.94)
      const lit = mod(i + n, 3) === 0
      if (tall) {
        box(x, 5.421, 0.179, 1.272, 1.634, 0.184, lit ? 0xb97b43 : 0x254054, lit ? 3.93 : 3.87)
        box(x, 4.52, 0.253, 1.512, 0.143, 0.468, limestone, 6.09)
        if (lit) {
          box(x, 5.43, 0.286, 0.081, 1.683, 0.059, carbon, 6.2)
          box(x, 5.655, 0.291, 1.318, 0.096, 0.083, carbon, 6.2)
        }
      }
      if (i && near) {
        box(x + 0.39, 1.718, 0.263, 0.072 * near, 1.872, 0.109, 0xb99260, 6.28)
        box(x, 1.183, 0.267, 1.817, 0.132 * near, 0.133, 0x784636, 3.04)
        for (let j = 0; j < 3; j++)
          box(
            x - 0.532 + 0.303 * j,
            1.417,
            0.247,
            0.204,
            0.353 * near,
            0.063,
            j === style ? cream : j % 2 ? 0x656152 : brick,
            6.18
          )
      }
    }
    box(0, 1.448, 0.316, 1.457, 2.929, 0.216, 0x24272a, 6.29)
    box(0, 1.564, 0.437, 1.243, 2.422, 0.058, 0x773e26, 3.87)
    if (near) box(-0.504, 1.016, 0.516, 0.062, 0.558 * near, 0.118, 0xffb256, 6.51)
    // Ribbed canopy with an unbroken strip lighting its front edge.
    if (style === 1 || style === 4) {
      at(0, 3.415, 1.152, 0.203, 0, 0, () => {
        for (let i = -5; i <= 5; i++) box(i * 0.839, 0, 0, 0.839, 0.184, 2.281, i % 2 ? cream : c, 3.64)
      })
      box(0, 3.077, 2.176, 9.234, 0.225, 0.112, cream, 3.62)
    } else {
      box(0, 3.368, 1.283, 9.861, 0.339, 2.583, 0x29434a, 6.28)
      for (const a of signs) box(0, 3.367 + 0.118 * a, 2.591, 9.88, 0.059, 0.063, trim, 3.93)
      for (const a of signs) beam([a * 4.215, 4.772, 0.123], [a * 4.215, 3.529, 2.357], 0.071, ink)
    }
    for (const a of signs) box(a * 4.632, h * 0.5, 0.214, 0.422, h, 0.356, limestone, 6.14)
    if (corner) {
      for (let i = 0; i < 2; i++) {
        const z = -1.328 - i * 1.942
        box(-4.989, 1.882, z, 0.102, 2.238, 1.667, i ? 0x1d3846 : 0x874828, i ? 3.87 : 3.93)
        box(-5.056, 1.872, z, 0.102, 2.287, 0.083, ink, 6.29)
        box(-5.079, 2.239, z, 0.124, 0.096, 1.732, ink, 6.29)
        box(-5.11, 0.765, z, 0.448, 0.173, 1.899, cream, 6.09)
        if (tall) box(-4.989, 5.421, z, 0.102, 1.663, 1.346, 0x263c46, 3.87)
      }
      box(-5.381, 3.372, -2.046, 0.868, 0.218, 4.857, brick, 6.18)
      box(-5.423, 3.244, -2.046, 0.875, 0.069, 4.89, cream, 6.08)
      box(-5.032, h * 0.5, -4.682, 0.349, h, 0.45, limestone, 6.08)
    }
    if (tall) {
      for (let i = 0; i < 3; i++) box(-4.003 + 0.462 * i, h + 0.071 - 0.458 * i, 0.297, 0.284, 2.53, 0.584, trim, 3.93)
    }
    if (corner || style === 3)
      at(-3.281, h - 0.763, 1.764, 0, -half, 0, () => {
        const label = ['PIES', 'TIDE', 'REEL', 'SKATE', 'PIER'][style]
        for (const d of signs) box(-0.016, 0.348 * d, 0, 3.498, 0.113, 0.141, ink, 6.29)
        round(0.12, 0, 0.031, 3.259, 1.066, 0.244, 0.171, 0x243d42, 6.18)
        for (const d of signs) box(0.115, 0.441 * d, 0.171, 2.849, 0.052, 0.069, trim, 3.93)
        if (near) at(0.154, 0, 0.209, 0, 0, 0, () => text3(label, 0, 0, 0, 0.453, 0xf1c174, 0, 0, 3.93), 1, near, 1)
      })
  })
}
function palmBed(s, x, z, dir) {
  const h = 6.859 + 1.129 * sin(s)
  box(x, 0.328, z, 2.058, 0.722, 2.557, 0x534b48, 6.06)
  box(x, 0.69, z, 2.196, 0.191, 2.659, limestone, 6.08)
  box(x, 0.797, z, 1.929, 0.1, 2.416, 0x473937, 3.04)
  palm(x, 0.803, z, h, dir)
  for (let i = -1; i <= 1; i++)
    draw(pebble, x + 0.377, 0.88, z + 0.654 * i, 1.282, 0.831, 1.116, i ? 0x526239 : 0x47704e, 3.51)
}
function pierBench(x, z, yaw) {
  at(x, 0, z, 0, yaw, 0, () => {
    for (const a of signs) {
      box(a * 0.818, 0.247, 0, 0.116, 0.516, 0.404, graphite, 6.29)
      beam([a * 0.818, 0.342, -0.162], [a * 0.818, 0.937, -0.318], 0.094, graphite)
    }
    box(0, 0.507, 0, 2.239, 0.104, 0.54, 0xaa6745, 3.04)
    box(0, 0.79, -0.252, 2.238, 0.264, 0.089, 0xa26646, 3.04)
  })
}
const pierRow = [0, 1, 2, 2, 2, 1, 0, 3, 2, 3, 2, 1, 1, 0, 3, 0, 0, 1, 1, 2, 2, 1, 3, 1, 0, 2, 2, 0, 1, 1, 0, 1]
function pierMarket(s, sec) {
  const k = floor(sec.u / 10),
    j = mod(k, pierRow.length),
    type = pierRow[j]
  pierWing(-1, 11.08, 0)
  if (!k) pierRail(-10.87, 0, 4.89, 10.948, 0, 5)
  const f = line?.forks.get(sec.start)
  const end = f?.choice === 1 && (s === f.from - 5 || s === f.to + 5)
  if (end) pierRail(-13.504, 0, s < f.from ? -4.91 : 4.91, 5.407, 0, 3)
  if (type === 0) {
    palmBed(s, -9.015, 1.56, -1)
    pierBench(-8.933, -1.823, half)
    if (j % 2 === 0) sightseer(-6.576, 0, 3.341, 0.706, s + 9, 0.67)
  } else if (type === 1) {
    if (j % 2 === 0) {
      at(-10.68, 0, 0, 0, half, 0, () => fairKiosk(0, 0, pierPaint[mod(k, 5)], j % 4 ? 'ICE' : 'PIES'))
      for (let i = 0; i < 2; i++) sightseer(-7.513 + i * 0.78, 0, -0.92 + i * 1.096, -half, s + i, 0.17)
    } else {
      pierBench(-7.883, 1.141, half)
      for (let i = 0; i < 3; i++)
        sightseer(-6.384 - 0.603 * (i % 2), 0, -3.477 + i * 1.014, 1.131 + i * 0.47, s + 21 * i, 0.25)
    }
  } else {
    pierShop(k, pierRow[mod(j - 1, pierRow.length)] < 2 && !end)
    if (type === 3) {
      for (let i = 0; i < 2; i++) sightseer(-6.638 - 0.369 * i, 0, 2.876 - i * 0.991, 0.646, s + 21 * i, 0.91)
    }
  }
}
// A viewing end with paired binoculars bolted through the deck, looking
// out over the water. The larger breakwater also has a staffed kiosk.
function pierJetty(s, sec) {
  const big = sec.u === breakwaterStation,
    x = big ? 21.679 : 14.779 + 1.564 * sin(s)
  pierLanding(x, big ? 13.654 : 7.901)
  if (big) pierShade(7.704, 17.86, 5.332, 5.867, 2.077, 0xf2d1a2)
  else if (floor(sec.u / 180) % 2 === 0) pierShade(6.813, x - 2.474, 3.481, 3.53, 1.117, 0xbb5232)
  const v = x - 1.396
  cyl(v, 0.143, 0, 0.654, 0.311, graphite, 0.745, 8, 6.28)
  cyl(v, 0.798, 0, 0.142, 1.397, alloy, 1, 8, 6.52)
  for (const a of signs) {
    rod([v - 0.27, 1.453, a * 0.141], [v + 0.361, 1.527, a * 0.141], 0.219, 0x32635e, 1.36, 8, 6.29)
    rod([v + 0.362, 1.527, a * 0.141], [v + 0.411, 1.531, a * 0.141], 0.238, carbon, 1, 8, 3.87)
  }
  box(v - 0.04, 1.452, 0, 0.289, 0.217, 0.366, graphite, 6.29)
  pierLamp(x - 0.836, -(big ? 5.462 : 3.11), 1)
  if (big) at(14.212, 0, -3.732, 0, 0.273, 0, () => fairKiosk(0, 0, 0xa03431, 'ICE'))
  pierBench(big ? 12.369 : 8.759, big ? 5.171 : 2.832, PI)
  sightseer(v - 0.771, 0, 0, half, s + 2, 0.1)
  for (let j = 0; j < (big ? 4 : 2); j++) sightseer(6.864 + 0.821 * j, 0, -1.792 + j * 0.59, -1.859, s + j + 23, 0.667)
}
export function promenadePier(s, sec) {
  pierMarket(s, sec)
  if (sec.u !== fairStation && pierAccess(sec, 1)) pierJetty(s, sec)
  if (sec.u % 90 === 75 && sec.end > 48 && abs(sec.u - fairStation) > 44 && abs(sec.u - breakwaterStation) > 26) {
    const x = 16.912 + 2.916 * sin(s)
    at(
      x,
      -2.552 + 0.098 * sin(time + x),
      0,
      0.024 * sin(time + x),
      0.824 * sin(s),
      0.058 * cos(time * 0.738 + s),
      sloop,
      1.48
    )
  }
}
// The Arcade climbs away from the water. Side canopies have a shaded
// interior and open skylights, preserving the view of the sea between bays.
export function pierArcade(s, sec, a) {
  const k = floor(sec.u / 10),
    x = a * 6.2,
    rise = branchHeight(s, sec)
  const post = 0x25464a,
    lime = 0xefd79a,
    offset = pierAccess(sec, a) ? 2.247 : 0
  const f = stageAt(s)
  if (f && a < 0 && s === f.from + 5) {
    for (const b of signs) box(b * 2.512, 6.77, 0, 0.086, 0.621, 0.102, post, 6.29)
    round(0, 6.437, 0, 5.768, 1.057, 0.192, 0.128, 0x163c3f, 6.18)
    text3('ARCADE', 0, 6.432, 0.133, 0.683, 0xffcf82, 0, 0, 3.93, 0.162)
  }
  if (f && a > 0 && (s === f.from + 5 || s === f.to - 5))
    pierRail(8.095, 0, s === f.from + 5 ? 4.897 : -4.897, 5.586, 0, 3)
  pierWing(a, 5.657, rise)
  box(a * 10.496, 2.549, 0, 0.297, 5.252, 0.343, post, 6.29)
  box(x, 3.012, offset, 0.339, 6.129, 0.393, post, 6.29)
  box(x, 0.492, offset, 0.534, 0.988, 0.558, 0x397e78, 6.29)
  beam([x, 4.568, offset], [a * 3.876, 6.785, 0], 0.23, post, cube, 0.211, 6.29)
  beam([x, 4.946, offset], [a * 10.671, 5.241, 0], 0.338, post, cube, 0.316, 6.29)
  beam([x, 6.069, 0], [a * 3.854, 6.914, 0], 0.254, cream)
  beam([a * 3.854, 6.914, 0], [0, 7.268, 0], 0.242, cream)
  box(x, 5.881, 0, 0.297, 0.261, 10, post, 6.29)
  box(a * 8.327, 5.174, 0, 4.787, 0.244, 10, 0x2c726c, 6.17)
  box(a * 6.137, 5.27, 0, 0.442, 0.369, 10, 0xa3402f, 6.17)
  box(a * 6.084, 5.142, 0, 0.395, 0.107, 9.17, lime, 3.93)
  if (k % 3 !== 0) {
    beam([a * 3.834, 6.768, 0.111], [0, 7.123, 0.111], 0.067, k % 3 === 2 ? 0x6bd2cd : 0xf99455, cube, 0.073, 3.93)
  }
  if (mod(k + (a > 0 ? 1 : 0), 3) === 0)
    at(a * 8.779, 0, -0.361, 0, -a * half + 0.28, 0, () => {
      fairKiosk(0, 0, pierPaint[mod(k, 5)], a < 0 ? 'ICE' : 'PIES')
    })
  else if (k % 2) {
    pierBench(a * 9.211, 1.33, -a * half)
    for (let j = 0; j < 2; j++)
      sightseer(a * (7.221 + 0.462 * j), 0, -1.683 - 1.021 * j, -a * 1.18, s + j + 3 * a, 0.78)
  }
}
// Kinetic fans on the three gate gantries. Their illuminated ribs unfold
// in sequence from the two shoulders, clear of all three lanes.
function pierGantry(s, sec) {
  const f = line?.forks.get(sec.start)
  if (!f) return
  const gate = f.event.some(t => floor(t.s / 10) === floor(s / 10))
  if (!gate) return
  for (const a of signs) {
    const x = a * 5.407
    if (pierAccess(sec, a)) beam([x, 4.715, 2.243], [x, 6.982, 0], 0.179, graphite, cube, 0.188, 6.28)
    box(x, 5.941, 0, 0.171, 2.196, 0.191, graphite, 6.28)
    beam([x, 5.5, 0], [a * 3.883, 6.964, 0], 0.127, ink)
    box(x * 0.5, 6.994, 0, abs(x), 0.256, 0.267, graphite, 6.29)
    box(x, 7.321, 0, 0.687, 1.31, 0.346, 0x265b63, 6.18)
    box(x, 7.327, 0.194, 0.507, 0.831, 0.047, 0xffac5e, 3.93)
  }
}
export function lightShow(sec, f) {
  for (let i = 0; i < f.event.length; i++) {
    const target = f.event[i].s,
      s = floor(target / 10) * 10 + 5,
      z = D - s
    if (z > 10 || z < -148) continue
    const v = f.fx * step(-148, -107, z),
      phase = time * 4.31 - 1.98 * i
    occlusion = 1 - v
    at(0, height(s) - trackY, z, 0, 0, 0, () => {
      for (const a of signs) {
        const c = fade(0x27acbe, 0xd5412b, 0.5 + 0.5 * sin(phase + a * 0.61))
        for (let j = 0; j < 9; j++) {
          const q = (j - 4) * (0.231 + 0.084 * cos(phase * 0.37)) + 0.211 * sin(phase * 0.53),
            r = 2.824 + 0.923 * sin(phase + 0.742 * j)
          const col = j % 2 ? c : 0xe5913a
          beam([a * 5.4, 7.41, 0], [a * (5.4 + r * sin(q)), 7.41 + r * cos(q), 0], 0.119, col, cube, 0.112, 3.93)
        }
        box(a * 2.616, 6.982, 0.154, 4.673, 0.126, 0.053, c, 3.93)
      }
    })
  }
}
// Cast sunrise marquee at the only landward entrance. The radius of the
// disc clears the sign face and all of the lettering is solid geometry.
function pierEntry() {
  at(0, 0, 3.544, 0, 0, 0, () => {
    const enamel = 0x1e4246,
      brass = 0xc58542
    for (const a of signs) {
      const x = 5.371 * a
      box(x, 3.415, 0, 0.419, 6.961, 0.505, enamel, 6.18)
      box(x, 0.614, 0, 0.654, 1.34, 0.762, 0x36393b, 6.29)
      box(x, 3.68, 0.274, 0.109, 4.792, 0.072, brass, 6.51)
      beam([x, 4.421, 0], [a * 3.751, 6.016, 0], 0.256, brass, cube, 0.273, 6.51)
      box(x, 6.419, 0, 0.859, 2.739, 0.637, enamel, 6.18)
      for (let i = 0; i < 3; i++) {
        box(x, 7.176 + 0.199 * i, 0, 0.973 + 0.274 * i, 0.11, 0.737, brass, 6.51)
        box(a * 4.932, 6.026 + 0.371 * i, 0.384, 1.261, 0.114, 0.119, 0xe88d43, 3.93)
      }
    }
    rod([0, 6.951, -0.23], [0, 6.951, 0.129], 2.757, enamel, 1, 28, 6.18)
    rod([0, 6.951, 0.113], [0, 6.951, 0.173], 1.586, 0xd46426, 1, 28, 3.93)
    for (let i = -5; i <= 5; i++) {
      const q = 0.234 * i
      beam(
        [sin(q) * 0.856, 6.95 + cos(q) * 0.856, 0.132],
        [sin(q) * 1.263, 6.95 + cos(q) * 1.263, 0.132],
        0.073,
        0xf39e40,
        cube,
        0.07,
        3.93
      )
    }
    box(0, 6.34, 0, 10.563, 1.552, 0.606, enamel, 6.18)
    for (const a of signs) box(0, 6.339 + 0.761 * a, 0.228, 10.216, 0.094, 0.212, brass, 6.51)
    text3('SUNSET PIER', 0, 6.343, 0.364, 0.839, 0xf7d7a1, 0, 0, 3.93, 0.068)
  })
}
// A tensioned saddle of canvas, pulled up at two opposing corners.
// Vertices on both skins and the edge binding share a single profile.
function sunSailMesh() {
  const data = [],
    n = 9
  const p = (u, v, t) => {
    const x = (2 * u) / n - 1,
      z = (2 * v) / n - 1
    return [x * (0.88 + 0.12 * z * z), x * z - 0.067 * (2 - x * x - z * z) + t * 0.011, z * (0.88 + 0.12 * x * x)]
  }
  for (let u = 0; u < n; u++)
    for (let v = 0; v < n; v++) {
      const a = p(u, v, 1),
        b = p(u, v + 1, 1),
        c = p(u + 1, v + 1, 1),
        d = p(u + 1, v, 1)
      const e = p(u, v, -1),
        f = p(u, v + 1, -1),
        g = p(u + 1, v + 1, -1),
        h = p(u + 1, v, -1)
      quad(data, a, b, c, d)
      quad(data, e, h, g, f)
      if (!u) quad(data, a, e, f, b)
      if (u === n - 1) quad(data, d, c, g, h)
      if (!v) quad(data, a, d, h, e)
      if (v === n - 1) quad(data, b, f, g, c)
    }
  return mesh(data)
}
export const sunSail = sunSailMesh()
function pierShade(x0, x1, z, h, r, c) {
  const x = (x0 + x1) * 0.5,
    w = (x1 - x0) * 0.5
  draw(sunSail, x, h, 0, w, r, z, c, 3.62)
  for (const a of signs)
    for (const b of signs) {
      const y = h + r * a * b
      cyl(x + a * w, y * 0.5, b * z, 0.196, y + 0.163, 0x304549, 0.751, 8, 6.29)
      cyl(x + a * w, y - 0.087, b * z, 0.214, 0.197, 0xbc8843, 1, 8, 6.5)
    }
}
