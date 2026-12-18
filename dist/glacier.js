'use strict'
import {
  PI,
  TAU,
  abs,
  at,
  box,
  clamp,
  cos,
  draw,
  fade,
  floor,
  gem,
  max,
  mesh,
  min,
  mix,
  quad,
  rod,
  sin,
  step,
  tri
} from './render.js'
import { crag, pebble, sampleKeys, softPuff, surface } from './models.js'
import { courseAt, curveInt, height, mod, pine, signs, tilt } from './route.js'
import { summitMesh } from './terrain.js'
import { seaSurface, waveY } from './dynamics.js'
// End of the hanging valley. All survey positions are measured from the
// landing. The approach shares the final grade and width of the piste.
function glacierDatum(end) {
  return 0.47 * end + 0.292 * (curveInt(35 - end, 70) - curveInt(35, 70))
}
function glacierBed(x, end) {
  const r = abs(x),
    wind = step(4.29, 7.54, r)
  const fall = end * end * (0.0071 + 0.000069 * end)
  const side = wind * (0.718 + 0.39 * sin(end * 0.622 + x * 0.67) + 0.31 * cos(end * 0.322 + x * 1.32))
  const chute = step(3, 47, end)
  const ripple = sin(0.61 * x + 0.117 * end) * cos(0.64 * x - 0.32 * end) + 0.38 * sin(0.97 * x + 0.65 * end)
  return glacierDatum(end) - fall + side + chute * (0.345 * ripple + 0.049 * r * r)
}
const glacierFloor = (() => {
  const out = [],
    cols = [-16, -13, -10, -8, -6, -4.5, -3, -1, 0, 1, 3, 4.5, 6, 8, 10, 13, 16]
  const p = (j, i) => {
    const x = cols[j],
      e = i * 2
    return [
      x,
      glacierBed(x, e),
      e,
      glacierBed(x - 0.2, e) - glacierBed(x + 0.2, e),
      0.4,
      glacierBed(x, e - 0.2) - glacierBed(x, e + 0.2)
    ]
  }
  for (let i = 0; i < 44; i++)
    for (let j = 0; j < cols.length - 1; j++) {
      const a = p(j, i),
        b = p(j, i + 1),
        c = p(j + 1, i + 1),
        d = p(j + 1, i)
      out.push(...a, ...b, ...c, ...c, ...d, ...a)
    }
  return mesh(out)
})()
export function glacierApproach(end) {
  draw(glacierFloor, 0, -glacierDatum(end), -end, 1, 1, 1, 0xcce8f9, 2.6)
}

// Wind-cut seracs with a projecting snow cap and a thinned blue band.
// Interpolate between two folded profiles for the whole field.
const serac = (() => {
  function profile(k) {
    const body = [],
      seam = [],
      cap = []
    const levels = [
      [0, 0.364],
      [0.41, 0.501],
      [0.736, 0.482],
      [0.821, 0.472],
      [0.841, 0.48],
      [0.927, 0.463],
      [0.936, 0.477],
      [0.976, 0.477],
      [1, 0.344]
    ]
    const n = 14
    function p(j, i) {
      const a = (TAU * (i % n)) / n,
        [u, r] = levels[j]
      const bend = 0.39 * sin(k * 4.13) + 0.15 * cos(a * 2)
      const cut = 0.073 * sin(a * 4 + k * 1.631 + u * 1.31) + 0.041 * cos(3 * a + 3.73 * k)
      const z = cos(a) * (r + 0.87 * cut) + bend * 0.2 * (u - 0.6)
      const x = sin(a) * (r + cut) + (0.19 - 0.364 * k) * (u - 0.43)
      const y = u + (0.099 * sin(a * 3 + k * 2.66) + 0.125 * cos(a + 1.32 * k) + 0.047 * sin(a * 5)) * u
      return [x, y, z]
    }
    for (let i = 0; i < n; i++) {
      for (let j = 1; j < levels.length; j++) {
        const out = j >= 6 ? cap : j === 4 ? seam : body
        quad(out, p(j - 1, i), p(j - 1, i + 1), p(j, i + 1), p(j, i))
      }
      tri(cap, p(8, i), p(8, i + 1), [0.03, 1.025, 0.04])
      tri(body, p(0, i + 1), p(0, i), [0, 0, 0])
    }
    return { body, seam, cap }
  }
  const a = profile(0),
    b = profile(1)
  return { body: mesh(a.body, b.body), seam: mesh(a.seam, b.seam), cap: mesh(a.cap, b.cap) }
})()
function iceTooth(x, y, z, w, h, d, key) {
  const u = 0.5 + 0.49 * cos(key * 6.13)
  draw(serac.body, x, y - h, z, w, h, d, fade(0x669bb2, 0xadd7df, u), 2.636, u)
  draw(serac.seam, x, y - h, z, w, h, d, 0x5d9ca6, 2.636, u)
  draw(serac.cap, x, y - h, z, w, h, d, 0xe1f4ff, 2.69, u)
}
export function glacierBanks(s, sec) {
  const entry = sec.id === 1,
    e = entry ? sec.end : -sec.u,
    station = floor(e / 10)
  const floorY = entry ? max(-72, glacierBed(0, e) - glacierDatum(e)) : 0
  const throat = step(116, 8, e),
    exit = step(-6, -43, e),
    far = step(58, 127, e)
  if (!entry) box(0, -5.27, 0, 22.76, 6.36, 10, 0x6896b5, 2.69)
  for (const a of signs) {
    const wave = sin(1.64 * station + 2 * a),
      p = cos(station * 5.11 + a)
    const x = 10.22 + 18.3 * (1 - throat) + 3.97 * exit + wave * 0.782
    const h = 6.19 + 9.36 * sin(0.067 * e - 0.91 * a) + 5.251 * wave
    const top = mix(mix(h, 1.37 + 0.278 * wave, exit), -39.16 + 4 * p, far)
    const base = min(floorY - 3, -7.4),
      ledge = max(top + 2, floorY + 2.66)
    // Larger hanging cirques on the outside feed the fractured tongue.
    if ((station + a) % 3 !== 0) summitMesh(s, a * (x + 21.7), -96, 0, 39, 111 + 9.23 * p, 58, true)
    const wall = ledge - base
    draw(crag[1], a * (x + 6.9), base + wall * 0.38, 0, 16.2, wall * 1.36, 22.26, 0x62829a, 2.43)
    if (e > 11 || e < -13) {
      const rise = max(floorY + 1.43, top - 0.586)
      const width = min(8.9, 1.43 * (x - 5.585))
      const rock = mod(station + (a > 0 ? 1 : 4), 5) < 2 || e > 89 || e < -13
      const depth = min(13.8, 8.14 + 5.377 * abs(wave))
      const height = max(7.66, rise - base)
      draw(crag[1], a * x, base + height * 0.244, 0, width, 1.582 * height, 17.5, 0x668199, 2.43)
      if (!rock || (e > 17 && e < 34)) {
        iceTooth(a * x, rise + 0.99, 0, width, depth, 12.92, station * 0.271 + a)
        if (e < 73) {
          const spur = max(7.373, x - 2.532),
            slant = 0.473 * a + 0.741 * station
          iceTooth(a * spur, rise - 1.83, 3.33 * p, 3.17 + 1.52 * wave, depth * 0.874, 4.52, slant)
        }
      } else draw(crag[0], a * x, rise - 0.823, 0, width + 0.312, 3.22 + 1.13 * cos(e), 15.72, 0xc8def2, 2.69)
      if (e < -20) {
        pine(a * 7.9, -0.82, 2.72, 4.71 + 0.82 * wave, true)
        pine(a * 9.16, -0.75, -2.23, 6.49 + 0.81 * p, true)
      }
    }
    if (e < 63 && e > -40) {
      const bank = 7.58 + 2.7 * step(19, 63, e)
      draw(crag[1], a * bank, floorY - 0.72, 0, 5.52, 3.61 + wave, 15.6, 0xcde8fd, 2.69)
      draw(crag[0], a * (bank - 0.712), floorY + 0.06, -2.36, 3.52, 1.953 + p, 6.61, 0xdbe9f7, 2.69)
      if (e > 10) {
        draw(crag[1], a * (bank + 0.73), floorY + 1.11, 3.91, 6.31, 3.531 + 2.28 * p, 10.36, 0xbad4e1, 2.69)
        draw(crag[0], a * bank, floorY + 0.574, 1.42, 3.18, 2.34 + wave, 4.79, 0x7e9e9a, 2.43)
      }
    }
  }
}
// The open roof spans the cut in one piece. Every material boundary
// shares the same vertices, including both ends of the undercut.
const iceBridge = (() => {
  const core = [],
    lens = [],
    snow = []
  function ring(x) {
    const r = abs(x + 0.36),
      w = sin(0.814 * x) + 0.521 * sin(2.169 * x) + 0.291 * sin(4.313 * x)
    const crown = 14.93 + 0.312 * w + 1.22 * sin(0.21 * x) + 1.85 * step(5, 14, r)
    const vault = 10.881 + 0.33 * w - 0.29 * cos(1.34 * x) - 2.94 * min(1, r / 8.9) ** 3 - 12.821 * step(7.38, 12.8, r)
    const face = 3.731 + 0.424 * w + 0.138 * x,
      back = -5.877 + 0.77 * cos(0.47 * x) + 0.168 * x
    const seam = vault + (0.42 + 0.133 * cos(0.561 * x)) * (crown - vault - 1.36)
    return [
      [x, vault, face - 0.75],
      [x, mix(vault, seam, 0.343), face + 0.173],
      [x, mix(vault, seam, 0.73), face - 0.041],
      [x, seam, face + 0.403],
      [x, seam + 0.31 + 0.27 * sin(0.82 * x), face + 0.31],
      [x, crown - 1.351, face + 0.84],
      [x, crown - 0.46, face + 0.71],
      [x, crown, face - 0.23],
      [x, crown + 0.26, back * 0.131],
      [x, crown - 0.08, back + 0.21],
      [x, crown - 1.42, back - 0.57],
      [x, vault + 0.41, back - 0.32],
      [x, vault - 0.21, back + 0.79],
      [x, vault + 0.76, back * 0.75],
      [x, vault + 0.96, face * 0.37]
    ]
  }
  for (let j = 0; j < 54; j++) {
    const a = ring(-16.2 + 0.6 * j),
      b = ring(-15.6 + 0.6 * j)
    for (let i = 0; i < a.length; i++) {
      const l = (i + 1) % a.length
      quad(i > 4 && i < 10 ? snow : i === 3 ? lens : core, a[i], b[i], b[l], a[l])
    }
    if (!j || j === 53) {
      const edge = j ? b : a
      for (let i = 1; i < edge.length - 1; i++) tri(core, edge[0], edge[i], edge[i + 1], [j ? 1 : -1, 0, 0])
    }
  }
  return { core: mesh(core), lens: mesh(lens), snow: mesh(snow), roof: x => ring(x)[0] }
})()
export function glacierMouth() {
  const summit = courseAt(D).summit
  const keep = occlusion,
    depth = layer
  at(0, 0, 0, tilt(summit), 0, 0, () => {
    // Melt has scoured a hollow through the clearer, older ice.
    draw(iceBridge.core, 0, 0, 0, 1, 1, 1, 0x7ac7de, 2.636)
    draw(iceBridge.lens, 0, 0, 0, 1, 1, 1, 0x4896b4, 2.636)
    draw(iceBridge.snow, 0, 0, 0, 1, 1, 1, 0xe6f6ff, 2.69)
    for (const a of signs) {
      draw(crag[1], a * 9.351, 13.912 + 1.79 * a, -1.217, 13.414, 4.82 + 1.15 * a, 13.181, 0xd4ebef, 2.69)
      iceTooth(a * 11.872, 13.614 + a, 0, 9.261, 25.72, 17.4, 2.467 * a + 4.1)
      iceTooth(a * 9.371, 9.557 + 0.417 * a, -5.331, 5.332, 19.63, 8.32, 1.51 * a - 0.5)
      draw(crag[1], a * 8.453, -0.601, 1.36, 6.11, 7.33, 12.9, 0xb5d8e7, 2.69)
      for (let j = 0; j < 4; j++) {
        const x = a * (7.63 + j * 0.98),
          z = sin(j * 1.627 + a) * 4.33
        const w = 1.28 + 0.71 * sin(1.143 * j)
        const h = 5.187 + 5.722 * sin(0.47 * j + 1.367)
        rod([x, -1.34, z], [x - 0.6 * a, h, z - 0.54], w, 0x77b2c2, 0.372, 7, 2.636)
      }
    }
    for (let j = 0; j < 33; j++) {
      const x = -7.626 + 0.473 * j + 0.168 * sin(j * 9.71),
        group = 0.5 + 0.5 * cos(x * 1.827)
      const [, h, z] = iceBridge.roof(x)
      const length = 0.322 + group * (0.65 + 0.868 * cos(j * 0.97) ** 2)
      const width = 0.113 + 0.177 * group
      rod([x, h + 0.436, z - 0.313], [x + 0.06 * cos(j), h - length, z - 0.28], width, 0xc6f8ff, 0.058, 6, 2.636)
      if (j % 3 === 1)
        rod(
          [x + 0.18, h + 0.41, z - 0.451],
          [x + 0.16, h - length * 0.721, z - 0.36],
          width * 0.61,
          0xe4faff,
          0.029,
          5,
          2.636
        )
    }
    layer = 2
    for (const a of signs)
      for (let i = 0; i < 11; i++) {
        const v = mod(0.31 * time + 0.613 * i, 1),
          p = sin(v * PI)
        const x = a * (8.43 - 3.68 * v + 0.49 * sin(i * 2.79)),
          z = 2.97 + sin(i * 3.52) * 5 + 3.8 * v
        occlusion = 1 - (1 - keep) * p * 0.243
        draw(softPuff, x, 1.286 * p + 0.04, z, 2.58 + 0.79 * v, 0.72 + 1.361 * p, 1.526 + 1.66 * v, 0xcdecff, 8.31)
      }
  })
  occlusion = keep
  layer = depth
}

// The lower tongue rolls off the mountain grade onto the frozen shore.
// At the outside shoulders a rill has cut down into the old ice. The
// central lip clears even the highest crest on the adjoining lake tiles.
function lakeGrade(z) {
  return 0.178 * (z + curveInt(70 - z, 70) - 35)
}
function snowShelf(x, z) {
  return max(0.127, lakeGrade(z) + step(16.6, 7.95, z) * (0.158 + 0.017 * cos(1.94 * x)))
}
// During a transfer the board stops uphill as the rider carries on.
// Sample the shelf under the board, including its pitch at that station.
export function glideToShelf(lake, x, lag) {
  const tilt0 = tilt(D),
    z = lake - D + lag * cos(tilt0)
  const height0 = snowShelf(x, z) + height(lake)
  const slope = Math.atan(snowShelf(x, z - 0.5) - snowShelf(x, z + 0.5))
  return [(height0 - height(D) + sin(tilt0) * lag) / cos(tilt0), slope - tilt0]
}
const glacierTongue = (() => {
  const n = 40,
    tiles = [],
    front = []
  // These sloped pieces sit underfoot. Their wide bounding boxes would
  // otherwise count as a roof over the bottom of the descent.
  const ground = data => Object.assign(mesh(data), { openSurface: true })
  const bank = (z, a) => 5.773 + 0.471 * sin(0.219 * z + 0.673 * a) + 0.271 * cos(0.326 * z + a)
  const spring = a => (a > 0 ? 31 : 48)
  function p(i, j) {
    const x = 0.4 * i - 8,
      r = abs(x)
    const tip = 4.572 + 1.049 * cos(x * 0.721) + 0.612 * sin(x * 2.76) + 5.461 * step(3.45, 6.665, r)
    const z = j + tip * max(0, 1 - j / 20)
    const drift = step(4.12, 6.83, r) * step(60, 52, z)
    const edge = abs(r - bank(z, x > 0 ? 1 : -1))
    const flood = step(1.231, 0.431, edge) * step(spring(x) + 6, spring(x) - 7, z)
    const y =
      snowShelf(x, z) +
      drift * (0.623 + 0.47 * sin(1.78 * x + 0.34 * z) + 0.279 * cos(1.12 * z - 0.845 * x)) * (1 - flood) -
      0.388 * flood
    return [x, y, z]
  }
  for (let k = 0; k < 2; k++) {
    const snow = [],
      ice = [],
      water = []
    for (let j = k * 30; j < (k + 1) * 30; j++)
      for (let i = 0; i < n; i++) {
        const a = p(i, j),
          b = p(i, j + 1),
          c = p(i + 1, j + 1),
          d = p(i + 1, j)
        const align = v => [v[0], v[1], v[2] - k * 30 - 15]
        const bottom = v => [v[0], v[1] - 2.99, v[2]]
        if (!j) {
          const edge = v => [v[0], v[1] - 0.136, v[2] - 0.079]
          quad(front, a, d, edge(d), edge(a))
          quad(front, edge(a), edge(d), bottom(d), bottom(a))
        }
        const slot = abs(abs(0.5 * (a[0] + d[0])) - bank((a[2] + d[2]) * 0.5, a[0] > 0 ? 1 : -1))
        const rill = j < spring(a[0]) && slot < 0.723
        quad(rill ? ice : snow, align(a), align(b), align(c), align(d))
        if (!i) quad(ice, align(a), align(bottom(a)), align(bottom(b)), align(b))
        if (i === n - 1) quad(ice, align(c), align(bottom(c)), align(bottom(d)), align(d))
      }
    for (const a of signs)
      for (let j = 30 * k; j < min(spring(a) + 1, 30 * k + 30); j++) {
        const row = (t, i) => {
          const x = a * bank(t, a) + i * (0.649 + 0.201 * cos(0.716 * t + a))
          const y = lakeGrade(t) - 0.151 - 0.047 * i * i - 0.39 * step(spring(a) - 4, spring(a) + 1, t)
          return [x, y, t - 30 * k - 15]
        }
        for (let i = -1; i < 1; i++) quad(water, row(j, i), row(j + 1, i), row(j + 1, i + 1), row(j, i + 1))
        for (let i of signs) {
          const w = row(j, i),
            t = row(j + 1, i)
          quad(water, w, [w[0], w[1] - 0.526, w[2]], [t[0], t[1] - 0.526, t[2]], t)
        }
      }
    tiles.push({ snow: ground(snow), ice: ground(ice), water: ground(water) })
  }
  return { tiles, front: ground(front) }
})()
export function snowTongue(s, sec) {
  const prior = M,
    y = height(sec.finish) - trackY,
    z = D - s
  const j = floor(sec.end / 10)
  M = identity
  if (j % 3 === 0) {
    const o = glacierTongue.tiles[j / 3]
    draw(o.snow, 0, y, z + 10, 1, 1, 1, 0xcfe8ff, 2.6)
    draw(o.ice, 0, y, z + 10, 1, 1, 1, 0x7098b2, 2.636)
    draw(o.water, 0, y, z + 10, 1, 1, 1, 0x438192, 5.71)
  }
  if (j === 0) draw(glacierTongue.front, 0, y, D - sec.finish, 1, 1, 1, 0x6496b8, 2.636)
  if (j < 2) draw(seaSurface[1], 0, y - 0.62, z, 42, 1.24, 10, 0x079cc8, 2.16)
  M = prior
}

// The glacial valley fans out into small, shaded inlets. Exposed basalt
// and spruce gradually give way to the greener headlands of Glass Bay.
export function glacierLake(s, sec) {
  const u = sec.id === 2 ? -sec.end : sec.u,
    thaw = step(-61, 49, u)
  for (const a of signs) {
    const center = a < 0 ? 5 : 23,
      fromFalls = abs(u - center),
      inBowl = fromFalls < 14
    const w = cos(0.449 * u + 1.23 * a),
      q = sin(0.071 * u + 2.42 * a)
    const x = 15.14 + 3.68 * thaw + 1.57 * q
    const brim = 4.614 + 2.7 * q + 2.31 * w + thaw * 2.442
    const rock = fade(0x63798b, 0x5f6f73, thaw)
    if (u < -11) {
      const top = a > 0 ? -35 : -55
      if (u === top) {
        draw(crag[1], a * 6.933, -0.18, -0.77, 3.449, 2.347, 7.761, rock, 3.45)
        draw(crag[0], a * 6.833, 0.792, -0.512, 3.272, 0.912, 6.218, 0xe2eefd, 2.69)
      } else if (u > top) {
        for (let j = -1; j <= 1; j++) {
          const t = sin(1.38 * j + 0.89 * u + a)
          const xx = a * (6.452 + 0.782 * t),
            size = 0.52 + 0.471 * cos(0.31 * u + j * 0.961)
          draw(crag[0], xx, -0.09, 3.134 * j, 1.951 * size, 1.289 * size, 2.609 * size, rock, 3.45)
          if (t > 0.21)
            draw(crag[0], xx, 0.412 * size, 3.134 * j, 1.611 * size, 0.363 * size, 2.341 * size, 0xd1e8e9, 2.69)
        }
      }
    }
    if (mod(floor(u / 10) + a, 3) === 1) summitMesh(s, a * 36.77, -19, 0, 44, 43.38 + 12.471 * q, 59, u < 23)
    if (!inBowl) {
      const h = max(1.247, brim)
      draw(crag[1], a * x, -1.71, 0, 15.21, 3.941 + h * 2, 19.18, rock, 3.45)
      draw(crag[1], a * x, h - 1.394, 0, 12.687, 3.716, 14.619, fade(0xcde5eb, 0x476548, thaw), u < -19 ? 2.69 : 3.45)
      for (let j = -1; j <= 1; j++) {
        const high = 3.23 + 3.59 * abs(cos(s + j * 1.962))
        if (fromFalls > 17) pine(a * (x + 2.267 * j), h - 1.731, 2.641 * sin(s + j), high, thaw < 0.369 + j * 0.091)
      }
      draw(crag[1], a * (9.638 + 2.79 * thaw), -0.84, 1.27, 6.438, 3.622 + 2.06 * abs(w), 14.234, rock, 3.45)
      if (u < 11) {
        draw(crag[1], a * 8.922, 0.187, -1.06, 4.422, 1.792 + 0.778 * w, 9.541, 0xc1d7df, 2.69)
        if (u < -16) pine(a * 8.671, -0.6, 2.49, 4.671 + 1.64 * w, thaw < 0.349)
      }
    }
    if (u > 0 && fromFalls > 11 && u < 51) {
      for (let j = 0; j < 2; j++) {
        const xx = a * (7.72 + 1.232 * cos(j + s * 1.722)),
          z = j ? 2.72 : -2.16
        const r = 0.723 + 0.462 * cos(0.412 * s + a + j)
        const y = waveY(xx, s - z, time)
        at(xx, y, z, 0.076 * cos(1.24 * time + s), s * j, 0.119 * sin(time + a + s), () => {
          draw(crag[0], 0, -0.046, 0, 1.749 * r, 0.713 * r, 1.651 * r, 0x91c1d4, 2.636)
          draw(crag[0], 0, 0.241 * r, 0, 1.381 * r, 0.284 * r, 1.486 * r, 0xe3f3ff, 2.69)
        })
      }
    }
  }
}

// Closed, thick ribbons turn over their own ledges. One spills directly
// from a hanging glacier. The smaller stream drops into a second bowl.
// Each row gives lateral station, height, half width and half thickness.
function meltStream(side, station, keys) {
  const n = keys.length - 1
  function sample(u) {
    return sampleKeys(keys, clamp(u, 0, n), false)
  }
  function path(u, t) {
    const [x, y, r, d] = sample(u),
      [px, py] = sample(u - 0.016),
      [qx, qy] = sample(u + 0.016)
    const z = cos(t) * r,
      angle = sin(t)
    const shift = 0.098 * sin(z * 3.78 + u * 0.56) + 0.063 * cos(z * 8.16 - u)
    const h = (d * angle + shift * step(0.1, 0.68, abs(angle))) / Math.max(0.0001, Math.hypot(qx - px, qy - py))
    return [x + (qy - py) * h, y - (qx - px) * h, z]
  }
  const body = surface(32, n * 3 + 2, (j, t) => {
    if (!j) return [keys[0][0], keys[0][1], 0]
    if (j === n * 3 + 2) return [keys[n][0], keys[n][1], 0]
    return path((j - 1) / 3, t)
  })
  return { side, station, body, path, n }
}
const meltStreams = [
  meltStream(-1, 5, [
    [21.4, 13.42, 2.3, 0.43],
    [17.36, 13.21, 2.52, 0.447],
    [13.6, 12.94, 2.783, 0.465],
    [11.66, 12.64, 2.929, 0.48],
    [10.81, 12.267, 2.79, 0.454],
    [10.19, 11.53, 2.677, 0.361],
    [9.543, 9.99, 2.592, 0.314],
    [8.871, 7.51, 2.599, 0.326],
    [8.132, 4.41, 2.84, 0.319],
    [7.419, 1.01, 3.17, 0.462],
    [7.166, -0.681, 3.42, 0.624]
  ]),
  meltStream(1, 22, [
    [18.74, 8.67, 1.3, 0.392],
    [15.391, 8.32, 1.663, 0.397],
    [14.17, 7.88, 1.71, 0.334],
    [13.262, 6.978, 1.591, 0.33],
    [12.212, 5.3, 1.751, 0.382],
    [11.72, 4.29, 1.952, 0.524],
    [10.6, 4.01, 2.27, 0.53],
    [9.223, 3.643, 2.463, 0.397],
    [8.479, 2.963, 2.395, 0.373],
    [7.832, 1.802, 2.216, 0.33],
    [7.341, 0.371, 2.463, 0.45],
    [7.12, -0.672, 2.679, 0.59]
  ])
]
function glacierSpillway(a) {
  const direct = a < 0,
    upper = direct ? 12.46 : 7.942
  const rim = direct ? 11.26 : 14.05,
    ledge = direct ? 2.842 : 1.643
  const rock = 0x586978
  draw(crag[1], 23.447, -2.74, 0, 22.54, upper * 2 + 5.57, 25.54, rock, 2.43)
  draw(crag[1], rim + 5.91, 0.274, 0, 12.35, upper * 1.987, 12.833, rock, 3.45)
  draw(crag[0], rim + 4.61, upper - 1.27, 0, 10.562, 2.691, 9.262, 0x65778b, 3.45)
  iceTooth(19.816, upper + 5.918, 0, 7.827, 12.545, 14.643, 3.154 * a)
  draw(crag[1], 19.67, upper + 5.24, 0.348, 9.278, 4.287, 14.321, 0xd6edf7, 2.69)
  for (const b of signs) {
    const h = upper + 1.457 + 0.962 * b
    const x = rim + 1.577 - 0.741 * b,
      z = (4.21 + ledge) * b
    draw(crag[1], x, 1.332, z, 7.23, 2.17 * h, 8.02, rock, 3.45)
    draw(crag[1], x + 0.218, h + 0.944, z, 5.838, 3.72, 6.977, direct ? 0xc3dbea : 0x566f61, direct ? 2.69 : 3.45)
    draw(crag[0], x - 1.068, h * 0.317, z, 7.84, h * 1.114, 7.661, 0x698193, 2.43)
    draw(crag[1], x - 1.52, -0.44, z - 1.523 * b, 6.06, 4.162 + 1.41 * b, 5.77, rock, 3.45)
    if (!direct) {
      pine(x + 0.22, h + 0.51, z - 1.23 * b, 6.7 - 2.1 * b, false)
      pine(x - 1.16, h + 0.84, z + 0.57 * b, 5.11 + 2.13 * b, false)
    }
  }
  if (!direct) {
    draw(crag[1], 13.251, -2.732, 0, 10.244, 12.37, 9.988, rock, 3.45)
    draw(crag[0], 12.249, 2.507, 0, 7.681, 2.364, 6.18, rock, 3.45)
  }
}
export function glacierRunoff() {
  const keep = occlusion,
    group = layer,
    lake = courseAt(D).lake
  for (const { side: a, station, body, path, n } of meltStreams) {
    at(
      0,
      0,
      -station,
      0,
      0,
      0,
      () => {
        glacierSpillway(a)
        draw(body, 0, 0, 0, 1, 1, 1, 0x63a1af, 5.71)
        const v = step(95, 54, lake + station - D)
        if (!v) return
        layer = 2
        for (let j = 0; j < 16; j++) {
          const u = mod(0.69 * time + 0.4377 * j, 1),
            p = sin(PI * u),
            angle = 0.324 + 2.486 * mod(0.681 * j, 1)
          const k = (a < 0 ? 4 : 2) + u * (a < 0 ? n - 4 : n - 2)
          const [x, y, z] = path(k, angle)
          const l = 0.711 + 0.628 * u
          occlusion = 1 - (1 - keep) * p * 0.387
          at(x - 0.071, y, z, 0, 0, -0.43 + 0.213 * u, () => {
            draw(softPuff, 0, 0, 0, 0.207 * v * p, l * v * p, 0.267 * v * p, 0xbce5ef, 5.71)
          })
        }
        for (let bowl = 0; bowl < (a < 0 ? 1 : 2); bowl++) {
          const x0 = bowl ? 11.92 : 7.161,
            y0 = bowl ? 4.313 : 0.026,
            span = bowl ? 1.92 : a < 0 ? 3.27 : 2.488
          const count = bowl ? 13 : 28,
            k = bowl ? 0.652 : 1
          for (let j = 0; j < count; j++) {
            const u = mod(time * (0.911 + 0.207 * sin(j)) + 0.817 * j + 0.31 * bowl, 1)
            const rise = 4 * u * (1 - u),
              p = k * v * rise
            const z = sin(2.428 * j) * span + 0.219 * cos(j * 3.131 + time * 0.74)
            const x = x0 + k * (0.409 * sin(j * 0.884) - 1.639 * u)
            const y = y0 + (bowl ? 0 : waveY(x * a, lake + station - z, time))
            layer = group
            occlusion = keep
            const r = p * (0.7 + 0.31 * sin(12.45 * j))
            draw(pebble, x, y - 0.016, z, 0.813 * r, 0.119 * r, 1.193 * r, 0x91bfc4, 1.805)
            draw(gem, x - 0.263, y + 0.913 * p, z - 0.158, 0.082 * p, 0.136 * p, 0.086 * p, 0xe6fbff, 1.805)
            if (j % 2 === 0) {
              layer = 2
              occlusion = 1 - (1 - keep) * p * 0.588
              draw(softPuff, x, y + 0.638 * p + 0.61 * u, z, 2.291 * k, 1.247 * k + p, 2.263 * k, 0xd0ebf0, 8.31)
            }
          }
        }
        layer = 2
        for (let j = 0; j < 7; j++) {
          const u = mod(j * 0.733 + time * 0.737, 1),
            p = sin(PI * u)
          occlusion = 1 - (1 - keep) * v * p * 0.277
          draw(
            softPuff,
            7.052 - 2.42 * u,
            0.263 + 0.638 * u,
            2.541 * sin(j * 3.816),
            3.217,
            1.144 + 0.624 * u,
            2.844,
            0xc9f1ee,
            8.31
          )
        }
        occlusion = keep
        layer = group
      },
      a,
      1,
      1
    )
  }
}
