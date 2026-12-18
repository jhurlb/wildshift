'use strict'
import { PI, TAU, abs, atan2, clamp, cos, damp, exp, max, min, mix, roadFrame, sin, step } from './render.js'
import { LANE, mod, tilt } from './route.js'
import { waveY } from './dynamics.js'
import { runner } from './rider.js'
import { surfTick } from './surf.js'
// The steering and rival wheels follow the surveyed centreline.
// Use half a metre of road to measure the change in its tangent.
const bendSample = {}
function roadSlope(s) {
  const r = roadFrame(s, bendSample)
  return -r.s / r.c
}
export function roadBend(s) {
  return 2 * (roadSlope(s + 0.25) - roadSlope(s - 0.25))
}
export function newRide() {
  return {
    yaw: 0,
    steer: 0,
    bank: 0,
    load: 0,
    grip: 1,
    heave: 0,
    pitch: 0,
    roll: 0,
    shock: 0,
    impact: 0,
    stroke: 0,
    camber: 0,
    trim: 0,
    altitude: 0,
    bite: 0,
    rail: 0,
    fin: 0,
    pass: 0,
    passRate: 0,
    jumpClock: 0,
    diveAt: 0,
    diveFrom: 0,
    push: 0,
    pushRate: 0,
    effort: 0,
    effortRate: 0,
    transfer: 0,
    transferRate: 0,
    catch: 0,
    catchRate: 0,
    accent: 0,
    bankRate: 0,
    rackRate: 0,
    yawRate: 0
  }
}
export function redirect(p, o, l) {
  const span = abs(l - p.lineX / LANE),
    delta = l * LANE - p.lineX
  p.impulse = Math.sign(l - p.target)
  p.target = l
  p.from = p.lineX
  p.shift = 0
  const extra =
    0.102 * o.jet +
    0.089 * o.atv +
    0.034 * o.kart +
    0.08 * o.skate +
    0.067 * o.inline +
    0.083 * o.fly +
    0.111 * o.swim +
    0.119 * (o.surf || 0)
  p.pace = mix(max(0.19, 0.142 * span + 0.073), 0.214 + 0.134 * span, o.snow) + extra * (0.81 + 0.19 * span)
  // Keep the tangent on a redirect and limit the distance needed to
  // brake. A second swipe through centre can carry the original speed.
  if (line) p.pace *= 1 + 0.07 * line.traction + 0.036 * line.wind * p.impulse
  if (o.wild) p.pace *= 1 + [0.02, 0.06, 0.03, 0.115, 0.17, 0.078, 0.019, -0.03, -0.012, 0.056, 0.115, 0.038][o.index]
  const limit =
    delta * p.lineV > 0 ? min(18, (2.3 * abs(delta)) / p.pace) : min(14, (6.6 * max(0, LANE - abs(p.lineX))) / p.pace)
  p.startV = (1 - o.run) * clamp(p.lineV, -limit, limit)
}
// The lane line remains authoritative for pickups and collision checks.
// These cues carry the push, travel and catch through a rapid reversal.
// Use a damped second-order response so a new command never snaps the
// current attitude or restarts the stride at a different animation frame.
export function coastSpring(r, key, rate, target, k, dt) {
  const v = r[rate],
    x = r[key] - target,
    decay = exp(-k * dt),
    b = v + k * x
  r[rate] = (v - k * b * dt) * decay
  return target + (x + b * dt) * decay
}
export function coastWeight(o) {
  if (o.wild || o.studio || o.neutral) return 0
  return step(0.53, 0.034, o.hop) * step(0.16, 0, o.snow + (o.surf || 0))
}
function laneTransfer(p, o, dt, heading, arc, force, grip, wet) {
  const r = p.ride,
    t = p.shift
  const move = clamp((p.target * LANE - p.from) * 0.64, -1, 1)
  const velocity = clamp(p.lineV * (0.055 + 0.009 * (o.jet + o.swim + o.fly)), -1, 1)
  const drive = move * step(0.002, 0.25, t) * step(0.99, 0.534, t)
  const shove = move * step(0, 0.172, t) * step(0.718, 0.212, t)
  const plant = move * step(0.44, 0.879, t) * step(1, 0.901, t)
  const air = o.fly + o.swim
  r.push = coastSpring(r, 'push', 'pushRate', shove, 46, dt)
  r.transfer = coastSpring(r, 'transfer', 'transferRate', 0.614 * velocity + 0.386 * drive, 46, dt)
  r.catch = coastSpring(r, 'catch', 'catchRate', plant, 44, dt)
  r.accent = damp(r.accent, p.cut, 24, dt)
  const weight = clamp(0.693 * abs(shove) + 0.54 * abs(velocity) + 0.668 * abs(plant))
  r.effort = coastSpring(r, 'effort', 'effortRate', weight, 49, dt)
  const turn = clamp(
    0.741 * velocity + 0.254 * drive + 0.162 * shove - 0.117 * plant + 0.122 * line.wind + 0.518 * arc,
    -1,
    1
  )
  const gripBank = turn * (air + (1 - air) * (0.397 + 0.603 * grip))
  const cue = clamp(0.221 * force + 0.734 * (shove - 0.61 * plant) + 0.316 * velocity + 0.803 * arc, -1, 1)
  const steering = cue * (0.214 + 0.786 * grip)
  const bankRate = 36 + 19 * o.kart + 7 * o.inline - 4 * o.swim - 5 * wet
  const rackRate = 58 + 19 * o.kart - 15 * wet - 19 * o.swim - 8 * o.fly
  const steer = coastSpring(r, 'steer', 'rackRate', steering, rackRate, dt)
  const bank = coastSpring(r, 'bank', 'bankRate', gripBank, bankRate, dt)
  const direction = heading - 0.34 * line.lean - (0.157 * wet + 0.112 * o.atv + 0.066 * o.kart + 0.048 * air) * bank
  const yaw = coastSpring(r, 'yaw', 'yawRate', direction, 57 + 21 * o.kart + 9 * o.inline - 14 * o.swim - 6 * wet, dt)
  return { steer, bank, yaw }
}
// Keep enough counter-steer and edge angle to read the push at high
// speeds. Only the pose uses this response. The lane path and travel
// still run at the full speed, even on later laps.
export function steeringSpeed() {
  const extra = max(0, speed - 48)
  return min(speed, 48) + extra / (1 + extra * 0.051)
}
export function rideTick(p, o, dt, oldV) {
  const r = p.ride,
    wet = o.wild?.water ? 1 : o.jet,
    quad = o.atv,
    wheels = o.skate + o.inline + o.kart
  const grip = step(0.16, 0.014, p.jump + o.hop)
  r.grip = grip
  const response = steeringSpeed(),
    speedOnSlope = response / cos(tilt(D)),
    heading = -atan2(p.lineV, speedOnSlope)
  const arc = clamp(roadBend(D) * response * response * 0.026, -0.49, 0.49)
  const force = clamp(((p.lineV - oldV) / dt) * 0.0078, -1, 1)
  const load = clamp(force + 0.84 * arc, -1, 1)
  const air = o.fly + o.swim
  const altitude = 1.64 * p.jump - 0.675 * p.low
  const climb = (altitude - r.altitude) / dt
  r.altitude = altitude
  r.trim = damp(r.trim, clamp(atan2(climb, speedOnSlope) * 1.44, -0.321, 0.321), 13 - 5 * o.swim, dt)
  const turn = clamp(0.14 * line.wind + 0.57 * p.roll + 0.23 * p.cut + 0.53 * load + 0.25 * arc, -1, 1)
  // The front wheels unwind before the body settles. Free flight rolls
  // into the arc and holds the bank longer than the short wheelbase kart.
  const blend = coastWeight(o)
  const next = blend ? laneTransfer(p, o, dt, heading, arc, force, grip, wet) : null
  if (o.wild) {
    // A second swipe can shorten the current turn in one tick. Let the
    // wheels and body unload separately while the lane stays responsive.
    const drive = clamp(p.lineV / 14, -1, 1),
      push = sin(PI * p.shift) * abs(drive)
    r.transfer = coastSpring(r, 'transfer', 'transferRate', drive, 54, dt)
    r.effort = coastSpring(r, 'effort', 'effortRate', push, 48, dt)
    r.steer = coastSpring(r, 'steer', 'rackRate', load * (0.24 + 0.76 * grip), 57 + 16 * o.kart, dt)
    r.bank = coastSpring(r, 'bank', 'bankRate', turn * (air + (1 - air) * (0.36 + 0.64 * grip)), 32 + 17 * o.kart, dt)
    const yaw = heading - 0.34 * line.lean - (0.146 * wet + 0.116 * quad + 0.077 * o.kart + 0.039 * air) * r.bank
    r.yaw = coastSpring(r, 'yaw', 'yawRate', yaw, 46 + 37 * o.kart + 12 * wheels, dt)
  } else if (blend === 1) {
    r.steer = next.steer
    r.bank = next.bank
    r.yaw = next.yaw
  } else {
    r.steer = damp(r.steer, load * (0.24 + 0.76 * grip), 29 + 10 * o.kart, dt)
    r.bank = damp(r.bank, turn * (air + (1 - air) * (0.36 + 0.64 * grip)), 16 + 9 * o.kart - 4 * o.swim, dt)
    r.yaw = damp(
      r.yaw,
      heading - 0.34 * line.lean - (0.146 * wet + 0.116 * quad + 0.077 * o.kart + 0.039 * air) * r.bank,
      23 + 19 * o.kart + 6 * wheels - 6 * o.swim,
      dt
    )
    if (next) {
      r.steer = mix(r.steer, next.steer, blend)
      r.bank = mix(r.bank, next.bank, blend)
      r.yaw = mix(r.yaw, next.yaw, blend)
    } else {
      r.effort = r.effortRate = r.push = r.transfer = r.catch = r.pushRate = r.transferRate = r.catchRate = 0
      r.rackRate = r.bankRate = r.yawRate = 0
      r.accent = p.cut
    }
  }
  r.load = damp(
    r.load,
    grip * clamp(0.61 * abs(load) + 0.55 * abs(p.roll) + 0.22 * p.low + 3.51 * max(0, p.land)),
    19,
    dt
  )
  r.camber = damp(r.camber, arc, 7, dt)
  r.stroke = mod(r.stroke + dt * (4.79 + min(2.27, speed * 0.026)) * (1 - 0.59 * p.low) * (1 - 0.74 * p.jump), TAU)
  // Sample bow, stern and both sides in the hull's own heading. Suppress
  // high frequency chop as planing speed rises. Let the hull lift clear.
  let heave = 0,
    pitch = 0,
    roll = 0
  if (wet > 0.001) {
    const x = sin(r.yaw),
      z = cos(r.yaw)
    const sample = (side, ahead) => waveY(p.x + side * z - ahead * x, D + side * x + ahead * z, time)
    const bow = sample(0, 1.04),
      tail = sample(0, -0.97)
    heave = (bow + tail + 2 * sample(0, 0)) * 0.25 * grip
    pitch = (0.046 + 0.44 * (bow - tail)) * grip
    roll = 0.54 * (sample(0.47, 0) - sample(-0.47, 0)) * grip
  }
  const last = r.heave
  r.heave = damp(last, heave, 23, dt)
  r.pitch = damp(r.pitch, pitch, 18, dt)
  r.roll = damp(r.roll, roll, 19, dt)
  if (o.surf) surfTick(p, o, dt)
  r.impact = damp(r.impact, clamp(((r.heave - last) * 1.17) / dt + 4.54 * p.land) * grip, 22, dt)
  // Each axle meets a ripple at its own travel distance.
  let compression = 0
  if (quad > 0.001) {
    const sand = s => 0.019 * sin(s * 0.82) + 0.011 * sin(s * 1.516) + 0.009 * cos(s * 0.37 + p.x * 0.91)
    compression = ((sand(D - 0.658) + sand(D + 0.658)) * 0.5 - 0.009 * r.load) * grip - 0.241 * p.land
  }
  r.shock = damp(r.shock, compression, 37, dt)
}
export function ridingLine(r, o) {
  return r.yaw * clamp(o.jet + o.atv + o.kart + o.skate + o.inline + o.fly + o.swim)
}
export function jetBank(r) {
  return r.roll - 0.396 * r.bank
}
// Down can change the collision clock instantly. Keep the rider and
// the vehicle on one visual clock that eases from the release pose.
export function airbornePhase(p) {
  const cut = p === runner && line?.roll?.abort
  if (cut) return mix(cut.clock / 0.865, 1, line.roll.returning)
  const r = p.ride
  if (r.diveAt && p.airTime >= r.diveAt) {
    const u = step(r.diveAt, 0.865, p.airTime)
    return mix(r.diveFrom / 0.865, 1, u)
  }
  return clamp(p.airTime / 0.865)
}
export function bowAngle(p) {
  return p.ride.pitch + 0.247 * p.jump * (1 - 2.39 * airbornePhase(p))
}
