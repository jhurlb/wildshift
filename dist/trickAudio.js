'use strict'
import { PI, TAU, clamp, cos, floor, sin, step } from './render.js'
import { runner } from './rider.js'
import { trickClock, trickPhase } from './air.js'
import { crankAngle } from './travel.js'
// Short contact recordings, made once alongside the score and fall
// library. Durations include the decay of the resonating material.
export const trickClips = {
  tread: 0.158,
  grip: 0.134,
  ply: 0.129,
  deck: 0.169,
  wheels: 0.217,
  hub: 0.278,
  strut: 0.313,
  tyre: 0.194,
  dirt: 0.249,
  blade: 0.291,
  edge: 0.243,
  powder: 0.427,
  hull: 0.224,
  foam: 0.462,
  paddle: 0.332,
  cloth: 0.189,
  sail: 0.368,
  air: 1.417,
  wash: 1.563,
  eddy: 0.361,
  aura: 0.216,
  brake: 0.411,
  metal: 0.273,
  ice: 0.319,
  rock: 0.328,
  wood: 0.301,
  produce: 0.336,
  wing: 0.308,
  carriage: 0.782,
  buck: 0.431,
  scatter: 0.259,
  rigging: 0.192,
  shriek: 0.837,
  holler: 0.747,
  whoop: 0.776,
  bawl: 0.72,
  yelp: 0.338,
  skid: 0.548,
  buffet: 0.443,
  plunge: 0.506,
  arc: 0.216,
  cable: 0.463,
  sear: 0.397,
  shards: 0.376,
  pock: 0.181,
  clatter: 0.31
}
// This whole function also runs inside the sample worker.
export function trickSample(name, rate, duration) {
  const { PI, sin, cos, exp, min, max, abs, sqrt } = Math,
    TAU = PI * 2
  const n = Math.round(rate * duration),
    data = new Float32Array(n)
  const ramp = (l, h, x) => {
    const v = min(1, max(0, (x - l) / (h - l)))
    return v * v * (3 - 2 * v)
  }
  let seed = 435197 + n
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return seed / 2147483648
  }
  let bass = 0,
    low = 0,
    band = 0,
    high = 0,
    prev = 0
  // A clipped intake and two different vowel shapes. Drive the moving
  // vocal resonances with a glottal pulse, breath and unstable closure.
  function rider(bright, hoarse) {
    const brief = name === 'yelp',
      tract = bright ? (hoarse ? 0.98 : 1.09) : brief ? 1.04 : hoarse ? 1.055 : 0.954
    const bands = [153, 197, 277, 364].map((w, i) => {
      const r = exp((-PI * w) / rate)
      return { r, a: 0, b: 0, k: 0, level: (1 - r) * [0.78, 0.84, 1.06, 0.67][i] }
    })
    let phase = 0,
      flutter = 0,
      drift = 0,
      cycle = 1,
      strength = 1,
      seal = 0.16,
      z1 = 0,
      z2 = 0
    for (let i = 0; i < n; i++) {
      const t = i / rate,
        u = t / duration,
        q = random()
      flutter += 0.097 * (q - flutter)
      drift += 0.006 * (q - drift)
      const lift = ramp(0.016, bright ? 0.168 : 0.21, u),
        close = ramp(0.55, 1, u)
      const split = exp(-((u - (hoarse ? 0.612 : bright ? 0.398 : 0.54)) ** 2) / 0.0013)
      const jaw = ramp(0, 0.165, u) * (1 - 0.43 * close) - 0.21 * split
      const pitch = hoarse
        ? (bright
            ? 239 + 165 * ramp(0.019, 0.323, u) - 84 * close + 41 * sin(17 * u)
            : 206 + 166 * lift - 116 * ramp(0.269, 0.817, u) + 36 * sin(21 * u)) -
          46 * split
        : bright
          ? 298 + 224 * lift - 79 * split - 132 * close - 38 * ramp(0.22, 0.44, u)
          : brief
            ? 185 + 179 * lift - 133 * ramp(0.22, 0.957, u)
            : 151 + 169 * lift - 47 * split - 108 * close + 22 * sin(13 * u)
      phase += (pitch * cycle * (1 + 0.018 * sin(39 * t + 1.27 * sin(27 * t)) + 0.177 * drift)) / rate
      if (phase >= 1) {
        phase--
        cycle = 1 + (0.037 + 0.089 * split) * random()
        strength = 0.84 + 0.24 * random()
        seal = 0.124 + 0.047 * random()
      }
      // The glottis shuts faster than it opens. A brief register break
      // lets rough aspiration through the tongue and mouth.
      const open = (hoarse ? 0.444 : 0.386) + 0.04 * drift - 0.066 * jaw
      const pulse =
        phase < open
          ? sin((PI * phase) / open)
          : phase < open + seal
            ? (-open / seal) * sin((PI * (phase - open)) / seal)
            : 0
      const air = ramp(0, 0.026, u) * (1 - ramp(0.032, 0.118, u))
      const gate = ramp(0.028, 0.104, u) * (1 - 0.42 * split) * (0.86 + 0.091 * sin(65 * t) + 0.23 * flutter)
      const x =
        gate * (strength * pulse + q * ((hoarse ? 0.673 : 0.514) + 0.577 * split + 0.21 * close)) + air * q * 0.81
      if (!(i & 7)) {
        const shape = [
          476 + 399 * jaw,
          bright !== hoarse ? 1910 - 443 * jaw : 757 + 397 * jaw,
          2416 + 339 * jaw,
          3430 + 193 * jaw
        ]
        for (let j = 0; j < 4; j++) bands[j].k = 2 * bands[j].r * cos((TAU * shape[j] * tract) / rate)
      }
      let v = 0
      for (const b of bands) {
        const y = b.k * b.a - b.r * b.r * b.b + b.level * (x - z2)
        b.b = b.a
        b.a = y
        v += y
      }
      z2 = z1
      z1 = x
      const range = (1 - 0.54 * ramp(0.21, 0.83, u)) * ramp(1, 0.62, u)
      data[i] = range * (0.76 * Math.tanh(v * 2.41) + 0.105 * x + 0.079 * air * q)
    }
  }
  if (name === 'shriek' || name === 'holler' || name === 'yelp') rider(name === 'shriek', false)
  else if (name === 'whoop' || name === 'bawl') rider(name === 'whoop', true)
  else
    for (let i = 0; i < n; i++) {
      const t = i / rate,
        q = random(),
        a = TAU * t
      bass += 0.018 * (q - bass)
      low += 0.081 * (q - low)
      band += 0.297 * (q - band)
      high += 0.663 * (q - high)
      const body = low - bass,
        grain = band - low,
        air = high - band
      // Contact force falls with the compression of the surface. The
      // initial pitch bend is the fast part of the spring's return.
      const sink = 1 - exp(-98 * t)
      let y
      switch (name) {
        case 'arc': {
          // A pair of contacts open under load. The current breaks and
          // re-strikes before the field collapses.
          const slit = ramp(0.068, 0.071, t) * ramp(0.113, 0.092, t)
          const field = sin(60 * a + 1.64 * low + 0.76 * sin(911 * t))
          const snap = exp(-132 * t) + 0.81 * exp(-248 * abs(t - 0.076)) + 0.58 * exp(-217 * abs(t - 0.137))
          y =
            snap * (1.33 * grain + air) +
            ramp(0, 0.006, t) *
              ramp(0.188, 0.128, t) *
              (1 - 0.91 * slit) *
              (0.103 * Math.tanh(17 * field) + (0.136 + 0.757 * abs(field)) * (0.824 * grain + 0.69 * air))
          break
        }
        case 'cable': {
          // Turns slap the rim of the drum as the last length pays out.
          const tooth = (0.5 + 0.5 * cos(a * (43 - 36 * t) + 1.38 * sin(33 * t) + 2 * low)) ** 7
          const drag = ramp(0, 0.033, t) * ramp(0.462, 0.17, t)
          y =
            drag *
            ((0.26 + tooth) * (1.39 * body + 0.66 * grain + 0.153 * air) +
              0.103 * sin((172 - 102 * t) * a + 3.46 * low))
          y += 0.39 * (data[i - (29 + Math.floor(59 * t))] || 0)
          break
        }
        case 'sear': {
          const spit = ramp(0, 0.009, t) * ramp(0.39, 0.13, t) * (0.76 + 0.28 * sin(31 * t + 4.87 * bass))
          y =
            spit * (0.182 * body + 0.71 * grain + 0.77 * air) * (0.64 + 1.63 * abs(low)) +
            0.31 * exp(-22 * t) * sin(82 * a + 6 * sink)
          break
        }
        case 'shards':
          y = exp(-35 * t) * (0.55 * air + 1.21 * grain + 0.44 * sin(638 * a + 2.61 * low))
          break
        case 'pock': {
          // Thin plastic gives, then the air in the shell pushes back.
          const shell = sin(224 * a + 6.87 * sink) + 0.44 * sin(381 * a + 9.67 * sink + 1.61 * low)
          y =
            exp(-34 * t) * (0.59 * shell + 0.43 * body) +
            exp(-96 * t) * (0.819 * grain + 0.43 * air + 0.273 * sin(779 * a + 6.42 * sink))
          y -= 0.32 * (data[i - 129] || 0)
          break
        }
        case 'clatter': {
          const tap = exp(-72 * t) + 0.63 * exp(-88 * abs(t - 0.059)) + 0.52 * exp(-67 * abs(t - 0.153))
          y = tap * (0.83 * grain + 0.37 * air + 0.18 * sin(263 * a + 4.1 * low))
          y += 0.43 * (data[i - 59] || 0) - 0.34 * (data[i - 102] || 0)
          break
        }
        case 'buck': {
          // A short pressure front in the underframe, followed by a
          // hollow return. Keep enough upper body for a phone speaker.
          const chamber =
            sin(56 * a + 2.87 * (1 - exp(-41 * t))) + 0.49 * sin(a * 117 + 1.7 * low) + 0.24 * sin(a * 171 + 4.1 * bass)
          const burst = ramp(0, 0.006, t) * exp(-11.42 * t)
          y = burst * (0.71 * chamber + 2.79 * bass + 1.46 * body) + exp(-38 * t) * (0.51 * grain + 0.23 * air)
          y += 0.26 * (data[i - 899] || 0) - 0.16 * (data[i - 1627] || 0)
          break
        }
        case 'scatter': {
          const call = t < 0.129 ? t : t - 0.129,
            k = t < 0.129 ? 1 : 0.78
          const throat = TAU * call * k * (1333 - 1871 * call) + 1.83 * sin(119 * call) + 2.31 * low
          y =
            ramp(0, 0.018, call) *
            ramp(0.117, 0.048, call) *
            (0.31 * sin(throat) + 0.139 * sin(2 * throat) + 0.69 * grain)
          break
        }
        case 'carriage': {
          // Front and rear wheelsets break contact. The shell shudders
          // around the coupling as the displaced air rolls past.
          const truck =
            exp(-34 * t) +
            0.88 * exp(-55 * abs(t - 0.042)) +
            0.68 * exp(-51 * abs(t - 0.099)) +
            0.46 * exp(-62 * abs(t - 0.173))
          const shell = sin(73 * a + 5.72 * sink) + 0.62 * sin(127 * a + 2.61 * low) + 0.31 * sin(246 * a)
          const shunt = 0.31 * sin(412 * a) + 0.22 * sin(765 * a) + 0.19 * sin(1553 * a)
          const rush = ramp(0, 0.117, t) * exp(-3.83 * t)
          y =
            truck * (shunt + 0.77 * body + 0.87 * grain + 0.51 * air) +
            exp(-7.1 * t) * 0.49 * shell +
            rush * (2.34 * bass + 2.08 * body + 0.681 * grain) * (0.78 + 0.23 * cos(a * 17 + 3.2 * low))
          y += 0.32 * (data[i - 711] || 0) - 0.197 * (data[i - 1133] || 0)
          break
        }
        case 'rigging': {
          // Two lashings part, with a splinter of wicker in the return.
          const crack = exp(-136 * t) + 0.84 * ramp(0.035, 0.037, t) * exp(-119 * max(0, t - 0.037))
          const line = exp(-19 * t) * sin(247 * a + 18.2 * (1 - exp(-192 * t)) + 3.18 * body)
          y = crack * (1.64 * grain + 1.5 * air + 0.44 * sin(a * 1456)) + 0.27 * line + 0.24 * (data[i - 257] || 0)
          break
        }
        case 'skid': {
          // A loaded tyre chatters and unloads. Engine races under it.
          const rev = a * 117 - 24.41 * (1 - exp(-17 * t))
          const tyre = sin(a * (774 - 481 * t) + 5.1 * sin(119 * t) + 3.7 * body)
          y =
            ramp(0, 0.024, t) *
            ramp(0.54, 0.122, t) *
            ((0.13 * tyre + 0.48 * grain + 0.319 * air) * (0.63 + 0.39 * cos(2.51 * rev)) +
              0.21 * sin(rev) +
              0.14 * sin(2 * rev + 1.26 * low) +
              0.61 * body)
          break
        }
        case 'buffet': {
          // A rapid pair of wing strokes as a flock scatters.
          const wing = exp(-22 * abs(t - 0.052)) + 0.81 * exp(-21 * abs(t - 0.178)) + 0.44 * exp(-19 * abs(t - 0.309))
          y = wing * (0.97 * body + 0.44 * grain + 0.28 * air) * (0.73 + 0.32 * cos(a * 56 + 2.38 * low))
          break
        }
        case 'plunge': {
          // Displaced water closes over a pocket of trapped air.
          const lip = ramp(0, 0.021, t) * exp(-15 * t)
          y =
            lip * (1.76 * body + 0.72 * grain + 0.35 * sin(121 * a + 4.1 * sink)) +
            ramp(0, 0.094, t) * exp(-7.66 * t) * (1.38 * bass + 0.72 * body + 0.11 * grain)
          break
        }
        case 'aura': {
          // A taut skin unloads, then the air rolls back over the rim.
          const fold = ramp(0, 0.009, t) * exp(-22 * t),
            snap = exp(-89 * t)
          const pressure = sin(94 * a + 8.9 * (1 - exp(-92 * t)) + 2.3 * low)
          const rim = (0.53 + 0.47 * cos(a * 28 + 3.1 * exp(-39 * t))) ** 2
          y =
            fold * (0.43 * pressure + 1.48 * body + 0.49 * grain + 0.88 * grain * rim) +
            snap * (0.93 * air + 0.84 * grain + 0.22 * sin(473 * a + 6.3 * low))
          y += 0.36 * (data[i - 137] || 0) - 0.21 * (data[i - 241] || 0)
          break
        }
        case 'metal':
        case 'brake': {
          const brake = name === 'brake',
            chatter = cos(a * 47 + 1.68 * sin(a * 27) + 4.1 * low)
          const flex = 0.51 * sin(a * 168 + 2.2 * body) + 0.31 * sin(a * 461) + 0.173 * sin(a * 994)
          y =
            exp(-29 * t) * (flex + 1.2 * grain + 0.51 * air) +
            ramp(0, 0.026, t) *
              exp(-7 * t) *
              (brake ? 1.62 * grain + 0.73 * air : 1.13 * body + 0.731 * grain) *
              (0.72 + 0.28 * chatter)
          // Spring-back of the panel trails the initial strike.
          if (!brake && t > 0.082) y += 0.27 * exp(-27 * (t - 0.082)) * (flex + grain) * ramp(0.082, 0.087, t)
          y += 0.32 * (data[i - (brake ? 303 : 168)] || 0)
          break
        }
        case 'wing': {
          const gust = ramp(0, 0.021, t) * exp(-13 * t),
            blade = cos(a * (83 - 97 * t) + 0.84 * low)
          y =
            gust * (0.51 + blade * blade) * (0.99 * bass + 1.67 * body + 0.28 * grain + 0.21 * sin(a * 71 + 3.41 * low))
          break
        }
        case 'ice':
        case 'rock':
        case 'wood':
        case 'produce':
          y = exp(-26 * t) * (1.47 * body + 0.83 * grain + 0.46 * air)
          if (name === 'produce') y += exp(-13 * t) * grain * (0.62 + 0.58 * sin(a * 107 + 3.48 * low))
          break
        case 'tread':
          y =
            0.81 * exp(-32 * t) * sin(a * 87 + 6.38 * sink) +
            (0.71 * grain + 0.46 * air) * exp(-54 * t) +
            (0.22 * grain + 0.063 * sin(1140 * a + 1.7 * body)) * exp(-29 * t)
          break
        case 'grip': {
          const slip = ramp(0, 0.016, t) * exp(-24 * t)
          y = slip * (0.59 * grain + 0.78 * air) * (0.68 + 0.33 * cos(114 * t + 2.9 * sin(9 * t)))
          break
        }
        case 'ply':
          y =
            exp(-46 * t) * (0.591 * sin(a * 473) + 0.37 * sin(a * 841) + 0.187 * sin(a * 1653)) +
            exp(-143 * t) * (1.26 * air + 0.83 * grain + 0.37 * sin(a * 2213))
          break
        case 'deck':
          y =
            exp(-33 * t) * (0.49 * sin(a * 186 + 1.33 * sink) + 0.32 * sin(a * 314) + 0.139 * sin(a * 695)) +
            (0.73 * grain + 0.29 * air) * exp(-67 * t)
          break
        case 'wheels': {
          // Hard urethane chatters on the surface before it rolls freely.
          const phase = a * 29 + 3.87 * (1 - exp(-43 * t))
          const chatter = (0.5 + 0.5 * cos(phase + 0.24 * sin(a * 13))) ** 6
          y =
            exp(-12 * t) *
            ((0.3 + chatter) * (1.31 * body + 0.67 * grain + 0.233 * air) +
              0.26 * chatter * sin(a * 713 + 4.1 * body) +
              0.111 * sin(a * 294 + 7.61 * low))
          break
        }
        case 'hub': {
          // The pawls slow slightly as the wheel coasts under no load.
          const tooth = (0.5 + 0.5 * cos(a * (51 - 14 * t) + 0.28 * sin(11.41 * a))) ** 12
          y = (0.32 + 0.69 * tooth) * (0.27 * grain + 0.23 * air) + tooth * (0.38 * grain + 0.134 * sin(a * 2067))
          y *= ramp(0, 0.017, t) * ramp(duration, 0.139, t)
          break
        }
        case 'strut': {
          const oil = ramp(0, 0.031, t) * exp(-12 * t)
          y =
            exp(-22 * t) * (0.63 * sin(a * 78 + 5.35 * sink) + 0.28 * sin(a * 167 + 3.41 * sink)) +
            oil * (0.84 * body + 0.47 * grain + 0.25 * air) +
            0.36 * exp(-57 * t) * grain
          break
        }
        case 'tyre':
          y =
            exp(-26 * t) *
              (0.62 * sin(a * 94 + 6.02 * sink) + 0.29 * sin(a * 219 + 1.64 * sink) + 1.34 * body + 0.41 * grain) +
            0.097 * air * exp(-54 * t)
          break
        case 'dirt':
          y = exp(-12 * t) * (0.98 * body + 0.32 * grain + 0.09 * air) * (0.64 + 0.57 * sin(113 * t + 6.13 * low) ** 4)
          y += 0.28 * (data[i - 239] || 0) + 0.17 * (data[i - 384] || 0)
          break
        case 'blade': {
          const bite = 0.67 + 0.36 * cos(a * 71 + 5.13 * sin(t * 9.7) + 0.71 * low)
          y =
            exp(-10 * t) * bite * (0.61 * grain + 0.247 * air + 0.281 * low * sin(a * (851 - 496 * t))) +
            exp(-69 * t) * (0.134 * sin(a * 1218) + 0.237 * sin(a * 511))
          break
        }
        case 'edge':
          y =
            ramp(0, 0.007, t) *
            exp(-12 * t) *
            (0.57 * body + 0.51 * grain + 0.277 * air) *
            (0.76 + 0.29 * cos(77 * t + 2.11 * sin(t * 12)))
          break
        case 'powder': {
          const cloud = ramp(0, 0.048, t) * exp(-8.26 * t)
          y =
            exp(-18 * t) * (0.37 * sin(a * 64 + 4.92 * sink) + 1.29 * body) +
            cloud * (0.94 * grain + 0.43 * air + 0.42 * body) * (0.81 + 0.193 * sin(55 * t))
          break
        }
        case 'hull':
          y =
            exp(-24 * t) * (0.63 * sin(a * 124 + 2.73 * sink) + 0.34 * sin(a * 206) + 0.14 * sin(a * 386)) +
            0.77 * grain * exp(-49 * t)
          y += 0.22 * (data[i - 361] || 0)
          break
        case 'foam': {
          const bow = ramp(0, 0.007, t) * exp(-19 * t),
            spray = ramp(0.014, 0.079, t) * exp(-7.8 * t)
          y =
            bow * (0.42 * sin(a * 71 + 5.2 * sink) + 1.27 * body + 0.26 * grain) +
            spray * (1.49 * body + 0.914 * grain + 0.39 * air) * (0.79 + 0.22 * cos(51 * t + 2.16 * sin(14 * t)))
          y += 0.241 * (data[i - 791] || 0)
          break
        }
        case 'paddle': {
          const lip = ramp(0, 0.014, t) * exp(-11 * t)
          y = lip * (1.33 * body + 0.47 * grain + 0.19 * air) + exp(-34 * t) * 0.19 * sin(a * (224 + 747 * t))
          break
        }
        case 'cloth': {
          const fold = sin(33 * t + 0.37 * sin(84 * t)) ** 2
          y = ramp(0, 0.008, t) * exp(-14 * t) * (0.68 * body + 0.44 * grain + 0.19 * air) * (0.36 + 0.93 * fold)
          break
        }
        case 'sail': {
          const flap = (0.5 + 0.5 * cos(a * 17 + 1.37 * sin(39 * t))) ** 4
          y =
            ramp(0, 0.014, t) *
            exp(-7 * t) *
            ((1.14 * body + 0.29 * grain) * (0.53 + flap) +
              flap * (0.18 * sin(a * 128 + 3.81 * low) + 0.083 * sin(a * 223)))
          break
        }
        case 'air':
          y =
            (1.71 * bass + 1.13 * body + 0.41 * grain + 0.133 * air) *
              (0.86 + 0.14 * cos(63 * t + 0.71 * sin(41 * t))) +
            0.173 * (data[i - 649] || 0)
          break
        case 'eddy':
        case 'wash':
          prev += 0.044 * (low - prev)
          y =
            (1.227 * bass + 0.79 * prev + 0.66 * body + 0.09 * grain) * (0.86 + 0.14 * sin(31 * t)) +
            0.237 * (data[i - 462] || 0)
          if (name === 'eddy') y *= ramp(0, 0.052, t) * exp(-8 * t)
          break
      }
      data[i] = y
    }
  // Irregular clumps break away from the contact. Higher, smaller
  // fragments ring for less time. Fruit gives with a damp, soft thud.
  const chips = {
    shards: [31, 2371, 0.042],
    sear: [15, 1278, 0.023],
    ice: [21, 1692, 0.056],
    rock: [11, 341, 0.104],
    wood: [8, 633, 0.062],
    produce: [15, 191, 0.069]
  }[name]
  if (chips) {
    const [count, hz, life] = chips
    for (let k = 0; k < count; k++) {
      const u = (k + 0.5 + 0.47 * random()) / count,
        start = Math.floor(n * (0.037 + 0.759 * u * u))
      const freq = hz * (1 + 0.59 * random()),
        d = life * (1 + 0.32 * random())
      const level = (1 - 0.72 * u) * (0.59 + 0.29 * random())
      const end = min(n, start + Math.round(rate * d))
      for (let j = start; j < end; j++) {
        const t = (j - start) / rate,
          p = t * TAU * freq
        const grit = sin(1.613 * p) + 0.46 * sin(2.381 * p) + 1.25 * random()
        data[j] += level * ramp(0, 0.00076, t) * exp((-6 * t) / d) * (sin(p) + grit * exp((-13 * t) / d))
      }
    }
  }
  if (name === 'wash' || name === 'eddy' || name === 'paddle' || name === 'plunge') {
    // Cavitation sheds small pressure pulses at irregular intervals.
    const deep = name !== 'paddle'
    for (let i = 0; i < (name === 'wash' ? 82 : 13); i++) {
      const r = 0.5 + 0.5 * random(),
        freq = (deep ? 253 : 579) + (deep ? 526 : 1391) * r
      const from = Math.floor(n * (0.51 + 0.462 * random()))
      const end = min(n, from + Math.round(0.093 * rate))
      for (let j = from; j < end; j++) {
        const t = (j - from) / rate
        data[j] +=
          (0.124 - 0.048 * r) * ramp(0, 0.002, t) * exp(-(54 + 51 * r) * t) * sin(TAU * freq * t * (1 + 1.76 * t))
      }
    }
  }
  // Tame the brightest band before pitching up a wheel or a freehub.
  // A soft knee keeps the short impacts audible against the beat.
  let power = 0,
    peak = 0.0001,
    edge = 0,
    soft = 0
  const tight = name === 'wheels' || name === 'blade' || name === 'sail' || name === 'hub'
  const drive = tight ? 8.41 : 0.95
  for (let i = 0; i < n; i++) {
    edge += 0.62 * (data[i] - edge)
    soft += 0.714 * (edge - soft)
    const s =
      (soft / sqrt(1 + drive * soft * soft)) *
      ramp(0, 0.0016 * rate, i) *
      ramp(0, min(n * 0.218, 0.06 * rate), n - 1 - i)
    data[i] = s
    power += s * s
    peak = max(peak, abs(s))
  }
  const gain = min(0.84 / peak, 0.155 / sqrt(power / n))
  for (let i = 0; i < n; i++) data[i] *= gain
  return data
}

// Read the same linear time as the pose. The animation may speed up
// under boost and slow down for a moment at the end of a rewind.
export function trickRev() {
  const t = line.roll
  if (!t || t.abort) return 1
  const u = trickClock(t)
  // Free spin, throttle lift, then power on as the wheels line up.
  return 1 + 0.097 * step(0, 0.16, u) - 0.261 * step(0.23, 0.67, u) + 0.197 * step(0.71, 0.99, u)
}
export function createTrickAudio(ctx, output, clip) {
  const bus = ctx.createGain(),
    voices = new Set()
  bus.gain.value = 1.34
  bus.connect(output)
  let active = null
  // A material, force and pitch at four physical events. The final
  // number on each airborne cue is its position in the animation.
  const kit = (push, turn, catchAt, contact, rush, rate) => ({ push, turn, catchAt, contact, rush, rate })
  const coast = [
    kit(['tread', 0.196, 1.14], ['cloth', 0.141, 0.93, 0.24], null, ['tread', 0.241, 0.87], 0.097, 0.97), // Running
    kit(['sail', 0.174, 1.23], ['cloth', 0.14, 1.18, 0.33], ['sail', 0.161, 1.34, 0.71], null, 0.193, 0.87), // Wingsuit
    kit(['edge', 0.219, 1.08], ['cloth', 0.126, 0.92, 0.25], null, ['powder', 0.257, 1.17], 0.114, 0.92), // Snowboard
    kit(['paddle', 0.174, 1.22], null, null, ['foam', 0.228, 1.06], 0.12, 0.83), // Jet ski
    kit(
      ['ply', 0.216, 0.981],
      ['grip', 0.194, 1.23, 0.112],
      ['deck', 0.179, 1.29, 0.745],
      ['wheels', 0.226, 1.12],
      0.086,
      1.1
    ),
    kit(['eddy', 0.193, 1.11], null, null, null, 0.229, 0.87), // Submerged DPV
    kit(['tyre', 0.146, 1.16], null, null, ['tyre', 0.223, 1.24], 0.108, 1.03), // Kart
    kit(['wheels', 0.176, 1.36], ['cloth', 0.146, 1.16, 0.31], null, ['wheels', 0.233, 1.42], 0.107, 1.1), // Inline
    kit(['dirt', 0.177, 0.91], ['strut', 0.134, 1.26, 0.046], null, ['strut', 0.231, 0.87], 0.117, 0.78), // Quad
    kit(['foam', 0.174, 1.39], ['cloth', 0.097, 1.15, 0.25], null, ['foam', 0.249, 1.28], 0.096, 1.18) // Surf
  ]
  const frontier = [
    kit(
      ['tyre', 0.184, 1.04],
      ['hub', 0.21, 0.85, 0.17],
      ['grip', 0.12, 0.91, 0.67],
      ['tyre', 0.233, 1.08],
      0.097,
      0.98
    ), // BMX
    kit(['grip', 0.129, 1.24], ['hub', 0.174, 1.42, 0.24], null, ['tyre', 0.207, 1.42], 0.112, 1.19), // Road
    kit(['foam', 0.181, 0.91], null, ['cloth', 0.124, 0.79, 0.62], ['foam', 0.225, 0.82], 0.112, 0.76), // Airboat
    kit(['paddle', 0.212, 0.92], ['cloth', 0.098, 1.17, 0.33], null, ['hull', 0.202, 0.99], 0.077, 1.13), // Kayak
    kit(['foam', 0.167, 1.29], ['grip', 0.132, 0.78, 0.35], null, ['foam', 0.257, 0.92], 0.091, 0.86), // Raft
    kit(
      ['wheels', 0.14, 0.88],
      ['sail', 0.209, 0.86, 0.087],
      ['sail', 0.199, 1.12, 0.65],
      ['tyre', 0.181, 1.27],
      0.151,
      0.95
    ), // Yacht
    kit(['strut', 0.166, 1.24], ['hub', 0.139, 0.713, 0.22], null, ['strut', 0.225, 1.14], 0.117, 1.09), // Moto
    kit(['cloth', 0.161, 0.77], ['sail', 0.247, 0.83, 0.13], ['cloth', 0.16, 1.02, 0.76], null, 0.18, 0.71), // Glider
    kit(
      ['strut', 0.146, 1.42],
      ['hub', 0.198, 1.15, 0.147],
      ['grip', 0.111, 1.27, 0.71],
      ['strut', 0.221, 1.19],
      0.091,
      1.11
    ), // MTB
    kit(['edge', 0.186, 0.72], ['strut', 0.126, 0.84, 0.031], null, ['powder', 0.22, 0.89], 0.12, 0.73), // Snowmobile
    kit(['blade', 0.213, 1.17], ['cloth', 0.19, 1.26, 0.24], null, ['blade', 0.245, 0.89], 0.091, 1.23), // Ice
    kit(
      ['deck', 0.171, 0.87],
      ['grip', 0.143, 0.81, 0.156],
      ['deck', 0.191, 1.08, 0.745],
      ['wheels', 0.217, 0.77],
      0.098,
      1.03
    ) // Longboard
  ]
  function fade(v) {
    if (!v || !voices.delete(v)) return
    const now = ctx.currentTime
    // Do not let a queued splash or shout start during the fade.
    if (v.at >= now) {
      v.gain.gain.setValueAtTime(0, now)
      v.source.stop(now)
      return
    }
    v.gain.gain.setTargetAtTime(0, now, 0.008)
    v.source.stop(now + 0.045)
  }
  function stop() {
    for (const v of voices) fade(v)
    active = null
  }
  function voice(name, level, rate, pan, delay = 0, offset = 0, clock = ctx.currentTime) {
    const source = ctx.createBufferSource(),
      gain = ctx.createGain(),
      side = ctx.createStereoPanner?.()
    source.buffer = clip('move' + name)
    source.playbackRate.value = rate
    source.connect(gain)
    gain.gain.value = level
    if (side) {
      gain.connect(side)
      side.pan.value = pan
      side.connect(bus)
    } else gain.connect(bus)
    const v = { source, gain, side, at: clock + delay }
    voices.add(v)
    source.onended = () => voices.delete(v)
    source.start(v.at, offset)
    return v
  }
  function stance(t) {
    const s = t.section,
      id = s.wild ? 10 + s.index : s.id,
      dir = t.direction || 1
    const p = s.wild ? frontier[s.index] : coast[s.id]
    const weight = clamp(speed / 87),
      ramp = !!line.flight
    const pitch = 1 + 0.047 * sin(D * 1.714) - 0.039 * ramp + 0.029 * weight
    const scale = (1.184 + 0.079 * weight) * (ramp ? 1.13 : 1)
    const whip = s.wild ? ['atv', 'kart', 'jet'].includes(s.wild.rig) : id === 3 || id === 6 || id === 8
    const arc = id === 4 || id === 21 ? 0.39 : id === 1 || id === 17 || id === 5 ? 0.79 : 0.58
    return { t, p, id, dir, pitch, scale, whip, arc, prev: trickClock(t) }
  }
  function hit(a, cue, side = 0, delay = 0) {
    if (cue) voice(cue[0], cue[1] * a.scale, cue[2] * a.pitch, a.dir * side, delay)
  }
  function start(t, ground) {
    if (active?.t === t) return
    fade(active?.sweep)
    const a = (active = stance(t))
    if (ground) hit(a, a.p.push, -0.22)
  }
  function land(t) {
    const a = active?.t === t ? active : stance(t)
    fade(a.sweep)
    active = null
    if (t.abort) {
      a.scale *= 0.61
      hit(a, a.p.contact, 0.18)
      return
    }
    if (t.land) a.scale *= 0.89 // Leave space for the perfect-landing chord.
    const axle = clamp(1.41 / speed, 0.018, 0.063)
    hit(a, a.p.contact, 0.16)
    switch (a.id) {
      case 0:
        hit(a, ['tread', 0.118, 1.21], -0.31, 0.069)
        break
      case 1:
      case 17:
        hit(a, ['cloth', 0.128, 0.89], 0.47)
        break
      case 2:
        hit(a, ['edge', 0.157, 0.891], -0.46, 0.059)
        break
      case 3:
      case 12:
        hit(a, ['hull', 0.125, a.id === 12 ? 0.69 : 0.837], -0.16, 0.014)
        break
      case 4:
      case 21:
        hit(a, ['deck', 0.149, a.id === 4 ? 0.953 : 0.779], -0.24, axle)
        break
      case 5:
        hit(a, ['eddy', 0.158, 0.861], 0.44)
        break
      case 6:
        hit(a, ['wheels', 0.143, 0.926], -0.38, axle)
        break
      case 7:
        hit(a, ['wheels', 0.168, 1.11], -0.43, 0.063)
        break
      case 8:
      case 16:
      case 18:
        hit(a, ['dirt', 0.179, a.id === 8 ? 0.79 : a.id === 16 ? 1.15 : 1.33], -0.37, axle)
        break
      case 9:
        hit(a, ['paddle', 0.142, 1.47], -0.51, 0.087)
        break
      case 10:
      case 11:
        hit(a, ['tyre', 0.117, a.id === 10 ? 1.28 : 1.58], -0.29, axle)
        break
      case 13:
        hit(a, ['paddle', 0.208, 0.843], -0.48, 0.019)
        break
      case 14:
        hit(a, ['paddle', 0.198, 1.17], -0.59, 0.073)
        break
      case 15:
        hit(a, ['dirt', 0.123, 1.41], -0.52, axle)
        break
      case 19:
        hit(a, ['strut', 0.168, 0.793], -0.19, 0.032)
        break
      case 20:
        hit(a, ['tread', 0.106, 1.33], -0.16)
        break
    }
  }
  // Ordinary inputs have a single, lighter contact. Reserve the
  // rotation, catch and second axle for a committed trick.
  function move(sec, type) {
    const id = sec.wild ? 10 + sec.index : sec.id
    const kit = sec.wild ? frontier[sec.index] : coast[sec.id]
    const pitch = 1 + 0.043 * sin(1.581 * D) + 0.031 * step(21, 112, speed)
    const side = clamp(0.076 * runner.x, -0.22, 0.22)
    if (type === 'dive') {
      // A dive can begin in midair, before the surface is within reach.
      if (runner.airTime) return voice('cloth', 0.105, 1.16 * pitch, side)
      if (sec.id === 1 || id === 15) return voice('sail', 0.159, (id === 17 ? 0.714 : 1.12) * pitch, side)
      if (sec.id === 3) return voice('paddle', 0.134, (id === 13 ? 0.857 : 1.21) * pitch, side)
      if (id === 0) return voice('grip', 0.102, 0.683 * pitch, side)
      if (id === 4 || id === 21) return voice('grip', 0.134, 0.956 * pitch, side)
      if (id === 2 || id === 7 || id === 19 || id === 20)
        return voice('edge', 0.153, (id === 2 || id === 19 ? 0.721 : 1.236) * pitch, side)
      return voice('cloth', 0.132, 0.857 * pitch, side)
    }
    const land = type === 'touchdown'
    if (!land && id === 4) return voice('deck', 0.159, 1.248 * pitch, side)
    const cue = land ? kit.contact : kit.push
    if (cue) voice(cue[0], cue[1] * (land ? 0.918 : 0.874), pitch * cue[2], side)
  }
  // A single front tyre meets the road. Only suspended forks compress.
  function wheelDown(i) {
    const side = clamp(0.1 * runner.x, -0.31, 0.31)
    voice('tyre', i === 8 ? 0.119 : 0.139, i === 0 ? 1.23 : i === 6 ? 0.78 : 0.96, side)
    if (i !== 0) voice('strut', 0.082, i === 6 ? 0.91 : 1.38, side, 0.018)
  }
  // At a transfer the new ride is already rolling. The shoe loads
  // the deck or pedal first, then the trucks or freehub take the weight.
  function mount(id, perfect) {
    const level = perfect ? 1.153 : 1.338
    if (id === 4 || id === 21) {
      const long = id === 21
      voice('deck', (long ? 0.218 : 0.199) * level, long ? 0.76 : 1.14, 0.18)
      voice('wheels', 0.209 * level, long ? 0.782 : 1.178, -0.13, long ? 0.026 : 0.016)
    } else if (id === 10) {
      const side = cos(crankAngle(0)) > 0 ? 1 : -1
      voice('grip', 0.226 * level, 0.91, 0.23 * side)
      voice('hub', 0.162 * level, 0.949, 0.22, 0.024)
    } else if (id === 20) {
      const side = sin(runner.ride.stroke) > 0 ? -1 : 1
      voice('blade', 0.187 * level, 1.02, 0.31 * side)
      voice('edge', 0.129 * level, 1.27, -0.28 * side, 0.065)
    } else if (id === 1 || id === 17) {
      voice('sail', 0.131 * level, id === 17 ? 0.73 : 1.14, 0.19)
    } else if (id === 5) {
      voice('eddy', 0.189 * level, 0.76, -0.17)
    } else {
      const [material, gain, pitch] = (id >= 10 ? frontier[id - 10] : coast[id]).contact
      voice(material, 0.72 * gain * level, pitch, 0.09)
      if (id === 11 || id === 18) voice('hub', 0.12 * level, id === 11 ? 1.26 : 0.88, -0.2, 0.038)
      if (id === 15) voice('sail', 0.109 * level, 1.04, -0.24, 0.041)
      if (id === 14) voice('hull', 0.133 * level, 0.814, -0.15, 0.03)
    }
  }
  // The pressure pulse stays with the rider. Follow the object with
  // the quieter material layer as it leaves the lane.
  const debris = {
    train: ['brake', 0.201, 0.92, 'strut', 0.098, 0.81],
    metal: ['metal', 0.204, 1.04],
    snow: ['powder', 0.185, 1.06, 'edge', 0.108, 1.14],
    ice: ['ice', 0.229, 1.06],
    rock: ['rock', 0.217, 0.96, 'dirt', 0.12, 1.27],
    wood: ['wood', 0.226, 0.93],
    produce: ['produce', 0.229, 1.08, 'ply', 0.127, 0.84],
    plane: ['wing', 0.229, 1.01, 'cloth', 0.11, 1.14],
    balloon: ['sail', 0.238, 0.89, 'cloth', 0.13, 1.13],
    sand: ['dirt', 0.183, 0.87, 'cloth', 0.173, 0.97],
    splash: ['foam', 0.221, 1.18, 'paddle', 0.143, 1.07],
    underwater: ['eddy', 0.209, 0.9, 'paddle', 0.127, 0.71]
  }
  // Release, flight and secondary contacts. The last two entries in a
  // layer are the playback rate and the direction of the moving part.
  const breakup = {
    feeder: [
      ['arc', 0.055, 0.247, 1, -0.61],
      ['metal', 0.197, 0.127, 0.82]
    ],
    reels: [
      ['cable', 0.046, 0.185, 1.08, -0.57],
      ['wheels', 0.083, 0.134, 0.82],
      ['rigging', 0.327, 0.128, 0.87]
    ],
    pipes: [
      ['clatter', 0.056, 0.212, 0.798],
      ['clatter', 0.179, 0.137, 1.169, -0.72]
    ],
    sleepers: [
      ['deck', 0.061, 0.186, 0.83, -0.69],
      ['wood', 0.145, 0.164, 1.14],
      ['deck', 0.244, 0.121, 0.72]
    ],
    gantry: [
      ['strut', 0.045, 0.196, 0.82, -0.47],
      ['metal', 0.177, 0.166, 0.729]
    ],
    pallet: [
      ['rigging', 0.048, 0.149, 1.24, -1],
      ['deck', 0.133, 0.183, 0.79],
      ['ply', 0.239, 0.121, 0.94, -0.66]
    ],
    timber: [
      ['rigging', 0.051, 0.18, 0.71, -1],
      ['deck', 0.167, 0.202, 0.633]
    ],
    log: [
      ['hull', 0.077, 0.169, 0.817],
      ['wood', 0.219, 0.121, 1.22, -0.67]
    ],
    sled: [
      ['blade', 0.071, 0.19, 1.028, -0.63],
      ['rigging', 0.218, 0.158, 0.839]
    ],
    snowman: [
      ['powder', 0.124, 0.146, 1.24, -1],
      ['cloth', 0.183, 0.133, 0.89]
    ],
    snowBank: [['powder', 0.109, 0.177, 0.79, -1]],
    snowGate: [
      ['sail', 0.064, 0.18, 1.14, -1],
      ['ply', 0.164, 0.117, 1.261]
    ],
    ice: [
      ['shards', 0.062, 0.203, 0.91, -0.76],
      ['ice', 0.199, 0.134, 1.24]
    ],
    iceGate: [
      ['blade', 0.042, 0.157, 0.863],
      ['shards', 0.124, 0.186, 1.13, -1]
    ],
    salt: [
      ['dirt', 0.103, 0.163, 0.88, -0.71],
      ['shards', 0.172, 0.118, 0.54]
    ],
    basalt: [
      ['sear', 0.056, 0.147, 0.81, -0.68],
      ['rock', 0.152, 0.174, 0.747]
    ],
    sign: [
      ['ply', 0.052, 0.148, 1.14],
      ['metal', 0.144, 0.188, 1.19, -0.96]
    ],
    scaffold: [
      ['clatter', 0.035, 0.214, 0.918, -1],
      ['metal', 0.143, 0.172, 0.74],
      ['clatter', 0.219, 0.133, 1.234, 0.67]
    ],
    work: [
      ['hull', 0.071, 0.174, 0.874, -0.74],
      ['pock', 0.192, 0.14, 0.764]
    ],
    pier: [
      ['wood', 0.04, 0.192, 0.779, -0.79],
      ['deck', 0.133, 0.167, 0.688],
      ['plunge', 0.36, 0.15, 0.871, -0.51]
    ],
    snag: [
      ['rigging', 0.044, 0.167, 0.717, -0.79],
      ['wood', 0.114, 0.164, 0.891],
      ['plunge', 0.319, 0.132, 0.946]
    ],
    planks: [
      ['ply', 0.043, 0.154, 0.795, -0.79],
      ['deck', 0.161, 0.159, 0.891],
      ['paddle', 0.304, 0.147, 1.21, -0.57]
    ],
    driftwood: [
      ['wood', 0.04, 0.159, 1.1, -0.79],
      ['paddle', 0.23, 0.144, 1.11],
      ['plunge', 0.36, 0.124, 0.98, -0.51]
    ],
    awning: [
      ['sail', 0.064, 0.208, 0.869, -1],
      ['rigging', 0.137, 0.116, 1.15]
    ],
    stall: [
      ['wood', 0.051, 0.146, 0.82, -1],
      ['sail', 0.111, 0.145, 1.169],
      ['produce', 0.391, 0.142, 1.06, -0.61]
    ],
    cart: [
      ['wheels', 0.062, 0.166, 0.796],
      ['produce', 0.383, 0.151, 0.941, -0.66],
      ['pock', 0.271, 0.111, 0.802]
    ],
    castle: [
      ['dirt', 0.192, 0.194, 0.812],
      ['pock', 0.44, 0.175, 1.296, -1],
      ['pock', 0.552, 0.168, 1.014]
    ]
  }
  function deflect(material, sign, kind, place = D, called = false, shoulder = sign) {
    // Keep the first pressure pulse local. Send the moving object's
    // response to the side where its parts actually land.
    const sub = material === 'underwater',
      pace = clamp(speed / 132),
      pan = Math.sign(sign) || 0
    const pitch = 0.938 + 0.086 * pace + 0.041 * sin(D * 0.271),
      gain = 0.937 + 0.064 * pace
    const now = ctx.currentTime,
      weight = gain * 1.066
    voice('aura', gain * (sub ? 0.309 : 0.334), pitch * (sub ? 0.78 : 1), -0.096 * pan, 0, 0, now)
    // Start at the point of contact, then follow the moving part.
    // The audio clock keeps secondary beats separate even on a slow frame.
    // Paired parts have their own release order. The skid always
    // follows the vehicle that threw them.
    const ball = kind === 'tubes' || kind === 'cooler' || kind === 'board'
    const split =
      ball ||
      kind === 'castle' ||
      kind === 'rescue' ||
      kind === 'floats' ||
      kind === 'car' ||
      kind === 'bus' ||
      kind === 'engine'
    function away(name, delay, level, rate = 1, side = 1, drop = 0.13, turn = 0.047, seat = 0) {
      const axis = split && name !== 'skid' ? 1 : pan
      const at = now + delay,
        v = voice(name, level * weight, rate, 0.143 * side * axis + seat, delay, 0, now)
      v.side?.pan.setTargetAtTime(0.76 * side * axis + 0.43 * seat, at, 0.103)
      v.source.playbackRate.setTargetAtTime(rate * (1 - drop), at + turn, 0.077 + 0.389 * turn)
    }
    if (kind === 'balloon') {
      // The canopy lifts against the falling basket. Each rider catches
      // a breath separately, then both recede as the basket drops away.
      // The row position is stable across frame rates and rewind.
      // These are still the left and right faces, in animation order.
      const pair = floor(place / 7),
        left = pair & 1,
        right = pair & 2
      const pilot = (left ? 0.979 : 1.03) + 0.06 * sin(pair * 2.056)
      const passenger = (right ? 1.017 : 1.008) + 0.054 * cos(0.741 * pair)
      away('rigging', 0.055, 0.267, 1, 0.52, 0)
      away('sail', 0.094, 0.212, 0.79, -0.89, -0.39)
      away(left ? 'whoop' : 'shriek', 0.13, 0.267, pilot, 0.87, 0.248, 0.144, -0.087)
      away(right ? 'bawl' : 'holler', 0.23, 0.232, passenger, 0.87, 0.243, 0.094, 0.087)
      return
    }
    if (kind === 'train' || kind === 'tram') {
      const tram = kind === 'tram'
      away('carriage', 0, 0.214, tram ? 1.05 : 1, 1, 0.206, 0.128)
      away('brake', 0.039, 0.163, tram ? 1.18 : 0.94, -0.38, 0.21)
      away('buck', 0.08, tram ? 0.157 : 0.239, tram ? 1.17 : 0.944, 0.33, 0.082)
      away(tram ? 'metal' : 'wheels', 0.174, 0.152, tram ? 1.34 : 0.863, 0.69)
      if (!tram) away('wheels', 0.281, 0.132, 1.177, -1)
      return
    }
    if (kind === 'fire' || kind === 'well' || kind === 'steam') {
      const vapor = kind === 'steam'
      away('metal', 0.011, 0.183, 0.93)
      away(vapor ? 'sear' : 'foam', kind === 'fire' ? 0.04 : 0.06, 0.189, 0.79, -0.63)
      if (kind === 'well') away('hull', 0.097, 0.147, 0.841)
      away(vapor ? 'brake' : 'plunge', 0.192, 0.171, vapor ? 1.318 : 1.07)
      return
    }
    if (kind === 'jelly' || kind === 'ray' || kind === 'turtle') {
      const ray = kind === 'ray',
        jet = kind === 'jelly'
      away('eddy', 0.016, 0.189, jet ? 1.37 : ray ? 0.75 : 0.97, -0.29)
      away(
        ray ? 'eddy' : 'plunge',
        ray ? 0.19 : jet ? 0.12 : 0.063,
        ray ? 0.266 : 0.207,
        jet ? 1.34 : ray ? 0.62 : 0.84,
        1,
        0.19
      )
      if (kind === 'turtle') away('paddle', 0.268, 0.137, 0.73, -0.62)
      return
    }
    const detail = debris[material]
    if (!Array.isArray(detail)) return
    const [name, level, rate, extra, amount, shift] = detail
    const tail = voice(name, gain * level, pitch * rate, 0.157 * pan, 0.012, 0, now)
    tail.side?.pan.setTargetAtTime(0.72 * pan, now + 0.018, 0.068)
    tail.source.playbackRate.setTargetAtTime(pitch * rate * (0.95 - 0.075 * pace), now + 0.021, 0.084)
    if (extra) voice(extra, amount * gain, pitch * shift, 0.46 * pan, 0.049 - 0.021 * pace, 0, now)
    if (ball) {
      const tube = kind === 'tubes',
        box = kind === 'cooler',
        side = tube ? -1 : 1
      away(tube ? 'tyre' : box ? 'pock' : 'deck', 0.091, 0.217, box ? 0.787 : 1.18, -side)
      away('pock', 0.415, 0.181, box ? 0.92 : 1.084, side)
      away('pock', 0.715, 0.112, box ? 1.01 : 1.17, side)
      return
    }
    const layers = kind === 'iceGate' && material === 'wood' ? breakup.timber : breakup[kind]
    if (Array.isArray(layers)) {
      for (const [sample, at, level, rate, side] of layers) away(sample, at, level, rate * pitch, side)
      return
    }
    switch (kind) {
      case 'plane':
        away('wing', 0.203, 0.175, 0.88, 1, -0.47)
        away('wing', 0.45, 0.149, 1.32, 1, 0.44)
        break
      case 'bird':
        away('buffet', 0.039, 0.204, 1.21 * pitch, -0.91)
        if (!called) away('scatter', 0.077, 0.137, pitch)
        break
      case 'pilot':
        away('sail', 0.044, 0.127, 1.21, -1)
        away('yelp', 0.14, 0.191, 1.16)
        break
      case 'rescue':
        away('yelp', 0.095, 0.171, pitch * 1.09, -0.72)
        away('yelp', 0.17, 0.14, 0.77, 0.72)
        break
      case 'guest':
      case 'parasol':
      case 'surfer':
        if (!called) away('yelp', 0.075, 0.171, pitch * (kind === 'guest' ? 0.94 : 1.09))
        if (kind === 'parasol') away('sail', 0.09, 0.197, 0.94, -1)
        if (kind === 'surfer') {
          away('deck', 0.06, 0.118, 0.83, -shoulder * pan)
          away('plunge', 0.594, 0.199, 1.17)
        }
        break
      case 'boat':
        away('hull', 0.048, 0.209, 0.72)
        away('tyre', 0.097, 0.108, 1.46, -1)
        away('foam', 0.565, 0.223, 1.32)
        break
      case 'porpoise':
        away('eddy', 0.08, 0.161, 1.34)
        away('plunge', 0.62, 0.206, 1.2)
        break
      case 'floats':
        away('rigging', 0.045, 0.127, 1.31, 0.34 * pan)
        away('paddle', 0.493, 0.177, 1.27, -1)
        away('paddle', 0.567, 0.154, 0.97)
        break
      case 'car':
      case 'engine':
      case 'pursuit':
      case 'bus':
      case 'kart': {
        const kart = kind === 'kart',
          bus = kind === 'bus',
          engine = kind === 'engine'
        away('skid', 0.013, 0.147, kart ? 1.33 : bus ? 0.76 : 1)
        if (kart) {
          away('wheels', 0.08, 0.143, 1.31)
          away('tyre', 0.5, 0.151, 0.97)
          away('tyre', 0.768, 0.074, 1.18)
        } else if (bus)
          for (let i = 0; i < 3; i++)
            away('hub', 0.08 + 0.06 * i, 0.144, 1.32 - 0.22 * i, i === 1 ? -0.31 * pan : 1 - i)
        else if (kind === 'pursuit') away('metal', 0.107, 0.144, 1.39, -1)
        else {
          away('metal', engine ? 0.04 : 0.06, 0.119, engine ? 0.86 : 1.43, -0.77)
          away('metal', engine ? 0.11 : 0.12, 0.098, engine ? 1.05 : 1.19, 0.74)
        }
        break
      }
      case 'stop':
        away('cloth', 0.07, 0.148, 1.46, -0.72)
        away('strut', 0.105, 0.147, 0.93, -0.72)
        away('buffet', 0.22, 0.144, 1.44)
        break
      case 'fir':
      case 'snowFir':
        away('rigging', 0.045, 0.197, 0.69, -0.61)
        away(kind === 'fir' ? 'buffet' : 'powder', 0.14, 0.17, 0.78)
        away('deck', 0.35, 0.14, 0.61)
        break
    }
  }
  // The fall already carries the ride, snow and bubbles. Let the
  // feathers or broken water line pass the listener without the Aura.
  function spray(q) {
    if (!q) return
    const wing = q.kind === 'bird'
    if (!wing && q.kind !== 'fire' && q.kind !== 'well') return
    const v = wing
      ? voice('buffet', 0.293, 1.25, -0.36 * q.side, 0.077)
      : voice('foam', 0.277, 0.771, -0.36 * q.side, 0.09)
    v.side?.pan.setTargetAtTime(0.59 * q.side, v.at + 0.065, 0.112)
  }
  function update() {
    const t = line.roll,
      now = ctx.currentTime
    if (!t || t.abort) {
      if (active) {
        fade(active.sweep)
        active = null
      }
      return
    }
    // Resume in place. Previously passed contact points stay silent.
    if (active?.t !== t) start(t, false)
    const a = active,
      u = trickClock(t),
      p = a.p
    if (p.turn && a.prev < p.turn[3] && u >= p.turn[3]) hit(a, p.turn, -0.52)
    if (p.catchAt && a.prev < p.catchAt[3] && u >= p.catchAt[3]) hit(a, p.catchAt, 0.38)
    a.prev = u
    if (!a.sweep) a.sweep = voice(a.id === 5 ? 'wash' : 'air', 0, p.rate, 0, 0, 0.171 + 0.099 * sin(D))
    const v = trickPhase(t),
      lobe = sin(PI * v),
      turn = sin(TAU * v)
    // A yawing chassis reverses direction over the lip. The canopy
    // and rider instead expose their full area in one longer sweep.
    const force = a.whip ? lobe * (1 - 0.48 * turn * turn) : lobe * (0.704 + 0.296 * lobe)
    const { source, gain, side } = a.sweep
    gain.gain.setTargetAtTime(p.rush * 1.346 * a.scale * force, now, 0.029)
    source.playbackRate.setTargetAtTime(p.rate * (1.071 - 0.177 * u + 0.107 * turn), now, 0.044)
    if (side) side.pan.setTargetAtTime(-a.dir * a.arc * turn * (a.whip ? lobe : 1), now, 0.029)
  }
  return { start, land, move, mount, wheelDown, deflect, spray, update, stop }
}
