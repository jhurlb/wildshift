'use strict'
import {
  PI,
  TAU,
  abs,
  at,
  atan2,
  ball,
  box,
  clamp,
  cos,
  cyl,
  draw,
  exp,
  gem,
  half,
  max,
  mix,
  rod,
  round,
  sin,
  sphere,
  sqrt,
  step
} from './render.js'
import { crown, drawLOD, pebble, softPuff, surface } from './models.js'
import { fallContact, fallFrame } from './impacts.js'
import { fanFin, fleck, gullBody, hull, reefFish } from './worldModels.js'
import { packedSnow, snowman } from './frostline.js'
import { cream, ice, ink, mod, orange, signs, tilt } from './route.js'
import { axisOf, cross3, frameAxes, jointFrame, pointInFrame, shoeHeight, unit3 } from './attachments.js'
import { mixPoint, mount, rigPose } from './motion.js'
import { renderRider, skateDeck, snowDeck } from './rider.js'
import { fourWheeler } from './vehicles.js'
import { carbon } from './coast.js'
import { linen } from './strand.js'
import { alloy, graphite, oxide } from './crossings.js'
import { goKart } from './karts.js'
import { boreLevel, surfAttitude, surfboardModel } from './surf.js'
// The simulation stops on impact. Keep all ten reactions on that clock
// and in the local frame of the grade, including the secondary action.
export const coastFall = (() => {
  const arc = t => 4 * t * (1 - t)
  const beat = (u, start, end) => arc(clamp((u - start) / (end - start)))
  const spring = (u, start, period, decay = 11) =>
    u < start ? 0 : sin(((u - start) * TAU) / period) * exp(-decay * (u - start))
  function local(q, fn) {
    at(q.x, 0, 0, tilt(D), 0, 0, fn)
  }
  function opacity(v, fn) {
    if (v <= 0) return
    const old = occlusion
    occlusion = 1 - (1 - old) * clamp(v)
    fn()
    occlusion = old
  }
  function response(p, u) {
    const relax = 1 - step(0.004, 0.246, u),
      land = 1 - step(0.031, 0.394, u)
    const q = { ...p, fall: 0, inv: 0, shield: false, impact: p.jump, impactYaw: p.ride.yaw, ride: { ...p.ride } }
    for (const k of ['cut', 'lineV', 'low', 'bank', 'roll', 'chest', 'edge', 'pressure', 'bearing', 'land'])
      q[k] *= relax
    for (const k of ['jump', 'airTime', 'vaultClock', 'jointJump']) q[k] = (p[k] || 0) * land
    for (const k of [
      'yaw',
      'bank',
      'steer',
      'roll',
      'pitch',
      'trim',
      'rail',
      'load',
      'shock',
      'bite',
      'impact',
      'push',
      'transfer',
      'catch',
      'accent',
      'effort'
    ])
      q.ride[k] = (p.ride[k] || 0) * relax
    return q
  }
  // Grip positions belong to the tilted track frame inside renderRider.
  // Use the regular knee, elbow, sole and cuff solves during every fall.
  function targets(m, w, feet, hands, frame = M) {
    const g = m.gear
    g.lock = w
    if (feet) g.pegs = { frame, points: signs.map(a => feet(a, m)) }
    if (hands) g.bars = { frame, points: signs.map(a => hands(a, m)) }
  }
  function free(q, o, w, feet, hands) {
    renderRider(q, { ...o, released: (p, r, m) => targets(m, w, feet, hands) })
  }
  // The pack and head anchors follow the upper body even while the
  // rider is banking or ducking. Return them in rider space.
  function upper(q, o) {
    const m = rigPose(q, o),
      fly = o.fly
    const hip = jointFrame(
      identity,
      m.pelvis,
      m.base + m.hips,
      0.114 * o.inline * m.duck,
      m.lean * fly * 0.05 + q.ride.trim * (fly + o.swim),
      m.yaw,
      m.roll
    )
    const body = jointFrame(hip, 0, 0, 0, m.lean * (1 - fly * 0.054), m.shoulder, -q.chest * 0.108)
    const head = jointFrame(
      body,
      0,
      0.874,
      -0.042,
      -m.lean * 0.57 + 0.37 * (fly + o.swim) - 0.117 * m.tuck + (m.neckLift || 0),
      -0.23 * m.cut - 0.22 * q.chest,
      0.094 * m.turn
    )
    return { body, head }
  }
  function fragments(t, x, y, z, c, kind = 0) {
    if (t <= 0 || t >= 1) return
    for (let j = 0; j < 27; j++) {
      const a = 2.39996 * j,
        f = clamp((t - 0.146 * (0.5 + 0.5 * sin(j))) / (0.761 + 0.091 * cos(j)))
      if (!f || f >= 1) continue
      const r = (0.216 + 1.461 * f) * (1 + 0.316 * sin(j * 13)),
        Y = arc(f) * (1.396 + 0.645 * cos(j * 2.49))
      const w = (0.099 + 0.036 * sin(j * 1.424)) * (1 - f * f)
      at(x + sin(a) * r, y + Y, z + cos(a) * r, f * 4, a + f, 2 * f, () => {
        draw(gem, 0, 0, 0, w, w * (kind === 1 ? 2.261 : 1.12), w, c, kind === 1 ? 1.805 : kind ? 7.12 : 2.6)
      })
    }
  }
  function ripple(t, x, y, z, r) {
    if (t <= 0 || t >= 1) return
    const radius = r * (0.13 + 0.87 * t),
      w = 0.146 * (1 - t * t)
    for (let j = 0; j < 16; j++) {
      const a = (j * TAU) / 16
      at(x + radius * sin(a), y + 0.037, z + radius * cos(a), 0, a, 0, () => {
        draw(pebble, 0, 0, 0, 0.477 * radius, w, 2.341 * w, 0xcaeff1, 1.805)
      })
    }
  }
  function puff(x, y, z, w, h, d, c, k) {
    opacity(k, () => draw(softPuff, x, y, z, w, h, d, c, 8.31))
  }

  // Cliffside. A porter trolley catches a forward dive. The wheels
  // run between the rails and a loose suitcase takes a second bounce.
  function casework(c) {
    round(0, 0.148, 0, 0.899, 0.289, 0.582, 0.082, c, 3.05)
    round(0, 0.296, 0, 0.888, 0.041, 0.581, 0.031, 0x593926, 3.04)
    round(0, 0.347, 0, 0.899, 0.119, 0.582, 0.079, c, 3.05)
    for (const a of signs) {
      box(0.267 * a, 0.204, 0, 0.074, 0.417, 0.591, 0x473b30, 3.04)
      box(0.267 * a, 0.305, 0.304, 0.101, 0.087, 0.034, 0xdcb469, 6.52)
      box(0.098 * a, 0.299, 0.339, 0.032, 0.031, 0.099, alloy, 6.52)
    }
    box(0, 0.297, 0.378, 0.23, 0.043, 0.041, ink, 4.12)
  }
  function baggage(q, o, u, a) {
    const run = step(0.011, 0.768, u),
      vault = step(0.021, 0.564, u),
      land = step(0.071, 0.552, u)
    const hit = spring(u, 0.546, 0.231),
      z = -2.277 + 1.561 * run
    const spin = a * 1.354 * step(0.289, 0.837, u),
      kick = beat(u, 0.497, 0.816)
    local(q, () => {
      opacity(step(0, 0.113, u), () =>
        at(0, 0, z, 0, spin, 0, () => {
          for (const j of signs) {
            for (const k of signs)
              at(0.349 * j, 0.223, 0.471 * k, 0, 0, 0, () => {
                rod([-0.061, 0, 0], [0.061, 0, 0], 0.247, carbon, 1, 14, 4.12)
                box(0, 0.116, 0, 0.059, 0.227, 0.11, alloy, 6.52)
                at(0.069 * j, 0, 0, run * 9.8, 0, 0, () => box(0, 0, 0, 0.028, 0.172, 0.029, alloy, 6.51))
              })
            box(0.527 * j, 0.417, 0, 0.067, 0.126, 1.641, oxide, 6.18)
            box(0.497 * j, 0.613, -0.763, 0.052, 0.473, 0.061, graphite, 6.29)
          }
          box(0, 0.847, -0.763, 1.049, 0.058, 0.064, graphite, 6.29)
          round(0, 0.409, 0, 1.13, 0.108, 1.614, 0.049, 0x9b6c47, 3.04)
          for (const j of signs)
            at(0, 0.463, 0.339 * j, 0.108 * j * hit, 0, 0, () => casework(j > 0 ? 0xac4923 : 0x2b696e))
        })
      )
      const toss = step(0.104, 0.337, u),
        hop = beat(u, 0.078, 0.503),
        bounce = beat(u, 0.503, 0.714)
      opacity(step(0, 0.113, u), () =>
        at(
          a * (0.201 + 1.483 * toss),
          0.886 - 0.764 * toss + 0.887 * hop + 0.184 * bounce,
          z + 0.097 + 0.694 * toss,
          -0.748 * hop,
          0.874 * a * toss,
          a * (1.191 * hop + 0.332 * bounce),
          () => casework(0xc69b3e),
          0.83
        )
      )
    })
    const height = (0.696 - 0.248 * q.impact) * arc(vault) + 0.033 * land - 0.043 * hit
    fallContact(q, 0, z * vault, height * 0.26)
    fallFrame(
      q,
      0,
      height,
      z * vault,
      -1.534 * land + 0.112 * hit,
      spin + 0.103 * a * arc(vault),
      0.127 * a * arc(vault),
      () =>
        free(
          q,
          { ...o, run: 1 - land },
          step(0.043, 0.376, u),
          (j, m) => [
            0.208 * j,
            m.jump + 0.247 + 0.164 * sin(21 * u + 1.56 * j),
            0.493 + 0.321 * kick * j + 0.136 * arc(vault)
          ],
          (j, m) => [0.446 * j, m.jump + 1.738 + 0.051 * j, -0.037 + 0.213 * hit - 0.211 * arc(vault)]
        ),
      1.127
    )
  }

  // Cloud Sea. The startled gull matches the roll, flares and folds
  // its wings over its tail. Its webbed feet settle on the backpack.
  function passenger(u) {
    const fold = step(0.541, 0.798, u),
      touch = step(0.392, 0.672, u)
    at(0, 0.286, 0, 0, 0, 0, () => {
      hull(gullBody, linen, 5.37)
      at(0, 0.173, 0.383, 0.053 + 0.321 * spring(u, 0.681, 0.281), 0.879 * sin(12 * u), 0, () => {
        ball(0, 0, 0, 0.298, 0.286, 0.32, linen, 5.37)
        rod([0, -0.012, 0.091], [0, -0.041, 0.359], 0.109, orange, 0.223, 9)
        for (const j of signs) {
          ball(j * 0.117, 0.014, 0.071, 0.061, 0.065, 0.063, ink)
          ball(j * 0.129, 0.027, 0.095, 0.021, 0.021, 0.018, cream)
        }
      })
      for (const j of signs) {
        rod([j * 0.071, -0.069, 0], [j * 0.097, -0.257, -0.193 * (1 - touch)], 0.047, orange, 0.77, 6)
        draw(pebble, j * 0.097, -0.267, 0.061 - 0.193 * (1 - touch), 0.117, 0.073, 0.226, orange, 4.03)
        at(j * 0.135, 0.044, 0.083, -0.164, -j * 1.672 * fold, j * (1 - fold) * (0.515 + 0.571 * sin(47 * u)), () => {
          draw(softPuff, 0.218 * j, 0, 0, 0.649, 0.192, 0.484, 0xb1c1c5, 5.37)
          draw(pebble, 0.551 * j, 0, -0.126, 0.467, 0.132, 0.473, 0x303940, 5.37)
          for (let i = 0; i < 4; i++)
            draw(pebble, (0.657 + 0.058 * i) * j, 0, -0.251 - 0.063 * i, 0.281, 0.066, 0.134, 0x4a5056, 5.37)
        })
      }
    })
  }
  function hitch(q, o, u, a) {
    const roll = step(0, 0.542, u),
      touch = step(0.314, 0.696, u),
      hit = spring(u, 0.682, 0.298)
    const x = 0.381 * a * roll,
      z = -0.766 * roll
    q.ride.bank += 0.314 * a * hit
    fallFrame(
      q,
      x,
      0.646 * arc(roll) - 0.127 * hit,
      z,
      0.131 * hit,
      0.198 * a * arc(roll),
      a * (TAU * roll + 0.124 * hit),
      () => {
        renderRider(q, o)
        local(q, () => {
          const pos = pointInFrame(upper(q, o).body, [0, 0.32, 0.378])
          const far = 1 - touch
          opacity(step(0.267, 0.391, u), () => {
            at(
              pos[0] + a * 2.659 * far,
              pos[1] + 1.356 * far,
              pos[2] - 1.547 * far,
              -0.099 - 0.158 * hit,
              -a * 0.617 * far,
              0.097 * a * hit,
              () => passenger(u),
              1.051
            )
          })
        })
      },
      1.541
    )
  }

  // Frostline. Loose powder rolls up with the board, then packs into
  // the foot of a snowman as the last loose flakes settle.
  function powder(q, o, u, a) {
    const roll = step(0.021, 0.617, u),
      pile = step(0.091, 0.461, u),
      up = step(0.564, 0.871, u)
    const z = -2.041 * roll,
      x = 0.593 * a * roll
    q.low = clamp(q.low + beat(u, 0, 0.44))
    const radius = 0.812 + 0.226 * pile
    const above = 0.271 * arc(roll) + 0.284 * beat(u, 0.029, 0.281) + 0.146 * beat(u, 0.185, 0.447)
    fallContact(q, x, z, above)
    opacity(1 - step(0.25, 0.431, u), () => {
      fallFrame(q, x, above, z, -TAU * roll, -a * 0.926 * roll, 0.238 * a * arc(roll), () => renderRider(q, o), 0.814)
    })
    local(q, () => {
      const puffed = pile * (1 - step(0.602, 0.821, u))
      if (puffed) {
        at(
          x,
          radius - 0.136 + 0.112 * arc(roll),
          z,
          -TAU * roll,
          0,
          0.073 * roll,
          () => {
            const size = 2.381
            drawLOD(packedSnow, 1.42, 0, 0, 0, size, size, size, 0xddedf6, 2.69)
            for (let j = 0; j < 16; j++) {
              const phi = j * 2.4,
                t = (j - 8) * 0.112,
                r = sqrt(1 - t * t)
              draw(softPuff, 0.982 * r * sin(phi), t, 0.982 * r * cos(phi), 0.427, 0.331, 0.493, 0xecf6ff, 2.6)
            }
          },
          puffed
        )
      }
      if (up) {
        const touch = spring(u, 0.864, 0.26),
          s = 0.817 * (1 + 0.061 * touch)
        at(x, 0.087, z, 0, 0.177 * a, 0.064 * a * touch, () => snowman(1), s, 0.812 * up, s)
        opacity(step(0.569, 0.699, u), () =>
          at(x, 0.004, z, 0, 1.188 * a, 0, () => snowDeck({ gear: {}, edge: 0, bearing: 0, edgeLift: 0 }))
        )
      }
      fragments((u - 0.063) * 1.934, x, 0.037, z, ice)
      fragments((u - 0.538) * 2.169, x, 0.079, z, 0xeaf7ff)
      for (let j = 0; j < 13; j++) {
        const t = clamp((u - 0.216 - 0.015 * j) / 0.537),
          w = sin(t * PI)
        if (!t || t === 1) continue
        puff(
          x + 0.87 * sin(j * 2.58),
          0.316 + 0.917 * t,
          z + cos(j * 2.58) * 0.633,
          1.619 * w,
          1.64 * w,
          1.479 * w,
          0xedf6ff,
          0.443 * w
        )
      }
    })
  }

  // Glass Bay. A pressure jet lifts the stern into a half-turn. A
  // smaller pulse rocks the hull once more as it regains the water.
  const spout = surface(16, 14, (j, t) => {
    const u = j / 14,
      r = 0.283 + 0.153 * sin(5 * u + 3 * t) + 0.031 * cos(t * 5 - 11 * u) + 0.294 * u * u
    return [r * sin(t), u, r * cos(t)]
  })
  function plume(q, o, u, a) {
    const turn = step(0.037, 0.674, u),
      kick = beat(u, 0.012, 0.571),
      bob = spring(u, 0.572, 0.286)
    const x = 0.632 * a * turn,
      z = -0.264 * turn,
      h = (1.514 - 0.267 * q.impact) * kick + 0.224 * beat(u, 0.643, 0.873)
    const yaw = -a * 2.723 * turn
    q.ride.heave *= 1 - step(0.057, 0.309, u)
    q.ride.steer += 0.538 * a * kick
    q.low = clamp(q.low + 0.573 * beat(u, 0.49, 0.827))
    fallFrame(q, x, h - 0.138 * bob, z, 0, yaw, 0, () => {
      fallFrame(q, 0, 0, 0, 0.434 * kick - 0.238 * bob, 0, 0.164 * a * kick, () => renderRider(q, o))
    })
    local(q, () => {
      if (h > 0.013) {
        at(x, -0.147, z, 0, u * 7, 0, () => draw(spout, 0, 0, 0, 1.279, h + 0.287, 1.276, 0x78d8e1, 5.71))
        for (let j = 0; j < 17; j++) {
          const r = 0.49 + 0.213 * sin(j * 2.718),
            f = mod(7 * u + j * 0.381, 1),
            v = sin(f * PI)
          const px = x + r * sin(j * 2.4),
            pz = z + r * cos(j * 2.4)
          puff(px, h * f, pz, 0.943, (h + 0.823) * v, 0.89, 0xb9f3ff, 0.79 * v * step(0.003, 0.371, h))
          draw(
            gem,
            px + r * 0.621 * sin(6 * j),
            h * f * 1.23,
            pz + 0.247 * cos(3 * j),
            0.128 * v,
            0.52 * v,
            0.165 * v,
            0xb8ebef,
            1.805
          )
        }
      }
      fragments(u * 1.727, x, 0.039, z, 0xc3f6ff, 1)
      fragments((u - 0.443) * 1.981, x, 0.039, z, 0xd5fcff, 1)
      ripple(u * 1.482, x, 0, z, 2.332)
      ripple((u - 0.468) * 1.902, x, 0, z, 2.721)
    })
  }
  // Sunset Pier. The deck kicks back up between the rider's heels,
  // lands a parting tap, then rebounds off one truck and rolls away.
  function slap(q, o, u, a) {
    const stepOff = step(0.001, 0.237, u),
      tap = step(0.169, 0.419, u),
      skip = step(0.414, 0.747, u)
    const recoil = spring(u, 0.41, 0.297),
      flight = beat(u, 0.016, 0.367),
      coast = step(0.459, 0.998, u)
    const feet = step(0.08, 0.245, u),
      flinch = beat(u, 0.399, 0.582),
      grab = step(0.395, 0.716, u)
    const x = a * (0.211 * stepOff - 0.198 * coast),
      z = -0.717 * stepOff - 0.132 * grab
    const board = {},
      r = q.ride
    const pop = 0.717 * (tap - skip),
      bounce = 0.234 * beat(u, 0.74, 0.918)
    const tiltDeck = pop + bounce
    const move = 0.858 * stepOff - 0.297 * tap + 0.623 * skip + 0.711 * coast
    const height =
      max(0.418 * sin(tiltDeck), 0.745 * sin(tiltDeck) - 0.241 * cos(tiltDeck)) +
      0.127 * beat(u, 0.418, 0.734) +
      0.037 * beat(u, 0.741, 0.904)
    const yaw = r.yaw + 0.155 * q.low - a * (0.257 * beat(u, 0.147, 0.391) + 1.158 * skip)
    local(q, () => {
      at(
        x + 1.661 * a * coast,
        1.97 * q.jump + height,
        z + move,
        q.jump * (0.198 + 0.208 * cos(clamp(q.airTime / 0.865) * PI)) + tiltDeck,
        yaw,
        0,
        () => {
          skateDeck(r, board, D - move - 1.931 * coast)
        }
      )
    })
    q.low = clamp(q.low + 0.296 * flinch)
    q.chest -= 0.691 * a * grab
    fallContact(q, x, z, 0.65 * flight)
    fallFrame(
      q,
      x,
      (0.517 - 0.192 * q.impact) * flight + 0.174 * q.impact * beat(u, 0.016, 0.263) + 0.251 * flinch - 0.024 * recoil,
      z,
      -0.109 * flinch,
      -a * 1.071 * grab,
      0.051 * a * recoil,
      () => {
        renderRider(q, {
          ...o,
          skate: 1 - stepOff,
          released: (p, g, m) => {
            m.gear.deck = board.deck
            m.gear.binding = 1 - step(0.005, 0.122, u)
            targets(
              m,
              feet,
              j => [
                j * (0.236 + 0.194 * flight + 0.084 * tap),
                shoeHeight + m.jump + 0.073 * flight,
                0.059 * j - 0.099 * flinch
              ],
              j => [j * mix(0.832, 0.196, grab), mix(1.762 + 0.431 * flinch, 1.071, grab), mix(-0.139, 0.277, grab)]
            )
          }
        })
      },
      shoeHeight
    )
  }

  // Tidal Gardens. A porcupinefish takes a sharp breath and swells to
  // twice its size. Each bubble follows its own curved ascent.
  function puffer(u, a) {
    const swell = step(0.467, 0.664, u),
      wobble = spring(u, 0.639, 0.232),
      k = swell + 0.113 * wobble
    const width = 0.536 + 0.619 * k,
      height = 0.468 + 0.713 * k
    const spot = 0x98481d
    draw(crown, 0, 0, 0, width, height, 1.062, 0xe3a132, 5.37)
    draw(crown, 0, -0.172 * height, 0.011, 0.905 * width, 0.782 * height, 0.972, 0xffedbd, 5.37)
    at(0, 0.012, -0.428, 0.073, -half + 0.341 * sin(37 * u), 0, () => {
      draw(fanFin, -0.169, 0, 0, 1.464, 0.993, 0.082, 0xe1651b, 5.42)
    })
    for (let h = 0; h < 34; h++) {
      const t = (h - 14) * 0.048,
        r = sqrt(1 - t * t),
        phi = h * 2.4
      const b = [r * sin(phi), t, r * cos(phi)]
      if (b[2] > 0.548 || b[2] < -0.932) continue
      const l = [0.474 * width * b[0], 0.474 * height * b[1], 0.513 * b[2]]
      draw(fleck, ...l, 0.096, 0.088, 0.09, spot, 5.37)
      if (k > 0.002)
        rod(
          l,
          l.map((v, j) => v + b[j] * 0.093 * k),
          0.054,
          0xffecb3,
          0.13,
          6,
          5.37
        )
    }
    for (const j of signs) {
      at(j * 0.424 * width, -0.027, -0.162, 0.615, j * (0.383 + 0.481 * sin(49 * u)), 0, () => {
        draw(pebble, j * 0.124, 0, 0, 0.391, 0.086, 0.266, 0xefa038, 5.42)
      })
      at(j * 0.222 * width, 0.163 * height, 0.402, 0, j * 0.424, 0, () => {
        ball(0, 0, 0, 0.237, 0.255, 0.241, 0x4d311c, 5.37)
        ball(0, 0, 0.019, 0.228, 0.235, 0.241, 0xe4eee4, 5.37)
        ball(-a * 0.037, 0, 0.097, 0.131, 0.14, 0.107, 0x11121b, 4.22)
        ball(-a * 0.05, 0.028, 0.141, 0.045, 0.046, 0.032, cream)
      })
    }
    ball(0, -0.023, 0.491, 0.224, 0.135, 0.127, 0xff7227, 5.37)
    ball(0, -0.037, 0.543, 0.119, 0.084, 0.063, 0x311c13, 5.37)
  }
  function bubbles(t, x, y, z, r) {
    if (t <= 0) return
    for (let j = 0; j < 29; j++) {
      const f = (t - j * 0.017) / (0.654 + 0.273 * sin(j * 3.672))
      if (f <= 0 || f > 1) continue
      const w = (0.081 + 0.045 * sin(j * 2.813)) * sin(PI * f)
      const b = j * 2.4 + f * 2.793,
        spread = 0.143 + r * f
      const X = x + spread * sin(b),
        Y = y + f * (2.732 + 0.357 * cos(b)),
        Z = z + 0.372 * spread * cos(b)
      opacity(0.94, () => draw(sphere, X, Y, Z, w, 0.91 * w, w, 0x9de6fb, 8.38))
      draw(fleck, X - 0.226 * w, Y + 0.254 * w, Z + 0.293 * w, w * 0.37, w * 0.33, w * 0.36, cream, 3.91)
    }
  }
  function school(q, o, u, a) {
    const loop = step(0.014, 0.634, u),
      face = step(0.067, 0.695, u)
    const x = -a * 0.374 * face,
      y = 0.389 * arc(loop) + 0.272 * step(0.638, 0.966, u),
      z = -0.379 * face
    q.low = clamp(q.low + 0.243 * beat(u, 0.178, 0.482))
    q.ride.trim += 0.162 * beat(u, 0.479, 0.773)
    fallFrame(q, x, y, z, 0, -a * 2.413 * face, 0, () => {
      fallFrame(q, 0, 0, 0, 0.128 * arc(face), 0, a * (loop * TAU - 0.121 * face), () => renderRider(q, o), 1.541)
    })
    local(q, () => {
      const turn = step(0.169, 0.736, u),
        exit = step(0.749, 1, u)
      const px = a * (3.733 - 2.086 * turn + 0.32 * exit)
      const py = 1.669 + 0.224 * sin(6 * u),
        pz = -2.587 + 3.617 * turn + 0.361 * exit
      opacity(step(0.073, 0.294, u), () =>
        at(px, py, pz, 0.063 * sin(8 * u), a * (-1.323 * turn + 1.146 * exit), 0.178 * a * sin(8 * u), () =>
          puffer(u, a)
        )
      )
      for (let j = 0; j < 6; j++) {
        const t = (u - 0.014 - 0.037 * j) / 0.707
        if (t < 0 || t > 1) continue
        opacity(step(0, 0.181, t) * step(1, 0.843, t), () => {
          at(
            a * (4.293 - 8.105 * t),
            0.738 + 0.482 * j + 0.177 * sin(11 * t + j),
            -1.949 + 0.614 * cos(j),
            0.22 * cos(j + 14 * t),
            a * (1.237 + 0.152 * cos(j + 19 * t)),
            0.239 * sin(11 * t),
            () => {
              reefFish(t * 7 + j, j % 2 ? 0x45cdca : 0xffad2e)
            },
            0.827 + 0.224 * sin(j * 7)
          )
        })
      }
      bubbles(u, x, 0.799, z, 1.979)
      bubbles((u - 0.471) * 1.752, 1.124 * a, 1.787, 0.792, 0.798)
    })
  }

  // Port Circuit. The live rear axle scrubs a complete loop. Keep
  // the rider on the actual pedals and wheel through the countersteer.
  function tirePath(t, a, start) {
    const n = step(0, 0.879, t),
      arc = n * (TAU + 2.551),
      slide = 0.512 * beat(t, 0, 0.874)
    const yaw = -a * (arc + slide) + start * (1 - step(0.004, 0.246, t))
    return { x: a * 0.663 * (1 - cos(arc)), z: -0.663 * sin(arc) - 0.764 * n, yaw, arc }
  }
  function donut(q, o, u, a) {
    const start = q.impactYaw
    const path = tirePath(u, a, start),
      { x, z, yaw } = path
    const slide = beat(u, 0, 0.895),
      press = beat(u, 0.003, 0.382),
      jolt = spring(u, 0.851, 0.236)
    q.ride.steer += a * (0.923 * press - 0.671 * slide + 0.233 * jolt)
    q.ride.bank += a * (0.613 * slide + 0.278 * jolt)
    q.low = clamp(q.low + 0.653 * press + 0.312 * beat(u, 0.735, 0.992))
    q.chest += 0.738 * a * slide
    fallContact(q, x, z)
    fallFrame(q, x, 0, z, 0, yaw - q.ride.yaw, 0, () => {
      renderRider(q, {
        ...o,
        released: (p, g, m) => {
          at(0, m.jump, 0, 0.136 * m.leap * cos(m.jumpPhase * PI), m.r.yaw, 0, () => {
            m.gear.kart = M
            goKart(orange, m.r.steer, m.gear, D + 0.965 * path.arc)
          })
        }
      })
    })
    local(q, () => {
      const down = 0.054 + 0.325 * q.impact
      for (const j of signs) {
        let from = null
        for (let i = 0; i <= 44; i++) {
          const t = down + i * 0.018
          if (t > u || t > 0.865) break
          const age = (u - t) / 0.532,
            r = tirePath(t, a, start),
            sx = 0.688 * j
          const px = r.x + sx * cos(r.yaw) + 0.671 * sin(r.yaw),
            pz = r.z + 0.671 * cos(r.yaw) - sx * sin(r.yaw)
          if (from) {
            const dx = px - from[0],
              dz = pz - from[1]
            const len = Math.hypot(dx, dz)
            if (len > 0.012)
              at(px - dx * 0.5, 0.012 + 0.00008 * i, pz - dz * 0.5, 0, atan2(dx, dz), 0, () =>
                draw(pebble, 0, 0, 0, 0.226, 0.008, len + 0.152, 0x20252a, 4.12)
              )
          }
          from = [px, pz]
          if (age >= 1 || i % 2 || age < 0.002) continue
          const w = 0.237 + 1.176 * age,
            rise = 0.168 + age * (1.134 + 0.363 * sin(i))
          puff(
            px + age * 0.584 * sin(i + j),
            rise,
            pz + 0.597 * age,
            w,
            0.626 * w,
            w * 1.237,
            0xc1c2c4,
            0.843 * (1 - age * age)
          )
        }
      }
    })
  }
  // High Street. A road cone pinwheels into a hat. Put its rim on
  // the animated crown of the head before the rider raises both hands.
  function trafficCone() {
    round(0, 0.033, 0, 0.625, 0.067, 0.625, 0.043, graphite, 4.12)
    round(0, 0.064, 0, 0.547, 0.041, 0.547, 0.037, ink, 4.2)
    cyl(0, 0.125, 0, 0.482, 0.081, orange, 0.947, 18, 4.31)
    const levels = [0.161, 0.33, 0.466, 0.552, 0.658, 0.773],
      r = y => 0.457 - (y - 0.161) * 0.527
    for (let i = 0; i < 5; i++) {
      const low = levels[i],
        high = levels[i + 1]
      cyl(
        0,
        (low + high) * 0.5,
        0,
        r(low),
        high - low,
        i % 2 ? cream : orange,
        r(high) / r(low),
        22,
        i % 2 ? 3.93 : 4.31
      )
    }
    cyl(0, 0.774, 0, 0.156, 0.042, orange, 1, 20, 4.31)
    cyl(0, 0.798, 0, 0.104, 0.013, 0x5f2d24, 1, 20, 4.12)
  }
  function cap(q, o, u, a) {
    const spin = step(0.023, 0.551, u),
      flop = step(0.127, 0.544, u),
      putOn = step(0.139, 0.732, u)
    const hit = spring(u, 0.539, 0.241),
      tap = spring(u, 0.731, 0.181),
      hold = step(0.666, 0.889, u)
    const x = a * 0.743 * spin,
      z = -1.14 * step(0.002, 0.773, u),
      twist = -a * 2.977 * spin
    const hop = 0.214 * beat(u, 0.025, 0.494)
    q.chest += 0.371 * a * beat(u, 0.435, 0.731)
    q.low = clamp(q.low + 0.248 * flop + 0.173 * beat(u, 0.72, 0.929))
    const m = rigPose(q, o),
      lower = flop * (0.208 + m.jump - m.hips - m.base) - 0.066 * hit
    const { head } = upper(q, o)
    const hat = pointInFrame(head, [0, 0.143, 0])
    fallContact(q, x, z, hop)
    fallFrame(q, x, hop + lower, z, 0, twist, 0, () => {
      free(
        q,
        o,
        step(0.014, 0.151, u),
        j => [j * (0.196 + 0.139 * flop), 0.221 + m.jump - lower, -0.879 * flop + 0.045 * j],
        j => [
          mix(j * 0.784, hat[0] + j * 0.274, hold),
          mix(1.347 + 0.316 * j * arc(spin), hat[1] - 0.076, hold),
          mix(-0.273, hat[2], hold)
        ]
      )
      local(q, () => {
        const t = 1 - putOn,
          flight = beat(u, 0.134, 0.73)
        opacity(step(0.019, 0.124, u), () => {
          at(
            mix(hat[0], 1.152 * a, t),
            mix(hat[1], 0.019 - lower - hop, t) + 2.073 * flight + 0.152 * abs(tap),
            mix(hat[2], -1.298, t),
            -TAU * t + 0.043 * putOn,
            0.27 * a * putOn,
            a * (0.051 * putOn - 0.924 * flight + 0.132 * tap),
            trafficCone
          )
        })
      })
    })
  }

  // Copper Strand. The rear suspension unloads around the front axle.
  // The quad settles on four tires while a fiddler crab spots the landing.
  function fiddler(u, a) {
    const shell = 0xbe381c,
      tip = 0xff8b34
    const blink = 1 - 0.821 * beat(u, 0.796, 0.857)
    const snap = beat(u, 0.68, 0.868) + 0.618 * beat(u, 0.892, 0.996),
      shuffle = step(0.535, 0.891, u)
    const phase = shuffle * 29
    const y = 0.232 + 0.025 * sin(phase * 2)
    for (const side of signs) {
      for (let j = 0; j < 4; j++) {
        const t = 0.164 - 0.107 * j,
          angle = phase + side * 1.3 + j * PI
        const root = [side * 0.156, y, t],
          bend = [side * (0.293 + 0.039 * cos(angle)), 0.241 + 0.074 * sin(angle), t * 1.72]
        const toe = [side * (0.421 + 0.069 * cos(angle)), 0.003 + 0.074 * max(0, sin(angle)), t * 2.41]
        rod(root, bend, 0.057, shell, 0.89, 7, 5.37)
        rod(bend, toe, 0.049, tip, 0.158, 7, 5.37)
      }
      const big = a === side,
        k = big ? 1 : 0.621
      const elbow = [side * 0.337, y + 0.039, 0.17],
        wrist = [side * 0.474, y + 0.156 + 0.154 * k * snap, 0.259]
      rod([side * 0.141, y, 0.097], elbow, 0.093, shell, 0.76, 7, 5.37)
      rod(elbow, wrist, 0.072, tip, 1.174, 8, 5.37)
      at(
        ...wrist,
        0.074,
        side * 0.167,
        -side * (0.327 + 0.495 * snap),
        () => {
          draw(crown, 0, 0.038, 0, 0.259, 0.263, 0.137, 0xff5b21, 5.37)
          for (const j of signs) {
            const a = j * (0.71 - 0.449 * snap)
            rod(
              [0.065 * j, 0.072, 0],
              [0.066 * j + 0.193 * sin(a), 0.068 + 0.194 * cos(a), 0],
              0.108,
              tip,
              0.317,
              8,
              5.37
            )
          }
        },
        k
      )
      rod([side * 0.079, y + 0.019, 0.062], [side * 0.111, y + 0.221, 0.126], 0.065, tip, 0.791, 8)
      ball(side * 0.111, y + 0.212, 0.133, 0.117, 0.131 * blink, 0.127, cream, 5.37)
      ball(side * 0.103, y + 0.212, 0.181, 0.067, 0.079 * blink, 0.059, ink, 5.37)
    }
    draw(crown, 0, y, 0, 0.478, 0.281, 0.431, shell, 5.37)
    draw(crown, 0, y - 0.049, 0.028, 0.427, 0.207, 0.406, tip, 5.37)
  }
  function beach(q, o, u, a) {
    const brake = beat(u, 0.015, 0.438),
      settle = step(0.081, 0.474, u),
      release = step(0.004, 0.128, u)
    const springBack = beat(u, 0.441, 0.585),
      nod = spring(u, 0.521, 0.251)
    const turn = a * 0.647 * settle,
      gear = {},
      r = q.ride
    const lift = 0.478 * brake + 0.113 * springBack
    const fork = 0.658 * sin(lift) + 0.369 * (1 - cos(lift))
    r.steer += a * 0.727 * brake
    r.shock += -0.051 * brake + 0.024 * nod
    local(q, () => {
      at(
        -a * 0.417 * settle,
        q.jump * 1.97 + fork,
        0.139 * settle,
        0.197 * q.jump * cos((q.airTime / 0.865) * PI) - lift,
        r.yaw + turn,
        0,
        () => {
          fourWheeler(r.steer, r.shock, D + 0.891 * settle, r.bank, gear)
        }
      )
    })
    const dive = step(0.026, 0.546, u),
      spread = step(0.213, 0.445, u)
    const x = 1.271 * a * step(0.057, 0.523, u),
      z = -1.672 * dive
    const h = (1.293 - 0.187 * q.impact) * beat(u, 0.017, 0.536) - 0.713 * dive + 0.214 * beat(u, 0.536, 0.723)
    const kick = 0.414 * beat(u, 0.452, 0.886) + 0.094 * abs(nod)
    fallContact(q, x, z, h)
    fallFrame(
      q,
      x,
      h,
      z,
      -1.213 * dive + 0.134 * nod,
      -a * 0.916 * dive,
      -0.185 * a * arc(dive),
      () => {
        renderRider(q, {
          ...o,
          released: (p, g, m) => {
            if (!release) {
              m.gear.quad = gear.quad
              return
            }
            // Lift both boots outboard of the fenders before the roll. Only
            // start extending the knees once they have cleared the saddle.
            const track = M,
              level = step(0.068, 0.231, u)
            const side = unit3(mixPoint(axisOf(gear.quad, 0), axisOf(track, 0), level))
            const up = mixPoint(axisOf(gear.quad, 1), axisOf(track, 1), level)
            const back = unit3(cross3(side, up))
            M = frameAxes(side, cross3(back, side), back, axisOf(track, 3))
            targets(
              m,
              1,
              j => {
                const boot = mount(
                  gear.quad,
                  j * (0.434 + 0.142 * release),
                  0.401 + 0.898 * release,
                  -0.013 + 0.045 * release
                )
                const clear = mount(track, 0.666 * j, m.jump + 0.664, 0.093)
                const reach = mount(track, 0.271 * j, m.jump + 0.203 + 0.173 * kick, 0.19 + kick * (1 + 0.24 * j))
                return mixPoint(boot, mixPoint(clear, reach, spread), step(0.104, 0.196, u))
              },
              j => {
                const grip = mount(gear.quad, 0.394 * j, 1.156, -0.479 + j * r.steer * 0.079)
                const reach = mount(track, 0.531 * j, m.jump + 1.782, -0.347 - 0.152 * arc(dive))
                return mixPoint(grip, reach, step(0.017, 0.217, u))
              }
            )
            M = track
          }
        })
      },
      1.127 + 1.97 * q.jump
    )
    local(q, () => {
      fragments((u - 0.073) * 2.934, 0, 0.023, -0.741, 0xe1b677, 2)
      fragments((u - 0.483) * 2.287, x, 0.026, z, 0xf5d49d, 2)
      const sand = step(0.459, 0.638, u)
      if (sand) {
        for (let j = 0; j < 12; j++) {
          const angle = j * 2.4
          draw(
            pebble,
            x + 0.991 * arc(sand * 0.515) * sin(angle),
            -0.043,
            z + 0.697 * cos(angle),
            0.567,
            0.361 * sand,
            0.694,
            0xe0bc85,
            7.12
          )
        }
      }
      const crab = step(0.516, 0.906, u)
      opacity(step(0.472, 0.614, u), () =>
        at(a * (3.211 - 0.674 * crab), 0, -1.597 + 0.718 * crab, 0, -0.548 * a * crab, 0, () => fiddler(u, -a), 1.46)
      )
    })
  }

  // Tidal Bore. The board leaves the rider and kicks up through a
  // standing breaker. Rejoin the moving water using the board's own
  // four contact samples, including the steeper shoulders of the bore.
  function breach(q, o, u, a) {
    const release = step(0.003, 0.184, u),
      dive = step(0.037, 0.528, u),
      breathe = step(0.562, 0.885, u)
    const turn = step(0.091, 0.759, u),
      roll = step(0.188, 0.731, u),
      kick = beat(u, 0.12, 0.731)
    const x = a * (1.217 * step(0.026, 0.359, u) + 0.523 * turn),
      z = -0.469 * turn + 0.286 * beat(u, 0.029, 0.613)
    const yaw = q.ride.yaw + a * 1.936 * turn
    const h = surfAttitude(q.x + x, z, yaw, q.ride.rail)
    const y = h.y + 1.97 * q.jump + (0.863 - 0.374 * q.impact) * kick + 0.186 * beat(u, 0.712, 0.932)
    const pitch = h.pitch + 0.206 * q.jump * cos((PI * q.airTime) / 0.865) + 1.368 * kick
    let deck
    local(q, () => {
      at(x, y, z, 0, yaw, 0, () => {
        at(0, 0, 0, pitch, 0, h.bank + q.ride.rail + TAU * roll * a, () => {
          deck = M
          surfboardModel()
        })
      })
    })
    const cx = -a * (0.397 * step(0.009, 0.261, u) + 0.149 * dive),
      cz = -0.261 * dive
    const level = boreLevel(q.x + cx, cz),
      rise = beat(u, 0.003, 0.428)
    const drop = level * release - 1.331 * dive + 0.435 * breathe + 0.083 * spring(u, 0.879, 0.237)
    fallFrame(
      q,
      cx,
      drop + rise * (0.522 - 0.248 * q.impact),
      cz,
      -0.557 * arc(dive),
      -2.626 * a * step(0.063, 0.699, u),
      0.215 * a * arc(dive),
      () => {
        renderRider(q, {
          ...o,
          surf: 1 - release,
          released: (p, g, m) => {
            m.gear.deck = deck
            m.gear.surfboard = true
            m.gear.contact = 1 - step(0.001, 0.119, u)
            targets(
              m,
              step(0.082, 0.238, u),
              j => [j * 0.247, m.jump + 0.192 + 0.217 * rise, 0.13 + 0.369 * arc(dive)],
              j => [j * (0.719 + 0.178 * breathe), 1.766 - 0.544 * arc(dive), -0.364 + 0.262 * breathe]
            )
          }
        })
      },
      1.158
    )
    local(q, () => {
      const froth = beat(u, 0.185, 0.816)
      if (froth)
        for (let j = 0; j < 18; j++) {
          const phase = 2.4 * j,
            k = 0.545 + 0.512 * sin(u * 11 + phase)
          const px = cx + (1.363 + 0.203 * k) * sin(phase),
            pz = cz + 0.954 * cos(phase)
          const h = boreLevel(q.x + px, pz),
            w = (0.818 + 0.341 * k) * froth
          puff(px, h + 0.454 * w, pz, w * 1.085, 2.173 * w, w * 0.763, 0xebffff, 0.757 * froth)
          opacity(0.627 * froth, () =>
            draw(softPuff, px, h + 0.057 * w, pz, w * 1.249, w * (0.357 + 0.553 * k), w * 0.763, 0xc4eafe, 8.38)
          )
        }
      fragments((u - 0.222) * 2.021, cx, level, cz, 0xc4f6ff, 1)
      fragments((u - 0.627) * 2.877, x, h.y, z, 0xdcfcff, 1)
    })
  }
  const plays = [baggage, hitch, powder, plume, slap, school, donut, cap, beach, breach]
  return function coastFall(p, o, u, a) {
    plays[o.id](response(p, u), o, u, a)
  }
})()
