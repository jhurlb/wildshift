'use strict'
import { uiState } from './failsafe.js'
import { wildPose } from './frontier.js'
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
  geomDetail,
  half,
  max,
  mesh,
  mix,
  pow,
  prism,
  quad,
  rod,
  round,
  sin,
  sqrt,
  step,
  transform
} from './render.js'
import { crown, form, hairCurl, loft } from './models.js'
import { wipeout } from './impacts.js'
import {
  courseAt,
  cream,
  height,
  ice,
  ink,
  orange,
  runState,
  section,
  signs,
  speedAt,
  tilt,
  turq,
  yellow
} from './route.js'
import { fieldEffect, wingTip } from './dynamics.js'
import { bowAngle, jetBank } from './handling.js'
import { axisOf, bindingYaw, closedGrip, cross3, footwear, frameAxes, kartContact, unit3 } from './attachments.js'
import { mixPoint, mount, rigPose, solveArm, solveLeg } from './motion.js'
import { diveMask, fourWheeler, roadHelmet, seaScooter } from './vehicles.js'
import { carbon } from './coast.js'
import { linen } from './strand.js'
import { alloy, graphite, oxide } from './crossings.js'
import { glideToShelf } from './glacier.js'
import { freeDeck, trickFrame } from './air.js'
import { finishes, journal } from './lines.js'
import { rampFrame } from './jumps.js'
import { goKart } from './karts.js'
import { surfEquipment } from './surf.js'
import { wildGear } from './travel.js'
import { shieldIndex } from './shields.js'
export const red = 0xb94126,
  navy = 0x22292c,
  deep = 0x171f24,
  coat = 0xce8829,
  saffron = 0xd29127,
  skin = 0xa76145
export const bolt = prism(
  [
    [-0.45, -0.057],
    [0.17, 0.58],
    [0.057, 0.155],
    [0.44, 0.155],
    [-0.19, -0.6],
    [-0.058, -0.057]
  ],
  [
    [0, 2, 1],
    [0, 5, 2],
    [2, 5, 3],
    [5, 4, 3]
  ]
)
// Closed, inflated panels between the arm and leg chains. The panel bases
// follow the actual cuffs, so banking, climbing and folding share one rig.
const panelCell = prism([
  [0, 0],
  [1, 0],
  [0, 1]
])
function fabric(A, B, C, c) {
  const x = B[0] - A[0],
    y = B[1] - A[1],
    z = B[2] - A[2]
  const u = C[0] - A[0],
    v = C[1] - A[1],
    w = C[2] - A[2]
  const i = y * w - z * v,
    j = z * u - x * w,
    k = x * v - y * u
  const area = Math.hypot(i, j, k)
  if (area < 0.000005) return
  const mat = M,
    f = 0.024 / area,
    m = []
  for (let n = 0; n < 9; n += 4) {
    const a = mat[n],
      b = mat[n + 1],
      d = mat[n + 2]
    m.push(
      a * x + b * y + d * z,
      a * u + b * v + d * w,
      (a * i + b * j + d * k) * f,
      a * A[0] + b * A[1] + d * A[2] + mat[n + 3]
    )
  }
  M = m
  draw(panelCell, 0, 0, 0, 1, 1, 1, c, 3.64)
  M = mat
}
function flightSuit(gear, a, P, E, Q, fly) {
  if (fly > 0.72 && !gear.echo) wingTip(a, Q)
  const ribs = runner.cloth.sides[a === 1 ? 1 : 0].ribs
  let leg = gear[a],
    ankle = mount(gear.hip, ...leg.C),
    knee = mount(gear.hip, ...leg.B)
  const span = step(0.11, 0.98, fly)
  if (span < 0.008) return
  let root = mount(gear.hip, a * 0.135, 0.04, 0)
  let tip = mixPoint(knee, ankle, 0.51)
  function rib(u) {
    let t = u * span
    let sleeve = t < 0.5 ? mixPoint(P, E, t * 2) : mixPoint(E, Q, (t - 0.5) * 2)
    let low = mixPoint(root, tip, t)
    low = mixPoint(low, sleeve, 0.79 * pow(t, 2.4))
    let mid = mixPoint(low, sleeve, 0.57)
    mid[2] += 0.019 * sin(PI * t) + span * ribs[Math.round(u * 10)].lift
    return [sleeve, mid, low]
  }
  let prev = rib(0)
  for (let j = 1; j <= 10; j++) {
    const next = rib(j / 10)
    for (let s = 0; s < 2; s++) {
      const col = j === 10 ? graphite : j === 9 ? 0xdf9221 : j < 4 + s ? 0x174e58 : j < 7 + s ? 0x186470 : 0xd38820
      fabric(prev[s], next[s], prev[s + 1], col)
      fabric(next[s], next[s + 1], prev[s + 1], col)
    }
    rod(prev[2], next[2], 0.027, ink, 1, 6)
    if (!(j % 2)) rod(next[1], next[2], 0.013, 0x073e65, 1, 5)
    prev = next
  }
  if (a === 1) {
    const legs = signs.map(side => {
      let p = gear[side],
        ankle = mount(gear.hip, ...p.C)
      return [mount(gear.hip, ...p.A), mixPoint(root, ankle, span * 0.88)]
    })
    const [[l, r], [s, t]] = legs
    fabric(l, r, t, 0x017b99)
    fabric(l, t, s, 0x017b99)
    rod(r, t, 0.041, orange, 1, 8)
  }
}

function handPose(Q, E, a, run, amount = 1, neutral = false, gait = null, trailing = false) {
  if (neutral) {
    // In the reference pose local Y points down the arm, +Z toward the palm.
    at(...Q, 0, 0, -half * a, () =>
      at(0, 0, 0, 0, half * a, 0, () => {
        draw(form.pad, 0, 0.044, 0, 0.119, 0.124, 0.061, skin, 0.052)
        for (let j = 0; j < 4; j++) {
          const x = (1.5 - j) * a * 0.026,
            q = x * 1.18
          const reach = [0.188, 0.201, 0.193, 0.168][j]
          rod([x, 0.081, 0], [q, 0.144, 0.001], 0.027, skin, 0.92, 9)
          rod([q, 0.144, 0.001], [q, reach, 0.008], 0.025, skin, 0.82, 9)
          ball(q, reach, 0.008, 0.021, 0.022, 0.021, skin)
        }
        rod([a * 0.031, 0.026, 0.007], [a * 0.076, 0.068, 0.02], 0.039, skin, 0.83, 10)
        rod([a * 0.076, 0.068, 0.02], [a * 0.092, 0.115, 0.028], 0.032, skin, 0.74, 10)
        ball(a * 0.092, 0.115, 0.028, 0.024, 0.024, 0.024, skin)
      })
    )
    return
  }
  const d = Q.map((v, i) => v - E[i])
  const skinTone = fade(navy, skin, run),
    length = Math.hypot(...d)
  const yaw = atan2(d[0], d[2])
  const angle = atan2(Math.hypot(d[0], d[2]), d[1])
  at(
    ...Q,
    angle,
    yaw,
    0,
    () => {
      // Swing the relaxed hand with the forearm about the shortest arc,
      // keeping the palm inward even as the wrist passes below the elbow.
      const sprint = gait?.sprint || 0,
        drive = gait?.transferGrip || gait?.run || 0
      if (drive) {
        const [x, y, z] = unit3(d),
          k = (-0.96 * a * x - 0.276 * y - 0.28 * z) / max(0.001, 1 + 0.28 * a * x - 0.96 * z)
        const u = -0.96 * a - k * (x + 0.28 * a),
          v = -0.276 - k * y,
          w = -0.28 - k * (z - 0.96)
        const side = u * cos(yaw) - w * sin(yaw),
          palm = (u * sin(yaw) + w * cos(yaw)) * cos(angle) - v * sin(angle)
        const roll = atan2(drive * side, mix(1, palm, drive))
        M = transform(0, 0, 0, 0, roll, 0)
      }
      if (trailing && gait?.slide > 0.34) {
        // Turn the braking hand onto its palm before it touches the ground.
        const t = step(0.34, 0.958, gait.slide),
          track = gait.gear.track
        const f = axisOf(track, 2),
          x = axisOf(track, 0),
          n = axisOf(track, 1)
        const fingers = unit3(f.map((v, i) => v + 0.47 * a * x[i] - 0.224 * n[i]))
        const Y = unit3(mixPoint(unit3(axisOf(M, 1)), fingers, t))
        const palm = mixPoint(
          unit3(axisOf(M, 2)),
          n.map(v => -v),
          t
        )
        const X = unit3(cross3(Y, palm)),
          Z = cross3(X, Y)
        const scale = Math.hypot(...axisOf(M, 1)),
          scaled = v => v.map(q => q * scale)
        M = frameAxes(scaled(X), scaled(Y), scaled(Z), axisOf(M, 3))
      }
      const curl = sprint * (0.69 + 0.26 * step(-0.32, 0.22, d[1]))
      const open = run * (1 - 0.44 * runner.age) * (1 - curl)
      draw(form.pad, 0, 0.046, 0, 0.112, 0.128, 0.075, skinTone, 0.071)
      for (let j = 0; j < 4; j++) {
        const gap = j - 1.5,
          x = gap * 0.023
        const y = 0.123 + 0.027 * open - 0.011 * abs(gap)
        const b = [x, 0.08, 0],
          p = [x * (1 + 0.104 * open), y - 0.015 * curl, 0.013 + 0.02 * curl]
        const q = [p[0], y + 0.026 * open - 0.046 * curl, 0.046 - 0.014 * open + 0.004 * curl]
        rod(b, p, 0.025, skinTone, 0.944, 8)
        rod(p, q, 0.023, skinTone, 0.892, 7)
        ball(...q, 0.021, 0.022, 0.021, skinTone, 0.123)
      }
      rod([a * 0.033, 0.036, 0.011], [a * 0.06, 0.083, 0.044], 0.039, skinTone, 0.74, 8)
      ball(a * 0.06, 0.083, 0.044, 0.025, 0.035, 0.032, skinTone, 0.083)
    },
    amount * clamp(length / 0.284, 0.86, 1.14)
  )
}
// Full sidecut, turned-up shovel and tail, camber between the inserts.
// The bottom of the steel edge is the pivot on hard snow.
function boardCore() {
  const out = [],
    rows = 46
  function point(i, side, top) {
    const t = (2 * i) / rows - 1,
      r = abs(t),
      lift = max(0, (r - 0.736) / 0.264)
    const w = (0.154 + 0.032 * t * t) * sqrt(1 - clamp((r - 0.87) / 0.13) ** 2)
    return [w * side, 0.102 * lift * lift + 0.012 * max(0, 1 - 5 * t * t) + 0.034 * top, t * 0.927]
  }
  for (let i = 0; i < rows; i++) {
    for (let side of signs) {
      const a = point(i, side, 0),
        b = point(i + 1, side, 0),
        c = point(i + 1, side, 1),
        d = point(i, side, 1)
      quad(out, a, b, c, d, [side, 0, 0])
    }
    for (let j = 0; j < 2; j++) {
      const a = point(i, -1, j),
        b = point(i + 1, -1, j),
        c = point(i + 1, 1, j),
        d = point(i, 1, j),
        k = j ? 1 : -1
      quad(out, a, b, c, d, [0, k, (-k * (b[1] - a[1])) / (b[2] - a[2])])
    }
  }
  return mesh(out)
}
const snowboard = boardCore()
export function snowDeck(m) {
  const yaw = m.bearing,
    roll = -0.573 * m.edge
  at(0, m.edgeLift, 0, 0, yaw, 0, () =>
    at(0, 0, 0, 0, 0, roll, () => {
      m.gear.deck = M
      draw(snowboard, 0, 0, 0, 1, 1, 1, alloy, 4.51)
      draw(snowboard, 0, 0.007, 0, 0.984, 1, 0.997, 0x132f42, 4.32)
      for (let a of signs) {
        at(0, 0.06, -a * 0.295, 0, bindingYaw(a, true), 0, () => {
          round(0, 0, 0, 0.217, 0.045, 0.317, 0.016, graphite, 6.29)
          at(0, 0.111, 0.139, -0.093, 0, 0, () => {
            round(0, 0, 0, 0.192, 0.222, 0.034, 0.015, 0x245159, 4.34)
            round(0, 0.041, 0.021, 0.127, 0.097, 0.02, 0.009, graphite, 4.13)
            for (let j = -1; j <= 1; j++) box(0.03 * j, 0.039, 0.033, 0.008, 0.064, 0.007, alloy, 4.22)
          })
          for (let side of signs) {
            box(0.093 * side, 0.047, 0.002, 0.021, 0.096, 0.274, graphite)
            rod([side * 0.099, 0.079, -0.114], [side * 0.048, 0.168, -0.107], 0.039, 0xc35223, 1, 8, 4.61)
            rod([side * 0.048, 0.168, -0.107], [0, 0.177, -0.107], 0.039, 0xc35223, 1, 8, 4.61)
            box(0.097 * side, 0.071, 0.093, 0.029, 0.036, 0.071, alloy, 6.5)
          }
        })
        for (let j = 0; j < 3; j++)
          at(0, 0.046, a * (0.533 + 0.046 * j), 0, 0.177, 0, () =>
            box(0, 0, 0, 0.294, 0.008, 0.033, j === 1 ? cream : orange)
          )
        at(0, 0.067, a * 0.761, -a * 0.309, 0, 0, () => box(0, 0, 0, 0.298, 0.013, 0.061, turq))
      }
    })
  )
}
// One continuous laminated deck with concavity, rounded kick ends and
// separate grip, maple core and printed underside.
function streetDeck(lo, hi) {
  const out = [],
    n = 52
  const point = (i, j, top) => {
    const z = (i / n) * 1.49 - 0.745,
      x = j * 0.25 - 1
    const r = abs(z),
      w = (0.164 + 0.01 * cos(z * 9)) * sqrt(max(0.0001, 1 - clamp((r - 0.579) / 0.166) ** 2))
    const kick = max(0, r - 0.486)
    return [w * x, 0.039 + 0.008 * x * x + kick * kick * 1.29 + top, z]
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 8; j++) {
      if (!lo || hi === 0.032) {
        const h = lo ? hi : 0,
          k = lo ? 1 : -1
        const a = point(i, j, h),
          b = point(i, j + 1, h),
          c = point(i + 1, j + 1, h),
          d = point(i + 1, j, h)
        quad(out, a, b, c, d, [(-k * (b[1] - a[1])) / (b[0] - a[0]), k, (-k * (d[1] - a[1])) / (d[2] - a[2])])
      }
      if (i === 0 || i === n - 1) {
        const f = i === 0 ? 0 : n
        quad(out, point(f, j, lo), point(f, j + 1, lo), point(f, j + 1, hi), point(f, j, hi), [0, 0, f ? 1 : -1])
      }
    }
    for (const j of [0, 8])
      quad(out, point(i, j, lo), point(i + 1, j, lo), point(i + 1, j, hi), point(i, j, hi), [j ? 1 : -1, 0, 0])
  }
  return mesh(out)
}
const skateboard = [streetDeck(0, 0.012), streetDeck(0.012, 0.027), streetDeck(0.027, 0.032)]
export function skateDeck(r, gear, travel = D, length = 1) {
  const old = M
  const bank = -r.bank * 0.194,
    facing = gear.air ? freeDeck(gear, bank, length) : 1
  for (const a of signs) {
    at(0, 0.084, a * 0.41 * length, 0, a * r.steer * 0.204 * facing, 0, () => {
      rod([-0.225, 0, 0], [0.225, 0, 0], 0.036, alloy, 1, 12, 4.22)
      for (const f of signs) {
        const x = 0.249 * f
        rod([0.183 * f, 0, 0], [x, 0, 0], 0.161, 0xcc511b, 1, 24, 4.12)
        rod([x, 0, 0], [x + 0.004 * f, 0, 0], 0.123, 0x9f4117, 1, 24, 4.11)
        rod([x + 0.005 * f, 0, 0], [x + 0.011 * f, 0, 0], 0.081, linen, 1, 18, 4.12)
        rod([x + 0.012 * f, 0, 0], [x + 0.023 * f, 0, 0], 0.046, alloy, 1, 7, 4.21)
        at(x + 0.005 * f, 0, 0, -travel / 0.081, 0, 0, () => box(0, 0.052, 0, 0.007, 0.016, 0.037, cream))
        rod([0.162 * f, 0, 0], [f * 0.057, 0.059, 0.007], 0.035, alloy, 1, 9, 4.21)
      }
    })
    rod([0, 0.085, a * 0.41 * length], [0, 0.198, a * 0.41 * length], 0.065, graphite)
    cyl(0, 0.143, a * 0.41 * length, 0.096, 0.029, 0x994821, 1, 12, 4.11)
  }
  at(0, 0.167, 0, 0, 0, bank * facing, () => {
    gear.deck = M
    at(
      0,
      0,
      0,
      0,
      0,
      0,
      () => {
        draw(skateboard[0], 0, 0, 0, 1, 1, 1, 0x90542b, 4.53)
        draw(skateboard[1], 0, 0, 0, 1, 1, 1, 0x9c6132, 4.65)
        draw(skateboard[2], 0, 0, 0, 1, 1, 1, graphite, 4.42)
      },
      1,
      1,
      length
    )
    for (let a of signs) {
      round(0, 0.029, a * 0.41 * length, 0.172, 0.026, 0.185, 0.012, 0x474f51, 4.22)
      for (const b of signs)
        for (const j of signs) cyl(0.066 * b, 0.075, 0.41 * a * length + 0.06 * j, 0.021, 0.008, alloy, 1, 8, 4.22)
    }
  })
  M = old
}
const skiHull = loft(
  [
    [-1.513, 0.01, 0.02, -0.124],
    [-1.318, 0.303, 0.105, -0.088],
    [-0.917, 0.497, 0.246],
    [-0.35, 0.597, 0.33],
    [0.4, 0.584, 0.307],
    [0.98, 0.524, 0.228],
    [1.23, 0.406, 0.19],
    [1.31, 0.375, 0.164],
    [1.319, 0.01, 0.012]
  ],
  32,
  0,
  0.72
)
const skiFairing = loft(
  [
    [-1.408, 0.004, 0.003, -0.351],
    [-1.195, 0.261, 0.137, -0.423],
    [-0.926, 0.382, 0.193, -0.497],
    [-0.637, 0.386, 0.269, -0.553],
    [-0.466, 0.273, 0.226, -0.539],
    [-0.16, 0.247, 0.176, -0.467],
    [0.739, 0.252, 0.204, -0.399],
    [1.167, 0.413, 0.167, -0.327],
    [1.328, 0.34, 0.098, -0.301],
    [1.341, 0, 0, -0.298]
  ],
  28,
  0,
  0.74
)
const seatPad = loft(
  [
    [-0.46, 0, 0, -0.474],
    [-0.364, 0.163, 0.098, -0.535],
    [-0.159, 0.204, 0.112, -0.543],
    [0.126, 0.223, 0.129, -0.511],
    [0.393, 0.24, 0.136, -0.528],
    [0.772, 0.233, 0.119, -0.56],
    [0.929, 0.193, 0.085, -0.529],
    [0.969, 0, 0, -0.503]
  ],
  24,
  0,
  0.7
)
function jet(steer) {
  at(0, 0, 0, half, 0, 0, () => {
    draw(skiHull, 0, 0, -0.115, 1, 1, 1, 0x17202a, 4.33)
    draw(skiHull, 0, 0, -0.211, 1.012, 1.004, 0.639, 0x131c24, 4.13)
    draw(skiHull, 0, 0, -0.251, 0.993, 1.007, 0.625, 0xbc451c, 4.03)
    draw(skiFairing, 0, 0, 0, 1, 1, 1, 0xc3471b, 4.01)
    draw(seatPad, 0, 0, 0.106, 1, 1, 1.43, 0x242022, 4.61)
  })
  round(0, 0.423, 0.968, 0.376, 0.104, 0.107, 0.05, 0xb12e13, 4.04)
  rod([0, 0.086, 1.254], [0, 0.086, 1.402], 0.235, alloy, 1, 20, 4.21)
  rod([0, 0.086, 1.406], [0, 0.086, 1.419], 0.185, carbon, 1, 20, 4.11)
  for (let j = -2; j <= 2; j++) box(j * 0.026, 0.087, 1.42, 0.009, 0.111, 0.018, graphite)
  for (let a of signs) {
    round(a * 0.394, 0.369, 0.316, 0.233, 0.083, 1.071, 0.035, graphite, 4.11)
    for (let i = 0; i < 9; i++) box(a * 0.399, 0.413, -0.112 + 0.102 * i, 0.162, 0.009, 0.036, carbon, 4.46)
    rod([a * 0.392, 0.144, 0.74], [a * 0.407, 0.144, 1.139], 0.169, ink, 1, 12, 4.12)
    rod([a * 0.422, 0.306, 0.831], [a * 0.361, 0.292, 1.187], 0.055, linen)
    rod([a * 0.199, 0.658, 0.666], [a * 0.206, 0.567, 1.011], 0.061, graphite, 1, 10, 4.14)
    rod([a * 0.206, 0.567, 1.011], [a * 0.211, 0.398, 1.064], 0.052, graphite)
    for (let j = 0; j < 5; j++) box(a * 0.171, 0.481 - 0.01 * j, 1.022 + 0.044 * j, 0.153, 0.019, 0.021, ink)
    rod([a * 0.254, -0.115, -0.26], [a * 0.255, -0.088, 0.751], 0.069, 0x253141, 1, 8, 4.32)
    rod([a * 0.402, 0.343, -0.903], [a * 0.558, 0.313, -0.223], 0.058, linen, 0.32, 9)
    at(a * 0.293, 0.686, -0.677, -0.338, 0.262 * a, -0.39 * a, () => {
      round(0, 0, 0, 0.153, 0.088, 0.45, 0.037, graphite, 4.32)
      for (let i = 0; i < 4; i++) box(0, 0.046, 0.04 * i - 0.062, 0.143, 0.014, 0.018, alloy, 4.22)
    })
  }
  round(0, -0.192, 0.287, 0.205, 0.041, 0.488, 0.018, graphite, 4.13)
  for (let i = -3; i <= 3; i++) box(0, -0.211, 0.287 + i * 0.05, 0.188, 0.022, 0.022, alloy, 4.21)
  rod([0, 0.592, -0.738], [0, 1.142, -0.46], 0.236, 0xc84619, 0.51, 16, 4.03)
  at(0, 1.038, -0.584, -0.414, 0, 0, () => {
    round(0, 0, 0, 0.372, 0.189, 0.147, 0.061, ink, 4.12)
    round(0, 0, 0.085, 0.269, 0.116, 0.027, 0.012, 0x32818b, 6.36)
    box(0, 0, 0.101, 0.12, 0.016, 0.007, ice, 1.86)
  })
  at(0, 1.13, -0.46, 0, -0.219 * steer, 0, () => {
    rod([-0.465, 0, 0], [0.465, 0, 0], 0.054, alloy, 1, 12, 4.22)
    for (let a of signs) {
      rod([a * 0.307, 0, 0], [a * 0.486, 0, 0], 0.079, carbon, 1, 12, 4.11)
      rod([a * 0.289, 0, 0], [a * 0.312, 0, 0], 0.106, oxide, 1, 12, 4.02)
    }
  })
}
function head(t, helmet = 0, deploy = false) {
  draw(form.skull, 0, 0, 0, 1, 1, 1, 0xad6849, 3.575)
  // Tapered brows and a narrow lid line follow the turn of the temples.
  for (const a of signs) {
    ball(0.134 * a, -0.036, 0.007, 0.041, 0.083, 0.049, skin)
    ball(0.15 * a, -0.035, 0.006, 0.013, 0.048, 0.027, 0x854231)
    ball(0.145 * a, -0.052, -0.009, 0.016, 0.024, 0.021, 0xb96e47)
    at(0.058 * a, -0.009, -0.121, 0, -a * 0.414, 0, () => {
      ball(0, 0, 0, 0.052, 0.017, 0.018, 0xe3c7a6)
      ball(0, 0.001, -0.008, 0.018, 0.018, 0.007, 0x593829)
      ball(0, 0.001, -0.012, 0.011, 0.013, 0.003, 0x231d1b)
      ball(0.003, 0.004, -0.014, 0.003, 0.003, 0.002, cream)
      rod([-0.026, 0.001, 0], [0, 0.009, -0.007], 0.0048, 0x543123, 0.98, 6)
      rod([0.026, 0.001, 0], [0, 0.009, -0.007], 0.0048, 0x543123, 0.98, 6)
      rod([-0.026, 0, 0.001], [0, -0.009, -0.005], 0.0044, 0x955438, 1, 6)
      rod([0.026, 0, 0.001], [0, -0.009, -0.005], 0.0044, 0x955438, 1, 6)
    })
    rod([0.022 * a, 0.018, -0.148], [0.05 * a, 0.026, -0.144], 0.01, 0x35201a, 1.38, 8)
    rod([0.05 * a, 0.026, -0.144], [0.073 * a, 0.029, -0.131], 0.014, 0x35201a, 0.92, 8)
    rod([0.073 * a, 0.029, -0.131], [0.104 * a, 0.018, -0.096], 0.013, 0x35201a, 0.28, 8)
    ball(0.019 * a, -0.072, -0.155, 0.03, 0.02, 0.026, 0xa95a3c)
    ball(0.014 * a, -0.078, -0.166, 0.012, 0.005, 0.01, 0x563326)
    rod([0, -0.108, -0.161], [0.014 * a, -0.106, -0.16], 0.011, 0x864332, 1, 9)
    rod([0.014 * a, -0.106, -0.16], [0.045 * a, -0.113, -0.147], 0.011, 0x763e31, 0.22, 9)
    rod([0, -0.116, -0.159], [0.041 * a, -0.112, -0.149], 0.013, 0xb96248, 0.25, 9)
    rod([0, -0.111, -0.164], [0.045 * a, -0.113, -0.148], 0.004, 0x502d24, 0.34, 6)
  }
  // Curls sweep away from the forehead and taper above the nape.
  draw(crown, 0, 0.064, 0.03, 0.295, 0.303, 0.318, 0x201918)
  if (helmet > 0.001) {
    const closed = deploy ? helmet : 1
    const old = occlusion
    occlusion = 1 - (1 - old) * closed
    at(
      0,
      0.04 + 0.125 * (1 - closed),
      0.036 * (1 - closed),
      0.243 * (1 - closed),
      0,
      0,
      roadHelmet,
      deploy ? 1 : helmet
    )
    occlusion = old
  }
  if (helmet > 0.988) return
  const count = 155
  for (let j = 0; j < count; j++) {
    const a = j * 2.39996,
      u = (j + 0.5) / count,
      k = 1.559 * u - 0.559,
      r = sqrt(1 - k * k)
    const h = 0.078 + k * 0.139 - max(0, cos(a)) * 0.062 * (1 - u) + 0.007 * sin(73 * j)
    if (cos(a) < -0.35 && h < 0.101 - 0.017 * sin(a * 3.5)) continue
    const s = 0.74 + 0.219 * u + 0.153 * sin(j * 17.26)
    at(
      0.126 * r * sin(a) + 0.021 * u,
      h,
      0.026 + 0.15 * r * cos(a),
      -0.39,
      a,
      0.67 * sin(j),
      () => {
        draw(hairCurl, 0, 0, 0, 0.075, 0.074 + 0.019 * u, 0.077, [0x201917, 0x322621, 0x281e19, 0x1b1716][j % 4], 3.789)
        if (geomDetail > 0.21)
          rod([-0.009, 0.021, 0.025], [0.01, -0.025, 0.033], 0.004 * step(0.21, 0.64, geomDetail), 0x50392b, 0.3, 5)
      },
      s
    )
  }
}
// Fit the storm flap, shoulder webbing and pocket welts to the jacket.
// Everything here stays in chest space through a tuck or a steering input.
function shellDetails() {
  const seam = [
    [0, 0.045, -0.213],
    [0, 0.143, -0.208],
    [0, 0.231, -0.196],
    [0, 0.328, -0.173],
    [0, 0.448, -0.19],
    [0, 0.546, -0.188],
    [0, 0.661, -0.157]
  ]
  for (let j = 1; j < seam.length; j++) {
    const u = seam[j - 1],
      v = seam[j]
    beam(u, v, 0.028, 0x82501b, cube, 0.023, 3.67)
    rod([0.006, u[1], u[2] - 0.011], [0.006, v[1], v[2] - 0.011], 0.006, 0xd09947, 1, 6, 4.2)
  }
  round(0.006, 0.551, -0.207, 0.019, 0.037, 0.012, 0.005, alloy, 4.21)
  rod([0.006, 0.538, -0.21], [-0.009, 0.487, -0.211], 0.011, ink, 0.72, 6)
  for (const a of signs) {
    const strap = [
      [0.174, 0.654, -0.098],
      [0.158, 0.582, -0.152],
      [0.14, 0.467, -0.164],
      [0.159, 0.35, -0.139],
      [0.191, 0.275, -0.113],
      [0.221, 0.224, -0.042],
      [0.222, 0.193, 0.089]
    ]
    for (let i = 1; i < strap.length; i++) {
      const u = strap[i - 1],
        v = strap[i]
      const s = [a * u[0], u[1], u[2]],
        t = [a * v[0], v[1], v[2]]
      const thickness = i < 4 ? 0.059 : 0.041
      rod(s, t, thickness, 0x1f2828, 1, 10, 3.73)
      ball(...s, thickness, thickness, thickness, 0x1f2828, 3.73)
      if (i < 4)
        rod([s[0] + a * 0.014, s[1], s[2] - 0.022], [t[0] + a * 0.014, t[1], t[2] - 0.022], 0.007, 0x57625b, 1, 6)
    }
    at(a * 0.152, 0.407, -0.179, 0, -a * 0.351, a * 0.134, () => {
      round(0, 0, 0, 0.065, 0.046, 0.017, 0.008, 0x6b654f, 4.25)
      round(0, 0.001, -0.008, 0.047, 0.019, 0.011, 0.004, ink, 4.18)
    })
    const s = [a * 0.11, 0.102, -0.189],
      t = [a * 0.179, 0.23, -0.143]
    rod(s, t, 0.017, 0x834512, 1, 7)
    rod([s[0], s[1], s[2] - 0.008], [t[0], t[1], t[2] - 0.008], 0.008, 0xb97928, 1, 6)
    rod(t, [a * 0.179, 0.19, -0.162], 0.009, ink, 1, 6)
    rod([a * 0.067, 0.659, -0.167], [a * 0.09, 0.567, -0.191], 0.008, 0x644222, 1, 6)
    rod([a * 0.09, 0.567, -0.191], [a * 0.092, 0.548, -0.192], 0.012, ink, 1, 6)
    rod([a * 0.131, 0.39, -0.163], [a * 0.032, 0.39, -0.201], 0.019, graphite, 1, 7, 3.72)
  }
  round(0, 0.39, -0.206, 0.076, 0.034, 0.026, 0.007, 0x202325, 4.13)
  box(-0.014, 0.39, -0.222, 0.019, 0.016, 0.009, 0xb46b28)
}
function pack() {
  at(0, 0.396, 0.219, -0.06, 0, 0, () => {
    draw(form.pack, 0, 0, 0, 1.113, 1.012, 0.96, 0x111a1b, 3.76)
    draw(form.pack, 0, 0, 0.037, 1, 1, 1, 0x2c3c41, 3.63)
    draw(form.pack, 0, 0.023, 0.062, 0.96, 0.893, 1, 0x3e5564, 3.62)
    draw(form.pad, 0, -0.014, 0.15, 0.334, 0.387, 0.151, navy, 3.73)
    draw(form.pad, 0, -0.005, 0.168, 0.323, 0.344, 0.136, 0x1d373c, 3.64)
    draw(form.pad, 0, 0.016, 0.181, 0.284, 0.299, 0.127, 0x344952, 3.67)
    for (let a of signs) {
      box(a * 0.106, 0.019, 0.227, 0.026, 0.27, 0.026, 0x191f20)
      for (let j = 0; j < 11; j++) box(a * 0.114, -0.106 + 0.021 * j, 0.242, 0.004, 0.008, 0.005, 0x987b51)
      rod([a * 0.156, 0.176, 0.148], [a * 0.072, 0.267, 0.124], 0.012, 0x16181c, 1, 6)
      round(a * 0.106, -0.057, 0.247, 0.039, 0.066, 0.015, 0.007, 0x514e44)
      box(a * 0.106, -0.051, 0.257, 0.032, 0.032, 0.009, 0x151d1d)
    }
    for (let i = 0; i < 3; i++) box(0, 0.106 - i * 0.049, 0.242, 0.167, 0.012, 0.006, 0x161f1f)
    box(0, -0.059, 0.248, 0.078, 0.036, 0.011, 0xa05021)
    round(0, -0.176, 0.207, 0.234, 0.071, 0.034, 0.021, 0x182123, 3.7)
    round(0, -0.167, 0.23, 0.205, 0.009, 0.012, 0.003, 0x4e4942)
    for (let i = -5; i < 6; i++) box(0.016 * i, -0.165, 0.239, 0.006, 0.012, 0.006, 0xdcd4be, 3.16)
    rod([0.069, -0.17, 0.242], [0.062, -0.216, 0.237], 0.013, yellow, 1.1)
    for (let a of signs) {
      rod([a * 0.087, 0.241, 0], [a * 0.079, 0.331, 0], 0.028, ink)
      rod([a * 0.079, 0.331, 0], [0, 0.342, 0], 0.024, navy)
      draw(form.pad, a * 0.196, -0.107, 0.04, 0.083, 0.205, 0.171, 0x21282a, 3.61)
      for (let j = 0; j < 2; j++) {
        let y = 0.117 - j * 0.213
        round(a * 0.186, y, 0.116, 0.057, 0.039, 0.072, 0.008, ink, 3.77)
        round(a * 0.182, y, 0.155, 0.037, 0.025, 0.01, 0.004, 0x747471)
        box(a * 0.181, y, 0.162, 0.023, 0.011, 0.006, ink)
      }
      rod([a * 0.132, 0.23, 0.11], [a * 0.216, 0.283, -0.126], 0.024, 0x4f4939, 1, 7)
      rod([a * 0.179, -0.131, 0.085], [a * 0.331, -0.284, -0.092], 0.049, 0x362e24, 1, 7)
      rod([a * 0.131, 0.194, 0.126], [a * 0.114, 0.12, 0.211], 0.015, navy)
      rod([a * 0.141, 0.201, 0.119], [a * 0.132, 0.119, 0.2], 0.007, 0xafe5df)
      // Webbing trails behind the pack and lags behind each turn.
      const strip = runner.cloth.sides[a === 1 ? 1 : 0].web
      for (let j = 1; j < strip.length; j++) {
        const u = strip[j - 1],
          v = strip[j]
        beam([u.x, u.y, u.z], [v.x, v.y, v.z], 0.037, j === 5 ? yellow : ink, cube, 0.017, 3.68)
      }
    }
  })
}
export let runner = { x: 0, target: 0, roll: 0, jump: 0, low: 0, age: 0, stride: 0, shield: false, inv: 0 }
export function posture(d) {
  if (runState.expedition) return wildPose(d)
  const { id, track } = section(d),
    s = d
  // Normalized time on either side of each boundary keeps the physical
  // changeover smooth as the speed goes up. Geometry stays in metres.
  const phase = (edge, scale = 1.5) => (s - edge) / (scale * max(1, speedAt(edge) / 32))
  const a = phase(track.cliff, 1.48),
    b = phase(track.summit, 1.52),
    c = phase(track.lake),
    dive = phase(track.dive),
    bore = phase(track.bore),
    shore = phase(track.beach),
    e = phase(track.pier),
    f = phase(track.circuit),
    street = phase(track.city),
    end = phase(track.finish)
  const fly = step(-4.56, 13.62, a) * step(0, -28, b),
    snow = step(-20, -1, b) * step(7, -5, c),
    jet = step(-15, 2, c) * step(7, -6, dive),
    skate = step(-7, 8, e) * step(0, -10, f),
    swim = step(-6, 7, dive) * step(3, -10, bore),
    surf = step(-10, 3, bore) * step(5, -5, shore),
    atv = step(-5, 5, shore) * step(0, -8, e),
    kart = step(-9, 5, f) * step(5, -8, street),
    inline = step(-8, 5, street) * step(0, -8, end),
    air = step(-2, 7, a) * step(0, -23, b) + swim
  const jumpAt = (x, start, end) => (x > start && x < end ? sin((PI * (x - start)) / (end - start)) : 0)
  const hop =
    jumpAt(a, -5, 24) * 1.05 +
    jumpAt(b, -21, 1) * 0.52 +
    jumpAt(c, -13, 9) * 1.45 +
    jumpAt(bore, -9, 7) * 0.871 +
    jumpAt(shore, -8, 8) * 1.375 +
    jumpAt(e, -9, 8) * 1.237 +
    jumpAt(f, -11, 6) * 0.72 +
    jumpAt(street, -9, 6) * 0.78 +
    jumpAt(end, -9, 0) * 0.55
  const run = clamp(1 - fly - snow - skate - jet - swim - kart - inline - atv - surf)
  return {
    id,
    s,
    fly,
    snow,
    jet,
    skate,
    swim,
    surf,
    atv,
    kart,
    inline,
    run,
    hop,
    air,
    a,
    b,
    c,
    dive,
    bore,
    shore,
    e,
    f,
    street,
    end
  }
}
export function avatar(p, pose) {
  if (p === runner && !pose.studio && p.fall > 0) return wipeout(p, pose)
  const saved = M
  if (!pose.studio && p === runner) {
    M = transform(0, line.grind + line.lift * p.jump, 0)
    rampFrame(p, pose)
    trickFrame(p, pose)
  }
  if (!pose.studio && p === runner && shieldIndex() === 4 && (uiState.mode === 'shields' || p.shield || p.inv > 0))
    suitLight = 32
  renderRider(p, pose)
  suitLight = 0
  M = saved
}
// Keep the riding line, camera and switch clock unchanged. During a
// dismount, support belongs to just one vehicle at a time. The gap
// between supports is a vault, never a fraction of a running stride.
function transferPose(o) {
  if (o.wild || o.studio || o.neutral) return o
  const { c, dive, shore, e, f, street } = o
  if (c > -15 && c < 9) {
    const release = step(-13, -7, c),
      seat = step(-4, 8, c)
    return {
      ...o,
      snow: 1 - release,
      jet: seat,
      run: 0,
      gather: release * (1 - step(3, 9, c)),
      launch: 0,
      reach: 0.416,
      overJet: step(0, 4, c)
    }
  }
  if (dive > -6 && dive < 3) {
    const launch = step(-6, -3.06, dive) * step(3, -0.58, dive)
    return { ...o, gather: launch, launch: 0.584 * launch, reach: 0.272, overJet: 1 }
  }
  if (shore > -8 && shore < 8) {
    return {
      ...o,
      gather: step(-7, -2, shore) * step(8, 4, shore),
      launch: 0,
      reach: 0.388,
      overQuad: step(-2, 2, shore)
    }
  }
  if (e > -9 && e < 8) {
    return { ...o, run: 0, gather: step(-9, -5, e) * step(8, 3, e), launch: 0, reach: 0.376, overQuad: step(-1, -4, e) }
  }
  if (f > -11 && f < 6) {
    const rise = step(-11, -5, f) * step(4, -0.92, f)
    return {
      ...o,
      run: 0,
      gather: step(-11, -6, f) * step(6, 1, f),
      launch: 0.309 * rise,
      reach: 0.374,
      overKart: step(-7, -2, f)
    }
  }
  if (street > -9 && street < 6) {
    const rise = step(-9, -4, street) * step(5, 0, street)
    return {
      ...o,
      gather: step(-9, -4, street) * step(6, 1, street),
      launch: 0.226 * rise,
      reach: 0.361,
      overKart: step(4, -1, street)
    }
  }
  return o
}
// A waiting vehicle accelerates from rest to match the rider. A released
// one uses the same displacement in reverse, so neither slides backwards
// in world space. Times are in the normalized units used by posture().
function transferGap(t, duration, s) {
  if (t <= 0) return 0
  const scale = 1.5 * max(1, speedAt(s) / 32)
  return scale * (t < duration ? (t * t) / (2 * duration) : t - duration * 0.5)
}
function pickupGear(p, o, m, worldSpace) {
  const { b, c, dive, bore, shore, e, f, street, hop } = o
  const { jump, leap, duck, gear, r } = m
  const track = M,
    course = courseAt(D)
  // All physical mounts keep their actual scale, even while distant.
  // Hide only far equipment and the last metre behind the camera.
  const show = (fade, fn) => {
    if (fade <= 0) return
    const old = occlusion
    occlusion = 1 - (1 - old) * fade
    fn()
    occlusion = old
  }
  if (b > -17 && c < 3) {
    const catchUp = step(-17, -8, b),
      release = step(-13, -8, c)
    const lag = transferGap(c + 12, 8, course.lake)
    const z = lag + 0.64 * (1 - catchUp)
    const y = mix(hop + jump + 0.91 * o.air - 0.316 * (1 - catchUp), 0, release)
    const pitch = 0.18 * leap + 0.1 * m.tuck - 0.212 * (1 - catchUp)
    gear.binding = step(-15, -6, b) * step(-9, -13, c)
    show(step(-17, -12, b) * step(13, 8, z), () => {
      const [lift, angle] = release && !o.studio ? glideToShelf(course.lake, p.x, z) : [0, 0]
      at(0, y + release * lift, z, mix(pitch, angle, release), 0, 0, () => snowDeck(m))
    })
  }
  if (c > -52 && dive < 9) {
    const approach = transferGap(5 - c, 7.5, course.lake)
    const lag = transferGap(dive + 3.4, 4.2, course.dive)
    const z = lag - approach,
      steer = step(15, 0, approach) * step(12, 0, lag)
    // The pickup waits in the selected channel. Only the board's small
    // lateral carve needs to settle out as the rider reaches the saddle.
    const x = mix(p.lineX ?? p.x, p.x, step(22, 2, approach))
    const water = approach || dive > -6 ? height(course.lake) - height(D) : 0
    const y = water + r.heave + jump * step(2, 8.7, c) * step(0.1, -3.45, dive)
    const fade = step(83, 62, approach) * step(13, 8, lag)
    M = worldSpace
    show(fade, () =>
      at(x, y, z, bowAngle(p) * steer, r.yaw * steer, 0, () => {
        at(0, 0, 0, 0, 0, jetBank(r) * steer, () => {
          gear.jet = M
          jet(r.steer * steer)
        })
      })
    )
    M = track
  }
  if (bore > -34 && shore < 14) surfEquipment(m, p, o)
  if (e > -28 && f < 0) {
    const approach = transferGap(5 - e, 7, course.pier)
    const lag = transferGap(f + 10, 8, course.circuit)
    const z = lag - approach
    const bind = (gear.binding = step(4, 8, e) * step(-8, -11, f))
    const steer = step(19, 0, approach) * step(10, 0, lag)
    const x = -p.x * step(2, 23, approach)
    show(step(69, 49, approach) * step(13, 8, lag), () => {
      at(
        x,
        jump * bind,
        z,
        bind * leap * (0.198 + 0.208 * cos(m.jumpPhase * PI)),
        (r.yaw + 0.155 * duck) * steer,
        0,
        () => skateDeck(r, gear, D - z)
      )
    })
  }
  // The quad waits in the shallows. It matches our speed as we land,
  // then rolls out of view behind us at the drawbridge. Keep the wheel
  // radius and the ground plane fixed throughout both handoffs.
  const { beach, pier } = course
  if (D > beach - 113 && D < pier + 25) {
    const dt = (D - beach) / speedAt(beach),
      leave = (D - pier) / speedAt(pier)
    const parking = dt < -0.255 ? -dt : dt < 0.255 ? (0.255 - dt) ** 2 / 1.02 : 0
    const lag = leave < -0.25 ? 0 : leave < 0.25 ? (leave + 0.25) ** 2 : leave
    const z = speedAt(pier) * lag - speedAt(beach) * parking
    const x = -p.x * (1 - step(-0.86, -0.12, dt))
    const weight = step(0.088, 0.314, dt) * step(-0.226, -0.395, leave)
    // The parking area is level, independently of the last wave.
    const riderSpace = M
    M = worldSpace
    if (z < 13)
      at(
        p.x + x,
        height(D - z) - height(D) + jump * weight,
        z,
        0.197 * leap * cos(m.jumpPhase * PI) * weight,
        r.yaw * weight,
        0,
        () => {
          fourWheeler(r.steer * weight, m.shock * weight, D - z, r.bank * weight, o.atv > 0.001 ? gear : null)
        }
      )
    M = riderSpace
  }
  if (f > -32 && street < 12) {
    const approach = transferGap(1.15 - f, 6.5, course.circuit)
    const lag = transferGap(street + 4.2, 6.8, course.city)
    const z = lag - approach,
      steer = step(18, 0, approach) * step(10, 0, lag)
    const x = -p.x * step(2, 23, approach)
    const bind = kartContact(o)
    show(step(78, 59, approach) * step(13, 8, lag), () => {
      at(x, jump * bind, z, 0.136 * leap * cos(m.jumpPhase * PI) * bind, r.yaw * steer, 0, () => {
        gear.kart = M
        goKart(orange, r.steer * steer, gear, D - z)
      })
    })
  }
}
export function renderRider(p, source) {
  const pose = transferPose(source)
  const { fly, jet: boatRide } = pose
  const m = rigPose(p, pose)
  if (p === runner && pose !== source && pose.boostGear) source.boostGear = pose.boostGear
  // A well-timed lift belongs to the athlete. Keep the waiting hull,
  // wheels and deck on the surface while the hands and feet are free.
  if (p === runner && !pose.studio && line.catchAir) {
    const free = pose.wild
      ? step(0.036, 0.407, pose.cross)
      : step(0.14, 0.65, max(pose.hop, pose.gather || 0)) * (1 - pose.snow)
    m.base += 0.196 * line.catchAir * free
  }
  // Pitch from the hips over the final foot plant. A brief tuck pulls
  // the heels off the grate before the suit has enough air to carry it.
  if (!pose.wild && !pose.studio && pose.a > -8 && pose.a < 17) {
    const load = step(-8, -4.91, pose.a) * step(-0.25, -4.73, pose.a)
    const push = step(-7, 0.044, pose.a) * step(16, 1.36, pose.a)
    m.lean -= (0.202 * load + 0.53 * push) * (1 - m.slide) * (1 - 0.76 * m.leap)
    m.hips -= 0.114 * load * (1 - m.slide)
    m.base -= 0.157 * step(-5, -3.24, pose.a) * step(2.48, -1.23, pose.a)
    m.roll += 0.072 * push * (p.lead || 1)
  }
  if (!pose.wild && !pose.studio && pose.c > -12 && pose.c < 6) {
    const u = step(-11.61, -5.7, pose.c) * step(5.8, 0.15, pose.c)
    m.lean -= 0.16 * u
    m.shoulder -= 0.223 * u
    m.yaw += 0.137 * u
  }
  if (!pose.wild && !pose.studio && pose.dive > -4 && pose.dive < 16) {
    const tip = step(-3.05, 2.2, pose.dive) * step(13.7, 5.2, pose.dive)
    m.lean -= 0.495 * tip
    const depth = height(courseAt(pose.s).dive - 5) - height(pose.s)
    m.submerge = step(0.67, 2.42, depth - m.jump)
  }
  const dye = p.echo ? 0x40e8da : journal.coat && !pose.studio ? finishes[journal.coat][1] : 0
  const { board, turn, duck, leap, jump, hips, lean, base, crash, walking, gear } = m
  // Keep the hips over the seat when the rider braces against the bars.
  // A free tumble is only possible off the controls.
  const seated = clamp(pose.atv + pose.kart + boatRide)
  const impact = sin(crash * PI),
    brace = seated * (0.175 * impact + 0.121 * crash)
  const free = (1 - seated) * (1 - 0.47 * board - 0.57 * m.slide - 0.42 * pose.inline)
  const kick = impact * free,
    fall = crash * free,
    r = p.ride,
    worldSpace = M
  at(p.x, 0, 0, tilt(D), 0, 0, () => {
    if (m.wheelie) {
      // Carry the rig and both pairs of contacts around the rear axle.
      // Steering is around the course normal, even on the downhill trail.
      const yaw = m.cycleYaw,
        span = pose.index === 6 ? 0.714 : 0.59
      const x = m.rearOffset
      M = transform(
        x * cos(yaw) + span * sin(yaw),
        m.rearHub,
        span * cos(yaw) - x * sin(yaw),
        m.wheelie,
        yaw + m.balance
      )
      M = transform(-x, -m.rearHub, -span, 0, -yaw)
    }
    const track = M
    gear.track = track
    gear.echo = p.echo
    if (pose.released) pose.released(p, pose, m, worldSpace)
    else if (pose.wild) wildGear(p, pose, m)
    else pickupGear(p, pose, m, worldSpace)
    // Rotate the bike and its rider about the same steering axis. Applying
    // yaw inside the lean used to move the shoulder through the inside grip.
    const cycleYaw = m.cycleYaw || 0,
      cycleJump = m.cyclePitch ? jump : 0
    if (cycleYaw || m.cyclePitch) {
      M = transform(0, cycleJump, 0, 0, cycleYaw, 0)
      if (m.cyclePitch) M = transform(0, 0, 0, m.cyclePitch, 0, 0)
    }
    at(
      m.pelvis + 0.19 * kick,
      base + hips - cycleJump + 0.23 * kick - 0.43 * fall,
      0.065 * m.slide +
        0.44 * fall +
        0.136 * boatRide +
        0.114 * pose.inline * duck +
        0.052 * pose.kart +
        (m.cycleBack || 0),
      lean * fly * 0.05 + r.trim * (fly + pose.swim) + fall * 0.78,
      m.yaw - cycleYaw + 0.41 * kick,
      m.roll + fall * 0.89 + 0.34 * brace,
      () => {
        gear.hip = M
        draw(form.pad, 0, 0.019, 0, 0.442, 0.304, 0.37, navy, 3.62)
        for (let a of signs) {
          const leg = solveLeg(m, pose, a, track, p),
            { A, B, C, shoe } = leg
          if (fly > 0 || pose.surf || m.air || m.glide) gear[a] = leg
          beam(A, B, 0.257, 0x303235, form.thigh, 0.257, 3.66)
          draw(crown, ...B, 0.183, 0.194, 0.186, 0x232729, 3.65)
          beam(B, C, 0.194, 0x272a2e, form.calf, 0.197, 3.63)
          const line = (t, w, z) => [mix(A[0], B[0], t) + a * w, mix(A[1], B[1], t), mix(A[2], B[2], t) + z]
          beam(line(0.29, 0.089, 0.005), line(0.67, 0.081, 0.019), 0.117, 0x37393a, form.pad, 0.191, 3.67)
          // Angled cargo flap with double welts, bartacks and a snap.
          beam(line(0.272, 0.109, 0.005), line(0.409, 0.116, 0.011), 0.067, 0x3e3e3c, form.pad, 0.185, 3.66)
          rod(line(0.397, 0.144, -0.052), line(0.397, 0.144, 0.065), 0.009, 0x222327, 1, 6, 3.62)
          ball(...line(0.335, 0.149, -0.014), 0.011, 0.022, 0.022, 0x786d54, 4.21)
          rod(line(0.23, 0.112, 0.016), line(0.68, 0.088, 0.027), 0.011, 0x3d4140, 1, 6)
          rod(line(0.48, 0.071, 0.071), line(0.687, 0.052, 0.075), 0.023, 0x171c20, 1, 7)
          const cuff = t => C.map((v, i) => mix(v, B[i], t))
          rod(C, cuff(0.328), 0.125, 0x4c4d45, 1.06, 14)
          rod(cuff(0.286), cuff(0.395), 0.143, ink, 1.07, 16)
          const seam = step(0.29, 0.63, geomDetail)
          if (seam) {
            for (let j = 0; j < 4; j++) {
              const u = 0.17 + 0.18 * j
              rod(line(u, 0.102, 0.044), line(u + 0.132, 0.083, 0.073), 0.011 * seam, 0x594f46, 1, 6)
            }
            rod(cuff(0.651), cuff(0.698), 0.174 * seam, 0x343539, 1.06, 14, 3.61)
          }
          if (!pose.suitOnly) footwear(m, a, shoe)
        }
        at(
          0,
          0,
          0,
          lean * (1 - fly * 0.054) - 0.19 * kick - brace,
          m.shoulder,
          (m.spine || 0) -
            p.chest * 0.108 -
            0.117 * r.bank * (pose.atv + pose.kart + boatRide) +
            0.058 * m.swing * walking,
          () => {
            if (pose.swim > 0.045) {
              const deployed = step(0.267, 0.681, pose.swim) * (m.submerge ?? 1)
              const arm = m.air?.cue?.arm
              at(arm?.x || 0, arm?.y ?? 1.207, arm?.z ?? -0.273, arm?.pitch || 0, arm?.roll || 0, arm?.yaw || 0, () => {
                gear.scooter = M
                if (deployed > 0.001) {
                  const opacity = occlusion
                  occlusion = 1 - (1 - opacity) * deployed
                  seaScooter(r, !pose.studio && p === runner)
                  occlusion = opacity
                }
              })
            }
            if (gear.boost) gear.boost.coat = M
            draw(form.suit, 0, 0, 0, 1.061, 1, 1.115, dye || 0xb97620, 3.62)
            shellDetails()
            at(0, 0.015, 0.002, 0.058 * p.cloth.flutter, 0, 0.053 * p.bank, () => {
              draw(form.hem, 0, 0.002, 0.009, 1.007, 1.22, 1.042, dye || 0xb2721a, 3.63)
            })
            draw(form.pad, 0, 0.054, 0, 0.493, 0.113, 0.342, dye || 0x996221, 3.63)
            draw(form.pad, 0, 0.031, 0, 0.485, 0.046, 0.357, 0x342e27, 3.68)
            if (pose.suitOnly) cyl(0, 0.701, 0.012, 0.224, 0.046, navy, 0.99, 24, 3.69)
            else cyl(0, 0.716, -0.009, 0.189, 0.257, skin, 0.93, 19)
            draw(form.hood, 0, 0.602, 0.046, 1.112, 0.762, 1.054, dye || 0xa1600d, 3.61)
            const flutter = p.cloth.flutter
            at(0, 0.639, 0.033, -0.079 * flutter, 0, -0.035 * p.bank, () => {
              draw(form.hood, 0, 0, 0, 1.069, 0.776 + 0.13 * flutter, 1.073 + 0.14 * flutter, dye || 0xd98e23, 3.6)
            })
            for (let a of signs) {
              rod([a * 0.178, 0.658, -0.11], [a * 0.195, 0.638, 0.095], 0.072, ink)
              rod([a * 0.195, 0.638, 0.095], [a * 0.167, 0.488, 0.233], 0.083, navy)
              rod([a * 0.171, 0.44, 0.213], [a * 0.222, 0.193, 0.089], 0.041, ink)
              rod([a * 0.202, 0.645, 0.123], [a * 0.173, 0.517, 0.228], 0.014, 0x829fa4)
              draw(crown, a * 0.238, 0.552, 0, 0.234, 0.234, 0.257, dye || saffron, 3.62)
              let { P, E, Q } = solveArm(m, pose, a, p)
              if (!pose.wild && fly > 0.11) flightSuit(gear, a, P, E, Q, fly)
              beam(P, E, 0.227, dye || saffron, form.jacket, 0.233, 3.64)
              if (geomDetail > 0.36) {
                // Gather the shell fabric around the elbow.
                for (let j = 0; j < 3; j++) {
                  let u = 0.69 + j * 0.082
                  const fold = P.map((v, i) => mix(v, E[i], u))
                  const v = E.map((x, i) => x - P[i])
                  at(...fold, atan2(Math.hypot(v[0], v[2]), v[1]) + 0.149 * (j - 1), atan2(v[0], v[2]), 0, () => {
                    const foldScale = step(0.36, 0.63, geomDetail)
                    draw(
                      crown,
                      0,
                      0,
                      0,
                      (0.207 - 0.008 * j) * foldScale,
                      0.051,
                      (0.204 - j * 0.007) * foldScale,
                      j === 1 ? 0xb67927 : 0xd69828,
                      3.62
                    )
                  })
                }
              }
              draw(crown, ...E, 0.174, 0.175, 0.185, 0xc18220, 3.65)
              const cuff = t => Q.map((v, i) => mix(v, E[i], t))
              const bare = pose.run * 0.79
              beam(E, cuff(0.58 * bare), 0.192, dye || coat, form.forearm, 0.185, 3.65)
              if (bare > 0.001) {
                beam(cuff(0.599 * bare), Q, 0.143, skin, form.arm, 0.141, 3.575)
                rod(cuff(0.548 * bare), cuff(0.736 * bare), 0.162, 0xb47019, 1.1, 14, 3.66)
              }
              rod(cuff(0.029), cuff(0.23 - 0.118 * bare), 0.113, 0x493621, 1.12, 16)
              rod(cuff(0.191 - 0.118 * bare), cuff(0.23 - 0.118 * bare), 0.129, alloy, 1.01, 14)
              const grip = gear.control?.t || 0
              if (!pose.suitOnly && grip < 0.985)
                handPose(Q, E, a, pose.run, 1 - grip, pose.neutral, pose.studio ? null : m, a !== p.lead)
              if (grip > 0.01) closedGrip(Q, E, a, m)
            }
            at(
              0,
              0.021 * m.stepBeat * walking - 0.11 * m.compressed,
              0,
              0.035 * m.stepBeat * walking,
              0.045 * p.chest,
              0.044 * p.bank,
              pack,
              0.802
            )
            if (!pose.suitOnly)
              at(
                0,
                0.874,
                -0.042,
                -lean * 0.57 + 0.37 * (fly + pose.swim) - 0.117 * m.tuck - 0.273 * m.slide - brace + (m.neckLift || 0),
                (m.look || 0) -
                  0.58 * board +
                  0.106 * sin(time * 1.3) * (1 - p.age) +
                  0.36 * (1 - p.age) +
                  0.18 * m.swing * walking -
                  0.23 * m.cut -
                  0.22 * p.chest,
                0.094 * turn + 0.034 * m.swing * walking,
                () => {
                  head(time, step(0.28, 0.92, max(pose.atv, pose.kart)), !pose.wild)
                  if (pose.swim > 0.05) diveMask(pose.swim)
                },
                0.792
              )
          }
        )
      }
    )
    M = track
    suitLight = 0
    if (p.shield || p.inv > 0 || (uiState.mode === 'shields' && p === runner)) fieldEffect(p, pose)
  })
}
