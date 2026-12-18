'use strict'
import { PI, TAU, abs, atan2, clamp, cos, min, mix, sin, step, transform } from './render.js'
import { tilt } from './route.js'
import { kartContact, kickPhase } from './attachments.js'
import { mixPoint } from './motion.js'
// A kerb hop has the same hang time as the ordinary jump. Its height is
// the ballistic rise under gravity for that interval. Each physical proxy
// follows the same profile, easing back out during the two transfers.
export function jumpHeight(o, normal = 1.97 - 0.33 * (o.fly + o.swim)) {
  if (o.wild || o.studio || !o.kart) return normal
  return mix(normal, 0.917, kartContact(o))
}
export const coastLate = { 1: 'KNIFE EDGE', 3: 'RAIL SLAP', 5: 'FIN SWEEP', 6: 'APEX CHECK', 8: 'CROSS UP' }

// Anticipation, rotation, sighting and correction overlap. Keep the
// angular velocity at the release frame when the player dives early.
export function coastTechnique(k, o, t) {
  const { u, force } = k,
    prone = o.id === 1 || o.id === 5
  const beat = (lo, inAt, outAt, hi) => force * step(lo, inAt, u) * step(hi, outAt, u)
  const wind = beat(0, 0.126, 0.139, 0.394)
  const cast = beat(0.024, 0.329, 0.391, 0.739)
  const hold = beat(0.096, 0.387, 0.571, 0.873)
  const spot = beat(0.391, 0.651, 0.714, 0.938)
  const settle = beat(0.719, 0.866, 0.887, 1)
  let roll = k.v,
    brake = 0
  if (t.abort) {
    const v = t.returning,
      q = clamp((u - 0.029) / 0.873)
    const slope = min(1, q / 0.211, (1 - q) / 0.283) / (0.873 * 0.753)
    const coast = v * (1 - v) ** 2
    roll += (coast * slope * t.abort.duration) / (0.865 - t.from)
    brake = sin(PI * v) ** 2 * step(0.03, 0.27, u)
  }
  return { wind, cast, hold, spot, settle, prone, roll, brake }
}
export function coastTrickFrame(p, o, k) {
  const { a, late, ramp } = k
  const { wind, cast, hold, spot, settle, roll, brake } = k.cue
  const r = p.ride
  let pitch, yaw, bank, pivot
  if (o.id === 1) {
    // Drop one leading edge, let the shoulders pull the hips through
    // and open both arm wings early enough to stop the roll.
    const phase = roll + 0.026 * sin(TAU * roll)
    pivot = 1.551
    bank = -a * (late ? 1.579 * hold - 0.19 * settle : TAU * phase)
    yaw = -a * (0.138 * wind - 0.126 * spot)
    pitch = 0.092 * wind - 0.145 * hold + 0.064 * spot - 0.053 * brake
  } else if (o.id === 5) {
    // Initial resistance, followed by a tighter orbit as the propellers
    // pull the scooter across. A late call only sweeps the fins through.
    const phase = roll - 0.049 * (1 - cos(TAU * roll))
    pivot = 1.609
    bank = -a * (late ? 0.868 * hold - 0.103 * settle : TAU * phase)
    yaw = -a * (0.189 * cast - 0.211 * spot)
    pitch = -0.157 * wind + 0.198 * hold - 0.09 * spot - 0.093 * brake
  } else if (o.id === 3) {
    // Unload the bow, send the stern out once and let the outside
    // sponson meet the water just before the hull comes level.
    pivot = 0.512 + r.heave
    pitch = 0.147 * wind - 0.107 * cast + 0.104 * spot - 0.066 * brake
    yaw = -a * ((late ? 0.46 : 0.917) * cast - 0.113 * wind - 0.186 * spot)
    bank = -a * ((late ? 0.529 : 0.387) * hold + 0.221 * spot + 0.172 * settle - 0.074 * wind - 0.106 * brake)
  } else if (o.id === 6) {
    // The rigid rear axle lifts one tyre first. Correct the angle of
    // attack before turning the wheel back into line with the kerb.
    pivot = 0.351
    pitch = 0.057 * wind - 0.079 * spot + 0.031 * settle
    yaw = -a * ((late ? 0.243 : 0.329) * cast - 0.106 * spot)
    bank = a * (0.159 * wind + 0.107 * cast - 0.079 * spot + 0.031 * settle - 0.04 * brake)
  } else {
    // Pull the machine across the jump, stay above the outside foot
    // and unwind the steering as the back wheels come underneath.
    pivot = 0.654
    pitch = 0.104 * wind - 0.162 * hold + 0.062 * settle - 0.118 * brake
    yaw = -a * ((late ? 0.577 : ramp ? 0.793 : 0.675) * cast - 0.147 * wind - 0.124 * spot)
    bank = a * ((late ? 0.326 : ramp ? 0.664 : 0.521) * hold - 0.082 * spot - 0.115 * brake)
  }
  pivot += p.jump * jumpHeight(o)
  const grade = tilt(o.s)
  M = transform(p.x, 0, 0, grade, 0, 0)
  M = transform(0, pivot, 0, pitch, yaw, 0)
  M = transform(0, 0, 0, 0, 0, bank)
  M = transform(0, -pivot, 0, -grade, 0, 0)
  M = transform(-p.x, 0, 0)
}
export function coastTrickBody(m, o, k) {
  const { a, cue } = k
  const { wind, cast, hold, spot, settle, brake } = cue
  const r = m.r
  let rack
  if (o.id === 1) {
    m.yaw *= 1 - 0.77 * hold
    m.pelvis += a * (0.061 * cast - 0.086 * spot)
    m.shoulder += a * (0.198 * wind - 0.129 * hold + 0.092 * spot)
    m.roll = m.roll * (1 - 0.663 * hold) - a * (0.239 * wind - 0.167 * spot)
    m.lean += 0.077 * wind - 0.182 * hold + 0.066 * spot
    m.look = -a * (0.383 * wind - 0.289 * spot)
    m.neckLift = 0.117 * spot
    return
  }
  if (o.id === 5) {
    m.yaw += a * (-0.189 * wind + 0.124 * spot)
    m.shoulder += a * (-0.211 * cast + 0.139 * spot)
    m.roll += a * (0.164 * wind - 0.134 * hold + 0.186 * spot)
    m.lean += 0.135 * wind - 0.156 * cast + 0.083 * spot
    m.look = -a * (0.276 * wind - 0.324 * spot)
    m.neckLift = 0.108 * spot
    // Hold both grips on the actual DPV. The leading wrist pulls in
    // first. Straighten the scooter before the fins finish the kick.
    const pull = 0.71 * cast + 0.402 * spot,
      steer = cast - 0.546 * spot
    cue.arm = {
      x: a * 0.021 * steer,
      y: 1.207 - 0.123 * pull,
      z: -0.273 - 0.196 * pull,
      pitch: 0.129 * cast,
      roll: -a * 0.118 * steer,
      yaw: a * 0.091 * steer
    }
    return
  }
  if (o.id === 3) {
    const brace = brake * (0.417 + 0.583 * step(0, 0.341, m.duck))
    m.hips += 0.142 * wind + 0.124 * cast + 0.089 * brace - 0.017 * spot
    m.cycleBack = 0.097 * brace
    m.lean += 0.163 * brace
    m.pelvis += a * (0.063 * cast - 0.079 * spot)
    m.roll += a * (0.173 * hold + 0.152 * spot - 0.079 * settle)
    m.shoulder += a * (0.174 * cast - 0.162 * spot)
    m.lean -= 0.217 * wind + 0.172 * hold + 0.163 * spot
    rack = a * (0.407 * wind - 0.713 * cast + 0.549 * spot - 0.142 * settle)
  } else if (o.id === 6) {
    // Let the wheel travel under the shoulders. Rolling the whole
    // torso again with the chassis would put a shoulder on the knee.
    const grip = step(0, 0.104, k.u) * step(1, 0.81, k.u) * (1 - k.back)
    m.pelvis += a * (0.015 * wind - 0.013 * spot)
    m.roll = mix(m.roll, -0.104 * m.turn, grip) - a * (0.081 * wind + 0.068 * cast - 0.073 * spot)
    m.shoulder += a * (0.077 * wind - 0.128 * cast + 0.107 * spot)
    m.lean += 0.077 * wind + 0.039 * cast - 0.026 * hold - 0.043 * settle
    rack = a * (0.419 * wind - 0.742 * cast + 0.517 * spot - 0.191 * settle)
  } else {
    m.hips += 0.061 * wind + 0.049 * hold - 0.037 * settle
    m.pelvis += a * (0.053 * hold - 0.043 * spot)
    m.roll -= a * (0.139 * wind + 0.237 * hold - 0.061 * spot)
    m.shoulder -= a * (0.143 * cast - 0.118 * spot)
    m.lean -= 0.176 * wind + 0.234 * hold + 0.152 * spot
    rack = a * (0.207 * wind - 0.871 * cast + 0.361 * spot - 0.088 * settle)
  }
  m.look = -a * (0.182 * wind - 0.268 * hold - 0.359 * spot)
  m.neckLift = 0.068 * spot
  // One pose-local steering value drives the tyre angles, steering
  // mechanism and both grip targets. The lane springs stay independent.
  m.r = { ...r, steer: clamp(r.steer * (1 - 0.514 * hold) + rack + 0.112 * a * brake, -1, 1) }
}
export function coastTrickBoot(m, o, a, C, angle) {
  const { cue: k, a: dir, late } = m.air
  const { wind, cast, hold, spot, settle } = k
  const side = dir * a
  if (o.id === 1) {
    const pull = side * (0.117 * wind - 0.085 * hold + 0.133 * spot)
    C[0] += a * (0.064 * cast + 0.039 * spot)
    C[1] += pull + 0.062 * hold
    C[2] -= 0.087 * hold + 0.048 * abs(pull)
  } else {
    // The thigh initiates a scissor. Its toe reverses last, just after
    // the opposite knee has started the recovery stroke.
    const reach = (late ? 0.113 : 0.061) * hold
    const y = side * (0.274 * cast - 0.311 * spot + 0.127 * settle)
    const spread = 0.044 * hold + 0.087 * cast
    C[0] += a * spread
    C[1] += y - 0.043 * hold
    C[2] -= reach + 0.148 * abs(y)
  }
  return { C, angle }
}
// The soles follow the solved shins. Once the knees straighten the
// existing foot stroke takes over, with a little lag at the blade tip.
export function coastFinPitch(m, o, a, B, C, angle) {
  const { u, back } = m.air
  const foot = step(0, 0.273, u) * step(1, 0.71, u) * (1 - back)
  const trim = o.id === 5 ? 0.124 + 0.107 * sin(kickPhase(a) - 0.89) : 0.219
  return mix(angle, -PI - atan2(C[1] - B[1], C[2] - B[2]) + trim, foot)
}
export function coastTrickGrip(m, o, a, hand, elbow) {
  const { a: dir, cue: k, force, u } = m.air,
    inside = a === dir
  const { wind, hold, spot } = k
  if (o.id === 1) {
    const tuck = inside ? wind + 0.836 * hold : spot
    const catchUp = inside ? spot : wind
    const weight = step(0, 0.168, u) * step(0.991, 0.799, u) * force
    const target = [a * (0.949 - 0.172 * tuck), 0.576 - 0.273 * tuck + 0.049 * catchUp, -0.185 * tuck + 0.063 * catchUp]
    hand = mixPoint(hand, target, weight)
    elbow = mixPoint(elbow, [a * 0.142, -0.769, 0.481], weight)
  } else if (o.id === 8) {
    // Stay wide at the bend as the knee rises toward the lowered grip.
    const pressure = step(0, 0.173, u) * step(0.976, 0.733, u) * force
    elbow = mixPoint(elbow, [a * 1.693, 0.168, 0.724], pressure)
  }
  return { hand, elbow }
}
