'use strict'
import { uiState } from './failsafe.js'
import { PI, TAU, abs, clamp, cos, ease, max, min, mix, sin, step, transform } from './render.js'
import { signs, tilt } from './route.js'
import { bindingYaw, jointFrame } from './attachments.js'
import { mixPoint, mount } from './motion.js'
import { runner } from './rider.js'
import {
  coastLate,
  coastTechnique,
  coastTrickBody,
  coastTrickBoot,
  coastTrickFrame,
  coastTrickGrip
} from './coastAir.js'
import { frontierTrickFrame } from './frontierAir.js'
import { moves } from './lines.js'
import { boreLevel, foilWidth, waveRocker } from './surf.js'
// A single jump clock drives the body, any loose board and the landing.
// Integrate a ramp up to constant angular velocity, then brake. The
// rotation finishes early enough to spot the landing and open the knees.
function spinArc(u, from = 0.029, to = 0.902, easeIn = 0.211, easeOut = 0.283) {
  const t = clamp((u - from) / (to - from)),
    area = 1 - (easeIn + easeOut) * 0.5
  if (t < easeIn) return (t * t) / (2 * easeIn * area)
  if (t > 1 - easeOut) return 1 - ((1 - t) * (1 - t)) / (2 * easeOut * area)
  return (t - easeIn * 0.5) / area
}
export function trickClock(t) {
  return t.abort ? t.abort.u : clamp((runner.airTime - t.from) / (0.865 - t.from))
}
export function trickPhase(t) {
  return t.abort ? mix(t.abort.phase, t.abort.end, ease(t.returning)) : spinArc(trickClock(t))
}
export function releaseTrick(t, p) {
  // A quick dive mirrors the physical jump. Remember the actual pose
  // before that change, including how far the loose board has turned.
  const u = trickClock(t),
    phase = trickPhase(t)
  const start = max(p.airTime, 0.865 - p.airTime),
    end = phase > 0.354 ? 1 : 0
  t.abort = {
    u,
    phase,
    end,
    start,
    clock: p.airTime,
    duration: max(0.042, (0.865 - start) * 0.578, 0.367 * abs(end - phase))
  }
  t.returning = 0
}
export function diveTrick(t, p, dt) {
  t.returning = min(1, t.returning + dt / t.abort.duration)
  p.airTime = mix(t.abort.start, 0.865, t.returning * (0.626 + 0.374 * t.returning))
}
export function trickMotion(p, o) {
  const t = line?.roll
  if (
    !t ||
    p !== runner ||
    o.studio ||
    (uiState.mode !== 'play' && uiState.mode !== 'pause' && uiState.mode !== 'rewind')
  )
    return null
  const u = trickClock(t),
    v = trickPhase(t),
    a = t.direction
  const back = t.abort ? ease(t.returning) : 0,
    force = (1 - back) * (1 - 0.342 * step(0.217, 0.443, t.from))
  const shape = step(0.035, 0.39, u) * step(0.93, 0.593, u) * force
  const ramp = !!line.flight
  const k = {
    u,
    v,
    a,
    back,
    shape,
    force,
    ramp,
    late: !t.early,
    exit: step(0.53, 0.86, u),
    push: step(0, 0.091, u) * step(0.285, 0.106, u) * force,
    open: step(0.539, 0.801, u) * step(1, 0.82, u) * force
  }
  if (!o.wild && coastLate[o.id]) k.cue = coastTechnique(k, o, t)
  return k
}
export function trickTitle(t) {
  const { id, wild, index } = t.section
  // A late call leaves time for a grab or a short rotation.
  if (!t.early) {
    if (wild && index === 11) return 'SHUVIT'
    if (!wild) {
      if (coastLate[id]) return coastLate[id]
      if (id === 0) return 'SIDE VAULT'
      if (id === 2) return t.direction === 1 ? 'NOSE GRAB' : 'TAIL GRAB'
      if (id === 7) return 'SAFETY GRAB'
      if (id === 9) return 'RAIL GRAB'
    }
  }
  return wild?.trick || moves[id]
}
export function trickFrame(p, o) {
  if (o.wild?.cycle) return
  const k = trickMotion(p, o)
  if (!k) return
  if (k.cue) return coastTrickFrame(p, o, k)
  if (o.wild && frontierTrickFrame(p, o, k)) return
  const { a, u, v, shape: w, force, push, open, ramp, late } = k
  let x = 0,
    y = 0,
    z = 0
  let pivot = 1.97 * p.jump + 0.83
  if (o.run) {
    // Vault. Drive the lead knee through before drawing the arms in.
    y = a * ((late ? 0.853 * w : TAU * v) - 0.159 * push)
    x = -0.339 * w + 0.147 * open
    z = -a * 0.403 * w
  } else if (o.inline) {
    if (o.wild) {
      // Ice. A split leap opens across the ice and closes on one edge.
      y = a * (0.831 * w - 0.143 * open)
      z = -a * (0.128 * w - 0.071 * open)
      x = 0.079 * w
    } else {
      y = a * (late ? 0.624 * w : TAU * v)
      z = a * (0.486 * w - 0.124 * open)
      x = -0.168 * w
    }
  } else if (o.snow || o.surf) {
    const snow = o.snow
    pivot += 0.167 * (o.surf ? boreLevel(p.x, 0) : 0)
    // A low banked spin on the wave. More off-axis on a snow kicker.
    x = snow ? -0.257 * w + 0.118 * open : 0.117 * w - 0.163 * open
    z = a * (snow ? -(ramp ? 0.953 : 0.691) * w : 0.322 * w - 0.161 * open)
    y = a * ((late ? 1.277 * w : TAU * v) - 0.167 * push + 0.133 * open)
  } else if (o.skate) {
    // The rider stays above the trucks while the board rotates freely.
    y = a * (-0.209 * push + 0.126 * w - 0.053 * open)
    z = a * (0.137 * w - 0.049 * open)
    x = 0.067 * w
  }
  // Rotate about the travelling centre of mass, parallel to the slope.
  // The outside ramp transform adds lift but never changes the axis.
  const incline = tilt(o.s)
  M = transform(p.x, 0, 0, incline, 0, 0)
  M = transform(0, pivot, 0, x, 0, z)
  M = transform(0, 0, 0, 0, y, 0)
  M = transform(0, -pivot, 0, -incline, 0, 0)
  M = transform(-p.x, 0, 0)
}

// Work in the local pelvis and chest frames. Build the contact rig from
// this pose, then solve the soles and grips on the moving equipment.
export function airBody(m, p, o) {
  const k = m.air
  if (k.cue) return coastTrickBody(m, o, k)
  const { u, a, shape: w, push, open, force } = k
  const wind = step(0, 0.118, u) * step(0.39, 0.126, u) * force
  const spot = step(0.421, 0.695, u) * step(0.991, 0.742, u) * force
  if (o.run || o.inline) {
    const split = o.inline && o.wild
    m.shoulder += a * ((split ? 0.233 : 0.529) * wind - 0.304 * w + 0.38 * spot)
    m.look = a * (0.337 * wind + 0.242 * w + 0.414 * spot)
    m.neckLift = (m.neckLift || 0) + 0.096 * spot
    m.hips -= 0.071 * push + (0.128 * o.run + 0.099 * o.inline) * w + 0.071 * open
    m.lean += split ? 0.376 * w - 0.136 * open : -0.125 * push - 0.172 * w + 0.098 * open
    m.roll += a * (split ? 0.095 : -0.113) * w
    m.pelvis += a * (0.06 * wind - 0.089 * open)
  } else if (o.skate) {
    m.shoulder += a * (0.302 * wind - 0.213 * w + 0.195 * spot)
    m.hips += 0.128 * w - 0.026 * push - 0.032 * open
    m.lean += 0.119 * w - 0.091 * push - 0.13 * open
    m.roll -= a * (0.092 * wind - 0.142 * w)
    m.look = -a * (0.21 * wind - 0.262 * open)
    m.neckLift = (m.neckLift || 0) - 0.178 * w
  } else if (o.snow || o.surf) {
    // Fold toward the toe edge, pull the board toward the hand and
    // let the head find the exit before letting go of the grab.
    const grab = (k.grab = step(0.083, 0.388, u) * step(0.859, 0.563, u) * (1 - k.back))
    m.hips += 0.088 * open - 0.091 * push
    m.hips = mix(m.hips, 0.436, grab)
    m.lean = mix(m.lean, -1.047, grab)
    m.roll = mix(m.roll, -a * 0.148, grab)
    m.pelvis = mix(m.pelvis, 0.048, grab)
    m.yaw = mix(m.yaw, 1.574, grab)
    m.shoulder = mix(m.shoulder + a * (0.487 * wind + 0.413 * spot), -0.678 * a, grab)
    m.spine = -a * 0.426 * grab
    m.look = 0.212 * grab + a * (0.168 * wind + 0.476 * spot)
    m.neckLift = (m.neckLift || 0) + 0.147 * spot
  }
}
export function airLeg(m, o, p, a, C, angle) {
  if (m.air.cue) return coastTrickBoot(m, o, a, C, angle)
  const k = m.air,
    w = k.shape,
    lead = a === k.a
  let foot = null,
    tip = 0
  if (o.run) {
    // One knee leads the vault. The trailing heel stays up and behind.
    foot = lead ? [a * 0.151, -0.513, -0.293] : [a * 0.204, -0.428, 0.394]
    tip = lead ? -0.292 : -1.357
  } else if (o.inline) {
    if (o.wild) {
      foot = lead ? [a * 0.146, -0.309, -0.903] : [a * 0.131, -0.297, 0.843]
      tip = lead ? 0.33 : -1.196
    } else {
      foot = lead ? [a * 0.248, -0.286, -0.073] : [a * 0.181, -0.449, -0.423]
      tip = lead ? -0.378 : 0.211
    }
  }
  if (foot) {
    C = mixPoint(C, foot, w)
    angle = mix(angle, tip, w)
  }
  return { C, angle }
}
export function airArms(m, o, p, a, hand, elbow) {
  if (m.air.cue) return coastTrickGrip(m, o, a, hand, elbow)
  const k = m.air,
    { shape: w, open, push } = k,
    lead = a === k.a,
    g = m.gear
  let target = null,
    bend = [a * 0.709, -0.262, 0.719],
    weight = w
  if (o.run) {
    target = lead ? [a * 0.128, 0.637, -0.388] : [a * 0.214, 0.496, -0.381]
    bend = [a * 0.94, 0.013, 0.071]
    hand = mixPoint(hand, [0.81 * a, 0.423 + 0.274 * a * k.a, -0.275], open * 0.784)
  } else if (o.inline) {
    if (o.wild) {
      target = [0.914 * a, lead ? 0.491 : 0.729, lead ? -0.296 : 0.137]
      bend = [a * 0.316, -0.604, 0.53]
    } else if (lead && g[a]) {
      weight = step(0.035, 0.39, k.u) * step(0.93, 0.593, k.u) * (1 - k.back)
      // Grab the outside of the raised cuff, never the spinning wheels.
      const c = g[a].C
      target = mount(g.hip, c[0] + 0.117 * a, c[1] + 0.089, c[2] - 0.021)
      bend = [a * 1.167, -0.185, 0.122]
    } else target = [a * 0.632, 0.714, -0.356]
    hand = mixPoint(hand, [a * 0.856, 0.461, 0.162], open * 0.647)
  } else if (o.skate) {
    target = [a * (lead ? 0.761 : 0.931), lead ? 0.841 : 0.488, lead ? -0.349 : 0.157]
    hand = mixPoint(hand, [0.551 * a, 0.178, -0.167], push * 0.716)
  } else if (o.snow || o.surf) {
    if (lead && g.deck) {
      const z = -a * (o.surf ? 0.702 : 0.673)
      const x = o.surf ? -foilWidth(z / 1.109) - 0.041 : -0.216
      const y = o.surf ? 0.134 + waveRocker(z / 1.109) : 0.143
      target = mount(g.deck, x, y, z)
      g.railGrip = { a, x, y, z }
      weight = k.grab
      // Swing around the bent knee on the way to the rail and back.
      // The blend reaches the measured grip exactly at full extension.
      hand[0] += a * 0.412 * weight
      hand[1] += 0.226 * weight
      bend = [a * 1.437, 0.211, 0.241]
    } else target = [a * 0.794, 0.921, 0.059]
  }
  if (target) {
    hand = mixPoint(hand, target, weight)
    elbow = mixPoint(elbow, bend, weight)
  }
  return { hand, elbow }
}

// A street deck rolls a kickflip. A longer deck spins flat, wheels down.
// The feet follow the original deck only through the pop and the catch.
// Keep the long wheelbase out of the rotation so the board stays rigid.
export function freeDeck(g, bank, len) {
  const k = g.air,
    { a, u, back, push, force } = k
  const long = len > 1
  const spin = spinArc(u, 0.148, 0.717, 0.19, 0.241)
  const turn = mix(spin, spin > 0.41 ? 1 : 0, back)
  const loose = step(0.101, 0.254, u) * step(0.757, 0.571, u) * force
  const float = max(loose, sin(PI * turn))
  // The takeoff frame has already lifted the nose. Add a short tail
  // pop, then let the front toe extend as soon as it leaves the tape.
  const pitch = (long ? 0.123 : 0.135) * push - 0.094 * float
  const tail = 0.41 * len
  M = transform(0, 0, tail, pitch, 0, 0)
  M = transform(0, 0, -tail)
  const support = jointFrame(M, 0, 0.167, 0, 0, 0, bank)
  const flick = step(0.065, 0.191, u) * step(0.493, 0.229, u) * force
  const scoop = step(0.13, 0.264, u) * step(0.621, 0.297, u) * force
  const lead = (long ? 0.116 : 0.201) * a
  g.freeFeet = signs.map(j => {
    const front = j > 0
    const up =
      (front ? 0.126 : 0.139) * float +
      (long ? 0 : 0.057 * float * (1 - float)) +
      (front ? 0.063 * flick : 0.097 * scoop)
    const side = long ? (front ? 0.112 : -0.186) * scoop * a : front ? -lead * flick : 0.081 * scoop * a
    const z = -j * (long ? 0.344 : 0.295) + (front ? -0.136 * flick : 0.086 * push - 0.044 * float)
    const shoe = jointFrame(
      support,
      side,
      up + 0.163,
      z,
      -(front ? 0.302 : 0.22) * float,
      bindingYaw(j, 0) + (front ? -0.182 * flick : 0.153 * scoop) * a,
      front ? -0.126 * flick * a : 0.079 * scoop * a
    )
    return shoe
  })
  M = transform(
    0.044 * float * a,
    0.155 - (long ? 0.108 : 0.174) * float,
    0.082 * float,
    (long ? 0.087 : 0.109) * float,
    long ? a * (k.late ? PI : TAU) * turn : 0,
    long ? 0 : a * TAU * turn
  )
  M = transform(0, -0.155, 0)
  // A half-turn swaps the deck's edges. Keep the soles and deck on
  // the same bank as the wheels turn back into the landing line.
  return long && k.late ? cos(PI * turn) : 1
}
