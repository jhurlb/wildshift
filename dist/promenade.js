'use strict'
import {
  PI,
  TAU,
  abs,
  at,
  box,
  cos,
  cyl,
  draw,
  floor,
  geomDetail,
  half,
  mesh,
  min,
  quad,
  rod,
  round,
  sin,
  step,
  transform,
  tri
} from './render.js'
import { loft, pebble } from './models.js'
import { flag, mod, signs } from './route.js'
import { bendJoint } from './motion.js'
import { navy } from './rider.js'
import { carbon } from './coast.js'
import {
  beachBall,
  beachGuest,
  beachOval,
  beachPose,
  beachSkins,
  cabana,
  cooler,
  guestArm,
  guestFoot,
  guestHead,
  guestRound,
  linen,
  longboard,
  lookout,
  parasol,
  rentalRack,
  resort,
  shirt,
  shortsWaist,
  volley,
  walkingGuest
} from './strand.js'
import { alloy, girder, graphite } from './crossings.js'
import { fittings } from './frontierScenes.js'
import { waveStripe } from './surf.js'
import { racingRim } from './travel.js'
import { poolKit } from './waterside.js'
import { startledFace } from './livingDeflection.js'
import { modelPart } from './deflection.js'
// The arcade's shop floor, bike path and boardwalk share one datum,
// including the stretch where Green Cut drops down behind the dunes.
export const strandWalk = (() => {
  const deck = 1.12,
    rail = -11.231,
    curb = -12.994
  const wood = 0xa37451,
    trim = 0xf1d8b5,
    post = 0x75543b,
    asphalt = 0x547775
  const planks = fittings(Array.from({ length: 40 }, (_, j) => [0, 0, (j - 19.5) * 0.25, 1, 0.112, 0.241]))
  const legs = fittings(Array.from({ length: 5 }, (_, j) => [0, 0.364, (j - 2) * 2, 0.196, 1.612, 0.193]))
  const pathMark = fittings([
    [-0.19, 0, -2.9, 0.084, 0.016, 0.74],
    [-0.19, 0, 2.1, 0.084, 0.016, 0.74]
  ])
  function fence(z, length) {
    for (let i = 0; i < Math.ceil(length / 2.2); i++)
      box(rail, deck + 0.419, z + (0.5 - (i + 0.5) / Math.ceil(length / 2.2)) * length, 0.108, 1.193, 0.116, post, 3.02)
    for (const y of [0.327, 0.613, 0.999])
      box(rail, deck + y, z, y > 0.9 ? 0.157 : 0.071, y > 0.9 ? 0.083 : 0.047, length, y > 0.9 ? trim : wood, 3.03)
  }
  function stairs() {
    for (let j = 0; j < 6; j++) {
      const x = rail + 0.253 + 0.333 * j,
        y = deck - (j + 1) * 0.16
      box(x, y - 0.052, 0, 0.339, 0.107, 2.046, wood, 3.02)
      box(x + 0.145, y - 0.11, 0, 0.056, 0.137, 2.057, trim, 3.03)
    }
    for (const a of signs) {
      const z = 0.953 * a
      girder([rail - 0.06, deck - 0.108, z], [rail + 2.225, -0.099, z], 0.174, 0.178, post, 3.04)
      girder([rail, deck + 1, z], [rail + 2.066, 1.024, z], 0.118, 0.127, trim, 3.03)
      for (let j = 0; j < 3; j++) box(rail + j * 1.009, deck + 0.41 - 0.539 * j, z, 0.105, 1.183, 0.111, post, 3.02)
      // An opening, not a slat through the stair.
      fence(3.018 * a, 3.964)
    }
  }
  function bays(sec, i, access) {
    box(-15.111, deck - 0.179, 0, 8.125, 0.187, 10, post, 3.02)
    box(-16.862, 0.223, 0, 4.106, 1.438, 10, 0xb3a18d, 6.1)
    draw(planks, -12.035, deck - 0.056, 0, 1.971, 1, 1, 0xc89466, 3.02)
    draw(planks, -17.398, deck - 0.056, 0, 3.136, 1, 1, 0xc0946d, 3.02)
    box(-14.416, deck - 0.057, 0, 2.836, 0.114, 10, asphalt, 6.31)
    for (const a of signs) box(-14.416 + 1.336 * a, deck + 0.007, 0, 0.057, 0.014, 10, trim)
    draw(pathMark, -14.226, deck + 0.003, 0, 1, 1, 1, 0xe9b951)
    for (const x of [rail, curb]) draw(legs, x, 0, 0, 1, 0.84, 1, post, 3.02)
    box(rail, deck - 0.289, 0, 0.22, 0.115, 10, wood, 3.02)
    if (access) stairs()
    else fence(0, 10)
    for (const a of signs)
      if (a < 0 ? sec.end < 10 : sec.u < 10) {
        for (const x of [-18.227, -16.21, -14.486, -12.832, rail])
          box(x, deck + 0.416, a * 4.912, 0.113, 1.193, 0.12, post, 3.02)
        for (const y of [0.539, 0.997]) box(-14.76, deck + y, a * 4.912, 7.12, 0.085, 0.101, trim, 3.02)
      }
    if (!access && i % 2 === 1) {
      // Recessed cafe awnings sit behind the pedestrian and cycle traffic.
      const c = resort[mod((i - 1) / 2, 6)]
      for (let j = -3; j <= 3; j++) {
        const col = j % 2 ? c : linen
        at(-17.898, deck + 2.654, 0.632 * j, 0, 0, -0.211, () => box(0, 0, 0, 1.914, 0.082, 0.633, col, 3.61))
        box(-16.969, deck + 2.341, 0.632 * j, 0.085, 0.26, 0.634, col, 3.63)
      }
      for (const a of signs)
        girder([-18.435, deck + 1.951, a * 1.975], [-17.111, deck + 2.454, a * 1.975], 0.062, 0.063, alloy, 6.28)
    }
  }
  // A small step-through commuter. Wheels roll with distance, the outside
  // heel follows the crank, and both hands meet the swept handlebar.
  function bicycle(j, path, k) {
    const col = resort[mod(j * 5, 6)],
      skin = beachSkins[mod(1 + j, 6)],
      frame = resort[mod(2 + j, 6)]
    const arm = path * 1.323 + j,
      ink = 0x27323a
    const crank = [0, 0.341, 0.041],
      saddle = [0, 0.91, 0.126],
      head = [0, 0.826, -0.441]
    for (const a of signs) {
      const hub = [0, 0.319, a * 0.573]
      at(...hub, -path / 0.319, 0, 0, () => {
        draw(racingRim, 0, 0, 0, 0.178, 0.319, 0.319, ink, 4.12)
        if (k > 0.01) {
          draw(racingRim, 0, 0, 0, 0.145, 0.277, 0.277, alloy, 6.27)
          for (let n = 0; n < 5; n++)
            at(0, 0, 0, n * PI * 0.2, 0, 0, () => box(0, 0, 0, 0.01 * k, 0.56, 0.015 * k, alloy, 6.29))
        }
      })
      const top = a < 0 ? head : saddle
      for (const b of signs) rod([b * 0.046, hub[1], hub[2]], top, 0.036, frame, 1, 6, 4.01)
      if (a > 0) rod(hub, crank, 0.032, ink, 1, 5)
    }
    rod(saddle, crank, 0.051, frame)
    rod(head, crank, 0.064, frame)
    rod(head, [0, 0.622, 0.078], 0.039, frame)
    rod(head, [0, 1.073, -0.467], 0.052, alloy)
    rod([-0.3, 1.071, -0.453], [0.3, 1.071, -0.453], 0.033, ink)
    box(0, 0.937, 0.113, 0.192, 0.069, 0.277, ink, 4.12)
    box(0, 0.869, -0.629, 0.385, 0.282, 0.242, 0xba8955, 3.02)
    box(0, 1.007, -0.629, 0.412, 0.039, 0.272, post, 3.02)
    draw(guestRound[0], 0, 1.033, -0.632, 0.296, 0.114, 0.204, col, 3.62)
    at(0, 1.041, 0.123, 0.429, PI, 0, () => {
      draw(shortsWaist, 0, 0, 0, 1, 1, 1, navy, 3.61)
      draw(shirt, 0, 0.294, 0, 0.486, 0.625, 0.335, col, 3.62)
      at(0, 0.781, 0.008, -0.333, 0, 0, () => guestHead(0, 0, skin, 0x302623, j % 2 ? linen : null, 0))
    })
    for (const a of signs) {
      const peg = [0.148 * a, 0.341 + 0.16 * a * cos(arm), 0.041 - 0.16 * a * sin(arm)]
      const foot = [peg[0], peg[1] + 0.093, peg[2] + 0.021],
        hip = [0.124 * a, 1.012, 0.102]
      const knee = bendJoint(hip, foot, [a * 0.039, 0, -1], 0.437, 0.432)
      rod(crank, peg, 0.031, ink, 1, 6)
      box(...peg, 0.129, 0.024, 0.081, ink)
      rod(hip, knee, 0.213, navy, 0.764, 7, 3.61)
      rod(knee, foot, 0.141, skin, 0.59, 7)
      draw(guestRound[0], foot[0], foot[1] - 0.043, foot[2] - 0.041, 0.121, 0.092, 0.243, linen)
      const elbow = [a * 0.282, 1.283, -0.197],
        hand = [0.238 * a, 1.075, -0.447]
      guestArm([a * 0.179, 1.485, -0.093], elbow, hand, col, skin, 0)
    }
  }
  function traffic(s, sec) {
    // Agents belong to absolute positions, independent of the submitting
    // tile. Neighbours travel in separate bands and never reset at a seam.
    for (let n = 0; n < 4; n++) {
      const a = n % 2 ? 1 : -1,
        bike = n < 2
      const spacing = [31.82, 37.79, 16.86, 21.41][n],
        v = [4.187, 4.551, 1.196, 1.382][n]
      const t = time * v,
        origin = 13.741 * n + t * a,
        j = Math.round((s - origin) / spacing)
      const station = j * spacing + origin,
        z = s - station
      if (z < -5 || z >= 5) continue
      const view = step(bike ? 76 : 64, bike ? 53 : 47, station - D) * step(-17, -7, station - D)
      const ends = step(2.09, 9.184, min(station - sec.start, sec.finish - station))
      if (view * ends <= 0) continue
      const x = bike ? -14.416 + a * 0.664 : -12.089 + a * 0.452
      const k = step(31, 17, (station - D) / (0.56 + 0.44 * geomDetail)),
        prior = occlusion
      occlusion = 1 - (1 - prior) * view * ends
      const id = mod(j * 13 + n * 7, 43)
      at(x, deck, z, 0, a > 0 && bike ? 0 : bike ? PI : 0, 0, () => {
        if (bike) bicycle(id, t, k)
        else walkingGuest({ activity: 'walk', s: 0, drive: { speed: -a } }, id, resort[id % 6], t * a)
      })
      occlusion = prior
    }
  }
  return { bays, traffic }
})()

// Faint, uneven trails cross the previous wheel ruts. Each step has a
// compacted sole, toe marks and a raised crescent of displaced sand.
const sandStep = (() => {
  const heel = [],
    lip = []
  function pad(x, z, w, h) {
    const pt = (a, r, y) => [x + r * w * sin(a), y, z + r * h * cos(a)]
    for (let i = 0; i < 9; i++) {
      const a = (TAU * i) / 9,
        b = (TAU * (i + 1)) / 9
      tri(heel, pt(a, 0, 0.005), pt(a, 1, 0.009), pt(b, 1, 0.009))
      quad(lip, pt(a, 1, 0.009), pt(a, 1.26, 0.018), pt(b, 1.26, 0.018), pt(b, 1, 0.009))
      quad(lip, pt(a, 1.26, 0.018), pt(a, 1.46, -0.006), pt(b, 1.46, -0.006), pt(b, 1.26, 0.018))
    }
  }
  pad(0, -0.074, 0.042, 0.059)
  pad(0.006, 0.039, 0.056, 0.066)
  for (let j = 0; j < 4; j++) pad((j - 1.6) * 0.027, 0.12 - 0.004 * j * j, 0.016 - 0.0017 * j, 0.018 - 0.002 * j)
  return [mesh(heel), mesh(lip)]
})()
export function footprints(i, s) {
  const amount = step(29, 8, (s - D) / (0.58 + 0.42 * geomDetail))
  if (!amount) return
  for (let j = 0; j < (i % 7 === 2 ? 2 : 1); j++) {
    const cross = j === 0 && i % 4 !== 0
    const n = cross ? 23 : 12,
      dir = (i + 2 * j) % 3 ? 1 : -1
    const heading = (dir < 0 ? PI : 0) + (cross ? half - 0.284 * sin(0.743 * i) : 0.432 * sin(17 * i))
    const size = 0.865 + 0.282 * cos(i * 1.811 + 3.14 * j)
    for (let k = 0; k < n; k++) {
      const d = (k - (n - 1) * 0.5) * 0.665,
        q = k % 2 ? 1 : -1,
        f = 0.124 * q + 0.219 * sin(i + 0.612 * d)
      const z = cos(heading) * d - sin(heading) * f + 1.14 * sin(i * 0.1493 + 2 * j)
      if (abs(z) > 4.82) continue
      const x = sin(heading) * d + cos(heading) * f + (cross ? 1.57 * cos(i) : 5.02 * sin(i * 13.43 + 4.73 * j))
      const scale = amount * size * (0.841 + 0.121 * sin(i * 2 + k * 5.6))
      if (scale < 0.035) continue
      at(x, 0, z, 0, heading + 0.113 * q + 0.084 * cos(k), 0, () => {
        draw(sandStep[0], 0, 0, 0, scale, scale, scale, 0xca9767, 7.12)
        draw(sandStep[1], 0, 0, 0, scale, scale, scale, 0xf6d299, 7.12)
      })
    }
  }
}
function tideFort(c, withFlag) {
  // Castle with a bucket, sun-baked courses and a trench.
  const sand = 0xd59f64,
    cap = 0xf0c486
  draw(pebble, 0, 0.02, 0, 1.934, 0.24, 1.29, 0xcf995f, 7.12)
  for (const a of signs) {
    modelPart(a < 0 ? 1 : 2)
    box(0, 0.239, 0.381 * a, 1.18, 0.376, 0.184, sand, 7.12)
    modelPart(a < 0 ? 3 : 4)
    box(0.615 * a, 0.239, 0, 0.177, 0.374, 0.707, sand, 7.12)
    for (const b of signs) {
      modelPart((a < 0 ? 5 : 7) + (b > 0))
      cyl(0.609 * b, 0.293, 0.367 * a, 0.345, 0.583, sand, 0.814, 9, 7.12)
      cyl(0.609 * b, 0.573, 0.367 * a, 0.308, 0.086, cap, 1, 9, 7.12)
    }
  }
  modelPart(9)
  cyl(0, 0.391, 0, 0.56, 0.763, sand, 0.75, 11, 7.12)
  for (let i = 0; i < 5; i++) box(0.167 * sin(i * 1.257), 0.795, 0.167 * cos(i * 1.257), 0.102, 0.127, 0.12, cap, 7.12)
  if (withFlag) {
    modelPart(10)
    cyl(0, 0.977, 0, 0.026, 0.441, 0x693c26, 1, 6)
    draw(flag, 0.122, 1.123, 0, 0.25, 0.155, 0.031, c, 3.63)
  }
}
function beachPail(x, z, c) {
  cyl(x, 0.151, z, 0.31, 0.29, c, 1.194, 12, 4.01)
  cyl(x, 0.292, z, 0.39, 0.053, linen, 1, 12, 4.01)
  cyl(x, 0.318, z, 0.333, 0.012, 0xdeae7e, 1, 10, 7.12)
  for (const a of signs) rod([x + 0.172 * a, 0.249, z], [x + 0.069 * a, 0.465, z], 0.021, alloy)
  rod([x - 0.077, 0.463, z], [x + 0.077, 0.463, z], 0.032, navy)
}
export function dayAtBeach(s, sec, access) {
  const j = floor(sec.u / 10),
    col = resort[(j * 5) % 6],
    other = resort[mod(floor(j / 4) + 1, 6)]
  // One activity occupies a rectangle on each side. The players move
  // inside it and leave the neighbours' towels and access stairs clear.
  for (const a of signs) {
    const salt = j + (a > 0 ? 101 : 0),
      n = mod(floor(17.32 * salt + 12.01 * sin(9.72 * salt)), 13)
    const z = 0.614 * sin(salt * 14.93),
      x = a * (7.55 + 0.423 * cos(salt * 2.545))
    const turn = sin(j * 1.761 + a * 3.487) * 0.21
    if (a < 0 && access) {
      rentalRack(j)
      at(-6.492, 0, 2.83, 0, -0.42, 0, () => beachGuest(j, col, false, true))
      at(-5.384, 0, -2.46, 0, -1.33, 0, () => beachGuest(j + 2, other))
      continue
    }
    if (a > 0 && n === 11) {
      volley(j, col)
      continue
    }
    if (a < 0 && j % 13 === 4) {
      lookout(-8.675, 0.29, col)
      at(-5.33, 0, -2.741, 0, -1.73, 0, () => beachGuest(j, other, false, true))
      continue
    }
    if (a < 0 && n === 12) {
      cabana(-8.26, z, other)
      continue
    }
    if (n <= 4 || n === 12) {
      const y = 2.492 + 0.318 * cos(j * 3.481)
      const radius = 1.56 + 0.34 * sin(j * 4.11 + a)
      parasol(x, z - 0.91, radius, y, col, j * 2.63)
      for (const b of signs)
        at(
          x + b * 0.952,
          0,
          z - 0.781 + 0.563 * b,
          0,
          turn - 0.214 * b,
          0,
          () => beachGuest(salt + 3 + b, b === a ? other : linen, true),
          b < 0 ? 0.87 : 0.967
        )
      cooler(x + a * 1.179, z + 1.637, col)
      if (n % 2) beachPail(x - a * 1.616, z + 0.915, other)
      at(x - 0.721 * a, 0, z + 2.35, 0, half * a + 0.341, 0, () => beachGuest(salt + 2, other))
      if (n < 3) at(x - 1.659 * a, 0, z + 3.025, 0, 1.84 * a, 0, () => beachGuest(salt + 7, col), 0.887)
    } else if (n === 5 || n === 6) {
      at(x, 0, z, 0, turn, 0, () => tideFort(col, true), 1.23)
      beachPail(x + a * 1.516, z + 0.85, other)
      beachBall(x - a * 1.613, 0.267, z - 2.108, 0.534)
      for (const b of signs) {
        at(
          x + a * b * 0.806,
          0,
          z + 1.411 * b,
          0,
          (b > 0 ? PI : 0) + 0.37 * a,
          0,
          () => beachGuest(salt + 3 + b, b > 0 ? col : other, false, false, 0.269),
          b > 0 ? 0.687 : 0.739
        )
      }
      at(x + 0.407, 0, z + 3.042, 0, PI - 0.231, 0, () => beachGuest(salt + 3, linen))
    } else if (n === 7 || n === 9) {
      const t = mod(time * 0.586 + j * 0.413, 2),
        p = 1 - abs(1 - t)
      for (const b of signs) {
        const hit = step(0.251, 0, b < 0 ? p : 1 - p)
        at(x + b * 0.947, 0, z + 3.135 * b, 0, (b > 0 ? PI : 0) + 0.302, 0, () =>
          beachGuest(salt + 4 + b, b > 0 ? col : other, false, false, 0.431 + hit * 0.57)
        )
      }
      const y = 1.876 + p * (1 - p) * 5.07
      at(x + (p * 2 - 1) * 0.945, y, z + (p * 2 - 1) * 2.8, 0.097, 0.31, 0.24 * sin(t * PI), () => {
        if (n === 9) beachBall(0, 0, 0, 0.474)
        else cyl(0, 0, 0, 0.351, 0.052, 0xfe4b16, 0.818, 14, 4.01)
      })
      at(x - a * 1.822, 0, z + 0.328, 0, half * a + 0.147, 0, () => beachGuest(salt + 5, linen))
    } else {
      // Walking toward the water with boards. A loose cluster avoids
      // framing a second straight corridor with rows of parasols.
      for (let i = 0; i < 3; i++) {
        at(x + a * (1.41 * sin(j + 3.279 * i)), 0.001, z + (i - 1) * 2.551, 0, 1.572 + turn + 0.081 * i, 0, () =>
          beachGuest(salt + i, resort[(salt + i * 2) % 6], false, i === 1)
        )
      }
      if (a > 0 && n === 10) at(9.971, 0, z - 1.066, 0, -0.088, 0, () => beachGuest(j + 4, other, true), 0.826)
    }
  }
}

// Two lifeguards lifting a wide rescue board over the route. Its lower
// edge is the duck cue. The carriers leave room for the quad's tyres.
const rescueBoard = loft(
  [
    [-1.372, 0, 0, 0.018],
    [-1.345, 0.161, 0.062, 0.011],
    [-1.259, 0.243, 0.103],
    [-1.155, 0.284, 0.117],
    [-0.836, 0.371, 0.117],
    [0, 0.426, 0.117],
    [0.836, 0.371, 0.117],
    [1.155, 0.284, 0.117],
    [1.251, 0.248, 0.11, 0.014],
    [1.321, 0.174, 0.093, 0.062],
    [1.371, 0.096, 0.057, 0.104],
    [1.405, 0, 0, 0.149]
  ],
  28,
  0,
  0.754
)
const rescueBand = loft(
  [
    [-0.051, 0.394, 0.121],
    [0.051, 0.389, 0.121]
  ],
  28,
  0,
  0.754
)
export function rescueCrew(j, release = 0, fling) {
  const phase = j + time * 1.84,
    lift = 0.018 * sin(phase) + 0.021 * release
  const alert = step(-25, -5, M[11]),
    vest = j % 3 ? 0xffc225 : 0xfce047
  for (const a of signs)
    at(...(fling ? fling.guard(a) : [a * 1.139, 0, 0, 0, 0, 0]), () => {
      const skin = beachSkins[mod(j + a, 6)],
        k = step(24, 9, abs(M[11]))
      draw(shortsWaist, 0, 0.861, 0, 1, 1, 1, 0xb22c19, 3.61)
      draw(beachPose.thighs, 0, 0, 0, 1, 1, 1, 0xc63e1e, 3.62)
      draw(beachPose.shins, 0, 0, 0, 1, 1, 1, skin)
      for (const foot of beachPose.feet) guestFoot(foot[0], 0.008, foot[2] + 0.047, skin)
      // The pair share the lift but glance independently toward the break.
      // Snug sun visors leave both forearms clear of the brim.
      const sway = 0.024 * sin(phase + 0.42 * a)
      at(0, 0.908, 0, 0.023 * cos(phase), 0, sway, () => {
        draw(shirt, 0, 0.289, 0.015, 0.474, 0.621, 0.332, vest, 3.63)
        draw(waveStripe, 0, 0.289, 0.015, 0.474, 0.621, 0.332, 0xb82215, 3.62)
        cyl(0, 0.017, 0, 0.363, 0.068, graphite, 1, 10, 3.62)
        at(0, 0.774, 0.028, 0, (0.43 + 0.092 * sin(phase + a)) * (1 - alert) - a * 0.173 * alert, -sway, () => {
          guestHead(0, 0, skin, 0x402119, 0, k)
          if (fling) startledFace(0, 0, fling.yell(a))
          beachOval(0, 0.123, -0.016, 0.321, 0.198, 0.356, 0xcf2f1c, 3.62)
          round(0, 0.083, 0.153, 0.263, 0.027, 0.194, 0.029, 0xe53318, 3.62)
        })
      })
      for (const b of signs) {
        const arm = [b * 0.17 - 0.47 * sway, 1.395, 0.019],
          hand = [-a * 0.126 + b * 0.144, 2.021 + lift, 0.036]
        if (fling) fling.wave(a, b, arm, hand)
        const elbow = bendJoint(arm, hand, [b * (b === a ? 0.45 : 1), 0.103, 0.863], 0.346, 0.342)
        guestArm(arm, elbow, hand, 0xd3351e, skin, k)
      }
    })
  // Hands remain within reach. The board and all its grab loops lift
  // free of both carriers together when the Aura waves it overhead.
  at(...(fling ? fling.board : [0, 0.819 * release, -0.496 * release, 0, 0.36 * release, 0.163 * release]), () => {
    if (fling) M = transform(0, -2.169, 0)
    at(0, 2.169 + lift, 0, 0, half, half, () => {
      draw(rescueBoard, 0, 0, 0, 1, 1, 1, 0xec5221, 4.03)
      for (const a of signs)
        at(0, 0.589 * a, 0, 0, 0, a === 1 ? 0 : PI, () => {
          draw(rescueBand, 0, 0, 0, 1, 1, 1, linen, 4.03)
        })
    })
    // Front grab straps double as the duck cue.
    for (let a of signs) {
      girder([a * 0.327, 2.248 + lift, 0.368], [0, 2.126 + lift, 0.429], 0.064, 0.069, linen, 1.85)
      for (const b of signs) {
        const x = a * 1.013 + b * 0.144
        rod([x, 2.088 + lift, -0.161], [x, 2.032 + lift, 0.024], 0.039, navy, 1, 7, 3.63)
        rod([x, 2.032 + lift, 0.024], [x, 2.11 + lift, 0.156], 0.039, navy, 1, 7, 3.63)
      }
    }
  })
}
export function beachPile(j, c) {
  if (j % 4 === 0) {
    at(0, 0, 0, 0, 0, 0, () => tideFort(c, true), 0.889, 0.614, 0.889)
    modelPart(12)
    beachPail(0.924, 0.336, c)
    modelPart(11)
    beachPail(-0.919, -0.078, 0xde4b26)
    modelPart(13)
    at(-0.807, 0.078, 0.256, 0.267, 0, 0.304, () => round(0, 0, 0, 0.139, 0.221, 0.029, 0.027, 0xea5626, 4.03))
    rod([-0.81, 0.093, 0.262], [-0.961, 0.565, 0.381], 0.044, 0xcc5131, 1, 7)
    rod([-0.98, 0.561, 0.298], [-0.952, 0.568, 0.451], 0.061, linen, 1, 8)
  } else if (j % 4 === 1) {
    modelPart(1)
    at(0, 0.094, -0.224, 0, half, half, () => {
      draw(longboard, 0, 0, 0, 1.21, 0.983, 1.7, c, 4.03)
      draw(longboard, 0, 0, 0.038, 1.115, 0.942, 1.5, linen, 4.03)
    })
    modelPart(3)
    beachPail(-0.833, 0.514, resort[(j + 2) % 6])
    modelPart(2)
    beachBall(0.537, 0.274, 0.484, 0.548)
  } else if (j % 4 === 3) poolKit(c)
  else {
    modelPart(1)
    cooler(-0.292, 0.054, c, true)
    modelPart(3)
    for (let a of signs) rod([-0.292, 0.654, 0.076], [a * 0.301 - 0.292, 0.654, 0.076], 0.043, carbon)
    modelPart(2)
    beachBall(0.612, 0.342, -0.069, 0.684)
    modelPart(0)
    at(0.112, 0.023, 0, 0, -0.07, 0, () => box(0, 0, 0, 1.938, 0.041, 1.354, linen, 3.62))
  }
}
