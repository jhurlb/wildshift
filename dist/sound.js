'use strict'
import { uiState } from './failsafe.js'
import { PI, TAU, abs, clamp, floor, max, min, mix, sin, sqrt, step } from './render.js'
import { isCityScenario } from './cityAudio.js'
import { createAmbience } from './ambience.js'
import {
  scoreChords,
  scoreHarmony,
  scoreLengths,
  scorePart,
  scoreStep,
  scoreTempo,
  synthSample
} from './fallbackMusic.js'
import { createPerformance, introBeats, recordChanges, recordChords, recordSet, recordings } from './recordings.js'
import { fallDuration, fallSample } from './impacts.js'
import { createTrickAudio, trickClips, trickSample } from './trickAudio.js'
import { createDriveAudio, driveRate, driveSample } from './boostAudio.js'
import { LANE, courseAt, height, lanes, mod, runState, section, skyState, startSpeed } from './route.js'
import { posture, runner } from './rider.js'
import { actorX, closingSpeed, obstacleS, occupiesLane, passDoppler, signalFor, warningRange } from './traffic.js'
import { boostSeconds } from './boost.js'
import { reel, rewindDuration } from './rewind.js'
import { hazardList, muted } from './game.js'
// Both tours, recorded music and in-world cues share one clock.
// The title worker can make all of these before the first gesture.
// Defining sounds as PCM keeps the worker independent of Web Audio.
export const warningLengths = {
  fog: 1.37,
  gull: 0.69,
  prop: 1.02,
  wingsail: 0.939,
  raptor: 0.732,
  rival: 0.79,
  plume: 0.52,
  paddle: 0.61,
  glide: 0.79,
  porpoise: 0.66,
  surfer: 0.736
}
const instrumentLengths = { brush: 0.108, glass: 0.87, chime: 0.51, pearls: 0.47, slap: 0.433 }
export const cueBank = new Map(),
  cueSpecs = {}
for (const [key, seconds] of Object.entries(scoreLengths)) cueSpecs[key] = [32000, seconds]
for (const [key, seconds] of Object.entries(instrumentLengths)) cueSpecs[key] = [22050, seconds]
for (let k = 0; k < 10; k++) cueSpecs['coin' + k] = [24000, 0.36]
for (let k = 0; k < 3; k++) {
  cueSpecs['call' + k] = [32000, [0.52, 0.63, 0.45][k]]
  cueSpecs['horn' + k] = [32000, [1.19, 0.49, 0.74][k]]
}
for (const [key, seconds] of Object.entries(warningLengths)) cueSpecs[key] = [32000, seconds]

cueSpecs.charged = [22050, 0.29]
cueSpecs.surge = [22050, 3.29]

for (let i = 0; i < 22; i++) cueSpecs['drive' + i] = [driveRate, cueSpecs.surge[1]]
for (let j = 0; j < 22; j++) cueSpecs['fall' + j] = [22050, fallDuration]
for (const [key, duration] of Object.entries(trickClips)) cueSpecs['move' + key] = [22050, duration]
export function cueSample(name, rate, duration) {
  if (name.startsWith('drive')) return driveSample(+name.slice(5), rate, duration)
  if (name.startsWith('move')) return trickSample(name.slice(4), rate, duration)
  if (name.startsWith('fall')) return fallSample(name, rate, duration)
  if (scoreLengths[name]) return synthSample(name, rate, duration)
  const { PI, sin, cos, abs, exp, max, min, floor } = Math,
    TAU = PI * 2
  const mix = (a, b, u) => a + (b - a) * u
  function step(a, b, x) {
    const u = max(0, min(1, (x - a) / (b - a)))
    return u * u * (3 - 2 * u)
  }
  const data = new Float32Array(Math.round(rate * duration) * (name === 'surge' ? 2 : 1))
  function mint(k) {
    // Modes of the resonator, decay time, wind, upward pitch scoop.
    const [overtone, decay, air, bend] = [
      [2.712, 0.046, 0.017, 0.06],
      [2.012, 0.065, 0.045, 0.11],
      [3.196, 0.068, 0.009, 0.023],
      [2.414, 0.049, 0.022, 0.34],
      [3.91, 0.033, 0.032, 0.064],
      [1.997, 0.073, 0.029, 0.46],
      [2.583, 0.029, 0.031, 0.074],
      [3.011, 0.052, 0.024, 0.036],
      [2.378, 0.048, 0.054, 0.242],
      [2.006, 0.048, 0.117, 0.22]
    ][k]
    const omega = TAU * 440 * 2 ** (5 / 12)
    let rnd = 4171,
      prev = 0,
      soft = 0
    for (let i = 0; i < data.length; i++) {
      const t = i / rate,
        tail = max(0, t - 0.021),
        gate = (1 - exp(-t * 1500)) * step(0.36, 0.29, t)
      if (k === 5) {
        // Two bubbles released by the scoop, one smaller than the other.
        const pearling = 0.087 * sin(omega * (0.959 + 0.51 * t) * t) * step(0, 0.008, t) * exp(-t * 21)
        const answer = 0.056 * sin(omega * (1.423 + 0.87 * tail) * tail) * step(0, 0.011, tail) * exp(-tail * 34)
        data[i] = gate * (pearling + answer)
        continue
      }
      rnd = (Math.imul(rnd, 1664525) + 1013904223) | 0
      let n = rnd / 2147483648
      soft += 0.42 * (n - prev - soft)
      prev = n
      if (k === 9) {
        // The board's hollow knock and a short sliding pluck.
        const pluck = omega * (t + bend * 0.011 * exp(-91 * t))
        data[i] =
          gate *
          ((0.099 * sin(pluck) + 0.027 * sin(overtone * pluck)) * exp(-t / decay) +
            (0.047 * sin(0.478 * pluck) + air * soft) * exp(-t * 87) +
            0.03 * sin(omega * tail * (1.452 + 1.24 * tail)) * exp(-57 * tail))
        continue
      }
      const phase = omega * (t + bend * 0.009 * exp(-t / 0.009))
      const contact = 0.14 * soft * exp(-t / 0.0038) + 0.071 * sin(omega * 5.19 * t) * exp(-t / 0.005)
      const body = 0.106 * sin(phase + 0.97 * exp(-t / 0.012) * sin(phase * 1.46)) * exp(-t / decay)
      const rim = (0.038 * sin(overtone * phase) + 0.024 * sin((overtone + 0.026) * phase)) * exp(-t / (decay * 0.47))
      const flick =
        (1 - exp(-tail * 950)) *
        exp(-tail / (decay * 0.68)) *
        (0.042 * sin(omega * 2.003 * tail) + 0.022 * sin(omega * 3.014 * tail))
      data[i] = gate * (contact + body + rim + flick + air * soft * exp(-t / 0.043))
    }
  }
  // Bake the horns and exclamations once so they can share the game's
  // stereo mix, pause and mute controls on browsers without voice services.
  // Five air bells share the same valve. The heavier reeds start later,
  // and the higher bells lose pressure first as the valve closes.
  function railHorn(data, rate, random) {
    const bells = [
      [184.7, 1, 0.041, 0.832],
      [220.4, 0.86, 0.028, 0.808],
      [277.6, 0.71, 0.019, 0.783],
      [329.2, 0.59, 0.011, 0.761],
      [370.8, 0.44, 0.015, 0.738]
    ]
    for (const [hz, weight, delay, release] of bells) {
      let phase = 0,
        flutter = 0
      for (let i = floor(delay * rate); i < data.length; i++) {
        const t = i / rate,
          age = t - delay
        const pressure = step(0, 0.068, age) * step(release + 0.118, release, t)
        flutter += 0.019 * (random() - flutter)
        const wander = 0.0027 * sin(31 * t + hz) + 0.0016 * sin(56 * t + hz * 0.24) + 0.011 * flutter
        const pitch = 1 - 0.056 * exp(-age * 68) - 0.036 * step(release, release + 0.163, t) + wander
        phase += (TAU * hz * pitch) / rate
        // Brass harmonics build as the air column fills, then ring down.
        const f = sin(phase),
          c = 2 * cos(phase),
          second = f * c,
          third = second * c - f
        const fourth = third * c - second,
          fifth = fourth * c - third,
          sixth = fifth * c - fourth
        const body = f + 0.69 * second + 0.48 * third + 0.23 * fourth
        const bite = 0.29 * fifth + 0.192 * sixth + 0.14 * (sixth * c - fifth)
        const ring = exp(-max(0, t - release) * 26) * step(0, 0.034, age)
        data[i] += weight * (0.134 * ring * f + pressure * (body + pressure * bite) * (0.89 + 0.17 * flutter))
      }
    }
    // The initial air rush and the short returns off the viaduct are
    // part of the sample, so a passing train uses a single source node.
    let slow = 0,
      fast = 0
    for (let i = 0; i < data.length; i++) {
      const t = i / rate,
        n = random()
      slow += 0.057 * (n - slow)
      fast += 0.57 * (n - fast)
      const hiss = 0.42 * exp(-t * 19) + 0.101 * step(0.89, 0.72, t) + 0.22 * exp(-abs(t - 0.817) * 27)
      const direct = Math.tanh(data[i] * 0.57) + (fast - slow) * hiss * step(0, 0.009, t)
      const early = i >= 1696 ? data[i - 1696] : 0,
        late = i >= 3104 ? data[i - 3104] : 0
      data[i] = (direct + 0.194 * early + 0.106 * late) * step(1.19, 1.025, t)
    }
  }
  function streetSample(k, voice) {
    let seed = 441 + k
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0
      return seed / 2147483648
    }
    if (voice) {
      // Glottal pulses through four moving vocal resonances. The opening
      // breath, vowel and closing glide differ for "hey", "whoa" and "oi".
      const [f0, start, open, end] = [
        [245, [590, 1630, 2440], [776, 1920, 2730], [312, 2410, 2980]],
        [182, [312, 675, 2080], [697, 1070, 2470], [333, 746, 2220]],
        [301, [592, 940, 2610], [747, 1040, 2830], [382, 2550, 3170]]
      ][k]
      const banks = [90, 128, 175, 235].map((w, j) => ({
        a: 0,
        b: 0,
        r: exp((-PI * w) / rate),
        amp: [1, 0.66, 0.31, 0.12][j]
      }))
      let phase = 0,
        drift = 0
      for (let i = 0; i < data.length; i++) {
        const t = i / rate,
          u = t / duration
        drift = 0.975 * drift + 0.025 * random()
        const pitch =
          f0 * (0.79 + 0.51 * step(0.043, 0.32, u) - 0.62 * step(0.36, 0.968, u) + 0.11 * drift + 0.018 * sin(39 * t))
        phase = (phase + pitch / rate) % 1
        const breath = step(0, 0.045, u) * step(0.26, 0.063, u)
        const gate = step(k === 0 ? 0.027 : 0, 0.149, u) * step(0.995, 0.52, u)
        const excitation =
          gate * ((phase < 0.49 ? sin((phase * TAU) / 0.49) : 0) + 0.039 * random()) +
          breath * random() * (k === 0 ? 0.55 : 0.082)
        let v = 0
        for (let j = 0; j < banks.length; j++) {
          const b = banks[j]
          const freq = j === 3 ? 3570 : mix(mix(start[j], open[j], step(0.053, 0.33, u)), end[j], step(0.39, 0.87, u))
          const y = excitation * (1 - b.r) + 2 * b.r * cos((TAU * freq) / rate) * b.a - b.r * b.r * b.b
          b.b = b.a
          b.a = y
          v += y * b.amp
        }
        data[i] = v + 0.022 * breath * random()
      }
    } else if (k === 0) {
      railHorn(data, rate, random)
    } else {
      const pipes = k === 1 ? [405, 506] : [293, 369]
      const phases = pipes.map(() => 0)
      for (let i = 0; i < data.length; i++) {
        const t = i / rate,
          u = t / duration,
          flutter = 0.004 * sin(35 * t) + 0.004 * random()
        const gate = (a, b) => step(a, a + 0.03, t) * step(b + 0.055, b, t)
        const air = gate(0, k === 1 ? 0.386 : 0.625)
        let v = 0.055 * random()
        for (let j = 0; j < pipes.length; j++) {
          const f = pipes[j] * (1 + flutter - 0.034 * (1 - air))
          const a = (phases[j] += (TAU * f) / rate)
          v +=
            (sin(a) +
              0.57 * sin(a * 2) +
              0.296 * sin(a * 3) +
              0.23 * sin(a * 4) +
              0.139 * sin(a * 6) +
              0.057 * sin(a * 9)) /
            (1 + j * 0.28)
        }
        data[i] = air * Math.tanh(0.794 * v) * (0.76 + 0.24 * u)
      }
    }
    let peak = 0
    for (let i = 0; i < data.length; i++) peak = max(peak, abs(data[i]))
    const scale = (voice ? 0.44 : k === 0 ? 0.293 : 0.216) / peak
    for (let i = 0; i < data.length; i++) data[i] *= scale
  }
  // Short mono sources. Spatial gain, filtering and pitch are applied by
  // the same live pass model as the train, after synthesis.
  function encounterSample(kind) {
    let seed = 883,
      phase = 0,
      lo = 0,
      hi = 0,
      peak = 0
    const noise = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0
      return seed / 2147483648
    }
    const bubbles = Array.from({ length: kind === 'plume' ? 17 : 8 }, () => [
      (noise() + 1) * duration * 0.36,
      510 + (1 + noise()) * 470
    ])
    for (let i = 0; i < data.length; i++) {
      const t = i / rate,
        u = t / duration,
        n = noise()
      lo += (n - lo) * 0.024
      hi += (n - hi) * 0.26
      let x = 0
      if (kind === 'fog') {
        // Two slightly mistuned low reeds, their overtones and a long
        // harbour reflection keep the bass audible on small speakers.
        const breath = step(0, 0.13, t) * step(1.07, 0.841, t)
        phase += (TAU * (91.7 + 4.1 * breath + 0.43 * sin(t * 18) + lo)) / rate
        for (const ratio of [1, 1.476]) {
          const a = phase * ratio
          x += sin(a) + 0.53 * sin(2 * a + 0.27) + 0.28 * sin(3 * a) + 0.115 * sin(5 * a) + 0.079 * sin(7 * a)
        }
        x = breath * (Math.tanh(x * 0.69) + 0.21 * lo) + 0.193 * (data[i - 5919] || 0) + 0.104 * (data[i - 8267] || 0)
      } else if (kind === 'wingsail') {
        // Air over a tensioned leading edge. A brief fabric ripple
        // follows the rush of the nose. Pitch shift comes from the pass.
        const rush = step(0.006, 0.157, t) * step(0.932, 0.417, t)
        phase += (TAU * (239 + 92 * step(0.15, 0.418, t) - 64 * step(0.46, 0.77, t) + 21 * hi)) / rate
        const rattle = step(0.088, 0.191, t) * step(0.713, 0.327, t) * (0.57 + 0.42 * sin(t * 146 + cos(t * 56)))
        x =
          rush * (3.24 * lo + 0.937 * hi + 0.167 * sin(phase) + 0.119 * sin(phase * 3) + 0.108 * sin(4.04 * phase)) +
          rattle * (0.46 * n + 0.36 * hi)
      } else if (kind === 'raptor') {
        const v = step(0.03, 0.177, t),
          end = step(0.224, 0.586, t)
        phase += (TAU * (1149 + 803 * v - 1174 * end + 73 * sin(83 * t) + 34 * hi)) / rate
        const cry = step(0.005, 0.082, t) * step(0.617, 0.326, t)
        x =
          cry * (0.639 * sin(phase) + 0.176 * sin(2 * phase + 0.37) + 0.183 * hi) * (0.87 + 0.13 * sin(137 * t)) +
          step(0.2, 0.476, t) * step(0.73, 0.52, t) * (1.402 * lo + 0.417 * hi) +
          0.177 * (data[i - 4019] || 0)
      } else if (kind === 'gull') {
        const v = t < 0.445 ? t / 0.445 : (t - 0.445) / 0.245
        const f = (t < 0.445 ? 1 : 0.79) * (1230 + 239 * step(0, 0.18, v) - 598 * step(0.16, 1, v) + 43 * sin(57 * t))
        phase += (TAU * f) / rate
        x =
          step(0, 0.117, v) *
          step(1, 0.533, v) *
          (0.63 * sin(phase) + 0.233 * sin(2 * phase) + 0.11 * sin(3 * phase) + 0.145 * hi)
      } else if (kind === 'porpoise') {
        // A short rising chirrup, with an accelerating train of clicks
        // audible below the splash as the animal rolls over and dives.
        const call = step(0.031, 0.117, t) * step(0.361, 0.238, t)
        const f = 1054 + 857 * step(0.083, 0.344, t) + 87 * sin(49 * t)
        phase += (TAU * (f + 39 * lo)) / rate
        const clicks = step(0.204, 0.337, t) * step(0.639, 0.466, t) * max(0, cos(TAU * t * (9 + 14 * t))) ** 7
        x =
          call * (0.691 * sin(phase) + 0.17 * sin(phase * 2) + 0.407 * hi) +
          clicks * (1.13 * hi + 0.253 * sin(phase)) +
          step(0.003, 0.04, t) * step(0.473, 0.05, t) * (3.14 * lo + 1.041 * hi)
      } else if (kind === 'surfer') {
        // A rounded, pitched whoop. The mouth opens at the peak before the
        // voice drops back into the wash from a hand hitting the water.
        const open = step(0.041, 0.22, t) * step(0.457, 0.268, t)
        const breath = step(0.017, 0.089, t) * step(0.512, 0.256, t)
        phase += (TAU * (207 + 147 * step(0, 0.194, t) - 124 * step(0.204, 0.475, t) + 5 * sin(t * 51) + 9 * lo)) / rate
        const throat =
          sin(phase) +
          (0.48 + 0.23 * open) * sin(phase * 2 + 0.16) +
          open * (0.237 * sin(phase * 3 + 0.32) + 0.154 * sin(phase * 4)) +
          0.069 * sin(phase * 7)
        x =
          breath * (Math.tanh(0.817 * throat) + 0.218 * hi) +
          0.142 * (data[i - 3173] || 0) +
          step(0.205, 0.254, t) * step(0.695, 0.284, t) * (0.827 * lo + 0.269 * hi)
      } else if (kind === 'rival') {
        // An in-lane kart blips the throttle, then unloads the chain.
        const push = step(0, 0.22, t) * step(0.51, 0.26, t),
          clutch = step(0.28, 0.31, t) * step(0.52, 0.34, t)
        phase += (TAU * (149 + 46 * push - 13 * clutch + 4 * sin(t * 42) + lo * 9)) / rate
        const pipe = sin(phase) + 0.56 * sin(2 * phase) + 0.52 * sin(3 * phase + 0.48) + 0.18 * sin(8 * phase)
        x =
          (0.71 + 0.28 * push) * (Math.tanh(0.71 * pipe) + 1.17 * lo + 0.42 * hi) +
          clutch * (0.96 * hi + 0.16 * sin(6.31 * phase))
      } else if (kind === 'prop') {
        const rev = 49.3 + 2.64 * u + 1.11 * sin(t * 13)
        phase += (TAU * (rev + lo * 3)) / rate
        const blades = 0.5 + 0.5 * cos(phase * 2)
        const engine =
          sin(phase) +
          0.52 * sin(phase * 2) +
          0.41 * sin(phase * 4) +
          0.24 * sin(phase * 7) +
          0.197 * sin(phase * 11) +
          0.128 * sin(phase * 17)
        x =
          Math.tanh(0.77 * engine) +
          0.94 * lo +
          0.34 * hi +
          blades ** 3 * (0.58 * hi + 0.43 * sin(phase * 3) + 0.183 * sin(phase * 19))
      } else {
        // In-lane marine contact. A jellybell flexes, two front flippers
        // cup water, or a broad wing displaces a deeper sheet of water.
        const ray = kind === 'glide',
          bell = kind === 'plume'
        const stroke = sin(PI * u * (ray ? 1 : 2)) ** 2
        const pulse = bell ? step(0, 0.16, u) * step(0.89, 0.26, u) : stroke
        const hz = bell ? 426 + 74 * pulse : ray ? 186 - 81 * u : 211 + 35 * pulse
        phase += (TAU * (hz + lo * 39)) / rate
        x = lo * (ray ? 5.64 : 3.27) * (0.22 + pulse) + hi * 0.36 * pulse
        x += pulse * (0.25 * sin(phase) + 0.14 * sin(2.02 * phase)) * (bell ? 0.68 : 1)
        if (ray) {
          // The fin's leading edge pushes a short pressure wave before
          // the slower stroke. Keep a little of its texture on phone speakers.
          const ripple = step(0.003, 0.057, t) * step(0.341, 0.077, t)
          x += ripple * (1.63 * lo + 0.25 * hi + 0.183 * sin(phase * 2.03) + 0.093 * sin(phase * 3.08))
        }
        for (const [start, freq] of bubbles) {
          const a = t - start
          if (a > 0 && a < 0.087)
            x +=
              (ray ? 0.24 : bell ? 0.68 : 0.42) * sin(TAU * freq * a * (1 + 2 * a)) * exp(-65 * a) * step(0, 0.003, a)
        }
        x += 0.22 * (data[i - 2730] || 0)
      }
      const sample = x * step(0, kind === 'prop' ? 0.058 : 0.021, t) * step(1, 0.764, u)
      data[i] = sample
      peak = max(peak, abs(sample))
    }
    const gain =
      {
        fog: 0.312,
        gull: 0.16,
        prop: 0.262,
        wingsail: 0.218,
        raptor: 0.158,
        rival: 0.21,
        glide: 0.235,
        paddle: 0.221,
        plume: 0.19,
        porpoise: 0.185,
        surfer: 0.204
      }[kind] / peak
    for (let i = 0; i < data.length; i++) data[i] *= gain
  }
  // A short clutch closes on two teeth when a cell is ready. Firing
  // it opens into three seconds of pressure and a soft bypass release.
  // The stereo cue carries air and pressure. The ride supplies the motor.
  function thrust(charged) {
    const n = data.length / (charged ? 1 : 2)
    let seed = 78423,
      bass = 0,
      body = 0,
      mist = 0,
      left = 0,
      right = 0,
      phase = 0
    // Move the vent resonance through the spectrum with the throttle.
    let d1 = 0,
      d2 = 0,
      v1 = 0,
      v2 = 0
    function rush(x, hz) {
      const y = 0.079 * (x - d2) + 1.842 * cos((TAU * hz) / rate) * v1 - 0.848241 * v2
      d2 = d1
      d1 = x
      v2 = v1
      v1 = y
      return y
    }
    function noise() {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0
      return seed / 2147483648
    }
    for (let i = 0; i < n; i++) {
      const t = i / rate,
        x = noise()
      bass += 0.012 * (x - bass)
      body += 0.072 * (x - body)
      mist += 0.283 * (x - mist)
      const grain = mist - body,
        press = body - bass
      if (charged) {
        const a = max(0, t - 0.132),
          latch = step(0.132, 0.134, t) * exp(-44 * a)
        const snap = step(0, 0.003, t) * exp(-48 * t)
        const spin = step(0.007, 0.106, t) * step(0.18, 0.116, t)
        const contact = sin(TAU * (108 * a + 1.03 * (1 - exp(-123 * a))))
        const clutch = rush(x, 401 + 669 * step(0.034, 0.171, t))
        data[i] =
          step(duration, 0.21, t) *
          (snap * (0.63 * press + 0.221 * grain + 0.15 * sin(TAU * (109 * t + 1.17 * (1 - exp(-89 * t))))) +
            latch * (1.03 * press + 0.203 * grain + 0.098 * x + 0.351 * contact) +
            spin * (0.201 * clutch + 0.224 * press + 0.064 * sin(TAU * (104 * t + 780 * t * t))))
        continue
      }
      const start = step(0, 0.021, t),
        hit = step(0.068, 0.109, t) * step(0.39, 0.106, t)
      const intake = start * step(0.17, 0.066, t),
        load = step(0.071, 0.493, t) * step(3.062, 2.893, t)
      const vent = step(2.899, 3.023, t) * step(duration, 3.023, t)
      const sweep = step(0, 0.101, t) * step(0.55, 0.102, t)
      const air = rush(x, 184 + 1830 * sweep + 473 * load + 427 * vent)
      const drive = 47 + 34 * load + 6 * sin(t * 0.94) + 1.2 * sin(19 * t) + 43 * bass
      phase += (TAU * drive) / rate
      const rotor = sin(phase) + 0.54 * sin(2 * phase + 0.21) + 0.32 * sin(3 * phase) + 0.19 * sin(5 * phase)
      const thump = sin(TAU * (47 * t - 3.1 * exp(-27 * max(0, t - 0.07))))
      const fleck = 0.611 + 0.238 * sin(phase * 3.09) + 0.094 * sin(t * 46.3) + 0.132 * sin(t * 28.7)
      const wake = load * (0.227 * bass + fleck * (0.266 * press + 0.079 * grain + 0.068 * air))
      const impulse =
        intake * (0.321 * press + 0.081 * grain) +
        hit * (0.247 * thump + 1.17 * bass + 0.54 * press + 0.165 * grain) +
        sweep * 0.354 * air
      const release = vent * (0.246 * press + 0.09 * grain + 0.212 * air + 0.35 * bass + 0.019 * rotor)
      const center = Math.tanh(impulse + wake + release)
      const stream = 0.043 * intake + 0.156 * hit + 0.048 * sweep + 0.066 * vent + 0.069 * load * fleck
      const l = noise(),
        r = noise()
      left += 0.113 * (l - left)
      right += 0.113 * (r - right)
      const width = 0.413 + 0.36 * hit + 0.148 * vent
      const pan = 0.28 * sin(6.4 * t + 0.51 * sin(t * 13)) + 0.56 * intake - 0.439 * hit
      data[i] = center + stream * (1 - pan) * (width * l + (1 - width) * left)
      data[i + n] = center + stream * (1 + pan) * (width * r + (1 - width) * right)
    }
  }
  function instrument(key) {
    const len = duration,
      y = data
    let seed = 4351 + y.length,
      air = 0
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0
      return seed / 2147483648
    }
    for (let i = 0; i < y.length; i++) {
      const t = i / rate,
        x = rand(),
        a = TAU * t
      air += 0.43 * (x - air)
      let z = 0
      if (key === 'brush') {
        z = (x - air) * exp(-38 * t) * (1 + 0.43 * sin(842 * t)) + 0.083 * sin(a * 6180) * exp(-123 * t)
      } else if (key === 'glass') {
        const f = 440 * a
        z =
          (0.83 * sin(f) +
            0.14 * sin(2.005 * f) * exp(-t * 8) +
            0.27 * sin(2.704 * f) * exp(-t * 41) +
            0.16 * sin(1.003 * f)) *
          exp(-7 * t)
      } else if (key === 'chime') {
        const f = 440 * a - 0.169 * exp(-92 * t)
        z =
          step(0, 0.004, t) *
          exp(-9 * t) *
          (0.82 * sin(f + 0.47 * exp(-33 * t) * sin(f * 3.01)) +
            0.26 * sin(f * 2.009) +
            0.127 * sin(f * 4.83) * exp(-32 * t) +
            0.141 * air * exp(-143 * t))
      } else if (key === 'slap') {
        // Water closes behind the board, then spray reaches the listener.
        const snap = step(0, 0.006, t) * exp(-29 * t),
          spray = step(0.007, 0.088, t) * exp(-10 * t)
        const board = sin(TAU * (72 * t + 0.91 * (1 - exp(-77 * t))))
        z = snap * (0.891 * board + 0.171 * x) + spray * (1.33 * air + 0.18 * x) + 0.156 * (y[i - 687] || 0)
      } else z = (0.94 * air + 0.06 * x) * (0.44 + 0.56 * sin(16 * t) ** 2) * step(0, 0.096, t) * exp(-t * 5)
      y[i] = z * step(0, 0.002, t) * step(len, len * 0.78, t)
    }
    if (key === 'pearls') {
      // The closest bubbles resonate longest. Smaller ones trail the rider.
      for (let j = 0; j < 24; j++) {
        const u = 0.5 + 0.5 * rand(),
          start = floor(u * u * 0.34 * rate),
          f = (370 + 630 * u) * (1 + 0.45 * rand())
        for (let i = 0; i < 0.111 * rate; i++) {
          const t = i / rate
          y[start + i] += 0.289 * step(0, 0.004, t) * sin(TAU * f * t * (1 + 2.1 * t)) * exp(-(49 + 43 * u) * t)
        }
      }
    }
  }
  if (name === 'charged' || name === 'surge') thrust(name === 'charged')
  else if (name.startsWith('coin')) mint(+name.at(-1))
  else if (name.startsWith('call') || name.startsWith('horn')) streetSample(+name.at(-1), name.startsWith('call'))
  else if (rate === 32000) encounterSample(name)
  else instrument(name)
  return data
}

export const audio = (() => {
  let ambience,
    fieldLevel,
    ctx,
    mixBus,
    musicBus,
    filter,
    music = false,
    echo,
    noise,
    effects,
    band,
    tick = 0,
    when = 0,
    wind,
    gust,
    surface,
    surfaceGain,
    active = false,
    prev = -1
  let chords = scoreChords,
    performanceTrack
  const held = []
  let bandDelay, pump, drums, scoreFilter, feedback
  let tricks,
    pendingJump = false
  // Each ride has a resonator of its own. The stereo lane positions and
  // all ten recordings can be reused over the whole run.
  let harmony = 0,
    previousHarmony = 0,
    changeAt = 0,
    lastStrike = -1
  const phrase = [2, 0, 1, 3, 2, 4, 3, 5, 4, 2, 3, 1, 0, 2, 4, 3]
  // Promote each prepared clip in place. If the player beats the worker
  // to a sound, render only that one and retain it for the whole run.
  function clip(name) {
    const ready = cueBank.get(name)
    if (ready?.getChannelData) return ready
    const [rate, duration] = cueSpecs[name],
      pcm = ready || cueSample(name, rate, duration)
    const channels = name === 'surge' ? 2 : 1,
      n = pcm.length / channels
    const b = ctx.createBuffer(channels, n, rate)
    for (let i = 0; i < channels; i++) b.getChannelData(i).set(pcm.subarray(i * n, (i + 1) * n))
    cueBank.set(name, b)
    return b
  }
  // The impact may still be playing when the player retries or rewinds.
  let mishap = null
  function stopImpact() {
    const old = mishap
    if (!old) return
    mishap = null
    const now = ctx.currentTime
    old.level.gain.setTargetAtTime(0, now, 0.0055)
    old.source.stop(now + 0.028)
  }
  function impact(rideId, wildIndex = -1) {
    stopImpact()
    if (!ctx || muted) return
    const source = ctx.createBufferSource(),
      level = ctx.createGain()
    const take = (mishap = { source, level })
    source.buffer = clip('fall' + (wildIndex < 0 ? rideId : 10 + wildIndex))
    source.connect(level)
    level.connect(filter)
    source.onended = () => {
      if (mishap === take) mishap = null
      source.disconnect?.()
      level.disconnect?.()
    }
    source.start(ctx.currentTime)
  }
  // Short foreground cues can schedule notes half a second ahead.
  // Cancel the whole phrase on a pause, retry or rewind, including its
  // echo. The playing song has its own resumable clock.
  const notes = new Map()
  function strike(src, level, at) {
    notes.set(src, { level, at })
    src.onended = () => notes.delete(src)
    src.start(at)
  }
  function noteDelay() {
    if (!echo) {
      echo = ctx.createDelay()
      echo.delayTime.value = 0.342
      feedback = ctx.createGain()
      feedback.gain.value = 0.183
      echo.connect(feedback)
      feedback.connect(echo)
      feedback.connect(effects[2])
    }
    return echo
  }
  function endPhrase() {
    const now = ctx.currentTime
    for (const [src, { level, at }] of notes) {
      const gain = level.gain
      if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(now)
      else gain.cancelScheduledValues?.(now)
      if (at >= now) gain.setValueAtTime(0, now)
      else gain.setTargetAtTime(0, now, 0.005)
      src.stop(at >= now ? now : now + 0.026)
    }
    notes.clear()
    if (echo) {
      echo.disconnect?.()
      feedback.disconnect?.()
      echo = feedback = null
    }
  }
  function pickup(t, n, lane, accent = false) {
    const c = chords[t < changeAt ? previousHarmony : harmony]
    const tones = [c[1] + 12, c[2] + 12, c[0] + 24, c[3] + 12, c[4] + 12, c[1] + 24]
    const midi = tones[accent ? 5 : phrase[(n + 2 * harmony) % phrase.length]]
    const fast = t - lastStrike < 0.148,
      src = ctx.createBufferSource(),
      env = ctx.createGain()
    const k = section(D).id
    src.buffer = clip('coin' + k)
    src.playbackRate.value = note(midi) / note(74)
    const volume = (fast ? 0.731 : 1.133) * (n % 4 === 0 ? 1.08 : 0.94) * (k === 5 ? 1.19 : 1)
    env.gain.setValueAtTime(volume, t)
    env.gain.exponentialRampToValueAtTime(0.0001, t + (k === 5 ? 0.96 : fast ? 0.37 : 0.72))
    src.connect(env)
    env.connect(effects[lane + 1])
    if (accent || n % 8 === 7) env.connect(noteDelay())
    strike(src, env, t)
    lastStrike = t
  }
  // Each warning starts once, then follows its source even if the rider
  // dodges or the obstacle leaves the course's active list.
  const passing = new Set()
  let restorePassing = false
  function followSource(sound, now, initial = false) {
    const { h, src, gain, pan, filter, pitch } = sound
    const nose = obstacleS(h),
      dz = nose - D,
      dx = actorX(h, nose) - runner.x
    const distance = sqrt(dx * dx + dz * dz + 2.25)
    const forward = dz / distance,
      side = dx / distance
    // Differentiate the approach curve used by obstacleS. The lane change
    // contributes to receiver velocity along the same line of sight.
    const vehicle = closingSpeed(h, nose)
    const wave = h.id === 5 ? 1480 : 343
    const doppler = clamp(passDoppler(wave, forward, side, vehicle), 0.78, 1.24)
    // Preserve the initial syllable at high closing speeds. Only limit
    // the decay of distance gain. Bearing and Doppler use the true nose.
    const age = max(0, now - sound.start)
    const reach = dz < 0 ? min(distance, 3.2 + 59 * age) : distance
    const level = (0.84 + 0.19 * forward) / sqrt(1 + 0.005 * reach * reach)
    const brightness = (h.id === 5 ? 0.35 : 1) * (2850 + 4750 * step(-1, 0.35, forward))
    function target(param, value) {
      if (initial) param.setValueAtTime(value, now)
      else param.setTargetAtTime(value, now, 0.021)
    }
    if (sound.departure) {
      // Continue the same in-lane call after contact. A banking propeller
      // surges during the roll before it falls away from the listener.
      const q = sound.departure,
        t = now - q.at,
        prop = sound.kind === 'prop'
      const cry = sound.kind === 'shout' || sound.kind === 'surfer'
      const bank = prop ? step(0, 0.418, t) * step(0.69, 0.47, t) : cry ? step(0, 0.075, t) * step(0.196, 0.081, t) : 0
      const distance = step(prop ? 0.438 : 0, prop ? 0.863 : 0.428, t)
      target(src.playbackRate, pitch * (1 + 0.218 * bank - 0.217 * distance))
      target(gain.gain, sound.level * (0.732 - 0.59 * distance))
      target(filter.frequency, (h.id === 5 ? 0.35 : 1) * (6980 - 4510 * distance))
      if (pan) target(pan.pan, q.side * 0.774 * step(0, 0.239, t))
      return
    }
    target(src.playbackRate, pitch * doppler)
    target(gain.gain, level * sound.level)
    target(filter.frequency, brightness)
    if (pan) target(pan.pan, h.id === 5 ? (0.89 * dx) / sqrt(dx * dx + 2.25 + 0.015 * dz * dz) : 0.94 * side)
    return pitch * doppler
  }
  // Individual levels for the recorded pressure and register of each
  // call. The high, narrow bird calls carry further than fin strokes.
  const warningLevel = {
    shout: 1.04,
    surfer: 1.21,
    prop: 1.46,
    wingsail: 1.83,
    raptor: 0.779,
    gull: 0.791,
    rival: 1.733,
    fog: 1.18,
    paddle: 1.76,
    glide: 1.937,
    plume: 1.947,
    porpoise: 1.47
  }
  function playStreet(h, voice, kind, age = 0) {
    const src = ctx.createBufferSource(),
      gain = ctx.createGain(),
      filter = ctx.createBiquadFilter()
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null
    src.buffer = clip(
      warningLengths[kind] ? kind : voice ? 'call' + mod(floor(h.s / 5), 3) : 'horn' + (h.id === 0 ? 0 : h.bus ? 2 : 1)
    )
    filter.type = 'lowpass'
    src.connect(filter)
    filter.connect(gain)
    gain.connect(pan || mixBus)
    if (pan) pan.connect(mixBus)
    const pitch = voice
      ? (h.shoutPitch ??= 0.92 + 0.156 * Math.random())
      : warningLengths[kind]
        ? 0.945 + 0.016 * (h.variant ?? 3)
        : 1
    const level = warningLevel[kind] ?? (h.id === 0 ? 1.248 : 1.313)
    const sound = { h, src, gain, pan, filter, pitch, kind, level, start: ctx.currentTime - age }
    const now = ctx.currentTime,
      offset = age * followSource(sound, now, true)
    if (offset >= src.buffer.length / src.buffer.sampleRate) return
    if (offset) gain.gain.setValueAtTime(0, now)
    passing.add(sound)
    src.onended = () => passing.delete(sound)
    src.start(now, offset)
  }
  function resumeStreet() {
    // A save can land between the warning trigger and the vehicle. Resume
    // only an existing call in our lane. City sirens have their own clock.
    restorePassing = false
    for (const h of hazardList()) {
      const stamp = h.beep ?? h.call
      if (stamp === undefined || stamp > elapsed || h.hit || h.s <= D || isCityScenario(h)) continue
      const kind = signalFor(h)
      if (!kind || obstacleS(h) - D > warningRange(kind) || !occupiesLane(h)) continue
      if (!Array.from(passing).some(q => q.h === h)) playStreet(h, kind === 'shout', kind, elapsed - stamp)
    }
  }
  function stopStreet() {
    restorePassing = true
    const now = ctx.currentTime
    for (const { src, gain } of passing) {
      gain.gain.setTargetAtTime(0, now, 0.009)
      src.stop(now + 0.054)
    }
    passing.clear()
  }
  // Keep a short log of actual note attacks. During a save, read the same
  // PCM in reverse along the camera's eased curve, with the original pan,
  // chord changes, mutes, pitch bends and stereo lead responses.
  const played = [],
    bandVoices = new Set()
  let reverse
  function hushBand() {
    const now = ctx.currentTime
    for (const src of bandVoices) {
      if (src.beat) {
        const offset = src.offset + max(0, now - src.at)
        if (offset < src.beat.span) held.push({ beat: src.beat, offset })
      }
      src.stop(now + 0.026)
    }
    bandVoices.clear()
    musicBus.gain.setTargetAtTime(0, now, 0.008)
    pump.gain.cancelScheduledValues?.(now)
    pump.gain.setValueAtTime(1, now)
    if (reverse) {
      reverse.gain.setTargetAtTime(0, now, 0.009)
      reverse.src.stop(now + 0.037)
      reverse = null
    }
  }
  function runTape(offset) {
    const now = ctx.currentTime,
      a = reel.frames[reel.stop],
      b = reel.frames.at(-1)
    if (!a || !b || offset >= rewindDuration) return
    const rate = 22050,
      n = Math.ceil(rewindDuration * rate),
      track = ctx.createBuffer(2, n, rate)
    const left = track.getChannelData(0),
      right = track.getChannelData(1)
    const cursor = new Float32Array(n)
    for (let i = 0; i < n; i++) cursor[i] = mix(b.elapsed, a.elapsed, step(0.12, rewindDuration, i / rate))
    for (const p of played) {
      if (p.start >= b.elapsed || p.end < a.elapsed) continue
      const samples = p.buffer.getChannelData(0),
        hz = p.buffer.sampleRate * p.pitch
      const stereo = p.stereo && p.buffer.getChannelData(1)
      const gain = p.level,
        pan = p.side * 0.78,
        lg = sqrt(0.5 - 0.5 * pan),
        rg = sqrt(0.5 + 0.5 * pan)
      for (let i = 0; i < n; i++) {
        const t = cursor[i]
        if (t > p.end) continue
        if (t < p.start) break
        const x = (t - p.start) * hz,
          j = floor(x)
        if (j + 1 >= samples.length) continue
        const y = mix(samples[j], samples[j + 1], x - j) * gain
        if (stereo) {
          left[i] += y
          right[i] += mix(stereo[j], stereo[j + 1], x - j) * gain
        } else {
          const release = step(0, 0.012, p.end - t)
          left[i] += lg * y * release
          right[i] += rg * y * release
        }
      }
    }
    let l = 0,
      r = 0,
      phase = 0
    const wash = noise.getChannelData(0)
    for (let j = 0; j < n; j++) {
      const t = j / rate,
        u = t / rewindDuration,
        gate = step(0.031, 0.23, t) * step(rewindDuration, rewindDuration - 0.088, t)
      const pull = sin(PI * u),
        a = 0.31 + 0.37 * pull
      phase += (TAU * (64 + 167 * pull + 28 * u)) / rate
      const hum = 0.076 * pull * sin(phase)
      l += a * (left[j] - l)
      r += a * (right[j] - r)
      left[j] = gate * 0.77 * Math.tanh(l + hum + 0.045 * wash[j])
      right[j] = gate * 0.77 * Math.tanh(r + hum + 0.045 * wash[j + 261])
    }
    const src = ctx.createBufferSource(),
      amp = ctx.createGain()
    src.buffer = track
    src.connect(amp)
    amp.connect(filter)
    amp.gain.value = 0
    amp.gain.setTargetAtTime(1.09, now, 0.011)
    src.start(now, offset)
    reverse = { src, gain: amp.gain }
  }
  function rejoin() {
    // Restore the precise beat that was playing at the saved position.
    // The rendered buffer already contains the original speed and mix.
    const anchor =
      played.findLast(p => p.start <= elapsed) || (performanceTrack && played[0]?.stereo ? played[0] : null)
    held.length = 0
    when = ctx.currentTime + 0.019
    if (anchor?.stereo && performanceTrack) {
      performanceTrack.seek(anchor)
      tick = anchor.tick + 4
      const offset = max(0, elapsed - anchor.start)
      if (offset < anchor.span) held.push({ beat: anchor, offset })
      played.length = played.indexOf(anchor) + 1
      previousHarmony = harmony = anchor.chord
      changeAt = when
    } else {
      played.length = 0
      tick = floor(max(0, anchor?.tick ?? tick) / 16) * 16
    }
    lastLink = lastCompass = lastStrike = -1
    if (!muted && !stalled()) tone(ctx.currentTime, 52, 0.196, 0.145, 'sine', 113, false, 0, 0.023)
  }
  function playNote(t, key, level, pitch = 1, side = 0, send = false, gate = 0) {
    // A player can start before the title worker is finished. Let each
    // section of the band enter on its next beat without blocking a frame.
    if (music && scoreLengths[key] && !cueBank.has(key)) return
    const src = ctx.createBufferSource(),
      amp = ctx.createGain()
    src.buffer = clip(key)
    src.playbackRate.value = pitch
    amp.gain.value = level
    src.connect(amp)
    const percussion =
      key === 'floorKick' || key === 'clap' || key === 'hat' || key === 'openHat' || key === 'tom' || key === 'rim'
    amp.connect((music ? (percussion ? drums : band) : effects)[side + 1])
    if (send) amp.connect(music ? bandDelay : noteDelay())
    if (music) {
      const start = elapsed + t - ctx.currentTime
      const whole = src.buffer.length / src.buffer.sampleRate / pitch,
        span = gate ? min(gate, whole) : whole
      if (span < whole) {
        amp.gain.setValueAtTime(level, t + max(0.001, span - 0.026))
        amp.gain.exponentialRampToValueAtTime(0.0001, t + span)
      }
      if (reel.left) {
        while (played.length && (played[0].start < elapsed - 5.56 || played.length > 299)) played.shift()
        played.push({ buffer: src.buffer, start, end: start + span, level, pitch, side, tick: tick - 1 })
      }
      bandVoices.add(src)
      src.onended = () => bandVoices.delete(src)
      src.start(t)
      if (span < whole) src.stop(t + span + 0.002)
      return
    }
    strike(src, amp, t)
  }
  function spread(bus, amount) {
    // Share the three image positions between notes and coin streaks.
    return lanes.map(side => {
      if (!side || !ctx.createStereoPanner) return bus
      const p = ctx.createStereoPanner()
      p.pan.value = amount * side
      p.connect(bus)
      return p
    })
  }
  let waiting = null,
    missedStart = false
  function stalled() {
    return ctx.state === 'suspended' || ctx.state === 'interrupted'
  }
  function windNoise(device) {
    const b = device.createBuffer(1, 2 * device.sampleRate, device.sampleRate),
      n = b.getChannelData(0)
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1
    return b
  }
  // The first device query can hold the browser for several refreshes.
  // Ask during loading. Leave the context silent until a real gesture,
  // and retry there if the browser requires a gesture for construction.
  function prime() {
    const Device = window.AudioContext || window.webkitAudioContext
    if (!Device || waiting || ctx) return
    try {
      waiting = new Device()
      if (waiting.state === 'running') waiting.suspend().catch(() => {})
      noise = windNoise(waiting)
    } catch {}
  }
  function open() {
    try {
      if (!ctx) {
        ctx = waiting && waiting.state !== 'closed' ? waiting : new (window.AudioContext || window.webkitAudioContext)()
        waiting = null
        // Reserve the master for exceptional sums. The ordinary kick,
        // warning and impact peaks stay below the start of the knee.
        const master = ctx.createDynamicsCompressor()
        master.threshold.value = -4.8
        master.knee.value = 2.6
        master.ratio.value = 12
        master.attack.value = 0.001
        master.release.value = 0.073
        master.connect(ctx.destination)
        mixBus = ctx.createGain()
        mixBus.gain.value = muted ? 0 : 0.5
        mixBus.connect(master)
        fieldLevel = ctx.createGain()
        fieldLevel.gain.value = 1.57
        fieldLevel.connect(mixBus)
        ambience = createAmbience(ctx, fieldLevel)
        filter = ctx.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.value = 14800
        filter.connect(mixBus)
        tricks = createTrickAudio(ctx, filter, clip)
        drive = createDriveAudio(ctx, filter, clip)
        scoreFilter = ctx.createBiquadFilter()
        scoreFilter.type = 'lowpass'
        scoreFilter.frequency.value = 16800
        scoreFilter.connect(mixBus)
        musicBus = ctx.createGain()
        musicBus.connect(scoreFilter)
        pump = ctx.createGain()
        pump.connect(musicBus)
        band = spread(pump, 0.891)
        drums = spread(musicBus, 0.45)
        effects = spread(filter, 0.43)
        // Notes and their delay return use the same music clock.
        bandDelay = ctx.createDelay()
        bandDelay.delayTime.value = 45 / scoreTempo(startSpeed, 0)
        const tape = ctx.createBiquadFilter(),
          back = ctx.createGain()
        tape.type = 'lowpass'
        tape.frequency.value = 3720
        back.gain.value = 0.266
        bandDelay.connect(tape)
        tape.connect(back)
        back.connect(bandDelay)
        back.connect(band[2])
        for (const key of cueBank.keys())
          if (!scoreLengths[key] && !key.startsWith('fall') && !key.startsWith('move') && !key.startsWith('drive'))
            clip(key)
        if (noise?.sampleRate !== ctx.sampleRate) noise = windNoise(ctx)
        let w = ctx.createBufferSource()
        w.buffer = noise
        w.loop = true
        wind = ctx.createBiquadFilter()
        wind.type = 'lowpass'
        gust = ctx.createGain()
        gust.gain.value = 0
        w.connect(wind)
        wind.connect(gust)
        gust.connect(mixBus)
        w.start()
        surface = ctx.createBiquadFilter()
        surface.type = 'bandpass'
        surfaceGain = ctx.createGain()
        surfaceGain.gain.value = 0
        w.connect(surface)
        surface.connect(surfaceGain)
        surfaceGain.connect(mixBus)
        // A device can become available partway through a run. Start the
        // score for the current ride, without replaying the missed effects.
        if (missedStart) {
          setLive(active, true)
          missedStart = false
          if (line.surge) surgeAt = max(0, elapsed - (boostSeconds - line.surge))
        }
      }
      if (stalled()) ctx.resume()?.catch(() => {})
    } catch (e) {
      ctx = null
    }
  }
  function tone(t, f, d, v, wave = 'sine', end = 0, del = false, cut = 0, attack = 0.008) {
    if (!ctx) return
    let osc = wave === 'noise' ? ctx.createBufferSource() : ctx.createOscillator(),
      env = ctx.createGain()
    if (wave === 'noise') osc.buffer = noise
    else {
      osc.type = wave
      osc.frequency.setValueAtTime(f, t)
      if (end) osc.frequency.exponentialRampToValueAtTime(end, t + d)
    }
    env.gain.setValueAtTime(0.0001, t)
    env.gain.exponentialRampToValueAtTime(v, t + attack)
    env.gain.exponentialRampToValueAtTime(0.0001, t + d)
    if (cut) {
      let fl = ctx.createBiquadFilter()
      fl.type = cut > 0 ? 'lowpass' : 'highpass'
      fl.frequency.setValueAtTime(abs(cut), t)
      if (cut > 0) fl.frequency.exponentialRampToValueAtTime(max(100, cut * 0.23), t + d)
      osc.connect(fl)
      fl.connect(env)
    } else osc.connect(env)
    env.connect(filter)
    if (del) env.connect(noteDelay())
    strike(osc, env, t)
    osc.stop(t + d + 0.01)
  }
  function note(n) {
    return 440 * 2 ** ((n - 69) / 12)
  }
  // The band stays on one continuous clock for the whole run.
  function stepTime() {
    // Slide into and out of the eight-BPM boost over several beats.
    const u = line.surge
    return 15 / scoreTempo(speed, step(0, 1.18, u) * step(boostSeconds, boostSeconds - 1.18, u))
  }
  function playBeat(beat, t, offset = 0) {
    const src = ctx.createBufferSource(),
      amp = ctx.createGain()
    src.buffer = beat.buffer
    amp.gain.value = beat.level
    if (offset > 0) {
      amp.gain.setValueAtTime(0.0001, t)
      amp.gain.setTargetAtTime(beat.level, t, 0.0025)
    }
    src.connect(amp)
    amp.connect(musicBus)
    src.beat = beat
    src.at = t
    src.offset = offset
    if (reel.left) {
      const previous = played.at(-1)
      beat.start = elapsed + t - ctx.currentTime - offset
      if (previous && previous !== beat && abs(beat.start - previous.start - previous.span) < 0.004)
        beat.start = previous.start + previous.span
      beat.end = beat.start + beat.buffer.duration
    }
    bandVoices.add(src)
    src.onended = () => bandVoices.delete(src)
    src.start(t, offset)
    previousHarmony = harmony
    harmony = beat.chord
    changeAt = t
    return beat.span - offset
  }
  function recordedBar(now, sec) {
    if (when < now) when = now + 0.012
    // Schedule the whole paused queue in order. Another pause may arrive
    // before even the first of these sources has started.
    while (held.length || when < now + 0.214) {
      if (held.length) {
        const { beat, offset } = held.shift()
        when += playBeat(beat, when, offset)
        continue
      }
      const beat = performanceTrack.render(tick, sec, 4 * stepTime())
      if (!beat) {
        // A first gesture can arrive before decoding finishes. If decoding
        // is unsupported, allow the procedural band to take over instead.
        if (!recordings.enabled) {
          chords = scoreChords
          performanceTrack = null
          tick = 0
          harmony = previousHarmony = scoreHarmony(scorePart(sec), 0)
        }
        when = now + 0.024
        return
      }
      if (reel.left) {
        while (played.length && played[0].start < elapsed - 5.56) played.shift()
      }
      when += playBeat(beat, when)
      tick += 4
      if (reel.left) played.push(beat)
    }
  }
  function bar(t, i, sec) {
    const part = scorePart(sec),
      bar = floor(i / 16)
    if (!(i % 16)) {
      previousHarmony = harmony
      harmony = scoreHarmony(part, bar)
      changeAt = t
    }
    const dt = stepTime()
    if (!(i % 4)) {
      // A short sidechain envelope keyed by the kick. Engine, animal,
      // pickup and drum transients are on other busses. Let the synths
      // bloom again exactly on the offbeat, even during a speed boost.
      const at = max(ctx.currentTime, t),
        gain = pump.gain
      gain.setValueAtTime(1, max(ctx.currentTime, at - 0.006))
      gain.exponentialRampToValueAtTime(0.341, at + 0.003)
      gain.exponentialRampToValueAtTime(0.446, at + 0.46 * dt)
      gain.exponentialRampToValueAtTime(1, at + 1.912 * dt)
      bandDelay.delayTime.setTargetAtTime(3 * dt, at, 0.59)
    }
    const power = clamp((0.36 * (speed - startSpeed)) / 43 + 0.58 * line.boost + 0.66 * line.thrust)
    scoreStep(playNote, t, i, dt, part, harmony, power, line.thrust, runner.jump > 0.67 || sec.end / speed < 0.51)
    return dt
  }
  // Re-enter at the same point in the thrust envelope after a pause.
  // Fade any prior source out separately so an interruption stays quiet.
  let surgeAt = -10,
    jet,
    drive
  function stopSurge() {
    drive?.stop()
    if (!jet) return
    const now = ctx.currentTime
    jet.gain.setTargetAtTime(0, now, 0.011)
    jet.src.stop(now + 0.068)
    jet = null
  }
  function driveSurge(now, sec = section(D)) {
    if (surgeAt < 0) return 0
    const age = elapsed - surgeAt
    if (age < 0 || age >= cueSpecs.surge[1]) return 0
    if (!jet) {
      const src = ctx.createBufferSource(),
        amp = ctx.createGain()
      src.buffer = clip('surge')
      src.connect(amp)
      amp.connect(filter)
      amp.gain.value = 0
      jet = { src, gain: amp.gain }
      src.onended = () => {
        if (jet?.src === src) {
          jet = null
          surgeAt = -10
        }
      }
      src.start(now, age)
    }
    drive.update(sec, age)
    const pressure = 0.457 + 0.213 * step(0.46, 0.13, age) + 0.153 * step(2.73, 3.09, age)
    const target = pressure * (1 - 0.43 * (skyState.submerged || 0))
    if (jet.target !== target) {
      jet.target = target
      jet.gain.setTargetAtTime(target, now, 0.017)
    }
    return step(0, 0.29, age) * step(3, 2.52, age)
  }
  function update() {
    if (!ctx || !active || muted) return
    // The device clock stands still during a denied resume or a call.
    // Drop stale attacks and rejoin a live Boost at its current age.
    if (stalled()) {
      pendingJump = false
      if (notes.size) endPhrase()
      if (jet) stopSurge()
      return
    }
    const now = ctx.currentTime,
      sec = section(D),
      k = sec.id
    if (restorePassing) resumeStreet()
    for (const sound of passing) followSource(sound, now)
    if (when < now - 0.15) when = now + 0.016
    const p = runner,
      r = p.ride,
      o = posture(D),
      sub = skyState.submerged || 0
    // The lens crossing opens and closes the underwater mix. The depth
    // of the rider then shades it through rises, dives and the Lost Hull.
    const depth = k === 5 ? step(0, 10, height(sec.track.dive - 5) - height(D) - 1.64 * p.jump + 0.68 * p.low - 1) : 0
    if (k !== prev) {
      gust.gain.setTargetAtTime([0.013, 0.156, 0.061, 0.045, 0.03, 0, 0.059, 0.046, 0.052, 0.062][k], now, 0.23)
      wind.frequency.setTargetAtTime([230, 765, 1480, 880, 310, 240, 630, 930, 715, 1030][k], now, 0.31)
      prev = k
    }
    if (k === 2 || k === 1) {
      const edge = k === 2 ? p.pressure : abs(r.bank)
      gust.gain.setTargetAtTime(k === 2 ? 0.037 + 0.187 * edge : 0.142 + 0.095 * edge, now, 0.046)
      wind.frequency.setTargetAtTime(k === 2 ? 903 + 2900 * edge : 722 + 590 * edge + 210 * p.low, now, 0.038)
    }
    fieldLevel.gain.setTargetAtTime(
      1.53 + 0.67 * sub + (k === 9 ? 0.23 : 0) + (sec.wild ? 0 : 0.36 * o.kart),
      now,
      0.12
    )
    if (pendingJump) {
      pendingJump = false
      if (!line.roll) fx('jump', 1)
    }
    tricks.update()
    ambience.update(now, driveSurge(now, sec))
    const wet = skyState.wet || 0,
      cut = r.load,
      roll = o.skate + o.inline
    const spray = o.jet * (0.046 + 0.093 * cut + 0.078 * r.impact)
    const rumble =
      o.atv * (0.052 + 0.055 * cut) + o.kart * (0.024 + 0.061 * cut) + roll * (0.035 + 0.051 * cut + 0.027 * wet)
    const land = o.wild?.water ? 0 : rumble
    surfaceGain.gain.setTargetAtTime((1 - sub) * (spray + land) * r.grip, now, 0.046)
    surface.frequency.setTargetAtTime(
      327 +
        o.jet * (1410 + 1190 * cut) +
        o.atv * (302 + 515 * cut) +
        o.kart * (835 + 860 * cut) +
        roll * (1271 + 536 * cut),
      now,
      0.052
    )
    // Carry the beat at full volume through both sides of every transfer.
    // Keep the underwater tone, with a gentler filter on the music so
    // only the effects and their delay tails take the full dive.
    const cutoff = 14800 * ((1710 - 643 * depth) / 14800) ** sub * (k === 9 ? 1 - 0.48 * p.low : 1)
    filter.frequency.setTargetAtTime(cutoff, now, 0.044)
    scoreFilter.frequency.setTargetAtTime(16800 * (0.284 - 0.087 * depth) ** sub, now, 0.154)
    if (performanceTrack) return recordedBar(now, sec)
    music = true
    if (!tick && !cueBank.has('floorKick')) when = now + 0.026
    else while (when < now + 0.107) when += bar(when, tick++, sec)
    music = false
  }
  // Links climb the current chord. Give the moment of contact a short
  // transient, then let the answer unfold in the space between beats.
  let lastLink = -1,
    lastCompass = -1
  function reward(t, n, lane, name, flow, wet) {
    const c = chords[t < changeAt ? previousHarmony : harmony]
    const side = lane || (n & 1 ? 1 : -1),
      voice = wet ? 'glass' : 'chime'
    const strength = t - lastLink < 0.136 ? 0.75 : 1
    const beat = stepTime()
    const pitch = i => note(c[i] + 12) / 440
    if (!name) {
      // Each orange gate gives one note. Clearing the set awards a link.
      playNote(t, 'glass', 0.149 * strength, pitch(clamp(n, 1, 4)), side)
      return
    }
    lastLink = t
    const perfect = name.startsWith('PERFECT '),
      compass = name === 'BRASS COMPASS'
    const prize = compass || name === 'PERSONAL BEST' || name === 'KITE BEATEN' || name === 'CLEAN ESCAPE'
    const close = name === 'NEAR MISS' || name === 'SLIPSTREAM' || name === 'CLEARANCE' || name === 'UNDERCUT'
    if (compass) lastCompass = t
    if (close) {
      const from = -Math.sign(runner.lineV) || -side
      playNote(t, wet ? 'pearls' : 'brush', wet ? 0.172 : 0.225, wet ? 0.92 : 0.45, from)
    }
    if (perfect && !flow) {
      // Impact foley is tied to the equipment. Let the three-note answer
      // join the next sixteenth of the song, at most 136 ms away.
      const wait = mod(when - t, beat),
        first = t + (beat - wait < 0.012 ? 0 : wait)
      const gain = strength * (wet ? 0.76 : 1.918)
      for (let i = 0; i < 3; i++) {
        const at = first + i * beat,
          q = chords[at < changeAt ? previousHarmony : harmony]
        playNote(
          at,
          wet ? 'glass' : 'pulse',
          gain * [0.175, 0.129, 0.151][i],
          note(q[i] + 12) / note(wet ? 69 : 64),
          (i - 1) * side,
          i === 2
        )
      }
      return
    }
    if (flow || prize) {
      const notes = flow ? [0, 2, 1, 4] : compass ? [4, 2, 4] : [1, 3, 4]
      const spacing = beat * (flow ? 1 : compass ? 0.84 : 0.69)
      playNote(t, 'pulse', 0.173 * strength, note(c[0] + 12) / note(64), 0, true)
      for (let i = 0; i < notes.length; i++) {
        const last = i === notes.length - 1
        playNote(
          t + i * spacing,
          compass ? 'glass' : voice,
          (last ? 0.224 : 0.173) * strength,
          pitch(notes[i]),
          !i ? -side : last ? side : 0,
          last
        )
      }
      if (flow) {
        const top = pitch(0) * (wet ? 2 : 4)
        playNote(t + 4.48 * spacing, 'glass', 0.161 * strength, top, -side, true)
        playNote(t + 0.043, 'unison', 0.079 * strength, note(c[1] + 12) / note(66), side, true)
      }
      return
    }
    const f = pitch(n < 5 ? n : 3 + (n % 2))
    playNote(t, voice, 0.199 * strength, f, -side, true)
    if (close || n > 1) {
      const top = close || n % 5 === 0 ? 2 : 1.5
      playNote(t + beat * 0.59, 'glass', 0.124 * strength, f * top, side, n % 5 === 0)
    }
  }
  function fx(type, n = 0, lane = 0, name = '', actor) {
    if (type === 'surge' || type === 'cancelSurge') {
      stopSurge()
      surgeAt = type === 'surge' ? elapsed - n : -10
      if (ctx && active && !muted && !stalled()) driveSurge(ctx.currentTime)
      return
    }
    if (ctx && (type === 'gridGreen' || type === 'raceFinish')) return ambience.signal(type, n)
    if (ctx && type === 'rejoin') return rejoin()
    if (!ctx || muted || stalled()) return
    let t = ctx.currentTime
    if (type === 'cityWarning') {
      if (active) ambience.signal(type, n)
      return
    }
    // X requests a jump and a trick in one input turn. Wait for both
    // signals before choosing either the ordinary hop or the tail pop.
    if (type === 'jump' && !n) {
      pendingJump = active
      return
    }
    if (type === 'spin' && line.roll) {
      tricks.start(line.roll, pendingJump)
      pendingJump = false
      return
    }
    if (type === 'deflect') {
      if (!active) return
      // A lane change can start a warning and spend an Aura before
      // the next mixer update. Continue only this actor's live call.
      // The towel always springs right as the open parasol peels left.
      // Outer water actors turn back into the open channel.
      const inward = actor?.l && (name === 'boat' || name === 'surfer' || name === 'porpoise')
      const side = name === 'parasol' ? 1 : inward ? -lane : lane
      let called = false
      for (const sound of passing)
        if (sound.h === actor) {
          sound.departure ??= { at: t, side }
          called = true
        }
      return tricks.deflect(n, side, name, actor?.s ?? D, called, lane)
    }
    if (type === 'mount') return tricks.mount(n, lane)
    if (type === 'wheelDown') return tricks.wheelDown(n)
    if (type === 'land') {
      // Crossing the boundary precedes weight transfer. Use just a
      // short air release here, then sound the real surface at contact.
      tone(t, 0, 0.413, 0.069, 'noise', 0, false, 2873, 0.081)
      return
    }
    if (type === 'touchdown' && lane?.section) return tricks.land(lane)
    if (line.roll && (type === 'dive' || type === 'shift' || type === 'seam' || type === 'stride')) return
    if (type === 'reverse') {
      tricks.stop()
      stopImpact()
      return runTape(n)
    }
    if (type === 'charged') {
      // A perfect transfer can fill the meter on the same frame.
      const overlap = line.landing?.perfect && line.landing.entry
      const at = t + (overlap ? 0.062 : 0),
        c = chords[at < changeAt ? previousHarmony : harmony]
      playNote(at, 'charged', 0.697)
      return playNote(at + 0.134, 'acid', 0.246, note(c[1] + 24) / note(64), 1)
    }
    if (type === 'boostCell') {
      const c = chords[t < changeAt ? previousHarmony : harmony],
        root = note(c[0] + 12)
      tone(t, root, 0.29, 0.144, 'triangle', root * 2.002, false, 2400, 0.015)
      playNote(t, 'charged', 0.641, 0.87, -1)
      playNote(t + 0.094, 'charged', 0.74, 1.19, 1)
      // Let the two mechanical catches hand off to the filter sweep.
      playNote(t + 0.123, 'acid', 0.234, note(c[1] + 12) / note(64), -1)
      return playNote(t + 0.208, 'acid', 0.289, note(c[1] + 24) / note(64), 1)
    }
    const sec = section(D),
      ride = sec.id,
      water = !runState.expedition && ride === 5
    if (type === 'style' || type === 'flow') return reward(t, n, lane, name, type === 'flow', water)
    if (type === 'ring' && t - lastCompass < 0.035) return
    if (water) {
      // Movement displaces a local burst of water off the trailing side.
      if (type === 'ring' || type === 'approach') {
        const c = chords[t < changeAt ? previousHarmony : harmony]
        const rise = type === 'approach'
        for (let i = 1; i < 5; i++)
          playNote(
            t + (i - 1) * (rise ? 0.19 : 0.069),
            'glass',
            rise ? 0.126 : 0.139,
            note(c[i] + (rise ? 0 : 12)) / 440,
            i % 2 ? 1 : -1,
            true
          )
        if (rise) playNote(t + 0.51, 'pearls', 0.218, 1.06, 1)
        return
      }
      if (type === 'jump' || type === 'dive' || type === 'shift') {
        const bank = type === 'shift',
          up = type === 'jump'
        const side = bank ? -Math.sign(runner.target - runner.x / LANE) : 0
        playNote(t, 'pearls', bank ? 0.089 : 0.152, (up ? 1.04 : bank ? 0.82 : 0.63) + 0.07 * sin(time * 5), side)
        if (!bank) tone(t, up ? 109 : 312, 0.47, 0.128, 'sine', up ? 277 : 65, true, 960, 0.063)
        return
      }
    }
    if (!runState.expedition && ride === 9) {
      const side = -Math.sign(runner.target - runner.x / LANE)
      if (type === 'shift') {
        if (runner.ride.grip > 0.1) playNote(t, 'slap', 0.057 * runner.ride.grip, 1.01, side)
        return
      }
      if (type === 'jump' || type === 'dive' || type === 'touchdown') {
        const launch = type === 'jump',
          duck = type === 'dive'
        playNote(t, 'slap', launch ? 0.137 : duck ? 0.159 : 0.269, launch ? 1.12 : duck ? 0.56 : 0.81, side)
        if (!launch) playNote(t + 0.048, 'slap', duck ? 0.089 : 0.126, duck ? 0.93 : 1.28, side || 1)
        return
      }
    }
    if (type === 'spin') {
      const transfer = line.pass && line.transfer > D
      if (water) playNote(t, 'pearls', 0.118, 0.72, -1, true)
      else tone(t, 0, 0.49, 0.089, 'noise', 0, false, 2200, 0.17)
      if (transfer) {
        const c = chords[t < changeAt ? previousHarmony : harmony],
          f = note(c[0] + 12)
        const dt = clamp((line.transfer - D) / speed, 0.11, 0.59)
        tone(t, f * 0.75, dt + 0.13, 0.073, 'sine', f * 1.5, true, 1700, dt * 0.81)
      }
    } else if (type === 'event') {
      const f = note(chords[t < changeAt ? previousHarmony : harmony][0])
      tone(t, 0, 1.72, 0.27, 'noise', 0, false, 580, 0.34)
      tone(t, f * 0.92, 1.55, 0.181, 'sine', 39)
    } else if (type === 'horn' || type === 'shout' || warningLengths[type]) {
      playStreet(n, type === 'shout', type)
    } else if (type === 'coin') {
      pickup(t, n, lane)
    } else if (type === 'finishLine') {
      let f = note(chords[t < changeAt ? previousHarmony : harmony][0] + 24)
      pickup(t, n, lane, true)
      tone(t + 0.047, f, 0.33, 0.152, 'triangle', 0, true, 2150)
      tone(t + 0.112, f * 2, 0.46, 0.148, 'sine', 0, true)
    } else if (type === 'approach') {
      // Air intake, ice shimmer, spilling water, bridge hoist and a passing train.
      const f = [220, 1046, 137, 98, 330, 155, 230, 439, 294, 164][n]
      tone(t, 0, 1.16, 0.236, 'noise', 0, false, [2600, 4800, 1800, 850, 1600, 920, 2060, 1440, 1840, 2600][n], 0.54)
      tone(
        t,
        f,
        0.66,
        0.131,
        n === 1 ? 'sine' : 'triangle',
        f * [2, 1.5, 0.5, 1.48, 0.75, 2.5, 0.49, 0.84, 1.47, 0.654][n],
        true,
        2200,
        0.24
      )
    } else if (type === 'crash') {
      impact(ride, sec.wild ? sec.index : -1)
      tricks.spray(runner.collision)
    } else if (type === 'jump' || type === 'dive') {
      tricks.move(sec, type)
      tone(t, 0, 0.27, 0.111, 'noise', 0, false, type === 'jump' ? 2420 : 1560, 0.063)
    } else if (type === 'seam') {
      tone(t, 199, 0.048, 0.043, 'triangle', 99, false, 1100, 0.002)
      tone(t + 0.027, 0, 0.051, 0.036, 'noise', 0, false, 1610, 0.001)
    } else if (type === 'stride') {
      tone(t, 114 + 9 * n, 0.062, 0.057, 'sine', 61, false, 0, 0.0015)
      tone(t + 0.004, 0, 0.054, 0.032, 'noise', 0, false, 1300 + 260 * n, 0.002)
    } else if (type === 'touchdown') {
      tricks.move(sec, type)
      tone(t, 121, 0.135, 0.082, 'sine', 53, false, 0, 0.003)
    } else if (type === 'shift') {
      tone(t, 0, ride === 1 ? 0.26 : 0.144, 0.069, 'noise', 0, false, 1230, 0.027)
      if ((ride === 4 || ride === 2) && runner.jump < 0.1)
        tone(t, 0, 0.21, 0.072, 'noise', 0, false, ride === 4 ? 2430 : 4490, 0.032)
    } else {
      if (type === 'begin') return
      const c = chords[t < changeAt ? previousHarmony : harmony]
      c.slice(1).forEach((nn, i) =>
        playNote(t + 0.057 * i, 'pulse', 0.321, note(nn + 12) / note(64), i % 2 ? 1 : -1, i === 3)
      )
    }
  }
  function setLive(b, reset = false) {
    if (!ctx) {
      active = b
      missedStart ||= reset
      return
    }
    stopImpact()
    if (!b || reset) {
      endPhrase()
      pendingJump = false
      tricks.stop()
      hushBand()
      stopStreet()
      stopSurge()
      ambience.stop(reset)
    }
    let part
    if (reset) {
      part = scorePart(runState.practice?.slot ? section(courseAt(0).edges[runState.practice.slot]) : section(D))
      surgeAt = -10
      played.length = held.length = 0
      performanceTrack = recordings.enabled ? createPerformance(ctx, recordings, part) : null
      chords = performanceTrack ? recordChords : scoreChords
    }
    active = b
    prev = -1
    if (b) when = ctx.currentTime + 0.045
    if (reset) {
      tick = changeAt = 0
      harmony = previousHarmony = performanceTrack
        ? +recordChanges[recordSet[part][0]][8 - introBeats / 4]
        : scoreHarmony(part, 0)
      lastLink = lastCompass = lastStrike = -1
      filter.frequency.setTargetAtTime(14800, ctx.currentTime, 0.022)
      scoreFilter.frequency.setTargetAtTime(16800, ctx.currentTime, 0.022)
    }
    surfaceGain.gain.setTargetAtTime(0, ctx.currentTime, 0.04)
    gust.gain.setTargetAtTime(0, ctx.currentTime, 0.08)
    volume()
  }
  function volume() {
    if (!ctx) return
    if (muted) {
      endPhrase()
      pendingJump = false
      tricks.stop()
      stopImpact()
      hushBand()
      stopStreet()
      stopSurge()
      ambience.stop()
    } else if (active) {
      if (held.length) when = ctx.currentTime + 0.016
      musicBus.gain.setTargetAtTime(1, ctx.currentTime, 0.013)
    }
    mixBus.gain.setTargetAtTime(muted || uiState.mode === 'pause' ? 0 : active ? 0.5 : 0.31, ctx.currentTime, 0.027)
  }
  return { prime, open, fx, setLive, volume, update }
})()
