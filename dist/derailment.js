'use strict'
import { releaseGas } from './volumes.js'
import { TAU, abs, at, box, cam, clamp, cos, exp, floor, max, rod, round, sin, step } from './render.js'
import { bayLevel, cream, height, mod, section, signs, tilt } from './route.js'
import { pointInFrame } from './attachments.js'
import { carbon } from './coast.js'
import { graphite } from './crossings.js'
import { drawPieces, impactLocal, pieceCenter } from './deflection.js'
// Look ahead along the upward arc. There is room to roll a carriage out
// over the sea on the open viaduct. Under a platform, shade fins or a
// crossing it comes apart along the doors, bogies and cab bulkhead.
export function railCovered(q) {
  const sec = section(q.nose),
    f = line.forks.get(sec.start)
  const bridge = f?.event[1]?.s ?? f?.event[0]?.s ?? Infinity
  const from = q.nose - 1,
    to = q.nose + 13 + 0.552 * speed
  if (q.h.coach || q.d - q.nose > 1.36) return true
  if (f?.choice === 1 && from < f.to && to > f.from) return true
  if (from < bridge + 4 && bridge - 4 < to) return true
  for (let s = sec.start + 240 * floor((from - sec.start) / 240); s < to; s += 240) {
    const gallery = s + 45,
      stop = s + 85
    if (from < gallery + 30 && to > gallery - 13 && (bridge - gallery < -21 || bridge - gallery > 38)) return true
    if (from < stop + 6 && to > stop - 5 && abs(bridge - stop) > 27) return true
  }
  return false
}

// Capture the same glass, operator, headlights, stripes and wheels that
// were visible at the instant of contact. Each wheel gets its own pivot.
const carriage = { cab: 0, tail: 1, frame: 2, body: 3, vents: 4, port: 5, starboard: 6, coach: 7, bellows: 8, axle: 9 }
export function railPart(x, y, z) {
  const c = carriage
  if (z < -9.35) return c.coach
  if (z < -9.15) return c.bellows
  if (abs(abs(x) - 0.799) < 0.169 && y < 0.931 && y > 0.283 && z < -1.082)
    return c.axle + 2 * Math.round((-z - 1.36) / 2.03) + (x > 0 ? 1 : 0)
  if (z > -1.52) return c.cab
  if (z < -8.81) return c.tail
  if (abs(x) > 1) return x < 0 ? c.port : c.starboard
  return y < 0.89 ? c.frame : y > 3.36 ? c.vents : c.body
}

// A set of flanged wheels leaves its hangers before the body rolls.
// The near pair skips on the steel at 174 and 281 ms, in time with the
// two notes in the carriage sound. Bounce on the same grade as the rails.
function railWheels(q, t) {
  const { parts, burst } = q
  const fade = occlusion,
    pass = layer
  const pairs = burst ? 4 : 1,
    pitch = tilt(q.nose),
    c = cos(pitch),
    b = sin(pitch)
  for (let i = 0; i < pairs; i++)
    for (const a of signs) {
      const wheels = parts[carriage.axle + i * 2 + (a > 0 ? 1 : 0)]
      if (!wheels) continue
      const u = t - 0.013 * i
      const scatter = sin(q.nose + i * 12.67 + a * 1.527)
      const hit = (a === q.side ? 0.174 : 0.281) + i * (0.037 + 0.028 * scatter)
      const age = max(0, u),
        gap = max(0, age - hit)
      const h = gap ? max(0, gap * (6.1 - 16.5 * gap)) : age * (hit - age) * (32 + 16 * scatter)
      // Use the recorded hub as the pivot. On a crest the axle was
      // already displaced relative to the nose when the Aura opened.
      const x = 0.799 * a,
        hub = wheels.find(v => abs(v.m[v.p + 3] - x) < 0.001)
      const [, y, z] = pieceCenter(hub || wheels[0])
      const station = q.nose - b * y - c * z
      const seat = height(q.nose) + c * y - b * z - bayLevel(station)
      const pace = 1 - exp(-6.34 * age)
      const spread = clamp(q.x + x + a * (2.965 + 0.28 * i + 0.71 * scatter) * pace, -4.39, 4.39)
      const s = station + (D - q.d) * exp(-(0.81 + 0.14 * scatter) * age) + (2.17 + 0.764 * scatter) * pace
      const near = D - s
      occlusion = max(step(0.422, 0.617, t), step(cam.z - 3.59, cam.z - 0.76, near))
      if (occlusion >= 1) continue
      at(q.x, bayLevel(s) - trackY, near, 0, 0, 0, () => {
        at(
          spread - q.x,
          seat + h,
          0,
          pitch - 24 * age,
          a * (1.2 * pace + 3.57 * gap),
          a * 0.482 * sin(17 * gap),
          () => {
            at(-x, -y, -z, 0, 0, 0, () => drawPieces(wheels))
            // The bright machined face is on the inboard side of the wheel.
            rod([-0.096 * a, 0, 0], [-0.128 * a, 0, 0], 0.508, 0x9b9086, 1, 16, 6.51)
            rod([-0.124 * a, 0, 0], [-0.174 * a, 0, 0], 0.288, graphite, 1, 12, 6.29)
            for (let j = 0; j < 5; j++) {
              const r = (TAU * j) / 5,
                b = 0.186 * cos(r),
                d = 0.186 * sin(r)
              rod([-0.12 * a, b, d], [-0.139 * a, b, d], 0.064, carbon, 1, 6)
            }
          }
        )
        if (gap > 0 && gap < 0.126 && i === 0) {
          layer = 2
          const f = gap / 0.126
          occlusion = max(occlusion, step(0.49, 1, f))
          for (let j = 0; j < 6; j++) {
            const xx = spread - q.x - f * a * (0.164 + 0.177 * j),
              y = 0.296 + f * (0.876 + 0.078 * j - 1.01 * f),
              z = 1.402 * f
            rod(
              [xx, y, z],
              [xx - a * 0.17, y + 0.149 * (1 - f), z - 0.187],
              0.023,
              j % 2 ? 0xffc15d : cream,
              0.21,
              5,
              8.043
            )
          }
          layer = pass
        }
      })
    }
  occlusion = fade
}

function railLaunch(q, t) {
  const { parts } = q,
    c = carriage,
    old = occlusion
  const lift = t * (15.87 - 8.21 * t),
    advance = D - q.d + 7.39 * (1 - exp(-5.388 * t))
  const roll = t * (1.18 + 3.31 * t),
    turn = 1.84 * t
  const sweep = t * (6.98 + 12.1 * t)
  if (t < 1.16)
    impactLocal(q, advance, () => {
      occlusion = step(0.914, 1.16, t)
      at(sweep, 1.84 + lift, -4.217, -0.677 * sin(3.24 * t), turn, -roll, () => {
        at(0, -1.84, 4.217, 0, 0, 0, () => {
          for (let j = 0; j < parts.length; j++) {
            if (!parts[j] || j === c.axle || j === c.axle + 1) continue
            drawPieces(parts[j])
          }
          // The new view exposes the brake gear and the cut end of the
          // axle. Seat the transmission inside the longitudinal beams.
          for (let i = 0; i < 4; i++) {
            const z = -1.36 - i * 2.03
            rod([-0.791, 0.561, z], [0.791, 0.561, z], 0.212, graphite, 1, 10, 6.29)
            round(0, 0.386, z, 0.783, 0.205, 0.48, 0.053, 0x4f4b48, 6.54)
            for (const a of signs) box(a * 0.536, 0.364, z, 0.135, 0.148, 0.931, carbon, 6.29)
          }
          for (const a of signs) {
            box(a * 0.517, 0.31, -4.15, 0.097, 0.05, 7.83, 0x625749, 6.53)
            rod([a * 0.238, 0.274, -0.622], [a * 0.238, 0.274, -7.871], 0.076, 0x805636, 1, 7, 6.51)
          }
        })
      })
      occlusion = old
    })
}

function railSplit(q, t) {
  const { parts, side: a } = q,
    c = carriage,
    was = occlusion
  // The cab and the trailing vestibule move into the two open strips
  // alongside the runner. A side swipe can start partway along the car.
  const deep = max(0, q.d - q.nose),
    flight = 1 - exp(-9 * t)
  const shove = flight * (5.743 + deep)
  const advance = D - q.d + shove
  const y = t * (10.172 - 15.79 * t),
    port = q.x > 0 ? -1 : q.x < 0 ? 1 : a
  const flash = step(0.041, 0.118, t)
  const clear = step(0.323, 0.526, t)
  function cast(j, dx, dy, dz, rx, ry, rz, py, pz, end = clear) {
    if (!parts[j]) return
    const passed = D - q.nose - advance + dz + pz
    occlusion = max(end, step(0.11, 2.91, passed))
    if (occlusion >= 1) return
    const x = clamp(q.x + dx, -3.522, 3.522) - q.x
    impactLocal(q, advance - dz, () => {
      at(x, dy + py, pz, rx, ry, rz, () =>
        at(0, -py, -pz, 0, 0, 0, () => {
          drawPieces(parts[j])
          if (j === c.vents) round(0, 3.388, -4.532, 1.439, 0.112, 6.023, 0.04, 0x95918d, 6.51)
        })
      )
    })
  }
  const kick = port * flight
  cast(c.cab, 3.613 * kick, y, 0.513 * flight, -0.387 * flight, port * 4.06 * t, -port * 3.81 * t, 1.82, -0.551)
  cast(c.tail, -3.49 * kick, 0.52 * y, 1.46 * flight, 2.544 * t, -0.436 * kick, port * 2.61 * t, 1.83, -8.98)
  cast(c.body, 0, 0.27 * y, 0, 0, 0, 0, 1.9, -5.2, flash)
  cast(c.vents, -1.467 * kick, 0.612 * y, 1.617 * flight, -0.043 * flight, 0.11 * kick, 8.46 * t, 3.48, -4.19)
  cast(c.frame, 1.704 * kick, 0.701 * y, -1.31 * flight, 0.037 * flight, 0.119 * kick, 4.085 * t, 0.53, -4.19)
  for (const b of signs) {
    const x = clamp(q.x + b * (1.24 + flight * 2.58), -4.306, 4.306) - q.x
    const j = b < 0 ? c.port : c.starboard
    occlusion = step(0.31, 0.469, t)
    if (parts[j] && occlusion < 1)
      impactLocal(q, advance, () => {
        at(x, 1.911 + 0.694 * y, -4.81, 0.115 * flight, -b * 0.15 * flight, b * 2.48 * t, () => {
          at(-b * 1.24, -1.911, 4.81, 0, 0, 0, () => {
            drawPieces(parts[j])
            if (flash) {
              round(b * 1.149, 2.404, -5.014, 0.118 * flash, 1.151, 7.546, 0.052, 0x22282d, 6.33)
              box(b * 1.108, 1.157, -4.978, 0.071 * flash, 0.944, 7.647, 0x928e86, 6.51)
            }
          })
        })
      })
  }
  // A two-car set has an articulated coupling. The trailing coach kicks
  // the other way a beat later, leaving the broken bellows behind it.
  if (parts[c.coach]) {
    const late = max(0, t - 0.043),
      slip = 1 - exp(-8.4 * late)
    cast(
      c.coach,
      -3.23 * port * slip,
      1.17 * slip,
      0,
      0.042 * slip,
      -0.27 * port * slip,
      0.579 * port * slip,
      1.91,
      -13.5
    )
    cast(c.bellows, 1.17 * kick, 0.766 * y, 5.136 * flight, 7.44 * t, 0.22 * flight, -7 * t, 1.98, -9.225)
  }
  occlusion = was
}

// The release travels along both rails. Short hot cores bloom inside
// slower expanding soot. All light, gas and fragments use scene depth.
export const railHeat = { power: 0, left: [0, 0, 0], right: [0, 0, 0] }
function railBurst(q, t) {
  if (t >= 0.55) return
  const old = occlusion,
    pass = layer
  const burst = q.burst,
    surge = step(0, 0.059, t) * step(0.32, 0.088, t)
  const scale = (burst ? 1.144 : 0.664) * (q.spend ? 1 : 0.68)
  const advance = D - q.d + 3.67 * (1 - exp(-7.1 * t))
  layer = 2
  impactLocal(q, advance, () => {
    if (surge * scale > railHeat.power) {
      railHeat.power = surge * scale
      railHeat.left = pointInFrame(M, [-0.797, 0.827, -0.597])
      railHeat.right = pointInFrame(M, [0.797, 0.827, -0.597])
    }
    const streams = burst ? 7 : 4
    for (let i = 0; i < streams; i++) {
      const a = i % 2 ? 1 : -1,
        u = mod(0.618 * i + q.nose * 0.393, 1),
        v = mod(i * 0.354 + 0.64 * u, 1)
      const age = t - 0.034 - 0.053 * u
      if (age <= 0) continue
      const f = clamp(age / (0.381 + 0.063 * v))
      if (f === 1) continue
      const x = a * (0.554 + 0.617 * v + (1.07 + u) * f),
        y = 0.661 + (0.184 + 0.727 * u) * burst + f * (1.63 + u)
      const size = scale * (1.151 + 0.886 * v) * (step(0, 0.251, f) + f * 0.936)
      const z = 0.447 - 3.38 * u + 0.693 * f
      occlusion = 1 - 0.937 * step(1, 0.394, f)
      releaseGas(x, y, z, size * 1.22, size * (1.06 + 0.51 * f), size * 1.57, f, u, v, true)
    }
    // Glowing rivets keep moving after the flash has burned out.
    for (let i = 0; i < (burst ? 29 : 17); i++) {
      const a = i % 2 ? 1 : -1,
        u = mod(i * 0.37589 + 0.053 * q.nose, 1),
        v = mod(i * 0.6837 + 0.15 * q.nose, 1)
      const age = t - 0.064 - 0.089 * u
      if (age <= 0) continue
      const f = age / (0.162 + 0.153 * v)
      if (f > 1) continue
      const dx = 4 + 9.43 * u,
        x = a * (0.67 + age * dx)
      const vy = 4.16 + 7.47 * v
      const y = 0.411 + age * (vy - 20 * age),
        z = 0.318 + 4.13 * f - 3.11 * v
      const length = 0.012 + 0.027 * u
      occlusion = 1 - 0.983 * step(1, 0.371, f)
      rod(
        [x, y, z],
        [x - a * length * dx, y - length * (vy - 40 * age), z - length * 15],
        0.018 + 0.029 * v,
        i % 3 ? 0xff9232 : 0xffef85,
        0.13,
        5,
        8.044
      )
    }
  })
  layer = pass
  occlusion = old
}
export function railDeflection(q, t) {
  if (q.burst) {
    if (t < 0.526) railSplit(q, t)
  } else railLaunch(q, t)
  if (t < 0.617) railWheels(q, t)
  railBurst(q, t)
}
