'use strict'
import { frontierOrder } from './frontier.js'
import {
  PI,
  TAU,
  abs,
  at,
  box,
  clamp,
  cos,
  cyl,
  draw,
  ease,
  fade,
  floor,
  gem,
  geomDetail,
  half,
  lathe,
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
import { pebble, softPuff, surface } from './models.js'
import { cableCab, gullArm, gullBody, gullHand, hull, hullMesh, wing } from './worldModels.js'
import { cream, height, ice, ink, mod, palm, plumb, signs, skyState, speedAt, yellow } from './route.js'
import { runnel } from './terrain.js'
import { stacks } from './shoreline.js'
import { bendJoint, mount } from './motion.js'
import { tire } from './vehicles.js'
import { limestone } from './coast.js'
import { guestArm, guestFoot, guestHead, linen, shirt, shortsWaist } from './strand.js'
import { alloy, girder, graphite, oxide } from './crossings.js'
import {
  basaltColumns,
  broadLeaves,
  coastalBasin,
  coastalRoad,
  fittings,
  frontierRail,
  harbourHouse,
  loadingLocks,
  mangroveRoots,
  marketCanopy,
  marketShop,
  onlooker,
  pitchedRoof,
  pressureRidge,
  railDeck,
  riverReeds,
  saltHeap,
  slopeFir,
  snowMarker,
  vergeGable,
  yardContainer
} from './frontierScenes.js'
import { tender } from './travel.js'
// The last stretch of each ride and the first stretch of the next share
// a site. Each moving part has a fixed station on the course. The time to
// the handoff controls a single action there, even on a very fast lap.
export const frontierTransfer = (() => {
  const pulse = t => 4 * t * (1 - t)
  const row = (n, part) => fittings(Array.from({ length: n }, (_, j) => part(j)))
  function apron(x, w, h, depth = 3) {
    box(x, 0.5 * h - 0.5 * depth, 0, w, h + depth, 10, 0x827965, 6.08)
    box(x, h, 0, w + 0.611, 0.311, 10, 0xbaa78c, 6.07)
  }
  function spray(x, y, z, scale, warm = false) {
    const old = occlusion
    for (let j = 0; j < 4; j++) {
      const t = mod(time * (warm ? 0.61 : 1.177) + j * 0.25, 1),
        w = scale * (0.71 + 1.117 * t)
      occlusion = 1 - (1 - old) * pulse(t) * (warm ? 0.136 : 0.257)
      draw(
        softPuff,
        x + Math.sign(x) * t * 0.54 * scale,
        y + scale * t * (warm ? 2.44 : 0.617),
        z + 0.623 * scale * sin(2.423 * j),
        w,
        w * (warm ? 1.63 : 0.834),
        w * 1.23,
        warm ? 0xaaa19c : 0xcfe5ef,
        8.31
      )
    }
    occlusion = old
  }

  // The harbour opens on a freighter moored alongside the final quay.
  // Its hull sits in the basin. Solid rubber fenders protect the jetty
  // and each spring line runs from a fairlead to the nearest bollard.
  const carrier = hullMesh(
    [
      [-24, 0, 0, 2.2],
      [-23.7, 3.7, 3.457, 1.71],
      [-21, 5.198, 3.64, 1.71],
      [-16, 5.437, 3.695, 1.747],
      [13, 5.444, 3.698, 1.747],
      [19, 4.817, 3.921, 1.941],
      [23.51, 2.817, 3.697, 2.341],
      [25, 0.083, 0.027, 5.886]
    ],
    14,
    2,
    0.377
  )
  const bridgeWindows = row(9, j => [j * 0.861 - 3.445, 0.013, 0, 0.711, 1.037, 0.157])
  function freighter(s, near) {
    at(16.454, -2.961, 0, 0, 0, 0, () => {
      at(0, 0, 0, 0, 0, 0, () => hull(carrier, 0x20414c, 6.18), 1.21, 1, 1)
      box(0, -1.973, 0, 11.88, 4.867, 34.119, 0x913c29, 6.18)
      for (let j = 0; j < 8; j++) box(-6.49, 2.637, 2.911 * j - 8.446, 0.219, 0.737, 1.189, 0x162634, 6.33)
      for (const a of signs) {
        const z = 12.62 * a
        cyl(-5.424, 9.11, z, 0.541, 7.281, 0xdd8137, 0.886, 9, 6.18)
        girder([-5.41, 8.111, z], [-7.433, 14.524, z + 3.242], 0.431, 0.69, 0xf4b144, 6.18)
        rod([-5.424, 12.69, z], [-7.433, 14.524, z + 3.242], 0.074, graphite, 0.984, 6)
        rod([-7.433, 14.524, z + 3.242], [-7.433, 10.421, z + 3.242], 0.081, ink, 1, 6)
        box(-7.433, 10.312, z + 3.242, 0.491, 0.843, 0.641, oxide, 6.18)
      }
      box(0, 5.37, -1.136, 12.737, 0.396, 40.451, 0x994537, 6.19)
      for (const a of signs) {
        box(a * 6.527, 4.363, -1.053, 0.179, 0.412, 35.526, 0xe2c898, 6.18)
        box(a * 4.875, 6.071, 17.93, 0.304, 1.431, 0.317, graphite, 6.29)
        box(4.817 * a, 4.486, 18.911, 0.759, 0.678, 0.594, graphite, 6.29)
      }
      for (let j = -1; j <= 1; j++)
        for (const a of signs) {
          const x = a * 2.214,
            b = j + 1 + (a > 0 ? 2 : 0)
          for (let k = 0; k < 2 + (a > 0 && j < 1); k++) {
            const paint = [0xbf4d2c, 0x357675, 0x9e5839, 0xc98e38, 0x5c697b][(k * 2 + b) % 5]
            box(x, 6.829 + k * 2.639, j * 9.606 + 2.947, 4.301, 2.594, 9.48, paint, 6.23)
            if (near && j === 1) draw(loadingLocks, x, 6.821 + k * 2.639, 17.351, 1.587 * near, 1, 0.94, alloy, 6.29)
          }
        }
      box(0, 10.663, -15.773, 7.741, 10.331, 7.538, linen, 6.19)
      box(0, 15.147, -15.011, 9.291, 2.599, 6.279, limestone, 6.18)
      box(0, 16.491, -15.111, 9.891, 0.317, 6.786, graphite, 6.29)
      draw(bridgeWindows, 0, 15.43, -11.872, 1, 1, 1, 0x344858, 6.33)
      for (let j = 0; j < 3; j++) box(-3.869, 8.19 + 1.79 * j, -15.77, 0.17, 0.673, 5.719, 0x41575b, 1.57)
      cyl(0, 19.147, -14.266, 0.239, 5.021, cream, 0.687, 8, 6.18)
      at(0, 21.634, -14.266, 0, time * 1.157, 0, () => box(0, 0, 0, 2.89, 0.372, 0.297, limestone, 6.18))
      for (const j of signs) {
        const z = 16.751 * j
        cyl(-4.873, 6.079, z, 0.317, 1.391, graphite, 0.974, 8, 6.29)
        rod(
          [-4.873, 6.391, z],
          [-10.105, 3.929 + height(s - 20.883 * j) - height(s), z + 4.132 * j],
          0.141,
          0xce9966,
          1,
          6,
          3.63
        )
      }
    })
  }
  function berth(s, sec, d, near, fine) {
    const k = floor(sec.u / 10)
    at(
      0,
      0,
      0,
      0,
      0,
      0,
      () => {
        seed = (s + 1180) * 97457
        coastalRoad(s, sec, k, -1, mod(k * 7 - 3, 13), near, fine, null, false)
      },
      -1,
      1,
      1
    )
    railDeck(0x275264, limestone)
    coastalBasin(s, sec, 37.791, 64.111)
    box(6.264, -3.876, 0, 2.311, 7.782, 10, 0x786e60, 6.07)
    box(7.753, -2.794, 0.103, 1.389, 5.386, 1.473, ink, 4.12)
    if (d === 35)
      plumb(() => {
        freighter(s, near)
        for (const j of signs) {
          const z = j * 20.883
          const h = height(s - z) - height(s)
          cyl(6.349, h + 0.287, z, 0.498, 2.121, graphite, 0.911, 9, 6.29)
          cyl(6.349, h + 1.338, z, 0.731, 0.211, oxide, 0.944, 9, 6.18)
        }
      })
    return true
  }

  // At the hydro plant the counterweight lifts the intake screen. Its
  // lowest edge is above all three lanes through the full stroke.
  const grille = row(18, j => [j * 0.598 - 5.083, 0, 0, 0.151, 3.427, 0.177])
  const gripTeeth = row(9, j => [0, j * 0.579, 0, 0.427, 0.213, 0.416])
  function intake(d, clock, near) {
    for (const a of signs) {
      const x = 8.621 * a
      apron(21.777 * a, 29.711, 2.17)
      box(x, 4.84, 0, 4.081, 13.968, 10, 0x797f78, 6.06)
      box(a * 6.58, 5.5, 0, 0.717, 12.9, 1.898, limestone, 6.08)
      box(a * 6.21, 1.191, 0, 0.487, 3.281, 10, 0x647473, 6.18)
      box(x, 11.923, 0, 4.712, 0.441, 10, 0xb3b5af, 6.09)
      draw(frontierRail, 6.545 * a, 11.97, 0, 1, 0.91, 1, oxide, 6.19)
      if (d === 5) {
        const rise = step(-1.944, -0.243, clock)
        box(a * 6.368, 9.533, 0.419, 1.817, 12.661, 2.154, 0x9d988a, 6.08)
        box(a * 5.845, 9.029, 1.618, 0.767, 11.619, 0.381, graphite, 6.29)
        box(a * 5.887, 9.103 + 3.91 * rise, 1.924, 0.241, 7.541, 0.271, 0xc18c4a, 6.19)
        draw(gripTeeth, a * 5.887, 6.163 + 4.471 * rise, 1.941, 1, 1, 1, alloy, 6.29)
        at(a * 5.914, 12.437, 2.312, half, 0, 0, () => {
          cyl(0, 0, 0, 1.967, 0.496, oxide, 1, 12, 6.18)
          cyl(0, -0.28, 0, 1.412, 0.169, graphite, 1, 12, 6.29)
          at(0, -0.394, 0, 0, a * 3.378 * rise, 0, () => box(0, 0, 0, 1.35, 0.196, 0.392, alloy, 6.29))
        })
      } else {
        box(6.572 * a, 5.617, -0.813, 0.991, 2.741, 5.814, 0x223839, 6.29)
        box(6.179 * a, 4.406, -0.813, 1.019, 0.433, 6.114, 0xb4a594, 6.06)
        for (let j = -1; j <= 1; j++)
          draw(runnel, 6.161 * a, 4.366, -0.81 + j * 1.589, -0.185 * a, 0.131, 1.587, 0x9bdbed, 5.71)
        for (let j = -1; j <= 1; j++)
          draw(softPuff, 5.326 * a, 0.101, j * 1.53 - 0.813, 1.159, 0.681, 2.716, 0xb4e1ed, 1.805)
        if (near) spray(5.719 * a, 0.116, -0.8, 1.069 * near)
      }
    }
    if (d === 5) {
      const h = 6.897 + 4.537 * step(-1.944, -0.243, clock)
      box(0, 14.519, 0.207, 13.871, 1.423, 1.943, graphite, 6.18)
      box(0, h, 1.235, 11.411, 3.494, 0.587, 0x2d5864, 6.23)
      draw(grille, 0, h, 1.589, 1, 1, 1, 0x85988e, 6.29)
      for (const j of signs) box(0, h + j * 1.709, 1.41, 11.817, 0.471, 0.683, 0xd86229, 6.18)
      box(0, h - 1.933, 1.37, 10.338, 0.101, 0.317, 0xffe0ab, 3.93)
    }
    return true
  }

  // The outer crane slews the last ship's launch into the pocket of
  // open water between the quay and the moored bow. All four slings
  // share their endpoints with the hull, even while the jib turns.
  function launchCrane(clock) {
    const turn = step(-3.148, 0.101, clock)
    const lift = step(-3.786, -2.193, clock),
      lower = step(-0.381, 2.137, clock)
    at(10.931, 0.281, 0, 0, 0, 0, () => {
      box(0, 0.348, 0, 3.064, 0.729, 3.001, graphite, 6.29)
      cyl(0, 2.689, 0, 2.093, 4.538, oxide, 0.718, 12, 6.18)
      cyl(0, 4.834, 0, 2.499, 0.673, graphite, 1, 12, 6.29)
      at(0, 5.112, 0, 0, mix(-1.438, 0.024, turn), 0, () => {
        box(0, 0.661, 0.153, 2.149, 1.387, 3.193, 0xe89033, 6.18)
        box(0, 1.138, 2.099, 2.417, 2.14, 1.697, 0x536470, 6.23)
        box(-1.297, 1.201, -0.059, 1.341, 2.123, 1.927, 0xcc6829, 6.18)
        box(-1.299, 1.491, -0.067, 1.381, 1.154, 1.993, 0x254457, 6.33)
        for (const a of signs) {
          const tip = [a * 0.213, 5.017, -8.628],
            root = [a * 0.762, 0.683, -0.712]
          girder(root, tip, 0.422, 0.582, 0xe79332, 6.18)
          girder(root, [a * 0.371, 5.14, 0.532], 0.297, 0.297, 0xe88b24, 6.18)
          rod([a * 0.371, 5.14, 0.532], tip, 0.074, ink, 1, 6)
          rod([a * 0.371, 5.14, 0.532], [a * 0.728, 1.868, 2.114], 0.091, ink, 1, 6)
        }
        rod([-0.478, 5.043, -8.624], [0.478, 5.043, -8.624], 0.837, graphite, 1, 10, 6.29)
        const deck = -4.116 + 4.394 * lift - 10.856 * lower
        rod([0, 5.121, -8.628], [0, deck + 2.259, -8.628], 0.093, ink, 1, 7)
        at(
          0,
          deck,
          -8.628,
          0,
          0,
          0,
          () => {
            hull(tender, 0xd94525, 4.03, 0, 0, 0)
            for (const j of signs) rod([0, 2.259, 0], [0, 0.313, 1.068 * j], 0.051, 0x564431, 1, 6, 3.63)
            box(0, 0.326, 0, 0.632, 0.074, 1.791, graphite, 4.32)
            for (const j of signs) box(0, 0.391, j * 0.681, 0.621, 0.083, 0.312, linen, 4.03)
          },
          1.964,
          1,
          1.484
        )
      })
    })
  }

  // The maintenance road lowers into a broad, ribbed launch slip. Keep
  // every joint at or below the height of the existing expansion strip.
  const gripDeck = row(19, k => [0, 0.02, k * 0.497 - 4.471, 8.762, 0.014, 0.093])
  const kerbInset = row(8, k => [0, 0.023, k * 1.175 - 4.089, 0.244, 0.008, 0.553])
  function slipway(d) {
    for (const a of signs) {
      box(4.372 * a, 0.011, 0, 0.346, 0.022, 10, 0x62584b, 4.32)
      draw(kerbInset, 4.372 * a, 0, 0, 1, 1, 1, 0xe6a445, 1.86)
      box(5.063 * a, 0.462, 0, 0.213, 0.764, 9.97, 0xa4a69c, 6.06)
      box(5.057 * a, 0.852, 0, 0.231, 0.086, 9.969, 0xe58a35, 6.18)
      for (const j of signs) box(4.943 * a, 0.733, j * 2.584, 0.054, 0.084, 1.287, 0xc2f3ed, 3.93)
    }
    box(0, 0.003, 0, 8.392, 0.022, 9.989, d === -5 ? 0x434b4d : 0x646b69, 6.09)
    draw(gripDeck, 0, 0, 0, 1, 1, 1, d === -5 ? 0x687478 : 0x757b79, 6.29)
  }

  // The mill uses a separate gravity-fed leat. Sampling the same head
  // at adjacent bays keeps the trough unbroken above the falling river.
  function millRace(s, d, near) {
    const x = 15.846
    const head = 8.734 + 0.018 * (23.394 - d) + height(s - d) - 0.5 * (height(s + 5) + height(s - 5))
    plumb(() => {
      if (d === -85) {
        box(x, head * 0.5 - 0.477, 0, 7.481, head + 1.931, 9.874, 0x9d8162, 6.06)
        box(x, head + 0.656, 0, 7.817, 0.461, 10, limestone, 6.08)
        box(x, head - 0.169, -4.974, 2.816, 1.247, 0.309, graphite, 6.29)
        for (const a of signs) {
          box(x + a * 1.421, head - 0.114, -5.123, 0.294, 2.417, 0.301, oxide, 6.19)
          box(x + a * 2.547, head * 0.5, -4.98, 0.417, head + 1.467, 0.619, limestone, 6.08)
        }
        return
      }
      const tail = d === 25
      at(x, head, 0, 0, 0, 0, () => {
        M[6] = 0.018
        const z = tail ? 3.636 : 0,
          len = tail ? 2.728 : 10
        box(0, -0.369, z, 2.338, 0.413, len, 0x634832, 3.03)
        box(0, -0.13, z, 1.989, 0.234, len, 0x6aafb8, 5.71)
        for (const a of signs) box(a * 1.059, -0.059, z, 0.243, 0.744, len, 0x9a6d41, 3.04)
      })
      if (tail) return
      const floor = d > 0 ? 0.618 : 2.129,
        h = head - floor
      box(x, head - 0.734, 0, 3.297, 0.46, 1.017, 0xc09b72, 6.06)
      if (d % 20 === 5 || d % 20 === -15) box(x - 1.667, head - 0.707, 0, 0.091, 0.159, 0.863, 0xfee3a7, 3.92)
      for (const a of signs) {
        box(x + a, head - 0.418 - h * 0.5, 0, 0.545, h + 0.617, 0.871, 0xaa8f73, 6.07)
        if (near) girder([x + a, head - 2.861, 0], [x + a, head - 0.521, 2.084 * a], 0.23 * near, 0.249, 0x774931, 3.03)
      }
    })
  }

  function riverside(d, near) {
    const rise = step(-81, -21, d),
      v = mod(floor(d / 10), 4)
    const h = 2.136 + rise
    box(-17.813, h - 0.821, 0, 13.411, 1.698, 10, 0x8b775b, 6.08)
    if (d === -65 || d === -35 || d === -15)
      plumb(() => {
        const tree = d === -15
        if (tree) palm(-14.343, h - 0.191, 0.321, 7.187, -1)
        else
          at(
            0,
            0,
            0,
            0,
            0,
            0,
            () =>
              harbourHouse(14.017, h - 0.239, d === -35 ? 3 : 2, d === -35 ? 0xc58c5c : 0xbf7854, 0x305655, near, 0),
            -1,
            1,
            1
          )
      })
    draw(softPuff, -12.468, h - 0.124, 1.073, 3.007, 1.481 + 0.328 * v, 8.814, 0x587246, 2.678)
    if (d > -47) draw(riverReeds, -6.378, -0.134, 1.127, 1.529, 1.242, 6.081, 0x739043, 3.51)
  }

  // A working overshot mill behind the first few houses of the estuary.
  const rim = lathe(
    [
      [-0.5, 0.416],
      [-0.5, 0.5],
      [0.5, 0.5],
      [0.5, 0.416],
      [-0.5, 0.416]
    ],
    28
  )
  const millBlade = fittings([
    [0, 2.721, 0, 0.239, 0.893, 1.684, 0.247],
    [0, 1.417, 0, 0.139, 2.716, 0.311]
  ])
  function waterMill(near) {
    box(10.403, 4.593, -2.254, 8.184, 12.691, 5.393, 0x96684e, 6.07)
    draw(pitchedRoof, 10.407, 11.917, -2.079, 1.417, 1.479, 6.283, oxide, 6.18)
    draw(vergeGable, 10.411, 10.829, 0.337, 8.164, 2.443, 0.277, 0x946044, 6.07)
    for (let j = -1; j <= 1; j++) {
      box(10.21 + j * 2.44, 9.26, 0.489, 1.384, 1.872, 0.136, 0x395369, 1.57)
      box(10.23 + j * 2.44, 8.174, 0.533, 1.846, 0.241, 0.517, limestone, 6.07)
    }
    box(10.421, 7.539, 0.543, 8.427, 0.371, 0.451, 0x653c29, 3.03)
    box(10.421, 7.331, 0.689, 8.161, 0.101, 0.16, 0xe8a456, 3.92)
    at(9.118, 3.091, 1.878, 0, 0, -time * 0.737, () => {
      for (const a of signs)
        at(0, 0, a * 0.759, half, 0, 0, () => draw(rim, 0, 0, 0, 6.239, 0.199, 6.239, 0xe99c49, 3.03))
      for (let j = 0; j < 14; j++)
        at(0, 0, 0, 0, 0, (j * TAU) / 14, () => {
          draw(millBlade, 0, 0, 0, 1, 1, 1, 0xbc6d32, 3.04)
        })
    })
    rod([9.118, 3.091, 0], [9.118, 3.091, 3.661], 0.919, graphite, 0.946, 12, 6.29)
    for (const j of signs) {
      girder([9.118 + j * 1.931, -0.562, 3.294], [9.118, 3.296, 3.294], 0.341, 0.369, 0x654630, 3.03)
      cyl(9.118 + j * 1.914, -0.201, 3.289, 0.91, 1.833, 0x716453, 0.737, 8, 6.08)
    }
    box(12.323, 6.589, 1.332, 3.947, 0.241, 2.701, 0x674635, 3.03)
    box(12.328, 6.822, 1.373, 3.94, 0.249, 2.414, 0x81c9e4, 5.71)
    draw(runnel, 10.417, 6.769, 1.816, -0.076, 0.026, 1.061, 0x8dcedf, 5.71)
    draw(runnel, 12.144, 3.037, 1.864, 0.061, 0.093, 1.177, 0x8dcedf, 5.71)
    if (near) {
      spray(10.314, 5.919, 1.827, 0.697 * near)
      spray(12.497, 0.111, 1.892, 1.194 * near)
    }
  }
  function millQuay(d, near, fine) {
    for (const a of signs)
      at(
        0,
        0,
        0,
        0,
        0,
        0,
        () => {
          apron(26.011, 17.73, 0.469)
          if (d !== 25) {
            box(19.786, 0.817, 0, 3.774, 0.611, 9.89, 0x796e5a, 6.06)
            draw(softPuff, 19.924, 1.129, 0.77, 3.693, 1.457, 8.261, 0x50663b, 2.678)
            for (const b of signs) {
              cyl(19.627, 2.679, b * 2.711, 0.214, 4.696, 0x654232, 0.711, 6, 3.03)
              draw(softPuff, 19.631, 4.079, b * 2.711, 1.863, 6.622, 2.193, 0x395a3c, 2.678)
            }
          }
          if (a > 0) {
            if (d === 25) at(-1.441, 0, 0, 0, 0, 0, () => waterMill(near), 1.276, 1.276, 1)
            else {
              apron(14.217, 6.481, 0.58)
              draw(frontierRail, 11.316, 0.693, 0, 1, 0.891, 1, 0x64432f, 3.03)
              for (const j of signs) cyl(10.547, 0.039, j * 3.69, 0.454, 3.341, 0x6e4a2f, 0.887, 7, 3.03)
            }
            return
          }
          apron(12.393, 10.218, 0.548)
          harbourHouse(9.074, 0.678, d === 15 ? 3 : 2, d === 15 ? 0xab7d56 : 0xc59064, 0x384442, near, fine)
          draw(frontierRail, 7.424, 0.634, 0, 0.914, 0.876, 0.714, 0x684e33, 3.04)
          if (a < 0 && d === 5) onlooker(7.981, 0.703, 1.971, 8)
        },
        a,
        1,
        1
      )
    return true
  }
  // The old stone quay becomes a timber landing. Its last section has
  // lost a few planks and has reeds growing up between the piles.
  const boardwalk = row(21, k => [0, 0.047, k * 0.46 - 4.616, 2.357, 0.136, 0.441])
  const trapSlats = row(7, k => [-0.403 + 0.133 * k, 0.191, 0, 0.092, 0.462, 0.924])
  function marshJetty(d, near) {
    const x = 9.223
    draw(boardwalk, x, 0.565, 0, 1, 1, 1, 0x886345, 3.03)
    for (const a of signs) {
      box(x + a * 0.834, 0.439, 0, 0.193, 0.211, 10.033, 0x66432b, 3.04)
      for (const j of signs) cyl(x + a * 0.976, 0.194, 3.699 * j, 0.277, 2.317, 0x714c31, 0.944, 7, 3.04)
    }
    if (d === -45) {
      for (const j of signs) {
        draw(trapSlats, x + 0.177, 0.737, 1.169 * j, 1, 1, 0.927, 0xae825c, 3.04)
        for (const a of signs) box(x + 0.177, 0.737, 1.169 * j + a * 0.331, 1.027, 0.131, 0.144, 0x454237, 6.29)
      }
      if (near) onlooker(x - 0.116, 0.686, 2.671, 17, 'visitor', -half)
    }
    if (d === -35) {
      for (const j of signs) cyl(x + 0.386 * j, 0.391, -5.832, 0.249, 2.637, 0x654229, 0.91, 7, 3.04)
      draw(riverReeds, x - 0.817, 0.477, -4.981, 2.349, 1.413, 2.31, 0x696c2d, 3.51)
    }
  }

  // A wind pump feeds the last evaporation pools from the estuary.
  // Pistons run from the crank down to a fixed sleeve as the rotor turns.
  const millSails = (() => {
    const out = []
    const p = (a, r, z) => [r * cos(a), r * sin(a), z]
    for (let j = 0; j < 12; j++) {
      const t = (j * TAU) / 12
      quad(
        out,
        p(t, 0.734, -0.031),
        p(t - 0.097, 2.946, -0.081),
        p(t + 0.248, 2.962, 0.219),
        p(t + 0.217, 0.719, 0.087)
      )
    }
    return mesh(out)
  })()
  function brinePump(d, near) {
    const x = 10.487,
      h = 9.536
    at(x, 0, 0, 0, 0, 0, () => {
      box(0, 0.616, 0, 3.81, 2.711, 3.89, 0x847766, 6.09)
      for (const a of signs) {
        for (const b of signs)
          girder([a * 1.519, 1.899, b * 1.412], [a * 0.443, h - 0.647, b * 0.291], 0.162, 0.177, 0x7f5241, 3.03)
        girder([a * 1.421, 2.307, 1.411], [-a * 0.791, 6.839, 0.766], 0.112, 0.117, graphite, 6.29)
        girder([a * 1.46, 2.226, 1.283], [a * 0.815, 6.562, -0.761], 0.111, 0.163, graphite, 6.29)
      }
      box(0, h - 0.647, 0, 1.413, 0.358, 1.187, 0x494949, 6.29)
      box(0, h - 0.238, 0, 1.029, 0.818, 1.707, 0xa8442a, 6.18)
      rod([0, h, -0.619], [0, h, 1.986], 0.28, graphite, 1, 8, 6.29)
      const turn = 1.846 * time + 0.142 * d
      at(0, h, 1.916, 0, 0, turn, () => {
        draw(millSails, 0, 0, 0, 1, 1, 1, 0xded9bd, 6.19)
        rod([0, 0, -0.148], [0, 0, 0.243], 1.629, oxide, 0.663, 12, 6.18)
        rod([0, 0, 0.237], [0, 0, 0.421], 0.773, graphite, 0.721, 10, 6.29)
      })
      cyl(0, 3.367, -0.986, 0.397, 3.247, 0x994526, 0.96, 8, 6.19)
      const arm = [0.323 * cos(turn), h + 0.323 * sin(turn), -0.986]
      rod([0, h, -0.621], arm, 0.207, alloy, 1, 7, 6.29)
      rod(arm, [0, 4.673, -0.986], 0.121, alloy, 1, 7, 6.29)
      rod([0, 2.099, -0.987], [-3.991, 2.099, -0.987], 0.307, 0xbb6436, 1, 8, 6.18)
      rod([-3.99, 2.099, -0.987], [-3.99, -0.177, -0.987], 0.314, graphite, 1, 8, 6.29)
      if (near) for (const a of signs) cyl(-3.991, 0.827 + a * 0.619, -0.987, 0.387, 0.132 * near, oxide, 1, 8, 6.18)
    })
  }

  // Ibises lift out of the tidal shallows on broad, asynchronous strokes.
  // The legs trail after liftoff. No bird flies down a playable lane.
  function ibis(t, seed) {
    const wings = step(0.001, 0.194, t),
      red = seed % 3 ? 0xde482e : 0xffac6c
    hull(gullBody, red, 5.37)
    rod([0, -0.011, 0.213], [0, 0.363, 0.533], 0.156, red, 0.666, 7, 5.37)
    draw(pebble, 0, 0.378, 0.561, 0.237, 0.252, 0.266, red, 5.37)
    rod([0, 0.379, 0.658], [0, 0.337, 0.944], 0.091, ink, 0.613, 7)
    rod([0, 0.337, 0.944], [0, 0.234, 1.074], 0.058, ink, 0.196, 6)
    for (const a of signs) {
      rod([0.103 * a, 0, 0], [a * 0.109, -0.487 + 0.341 * wings, -0.761 * wings], 0.043, 0x8e3e2a, 0.616, 6)
      const stroke = 1.277 * (1 - wings) + wings * (0.814 * sin(time * 9.124 + seed) + 0.171)
      at(
        0.083 * a,
        0.011,
        0,
        0,
        a * (1 - wings) * 1.437,
        a * stroke,
        () => {
          wing(gullArm, a, red, 5.37)
          at(a * 0.722, 0.029, -0.062, 0, 0, -a * 0.261, () => wing(gullHand, a, 0x3a2933, 5.37))
        },
        1,
        0.331 + 0.669 * wings,
        1
      )
    }
  }
  function wetland(s, d, near) {
    const timeTo = (D - s) / speedAt(s)
    for (const a of signs)
      at(
        0,
        0,
        0,
        0,
        0,
        0,
        () => {
          const pier = a > 0 && d <= -35
          if (pier) marshJetty(d, near)
          draw(
            softPuff,
            pier ? 14.892 : 13.611,
            pier ? -1.306 : -0.98,
            0,
            pier ? 9.413 : 15.07,
            4.297,
            14.793,
            0x5b6434,
            3.45
          )
          draw(pebble, 7.791, -0.449, 1.487, 4.831, 1.144, 7.114, 0x6a633a, 3.45)
          draw(riverReeds, 7.688, 0.014, -0.977, 3.183, 1.483, 5.41, 0x82904a, 3.51)
          if (near && !pier) draw(broadLeaves, 9.133, 0.293, 2.174, 3.871, 1.991 * near, 3.884, 0x72883e, 3.51)
          if (d === -15 || d === -35) {
            for (let j = 0; j < 2; j++) {
              const v = (s % 13) + a * 2 + j
              const t = step(-1.931 + 0.183 * j + 0.181 * a, 0.247 + 0.134 * j, timeTo)
              const x = 6.103 + 0.481 * t - 13.261 * step(0.631, 1, t)
              // Separate the two banks in depth and height as the flocks cross.
              const h = 0.511 + t * (9.673 + 0.721 * sin(v) + 1.751 * a)
              at(
                x,
                h,
                3.834 * j - 2.183 + 3.769 * a - 9.754 * t,
                -0.346 * pulse(t),
                -2.671 + 0.871 * t,
                0.183 * sin(v) * t,
                () => ibis(t, v),
                1.28
              )
            }
          }
          if (d === -45 || (a < 0 && d === -15)) palm(12.728, 0.511, -1.312, 7.118 + a, 1)
          if ((d === -5 && a < 0) || (d === -25 && a > 0)) {
            draw(mangroveRoots, 10.793, 0, 0.673, 1, 1.193, 1, 0x6b492b, 3.03)
            rod([10.793, 2.061, 0.673], [10.61, 5.87, 0.813], 0.619, 0x68432f, 0.716, 8, 3.04)
            draw(softPuff, 10.523, 5.98, 0.891, 6.97, 3.33, 6.21, 0x415830, 2.678)
            if (near) draw(broadLeaves, 10.481, 6.23, 0.911, 6.69, 2.883 * near, 6.15, 0x91a44d, 3.51)
          }
        },
        a,
        1,
        1
      )
    return true
  }

  // Brine concentrates as it descends the scalloped terraces. The raised
  // lips and submerged ledges share the same contour as the coloured pools.
  const poolPoint = (a, r, y) => {
    const scallop = r * (1 + 0.083 * sin(4 * a) + 0.063 * cos(6 * a))
    return [scallop * sin(a), y, scallop * cos(a)]
  }
  const lip = surface(17, 6, (j, a) =>
    poolPoint(
      a,
      [0, 0.987, 0.931, 1.021, 0.967, 0.886, 0.729][j],
      [-0.3, -0.28, 0.718, 0.914, 1, 0.988, 0.51][j] + 0.026 * sin(6 * a + j)
    )
  )
  const brine = surface(13, 1, (j, a) => poolPoint(a, 0.921 * (1 - j), 0.916))
  // An inflated parafoil, including the lower skin. Each suspension line
  // uses the same wing-tip coordinates as the outer rib.
  const foil = surface(10, 14, (j, t) => {
    const u = j / 7 - 1,
      v = 1 - u * u
    const k = j === 0 || j === 14 ? 0.013 : 0.728 + 0.272 * v
    return [3.714 * u, 0.991 * v - 0.261 * k * sin(t), k * (0.533 * v + 1.219 * cos(t))]
  })
  function kite(d, clock, a, tint) {
    const phase = 0.159 * d,
      release = step(-1.489, 0.118, clock)
    const h = 7.742 + 0.916 * sin(time * 0.937 + phase) + 1.844 * release
    // Concrete anchor block and twin-power lines, clear of the salt rims.
    box(6.071, 0.287, 0, 0.971, 0.817, 1.367, 0xc8c1ad, 6.08)
    box(6.071, 0.737, 0, 0.661, 0.316, 1.021, graphite, 6.29)
    let wing
    at(
      10.311 + 0.926 * sin(time * 0.697 + phase),
      h,
      -1.313,
      0.873 + 0.284 * release,
      0.113 * a,
      0.422 + 0.283 * sin(1.39 * time + phase),
      () => {
        wing = M
        draw(foil, 0, 0, 0, 1, 1, 1, tint, 3.63)
        for (let j = -2; j <= 2; j++) {
          const u = j / 3,
            v = 1 - u * u
          at(3.714 * u, 0.991 * v, 0.533 * v, 0, 0, -0.493 * u, () => {
            draw(pebble, 0, -0.069, 0, j % 2 ? 0.331 : 0.078, 0.451, 1.847 + 0.61 * v, j % 2 ? linen : graphite, 3.63)
          })
        }
      }
    )
    for (const j of signs) {
      const x = 6.071 + j * 0.237
      rod([x, 0.757, 0], mount(wing, 3.714 * j, 0, 0), 0.027, 0x483d32, 1, 5)
      rod([x, 0.757, 0], mount(wing, 1.857 * j, 0.659, 0.369), 0.019, cream, 1, 5)
    }
  }
  function mineral(s, d, clock, near) {
    for (const a of signs)
      at(
        0,
        0,
        0,
        0,
        0,
        0,
        () => {
          const v = mod(floor(s / 10) + 3 * a, 5)
          const height = step(-73, 17, d) * step(109, 34, d)
          const h = 0.647 + 0.417 * height + 0.181 * sin(s)
          const pump = d === -35 && a > 0
          if (pump) brinePump(d, near)
          const count = (d < -40 || d > 60 ? 1 : 2) + (v % 2)
          for (let j = pump ? 1 : 0; j < count; j++) {
            const x = 11.889 + 6.289 * j + 1.06 * sin(2.34 * j + s + a)
            const rise = (h + j * (0.974 + 0.887 * height)) * (1 + 0.329 * sin(v * 2.31 + j))
            const w = 4.249 + 0.998 * j
            draw(lip, x, -0.216, 0, w, rise, 6.479, [0xe3d6c0, 0xc3ac98, 0xd0bfab][j], 3.27)
            const c = [0xa54f38, 0x15756d, 0xdf6f48, 0x339fa8, 0xbd644c][(v + j) % 5]
            draw(brine, x, -0.216, 0, w, rise, 6.479, c, 3.17)
          }
          if (d < 0) {
            box(6.836, -0.408, 0, 0.586, 1.942, 10, 0x806045, 3.03)
            for (const j of signs) cyl(6.531, 0.226, j * 2.34, 0.274, 1.614, 0x7f6348, 0.931, 7, 3.03)
          } else if ((a > 0 && d === 15) || (a < 0 && d === 35) || (a > 0 && d === 65))
            kite(d, clock, a, d === 15 ? 0xd54e27 : d === 35 ? 0x14728e : 0xd9972d)
          else if (d > 64 && v % 2 === 0) {
            draw(saltHeap, 8.427, -0.273, 0.479, 4.174, 2.028 + 0.611 * cos(s), 6.31, 0xeee8d6, 3.27)
          }
          if (near && v > 1) {
            for (let j = -1; j <= 1; j++) {
              const x = 6.643 + 0.477 * sin(v + 2.82 * j)
              draw(pebble, x, 0.016, j * 2.196, 1.361, 0.374 * near, 1.411, 0xedecdc, 3.27)
            }
          }
        },
        a,
        1,
        1
      )
    return true
  }

  // Fractured cone and glowing channels use identical stations. The
  // lip of each lava channel follows each radial break in the bedrock.
  function flank(i, t) {
    const R = [16.1, 14.8, 12.641, 11.3, 8.717, 6.281, 5.344, 4.231, 3.176, 1.848, 0]
    const H = [-5, -0.421, 1.836, 2.39, 7.331, 11.131, 14.411, 16.381, 16.141, 14.616, 13.521]
    const r = R[i] * (1 + 0.047 * sin(4 * t) + 0.049 * cos(7 * t + i * 0.18) + 0.096 * sin(5 * t + i * 0.261))
    return [
      r * sin(t) + 0.871 * sin(i * 0.56),
      H[i] + 0.921 * cos(t * 4 + i * 0.17) + 0.537 * sin(t * 10 - i * 0.19),
      r * cos(t)
    ]
  }
  const cone = surface(32, 10, flank)
  const lava = (() => {
    const data = []
    for (let j = 0; j < 6; j++) {
      const a = ((j * 3 - 11) * PI) / 16
      const point = (i, q) => {
        const p = flank(i, a)
        const side = sin(i * 1.557 + j) * 0.658
        const n = flank(i, a + (Math.sign(side) * PI) / 16)
        for (let k = 0; k < 3; k++) p[k] = mix(p[k], n[k], abs(side))
        p[0] += 0.144 * sin(a) + q * 0.145 * cos(a)
        p[1] += 0.131
        p[2] += 0.144 * cos(a) - q * 0.145 * sin(a)
        return p
      }
      for (let i = 2 + (j % 3); i < 8; i++) quad(data, point(i, -1), point(i, 1), point(i + 1, 1), point(i + 1, -1))
    }
    return mesh(data)
  })()
  function eruption(clock) {
    const t = step(-2.909, -0.917, clock)
    draw(cone, 19.449, -0.537, 0, 0.894, 0.991, 0.978, 0x68493c, 3.45)
    draw(lava, 19.449, -0.537, 0, 0.894, 0.991, 0.978, 0xe94c1f, 3.92)
    for (let j = 0; j < 2; j++) spray(18.641, 14.408, 1.22 * sin(j * 2.371), 2.061 + 1.119 * t + j * 0.216, true)
    for (let j = 0; j < 21; j++) {
      const f = mod(0.638 * time + 0.391 * j, 1),
        angle = j * 2.39
      const spread = f * (3.811 + 1.711 * sin(j * 3.197))
      const y = 15.407 + f * (1 - f) * (9.871 + 13.62 * t) - 2.691 * f
      const r = 0.138 + 0.198 * sin(PI * f)
      draw(
        gem,
        19.113 + spread * cos(angle),
        y,
        spread * sin(angle),
        r,
        r * 1.511,
        r,
        j % 3 ? 0xf76322 : 0xffc465,
        3.93
      )
    }
  }
  function vents(s, d, clock, near) {
    for (const a of signs)
      at(
        0,
        0,
        0,
        0,
        0,
        0,
        () => {
          const v = mod(floor(s / 10) + a, 5)
          const h = step(-83, 20, d)
          if (a > 0) {
            draw(stacks[v].stack[0], 22.883, -3.911, 0, 15.138, 5.774 + 5.929 * h, 17.611, 0x583e36, 3.45)
            draw(basaltColumns, 7.461, -0.295, 0, 1.229, 2.213 + v * 0.76, 1.567, 0x594837, 3.45)
          } else {
            if (d === 5) plumb(() => eruption(clock))
            draw(stacks[v].stack[0], 9.861, -1.861, 0, 6.191, 2.811 + v * 0.437, 11.94, 0x503d30, 3.45)
          }
          if (near && v % 2 === 1) {
            draw(pebble, 6.398, 0.113, 0, 2.42, 0.751, 2.537, 0x6f5647, 3.45)
            draw(pebble, 6.366, 0.337, 0.14, 1.711, 0.472, 1.618, 0xd94b17, 3.92)
            spray(6.621, 0.411, 0.147, 0.973 * near, true)
          }
        },
        a,
        1,
        1
      )
    return true
  }

  // Hot fissures lift columns of steam over the sunward face. The
  // columns spread away from the flight corridor as they cool.
  function thermalLip(s, d, clock) {
    const t = step(-2.177, -0.139, clock) * step(1.383, 0.164, clock)
    for (const a of signs)
      at(
        0,
        0,
        0,
        0,
        0,
        0,
        () => {
          const v = mod(floor(s / 10) + a, 5)
          const warm = step(-39, 0, d)
          draw(
            stacks[v].stack[0],
            15.291,
            -3.467,
            0,
            14.216,
            6.433 + 2.493 * sin(v * 2.274),
            16.51,
            fade(0x604030, 0x9b522f, warm),
            2.676
          )
          if (d === (a > 0 ? -25 : -15)) {
            draw(basaltColumns, 7.661, -0.392, 0, 1.174, 3.38, 1.492, 0x523c33, 3.45)
            draw(pebble, 6.971, 0.261, 0, 2.677, 1.891, 4.136, 0x4f3833, 3.45)
            draw(pebble, 6.824, 1.021, 0, 1.592, 0.293, 1.983, 0xeb5b2f, 3.92)
            const prev = occlusion
            for (let j = 0; j < 5; j++) {
              const u = mod(0.488 * time + 0.2 * j, 1),
                r = 1.219 + (3.984 + 1.219 * t) * u
              const x = 6.69 + 3.615 * u + 0.369 * sin(u * 6 + s)
              const z = 0.781 * cos(7 * u + a) + 1.389 * u
              occlusion = 1 - (1 - prev) * (0.261 + 0.208 * t) * pulse(u)
              draw(softPuff, x, 1.04 + u * (4.161 + 4.416 * t), z, r, 1.379 * r, r, 0xd5b9a0, 8.32)
            }
            occlusion = prev
          } else {
            draw(stacks[v].stack[0], 8.548, -1.767, 1.116, 4.724, 2.58 + sin(v * 0.953), 7.49, 0x81543c, 2.676)
            if (d === -5) draw(stacks[v].stack[0], 12.811, -1.983, 1.491, 7.619, 5.011, 6.836, 0x985835, 2.676)
          }
        },
        a,
        1,
        1
      )
    return true
  }

  // A stair from the uphill tram stop lands on the same shelf as the
  // incoming sled. Both handrails follow the measured rise of the cliff.
  const stairTreads = row(44, j => [0, -0.187 * j, -j * 0.441, 1.853, 0.218, 0.462])
  function stationStairs(s) {
    const foot = height(s + 22.997) - 0.5 * (height(s - 5) + height(s + 5)) + 0.271
    const rise = 8.519 - foot
    box(11.736, 8.324, -3.413, 4.426, 0.443, 2.081, 0x695b4e, 6.08)
    box(10.615, 8.537, -3.431, 2.211, 0.131, 1.99, 0xd0e5ea, 2.69)
    box(9.368, foot - 1.147, -22.991, 4.371, 2.338, 3.017, 0x748392, 6.08)
    box(9.369, foot, -22.993, 4.387, 0.223, 3.038, 0xc3dee5, 2.69)
    draw(stairTreads, 10.584, 8.247, -4.591, 1, (8.247 - foot) / 8.041, 1, 0xb6d7e1, 2.69)
    for (const a of signs) {
      const x = 10.584 + a * 0.863
      girder([x, 8.057, -4.381], [x, foot - 0.181, -23.661], 0.263, 0.32, 0x713b2d, 6.18)
      rod([x, 9.313, -4.381], [x, foot + 1.104, -23.661], 0.093, oxide, 1, 6, 6.18)
      for (let k = 0; k < 5; k++) {
        const t = k * 0.25,
          z = -4.381 - 19.28 * t
        const h = 8.519 - rise * t
        cyl(x, h + 0.164, z, 0.128, 1.946, graphite, 1, 6, 6.29)
        if (k < 4) box(x, 0.5 * h - 6, z, 0.419, h + 11.517, 0.617, 0x667581, 6.06)
      }
    }
    girder([10.591, 8.286, -3.874], [14.011, 3.982, -3.874], 0.379, 0.468, 0x495360, 6.29)
  }

  // Chunks break loose above a side basin. A low gust spreads over the
  // drift at the foot, leaving the clear ice between the markers intact.
  function shearIce(s, d, a) {
    const clock = (D - s + d) / speedAt(s - d)
    draw(serac, 12.183, -0.898, 0, 4.223, 11.634, 4.673, 0x458ca6, 2.64)
    draw(pebble, 11.451, 9.132, 0.271, 6.371, 3.174, 5.692, 0x9dc8dc, 2.64)
    for (let j = 0; j < 6; j++) {
      const t = clamp((clock + 1.173 - 0.066 * j + 0.117 * a) * 1.02)
      const x = 9.316 + 0.563 * sin(j * 3.474) - 1.954 * t
      const y = 0.392 + 0.219 * abs(cos(j)) + (6.171 + 1.644 * sin(j)) * (1 - t * t)
      const z = 1.497 * sin(j * 1.417) + t * 1.417
      at(x, y, z, 0.619 + 1.381 * t, j * 1.474, t * 1.819, () => {
        draw(pebble, 0, 0, 0, 1.133 + 0.79 * abs(cos(j)), 1.284, 1.343, j % 2 ? 0xd3f2ff : 0x8cb9ce, 2.64)
      })
    }
    const prev = occlusion
    const wash = step(-0.574, 0.041, clock) * step(1.463, 0.218, clock)
    if (wash)
      for (let j = 0; j < 4; j++) {
        const t = step(-0.469 + 0.071 * j, 0.37 + 0.11 * j, clock)
        occlusion = 1 - (1 - prev) * 0.391 * wash
        draw(
          softPuff,
          7.649 + 0.672 * sin(j),
          0.493 + 2.71 * t,
          1.947 * j - 2.733,
          2.191 + 1.089 * t,
          1.18 + 2.631 * t,
          4.111,
          0xc9e6f1,
          8.31
        )
      }
    occlusion = prev
  }

  // An eroded span at the lip of the launch. The arch is part of the two
  // walls at either end, with a tilted seam of light stone under the crown.
  const stoneSpan = surface(14, 30, (i, t) => {
    const u = (i * PI) / 30,
      b = sin(u),
      x = cos(u),
      z = sin(t)
    const rough = 1 + 0.121 * sin(t * 3 + u * 7) + 0.074 * sin(5 * t + u * 11)
    const r = rough * (3.156 + 0.638 * cos(8 * u + 0.969)) * (1.131 - 0.134 * b)
    return [
      x * (15.431 + r * cos(t)),
      1.371 + b * (10.227 + r * cos(t)) + 0.922 * sin(3 * u - 0.451) + 0.649 * cos(5 * u),
      -z * r * 1.491 - 1.761 * x
    ]
  })
  function narrows() {
    draw(stoneSpan, 0, 0, 0, 1, 1, 1, 0xa65a31, 2.676)
    for (const a of signs) {
      draw(stacks[mod(a + 5, 5)].stack[0], a * 15.941, -43, -1.676 * a, 16.081, 49.021, 17.793, 0x9e502d, 2.676)
      draw(stacks[2].stack[0], a * 21.171, -44, 0.711, 13.129, 56.319, 18.763, 0xbf663d, 2.676)
      for (let j = -1; j <= 1; j++)
        draw(pebble, a * (14.378 + j), 5.141 - 0.287 * j, 1.321 * j, 6.941, 6.147, 8.741, 0xa8552c, 2.676)
    }
  }

  // A ridge-to-ridge tramway emerges from the avalanche shelters.
  // Sample the trolley on the same sagging rope we draw, including each
  // join between spans. The cabin is free to rock below its hanger.
  const colonnade = row(6, j => [0, 0, j * 1.427 - 3.567, 0.264, 1, 0.142])
  function cableway(clock, near) {
    const width = 14.512
    function anchor(x, z = 0) {
      return [x, 10.968 + 0.00987 * x * x, z]
    }
    const pos = 13.911 * (step(-2.813, 0.471, clock) * 2 - 1)
    let p = anchor(-width)
    for (let j = 1; j <= 12; j++) {
      const q = anchor(width * (j / 6 - 1))
      rod(p, q, 0.098, ink, 1, 6, 6.29)
      if (pos >= p[0] && pos < q[0]) {
        const y = mix(p[1], q[1], (pos - p[0]) / (q[0] - p[0]))
        at(pos, y, 0, 0.029 * sin(time * 2.401), 0, 0.052 * sin(time * 1.843), cableCab, 1.461)
      }
      p = q
    }
    for (const a of signs)
      at(
        0,
        0,
        0,
        0,
        0,
        0,
        () => {
          draw(stacks[2 + a].stack[0], 19.773, -44, 0, 18.571, 53.684, 16.911, 0x718292, 2.676)
          draw(stacks[2 - a].stack[0], 26.225, -43, 0.139, 16.813, 63.528 + 2.11 * a, 21.319, 0x79878e, 2.676)
          box(17.876, 1.996, 0, 7.812, 14.096, 8.451, 0x716f68, 6.08)
          box(17.15, 8.336, 0, 9.513, 0.638, 8.986, limestone, 6.06)
          box(19.174, 11.416, 0, 6.871, 5.514, 8.514, 0x98503b, 6.18)
          box(15.727, 10.967, 0, 0.109, 4.606, 3.337, 0x142331, 6.06)
          box(width, 13.363, 0, 4.069, 0.531, 0.357, graphite, 6.29)
          for (const j of signs) {
            girder([15.014, 6.317, j * 3.641], [12.792, 8.203, j * 3.641], 0.469, 0.412, 0x7f9399, 6.29)
            box(13.183, 11.179, j * 3.679, 0.457, 5.173, 0.453, 0xad4d2a, 6.18)
            box(16.315, 11.275, j * 4.256, 5.297, 2.177, 0.181, 0x2a4958, 3.84)
            box(16.421, 10.091, j * 4.367, 5.584, 0.194, 0.132, 0xf6b246, 3.92)
          }
          box(16.979, 13.965, 0, 9.959, 0.807, 9.617, graphite, 6.29)
          box(17.217, 14.293, 0, 10.161, 0.514, 9.746, 0xe4f0fd, 2.69)
          box(11.936, 13.969, 0, 0.114, 0.14, 8.584, 0xffb348, 3.92)
          if (near) {
            for (const j of signs) {
              draw(colonnade, 12.594, 9.136, j * 2.863, 0.393, 1.013 * near, 0.311, graphite, 6.29)
              box(12.594, 9.593, j * 2.863, 0.177, 0.163 * near, 2.356, 0xbb542b, 6.18)
            }
          }
        },
        a,
        1,
        1
      )
  }

  // A hanging glacier fractures into fluted blue columns, then opens
  // out onto the fjord. The upper ring swells into an overhanging lip.
  const serac = surface(9, 5, (j, t) => {
    const r = [1.141, 0.753, 0.844, 1, 0.821, 0.001][j]
    const y = [-0.263, 0.167, 0.427, 0.84, 0.995, 0.991][j]
    const u = r * (1 + 0.093 * sin(4 * t + 0.23 * j) + 0.124 * cos(6 * t - 0.19 * j))
    return [u * sin(t) - 0.102 * y, y + 0.058 * cos(3 * t + j * 0.123), u * cos(t)]
  })
  function icefall(s, d, near) {
    for (const a of signs)
      at(
        0,
        0,
        0,
        0,
        0,
        0,
        () => {
          if (d === (a > 0 ? 15 : -15)) shearIce(s, d, a)
          const wall = step(-82, -31 + 17 * a, d) * step(36 + 21 * a, -11 + 11 * a, d)
          const v = mod(floor(s / 10) + 2 * a, 5)
          const shelf = 4.564 + wall * (12.744 + 3.25 * sin(4.187 * v))
          draw(stacks[v].stack[0], 17.758, -4, 0, 13.143, shelf + 3.341, 16.886, 0x49819d, 2.64)
          for (let j = 0; j < 2; j++) {
            const phase = s + j * 4.719 + a * 2.681
            const w = 1.563 + 0.638 * wall + 0.453 * sin(2.176 * phase)
            const tilt = -0.086 + 0.251 * sin(phase * 3.151)
            const h = shelf * (0.747 + 0.362 * sin(phase)) * (j === 0 ? 0.817 : 1)
            const x = 9.919 + 1.127 * cos(phase) + 0.739 * w + max(0, tilt * h)
            const z = 5.071 * (j - 0.5) + 0.34 * sin(phase)
            at(x, -0.279, z, 0.147 * cos(phase * 2), 0.479 * sin(phase), tilt, () => {
              draw(serac, 0, 0, 0, w * 1.401, h, 3.628, fade(0x417993, 0xa5e7f1, (v + j) / 7), 2.64)
              draw(pebble, -0.141, h * 0.969 - 0.061, 0, w * 2.419, h * 0.167, 6.116, 0xe1f6ff, 2.69)
            })
          }
          draw(softPuff, 10.447, -0.466, 0, 10.631, 2.614 + 1.821 * wall, 14.261, 0xcde6f9, 2.69)
          if (v % 2 && wall > 0.57) pressureRidge(floor(d / 10), v, 1.331 + 1.762 * wall)
          if (near) {
            draw(pebble, 6.368, -0.041, -2.781, 2.35, near * (1.124 + 0.316 * cos(s)), 3.147, 0x99bdd4, 2.64)
            if (v % 2 === 0) spray(6.371, 0.537, -1.14, 1.213 * near)
          }
        },
        a,
        1,
        1
      )
    return true
  }

  // A ribbon of thaw water follows the shaded bank. Successive bays
  // meet at identical points. Hoofprints lead from the reeds to the ice.
  const thawWater = surface(8, 12, (j, t) => {
    const f = (TAU * j) / 12
    const x = 5.914 + 0.273 * sin(f) + 0.074 * sin(3 * f)
    return [x + (0.42 + 0.121 * cos(2 * f)) * cos(t), -0.039 + 0.078 * sin(t), j / 1.2 - 5]
  })
  const tracks = fittings(
    Array.from({ length: 4 }, (_, j) =>
      signs.map(a => [0.128 * j + 0.046 * a, 0.006, j * 0.567, 0.046, 0.021, 0.139])
    ).flat()
  )
  function marshThaw(d, v, near) {
    draw(thawWater, 0, 0, 0, 1, 1, 1, 0x6c9fa7, 2.644)
    if (d < 0 && near) draw(tracks, 6.683, 0, -3.048, near, 1, near, 0x678799, 2.64)
    const color = d < 0 ? 0x95b6c5 : 0x757c6d
    for (const a of signs) {
      const z = a * 2.147 + 0.378 * cos(v),
        x = 5.39 - 0.12 * a
      draw(pebble, x, -0.032, z, 0.543 + 0.11 * sin(v + a), 0.247, 1.431, color, d < 0 ? 2.64 : 3.45)
      if (d > 0) draw(riverReeds, x + 0.072, -0.09, z, 0.731, 0.754, 1.452, 0x7d853e, 3.51)
    }
  }

  // Orchard terraces sit above the retaining wall. The last crates
  // share the fruit colours and slatted fronts of the stalls below.
  function orchard(s, d, near) {
    const y = 0.144 + step(88, 0, -d) * 1.692
    for (const a of signs)
      at(
        0,
        0,
        0,
        0,
        0,
        0,
        () => {
          for (let k = 0; k < 2; k++) {
            const x = 19.133 + 6 * k,
              h = y + 0.886 + 2.301 * k
            box(x, h - 2.747, 0, 6.039, 5.515, 10, 0x866943, 6.07)
            box(x, h - 0.087, 0, 6.314, 0.316, 10, 0x7a814f, 3.45)
            draw(softPuff, x, h, 0.918, 5.626, 1.558, 9.968, 0x5c693d, 2.678)
            if (k === 1 || d < -30)
              plumb(() => {
                const v = s * 2.733 + a + k,
                  z = 2.791 * cos(v)
                cyl(x, h + 1.693, z, 0.49, 4.115, 0x675132, 0.691, 6, 3.04)
                draw(softPuff, x, h + 4.176, z, 5.659, 4.117, 6.183, 0x376039, 2.678)
                draw(softPuff, x - 1.268, h + 3.582, z + 1.046, 3.656, 2.913, 4.277, 0x6c7a3a, 2.678)
                if (near && k === 0)
                  for (let j = -2; j <= 2; j++)
                    draw(
                      gem,
                      x - 2.689 + 0.097 * j * j,
                      h + 3.398 + 0.222 * cos(v + j * 2.62),
                      z + 1 + 0.493 * j,
                      0.237 * near,
                      0.26 * near,
                      0.284 * near,
                      j % 2 ? 0xcc6532 : 0xf2a33d,
                      3.63
                    )
              })
          }
          if (d === -35 || (d === -55 && a > 0)) {
            for (let j = -1; j <= 1; j++) {
              box(7.189, y + 0.422, 2.544 + 1.388 * j, 1.097, 0.808, 1.31, 0x955432, 3.04)
              box(7.194, y + 0.774, 2.544 + 1.388 * j, 1.164, 0.141, 1.367, 0xc08849, 3.04)
              draw(pebble, 7.196, y + 0.849, 2.544 + 1.388 * j, 0.911, 0.449, 1.183, j ? 0xed892b : 0xa73629, 3.63)
            }
          }
        },
        a,
        1,
        1
      )
  }

  // Hand trolley wheels ride on the raised apron. Phase comes from
  // travel so that the boots plant even as the worker slows to park.
  function shipment(clock, near) {
    const travel = 5.031 * step(-2.411, 0.183, clock)
    at(7.494, 0.194, travel - 3.33, 0, 0, 0, () => {
      const tint = 0xdb732a,
        skin = 0x9d6e51,
        work = 0x264154
      const waist = 0.904 + 0.031 * cos((2 * TAU * travel) / 1.364)
      box(0, 0.321, 1.437, 1.141, 0.151, 1.717, 0x365468, 6.29)
      rod([-0.444, 1.017, 0.482], [0.444, 1.017, 0.482], 0.057, graphite, 1, 7, 4.12)
      for (let j = 0; j < 2; j++) {
        box(0, 0.598 + 0.414 * j, 1.512, 1.033, 0.401, 1.377, j ? 0xbd8154 : 0x92522e, 3.04)
        box(0, 0.74 + 0.414 * j, 1.52, 1.084, 0.081, 1.391, 0xe4ae69, 3.04)
      }
      draw(pebble, 0, 1.22, 1.535, 0.919, 0.344, 1.217, 0xed9224, 3.63)
      draw(shortsWaist, 0, waist - 0.018, 0, 1, 1, 1, work, 3.61)
      at(0, waist, 0, 0.137, 0, 0, () => {
        draw(shirt, 0, 0.284, 0, 0.49, 0.634, 0.389, tint, 3.63)
        guestHead(0.77, 0.016, skin, 0x352f2b, yellow, near, true)
      })
      for (const a of signs) {
        for (const z of [0.831, 2.076]) rod([a * 0.404, 0.164, z], [a * 0.532, 0.164, z], 0.328, graphite, 1, 9, 4.12)
        rod([a * 0.381, 0.273, 0.67], [a * 0.381, 1.023, 0.483], 0.062, oxide, 1, 7, 6.18)
        const hand = [a * 0.276, 1.017, 0.482],
          shoulder = [a * 0.211, waist + 0.463, 0.086]
        const elbow = bendJoint(shoulder, hand, [a * 0.313, -1, -0.651], 0.33, 0.326)
        guestArm(shoulder, elbow, hand, tint, skin, near)
        const u = mod(travel / 1.364 + (a < 0 ? 0.5 : 0), 1),
          back = clamp((u - 0.53) / 0.47)
        const foot = [
          a * 0.107,
          0.091 + 0.106 * sin(PI * back),
          1.364 * (0.265 - min(0.53, u) + 0.53 * ease(back)) - 0.091 * sin(PI * back)
        ]
        const hip = [a * 0.108, waist - 0.043, 0],
          knee = bendJoint(hip, foot, [0, 0, 1], 0.459, 0.471)
        rod(hip, knee, 0.207, work, 0.794, 7, 3.62)
        rod(knee, foot, 0.162, work, 0.711, 7, 3.62)
        at(...foot, 0.389 * sin(PI * back), 0, 0, () => guestFoot(0, -0.067, 0.037, graphite, true))
      }
    })
  }
  const factoryGlass = row(7, j => [0, 0, 1.294 * j - 3.884, 0.111, 1.323, 1.017])
  const doorSlats = row(8, j => [0, 0.371 * j, 0, 0.076, 0.101, 5.012])
  function customsShed(d, near) {
    for (const a of signs) {
      if (a > 0 && d >= -50) continue
      at(
        0,
        0,
        0,
        0,
        0,
        0,
        () => {
          box(16.714, 2.627, 0, 7.863, 8.337, 10, 0x875e43, 6.07)
          box(16.683, 6.731, 0, 8.317, 0.426, 10, 0xa05931, 6.23)
          draw(factoryGlass, 12.779, 5.197, 0, 1, 1, 1, 0x294557, 1.57)
          box(12.596, 3.823, 0, 1.494, 0.231, 6.843, 0x51636c, 6.29)
          box(12.042, 3.661, 0, 0.138, 0.116, 5.391, 0xffd191, 3.93)
          box(12.726, 1.782, 0, 0.193, 3.417, 5.211, 0x3f5861, 6.18)
          if (near) draw(doorSlats, 12.603, 0.461, 0, near, 1, 1, 0x253945, 6.29)
        },
        a,
        1,
        1
      )
    }
  }

  // The thaw opens onto a herd browsing at the tree line. Each animal
  // turns at its own approach distance. Only the neck and head animate,
  // so the short winter hooves never skate against the ice.
  const flankFur = hullMesh(
    [
      [-0.849, 0.014, 0.037, 1.161],
      [-0.674, 0.244, 0.281, 1.116],
      [-0.359, 0.293, 0.361, 1.056],
      [0.167, 0.278, 0.357, 1.033],
      [0.514, 0.263, 0.358, 1.105],
      [0.661, 0.232, 0.273, 1.119],
      [0.784, 0.041, 0.024, 1.154]
    ],
    10
  )
  const muzzle = hullMesh(
    [
      [-0.211, 0.016, 0.029, 0.014],
      [-0.087, 0.154, 0.211, 0.074],
      [0.147, 0.141, 0.174, 0.044],
      [0.339, 0.088, 0.113, -0.023],
      [0.471, 0.072, 0.076, -0.041],
      [0.493, 0.014, 0.023, -0.052]
    ],
    10
  )
  function deer(s, v, x, z, scale, buck, near) {
    const fur = buck ? 0x9a6238 : 0xab7347
    const phase = x * 0.747 + s + z
    const alert = step(-1.183 - 0.231 * cos(phase), -0.517, (D - s + z) / speedAt(s))
    const turn = -0.917 - 0.401 * cos(phase)
    at(
      x,
      0.016,
      z,
      0,
      turn,
      0,
      () => {
        hull(flankFur, fur, 3.62)
        draw(pebble, 0, 1.088, -0.731, 0.366, 0.42, 0.216, 0xe3d5b8, 3.62)
        rod([0, 1.31, -0.721], [0, 1.093, -0.934 + 0.078 * sin(phase + 4 * time)], 0.136, fur, 0.672, 7, 3.62)
        for (const a of signs)
          for (const j of signs) {
            const toe = 0.551 * j + 0.093 * a + 0.079 * sin(j + v)
            const hip = [0.193 * a, 1.11, j * 0.493]
            const knee = [0.218 * a, 0.519, toe - 0.118 + (j < 0 ? -0.084 : 0.048)]
            const foot = [a * 0.211, 0.061, toe]
            rod(hip, knee, j < 0 ? 0.276 : 0.211, fur, 0.324, 7, 3.62)
            rod(knee, foot, 0.094, 0x583a2d, 0.733, 6, 3.62)
            draw(pebble, foot[0], 0.041, toe + 0.027, 0.12, 0.127, 0.184, ink)
          }
        at(0, 1.159, 0.492, 0, -0.154 * alert, 0, () => {
          const t = mix(-0.814, buck ? 1.183 : 0.998, alert) + 0.047 * sin(phase + 3 * time)
          const y = 0.796 * sin(t),
            z = 0.796 * cos(t)
          rod([0, 0, 0], [0, y, z], 0.516, buck ? 0x614031 : fur, 0.547, 9, 3.62)
          at(0, y, z, mix(0.954, 0.358, alert), alert * (-1.31 - turn + 0.143 * sin(phase + 2 * time)), 0, () => {
            hull(muzzle, fur, 3.62)
            draw(pebble, 0, -0.053, 0.461, 0.174, 0.141, 0.167, ink)
            for (const a of signs) {
              const ear = 0.271 + 0.033 * sin(phase + 6 * time + a)
              rod([a * 0.107, 0.129, -0.079], [a * ear, 0.278, -0.196], 0.122, fur, 0.121, 6, 3.62)
              if (near) {
                draw(pebble, a * 0.128, 0.103, 0.136, 0.066 * near, 0.061, 0.069, ink)
                draw(pebble, a * 0.259, 0.226, -0.161, 0.059 * near, 0.114, 0.089, linen)
              }
              if (!buck) continue
              let p = [a * 0.079, 0.152, -0.041]
              for (let j = 0; j < 4; j++) {
                const q = [
                  a * (0.246 + 0.217 * j - 0.045 * j * j),
                  0.344 + 0.187 * j,
                  -0.076 - 0.23 * j + 0.039 * j * j
                ]
                rod(p, q, 0.073 - 0.011 * j, 0xd3be92, 0.817, 6, 3.03)
                if (j) rod(p, [p[0] + 0.114 * a, p[1] + 0.163, p[2] + 0.222], 0.051, 0xd3be92, 0.067, 5, 3.03)
                p = q
              }
            }
            if (near && alert > 0.91) {
              const old = occlusion
              for (let j = 0; j < 3; j++) {
                const r = mod(time * 0.861 + phase + 0.194 * j, 1)
                occlusion = 1 - (1 - old) * near * pulse(r) * 0.316 * step(0.913, 1, alert)
                const w = 0.286 + 0.511 * r
                draw(softPuff, 0.073 * r, -0.081 + 0.419 * r * r, 0.731 + r * 0.651, w, w * 0.694, w, 0xddf1fa, 8.31)
              }
              occlusion = old
            }
          })
        })
      },
      scale
    )
  }
  function forestEdge(s, d, near) {
    for (const a of signs)
      at(
        0,
        0,
        0,
        0,
        0,
        0,
        () => {
          const v = mod(floor(s / 10) + 3 * a, 7)
          if (d >= -45 && d < 36) marshThaw(d, v, near)
          draw(softPuff, 15.814, -0.197, 0, 12.822, 2.918, 15.317, 0xc9dde9, 2.69)
          if (v % 3 !== 1) plumb(() => slopeFir(13.215, 0.09, 1.54 * cos(v), 9.472 + v * 0.893, true, 0.652))
          if (d > 0) {
            const thaw = step(-5, 42, d)
            draw(pebble, 8.764, -0.156, 1.332, 5.67, 1.87, 10.74, 0x897762, 3.45)
            draw(softPuff, 8.903, 0.162, 1.211, 5.929, 1.62 - 0.774 * thaw, 10.634 - 3.46 * thaw, 0xe0f0fb, 2.69)
            if (v % 3 === 1) {
              rod([6.734, 0.127, -3.731], [8.69, 0.913, 3.193], 0.633, 0x7b563d, 0.941, 8, 3.03)
              rod([8.69, 0.913, 3.193], [8.708, 0.918, 3.276], 0.568, 0xa9815b, 0.981, 8, 3.03)
            }
            if (near) draw(riverReeds, 6.063, -0.041, -1.291, 1.384, 0.816 * near, 2.641, 0x72803d, 3.51)
            return
          }
          const buck = (a > 0 && d === -35) || (a < 0 && d === -65)
          const calf = (a < 0 && d === -15) || (a > 0 && d === -55)
          if (buck || calf) {
            deer(s, v, 7.979, 0.414, 1.224, buck, near)
            if (calf) deer(s, v + 1, 7.381, -1.787, 0.789, false, near)
            if (near) draw(riverReeds, 6.436, -0.019, 1.279, 1.147, 0.462 * near, 0.972, 0x96814b, 3.51)
          } else {
            draw(pebble, 8.526, -0.127, 1.812, 5.173, 1.418, 6.373, 0xe0ecf3, 2.69)
            if (v % 4 === 0) snowMarker(5.596, -1.211)
          }
        },
        a,
        1,
        1
      )
    return true
  }

  // Retractable market shades run in pairs of steel tracks. At the
  // restraints the fabric is taut, between them the folds deepen as
  // their spacing shortens. Drips fall outboard of the riding surface.
  const canvas = surface(6, 16, (i, t) => {
    const u = i / 16
    const fold = 0.138 * sin(i * half)
    return [-u, (fold - 0.173 * sin(PI * u)) * sin(t) ** 2 + 0.041 * sin(t), 3.119 * cos(t)]
  })
  function marketShade(s, d, a, v, h, tint, near) {
    const x = 6.241,
      roof = 6.451 + 0.417 * sin(d * 0.073)
    const t = step(-0.883, -0.117, (D - s) / speedAt(s))
    const reach = 5.794 - 3.738 * t + 0.288 * sin(s + a)
    for (const j of signs) {
      const z = 3.119 * j
      box(x, 0.5 * (roof + h), z, 0.152, roof - h + 0.347, 0.164, graphite, 6.29)
      box(x, h + 0.41, z, 0.365, 0.85, 0.356, 0x84715f, 6.08)
      girder([x, roof - 0.914, z], [x + 1.683, roof, z], 0.121, 0.156, 0x804b37, 6.18)
      box(x + 1.817, roof, z, 3.881, 0.211, 0.243, 0x985233, 6.18)
      if (a > 0) box(0, roof, z + 0.071 * j, 2 * x, 0.091, 0.102, 0x32424a, 6.29)
      if (near && skyState.rain > 0.046) {
        for (let i = 0; i < 4; i++) {
          const w = 0.046 * near * sqrt(skyState.rain)
          const f = mod(1.173 * time + 0.247 * i + v * 0.42, 1)
          draw(
            gem,
            x - 0.192 + 0.042 * sin(i * 5.19),
            roof - (roof - h - 0.32) * f * f,
            z + 0.083 * sin(i * 7.14),
            w,
            0.771 * f,
            w,
            ice,
            1.805
          )
        }
      }
    }
    draw(canvas, x, roof, 0, reach, 1 + 1.471 * t, 1, tint, 3.63)
    box(x - reach, roof - 0.041, 0, 0.127, 0.133, 6.441, 0xe0c4a1, 6.18)
    box(x, roof, 0, 0.386, 0.439, 6.477, 0x9b5040, 6.18)
    box(x - 0.154, roof - 0.216, 0, 0.162, 0.147, 6.116, 0xffb068, 3.93)
  }
  function oldArcade(s, d, near, fine) {
    const h = 0.229 + 1.091 * step(-3, -44, d),
      slope = M[6],
      pavement = (h + 0.0025) / M[5] - h + 0.218
    for (const a of signs)
      at(
        0,
        0,
        0,
        0,
        0,
        0,
        () => {
          const v = mod(floor(s / 10) + a, 7)
          const tint = [0xad4032, 0x275e6e, 0xd48e38, 0xad5535, 0x13665f, 0x923f38, 0xc86a41][v]
          const cut = d < 0 ? 5.729 : 4.79
          apron(cut + 5.82, 11.646, h - 0.153, 2.187)
          box(cut, h - 0.143, 0, 0.251, 0.337, 10, limestone, 6.06)
          if (d < 0 || v % 2) plumb(() => harbourHouse(9.514, h - 0.265, 3, 0x947261, graphite, near, fine))
          else plumb(() => at(0.881, h - 0.218, 0, 0, 0, 0, () => marketShop(v, near, fine, pavement, slope)))
          if (d < 0 || v % 2) {
            draw(marketCanopy, 8.203, h + 3.187, 0, 1.326, 1, 1.147, tint, 3.63)
            box(6.658, h + 2.678, 0, 0.111, 0.443, 8.641, tint, 3.63)
            box(6.653, h + 2.453, 0, 0.122, 0.074, 8.581, 0xffad59, 3.93)
            box(8.271, h + 0.454, 0, 1.299, 0.977, 6.487, 0x855634, 3.03)
            box(8.267, h + 0.966, 0, 1.619, 0.131, 6.614, 0xcd8e55, 3.04)
            if (near)
              for (let j = -2; j <= 2; j++) {
                const z = j * 1.281,
                  k = mod(j + v, 3)
                box(8.216, h + 1.127, z, 1.428, 0.256 * near, 1.232, 0x9d694a, 3.04)
                draw(pebble, 8.127, h + 1.317, z, 1.201, 0.424 * near, 1.143, [0xf89523, 0x95a942, 0xc13229][k], 3.62)
              }
          }
          marketShade(s, d, a, v, h, tint, near)
          if (v === 1 || v === 6) onlooker(6.733, h, 1.113, 12 + v, 'visitor', -half)
        },
        a,
        1,
        1
      )
    return true
  }

  // A reach stacker makes the last lift of the shift. The pivot and
  // two hydraulic cylinders share the same articulated head as the load.
  function reachStacker(clock, near, fine) {
    const lift = step(-1.642, -0.343, clock)
    const x = 7.651 + 0.351 * lift,
      y = 0.216 + 4.371 * lift
    const paint = 0xe69d31
    yardContainer(x, y, 0, 0xab3e27, near, fine)
    box(x, y + 2.814, 0, 1.913, 0.464, 9.761, paint, 6.19)
    box(x, y + 3.119, 0, 1.581, 0.314, 5.84, graphite, 6.29)
    for (const a of signs) {
      box(x, y + 2.793, a * 4.521, 2.979, 0.449, 0.449, graphite, 6.29)
      box(x - 1.262, y + 2.924, a * 4.519, 0.24, 0.271, 0.463, cream, 1.85)
      box(x - 1.499, y + 2.806, a * 4.514, 0.124, 0.126, 0.311, 0xffce75, 3.93)
    }
    const head = [x, y + 3.679, 0],
      pivot = [15.893, 2.856, 0]
    cyl(x, y + 3.386, 0, 0.867, 0.821, graphite, 0.967, 9, 6.29)
    girder(pivot, head, 0.639, 0.741, paint, 6.18)
    girder(
      pivot,
      pivot.map((p, i) => mix(p, head[i], 0.623)),
      0.761,
      0.849,
      0xbf7622,
      6.19
    )
    for (const a of signs) {
      const attach = [mix(pivot[0], x, 0.597), mix(pivot[1], head[1], 0.597), a * 0.39]
      const socket = [13.117, 1.718, a * 0.526]
      const joint = socket.map((p, i) => mix(p, attach[i], 0.517))
      rod(socket, joint, 0.293, paint, 1, 8, 6.18)
      rod(joint, attach, 0.176, alloy, 1, 8, 6.29)
      box(pivot[0], 2.221, a * 0.424, 0.771, 1.567, 0.211, graphite, 6.29)
    }
    rod([15.892, 2.856, -0.679], [15.892, 2.856, 0.679], 0.297, alloy, 1, 8, 6.29)
    at(13.576, 0, 0, 0, half, 0, () => {
      box(0, 1.367, 0, 2.947, 1.223, 6.522, 0x393e42, 6.29)
      box(0, 1.894, 0.449, 3.452, 0.818, 6.128, paint, 6.19)
      box(0, 1.109, 3.486, 3.521, 1.797, 0.884, graphite, 6.29)
      for (const a of signs) {
        for (const j of signs) tire(a * 1.438, 0.918, j * 2.176, 0.921, 0.794, paint)
        box(a * 1.719, 1.983, 0.327, 0.227, 0.197, 5.641, ink)
        box(a * 1.848, 1.928, 0.266, 0.039, 0.119, 4.269, 0xffb14a, 1.84)
        box(a * 1.486, 2.186, -2.766, 0.387, 0.269, 0.247, 0xffd05b, 3.93)
      }
      // Fork-side cab, offset from the boom for a clear view of the corners.
      box(-1.124, 2.468, -0.841, 1.322, 0.619, 2.406, graphite, 6.29)
      box(-1.132, 4.142, -0.864, 1.392, 0.197, 2.548, paint, 6.19)
      box(-1.115, 3.337, 0.236, 1.204, 1.597, 0.139, 0x314959, 6.33)
      for (const a of signs)
        for (const j of signs) box(-1.142 + a * 0.571, 3.329, -0.886 + j * 1.037, 0.131, 1.616, 0.148, ink)
      at(-1.157, 2.981, -0.811, 0, PI, 0, () => {
        draw(shirt, 0, 0.189, 0, 0.564, 0.613, 0.384, 0xe9681d, 3.63)
        guestHead(0.643, 0.044, 0x9e6843, 0x372920, 0, near, true)
        for (const a of signs) rod([a * 0.199, 0.306, 0], [a * 0.236, 0.107, 0.511], 0.131, 0xc66823, 0.731, 6, 3.61)
        box(0, 0.026, 0.581, 0.951, 0.181, 0.331, graphite, 6.29)
      })
      cyl(-1.574, 4.343, -0.061, 0.253, 0.224, 0xf09932, 0.714, 8, 3.93)
    })
  }
  function loadingBay(d, clock, near, fine) {
    for (const a of signs)
      at(
        0,
        0,
        0,
        0,
        0,
        0,
        () => {
          apron(14.983, 19.712, 0.037, 1.147)
          if (a > 0) {
            if (d === -25) reachStacker(clock, near, fine)
            if (d === -15 || d === -35) {
              box(10.417, 0.198, 0, 10.214, 0.028, 0.179, 0xd6a052, 1.84)
              for (const j of signs) {
                cyl(6.079, 0.849, j * 2.612, 0.316, 1.339, oxide, 0.861, 8, 6.29)
                cyl(6.079, 1.121, j * 2.612, 0.318, 0.211, limestone, 0.981, 8, 1.84)
              }
            }
            yardContainer(20.146, 0.194, 0, 0x3b5966, 0, 0)
          } else {
            const v = mod(d, 7)
            for (let j = 0; j <= v % 3; j++)
              yardContainer(10.719, 0.194 + 2.591 * j, 0, [0xad4b2f, 0x335c67, 0xb67d39][(j + v) % 3], near, 0)
            draw(frontierRail, 5.813, 0.227, 0, 1, 0.868, 0.976, graphite, 6.29)
            if (d === -15) shipment(clock, near)
          }
        },
        a,
        1,
        1
      )
    return true
  }
  return function frontierTransfer(s, sec, branch) {
    if (branch || min(sec.u, sec.end) > 104) return false
    const d = sec.u < sec.end ? sec.u : -sec.end,
      edge = s - d
    if (!edge) return false
    const i = d > 0 ? frontierOrder[mod(sec.slot - 1, 12)] : sec.index
    const dist = abs(s - D) / (0.64 + 0.36 * geomDetail)
    const near = step(68, 26, dist),
      fine = step(37, 13, dist)
    const clock = (D - edge) / speedAt(edge)
    switch (i) {
      case 0:
        if (d === -5) plumb(() => launchCrane(clock))
        if (d > 0 && d < 68) return berth(s, sec, d, near, fine)
        break
      case 1:
        if (d === -5 || d === -15) slipway(d)
        if (d > 0 && d < 20) return intake(d, clock, near)
        break
      case 4:
        if (d > -88 && d < 31) millRace(s, d, near)
        if (d < 0 && d > -73) riverside(d, near)
        if (d > 0 && d < 31) return millQuay(d, near, fine)
        break
      case 3:
        if (d < 0 && d > -54) return wetland(s, d, near)
        break
      case 2:
        if (d > -60 && d < 100) return mineral(s, d, clock, near)
        break
      case 5:
        if (d > -48 && d < 58) return vents(s, d, clock, near)
        break
      case 6:
        if (d < 0 && d > -30) return thermalLip(s, d, clock)
        if (d === 35) {
          plumb(narrows)
          return true
        }
        break
      case 7:
        if (d === -25) {
          plumb(() => {
            cableway(clock, near)
            stationStairs(s)
          })
          return true
        }
        break
      case 9:
        if (d > -70 && d < 50) return icefall(s, d, near)
        break
      case 10:
        if (d > -80 && d < 40) return forestEdge(s, d, near)
        break
      case 8:
        if (d >= -75 && d < 0) orchard(s, d, near)
        if (d > -30 && d < 40) return oldArcade(s, d, near, fine)
        break
      case 11:
        if (d >= -95 && d < 0) customsShed(d, near)
        if (d > -50 && d < 0) return loadingBay(d, clock, near, fine)
        break
    }
    return false
  }
})()
