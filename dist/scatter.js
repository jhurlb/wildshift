'use strict'
import { releaseGas } from './volumes.js'
import {
  H,
  PI,
  W,
  abs,
  at,
  cam,
  cos,
  draw,
  exp,
  half,
  max,
  min,
  mix,
  pow,
  roadFrame,
  rod,
  sin,
  sphere,
  step
} from './render.js'
import { cloudPuff, loft, pebble, softPuff, surface } from './models.js'
import { fleck } from './worldModels.js'
import { height, mod, tilt } from './route.js'
import { boreLevel } from './surf.js'
import { drawPieces, pieceCenter } from './deflection.js'
// The impact and the chase camera have different frames on a curve.
// Aim only the lightest pieces at the margins of the lens. The trajectory
// between them stays in 3D and is occluded by the rider and equipment.
function sprayFrame() {
  const f = cos(cam.pitch),
    s = sin(cam.pitch),
    c = cos(cam.roll),
    r = sin(cam.roll)
  const tan = Math.tan(cam.fov * 0.5),
    aspect = W / H,
    b = roadFrame(D),
    scratch = {}
  return {
    unit: tan * min(aspect, 1),
    point(x, y, d) {
      const u = x * aspect * tan * d,
        v = y * tan * d,
        h = -r * u + c * v
      const right = cam.x + c * u + r * v,
        back = cam.z - f * d - s * h
      const px = b.x + b.c * right + b.s * back,
        pz = b.c * back - b.s * right
      // Invert the bend at the target, not the centre of the course.
      let z = pz,
        dx
      for (let i = 0; i < 2; i++) {
        const a = roadFrame(D - z, scratch)
        dx = (px - a.x) / a.c
        z = pz + a.s * dx
      }
      return [dx, cam.y + f * h - s * d, z]
    }
  }
}

// Cup the two vanes around a curved shaft. A tear opens near the tip
// of the broad vane. The quill and the barbs turn with the same mesh.
const flightVane = surface(12, 24, (i, t) => {
  const f = i / 24,
    h = cos(t),
    fluff = sin(PI * f),
    spread = pow(max(0, fluff), 0.436)
  const tear = (i === 9 || i === 17 ? 0.46 : i === 13 ? 0.27 : 0) * pow(abs(h), 3) * (h < 0 ? 1 : 0.3)
  const side = spread * h * (h < 0 ? 0.077 : 0.047) * (1 - 0.29 * f) * (1 - tear)
  const z = 0.021 - 0.104 * f * f
  return [0.0079 * spread * sin(t) - 0.186 * abs(side), f * 0.395 - 0.148 + 0.562 * abs(side), z + side]
})
function looseFeather(hawk, j) {
  const dark = j % 4 < 2,
    quill = dark ? 0xfbd5a6 : 0xcb9966
  const base = hawk ? (dark ? 0x553530 : j % 3 ? 0xd99451 : 0xffe8c0) : dark ? 0x435369 : 0xfffbef
  draw(flightVane, 0, 0, 0, 1, 1, 1, base, 5.375)
  let p = [0, -0.237, 0.024]
  for (let k = 0; k < 4; k++) {
    const f = k * 0.31,
      v = [0, f * 0.395 - 0.148, 0.021 - 0.104 * f * f]
    rod(p, v, 0.014 - 0.003 * k, quill, 0.73, 6, 3.02)
    p = v
  }
}
function powderBurst(q, t) {
  if (t <= 0 || t > 0.543) return
  const snowman = q.kind === 'snowman',
    heavy = snowman || q.kind === 'snowFir'
  const f = t / 0.543,
    rise = 1 - exp(-14 * t),
    scale = snowman ? 1 : heavy ? 0.848 : 0.76
  // The first cloud forms around the base. A pair of slower wings
  // rolls out from the shoulders, leaving the landing visible.
  for (let j = 0; j < (heavy ? 5 : 3); j++) {
    const a = j === 0 ? 0 : j % 2 ? -1 : 1,
      u = mod(0.597 * j + q.nose * 0.437, 1),
      v = mod(0.733 * j + q.nose * 0.27, 1)
    const b = max(0, t - (j > 2 ? 0.047 : 0.009))
    if (!b) continue
    const spread = 1 - exp(-11.4 * b),
      size = scale * (1.27 + 2.66 * spread)
    const z = q.d - q.nose - 0.44 * rise - t * (4.88 - 5.4 * t) + 0.38 * v
    const x = q.x + a * (0.37 + (1.14 + 0.782 * v) * rise + 1.124 * t)
    const y = height(D - z) - trackY + (j > 2 ? 1.467 : 0.329) + scale * (0.735 + 0.66 * u) * spread
    occlusion = 1 - (a ? 0.774 : 0.594) * step(0, 0.047, b) * step(0.516, j ? 0.168 : 0.071, t)
    if (occlusion < 1) releaseGas(x, y, z, size * (j ? 1.06 : 1.568), size * (j ? 0.939 : 0.68), size, f, u, v)
  }
  for (let j = 0; j < 32; j++) {
    const u = mod(0.594 * j + 0.129 * q.h.s, 1),
      v = mod(0.371 * j + 0.426 * q.h.s, 1),
      a = j % 2 ? 1 : -1
    const life = 0.286 + 0.242 * v
    if (t >= life) continue
    const x = q.x + a * (0.24 + 0.526 * v + rise * (1.41 * u + 0.317) + t * 3.01 * u)
    const z = q.d - q.nose + 0.55 * t - v * (0.26 + 1.827 * rise)
    const y = height(D - z) - trackY + 0.116 + 0.949 * u + scale * t * (2.4 + 7.69 * v - 13.2 * t)
    const w = 0.037 + 0.168 * u
    occlusion = 1 - 0.961 * step(life, life * 0.627, t)
    at(x, y, z, j + 7 * t, 6.37 * t, u + t * 5, () => draw(softPuff, 0, 0, 0, w * 1.43, w, w * 1.13, 0xe5f5ff, 8.352))
  }
}

// Clumps travel all the way to the glass. A few compress on contact,
// break into granules and slip down the edge before blowing away.
function snowOnLens(q, t, eye) {
  for (let j = 0; j < 18; j++) {
    const u = mod(q.nose * 0.1297 + j * 0.657, 1),
      v = mod(0.2567 * q.nose + 0.427 * j, 1)
    const a = (j % 2 ? 1 : -1) * q.side
    const start = 0.008 + 0.075 * v,
      hit = 0.159 + 0.137 * u
    const f = (t - start) / (hit - start)
    if (f <= 0) continue
    const stick = j < 3,
      slip = max(0, t - hit)
    if (stick ? slip > 0.428 : f > 1.126) continue
    const pop = step(0, 0.037, slip)
    const d = stick ? 0.364 : 0.65 + 0.369 * u
    const edge = a * (0.668 + 0.287 * u + 0.48 * slip * slip)
    const y0 = j < 2 ? 0.077 + 0.409 * v : j < 4 ? -0.573 + 0.275 * v : v * 1.47 - 0.74
    const fall = slip * (0.266 + 0.432 * v + 1.9 * slip)
    const [x, y, z] = eye.point(edge, y0 - fall, d)
    const g = stick ? min(f, 1) : f,
      arc = g * (1 - g)
    const w = d * eye.unit * (stick ? 0.164 + 0.121 * v : 0.064 + 0.099 * v) * (1 + 0.46 * pop)
    const from = q.x + a * (0.238 + 0.426 * u)
    const y1 = height(D) - trackY + 1.182 + 0.846 * v
    occlusion =
      1 - (stick ? 0.928 : 0.959) * step(0, 0.31, g) * (stick ? step(0.399, 0.153, slip) : step(1.1, 0.973, g))
    const flat = step(0.79, 1, g)
    at(
      mix(from, x, g) + a * 0.916 * arc,
      mix(y1, y, g) + 2.73 * arc,
      mix(q.d - q.nose, z, g),
      mix(1.837 * g, -cam.pitch, flat),
      0.94 * sin(j + 5 * g) * (1 - flat),
      a * (u * 4 + 3.562 * g),
      () => {
        const depth = w * (1 - 0.583 * pop)
        draw(stick ? cloudPuff : softPuff, 0, 0, 0, w * 1.37, w, depth, 0xe9f7ff, 8.352)
        if (!stick) return
        for (let k = 0; k < 22; k++) {
          const angle = 2.39996 * k,
            jitter = sin(7.531 * k + 52 * u)
          const spread =
            k < 7 ? 0.426 + 0.14 * jitter + 0.04 * pop : 0.549 + (0.188 + 0.143 * jitter) * (0.4 + 1.76 * pop)
          const size = w * (k < 7 ? 0.533 + 0.137 * jitter : 0.091 + 0.057 * jitter)
          draw(
            softPuff,
            sin(angle) * spread * w * 1.167,
            cos(angle) * spread * w,
            depth * 0.215,
            size,
            size * 1.24,
            size * 0.734,
            k % 2 ? 0xffffff : 0xe2efff,
            8.352
          )
        }
      }
    )
  }
}
function wingScatter(q, t, eye) {
  const { h } = q,
    hawk = h.id === 1 || h.chapter === 7
  const y0 = hawk ? 1.369 : h.id === 9 ? 1.7 + boreLevel(q.x, q.d - q.nose) : 1.884
  const total = hawk ? 28 : 22
  for (let j = 0; j < total; j++) {
    const u = mod(q.nose * 0.3471 + j * 0.618, 1),
      v = mod(0.1547 * q.nose + 0.417 * j, 1)
    const a = j % 2 ? 1 : -1
    const f = (t - 0.041 * v) / (0.183 + 0.236 * u)
    if (f <= 0 || f > 1.09) continue
    const near = j < 8,
      d = 0.973 + 0.874 * v
    const [x, y, z] = eye.point(a * (near ? 0.562 + 0.423 * u : 1.446 + 0.971 * v), v * 1.46 - 0.792, d)
    const arc = f * (1 - f),
      w = (near ? 1.06 : 0.761) * min(1.26, eye.unit * 2.23) * (0.68 + 0.432 * u)
    // A lofted vane first cups the air, then stalls and rolls flat.
    const beat = j * 1.7 + f * (8.27 + 2.1 * v)
    // The rider's wake entrains the spray after the initial burst.
    // Carry its centre with a dodge so the vanes split around the
    // view instead of sweeping across the newly selected lane.
    const drift = step(0.16, 0.813, f)
    const wake = mix(q.x, cam.x, drift)
    const px = mix(wake + a * (0.184 + 0.491 * u), x, f) + arc * (a * (near ? 1.04 : 2.16) + sin(beat))
    const py =
      mix(y0 + (u - 0.5) * 0.624, y, f) + arc * (0.963 + 3.773 * u + 1.797 * sin(j * 3.719) + 0.331 * sin(beat))
    const pz = mix(q.d - q.nose - v, z, f)
    occlusion = 1 - 0.984 * step(0, 0.13, f) * step(1.074, 0.937, f)
    at(
      px,
      py,
      pz,
      0.32 * cos(beat),
      half + 0.859 * sin(beat),
      j + f * (6.76 + 2.34 * u),
      () => looseFeather(hawk, j),
      w
    )
  }
}
function mistOnLens(q, t, eye) {
  const bubbles = q.kind === 'jelly'
  for (let j = 0; j < (bubbles ? 16 : 29); j++) {
    const u = mod(q.nose * 0.167 + j * 0.618, 1),
      v = mod(0.178 * q.nose + 0.467 * j, 1)
    const roll = mod((q.nose + 0.755 * j) * (0.452 * j + 3.86), 1)
    const f = (t - (bubbles ? 0.096 : 0.064) - 0.119 * roll) / (0.291 + 0.221 * u)
    if (f <= 0 || f >= 1) continue
    const a = j % 2 ? 1 : -1,
      d = 0.812 + 0.303 * v
    const drift = step(0.53, 1, f)
    const edge = a * (0.483 + 0.226 * u + 0.142 * roll + (bubbles ? 0.26 : 0.437) * drift)
    const [x, y, z] = eye.point(edge, 1.372 * v - 0.694 + 0.238 * (roll - 0.5) + drift * (bubbles ? 0.463 : -0.236), d)
    const size = d * eye.unit * (bubbles ? 0.086 + 0.177 * u : 0.019 + 0.063 * roll)
    occlusion = 1 - (bubbles ? 0.975 : 0.855) * step(0.01, 0.412, f) * step(1, 0.832, f)
    const approach = 1 - (1 - f) * (1 - f)
    const py =
      mix(bubbles ? 1.369 : 0.839, y, approach) + approach * (1 - approach) * (bubbles ? 0.667 : 2.479 + 1.422 * u)
    const px = mix(q.x + 0.36 * a, x, approach) + 0.261 * sin(u + f * 8.36) * f * (1 - f)
    const pz = mix(q.d - q.nose, z, approach)
    at(px, py, pz, 0, 0, bubbles ? 0 : -a * (0.564 + 2.1 * f), () => {
      draw(
        bubbles ? cloudPuff : softPuff,
        0,
        0,
        0,
        size,
        size * (bubbles ? 1 : 1.918 - 0.71 * roll),
        size,
        0xe4fbff,
        8.39
      )
      if (!bubbles && j % 3 === 0)
        draw(softPuff, 0, -size * 0.932, 0, size * 0.358, size * 0.441, size * 0.36, 0xffffff, 8.39)
    })
  }
}
export function impactSpray(q, t) {
  if (t <= 0 || t > 0.746) return
  const old = occlusion,
    pass = layer,
    light = animalPass
  // A turning feather has solid front and back faces. Keep depth
  // writes on for the vane and quill, even when fading at the edge.
  layer = q.kind === 'bird' ? 1 : 2
  switch (q.kind) {
    case 'snowman':
    case 'snowFir':
    case 'snowBank':
      powderBurst(q, t)
      if (q.kind === 'snowman') snowOnLens(q, t, sprayFrame())
      break
    case 'bird':
      animalPass = 16
      wingScatter(q, t, sprayFrame())
      break
    case 'fire':
    case 'well':
    case 'jelly':
      mistOnLens(q, t, sprayFrame())
      break
  }
  occlusion = old
  layer = pass
  animalPass = light
}

// The two pieces in the front corners of the tray are already in the
// model. Carry their stems and paint with them and keep the rest of
// the load on the far side of the rider.
const fruitLeaf = loft(
  [
    [0, 0],
    [0.022, 0.004, 0.012, 0.001],
    [0.056, 0.003, 0.017, -0.005],
    [0.098, 0, 0, -0.024]
  ],
  9,
  0.029
)
const citrus = surface(20, 18, (i, a) => {
  const u = (PI * i) / 18,
    p = sin(u),
    r = 0.499 * p * (1 + 0.023 * sin(6 * a) * cos(u))
  const height = 0.5 - 0.056 * exp(-27 * p * p)
  return [sin(a) * r, -cos(u) * height, cos(a) * r]
})
export function passingFruit(q, n, parts, t) {
  const a = n === 8 ? -1 : 1,
    stem = q.h.chapter === 11
  const fruit = parts.find(p => p.mesh === sphere || p.mesh === fleck || p.mesh === pebble)
  const [x, y, z] = pieceCenter(fruit),
    pitch = tilt(q.nose)
  const age = t / (a > 0 ? 0.362 : 0.292)
  if (age > 1.084) return
  const frame = sprayFrame(),
    d = (stem ? 1.198 : 1.038) * max(1, 0.409 / frame.unit)
  const [px, py, pz] = frame.point(a * (0.687 + 0.341 * step(0.892, 1.074, age)), a > 0 ? -0.276 : 0.054, d)
  const arc = age * (1 - age)
  const fade = occlusion,
    light = animalPass
  occlusion = step(0.978, 1.084, age)
  if (age > 0.038) animalPass = 16
  const bx = q.x + x,
    by = height(q.nose) - height(q.d) + cos(pitch) * y - sin(pitch) * z
  const bz = q.d - q.nose + sin(pitch) * y + cos(pitch) * z
  at(
    mix(bx, px, age) + a * 1.996 * arc,
    mix(by, py, age) + 5.211 * arc,
    mix(bz, pz, age),
    pitch + 13.391 * t,
    -a * 11.65 * t,
    -a * t * 9.384,
    () => {
      at(-x, -y, -z, 0, 0, 0, () => drawPieces(parts, age > 0.038 ? fruit.mesh : null, citrus))
      const unfold = step(0.064, 0.321, age)
      if (!unfold) return
      const tip = stem ? [0.056, 0.162, 0] : [0.021, 0.136, 0.006]
      if (!stem) rod([0, 0.095, 0], tip, 0.014 * unfold, 0x61522e, 0.787, 7)
      at(...tip, 0.511, a * 0.587, -1.215, () => draw(fruitLeaf, 0, 0, 0, 1, 1, 1, 0x5f8d29, 5.37), unfold)
    }
  )
  occlusion = fade
  animalPass = light
}
