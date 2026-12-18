'use strict'
import { abs, at, box, cos, cyl, draw, exp, max, mix, rod, round, sin, step } from './render.js'
import { crown, pebble } from './models.js'
import { gores } from './worldModels.js'
import { cream, orange, signs } from './route.js'
import { beachOval, guestArm, guestHead, linen, shirt } from './strand.js'
import { alloy, graphite } from './crossings.js'
import { impactLocal } from './deflection.js'
// Both tours use the same aircraft. The pilot, passenger and burner
// travel with the wicker gondola. Only the load tapes and the crown
// travel with the envelope. The same rig also flies over the valley.
function balloonPassenger(a, v, t, detail) {
  const second = a > 0
  const skin = second ? 0xae663f : 0xf0ad7a,
    hair = second ? 0x292523 : 0x50382b
  const coat = second ? 0xffb236 : 0x237d84
  const u = max(0, t - (second ? 0.173 : 0.074)),
    reach = step(0, 0.124, u)
  const cry = step(0.028, 0.074, u),
    wave = sin(29 * u + v) * reach
  at(
    a * 0.307,
    1.233 + 0.104 * reach,
    0.231,
    -0.064 * reach,
    -0.08 * a,
    a * (0.037 + 0.068 * wave),
    () => {
      draw(shirt, 0, 0.018, 0, 0.481, 0.585, 0.358, coat, 3.62)
      for (const b of signs) box(b * 0.119, 0.076, 0.143, 0.093, 0.309, 0.067, second ? 0x4c3733 : 0x143f54, 4.12)
      at(0, 0.427, 0.028, -0.251 * reach, 0.18 * a * wave, 0.087 * wave, () => {
        guestHead(0, 0, skin, hair, 0, detail)
        if (cry) beachOval(0, -0.084, 0.136, 0.091 * cry, 0.103 * cry, 0.039, 0x371e20)
      })
      for (const b of signs) {
        // Uncurl the elbow before the wrist, then windmill in the slipstream.
        const outside = b === a
        const hand = step(0.021, 0.163, u)
        const armAngle = mix(-0.422, (outside ? 0.771 : 1.147) + 0.31 * wave, reach)
        const wrist = mix(0.037, 1.693 + 0.441 * wave + 0.211 * b, hand)
        const p = [b * 0.166, 0.162, 0.062]
        const elbow = [
          p[0] + b * (outside ? 0.188 : 0.113) * cos(armAngle),
          p[1] + 0.253 * sin(armAngle),
          0.234 + 0.075 * reach
        ]
        const grip = [
          elbow[0] + b * 0.099 * cos(wrist) - b * 0.126,
          elbow[1] + 0.256 * sin(wrist),
          elbow[2] + 0.094 + 0.169 * cos(wrist)
        ]
        guestArm(p, elbow, grip, coat, skin, detail)
      }
    },
    0.954
  )
}
function balloonHat() {
  cyl(0, 0, 0, 0.424, 0.035, 0xd88c36, 1, 16, 3.63)
  cyl(0, 0.07, 0, 0.31, 0.131, 0xfbb44e, 0.819, 14, 3.63)
  cyl(0, 0.05, 0, 0.304, 0.047, 0x812e1f, 0.96, 14, 3.61)
}
function wickerBasket(v, t, detail) {
  const cane = 0xae723e,
    trim = 0x4d3022
  round(0, 0.777, 0, 1.413, 1.007, 1.038, 0.122, cane, 5.53)
  for (let i = 0; i < 3; i++) round(0, 0.304 + i * 0.471, 0, 1.469, 0.101, 1.081, 0.05, trim, 4.63)
  for (const a of signs) {
    for (const b of signs) box(a * 0.521, 0.776, b * 0.523, 0.066, 0.926, 0.038, 0x653e23, 4.62)
    const x = a * 0.614
    // The burner stays on its padded rear stanchions, clear of the crew.
    rod([x, 1.221, -0.277], [x, 2.117, -0.159], 0.079, graphite, 1, 8)
    rod([x, 1.223, -0.277], [x, 1.683, -0.209], 0.102, 0x653d26, 1, 8)
    if (detail) {
      draw(pebble, a * 0.723, 0.871, 0.146, 0.267, 0.437 * detail, 0.253, 0xe0b477, 5.53)
      rod([a * 0.706, 0.996, 0.146], [x, 1.267, 0.112], 0.048 * detail, trim)
    }
    balloonPassenger(a, v, t, detail)
  }
  rod([-0.641, 2.104, -0.161], [0.641, 2.104, -0.161], 0.069, graphite)
  for (const a of signs) rod([a * 0.617, 1.914, -0.18], [a * 0.405, 2.103, -0.159], 0.035, alloy)
  cyl(0, 2.144, -0.151, 0.293, 0.183, alloy, 1.179, 12, 6.52)
  cyl(0, 2.23, -0.151, 0.341, 0.081, graphite, 0.963, 12, 4.19)
  const burn = (0.311 + 0.082 * cos(19 * time + v) + 0.527 * step(0, 0.063, t)) * step(0.216, 0.126, t)
  if (burn) {
    draw(crown, 0, 2.259 + burn * 0.408, -0.118, 0.213, burn, 0.213, orange, 3.93)
    draw(crown, 0, 2.258 + burn * 0.212, -0.064, 0.139, burn * 0.563, 0.159, cream, 3.94)
  }
}
export function balloonRig(o, detail, t = 0, a = 1) {
  const v = o?.variant ?? 0,
    desert = o?.chapter === 7,
    phase = time + (o?.s || 0)
  // Warm envelopes mark the flight line. Only the high sightseeing
  // baskets use blue. Keep a craft's paint and sway when its rig breaks.
  const colour = desert
    ? [0xbf4628, 0xd48321, 0x396d86, 0x953a35][v % 4]
    : o
      ? [0xb84620, 0xcb7719, 0xb82d38, 0xa12e58][v % 4]
      : 0x2d758a
  const bob = desert ? -0.32 + 0.139 * sin(time * 1.8 + v) : -0.34 + 0.16 * sin(time * 1.8 + v)
  const yaw = desert ? 0.164 * sin(0.733 * phase) : 0.101 * cos(0.94 * phase)
  const roll = desert ? 0.036 * sin(phase) : 0.05 * sin(phase)
  const u = max(0, t - 0.093)
  const bump = (desert ? 0.96 : 1.242) * (1 - exp(-19 * t))
  // Let the basket sweep underneath the much wider hang-glider wing.
  const swing = step(0.073, 0.308, t)
  const rise = bump + u * (10.3 + 16 * u),
    drop = bump + u * (1.26 - 24.3 * u) - (desert ? 0.78 * swing : 0)
  const push = a * (desert ? 2.59 : 2.144) * (1 - exp(-11 * t))
  const split = a * u * (5.4 + 3.6 * u)
  at(
    0,
    bob,
    0,
    0,
    yaw,
    roll,
    () => {
      if (t < 0.772)
        at(push - 1.24 * split, rise, 0, 0, 0.25 * split, 0.13 * split, () => {
          at(0, 0.704, 0, 0, 0, 0, () => {
            for (let j = 0; j < 2; j++) draw(gores[j], 0, 0, 0, 1, 1, 1, j ? linen : colour, 3.66)
          })
          cyl(0, 5.995, 0, 0.412, 0.059, colour, 0.951, 20, 3.63)
          cyl(0, 2.514, 0, 0.638, 0.142, 0x473638, 1, 20, 4.12)
          for (const x of signs)
            for (const z of signs) {
              const atSnap = x * z === 1 ? 0.055 : 0.092
              const f = step(atSnap, atSnap + 0.154, t)
              const bow = 0.078 * f * sin(37 * t + x + z)
              const line = [x * (0.493 - 0.166 * f), 1.891 + 0.09 * f, z * 0.406 + bow]
              rod([x * 0.189, 2.511, z * 0.19], line, 0.033, 0xdbbd84, 1, 7)
              rod(
                line,
                [x * (0.643 - 0.52 * f) + bow, 1.247 + 0.099 * f, z * 0.448 + 0.213 * f],
                0.032,
                0x886a4d,
                0.721,
                7
              )
              if (detail) rod([x * 0.189, 2.511, z * 0.19], [x * 0.623, 3.538, z * 0.66], 0.02 * detail, 0x604333, 1, 6)
            }
        })
      if (t < 0.949)
        at(
          push + 0.58 * split,
          1 + drop,
          (desert ? 1.361 : 1.017) * swing - 0.14 * abs(split),
          0.39 * u + 0.158 * sin(17 * u),
          -0.36 * split - 0.278 * split * step(0.21, 0.614, u),
          -a * 0.56 * sin(13 * u),
          () => {
            at(0, -1, 0, 0, 0, 0, () => wickerBasket(v, t, detail))
          }
        )
      // Leave the passenger's hat hanging in the updraft for a beat.
      const opacity = occlusion
      occlusion = max(opacity, step(0.654, 0.843, t))
      if (occlusion < 1)
        at(
          -0.317 + push + 1.136 * split,
          1.772 + bump + u * (6.84 - 9.73 * u),
          0.254 + 2.28 * u,
          11 * u,
          -0.087 - 5 * u,
          -0.043 + 16 * u,
          balloonHat
        )
      occlusion = opacity
    },
    o ? 0.91 : 1
  )
}
export function balloonDeflection(q, t) {
  const advance = D - q.d + 3.47 * (1 - exp(-8.4 * t))
  const old = animalPass
  if (q.h.chapter === undefined) animalPass = 16
  impactLocal(q, advance, () => balloonRig(q.h, 1, t, q.side))
  animalPass = old
}
