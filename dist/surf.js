'use strict'
import {
  PI,
  abs,
  at,
  atan2,
  ball,
  box,
  clamp,
  cos,
  cyl,
  damp,
  detail,
  draw,
  fade,
  floor,
  gem,
  geomDetail,
  half,
  max,
  mesh,
  mix,
  pow,
  quad,
  rod,
  round,
  sin,
  sqrt,
  step
} from './render.js'
import { loft, softPuff, surface } from './models.js'
import { hull, hullMesh, wing } from './worldModels.js'
import { LANE, coastBed, courseAt, cream, height, ink, mod, signs, speedAt } from './route.js'
import { addTrack, newestTrack, waveY } from './dynamics.js'
import { jointFrame } from './attachments.js'
import { bendJoint, mixPoint, mount } from './motion.js'
import { bolt } from './rider.js'
import { carbon } from './coast.js'
import { beachOval, beachSkins, guestHead, linen, shirt, shortsWaist } from './strand.js'
import { gardenBed } from './reeflife.js'
import { graphite } from './crossings.js'
import { inletSand, inletWater } from './inlet.js'
import { launchCrest, riverDebris, skimGull, standingBoarder } from './waterside.js'
import { startledFace } from './livingDeflection.js'
import { modelPart } from './deflection.js'
import { spawnParticle } from './game.js'
// One oblique front follows the river. The breaking end moves over to
// the other bank at the narrows, the wharves and the last sandbar.
// The same three values go to the surface, its shadow and the riders.
export function boreEvent() {
  return line.forks.get(courseAt(D).bore)?.fx || 0
}
const boreState = { shape: [0, 1, 2.6] }
const boreSide = u => 1 - 2 * step(0.128, 0.296, u) + 2 * step(0.476, 0.677, u) - 2 * step(0.792, 0.971, u)
export function boreShape(t = time) {
  const { bore, beach } = courseAt(D),
    event = line.forks.get(bore)?.fx || 0
  const b = boreState
  if (b.t === t && b.s === D && b.event === event && b.start === bore) return b.shape
  b.t = t
  b.s = D
  b.event = event
  b.start = bore
  const u = (D - bore) / (beach - bore)
  b.shape[0] = boreSide(u)
  b.shape[1] = 0.966 + 0.078 * sin(0.629 * t + 0.364 * sin(0.416 * t)) + 0.106 * event
  b.shape[2] = 2.81 + 0.352 * sin(0.763 * t + 0.318 * sin(0.431 * t))
  return b.shape
}
function boreReach(x, side) {
  return step(3.4, 8.47, abs(x)) * step(0.01, 0.929, Math.sign(x) * side)
}
function boreWall(x, side) {
  const rim = step(3.46, 6.49, abs(x)) * step(11.66, 7.13, abs(x))
  return rim * (0.057 + 0.943 * step(0.01, 0.929, Math.sign(x) * side))
}
// Sample the same continuous face as breakingWater() in the vertex
// shader. Keep short chop on the normals, never on the board's trim.
// A narrow strip inherits the surface of the reef at the reef seam.
export function boreLevel(x, z, t = time) {
  const { bore, beach } = courseAt(D),
    s = D - z,
    bank = abs(x)
  const band = step(0, 24, s - bore) * step(0, 39, beach - s)
  const shape = boreShape(t),
    side = shape[0],
    set = shape[1],
    wall = boreWall(x, side)
  const skew = side * x,
    offset = shape[2] - 0.39 * skew
  const dz = z - offset + boreReach(x, side) * (9.38 + 1.64 * set)
  const sheet = z + 3.48 + 0.381 * skew
  const front = 0.5 + (0.5 * sheet) / sqrt(68 + sheet * sheet)
  const crest = 1 / (1 + dz * dz * (0.031 + 0.019 * wall))
  const shoulder = (0.467 + 2.328 * wall) * set * crest
  const level = (-0.254 + 0.487 * front + shoulder) * step(17.8, 9, bank)
  return band * level + (s - bore < 7 ? waveY(x, s, t) * step(7, 0, s - bore) : 0)
}
// All distances share precisely the same cross-section. The shore can
// extend well beyond the piers without tessellating the whole estuary.
export function riverGrid(res, outlet = false) {
  const out = [],
    X = [-72, -44, -27, -19, -15, -13, -11.5, -10.5, -9.75]
  for (let j = -36; j <= 36; j++) X.push(j * 0.25)
  if (outlet) {
    X.push(9.75, 10.5)
    // Match the edge vertices of the first beach water tile.
    for (let i = 0; i <= 28; i++) X.push(10.905 + (i * 14.81) / 28)
    X.push(27, 44, 72, 113.556)
  } else X.push(9.75, 10.5, 11.5, 13, 15, 19, 27, 44, 72)
  // The outer sheet at Copper Strand has no intermediate vertices.
  // Collapse its last row to those same corners to keep the seam shut
  // where the bend flattens towards the horizon.
  const p = (i, j) => {
    let x = X[i]
    if (outlet && !j && x > 25.716) x = 113.556
    if (outlet && j === res && x > 10.5 && x < 27) x = x < 12 ? 11.5 : x < 14 ? 13 : x < 17 ? 15 : x < 23 ? 19 : 27
    return [x, 0.5, (j * 10) / res - 5]
  }
  for (let i = 0; i < X.length - 1; i++)
    for (let j = 0; j < res; j++) {
      quad(out, p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), [0, 1, 0])
    }
  return mesh(out)
}
const riverSkin = [riverGrid(6), riverGrid(16), riverGrid(32)],
  farRiver = riverGrid(1)
export function boreSurface(s, sec) {
  // Continue the last reef tile underneath the sill. The chase camera
  // can still see below the first few river tiles as the rider surfaces.
  if (sec.u < 31 && D < sec.start + 5) draw(gardenBed, 0, -1.37, 0, 1, 1, 1, 0xd7b575, 5.21)
  const n = s - D > 46 ? 0 : s - D > 19 || geomDetail < 0.4 ? 1 : 2
  coastBed(s, occlusion === 1 ? farRiver : sec.end < 10 ? inletWater : riverSkin[n], 0, -0.5, 1, 1, 1, 0x147f80, 2.2)
  if (occlusion === 1) return
  if (sec.end < 80) inletSand(sec.end)
  if (sec.u < 25 || sec.end < 22) return
  // Moor each survey float on the sheltered bank. Choose that bank at
  // the anchor station, so a passing wave never moves a buoy across lanes.
  if (sec.u % 80 === 25) {
    const a = boreSide(sec.u / sec.len) > 0 ? -1 : 1
    const x = 5.316 * a,
      z = D - s,
      h = boreLevel(x, z)
    at(x, h, 0, 0.107 * sin(s + time * 2.43), 0, 0.151 * cos(2.4 * time + a), () => {
      cyl(0, 0.164, 0, 0.366, 0.467, 0xe04e16, 0.79, 12, 4.34)
      cyl(0, 0.333, 0, 0.318, 0.09, linen, 0.95, 12, 4.28)
      cyl(0, 0.526, 0, 0.046, 0.309, graphite, 1, 8, 4.46)
      cyl(0, 0.699, 0, 0.082, 0.071, 0xffdd7d, 1, 9, 3.92)
    })
  }
}
export function boreTrace(p, dt) {
  const r = p.ride,
    f = r.bite || 0,
    back = 0.81,
    cs = cos(r.yaw),
    sn = sin(r.yaw)
  const x = p.x + back * sn,
    s = D - back * cs,
    l = newestTrack()
  if (!l || l.k !== 9 || s - l.s > 0.118) addTrack({ x, s, t: time, k: 9, slide: f })
  // An edged board sends a denser, backward fan out from its loaded rail.
  for (const a of signs) {
    const cut = clamp(0.25 + f * 0.33 - 0.62 * a * r.bank, 0, 1.34),
      y = boreLevel(x, D - s)
    let n = floor(dt * (58 + 145 * detail) * (0.53 + cut) + Math.random())
    while (n-- > 0) {
      const h = Math.random(),
        q = Math.random()
      const dx = 0.23 + q * 0.43,
        back = s + 0.5 * h
      const v = {
        x: x + a * dx * cs,
        y: y + 0.091 + 0.32 * q * cut,
        s: back,
        vx: a * (1.4 + cut * 8.4 * h) + p.lineV * 0.47,
        vy: 1.15 + cut * (3.3 + 4.27 * q) + 0.64 * r.impact,
        vz: -speed * (0.68 + 0.21 * h),
        life: 0.179 + 0.12 * h,
        sz: 0.017 + q * 0.042,
        c: 0xcbfbff
      }
      if (q > 0.75) {
        v.powder = v.dust = true
        v.sz = 0.123 + 0.205 * h
        v.age = 0
      } else v.droplet = true
      spawnParticle(v)
    }
  }
}

// A 7'2" swallowtail. The soft rail, convex bottom and slight nose rocker
// share the same longitudinal profile as the traction blocks on top.
export const waveRocker = u => 0.158 * pow(max(0, -u), 3.44) + 0.072 * pow(max(0, u), 3.25)
export const foilWidth = u =>
  0.316 * sqrt(max(0, 1 - u * u * 0.929)) * (0.98 + 0.014 * cos(PI * u * 2)) * sqrt(step(-1, -0.88, u))
const deckFoil = surface(32, 62, (i, a) => {
  const u = i / 31 - 1,
    x = -sin(a),
    y = cos(a),
    v = step(0.83, 1, u)
  const w = foilWidth(u) + 0.091 * v
  return [
    x * w,
    waveRocker(u) + y * 0.041 * (1 - 0.56 * abs(u) ** 3) * step(-1, -0.96, u) * step(1, 0.966, u),
    1.109 * u - 0.096 * v * (1 - abs(x))
  ]
})
export const surfFootYaw = a => half - (a === 1 ? 0.556 : 0.094)
export function surfFoot(a) {
  const z = a === 1 ? -0.353 : 0.394
  return [a * 0.012, waveRocker(z / 1.109) + (a === 1 ? 0.135 : 0.154), z]
}
export function surfboardModel() {
  draw(deckFoil, 0, 0, 0, 1, 1, 1, 0xf7e9c4, 4.36)
  // Inlaid tail, wax and stringer follow the rocker. Alternating fin
  // mounts and a kicked block under the rear heel show the board's direction.
  for (let j = -13; j <= 12; j++) {
    const z = j * 0.075,
      u = z / 1.109,
      w = foilWidth(u),
      lift = waveRocker(u)
    const dir = atan2(waveRocker(u - 0.034) - waveRocker(u + 0.034), 0.075)
    const d = 0.041 * (1 - 0.56 * abs(u) ** 3)
    at(0, lift, z, dir, 0, 0, () => {
      box(0, d + 0.001, 0, 0.014, 0.006, 0.076, 0x886242, 4.61)
      if (j < -7 || j >= 7)
        for (const a of signs) {
          box(
            a * 0.51 * w,
            d * 0.834,
            0.001,
            0.532 * w,
            0.014,
            0.076,
            j === 10 || j === -10 ? ink : j === 8 || j === -12 ? 0xf3b648 : 0xe3531b,
            4.52
          )
        }
    })
  }
  for (const a of signs) {
    for (let i = 0; i < 9; i++) {
      const z = 0.23 + 0.054 * i
      at(a * 0.129, waveRocker(z / 1.109) + 0.049, z, -0.088, -a * 0.071, 0, () => {
        round(0, 0, 0, 0.214, 0.023, 0.047, 0.01, i === 8 ? 0x197979 : graphite, 4.12)
      })
    }
    at(a * 0.136, 0.068, 0.725, -0.27, 0, 0, () => round(0, 0, 0, 0.218, 0.079, 0.113, 0.027, ink, 4.21))
    at(a * 0.169, -0.085, 0.626, -0.34, -a * 0.119, -a * 0.214, () =>
      draw(gem, 0, 0, 0, 0.024, 0.218, 0.215, 0xff6024, 4.52)
    )
  }
  at(0, -0.092, 0.857, -0.45, 0, 0, () => draw(gem, 0, 0, 0, 0.03, 0.264, 0.187, graphite, 4.52))
  at(0, 0.131, -0.923, 0.284, 0, 0, () => draw(bolt, 0, 0, 0, 0.096, 0.017, 0.173, ink, 4.62))
  cyl(0, 0.103, 0.919, 0.044, 0.034, graphite, 1, 11, 4.12)
}
// Roll and yaw are decoupled. The rider sets an edge, the fins bite,
// then the nose steers back while the outside rail throws spray.
const surfPump = p => sin(time * 1.79 + 0.092 * p.x + 0.43 * sin(time * 0.71))
const surfTurn = p => p.ride.bank * (0.35 + 0.65 * step(0.036, 0.49, abs(p.roll)))
export function surfTick(p, o, dt) {
  const r = p.ride
  const inWater = step(0.219, 0, p.jump + o.hop) * o.surf
  const pump = surfPump(p),
    cross = clamp(p.lineV / 12, -1, 1)
  // Lean into a line change, then unload the rail. A bend by itself
  // needs very little rudder while the board is planing straight.
  const turn = surfTurn(p)
  const steer = clamp(0.79 * turn + 0.34 * cross + 0.058 * pump, -1, 1)
  r.rail = damp(r.rail, -0.543 * steer * (0.52 + 0.48 * inWater), 16, dt)
  r.fin = damp(r.fin, clamp(-0.534 * steer - 0.24 * cross - 0.12 * line.lean, -0.764, 0.764), 12.2, dt)
  const bite = clamp(0.96 * abs(steer) + 0.181 * p.low + 0.187 * abs(pump) + 0.73 * p.land)
  r.bite = damp(r.bite, bite * inWater, 13.71, dt)
  r.yaw = mix(r.yaw, r.fin, o.surf)
  const h = surfAttitude(p.x, 0, r.yaw, r.rail)
  r.heave = h.y
  r.pitch = h.pitch
  r.roll = h.bank
}
export function surfAttitude(x, z, yaw, edge) {
  const c = cos(yaw),
    s = sin(yaw)
  const y = (u, v) => boreLevel(x + c * u + s * v, z - s * u + c * v)
  const front = y(0, -0.866),
    tail = y(0, 0.774),
    left = y(-0.274, 0),
    right = y(0.274, 0)
  const base = (front + tail + left + right + 2 * y(0, 0)) / 6
  const pitch = atan2(front - tail, 1.64)
  const bank = atan2(right - left, 0.548) * 0.75
  return { y: base + 0.019 + 0.067 * abs(sin(edge)), pitch, bank }
}
export function surfRider(m, p, o) {
  const r = p.ride,
    k = o.surf
  const edged = r.rail || 0,
    turn = surfTurn(p),
    bite = r.bite || 0
  const yaw = r.yaw,
    pump = surfPump(p)
  const water = surfAttitude(p.x, D - o.s, yaw, edged)
  const grip = 1 - step(0.023, 0.65, p.jump + o.hop)
  m.breaker = water
  m.base += k * (water.y + 0.062)
  m.pelvis += k * (turn * 0.212 + 0.038 * pump)
  m.yaw += k * (1.322 + yaw + 0.082 * pump)
  m.roll += k * (0.044 * sin(time * 1.29) - 0.28 * turn + 0.63 * water.bank)
  m.lean -= k * (0.238 + 0.156 * bite + 0.033 * pump)
  m.hips += k * (0.031 - 0.105 * bite + 0.038 * pump - 0.095 * m.duck)
  m.shoulder += k * (0.112 - 0.274 * turn)
  m.turn = mix(m.turn, turn, k)
  m.edgeLift = grip * edged
}
export function surfEquipment(m, p, o) {
  const entry = step(-34, -22, o.bore),
    exit = step(14, 3, o.shore)
  const ride = entry * exit
  if (!ride) return
  const { bore, beach } = courseAt(o.s)
  // A parked board is caught in the first breaker. It stays on the water
  // after the launch into the quad, peeling away under its own inertia.
  const entryT = (o.s - bore) / speedAt(bore),
    exitT = (o.s - beach) / speedAt(beach)
  const catchUp = step(-0.73, -0.08, entryT),
    leave = step(-0.23, -0.09, exitT)
  const near = catchUp * (1 - leave)
  const approach = 1 - catchUp
  const ahead = entryT < -0.171 ? -entryT : entryT < 0.171 ? (0.171 - entryT) ** 2 / 0.684 : 0
  const lag = exitT < -0.23 ? 0 : exitT < -0.09 ? (exitT + 0.23) ** 2 / 0.28 : exitT + 0.16
  const x = -p.x * approach + 0.53 * leave,
    z = lag * speedAt(beach) - ahead * speedAt(bore)
  if (z > 12) return
  const g = m.gear,
    r = p.ride,
    a = near
  const pitch = (m.breaker?.pitch || 0) + 0.206 * m.leap * cos(PI * m.jumpPhase) + 0.148 * approach
  const roll = (r.rail || 0) + (m.breaker?.bank || 0)
  const base = m.breaker?.y || 0
  const level = height(bore) - height(o.s)
  const y = mix(boreLevel(p.x + x, D - o.s + z) + level, base + level, near) + m.jump * a
  const old = occlusion
  occlusion = 1 - (1 - old) * ride
  at(x, y, z, 0, r.yaw * a - 0.221 * approach + 0.386 * leave, 0, () => {
    at(0, 0, 0, pitch * a, 0, roll * a, () => {
      if (o.surf > 0.001) {
        g.surfboard = true
        g.deck = M
        g.contact = step(0.12, 0.96, o.surf) * step(0.791, 0.096, o.hop)
      }
      surfboardModel()
    })
  })
  occlusion = old
}

// The low river hazards have broad silhouettes and a visible wake. The
// pod alternates direction and a diverging splash telegraphs each breach.
const porpoiseHull = hullMesh(
  [
    [-0.807, 0, 0, -0.083],
    [-0.691, 0.066, 0.073, -0.052],
    [-0.519, 0.114, 0.131, 0.026],
    [-0.296, 0.204, 0.211, 0.074],
    [-0.041, 0.241, 0.235, 0.085],
    [0.197, 0.224, 0.226, 0.079],
    [0.437, 0.168, 0.192, 0.054],
    [0.54, 0.132, 0.14, 0.024],
    [0.607, 0.088, 0.063, -0.046],
    [0.819, 0.071, 0.039, -0.044],
    [0.876, 0, 0, -0.031]
  ],
  24,
  3
)
const fluke = loft(
  [
    [-0.026, 0.067, 0.152, 0],
    [0.141, 0.037, 0.179, -0.042],
    [0.28, 0.023, 0.111, -0.124],
    [0.379, 0.009, 0.052, -0.24],
    [0.455, 0.002, 0.008, -0.315]
  ],
  12
)
const tailStock = hullMesh(
  [
    [-0.421, 0, 0, -0.025],
    [-0.339, 0.066, 0.031, -0.021],
    [-0.251, 0.068, 0.051, -0.017],
    [-0.12, 0.062, 0.076, -0.014],
    [-0.034, 0.071, 0.08, -0.003],
    [0.037, 0.079, 0.078, 0.017],
    [0.098, 0, 0, 0.021]
  ],
  13
)
const dorsal = loft(
  [
    [0, 0.05, 0.203, 0],
    [0.112, 0.034, 0.118, -0.071],
    [0.227, 0.019, 0.068, -0.14],
    [0.291, 0.006, 0.013, -0.226]
  ],
  14
)
export function riverDolphin(t, k, c) {
  hull(porpoiseHull, c, 5.365)
  const flex = 0.51 * sin(t),
    back = fade(c, 0x172638, 0.62)
  at(0, 0.247, -0.064, 0, 0, 0, () => draw(dorsal, 0, 0, 0, 1, 1, 1, back, 5.37))
  at(0, -0.036, -0.651, flex, 0, 0, () => {
    hull(tailStock, back, 5.37)
    for (let a of signs) at(0, -0.018, -0.306, 0.1, 0, 0.128 * a, () => wing(fluke, a, back, 5.37), 0.84)
  })
  for (let a of signs) {
    at(0.174 * a, -0.024, 0.196, 0, 0, a * (-0.507 + 0.139 * sin(t + 0.231)), () => wing(fluke, a, back, 5.37), 0.81)
    ball(0.156 * a, 0.065, 0.449, 0.045, 0.043, 0.04, ink, 4.3)
    if (k > 0.01) {
      ball(0.17 * a, 0.076, 0.456, 0.017 * k, 0.014 * k, 0.014 * k, cream)
      rod([a * 0.07, -0.055, 0.763], [a * 0.139, -0.026, 0.493], 0.011 * k, carbon, 0.88, 6)
      rod([a * 0.068, -0.054, 0.805], [a * 0.07, -0.055, 0.763], 0.011 * k, carbon, 1, 6)
    }
  }
  ball(0, 0.291, 0.282, 0.048, 0.021, 0.031, ink, 4.17)
}
// Longboards in the line-up are deliberately broad, with a round nose
// and a bright rail visible a few seconds before the encounter.
export function longboardSection(t, a) {
  const w = (1 - 0.12 * t) * sqrt(max(0, 1 - t ** 4))
  return [-0.346 * w * sin(a), 0.074 * t ** 4 + 0.042 * w * cos(a), t * 1.241]
}
const riverLongboard = surface(20, 36, (j, a) => longboardSection(sin(half * (j / 18 - 1)), a))
// The transverse bands share rings with the deck, even on the rocker.
const riverBands = [11, 14].map(i => surface(20, 2, (j, a) => longboardSection((i + j * 0.6) / 18, a)))
export const riverSuits = [0xfc5834, 0xead039, 0x2273d1, 0xb63085, 0xed6225, 0x4f47a0, 0xef3c54, 0xf4b62c]
// Cut the stripe from the same rings as the rash guard. It bends over
// both shoulder blades rather than floating above the swimmer's back.
export const waveStripe = (() => {
  const out = []
  function p(j, t) {
    const a = shirt.grid[24 + mod(j, 12)],
      b = shirt.grid[36 + mod(j, 12)]
    return [0, 1, 2].map(i => mix(a[i], b[i], t) + 0.019 * mix(a[i + 3], b[i + 3], t))
  }
  for (let j = 0; j < 12; j++) {
    const h = 0.06 + 0.168 * abs(3 - (j % 6)),
      l = 0.06 + 0.168 * abs(3 - ((j + 1) % 6))
    quad(out, p(j, h), p(j + 1, l), p(j + 1, l + 0.301), p(j, h + 0.301))
  }
  return mesh(out)
})()
export function strokePhase(h) {
  return (time + h.s * 0.381) * (h.variant % 2 ? 4.94 : 5.25)
}
export function riderFoil(c, k) {
  draw(riverLongboard, 0, 0, 0, 1, 1, 1, c, 4.33)
  draw(riverLongboard, 0, 0.013, 0, 0.908, 0.936, 0.973, 0xfff7db, 4.33)
  for (const a of signs)
    at(0, 0, 0, 0, a < 0 ? PI : 0, 0, () => {
      draw(riverBands[0], 0, 0.018, 0, 0.899, 0.943, 0.973, ink, 4.33)
      draw(riverBands[1], 0, 0.018, 0, 0.881, 0.943, 0.973, c, 4.33)
    })
  if (k > 0.02) at(0, -0.037, 0.906, -0.53, 0, 0, () => draw(gem, 0, 0, 0, 0.035, 0.226, 0.203, c, 4.21))
}
export function riverSwimmer(h, s, k, fling) {
  const paddle = h.activity === 'paddler',
    v = h.variant,
    t = time + h.s * 0.381
  const phase = strokePhase(h),
    c = riverSuits[v],
    skin = beachSkins[(v + 3) % 6]
  const dark = v % 2 ? 0x132e42 : 0x262335,
    cap = v % 3 === 2 ? 0xffb934 : 0
  const rail = riverSuits[(v + 5) % 8],
    hair = [0x27222a, 0x5d3019, 0x4b2923, 0x342a25][v % 4]
  const z = D - s,
    x = h.l * LANE,
    signal = h.beep === undefined ? 0 : step(0, 0.13, elapsed - h.beep) * step(0.72, 0.45, elapsed - h.beep)
  const yaw = paddle ? 0.062 * sin(phase) : 0.379 * sin(t * 0.67) + 0.23 * (v % 2 ? 1 : -1)
  const edge = paddle ? 0.081 * sin(phase) : 0.053 * cos(t * 1.74)
  const surface = fling?.surface || surfAttitude(x, z, yaw, edge)
  at(0, surface.y, 0, 0, yaw, 0, () =>
    at(0, 0, 0, surface.pitch, 0, surface.bank + edge, () => {
      if (!paddle && v % 4 === 2) return standingBoarder(v, t, signal, k, fling)
      if (!fling) riderFoil(rail, k)
      // Keep the hips on the pad. Opposite legs flutter as each hand pulls.
      const seat = paddle ? 0.185 : 0.154,
        back = paddle ? 0.192 : -0.081
      const chest = paddle ? -1.318 + 0.048 * cos(phase * 2) : 0.039 + 0.086 * cos(t * 1.36)
      const roll = paddle ? 0.168 * sin(phase) : 0.12 * sin(t * 1.33)
      const body = jointFrame(M, 0, seat, back, chest, 0, roll)
      at(0, seat, back, chest, 0, roll, () => {
        draw(shortsWaist, 0, 0.003, 0, 1, 1, 1, dark, 3.63)
        draw(shirt, 0, 0.303, 0, 0.525, 0.623, 0.329, c, 3.62)
        if (k > 0.01) {
          draw(waveStripe, 0, 0.303, 0, 0.525, 0.623, 0.329, v % 3 === 1 ? dark : linen, 3.62)
          cyl(0, 0.596, 0, 0.222, 0.044, dark, 1, 11, 4.25)
        }
      })
      for (const a of signs) {
        const A = [0.104 * a, seat, back]
        const kick = a * sin(phase + 0.31)
        const B = paddle ? [a * 0.127, 0.18 + 0.032 * kick, 0.604] : [a * 0.445, 0.116, 0.182]
        const C = paddle ? [a * 0.159, 0.239 + 0.082 * kick, 1.005] : [a * 0.49, -0.272, 0.214 + 0.063 * kick]
        if (fling) fling.kick(a, A, B, C)
        rod(A, B, 0.212, dark, 0.84, 9, 3.63)
        rod(B, C, 0.163, dark, 0.62, 8, 3.67)
        beachOval(...B, 0.181, 0.166, 0.182, dark, 3.63)
        at(...C, paddle ? -0.188 * kick : 0.299, 0, 0, () => beachOval(0, 0, 0.082, 0.116, 0.103, 0.251, dark, 3.65))
        const upper = mount(body, 0.199 * a, 0.493, 0)
        const u = phase + (a > 0 ? 0 : PI),
          water = sin(u)
        const arm = paddle
          ? [a * (0.438 + 0.148 * water * water), 0.198 - 0.375 * water, -0.337 - 0.509 * cos(u)]
          : [
              a * (0.655 - 0.154 * signal + 0.035 * kick),
              0.497 + 0.123 * kick + (a > 0 ? 0.684 : 0.237) * signal,
              0.186
            ]
        if (fling) fling.arm(a, upper, arm)
        const elbow = bendJoint(upper, arm, [a, 0.44, paddle ? 0.67 : -0.48], 0.329, 0.345)
        const yoke = mixPoint(upper, elbow, 0.677)
        rod(upper, yoke, 0.162, c, 0.9, 8, 3.63)
        rod(yoke, elbow, 0.15, dark, 0.852, 8, 3.63)
        rod(elbow, arm, 0.131, dark, 0.66, 8, 3.65)
        if (k > 0.01)
          rod(mixPoint(elbow, arm, 0.301), mixPoint(elbow, arm, 0.301 + 0.126 * k), 0.123, rail, 0.95, 8, 3.64)
        beachOval(...upper, 0.161, 0.157, 0.161, c, 3.63)
        beachOval(...elbow, 0.136, 0.136, 0.136, dark, 3.63)
        at(...arm, paddle ? 0.254 - 0.37 * water : 0, 0, -a * 0.346, () => {
          beachOval(0, 0, 0, 0.104, paddle ? 0.074 : 0.143, paddle ? 0.16 : 0.088, skin)
          if (k > 0.01) beachOval(-0.04 * a, 0.017, 0.015, 0.061 * k, 0.087 * k, 0.055 * k, skin)
        })
        if (paddle && !fling && k > 0) {
          // Each catch throws water from that hand, then sheds a short fan
          // of droplets behind the forearm as it lifts out of the trough.
          const force = step(0.01, 0.52, water)
          for (let j = 0; j < 10; j++) {
            const f = mod(t * 3.5 + 0.37 * j, 1),
              r = 0.048 * k * force * sin(PI * f)
            if (r > 0.001)
              draw(
                gem,
                arm[0] + a * f * (0.183 + 0.113 * sin(j)),
                0.039 + 0.186 * 4 * f * (1 - f),
                arm[2] + 0.34 * f,
                r,
                1.44 * r,
                2.35 * r,
                0xe1fbff,
                1.87
              )
          }
        }
      }
      const head = mount(body, 0, 0.748, 0)
      if (paddle) {
        // The neck follows the arched upper back while the chin lifts forward.
        head[1] += 0.084
        rod(mount(body, 0, 0.559, 0), [head[0], head[1] - 0.043, head[2]], 0.148, skin, 0.91, 8)
      }
      at(
        ...head,
        paddle ? 0.321 : 0,
        paddle ? PI + 0.19 * sin(phase) + 0.836 * signal : -0.28 * sin(t) - 0.119 * signal,
        -0.27 * roll,
        () => {
          guestHead(0, 0, skin, hair, 0, k, false, !paddle)
          if (fling) startledFace(0, 0, fling.cry)
          if (cap) {
            beachOval(0, 0.104, -0.029, 0.318, 0.226, 0.39, cap, 3.65)
            cyl(0, 0.063, -0.021, 0.328, 0.029, dark, 1, 14, 3.65)
          }
        }
      )
    })
  )
  if (fling) return
  for (const a of signs)
    for (let j = 0; j < 8; j++) {
      const f = mod(0.113 * j + time * (paddle ? 1.6 : 0.51) + a * 0.317, 1)
      const l = (paddle ? -0.66 : 0.33) + f * (paddle ? 2.52 : 0.851),
        q = a * (0.284 + 0.33 * f + 0.062 * sin(17.66 * j))
      const r = 0.052 * sin(f * PI) * step(78, 32, -z)
      if (r > 0.002)
        draw(gem, q, boreLevel(x + q, z + l) + 0.026, l, r * 1.7, r, (paddle ? 4.71 : 2.8) * r, linen, 1.88)
    }
}
export function looseTimber(h, t, k) {
  // A loose section of wharf, split at one end. The battens and knotted
  // line distinguish it from both a vehicle and an upright obstacle.
  at(0, 0.063, 0, 0, 0, 0, () => {
    for (let j = -1; j <= 1; j++) {
      modelPart(j + 2)
      const l = 1.816 + 0.19 * sin(h.variant + j * 4)
      at(0.099 * j, 0.085, 0.24 * j, 0.026 * j, -0.027 * j, 0, () => {
        round(0, 0, 0, l, 0.141, 0.226, 0.016, j ? 0x905833 : 0xba7438, 3.06)
        if (k > 0.01)
          for (const a of signs) {
            cyl(0.577 * a, 0.076, 0, 0.038, 0.016, ink, 1, 6, 6.31)
            box(l * 0.5, 0.03, a * 0.05, k * (0.094 + 0.075 * sin(j * 2 + a)), 0.062, 0.039, 0xcc9762, 3.05)
          }
      })
    }
    for (const a of signs) {
      modelPart(a < 0 ? 4 : 5)
      round(0.6 * a, -0.037, 0, 0.128, 0.113, 0.852, 0.019, 0x543221, 3.08)
      cyl(0.61 * a, 0.164, 0, 0.161, 0.184, 0xf38429, 0.783, 9, 4.32)
      rod([0.61 * a, 0.248, 0], [0.418 * a, 0.257, 0.256], 0.053, cream, 1, 6, 3.63)
    }
    modelPart(6)
    rod([-0.418, 0.257, 0.256], [0.418, 0.257, 0.256], 0.052, cream, 1, 6, 3.63)
  })
}
// Keep the nose tangent to a winding path through the centre of the
// lane. Sample it again on contact so an Aura vault starts in this pose.
export function porpoiseGlide(h, s, z, t) {
  const angle = 0.841 * (h.s - s),
    bend = h.variant % 2 ? -1 : 1
  const drift = 0.634 * bend * sin(angle)
  const yaw = (h.drive?.speed > 0 ? 0 : PI) + Math.atan(0.533 * bend * cos(angle))
  const tilt = step(-28, -8, z) - step(-8, 3, z)
  const rise = step(-114, -39, z) * step(1, -13, z)
  const up = -0.013 + 0.479 * rise + (0.018 + 0.063 * rise) * sin(t)
  const color = [0x75bfd1, 0xe29672, 0x94adbc, 0xe69e8d][h.variant % 4]
  return { drift, yaw, tilt, rise, up, color }
}
export function boreActor(h, s) {
  const x = h.l * LANE,
    z = D - s,
    t = time * 4.48 + h.s,
    k = step(59, 20, -z)
  if (h.activity === 'gull') return skimGull(h, s, true)
  if (h.activity === 'lineup' || h.activity === 'paddler') return riverSwimmer(h, s, k)
  if (h.activity === 'planks' || h.activity === 'log') return riverDebris(h, x, z, t, k)
  // The pod crests in advance of the board, then noses back into the
  // river. At the crossing the dorsal fin is below an early legal jump.
  const { drift, yaw, tilt, rise, up, color } = porpoiseGlide(h, s, z, t)
  const w = boreLevel(x + drift, z)
  at(drift, w + up, 0, 0.086 * sin(t), yaw, 0.042 * sin(0.65 * t), () => {
    at(0, 0, 0, -0.115 + 0.432 * tilt, 0, 0, () => riverDolphin(t, k, color), 1.174)
  })
  const foam = step(-112, -61, z)
  if (foam) {
    const pass = animalPass,
      group = layer,
      old = occlusion
    animalPass = 0
    layer = 2
    occlusion = 1 - (1 - old) * foam
    const lift = 0.643 + 0.927 * rise
    at(drift, 0, 0, 0, yaw, 0, () => {
      for (const a of signs) draw(launchCrest, 0, -0.31 * lift, -0.477 * rise, 0.346 * a, lift, 0.186, 0xb8f5ff, 2.169)
    })
    animalPass = pass
    layer = group
    occlusion = old
  }
  for (let i = 0; i < 24; i++) {
    const q = mod(time * 2.1 + i * 0.293, 1),
      a = (i % 2) * 2 - 1,
      m = sin(0.39 * i)
    const r = (0.023 + 0.046 * rise) * sin(PI * q) * foam
    if (r > 0.001)
      draw(
        gem,
        drift + a * (0.479 + 0.56 * q),
        w + 0.045 + 4 * q * (1 - q) * (0.203 + 0.38 * rise),
        m * 0.546,
        r,
        r * 2.16,
        r,
        0xc0f7ff,
        1.87
      )
  }
}

// Parametric cross sections of the overturning lip. Both skins meet at
// the falling edge. The root and tips are submerged in the main mesh.
const curlingFoam = (() => {
  const out = [],
    point = (i, j) => [4.34 + (i * 4.06) / 84, j / 18, 0]
  for (let i = 0; i < 84; i++)
    for (let j = 0; j < 18; j++)
      quad(out, point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1), [0, 1, 0])
  const face = mesh(out)
  face.openSurface = true
  face.extentZ = 11
  return face
})()
// Spindrift forms at the lip on the breaking side of the bore. Spawn in
// wave space along the crest and let each droplet fall back under gravity.
export function boreSpray(o) {
  const { bore, beach } = courseAt(D),
    scale = step(9, 45, D - bore) * step(8, 55, beach - D)
  if (scale < 0.02) return
  const old = layer,
    alpha = occlusion,
    shape = boreShape()
  layer = 2
  const count = 14 + 36 * geomDetail
  for (let a of signs) {
    const side = boreWall(6.63 * a, shape[0])
    if (side < 0.173) continue
    occlusion = 0.242
    draw(curlingFoam, 0, 0, -7, a, 1, 1, 0x84cabe, 2.203)
    occlusion = alpha
    for (let j = 0; j < count; j++) {
      const phase = j * 1.931 + a * 1.29
      const ft = mod(time * (1.91 + 0.396 * sin(phase)) + phase, 1),
        age = ft * 0.43
      const bank = 6.47 + 1.43 * cos(phase * 1.09)
      const lip = shape[2] - 0.39 * shape[0] * a * bank - boreReach(a * bank, shape[0]) * (9.38 + 1.64 * shape[1])
      const x = a * (bank - ft * (0.94 + side * 0.47)),
        z = lip + sin(phase * 0.613) * 0.79 - ft * 1.63
      const rise = age * ((4.51 + 0.99 * sin(phase)) * (0.55 + side * 0.51) - 9.53 * age)
      const h = boreLevel(a * bank, lip) + 0.247 * side + rise
      if (h < boreLevel(x, z) - 0.045) continue
      const sz = scale * (0.039 + 0.053 * side) * sin(PI * ft) * step(0.17, 0.51, side)
      if (sz <= 0.004) continue
      if (j % 3 === 0) draw(gem, x, h, z, sz * 0.84, sz * (1.18 + 0.54 * ft), sz, 0xd8faf8, 1.875)
      else {
        occlusion = 0.34 + 0.61 * ft
        const puff = sz * (11.2 + ft * 9)
        draw(softPuff, x, h - 0.054, z, puff, puff * 0.62, puff * 1.45, 0xe0ffff, 8.31)
        occlusion = alpha
      }
    }
  }
  layer = old
}
