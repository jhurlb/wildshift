'use strict'
import {
  PI,
  TAU,
  abs,
  at,
  ball,
  box,
  cos,
  cyl,
  draw,
  fade,
  gem,
  half,
  max,
  mesh,
  min,
  mix,
  quad,
  rod,
  sin,
  sqrt,
  step
} from './render.js'
import { softPuff, surface } from './models.js'
import { LANE, bird, boulder, courseAt, height, ice, lanes, mod, pine, signs, yellow } from './route.js'
import { cloud, summitMesh } from './terrain.js'
import { stacks } from './shoreline.js'
import { vermilion } from './coast.js'
import { alloy, concrete, girder, graphite, oxide } from './crossings.js'
import { fittings } from './frontierScenes.js'
// The last bay of the reservoir railway is an inspection walk between
// the spillways. Wheel scotches sit over each rail, outside the three
// footpaths. Both faces of the walk bear on the same cross beams.
const grateRow = (() => {
  const plates = [],
    perforations = [],
    stripe = [],
    bolts = []
  for (let j = -2; j <= 2; j++) {
    const z = j * 2
    plates.push([0, 0.059, z, 2.799, 0.128, 1.958])
    for (const a of signs) {
      const x = a * 1.363
      for (let i = -1; i <= 1; i++) bolts.push([x, 0.134, z + i * 0.878, 0.046, 0.018, 0.064])
      for (let i = 0; i < 7; i++) {
        const c = z + (i - 3) * 0.243
        perforations.push([a * 1.098, 0.126, c, 0.286, 0.012, 0.118])
      }
    }
    if (j % 2 === 0) for (const a of signs) stripe.push([a * 0.317, z, -0.13, 0.636, 0.174, 0.01, 0, a * 0.232])
  }
  return [plates, perforations, stripe, bolts].map(fittings)
})()
export function terminalBay(s, sec) {
  const near = step(71, 39, abs(s - D)),
    edge = sec.end === 5
  box(0, -0.254, 0, 10.21, 0.464, 10, 0x2e3b3e, 6.29)
  for (const lane of lanes) {
    const x = lane * LANE
    draw(grateRow[0], x, 0, 0, 1, 1, 1, 0x7a817d, 6.53)
    at(x, 0, 0, half, 0, 0, () => draw(grateRow[2], 0, 0, 0, 1, 1, 1, edge ? 0xf5e0af : 0xd89742, 6.21))
    if (near) {
      draw(grateRow[1], x, 0, 0, near, 1, 1, 0x333f40, 6.29)
      draw(grateRow[3], x, 0, 0, 1, near, 1, 0xb9bbaf, 6.5)
    }
  }
  for (const a of signs) {
    box(a * 4.51, 0.033, 0, 0.435, 0.205, 10, 0x435352, 6.29)
    for (const i of [0, 1]) box(a * (LANE * i + LANE * 0.5), 0.038, 0, 0.045, 0.147, 10, graphite, 6.29)
    box(a * 4.458, 0.142, 0, 0.131, 0.017, 10, yellow, 6.18)
  }
  if (edge) {
    box(0, -0.201, -4.986, 11.25, 0.591, 0.288, graphite, 6.29)
    box(0, 0.012, -5.134, 11.24, 0.128, 0.071, vermilion, 6.2)
    for (const a of signs)
      for (let i = 0; i < 6; i++) box(a * (0.387 + i * 0.782), 0.111, -5.068, 0.408, 0.019, 0.103, 0xffc167, 3.93)
  }
}
// Cast chocks against each rail head. The piston and seat attach to a
// tie spanning two sleepers. Red lenses mark the end, aimed up the line.
export function railEnds() {
  for (const l of lanes)
    for (const a of signs) {
      const x = l * LANE + 0.799 * a
      box(x, 0.208, 20.272, 0.344, 0.203, 0.917, graphite, 6.29)
      box(x, 0.365, 20.378, 0.268, 0.167, 1.25, oxide, 6.21)
      rod([x, 0.448, 20.113], [x, 0.478, 20.951], 0.213, graphite, 1, 10, 6.29)
      rod([x, 0.478, 20.94], [x, 0.478, 21.178], 0.135, alloy, 1, 10, 6.5)
      rod([x, 0.478, 21.123], [x, 0.478, 21.266], 0.281, 0xa44326, 1, 14, 6.21)
      rod([x, 0.478, 21.263], [x, 0.478, 21.286], 0.175, 0xff5734, 1, 12, 3.94)
      for (const f of signs) {
        const u = x + f * 0.109
        girder([u, 0.304, 19.91], [u, 0.48, 20.639], 0.073, 0.066, yellow, 6.19)
      }
    }
}
function sluiceTower(a, t) {
  const x = a * 6.447
  // Splayed, riveted cable saddles sit on the outer face of the caisson.
  box(x, -5.217, 2.824, 1.834, 12.083, 9.31, concrete, 6.09)
  for (const z of [-1.002, 6.59]) {
    box(x, -2.303, z, 2.117, 6.593, 1.064, graphite, 6.29)
    box(x, 0.948, z, 2.218, 0.256, 1.253, alloy, 6.53)
    for (const b of signs) box(x + b * 0.561, 1.081, z, 0.52, 0.097, 0.745, oxide, 6.21)
  }
  for (const b of signs) {
    const beamX = x + b * 0.493
    girder([beamX, 0.996, -1.182], [beamX, 8.314, 0.753], 0.314, 0.421, oxide, 6.21)
    girder([beamX, 1.065, 6.572], [beamX, 8.274, 0.798], 0.303, 0.455, oxide, 6.21)
    girder([beamX, 4.148, -0.322], [beamX, 4.148, 4.038], 0.121, 0.228, alloy, 6.29)
    for (let i = 0; i < 2; i++) {
      const base = i * 3.116 + 1.17
      girder([beamX, base, -1.084 + 0.848 * i], [beamX, base + 2.979, 4.05 - 2.392 * i], 0.109, 0.123, graphite, 6.29)
    }
    rod([beamX, 8.202, 0.68], [beamX, 0.47, 16.02], 0.076, 0x45494a, 1, 7, 6.29)
  }
  box(x, 8.29, 0.748, 1.526, 0.462, 1.276, graphite, 6.29)
  for (const b of signs) {
    rod([x + b * 0.474, 8.46, 0.72], [x + b * 0.718, 8.46, 0.72], 0.808, alloy, 1, 17, 6.5)
    rod([x + b * 0.697, 8.46, 0.72], [x + b * 0.793, 8.46, 0.72], 0.435, oxide, 1, 12, 6.21)
  }
  // Paired tide gauges, two fixed work lights and a small anemometer.
  box(x, 3.23, 6.773, 1.142, 4.61, 0.241, 0x283c3c, 6.29)
  for (let j = 0; j < 9; j++) {
    const lit = step(-1.69 + 0.121 * j, -1.5 + 0.121 * j, t)
    box(x, 1.284 + j * 0.486, 6.903, j % 3 ? 0.531 : 0.902, 0.183, 0.038, fade(0xe7832d, 0x69f8d6, lit), 3.93)
  }
  for (const b of signs) rod([x + b * 0.433, 3.128, 6.648], [x + b * 0.433, 2.71, 5.145], 0.097, alloy)
  cyl(x, 9.437, 0.739, 0.112, 2.012, alloy)
  cyl(x, 9.139, 0.739, 0.32, 0.312, 0xff8351, 1, 11, 3.93)
  at(x, 10.38, 0.739, 0, time * 5.81, 0, () => {
    for (let i = 0; i < 3; i++) {
      const u = 0.481 * sin((i * TAU) / 3),
        v = 0.481 * cos((i * TAU) / 3)
      rod([0, 0, 0], [u, 0, v], 0.036, graphite)
      ball(u, 0, v, 0.279, 0.276, 0.282, oxide, 6.29)
    }
  })
}
export function cliffGantry(t) {
  // This section also appears in the studio with the origin at the lip.
  for (const a of signs) {
    sluiceTower(a, t)
    for (let i = 0; i < 6; i++) {
      const u = t + i * 0.092 - 0.131 * a
      const r = step(-1.35, 0.361, u)
      const x = a * (3.81 + 0.391 * i + 3.446 * r + 1.33 * sin(0.71 * u + i))
      const z = -8.13 - 3.187 * i - 8.513 * (u + 1.41) - 6 * r
      const y = 0.57 + i * 0.371 + 3.6 * r - 1.75 * step(0.436, 1.86, u) + 0.44 * sin(u * 3 + i)
      const visibility = step(-0.17, -5.21, z) * step(41, 25, M[11])
      if (!visibility) continue
      at(x, y, z, 0.141 * cos(u * 3 + i), PI - a * 0.383, -a * (0.208 + 0.21 * sin(u * 1.83 + i)), () =>
        bird(0, time + i, (0.62 + i * 0.036) * visibility)
      )
    }
  }
}

// A horseshoe in plan, with a long tongue of rock at either end. The
// inner part curls towards the flight path so the lip stays in view as
// the pilot passes it. Coordinates are measured from the end of the walk.
const rimWest = [
  [6.36, 0],
  [8.53, 4.9],
  [9.68, 11.8],
  [12.2, 15.2],
  [10.88, 22.7],
  [14.15, 29.4],
  [14.6, 39.8],
  [16.22, 43.1],
  [14.88, 50],
  [17.76, 55.8],
  [19.45, 67],
  [24.44, 73.3],
  [35, 75],
  [43, 61],
  [64, 55.1],
  [84, 64.1],
  [105, 61]
]
const rimEast = [
  [6.36, 0],
  [7.83, 6.5],
  [9.67, 10.65],
  [8.918, 14.61],
  [10.97, 21],
  [12.75, 24.8],
  [11.47, 34],
  [13.9, 41],
  [15.42, 54.6],
  [18.313, 59.1],
  [17.88, 69.2],
  [21.877, 76.5],
  [23.176, 85.1],
  [28.451, 90.8],
  [38.156, 90.7],
  [51.54, 83.2],
  [69.141, 68.2],
  [89, 71.1],
  [105, 76]
]
// A second, narrow hanging shelf drains over the lip from each flank.
const highFall = [
  [21.3, 21],
  [21.8, 24],
  [20.29, 27],
  [20.63, 32],
  [20.53, 36],
  [22.91, 40],
  [24.9, 42]
]
function rimMeshes(a, profile, elevated = false) {
  const apron = [],
    veil = [],
    cliff = [],
    foam = [],
    bank = []
  let last = null,
    run = 0
  const corner = profile === rimWest ? 11 : 13
  const pivot = profile[corner]?.[0]
  const depth = [
    0, 0.037, 0.167, 0.409, 0.956, 1.831, 3.27, 5.38, 8.441, 12.51, 18.94, 28.81, 42.21, 63.41, 87.16, 127.32, 164
  ]
  for (let i = 0; i < profile.length - 1; i++) {
    const p = profile[i],
      q = profile[i + 1],
      dx = q[0] - p[0],
      dz = q[1] - p[1]
    const length = Math.hypot(dx, dz),
      count = Math.ceil(length * (p[0] > 32 ? 0.27 : elevated ? 3.18 : 2.51))
    // Keep the bend between the flow and the inlet tangent-continuous.
    function rim(t) {
      const l = profile[max(0, i - 1)],
        r = profile[min(profile.length - 1, i + 2)]
      return p.map(
        (v, j) => mix(v, q[j], t) + 0.5 * t * (1 - t) * ((2 * v - l[j] - q[j]) * (1 - t) + (2 * q[j] - v - r[j]) * t)
      )
    }
    for (let k = i ? 1 : 0; k <= count; k++) {
      const t = k / count,
        b = rim(t - 0.013),
        d = rim(t + 0.013)
      let [x, z] = rim(t)
      const w = Math.hypot(d[0] - b[0], d[1] - b[1])
      const nx = (b[1] - d[1]) / w,
        nz = (d[0] - b[0]) / w
      const f = run + length * t,
        inner = step(0, 9, f)
      const curl = inner * (0.167 * sin(f * 2.41) + 0.235 * cos(f * 1.22) + 0.071 * sin(f * 4.19))
      if (elevated) {
        x += curl * nx
      } else if (i < corner) x += curl * step(pivot, pivot - 3, x)
      else z += curl * step(pivot, pivot + 4, x)
      const base = -2.81 + inner * (0.078 * sin(f * 1.71) + 0.041 * sin(f * 3.91))
      const notch = sin(0.53 * f + 0.3 * sin(f * 1.66)) + 0.21 * cos(2.56 * f)
      const edge = h => {
        const u = sqrt(h),
          stray = 0.65 + 0.192 * sin(0.708 * f + 0.27 * u) + 0.107 * cos(2.82 * f + u * 0.36)
        const reach = (0.168 + inner * stray) * u
        return [a * (x + nx * reach), base - h, -z - nz * reach]
      }
      // Fill along the short axis of each arm of the pool. The narrow
      // side is monotone in Z up to the hinge, then monotone in X.
      const top = elevated
        ? [[a * (x + 6.3), base + 0.411, -z], edge(0)]
        : i < corner
          ? [0, 0.26, 0.54, 0.82, 1].map(u => [a * mix(pivot, x, u), mix(-2.81, base, u), -z])
          : [0, 0.16, 0.32, 0.48, 0.64, 0.8, 1].map(u => [a * x, mix(-2.81, base, u), -z * u])
      const sheet = depth.map(edge)
      // Broken stone behind the water, occasionally visible through the
      // falling curtain. A dark top edge sits just below the reservoir.
      const wall = depth
        .filter((_, j) => j === 1 || j > 6)
        .map(h => {
          const r = -0.577 + 0.43 * notch - 0.441 * sqrt(h) + 0.581 * sin(0.367 * h + f)
          return [a * (x + nx * r), base - h - 0.32, -z - nz * r]
        })
      const white = [0, 1, 2, 3, 4, 5, 6].map(j => {
        const spread = 0.241 + 0.129 * (1 + sin(f * 2.343)) + 0.18 * (1 + cos(f * 0.732))
        const rev = [-0.996, -0.581, -0.274, -0.016, 0.163, 0.331, 0.451][j] * spread * inner
        const rise = [-0.098, 0.017, 0.087, 0.131, 0.114, 0.016, -0.252][j] * inner
        return [a * (x + nx * rev), base + rise + 0.041 * sin(f * 2.49 + j * 0.361), -z - nz * rev]
      })
      // The strip winds upward on the right and in reverse on the left.
      if (last) {
        function join(out, row, prev) {
          for (let j = 0; j < row.length - 1; j++) {
            const l = a > 0 ? prev : row,
              r = a > 0 ? row : prev
            quad(out, l[j], r[j], r[j + 1], l[j + 1])
          }
        }
        if (last.top.length !== top.length) {
          const root = top.map((_, j) => [
            a * pivot,
            mix(-2.81, last.sheet[0][1], j / 6),
            (-profile[corner][1] * j) / 6
          ])
          join(apron, top, root)
        } else join(apron, top, last.top)
        join(veil, sheet, last.sheet)
        join(cliff, wall, last.wall)
        if (inner > 0.46) join(foam, white, last.white)
      }
      if (k === count && x < 33) bank.push({ x: a * x, z: -z, nx: a * nx, nz: -nz, f })
      last = { top, sheet, wall, white }
    }
    run += length
  }
  return { apron: mesh(apron), veil: mesh(veil), cliff: mesh(cliff), foam: mesh(foam), bank }
}
const rimBanks = [rimMeshes(-1, rimWest), rimMeshes(1, rimEast), rimMeshes(1, highFall, true)]
function rimWater(c, upper = false) {
  draw(c.apron, 0, 0, 0, 1, 1, 1, 0x236380, 2.08)
  draw(c.cliff, 0, 0, 0, 1, 1, 1, 0x485358, 2.46)
  draw(c.veil, 0, 0, 0, 1, 1, 1, upper ? 0x5eabb6 : 0x3990a1, 5.761)
  draw(c.foam, 0, 0, 0, 1, 1, 1, 0xa8d9df, 5.779)
}
// A tufted cap shares its broken perimeter with the top course of
// rock. Tree roots sit inside the flat part of the cap at every LOD.
const rimStone = (() => {
  const rings = [
    [-1, 0],
    [-0.959, 0.831],
    [-0.601, 0.712],
    [-0.564, 0.763],
    [-0.351, 0.658],
    [-0.313, 0.653],
    [-0.253, 0.555],
    [-0.136, 0.592],
    [-0.085, 0.514],
    [-0.013, 0.491],
    [0, 0]
  ]
  function vertex(h, r, i, t) {
    const profile = r * (1 + 0.141 * cos(3 * t - 0.4) + 0.083 * sin(7 * t) + 0.029 * sin(i * 4 + 11 * t))
    const tilt = -0.12 * sin(t) * h
    return [profile * sin(t) + 0.167 * h, h + tilt, profile * cos(t) + 0.043 * h]
  }
  const rock = surface(21, 10, (i, t) => vertex(...rings[i], i, t))
  const cap = surface(21, 5, (i, t) => {
    const [y, r] = [
      [-0.147, 0],
      [-0.102, 0.458],
      [-0.073, 0.519],
      [-0.008, 0.487],
      [0, 0.411],
      [0, 0]
    ][i]
    return vertex(y, r, i + 7, t)
  })
  return { rock, cap }
})()
function rimGrove(x, top, z, w, h, d, id, datum = 0) {
  // A feeder is raised well above the lower pool. Carry its buttresses
  // through to bedrock instead of ending them at the upper waterline.
  h = max(h, top + datum + 7.16)
  at(x, top, z, 0, id * 0.62, 0, () => {
    draw(rimStone.rock, 0, 0, 0, w, h, d, 0x78705f, 2.46)
    draw(rimStone.cap, 0, 0.033, 0, w, 1.77, d, 0x435b33, 3.45)
    for (let j = 0; j < 5; j++) {
      const f = 2.399 * j + id
      boulder(0.32 * w * sin(f), -0.091, 0.32 * d * cos(f), 0.87 + 0.25 * sin(f * 2), 0.527, 0.714, 0x506338)
    }
    for (let j = 0; j < 2 + (id % 4); j++) {
      const f = 2.4 * j + 1.701 * id,
        r = 0.31 * sqrt((j + 0.2) / (2 + (id % 4)))
      const height = 1.36 + 0.414 * w * (0.61 + 0.38 * cos(1.827 * j + id))
      pine(r * w * cos(f), -0.036, r * d * sin(f), height, false)
    }
  })
}
// A separate cliff terrace holds a high feeder channel. All vertical
// offsets here are from the reservoir datum, never from the pilot.
function hangingShelf(a) {
  const west = a < 0
  const y = west ? 10.14 : 17.721,
    z = west ? -20.7 : -36.72
  at(0, y, z, 0, 0, 0, () => {
    at(0, 0, 0, 0, 0, 0, () => rimWater(rimBanks[2], true), a, 1, 1)
    // The forest floor narrows to a point at the first feeder.
    const toe = -y - 2.814
    const stones = [
      [30.94, -15.71, 16, 22, 5],
      [32.4, -28, 16.34, 26, 0],
      [31.134, -45.1, 14.421, 18, 8.21],
      [46.25, -26.8, 28.9, 33.01, 12.96],
      [62.82, -35.8, 29.25, 41.247, 19.02]
    ]
    for (let i = 0; i < stones.length; i++) {
      const [x, w, sx, sz, h] = stones[i]
      draw(stacks[i].stack[0], a * x, toe - 8.4, w, a * sx, h - toe + 7, sz, 0x767771, 2.46)
    }
    rimGrove(a * 29.92, 3.69, -13.7, 10.27, 20.046, 8.41, west ? 3 : 6, y)
    rimGrove(a * 31.73, 6.076, -46.11, 9.668, 21.51, 10.74, west ? 4 : 1, y)
    for (let i = 0; i < 6; i++) {
      const z = -20.68 - i * 4.335
      const x = a * (25.3 + 1.57 * sin(i * 2.157))
      const h = -toe - 0.61 + 0.386 * cos(i)
      draw(stacks[i % 5].stack[0], x, toe - 3.17, z, 7.7, h, 7.3, 0x70665e, 2.46)
      boulder(x, -3.67, z, 7.23, 1.726, 7.264, 0x55615a)
    }
    // Wind-pruned growth, rooted along the ledge above the feeder.
    rimGrove(24.69 * a, -1.294, -20.11, 7.71, 11.196, 7.32, west ? 8 : 1, y)
    rimGrove(24.73 * a, -1.651, -42.6, 6.24, 10.343, 5.9, west ? 7 : 11, y)
  })
}
// A liquid sheet loses coherence on the way down. Clusters of droplets
// follow ballistic arcs and vanish in the spray. The fixed plumes pale
// into the cloud layer under the basin, well below the flight line.
function driftSpray(rim, offset) {
  const old = occlusion,
    group = layer
  layer = 2
  for (const { x, z, nx, nz, f } of rim.bank) {
    const d = offset + z
    if (d > 39 || d < -128) continue
    const lift = step(-126, -76, d) * step(37, 13, d)
    const spread = 1 + 0.38 * sin(z * 2.72)
    if (f > 12) {
      occlusion = 1 - (1 - old) * 0.372 * lift
      draw(softPuff, x + nx * 2.4, -14.93 + 4.17 * sin(f * 0.314), z + nz * 2.4, 8.31, 11.47, 9.83, 0xc8e3e9, 8.32)
      occlusion = 1 - (1 - old) * 0.45 * lift
      draw(softPuff, x + nx * 4.11, -31.75 + 2.482 * sin(f), z + nz * 4.11, 16.87, 27.42, 22.91, 0xd4edf2, 8.32)
    }
    const near = step(76, 34, -d)
    if (!near) continue
    for (let j = 0; j < 10; j++) {
      const t = mod(time * (0.51 + 0.081 * cos(j * 3.26)) + 0.131 * j + 0.718 * f, 1)
      const dir = 0.51 + 0.32 * sin(1.491 * j + f)
      const reach = spread * (0.912 + 1.459 * dir) * t
      const off = sin(f + 0.794 * j) * (1.412 + 2.311 * t)
      const age = t * step(1, 0.76, t)
      const sx = x + reach * nx + nz * off,
        sz = z + reach * nz - nx * off
      const sy = -2.815 + (4.06 + 3.69 * dir) * t - 15.943 * t * t
      occlusion = 1 - (1 - old) * lift * near * age * (j % 3 ? 0.94 : 0.672)
      if (j % 3 === 0) {
        const r = 0.51 + 2.61 * t
        draw(softPuff, sx, sy, sz, r, r * 1.11, r, 0xddf5fd, 8.32)
      } else draw(gem, sx, sy, sz, 0.092, 0.126 + 0.44 * t, 0.131, ice, 1.805)
    }
  }
  layer = group
  occlusion = old
}
export function reservoirEdge() {
  const { cliff } = courseAt(D),
    offset = D - cliff
  if (offset < -215 || offset > 154) return
  const before = occlusion
  // Layer two distant cirques behind the breach, clear of the wind
  // corridor, the blimp, and the roadbed of the first air crossing.
  occlusion = max(step(-52, -136, offset), step(132, 154, offset))
  at(0, height(cliff) - trackY, offset, 0, 0, 0, () => {
    summitMesh(cliff + 133, -49.8, -168, -131, 77, 201, 68, false)
    summitMesh(cliff + 151, 52.1, -171, -153, 82, 179, 51, false)
    cloud(22.1, 1.91, -143, 18.31)
    cloud(-35.11, 13.241, -166, 24.72)
  })
  occlusion = max(step(-138, -215, offset), step(111, 154, offset))
  at(0, height(cliff) - trackY, offset, 0, 0, 0, () => {
    // The walk is cantilevered out from a battered foundation. There is
    // no aquarium wall closing off the void in front of the pilot.
    for (const a of signs) {
      const rim = rimBanks[+(a > 0)]
      rimWater(rim)
      hangingShelf(a)
      draw(stacks[a + 2].stack[0], a * 3.837, -102, 9.72, 12.1, 88.34, 20.28, 0x787976, 2.46)
      for (let i = 1; i < rim.bank.length - 1; i += 3) {
        const { x, z, nx, nz } = rim.bank[i]
        draw(stacks[i % 5].stack[0], x - nx * 6, -112, z - nz * 5, 10.1 + i * 0.18, 97.241, 16.46, 0x69655e, 2.46)
      }
      // Outcropping islets meet the waterline in the same coordinate
      // space as the headwall. There is a small fall pool under each lip.
      if (a < 0) {
        rimGrove(-16.785, -1.642, -11.8, 6.31, 7.68, 7.93, 3)
        rimGrove(-21.665, 1.881, -35.1, 6.73, 11.62, 8.57, 9)
        rimGrove(-21.82, -0.966, -48.071, 6.27, 7.1, 6.57, 5)
      } else {
        rimGrove(17.172, -1.776, -19.15, 5.134, 7.07, 6.57, 2)
        rimGrove(23.661, 2.919, -22.843, 6.763, 11.97, 8, 11)
        rimGrove(19.412, 0.342, -26.053, 3.93, 8.18, 3.84, 6)
        rimGrove(20.962, -0.742, -50.751, 6.212, 7.02, 7.242, 4)
      }
      const reach = a < 0 ? -20.7 : -36.72
      // The hanging fall lands in the pool close to the outer brink.
      const opacity = occlusion
      layer = 2
      for (let j = 0; j < 7; j++) {
        const x = a * (17.413 + 0.517 * sin(j * 2.77)),
          z = reach - 21.52 - j * 3.032
        occlusion = 1 - (1 - opacity) * 0.52
        draw(softPuff, x, -1.141 + 0.714 * cos(j), z, 7.117, 3.67, 6.731, 0xc3e5ea, 8.32)
      }
      layer = 0
      occlusion = opacity
      driftSpray(rim, offset)
    }
  })
  occlusion = before
}
