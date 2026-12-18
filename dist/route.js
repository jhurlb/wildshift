'use strict'
// A single physical clock runs through all Coast rides. Snap boundaries to
// complete 20 m tiles, extending later runs to keep time in each landscape.
const routes = [
  { name: 'CLIFFSIDE', ride: 'RUN', seconds: 35, sky: 0x749cd2, fog: 0xb0c9e2 },
  { name: 'CLOUD SEA', ride: 'WINGSUIT', seconds: 39, sky: 0x36638c, fog: 0xb9cfd9 },
  { name: 'FROSTLINE', ride: 'SNOWBOARD', seconds: 36, sky: 0x436d90, fog: 0xc7d3de },
  { name: 'GLASS BAY', ride: 'JET SKI', seconds: 34, sky: 0x436d96, fog: 0xe4ded0 },
  { name: 'SUNSET PIER', ride: 'SKATEBOARD', seconds: 27, sky: 0x536d90, fog: 0xf0c290 },
  { name: 'TIDAL GARDENS', ride: 'SEA SCOOTER', seconds: 32, sky: 0x057cc5, fog: 0x9ce9ed },
  { name: 'PORT CIRCUIT', ride: 'GO KART', seconds: 30, sky: 0x597799, fog: 0xebd7be },
  { name: 'HIGH STREET', ride: 'INLINE', seconds: 32, sky: 0x426189, fog: 0xd4d5d3 },
  { name: 'COPPER STRAND', ride: 'ATV', seconds: 34, sky: 0x487fae, fog: 0xf4e1c3 },
  { name: 'TIDAL BORE', ride: 'SURF', seconds: 38, sky: 0x507ba3, fog: 0xffdfb9 }
]
const order = [0, 1, 2, 3, 5, 9, 8, 4, 6, 7],
  startD = 34,
  startSpeed = 18.6,
  acceleration = 0.32
const LANE = 2.85,
  lanes = [-1, 0, 1],
  signs = [-1, 1],
  mod = (x, n) => ((x % n) + n) % n
const positionAt = t => startD + t * (startSpeed + acceleration * t * 0.5)
const speedAt = d => sqrt(startSpeed ** 2 + 2 * acceleration * (d - startD))
const timeAt = d => (speedAt(d) - startSpeed) / acceleration
const courses = []
function makeCourse() {
  const last = courses.at(-1),
    base = last?.finish || 0
  let t = last?.until || 0,
    edges = [base]
  for (const id of order) {
    t += routes[id].seconds
    edges.push(Math.round(positionAt(t) / 20) * 20)
  }
  const [, cliff, summit, lake, dive, bore, beach, pier, circuit, city, finish] = edges
  const datum = last ? last.datum + drop(base, last) : 0
  // Preserve the first passage. On later laps an eight-metre dive
  // still needs time for the camera and the rider to cross the surface.
  // Use the design speed so engaging Boost cannot move the seabed.
  const inletRate = min(1, 93 / speedAt(dive)),
    outletRate = min(1, 93 / speedAt(bore))
  courses.push({
    cliff,
    summit,
    lake,
    dive,
    bore,
    beach,
    pier,
    circuit,
    city,
    finish,
    base,
    edges,
    until: t,
    round: courses.length,
    datum,
    inletRate,
    outletRate
  })
}
function courseAt(d) {
  if (expedition) return frontierCourse(d)
  while (!courses.length || d >= courses.at(-1).finish) makeCourse()
  let i = courses.length - 1
  while (i > 0 && d < courses[i].base) i--
  return courses[i]
}
function section(d) {
  if (expedition) return frontierSection(d)
  const track = courseAt(d),
    edges = track.edges
  let i = 0
  while (d >= edges[i + 1]) i++
  const start = edges[i],
    finish = edges[i + 1]
  return {
    id: order[i],
    next: order[(i + 1) % order.length],
    u: d - start,
    end: finish - d,
    len: finish - start,
    start,
    finish,
    round: track.round,
    track
  }
}
function curveInt(s, l) {
  return s <= 0 ? 0 : s >= l ? s - l * 0.5 : ((s * s * s) / (l * l)) * (1 - s / (2 * l))
}
function drop(d, { cliff, summit, lake, dive, bore, inletRate, outletRate }) {
  // A long descent through the reef's central channel. Both joins have
  // zero slope, and the optical waterline stays at the harbour datum.
  const u = (d - dive) / (bore - dive)
  const channel = step(0.166, 0.418, u) * step(0.89, 0.628, u)
  const diveDepth =
    (8 + 3.24 * channel) * step(0, 56, (d - dive + 5) * inletRate) * step(0, 52, (bore - d) * outletRate)
  return (
    -0.47 * curveInt(d - cliff, 52) +
    0.292 * curveInt(d - summit + 35, 70) +
    0.178 * curveInt(d - lake + 70, 70) -
    diveDepth
  )
}
function height(d) {
  if (expedition) return wildHeight(d)
  const c = courseAt(d)
  return c.datum + drop(d, c) + (line?.forks.size ? branchHeight(d, section(d)) : 0)
}
function tilt(d) {
  return Math.atan((height(d + 1) - height(d - 1)) * 0.5)
}
const skyState = {}
function weather(d, immersion) {
  const sec = section(d),
    { id, end, u, next, track } = sec,
    a = routes[id],
    b = routes[next],
    t = step(98, 0, end)
  const { cliff, summit, lake, dive, bore, circuit } = track
  const submerged =
    immersion ??
    (expedition ? 0 : step(2, 28, (d - dive + 5) * track.inletRate) * step(-2, 26, (bore - d) * track.outletRate))
  const phase = 0.62 + (elapsed * TAU) / (expedition ? 151 : 184)
  // Let evening fall on the circuit ahead of Night Grid. The long
  // return through the rail yards gives dawn time to arrive next lap.
  const night = expedition
    ? 0
    : id === 6
      ? step(0.122, 0.69, u / sec.len)
      : id === 7
        ? 1
        : id === 0 && sec.round
          ? step(0.318, 0, u / sec.len)
          : 0
  const elev = expedition ? frontierEvent.elevation(sec, sin(phase)) : mix(sin(phase), min(-0.54, sin(phase)), night)
  const day = step(-0.27, 0.29, elev),
    gold = 1 - step(0.025, 0.46, abs(elev - 0.035))
  const s = d,
    front = weatherBand.sample(d, sec)
  if (expedition) frontierEvent.snow(sec, front)
  const { rain, snowfall, wet } = front
  let blue = fade(a.sky, b.sky, t),
    pale = fade(a.fog, b.fog, t)
  // Keep the surface atmosphere until the lens itself enters the water.
  // A high portrait camera crosses a little later than the swimmer.
  if (!expedition && id === 3) {
    blue = a.sky
    pale = a.fog
  }
  if (!expedition && id === 5) {
    const shore = routes[u < end ? 3 : 9]
    blue = fade(shore.sky, a.sky, submerged)
    pale = fade(shore.fog, a.fog, submerged)
  }
  pal.sky = fade(fade(0x06102b, blue, day), 0x876b81, gold * 0.56)
  pal.haze = fade(fade(0x32476c, pale, day), 0xf5b37d, gold * 0.79)
  pal.sky = fade(pal.sky, fade(0x151d36, 0x647d97, day), wet * 0.93)
  pal.haze = fade(pal.haze, fade(0x405378, 0xcfe0ec, day), wet * 0.76)
  pal.light = fade(fade(0x648ec8, 0xfff5d9, day), 0xff9e60, gold * 0.85)
  pal.light = fade(pal.light, 0x7794b2, wet * 0.7)
  const glow = fade(0x384e79, 0xaabdd6, day)
  const hemi = rgb(fade(fade(fade(glow, 0xb798ac, gold * 0.57), pal.haze, wet * 0.17), 0xa1d8eb, submerged * 0.83))
  hemi[1] += (1 - day) * 0.073 * (1 - wet)
  hemi[2] += (1 - day) * 0.053 * (1 - wet)
  const ground = rgb(fade(fade(0x222945, 0x98765e, day), pal.haze, snowfall * 0.43))
  const az = 0.91 * cos(phase) + (1.29 + 0.15 * step(0, 26, elapsed)) * step(0, 28, elev * 48) * day
  const airAlt = 0.151 + 0.717 * abs(elev)
  const alt = mix(airAlt, Math.acos(0.75 * cos(airAlt)), submerged)
  const sun = [sin(az) * cos(alt), sin(alt), -cos(az) * cos(alt)]
  const side = [cos(az), 0, sin(az)],
    up = [-sin(az) * sin(alt), cos(alt), cos(az) * sin(alt)]
  let street = (1 - day * 0.91) * step(0, 27, u) * step(0, 27, end)
  const lamps = id === 7 ? [street, 20, 5.62] : id === 4 ? [street, 10, 4.65] : [0, 20, 5]
  const flight = step(cliff - 96, cliff + 35, s) * step(summit + 24, summit - 52, s)
  const alpine = step(summit - 258, summit + 32, s) * step(lake + 120, lake - 96, s)
  const bay = step(lake - 85, lake + 64, s) * step(circuit - 2, circuit - 122, s) * (1 - submerged)
  const band = expedition ? 0 : mod(height(s) - track.datum - drop(cliff + 130, track) + 51.7, 103.4) - 51.7
  const seaMist = (0.3 + 0.52 * rain + 0.38 * gold + 0.32 * (1 - day)) * bay
  const region = [flight, alpine, bay],
    airData = [band, seaMist, gold]
  Object.assign(skyState, {
    submerged,
    region,
    airData,
    sun,
    side,
    up,
    day,
    gold,
    wet,
    rain,
    snowfall,
    lamps,
    hemi,
    ground
  })
  skyState.blackout = skyState.grid = 0
  if (expedition) wildWeather(d)
  weatherBand.light(skyState, front, d)
  const state = line?.forks.get(sec.start),
    fx = state?.fx || 0
  if (fx > 0) {
    const k = sec.wild?.incident ?? id
    if (!expedition && k === 6) {
      skyState.grid = fx
      skyState.lamps = [fx, 40, 8.36]
    }
    if (k === 7) {
      pal.sky = fade(pal.sky, 0x101b35, fx * 0.92)
      pal.haze = fade(pal.haze, 0x283443, fx * 0.84)
      skyState.blackout = fx
      skyState.day *= 1 - 0.89 * fx
      skyState.lamps[0] *= 1 - fx
      skyState.hemi = hemi.map(h => h * (1 - 0.57 * fx))
      pal.light = fade(pal.light, 0x4f657a, fx * 0.74)
    }
    if (expedition) frontierEvent.light(sec, fx)
    else if (k === 2) pal.haze = fade(pal.haze, 0xe2f0ff, 0.67 * fx)
  }
  // Position in globe radii. Keep the low twilight elevation in sync
  // with the water glint and the scattering through intervening clouds.
  const elevation = mix(0.037, 0.079 + abs(sun[1] - 0.172) * 0.41, skyState.day)
  const k = 149 / ((5 + 3 * gold) * Math.hypot(sun[0], elevation, sun[2]))
  skyState.disc = [sun[0] * k, elevation * k, sun[2] * k]
  // The first flurries reach the glider before the mountain pass.
  // Bring the curtain and its reflection up together across that front.
  const polar = expedition ? step(0.024, 0.137, skyState.snowfall) : step(0.153, 0.36, geomDetail)
  skyState.aurora = polar * (1 - step(0.08, 0.65, skyState.day)) * skyState.deck[2] * (1 - 0.71 * skyState.wet)
}
function heavens() {
  draw(skyHull, 0, 0, 0, 444, 444, 444, 0xffffff, -2)
  if (skyState.submerged > 0.99) return
  const { disc, day, gold, rain } = skyState
  const br = 1 - rain * 0.82
  const body = fade(0xd8edff, fade(0xffb243, 0xfffbe3, day), step(0.24, 0.78, day))
  const c = fade(pal.haze, body, br)
  const r = 5 + 3 * gold
  draw(skyGlobe, disc[0] * r, disc[1] * r, disc[2] * r, 2 * r, 2 * r, 2 * r, c, -1.45)
  // The last trace of the arc and the stars is already transparent.
  if (skyState.deck?.[2] === 0) return
  if (skyState.aurora > 0) {
    at(0, -8, 0, 0, 0.052 * sin(time * 0.058), 0, () => draw(polarLights, 0, 0, 0, 1, 1, 1, 0xffffff, -3))
  }
  if (day < 0.62) {
    seed = 19327
    for (let i = 0; i < 328; i++) {
      const az = (rnd() - 0.5) * 2.96,
        elev = 0.72 * rnd() - 0.13
      const x = 144 * sin(az) * cos(elev),
        y = 144 * sin(elev),
        z = -144 * cos(az) * cos(elev)
      let size = (0.09 + rnd() * 0.5) * (0.81 + 0.18 * sin(i + time * 2.1))
      draw(gem, x, y, z, size, size, size, fade(pal.sky, 0xe6fbff, (1 - day / 0.62) * (0.46 + 0.5 * rnd()) * br), -1.42)
    }
  }
}
const ink = 0x202a30,
  cream = 0xe7e0cd,
  ice = 0xb9d6e6,
  yellow = 0xda9926,
  orange = 0xca5023,
  turq = 0x48bcb9,
  sea = 0x286982,
  berry = 0xad452e
let D = 0,
  time = 0,
  trackY = 0
// Match the straight chords between the ends of the ten-metre bays.
// A tangent at one end can leave the other end well above the track.
function bayLevel(s) {
  const a = 10 * floor(s / 10)
  return mix(height(a), height(a + 10), (s - a) * 0.1)
}
function here(s, fn) {
  let grade = (height(s + 5) - height(s - 5)) * 0.1
  at(
    0,
    (height(s + 5) + height(s - 5)) * 0.5 - trackY,
    D - s,
    Math.atan(grade),
    0,
    0,
    fn,
    1,
    1,
    sqrt(1 + grade * grade)
  )
}
// Keep buildings, trees and masts vertical on sloping ground.
function plumb(fn) {
  const old = M
  M = [old[0], 0, 0, old[3], 0, 1, 0, old[7], 0, 0, 1, old[11]]
  fn()
  M = old
}
function starShape(n, r = 0.46) {
  let p = [],
    t = []
  for (let i = 0; i < 2 * n; i++) {
    let a = (PI * i) / n,
      k = i % 2 ? 0.5 * r : 0.5
    p.push([-sin(a) * k, cos(a) * k])
  }
  for (let j = 1; j < 2 * n; j += 2) {
    let q = (j + 2) % (2 * n)
    t.push([j, (j + 1) % (2 * n), q])
    if (j > 1 && q > 1) t.push([1, j, q])
  }
  return prism(p, t)
}
const star = starShape(5, 0.53),
  twinkle = starShape(4, 0.27)
function palm(x, y, z, h, dir) {
  const tier = geomLevel(abs(M[11] + z), 9, 34, 78),
    crown = [x + dir * 0.14 * h, y + h, z],
    mid = [x + dir * 0.1 * h, y + 0.48 * h, z]
  rod([x, y, z], mid, 0.061 * h, 0x8b4d33, 0.78, 10, 3.04)
  rod(mid, crown, 0.048 * h, 0x996344, 0.65, 10, 3.04)
  if (tier > 0)
    for (let j = 0; j < 18; j++) {
      let t = j / 18,
        offset = t < 0.48 ? (t * 0.1) / 0.48 : 0.1 + ((t - 0.48) * 0.04) / 0.52
      cyl(x + dir * offset * h, y + h * t, z, h * (0.064 - 0.03 * t), 0.016 * h * min(1, tier), 0x61381d, 0.92, 9)
    }
  at(
    ...crown,
    0,
    rnd() * 4,
    0,
    () => {
      for (let i = 0; i < 10; i++) {
        let green = pick([0x365637, 0x5b713b, 0x768849, 0x27523e, 0x63743b])
        at(0, 0, 0, 0.11 * sin(i * 3.1), i * 2.4, i % 2 ? 0.36 + 0.15 * sin(i) : -0.18 + 0.22 * cos(i), () => {
          drawLOD(fronds, tier, 0, 0, 0, 0.83 + 0.18 * sin(i * 1.25), 1, 1.06, green, 3.52)
        })
      }
      for (let j = 0; j < 6; j++)
        draw(
          pebble,
          sin(j * 2.1) * 0.038,
          -0.1 + j * 0.012,
          cos(j * 2.1) * 0.038,
          0.049,
          0.071,
          0.05,
          j % 2 ? 0x603018 : 0x8e5c14
        )
    },
    h
  )
}
function bush(x, y, z, w) {
  let level = lod(z)
  for (let j = -1; j <= 1; j++) {
    let h = w * (0.5 + rnd() * 0.2),
      color = pick([0x2d8c39, 0x92bb24, 0x479925, 0x067153, 0x33893c])
    draw(pebble, x + j * w * 0.31, y + (1 - abs(j)) * 0.15 * w, z, w * 0.58, h, w * 0.68, color, 3.51)
    if (level === 2 && j === 0)
      draw(shrub, x, y + h * 0.16, z, w * 1.23, h * 1.13, w * 0.72, fade(color, 0xbdfe50, 0.28), 3.55)
  }
}
function pine(x, y, z, h, snow = true) {
  let tier = geomLevel(abs(M[11] + z), 7, 31, 79)
  cyl(x, y + h * 0.28, z, h * 0.062, h * 0.56, 0x613b30, 0.66, 7, 3.01)
  drawLOD(firs[0], tier, x, y, z, h, h, h, 0x0c574e, 3.53)
  if (snow) drawLOD(firs[1], tier, x, y, z, h, h, h, 0xd6e7fc, 2.69)
}
function boulder(x, y, z, w, h, d, color) {
  let level = geomLevel(Math.hypot(M[11] + z, M[3] + x) / clamp(w * 0.398, 0.31, 1.33), 6, 23, 58)
  drawLOD(crag, level, x, y, z, w, h, d, color, 3.45)
}
function house(x, y, z, w, h, d, side, near) {
  const wall = pick([0xffb23f, 0xffe2a1, 0xf47955, 0xffde8b, 0xff9661, 0xffcc68, 0xffecd6, 0x49bfc4]),
    trim = 0xfff6d9
  at(
    x,
    y,
    z,
    0,
    side < 0 ? half : -half,
    0,
    () => {
      box(0, h * 0.5, 0, w, h, d, wall, 3.23)
      box(0, h - 0.32, 0, w + 0.2, 0.23, d + 0.22, trim)
      box(0, h + 0.08, 0, w + 0.38, 0.3, d + 0.38, 0xc34730)
      box(0, h + 0.36, 0, w * 0.89, 0.34, d * 0.9, 0xf06b38)
      box(-w * 0.25, h + 0.7, 0, 0.66, 1.1, 0.65, wall)
      box(-w * 0.25, h + 1.31, 0, 0.82, 0.17, 0.84, 0xffeabf)
      if (near) {
        round(0, 1.124, -d * 0.5 - 0.039, 1.438, 2.296, 0.117, 0.056, 0x394e57, 3.04)
        box(0.448, 1.154, -d * 0.5 - 0.137, 0.091, 0.429, 0.083, alloy, 6.51)
        for (let j = h - 1.65; j > 2.5 && j > h - 12; j -= 2.85)
          for (const a of signs) {
            box(a * w * 0.286, j, -d * 0.5 - 0.036, 1.276, 1.727, 0.133, trim)
            box(a * w * 0.286, j, -d * 0.5 - 0.101, 1.071, 1.524, 0.081, 0x195079, 1.57)
            box(a * w * 0.286, j, -d * 0.5 - 0.17, 0.066, 1.552, 0.066, trim)
            box(-side * (w * 0.5 + 0.035), j, a * d * 0.263, 0.125, 1.523, 1.211, 0x195079, 1.57)
          }
      }
      for (let k = 0; k < (near ? 2 : 1); k++) {
        let width = k ? d : w,
          depth = k ? w : d
        at(0, 0, 0, 0, k ? side * half : 0, 0, () => {
          for (let j = h - 1.65; j > 1 && j > h - (near ? 12 : 6); j -= 2.85) {
            let balcony = rnd() > 0.4
            if (balcony && near) {
              box(0, j - 1, depth * 0.5 + 0.32, width * 0.86, 0.18, 0.88, trim)
              box(0, j - 0.56, depth * 0.5 + 0.7, width * 0.84, 0.1, 0.1, 0x155970)
            }
            for (let i = -1; i <= 1; i++) {
              let u = i * width * 0.29,
                q = depth * 0.5
              box(u, j, q + 0.027, 1.27, 1.86, 0.095, trim)
              box(u, j, q + 0.1, 1.01, 1.56, 0.085, 0x195079, 1.57)
              if (!near) continue
              if (lod(0) === 2) {
                for (let side of signs) {
                  box(u + 0.78 * side, j, q + 0.103, 0.289, 1.65, 0.08, 0x14616b)
                  box(u + 0.78 * side, j + 0.64, q + 0.157, 0.262, 0.074, 0.052, 0x14444d)
                  box(u + 0.78 * side, j - 0.64, q + 0.157, 0.262, 0.074, 0.052, 0x14444d)
                  if (quality > 1)
                    for (let a = 0; a < 5; a++)
                      box(u + 0.78 * side, j - 0.45 + 0.22 * a, q + 0.153, 0.254, 0.043, 0.039, 0x428484)
                }
                box(u, j + 0.969, q + 0.092, 1.589, 0.114, 0.258, trim)
                box(u, j - 0.36, q + 0.159, 1.04, 0.059, 0.046, trim)
                if (balcony) {
                  for (let j1 = -2; j1 <= 2; j1++)
                    box(u + j1 * 0.25, j - 0.778, q + 0.699, 0.023, 0.39, 0.027, 0x133c47)
                } else if (j < h - 5 && i === 0) {
                  at(u, j + 0.83, q + 0.59, 0.33, 0, 0, () => {
                    for (let j1 = -4; j1 <= 4; j1++)
                      box(j1 * 0.228, 0, 0, 0.229, 0.061, 1.124, j1 % 2 === 0 ? 0xdd4726 : cream, 3.64)
                  })
                }
              }
              box(u, j + 0.15, q + 0.17, 0.052, 1.32, 0.07, trim)
              box(u, j + 0.35, q + 0.16, 1.04, 0.072, 0.07, trim)
              box(u, j - 0.86, q + 0.215, 1.44, 0.13, 0.37, trim)
              if (balcony) for (let a of [-0.6, 0, 0.6]) box(u + a, j - 0.75, q + 0.69, 0.05, 0.46, 0.06, 0x05546c)
              else if (rnd() < 0.48) {
                box(u, j - 0.68, q + 0.34, 0.94, 0.32, 0.3, 0xcc5736)
                stone(u, j - 0.44, q + 0.37, 1.12, 0.43, 0.48, 0x36ad50)
                stone(u + 0.17, j - 0.3, q + 0.47, 0.36, 0.29, 0.26, 0xff2556)
              }
            }
          }
        })
      }
    },
    1
  )
}
function fence(s, side, wood = false) {
  const x = side * (wood ? 5.15 : 4.96),
    dark = wood ? 0x384043 : 0x146075
  box(x, 0.21, 0, 0.38, 0.46, 10, wood ? 0x705239 : 0xffecc5)
  for (let j = 0; j < 4; j++) {
    let z = 4.96 - j * 2.5
    box(x, 0.82, z, 0.16, 1.08, 0.17, dark)
    box(x, 1.4, z, 0.21, 0.16, 0.24, wood ? cream : 0xffab21)
  }
  for (let h of [0.75, 1.27]) box(x, h, 0, 0.115, 0.103, 10, dark)
  if (!wood) box(x - side * 0.21, 0.23, 0, 0.075, 0.14, 10, 0xf3ae38)
}
function pennants(s, h, w, colorful = true) {
  let last = [-w, h, 0]
  for (let i = 1; i <= 18; i++) {
    let u = i / 18,
      next = [(2 * u - 1) * w, h - 4 * u * (1 - u) * 1.06, 0]
    rod(last, next, 0.029, ink, 1, 5)
    if (colorful) {
      let x = (last[0] + next[0]) / 2,
        y = (last[1] + next[1]) / 2
      let wind = 0.231 + 0.247 * (skyState.wet || 0) + 0.161 * sin(4.7 * time + i * 0.48 + s)
      at(x, y, 0, wind, 0.072 * sin(time * 3.6 + i), 0.067 * sin(i + time * 5.7), () => {
        draw(flag, 0, -0.292, 0, 0.41, 0.61, 0.04, [berry, cream, turq, yellow][i % 4])
      })
    }
    last = next
  }
}
const flag = prism([
  [0, -0.5],
  [0.5, 0.5],
  [-0.5, 0.5]
])
// Carry just the supporting surface to the same sight line as traffic
// and pickups. Keep the old fade for furniture, foliage and buildings.
function coastReach() {
  if (speed <= 103) return 110
  // At transfers the new surface first appears with its banks. Opening
  // the lake early would leave a sliver of open water above the snow.
  const sec = section(D)
  // Actors fade at the nose. Carry the full train or tram on the deck.
  const tail = sec.id === 0 ? 18 : sec.id === 7 ? 11 : 3
  return max(110, min(sightRange() + tail, 110 + sec.u, sec.end - 46))
}
function coastBed(s, model, x, y, w, h, length, c, g) {
  const fadeOut = occlusion,
    before = laneSubject
  if (speed > 103 && s - D > 21) {
    laneSubject = -2
    if (fadeOut) {
      const from = coastReach()
      occlusion = step(from, from + 46, s - D)
    }
  }
  draw(model, x, y, 0, w, h, length, c, g)
  occlusion = fadeOut
  laneSubject = before
}
function surf(s, sec) {
  const { id, u, end } = sec
  if (id === 9) return boreSurface(s, sec)
  if (id === 8) return strandSurface(s, sec)
  if (id >= 5) return newSurface(s, sec)
  if (id === 0) railway(s, sec)
  if (id === 1) {
    if (end > 10 && occlusion < 1) skyMarkers(s, sec)
  }
  if (id === 2) {
    if (end < 60 && occlusion < 1) return snowTongue(s, sec)
    coastBed(s, cube, 0, -1.5, 16, 3, 10, 0xcfe8ff, 2.6)
    if (occlusion === 1) return
    // Lane dye is embedded in the snow material so cuts can pass over it.
    for (let a of signs) {
      const clearing = u < 14 || yetiClearing(sec, s, a)
      for (let j = 0; j < 3; j++) {
        const x = 6 + rnd(),
          h = 0.98 + rnd()
        if (!clearing) stone(a * x, -0.29, 3.3 - j * 3.3, 4, h, 5, 0xf3fcff)
      }
      if (clearing) continue
      cyl(a * 4.83, 0.87, 0, 0.089, 1.87, ink)
      box(a * 4.68, 1.6, 0, 0.48, 0.51, 0.07, a > 0 ? orange : 0x099dcb, 1.88)
      box(a * 4.68, 1.6, 0.048, 0.4, 0.078, 0.022, cream, 3.93)
      ball(a * 4.83, 1.925, 0, 0.112, 0.133, 0.112, 0xffec98, 3.93)
    }
    for (let i = 0; i < 7; i++) draw(gem, rnd() * 8 - 4, 0.015, rnd() * 9 - 4.5, 0.06, 0.025, 1.4, 0xbddef9)
  }
  if (id === 3) {
    coastBed(s, occlusion === 1 ? farWater[2] : seaSurface[1], 0, -0.62, 42, 1.24, 10, 0x079cc8, 2.16)
    if (occlusion === 1) return
    for (let a of signs) box(a * 41.52, -0.559, 0, 41.1, 1, 10, 0x079cc8, 2.105)
    for (let a of signs) {
      for (let z of [-3, 0, 3])
        draw(gem, a * LANE * 0.5, 0.027 + waveY(a * LANE * 0.5, s - z, time), z, 0.068, 0.033, 1.56, ice)
      if (u > (a > 0 ? 30 : 20))
        at(a * 5.2, waveY(a * 5.2, s, time), 0, 0.058 * cos(s + time * 3), 0, 0.072 * sin(time * 2 + s), () => {
          buoy()
        })
    }
  }
  if (id === 4) pierSurface(s, sec)
}
function backdrop(s, sec, near) {
  if (sec.id === 9) return estuaryBank(s, sec, near)
  if (sec.id === 8) return strand(s, sec, near)
  if (sec.id >= 5) return newScenery(s, sec, near)
  let { id, u, end } = sec
  if (id === 0) {
    promenade(s, sec, near)
  } else if (id === 1) {
    if (end < 141) return glacierBanks(s, sec)
    if (bridgeApproach(u) < 0.1) mountainCrossing(s, sec)
    const flyby = valleyEncounter(u, sec.len, 45)
    for (let a of signs) {
      // Recess the ledges on the side of a flyby. Later laps have longer
      // valleys, so a craft can pass any one of the seeded outcrops.
      const room = flyby && a === (flyby === 2 ? -1 : 1)
      const x = a * (room ? 37 + 12 * rnd() : 27 + 22 * rnd())
      if (bridgeApproach(u) < 22) continue
      if (u > 101 && end > 70 && (a === 1 ? u % 30 === 5 : u % 40 === 25)) {
        summitMesh(s, x, -99, 0, 58, 104, 55, end < 330)
        ledge(x, a, u)
      }
    }
  } else if (id === 2 || id === 3) {
    if (id === 2 && u < 40) return glacierBanks(s, sec)
    if ((id === 2 && end < 75) || (id === 3 && u < 60)) return glacierLake(s, sec)
    alpineBackdrop(s, sec)
  } else if (id === 4) {
    promenadePier(s, sec)
    if (u === fairStation) fairground(s, sec)
  }
}
function sailboat(x, y, z) {
  at(x, y + 0.12 * sin(time + x), z, 0, 0.2, 0.068 * sin(time * 1.4 + z), () => {
    sloop()
  })
}
const zeppelin = hullMesh(
  [
    [-7.8, 0, 0],
    [-7.14, 1.41, 1.34],
    [-5, 2.473, 2.361],
    [-1.8, 2.864, 2.624],
    [1.4, 2.745, 2.541],
    [4.7, 2.047, 1.851],
    [6.9, 1.023, 0.979],
    [7.77, 0, 0]
  ],
  24,
  3
)
function airship(x, y, z) {
  at(x, y + 0.48 * sin(time * 0.54), z, 0.037 * sin(time * 0.52), 0.56 * Math.sign(x), 0, () => {
    hull(zeppelin, limestone, 6.53)
    at(0, 0, 0, half, 0, 0, () => draw(zeppelin, 0, 0, 0, 1.011, 0.995, 0.877, vermilion, 6.216))
    for (const side of signs) rod([0, 0, side * 6.74], [0, 0, side * 6.95], side < 0 ? 3.41 : 2.32, graphite, 0.914, 24)
    round(0, -2.39, -0.192, 1.44, 0.944, 4.32, 0.343, carbon, 6.29)
    for (let a of signs) {
      for (let j = -3; j <= 3; j++) box(a * 0.721, -2.345, 0.56 * j, 0.044, 0.34, 0.401, 0xffd681, 1.86)
      at(0, 0, 6.258, 0, 0, 0.79 * a, () => round(0, 0, 0, 0.221, 7.32, 2.181, 0.109, vermilion, 6.216))
      rod([0.56 * a, -2.41, 0.8], [1.473 * a, -2.389, 0.8], 0.123, alloy)
      rod([1.469 * a, -2.39, 0.51], [1.469 * a, -2.39, 1.15], 0.368, carbon, 0.56)
      at(1.469 * a, -2.39, 1.12, 0, 0, time * 19, () => box(0, 0, 0, 0.136, 1.434, 0.095, graphite))
    }
    ball(0, 0, 7.751, 0.174, 0.179, 0.182, 0xff6748, 3.94)
  })
}
// Map every encounter to one scenery tile. The sky bridges and wind
// markers own the space directly over the lanes.
const valleyStations = [0.08, 0.224, 0.411, 0.792]
function valleyStation(i, len) {
  return 20 * floor((valleyStations[i] * len) / 20) + 10
}
function valleyEncounter(u, len, range = 0) {
  for (let i = 0; i < valleyStations.length; i++) {
    const at = valleyStation(i, len)
    if (abs(u - at) <= range && bridgeApproach(at) > 34) return i + 1
  }
  return 0
}
function rescuePosition() {
  const t = time * 0.73
  return [13.3 + 0.54 * sin(t), 3.93 + 0.531 * cos(t), 0.86 * cos(0.8 * t)]
}
function valleyTraffic(s, u, end) {
  const flyby = valleyEncounter(u, u + end)
  if (flyby === 1) balloon(14.4, 1.1, 0, 1.38)
  if (flyby === 2) airship(-14.57, 5.98, 0)
  if (flyby === 3 && !stageAt(s)) {
    balloon(13.17, -0.66, 0, 1.17)
    balloon(16.68, 3.19, 6.46, 1.23)
  }
  if (flyby === 4) {
    const t = time * 0.73
    at(...rescuePosition(), 0.043 * cos(t), -0.683 + 0.124 * sin(t * 0.63), -0.046 * sin(t), alpineRescue)
  }
}
function whale(x, y, z, t, scale) {
  at(
    x,
    y + 1.4 * sin(t),
    z,
    0.06 * sin(t),
    -0.33,
    0.08 * cos(t),
    () => {
      cetacean(t)
    },
    scale
  )
}
function mountains(s, sec) {
  if (sec.id >= 5) return
  if (sec.id === 0) {
    railShore(s, sec)
    return
  }
  let { id, u, end } = sec
  for (let a of signs) {
    let x = a * (42 + rnd() * 32),
      r = 21 + rnd() * 16
    let snow = id === 2 || (id === 1 && end < 100) || (id === 3 && u < 50)
    if (snow) {
      let h = 58 + rnd() * 46
      summitMesh(s, x + a * 12, -24, 0, r * 2.41, h, r * 2.8, true)
    } else if (id === 3 || id === 8 || id === 4) {
      // Broken headlands above the bay and the beach, with layered foothills.
      let h = 11 + rnd() * 16
      summitMesh(s, x + a * 14, -10, 0, r * 1.71, h, r * 1.53, false)
      summitMesh(s + 10, x + a * 37, -12, 8, r * 1.77, h * 1.294, r * 1.71, false)
    } else if (id !== 1) {
      let h = (id === 0 && a === -1 ? 32 : 14) + rnd() * 18
      for (let j = 0; j < 3; j++) {
        let y = -12 + j * h * 0.18
        stone(x, y, 0, r * (1.33 - j * 0.24), h * (1 - j * 0.21), r * 1.2, [0x397495, 0x18888d, 0x37af76][j])
      }
    }
  }
}
function world(close) {
  if (expedition) return frontierWorld(close)
  // A tile owns structures beyond its 10 m of track. In particular the
  // cantilever reaches 27 m ahead, and the projecting piers cast shadows.
  const start = max(5, floor((D - 55) / 10) * 10 + 5)
  const reach = close ? 61 : coastReach() + 46
  for (let s = start; s < D + reach; s += 10) {
    const ahead = s - D
    if (ahead < 61 !== close) continue
    const sec = section(s)
    occlusion = step(110, 156, ahead)
    if (ahead >= -15) {
      if (occlusion < 1) seed = (s + 44) * 78431
      // The rider starts descending five metres before the dive. Hold
      // the last bay tile level with the water above the reef.
      if (sec.id === 3 && sec.end < 10) at(0, height(sec.finish - 5) - trackY, D - s, 0, 0, 0, () => surf(s, sec))
      else here(s, () => surf(s, sec))
    }
    if (occlusion === 1) continue
    const overhang = sec.id === 0 && (sec.u % 120 === 45 || sec.u % 100 === 15 || sec.u % 120 === 85)
    if (ahead < -(overhang ? 55 : sec.id === 0 ? 35 : 45)) continue
    seed = (s + 202) * 45871
    if (stageAt(s)) here(s, () => sideRoute(s, sec))
    else at(0, height(s) - trackY, -ahead, 0, 0, 0, () => backdrop(s, sec, step(104, 62, ahead)))
  }
  occlusion = 0
}
function distanceScenery() {
  if (expedition) return frontierDistance()
  layer = 0
  reservoirEdge()
  underflight()
  coastUrbanPanorama()
  // Keep the bases of large mountains in view after passing their centres.
  for (let s = max(10, floor((D - 70) / 20) * 20 + 10); s < D + 234; s += 20) {
    seed = (s + 925) * 7411
    let sec = section(s),
      { id, u, end } = sec
    occlusion = step(158, 234, s - D)
    at(0, height(s) - branchHeight(s, sec) - trackY, D - s, 0, 0, 0, () => {
      if (id === 9) return estuaryVista(s, sec)
      if (id === 5) return outerCaldera(s, sec)
      mountains(s, sec)
      if (s < D - 30 && id !== 1) return
      if (id === 0 || id === 4) {
        if (id === 0) {
          for (const a of signs) box(a * 55.68, -3.31, 0, 98.64, 1, 20, 0x236380, 2.08)
        } else box(0, -3.05, 0, 210, 1, 20, 0x236380, 2.08)
      }
      if (id === 1) {
        airScape(s, u, end)
        valleyTraffic(s, u, end)
      }
      if (id === 3 && u === 850 && !stageAt(s)) beacon(-12.7, 0)
      if (id === 1 && end === 50) glacierApproach(end)
    })
  }
  occlusion = 0
  layer = 1
  // The high horizon used at ground level is above the rail camera.
  // Keep it out of the descent. Flight banks live at persistent stations.
  const sec = section(D)
  const cover =
    sec.id === 0 || sec.id === 1 ? 0 : sec.id === 2 ? step(0, 104, sec.u) : sec.next === 0 ? step(0, 103, sec.end) : 1
  if (cover > 0 && skyState.submerged < 0.95) {
    seed = 5738
    occlusion = 1 - cover
    // Angle and radius belong to the sky. The camera translates only
    // relative to the near, fly-through banks at individual stations.
    for (let j = 0; j < 18; j++) {
      const az = (j - 8.5) * 0.154,
        y = 9 + rnd() * 24,
        tower = j % 3 === 0
      const r = tower ? 14 + rnd() * 11 : 12 + rnd() * 13,
        d = 123 + rnd() * 31
      at(d * sin(az), y, -d * cos(az), 0, -az, 0, () => cloudBank(0, 0, 0, r, tower, true))
    }
    occlusion = 0
  }
  heavens()
}
function barrier(low = true, wood = false) {
  for (let a of signs) {
    box(a * 1.05, low ? 0.59 : 1.64, 0, 0.14, low ? 1.13 : 3.27, 0.23, wood ? 0x824437 : ink)
    box(a * 1.05, 0.17, 0, 0.39, 0.28, 0.74, ink)
    if (!low) box(a * 1.05, 1.15, 0.03, 0.16, 0.27, 0.26, yellow)
  }
  modelPart(1)
  const y = low ? 0.81 : 2.29,
    h = low ? 0.73 : 1.31
  const trim = wood ? 0x744125 : graphite
  round(0, y, 0, 2.54, h, 0.31, 0.068, wood ? 0xcf9251 : cream, wood ? 3.03 : 1.92)
  for (let i = -2; i <= 2; i++)
    at(i * 0.464, y, 0.166, 0, 0, -0.46, () =>
      box(0, 0, 0, 0.231, low ? 0.521 : 1.073, 0.043, wood ? 0x7c2720 : 0xc74a20, 1.92)
    )
  for (const a of signs) {
    box(0, y + a * h * 0.49, 0, 2.524, 0.073, 0.373, a > 0 ? (wood ? cream : yellow) : trim, wood ? 3.04 : 6.52)
    box(a * 1.139, y, -0.176, 0.091, h, 0.061, trim)
    beam([0, y + h * 0.391, -0.183], [a * 1.108, y - h * 0.379, -0.183], 0.079, trim, cube, 0.061, wood ? 3.03 : 6.53)
    for (const b of signs) {
      modelPart(0)
      beam([a * 1.051, 0.463, 0], [a * 1.051, 0.155, b * 0.302], 0.073, trim)
      modelPart(1)
      rod([a * 1.187, y + b * h * 0.351, 0.156], [a * 1.187, y + b * h * 0.351, 0.207], 0.067, alloy, 1, 8, 6.51)
    }
    if (!low) beam([0, y - 0.22, 0.213], [a * 0.38, y + 0.152, 0.213], 0.123, ink)
  }
}
function balloon(x, y, z, s) {
  at(x, y, z, 0, 0, 0, () => balloonRig(null, step(87, 26, abs(M[11]))), s)
}
const birdColors = [cream, 0xb7c2c6, 0x967c67, 0xded4be]
function bird(y, t, sz, c = cream) {
  at(0, y, 0, 0, 0, 0.07 * sin(t), () => gull(t, c), sz)
}
function plane(c = orange) {
  propPlane(c)
}
// Keel, strakes and raised foredeck share a tapered bow.
function boat(o, s, crewed = false, loose = false) {
  const power = o.drive ? clamp(closingSpeed(o, s) / 10) : 0
  const c = o.color || orange
  at(
    0,
    0.28 + waveY(o.l * LANE, s, time),
    0,
    -0.064 * power + 0.032 * sin(3 * time + o.s),
    0,
    0.043 * sin(2.6 * time + o.s),
    () => {
      at(0, 0, 0, half, 0, 0, () => draw(launchHull, 0, 0, 0, 1, 1, 1, linen, 3.16))
      at(0, 0.184, 0, half, 0, 0, () => draw(launchHull, 0, 0, 0, 1.016, 1.009, 0.688, c, 3.13))
      if (crewed) bayWheelhouse(o, loose)
      else {
        round(0, 0.978, -0.26, 1.68, 1.15, 2.05, 0.22, linen)
        round(0, 1.389, -0.216, 1.599, 0.641, 1.991, 0.13, 0x1b3643, 3.84)
      }
      for (let a of signs) {
        box(a * 0.732, 1.436, 0.739, 0.064, 0.566, 0.099, cream)
        round(a * 0.67, 1.066, 0.819, 0.228, 0.131, 0.116, 0.051, cream, 3.92)
        rod([a * 0.91, 0.46, 0.726], [a * 0.91, 0.962, 0.726], 0.047, alloy)
        rod([a * 0.91, 0.962, 0.726], [0, 1.051, 1.91], 0.048, cream)
        rod([a * 0.46, 0.526, 1.28], [a * 0.46, 1, 1.28], 0.042, alloy)
        rod([a * 0.91, 0.962, 0.726], [a * 0.94, 0.922, -1.65], 0.043, alloy)
        rod([a * 0.831, 0.281, -1.61], [a * 0.94, 0.922, -1.65], 0.047, alloy)
        rod([a * 0.927, 0.272, -0.438], [a * 0.923, 0.945, -0.438], 0.037, alloy)
        box(a * 0.772, 1.374, -1.19, 0.123, 0.689, 0.1, linen)
        box(a * 0.798, 1.421, -0.47, 0.087, 0.635, 0.084, linen)
        box(a * 0.484, 1.425, -1.226, 0.062, 0.567, 0.068, linen)
        box(a * 0.665, 1.894, 0.684, 0.138, 0.097, 0.27, a > 0 ? 0x18ae89 : 0xde3328, 3.93)
        rod([a * 0.94, 0.922, -1.65], [0, 0.877, -1.797], 0.043, alloy)
        round(a * 0.484, 0.247, -1.943, 0.49, 0.757, 0.411, 0.111, graphite)
        box(a * 0.484, 0.364, -2.159, 0.342, 0.091, 0.042, c)
        rod([a * 0.484, 0.151, -2], [a * 0.484, -0.404, -2.119], 0.228, graphite, 0.63)
        rod([a * 0.484, -0.384, -2.069], [a * 0.484, -0.384, -2.262], 0.139, carbon)
        at(a * 0.484, -0.384, -2.23, 0, 0, a * time * power * 9, () => ball(0, 0, 0, 0.342, 0.059, 0.047, alloy))
      }
      box(0, 1.443, 0.783, 0.049, 0.582, 0.07, cream)
      round(0, 1.761, -0.224, 1.854, 0.151, 2.21, 0.062, linen)
      box(0, 1.847, -0.226, 1.745, 0.038, 2.15, c)
      cyl(0.32, 2.133, 0, 0.078, 0.62, ink)
      ball(0.32, 2.47, 0, 0.212, 0.192, 0.217, berry)
      if (!crewed && o.variant % 2) cyl(0, 1.979, -0.49, 0.459, 0.24, linen)
    }
  )
  if (!loose && power > 0.02) launchWake(o, s, power)
}
function hazard(o, s = obstacleS(o)) {
  let { id, type, l } = o,
    x = actorX(o, s),
    offset = D - s
  if (type && o.chapter === undefined && (id === 0 || id === 2)) return courseObstacle(o, x, s)
  const phase = time + o.s
  const rails = id === 0 && o.chapter === undefined ? trainFrame(s) : null
  at(x, (rails?.y ?? height(s)) - trackY, offset, rails?.pitch ?? tilt(s), 0, 0, () => {
    if (o.chapter !== undefined) return wildHazard(o, s)
    if (id === 9) {
      animalPass = 16
      boreActor(o, s)
      animalPass = 0
      return
    }
    if (id === 8) return strandObstacle(o, s)
    if (id >= 5) return newHazard(o, s)
    if (id === 0) {
      train({ flash: headlamps(o), travel: o.s - s, stripe: o.coach ? vermilion : o.color, axles: rails?.axles })
      if (o.coach) {
        round(0, 1.982, -9.225, 2.16, 2.531, 0.58, 0.273, carbon)
        at(0, 0, -13.5, 0, 0, 0, coach)
      }
    }
    if (id === 1) {
      animalPass = 16
      if (type === 0) balloonRig(o, step(52, 18, abs(offset) / (0.597 + 0.403 * geomDetail)))
      if (type === 1) mountainFlight(o, s)
      if (type === 2)
        at(0, 2.63 + 0.052 * sin(phase * 2), 0, 0, 0, 0.125 * sin(phase * 1.6), () => plane(liveries[o.variant]))
      animalPass = 0
    }
    if (id === 2) snowman(o.variant)
    if (id === 3) {
      animalPass = 16
      if (type === 0) boat(o, s, true)
      if (type === 1) bayBoom(x, s)
      if (type === 2) skimGull(o, s, false)
      animalPass = 0
    }
    if (id === 4) pierMarketHazard(o)
  })
}
function atmosphere(pose) {
  if (skyState.submerged > 0.01) oceanLife(skyState.submerged)
  let { summit, lake } = courseAt(D)
  for (let s = summit + 62; s < lake - 76; s += 96)
    if (!expedition && s > D - 25 && s < D + 146) {
      occlusion = step(98, 146, s - D)
      gondola(s)
      occlusion = 0
    }
  weatherBand.shower()
  if (!expedition) alpineAir(pose)
}
function beacon(x, level) {
  at(x, level, 0, 0, 0, 0, () => {
    boulder(0, -0.54, 0, 9.4, 3.966, 9, 0x745349)
    for (let j = 0; j < 5; j++) {
      let r = 3.844 - j * 0.362
      cyl(0, 2.1 + j * 2.18, 0, r, 2.18, j % 2 ? 0xb93425 : 0xffefc6, (r - 0.362) / r, 22, 3.22)
      if (j % 2 === 0) round(0, 2.06 + j * 2.18, r * 0.475, 0.336, 0.641, 0.168, 0.128, ink)
    }
    cyl(0, 12.2, 0, 3.14, 0.39, ink, 1, 24)
    for (let i = 0; i < 16; i++) {
      const p = j => [1.462 * cos((j * PI) / 8), 13.245, 1.462 * sin((j * PI) / 8)]
      rod(p(i), p(i + 1), 0.061, ink)
      rod(p(i), [p(i)[0], 12.357, p(i)[2]], 0.055, ink)
    }
    cyl(0, 13.01, 0, 1.856, 1.32, 0xffd676, 1, 16, 3.93)
    for (let j = 0; j < 8; j++) cyl(sin((j * PI) / 4), 13.05, cos((j * PI) / 4), 0.093, 1.35, ink)
    cyl(0, 14.26, 0, 3.16, 1.27, 0xc33b1e, 0.05, 24)
    ball(0, 14.97, 0, 0.247, 0.247, 0.247, cream, 3.93)
    // Two opposing lenses sweep the spray. The shaft stays above the
    // channel and turns with the tower clock, independent of the rider.
    const old = occlusion,
      night = 1 - skyState.day
    if (night > 0)
      for (const a of signs) {
        at(0, 13.013, 0, 0.041, 0.767 * time + (a < 0 ? PI : 0), 0, () => {
          cyl(0, 0, 0.942, 0.446, 0.91, cream, 1, 12, 3.94)
          for (let j = 0; j < 3; j++) {
            const d = [3.84, 10.58, 22.83][j],
              w = 0.883 + 0.173 * d
            occlusion = 1 - (1 - old) * night * (0.42 - 0.109 * j)
            draw(softPuff, 0, 0, d, w, w * 0.717, d * 2.076, 0xffefbd, 8.32)
          }
        })
        occlusion = old
      }
  })
}
