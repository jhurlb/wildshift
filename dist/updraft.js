'use strict'
import { PI, at, ball, draw, fade, mix, rod, sin, sphere, step } from './render.js'
import { crown, loft } from './models.js'
import { hull, hullMesh, wing } from './worldModels.js'
import { cream, ink, signs, skyState } from './route.js'
import { carbon } from './coast.js'
import { linen } from './strand.js'
import { alloy, graphite } from './crossings.js'
// Two birds trail the leader in a shallow V on the same updraft.
// Keep the feathers inside one lane. The birds bank against the thermals
// on their own clocks, independent of the camera and of closing speed.
const kiteChest = hullMesh(
  [
    [-0.659, 0, 0, 0.03],
    [-0.377, 0.116, 0.108, -0.021],
    [-0.084, 0.177, 0.192, -0.016],
    [0.213, 0.198, 0.197, 0.015],
    [0.37, 0.152, 0.154, 0.094],
    [0.531, 0.087, 0.09, 0.152],
    [0.551, 0, 0, 0.17]
  ],
  16
)
const kiteWing = loft(
  [
    [-0.058, 0.073, 0.234],
    [0.129, 0.106, 0.353, 0.013],
    [0.413, 0.087, 0.388, 0.032],
    [0.62, 0.079, 0.344, 0.044],
    [0.789, 0.052, 0.281, 0.071]
  ],
  16
)
const kiteWrist = loft(
  [
    [-0.067, 0.057, 0.267, 0.019],
    [0.101, 0.074, 0.274, 0.011],
    [0.276, 0.044, 0.259, -0.068],
    [0.452, 0.03, 0.153, -0.134],
    [0.514, 0, 0, -0.179]
  ],
  14
)
export const kiteFeather = loft(
  [
    [-0.039, 0.017, 0.084],
    [0.103, 0.022, 0.082, -0.024],
    [0.291, 0.016, 0.064, -0.086],
    [0.398, 0.009, 0.024, -0.113],
    [0.439, 0, 0, -0.123]
  ],
  8
)
export function cliffKite(t, coat, breast, near, level = 0) {
  const moon = 1 - skyState.day
  const shoulder = fade(breast, 0xffe9b8, 0.94 * moon)
  const flap = sin(t * 6.9),
    glide = step(-0.72, 0.546, sin(t * 2.519))
  const arm = mix(0.31 + 0.19 * glide + flap * (0.368 - 0.237 * glide), 0.179 + 0.064 * flap, level)
  const wrist = mix(0.328 * sin(t * 6.9 - 1.203) - 0.506 + 0.11 * glide, -0.326, level)
  const tips = 0x171927,
    ink = 0x18131b
  hull(kiteChest, coat, 5.37)
  at(0, 0.047, 0.314, 0.31, 0, 0, () => draw(crown, 0, 0, 0, 0.358, 0.357, 0.486, shoulder, 5.4))
  draw(crown, 0, 0.18, 0.463, 0.318, 0.292, 0.342, 0xfce7ba, 5.38)
  rod([0, 0.184, 0.515], [0, 0.161, 0.702], 0.139, 0xffae28, 0.357, 9, 5.44)
  rod([0, 0.163, 0.691], [0, 0.101, 0.693], 0.05, 0x853b21, 0.35, 8)
  for (const a of signs) {
    if (near > 0.01) {
      at(
        a * 0.107,
        0.204,
        0.553,
        0,
        a * 0.581,
        -a * 0.309,
        () => {
          draw(crown, 0, 0, 0, 0.166, 0.065, 0.091, ink, 5.44)
          ball(0, 0.013, 0.041, 0.046, 0.035, 0.023, 0xffbc38, 5.43)
          ball(0, 0.013, 0.052, 0.018, 0.019, 0.012, ink)
        },
        near
      )
      at(a * 0.065, 0.066, 0.579, 0, -a * 0.413, -a * 0.34, () => draw(crown, 0, 0, 0, 0.022, 0.11, 0.017, ink))
    }
    // Shoulder, elbow, wrist and individual swept flight feathers.
    at(a * 0.042, 0.031, -0.027, 0.321 + 0.086 * flap, 0, a * (arm + a * 0.09 * sin(2.12 * t)), () => {
      wing(kiteWing, a, coat, 5.32)
      at(0.35 * a, 0.047, 0.26, 0, -0.084 * a, 0, () => draw(crown, 0, 0, 0, 0.729, 0.136, 0.254, shoulder, 5.43))
      at(0.394 * a, 0.083, 0.128, 0, -0.074 * a, 0, () => draw(crown, 0, 0, 0, 0.659, 0.092, 0.153, 0xf8e7c3, 5.39))
      if (near > 0.01)
        for (let i = 0; i < 7; i++) {
          const y = 0.157 + 0.082 * i
          at(y * a, 0.018, 0.043, -0.113, -a * (0.076 * i), 0, () => {
            draw(
              sphere,
              0,
              0,
              -0.271,
              0.139 * near,
              0.091 * near,
              (0.412 - 0.007 * i) * near,
              i > 3 ? tips : coat,
              5.37
            )
          })
        }
      at(a * 0.749, 0, 0.071, -0.174, a * 0.168, a * wrist, () => {
        wing(kiteWrist, a, tips, 5.37)
        at(0.087 * a, 0.019, 0.027, 0, 0.278 * a, 0, () => draw(crown, 0, 0, 0, 0.128, 0.137, 0.536, 0xf0d8a1, 5.34))
        for (let i = 0; i < 6; i++)
          at(
            a * (0.213 - 0.017 * i),
            0.019 - 0.008 * i,
            0.169 - 0.073 * i,
            0.12 * sin(t * 6 + i * 0.565),
            a * (0.05 + 0.161 * i),
            a * (0.116 - 0.021 * i),
            () => wing(kiteFeather, a, tips, 5.37)
          )
      })
    })
    at(0.073 * a, 0.012, -0.296, -0.078, -a * 0.268, 0, () => {
      draw(crown, 0, 0, -0.356, 0.286, 0.085, 0.839, 0x583328, 5.38)
      if (near > 0.01)
        for (let i = 0; i < 4; i++)
          at(0, 0.011, -0.133, 0, a * (0.099 * i - 0.153), 0, () => {
            draw(sphere, 0, 0, -0.301, 0.138 * near, 0.056 * near, (0.781 - 0.098 * i) * near, coat, 5.37)
          })
    })
  }
}
export function mountainFlight(o, s) {
  const t = time + o.s,
    d = s - D,
    near = step(45, 22, d)
  if (o.activity === 'glider') return speedWing(t, o.variant, near)
  const warm = o.variant & 1
  const lean = 0.131 * sin(t * 2.014)
  // Flatten into a glide at the pass so even the high primary
  // feathers clear a player who just made the climb.
  const level = step(15, 4, d),
    low = 1.278 + 0.072 * sin(t * 2.711) - 0.083 * level
  at(
    0,
    low,
    0,
    0.064 + 0.087 * sin(t * 1.765),
    0.069 * sin(1.59 * t),
    lean,
    () => cliffKite(t, warm ? 0x392325 : 0x2b2934, warm ? 0xd76d26 : 0xe48a30, near, level),
    0.968
  )
  for (const a of signs) {
    const y = 0.527 + 0.17 * sin(t * 1.913 + a) - 0.269 * step(13, 2, d)
    at(
      0.686 * a,
      y,
      -1.967 + a * 0.396,
      0.056,
      0.107 * a,
      -a * 0.178 - 0.617 * lean,
      () => cliffKite(t + 0.717 * a, 0x2a2025, 0xbd7134, near),
      0.448
    )
  }
}

export function airFront(h) {
  if (!h.type) return 1.17
  if (h.type === 2) return 1.73
  return h.activity === 'glider' ? 0.94 : 0.72
}

// A compact swept delta for the low line. The dark underside and
// staggered tip panels keep it distinct from the higher prop planes.
const speedWingCuts = [
  [0, 0.074, 0.889, -0.066],
  [0.22, 0.122, 0.801, -0.043],
  [0.548, 0.094, 0.617, 0.039],
  [0.826, 0.063, 0.469, 0.103],
  [0.951, 0.053, 0.399, 0.201],
  [1.11, 0.05, 0.307, 0.286],
  [1.169, 0.04, 0.272, 0.342],
  [1.311, 0.033, 0.137, 0.476],
  [1.338, 0, 0, 0.496]
]
const speedCanopy = [
  [0, 4],
  [4, 5],
  [5, 6],
  [6, 8]
].map(([a, b]) => loft(speedWingCuts.slice(a, b + 1), 14))
const flightColours = [0xe12d0e, 0xff4912, 0xbe2442, 0xf05b17]
export function speedWing(t, variant, detail) {
  const jacket = flightColours[variant % 4],
    side = variant & 1 ? 1 : -1
  const roll = side * (0.143 + 0.125 * sin(t * 2.13)),
    sway = 0.103 * sin(t * 1.79)
  at(0, 1.329 + 0.082 * sin(t * 1.571), 0, -0.288 + 0.037 * sin(2 * t), PI + 0.061 * sway, roll, () => {
    for (const a of signs) {
      at(0, 0, 0, 0, 0, -a * 0.26, () => {
        const panel = variant % 3 === 1 && a === -1 ? 0xf47718 : jacket
        for (let i = 0; i < 4; i++) wing(speedCanopy[i], a, [panel, linen, graphite, panel][i], 3.64)
        if (detail > 0.01)
          for (let j = 1; j <= 4; j++) {
            const [x, h, w, z] = speedWingCuts[j]
            rod([a * x, h * 0.11, z - w], [a * x, h * 1.026, z], 0.011 * detail, 0xfdad63, 0.608, 6, 3.62)
            rod([a * x, h * 1.026, z], [a * x, h * 0.11, z + w], 0.011 * detail, 0xff9e52, 0.396, 6, 3.62)
          }
      })
      rod([a * 0.075, -0.045, -0.511], [a * 0.534, -0.607, -0.694], 0.032, alloy)
      rod([0, -0.605, -0.695], [a * 0.557, -0.607, -0.694], 0.044, ink)
      rod([a * 0.534, -0.607, -0.694], [a * 1.18, -0.317, 0.339], 0.016, ink)
      rod([0.231 * a + sway * 0.67, -0.454, -0.384], [0.299 * a, -0.609, -0.679], 0.133, 0x242c35)
      rod([0.231 * a + sway * 0.67, -0.454, -0.384], [0.082 * a + sway, -0.373, -0.296], 0.163, jacket, 0.9, 10, 3.63)
      ball(0.299 * a, -0.607, -0.688, 0.123, 0.119, 0.099, graphite)
      rod([0, -0.058, -0.228], [sway + a * 0.12, -0.348, -0.143], 0.033, carbon)
    }
    at(sway, -0.367, -0.011, 0, -0.127 * sway, 0.34 * roll, () => {
      draw(crown, 0, -0.026, 0.213, 0.346, 0.341, 1.539, 0x17202a, 3.61)
      draw(crown, 0, 0.008, -0.263, 0.431, 0.362, 0.727, jacket, 3.66)
      ball(0, 0.071, -0.665, 0.354, 0.377, 0.405, cream)
      ball(0, 0.065, -0.795, 0.321, 0.209, 0.297, 0x223447, 3.82)
      if (detail > 0.01)
        for (const a of signs) {
          rod([a * 0.084, 0.072, -0.542], [a * 0.156, 0.066, -0.245], 0.038 * detail, carbon)
          ball(a * 0.145, 0.063, -0.647, 0.084 * detail, 0.13 * detail, 0.132 * detail, jacket)
        }
    })
  })
}
