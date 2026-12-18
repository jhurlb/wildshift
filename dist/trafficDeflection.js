'use strict'
import { TAU, at, box, cam, clamp, cos, cyl, exp, max, min, rod, sin, step } from './render.js'
import { cityCab } from './cityAudio.js'
import { acceleration, ink, mod, signs, startSpeed } from './route.js'
import { roadBend } from './handling.js'
import { navy } from './rider.js'
import { roofFan, traffic } from './vehicles.js'
import { linen } from './strand.js'
import { trafficPylon } from './highStreet.js'
import { graphite } from './crossings.js'
import { headlamps, obstacleS } from './traffic.js'
import { goKart } from './karts.js'
import { cityResponse } from './response.js'
import { impactLocal, impactModel } from './deflection.js'
// Integrate from the speed at impact. A rewind can visit the same
// loose wheel at arbitrary points along its bounce.
export function trafficDeflection(q, t) {
  const { h, kind, side: a } = q
  const pass = layer,
    mask = occlusion,
    subject = laneSubject
  const v = max(startSpeed, speed - acceleration * t),
    s = obstacleS(h)
  // Contact cuts an active boost. When a reserve is fired immediately
  // afterwards, transfer most of its extra travel to airborne objects.
  const carry = 0.93 * max(0, D - q.d - t * (v + 0.5 * acceleration * t))
  const id = h.racer ?? h.variant ?? 0
  const lane = h.l,
    drift = lane ? 0.32 : 2.16
  // Leave the next street row clear, even on a banked boost. At low
  // speeds the original arc of the hat and loose papers ends first.
  const incident = kind === 'fire' || kind === 'stop'
  const clear = incident ? step(0.561, 0.65, (D - q.d) / max(148, v)) : 0
  if (clear === 1) return
  const surge = u => 1 - exp(-7.1 * u)
  const arc = u => max(0, 4 * u * (1 - u))
  // A brief lead puts the performance in front of the rider. The
  // vehicles run out of momentum sooner than their loose fittings.
  const rail = kind === 'tram',
    engine = kind === 'engine',
    bus = kind === 'bus'
  const lead = rail ? 36.1 : engine || bus ? 29.7 : 21.6
  const flight = u => u * (v + lead - 29 * u) + max(0, q.d - q.nose) * surge(2 * u)
  const sprung = u => 1.982 * (1 - exp(-13 * u)) * (1 - 0.031 * sin(23 * u))
  const trigger = step(0.014, 0.139, t) * step(0.667, 0.431, t)
  function visible(f, draw, cut = 0) {
    if (f >= 1) return
    laneSubject = cut ? 4 + 2 * (1 + lane) : 0
    occlusion = cut ? max(0.008, cut, f) : f
    layer = occlusion ? 2 : pass
    draw()
    layer = pass
    occlusion = mask
    laneSubject = subject
  }
  // The same pivot serves the whole body and any part that breaks free
  // from it. Use the pivot at the instant the clip opens for the latter.
  function pivot(body, u, draw) {
    const g = arc(u),
      e = surge(u)
    if (body === 'tram') return at(0, sprung(u), 0, 0, 0, 0, draw)
    if (!body) return draw()
    let x = a * drift * e,
      y = 3.01 * g,
      pitch = -0.217 * g,
      yaw = 0.053 * a * g,
      roll = -a * TAU * step(0.09, 0.82, u)
    let cy = 0.764,
      cz = -2.03
    if (body === 'kart') {
      cy = 0.677
      cz = -0.03
      y = 2.73 * g
      yaw = -a * TAU * step(0.03, 0.765, u)
      pitch = 0.317 * g
      roll = a * 0.496 * sin(8.89 * u) * g
    } else if (body === 'bus' || body === 'engine') {
      cy = 1.496
      cz = bus ? -3.92 : -3.76
      x = a * (lane ? 0.036 : 1.922) * e
      y = (bus ? 2.162 : 2.085) * arc(1.184 * u)
      roll = -a * (bus ? 1.58 * step(0.16, 0.535, u) : 0.359 * sin(8.7 * u) * g)
      pitch = -0.041 * g
      yaw = 0.021 * a * g
    } else if (body === 'patrol') {
      // The cruiser banks on its side behind the tumbling getaway car.
      cz -= cityCab(h)
      x = lane ? -0.194 * a * e : -1.97 * a * e
      pitch = -0.31 * g
      roll = a * 1.09 * g
      y = 2.47 * g
    }
    at(x, cy + y, cz, pitch, yaw, roll, () => at(0, -cy, -cz, 0, 0, 0, draw))
  }
  function launch(body, draw) {
    const fade = rail ? step(0.336, 0.583, t) : step(0.485, 0.684, t)
    const opening = 0.438 * step(0.42, 1.16, q.d - q.nose) * step(0.227, 0.133, t)
    visible(fade, () => impactLocal(q, flight(t) + carry, () => pivot(body, t, draw)), opening)
  }
  // Detach in the original vehicle frame, then fly in course space.
  // The road grade is sampled again at the part's own current station.
  function loose(body, delay, x, y, z, dx, dy, dz, rx, ry, rz, draw, end = 0.83) {
    const f = max(clear, step(end - 0.207, end, t))
    if (t < delay || f >= 1) return
    const u = t - delay
    const station = (body ? flight(delay) : 0) + u * (v + dz - 21 * u)
    visible(f, () =>
      impactLocal(q, station + carry, () =>
        at(dx, dy, 0, 0, 0, 0, () => {
          pivot(body, delay, () => at(x, y, z, rx, ry, rz, draw))
        })
      )
    )
  }
  function cap(body, delay, x, y, z, colour) {
    const u = t - delay
    const rise = u * (body ? 7.54 - 9.86 * u : 10.634 - 12.392 * u)
    loose(
      body,
      delay,
      x,
      y,
      z,
      (body ? 2.711 : -2.893) * a * surge(u),
      rise,
      body ? 13.8 : 24.06,
      8.8 * u,
      4 * u,
      11 * a * u,
      () => {
        at(
          0,
          0,
          0,
          0,
          0,
          0,
          () => {
            cyl(0, 0, 0, 0.429, 0.032, colour, 1, 16, 3.62)
            cyl(0, 0.059, 0, 0.301, 0.122, colour, 0.81, 14, 3.62)
            cyl(0, 0.026, 0, 0.309, 0.033, 0x613426, 0.987, 14, 3.61)
          },
          body ? 0.831 : 1
        )
      },
      0.935
    )
  }
  function cone(x, z, r, delay) {
    const u = t - delay,
      b = Math.sign(x)
    const h = u * (11.139 - 13.73 * u)
    if (u < 0) return impactLocal(q, 0, () => at(x, 0, z, 0, 0, 0, () => trafficPylon(0, 0, r), lane, 1, 1))
    if (h < 0) return
    const dx = b * (lane === b ? 0.106 : 0.718) * surge(u)
    const throwSpeed = kind === 'stop' ? 7.86 : z < 0 ? 16.53 : 13.47
    loose(
      null,
      delay,
      x,
      0.318,
      z,
      dx,
      h,
      throwSpeed + x,
      11.74 * u,
      u * 5.1,
      -b * 9.17 * u,
      () => {
        at(0, -0.318, 0, 0, 0, 0, () => trafficPylon(0, 0, r), kind === 'fire' ? lane : 1, 1, 1)
        // For a moment the cones themselves become spinning sprinklers.
        if (kind === 'fire' && u > 0.038 && u < 0.681) {
          const size = step(0.038, 0.141, u) * step(0.681, 0.414, u),
            tip = 0.013 + 0.624 * r - 0.318
          for (let j = -1; j <= 1; j++) {
            const p = 23 * u + j + b
            rod(
              [0, tip, 0],
              [size * j * 0.153, tip + size * (0.473 + 0.145 * sin(p)), size * 0.134 * cos(p)],
              size * 0.074,
              j ? 0xb3e4fb : linen,
              0.337,
              6,
              1.807
            )
          }
        }
      },
      0.806
    )
  }
  if (kind === 'kart') {
    const turn = clamp(roadBend(s) * 32 + 0.087 * cos(s * 0.052 + 2.63 * (h.racer ?? 0)), -0.4, 0.4)
    launch(kind, () => goKart(h.color, turn, false, s, id, trigger, t >= 0.08 ? a : 0))
    // The outside tyre bounces straight past its driver and keeps racing.
    const u = t - 0.08
    if (u >= 0) {
      const b = u - 0.42,
        c = b - 0.268
      const jump =
        b < 0 ? u * (31 * -b - 0.757 / 0.42) : c < 0 ? 27.1 * b * -c - 0.757 : 18.11 * c * (0.202 - c) - 0.757
      loose(
        kind,
        0.08,
        a * 0.688,
        0.247,
        0.671,
        a * surge(u) * (lane ? 0.838 : 2.006),
        jump,
        16.8,
        -27 * u,
        0.149 * sin(17 * u),
        -0.346 * a * sin(14 * u),
        () => goKart.looseWheel(id, a, s - 3.88 * u),
        0.921
      )
    }
    return
  }
  if (kind === 'car' || kind === 'bus') {
    launch(kind, () => traffic(h.color, bus, h.s - s, headlamps(h), t))
    if (bus) {
      // All three ventilation grilles come unclipped in a short ripple.
      for (let j = -1; j <= 1; j++) {
        const delay = 0.14 - 0.06 * j,
          u = t - delay,
          b = j || -a
        loose(
          kind,
          delay,
          0,
          3.094,
          -4.6 + j * 1.224,
          (j * 1.753 - 0.514 * a) * surge(u),
          (0.447 + 0.104 * j) * surge(3.15 * u) - 4.325 * u * u,
          12.78 - 2.19 * j,
          7.73 * b * u,
          14.19 * u,
          j * 9.651 * u,
          () => roofFan(1)
        )
      }
    } else
      for (const b of signs) {
        const delay = b < 0 ? 0.06 : 0.12,
          u = t - delay
        loose(
          kind,
          delay,
          b * 1.103,
          0.345,
          -0.751,
          b * surge(u) * (lane === b ? 0.314 : 1.227),
          u * (10.66 - 13.52 * u),
          19.8 + 2.1 * b,
          16.4 * u,
          b * u * 8.32,
          -b * u * 11.05,
          () => {
            rod([0, 0, 0], [0.042 * b, 0, 0], 0.373, 0x9aa5b0, 1, 16, 6.52)
            rod([0.042 * b, 0, 0], [0.071 * b, 0, 0], 0.178, graphite, 1, 12, 4.12)
            for (let j = 0; j < 5; j++) {
              const w = (j * TAU) / 5
              rod(
                [0.043 * b, 0.079 * sin(w), 0.079 * cos(w)],
                [0.045 * b, 0.157 * sin(w), 0.157 * cos(w)],
                0.026,
                ink,
                1,
                5
              )
            }
          },
          0.899
        )
      }
    return
  }
  if (kind === 'tram') {
    const lift = sprung(t)
    launch(kind, () =>
      impactModel(q, { ...h, rebound: true, buck: lift, startle: trigger, lostCap: t >= 0.043, offRoute: t > 0.099 })
    )
    cap(kind, 0.043, -0.438, 2.302, -0.568, navy)
    // The diamond folds down as the body bucks up. Copper flashes at the
    // contact shoe and where each wheel meets the rail.
    for (const delay of [0, 0.042, 0.099, 0.173]) {
      const age = t - delay
      if (age <= 0 || age > 0.2) continue
      visible(step(0.066, 0.2, age), () =>
        impactLocal(q, flight(delay), () => {
          for (const b of signs)
            for (let j = 0; j < 3; j++) {
              const x = j ? b * (0.799 + age * (1 + j)) : b * 0.251
              const y = j ? 0.034 + age * (6 + j - 18 * age) : 5.65 - 5.279 * age
              const z = (j ? -1.336 : -5.224) + age * (2.9 + j)
              rod(
                [x, y, z],
                [x + b * 0.191, y + (j ? 0.11 : -0.18), z - 0.19],
                0.031,
                j ? 0xffbc4c : 0x97f8ff,
                0.16,
                5,
                8.046
              )
            }
        })
      )
    }
    return
  }
  if (kind === 'pursuit') {
    launch('car', () => impactModel(q, { ...h, rebound: true, leadOnly: true }))
    launch('patrol', () => impactModel(q, { ...h, rebound: true, patrolOnly: true, lostLight: t >= 0.1 }))
    const u = t - 0.1
    loose(
      'patrol',
      0.1,
      -0.161 * sin(h.s + (time - u) * 1.57),
      1.54,
      -cityCab(h) - 2.147,
      -a * 1.76 * surge(u),
      u * (9.36 - 13.52 * u),
      10.54,
      4.3 * u,
      -a * 11.64 * u,
      9.18 * u,
      () => cityResponse.roofLight(0, 0, 0, 1.436, true, h.s),
      0.927
    )
    return
  }
  if (kind === 'engine') {
    launch(kind, () => impactModel(q, { ...h, rebound: true, spill: t }))
    for (const b of signs) {
      const delay = b < 0 ? 0.04 : 0.11,
        u = t - delay
      loose(
        kind,
        delay,
        b * 0.707,
        3.019,
        -4.923,
        b * (lane === b ? 0.456 : 1.319) * surge(u),
        u * (9.172 - 13.99 * u),
        17 + 2.79 * b,
        0.174 * sin(9 * u),
        b * 0.072 * sin(8.7 * u),
        9.314 * u * b,
        cityResponse.ladder,
        0.854
      )
    }
    return
  }
  // Parked incidents. The officer, hose operator and burning windows
  // stay at their address while the vehicles spring out of the lane.
  const fire = kind === 'fire',
    delay = min(0.081, 3.252 / (v + 18.2))
  const passed = D - q.nose,
    reach = fire ? 6.33 : 8.23
  if (passed < cam.z + reach) {
    const startle = step(0, 3.354, D - q.d)
    const model = { ...h, scattered: true, spurt: startle, startle, lostCap: t >= delay, lostPad: t >= delay }
    visible(step(cam.z + reach - 2, cam.z + reach, passed), () => impactLocal(q, 0, () => impactModel(q, model)))
  }
  const advance = t * (v + 17.9 - 21 * t) + carry + max(0, q.d - q.nose) * surge(2 * t)
  const opening = 0.467 * step(0.37, 1.36, q.d - q.nose) * step(0.191, 0.081, t)
  function hop(distance, z, rise, pitch, bank, shift, draw) {
    visible(
      max(clear, step(0.439, 0.591, t)),
      () =>
        impactLocal(q, distance, () => {
          const y = fire ? 1.55 : 0.782
          at(lane * shift, y + rise, z, pitch, 0, lane * bank, () => at(0, -y, -z, 0, 0, 0, draw))
        }),
      opening
    )
  }
  if (!fire) {
    // The first bumper sends a jolt up the queue. The second car
    // rolls away before its tail kicks up and its nose goes vertical.
    const u = max(0, t - 0.084),
      g = arc(1.36 * t),
      e = arc(1.32 * u)
    const kick = s => step(0, 0.123, s) * step(0.364, 0.121, s)
    // Wait for both rear bumpers to clear the officer and the vehicles
    // beside them before fanning out across the road.
    const outside = 0.552 * step(0.098, 0.291, t) * step(8.39, 12.6, advance)
    hop(
      advance,
      -2.09,
      2.393 * g + 0.31 * kick(t),
      0.74 * kick(t) - 0.416 * step(0.198, 0.533, t),
      0.171 * g * sin(12 * t),
      -0.074 * surge(4 * t) + outside,
      () => cityResponse.parked(h, 1, true)
    )
    const surgeAhead = advance - 0.541 * (1 - exp(-advance / 0.541)) + 5.77 * step(0.014, 0.44, t)
    const across = 3.586 * step(0.024, 0.206, t) * step(5.598, 8.591, surgeAhead)
    hop(
      surgeAhead,
      -7.516,
      2.51 * e,
      -0.56 * kick(u) + 1.427 * step(0.159, 0.492, u),
      -0.172 * e,
      0.047 * surge(t) - across,
      () => cityResponse.parked(h, 1, false)
    )
    cone(lane * 0.741, 0.177, 0.927, 0)
    cone(-lane * 0.936, 0.177, 0.945, 0)
    cap(null, delay, 1.623 * lane, 1.695, -7.682, 0x13263d)
    if (t < delay) return
    for (let j = 0; j < 12; j++) {
      const u = t - delay,
        n = mod(j * 0.618, 1),
        b = j % 2 ? 1 : -1,
        w = sin(9.54 * u + j)
      loose(
        null,
        delay,
        1.004 * lane,
        1.118 + 0.016 * j,
        -7.761,
        (0.46 + 2.51 * n) * b * surge(u) * (lane === b ? 0.221 : 1),
        u * (8.16 + 4.87 * n - 12.916 * u) + 0.237 * w * surge(u),
        18.18 + 3.68 * n,
        -0.57 + 2.24 * u + 1.691 * w * surge(u),
        5.271 * b * u,
        j * 0.49 * u,
        () => {
          box(0, 0, 0, 0.171, 0.246, 0.012, 0xfff4d9, 4.34)
          for (const a of signs) {
            box(0, 0.071, 0.007 * a, 0.145, 0.034, 0.004, 0xe9462c, 4.02)
            for (let row = 0; row < 3; row++)
              box(0.007, -0.062 + 0.031 * row, 0.007 * a, 0.119, 0.008, 0.004, 0x264059, 4.14)
          }
        },
        0.758 + 0.135 * n
      )
    }
  } else {
    // The rear springs kick as the line pulls free of the nozzle.
    const kick = step(0, 0.123, t) * step(0.411, 0.128, t),
      g = arc(1.44 * t)
    hop(
      advance,
      -6.035,
      1.62 * g + 0.34 * kick + 0.294 * step(0.401, 0.537, t),
      -0.263 * kick + 0.127 * step(0.196, 0.512, t),
      0.138 * sin(14.19 * t) * g,
      -0.097 * surge(t),
      () => {
        cityResponse.tender(h, s, 1)
        at(0, 0, 0, 0, 0, 0, () => cityResponse.supply(h, t, advance), lane, 1, 1)
      }
    )
    cone(-0.921 * lane, 0.147, 1, 0)
    cone(0.309 * lane, 0.147, 1, 0)
    cone(-1.064 * lane, -1.361, 0.978, min(0.013, 0.31 / v))
    if (t < 0.015 || t > 0.711) return
    // Water spun off by the inverted cones catches the street lights.
    visible(max(clear, step(0.421, 0.711, t)), () =>
      impactLocal(q, t * (v + 16.31 - 21 * t) + carry, () => {
        for (let j = 0; j < 33; j++) {
          const b = j % 2 ? 1 : -1,
            u = mod(j * 0.618, 1),
            z = sin(j * 17.08)
          const y = 0.278 + t * (7.91 + 4.238 * u - 13.72 * t)
          if (y < 0.04) continue
          const x = b * (0.37 + 0.341 * u + t * (0.617 + 0.71 * u)),
            size = 0.034 + 0.042 * u
          rod(
            [x, y, z],
            [x + 0.166 * b, y + 0.285 - 0.376 * t, z - 0.134],
            size,
            j % 4 ? 0xc0e9f9 : linen,
            0.316,
            5,
            1.807
          )
        }
      })
    )
  }
}
