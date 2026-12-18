'use strict'
import { abs, at, ball, box, cos, cyl, draw, floor, geomDetail, half, mesh, rod, round, sin, step } from './render.js'
import { LANE, boat, cream, height, ink, lanes, mod, orange, signs, timeAt } from './route.js'
import { stacks } from './shoreline.js'
import { ballastChips, ballastTones, bayArch, carbon, cement, limestone, spire, vermilion, viaduct } from './coast.js'
import { alloy, girder, graphite, oxide } from './crossings.js'
import { stageAt } from './stages.js'
import { fittings, onlooker } from './frontierScenes.js'
// Repeated window bays, slats and railings on the built coast.
export const spireGlazing = fittings(
  signs.flatMap(a =>
    [-1, 0, 1].flatMap(j => [
      [a * 0.499, 0, j * 0.186, 0.008, 0.961, 0.092],
      [j * 0.186, 0, a * 0.499, 0.092, 0.961, 0.008]
    ])
  )
)
export const depotSlats = fittings(Array.from({ length: 9 }, (_, i) => [0, 0, (i - 4) * 1.97, 0.071, 19.36, 0.046]))
export const resortRails = fittings(Array.from({ length: 11 }, (_, j) => [0, 0, 1.874 * (j - 5), 0.076, 0.893, 0.076]))
export const resortMullions = fittings(Array.from({ length: 9 }, (_, j) => [0, 0, 2.01 * (j - 4), 0.282, 2.819, 0.164]))
// A ten-metre bay of the permanent way. Reuse the same hardware on
// every tile. The two tie colours, clips and bolts are separate batches.
export const railFence = fittings(
  Array.from({ length: 5 }, (_, i) => [0, 0.688, 2 * i - 4, 0.114, 1.146, 0.115]).concat(
    [0.68, 0.899, 1.22].map(y => [0, y, 0, 0.137, y > 1 ? 0.111 : 0.049, 10])
  )
)
export const railCaps = fittings(Array.from({ length: 5 }, (_, i) => [0, 0.269, 2 * i - 4, 0.206, 0.25, 0.225]))
const railBed = (() => {
  const ties = [[], []],
    seats = [],
    studs = [],
    slabs = [[], []],
    anchors = []
  const rail = [[], [], [], []]
  for (const lane of lanes) {
    const x = lane * LANE
    if (lane <= 0)
      for (let j = -2; j <= 2; j++) {
        slabs[+(mod(j + lane, 3) === 0)].push([x, 0.055, j * 2, 1.35, 0.143, 1.984])
        for (const a of signs) anchors.push([x + a * 0.48, 0.0075, j * 2 + 0.791, 0.096, 0.015, 0.143])
      }
    for (let j = 0; j < 12; j++) {
      const z = ((j - 5.5) * 10) / 12
      ties[+(mod(j + lane, 3) === 0)].push([x, 0.031, z, 2.41, 0.126, 0.285])
      for (const a of signs) {
        const cx = x + a * 0.799
        seats.push([cx, 0.017, z, 0.297, 0.074, 0.219])
        for (const b of signs) studs.push([cx + 0.111 * b, 0.061, z, 0.046, 0.046, 0.053])
      }
    }
    for (const a of signs) {
      const u = x + a * 0.799
      rail[0].push([u, 0.18, 0, 0.083, 0.154, 10])
      rail[1].push([u, 0.152, 0, 0.174, 0.031, 10])
      rail[2].push([u, 0.244, 0, 0.132, 0.061, 10])
      rail[3].push([u, 0.281, 0, 0.073, 0.015, 10])
    }
  }
  return {
    ties: ties.map(fittings),
    seats: fittings(seats),
    studs: fittings(studs),
    slabs: slabs.map(fittings),
    anchors: fittings(anchors),
    rail: rail.map(fittings)
  }
})()
// Three sleepers per gravel insert. Use a private seed so neither the
// choice of detail level nor the order of draws can disturb the stones.
function gravelInsert(slab, kind) {
  const out = []
  let key = 49051 + kind * 1657
  const random = () => ((key = (Math.imul(key, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < 50; k++) {
      const x = -4.96 + 0.2 * k + 0.134 * random(),
        offset = abs(x - LANE * Math.round(x / LANE))
      if (abs(offset - 0.799) < 0.172 || (slab && x < 0.78 && offset < 0.77)) continue
      const z = ((j - 1) * 10) / 12 - 0.55 + 0.263 * random()
      const w = 0.072 + 0.065 * random(),
        h = 0.04 + 0.035 * random(),
        d = 0.069 + 0.055 * random()
      const chip = ballastChips[floor(random() * 3)]
      for (let i = 0; i < chip.length; i += 6)
        out.push(
          x + chip[i] * w,
          chip[i + 1] * h,
          z + chip[i + 2] * d,
          chip[i + 3] / w,
          chip[i + 4] / h,
          chip[i + 5] / d
        )
    }
  return mesh(out)
}
const railwayGravel = [false, true].map(b => [0, 1, 2].map(i => gravelInsert(b, i)))
export function railFittings(s, sec) {
  const slab = sec.u % 120 < 80 && sec.end > 30
  const near = step(36, 13, abs(s - D))
  const drawBay = (shape, c, g) => draw(shape, 0, 0, 0, 1, 1, 1, c, g)
  const kit = railBed
  drawBay(kit.ties[0], 0x968778, 6.06)
  drawBay(kit.ties[1], 0x7a6d63, 6.06)
  if (slab) {
    drawBay(kit.slabs[0], 0xb5a696, 6.06)
    drawBay(kit.slabs[1], 0xc2b5a2, 6.06)
    if (near) draw(kit.anchors, 0, 0.125, 0, 1, near, 1, carbon, 6.29)
  }
  if (near) {
    const size = near * step(0.13, 0.38, geomDetail)
    draw(kit.seats, 0, 0.094, 0, 1, near, 1, 0x3c3d39, 6.29)
    if (size) draw(kit.studs, 0, 0.094, 0, 1, size, 1, graphite, 6.5)
    const variant = floor(s / 10)
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * 2.5,
        fade = step(21, 9, abs(s - D - z)) * size
      if (!fade) continue
      const part = railwayGravel[+slab][(variant + i) % 3]
      draw(part, 0, -0.017 + 0.051 * fade, z, 1, fade, 1, ballastTones[(variant + 3 * i) % 5], 3.38)
    }
  }
  drawBay(kit.rail[0], 0x634731, 6.29)
  drawBay(kit.rail[1], 0x573d28, 6.29)
  drawBay(kit.rail[2], 0x8b674d, 6.58)
  drawBay(kit.rail[3], 0xb09b84, 6.58)
  if (stageAt(s)) lowStation(s, sec)
}

// The causeway is fixed to one survey station, independent of whether
// the event is running. Its end bays are open tunnels for the express.
export const expressSleepers = fittings(
  Array.from({ length: 76 }, (_, j) => [1.08 * (j - 37.5), 7.641, 0, 0.253, 0.137, 2.386])
)
export const expressBrace = fittings(
  Array.from({ length: 10 }, (_, j) => [1.366 * (j - 4.5), 6.801, 0, 0.149, 1.02, 0.177, (j % 2 ? 1 : -1) * 1.376])
)
const expressWindows = fittings(
  [-2.48, -1.554, -0.522, 0.522, 1.554, 2.48].map(x => [x, 2.057, 1.244, 0.783, 0.989, 0.061])
)
const expressVents = fittings(Array.from({ length: 12 }, (_, i) => [(i - 5.5) * 0.317, 3.162, 0, 0.153, 0.063, 1.38]))
function expressMouth(x, length) {
  box(x, 1.378, 0, length, 11.782, 6.71, 0x988d7d, 6.1)
  at(x, 0, 0, 0, half, 0, () => {
    draw(viaduct, 0, 10.144, 0, 2.087, 1.934, length, limestone, 6.1)
    for (const a of signs) {
      box(a * 2.699, 8.671, 0, 1.224, 3.075, length, cement, 6.1)
      box(a * 2.699, 11.411, 0, 1.224, 2.498, length, limestone, 6.1)
      box(a * 2.14, 10.54, 0, 0.125, 0.162, length, 0xffc989, 3.92)
    }
  })
  box(x, 12.898, 0, length + 0.16, 0.544, 6.919, 0x71665c, 6.1)
  for (let j = 0; j < 5; j++) {
    const u = x + (length * (j - 2)) / 5
    box(u, 3.082, 3.387, length * 0.167, 3.423, 0.157, 0x243d45, 6.33)
    for (let i = 0; i < 3; i++) box(u, 2.407 + 0.711 * i, 3.534, length * 0.167, 0.177, 0.24, 0x967054, 6.18)
    box(u + length * 0.086, 5.612, 3.411, 0.401, 13.871, 0.489, cement, 6.1)
    box(u + length * 0.086, 11.831, 3.731, 0.144, 2.194, 0.176, oxide, 6.18)
  }
  box(x, 0.979, 3.47, length, 0.41, 0.72, cement, 6.1)
  box(x, 6.841, 3.47, length, 0.539, 0.734, limestone, 6.1)
  const inner = x - Math.sign(x) * length * 0.5
  for (const a of signs) {
    box(inner, 0.947, 2.68 * a, 0.554, 12.28, 1.24, oxide, 6.18)
    box(inner, 9.971, 2.693 * a, 0.331, 5.922, 0.578, oxide, 6.18)
    box(inner, 7.368, a * 2.687, 0.638, 0.623, 1.318, limestone, 6.1)
  }
}
export function expressBridge() {
  box(0, 7.359, 0, 82, 0.431, 4.04, 0x494e51, 6.29)
  draw(expressSleepers, 0, 0, 0, 1, 1, 1, 0x644c3a, 3.04)
  // Steel heads top out at 7.827. The girder webs stay below the sill
  // of the moving train, leaving the windows visible from the lower line.
  for (const a of signs) {
    box(0, 7.756, 0.799 * a, 82, 0.142, 0.136, alloy, 6.58)
    box(0, 7.533, 1.961 * a, 81.9, 0.36, 0.201, cement, 6.1)
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 14.557
      draw(expressBrace, x, 0, 1.662 * a, 1, 1, 1, oxide, 6.18)
      box(x, 6.282, 1.659 * a, 14.56, 0.197, 0.337, oxide, 6.18)
      box(x, 7.158, 1.659 * a, 14.56, 0.183, 0.337, oxide, 6.18)
    }
  }
  for (let i = -1; i <= 1; i++) {
    const x = (i + 0.5) * 14.557
    box(x, 0.426, 0, 1.748, 11.461, 3.67, 0x9c9488, 6.1)
    box(x, -1.446, 0, 2.51, 3.976, 4.106, 0x6d655c, 6.1)
    box(x, 5.921, 0, 2.901, 0.579, 4.074, limestone, 6.1)
    box(x, 3.583, 1.869, 0.538, 4.338, 0.187, oxide, 6.18)
    for (let a of signs) {
      girder([x + 0.338 * a, 4.218, 0], [x + 2.47 * a, 6.251, 0], 0.432, 2.201, cement, 6.1)
      box(x, 6.695, a * 1.658, 0.503, 0.93, 0.672, graphite, 6.29)
    }
  }
  for (let i = -3; i <= 3; i++) {
    box(i * 1.967, 7.021, 0, 0.242, 0.318, 3.821, graphite, 6.29)
    if (i % 2 === 0) box(i * 1.967, 6.823, 0, 0.185, 0.093, 1.782, 0xfad6a1, 3.93)
  }
  expressMouth(-27, 28)
  expressMouth(31.48, 19.04)
  // Paired ventilation towers share a masonry plinth above the portal.
  for (const a of signs) {
    const x = 30 + a * 3.23
    box(x, 17.31, 0, 4.76, 8.551, 5.116, 0xb79a77, 6.1)
    box(x, 20.855, 0, 5.042, 0.591, 5.583, limestone, 6.1)
    for (let j = 0; j < 4; j++) box(x, 19.381 - 0.49 * j, 2.576, 3.62, 0.236, 0.092, carbon, 6.29)
    cyl(x, 22.361, 0, 2.573, 2.867, oxide, 0.891, 16, 6.18)
    cyl(x, 23.757, 0, 2.689, 0.31, graphite, 1, 16, 6.29)
  }
}
export function expressCar(x, lead, last, near) {
  at(x, 7.827, 0, 0, 0, 0, () => {
    round(0, 1.784, 0, 8.904, 2.594, 2.466, 0.41, lead ? 0xc56a30 : 0xc5b59f, 6.51)
    round(0, 1.941, 0, 8.892, 1.527, 2.495, 0.254, 0x243136, 6.33)
    draw(expressWindows, 0, 0, 0, 1, 1, 1, 0xffce82, 3.92)
    draw(expressVents, 0, 0, 0, 1, 1, 1, graphite, 6.29)
    round(0, 0.869, 1.231, 8.682, 0.391, 0.092, 0.086, oxide, 6.18)
    box(0, 0.496, 0, 7.779, 0.503, 1.759, 0x202326, 6.29)
    if (!last) box(-4.564, 1.478, 0, 0.32, 2.43, 2.117, carbon, 6.29)
    for (const a of signs) {
      box(3.427 * a, 1.638, 1.25, 0.947, 2.202, 0.063, lead ? 0x854625 : 0x92846f, 6.51)
      box(3.427 * a, 2.081, 1.283, 0.711, 0.871, 0.054, 0x203840, 6.33)
      box(3.427 * a, 1.593, 1.322, 0.049, 2.16, 0.027, graphite, 6.29)
      if (lead || last) {
        const end = lead ? 1 : -1
        box(end * 4.409, 1.956, 0.516 * a, 0.123, 1.212, 0.99, 0x253133, 6.33)
        box(end * 4.493, 1.061, 0.787 * a, 0.097, 0.196, 0.388, lead ? 0xffedc2 : 0xfa4427, 3.93)
      }
      for (const b of signs) {
        const x = a * 2.763 + b * 0.519
        rod([x, 0.302, -0.913], [x, 0.302, 0.913], 0.604, 0x262a2f, 1, 10, 6.29)
        if (near) rod([x, 0.302, 0.913], [x, 0.302, 0.946], 0.262, alloy, 1, 9, 6.51)
      }
    }
  })
}
export function passingExpress(pivot) {
  const delta = timeAt(D) - timeAt(pivot.s),
    z = D - pivot.s
  if (z < -156 || z > 12) return
  const head = 31.45 + 17.4 * delta
  if (head < -31 || head > 65) return
  occlusion = step(110, 156, -z)
  at(
    0,
    height(pivot.s) - trackY - 0.618,
    z,
    0,
    0,
    0,
    () => {
      for (let i = 0; i < 4; i++) {
        const x = head - 4.51 - i * 9.129
        if (x < -31 || x > 21) continue
        expressCar(x, i === 0, i === 3, z > -49)
      }
    },
    -1,
    1,
    1
  )
}

// Recessed cabinets, duct runs and tiled station walls. Preserve a solid
// foundation beneath every descending tile of the optional lower line.
export const stationTiles = fittings(
  Array.from({ length: 12 }, (_, j) => [0, 2.831, (j - 5.5) * 0.811, 0.062, 2.684, 0.753])
)
const ductBars = fittings(Array.from({ length: 6 }, (_, j) => [0, 1.704 + 0.193 * j, 0, 0.111, 0.078, 3.453]))
const depotDoor = fittings(Array.from({ length: 14 }, (_, j) => [0, 0.31 + 0.22 * j, 0, 0.128, 0.2, 4.182]))
function lowStation(s, sec) {
  box(0, -5.87, 0, 12.964, 10.962, 10, cement, 6.1)
  const i = floor(sec.u / 10)
  for (const side of signs) {
    const wall = side * 6.231
    draw(stationTiles, wall, 0, 0, 1, 1, 1, i % 3 ? 0xa99172 : 0xb7aca1, 6.1)
    box(wall, 4.398, 0, 0.123, 0.311, 10, 0x416c6c, 6.18)
    box(wall, 0.953, 0, 0.243, 0.581, 10, 0x763c2a, 6.18)
    if (i % 3 === 1) {
      box(side * 6.177, 2.483, 0, 0.156, 2.421, 4.016, graphite, 6.29)
      draw(ductBars, side * 6.072, 0.176, 0, 1, 1, 1, alloy, 6.52)
    } else {
      box(side * 6.156, 2.49, 0, 0.161, 2.621, 6.891, 0x173339, 6.33)
      for (let j = -2; j <= 2; j++) box(side * 6.071, 2.535, j * 1.22, 0.116, 2.661, 0.11, cement, 6.1)
      box(side * 6.023, 3.792, 0, 0.244, 0.092, 6.875, 0xffd99a, 3.92)
    }
    for (let j = 0; j < 2; j++) box(side * 5.963, 5.359 + j * 0.19, 0, 0.154, 0.139, 10, j ? alloy : oxide, 6.29)
  }
}
export function waysideSignal(side, index) {
  const x = 5.178 * side
  box(x, 0.384, 0, 0.417, 0.453, 0.354, 0x7f7768, 6.1)
  cyl(x, 1.684, 0, 0.123, 2.46, graphite, 0.799, 8, 6.29)
  round(x, 2.963, 0, 0.548, 1.244, 0.211, 0.137, 0x222829, 6.29)
  const proceed = index % 3 !== 1
  for (let j = -1; j <= 1; j++) {
    const on = proceed ? j < 0 : j === 0
    box(x, 3.112 + 0.349 * j, 0.179, 0.382, 0.041, 0.273, graphite, 6.29)
    ball(
      x,
      2.941 + 0.349 * j,
      0.119,
      0.236,
      0.236,
      0.083,
      on ? (proceed ? 0x6ce6bc : 0xffb746) : 0x523932,
      on ? 3.93 : 6.33
    )
  }
  box(x, 2.038, 0, 0.438, 0.363, 0.121, cream, 6.1)
  box(x, 2.052, 0.069, 0.234, 0.112, 0.049, ink, 6.29)
}
export function railwayDepot(i) {
  const door = i % 3 === 0
  box(-8.051, -0.254, -4.99, 3.841, 0.789, 19.937, 0x8a7c6d, 6.1)
  at(-9.466, 0, -5.621, 0, 0, 0, () => {
    if (door) {
      box(0, 1.799, 0, 0.196, 3.541, 4.743, graphite, 6.29)
      draw(depotDoor, 0.131, 0, 0, 1, 1, 1, 0x667375, 6.29)
      box(0.479, 3.718, 0, 1.452, 0.217, 5.311, alloy, 6.29)
      box(0.941, 3.536, 0, 0.116, 0.148, 4.376, 0xffd4a6, 3.92)
      box(1.969, 0.718, 1.016, 1.039, 1.159, 1.017, 0x725132, 3.04)
      for (const a of signs) box(2.506, 0.716, 1.018 + a * 0.332, 0.038, 1.178, 0.077, 0x322829, 6.29)
    } else {
      box(0.075, 2.249, 0, 0.193, 2.263, 6.878, 0x19383d, 6.33)
      for (let j = -2; j <= 2; j++) box(0.198, 2.248, j * 1.243, 0.124, 2.472, 0.129, limestone, 6.1)
      box(0.343, 1.048, 0, 0.682, 0.248, 7.053, cement, 6.1)
      box(0.317, 3.523, 0, 0.65, 0.239, 7.193, cement, 6.1)
      box(0.24, 2.556, 0, 0.099, 0.109, 6.836, limestone, 6.1)
    }
    for (const a of signs) {
      box(0.119, 4.341, a * 4.79, 0.537, 8.463, 0.434, 0x6b3826, 6.18)
      box(0.427, 3.434, a * 4.791, 0.234, 6.532, 0.352, alloy, 6.29)
    }
  })
}
export function endGallery() {
  // The upper path turns into the hillside at its far end.
  box(-4.792, 5.531, -28.338, 8.598, 0.715, 3.011, limestone, 6.1)
  box(-4.791, 6.054, -29.771, 8.661, 0.431, 0.193, cement, 6.1)
  box(-4.791, 6.756, -29.771, 8.719, 0.084, 0.093, graphite, 6.29)
  for (let j = 0; j < 7; j++) box(-0.53 - 1.395 * j, 6.448, -29.771, 0.084, 0.634, 0.097, graphite, 6.29)
  box(-0.543, 6.14, -28.338, 0.17, 0.571, 3.013, cement, 6.1)
  box(-0.543, 6.756, -28.338, 0.098, 0.089, 3.014, graphite, 6.29)
  box(-0.543, 6.528, -28.339, 0.082, 0.492, 0.084, graphite, 6.29)
  girder([-6.317, 3.98, -28.348], [-4.939, 5.316, -28.348], 0.362, 0.642, cement, 6.1)
}
export function stationBridge(u) {
  at(0, 0, 0, 0, 0.21, 0, () => {
    bayArch(7.38, 7.48, 1.33, 5.54, 1.01)
    at(16.778, 0, 0, 0, 0, 0, () => bayArch(7.38, 7.48, 1.33, 5.53, 1.006))
    for (let a of signs) {
      const x = a * 8.396
      box(x, 2.1, 2.872, 1.48, 8.5, 0.35, vermilion, 6.2)
      for (let k = 0; k < 3; k++) box(x + k * 0.217 - 0.211, 7.28, 2.895, 0.11, 3.72, 0.238, alloy, 6.5)
      box(8.727, 12.889, 2.53 * a, 34.211, 0.114, 0.113, carbon, 6.29)
      box(8.727, 12.26, 2.543 * a, 34.14, 0.103, 0.085, alloy, 6.29)
    }
    for (let j = 0; j < 11; j++) {
      const q = -6.96 + 3.097 * j
      box(q, 10.87, 2.78, 1.988, 1.07, 0.062, carbon, 6.29)
      box(q, 10.87, 2.868, 0.073, 1.086, 0.143, limestone, 6.1)
      box(q, 11.46, 2.801, 3.1, 0.123, 0.418, cement, 6.1)
      for (const a of signs) box(q, 12.381, a * 2.533, 0.114, 1.017, 0.116, graphite, 6.29)
    }
    // A closed caisson separates the sea from the lift lobby. Its doors
    // open directly onto the deck. The island has no standalone towers.
    box(30.141, 3.452, 0, 10.027, 16.915, 9.982, 0x968a75, 6.1)
    box(30.171, -1.373, 0, 11.251, 3.282, 10.787, 0x736d65, 6.1)
    box(30.172, 11.703, 0, 10.119, 0.437, 10.287, limestone, 6.1)
    box(30.174, 13.761, 0, 8.816, 3.749, 9.321, 0x8f5841, 6.18)
    box(25.738, 13.468, 0, 0.198, 3.056, 3.433, 0x232f35, 6.33)
    box(25.55, 15.06, 0, 1.173, 0.27, 4.644, limestone, 6.1)
    for (const a of signs) {
      box(25.057, 5.897, 3.81 * a, 0.672, 11.407, 0.683, cement, 6.1)
      box(30.173, 13.839, a * 4.683, 7.856, 1.467, 0.136, 0x21353d, 6.33)
      box(25.791, 13.512, 3.421 * a, 0.257, 3.218, 0.882, limestone, 6.1)
    }
    for (let j = 0; j < 4; j++) {
      const x = 26.51 + j * 2.373
      box(x, 5.917, 4.998, 1.475, 8.132, 0.131, 0x6b6259, 6.1)
      box(x, 5.887, 5.098, 0.477, 9.94, 0.163, oxide, 6.18)
      box(x, 5.887, 5.249, 0.09, 9.97, 0.163, alloy, 6.51)
    }
    spire(30.29, 15.459, 0.015, 7.22, 19.287 + 5.6 * sin(u))
    spire(-7.39, 11.87, 0.013, 3.43, 7.54)
    for (const a of signs)
      draw(stacks[(floor(u / 20) + (a + 1)) % 5].stack[0], 29.117, -2.811, a * 7.33, 12.46, 5.16, 8.7, 0x908d88, 2.46)
  })
}

// A survey launch, winch and instrument shed at the tidal steps.
export function surveyQuay() {
  box(9.73, -2.138, 0, 6.65, 4.512, 16.745, 0x766858, 6.1)
  box(9.73, 0.086, 0, 6.824, 0.237, 16.907, cement, 6.1)
  for (const a of signs) {
    for (let i = 0; i < 3; i++) box(7.224 + 2.76 * i, -1.448, a * 8.201, 0.429, 3.641, 0.789, 0x503f32, 3.04)
    box(9.749, 1.244, a * 8.132, 6.439, 0.083, 0.085, graphite, 6.29)
    for (let i = 0; i < 5; i++) box(6.613 + i * 1.558, 0.756, a * 8.132, 0.076, 1.133, 0.078, graphite, 6.29)
    box(13.081, -1.371, a * 2.609, 0.457, 3.541, 0.494, 0x53483c, 3.04)
  }
  for (let i = 0; i < 10; i++)
    box(13.673, -1.226 - 0.115 * i, 5.193 - i * 0.453, 1.422, 2.327 - i * 0.221, 0.463, 0xa99b85, 6.1)
  box(13.984, -2.385, -1.849, 2.134, 0.457, 5.33, 0x7c583c, 3.04)
  for (let z of [-4.071, 0.237]) cyl(14.69, -2.68, z, 0.212, 2.421, 0x745844, 1, 7, 3.04)
  for (const a of signs)
    rod([14.69, -1.65, -1.99 + a * 2.112], [15.714, -1.986, -1.647 + a * 1.41], 0.034, 0x916342, 1, 6)
  box(9.534, 0.898, -5.106, 4.021, 1.42, 3.98, 0x9d4a2d, 6.18)
  box(9.532, 2.141, -5.106, 3.942, 1.214, 3.822, 0x254453, 6.33)
  box(9.532, 2.894, -5.106, 4.377, 0.323, 4.362, limestone, 6.1)
  for (const a of signs)
    for (const b of signs) box(9.534 + 1.952 * a, 2.164, -5.106 + 1.938 * b, 0.161, 1.371, 0.159, cream, 6.1)
  box(8.581, 1.4, -3.079, 1.115, 2.385, 0.17, 0x48433e, 6.29)
  box(8.586, 1.988, -2.98, 0.832, 0.897, 0.083, 0x2e4c50, 6.33)
  cyl(10.933, 4.72, -5.176, 0.103, 3.789, graphite, 0.588, 7, 6.29)
  for (let i = 0; i < 3; i++) box(10.933, 5.616 + 0.48 * i, -5.176, 1.731 - 0.421 * i, 0.075, 0.113, alloy, 6.52)
  // Pair of outriggers and a suspended sampling frame.
  const mast = 11.67
  cyl(mast, 2.751, 5.462, 0.352, 5.18, oxide, 0.812, 10, 6.18)
  girder([mast, 4.996, 5.462], [16.118, 6.847, 5.462], 0.248, 0.189, oxide, 6.18)
  girder([mast, 3.368, 5.462], [14.54, 6.115, 5.462], 0.166, 0.197, alloy, 6.29)
  cyl(16.088, 2.311, 5.462, 0.041, 9.117, graphite, 1, 6)
  cyl(16.088, -2.119, 5.462, 0.791, 1.09, orange, 0.794, 10, 6.18)
  cyl(16.088, -2.161, 5.462, 0.771, 0.262, cream, 0.811, 10, 6.18)
}
export function surveyLaunch(s) {
  at(16.591, -2.829, -1.647, 0.013 * sin(time), 0, 0.021 * cos(time), () =>
    boat({ s: s + 1.647, l: 5.82, color: oxide }, s + 1.647)
  )
}
export function surveyCrew(s) {
  onlooker(8.569, 0.207, 1.226, floor(s / 20), 'crew', -0.88)
  onlooker(10.893, 0.207, 2.974, floor(s / 20) + 3, 'crew', -0.69)
}
