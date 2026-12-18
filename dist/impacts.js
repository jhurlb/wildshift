'use strict'
import { clamp, cos, max, sin, transform } from './render.js'
import { tilt } from './route.js'
import { coastFall } from './coastFalls.js'
import { frontierFall } from './frontierFalls.js'
export const fallDuration = 1.55

// The contact frame follows the pitch of the track. Undo its origin
// before drawing so the rig can use its ordinary foot and hand solves.
export function fallFrame(p, x, y, z, rx, ry, rz, draw, pivotY = 0) {
  const saved = M,
    a = tilt(D)
  M = transform(p.x, 0, 0, a, 0, 0)
  M = transform(x, y + pivotY, z, rx, ry, rz)
  M = transform(0, -pivotY, 0)
  M = transform(0, 0, 0, -a, 0, 0)
  M = transform(-p.x, 0, 0)
  draw()
  M = saved
}
// Use the resting point of the board, wheel or body. A displaced
// shadow makes a grounded object look as though it is still airborne.
export const tumbleContact = { x: 0, y: 0, z: 0, weight: 0 }
export function fallContact(q, x, z, lift = 0) {
  const r = tilt(D),
    f = tumbleContact
  f.x = q.x + x
  f.y = -z * sin(r)
  f.z = z * cos(r)
  f.weight = 1 - clamp(q.jump + 0.69 * max(0, lift))
}
export function wipeout(p, pose) {
  fallContact(p, 0, 0, 2)
  const side = p.x > 0.6 ? -1 : p.x < -0.6 ? 1 : p.lead || 1
  const react = pose.wild ? frontierFall : coastFall
  react(p, pose, p.fall, side)
}

// One contact sequence per ride, keyed by Coast ID or 10 + Frontier index.
// The timing of each contact is a fraction of its animation.
export function fallSample(name, rate, duration) {
  const scene = +name.slice(4),
    out = new Float32Array(Math.round(rate * duration))
  const { imul, cos, sin, exp, sqrt, PI, min, max, abs } = Math
  const n = out.length,
    k = (2 * PI) / rate
  let seed = (imul(scene + 117, 157187) + 283) | 0
  function rand() {
    seed = (imul(seed, 1664525) + 1013904223) | 0
    return seed / 2147483648
  }
  // A moving band of friction noise. The last two arguments control the
  // position of the loudest point and the irregularity of the contact.
  function rub(u, d, lo, hi, level, peak = 0.025, grain = 0.23) {
    const first = (n * u) | 0,
      len = (rate * d) | 0,
      end = min(n - first, len),
      attack = max(12, len * peak)
    let b = 0,
      a = 0,
      p = 0,
      v = 0,
      g = 1,
      dg = 0
    for (let i = 0; i < end; i++) {
      const x = i / len
      if (!(i & 63)) {
        const f = k * (lo + (hi - lo) * x),
          q = sin(f) * 0.66
        b = q / (1 + q)
        a = (2 * cos(f)) / (1 + q)
        dg = (1 + grain * rand() - g) / 64
      }
      const white = rand(),
        y = b * white + p
      p = a * y + v
      v = (2 * b - 1) * y - b * white
      g += dg
      const e = i < attack ? i / attack : (len - i) / (len - attack)
      out[first + i] += y * level * g * e * e
    }
  }
  // Three contact modes. A short, rough onset gives way to a wider
  // body resonance. Higher modes die out first.
  function hit(u, d, hz, level, r = 2.37) {
    const first = (n * u) | 0,
      end = min(n - first, (rate * d) | 0),
      f = k * hz * (1 + 0.04 * rand())
    const c = exp(-9 / (rate * d)),
      b = c * c
    const s = 2 * cos(f) * c,
      t = 2 * cos(f * r) * b,
      h = b * b
    const z = 2 * cos(f * 1.36) * c
    let x = 0,
      y = -sin(f),
      v = 0,
      w = -sin(f * r),
      m = 0,
      l = -sin(f * 1.36)
    for (let i = 0; i < end; i++) {
      const low = x * s - b * y,
        high = v * t - w * h,
        mid = m * z - b * l
      y = x
      x = low
      w = v
      v = high
      l = m
      m = mid
      out[first + i] += (low + 0.41 * high - 0.43 * mid) * level * 0.85 * min(1, i * 0.062)
    }
    rub(u, min(0.163, d * 0.82), min(2463, hz * 2.6), hz * 0.78, level * 1.1, 0.079, 0.54)
    rub(u, min(0.069, d * 0.48), min(5927, hz * 9), min(3572, hz * 3), level * 0.8, 0.068, 0.47)
  }
  function ticks(u, v, num, hz, level, d = 0.049) {
    for (let j = 0; j < num; j++) {
      const x = (j + 0.25 * rand() + 0.25) / num
      hit(
        u + (v - u) * x,
        d * (1 + 0.28 * rand()),
        hz * (1 + 0.31 * rand()),
        level * (1 - 0.49 * x) * (1 + 0.43 * rand())
      )
    }
  }
  // A cavity in water rings higher as it contracts.
  function drops(u, v, num, hz, level) {
    for (let j = 0; j < num; j++) {
      const x = (j + 0.5 + 0.47 * rand()) / num,
        start = (n * (u + x * (v - u))) | 0
      const f = k * hz * (1 + 0.64 * rand()),
        d = 0.084 + 0.04 * rand(),
        end = min(n - start, (rate * d) | 0)
      let a = level * (0.84 - 0.36 * x + 0.29 * rand()),
        p = 0,
        pull = 0.29
      const decay = exp(-6 / (d * rate))
      for (let i = 0; i < end; i++) {
        p += f * (1 - pull)
        pull *= 0.9966
        out[start + i] += a * sin(p) * min(1, i * 0.029)
        a *= decay
      }
    }
  }
  function wash(u, d, level, bright = 1) {
    rub(u, d * 0.73, 495, 108, level * 1.76, 0.074, 0.67)
    rub(u + 0.014, d * 0.7, 932, 2260, level * 0.63, 0.19, 0.51)
    rub(u + 0.034, d, 2980, 5470, level * bright * 0.49, 0.27, 0.39)
    rub(u + 0.023, d * 0.67, 1727, 688, level * 0.84, 0.24, 0.89)
    drops(u + 0.042, u + d * 0.57, 17, 1586, level * 0.196)
  }
  // One noisy exciter can become an engine, a vocal fold or tyre
  // chatter. Its modulation stays independent of the pitch envelope.
  function call(u, d, lo, hi, peak, level, kind) {
    const start = (n * u) | 0,
      len = (rate * d) | 0,
      end = min(n - start, len)
    const motor = kind === 'motor',
      skid = kind === 'tyre',
      frog = kind === 'frog'
    const duck = kind === 'duck',
      gull = kind === 'gull'
    const beat = motor ? 12 : frog ? 31 : duck ? 42 : skid ? 16 : 23
    const focus = gull ? 2.071 : duck ? 3.33 : frog ? 5.35 : motor ? 3.87 : skid ? 1.049 : 4.42
    const jitter = motor ? 0.19 : skid ? 0.57 : duck ? 0.33 : frog ? 0.11 : gull ? 0.133 : 0.24
    const pitch = 1 + 0.038 * rand(),
      gate = motor ? 0.85 : skid ? 0.72 : frog ? 0.56 : 0.78
    let p = 0,
      breath = 0,
      shake = 0,
      wind = 0
    for (let i = 0; i < end; i++) {
      const x = i / len,
        z = 2 * x - 1,
        arc = 1 - z * z
      wind += 0.12 * (rand() - wind)
      breath += 0.024 * (wind - breath)
      const hz = lo + x * (hi - lo) + peak * arc
      shake += k * beat * (1 + breath)
      p += k * hz * pitch * (1 + breath * jitter + 0.013 * sin(shake))
      const e = min(1, i / (rate * 0.019), 3.6 * (1 - x)) * (gate + (1 - gate) * sin(shake)) * level
      const phase = p + wind * (skid ? 1.25 : motor ? 0.07 : frog ? 0.87 : 0.56)
      const v = sin(phase) + 0.55 * sin(phase * 2) + 0.31 * sin(phase * 3)
      const nasal = sin(phase * focus) + 0.39 * sin(phase * (focus + 1))
      const grit = motor ? sin(phase * 6.027) * 0.19 + sin(phase * 9.014) * 0.17 + wind : 0.36 * wind
      out[start + i] += e * (v * (motor ? 0.54 : 0.43) + nasal * (skid ? 0.3 : motor ? 0.36 : 0.61) + grit)
    }
  }
  function tyres(u, d, hz, level) {
    rub(u, d, hz * 1.7, hz * 0.59, level, 0.19, 0.68)
    rub(u, d * 0.73, 3094, 1203, level * 0.47, 0.14, 0.62)
    rub(u, d * 0.81, 287, 125, level * 1.27, 0.31, 0.43)
    call(u, d, hz, hz * 0.8, hz * 0.119, level * 0.347, 'tyre')
  }
  function motor(u, d, hz, level) {
    rub(u, d, 299, 94, level * 1.19, 0.071, 0.67)
    rub(u, d * 0.76, 1247, 278, level * 0.59, 0.21, 0.67)
    call(u, d, hz, hz * 0.47, hz * 0.134, level, 'motor')
  }
  function gull(u, level) {
    call(u, 0.241, 678, 513, 535, level, 'gull')
    call(u + 0.163, 0.129, 717, 545, 283, level * 0.69, 'gull')
  }
  function wings(u, count) {
    for (let j = 0; j < count; j++) {
      const t = u + 0.081 * j
      rub(t, 0.132, 578, 122, 1.04 - 0.077 * j, 0.33, 0.42)
      rub(t + 0.021, 0.088, 1820, 3420, 0.28 - 0.017 * j, 0.12, 0.38)
    }
  }
  function snow(u, d, level) {
    rub(u, d, 767, 169, level, 0.18, 0.71)
    rub(u, d * 1.34, 4230, 896, level * 0.53, 0.28, 0.62)
    ticks(u, u + d * 0.42, 12, 633, level * 0.14, 0.025)
  }
  switch (scene) {
    case 0: // The loose suitcase hits first. The loaded cart pivots on its casters.
      rub(0, 0.21, 1878, 548, 0.57)
      hit(0.012, 0.15, 109, 0.49)
      hit(0.104, 0.268, 227, 0.55)
      hit(0.111, 0.238, 810, 0.246, 2.83)
      hit(0.118, 0.287, 1363, 0.167)
      hit(0.131, 0.178, 1661, 0.134)
      call(0.352, 0.312, 1232, 727, 153, 0.114, 'tyre')
      rub(0.114, 0.966, 360, 173, 0.69, 0.11, 0.43)
      rub(0.124, 0.933, 1779, 512, 0.313, 0.246, 0.89)
      for (let j = 0; j < 13; j++) {
        const t = 0.111 + 0.024 * j + 0.00208 * j * j + 0.006 * rand()
        hit(t, 0.073, 297 + 93 * rand(), 0.139)
        hit(t + 0.011 + 0.005 * rand(), 0.049, 843 + 207 * rand(), 0.127)
      }
      hit(0.503, 0.184, 157, 0.44)
      hit(0.546, 0.359, 87, 0.88)
      rub(0.536, 0.322, 1109, 283, 0.69, 0.11)
      hit(0.566, 0.146, 425, 0.276)
      rub(0.693, 0.317, 2780, 902, 0.275, 0.27, 0.61)
      hit(0.714, 0.119, 164, 0.29)
      hit(0.793, 0.111, 236, 0.134)
      break
    case 1: // A roll of suit fabric. Each downstroke approaches the backpack.
      rub(0, 0.841, 933, 215, 0.73, 0.39)
      rub(0.024, 0.587, 2490, 1121, 0.268, 0.461)
      for (let j = 0; j < 4; j++) {
        const t = 0.296 + (j * 2 * PI) / 47,
          level = [0.656, 0.84, 1, 0.349][j]
        rub(t, 0.148, 658, 176, level, 0.32, 0.52)
        rub(t + 0.018, 0.09, 1620, 3172, 0.32 * level, 0.18)
      }
      hit(0.682, 0.186, 157, 0.538)
      hit(0.703, 0.123, 243, 0.288)
      gull(0.728, 0.336)
      break
    case 2: // A rolling snowball packs down and springs upright on its board.
      snow(0, 0.467, 0.932)
      hit(0.17, 0.353, 87, 0.67)
      snow(0.257, 0.284, 0.68)
      hit(0.419, 0.229, 107, 0.481)
      snow(0.536, 0.448, 0.744)
      rub(0.351, 0.439, 374, 144, 0.58, 0.32, 0.93)
      rub(0.57, 0.387, 628, 2106, 0.617, 0.42)
      hit(0.864, 0.176, 209, 0.471)
      drops(0.862, 0.874, 1, 643, 0.266)
      snow(0.888, 0.142, 0.274)
      break
    case 3: // Pump cuts, water lifts the hull, then the stern lands twice.
      motor(0, 0.312, 127, 0.56)
      hit(0.011, 0.25, 77, 0.585)
      wash(0.018, 0.71, 0.707)
      rub(0.019, 0.739, 152, 841, 0.894, 0.529, 0.53)
      rub(0.171, 0.45, 142, 424, 0.693, 0.462, 0.91)
      rub(0.332, 0.362, 2130, 373, 0.51, 0.487, 0.59)
      hit(0.572, 0.256, 86, 0.731)
      wash(0.554, 0.512, 0.977, 1.15)
      hit(0.873, 0.149, 122, 0.351)
      drops(0.781, 0.963, 17, 1923, 0.163)
      break
    case 4: // Maple tail, two soles, a parting tap and the trucks skittering away.
      hit(0.005, 0.17, 185, 0.644)
      hit(0.021, 0.079, 551, 0.33)
      rub(0.024, 0.421, 1067, 306, 0.663, 0.27, 0.58)
      ticks(0.032, 0.251, 14, 412, 0.249, 0.031)
      rub(0.04, 0.418, 1103, 409, 0.441, 0.23, 0.879)
      hit(0.193, 0.108, 342, 0.36)
      rub(0.233, 0.271, 544, 2135, 0.369, 0.526)
      hit(0.367, 0.16, 105, 0.41)
      hit(0.382, 0.136, 139, 0.317)
      hit(0.41, 0.201, 168, 0.698)
      hit(0.422, 0.091, 493, 0.369)
      rub(0.479, 0.39, 1343, 322, 0.419, 0.29)
      hit(0.741, 0.174, 245, 0.53)
      hit(0.759, 0.097, 504, 0.259)
      ticks(0.748, 0.994, 9, 419, 0.196, 0.039)
      hit(0.918, 0.117, 349, 0.37)
      break
    case 5: // The pufferfish takes a deep breath, swells and lets tiny bubbles out.
      motor(0.002, 0.419, 103, 0.4)
      rub(0.049, 0.87, 268, 96, 1.38, 0.24, 0.52)
      drops(0.094, 0.498, 33, 793, 0.37)
      drops(0.19, 0.72, 26, 1432, 0.193)
      rub(0.439, 0.317, 221, 517, 0.879, 0.75, 0.51)
      call(0.467, 0.242, 93, 243, 22, 0.139, 'frog')
      drops(0.496, 0.617, 6, 373, 0.32)
      hit(0.639, 0.211, 157, 0.557, 1.771)
      drops(0.639, 0.649, 1, 354, 0.58)
      rub(0.752, 0.251, 432, 131, 0.639, 0.31)
      drops(0.73, 0.963, 7, 584, 0.423)
      break
    case 6: // The rear axle loads up, breaks away and catches again.
      call(0, 1.317, 153, 93, 50, 0.429, 'motor')
      rub(0.049, 0.956, 261, 74, 0.529, 0.13)
      tyres(0.044, 0.528, 665, 0.81)
      tyres(0.31, 0.69, 549, 0.639)
      tyres(0.671, 0.283, 803, 0.43)
      rub(0.709, 0.409, 1630, 228, 0.53, 0.19, 0.47)
      hit(0.851, 0.181, 97, 0.493)
      motor(0.848, 0.195, 94, 0.216)
      rub(0.786, 0.317, 3544, 936, 0.371, 0.14, 0.63)
      break
    case 7: // Cone spins, skater sits, hollow rubber settles on the helmet.
      tyres(0, 0.263, 876, 0.49)
      rub(0.055, 0.437, 1096, 359, 0.491, 0.28, 0.54)
      ticks(0.009, 0.216, 11, 785, 0.146)
      hit(0.134, 0.177, 191, 0.421, 1.61)
      rub(0.211, 0.586, 356, 1529, 0.454, 0.55)
      hit(0.539, 0.287, 101, 0.634, 2.429)
      rub(0.514, 0.263, 1643, 319, 0.458, 0.263)
      hit(0.731, 0.241, 141, 0.68, 1.63)
      hit(0.817, 0.107, 231, 0.226, 1.66)
      call(0.837, 0.166, 433, 277, 66, 0.114, 'tyre')
      break
    case 8: // Chassis rebound, landing in sand, fiddler crab and two claw snaps.
      motor(0, 0.632, 107, 0.56)
      rub(0.052, 0.561, 1797, 377, 0.745, 0.32, 0.61)
      rub(0.108, 0.464, 4578, 1710, 0.42, 0.35, 0.64)
      ticks(0.099, 0.394, 26, 798, 0.118, 0.033)
      hit(0.438, 0.23, 104, 0.527)
      hit(0.536, 0.316, 82, 0.756)
      rub(0.499, 0.342, 1027, 210, 0.719, 0.152, 0.69)
      ticks(0.513, 0.731, 13, 773, 0.096, 0.026)
      for (let j = 0; j < 8; j++) {
        const t = 0.544 + 0.044 * j + 0.006 * rand()
        hit(t, 0.044, 762, 0.159)
        hit(t + 0.013, 0.041, 542, 0.113)
      }
      hit(0.774, 0.083, 1031, 0.396)
      hit(0.781, 0.075, 677, 0.243)
      hit(0.944, 0.062, 1241, 0.346)
      hit(0.949, 0.071, 847, 0.231)
      break
    case 9: // The breaker closes over the rider. The board lands on the shoulder.
      rub(0, 0.473, 1569, 412, 0.647, 0.287, 0.476)
      hit(0.131, 0.168, 231, 0.471, 1.72)
      wash(0.185, 0.717, 0.837)
      rub(0.188, 0.747, 217, 84, 0.734, 0.41, 0.58)
      hit(0.427, 0.256, 91, 0.703)
      rub(0.34, 0.686, 387, 78, 1.04, 0.45, 0.57)
      drops(0.347, 0.668, 13, 575, 0.211)
      hit(0.73, 0.226, 185, 0.576)
      wash(0.695, 0.399, 0.578)
      drops(0.828, 0.955, 13, 1531, 0.184)
      hit(0.932, 0.092, 214, 0.28)
      break
    case 10: // BMX front tyre catches, carton flaps part and buckle.
      tyres(0.013, 0.284, 421, 0.46)
      hit(0.054, 0.146, 111, 0.51)
      ticks(0.071, 0.313, 9, 896, 0.17)
      for (let j = 0; j < 2; j++) {
        const u = 0.151 + 0.112 * j
        rub(u, 0.232, 1810, 434, 0.57, 0.18, 0.67)
        hit(u + 0.031, 0.117, 287, 0.31)
      }
      hit(0.535, 0.237, 353, 0.39)
      ticks(0.546, 0.709, 8, 1195, 0.13)
      hit(0.665, 0.36, 83, 0.76)
      rub(0.64, 0.346, 2117, 301, 0.73, 0.17, 0.71)
      ticks(0.684, 0.863, 11, 558, 0.18, 0.04)
      break
    case 11: // Road brake, front-wheel judder, a gull on the bars.
      tyres(0.008, 0.762, 887, 0.59)
      ticks(0.049, 0.397, 11, 1530, 0.102, 0.021)
      wings(0.157, 6)
      hit(0.431, 0.15, 109, 0.39)
      hit(0.497, 0.119, 167, 0.27)
      hit(0.713, 0.114, 331, 0.26)
      hit(0.789, 0.115, 433, 0.173)
      gull(0.724, 0.392)
      break
    case 12: // Airboat fan packs with reeds, marsh frog objects.
      motor(0, 0.987, 96, 0.383)
      wash(0.024, 0.39, 0.551)
      rub(0.176, 0.337, 3417, 794, 0.586, 0.33, 0.67)
      ticks(0.217, 0.445, 16, 556, 0.239, 0.023)
      hit(0.592, 0.218, 119, 0.41)
      call(0.656, 0.244, 117, 93, 32, 0.439, 'frog')
      call(0.842, 0.19, 122, 88, 25, 0.354, 'frog')
      drops(0.863, 0.938, 3, 805, 0.26)
      break
    case 13: // Kayak roll. Spray darkens underwater, each trout lands separately.
      hit(0.014, 0.166, 187, 0.49)
      wash(0.089, 0.449, 0.61)
      rub(0.209, 0.623, 261, 83, 1.16, 0.383, 0.54)
      drops(0.198, 0.513, 12, 571, 0.294)
      wash(0.514, 0.419, 0.563)
      for (const u of [0.648, 0.779, 0.91]) {
        hit(u, 0.102, 226, 0.314)
        rub(u, 0.073, 3124, 899, 0.414)
        drops(u, u + 0.063, 4, 926, 0.21)
      }
      hit(0.94, 0.089, 157, 0.54)
      rub(0.918, 0.11, 1865, 572, 0.47, 0.31)
      break
    case 14: // Raft slaps down in front of a family of ducks.
      wash(0, 0.474, 0.596)
      hit(0.053, 0.256, 89, 0.53, 1.78)
      rub(0.174, 0.44, 994, 207, 0.526, 0.47)
      wash(0.49, 0.36, 0.69)
      hit(0.536, 0.221, 107, 0.57, 1.7)
      hit(0.602, 0.117, 154, 0.32)
      for (let j = 0; j < 4; j++) {
        const t = 0.594 + 0.096 * j
        call(t, 0.147, 269 + j * 42, 187 + j * 37, 69, 0.349 - j * 0.028, 'duck')
        drops(0.782 + j * 0.055, 0.814 + j * 0.055, 3, 1023, 0.176)
      }
      break
    case 15: // Land yacht heels, sheets creak, the leeward wheels rebound.
      rub(0.001, 0.925, 122, 525, 0.84, 0.34, 0.47)
      rub(0.035, 0.436, 1443, 428, 0.572, 0.28, 0.67)
      hit(0.081, 0.247, 132, 0.419)
      call(0.158, 0.471, 229, 178, 142, 0.177, 'tyre')
      rub(0.324, 0.483, 3437, 846, 0.51, 0.28, 0.74)
      ticks(0.347, 0.539, 11, 1084, 0.129, 0.037)
      hit(0.552, 0.24, 124, 0.796)
      hit(0.639, 0.168, 157, 0.421)
      hit(0.716, 0.109, 171, 0.281)
      rub(0.619, 0.48, 384, 1082, 0.416, 0.25, 0.6)
      break
    case 16: // Motocross, a hot steam vent, then jets of grit off the shocks.
      motor(0, 0.612, 146, 0.424)
      rub(0.023, 0.728, 278, 2428, 0.87, 0.34, 0.251)
      rub(0.125, 0.56, 5880, 2803, 0.46, 0.31, 0.37)
      ticks(0.33, 0.593, 11, 705, 0.183)
      hit(0.544, 0.343, 73, 0.763)
      rub(0.538, 0.279, 1749, 379, 0.63, 0.095, 0.59)
      hit(0.611, 0.184, 187, 0.312)
      motor(0.686, 0.443, 74, 0.317)
      break
    case 17: // Harness releases. Lines draw tight, reserve silk snaps and flutters.
      rub(0.005, 0.831, 331, 992, 0.746, 0.243, 0.42)
      hit(0.082, 0.087, 769, 0.274, 2.79)
      rub(0.098, 0.348, 2867, 611, 0.447, 0.17, 0.47)
      ticks(0.121, 0.29, 6, 912, 0.117, 0.045)
      rub(0.168, 0.413, 1386, 171, 0.659, 0.63, 0.69)
      hit(0.346, 0.341, 86, 0.769)
      hit(0.372, 0.186, 237, 0.339)
      rub(0.351, 0.637, 2047, 458, 0.52, 0.13, 0.69)
      for (let j = 0; j < 5; j++) rub(0.47 + j * 0.098, 0.227, 548, 168, 0.55 - j * 0.056, 0.267, 0.78)
      break
    case 18: // MTB, freehub ticks and two layers of undergrowth.
      rub(0.004, 0.47, 611, 217, 0.67, 0.17, 0.6)
      hit(0.06, 0.161, 134, 0.69)
      ticks(0.009, 0.351, 18, 1354, 0.161, 0.033)
      rub(0.222, 0.503, 2447, 486, 0.62, 0.14, 0.8)
      hit(0.427, 0.241, 397, 0.346, 1.619)
      ticks(0.42, 0.62, 9, 498, 0.174)
      hit(0.603, 0.329, 89, 0.696)
      for (let j = 0; j < 5; j++) rub(0.557 + j * 0.068, 0.232, 3677, 1212, 0.47 - j * 0.06, 0.271, 0.92)
      break
    case 19: // Snowmobile leaves a stack of snowballs.
      motor(0, 0.559, 141, 0.42)
      snow(0.103, 0.387, 0.855)
      hit(0.413, 0.301, 77, 0.711)
      for (let j = 0; j < 3; j++) {
        const t = [0.432, 0.57, 0.749][j]
        snow(t, 0.17, 0.544 - j * 0.067)
        hit(t, 0.186, 134 + j * 36, 0.463 - j * 0.048)
      }
      hit(0.77, 0.139, 337, 0.29)
      rub(0.832, 0.18, 2253, 769, 0.269, 0.341)
      break
    case 20: // Steel on ice, the hole opens, a seal applauds the landing.
      for (let j = 0; j < 3; j++) {
        const t = 0.023 + j * 0.213
        rub(t, 0.334, 3984, 873, 0.54 - j * 0.052, 0.35, 0.39)
        call(t, 0.321, 1479, 1069, 147, 0.096, 'tyre')
      }
      wash(0.321, 0.44, 0.39)
      ticks(0.55, 0.691, 12, 1874, 0.128, 0.041)
      hit(0.683, 0.292, 88, 0.641)
      call(0.72, 0.253, 203, 121, 88, 0.414, 'seal')
      for (const t of [0.757, 0.899]) {
        hit(t, 0.099, 321, 0.283)
        rub(t, 0.084, 3029, 1567, 0.414)
      }
      break
    case 21: // Longboard, umbrella ribs extend and the rider lands in a puddle.
      hit(0.008, 0.176, 185, 0.497)
      ticks(0.013, 0.201, 9, 739, 0.148)
      rub(0.054, 0.414, 307, 1087, 0.439, 0.51)
      for (let j = 0; j < 4; j++) hit(0.19 + j * 0.068, 0.078, 832 + 129 * j, 0.197)
      wash(0.424, 0.341, 0.456)
      hit(0.443, 0.172, 218, 0.421)
      rub(0.308, 0.558, 1728, 316, 0.487, 0.67, 0.64)
      wash(0.576, 0.512, 0.673)
      hit(0.664, 0.277, 96, 0.769)
      hit(0.698, 0.119, 351, 0.287)
      ticks(0.716, 0.984, 17, 1294, 0.117, 0.036)
      break
  }
  // First reflections provide a sense of space without an echo tail.
  const interior = scene === 0 || scene === 7
  const mix = interior ? 0.182 : scene === 5 ? 0.157 : 0.097
  const early = interior ? 279 : 419,
    late = interior ? 663 : 1032
  // Sand, compacted snow and the waterline damp the sharpest contacts.
  const tone = [0.581, 0.631, 0.523, 0.577, 0.579, 0.559, 0.628, 0.582, 0.561, 0.547][scene] || 0.687
  let dc = 0,
    top = 0.001,
    power = 0,
    air = 0
  for (let i = 0; i < n; i++) {
    let x = out[i]
    if (i >= early) x += out[i - early] * mix
    if (i >= late) x -= out[i - late] * mix * 0.68
    air += tone * (x - air)
    const a = air / sqrt(1 + air * air)
    dc += 0.008 * (a - dc)
    const y = (a - dc) * min(1, i / 31, (n - 1 - i) / 471)
    out[i] = y
    top = max(top, abs(y))
    power += y * y
  }
  const scale = min(0.61 / top, 0.089 * sqrt(n / power))
  for (let i = 0; i < n; i++) out[i] *= scale
  return out
}
