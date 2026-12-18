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
  ease,
  fade,
  floor,
  geomDetail,
  half,
  max,
  mesh,
  min,
  mix,
  quad,
  rod,
  sin,
  step
} from './render.js'
import { softPuff, surface } from './models.js'
import { ink, mod, signs, skyState, timeAt } from './route.js'
import { jointFrame } from './attachments.js'
import { bendJoint, mount } from './motion.js'
import { beachSkins, guestRound, linen, shirt, shortsWaist } from './strand.js'
import { girder, graphite } from './crossings.js'
import { fittings } from './frontierScenes.js'
import { longboardSection, riverSuits, waveStripe } from './surf.js'
// Copper Strand. A shore break, the line-up, a small-boat channel and
// the shipping lanes occupy separate bands offshore. Their stations
// are independent of the 10 m strip that happens to submit the scene.
export const beachBreakers = (() => {
  const halfWidth = 18
  const profile = [
    [-4.83, -0.14],
    [-3.92, 0.052],
    [-3.22, 0.153],
    [-2.54, 0.298],
    [-2.06, 0.436],
    [-1.65, 0.575],
    [-1.38, 0.678],
    [-1.22, 0.772],
    [-1.278, 0.868],
    [-1.423, 0.884],
    [-1.524, 0.831],
    [-1.451, 0.924],
    [-1.246, 0.978],
    [-1.03, 1.012],
    [-0.727, 0.97],
    [-0.162, 0.844],
    [0.531, 0.642],
    [1.23, 0.455],
    [2.31, 0.254],
    [3.901, 0.106],
    [5.819, -0.078]
  ]
  function lip(z) {
    return 0.0042 * z * z + 0.107 * sin(z * 0.58) + 0.025 * sin(z * 1.44)
  }
  function rise(z) {
    return step(halfWidth, 7.5, abs(z)) * (0.979 + 0.06 * sin(z * 0.35) + 0.021 * cos(z * 1.22))
  }
  // The underside of the curl doubles back towards the face. A height
  // map alone cannot describe its hollow or cast the lip's shadow.
  const swell = (() => {
    const out = [],
      n = 48,
      last = profile.length - 1
    function point(i, j) {
      const z = halfWidth * ((clamp(j, 0, n) * 2) / n - 1),
        [x, y] = profile[clamp(i, 0, last)]
      return [lip(z) + x, rise(z) * y, z]
    }
    const node = (i, j) => {
      const a = point(i, j - 1),
        b = point(i, j + 1),
        c = point(i - 1, j),
        d = point(i + 1, j)
      const u = b[0] - a[0],
        v = b[1] - a[1],
        w = b[2] - a[2],
        x = d[0] - c[0],
        y = d[1] - c[1]
      const normal = [-w * y, w * x, u * y - v * x],
        m = Math.hypot(...normal) || 1
      return [...point(i, j), ...normal.map(h => h / m)]
    }
    let row = Array.from({ length: last + 1 }, (_, i) => node(i, 0))
    for (let j = 1; j <= n; j++) {
      const next = Array.from({ length: last + 1 }, (_, i) => node(i, j))
      for (let i = 0; i < last; i++)
        out.push(...row[i], ...next[i], ...next[i + 1], ...next[i + 1], ...row[i + 1], ...row[i])
      row = next
    }
    return mesh(out)
  })()
  function waterHeight(x, z, s) {
    return x > 25.715
      ? -0.1055
      : -0.094 + 0.05 * sin(0.59 * (z - s) + 1.44 * time + 1.58 * (x - 11.88)) + 0.013 * cos((z - s) * 1.9 - time)
  }
  const board = surface(12, 18, (j, a) => longboardSection(sin(half * (j / 9 - 1)), a))
  function rider(i, rise, lean, arm, seat = false) {
    const col = riverSuits[mod(i * 3 + 4, 8)],
      skin = beachSkins[mod(i + 2, 6)],
      dark = 0x172634
    const rail = riverSuits[mod(i + 1, 8)]
    draw(board, 0, 0, 0, 1, 1, 1, rail, 4.33)
    draw(board, 0, 0.014, 0, 0.877, 0.964, 0.966, 0xffefd4, 4.33)
    const hips = seat ? 0.163 : mix(0.185, 0.763 - 0.126 * abs(lean), rise),
      back = seat ? -0.048 : mix(0.177, 0.069, rise)
    const chest = seat ? 0.13 : mix(-1.231, -0.536 + 0.19 * lean, rise),
      roll = 0.136 * lean
    const twist = rise * (-1.04 + 0.16 * lean)
    const body = jointFrame(M, 0, hips, back, chest, twist, roll)
    at(0, hips, back, chest, twist, roll, () => {
      draw(shortsWaist, 0, 0, 0, 1, 1, 1, dark, 3.61)
      draw(shirt, 0, 0.304, 0, 0.52, 0.642, 0.344, col, 3.62)
      draw(waveStripe, 0, 0.304, 0, 0.52, 0.642, 0.344, linen, 3.62)
      at(0, 0.608, 0, -chest * 0.71, 0, -roll * 0.43, () => {
        rod([0, -0.103, 0], [0, 0.191, 0], 0.131, skin, 1, 6)
        draw(guestRound[0], 0, 0.201, 0, 0.306, 0.376, 0.343, skin)
        draw(guestRound[0], 0, 0.299, 0.041, 0.329, 0.25, 0.361, i % 3 === 1 ? 0x643825 : 0x241e1b, 3.63)
      })
    })
    for (const a of signs) {
      const hip = mount(body, a * 0.109, 0, 0),
        kick = a * sin(arm)
      const ankle = seat
        ? [a * 0.466, -0.261, 0.039]
        : [a * mix(0.145, 0.042, rise), mix(0.214 + 0.059 * kick, 0.157, rise), mix(0.969, 0.091 + 0.33 * a, rise)]
      const knee = seat
        ? [a * 0.419, 0.125, 0.039]
        : bendJoint(hip, ankle, [0.67 * a - 0.74 * rise, 0.81, -0.77 * rise], 0.424, 0.431)
      rod(hip, knee, 0.217, dark, 0.834, 7, 3.63)
      rod(knee, ankle, 0.166, dark, 0.603, 6, 3.67)
      draw(guestRound[0], ...knee, 0.175, 0.163, 0.171, dark, 3.63)
      draw(
        guestRound[0],
        ankle[0],
        ankle[1] - 0.046,
        ankle[2] + mix(0.058, -0.05, rise),
        0.139 + 0.095 * rise,
        0.126,
        0.247 - 0.081 * rise,
        dark,
        3.63
      )
      const shoulder = mount(body, 0.192 * a, 0.501, 0)
      const u = arm + (a > 0 ? PI : 0)
      const hand = seat
        ? [a * 0.343, 0.193, -0.226]
        : [
            a * mix(0.406 + 0.083 * sin(u), 0.437, rise) + rise * 0.164 * lean,
            mix(0.132 - 0.271 * sin(u), hips + 0.292 + a * 0.223 * lean, rise),
            mix(-0.363 - 0.437 * cos(u), -0.105 + 0.705 * a, rise)
          ]
      const elbow = bendJoint(shoulder, hand, [a, 0.531, 0.664], 0.337, 0.342)
      rod(shoulder, elbow, 0.169, col, 0.743, 7, 3.63)
      rod(elbow, hand, 0.128, dark, 0.692, 6, 3.65)
      draw(guestRound[0], ...hand, 0.114, 0.137, 0.128, skin)
    }
  }
  function breakers(s, i, activity) {
    const phase = mod(
      (elapsed - timeAt(s)) * 0.118 + 0.147 * sin(i * 1.4186) + [0.623, 0.714, 2.421, 0.537, 0.764, 0.572][i % 6],
      3
    )
    const f = mod(phase, 1),
      load = step(0, 0.291, f) * step(1, 0.72, f)
    const h = (2.237 + 0.312 * sin(i * 3.52)) * load,
      x = 34.68 - 11.45 * f
    if (h > 0.04) draw(swell, x, -0.179, 0, 1, h, 1, 0x23a891, 2.106)
    const detail = step(87, 47, (s - D) / (0.59 + 0.41 * geomDetail))
    if (h > 0.41 && detail) {
      const prior = occlusion
      for (let j = 0; j < 11; j++) {
        const z = -11.67 + j * 2.279 + sin(j * 1.824 + i),
          p = mod(time * 1.882 + j * 0.631 + i, 1)
        const r = 0.196 + 0.171 * sin(PI * p),
          hit = h * rise(z)
        occlusion = 1 - (1 - prior) * detail * step(0.43, 1.14, hit) * sin(PI * p) * 0.836
        draw(
          softPuff,
          x + lip(z) - 1.51 - p * 0.83,
          -0.159 + hit * 0.916 + sin(PI * p) * 0.367 - 0.539 * p * p,
          z,
          r * 1.728,
          r * 0.91,
          r * 4.55,
          0xe3faf8,
          8.31
        )
      }
      occlusion = prior
    }
    if (activity) {
      // Carve on the open face, round its low shoulder and paddle back
      // outside the next set. All three legs join with continuous velocity.
      const sign = i % 2 ? 1 : -1
      function path(q) {
        const t = mod(q, 3),
          u = t - 1,
          v = t - 2
        const z = sign * (t < 1 ? mix(-10, 10, ease(t)) : 10 + 7.32 * step(0, 0.35, u) - 27.32 * step(0.59, 2, u))
        const along =
          t < 1 ? t : t < 2 ? 1 - 1.222 * ease(u) + u * (1 - u) * (1 - u) : -0.222 * (1 - ease(v)) + v * v * (v - 1)
        // Leave room for the board's rear rail as it swings broadside.
        const clearance =
          0.404 * step(0, 0.114, t) * step(0.337, 0.18, t) + 0.297 * step(0.68, 0.825, t) * step(1.057, 0.938, t)
        return [34.68 - 11.45 * along + lip(z) - 2.31 + 0.137 * sin(TAU * t) - clearance, z]
      }
      const [a, b] = path(phase - 0.008),
        [c, d] = path(phase + 0.008),
        [rx, z] = path(phase)
      const yaw = atan2(a - c, b - d)
      const stand = step(0.126, 0.314, phase) * step(0.924, 0.716, phase)
      const lean = sin(phase * 8.123 + i)
      const surface = (u, v) => {
        const dist = u - x - lip(v)
        let y = waterHeight(u, v, s)
        // Use the upper surface at the curling lip. In the paddle-out
        // direction, include the swell behind the crest as well.
        for (let k = 1; k < profile.length; k++) {
          const [x0, y0] = profile[k - 1],
            [x1, y1] = profile[k]
          if (dist < min(x0, x1) || dist > max(x0, x1)) continue
          y = max(y, -0.179 + h * rise(v) * mix(y0, y1, (dist - x0) / (x1 - x0)))
        }
        return y
      }
      const vx = sin(yaw),
        vz = cos(yaw)
      const front = surface(rx - 0.956 * vx, z - 0.956 * vz),
        tail = surface(rx + 0.956 * vx, z + 0.956 * vz)
      const y = max(surface(rx, z) + 0.021, (front + tail) * 0.5 + 0.009)
      const bank = atan2(surface(rx + 0.246 * vz, z - 0.246 * vx) - surface(rx - 0.246 * vz, z + 0.246 * vx), 0.492)
      at(rx, y, z, 0, yaw, 0, () =>
        at(0, 0, 0, atan2(front - tail, 1.912), 0, bank + lean * stand * 0.062, () => {
          rider(i, stand, lean, 5.641 * time + i)
          if (stand && detail) {
            const prior = occlusion
            for (const a of signs)
              for (let j = 0; j < 3; j++) {
                const v = mod(time * 2.964 + j / 3 + a * 0.183, 1)
                occlusion = 1 - (1 - prior) * 0.793 * stand * detail * sin(v * PI)
                draw(
                  softPuff,
                  a * (0.224 + v * 0.46),
                  0.091 * sin(v * PI),
                  0.426 + v * 1.18,
                  0.189 + 0.297 * v,
                  0.183,
                  0.657,
                  0xd6f2ef,
                  8.31
                )
              }
            occlusion = prior
          }
        })
      )
    }
    if (i % 3 === 1) {
      const sx = 41.219 + 0.437 * sin(0.848 * time + i)
      at(
        sx,
        -0.077 + 0.061 * sin(1.36 * time + i),
        1.924,
        0.069 * sin(time + i),
        -1.28 + 0.143 * sin(time * 0.647 + i),
        0.081 * cos(time + i),
        () => rider(i + 7, 0, 0.536 * sin(time + i), 0, true)
      )
    }
  }
  // Deep water. The two hulls are lofted across the boot stripe and
  // sheer line. The entire beam lies beyond the bend of the coastline.
  function hullPlates(stations) {
    const bands = [[], [], []],
      top = []
    for (let a of signs) {
      let prior
      for (const [z, w, h] of stations) {
        const edge = [
          [a * w * 0.72, -3.82, z],
          [a * w * 0.948, 0.26, z],
          [a * w * 0.954, 0.613, z],
          [a * w, h, z]
        ]
        if (prior)
          for (let j = 0; j < 3; j++) {
            const p = [prior[j], prior[j + 1], edge[j + 1], edge[j]]
            quad(bands[j], ...(a === 1 ? p : p.reverse()))
          }
        prior = edge
      }
    }
    const point = ([z, w, h], a) => [w * a, h, z]
    for (let i = 1; i < stations.length; i++) {
      const p = stations[i - 1],
        q = stations[i]
      quad(top, point(p, -1), point(q, -1), point(q, 1), point(p, 1))
    }
    for (const a of signs) {
      const p = a < 0 ? stations[0] : stations.at(-1),
        [z, w, h] = p
      quad(bands[2], [-a * w * 0.72, -3.82, z], [a * w * 0.72, -3.82, z], [a * w, h, z], [-a * w, h, z])
    }
    return [...bands, top].map(p => mesh(p))
  }
  const freighter = hullPlates([
    [-34.9, 0.16, 6.973],
    [-31.7, 2.627, 6.656],
    [-25.3, 4.773, 5.727],
    [-20.1, 5.784, 4.823],
    [-16, 5.973, 4.812],
    [22.417, 5.973, 4.812],
    [31.14, 5.64, 4.948],
    [33.37, 4.846, 5.049]
  ])
  const research = hullPlates([
    [-24.1, 0.138, 6.413],
    [-21, 2.461, 6.116],
    [-16, 4.823, 4.783],
    [-12.5, 5.28, 3.683],
    [-8, 5.279, 3.62],
    [15, 5.279, 3.62],
    [21.621, 4.735, 3.62]
  ])
  const rails = fittings(
    Array.from({ length: 18 }, (_, j) => [0, 0.459, (j - 8.5) * 2.316, 0.073, 0.918, 0.085]).concat([
      [0, 0.941, 0, 0.079, 0.079, 39.722],
      [0, 0.462, 0, 0.051, 0.051, 39.72]
    ])
  )
  const cargoRibs = fittings(Array.from({ length: 12 }, (_, j) => [0, 0, (j - 5.5) * 0.469, 0.094, 2.178, 0.133]))
  const worklights = fittings([-3.759, -1.61, -0.537, 1.61, 3.759].map(x => [x, 0, 0, 0.846, 1.192, 0.039]))
  const portholes = fittings([-2.641, -1.424, 1.151, 2.414].map(z => [0, 0, z, 0.036, 0.764, 0.859]))
  const wheelPosts = fittings(Array.from({ length: 9 }, (_, j) => [(j - 4) * 1.074, 0, 0, 0.113, 1.78, 0.11]))
  const containers = [0x9e4729, 0x244e5e, 0xcd8d2b, 0x247c73, 0x792f25, 0xa8b3ad]
  function commandDeck(z, y, paint) {
    const warm = fade(0xffbd63, 0x0d1924, step(0.046, 0.84, skyState.day))
    box(0, y + 2.691, z, 8.78, 5.487, 7.929, 0xe8e2d9, 6.18)
    for (const a of signs) {
      for (let j = 0; j < 2; j++) {
        box(a * 4.389, y + 1.563 + j * 2.668, z, 0.122, 1.107, 6.69, 0x152e39, 6.33)
        box(a * 4.622, y + 0.21 + j * 2.668, z, 0.947, 0.191, 8.049, paint, 6.29)
      }
      box(0, y + 6.747, z + 3.264 * a, 9.519, 1.737, 0.143, 0x142837, 6.33)
      draw(worklights, 0, y + 6.731, z + 3.342 * a, 1, 1, 1, warm, 3.93)
      draw(portholes, a * 4.462, y + 4.231, z, 1, 1, 1, warm, 3.93)
      draw(wheelPosts, 0, y + 6.737, z + 3.357 * a, 1, 1, 1, linen, 6.18)
      box(a * 4.731, y + 6.769, z, 0.114, 1.698, 6.58, 0x153442, 6.33)
      box(a * 5.222, y + 6.316, z, 1.019, 0.913, 2.636, linen, 6.18)
      ball(a * 5.488, y + 6.921, z - 0.728, 0.413, 0.348, 0.376, a > 0 ? 0x80f2bd : 0xff6734, 3.93)
    }
    box(0, y + 5.641, z, 11.589, 0.627, 8.472, linen, 6.18)
    box(0, y + 7.778, z, 9.99, 0.482, 7.12, linen, 6.18)
    box(0, y + 8.049, z, 10.055, 0.162, 7.145, paint, 6.18)
    cyl(0, y + 11.12, z, 0.469, 6.033, 0xbdc5b9, 0.388, 8, 6.29)
    for (let j = 0; j < 2; j++) box(0, y + 10.513 + 1.784 * j, z, 5.644 - j * 1.692, 0.194, 0.28, linen, 6.18)
    at(0, y + 12.668, z + 0.081, 0, time * 2.121, 0, () => box(0, 0, 0.48, 3.194, 0.313, 0.23, 0xe0ded1, 6.18))
    ball(0, y + 14.291, z, 0.294, 0.277, 0.29, 0xff6a28, 3.93)
    for (const a of signs) rod([a * 3.14, y + 8.116, z], [0, y + 11.8, z], 0.112, linen, 0.856, 5, 6.18)
  }
  function feeder(index) {
    commandDeck(17.94, 4.814, 0x304655)
    box(0, 5.072, -5.037, 10.516, 0.698, 30.22, 0x413c38, 6.29)
    for (let j = 0; j < 5; j++) {
      const z = -16.818 + j * 6.031,
        n = [2, 2, 3, 2, 3][j]
      for (let k = 0; k < n; k++) {
        const c = containers[(j * 5 + index + k * 2) % 6]
        const y = 6.65 + k * 2.466
        box(0, y, z, 9.871, 2.464, 5.899, c, 6.23)
        for (const a of signs) draw(cargoRibs, a * 4.955, y, z, 1, 1, 1, fade(c, graphite, 0.226), 6.18)
      }
    }
    box(0, 7.916, 25.495, 4.557, 6.278, 4.318, 0xae4728, 6.18)
    box(0, 11.209, 25.521, 4.566, 0.611, 4.359, graphite, 6.29)
    for (const a of signs) cyl(a * 1.031, 12.174, 25.681, 1.281, 1.846, 0x33373b, 1, 8, 6.29)
    // A forward cargo derrick and the supported boom over the first hold.
    cyl(0, 11.464, -23.814, 0.968, 12.713, 0xe1bc66, 0.71, 10, 6.18)
    rod([0, 9.531, -23.814], [0, 14.113, -15.062], 0.632, 0xd9a843, 0.67, 7, 6.18)
    rod([0, 17.762, -23.814], [0, 14.113, -15.062], 0.092, graphite, 1, 5)
    box(0, 13.768, -23.811, 4.661, 0.241, 0.372, 0xdda451, 6.18)
  }
  function survey() {
    commandDeck(-7.061, 3.659, 0x1a6c82)
    const gold = 0xf29922
    cyl(2.727, 13.021, -6.537, 1.033, 3.182, linen, 0.792, 8, 6.18)
    ball(2.727, 14.689, -6.537, 2.116, 2.156, 2.116, 0xe4e8df, 6.18)
    box(0, 6.141, 0.526, 6.621, 5.086, 4.096, 0x1c414f, 6.29)
    for (const a of signs) cyl(a * 1.764, 9.123, 0.612, 1.206, 2.464, ink, 0.639, 8, 6.29)
    // Aft A-frame for lowering the instrument package.
    for (const a of signs) {
      const foot = [4.183 * a, 3.704, 17.473],
        top = [2.874 * a, 13.946, 20.471]
      box(4.19 * a, 4.163, 17.032, 1.736, 1.281, 3.058, 0x314553, 6.29)
      girder(foot, top, 0.966, 1.227, gold, 6.18)
      rod([4.211 * a, 4.341, 12.332], [3.341 * a, 10.078, 19.214], 0.525, 0x374953, 0.831, 7, 6.29)
      girder([2.82 * a, 12.994, 20.383], [0, 14.03, 20.451], 0.342, 0.439, gold, 6.18)
    }
    box(0, 14.143, 20.431, 6.773, 0.791, 0.799, gold, 6.18)
    rod([0, 13.962, 20.315], [0, 6.851, 17.703], 0.117, graphite, 1, 6)
    cyl(0, 5.212, 17.571, 2.816, 3.165, 0xeca43e, 0.758, 12, 6.18)
    for (let j = 0; j < 2; j++) {
      const z = 5.347 + 4.317 * j
      box(0, 3.954, z, 7.328, 0.787, 3.418, 0x283941, 6.29)
      rod([-2.634, 5.184, z], [2.634, 5.184, z], 1.978, j ? 0x737779 : 0xbe5426, 1, 12)
      for (const a of signs) cyl(3.172 * a, 4.809, z, 0.361, 2.233, gold, 1, 6, 6.18)
    }
  }
  function vessel(type, index) {
    const parts = type ? research : freighter,
      paint = type ? 0xce4a26 : 0x183e51
    for (let i = 0; i < 4; i++) draw(parts[i], 0, 0, 0, 1, 1, 1, [0x712f22, linen, paint, 0x414846][i], 6.18)
    for (const a of signs)
      draw(
        rails,
        a * (type ? 5.056 : 5.819),
        type ? 3.62 : 4.812,
        type ? 3.626 : 2.318,
        1,
        1,
        type ? 0.753 : 1,
        linen,
        6.18
      )
    if (type) survey()
    else feeder(index)
    const z = type ? -18.78 : -27.448
    for (const a of signs) {
      const p = 0.5 + 0.5 * sin(time * 3.267 + a)
      rod([a * 3.163, 0.037, z], [a * 6.117, 0.092, z + 8.477], 0.56, 0xdcece9, 1.39, 7, 3.63)
      draw(softPuff, a * 5.141, 0.148, z + 4.433 + p, 2.437, 0.75 + 0.547 * sin(p * PI), 4.419, 0xd0e2db, 3.63)
    }
  }
  function fleet(s, sec, prior) {
    for (let j = 0; j < 4; j++) {
      const index = [0.139, 0.301, 0.717, 0.883][j],
        type = j % 2
      const station = sec.start + sec.len * index
      const speed = type ? 4.873 : -5.167
      const centre = station + 34 * Math.tanh((speed * (elapsed - timeAt(station))) / 34)
      const d = centre - D
      if (d > 198 || d < -54) continue
      occlusion = max(prior, step(151, 197, d), step(-36, -54, d))
      const x = type ? 72.086 : 84.612
      at(x, -0.133 + 0.081 * sin(time * 0.943 + j), s - centre, 0, speed < 0 ? PI : 0, 0, () => vessel(type, j))
    }
  }

  return (s, sec) => {
    const prior = occlusion
    for (let i = max(0, floor((D - sec.start - 121) / 38)); ; i++) {
      const atS = sec.start + 87 + i * 38
      if (atS >= sec.finish - 84 || atS > D + 159) break
      occlusion = max(prior, step(113, 158, atS - D), step(-23, -39, atS - D))
      if (occlusion < 1) at(0, 0, s - atS, 0, 0, 0, () => breakers(atS, i, i % 7 !== 2))
    }
    fleet(s, sec, prior)
    occlusion = prior
  }
})()
