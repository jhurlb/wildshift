'use strict'
import { abs, clamp, draw, exp, floor, max, min, sin, step } from './render.js'
import { softPuff } from './models.js'
import { cityCab, citySignal, isCityScenario } from './cityAudio.js'
import { audio } from './sound.js'
import { LANE, mod, skyState, speedAt, timeAt } from './route.js'
import { roadBend } from './handling.js'
import { runner } from './rider.js'
import { hitWidth } from './lines.js'
import { boostGain } from './boost.js'
import { kartField, kartTeams } from './karts.js'
import { hazardList, obstacleDepth } from './game.js'
// s is the meeting point. Reserve space for the complete vehicle up to the
// next row of rewards, side street or handoff. Its nose reaches s on cue.
function scheduleApproach(h, sec, next) {
  if (h.type || (h.id !== 0 && h.id !== 7) || h.street === 'fire' || h.street === 'stop') return
  const rail = h.id === 0
  let limit = next - max(3.7, 0.26 * speedAt(next))
  if (!rail) limit = min(limit, h.s + mod(25 - (h.s - sec.start), 60) - 4)
  const room = limit - h.s - obstacleDepth(h)
  if (room < 6) return
  const pace = rail
    ? 14.8
    : h.bus
      ? 10.4
      : h.street === 'tram'
        ? 10.81
        : h.street === 'pursuit'
          ? 19
          : h.street === 'engine'
            ? 15.5
            : 13.5
  h.drive = { room, at: timeAt(h.s), speed: pace }
}
// The row coordinate is the meeting point. Positive approach speeds face
// the player. Negative ones are being overtaken. Neighbouring swimmers and
// walkers each get less than half the gap, even when going opposite ways.
export const liveries = [0xa84027, 0x117777, 0x27466f, 0xcf8f18, 0x446c4a, 0x912f49, 0x597c92, 0x5f435c]
const rivalSignal = h => (!h.type && h.race ? 'rival' : undefined)
const roadSignal = h => (!h.type && h.drive ? 'horn' : rivalSignal(h))
const plainActors = { move: () => 0, signal: rivalSignal }
const rideActors = [
  {
    livery: true,
    signal: roadSignal,
    move(h, sec, next, index) {
      if (index % 4 !== 2) scheduleApproach(h, sec, next)
    }
  },
  {
    signal: h => (!h.type ? rivalSignal(h) : h.type === 2 ? 'prop' : h.type === 1 ? 'gull' : undefined),
    move(h, sec, next, index, variant) {
      const type = h.type
      let v = 0
      if (type) v = type === 2 ? 26 + variant : 8 + variant * 0.54
      if (!sec.wild && type === 1) {
        h.activity = index % 5 === 1 || index % 5 === 3 ? 'flock' : 'glider'
        if (h.activity === 'glider') v = 12.3 + 0.53 * variant
      }
      return v
    }
  },
  plainActors,
  {
    livery: true,
    signal: h => (!h.type ? 'fog' : h.type === 2 ? 'gull' : undefined),
    move(h, sec, next, index, variant) {
      const type = h.type
      let v = 0
      if (!type && index % 4 !== 1) v = 9 + variant * 0.94
      if (type === 2) v = 7 + variant * 0.51
      return v
    }
  },
  plainActors,
  {
    open: true,
    signal: h => (!h.type && h.race ? 'rival' : ['plume', 'paddle', 'glide'][h.type]),
    move(h, sec, next, index, variant) {
      const cruise = [0.48, 2.32, 5.16][h.type] * (0.86 + 0.05 * variant)
      return index % 2 ? cruise : -cruise
    }
  },
  {
    livery: true,
    signal: rivalSignal,
    move(h, sec, next, index) {
      if (h.type) return 0
      const { s, l } = h
      h.variant = mod(index * 5 + sec.track.round, kartTeams.length)
      h.racer = h.variant + 8 * floor(index / 8)
      h.color = kartField[h.racer].paint
      // Each successive pack pulls a little harder. Their catch points
      // stay fixed on the safe-line plan at any player speed.
      h.race = {
        start: sec.start,
        pace: 0.672 + l * 0.022 + 0.013 * floor(index / 8),
        grid: sec.start + 6 + 0.124 * (s - sec.start)
      }
    }
  },
  {
    livery: true,
    signal: roadSignal,
    move(h, sec, next) {
      scheduleApproach(h, sec, next)
    }
  },
  {
    open: true,
    signal: h => (!h.type ? 'shout' : undefined),
    move(h, sec, next, index, variant) {
      if (h.type) return 0
      const l = h.l
      h.activity = ['walk', 'dog', 'run', 'rest', 'cooler', 'surf'][index % 6]
      h.relax = h.activity === 'rest'
      if (h.relax) return 0
      // A shallow approach from the edge of the sand on the two outside
      // lines. They reach their chosen lane at the same time as the rider.
      const v = (h.activity === 'run' ? 3.62 : 1.31 + 0.049 * variant) * (mod(index, 4) < 2 ? 1 : -1)
      if (l && (h.activity === 'run' || h.activity === 'walk'))
        h.cross = Math.sign(v) * l * (h.activity === 'run' ? 0.245 : 0.437)
      return v
    }
  },
  {
    open: true,
    signal(h) {
      if (h.activity === 'paddler' || h.activity === 'lineup') return 'surfer'
      if (h.activity === 'gull' || h.activity === 'porpoise') return h.activity
    },
    move(h, sec, next, index, variant) {
      const type = h.type
      let v = 0
      // The wave travels downriver. Those waiting outside the break straddle
      // their boards. Paddlers always travel with it and are overtaken.
      h.activity =
        type === 0
          ? 'lineup'
          : type === 2
            ? 'gull'
            : ['paddler', 'log', 'porpoise', 'paddler', 'planks', 'porpoise'][index % 6]
      if (h.activity === 'gull') v = 8.4 + variant * 0.48
      if (h.activity === 'paddler') v = -7.92 - variant * 0.52
      if (h.activity === 'porpoise') v = (index % 2 ? 1 : -1) * (5.21 + variant * 0.367)
      return v
    }
  }
]
export function scheduleActor(h, sec, prev, next, index) {
  const { id, type, s, l } = h
  const variant = mod(index * 7 + floor(s * 0.619) + l, 8)
  h.variant = variant
  // Still Fjord shares the inline handling family. Its ice spires
  // are fixed to the lake and must never acquire a car's drive or horn.
  if (sec.wild && (id === 8 || id === 6 || sec.index === 10 || (!type && (sec.index === 2 || sec.index === 4)))) return
  const ride = rideActors[id] ?? plainActors
  if (!type && ride.livery) h.color = liveries[variant]
  const v = ride.move(h, sec, next, index, variant)
  if (!v) return
  const room = ride.open
    ? 0.42 * (v > 0 ? next - s : s - prev)
    : next - s - max(3.6, 0.23 * speedAt(next)) - obstacleDepth(h)
  h.drive = { room: max(1, room), at: timeAt(s), speed: v }
}
export function obstacleS(h, d = D) {
  if (h.race) {
    const { grid, pace } = h.race
    const x = h.s + (d - h.s) * pace
    return x > grid + 8 ? x : grid + 8 * exp((x - grid - 8) / 8)
  }
  if (!h.drive) return h.s
  const { room, at, speed } = h.drive
  const travel = (at - timeAt(d)) * speed
  return h.s + (d < h.s ? room * Math.tanh(travel / room) : travel)
}
export function actorX(h, s = obstacleS(h)) {
  if (h.race)
    return h.l * LANE + clamp(roadBend(s + 8) * 14, -0.112, 0.112) + 0.115 * sin(s * 0.052 + 2.63 * (h.racer ?? 0))
  return h.l * LANE + (h.cross ? 1.31 * Math.tanh(((s - h.s) * h.cross) / 1.31) : 0)
}
export function closingSpeed(h, s) {
  if (h.race) return -speed * h.race.pace * min(1, (s - h.race.grid) / 8)
  if (!h.drive) return 0
  const fraction = D < h.s ? (s - h.s) / h.drive.room : 0
  return h.drive.speed * (1 - fraction * fraction)
}
// Keep the Doppler shift continuous even when late-lap karts exceed
// sound speed. Scale both velocities together so a retreat stays a fall
// in pitch. Include the same boost that advances the track and riders.
export function passDoppler(wave, ahead, side, vehicle) {
  const pace = min(1 + boostGain * line.thrust, (0.9 * wave) / max(speed, abs(vehicle), 1))
  const listener = speed * ahead + runner.lineV * side
  return (wave + pace * listener) / (wave - pace * vehicle * ahead)
}
export function signalFor(h) {
  if (isCityScenario(h)) return citySignal(h)
  if (h.activity === 'glider') return 'wingsail'
  if (h.activity === 'flock' || (h.chapter === 7 && h.type === 1)) return 'raptor'
  if (h.chapter !== undefined && (h.id === 8 || h.id === 6 || (!h.type && h.chapter !== 3 && h.id === 3))) return
  return (rideActors[h.id] ?? plainActors).signal(h)
}
// A distant lamp can span less than a pixel. Give its lens a small
// volume of light in the mist at speed, fixed to the vehicle nose.
// Side streets and departing vehicles keep their ordinary lights.
export function lampMist(x, y, z, tint = 0xfff6e3, radius = 1, beacon = false) {
  // Roof beacons are visible from the rear of a stopped patrol car too.
  if (speed < 53 || (beacon ? abs(M[10]) : M[10]) < 0.72) return
  const d = -(M[8] * x + M[9] * y + M[10] * z + M[11])
  if (d < 24 || abs(M[0] * x + M[1] * y + M[2] * z + M[3]) > 4.25) return
  const strength = step(24, 61, d) * step(53, 126, speed) * (0.974 - 0.487 * skyState.day)
  const alpha = occlusion,
    pass = layer,
    w = radius * min(1.032, 0.228 + 0.0097 * d)
  layer = 2
  occlusion = 1 - (1 - alpha) * strength
  draw(softPuff, x, y, z, w, w * 0.809, w * 0.281, tint, 8.32)
  occlusion = alpha
  layer = pass
}
export function headlamps(h) {
  if (h.beep === undefined) return 0
  const age = elapsed - h.beep
  return step(0, 0.05, age) * step(0.25, 0.13, age) + step(0.26, 0.31, age) * step(0.57, 0.4, age)
}
export const warningTimes = new Map()
export function resetTraffic() {
  warningTimes.clear()
}
export function crowdReaction(h) {
  if (h.call === undefined) return 0
  const t = elapsed - h.call
  return step(0, 0.138, t) * step(0.69, 0.38, t)
}
// Use the same lateral footprint as hit detection, even during a lane
// change. A vehicle's meeting point can be much closer than its cab.
export function occupiesLane(h) {
  return abs(runner.x - actorX(h)) <= hitWidth(h)
}
const hornRange = 18,
  shoutRange = 12,
  rivalRange = 10
export function warningRange(sound) {
  return sound === 'shout' || sound === 'surfer' ? shoutRange : sound === 'rival' ? rivalRange : hornRange
}
export function trafficTick() {
  for (const h of hazardList()) {
    if (h.hit || h.s <= D || h.s - D > 54 || h.beep !== undefined || h.call !== undefined || !occupiesLane(h)) continue
    const sound = signalFor(h)
    if (!sound) continue
    const range = warningRange(sound)
    const scene = isCityScenario(h)
    if (obstacleS(h) - D + (scene ? cityCab(h) : 0) > range) continue
    const gap =
      sound === 'shout'
        ? 2.24
        : sound === 'surfer'
          ? 1.25
          : scene || sound === 'fog' || h.id === 0
            ? 1.35
            : sound === 'horn'
              ? 1.04
              : 0.56
    if (elapsed - (warningTimes.get(sound) ?? -10) < gap) continue
    if (sound === 'shout') h.call = elapsed
    else h.beep = elapsed
    warningTimes.set(sound, elapsed)
    // A late frame can carry this row out of range before audio.update().
    audio.fx(scene ? 'cityWarning' : sound, h)
  }
}

// Select two nearest active pairs of lamps. Use the vehicle position in
// course space so pools of light stay on the street through bends.
export const beams = [
  [0, 0, 0],
  [0, 0, 0]
]
export function aimLights() {
  let count = 0
  for (const h of hazardList()) {
    if (h.hit || !h.drive || (h.id !== 0 && h.id !== 7)) continue
    const near = obstacleS(h) - D
    if (near <= -8 || near >= 49) continue
    const power = step(-8, -2, near) * step(49, 36, near) * (0.19 + 0.74 * (1 - skyState.day) + 0.68 * headlamps(h))
    const beam = beams[count++]
    beam[0] = h.l * LANE
    beam[1] = -near
    beam[2] = power
    if (count === 2) break
  }
  for (; count < 2; count++) beams[count][2] = 0
}
