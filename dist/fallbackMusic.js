'use strict'
import { clamp, exp, floor, max } from './render.js'
import { startSpeed } from './route.js'
// Fallback sequencer. Drum and oscillator samples are made once
// in the audio worker. The live sequencer only schedules short takes.
export const scoreLengths = {
  floorKick: 0.483,
  lowSaw: 0.513,
  clap: 0.476,
  hat: 0.112,
  openHat: 0.367,
  pulse: 0.481,
  acid: 0.32,
  subRoll: 0.338,
  skyPad: 2.3,
  horizon: 2.12,
  unison: 1.3,
  portamento: 1.57,
  rim: 0.217,
  tom: 0.463,
  riser: 0.87,
  airCrash: 1.741
}

// Self-contained so it can also run in the local-file fallback.
export function synthSample(name, rate, duration) {
  const { PI, sin, cos, exp, sqrt, max, min, abs } = Math,
    TAU = 2 * PI
  const n = Math.round(rate * duration),
    pcm = new Float32Array(n),
    dt = 1 / rate
  const ramp = (a, b, x) => {
    const u = min(1, max(0, (x - a) / (b - a)))
    return u * u * (3 - 2 * u)
  }
  let seed = 719091
  for (let k = 0; k < name.length; k++) seed = Math.imul(131, seed) ^ name.charCodeAt(k)
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    return seed / 2147483648
  }
  let peak = 0.8,
    edge = 0.00031,
    fade = 0.033
  // In-place second-order filters. A gain in dB selects a peaking band.
  function eq(buf, type, f, q, db = 0, r = rate) {
    const a = (TAU * f) / r,
      c = cos(a),
      g = sin(a) / (2 * q),
      A = 10 ** (db / 40)
    let a0 = 1 + g,
      a1 = -2 * c,
      a2 = 1 - g,
      b0,
      b1,
      b2
    if (type === 'low') {
      b0 = b2 = (1 - c) * 0.5
      b1 = 1 - c
    } else if (type === 'high') {
      b0 = b2 = (1 + c) * 0.5
      b1 = -1 - c
    } else if (type === 'band') {
      b0 = g
      b2 = -g
      b1 = 0
    } else {
      a0 = 1 + g / A
      a2 = 1 - g / A
      b0 = 1 + g * A
      b1 = a1
      b2 = 1 - g * A
    }
    b0 /= a0
    b1 /= a0
    b2 /= a0
    a1 /= a0
    a2 /= a0
    let p = 0,
      v = 0
    for (let i = 0; i < buf.length; i++) {
      const x = buf[i],
        y = x * b0 + p
      p = x * b1 + v - y * a1
      v = x * b2 - y * a2
      buf[i] = y
    }
    return buf
  }
  function grit(f, q) {
    const a = new Float32Array(n)
    for (let i = 0; i < n; i++) a[i] = noise()
    return eq(a, 'band', f, q)
  }
  // Integrate the soft knee between samples to reduce foldover under
  // heavy drive. Its primitive is sqrt(1+x*x).
  function drive(buf, level, offset = 0) {
    let last = offset,
      old = sqrt(1 + offset * offset)
    const dc = offset / old
    for (let i = 0; i < buf.length; i++) {
      const v = buf[i] * level + offset,
        d = sqrt(1 + v * v)
      buf[i] = (v + last) / (d + old) - dc
      old = d
      last = v
    }
  }
  const size = 2048,
    mask = size - 1
  function harmonic(table, h, level, phase) {
    const a = (TAU * h) / size,
      p = cos(a),
      q = sin(a)
    let x = level * cos(phase),
      y = level * sin(phase)
    for (let i = 0; i < size; i++) {
      table[i] += x
      const next = p * x - q * y
      y = q * x + p * y
      x = next
    }
  }
  function read(table, x) {
    const a = x | 0,
      j = a & mask
    return table[j] + (x - a) * (table[(j + 1) & mask] - table[j])
  }
  // TPT state-variable filter with a moving cutoff. The unfaded low
  // partials of the sub always stay centred, even when resonance rises.
  function sweep(buf, cut, q, band = 0) {
    let p = 0,
      v = 0,
      g = 0,
      z = 0
    const k = 1 / q
    for (let i = 0; i < n; i++) {
      if (!(i & 3)) {
        g = Math.tan(PI * min(rate * 0.238, cut(i * dt)) * dt)
        z = 1 / (1 + g * (g + k))
      }
      const b = (p + g * (buf[i] - v)) * z,
        y = v + g * b
      p = 2 * b - p
      v = 2 * y - v
      buf[i] = y + band * b
    }
  }
  function room(scale, tail) {
    // Diffuse, gated room tail on the snare stack and return sweep.
    const wet = new Float32Array(n)
    for (const gap of [0.0311, 0.0397, 0.0443, 0.0539, 0.0593]) {
      const len = Math.round(gap * rate),
        r = new Float32Array(len)
      let lp = 0
      for (let i = 0, j = 0; i < n; i++) {
        const x = r[j]
        lp += 0.571 * (x - lp)
        wet[i] += x
        r[j] = 0.271 * pcm[i] + 0.631 * lp
        if (++j === len) j = 0
      }
    }
    eq(wet, 'high', 427, 0.791)
    for (let i = 0; i < n; i++) pcm[i] += scale * wet[i] * ramp(tail, tail * 0.591, i * dt)
  }
  function drum() {
    if (name === 'floorKick') {
      const click = grit(3180, 0.813)
      let p = 0
      for (let i = 0; i < n; i++) {
        const t = i * dt
        p += TAU * dt * (46.25 + 15.1 * exp(-18 * t) + 159 * exp(-74 * t) + 939 * exp(-640 * t))
        const s = sin(p) + 0.282 * sin(2 * p - 0.37) + (0.119 + 0.184 * exp(-44 * t)) * sin(3 * p + 0.92)
        const drop = exp(-7.347 * t - 12.3 * t * t)
        // A short sixth harmonic follows the falling pitch into the
        // small-speaker range. Compensate the fundamental while the
        // two share the drive stage, then leave the sub tail untouched.
        const skin = ramp(0.004, 0.014, t) * ramp(0.115, 0.041, t)
        pcm[i] =
          drop * s * (1 + 0.096 * skin) +
          0.295 * skin * cos(6 * p) +
          0.914 * click[i] * exp(-183 * t) +
          0.224 * sin(p * 4) * exp(-246 * t)
      }
      drive(pcm, 1.748, 0.153)
      eq(pcm, 'high', 34, 0.716)
      eq(pcm, 'peak', 203, 0.792, -2.1)
      peak = 0.91
      fade = 0.118
      return
    }
    if (name === 'clap') {
      const snap = grit(1400, 1.25),
        air = grit(3110, 0.857)
      let p = 0
      for (let i = 0; i < n; i++) {
        const t = i * dt
        p += TAU * dt * (199 + 141 * exp(-t * 97))
        const flams =
          exp(-t * 231) +
          (t > 0.009 ? 0.831 * exp(-231 * (t - 0.009)) : 0) +
          (t > 0.0171 ? 0.674 * exp(-t * 214 + 3.66) : 0) +
          (t > 0.0267 ? exp(-(t - 0.0267) * 19.2) : 0)
        const head = 0.48 * sin(p) + 0.213 * sin(1.71 * p)
        pcm[i] = head * exp(-22 * t) + (1.741 * snap[i] + 0.898 * air[i]) * flams + 0.62 * air[i] * exp(-14 * t)
      }
      room(0.79, 0.295)
      eq(pcm, 'high', 139, 0.707)
      drive(pcm, 1.57, 0.021)
      eq(pcm, 'peak', 2700, 1.26, -2.2)
      peak = 0.803
      fade = 0.076
      return
    }
    if (name === 'rim' || name === 'tom') {
      const high = name === 'rim',
        f = high ? 561 : 128,
        noise = grit(high ? 2030 : 946, 0.592)
      let p = 0
      for (let i = 0; i < n; i++) {
        const t = i * dt
        p += TAU * dt * f * (1 + 0.71 * exp(-54 * t))
        pcm[i] =
          (sin(p) + 0.34 * sin(1.33 * p) + 0.194 * sin(2.862 * p)) * exp(-(high ? 61 : 14.83) * t) +
          noise[i] * exp(-137 * t)
      }
      peak = 0.68
      room(0.331, 0.196)
      return
    }
    if (name === 'riser' || name === 'airCrash') {
      const rising = name === 'riser'
      for (let i = 0; i < n; i++) pcm[i] = noise()
      sweep(pcm, t => (rising ? 580 * pow2((3.55 * t) / duration) : 1640 + 4560 * exp(-3.71 * t)), 1.99, 0.54)
      eq(pcm, 'high', rising ? 679 : 928, 0.841)
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1),
          t = i * dt
        pcm[i] *= rising ? u * u * (0.861 + 0.137 * sin(26 * u)) : exp(-3.71 * t) * (0.82 - 0.14 * cos(44.7 * t))
      }
      room(0.357, 1.4)
      edge = 0.005
      fade = rising ? 0.035 : 0.29
      peak = 0.711
      return
    }
    // Six inharmonic pulse trains filtered together with breath noise
    // give the offbeat hats a crisp, short attack.
    const open = name === 'openHat',
      chiff = grit(5720, 0.959)
    const hz = [311.3, 427.9, 486.2, 683.7, 768.8, 922.3]
    const tab = new Float32Array(size)
    for (let j = 1; j < 9; j += 2) harmonic(tab, j, 1 / j, -PI * 0.5)
    for (let j = 0; j < hz.length; j++) {
      let p = size * (0.5 + 0.41 * noise())
      for (let i = 0; i < n; i++) {
        p += hz[j] * size * dt
        pcm[i] += 0.187 * read(tab, p)
      }
    }
    drive(pcm, 2.51)
    eq(pcm, 'high', 4340, 0.837)
    eq(pcm, 'high', 3020, 0.751)
    for (let i = 0; i < n; i++) {
      const t = i * dt
      pcm[i] = (pcm[i] + 0.54 * chiff[i]) * (exp(-(open ? 9.89 : 44) * t) + 0.48 * exp(-141 * t))
    }
    edge = 0.00046
    peak = open ? 0.661 : 0.619
    fade = open ? 0.063 : 0.032
  }
  const pow2 = n => 2 ** n
  // Band-limited wavetable oscillators. Detuning is in cents. A moving
  // difference of two saws gives pulse-width modulation without a step.
  function osc(midi, cents, level, initial, width = 0, vib = 0, slide = 0) {
    const f = 440 * pow2((midi - 69 + cents * 0.01) / 12)
    const tab = new Float32Array(size)
    for (let j = 1; j * f < 7310; j++) harmonic(tab, j, 1 / j, -PI * 0.5)
    let p = size * (2 + initial)
    const pitch = f * size * dt,
      port = exp(-dt * 32),
      sway = TAU * 5.52
    for (let i = 0; i < n; i++) {
      const t = i * dt
      p += pitch * (1 + slide + vib * sin(sway * t) * ramp(0.117, 0.389, t))
      slide *= port
      const x = read(tab, p)
      const pw = width ? read(tab, p + size * width * (1 + 0.261 * sin(4.113 * t + initial * TAU))) : 0
      pcm[i] += level * (x - pw)
    }
  }
  function bass() {
    const roll = name === 'subRoll'
    osc(33, 0, 0.361, 0.011)
    osc(45, -7.3, 0.236, 0.167, 0.391)
    osc(45, 6.9, 0.173, 0.193)
    sweep(pcm, t => (roll ? 181 : 297) + (roll ? 1341 : 1790) * exp(-(roll ? 42 : 26.3) * t), roll ? 1.09 : 0.759, 0.13)
    for (let i = 0; i < n; i++) {
      const t = i * dt,
        p = TAU * 55 * t
      const sub = 0.561 * sin(p) + 0.37 * sin(2 * p - 0.271) + 0.115 * sin(3 * p)
      pcm[i] = (sub + pcm[i]) * exp(-(roll ? 8.31 : 3.79) * t)
    }
    drive(pcm, 1.67, 0.061)
    eq(pcm, 'high', 34, 0.741)
    eq(pcm, 'peak', 115, 1.204, -1.31)
    edge = 0.0021
    fade = 0.062
    peak = 0.861
  }
  function seq() {
    const cut = name === 'acid'
    osc(64, 0, 0.694, 0.018, cut ? 0 : 0.42)
    osc(64, -9.41, 0.271, 0.137)
    osc(76, 4.8, 0.213, 0.49, cut ? 0.361 : 0.229)
    sweep(
      pcm,
      t => (cut ? 363 + 2310 * exp(-26.2 * t) : 724 + 3450 * exp(-13.51 * t)),
      cut ? 2.33 : 1.004,
      cut ? 0.58 : 0.207
    )
    drive(pcm, cut ? 1.673 : 1.108)
    eq(pcm, 'high', cut ? 259 : 234, 0.73)
    for (let i = 0; i < n; i++) pcm[i] *= exp(-i * dt * (cut ? 12 : 8.7))
    edge = 0.00134
    fade = 0.058
    peak = 0.74
  }
  function pad() {
    const left = name === 'skyPad',
      v = left ? 1 : -1
    osc(57, -11.8 * v, 0.413, 0.115)
    osc(57, 5.47 * v, 0.51, 0.821, 0.449, 0.0013)
    osc(57, -2.1 * v, 0.247, 0.372)
    osc(69, 14.7 * v, 0.189, 0.184)
    sweep(pcm, t => 1280 + 587 * sin(3.143 * t + v * 0.4) + 427 * exp(-t * 3), 0.831)
    eq(pcm, 'high', 206, 0.711)
    eq(pcm, 'peak', 473, 1.09, -2.21)
    for (let i = 0; i < n; i++) pcm[i] *= (0.82 + 0.12 * sin(i * dt * 5.67)) * exp(-0.371 * i * dt)
    room(0.32, 2.1)
    edge = left ? 0.078 : 0.116
    fade = 0.236
    peak = 0.72
  }
  function hook() {
    // A rising attack into the first held note of each answer, and a
    // cleaner, tightly timed response on the intervening sixteenths.
    const gliss = name === 'portamento',
      bend = gliss ? -0.151 : -0.013
    const stops = [-19, -7.3, -2.3, 0, 4.3, 8.4, 18.71]
    for (let j = 0; j < stops.length; j++) {
      const weight = j === 3 ? 0.71 : j === 2 || j === 4 ? 0.41 : 0.247
      osc(66, stops[j], weight, modulo(0.176 * j + 0.437 * j * j), j === 3 ? 0.391 : 0, 0.0042, bend)
    }
    function modulo(x) {
      return x - Math.floor(x)
    }
    osc(78, -4, 0.17, 0.718, 0.456, 0.00257, bend)
    sweep(pcm, t => 1471 + 1763 * exp(-t * 6.44) + 436 * sin(t * 5.61), 0.983)
    drive(pcm, 0.943, 0.077)
    eq(pcm, 'high', 231, 0.72)
    eq(pcm, 'peak', 2420, 1.27, -1.7)
    eq(pcm, 'peak', 774, 0.911, 1.7)
    eq(pcm, 'low', 4950, 0.858)
    for (let i = 0; i < n; i++) pcm[i] *= (0.726 + 0.274 * exp(-18 * i * dt)) * exp(-i * dt * 0.91)
    room(0.316, 1.26)
    edge = gliss ? 0.024 : 0.006
    fade = 0.126
    peak = 0.774
  }
  if (name === 'lowSaw' || name === 'subRoll') bass()
  else if (name === 'skyPad' || name === 'horizon') pad()
  else if (name === 'pulse' || name === 'acid') seq()
  else if (name === 'portamento' || name === 'unison') hook()
  else drum()
  // Zero-phase windowed sinc gives even a 1.8x playback rate room below
  // Nyquist at 32 kHz. Symmetry halves the work in the inner loop.
  const span = 35,
    co = 2 * min(0.227, 7270 * dt),
    tap = new Float32Array(span + 1)
  for (let j = 1; j <= span; j++) {
    const w = (PI * j) / span
    tap[j] = (sin(PI * j * co) / (PI * j)) * (0.42 + 0.5 * cos(w) + 0.08 * cos(2 * w))
  }
  const filtered = new Float32Array(n)
  let top = 0.00001
  for (let i = 0; i < n; i++) {
    let y = pcm[i] * co
    const m = min(i, n - 1 - i, span)
    for (let j = 1; j <= m; j++) y += tap[j] * (pcm[i - j] + pcm[i + j])
    for (let j = m + 1; j <= span; j++) y += tap[j] * ((pcm[i - j] || 0) + (pcm[i + j] || 0))
    const t = i * dt
    y *= ramp(0, edge, t) * ramp((n - 1) * dt, (n - 1) * dt - fade, t)
    filtered[i] = y
    top = max(top, abs(y))
  }
  const gain = peak / top
  for (let i = 0; i < n; i++) filtered[i] *= gain
  return filtered
}

export const scoreChords = [
  [40, 47, 52, 55, 59], // Em
  [48, 55, 60, 64, 67], // C
  [43, 50, 55, 59, 62], // G
  [50, 57, 62, 66, 69], // D
  [45, 52, 57, 60, 64], // Am
  [47, 54, 59, 62, 66], // Bm
  [47, 54, 59, 63, 66] // B
]
// One E-minor sequence under the whole run. Hold a pedal for the
// mechanical sections, open into ninths on the long airborne phrases.
const scoreChanges = [
  [0, 0, 1, 3, 0, 0, 4, 5, 1, 1, 3, 3, 0, 0, 4, 6],
  [0, 1, 2, 3, 0, 1, 2, 5, 4, 4, 1, 1, 3, 3, 0, 0],
  [1, 3, 0, 0, 1, 3, 5, 0, 1, 3, 2, 4, 1, 1, 5, 6],
  [0, 0, 0, 0, 1, 1, 3, 3, 4, 4, 0, 0, 1, 1, 6, 6],
  [4, 4, 1, 1, 0, 0, 5, 5, 4, 4, 1, 3, 0, 0, 5, 6]
]
const scorePads = [
  [52, 55, 59, 66],
  [52, 55, 59, 62],
  [55, 59, 62, 66],
  [54, 57, 62, 64],
  [52, 57, 60, 64],
  [54, 57, 62, 64],
  [54, 59, 63, 66]
]
const scoreScale = [
  [59, 64, 66, 67, 71, 74, 76],
  [60, 64, 67, 69, 71, 72, 76],
  [59, 62, 66, 67, 71, 74, 76],
  [62, 64, 66, 69, 71, 74, 76],
  [60, 64, 67, 69, 71, 72, 76],
  [59, 62, 64, 66, 69, 71, 74],
  [59, 63, 66, 69, 71, 75, 76]
]
// [sixteenth, degree, gate length]. Repeated syncopations establish
// the hook, while the upper part answers it across the next two bars.
const scoreHooks = [
  [
    [0, 4, 2.76],
    [3, 3, 1.68],
    [6, 1, 3.69],
    [11, 2, 1.66],
    [14, 1, 1.87]
  ],
  [
    [2, 0, 1.94],
    [5, 1, 2.42],
    [8, 3, 3.61],
    [13, 4, 2.75]
  ],
  [
    [0, 4, 2.89],
    [3, 3, 1.72],
    [6, 1, 3.48],
    [10, 4, 1.77],
    [13, 5, 2.92]
  ],
  [
    [0, 4, 5.65],
    [7, 2, 1.58],
    [10, 1, 4.72]
  ],
  [
    [0, 3, 4.79],
    [6, 4, 1.77],
    [9, 5, 4.68],
    [14, 4, 1.46]
  ],
  [
    [2, 3, 2.64],
    [5, 2, 1.61],
    [8, 1, 4.48],
    [13, 3, 1.92]
  ],
  [
    [0, 6, 5.66],
    [7, 5, 1.47],
    [9, 4, 2.59],
    [12, 3, 3.65]
  ],
  [
    [0, 2, 2.47],
    [3, 3, 3.54],
    [8, 1, 6.46]
  ],
  [
    [0, 1, 1.41],
    [3, 1, 1.17],
    [6, 3, 1.47],
    [10, 4, 3.43],
    [14, 3, 1.58]
  ],
  [
    [0, 1, 3.41],
    [6, 0, 1.68],
    [9, 1, 1.66],
    [12, 3, 1.61],
    [14, 2, 1.34]
  ],
  [
    [0, 1, 1.47],
    [3, 1, 1.29],
    [6, 3, 1.64],
    [10, 4, 1.88],
    [13, 5, 2.71]
  ],
  [
    [0, 4, 3.4],
    [4, 3, 1.62],
    [7, 1, 4.63]
  ]
]
// Offbeat bass attacks use R for a shorter roll, O for an octave
// pickup, and X for the sustained answer to each quarter-note kick.
const scoreMotion = [
  ['.RX...XR.RX...XO', [1, 4, 2, 3, 1, 3, 2, 4]],
  ['..X...X...XR..X.', [1, 3, 4, 5, 6, 5, 4, 3]],
  ['.RXR..X..RXR..XO', [1, 2, 4, 2, 3, 4, 3, 2]],
  ['..XR..XO.RX...XR', [4, 1, 3, 2, 4, 3, 1, 3]],
  ['..X...XR..X...XO', [0, 3, 1, 4, 3, 2, 4, 2]],
  ['.RXR.RXR.RXR.RXR', [1, 3, 1, 4, 1, 3, 4, 2]],
  ['..XO..XR.RX...X.', [1, 4, 3, 5, 4, 2, 4, 3]],
  ['.RX...XO..XR..X.', [1, 2, 3, 1, 2, 3, 4, 2]]
]
// Motion, progression, melody, register. Arrays are indexed by the
// physical ride, so practice and alternate paths use the same part.
const scoreParts = [
  [0, 0, 0, 0],
  [1, 1, 1, 2],
  [2, 2, 2, 1],
  [3, 0, 1, 0],
  [6, 2, 0, 2],
  [4, 4, 1, 1],
  [5, 3, 2, 0],
  [2, 0, 0, 1],
  [7, 2, 0, 2],
  [6, 4, 1, 0],
  [3, 1, 0, 2],
  [5, 0, 2, 1],
  [2, 3, 0, 0],
  [4, 1, 1, 0],
  [7, 4, 0, 1],
  [6, 3, 1, 1],
  [1, 0, 1, 0],
  [0, 3, 2, 2],
  [5, 4, 2, 2],
  [3, 2, 1, 1],
  [2, 1, 2, 0],
  [6, 0, 0, 1]
]
export function scoreTempo(v, thrust) {
  // Keep accelerating the ride at a constant rate. Give the groove
  // its own headroom so even a very late boost can still be felt.
  const climb = max(0, v - startSpeed)
  return 110 + 20 * (1 - exp(-climb / 62)) + 8 * clamp(thrust)
}
export function scorePart(sec) {
  return sec.wild ? 10 + sec.index : sec.id
}
export function scoreHarmony(part, bar) {
  return scoreChanges[scoreParts[part][1]][bar % 16]
}
export function scoreStep(play, t, i, dt, part, harmony, power, thrust, lift) {
  const [motion, , phrase, colour] = scoreParts[part],
    bar = floor(i / 16),
    cycle = bar % 16
  const [bass, arp] = scoreMotion[motion],
    tones = scoreScale[harmony]
  const j = i % 16,
    b = j % 4,
    late = b === 3 || b === 1,
    side = i & 4 ? 1 : -1
  const ratio = n => 2 ** (n / 12),
    air = motion === 1,
    deep = part === 5,
    race = motion === 5
  const drop = cycle === 0 || cycle === 8,
    breakdown = cycle === 6 || cycle === 13
  const fill = bar % 8 === 7 && j >= 12,
    loud = power > 0.59 || thrust > 0.24
  const swing = dt * (late ? 0.061 : 0)
  // The kick stays in phase across every ride, including the brief
  // breakdowns. Only the pitched layers duck, leaving the clap intact.
  if (!b) play(t, 'floorKick', j ? 0.285 : 0.299, 1, 0, false, dt * 3.87)
  if (j === 4 || j === 12) play(t + 0.004, 'clap', deep ? 0.22 : 0.281, 0.991 + 0.014 * colour)
  if (!j && drop) play(t, 'airCrash', 0.161, 0.98 + 0.023 * colour, 1)
  if (b === 2 && !fill) play(t + 0.002, 'openHat', deep ? 0.144 : 0.212, 1 + 0.022 * colour, -1, false, dt * 1.87)
  else if (!breakdown && (!late || (b === 3 && (loud || cycle % 4 > 1)) || race || (b === 1 && thrust)))
    play(
      t + swing,
      'hat',
      late ? 0.104 : 0.14,
      0.982 + 0.028 * colour + 0.016 * side,
      late ? 1 : -side,
      false,
      dt * 0.91
    )
  if (!fill && (j === 11 || (j === 3 && bar % 2 === 1)) && motion !== 1)
    play(t + swing, 'rim', 0.084 + 0.043 * power, 0.937 + colour * 0.084, side, true)
  if (fill && j !== 12) {
    const end = j === 15
    play(
      t + swing,
      end ? 'clap' : 'tom',
      end ? 0.177 : 0.195,
      end ? 1.12 : 1.23 - 0.311 * (j - 13),
      end ? 0 : side * (j === 13 ? 1 : -1)
    )
  }
  const span = dt < 0.082 ? 12 : 8
  if (bar % 8 === 7 && j === 16 - span) play(t, 'riser', 0.143, 0.87 / (dt * span), -1)
  // Keep the sub mono. Pickups move up only when the next attack has
  // room for a clear octave. Each short gap gives the kick its weight.
  const mark = bass[j],
    rolling = mark === 'R' || mark === 'O'
  if (!fill && (mark !== '.' || (late && thrust > 0.31)) && (!breakdown || b === 2 || loud)) {
    const root = scoreChords[harmony][0] - 12
    const jump = mark === 'O' ? (root < 32 ? 12 : root < 37 ? 7 : 0) : 0
    const short = rolling || mark === '.'
    const len = short ? (b === 3 ? 0.811 : 0.914) : bass[j + 1] === '.' ? 1.661 : 0.97
    play(
      t + swing,
      short ? 'subRoll' : 'lowSaw',
      (short ? 0.144 : 0.211) * (deep ? 0.878 : 1),
      ratio(root + jump - 33),
      0,
      false,
      len * dt
    )
  }
  // Wide pads hold the upper voices through the kick. Re-articulate
  // on the back half of a bar in the busier sections.
  if (j === 0 || j === 8) {
    const chord = scorePads[harmony]
    const weight = (air ? 0.147 : race ? 0.096 : 0.124) * (breakdown ? 1.22 : 1)
    for (let k = 0; k < 4; k++) {
      const left = (k === 0 || k === 2) !== (bar % 8 === 7)
      const cross = left ? -1 : 1
      play(
        t + (k % 2) * 0.008,
        left ? 'skyPad' : 'horizon',
        weight * (k === 3 ? 0.85 : 1),
        ratio(chord[k] - 57) * (1 + cross * 0.002),
        cross,
        false,
        dt * (7.94 + 0.68 * (k % 2))
      )
    }
  }
  // A sixteenth-note answer moves between the two sides, with a
  // brighter resonant sweep at speed. Do not double the vocal register
  // on every attack, so pickups and close passes remain audible.
  const run = cycle === 4 || cycle === 5 || cycle === 12 || cycle === 13
  if (!fill && (!late || (b === 3 && (loud || run || race)) || thrust > 0.4) && (!breakdown || b === 2 || loud)) {
    const index = (floor(j * 0.5) + colour + floor(bar / 4) + (late ? 3 : 0)) % 8
    let pitch = tones[arp[index]]
    if (pitch > 74) pitch -= 12
    const acid = race || late || (motion === 2 && j === 6) || (loud && b === 2)
    const weight = (run ? 0.207 : 0.156) * (b === 2 ? 1 : 0.782) * (deep ? 0.834 : 1)
    play(
      t + swing + 0.003,
      acid ? 'acid' : 'pulse',
      weight,
      ratio(pitch - 64),
      !b ? side : -side,
      j === 6 || j === 14,
      (late ? 0.814 : air ? 1.89 : 1.388) * dt
    )
  }
  if (fill || (run && !lift) || (breakdown && !loud)) return
  const section = bar % 4,
    answer = cycle >= 8
  const pattern = (phrase + (answer ? 1 : 0) + floor(bar / 16)) % 3
  for (const [start, degree, len] of scoreHooks[pattern * 4 + section]) {
    if (start !== j || (deep && len < 2.2)) continue
    const n = tones[degree],
      hold = len > 3.12
    const volume = (air ? 0.269 : 0.235) * (hold ? 1 : 0.881) * (lift ? 1.086 : 1)
    play(t + 0.002, hold ? 'portamento' : 'unison', volume, ratio(n - 66), 0, hold || j >= 11, dt * len)
    // A quieter, detuned return sits behind the direct note. Keep
    // both bass oscillators centred for mono speakers and headphones.
    if (!deep && len > 2.1)
      play(
        t + 0.018,
        'unison',
        volume * 0.416,
        ratio(n - 66) * (0.998 + 0.0031 * side),
        -side,
        false,
        dt * (len - 0.32)
      )
    if (hold && (lift || loud || answer)) {
      const lower = tones[max(0, degree - 2)]
      play(t + 0.012, 'unison', volume * 0.431, ratio(lower - 66), side, true, dt * (len - 0.38))
    }
  }
}
