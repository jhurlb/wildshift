'use strict'
import {
  abs,
  at,
  beam,
  box,
  cos,
  cyl,
  draw,
  floor,
  geomDetail,
  mesh,
  min,
  mix,
  quad,
  rod,
  round,
  sin,
  step
} from './render.js'
import { drawLOD, geomLevel, softPuff } from './models.js'
import { packedSnow } from './frostline.js'
import { boulder, cream, height, ice, lanes, signs, skyState, yellow } from './route.js'
import { carbon } from './coast.js'
import { alloy, graphite } from './crossings.js'
import { fittings } from './frontierScenes.js'
import { modelPart } from './deflection.js'
// The obstruction sits on the same ten-metre chord as its rail or piste.
// Use both endpoints, including where the optional station dips away.
export function courseObstacle(h, x, s) {
  const tile = 10 * floor(s / 10),
    a = height(tile),
    b = height(tile + 10),
    z = D - s
  const y = mix(a, b, (s - tile) * 0.1) - trackY
  const near = step(48, 14, abs(z) / (0.67 + 0.33 * geomDetail))
  const style = floor(s / (h.id ? 35 : 34)) % 3
  at(x, y, z, Math.atan((b - a) * 0.1), 0, 0, () => {
    if (h.id === 0) trackCrew(h, style, near)
    else if (h.type === 1) pisteJump(style, near)
    else pisteGate(h, style, near)
  })
}
const serviceGrille = fittings(Array.from({ length: 9 }, (_, j) => [(j - 4) * 0.065, 0, 0, 0.033, 0.15, 0.018]))
const serviceLadder = fittings(Array.from({ length: 7 }, (_, j) => [0, 0.746 + 0.298 * j, 0, 0.117, 0.042, 0.496]))
const surveyBars = fittings(
  signs.flatMap(a => [0, 1].map(i => [a * (0.733 + i * 0.26), 0, 0, 0.147, 0.203, 0.031, -a * 0.107]))
)
const routeChevron = fittings(signs.map(a => [a * 0.224, 0, 0, 0.448, 0.152, 0.031, 0, a * 0.344]))
function railSkates(high, near) {
  // A small flanged wheel at either end of each skate sits on the polished
  // running strip. The gantry feet sit outside the wheel tread.
  for (const a of signs) {
    const x = a * 0.799
    for (const b of signs) {
      const z = b * 0.257
      rod([x - 0.074, 0.393, z], [x + 0.074, 0.393, z], 0.211, carbon, 1, 8, 6.5)
      if (near) rod([x - 0.069 * a, 0.393, z], [x - 0.101 * a, 0.393, z], 0.211 + 0.024 * near, alloy, 1, 8, 6.52)
    }
    box(x, 0.476, 0, 0.199, 0.091, 0.736, graphite, 6.29)
    if (high) {
      box(0.943 * a, 0.536, 0, 0.474, 0.124, 0.739, carbon, 6.52)
      box(1.072 * a, 0.668, 0, 0.208, 0.185, 0.673, 0xe2941c, 6.22)
    }
  }
}
function serviceStrip(y, z, down, near) {
  round(0, y, z, 2.293, 0.348, 0.132, 0.032, 0xeb5320, 1.92)
  draw(surveyBars, 0, y, z + 0.079, 1, 1.323, 1, 0xfff2d8, 1.93)
  draw(routeChevron, 0, y, z + 0.082, 0.949, down ? 0.641 : -0.641, 1, cream, 1.93)
  if (near) for (const a of signs) box(a * 1.105, y, z + 0.081, 0.041 * near, 0.179, 0.044, alloy, 6.52)
}
function cableReel(x, y, z, w, near) {
  const side = w * 0.46
  rod([x, y, z - side], [x, y, z + side], w * 0.83, graphite, 1, 14, 6.28)
  for (const a of signs) {
    const depth = z + a * side
    rod([x, y, depth - 0.027], [x, y, depth + 0.027], w, 0xa96637, 1, 14, 3.04)
    rod([x, y, depth], [x, y, depth + a * 0.048], 0.413 * w, carbon, 1, 10, 6.52)
    if (near) rod([x, y, depth + a * 0.038], [x, y, depth + a * 0.062], 0.187 * w * near, alloy, 1, 8, 6.51)
  }
}
function trackCrew(h, style, near) {
  const high = h.type === 2,
    coat = [0xe1a42a, 0xc6591e, 0x277172][style]
  railSkates(high, near)
  if (!high) {
    // Portable feeder set, strapped replacement sleepers, cable reels.
    box(0, 0.54, 0, 2.233, 0.124, 0.756, graphite, 6.52)
    if (style === 0) {
      modelPart(1)
      round(0, 0.757, -0.033, 1.976, 0.383, 0.578, 0.063, coat, 6.22)
      modelPart(2)
      round(0, 0.775, 0.256, 1.632, 0.25, 0.04, 0.029, carbon, 6.29)
      for (const a of signs) draw(serviceGrille, a * 0.465, 0.796, 0.285, 1, 1, 1, alloy, 6.52)
      modelPart(3)
      box(0, 0.952, -0.09, 0.472, 0.041, 0.213, graphite, 6.29)
    } else if (style === 1) {
      for (let j = 0; j < 2; j++) {
        modelPart(j + 1)
        round(
          0.018 * j,
          0.67 + j * 0.166,
          -0.018,
          2.162 - j * 0.068,
          0.161,
          0.588,
          0.017,
          j ? 0x98603b : 0x634031,
          3.04
        )
      }
      for (const a of signs) {
        modelPart(a < 0 ? 7 : 8)
        box(a * 0.676, 0.772, -0.012, 0.111, 0.362, 0.635, 0x316468, 6.29)
        box(a * 0.676, 0.831, 0.316, 0.149, 0.089, 0.034, alloy, 6.53)
      }
    } else {
      for (const i of lanes) {
        modelPart(2 + i)
        cableReel(i * 0.683, 0.787, -0.031, 0.381, near)
      }
      modelPart(0)
      for (const a of signs) box(a * 0.947, 0.715, 0, 0.092, 0.271, 0.587, coat, 6.22)
    }
    for (const a of signs) {
      modelPart(a < 0 ? 4 : 5)
      box(a * 1.073, 0.7855, -0.037, 0.116, 0.365, 0.501, coat, 6.22)
      box(a * 1.073, 0.954, -0.037, 0.163, 0.057, 0.496, 0xfbe1a4, 1.91)
    }
    modelPart(6)
    serviceStrip(0.651, 0.447, false, near)
    return
  }
  // A rolling scaffold, inspection bridge or cable lift. Outriggers tuck
  // into the two skates so adjoining trains keep their full loading gauge.
  for (const a of signs) {
    const x = 1.072 * a
    for (const b of signs) box(x, 1.856, b * 0.251, 0.102, 2.463, 0.098, coat, 6.22)
    if (a < 0) draw(serviceLadder, x, 0, 0, 1, 1, 1, alloy, 6.52)
    else for (const b of signs) beam([x, 0.699, b * 0.245], [x, 1.92, -b * 0.245], 0.063, alloy)
    box(x, 1.886, 0, 0.198, 0.163, 0.72, graphite, 6.51)
    box(x, 2.969, 0, 0.177, 0.134, 0.716, carbon, 6.52)
  }
  modelPart(1)
  serviceStrip(2.007, 0.342, true, near)
  box(0, 1.942, -0.046, 2.221, 0.17, 0.613, graphite, 6.29)
  modelPart(2)
  if (style === 1) {
    for (let i = 0; i < 3; i++) box(0, 2.227 + i * 0.323, 0.25, 2.187, 0.063, 0.132, coat, 6.22)
    for (const a of signs) {
      modelPart(2)
      box(a * 0.648, 2.546, 0.244, 0.061, 1.039, 0.107, coat, 6.22)
      modelPart(a < 0 ? 3 : 4)
      round(a * 0.529, 2.174, -0.062, 0.701, 0.317, 0.438, 0.04, a > 0 ? graphite : yellow, 6.53)
    }
  } else {
    round(0, 2.953, 0, 2.443, 0.244, 0.65, 0.046, coat, 6.22)
    box(0, 2.822, 0, 2.237, 0.058, 0.466, graphite, 6.51)
    if (style === 2) {
      // The axle hangs in a pair of bearing straps, with a winch alongside.
      modelPart(3)
      for (const a of signs) box(0.337, 2.619, -0.026 + 0.407 * a, 0.121, 0.436, 0.042, graphite, 6.29)
      cableReel(0.337, 2.409, -0.026, 0.754, near)
      modelPart(4)
      round(-0.579, 2.304, -0.041, 0.731, 0.569, 0.59, 0.078, 0xd8861d, 6.22)
      draw(serviceGrille, -0.58, 2.397, 0.269, 1, 1, 1, carbon, 6.29)
      for (const a of signs)
        rod([-0.754 + a * 0.09, 2.524, 0.01], [-0.754 + a * 0.09, 2.826, 0.01], 0.048, alloy, 1, 8, 6.51)
    } else {
      for (const a of signs) {
        modelPart(a < 0 ? 3 : 4)
        box(a * 0.497, 2.414, -0.094, 0.439, 0.844, 0.236, graphite, 6.5)
        round(a * 0.497, 2.419, 0, 0.83, 0.672, 0.533, 0.068, coat, 6.22)
        round(a * 0.497, 2.417, 0.261, 0.676, 0.512, 0.043, 0.043, graphite, 6.29)
        draw(serviceGrille, a * 0.497, 2.48, 0.287, 1, 1.55, 1, alloy, 6.51)
        box(a * 0.497, 2.252, 0.307, 0.316, 0.046, 0.033, 0xffd994, 3.92)
      }
    }
  }
}

// Two folded surfaces of a heavy race banner with the hems and the white
// racing V sewn into the mesh. Both wind poses share the same anchor
// points at their poles, including the fabric on the back of the gate.
const raceBanner = (() => {
  function weave(wind) {
    // The two sewn halves share their centre seam until it parts.
    const cloth = [[], [], [], []]
    const seam = (i, j, side) => {
      const u = i / 9,
        hang = 1 - u * u
      const v = [0, 0.047, 0.093, 0.149 + 0.433 * abs(u), 0.351 + 0.433 * abs(u), 0.936, 1][j]
      const belly =
        (0.077 + 0.123 * wind) * (1.26 - 0.449 * v) +
        0.041 * sin(u * 9.81 + v * 1.92 + wind * 2.9) +
        0.007 * sin(u * 26 - v * 5)
      return [1.226 * u, 1.836 + v * 1.005 - 0.107 * hang + 0.019 * wind * hang, hang * belly + 0.012 * side]
    }
    for (let i = -9; i < 9; i++)
      for (let j = 0; j < 6; j++) {
        const out = cloth[(i < 0 ? 0 : 2) + (j % 2)]
        const a = seam(i, j, 1),
          b = seam(i + 1, j, 1),
          c = seam(i + 1, j + 1, 1),
          d = seam(i, j + 1, 1)
        const e = seam(i, j, -1),
          f = seam(i + 1, j, -1),
          g = seam(i + 1, j + 1, -1),
          h = seam(i, j + 1, -1)
        quad(out, a, b, c, d)
        quad(out, f, e, h, g)
        if (!j) quad(out, a, e, f, b)
        if (j === 5) quad(out, d, c, g, h)
        if (i === -9) quad(out, e, a, d, h)
        if (i === 8) quad(out, b, f, g, c)
      }
    return cloth
  }
  const loose = weave(-1),
    tight = weave(1)
  return loose.map((data, i) => mesh(data, tight[i]))
})()
function pisteGate(h, style, near) {
  const timber = style === 1,
    coat = timber ? 0x85422f : style ? 0xb82217 : 0x126e98
  const wind = skyState.front?.gust || 0
  for (const a of signs) {
    const x = 1.223 * a
    if (timber) {
      box(x, 1.281, 0, 0.132, 3.076, 0.22, 0x764431, 3.04)
      box(x, 1.329, 0, 0.146, 0.192, 0.232, 0xe46917, 1.93)
      box(x, 0.508, 0, 0.179, 1.11, 0.276, 0x364654, 6.29)
    } else {
      cyl(x, 1.466, 0, 0.086, 3.11, 0x22364b, 1, 8, 6.52)
      cyl(x, 0.734, 0, 0.153, 1.414, coat, 1, 8, 3.68)
      cyl(x, 1.188, 0, 0.165, 0.155, cream, 1, 8, 1.94)
      for (const v of [1.87, 2.79]) cyl(x, v, 0, 0.118, 0.079, alloy, 1, 8, 6.52)
    }
    draw(softPuff, x, 0.028, 0, 0.313, 0.278, 0.537, 0xf2f9ff, 2.69)
  }
  if (!timber) {
    const flex = 0.5 + (0.197 + 0.137 * wind) * sin(3.5 * time + h.s) + 0.129 * sin(7.73 * time + 0.613 * h.s)
    for (let j = 0; j < 4; j++) {
      modelPart(j < 2 ? 1 : 2)
      draw(raceBanner[j], 0, 0, 0, 1, 1, 1, j % 2 ? 0xfff4db : coat, j % 2 ? 1.93 : 3.68, flex)
    }
  } else {
    for (let j = 0; j < 4; j++) {
      modelPart(j + 1)
      round(0, 1.874 + 0.238 * j, 0.118, 2.562, 0.233, 0.132, 0.022, [0x875039, 0x7f432a, 0x996040, 0x603a26][j], 3.04)
    }
    modelPart(1)
    round(0, 1.811, 0.117, 2.554, 0.121, 0.157, 0.033, 0x543627, 3.04)
    modelPart(4)
    round(0, 2.711, 0.092, 2.62, 0.141, 0.321, 0.054, 0x433637, 6.29)
    modelPart(5)
    for (let j = -2; j <= 2; j++)
      draw(softPuff, j * 0.479, 2.779, 0.098, 0.748, 0.196 + 0.039 * cos(j + h.s), 0.424, 0xe3f4ff, 2.69)
    modelPart(6)
    round(0, 2.236, 0.204, 1.045, 0.802, 0.07, 0.08, 0xa43b1a, 6.24)
    for (const a of signs) {
      modelPart(6)
      draw(routeChevron, 0, 2.219 + a * 0.146, 0.254, 0.814, 0.76, 1, cream, 1.92)
      modelPart(a < 0 ? 7 : 8)
      for (let j = 0; j < 2; j++)
        cyl(a * (0.837 + 0.192 * j), 2.554, 0.244, 0.062, (0.233 + 0.16 * j) * near, ice, 0.14, 6, 2.69)
      if (near)
        for (const y of [1.916, 2.499]) {
          modelPart(y < 2 ? 1 : 4)
          rod([1.199 * a, y, 0.166], [1.199 * a, y, 0.225], 0.058 * near, alloy, 1, 8, 6.51)
        }
    }
  }
}
function pisteJump(style, near) {
  function cap(x, y, z, w, h, d) {
    const detail = geomLevel(abs(M[11]) / min(0.52 * w, 1), 3, 11, 35)
    drawLOD(packedSnow, detail, x, y, z, w, h, d, 0xe5f3ff, 2.69)
  }
  if (style === 0) {
    // A dark ledge breaking through the wind slab.
    modelPart(1)
    boulder(-0.313, 0.19, 0, 1.463, 0.953, 0.868, 0x43465b)
    modelPart(3)
    boulder(0.508, 0.19, -0.039, 1.091, 0.862, 0.739, 0x545c68)
    modelPart(4)
    cap(-0.26, 0.548, -0.018, 1.714, 0.447, 0.862)
    modelPart(6)
    cap(0.51, 0.532, 0, 1.101, 0.368, 0.739)
  } else if (style === 1) {
    // A stripped trunk held across the fall line by a pair of cut limbs.
    modelPart(1)
    rod([-1.091, 0.331, -0.043], [1.109, 0.401, 0.061], 0.664, 0x754432, 0.813, 12, 3.03)
    modelPart(4)
    rod([0.17, 0.36, 0.217], [0.408, 0.533, 0.396], 0.143, 0x503120, 0.64, 8, 3.03)
    rod([0.385, 0.517, 0.38], [0.448, 0.621, 0.457], 0.078, 0xba9562, 0.71, 8, 3.03)
    for (const a of signs) {
      modelPart(a < 0 ? 2 : 3)
      rod([0.541 * a, 0.358, 0.148], [0.674 * a, 0.32, 0.34], 0.226, 0x82573c, 0.81, 8, 3.04)
      if (near) rod([0.656 * a, 0.325, 0.32], [0.697 * a, 0.313, 0.382], 0.161 * near, 0xc0865d, 0.83, 8, 3.04)
    }
    modelPart(5)
    cap(0.023, 0.633, -0.041, 2.113, 0.292, 0.543)
  } else {
    // A rescue sled with its brake down. The rolled stretcher and the
    // medical pack are lashed to the two crossbars of the litter.
    for (const a of signs) {
      modelPart(1)
      rod([-0.892, 0.051, a * 0.28], [0.892, 0.051, a * 0.28], 0.071, alloy, 1, 8, 6.52)
      for (const b of signs) rod([b * 0.866, 0.051, a * 0.28], [b * 1.127, 0.341, a * 0.28], 0.061, alloy, 1, 8, 6.51)
      modelPart(a < 0 ? 3 : 4)
      box(a * 0.792, 0.028, 0, 0.08, 0.263, 0.68, carbon, 6.29)
    }
    modelPart(1)
    round(0, 0.303, 0, 2.116, 0.317, 0.694, 0.132, 0xcb3615, 6.22)
    modelPart(2)
    rod([-0.887, 0.655, 0], [0.911, 0.655, 0], 0.399, 0x184454, 1, 14, 3.68)
    for (const a of signs) {
      round(0.641 * a, 0.662, 0, 0.083, 0.432, 0.454, 0.036, 0xe3911b, 3.68)
      if (near) box(a * 0.641, 0.634, 0.229, 0.096, 0.08 * near, 0.025, alloy, 6.51)
    }
    modelPart(5)
    round(0, 0.486, 0.531, 0.792, 0.482, 0.396, 0.102, 0xcc3613, 3.68)
    box(0, 0.49, 0.74, 0.259, 0.085, 0.028, cream, 1.93)
    box(0, 0.49, 0.756, 0.085, 0.259, 0.013, cream, 1.93)
    if (near) {
      for (const a of signs) box(0.123 * a, 0.739, 0.529, 0.044 * near, 0.065, 0.051, carbon, 6.29)
      round(0, 0.773, 0.529, 0.285, 0.045 * near, 0.051, 0.02, carbon, 6.29)
    }
  }
  for (const a of signs) {
    // Low avalanche probes mark the two edges even in deep shadow.
    const x = a * 1.184
    modelPart(0)
    cap(0.85 * a, 0.023, 0.011, 0.771, 0.397, 0.937)
    modelPart(a < 0 ? 10 : 11)
    cyl(x, 0.361, 0, 0.091, 0.87, 0xe26411, 1, 8, 1.92)
    cyl(x, 0.674, 0, 0.104, 0.123, cream, 1, 8, 1.93)
  }
}
