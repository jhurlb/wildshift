'use strict'
import { uiState } from './failsafe.js'
import { abs, at, cam, cos, damp, draw, fade, gem, max, min, mix, round, sin, step } from './render.js'
import { scorePart } from './fallbackMusic.js'
import { audio } from './sound.js'
import { height, mod, runState, section, speedAt, tilt } from './route.js'
import { boostMark } from './pickups.js'
import { runner } from './rider.js'
import { fitText, hit, hudInk, midInk, white } from './interface.js'
import { flowMultiplier } from './lines.js'
import { frontierBoostTrace, frontierBoostWake } from './frontierBoost.js'
import { waterBoostWake } from './watersideBoost.js'
import { coastBoostWake, exhaustLight } from './coastBoost.js'
import { notifyGame } from './game.js'
// Build one boost through moves and coins. A pickup grants an extra full
// boost and keeps the progress already earned, even during a sprint.
export const boostCost = 50,
  boostSeconds = 3,
  boostGain = 0.25,
  spareBoostCoins = 15,
  surgeCoinBonus = 1
export function chargeBoost(n) {
  if (uiState.mode !== 'play' || line.surge > 0 || line.charge >= boostCost) return
  line.charge = min(boostCost, line.charge + n)
  if (line.charge === boostCost) audio.fx('charged')
}
const boostNotice = { ready: 'BOOST READY', pair: '2 BOOSTS READY', queued: 'BOOST BANKED' }
export function bankBoost() {
  if (line.reserve === boostCost) {
    runState.score += spareBoostCoins
    notifyGame(`+${spareBoostCoins} COINS`)
  } else {
    line.reserve = line.charge
    line.charge = boostCost
    notifyGame(line.reserve === boostCost ? boostNotice.pair : line.surge ? boostNotice.queued : boostNotice.ready)
  }
  audio.fx('boostCell')
}
export function takeCoin() {
  runState.score += (line.flow ? flowMultiplier : 1) + (line.surge > 0 ? surgeCoinBonus : 0)
  line.trialScore++
  chargeBoost(1)
}
export function fireBoost() {
  if (uiState.mode !== 'play' || line.charge !== boostCost || line.surge > 0) return
  line.charge = line.reserve
  line.reserve = 0
  line.surge = boostSeconds
  line.stream.length = 0
  // A quick activation can beat the pickup banner by almost two seconds.
  // Keep simultaneous coin awards and route notices on screen.
  if (runState.noteTime > 0 && Object.values(boostNotice).includes(runState.note)) runState.noteTime = 0
  audio.fx('surge')
}
export function cutBoost() {
  if (!line.surge) return
  line.surge = 0
  line.stream.length = 0
  audio.fx('cancelSurge')
}
// Integrate the cubic ease rather than adding a distance per rendered
// frame. Input windows, launch trajectories and contacts use this same dt.
function boostIntegral(t) {
  function ramp(x, width) {
    if (x <= 0) return 0
    if (x >= width) return x - 0.5 * width
    const u = x / width
    return width * u * u * u * (1 - 0.5 * u)
  }
  return ramp(t, 0.29) - ramp(t - (boostSeconds - 0.48), 0.48)
}
export function boostStep(dt) {
  if (!line.surge) {
    line.thrust = damp(line.thrust, 0, 14, dt)
    if (line.thrust < 0.001) line.thrust = 0
    return dt
  }
  const a = boostSeconds - line.surge
  line.surge = max(0, line.surge - dt)
  const b = boostSeconds - line.surge
  line.thrust = step(0, 0.29, b) * step(boostSeconds, boostSeconds - 0.48, b)
  if (line.surge < 1e-8) {
    line.surge = 0
    line.thrust = 0
    line.stream.length = 0
  }
  return dt + boostGain * (boostIntegral(b) - boostIntegral(a))
}
// Width in radians, camera travel in metres and response to thrust.
// A propeller or a carving edge takes longer to load than a race engine.
const boostViews = [
  [0.086, 0.213, -0.11], // run
  [0.108, 0.224, -0.49], // wingsuit
  [0.093, 0.274, -0.32], // snowboard
  [0.107, 0.345, 0.24], // jet ski
  [0.087, 0.242, 0.02], // skateboard
  [0.072, 0.176, -0.56], // sea scooter
  [0.11, 0.356, 0.44], // kart
  [0.082, 0.216, -0.14], // inline
  [0.101, 0.349, 0.31], // ATV
  [0.091, 0.265, -0.39], // surf
  [0.095, 0.274, 0.17], // BMX
  [0.088, 0.246, -0.06], // road bike
  [0.102, 0.321, 0.07], // airboat
  [0.074, 0.193, -0.34], // kayak
  [0.081, 0.231, -0.23], // raft
  [0.099, 0.282, -0.57], // land yacht
  [0.109, 0.344, 0.39], // motocross
  [0.103, 0.22, -0.52], // hang glider
  [0.096, 0.293, 0.05], // downhill bike
  [0.105, 0.344, 0.21], // snowmobile
  [0.079, 0.197, -0.27], // ice skates
  [0.093, 0.256, -0.08] // longboard
]
export function boostCamera(sec, slope, portrait) {
  const t = line.thrust
  if (!t) return
  let [width, back, response] = boostViews[scorePart(sec)]
  const edge = sec.u < sec.end ? sec.start : sec.finish
  const cross = edge ? step(0.72, -0.72, abs(D - edge) / speedAt(edge)) : 0
  if (cross) {
    const other = boostViews[scorePart(section(D < edge ? edge : edge - 1))]
    width = mix(width, other[0], cross)
    back = mix(back, other[1], cross)
    response = mix(response, other[2], cross)
  }
  // The lens leads the pull. Both meet the same endpoints in either
  // direction, so easing out or rewinding needs no extra camera history.
  const ease = t * (1 - t),
    gain = (1 - 0.14 * portrait) * (1 - 0.13 * line.boost)
  const drive = mix(response, 0.4, 0.8 * t)
  const pull = back * gain * (t + ease * (drive - 0.1))
  cam.z += pull
  cam.y += pull * (0.4 - slope)
  cam.fov += width * gain * (t + ease * (drive + 0.1))
}
export function boostMeter({ edge, strip, k }) {
  const active = line.surge > 0,
    full = line.charge === boostCost,
    ready = full && !active
  const width = 132,
    x = (edge - width / 2) * k,
    y = strip * k
  const press = ready ? hit('boost', 'Activate three second speed boost', x, y, k * width, 51 * k) : 1
  const touch = globalThis.navigator?.maxTouchPoints > 0
  const warm = 0xffb442
  const amount = active ? line.surge / boostSeconds : line.charge / boostCost
  at(
    x,
    y,
    22,
    0,
    0,
    0,
    () => {
      const glow = ready ? 0.5 + 0.5 * sin(time * 6.78) : 0
      const color = ready ? hudInk : active ? 0xffdd8d : white
      round(0, 0, 0, width, 39, 2, 4, ready ? fade(warm, 0xffdf98, glow * 0.73) : hudInk)
      boostMark(-47 + glow, 3, 7, 11.9 + glow, ready)
      const status = active
        ? full
          ? 'NEXT READY'
          : '+1 PER COIN'
        : ready && line.reserve === boostCost
          ? '2 BOOSTS'
          : ready && !touch
            ? 'SHIFT / GO'
            : 'BOOST'
      fitText(status, 10, 3, 4, 12, 89, color, 0.062)
      round(0, -11, 4, 108, 4, 1, 1.9, ready ? 0x784519 : midInk)
      if (amount > 0.001) round(-54 * (1 - amount), -11, 6, 108 * amount, 4, 1, 1.9, ready ? white : warm)
      const saved = (active ? line.charge : line.reserve) / boostCost
      if (saved > 0.001) round(-54 * (1 - saved), -16, 6, 108 * saved, 1.9, 1, 0.89, ready ? hudInk : warm)
    },
    k * press
  )
}
// Only the skateboard needs a separate path on Coast. Other rides
// already record footfalls, carving edges, propellers or wheel ruts.
export function traceBoost(o) {
  if (!line.surge) return
  if (o.wild) return frontierBoostTrace()
  if (o.id !== 4) return
  const v = line.stream,
    last = v.at(-1)
  if (last && D - last.s < 0.296) return
  const r = runner.ride,
    yaw = r.yaw + 0.155 * runner.low,
    truck = yaw + 0.204 * r.steer
  // Centre and half-axle in the course frame, including the countersteer.
  v.push({
    s: D,
    x: runner.x + 0.41 * sin(yaw),
    rear: 0.41 * cos(yaw),
    dx: 0.216 * cos(truck),
    ds: 0.216 * sin(truck)
  })
  while (v.length > 19 || D - v[0].s > 6.2) v.shift()
}
export function boostWake(o) {
  exhaustLight.power = 0
  const intensity = line.thrust
  if (intensity < 0.002 || uiState.mode === 'shields' || uiState.mode === 'over' || uiState.mode === 'fall') return
  if (o.wild) return frontierBoostWake(o)
  const oldLayer = layer,
    saved = occlusion
  layer = 2
  const wet = o.swim > 0.5,
    cold = o.snow > 0.5 || [9, 10].includes(o.index)
  const light = wet ? 0xa3ffff : cold ? 0xf4f9ff : 0xffde87,
    heat = wet ? 0x43c4ff : cold ? 0x588dff : 0xff5c17
  if (o.id === 6) coastBoostWake(o)
  else if (!waterBoostWake(o)) {
    coastBoostWake(o)
    layer = oldLayer
    occlusion = saved
    return
  }
  // Sparse wind shear at the outer edges. Each fleck is a closed 3D mesh,
  // depth-tested against the entire scene, never a screen-aligned streak.
  for (let i = 0; i < 57; i++) {
    const a = i % 2 ? 1 : -1,
      phase = mod(D / 23 + i * 0.61803399, 1)
    const across = 2.62 + 1.97 * sin(0.83 * i) * sin(0.83 * i),
      z = -19 + 23 * phase
    const p = height(D - z) - trackY
    const y = p + 2.78 + 3.14 * sin(17.213 * i) + 0.55 * o.air
    const k = step(0, 0.24, phase) * step(0.99, 0.71, phase) * intensity
    if (!k) continue
    occlusion = 1 - k * (i % 5 ? 0.49 : 0.79)
    const x = cam.x + a * across
    at(x, y, z, tilt(D - z), 0, 0, () => {
      draw(gem, 0, 0, 0, 0.016 + 0.012 * k, 0.024, 1.93 + 1.926 * phase, i % 5 ? light : heat, 8.042)
    })
  }
  layer = oldLayer
  occlusion = saved
}
