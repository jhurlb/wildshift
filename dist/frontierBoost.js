'use strict'
import { TAU, abs, at, cam, clamp, cos, draw, floor, gem, geomDetail, max, min, mix, rod, sin, step } from './render.js'
import { softPuff } from './models.js'
import { mod, signs, skyState, tilt } from './route.js'
import { waveY } from './dynamics.js'
import { axisOf, jointFrame, pointInFrame } from './attachments.js'
import { runner } from './rider.js'
import { crankAngle, sailPanel } from './travel.js'
// The intake, sheet and left/right contact frames live only on this
// draw's pose. Neither echoes nor a different frame can donate a mount.
export const bikeOutlet = [0.221, 0.845, 0.841],
  sledOutlet = [-0.243, 0.462, 1.142]
export function frontierBoostPose(m, o) {
  const i = o.index,
    k = line.thrust * step(0.222, 0.021, o.cross)
  if (!k) return
  // Unload the paddle and the seated leans over the takeoff arc.
  const release = i === 3 || i === 4 || i === 5 || i === 9 ? 0.568 : 0.277
  const load = k * step(0.496, 0.02, m.duck) * step(release, 0.009, m.leap) * (1 - 0.37 * abs(m.corner))
  o.boostGear = m.gear
  m.gear.boost = { k, load }
  if (!load) return
  if (o.wild.cycle) {
    // Rise out of the saddle on the short bike, settle in over the stem
    // on the drops. The torso rocks against the pedal under load.
    const bmx = i === 0,
      road = i === 1,
      moto = i === 6
    const push = moto ? 0 : sin(crankAngle(i)),
      sway = (road ? 0.046 : bmx ? 0.127 : 0.089) * load * push
    m.lean -= load * (road ? 0.302 : moto ? 0.26 : bmx ? 0.243 : 0.207)
    m.hips += load * ((road ? -0.017 : bmx ? 0.063 : moto ? 0.092 : 0.042) - 0.021 * push * push)
    m.shoulder += sway
    m.pelvis -= 0.427 * sway
    m.roll += 0.719 * sway
    m.cycleBack += load * (road ? 0.036 : moto ? -0.029 : bmx ? -0.051 : 0.027)
    m.neckLift += 0.067 * load
  } else if (i === 3 || i === 4) {
    const q = sin(m.r.stroke),
      reach = cos(m.r.stroke),
      drive = i === 3 ? 0.136 : 0.164
    m.lean -= (drive + 0.048 * reach) * load
    m.shoulder += 0.079 * reach * load
    m.roll += 0.051 * q * load
    m.pelvis -= 0.022 * q * load
    m.neckLift = 0.059 * load
  } else if (i === 2) {
    m.lean -= 0.218 * load
    m.cycleBack += 0.006 * load
    m.shoulder -= 0.074 * m.corner * load
    m.hips -= 0.023 * load
  } else if (i === 5) {
    m.pelvis -= 0.061 * load
    m.roll += 0.129 * load
    m.lean -= 0.183 * load
    m.hips -= 0.016 * load
  } else if (i === 7) {
    m.cycleBack = -0.09 * load
    m.lean -= 0.116 * load
    m.hips += 0.029 * load
    m.neckLift = 0.044 * load
  } else if (i === 9) {
    m.lean -= 0.272 * load
    m.hips += 0.085 * load
    m.cycleBack += 0.034 * load
    m.neckLift = 0.053 * load
  } else if (i === 10) {
    const push = sin(m.r.stroke) * load
    m.lean -= 0.336 * load
    m.hips -= 0.073 * load
    m.shoulder -= 0.236 * push
    m.pelvis -= 0.046 * push
    m.roll += 0.118 * push
    m.neckLift = 0.094 * load
  } else {
    m.hips -= 0.21 * load
    m.lean -= 0.409 * load
    m.shoulder -= 0.347 * load
    m.neckLift = 0.173 * load
  }
}
// Course-space samples are immutable. They can safely be shared with any
// number of rewind frames and are independent of the render frequency.
export function frontierBoostTrace() {
  const v = line.stream,
    prev = v.at(-1)
  if (prev && D - prev.s < 0.189) return
  v.push({ x: runner.x, s: D, yaw: runner.ride.yaw })
  while (v.length > 29 || D - v[0].s > 6.1) v.shift()
}
export function frontierBoostWake(o) {
  const p = runner,
    r = p.ride,
    i = o.index,
    g = o.boostGear
  const saveLayer = layer,
    hidden = occlusion
  layer = 2
  const cold = i === 9 || i === 10,
    wet = o.wild.water,
    hot = i === 6
  const t = line.thrust,
    grade = Math.tan(tilt(D)),
    reach = clamp(cam.z - 1.22, 2.06, 5.21)
  // Speed reads even during a release or tuck. Flecks travel with the
  // grade, outside the pilot's sight line, through the actual weather.
  const mist = cold ? 0xe9f8ff : wet || i === 7 || i === 1 || i === 11 ? 0xd7f3ff : hot ? 0xffaf63 : 0xffeaba
  const glow = hot ? 0xff6128 : i === 8 ? 0xd0e875 : cold ? 0x92dcff : i === 0 || i === 5 ? 0xffba59 : 0x72d7ff
  for (let j = 0; j < 28 + 25 * geomDetail; j++) {
    const a = j % 2 ? 1 : -1,
      u = mod(D / 21 + 0.618034 * j, 1)
    const depth = 21 * u - 17,
      spread = 2.619 + 1.227 * (1 + sin(1.72 * j))
    const y = 1.972 + 0.797 * o.fly + 2.223 * sin(17.173 * j) - grade * depth
    const size = t * step(0, 0.21, u) * step(1, 0.72, u)
    occlusion = 1 - size * (j % 6 ? 0.526 : 0.834)
    if (occlusion > 0.985) continue
    at(cam.x + a * spread, y, depth, grade, -0.029 * sin(j * 42), 0, () => {
      draw(gem, 0, 0, 0, 0.014 + 0.016 * size, 0.024, 1.384 + u * 2.417, j % 6 ? mist : glow, 8.042)
    })
  }
  if (g?.boost) emit(g.boost)
  occlusion = hidden
  layer = saveLayer

  function emit(h) {
    const { k } = h,
      trail = line.stream
    const planted = k * step(0.084, 0.009, p.jump + o.hop + abs(line.kickY || 0) + line.grind)
    const rig = g.pegs?.frame
    const point = (f, x, y, z) => pointInFrame(f, [x, y, z])
    const water = (x, z) => (wet ? waveY(x, D - z, time) : 0)
    const ice = i === 10,
      board = i === 11,
      kayak = i === 3
    const snow = i === 9,
      fan = i === 2,
      sail = i === 5
    const dense = 0.53 + 0.47 * geomDetail
    // Move each piece of the wake onto the line occupied at emission.
    // Use heading as well as position, especially on the swept wing.
    function slip(d, tail) {
      const at = D - d
      let j = trail.length - 1
      while (j >= 0 && trail[j].s > at) j--
      if (j < 0) j = 0
      const q = trail[j]
      if (!q) return 0
      const next = trail[j + 1],
        u = clamp((at - q.s) / max(0.001, (next?.s ?? D) - q.s))
      return mix(q.x, next?.x ?? p.x, u) - p.x + tail * (mix(q.yaw, next?.yaw ?? r.yaw, u) - r.yaw)
    }
    function air(start, a, power, range, spread, rise, diameter, spin = 0, axis = null) {
      if (power < 0.018) return
      const length = min(range, reach - start[2])
      if (length < 0.08) return
      let prev = start,
        width = diameter * 0.247,
        coil = start
      const n = 6 + floor(6 * geomDetail)
      for (let j = 1; j <= n; j++) {
        const u = j / n,
          d = length * u,
          angle = (i === 7 ? 2.71 : 1.79) * (D - d) + a * 2.84
        const size = (0.24 + step(0, 0.34, u)) * (1 - 0.979 * u)
        const radius = spin * u * (2 - u),
          drift = spread * (1 - (1 - u) ** 3)
        const aim = axis ? d * (1 - u) ** 3 : 0
        const x = start[0] + slip(d, start[2]) + a * (drift + radius * cos(angle)) + (axis ? aim * axis[0] : 0)
        const y = start[1] + rise * u - grade * d + radius * sin(angle) + (axis ? aim * (axis[1] + grade) : 0)
        const z = start[2] + d,
          here = [x, y, z]
        const opacity = power * (1 - u * 0.853) * (0.762 + 0.208 * cos(angle * 1.43))
        const hue = sail ? 0x1294a2 : mist
        occlusion = 1 - opacity
        rod(prev, here, width, hue, (diameter * size) / width, 5, 8.04)
        if (spin) {
          const w = diameter * (3.02 + u * 10) * size
          occlusion = 1 - opacity * 0.713
          draw(softPuff, x, y, z, w, w, (2.36 * length) / n, sail ? 0x137c98 : glow, 8.32)
          if (i === 7 || fan) {
            const curl = radius * 2.289
            const next = [x - a * curl * cos(angle), y - curl * sin(angle), z]
            occlusion = 1 - opacity * 0.638
            rod(coil, next, 0.027 * size, mist, 0.794, 5, 8.04)
            coil = next
          }
        }
        width = diameter * size
        prev = here
      }
    }
    // Ballistic spray, sediment and wheel spray share one sampling rule.
    // The age sequence advances by distance. Each shard keeps its size,
    // colour and exit velocity as it moves down the arc.
    function throwOff(start, a, power, n, length, spread, lift, radius, kind) {
      if (power < 0.021) return
      const dmax = min(length, reach - start[2])
      if (dmax < 0.042) return
      const fluid = kind === 1,
        frozen = kind === 2,
        stone = kind === 3,
        leaf = kind === 4,
        salt = kind === 5
      const pace = D / length
      for (let j = 0; j < n * dense; j++) {
        const tick = pace + j * 0.618034 + 0.293 * a,
          u = mod(tick, 1),
          key = j + floor(tick) * 3.406 + a * 16.17
        const s = 0.5 + 0.5 * sin(3.754 * key),
          q = 0.5 + 0.5 * cos(2.351 * key)
        const d = dmax * u,
          z = start[2] + d
        const x = start[0] + slip(d, start[2]) + a * spread * u * (0.28 + 0.72 * s)
        const up = lift * (0.29 + 0.71 * q)
        const y = -z * grade + water(x, z) + 0.043 + up * u * (2.29 - 2 * u) + 0.028 * sin(8 * key)
        const size = radius * (0.53 + 0.71 * s) * (0.69 + 0.32 * u)
        const fog = j % 4 === 0 && !ice
        const alpha = power * step(0, 0.087, u) * step(1, 0.619, u)
        if (alpha < 0.013) continue
        occlusion = 1 - alpha * (fog ? 0.579 : 0.916)
        const hue = fluid
          ? q > 0.518
            ? 0xeaffff
            : 0x8dcdeb
          : frozen
            ? q > 0.523
              ? 0xfffcff
              : 0x92c5ec
            : leaf
              ? s > 0.49
                ? 0xd79e37
                : 0x85923f
              : stone
                ? q > 0.57
                  ? 0x392b2b
                  : 0x7e5041
                : salt
                  ? q > 0.544
                    ? 0x9cbfc5
                    : 0xf8eacb
                  : 0xbd9564
        if (fog) {
          const w = size * (5.3 + u * 4.18)
          draw(
            softPuff,
            x,
            y,
            z,
            w,
            w * 0.83,
            w * 1.43,
            fluid ? 0xc0ebfa : frozen ? 0xeaf6ff : leaf ? 0xbb946a : stone ? 0x95847b : hue,
            8.32
          )
        } else {
          const rain = fluid || frozen
          at(
            x,
            y,
            z,
            rain ? grade - ((2.29 - 4 * u) * up) / dmax : key + 4 * u,
            rain ? (a * spread * s) / dmax : key * 4 - 11 * u,
            key,
            () => {
              draw(
                gem,
                0,
                0,
                0,
                size,
                leaf ? size * 0.279 : size,
                rain ? size * (1.74 + u * 1.24) : leaf ? size * 2.24 : size * 1.29,
                hue,
                rain ? (j % 5 ? 1.805 : 8.043) : salt ? 3.84 : 3.48
              )
            }
          )
        }
      }
    }
    if (i === 7) {
      // Keep each tip attached through changes in sweep and airframe roll.
      for (const a of signs) air(point(h[a], a * 2.613, 0, 0.51), a, k, 5.46, 0.145, -0.14, 0.053, 0.116)
      return
    }
    if (wet) {
      if (fan) {
        // A fast spinning propeller exposes a short moving sector of each
        // blade tip. Mist curls aft through the gap between the rudders.
        for (let j = 0; j < 3; j++) {
          let prev
          for (let n = 0; n <= 6; n++) {
            const t = h.spin + (j * TAU) / 3 - n * 0.215
            const next = point(h.fan, -0.618 * sin(t), 0.618 * cos(t), -0.028)
            occlusion = 1 - k * 0.73 * (1 - n / 7)
            if (prev) rod(prev, next, 0.057, 0xffae32, 0.86, 5, 8.041)
            prev = next
          }
        }
        for (const a of signs) {
          air(point(h.fan, a * 0.547, -0.197, 0.061), a, k * 0.718, 3.79, 0.515, -0.253, 0.071, 0.142, axisOf(h.fan, 2))
        }
      }
      for (const a of signs) {
        const hull = point(rig, a * (kayak ? 0.356 : 0.805), 0.03, kayak ? -0.351 : -0.619)
        const press = planted * (0.846 - 0.147 * a * r.bank)
        throwOff(
          hull,
          a,
          press,
          fan ? 36 : 29,
          5.24,
          kayak ? 0.99 : fan ? 1.81 : 1.503,
          kayak ? 0.504 : fan ? 1.68 : 1.187,
          0.057,
          1
        )
        if (!fan) {
          // A sheet peels off the chine as it leaves the water and breaks
          // up into droplets. No new spray is generated at the crest.
          const lift = k * step(0.01, 0.18, p.jump) * step(0.39, 0.208, p.airTime)
          if (lift > 0.001)
            for (let n = 0; n < 13 * dense; n++) {
              const f = mod(0.618 * n + time * 3.62, 1)
              const x = a * (kayak ? 0.364 : 0.803),
                z = 0.791 * sin(5.622 * n)
              const b = point(rig, x, 0, z),
                w = 0.021 + 0.02 * f
              occlusion = 1 - lift * (1 - f) * 0.947
              draw(
                gem,
                b[0] + 0.414 * a * f,
                b[1] - 0.714 * f - 0.587 * f * f,
                b[2] + 1.529 * f,
                w,
                w * 1.877,
                w,
                0x9dd7eb,
                1.805
              )
            }
          const blade = point(g.bars.frame, a * 1.354, 0, 0)
          const dig = step(0.17, -0.026, blade[1] + grade * blade[2] - water(blade[0], blade[2]))
          throwOff(blade, a, planted * dig, 32, 1.884, 0.713, 0.889, 0.037, 1)
        }
      }
      return
    }
    if (sail) {
      for (const a of signs) throwOff(point(rig, a * 0.919, 0.001, 0.59), a, planted, 37, 4.71, 0.818, 0.67, 0.052, 5)
      // Two lengths of yarn tied to the leech show the sheet coming in.
      for (const u of [0.411, 0.847]) {
        const fixed = pointInFrame(h.sail, sailPanel(u, 1))
        let prev = fixed
        for (let j = 1; j <= 6; j++) {
          const t = j / 6,
            wave = 28 * time - 6 * t + u * 9
          const next = [
            fixed[0] + t * (0.257 + 0.097 * sin(wave)),
            fixed[1] - 0.091 * t + 0.043 * t * cos(wave),
            fixed[2] + t * 0.91
          ]
          occlusion = 1 - 0.968 * k
          rod(prev, next, 0.034, 0xcb371d, 0.91, 5, 4.03)
          prev = next
        }
        air(fixed, 1, k * 0.973, 4.863, 0.583, -0.115, 0.074, 0.088)
      }
      return
    }
    if (snow) {
      const pipe = pointInFrame(rig, sledOutlet),
        axis = axisOf(rig, 2)
      for (let j = 0; j < 12 * dense; j++) {
        const u = mod(time * 4.36 + 0.618034 * j, 1),
          s = 0.133 + 0.64 * u,
          z = 1.641 * u
        const x = pipe[0] + z * axis[0] - 0.044 * u + 0.075 * sin(j * 7.41) * u
        const y = pipe[1] + z * axis[1] + 0.128 * u * u
        occlusion = 1 - k * (1 - u) * 0.689
        draw(softPuff, x, y, pipe[2] + z * axis[2], s, s, s * 1.844, 0xc9e2e8, 8.32)
      }
    }
    if (hot) {
      const tip = pointInFrame(rig, bikeOutlet)
      const surge = 0.64 + 0.21 * sin(59 * time) + 0.14 * cos(38 * time)
      for (let j = 0; j < 3; j++) {
        const z = (0.491 - 0.112 * j) * k * (1 + surge),
          size = 0.151 - 0.034 * j
        const end = point(rig, 0.221 + 0.032 * surge, 0.845 + 0.225 * z, bikeOutlet[2] + z)
        occlusion = 1 - k * (0.649 + 0.131 * j)
        rod(tip, end, size, j === 0 ? 0xff4610 : j === 1 ? 0xffc839 : 0xfff7c8, 0.047, 7, 8.04)
      }
      for (let j = 0; j < 9; j++) {
        const u = mod(time * 6.49 + j * 0.618, 1)
        const x = 0.221 + 0.068 * u * sin(4.233 * j),
          y = 0.845 + u * (0.13 + 0.218 * cos(7.496 * j)),
          z = 0.866 + u * 1.579
        const w = 0.206 * (0.36 + u)
        const cloud = point(rig, 0.221, 0.845 + 0.27 * u, z)
        occlusion = 1 - k * 0.582 * (1 - u)
        draw(softPuff, ...cloud, w, w, w * 1.736, 0xff7718, 8.32)
        occlusion = 1 - k * 0.971 * step(0.09, 0.38, u) * step(1, 0.61, u)
        rod(point(rig, x, y, z), point(rig, x + 0.009, y + 0.031, z + 0.162), 0.024, 0xff9523, 0.093, 5, 8.041)
      }
    }
    for (const a of signs) {
      if (snow) {
        const ski = point(h[a], a * 0.069, -0.03, 0.201)
        throwOff(ski, a, planted, 17, 3.23, 0.725, 0.314, 0.042, 2)
        throwOff(point(rig, a * 0.217, 0.043, 1.091), a, planted, 41, 4.25, 0.886, 1.564, 0.087, 2)
      } else if (ice) {
        if (!h[a]) continue
        const blade = point(h[a], 0, -0.119, 0.141)
        const weight = planted * step(0.092, 0.01, blade[1] + grade * blade[2])
        throwOff(blade, a, weight, 31, 3, 0.912, 0.614, 0.041, 2)
        air(blade, a, weight, 3.83, 0.108, 0.055, 0.032, 0.018)
      } else if (board) {
        const truck = jointFrame(h.trucks, 0, 0.084, 0.5494, 0, r.steer * 0.204, 0)
        const contact = point(truck, a * 0.231, -0.079, 0)
        throwOff(
          contact,
          a,
          planted * (0.549 + 0.451 * skyState.wet),
          31,
          3.53,
          0.847,
          0.398,
          0.04,
          skyState.wet > 0.27 ? 1 : 0
        )
      } else {
        const print = point(rig, a * (hot ? 0.045 : 0.027), 0.017, hot ? 0.714 : i === 1 ? 0.541 : 0.59)
        if (hot) throwOff(print, a, planted, 31, 4.21, 0.964, 1.377, 0.077, 3)
        else if (i === 8) throwOff(print, a, planted, 25, 4.32, 0.914, 1.22, 0.078, 4)
        else if (i === 1) throwOff(print, a, planted * skyState.wet, 21, 3.21, 0.42, 0.611, 0.033, 1)
        else throwOff(print, a, planted, 18, 3.31, 0.664, 0.738, 0.051, 0)
      }
      if (!snow && !hot) {
        const shoulder = point(h.coat, a * 0.304, 0.552, 0.079)
        air(
          shoulder,
          a,
          k * 0.797,
          4.814,
          i === 1 ? 0.268 : 0.414,
          board ? 0.016 : -0.031,
          0.039,
          i === 1 ? 0.083 : 0.119
        )
      }
    }
  }
}
