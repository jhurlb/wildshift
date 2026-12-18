'use strict'
import { abs, at, ball, beam, box, cos, cube, cyl, draw, half, min, rod, round, sin } from './render.js'
import { loft, softPuff } from './models.js'
import { LANE, boulder, height, mod, pine, signs } from './route.js'
import { summitMesh } from './terrain.js'
import { cement, limestone, viaduct } from './coast.js'
import { linen } from './strand.js'
import { alloy, girder, graphite } from './crossings.js'
import { liveries } from './traffic.js'
// Sky crossings are survey points in the valley. The approach, abutment,
// main span and opposing lanes all share the same station and deck datum.
export const flightBridges = [205, 725],
  deckHeight = 12.89,
  bridgeHalf = 29,
  portalX = 43
export const bridgeApproach = u => min(abs(u - flightBridges[0]), abs(u - flightBridges[1]))
function crossingRoad(x, length, finish, rail = true) {
  const y = deckHeight
  box(x, y - 0.138, 0, length, 0.276, 8.22, 0x3c444b, 3.318)
  box(x, y - 0.636, 0, length, 0.732, 7.927, 0x51585c, 6.27)
  const count = Math.round(length / 3.64),
    pitch = length / count
  for (let i = 0; i < count; i++)
    box(x + (i + 0.5) * pitch - length * 0.5, y + 0.013, 0, 1.74, 0.025, 0.105, 0xffd17b, 3.337)
  for (const a of signs) {
    box(x, y + 0.018, a * 3.272, length, 0.035, 0.102, linen, 3.337)
    box(x, y + 0.072, a * 3.868, length, 0.191, 0.466, cement, 6.1)
    box(x, y - 0.348, a * 4.063, length, 0.494, 0.152, finish, 6.28)
    if (!rail) continue
    box(x, y + 0.774, a * 3.986, length, 0.112, 0.112, alloy, 6.5)
    for (let i = 0; i < count; i++) {
      const s = x + (i + 0.5) * pitch - length * 0.5
      box(s, y + 0.446, a * 3.986, 0.1, 0.641, 0.107, alloy, 6.5)
      if (i % 2 === 0) box(s, y + 0.664, a * 4.071, 0.223, 0.104, 0.08, 0xffdfa8, 3.94)
    }
  }
}
function skyViaduct(snow = false) {
  const rust = snow ? 0x2f5966 : 0xc45134,
    shade = snow ? 0x28404b : 0x803628
  crossingRoad(0, bridgeHalf * 2, rust)
  for (const a of signs) {
    const x = a * 14.39,
      y = deckHeight
    // Forked pylons straddle the carriageway. Each stay lands on a
    // cantilever outside the curb instead of running through traffic.
    box(x, 10.922, 0, 2.414, 1.958, 10.039, cement, 6.08)
    box(x, 3.82, 0, 2.04, 12.64, 5.583, 0xaca799, 6.06)
    box(x, -2.4, 0, 3.786, 1.081, 6.801, 0x726e66, 6.06)
    box(x, y + 8.74, 0, 1.18, 0.93, 7.765, rust, 6.29)
    box(x, y + 8.12, 0, 0.694, 0.28, 7.84, shade, 6.28)
    for (const b of signs) {
      const top = [x, 24.31, 3.371 * b],
        base = [x, 11.73, 4.491 * b]
      girder(base, top, 1.127, 0.856, rust, 6.29)
      rod([x, 23.78, 3.416 * b], [x, 24.68, 3.33 * b], 0.464, shade, 1, 8, 6.52)
      ball(x, 24.78, 3.33 * b, 0.247, 0.28, 0.247, 0xff5833, 3.94)
      for (const direction of signs) {
        const n = snow ? 5 : 6
        for (let i = 1; i <= n; i++) {
          const end = x + direction * (1.02 + (i * 12.79) / n)
          const target = [end, 12.83, 4.232 * b]
          const anchor = [x, 22.44 + i * 0.253, (3.608 - 0.019 * i) * b]
          rod(anchor, target, 0.084, 0xe9dfbf, 1, 6, 6.54)
          box(end, 12.626, 4.118 * b, 0.313, 0.609, 0.52, shade, 6.28)
        }
      }
      // A depth-separated lower flange and braces make the underside legible.
      box(a * 14.5, 11.94, 2.96 * b, 29, 0.31, 0.407, rust, 6.28)
      for (let j = 0; j < 7; j++) {
        const at = a * (j + 0.5) * 4.12
        girder([at, 11.881, 2.94 * b], [at + a * 1.71, 12.303, 4.012 * b], 0.211, 0.154, shade, 6.29)
      }
    }
  }
  for (let i = -4; i <= 4; i++) {
    const x = 5.98 * i
    box(x, 11.812, 0, 0.274, 0.224, 6.274, graphite, 6.29)
    if (i % 2 === 0) box(x, 11.689, 0, 0.116, 0.071, 2.18, 0xffdca2, 3.93)
  }
}
function gorgePortal(a, s, snow) {
  const y = deckHeight,
    rock = snow ? 0x839298 : 0x666661
  // The road enters a six-metre-deep cut under a stone lintel. Within
  // the aperture the liner runs all the way to the dark return wall.
  at(a * portalX, y, 0, 0, -a * half, 0, () => {
    const radius = 4.36
    draw(viaduct, 0, 2.7, -3.28, radius, 2.96, 7.7, 0x636763, 6.08)
    draw(viaduct, 0, 2.692, 0.695, radius, 2.91, 0.339, 0xbcb6a4, 6.08)
    box(0, 2.87, -7.21, 8.831, 6.11, 0.254, 0x111922, -1.19)
    box(0, 6.64, -0.381, 11.316, 0.313, 2.58, 0x807b6d, 6.1)
    box(0, 6.928, -0.42, 11.672, 0.131, 2.96, limestone, 6.08)
    for (const b of signs) {
      box(5.07 * b, 2.73, -3.26, 1.42, 7.58, 7.736, 0x575958, 6.06)
      box(5.065 * b, 2.837, 0.763, 1.356, 7.79, 0.297, 0xb0a990, 6.08)
      box(5.1 * b, 0.42, 1.21, 1.48, 1.826, 1.7, cement, 6.1)
      box(4.94 * b, 3.91, 0.953, 0.391, 0.56, 0.117, graphite, 6.32)
      box(4.951 * b, 3.996, 1.031, 0.208, 0.19, 0.062, 0x8dffba, 3.93)
      for (const z of [-1.25, -4.86]) box(2.17 * b, 5.099, z, 0.213, 0.143, 1.129, 0xffcf87, 3.94)
      // Buttresses leave the entire arch clear, even at their widest LOD.
      boulder(b * 10.297, 0.021, -5.291, 10.46, 16.86, 16.192, rock)
      boulder(b * 14.278, 3.017, -9.99, 15.478, 29.21, 26.53, rock)
      boulder(b * 7.085, 6.951, -8.63, 7.02, 8.57, 13.31, rock)
      for (let i = 0; i < 3; i++)
        pine(b * (6.74 + 2.05 * i), 6.45 + 0.27 * i, -1.51 - 1.39 * i, 3.26 + 1.57 * sin(i + s), snow)
    }
    boulder(0, 12.55, -7.4, 19.59, 11.89, 14.92, rock)
    boulder(0, 8.692, -3.34, 12.93, 4.537, 7.45, snow ? 0xced9e3 : 0x606748)
    for (let j = -1; j <= 1; j++) pine(j * 2.47, 9.534, -1.05 - abs(j) * 0.52, 3.9 + 1.18 * cos(j + s), snow)
  })
  crossingRoad(a * (portalX + bridgeHalf) * 0.5, portalX - bridgeHalf, cement)
  crossingRoad(a * (portalX + 3.58), 7.16, 0x5a6264, false)
  box(31.417 * a, 5.043, 0, 4.85, 13.77, 9.02, 0x8f8e85, 6.1)
  box(32.45 * a, 11.52, 0, 6.913, 0.804, 9.27, cement, 6.08)
  box(a * 41.869, 6.162, 0, 15.5, 11.25, 8.272, 0x8f8b80, 6.08)
  for (const b of signs) {
    box(31.203 * a, 4.69, 3.224 * b, 5.162, 14.432, 1.047, 0x9a9687, 6.08)
    boulder(a * 39.874, -1.441, 8.318 * b, 15.322, 23.39, 15.535, rock)
  }
  // Pier rock spurs continue down into the valley floor, including from
  // a view above the cloud bank. Break up the exposed shoulders.
  for (const b of signs) {
    boulder(14.39 * a, -33.415, 1.22 * b, 10.94, 69.28, 12.26, rock)
    boulder(16.19 * a, -70.38, 2.95 * b, 17.57, 71.244, 22.93, rock)
  }
  boulder(14.4 * a, -2.397, 0, 8.146, 4.16, 10.53, snow ? 0xc3d5db : 0x5a6a47)
  boulder(a * 39.741, -31.33, 0, 27.6, 87.4, 33.19, rock)
  boulder(a * 44.15, -70.317, 0, 42.7, 82.94, 45.77, rock)
  summitMesh(s, a * 74.4, -103, 0.53, 81, 154 + 7.63 * a, 103, snow)
  summitMesh(s + 13, a * 98, -110, 12, 83, 174 - 4.87 * a, 97, snow)
}
// Low-cost instances for vehicles seen from the air. Their paths carry
// them fully behind both portals before wrapping. They never sound a horn.
function overpassVehicle(color, bus) {
  const l = bus ? 6.92 : 3.86,
    r = bus ? 0.349 : 0.294
  if (bus) {
    round(0, 1.21, 0, 2.21, 2.06, l, 0.136, color, 4.04)
    round(0, 1.81, 0, 2.232, 0.806, l + 0.017, 0.065, 0x233747, 3.84)
    round(0, 2.32, 0, 2.18, 0.204, l - 0.031, 0.093, linen, 4.02)
    box(0, 2.481, -0.54, 1.08, 0.173, 2.39, 0xa6abb3, 4.21)
    for (let i = -2; i < 3; i++) box(0, 1.822, i * 1.219, 2.253, 0.851, 0.076, linen)
  } else {
    round(0, 0.626, 0, 1.792, 0.602, l, 0.187, color, 4.03)
    round(0, 1.032, -0.23, 1.551, 0.727, 2.394, 0.207, 0x314757, 3.84)
    round(0, 1.389, -0.238, 1.46, 0.109, 2.084, 0.092, color, 4.02)
    box(0, 1.049, -0.281, 1.595, 0.684, 0.09, graphite)
  }
  for (let b of signs) {
    const axle = bus ? 1.13 : 0.929
    rod([-axle, r, b * l * 0.318], [axle, r, b * l * 0.318], r * 2, 0x272727, 1, 10, 4.12)
    rod([-axle - 0.018, r, b * l * 0.318], [axle + 0.018, r, b * l * 0.318], r * 1.179, alloy, 1, 8, 4.21)
    for (const t of signs) box(b * 0.617, 0.634, t * l * 0.499, 0.297, 0.161, 0.068, t > 0 ? 0xffeed1 : 0xe93621, 3.94)
  }
}
export function mountainCrossing(s, sec) {
  const snow = sec.end < 398
  skyViaduct(snow)
  for (const a of signs) {
    gorgePortal(a, s, snow)
    for (let i = 0; i < 4; i++) {
      const x = mod(time * (a < 0 ? 15.31 : 12.93) + i * 28.2 + 3 * sin(s + i * 2.981) + a * 6.117, 112.8) - 56.4
      if (abs(x) > 53.93) continue
      const bus = a < 0 && i === 2
      at(a * x, deckHeight, a * 1.621, 0, a * half, 0, () => overpassVehicle(liveries[mod(s + 2 * i + a, 8)], bus))
    }
  }
}
// Moored wind markers show the outside edges of the flight line. Only
// the canopy responds to the gust, with the anchor fixed down in the gorge.
const kiteSkin = loft(
  [
    [-0.79, 0],
    [-0.732, 0.096, 0.096],
    [-0.493, 0.26, 0.26],
    [-0.148, 0.428, 0.428],
    [0.207, 0.44, 0.44],
    [0.422, 0.325, 0.325],
    [0.536, 0.168, 0.168],
    [0.57, 0]
  ],
  12
)
export function skyMarkers(s, sec) {
  const old = M,
    saved = occlusion,
    group = layer
  // Two pale threads of condensation define the three channels. Keep the
  // outer edges open so the passing slopes and jet trails remain visible.
  layer = 2
  for (const a of signs)
    for (let i = -1; i <= 1; i++) {
      const z = i * 3.323,
        sway = 0.032 * sin(time * 1.434 + 0.718 * (s - z) + a)
      occlusion = 1 - (1 - saved) * (0.52 + 0.182 * cos(0.72 * (s - z)))
      draw(softPuff, a * LANE * 0.5 + sway, -0.059 + 0.051 * cos(s - z), z, 0.105, 0.079, 2.331, 0xc5ebfa, 8.31)
    }
  layer = group
  occlusion = saved
  if (sec.u % 40 !== 5 || sec.end <= 28 || sec.u <= 20 || bridgeApproach(sec.u) < 10) return
  M = identity
  for (const a of signs) {
    const wind = sin(s * 0.767 + time * 1.61 + a),
      x = (5.76 + 0.123 * wind) * a,
      y = height(s) - trackY,
      z = D - s
    const color = a < 0 ? 0xc74429 : 0x0d827e
    const top = y + 3.13 + wind * 0.226
    const anchor = [a * 9.16, y - 98, z]
    rod(anchor, [x, top - 0.746, z], 0.028, 0x59493e, 0.816, 5)
    at(x, top, z, 0.139 * wind, 0, a * 0.03 * wind, () => {
      draw(kiteSkin, 0, 0, 0, 1, 1, 1, color, 3.62)
      cyl(0, 0.07, 0, 0.891, 0.139, linen, 1.002, 12, 3.62)
      cyl(0, 0.141, 0, 0.899, 0.037, 0xf8cf7a, 1, 12, 3.93)
      cyl(0, -0.751, 0, 0.134, 0.13, graphite, 1, 8, 6.28)
    })
    let p = [x, top - 0.77, z]
    for (let j = 1; j <= 5; j++) {
      const q = j * 0.2,
        next = [
          x + a * (0.057 * sin(2.13 * time - j) * q),
          top - 0.77 - 1.65 * q,
          z + 0.42 * q + 0.212 * sin(3.241 * time - j) * q
        ]
      beam(p, next, (1.22 - q) * 0.227, j % 2 ? linen : color, cube, 0.038, 3.62)
      p = next
    }
  }
  M = old
}
