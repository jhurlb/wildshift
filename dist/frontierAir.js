'use strict'
import { clamp, mix, step, transform } from './render.js'
import { tilt } from './route.js'
// The jump clock is also the replay clock. Each stroke and steering
// correction can be evaluated in either direction without accumulating
// a second set of angles on the ride.
export function frontierTrickFrame(p, o, k) {
  if (!o.wild) return false
  const { a, u, force, shape, push, open } = k
  const lift = step(0.021, 0.293, u) * step(0.649, 0.363, u) * force
  const settle = step(0.38, 0.666, u) * step(0.946, 0.71, u) * force
  const r = o.index
  let pivot = 1.97 * p.jump,
    pitch,
    yaw,
    bank
  if (r === 4) {
    // Rebound off an inflated tube and plant the other blade to square up.
    pivot += 0.409 + p.ride.heave
    pitch = 0.287 * lift + 0.136 * shape - 0.119 * settle
    yaw = a * (0.117 * push - 0.391 * shape + 0.104 * open)
    bank = a * (0.291 * lift - 0.267 * settle)
  } else if (r === 3) {
    // A last power stroke lifts the bow. Hinge at the hips on the way
    // through the crest, then flatten the hull for a planing landing.
    pivot += 0.338 + p.ride.heave
    pitch = 0.354 * lift + 0.239 * shape - 0.173 * settle
    yaw = a * (0.072 * push - 0.232 * lift + 0.105 * open)
    bank = -a * (0.161 * shape + 0.142 * settle - 0.079 * open)
  } else if (r === 2) {
    // Let the stern swing out, then catch the slide with the rudders.
    pivot += 0.542 + p.ride.heave
    pitch = 0.181 * lift - 0.072 * settle
    yaw = a * (0.836 * shape - 0.116 * push - 0.175 * open)
    bank = -a * (0.282 * shape - 0.143 * open)
  } else if (r === 5) {
    pivot += 0.583
    pitch = 0.152 * lift - 0.051 * settle
    yaw = -a * (0.205 * shape - 0.093 * open)
    bank = -a * (0.289 * shape - 0.065 * open)
  } else if (r === 7) {
    // Wingover about the hang point. Climb into a bank, turn at the
    // crest, unload into the dive and level the wing before the exit.
    pivot = 1.64 * p.jump + 1.812
    pitch = 0.286 * lift - 0.326 * settle + 0.069 * open
    yaw = -a * (0.327 * shape + 0.19 * settle)
    bank = -a * (0.941 * shape - 0.12 * open)
  } else if (r === 9) {
    // The track kicks out behind the rider. Spot the landing with
    // the skis first, then bring the track back into their line.
    pivot += 0.717
    pitch = 0.253 * lift - 0.131 * settle
    yaw = a * (0.819 * shape - 0.123 * push - 0.157 * open)
    bank = a * (0.328 * shape - 0.168 * open)
  } else return false
  // Keep the low edge of the banked craft clear over a jumpable obstacle.
  const clearance = o.wild.water ? 0.227 : r === 7 ? 0.124 : r === 5 ? 0.069 : 0.143
  const rise = clearance * step(0.003, 0.176, u) * step(0.993, 0.81, u) * force
  const slope = tilt(o.s)
  M = transform(p.x, 0, 0, slope, 0, 0)
  M = transform(0, pivot + rise, 0, pitch, 0, bank)
  M = transform(0, 0, 0, 0, yaw, 0)
  M = transform(0, -pivot, 0, -slope, 0, 0)
  M = transform(-p.x, 0, 0)
  return true
}

// The gear builders use this pose's steering and grip transforms. A
// shortened jump retracts the blade, trims the sail and centres the skis
// on the same interval as the airframe, before releasing the trick.
export function frontierAirPose(m, p, o) {
  const k = m.air,
    { a, u, force, shape: w, open } = k
  const r = o.index
  const drive = step(0, 0.217, u) * step(0.574, 0.287, u) * force
  const spot = step(0.341, 0.609, u) * step(0.944, 0.73, u) * force
  if (r === 3 || r === 4) {
    const raft = r === 4
    const hold = step(0.002, 0.222, u) * step(0.991, 0.803, u) * force
    const brace = step(0.349, 0.694, u)
    // Slide the shaft across the bow in one piece. The low blade is
    // feathered on recovery, then presented flat for the landing brace.
    k.paddle = {
      hold,
      x: a * mix(0.069, 0.119, brace),
      y: mix(1.148, raft ? 1.031 : 0.941, brace),
      z: mix(-0.581, -0.541, brace),
      yaw: a * (raft ? mix(-0.206, 0.221, brace) : mix(0.346, -0.238, brace)),
      bank: a * mix(raft ? 0.39 : -0.521, raft ? -0.377 : -0.411, brace),
      feather: mix(0.139, 1.197, brace) * hold
    }
    m.lean += (raft ? 0.034 : 0.116) * drive - (raft ? 0.239 : 0.386) * spot
    m.roll += a * ((raft ? 0.105 : -0.095) * drive - 0.197 * spot)
    m.shoulder += a * (raft ? -0.127 * drive + 0.156 * spot : 0.226 * drive - 0.224 * spot)
    m.pelvis += a * (0.051 * spot - 0.029 * drive)
    m.look = a * (0.162 * w - 0.179 * spot)
    m.neckLift = 0.083 * spot
  } else if (r === 2) {
    k.rudder = clamp(m.corner + a * (0.919 * w - 0.416 * open), -1, 1)
    k.pilotSteer = clamp(p.ride.steer + a * (0.628 * w - 0.417 * open), -1, 1)
    m.pelvis -= 0.102 * a * w
    m.roll += 0.262 * a * w
    m.lean -= 0.167 * w + 0.079 * open
    m.shoulder -= a * (0.223 * w - 0.117 * open)
    m.look = -a * 0.393 * w
  } else if (r === 5) {
    // Ease the sheet to spill wind before takeoff, then haul the clew
    // in as the pilot hikes to windward. The mast foot never moves.
    k.sheet = {
      load: step(0.002, 0.18, u) * step(0.964, 0.666, u) * force,
      angle: a > 0 ? 1.399 - 0.116 * spot : 0.95 - 0.643 * spot
    }
    m.steering = clamp(m.steering + a * (0.581 * w - 0.38 * open), -1, 1)
    m.pelvis -= 0.101 * a * w
    m.roll += 0.368 * a * w
    m.lean -= 0.168 * drive + 0.081 * spot
    m.shoulder -= a * (0.132 * drive - 0.167 * spot)
    m.look = a * (0.207 * w - 0.159 * open)
  } else if (r === 7) {
    // Shift under the keel before banking. The wing carries less of
    // the ordinary lane lean during the steepest part of the turn.
    m.chassisRoll *= 1 - 0.796 * w
    m.roll = mix(m.roll, 0.114 * a, w)
    m.pelvis = mix(mix(m.pelvis, 0.078 * a, drive), 0.056 * a, spot)
    m.cycleBack = -0.027 * drive
    m.lean += 0.071 * drive - 0.103 * spot
    m.shoulder += a * (0.019 * drive - 0.071 * spot)
    m.look = -a * (0.347 * drive + 0.283 * spot)
    m.neckLift = 0.153 * spot - 0.072 * drive
  } else if (r === 9) {
    k.droop = 0.063 * w
    m.steering = clamp(m.steering + a * (0.751 * w - 0.314 * open), -1, 1)
    const stand = w * step(0.268, 0, m.duck)
    m.hips += 0.124 * stand - 0.036 * open
    m.cycleBack += 0.037 * stand
    m.pelvis += 0.076 * a * stand
    m.roll -= 0.257 * a * stand
    m.lean -= 0.216 * stand - 0.077 * open
    m.shoulder -= a * (0.187 * stand - 0.122 * open)
    m.look = -a * (0.461 * stand + 0.077 * open)
    m.neckLift = 0.114 * w
  }
}
