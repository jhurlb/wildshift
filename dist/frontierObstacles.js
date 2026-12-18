'use strict'
import {
  PI,
  TAU,
  abs,
  at,
  beam,
  box,
  cos,
  cube,
  cyl,
  draw,
  geomDetail,
  half,
  max,
  min,
  mix,
  prism,
  rod,
  round,
  sin,
  step,
  transform
} from './render.js'
import { drawTrailFir, geomLevel, pebble, softPuff, trailFirs } from './models.js'
import { fanFin, fleck, gullArm, gullBody, gullHand, hull, wing } from './worldModels.js'
import { cliffKite } from './updraft.js'
import { LANE, boat, cream, ink, orange, plane, signs } from './route.js'
import { waveY } from './dynamics.js'
import { mixPoint } from './motion.js'
import { runner } from './rider.js'
import { traffic } from './vehicles.js'
import { linen } from './strand.js'
import { alloy, graphite, oxide } from './crossings.js'
import { headlamps, liveries } from './traffic.js'
import { stageAt } from './stages.js'
import { broadLeaves, iceSlab, mangroveRoots, riverReeds, saltHeap } from './frontierScenes.js'
import { balloonRig } from './balloon.js'
import { modelPart } from './deflection.js'
// Shared with the matching Aura pivots. The high road's feet leave
// room for an outstretched longboard glove in a shallow tuck.
export const roadGatePost = 1.289
export function frontierBirdHeight(i) {
  return i === 7 ? 1.398 : i === 2 ? 1.862 : 1.677
}

// h.s is the scheduled meeting point. Only the approach and waterline
// depend on the moving station s. Keep markings, wear and animation
// phases tied to this particular obstacle through boosts and rewinds.
export const wildHazard = (() => {
  const safety = 0xef6a24,
    brass = 0xe6ab46,
    cedar = 0x76503b,
    rope = 0xdab787
  const stoneBlue = 0x6b919d,
    deepIce = 0x487989
  const heads = [0x1e5b65, 0x943f26, 0xad7b35, 0x285176]
  const stripe = [0x166474, 0xaf3922, 0xab6819, 0x446255]
  const wood = [0x8f603d, 0x9b643a, 0x885535]
  const basalt = prism([
    [0.07, 0.54],
    [-0.386, 0.424],
    [-0.5, 0.122],
    [-0.463, -0.31],
    [-0.056, -0.518],
    [0.404, -0.441],
    [0.499, 0.19]
  ])
  // At speed the canopy and banner can become visible before their
  // supports resolve to a pixel. Broaden only the distant posts and
  // fittings. Keep the same centres and clearance within 32 metres.
  function postGauge(limit = 0.24) {
    const u = max(0, -M[11] - 32)
    return step(103, 166, speed) * min(limit, (0.00182 * u * u) / (u + 3))
  }
  // Shared close fittings grow out of a rigid parent as it approaches.
  function shoe(a, x, w, d, c) {
    box(a * x, 0.061, 0, w, 0.139, d, c, 4.12)
    box(a * x, 0.162, 0, 0.656 * w, 0.084, 0.59 * d, alloy, 6.19)
  }
  function cleat(x, y, z, w, c) {
    cyl(x, y + 0.099, z, 0.128 * w, 0.206, c, 1, 8, 6.3)
    rod([x - 0.191 * w, y + 0.198, z], [x + 0.191 * w, y + 0.198, z], 0.084, c, 1, 8, 6.3)
  }
  // The carrier can be worked from either side. The front is open for
  // a fork. Continuous webbing holds the load down across the top.
  function pallet(v, detail) {
    const coat = heads[v % 4]
    for (let j = -1; j <= 1; j++) box(j * 0.849, 0.088, 0, 0.192, 0.195, 1.721, cedar, 3.04)
    box(0, 0.205, 0, 2.093, 0.111, 1.797, 0xa87d52, 3.04)
    for (let j = 0; j < 2; j++) {
      modelPart(j + 1)
      const y = 0.756 + j * 0.986
      round(0, y, 0, 1.944, 0.999, 1.662, 0.107, j === 0 ? coat : wood[v % 3], j ? 3.04 : 4.23)
      for (const a of signs) {
        box(0, y + a * 0.446, 0.835, 1.956, 0.083, 0.048, 0xb6986e, 3.03)
        box(0.937 * a, y, 0.822, 0.097, 0.952, 0.093, 0xdec293, 3.03)
        if (j) beam([0, y - 0.352, 0.866], [a * 0.826, y + 0.353, 0.866], 0.084, 0xbf9564, cube, 0.055, 3.04)
        else for (let i = 1; i < 5; i++) box(a * 0.195 * i, y, 0.825, 0.088, 0.806, 0.069, coat, 4.01)
      }
      if (detail) {
        round(0.088, y + 0.083, 0.88, 0.397 * detail, 0.208, 0.116, 0.011, linen, 4.21)
        for (let n = -1; n <= 1; n++)
          box(0.088, y + 0.086 + n * 0.042, 0.941, (n ? 0.232 : 0.113) * detail, 0.019, 0.007, ink)
      }
    }
    for (const a of signs) {
      for (const b of signs) {
        modelPart((a < 0 ? 3 : 6) + (b > 0))
        box(0.623 * a, 1.216, 0.893 * b, 0.104, 2.129, 0.041, brass, 5.37)
        if (b > 0) for (const y of [0.823, 1.874]) box(0.623 * a, y, 0.917, 0.104, 0.401, 0.013, 0xffce61, 1.88)
        if (b > 0 && detail) round(a * 0.623, 0.536, 0.921, 0.125 * detail, 0.135, 0.041, 0.022, graphite, 6.31)
      }
      modelPart(a < 0 ? 5 : 8)
      box(a * 0.623, 2.261, 0, 0.104, 0.032, 1.81, brass, 5.37)
    }
  }
  function pipes(v, detail) {
    box(0, 0.072, 0, 2.249, 0.158, 0.896, 0x795336, 3.03)
    for (let j = 0; j < 2; j++) {
      modelPart(j + 1)
      const y = 0.289 + 0.261 * j,
        c = j ? heads[v % 4] : 0x515c61
      rod([-1.137, y, 0], [1.137, y, 0], 0.293, c, 1, 12, 4.21)
      for (let a of signs) {
        rod([a * 1.137, y, 0], [a * 1.149, y, 0], 0.216, ink, 1, 10)
        rod([a * 0.842, y, 0], [a * 1.036, y, 0], 0.314, brass, 1, 12, 1.88)
      }
    }
    for (let a of signs) {
      modelPart(a < 0 ? 3 : 4)
      // A reflective edge on the carrier distinguishes its low, flat
      // silhouette from the webbing of a stacked load.
      box(a * 0.55, 0.085, 0.448, 0.986, 0.101, 0.017, safety, 1.88)
      // The buckle follows the outside of the pipe bundle.
      for (const b of signs) round(0.676 * a, 0.401, b * 0.169, 0.085, 0.616, 0.038, 0.016, safety, 5.34)
      round(0.676 * a, 0.711, 0, 0.085, 0.037, 0.364, 0.018, safety, 5.34)
      if (detail) box(a * 0.676, 0.164, 0.203, 0.123 * detail, 0.103, 0.062, alloy, 6.3)
    }
  }
  function hoist(v, detail) {
    const c = v % 2 ? 0xc98125 : 0xcd4e2b,
      extra = postGauge()
    for (const a of signs) {
      shoe(a, 1.115, 0.342, 0.956, ink)
      box(a * 1.115, 1.235, 0, 0.173 + extra, 2.241, 0.204, c, 6.18)
      for (const b of signs) {
        beam([a * 1.115, 0.213, b * 0.411], [a * 1.115, 1.316, b * 0.064], 0.081, c)
        if (detail) cyl(a * 1.115, 0.126, b * 0.342, 0.195 * detail, 0.214, ink)
      }
      beam([a * 1.115, 1.613, 0], [a * 0.727, 2.27, 0], 0.115, c)
      box(a * 1.115, 1.384, 0.105, 0.174 + extra, 0.221, 0.028, linen, 1.88)
    }
    modelPart(1)
    box(0, 2.412, 0, 2.597, 0.361, 0.288, c, 4.2)
    box(0, 2.412, 0.146, 2.588, 0.268, 0.01, brass, 1.89)
    for (let a of signs)
      for (let j = 0; j < 3; j++)
        at(a * (0.633 + 0.217 * j), 2.414, 0.155, 0, 0, a * 0.396, () => {
          box(0, 0, 0, 0.098, 0.274, 0.026, 0x292a29, 4.12)
        })
    for (let j of signs) box(0, 2.414 + 0.158 * j, 0, 2.604, 0.061, 0.412, graphite, 6.19)
    modelPart(2)
    const x = 0.188 * sin(v * 3.92)
    round(x, 2.179, 0, 0.649, 0.451, 0.496, 0.074, brass, 4.24)
    for (const j of signs) {
      rod([x + j * 0.19, 2.266, 0.222], [x + j * 0.19, 2.266, 0.293], 0.153, ink, 1, 10)
      beam([x + j * 0.196, 2.177, 0.262], [x, 2.014, 0.262], 0.082, ink, cube, 0.04)
    }
  }
  function laneWorks(high, v, detail) {
    // Weighted temporary delineators around a road maintenance bay.
    const y = high ? 2.153 : 0.448,
      post = high ? roadGatePost : 1.082,
      c = v % 2 ? 0xd34822 : 0xc75627,
      extra = high ? postGauge() : 0
    for (const a of signs) {
      modelPart(a < 0 ? 2 : 3)
      shoe(a, post, high ? 0.239 : 0.361, 0.734, graphite)
      cyl(a * post, y * 0.5 + 0.14, 0, 0.115 + extra, y + 0.11, 0x596163, 1, 8, 6.27)
      if (high)
        for (let j = 0; j < 3; j++)
          cyl(a * post, 0.641 + j * 0.311, 0, 0.131 + extra, 0.161, j === 1 ? cream : c, 1, 8, 1.88)
    }
    modelPart(1)
    box(0, y, 0, high ? 2.581 : 2.474, 0.496, 0.206, linen, 4.31)
    for (let j = -2; j <= 2; j++)
      at(0.467 * j, y, 0.115, 0, 0, j < 0 ? 0.647 : -0.647, () => box(0, 0, 0, 0.194, 0.493, 0.042, c, 1.9))
    for (const a of signs) {
      box(0, y + 0.241 * a, 0, high ? 2.603 : 2.496, 0.066, 0.231, graphite)
      if (high) {
        modelPart(a < 0 ? 4 : 5)
        round(post * a, y + 0.319, 0, 0.232, 0.172, 0.198, 0.052, ink)
        round(post * a, y + 0.412, 0, 0.171, 0.116, 0.153, 0.047, brass, 1.87)
        modelPart(1)
      }
      if (detail) box(0.568 * a, y + 0.241, 0.12, 0.244 * detail, 0.049, 0.019, 0xbfcbd0, 4.23)
    }
  }
  function barrow(v, detail) {
    // A low wheeled tray outside the fruit stalls.
    const color = [0xd34020, 0x92b132, 0xea9923][v % 3]
    for (let a of signs) {
      modelPart(a < 0 ? 35 : 36)
      rod([a * 0.741, 0.136, -0.341], [a * 0.741, 0.136, 0.421], 0.283, ink, 1, 10, 4.12)
      rod([a * 0.741, 0.136, 0.422], [a * 0.741, 0.136, 0.438], 0.134, alloy)
      modelPart(0)
      box(a * 0.997, 0.394, 0, 0.112, 0.349, 0.852, cedar, 3.03)
      box(0, 0.352, 0.388 * a, 2.094, 0.218, 0.094, 0xdba15a, 3.03)
      box(a * 0.713, 0.363, 0.439, 0.128, 0.243, 0.028, 0xe4cda5, 1.9)
    }
    // Passive reflectors still catch the rider's light in a power cut.
    box(0, 0.367, 0.44, 1.213, 0.134, 0.023, 0xf9ba54, 1.9)
    box(0, 0.28, 0, 2.053, 0.117, 0.803, cedar, 3.04)
    for (let j = -4; j <= 4; j++)
      for (let k of signs) {
        const y = 0.488 + 0.032 * cos(j * 4 + v * k)
        modelPart(13 + 2 * j + (k > 0))
        draw(pebble, j * 0.204, y, 0.159 * k, 0.259, 0.306, 0.279, k > 0 ? color : 0xe09124, 4.03)
        if (k > 0 && detail)
          rod([j * 0.204, y + 0.097, 0.159], [j * 0.204 + 0.063 * detail, y + 0.178, 0.159], 0.025 * detail, 0x345428)
      }
  }
  function awning(v, detail) {
    const c = stripe[v % 4],
      extra = postGauge()
    for (const a of signs) {
      shoe(a, 1.254, 0.252, 1.041, 0x523525)
      for (const b of signs)
        rod([a * 1.254, 0.12, b * 0.366], [a * 1.254, 2.138 - 0.086 * b, b * 0.42], 0.087 + extra, cedar, 1, 7, 3.04)
      rod([a * 1.254, 0.781, 0.384], [a * 1.254, 1.073, 0.393], 0.105 + extra, linen, 1, 7, 1.9)
      if (detail) beam([1.254 * a, 1.178, 0.363], [1.254 * a, 1.956, -0.398], 0.049 * detail, cedar)
    }
    for (const b of signs) {
      modelPart(b < 0 ? 2 : 1)
      rod([-1.31, 2.122 - 0.087 * b, b * 0.441], [1.31, 2.122 - 0.087 * b, b * 0.441], 0.111, cedar, 1, 8, 3.03)
    }
    for (let j = -4; j <= 4; j++) {
      modelPart(j + 7)
      const x = j * 0.301,
        color = j % 2 ? linen : c
      at(x, 2.213, 0, 0.193, 0, 0, () => box(0, 0, 0, 0.3, 0.089, 1.164, color, 3.63))
      round(x, 1.948, 0.552, 0.301, 0.328 + 0.027 * cos(v + 2 * j), 0.061, 0.112, color, 3.63)
    }
    for (let a of signs) {
      modelPart(7 + a)
      round(0.283 * a, 1.724, 0.555, 0.123, 0.303, 0.061, 0.059, c, 3.63)
    }
  }
  // A cross-current seam gathers against the obstruction. Use the
  // actual wave surface, including the drop through the spillway.
  function wash(h, s, radius, near) {
    if (!near) return
    for (const a of signs) {
      let last
      for (let j = 0; j <= 6; j++) {
        const u = j / 6,
          phase = 14 * u - time * 5 + h.s
        const x = a * radius * (0.694 + 0.398 * sin(u * 2.03)) + 0.045 * sin(phase)
        const z = 0.725 - 1.812 * u
        const p = [x, waveY(x + h.l * LANE, s - z, time) + 0.045 + 0.027 * sin(phase), z]
        if (last) rod(last, p, near * (0.162 - 0.139 * u), 0xc6e4e2, 0.81, 5, 1.805)
        last = p
      }
    }
  }
  function sluice(v, detail) {
    // Seat the armoured gate on its low waterline footing.
    box(0, 0.023, 0, 1.691, 0.312, 1.744, 0x495a50, 6.08)
    modelPart(1)
    box(0, 1.073, 0, 1.674, 1.789, 1.727, 0x687d75, 6.17)
    box(0, 2.046, 0, 1.824, 0.223, 1.859, 0x9da294, 6.07)
    box(0, 1.124, 0.867, 1.311, 1.614, 0.188, 0x333b38, 4.12)
    for (const a of signs) {
      modelPart(1)
      box(0.527 * a, 1.119, 0.969, 0.196, 1.632, 0.073, brass, 1.89)
      if (detail)
        for (let j = 0; j < 4; j++)
          box(0.734 * a, 1.832 - j * 0.233, 0.871, 0.168, 0.057 * detail, 0.071, j === 1 ? oxide : cream)
      // Reflective bands wrap each fender and show the direction of roll.
      modelPart(a < 0 ? 2 : 3)
      round(a, 0.584, 0, 0.311, 1.711, 1.131, 0.091, graphite, 4.12)
      for (const y of [0.481, 1.233]) round(a, y, 0, 0.329, 0.13, 1.151, 0.045, y > 1 ? brass : cream, 1.83)
      modelPart(a < 0 ? 4 : 5)
      cleat(0.46 * a, 2.156, 0.031, 0.921, 0x544438)
      if (detail) {
        modelPart(a < 0 ? 6 : 7)
        rod([0.264 * a, 0.511, 1.054], [0.264 * a, 2.216, 0.924], 0.062 * detail, alloy)
        rod([0.264 * a, 0.556, 1.053], [0.264 * a, 0.556, 0.92], 0.06 * detail, graphite)
      }
    }
    if (detail)
      for (let j = 0; j < 6; j++) {
        modelPart(8 + j)
        const y = 0.659 + 0.303 * j,
          z = 1.044 - 0.024 * j
        rod([-0.271, y, z], [0.271, y, z], 0.046 * detail, alloy)
      }
    modelPart(14) // the wash around the footing
  }
  function snag(v, detail) {
    const side = v % 2 ? 1 : -1
    draw(pebble, 0, 0.178, 0, 2.09, 1.477, 2.066, 0x544c3b, 3.45)
    draw(mangroveRoots, 0, -0.011, 0, 0.468, 0.678, 0.504, 0x694635, 3.03)
    const fork = [side * 0.121, 2.227, -0.086]
    modelPart(1)
    rod([0, 1.225, 0], fork, 0.668, cedar, 0.517, 8, 3.04)
    // The flood peeled the upstream bark. A bromeliad grows in the fork.
    rod([0.012 * side, 1.304, 0.215], [0.046 * side, 1.642, 0.184], 0.094, 0xeebf83, 2.326, 7, 3.04)
    rod([0.046 * side, 1.642, 0.184], [0.077 * side, 2.182, 0.103], 0.241, 0xf7d099, 0.173, 7, 3.04)
    for (const a of signs) {
      const eye = [a * 0.084, 2.199, 0.094]
      rod(eye, [a * 0.544, 2.461, 0.111], 0.147, 0x818934, 0.09, 5, 3.51)
      rod(eye, [a * 0.198, 2.638, 0.156], 0.193, a < 0 ? 0xcd4b27 : 0xf47a2b, 0.16, 6, 3.51)
      if (detail) rod(eye, [a * 0.412, 2.234, 0.429], 0.139 * detail, 0x868d42, 0.12, 5, 3.51)
    }
    for (let a of signs) {
      const live = a === side
      const limb = [a * 0.522, live ? 3.976 : 2.842, 0.124 * a]
      modelPart(live ? 2 : 3)
      rod(fork, limb, live ? 0.334 : 0.246, 0x835135, 0.61, 7, 3.04)
      if (live) {
        const stem = [-0.133 * a, 3.387, 0.091]
        modelPart(4)
        rod([a * 0.277, 2.918, 0.013], stem, 0.157, cedar, 0.39, 7, 3.03)
        modelPart(2)
        draw(softPuff, a * 0.351, 4.011, 0.112, 1.527, 0.976, 1.823, 0x3c522b, 2.678)
        draw(broadLeaves, a * 0.084, 4.016, 0.174, 1.91, 1.06, 1.733, 0x829b45, 3.51)
        modelPart(4)
        draw(broadLeaves, ...stem, 1.21, 0.617, 1.119, 0x677b38, 3.51)
        modelPart(2)
        if (detail) rod(limb, [a * 0.762, 3.258, -0.166], 0.039 * detail, 0x708332, 0.482, 5, 3.04)
      } else {
        rod(limb, [a * 0.567, 2.963, 0.154 * a], 0.151, 0xe2bb81, 0.271, 6, 3.03)
        rod(limb, [a * 0.453, 2.926, 0.168 * a], 0.097, 0xbe9059, 0.104, 5, 3.03)
      }
      modelPart(0)
      draw(riverReeds, a * 0.651, 0.243, 0.21 * a, 0.905, 0.925, 0.821, 0x859041, 3.51)
    }
  }
  function moored(h, s, detail) {
    // Share the open helm with Bay launches under way. Moored fishing
    // boats have a closed cabin and a line over the bow.
    boat(h, s, !!h.drive)
    if (h.drive) return
    // Fenders hang from the rail. The anchor warp disappears into the
    // estuary below the bow and never extends across another lane.
    at(0, 0.28 + waveY(h.l * LANE, s, time), 0, 0.032 * sin(3 * time + h.s), 0, 0.043 * sin(2.6 * time + h.s), () => {
      for (const a of signs) {
        rod([a * 0.919, 0.957, 0.64], [a * 1.053, 0.217, 0.653], 0.029, rope)
        rod([a * 1.018, 0.568, 0.651], [a * 1.062, 0.106, 0.653], 0.183, orange, 1, 10, 3.16)
        if (detail) rod([a * 1.037, 0.375, 0.65], [a * 1.048, 0.279, 0.65], 0.195 * detail, cream)
      }
      rod([0, 1.045, 1.908], [0.117, 0.341, 2.076], 0.036, rope)
      rod([0.117, 0.341, 2.076], [0.292, -0.691, 2.173], 0.036, rope)
    })
  }
  function waterLine(i, h, s, v, detail) {
    const fling = h.fling
    const x = h.l * LANE,
      y = waveY(x, s, time)
    const roll = 0.529 * (waveY(x + 0.93, s, time) - waveY(x - 0.93, s, time))
    at(0, y, 0, 0.057 * sin(h.s + 2.49 * time), 0, roll, () => {
      if (i === 2) {
        // A waterlogged limb. Leave the two fresh breaks above the water.
        const dir = v % 2 ? 1 : -1
        // At contact only, cut the bark and its pale scar on the same
        // plane. Match both diameters so the taper has no step at the break.
        function branch(p, q, w, c, taper, n, g) {
          if (!fractureFrames) return rod(p, q, w, c, taper, n, g)
          const u = p[0] / (p[0] - q[0]),
            mid = mixPoint(p, q, u),
            neck = mix(1, taper, u)
          modelPart(1)
          rod(p, mid, w, c, neck, n, g)
          modelPart(2)
          rod(mid, q, w * neck, c, taper / neck, n, g)
        }
        branch([-1.168, 0.071, 0], [1.126, 0.161, 0], 0.646, 0x966239, 0.782, 11, 3.03)
        branch([-0.476, 0.174, 0.221], [0.544, 0.259, 0.189], 0.217, 0xf4c988, 0.82, 8, 3.04)
        for (const a of signs) {
          const y = 0.116 + a * 0.045
          modelPart(a < 0 ? 1 : 2)
          rod([a * 1.082, y, 0], [a * 1.186, y, 0], a < 0 ? 0.461 : 0.393, 0xb28453, 0.914, 9, 3.04)
          at(a * 0.583, 0.21 + 0.062 * a, 0.219 - 0.033 * a, 0, 0, 0.055 * a, () => {
            draw(fleck, 0, 0, 0, 0.762, 0.181, 0.157, 0xffde98, 3.04)
          })
          modelPart(a < 0 ? 3 : 4)
          const tip = [0.774 * a, 0.414 - 0.052 * a * dir, -0.039]
          rod([0.516 * a, 0.139, 0.048], tip, 0.225, cedar, 0.764, 7, 3.03)
          rod(tip, [0.842 * a, tip[1] + 0.064, 0.04], 0.157, 0xffdc9b, 0.561, 6, 3.04)
          modelPart(a < 0 ? 1 : 2)
          rod(
            [a * 0.319, 0.116 + 0.012 * a, 0],
            [a * 0.445, 0.116 + 0.015 * a, 0],
            a < 0 ? 0.626 : 0.591,
            0xc19b6c,
            0.978,
            9,
            3.04
          )
          modelPart(a < 0 ? 3 : 4)
          if (detail) draw(riverReeds, 0.471 * a, 0.291, -0.02, 0.533, 0.181 * detail, 0.529, 0x8a9929, 3.51)
        }
      } else if (i === 3) {
        // The net drums are tethered by lines below their floats.
        if (!fling) rod([-1.099, 0.088, 0], [1.099, 0.088, 0], 0.076, rope)
        for (let a of signs) {
          const frame = M
          if (fling) ((M = transform(...fling(a, a * 0.523, 0, 0))), (M = transform(-a * 0.523, 0, 0)))
          const c = a < 0 ? 0x9d4226 : 0xb5752d
          rod([a * 0.121, 0.178, 0], [a * 0.926, 0.178, 0], 0.633, c, 0.873, 12, 3.14)
          for (const j of [0.235, 0.73])
            rod([a * j, 0.178, 0], [a * (j + 0.127), 0.178, 0], 0.664, 0xffe2aa, 1, 12, 1.89)
          draw(pebble, a * 1.061, 0.136, 0, 0.397, 0.462, 0.401, safety, 1.88)
          if (!fling) rod([a * 0.956, 0.118, 0], [a * 0.911, -0.667, -0.162], 0.054, rope)
          if (detail)
            for (let j = -2; j <= 2; j++)
              rod(
                [a * 0.17, 0.16 + 0.125 * j, 0.283 - 0.026 * j * j],
                [a * 0.814, 0.16 + 0.109 * j, 0.267 - 0.025 * j * j],
                0.031 * detail,
                rope
              )
          M = frame
        }
      } else {
        if (!fling) rod([-1.1, 0.158, 0], [1.1, 0.158, 0], 0.152, graphite)
        for (let j = -1; j <= 1; j++) {
          const x = j * 0.749,
            frame = M
          if (fling) ((M = transform(...fling(j, x, 0, 0))), (M = transform(-x, 0, 0)))
          rod([x - 0.347, 0.164, 0], [x + 0.347, 0.164, 0], 0.669, j ? oxide : brass, 1, 12, 3.16)
          for (let a of signs)
            rod([x + a * 0.167, 0.164, 0], [x + a * 0.291, 0.164, 0], 0.69, j ? brass : ink, 1, 12, 1.89)
          M = frame
        }
        if (!fling)
          for (let a of signs) {
            rod([a * 1.062, 0.168, 0], [a * 1.201, -0.756, -0.321], 0.071, graphite)
            if (detail) rod([a * 1.067, 0.17, 0], [a * 1.123, 0.17, 0], 0.384 * detail, alloy)
          }
      }
    })
  }
  // The flight path uses the meeting point, not the moving world Z,
  // as its phase seed. Fold the primaries into a glide over the cockpit.
  function birdPass(i, h, s, detail) {
    const t = time + h.s,
      near = step(4 + 0.313 * (speed + 9), 2.7, abs(s - D))
    if (i === 7) {
      // A solitary raptor rides the canyon wall, then folds its wings
      // beneath a climbing pilot. Keep its shoulders visible at dusk.
      const dive = near * step(2.725, 0.79, abs(h.l * LANE - runner.x)) * step(0.008, 0.426, runner.jump)
      const warm = h.variant % 2
      at(
        0,
        frontierBirdHeight(i) - 0.438 * dive,
        0,
        0.107 * (1 - near),
        0.076 * sin(t),
        0.177 * sin(t * 1.1) * (1 - near),
        () => {
          cliffKite(t, warm ? 0x573420 : 0x362e36, warm ? 0xf1b972 : 0xffdaa1, detail, near)
        },
        0.974
      )
      return
    }
    // The raft and kayak sit lower than the fan cage. Level the gull
    // at the helmet of each upright rider, clear of a tucked one.
    const y = mix(2.316 + 0.093 * sin(h.s + time * 2), frontierBirdHeight(i), near)
    const body = i === 2 ? 0xe9dec5 : 0xe4e5dd,
      pinion = 0x313b49
    const stroke = t * 6.53,
      strokeSize = 1 - 0.934 * near
    const inner = 0.226 + 0.415 * sin(stroke) * strokeSize,
      outer = -0.266 + 0.353 * sin(stroke - 0.855) * strokeSize
    at(
      0,
      y,
      0,
      0,
      0.129 * sin(t * 1.73) * strokeSize,
      0.116 * sin(t) * strokeSize,
      () => {
        hull(gullBody, body, 5.37)
        draw(fleck, 0, 0.136, 0.389, 0.374, 0.351, 0.387, 0xfff5d5, 5.37)
        rod([0, 0.132, 0.484], [0, 0.093, 0.723], 0.118, 0xe9ad49, 0.296, 8)
        for (const a of signs) {
          if (detail) draw(fleck, a * 0.149, 0.177, 0.462, 0.087 * detail, 0.058 * detail, 0.111, ink)
          at(0, 0.039, 0, 0, 0, a * inner, () => {
            at(0, 0, 0, 0, 0, 0, () => wing(gullArm, a, body, 5.37), 1, 1.44, 1.171)
            draw(fleck, 0.397 * a, 0.013, 0.226, 0.524, 0.143, 0.171, 0xfff6e0, 5.37)
            at(a * 0.696, 0, -0.028, 0.091 * cos(stroke) * strokeSize, 0, a * outer, () => {
              wing(gullHand, a, pinion, 5.37)
              draw(fleck, 0.121 * a, -0.009, -0.031, 0.139, 0.056, 0.338, 0x647082, 5.37)
              if (detail)
                for (let j = 0; j < 5; j++)
                  at(a * (0.218 + 0.062 * j), -0.007, -0.211 - 0.023 * j, 0, -a * (0.61 + 0.119 * j), 0, () => {
                    draw(fleck, 0, 0, -0.061 * detail, 0.101, 0.036, 0.323 * detail, pinion, 5.37)
                  })
            })
          })
          at(0, 0.044, -0.333, 0, -a * 0.296, 0, () =>
            draw(fleck, 0.059 * a, 0, -0.172, 0.26, 0.048, 0.447, 0xa6adb3, 5.37)
          )
        }
      },
      0.922
    )
  }
  // The brine well sits on a salt-encrusted plinth. A handwheel is
  // connected to the valve stem above the two flanged take-offs.
  function brineWell(v, detail, spin = 0) {
    const c = v % 2 ? 0x26777a : 0x97462f
    box(0, 0.176, 0, 1.977, 0.383, 1.347, 0xb4a494, 6.07)
    cyl(0, 0.384, 0, 1.127, 0.104, c, 1, 12, 6.19)
    cyl(0, 0.463, 0, 1.237, 0.143, 0x525e5f, 1, 12, 6.27)
    cyl(0, 0.535, 0, 0.883, 0.026, ink, 1, 12)
    for (const a of signs) {
      cyl(a * 0.954, 0.211, 0, 0.491, 0.668, c, 1, 8, 6.19)
      cyl(a * 0.954, 0.542, 0, 0.537, 0.085, graphite, 1, 8)
      draw(saltHeap, 0.631 * a, -0.136, 0.613, 1.127, 0.587, 0.723, 0xe7ddd7, 3.27)
    }
    modelPart(1)
    cyl(0, 1.144, 0, 1.131, 1.254, c, 0.944, 12, 6.19)
    cyl(0, 1.437, 0, 1.106, 0.163, cream, 0.991, 12, 1.88)
    cyl(0, 1.766, 0, 0.869, 0.026, ink, 1, 12)
    modelPart(2)
    cyl(0, 1.819, 0, 1.237, 0.143, 0x525e5f, 1, 12, 6.27)
    cyl(0, 1.984, 0, 0.377, 0.315, alloy, 1, 10, 6.53)
    rod([0, 2.019, 0.075], [0, 2.019, 0.693], 0.147, graphite)
    modelPart(3)
    const hub = [0, 2.017, 0.671]
    const rim = j => [0.366 * sin((j * PI) / 6 + spin), 2.017 + 0.366 * cos((j * PI) / 6 + spin), 0.671]
    rod([0, 2.017, 0.597], [0, 2.017, 0.753], 0.189, brass, 1, 8, 1.88)
    for (let j = 0; j < 12; j++) {
      rod(rim(j), rim(j + 1), 0.072, 0xea311f, 1, 6)
      if (!(j % 3)) rod(hub, rim(j), 0.047, graphite)
    }
    for (const a of signs) {
      modelPart(a < 0 ? 4 : 5)
      rod([a * 0.472, 0.942, 0], [a * 0.931, 0.942, 0], 0.46, c)
      cyl(a * 0.954, 0.797, 0, 0.493, 0.54, c, 1, 8, 6.19)
      rod([a * 0.632, 0.942, 0], [a * 0.711, 0.942, 0], 0.617, graphite)
      if (detail)
        for (let j = 0; j < 3; j++) {
          modelPart((a < 0 ? 6 : 9) + j)
          cyl(0.548 * a * cos(j * 0.61), 1.917, 0.548 * sin(j * 0.61), 0.071, 0.067 * detail, ink, 1, 6)
        }
    }
  }
  function survey(v, detail) {
    const extra = postGauge(0.193)
    for (const a of signs) {
      const x = a * 1.275
      shoe(a, 1.275, 0.244, 0.844, graphite)
      cyl(x, 1.36, 0, 0.127 + extra, 2.578, 0x9d4430)
      for (let j = 0; j < 3; j++) cyl(x, 0.512 + 0.439 * j, 0, 0.149 + extra, 0.228, cream, 1, 8, 1.89)
      if (detail) for (const b of signs) rod([x, 0.183, b * 0.348], [x, 1.094, 0], 0.034 * detail, ink)
    }
    // Instrument cups turn above the wire, clear of a reefed sail.
    modelPart(2)
    rod([-1.28, 2.147, 0], [1.28, 2.147, 0], 0.086, graphite)
    modelPart(3)
    const post = v % 2 ? -1.275 : 1.275
    at(post, 2.559, 0, 0, 4.319 * time + v, 0, () => {
      for (let j = 0; j < 3; j++) {
        const p = [0.111 * sin((j * TAU) / 3), 0, 0.111 * cos((j * TAU) / 3)]
        rod([0, 0, 0], p, 0.026, graphite)
        draw(fleck, ...p, 0.083, 0.114, 0.084, ink)
      }
    })
    modelPart(1)
    round(0, 1.998, 0, 2.278, 0.374, 0.189, 0.061, 0x194b60, 4.25)
    box(0, 1.847, 0, 2.227, 0.089, 0.241, brass, 1.88)
    for (let j = -2; j <= 2; j++) {
      modelPart(j + 6)
      round(0.436 * j, 1.998, 0.118, 0.386, 0.224, 0.069, 0.037, 0x26384a, 3.84)
    }
    modelPart(1)
    for (let a of signs) {
      box(a * 1.249, 1.672, 0, 0.124, 0.283, 0.134, safety, 1.88)
      if (detail)
        for (let j = 0; j < 3; j++)
          box(a * (0.631 + 0.143 * j), 2.019, 0.162, 0.041 * detail, 0.186, 0.022, alloy, 6.19)
    }
  }
  function fracture(i, low, v, detail) {
    const salt = i === 5,
      winter = i === 10
    const material = winter ? 2.64 : salt ? 3.27 : 3.45
    const colors = winter
      ? [0x92bcca, 0x6198ae, deepIce]
      : salt
        ? [0xd9c7ae, 0xc4b99a, 0xad936a]
        : [0x4a3533, 0x5e4239, 0x644239]
    const top = winter ? 0xecfcff : salt ? 0xfff2d6 : 0x9a593b
    const ground = winter ? 0x72a4ba : salt ? 0x9c815e : 0x403333
    draw(pebble, 0, 0.071, 0, 2.067, 0.571, low ? 1.013 : 1.679, ground, material)
    for (let j = -1; j <= 1; j++) {
      modelPart(j + 2)
      const t = (v + j + 4) * 3.693,
        side = abs(j)
      const y = low ? 0.531 + 0.131 * cos(t) : 2.897 - side * 1.57 + 0.409 * sin(t)
      const w = 0.941 - 0.254 * side,
        depth = (low ? 0.842 : 1.411) - side * 0.223
      const c = colors[(v + j + 1) % 3],
        angle = (winter ? 0.29 : 0.101) * sin(t)
      const x = 0.703 * j,
        z = 0.118 * cos(t)
      if (low || winter) {
        at(x, y * 0.314, z, 0.073 * cos(t), (!low && winter ? 0.283 : 0.097) * sin(t), angle, () => {
          draw(iceSlab, 0, 0, 0, w, 1.047 * y, depth, c, material)
          modelPart(j + 5)
          // Bring the crushed lip over the face of the ridge. A shorter
          // cap disappears into the parent slab from the chase camera.
          draw(iceSlab, 0, 0.398 * y, 0, w * 0.937, 0.318 * y, depth * 1.039, top, winter ? 2.636 : material)
          modelPart(j + 2)
          if (i === 6) {
            const seam = u => {
              const p = x + u * w
              return [u * w, y * (0.158 * sin(4.29 * p + v) + 0.091 * cos(9.17 * p - v)), 0.5 * depth]
            }
            const neck = 0.097 * sin(3.61 * t)
            rod(seam(-0.471), seam(-0.147 + neck), 0.057, 0xe54b1a, 1.413, 5, 3.93)
            rod(seam(-0.147 + neck), seam(0.132 + neck), 0.095, side ? 0xfc7427 : 0xffa031, 0.877, 6, 3.93)
            rod(seam(0.132 + neck), seam(0.468), 0.078, 0xf2591d, 0.283, 5, 3.93)
          } else if (winter) {
            const dir = j || (sin(t) < 0 ? 1 : -1)
            const ice = (u, h) => [dir * u * w, h * y, 0.504 * depth]
            const mid = ice(0.056, 0.018)
            rod(mid, ice(-0.292, -0.164), 0.043, 0xb4efff, 0.283, 6, 2.636)
            rod(mid, ice(0.163, 0.267), 0.062, 0xcaf3ff, 0.348, 6, 2.636)
            if (!side) rod(mid, ice(0.357, 0.119), 0.033, 0xb4efff, 0.441, 5, 2.636)
          }
        })
      } else {
        at(x, -0.171, z, 0, 0, 0.102 * sin(t), () => {
          at(0, 0.5 * y, 0, half, 0.223 * sin(t), 0, () => {
            draw(basalt, 0, 0, 0, w, depth, y, c, 3.45)
            // A fissure follows two facets of the same broken column.
            const crack = (u, h) => [
              (0.07 + u * (u < 0 ? 0.456 : 0.429)) * w,
              (0.54 - abs(u) * (u < 0 ? 0.116 : 0.35)) * depth,
              h * y
            ]
            const dir = sin(t) > 0 ? 1 : -1
            const first = crack(0.472 * dir, -0.304 + 0.07 * cos(t)),
              root = crack(0, -0.194)
            const split = crack(-0.366 * dir, -0.096 + 0.059 * sin(t))
            rod(crack(0.741 * dir, -0.461), first, 0.035, 0xe7571a, 2.071, 6, 3.93)
            rod(first, root, 0.085, 0xff8e29, 1.07, 6, 3.93)
            rod(root, split, 0.094, 0xfc6c1d, 0.714, 6, 3.93)
            rod(split, crack(-0.811 * dir, -0.136 + 0.152 * sin(t)), 0.065, 0xe85b1c, 0.235, 5, 3.93)
            if (!side) {
              const foot = crack(-0.251 * dir, 0.053)
              rod(split, foot, 0.041, 0xe6571b, 0.739, 5, 3.93)
              rod(foot, crack(-0.537 * dir, 0.192), 0.029, 0xe0521b, 0.271, 5, 3.93)
            }
          })
          modelPart(j + 5)
          at(0, y - 0.042, 0, half, 0.223 * sin(t), 0.089 * cos(t), () =>
            draw(basalt, 0, 0, 0, w * 0.962, depth * 0.951, 0.193, top, 3.45)
          )
          modelPart(2)
          if (!side) {
            draw(pebble, 0, 0.281 * y, 0.299, w * 1.194, 0.87 * y, 1.178, 0x633f39, 3.45)
            draw(pebble, -0.171, 0.153 * y, 0.437, w * 0.979, 0.471 * y, 0.996, 0x75513e, 3.45)
          }
        })
      }
      if (detail)
        for (let a of signs) {
          modelPart(7 + (j + 1) * 2 + (a > 0))
          const k = 0.309 * sin(t + a)
          draw(pebble, x + k, 0.096, a * depth * 0.474, 0.373, 0.379 * detail, 0.287, a < 0 ? c : top, material)
        }
    }
  }
  function steamPipe(v, detail) {
    const copper = 0xcb8152
    for (const a of signs) {
      const x = a * 1.073
      draw(pebble, x, 0.087, 0, 0.531, 0.603, 0.855, 0x53433a, 3.45)
      cyl(x, 0.96, 0, 0.298, 1.941, 0x788282, 1, 10, 6.18)
      for (const y of [0.671, 1.931]) cyl(x, y, 0, 0.378, 0.157, y < 1 ? graphite : oxide, 1, 10, 6.28)
      cyl(x, 1.535, 0, 0.316, 0.145, brass, 1, 10, 1.88)
      cyl(x, 2.009, 0, 0.227, 0.021, ink)
    }
    modelPart(1)
    rod([-0.661, 2.166, 0], [0.661, 2.166, 0], 0.468, copper, 1, 12, 6.19)
    for (const a of signs) rod([a * 0.336, 2.166, 0], [a * 0.469, 2.166, 0], 0.484, brass, 1, 12, 1.88)
    for (const a of signs) {
      modelPart(a < 0 ? 2 : 3)
      rod([a * 0.656, 2.166, 0], [a * 1.073, 2.166, 0], 0.468, copper, 1, 12, 6.19)
      cyl(a * 1.073, 2.133, 0, 0.444, 0.289, copper, 1, 10, 6.19)
      cyl(a * 1.073, 2.271, 0, 0.473, 0.157, oxide, 1, 10, 6.28)
      rod([a * 0.601, 2.166, 0], [a * 0.721, 2.166, 0], 0.596, graphite, 1, 12, 6.28)
      if (detail)
        for (let j = -1; j <= 1; j++) {
          modelPart((a < 0 ? 6 : 9) + j)
          box(0.657 * a, 2.166 + 0.137 * j, 0.287 - 0.029 * j * j, 0.099 * detail, 0.061, 0.038, alloy)
        }
    }
    modelPart(4)
    cyl(0, 2.504, 0, 0.153, 0.36, alloy)
    cyl(0, 2.701, 0, 0.374, 0.117, safety)
  }
  function trailTree(snow, v, detail) {
    const h = 4.596 + 0.154 * (v % 3),
      tint = snow ? 0xe2f2f8 : 0x5b623f
    // A broken bank fills the footprint under the overhanging branches.
    draw(softPuff, 0, 0.281, 0, 2.146, 1.672, 1.797, tint, snow ? 2.6 : 3.45)
    draw(pebble, -0.448, 0.593, 0.155, 1.173, 1.541, 1.361, snow ? stoneBlue : 0x4d4335, 3.45)
    modelPart(1)
    // Keep the root pivot and the full crown inside its collision lane.
    const tree = trailFirs[v % 3 === 0 ? 0 : 1],
      level = geomLevel(abs(M[11]), 7, 31, 79)
    at(v % 2 ? 0.173 : -0.173, 0.693, -0.097, 0, 2.399963 * v, 0, () => {
      drawTrailFir(tree, 0.99 / tree.extent, h, level, snow ? 0x1f514a : 0x1e6042, snow)
    })
    for (const a of signs) {
      modelPart(a < 0 ? 2 : 3)
      if (snow) {
        rod([0.071, 1.163, -0.046], [a * 0.806, 0.208, 0.555], 0.337, 0xe1f1fb, 0.632, 7, 2.6)
        draw(pebble, a * 0.47, 0.834, 0.0983, 1.226, 0.929, 1.276, 0xe9f7fe, 2.6)
      } else {
        const root = [0.397 * a, 0.566 + 0.102 * sin(v + 3 * a), 0.671 + 0.062 * a]
        rod([0.071, 1.097, 0.116], root, 0.352, cedar, 0.716, 7, 3.04)
        rod(root, [a * 0.861, 0.114, 0.794], 0.287, cedar, 0.762, 7, 3.04)
        rod([root[0], root[1], root[2] + 0.108], [a * 0.857, 0.126, 0.863], 0.166, 0xe1b77e, 0.231, 7, 3.04)
        if (detail) draw(riverReeds, a * 0.758, 0.151, 0.441, 0.66, 0.661 * detail, 0.637, 0x859445, 3.51)
      }
    }
  }
  function snowBank(v, detail) {
    const c = 0xe3f0fa
    modelPart(2)
    draw(pebble, 0, 0.211, 0, 2.237, 0.781, 1.269, deepIce, 2.64)
    for (const a of signs) {
      const x = 0.437 * a + 0.081 * sin(v)
      modelPart(a < 0 ? 1 : 3)
      draw(pebble, x, 0.153, 0.399, 1.019, 0.578, 0.501, 0x37586c, 2.64)
      modelPart(a < 0 ? 4 : 6)
      draw(softPuff, x + 0.071, 0.394 + 0.044 * a, 0.356, 1.084, 0.298, 0.537, c, 2.6)
    }
    modelPart(5)
    draw(softPuff, 0.136 * cos(v), 0.372, 0.033, 1.927, 0.553, 1.092, c, 2.6)
    for (const a of signs) {
      modelPart(a < 0 ? 7 : 8)
      draw(pebble, a * 0.794, 0.232, 0.018, 0.718, 0.669, 0.947, c, 2.6)
      if (detail) draw(pebble, a * 0.526, 0.199, 0.455, 0.401, 0.389 * detail, 0.313, 0xbacfd9, 2.6)
    }
  }
  function snowBeam(v, detail) {
    const c = v % 2 ? 0x195588 : 0xbf4130,
      extra = postGauge()
    for (const a of signs) {
      draw(pebble, 1.122 * a, 0.064, 0, 0.494, 0.567, 0.674, 0xe0edf3, 2.6)
      cyl(a * 1.122, 1.219, 0, 0.135 + extra, 2.581, c)
      for (let j = 0; j < 3; j++) cyl(1.122 * a, 0.698 + j * 0.359, 0, 0.144 + extra, 0.159, cream, 1, 8, 1.89)
    }
    for (const j of signs) {
      modelPart(j < 0 ? 2 : 3)
      rod([-1.121, 2.101 + 0.248 * j, 0], [1.121, 2.101 + 0.248 * j, 0], 0.061, graphite)
    }
    modelPart(1)
    round(0, 2.103, 0.012, 2.257, 0.52, 0.097, 0.057, c, 3.63)
    for (const a of signs)
      for (let j = -1; j <= 1; j++)
        beam([a * 0.192 + 0.663 * j, 2.219, 0.062], [0.663 * j, 1.996, 0.062], 0.031, linen, cube, 0.094, 1.88)
    modelPart(4)
    if (detail) draw(pebble, -0.239, 2.382, 0, 1.713, 0.102 * detail, 0.196, 0xe7f3fa, 2.6)
  }
  function iceSurvey(detail) {
    const extra = postGauge()
    // A sample truss over the pressure seam on the glacier shortcut.
    for (const a of signs) {
      draw(iceSlab, 1.114 * a, 0.083, 0, 0.406, 0.507, 0.521, 0x5492aa, 2.64)
      rod([1.124 * a, 0.128, 0], [1.124 * a, 2.212, 0], 0.149 + extra, brass, 1, 8, 1.89)
      beam([1.124 * a, 1.337, 0], [0.693 * a, 2.041, 0], 0.094, ink)
      if (detail) for (let j = 0; j < 3; j++) cyl(1.124 * a, 0.544 + j * 0.293, 0, 0.161 + extra, 0.091 * detail, ink)
    }
    for (let y of [1.887, 2.166]) {
      modelPart(y < 2 ? 1 : 2)
      rod([-1.194, y, 0], [1.194, y, 0], 0.127, 0x356578)
    }
    for (let j = -4; j <= 4; j++) {
      modelPart(8 + j)
      beam([0.231 * j, 1.894, 0], [0.231 * j + (j % 2 ? 0.223 : -0.221), 2.167, 0], 0.089, cream, cube, 0.076, 1.88)
    }
    modelPart(3)
    round(0, 2.013, 0.026, 0.559, 0.511, 0.277, 0.113, oxide)
    cyl(0, 2.276, 0, 0.279, 0.116, alloy)
    box(0, 2.011, 0.163, 0.346, 0.091, 0.041, 0xb4faf9, 1.86)
  }
  function fishRack(v, detail) {
    const extra = postGauge()
    for (const a of signs) {
      for (const b of signs)
        rod([a * 1.114, -0.063, 0.469 * b], [a * 1.114, 2.279, -0.105 * b], 0.129 + extra, cedar, 0.883, 7, 3.03)
      // Pale rope coils bind the crossed legs of the drying rack.
      cyl(a * 1.114, 1.825, 0, 0.221 + extra, 0.224, rope, 1, 8, 3.04)
    }
    for (const a of signs) {
      modelPart(a < 0 ? 1 : 2)
      rod([0, 2.083, 0], [a * 1.286, 2.083, 0], 0.206, 0x9f6f4a, 1, 8, 3.03)
      draw(pebble, a * 0.662, 2.173, -0.013, 1.167, 0.118, 0.209, 0xcbe0e4, 2.636)
    }
    for (let j = -4; j <= 4; j++) {
      modelPart(7 + j)
      const x = j * 0.217
      at(x, 2.08, 0, 0.041 + 0.129 * sin(time * 2 + j), 0.406 * sin(v + j), 0.077 * cos(v + j * 3), () => {
        rod([0, 0.024, 0], [0, -0.149, 0], 0.024, rope)
        const c = (v + j) % 2 ? 0xf4b067 : 0xe0ddca
        draw(pebble, 0, -0.244, 0, 0.174, 0.271, 0.077, c, 5.4)
        if (detail) draw(fanFin, 0, -0.109, 0.003, 0.352 * detail, 0.327, 0.066, 0xb96a37, 5.4)
      })
    }
  }
  function timber(high, v, detail) {
    const y = high ? 2.13 : 0.288,
      extra = high ? postGauge() : 0
    if (high)
      for (const a of signs) {
        rod([a * 1.105, -0.097, -0.111], [a * 1.059, 2.447, -0.064], 0.203 + extra, cedar, 0.717, 8, 3.03)
        rod([a * 1.062, 1.548, -0.067], [a * 1.069, 2.369, 0.418], 0.141, 0x705038, 0.772, 7, 3.04)
        draw(pebble, a * 1.079, 0.069, -0.024, 0.54, 0.651, 0.751, 0x525e39, 3.45)
      }
    modelPart(1)
    at(0, y, high ? 0.128 : 0, 0, 0.068 * cos(v), 0.046 * sin(v), () => {
      rod([-1.292, 0, 0], [1.26, 0, 0], 0.612, 0x926142, 0.872, 11, 3.03)
      // Pale exposed wood on the torn face catches the light under the firs.
      at(0, 0.071, 0.251, 0, 0.024, 0.027 + 0.072 * sin(v * 3), () => {
        draw(fleck, 0.095, 0.018, 0.016, 1.165, 0.241, 0.122, 0xffd290, 3.04)
        rod([-0.77, 0.063, -0.021], [-0.227, 0.016, 0.019], 0.084, 0xf7c884, 1.834, 7, 3.04)
        rod([0.394, -0.031, 0.036], [0.933, -0.093, -0.007], 0.13, 0xeaac67, 0.174, 7, 3.04)
      })
      for (const a of signs) {
        modelPart(1)
        rod([a * 1.216, 0, 0], [a * 1.305, 0, 0], 0.466, 0xbc8550, 1, 9, 3.04)
        modelPart(a < 0 ? 2 : 3)
        rod([a * 0.533, 0.09, 0.031], [a * 0.724, 0.34, 0], 0.166, cedar, 0.83, 7, 3.03)
        rod([a * 0.719, 0.336, 0.007], [a * 0.764, 0.398, 0.044], 0.147, 0xffdaa2, 0.768, 7, 3.04)
        if (high) {
          modelPart(a < 0 ? 4 : 5)
          rod([a * 0.741, 0.011, 0], [a * 0.846, 0, 0], a < 0 ? 0.623 : 0.579, 0xc76a29, 1, 11, 1.88)
        }
        if (detail) {
          modelPart(a < 0 ? 2 : 3)
          draw(pebble, a * 0.359, 0.267, 0.065, 0.611, 0.199 * detail, 0.409, 0x5f702c, 3.51)
          draw(broadLeaves, a * 0.524, 0.272, 0.099, 0.712, 0.224 * detail, 0.494, 0x788742, 3.51)
        }
      }
    })
  }
  return function wildHazard(h, s) {
    const i = h.chapter,
      type = h.type,
      v = h.variant ?? 0
    const dist = abs(s - D) / (0.597 + 0.403 * geomDetail),
      detail = step(52, 18, dist)
    // Share the Coast flight and water lighting. Under the canopy the
    // same soft rim separates pale wood from the trunks on the banks.
    const light = animalPass
    if (i === 7 || i === 8 || i === 2 || (i === 3 && type !== 1) || (i === 4 && type === 2)) animalPass = 16
    if (i === 7) {
      if (!type) balloonRig(h, detail)
      else if (type === 1) birdPass(i, h, s, detail)
      else
        at(
          0,
          2.558,
          0,
          0,
          0.039 * sin(time + h.s),
          0.123 * sin(time + 0.766 * v),
          () => plane(liveries[v]),
          0.966,
          1,
          1
        )
    } else if (i >= 2 && i <= 4) {
      if (type === 2) birdPass(i, h, s, detail)
      else if (type === 1) waterLine(i, h, s, v, detail)
      else if (i === 3) moored(h, s, detail)
      else {
        if (i === 4) sluice(v, detail)
        else snag(v, detail)
        wash(h, s, i === 4 ? 0.966 : 0.924, detail)
      }
    } else if (i === 0) {
      if (!type) pallet(v, detail)
      else if (type === 1) pipes(v, detail)
      else hoist(v, detail)
    } else if (i === 1 || i === 11) {
      if (!type) traffic(h.color, false, h.s - s, headlamps(h))
      else if (i === 1 || stageAt(h.s)) laneWorks(type === 2, v, detail)
      else if (type === 1) barrow(v, detail)
      else awning(v, detail)
    } else if (i === 8) {
      if (!type) trailTree(false, v, detail)
      else timber(type === 2, v, detail)
    } else if (i === 9) {
      if (!type) trailTree(true, v, detail)
      else if (type === 1) snowBank(v, detail)
      else snowBeam(v, detail)
    } else if (type === 2) {
      if (i === 5) survey(v, detail)
      else if (i === 6) steamPipe(v, detail)
      else if (stageAt(h.s)) iceSurvey(detail)
      else fishRack(v, detail)
    } else if (i === 5 && !type) brineWell(v, detail, 3.71 * (h.brace || 0))
    else fracture(i, type === 1, v, detail)
    animalPass = light
  }
})()
