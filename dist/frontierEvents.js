'use strict'
import {
  TAU,
  abs,
  at,
  atan2,
  ball,
  beam,
  box,
  clamp,
  cloudCell,
  cos,
  cyl,
  draw,
  fade,
  floor,
  gem,
  lathe,
  max,
  mix,
  pal,
  prism,
  quality,
  rod,
  round,
  sin,
  step
} from './render.js'
import { crag, pebble, softPuff } from './models.js'
import { alpineRescue, cetacean, propPlane } from './worldModels.js'
import { boulder, cream, height, ice, ink, mod, orange, plumb, signs, skyState, speedAt, timeAt } from './route.js'
import { stacks } from './shoreline.js'
import { waveY } from './dynamics.js'
import { linen } from './strand.js'
import { alloy, graphite } from './crossings.js'
import { louvres, riverReeds } from './frontierScenes.js'
// Optional routes rejoin before the three gates. Line a physical incident
// up with those gates without adding any new lane contacts. Sample the same
// gate clock on a boost, a pause, or a rewind.
export const frontierEvent = (() => {
  // The mountain ridge on the way north drops the sun below the horizon
  // well before the skating gates. Keep the solar azimuth on the tour clock.
  function elevation(sec, sun) {
    const { u, len, index: i } = sec
    const north = i === 10 ? step(0.028, 0.642, u / len) : i === 8 ? step(0.58, 0, u / len) : 0
    return mix(sun, -0.71 + 0.18 * sun, north)
  }
  function snow(sec, front) {
    if (sec.index !== 9) return
    const storm = line?.forks.get(sec.start)?.fx || 0
    if (!storm) return
    const cover = storm * 0.964
    front.cover = max(front.cover, cover)
    front.ahead = max(front.ahead, cover)
    front.behind = max(front.behind, cover)
    front.snowfall = max(front.snowfall, storm * 0.931)
    front.wind += 6.43 * storm
  }
  function light(sec, strength) {
    const i = sec.index,
      day = skyState.day
    // Mist picks up the colour of its source, from ochre salt to river spray.
    if (i === 2 || i === 4) {
      pal.haze = fade(pal.haze, fade(0x344962, 0x99b1ba, day), 0.51 * strength)
      skyState.airData[1] += (i === 4 ? 0.49 : 0.31) * strength
    } else if (i === 5) pal.haze = fade(pal.haze, fade(0x755548, 0xd39253, day), 0.67 * strength)
    else if (i === 6) pal.haze = fade(pal.haze, fade(0x634744, 0xb5826d, day), 0.59 * strength)
    else if (i === 8) pal.haze = fade(pal.haze, fade(0x4c5055, 0xb6a28a, day), 0.41 * strength)
    else if (i === 9) {
      pal.haze = fade(pal.haze, fade(0x617a91, 0xe2f0ff, day), 0.71 * strength)
      skyState.region[1] += 0.719 * strength
    } else if (i === 0) {
      skyState.lamps = [0.996 * strength, 20, 4.965]
    } else if (i === 10) {
      // A cool fill on the skater and the facing snow under the auroral band.
      const w = strength * (1 - day) * skyState.deck[2]
      skyState.hemi[1] += 0.117 * w
      skyState.hemi[2] += 0.034 * w
      pal.haze = fade(pal.haze, 0x518082, 0.329 * w)
    }
  }

  // Volume bounds stay just above the highest corner of the local grade.
  // Burying a box face in the surface clips every ray through that face.
  function gusts(i, strength) {
    const dust = i === 5,
      ash = i === 6
    const cloud = ash ? 1.25 : dust ? 1.27 : 1.3
    const start = floor((D - 16) / 21) * 21
    layer = 0
    for (let s = start; s < D + 99; s += 21) {
      const depth = s - D,
        visibility = strength * step(-13, 6, depth) * step(97, 67, depth)
      if (!visibility) continue
      const y = height(s) - trackY,
        grade = abs(height(s + 15) - height(s - 15)) * 0.5
      for (const a of signs) {
        const t = s * 0.631 + a * 4.72
        const w = dust ? 22.8 : ash ? 14.7 : 12.3
        const h = (dust ? 11.3 : ash ? 8.4 : 4.9) + 1.24 * sin(t)
        const x = w * 0.5 + (dust ? 4.57 : 4.31) + 1.17 * sin(t * 3 + 0.61 * time)
        occlusion = 1 - visibility * (dust ? 0.84 : ash ? 0.63 : 0.56) * (0.87 + 0.126 * cos(t * 5.1))
        draw(cloudCell, a * x, y + grade + h * 0.49, -depth, w, h, 31, mod(s * 837043 + a * 53437, 0xffffff), cloud)
      }
    }
  }

  const windLeaf = prism([
    [-0.61, 0.012],
    [-0.217, -0.207],
    [0.18, -0.227],
    [0.512, -0.051],
    [0.611, 0.238],
    [0.111, 0.163]
  ])
  // Let fragments ride the wind from fixed stations. Keep near flakes on
  // the shoulders, below the line of sight or high over the next gate.
  function windborne(i, strength) {
    const salt = i === 5,
      ash = i === 6,
      leaves = i === 2
    const start = floor((D - 6) / 3),
      lim = quality ? 23 : 16
    layer = 2
    for (let k = start; k < start + lim; k++) {
      const s = k * 3,
        d = s - D
      const visibility = strength * step(-6, 6, d) * step(3 * (lim - 3), 3 * (lim - 8), d)
      if (visibility === 0) continue
      const ground = height(s) - trackY
      for (let j = 0; j < (leaves ? 2 : 4); j++) {
        const a = j % 2 ? 1 : -1,
          u = mod(0.6161 * k + 0.4117 * j, 1),
          v = mod(0.3711 * k + 0.1793 * j, 1)
        const phase = k * 0.513 + j * 6.112,
          angle = time * 4.73 + phase
        const t = mod(time * (ash ? 0.341 : leaves ? 0.664 : salt ? 0.971 : 1.191) + v, 1),
          gust = (t - 0.5) * 4
        const x = (3.537 + 3.214 * u) * a + (leaves ? -gust : gust)
        const y = ash
          ? 6.29 * (1 - t)
          : leaves
            ? 3.7 - 2.95 * t + 0.497 * sin(angle)
            : 0.213 + 0.797 * v + 0.12 * sin(angle * 2)
        const z = -d + 1.94 * v + t * (ash ? 1.23 : 2.79)
        const w = (0.43 + 0.57 * u) * (leaves ? 0.26 : ash ? 0.139 : 0.088)
        const c = leaves
          ? v > 0.41
            ? 0x8d9638
            : 0xbb8821
          : ash
            ? v > 0.796
              ? 0xff8a31
              : 0x99918a
            : salt
              ? 0xdba766
              : 0xe3f7ff
        occlusion = 1 - visibility * step(0, 0.217, t) * step(1, 0.813, t) * (salt ? 0.699 : 0.972)
        if (ash || leaves)
          at(x, y + ground, z, angle * 1.51, phase + t * 5.1, angle, () => {
            draw(leaves ? windLeaf : gem, 0, 0, 0, w, w, 0.113 * w, c, leaves ? 3.51 : v > 0.796 ? 3.93 : 3.45)
          })
        else draw(gem, x, y + ground, z, w * 4.11, w * 0.61, w, c, 1.805)
      }
    }
  }

  // Discharge comes out of the actual spillway mouths. Increase throw and
  // let the plume break up downstream, leaving the three buoy lines clear.
  function sluice(s, a, near, strength) {
    const prev = occlusion,
      pass = layer
    const flow = strength * (0.783 + 0.217 * sin(3.24 * time - 0.131 * s))
    if (!flow) return
    const foam = 0xdff6ff,
      x0 = 5.225 - 0.47 * flow
    layer = 2
    for (let j = 0; j < 6; j++) {
      const t = mod(time * 0.572 + s * 0.431 + j * 0.1647, 1),
        up = t * (1 - t)
      const x = x0 - 1.12 * t + 0.33 * sin(s + j),
        z = -3.96 + 3.914 * t + 1.831 * t * t
      const y = waveY(a * x, s - z, time)
      const r = flow * up
      occlusion = 1 - (1 - prev) * flow * (0.37 + up)
      draw(softPuff, x, y + 0.479 * up, z, 12.641 * r, 5.611 * r, 15.91 * r, foam, 8.35)
      if (j % 2) draw(softPuff, x - 0.116, y + 0.951 * up, z, 9.58 * r, 9.19 * r, 13.7 * r, 0xc4deed, 8.31)
    }
    if (near)
      for (let j = 0; j < 21; j++) {
        const t = mod(time * (1.414 + 0.317 * sin(j)) + 0.319 * j + 0.741 * s, 1),
          v = mod(j * 0.381 + 0.217 * s, 1)
        const r = flow * (0.063 + 0.069 * v)
        const x = x0 - (1.039 + 0.714 * v) * t,
          z = -2.741 + 1.091 * cos(j * 2.817) + t * (2.107 + 0.87 * v)
        const y = 0.018 + flow * t * (1 - t) * (2.581 + 3.481 * v)
        occlusion = 1 - near * (1 - prev) * flow * step(1, 0.846, t)
        draw(gem, x, y, z, r, r * (1 + 2.77 * abs(0.5 - t)), r * 1.38, foam, 1.805)
      }
    layer = pass
    occlusion = prev
  }

  // The flukes sweep parallel to the quay. The splash at the head and the
  // wash at the tail originate separately, both at the local water level.
  function breach(mark, t) {
    const u = t + 0.416
    if (u < -1.51 || D > mark.s + 32) return
    const s = mark.s + 18 - 1.043 * u,
      x = 9.574 - 1.443 * u
    const y = height(s) - trackY + 2.79 - 5.178 * u * u
    const bank = mix(-0.883, 0.934, step(-1.03, 1.114, u))
    at(x, y, D - s, 0, 0.276, 0, () => {
      at(0, 0, 0, -0.441 - 0.411 * u, 0, bank, () => cetacean(u * 3.19), 0.826)
    })
    layer = 2
    for (const a of signs) {
      const age = u + (a < 0 ? 1.128 : -0.286)
      if (age < 0 || age > 1.74) continue
      const station = mark.s + (a < 0 ? 19.512 : 15.61)
      const dx = a < 0 ? 10.844 : 7.037,
        sea = height(station) - trackY
      const pulse = step(0, 0.29, age) * step(1.74, 0.51, age)
      for (let j = 0; j < 13; j++) {
        const angle = (TAU * j) / 13,
          r = 1.41 + 1.332 * age + 0.141 * sin(2.21 * j + age * 5)
        const xx = dx + r * cos(angle),
          zz = r * 1.46 * sin(angle)
        const yy = sea + waveY(xx, station - zz, time)
        occlusion = 1 - 0.787 * pulse
        draw(softPuff, xx, yy + 0.073, D - station + zz, 1.41, 0.374 + 0.23 * pulse, 1.83, 0xdeffff, 8.35)
        if (!(j % 2)) draw(softPuff, xx, yy + 0.267, D - station + zz, 1.354, 1.712 * pulse, 1.846, 0xa9ccdb, 8.31)
      }
      for (let j = 0; j < 55; j++) {
        const angle = j * 2.431,
          v = mod(j * 0.457, 1),
          l = age - 0.312 * v
        if (l < 0) continue
        const r = 1.511 + l * (1.424 + 0.714 * v)
        const xx = dx + r * cos(angle),
          zz = 1.83 * r * sin(angle)
        const h = l * (4.196 + v * 3.411 - 5.95 * l)
        if (h < 0) continue
        occlusion = 1 - 0.921 * pulse
        const w = 0.063 + 0.089 * v
        draw(gem, xx, sea + h, D - station + zz, w, w * (1 + abs(2.48 - 5.012 * l)), w, ice, 1.805)
      }
    }
  }

  // The lead plane pulls up while the two wingmen peel away. Smoke is
  // sampled along the same world trajectory as the aircraft's tail.
  function flight(mark, a, t) {
    const turn = step(-0.716, 1.08, t),
      fan = turn * turn
    const s = mark.s + 32.73 - 33.31 * t + (a ? 14.72 : 0)
    const x = 2.943 - 1.71 * t + a * (5.632 + 12.443 * fan)
    const y = height(s) - trackY + 6.544 + (a ? 3.54 : 9.81) * fan + (a ? 0 : 1.719)
    return [x, y, D - s]
  }
  const vapourTube = lathe(
    [
      [-0.5, 0.5],
      [0.5, 0.5]
    ],
    8,
    false,
    true
  )
  function airshow(mark, t) {
    if (t < -2.23 || t > 2.73) return
    for (let a = -1; a <= 1; a++) {
      const red = a < 0,
        blue = a > 0
      const paint = red ? 0xd83616 : blue ? 0x20638e : 0xea9b28
      const smoke = red ? 0xf36b47 : blue ? 0x6bbbed : linen
      const p = flight(mark, a, t),
        q = flight(mark, a, t + 0.012)
      const fade = step(-154, -104, p[2])
      if (!fade) continue
      if (p[2] < 10) {
        const yaw = atan2(q[0] - p[0], q[2] - p[2])
        const tilt = atan2(p[1] - q[1], Math.hypot(q[0] - p[0], q[2] - p[2]))
        const roll = -a * (0.133 + 0.716 * step(-0.743, 0.527, t))
        occlusion = 1 - fade
        layer = 1
        at(
          ...p,
          0,
          yaw,
          0,
          () =>
            at(0, 0, 0, tilt, 0, 0, () => {
              at(0, 0, 0, 0, 0, roll, () => propPlane(paint))
            }),
          1.542
        )
      }
      layer = 2
      const count = quality ? 19 : 13
      let last = flight(mark, a, t - 0.061)
      for (let j = 1; j <= count; j++) {
        const u = j / count,
          next = flight(mark, a, t - 0.061 - u * 1.529)
        if (next[2] < -156) break
        if (next[2] < 8) {
          const alpha = step(1, 0.34, u) * step(-156, -106, next[2])
          const width = 0.421 + 2.41 * u,
            taper = 1 + 2.41 / (width * count)
          occlusion = 1 - 0.477 * alpha
          beam(last, next, width * 0.697, smoke, vapourTube, width * 0.697, 1.86, taper)
          occlusion = 1 - 0.819 * alpha
          beam(last, next, width * 1.271, smoke, vapourTube, width * 1.271, 8.31, taper)
        }
        last = next
      }
    }
  }

  function litter() {
    const frame = 0xededce
    round(0, 0.014, 0, 0.768, 0.177, 1.864, 0.18, orange, 1.839)
    round(0, 0.167, 0, 0.632, 0.301, 1.654, 0.135, 0x2d4956, 4.02)
    for (const a of signs) {
      rod([a * 0.349, 0.273, -0.88], [a * 0.349, 0.273, 0.883], 0.067, frame, 1, 7, 6.52)
      rod([-0.35, 0.273, 0.881 * a], [0.35, 0.273, 0.881 * a], 0.067, frame, 1, 7, 6.52)
      for (const b of signs) {
        rod([a * 0.349, 0.269, b * 0.711], [a * 0.349, 0.074, b * 0.711], 0.061, frame)
        rod([a * 0.349, 0.289, b * 0.711], [0, 1.146, 0], 0.042, 0xfab438)
      }
      box(0, 0.337, 0.466 * a, 0.627, 0.06, 0.159, orange, 1.87)
    }
  }
  function liftStation(mark, t) {
    return mark.s + 44.43 + 1.372 * t
  }
  function airlift(mark, t) {
    const lift = step(-1.227, 0.481, t)
    const s = liftStation(mark, t),
      z = D - s
    if (z < -169 || z > 14) return
    const y = height(s) - trackY + 5.951 + 1.352 * lift + 0.126 * sin(time * 5.84)
    const bank = 0.067 * sin(time * 3.12),
      lean = 0.04 * cos(time * 5.71)
    occlusion = step(112, 169, -z)
    layer = 1
    at(
      7.462,
      y,
      z,
      0,
      0.423,
      0,
      () =>
        at(0, 0, 0, lean, 0, bank, () => {
          const old = animalPass
          animalPass = 16
          alpineRescue(0xffa72d, 0xede7bc, true)
          animalPass = old
          rod([-0.703, 0.484, -0.406], [-1.317, 0.484, -0.406], 0.143, graphite)
          rod([-0.751, 0.096, -0.406], [-1.317, 0.49, -0.406], 0.096, alloy)
          rod([-1.329, 0.489, -0.594], [-1.329, 0.489, -0.19], 0.292, orange, 1, 9, 6.18)
          // Keep the cable plumb as the fuselage pitches over the winch.
          const length = 10.427 - 6.868 * lift,
            sway = 0.214 * sin(time * 2.971)
          at(-1.329, 0.47, -0.406, -lean, 0, 0, () =>
            at(0, 0, 0, 0, 0, -bank, () => {
              rod([0, 0, 0], [sway, -length, 0.206], 0.047, alloy, 1, 6, 6.52)
              ball(sway, -length, 0.206, 0.193, 0.266, 0.177, orange, 4.02)
              at(sway, -length - 1.134, 0.206, 0, 0.211 * sin(time * 1.75), 0, litter)
            })
          )
          // The flood at the winch illuminates the recovery sling. Both
          // beams move with the aircraft, well clear of the flight lanes.
          ball(-1.323, 0.298, -0.412, 0.217, 0.168, 0.225, linen, 3.94)
          layer = 2
          const alpha = 1 - occlusion
          occlusion = 1 - 0.41 * alpha
          rod([-1.331, 0.304, -0.416], [-1.331, -length - 0.832, -0.412], 0.213, 0xffdfab, 7.33, 9, 8.31)
          occlusion = 1 - 0.518 * alpha
          rod([0, -0.664, 1.884], [0, -6.917, 4.477], 0.264, 0xffedd2, 8.51, 9, 8.31)
        }),
      0.748
    )
  }

  // Keep both the fall and its runout in the cutting behind the catch
  // fence. Slabs start seated in the wall and tumble end over end.
  function rockStation(mark) {
    return floor((mark.s + 17) / 10) * 10 + 5
  }
  function rockFace(s, sec, a, v, near) {
    const marks = line.forks.get(sec.start)?.event
    if (!marks) return false
    for (let n = 0; n < marks.length; n++) {
      if (a !== (n % 2 ? -1 : 1)) continue
      const center = rockStation(marks[n])
      const tile = (s - center) / 10
      if (abs(tile) > 2) continue
      const phase = 0.077 * s + 1.41 * a
      const edge = abs(tile) === 2,
        crest = (edge ? 4.71 : 10.217) + 1.736 * sin(phase)
      draw(stacks[v % 5].stack[0], 15.776, -2.684, 0.146, 13.416, crest + 3.161, 14.977, 0x706454, 2.676)
      draw(softPuff, 12.976, -0.414, 0, 10.614, 4.991, 14.651, 0x656140, 3.45)
      for (let j = -1; j <= 1; j++) {
        const h = crest * (0.59 + 0.246 * sin(phase + 4 * j))
        at(10.139, 1.717, j * 3.211, 0.052 * sin(phase), 0.13 * sin(j), -0.238, () => {
          boulder(0, 0, 0, 3.251, h + 4.119, 5.863, j ? 0x776954 : 0x837260)
        })
      }
      if (edge) {
        draw(riverReeds, 6.825, 0.029, 0, 2.23, 1.139, 6.444, 0x777840, 3.51)
        boulder(7.356, -0.253, -0.766, 2.374, 2.357, 5.841, 0x675d4e)
      } else {
        for (const j of signs) {
          const z = j * 2.49
          box(5.586, 0.583, z, 0.193, 1.791, 0.153, graphite, 6.29)
          box(5.461, 1.237, z, 0.072, 0.284, 0.154, orange, 1.86)
          box(5.461, 1.014, z, 0.073, 0.109, 0.155, cream, 1.86)
          rod([5.601, 1.367, z], [6.468, -0.067, z], 0.111, alloy, 1, 7, 6.29)
        }
        if (tile) box(5.586, 0.583, -4.99 * tile, 0.193, 1.791, 0.153, graphite, 6.29)
        for (let j = 0; j < 4; j++)
          rod([5.664, 0.294 + j * 0.321, -5], [5.664, 0.294 + j * 0.321, 5], 0.067, alloy, 1, 6, 6.29)
        const t = timeAt(D) - timeAt(s)
        for (let j = -1; j <= 1; j++) slab(t, j, phase, near)
      }
      return true
    }
    return false
  }
  function slab(t, j, phase, near) {
    const q = phase + 2.671 * j
    const size = 1.214 + 0.651 * cos(q)
    const fall = 1.183 + 0.152 * sin(q * 1.77),
      age = t + 0.183 + 0.244 * cos(q * 2.196)
    const u = clamp(1 + age / fall),
      bounce = clamp(age / 0.623)
    const x = 10.557 - 3.586 * u + 0.448 * bounce
    const y = 0.429 * size + 4.91 * fall * fall * (1 - u * u) + 2.561 * bounce * (1 - bounce)
    const z = j * 3.106 + 0.413 * sin(q) - 0.891 * u
    const turn = 0.25 * q + 4.891 * u + 1.763 * bounce
    at(x, y, z, turn, 0.571 * q, turn * 0.441, () => {
      draw(crag[0], 0, 0, 0, size, 0.926 * size, 1.147 * size, cos(q) > 0 ? 0x8c6447 : 0x54483c, 3.45)
    })
    if (u > 0.131 && age < 0.24) {
      const loosened = clamp((u - 0.131) * 1.79) * step(0.24, 0, age)
      for (let k = 1; k <= 4; k++) {
        const d = 0.273 * loosened * (0.76 + 0.41 * sin(q + k))
        draw(
          pebble,
          x + 0.621 * cos(q + k),
          y + 0.611 + 0.59 * k,
          z + 0.719 * sin(1.94 * k),
          d,
          d * 1.314,
          d * 0.891,
          0x76553e,
          3.45
        )
      }
    }
    if (age <= 0 || age > 1) return
    const prev = occlusion,
      pass = layer
    const power = (1 - prev) * step(0, 0.094, age) * step(1, 0.311, age)
    layer = 2
    occlusion = 1 - 0.746 * power
    const cloud = size * (1.15 + 2.692 * age)
    draw(softPuff, x - 0.677, 0.211 + age * 1.822, z, cloud * 1.452, cloud, cloud * 1.722, 0xbd966b, 8.31)
    if (near)
      for (let k = 0; k < 6; k++) {
        const a = k * 2.399 + q,
          r = 0.106 + 0.157 * abs(sin(a))
        const h = age * (3.11 + 0.976 * cos(a) - 5.42 * age)
        if (h <= 0) continue
        occlusion = 1 - power * near
        draw(
          gem,
          x - 1.39 * age * (1 + 0.531 * sin(a)),
          h,
          z + 2.76 * age * cos(a),
          r,
          r * 0.714,
          r * 0.896,
          0xa88763,
          3.45
        )
      }
    layer = pass
    occlusion = prev
  }

  // The work lights are bolted into the clear margin between the painted
  // shoulder and the container locks, at the stations that light the road.
  function yard(s, sec) {
    if (s % 20 !== 5 || sec.end < 55) return
    const f = line.forks.get(sec.start),
      start = f?.event[0]?.s
    if (!start || s < start - 2.27 * speedAt(start) || s > f.event.at(-1).s + 1.31 * speedAt(s)) return
    const pulse = sin(time * 2.641 - 0.128 * s),
      strength = clamp((f.fx || 0) * 1.286 - 0.219 * (0.5 + 0.5 * pulse))
    const prev = occlusion,
      pass = layer
    box(4.989, 0.169, 0, 0.441, 0.358, 0.674, 0xa29786, 6.06)
    cyl(4.986, 2.671, 0, 0.157, 4.992, graphite, 0.764, 8, 6.29)
    cyl(4.986, 0.613, 0, 0.201, 0.539, orange, 1, 8, 6.19)
    for (const j of signs) rod([4.986, 4.391, 0], [4.743, 4.985, 0.458 * j], 0.086, alloy, 1, 7, 6.52)
    at(4.712, 4.965, 0, 0.207 * pulse, 0, -0.463, () => {
      box(0, 0, 0, 0.528, 0.259, 1.317, graphite, 6.29)
      const c = fade(0x27303a, 0xffd486, strength)
      for (let j = -1; j <= 1; j++) box(0, -0.159, 0.412 * j, 0.43, 0.087, 0.358, c, 3.94)
      if (strength > 0) {
        layer = 2
        occlusion = 1 - (1 - prev) * strength * 0.206
        rod([0, -0.214, 0], [0, -6.412, 0], 0.539, 0xffdda7, 6.897, 9, 8.31)
        occlusion = prev
        layer = pass
      }
    })
  }

  // One service bay loses power just before the first gate. The ceramic
  // cutout drops clear of the line and the arc extinguishes with it.
  function switchStation(mark) {
    return floor((mark.s - 1.18 * speedAt(mark.s)) / 10) * 10 + 5
  }
  function switchgear(s, sec) {
    const mark = line.forks.get(sec.start)?.event[0]
    if (!mark || s !== switchStation(mark)) return false
    const age = timeAt(D) - timeAt(s) + 0.416
    const x = 6.753,
      h = 4.468
    plumb(() => {
      box(9.058, 1.327, 0, 3.339, 4.19, 7.87, 0x435468, 6.18)
      box(9.066, 3.553, 0, 3.654, 0.321, 8.177, alloy, 6.29)
      for (const a of signs) {
        const z = a * 2.29
        box(x, 2.061, z, 0.179, 5.841, 0.166, graphite, 6.29)
        draw(louvres, 7.354, 1.94, z, 1, 1.61, 2.016, alloy, 6.52)
        rod([x, 3.449, z], [x, 4.413, 0.634 * z], 0.109, alloy, 1, 7, 6.29)
        rod([x, 4.941, z], [8.154, 3.732, z], 0.129, ink)
        for (let j = 0; j < 4; j++) cyl(x, 4.528 + j * 0.118, z, 0.33, 0.089, cream, 0.674, 8, 6.19)
      }
      box(x, h, 0, 0.256, 0.169, 5.977, graphite, 6.29)
      box(x, 3.762, 0, 0.367, 0.286, 0.281, graphite, 6.29)
      rod([x, 3.761, 0], [7.491, 3.331, 0], 0.113, ink)
      const swing = step(0, 0.343, age) * 2.473
      rod([x - 0.166, 3.754, 0], [x - 0.166, 3.754 + 0.697 * cos(swing), 0.697 * sin(swing)], 0.118, cream, 1, 9, 6.18)
      box(7.287, 2.73, 0, 0.246, 0.328, 0.223, fade(0x39d393, 0x191f2a, skyState.blackout), 3.93)
      if (age <= 0 || age > 0.76) return
      const prev = occlusion,
        pass = layer
      layer = 2
      occlusion = 1 - (1 - prev) * step(0.314, 0, age)
      draw(softPuff, x - 0.262, h, 0, 1.386, 1.647, 1.314, 0xc2eeff, 8.31)
      for (let j = 0; j < 34; j++) {
        const t = age - 0.146 * mod(0.354 * j, 1)
        if (t < 0) continue
        const a = j * 2.399,
          v = 2.151 + 0.973 * sin(1.72 * j)
        const p = u => [x - 0.21 - u * v * 0.61, h + u * (v * sin(a) - 6.528 * u), u * v * cos(a)]
        occlusion = 1 - (1 - prev) * step(0.653, 0.13, t)
        rod(p(t), p(max(0, t - 0.061)), 0.063, t < 0.106 ? 0xb0edff : 0xff8624, 0.271, 5, 3.94)
      }
      layer = pass
      occlusion = prev
    })
    return true
  }

  function incident(sec, f) {
    const { index: i } = sec,
      prev = occlusion,
      pass = layer
    const pivot = f.event[1] || f.event[0]
    const t = timeAt(D) - timeAt(pivot.s)
    const strength = f.fx
    if (i === 1) airshow(pivot, t)
    if (i === 7) airlift(pivot, t)
    if (i === 3) breach(pivot, t)
    if (i === 2 || i === 5 || i === 6 || i === 9) {
      gusts(i, strength)
      windborne(i, strength)
    }
    occlusion = prev
    layer = pass
  }
  return {
    elevation,
    snow,
    light,
    sluice,
    rockFace,
    yard,
    switchgear,
    switchStation,
    rockStation,
    flight,
    liftStation,
    draw: incident
  }
})()
