'use strict'
import {
  PI,
  abs,
  at,
  atan2,
  ball,
  beam,
  box,
  clamp,
  cos,
  cube,
  cyl,
  draw,
  fade,
  floor,
  gem,
  geomDetail,
  half,
  max,
  min,
  rnd,
  rod,
  round,
  sin,
  step
} from './render.js'
import { crag, drawLOD, geomLevel, softPuff, trailFir } from './models.js'
import { cableCab, cargoBox, gull, launchHull, sloop } from './worldModels.js'
import { slideClearing, yetiClearing } from './frostline.js'
import { boulder, height, ice, ink, mod, orange, palm, pine, section, signs, skyState } from './route.js'
import { summitMesh } from './terrain.js'
import { stacks } from './shoreline.js'
import { waveY } from './dynamics.js'
import { limestone } from './coast.js'
import { linen } from './strand.js'
import { alloy, graphite, oxide, waterfall } from './crossings.js'
import { liveries } from './traffic.js'
import { stageAt } from './stages.js'
import { harbourHouse } from './frontierScenes.js'
import { wharfWorker } from './estuary.js'
import { crossingStation } from './reefPassages.js'
// Shelters and lift crossings have their own clearings, including on the
// second lap where the valley is longer but the cable spacing is unchanged.
export function lodgeSite({ len }, u) {
  const index = Math.round((u - 205) / 290),
    center = 205 + index * 290
  return center > 0 && center < len - 72 ? { delta: u - center, side: index % 2 ? -1 : 1, index } : null
}
export function alpineBackdrop(s, sec) {
  if (sec.id === 3) return bayShore(s, sec)
  const { u, end } = sec,
    lodge = lodgeSite(sec, u)
  const tram = abs(mod(u - 62 + 48, 96) - 48) < 15
  const valley = step(146, 6, end),
    night = 1 - skyState.day
  box(0, -9, 0, 26, 15.4, 10, 0x83b7d2)
  for (const a of signs) {
    if (slideClearing(sec, s, a, 8)) continue
    const plaza = lodge?.side === a && abs(lodge.delta) < 15
    const clearing = yetiClearing(sec, s, a, 27),
      treeLine = clearing ? 10.9 : 7.76
    const open = step(0.2, 0.79, cos(0.031 * u + a * 1.55))
    const h = 6 + (tram ? 2 : rnd() * 12) * (1 - 0.47 * open)
    if (!tram && !plaza) summitMesh(s, 19 * a, -11, 0, 23, 11.75 + 0.22 * h, 31, true)
    if ((u + (a < 0 ? 0 : 10)) % 30 === 5) {
      summitMesh(s, a * (35 + 3 * cos(u)), -20, 0, 39, 42 + 14 * cos(u * 0.034) + 4 * sin(s), 57, true)
    }
    if (plaza) {
      boulder(a * 16.86, -2.55, 0, 11.43, 5.95, 16, 0xd4e7f5)
      if (!lodge.delta) mountainLodge(a, lodge.index, s)
    } else {
      boulder(a * 13.65, -2.24, 0, 9.5, 7.2 + 0.23 * h, 14, 0xa5bac9)
      for (let i = -1; i <= 1; i++) {
        const xx = treeLine + rnd() * (tram ? 1.9 : 2.64)
        const ht = 3.19 + rnd() * (tram ? 1.94 : 5.41)
        if (i === 0 || rnd() > 0.19 + 0.38 * open) {
          const snow = rnd() > 0.78 * valley,
            id = s * 0.629 + a * 19.33 + i * 7.623
          // A visitor's clearing would push a trunk into the lift tower.
          if (tram && clearing) continue
          trailFir(a * xx, -1.24, i * 3.33, ht + 0.41, snow, 0.76 + 0.088 * cos(id), id, 6.225)
        }
      }
    }
    if (lodge && abs(lodge.delta) <= 32 && u % 20 === 5 && !clearing) {
      pisteFlood(a, night)
    }
  }
}
function pisteFlood(a, night) {
  // Inward, down-trail LED banks. The top stays below the lift footwell.
  const x = 5.94 * a
  cyl(x, 2.05, 0, 0.183, 5.152, graphite, 0.77, 8, 6.29)
  cyl(x, 0.411, 0, 0.347, 1.474, 0xf77724, 0.92, 8, 3.16)
  rod([x, 4.48, 0], [5.02 * a, 4.48, 0], 0.134, graphite)
  rod([x, 3.78, 0], [5.17 * a, 4.48, 0], 0.076, graphite)
  at(5.01 * a, 4.48, 0, 0.766, -1.02 * a, 0, () => {
    box(0, 0, 0, 1.135, 0.69, 0.224, graphite, 6.29)
    for (let j = -1; j <= 1; j++) box(j * 0.342, 0, 0.123, 0.298, 0.536, 0.053, fade(0xb5cacf, 0xffefc9, night), 3.925)
  })
}
// The house stands level, on a cut stone plinth deep enough to reach the
// downhill corner. Eaves shed snow off both sides of the raised gallery.
function mountainLodge(a, index, s) {
  const k = step(67, 28, abs(s - D) / (0.65 + 0.35 * geomDetail))
  const timber = index % 3 === 1 ? 0x604038 : 0x84482f,
    railing = 0x583329,
    snow = 0xecf6ff
  at(a * 10.79, 0.47, 0, 0, -a * 0.64, 0, () => {
    box(0, -1.41, 0, 6.89, 4.43, 6.081, 0x796763, 3.45)
    boulder(0, -0.976, 1.43, 8.568, 3.228, 6.113, snow)
    box(0, 2.41, 0, 6.79, 3.26, 6.02, timber, 3.04)
    box(0, 0.809, 3.689, 6.96, 0.236, 1.52, railing, 3.04)
    box(0, 0.952, 3.69, 7.03, 0.104, 1.54, snow, 2.69)
    for (let i = -1; i <= 1; i++) {
      const x = 2.11 * i
      box(x, 2.366, 3.039, 1.537, 1.759, 0.132, 0x452727, 3.04)
      box(x, 2.366, 3.118, 1.292, 1.537, 0.054, i ? 0xe5873f : 0xffbb6c, 3.92)
      box(x, 2.37, 3.156, 0.076, 1.56, 0.058, railing)
      box(x, 2.62, 3.158, 1.33, 0.071, 0.062, railing)
      box(x, 1.504, 3.25, 1.75, 0.146, 0.42, snow, 2.69)
      if (k) for (let b of signs) box(x + b * 0.865, 2.365, 3.073, 0.216 * k, 1.578, 0.077, 0x437074, 3.04)
    }
    for (const b of signs) {
      for (const j of signs) {
        box(b * 3.41, 2.371, j * 1.39, 0.103, 1.703, 1.33, railing)
        box(b * 3.472, 2.371, j * 1.39, 0.05, 1.5, 1.125, 0xffac53, 3.93)
        box(b * 3.51, 2.371, j * 1.39, 0.049, 1.509, 0.089, railing)
      }
      box(b * 3.27, 1.518, 4.27, 0.206, 4.886, 0.224, railing, 3.04)
      box(b * 2.12, 3.652, 0.23, 0.189, 0.214, 8.47, railing, 3.04)
      beam([b * 3.27, 2.87, 4.271], [b * 1.556, 4.982, 4.271], 0.148, railing, cube, 0.155, 3.04)
      beam([0, 6.391, 0.33], [b * 4, 3.609, 0.33], 8.6, 0x3d2931, cube, 0.292, 3.04)
      beam([0, 6.727, 0.328], [b * 4, 3.945, 0.328], 8.66, snow, cube, 0.409, 2.69)
      box(b * 1.591, 1.352, -3.04, 1.616, 1.63, 0.11, 0x1c3442, 3.84)
    }
    for (let j = 0; j < 9; j++) box(0, 4.126 + j * 0.238, 0, 6.2 - j * 0.677, 0.253, 5.96, timber, 3.04)
    box(0, 4.761, 3.045, 0.981, 0.956, 0.14, 0xf39143, 3.92)
    box(0, 4.761, 3.14, 0.075, 0.998, 0.072, railing)
    box(0, 4.761, 3.14, 1.007, 0.069, 0.084, railing)
    box(1.91, 5.859, -0.63, 0.854, 2.26, 0.86, 0x674f4d, 3.45)
    box(1.91, 7.067, -0.63, 1.034, 0.17, 1.072, ice)
    cyl(1.91, 7.303, -0.63, 0.4, 0.501, graphite, 0.92, 9)
    box(0, 1.838, 4.296, 6.76, 0.153, 0.203, snow, 2.69)
    if (k) {
      for (let i = -6; i <= 6; i++) box(i * 0.48, 1.37, 4.296, 0.103 * k, 0.85, 0.101 * k, railing, 3.04)
      for (let i = -4; i <= 4; i++) {
        const x = i * 0.722,
          y = 6.137 - abs(x) * 0.691
        const icicle = k * (0.168 + 0.44 * abs(cos(3.843 * i + s)))
        cyl(x + 0.21, y + 0.19 - icicle * 0.51, 4.558, 0.034 * k, icicle, snow, 3.9, 5, 2.65)
      }
    }
    const old = occlusion
    for (let j = 0; j < 5; j++) {
      const age = mod(0.35 * time + 0.2 * j + s, 1)
      occlusion = 1 - (1 - old) * 0.238 * step(0, 0.121, age) * (1 - age)
      draw(
        softPuff,
        1.91 - a * (0.33 * age + 2.45 * age * age),
        7.46 + age * 3.7,
        -0.63 + 0.38 * sin(age * 8),
        0.56 + age * 2.51,
        0.681 + age * 1.7,
        0.61 + age * 2.07,
        0xd5dce4,
        8.31
      )
    }
    occlusion = old
  })
}
// Two sagging spans join through horizontal return wheels. The cabins
// move continuously round both ends, with their hangers outboard of the
// central pylons. Reserve the taller Cedar Bowl trees on the side route.
export function gondola(s) {
  if (stageAt(s) || stageAt(s - 16) || stageAt(s + 16) || slideClearing(section(s), s, 0, 19)) return
  const y = height(s) - trackY,
    span = 13.26,
    radius = 1.93,
    arc = PI * radius,
    leg = 2 * span + arc
  const level = x => 10.07 + 0.126 * x + 0.927 * (x / span) ** 2
  function route(d) {
    const rev = d >= leg ? -1 : 1,
      u = d % leg
    const angle = max(0, (u - 2 * span) / radius)
    const x = rev * (min(span, u - span) + radius * sin(angle))
    const z = rev * radius * cos(angle)
    return [x, level(clamp(x, -span, span)), z, angle + (rev < 0 ? PI : 0)]
  }
  at(0, y, D - s, 0, 0.184, 0, () => {
    for (const a of signs) {
      const x = a * span,
        h = level(x)
      box(x, -0.821, 0, 2.076, 5.24, 2.22, 0x778394, 3.25)
      cyl(x, (h + 1.69) * 0.5, 0, 0.745, h - 1.44, 0x3b505b, 0.59, 10, 6.29)
      cyl(x, h - 0.381, 0, 1.76, 0.461, 0x365461, 0.69, 12, 6.29)
      cyl(x, h, 0, radius * 2, 0.174, 0x414d50, 1, 24, 6.29)
      cyl(x, h + 0.137, 0, radius * 2 - 0.075, 0.12, 0xe87523, 1, 24, 3.16)
      cyl(x, h + 0.389, 0, 1.356, 0.41, 0x365461, 0.78, 12, 6.29)
      ball(x, h + 0.69, 0, 0.231, 0.269, 0.231, 0xff5841, 3.92)
      for (const b of signs) rod([x, h - 1.96, b * 0.188], [x, h - 0.19, b * 1.316], 0.144, 0xb8c5ca)
    }
    for (const b of signs) {
      let prev = [-span, level(-span), b * radius]
      for (let j = 1; j <= 12; j++) {
        const u = -span + (j * span) / 6,
          p = [u, level(u), b * radius]
        rod(prev, p, 0.067, ink, 1, 6)
        prev = p
      }
    }
    for (let i = 0; i < 4; i++) {
      const d = mod(time * 2.83 + i * leg * 0.5 + s * 0.461, 2 * leg)
      const [x, h, z, turn] = route(d)
      at(x, h, z, 0, turn, 0.044 * sin(2 * time + s + i), () => {
        cableCab()
        for (let b of signs) box(0, -1.19, b * 0.765, 1.22, 0.049, 0.03, 0xffb467, 3.92)
      })
    }
  })
}
export function alpineAir(pose) {
  if (pose.id !== 2) return
  const sec = section(D)
  const lodge = lodgeSite(sec, sec.u)
  if (lodge && !stageAt(D)) {
    const amt = step(43, 18, abs(lodge.delta)) * (1 - skyState.day)
    skyState.lamps = [0.695 * amt, 20, 4.37]
  }
  const old = occlusion,
    layer0 = layer
  layer = 2
  // Spindrift rises from fixed banks and curls back down. Only a light
  // veil crosses the outer trail, leaving the obstacle line clear.
  const first = sec.start + 31
  for (let s = first + 46 * max(0, Math.ceil((D - first - 12) / 46)); s < D + 68 && s < sec.finish - 22; s += 46) {
    const bank = (s - first) % 92 === 0 ? 1 : -1
    const fog = step(68, 26, s - D) * step(-12, 0, s - D)
    if (yetiClearing(sec, s, bank, 23)) continue
    for (let j = 0; j < 5; j++) {
      const u = mod(time * 0.63 + s * 0.198 + j * 0.21, 1),
        p = sin(PI * u)
      const x = bank * (6.42 - 3.05 * u),
        z = D - s + 2.14 * cos(j * 8.4) + u * 1.25
      occlusion = 1 - 0.22 * p * fog
      draw(
        softPuff,
        x,
        height(s) - trackY + 0.123 + 0.493 * p,
        z,
        2.22 + u * 1.34,
        0.29 + p * 0.686,
        1.51 + u,
        ice,
        8.31
      )
    }
  }
  layer = layer0
  occlusion = old
}

// Keep a continuous stone profile but spend the finest geometry only on
// edges at the waterline. The upper banks are seen mostly in silhouette.
export function bayBank(x, y, z, w, h, d, c) {
  const depth = Math.hypot(x, M[11] + z) / (0.64 + 0.36 * geomDetail)
  drawLOD(crag, geomLevel(depth, 6, 16, 49), x, y, z, w, h, d, c, 3.45)
}
// The snowmelt gorge opens into a series of alternately sheltered coves.
// Reserve a mouth for the returning whale, the headland light and the
// final breach. A moored sloop and its lines always share the same tide.
function bayShore(s, sec) {
  const { u, end } = sec,
    near = step(84, 35, abs(s - D) / (0.65 + 0.35 * geomDetail))
  const berth = Math.round((u - 95) / 160),
    delta = u - 95 - 160 * berth
  const k = step(414, 31, u),
    headland = abs(u - 850) < 29
  const visitor = line.forks.get(sec.start)
  const gap = visitor?.event.length ? abs(s - crossingStation(visitor)) : Infinity
  const crossing = gap < 36
  for (const a of signs) {
    const beacon = a < 0 && headland
    const berthSide = (berth % 2 ? -1 : 1) === a && berth >= 0 && end + delta > 72
    const mooring = berthSide && abs(delta) < 18 && !beacon && (!crossing || a < 0)
    const brook = u === 165 && a === -1,
      tributary = a < 0 && abs(u - 165) < 16
    const inletId = floor(u / 100)
    const sloopBay = u > 317 && end > 71 && u % 100 === (a < 0 ? 45 : 85) && mod(inletId + a, 3) !== 0

    const cleft = 0.5 + 0.5 * sin(0.033 * u + 1.57 * a)
    const recess = (a > 0 && end < 30) || (a > 0 && crossing)
    const x = mooring
      ? 24.21
      : beacon
        ? 23.65
        : recess
          ? 25.6 + (a > 0 ? 8.9 * step(36, 16, gap) : 0)
          : tributary
            ? 20.071
            : sloopBay
              ? 22.041
              : 17.49 + cleft * 3.81
    const h = mooring ? 0.672 : beacon ? 0.71 : tributary ? 7.74 : 1.44 + 1.21 * cleft + k * (2.71 + 7.69 * cleft)
    const base = u < 316 ? 0x68778c : 0xc28758
    bayBank(a * x, -1.66, 0, 16, 3.45 + 2 * h, 17.2, base)
    bayBank(a * x, h - 0.711, 0, 13.8, 2.45, 15.32, 0x3f694e)
    if (!mooring && !beacon && !recess) {
      const tide = a * (x - (tributary ? 4.215 : 6.947))
      bayBank(tide, -1.07, 1.9, 5.11, 3.62 + 1.61 * k, 10.88, base)
      bayBank(tide + 0.74 * a, -0.97, -3.141, 5.67, 3.52 + 0.71 * k, 8.51, base)
      if (!tributary && u < 312) {
        for (let j = -1; j < 2; j++) pine(a * (x + 2.84 * j), h - 0.961, 1.76 * sin(s + j), 3.69 + 4.55 * rnd(), false)
      } else if (u >= 312 && u % 20 === 5) palm(x * a, h - 0.459, -0.71, 5.72 + rnd() * 3, -a)
    }
    if (mooring && !delta && !stageAt(s + 13) && !stageAt(s - 13)) {
      at(10 * a, 0, 0, 0, -a * half, 0, () => harbourLanding(a, s, berth, near))
    }
    if (brook) inlet(s)
    if (sloopBay && !mooring && !beacon && !recess) {
      const x = a * 8.12,
        paint = liveries[mod(inletId * 3 + a, 8)]
      at(
        x,
        waveY(x, s, time),
        0,
        0.043 * sin(s + time * 2),
        a * 0.69,
        0.059 * sin(1.52 * time + x),
        () => sloop(paint),
        0.78
      )
    }
    if (u > 40 && end > 51 && u % 50 === 15 && !mooring && !beacon && !recess && !tributary) {
      const light = a * (8.731 + 1.62 * cleft)
      harbourMarker(light, a)
    }
  }
  // Small clusters step up the cape behind the channel. Leave the opening
  // gorge, the breach and the dive approach free of buildings.
  if (u > 280 && end > 151 && gap > 96 && u % 160 === 5) {
    const i = floor(u / 160)
    at(0, 0, 0, 0, 0, 0, () => harbourBluff(i), i % 2 ? 1 : -1, 1, 1)
  }
  if (u === 845 && end > 80) {
    at(
      -20.423,
      1.413,
      -5,
      0,
      0,
      0,
      () => {
        box(2.943, -0.883, 0, 7.732, 1.749, 9.719, 0x7b7167, 6.06)
        harbourHouse(0, 0, 1, 0xe2c59e, oxide, near, 0)
        harbourDoor(oxide)
      },
      -1,
      1,
      1
    )
    box(-17.141, 1.237, -5, 5.02, 0.351, 2.182, 0x9e7a61, 3.04)
    for (const a of signs) {
      const z = -5 + a * 0.96
      for (let x of [-15.353, -17.719, -19.49]) cyl(x, 0.616, z, 0.141, 3.846, 0x754b3a, 1, 7, 3.04)
      box(-17.37, 2.413, z, 4.31, 0.095, 0.082, linen)
      box(-15.353, 2.45, z, 0.151, 0.124, 0.16, 0xffac5d, 3.92)
    }
  }
  if (u % 240 === 135 && end > 190 && u > 175 && near > 0.01 && !crossing && !headland) {
    const old = occlusion
    occlusion = 1 - (1 - old) * near
    const side = u % 480 === 135 ? -1 : 1
    for (let j = 0; j < 2; j++) {
      const q = 0.57 * time + j * 0.51 + s
      at(
        side * (8.44 + 1.88 * cos(q)),
        6.71 + 0.46 * j + 0.59 * cos(q),
        4.31 * sin(q),
        0,
        atan2(-side * 1.88 * sin(q), 4.31 * cos(q)),
        0.19,
        () => gull(time * 0.89 + j * 0.43, linen),
        0.51 + 0.08 * j
      )
    }
    occlusion = old
  }
}
function harbourBluff(i) {
  const tall = i % 3 === 0
  for (const b of signs) {
    const x = 29.68 + b * (tall ? 1.38 : 0.57),
      y = 5.06 + 1.72 * b + 0.76 * cos(i)
    at(x, y, 5.317 * b, 0, 0, 0, () => {
      // The footing beds into a ledge with its toe below the waterline.
      bayBank(3.241, -y - 0.59, 0, 17.316, 1.732 * y + 1, 18.922, 0x8f725c)
      box(3.154, -0.5 * y - 0.446, 0, 7.92, y + 0.72, 9.49, 0x896f59, 6.06)
      box(3.051, -0.209, 0, 8.209, 0.423, 9.796, limestone, 6.08)
      harbourHouse(0, 0, tall || b < 0 ? 2 : 1, b < 0 ? 0xe6b67c : 0xe3c399, 0x285765, 0, 0)
    })
  }
}
// Starboard and port channel marks. Reflective bands stay readable
// from the water, under each directional navigation strip.
function harbourMarker(x, a) {
  boulder(x + 1.131 * a, -1.1, 0, 5.861, 3.65, 4.42, 0x665f5f)
  const code = a > 0 ? 0xff6136 : 0x39dab1
  cyl(x, 1.597, 0, 0.39, 4.11, graphite, 0.89, 8, 6.29)
  cyl(x, 2.401, 0, 0.411, 0.27, linen, 1, 8, 1.89)
  box(x, 3.152, 0.046, 0.518, 0.891, 0.36, graphite, 6.29)
  for (const j of signs) box(x, 3.152 + 0.207 * j, 0.228, 0.428, 0.304, 0.042, code, 3.93)
  cyl(x, 0.952, 0, 0.41, 0.092, code, 1, 8, 3.92)
}
function harbourDoor(paint) {
  box(-0.249, 1.174, 0, 0.175, 2.466, 1.744, linen, 6.08)
  box(-0.367, 1.11, 0, 0.088, 2.314, 1.415, paint, 3.04)
  box(-0.414, 1.767, 0, 0.065, 0.653, 0.991, 0xffc27a, 3.92)
  box(-0.342, 2.561, 0, 0.734, 0.139, 2.314, paint, 3.04)
}
// A short terraced quay with the northern port's shuttered houses
// finished in the warm earth colours of the bay.
function harbourTerrace(a, n, near) {
  box(0, -0.393, -9.683, 21.87, 3.238, 9.591, 0x918270, 6.06)
  box(0, 1.302, -9.683, 22.02, 0.152, 9.799, limestone, 6.08)
  for (let j = 0; j < 3; j++) box(0, 0.972 + j * 0.08, -3.96 - 0.33 * j, 3.669, 0.176 + j * 0.16, 0.34, limestone, 6.08)
  for (const b of signs) {
    const wall = [0xe2b277, 0xd0885d, 0xf0d5a2, 0xdca178][mod(n + b, 4)]
    const floors = 2 + (b * a < 0 ? n % 2 : -1)
    at(
      b * 5.209,
      1.37,
      -7.263 + 0.313 * b,
      0,
      half,
      0,
      () => {
        const trim = b < 0 ? 0x28706a : 0x394c5f
        harbourHouse(0, 0, floors, wall, trim, near, near)
        harbourDoor(trim)
      },
      1,
      1,
      a
    )
    for (let j = 0; j < 3; j++) {
      const x = b * (3.11 + j * 3.51)
      cyl(x, 0.244, -4.78, 0.401, 3.068, 0x73503c, 0.871, 8, 3.04)
      cyl(x, 1.821, -4.78, 0.392, 0.127, linen, 1, 8, 3.16)
    }
    box(b * 6.618, 1.74, -4.78, 7.11, 0.095, 0.126, 0x77583f, 3.04)
  }
}
// Dry storage. Both hulls sit on padded bunks under a shallow metal roof.
function harbourSlip(roof) {
  for (const b of signs) {
    for (const z of [-3.42, -8.063]) {
      const top = 3.951 + 0.097 * (z + 5.713)
      box(2.413 * b, (top + 0.89) * 0.5, z, 0.228, top - 0.89, 0.228, 0x654736, 3.04)
      if (b < 0) box(0, top - 0.157, z, 5.099, 0.207, 0.254, 0x654736, 3.04)
    }
    for (const z of [-4.847, -6.721]) box(1.246 * b, 1.039, z, 1.891, 0.273, 0.314, graphite)
    at(1.246 * b, 1.568, -5.883, half, 0, 0, () => {
      draw(launchHull, 0, 0, 0, 0.843, 0.888, 0.84, b < 0 ? 0xbd4b2f : 0x327478, 3.16)
      draw(launchHull, 0, 0, -0.138, 0.856, 0.89, 0.679, linen, 3.16)
      draw(launchHull, 0, 0, -0.259, 0.767, 0.817, 0.51, 0x2c4554, 3.62)
    })
    round(1.246 * b, 2.221, -6.243, 1.296, 0.521, 1.283, 0.127, linen, 3.16)
    round(1.246 * b, 2.401, -6.197, 1.351, 0.291, 1.311, 0.087, 0x263e51, 3.86)
    box(1.254 * b, 3.956, -3.303, 1.14, 0.086, 0.096, 0xffc57e, 3.92)
  }
  at(0, 3.951, -5.713, -0.097, 0, 0, () => box(0, 0, 0, 5.858, 0.212, 5.887, roof, 3.16))
}
function harbourLanding(a, s, n, near) {
  const roof = [0x25676b, 0xa65436, 0x295274][n % 3]
  const deck = 0x94654f,
    post = 0x5a392e,
    style = (n + floor(n / 4)) % 4
  // Each wharf reaches land behind the shed. Driven piles on the two
  // outer edges continue beneath the water even at maximum trough.
  box(0, -1.05, -7.421, 6.139, 3.51, 4.232, 0x796763, 3.45)
  box(0, 0.617, -4.34, 5.61, 0.36, 9.072, post, 3.04)
  box(0, 0.839, -4.34, 5.82, 0.13, 9.124, deck, 3.03)
  for (let b of signs) {
    for (let j = 0; j < (style === 2 ? 2 : 3); j++) {
      const x = b * 2.586,
        z = -j * 3.031
      const hidden = j === 2 && style === 0
      cyl(x, hidden ? -0.465 : 0.014, z, 0.276, hidden ? 2.397 : 3.121, post, 0.89, 8, 3.04)
      if (!hidden) cyl(x, 1.411, z, 0.311, 0.063, alloy, 1, 8, 6.51)
      if (j < 2) rod([x, -0.31, z], [x, 0.609, z - 2.54], 0.153, post, 1, 6, 3.04)
    }
    box(b * 1.579, 0.604, 0.234, 1.13, 0.205, 0.109, 0x39333b, 3.16)
    cyl(b * 2.26, 0.474, 0.323, 0.259, 0.628, 0xc35830, 0.91, 8, 3.16)
    box(b * 2.621, 0.978, -1.602, 0.122, 0.194, 2.956, deck, 3.04)
    cyl(b * 2.586, 1.281, 0, 0.282, 0.092, 0xffb669, 1, 8, 3.93)
  }
  if (style === 2) harbourTerrace(a, n, near)
  else if (style === 3) harbourSlip(roof)
  else if (style === 1) {
    // A working winch keeps the net inside the piling line.
    cyl(-0.86, 2.66, -4.693, 0.56, 3.761, roof, 0.79, 10, 3.16)
    rod([-0.86, 3.793, -4.693], [-0.86, 5.812, -1.41], 0.319, orange, 0.732, 8, 3.16)
    rod([-0.86, 2.49, -4.693], [-0.86, 5.064, -2.61], 0.156, alloy)
    box(-0.86, 5.714, -1.51, 0.44, 0.342, 0.516, ink)
    box(-0.86, 5.777, -1.252, 0.378, 0.105, 0.047, 0xff845a, 3.93)
    box(-0.86, 3.531, -4.261, 0.42, 0.269, 0.332, 0xffbf7b, 3.93)
    const h = 2.593 + 0.41 * sin(time * 0.86 + s)
    rod([-0.86, 5.71, -1.51], [-0.86, h, -1.51], 0.039, ink)
    for (let b of signs) rod([-0.86, h, -1.51], [-0.86 + 0.55 * b, h - 0.49, -1.51], 0.039, linen)
    at(-0.86, h - 1.187, -1.51, 0, 0.047 * cos(time * 0.89 + s), 0, cargoBox, 0.58)
    for (let j = 0; j < 3; j++) cyl(1.27, 1.387, -2.63 - 1.17 * j, 0.79, 0.973, j % 2 ? roof : oxide, 1, 10, 3.16)
  } else {
    box(0, 2.37, -5.59, 5.42, 2.94, 4.81, 0x74554b, 3.04)
    box(0, 2.03, -3.133, 2.63, 2.241, 0.132, roof, 3.16)
    for (let b of signs) {
      box(b * 1.351, 2.047, -3.019, 0.15, 2.31, 0.152, linen)
      box(b * 2.035, 2.72, -3.047, 0.839, 0.946, 0.193, 0xb67348, 3.92)
      box(b * 2.051, 2.72, -2.934, 0.052, 0.986, 0.04, graphite)
      box(b * 2.742, 2.697, -5.69, 0.107, 0.84, 3.11, 0xef9954, 3.93)
      for (let j = -1; j <= 1; j++) box(b * 2.798, 2.697, -5.69 + j * 0.864, 0.032, 0.848, 0.059, post)
      beam([0, 4.94, -5.515], [b * 3.12, 3.873, -5.515], 5.853, roof, cube, 0.22, 3.16)
      beam([0, 4.838, -2.578], [b * 3.104, 3.77, -2.578], 0.117, linen, cube, 0.155)
    }
    for (let j = 0; j < 5; j++) box(0, 3.916 + j * 0.193, -5.59, 5.57 - 1.12 * j, 0.21, 4.741, deck, 3.04)
    if (near) {
      for (let j = -2; j <= 2; j++) box(j * 0.456, 2.119, -3.027, 0.038 * near, 1.92, 0.085 * near, graphite)
      for (let b of signs)
        for (let j = 0; j < 5; j++) {
          const x = b * (0.31 + j * 0.603)
          box(x, 4.943 - abs(x) * 0.34, -5.531, 0.046 * near, 0.29 * near, 5.822, roof, 3.16)
        }
    }
    box(0, 3.246, -2.997, 2.862, 0.17, 0.189, linen)
    box(0, 3.54, -2.969, 1.41, 0.105, 0.37, 0xffb363, 3.92)
  }
  at(1.433, 0.908, -1.057, 0, half + 0.213 * a, 0, () => wharfWorker(0, 0, 0, n))
  // Apply the same heave, pitch and roll to the tie points as to the
  // sloop. The other end of each line remains on its own bollard.
  const y = waveY(a * 8.158, s, time),
    pitch = 0.035 * sin(time * 1.37 + s),
    roll = 0.031 * sin(2.41 * time + s)
  const scale = 0.874
  at(0, y, 1.842, pitch, 0, roll, () => sloop(liveries[(3 * n + 1) % 8], true), scale)
  for (let b of signs) {
    const x = b * 1.59 * scale,
      h = 0.57 * scale
    const p = [
      x * cos(roll) - h * cos(pitch) * sin(roll),
      y + x * sin(roll) + h * cos(pitch) * cos(roll),
      1.842 + h * sin(pitch)
    ]
    const q = [2.586 * b, 1.342, 0],
      m = [1.936 * b, y * 0.5 + 0.701, 0.923]
    rod(p, m, 0.038, 0xdec89e, 1, 5)
    rod(m, q, 0.038, 0xdec89e, 1, 5)
  }
}
function inlet(s) {
  const old = occlusion
  draw(stacks[2].stack[1], -16.781, -1, 0, 10.473, 9.125, 9.709, 0x77786c, 2.46)
  boulder(-15.63, 7.471, 0, 8.068, 1.79, 8.619, 0x717868)
  box(-13.489, 8.136, 0, 5.82, 0.188, 5.414, 0x8fd4e1, 5.71)
  draw(waterfall, -10.132, -0.127, 0, -0.978, 0.662, 0.742, 0x73becb, 5.71)
  for (let j = 0; j < 9; j++) {
    const u = mod(0.833 * time + j * 0.298, 1),
      z = sin(2.71 * j) * 2.478
    const x = -10.124 + u * 1.461
    const water = waveY(x, s - z, time)
    occlusion = old
    draw(softPuff, x, water + 0.062, z, 0.884, 0.131, 0.937, 0xc4e6eb, 1.805)
    draw(gem, x + 0.31, water + 0.54 * sin(u * PI), z + 0.311, 0.061, 0.103, 0.068, 0xe4f2ff, 1.805)
    occlusion = 1 - (1 - old) * sin(PI * u) * 0.54
    draw(softPuff, x, 0.29 + u * 0.527, z, 1.81 + u, 0.813 + u, 1.87 + u, 0xbee0ef, 8.31)
  }
  occlusion = old
}
