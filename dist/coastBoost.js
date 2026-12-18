'use strict'
import { uiState } from './failsafe.js'
import {
  abs,
  at,
  cam,
  clamp,
  cos,
  draw,
  fade,
  floor,
  gem,
  geomDetail,
  half,
  max,
  min,
  mix,
  rod,
  sin,
  sqrt,
  step
} from './render.js'
import { softPuff } from './models.js'
import { kartSpits } from './boostAudio.js'
import { fleck, hullMesh } from './worldModels.js'
import { height, mod, section, signs, skyState } from './route.js'
import { newestTrack, newestVortex, trackList, vortexList } from './dynamics.js'
import { axisOf, dot3, pointInFrame } from './attachments.js'
import { boostSeconds } from './boost.js'
import { kartOutlet } from './karts.js'
// Only the live rider gets a set of thrust contacts. This short-lived
// reference stays on this frame's pose, never on an echo or a rewind save.
export function coastBoostPose(m, p, o) {
  if (o.studio || o.neutral || p.fall) return
  if (o.id !== 6) return coastDrivePose(m, p, o)
  const ride = o.kart
  const contact = step(0.62, 0.992, ride) * step(0.58, 0.021, o.hop) * step(0.49, 0.018, o.gather || 0)
  if (contact < 0.001) return
  const seconds = boostSeconds - line.surge,
    k = contact * line.thrust
  const shove = step(0.036, 0.19, seconds) * step(0.641, 0.263, seconds)
  const load = k * (1 + 0.234 * shove) * step(0.477, 0.024, m.duck) * step(0.313, 0.026, m.leap)
  o.boostGear = m.gear
  m.gear.boost = { k, contact, load }
  if (!load) return
  // Brace over the wheel. The pedals, wheel and seat keep the same mounts.
  m.lean -= 0.184 * load
  m.shoulder -= 0.038 * m.r.steer * load
  m.neckLift = 0.066 * load
}
export function coastBoostWake(o) {
  const gear = o.boostGear
  if (!gear?.boost) return
  if (o.id === 6) {
    if (gear.kart) kartFlames(gear)
    return
  }
  if (o.id === 1) wingMist(gear.boost)
  else if (o.id === 2) shearSnow(gear)
  else pushWake(gear, o.id === 7)
}

// Pressure pulses share the five attacks in the engine sound.
// The two outlets are also the sources of the warm local light.
export const exhaustLight = { power: 0, left: [0, 0, 0], right: [0, 0, 0] }
const exhaustPlume = hullMesh(
  [
    [0, 0, 0],
    [0.015, 0.29, 0.28],
    [0.151, 0.383, 0.369],
    [0.278, 0.467, 0.452],
    [0.471, 0.381, 0.418],
    [0.652, 0.334, 0.275],
    [0.81, 0.177, 0.213],
    [1, 0, 0]
  ],
  12,
  2
)
function kartFlames(g) {
  const t = boostSeconds - line.surge
  let pop = 0
  for (const strike of kartSpits) {
    const d = t - strike
    if (d > -0.012 && d < 0.172) pop = max(pop, step(-0.012, 0.008, d) * step(0.172, 0.009, d))
  }
  const { k, contact } = g.boost
  const power = clamp(k + contact * pop * 0.901 * step(0, 0.075, line.surge))
  if (power < 0.006) return
  exhaustLight.power = power * (0.89 + 0.516 * pop + 0.089 * cos(t * 39.4))
  const m = M
  M = g.kart
  for (const a of signs) {
    const tip = kartOutlet(a)
    exhaustLight[a < 0 ? 'left' : 'right'] = pointInFrame(M, tip)
    const pulse = 0.077 * sin(t * 41 + a * 2.5) + 0.106 * sin(t * 23 - a)
    const len = (0.957 + 0.458 * pop + pulse) * (0.52 + 0.48 * power)
    const dia = (0.261 + 0.079 * pop + 0.043 * pulse) * (0.46 + 0.54 * power)
    // A blue root, hot core and separate shearing tongues. The hot gas
    // leaves parallel to the silencer, then curls into the moving air.
    at(...tip, -0.139, 0.018 * a, 0, () => {
      occlusion = 1 - 0.41 * power
      draw(softPuff, 0, 0.008, 0.156, 0.476, 0.467, 0.669, 0xff7829, 8.32)
      for (let j = 0; j < 5; j++) {
        const phase = 21 * t + 2.05 * a + j * 2.44
        const q = sin(phase),
          r = cos(1.479 * phase)
        const angle = j === 0 ? 0 : j === 1 ? -0.072 : 0.092 * r + 0.063 * (j - 3)
        const spread = j < 2 ? 0.011 * q : 0.114 * q + 0.028 * a
        const size = j === 0 ? 0.524 : j === 1 ? 1 : 0.392 + 0.046 * q
        const l = j === 0 ? 0.316 : j === 1 ? 1 : 0.681 + 0.188 * r
        occlusion = 1 - power * (j === 0 ? 0.952 : j === 1 ? 0.917 : 0.694)
        at(0, 0, -0.008, half + angle, spread, 0.089 * q, () => {
          draw(
            exhaustPlume,
            0,
            0,
            0,
            dia * size,
            len * l,
            dia * size,
            j === 0 ? 0x6ad6ff : j === 1 ? 0xff8226 : 0xff510d,
            j === 0 ? 8.181 : 8.214
          )
        })
      }
      for (let j = 0; j < 6 + 6 * geomDetail; j++) {
        const u = mod(4.36 * t + j * 0.618034 + 0.381 * a, 1)
        const z = (0.246 + u * 1.314) * len
        const dx = (0.061 + u * 0.214) * sin(24.346 * j + a),
          dy = (0.067 + 0.124 * u) * cos(j * 13.74) + 0.104 * u * u
        occlusion = 1 - 0.855 * power * step(1, 0.473, u) * step(0, 0.249, u)
        draw(gem, dx, dy, z, 0.014, 0.014, 0.062 + 0.127 * u, j % 3 ? 0xffb32c : 0xff6630, 8.042)
      }
    })
  }
  M = m
}

// Give each sport its own impulse without retiming a planted leg.
function coastDrivePose(m, p, o) {
  const id = o.id,
    run = id === 0,
    wing = id === 1,
    snow = id === 2
  // Use posture's normalized transfer distances. Let the hands and feet
  // finish the catch before the new stance takes over.
  const entry = run
    ? step(-8, -16, o.a) * step(0, max(3.1, 0.26 * speed), section(D).u)
    : wing
      ? step(14, 24, o.a) * step(-19, -27, o.b)
      : snow
        ? step(0, 8, o.b) * step(-12, -21, o.c)
        : id === 7
          ? step(5, 13, o.street) * step(-9, -17, o.end)
          : 0
  const k = entry * line.thrust
  if (k < 0.001) return
  const t = boostSeconds - line.surge
  const peak = run ? 0.183 : wing ? 0.422 : snow ? 0.332 : 0.264
  const strike = step(0.026, peak, t) * step(peak + 0.482, peak, t)
  const off = abs(line.kickY || 0) + line.grind
  const planted = step(0.087, 0.009, p.jump + off)
  o.boostGear = m.gear
  m.gear.boost = { k: wing ? k : k * planted, strike, feet: run || id === 7, plane: run ? m.base - m.jump - o.hop : 0 }
  const open = wing ? step(0.136, 0.759, line.surge) : 1
  const brace = snow
    ? (1 - m.duck) * step(0.743, 0.016, m.leap)
    : step(0.629, 0.024, m.duck) * step(0.387, 0.014, m.leap)
  const load = (m.coastDrive =
    k * open * brace * step(0.44, 0.026, off) * (1 - 0.646 * m.effort) * (1 + 0.287 * strike))
  if (!load) return
  if (run) {
    const press = 0.5 + 0.5 * cos(p.stride * 2 - 1.38)
    // The knees already compress on landing. Recover the sprint lean
    // as the planted leg straightens, keeping the chest off the thigh.
    const land = step(0.011, 0.19, m.compressed)
    m.hips -= load * (0.019 + 0.018 * press) * (1 - land)
    m.lean -= load * (0.142 + 0.041 * press) * (1 - 0.63 * land)
    m.shoulder -= 0.109 * load * m.swing
    m.neckLift = 0.072 * load
  } else if (wing) {
    // Flatten from the sternum. Arms and cloth share the same wrists.
    m.lean -= 0.149 * load
    m.roll -= 0.086 * load * m.turn
    m.neckLift = 0.047 * load
  } else if (snow) {
    const compress = load * (0.787 + 0.287 * m.pressure + 0.13 * strike)
    m.hips -= 0.126 * compress
    m.lean -= 0.226 * compress
    m.shoulder -= 0.211 * compress
    m.roll -= 0.087 * m.edge * compress
    m.neckLift = 0.075 * load
  } else {
    const push = sin(m.r.stroke)
    m.hips -= load * (0.046 + 0.023 * push * push)
    m.lean -= load * (0.209 + 0.046 * push * push)
    m.roll += 0.078 * load * push
    m.shoulder += 0.114 * load * cos(m.r.stroke)
    m.neckLift = (m.neckLift || 0) + 0.093 * load
  }
}
export function coastDriveArms(m, o, a, hand, elbow) {
  const w = m.coastDrive
  if (o.id === 0) {
    const front = step(0.243, -0.363, hand[2])
    hand[0] += a * w * (0.057 - 0.078 * front + 0.375 * m.slide)
    hand[1] += w * (0.146 * front - 0.037)
    hand[2] += w * (0.081 - 0.126 * front)
    elbow[0] += 0.056 * w * a
  } else if (o.id === 1) {
    // Sweep the tips aft without shortening the sewn trailing edge.
    hand[0] -= a * 0.167 * w
    hand[1] -= w * (0.336 + 0.055 * a * m.turn)
    hand[2] += 0.054 * w
    elbow[0] += 0.218 * a * w
  } else if (o.id === 2) {
    // Let the outside arm open on edge. Keep the trailing glove beside
    // the hip, so releasing a boost doesn't swing it through the pack.
    const tuck = clamp(w * (0.837 - 0.397 * abs(m.edge)))
    hand[0] = mix(hand[0], a * (a > 0 ? 0.531 : 0.489), tuck)
    hand[1] = mix(hand[1], a > 0 ? 0.156 : 0.238, tuck)
    hand[2] = mix(hand[2], a > 0 ? -0.334 : 0.092, tuck)
    elbow[0] += 0.232 * w * a
  } else {
    // The skating arm recovers behind the hip while its opposite drives.
    const front = step(0.147, -0.426, hand[2])
    // Leave room for the knee until the arm has cleared the hip.
    const width = clamp(w)
    hand[0] += a * width * (2 - width) * (0.101 + 0.045 * front)
    hand[1] += w * (0.064 + 0.085 * front)
    hand[2] += w * (0.151 - 0.195 * front)
    elbow[0] += 0.078 * w * a
  }
}

// Walk fixed stations on the actual contact path. Never connect across
// a jump, an old take, or a different vehicle. Geometry has a bounded
// cost even if a previous frame spanned several metres.
function coastWakePath(path, key, spacing, margin, emit) {
  let j = path.length - 1
  const at = i => (key ? path[i]?.[key] : path[i]),
    tip = at(j)
  if (!tip) return
  const reach = min(5.7, cam.z - margin - (D - tip.s))
  if (reach < 0.35) return
  const first = floor(tip.s / spacing)
  for (let i = first; i > first - 34; i--) {
    const s = i * spacing,
      d = tip.s - s
    if (d >= reach) break
    while (j > 0 && at(j - 1)?.s > s) j--
    const b = at(j),
      c = at(j - 1)
    if (!c || !b || s < c.s || b.s <= c.s || b.s - c.s > max(1.67, speed * 0.101)) break
    const t = (s - c.s) / (b.s - c.s),
      fade = step(reach, 0.607 * reach, d)
    emit(c, b, t, mix(c.x, b.x, t), D - s, d, i, fade)
  }
}
// The ram-air suit already records the seam at each wrist. Lift rolls
// opposite ways off these two tips, with droplets separating in the curl.
function wingMist(h) {
  for (const a of signs) {
    const side = a < 0 ? 'left' : 'right',
      tip = newestVortex()?.[side]
    if (!tip || tip.t !== time) continue
    let prev = [tip.x, tip.y - trackY, D - tip.s],
      size = 0.081
    coastWakePath(vortexList(), side, 0.216, 1.34, (c, b, t, x, z, d, i, fade) => {
      const r = d * (0.057 + 0.026 * h.strike)
      const phase = d * 2.79 + 1.87 * mix(c.t, b.t, t)
      const y = mix(c.y, b.y, t) - trackY
      const curl = [x + a * r * (1.538 + cos(phase)), y + r * (sin(phase) - 0.47), z]
      const w = 0.083 + 0.193 * step(0, 1.8, d) + 0.049 * sin(2.78 * d)
      const k = h.k * fade
      if (d > 0.012) {
        occlusion = 1 - 0.869 * k
        rod(prev, curl, size, 0xc8e5f4, w / size, 7, 8.32)
        // A narrow sunlit rim appears only on the outside of each roll.
        occlusion = 1 - k * (0.41 + 0.28 * cos(phase))
        rod(prev, curl, 0.033, 0xefffff, 1.13, 6, 8.042)
        size = w
        prev = curl
      }
      const f = 0.5 + 0.5 * sin(i * 11.56 + a)
      occlusion = 1 - 0.785 * k * step(0.06, 0.88, d)
      draw(
        fleck,
        curl[0] + a * r * f,
        curl[1] - 0.074 * d * f,
        z,
        0.171 + r,
        0.149 + r,
        0.57 + 0.131 * d,
        0xc1dcea,
        8.31
      )
    })
  }
}
// Use the same centre, width and edge pressure as the physical groove.
// A hard heel-side cut throws a sheet across the outside of the turn.
function shearSnow(g) {
  const h = g.boost,
    last = newestTrack()
  if (!h.k || !g.deck || g.binding < 0.99 || !last || last.k !== 2 || last.sled || D - last.s > 0.92) return
  coastWakePath(trackList(), null, 0.219, 1.29, (c, b, t, x, z, d, i, fade) => {
    if (c.k !== 2 || b.k !== 2) return
    const edge = mix(c.edge, b.edge, t),
      slide = mix(c.slide, b.slide, t)
    const edgeWidth = 0.51 * (0.238 - 0.125 * abs(edge) + 0.11 * slide)
    const snow = height(D - z) - trackY
    for (const a of signs) {
      const cut = clamp(0.5 - a * edge),
        power = 0.29 + cut * (0.537 + 0.684 * slide) + 0.189 * h.strike
      const q = 0.5 + 0.5 * sin(i * 47.63 + a),
        v = 0.5 + 0.5 * cos(i * 36.17 - a * 3)
      const k = h.k * fade * step(0, 0.28, d)
      const lip = x + 0.135 * edge + a * edgeWidth
      const side = lip + a * d * (0.116 + power * (0.124 + 0.176 * v))
      const rise = max(0.025, d * (power * (0.356 + 0.191 * q) - 0.119 * d))
      const deep = 0.14 + 0.34 * rise
      occlusion = 1 - 0.816 * k * clamp(0.56 + power)
      draw(
        fleck,
        side,
        snow + 0.076 + 0.466 * rise,
        z,
        0.233 + 0.221 * d,
        deep + rise,
        0.536 + 0.216 * d,
        0xd3e8fd,
        8.31
      )
      occlusion = 1 - 0.786 * k
      draw(
        fleck,
        side + a * 0.057 * d,
        snow + 0.087 + rise,
        z,
        deep,
        0.157 + 0.292 * rise,
        0.494 + 0.237 * d,
        0xf7fcff,
        8.32
      )
      if (v > 0.26) {
        occlusion = 1 - k * (0.592 + 0.387 * q)
        draw(
          gem,
          side + a * (q - 0.28) * 0.21 * d,
          snow + 0.095 + rise * (0.52 + v),
          z,
          0.027 + 0.027 * q,
          0.032,
          0.103 + 0.086 * v,
          0xedffff,
          8.042
        )
      }
    }
  })
}
// Find the bottom of a banked wheel or the rounded tread in the track
// frame. Contact transfers from heel to toe before the ankle lifts.
function drivePrint(g, a, skate) {
  const sole = g.boost[a],
    up = axisOf(g.track, 1)
  const vertical = dot3(up, axisOf(sole, 1)),
    pitch = dot3(up, axisOf(sole, 2))
  let x = 0,
    y,
    z,
    push
  if (skate) {
    // Project the wheel radius into the plane of the canted axle.
    const lateral = dot3(up, axisOf(sole, 0))
    const radius = 0.047 / max(0.001, Math.hypot(vertical, pitch))
    x = -0.028 * clamp(lateral * 57, -1, 1)
    y = -0.173 - radius * vertical
    z = mix(0.108, -0.183, step(0.002, 0.032, pitch)) - radius * pitch
    push = step(0.038, 0.396, abs(lateral))
  } else {
    // Pick the supporting arc of the same outsole used by soleRise().
    const r = sqrt(pitch * pitch + 0.000061),
      lean = -pitch / r
    push = step(0.026, 0.584, pitch)
    y = -0.09
    z = 0.154 * lean - 0.056
    if (0.026 * r > 0.01 * vertical - 0.002 * pitch) {
      y = -0.08
      z = 0.18 * lean - 0.058
    }
    if (0.016 * r > 0.027 * vertical + 0.002 * pitch) {
      y = -0.053
      z = 0.196 * lean - 0.056
    }
  }
  const pos = pointInFrame(sole, [x, y, z])
  const gap =
    dot3(
      up,
      pos.map((v, i) => v - g.track[4 * i + 3])
    ) - g.boost.plane
  return { s: D, x: pos[0], back: pos[2], pressure: step(0.038, 0.009, gap) * g.boost.k, push }
}
function pushWake(g, skate) {
  const h = g.boost,
    path = line.stream
  if (!h[-1] || !h[1]) return
  const last = path.at(-1)
  if (uiState.mode === 'play' && line.surge && (!last || D - last.s > 0.079)) {
    path.push({ s: D, [-1]: drivePrint(g, -1, skate), 1: drivePrint(g, 1, skate) })
    // Keep a bracketing pair even at 30 Hz on a fast later lap.
    while (path.length > 43 || (path.length > 2 && D - path[1].s > 6.2)) path.shift()
  }
  if (!h.k) return
  const wet = step(0.086, 0.398, skyState.wet || 0)
  const tone = fade(0xffbe58, skate ? 0xd0faff : 0xe9ffff, wet)
  const glint = fade(skate ? 0xffbf5d : 0xffdf9a, 0xd6ffff, wet)
  const grit = fade(0xecbd82, 0xc8eded, wet)
  for (const a of signs) {
    const pressure = path.at(-1)?.[a]?.pressure
    if (skate && pressure > 0.05) {
      // The four bearing caps sit just outside the real wheel hubs.
      const m = M
      M = h[a]
      occlusion = 1 - 0.856 * pressure
      for (let j = 0; j < 4; j++) {
        const z = -0.183 + j * 0.097
        rod([a * 0.048, -0.173, z], [a * 0.052, -0.173, z], 0.036, glint, 1, 8, 8.042)
      }
      M = m
    }
    coastWakePath(path, a, skate ? 0.211 : 0.174, 2.06, (c, b, t, x, z, d, i, fade) => {
      const k = mix(c.pressure, b.pressure, t) * fade
      if (k < 0.027) return
      z += mix(c.back, b.back, t)
      const push = mix(c.push, b.push, t),
        y = height(D - z) - trackY
      const q = 0.5 + 0.5 * sin(i * 13.7 + a * 1.4),
        v = 0.5 + 0.5 * cos(i * 18.13 - a)
      if (skate) {
        // The sideways push strips water or loose road grit off the edge.
        const dx = d * (0.06 + (0.089 + 0.187 * push) * q)
        const rise = max(0.018, d * (0.113 + 0.231 * v + 0.137 * push - 0.091 * d))
        const strength = k * (0.58 + 0.317 * push)
        occlusion = 1 - strength
        draw(gem, x + a * dx, y + 0.036 + rise, z, 0.031, 0.034, 0.169 + 0.232 * v, tone, 8.042)
        if (wet) {
          occlusion = 1 - strength * wet
          draw(
            fleck,
            x + a * dx * 0.6,
            y + 0.062 + 0.484 * rise,
            z,
            0.169 + 0.157 * d,
            0.141 + rise,
            0.539,
            0xb6deea,
            8.31
          )
        }
        if (wet < 1) {
          occlusion = 1 - strength * (1 - wet)
          draw(gem, x + a * dx * 0.534, y + 0.029, z, 0.047, 0.021, 0.296, tone, 8.042)
        }
      } else {
        // Ballast and rain kick out in short fans on alternating footfalls.
        const force = 0.706 + 0.356 * push + 0.136 * h.strike
        const dx = 0.047 + d * (0.121 + 0.184 * q) * force,
          rise = max(0.031, d * (force * (0.276 + 0.394 * v) - 0.137 * d))
        const lift = y + 0.137 + rise
        occlusion = 1 - k * 0.729
        draw(fleck, x + a * 0.714 * dx, lift, z, 0.222 + 0.146 * d, 0.181 + rise, 0.434 + 0.088 * d, grit, 8.31)
        occlusion = 1 - k * 0.945
        draw(gem, x + a * dx, lift + 0.113 * q, z, 0.052, 0.045, 0.091 + 0.176 * q, tone, 8.042)
        if (v > 0.45) draw(gem, x - a * 0.459 * dx, lift + 0.107 * v, z, 0.031, 0.033, 0.078 + 0.19 * v, glint, 8.042)
      }
    })
  }
}
