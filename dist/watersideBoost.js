'use strict'
import { abs, at, cam, clamp, cos, draw, floor, gem, geomDetail, max, min, mix, rod, sin, step } from './render.js'
import { fleck } from './worldModels.js'
import { courseAt, height, signs, skyState, tilt } from './route.js'
import { jetTrail, trackList, waveY } from './dynamics.js'
import { mount } from './motion.js'
import { runner } from './rider.js'
import { boostSeconds } from './boost.js'
import { boreLevel } from './surf.js'
// Load the controls on the opening surge, then settle into a speed
// stance. Weight comes off before the release, duck or aerial catch.
function waterBoostContact(o) {
  const ride =
    o.id === 3 ? o.jet : o.id === 5 ? o.swim : o.id === 9 ? o.surf : o.id === 8 ? o.atv : o.id === 4 ? o.skate : 0
  return step(0.62, 0.992, ride) * step(0.584, 0.023, o.hop) * step(0.49, 0.018, o.gather || 0)
}
export function waterBoostPose(m, p, o) {
  if (o.studio || o.neutral || p.fall) return
  const power = waterBoostContact(o) * line.thrust * step(0.467, 0.052, p.low) * step(0.429, 0.023, p.jump)
  if (power < 0.001) return
  const t = boostSeconds - line.surge
  const load = (m.waterLoad = power * (1 + 0.321 * step(0.053, 0.211, t) * step(0.667, 0.253, t)))
  const cycle = sin(t * 8.76 + 0.23)
  if (o.id === 3) {
    // Keep a firm seat. The hands stay on the bars as the chest comes
    // forward over them, with a second response when the hull lands.
    m.lean -= load * (0.147 + 0.051 * m.r.impact)
    m.roll -= load * 0.046 * m.r.bank
  } else if (o.id === 5) {
    // One hard scissor kick into the surge, then streamline both fins.
    m.finDrive = 1 + power * mix(0.409, -0.544, step(0.253, 0.971, t))
    m.lean -= 0.084 * load
    m.roll += 0.065 * power * sin(t * 4.38)
  } else if (o.id === 8) {
    // Take some weight on the pegs without detaching from the saddle.
    m.hips += load * (0.024 + 0.009 * cycle)
    m.lean -= load * (0.173 + 0.046 * m.r.impact)
    m.shoulder -= 0.058 * power * m.r.steer
  } else {
    const surf = o.id === 9
    const pump = (m.waterPump = surf ? sin(7.77 * t + 0.286) : 0.21 * cycle)
    const weight = load * (0.87 + 0.268 * pump)
    m.hips -= weight * (surf ? 0.117 : 0.107)
    m.lean -= weight * (surf ? 0.177 : 0.242)
    m.spine = (m.spine || 0) - weight * (surf ? 0.138 : 0.171)
    m.shoulder -= weight * (surf ? 0.067 : 0.184)
    m.roll += 0.074 * power * m.r.bank + (surf ? 0.064 * pump * power : 0)
  }
}
export function waterBoostArms(m, o, a, hand, elbow) {
  const w = m.waterLoad
  if (o.id === 4) {
    // The low front arm covers the forward knee, the rear arm tucks
    // into the slipstream. Open up to counter a lane change.
    const k = clamp(w * (0.873 - 0.327 * m.effort))
    hand[0] = mix(hand[0], a * (a > 0 ? 0.519 : 0.431), k)
    hand[1] = mix(hand[1], a > 0 ? 0.243 : 0.159, k)
    hand[2] = mix(hand[2], a > 0 ? -0.317 : 0.417, k)
    elbow[0] += a * 0.222 * k
  } else if (o.id === 9) {
    hand[0] -= 0.047 * w * a
    hand[1] += w * (0.136 * a - 0.102 + 0.098 * m.waterPump)
    hand[2] -= 0.142 * w * a
    elbow[0] += a * 0.132 * w
    if (m.gear[a]) {
      const knee = mount(m.gear.hip, ...m.gear[a].B)
      const clear = step(0.422, 0.116, Math.hypot(hand[1] - knee[1], hand[2] - knee[2])) * clamp(w)
      hand[0] += a * clear * clamp(0.247 + a * (knee[0] - hand[0]), 0, 0.33)
      hand[1] += 0.171 * clear
      elbow[0] += 0.38 * clear * a
    }
  } else elbow[0] += a * w * (o.id === 5 ? 0.077 : 0.156)
}

// Use the actual wet prints, rear axle samples or scooter nozzles.
// Resample in metres. A droplet belongs to a location in the course,
// including after a hard opposite-lane correction or a replayed turn.
export function waterBoostWake(o) {
  if (o.wild || !(o.id === 3 || o.id === 4 || o.id === 5 || o.id === 8 || o.id === 9)) return false
  const id = o.id,
    reef = id === 5,
    pier = id === 4
  const contact = runner.jump + (pier ? line.grind + abs(line.kickY || 0) : 0)
  const power = waterBoostContact(o) * line.thrust * (reef ? 1 : step(pier ? 0.089 : 0.326, 0.01, contact))
  if (power < 0.001) return true
  const prior = occlusion,
    oldLayer = layer
  layer = 2
  if (pier) wheelLamps(power)
  for (let a of signs) {
    const rail = reef ? jetTrail(a) : pier ? line.stream : trackList()
    const last = rail.at(-1)
    if (!last || (last.k !== undefined && last.k !== id)) continue
    const start = D - last.s + (pier ? last.rear : 0)
    const reach = min(reef ? 5.912 : 3.853, cam.z - 1.168 - start)
    if (reach <= 0.147) continue
    const n = (reef ? 19 : 13) + floor(geomDetail * (reef ? 12 : 9))
    const spacing = (reef ? 5.928 : 3.879) / n
    const head = floor(last.s / spacing)
    let index = rail.length - 1,
      prev = null
    for (let j = 0; j < n; j++) {
      const i = head - j,
        s = i * spacing,
        d = last.s - s
      if (d >= reach) break
      while (index > 0 && rail[index - 1].s > s) index--
      const b = rail[index],
        c = rail[index - 1] || b
      if ((c === b && s < b.s - 0.03) || (c.k !== undefined && c.k !== id) || b.s - c.s > max(1.05, speed * 0.044))
        break
      const f = clamp((s - c.s) / max(0.0001, b.s - c.s)),
        u = d / reach
      const x = mix(c.x, b.x, f),
        z = D - s
      const phase = i * 2.632 + a * 1.954
      const q = 0.5 + 0.5 * sin(i * 34.69 + a * 5.113),
        v = 0.5 + 0.5 * cos(i * 13.23 - 1.67 * a)
      const k = power * step(0.997, 0.618, u) * step(0, 0.133, d)
      if (reef) {
        const y = mix(c.y, b.y, f) - trackY
        propellerBoost(a, x, y, z, d, k, phase, q, v)
        continue
      }
      const surf = id === 9,
        dx = surf ? 0.19 : mix(c.dx, b.dx, f),
        ds = surf ? 0 : mix(c.ds, b.ds, f)
      const side = x + a * dx,
        back = z - a * ds
      if (pier) {
        const tail = back + mix(c.rear, b.rear, f)
        prev = wheelBoost(a, side, height(D - tail) - trackY, tail, d, k, q, v, prev)
        continue
      }
      const turn = surf
        ? runner.ride.bank + 0.386 * sin(7.77 * (boostSeconds - line.surge) + 0.286) - 0.17
        : mix(c.turn, b.turn, f)
      if (id === 8) tyreBoost(a, side, back, d, k, phase, q, v, turn)
      else planingBoost(a, side, back, d, k, phase, q, v, turn, surf)
    }
  }
  occlusion = prior
  layer = oldLayer
  return true
}
// A steel-blue central thrust jet and two thinner curtains off the
// chine. On the bore, only the weighted rail lifts the tall spray.
function planingBoost(a, x, z, d, k, t, q, v, bank, surf) {
  const cut = clamp(-a * bank),
    load = surf ? 0.49 + 1.17 * cut : 0.76 + 0.39 * cut
  const spread = surf ? 0.372 + 0.41 * cut : 0.32 + 0.12 * cut
  const dx = 0.047 + (0.85 + 0.34 * q) * spread * d
  const side = x + a * dx,
    h = surf ? boreLevel(side, z) : waveY(side, D - z, time)
  const rise = max(0, load * d * (0.337 + 0.318 * v) - 0.071 * d * d)
  const y = h + 0.062 + rise
  const tint = surf ? 0xddffef : 0xb3eaff
  const r = (0.019 + 0.033 * v) * (1 + 0.069 * d)
  occlusion = 1 - k * (0.43 + 0.36 * q)
  draw(gem, side, y, z, r, 0.018 + r * v, r * 2.17, tint, 8.042)
  occlusion = 1 - 0.854 * k
  draw(
    gem,
    x + a * (dx + d * 0.139 * q),
    y + 0.19 * v * d,
    z + 0.122 * q,
    r * 0.39,
    r * 0.72,
    r * 1.491,
    0xe4fffe,
    8.042
  )
  if (sin(t) > 0.032 || surf) {
    const width = 0.36 + 0.236 * d
    occlusion = 1 - k * (0.47 + 0.29 * v)
    draw(fleck, side, h + 0.036 + 0.44 * rise, z, width, 0.172 + 0.75 * rise, width * 0.91, tint, 8.31)
    if (surf && cut > 0.044) {
      occlusion = 1 - 0.873 * k * cut
      draw(
        fleck,
        side + a * 0.13 * rise,
        h + 0.089 + 0.863 * rise,
        z,
        0.188 + 0.194 * d,
        0.164 + 0.187 * rise,
        0.481,
        tint,
        8.32
      )
    }
  }
  if (!surf) {
    const x0 = x - 0.418 * a + a * d * (0.11 + 0.119 * q)
    const fy = waveY(x0, D - z - 0.46, time)
    const thrust = 0.13 + d * (0.397 - 0.09 * d + 0.081 * v)
    occlusion = 1 - k * (0.58 + 0.31 * q)
    draw(fleck, x0, fy + thrust * 0.67, z + 0.459, 0.204 + 0.211 * d, 0.257 + 0.191 * d, 0.821, 0xd2f3ff, 8.32)
    occlusion = 1 - k * 0.84
    draw(gem, x0, fy + thrust + 0.19 * q * d, z + 0.493, 0.031, 0.057, 0.188, 0xdeffff, 8.042)
  }
}
// Bubbles counter-rotate about each nozzle, then shear out behind the
// fins. Older bubbles rise clear of the blade tips instead of swivelling
// with the pilot. Never draw a trail above the waterline.
function propellerBoost(a, x, y, z, d, k, t, q, v) {
  const phase = a * (d * 2.688 - time * 8.42 + 0.156 * sin(t)),
    radius = 0.095 + d * (0.046 + 0.023 * q)
  const side = x + a * 0.069 * d + radius * sin(phase)
  const lift = y + d * 0.071 + radius * cos(phase)
  const r = 0.084 + 0.071 * v + 0.013 * d
  const strength = k * step(0.14, 0.69, height(courseAt(D).dive - 5) - trackY - lift)
  occlusion = 1 - 0.978 * strength
  draw(fleck, side, lift, z, r, r * 1.064, r * 1.263, 0x8eedff, 8.38)
  occlusion = 1 - 0.486 * strength
  draw(
    gem,
    x + a * 0.059 * d + 0.201 * cos(t),
    y + 0.087 * d + 0.161 * sin(t),
    z,
    0.024,
    0.026,
    0.175 + 0.19 * v,
    0x6cf1ff,
    8.042
  )
  if (q > 0.627) {
    occlusion = 1 - 0.45 * strength
    draw(fleck, x + a * 0.086 * d, y + 0.071 * d, z, 0.279 + 0.122 * d, 0.253 + 0.116 * d, 0.742, 0x69cbee, 8.32)
  }
}
// Sand leaves the rear tread in short, dense fans. Coarse clumps drop
// first, with just a little suspended grit close to the tyre.
function tyreBoost(a, x, z, d, k, t, q, v, bank) {
  const cut = clamp(-a * bank),
    spread = 0.218 + 0.204 * cut
  const side = x + a * (d * spread * (0.571 + 0.663 * q) + 0.117 * sin(t))
  const rise = 0.054 + d * (0.17 + 0.32 * v + 0.162 * cut) - d * d * 0.076
  const size = 0.026 + 0.032 * q
  if (rise > 0.015) {
    occlusion = 1 - k * 0.94
    draw(gem, side, rise, z, size * (0.57 + v), size * 0.87, size * 1.76, q > 0.53 ? 0xa16c44 : 0xebbd77, 7.12)
    occlusion = 1 - k * 0.788
    draw(gem, side + a * d * 0.167, rise + 0.139 * q * d, z + 0.04, 0.039, 0.037, 0.12, 0xffdd99, 8.042)
  }
  occlusion = 1 - k * 0.659
  draw(fleck, side, 0.153 + 0.119 * d, z, 0.463 + 0.269 * d, 0.284 + 0.213 * d, 0.726 + 0.178 * d, 0xdfad71, 8.31)
  if (q > 0.53) {
    occlusion = 1 - 0.85 * k
    draw(gem, side + a * d * 0.129, 0.126 + 0.311 * d - 0.068 * d * d, z, 0.047, 0.078, 0.184, 0xb58054, 7.12)
  }
}
// Low under-truck lights sweep past the board seams. Short reflections
// break into droplets on a wet deck and kicked grit on a dry one.
function wheelBoost(a, x, y, z, d, k, q, v, prev) {
  const side = x + a * 0.034 * d,
    wet = skyState.wet > 0.24
  const point = [side, y + 0.043 + 0.011 * q, z]
  const c = wet ? 0x7dffff : 0xffbc47
  k *= step(2.831, 0.882, d)
  if (prev) {
    occlusion = 1 - k * 0.361
    rod(prev, point, 0.078 + 0.039 * q, c, 0.93, 6, 8.042)
    occlusion = 1 - k * (0.48 + 0.42 * q)
    rod(prev, point, 0.028, 0xffefbe, 1.03, 6, 8.042)
  }
  const h = 0.031 + d * (0.076 + 0.248 * v) - 0.067 * d * d
  if (h > 0.018) {
    occlusion = 1 - k * (0.457 + 0.519 * q)
    draw(
      gem,
      side + a * d * (0.065 + 0.259 * q),
      y + h,
      z,
      0.023,
      0.026,
      0.093 + 0.057 * v,
      wet ? 0xe4ffff : 0xffca7b,
      8.042
    )
  }
  return point
}
// The illuminated wheel cores show through the urethane at their rims.
// Match the actual deck yaw and the small independent truck deflection.
function wheelLamps(power) {
  const p = runner,
    r = p.ride
  const tint = skyState.wet > 0.24 ? 0x71eaff : 0xffb22d
  const strength = power * step(0.058, 0.008, p.jump) * step(0.08, 0.002, line.grind || 0)
  if (strength < 0.002) return
  at(p.x, 0, 0, tilt(D), 0, 0, () =>
    at(0, 0, 0, 0, r.yaw + 0.155 * p.low, 0, () => {
      for (let a of signs)
        at(0, 0.084, 0.41 * a, 0, a * 0.204 * r.steer, 0, () => {
          for (let b of signs) {
            occlusion = 1 - 0.728 * strength
            rod([0.187 * b, 0, 0.079], [0.246 * b, 0, 0.079], 0.031, tint, 1, 8, 8.042)
            occlusion = 1 - 0.421 * strength
            draw(fleck, 0.217 * b, -0.059, 0.087, 0.114, 0.024, 0.326, tint, 8.042)
          }
        })
    })
  )
}
