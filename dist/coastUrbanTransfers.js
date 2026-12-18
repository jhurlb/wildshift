'use strict'
import {
  PI,
  TAU,
  abs,
  at,
  atan2,
  box,
  clamp,
  cos,
  cyl,
  draw,
  fade,
  floor,
  gem,
  geomDetail,
  half,
  max,
  mesh,
  mix,
  prism,
  quad,
  rod,
  round,
  sin,
  sphere,
  sqrt,
  step
} from './render.js'
import { pebble, surface } from './models.js'
import { pierRail, sightseer, sunSail } from './sunset.js'
import {
  LANE,
  boat,
  cream,
  height,
  ice,
  ink,
  lanes,
  mod,
  orange,
  section,
  signs,
  skyState,
  speedAt,
  yellow
} from './route.js'
import { ranges } from './terrain.js'
import { stacks } from './shoreline.js'
import { navy, runner } from './rider.js'
import { bayArch, carbon, cement, limestone, vermilion, viaduct } from './coast.js'
import { guestArm, guestFoot, guestHead, guestRound, linen, shirt, workTape } from './strand.js'
import { harbourRail, portPromenade, spareKart, towerFloors, walkTop } from './port.js'
import { pedestrian } from './districts.js'
import { alloy, girder, graphite, oxide } from './crossings.js'
import { branchHeight } from './stages.js'
import { fittings, onlooker } from './frontierScenes.js'
import { expressBrace, expressCar, expressSleepers, stationTiles } from './cliff.js'
// The urban transfers share the course's fixed waterline, timber piles,
// kerbs and concourse steps. The crossing callback has already set up
// the station, height and visibility of each site.
export const coastUrbanTransfer = (() => {
  const row = (n, part) => fittings(Array.from({ length: n }, (_, i) => part(i)))
  const mirrored = fn => {
    for (const a of signs) at(0, 0, 0, 0, 0, 0, () => fn(a), a, 1, 1)
  }

  // Sunset Pier opens on a live demo. Both the coping and the board
  // use the same circular transition as the laminated timber ramp.
  const radius = 3.921,
    flat = 1.571,
    lip = flat + radius
  const pipePoint = (angle, z) => [
    Math.sign(angle) * (flat + radius * sin(abs(angle))),
    0.466 + radius * (1 - cos(angle)),
    z
  ]
  const rampKit = (() => {
    const top = [],
      sides = [],
      band = []
    for (const a of signs)
      for (let i = 0; i < 14; i++) {
        const angle = (a * half * i) / 14,
          next = (a * half * (i + 1)) / 14
        const p = pipePoint(angle, 3.116),
          q = pipePoint(next, 3.116)
        if (!i) {
          p[0] = a * flat
          p[1] = 0.466
        }
        const back = v => [v[0], v[1], -v[2]]
        const pts = [p, q, back(q), back(p)]
        quad(top, ...(a > 0 ? pts : pts.reverse()))
        for (const b of signs) {
          const z = 3.116 * b
          const corner = [p[0], 0, z],
            upper = [p[0], p[1], z],
            end = [q[0], q[1], z]
          const side = [corner, [q[0], 0, z], end, upper]
          quad(sides, ...(a === b ? side : side.reverse()))
          const stripe = t => [t[0], t[1] - 0.258, z + b * 0.014]
          const line = [
            stripe(upper),
            stripe(end),
            [q[0], q[1] - 0.083, z + b * 0.014],
            [p[0], p[1] - 0.083, z + b * 0.014]
          ]
          quad(band, ...(a === b ? line : line.reverse()))
        }
      }
    return [mesh(top), mesh(sides), mesh(band)]
  })()
  const parkDeck = prism(
    [
      [-0.559, 0.046],
      [-0.399, -0.031],
      [0.399, -0.031],
      [0.559, 0.046],
      [0.537, 0.078],
      [0.384, 0.021],
      [-0.384, 0.021],
      [-0.537, 0.078]
    ],
    [
      [0, 1, 6],
      [0, 6, 7],
      [1, 2, 5],
      [1, 5, 6],
      [2, 3, 4],
      [2, 4, 5]
    ]
  )
  function parkSkater(t) {
    // Integrate a constant deceleration on the curved wall into a
    // free-flight parabola. Match position and velocity at both ends.
    const g = 9.81,
      v = 4.981,
      hang = v / g
    const arc = (sqrt(v * v + g * PI * radius) - v) / g,
      run = v + g * arc
    const beat = 2 * (hang + arc + flat / run)
    const clock = t + 0.104,
      n = Math.round(clock / beat),
      dt = clock - n * beat
    const a = n % 2 ? 1 : -1,
      elapsed = abs(dt)
    const ground = clamp(elapsed - hang, 0, arc)
    const angle = a * (half - (v * ground + 0.5 * g * ground * ground) / radius)
    const [px, py] = pipePoint(angle, 0)
    const x = elapsed >= hang + arc ? a * (flat - run * (elapsed - hang - arc)) : px
    const launch = step(-hang, hang, dt)
    const air = elapsed < hang ? 0.5 * g * (hang * hang - dt * dt) : 0
    const tuck = 0.134 * step(0.472, 0.011, abs(elapsed - hang)) + 0.211 * air
    const bend = 0.022 * step(0, 0.119, abs(angle))
    const turn = PI * (n + launch)
    at(x, py + air, 0, 0, 0, angle, () =>
      at(
        0,
        bend,
        0,
        0,
        turn,
        0,
        () => {
          draw(parkDeck, 0, 0.144, 0, 1, 1, 0.348, 0xd5803e, 4.53)
          box(0, 0.172, 0, 0.799, 0.021, 0.336, graphite, 4.42)
          for (const b of signs) {
            const j = 0.342 * b
            rod([j, 0.062, -0.187], [j, 0.062, 0.187], 0.036, alloy, 1, 6, 6.29)
            box(j, 0.093, 0, 0.078, 0.063, 0.137, ink)
            for (const c of signs) rod([j, 0.062, c * 0.124], [j, 0.062, c * 0.196], 0.124, linen, 1, 7, 4.12)
          }
          const hips = 1.005 - tuck
          const knee = sqrt(max(0.001, 0.401 ** 2 - ((hips - 0.259) * 0.5) ** 2 - 0.012))
          const skin = 0xa55b39,
            col = 0xe4512a
          for (const j of signs) {
            const k = [0.239 * j, (hips + 0.259) * 0.5, knee - 0.079]
            rod([0.128 * j, hips, -0.062], k, 0.221, navy, 0.777, 7, 3.63)
            rod(k, [0.321 * j, 0.259, 0.011], 0.171, navy, 0.726, 7, 3.63)
            at(0.321 * j, 0.192, 0.019, 0, 0.227 * j, 0, () => guestFoot(0, 0, 0, linen))
          }
          at(0, hips, -0.062, 0.149 + tuck, 0, 0.116 * sin(time * 4), () => {
            draw(shirt, 0, 0.266, 0, 0.524, 0.697, 0.372, col, 3.63)
            guestHead(0.743, 0.031, skin, 0x38271c, 0, 0)
            draw(guestRound[0], 0, 0.861, 0.031, 0.43, 0.297, 0.461, 0xe8bc39, 4.16)
            for (const j of signs) {
              const rise = j * (0.261 * sin(time * 4) + 0.172 * air)
              const elbow = [j * 0.499, 0.454 + rise, 0.161]
              rod([j * 0.201, 0.467, 0], elbow, 0.147, col, 0.841, 7, 3.63)
              rod(elbow, [j * 0.728, 0.441 + 1.77 * rise, 0.244], 0.104, skin, 0.774, 6)
              draw(pebble, j * 0.728, 0.441 + 1.77 * rise, 0.244, 0.102, 0.129, 0.157, skin)
            }
          })
        },
        1.177
      )
    )
  }
  // A pair of tensioned sails shelter the demonstration bowl. Their
  // shared ridge is clear even when the skater is fully above the coping.
  const stairFlight = row(22, j => [0, (j + 1) * 0.199 - 0.048, -6.141 + j * 0.286, 1.14, 0.107, 0.291])
  function regattaRoof() {
    const z = -11.038,
      r = 3.047,
      h = 9.538,
      w = 3.346,
      span = 9.116
    for (const a of signs) {
      draw(sunSail, 12.923 + a * w, h, z, -a * w, r, span, a < 0 ? 0xf0d3a7 : 0xc05828, 3.62)
      for (const j of signs) {
        const q = z + span * j
        rod([12.923, h + r * j, q], [12.923 + a * w * 2, h - r * j, q], 0.082, graphite, 1, 6, 6.29)
      }
    }
    for (const a of lanes)
      for (const j of signs) {
        const y = h + (a ? -1 : 1) * r * j,
          x = 12.923 + a * 2 * w,
          v = z + j * span
        cyl(x, y * 0.5, v, 0.231, y + 0.314, 0x275359, 0.752, 8, 6.18)
        cyl(x, 0.351, v, 0.391, 0.728, 0x325052, 0.87, 8, 6.29)
        cyl(x, y - 0.103, v, 0.269, 0.296, 0xca8e3e, 1, 8, 6.52)
        if (j === 1) rod([x, y, v], [x, 2 * h - y, z - span], 0.054, alloy, 1, 6, 6.51)
      }
    // The sock pivots at its mouth, with gusts progressively delayed
    // along its length. Neighbouring cloth rings share their endpoints.
    const y = h + r + 1.399
    cyl(12.923, y - 0.741, z + span, 0.068, 1.621, alloy, 0.81, 7, 6.52)
    let from = [12.923, y, z + span]
    for (let j = 0; j < 6; j++) {
      const u = (j + 1) / 6,
        phase = time * 2.148 - u * 0.972
      const next = [12.923 - u * 3.331, y + u * (0.147 * sin(phase * 2.71) - 0.243), z + span + u * 0.448 * sin(phase)]
      rod(from, next, 0.564 - 0.053 * j, j % 2 ? linen : vermilion, 1 - 0.053 / (0.564 - 0.053 * j), 8, 3.62)
      from = next
    }
  }
  function bowlStairs() {
    // Reach the upper deck behind the outer quarter pipe. Preserve the
    // route in from the beach between the seawall and spectator row.
    at(18.617, 0, -13.834, 0, 0, 0, () => {
      draw(stairFlight, 0, 0, 0, 1, 1, 1, 0xbe8b58, 3.04)
      for (const a of signs) {
        const x = 0.514 * a
        girder([x, -0.168, -6.38], [x, 4.29, -0.012], 0.159, 0.209, graphite, 6.29)
        rod([x, 1.087, -6.141], [x, 5.267, -0.135], 0.071, alloy, 1, 6, 6.52)
        for (let i = 0; i <= 21; i += 7)
          cyl(x, 0.612 + 0.199 * i, 0.286 * i - 6.141, 0.065, 0.989, graphite, 1, 6, 6.29)
      }
    })
  }
  function skatePark(t) {
    bowlStairs()
    // The last beach tile is higher than the tidal basin. A sea wall
    // carries the path into the viewing apron and hides the water seam.
    box(57.834, -1.75, 0.137, 94.267, 3.935, 2.031, 0x8b8068, 6.1)
    box(57.834, 0.312, 0.137, 94.384, 0.315, 2.142, limestone, 6.1)
    // The hotel gardens end on the same bedrock as the sea wall.
    box(-26.68, -1.593, -1.17, 17.226, 5.15, 2.34, 0x836d5d, 6.1)
    box(-26.67, 0.932, -1.249, 17.419, 0.371, 2.493, limestone, 6.1)
    for (let j = 0; j < 3; j++) {
      draw(stacks[j].stack[0], -20.015 - 6.326 * j, -2.55, -3.538, 6.017, 2.417 + 0.578 * sin(j), 5.481, 0x898171, 2.46)
    }
    for (let j = 0; j < 3; j++)
      draw(pebble, 22.617 + j * 10.431, -1.117, -0.957, 12.738, 4.071 + sin(j * 2.134), 4.187, 0x857462, 3.45)
    box(12.826, -0.316, -10.943, 15.118, 0.611, 21.884, 0xb58557, 3.03)
    for (let j = 0; j < 4; j++) {
      const z = -1.134 - 6.492 * j
      box(12.853, -0.765, z, 15.311, 0.432, 0.516, 0x654638, 3.04)
      for (let k = 0; k < 3; k++) cyl(7.329 + k * 5.936, -2.611, z, 0.729, 3.956, 0x6e4c36, 0.839, 9, 3.03)
    }
    pierRail(20.179, 0, -10.941, 21.721, half, 9)
    pierRail(12.903, 0, -21.789, 14.203, 0, 6)
    pierRail(15.523, 0.422, 0.147, 9.458, 0, 4)
    at(12.586, 0, -10.717, 0, 0, 0, () => {
      draw(rampKit[0], 0, 0, 0, 1, 1, 1, 0xc38750, 3.03)
      draw(rampKit[1], 0, 0, 0, 1, 1, 1, 0x26615d, 6.18)
      draw(rampKit[2], 0, 0, 0, 1, 1, 1, 0xffb750, 1.87)
      box(0, 0.218, 0, flat * 2, 0.496, 6.232, 0xb77746, 3.03)
      for (const a of signs) {
        box(a * (lip + 0.575), 2.169, 0, 1.152, 4.429, 6.227, 0x295760, 6.18)
        rod([a * lip, 4.371, -3.132], [a * lip, 4.371, 3.132], 0.084, alloy, 1, 8, 6.52)
        box(a * (lip + 0.595), 4.361, 0, 1.134, 0.079, 6.334, ink)
        box(a * (lip + 0.564), 4.177, 3.132, 1.149, 0.184, 0.081, 0xffc462, 1.85)
        for (const b of signs) {
          const x = a * (lip + 1.039)
          box(x, 4.937, b * 2.847, 0.1, 1.134, 0.1, graphite, 6.29)
          box(x, 5.23 + 0.25 * b, 0, 0.091, 0.097, 5.781, graphite, 6.29)
        }
      }
      parkSkater(t)
    })
    sightseer(8.144, 0, -5.347, 2.794, 72, 0.821)
    sightseer(9.391, 0, -5.547, 2.83, 14, 0.317)
    sightseer(11.631, 0, -5.934, -2.811, 17, 0.657)
    for (let j = 0; j < 3; j++)
      box(0, 0.011, 0.318 * j - 0.289, 9.391, 0.042, 0.306, j === 1 ? 0xb8895a : 0x97704a, 3.03)
    for (const a of signs) box(a * 4.447, 0.027, 0.029, 0.115, 0.028, 0.951, cream, 1.86)
  }

  // The outer viaduct carries a one-way airport shuttle. At the port
  // mouth it swings round the head of the pier and enters the headland.
  // The same centreline drives the vehicles and all four swept profiles.
  const bridgeX = 25.496,
    turnR = 18,
    bridgeY = 3.03 + 8.17 * 1.29
  function bridgePoint(d, side = 0) {
    if (d <= bridgeX) return [d, turnR + side, 0]
    const a = (d - bridgeX) / turnR
    return [bridgeX + (turnR + side) * sin(a), (turnR + side) * cos(a), a]
  }
  function bridgeStrip(profiles) {
    const out = []
    const marks = Array.from({ length: 21 }, (_, j) => mix(-57, bridgeX, j / 20))
    for (let j = 1; j <= 16; j++) marks.push(bridgeX + (turnR * half * j) / 16)
    for (const [u, v, b, h] of profiles) {
      let last
      for (const d of marks) {
        const [x, z] = bridgePoint(d, u),
          [r, s] = bridgePoint(d, v)
        const next = [
          [x, b, z],
          [r, b, s],
          [r, h, s],
          [x, h, z]
        ]
        if (last)
          for (let j = 0; j < 4; j++) {
            const k = (j + 1) % 4
            quad(out, last[j], next[j], next[k], last[k])
          }
        last = next
      }
    }
    return mesh(out)
  }
  const bridgeForm = bridgeStrip([
    [-1.778, 1.778, -0.064, 0.3765],
    [-1.391, 1.391, -1.056, -0.063]
  ])
  const bridgeCurtain = bridgeStrip([
    [-1.757, -1.499, 0.376, 1.013],
    [1.499, 1.757, 0.376, 1.013]
  ])
  const bridgeStripe = bridgeStrip([
    [-1.822, -1.749, 0.032, 0.312],
    [1.749, 1.822, 0.032, 0.312]
  ])
  const shuttleWindow = row(6, i => [(i - 2.5) * 1.117, 2.011, 0, 0.973, 0.816, 0.102])
  function shuttle(d, white) {
    const [x, z, yaw] = bridgePoint(d)
    at(x, bridgeY + 0.377, z, 0, yaw, 0, () => {
      const colour = white ? 0x266371 : 0xc5652e
      box(0, 0.966, 0, 7.286, 1.151, 2.106, colour, 6.18)
      box(0, 1.985, 0, 7.173, 1.147, 2.059, 0xf2d99d, 6.18)
      box(-0.183, 2.641, 0, 5.218, 0.239, 1.411, cement, 6.29)
      box(3.596, 1.959, 0, 0.094, 1.004, 1.982, 0x223849, 6.33)
      for (const a of signs) {
        draw(shuttleWindow, 0, 0, a * 1.012, 1, 1, 1, fade(0xcf9f67, 0x172930, skyState.day), 3.92)
        box(3.638, 0.773, 0.731 * a, 0.053, 0.228, 0.408, 0xffde89, 3.93)
        rod([2.524 * a, 0.358, -1.079], [2.524 * a, 0.358, 1.079], 0.716, ink, 1, 8, 4.12)
      }
    })
  }
  function harbourBend(t) {
    // Keep the slab and parapets flush with the first straight span.
    draw(bridgeForm, 0, bridgeY, 0, 1, 1, 1, 0x8b7f6e, 6.1)
    draw(bridgeCurtain, 0, bridgeY, 0, 1, 1, 1, limestone, 6.1)
    draw(bridgeStripe, 0, bridgeY, 0, 1, 1, 1, 0x9e4329, 6.18)
    // Recessed delineators pick out the curve after sunset.
    for (let j = 0; j < 18; j++) {
      const [x, z, a] = bridgePoint(-37.61 + 5.143 * j, 1.777)
      at(x, bridgeY + 0.714, z, 0, a, 0, () => box(0, 0, 0, 0.739, 0.158, 0.128, 0xf5a653, 3.92))
    }
    const [x, z, angle] = bridgePoint(bridgeX + turnR * 0.796)
    at(x, 0, z, 0, angle, 0, () => {
      box(0, 4.413, 0, 1.476, 16.442, 2.173, 0x918576, 6.1)
      box(0, 12.122, 0, 3.198, 0.933, 3.773, limestone, 6.1)
      box(0, -1.204, 0, 3.805, 4.12, 4.719, 0x716961, 6.1)
    })
    at(-48.191, 0, 18, 0, half, 0, () => {
      box(0, 3.681, 0, 11.198, 19.121, 17.68, 0x796e5f, 6.1)
      box(0, 12.671, 0, 11.833, 1.027, 18.094, limestone, 6.1)
      bayArch(2.237, 1.56, 17.336, 17.676, 3.314)
      box(0, 19.823, 0, 11.079, 0.311, 17.941, 0x75513c, 6.18)
    })
    for (const a of signs) {
      const x = a * bridgeX
      box(x, -1.488, 18, 5.919, 4.963, 8.217, 0x75675a, 6.1)
      box(x, 1.21, 18, 5.329, 0.76, 7.997, limestone, 6.1)
      box(x, 11.833, 18, 2.491, 1.451, 5.832, 0xa39a8b, 6.1)
      box(x, 22.981, 18, 1.569, 0.947, 6.069, 0xa64825, 6.18)
      for (const b of signs) {
        const z = 18 + b * 2.352
        box(x, 6.724, z, 2.208, 10.819, 1.829, 0x8f8375, 6.1)
        box(x, 17.417, z, 1.322, 11.686, 1.187, 0xad4e29, 6.18)
        box(x, 23.683, z, 1.762, 0.68, 1.436, limestone, 6.1)
        box(x, 18.327, z + 0.583 * b, 0.831, 7.797, 0.073, 0x733727, 6.18)
        draw(gem, x, 24.134, z, 0.298, 0.363, 0.314, 0xff5242, 3.93)
        for (let j = 0; j < 4; j++) {
          const anchor = [x - a * 0.421, 22.431 - j * 1.014, z],
            far = x - a * (21.742 - 5.37 * j)
          rod(anchor, [far, 13.627, 18 + 1.702 * b], 0.113, alloy, 1, 5, 6.29)
        }
        const tail = a > 0 ? bridgePoint(bridgeX + 11.238, b * 1.695) : [-38.864, 18 + b * 1.695]
        rod([x, 22.637, z], [tail[0], 13.627, tail[1]], 0.171, alloy, 1, 6, 6.29)
      }
    }
    // Run at real bus speed even as later laps shorten the reveal.
    const pos = 17.619 + 13.287 * t
    for (let i = 0; i < 2; i++) if (pos - i * 20.741 > -52) shuttle(pos - i * 20.741, i)
  }

  // The starter post is on the inner quay. One arm reaches over the
  // track, so the boardwalk's open shoulder can run into the grandstand.
  const checkers = row(24, i => [
    ((i % 12) - 5.5) * 0.719 + 0.359 * (floor(i / 12) - 0.5),
    0,
    (floor(i / 12) - 0.5) * 0.359,
    0.358,
    0.007,
    0.358
  ])
  const startHoods = row(5, i => [(i - 2) * 0.855, 0, 0, 0.757, 0.107, 0.362])
  const greenCloth = surface(8, 10, (i, t) => {
    const u = i / 10,
      flutter = u * 0.233 * sin(u * 8.61 + cos(t) * 0.83)
    return [-1.109 * u, 0.761 * (0.5 + 0.5 * cos(t)) - 0.136 * u, flutter + 0.018 * sin(t)]
  })
  function marshal(t) {
    const signal = step(-0.71, -0.458, t)
    // The return stroke stays outside the fence. The hand, pole and
    // bound edge of the flag turn about the same shoulder.
    const swing = signal * sin((t + 0.576) * 8.264)
    at(6.976, 1.353, -8.097, 0, 0, 0, () => {
      box(0, -0.196, 0, 1.956, 0.331, 2.337, 0x4c626a, 6.29)
      for (const a of signs) {
        for (const j of signs) {
          box(a * 0.868, -0.641, j * 1.001, 0.157, 1.184, 0.146, ink)
          box(a * 0.859, 0.461, j * 0.993, 0.094, 1.043, 0.101, graphite, 6.29)
        }
        box(a * 0.862, 0.957, 0, 0.123, 0.094, 2.161, oxide, 6.18)
        box(a * 0.861, 0.473, 0, 0.084, 0.073, 2.132, graphite, 6.29)
      }
      box(0, 0.941, 1.007, 1.778, 0.099, 0.098, oxide, 6.18)
      box(0, 0.381, 1.007, 1.686, 0.852, 0.077, 0x263e47, 6.18)
      box(0, 0.358, 1.053, 1.611, 0.105, 0.031, cream, 1.86)
      for (let i = 0; i < 3; i++) box(0.304, -0.253 - 0.343 * i, 1.288 + i * 0.268, 0.89, 0.347, 0.281, cement, 6.07)
      const skin = 0xb46b45
      for (const a of signs) {
        rod([a * 0.121, 0.914, 0], [a * 0.193, 0.101, a * 0.08], 0.184, ink, 0.789, 6, 3.63)
        box(a * 0.193, 0.034, 0.05 + a * 0.08, 0.147, 0.126, 0.271, navy)
      }
      draw(shirt, 0, 1.171, 0, 0.551, 0.723, 0.422, 0xf36b24, 3.63)
      draw(workTape, 0, 0.913, 0, 1.137, 1.02, 1.181, 0xffdc7e, 1.87)
      guestHead(1.671, 0.013, skin, 0x332a24, graphite, 0)
      guestArm([0.196, 1.427, 0], [0.311, 1.121, 0.113], [0.291, 1.123, 0.383], oxide, skin, 0)
      const hand = [-0.557, 1.486 + 0.233 * signal + 0.063 * swing, 0.432 + 0.223 * swing]
      guestArm([-0.193, 1.437, 0], [-0.392, 1.231 + 0.189 * signal, 0.226], hand, oxide, skin, 0)
      at(...hand, 0.792 * swing - 0.197, 0.181 * swing, 0.147 + 0.199 * signal + 0.098 * swing, () => {
        cyl(0, 0.573, 0, 0.055, 1.632, alloy, 0.794, 7, 6.29)
        draw(
          greenCloth,
          0,
          0.621,
          0,
          0.136 + 0.864 * signal,
          1,
          0.217 + 0.783 * signal + 0.574 * swing,
          fade(0x183f34, 0x25cb68, signal),
          1.887
        )
      })
    })
  }
  function racingStart(t) {
    const red = 0xff391d,
      green = 0x3ef88f
    const go = step(-0.629, -0.55, t)
    // The paint sits just above the inlaid lane markers.
    box(0, 0.031, -0.761, 8.667, 0.007, 0.753, 0x182834, 6.19)
    draw(checkers, 0, 0.039, -0.761, 1, 1, 1, linen, 6.18)
    for (const l of lanes) {
      const z = -4.812 - (l + 1) * 2.341,
        x = l * LANE
      box(x, 0.017, z, 1.756, 0.02, 0.114, cream, 3.335)
      for (const a of signs) box(x + a * 0.836, 0.017, z + 0.456, 0.099, 0.021, 0.909, cream, 3.335)
    }
    at(0, 0, -1.707, 0, 0, 0, () => {
      box(6.359, 0.956, 0, 1.188, 1.614, 1.491, cement, 6.08)
      box(6.369, 4.898, 0, 0.634, 7.81, 0.724, ink, 6.29)
      box(6.362, 4.587, 0.377, 0.449, 5.371, 0.132, 0xc8512b, 6.19)
      girder([6.356, 4.316, 0], [4.814, 6.859, 0], 0.334, 0.371, oxide, 6.18)
      for (const j of signs) rod([6.354, 8.632, 0.244 * j], [-2.084, 7.446, 0.294 * j], 0.079, alloy, 1, 6, 6.29)
      box(1.259, 7.243, 0, 11.016, 0.534, 0.756, 0xcb562c, 6.19)
      box(1.112, 7.316, 0.384, 10.236, 0.106, 0.064, cream, 1.86)
      box(0, 6.256, 0, 4.799, 1.872, 0.743, graphite, 6.29)
      box(0, 6.27, 0.361, 4.574, 1.681, 0.156, 0x101b21, 6.29)
      for (const a of signs) {
        draw(startHoods, 0, 6.692 + 0.39 * a, 0.568, 1, 1, 1, 0x293339, 6.29)
        box(a * 3.174, 6.36, 0, 1.692, 1.212, 0.616, ink)
        for (let i = 0; i < 6; i++) {
          const x = a * (2.562 + 0.396 * ((i % 2) * 2 + (floor(i / 2) % 2)))
          box(x, 6.75 - floor(i / 2) * 0.389, 0.33, 0.394, 0.387, 0.067, cream, 6.18)
        }
      }
      for (let j = 0; j < 5; j++) {
        const wait = step(-1.961 + 0.237 * j, -1.916 + 0.237 * j, t)
        for (const a of signs) {
          const lit = a > 0 ? wait * (1 - go) : go
          const color = fade(a > 0 ? 0x461f21 : 0x18332e, a > 0 ? red : green, lit)
          const x = (j - 2) * 0.855,
            y = 6.27 + a * 0.391
          rod([x, y, 0.422], [x, y, 0.57], 0.689, ink, 0.964, 12, 6.29)
          draw(sphere, x, y, 0.581, 0.546, 0.546, 0.181, color, lit > 0.01 ? 3.94 : 6.33)
        }
      }
    })
    marshal(t)
  }

  // The station roof bears directly on the cornices of the concourse.
  // The four bays leave a continuous sight line to the first crossing.
  function archPoint(i, t, z) {
    const a = (i / 16 - 0.5) * PI
    return [(8.914 + t) * sin(a), 6.619 + (4.816 + t) * cos(a), z]
  }
  const arcadeKit = (() => {
    const rib = [],
      panes = []
    for (let i = 0; i < 16; i++) {
      const p = (j, r, z) => archPoint(i + j, r, z)
      for (const a of signs) {
        const z = a * 0.143
        const wall = [p(0, -0.161, z), p(1, -0.161, z), p(1, 0.163, z), p(0, 0.163, z)]
        quad(rib, ...(a > 0 ? wall : wall.reverse()))
        const t = 0.161 * a
        const skin = [p(0, t, 0.143), p(1, t, 0.143), p(1, t, -0.143), p(0, t, -0.143)]
        quad(rib, ...(a > 0 ? skin : skin.reverse()))
        const sheet = [p(0, a * 0.022, 4.91), p(1, a * 0.022, 4.91), p(1, a * 0.022, -4.91), p(0, a * 0.022, -4.91)]
        quad(panes, ...(a > 0 ? sheet : sheet.reverse()))
      }
    }
    return [mesh(rib), mesh(panes)]
  })()
  function stationVault() {
    const old = occlusion
    for (let i = 0; i < 4; i++) {
      occlusion = 1 - (1 - old) * 0.431
      draw(arcadeKit[1], 0, 0, 10 * i - 5, 1, 1, 1, 0x528293, 6.33)
      occlusion = old
    }
    for (let j = 0; j <= 4; j++) draw(arcadeKit[0], 0, 0, 9.905 * j - 9.811, 1, 1, 1, 0x4c5960, 6.29)
    for (let j = 1; j < 16; j++) {
      const [x, y] = archPoint(j, -0.021, 0)
      box(x, y, 10, 0.116, 0.136, 39.964, graphite, 6.29)
      if (j % 4 === 0) box(x, y - 0.077, 10, 0.117, 0.049, 39.94, 0xffd693, 3.93)
    }
    mirrored(() => {
      box(8.687, 6.477, 10, 1.046, 0.377, 39.945, 0x28484d, 6.18)
      box(8.164, 6.479, 10, 0.138, 0.126, 39.918, 0xffcd87, 3.93)
    })
  }
  function photoFinish(t, s) {
    // The boom tracks across the pit wall. Its yaw bearing is fixed and
    // the optical axis follows the actual lane, even at the outer kerbs.
    const yaw = 1.118 * step(-1.58, 0.238, t) - 0.608
    // Work in the crown of the 11.4 m vault. Leave headroom for the
    // taller portrait chase view as the kart lifts into the transfer.
    const a = [-7.133, 4.634, 14.173],
      b = [a[0] + 6.018 * cos(yaw), 9.463, a[2] - 6.018 * sin(yaw)]
    const bearing = point => a.map((p, i) => mix(p, b[i], point))
    cyl(a[0], 0.492, a[2], 1.464, 0.641, graphite, 0.807, 10, 6.29)
    cyl(a[0], 2.457, a[2], 0.958, 3.511, orange, 0.741, 10, 6.18)
    cyl(a[0], 4.342, a[2], 1.087, 0.923, ink, 0.964, 10, 6.29)
    girder(bearing(-0.091), bearing(0.713), 0.551, 0.618, 0xf19829, 6.19)
    girder(bearing(0.662), b, 0.393, 0.424, carbon, 6.29)
    rod([a[0], 3.226, a[2]], bearing(0.337), 0.311, alloy, 0.819, 8, 6.29)
    const [x, y, z] = b
    cyl(x, y - 0.357, z, 0.491, 0.89, ink, 0.921, 8, 6.29)
    const dx = runner.x - x,
      dz = s - D - z
    const pitch = atan2(y - 2.122, Math.hypot(dx, dz))
    // Slow the pan at nadir as the subject passes beneath the lens.
    const pan = mix(atan2(dx, max(0.984, dz)), PI - atan2(dx, max(0.984, -dz)), step(4.619, -4.619, dz))
    at(x, y - 0.907, z, pitch, pan, 0, () => {
      round(0, 0, 0, 1.469, 0.981, 1.126, 0.193, 0x242830, 6.29)
      for (const a of signs) {
        box(0.759 * a, 0, 0, 0.136, 0.741, 0.78, 0x9b5631, 6.19)
        box(0.834 * a, 0.074, 0, 0.043, 0.116, 0.637, 0xf29248, 1.88)
      }
      rod([0, 0, 0.421], [0, 0, 0.903], 0.869, 0x3a4348, 0.931, 12, 6.29)
      rod([0, 0, 0.894], [0, 0, 0.961], 0.797, alloy, 1, 12, 6.29)
      rod([0, 0, 0.954], [0, 0, 0.985], 0.679, 0x184055, 1, 12, 6.33)
      draw(pebble, 0, 0, 0.993, 0.428, 0.423, 0.081, 0x39799e, 6.33)
      box(-0.523, 0.321, 0.562, 0.183, 0.113, 0.063, 0xff261c, 3.93)
    })
  }
  function pitCrew(t) {
    const rising = step(-1.886, -0.618, t)
    at(7.074, 0, 14.311, 0, 0, 0, () => {
      const h = 0.799 + 0.639 * rising
      box(0, 0.277, 0, 1.816, 0.222, 2.753, graphite, 6.29)
      box(0, h, 0, 1.848, 0.176, 2.799, oxide, 6.18)
      for (const a of signs) {
        const z = sqrt(2.391 ** 2 - (h - 0.408) ** 2) * 0.5
        for (const j of signs)
          girder([a * 0.711, 0.362, j * z], [a * 0.711, h - 0.046, -j * z], 0.14, 0.173, j > 0 ? alloy : yellow, 6.29)
        box(0.912 * a, h, 0, 0.037, 0.083, 2.763, 0xffc863, 1.86)
      }
      at(0, h + 0.088, 0, 0, 0, 0, () => spareKart(0xce3521))
    })
    box(7.918, 4.461, 14.318, 0.133, 0.064, 7.793, 0xffc474, 3.92)
    onlooker(6.938, 0.178, 16.159, 4, 'crew', 0.224)
    onlooker(6.483, 0.178, 11.841, 13, 'crew', 2.866)
    for (let j = 0; j < 3; j++) cyl(6.941, 0.316 + 0.267 * j, 18.441, 0.674, 0.261, ink, 0.999, 10, 4.12)
  }
  // Alternating pieces of a single folded, stitched flag. The two
  // materials meet on the same grid right round the flying edge.
  const chequeredFlag = (() => {
    const cloth = [[], []]
    function pt(i, j, a) {
      const u = i / 8,
        v = j / 5
      return [
        -0.229 * i,
        0.068 + 0.229 * j - 0.119 * u * u + 0.042 * u * sin(6.1 * u + v),
        0.013 * a + u * (0.154 * sin(10.527 * u + 0.981 * v) + 0.057 * v)
      ]
    }
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 5; j++) {
        const out = cloth[(i + j) % 2]
        const a = pt(i, j, 1),
          b = pt(i + 1, j, 1),
          c = pt(i + 1, j + 1, 1),
          d = pt(i, j + 1, 1)
        const e = pt(i, j, -1),
          f = pt(i + 1, j, -1),
          g = pt(i + 1, j + 1, -1),
          h = pt(i, j + 1, -1)
        quad(out, a, d, c, b)
        quad(out, e, f, g, h)
        if (!i) quad(out, a, e, h, d)
        if (i === 7) quad(out, b, c, g, f)
        if (!j) quad(out, a, b, f, e)
        if (j === 4) quad(out, d, h, g, c)
      }
    return cloth.map(m => mesh(m))
  })()
  function raceFinish(s) {
    // Lap timing and the approach clock share this station. Clear the
    // top of the inlaid white lines while keeping the paint flush.
    const z = 29,
      dt = (D - s + z) / speedAt(s - z)
    box(0, 0.032, z, 8.667, 0.009, 0.753, 0x182834, 6.19)
    draw(checkers, 0, 0.04, z, 1, 1, 1, linen, 6.18)
    const skin = 0x915139,
      ink = 0x202931
    const wave = sin(dt * 7.416 + 0.612),
      up = step(-1.521, -0.863, dt)
    at(7.412, 0.178, z, 0, -0.126, 0, () => {
      for (const a of signs) {
        rod([a * 0.108, 0.877, 0], [a * 0.203, 0.077, 0.124 * a], 0.183, ink, 0.739, 6, 3.61)
        box(a * 0.203, 0.069, 0.048 + 0.124 * a, 0.153, 0.138, 0.298, carbon, 4.12)
      }
      draw(shirt, 0, 1.173, 0, 0.544, 0.74, 0.442, 0xe86c1a, 3.63)
      draw(workTape, 0, 0.917, 0, 1.14, 0.95, 1.131, 0xffeb99, 1.87)
      guestHead(1.656, 0.037, skin, 0x271c19, linen, 0)
      guestArm([0.196, 1.421, 0], [0.301, 1.132, 0.177], [0.182, 1.053, 0.234], oxide, skin, 0)
      const hand = [-0.464, 1.456 + 0.362 * up + 0.154 * wave, 0.27]
      guestArm([-0.19, 1.417, 0], [-0.369, 1.323 + 0.132 * up + 0.119 * wave, 0.207], hand, oxide, skin, 0)
      at(...hand, -0.261 + 0.164 * cos(dt * 7.416), 0.04 * wave, -0.491 + 0.696 * up * wave, () => {
        cyl(0, 0.512, 0, 0.074, 1.526, 0xd39041, 0.871, 7, 6.19)
        const ripple = 0.908 + 0.477 * sin(dt * 8.21 + 1.416)
        for (let j = 0; j < 2; j++) draw(chequeredFlag[j], 0, 0, 0, 1, 1, ripple, j ? linen : ink, 3.62)
      })
    })
  }
  function concourseWalkers(t) {
    // The public side of the pit hall continues into the first city
    // pavement, on the far side of the barrier and the service bays.
    const old = occlusion,
      amount = step(71, 48, abs(M[11]) / (0.62 + 0.38 * geomDetail))
    if (!amount) return
    occlusion = 1 - (1 - old) * amount
    for (const a of signs) {
      const p = (1.047 + 0.057 * a) * t
      at(6.537 * a, walkTop, -3.609 - p, 0, 0, 0, () => pedestrian(a + 14, 0, p / 0.997), 0.962)
      at(7.708 * a, walkTop, -5.229 + p, 0, PI, 0, () => pedestrian(a + 37, 0, p / 0.997 + 0.482), 0.951)
    }
    occlusion = old
  }
  function exchangeHall() {
    // The tram offices rise from the same stonework as the pit bays.
    // Step up from the hangars to the taller blocks along High Street.
    mirrored(a => {
      box(13.992, 6.352, 10, 7.322, 0.131, 39.829, cement, 6.1)
      box(18.247, 6.272, 10, 0.807, 0.282, 39.771, cement, 6.1)
      const y = 6.408 + 2 * 3.104
      at(0, 0, 10, 0, 0, 0, () => towerFloors(6.408, 10.421, 7.948, 39.503, 2, 1, 0x8c6552, 0))
      box(14.418, y + 0.381, 10, 8.211, 0.54, 39.631, 0x75432f, 6.18)
      box(14.396, y + 0.742, 10, 8.398, 0.191, 39.781, limestone, 6.1)
      for (let i = 0; i < 5; i++) {
        box(10.169, 9.656, 25.436 - i * 7.723, 0.41, 6.316, 0.412, limestone, 6.1)
        box(9.949, 9.451, 25.437 - i * 7.723, 0.082, 4.693, 0.147, 0xd4a15b, 6.52)
      }
      at(0, 0, 0.729, 0, 0, 0, () => {
        const top = towerFloors(y + 0.793, 11.461, 6.086, 18.472, a > 0 ? 3 : 2, 3, 0x978677, 0)
        box(14.473, top + 0.608, 0, 4.339, 1.216, 11.527, 0x49515a, 6.1)
      })
    })
  }
  function finishHall(t, s) {
    raceFinish(s)
    exchangeHall()
    concourseWalkers(t)
    stationVault()
    photoFinish(t, s)
    pitCrew(t)
    for (const a of signs) {
      box(6.81 * a, 0.182, 14.617, 2.381, 0.008, 10.378, 0xaeab9f, 6.08)
      box(5.674 * a, 0.191, 14.617, 0.126, 0.011, 10.356, 0xf1bf54, 1.84)
    }
  }

  // The upper line passes through two real station halls. The lower
  // concourse already occupies x=8..20 and supports the near ends.
  // Match its 6.30 m cornice and the express bogies' rail-head datum.
  const stationWindows = row(6, j => [4.276 * (j - 2.5), 9.897, 3.161, 3.771, 1.841, 0.109])
  const clockTicks = fittings(
    Array.from({ length: 12 }, (_, i) => {
      const t = (i * TAU) / 12
      return [1.596 * sin(t), 1.596 * cos(t), 0.092, 0.131, 0.132, 0.079]
    })
  )
  function stationTime() {
    const hand = (TAU * time) / 33
    rod([0, 0, -0.842], [0, 0, 0], 4.016, graphite, 1, 24, 6.29)
    rod([0, 0, 0], [0, 0, 0.052], 3.674, 0xf7d39a, 1, 24, 1.85)
    draw(clockTicks, 0, 0, 0, 1, 1, 1, carbon, 6.29)
    for (const a of signs) {
      const t = a > 0 ? hand : hand / 12 + 0.823,
        r = a > 0 ? 1.441 : 0.984
      girder([0, 0, 0.129 + 0.041 * a], [r * sin(t), r * cos(t), 0.129 + 0.041 * a], 0.126, 0.083, carbon, 6.29)
    }
    rod([0, 0, 0.114], [0, 0, 0.284], 0.31, oxide, 1, 9, 6.18)
  }
  function stationMouth(a) {
    // A continuous shed masks the train's entry and exit. The track
    // sits behind the window band, above the open arches.
    const width = 26.571,
      x = 24.898
    box(29.177, 2.881, 0, 18.036, 6.897, 6.178, 0x8b8276, 6.09)
    for (let j = 0; j < 4; j++) {
      const u = 22.363 + j * 4.351
      box(u, 3.136, 3.119, 3.894, 3.933, 0.119, 0x3a4344, 1.57)
      box(u, 5.127, 3.167, 4.113, 0.238, 0.317, limestone, 6.1)
    }
    box(x, 6.758, 0, width, 1.001, 6.341, 0x938976, 6.1)
    at(x, 0, 0, 0, half, 0, () => draw(viaduct, 0, 10.432, 0, 2.087, 1.861, width, limestone, 6.1))
    for (const b of signs) {
      box(x, 9.927, 2.638 * b, width, 5.711, 1.098, 0x95654e, 6.18)
      box(x, 10.914, 2.097 * b, width - 0.089, 0.173, 0.113, 0xffbb63, 3.93)
      box(11.56, 9.691, 2.644 * b, 0.512, 6.233, 1.227, limestone, 6.1)
      box(11.243, 9.529, 2.659 * b, 0.154, 5.494, 0.373, 0x9b4934, 6.18)
    }
    draw(stationWindows, x, 0, 0.057, 1, 1, 1, 0x344758, 1.57)
    box(x, 8.633, 3.224, width, 0.218, 0.358, limestone, 6.1)
    box(x, 12.968, 0, width + 0.39, 0.431, 6.788, limestone, 6.1)
    box(x, 13.312, 0, width + 0.182, 0.319, 6.216, 0x324d4e, 6.18)
    if (a > 0) {
      box(13.873, 13.819, 0.028, 4.77, 4.417, 6.171, 0x77513c, 6.18)
      box(13.871, 15.982, 0.038, 5.39, 0.391, 6.663, limestone, 6.1)
      box(13.881, 16.419, 0.042, 4.917, 0.488, 6.268, 0x305456, 6.18)
      at(13.88, 13.547, 3.734, 0, 0, 0, stationTime)
    }
  }
  // The concourse pavement divides at the terminal. The left platform
  // joins the first red depot while a flight of stone steps to the
  // right descends three metres to the floating boat landing.
  function terminalPlatforms(t, s) {
    // The red depot facade projects into this first bay by five metres.
    box(-9.598, -3.181, -2.497, 7.122, 6.613, 4.987, 0x746c60, 6.1)
    box(-7.767, -3.181, -7.489, 3.46, 6.613, 5.002, 0x746c60, 6.1)
    box(-7.782, 0.069, -4.993, 3.442, 0.174, 9.986, limestone, 6.1)
    box(-11.47, 3.183, -2.494, 3.107, 6.339, 4.975, 0x92432d, 6.18)
    box(-10.488, 6.448, -2.487, 5.269, 0.339, 4.966, limestone, 6.1)
    box(-9.952, 3.251, -5.433, 0.283, 6.192, 0.91, cement, 6.1)
    draw(stationTiles, -9.875, -0.044, -2.493, 1, 1, 0.478, 0x3b4b53, 6.33)
    box(-9.741, 1.707, -2.493, 0.149, 0.142, 4.697, 0xad8552, 6.5)
    for (const a of signs) {
      box(-9.728, 2.068, -2.496 + a * 2.031, 0.543, 4.239, 0.372, limestone, 6.1)
      box(-6.438, 2.221, -4.987 + a * 3.366, 0.214, 4.162, 0.23, oxide, 6.18)
      girder([-6.442, 3.177, -4.986 + a * 3.366], [-7.452, 4.228, -4.986 + a * 3.366], 0.151, 0.173, oxide, 6.18)
    }
    box(-7.591, 4.31, -4.989, 3.377, 0.292, 9.937, graphite, 6.29)
    box(-6.18, 4.135, -4.989, 0.148, 0.081, 9.621, 0xffdc91, 3.93)
    box(-6.181, 0.164, -4.992, 0.099, 0.019, 9.966, 0xdaa548, 1.86)
    onlooker(-8.843, 0.156, -5.241, 6, 'crew', -half)

    box(8.972, -2.127, -2.523, 5.808, 4.439, 5.036, 0x7a7064, 6.1)
    box(8.971, 0.069, -2.509, 5.791, 0.218, 5.009, cement, 6.1)
    harbourRail(11.623, 0.178, -2.622, 4.779)
    pierRail(6.917, 0.178, -4.912, 1.494, 0, 1)
    pierRail(10.641, 0.178, -4.912, 1.879, 0, 2)
    for (let j = 0; j < 15; j++) {
      const y = 0.178 - 0.164 * (j + 1)
      box(8.654, (y - 3.89) * 0.5, -5.172 - 0.32 * j, 2.086, y + 3.89, 0.32, 0xa9997c, 6.1)
    }
    for (const a of signs) {
      const x = 8.654 + a * 0.915
      rod([x, 1.105, -5.071], [x, -1.351, -9.873], 0.074, alloy, 1, 6, 6.52)
      for (let j = 0; j <= 15; j += 3) cyl(x, 0.595 - 0.164 * j, -5.068 - 0.32 * j, 0.062, 1.032, graphite, 1, 6, 6.29)
    }
    box(9.803, -2.521, -13.351, 4.452, 0.476, 6.969, 0x805a3f, 3.04)
    for (const a of signs) {
      for (const b of signs) cyl(9.803 + 2.131 * a, -2.812, -13.351 + 3.303 * b, 0.293, 3.294, 0x524537, 0.941, 8, 3.04)
      box(9.807, -2.714, -13.342 + 2.698 * a, 4.457, 0.371, 0.283, 0x504740, 3.04)
    }
    const old = occlusion
    occlusion = 1 - (1 - old) * step(108, 81, s - D)
    if (occlusion < 1) {
      // The launch coasts into its berth as speed and wake both die off.
      const left = max(0, 0.681 - t),
        z = -13.376 - 1.154 * left * left
      const x = 13.982 + 0.271 * left
      at(
        x,
        -2.811,
        z,
        0,
        -0.098,
        0,
        () => {
          boat({ s: s - z, l: x / LANE, color: 0x196e74, variant: 1 }, s - z)
          for (const a of signs) {
            let prev
            for (let j = 0; j < 8; j++) {
              const v = j / 8,
                drift = 0.027 * sin(4.837 * time + j + a)
              const p = [a * (1.045 + 0.661 * v + drift), 0.041 + drift, -1.024 - 5.615 * v]
              if (prev) rod(prev, p, 0.16 * step(0, 2.481, left) * (1 - v), ice, 1, 5, 1.805)
              prev = p
            }
          }
        },
        1.292
      )
    }
    occlusion = old
    onlooker(7.631, 0.178, -2.213, 27, 'visitor', half - 0.47)
    onlooker(9.876, 0.178, -2.367, 17, 'visitor', -half + 0.23)
  }
  function elevatedExpress(t, s) {
    terminalPlatforms(t, s)
    at(0, 0, 4.864, 0, 0, 0, () => {
      box(0, 7.358, 0, 76.227, 0.432, 3.929, 0x414848, 6.29)
      draw(expressSleepers, 0, 0, 0, 0.928, 1, 1, 0x644c3a, 3.04)
      for (const a of signs) {
        box(0, 7.756, 0.799 * a, 76.25, 0.142, 0.136, alloy, 6.58)
        box(0, 7.518, 1.88 * a, 23.692, 0.36, 0.196, cement, 6.1)
        draw(expressBrace, 0, 0, a * 1.662, 1, 1, 1, oxide, 6.18)
        box(0, 6.286, a * 1.668, 14.493, 0.229, 0.324, oxide, 6.18)
        box(0, 7.162, a * 1.668, 14.598, 0.17, 0.319, oxide, 6.18)
        box(0, 6.179, a * 1.713, 12.565, 0.084, 0.117, 0xffd080, 3.93)
      }
      mirrored(a => {
        box(7.193, 3.147, 0, 1.277, 6.112, 3.472, 0x978977, 6.1)
        box(7.191, 5.993, 0, 1.428, 0.411, 3.861, limestone, 6.1)
        box(7.19, 3.213, 1.832, 0.381, 4.613, 0.27, 0x9f442d, 6.18)
        box(7.191, 3.481, 2.019, 0.127, 3.487, 0.117, 0xeeb267, 3.93)
        box(9.469, 6.779, 0, 5.126, 0.992, 3.758, 0x776c5e, 6.1)
        for (const j of signs) girder([7.036, 4.647, j * 1.223], [5.361, 6.278, j * 1.223], 0.332, 0.673, 0xb8afa3, 6.1)
        stationMouth(a)
      })
      for (let j = -2; j <= 2; j++) {
        box(j * 2.29, 6.987, 0, 0.138, 0.321, 3.528, graphite, 6.29)
        box(j * 2.29, 6.773, 0, 0.127, 0.133, 2.314, 0xf7cca2, 3.93)
      }
      const lead = 26.784 + t * 19.671
      for (let j = 0; j < 4; j++) {
        const x = lead - j * 9.129
        if (abs(x) < 29) expressCar(x, j === 0, j === 3, M[11] > -51)
      }
    })
    // Slotted steel covers stop at each rail head. Seal the buried
    // end of the rails under the expansion joint at the portal sill.
    box(0, 0.031, 9.391, 8.689, 0.008, 0.614, 0x2d3234, 6.29)
    for (const a of signs) {
      box(0, 0.039, 9.392 + 0.259 * a, 8.686, 0.008, 0.081, 0xaf9161, 6.5)
      box(a * 4.174, 0.036, 4.566, 0.097, 0.009, 8.997, 0xc7a458, 1.86)
    }
    for (let j = -17; j <= 17; j++) box(0.246 * j, 0.039, 9.392, 0.067, 0.008, 0.431, alloy, 6.52)
    // The six embedded approach strips meet the six rails in Cliffside.
    for (const l of lanes)
      for (const a of signs) {
        const x = l * LANE + 0.799 * a
        box(x, 0.012, 4.628, 0.178, 0.026, 9.256, graphite, 6.29)
        box(x, 0.026, 4.628, 0.094, 0.011, 9.256, alloy, 6.58)
      }
  }

  return function coastUrbanTransfer(id, t, s, preview = false) {
    if (id === 8 || id === 4) {
      const old = occlusion
      occlusion = step(131, 231, s - D)
      if (id === 8) regattaRoof()
      else harbourBend(t)
      occlusion = old
      if (preview) return
    }
    if (id === 8) skatePark(t)
    else if (id === 4) racingStart(t)
    else if (id === 6) finishHall(t, s)
    else if (id === 7) elevatedExpress(t, s)
  }
})()

// The hotel headland, pier islands and the docks all sit in one bay.
// This pass is in geographic space. Sample actual stations across lap
// boundaries, never translate a skyline along with the camera.
export const coastUrbanPanorama = (() => {
  const district = fittings(
    [8.717, 13.448, 10.369].flatMap((h, j) => {
      const w = 8.36 + 1.023 * j,
        z = 13.17 * (j - 1)
      return [
        [0, h * 0.5, z, w, h, 10.73],
        [0.41, h * 1.074, z, w * 0.73, h * 0.198, 7.78],
        [-0.36, h * 1.214, z, w * 0.473, h * 0.124, 6.03]
      ]
    })
  )
  // Staggered upper storeys, a shaded equipment deck and the long
  // vertical mullions of the port authority's two navigation towers.
  const wings = fittings([
    [-4.373, 0.49, 0, 0.522, 1, 9.378],
    [4.373, 0.5, 0, 0.522, 1, 9.378],
    [0, 0.469, 4.473, 8.941, 0.932, 0.342],
    [0, 0.449, -4.473, 8.941, 0.923, 0.342]
  ])
  const windows = fittings(
    signs.flatMap(a =>
      [-1, 0, 1].flatMap(j => [
        [a * 4.662, 0.513, 2.764 * j, 0.117, 0.911, 2.352],
        [2.677 * j, 0.48, a * 4.691, 2.354, 0.838, 0.122]
      ])
    )
  )
  const levels = fittings(
    Array.from({ length: 11 }, (_, j) => [
      [0, (j + 0.93) / 12, 4.753, 8.782, 0.008, 0.131],
      [4.717, (j + 0.91) / 12, 0, 0.177, 0.008, 9.381]
    ]).flat()
  )
  function portAuthority(a, h, distance) {
    const wall = a > 0 ? 0x576978 : 0x786757
    at(
      a * 22.216,
      -0.134,
      0,
      0,
      0,
      0,
      () => {
        // The foot is visible from the last section of pier. Run the
        // foundation down past the water even when the quay is still hazy.
        box(0, -2.16, 0, 12.716, 5.106, 9.967, wall, 2.6795)
        box(0, h * 0.5, 0, 8.643, h, 8.671, wall, 2.6795)
        draw(wings, 0, 0, 0, 1, h, 1, wall, 2.6795)
        box(0.328, h + 1.461, 0, 7.516, 3.367, 6.831, 0x394550, 2.6795)
        box(0.473, h + 4.083, 0, 4.214, 2.646, 4.372, 0x334553, 2.6795)
        const old = occlusion
        occlusion = 1 - (1 - old) * step(137, 71, distance)
        if (occlusion < 1) {
          draw(windows, 0, 0, 0, 1, h, 1, 0x395476, 6.33)
          draw(levels, 0, 0, 0, 1, h, 1, 0x918776, 6.18)
          if (skyState.day < 1) {
            const mask = occlusion
            occlusion = 1 - (1 - mask) * (1 - skyState.day)
            for (let j = 1; j < 10; j++) {
              const col = j % 3 === 2 ? 0x735939 : 0xbb9266
              const x = mod(j * 7 + 3 * a + floor(j / 4), 3) - 1
              box(x * 2.677, (h * (j + 0.416)) / 12, 4.767, 2.22, h * 0.039, 0.064, col, 3.92)
              if (j % 3 !== 2) box(4.743, (h * (j + 0.473)) / 12, -x * 2.764, 0.093, h * 0.041, 2.21, col, 3.92)
            }
            occlusion = mask
          }
          box(0.328, h + 3.132, 0, 7.637, 0.314, 6.991, limestone, 6.1)
          box(0, h + 0.073, 0, 9.566, 0.352, 9.743, limestone, 6.1)
          box(0, 0.822, 0, 11.67, 1.289, 9.882, cement, 6.1)
          box(0.26, h + 6.817, 0, 0.149, 3.288, 0.157, alloy, 6.29)
          draw(gem, 0.26, h + 8.497, 0, 0.258, 0.331, 0.278, 0xff5335, 3.94)
        }
        occlusion = old
      },
      -a,
      1,
      1
    )
  }
  return function coastUrbanPanorama() {
    let here = section(D)
    if (here.id === 0 && here.round && here.u < 111) here = section(here.start - 1)
    if (here.id === 8 ? here.end > 361 : here.id !== 4 && here.id !== 6 && here.id !== 7) return
    const { pier, circuit, city, finish } = here.track
    // Two high ranges carry the broken low islands into the working
    // harbour. The port side leaves a shipping channel outside the arches.
    for (let s = floor((D - 83) / 100) * 100 + 50; s < D + 309; s += 100) {
      if (s < pier - 53 || s >= finish) continue
      const sec = section(s),
        v = mod(floor(s / 100), 23),
        k = mod(v, 4)
      const y = height(s) - branchHeight(s, sec) - trackY,
        z = D - s
      occlusion = step(203, 309, s - D)
      const docks = step(circuit - 249, circuit + 83, s)
      const port = sec.id === 6 || sec.id === 7
      if (!port || portPromenade(sec) || abs(s - circuit) < 227 || abs(s - city) < 136 || finish - s < 165) {
        const h = 32 + 9 * sin(v * 2.053) + 14 * docks + 17 * step(finish - 316, finish, s)
        draw(ranges[k][0], 107 + 14 * cos(v), y - 8.64, z, 102, h, 191, fade(0x476448, 0x475e67, docks), 2.6795)
        draw(ranges[(k + 1) % 4][0], -113 + 9 * sin(v), y - 8.68, z - 23, 127, h + 6, 192, 0x4e6153, 2.6795)
      }
      if (s < circuit - 62 || s > finish - 47) continue
      // The inner city continues behind warehouses and grandstands;
      // the retaining wall is wider than the nearest tower foot.
      const h = 1.182 + 0.481 * sin(v * 0.87) + 0.561 * step(city - 319, city + 51, s)
      box(-61.24, y - 3.37, z, 44.5, 6.31, 100, 0x5d605b, 2.6795)
      draw(district, -68.51, y - 0.449, z + 5.9 * sin(v), 1.34, h, v % 2 ? 1.786 : -1.786, 0x48596d, 2.6795)
      draw(
        district,
        -52.18,
        y - 0.449,
        z + 4.6 * cos(v),
        1.21,
        h * (1 + 0.362 * sin(v)),
        v % 2 ? -1.97 : 1.97,
        0x626a72,
        2.6795
      )
    }
    // Only the two tall structures need to appear before their bays.
    // Inside the normal range they participate in the shadow pass too.
    const site = here.finish,
      dist = site - D
    if (dist > 156 && dist < 231 && (here.id === 8 || here.id === 4))
      at(0, height(site) - trackY, -dist, 0, 0, 0, () => coastUrbanTransfer(here.id, -dist / speedAt(site), site, true))
    const d = circuit + 15 - D
    if (d < 297 && d > -36) {
      occlusion = step(192, 297, d)
      at(0, height(circuit) - trackY, -d, 0, 0, 0, () => {
        portAuthority(-1, 26.364, d)
        portAuthority(1, 37.402, d)
      })
    }
    occlusion = 0
  }
})()
