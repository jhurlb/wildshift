'use strict'
import {
  PI,
  TAU,
  abs,
  cam,
  clamp,
  cos,
  draw,
  fade,
  floor,
  gem,
  geomDetail,
  half,
  items,
  lathe,
  max,
  mesh,
  min,
  mix,
  pal,
  rgb,
  sin,
  sqrt,
  step,
  tri
} from './render.js'
import { LANE, height, mod, runState, section, skyState, speedAt, timeAt } from './route.js'
import { seaGlass, shieldGlass, waveY } from './dynamics.js'
import { runner } from './rider.js'
import { boreLevel } from './surf.js'
// Each shower has a position on the route. Its edge advances gradually
// across the track, so a clearing can be visible before we reach it.
export const weatherBand = (() => {
  // Rain at the core, centre, half width (fractions of this stretch),
  // prevailing crosswind in m/s and strength of a distant thunder roll.
  const coast = [
    [0.43, 0.727, 0.205, -2.27, 0],
    [0, 0.5, 0.31, 2.4, 0],
    [0, 0.595, 0.316, -2.73, 0],
    [0.96, 0.463, 0.384, 3.21, 0.91],
    [0, 0.64, 0.212, -1.62, 0],
    [0, 0.5, 0.3, 0, 0],
    [0.67, 0.648, 0.327, -3.3, 0.47],
    [0.81, 0.371, 0.333, 2.84, 0.69],
    [0, 0.5, 0.31, 1.69, 0],
    [0.58, 0.318, 0.232, -2.348, 0]
  ]
  const interior = [
    [0.39, 0.715, 0.233, 2.13, 0],
    [0, 0.49, 0.29, -1.91, 0],
    [0.89, 0.563, 0.392, -2.94, 0.73],
    [0.52, 0.364, 0.32, 1.96, 0],
    [0.67, 0.624, 0.355, -3.17, 0.55],
    [0, 0.47, 0.29, 3.36, 0],
    [0, 0.61, 0.34, -3.59, 0],
    [0, 0.39, 0.32, 2.7, 0],
    [0.41, 0.583, 0.326, -1.88, 0],
    [0, 0.564, 0.294, 3.81, 0],
    [0, 0.342, 0.361, -2.4, 0],
    [0.99, 0.407, 0.392, -3.38, 0.94]
  ]
  const band = (s, front) => step(front.width, 0.347 * front.width, abs(s - front.centre))
  function sample(s, sec) {
    const { start, len, round, track, finish, wild } = sec,
      id = wild ? sec.index : sec.id
    const [peak, mid, span, drift, storm] = (wild ? interior : coast)[id]
    const phase = round * 2.748 + id * 1.72 + (wild ? 3.7 : 0)
    const variation = round ? sin(phase) : 0
    const target = start + len * (mid + 0.083 * variation)
    const width = len * span * (1 - 0.114 * variation)
    const centre = target + 29 * Math.tanh((elapsed - timeAt(target)) * 0.053)
    const edge = step(0, 73, s - start) * step(0, 84, finish - s)
    const spanEdge = max(84, 0.114 * len)
    const join = step(0, spanEdge, s - start) * step(0, spanEdge, finish - s)
    const strength = peak * (1 - 0.37 * max(0, variation))
    const front = { start, finish, centre, width, strength }
    const core = band(s, front)
    const cold =
      step(track.summit - (wild ? 284 : 139), track.summit + 28, s) *
      step(track.lake + (wild ? 257 : 42), track.lake - (wild ? 71 : 152), s)
    const snowLine = wild && id === 10 ? 0.16 : 1
    const flurry = core * join * cold * snowLine
    const snow = 0.137 * cold + 0.747 * flurry
    // The last ice and the first stand of firs share a thaw. Advance
    // the deck over the fjord so the sleet never starts under blue sky.
    const melt = wild ? (s - track.lake) / speedAt(track.lake) : -4
    const thaw = step(-2.83, -0.083, melt) * step(4.07, 1.32, melt)
    const sleet = step(0, 0.747, melt) * step(1.86, 0.708, melt)
    // A short drizzle and a downpour both fall from a closed cloud deck.
    // Let its leading edge arrive a few seconds before the first drops.
    // Use the course distance, including at high speed, for the trailing edge.
    const apron = min(0.147 * len, 0.67 * width)
    const cap = strength ? (0.916 + 0.084 * strength) * join : 0
    // Wind-driven cloud over the Root Sound canopy stays through the
    // squall on later laps even if the core of the shower arrives early.
    const progress = (s - start) / len
    const squall = wild && id === 2 ? step(0.576, 0.716, progress) * step(0.997, 0.886, progress) : 0
    const wintry = max(0.126 * cold + 0.845 * step(0, 0.578, flurry), 0.938 * thaw)
    const ceiling = d => max(wintry, 0.957 * squall, cap * step(width + apron, 0.98 * width, abs(d - centre)))
    front.cover = ceiling(s)
    front.ahead = ceiling(s + 0.644 * apron)
    front.behind = ceiling(s - 0.644 * apron)
    front.snowfall = snow
    front.sleet = sleet
    const falling = step(0.781, 0.916, front.cover)
    const drops = core * strength * (1 - cold)
    front.rain = clamp(max(drops * join, 0.516 * squall) + sleet * 0.265) * falling
    // Keep the original surface water profile used by steering. Airborne
    // precipitation can arrive later and leave the ground wet behind it.
    const damp =
      strength * edge * step(-width, -0.34 * width, s - centre) * step(1.38 * width, 0.17 * width, s - centre)
    const runoff = wild && id === 8 ? step(251, 88, s - start) * step(0, 103, s - start) : 0
    const settled = cold * (0.137 + core * 0.747 * snowLine)
    front.wet = max(
      clamp(drops * edge + runoff * 0.265),
      0.64 * damp,
      settled * 0.52,
      wild && id === 10 ? 0.26 * edge : 0
    )
    front.gust = (0.66 + 0.234 * sin(time * 0.837 + phase) + 0.103 * cos(time * 2.24 + phase)) * (0.62 + 0.38 * core)
    front.wind = drift * (0.63 + 0.88 * front.gust)
    // A broad glow on the underside of heavy clouds, followed by the
    // delayed low rumble. No screen flash or abrupt change of exposure.
    const eta = (s - centre + 0.312 * width) / speedAt(centre)
    front.glow = storm * front.rain * step(-1.08, 0, eta) * step(1.89, 0.09, eta)
    front.echo = eta - (1.873 + 0.417 * cos(phase))
    front.thunder = storm * strength
    front.side = 0.568 * cos(phase * 0.53)
    return front
  }
  function light(w, front, s) {
    const { cover, glow } = front
    const gradient = (height(s + 6) - height(s - 6)) / 12
    w.storm = [cover, glow * (1 - w.day) * (front.side < 0 ? -1 : 1), gradient]
    // Disc visibility is distinct from the broad ambient light. The sun
    // disappears into cloud first. Street lights keep their day/night clock.
    w.deck = [front.ahead, front.behind, 1 - step(0.077, 0.651, cover)]
    w.front = front
    if (!cover || w.submerged > 0.01) return
    const day = w.day,
      night = 1 - day,
      flash = glow * night
    const shade = cover * (0.83 + 0.17 * cover)
    const core = step(0.288, 0.967, max(front.rain, 0.813 * front.snowfall))
    const breeze = fade(0x142038, 0x607488, day)
    const heavy = fade(0x122036, 0x405368, day)
    pal.sky = fade(pal.sky, fade(breeze, heavy, core), shade)
    const grey = fade(0x374966, fade(0xb5c6cf, 0x93a8b7, core), day)
    pal.haze = fade(pal.haze, fade(grey, 0xc09485, 0.36 * w.gold), 0.92 * shade)
    const direct = fade(0x233047, 0x344456, day)
    pal.light = fade(fade(pal.light, direct, shade), 0xd5e7ff, flash * 0.128)
    w.airData[2] *= w.deck[2]
    // Recycle direct light into broad skylight, keeping the rider, faces
    // and the shaded side of obstacles readable under the cloud base.
    const fill = rgb(fade(0x526785, 0xb4cbd9, day))
    const floor = rgb(fade(0x29354d, 0x7f8080, day))
    const frost = front.snowfall * 0.59
    for (let j = 0; j < 3; j++) {
      w.hemi[j] = mix(w.hemi[j], fill[j], shade) + flash * 0.056
      w.ground[j] = mix(w.ground[j], mix(floor[j], fill[j], frost), shade)
    }
  }

  // Rasterize the roofs of near, solid meshes onto a half-metre grid.
  // This covers moving vehicles, side routes, overpasses and canopies
  // without a second GPU pass or a duplicate map of the level.
  const cols = 53,
    rows = 89,
    roof = new Float32Array(cols * rows),
    floorY = new Float32Array(rows)
  let first = 0
  function shelters() {
    first = floor(D * 2) * 0.5 - 6
    roof.fill(-500)
    // Use the same two endpoints as each ten-metre road or water tile.
    // This keeps a contact on its face even at a change in gradient.
    let tile = floor(first / 10) * 10,
      y0 = height(tile) - trackY,
      y1 = height(tile + 10) - trackY
    for (let j = 0; j < rows; j++) {
      const s = first + j * 0.5
      if (s >= tile + 10) {
        tile += 10
        y0 = y1
        y1 = height(tile + 10) - trackY
      }
      floorY[j] = mix(y0, y1, (s - tile) * 0.1)
    }
    for (let o of items) {
      if (o.openSurface || !o.casters || o === shieldGlass || o === seaGlass) continue
      const a = o.u,
        p = o.weatherBox
      for (let k = 0; k < o.casters; k += o.stride) {
        const g = a[k + 15]
        if (g < 0 || (g > 2 && g < 2.43) || g >= 8) continue
        const x = a[k + 3] + p[0] * a[k] + p[1] * a[k + 1] + p[2] * a[k + 2]
        const w = p[3] * abs(a[k]) + p[4] * abs(a[k + 1]) + p[5] * abs(a[k + 2])
        if (w < 0.206 || abs(x) > 13.5 + w) continue
        const z = D - first - a[k + 11] - p[0] * a[k + 8] - p[1] * a[k + 9] - p[2] * a[k + 10]
        const d = p[3] * abs(a[k + 8]) + p[4] * abs(a[k + 9]) + p[5] * abs(a[k + 10])
        if (d < 0.196 || z + d < -0.37 || z - d > 44.37 || d * w < 0.192) continue
        const top =
          a[k + 7] +
          p[0] * a[k + 4] +
          p[1] * a[k + 5] +
          p[2] * a[k + 6] +
          p[3] * abs(a[k + 4]) +
          p[4] * abs(a[k + 5]) +
          p[5] * abs(a[k + 6])
        const h = top - floorY[clamp(Math.round(2 * z), 0, rows - 1)]
        if (h < 1.18 || h > 33.5) continue
        const x0 = max(0, floor(2 * (x - w) + 26)),
          x1 = min(cols - 1, Math.ceil(2 * (x + w) + 26))
        const z0 = max(0, floor(2 * (z - d))),
          z1 = min(rows - 1, Math.ceil(2 * (z + d)))
        for (let j = z0 * cols; j <= z1 * cols; j += cols)
          for (let i = j + x0; i <= j + x1; i++) if (top > roof[i]) roof[i] = top
      }
    }
    let blocked = 0
    for (let j = -5; j <= 5; j++)
      for (let i = -2; i <= 2; i++) {
        const t = Math.round((D - first) * 2) + j
        if (roof[t * cols + 26 + Math.round(runner.x * 2) + i] > floorY[t] + 2.13) blocked++
      }
    return blocked / 55
  }

  // Equal-area, stable samples. The camera's station only selects the
  // copy in view. The fall phase, crosswind and impact stay in world space.
  const particles = (() => {
    let n = 411029
    const rand = () => ((n = (Math.imul(n, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
    return Array.from({ length: 789 }, () => ({
      station: rand() * 42,
      x: rand() * 24 - 12,
      phase: rand(),
      rate: rand(),
      size: rand(),
      gate: rand()
    }))
  })()
  const drop = (() => {
    const data = []
    for (let i = 0; i < 4; i++) {
      const p = j => [0.5 * sin(j * half), -0.044, 0.5 * cos(j * half)]
      tri(data, p(i), p(i + 1), [0, 0.5, 0])
      tri(data, p(i + 1), p(i), [0, -0.5, 0])
    }
    return mesh(data)
  })()
  const ring = lathe(
    [
      [0, 0.418],
      [0.5, 0.457],
      [0.06, 0.5],
      [-0.5, 0.46],
      [0, 0.418]
    ],
    11
  )
  const crown = (() => {
    const data = []
    for (let j = 0; j < 5; j++) {
      const a = (j * TAU) / 5,
        u = sin(a),
        v = cos(a),
        h = 0.49 + 0.44 * sin(j * 2.54)
      const m = [0.296 * u, 0, 0.296 * v],
        n = [0.58 * u, h, 0.58 * v]
      const left = [0.474 * u + 0.076 * v, h * 0.56, 0.474 * v - 0.076 * u],
        right = [0.474 * u - 0.076 * v, h * 0.56, 0.474 * v + 0.076 * u]
      const back = [0.381 * u, h * 0.49, 0.381 * v]
      tri(data, m, left, right)
      tri(data, left, n, right)
      tri(data, m, back, left)
      tri(data, left, back, n)
      tri(data, n, back, right)
      tri(data, right, back, m)
    }
    return mesh(data)
  })()
  const plane = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0],
    skew = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]
  // The rails stand above the slabs, ties and ballast. Locate a drop by
  // its fixed impact point on the same ten-metre bay as railFittings.
  function trackSurface(x, s, sec, slope) {
    const station = floor(s * 0.1) * 10 + 5,
      u = station - sec.start
    const lane = clamp(Math.round(x / LANE), -1, 1)
    const offset = abs(x - lane * LANE),
      steel = abs(offset - 0.799)
    // Project the world-space intersection onto the tilted support.
    const scale = sqrt(1 + slope * slope),
      pitch = slope / scale
    if (steel < 0.087) return scale * (steel < 0.0365 ? 0.2885 : steel < 0.066 ? 0.2745 : 0.1675)
    if (
      lane <= 0 &&
      offset < 0.675 &&
      u % 120 < 80 &&
      sec.finish - station > 30 &&
      abs(mod(s + 0.1265 * pitch, 2) - 1) < 0.992
    )
      return scale * 0.1265
    const tie = abs(mod(s + 0.094 * pitch, 10 / 12) - 5 / 12)
    return scale * (offset < 1.205 && tie < 0.1425 ? 0.094 : 0.0355)
  }
  function shower() {
    const w = skyState,
      f = w.front
    if (!f) return
    const snow = f.snowfall
    if (w.submerged > 0.005 || (!runState.expedition && section(D).id === 5) || max(snow, f.rain) < 0.007) {
      w.shelter = 0
      return
    }
    const sec = section(D),
      water = sec.wild ? sec.wild.water : sec.id === 3 || sec.id === 9
    const bore = water && !runState.expedition && sec.id === 9
    const flight = sec.id === 1,
      impact = water || (!flight && (!runState.expedition ? sec.id !== 2 : sec.index < 9 || sec.index === 11))
    const roadway = !runState.expedition && sec.id === 0
    const old = M,
      prior = occlusion,
      level = layer
    w.shelter = shelters()
    layer = 2
    const count = 264 + geomDetail * 525
    const tint = fade(pal.haze, 0xd1e5f0, 0.23 + 0.24 * w.day)
    const frost = fade(0x8ea7c2, 0xfaffff, 0.21 + 0.74 * w.day)
    // Keep snow drifting over the same mountain across ride boundaries.
    const drift = runState.expedition ? 1.69 : -1.28
    const wet = w.rain,
      centreBand = band(D, f),
      gradient = f.strength * step(0.012, 0.128, wet)
    const levelAt = bore ? boreLevel : (x, z) => waveY(x, D - z, time)
    for (let i = 0; i < count; i++) {
      const p = particles[i],
        s = first + mod(p.station - first, 42),
        z = D - s
      const depth = (s - first) * 2,
        row = Math.round(depth),
        lo = floor(depth)
      const density = max(0, wet + (band(s, f) - centreBand) * gradient)
      const frozen = p.gate < snow
      const amount = frozen ? snow : density
      if (amount < p.gate) continue
      const power = step(p.gate, p.gate + 0.083, amount) * step(36, 24, -z) * step(-5, -2, -z) * clamp(count - i)
      if (!power) continue
      const rate = frozen ? 0.068 + 0.116 * p.rate : 1.032 + 0.423 * p.rate
      const t = mod(time * rate + p.phase, 1)
      const x = frozen
        ? mod(12 + p.x + time * drift + 0.291 * sin(time * 0.89 + p.station * 0.432), 24) - 12
        : p.x - (1 - t) * f.wind
      if (abs(x) > 12.7) continue
      const lid = roof[row * cols + 26 + Math.round(2 * x)]
      const h = mix(floorY[lo], floorY[lo + 1], depth - lo)
      const track = roadway ? trackSurface(p.x, s, sec, 2 * (floorY[lo + 1] - floorY[lo])) : 0
      const base = h + (roadway ? track : 0.027)
      const air = flight ? 18 : 0
      const y = base + (1 - t) * (13.86 + air) - air * 0.718
      const near = step(0.88, 3.7, sqrt((x - cam.x) ** 2 + (z - cam.z) ** 2))
      if (frozen) {
        const r = (0.019 + 0.046 * p.size) * power
        if (y > lid + r && near) {
          occlusion = 1 - (1 - prior) * (0.39 + 0.39 * p.rate) * near
          draw(gem, x, y, z, r, r * (0.67 + 0.51 * p.rate), r * 0.83, frost, -0.73)
        }
      } else {
        const width = (0.013 + 0.013 * p.size) * (1 + 0.62 * step(3, 21, -z))
        const length = (0.154 + 0.173 * p.rate) * (1 - 0.59 * f.sleet)
        // Away from contact a falling drop is independent of wave height.
        const surface = water && y < h + (bore ? 4.4 : 0.36) ? h + levelAt(x, z) : base
        if (y > lid + length * 0.5 && y > surface + length * 0.5 && near) {
          occlusion = 1 - (1 - prior) * power * (0.36 + 0.18 * p.size) * near
          // Short exposure along the actual relative velocity. The drop
          // centre is still at a fixed station as we fly past it.
          skew[1] = -f.wind / (13.86 * rate)
          skew[9] = -min(2.42, (speed * 0.647) / (13.86 * rate))
          skew[3] = x
          skew[7] = y
          skew[11] = z
          M = skew
          draw(drop, 0, 0, 0, width, length, width, tint, -1.21)
          M = old
        }
        if (!impact || t > 0.248 || s - D > 22 || abs(p.x) > 4.77) continue
        const col = 26 + Math.round(p.x * 2)
        if (roof[row * cols + col] > h + 0.232) continue
        // Gravel soaks through. Splash on the crown of the rail or on the
        // actual precast surface without floating rings between sleepers.
        if (roadway && track < 0.09) continue
        const impactY = water ? h + levelAt(p.x, z) + 0.018 : base
        const q = t / 0.248
        const radius = (water ? 0.093 : 0.054) + q * (water ? 0.344 : 0.157)
        const color = fade(tint, 0xf0faff, 0.27)
        occlusion = 1 - (1 - prior) * power * (1 - q) * 0.55
        // Match the grade and the local tangent of the swell. Impact
        // stays at the previous streak's endpoint, even in a crosswind.
        plane[3] = p.x
        plane[7] = impactY
        plane[11] = z
        plane[4] = water ? (levelAt(p.x + 0.125, z) - levelAt(p.x - 0.125, z)) * 4 : 0
        plane[6] = 2 * (floorY[lo] - floorY[lo + 1])
        if (water) plane[6] += 4 * (levelAt(p.x, z + 0.125) - levelAt(p.x, z - 0.125))
        M = plane
        if (water || (!roadway && geomDetail > 0.55)) draw(ring, 0, 0, 0, radius, 0.016, radius, color, -0.82)
        if (q < 0.55)
          draw(crown, 0, 0, 0, 0.12 + 0.108 * q, 0.159 * sin((q * PI) / 0.55), 0.12 + 0.108 * q, color, -0.87)
        M = old
      }
    }
    M = old
    occlusion = prior
    layer = level
  }
  return { sample, light, shower }
})()
