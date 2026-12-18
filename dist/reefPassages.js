'use strict'
import {
  PI,
  TAU,
  abs,
  at,
  atan2,
  clamp,
  cos,
  draw,
  fade,
  floor,
  gem,
  geomDetail,
  half,
  max,
  sin,
  step
} from './render.js'
import { drawLOD, softPuff, surface } from './models.js'
import { cetacean, reefFish } from './worldModels.js'
import { bayBank } from './alpine.js'
import { courseAt, height, mod, palm, signs, skyState, timeAt } from './route.js'
import { waveY } from './dynamics.js'
import { pointInFrame } from './attachments.js'
import { reefSeed } from './reeflife.js'
import { boreBrush, boreMesa, tidalShale } from './estuary.js'
import { boreLevel, riverDolphin } from './surf.js'
// Remnants of a broken caldera stand above the entrance to the reef.
// Folded strata, abraded feet and a much narrower cliff crown share
// vertices between the distant silhouette and its nearest refinement.
const calderaWall = (() => {
  const rings = [
    [-0.611, 0],
    [-0.578, 0.438],
    [-0.274, 0.476],
    [-0.078, 0.487],
    [-0.043, 0.496],
    [-0.019, 0.473],
    [0.019, 0.436],
    [0.077, 0.423],
    [0.105, 0.478],
    [0.223, 0.446],
    [0.31, 0.392],
    [0.364, 0.37],
    [0.49, 0.353],
    [0.536, 0.291],
    [0.564, 0.323],
    [0.671, 0.301],
    [0.748, 0.27],
    [0.821, 0.208],
    [0.971, 0.19],
    [1, 0.129],
    [1, 0]
  ]
  function sample(i, t) {
    const [h, r] = rings[i],
      k = clamp(h),
      s = sin(t),
      c = cos(t)
    const bend = t + 0.214 * h
    const fault = 0.09 * cos(4 * bend) + 0.094 * sin(9 * bend + 0.24 * sin(7 * h)) + 0.049 * cos(15 * bend - 0.3 * h)
    const lobe = 0.064 * sin(0.892 * i + 5 * t) + 0.054 * cos(2.41 * i - 7 * t)
    const w = r * (1 + fault + lobe)
    return [
      w * s + 0.139 * k + 0.029 * sin(k * 6),
      h + 0.148 * w * (s * 0.72 + c + 0.272 * cos(5 * t)),
      w * c - 0.086 * k
    ]
  }
  const parent = surface(18, 10, (i, t) => sample(2 * i, t)),
    fine = surface(36, 20, sample, parent)
  delete parent.grid
  delete fine.grid
  return [parent, fine]
})()
// Each pair has a different height and a break in a different direction.
// The first two eastern stacks fall back from the whale's landing pool.
const calderaSpurs = [
  [15, 10, 9, 26, 17, 6],
  [19, 12, 23, 25, 16, 14],
  [26, 20, 29, 17, 11, 24],
  [23, 14, 11, 16, 9, 16],
  [21, 14, 16, 21, 13, 19],
  [25, 19, 25, 28, 17, 34],
  [29, 17, 17, 33, 18, 26],
  [31, 15, 32, 37, 19, 17],
  [35, 18, 28, 34, 17, 31],
  [39, 22, 34, 42, 21, 29],
  [37, 18, 18, 47, 24, 20],
  [47, 22, 21, 54, 27, 31],
  [50, 24, 28, 61, 27, 19]
]
export function reefPassage(s, sec) {
  const inlet = sec.u < sec.end,
    local = inlet ? sec.u : sec.end
  const i = floor(local / 10)
  // The geological shelf belongs to the sea, not the descending bed.
  const datum = height(sec.start - 5) - height(s)
  at(0, datum, 0, 0, 0, 0, () => {
    if (inlet) {
      const pair = calderaSpurs[i]
      if (!pair) return
      for (const a of signs) {
        const k = i * 5 + a,
          j = a < 0 ? 0 : 3,
          x = pair[j],
          w = pair[j + 1],
          h = pair[j + 2]
        const d = Math.hypot(x, M[11]) / (0.49 + 0.51 * geomDetail)
        const color = fade(0x354c51, 0x526459, 0.43 + 0.41 * cos(k))
        at(a * x, -0.11, 0, 0, 0.22 * cos(k), 0, () => {
          drawLOD(calderaWall, step(76, 28, d), 0, 0, 0, a * w, h, 19.2, color, 3.495)
          boreBrush(a * w * 0.126, h - 0.572, -1.67, w * 0.42, 2.08, 5.21, k)
          if (i < 4 && mod(i + a, 3) === 1) palm(0.108 * w * a, h - 0.74, -1.41, 4.53 + 0.34 * i, -a)
          // Jointed buttresses break the waterline but leave a deep gap
          // around the offshore whale and the diver's first major turn.
          if (i < 5) {
            const w0 = x - w * 0.41
            const hx = clamp(0.52 * h, 3.8, 9.72)
            const foot = max(0, (datum + 1.72 - 0.57 * hx) / 1.57)
            drawLOD(
              calderaWall,
              step(60, 22, d),
              -0.404 * w * a,
              -foot,
              -0.34,
              4.52 * a,
              hx + foot,
              7.314,
              0x43555b,
              3.45
            )
            if (w0 > 9.16) {
              boreBrush(-0.344 * w * a, hx - 0.38, -0.96, 2.76, 1.17, 3.12, k + 1)
              for (let b = -1; b <= 1; b++) {
                const apron = x - 0.445 * w + 1.174 * cos(4.71 * b + k)
                const v = 1.475 + 1.62 * sin(0.68 + k + b) * sin(0.68 + k + b)
                bayBank((max(8.78, apron) - x) * a, 0.18 - datum * 0.5, 2.874 * b, 2.54, v + datum, 4.08, 0x4d5d58)
              }
            }
          }
        })
      }
    } else {
      // The weathered cap stays dry. The same ferruginous cliff descends
      // through the waterline and takes on the estuary's colour above it.
      for (const a of signs) {
        const k = mod(i * 7 + 2 * a, 4),
          f = step(89, 4, local)
        const x = 17.661 + 3.43 * cos(i * 1.807 + a) + (1 - f) * 14
        const h = 5.94 + 7.36 * f + 3.71 * sin(i * 0.711 + a)
        const w = clamp(0.79 * x, 9.1, 15.14)
        const base = max(0, (datum + 1.62 - 0.48 * h) / 1.48)
        boreMesa(k, x * a, -0.117 - base, 0, w, h + base, 16.37, fade(0x4c5652, tidalShale[k], 0.48 + 0.52 * f))
        boreBrush(a * (x + 0.069 * w * sin(k * 2.384 * 3)), h - 0.57, 0, w * 0.61, 2.136, 8.217, k)
        if (i < 5) {
          const edge = 8.994 + 0.669 * sin(a + i)
          const lip = 2.381 + 1.21 * cos(i * 0.831 + a),
            foot = max(0, (datum + 1.64 - 0.474 * lip) / 1.474)
          boreMesa(mod(k + 1, 4), a * edge, -0.21 - foot, 0.547, 3.48, lip + foot, 7.518, tidalShale[(k + 2) % 4])
          bayBank(a * (edge + 0.171), -1.3 - 0.5 * datum, -3.84, 3.84, 4.33 + datum, 5.197, 0x765446)
        }
      }
    }
  })
}

// The submerged cone continues offshore as two low arcs of basalt.
// Keep a deep central channel open for the travelling whale. The far
// end of the crescent follows the shelf length on faster laps.
export function outerCaldera(s, sec) {
  const u = sec.u - 130,
    span = 68 + 28 / sec.track.inletRate
  if (u < 0 || u >= span || skyState.submerged >= 0.98) return
  const sea = height(sec.start - 5) - height(s),
    old = occlusion
  occlusion = max(old, step(0.59, 0.98, skyState.submerged))
  for (const a of signs) {
    const j = u * 0.05 + 0.613 * a
    const x = 33 + 11 * cos((4.18 * u) / span) + 2.34 * sin(j * 3.2)
    const w = 13.14 + 4.87 * cos(j * 2.83)
    const top = (12.878 + 8.13 * sin(2.084 * j) + 4.82 * cos(j)) * step(span + 22, span * 0.28, u)
    const h = max(2.24, top),
      bank = a * max(x, 16 + 0.57 * w)
    const color = fade(0x3a525a, 0x687a73, 0.52 + 0.34 * cos(j))
    at(bank, sea - 0.21, 0, 0, 0.281 * sin(j * 6), 0, () => {
      draw(calderaWall[0], 0, 0, 0, a * w, h, 27.6, color, 3.495)
      draw(calderaWall[0], 0.44 * w * a, -0.57, 4.827, 0.84 * w * a, h * 0.712, 19.4, 0x4e6664, 3.495)
    })
  }
  occlusion = old
}

// Ballistic spray. The low cloud touches the water at each launch site
// and only the droplets rise to full height. Never chase the camera.
function reefSplash(x, z, t, r, crest, sea, river = false) {
  if (t < 0 || t > 1.54) return
  const alpha = occlusion,
    group = layer,
    level = sea + (river ? boreLevel(x, M[11] + z) : waveY(x, D - M[11] - z, time))
  const n = (river ? 13 : 31) + (river ? 29 : 69) * geomDetail
  const tint = fade(river ? 0x70ced8 : 0xafcbd8, 0xe2fafa, skyState.day)
  layer = 2
  for (let j = 0; j < n; j++) {
    const a = j * 2.3998,
      v = 0.5 + 0.5 * cos(5.718 * j + 0.54)
    const q = (t - 0.31 * v) / (0.624 + 0.581 * (0.5 + 0.5 * sin(j * 1.769)))
    if (q <= 0 || q >= 1) continue
    const height = 4 * q * (1 - q),
      spread = (0.31 + 0.791 * q) * r * (0.57 + 0.57 * v)
    const u = x + spread * cos(a),
      w = z + spread * sin(a) * 1.41
    const y = level + height * crest * (0.214 + 0.788 * v)
    const width = (river ? 0.067 : 0.134) * (0.41 + 0.79 * v) * height
    if (j % 4 === 0) {
      const mist = r * (0.27 + 0.39 * q)
      occlusion = 1 - (1 - alpha) * 0.67 * height
      draw(softPuff, u, level + 0.31 * (y - level), w, mist, mist * 0.747, mist, tint, 8.32)
    }
    occlusion = 1 - (1 - alpha) * 0.83 * height
    draw(gem, u, y, w, width, width * (1.22 + 2.14 * abs(2 * q - 1)), width, tint, river ? 1.805 : 1.817)
  }
  occlusion = alpha
  layer = group
}
// A broken crown of water with a rolled lip. Expand the base as the
// sheet collapses, leaving a wash below the last falling droplets.
const breachLip = surface(108, 7, (j, a) => {
  const [r, h] = [
    [0.68, -0.31],
    [0.69, 0.086],
    [0.954, 0.757],
    [1.101, 0.968],
    [1.167, 1],
    [1.165, 0.921],
    [1.015, 0.537],
    [1.09, -0.288]
  ][j]
  const rim = 1.073 + 0.136 * sin(7 * a) + 0.078 * cos(13 * a) + 0.084 * sin(22 * a) + 0.023 * sin(39 * a)
  const l = r * (1 + 0.064 * cos(8 * a) + 0.109 * sin(3 * a) + 0.049 * h * sin(15 * a))
  return [l * sin(a), h * rim, l * cos(a)]
})
function breachWash(x, z, t, r, h, sea) {
  if (t < 0 || t > 1.43) return
  const level = sea + waveY(x, D - z, time),
    alpha = occlusion,
    group = layer
  const q = clamp(t / 0.728),
    height = 4 * q * (1 - q),
    width = r * (0.378 + 0.782 * t)
  layer = 2
  occlusion = 1 - (1 - alpha) * step(0, 0.127, t) * step(1.408, 0.503, t) * 0.95
  draw(breachLip, x, level - 0.092, z, width, 0.478 + h * height, width * 1.115, 0xc3e1eb, 8.27)
  if (height) {
    for (let j = 0; j < 17; j++) {
      const a = j * 2.39996,
        b = (0.794 + 0.148 * sin(17 * a)) * width,
        m = 0.909 + 0.337 * sin(14 * a)
      occlusion = 1 - (1 - alpha) * 0.78 * height
      const size = 1.133 + 1.452 * height * m
      draw(
        softPuff,
        x + b * cos(a),
        level + 0.489 * height * m,
        z + b * sin(a),
        size,
        size * 0.837,
        size,
        0xc1e1f2,
        8.32
      )
    }
  }
  occlusion = alpha
  layer = group
}
// A lateral breach on the far side of the channel. Stage the roll
// before the rider is alongside so the pale throat clears the boats.
// All distances, including the cut in the bank, share one world station.
export function crossingStation(f) {
  return (f.event[1] || f.event[0]).s + 43
}
export function crossingAge(f) {
  const s = crossingStation(f)
  return timeAt(D) - timeAt(s - 66)
}
export function whaleCrossing(f) {
  const s = crossingStation(f),
    ahead = s - D
  if (ahead > 153 || ahead < -16) return
  const sea = height(s) - trackY,
    alpha = occlusion
  const age = crossingAge(f)
  const x = 13.82 - 2.179 * age,
    y = 4.34 - 4.905 * age * age,
    z = -ahead + 3.19 * age
  occlusion = 1 - (1 - alpha) * step(153, 111, ahead)
  if (abs(age) < 1.68) {
    // Hold the chin high up to the crest, then lead the flukes back
    // to the surface with the far pectoral fin.
    const pitch = atan2(9.81 * (age - 0.143), 5.18)
    const roll = -0.26 - 1.769 * step(-0.83, 0.622, age)
    at(x, sea + y, z, 0, 0.594, 0, () => {
      at(
        0,
        0,
        0,
        roll,
        0,
        pitch,
        () => {
          cetacean(age * 2.446 + 0.7)
          blowhole(age - 0.384, sea)
        },
        1.256
      )
    })
  }
  breachWash(16.113, -ahead - 3.28, age + 1.324, 3.1, 2.862, sea)
  reefSplash(15.61, -ahead - 3.37, age + 1.412, 4.316, 6.66, sea)
  reefSplash(16.23, -ahead - 3.91, age + 0.811, 2.547, 4.88, sea)
  breachWash(10.276, -ahead + 3.467, age - 0.364, 4.047, 3.327, sea)
  reefSplash(10.16, -ahead + 3.343, age - 0.312, 4.26, 6.81, sea)
  occlusion = alpha
}

export function diveScene(t) {
  const { dive } = courseAt(D)
  const sea = height(dive - 5) - height(dive)
  // A second member of the pod sounds at the flooded pass. The back
  // arches first. The flukes turn towards the rider and disappear just
  // as the rider dives. Keep the full sweep inside the deeper east cut.
  if (t > -2.741 && t < 0.42) {
    const sink = step(-1.19, 0.234, t),
      bend = step(-1.395, -0.397, t)
    const y = sea - 0.563 - 11.954 * sink * sink
    const x = 9.502 - 0.145 * (t + 1),
      z = 3.214 + 4.21 * (t + 1)
    at(x, y, z, 0, half + 0.051 * (1 - bend), 0, () => {
      at(
        0,
        0,
        0,
        -0.088 + 0.283 * bend,
        0,
        0.077 + 1.334 * bend,
        () => {
          cetacean(t * 1.817 - 0.419)
          blowhole(t, sea + height(dive) - trackY)
        },
        1.138
      )
    })
  }
  reefSplash(9.473, 5.307, t + 1.137, 2.583, 1.79, sea)
  breachWash(9.252, -2.115, t + 0.37, 2.568, 1.554, sea)
  reefSplash(9.542, -2.047, t + 0.378, 3.34, 3.07, sea)
}
export function boreMouth(t) {
  const { bore } = courseAt(D),
    start = M[11]
  // A small school climbs the rock wall into the light. Cool silver,
  // entirely outside the brighter collision silhouettes.
  const glow = step(-83, -56, start) * step(-18, -31, start)
  if (glow)
    for (let j = 0; j < 23 + 24 * geomDetail; j++) {
      const a = j % 2 ? 1 : -1,
        f = j * 2.398
      const phase = time * 4.374 + f,
        z = 29.14 + 3.221 * sin(f) - t * 2.419
      const x = a * (4.686 + 0.415 * cos(f * 3) + 0.183 * sin(phase * 0.43))
      const y = -1.618 + 0.427 * sin(phase * 0.223) + 0.315 * sin(phase * 0.563)
      at(
        x,
        y,
        z,
        0.177 * cos(f),
        -0.147 * sin(phase * 0.427),
        0.309 * sin(f + time),
        () => {
          reefFish(phase, j % 4 ? 0x8ab9bc : 0xc4dad1)
        },
        glow * (0.439 + 0.092 * cos(f * 2))
      )
    }
  // A travelling pod rides the first standing wave under the sandstone
  // sill. Keep both fins outboard of the survey floats and collectible line.
  for (let i = 0; i < 3; i++) {
    const sign = i === 1 ? -1 : 1
    const lead = [10.1, 18.36, 31.72][i],
      when = [-0.14, 0.094, 0.267][i]
    const scale = i === 2 ? 0.866 : i === 0 ? 1.367 : 1.21
    const age = t - when,
      x = sign * (5.742 + 0.278 * sin(age * 4.66 + i))
    const z = -lead - age * 6.77,
      ahead = -start - z
    if (ahead < -5.6 || ahead > 51 || abs(age) > 1.71) continue
    const up = 1.917 + 0.162 * i - 4.905 * age * age
    const pitch = -atan2(-9.81 * age * step(-1.4, -0.679, up), 6.771)
    const base = boreLevel(x, D - bore + z)
    const y = base + max(-1.02, up)
    at(
      x,
      y,
      z,
      pitch,
      PI - sign * 0.256 * cos(age * 4.66 + i),
      -0.326 * sign * cos(age * 3.41),
      () => {
        riverDolphin(age * 6.781, step(34, 12, ahead), [0x5791ad, 0x7ba5ae, 0x6a9eaa][i])
      },
      scale
    )
    reefSplash(x, -lead + 3.677, age + 0.744, 1.17, 1.47, 0, true)
    reefSplash(x, -lead - 3.677, age - 0.533, 1.37, 1.291, 0, true)
  }
}

// A whale exhales while the crown breaks the surface. The outlet moves
// with the animal. The drifting spray rises in the vertical direction.
function blowhole(t, seaY) {
  const release = step(-1.59, -1.27, t) * step(-0.64, -1.121, t)
  if (!release) return
  const pos = pointInFrame(M, [-1.29, 1.37, 0]),
    level = pos[1] - seaY
  if (level < 0) return
  const alpha = occlusion,
    group = layer,
    frame = M
  M = identity
  layer = 2
  for (let j = 0; j < 17; j++) {
    const r = mod(time * 1.81 + 0.367 * j, 1),
      f = 1 - (1 - r) ** 2
    const plume = release * step(0, 0.53, level) * (1 - r)
    const x = pos[0] + f * (0.52 * sin(j) + 0.34),
      y = pos[1] + f * 2.84,
      z = pos[2] + 0.47 * f * cos(j * 1.79)
    const w = 0.147 + 1.23 * f
    occlusion = 1 - (1 - alpha) * 0.44 * plume
    draw(softPuff, x, y, z, w, 1.17 * w + 0.45, w, 0xb8dee8, 8.32)
  }
  M = frame
  layer = group
  occlusion = alpha
}

// The existing scooter trace records the true position of each nozzle
// after turning, jumping and trim. When a trace touches air, the two
// fans separate from the impeller instead of sticking to the rider.
export function surfaceFan(a, s, x, y, age, level, weight) {
  const surface = level + waveY(x, s, time)
  const depth = surface - y
  const w = weight * step(-0.41, 0.04, depth) * step(0.98, 0.154, depth) * step(0.61, 0.077, skyState.submerged)
  if (w < 0.004) return
  const group = layer,
    alpha = occlusion
  const phase = TAU * reefSeed(37 * Math.round(s * 10) + a * 11)
  const arc = age * (6.842 - 11.36 * age)
  const xx = x + a * (0.15 + age * (6.7 + 0.86 * sin(phase)))
  const yy = surface - trackY + 0.076
  const r = 0.132 + 0.419 * arc
  layer = 3
  occlusion = 1 - 0.742 * w
  draw(softPuff, xx, yy + 0.37 * arc, D - s, r * 1.37, r * 1.886, r * 2.034, 0xc1edee, 8.32)
  for (let j = 0; j < 3; j++) {
    const root = sin(phase + j * 4.31),
      size = 0.038 + 0.018 * cos(2.76 * phase + j)
    occlusion = 1 - 0.88 * w
    draw(
      gem,
      xx + a * (0.186 * root + 0.61 * arc),
      yy + arc * (1.01 + 0.94 * cos(phase * 3.09 + j)),
      D - s + 0.163 * cos(phase + j),
      size,
      size * (1.33 + 0.61 * root),
      size,
      0xb6f4f1,
      1.805
    )
  }
  layer = group
  occlusion = alpha
}
