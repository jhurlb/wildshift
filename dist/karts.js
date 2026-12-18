'use strict'
import {
  PI,
  TAU,
  at,
  box,
  cos,
  cyl,
  draw,
  fade,
  floor,
  geomDetail,
  globe,
  half,
  mesh,
  min,
  mix,
  prism,
  quad,
  rod,
  sin,
  step
} from './render.js'
import { drawLOD, loft, refinements, surface } from './models.js'
import { hull, hullMesh } from './worldModels.js'
import { ink, mod, signs } from './route.js'
import { pedalPitch } from './attachments.js'
import { bendJoint, mixPoint } from './motion.js'
import { carbon } from './coast.js'
import { guestFoot, shirt } from './strand.js'
import { alloy, graphite } from './crossings.js'
import { text3 } from './interface.js'
import { fittings } from './frontierScenes.js'
// Four drivers per team share a chassis and a power unit. Each of them
// has an individual racing number, helmet and paint scheme.
const kartHero = { number: 27, paint: 0xed5a24, accent: 0xffc338, dark: 0x15313d, cap: 0xf4a329, form: 4 }
export function kartOutlet(a) {
  return [a * 0.361, 0.527, 1.186]
}
export const kartTeams = [
  { number: 11, paint: 0x129eac, accent: 0xddf4db, dark: 0x11344a, cap: 0x1095ac, form: 0 },
  { number: 34, paint: 0xba2433, accent: 0xffede1, dark: 0x281f2b, cap: 0xebe3d8, form: 1 },
  { number: 46, paint: 0xf8bb25, accent: 0x203748, dark: 0x142b3b, cap: 0xf7ba26, form: 2 },
  { number: 58, paint: 0x6443b0, accent: 0xb8ed43, dark: 0x302052, cap: 0x6846bd, form: 3 },
  { number: 64, paint: 0xd1e1e7, accent: 0x2c5fce, dark: 0x1e345d, cap: 0xf4f1de, form: 1 },
  { number: 73, paint: 0x207752, accent: 0xf8cd63, dark: 0x0e302b, cap: 0x258561, form: 2 },
  { number: 86, paint: 0x194699, accent: 0xff733b, dark: 0x16243f, cap: 0xfe6e32, form: 0 },
  { number: 91, paint: 0xd33f83, accent: 0xf7d8cc, dark: 0x491d38, cap: 0xd68bb0, form: 3 }
]

export const kartField = Array.from({ length: 32 }, (_, j) => {
  const team = kartTeams[j % 8],
    mate = floor(j / 8)
  const { number, paint, dark, cap, accent } = team
  const plate = number + mate
  if (mate === 1) return { ...team, plate, mate, paint: fade(dark, paint, 0.37), accent: paint, cap: accent }
  if (mate === 2) return { ...team, plate, mate, paint: fade(accent, 0xfffdf1, 0.16), accent: paint, cap: dark }
  if (mate === 3)
    return { ...team, plate, mate, paint: fade(paint, 0xffecba, 0.31), accent: dark, cap: fade(cap, dark, 0.46) }
  return { ...team, plate, mate }
})

export const goKart = (() => {
  // Small fillets are shared across the entire field. Two samples
  // per quarter-round are enough at the size of the lamp holders.
  const fairEdge = prism(
    Array.from({ length: 12 }, (_, j) => {
      const u = floor(j / 3),
        t = half * (u + (j % 3) * 0.5)
      return [0.25 * ((u === 0 || u === 3 ? 1 : -1) + cos(t)), 0.25 * ((u < 2 ? 1 : -1) + sin(t))]
    }),
    null,
    true
  )
  function round(x, y, z, w, h, d, r, c, g) {
    draw(fairEdge, x, y, z, w, h, d, c, g, 0, min(0.495, r / w), min(0.495, r / h))
  }
  const rubber = 0x22252a,
    matte = 0x1c252e,
    steel = 0xa5aeb3
  // The low and high casing share their outer radius, shoulders and
  // inner bead. The intermediate rings add two narrow circumferential
  // grooves. Roll only the rims so the casing keeps a continuous contact.
  const profile = [
    [-0.134, 0.091],
    [-0.136, 0.198],
    [-0.109, 0.241],
    [-0.079, 0.247],
    [-0.063, 0.247],
    [-0.058, 0.236],
    [0, 0.247],
    [0.058, 0.236],
    [0.063, 0.247],
    [0.079, 0.247],
    [0.109, 0.241],
    [0.136, 0.198],
    [0.134, 0.091]
  ]
  const casing = refinements(
    (level, parent) =>
      surface(
        8 * level,
        6 * level,
        (j, t) => {
          const [x, r] = profile[(j * 2) / level]
          return [x, r * cos(t), r * sin(t)]
        },
        parent
      ),
    1,
    2
  )
  const wheelSpokes = (() => {
    const data = []
    for (let i = 0; i < 5; i++) {
      const t = (i * TAU) / 5
      const point = (q, r, s) => [0.139 + 0.011 * s - 0.082 * r, r * cos(t + q), r * sin(t + q)]
      const face = s => [
        point(-0.294, 0.024, s),
        point(0.037, 0.116, s),
        point(0.244, 0.116, s),
        point(0.371, 0.024, s)
      ]
      const back = face(0),
        front = face(1)
      quad(data, ...front)
      quad(data, ...back.slice().reverse())
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4
        quad(data, front[j], back[j], back[k], front[k])
      }
    }
    const ring = (t, r) => [0.14, r * cos(t), r * sin(t)]
    for (let j = 0; j < 20; j++) {
      const p = (j * TAU) / 20,
        q = ((j + 1) * TAU) / 20
      quad(data, ring(p, 0.109), ring(p, 0.123), ring(q, 0.123), ring(q, 0.109))
    }
    return mesh(data)
  })()
  function wheel(team, a, z, turn, travel, mid, fine) {
    const angle = z < 0 ? -0.283 * turn * (1 + a * turn * 0.143) : 0
    at(
      0.688 * a,
      0.247,
      z,
      0,
      angle,
      0,
      () => {
        drawLOD(casing, fine, 0, 0, 0, 1, 1, 1, rubber, 4.12)
        rod([-0.137, 0, 0], [0.135, 0, 0], 0.224, 0x373e45, 1, 8, 4.33)
        if (!fine) return
        at(0, 0, 0, -travel / 0.247, 0, 0, () => {
          draw(wheelSpokes, 0, 0, 0, 1, fine, fine, team.form === 4 ? 0xffb54e : alloy, 4.22)
          rod([0.124, 0, 0], [0.16, 0, 0], 0.082 * fine, matte, 1, 8, 4.21)
          rod([0.159, 0, 0], [0.173, 0, 0], 0.046 * fine, alloy, 1, 6, 6.52)
          for (let j = 0; j < 3; j++) {
            const t = 0.31 + (j * TAU) / 3
            const y = 0.156 * cos(t),
              z = 0.156 * sin(t)
            rod([0.133, y, z], [0.137, y, z], 0.016 * fine, team.accent, 1, 6, 1.86)
          }
        })
      },
      a,
      1,
      1
    )
  }
  // The front bumper curves back toward the wheels, with a lower lip
  // that the open tie rods clamp onto from behind. The pods stop short
  // of the steered tyre envelope and leave the pedal box clear.
  function bumperForm(j, t) {
    const u = sin((j / 6 - 1) * half),
      w = 1 - u * u
    const edge = min(j, 12 - j),
      k = !edge ? 0.008 : edge < 2 ? 0.781 : 0.914 + 0.086 * w
    return [0.819 * u, 0.028 * (1 - w) + 0.101 * k * sin(t), -0.058 * w - 0.077 * k * cos(t)]
  }
  const bumper = surface(8, 12, bumperForm),
    lip = surface(6, 8, (j, t) => bumperForm(j * 1.5, t))
  const racingBand = inlay(bumper, 8, [
    [2, 3, -1, 1],
    [5, 7, -1, 1],
    [9, 10, -1, 1]
  ])
  const nose = hullMesh(
    [
      [-1.144, 0.061, 0.017, 0.26],
      [-1.024, 0.161, 0.069, 0.297],
      [-0.691, 0.149, 0.119, 0.34],
      [-0.376, 0.174, 0.106, 0.314],
      [-0.236, 0.099, 0.043, 0.216]
    ],
    10,
    1,
    0.544
  )
  const pod = hullMesh(
    [
      [-0.448, 0.009, 0.031, 0.227],
      [-0.362, 0.111, 0.081, 0.262],
      [-0.21, 0.148, 0.142, 0.306],
      [0.148, 0.151, 0.182, 0.323],
      [0.317, 0.132, 0.146, 0.333],
      [0.389, 0.019, 0.061, 0.307]
    ],
    10,
    1,
    0.61
  )
  const fairingStripe = inlay(pod, 10, [[1, 4, 4, 5]])
  const noseStripe = inlay(nose, 10, [[1, 3, 4, 6]])
  const slots = fittings(Array.from({ length: 4 }, (_, j) => [-0.119 + j * 0.079, 0, 0, 0.033, 0.084, 0.017, -0.039]))
  const floorPan = prism([
    [-0.421, -1.093],
    [0.421, -1.093],
    [0.476, -0.817],
    [0.533, -0.316],
    [0.471, 0.416],
    [0.419, 0.817],
    [-0.419, 0.817],
    [-0.471, 0.416],
    [-0.533, -0.316],
    [-0.476, -0.817]
  ])
  const pedals = fittings(Array.from({ length: 4 }, (_, j) => [0, 0, -0.189 + j * 0.045, 0.183, 0.006, 0.012]))
  const podFit = [0.868, 1.012, 0.942, 0.93, 1]
  function chassis(team, mid, fine) {
    const { paint, accent, dark, form } = team
    at(0, 0.114, 0, half, 0, 0, () => draw(floorPan, 0, 0, 0, 1, 1, 0.083, matte, 4.32))
    draw(bumper, 0, 0.227, -1.138, 1, 1, 1, paint, 4.02)
    draw(lip, 0, 0.151, -1.143, 0.971, 0.421, 1, dark, 4.32)
    draw(racingBand, 0, 0.227, -1.138, 1, 1, 1, accent, 4.03)
    hull(nose, paint, 4.02)
    hull(noseStripe, accent, 4.03)
    round(0, 0.337, 0.057, 0.632, 0.08, 0.593, 0.039, graphite, 4.12)
    at(0, 0.575, 0.294, 0.119, 0, 0, () => round(0, 0, 0, 0.685, 0.532, 0.13, 0.054, matte, 4.61))
    for (const a of signs) {
      // Hold the hips at the back. Leave the full sweep of both thighs clear.
      at(0.329 * a, 0.527, 0.241, -0.31, 0, a * 0.13, () => round(0, 0, 0, 0.082, 0.312, 0.217, 0.038, dark, 4.61))
      at(
        0.619 * a,
        0.011,
        0,
        0,
        0,
        0,
        () => {
          hull(pod, paint, 4.02)
          hull(fairingStripe, accent, 4.03)
          if (fine) {
            box(0.146, 0.311, 0.028, 0.032, 0.108 * fine, 0.376, dark, 4.32)
            at(0.165, 0.311, 0.028, 0, half, 0, () => draw(slots, 0, 0, 0, 1, fine, 1, accent, 4.02))
          }
        },
        a,
        podFit[form],
        form === 1 ? 0.886 : 1
      )
      if (fine) {
        rod([a * 0.463, 0.071, -0.927], [a * 0.477, 0.071, 0.908], 0.076 * fine, steel, 1, 8, 4.22)
        rod([a * 0.462, 0.071, -0.915], [a * 0.465, 0.241, -1.142], 0.073 * fine, steel, 1, 7, 4.22)
        rod([a * 0.476, 0.071, 0.906], [a * 0.498, 0.288, 1.082], 0.075 * fine, steel, 1, 7, 4.22)
        rod([a * 0.297, 0.21, -0.767], [a * 0.683, 0.247, -0.767], 0.078 * fine, matte, 1, 7, 4.32)
        rod([a * 0.348, 0.162, 0.219], [a * 0.353, 0.716, 0.301], 0.047 * fine, ink, 1, 7, 4.32)
      }
      if (mid) {
        at(a * 0.335, 0.448, -0.728, pedalPitch, 0, 0, () => {
          round(0, -0.107, -0.06, 0.215, 0.032, 0.352, 0.014, graphite, 3.23)
          if (fine) draw(pedals, 0, -0.09, 0, fine, 1, 1, carbon, 4.12)
        })
      }
      if (fine) rod([a * 0.072, 0.297, -0.814], [a * 0.523, 0.261, -0.717], 0.026 * fine, steel, 1, 6, 4.22)
    }
    rod([-0.745, 0.247, 0.671], [0.745, 0.247, 0.671], 0.097, steel, 1, 8, 4.22)
  }
  const steeringRim = surface(7, 18, (j, t) => {
    const angle = (TAU * j) / 18,
      r = 0.248 + 0.027 * cos(t)
    return [r * cos(angle), r * sin(angle), -0.027 * sin(t)]
  })
  function steering(team, turn, player, mid) {
    if (!mid && !player) return
    rod([0, 0.327, -0.76], [0, 0.805, -0.551], 0.086, ink, 0.811, 8, 4.22)
    at(0, 0.805, -0.552, -0.53, 0, 0, () =>
      at(0, 0, 0, 0, 0, -turn * 0.64, () => {
        if (player) player.wheel = M
        draw(steeringRim, 0, 0, 0, 1, 1, 1, 0x171f25, 4.12)
        for (let j = 0; j < 3; j++) {
          const t = (TAU * j) / 3 - half
          rod([0, 0, 0], [0.239 * cos(t), 0.239 * sin(t), 0], 0.052, steel, 0.612, 6, 4.22)
        }
        rod([0, 0, -0.028], [0, 0, 0.026], 0.134, ink, 1, 8, 4.32)
        box(0, 0.242, 0.013, 0.054, 0.051, 0.047, team.accent, 1.88)
      })
    )
  }

  // A damped number panel sits behind the motor. Scale the extrusion
  // down to millimetres while keeping the letters as solid meshes.
  function numberPlate(team, mid) {
    const face = team === kartHero ? 0xffce4d : 0xfff2d9
    at(0, 0.419, 1.179, -0.234, 0, 0, () => {
      round(0, 0, 0, 0.553, 0.367, 0.081, 0.058, matte, 4.33)
      round(0, 0, 0.043, 0.496, 0.303, 0.024, 0.037, face, 1.84)
      if (mid)
        for (const a of signs) rod([a * 0.219, 0.122, 0.047], [a * 0.219, 0.122, 0.062], 0.022 * mid, steel, 1, 6, 4.22)
      if (mid)
        at(
          0,
          0.005,
          0.057,
          0,
          0,
          0,
          () => {
            text3(team.plate ?? team.number, 0, 0, 0, 0.234 * min(1, mid * 2.71), 0x16212a, 0.142, 0, 4.32, 0.006)
          },
          1,
          1,
          0.067
        )
    })
  }
  const heatSink = fittings(
    Array.from({ length: 10 }, (_, i) => [(i - 4.5) * 0.041, 0.638, 0.773, 0.019, 0.097, 0.389])
  )
  const airSlots = fittings(Array.from({ length: 5 }, (_, i) => [0, i * 0.043 - 0.082, 0, 0.179, 0.019, 0.047]))
  const tailFender = hullMesh(
    [
      [0.346, 0.019, 0.014, 0.514],
      [0.491, 0.078, 0.058, 0.584],
      [0.689, 0.113, 0.079, 0.612],
      [0.933, 0.12, 0.102, 0.638],
      [1.08, 0.138, 0.071, 0.673],
      [1.123, 0.043, 0.019, 0.664]
    ],
    10,
    1,
    0.579
  )
  const fenderStripe = inlay(tailFender, 10, [[1, 5, 4, 5]])
  function silencer(a, fine) {
    const x = a * 0.361
    rod([a * 0.291, 0.471, 0.719], [x, 0.494, 1.033], 0.182, 0x818487, 0.941, 10, 4.22)
    rod([x, 0.494, 1.014], [x, 0.524, 1.18], 0.152, steel, 1.089, 12, 6.52)
    rod([x, 0.509, 1.128], [x, 0.526, 1.184], 0.119, 0x1b1f24, 1, 12, 4.12)
    if (fine) {
      rod([x, 0.513, 1.108], [x, 0.514, 1.122], 0.181 * fine, 0xb98b52, 1, 12, 4.22)
      rod([x, 0.525, 1.179], kartOutlet(a), 0.091 * fine, 0x080f15, 1, 12)
    }
  }
  function motor(team, mid, fine) {
    const { paint, accent, dark, form } = team
    // Keep the heat shield and axle visible through the open rear frame.
    round(0, 0.386, 0.724, 0.887, 0.328, 0.651, 0.062, matte, 4.32)
    round(0, 0.517, 0.766, 0.467, 0.229, 0.443, 0.039, steel, 4.22)
    if (mid && form !== 3 && team.number !== 73) draw(heatSink, 0, -0.067 * (1 - mid), 0, 1, 1, 1, 0x7b858c, 4.22)
    for (const a of signs) {
      const exhaust = form === 4 || a === (team.number % 2 ? 1 : -1)
      if (exhaust) silencer(a, fine)
      else {
        box(a * 0.359, 0.477, 1.036, 0.198, 0.261, 0.207, ink, 4.32)
        draw(airSlots, a * 0.36, 0.486, 1.147, 1, 1, 1, steel, 4.22)
      }
      if (fine && form !== 3) {
        rod([a * 0.294, 0.451, 0.453], [a * 0.291, 0.683, 0.632], 0.167 * fine, matte, 0.781, 9, 4.33)
        rod([a * 0.291, 0.673, 0.628], [a * 0.291, 0.686, 0.637], 0.128 * fine, team.paint, 0.844, 9, 4.02)
        rod([a * 0.263, 0.44, 0.729], [a * 0.301, 0.462, 0.956], 0.212 * fine, matte, 0.926, 9, 4.12)
      }
    }
    // A lift-off cover on 58, opposed inlet scoops on 91, an open
    // cooling stack on 73, a split stabilizer on 86 and a full one on 11.
    if (team.number === 11) {
      draw(lip, 0, 0.665, 0.983, 0.814, 0.511, -1, accent, 4.03)
    } else if (team.number === 86) {
      for (const a of signs)
        at(0.549 * a, 0.645, 0.998, -0.176, 0, 0.151 * a, () => {
          round(0, 0, 0, 0.468, 0.072, 0.243, 0.033, accent, 4.03)
          round(a * 0.209, 0.057, 0, 0.04, 0.164, 0.27, 0.018, dark, 4.32)
        })
    } else if (team.number === 73) {
      round(0, 0.645, 0.78, 0.386, 0.137, 0.453, 0.066, paint, 4.03)
      if (mid)
        for (let k = -1; k <= 1; k++) round(k * 0.114, 0.718, 0.777, 0.063 * mid, 0.041, 0.334, 0.019, accent, 4.03)
    } else if (form === 3) {
      at(0, 0.618, 0.731, 0.034, 0, 0, () => {
        round(0, 0, 0, 0.832, 0.187, 0.643, 0.084, dark, 4.03)
        if (team.number === 58) {
          round(0, 0.069, 0, 0.471, 0.103, 0.651, 0.036, paint, 4.03)
          for (const a of signs) box(a * 0.261, 0.089, 0.016, 0.067, 0.029, 0.54, accent, 4.03)
        } else {
          for (const a of signs)
            at(a * 0.194, 0.13, 0, 0.11, 0, 0, () => {
              round(0, 0, 0, 0.325, 0.164, 0.618, 0.052, paint, 4.03)
              round(0, 0.02, 0.314, 0.222, 0.063, 0.036, 0.029, accent, 4.03)
            })
        }
      })
    }
  }
  function tail(team, mid, fine) {
    const { paint, accent, dark, form } = team
    motor(team, mid, fine)
    draw(bumper, 0, 0.264, 1.064, 1, 0.879, -1, paint, 4.02)
    draw(lip, 0, 0.178, 1.068, 0.981, 0.437, -1, matte, 4.31)
    draw(racingBand, 0, 0.264, 1.064, 1, 0.879, -1, accent, 4.03)
    for (const a of signs)
      at(
        0,
        0,
        0,
        0,
        0,
        0,
        () => {
          if (form === 4 || form === 1) {
            // Separate sprung body covers follow the wheel arches. There is
            // daylight above each rear tyre at the full steering deflection.
            at(0.617, form === 1 ? 0.033 : 0, 0, 0, 0, 0, () => {
              hull(tailFender, form === 1 ? accent : paint, 4.02)
              hull(fenderStripe, form === 1 ? paint : accent, 4.03)
            })
            rod([0.464, 0.255, 0.324], [0.613, 0.556, 0.439], 0.063, ink, 1, 7, 4.33)
            rod([0.643, 0.279, 1.057], [0.617, 0.661, 1.046], 0.061, ink, 1, 7, 4.33)
            if (team.number === 64) {
              at(0.601, 0.732, 0.934, 0.176, 0, 0, () => round(0, 0, 0, 0.097, 0.154, 0.318, 0.043, dark, 4.03))
            } else if (form === 4) {
              at(0.724, 0.675, 1.019, -0.309, 0, 0, () => {
                round(0, 0, 0, 0.059, 0.132, 0.309, 0.026, dark, 4.32)
              })
            } else {
              round(0.616, 0.641, 1.058, 0.264, 0.086, 0.103, 0.034, dark, 4.32)
            }
          } else if (form === 2) {
            at(0.614, 0.414, 1.032, 0, 0, 0.11, () => {
              round(0, 0, 0, 0.279, 0.377, 0.159, 0.043, accent, 4.02)
              box(0, 0.052, 0.076, 0.232, 0.132, 0.038, matte, 4.32)
            })
          } else {
            round(0.569, 0.438, 1.033, 0.193, 0.421, 0.172, 0.059, form === 3 ? accent : dark, 4.03)
          }
          const h = form === 4 || form === 1 ? 0.627 : form === 2 ? 0.437 : 0.571
          const z = form === 4 || form === 1 ? 1.094 : 1.121
          round(0.599, h, z, 0.308, 0.089, 0.073, 0.041, 0x3b252b, 4.32)
          round(0.599, h, z + 0.037, 0.257, 0.042, 0.016, 0.018, 0xff3923, 3.93)
          if (mid) {
            rod([0.419, 0.213, 0.794], [0.551, 0.164, 1.198], 0.052 * mid, alloy, 1, 7, 6.52)
            rod([0.556, 0.164, 1.198], [0, 0.164, 1.213], 0.054 * mid, alloy, 1, 7, 6.52)
            if (fine) rod([0.494, 0.315, 1.035], [0.638, 0.358, 1.047], 0.064 * fine, matte, 1, 6, 4.32)
          }
        },
        a,
        1,
        1
      )
    numberPlate(team, mid)
  }

  // Fairings and helmet bands follow the normals on their parent skin.
  // Keep the shared ring vertices so the projection is flush in silhouette.
  function inlay(skin, sides, windows, lift = 0.0035) {
    const out = []
    function add(i, j) {
      const [x, y, z, u, v, w] = skin.grid[i * sides + mod(j, sides)]
      out.push(x + lift * u, y + lift * v, z + lift * w, u, v, w)
    }
    for (const [bottom, top, left, right] of windows)
      for (let i = bottom; i < top; i++)
        for (let j = left; j < right; j++) {
          add(i, j)
          add(i, j + 1)
          add(i + 1, j + 1)
          add(i + 1, j + 1)
          add(i + 1, j)
          add(i, j)
        }
    return mesh(out)
  }
  const helmet = loft(
    [
      [-0.251, 0.143, 0.166, 0.002],
      [-0.228, 0.207, 0.269, -0.044],
      [-0.135, 0.252, 0.307, -0.039],
      [-0.087, 0.268, 0.309, -0.027],
      [0.031, 0.278, 0.306, -0.017],
      [0.119, 0.261, 0.279, 0.004],
      [0.154, 0.245, 0.254, 0.009],
      [0.231, 0.172, 0.183, 0.014],
      [0.264, 0.095, 0.098, 0.008],
      [0.275, 0.001, 0.001, 0.008]
    ],
    16,
    0,
    0.9
  )
  const visor = inlay(helmet, 16, [[3, 5, 4, 12]], 0.006)
  const brow = inlay(helmet, 16, [[5, 6, 4, 12]], 0.005)
  const helmets = [
    [
      [1, 2, -4, 4],
      [2, 9, -1, 1],
      [6, 9, 7, 9]
    ],
    [
      [1, 2, -5, 5],
      [4, 6, -4, 4],
      [6, 9, 1, 3],
      [6, 9, 13, 15],
      [6, 9, 5, 7],
      [6, 9, 9, 11]
    ],
    [
      [1, 2, -4, 4],
      [2, 4, -2, 2],
      [4, 9, -1, 1],
      [6, 9, 7, 9]
    ],
    [
      [1, 2, -5, 5],
      [3, 4, -4, 4],
      [4, 5, -3, 3],
      [5, 6, -2, 2],
      [6, 9, -1, 1],
      [6, 9, 7, 9]
    ],
    [
      [2, 3, -5, 5],
      [3, 6, -2, -1],
      [3, 6, 1, 2],
      [6, 9, -1, 1],
      [6, 9, 7, 9]
    ],
    [
      [1, 2, -5, 5],
      [2, 5, -4, -2],
      [2, 5, 2, 4],
      [5, 6, -4, 4],
      [6, 8, -3, 3]
    ],
    [
      [1, 3, -4, 4],
      [3, 6, -2, 2],
      [6, 9, -1, 1],
      [6, 9, 7, 9]
    ],
    [
      [2, 3, -5, 5],
      [3, 9, -3, -2],
      [3, 9, 2, 3],
      [3, 5, -1, 1],
      [6, 9, 5, 6],
      [6, 9, 10, 11]
    ]
  ].map(pattern => inlay(helmet, 16, pattern))
  const chinVent = fittings([
    [-0.037, 0, 0, 0.016, 0.042, 0.016, 0.017],
    [0.037, 0, 0, 0.016, 0.042, 0.016, -0.017],
    [0, 0, 0, 0.016, 0.042, 0.016]
  ])
  function raceHelmet(team, mid, fine) {
    const { form, cap, dark, accent } = team
    const stripe =
      team.mate === 3
        ? 0xfdf2d2
        : team.mate
          ? accent
          : team.number === 34 || team.number === 86 || team.number === 91
            ? team.paint
            : accent
    const band =
      team.number === 64 ? 4 : team.number === 73 ? 5 : team.number === 86 ? 6 : team.number === 91 ? 7 : form
    draw(helmet, 0, 0, 0, 1, 1, 1, cap, 4.03)
    draw(helmets[(band + team.mate * 3) % 8], 0, 0, 0, 1, 1, 1, stripe, 4.03)
    draw(visor, 0, 0, 0, 1, 1, 1, 0x172e3c, 3.86)
    if (mid) {
      draw(brow, 0, 0, 0, 1, 1, 1, dark, 4.32)
      for (const a of signs) {
        rod([a * 0.249, 0.044, -0.014], [a * 0.289, 0.044, -0.014], 0.102 * mid, dark, 1, 9, 4.32)
        if (fine) rod([a * 0.286, 0.044, -0.014], [a * 0.291, 0.044, -0.014], 0.059 * fine, steel, 1, 8, 4.22)
      }
      if (fine) at(0, -0.141, -0.346, -0.214, 0, 0, () => draw(chinVent, 0, 0, 0, fine, fine, 1, matte, 4.32))
    }
  }
  const pad = globe(4, true)
  function driver(team, turn, mid, fine, flail) {
    const { paint, accent, dark } = team,
      h = -0.64 * turn
    at(0, 0.454, -0.006, -0.143, 0, -0.061 * turn, () => {
      draw(shirt, 0, 0.316, 0, 0.581, 0.612, 0.45, dark, 3.62)
      cyl(0, 0.582, 0, 0.321, 0.182, matte, 1, 10, 4.12)
      if (mid) {
        cyl(0, 0.563, 0, 0.345, 0.071 * mid, paint, 1, 10, 3.62)
        for (const a of signs)
          rod([a * 0.116, 0.537, -0.109], [a * 0.137, 0.187, -0.159], 0.077 * mid, paint, 1, 6, 3.62)
      }
    })
    at(0.053 * turn, 1.288, -0.077, -0.102 + 0.218 * flail, -0.224 * turn + 0.49 * flail, -0.176 * turn, () =>
      raceHelmet(team, mid, fine)
    )
    for (const a of signs) {
      const grip = [a * 0.248 * cos(h), 0.805 + a * 0.248 * sin(h) * cos(0.53), -0.552 - a * 0.248 * sin(h) * sin(0.53)]
      const shoulder = [a * 0.237 + 0.031 * turn, 0.944 - a * 0.014 * turn, -0.069]
      if (flail) {
        // Both boots stay braced on the pedals. Release the wheel and
        // reach clear of the helmet before throwing the hands in the air.
        grip[0] += a * (0.278 * flail + 0.149 * sin(PI * flail))
        grip[1] = mix(grip[1], 1.49 + 0.048 * a, flail)
        grip[2] = mix(grip[2], -0.187, flail)
      }
      const elbow = bendJoint(shoulder, grip, [a * 0.88, -0.777, 0.069], 0.331, 0.342)
      rod(shoulder, elbow, 0.189, paint, 0.84, 8, 3.62)
      draw(pad, ...shoulder, 0.204, 0.196, 0.193, paint, 3.62)
      draw(pad, ...elbow, 0.154, 0.158, 0.162, dark, 3.62)
      rod(elbow, grip, 0.158, dark, 0.735, 8, 3.62)
      draw(pad, ...grip, 0.14, 0.151, 0.137, paint, 4.12)
      if (fine) {
        rod(mixPoint(shoulder, elbow, 0.427), mixPoint(shoulder, elbow, 0.629), 0.181 * fine, accent, 0.989, 8, 3.62)
        rod(mixPoint(elbow, grip, 0.626), mixPoint(elbow, grip, 0.821), 0.146 * fine, paint, 0.925, 8, 3.62)
      }
      const hip = [a * 0.139, 0.481, -0.062],
        foot = [a * 0.335, 0.448, -0.728]
      const knee = bendJoint(hip, foot, [a * 0.531, 1, 0], 0.402, 0.416)
      rod(hip, knee, 0.237, dark, 0.847, 8, 3.62)
      draw(pad, ...knee, 0.217, 0.206, 0.224, dark, 3.62)
      rod(knee, foot, 0.192, dark, 0.644, 8, 3.62)
      if (mid) {
        rod(mixPoint(knee, foot, 0.124), mixPoint(knee, foot, 0.279), 0.193 * mid, paint, 0.957, 8, 3.62)
        at(...foot, pedalPitch, 0, 0, () => at(0, -0.068, -0.042, 0, PI, 0, () => guestFoot(0, 0, 0, paint, !!fine)))
      }
    }
  }
  function goKart(c, turn = 0, player = null, travel = D, variant = 0, flail = 0, lost = 0) {
    const team = player ? kartHero : kartField[mod(variant, kartField.length)]
    const range = Math.hypot(M[3], M[11]) / (0.51 + 0.49 * geomDetail)
    const mid = step(32, 15, range),
      fine = step(10.91, 4, range)
    chassis(team, mid, fine)
    for (const a of signs)
      for (const z of [-0.767, 0.671]) if (a !== lost || z < 0) wheel(team, a, z, turn, travel, mid, fine)
    steering(team, turn, player, mid)
    tail(team, mid, fine)
    if (!player) driver(team, turn, mid, fine, flail)
  }
  goKart.looseWheel = (variant, a, travel) =>
    at(-a * 0.688, -0.247, -0.671, 0, 0, 0, () => {
      wheel(kartField[mod(variant, kartField.length)], a, 0.671, 0, travel, 1, 1)
    })
  return goKart
})()
