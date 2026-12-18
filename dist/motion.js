'use strict'
import { PI, TAU, abs, atan2, clamp, cos, damp, ease, exp, floor, max, min, mix, sin, sqrt, step } from './render.js'
import { sampleKeys } from './models.js'
import { audio } from './sound.js'
import { LANE, mod, tilt } from './route.js'
import {
  airbornePhase,
  bowAngle,
  coastSpring,
  coastWeight,
  jetBank,
  ridingLine,
  roadBend,
  steeringSpeed
} from './handling.js'
import {
  axisOf,
  cross3,
  dot3,
  inlineAngles,
  jetContact,
  jointFrame,
  kartContact,
  kickPhase,
  pedalPitch,
  pointInFrame,
  quadContact,
  shoeHeight,
  soleFrame,
  unit3
} from './attachments.js'
import { runner } from './rider.js'
import { obstacleS } from './traffic.js'
import { airArms, airBody, airLeg, trickMotion } from './air.js'
import { coastFinPitch, jumpHeight } from './coastAir.js'
import { surfFoot, surfRider } from './surf.js'
import { cycleElbow, frontierRidePose, pedalPole } from './travel.js'
import { waterBoostArms, waterBoostPose } from './watersideBoost.js'
import { coastBoostPose, coastDriveArms } from './coastBoost.js'
import { hazardList, obstacleDepth } from './game.js'
// Local motion clips made for this rig. The phase starts at heel strike. Time
// is shared between opposite limbs so changes of pace never restart the gait.
const strideKeys = [
  // travel (z), heel rise, shoe pitch, upper-arm angle, elbow flexion
  [-0.298, 0.019, 0.084, 0.96, 1.43],
  [-0.083, 0.002, -0.002, 0.91, 1.31],
  [0.174, 0.009, -0.093, 0.74, 1.23],
  [0.383, 0.115, -0.472, 0.41, 1.17],
  [0.541, 0.277, -0.897, 0.09, 1.26],
  [0.579, 0.468, -1.19, -0.28, 1.39],
  [0.465, 0.585, -1.33, -0.61, 1.53],
  [0.245, 0.614, -1.36, -0.85, 1.69],
  [0.023, 0.556, -1.21, -0.94, 1.79],
  [-0.153, 0.463, -0.94, -0.84, 1.89],
  [-0.301, 0.352, -0.581, -0.641, 1.9],
  [-0.397, 0.242, -0.31, -0.279, 1.89],
  [-0.437, 0.138, -0.087, 0.142, 1.72],
  [-0.407, 0.067, 0.072, 0.621, 1.55]
]
// Horizontal ankle travel, sole clearance, pitch and two arm angles.
// Pressure travels from the heel to the forefoot before the leg folds.
// The boot pivots around the loaded part of the actual outsole.
const sprintKeys = [
  [-0.234, 0.003, 0.046, 1.11, 1.322],
  [-0.037, 0, 0.002, 1.016, 1.249],
  [0.167, 0, -0.112, 0.777, 1.154],
  [0.369, 0, -0.399, 0.376, 1.132],
  [0.538, 0.009, -0.766, -0.027, 1.238],
  [0.625, 0.074, -1.116, -0.39, 1.411],
  [0.609, 0.202, -1.327, -0.68, 1.608],
  [0.484, 0.32, -1.438, -0.86, 1.784],
  [0.287, 0.365, -1.39, -0.904, 1.941],
  [0.079, 0.326, -1.154, -0.787, 2.023],
  [-0.106, 0.287, -0.831, -0.579, 2.004],
  [-0.258, 0.235, -0.521, -0.271, 1.884],
  [-0.356, 0.166, -0.219, 0.096, 1.754],
  [-0.409, 0.098, -0.013, 0.494, 1.638],
  [-0.418, 0.055, 0.083, 0.819, 1.519],
  [-0.371, 0.022, 0.09, 1.03, 1.427]
].map(([z, gap, t, arm, forearm]) => [z, gap + soleRise(t) - shoeHeight, t, arm, forearm])
function soleRise(t) {
  const s = sin(t),
    c = cos(t),
    r = sqrt(s * s + 0.000061)
  return (
    0.0007 + max(0.09 * c + 0.154 * r - 0.056 * s, 0.08 * c + 0.18 * r - 0.058 * s, 0.053 * c + 0.196 * r - 0.056 * s)
  )
}
function sprintSample(u) {
  return sampleKeys(sprintKeys, u * sprintKeys.length, true)
}

// Each leg sets down under the chest. The wheels roll through the
// outside edge, transfer to the inside edge, and return heel-first.
// Lateral and fore-aft ankle travel, wheel gap, heel pitch, heading,
// lean, and the three coordinates of the counter-swinging wrist.
const inlineKeys = [
  [0.061, -0.198, 0.006, 0, 0.022, -0.081, 0.412, -0.026, 0.267],
  [0.098, -0.184, 0, 0, 0.026, -0.108, 0.391, -0.023, 0.22],
  [0.121, -0.148, 0, 0, 0.041, -0.11, 0.406, 0.003, 0.126],
  [0.151, -0.103, 0, 0, 0.063, -0.079, 0.432, -0.011, -0.029],
  [0.206, -0.038, 0, 0, 0.102, -0.022, 0.438, 0.038, -0.214],
  [0.281, 0.038, 0, 0, 0.139, 0.069, 0.398, 0.127, -0.376],
  [0.396, 0.119, 0, 0, 0.176, 0.179, 0.289, 0.295, -0.504],
  [0.512, 0.192, 0, 0, 0.216, 0.295, 0.206, 0.468, -0.536],
  [0.595, 0.233, 0.005, -0.059, 0.239, 0.394, 0.182, 0.567, -0.515],
  [0.626, 0.269, 0.038, -0.209, 0.25, 0.447, 0.169, 0.596, -0.472],
  [0.58, 0.312, 0.101, -0.347, 0.228, 0.412, 0.201, 0.52, -0.468],
  [0.491, 0.361, 0.152, -0.396, 0.166, 0.346, 0.257, 0.363, -0.471],
  [0.32, 0.305, 0.157, -0.371, 0.089, 0.246, 0.314, 0.212, -0.407],
  [0.171, 0.159, 0.115, -0.318, 0.042, 0.214, 0.371, 0.142, -0.237],
  [0.075, -0.032, 0.057, -0.115, 0.027, 0.052, 0.414, 0.071, -0.033],
  [0.048, -0.159, 0.029, -0.025, 0.021, -0.03, 0.433, 0.009, 0.148]
]
function inlineStroke(m, o, k) {
  const weight = (m.glideHand = k * o.inline * (1 - (o.gather || 0)))
  const u = (m.glide = weight * step(0.84, 0.026, m.duck) * step(0.59, 0.085, m.leap))
  if (!u) return
  const phase = m.r.stroke,
    q = sin(phase),
    c = cos(phase),
    beat = sin(phase * 2)
  const load = u * (1 - 0.648 * m.effort)
  m.blades = [sampleKeys(inlineKeys, (phase * 16) / TAU, true), sampleKeys(inlineKeys, 8 + (phase * 16) / TAU, true)]
  m.lean -= load * (0.284 + 0.029 * beat + m.skim * 0.79)
  m.hips -= load * (0.034 + 0.023 * beat + 0.016 * cos(phase * 2))
  m.pelvis -= load * (0.059 * q + 0.043 * c)
  m.roll += load * (0.121 * q + 0.073 * c)
  m.yaw += load * (0.085 * q - 0.021 * c)
  m.shoulder += load * (0.127 * q + 0.196 * c)
  m.neckLift = 0.097 * load
}

// One asymmetric vault. The lead leg mirrors based on the last planted foot.
// Each row holds lead and trailing ankle (travel, lift, pitch), spine pitch and
// twist, then the path of each wrist in shoulder space.
const vaultKeys = [
  [-0.29, 0.0, 0.08, 0.29, 0.13, -0.31, 0.02, 0.0, 0.35, 0.23, 0.18, 0.35, 0.44, -0.43],
  [-0.23, 0.11, 0.06, 0.51, 0.12, -0.59, 0.1, 0.09, 0.43, 0.29, 0.48, 0.36, 0.68, -0.57],
  [-0.26, 0.43, -0.49, 0.71, 0.22, -0.98, -0.08, 0.21, 0.51, 0.22, 0.55, 0.45, 0.81, -0.63],
  [-0.2, 0.58, -0.86, 0.68, 0.39, -1.2, -0.24, 0.23, 0.61, 0.06, 0.33, 0.57, 0.87, -0.56],
  [-0.12, 0.6, -0.91, 0.53, 0.49, -1.3, -0.39, 0.13, 0.54, -0.06, 0.16, 0.69, 0.77, -0.52],
  [-0.04, 0.56, -0.93, 0.38, 0.57, -1.3, -0.46, -0.01, 0.47, -0.05, 0.09, 0.81, 0.71, -0.34],
  [-0.13, 0.47, -0.69, 0.28, 0.55, -1.2, -0.39, -0.18, 0.51, 0.04, -0.16, 0.88, 0.64, -0.04],
  [-0.35, 0.33, -0.31, 0.23, 0.47, -1.1, -0.25, -0.22, 0.68, 0.24, -0.37, 0.75, 0.55, 0.27],
  [-0.46, 0.21, -0.03, 0.26, 0.36, -0.86, -0.09, -0.14, 0.71, 0.38, -0.19, 0.56, 0.42, 0.43],
  [-0.31, 0.08, 0.08, 0.34, 0.35, -0.61, 0.0, -0.06, 0.55, 0.21, 0.08, 0.49, 0.28, -0.05],
  [-0.09, 0.0, 0.01, 0.13, 0.58, -1.2, -0.1, 0.0, 0.39, 0.11, 0.23, 0.41, 0.61, -0.35]
]
function strideSample(phase) {
  // Periodic time warp has a continuous value and derivative at toe-off.
  const u = TAU * (phase - 0.092),
    rate = 0.27 + 0.15 * step(19, 51, speed)
  const warp = (rate * sin(u)) / (TAU * (1 + 3.8 * (1 - cos(u))))
  return sampleKeys(strideKeys, mod(phase + warp, 1) * strideKeys.length, true)
}
export function mixPoint(a, b, t) {
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
}
// Convert the boot or grip mount to the current joint's unscaled coordinate frame.
export function mount(frame, x, y, z) {
  const p = i => frame[i] * x + frame[i + 1] * y + frame[i + 2] * z + frame[i + 3] - M[i + 3]
  const u = p(0),
    v = p(4),
    w = p(8)
  return [M[0] * u + M[4] * v + M[8] * w, M[1] * u + M[5] * v + M[9] * w, M[2] * u + M[6] * v + M[10] * w]
}
// Analytic two-bone solve. The hint controls the plane of the knee or elbow.
// Reach is clamped just inside extension to prevent flips at the straight pose.
export function bendJoint(a, b, hint, upper, lower) {
  let x = b[0] - a[0],
    y = b[1] - a[1],
    z = b[2] - a[2]
  const d = max(0.00001, Math.hypot(x, y, z)),
    l = clamp(d, abs(upper - lower) + 0.002, upper + lower - 0.002)
  x /= d
  y /= d
  z /= d
  if (l !== d) {
    b[0] = a[0] + x * l
    b[1] = a[1] + y * l
    b[2] = a[2] + z * l
  }
  const dot = x * hint[0] + y * hint[1] + z * hint[2]
  const q = hint[0] - x * dot,
    r = hint[1] - y * dot,
    s = hint[2] - z * dot
  const reach = (l * l + upper * upper - lower * lower) / (2 * l)
  const h = sqrt(max(0, upper * upper - reach * reach)) / max(0.001, Math.hypot(q, r, s))
  return [a[0] + x * reach + q * h, a[1] + y * reach + r * h, a[2] + z * reach + s * h]
}
function cadence() {
  return 1.84 + min(speed, 38) * 0.028
}
// Follow a tangent-continuous line between the lane centres. Keep the
// incoming velocity if the rider changes their mind halfway through a turn.
export function steer(p, o, dt) {
  const prior = p.x,
    prev = p.lineX
  if (p.shift < 1) p.shift = min(1, p.shift + dt / p.pace)
  const t = p.shift,
    v = p.startV * p.pace
  p.lineX = mix(p.from, p.target * LANE, ease(t)) + v * t * (1 - t) ** 2
  p.lineV = p.shift === 1 ? 0 : (p.lineX - prev) / dt
  // Shallow linked turns keep the edge working even on a straight run.
  const phase = elapsed * 3.19 + 0.34 * sin(elapsed * 1.62)
  p.x = p.lineX + 0.264 * o.snow * sin(phase)
  const vx = (p.x - prior) / dt
  p.roll = damp(p.roll, clamp(vx * 0.057, -1, 1), 13, dt)
  if (!o.snow) {
    p.edge = p.bearing = p.pressure = p.snowV = 0
    return
  }
  const response = steeringSpeed(),
    slopeSpeed = response / cos(tilt(D))
  const contact = step(0.26, 0, o.hop + p.jump)
  const bend = roadBend(D)
  const arc = clamp(bend * response * response * 0.034, -0.46, 0.46)
  const steer = clamp(((vx - p.snowV) / dt) * 0.018, -1, 1)
  const load = clamp(steer + arc - 0.31 * sin(phase), -1, 1)
  p.snowV = vx
  // Change edges before the tail comes round. Relax the edge in flight.
  p.edge = damp(p.edge, load * contact * (1 - 0.21 * p.low), 18.4, dt)
  const target = -atan2(vx, slopeSpeed) - 0.091 * p.edge
  p.bearing = damp(p.bearing, target, contact ? 34 : 9, dt)
  p.pressure = damp(
    p.pressure,
    contact * clamp(0.61 * abs(p.edge) + (0.51 * abs(vx)) / 12 + 0.38 * p.low + 3.7 * max(0, p.land)),
    21,
    dt
  )
}
// An escape at the last moment needs a tighter stride than an open lane.
function closeVehicle(p, pose) {
  const dir = Math.sign(p.lineV),
    reach = 0.26 * speed
  let close = 0
  for (const h of hazardList()) {
    if (h.hit || h.type || h.id !== pose.id || h.s > D + reach) continue
    const side = (p.x - h.l * LANE) * dir
    if (side < 0 || side >= LANE) continue
    const z = obstacleS(h) - D
    if (z + obstacleDepth(h) > 0) close = max(close, step(reach, 0.1 * speed, z) * step(LANE, 1.48, side))
  }
  return close * dir
}
export function poseTick(p, pose, dt) {
  let runnerWeight = pose.run
  const phase = p.stride,
    r = p.ride
  // A manual dive mirrors the ascending half of the jump in game.js.
  // Remember where it started, including a release between render frames.
  if (!p.airTime || !p.crouch || line?.roll?.abort) r.diveAt = 0
  else if (p.airTime > r.jumpClock + dt * 2.48 + 0.00001) {
    r.diveAt = p.airTime
    r.diveFrom = r.jumpClock
  }
  // A solo jump can span a transfer. Remember the takeoff even if a
  // dive changes its clock or another jump starts on the landing tick.
  if (pose.wild) {
    if (!p.airTime) r.takeoff = null
    else if (!r.jumpClock || p.airTime < r.jumpClock) {
      r.takeoff = pose.dt >= 0 && !pose.cross ? null : pose.dt - min(dt, p.airTime)
    }
  }
  r.jumpClock = p.airTime
  // Down can reverse the collision parabola immediately. Continue the
  // visual vault from the current pose while the player descends.
  if (!pose.wild && (pose.id === 0 || pose.id === 7)) {
    p.jointJump = p.crouch ? max(p.jump, (p.jointJump || 0) - 4.56 * dt) : p.jump
    p.vaultClock = p.crouch && p.jointJump ? min(p.airTime || 0.865, (p.vaultClock || 0) + 2.48 * dt) : p.airTime
    // Finish the step smoothly even after the vehicle leaves the scene.
    const pass = p.shift < 1 ? closeVehicle(p, pose) : 0
    if (pass || abs(r.pass) + abs(r.passRate) > 0.00001) r.pass = coastSpring(r, 'pass', 'passRate', pass, 37, dt)
  }
  p.stride = mod(phase + dt * TAU * cadence() * runnerWeight * (1 - 0.74 * p.low) * (1 - 0.91 * p.jump), TAU)
  // Match the leading foot to mid-stance during the fully airborne part
  // of the clip. Release the phase on impact so the next stride carries on.
  if (p.airTime > 0.196 && runnerWeight > 0.97 && (!p.crouch || pose.wild || pose.id !== 0 || p.jump > 0.62))
    p.stride = 0.51 + (p.lead < 0 ? PI : 0)
  if (
    !p.airTime &&
    p.age > 0.7 &&
    runnerWeight > 0.96 &&
    p.jump < 0.04 &&
    p.low < 0.3 &&
    pose.hop < 0.05 &&
    floor((phase - 0.49) / PI) < floor((p.stride - 0.49) / PI)
  )
    audio.fx('stride', phase > PI ? 1 : 0)
  p.cut = damp(p.cut, p.impulse, 54, dt)
  p.impulse = damp(p.impulse, 0, 9, dt)
  p.bankVelocity += dt * (157 * (p.roll - p.bank) - 16.9 * p.bankVelocity)
  p.bank += p.bankVelocity * dt
  p.landVelocity += dt * (-274 * p.land - 19.5 * p.landVelocity)
  p.land += p.landVelocity * dt
  if (p.lastHop > 0 && pose.hop === 0 && pose.fly < 0.6) p.landVelocity = 6.35
  p.lastHop = pose.hop
  p.chest = damp(p.chest, p.roll, 7.4, dt)
}
// The cut starts a little before the crest, but the last push still
// needs the metal underfoot. A held slide must unload before takeoff.
function launchLoad(o) {
  return !o.wild && !o.studio && o.a > -8 && o.a < 17 ? step(-8, -3.94, o.a) * step(16, 5, o.a) : 0
}
// Ease the crouch into its limit as the board comes up to meet the rider.
function boardKneeRoom(m, minHeight, weight) {
  const start = minHeight + 0.074
  if (m.hips < start) m.hips = mix(m.hips, start - 0.074 * Math.tanh((start - m.hips) / 0.074), weight)
}
export function rigPose(p, pose) {
  const { fly, snow, jet, skate, hop, air, a, end, swim, kart, inline, atv } = pose
  const board = snow + skate + (pose.surf || 0),
    run = pose.run * p.age,
    duck = p.low * (1 - 0.83 * (pose.gather || 0)) * (1 - launchLoad(pose))
  const easeReturn = !pose.wild && !pose.studio && p.crouch && (pose.id === 0 || pose.id === 7)
  const leap = easeReturn ? max(p.jump, p.jointJump || 0) : p.jump
  const r = p.ride,
    drive = jet + atv + kart,
    angle = ridingLine(r, pose),
    stroke = sin(r.stroke)
  const phase = p.stride / TAU,
    stepBeat = sin(p.stride),
    swing = cos(p.stride)
  const cycle = run && !pose.wild && !pose.studio && !pose.neutral ? sprintSample : strideSample
  const feet = [cycle(phase + 0.5), cycle(phase)]
  const jumpPhase = airbornePhase(p),
    tuck = step(0.01, 0.32, jumpPhase) * step(0.963, 0.59, jumpPhase)
  const vaultPhase = easeReturn && p.vaultClock && pose.id === 0 ? p.vaultClock / 0.865 : jumpPhase
  const vault = vaultPhase ? sampleKeys(vaultKeys, vaultPhase * (vaultKeys.length - 1), false) : null
  const soaring =
    run * step(0, 0.155, vaultPhase) * step(1, 0.827, vaultPhase) * (1 - duck) * (easeReturn ? step(0, 0.382, leap) : 1)
  const readyJump = step(0, 0.043, jumpPhase) * step(0.115, 0.043, jumpPhase)
  const walking = run * (1 - step(0.01, 0.62, leap)) * (1 - duck) * (1 - clamp(hop * 1.3))
  const compressed = clamp(p.land, -0.043, 0.209)
  const edge = p.edge * snow,
    bearing = p.bearing * snow,
    pressure = p.pressure * snow
  const edgeLift = 0.015 + 0.165 * abs(sin(0.573 * edge))
  const turn = mix(
    mix(clamp(0.53 * p.roll + 0.57 * p.bank + 0.12 * p.cut, -1, 1), r.bank, clamp(1 - pose.run)),
    p.edge,
    snow
  )
  const weight = abs(turn),
    lift = 0.128 * (step(0, -2, a) + step(-4, 0, end))
  const skim = sin(2.67 * time + 0.73) * 0.034 * (1 - leap)
  const carve = (0.043 * sin(3.5 * time) + 0.69 * turn) * board
  const jump = p.jump * jumpHeight(pose)
  const slide = pose.run * duck * (1 - leap)
  const crouch =
    duck * (0.465 + 0.22 * (fly + swim) - 0.439 * jet - 0.302 * board - 0.443 * kart - 0.437 * atv - 0.278 * inline) +
    0.331 * slide
  const shock = r.shock
  const bob = walking * (-0.031 * cos(p.stride * 2 - 0.84) - 0.028) + 0.013 * sin(time * 3.63) * (1 - walking)
  const hips =
    1.015 +
    bob +
    atv * (shock + 0.036 - 0.024 * r.load) -
    0.56 * kart -
    0.164 * inline +
    0.048 * inline * cos(2 * r.stroke) -
    0.249 * board -
    0.527 * jet -
    0.986 * air -
    crouch -
    (0.107 * leap + 0.45 * compressed + 0.068 * weight) * (1 - 0.88 * slide) * (1 - 0.83 * drive) +
    0.021 * kart +
    0.078 * atv -
    0.017 * jet -
    0.128 * readyJump * (1 - drive) -
    0.063 * skate * (0.5 + 0.5 * cos(time * 6.7) + r.load) -
    0.074 * pressure +
    0.019 * snow * sin(time * 6.38) +
    jet * (r.heave - 0.028 * r.impact + 0.057 * r.load + 0.044 * leap) +
    0.036 * atv * leap
  const lean =
    -0.119 -
    0.249 * (1 - p.age) -
    0.225 * walking -
    (0.99 - 0.68 * (fly + swim) - 0.752 * jet - 0.804 * kart - 0.647 * atv - 0.394 * board - 0.622 * inline) * duck +
    1.935 * slide -
    0.24 * atv -
    1.23 * fly -
    1.32 * swim -
    0.21 * inline -
    0.18 * board -
    0.231 * jet -
    0.123 * kart -
    0.066 * jet -
    0.091 * r.load * (drive + skate) +
    jet * bowAngle(p) -
    0.191 * tuck * (1 - fly - swim) * (1 - run) * (1 - 0.81 * drive) +
    (vault ? vault[6] * soaring : 0) -
    0.37 * compressed -
    0.064 * weight -
    0.15 * readyJump * (1 - drive) +
    skim
  const twist =
    0.096 * swing * walking +
    0.145 * p.cut +
    0.069 * p.roll -
    0.091 * p.chest +
    (vault ? vault[7] * p.lead * soaring : 0)
  const yaw =
    1.59 * skate +
    1.57 * snow +
    0.82 * bearing +
    0.085 * (1 - p.age) -
    0.108 * slide * p.lead +
    twist * (1 - drive) +
    0.1 * tuck * (1 - drive) +
    angle
  const roll =
    -turn *
      (0.165 + 0.667 * fly + 0.224 * swim + 0.22 * jet + 0.11 * atv + 0.186 * inline + 0.166 * skate - 0.078 * kart) -
    0.041 * swing * walking +
    0.188 * slide * p.lead -
    0.198 * edge +
    0.54 * jet * r.roll
  const pelvis =
    inline * (-0.102 * stroke * (1 - duck) + 0.108 * turn) +
    0.024 * stepBeat * walking +
    weight * p.roll * 0.064 * (1 - drive) +
    0.191 * edge +
    jet * (0.314 * r.bank - 0.52 * r.roll) +
    0.097 * atv * turn +
    0.038 * kart * turn +
    0.168 * skate * turn
  const shoulder =
    -0.267 * inline * stroke -
    0.79 * board -
    0.331 * swing * walking -
    (0.2 * p.bank + 0.31 * p.cut) * (1 - drive - 0.76 * air) +
    0.187 * slide * p.lead -
    0.42 * bearing +
    0.14 * edge -
    0.148 * r.steer * drive
  const crash = p.fall || 0
  const base = lift + (0.079 + edgeLift) * snow + 0.209 * skate + 0.412 * jet + 0.13 * inline + 1.53 * air + hop + jump
  const m = {
    r,
    swim,
    edge,
    bearing,
    pressure,
    edgeLift,
    inline,
    slide,
    shock,
    vault,
    soaring,
    feet,
    turn,
    carve,
    phase,
    jump,
    duck,
    walking,
    leap,
    board,
    run,
    lean,
    hips,
    roll,
    yaw,
    shoulder,
    pelvis,
    base,
    crash,
    tuck,
    jumpPhase,
    compressed,
    skim,
    stepBeat,
    swing,
    gear: {},
    stride: phase
  }
  m.air = m.gear.air = trickMotion(p, pose)
  coastPose(m, p, pose)
  if (!pose.wild && pose.jet) m.lean -= 0.245 * step(0.58, 0.993, jet) * step(0.016, 0.638, duck)
  if (!pose.wild && pose.atv) m.lean -= 0.294 * atv * step(0.016, 0.651, duck)
  if (pose.gather) {
    m.base += pose.launch
    if (pose.overJet) m.hips += 0.189 * pose.overJet * pose.gather
    m.lean -= pose.gather * (0.17 + 0.094 * (pose.overKart || 0))
    m.shoulder += 0.062 * pose.gather
  }
  if (p === runner && line.catchAir && !pose.studio) {
    m.shoulder -= 0.25 * line.catchAir * (1 - drive)
    m.lean -= line.catchAir * 0.213 * (1 - drive)
    m.hips -= 0.081 * line.catchAir * (1 - drive)
  }
  if (pose.surf) surfRider(m, p, pose)
  if (!pose.wild && p === runner && line?.thrust) {
    waterBoostPose(m, p, pose)
    coastBoostPose(m, p, pose)
  }
  if (pose.wild) {
    m.ice = pose.inline
    m.hips -= (pose.wild.cycle ? 0.007 : 0.067) * pose.atv
    m.lean -= 0.19 * pose.atv
    m.hips += 0.102 * pose.kart
    if (pose.wild.water && pose.kart) m.hips += r.heave
    frontierRidePose(m, p, pose)
  }
  if (m.air) airBody(m, p, pose)
  if (pose.surf) {
    // Follow the banking deck on a low cutback. Keep both knees over
    // the board until the rider rolls the shoulders into an aerial grab.
    const stay = pose.surf * (1 - (m.air?.grab || 0))
    const low = step(0.68, 0.35, m.hips) * stay
    boardKneeRoom(m, 0.51, stay)
    m.pelvis = mix(m.pelvis, -0.674 * sin((r.rail || 0) + m.breaker.bank), 0.918 * low)
    m.yaw = mix(m.yaw, r.yaw + 1.381, 0.434 * low)
  }
  if (skate) {
    // A deep carve, boost and crouch can stack. Keep the pelvis over
    // the trucks as the knees fold, then extend through the pop so the
    // front shin doesn't follow the nose down through the deck.
    const k = m.air,
      weight = skate * (1 - (m.transfer || 0))
    const rise = step(0.041, 0.46, leap)
    const pop = k ? step(0, 0.112, k.u) * step(0.48, 0.222, k.u) * k.force : 0
    const balance = mix(step(0.682, 0.391, m.hips), 1, rise) * weight
    const low = 0.51 + 0.14 * rise + 0.136 * pop
    boardKneeRoom(m, low, weight)
    m.pelvis *= 1 - 0.55 * balance
    m.roll *= 1 - 0.55 * balance
    if (k) m.pelvis -= k.a * 0.109 * step(0.031, 0.159, k.u) * step(0.61, 0.247, k.u) * k.force * weight
  }
  if (!pose.wild && (jet || atv)) {
    // Crouch away from the bars instead of folding the shoulders into
    // the grips. Follow the vehicle's jump and steering from the saddle.
    const fit = (m.saddle = jet ? jetContact(pose) : quadContact(pose))
    m.cycleYaw = r.yaw * fit
    m.cyclePitch = (jet ? bowAngle(p) : 0.197 * leap * cos(jumpPhase * PI)) * fit
    if (jet) m.lean -= m.cyclePitch
    const bank = jet ? jetBank(r) : 0.062 * r.bank
    const low = step(0.478, 1.025, -m.lean) * fit
    if (m.lean < -0.945) m.lean += fit * (-0.945 - 0.08 * Math.tanh((-0.945 - m.lean) / 0.08) - m.lean)
    m.cycleBack = (m.cycleBack || 0) + 0.228 * low
    m.pelvis = mix(m.pelvis, jet ? -0.855 * bank : 0.017 * m.turn, 0.594 * low)
    // Resolve the seat along its banked normal. The rear of the ski
    // rises under the rider as they shift back into a tuck.
    const seat = jet ? 0.918 + 0.112 * m.cycleBack : 1.109
    const cushion = jet ? r.heave : m.shock
    const floor = cushion + (seat + sin(bank) * m.pelvis) / cos(bank)
    m.hips += fit * max(0, floor - (m.base + m.hips - jump))
    m.roll = mix(m.roll, bank, 0.705 * low)
    m.spine = (m.spine || 0) + (0.117 * r.bank + 0.108 * p.chest) * 0.5 * low
    m.shoulder *= 1 - 0.84 * low
    m.neckLift = (m.neckLift || 0) + 0.13 * low
  }
  if (!pose.wild && pose.kart) {
    // Settle into the bucket. Keep the hips on its centreline as the
    // chassis swings out, and let the shoulder turn follow the wheel
    // without stacking the full standing lean on top of the seated one.
    const fit = kartContact(pose)
    m.pelvis = mix(m.pelvis, 0.061 * sin(r.yaw), fit)
    m.cycleBack = (0.061 * cos(r.yaw) - 0.052) * fit
    m.hips += 0.68 * fit * max(0, 0.474 - m.hips)
    m.spine = (m.spine || 0) + fit * (0.108 * p.chest + 0.117 * r.bank - 0.31 * m.roll)
    m.shoulder *= 1 - 0.19 * fit
    if (m.lean < -0.369) m.lean = mix(m.lean, -0.369 - 0.155 * Math.tanh((-0.369 - m.lean) / 0.155), fit)
  }
  if (pose.neutral)
    Object.assign(m, {
      base: 0,
      hips: shoeHeight + 1.004,
      lean: 0,
      roll: 0,
      yaw: 0,
      pelvis: 0,
      shoulder: 0,
      walking: 0,
      stepBeat: 0,
      turn: 0
    })
  return m
}
// Weight follows the line in three phases. A runner drives off the outside
// leg, crosses over it and brakes on the leading foot. Mounted riders let
// the steering run ahead of the shoulders and load the inside rail.
function coastPose(m, p, o) {
  const k = p.echo ? 0 : coastWeight(o)
  m.cut = p.cut
  m.push = m.drive = m.plant = m.effort = m.sprint = 0
  if (!k) return
  const r = m.r,
    drive = (m.drive = r.transfer * k),
    push = (m.push = r.push * k),
    plant = (m.plant = r.catch * k)
  const effort = (m.effort = r.effort * k)
  const cut = (m.cut = mix(p.cut, r.accent, k))
  const seated = o.atv + o.kart + o.jet
  m.yaw += 0.145 * (cut - p.cut) * (1 - seated)
  m.shoulder -= 0.31 * (cut - p.cut) * (1 - seated - 0.76 * o.air)
  if ((o.run || o.inline) && abs(r.pass) > 0.0001) {
    // Lead with the hips and recover the outside skate under the body.
    const stride = (m.walking + o.inline * (1 - m.duck)) * (1 - m.leap)
    const tuck = (m.dodge = Math.sign(r.pass) * ease(abs(r.pass)) * stride)
    m.pelvis += 0.181 * tuck
    m.hips -= 0.021 * abs(tuck)
    m.roll -= 0.058 * tuck
  }
  if (o.run) {
    const u = (m.sprint = m.walking * k)
    m.roll += u * (0.165 * m.turn - 0.351 * drive - 0.143 * push + 0.162 * plant)
    m.yaw += u * (-0.145 * cut - 0.069 * p.roll + 0.091 * p.chest - 0.326 * drive - 0.131 * push + 0.069 * plant)
    m.shoulder += u * (0.241 * drive + 0.112 * push)
    m.hips -= u * (0.073 * effort + 0.042 * abs(push) + 0.023 * abs(plant))
    // Compress at midstance and extend through the last toe contact.
    const pressure = cos(p.stride * 2 - 1.33),
      stride = u * (1 - 0.83 * effort)
    m.hips -= stride * (0.011 + 0.009 * pressure)
    m.lean -= u * 0.079 * effort + stride * (0.052 + 0.021 * pressure + 0.84 * m.skim)
    m.yaw += stride * 0.032 * m.swing
    m.shoulder -= stride * 0.063 * m.swing
    m.pelvis += stride * (0.022 * m.swing - 0.005 * m.stepBeat)
    m.pelvis += u * (0.091 * drive + 0.058 * push - 0.091 * plant)
    m.turn = mix(m.turn, 0.91 * drive + 0.202 * push - 0.19 * plant, u)
  }
  if (o.fly) {
    m.roll += o.fly * (0.123 * k * r.bank - 0.071 * push)
    m.yaw -= 0.087 * o.fly * drive
  }
  if (o.swim) {
    m.roll -= 0.069 * o.swim * drive
    m.yaw += 0.078 * o.swim * drive
    m.shoulder -= 0.147 * o.swim * drive
  }
  if (o.atv) {
    // Keep the pelvis centred on the saddle. Lead the bank with the
    // shoulders, so the knee on the low side stays outside the tank.
    m.pelvis -= 0.079 * m.turn * o.atv
    m.roll -= 0.097 * m.turn * o.atv
  }
  if (seated) {
    m.lean -= effort * (0.057 * o.jet + 0.124 * o.atv + 0.039 * o.kart) + 0.057 * o.atv * r.bank * r.bank * k
    m.roll -= drive * (0.037 * o.jet + 0.007 * o.atv + 0.056 * o.kart)
    m.pelvis += drive * (0.02 * o.jet - 0.029 * o.atv + 0.008 * o.kart)
  }
  if (o.skate) {
    m.lean += 0.085 * o.skate * drive
    m.roll -= 0.132 * o.skate * drive
    m.hips -= 0.061 * o.skate * effort
    m.shoulder -= 0.168 * o.skate * drive
    m.pelvis += 0.058 * o.skate * drive
  }
  if (o.inline) {
    inlineStroke(m, o, k)
    m.hips -= 0.069 * o.inline * effort
    m.roll -= 0.122 * o.inline * drive
    m.pelvis += 0.082 * o.inline * drive
  }
}
export function solveLeg(m, o, a, track, p) {
  const { board, duck, walking, leap, hips, tuck, turn, gear, base, jumpPhase } = m
  const stride = m.feet[a > 0 ? 1 : 0],
    takeoff = 1 - clamp(board + o.jet + o.fly + o.swim + o.kart + o.atv + o.inline)
  const lead = a === p.lead,
    loading = clamp(0.83 * o.hop)
  const transfer = o.gather ? 0 : step(0.27, 0.94, o.hop) * step(10, 4, min(abs(o.shore), abs(o.e)))
  const A = [a * 0.106, 0, 0]
  if (o.neutral) {
    const B = [a * 0.106, -0.491, 0],
      C = [a * 0.106, -1.004, 0]
    const sole = jointFrame(M, ...C)
    return { A, B, C, angle: 0, binding: 0, shoe: { sole, cuff: sole } }
  }
  let x = a * (0.096 + 0.023 * (1 - p.age) + 0.044 * abs(turn)) - 0.044 * turn
  const readyToe = (1 - p.age) * (a > 0 ? 1 : 0)
  let z = walking * stride[0] + (1 - p.age) * (0.398 * a + 0.173)
  let y = base + shoeHeight + 0.28 * readyToe + walking * (m.sprint ? stride[1] : max(0, stride[1]))
  let angle = walking * stride[2] - 1.341 * readyToe
  if (m.sprint) {
    const { push, drive, plant, sprint } = m
    const weight = sprint * m.effort
    const brace = step(0.078, 1.023, 0.589 * abs(drive) + max(-a * push, a * plant))
    const recover = 0.001 + 0.143 * (1 - brace)
    x += a * 0.175 * weight + sprint * (-0.12 * push + 0.145 * plant)
    z = mix(z, -a * 0.106 * drive + 0.149 * abs(push) - 0.121 * abs(plant), weight * 0.769)
    y = mix(y, base + shoeHeight + recover, weight)
    angle = mix(angle, -recover * 1.1, weight)
  }
  if (duck) {
    // A heel-led slide. The other foot plants under a bent knee for recovery.
    const u = duck * takeoff
    z = mix(z, lead ? -0.953 : -0.362, u)
    x += u * a * (lead ? 0.013 : 0.073)
    angle += u * (lead ? 0.82 : 0.046)
    if (!o.wild && !o.studio) {
      const compress = 0.49 * sin(PI * u)
      y = mix(y, base + shoeHeight, compress)
      angle *= 1 - compress
    }
    y += u * (lead ? 0.089 : 0.012)
  }
  if (m.sprint || (m.slide && !o.wild && !o.studio)) {
    // Press the heel down in a slide. Ease the sole into contact
    // so the planted ankle does not change velocity abruptly.
    const h = base + soleRise(angle),
      gap = y - h - m.slide * (lead ? 0.041 : 0.01)
    y = h + 0.5 * (gap + sqrt(gap * gap + 0.000009))
  }
  if (loading > 0) {
    let kick = loading * takeoff
    y += kick * (lead ? 0.469 : 0.316)
    z = mix(z, lead ? -0.182 : 0.593, kick)
    angle += kick * (lead ? -0.37 : -1.11)
    x += kick * a * 0.066
  }
  if (m.soaring > 0) {
    const v = m.vault,
      i = lead ? 0 : 3,
      k = m.soaring
    z = mix(z, v[i], k)
    y = mix(y, base + 0.091 + v[i + 1], k)
    angle = mix(angle, v[i + 2], k)
    x += k * a * 0.062
  }
  if (o.inline > 0) {
    const u = mod(m.r.stroke / TAU + (a === 1 ? 0.5 : 0), 1)
    const plant = step(0, 0.59, u),
      recovery = step(0.59, 1, u),
      push = plant - recovery
    const lift = sin(PI * recovery),
      k = o.inline * (1 - duck)
    const inside = a * m.drive,
      outside = 0.5 * (m.effort - inside),
      bend = 1 - 0.58 * m.effort
    let across = 0.427 * push - 0.029,
      along = 0.638 * push - 0.296,
      rise = 0.182 * lift,
      tip = -0.286 * lift
    if (m.glide) {
      const q = m.blades[a > 0 ? 1 : 0],
        t = m.glide
      across = mix(across, q[0] - 0.096, t)
      along = mix(along, q[1], t)
      // Let pressure leave the front wheel continuously at lift-off.
      const gap = max(0, q[2]),
        pitch = min(0, q[3])
      rise = mix(rise, (gap * gap) / sqrt(gap * gap + 0.00011), t)
      tip = mix(tip, (-pitch * pitch) / sqrt(pitch * pitch + 0.00028), t)
    }
    x += k * a * (across * bend + 0.185 * outside + 0.051 * m.effort)
    z += k * (along * bend - 0.197 * inside)
    y += k * (rise * bend + 0.012 * max(0, a * m.plant))
    angle += k * tip * bend
    if (m.glideHand && leap) {
      // Gather the wheels into a staggered landing instead of hanging
      // from the last push while the torso turns above the street.
      const air = m.glideHand * step(0.084, 0.795, leap) * (1 - duck)
      x = mix(x, 0.169 * a - 0.042 * turn, 0.71 * air)
      y += air * (lead ? 0.213 : 0.156)
      z = mix(z, lead ? -0.24 : 0.092, 0.78 * air)
      angle = mix(angle, lead ? 0.038 : -0.337, 0.87 * air)
    }
    const tuck = o.inline * duck
    z += tuck * (a === p.lead ? -0.267 : -0.012)
    x += tuck * a * 0.066
    y += o.inline * 0.007 * abs(turn)
    if (m.ice && !o.studio) {
      // Level the loaded blade along its length as the ankle banks.
      // Its edge is .2185 m below the ankle and .0075 m off centre.
      const [heading, camber] = inlineAngles(m, a)
      const edge = sin(camber) * sin(heading),
        level = cos(camber)
      const weight = step(0.846, 1, o.inline) * step(0.21, 0.047, leap)
      angle += weight * atan2(edge, level)
      const seat = 0.2185 * sqrt(level * level + edge * edge) + 0.0075 * abs(sin(camber) * cos(heading))
      y += weight * (seat - shoeHeight - 0.13 - 0.007 * abs(turn))
    } else if (!o.wild && !o.studio) {
      const [heading, camber] = inlineAngles(m, a)
      // Roll onto the edge without losing the level wheelbase. Include
      // the low edge of each wheel as the heel lifts off the back pair.
      if (m.glide) angle += m.glide * atan2(sin(camber) * sin(heading), cos(camber))
      const along = sin(camber) * sin(heading) * cos(angle) - cos(camber) * sin(angle)
      const side = sin(camber) * cos(heading)
      const down = sin(camber) * sin(heading) * sin(angle) + cos(camber) * cos(angle)
      const seat =
        0.173 * down + 0.047 * sqrt(max(0, 1 - side * side)) + 0.028 * abs(side) + max(0.183 * along, -0.108 * along)
      if (m.glide) y += m.glide * (seat - 0.22)
      y = max(y, base - 0.13 + seat)
    }
  }
  if (transfer) {
    y += transfer * (lead ? 0.234 : 0.318)
    z += transfer * (lead ? -0.258 : 0.246)
    angle -= transfer * (lead ? 0.16 : 0.76)
  }
  if (o.gather) {
    // The boots clear the spoiler and then straddle the steering column.
    const rail = o.overKart || 0,
      bar = o.overQuad || o.overJet || 0
    const tuck = o.gather,
      split = 0.127 * a
    x = mix(x, a * (0.251 + 0.173 * rail + 0.212 * bar), tuck)
    z = mix(z, -0.077 + split * (1 - 0.76 * bar) - 0.258 * rail + 0.213 * bar, tuck)
    y = mix(y, base + shoeHeight + o.reach + 0.071 * a * (1 - 0.67 * bar), tuck)
    // Let both heels drop after clearing the wheel, before rotating the knees forward.
    if (rail) y -= tuck * rail * (0.205 + 0.062 * a) * (0.7 + 0.3 * step(-9, -5, o.street))
    if (o.c > -12 && o.c < 3) {
      const push = step(-10.4, -4.67, o.c) * step(2.58, -1, o.c)
      y += push * (0.044 + 0.068 * a)
      z += push * (0.029 + 0.095 * a)
    }
    angle = mix(angle, -0.326 + 0.196 * rail + 0.194 * bar, tuck)
  }
  if (m.transfer) {
    const weight = m.transfer * (1 - 0.84 * o.fly)
    x = mix(x, a * 0.245, weight)
    // Keep a stagger through the crest, then reach down for the
    // new rig instead of straightening both legs together mid-vault.
    const tuck = (o.atv + o.kart + o.jet) * step(0.163, 0.462, o.cross)
    y += weight * (0.145 - 0.062 * a + 0.229 * tuck)
    z = mix(z, -0.041 - 0.207 * a, weight)
    angle = mix(angle, -0.376 + 0.211 * a, weight)
  }
  if (m.dodge) x = mix(x, a * 0.133, abs(m.dodge)) + 0.269 * m.dodge
  let C = mount(track, x, y, z)
  // While straddling a banked saddle the heel must clear the actual
  // fairing. Track-space offsets alone would cut through the inside panel.
  function clearSeat(frame, w, amount) {
    if (amount <= 0) return
    const center = mount(frame, 0, 0, 0),
      edge = mount(frame, a, 0, 0)
    const out = edge.map((u, j) => u - center[j])
    const inside = max(
      0,
      w -
        dot3(
          out,
          C.map((u, j) => u - center[j])
        )
    )
    for (let j = 0; j < 3; j++) C[j] += out[j] * amount * inside
  }
  // Pull both heels toward the seat while leaving a sideways deck.
  // A track-space tuck at this angle can put one foot behind both knees.
  const gather = o.gather
    ? step(0, 0.82, o.gather) * max(step(0.11, 0.69, board), step(-13, -8.5, o.c) * step(4.8, 1.73, o.c))
    : 0
  if (gather) {
    C = mixPoint(C, [a * 0.238, -0.511 - 0.071 * a, -0.146 - 0.095 * a], gather)
    angle = mix(angle, -0.093 + 0.082 * a, gather)
  }
  let binding = 0,
    seated = 0,
    quad = 0
  if (gear.deck) {
    binding = gear.surfboard ? gear.contact : o.wild ? gear.lock : gear.binding
    const boot = gear.freeFeet
      ? mount(gear.freeFeet[a > 0 ? 1 : 0], 0, 0, 0)
      : gear.surfboard
        ? mount(gear.deck, ...surfFoot(a))
        : mount(gear.deck, 0, o.snow > 0 ? 0.174 : 0.163, -a * (o.wild ? 0.34438 : 0.295))
    C = mixPoint(C, boot, binding)
    angle = mix(angle, 0, binding)
  }
  if (gear.jet) {
    seated = jetContact(o)
    C = mixPoint(C, mount(gear.jet, a * 0.399, 0.509, 0.058), seated)
    angle *= 1 - seated
    if (o.overJet)
      clearSeat(gear.jet, 0.473, step(0.005, 0.129, 1 - seated) * step(-0.77, -2.74, o.dive) * step(1, 4, o.c))
  }
  C = mixPoint(
    C,
    [
      a * (0.264 + turn * 0.029 + 0.047 * m.effort),
      -0.044 + 0.038 * sin(time * 3.1 + a) + 0.088 * a * m.drive,
      0.976 - 0.023 * m.effort
    ],
    o.fly * (1 - binding)
  )
  angle = mix(angle, -2.79, o.fly * (1 - binding))
  if (!o.wild && !o.studio && o.a > -7.72 && o.a < 19) {
    // Plant one boot through the forefoot, then sweep both heels back.
    // The actual jump height stays additive for a manual vault at the lip.
    const q = o.a,
      plant = step(-7.72, -4.03, q),
      rise = step(-4.91, -2.44, q)
    const kick = step(-3.14, 3.52, q),
      flare = step(-0.35, 11.91, q)
    const pitch = a > 0 ? -0.334 - 0.672 * rise : -0.036 - 0.89 * rise
    const foot = mount(
      track,
      a * 0.154 - 0.05 * turn,
      m.jump + 0.128 + soleRise(pitch) + (a > 0 ? 0.147 + 0.236 * rise : 0),
      a > 0 ? -0.205 - 0.067 * rise : 0.079 + 0.484 * rise
    )
    const t = 0.646 + 1.068 * flare,
      split = (a > 0 ? -0.208 : 0.144) * (1 - flare)
    const trail = [a * (0.154 + 0.111 * flare), -0.787 * cos(t) - 0.027 + split * 0.596, 0.973 * sin(t) + split]
    const load = plant * step(19, 12.7, q) * (1 - 0.857 * m.leap * (1 - kick))
    C = mixPoint(C, mixPoint(foot, trail, kick), load)
    angle = mix(angle, mix(pitch, -1.69 - 1.1 * flare, kick), load)
  }
  if (gear.quad) {
    quad = quadContact(o)
    C = mixPoint(C, mount(gear.quad, a * 0.434, 0.401, -0.013), quad)
    angle = mix(angle, 0, quad)
    if (o.overQuad) {
      // Keep the feet outside the rack as its suspension unloads.
      const tuck = o.overQuad * step(0.99, 0.29, quad)
      C = mixPoint(C, [a * 0.457, -0.579 - 0.078 * a, -0.101 - 0.104 * a], tuck)
      clearSeat(gear.quad, 0.456, o.overQuad * step(0, 0.16, 1 - quad))
    }
  }
  if (gear.kart) {
    const weight = kartContact(o)
    const arc = o.kart * (1 - weight) * (1 - (o.gather || 0)) * step(-1, -3.4, o.street)
    C = mixPoint(C, mount(track, a * 0.461, base + 0.192, -0.324), arc)
    C = mixPoint(C, mount(gear.kart, a * 0.335, 0.448, -0.728), weight)
    if (o.overKart && weight > 0 && weight < 1) {
      const arc = 4 * weight * (1 - weight)
      C = mixPoint(C, mount(gear.kart, a * 0.469, base + 0.236 - m.jump * weight, -0.594), arc * 0.72)
    }
    if (o.overKart)
      clearSeat(gear.kart, 0.456, step(0.008, 0.183, 1 - weight) * step(-1, 1, o.f) * step(-3, -5, o.street))
    angle = mix(angle, pedalPitch, weight)
  }
  if (o.swim > 0) {
    // Hip leads the flutter. Keep the leg near extension, with the heel
    // recovering a little later and the toe trailing the calf.
    const phase = kickPhase(a),
      kick = m.finDrive || 1
    const thigh = 0.189 * kick * sin(phase) - 0.129 + 0.076 * a * m.drive
    const calf = 0.237 * kick * sin(phase - 0.76) + 0.106
    const y = 0.491 * sin(thigh) + 0.513 * sin(calf)
    const spread = 0.034 * m.effort + 0.031 * a * m.drive
    const z =
      sqrt(0.491 ** 2 - (0.067 + spread) ** 2 - (0.491 * sin(thigh)) ** 2) +
      sqrt(0.513 ** 2 - (0.076 + spread) ** 2 - (0.513 * sin(calf)) ** 2)
    C = mixPoint(C, [a * (0.249 + 2 * spread), y, z], o.swim)
    angle = mix(angle, -PI + 0.15 - 0.263 * sin(phase - 1.13), o.swim)
  }
  if (gear.pegs) {
    const g = gear.pegs
    C = mixPoint(C, mount(g.frame, ...g.points[a > 0 ? 1 : 0]), gear.lock)
    angle *= 1 - gear.lock
  }
  if (m.solo && gear.pegs) {
    const float = 0.583 * m.solo * (1 - (m.transfer || 0))
    C = mixPoint(C, [a * 0.288, -0.554 - 0.073 * a, 0.081 - 0.173 * a], float)
    angle = mix(angle, -0.237 + 0.135 * a, float)
  }
  if (m.clearBar) {
    const forward = o.index === 5 ? 0.141 : 0.117
    C = mixPoint(C, [a * 0.324, -0.364 - 0.057 * a, forward - 0.109 * a], m.clearBar)
    angle = mix(angle, -0.141 + 0.077 * a, m.clearBar)
  }
  if (m.air && (o.run || o.inline || m.air.cue?.prone)) ({ C, angle } = airLeg(m, o, p, a, C, angle))
  // Build a forward knee bend perpendicular to the hip-to-ankle vector
  // and the track's right axis, then express it in the pelvis frame.
  const side = [0, 1, 2].map(i => M[i] * track[0] + M[4 + i] * track[4] + M[8 + i] * track[8])
  const v = [C[0] - A[0], C[1], C[2]]
  const hinge = [side[1] * v[2] - side[2] * v[1], side[2] * v[0] - side[0] * v[2], side[0] * v[1] - side[1] * v[0]]
  const splay =
    o.wild && (o.index === 3 || o.index === 4)
      ? 0.079
      : o.wild?.cycle
        ? o.index === 6
          ? 0.23
          : 0.044
        : 0.087 + 0.16 * board + 0.65 * o.jet + (o.wild ? 0.534 : 1.377) * o.atv + 0.251 * o.kart
  const spread = m.transfer ? mix(splay, 0.153, m.transfer) : splay
  const legPlane = mixPoint([a * spread, 0.23, -1], [a * 0.026, -1, -0.05], o.fly + o.swim)
  let pole = mixPoint(legPlane, hinge, o.run)
  if (o.surf && a > 0 && m.air?.grab && gear.deck) {
    // The lead foot points down the line. Keep its knee over the toe
    // throughout the grab, independently of the twist in the shoulders.
    const deck = gear.deck
    const axis = [0, 4, 8].map(i => -deck[i] + 0.61 * deck[i + 1] - 0.71 * deck[i + 2])
    pole = mixPoint(
      pole,
      [0, 1, 2].map(i => dot3(axisOf(M, i), axis)),
      0.615 * m.air.grab
    )
  }
  if (gather) pole = mixPoint(pole, [a * 0.353, 0.59, -0.948], gather)
  if (m.bikeAir) pole = pedalPole(m, a, pole)
  if (o.kart && !o.wild) {
    // The kneecaps point up and out on either side of the wheel. Express
    // that direction in seat space, including when the chassis tilts.
    // On faster laps the kart can still be beyond the draw distance mid-vault.
    const frame = gear.kart || gear.track
    const origin = mount(frame, 0, 0, 0),
      toward = mount(frame, 1, 0, 0)
    const axis = toward.map((v, i) => v - origin[i])
    const bend = unit3(cross3(axis, v))
    const guide = clamp(o.kart + (1 - o.kart) * (o.overKart || 0) * (o.gather || 0)) * step(-1, -4, o.street)
    pole = mixPoint(
      pole,
      bend.map((v, i) => v + a * 1.684 * axis[i]),
      guide
    )
  }
  if (m.slide && !o.wild && !o.studio) {
    // Ease the front leg into extension before the heel takes the load.
    const d = sqrt(dot3(v, v))
    if (d > 0.932) {
      const soft = 0.932 + 0.07 * (1 - exp(-((d - 0.932) / 0.07)))
      C = mixPoint(A, C, mix(1, soft / d, m.slide))
    }
  }
  let B = bendJoint(A, C, pole, 0.491, 0.513)
  if (m.air?.cue?.prone) angle = coastFinPitch(m, o, a, B, C, angle)
  const shoe = soleFrame(m, o, a, B, C, angle, binding, seated, quad)
  if (gear.boost?.feet) gear.boost[a] = shoe.sole
  return { A, B, C, angle, binding, shoe }
}
export function solveArm(m, o, a, p) {
  const { board, walking, tuck, duck, turn, gear, run, skim } = m
  const stride = m.feet[a > 0 ? 1 : 0],
    P = [a * 0.244, 0.556, 0]
  if (o.neutral) return { P, E: [P[0] + a * 0.373, P[1], 0], Q: [P[0] + a * 0.741, P[1], 0] }
  const set = 1 - p.age
  const swing = walking + (!o.wild && !o.studio ? m.slide * p.age : 0)
  let upper = mix((a * 0.929 - 0.251) * set, -stride[3], swing),
    lower = upper + mix(0.37 + 0.487 * set, stride[4], swing)
  // Positive arm angles swing the wrist forward in the direction of travel.
  const Q = [
    a * (0.349 + 0.045 * abs(turn) + 0.131 * set),
    0.556 - 0.374 * cos(upper) - 0.352 * cos(lower),
    -0.374 * sin(upper) - 0.352 * sin(lower)
  ]
  let reach = clamp(board + o.hop * 0.68)
  let lead = a === p.lead
  let wrist = [
    a * (0.856 + 0.106 * tuck),
    0.352 + skim * a + 0.116 * sin(time * 4 + a) + a * turn * 0.182 + (lead ? 0.157 : -0.142) * tuck,
    -0.27 + a * 0.215 - 0.109 * turn
  ]
  let hand = mixPoint(Q, wrist, reach)
  if (m.soaring > 0) {
    const v = m.vault,
      i = lead ? 8 : 11
    hand = mixPoint(hand, [a * v[i], v[i + 1], v[i + 2]], m.soaring)
  }
  if (m.slide > 0) {
    const brace = mount(gear.track, a * 0.415, m.base + (o.wild || o.studio ? 0.09 : 0.103), 0.754)
    const reach = mount(gear.track, a * 0.422, m.base + 0.424, -0.22)
    hand = mixPoint(hand, lead ? reach : brace, m.slide)
  }
  hand[0] += a * (abs(turn) * 0.115 + 0.072 * m.compressed)
  hand[1] += turn * a * 0.115 * (o.wild || o.studio || lead ? 1 : 1 - m.slide)
  if (m.sprint) {
    const outside = max(0, -a * m.drive)
    hand[0] += a * m.sprint * (0.042 + 0.047 * a * m.swing) * (1 - m.effort)
    hand[0] += a * m.sprint * (0.11 * m.effort + 0.091 * outside)
    hand[1] += m.sprint * (0.078 * m.effort + 0.142 * outside)
    hand[2] += m.sprint * 0.141 * a * m.drive
    const counter = [a * (0.589 + 0.068 * outside), 0.366 - 0.097 * a * m.drive, -0.124 + 0.319 * a * m.drive]
    hand = mixPoint(hand, counter, 0.487 * m.sprint * m.effort)
  }
  if (o.skate) {
    hand[1] -= 0.194 * o.skate * a * m.drive
    hand[2] += 0.209 * o.skate * m.drive
  }
  if (o.surf && gear.surfboard) {
    const balance = mix(m.r.bank, -1.77 * (m.r.rail || 0), 0.58),
      inside = a * balance
    const reach = [
      a * (0.819 + 0.132 * abs(balance) - 0.13 * duck),
      0.431 + 0.276 * inside + 0.134 * a + 0.142 * sin(time * 2.3 + a * 1.8) - 0.38 * duck,
      -0.198 + 0.21 * a - 0.32 * balance
    ]
    const rail = mount(gear.deck, -a * 0.29, 0.097, -a * 0.589)
    const grab = duck * step(0.51, 0.17, o.hop) * (0.56 + 0.44 * abs(balance)) * step(0.062, -0.715, inside - 0.117)
    hand = mixPoint(hand, mixPoint(reach, rail, grab), o.surf)
    // Flare the elbow around the front knee before reaching for a rail.
    const low = o.surf * duck
    hand[0] += a * low * (1 - grab) * 0.201
    if (low > 0.001 && gear[a]) {
      const knee = mount(gear.hip, ...gear[a].B)
      const clearance = step(0.26, 0.091, hand[1] - knee[1]) * low
      const target = max(0, a * (knee[0] - hand[0]) + 0.251)
      hand[0] += a * clearance * target
      hand[1] += clearance * max(0, knee[1] + 0.034 - hand[1])
    }
  }
  let fold = 0
  if (o.snow) {
    const inside = max(0, a * m.edge)
    hand[1] -= inside * 0.514 + 0.076 * m.pressure
    hand[2] += 0.26 * inside + 0.19 * m.bearing
    // Bring the trailing forearm in as the hips cross the fall line.
    // Both arms tuck through a gate, then open for the next edge.
    fold = mix(0.367 * duck, 1, step(0.008, 0.696, -a * p.roll)) * o.snow * step(0.88, 0.15, m.leap + o.hop)
    hand = mixPoint(hand, [a * 0.496, 0.274 + 0.123 * duck, a > 0 ? -0.343 : 0.137 + 0.134 * duck], fold)
  }
  hand = mixPoint(
    hand,
    [
      a * 1.045 - 0.098 * m.drive,
      0.541 + 0.045 * sin(time * 2.88 + a) - 0.16 * duck - 0.11 * a * m.drive,
      -0.013 + 0.119 * a * m.drive
    ],
    o.fly
  )
  if (!o.wild && !o.studio) {
    // Lead with the hands during a dive. On a vault keep both forearms
    // clear until the boots have passed the wheel or handlebar.
    const dive = step(-6, -4.74, o.dive) * step(0.82, 0.19, o.swim) * step(-13, -17, o.bore)
    if (dive) hand = mixPoint(hand, [a * 0.591, 0.832, -0.563], dive)
    if (o.a > -7.48 && o.a < 13.8) {
      // Throw the opposite arm forward and open the wing from the wrists.
      const swing = step(-4.65, 0.47, o.a),
        open = step(-0.72, 9.9, o.a)
      const weight = step(-7.48, -4.51, o.a) * step(13.8, 7.61, o.a) * (1 - 0.781 * m.leap)
      const low = a > 0 ? [a * 0.419, 0.079, 0.177] : [a * 0.428, 0.576, -0.447]
      const wing = [a * (0.601 + 0.39 * open), 0.52 + 0.123 * sin(PI * open), -0.417 + 0.375 * open]
      hand = mixPoint(hand, mixPoint(low, wing, swing), weight)
    }
    if (o.c > -10 && o.c < 4.82) {
      // Reach out for balance off the board, then forward to the bars.
      const t = step(-9.62, -4.8, o.c) * step(4.82, 0.86, o.c)
      const forward = step(-6.84, 2.94, o.c)
      hand = mixPoint(
        hand,
        [
          a * (0.838 - 0.294 * forward),
          0.352 + 0.226 * sin(PI * forward) + 0.102 * a * (1 - forward),
          -0.106 - 0.408 * forward + 0.153 * a * (1 - forward)
        ],
        t
      )
    }
    const approach = step(-3, 2, o.c) * step(9, 6, o.c)
    if (approach) hand = mixPoint(hand, [a * 0.644, 0.516, -0.53], approach)
    const vault = step(-8, -4, o.shore) * step(7, 3, o.shore)
    if (vault) hand = mixPoint(hand, [a * 0.795, 0.549, -0.347], vault)
    const sit = step(-9, -4, o.f) * step(8, 5, o.f) + step(-11, -7, o.street) * step(4, 0, o.street)
    if (sit) hand = mixPoint(hand, [a * 0.51, 0.95, -0.475], sit)
  }
  gear.control = null
  function grasp(frame, x, y, z, index, t, axis = frame) {
    if (t <= 0) return
    hand = mixPoint(hand, mount(frame, x, y, z), t)
    gear.control = { frame: axis, index, t: step(o.wild ? 0.928 : gear.quad ? 0.9 : 0.74, 1, t) }
  }
  if (gear.jet) {
    const bar = jointFrame(gear.jet, 0, 1.13, -0.46, 0, -0.219 * m.r.steer, 0)
    grasp(bar, a * 0.389, 0, 0, 0, jetContact(o))
  }
  if (gear.quad) {
    grasp(gear.quad, a * 0.394, 1.156, -0.479 + a * m.r.steer * 0.079, 0, step(3.26, 8, o.shore) * step(-6.5, -9, o.e))
    // Carry the wrists around the knees as the quad drops away.
    const lift = step(-8.4, -6.62, o.e) * step(0.85, -4.64, o.e)
    hand[0] += a * 0.274 * lift
    hand[1] += 0.326 * lift
    hand[2] -= 0.19 * lift
  }
  if (gear.kart) grasp(gear.wheel, a * 0.247, 0, 0, 1, step(0.61, 6, o.f) * step(-6.314 - 0.916 * p.jump, -9, o.street))
  if (gear.scooter) grasp(gear.scooter, a * 0.419, 0, 0, 1, step(0.066, 0.561, o.swim))
  if (o.inline > 0)
    hand = mixPoint(
      hand,
      [
        a * (0.425 + 0.213 * abs(turn) + 0.16 * m.effort),
        0.211 + 0.24 * duck + 0.209 * a * m.drive,
        -0.136 - 0.541 * a * sin(m.r.stroke) * (1 - 0.44 * m.effort) - 0.177 * a * m.drive
      ],
      o.inline * (1 - 0.876 * (o.gather || 0))
    )
  if (o.inline && o.gather) hand[0] += a * 0.138 * o.gather * o.inline
  if (m.glideHand && m.leap) {
    const air = [
      a * (0.741 + 0.086 * m.tuck),
      0.324 + 0.131 * a * m.drive + 0.141 * a * p.lead,
      -0.175 - 0.231 * a * p.lead
    ]
    hand = mixPoint(hand, air, m.glideHand * step(0.034, 0.623, m.leap))
  }
  if (m.glideHand && duck) {
    const reach = 0.5 * (m.effort + a * m.drive)
    const tuck = [a * (0.319 + 0.319 * m.effort), -0.026 + 0.309 * m.effort, 0.267 - 0.512 * reach]
    hand = mixPoint(hand, tuck, m.glideHand * step(0.04, 0.846, duck))
  }
  if (m.glide) {
    const q = m.blades[a > 0 ? 1 : 0]
    hand = mixPoint(hand, [a * q[6], q[7], q[8]], m.glide * (1 - 0.892 * m.effort))
  }
  const vault = m.transfer || 0
  const loose = gear.bars && m.solo ? mix(vault, 1, m.solo) : vault
  if (loose) {
    const t = step(-0.271, 0.292, o.dt)
    const swing = [a * (0.782 + 0.071 * a * (1 - t)), 0.369 - 0.092 * a, -0.166 - 0.144 * a - 0.176 * t]
    hand = mixPoint(hand, swing, loose)
  }
  if (gear.bars) {
    grasp(gear.bars.frame, ...gear.bars.points[a > 0 ? 1 : 0], 0, gear.lock)
    // The hands sweep past the knees on the release and catch.
    if (o.cross || m.solo) {
      const sweep =
        step(0.973, 0.698, gear.lock) * step(0.329, 0.144, o.cross) * step(0.029, 0.076, o.cross + (m.solo || 0))
      hand[0] += a * 0.251 * sweep
      hand[1] += 0.084 * sweep
    }
  }
  const braking = !o.wild && !o.studio && !lead ? step(0.25, 0.715, m.slide) * step(0.44, 0, o.hop) : 0
  if (board + o.inline > 0.01 || braking) {
    // Keep fingers clear of the board and road in a tight tuck.
    const ground = gear.track
    const height = dot3(
      axisOf(ground, 1),
      pointInFrame(M, hand).map((v, i) => v - ground[i * 4 + 3])
    )
    let lift = max(0, m.jump + o.hop + 0.197 + 0.126 * board - height) * clamp(board + o.inline)
    if (braking) lift = max(lift, braking * (m.base + 0.213 - 0.11 * step(0.43, 0.95, m.slide) - height))
    for (let j = 0; j < 3; j++) hand[j] += lift * dot3(axisOf(ground, 1), axisOf(M, j))
  }
  let elbow = mixPoint(
    [a * (0.36 + 0.65 * o.kart + 0.31 * o.atv + 0.24 * o.jet), -0.66, 1.09 - 0.51 * o.kart],
    [a * 0.27, -cos(upper), -sin(upper)],
    walking
  )
  if (o.kart && !o.wild) {
    // Raise the bend plane over the shin as that hand rotates down.
    // The basis follows the chassis, independent of the shoulders.
    const brace = o.kart * step(-1, -4, o.street)
    const frame = gear.kart || gear.track,
      rise = 0.47 * a * m.r.steer - 0.111
    const pole = [0, 4, 8].map(i => a * frame[i] + rise * frame[i + 1])
    elbow = mixPoint(
      elbow,
      [0, 1, 2].map(i => dot3(axisOf(M, i), pole)),
      brace
    )
  }
  if (o.surf) elbow = mixPoint(elbow, [a * 1.07, 0.174, 0.512], duck * o.surf)
  if (o.wild && gear.bars && gear.lock) {
    // The elbows tuck alongside the ribs. The bend pole belongs to the
    // handlebar frame so a low torso cannot flip the elbows up over the back.
    const frame = gear.bars.frame
    const paddle = o.index === 3 || o.index === 4
    const pressure = paddle ? step(0.039, 0.396, -a * frame[4]) : 0
    const side =
      o.index === 1 ? 0.64 : o.wild.cycle ? 0.85 : paddle ? 0.763 : o.index === 9 ? 2.463 : o.index === 5 ? 1.42 : 1.104
    const up = o.wild.cycle
      ? -0.25
      : paddle
        ? -0.186 + 1.291 * pressure
        : o.index === 9
          ? 1.11
          : o.index === 2
            ? 0.318
            : o.index === 5
              ? 0.169
              : -0.119
    const pole = [0, 1, 2].map(i => side * a * frame[4 * i] + up * frame[4 * i + 1] + frame[4 * i + 2])
    elbow = mixPoint(
      elbow,
      [0, 1, 2].map(i => dot3(axisOf(M, i), pole)),
      gear.lock
    )
  }
  if (m.bikeAir) elbow = cycleElbow(m, o.index, a, elbow)
  if ((m.slide || m.sprint || m.soaring) && !o.wild && !o.studio) {
    // Keep the elbow clear of the ribs when the braking hand travels
    // behind the hip and crosses its usual forearm bend plane.
    const spread = m.soaring * step(0.28, 0.62, a * hand[0])
    const direction = [
      a * (0.082 + 0.316 * m.slide + 0.156 * m.effort + 0.067 * m.soaring),
      hand[2] + 0.034 - 0.554 * spread,
      P[1] - hand[1] + 0.47 * spread
    ]
    elbow = mixPoint(elbow, direction, clamp(m.slide + m.sprint + m.soaring))
  }
  if (m.glideHand) {
    // Keep a bent elbow through recovery, even in a deep tuck.
    const turn = mixPoint([a * 0.273, hand[2] - 0.129, 0.652 - hand[1]], [a * 0.403, -0.425, 0.782], m.effort)
    elbow = mixPoint(elbow, turn, m.glideHand)
  }
  if (m.glideHand || (o.snow && !gear.control)) {
    const d = Math.hypot(hand[0] - P[0], hand[1] - P[1], hand[2] - P[2])
    if (d > 0.634)
      hand = mixPoint(P, hand, mix(1, (0.634 + 0.093 * Math.tanh((d - 0.634) / 0.093)) / d, m.glideHand || o.snow))
  }
  if (m.coastDrive) coastDriveArms(m, o, a, hand, elbow)
  if (m.waterLoad) waterBoostArms(m, o, a, hand, elbow)
  if (o.snow && !gear.control) {
    const brace = a > 0 ? [0.711, 0.273, -0.35] : [-0.425, 0.105, 0.92]
    elbow = mixPoint(elbow, brace, 0.46 * o.snow + 0.54 * fold)
  }
  if (m.air) ({ hand, elbow } = airArms(m, o, p, a, hand, elbow))
  if (m.saddle && (gear.jet || gear.quad)) {
    // Keep the elbow bend outside the knee, even when a landing turns
    // the line from shoulder to grip almost parallel to the torso.
    const frame = gear.jet || gear.quad
    const pole = [0, 4, 8].map(i => a * frame[i] - 0.179 * frame[i + 1] + 0.58 * frame[i + 2])
    elbow = mixPoint(
      elbow,
      [0, 1, 2].map(i => dot3(axisOf(M, i), pole)),
      m.saddle
    )
  }
  // Carry the wrist around the knee through takeoff, tuck and landing.
  if (m.glide && (m.leap || m.duck || p.land > 0.002) && gear[a]) {
    const knee = mount(gear.hip, ...gear[a].B)
    const sweep = step(0.411, 0.199, Math.hypot(knee[1] - hand[1], knee[2] - hand[2])) * step(0.027, 0.61, m.glide)
    hand[0] +=
      a *
      step(0.002, 0.129, m.leap + m.duck + max(0, p.land)) *
      sweep *
      clamp(0.209 + a * (knee[0] - hand[0]), 0, 0.245)
  }
  // A dive from a spin can bring the knees over the wrists very quickly.
  // Sweep the free hand round the outside as the knee comes up.
  if (duck > 0.01 && (o.surf || ((o.run || o.inline) && m.air)) && gear[a]) {
    const knee = mount(gear.hip, ...gear[a].B)
    const along = Math.hypot(knee[1] - hand[1], knee[2] - hand[2])
    const clear = o.inline
      ? step(0.65, 0.26, along) * step(0.024, 0.19, duck)
      : step(0.437, 0.135, along) * step(0.024, 0.487, duck)
    hand[0] += a * clear * clamp(0.226 + a * (knee[0] - hand[0]), 0, 0.322)
    if (o.surf) hand[1] += 0.184 * clear
    if (o.inline) hand[0] += a * 0.198 * clear
    elbow[0] += a * 0.471 * clear
  }
  if (m.dodge && a * m.dodge < 0) {
    hand = mixPoint(hand, [a * 0.239, mix(hand[1], 0.413, 0.68), mix(hand[2], -0.32, 0.49)], abs(m.dodge))
    elbow = mixPoint(elbow, [a * 0.208, -0.52, 0.601], abs(m.dodge))
  }
  if (m.sprint) {
    // Counter the rising knee with the outside elbow. In a narrow
    // escape the glove lifts along the chest instead of swinging wide.
    const swing = 0.5 - 0.5 * a * cos(p.stride - 0.743)
    const gather = max(0, -a * (m.dodge || 0))
    const load =
      step(0.041, 0.589, abs(m.turn)) +
      step(0, 0.098, m.compressed) +
      0.66 * (m.coastDrive || 0) +
      0.32 * abs(m.dodge || 0)
    const lift = m.sprint * swing * step(0.013, 0.956, load)
    hand[0] += a * lift * (0.038 + 0.009 * gather)
    hand[1] += lift * (0.033 + 0.166 * gather)
    elbow[0] += a * lift * (0.144 + 0.023 * gather)
  }
  let E = bendJoint(P, hand, elbow, 0.373, 0.368)
  return { P, E, Q: hand }
}
