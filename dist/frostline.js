'use strict'
import {
  PI,
  TAU,
  abs,
  at,
  atan2,
  ball,
  beam,
  clamp,
  cloudCell,
  cos,
  draw,
  floor,
  geomDetail,
  max,
  mesh,
  min,
  mix,
  quad,
  rock,
  rod,
  sin,
  sqrt,
  step,
  tri
} from './render.js'
import { crag, drawLOD, form, geomLevel, loft, pebble, refinements, roundedRock, softPuff } from './models.js'
import { lodgeSite } from './alpine.js'
import { cream, height, ink, mod, signs, speedAt, tilt, timeAt } from './route.js'
import { runner } from './rider.js'
import { modelPart } from './deflection.js'
import { hazardList } from './game.js'
// Sculpt the snow from nested grids. The middle and top lumps are packed
// down slightly where they meet, so the head sits inside the wool scarf.
export const packedSnow = refinements((n, parent) => roundedRock(n, 0.011, 0.96, parent), 5)
const snowHat = loft(
  [
    [-0.056, 0.4],
    [0.05, 0.446],
    [0.141, 0.436],
    [0.23, 0.388],
    [0.308, 0.312],
    [0.376, 0.225],
    [0.407, 0.014]
  ],
  32,
  0.017
)
const snowWrap = loft(
  [
    [-0.107, 0.281],
    [-0.106, 0.441],
    [-0.062, 0.467],
    [0.028, 0.465],
    [0.103, 0.429],
    [0.112, 0.266]
  ],
  26,
  0.011
)
export function snowman(variant = 0) {
  const [wool, stripe] = [
    [0xb32615, 0xffce58],
    [0x087477, 0xffd797],
    [0x232f53, 0xfa6429],
    [0xda4c15, 0xffefd2]
  ][variant % 4]
  const lean = variant % 2 ? 1 : -1,
    coal = 0x232029,
    wood = 0x62402b
  const detail = geomLevel(abs(M[11]), 8, 26, 69)
  function pack(x, y, z, w, h, d, color = 0xedf6ff) {
    drawLOD(packedSnow, detail, x, y, z, w, h, d, color, 2.69)
  }
  pack(0, 0.513, 0, 1.54, 1.42, 1.4, 0xd6e9fe)
  modelPart(1)
  pack(0.021 * lean, 1.438, 0, 1.195, 1.18, 1.16)
  modelPart(2)
  pack(0, 2.29, 0.018, 0.977, 0.971, 0.96, 0xf3faff)
  modelPart(1)
  for (let j = 0; j < 3; j++) {
    const h = 0.222 * (j - 1)
    draw(rock, 0.053 * lean, 1.438 + h, 0.573 * sqrt(1 - (h / 0.59) ** 2), 0.122, 0.126, 0.105, coal, 3.24)
  }
  for (const a of signs) {
    modelPart(1)
    const joint = [a * 0.83, 1.63, 0.04],
      fork = [a * 1.035, 1.846, a * 0.081]
    rod([a * 0.41, 1.48, 0], joint, 0.106, wood, 0.74, 8, 3.03)
    rod(joint, fork, 0.081, wood, 0.71, 8, 3.03)
    rod(fork, [a * 1.138, 2.121, a * 0.113], 0.059, wood, 0.56, 7, 3.03)
    rod(fork, [a * 1.286, 1.926, a * 0.055], 0.048, wood, 0.64, 7, 3.03)
    rod(joint, [a * 0.829, 1.877, 0.044], 0.054, wood, 0.52, 7, 3.03)
    modelPart(2)
    ball(a * 0.165, 2.363, 0.462, 0.117, 0.135, 0.091, coal, 3.18)
    ball(a * 0.165 - 0.017, 2.384, 0.503, 0.026, 0.026, 0.014, cream)
  }
  // A crooked carrot and a crescent of embedded charcoal chips.
  rod([0, 2.268, 0.438], [0.077 * lean, 2.29, 0.914], 0.175, 0xff6721, 0.063, 14, 3.02)
  for (let j = -2; j <= 2; j++) {
    const x = j * 0.094,
      y = -0.154 + 0.017 * j * j
    draw(rock, x, 2.29 + y, 0.012 + sqrt(0.234 - x * x - y * y), 0.073, 0.079, 0.071, coal, 3.23)
  }
  modelPart(1)
  at(0, 1.923, 0.012, 0, 0, 0.075 * lean, () => {
    draw(snowWrap, 0, 0, 0, 1, 1, 1, wool, 3.65)
    draw(snowWrap, 0, 0.023, 0, 1.018, 0.155, 1.018, stripe, 3.65)
  })
  at(0.295 * lean, 1.897, 0.353, -0.341, 0, 0.29 * lean, () => {
    // The tail follows the curved chest, with loose wool tassels.
    const knot = [0, 0, 0],
      fold = [0, -0.251, 0.035],
      tail = [0.045 * lean, -0.622, -0.041]
    beam(knot, fold, 0.211, wool, form.jacket, 0.116, 3.64)
    beam(fold, tail, 0.218, wool, form.jacket, 0.118, 3.64)
    ball(0, -0.242, 0.033, 0.208, 0.097, 0.106, wool, 3.64)
    ball(0, 0.018, -0.018, 0.295, 0.216, 0.226, wool, 3.64)
    for (let j = -2; j <= 2; j++) {
      const x = tail[0] + j * 0.035
      rod(
        [x, -0.58, -0.037],
        [x + 0.039 * lean, -0.728 + 0.023 * cos(j), -0.055],
        0.026,
        j % 2 ? stripe : wool,
        0.76,
        6,
        3.64
      )
    }
  })
  modelPart(3)
  at(0, 2.552, 0.017, 0, 0, -0.136 * lean, () => {
    draw(snowHat, 0, 0, 0, 1, 1, 1, wool, 3.65)
    draw(snowWrap, 0, 0.008, 0, 1.038, 0.87, 1.038, wool, 3.65)
    draw(snowWrap, 0, 0.024, 0, 1.049, 0.225, 1.049, stripe, 3.66)
    pack(0.026 * lean, 0.441, 0, 0.247, 0.229, 0.251, stripe)
  })
}

// The visitor stands halfway between rows on an open patch of snow.
// Pick once during generation. Scenery, animation and sound share this mark.
export function chooseYeti(sec, plan) {
  const options = [],
    reserve = []
  for (let j = 2; j < plan.rows.length - 1; j++) {
    const prev = plan.rows[j],
      s = (prev.s + plan.rows[j + 1].s) * 0.5,
      u = s - sec.start
    if (u < 0.106 * sec.len || s > (plan.event[0]?.s ?? sec.finish) - 4.11 * speedAt(s)) continue
    if (abs(mod(u - 62 + 48, 96) - 48) < 13) continue
    if ([plan.gate, plan.mid, plan.skill].some(q => abs(s - q.s) < speedAt(s) * 1.22)) continue
    const lodge = lodgeSite(sec, u)
    for (const side of signs) {
      if (lodge?.side === side && abs(lodge.delta) < 21) continue
      const blocked = hazardList().some(h => h.s === prev.s && h.l === side)
      ;(blocked ? reserve : options).push({ s, side })
    }
  }
  const sites = options.length ? options : reserve
  const spot = sites[floor(Math.random() * sites.length)]
  if (spot) return { ...spot, at: timeAt(spot.s), x: spot.side * 6.69 }
}
export function yetiClearing(sec, s, side, approach = 10) {
  const visitor = line?.forks.get(sec.start)?.yeti
  return (visitor?.side === side && visitor.s - s < approach && s - visitor.s < 10) || slideClearing(sec, s, side, 4)
}
// Shaggy upper coat with long, swept locks overlapping the shoulders.
const yetiCoat = loft(
  [
    [-0.17, 0.13],
    [0, 0.54, 0.44],
    [0.23, 0.606, 0.485],
    [0.65, 0.774, 0.546],
    [1.05, 0.984, 0.638],
    [1.37, 1.083, 0.653, -0.056],
    [1.551, 0.906, 0.625, -0.121],
    [1.748, 0.623, 0.464, -0.119],
    [1.88, 0.12, 0.1]
  ],
  36,
  0.034
)
const tuft = loft(
  [
    [-0.487, 0.042, 0.023, 0.11],
    [-0.26, 0.361, 0.19, 0.088],
    [0.06, 0.419, 0.27],
    [0.282, 0.399, 0.246],
    [0.471, 0.08, 0.047]
  ],
  9,
  0.042
)
const pelt = loft(
  [
    [-0.568, 0.072],
    [-0.456, 0.361],
    [-0.236, 0.484],
    [0.024, 0.489],
    [0.322, 0.409],
    [0.499, 0.22],
    [0.56, 0.052]
  ],
  18,
  0.058
)
const fur = 0xd9e6e9,
  ruff = 0xede8dc,
  undercoat = 0xa3b8c7,
  yetiSkin = 0x38405a
function lock(x, y, z, w, length, angle, color, twist = 0) {
  at(x, y, z, 0.033, twist, angle, () => draw(tuft, 0, 0, 0, w, length, w, color, 5.64))
}
function yetiHead(open, t, breath) {
  const dark = 0x1b1d2d
  draw(pelt, 0, 0.075, -0.071, 1.369, 1.434, 1.254, fur, 5.64)
  ball(0, -0.003, 0.273, 1.012, 1.071, 0.72, yetiSkin, 3.18)
  // The muzzle lifts and the hinged lower jaw drops with the bellow.
  const jaw = -0.325 - 0.24 * open
  ball(0, jaw + 0.121 * open, 0.596, 0.625, 0.112 + 0.367 * open, 0.267, 0x260f21)
  ball(0, jaw, 0.632, 0.683, 0.227, 0.311, yetiSkin, 3.18)
  ball(0, jaw + 0.069, 0.694, 0.429, 0.122, 0.192, 0x994451)
  for (const a of signs) {
    ball(0.526 * a, 0.077, 0.021, 0.296, 0.422, 0.148, undercoat, 5.64)
    for (let j = 0; j < 4; j++) {
      const u = j / 3
      lock(
        a * (0.455 + 0.08 * sin(j)),
        0.131 - 0.179 * j,
        0.254 - 0.06 * sin(j),
        0.451 - 0.104 * u,
        0.69 + 0.2 * u,
        a * (0.74 - 0.57 * u),
        j % 2 ? fur : ruff,
        a * 0.76
      )
    }
    ball(a * 0.202, 0.091, 0.58, 0.32, 0.212, 0.147, dark)
    ball(a * 0.198, 0.08, 0.647, 0.155, 0.109, 0.053, 0xfdb139, 3.93)
    ball(a * 0.188, 0.081, 0.673, 0.042, 0.079, 0.024, ink)
    at(a * 0.23, 0.208, 0.533, 0, 0, a * (0.26 + open * 0.11), () => ball(0, 0, 0, 0.556, 0.204, 0.276, ruff, 5.64))
    ball(a * 0.176, -0.164, 0.586, 0.356, 0.194, 0.272, 0x636675, 3.18)
    rod([a * 0.224, -0.209, 0.724], [a * 0.198, -0.354 - 0.022 * open, 0.74], 0.097, cream, 0.09, 10)
    rod([a * 0.254, jaw + 0.012, 0.718], [a * 0.284, jaw + 0.16, 0.732], 0.075, cream, 0.1, 10)
    for (let j = 0; j < 2; j++) ball(a * (0.043 + 0.082 * j), -0.229, 0.731, 0.077, 0.094, 0.051, cream)
  }
  ball(0, -0.067, 0.682, 0.382, 0.199, 0.181, dark)
  for (const a of signs) ball(a * 0.088, -0.083, 0.752, 0.091, 0.058, 0.071, ink)
  for (let j = -2; j <= 2; j++) lock(0.14 * j, 0.454 - 0.044 * abs(j), 0.286, 0.279, 0.58, 0.16 * j, ruff, j * 0.24)
  if (breath && open > 0.05) {
    const old = occlusion
    for (let j = 0; j < 7; j++) {
      const age = mod(1.62 * t + j * 0.143, 1),
        span = 0.192 + 0.671 * age
      occlusion = 1 - (1 - old) * open * 0.27 * sin(PI * age)
      draw(
        softPuff,
        0.17 * sin(j * 1.72) * age,
        -0.37 + 0.11 * age,
        0.813 + 1.86 * age,
        span,
        0.64 * span,
        span * 1.43,
        0xc7deee,
        8.32
      )
    }
    occlusion = old
  }
}
function yetiModel(t, turn = 0, breath = false) {
  const rise = step(-1.08, -0.421, t) * step(1.52, 0.657, t)
  const reach = step(-0.7, -0.121, t) * step(1.08, 0.353, t)
  const open = step(-0.516, -0.172, t) * step(0.759, 0.236, t) * (0.938 + 0.062 * cos(32 * t))
  const sway = 0.042 * sin(3.91 * t)
  ball(0, 1.198, 0, 1.45, 0.939, 1.085, undercoat, 5.64)
  for (const a of signs) {
    const hip = [a * 0.382, 1.294, 0],
      knee = [a * 0.527, 0.711, 0.142],
      ankle = [a * 0.63, 0.217, 0.041]
    beam(hip, knee, 0.824, undercoat, pelt, 0.81, 5.64)
    beam(knee, ankle, 0.718, fur, pelt, 0.681, 5.64)
    ball(...knee, 0.676, 0.668, 0.716, fur, 5.64)
    ball(...ankle, 0.636, 0.435, 0.627, undercoat, 5.64)
    ball(a * 0.629, 0.138, 0.239, 0.739, 0.319, 0.879, yetiSkin, 3.18)
    for (let j = -1; j <= 1; j++) ball(a * (0.631 + 0.18 * j), 0.116, 0.61, 0.193, 0.192, 0.293, 0x53546a, 3.18)
    for (let j = 0; j < 3; j++)
      lock(a * (0.47 + 0.158 * j), 0.545, 0.323, 0.312, 0.579, a * (0.13 + 0.12 * j), fur, a * j * 0.44)
  }
  at(0, 1.121 + 0.154 * rise + 0.023 * cos(t * 3.8), 0, 0.204 - 0.219 * rise + 0.075 * reach, turn * 0.33, sway, () => {
    draw(yetiCoat, 0, 0, 0, 1, 1, 1, undercoat, 5.64)
    ball(0, 1.202, -0.106, 2.272, 1.531, 1.349, fur, 5.64)
    ball(0, 0.847, 0.237, 1.68, 1.107, 0.868, fur, 5.64)
    ball(0, 1.147, -0.289, 1.834, 1.261, 1.014, fur, 5.64)
    for (let j = -4; j <= 4; j++) {
      const u = abs(j) / 4
      const l = 0.045 * sin(j * 7.38)
      lock(0.177 * j, 0.728 + 0.203 * u + l, 0.582 - 0.246 * u, 0.481, 0.748 + l, j * 0.121, fur, j * 0.181)
      lock(0.182 * j, 1.046 + 0.282 * u + l, 0.613 - 0.226 * u, 0.53, 0.698 - l, j * 0.148, ruff, j * 0.221)
      lock(0.184 * j, 1.017 + 0.284 * u + l, -0.706 + 0.282 * u, 0.51, 0.889, 0.103 * j, fur, PI - j * 0.188)
    }
    for (const a of signs) {
      const shoulder = [a * 0.96, 1.386, 0.021],
        elbow = [a * (1.257 + 0.275 * reach), 0.608 + 0.553 * reach, 0.181],
        wrist = [a * (1.245 + 0.392 * reach), -0.078 + 1.977 * reach, 0.599 + 0.18 * rise + 0.244 * sin(PI * reach)]
      ball(...shoulder, 0.97, 1.079, 1.044, fur, 5.64)
      beam(shoulder, elbow, 0.811, fur, pelt, 0.839, 5.64)
      ball(...elbow, 0.648, 0.67, 0.713, undercoat, 5.64)
      beam(elbow, wrist, 0.742, undercoat, pelt, 0.796, 5.64)
      for (let j = 0; j < 4; j++) {
        const u = j / 3
        lock(
          a * (0.817 + 0.441 * u),
          1.42 - 0.186 * u,
          0.364 - 0.125 * u,
          0.472,
          0.798,
          a * (0.18 + 0.31 * u),
          ruff,
          a * u
        )
        lock(
          elbow[0] + a * 0.164,
          0.767 - 0.121 * u + 0.549 * reach,
          elbow[2] + 0.166 * u,
          0.366,
          0.61,
          a * (0.346 + 0.213 * u),
          fur,
          a * (1 - u)
        )
      }
      at(...wrist, -0.14 - 0.32 * reach, 0, a * 2.51 * reach, () => {
        ball(0, -0.053, 0, 0.53, 0.515, 0.422, yetiSkin, 3.18)
        for (let j = -1; j <= 2; j++) {
          const x = (j - 0.5) * 0.107
          rod([x, -0.138, 0.104], [x * 1.31, -0.397 + 0.028 * abs(j), 0.157], 0.128, yetiSkin, 0.84, 8, 3.18)
          ball(x * 1.31, -0.369 + 0.028 * abs(j), 0.164, 0.117, 0.134, 0.125, 0x56536a)
        }
        ball(-0.234 * a, -0.082, 0.124, 0.2, 0.326, 0.183, 0x53546a)
      })
    }
    at(0, 1.664 + 0.077 * rise, 0.42, 0.037 - 0.264 * open, turn * 0.65, -sway, () => yetiHead(open, t, breath))
  })
}
export const yetiTime = v => timeAt(D) - v.at
export function drawYeti(v) {
  const z = D - v.s
  if (z < -117 || z > 6) return
  const saved = occlusion,
    t = yetiTime(v)
  occlusion = max(step(78, 117, -z), step(1, 6, z))
  const yaw = atan2(runner.x - v.x, max(1, -z))
  at(
    v.x,
    height(v.s) - trackY,
    z,
    tilt(v.s),
    0,
    0,
    () => {
      draw(packedSnow[1], 0, -0.191, 0, 3.78, 0.757, 4.71, 0xd4e6f9, 2.69)
      at(0, 0.077, 0, 0, -0.288 * v.side, 0, () => {
        for (const a of signs) draw(packedSnow[0], a * 0.622, 0.017, 0.11, 1.04, 0.324, 1.29, 0xdfeffa, 2.69)
        yetiModel(t, yaw + 0.288 * v.side, true)
      })
    },
    1.084
  )
  occlusion = saved
}

// Two release zones and a sympathetic slide on the second face. Their
// stations stay fixed while the clock advances, including through Boost.
export function avalanchePlan(sec, marks) {
  if (!marks.length) return
  const first = marks[0].s,
    mid = (marks[1] || marks[0]).s,
    last = marks.at(-1).s
  const split = max(first + 46, (mid + first) * 0.5 + 15)
  function chute(a, from, to, at, echo = 0) {
    const count = Math.ceil((to - from) / 9)
    return { a, from, to, at, echo, count, span: (to - from) / count }
  }
  const out = [chute(-1, max(first - 26, sec.start + sec.len * 0.69), split, timeAt(first) - 2.19)]
  if (marks.length > 1)
    out.push(
      chute(1, split - 11, min(sec.finish - 68, last + 34), timeAt(mid) - 2.35, last > mid ? timeAt(last) - 2.08 : 0)
    )
  return out
}
export function slideClearing(sec, s, a = 0, margin = 0) {
  const slides = line?.forks.get(sec.start)?.slides
  if (!slides) return false
  for (const q of slides) if ((!a || a === q.a) && s >= q.from - margin && s <= q.to + margin) return true
  return false
}
// All pieces share the same folded crown. The exposed blue face is
// initially buried by the moving slab, down to the matching fracture.
const chuteBank = (() => {
  const bed = [],
    flank = [],
    lip = [],
    cover = [],
    slab = [],
    face = [],
    crack = []
  const depth = x => (x - 6) * 0.814
  function row(z, k = 0) {
    const j = 6 * (0.5 - z),
      f = j / 6
    const x = sin(PI * f) * (1.62 * (1 - 2 * k) + 0.917 * sin(j * 3.7 + 2.41 * k) + 0.446 * cos(j * 5.2 + k))
    const h = 2.188 + 0.356 * sin(TAU * f) + 0.482 * sin(PI * f) * cos(4 * j + k)
    const p = (u, y) => [u, u * 0.814 + y, z]
    return {
      a: p(x - 6.45, 0.073),
      b: p(x - 5.99, 1.5),
      c: p(x, h),
      d: p(7.1, -0.09),
      e: p(x, -0.29),
      h: p(x - 0.14, h + 0.072),
      i: p(x + 0.53, h - 0.105)
    }
  }
  for (let j = 0; j < 4; j++) {
    const a = row(0.5 - j * 0.25),
      b = row(0.5 - (j + 1) * 0.25)
    const pt = (x, h = depth(x)) => [x, h, a.a[2]],
      pt2 = (x, h = depth(x)) => [x, h, b.a[2]]
    const cols = [[4.03, -0.72], [5.28, -0.04], [6.45, 0.316], [8.29], [16], [24], [33], [39, 28], [52, 13], [57, -8]]
    for (let i = 1; i < cols.length; i++) {
      const c = cols[i - 1],
        d = cols[i]
      quad(bed, pt(...c), pt(...d), pt2(...d), pt2(...c))
      if (!j) {
        const u = pt(...c),
          v = pt(...d)
        quad(flank, u, [u[0], -8, 0.79], [v[0], -8, 0.79], v)
      }
    }
  }
  // Interpolate the contours per section, sharing one draw per layer.
  for (let k = 0; k < 2; k++) {
    const skin = [],
      plate = [],
      wall = [],
      seam = [],
      tear = []
    for (let j = 0; j < 6; j++) {
      const a = row(0.5 - j / 6, k),
        b = row(0.5 - (j + 1) / 6, k)
      quad(skin, a.c, a.d, b.d, b.c)
      quad(wall, a.e, a.c, b.c, b.e)
      quad(plate, a.a, a.b, b.b, b.a)
      quad(plate, a.b, a.c, b.c, b.b)
      quad(plate, a.c, a.e, b.e, b.c)
      if (!j) quad(plate, a.a, a.e, a.c, a.b)
      if (j === 5) quad(plate, b.b, b.c, b.e, b.a)
      quad(seam, a.h, a.i, b.i, b.h)
      // The crack branches across the weaker layer beneath the crown.
      const fissure = (v, s) => {
        const x = 0.68 * v.c[0] + s * (0.42 + 0.19 * cos(v.c[0] * 3.22))
        return [x, x * 0.814 + 0.066, v.c[2]]
      }
      quad(tear, fissure(a, 0), fissure(a, 1), fissure(b, 1), fissure(b, 0))
      if (j === 1 || j === 4) {
        const [x, y, z] = fissure(a, 0)
        tri(tear, [x + 0.13, y + 0.066, z], [x + 0.39, y + 0.23, z - 0.081], [x - 1.61, y - 1.31, z - 0.27])
      }
    }
    cover.push(skin)
    slab.push(plate)
    face.push(wall)
    lip.push(seam)
    crack.push(tear)
  }
  return {
    bed: mesh(bed),
    flank: mesh(flank),
    lip: mesh(...lip),
    cover: mesh(...cover),
    slab: mesh(...slab),
    face: mesh(...face),
    crack: mesh(...crack)
  }
})()
export function avalancheScene(slides) {
  const before = occlusion,
    pass = layer,
    now = timeAt(D),
    fine = step(0.21, 0.73, geomDetail)
  for (const q of slides) {
    if (D < q.from - 184 || D > q.to + 25) continue
    const { a, span } = q
    const high = min(q.count - 1, floor((D + 177 - q.from) / span))
    for (let j = high; j >= 0; j--) {
      const s = q.from + span * (j + 0.5),
        d = s - D
      if (d < -24) break
      if (d > 177) continue
      const f = (j + 0.5) / q.count,
        k = 0.5 + 0.49 * sin(j * 2.46 + a)
      const crown = a < 0 ? 20.74 : 22.184,
        depth = (crown - 6) * 0.814
      const start = q.echo ? mix(q.at, q.echo, step(0.346, 0.692, f)) : q.at
      const delay = 0.143 + 0.396 * abs(f - 0.394) + 0.171 * sin(j * 1.39) + 0.092 * f
      // On later laps there is more slope between the same three gates.
      // Let a longer face tear progressively along the rider's approach.
      const roll = step(45, 133, speed),
        exposed = timeAt(s) - 1.63
      const age = now - mix(start, exposed, roll) - delay
      const u = clamp(age / 1.921),
        fall = u * u
      const face = step(178, 116, d),
        h = height(s) - trackY,
        slope = tilt(s)
      occlusion = 1 - face
      layer = pass
      // Local +X points uphill. The pieces move in tangent space down a
      // continuous bed. A narrow seam opens in advance of each release.
      at(
        0,
        h,
        -d,
        slope,
        0,
        0,
        () => {
          draw(chuteBank.bed, 0, 0, 0, 1, 1, span, 0xa8bed5, 2.69)
          draw(chuteBank.cover, crown, depth, 0, 1, 1, span, 0xdff4ff, 2.69, k)
          if (age > -0.082) draw(chuteBank.face, crown, depth, 0, 1, 1, span, 0x20465c, 2.69, k)
          if (age > -0.27 && age < 1.38) {
            occlusion = 1 - face * step(-0.27, 0.019, age) * step(1.38, 0.771, age)
            draw(chuteBank.crack, 12.81, 5.544, 0, 1, 1, span, 0x2a495f, 2.69, k)
            occlusion = 1 - face
          }
          if (age > -0.19) {
            occlusion = 1 - face * step(-0.19, 0.041, age)
            draw(chuteBank.lip, crown, depth, 0, 1, 1, span, 0x142b46, 3.28, k)
            occlusion = 1 - face
          }
          if (u < 0.92) {
            const x = (crown - 11.8) * fall + 1.264 * step(-0.084, 0.318, age)
            draw(
              chuteBank.slab,
              crown - x,
              depth - x * 0.814 - 3.06 * step(0.58, 0.91, u),
              -0.67 * fall,
              1,
              1,
              span,
              0xe7f6ff,
              2.69,
              k
            )
          }
          draw(crag[0], 36, 23.86, 0, 12.3, 14 + 5.63 * sin(j * 1.7), 16.67, 0x7d9ab3, 2.43)
          if (j % 4 === 1) draw(crag[1], 31.69, 20.76, 0, 7.8, 10.43 + 2.1 * cos(j), 10.3, 0x5c7b92, 2.43)
          // Sheet ice builds up in scoops below the lip, broken by dark
          // buttresses on either side of the runout and teeth of exposed rock.
          const edge = j === 0 || j === q.count - 1,
            cap = j ? -1 : 1
          if (edge) {
            draw(chuteBank.flank, 0, 0, 0, 1, 1, cap * span, 0x687f93, 2.43)
            draw(crag[1], 29.23, 10.2, cap * span * 0.59, 15.4, 18.1, 12.08, 0x6e839a, 2.43)
            draw(crag[1], 20.97, 2.42, cap * span * 0.56, 15.11, 8.87, 14.31, 0x7d95a8, 2.43)
            draw(crag[1], 12.46, 0.85, cap * span * 0.77, 11.91, 5.27, 13.68, 0x798693, 2.43)
            draw(crag[0], 7.28, -0.21, cap * span * 0.61, 4.76, 2.76, 12.21, 0xbfd5ec, 2.69)
          }
          for (let i = 0; i < 4; i++) {
            const v = i * 4.61 + j * 1.729,
              rock = i === 0 || (i === 3 && sin(j) > 0)
            const r = rock ? 9.4 + 2.1 * cos(v) : 7.64 + 1.47 * sin(v)
            const y = (r - 6) * 0.814 - 0.37
            at(r, y, span * 0.46 * sin(v * 2), 0.039 * sin(v), 0.19 * sin(v), 0.62 + 0.215 * cos(v), () => {
              draw(
                crag[0],
                0,
                0,
                0,
                min(6.6 + 2.78 * cos(v), 2.14 * (r - 4.74)),
                1.74 + 1.14 * cos(1.54 * v),
                3.74 + 1.52 * sin(v * 0.6),
                rock ? 0x8297aa : 0xbed8ec,
                rock ? 2.43 : 2.69
              )
            })
          }
          // Chunks of wind-packed snow remain attached to the upper lip.
          for (let i = 0; i < 3; i++) {
            const v = i * 2.71 + j * 6.81,
              r = crown + 2.304 + 1.279 * cos(v * 1.3)
            const h = (r - 6) * 0.814 + 1.39
            at(r, h, span * 0.426 * sin(v), 0.11 * sin(v), 0.12 * cos(v), 0.758 + 0.138 * cos(v), () => {
              draw(crag[0], 0, 0, 0, 2.16 + 1.34 * sin(v), 1.24 + 0.67 * sin(v), 3.2 + 1.36 * cos(v), 0xcbdced, 2.69)
            })
          }
          if (age <= 0 || d > 134) return
          const lip = (crown - 7.23) * fall,
            x = crown - lip,
            y = (x - 6) * 0.814
          const momentum = step(0.04, 0.88, u)
          // Fault blocks separate into a tumbling lead, chips and settled snow.
          for (let i = 0; i < 9; i++) {
            const theta = 7.23 * j + i * 3.477,
              wave = sin(theta),
              pin = cos(theta * 2.3)
            const jump = clamp((age - 0.11 * (i % 4)) / 1.98)
            if (!jump || (i > 5 && !fine)) continue
            const size =
              (i < 3 ? 1.106 + 0.417 * wave : 0.496 + 0.237 * wave) *
              step(0.014, 0.22, jump) *
              (i > 5 ? fine : 1) *
              step(134, 99, d)
            const end = i < 3 ? 5.59 + 0.426 * pin : 4.61 + 0.36 * pin
            const flight = step(0.04, 0.93, jump)
            const startX = crown - 3.173 - 2.677 * pin
            const r = mix(startX, end, flight)
            const spin = clamp(jump * 1.17)
            const bounce = abs(sin(PI * jump * (2 + (i % 3)))) * (1 - jump) * (0.84 + 0.31 * pin) * 3.34
            const v = max(0, (r - 6) * 0.814) + size * 0.149 + bounce
            const z = wave * span * 0.49 - flight * (5.12 + 1.78 * pin)
            at(r, v, z, spin * 6.21, wave * spin * 3.11, spin * (3.6 + pin * 5.27), () => {
              draw(
                i < 3 ? crag[0] : pebble,
                0,
                0,
                0,
                size * 1.63,
                size * 0.735,
                size * 1.17,
                i % 3 ? 0xf1faff : 0xb2d7eb,
                2.69
              )
            })
          }
          const coast = clamp((age - 1.8) * 0.7),
            crest = momentum * (1 - 0.57 * coast)
          const rise = step(0.061, 0.75, u) * step(4.47, 2.18, age) * step(134, 94, d)
          if (rise > 0) {
            layer = 2
            if (j % 2 === 0) {
              // Reserve the expensive volume integration for the rolling head.
              const width = 5.6 + crest * 6.47,
                ht = 4.53 + crest * (7.37 + 1.36 * sin(j * 1.74))
              occlusion = 1 - rise * 0.94 * step(129, 69, d)
              draw(
                cloudCell,
                x + 2.65,
                y + 2.74 + crest * 1.38,
                -fall * 4.37,
                width,
                ht,
                span * 2.87,
                mod((j + 5) * 2298097, 0xffffff),
                1.3
              )
            }
            for (let i = 0; i < 5; i++) {
              const puff = i < 3 ? rise : rise * fine
              if (!puff) continue
              const theta = 11.26 * j + i * 2.459,
                roll = age * 3.16 + theta
              const span0 = 2.02 + crest * 3.16 + 0.98 * sin(theta * 1.4)
              const px = max(3.965 + span0 * 0.49, x + 1.98 * sin(roll) + i * 0.334),
                py = 0.21 + (1 + cos(roll)) * crest * 1.43 + 0.37 * i
              const z = sin(theta) * 4.3 - fall * 6.9
              occlusion = 1 - puff * (0.47 + 0.198 * sin(theta * 1.45))
              draw(softPuff, px, y + py, z, span0, span0 * 0.92, span0 * 1.71, 0xc5e0f2, 8.31)
              const spritz = sin(roll * 1.17)
              occlusion = 1 - puff * 0.38
              draw(
                softPuff,
                max(x - 2.74 + spritz, 4.61),
                y + 1.024 + spritz * 0.62,
                z - 2.49,
                2.41,
                1.35 + spritz * 0.46,
                3.92,
                0xdcf5ff,
                8.31
              )
            }
            if (d < 69) {
              const air = step(69, 28, d) * rise * step(0.49, 0.88, u)
              for (let i = 0; i < 3; i++) {
                const swirl = mod(0.94 * age + j * 2.116 + i * 0.32, 1)
                occlusion = 1 - air * 0.39 * sin(PI * swirl)
                draw(
                  softPuff,
                  6.427 - 2.59 * swirl,
                  0.174 + sin(PI * swirl) * (0.41 + 0.18 * i),
                  (i - 1) * 2.89 - 3.2 * swirl,
                  2.06,
                  1.06,
                  4.33,
                  0xd1e5fd,
                  8.31
                )
              }
            }
            occlusion = 1 - face
            layer = pass
            if (d < 65) {
              const fade = rise * step(65, 39, d)
              for (let i = 0; i < 11; i++) {
                if (i > 5 && !fine) break
                const seed = j * 1.81 + i * 3.228,
                  flight = mod(age * 1.477 + seed, 1)
                const size = (0.085 + 0.039 * cos(seed * 2.41)) * fade * sin(PI * flight) * (i > 5 ? fine : 1)
                const h0 = (3.06 + 1.86 * sin(seed)) * 4 * flight * (1 - flight)
                const xx = max(3.75, x - 3.41 * flight + 0.46 * cos(seed))
                draw(
                  pebble,
                  xx,
                  y * 0.86 + h0,
                  sin(seed * 5.441) * 4.25 - fall * 5.14,
                  size * 1.16,
                  size * 1.61,
                  size,
                  0xe5f5ff,
                  1.805
                )
              }
            }
          }
        },
        a,
        1,
        1 / cos(slope)
      )
    }
  }
  occlusion = before
  layer = pass
}
