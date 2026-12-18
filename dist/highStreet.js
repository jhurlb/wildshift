'use strict'
import {
  abs,
  at,
  ball,
  beam,
  box,
  cos,
  cube,
  cyl,
  draw,
  fade,
  half,
  max,
  mix,
  roadFrame,
  rod,
  round,
  sin,
  step
} from './render.js'
import { softPuff } from './models.js'
import { LANE, cream, ink, mod, signs, timeAt } from './route.js'
import { navy, red } from './rider.js'
import { traffic } from './vehicles.js'
import { carbon } from './coast.js'
import { beachSkins, guestHead, linen } from './strand.js'
import { portDetail, portPromenade, walkTop } from './port.js'
import { pedestrian } from './districts.js'
import { alloy, graphite } from './crossings.js'
import { text3 } from './interface.js'
import { headlamps, lampMist, obstacleS } from './traffic.js'
import { stageAt } from './stages.js'
import { cityResponse, fireAddress } from './response.js'
import { modelPart } from './deflection.js'
import { hazardList } from './game.js'
// The cross streets are always open. Each address reserves space for
// the entire scene, including a second car behind the leading one.
export const streetLength = {
  car: 4.106,
  bus: 7.877,
  tram: 10.49,
  work: 1.147,
  scaffold: 1.825,
  pursuit: 10.176,
  stop: 9.619,
  engine: 7.568,
  fire: 9.804
}
// On a bend the first coins in the safe lane can cover both headlights
// one lane over. Check once when laying the row, from the previous lane
// nine coin intervals out (about .71 s), so steering never resizes them.
export function coversCar(h, previous, safe, gap) {
  if (h.street !== 'car') return false
  const from = h.s - 9 * gap,
    nose = obstacleS(h, from)
  const eye = roadFrame(from).x + 0.76 * previous * LANE
  const car = roadFrame(nose).x + h.l * LANE
  const guide = roadFrame(h.s - 3 * gap).x + safe * LANE
  return abs(guide - mix(eye, car, (6 * gap + 5) / (nose - from + 5))) < 0.72
}
export function planStreet(sec, row, group) {
  const h = group[0],
    bay = mod(row + 7 * sec.round, 32)
  const u = h.s - sec.start,
    at = u / sec.len
  const open = portPromenade({ ...sec, u })
  const middle = group.find(o => !o.l)
  const side = group.find(o => o.l < 0) || group.find(o => o.l > 0 && !open)
  // The centre tracks stay clear of scaffold posts. A narrow curb
  // site can carry a gantry, a rolling site only carries small tools.
  for (let i = 0; i < group.length; i++) {
    const o = group[i]
    if (!o.type) o.street = mod(row + 3 * i + sec.round, 5) < 2 ? 'bus' : 'car'
    else if (o.type === 1) o.street = 'work'
    else o.street = o === side ? 'scaffold' : 'car'
  }
  if (group.length > 1 && group.every(o => o.street === 'scaffold' || o.street === 'work')) {
    const change = group.find(o => o !== side)
    change.street = bay % 3 ? 'car' : 'bus'
  }
  if (middle && (at < 0.236 || at > 0.737) && bay % 2 === 1) middle.street = 'tram'
  if (bay === 0 && group.length > 1) group[1].street = 'bus'
  if (bay === 1 && middle) middle.street = 'car'
  // Some addresses have a second story after the ordinary rush hour.
  // A stopped crew always has a sidewalk and a genuine target window.
  const streetLevel = at < 0.216 || at > 0.753
  const curb = group.find(o => o.l !== 0)
  if ([4, 31].includes(bay) && streetLevel && side) {
    const target = fireAddress(side, sec)
    if (target) {
      side.street = 'fire'
      side.window = target
    }
  } else if ((bay === 6 || bay === 27) && curb && streetLevel) {
    curb.street = 'stop'
  } else if ([7, 16, 25].includes(bay)) {
    ;(middle || h).street = 'pursuit'
  } else if ([2, 17, 28].includes(bay)) {
    ;(curb || h).street = 'engine'
  }
  for (const o of group) {
    o.type = o.street === 'work' ? 1 : o.street === 'scaffold' ? 2 : 0
    o.bus = o.street === 'bus'
  }
}
// A low-flange track set flush with the street. The conductor and its
// suspension use the same height as the collector on the cars below.
export function tramWay(s, sec, cross) {
  const span = sec.u === 5 || sec.end === 5
  // The last pair ends against the station sill.
  if (sec.end !== 5)
    for (const a of signs) {
      const x = 0.799 * a
      box(x, 0.006, 0, 0.172, 0.016, 10, 0x171e21, 6.29)
      box(x + a * 0.022, 0.014, 0, 0.079, 0.012, 10, 0xb69e82, 6.55)
      box(x - a * 0.056, 0.011, 0, 0.023, 0.011, 10, 0x8d8b80, 6.53)
    }
  const start = stageAt(s - 10),
    end = stageAt(s + 10)
  const last = span || start || end
  if (!span) {
    box(0, 5.68, 0, 0.032, 0.033, 10, graphite, 6.53)
    box(0, 6.079, 0, 0.022, 0.022, 10, 0x525053, 6.53)
    if (cross) rod([0, 5.68, 0], [0, 6.08, 0], 0.017, graphite)
  }
  if (sec.u % 60 !== 5 && !last) return
  const z = start ? 4.98 : end ? -4.98 : sec.end === 5 ? 4.98 : sec.u === 5 ? -4.98 : 0
  for (const a of signs) {
    const x = a * 5.018
    cyl(x, 3.175, z, 0.143, 6.08, graphite, 0.662, 8, 6.29)
    cyl(x, 0.56, z, 0.3, 0.772, ink, 0.697, 10, 6.29)
    cyl(x, 6.084, z, 0.22, 0.109, alloy, 1, 10, 6.53)
    rod([x, 6.085, z], [0, 5.681, z], 0.031, graphite, 1, 6, 6.51)
    rod([x, 6.085, z], [0, 6.079, z], 0.027, graphite, 1, 6, 6.51)
  }
  if (last) rod([0, 5.68, z], [0, 6.08, z], 0.053, graphite, 1, 8)
  if (line.forks.get(sec.start)?.feeder === s) tramFeeder(s)
}
// The flash stays at the live end of the insulator. Fragments drop
// against the sky beyond the right lane and burn out above head height.
function tramFeeder(s) {
  const x = 4.39,
    y = 6.084,
    t = timeAt(D) - timeAt(s) + 0.353
  for (let i = -2; i <= 2; i++)
    at(x + 0.092 * i, y, 0, 0, 0, half, () => {
      cyl(0, 0, 0, 0.226, 0.072, cream, 0.786, 8, 6.19)
    })
  rod([x + 0.23, y, 0], [5.018, 5.489, 0], 0.081, alloy, 1, 6, 6.52)
  if (t <= 0 || t > 0.46) return
  const old = occlusion,
    pass = layer
  layer = 2
  const flash = step(0.193, 0.024, t) * step(0, 0.034, t)
  occlusion = 1 - (1 - old) * flash
  draw(softPuff, x - 0.259, y, 0, 1.611, 1.46, 1.177, 0xc9f4ff, 8.31)
  for (let j = 0; j < 35; j++) {
    const age = t - 0.132 * mod(j * 0.383, 1)
    if (age <= 0 || age > 0.389) continue
    const a = j * 2.4,
      v = 1.62 + 2.193 * cos(j * 3.687)
    const p = u => [x - 0.259 + u * v * sin(a), y - u * (5.72 + 3.91 * sin(j * 1.544) + 4.9 * u), u * v * cos(a)]
    occlusion = 1 - (1 - old) * step(0.389, 0.169, age)
    rod(p(age), p(max(0, age - 0.051)), 0.052, age < 0.116 ? 0xcaedff : 0xff913c, 0.314, 5, 3.94)
  }
  occlusion = old
  layer = pass
}
export function fleetMark(str, x, y, z, size, colour, material = 4.34) {
  // Thin extruded letters anchored to the body panel.
  at(x, y, z, 0, 0, 0, () => text3(str, 0, 0, 0, size, colour, 0, 0, material), 1, 1, 0.082)
}
function tram(o, detail) {
  const paint = [0x117b72, 0x1b4f73, 0x9b372a, 0x397563][o.variant % 4]
  const amber = 0xffb42d,
    L = 10.342,
    steel = 0x18262c,
    lift = o.buck || 0,
    brace = o.startle || 0
  at(0, 0, -5.224, 0, 0, 0, () => {
    for (const z of [-3.08, 3.08]) {
      // The Aura stretches the suspension. Bogies stay on the two rails.
      box(0, 0.354 - lift, z, 1.902, 0.27, 2.55, graphite, 4.13)
      if (lift)
        for (const a of signs) {
          rod([a * 0.816, 0.402 - lift, z], [a * 0.816, 0.578, z], 0.123, alloy, 1, 8, 6.52)
          rod([a * 0.816, 0.402 - lift, z], [a * 0.816, 0.534 - 0.53 * lift, z], 0.191, steel, 1, 8, 4.12)
        }
      for (const a of signs)
        for (const b of signs) {
          at(0.799 * a, 0.324 - lift, z + b * 0.808, 0, 0, half, () => {
            cyl(0, 0, 0, 0.611, 0.158, steel, 1, 16, 4.12)
            cyl(0, -a * 0.089, 0, 0.45, 0.036, alloy, 1, 12, 6.54)
            cyl(0, -a * 0.124, 0, 0.247, 0.089, graphite, 1, 12, 6.52)
          })
        }
    }
    round(0, 0.805, 0, 2.366, 0.778, L, 0.214, paint, 4.04)
    round(0, 1.984, -0.417, 2.383, 1.804, L - 0.974, 0.248, 0xf1dfad, 4.34)
    round(0, 2.047, -0.417, 2.405, 1.304, L - 0.896, 0.193, 0x183641, 3.84)
    round(0, 2.959, 0, 2.403, 0.318, L - 0.186, 0.132, paint, 4.04)
    round(0, 3.12, 0.024, 2.195, 0.217, 9.833, 0.104, 0xe2d5b0, 4.31)
    for (const a of signs) {
      const x = a * 1.206
      box(x, 1.217, 0, 0.057, 0.082, 9.857, amber, 4.03)
      for (let j = -4; j <= 4; j++) box(x, 2.044, j * 1.093, 0.061, 1.345, 0.068, 0xeedda9, 4.31)
      for (const z of [-3.311, 3.311]) {
        round(x, 1.601, z, 0.074, 2.337, 1.237, 0.029, steel, 4.12)
        for (const b of signs) {
          box(a * 1.25, 1.592, z + b * 0.287, 0.026, 2.202, 0.544, paint, 4.03)
          round(a * 1.27, 1.959, z + b * 0.287, 0.025, 1.253, 0.464, 0.012, 0x1b3641, 3.83)
        }
        box(x, 0.439, z, 0.15, 0.087, 1.247, alloy, 6.51)
      }
      const z = 5.131 * a
      for (const b of signs) {
        box(b * 0.883, 2.058, z, 0.096, 1.379, 0.114, 0xffebba, 4.31)
        round(b * 0.759, 0.934, z + 0.054 * a, 0.342, 0.189, 0.102, 0.039, steel, 4.12)
        if (a > 0) lampMist(b * 0.759, 0.94, z + 0.135)
        round(b * 0.759, 0.94, z + 0.112 * a, 0.281, 0.117, 0.039, 0.018, a > 0 ? linen : red, 3.93)
      }
      box(0, 0.617, z + 0.05 * a, 2.173, 0.154, 0.086, steel, 4.12)
      box(0, 0.795, z + 0.059 * a, 1.08, 0.163, 0.057, 0xf5d999, 4.03)
      box(0, 1.264, z + 0.038 * a, 2.036, 0.119, 0.047, amber, 4.14)
      round(0, 2.688, z + 0.014 * a, 1.853, 0.388, 0.111, 0.044, steel, 4.12)
    }
    // A recessed cab leaves room for a seated driver, dash and mirrors.
    round(0, 1.374, 4.648, 2.344, 0.448, 0.972, 0.097, 0xf2e1b5, 4.31)
    round(0, 2.721, 4.654, 2.341, 0.341, 0.963, 0.123, 0xf2e1b5, 4.31)
    for (const a of signs) {
      box(a * 1.102, 2.047, 4.606, 0.103, 1.21, 0.703, 0x183641, 3.84)
      rod([a * 1.091, 2.529, 4.933], [a * 1.282, 2.31, 5.118], 0.047, graphite)
      round(a * 1.282, 2.217, 5.107, 0.129, 0.269, 0.095, 0.041, graphite, 4.13)
      box(a * 0.917, 1.457, 5.157, 0.149, 0.071, 0.028, a < 0 ? 0xffcd57 : 0xcedbe9, 3.93)
    }
    box(0, 1.611, 5.012, 1.953, 0.144, 0.264, graphite, 4.12)
    box(0, 1.607, 5.159, 1.912, 0.097, 0.053, 0x869086, 6.53)
    if (detail) {
      const old = occlusion
      occlusion = 1 - (1 - old) * detail
      fleetMark(o.offRoute ? 'MY BAD' : '14  QUAY', 0, 2.687, 5.212, 0.216, 0xffc35b, 3.93)
      fleetMark(String(402 + o.variant), 0, 0.954, 5.193, 0.104, linen)
      const x = -0.438
      round(x, 1.911, 4.387, 0.482, 0.711, 0.151, 0.056, 0x2d3541, 4.12)
      ball(x, 1.789, 4.602, 0.479, 0.729, 0.384, 0x275589, 3.63)
      at(
        x,
        2.216,
        4.656,
        0,
        0.104 * sin(time * 2.03),
        0,
        () => guestHead(0, 0, beachSkins[o.variant % 4], ink, o.lostCap ? 0 : navy, detail),
        0.831
      )
      for (const b of signs) {
        const v = x + b * 0.197,
          hand = [v + b * 0.077 * brace, 1.73 + 0.545 * brace, 4.941 - 0.116 * brace]
        rod([v, 1.975, 4.625], [hand[0], hand[1] + 0.016, hand[2] - 0.023], 0.107, 0x23446c, 0.883, 7, 3.63)
        ball(...hand, 0.119, 0.114, 0.115, beachSkins[o.variant % 4], 5.41)
        rod([b * 0.67, 1.677, 5.161], [b * 0.28 + x * 0.22, 2.107, 5.167], 0.029, steel, 1, 6, 4.13)
      }
      for (const z of [-3.21, 3.21]) {
        round(0, 3.291, z, 1.481, 0.19, 2.029, 0.088, 0x929c95, 4.33)
        for (let i = -3; i <= 3; i++) box(0, 3.393, z + 0.215 * i, 1.07, 0.022, 0.13, graphite, 4.12)
      }
      occlusion = old
    }
    // Diamond collector. The sliding shoe meets the wire at 5.66 m.
    box(0, 3.31, 0, 1.139, 0.171, 1.609, steel, 4.12)
    for (const a of signs)
      for (const b of signs) {
        const joint = [a * 0.375, 4.472 - 0.49 * lift, (1.031 + 0.31 * lift) * b]
        rod([a * 0.438, 3.363, 0.454 * b], joint, 0.063, graphite, 1, 7, 6.53)
        rod(joint, [a * 0.306, 5.559 - lift, 0], 0.057, graphite, 1, 7, 6.53)
      }
    box(0, 5.586 - lift, 0, 1.39, 0.112, 0.157, steel, 4.14)
    box(0, 5.655 - lift, 0, 1.328, 0.017, 0.128, 0xbc8043, 6.52)
  })
}
export function streetEncounter(o, s) {
  const detail = o.rebound ? 1 : portDetail(s, 62, 33),
    travel = o.s - s
  if (o.street === 'tram') return tram(o, detail)
  if (o.street === 'engine' || o.street === 'fire' || o.street === 'pursuit' || o.street === 'stop')
    return cityResponse(o, s, detail)
  if (o.street === 'work' || o.street === 'scaffold') return streetWorks(o, s, detail)
  traffic(o.color, o.bus, travel, headlamps(o))
}
const worksOrange = 0xee561d,
  worksWhite = 0xffedc2
export function trafficPylon(x, z, scale = 1) {
  at(
    x,
    0.013,
    z,
    0,
    0,
    0,
    () => {
      round(0, 0.04, 0, 0.387, 0.08, 0.387, 0.032, carbon, 4.12)
      const rings = [0.077, 0.263, 0.374, 0.481, 0.555, 0.617]
      for (let j = 0; j < 5; j++) {
        const y = rings[j],
          next = rings[j + 1],
          w = 0.319 - 0.414 * y
        cyl(
          0,
          (y + next) / 2,
          0,
          w,
          next - y,
          j % 2 ? worksWhite : worksOrange,
          (0.319 - 0.414 * next) / w,
          12,
          j % 2 ? 6.23 : 4.03
        )
      }
      cyl(0, 0.62, 0, 0.043, 0.008, graphite, 1, 10)
    },
    scale
  )
}
function worksBoard(y, z, down, width = 2.353) {
  const plate = down ? 0.34 : 0.354
  // Only the facing sheet reflects the headlights. The reverse
  // exposes an unlit ribbed moulding and the two mounting sockets.
  round(0, y, z - 0.002, width, plate, 0.08, 0.028, 0xbb4723, 4.13)
  round(0, y, z + 0.04, width - 0.04, plate - 0.008, 0.004, 0.024, worksWhite, 1.92)
  for (const a of signs) {
    box(0, y + a * 0.109, z - 0.048, width - 0.154, 0.022, 0.015, 0x8f391d, 4.13)
    round(a * 0.824, y, z - 0.045, 0.119, 0.276, 0.012, 0.017, graphite, 6.29)
    for (const b of signs)
      rod([a * 0.824, y + 0.081 * b, z - 0.048], [a * 0.824, y + 0.081 * b, z - 0.064], 0.047, alloy, 1, 6, 6.51)
  }
  // Painted stripes are separate shallow solids on a rigid plank.
  for (let j = -4; j <= 4; j++) {
    if (down && abs(j) < 2) continue
    beam(
      [0.237 * j - 0.068, y - 0.449 * plate, z + 0.048],
      [0.237 * j + 0.068, y + 0.449 * plate, z + 0.048],
      0.011,
      worksOrange,
      cube,
      0.116,
      1.92
    )
  }
  if (down)
    for (const a of signs)
      beam([0, y - 0.104, z + 0.052], [a * 0.27, y + 0.096, z + 0.052], 0.012, ink, cube, 0.084, 4.12)
  for (const a of signs) {
    box(a * (width / 2 - 0.039), y, z, 0.058, plate + 0.016, 0.107, alloy, 6.53)
    rod([a * 0.995, y, z + 0.047], [a * 0.995, y, z + 0.068], 0.045, ink, 1, 7, 4.12)
  }
}
function streetWorks(o, s, detail) {
  const v = o.variant,
    j = o.l
  if (j && detail && !stageAt(s)) {
    modelPart(13)
    streetCrew(o, s, detail)
    modelPart(0)
  }
  if (o.street === 'scaffold') {
    // Only the curb lanes carry scaffolding. A steel cradle and a
    // walkable deck support the load above a clear skating passage.
    const roof = 2.272
    for (const a of signs) {
      const x = 1.267 * a
      for (const z of [0.016, -1.634]) {
        box(x, 0.043, z, 0.24, 0.086, 0.28, carbon, 4.13)
        cyl(x, 1.764, z, 0.092, 3.407, alloy, 1, 8, 6.53)
        cyl(x, 0.644, z, 0.143, 1.143, 0xe2a01f, 1, 8, 4.03)
        for (let k = 0; k < 3; k++) cyl(x, 0.415 + 0.295 * k, z, 0.147, 0.109, ink, 1, 8, 4.13)
        cyl(x, roof, z, 0.16, 0.243, graphite, 1, 8, 4.12)
      }
      rod([x, 0.346, -1.634], [x, 1.967, 0.016], 0.069, alloy, 1, 7, 6.52)
      rod([x, 1.967, -1.634], [x, 0.346, 0.016], 0.069, alloy, 1, 7, 6.52)
      for (let y of [roof, roof + 0.671, roof + 1.121]) rod([x, y, -1.634], [x, y, 0.016], 0.075, graphite, 1, 8, 6.52)
    }
    for (const z of [0.027, -1.634]) {
      box(0, 2.067, z, 2.586, 0.338, 0.205, 0xd69823, 6.18)
      box(0, 1.903, z, 2.553, 0.062, 0.251, graphite, 6.29)
      for (const dy of [0.657, 1.122]) {
        if (z < 0 && v % 2) modelPart(dy < 1 ? 10 : 11)
        rod([-1.27, roof + dy, z], [1.27, roof + dy, z], 0.062, alloy, 1, 8, 6.53)
      }
      modelPart(0)
    }
    for (let i = 0; i < 6; i++) box(0, 2.261, 0.159 - 0.164 - 0.283 * i, 2.676, 0.111, 0.28, 0xaa7446, 3.04)
    modelPart(1)
    worksBoard(2.058, 0.192, true)
    for (const a of signs) {
      modelPart(a < 0 ? 2 : 3)
      box(a * 1.037, 2.291, 0.134, 0.174, 0.1, 0.146, graphite, 6.29)
      const beacon = amberLight(o, a)
      cyl(a * 1.037, 2.394, 0.134, 0.116, 0.132, beacon, 0.89, 10, 3.94)
      lampMist(a * 1.037, 2.394, 0.225, beacon, 1.124)
    }
    if (v % 2 === 0) {
      modelPart(0)
      at(0.141 * j, 2.317, -0.817, 0, half * j + 0.406, 0, () => pedestrian(7 + v, 0.179, null, true, 6), 0.887)
      modelPart(4)
      round(-0.684 * j, 2.483, -0.846, 0.425, 0.332, 0.68, 0.035, 0xcd4723, 4.02)
      modelPart(5)
      box(-0.684 * j, 2.633, -0.846, 0.45, 0.071, 0.692, graphite, 4.13)
    } else {
      for (let b of signs) {
        modelPart(b < 0 ? 4 : 5)
        rod([-1, 2.484, -0.81 + 0.283 * b], [1, 2.484, -0.81 + 0.283 * b], 0.317, graphite, 1, 12, 6.29)
        modelPart(b < 0 ? 6 : 7)
        rod([-1, 2.782, -0.81 + 0.246 * b], [1, 2.782, -0.81 + 0.246 * b], 0.286, 0xc8803c, 1, 12, 6.11)
        modelPart(b < 0 ? 8 : 9)
        box(b * 0.567, 2.951, -0.81, 0.079, 0.047, 0.976, worksOrange)
        box(b * 0.567, 2.626, -0.347, 0.079, 0.636, 0.043, worksOrange)
      }
    }
    return
  }
  const top = 0.066
  // Low trench, cable drums, conduit bundles and fresh concrete forms.
  // All four versions share a reflective edge at the real jump height.
  box(0, 0.031, -0.368, 2.389, 0.062, 1.374, 0x2b2c30, 3.36)
  const job = v % 4
  if (job === 0) {
    for (let a of signs) {
      modelPart(a < 0 ? 11 : 12)
      trafficPylon(a * 0.991, -0.131, 1.058)
    }
    for (let i = -3; i <= 3; i++) {
      modelPart(i + 7)
      const x = i * 0.215
      box(x, 0.261, -0.56, 0.197, 0.411, 0.704, 0x817364, 6.17)
      box(x, 0.527, -0.581, 0.196, 0.093, 0.182, 0x52453b, 6.19)
    }
  } else if (job === 1) {
    for (let a of signs)
      for (let b of signs) box(0.762 * a, 0.118, -0.484 + 0.346 * b, 0.154, 0.106, 0.287, 0xa17346, 3.04)
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 3 - k; i++) {
        modelPart(4 + i + 3 * k)
        const y = 0.288 + k * 0.256,
          z = -0.179 - i * 0.31 - k * 0.155
        rod([-1.115, y, z], [1.115, y, z], 0.292, 0x8f5c35, 1, 14, 6.55)
        for (let a of signs) rod([a * 1.114, y, z], [a * 1.137, y, z], 0.221, carbon, 1, 10)
      }
    for (let a of signs) {
      modelPart(a < 0 ? 9 : 10)
      box(a * 0.583, 0.691, -0.511, 0.128, 0.042, 0.724, 0xfca527, 6.23)
    }
  } else if (job === 2) {
    for (let j = -1; j <= 1; j++)
      at(j * 0.764, top, -0.44, 0, 0, 0, () => {
        modelPart(j + 5)
        cyl(0, 0.329, 0, 0.607, 0.658, worksOrange, 1, 16, 4.03)
        for (const y of [0.211, 0.47]) cyl(0, y, 0, 0.617, 0.132, worksWhite, 1, 16, 6.23)
        modelPart(j + 8)
        cyl(0, 0.668, 0, 0.626, 0.049, graphite, 1, 16, 4.12)
        cyl(0.081, 0.695, 0.182, 0.143, 0.015, alloy, 1, 8, 6.53)
      })
  } else {
    for (const a of signs) {
      const x = 0.961 * a
      modelPart(a < 0 ? 4 : 5)
      trafficPylon(x, -0.455, 1.029)
      modelPart(a < 0 ? 6 : 7)
      box(a * 0.46, 0.263, -0.512, 0.611, 0.395, 0.848, 0xd59125, 4.03)
      modelPart(a < 0 ? 8 : 9)
      box(a * 0.46, 0.493, -0.512, 0.623, 0.089, 0.839, graphite, 4.12)
    }
  }
  for (let a of signs) {
    modelPart(a < 0 ? 2 : 3)
    const x = a * 0.824
    box(x, 0.356, 0.169, 0.083, 0.597, 0.083, graphite, 6.29)
    box(x, 0.114, 0.169, 0.268, 0.098, 0.272, ink, 4.13)
    box(x, 0.733, 0.158, 0.118, 0.166, 0.097, ink, 4.12)
    const beacon = amberLight(o, a)
    ball(x, 0.78, 0.233, 0.117, 0.102, 0.076, beacon, 3.94)
    lampMist(x, 0.78, 0.331, beacon, 1.124)
  }
  modelPart(1)
  worksBoard(0.568, 0.256, false)
}
function amberLight(o, a) {
  return fade(0xb44816, 0xffcb55, step(0.01, 0.659, a * sin(time * 7.4 + o.s)))
}

// Occupy only the sidewalk on the closed side of the roadworks. Keep
// these reservations after the collision row drops out of view.
export function reserveCurbs(sec) {
  const plan = line.forks.get(sec.start)
  if (!plan) return
  plan.closed = hazardList()
    .filter(
      h =>
        h.street &&
        h.l &&
        h.s >= sec.start &&
        h.s < sec.finish &&
        ['work', 'scaffold', 'stop', 'fire'].includes(h.street)
    )
    .map(h => ({ a: h.l, s: h.s, until: h.s + 9, fire: h.window }))
}
export function reservedCurb(s, a, sec) {
  const list = line.forks.get(sec.start)?.closed
  if (list) for (const zone of list) if (a === zone.a && s > zone.s - 5 && s < zone.until + 5) return zone
  return false
}
function streetCrew(o, s, detail) {
  const a = o.l,
    v = o.variant
  const old = occlusion
  occlusion = 1 - (1 - old) * detail
  at(a * (6.537 - LANE), walkTop, -3.51, 0, 0, 0, () => {
    // A protected repair bay and a compressor sit behind the lamps.
    for (const side of signs) {
      trafficPylon(1.08 * a, side * 2.063, 1.04)
      trafficPylon(-0.458 * a, side * 2.195, 0.969)
    }
    for (let z of [-1.43, 1.478]) {
      box(0.985 * a, 0.556, z, 0.098, 1.112, 0.093, ink, 4.12)
      box(0.985 * a, 0.051, z, 0.47, 0.102, 0.356, carbon, 4.13)
    }
    for (let y of [0.617, 0.934]) rod([0.985 * a, y, -1.43], [0.985 * a, y, 1.478], 0.052, worksOrange, 1, 7, 1.92)
    const paint = 0xdca137
    round(0.148 * a, 0.414, -0.712, 1.093, 0.686, 1.264, 0.123, paint, 4.03)
    box(0.149 * a, 0.498, -0.055, 0.768, 0.322, 0.082, ink, 4.12)
    for (let j = -3; j <= 3; j++) box(0.151 * a + 0.095 * j, 0.483, -0.009, 0.05, 0.262, 0.035, graphite, 4.12)
    box(0.148 * a, 0.754, -0.729, 0.872, 0.066, 0.91, graphite, 4.12)
    for (const x of [-0.296, 0.602]) box(x * a, 0.116, -0.712, 0.113, 0.232, 1.117, carbon, 4.13)
    at(
      0.191 * a,
      0,
      0.764,
      0,
      a * 1.177,
      0,
      () => pedestrian(19 + v, 0.205 + 0.176 * sin(2 * time + v), null, true, 14),
      0.962
    )
  })
  occlusion = old
}
