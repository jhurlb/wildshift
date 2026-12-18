'use strict'
import { uiState } from './failsafe.js'
import { frontier } from './frontier.js'
import {
  PI,
  TAU,
  abs,
  at,
  atan2,
  ball,
  box,
  clamp,
  cos,
  cyl,
  draw,
  exp,
  floor,
  half,
  max,
  mesh,
  min,
  mix,
  quad,
  rod,
  round,
  sin,
  step
} from './render.js'
import { loft, surface } from './models.js'
import { hull, hullMesh, wing } from './worldModels.js'
import { berry, cream, height, ink, mod, orange, section, signs, speedAt, tilt } from './route.js'
import { bladeTrace, waveY } from './dynamics.js'
import { bowAngle } from './handling.js'
import { axisOf, dot3 } from './attachments.js'
import { mixPoint, mount } from './motion.js'
import { navy, runner, skateDeck } from './rider.js'
import { tire } from './vehicles.js'
import { carbon, vermilion } from './coast.js'
import { linen } from './strand.js'
import { alloy, graphite } from './crossings.js'
import { frontierAirPose } from './frontierAir.js'
import { bikeOutlet, frontierBoostPose, sledOutlet } from './frontierBoost.js'
// The bike, boat and glider builders publish their actual moving
// attachment frames. Limb IK consumes them in the pelvis coordinate system.
export const tender = hullMesh(
  [
    [-1.77, 0, 0, 0.36],
    [-1.54, 0.207, 0.156, 0.24],
    [-1.07, 0.349, 0.228, 0.1],
    [-0.3, 0.434, 0.233, 0.081],
    [0.54, 0.389, 0.224, 0.081],
    [1.37, 0.215, 0.144, 0.131],
    [1.66, 0, 0, 0.19]
  ],
  24,
  3,
  0.82
)
const outrigger = hullMesh(
  [
    [-1.52, 0, 0, 0.27],
    [-1.39, 0.19, 0.18, 0.16],
    [-0.87, 0.222, 0.232, 0],
    [0.91, 0.219, 0.228, 0],
    [1.27, 0.184, 0.194, 0.041],
    [1.48, 0, 0, 0.09]
  ],
  18,
  2
)
const gliderCloth = loft(
  [
    [0, 0.067, 1.05, -0.04],
    [0.54, 0.12, 0.846, -0.17],
    [1.11, 0.083, 0.67, -0.017],
    [1.65, 0.07, 0.475, 0.14],
    [2.36, 0.054, 0.313, 0.42],
    [2.67, 0.032, 0.09, 0.52]
  ],
  20
)
export const racingRim = surface(28, 8, (i, t) => {
  const q = (i * TAU) / 8
  return [0.093 * sin(q), (0.91 + 0.09 * cos(q)) * cos(t), (0.91 + 0.09 * cos(q)) * sin(t)]
})
function bicycleWheel(x, y, z, r, thick, accent, travel = D) {
  at(x, y, z, -travel / r, 0, 0, () => {
    draw(racingRim, 0, 0, 0, r * thick, r, r, ink, 4.12)
    draw(racingRim, 0, 0, 0, r * 0.81, r * 0.834, r * 0.834, graphite, 6.52)
    const axle = thick > 1.8 ? 0.118 : 0.096
    rod([-axle, 0, 0], [axle, 0, 0], 0.082, alloy, 1, 12, 6.5)
    for (let j = 0; j < 16; j++) {
      let t = (j * PI) / 8
      rod([j % 2 ? 0.049 : -0.049, 0, 0], [0, 0.803 * r * cos(t), 0.803 * r * sin(t)], 0.009, alloy, 1, 5, 6.51)
      if (thick > 1.34)
        at(0, r * cos(t), r * sin(t), t, 0, 0, () => box(0, 0, 0, r * thick * 0.155, 0.021, 0.073, carbon, 4.12))
    }
    at(0, r * 0.86, 0, 0, 0, 0, () => box(0, 0, 0, 0.063, 0.02, 0.149, accent, 3.93))
  })
}
function grabBar(gear, y, z, width, turn) {
  at(0, y, z, 0, -turn * 0.191, 0, () => {
    const points = []
    for (const a of signs) {
      rod([0, -0.04, -0.092], [a * (width - 0.092), 0, 0], 0.036, alloy, 1, 10, 6.52)
      rod([a * (width - 0.105), 0, 0], [a * (width + 0.096), 0, 0], 0.046, ink, 1, 12, 4.12)
      rod([a * (width - 0.11), 0, 0], [a * (width - 0.014), -0.062, -0.093], 0.013, graphite)
      points.push([width * a, 0, 0])
    }
    gear.bars = { frame: M, points }
  })
}
// Rotation about +X must decrease. The top of each wheel and crank
// advances toward the vanishing point (-Z), including on the left side.
export function crankAngle(i, clock = time) {
  return -0.4 - clock * (i === 1 ? 9 : 7.7)
}
function cycleModel(i, gear, steer, air = null) {
  const moto = i === 6,
    bmx = i === 0,
    road = i === 1
  const wheel = bmx ? 0.265 : 0.345,
    span = moto ? 0.714 : road ? 0.541 : 0.59
  const tireWidth = road ? 0.61 : moto ? 2.18 : bmx ? 1.16 : 1.42
  const c = road ? 0xaed9df : moto ? vermilion : bmx ? 0xd6a92f : 0x399b8e
  const barY = road ? 1.052 : moto ? 1.111 : bmx ? 1.087 : 1.118,
    rake = moto ? 0.296 : road ? 0.226 : bmx ? 0.19 : 0.217
  const seat = moto ? 0.961 : 0.935,
    crank = [0, 0.337, 0.067],
    head = [0, 0.79, -0.44 + (0.79 - barY) * Math.tan(rake)],
    saddle = [0, seat, 0.104]
  const pipe = (a, b, w = 0.057, col = c) => rod(a, b, w, col, 1, 12, 4.03)
  const hub = [0, wheel, span]
  bicycleWheel(...hub, wheel, tireWidth, c, gear.travel)
  pipe(crank, head, 0.089)
  pipe(crank, saddle, 0.061, graphite)
  pipe(head, saddle, 0.061)
  for (const a of signs) {
    // Run the rear stays past the tire, inside the crank arms.
    const rear = [a * (moto ? 0.111 : 0.091), wheel, span]
    const seatEnd = i === 8 ? [a * 0.058, 0.721, 0.091] : [a * (moto ? 0.098 : 0.058), seat, 0.104]
    pipe(rear, seatEnd, 0.033)
    pipe(rear, [a * (moto ? 0.109 : 0.055), crank[1], crank[2]], moto ? 0.042 : 0.023, graphite)
    if (moto) pipe(rear, [a * 0.124, 0.593, 0.117], 0.057, alloy)
  }
  if (i === 8) {
    // Link the swingarm to a compact shock inside the front triangle.
    rod([-0.072, 0.721, 0.091], [0.072, 0.721, 0.091], 0.058, ink)
    pipe([0, 0.721, 0.091], [0, 0.753, -0.081], 0.049, graphite)
    pipe([0, 0.753, -0.081], [0, 0.517, -0.162], 0.036, alloy)
    pipe([0, 0.753, -0.081], [0, 0.604, -0.132], 0.081, carbon)
  }
  round(0, seat, 0.106, moto ? 0.325 : 0.227, 0.116, moto ? 0.7 : 0.321, 0.05, carbon, 4.12)
  // The fork, axle and stem share a steering axis through the headset.
  const frontSpan = road ? 0.604 : i === 8 ? 0.61 : span
  function fork() {
    const side = moto ? 0.111 : road ? 0.066 : 0.087
    bicycleWheel(0, wheel, -frontSpan, wheel, tireWidth, c, gear.travel)
    pipe([-side, head[1], head[2]], [side, head[1], head[2]], moto ? 0.078 : 0.056, graphite)
    for (const a of signs) {
      const front = [a * side, wheel, -frontSpan],
        yoke = [a * side, head[1], head[2]]
      if (bmx || road) pipe(front, yoke, road ? 0.036 : 0.044, c)
      else {
        const joint = mixPoint(front, yoke, moto ? 0.435 : 0.587)
        pipe(front, joint, moto ? 0.061 : 0.055, graphite)
        rod(joint, yoke, moto ? 0.053 : 0.036, moto ? 0xc69853 : alloy, 1, 12, 6.52)
      }
    }
    const stem = [0, barY - 0.062, -0.472]
    pipe(head, stem, 0.049, alloy)
    pipe(stem, [0, barY - 0.04, -0.532], 0.042, graphite)
    grabBar(gear, barY, -0.44, road ? 0.305 : i === 8 ? 0.292 : 0.355, 0)
    if (moto) {
      at(0, 0.813, -0.677, 0.139, 0, 0, () => round(0, 0, 0, 0.239, 0.069, 0.669, 0.03, c, 4.02))
      at(0, 0.924, -0.519, -0.21, 0, 0, () => {
        round(0, 0, 0, 0.352, 0.314, 0.074, 0.061, cream, 4.02)
        box(0, 0, -0.042, 0.16, 0.11, 0.021, carbon, 6.29)
      })
    }
  }
  const turn = (air?.bar || 0) - 0.191 * steer
  if (turn) {
    at(0, barY, -0.44, rake, 0, 0, () => at(0, 0, 0, -rake, turn, 0, () => at(0, -barY, 0.44, 0, 0, 0, fork)))
  } else fork()
  if (moto) {
    round(0, 0.552, 0.014, 0.327, 0.429, 0.49, 0.09, graphite, 4.32)
    for (let j = 0; j < 7; j++) box(0, 0.49 + j * 0.036, 0.054, 0.391, 0.016, 0.334, alloy, 6.52)
    rod([0.167, 0.516, 0.18], [0.218, 0.83, 0.699], 0.114, alloy, 1.34, 14, 6.5)
    rod([0.218, 0.83, 0.697], bikeOutlet, 0.113, graphite, 0.778, 12, 6.52)
    rod([0.221, 0.84, 0.792], bikeOutlet, 0.094, alloy, 1, 12, 6.5)
    rod([0.221, 0.845, 0.829], [0.221, 0.845, 0.841], 0.069, ink, 1, 10)
    for (const a of signs) round(0.188 * a, 0.79, -0.102, 0.091, 0.325, 0.719, 0.039, c, 4.02)
    round(0, 0.826, 0.57, 0.31, 0.112, 0.469, 0.052, c, 4.01)
    round(0, 0.889, 0.799, 0.209, 0.059, 0.069, 0.022, 0xf55323, 3.94)
  }
  if (!moto) {
    // Drive-side sprocket, chain and return run.
    rod([0.044, 0.337, 0.067], [0.077, 0.337, 0.067], 0.187, graphite, 1, 16, 6.29)
    for (let a of signs) rod([0.062, 0.337 + a * 0.089, 0.067], [0.062, wheel + 0.043 * a, span], 0.017, ink, 1, 5)
    rod([0.039, wheel, span], [0.074, wheel, span], 0.092, alloy, 1, 12, 6.51)
    round(0, seat + 0.052, 0.154, 0.188, 0.047, 0.174, 0.011, 0x7b4227, 4.11)
  } else {
    for (const a of signs) round(0.238 * a, 0.658, 0.106, 0.026, 0.203, 0.3, 0.012, cream, 4.01)
  }
  const pedals = []
  const phase = moto ? 0 : crankAngle(i, gear.pedalTime) + (air?.crank || 0)
  if (!moto) pipe([-0.107, crank[1], crank[2]], [0.107, crank[1], crank[2]], 0.06, alloy)
  for (const a of signs) {
    const y = crank[1] + (moto ? 0 : a * cos(phase) * 0.153),
      z = crank[2] + (moto ? 0 : a * sin(phase) * 0.153)
    const x = a * (moto ? 0.265 : 0.172)
    if (moto) pipe([0, y, z], [x, y, z], 0.044, alloy)
    else {
      // Each arm runs outside the chainring. The free spindle lets the
      // platform stay horizontal while the arm and foot orbit together.
      const ax = a * 0.099
      pipe([ax, crank[1], crank[2]], [ax, y, z], 0.036, alloy)
      pipe([ax, y, z], [a * 0.245, y, z], 0.025, alloy)
      for (const end of signs) box(x, y + 0.015, z + 0.049 * end, 0.127, 0.009, 0.019, graphite, 6.3)
    }
    box(x, y, z, 0.143, 0.032, 0.118, ink, 4.12)
    pedals.push([x, y + 0.115, z + 0.065])
  }
  gear.pegs = { frame: M, points: pedals }
}
// A blade on each end of one shaft. At a transfer it settles onto
// the bow clips before the boat and its paddler go separate ways.
function oars(gear, r, turn, tuck, dock, raft) {
  const t = r.stroke,
    q = sin(t),
    c = cos(t),
    row = 1 - dock
  for (const a of signs) {
    const x = (raft ? 0.549 : 0.219) * a
    rod([x, 0.236, -1.204], [x, 0.461, -1.204], 0.034, alloy, 1, 7)
    round(x, 0.441, -1.204, 0.093, 0.049, 0.096, 0.018, graphite, 6.51)
  }
  // Slide toward the working side. A steeper stroke keeps the short
  // blade in the current while the shaft clears the inflated tube.
  const drive = gear.boost?.load || 0
  const stroke = row * (1 - 0.819 * tuck)
  const y = 1.036 - 0.319 * tuck - 0.107 * q * q * (1 - tuck) + 0.016 * c * c
  // Send the high hand over the bow. Shorten the reach as the
  // low blade bites so the opposite elbow stays soft at full bank.
  const reach = -0.557 - 0.29 * tuck - 0.018 * q * q - drive * (0.051 + 0.009 * c)
  const x = -(0.214 + 0.063 * drive) * q * stroke
  const yaw = (0.144 * c + 0.327 * q + 0.094 * turn) * stroke,
    bank = ((0.736 + 0.061 * drive) * q + 0.009 * turn) * stroke
  const blade = gear.air?.paddle
  const hold = blade ? blade.hold * (1 - 0.642 * tuck) : 0
  const brace = (v, key) => (hold ? mix(v, blade[key], hold) : v)
  at(
    brace(x, 'x'),
    brace(mix(0.483, y, row), 'y'),
    brace(mix(-1.204, reach, row), 'z'),
    blade?.feather || 0,
    brace(yaw, 'yaw'),
    brace(bank, 'bank'),
    () => {
      rod([-1.148, 0, 0], [1.148, 0, 0], 0.042, graphite, 1, 14, 6.29)
      for (let a of signs) {
        rod([a * 0.297, 0, 0], [a * 0.534, 0, 0], 0.05, ink)
        ball(a * 1.137, 0, 0, 0.475, 0.244, 0.054, 0xf58032, 4.03)
      }
      gear.bars = {
        frame: M,
        points: [
          [-0.417, 0, 0],
          [0.417, 0, 0]
        ]
      }
    }
  )
}
function waterRig(i, r, gear, turn, tuck, dock, fold, spin) {
  const raft = i === 4,
    fan = i === 2
  if (raft || fan) {
    for (let a of signs) {
      hull(outrigger, raft ? orange : 0x4a6864, 4.01, a * 0.61, 0.16)
      for (let j = -2; j <= 2; j++) {
        rod([a * 0.616, 0.391, j * 0.451], [a * 0.616, 0.391, j * 0.451 + 0.12], 0.042, ink)
        rod([a * 0.815, 0.17, j * 0.451], [a * 0.822, 0.17, j * 0.451 + 0.089], 0.104, navy)
      }
      at(0, 0.18, a * 1.17, 0, half, 0, () => hull(outrigger, raft ? orange : graphite, 4.02), 1, 0.91, 0.44)
    }
    round(0, 0.104, 0, 1.25, 0.244, 2.54, 0.106, graphite, 4.12)
  } else {
    hull(tender, 0xe66623)
    ball(0, 0.3, 0.04, 0.623, 0.134, 1.583, ink, 4.12)
    for (const a of signs) rod([0.27 * a, 0.326, 0.5], [0.27 * a, 0.326, -0.48], 0.047, cream)
  }
  round(0, 0.334, 0.146, 0.637, 0.142, 0.508, 0.051, ink, 4.12)
  round(0, 0.523, 0.332, 0.561, 0.53, 0.106, 0.05, navy, 4.12)
  for (const a of signs) {
    rod([a * 0.244, 0.158, 0.29], [a * 0.244, 0.412, 0.29], 0.046, ink)
    if (raft || fan) rod([a * 0.39, 0.25, -0.56], [a * 0.39, 0.26, 0.8], 0.034, alloy)
    else for (let z of [-1.04, 0.89]) rod([a * 0.224, 0.308, z], [0, 0.328, z + 0.22], 0.014, graphite)
  }
  if (!fan) {
    gear.pegs = { frame: M, points: signs.map(a => [a * 0.184, 0.381, -0.76]) }
    for (const a of signs) round(a * 0.184, 0.261, -0.732, 0.181, 0.054, 0.23, 0.018, graphite, 4.12)
    oars(gear, r, turn, tuck, dock, raft)
  } else {
    // Lower the fan aft over the transom for boarding. The bracket,
    // shroud, propeller and rudders all turn on the same hinge.
    rod([-0.51, 0.277, 0.811], [0.51, 0.277, 0.811], 0.082, alloy, 1, 9)
    at(0, 0.277, 0.811, 1.22 * fold, 0, 0, () =>
      at(0, -0.277, -0.811, 0, 0, 0, () => {
        for (let a of signs) rod([0.44 * a, 0.31, 0.811], [0.21 * a, 0.994, 1.006], 0.078, alloy)
        at(0, 1.04, 1.02, 0, 0, 0, () => {
          if (gear.boost) {
            gear.boost.fan = M
            gear.boost.spin = spin
          }
          for (let j = 0; j < 20; j++) {
            const ring = n => [sin((n * PI) / 10) * 0.708, cos((n * PI) / 10) * 0.708, 0.052]
            rod(ring(j), ring(j + 1), 0.031, alloy)
            if (!(j % 2)) rod([0, 0, 0.054], ring(j), 0.011, ink)
          }
          for (let j = 0; j < 3; j++)
            at(0, 0, -0.044, 0, 0, spin + (j * TAU) / 3, () => {
              round(0, 0.364, 0, 0.116, 0.608, 0.062, 0.027, graphite)
              box(0, 0.621, 0, 0.119, 0.075, 0.072, orange)
            })
          ball(0, 0, 0, 0.304, 0.304, 0.317, ink, 4.12)
          for (const a of signs)
            at(a * 0.286, 0, 0.16, 0, -0.424 * (gear.air?.rudder ?? turn), 0, () => {
              round(0, 0, 0, 0.041, 1.16, 0.179, 0.017, 0x5a6865, 6.18)
              box(0, 0, 0.101, 0.039, 1.121, 0.034, orange, 6.18)
            })
        })
      })
    )
    for (const a of signs) round(a * 0.364, 0.24, -0.136, 0.182, 0.035, 0.289, 0.013, graphite, 4.12)
    rod([0, 0.24, -0.801], [0, 1.106, -0.732], 0.064, graphite)
    grabBar(gear, 1.146, -0.64, 0.363, gear.air?.pilotSteer ?? r.steer)
    gear.pegs = { frame: M, points: signs.map(a => [a * 0.364, 0.347, -0.086]) }
  }
}
// The luff lies directly on the mast. Tension and wind bow the
// leech outwards, with sewn battens crossing the curved panels.
export function sailPanel(u, v) {
  const full = 0.185 * sin(PI * u)
  return [v * (1.44 * (1 - u) + full), 0.624 + u * 2.8, 0.05 * u + 0.19 * sin(v * PI) * (1 - u)]
}
// Windsurf-style monofilm between the reinforced foot and top. Split
// the cloth along shared vertices so there is no second skin under
// the window. Preserve the mast, battens and boom when the sail reefs.
const yachtSail = (() => {
  const panels = [[], [], [], []]
  for (let j = 0; j < 18; j++)
    for (let k = 0; k < 14; k++) {
      const point = (a, b) => sailPanel((j + a) / 18, (k + b) / 14)
      const window = j >= 4 && j < 13 && k < 12 - (j === 4 || j === 12 ? 1 : 0)
      const band = j === 2 || j === 14 || (j >= 4 && j < 14 && k === 13)
      const index = window ? 3 : band ? 1 : j === 3 || j === 13 || j >= 17 ? 2 : 0
      const panel = panels[index]
      quad(panel, point(0, 0), point(0, 1), point(1, 1), point(1, 0))
      if (!window) quad(panel, point(0, 0), point(1, 0), point(1, 1), point(0, 1))
    }
  return panels.map(p => mesh(p))
})()
function sailCart(gear, turn, tuck, steer, dock) {
  round(0, 0.244, 0, 0.821, 0.259, 1.91, 0.096, 0x147783, 4.02)
  rod([-0.922, 0.233, 0.59], [0.922, 0.233, 0.59], 0.066, alloy)
  const axle = -(gear.travel ?? D)
  for (let a of signs) tire(0.919 * a, 0.235, 0.59, 0.234, 0.151, cream, axle)
  at(0, 0.235, -1.04, 0, -0.389 * steer, 0, () => tire(0.001, 0, 0, 0.234, 0.122, cream, axle))
  round(0, 0.382, 0.134, 0.628, 0.096, 0.521, 0.04, ink, 4.12)
  at(0, 0.59, 0.38, 0.251, 0, 0, () => round(0, 0, 0, 0.61, 0.54, 0.083, 0.04, carbon, 4.12))
  for (let a of signs) {
    rod([a * 0.291, 0.39, -0.528], [a * 0.891, 0.218, 0.589], 0.059, alloy)
    rod([a * 0.317, 0.405, -0.616], [a * 0.318, 0.261, -0.802], 0.054, graphite)
  }
  // Reef the battens down the telescoping spar at a low gate. The
  // sheet stays attached throughout the change in trim. A free-standing
  // mast bears against the reinforced bow socket, clear of the crew.
  let sail
  const reef = mix(1 - 0.656 * tuck, 0.064, dock)
  const sheet = gear.air?.sheet
  const slack = mix(
    0.679 + 0.216 * steer + 0.147 * turn + 0.037 * sin(3.21 * time) + 0.194 * (gear.boost?.load || 0),
    0.933,
    tuck
  )
  const yaw = sheet ? mix(slack, sheet.angle, sheet.load) : slack
  at(
    0,
    0.241,
    -0.962,
    0,
    yaw,
    -0.143 * turn,
    () =>
      at(0, -0.241, 0, 0, 0, 0, () => {
        sail = M
        if (gear.boost) gear.boost.sail = M
        rod([0, 0.241, 0], [0, 3.46, 0.051], 0.063, graphite, 0.72, 14)
        draw(yachtSail[0], 0, 0, 0, 1, 1, 1, 0xeb9d25, 3.63)
        draw(yachtSail[1], 0, 0, 0, 1, 1, 1, 0x116a76, 3.63)
        draw(yachtSail[2], 0, 0, 0, 1, 1, 1, cream, 3.63)
        const alpha = occlusion,
          pass = layer
        layer = 2
        occlusion = 1 - (1 - alpha) * 0.398
        draw(yachtSail[3], 0, 0, 0, 1, 1, 1, 0x3391a4, 8.245)
        occlusion = alpha
        layer = pass
        for (const j of [4, 13]) {
          for (let n = 0; n < 7; n++) rod(sailPanel(j / 18, n / 7), sailPanel(j / 18, (n + 1) / 7), 0.017, linen, 1, 6)
        }
        rod([0, 0.62, 0], [1.454, 0.62, 0], 0.038, ink)
      }),
    1,
    reef,
    1
  )
  for (const a of signs) rod([0, 0.416, -0.962], [a * 0.316, 0.318, -0.668], 0.034, alloy, 1, 8)
  cyl(0, 0.325, -0.962, 0.115, 0.159, graphite, 1, 12)
  rod(mount(sail, 1.454, 0.62, 0), [0.76, 0.235, 0.59], 0.017, graphite)
  rod([0, 0.318, -0.723], [0, 0.936, -0.598], 0.049, graphite, 1, 10)
  grabBar(gear, 0.988, -0.527, 0.391, steer)
  gear.pegs = { frame: M, points: signs.map(a => [a * 0.279, 0.426, -0.738]) }
}
const sledBody = hullMesh(
  [
    [-1.19, 0, 0, 0.34],
    [-1.06, 0.228, 0.111, 0.417],
    [-0.78, 0.389, 0.334, 0.548],
    [-0.344, 0.415, 0.366, 0.544],
    [0.079, 0.306, 0.256, 0.531],
    [0.74, 0.312, 0.194, 0.47],
    [1.149, 0.266, 0.072, 0.679],
    [1.22, 0, 0, 0.71]
  ],
  22,
  3,
  0.76
)
function snowSled(gear, steer) {
  hull(sledBody, 0x197689)
  at(0, 0.464, -0.291, -0.083, 0, 0, () => hull(sledBody, orange), 0.96, 0.64, 0.654)
  at(0, 0.877, -0.597, -0.41, 0, 0, () => round(0, 0, 0, 0.601, 0.431, 0.067, 0.079, 0x38495a, 3.84))
  at(0, 0.833, 0.312, 0.078, 0, 0, () => round(0, 0, 0, 0.439, 0.218, 0.95, 0.094, ink, 4.12))
  round(0, 0.18, 0.504, 0.519, 0.302, 1.169, 0.124, carbon, 4.12)
  round(0, 0.675, 1.113, 0.362, 0.066, 0.09, 0.03, berry, 3.94)
  // Cold exhaust exits under the tail cowl, alongside the track.
  rod([-0.211, 0.48, 0.673], sledOutlet, 0.149, graphite, 0.89, 12, 6.51)
  rod([-0.242, 0.466, 1.048], sledOutlet, 0.136, alloy, 1, 12, 6.52)
  rod([-0.243, 0.462, 1.119], [-0.243, 0.462, 1.142], 0.106, ink, 1, 12)
  for (let j = 0; j < 10; j++)
    box(0, 0.047, 0.031 + 0.112 * mod(j + (gear.travel ?? D) / 0.112, 10), 0.551, 0.069, 0.042, ink, 4.12)
  for (const a of signs) {
    const droop = gear.air?.droop || 0
    const ballJoint = [a * 0.471, 0.096 - droop, -0.8]
    rod([0, 0.52, -0.63], ballJoint, 0.067, graphite)
    rod([a * 0.24, 0.551, -0.514], ballJoint, 0.049, alloy, 1, 10, 6.52)
    at(a * 0.47, 0.067 - droop, -0.791, droop * 1.16, -0.389 * steer, 0, () => {
      if (gear.boost) gear.boost[a] = M
      round(0, 0, 0, 0.151, 0.076, 1.061, 0.033, ink)
      rod([0, 0, -0.474], [0, 0.143, -0.648], 0.09, ink)
      rod([0, 0.143, -0.648], [0, 0.093, -0.353], 0.034, orange)
    })
    for (let z of [0.19, 0.51, 0.8, 1.003]) {
      rod([a * 0.201, 0.18, z], [a * 0.286, 0.18, z], 0.243, graphite, 1, 12, 6.29)
      rod([a * 0.285, 0.18, z], [a * 0.303, 0.18, z], 0.137, alloy, 1, 12, 6.51)
    }
    for (let k = 0; k < 6; k++)
      at(a * 0.398, 0.55, -0.41 - k * 0.052, -0.31, 0, 0, () => box(0, 0, 0, 0.045, 0.137, 0.023, ink))
    rod([a * 0.429, 0.349, 0.069], [a * 0.323, 0.488, -0.561], 0.046, graphite)
    box(a * 0.404, 0.307, 0.011, 0.216, 0.046, 0.749, graphite)
    rod([a * 0.076, 0.632, -0.377], [a * 0.122, 1.155, -0.522], 0.053, graphite)
    box(a * 0.175, 0.667, -0.969, 0.176, 0.084, 0.065, cream, 3.93)
  }
  grabBar(gear, 1.187, -0.492, 0.391, steer)
  gear.pegs = { frame: M, points: signs.map(a => [a * 0.424, 0.437, 0.038]) }
}
// Two linked spars change sweep ahead of a tight gap. The leading edge
// stays pinned at the keel and each support cable goes to its actual tip.
function deltaWing(gear, o, turn, tuck) {
  let sweep = 0
  // Approach and open out using the planned meeting points. Live actors
  // disappear behind the camera before the trailing edge has opened.
  if (!o.studio && o.index === 7) {
    const plan = line.forks.get(section(o.s).start)
    if (plan)
      for (const row of plan.rows) {
        const gap = abs(row.s - o.s)
        sweep = max(sweep, step(53, 8, gap))
        if (row.s > o.s + 53) break
      }
  }
  const span = 1 - 0.519 * sweep
  const bar = 1.374 + 0.341 * tuck
  for (const a of signs) {
    let frame
    at(
      0,
      2.42,
      -0.375,
      0,
      0,
      a * (0.12 + 0.057 * sweep) + 0.036 * turn,
      () => {
        // Shear only the span axis aft so the centre seam and root chord stay put.
        for (let row = 0; row <= 8; row += 4) M[row] += M[row + 2] * a * 0.312 * sweep
        frame = M
        if (gear.boost) gear.boost[a] = M
        wing(gliderCloth, a, a === 1 ? 0xe29130 : cream, 3.63)
      },
      span,
      1,
      1 + 0.303 * sweep
    )
    // A swept centre leaves headroom between the two handgrips.
    rod([a * 0.203, 2.412, -1.167], [a * 0.844, bar, -1.054], 0.044, alloy)
    rod([a * 0.844, bar, -1.054], [a * 0.433, bar, -1.054], 0.054, ink)
    rod([a * 0.433, bar, -1.054], [a * 0.206, bar - 0.128, -1.334], 0.054, ink)
    rod([a * 0.821, bar, -1.054], mount(frame, a * 2.613, 0, 0.51), 0.012, ink)
    rod([0, 2.43, -0.58], [a * 0.152, 1.61 + 0.304 * tuck, 0], 0.054, graphite)
  }
  rod([-0.206, bar - 0.128, -1.334], [0.206, bar - 0.128, -1.334], 0.054, ink)
  gear.bars = { frame: M, points: signs.map(a => [a * 0.467, bar, -1.054]) }
}
// Sample the same ten-metre planes as here(). The two axle contacts
// ease the pitch through a grade change under a detached vehicle.
function transferTrack(d) {
  const s = 10 * floor(d / 10)
  return mix(height(s), height(s + 10), (d - s) * 0.1)
}
export function wildGear(p, o, m) {
  const r = p.ride,
    gear = m.gear,
    phase = o.dt
  // A jump off the departing mount never carries the incoming one
  // into the air. Close the grip as the soles reach the new mount.
  const solo =
    p.airTime && r.takeoff != null && o.index !== 7 && !o.studio
      ? phase >= 0 && r.takeoff < 0
        ? 1
        : step(0.455, 0.392, abs(r.takeoff))
      : 0
  m.solo = solo * step(0, 0.55, p.jump)
  const unlock = step(0.009, 0.282, o.cross)
  if (o.index === 10 && p === runner && !o.studio && uiState.mode === 'play' && !p.fall) gear.traceIce = true
  for (const next of [false, true]) {
    const w = next ? o.other : o.wild,
      i = frontier.indexOf(w)
    if (i === 10 || (next && o.cross <= 0)) continue
    const leaving = next ? phase >= 0 : phase < 0
    const free = next ? 1 : max(unlock, m.solo)
    const side = leaving ? 1 : -1,
      age = side * phase
    const reach = 2.722,
      release = 0.36
    let entry = 0
    if (o.cross) {
      if (i === 7) {
        // A released glider sails ahead as the rider drops to the sled.
        // Pulling it back over the rider would clip the helmet with the bar.
        entry = (leaving ? -0.61 : -1) * 21 * max(0, 0.36 + age) ** 2
      } else if (next && !o.studio) {
        // Wait on the correct side of the seam at any speed. Match the
        // position and velocity of the cubic at the instant of exchange.
        const sec = section(o.s),
          edge = phase < 0 ? sec.finish : sec.start
        const stop = 2.214,
          roll = reach - stop
        const rate = max(0, speedAt(edge) - (3 * reach) / release)
        entry = side * (abs(o.s - edge) + stop + roll * exp((-rate * age) / roll))
      } else entry = side * reach * max(0, 1 + age / release) ** 3
      // The salt crust shelves out over the water. Leave the bow afloat
      // while the rider clears the fan and jumps to the yacht.
      if (i === 2 && leaving) entry += 3.016 * step(-0.15, 0, age)
    }
    const turn = next ? 0 : m.corner,
      tuck = next ? 0 : m.tuckLoad
    const lean = next ? 0 : m.chassisRoll,
      lift = next ? (i === 6 || i === 8 ? 0.0114 : 0) : m.chassisLift
    const bike = !next && m.bikeAir
    const steer = next ? 0 : m.steering * (1 - free),
      yaw = bike ? m.cycleYaw : r.yaw * (1 - free) + (next ? 0 : m.crab)
    // With the pilot's weight off the bar, the wing flares above the
    // chase camera. Keep both the lift and pitch tangent at release.
    const flare = i === 7 && leaving ? step(-0.112, 0.261, phase) : 0
    const mount = next ? {} : gear
    mount.travel = o.s - entry
    // The last two bays of the coastal road are a ribbed launch slip.
    const deck = i === 1 && leaving && o.cross ? 0.024 * step(21.1, 19.72, section(mount.travel).end) : 0
    const seat = w.water ? r.heave * (1 - free) : i === 7 ? o.hop * 1.56 - 1.034 * tuck + 4.771 * flare : lift + deck
    if (o.cross && w.cycle) {
      // Coast on the freewheel as the feet leave the pedals. Integrating
      // the cadence ramp keeps both pedal angles continuous at the seam.
      const pedal = max(0, age + 0.32)
      mount.pedalTime = time - side * (pedal < 0.22 ? (pedal * pedal) / 0.44 : pedal - 0.11)
    }
    // Gear approaches along the course as the rider springs between seats.
    const v = next ? step(0, 0.19, o.cross) * step(166, 118, -entry) * step(16, 10, entry) : 1,
      old = occlusion
    if (!v) continue
    occlusion = 1 - (1 - old) * v
    // Heading rotates around the road normal. Banking inside that frame keeps
    // both axles grounded even when a steering correction opposes the lean.
    const pivot = i === 7 ? 1.65 : 0
    const airborne = i === 7 ? (next ? step(0.247, 0.019, abs(phase)) : 1) : next ? 0 : (1 - unlock) * (1 - solo)
    const pitch =
      airborne * (bike ? m.cyclePitch : w.water ? bowAngle(p) : 0.167 * m.leap * cos(m.jumpPhase * PI)) + 0.294 * flare
    const liftOff = m.jump * airborne
    const placed = free && i !== 7 && !o.studio
    const vehicle = () =>
      at(0, liftOff + seat + pivot, placed ? 0 : entry, 0, yaw, 0, () =>
        at(0, 0, 0, pitch, 0, lean, () => {
          if (bike)
            at(0, 1.069 + bike.lift, 0.073, bike.pitch, bike.tail, bike.bank, () =>
              at(0, -1.069, -0.073, 0, 0, 0, () => cycleModel(i, mount, steer, bike))
            )
          else if (w.cycle) cycleModel(i, mount, steer)
          if (w.water) {
            const dock = next ? 1 : max(step(0.042, 0.219, o.cross), m.solo)
            const fold = leaving ? 0 : next ? 1 : step(0.613, 0.296, phase)
            // Start the fan as its cage locks upright. Integrate the spool-up
            // so the angle joins the running motor without a jump.
            const runUp = max(0, 0.622 - phase)
            const spin = 35 * (time + (leaving ? 0 : runUp < 0.296 ? (runUp * runUp) / 0.592 : runUp - 0.148))
            waterRig(i, r, mount, turn, tuck, dock, fold, spin)
          }
          if (i === 5) sailCart(mount, turn, tuck, steer, next ? 1 : step(0.002, 0.117, o.cross))
          if (i === 7) at(0, -pivot, 0, 0, 0, 0, () => deltaWing(mount, o, turn, tuck))
          if (i === 9) snowSled(mount, steer)
          if (i === 11) {
            if (mount.boost) mount.boost.trucks = M
            const trucks = free ? { bank: r.bank * (1 - free), steer: r.steer * (1 - free) } : r
            skateDeck(trucks, mount, mount.travel, 1.34)
          }
        })
      )
    if (placed) {
      const d = mount.travel,
        angle = tilt(o.s)
      const fore = i === 5 ? 1.04 : i === 9 ? 0.793 : w.water ? 1.04 : 0.633
      const aft = i === 9 ? 1.076 : w.water ? 0.97 : 0.59
      let front = transferTrack(d + fore),
        back = transferTrack(d - aft)
      if (next && w.water) {
        // The free hull settles in its own water, away from the rider’s wake.
        const wash = step(0, 0.063, age)
        front += wash * waveY(p.x, d + fore, time)
        back += wash * waveY(p.x, d - aft, time)
      }
      const grade = (front - back) / (fore + aft)
      const y = mix(-entry * Math.tan(angle), back + grade * aft - height(o.s), free)
      const slope = mix(angle, Math.atan(grade), free)
      at(0, 0, 0, -angle, 0, 0, () => at(0, y, entry, slope, 0, 0, vehicle))
    } else vehicle()
    occlusion = old
  }
  gear.lock = (1 - unlock) * (1 - m.solo)
}
export function iceBlade(gear, a) {
  if (gear?.traceIce) bladeTrace(a)
  if (gear?.boost) gear.boost[a] = M
  for (let z of [-0.117, 0.084]) box(0, -0.045, z, 0.056, 0.083, 0.069, carbon, 4.12)
  round(0, -0.092, -0.047, 0.015, 0.055, 0.409, 0.007, alloy, 6.52)
}

// Load the pedals, lead with the front end, hold the shape and sight
// along the landing. Angles are relative to the rider's line of travel.
function cycleAir(m, i) {
  const { u, a, force, back } = m.air
  const bump = (x, y, z, t) => step(x, y, u) * step(t, z, u) * force
  const pull = bump(0, 0.16, 0.176, 0.426),
    float = bump(0.022, 0.247, 0.657, 0.944)
  const show = bump(0.064, 0.417, 0.536, 0.925),
    catchUp = bump(0.465, 0.718, 0.729, 0.976)
  const bmx = i === 0,
    road = i === 1,
    moto = i === 6,
    mtb = i === 8
  const body = bmx ? 0.638 : road ? 0.931 : moto ? 1.147 : 1.054
  const bank = bmx ? 1.214 : road ? -0.34 : moto ? 0.581 : 0.252
  const whip = bmx ? 0.128 : road ? 0.047 : moto ? 0.226 : 0.086
  const yaw = a * (body * show - 0.189 * pull - 0.127 * catchUp)
  const target = mtb ? bump(0.123, 0.452, 0.505, 0.816) : bump(0.084, 0.394, 0.46, 0.736)
  const bar = step(0.783, 0.126, back) * a * (bmx ? -0.312 : road ? -0.958 : moto ? -0.491 : -3.119) * target
  const hold = min(1, max(float, show) + (mtb ? 0.375 : road ? 0.433 : 0) * abs(bar) * back),
    twist = sin(abs(bar)) ** 2
  // Ease onto the nearer level stance, then spin the cranks back up
  // when the front hub has come back into line.
  const t = line.roll,
    rate = road ? 9 : 7.7
  const mid = -0.4 - rate * (t.start + 0.447 * (0.865 - t.from))
  const level = a * half - (mtb ? 0.487 : 0)
  const pedal = level + TAU * Math.round((mid - level) / TAU)
  const lock = step(0, 0.206, u) * step(0.981, 0.733, u)
  let crank = (pedal - crankAngle(i)) * lock
  if (back) {
    // On a dive, unwind the grips before bringing the near knee up.
    // Choose the shortest route back to the moving pedal phase.
    const lost = rate * max(0, time - t.start - u * (0.865 - t.from))
    const wait = mtb ? 0.408 : road ? 0.158 : 0
    const goal = rate * t.abort.duration * 0.5 * (1 + wait) * lock
    const arc = crank - lost * lock + goal
    crank = (atan2(sin(arc), cos(arc)) + lost * lock - goal) * step(1, wait, t.returning)
  }
  const lift = bmx ? 0.052 : road ? 0.013 : moto ? 0.024 : 0.01
  m.bikeAir = {
    a,
    bar,
    hold,
    bank: a * bank * show,
    tail: a * whip * show,
    lift: lift * float,
    pitch: (mtb ? 0.097 : road ? 0.135 : 0) * float,
    crank,
    splay: bmx ? 0.163 : road ? 0.23 : moto ? 0.424 : 0.32
  }
  const pitch = (bmx ? 0.321 : road ? 0.244 : moto ? 0.206 : 0.255) * pull - 0.191 * catchUp
  m.cycleYaw += yaw
  m.yaw = mix(m.yaw + yaw, m.cycleYaw - a * (moto ? 0.089 : bmx ? 0.125 : road ? 0.06 : -0.041), hold)
  m.cyclePitch = 0.167 * m.leap * cos(PI * mix(mix(t.from / 0.865, 1, u), 1, back)) + pitch
  m.steering *= 1 - hold
  m.chassisRoll *= 1 - hold
  m.roll = mix(m.roll, a * (bmx ? 0.517 : road ? -0.221 : moto ? 0.352 : 0.252), hold)
  m.pelvis = mix(m.pelvis, a * (bmx ? -0.079 : road ? 0.021 : moto ? -0.054 : -0.014), hold)
  m.hips = mix(m.hips, bmx ? 1.147 : road ? 1.186 : moto ? 1.199 : 1.155, hold)
  m.cycleBack = mix(m.cycleBack, bmx ? 0.092 : road ? 0.178 : moto ? 0.126 : 0.308 + 0.032 * twist, hold)
  m.lean = mix(m.lean, bmx ? -0.896 : road ? -0.919 : moto ? -0.792 : -0.911, hold)
  m.shoulder = mix(m.shoulder, a * (bmx ? -0.054 : road ? -0.137 : moto ? -0.117 : -0.018), hold)
  m.neckLift += 0.128 * float
  // Spot the touchdown while the rear wheel is still swinging back.
  m.look = a * (0.118 * pull - 0.41 * body * show - 0.267 * catchUp)
  m.turn = mix(m.turn, a * 0.25, show)
}
export function pedalPole(m, a, hint) {
  const { hold, splay } = m.bikeAir,
    f = m.gear.pegs.frame
  const v = [0, 1, 2].map(i => a * splay * f[4 * i] + 0.23 * f[4 * i + 1] - f[4 * i + 2])
  return mixPoint(
    hint,
    [0, 1, 2].map(i => dot3(axisOf(M, i), v)),
    hold
  )
}
export function cycleElbow(m, i, a, hint) {
  const { hold, bar } = m.bikeAir
  const across = i === 8 ? step(0.125, 1.684, abs(bar)) : 0
  const arm = m.bikeAir.a * a
  const wide = [a * 0.991, 0.019, 0.619]
  // During the X-up one forearm crosses high, the other below it.
  const overlap = arm > 0 ? [-a * 0.38, -1.57, -1.07] : [-a * 0.288, 0.892, -0.953]
  return mixPoint(hint, mixPoint(wide, overlap, across), hold)
}
// Lateral speed loads the outside contact. The sprung body and steering
// follow different parts of the same turn, including a mid-swipe reversal.
export function frontierSteering(p, o) {
  const r = p.ride,
    i = o.index
  const pass = (1 - (p.fall || 0)) * (1 - step(0.029, 0.439, o.cross || 0))
  const drive = r.transfer
  const corner = clamp(0.575 * r.bank + 0.422 * (p.roll || 0) + 0.284 * drive, -1, 1) * pass
  const steering = clamp(0.719 * r.steer + 0.514 * drive, -1, 1)
  // The stern or tail slides farther out than the steering axis. Share the
  // actual angle with the wake, ski grooves and rear truck spray.
  const slip = o.wild.water
    ? i === 2
      ? 0.132
      : i === 4
        ? 0.082
        : 0.055
    : i === 7
      ? 0.084
      : i === 9
        ? 0.081
        : i === 11
          ? 0.138
          : 0
  return { pass, corner, steering, crab: -slip * corner }
}
export function frontierRidePose(m, p, o) {
  const r = p.ride,
    rig = o.index
  const { pass, corner, steering, crab } = frontierSteering(p, o)
  // Leave the pedals and grips together. The route hop leads the
  // release for the camera, so compress against the seat first.
  if (o.hop && rig !== 7 && !o.studio) {
    const launch = step(0.478, 0, abs(o.dt)) * (o.wild.water && o.other.water ? 0.56 : 1.08)
    m.base += launch - o.hop
  }
  // Plant before leaving each cockpit, then draw the knees up over the rim.
  if (o.cross && !o.studio) {
    const water = o.wild.water || o.other.water
    const spring = (m.transfer = step(0.054, 0.369, o.cross))
    m.transferGrip = step(0, 0.088, o.cross)
    m.base += (water ? 0.341 : 0.143) * spring
    // Fold the heels under the hips before the departing controls
    // pass under them. Vault from the bucket of the three-wheeler.
    if (o.dt < 0 && (o.wild.cycle || rig === 9 || rig === 5 || rig === 2)) {
      m.clearBar = step(0.068, 0.172, o.cross) * step(0.461, 0.316, o.cross)
      if (rig === 5) m.base += 0.262 * m.clearBar
    }
    m.hips += 0.134 * spring * (o.kart + o.jet)
    m.lean -= spring * (0.263 - 0.198 * o.fly)
    m.roll += 0.081 * spring
    m.shoulder += 0.208 * spring
  }
  const push = r.effort
  const grip = (r.grip ?? 1) * pass
  // The crouch is already eased. A second full smoothstep across half
  // that range could snap a paddle through a shoulder on a quick dive.
  const dip = clamp(m.duck / 0.541)
  const load = abs(corner),
    tuck =
      (o.wild.water || rig === 5 || rig === 7 || rig === 9 ? dip * (1.477 - 0.477 * dip) : step(0.012, 0.489, m.duck)) *
      pass
  const lean = corner * (0.46 + 0.54 * grip)
  m.corner = corner
  m.tuckLoad = tuck
  m.steering = steering
  m.chassisRoll = 0
  m.chassisLift = 0
  m.crab = crab
  if (o.wild.cycle) {
    const bmx = rig === 0,
      road = rig === 1,
      moto = rig === 6
    // Lean around the contact line. The crown of a narrow road tire and
    // the outer tread blocks of a knobby tire have different support radii.
    const roll = -(moto ? 0.472 : bmx ? 0.362 : road ? 0.448 : 0.426) * lean
    const radius = bmx ? 0.265 : 0.345,
      thick = road ? 0.61 : moto ? 2.18 : bmx ? 1.16 : 1.42
    const tire =
      moto || rig === 8
        ? 0.0114 + 0.0775 * radius * thick * abs(sin(roll))
        : radius * (Math.hypot(0.09 * cos(roll), 0.093 * thick * sin(roll)) - 0.09 * cos(roll))
    m.chassisRoll = roll
    m.chassisLift = tire
    // Hinge from the saddle instead of stacking the vehicle duck, generic
    // crouch and bike lean. Rearward weight keeps the sternum above the
    // stem, and the head stays up to sight the exit below a gate.
    const fold = 0.961 * step(0.01, 0.485, m.duck) + 0.039 * step(0.45, 1, m.duck)
    const z = 0.072 + (bmx ? 0.143 : moto ? 0.096 : road ? 0.136 : 0.217) * fold + 0.014 * load
    const high = (moto ? 1.146 : 1.121) + 0.036 * (1 - fold) * (bmx || rig === 8 ? 1 : 0.35)
    const stroke = moto ? 0 : -0.008 * cos(2 * crankAngle(rig))
    const rise = high + stroke * (1 - fold) - 0.009 * load - 0.013 * push
    m.cycleYaw = r.yaw * pass
    m.cyclePitch = 0.167 * m.leap * cos(m.jumpPhase * PI) * pass
    m.cycleBack = z * pass
    m.hips = mix(m.hips, tire + rise * cos(roll), pass)
    m.pelvis = mix(m.pelvis, -sin(roll) * rise + (road ? 0.013 : moto ? 0.044 : 0.034) * corner, pass)
    m.roll = mix(m.roll, roll - mix(moto ? 0.172 : road ? 0.124 : 0.139, 0.062, fold) * lean, pass)
    const normal = (road ? 0.781 : bmx ? 0.599 : moto ? 0.616 : 0.692) + 0.095 * load + 0.067 * push
    const flat = road ? 1.279 : moto ? 1.173 : bmx ? 1.213 : 1.241
    m.lean = mix(m.lean, -mix(normal, flat, fold) - 0.021 * m.leap, pass)
    m.neckLift = (0.095 + 0.224 * fold) * pass
    m.shoulder = mix(m.shoulder, -0.045 * r.steer - (moto ? 0.088 : road ? 0.053 : 0.064) * corner, pass)
    m.turn = mix(m.turn, corner, pass)
    if (p === runner && !o.studio && line.wheelie > 0.0001 && (bmx || moto || rig === 8)) {
      // Keep pedalling as the chest comes up and the hips settle back.
      const pull = line.wheelie
      m.wheelie = pull * (moto ? 0.362 : bmx ? 0.457 : 0.385)
      m.rearHub = tire + radius * cos(roll)
      m.rearOffset = -radius * sin(roll)
      // Turn the raised wheel inwards and shift the rider across to balance.
      const turn = pull * (line.forks.get(section(o.s).start)?.skill?.l || 1)
      m.balance = turn * (moto ? 0.48 : 0.41)
      m.steering -= 1.18 * turn
      m.roll -= 0.2 * turn
      m.pelvis += 0.043 * turn
      m.cycleBack += pull * (moto ? 0.031 : 0.057)
      m.lean += pull * (moto ? 0.245 : 0.36)
    }
    if (m.air) cycleAir(m, rig)
  } else if (o.wild.water) {
    const fan = rig === 2,
      raft = rig === 4
    const roll = r.roll - (fan ? 0.214 : raft ? 0.146 : 0.307) * lean
    m.chassisRoll = roll
    m.yaw += m.crab
    m.roll = mix(m.roll, roll - (fan ? 0.22 : raft ? 0.282 : 0.191) * lean, pass)
    m.pelvis = mix(m.pelvis, (fan ? 0.184 : 0.117) * lean - 0.46 * r.roll, pass)
    m.hips -= 0.043 * load + 0.055 * tuck
    m.lean -= 0.094 * load + 0.313 * tuck
    m.shoulder -= (fan ? 0.124 : 0.092) * corner
    m.cycleYaw = (r.yaw + m.crab) * pass
    m.cyclePitch = bowAngle(p) * pass
    if (fan) {
      m.cycleBack = 0.059 * tuck
      m.lean -= m.cyclePitch
    } else {
      m.lean += (0.326 * m.compressed + 0.132 * load) * pass
      m.shoulder = mix(m.shoulder, 0.063 * corner, pass)
      m.roll = mix(m.roll, roll - 0.148 * lean, pass)
      m.pelvis = mix(m.pelvis, 0.078 * lean - 0.39 * r.roll, pass)
    }
  } else if (rig === 5) {
    // The pilot hikes out while the mast unloads. The three wheels stay flat.
    m.pelvis += 0.093 * lean
    m.roll -= 0.336 * lean
    m.hips -= 0.037 * load + 0.072 * tuck
    m.lean -= 0.093 * load + 0.362 * tuck
    m.cycleYaw = r.yaw * pass
    m.cyclePitch = 0.167 * m.leap * cos(m.jumpPhase * PI) * pass
    m.cycleBack = 0.113 * tuck
    m.pelvis = mix(m.pelvis, 0.071 * lean, pass)
    m.roll = mix(m.roll, -0.289 * lean, pass)
    m.shoulder = mix(m.shoulder, -0.116 * r.steer, pass)
  } else if (rig === 7) {
    // The wing banks around its suspension point, the pilot shifts underneath.
    m.chassisRoll = -0.554 * corner * (1 - 0.792 * tuck)
    m.yaw += m.crab
    // Follow the control frame through the first half of a duck,
    // then settle beneath the keel without overreaching on a turn.
    m.hips -= 0.202 * tuck + 0.231 * (tuck - m.duck * pass)
    m.cycleYaw = (r.yaw + m.crab) * pass
    m.yaw = mix(m.yaw, m.cycleYaw, pass)
    m.pelvis = mix(m.pelvis, 0.044 * corner, pass)
    m.roll = mix(m.roll, -0.592 * corner, pass)
    m.shoulder = mix(m.shoulder, -0.045 * corner, pass)
  } else if (rig === 9) {
    // Counterweight the sled on the inside running board, skis still planted.
    m.pelvis = mix(m.pelvis, 0.092 * lean, pass)
    m.roll = mix(m.roll, -0.324 * lean, pass)
    m.hips = mix(m.hips, 1.102 - 0.029 * load - 0.012 * tuck, pass)
    m.cyclePitch = 0.167 * m.leap * cos(m.jumpPhase * PI) * pass
    m.cycleBack = (0.092 + 0.157 * tuck + 0.039 * load) * pass
    m.lean -= 0.119 * load + 0.195 * tuck
    m.shoulder = mix(m.shoulder, -0.12 * r.steer, pass)
    m.cycleYaw = (r.yaw + m.crab) * pass
    m.yaw += m.crab
  } else if (rig === 10) {
    m.turn = mix(m.turn, clamp(1.39 * corner, -1, 1), pass)
    m.pelvis += 0.164 * lean
    m.roll -= 0.351 * lean
    m.hips -= 0.153 * load + 0.052 * push + 0.08 * tuck
    m.lean -= 0.16 * load + 0.163 * tuck + 0.393 * (tuck - m.duck * pass)
    m.shoulder -= 0.283 * corner
  } else if (rig === 11) {
    m.turn = mix(m.turn, clamp(1.286 * corner, -1, 1), pass)
    m.pelvis += 0.126 * lean
    m.roll -= 0.31 * lean
    m.hips -= 0.119 * load + 0.056 * push + 0.047 * tuck
    m.lean -= 0.128 * load + 0.111 * tuck + 0.418 * (tuck - m.duck * pass)
    m.shoulder -= 0.321 * corner
    m.yaw += m.crab
  }
  if (m.air && !o.wild.cycle) frontierAirPose(m, p, o)
  if (p === runner && !o.studio && line.thrust > 0.001) frontierBoostPose(m, o)
  // Leave room over the bar as the shoulders drop. A tight turn, boost
  // and the last jolt of a landing can stack over a full crouch.
  if (rig === 5) {
    const low = step(0.279, 0.668, -m.lean) * pass
    m.spine = (m.spine || 0) + 0.11 * r.bank * pass
    m.hips += pass * max(0, 0.535 - m.hips)
    m.roll = mix(m.roll, -0.197 * lean, 0.681 * low * tuck)
  }
  const flat =
    rig === 9
      ? 0.932
      : rig === 2
        ? 0.622
        : rig === 5
          ? 0.342
          : rig === 7
            ? 1.576
            : o.wild.water
              ? 0.326 + 0.285 * tuck
              : 0
  if (flat) {
    if (m.lean < -flat) m.lean = mix(m.lean, -flat - 0.084 * Math.tanh((-m.lean - flat) / 0.084), pass)
    m.neckLift = (m.neckLift || 0) + 0.145 * tuck
  }
}
