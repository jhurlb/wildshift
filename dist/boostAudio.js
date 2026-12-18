'use strict'
import { abs, clamp, cos, sin, step } from './render.js'
import { scorePart } from './fallbackMusic.js'
import { cueBank } from './sound.js'
import { runner } from './rider.js'
// The shared stereo pressure pulse is accompanied by one close material
// or drivetrain. Bake once, then follow the live pose, contact and load.
export const driveRate = 14700
export const kartSpits = [0.03, 0.36, 1.02, 2.05, 2.88]
export function driveSample(id, rate, seconds) {
  const { sin, cos, exp, abs, PI, min, max, round, sqrt } = Math,
    tau = 2 * PI,
    dt = tau / rate
  const n = round(rate * seconds),
    out = new Float32Array(n)
  let seed = 3026129 + 721 * (id + 17) * (id + 3)
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    return seed / 2147483648
  }
  function ramp(a, b, x) {
    const u = min(1, max(0, (x - a) / (b - a)))
    return u * u * (3 - 2 * u)
  }
  // Idle, loaded firing rate, pipe reflection, compression and clutch cut.
  // Direct drives keep pulling through the gear changes on the other rigs.
  const motor = {
    3: [87, 151, 39, 0.7, 0],
    6: [114, 181, 24, 0.96, 1.024],
    8: [56, 99, 56, 0.82, 0.73],
    12: [74, 116, 51, 0.52, 0],
    16: [102, 196, 32, 1, 1.06],
    19: [91, 162, 35, 0.65, 0]
  }[id]
  // Bearing pitch, tread, pulley/cassette crossings, roughness.
  const rolling = {
    4: [69, 0.81, 0, 0.44],
    7: [111, 0.26, 0, 0.34],
    10: [41, 0.89, 69, 0.56],
    11: [28, 0.33, 91, 0.24],
    18: [35, 0.93, 59, 1],
    21: [49, 0.56, 0, 0.61]
  }[id]
  const [idle, top, pipe, heat, shift] = motor || [],
    [tread, hard, chain, rough] = rolling || []
  let lo = 0,
    bass = 0,
    mid = 0,
    hi = 0,
    edge = 0,
    p = 0,
    q = 0,
    r = 0
  let drive = 0,
    flow = 0,
    twitch = 0,
    bleed = 0,
    rev = 0,
    cut = 0
  for (let i = 0; i < n; i++) {
    const t = i / rate,
      x = noise()
    lo += 0.014 * (x - lo)
    bass += 0.056 * (x - bass)
    mid += 0.203 * (x - mid)
    hi += 0.458 * (x - hi)
    edge += 0.78 * (x - edge)
    const body = bass - lo,
      grain = mid - bass,
      mist = hi - mid,
      hiss = edge - hi
    // Slow controls at ~1.84 kHz. Integrate the oscillators every sample
    // so a shift or the throttle easing off never resets their phase.
    if (!(i & 7)) {
      const pull = ramp(0, 0.29, t)
      drive = pull * ramp(3, 2.52, t)
      bleed = ramp(2.58, 2.99, t)
      flow = 0.67 + 0.33 * drive
      twitch = sin(17 * t + 3.84 * sin(6.1 * t + 0.19 * id))
      if (motor) {
        rev = 0.64 * pull + 0.268 * ramp(0.17, 1.44, t) + 0.12 * ramp(1.21, 2.56, t)
        cut = 0
        if (shift)
          for (let k = 1; k <= 2; k++) {
            const d = t - k * shift
            cut += ramp(-0.034, 0.011, d) * ramp(0.104, 0.03, d)
            rev += 0.24 * ramp(-0.47, -0.014, d) - 0.38 * ramp(-0.013, 0.048, d) + 0.14 * ramp(0.052, 0.47, d)
          }
      }
    }
    let y
    if (motor) {
      const hz = idle + (top - idle) * (rev - 0.88 * bleed) + 2 * lo + 1.3 * twitch
      p += dt * hz
      q += dt * hz * 1.0031
      const wave = sin(p),
        strike = ramp(0.25, 0.975, wave),
        bounce = ramp(0.36, 0.97, -wave)
      const piston = wave + 0.399 * sin(2 * q + 0.39) + heat * (0.34 * sin(3 * p) + 0.196 * sin(5 * p + 0.52))
      const bite = (0.85 + 0.15 * sin(0.5 * p)) * (strike + 0.36 * bounce - 0.38)
      const fire = (0.239 * piston + heat * 0.42 * bite + 0.077 * sin(q * 0.5)) * (1 - 0.73 * cut)
      y =
        fire +
        (0.66 + heat * strike) * (0.426 * body + 0.183 * grain + 0.091 * mist) +
        (i >= 2 * pipe ? 0.323 * out[i - pipe] - 0.153 * out[i - 2 * pipe] : 0)
      if (id === 3) {
        // Jetski intake cavitates as the pump comes up on plane.
        y += 0.169 * sin(4.13 * p + 0.81 * bass) + (0.73 + 0.27 * sin(0.24 * p)) * (0.91 * grain + 0.73 * mist)
      } else if (id === 6) {
        y += (0.141 * sin(4.09 * p + 0.48 * twitch) + 0.129 * sin(8 * p) * strike + 0.198 * grain) * (1 - 0.67 * cut)
      } else if (id === 8) {
        y += 0.77 * bass + 0.49 * grain + 0.13 * mist + 0.154 * sin(p * 0.5) + 0.144 * sin(3 * p + 0.31 * twitch)
      } else if (id === 12) {
        r += dt * hz * 0.651
        y += 0.33 * sin(r) + 0.111 * sin(2 * r) + (0.73 + 0.36 * sin(r)) * (1.26 * body + 0.541 * grain)
      } else if (id === 16) {
        y += (0.127 * sin(4 * p + 0.47) + 0.136 * sin(7 * p) + 0.15 * sin(q * 0.5)) * (1 - 0.6 * cut)
      } else {
        r += dt * (184 + 146 * rev)
        y += 0.146 * sin(r) + (0.47 + 0.23 * sin(0.49 * p)) * (0.69 * mist + grain) + 0.59 * bass
      }
    } else if (rolling) {
      p += dt * tread * (flow + 0.07 * body + 0.024 * twitch)
      q += dt * chain * (flow + 0.086 * body)
      const texture = 0.674 + 0.3 * cos(p + 0.32 * sin(3 * p)) + 0.28 * twitch
      const wheel = (0.59 + hard * texture) * (0.76 * body + 0.43 * grain + 0.16 * mist)
      const rim = 0.14 * hard * sin(p * 2.02) + 0.064 * sin(4.05 * p + lo)
      const ratchet = chain ? ramp(0.67, 0.989, cos(q)) * (0.233 * sin(9 * q) + 0.655 * mist + 0.334 * grain) : 0
      y = wheel + rim + ratchet + rough * (1.34 * bass + 0.38 * mist + 0.49 * body * twitch)
      if (id === 4) y += 0.118 * sin(4.2 * p + mid) + 0.32 * grain
      if (id === 7) y += 0.15 * mist + 0.052 * sin(8 * p + mid) + 0.105 * sin(3 * p) + 0.29 * mist * sin(3.81 * p)
      if (id === 10) y += 0.138 * sin(8.1 * p + mid) + 0.07 * sin(3.37 * q) + 0.34 * grain * twitch
      if (id === 11) y += 0.86 * body + 0.67 * grain + 0.52 * mist + 0.044 * sin(7 * q)
      if (id === 18) y += 0.77 * grain * twitch + 1.16 * body + 0.61 * bass
      if (id === 21) y += 0.49 * mist + 0.17 * hiss + 0.106 * sin(p * 0.51)
    } else if (id === 0) {
      // Air passing through the rail clips, gated live by the two strides.
      p += dt * (31 + 14 * drive + 4 * lo)
      y = (0.76 + 0.34 * sin(2 * p) + 0.17 * twitch) * (1.35 * bass + grain + 0.41 * mist) + 0.083 * sin(p * 5 + mid)
    } else if (id === 1 || id === 17 || id === 15) {
      // The suit flutters at the shoulders. A taut cable and a salt-flat
      // sail produce different narrow bands over a much wider wake.
      const suit = id === 1,
        sail = id === 15
      p += dt * (suit ? 19 : sail ? 11 : 27) * (flow + 0.23 * twitch + 0.5 * lo)
      q += dt * (suit ? 507 : sail ? 769 : 1058) * (flow + 0.017 * twitch + 0.051 * bass)
      const flap = 0.79 + 0.23 * sin(p) + 0.21 * sin(2.37 * p + sin(t * 8))
      y = flap * ((suit ? 2.9 : 1.76) * bass + 0.85 * body + 0.42 * grain + 0.24 * mist)
      y += (suit ? 0.026 : 0.107) * sin(q) * (0.9 + 0.468 * twitch) + 0.082 * sin(p * 3.19)
      if (sail) y += 0.71 * grain + 0.267 * mist + 0.097 * sin(p * 7) + 0.121 * sin(p * 17)
      else if (!suit) y += 0.083 * sin(p * 8.6 + 0.76 * twitch) + 0.12 * sin(0.5 * q + 0.47 * twitch)
    } else if (id === 2 || id === 20) {
      const ice = id === 20
      p += dt * (ice ? 813 : 199) * (flow + 0.13 * lo + 0.061 * twitch)
      const cut = 0.789 + 0.17 * twitch + 0.127 * sin(131 * t + 0.75 * grain)
      y = cut * (0.73 * grain + 0.63 * mist + 0.319 * hiss + 0.857 * body)
      y += ice ? 0.072 * sin(p) + 0.043 * sin(p * 2.9) * cut + 0.38 * body : 0.094 * sin(p) + 1.297 * bass
    } else if (id === 5) {
      // A sealed electric impeller, with soft bubbles added below.
      p += dt * (71 + 67 * drive + 2 * twitch + 8 * lo)
      y =
        0.24 * sin(p) +
        0.169 * sin(3 * p + 0.23 * sin(p)) +
        0.061 * sin(4 * p) +
        (0.83 + 0.17 * sin(3 * p)) * (1.55 * bass + 0.79 * body + 0.146 * grain)
    } else {
      const fin = id === 9,
        raft = id === 14
      p += dt * (fin ? 169 : raft ? 57 : 104) * (flow + 0.13 * lo + 0.043 * twitch)
      const lip = 0.813 + 0.27 * sin((fin ? 14 : raft ? 9 : 21) * t + 0.66 * twitch) + 0.29 * twitch
      y = lip * ((fin ? 0.57 : raft ? 2.24 : 1.03) * bass + 1.15 * body + 0.64 * grain + (fin ? 0.56 : 0.248) * mist)
      y += (fin ? 0.125 : 0.069) * sin(p) + 0.107 * sin(p * 2.1) * twitch
      if (fin) y += 0.112 * sin(3.19 * p) + 0.271 * hiss
      else if (raft) y += 1.1 * lo + 0.78 * body + 0.237 * mist + 0.098 * sin(1.52 * p + 0.63 * twitch)
      else y += 0.121 * sin(p * 2.37) + 0.084 * sin(p * 7.411) + 0.432 * grain
    }
    out[i] = y * (0.523 + 0.44 * drive + 0.13 * twitch + 0.166 * bleed)
  }
  // A few irregular contacts carry the character of the surface through
  // the long pull. The kart exhaust is locked to the five visible spits.
  const spits = id === 6 ? kartSpits : id === 16 ? [0.11, 1.087, 2.144, 2.914] : id === 8 ? [0.139, 0.81, 2.78] : null
  const bubbles = id === 5 || id === 3 || id === 9 || id === 13 || id === 14
  const fragments = id === 2 || id === 20 || id === 18 || id === 21
  const grit = id === 2 || id === 20
  const contacts = spits?.length || (bubbles ? (id === 13 ? 121 : 67) : fragments ? 122 : 0)
  for (let j = 0; j < contacts; j++) {
    const at = spits ? spits[j] : 1.593 + 1.512 * noise()
    const hz =
      (spits ? 91 : bubbles ? (id === 5 ? 364 : id === 13 ? 549 : 921) : grit ? 1640 : 447) * (1 + 0.42 * noise())
    const life = spits ? 0.028 : bubbles ? 0.014 + 0.009 * noise() : 0.007 + 0.004 * noise()
    const amp = (spits ? 1.21 : bubbles ? (id === 13 ? 0.466 : 0.303) : 0.256) * (1 + 0.37 * noise())
    let phase = 0,
      h = 0
    for (let k = round(at * rate), i = 0; i < life * rate * 5 && k < n; k++, i++) {
      const t = i / rate,
        u = t / life,
        impulse = exp(-u),
        x = noise()
      phase += dt * hz * (spits ? 0.72 + 2 * impulse : 1 + 0.247 * u)
      h += 0.24 * (x - h)
      const transient = spits
        ? 1.37 * sin(phase) + 0.59 * sin(2.07 * phase) + 2.42 * h + 0.39 * impulse * x
        : sin(phase) + 0.36 * h + (bubbles ? 0.05 : 0.68) * x
      out[k] += amp * ramp(0, 0.0019, t) * impulse * transient
    }
  }
  let peak = 0,
    energy = 0,
    dc = 0,
    first = 0,
    last = 0
  for (let i = 0; i < n; i++) {
    dc += 0.007 * (out[i] - dc)
    first += 0.74 * (out[i] - dc - first)
    last += 0.78 * (first - last)
    const fade = i < 0.026 * rate ? ramp(0, 0.026 * rate, i) : i > n - 0.41 * rate ? ramp(n - 1, n - 0.41 * rate, i) : 1
    const u = (last / sqrt(1 + last * last * 1.182)) * fade
    peak = max(peak, abs(u))
    energy += u * u
    out[i] = u
  }
  const gain = min(0.79 / peak, 0.111 / sqrt(energy / n))
  for (let i = 0; i < n; i++) out[i] *= gain
  return out
}

export function createDriveAudio(ctx, bus, clip) {
  let voice
  function stop(tail = 0.008) {
    if (!voice) return
    const now = ctx.currentTime
    voice.gain.setTargetAtTime(0, now, tail)
    voice.src.stop(now + tail * 5.3)
    voice = null
  }
  function update(sec, age) {
    const id = scorePart(sec),
      now = ctx.currentTime
    if (voice && voice.id !== id) stop(0.035)
    if (!voice) {
      // A turbo carried over a transfer starts at the same point in its
      // three-second pull. Resume a muted or rewound thrust the same way.
      const key = 'drive' + id
      if (!cueBank.has(key)) return
      const src = ctx.createBufferSource(),
        amp = ctx.createGain(),
        side = ctx.createStereoPanner?.()
      src.buffer = clip(key)
      src.connect(amp)
      amp.gain.value = 0
      if (side) {
        amp.connect(side)
        side.connect(bus)
      } else amp.connect(bus)
      voice = { id, src, gain: amp.gain, side }
      src.onended = () => {
        if (voice?.src === src) voice = null
      }
      src.start(now, age)
    }
    const p = runner,
      r = p.ride,
      turn = clamp(r.bank, -1, 1),
      load = clamp(r.load)
    const grip = step(0.31, 0.04, p.jump) * r.grip
    let force = 0.93 + 0.14 * load,
      bearing = -0.183 * turn
    if (id === 0) {
      const stride = p.stride - 0.49
      force = (0.69 + 0.43 * cos(stride) ** 6 + 0.18 * p.low) * (0.54 + 0.46 * grip)
      bearing = 0.177 * cos(stride)
    } else if (id === 1 || id === 17 || id === 15) {
      force = 0.92 + 0.13 * abs(turn) + 0.17 * p.low
      bearing = -0.347 * turn
    } else if (id === 2 || id === 9 || id === 20 || id === 13 || id === 14) {
      const stroke = id === 2 || id === 9 ? turn : sin(r.stroke)
      force = (0.28 + 0.72 * grip) * (0.81 + 0.307 * abs(stroke) + 0.114 * load)
      bearing = -0.342 * stroke
    } else if (id === 4 || id === 7 || id === 10 || id === 11 || id === 18 || id === 21) {
      force = (0.34 + 0.66 * grip) * (0.89 + 0.21 * load + 0.08 * abs(turn))
    } else if (id !== 5) {
      force = 1 + 0.08 * (1 - grip) - 0.13 * load - 0.12 * abs(turn)
    }
    const level = 0.583 * force * (voice.side ? 1 : 0.707) * (id === 5 ? 1.073 : id === 20 ? 0.862 : 1)
    if (voice.level !== level) voice.gain.setTargetAtTime((voice.level = level), now, 0.017)
    if (voice.side && voice.pan !== bearing) voice.side.pan.setTargetAtTime((voice.pan = bearing), now, 0.024)
  }
  return { stop, update }
}
