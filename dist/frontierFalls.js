'use strict'
import { PI, TAU, abs, at, ball, box, clamp, cos, cyl, draw, gem, half, mesh, quad, rod, sin, step } from './render.js'
import { pebble, softPuff } from './models.js'
import { fallContact, fallFrame } from './impacts.js'
import { cream, ink, orange, signs, tilt } from './route.js'
import { axisOf, cross3, dot3, frameAxes, pointInFrame, unit3 } from './attachments.js'
import { mixPoint, mount, rigPose } from './motion.js'
import { renderRider } from './rider.js'
import { vermilion } from './coast.js'
import { linen } from './strand.js'
import { alloy, graphite } from './crossings.js'
import { broadLeaves, iceSlab, vergeGable } from './frontierScenes.js'
import { wildGear } from './travel.js'
// A fall uses only normalized impact time. No simulation state, clocks or
// random streams advance while the player is looking at the last frame.
export const frontierFall = (() => {
  const arch = t => 4 * t * (1 - t)
  const thump = (u, start, period) => (u < start ? 0 : sin(((u - start) * TAU) / period) * Math.exp(-9 * (u - start)))
  function local(p, draw) {
    at(p.x, 0, 0, tilt(D), 0, 0, draw)
  }
  function axle(q, x, y, z, rx, ry, rz, draw, pivot = 0) {
    // Steer first, then rotate about the wheel axis. This keeps the contact
    // height independent of heading on a skid.
    fallFrame(q, x, y, z, 0, ry, 0, () => fallFrame(q, 0, 0, 0, rx, 0, rz, draw, pivot))
  }
  function mist(x, y, z, w, h, d, color, alpha) {
    const saved = occlusion
    occlusion = 1 - (1 - saved) * alpha
    draw(softPuff, x, y, z, w, h, d, color, 8.31)
    occlusion = saved
  }
  function landing(p, u) {
    const release = step(0, 0.246, u),
      weight = step(0.051, 0.392, u),
      r = p.ride
    const q = { ...p, impactJump: p.jump, fall: 0, shield: false, inv: 0, ride: { ...r } }
    for (const k of ['low', 'lineV', 'roll', 'cut', 'chest', 'bank', 'land']) q[k] *= 1 - release
    q.jump *= 1 - weight
    for (const k of ['yaw', 'bank', 'steer', 'shock', 'roll', 'trim', 'pitch', 'load', 'impact'])
      q.ride[k] *= 1 - release
    return q
  }

  // Draw the ride once. The actual bar, pedal, and deck frames provide
  // the first sample of the release, including a mid-turn or tucked start.
  function separate(q, o, t, vehicle, body, feet, hands, prop) {
    const original = rigPose(q, o)
    vehicle(() => local(q, () => wildGear(q, o, original)))
    const source = original.gear
    const pose = { ...o, cross: 0.5 * t }
    for (const k of ['atv', 'skate', 'air', 'fly', 'kart', 'jet']) pose[k] *= 1 - t
    pose.released = (p, o, m) => {
      const g = m.gear
      g.lock = 1
      if (!t) {
        Object.assign(g, source)
        return
      }
      if (source.deck) {
        if (t < 0.5) {
          g.deck = source.deck
          g.lock = 1 - step(0, 0.5, t)
          return
        }
        g.lock = step(0.5, 1, t)
      }
      function targets(type, fn) {
        if (!fn) return
        const grip = source[type],
          points = signs.map(a => fn(a, m))
        let frame = M
        if (grip && t < 1) {
          // Blend the contact basis as well as its position so the wrists
          // and cuffs retain their roll during the first few samples.
          const axis = j => unit3(mixPoint(axisOf(grip.frame, j), axisOf(M, j), t))
          const X = axis(0),
            Z = unit3(cross3(X, axis(1))),
            Y = cross3(Z, X),
            origin = axisOf(M, 3)
          frame = frameAxes(X, Y, Z, origin)
          for (let j = 0; j < 2; j++) {
            const start = pointInFrame(grip.frame, grip.points[j]),
              end = pointInFrame(M, points[j])
            const delta = mixPoint(start, end, t).map((v, k) => v - origin[k])
            points[j] = [dot3(delta, X), dot3(delta, Y), dot3(delta, Z)]
          }
        }
        g[type] = { points, frame }
      }
      targets('pegs', feet)
      targets('bars', hands)
      if (prop) prop(g, m)
    }
    body(() => renderRider(q, pose))
  }
  function burst(u, x, z, kind, strength = 1) {
    if (u <= 0 || u >= 1) return
    const wet = kind === 'spray',
      snow = kind === 'snow',
      leaves = kind === 'leaf'
    const count = leaves ? 19 : 29
    for (let j = 0; j < count; j++) {
      const h = sin(j * 1.915),
        a = 2.4 * j
      const t = clamp((u - 0.071 * (1 + h)) / (0.779 + 0.136 * cos(2.7 * j)))
      if (!t || t === 1) continue
      const r = (0.64 + 1.44 * t) * (0.89 + 0.34 * h)
      const y = arch(t) * (1.391 + 0.61 * cos(j * 3.13)) * strength
      const size = (0.121 + 0.061 * h) * (1 - t * t) * strength
      at(x + r * sin(a), y, z + r * cos(a), j + 9 * t, 4 * t + a, a + t * 2, () => {
        if (leaves) draw(pebble, 0, 0, 0, 2.11 * size, 0.297 * size, size, j % 2 ? 0x88ac54 : 0x527a34, 3.51)
        else
          draw(
            gem,
            0,
            0,
            0,
            size,
            size * (wet ? 2.73 : 0.91),
            size,
            wet ? 0xbbe8ee : snow ? 0xe3efff : 0xba8055,
            wet ? 1.805 : snow ? 2.6 : 3.45
          )
      })
    }
  }
  function ripple(u, x, z, scale, c) {
    if (u <= 0 || u >= 1) return
    const r = (0.263 + 1.31 * u) * scale,
      w = 0.136 * (1 - u * u)
    for (let j = 0; j < 15; j++) {
      const a = (j * TAU) / 15
      at(x + r * sin(a), 0.031, z + r * cos(a), 0, a, 0, () => {
        draw(pebble, 0, 0, 0, r * 0.43, w, w * 2, c, 1.805)
      })
    }
  }

  function parcel(u) {
    const open = step(0.141, 0.389, u),
      wall = 0xab6c3e
    box(0, 0.037, 0, 1.495, 0.083, 1.351, wall, 3.03)
    for (const j of signs) {
      box(0.716 * j, 0.421, 0, 0.063, 0.837, 1.34, wall, 3.03)
      box(0, 0.417, 0.644 * j, 1.38, 0.833, 0.067, 0xbc8550, 3.03)
      for (const b of signs) box(b * 0.439, 0.416, 0.684 * j, 0.067, 0.824, 0.019, 0x3c554d, 3.63)
      box(0, 0.524, 0.688 * j, 0.417, 0.236, 0.021, cream, 3.63)
      box(0.097, 0.52, 0.706 * j, 0.048, 0.158, 0.023, graphite)
      box(-0.078, 0.52, 0.706 * j, 0.183, 0.043, 0.022, graphite)
      at(j * 0.716, 0.846, 0, 0, 0, j * (1.552 - 3.341 * open + 0.19 * thump(u, 0.38, 0.217)), () => {
        box(0, 0.351, 0, 0.035, 0.714, 1.319, 0xcf9661, 3.03)
      })
    }
  }
  function crate(q, o, u, a) {
    const leave = step(0.015, 0.198, u),
      travel = step(0.048, 0.672, u),
      flight = arch(travel)
    const roll = step(0.235, 0.612, u),
      spin = step(0.081, 0.611, u)
    const endo = 0.893 * arch(step(0, 0.387, u)),
      side = 1.284 * roll
    const X = 0.932 * a,
      Z = -1.931
    local(q, () => {
      const size = step(0, 0.114, u)
      if (size) at(X, -0.011, Z, 0, 0.261 * a, 0, () => parcel(u), size)
    })
    fallContact(q, X * travel, Z * travel, flight)
    separate(
      q,
      o,
      leave,
      draw =>
        axle(
          q,
          -0.284 * a * roll,
          0.59 * sin(endo) + 0.265 * (1 - cos(endo)) + 0.186 * roll,
          -0.472 * roll,
          -endo,
          0.462 * a * roll,
          side * a,
          draw
        ),
      draw =>
        fallFrame(
          q,
          X * travel,
          1.539 * flight - 0.396 * travel - 0.069 * thump(u, 0.678, 0.196),
          Z * travel,
          -0.459 * flight,
          2.724 * a * spin,
          0.307 * a * flight,
          draw,
          1.019
        ),
      j => [0.183 * j, 0.652 + 0.265 * flight, -0.361 - 0.187 * flight],
      j => [j * (0.475 + 0.284 * flight), 1.418 + 0.281 * flight, -0.311]
    )
  }
  function hitchhiker(u, a) {
    // Brake noise startles a gull. It folds its wings and plants both feet
    // on the stalled bicycle's handlebar as the skid comes to a stop.
    const f = step(0.136, 0.754, u),
      rest = step(0.636, 0.812, u)
    if (!f) return
    const size = step(0, 0.192, f)
    at(
      1.833 * a * (1 - f),
      1.232 + 1.447 * (1 - f),
      -0.631 - 2.391 * (1 - f),
      0,
      0,
      0,
      () => {
        ball(0, 0, 0, 0.391, 0.319, 0.544, 0xe9e7db, 5.37)
        at(0, 0.14, -0.189, 0.119, 0.617 * sin(u * 14), 0, () => {
          ball(0, 0, 0, 0.263, 0.245, 0.26, linen, 5.37)
          for (const j of signs) ball(j * 0.111, 0.033, -0.05, 0.047, 0.051, 0.053, ink)
          rod([0, 0, -0.093], [0, -0.031, -0.327], 0.098, orange, 0.219, 7)
        })
        for (const j of signs) {
          rod([0.107 * j, -0.081, 0.024], [0.134 * j, -0.219, 0.153], 0.035, 0xbf7735, 0.83, 7)
          rod([0.134 * j, -0.219, 0.153], [0.134 * j, -0.221, 0.214], 0.056, orange, 0.63, 7)
          at(j * 0.129, 0.054, -0.043, 0, -j * 1.438 * rest, j * 0.822 * sin(39 * u) * (1 - rest), () => {
            draw(pebble, j * 0.201, 0, 0, 0.524, 0.101, 0.235, 0xabbfc8, 5.37)
            draw(pebble, j * 0.422, 0, 0.031, 0.174, 0.071, 0.133, 0x30444c, 5.37)
          })
        }
      },
      size
    )
  }
  function coastBrake(q, o, u, a) {
    const skid = step(0, 0.571, u),
      shake = thump(u, 0.49, 0.272)
    const wheel = 0.392 * arch(step(0, 0.427, u))
    const steer = a * (2.351 * skid + 0.174 * shake)
    const x = 0.657 * a * skid,
      z = -1.41 * skid
    fallContact(q, x, z, wheel)
    q.ride.steer += a * (0.672 * arch(skid) + 0.313 * shake)
    q.low = clamp(q.low + 0.61 * arch(skid))
    q.chest += a * 0.664 * step(0.528, 0.93, u)
    q.ride.bank += 0.257 * shake
    axle(q, x, 0.541 * sin(wheel) + 0.345 * (1 - cos(wheel)), z, -wheel, steer, 0, () => {
      renderRider(q, o)
      local(q, () => hitchhiker(u, a))
    })
    local(q, () => {
      // A tyre mark unfurls behind the panicked skid.
      for (let j = 0; j < 19; j++) {
        const t = (skid * (j + 0.5)) / 19
        const angle = 2.351 * a * t
        draw(
          pebble,
          0.657 * a * t + 0.541 * sin(angle),
          0.009,
          -1.41 * t + 0.541 * cos(angle),
          0.087 * skid,
          0.014,
          0.182 * skid,
          graphite,
          4.12
        )
      }
    })
  }
  function duckling(t) {
    const gold = 0xf3b331
    ball(0, 0.152, 0, 0.373, 0.324, 0.473, gold, 4.04)
    draw(pebble, 0, 0.218, -0.183, 0.286, 0.188, 0.284, gold, 4.04)
    for (const j of signs) ball(j * 0.153, 0.169, -0.02, 0.117, 0.161, 0.289, 0xe98f23, 4.04)
    at(0, 0.328, 0.128, 0, 0.281 * sin(15 * t), 0.127 * cos(t * 9), () => {
      ball(0, 0, 0, 0.313, 0.33, 0.317, gold, 4.04)
      ball(0, -0.028, 0.161, 0.217, 0.088, 0.181, 0xf0651b, 4.04)
      for (const j of signs) ball(j * 0.119, 0.046, 0.092, 0.047, 0.055, 0.049, ink)
    })
  }
  function whitewater(q, o, u, a) {
    const toss = arch(step(0.01, 0.55, u)),
      swing = step(0.096, 0.678, u),
      bounce = thump(u, 0.537, 0.256)
    q.low = clamp(q.low + 0.747 * step(0.293, 0.56, u) * step(0.88, 0.641, u))
    fallFrame(
      q,
      a * 0.46 * swing,
      0.773 * toss - 0.238 * bounce,
      -1.052 * swing,
      0.621 * toss * cos(6 * u) + 0.201 * bounce,
      -2.491 * a * swing,
      a * (0.383 * toss - 0.284 * bounce),
      () => renderRider(q, o),
      0.151
    )
    local(q, () => {
      burst(1.78 * u, 0, 0.123, 'spray')
      burst((u - 0.491) * 1.932, 0.286 * a, -1.072, 'spray', 1.23)
      ripple((u - 0.483) * 1.894, 0.426 * a, -0.878, 1.482, 0xbce8eb)
      for (let j = 0; j < 4; j++) {
        const f = clamp((u - 0.431 - j * 0.056) / 0.351)
        if (f === 0) continue
        const size = [1.439, 1.156, 0.937, 0.814][j]
        const x = a * (1.174 - 0.669 * j),
          z = 0.897 + 0.211 * j
        at(
          x,
          -0.414 * (1 - f) + 0.061 + 1.194 * arch(f) + 0.041 * sin(16 * u + j),
          z,
          0.189 * cos(12 * u + j),
          a * (4 * f - 1 + j * 0.232),
          -0.46 * arch(f),
          () => duckling(u + j),
          size
        )
      }
    })
  }
  function trout(t) {
    const cyan = 0x55959b
    ball(0, 0, 0, 0.172, 0.254, 0.771, cyan, 5.37)
    ball(0, -0.057, 0.021, 0.173, 0.152, 0.695, 0xd7d9b8, 5.37)
    draw(vergeGable, 0, 0.047, -0.182, 0.051, 0.151, 0.22, cyan, 5.37)
    for (const j of signs) {
      ball(0.063 * j, 0.025, 0.247, 0.042, 0.061, 0.067, ink)
      draw(pebble, j * 0.081, -0.043, -0.037, 0.083, 0.053, 0.184, 0xcf7442, 4.02)
      at(0, 0, -0.327, 0.46 * j, 0.48 * sin(26 * t), 0, () =>
        draw(pebble, 0, 0.012, -0.121, 0.062, 0.125, 0.358, 0xd67343, 4.02)
      )
    }
  }
  function rollKayak(q, o, u, a) {
    const roll = step(0.041, 0.729, u),
      wake = thump(u, 0.697, 0.251)
    q.low = clamp(q.low + 0.91 * arch(roll))
    q.ride.stroke += 2.733 * roll
    fallFrame(
      q,
      a * (0.41 * roll + 0.574 * arch(roll)),
      0.071 * arch(roll) + 0.093 * wake,
      -0.713 * roll,
      0,
      -0.617 * a * roll,
      a * (TAU * roll + 0.183 * wake),
      () => {
        renderRider(q, o)
        const leap = step(0.609, 0.946, u)
        if (leap)
          local(q, () => {
            at(
              a * 1.241 * (1 - leap),
              0.323 + 1.083 * arch(leap),
              0.841,
              -0.341 * arch(leap),
              a * (0.456 + 1.297 * arch(leap)),
              a * 1.456 * leap,
              () => trout(u),
              1.237 * step(0, 0.149, leap)
            )
          })
      },
      0.234
    )
    local(q, () => {
      burst((u - 0.103) * 1.721, 0.514 * a, -0.241, 'spray', 1.18)
      burst((u - 0.517) * 1.954, -0.561 * a, -0.547, 'spray', 1.14)
      ripple((u - 0.367) * 1.583, 0.271 * a, -0.63, 1.49, 0xb2d3dd)
      for (let j = 0; j < 3; j++) {
        const t = clamp((u - 0.088 - 0.131 * j) / 0.563)
        if (!t || t === 1) continue
        at(
          a * (3.328 * t - 1.291),
          arch(t) * (1.866 + 0.183 * j) - 0.199,
          -1.541 + 1.286 * j,
          0,
          a * half,
          a * (1.231 - 2.462 * t),
          () => trout(u + j),
          1.131 - 0.137 * j
        )
      }
    })
  }
  function frog(u) {
    ball(0, 0.123, 0, 0.327, 0.209, 0.428, 0x577f25, 5.37)
    ball(0, 0.149, 0.101, 0.354, 0.197, 0.242, 0xadc14d, 5.37)
    for (const j of signs) {
      ball(j * 0.136, 0.099, -0.117, 0.129, 0.177, 0.296, 0x719338, 5.37)
      ball(j * 0.121, 0.228, 0.128, 0.129, 0.133, 0.131, 0xa4b83c, 5.37)
      ball(j * 0.121, 0.234, 0.181, 0.067, 0.019 + 0.073 * step(0.023, 0.077, abs(u - 0.912)), 0.039, ink)
      for (let n = -1; n <= 1; n++) ball(j * (0.171 + 0.039 * n), 0.034, 0.142, 0.049, 0.054, 0.147, 0xe28c34, 5.37)
    }
  }
  function propWash(q, o, u, a) {
    const yaw = step(0, 0.706, u),
      turn = -a * (2.422 * yaw + 0.408 * thump(u, 0.594, 0.392))
    const x = a * (0.474 * yaw + 0.287 * arch(yaw)),
      z = -1.151 * yaw
    q.ride.steer += a * arch(yaw)
    fallFrame(q, x, 0.191 * arch(yaw), z, 0.173 * sin(u * 14) * (1 - yaw), turn, 0.369 * a * arch(yaw), () => {
      renderRider(q, o)
      local(q, () => {
        const s = step(0.217, 0.429, u)
        if (s) {
          // Reeds caught on the fan cage and one last amphibious stowaway.
          for (let j = 0; j < 9; j++) {
            const t = 2.41 * j,
              b = 0.676 * sin(t),
              y = 1.04 + 0.676 * cos(t)
            rod(
              [b, y, 1.049],
              [b + 0.126 * s, y + s * (0.133 + 0.194 * sin(j * 5)), 1.247],
              0.029 * s,
              0x729135,
              1,
              6,
              3.04
            )
            draw(pebble, b + 0.094 * s, y + s * 0.107, 1.181, 0.162 * s, 0.109 * s, 0.211 * s, 0x648838, 3.51)
          }
          const jump = step(0.561, 0.883, u)
          if (jump)
            at(
              -1.183 * (1 - jump),
              0.362 + 0.916 * arch(jump),
              -0.963,
              0.167 * sin(12 * u),
              2.931,
              0,
              () => frog(u),
              1.711 * step(0, 0.135, jump)
            )
        }
      })
    })
    local(q, () => {
      burst((u - 0.024) * 1.81, 0, -0.557, 'spray')
      burst((u - 0.221) * 1.341, x, -0.29, 'leaf', 1.346)
      ripple(u, x, z, 1.31, 0xbfe2c8)
    })
  }
  function gust(q, o, u, a) {
    // Pivot on the leeward wheels. The sail almost tips, catches a
    // second gust and rights itself, with one smaller rebound.
    const t = step(0, 0.638, u),
      gust = arch(t),
      land = thump(u, 0.556, 0.26)
    const heel = (0.884 * gust + 0.167 * abs(land)) * a
    const x = a * (0.626 * t + 0.481 * gust)
    q.ride.steer += 0.697 * gust * a
    q.low = clamp(q.low + 0.417 * gust)
    fallContact(q, x, -1.187 * t, 0.47 * gust)
    axle(q, x, 0.993 * abs(sin(heel)), -1.187 * t, 0, -a * 2.411 * t, heel, () => renderRider(q, o))
    local(q, () => {
      burst((u - 0.331) * 1.638, x, -1.171, 'snow', 0.811)
      for (let j = 0; j < 9; j++) {
        const f = clamp((u - 0.101 - 0.027 * j) / 0.652)
        if (!f || f === 1) continue
        const d = sin(PI * f)
        mist(
          a * (2.676 * f - 0.754),
          0.045 + 0.197 * f,
          0.311 * sin(1.519 * j) - 0.171 * j,
          1.421 * d,
          0.421 * d,
          0.917 * d,
          0xf7eedf,
          0.157 * d
        )
      }
    })
  }
  function pressure(q, o, u, a) {
    // A burst from the vent lifts the front wheel. The swingarm takes
    // the second landing while the newly cooled stones bounce clear.
    const wheel = 1.141 * arch(step(0.011, 0.471, u)),
      bounce = thump(u, 0.547, 0.24)
    const gust = arch(step(0.121, 0.581, u)),
      travel = step(0.05, 0.653, u)
    const x = a * (0.414 * travel + 0.24 * gust),
      z = -1.238 * travel
    q.ride.shock -= 0.161 * thump(u, 0.552, 0.227)
    q.low = clamp(q.low + 0.549 * arch(step(0.477, 0.856, u)))
    q.ride.bank += 0.317 * bounce * a
    fallContact(q, x, z, 0.67 * gust)
    axle(
      q,
      x,
      0.714 * sin(wheel) + 0.345 * (1 - cos(wheel)) + 0.619 * gust,
      z,
      wheel,
      -a * 2.43 * travel,
      a * 0.147 * gust,
      () => renderRider(q, o)
    )
    local(q, () => {
      burst((u - 0.331) * 1.611, x, z, 'ash')
      for (let j = 0; j < 8; j++) {
        const r = 0.421 + 0.129 * sin(2.41 * j),
          phase = j * 2.4
        const t = clamp((u - 0.017 * j) / 0.47)
        const size = r * step(0, 0.25, t)
        const X = 0.483 * sin(phase),
          Z = 0.163 + 0.46 * cos(phase)
        if (size) {
          draw(pebble, X, 0.187 * arch(t), Z, size, 0.91 * size, size * 1.234, 0x483f3a, 3.45)
          draw(pebble, X, 0.157 * arch(t) + size * 0.386, Z, size * 0.727, 0.207 * size, size * 0.787, 0xfa6123, 3.92)
        }
        if (t && t < 1) {
          const w = sin(t * PI)
          mist(
            0.414 * sin(j) + a * t,
            t * 2.77,
            0.11 + 0.34 * cos(j),
            0.693 * w,
            1.637 * w,
            0.993 * w,
            0xb4997f,
            0.113 * w
          )
        }
      }
    })
  }
  // Paired silk gores make one vented, scalloped canopy. The lines run
  // from the actual grip locations to the seams that take their tension.
  const gore = (() => {
    const out = []
    function point(i, j) {
      const angle = (i * TAU) / 36,
        t = (j / 7) * 0.485 * PI
      const r = 0.167 + 1.517 * sin(t),
        s = 0.057 * sin((PI * i) / 3)
      return [r * sin(angle), 0.973 * cos(t) + s * t, r * cos(angle)]
    }
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 7; j++) quad(out, point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1))
    return mesh(out)
  })()
  function reserve(q, o, u, a) {
    const h = step(0.071, 0.334, u),
      open = step(0.173, 0.498, u),
      depart = step(0.012, 0.572, u)
    const lower = step(0, 0.483, u),
      rock = thump(u, 0.349, 0.491)
    const x = a * (0.61 * lower + 0.161 * rock)
    separate(
      q,
      o,
      h,
      draw =>
        fallFrame(
          q,
          -a * 0.707 * depart,
          -8.166 * depart,
          -3.741 * depart,
          -0.374 * depart,
          0.613 * a * depart,
          a * 1.382 * depart,
          draw,
          1.421
        ),
      draw =>
        fallFrame(
          q,
          x,
          (1.037 + 0.39 * q.impactJump) * lower + 0.28 * arch(lower) + 0.193 * rock,
          -1.551 * lower,
          0.136 * rock,
          a * 2.633 * step(0.234, 0.926, u),
          0.281 * rock * a,
          draw,
          1.447
        ),
      null,
      j => [0.423 * j, 2.031, -0.243],
      gear => {
        if (!open) return
        const r = 0.137 + 0.863 * open,
          y = 1.744 + 1.157 * open,
          z = 0.024
        at(0, y, z, 0, 0, 0, () => {
          for (let j = 0; j < 12; j++)
            at(0, 0, 0, 0, (j * PI) / 6, 0, () => {
              draw(gore, 0, 0, 0, r, open, r, j % 2 ? linen : vermilion, 3.63)
            })
        })
        for (let j = 0; j < 12; j++) {
          const t = (j * PI) / 6,
            side = j < 6 ? 1 : 0
          const atGrip = mount(gear.bars.frame, ...gear.bars.points[side])
          rod(atGrip, [1.682 * r * sin(t), y + 0.046 * open, z + 1.682 * r * cos(t)], 0.016 * open, linen, 1, 5, 3.63)
        }
        for (const j of signs) {
          const atGrip = mount(gear.bars.frame, ...gear.bars.points[j === 1 ? 1 : 0])
          rod([j * 0.173, 1.341, 0], atGrip, 0.059 * open, graphite, 1, 7, 3.63)
        }
      }
    )
  }
  function snowFriend(u) {
    const swing = thump(u, 0.714, 0.268)
    const base = step(0.119, 0.43, u),
      chest = step(0.297, 0.573, u),
      head = step(0.495, 0.764, u)
    if (base) ball(0, 0.427 * base, 0, 1.14 * base, 1.119 * base, 1.143 * base, 0xdfedf7, 2.6)
    if (!chest) return
    at(
      0,
      0.521 + 0.631 * chest,
      0,
      0,
      0,
      0.126 * swing,
      () => {
        ball(0, 0, 0, 0.936, 0.912, 0.916, 0xe5f6ff, 2.6)
        for (const j of signs) {
          rod([0.316 * j, 0, 0], [0.791 * j, 0.399 + 0.183 * j * swing, 0.016], 0.067, 0x684031, 0.71, 6, 3.03)
          rod(
            [0.636 * j, 0.264 + 0.133 * j * swing, 0],
            [0.592 * j, 0.454 + 0.116 * j * swing, 0],
            0.052,
            0x714435,
            0.6,
            6,
            3.03
          )
          ball(0, 0.147 * j, 0.422, 0.114, 0.098, 0.067, ink)
        }
        if (!head) return
        at(
          0,
          0.648 + 0.714 * arch(head),
          0,
          -0.243 * arch(head),
          -0.451 * step(0.761, 1, u),
          0.417 * swing,
          () => {
            ball(0, 0, 0, 0.776, 0.763, 0.779, 0xeefaff, 2.6)
            for (const j of signs) ball(0.144 * j, 0.061, 0.354, 0.094, 0.104, 0.078, ink)
            rod([0, -0.029, 0.364], [0.046, 0.049, 0.763], 0.143, orange, 0.046, 9, 4.01)
            cyl(0, -0.294, 0, 0.777, 0.128, 0xcf3c24, 0.93, 14, 3.63)
            cyl(0, 0.303, 0, 0.731, 0.073, 0x175273, 1, 14, 3.63)
            cyl(0, 0.431, 0, 0.592, 0.247, 0x237398, 0.621, 14, 3.63)
            ball(0, 0.611, 0, 0.249, 0.254, 0.249, linen, 3.63)
          },
          head
        )
      },
      chest
    )
  }
  function snowball(q, o, u, a) {
    const t = step(0, 0.491, u),
      jolt = thump(u, 0.414, 0.297)
    q.low = clamp(q.low + 0.96 * arch(step(0.193, 0.719, u)))
    q.chest += a * 0.793 * step(0.589, 0.96, u)
    const x = -0.193 * a * t,
      z = -1.211 * t
    fallContact(q, x, z, 0.352 * arch(t))
    axle(q, x, 0.352 * arch(t), z, -0.247 * arch(t) + 0.017 * jolt, -2.659 * a * t, 0.052 * a * jolt, () =>
      renderRider(q, o)
    )
    local(q, () => {
      burst((u - 0.112) * 1.554, 0.641 * a, -0.286, 'snow', 1.481)
      for (let j = -4; j <= 4; j++) {
        const r = step(0.132 + 0.016 * abs(j), 0.514, u)
        if (r)
          draw(
            softPuff,
            0.352 * j + 0.441 * a,
            -0.047,
            0.461 * cos(j) - 0.927,
            0.917 * r,
            (0.639 + 0.417 * cos(j)) * r,
            1.516 * r,
            0xdeedf8,
            2.6
          )
      }
      at(1.381 * a, 0, -0.547, 0, -a * 0.277, 0, () => snowFriend(u))
    })
  }
  function undergrowth(q, o, u, a) {
    const land = step(0.045, 0.628, u),
      turn = step(0.104, 0.647, u),
      roll = step(0.136, 0.532, u),
      kick = thump(u, 0.608, 0.301)
    const lift = 1.023 * arch(land)
    const X = 1.211 * a,
      Z = -1.453
    const angle = -0.462 * arch(roll),
      bank = a * 1.28 * roll
    fallContact(q, X * land, Z * land, lift)
    separate(
      q,
      o,
      step(0.041, 0.216, u),
      draw =>
        axle(
          q,
          -0.191 * a * roll,
          0.59 * sin(-angle) + 0.345 * (1 - cos(angle)) + 0.167 * roll,
          -0.629 * roll,
          angle,
          -0.307 * a * roll,
          bank,
          draw
        ),
      draw =>
        fallFrame(
          q,
          X * land,
          lift + 0.106 * land + 0.078 * kick,
          Z * land,
          -3.303 * turn + 0.37 * kick,
          -0.78 * a * turn,
          -0.321 * a * arch(turn),
          draw,
          1.011
        ),
      j => [
        j * (0.182 + 0.072 * turn),
        0.241 + 0.12 * sin(24 * u + j * 1.5) * turn,
        -0.283 + 0.171 * cos(22 * u + j * 1.51) * turn
      ],
      j => [j * 0.477, 1.421, -0.36]
    )
    local(q, () => {
      const rise = step(0.01, 0.182, u)
      if (!rise) return
      at(
        X,
        0,
        Z,
        0.074 * kick,
        0,
        0.113 * a * kick,
        () => {
          draw(softPuff, 0, 0.283, 0, 2.241, 1.129, 2.173, 0x486230, 2.678)
          for (let j = 0; j < 7; j++) {
            const t = j * 2.41
            draw(
              broadLeaves,
              0.543 * sin(t),
              0.381,
              0.563 * cos(t),
              1.526,
              0.913 + 0.073 * sin(t) + 0.128 * kick,
              1.277,
              j % 2 ? 0x4e8035 : 0x88a546,
              3.51
            )
          }
        },
        rise
      )
      burst((u - 0.393) * 1.651, X, Z, 'leaf')
    })
  }
  function seal(u) {
    const rise = step(0.316, 0.719, u)
    if (!rise) return
    const y = rise - 0.117 + 0.093 * thump(u, 0.659, 0.393)
    draw(pebble, 0, 0.011, 0, 1.389 * rise, 0.039, 1.469 * rise, 0x153542, 3.84)
    for (let j = 0; j < 8; j++) {
      const t = 0.7854 * j
      draw(iceSlab, 0.617 * sin(t), 0.053, 0.652 * cos(t), 0.431 * rise, 0.239 * rise, 0.366 * rise, 0x9cbfd4, 2.64)
    }
    at(
      0,
      y,
      0,
      -0.128,
      -0.398,
      0.161 * sin(9 * u),
      () => {
        ball(0, -0.611, -0.119, 0.816, 1.483, 0.86, 0x526170, 5.37)
        ball(0, -0.421, 0.133, 0.612, 0.947, 0.463, 0xb9c5c3, 5.37)
        ball(0, 0, 0, 0.73, 0.746, 0.745, 0x819294, 5.37)
        for (const j of signs) {
          ball(0.174 * j, 0.067, 0.31, 0.098, 0.023 + 0.101 * step(0.001, 0.055, abs(u - 0.857)), 0.081, ink)
          ball(j * 0.079, -0.051, 0.349, 0.227, 0.196, 0.217, 0xeacfb2, 5.37)
          at(j * 0.314, -0.356, 0, 0, 0, (-0.394 + 0.417 * cos(19 * u)) * j, () => {
            draw(pebble, j * 0.241, 0, 0, 0.634, 0.148, 0.276, 0x425565, 5.37)
          })
          for (let n = 0; n < 3; n++)
            rod([j * 0.084, -0.051, 0.422], [j * 0.371, 0.061 - 0.087 * n, 0.503], 0.013, cream, 0.35, 5)
        }
        ball(0, 0.018, 0.417, 0.134, 0.094, 0.109, ink)
      },
      rise
    )
  }
  function pirouette(q, o, u, a) {
    const t = step(0, 0.768, u),
      slip = step(0.316, 0.702, u),
      drop = step(0.491, 0.722, u)
    const x = -0.271 * a * t,
      z = -1.159 * t
    fallContact(q, x, z, 0.198 * arch(t))
    q.ride.stroke += 2.61 * arch(t)
    q.chest += a * 0.546 * step(0.684, 0.954, u)
    const s = { ...o }
    if (slip)
      s.released = (p, o, m) => {
        m.gear.lock = step(0, 0.33, slip)
        m.gear.pegs = {
          frame: M,
          points: signs.map(j => [0.299 * j, 0.213 + 0.578 * drop + 0.231 * arch(slip), -0.779 * slip])
        }
        m.gear.bars = {
          frame: M,
          points: signs.map(j => [j * (0.41 + 0.33 * arch(slip)), 1.019 + 0.779 * arch(slip), 0.257])
        }
      }
    fallFrame(
      q,
      x,
      0.198 * arch(t) - 0.552 * drop - 0.017 * thump(u, 0.684, 0.24),
      z,
      0.14 * arch(t),
      a * 8.911 * t,
      0.379 * arch(t) * a,
      () => renderRider(q, s),
      0.367
    )
    local(q, () => {
      for (let j = 0; j < 28; j++) {
        const v = (t * j) / 28,
          angle = 8.911 * v
        if (!v) continue
        at(-0.271 * a * v + 0.597 * sin(angle), 0.009, -1.159 * v + 0.597 * cos(angle), 0, angle, 0, () => {
          draw(pebble, 0, 0, 0, 0.268 * t, 0.019, 0.054, 0xdaefff, 2.6)
        })
      }
      burst((u - 0.553) * 2.316, x, z, 'snow', 0.711)
      at(1.184 * a, 0, -0.677, 0, -a * 0.511, 0, () => seal(u))
    })
  }
  function brolly(u, a, grip) {
    const open = step(0.299, 0.741, u),
      size = step(0.183, 0.471, u)
    if (!size) return
    const reach = 0.957 * size
    at(...grip, 0, 0, -a * (0.369 + 0.105 * thump(u, 0.663, 0.273)), () => {
      rod([0, -0.158, 0], [0, reach + 0.244, 0], 0.043, alloy, 1, 9, 6.52)
      rod([0, -0.162, 0], [0, 0.147, 0], 0.072, graphite, 1, 8, 4.12)
      at(0, reach, 0, 0, u * 1.611, 0, () => {
        const r = size * (0.061 + 0.587 * open)
        for (let j = 0; j < 12; j++)
          at(0, 0, 0, 0, (PI * j) / 6, 0, () => {
            draw(gore, 0, 0, 0, r, 0.652 - 0.222 * open, r, j % 2 ? 0x137b80 : 0xd74d34, 3.63)
            rod([0, 0, 0], [0, 0.029, 1.679 * r], 0.016, alloy, 1, 5, 6.18)
          })
        cyl(0, 0.433, 0, 0.069, 0.246, graphite, 1, 8, 6.29)
      })
    })
  }
  function slide(q, o, u, a) {
    const pop = step(0, 0.503, u),
      hop = step(0.047, 0.684, u),
      settle = step(0.563, 0.793, u),
      spin = step(0.091, 0.586, u)
    const x = 0.711 * a * hop,
      z = -1.296 * hop
    q.chest += 0.391 * a * settle
    fallContact(q, x, z, 0.847 * arch(hop))
    separate(
      q,
      o,
      step(0.026, 0.212, u),
      draw =>
        axle(
          q,
          -0.636 * a * pop,
          0.893 * arch(pop),
          -0.417 * pop,
          0,
          0.713 * a * pop,
          TAU * a * pop,
          draw,
          0.141 + 1.97 * q.jump
        ),
      draw =>
        fallFrame(
          q,
          x,
          0.847 * arch(hop) - 0.03 * thump(u, 0.683, 0.244),
          z,
          -0.341 * arch(hop),
          a * 2.819 * spin,
          0.194 * a * arch(hop),
          draw,
          1.021
        ),
      j => [j * 0.254, 0.121 + 0.513 * arch(hop), -0.287 * j],
      j => (j === a ? [0.398 * j, 1.371, -0.137] : [0.631 * j, 1.247 + 0.431 * arch(hop), -0.133]),
      gear => brolly(u, a, gear.bars.points[a > 0 ? 1 : 0])
    )
    local(q, () => {
      burst((u - 0.427) * 1.857, -0.522 * a, -0.417, 'spray', 0.53)
      burst((u - 0.586) * 2.412, x, z, 'spray', 0.686)
    })
  }
  const plays = [
    crate,
    coastBrake,
    propWash,
    rollKayak,
    whitewater,
    gust,
    pressure,
    reserve,
    undergrowth,
    snowball,
    pirouette,
    slide
  ]
  return function frontierFall(p, o, u, a) {
    plays[o.index](landing(p, u), o, u, a)
  }
})()
