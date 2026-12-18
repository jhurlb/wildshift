'use strict'
import { uiState } from './failsafe.js'
import {
  PI,
  TAU,
  abs,
  at,
  beam,
  clamp,
  cos,
  cube,
  damp,
  detail,
  draw,
  exp,
  floor,
  gem,
  geomDetail,
  globe,
  max,
  mesh,
  min,
  mix,
  quad,
  rod,
  sin,
  sqrt,
  step,
  uniform
} from './render.js'
import { softPuff } from './models.js'
import { courseAt, cream, entities, height, mod, runState, signs, skyState, tilt } from './route.js'
import { pointInFrame } from './attachments.js'
import { runner } from './rider.js'
import { jumpHeight } from './coastAir.js'
import { boreEvent, boreShape, boreTrace } from './surf.js'
import { frontierSteering } from './travel.js'
import { shieldIndex, shieldStyle, styleShield } from './shields.js'
import { surfaceFan } from './reefPassages.js'
import { animalContact, auraSaveGrace, spawnParticle } from './game.js'
// Fixed-substep cloth simulation. Webbing uses position constraints, while the
// ram-air cells share pressure along the wing and spring back under tension.
export function newCloth() {
  return {
    wet: 0,
    lastLift: 0,
    liftRate: 0,
    flutter: 0,
    velocity: 0,
    sides: signs.map(a => ({
      a,
      web: Array.from({ length: 7 }, (_, i) => {
        const x = 0.151 * a,
          y = -0.173 - i * 0.044,
          z = 0.137
        return { x, y, z, px: x, py: y, pz: z }
      }),
      ribs: Array.from({ length: 11 }, () => ({ lift: 0, rate: 0 }))
    }))
  }
}
export function clothStep(p, o, dt) {
  const rig = p.cloth,
    flight = o.fly,
    board = o.snow + o.skate
  const air = clamp(speed / 29 + 0.26 * (line?.boost || 0)),
    load = air * air * (1 - 0.28 * p.low),
    now = time
  const soak = max((skyState.rain || 0) * 0.9, o.swim, o.jet * 0.73, o.snow * 0.17, (o.surf || 0) * 0.86)
  rig.wet = damp(rig.wet, soak, soak > rig.wet ? 1.86 : 0.128, dt)
  const lift = p.jump * jumpHeight(o, 1.9) + o.hop,
    rate = (lift - rig.lastLift) / dt
  const impulse = clamp((rig.liftRate - rate) * 0.24, -1, 1)
  rig.liftRate = rate
  rig.lastLift = lift
  const dtRatio = dt / (rig.prevDt || dt)
  rig.prevDt = dt
  const gust = 0.7 * sin(now * 8.52) + 0.31 * sin(now * 22.51 + 1.62) + 0.21 * sin(now * 38.7)
  const pressure = load * (1 + 0.44 * flight) * (1 - 0.42 * rig.wet)
  rig.velocity += dt * (166 * (pressure * (0.48 + 0.3 * gust) + impulse - rig.flutter) - 11 * rig.velocity)
  rig.flutter += dt * rig.velocity
  for (let { a, web, ribs } of rig.sides) {
    const lateral = -p.roll * 0.76 - 0.53 * board + sin(now * 2.7) * 0.183
    const drag = dtRatio * exp(-dt * (8 + 8 * rig.wet + 4 * pressure))
    for (let j = 1; j < web.length; j++) {
      let v = web[j],
        f = j / 6
      let wave = sin(now * 18.26 - j * 0.79 + 1.18 * a) + 0.34 * sin(now * 35.4 - j * 1.17)
      let x = v.x + (v.x - v.px) * drag + dt * dt * (load * (lateral * 12 + wave * 4 + a * 1.42))
      let y =
        v.y +
        (v.y - v.py) * drag +
        dt * dt * (-9.81 - 3 * rig.wet - pressure * 18 * flight + pressure * wave * 7 + impulse * 52)
      let z = v.z + (v.z - v.pz) * drag + dt * dt * (1.7 + pressure * (23 - 14 * flight + gust * 3.2))
      v.px = v.x
      v.py = v.y
      v.pz = v.z
      v.x = x
      v.y = y
      v.z = max(z, 0.13 + 0.052 * f)
    }
    for (let it = 0; it < 5; it++)
      for (let j = 1; j < web.length; j++) {
        let u = web[j - 1],
          v = web[j],
          x = v.x - u.x,
          y = v.y - u.y,
          z = v.z - u.z
        let k = (1 - 0.044 / max(0.0001, Math.hypot(x, y, z))) * (j === 1 ? 1 : 0.5)
        if (j > 1) {
          u.x += k * x
          u.y += k * y
          u.z += k * z
        }
        v.x -= k * x
        v.y -= k * y
        v.z -= k * z
      }
    if (flight < 0.001) continue
    for (let j = 1; j < 10; j++) {
      let r = ribs[j],
        neighbors = ribs[j - 1].lift + ribs[j + 1].lift - 2 * r.lift
      const target =
        pressure *
        sin(j * 0.1 * PI) *
        (0.056 + 0.012 * gust + 0.011 * sin(23 * now + a - j * 0.72) - 0.016 * p.roll * a)
      r.rate += dt * (358 * (target - r.lift) + 155 * neighbors - 18 * r.rate)
      r.lift += r.rate * dt
    }
  }
}
// Use the same surface function for hull movement, spray and water vertices.
export function waveY(x, s, t) {
  let z = -s
  return (
    0.049 * sin(0.89 * x + z * 0.71 + t * 2.44) +
    0.029 * sin(1.44 * x - z * 1.22 + t * 3.54) +
    0.014 * cos(x * 3.03 + z * 2.19 + t * 5.33)
  )
}
export function waterTile(n, skin = false, rows = n) {
  // Match all vertices shared by neighbouring tiles, including the tops
  // of the side walls. A straight cap would emerge through every trough.
  // The translucent sheet has the same central span plus two outer strips.
  const data = [],
    cols = n * 4,
    wing = skin ? 10 : 0,
    w = cols + wing * 2
  const x = i =>
    !skin
      ? i / cols - 0.5
      : i < wing
        ? i / (wing * 3) - 0.5
        : i > wing + cols
          ? 0.5 - (w - i) / (wing * 3)
          : ((i - wing) / cols - 0.5) / 3
  const p = (i, j) => [x(i), 0.5, j / rows - 0.5]
  for (let i = 0; i < w; i++)
    for (let j = 0; j < rows; j++) quad(data, p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), [0, 1, 0])
  if (skin) return mesh(data)
  const wall = (v, b, direction) => quad(data, [v[0], -0.5, v[2]], [b[0], -0.5, b[2]], b, v, direction)
  for (const a of signs) {
    const col = a < 0 ? 0 : w,
      row = a < 0 ? 0 : rows
    for (let j = 0; j < rows; j++) wall(p(col, j), p(col, j + 1), [a, 0, 0])
    for (let i = 0; i < w; i++) wall(p(i, row), p(i + 1, row), [0, 0, a])
  }
  quad(data, [-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, -0.5, 0.5], [-0.5, -0.5, 0.5], [0, -1, 0])
  return mesh(data)
}
export const seaSurface = [waterTile(7), waterTile(15), waterTile(25)]
// Keep every shared edge vertex. Only the interior wave rows drop out
// beyond the detailed banks, where each ten-metre bay is a few pixels.
export const farWater = [waterTile(7, false, 1), waterTile(11, false, 1), waterTile(15, false, 1)]
// Only the free surface is translucent. Draw it after all opaque geometry.
export const seaGlass = waterTile(15, true)
export function waterline() {
  const { dive, bore } = courseAt(D)
  if (D < dive - 144 || D > bore + 30) return
  const y = height(dive - 5) - trackY
  for (let s = max(dive + 5, floor((D - 11) / 10) * 10 + 5); s < min(bore, D + 138); s += 10) {
    draw(seaGlass, 0, y - 0.62, D - s, 126, 1.24, 10, 0x137689, 2.23)
  }
}
export function trackList() {
  return entities.tracks
}
export function vortexList() {
  return entities.vortices
}
export function newestTrack() {
  return entities.tracks.at(-1)
}
export function addTrack(mark) {
  entities.tracks.push(mark)
}
export function newestVortex() {
  return entities.vortices.at(-1)
}
function addVortex(pair) {
  entities.vortices.push(pair)
}
export function snapshotTracks() {
  return entities.tracks.slice()
}
export function restoreTracks(list) {
  entities.tracks = list.slice()
}
export function snapshotVortices() {
  return entities.vortices.slice()
}
export function restoreVortices(list) {
  entities.vortices = list.slice()
}
function dropFadedTrails() {
  while (entities.tracks.length && (D - entities.tracks[0].s > 10 || time - entities.tracks[0].t > 0.68))
    entities.tracks.shift()
  while (entities.vortices.length && time - entities.vortices[0].t > 0.29) entities.vortices.shift()
}
// Four samples of the real hull trail supply the water's foam mask.
// Interpolate by distance instead of age so it follows a turn at any speed.
export function bindWash(depthOnly = false) {
  const { dive, bore, beach } = courseAt(D)
  // Displace the depth pass with the same swell as the visible water.
  // A flat shadow caster would darken the moving trough underneath it.
  if (!runState.expedition) {
    uniform('boreBounds', [D - bore, beach - D, boreEvent()])
    if (D > bore - 245 && D < beach + 90) uniform('boreShape', boreShape())
  }
  if (depthOnly) return
  uniform('reefEnds', [
    dive - D,
    bore - D,
    runState.expedition || D < dive - 144 || D > bore + 30 ? 0 : height(dive - 5) - trackY
  ])
  if (skyState.submerged > 0 && typeof animalContact !== 'undefined') uniform('animalContact[0]', animalContact)
  const last = newestTrack()
  if (!last || (last.k !== 3 && last.k !== 9) || D - last.s > 7) {
    uniform('stern', [0, 0, 9])
    return
  }
  let j = entities.tracks.length - 1,
    z = 1
  for (const name of ['stern', 'trailA', 'trailB', 'trailC']) {
    while (j > 0 && entities.tracks[j - 1].k === last.k && D - entities.tracks[j - 1].s < z) j--
    const a = entities.tracks[j],
      b = j > 0 && entities.tracks[j - 1].k === last.k ? entities.tracks[j - 1] : a
    const t = clamp((z - D + a.s) / max(0.001, a.s - b.s))
    uniform(name, [mix(a.x, b.x, t), mix(a.slide, b.slide, t), D - last.s])
    z += 2
  }
}
export function snapshotJets() {
  return entities.jets.map(j => j.slice())
}
export function restoreJets(list) {
  for (let j = 0; j < 2; j++) entities.jets[j] = list[j].slice()
}
export function jetTrail(a) {
  return entities.jets[(a + 1) / 2]
}
export function resetTrails() {
  entities.tracks = []
  entities.vortices = []
  for (const trail of entities.jets) trail.length = 0
}
// Store the exhaust positions after banking and trim, so bubbles left
// behind during a lane change never swivel with the shoulders.
export function nozzleTrace() {
  for (const a of signs) {
    const trail = jetTrail(a)
    if (trail.at(-1)?.t === time) continue
    const pos = i => M[i + 3] + M[i] * a * 0.628 - M[i + 1] * 0.117
    trail.push({ x: pos(0), y: pos(4) + trackY, s: D - pos(8), t: time })
  }
}
function scooterWash() {
  const { dive, bore, inletRate, outletRate } = courseAt(D)
  const inlet = (D - dive + 5) * inletRate - 5,
    outlet = (bore - D) * outletRate
  const level = height(dive - 5),
    oldLayer = layer,
    fade = occlusion
  layer = 2
  for (const a of signs) {
    const trail = jetTrail(a)
    while (trail.length && (D - trail[0].s > 8 || time - trail[0].t > 0.32)) trail.shift()
    if (!trail.length) continue
    // Spread emissions by distance, including at frame rates below 60 Hz.
    // An index stays with its bubble for the whole life of the plume.
    let k = trail.length - 1
    const last = trail[k],
      n = floor(last.s * 10)
    for (let j = 0; j < 48; j++) {
      const i = n - j,
        s = i * 0.1,
        d = last.s - s
      if (k && d > 0) while (k > 0 && trail[k - 1].s > s) k--
      const p = trail[k],
        u = trail[k - 1] || p
      const w = u === p ? 1 : clamp((s - u.s) / max(0.01, p.s - u.s))
      const age = max(time - mix(u.t, p.t, w), d / speed),
        f = step(0.01, 0.98, d / 4.6)
      const weight = step(4.5, 1.2, d) * step(0.31, 0.07, age)
      if (weight <= 0) continue
      const x = mix(u.x, p.x, w) + a * 0.21 * f
      const y = mix(u.y, p.y, w) + f * 0.39 + age * 0.55
      if ((inlet < 44 || outlet < 48) && i % 3 === 0 && s >= trail[0].s - 0.11)
        surfaceFan(a, s, x, y, age, level, weight)
      const wet = step(-0.076, 0.255, level - y)
      if (wet <= 0) continue
      for (let h = 0; h < 1 + floor(1.25 * geomDetail); h++) {
        const phase = i * 2.4 + a * 1.27 + time * 6.2 + h * 3.21
        const variation = 0.5 + 0.5 * sin(i * 12.77 + h * 2.58 + a)
        const radius = (0.087 + 0.093 * variation) * (1 + 1.54 * f)
        const r = (0.027 + 0.05 * variation) * (0.96 + 0.24 * f) * wet
        let z = D - s + 0.12 * cos(i * 1.63 + h)
        occlusion = 1 - 0.86 * wet * weight
        draw(gem, x + radius * sin(phase), y - trackY + radius * cos(phase), z, r * 1.05, r, r * 1.22, 0xb9efff, 8.38)
      }
      if (j % 4 === 0) {
        const r = (0.19 + 0.267 * f) * wet
        occlusion = 1 - 0.248 * wet * weight
        draw(softPuff, x, y - trackY, D - s, r, r * 0.81, 1.61 * r, 0xa7eaff, 8.32)
      }
    }
  }
  // At the surface entrained air rises past the lens in a pair of plumes.
  const plunge = step(5, 19, inlet) * step(60, 27, inlet)
  const rise = step(39, 18, outlet) * step(-5, 11, outlet)
  const strength = max(plunge, rise)
  if (strength > 0.001) {
    for (let i = 0; i < 34 + 92 * geomDetail; i++) {
      const a = i % 2 ? 1 : -1,
        z = mod(D + i * 0.81834, 11) - 6
      const y = level - mod(i * 7.367 - time * (1.25 + 0.7 * sin(i)), 5.3)
      const x = runner.x + a * (0.81 + 2.2 * mod(i * 0.8873, 1)) + 0.23 * sin(i + time * 3)
      const r = (0.044 + 0.035 * sin(i * 16.17)) * strength
      occlusion = 1 - 0.88 * strength * step(5, 2, z)
      draw(gem, x, y - trackY, z, r * 1.14, r, r * 1.18, 0xeaffff, 8.38)
    }
  }
  layer = oldLayer
  occlusion = fade
}
export function wingTip(a, Q) {
  const pos = i => M[i] * Q[0] + M[i + 1] * Q[1] + M[i + 2] * Q[2] + M[i + 3]
  const s = D - pos(8)
  let v = { x: pos(0), y: pos(4) + trackY, s, t: time }
  if (a === -1) {
    if (entities.vortices.length && newestVortex().t === time) return
    addVortex({ t: time, left: v })
  } else if (entities.vortices.length) newestVortex().right = v
}
// Refractive-looking shell and a pair of counter-rotating currents. All
// sparks and their trailing fragments are world-space, depth-tested meshes.
export const shieldGlass = globe(25, true)
function shieldShape(p, o) {
  const prone = clamp(o.air + o.fly),
    seat = clamp(o.kart + o.atv)
  const lift = o.hop + jumpHeight(o) * p.jump
  const y =
    1.1 +
    0.25 * o.jet +
    (o.surf || 0) * (p.ride.heave + 0.04) +
    0.18 * o.atv -
    0.21 * seat +
    0.43 * prone -
    0.37 * p.low * (1 - prone) -
    0.11 * o.snow
  const w = 1.015 + 0.42 * prone + 0.27 * seat + 0.17 * (o.snow + o.skate)
  const h = 1.184 - 0.395 * prone - 0.164 * seat - 0.32 * p.low * (1 - prone)
  const d =
    1.016 +
    0.51 * prone +
    0.64 * o.jet +
    0.573 * seat +
    0.225 * (o.snow + o.skate) +
    0.342 * (o.surf || 0) +
    0.18 * p.low
  // Follow the hull through the chop and keep the crown below the sightline.
  // The Frontier airboat shares the jet rig but has a taller seating position.
  const ski = o.wild ? 0 : o.jet
  const radius = 0.88 - 0.135 * p.low
  return { y: mix(y, radius + p.ride.heave, ski) + lift, w, h: mix(h, radius, ski), d, ski }
}
export function fieldEffect(p, o) {
  const { y, w, h, d, ski } = shieldShape(p, o)
  const preview = uiState.mode === 'shields',
    full = preview || p.shield,
    life = full ? 1 : step(0, 0.47, p.inv)
  const clock = preview ? shieldTime : time,
    style = shieldIndex()
  const pulse = preview ? 0 : full ? 1 - step(0, 0.49, elapsed - p.charged) : step(1.29, auraSaveGrace, p.inv)
  const r = 1 + mix(0.14, 0.032, ski) * pulse + 0.018 * sin(clock * 5.2)
  const power = (full ? 1 : 0.39 + 0.11 * cos(p.inv * 18)) * life
  if (style) {
    styleShield(style, w, h, d, y, r, clock, pulse, power)
    if (pulse < 0.01) return
  }
  // Keep the top arc clear of a prone rider's view.
  const clear = max(ski, o.swim, 0.87 * (o.wild ? o.jet : 0))
  const color =
    (Math.round(power * (style ? pulse : 1) * 255) << 16) + (Math.round(pulse * 255) << 8) + (full ? 255 : 0)
  draw(shieldGlass, 0, y, 0, 2 * w * r, 2 * h * r, 2 * d * r, color, 8.55 + clear)
  if (style) return
  for (let a of signs) {
    for (let j = 0; j < 17; j++) {
      const t = clock * (1.86 + 0.31 * cos(j * 1.6)) * a + j * 2.39996
      const v = (0.796 - 0.24 * clear) * sin(0.87 * t + j * 0.34) - 0.14 * clear,
        q = sqrt(1 - v * v)
      const x = w * q * r * cos(t),
        z = d * q * r * sin(t)
      const size = (0.025 + 0.03 * (0.5 + 0.5 * sin(j * 6.7 + clock * 7.7))) * power
      at(x, y + h * v * r, z, 0.22 * t, -t, 0.4 * t, () => {
        draw(gem, 0, 0, 0, size, size * 1.47, size * 2.41, j % 4 === 0 ? cream : a === 1 ? 0x5ffff3 : 0x32baff, -0.53)
      })
    }
  }
}
export function shieldTrail(p, o, dt) {
  const { y, w, h } = shieldShape(p, o)
  const burst = elapsed - p.charged < 0.24
  let n = floor((burst ? 171 : shieldStyle ? 30 : 68) * dt + Math.random())
  while (n-- > 0) {
    const a = signs[floor(Math.random() * 2)],
      t = Math.random() * TAU
    const r = 0.39 + 0.57 * Math.random()
    spawnParticle({
      x: p.x + a * w * (0.691 + 0.265 * r),
      y: y + h * 0.43 * sin(t),
      s: D - 0.138,
      vx: a * (0.4 + 1.65 * r),
      vy: 1.5 * cos(t) + 0.829,
      vz: -speed * 0.55,
      sz: 0.019 + 0.044 * r,
      c: r > 0.71 ? 0x7dfff9 : 0x25caff,
      life: 0.136 + 0.154 * r,
      spark: true
    })
  }
}
function snowTrace(p, dt, turn = null) {
  const last = newestTrack(),
    r = p.ride,
    sled = !!turn
  const load = sled ? r.load : p.pressure,
    edge = sled ? -r.bank : p.edge
  const bearing = sled ? r.yaw + turn.crab : p.bearing,
    reach = sled ? 1.084 : 0.51
  const cs = cos(bearing),
    sn = sin(bearing),
    grade = sled ? cos(tilt(D)) : 1
  const s = D - reach * cs * grade,
    x = p.x + reach * sn
  if (!last || s - last.s > 0.154) {
    const cut = { x, s, t: time, k: 2, edge, slide: load, sled }
    if (sled) {
      // Follow the heel of each steering ski. During a turn its arc differs
      // from the centre belt by both the wheelbase and the steering input.
      const angle = bearing - 0.389 * turn.steering
      cut.tipX = p.x - 0.791 * sn + 0.527 * sin(angle)
      cut.tipS = D + (0.791 * cs - 0.527 * cos(angle)) * grade
      cut.dx = 0.47 * cs
      cut.ds = 0.47 * sn * grade
    }
    addTrack(cut)
  }
  // Crystals leave the trailing edge tangent to the turn. A heavier
  // landing throws powder off both edges at once.
  const land = clamp(p.land * 5.9)
  for (let a of signs) {
    const cut = load * clamp(0.43 - a * edge * 1.1)
    let n = floor(dt * (18 + geomDetail * 22 + (cut + land) * 361) + Math.random())
    while (n-- > 0) {
      const r = Math.random(),
        k = Math.random(),
        dust = r < 0.47
      const strength = 0.156 + 1.13 * cut + 0.91 * land
      const life = 0.155 + 0.21 * k
      spawnParticle({
        x: x + a * ((sled ? 0.249 * cs : 0.117) + 0.053 * k),
        s: s + 0.19 - r * 0.39 + (sled ? a * 0.249 * sn * grade : 0),
        y: 0.071,
        vx: a * (1.48 + 7.61 * k) * strength + (sled ? p.lineV : p.snowV) * 0.391,
        vy: 0.51 + (3.3 + 5.38 * r) * strength,
        vz: -speed * (0.42 + 0.245 * r),
        life,
        age: 0,
        sz: dust ? (0.217 + 0.298 * k) * (0.74 + 0.37 * strength) : 0.018 + 0.054 * k,
        c: r < 0.28 ? 0xc7e2fc : r < 0.66 ? 0xe2faff : 0xffffff,
        powder: true,
        dust
      })
    }
  }
}
function groove(u, v, w) {
  const edge = p => (p.sled ? 0 : 0.135 * p.edge),
    x = p => p.x + edge(p)
  const point = (p, a, y) => [x(p) + a, height(p.s) - trackY + y, D - p.s]
  if (v.sled) {
    // A wide compacted belt between two narrow ski cuts.
    beam(point(u, 0, 0.011), point(v, 0, 0.011), 0.534 * w, 0x9cbcd9, cube, 0.017, 2.63)
    for (const a of signs) {
      const ski = p => {
        const s = p.tipS + a * p.ds
        return [p.tipX + a * p.dx, height(s) - trackY + 0.013, D - s]
      }
      beam(ski(u), ski(v), 0.116 * w, 0xb2cfe6, cube, 0.016, 2.63)
    }
    return
  }
  const width = (0.238 - 0.125 * abs(v.edge) + 0.11 * v.slide) * w
  // A packed bed with a sharp edge and two uneven lips of displaced snow.
  beam(point(u, 0, 0.011), point(v, 0, 0.011), width, 0x90b1d1, cube, 0.014, 2.63)
  for (let a of signs) {
    const side = a * width * 0.51,
      cut = clamp(0.5 - a * v.edge)
    const lip = w * (0.022 + cut * v.slide * 0.109)
    rod(point(u, side, 0.022), point(v, side, 0.022), lip, cut > 0.44 ? 0xe3f5ff : 0xb9d8f5, 1, 5, 2.62)
  }
}
// Loose grit comes off the single back tire. A loaded turn cuts a
// darker furrow in soil. Smooth pavement only throws water when wet.
function cycleTrace(i, p, dt) {
  const dirt = i === 6 || i === 8,
    moto = i === 6,
    wet = skyState.wet
  if (!dirt && wet < 0.17) return
  const r = p.ride,
    load = clamp(r.load + 0.47 * r.impact)
  const rear = moto ? 0.714 : i === 1 ? 0.541 : 0.59
  const x = p.x + rear * sin(r.yaw),
    s = D - rear * cos(r.yaw) * cos(tilt(D))
  if (dirt && load > 0.086) {
    const last = newestTrack()
    if (!last || s - last.s > 0.154) addTrack({ x, s, t: time, k: 8, cycle: true, moto, slide: load })
  }
  const damp = wet > 0.23
  const force = dirt ? 0.23 + 0.77 * load : wet * (0.51 + 0.49 * load)
  let n = floor(dt * force * (38 + 39 * geomDetail) + Math.random())
  while (n-- > 0) {
    const q = Math.random(),
      wind = Math.random() - 0.5
    const dust = dirt && !damp && q < 0.31
    const color = dirt ? (moto ? 0x9e7361 : 0x9e8460) : 0xb6d8ef
    spawnParticle({
      x,
      y: 0.027,
      s,
      vx: 0.291 * p.lineV + wind * 3.661,
      vy: 0.33 + 1.241 * q + 1.039 * load,
      vz: -speed * (0.29 + 0.216 * q),
      life: 0.136 + 0.064 * q,
      sz: dust ? 0.109 + 0.194 * q : 0.019 + 0.036 * q,
      c: color,
      powder: dust,
      dust,
      age: 0,
      chip: !dust && dirt,
      droplet: !dirt
    })
  }
}
// Each edge records its own contact after ankle IK, just as the underwater
// wash samples the two nozzles. A lifted skate leaves a gap in its track.
export function bladeTrace(a) {
  let mark = newestTrack()
  if (!mark?.blades || mark.t !== time) {
    mark = { s: D, t: time, k: 7, blades: true }
    addTrack(mark)
  }
  const [x, y, z] = pointInFrame(M, [0, -0.119, 0.139]),
    s = D - z
  const pressure = step(0.056, 0.008, y + trackY - height(s))
  if (pressure) mark[a] = { x, s, pressure }
}
function iceCuts(u, v, w) {
  const prev = occlusion
  for (const a of signs) {
    const p = u[a],
      q = v[a]
    if (!p || !q) continue
    const load = w * min(p.pressure, q.pressure)
    const point = b => [b.x, height(b.s) - trackY + 0.007, D - b.s]
    occlusion = 1 - 0.796 * load
    beam(point(p), point(q), 0.031, 0xceeff7, cube, 0.009, 1.805)
    const size = 0.063 * load
    if (cos(q.s * 3.92) > 0.247)
      draw(gem, q.x + 0.093 * a, 0.043 + 0.137 * (1 - w), D - q.s, size, size * 0.813, size * 1.44, 0xd6f3fe, 1.805)
  }
  occlusion = prev
}
export function trailTick(o, dt) {
  const p = runner,
    r = p.ride
  if (p.jump >= 0.03 || o.hop >= 0.11 || line.grind > 0.006) return
  if (o.surf > 0.91) {
    boreTrace(p, dt)
    return
  }
  if (o.snow > 0.93 && o.id === 2) {
    snowTrace(p, dt)
    return
  }
  if (o.index === 10) return // The ice blade itself records each edge.
  if (o.wild && abs(line.kickY || 0) > 0.012) return
  if (o.wild?.cycle) {
    cycleTrace(o.index, p, dt)
    return
  }
  const turn = o.wild ? frontierSteering(p, o) : null
  if (o.index === 9) {
    snowTrace(p, dt, turn)
    return
  }
  const jet = o.wild?.water || (o.jet > 0.93 && o.id === 3),
    atv = o.atv > 0.94,
    kart = o.kart > 0.93 && !jet
  const skating = o.skate > 0.93 || o.inline > 0.93
  if (!(jet || atv || kart || skating)) return
  // Take a course-space print of the stern or rear axle. Keep each print
  // fixed to its surface, including when the chassis changes heading.
  const yaw = r.yaw + (turn ? turn.crab : o.skate > 0.93 ? 0.155 * p.low : 0),
    sn = sin(yaw),
    cs = cos(yaw)
  const kayak = o.index === 3,
    tube = o.index === 4 || o.index === 2,
    salt = o.index === 5,
    board = o.index === 11
  const back = kayak
    ? 1.134
    : tube
      ? 1.034
      : jet
        ? 0.96
        : salt
          ? 0.59
          : board
            ? 0.41 * 1.34
            : atv
              ? 0.658
              : kart
                ? 0.671
                : 0.41
  const track = kayak
    ? 0.309
    : tube
      ? 0.818
      : jet
        ? 0.426
        : salt
          ? 0.919
          : board
            ? 0.216
            : atv
              ? 0.656
              : kart
                ? 0.688
                : 0.175
  const grade = o.wild?.grade ? cos(tilt(D)) : 1
  const s = D - back * cs * grade,
    x = p.x + back * sn,
    impact = r.impact
  const dx = track * (board ? cos(yaw + r.steer * 0.204) : cs)
  const dz = track * (board ? sin(yaw + r.steer * 0.204) : sn) * grade
  const slide = clamp(r.load + 0.21 * p.low + 0.32 * impact),
    last = newestTrack()
  if (!skating && (!last || s - last.s > 0.158)) {
    const mark = { x, s, t: time, k: o.id, slide, turn: r.bank, dx, ds: dz, grade: o.index === 4 }
    if (salt) {
      mark.bowX = p.x - 1.04 * sn
      mark.bowS = D + 1.04 * cs
    }
    addTrack(mark)
  }
  for (let a of signs) {
    const outside = clamp(-a * r.bank),
      cut = slide * (0.33 + 0.91 * outside)
    const sx = x + a * dx,
      ds = s + a * dz
    if (jet) {
      const power = (0.28 + cut + 0.73 * impact) * (kayak ? 0.536 : o.index === 4 ? 0.783 : 1)
      const rate = (94 + 87 * detail) * (1 + 0.68 * power) * (kayak ? 0.68 : 1)
      let n = floor(dt * rate + Math.random())
      while (n-- > 0) {
        const v = Math.random(),
          f = Math.random(),
          mist = v < 0.36
        const x = sx + a * (v - 0.5) * 0.137,
          s = ds + 0.9 * v
        const b = {
          x,
          y: 0.054 + waveY(x, s, time),
          s,
          wash: true,
          vx: p.lineV * 0.46 + a * (2.3 + 5.7 * power * f),
          vy: 1.51 + 6.15 * power * f,
          vz: -speed * (0.7 + 0.133 * v),
          life: 0.15 + 0.12 * f,
          sz: mist ? 0.147 + 0.207 * f : 0.01 + 0.039 * f,
          c: mist ? 0xb6dee5 : f > 0.63 ? 0xe0faff : 0x99cedc
        }
        if (mist) {
          b.powder = b.dust = true
          b.age = 0
        } else b.droplet = true
        spawnParticle(b)
      }
    } else if (atv) {
      let n = floor(dt * (48 + 46 * detail + cut * 147 + 84 * impact) + Math.random())
      while (n-- > 0) {
        const v = Math.random(),
          f = Math.random(),
          dust = v < 0.34
        spawnParticle({
          x: sx + a * (f - 0.5) * 0.29,
          s: ds,
          y: 0.058,
          vx: a * (0.68 + 2.11 * v + cut * 3.1) + 0.54 * p.lineV,
          vy: 1.14 + 1.86 * v + cut * 2.56 + 1.24 * impact,
          vz: -speed * (0.49 + 0.24 * v),
          life: 0.14 + 0.11 * f,
          sz: dust ? 0.133 + 0.176 * f : 0.019 + 0.05 * f,
          c: v < 0.54 ? 0xb79469 : v < 0.8 ? 0xe9bf84 : 0xf1d2a3,
          chip: !dust,
          powder: dust,
          dust,
          age: 0
        })
      }
    } else if (salt) {
      if (Math.random() < dt * (14 + 67 * cut)) {
        const q = Math.random()
        spawnParticle({
          x: sx,
          y: 0.031,
          s: ds,
          vx: 0.183 * p.lineV + a * (0.45 + 1.24 * q),
          vy: 0.46 + 0.88 * q + 1.11 * cut,
          vz: -speed * 0.417,
          life: 0.117 + 0.073 * q,
          sz: 0.026 + 0.028 * q,
          c: q < 0.5 ? 0xe2ddc6 : 0xfaf7ed,
          chip: true
        })
      }
    } else if (kart || skating) {
      const wet = skyState.wet > 0.26
      if (!wet && cut < 0.27) continue
      if (Math.random() < dt * (wet ? 38 + 36 * cut : cut * 39)) {
        const v = Math.random()
        spawnParticle({
          x: sx,
          y: 0.043,
          s: ds,
          vx: a * (0.62 + v * 2) * cut + 0.38 * p.lineV,
          vy: 0.52 + v * 1.21,
          vz: -speed * 0.41,
          life: 0.128 + 0.072 * v,
          sz: 0.016 + 0.032 * v,
          c: wet ? 0xb3e6f6 : kart ? 0x242528 : 0xc59660,
          chip: true
        })
      }
    }
  }
}
export function drawTrails() {
  if (entities.jets[0].length) scooterWash()
  dropFadedTrails()
  for (let i = 1; i < entities.vortices.length; i++) {
    for (let side of ['left', 'right']) {
      let u = entities.vortices[i - 1][side],
        v = entities.vortices[i][side]
      if (!u || !v) continue
      let point = h => [h.x + 0.049 * sin(21 * h.t), h.y - trackY + 0.47 * (time - h.t), D - h.s]
      let w = step(0.29, 0.04, time - v.t)
      if (w > 0.02) rod(point(u), point(v), 0.021 * w, 0xd6f8ff, 1.045, 5, -1.3)
    }
  }
  for (let i = 1; i < entities.tracks.length; i++) {
    let u = entities.tracks[i - 1],
      v = entities.tracks[i]
    if (v.k !== u.k || v.s - u.s > max(0.7, speed * (v.blades ? 0.057 : 0.02))) continue
    let jet = v.k === 3,
      snow = v.k === 2,
      w = step(9, 3, D - v.s)
    if (w < 0.001) continue
    if (snow) {
      groove(u, v, w)
      continue
    }
    if (v.blades) {
      iceCuts(u, v, w)
      continue
    }
    if (v.cycle) {
      const point = p => [p.x, height(p.s) - trackY + 0.009, D - p.s]
      const old = occlusion
      occlusion = 1 - 0.683 * w * min(v.slide, u.slide)
      beam(point(u), point(v), v.moto ? 0.137 : 0.089, v.moto ? 0x422e24 : 0x583922, cube, 0.011, 3.27)
      occlusion = old
      continue
    }
    if (v.bowS !== undefined) {
      // Salt-crust impressions follow the yacht's three tire contacts.
      const old = occlusion
      occlusion = 1 - w * (0.249 + 0.166 * v.slide)
      for (let a = -1; a <= 1; a++) {
        const point = p => {
          const s = a ? p.s + a * p.ds : p.bowS
          return [a ? p.x + a * p.dx : p.bowX, height(s) - trackY + 0.008, D - s]
        }
        beam(point(u), point(v), a ? 0.132 : 0.089, 0xb8b6aa, cube, 0.011, 3.27)
      }
      occlusion = old
      continue
    }
    for (let a of signs) {
      if (jet) {
        // The sheet below handles aerated water. Reserve geometry for spray
        // thrown out of the water, with a stronger lip on the outside of a turn.
        const age = time - v.t,
          cut = v.slide * max(0, -a * v.turn)
        const x = v.x + a * (v.dx + age * (4.67 + 3.1 * cut) + 0.064 * sin(v.s * 7.74))
        const z = D - v.s - a * v.ds
        const spray = 0.096 + 0.146 * cut + 0.014 * sin(v.s * 2.51)
        // The whitewater reach drops almost a metre across a wake.
        const y = waveY(x, D - z, time) + spray * 0.63 + (v.grade ? height(D - z) - trackY : 0)
        if (sin(v.s * 16.2 + a) > 0.12) {
          const old = occlusion,
            prev = layer
          layer = 2
          occlusion = 0.61
          draw(softPuff, x, y, z, 0.263 * w, spray * 1.6 * w, 0.323 * w, 0xb7e6f4, 8.31)
          layer = prev
          occlusion = old
        }
      } else if (v.k === 8) {
        for (let j of [0, 1]) {
          const point = p => [
            p.x + a * (p.dx + 0.094 * j),
            height(p.s + a * p.ds) - trackY + 0.011 + j * 0.013,
            D - p.s - a * p.ds
          ]
          beam(point(u), point(v), (0.172 - 0.118 * j) * w, j ? 0xf1d399 : 0xa37949, cube, 0.022, 3.27)
        }
      } else if (v.k === 6 && v.slide > 0.26) {
        const point = p => [p.x + a * p.dx, height(p.s + a * p.ds) - trackY + 0.01, D - p.s - a * p.ds]
        const rubber = w * (0.06 + 0.124 * clamp(0.39 - a * v.turn)) * step(0.26, 0.72, v.slide)
        beam(point(u), point(v), rubber, 0x16181a, cube, 0.012, 3.27)
      }
    }
  }
}
