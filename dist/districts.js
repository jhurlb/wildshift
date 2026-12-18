'use strict'
import {
  PI,
  TAU,
  abs,
  at,
  ball,
  box,
  clamp,
  cos,
  cyl,
  detail,
  draw,
  ease,
  fade,
  floor,
  gem,
  geomDetail,
  half,
  max,
  min,
  pick,
  rnd,
  rod,
  round,
  sin,
  sqrt,
  step
} from './render.js'
import { loft } from './models.js'
import { eagleRay, jellyBell, seaTurtle } from './worldModels.js'
import { barrier, courseAt, cream, height, ink, mod, signs, skyState, timeAt } from './route.js'
import { roadBend } from './handling.js'
import { traffic } from './vehicles.js'
import { carbon } from './coast.js'
import { beachSkins, guestArm, guestFoot, guestHead, shirt, shortsWaist, workTape } from './strand.js'
import { bubbleVents, gardenShoal, reef, reefFloor, reefSchoolClear, reefWhales } from './reeflife.js'
import { streetEncounter } from './highStreet.js'
import { circuitDistrict, highStreet, portRoad, raceSpectator, streetTree } from './port.js'
import { alloy, graphite, oxide } from './crossings.js'
import { headlamps } from './traffic.js'
import { goKart } from './karts.js'
import { reefPassage } from './reefPassages.js'
import { modelPart } from './deflection.js'
import { hazardList, obstacleDepth } from './game.js'
function turtle(r, t = time, shell = 0x926636) {
  at(0, 0, 0, 0, 0, 0, () => seaTurtle(t, shell), r)
}
function rayFish(t = time, c = 0x2763a0, sail = 0) {
  eagleRay(t, c, sail)
}
function jelly(t, c) {
  jellyBell(t, c)
}
export function oceanLife(k) {
  const track = courseAt(D),
    { dive, bore } = track
  const sea = height(dive - 5) - trackY,
    old = occlusion
  seed = 823388
  for (let i = 0; i < 62 + 103 * detail; i++) {
    const x = rnd() * 19 - 9.5,
      z = mod(D + 53 * rnd(), 53) - 47
    const y = height(D - z) - trackY + mod(rnd() * 7.64 + time * (0.43 + 0.38 * rnd()), 7.64)
    const r = k * (0.012 + rnd() * 0.036) * step(0.048, 0.39, sea - y)
    draw(gem, x + 0.32 * sin(y + i), y, z, r, r * 1.263, r, 0x95b5bd, 1.86)
  }
  // Only pass a high shoal over the lanes where the full school can
  // clear the surface. A longer late-lap shelf is too shallow.
  const first = dive + 48
  for (let s = first + max(0, Math.ceil((D - first - 10) / 62)) * 62; s < min(bore - 48, D + 80); s += 62) {
    if (sea + trackY - height(s) < 6.55 || !reefSchoolClear(s)) continue
    occlusion = 1 - (1 - old) * step(80, 56, s - D) * step(0.14, 0.75, k)
    gardenShoal(s, track)
  }
  occlusion = old
  reefWhales(track)
  bubbleVents(track)
}
// Narrow and stepped silhouettes break up the two sides of the boulevard.
export function tower(x, z, w, h, d, c, detailLevel) {
  const glass = pick([0x305572, 0x436d7b, 0x56728a, 0x29536b])
  box(x, h * 0.5, z, w, h, d, c, 3.27)
  box(x, h + 0.23, z, w + 0.48, 0.55, d + 0.48, 0xc5beb2)
  box(x, h + 0.961, z, w * 0.62, 0.99, d * 0.62, 0x3b5157)
  const dir = -Math.sign(x)
  const paneX = x + dir * (w * 0.5 + 0.045),
    front = z + d * 0.5 + 0.071
  for (let floorY = 4.71; floorY < h - 0.85; floorY += 3.104) {
    box(paneX, floorY, z, 0.141, 2.42, d - 0.58, glass, 1.57)
    box(x, floorY, front, w - 0.66, 2.42, 0.091, glass, 1.57)
    box(x, floorY, z - d * 0.5 - 0.028, w - 0.64, 2.42, 0.08, glass, 1.57)
    box(x - dir * (w * 0.5 + 0.019), floorY, z, 0.079, 2.417, d - 0.591, glass, 1.57)
    if (detailLevel && floorY < 18) {
      box(paneX + dir * 0.132, floorY - 1.31, z, 0.411 * detailLevel, 0.16 * detailLevel, d - 0.29, c)
      box(x, floorY - 1.32, front + 0.14, w - 0.43, 0.142 * detailLevel, 0.392 * detailLevel, c)
    }
  }
  for (let j = -2; j <= 2; j++) {
    box(paneX + dir * 0.111, h * 0.5, z + j * d * 0.182, 0.23, h, 0.126, c)
    box(x + j * w * 0.18, h * 0.5, front + 0.086, 0.146, h, 0.191, c)
    box(x + j * w * 0.18, h * 0.5, z - d * 0.5 - 0.085, 0.145, h, 0.121, c)
    box(x - dir * (w * 0.5 + 0.074), h * 0.5, z + j * d * 0.182, 0.124, h, 0.141, c)
  }
  if (detailLevel) {
    for (const a of signs) {
      cyl(x + a * w * 0.149, h + 1.566, z, w * 0.201, 0.262, ink, 1, 10)
      for (let j = -2; j <= 2; j++) box(x + a * w * 0.149, h + 1.706, z + j * 0.249, 1.374, 0.044, 0.058, alloy)
      box(paneX + dir * 0.149, 1.548, z + a * 0.589, 0.115, 2.718, 1.113, 0x355869, 6.33)
      box(paneX + dir * 0.226, 1.381, z + a * 0.14, 0.091, 0.782, 0.041, alloy, 6.51)
    }
    for (let j = -3; j <= 3; j++) box(paneX + dir * 0.099, 1.598, z + j * d * 0.141, 0.129, 2.971, 0.118, ink)
  }
  box(paneX, 1.65, z, 0.162, 2.97, d - 0.24, 0x11375a, 3.84)
  box(paneX + dir * 0.66, 3.229, z, 1.5, 0.135, d, 0x132939)
  box(paneX + dir * 1.36, 3.11, z, 0.094, 0.116, d - 0.03, 0xffba64, 3.92)
}
// Moving cross traffic clears the avenue ahead of the player. Leave an
// intersection open if any part of a lane obstacle extends into its path.
export function crossingVehicle(s, sec) {
  const line = s + 2
  let next = Infinity
  for (const h of hazardList()) {
    if (h.s < line + 2.66 && h.s + obstacleDepth(h) > line - 2.66) return
    if (h.s >= line && h.s < next) next = h.s
  }
  const a = sec.u % 120 === 25 ? 1 : -1,
    bus = sec.u % 180 === 85
  const now = timeAt(line),
    ahead = now - timeAt(D)
  // If the next decision sits just beyond the junction, send cross
  // traffic earlier. The *tail* must clear all three lanes in time to
  // see the avenue, even in a boost. Keep the normal pace on open blocks.
  const extra = next < Infinity ? max(0, 0.51 - (timeAt(next) - now)) : 0
  const x = a * 22 * ((bus ? 1.013 : 0.84) + extra - ahead)
  if (abs(x) < 31) return { x, a, bus }
}
export function crossTraffic(s, sec) {
  const vehicle = crossingVehicle(s, sec)
  if (!vehicle) return false
  const { x, a, bus } = vehicle
  const old = occlusion
  occlusion = 1 - (1 - old) * step(31, 24, abs(x))
  const colour = bus ? oxide : [0xb67e54, 0x64818d, 0xd0be9d, 0x394343][floor(s / 10) % 4]
  at(x, 0, -2, 0, a * half, 0, () => traffic(colour, bus, a * x))
  occlusion = old
  return a * x > -5 && a * x < (bus ? 13 : 9)
}
export function streetLamp(a) {
  const x = a * 5.35
  cyl(x, 2.85, 0, 0.149, 5.77, ink, 0.72)
  cyl(x, 0.497, 0, 0.271, 0.775, graphite, 0.72)
  rod([x, 5.022, 0], [a * 4.59, 5.611, 0], 0.081, ink)
  round(a * 4.972, 5.711, 0, 1.063, 0.183, 0.396, 0.084, ink)
  box(a * 4.879, 5.611, 0, 0.789, 0.052, 0.287, fade(0xffdc9c, 0x171d22, skyState.blackout), 3.93)
}
export function planter(a) {
  const x = a * 6.79
  box(x, 0.39, 0, 1.496, 0.641, 1.52, 0x414f56, 6.1)
  box(x, 0.697, 0, 1.581, 0.121, 1.631, alloy)
  box(x, 0.767, 0, 1.443, 0.048, 1.476, 0x422c24)
  cyl(x, 1.738, 0, 0.216, 2.106, 0x765638, 0.63, 8, 3.04)
  streetTree(a, x)
}
export function crossingSignal(a, occupied) {
  const x = a * 5.34,
    post = 0x364658
  cyl(x, 2.712, 3.99, 0.154, 5.424, post)
  cyl(x, 0.436, 3.99, 0.379, 0.874, post, 0.747)
  rod([x, 5.3, 3.99], [a * 3.89, 5.3, 3.99], 0.146, ink)
  rod([x, 4.89, 3.99], [a * 4.769, 5.297, 3.99], 0.078, ink)
  round(a * 3.91, 4.85, 3.99, 0.453, 1.22, 0.286, 0.071, ink)
  // Battery-backed signals keep a red stop for actual cross traffic.
  // At clear intersections an amber caution replaces the green.
  const caution = skyState.blackout > 0.45 && !occupied
  for (let j = -1; j <= 1; j++) {
    const lit = j === (occupied ? 1 : caution ? 0 : -1)
    round(a * 3.91, 5.003 + j * 0.362, 4.184, 0.391, 0.048, 0.189, 0.024, carbon)
    ball(
      a * 3.91,
      4.85 + j * 0.362,
      4.141,
      0.296,
      0.286,
      0.086,
      lit ? (occupied ? 0xff3819 : caution ? 0xff9d14 : 0x21edaa) : 0x4a3631,
      lit ? 3.93 : 0
    )
  }
}
function boulevard(s, sec) {
  highStreet(s, sec)
}
export function pedestrian(j, react, stride = null, crew = false, torso = 0) {
  const c = [0xbf823d, 0xbf5b42, 0x4684a4, 0x764153, 0xccc8a7, 0x354144][mod(j, 6)]
  const skin = beachSkins[mod(j + 4, 6)],
    trousers = j % 3 ? 0x293039 : 0x5e6061
  const walking = stride !== null,
    phase = walking ? stride * TAU : 0
  const near = step(29, 12, abs(M[11]) / (0.55 + 0.45 * geomDetail))
  const detail = step(55, 34, abs(M[11]) / (0.66 + 0.34 * geomDetail))
  const hip = walking ? 0.863 + 0.014 * sin(2 * phase) : 0.914
  const shift = walking ? 0.071 * sin(phase) : 0.062 * sin(j * 2 + time * 1.8)
  for (let a of signs) {
    const u = mod((stride || 0) + (a < 0 ? 0.5 : 0), 1),
      swing = clamp((u - 0.54) / 0.46)
    const z = walking ? -0.269 + (swing ? 0.538 * (1 - ease(swing)) : u * 0.997) : a * 0.099
    const lift = walking ? 0.136 * sin(PI * swing) : 0,
      ankle = 0.108 + lift
    // Keep a planted foot still in world space and solve the leg in
    // the sagittal plane. The swing leg lifts clear of the pavement.
    const dy = hip - ankle,
      midZ = z * 0.5
    const len = Math.hypot(dy, z)
    const arc = sqrt(max(0, 0.412 ** 2 - 0.25 * len ** 2)) / len
    const knee = [a * 0.115, (hip + ankle) * 0.5 - z * arc, midZ - dy * arc]
    rod([0.105 * a, hip, 0], knee, 0.175, trousers, 0.939, 6, 3.61)
    rod(knee, [0.127 * a, ankle, z], 0.173, trousers, 0.69, 6, 3.61)
    if (near)
      at(0.127 * a, 0.031 + lift, z - 0.036, 0.218 * sin(TAU * swing), PI, 0, () => guestFoot(0, 0, 0, carbon, true))
    else box(0.127 * a, 0.057 + lift, z - 0.036, 0.127, 0.114, 0.266, carbon, 3.61)
  }
  if (detail) draw(shortsWaist, 0, hip, 0, detail, 1, detail, trousers, 3.61)
  if (torso) modelPart(torso)
  at(0, hip, 0, -0.052, shift, shift - 0.082 * react, () => {
    draw(shirt, 0, 0.264, 0, 0.497, 0.674, 0.363, crew ? 0xe9681d : c, 3.63)
    if (crew && detail) {
      const before = occlusion
      occlusion = 1 - (1 - before) * detail
      draw(workTape, 0, 0, 0, 1, 1, 1, 0xffefca, 6.23)
      occlusion = before
    }
    for (let a of signs) {
      const u = react * (a === 1 ? 1 : 0.52)
      const angle = walking ? 0.186 * a * cos(phase) : 0
      const elbow = [a * (0.252 + 0.085 * u), 0.193 + 0.36 * u, 0.087 - 0.18 * u + angle]
      const hand = [a * (0.276 + 0.126 * u), -0.09 + 0.929 * u + 0.044 * abs(angle), -0.063 - 0.14 * u + 1.42 * angle]
      guestArm([a * 0.192, 0.47, 0], elbow, hand, c, skin, near)
      if (walking && j % 4 === 1 && a === 1) {
        const [x, y, z] = hand
        box(x, y - 0.201, z, 0.146, 0.344, 0.468, 0x6a3928, 3.61)
        box(x, y - 0.062, z, 0.131, 0.097, 0.218, 0x332c2a, 3.61)
      }
    }
    at(0, 0.743, 0, 0.046 - 0.16 * react, PI - 0.32 * react + 0.142 * sin(time * 0.89 + j), 0, () =>
      guestHead(0, 0, skin, j % 2 ? 0x29202a : 0x4d3429, null, near, crew)
    )
  })
  if (torso) modelPart(0)
}
// A seated crowd. Reuse a coarse outline at long range and reveal the
// legs, folded arms and caps as the stands come into view.
export const fanTorso = loft(
  [
    [-0.013, 0.174, 0.151],
    [0.44, 0.23, 0.135],
    [0.538, 0.221, 0.131],
    [0.609, 0.081, 0.083],
    [0.61, 0]
  ],
  8
)
export function spectator(col, i, k) {
  raceSpectator(col, i, k)
}
function paddock(s, sec) {
  circuitDistrict(s, sec)
}
export function newSurface(s, sec) {
  if (sec.id === 5) return reefFloor(s, sec)
  portRoad(s, sec)
}
export function newScenery(s, sec, near) {
  if (sec.id === 5) {
    if (sec.u < 134 || sec.end < 123) reefPassage(s, sec)
    if (sec.end < 10) return
    const drop = 1.37 * (1 - step(0, 45, min(sec.u, sec.end)))
    const depth = height(sec.start - 5) - height(s) + drop
    at(0, -drop, 0, 0, 0, 0, () => reef(s, sec), 1, clamp((depth - 0.43) / 7.51, 0.05, 1), 1)
  }
  if (sec.id === 6) paddock(s, sec, near)
  if (sec.id === 7) boulevard(s, sec, near)
}
export function newHazard(o, s) {
  if (o.street) return streetEncounter(o, s)
  if (o.id === 5) {
    const t = time + o.s,
      i = o.variant % 4
    const z = D - s,
      near = step(-33, -2, z) * step(8, 1, z),
      side = i % 2 ? 1 : -1
    const yaw = (o.drive?.speed < 0 ? PI : 0) + 0.092 * sin(2.18 * t)
    // The jelly turns with the current. Turtles tuck toward the sand,
    // while eagle rays bank to show the pale underside before the dive.
    // Keep both on their scheduled line and within the clearance window.
    animalPass = 16
    if (o.type === 0)
      at(0, 0.021, 0, 0, 0.31 * sin(t * 0.77), 0, () => jelly(t, [0xff2773, 0xff653c, 0xe32778, 0xff4d79][i]))
    if (o.type === 1)
      at(
        0,
        0.994 + 0.103 * sin(t * 2.46) - 0.119 * near,
        0,
        0.078 * cos(t * 2.46) + 0.086 * near,
        yaw,
        0.098 * sin(2 * t),
        () => turtle(1, t + 0.232 * step(-34, 8, z), [0xd35c14, 0xd57421, 0xca5324, 0xb96414][i])
      )
    if (o.type === 2) {
      // Bank into a shallow dive, then flatten the disc for the crossing.
      const sail = step(-5, -18, z),
        pitch = 0.097 * sin(t * 3) - 0.029 * near + (o.drive?.speed < 0 ? 0.236 : -0.236) * sail
      at(
        0,
        2.316 + (0.097 - 0.074 * near) * sin(t * 2),
        0,
        pitch,
        yaw,
        side * ((0.15 + 0.065 * cos(t * 1.74)) * (1 - 0.78 * near) + 0.139 * sail),
        () => rayFish(t + 0.213 * step(-32, 9, z), [0x172875, 0x155883, 0x2655a9, 0x413178][i], sail),
        0.961,
        1.15,
        0.951
      )
    }
    animalPass = 0
  } else if (!o.type) {
    if (o.id === 6) {
      const turn = clamp(roadBend(s) * 32 + 0.087 * cos(s * 0.052 + 2.63 * (o.racer ?? 0)), -0.4, 0.4)
      goKart(o.color, turn, false, s, o.racer ?? o.variant)
    } else traffic(o.color, o.bus, o.s - s, headlamps(o))
  } else if (o.type === 1 && o.id === 6) {
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.459
      cyl(x, 0.463, 0, 0.412, 0.91, j % 2 ? cream : 0xde4421, 1, 18, 1.89)
      for (const y of [0.036, 0.372, 0.573, 0.914]) cyl(x, y, 0, 0.446, 0.052, ink, 1, 18)
      cyl(x, 0.939, 0, 0.368, 0.021, graphite, 1, 16)
      cyl(x, 0.947, 0.099, 0.094, 0.025, alloy, 1, 12, 6.5)
    }
  } else barrier(o.type === 1)
}
