'use strict'
import {
  PI,
  abs,
  at,
  atan2,
  ball,
  beam,
  box,
  cos,
  cube,
  cyl,
  draw,
  fade,
  gem,
  geomDetail,
  half,
  rod,
  round,
  sin,
  step
} from './render.js'
import { crown, softPuff, surface } from './models.js'
import { fleck, gull } from './worldModels.js'
import { LANE, birdColors, cream, ice, ink, mod, signs } from './route.js'
import { waveY } from './dynamics.js'
import { jointFrame } from './attachments.js'
import { bendJoint, mixPoint, mount } from './motion.js'
import { navy } from './rider.js'
import {
  beachBall,
  beachOval,
  beachSkins,
  guestArm,
  guestFoot,
  guestHead,
  linen,
  shirt,
  shortsWaist
} from './strand.js'
import { alloy, graphite, oxide } from './crossings.js'
import { boreLevel, looseTimber, riderFoil, riverSuits, waveStripe } from './surf.js'
import { inletRing, lifeBuoy } from './inlet.js'
import { startledFace } from './livingDeflection.js'
import { modelPart } from './deflection.js'
// The striped juice kiosks on Sunset Pier are supplied by handcart.
// Identical running gear under both loads keeps the deck contact legible.
export function pierMarketHazard(h) {
  const gate = h.type === 2,
    stall = !h.type,
    v = h.variant || 0
  const paint = [0x117767, 0xc83f25, 0x1a5980, 0xbc4639][v % 4]
  const brass = 0xbf8646,
    wood = 0xa8713b,
    enamel = v % 2 ? 0x0a4751 : 0x16304c
  const detail = step(48, 17, abs(M[11]) / (0.61 + 0.39 * geomDetail))
  if (gate) {
    // Ballasted legs outside even the skater's trailing hand. The cloth
    // hem hangs just below standing height and above the legal duck.
    for (const a of signs) {
      const x = a * 1.302
      box(x, 0.074, -0.026, 0.221, 0.148, 0.799, graphite, 6.28)
      cyl(x, 0.196, -0.026, 0.174, 0.201, brass, 0.85, 9, 6.51)
      cyl(x, 1.364, -0.026, 0.108, 2.373, paint, 0.836, 10, 6.217)
      for (const y of [0.709, 1.695, 2.37]) cyl(x, y, -0.026, 0.124, 0.074, brass, 1, 8, 6.51)
      rod([x, 2.432, -0.434], [x, 2.436, 0.316], 0.099, wood, 1, 7, 3.04)
      beam([x, 2.261, -0.026], [a * 1.067, 2.426, -0.026], 0.066, brass)
    }
    modelPart(2)
    box(0, 2.424, 0.041, 2.641, 0.102, 0.193, wood, 3.03)
    modelPart(1)
    box(0, 2.172, 0.139, 2.558, 0.633, 0.103, paint, 3.62)
    round(0, 2.159, 0.205, 1.523, 0.569, 0.069, 0.116, ink, 6.28)
    for (const a of signs) {
      box(0, 2.174 + a * 0.303, 0.206, 2.562, 0.058, 0.073, linen, 3.62)
      beam([-0.033 * a, 1.981, 0.252], [0.418 * a, 2.319, 0.252], 0.119, 0xffe4ac, cube, 0.054, 3.93)
      for (const b of signs)
        rod([1.194 * a, 2.187 + b * 0.212, 0.173], [1.194 * a, 2.187 + b * 0.212, 0.217], 0.058, brass, 1, 8, 6.5)
    }
  } else {
    for (const a of signs)
      for (const b of signs) {
        const x = a * 0.787,
          z = b * 0.283 - 0.032
        modelPart(a < 0 ? 35 : 36)
        rod([x, 0.125, z - 0.061], [x, 0.125, z + 0.061], 0.25, ink, 1, 12, 4.24)
        if (detail) {
          rod([x, 0.125, z], [x, 0.125, z + b * 0.069], 0.123 * detail, alloy, 1, 8, 6.51)
          modelPart(0)
          box(x, 0.197, z + b * 0.074, 0.061 * detail, 0.16, 0.027, graphite)
        }
      }
    modelPart(0)
    round(0, 0.301, -0.036, 2.062, 0.091, 0.786, 0.034, stall ? paint : enamel, 6.217)
    box(0, 0.332, 0.361, 2.013, 0.043, 0.032, brass, 6.51)
    const base = stall ? 1.047 : 0.345
    if (stall) {
      round(0, 0.691, -0.032, 1.956, 0.712, 0.75, 0.062, paint, 3.03)
      box(0, 1.027, -0.031, 2.174, 0.073, 0.816, linen, 3.04)
      for (const a of signs) {
        modelPart(2)
        cyl(a * 0.974, 1.768, -0.144, 0.067, 1.493, brass, 1, 8, 6.51)
        modelPart(0)
        box(a * 0.874, 0.686, 0.346, 0.057, 0.616, 0.029, brass, 6.51)
        for (let j = 0; j < 2; j++) box(a * 0.611, 0.631 + j * 0.107, 0.354, 0.321, 0.038, 0.034, linen, 3.03)
        modelPart(2)
        beam([a * 0.973, 2.073, -0.144], [a * 0.617, 2.457, -0.144], 0.048, brass)
      }
      modelPart(1)
      box(0, 2.453, -0.144, 2.056, 0.067, 0.079, wood, 3.04)
      for (const a of signs) rod([a * 0.973, 2.432, -0.434], [a * 0.973, 2.436, 0.316], 0.099, wood, 1, 7, 3.04)
      // Bottle rack behind the fruit distinguishes the solid kiosk from
      // the open walk-through awning even when both share a colour.
      modelPart(2)
      round(0, 1.825, -0.354, 1.864, 1.536, 0.081, 0.092, paint, 3.03)
      for (const a of signs) box(a * 0.917, 1.835, -0.235, 0.084, 1.539, 0.207, wood, 3.04)
      for (let j = 0; j < 2; j++) {
        const y = 1.493 + 0.42 * j
        box(0, y, -0.227, 1.825, 0.063, 0.214, brass, 6.51)
        for (let i = -3; i <= 3; i++) {
          const c = (i + j) % 2 ? 0xff9c39 : 0xf2d458
          modelPart(24 + 7 * j + i)
          cyl(0.224 * i, y + 0.161, -0.211, 0.142, 0.27, c, 0.845, 8, 4.24)
          cyl(0.224 * i, y + 0.319, -0.211, 0.072, 0.065, linen, 1, 7, 4.24)
        }
        modelPart(2)
      }
      modelPart(0)
      // Raised citrus emblem on the cabinet.
      rod([0, 0.673, 0.334], [0, 0.673, 0.374], 0.544, linen, 1, 18)
      rod([0, 0.673, 0.365], [0, 0.673, 0.383], 0.466, 0xee8119, 1, 18)
      if (detail)
        for (let j = 0; j < 6; j++) {
          const a = (j * PI) / 3
          rod([0, 0.673, 0.384], [sin(a) * 0.236, 0.673 + cos(a) * 0.236, 0.384], 0.018 * detail, linen, 1, 5)
        }
    } else {
      // The folded push bar is part of the chassis. Its amber reflectors
      // break up the outline of the low load against the sunset planks.
      for (const a of signs) {
        rod([a * 0.946, 0.302, 0.326], [a * 0.893, 0.682, 0.524], 0.057, brass, 1, 8, 6.51)
        rod([a * 0.902, 0.679, 0.521], [a * 0.609, 0.679, 0.521], 0.066, enamel, 1, 8, 6.217)
        box(a * 0.82, 0.296, 0.369, 0.269, 0.063, 0.032, 0xff9926, 6.86)
      }
      rod([-0.66, 0.679, 0.521], [0.66, 0.679, 0.521], 0.072, 0xfff1c7, 1, 10, -1.137)
    }
    for (const a of signs) {
      const x = a * 0.485,
        fruit = a > 0 ? 0xff7213 : v % 2 ? 0xd2c828 : 0xffc818
      modelPart(a < 0 ? 3 : 4)
      // A recessed tray with a real open top. The fruit rests on the tray
      // and the raised rims stay with each crate when the load scatters.
      const sides = stall ? wood : enamel,
        material = stall ? 3.03 : 6.217
      box(x, base + 0.093, -0.024, 0.879, 0.186, 0.593, sides, material)
      for (const b of signs) box(x + b * 0.447, base + 0.146, -0.024, 0.034, 0.292, 0.598, sides, material)
      box(x, base + 0.144, -0.322, 0.928, 0.288, 0.022, sides, material)
      box(x, base + 0.146, 0.286, 0.922, 0.292, 0.038, sides, material)
      box(x, base + 0.137, 0.307, 0.906, 0.234, 0.031, stall ? paint : 0x95fce1, stall ? 3.62 : -1.137)
      round(x, base + 0.163, 0.323, 0.272, 0.057, 0.018, 0.021, ink)
      box(x, base + 0.284, 0.295, 0.949, 0.06, 0.063, stall ? linen : enamel, stall ? 3.04 : 6.217)
      if (!stall && detail) {
        const logo = x + 0.309 * a
        rod([logo, base + 0.122, 0.322], [logo, base + 0.122, 0.334], 0.137 * detail, 0xf1781a, 1, 12, 4.21)
        at(
          logo,
          base + 0.172,
          0.334,
          0,
          0,
          -a * 0.49,
          () => draw(crown, a * 0.026, 0.032, 0, 0.088, 0.041, 0.017, enamel, 4.21),
          detail
        )
      }
      for (let j = 0; j < 4; j++)
        for (const b of signs) {
          const y = base + 0.289 + 0.002 * cos(j * 13.77 + b)
          modelPart((a < 0 ? 5 : 13) + 2 * j + (b > 0))
          const u = x + (j - 1.5) * 0.214,
            z = b * 0.148 - 0.054
          ball(u, y, z, 0.207, 0.209, 0.208, j === v % 4 ? 0xff9d10 : fruit, 4.17)
          if (detail && (j + b + v) % 3 === 0)
            at(
              u,
              y + 0.099,
              z,
              0.164,
              v + j,
              0.329 * a,
              () => draw(crown, 0.033, 0.012, 0, 0.113, 0.021, 0.052, 0x458738, 1.63),
              detail
            )
        }
    }
    modelPart(stall ? 1 : 0)
  }
  if (!gate && !stall) return
  // The canvas panels meet at the ridge. Narrow hanging scallops flutter
  // about the front rail while the solid arch keeps a stable lower edge.
  if (gate) modelPart(0)
  const span = gate ? 2.79 : 2.31,
    z = -0.027
  for (const a of signs) {
    const x = a * (gate ? 1.302 : 0.973)
    for (const b of signs) rod([x, 2.437, z + 0.381 * b], [x, 2.646, z], 0.074, wood, 1, 7, 3.04)
  }
  for (let j = -4; j <= 4; j++) {
    const c = j % 2 ? linen : paint
    if (gate) modelPart(7 + j)
    const x = (j * span) / 9
    for (let a of signs)
      at(x, 2.578, z + a * 0.232, 0.419 * a, 0, 0, () => box(0, 0, 0, span / 9, 0.105, 0.512, c, 3.62))
    at(x, 2.497, 0.383, 0.066 * sin(h.s + time * 3 + j * 0.53), 0, 0, () => {
      draw(fleck, 0, -0.101, 0, span * 0.124, 0.292, 0.093, c, 3.62)
    })
  }
}
// Closed crests peel away from the bow and a low churn trails the twin
// outboards. All vertices share the channel's displacement. Keep local
// Y positive and lower the keel of each crest into the water at draw time.
export const launchCrest = surface(10, 28, (i, t) => {
  const u = i / 28,
    edge = step(0, 0.054, u) * step(1, 0.83, u)
  const bow = step(0, 0.064, u) * step(0.39, 0.127, u)
  const x = 0.545 + 0.401 * step(0, 0.107, u) + 1.823 * u + 0.037 * edge * sin(34 * u)
  const w = 0.004 + edge * (0.129 + 0.338 * u + 0.134 * bow)
  const h = 0.002 + edge * (0.089 - 0.041 * u + 0.116 * bow)
  return [x + w * sin(t), 0.31 + h * cos(t), 1.604 - 8.852 * u]
})
const propWash = surface(10, 18, (i, t) => {
  const u = i / 18,
    edge = step(0, 0.163, u) * step(1, 0.71, u)
  return [(0.003 + edge * (0.584 + 0.506 * u)) * sin(t), 0.31 + (0.002 + 0.118 * edge) * cos(t), -1.863 - 5.72 * u]
})
export function launchWake(o, s, power) {
  const old = occlusion,
    group = layer,
    pass = animalPass
  const density = (1 - old) * power * step(99, 46, abs(M[11]))
  if (!density) return
  layer = 2
  animalPass = 0
  const near = step(51, 18, abs(M[11]) / (0.7 + 0.3 * geomDetail))
  occlusion = 1 - 0.78 * density
  draw(propWash, 0, -0.31 * power, 0, 1, power, 1, 0xabe2e9, 2.167)
  for (const a of signs) {
    occlusion = 1 - 0.959 * density
    draw(launchCrest, 0, -0.31 * power, 0, a, power, 1, 0xc4ebef, 2.167)
    if (!near) continue
    // Short ballistic arcs over the pressure ridge, with a veil of spray.
    for (let j = 0; j < 7; j++) {
      const f = mod(3.13 * time + j * 0.391 + a * 0.21, 1),
        rise = 4 * f * (1 - f)
      const x = a * (0.885 + f * (0.857 + 0.148 * sin(j * 4.1))),
        z = 1.51 - 2.464 * f - 0.127 * j
      const y = waveY(o.l * LANE + x, s - z, time) + power * (0.116 + rise * (0.206 + 0.082 * cos(j * 2.7)))
      occlusion = 1 - density * near * rise * 0.683
      draw(gem, x, y, z, 0.042, 0.047, 0.076, ice, 1.805)
      if (j % 2 === 0) {
        occlusion = 1 - density * near * rise * 0.289
        draw(softPuff, x, y - 0.086 * rise, z, 0.387, 0.246, 0.729, ice, 8.32)
      }
    }
  }
  occlusion = old
  layer = group
  animalPass = pass
}
// Bay launches have an open helm. Under way the pilot watches the bow.
// At a mooring the fenders hang over the rail and the line dives under.
export function bayWheelhouse(o, loose) {
  const v = o.variant || 0,
    k = step(49, 19, abs(M[11]) / (0.63 + 0.37 * geomDetail))
  const c = o.color || oxide
  round(0, 0.758, -0.26, 1.68, 0.718, 2.05, 0.166, linen, 4.17)
  round(0, 1.397, -1.078, 1.567, 0.626, 0.264, 0.093, 0x1b3643, 3.84)
  round(0, 1.115, 0.612, 1.519, 0.066, 0.286, 0.026, ink, 6.29)
  for (const a of signs) {
    box(0.809 * a, 1.063, -0.219, 0.071, 0.092, 1.988, c, 4.23)
    box(0.772 * a, 1.649, -0.218, 0.094, 0.108, 1.988, linen)
    rod([a * 0.747, 1.123, 0.545], [a * 0.765, 1.672, -0.066], 0.042, alloy, 1, 6, 6.51)
  }
  rod([0, 1.05, 1.907], [0, 1.217, 1.906], 0.049, alloy, 0.76, 7, 6.51)
  if (!loose) at(0, 1.008, 1.899, 0, 0, 0.19, () => lifeBuoy(0, 0, 0), 0.544)
  // Pilot leans across the wheel to sound a warning, with both hands
  // anchored to its rim. The shoulder radio stays inside the cabin.
  const alert = o.beep === undefined ? 0 : step(0, 0.16, elapsed - o.beep) * step(0.67, 0.23, elapsed - o.beep)
  const skin = beachSkins[v % 6],
    y = 1.447 - 0.023 * alert,
    jacket = v % 2 ? 0xebb12f : 0xe46925
  at(-0.349, 0, 0.327, 0, -0.079 * sin(time + o.s), 0, () => {
    draw(shirt, 0, 1.112, 0, 0.451, 0.473, 0.331, jacket, 3.63)
    at(
      0,
      y,
      0.048 * alert,
      0,
      0.104 * cos(1.153 * time + v),
      0,
      () => {
        guestHead(0, 0, skin, 0x35201a, 0x294957, k, false)
        if (loose) startledFace(0, 0, 0.93)
      },
      0.859
    )
    draw(inletRing, 0, 1.171, 0.227, 0.346, 0.273, 0.35, graphite, 4.24)
    for (const a of signs) {
      rod([a * 0.177, 1.241, 0], [a * 0.137, 1.153, 0.223], 0.107, jacket, 0.823, 7, 3.63)
      draw(fleck, a * 0.125, 1.167, 0.223, 0.099, 0.103, 0.097, skin)
    }
  })
  // White whip aerial and either a spinning scanner or a sealed radome.
  rod([-0.573, 1.852, -0.551], [-0.565, 2.746, -0.673], 0.037, linen, 0.35, 7)
  cyl(-0.562, 1.906, -0.551, 0.117, 0.114, ink, 1, 8)
  if (v % 2) {
    cyl(0, 1.976, -0.548, 0.149, 0.233, alloy, 1, 9, 6.51)
    at(0, 2.122, -0.546, 0, 1.69 * time + v, 0, () => round(0, 0, 0, 0.792, 0.136, 0.147, 0.043, linen, 4.03))
  } else cyl(0, 1.979, -0.49, 0.459, 0.24, linen, 0.827, 12, 4.03)
  if (o.drive) return
  // Idle craft show the line and fenders even before their motors would
  // have become audible. The tether starts on the pulpit and ends below
  // the lowest wave trough, staying within the bow's collision envelope.
  for (const a of signs) {
    rod([a * 0.926, 0.946, -0.438], [a * 1.136, 0.495, -0.438], 0.036, linen, 1, 6, 3.63)
    draw(crown, a * 1.123, 0.303, -0.438, 0.226, 0.551, 0.228, cream, 4.17)
    cyl(a * 1.123, 0.463, -0.438, 0.203, 0.069, 0x144366, 1, 9)
  }
  if (loose) return
  const a = v % 2 ? 1 : -1
  rod([a * 0.349, 1.011, 1.451], [a * 0.741, 0.316, 1.638], 0.039, 0xe0ae66, 1, 6, 3.62)
  rod([a * 0.741, 0.316, 1.638], [a * 0.97, -0.819, 1.754], 0.038, 0xe0ae66, 1, 6, 3.62)
  draw(crown, 0.793 * a, -0.113, 1.667, 0.483, 0.573, 0.483, 0xe35424, 4.23)
  cyl(0.793 * a, -0.066, 1.667, 0.496, 0.088, linen, 1, 13, 4.23)
}
// Independent sealed floats ride the local wave instead of pivoting as
// one rigid bar. The cable continues under water at its anchored ends.
export function bayBoom(x, s, fling) {
  let previous
  for (let j = -1; j <= 1; j++) {
    const u = 0.813 * j,
      h = waveY(x + u, s, time)
    const roll = atan2(waveY(x + u + 0.38, s, time) - waveY(x + u - 0.38, s, time), 0.76)
    at(...(fling ? fling(j, u, h, roll) : [u, h, 0, 0, 0, roll]), () => {
      const p = (w, y = 0.114, z = 0) => [w, y, z]
      rod(p(-0.364), p(0.364), 0.594, 0xc0471a, 1, 16, 3.16)
      for (let a of signs) {
        rod(p(a * 0.144), p(a * 0.253), 0.608, 0xf3b031, 1, 16, 1.89)
        rod(p(a * 0.315), p(a * 0.365), 0.616, graphite, 1, 16, 3.16)
        rod(p(a * 0.082), p(a * 0.102), 0.61, cream, 1, 16, 3.63)
      }
      draw(fleck, 0, 0.413, 0, 0.173, 0.088, 0.167, ink, 4.2)
    })
    if (fling) continue
    const p = [u, h + 0.128, 0]
    if (previous) rod(previous, p, 0.147, graphite)
    previous = p
    if (j) {
      rod(p, [j * 1.269, h + 0.142, 0], 0.129, ink)
      rod([j * 1.263, h + 0.142, 0], [j * 1.301, h - 0.349, -0.069], 0.053, 0xd2a35e, 1, 7, 3.62)
    }
  }
}
// As the gull reaches the wave it stops beating its wings and glides
// just over a tucked rider. Light from the surface catches its breast.
export function skimGull(h, s, river) {
  const x = h.l * LANE,
    z = D - s,
    t = time + h.s,
    glide = step(-25, -2, z)
  const w = river ? boreLevel(x, z) : waveY(x, s, time) * 0.43
  const y = w + (river ? 1.666 : 1.912) + (0.109 - 0.095 * glide) * sin(4.37 * t)
  const color = fade(0xfff6df, birdColors[h.variant % 4] || cream, 0.32)
  at(
    0,
    y,
    0,
    -0.053,
    -0.119 * cos(t * 1.51),
    (0.148 - 0.1 * glide) * sin(t * 1.72),
    () => gull(t, color, glide, river),
    0.98
  )
  if (river) trailingSkimmers(t, y, z, color)
}
// Young birds follow a few wingbeats behind. They climb clear before
// the crossing and continue overhead even if the adult hits the Aura.
export function trailingSkimmers(t, y, z, color) {
  for (const a of signs) {
    const up = step(-48 + 5 * a, -5, z),
      u = t + a * 0.336
    const dy = 1.041 + 0.146 * a + 0.124 * sin(3.83 * u) + 3.119 * up
    at(
      a * (0.724 + 0.337 * up),
      y + dy,
      -2.202 + a * 0.663,
      -0.052 - 0.199 * sin(PI * up),
      a * 0.171,
      -a * 0.211 * sin(3.76 * u),
      () => gull(u * 1.15, color, 0.14, true, true),
      0.563
    )
  }
}

// Some surfers in the line-up are holding station on broad paddleboards.
// Weight moves over the buried blade. Both feet stay on the same deck
// and both hands follow the shaft as it feathers through the water.
export function standingBoarder(v, t, signal, k, fling) {
  const a = v === 2 ? -1 : 1,
    phase = t * 2.17,
    brace = sin(phase)
  const paint = riverSuits[v],
    skin = beachSkins[(v + 3) % 6],
    dark = 0x163341
  if (!fling) at(0, 0, 0, 0, 0, 0, () => riderFoil(paint, k), 1.25, 1.66, 1)
  const hip = [a * (0.051 + 0.039 * brace), 0.924 - 0.039 * cos(2 * phase) - 0.056 * signal, -0.047]
  const torso = 0.164 + 0.094 * cos(phase),
    roll = -a * (0.111 + 0.101 * brace)
  const frame = jointFrame(M, ...hip, torso, 0, roll)
  const hand = [a * (0.121 + 0.042 * brace), 1.693 - 0.066 * signal, 0.448 + 0.103 * cos(phase)]
  const tip = [a * (0.784 + 0.077 * brace), -0.264, 0.493 * brace + 0.083]
  const grip = mixPoint(hand, tip, 0.335)
  rod(hand, tip, 0.037, graphite, 1, 7, 6.28)
  rod([hand[0] - 0.077, hand[1], hand[2]], [hand[0] + 0.077, hand[1], hand[2]], 0.05, ink)
  const blade = mixPoint(hand, tip, 0.88)
  const dx = hand[0] - tip[0],
    dy = hand[1] - tip[1],
    dz = hand[2] - tip[2]
  at(...blade, atan2(dz, Math.hypot(dx, dy)), 0, -atan2(dx, dy), () =>
    at(0, 0, 0, 0, 0.51 * brace, 0, () => {
      draw(crown, 0, 0, 0, 0.226, 0.563, 0.051, paint, 4.03)
      draw(crown, 0, -0.029, 0, 0.178, 0.321, 0.058, linen, 4.03)
    })
  )
  at(...hip, torso, 0, roll, () => {
    draw(shortsWaist, 0, 0, 0, 1, 1, 1, dark, 3.63)
    draw(shirt, 0, 0.293, 0, 0.533, 0.637, 0.347, dark, 3.63)
    draw(shirt, 0, 0.311, 0.002, 0.575, 0.529, 0.414, paint, 3.62)
    draw(waveStripe, 0, 0.311, 0.002, 0.575, 0.529, 0.414, linen, 3.62)
    at(0, 0.771, 0, -torso, 0.208 * brace, -roll, () => {
      guestHead(0, 0, skin, 0x3c2118, linen, k)
      if (fling) startledFace(0, 0, fling.cry)
    })
  })
  for (const b of signs) {
    const C = [b * 0.168, 0.153, b * a * 0.163],
      A = [hip[0] + b * 0.103, hip[1], hip[2]]
    if (fling) fling.leg(b, C)
    const B = bendJoint(A, C, [b * 0.21, 0, 1], 0.429, 0.443)
    rod(A, B, 0.204, dark, 0.738, 9, 3.63)
    rod(B, C, 0.152, dark, 0.623, 8, 3.65)
    beachOval(...B, 0.166, 0.169, 0.166, dark, 3.63)
    guestFoot(C[0], fling ? C[1] - 0.069 : 0.084, C[2], dark)
    const upper = mount(frame, b * 0.216, 0.489, 0),
      wrist = b === a ? grip : hand
    const elbow = bendJoint(upper, wrist, b === a ? [b, 0.18, -0.57] : [b, -0.49, 0.53], 0.334, 0.342)
    guestArm(upper, elbow, wrist, dark, skin, k)
  }
}
// Both the broken pier section and the log settle onto the local wave
// plane. The off-axis samples follow a yawing piece through the crest.
export function riverDebris(h, x, z, t, k) {
  const log = h.activity === 'log',
    yaw = 0.139 * sin(h.s) + 0.085 * sin(t * 0.43)
  const p = (u, v) => boreLevel(x + cos(yaw) * u + sin(yaw) * v, z - sin(yaw) * u + cos(yaw) * v)
  const l = p(-0.878, 0),
    r = p(0.878, 0),
    b = p(0, 0.35),
    f = p(0, -0.35)
  const pitch = atan2(f - b, 0.7) + 0.031 * cos(0.72 * t),
    roll = atan2(r - l, 1.756) + 0.02 * sin(0.63 * t)
  const y = (l + r + b + f + 3 * p(0, 0)) / 7
  at(0, y, 0, 0, yaw, 0, () =>
    at(0, 0, 0, pitch, 0, roll, () => {
      if (!log) return looseTimber(h, t, k)
      // Pale breaks in the bark and a splintered branch replace painted
      // safety stripes on a natural, tide-borne piece of mangrove.
      const bark = 0x81472b,
        wood = 0xdfa45e
      modelPart(1)
      rod([-1.13, 0.111, 0], [0.293, 0.145, -0.051], 0.506, bark, 0.893, 11, 3.04)
      modelPart(2)
      rod([0.265, 0.145, -0.051], [1.18, 0.161, 0.019], 0.453, 0x995435, 0.84, 10, 3.06)
      modelPart(1)
      rod([-0.66, 0.21, 0.01], [-0.517, 0.408, 0.032], 0.209, bark, 0.779, 9, 3.04)
      modelPart(3)
      rod([-0.517, 0.408, 0.032], [-0.248, 0.574, 0.186], 0.176, bark, 0.663, 8, 3.04)
      rod([-0.301, 0.536, 0.157], [-0.232, 0.589, 0.201], 0.122, wood, 0.88, 8, 3.11)
      rod([-0.545, 0.39, 0.021], [-0.68, 0.55, -0.124], 0.12, 0x764327, 0.395, 7, 3.04)
      modelPart(2)
      rod([0.568, 0.17, 0.062], [0.737, 0.321, 0.306], 0.164, bark, 0.773, 8, 3.04)
      for (const a of signs) {
        const x = a < 0 ? -1.13 : 1.18,
          y = a < 0 ? 0.111 : 0.161
        modelPart(a < 0 ? 1 : 2)
        rod([x - 0.02 * a, y, 0], [x + 0.023 * a, y, 0], a < 0 ? 0.423 : 0.315, wood, 0.969, 11, 3.11)
      }
      modelPart(1)
      if (k > 0.001)
        for (let j = 0; j < 8; j++) {
          const m = 0.38 + j * 1.371,
            u = -0.685 + j * 0.091,
            r = 0.241 - (0.021 * j) / 7
          const spot = (x, r) => [x, 0.136 + 0.024 * x + r * cos(m), -0.041 - 0.033 * x + r * sin(m)]
          rod(
            spot(u - 0.303, r),
            spot(u + 0.212, r - 0.019),
            k * (j % 3 ? 0.051 : 0.069),
            j % 3 ? 0x64331f : wood,
            0.39,
            6,
            3.06
          )
        }
    })
  )
  modelPart(0)
  if (k)
    for (const a of signs)
      for (let j = 0; j < 6; j++) {
        const q = mod(t * 0.376 + j * 0.319 + a * 0.14, 1)
        const u = a * (0.964 + 0.208 * sin(q * PI)),
          v = 0.409 - 0.83 * q
        const r = 0.088 * k * sin(q * PI)
        if (r > 0.003) draw(gem, u, boreLevel(x + u, z + v) + 0.035, v, 1.76 * r, r, r * 2.19, linen, 1.88)
      }
}

// A family's snorkelling kit on a woven mat. Stacked tubes leave the
// same jump window as the cooler or castle elsewhere on the strand.
export function poolKit(c) {
  box(0, 0.018, 0, 2.119, 0.036, 1.338, linen, 3.63)
  for (let a of signs) for (let j = 0; j < 2; j++) box(a * (0.817 + 0.112 * j), 0.038, 0, 0.071, 0.006, 1.333, c, 3.62)
  const tubes = [0xf5892c, 0xffefc6, 0xe44b23]
  for (let j = 0; j < 3; j++) {
    const x = 0.462 + 0.029 * sin(j * 2),
      y = 0.144 + 0.211 * j
    modelPart(4 + j)
    at(x, y, -0.041, half, 0, 0, () => draw(inletRing, 0, 0, 0, 1.192, 1.192, 1.277, tubes[j], 4.03))
    cyl(x + 0.417, y + 0.073, 0.074, 0.06, 0.074, navy, 1, 6, 4.03)
  }
  for (const a of signs)
    at(-0.558 + a * 0.198, 0.073, 0.122, 0, a * 0.098, 0, () => {
      modelPart(a < 0 ? 1 : 3)
      round(0, 0.003, 0.116, 0.261, 0.07, 0.754, 0.031, c, 4.17)
      round(0, 0.049, -0.209, 0.199, 0.132, 0.346, 0.043, graphite, 4.23)
      round(0, 0.113, -0.237, 0.131, 0.032, 0.186, 0.014, ink)
      for (const b of signs) rod([b * 0.098, 0.05, -0.122], [b * 0.119, 0.041, 0.463], 0.028, linen, 1, 7, 4.03)
    })
  modelPart(2)
  beachBall(-0.56, 0.214, -0.46, 0.356)
}
