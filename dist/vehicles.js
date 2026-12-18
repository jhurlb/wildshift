'use strict'
import { PI, TAU, abs, at, ball, box, cos, cyl, draw, geomDetail, half, max, rod, round, sin, step } from './render.js'
import { crown, loft } from './models.js'
import { fleck, hull, hullMesh } from './worldModels.js'
import { cream, ice, ink, mod, orange, signs, skyState, yellow } from './route.js'
import { nozzleTrace } from './dynamics.js'
import { jointFrame } from './attachments.js'
import { mixPoint, mount } from './motion.js'
import { navy, red } from './rider.js'
import { carbon } from './coast.js'
import { beachSkins, guestHead, linen, shirt } from './strand.js'
import { fleetMark } from './highStreet.js'
import { alloy, graphite, oxide } from './crossings.js'
import { lampMist, liveries } from './traffic.js'
import { inletRing } from './inlet.js'
export function tire(x, y, z, r, w, trim, travel, bare = false) {
  const a = Math.sign(x)
  const disk = (dx, radius, depth, c, g = 0) =>
    rod([x + a * dx, y, z], [x + a * (dx + depth), y, z], radius * 2, c, 1, 16, g)
  disk(-w * 0.5, r, w, 0x1b1e22, 4.12)
  disk(w * 0.48, r * 0.74, 0.024, 0x263340)
  if (bare) return
  disk(w * 0.53, r * 0.54, 0.035, trim, 4.24)
  disk(w * 0.56, r * 0.264, 0.044, ink)
  const trimScale = step(27, 14, abs(M[11] + z))
  if (travel !== undefined && trimScale) {
    const angle = travel / r
    if (r < 0.26) {
      const t = 0.013 * trimScale
      for (let k of signs) disk(k * w * 0.269 - t * 0.5, r + 0.001, t, 0x0c0f12, 4.12)
    }
    for (let i = 0; i < 5; i++) {
      const t = angle + (i * TAU) / 5
      const lug = k => [x + a * (w * 0.53 + 0.038), y + k * r * cos(t), z + k * r * sin(t)]
      rod(lug(0.26), lug(0.51), 0.031 * trimScale, graphite, 1, 5)
    }
  }
}
export function inlineWheels() {
  for (const z of [-0.144, 0.075]) round(0, -0.006, z, 0.121, 0.036, 0.113, 0.016, graphite, 4.12)
  for (const a of signs) {
    round(a * 0.034, -0.043, -0.037, 0.015, 0.068, 0.361, 0.006, 0x454e54, 4.21)
    box(a * 0.043, -0.031, -0.037, 0.006, 0.013, 0.301, 0xac4822, 4.01)
  }
  for (let j = 0; j < 4; j++) {
    const z = -0.183 + j * 0.097
    rod([-0.028, -0.074, z], [0.028, -0.074, z], 0.094, 0xe36b24, 1, 18, 4.11)
    rod([-0.032, -0.074, z], [0.032, -0.074, z], 0.064, 0xebc590, 1, 14, 4.33)
    rod([-0.045, -0.074, z], [0.045, -0.074, z], 0.042, graphite, 1, 12, 4.11)
    rod([-0.047, -0.074, z], [0.047, -0.074, z], 0.021, alloy, 1, 6, 4.21)
  }
}
export function seaScooter(rider, wash = true) {
  // The diver's shoulder frame has its Y axis pointing along the dive.
  for (let a of signs) {
    rod([a * 0.115, 0.065, 0], [a * 0.626, 0.059, 0], 0.089, 0xffae19)
    rod([a * 0.419, -0.079, 0], [a * 0.419, 0.124, 0], 0.097, 0x1d304c)
    cyl(a * 0.628, 0.193, 0, 0.404, 0.338, 0xd74c16, 1.09, 28, 4.01)
    cyl(a * 0.628, 0.363, 0, 0.423, 0.035, graphite, 1, 28, 4.12)
    cyl(a * 0.628, 0.381, 0, 0.354, 0.02, 0x121d20, 1, 28, 4.12)
    cyl(a * 0.628, 0.4, 0, 0.129, 0.044, alloy, 0.66, 16, 4.23)
    for (let j = 0; j < 9; j++) {
      const t = (TAU * j) / 9
      rod([a * 0.628, 0.406, 0], [a * 0.628 + 0.179 * sin(t), 0.388, 0.179 * cos(t)], 0.016, 0x556169, 1, 6, 4.22)
    }
    cyl(a * 0.628, -0.072, 0, 0.151, 0.082, graphite, 0.78, 20, 4.12)
    for (let j = 0; j < 4; j++) {
      const t = half * j + 0.42
      rod([a * 0.628, -0.111, 0], [a * 0.628 + 0.182 * sin(t), -0.053, 0.182 * cos(t)], 0.021, alloy, 1, 8, 4.22)
    }
    cyl(a * 0.628, 0.013, 0, 0.421, 0.071, navy, 1, 28, 4.11)
    cyl(a * 0.628, 0.193, 0, 0.439, 0.076, graphite, 1, 28, 4.22)
    cyl(a * 0.628, -0.033, 0, 0.387, 0.038, alloy, 1, 28, 4.22)
    at(a * 0.628, -0.064, 0, 0, a * (time * 30 + rider.stroke * 0.31), 0, () => {
      for (let j = 0; j < 3; j++)
        at(0, 0, 0, 0, (j * TAU) / 3, 0, () => box(0.089, 0, 0, 0.156, 0.017, 0.054, 0x2b4349, 4.23))
    })
  }
  if (wash) nozzleTrace()
  // Seat the battery housing on the inlet collar. Keep the grille
  // outside the housing and clear of the mask as the diver tucks.
  draw(crown, 0, 0.309, 0, 0.495, 0.763, 0.491, 0xd74c16, 4.03)
  cyl(0, -0.023, 0, 0.328, 0.074, graphite, 0.882, 24, 4.12)
  cyl(0, -0.073, 0, 0.337, 0.054, ink, 1, 24, 4.13)
  for (let j = -2; j <= 2; j++) box(j * 0.042, -0.105, 0, 0.021, 0.012, 0.166, 0x61848b, 4.22)
  cyl(0, 0.22, 0, 0.51, 0.107, ink, 1, 24)
  cyl(0, 0.22, 0, 0.516, 0.037, ice, 1, 24, 3.93)
  for (let a of signs) ball(0.098 * a, 0.614, 0.091, 0.138, 0.122, 0.126, ice, 3.93)
}
export function diveMask(t) {
  const old = occlusion,
    slide = 1 - step(0.05, 0.78, t)
  occlusion = 1 - (1 - old) * step(0.05, 0.46, t)
  at(0, -0.028 + 0.143 * slide, -0.109 + 0.038 * slide, 0.49 * slide, 0, 0, () => {
    round(0, 0, -0.009, 0.332, 0.158, 0.159, 0.062, ink)
    round(0, 0, -0.086, 0.294, 0.109, 0.031, 0.036, 0x13d4db, 3.86)
    ball(0, -0.105, -0.068, 0.123, 0.123, 0.109, navy)
    rod([0.016, -0.129, -0.064], [0.177, -0.229, 0.171], 0.039, ink)
  })
  occlusion = old
}
// Pressed lower body and swept cabin. Inset sills leave clearance for
// both tire shoulders. The nose stays at the obstacle's meeting point.
const saloonBody = hullMesh(
  [
    [-2.021, 0, 0, 0.635],
    [-1.993, 0.813, 0.221, 0.649],
    [-1.886, 0.944, 0.318, 0.671],
    [-1.431, 0.991, 0.36, 0.675],
    [-0.54, 0.994, 0.359, 0.664],
    [0.797, 0.995, 0.341, 0.654],
    [1.374, 0.981, 0.331, 0.632],
    [1.817, 0.939, 0.269, 0.603],
    [1.997, 0.818, 0.188, 0.593],
    [2.009, 0, 0, 0.593]
  ],
  24,
  2,
  0.387
)
const windscreen = hullMesh(
  [
    [-1.683, 0, 0, 0.93],
    [-1.546, 0.631, 0.086, 0.982],
    [-1.054, 0.799, 0.286, 1.127],
    [-0.79, 0.821, 0.315, 1.156],
    [0.294, 0.826, 0.323, 1.154],
    [0.964, 0.852, 0.144, 0.997],
    [1.143, 0.807, 0.059, 0.947],
    [1.17, 0, 0, 0.916]
  ],
  20,
  2,
  0.457
)
export function roofFan(near) {
  cyl(0, 0, 0, 0.926, 0.054, 0x253139, 1, 14, 4.13)
  if (near)
    for (let b = -2; b <= 2; b++) box(0.151 * b, 0.036, 0, 0.026 * near, 0.037, 0.844 - 0.051 * b * b, alloy, 4.21)
}
const busRoutes = ['7  QUAY', '18  PIER', '22  PORT', '5  CITY', '16  BAY', '23  PARK', '12  DEPOT', '31  HILL']
function busCab(c, z, flash, spill) {
  const trim = 0xe7dfc2,
    steel = 0x1a2631,
    v = max(0, liveries.indexOf(c))
  const depth = Math.hypot(M[3], M[11]) / (0.63 + 0.37 * geomDetail)
  const mid = step(84, 42, depth),
    near = step(55, 24, depth)
  // Leave the first metre of the saloon open for the driving position,
  // the entrance and the sloping handrails at the front doors.
  round(0, 1.207, z - 0.541, 2.35, 0.264, 1.11, 0.106, trim, 4.34)
  round(0, 2.491, z - 0.544, 2.35, 0.594, 1.104, 0.133, trim, 4.34)
  round(0, 2.392, z, 1.978, 0.357, 0.131, 0.047, steel, 4.12)
  round(0, 1.363, z - 0.167, 2.174, 0.182, 0.374, 0.063, graphite, 4.12)
  round(0, 0.338, z - 0.017, 2.167, 0.136, 0.164, 0.043, graphite, 4.12)
  round(0, 0.794, z, 0.903, 0.267, 0.082, 0.069, ink, 4.12)
  for (let j = -1; j <= 1; j++) box(0, 0.794 + 0.069 * j, z + 0.046, 0.784, 0.022, 0.027, alloy, 4.21)
  box(0, 1.824, z - 0.071, 0.044, 0.811, 0.079, steel, 4.12)
  for (const a of signs) {
    box(a * 1.1555, 1.867, z - 0.543, 0.06, 1.156, 0.991, 0x183042, 3.84)
    box(a * 1.104, 1.778, z - 0.047, 0.172, 0.977, 0.141, steel, 4.12)
    box(a * 1.143, 1.033, z - 0.605, 0.056, 0.223, 0.993, trim, 4.34)
    round(a * 0.938, 2.696, z - 0.009, 0.167, 0.057, 0.043, 0.019, 0xffbe78, 3.93)
    box(a * 0.874, 1.223, z + 0.028, 0.272, 0.039, 0.048, c, 4.02)
  }
  if (!mid) return
  const old = occlusion,
    group = layer
  occlusion = 1 - (1 - old) * mid
  fleetMark(spill < 0 ? busRoutes[v] : 'DETOUR', 0, 2.394, z + 0.077, 0.219, 0xffb94e, 3.93)
  if (near) {
    occlusion = 1 - (1 - old) * near
    fleetMark(String(306 + v), 0.829, 1.146, z + 0.05, 0.086, steel, 4.12)
    // The driver leans into the horn and lets go of the wheel if an
    // Aura sends the vehicle aloft.
    const skin = beachSkins[v % 6],
      brace = step(0, 0.163, spill),
      alert = 0.045 * flash
    at(-0.493, 1.606, z - 0.578, 0, 0, 0, () => {
      round(0, -0.019, -0.209, 0.553, 0.765, 0.153, 0.068, steel, 4.12)
      draw(shirt, 0, -0.042, alert, 0.467, 0.562, 0.332, 0x3c81a5, 3.63)
      at(
        0,
        0.327 + brace * 0.049,
        0.034 + alert - 0.042 * brace,
        -0.16 * brace,
        0.138 * sin(2 * time + v),
        0,
        () => {
          guestHead(0, 0, skin, ink, navy, near)
        },
        0.849
      )
      draw(inletRing, 0, -0.033, 0.267, 0.48, 0.426, 0.441, graphite, 4.21)
      rod([0, -0.272, 0.416], [0, -0.033, 0.267], 0.072, graphite)
      box(0, -0.033, 0.267, 0.355, 0.047, 0.037, graphite, 4.12)
      ball(0, -0.033, 0.267, 0.148, 0.101, 0.092, steel, 4.12)
      for (const b of signs) {
        const hand = [b * (0.177 + 0.067 * brace), -0.007 + 0.318 * brace, 0.265 - 0.069 * brace]
        rod([b * 0.183, 0.102, alert], hand, 0.121, 0x3c81a5, 0.819, 7, 3.63)
        draw(fleck, ...hand, 0.121, 0.118, 0.133, skin)
      }
    })
    rod([0.391, 1.39, z - 0.855], [0.414, 2.221, z - 0.851], 0.058, 0xfec249)
    for (const a of signs) {
      rod([a * 0.895, 1.414, z + 0.036], [a * 0.541, 1.564, z + 0.043], 0.029, steel)
      rod([a * 0.789, 1.511, z + 0.049], [a * 0.163, 1.654, z + 0.054], 0.032, graphite)
      rod([a * 0.984, 1.398, z - 0.329], [a * 0.905, 2.218, z - 0.728], 0.051, alloy)
    }
    box(1.206, 2.264, 2.539, 0.058, 0.264, 0.883, steel, 4.12)
    at(1.244, 2.267, 2.539, 0, half, 0, () => fleetMark(busRoutes[v], 0, 0, 0, 0.109, 0xffb94e, 3.93))
    layer = 2
    occlusion = 1 - (1 - old) * near * (0.092 + 0.121 * skyState.day)
    box(0, 1.802, z - 0.062, 2.119, 0.884, 0.013, 0x86bdca, 3.84)
  }
  occlusion = old
  layer = group
}
export function traffic(c, bus, travel = 0, flash = 0, spill = -1) {
  const L = bus ? 7.84 : 4.06,
    w = bus ? 2.35 : 2.08
  at(0, 0, -L * 0.5, 0, 0, 0, () => {
    const z = L * 0.5,
      near = step(46, 21, abs(M[11]) / (0.58 + 0.42 * geomDetail)),
      wheel = bus ? 0.394 : 0.345
    round(0, 0.312, 0, w - 0.433, 0.213, L - 0.29, 0.081, 0x192128, 4.12)
    if (bus) {
      round(0, 0.736, 0, w - 0.09, 0.835, L, 0.14, c, 4.02)
      round(0, 1.843, -0.527, w, 1.89, L - 1.138, 0.133, 0xe7dfc2, 4.34)
      round(0, 1.867, -0.511, w + 0.021, 1.156, L - 1.055, 0.093, 0x183042, 3.84)
      round(0, 2.75, 0, w + 0.018, 0.268, L - 0.027, 0.104, c, 4.04)
      round(0, 2.97, -0.66, 1.55, 0.249, 3.99, 0.094, 0x94a19d, 4.33)
      for (let i = -1; i <= 1; i++)
        if (spill < 0.14 - i * 0.06) at(0, 3.094, -0.68 + i * 1.224, 0, 0, 0, () => roofFan(near))
      busCab(c, z, flash, spill)
      for (let j = -3; j <= 3; j++) box(0, 0.994 + 0.07 * j, -z, 0.976, 0.04, 0.047, graphite, 4.12)
    } else {
      hull(saloonBody, c)
      hull(windscreen, 0x152837, 3.86)
      round(0, 1.469, -0.233, 1.463, 0.09, 1.135, 0.043, c, 4.04)
      round(0, 0.622, z - 0.056, 1.579, 0.355, 0.126, 0.061, 0x21272b, 4.13)
      round(0, 0.448, -z + 0.068, 1.704, 0.155, 0.158, 0.076, graphite, 4.12)
      for (let j = -1; j <= 1; j++) box(0, 0.689 + j * 0.059, z + 0.018, 0.752, 0.018, 0.037, alloy, 4.21)
      round(0, 0.779, -z + 0.033, 1.631, 0.15, 0.096, 0.041, 0x451c1a, 4.31)
      box(0, 0.767, -z - 0.019, 1.644, 0.032, 0.017, 0xd33722, 3.92)
      for (const a of signs) {
        rod([0.772 * a, 1.421, 0.287], [0.874 * a, 0.966, 1.114], 0.06, c, 1, 8, 4.01)
        rod([0.76 * a, 1.426, -0.833], [0.892 * a, 0.96, -1.549], 0.091, c, 1, 9, 4.01)
        round(a * 0.827, 1.199, -0.268, 0.049, 0.464, 0.107, 0.022, graphite, 4.13)
        rod([a * 0.811, 1.082, 0.658], [a * 1.036, 1.122, 0.651], 0.06, graphite)
        round(a * 1.029, 1.134, 0.652, 0.214, 0.109, 0.168, 0.05, c, 4.02)
        if (near) {
          for (let i of [-0.94, 0.032]) round(0.982 * a, 0.878, i, 0.048, 0.038, 0.192 * near, 0.013, alloy, 4.22)
          box(a * 0.995, 0.698, -0.22, 0.012, 0.496, 0.016 * near, 0x242526)
          box(a * 0.979, 0.452, 0, 0.061, 0.042, 1.633, graphite, 4.12)
        }
      }
    }
    round(0, 0.464, z + 0.024, 0.492, 0.138, 0.044, 0.012, cream, 4.31)
    round(0, 0.594, -z - 0.008, 0.457, 0.154, 0.031, 0.014, yellow, 4.33)
    for (const a of signs) {
      const wx = a * (w * 0.5 - 0.067)
      for (const b of signs) {
        tire(wx, wheel, b * z * 0.63, wheel, 0.246, 0x9aa5b0, travel, !bus && b > 0 && spill >= (a < 0 ? 0.06 : 0.12))
        if (near) {
          for (let i = 0; i < 7; i++) {
            const q = ((i + 0.5) * PI) / 7
            at(
              wx + 0.016 * a,
              wheel + (wheel + 0.037) * sin(q),
              b * z * 0.63 + (wheel + 0.037) * cos(q),
              -q,
              0,
              0,
              () => box(0, 0, 0, 0.197 * near, 0.193, 0.035, graphite, 4.12)
            )
          }
          rod([0, wheel, b * z * 0.63], [wx, wheel, b * z * 0.63], 0.128, carbon, 1, 8, 4.12)
        }
      }
      const lampZ = bus ? z : z - 0.051
      round(0.736 * a, 0.779, lampZ, 0.408, 0.192, 0.139, 0.054, graphite, 4.12)
      round(
        0.736 * a,
        0.793,
        lampZ + 0.069,
        0.337 + 0.045 * flash,
        0.088 + 0.035 * flash,
        0.046,
        0.021,
        flash > 0.15 ? 0xffffff : linen,
        3.92
      )
      lampMist(a * 0.736, 0.793, lampZ + 0.097)
      box(a * 0.789, 0.726, lampZ + 0.071, 0.181, 0.026, 0.032, 0xff7520, 3.93)
      round(a * 0.786, 0.774, -z + 0.01, 0.253, 0.107, 0.074, 0.028, red, 1.89)
      if (bus) {
        for (let j = -3; j <= 3; j++) box(a * (w * 0.5 + 0.017), 1.875, j * 1.024, 0.056, 1.193, 0.078, 0x193044)
        box(a * 1.193, 2.134, -0.483, 0.033, 0.047, 6.752, 0x193044, 4.12)
        box(a * (w * 0.5 + 0.022), 1.131, 0, 0.04, 0.143, L - 0.2, c, 4.01)
        box(a * 1.134, 0.466, 0, 0.079, 0.138, 3.839, graphite, 4.14)
        rod([1.08 * a, 2.481, 3.36], [1.299 * a, 2.387, 3.832], 0.053, navy)
        round(1.302 * a, 2.177, 3.846, 0.127, 0.435, 0.168, 0.055, graphite)
        if (a > 0)
          for (let u of [-1.024, 3.434]) {
            round(1.21, 1.318, u, 0.069, 2.117, 0.823, 0.029, ink, 4.12)
            for (const b of signs) box(1.249, 1.465, u + b * 0.185, 0.029, 1.714, 0.321, 0x17435a, 3.86)
            box(1.264, 1.331, u, 0.028, 0.071, 0.765, 0x263342, 4.12)
            box(1.259, 2.391, u, 0.036, 0.057, 0.713, 0xffbd68, 3.92)
            box(1.248, 0.33, u, 0.051, 0.066, 0.799, yellow, 4.02)
          }
      }
    }
  })
}
// A sand quad with independent steering, exposed half-shafts, suspension,
// a rear rack and two low-pressure tires on each axle.
export function fourWheeler(turn, shock, wheelDistance, bank = 0, gear = null) {
  // The tire contact patches stay on the sand. Both inner wishbone pins
  // and the upper damper eye follow the sprung chassis through a turn.
  const roll = 0.062 * bank
  const sprung = jointFrame(M, 0, shock, 0, 0, 0, roll)
  for (let a of signs) {
    for (let b of signs) {
      const x = a * 0.656,
        z = b * 0.658
      at(x, 0.369, z, 0, b < 0 ? -0.274 * turn : 0, 0, () => {
        rod([-0.171, 0, 0], [0.171, 0, 0], 0.673, 0x191d1f, 1, 28, 4.11)
        rod([-0.188, 0, 0], [0.188, 0, 0], 0.577, 0x28292a, 1, 28, 4.11)
        at(0, 0, 0, -mod(wheelDistance / 0.366, TAU), 0, 0, () => {
          for (let i = 0; i < 16; i++) {
            at(0, 0, 0, (i * TAU) / 16, 0, 0, () => {
              for (let k of signs)
                at(k * 0.093, 0.339, k * 0.022, 0, k * 0.46, 0, () => box(0, 0, 0, 0.207, 0.062, 0.067, 0x302e2a, 4.11))
            })
          }
          rod([a * 0.18, 0, 0], [a * 0.2, 0, 0], 0.381, alloy, 1, 20, 6.52)
          rod([a * 0.196, 0, 0], [a * 0.21, 0, 0], 0.313, carbon, 1, 18, 6.52)
          for (let j = 0; j < 6; j++)
            rod(
              [a * 0.211, 0, 0],
              [a * 0.211, 0.154 * cos((j * PI) / 3), 0.154 * sin((j * PI) / 3)],
              0.043,
              0xc4a272,
              1,
              6,
              6.52
            )
        })
      })
      for (let k of signs)
        rod(mount(sprung, a * 0.186, 0.455 + 0.12 * k, z), [x, 0.371 + 0.073 * k, z], 0.059, carbon, 1, 8, 6.52)
      const eye = mount(sprung, a * 0.271, 0.749, z + 0.038),
        hub = [a * 0.49, 0.327, z]
      rod(eye, hub, 0.082, alloy, 1, 10, 6.52)
      for (let i = 0; i < 7; i++) {
        const u = 0.129 + i * 0.105
        rod(mixPoint(eye, hub, u), mixPoint(eye, hub, u + 0.054), 0.136, oxide, 0.962, 9, 6.2)
      }
    }
  }
  at(0, shock, 0, 0, 0, roll, () => {
    if (gear) gear.quad = M
    round(0, 0.54, 0, 0.653, 0.459, 1.757, 0.149, graphite, 4.33)
    round(0, 0.265, 0.015, 0.569, 0.143, 1.491, 0.066, graphite, 4.12)
    for (let j = -3; j <= 3; j++) box(0, 0.187, j * 0.17, 0.352, 0.017, 0.053, alloy, 4.22)
    round(0, 0.699, -0.88, 0.668, 0.43, 0.131, 0.061, graphite, 4.12)
    for (let j = 0; j < 6; j++) box(0, 0.551 + 0.044 * j, -0.953, 0.522, 0.021, 0.025, 0x59707b, 4.21)
    for (const a of signs) {
      at(0.411 * a, 0.847, -0.999, 0, -0.23 * a, 0, () => {
        round(0, 0, 0, 0.302, 0.134, 0.14, 0.06, graphite, 4.13)
        round(0, 0, -0.078, 0.246, 0.079, 0.026, 0.011, cream, 3.92)
        box(a * 0.112, 0, -0.089, 0.048, 0.068, 0.022, orange, 4.03)
      })
      rod([a * 0.217, 0.383, -0.858], [a * 0.464, 0.508, -1.074], 0.071, alloy, 1, 12, 4.21)
      rod([a * 0.464, 0.508, -1.074], [a * 0.463, 0.671, -1.074], 0.068, alloy, 1, 12, 4.21)
      rod([a * 0.463, 0.671, -1.074], [a * 0.32, 0.676, -0.91], 0.06, graphite)
      rod([a * 0.277, 0.459, 0.438], [a * 0.493, 0.412, 0.991], 0.058, graphite)
      for (let j = -1; j <= 1; j++) box(a * 0.487, 0.312, 0.082 * j, 0.216, 0.026, 0.026, 0x4a4845, 4.12)
    }
    rod([-0.464, 0.508, -1.074], [0.464, 0.508, -1.074], 0.073, alloy, 1, 14, 4.21)
    rod([0, 0.933, -0.542], [0, 1.104, -0.531], 0.146, carbon)
    round(0, 1.101, -0.531, 0.236, 0.093, 0.136, 0.04, graphite, 4.13)
    at(0, 1.143, -0.539, -0.23, 0, 0, () => {
      round(0, 0, 0, 0.169, 0.031, 0.106, 0.014, ink, 4.13)
      box(0, 0.018, 0, 0.136, 0.007, 0.076, 0x346877, 3.86)
      for (const a of signs) cyl(a * 0.097, 0.01, 0.024, 0.018, 0.013, alloy, 1, 6, 4.21)
    })
    // The saddle narrows where the rider straddles the engine.
    round(0, 0.818, 0.218, 0.368, 0.358, 0.791, 0.141, 0x282326, 4.61)
    round(0, 0.82, -0.219, 0.281, 0.274, 0.553, 0.117, 0x282326, 4.61)
    for (const a of signs) {
      // Side covers, cylinder fins, transmission case and frame gussets.
      at(0.306 * a, 0.736, -0.072, -0.097, 0, 0, () => {
        round(0, 0, 0, 0.084, 0.159, 0.659, 0.034, 0xb64818, 4.03)
        box(0.044 * a, 0.027, -0.074, 0.007, 0.021, 0.412, linen)
        for (let j = 0; j < 3; j++) box(0.045 * a, -0.022, -0.201 + j * 0.063, 0.011, 0.053, 0.034, 0x22292a, 4.12)
      })
      for (let j = 0; j < 6; j++) box(a * 0.334, 0.452 + j * 0.032, -0.139, 0.058, 0.014, 0.212, 0x594f45, 4.21)
      rod([0.311 * a, 0.474, 0.107], [0.353 * a, 0.474, 0.107], 0.266, 0x52483e, 1, 20, 4.21)
      rod([0.353 * a, 0.474, 0.107], [0.364 * a, 0.474, 0.107], 0.194, 0x373d43, 1, 20, 4.21)
      for (let j = 0; j < 6; j++)
        rod(
          [0.356 * a, 0.474 + 0.109 * cos((j * PI) / 3), 0.107 + 0.109 * sin((j * PI) / 3)],
          [0.364 * a, 0.474 + 0.109 * cos((j * PI) / 3), 0.107 + 0.109 * sin((j * PI) / 3)],
          0.021,
          alloy,
          1,
          6,
          4.21
        )
      rod([0.351 * a, 0.317, 0.193], [0.353 * a, 0.683, 0.303], 0.049, graphite, 1, 8, 4.33)
    }
    round(0, 0.881, -0.682, 0.736, 0.351, 0.547, 0.141, 0xbc541f, 4.03)
    round(0, 0.88, 0.71, 1.338, 0.218, 0.563, 0.072, 0xca5723, 4.03)
    for (let a of signs) {
      round(a * 0.546, 0.931, -0.69, 0.363, 0.068, 0.556, 0.034, graphite, 4.12)
      for (let j = 0; j < 4; j++) box(a * 0.547, 0.966, -0.836 + j * 0.091, 0.297, 0.022, 0.051, 0x434746, 4.22)
      rod([a * 0.601, 0.942, -0.415], [a * 0.584, 0.946, -0.985], 0.035, graphite)
      for (let z of [-0.932, -0.431]) cyl(a * 0.591, 0.97, z, 0.028, 0.011, alloy, 1, 7, 4.21)
    }
    for (let a of signs) {
      round(a * 0.434, 0.269, -0.063, 0.369, 0.081, 0.535, 0.031, carbon)
      for (let b of signs) {
        // Pull the front guards forward to clear the leading knee.
        const length = b < 0 ? 0.706 : 0.837
        at(0.606 * a, 0.898, b < 0 ? -0.739 : 0.636, 0.063 * b, 0, -0.047 * a, () => {
          round(0, 0, 0, 0.518, 0.118, length, 0.044, 0xcc4c19, 4.03)
          box(0, -0.067, 0, 0.507, 0.056, length + 0.016, ink)
          box(a * 0.168, 0.066, 0, 0.032, 0.013, length - 0.046, linen)
        })
      }
      round(a * 0.46, 0.786, 1.025, 0.275, 0.159, 0.096, 0.041, 0x351515)
      round(a * 0.46, 0.789, 1.079, 0.211, 0.092, 0.043, 0.032, 0xff3a14, 3.94)
      rod([a * 0.477, 0.99, 0.413], [a * 0.477, 0.99, 0.934], 0.049, carbon, 1, 9, 6.52)
      rod([0, 1.102, -0.531], [a * 0.394, 1.156, -0.479 + a * turn * 0.079], 0.052, alloy, 1, 8, 6.52)
      rod([a * 0.296, 1.156, -0.479 + a * turn * 0.079], [a * 0.479, 1.156, -0.479 + a * turn * 0.079], 0.072, carbon)
    }
    for (let j = 0; j < 5; j++)
      rod([-0.475, 0.998, 0.439 + j * 0.119], [0.475, 0.998, 0.439 + j * 0.119], 0.041, graphite, 1, 8, 6.5)
    box(0, 0.723, 1.031, 0.314, 0.169, 0.051, 0xd8ba7b)
    for (let a of signs) box(a * 0.068, 0.729, 1.069, 0.057, 0.11, 0.027, graphite)
    rod([0.258, 0.578, 0.544], [0.317, 0.578, 1.084], 0.161, alloy, 1, 16, 6.5)
    rod([0.308, 0.578, 1.073], [0.317, 0.578, 1.11], 0.112, ink, 1, 12)
  })
}

// Moulded crown, visor peak, reflective panels and rear vent slats.
const helmetShell = loft(
  [
    [-0.19, 0.125, 0.175],
    [-0.13, 0.207, 0.218],
    [-0.047, 0.225, 0.251],
    [0.081, 0.228, 0.253],
    [0.18, 0.174, 0.203],
    [0.236, 0.095, 0.111],
    [0.247, 0.001, 0.001]
  ],
  28,
  0,
  0.87
)
export function roadHelmet() {
  draw(helmetShell, 0, 0.003, 0, 1, 1, 1, 0x273338, 4.02)
  draw(helmetShell, 0, 0.008, 0, 1.031, 1.014, 0.94, 0xe7debc, 4.02)
  draw(helmetShell, 0, 0.012, 0, 0.338, 1.014, 0.967, 0x993923, 4.03)
  draw(crown, 0, -0.043, -0.124, 0.459, 0.215, 0.336, 0x203338, 6.33)
  at(0, 0.076, -0.221, -0.138, 0, 0, () => round(0, 0, 0, 0.444, 0.029, 0.286, 0.013, oxide, 6.2))
  for (let a of signs) {
    rod([a * 0.185, -0.041, -0.04], [a * 0.187, -0.169, -0.216], 0.071, graphite, 1, 8, 6.51)
    for (let i = 0; i < 3; i++) box(0.064 * a, 0.017 + i * 0.029, 0.245 - i * 0.002, 0.091, 0.016, 0.021, carbon)
  }
  round(0, -0.137, 0.182, 0.248, 0.054, 0.071, 0.017, oxide, 6.2)
}
