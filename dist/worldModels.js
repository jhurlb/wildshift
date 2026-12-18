'use strict'
import {
  PI,
  TAU,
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
  floor,
  gem,
  geomDetail,
  globe,
  half,
  max,
  mesh,
  min,
  mix,
  pow,
  prism,
  quad,
  rod,
  round,
  sin,
  sphere,
  step
} from './render.js'
import { crown, loft, sampleKeys, surface } from './models.js'
import { berry, cream, ink, orange, signs, turq, yellow } from './route.js'
import { navy } from './rider.js'
import { carbon, vermilion } from './coast.js'
import { linen } from './strand.js'
import { alloy, graphite } from './crossings.js'
// Section profiles are shared, indexed meshes. Stations run along the
// length of a body. Width, depth and centre offset interpolate at each ring.
export function hullMesh(stations, sides = 20, steps = 2, shape = 1) {
  const curve = v => Math.sign(v) * pow(abs(v), shape)
  return surface(sides, (stations.length - 1) * steps, (i, a) => {
    const j = i / steps,
      k = min(floor(j), stations.length - 2)
    const [, w, h, y] = sampleKeys(stations, j, false)
    return [
      curve(sin(a)) * max(0.00001, w),
      mix(stations[k][0], stations[k + 1][0], j - k),
      curve(cos(a)) * max(0.00001, h) - (y || 0)
    ]
  })
}
export function hull(body, c, g = 4.03, x = 0, y = 0, z = 0) {
  at(x, y, z, half, 0, 0, () => draw(body, 0, 0, 0, 1, 1, 1, c, g))
}
// Wings use Y as their span, X for thickness and Z for chord.
export function wing(mesh, a, c, g = 4.01) {
  at(0, 0, 0, 0, 0, -a * half, () => draw(mesh, 0, 0, 0, 1, 1, 1, c, g))
}
export const gullBody = hullMesh(
  [
    [-0.59, 0, 0, 0.053],
    [-0.36, 0.082, 0.066, 0.008],
    [-0.12, 0.149, 0.127, 0.01],
    [0.158, 0.16, 0.139, 0.015],
    [0.344, 0.112, 0.119, 0.053],
    [0.451, 0.074, 0.091, 0.103],
    [0.47, 0, 0, 0.106]
  ],
  16
)
export const gullArm = loft(
  [
    [-0.024, 0.036, 0.176, 0.078],
    [0.17, 0.058, 0.265, 0.064],
    [0.48, 0.044, 0.25, 0.033],
    [0.74, 0.027, 0.173, -0.028]
  ],
  13
)
export const gullHand = loft(
  [
    [-0.073, 0.029, 0.193, 0.004],
    [0.095, 0.031, 0.205, -0.037],
    [0.292, 0.021, 0.142, -0.168],
    [0.476, 0.007, 0.058, -0.311],
    [0.503, 0, 0, -0.332]
  ],
  13
)
export function gull(t, c, glide = 0, skimmer = false, young = false) {
  const stroke = t * 7,
    beat = 1 - 0.83 * glide
  const back = young ? 0x4f443a : 0x27212a
  if (skimmer) {
    // A dark mantle, white throat and longer lower mandible distinguish
    // river skimmers from the gulls crossing the open bay.
    at(0, 0, 0, 0, 0, 0, () => hull(gullBody, c, 5.37), 1.27, 1.196, 1.13)
    draw(crown, 0, 0.106, -0.078, 0.369, 0.211, 0.931, back, 5.37)
    ball(0, 0.161, 0.439, 0.342, 0.324, 0.361, linen, 5.37)
    ball(0, 0.218, 0.423, 0.343, 0.237, 0.382, back, 5.37)
    rod([0, 0.141, 0.547], [0, 0.097, 0.766], 0.124, 0xff5b0c, 0.653, 9)
    rod([0, 0.097, 0.766], [0, 0.063, 0.926], 0.081, back, 0.162, 9)
    rod([0, 0.092, 0.687], [0, 0.048, 0.987], 0.046, back, 0.236, 8)
  } else {
    hull(gullBody, c, 5.37)
    ball(0, 0.154, 0.388, 0.292, 0.273, 0.323, linen, 5.37)
    rod([0, 0.145, 0.483], [0, 0.121, 0.747], 0.093, 0xdb8627, 0.235, 9)
    rod([0, 0.121, 0.732], [0, 0.089, 0.742], 0.032, 0xaa5021, 0.42, 7)
  }
  for (const a of signs) {
    if (skimmer) {
      ball(a * 0.146, 0.202, 0.513, 0.054, 0.057, 0.053, ink)
      if (!young) ball(a * 0.157, 0.211, 0.533, 0.016, 0.016, 0.014, cream)
    } else ball(a * 0.117, 0.187, 0.456, 0.046, 0.048, 0.04, ink)
    at(
      0,
      0.038,
      0,
      skimmer ? 0.254 : 0,
      0,
      a * ((skimmer ? 0.223 : 0.119) + 0.108 * glide + 0.52 * beat * sin(stroke)),
      () => {
        wing(gullArm, a, skimmer ? back : c, 5.37)
        at(
          a * 0.696,
          0,
          -0.028,
          0.1 * cos(stroke),
          0,
          a * (-0.24 + 0.136 * glide + 0.39 * beat * sin(stroke - 0.88)),
          () => {
            wing(gullHand, a, skimmer ? back : 0x39454d, 5.37)
            if (young) return
            for (let j = 0; j < 5; j++) {
              at(a * (0.205 + 0.064 * j), -0.003, -0.211 - 0.026 * j, 0, -a * (0.61 + 0.119 * j), 0, () => {
                draw(
                  crown,
                  0,
                  0,
                  -0.073,
                  0.102,
                  0.027,
                  0.345 - 0.009 * j,
                  skimmer ? back : j > 2 ? 0x253541 : 0x56626b,
                  5.37
                )
              })
            }
            draw(crown, 0.27 * a, 0.016, -0.119, 0.146, 0.023, 0.086, cream, 5.37)
          }
        )
      },
      1,
      skimmer ? 1.38 : 1,
      skimmer ? 1.282 : 1
    )
    at(0, 0.044, -0.333, 0, -a * 0.325, 0, () => draw(crown, 0, 0, -0.17, 0.152, 0.036, 0.417, 0xa7a9a3, 5.37))
  }
}
const aircraftBody = hullMesh(
  [
    [-1.581, 0, 0, 0.124],
    [-1.472, 0.065, 0.111, 0.121],
    [-1.11, 0.097, 0.14, 0.096],
    [-0.53, 0.205, 0.206, 0.038],
    [-0.07, 0.318, 0.341, 0],
    [0.55, 0.369, 0.364, -0.031],
    [0.99, 0.352, 0.327, -0.048],
    [1.26, 0.318, 0.294, -0.039],
    [1.379, 0.289, 0.261, -0.03],
    [1.395, 0, 0, -0.03]
  ],
  22
)
const flightDeck = hullMesh(
  [
    [-0.398, 0, 0, 0.197],
    [-0.098, 0.246, 0.151, 0.262],
    [0.241, 0.309, 0.196, 0.309],
    [0.48, 0.294, 0.178, 0.317],
    [0.791, 0.259, 0.095, 0.255],
    [0.93, 0, 0, 0.216]
  ],
  16,
  2,
  0.76
)
const aerofoil = loft(
  [
    [-0.089, 0.072, 0.441, 0.046],
    [0.451, 0.098, 0.413, 0.032],
    [1.108, 0.06, 0.346, -0.014],
    [1.343, 0.034, 0.309, -0.031],
    [1.406, 0.018, 0.22, -0.052],
    [1.417, 0, 0, -0.072]
  ],
  16,
  0,
  0.75
)
const tailplane = loft(
  [
    [-0.05, 0.039, 0.293],
    [0.31, 0.043, 0.263, -0.021],
    [0.699, 0.029, 0.161, -0.134],
    [0.781, 0, 0, -0.159]
  ],
  12
)
export function propPlane(c) {
  hull(aircraftBody, 0xe5d5b4)
  hull(flightDeck, 0x264963, 3.86)
  const axial = (z1, z2, d, col, g) => rod([0, -0.03, z1], [0, -0.03, z2], d, col, 1, 24, g)
  axial(1.11, 1.377, 0.645, c, 4.01)
  axial(1.378, 1.398, 0.606, graphite, 4.12)
  axial(1.387, 1.49, 0.139, alloy, 4.2)
  for (const a of signs) {
    at(0, 0.114, 0, 0, 0, a * 0.064, () => {
      wing(aerofoil, a, c)
      for (const x of [1.08, 1.205])
        at(a * x, 0, -0.008, 0, 0, 0, () => draw(crown, 0, 0, 0, 0.083, 0.133, 0.676, linen, 4.04))
      // The nose faces +Z. Starboard is the viewer's left on approach.
      // Seat the lenses on the leading edge, clear of the propeller arc.
      round(a * 1.353, 0, 0.19, 0.119, 0.114, 0.203, 0.049, a < 0 ? 0x27e596 : 0xff3524, 3.94)
      rod([a * 0.887, 0, 0.279], [a * 0.887, 0, 0.414], 0.193, graphite, 0.953, 10, 4.12)
      rod([a * 0.887, 0, 0.409], [a * 0.887, 0, 0.438], 0.152, 0xffefca, 1, 10, 3.93)
    })
    at(0, 0.12, -1.209, 0, 0, 0, () => wing(tailplane, a, c))
    rod([a * 0.235, -0.249, 0.437], [a * 0.477, -0.531, 0.406], 0.061, alloy, 1, 9, 4.21)
    rod([a * 0.224, -0.213, 0.753], [a * 0.477, -0.531, 0.406], 0.043, graphite)
    rod([a * 0.417, -0.526, 0.408], [a * 0.546, -0.526, 0.408], 0.275, ink, 1, 18, 4.14)
    rod([a * 0.541, -0.526, 0.408], [a * 0.559, -0.526, 0.408], 0.151, alloy, 1, 12, 4.21)
    rod([a * 0.237, -0.188, 0.632], [a * 1.05, 0.141, 0.07], 0.032, alloy, 1, 7, 4.21)
    rod([a * 0.309, 0.184, 0.378], [a * 0.245, 0.485, 0.389], 0.04, c)
    rod([a * 0.244, 0.476, 0.385], [a * 0.193, 0.272, 0.785], 0.03, c)
    rod([a * 0.215, 0.038, -0.456], [a * 0.103, 0.096, -1.21], 0.042, c, 0.35, 7)
    rod([0.041 * a, -0.059, -1.014], [0.041 * a, -0.196, -1.136], 0.032, graphite)
  }
  rod([-0.04, -0.21, -1.136], [0.04, -0.21, -1.136], 0.141, ink, 1, 12, 4.13)
  at(0, 0.109, -1.266, -0.279, 0, 0, () => draw(tailplane, 0, 0, 0, 1.41, 0.857, 0.988, c, 4.02))
  at(0, -0.03, 1.489, 0, 0, time * 22, () => {
    for (let i = 0; i < 3; i++)
      at(0, 0, 0, 0, 0, (i * TAU) / 3, () => {
        draw(crown, 0.012, 0.448, 0, 0.118, 0.803, 0.063, 0x182128, 4.33)
        round(0.012, 0.783, 0, 0.079, 0.071, 0.049, 0.019, yellow, 4.03)
      })
    ball(0, 0, 0.063, 0.237, 0.237, 0.334, alloy, 4.2)
  })
}
// A rescue crew holds station above the snow line. The bubble, skid
// gear and tail all rock under the same rotor mast as the pilot banks.
const rescueBody = hullMesh(
  [
    [-2.25, 0, 0, 0.26],
    [-1.71, 0.402, 0.433, 0.202],
    [-1.13, 0.71, 0.636, 0.064],
    [-0.51, 0.832, 0.794, 0],
    [0.58, 0.841, 0.764, -0.031],
    [1.44, 0.711, 0.488, -0.176],
    [2.023, 0.385, 0.291, -0.207],
    [2.156, 0, 0, -0.182]
  ],
  18,
  2,
  0.81
)
const rescueGlass = hullMesh(
  [
    [0.134, 0, 0, 0.152],
    [0.181, 0.761, 0.438, 0.212],
    [0.759, 0.869, 0.551, 0.232],
    [1.223, 0.828, 0.511, 0.219],
    [1.734, 0.736, 0.446, 0.123],
    [2.119, 0.376, 0.29, 0.036],
    [2.18, 0, 0, -0.024]
  ],
  18,
  2,
  0.815
)
const rescueArch = loft(
  [
    [0.695, 0.855, 0.535, -0.226],
    [0.717, 0.889, 0.575, -0.226],
    [0.795, 0.891, 0.574, -0.231],
    [0.821, 0.864, 0.539, -0.231]
  ],
  18,
  0,
  0.815
)
// Trace the mullion along the actual crown of the windscreen. Straight
// struts between the upper rail and the nose sink under the glazing.
const rescueMullion = surface(8, 9, (i, a) => {
  const [, z, y] = rescueGlass.grid[(3 + i) * 18 + 9]
  return [-0.041 * sin(a), z + 0.033 * cos(a), y - 0.035 * cos(a)]
})
export function alpineRescue(red = 0xd4351e, trim = 0xf4e6c3, winch = false) {
  const glass = 0x203449
  hull(rescueBody, red, winch ? 1.857 : 4.03)
  hull(rescueGlass, glass, 3.86)
  hull(rescueArch, trim)
  hull(rescueMullion, trim)
  round(0, 0.741, -0.441, 1.024, 0.562, 1.879, 0.223, trim, winch ? 1.86 : 4.02)
  for (const a of signs) {
    rod([a * 0.286, 0.767, -1.27], [a * 0.286, 0.776, -1.776], 0.326, alloy, 0.819, 12, 6.52)
    rod([a * 0.286, 0.776, -1.74], [a * 0.286, 0.776, -1.794], 0.221, ink)
    at(a * 0.771, 0.184, -0.372, 0, a * half, 0, () => {
      round(0, 0, 0, 0.964, 0.704, 0.182, 0.136, trim, 4.02)
      round(0, 0, 0.085, 0.85, 0.59, 0.049, 0.101, glass, 3.86)
      box(0.279, -0.418, 0.073, 0.215, 0.056, 0.061, graphite)
    })
    rod([a * 0.748, -0.312, -0.747], [a * 0.796, -0.326, 0.626], 0.096, trim)
    for (const z of [-0.781, 0.899]) rod([a * 0.479, -0.553, z], [a * 0.926, -1.145, z], 0.099, graphite)
    rod([a * 0.926, -1.145, -1.72], [a * 0.926, -1.145, 1.52], 0.124, graphite)
    rod([a * 0.926, -1.145, 1.49], [a * 0.926, -1.037, 1.797], 0.124, graphite, 0.692)
    round(a * 1.112, 0.383, -4.053, 0.12, 0.121, 0.182, 0.039, a > 0 ? 0xff3a23 : 0x2fe497, 3.94)
  }
  rod([0, 0.015, 2.197], [0, -0.207, 2.145], 0.08, trim)
  ball(0, -0.554, 1.68, 0.451, 0.412, 0.466, graphite)
  ball(0, -0.64, 1.836, 0.28, 0.236, 0.19, cream, 3.94)
  // Leave the swept tip of the fin outside the main rotor disk.
  rod([0, 0.124, -1.232], [0, 0.383, -5.715], 0.812, red, 0.287, 12, 4.02)
  rod([0, 0.31, -4.46], [0, 0.338, -4.858], 0.451, trim, 0.913, 12, 4.02)
  beam([0, -0.25, -5.364], [0, 1.822, -5.936], 0.143, red, cube, 0.534, 4.02)
  round(0, 0.383, -4.053, 2.241, 0.084, 0.443, 0.041, trim, 4.02)
  round(0, 1.835, -5.959, 0.145, 0.15, 0.326, 0.063, trim, 3.94)
  rod([-0.111, 0.777, -5.711], [0.236, 0.777, -5.711], 0.209, alloy)
  at(0.234, 0.777, -5.711, time * 39, 0, 0, () => {
    box(0, 0, 0, 0.056, 1.69, 0.123, graphite)
    for (const a of signs) box(0, a * 0.842, 0, 0.059, 0.1, 0.121, trim)
  })
  cyl(0, 1.246, -0.183, 0.18, 0.732, alloy, 1, 10, 6.52)
  cyl(0, 1.316, -0.183, 0.394, 0.096, alloy, 1, 10, 6.52)
  cyl(0, 1.571, -0.183, 0.495, 0.191, graphite, 0.83)
  for (let j = 0; j < 3; j++)
    at(0, 1.589, -0.183, 0, time * 24 + (j * TAU) / 3, 0, () => {
      rod([0.157, -0.263, 0], [0.462, 0, 0], 0.053, alloy)
      box(2.421, 0, 0, 4.478, 0.058, 0.232, graphite)
      box(4.754, 0, 0, 0.188, 0.059, 0.232, 0xffb325)
    })
}
function envelopePanel(cut) {
  const rings = [
    [1.796, 0.297],
    [2.144, 0.398],
    [2.727, 0.866],
    [3.283, 1.165],
    [3.924, 1.257],
    [4.424, 1.204],
    [4.91, 0.924],
    [5.24, 0.45],
    [5.293, 0.198],
    [5.301, 0]
  ]
  const o = []
  for (let j = cut; j < 16; j += 2) {
    const point = (i, k) => {
      let [h, r] = sampleKeys(rings, i / 2, false)
      const a = (TAU * (j + k / 4)) / 16
      r *= 1 + 0.039 * sin((PI * k) / 4)
      return [sin(a) * r, h, cos(a) * r]
    }
    for (let i = 0; i < 18; i++)
      for (let k = 0; k < 4; k++) quad(o, point(i, k), point(i, k + 1), point(i + 1, k + 1), point(i + 1, k))
  }
  return mesh(o)
}
export const gores = [envelopePanel(0), envelopePanel(1)]

// Wildlife. Use continuous section sweeps through the spine and separate
// lifting surfaces. Joint roots overlap inside the body throughout the stroke.
const swimmer = hullMesh(
  [
    [-0.552, 0, 0, 0.012],
    [-0.49, 0.064, 0.071, 0.016],
    [-0.263, 0.091, 0.156, 0],
    [-0.053, 0.084, 0.164, 0.007],
    [0.19, 0.067, 0.109, 0.007],
    [0.411, 0.019, 0.036, 0.018],
    [0.459, 0, 0, 0.018]
  ],
  8,
  1
)
export const fanFin = prism([
  [-0.068, 0],
  [0.239, -0.187],
  [0.125, 0],
  [0.239, 0.187]
])
export const fleck = globe(3, true)
export function reefFish(phase, c) {
  hull(swimmer, c, 5.42)
  at(0, 0.018, 0.411, 0, -half + 0.54 * sin(phase * 3), 0, () => draw(fanFin, 0, 0, 0, 1, 1, 0.032, c, 5.42))
  const near = step(23, 10, abs(M[11]) / (0.37 + 0.63 * geomDetail))
  if (!near) return
  for (const a of signs) {
    draw(fleck, 0.083 * a, 0.047, -0.351, 0.047 * near, 0.055 * near, 0.061 * near, 0x091921)
    at(0.061 * a, -0.023, -0.063, 0.23, -a * 0.21, 0, () =>
      draw(fleck, a * 0.039, 0, 0.059, 0.043 * near, 0.124 * near, 0.217, 0xc2d7bf, 5.42)
    )
  }
  draw(fleck, 0, 0.146, -0.011, 0.033 * near, 0.133 * near, 0.49, c, 5.42)
}
const carapace = hullMesh(
  [
    [-0.79, 0, 0, 0.074],
    [-0.697, 0.279, 0.127, 0.094],
    [-0.483, 0.511, 0.263, 0.109],
    [-0.183, 0.649, 0.341, 0.134],
    [0.114, 0.671, 0.351, 0.129],
    [0.423, 0.586, 0.296, 0.097],
    [0.609, 0.447, 0.176, 0.082],
    [0.719, 0, 0, 0.066]
  ],
  22,
  2
)
const turtleRim = hullMesh(
  [
    [-0.828, 0, 0, 0.068],
    [-0.74, 0.247, 0.043, 0.06],
    [-0.456, 0.567, 0.058, 0.054],
    [-0.17, 0.681, 0.071, 0.049],
    [0.139, 0.704, 0.06, 0.032],
    [0.441, 0.618, 0.051, 0.039],
    [0.608, 0.466, 0.037, 0.051],
    [0.736, 0, 0, 0.083]
  ],
  16
)
const flipper = loft(
  [
    [-0.193, 0.067, 0.112, 0.036],
    [0.011, 0.129, 0.181],
    [0.201, 0.113, 0.192, -0.041],
    [0.466, 0.087, 0.162, -0.162],
    [0.748, 0.041, 0.081, -0.427],
    [0.833, 0, 0, -0.557]
  ],
  12
)
export function seaTurtle(t, shell) {
  const stroke = t * 3.2
  const skin = fade(0x9a912e, shell, 0.35),
    creamScales = 0xffe29b
  hull(turtleRim, creamScales, 5.35)
  hull(carapace, shell, 5.31)
  draw(crown, 0, -0.082, 0, 1.273, 0.446, 1.328, 0xf3c467, 5.35)
  rod([0, 0.063, 0.423], [0, 0.117, 0.801], 0.298, skin, 1.07, 12, 5.34)
  at(0, 0.121, 0.797, 0.091 * sin(stroke), 0.103 * cos(stroke), 0, () => {
    draw(crown, 0, 0.033, 0.033, 0.463, 0.393, 0.636, skin, 5.34)
    draw(crown, 0, -0.059, 0.081, 0.428, 0.22, 0.562, creamScales, 5.35)
    for (let a of signs) {
      ball(0.169 * a, 0.068, 0.184, 0.123, 0.133, 0.128, 0xffcc50)
      ball(0.186 * a, 0.077, 0.211, 0.084, 0.091, 0.094, 0x23150b)
      draw(fleck, 0.187 * a, 0.096, 0.253, 0.026, 0.022, 0.025, linen)
      draw(fleck, 0.054 * a, 0.063, 0.337, 0.027, 0.024, 0.022, ink)
      rod([a * 0.13, -0.017, 0.261], [a * 0.028, -0.009, 0.357], 0.015, 0x602612)
    }
  })
  for (let a of signs) {
    at(0.489 * a, 0.024, 0.396, 0.159 * cos(stroke), a * 0.17, a * (0.104 + 0.598 * sin(stroke)), () => {
      // Pale outer edge and dark shoulder stay attached through the stroke.
      wing(flipper, a, skin, 5.34)
      at(0.005 * a, -0.022, 0.016, 0, 0, 0, () => wing(flipper, a, creamScales, 5.35), 1, 0.91, 1.132)
    })
    at(0.377 * a, -0.055, -0.465, 0, -0.521 * a, 0.178 * a * cos(stroke), () => {
      draw(crown, 0.119 * a, 0, -0.176, 0.364, 0.118, 0.617, skin, 5.34)
      draw(sphere, 0.117 * a, -0.017, -0.201, 0.319, 0.113, 0.613, 0xf4bf67, 5.35)
    })
  }
  rod([0, 0, -0.567], [0, -0.052, -0.857], 0.138, skin, 0.052, 8, 5.34)
}
const rayBody = hullMesh(
  [
    [-0.906, 0, 0, 0],
    [-0.576, 0.193, 0.112, -0.004],
    [-0.114, 0.487, 0.249, -0.008],
    [0.291, 0.496, 0.239, -0.008],
    [0.591, 0.407, 0.151, 0.011],
    [0.692, 0, 0, 0.019]
  ],
  20
)
// A travelling bend rolls through each fin from shoulder to tip. Share
// the rest/extended shapes across both sides and morph the normals too.
const rayMembrane = (() => {
  const wing = [],
    wingUp = [],
    band = [],
    bandUp = []
  function ring(i, j, rise) {
    const u = i / 12,
      a = (j * TAU) / 16,
      mid = sin(PI * u),
      v = cos(a)
    const x = 0.143 + 1.225 * u,
      span = 0.51 * (1 - u ** 1.47) + 0.005
    const y = 0.273 * mid - 0.24 * u + rise * 0.694 * u * u
    const tangent = (0.273 * PI * cos(PI * u) - 0.24 + rise * 1.388 * u) / 1.225
    const z = 0.071 + 0.083 * mid - 0.252 * u * u
    const h = 0.011 + 0.142 * (1 - u)
    return [x, y + h * sin(a), z + span * v, -tangent * sin(a), sin(a), (v * h) / span]
  }
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 16; j++) {
      const edge = j <= 1 || j >= 14 || (j >= 6 && j <= 9) || i === 11
      for (let [r, o] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [1, 1],
        [0, 1],
        [0, 0]
      ]) {
        ;(edge ? band : wing).push(...ring(i + r, j + o, 0))
        ;(edge ? bandUp : wingUp).push(...ring(i + r, j + o, 1))
      }
    }
  return [mesh(wing, wingUp), mesh(band, bandUp)]
})()
export function eagleRay(t, c, sail) {
  const stroke = t * 3.1
  hull(rayBody, c, 5.396)
  for (let a of signs) {
    at(0, 0, 0, 0.076 * cos(stroke), 0, a * (0.168 * sin(stroke) - 0.03 + sail * (0.184 - 0.047 * sin(stroke))), () => {
      const fold = mix(0.5 + 0.5 * sin(stroke - 1.27), 1, 0.247 * sail)
      draw(rayMembrane[0], 0, 0, 0, a, 1, 1, c, 5.39, fold)
      draw(rayMembrane[1], 0, 0, 0, a, 1, 1, 0xc5fbff, 5.357, fold)
    })
    rod([a * 0.222, 0.045, 0.478], [a * 0.257, 0.022, 0.846], 0.202, c, 0.57, 12, 5.39)
    rod([a * 0.257, 0.022, 0.838], [a * 0.198, 0.054, 0.917], 0.123, 0xddeeff, 0.35, 10, 5.357)
    ball(0.336 * a, 0.149, 0.379, 0.175, 0.144, 0.217, c, 5.39)
    ball(0.364 * a, 0.163, 0.444, 0.081, 0.093, 0.098, 0xf3b537)
    draw(fleck, 0.384 * a, 0.174, 0.461, 0.069, 0.068, 0.077, ink)
    for (let j = 0; j < 5; j++) {
      const y = -0.257 + 0.004 * (j - 2.32) ** 2,
        z = 0.288 - 0.1 * j
      rod([a * 0.151, y, z], [a * 0.269, y + 0.026, z - 0.014], 0.024, 0x334142, 0.76, 6)
    }
  }
  let prev = [0, 0, -0.624]
  for (let j = 1; j <= 7; j++) {
    const u = j / 7,
      next = [u * u * 0.254 * sin(stroke - u * 1.73), -0.131 * sin(u * PI), -0.624 - 1.418 * u]
    rod(prev, next, 0.078 - 0.008 * j, navy, 0.83, 7)
    prev = next
  }
}
const bell = surface(36, 11, (i, a) => {
  const u = i / 11,
    theta = u * half,
    r = cos(theta) * (1.058 + 0.037 * sin(12 * a) + 0.028 * cos(7 * a))
  return [r * sin(a), 0.874 * sin(theta) + 0.078 * cos(12 * a) * (1 - u), r * cos(a)]
})
const oralArm = surface(7, 14, (i, a) => {
  const u = i / 14,
    r = (0.72 + 0.28 * cos(5 * PI * u)) * (1 - u * 0.66)
  return [0.073 * sin(u * 11) + 0.137 * r * sin(a), -u, 0.055 * cos(16 * u) + 0.127 * r * cos(a)]
})
export function jellyBell(t, c) {
  const pulse = sin(t * 3),
    r = 1 - 0.086 * pulse,
    h = 2.053 + 0.111 * pulse
  at(0, h, 0, 0, 0, 0, () => {
    draw(bell, 0, 0, 0, r, 1 + 0.114 * pulse, r, c, 5.47)
    draw(crown, 0, 0.071, 0, r * 2.096, 0.499, r * 2.096, 0xffad5a, 5.46)
    for (let j = 0; j < 12; j++) {
      const a = (j * TAU) / 12
      draw(sphere, 0.92 * r * sin(a), -0.011, 0.92 * r * cos(a), 0.259, 0.201, 0.259, fade(c, 0xffecb3, 0.69), 5.46)
    }
  })
  for (let j = 0; j < 5; j++) {
    const a = (j * TAU) / 5,
      drift = a + sin(t * 3 + a) * 0.136
    at(0.373 * r * sin(a), h + 0.067, 0.373 * r * cos(a), 0.079 * sin(drift), drift, 0.117 * cos(drift), () => {
      draw(oralArm, 0, 0, 0, 1, 1.72 + 0.181 * cos(j * 9) + 0.081 * pulse, 1, fade(c, 0xffde96, 0.464), 5.46)
    })
  }
  for (let j = 0; j < 9; j++) {
    const a = j * 2.39996,
      len = 1.483 + 0.274 * cos(6.51 * j) + 0.174 * sin(4.51 * j)
    let last = [r * 0.853 * sin(a), h + 0.078, r * 0.853 * cos(a)]
    for (let k = 1; k <= 6; k++) {
      const u = k / 6,
        offset = a + 0.29 * u * sin(3 * t - u * 5 + a)
      const x = 0.854 * sin(offset) * (1 - 0.167 * u) + 0.114 * u * cos(3 * t - u * 5)
      const next = [x, h - u * len + 0.078, 0.839 * cos(offset) + 0.089 * u * sin(t * 3 - u * 6)]
      rod(last, next, 0.076 - 0.007 * k, fade(c, linen, k * 0.086), 0.93, 5, 5.46)
      last = next
    }
    draw(gem, ...last, 0.064, 0.126, 0.067, 0xff985f, 5.46)
  }
}
// The ventral grooves follow the same hull as the back. A swept lower
// jaw meets the grooves below the eye, with rounded bumps on the crown.
const whaleBack = hullMesh(
  [
    [-5.164, 0, 0, 0],
    [-5.047, 0.544, 0.39, -0.092],
    [-4.76, 0.974, 0.713, -0.121],
    [-4.04, 1.305, 1.143, -0.08],
    [-2.451, 1.476, 1.476, -0.105],
    [-0.23, 1.421, 1.455, 0],
    [2.397, 1.034, 1.091, 0.124],
    [4.113, 0.571, 0.627, 0.248],
    [5.877, 0.303, 0.282, 0.416],
    [6.763, 0.197, 0.159, 0.46],
    [6.908, 0, 0, 0.455]
  ],
  36,
  4
)
const whaleFluke = loft(
  [
    [-0.221, 0.109, 0.48],
    [0.302, 0.188, 0.617],
    [0.944, 0.162, 0.581, 0.079],
    [1.45, 0.109, 0.491, 0.284],
    [2.21, 0.069, 0.367, 0.687],
    [2.666, 0.05, 0.187, 1.119],
    [2.922, 0.008, 0.021, 1.418]
  ],
  16
)
const whaleArm = loft(
  [
    [-0.382, 0.098, 0.449],
    [0.35, 0.195, 0.551],
    [1.302, 0.143, 0.514, 0.221],
    [1.822, 0.13, 0.468, 0.417],
    [2.452, 0.114, 0.399, 0.792],
    [3.14, 0.084, 0.327, 1.264],
    [3.58, 0.06, 0.191, 1.684],
    [3.83, 0, 0, 1.99]
  ],
  18
)
const whaleFin = loft(
  [
    [-0.32, 0.15, 0.69],
    [0.23, 0.175, 0.559, 0.113],
    [0.477, 0.13, 0.321, 0.236],
    [0.704, 0.074, 0.147, 0.498],
    [0.775, 0, 0, 0.757]
  ],
  12
)
export function cetacean(t) {
  at(0, 0, 0, 0, half, 0, () => {
    hull(whaleBack, 0x284256, 5.51)
    for (let a of signs) {
      at(1.131 * a, -0.333, -1.81, 0, 0, a * (-0.197 + 0.307 * sin(t + a * 0.36)), () =>
        wing(whaleArm, a, 0xced9d8, 5.52)
      )
      at(0, 0.463, 6.396, 0.197 * sin(t * 2), 0, a * 0.101, () => wing(whaleFluke, a, 0x365664, 5.523))
      ball(1.419 * a, -0.048, -2.957, 0.234, 0.18, 0.222, ink)
      ball(1.519 * a, -0.019, -2.967, 0.038, 0.038, 0.046, linen)
      let last = [0, -0.084, -5.156]
      for (const [x, y, z] of [
        [0.572, -0.103, -5.055],
        [1.01, -0.131, -4.733],
        [1.196, -0.173, -4.439],
        [1.312, -0.21, -4.04],
        [1.396, -0.246, -3.621],
        [1.448, -0.262, -3.15],
        [1.466, -0.153, -2.58]
      ]) {
        const p = [x * a, y, z]
        rod(last, p, 0.063, navy, 1, 7)
        last = p
      }
      for (let j = 4; j < 17; j += 2) {
        const point = whaleBack.grid[j * 36 + 12 + (j % 4 ? 1 : 0)]
        ball(0.989 * a * point[0], -point[2], point[1], 0.133, 0.118, 0.157, 0x405866)
      }
    }
    draw(whaleFin, 0, 1.094, 2.723, 1, 1, 1, 0x314958, 5.52)
    for (let j of signs) draw(fleck, 0.092 * j, 1.387, -1.432, 0.096, 0.071, 0.273, navy, 4.12)
  })
}

// Marine equipment and cabin fittings. The sails have a curved section
// and a sewn outer edge so that they remain visible from the bow.
export const launchHull = hullMesh(
  [
    [-1.942, 0, 0, 0.014],
    [-1.888, 0.826, 0.443, 0.015],
    [-1.522, 1, 0.561, 0.003],
    [-0.41, 1.097, 0.629, 0],
    [0.63, 1.04, 0.667, 0.054],
    [1.35, 0.789, 0.604, 0.118],
    [1.91, 0.193, 0.384, 0.26],
    [2.04, 0, 0, 0.407]
  ],
  24,
  2,
  0.63
)
const cutSail = surface(14, 12, (i, t) => {
  const u = i / 12,
    v = (1 + cos(t)) / 2,
    w = (1 - u) * v
  return [0.042 + 1.52 * w, 4.45 * u + 0.082 * w, 0.299 * sin(v * PI) * (1 - u) + sin(t) * 0.034 * (1 - u)]
})
export function sloop(paint = vermilion, moored = false) {
  at(0, 0.18, 0, 0, half, 0, () => drawSloopKeel())
  function drawSloopKeel() {
    at(0, 0, 0, half, 0, 0, () => draw(launchHull, 0, 0, 0, 0.745, 0.927, 0.793, linen, 3.16))
    at(0, 0.099, 0, half, 0, 0, () => draw(launchHull, 0, 0, 0, 0.759, 0.933, 0.477, moored ? paint : 0x215871, 3.13))
  }
  cyl(0, 2.937, 0, 0.079, 5.54, ink, 0.59, 10)
  round(0, 0.604, 0, 1.681, 0.421, 1.041, 0.202, linen)
  for (const a of signs) {
    round(0, 0.676, a * 0.518, 1.259, 0.193, 0.053, 0.024, 0x293c46, 6.33)
    rod([0, 5.56, 0], [a * 1.59, 0.57, 0], 0.023, alloy, 1, 5)
    if (moored) continue
    const h = a > 0 ? 0.816 : 1
    draw(cutSail, 0, 1.074, 0, a * 0.908, h, a, a > 0 ? paint : linen, 3.62)
    rod([0, 1.074, 0], [a * 1.46, 1.151, 0], 0.049, graphite)
  }
  if (moored) {
    // Furl the headsail around the forestay. Lash the covered mainsail
    // to the boom and leave a white all-round light on the mast.
    rod([0, 5.54, 0], [1.563, 0.642, 0], 0.075, linen, 1.31, 7, 3.62)
    rod([0, 1.094, 0], [-1.338, 1.124, 0], 0.085, alloy)
    rod([0, 1.174, 0], [-1.321, 1.19, 0], 0.271, paint, 0.626, 9, 3.62)
    for (let j = 0; j < 3; j++)
      rod([-0.239 - 0.416 * j, 1.174, 0], [-0.301 - 0.416 * j, 1.174, 0], 0.273 - 0.035 * j, linen)
    cyl(0, 5.738, 0, 0.113, 0.148, cream, 1, 8, 3.93)
  }
}
export function buoy() {
  cyl(0, 0.018, 0, 0.623, 0.237, graphite, 1, 16, 3.16)
  cyl(0, 0.196, 0, 0.593, 0.383, orange, 0.63, 16, 3.13)
  cyl(0, 0.291, 0, 0.481, 0.117, cream, 0.86, 16, 1.85)
  cyl(0, 0.403, 0, 0.394, 0.05, carbon, 0.93, 16)
  ball(0, 0.487, 0, 0.158, 0.197, 0.158, orange, 3.92)
  for (const b of signs) rod([b * 0.117, 0.396, 0], [b * 0.065, 0.565, 0], 0.025, alloy, 1, 6, 6.51)
}
export function transferMarker(x, y, z) {
  at(x, y, z, 0, time * 1.51, 0, () => {
    draw(gem, 0, 0, 0, 0.104, 0.165, 0.104, turq, -0.51)
    for (const a of signs) rod([0, a * 0.024, 0], [0, a * 0.055, 0], 0.122, 0xeab356, 0.587, 8, 6.82)
  })
}
export function cableCab() {
  rod([0, 0, 0], [0, -1.12, 0], 0.12, ink)
  rod([-0.29, -0.041, 0], [0.29, 0.041, 0], 0.162, alloy, 1, 10, 6.51)
  round(0, -1.71, 0, 2.19, 1.78, 1.48, 0.32, berry, 4.01)
  round(0, -1.52, 0, 2.23, 0.99, 1.52, 0.23, 0x1a3948, 3.84)
  for (let a of signs) {
    box(a * 1.114, -1.511, 0, 0.037, 0.975, 0.067, carbon)
    box(0, -2.21, a * 0.743, 1.94, 0.143, 0.052, cream)
    box(0, -1.68, a * 0.758, 0.072, 1.657, 0.063, graphite)
    for (let b of signs) {
      box(b * 0.763, -1.642, a * 0.751, 0.054, 1.532, 0.077, ink)
      box(b * 0.134, -2.061, a * 0.773, 0.158, 0.044, 0.053, alloy, 6.51)
      box(b * 0.562, -0.819, a * 0.456, 0.412, 0.087, 0.128, graphite)
    }
  }
  round(0, -0.929, 0, 1.95, 0.24, 1.297, 0.099, cream)
  round(0, -2.588, 0, 1.613, 0.113, 1.134, 0.05, carbon)
}
export function cargoBox() {
  box(0, 0.609, 0, 1.872, 1.081, 1.277, 0x8c5226, 3.04)
  for (let a of signs) {
    for (let j = -3; j <= 3; j++) box(j * 0.26, 0.611, a * 0.641, 0.255, 1.041, 0.039, 0xb97845, 3.03)
    for (let b of signs) {
      beam([0, 0.221, a * 0.679], [b * 0.783, 0.994, a * 0.679], 0.102, 0xe3a861, cube, 0.077, 3.04)
      box(b * 0.853, 0.604, a * 0.675, 0.112, 1.152, 0.093, 0xe4ba84, 3.03)
      box(a * 0.944, 0.604, b * 0.479, 0.069, 1.189, 0.082, graphite, 6.51)
      box(0, 0.605 + b * 0.527, a * 0.696, 1.846, 0.125, 0.085, 0xe5b276, 3.03)
      box(0, 0.605 + b * 0.566, 0, 1.902, 0.077, 1.31, 0xba7742, 3.03)
      box(b * 0.553, 0.605 + a * 0.576, 0, 0.081, 0.069, 1.35, ink)
    }
    round(0, 0.86, a * 0.681, 0.377, 0.185, 0.056, 0.021, linen)
    box(0, 0.86, a * 0.718, 0.213, 0.042, 0.027, ink)
  }
}
