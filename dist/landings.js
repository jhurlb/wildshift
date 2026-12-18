'use strict'
import { abs, at, atan2, clamp, cos, draw, gem, geomDetail, min, sin, step } from './render.js'
import { softPuff } from './models.js'
import { scorePart } from './fallbackMusic.js'
import { audio } from './sound.js'
import { courseAt, height, signs, skyState, tilt } from './route.js'
import { newestVortex, waveY } from './dynamics.js'
import { posture, runner } from './rider.js'
import { jumpHeight } from './coastAir.js'
import { boreLevel } from './surf.js'
import { spawnParticle } from './game.js'
// Fire after the mount settles. Transfer bonuses and music still use
// the exact chapter boundary. The pending event travels in the rewind reel.
export function arrival(o) {
  const p = runner,
    b = line.landing
  if (p.jump > 0.017) {
    // A manual jump has its own touchdown. Leave earlier rewind frames intact.
    if (b.entry && !b.manual) line.landing = { ...b, manual: true }
    return
  }
  const air = o.id === 1,
    dive = o.id === 5
  if (b.entry) {
    if (o.wild) {
      // Grip lock is almost complete when the pilot takes the weight.
      // Skates stay on the boots until the first blade reaches the lake.
      if (o.dt < (air ? 0.17 : o.wild.water ? 0.378 : o.index === 10 ? 0.638 : 0.457)) return
    } else if (air ? o.a < 6.1 : dive ? o.dive < 3.13 : o.hop > 0.063) return
  } else if (o.hop > 0.119 && !air && !dive) return
  line.landing = null
  if (b.entry && !b.manual && !p.airTime) {
    audio.fx('mount', scorePart(o), b.perfect)
  }
  const r = p.ride,
    i = o.index,
    jet = o.id === 3,
    surf = o.id === 9
  const snow = o.id === 2 || i === 9,
    frost = i === 10
  const strand = !o.wild && o.id === 8,
    clay = i === 6 || i === 8,
    salt = i === 5
  const water = jet || surf || dive
  const plunge = dive && b.entry
  const wet = !air && !water && !snow && !frost && !strand && !clay && !salt && skyState.wet > 0.32
  const cycle = !!o.wild?.cycle,
    wide = i === 2 || i === 4
  const loose = snow || strand || clay || salt
  const pack = water
    ? 0xc6ecf4
    : snow || frost
      ? 0xe4f5ff
      : wet
        ? 0xaecbcd
        : strand
          ? 0xdeb480
          : salt
            ? 0xe8e0d4
            : i === 6
              ? 0xb78165
              : clay
                ? 0xae906a
                : 0x908784
  // Launch each sheet from the rail, tube, trailing edge or tire.
  const width = air
    ? o.wild
      ? 2.42
      : 1.09
    : water
      ? wide
        ? 0.819
        : jet
          ? o.wild
            ? 0.38
            : 0.546
          : surf
            ? 0.256
            : dive && !plunge
              ? 0.608
              : 0.33
      : snow
        ? o.wild
          ? 0.276
          : 0.137
        : strand || o.kart
          ? salt
            ? 0.921
            : 0.669
          : cycle
            ? 0.075
            : 0.212
  const back = air
    ? 0.16
    : water
      ? dive
        ? -0.51
        : surf
          ? 0.46
          : 0.195
      : snow
        ? o.wild
          ? 0.91
          : 0.443
        : cycle
          ? i === 6
            ? 0.714
            : 0.59
          : strand || o.kart
            ? 0.64
            : o.skate
              ? 0.419
              : 0.071
  const yaw = snow && !o.wild ? p.bearing : r.yaw,
    cs = cos(yaw),
    sn = sin(yaw)
  const slope = Math.tan(tilt(D))
  const level = dive && plunge ? height(courseAt(D).dive - 5) : height(D)
  const power = (b.entry ? 1.08 : 0.93) * (b.perfect ? 1.19 : 1)
  const density = water ? 14 : snow ? 10 : loose ? 9 : air ? 6 : frost || wet ? 7 : 4
  const n = Math.round(density * (0.58 + 0.42 * geomDetail))
  for (const a of signs) {
    const load = clamp(-a * (snow && !o.wild ? p.edge : r.bank))
    const side = power * (1 + 0.29 * load)
    const wing = air && !o.wild ? newestVortex()?.[a > 0 ? 'right' : 'left'] : null
    const useTip = wing && abs(wing.t - time) < 0.064
    for (let j = 0; j < n + (b.perfect ? 3 : 0); j++) {
      const shine = j >= n,
        q = shine ? (j - n) * 0.37 : (j + 0.5) / n
      const v = 0.5 + 0.5 * sin(12.381 * D + 7.97 * j + a * 2.3),
        h = 0.5 + 0.5 * cos(5.497 * j + 2.37 * a + D * 0.547)
      const mist = !shine && (air || (water || loose ? j % 3 === 1 : !frost && j === 1))
      const bubble = dive && (!plunge || (!shine && j % 4 === 0))
      const z = back + (q - 0.5) * (jet ? 1.48 : surf ? 0.929 : plunge ? 0.49 : 0.216)
      const dx = a * (width + 0.048 * (v - 0.5))
      const x = useTip ? wing.x : p.x + dx * cs + z * sn
      const s = useTip ? wing.s : D + dx * sn - z * cs
      const w = surf ? boreLevel(x, D - s) : jet || plunge ? waveY(x, s, time) : 0
      const h0 = useTip ? wing.y : level + (plunge ? 0 : slope * (s - D)) + w
      const y = air
        ? useTip
          ? 0
          : o.wild
            ? 2.36 + 1.56 * o.hop
            : 1.97 + o.hop
        : bubble
          ? plunge
            ? -0.144
            : 1.29
          : 0.047 + line.grind
      const lift = air ? 0.29 : bubble ? 1.13 : water ? 3.46 : snow ? 2.46 : loose ? 2.01 : frost ? 1.88 : 1.163
      const sideV = air ? 0.872 : bubble ? 1.16 : water ? 5.727 : snow ? 5.14 : loose ? 4.166 : 2.379
      const vx = a * side * (shine ? 3.551 + 2.76 * q : sideV * (0.379 + 0.714 * q)) + p.lineV * 0.42
      const forward = speed - min(0.64 * speed, shine ? 3.62 + 2.16 * q : 7.77 + 4.28 * h)
      const vy =
        side * (shine ? 2.297 + 1.72 * (1 - q) : lift * (0.47 + 0.93 * v) * (mist ? 0.721 : 1)) +
        (plunge ? 0 : slope * forward)
      const sz = shine
        ? 0.059 + 0.02 * v
        : mist
          ? (air ? 0.138 : 0.19) + 0.138 * v
          : bubble
            ? 0.052 + 0.054 * v
            : (water ? 0.044 : loose ? 0.036 : 0.024) * (0.649 + 0.883 * h)
      const c = shine ? (j === n ? 0xf5ffed : 0x59efeb) : air ? 0xcbebfa : pack
      spawnParticle({
        x,
        s,
        y: h0 + y,
        vx,
        vy,
        vz: -forward,
        c,
        sz,
        age: 0,
        gravity: air ? 2.38 : bubble ? -1.418 : mist ? 8.51 : 15.75,
        life: (shine ? 0.226 : air ? 0.219 : water ? 0.247 : loose ? 0.211 : 0.164) + 0.077 * h,
        landing: shine
          ? 'glint'
          : bubble
            ? 'bubble'
            : mist
              ? 'mist'
              : water || wet
                ? 'spray'
                : snow || frost
                  ? 'frost'
                  : 'grit'
      })
    }
  }
}
// Distinct 3D fragments, never a single bright clump at the body centre.
export function drawLanding(b) {
  const t = b.age,
    z = D - b.s
  const w = step(0, 0.043, t) * step(0.002, 0.13, b.life) * step(5.21, 3.19, z)
  if (w < 0.003) return
  const y = b.y - trackY,
    r = b.sz * w,
    old = occlusion
  if (b.landing === 'mist') {
    const d = r * (0.74 + 5.28 * t)
    occlusion = 1 - 0.555 * w
    at(b.x, y, z, 0, 0, -0.176 * b.vx, () => draw(softPuff, 0, 0, 0, d, d * 1.478, d * 2.374, b.c, 8.32))
  } else if (b.landing === 'bubble') {
    occlusion = 1 - 0.882 * w
    draw(gem, b.x, y, z, r, r * 1.1, r, b.c, 8.38)
  } else {
    const bright = b.landing === 'glint',
      spray = b.landing === 'spray',
      frost = b.landing === 'frost'
    const g = bright ? -0.477 : spray ? 1.805 : frost ? -0.218 : 3.03
    const stretch = bright ? 3.31 : spray ? 2.233 : frost ? 1.312 : 0.746
    at(b.x, y, z, 0, 0, -atan2(b.vx, b.vy), () =>
      draw(gem, 0, 0, 0, r * (bright ? 0.59 : 1), stretch * r, r * (bright ? 1.241 : 1.383), b.c, g)
    )
  }
  occlusion = old
}
// Kick Flow off to either side of the rider. A centre burst can obscure
// the deck and first contact when the third move is a transfer.
export function flowLift() {
  const p = runner,
    o = posture(D),
    r = p.ride
  const y = height(D) + o.hop + o.air + 0.791 + jumpHeight(o, 1.78) * p.jump + (o.surf ? r.heave : 0)
  for (const a of signs)
    for (let j = 0; j < 6; j++) {
      const q = j / 5,
        h = 0.5 + 0.5 * cos(j * 4.78 + a)
      spawnParticle({
        x: p.x + a * (0.68 + 0.15 * q),
        s: D - 0.544,
        y: y + 0.397 * q,
        vx: a * (2.95 + 0.82 * h) + 0.41 * p.lineV,
        vy: 1.41 + 2.07 * q,
        vz: -speed + min(12, 0.36 * speed) + 3.067 * h,
        gravity: 11,
        age: 0,
        life: 0.229 + 0.098 * h,
        sz: 0.037 + 0.022 * h,
        c: j % 3 ? 0x65efea : 0xddfff1,
        landing: 'glint'
      })
    }
}
