'use strict'
import {
  PI,
  TAU,
  at,
  beam,
  cam,
  clamp,
  cos,
  cube,
  cyl,
  draw,
  exp,
  fade,
  floor,
  gem,
  max,
  mix,
  rod,
  sin,
  sqrt,
  step,
  transform
} from './render.js'
import { softPuff } from './models.js'
import { gull } from './worldModels.js'
import { cliffKite, kiteFeather, speedWing } from './updraft.js'
import { LANE, birdColors, boat, cream, mod, orange, plane, signs } from './route.js'
import { waveY } from './dynamics.js'
import { mount } from './motion.js'
import { beachGuest, beachOval, linen, parasol, resort, walkingGuest } from './strand.js'
import { crowdReaction, liveries, obstacleS } from './traffic.js'
import { frontierBirdHeight, wildHazard } from './frontierObstacles.js'
import {
  boreLevel,
  porpoiseGlide,
  riderFoil,
  riverDolphin,
  riverSuits,
  riverSwimmer,
  strokePhase,
  surfAttitude
} from './surf.js'
import { lifeBuoy } from './inlet.js'
import { rescueCrew } from './promenade.js'
import { bayBoom, trailingSkimmers } from './waterside.js'
import { impactLocal, impactModel } from './deflection.js'
// The Aura imparts the rider's momentum, then the actors spread out
// on separate ballistic arcs. Use distance travelled since contact, not
// speed * t, so Boost cutoffs, slow motion and reverse replay all agree.
export function livingDeflection(q, t) {
  let play
  switch (q.kind) {
    case 'guest':
    case 'parasol':
    case 'rescue':
      play = beachDeflection
      break
    case 'surfer':
    case 'porpoise':
    case 'boat':
    case 'floats':
      play = waterDeflection
      break
    case 'jelly':
    case 'ray':
    case 'turtle':
      play = reefDeflection
      break
    case 'bird':
    case 'plane':
    case 'pilot':
      play = flightDeflection
      break
    default:
      return false
  }
  const fade = occlusion,
    pass = animalPass
  const reach = 1 - exp(-11.5 * t),
    sweep = 1.847 * reach + 2.48 * t * t
  const ahead = t * (25.2 - 22.72 * t) + max(0, q.d - q.nose + 0.36) * reach
  const travel = D - q.d,
    wet = play === waterDeflection
  const brake = wet || (q.kind === 'bird' && q.h.chapter === 7)
  let advance = travel + ahead,
    land
  if (brake) {
    // Water arrests the cast on re-entry. Hawks flare as they bank so
    // the rider passes underneath before the next balloon reaches them.
    land = !wet ? 0.434 : q.kind === 'boat' ? 0.565 : q.kind === 'floats' ? 0.567 : q.kind === 'surfer' ? 0.594 : 0.62
    const age = max(0, t - land)
    const drag = (travel * age * age) / ((age + 0.032) * max(0.01, t))
    advance = travel + mix(ahead, 2.38, step(land - 0.231, land, t)) - drag
  }
  const s = q.nose + advance
  occlusion = max(fade, step(0.826, 1.147, t), brake ? step(cam.z - 4.063, cam.z - 1.883, D - s) : 0)
  if (occlusion < 1) {
    animalPass = play === beachDeflection || (q.h.chapter !== undefined && q.kind !== 'boat') ? 0 : 16
    impactLocal(q, advance, () => play(q, t, s, sweep, reach, land))
  }
  animalPass = pass
  occlusion = fade
  return true
}
function tossArc(t, span) {
  const u = clamp(t / span)
  return 4 * u * (1 - u)
}
// Blend a target into the regular two-bone solve. Hands still use the
// original shoulder and elbow lengths, including the one on the leash.
function startleArm(a, origin, hand, w, beat) {
  hand[0] = mix(hand[0], origin[0] + a * (0.368 + 0.116 * cos(beat)), w)
  hand[1] = mix(hand[1], origin[1] + 0.288 + 0.276 * sin(beat), w)
  hand[2] = mix(hand[2], origin[2] + 0.312 * cos(beat), w)
}
export function startledFace(y, z, cry) {
  if (cry > 0.01) beachOval(0, y - 0.081, z + 0.136, 0.084 * cry, 0.094 * cry, 0.036, 0x361c1b)
}
function beachDeflection(q, t, s, sweep, reach) {
  const { h, kind, side: a } = q,
    j = mod(floor(h.s / 3), 31),
    c = resort[j % 6]
  const phase = 15.1 * t + 0.486 * j,
    flail = step(0.008, 0.147, t)
  if (kind === 'rescue') {
    // Both guards let go, then lean away from the hand straps.
    const cast = step(0.028, 0.734, t),
      spin = TAU * cast
    rescueCrew(j, 0, {
      yell: b => step(0.022, 0.107, t - 0.069 * b) * step(0.72, 0.427, t - 0.069 * b),
      guard(b) {
        const startled = step(0, 0.18, t)
        return [
          b * (1.139 + 1.182 * reach + 2.12 * t * t),
          (0.648 + 0.139 * b * a) * tossArc(t, 0.716),
          0.298 * b * reach,
          -0.176 * startled,
          -b * 0.71 * reach,
          -b * 0.418 * startled
        ]
      },
      wave(b, d, arm, hand) {
        startleArm(d, arm, hand, flail, phase + 0.733 * b + 1.12 * d)
      },
      board: [
        a * (0.417 * reach + 3.96 * cast),
        2.169 + 2.737 * tossArc(t, 1.083),
        -2.242 * reach,
        spin,
        a * 0.974 * spin,
        -0.37 * a * sin(PI * cast)
      ]
    })
    return
  }
  if (kind === 'parasol') {
    // The bather sits bolt upright on the flying towel. The open canopy
    // catches the updraft on the other side and spins like a top.
    const kick = tossArc(t, 1.083),
      jump = step(0.027, 0.27, t)
    at(
      0.192 + sweep,
      1.977 * kick,
      -0.824 * jump,
      0.217 * kick,
      0.038 - 0.773 * jump,
      -0.21 * kick,
      () => {
        beachGuest(j, c, true, false, crowdReaction(h), true, 1.281 * jump)
      },
      0.92
    )
    at(
      -0.54 - sweep - 0.414 * reach,
      2.357 * kick + 1.49 * t,
      -0.18 - 1.285 * reach,
      -0.476 * reach,
      9.17 * t,
      0.71 * reach,
      () => parasol(0, 0, 0.775, 2.111, c, j)
    )
    return
  }
  const run = h.activity === 'run',
    dog = h.activity === 'dog'
  const jump = tossArc(t, 1.048),
    wobble = jump * sin(phase * 0.62)
  const launch = {
    cry: step(0.032, 0.105, t) * step(0.74, 0.43, t),
    leg(b, ankle) {
      const kick = cos(phase + 1.57 * b)
      ankle[0] = mix(ankle[0], b * (run ? 0.28 : 0.391), flail)
      ankle[1] = mix(ankle[1], 0.426 + 0.141 * kick, flail)
      ankle[2] = mix(ankle[2], 0.481 * kick, flail)
    },
    arm(b, arm, hand) {
      startleArm(b, arm, hand, flail, phase + b * 1.37)
    },
    // Keep the carried item in the walker's local handedness, including
    // people walking away from the camera or crossing diagonally.
    prop(y, board) {
      const pop = step(0.006, 0.231, t),
        spin = step(0.041, 0.859, t)
      return [
        1.417 * pop + 1.158 * spin,
        y + (board ? 1.621 : 2.236) * tossArc(t, 0.904),
        -0.716 * pop,
        spin * TAU,
        board ? -1.341 * spin : 1.4 * spin,
        -0.39 * pop
      ]
    },
    hat() {
      const pop = step(0.002, 0.199, t)
      at(-0.863 * pop, 0.883 + 1.177 * tossArc(t, 0.979), 0.023 - 0.328 * pop, -5.767 * t, 9.5 * t, 0.337 * pop, () => {
        cyl(0, 0, 0, 0.429, 0.032, linen, 1, 16, 3.62)
        cyl(0, 0.059, 0, 0.301, 0.122, linen, 0.81, 14, 3.62)
        cyl(0, 0.026, 0, 0.309, 0.033, 0x613426, 0.987, 14, 3.61)
      })
    },
    steps: 2.367 * t,
    bound: jump * (0.633 + 0.184 * sin(phase))
  }
  const spin = run ? TAU * step(0.055, 0.967, t) : 0.472 * reach + 0.192 * wobble
  at(
    a * (sweep + 0.44 * reach * tossArc(t, 0.85)),
    0.887 + (run ? 2.578 : dog ? 1.843 : 2.376) * jump,
    0,
    -0.277 * jump,
    a * spin,
    -a * (0.51 * jump + 0.096 * wobble),
    () => {
      at(0, -0.887, 0, 0, 0, 0, () => walkingGuest(h, j, c, q.nose, launch))
    }
  )
}

// An impact throws a torn sheet out of each face of the wake, then
// breaks up into smaller droplets. Root the fans at the waterline.
export function landingSpray(t, land, x, y, z, r) {
  const age = t - land + 0.051
  if (age <= 0 || age > 0.394) return
  const before = occlusion,
    pass = animalPass,
    old = layer
  animalPass = 0
  layer = 2
  const n = r > 1 ? 7 : 4
  for (const b of signs)
    for (let j = 0; j < n; j++) {
      const seed = 13.376 * j + b * 3.441 + land * 173.7,
        drift = sin(seed * 1.334)
      const u = (age - 0.026 * (1 + cos(seed))) / (0.301 + 0.061 * drift)
      if (u <= 0 || u >= 1) continue
      const wave = 4 * u * (1 - u),
        v = sin(seed),
        span = r * (0.38 + u * (0.716 + 0.261 * v))
      const dx = span * b * (0.797 + 0.24 * drift)
      const dz = r * ((j / (n - 1) - 0.5) * 1.447 + 0.376 * v + u * (0.93 + 0.331 * v))
      const lift = r * wave * (0.843 + 0.361 * drift + 0.304 * cos(2 * seed))
      const width = r * (0.237 + 0.083 * v)
      const root = [x + dx * 0.54, y - 0.116, z + dz * 0.673]
      const tip = [x + dx, y + lift, z + dz]
      occlusion = max(before, 0.183 + 0.135 * drift, step(0.395, 1, u))
      draw(softPuff, root[0], y + lift * 0.18, root[2], width * 2.14, lift * 0.812, width * 3.32, 0xd8f7fa, 8.31)
      if (j % 2) rod(root, tip, width * 0.857, 0x92deee, 0.238, 6, 1.805)
      at(...tip, -0.534 + 0.694 * u, 0, -b * (0.166 + 0.67 * u), () => {
        const drop = width * (0.43 + 0.187 * drift) * wave
        draw(gem, 0, 0, 0, drop, drop * (1.8 + 1.1 * v), drop, 0xe4fbff, 1.88)
        if (j % 3 !== 0)
          draw(
            gem,
            drop * b * 1.28,
            0.127 * wave + lift * 0.26,
            0.17 * v,
            drop * 0.471,
            drop * 1.16,
            drop * 0.496,
            linen,
            1.805
          )
      })
    }
  occlusion = before
  animalPass = pass
  layer = old
}

function waterDeflection(q, t, s, sweep, reach, land) {
  const { h, kind, side: a } = q,
    z = D - s
  const water = (dx, dz = 0) => (h.id === 9 ? boreLevel(q.x + dx, z + dz) : waveY(q.x + dx, s - dz, time))
  const faded = occlusion,
    outer = !!h.l
  // The narrowest marker centres are at ±4.98. An outside hull
  // rebounds inboard over the open water instead of crossing a quay.
  const dir = outer ? -a : a
  if (kind === 'floats') {
    // Bay marker drums, paired estuary nets and the three brass floats
    // share the same snap. Each keeps its own ribs, bands and fittings.
    const snap = 0.045,
      age = t - snap
    const dip = 0.119 * step(0, snap, t) * step(0.147, snap, t)
    if (age < 0) {
      at(0, -dip, 0, 0, 0, 0, () => {
        if (h.chapter !== undefined) wildHazard(h, s)
        else bayBoom(q.x, s)
      })
      return
    }
    const throwOut = 1 - exp(-11.5 * age)
    const scatter = (j, x, y, roll) => {
      const b = j || a,
        splash = j < 0 ? 0.493 : land
      const u = clamp(age / (splash - snap)),
        hop = tossArc(age, splash - snap),
        rebound = tossArc(t - splash, 0.245)
      // Leave a hand's width by the raft tube as the last drum drops.
      const edge = h.chapter === 4 ? 4.285 : 4.131
      const goal = outer ? (j === a ? edge * a : j ? -2.19 * a : -0.162 * a) : b * (j ? 3.44 : 1.81)
      const dx = mix(x, goal - q.x, throwOut),
        dz = j ? 0.419 * j * throwOut : -1.101 * throwOut
      const lift = (j ? 1.88 + 0.29 * j : 2.965) * hop + 0.283 * rebound
      const level = water(dx, dz)
      landingSpray(t, splash, dx, h.chapter === undefined ? level : level - water(0), dz, 0.681)
      const spin = b * PI * step(0.012, 0.911, u)
      return [
        dx,
        y + lift + level - water(x) - dip,
        dz,
        spin,
        spin * (outer && j === a ? 0.5 : 1),
        roll + b * 0.883 * (hop - rebound)
      ]
    }
    if (h.chapter !== undefined) wildHazard({ ...h, fling: scatter }, s)
    else bayBoom(q.x, s, scatter)
    // The two loose ends of the snapped hawser whip back independently.
    if (t < 0.31)
      for (const b of signs) {
        const u = step(snap, 0.31, t),
          x = b * (1.265 + 0.115 * u)
        const knee = [x + 0.26 * b * u, 0.11 + 0.533 * sin(PI * u), -0.736 * u]
        const end = [x + 0.312 * b * u, 0.11 + 0.132 * u, 0.132 - 0.42 * u]
        rod([x, water(x) - 0.502, 0], knee, 0.062 * (1 - u), 0xc78c46, 0.88, 6, 3.62)
        rod(knee, end, 0.052 * (1 - u), 0xc78c46, 0.66, 6, 3.62)
      }
    return
  }
  if (kind === 'boat') {
    const open = h.chapter === undefined || !!h.drive
    const x = dir * (outer ? 5.18 : h.chapter === undefined ? 3.595 : 3.338) * (1 - exp(-14 * t)) * step(0, 0.039, t)
    const hop = tossArc(t, land),
      jump = hop * (1.843 - 0.843 * hop),
      skip = tossArc(t - land, 0.217)
    const roll = step(0.055, land - 0.021, t),
      pitch = -0.219 * jump + 0.119 * skip
    const y = water(x),
      base = waveY(h.l * LANE, s, time)
    // A hull can spin off a wake. Its wake and mooring cannot follow
    // it through the air. The wheelhouse, motors and skipper stay put.
    at(
      x,
      y + 0.829 + (outer ? 4.029 : h.chapter === undefined ? 4.119 : 3.43) * jump + 0.247 * skip,
      0,
      pitch,
      dir * TAU * roll,
      dir * (0.177 * jump - 0.094 * skip),
      () => {
        at(0, -base - 0.829, 0, 0, 0, 0, () => boat(h, s, open, true))
      }
    )
    const u = step(0.017, 0.521, t),
      rip = step(0.012, 0.222, t)
    if (open) {
      // The life ring springs off the bow and spins past the wheelhouse.
      const bx = -dir * (outer ? 1.121 * rip : 1.623 * rip + 1.434 * u),
        bz = 1.899 - 0.88 * u
      const by = water(bx, bz) + 0.389 + (1 - u) * 0.898 + 3.447 * tossArc(t, 0.521)
      at(bx, by, bz, 2.36 * PI * u, 1.07 * sin(PI * u), 0.19 - a * TAU * u, () => lifeBuoy(0, 0, 0), 0.544)
      landingSpray(t, 0.521, bx, water(bx, bz), bz, 0.54)
    } else
      for (const b of signs) {
        // The closed cabin boats have two hanging orange fenders instead.
        const bx = b * 1.045 + (outer && a === b ? 0.156 : 1.223) * b * rip
        const bz = 0.65 + 1.581 * rip,
          y = water(bx, bz),
          splash = b < 0 ? 0.442 : 0.507
        at(bx, y + 0.321 + 2.38 * tossArc(t, splash), bz, -4.38 * u, 0.3 * u, b * TAU * u, () => {
          rod([0, 0.582, 0], [0, -0.103, 0], 0.029, 0xdab787)
          cyl(0, 0, 0, 0.183, 0.462, orange, 1, 10, 3.16)
          cyl(0, -0.011, 0, 0.195, 0.096, cream)
        })
        landingSpray(t, splash, bx, y, bz, 0.41)
      }
    landingSpray(t, land, x, y, 0, 1.493)
    return
  }
  if (kind === 'porpoise') {
    const u = clamp(t / land),
      tail = time * 4.48 + h.s,
      phase = tail + 7.84 * u
    const { drift, yaw, tilt, up, color } = porpoiseGlide(h, q.nose, z, tail)
    // Vault across the face of the bore. The curl starts at |x|=4.34.
    const x = mix(drift, dir * (outer ? 3.511 : 2.766), 1 - exp(-11.5 * t)),
      y = water(x)
    const hop = tossArc(t, land),
      dive = step(land - 0.051, land + 0.109, t)
    if (t < land + 0.118) {
      occlusion = max(faded, step(land + 0.017, land + 0.118, t))
      at(
        x,
        y + up + 3.113 * hop - 1.266 * dive,
        0,
        0.086 * sin(tail),
        yaw + dir * 1.313 * hop,
        0.042 * sin(0.65 * tail),
        () => {
          at(
            0,
            0,
            0,
            -0.115 + 0.432 * tilt - TAU * u,
            0,
            -0.324 * dir * hop,
            () => riverDolphin(phase, 1, color),
            1.174
          )
        }
      )
      occlusion = faded
    }
    landingSpray(t, land, x, y, 0, 1.165)
    return
  }
  // On the bore the rider goes over the crest, the deck skips the other
  // way. A standing rider hangs onto the paddle for the whole rotation.
  const v = h.variant,
    paddle = h.activity === 'paddler',
    sup = !paddle && v % 4 === 2
  const phase = strokePhase(h),
    beat = time + h.s * 0.381
  const yaw = paddle ? 0.062 * sin(phase) : 0.379 * sin(beat * 0.67) + 0.23 * (v % 2 ? 1 : -1)
  const edge = paddle ? 0.081 * sin(phase) : 0.053 * cos(beat * 1.74)
  const dx = dir * (outer ? 3.899 : 2.849) * (1 - exp(-11.5 * t)),
    hop = tossArc(t, land)
  const up = surfAttitude(q.x + dx, z, yaw, edge),
    flail = step(0.019, 0.145, t)
  if (t < land + 0.143) {
    const facing = step(0.052, land - 0.011, t)
    const sling = {
      cry: step(0.054, 0.139, t) * step(0.654, 0.427, t),
      surface: { y: 0, pitch: up.pitch * (1 - flail), bank: up.bank * (1 - flail) },
      arm(b, arm, hand) {
        startleArm(b, arm, hand, flail, 14.51 * t + 1.47 * b)
      },
      leg(b, ankle) {
        ankle[0] += 0.257 * b * flail
        ankle[1] += 0.298 * flail
        ankle[2] += 0.227 * b * sin(15.43 * t) * flail
      },
      kick(b, A, B, C) {
        // Rotate about the hip to retain both segment lengths.
        const angle = flail * (0.523 * b * sin(12.52 * t) + 0.211 * cos(8 * t))
        for (const p of [B, C]) {
          const y = p[1] - A[1],
            z = p[2] - A[2]
          p[1] = A[1] + cos(angle) * y - sin(angle) * z
          p[2] = A[2] + sin(angle) * y + cos(angle) * z
        }
      }
    }
    occlusion = max(faded, step(land + 0.023, land + 0.143, t))
    const py = sup ? 0.907 : 0.331
    at(
      dx,
      py + up.y + 2.681 * hop - 1.49 * step(land - 0.039, land + 0.143, t),
      0,
      (paddle ? 1.127 : -0.441) * hop,
      -dir * 0.486 * hop,
      -dir * TAU * facing,
      () => {
        at(0, -py, 0, 0, 0, 0, () => riverSwimmer(h, s, 1, sling))
      }
    )
    occlusion = faded
  }
  const bx = -a * (outer ? 1.796 : 2.639) * step(0.044, 0.344, t),
    bz = -1.836 * reach
  const deck = surfAttitude(q.x + bx, z + bz, yaw, edge)
  const skip = tossArc(t, 0.473) + 0.272 * tossArc(t - 0.473, 0.193)
  at(bx, deck.y + 1.447 * skip, bz, 0, yaw + 0.712 * skip, 0, () => {
    at(
      0,
      0,
      0,
      deck.pitch - 0.373 * skip,
      0,
      deck.bank + edge + a * TAU * step(0.034, 0.471, t),
      () => {
        riderFoil(riverSuits[sup ? v : (v + 5) % 8], 1)
      },
      sup ? 1.25 : 1,
      sup ? 1.66 : 1,
      1
    )
  })
  landingSpray(t, 0.473, bx, deck.y, bz, 0.769)
  landingSpray(t, land, dx, up.y, 0, sup ? 1.286 : 1.05)
}

function reefDeflection(q, t, s, sweep, reach) {
  const a = q.side,
    jelly = q.kind === 'jelly',
    ray = q.kind === 'ray'
  const u = step(0.035, 0.854, t),
    hop = tossArc(t, 1.127),
    spin = TAU * u
  const spread = u => (jelly ? 0.61 + 0.95 * step(0.766, 0.319, u) : 0.61)
  const x = a * (sweep + spread(t) * reach),
    pivot = jelly ? 1.827 : ray ? 2.316 : 0.941
  const squeeze = step(0, 0.114, t) * step(0.271, 0.114, t)
  const jet = step(0.082, 0.302, t) * step(0.836, 0.389, t)
  // Compress around the rim before a fast intake and upward jet.
  // The whole membrane and all nine tentacles share one deformation.
  if (jelly) {
    const stretch = 1 - 0.491 * squeeze + 0.157 * jet,
      r = 1 / sqrt(stretch)
    at(
      x,
      pivot + 3.426 * jet + 0.807 * u,
      0,
      -0.294 * jet,
      0.921 * spin,
      -a * 0.862 * jet,
      () => {
        at(0, -pivot, 0, 0, 0, 0, () => impactModel(q))
      },
      r,
      stretch,
      r
    )
  } else {
    // A ray shows its entire belly on a banking roll. The turtle spins
    // shell-first, with both pairs of flippers still swimming.
    const y = ray ? 1.456 * hop : 2.516 * hop
    at(
      x,
      pivot + y,
      0,
      ray ? 0.374 * hop : -0.977 * hop,
      a * (ray ? PI * u : 1.631 * spin),
      a * (ray ? -spin : 0.97 * hop),
      () => {
        at(0, -pivot, 0, 0, 0, 0, () => impactModel(q))
      }
    )
  }
  // The jet blows a hollow bubble ring. Rays trail two curved rows
  // off the tips and the turtle leaves a helix above the sand.
  const old = occlusion
  animalPass = 0
  for (let j = 0; j < (jelly ? 22 : 18); j++) {
    const b = j % 2 ? 1 : -1,
      v = mod(j * 0.619 + q.h.s * 0.157, 1)
    const age = t - (jelly ? 0.109 + 0.067 * v : 0.034 * j)
    if (age <= 0 || age > 0.567) continue
    const f = age / 0.567,
      r = 0.075 + 0.143 * v
    const emit = t - age,
      swim = 1 - exp(-11.5 * emit)
    const dx = a * ((1.847 + spread(emit)) * swim + 2.48 * emit * emit)
    const phi = TAU * (jelly ? j / 22 + 0.173 * f : step(0.035, 0.854, emit))
    const radius = jelly ? 0.386 + 1.676 * f : ray ? 1.239 * b : 0.779
    const py = jelly ? 1.028 + 1.336 * f : pivot + (ray ? 1.456 : 2.516) * tossArc(emit, 1.127) + 0.83 * f
    const px = dx + radius * cos(phi),
      y = py + radius * sin(phi) * (jelly ? 0.237 : ray ? -a : 1)
    const z = (jelly ? radius * sin(phi) : 0) + 1.814 * f + 0.227 * v
    occlusion = max(old, step(0.47, 1, f))
    draw(softPuff, px, y, z, r, r * 1.16, r, 0xc5fcff, 8.39)
    if (j % 3 === 0) draw(gem, px - 0.028, y + 0.017, z, r * 0.376, r * 0.495, r * 0.373, 0xeaffff, 1.87)
  }
  occlusion = old
}

function flightDeflection(q, t, s, sweep, reach) {
  const { h, side: a } = q
  if (q.kind === 'bird') {
    const flock = h.chapter === undefined && h.id === 1
    const river = h.id === 9,
      hawk = flock || h.chapter === 7
    const flap = time + h.s,
      rise = step(0.013, 0.507, t),
      bank = sin(PI * step(0.012, 0.81, t))
    const v = h.variant & 1,
      accel = flap + 2.547 * t - 0.971 * t * t
    if (flock) {
      // The low pair peel away on opposite headings, missing the large
      // kite that flares and turns back towards the mountains.
      const lean = 0.131 * sin(flap * 2.014),
        low = 1.195 + 0.072 * sin(flap * 2.711)
      at(
        a * sweep,
        low + 2.538 * rise + 1.672 * reach,
        0,
        0.064 + 0.087 * sin(flap * 1.765) - 0.619 * bank,
        0.069 * sin(1.59 * flap) + a * PI * rise,
        lean - a * 1.087 * bank,
        () => {
          cliffKite(accel, v ? 0x392325 : 0x2b2934, v ? 0xd76d26 : 0xe48a30, 1, 1 - reach)
        },
        0.968
      )
      for (const b of signs) {
        const y = 0.258 + 0.17 * sin(flap * 1.913 + b)
        at(
          b * (0.686 + sweep + 1.131 * rise),
          y + 2.57 * reach + (0.939 + 0.342 * b) * rise,
          -1.967 + b * 0.396 - 0.72 * rise,
          0.056 - 0.473 * bank,
          b * (0.107 + 2.47 * rise),
          -b * 0.178 - 0.617 * lean - 0.62 * b * bank,
          () => cliffKite(accel + 0.717 * b, 0x2a2025, 0xbd7134, 1),
          0.448
        )
      }
    } else if (h.chapter !== undefined) {
      const y = frontierBirdHeight(h.chapter)
      // Stay in the open span under the estuary and sandstone bridges.
      const x = (a * 3.09 - q.x) * reach + a * 0.311 * bank
      at(x, y + 1.372 * rise + 1.227 * reach, 0, -0.577 * bank, a * PI * rise, -a * 1.03 * bank, () => {
        at(0, -y, 0, 0, 0, 0, () => impactModel(q))
      })
    } else {
      const w = river ? boreLevel(q.x, D - s) : waveY(q.x, s, time) * 0.43
      const y = w + (river ? 1.666 : 1.912) + 0.014 * sin(4.37 * flap)
      const color = fade(0xfff6df, birdColors[h.variant % 4] || cream, 0.32)
      if (river) {
        const current = obstacleS(h),
          behind = D - current
        if (behind < 8)
          at(0, 0, s - current, 0, 0, 0, () => trailingSkimmers(flap, 1.666 + boreLevel(q.x, behind), behind, color))
      }
      at(
        (a * 3.094 - q.x) * reach,
        y + 2.186 * rise + 0.694 * reach,
        0,
        -0.053 - 0.756 * bank,
        -0.119 * cos(flap * 1.51) + a * PI * rise,
        0.048 * sin(flap * 1.72) - a * 0.98 * bank,
        () => gull(accel, color, 1 - reach, river),
        0.98
      )
    }
    // Lightweight primaries cartwheel down after the startled flock.
    const old = occlusion
    for (let j = 0; j < (flock ? 11 : 7); j++) {
      const b = j % 2 ? 1 : -1,
        v = mod(j * 0.618 + 0.147 * h.s, 1),
        f = (t - 0.046 - 0.139 * v) / (0.617 + 0.274 * v)
      if (f <= 0 || f >= 1) continue
      const x = b * (0.286 + 0.587 * v + 2.789 * f) + a * 0.458 - q.x * step(0, 0.57, f)
      const y =
        (hawk ? 1.487 : 1.938) +
        f * (4.261 + 2.43 * v - 5.72 * f) +
        (h.chapter === 7 ? 1.225 * step(0.084, 0.31, t) : 0)
      const col = j % 3 ? (hawk ? 0x533529 : 0xeeeada) : hawk ? 0xf1d49d : 0x313644
      occlusion = max(old, step(0.584, 1, f))
      at(x, y, 0.712 * f + 1.527 * v, 11.263 * f + v, 8.771 * f, j + 5.268 * f, () => {
        draw(kiteFeather, 0, 0, 0, 1.274, 0.926, 1.462, col, 5.37)
        rod([0, -0.098, 0], [0, 0.307, -0.142], 0.021, linen, 0.284, 5)
      })
    }
    occlusion = old
    return
  }
  // A full loop for the speed wing. The prop plane pulls up, rolls out
  // inverted, then flies away from the player. Sample each trailing edge
  // in its own rotating frame to draw curved smoke and sewn streamers.
  const pilot = q.kind === 'pilot',
    wild = h.chapter !== undefined
  const old = occlusion,
    prev = []
  const count = pilot ? 7 : 12
  for (let i = 0; i <= count; i++) {
    const age = i * (pilot ? 0.022 : 0.029),
      u = t - age
    if (u < 0) break
    const clock = time + h.s - age,
      f = step(0.046, pilot ? 0.817 : 0.788, u)
    const pulse = sin(PI * f),
      snap = 1 - exp(-11.5 * u),
      curl = 2.48 * u * u
    // Keep the roll beneath the narrow sandstone spans. As the plane
    // turns away, keep climbing above the next inbound aircraft.
    const x = wild
      ? (a * 3.092 - q.x) * snap + a * 0.347 * pulse
      : a * ((pilot ? 1.86 : 2.24) * snap + curl + 0.726 * pulse)
    const y = pilot ? 1.329 + 0.082 * sin(clock * 1.571) : wild ? 2.558 : 2.63 + 0.052 * sin(clock * 2)
    const lift = pilot
      ? 1.967 * snap + 2.477 * pulse + 0.56 * f
      : wild
        ? 1.159 * snap + 1.407 * pulse + 1.482 * f * f
        : 1.047 * snap + 1.794 * pulse
    const z = (pilot ? 8.47 : 12.027) * age
    let frame
    at(
      x,
      y + lift,
      z,
      -f * (pilot ? TAU : PI),
      a * (0.591 * pulse + 0.328 * f),
      a * (pilot ? -0.697 * pulse : PI * f),
      () => {
        if (pilot) {
          const roll = (h.variant & 1 ? 1 : -1) * (0.143 + 0.125 * sin(clock * 2.13))
          frame = transform(0, 0, 0, -0.288 + 0.037 * sin(2 * clock), PI + 0.061 * 0.103 * sin(clock * 1.79), roll)
          if (!i) at(0, -y, 0, 0, 0, 0, () => speedWing(clock, h.variant, 1))
        } else {
          const yaw = wild ? 0.039 * sin(clock) : 0,
            roll = wild ? 0.123 * sin(time - age + 0.766 * h.variant) : 0.125 * sin(clock * 1.6)
          frame = transform(0, 0, 0, 0, yaw, roll, wild ? 0.966 : 1, 1, 1)
          if (!i) at(0, 0, 0, 0, yaw, roll, () => plane(liveries[h.variant]), wild ? 0.966 : 1, 1, 1)
        }
      }
    )
    const k = i / count
    for (const b of signs) {
      // The wing ribs are canted at .26 radians under the glider.
      const p = pilot ? mount(frame, 1.275 * b, -0.339, 0.546) : mount(frame, 1.379 * b, 0.202, -0.087)
      if (i) {
        const tint = pilot ? (b > 0 ? 0xff4d19 : linen) : b > 0 ? 0xffc6a6 : 0xcfe8ff
        occlusion = max(old, step(0.59, 1, k) * 0.91, step(0.821, 0.973, u), step(0.107, 0.032, u))
        if (pilot) {
          p[1] += 0.119 * k * sin(31 * t + 1.448 * i + b)
          beam(prev[b], p, 0.078 - 0.053 * k, tint, cube, 0.025, 3.64)
        } else {
          const r = 0.172 + 0.328 * k
          occlusion = max(occlusion, 0.063 + 0.274 * k)
          draw(softPuff, ...p, r, r, 0.63 + 0.267 * k, tint, 8.32)
          rod(prev[b], p, 0.113 + 0.174 * k, tint, 1.139, 6, 8.32)
        }
      }
      prev[b] = p
    }
  }
  occlusion = old
}
