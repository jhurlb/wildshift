'use strict'
import { abs, clamp, min, sqrt, step } from './render.js'
import { fieldLengths } from './ambience.js'
import { mod } from './route.js'
import { runner } from './rider.js'
import { actorX, closingSpeed, obstacleS, passDoppler } from './traffic.js'
import { obstacleDepth } from './game.js'
// High Street shares a ride number with the other tour. Only the named
// street scenes have their own traffic, crew beds and emergency calls.
export const cityLengths = {
  streetTram: 1.963,
  streetDiesel: 2.069,
  streetCruiser: 1.877,
  streetStop: 2.315,
  streetHose: 2.463,
  streetDrill: 1.751,
  streetRig: 1.628,
  streetWarnTram: 0.613,
  streetWarnPatrol: 0.813,
  streetWarnFire: 0.927
}
const cityBodies = {
  tram: 'streetTram',
  pursuit: 'streetCruiser',
  engine: 'streetDiesel',
  stop: 'streetStop',
  fire: 'streetDiesel',
  work: 'streetDrill',
  scaffold: 'streetRig'
}
export function isCityScenario(h) {
  return h.id === 7 && h.chapter === undefined && !!cityBodies[h.street]
}
export function citySignal(h) {
  if (!h.drive) return
  if (h.street === 'tram') return 'tramBrake'
  if (h.street === 'pursuit' || h.street === 'engine') return 'response'
}
// The siren rides on the trailing cruiser. Keep its actual distance for
// both the close-range gate and the position of the acoustic source.
export function cityCab(h) {
  return h.street === 'pursuit' ? 6 : 0
}

// Runs once per sound in the ambience worker. The field sampler handles
// normalization and looping. The three warnings have a finite release.
export function citySample(name, rate, raw) {
  const { sin, cos, exp, min, max, PI, tanh } = Math,
    tau = 2 * PI,
    dt = tau / rate
  const ramp = (a, b, x) => {
    const u = max(0, min(1, (x - a) / (b - a)))
    return u * u * (3 - 2 * u)
  }
  const warning = name.startsWith('streetWarn')
  let seed = raw.length | 0
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    return seed / 2147483648
  }
  let bass = 0,
    lo = 0,
    mid = 0,
    hi = 0,
    p = 0,
    q = 0,
    dc = 0
  const tool = name === 'streetRig' || name === 'streetDrill'
  let a = 0,
    b = 0,
    c = 0,
    d = 0,
    edge = 0
  for (let i = 0; i < raw.length; i++) {
    const t = i / rate,
      x = noise()
    bass += 0.023 * (x - bass)
    lo += 0.079 * (x - lo)
    mid += 0.263 * (x - mid)
    hi += 0.69 * (x - hi)
    const body = lo - bass,
      spray = mid - lo,
      hiss = hi - mid
    let y
    if (name === 'streetWarnPatrol') {
      // Two fast sweeps of an electronic yelp, with a shorter third tail.
      const lift = 0.5 - 0.5 * cos(tau * (3.68 * t + 0.081 * sin(11 * t)))
      p += dt * (593 + 602 * lift + 4 * body)
      y = (0.75 + 0.23 * lift) * (0.794 * sin(p) + 0.235 * sin(2 * p + 0.27) + 0.157 * sin(3 * p) + 0.067 * spray)
    } else if (name === 'streetWarnFire') {
      // A heavier mechanical rotor winds up, coasts and spins down.
      const rise = ramp(-0.19, 0.43, t),
        pitch = 294 + 432 * rise - 344 * ramp(0.47, 1.11, t)
      p += dt * pitch * (1 + 0.009 * sin(31 * t) + 0.002 * body)
      y = (0.52 + 0.43 * rise) * (0.76 * sin(p) + 0.31 * sin(2 * p + 0.4) + 0.093 * sin(3 * p) + 0.074 * sin(5 * p))
      // A short blast on the low air horn leads the slower rotor.
      q += dt * (187 + 5 * rise + 1.41 * body)
      const reed = ramp(0, 0.032, t) * ramp(0.309, 0.136, t)
      y += reed * (0.26 * sin(q) + 0.143 * sin(2 * q + 0.2) + 0.11 * sin(3 * q) + 0.083 * sin(5 * q))
      y += (0.27 + 0.14 * sin(p)) * (0.24 * spray + 0.147 * sin(p / 12))
    } else if (name === 'streetWarnTram') {
      // Twin compressed-air reeds and the brake valve trailing the note.
      const air = ramp(0.006, 0.033, t) * ramp(0.356, 0.24, t)
      p += dt * 246 * (0.967 + 0.033 * air + 0.004 * body)
      q += dt * 317 * (0.953 + 0.047 * air + 0.003 * body)
      y = air * (sin(p) + 0.76 * sin(q) + 0.36 * sin(2 * p + 0.47) + 0.32 * sin(3 * q) + 0.253 * sin(5 * p))
      y += ramp(0.032, 0.196, t) * (0.57 * spray + 0.172 * hiss)
    } else if (name === 'streetTram') {
      // Inverter whine above rolling bogies. Each joint sounds once per axle.
      const u = (t * 2.37) % 1,
        truck = exp(-44 * u) + exp(-44 * ((u + 0.69) % 1))
      p += dt * (489 + 9 * sin(5 * t) + 11 * bass)
      q += dt * (1164 + 27 * lo + 18 * sin(31 * t))
      y = 1.66 * bass + 0.91 * body + 0.23 * spray + 0.096 * sin(p) + 0.036 * sin(2 * p)
      y += truck * (0.38 * sin(0.31 * p) + 0.62 * body + 0.3 * spray) + (0.048 + 0.21 * lo) * sin(q)
    } else if (name === 'streetStop') {
      // An idling patrol car and a burst of distant, band-limited dispatch.
      const radio = ramp(0.121, 0.177, t) * ramp(1.409, 1.329, t)
      const vowel = 0.52 + 0.45 * sin(24 * t + 1.13 * sin(9 * t))
      p = (p + (158 + 19 * sin(18 * t) + 17 * lo) / rate) % 1
      const buzz = (p < 0.31 ? sin((tau * p) / 0.31) : 0) + 0.119 * spray
      const f = 2 * 0.972 * cos(dt * (467 + 312 * vowel)),
        g = 2 * 0.96 * cos(dt * (1790 - 649 * vowel))
      const aa = 0.046 * buzz + f * a - 0.972 * 0.972 * b,
        cc = 0.133 * buzz + g * c - 0.96 * 0.96 * d
      b = a
      a = aa
      d = c
      c = cc
      q += dt * (49 + 0.9 * sin(11 * t) + 2 * lo)
      y = 0.19 * sin(q) + 0.127 * sin(2 * q) + 0.59 * body + 0.41 * bass
      y += radio * (0.537 * tanh((aa + cc) * vowel) + (0.129 + 0.35 * ramp(1.211, 1.34, t)) * spray)
    } else if (tool) {
      // Short pneumatic bursts breaking pavement, or the softer irregular
      // report of a spanner on the hollow scaffold overhead.
      const drill = name === 'streetDrill'
      p += dt * (drill ? 19 + 1.05 * sin(11 * t) + 0.42 * lo : 4.7 + 1.79 * sin(10 * t))
      const u = (p / tau) % 1,
        tap = ramp(0, drill ? 0.041 : 0.013, u) * exp(-(drill ? 6 : 10) * u)
      const load = 0.31 + 0.68 * ramp(-0.5, 0.24, sin(7 * t + sin(4.9 * t)))
      q += dt * (drill ? 154 + 101 * tap : 471 + 58 * tap)
      y =
        0.49 * body +
        0.27 * bass +
        0.077 * spray +
        load * tap * (1.39 * spray + 0.48 * hiss + 0.49 * sin(q) + 0.439 * sin(2.34 * q) + 0.273 * sin(4.07 * q))
    } else if (name === 'streetHose') {
      const pulse = 0.83 + 0.13 * sin(13 * t + sin(27 * t)) + 0.11 * sin(51 * t)
      const spit = ramp(0.19, 0.63, hi) * noise()
      y = pulse * (0.73 * spray + 0.26 * hiss + 0.57 * body) + spit * 0.91
    } else {
      const truck = name === 'streetDiesel'
      p += dt * (truck ? 72 + 1.3 * sin(13 * t) + 4 * bass : 119 + 22 * sin(6 * t) + 5 * lo)
      const stroke = 0.48 + 0.52 * ramp(-0.33, 0.957, sin(p))
      y = (truck ? 0.49 : 0.31) * sin(p) + 0.163 * sin(2 * p + 0.39) + 0.133 * sin(3 * p) + 0.079 * sin(6 * p + 0.71)
      const valves = ramp(0.4, 0.99, sin(2 * p)) * (0.71 + 0.24 * sin(0.5 * p))
      y += (0.28 + 0.74 * stroke) * (0.69 * body + 0.21 * spray + 0.13 * sin(p * 0.5)) + 0.71 * bass
      y += valves * (0.143 * sin(p * 8) + 0.246 * spray) + 0.173 * sin(4 * p + 0.69)
    }
    // Offset reflections from the opposite facade and a softer return
    // from the road. Keep the reflected tails inside the one-shot envelope.
    y += 0.18 * (raw[i - 681] || 0) + 0.116 * (raw[i - 1397] || 0)
    dc += 0.008 * (y - dc)
    const gate = warning ? ramp(0, 0.019, t) * ramp(raw.length - 1, raw.length - rate * 0.173, i) : 1
    edge += (tool ? 0.587 : 0.83) * (tanh((y - dc) * (tool ? 2.046 : 1)) - edge)
    raw[i] = gate * edge
  }
}

// Continuous sources are audible in adjacent lanes. A warning requires a
// fresh in-lane stamp from trafficTick, which also survives pause/rewind.
export function cityPass(h, add, warning = false) {
  if (!warning && abs(h.s - D) > 63) return
  const s = obstacleS(h),
    x = actorX(h, s) - runner.x
  const v = closingSpeed(h, s)
  const kind = h.street,
    cab = cityCab(h),
    moving = !!h.drive
  const trim = 0.966 + 0.009 * (h.variant ?? 3)
  function source(key, name, z, amp, rate, cut, age = -1) {
    const d = sqrt(z * z + x * x + 4.81),
      ahead = z / d,
      side = x / d
    const alarm = age >= 0,
      range = alarm ? 34 : moving ? 44 : 32
    // Keep the exact cab for bearing and pitch. Limit only how fast
    // the tail can recede, so a late boost cannot swallow the attack.
    const reach = alarm && z < 0 ? min(d, 2.3 + 66 * age + 18 * step(0.302, 0.378, age)) : d
    if (reach >= range) return false
    const pitch = rate * trim * clamp(passDoppler(343, ahead, side, v), 0.77, 1.27)
    const roll = step(range, 0.43 * range, reach) / sqrt(1 + reach * reach * (alarm ? 0.0023 : 0.012))
    const pan = (0.91 * x) / sqrt(x * x + 2.67 + 0.023 * z * z)
    const filter = 850 + (cut - 850) * step(-1, 0.24, ahead) * step(range, 4, reach)
    // Start late enough to hear a snatch of radio at the roadside stop.
    const offset =
      age >= 0 ? age * pitch : kind === 'stop' ? 0.137 + mod(h.s * 0.071, 0.593) : mod(h.s * 0.079, fieldLengths[name])
    add(key, name, amp * roll, pan, pitch, filter, offset)
    return true
  }
  const nose = s - D,
    z = nose + cab
  if (!h.hit) {
    if (kind === 'pursuit') source('lead' + h.s + '_' + h.l, 'road', nose + 1.37, 0.073, 1.29, 3820)
    if (kind === 'fire') source('hose' + h.s + '_' + h.l, 'streetHose', nose + 1, 0.101, 1, 4860)
    const contact = kind === 'tram' ? nose + clamp(-nose, 0, obstacleDepth(h)) : z + (moving ? 1.52 : 0)
    const level = kind === 'fire' ? 0.079 : moving ? 0.109 : 0.118
    source(
      h,
      cityBodies[kind],
      contact,
      level,
      moving ? 1 : kind === 'fire' ? 0.64 : 0.98,
      kind === 'work' ? 3150 : 4170
    )
  }
  if (!warning || !moving) return
  const age = elapsed - h.beep
  const call = kind === 'tram' ? 'streetWarnTram' : kind === 'engine' ? 'streetWarnFire' : 'streetWarnPatrol'
  const duration = cityLengths[call],
    end = duration - 0.18
  if (age < 0 || age >= duration) return false
  const amp = kind === 'tram' ? 0.412 : kind === 'engine' ? 0.495 : 0.446
  return source('call' + h.s + '_' + h.l, call, z, amp * step(duration, end, age), 1, 4920, age)
}
