'use strict'
import {
  at,
  box,
  clamp,
  cos,
  cyl,
  draw,
  fade,
  geomDetail,
  half,
  max,
  mix,
  rod,
  round,
  sin,
  sqrt,
  step,
  transform
} from './render.js'
import { form } from './models.js'
import { cream, signs } from './route.js'
import { mixPoint } from './motion.js'
import { navy } from './rider.js'
import { inlineWheels } from './vehicles.js'
import { graphite } from './crossings.js'
import { surfFootYaw } from './surf.js'
import { iceBlade } from './travel.js'
// Build rigid attachment frames in course space. A board or vehicle can
// scale during a transfer, but the boot and its ankle joint keep their size.
export function jointFrame(parent, x, y, z, rx = 0, ry = 0, rz = 0) {
  const old = M
  M = parent
  const frame = transform(x, y, z, rx, ry, rz)
  M = old
  return frame
}
export function axisOf(frame, i) {
  return [frame[i], frame[i + 4], frame[i + 8]]
}
export function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}
export function cross3(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}
export function unit3(v) {
  const k = 1 / max(0.00000001, sqrt(dot3(v, v)))
  return [k * v[0], k * v[1], k * v[2]]
}
export function frameAxes(X, Y, Z, P) {
  return [X[0], Y[0], Z[0], P[0], X[1], Y[1], Z[1], P[1], X[2], Y[2], Z[2], P[2]]
}
// A swing about the shortest arc from the old up axis to the shin.
// Transporting the side axis with it keeps the laces facing the toes.
function cuffFrame(sole, knee) {
  const pos = axisOf(sole, 3)
  const up = unit3([knee[0] - pos[0], knee[1] - pos[1], knee[2] - pos[2]])
  const old = axisOf(sole, 1),
    side = axisOf(sole, 0)
  const cosAngle = dot3(old, up)
  if (cosAngle < -0.99999) return frameAxes(side, up, cross3(side, up), pos)
  const k = dot3(side, up) / (1 + cosAngle)
  const X = side.map((x, i) => x - k * (old[i] + up[i]))
  return frameAxes(X, up, cross3(X, up), pos)
}
export function inlineAngles(m, a) {
  const u = m.glide || 0,
    p = u ? m.blades[a > 0 ? 1 : 0] : null
  const yaw = p ? mix(0.145, p[4], u) : 0.145
  const edge = p ? p[5] * u * (1 - 0.797 * m.effort) : 0
  return [m.r.yaw - a * yaw * (1 - m.duck), a * edge - 0.195 * m.turn]
}
export function soleFrame(m, o, a, B, C, angle, binding, seated, quad) {
  const g = m.gear,
    air = o.swim + o.fly * (1 - binding)
  const yaw = 0.057 * m.turn + a * 0.03 - m.sprint * (0.36 * m.drive + 0.115 * m.push)
  const stance = jointFrame(g.track, 0, 0, 0, angle, yaw, 0)
  // Blend the bases before orthogonalizing. Both free-flight and track
  // bases already share the same toe pitch, even during a half turn.
  let X = axisOf(stance, 0),
    Y = axisOf(stance, 1)
  function align(frame, t) {
    const side = unit3(axisOf(frame, 0))
    let weight = t
    if (binding > 0 && binding < 1 && !o.wild) {
      // Swing each toe at uniform angular speed through the quarter turn.
      const arc = Math.acos(clamp(dot3(X, side), -0.9999, 0.9999))
      const a = sin(t * arc),
        b = sin((1 - t) * arc)
      weight = a / (a + b)
    }
    X = mixPoint(X, side, weight)
    Y = mixPoint(Y, unit3(axisOf(frame, 1)), t)
  }
  if (air > 0) align(jointFrame(M, 0, 0, 0, angle, -a * 0.076, 0), air)
  if (o.inline > 0) align(jointFrame(g.track, 0, 0, 0, angle, ...inlineAngles(m, a)), o.inline)
  if (binding > 0)
    align(
      g.freeFeet
        ? g.freeFeet[a > 0 ? 1 : 0]
        : jointFrame(g.deck, 0, 0, 0, 0, g.surfboard ? surfFootYaw(a) : bindingYaw(a, o.snow), 0),
      binding
    )
  if (g.pegs) align(g.pegs.frame, g.lock)
  if (seated > 0) align(g.jet, seated)
  if (quad > 0) align(g.quad, quad)
  if (g.kart) align(jointFrame(g.kart, 0, 0, 0, pedalPitch), kartContact(o))
  const Z = unit3(cross3(X, Y))
  Y = unit3(Y)
  X = cross3(Y, Z)
  const pos = pointInFrame(M, C)
  const sole = frameAxes(X, Y, Z, pos)
  return { sole, cuff: cuffFrame(sole, pointInFrame(M, B)) }
}
export function pointInFrame(frame, p) {
  return [0, 4, 8].map(i => frame[i + 3] + frame[i] * p[0] + frame[i + 1] * p[1] + frame[i + 2] * p[2])
}
export const pedalPitch = 0.374,
  shoeHeight = 0.091
export function bindingYaw(a, snow) {
  return half + (snow ? 0.045 + a * 0.14 : 0.146 + a * 0.214)
}
// Local +Y follows the knee. Only the lower, load-bearing shoe follows
// the contact plane. Instep and padded tongue overlap at the pivot.
export function footwear(m, a, shoe) {
  const old = M
  const wet = step(0.08, 0.91, m.swim),
    leather = fade(0xa44423, 0x16363e, wet)
  const stripe = fade(cream, 0x43beb1, wet),
    rubber = fade(0xc6baa2, 0x1b5659, wet)
  M = shoe.sole
  at(0, -shoeHeight, 0, 0, 0, 0, () => {
    draw(form.sole, 0, -0.012, 0, 1, 1, 1, 0x201d1c, 3.7)
    draw(form.sole, 0, 0.011, 0, 1.012, 0.96, 1.017, rubber, 3.7)
    draw(form.shoe, 0, 0, 0, 1, 1, 1, leather, 4.62)
    const tread = step(0.28, 0.62, geomDetail) * (1 - wet)
    if (tread)
      for (let j = 0; j < 9; j++)
        for (let k of signs) {
          at(k * 0.042, 0.006, -0.181 + j * 0.033, 0, 0.46 * k, 0, () =>
            box(0, 0, 0, 0.068 * tread, 0.014 * tread, 0.018 * tread, j % 3 ? 0x61341e : 0x9f5934)
          )
        }
    for (let s of signs) {
      rod([s * 0.086, 0.084, -0.153], [s * 0.085, 0.119, 0.053], 0.021, stripe, 1, 7)
      rod([s * 0.063, 0.13, -0.181], [s * 0.042, 0.169, -0.088], 0.019, leather, 1, 6)
      if (tread) for (let i = 0; i < 4; i++) box(s * 0.087, 0.064, -0.171 + i * 0.063, 0.012, 0.032, 0.009, rubber)
    }
    for (let j = 0; j < 3; j++) {
      const y = 0.135 + 0.014 * j,
        z = -0.177 + 0.029 * j
      rod([-0.051, y + 0.01, z], [0, y + 0.017, z + 0.012], 0.012, stripe, 1, 6)
      rod([0, y + 0.017, z + 0.012], [0.051, y + 0.01, z], 0.012, stripe, 1, 6)
    }
  })
  if (m.ice > 0.002) at(0, -0.099, 0, 0, 0, 0, () => iceBlade(m.gear, a), m.inline)
  else if (m.inline > 0.027) {
    // A fixed wheelbase slides down out of the boot. Wheel radius and
    // axle spacing stay constant even on the first frame of contact.
    const deploy = m.inline * step(0.027, 0.64, m.inline)
    const old = occlusion
    occlusion = 1 - (1 - old) * step(0, 0.317, deploy)
    at(0, 0.055 - 0.154 * deploy, 0, 0, 0, 0, inlineWheels)
    occlusion = old
  }
  const fin = step(0.482, 0.91, m.swim) * (m.submerge ?? 1)
  if (fin > 0) swimFin(a, fin)
  M = shoe.cuff
  draw(form.collar, 0, 0, 0, 1, 1, 1, leather, 4.62)
  cyl(0, 0.135, 0, 0.187, 0.024, 0x27272a, 1, 20, 3.66)
  cyl(0, 0.147, 0, 0.128, 0.003, 0x121419, 1, 20, 3.66)
  cyl(0, 0.124, 0, 0.19, 0.014, leather, 1, 20, 3.7)
  round(0, 0.066, 0.089, 0.133, 0.083, 0.039, 0.019, fade(0x923819, 0x19343e, wet), 3.68)
  round(0, 0.093, 0.108, 0.084, 0.024, 0.011, 0.005, stripe)
  box(0, 0.13, 0.093, 0.034, 0.079, 0.013, navy)
  round(0, 0.093, -0.084, 0.104, 0.116, 0.029, 0.012, leather, 3.69)
  for (let j = 0; j < 2; j++)
    rod([-0.057, 0.072 + j * 0.03, -0.101], [0.057, 0.072 + j * 0.03, -0.101], 0.012, stripe, 1, 6)
  M = old
}
// A full foot pocket, flexible blade and two edge rails. Each section
// starts at the previous tip. Distal sections lag the ankle on reversal.
function swimFin(a, t) {
  const phase = kickPhase(a)
  // The pocket seats against the toe while nested blade sections slide out.
  const length = 0.101 * (0.24 + 0.76 * t)
  const old = occlusion
  occlusion = 1 - (1 - old) * step(0, 0.436, t)
  at(0, -0.048, -0.159, 0, 0, 0, () => {
    round(0, 0.013, -0.007, 0.21, 0.135, 0.215, 0.055, 0x193e45, 3.27)
    round(0, 0.032, 0.026, 0.214, 0.135, 0.052, 0.025, 0x358e8a, 3.24)
    for (const s of signs) rod([s * 0.086, 0, 0.074], [s * 0.072, 0.079, 0.228], 0.032, graphite, 0.87, 8)
    let y = -0.029,
      z = -0.064,
      w = 0.092
    for (let j = 0; j < 5; j++) {
      const u = (j + 1) / 5
      const pitch = 0.085 + (0.044 + 0.173 * u) * cos(phase - 1.26 * u)
      const nextY = y + length * sin(pitch),
        nextZ = z - length * cos(pitch)
      const width = 0.092 + 0.049 * sin(1.94 * u)
      at(0, (y + nextY) * 0.5, (z + nextZ) * 0.5, pitch, 0, 0, () => {
        round(0, 0, 0, w + width, 0.026, length + 0.007, 0.009, 0x184650, 3.27)
        box(0, 0, 0, 0.082, 0.03, length + 0.002, 0x14313b, 3.21)
      })
      for (const side of signs)
        rod([side * w, y, z], [side * width, nextY, nextZ], 0.022, j === 4 ? 0xf29b26 : 0x35acaa, 1, 7, 3.26)
      y = nextY
      z = nextZ
      w = width
    }
  })
  occlusion = old
}
export function kickPhase(a) {
  return 6 * time + a * half
}
// The contact point is the middle of the grip. Curl the fingers around
// its axis and let the wrist enter from the elbow side.
export function closedGrip(Q, E, a, m) {
  const g = m.gear,
    grip = g.control
  if (!grip) return
  const { frame, index, t } = grip
  const X = unit3(axisOf(frame, index)),
    center = pointInFrame(M, Q)
  const arm = unit3(axisOf(jointFrame(M, ...E), 3).map((v, i) => v - center[i]))
  let Z = cross3(X, arm)
  if (dot3(Z, Z) < 0.0001) Z = axisOf(frame, index === 1 ? 0 : 2)
  Z = unit3(Z)
  const Y = cross3(Z, X),
    old = M
  M = frameAxes(X, Y, Z, center)
  at(
    0,
    0,
    0,
    0,
    0,
    0,
    () => {
      round(0, 0.035, 0.005, 0.132, 0.094, 0.121, 0.042, navy, 4.63)
      for (let j = -1.5; j < 2; j++) {
        const x = j * 0.03
        rod([x, 0.044, 0.04], [x, -0.032, 0.043], 0.035, 0x333635, 1, 8, 4.62)
        rod([x, -0.032, 0.043], [x, -0.053, -0.013], 0.034, navy, 1, 8, 4.62)
      }
      rod([-a * 0.056, 0.042, -0.03], [-a * 0.023, -0.012, -0.056], 0.049, navy, 1, 9, 4.62)
    },
    t
  )
  M = old
}

export function kartContact(o) {
  return step(0.3, 5.9, o.f) * step(-5.3, -9, o.street)
}
export function jetContact(o) {
  return step(2, 8.7, o.c) * step(-3.8, -6, o.dive)
}
export function quadContact(o) {
  return step(2.5, 8, o.shore) * step(-5, -9, o.e)
}
