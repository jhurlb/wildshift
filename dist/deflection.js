'use strict'
import { abs, at, box, cam, clamp, cos, draw, exp, floor, gem, min, rock, rod, sin, step } from './render.js'
import { softPuff } from './models.js'
import { fallDuration } from './impacts.js'
import { audio } from './sound.js'
import { fleck } from './worldModels.js'
import { cream, hazard, height, mod, signs, tilt } from './route.js'
import { runner } from './rider.js'
import { alloy } from './crossings.js'
import { actorX, obstacleS } from './traffic.js'
import { stageAt } from './stages.js'
import { iceSlab } from './frontierScenes.js'
import { boreLevel } from './surf.js'
import { glassScale } from './shields.js'
import { balloonDeflection } from './balloon.js'
import { railCovered, railDeflection, railHeat, railPart } from './derailment.js'
import { livingDeflection } from './livingDeflection.js'
import { trafficDeflection } from './trafficDeflection.js'
import { impactSpray } from './scatter.js'
import { beachCargo } from './beachDeflection.js'
import { gateDeflection } from './gateDeflection.js'
import { freightDeflection } from './freightDeflection.js'
import { driftDeflection } from './driftDeflection.js'
import { pressureDeflection } from './pressureDeflection.js'
import { mineralDeflection, pisteDeflection } from './mountainDeflection.js'
import { rigidDeflection, snowmanDeflection } from './propDeflection.js'
import { hazardList, obstacleDepth } from './game.js'
// Classify the visible obstacle at contact. Chapter IDs describe the
// physical course. A handling ID alone can mean a kart or a brine well.
export function contactModel(h, s) {
  const { id, type: t, chapter: i, activity: a, street } = h
  if (i !== undefined) {
    if (i === 7) return ['balloon', 'bird', 'plane'][t]
    if (i >= 2 && i <= 4) {
      if (t === 2) return 'bird'
      if (t === 1) return i === 2 ? 'driftwood' : 'floats'
      return i === 3 ? 'boat' : i === 4 ? 'pier' : 'snag'
    }
    if (i === 0) return ['pallet', 'pipes', 'gantry'][t]
    if (i === 1 || i === 11) {
      if (!t) return 'car'
      if (i === 1 || stageAt(h.s)) return t === 2 ? 'gantry' : 'sign'
      return t === 1 ? 'cart' : 'awning'
    }
    if (i === 8) return ['fir', 'log', 'timber'][t]
    if (i === 9) return ['snowFir', 'snowBank', 'snowGate'][t]
    if (i === 10) return t === 2 ? 'iceGate' : 'ice'
    if (i === 5) return ['well', 'salt', 'gantry'][t]
    return t === 2 ? 'steam' : 'basalt'
  }
  if (id === 0) {
    if (!t) return 'train'
    if (t === 2) return 'gantry'
    return ['feeder', 'sleepers', 'reels'][floor(s / 34) % 3]
  }
  if (id === 1) return !t ? 'balloon' : t === 2 ? 'plane' : a === 'glider' ? 'pilot' : 'bird'
  if (id === 2) {
    const style = floor(s / 35) % 3
    return !t ? 'snowman' : t === 2 ? (style === 1 ? 'timber' : 'snowGate') : ['snowBank', 'log', 'sled'][style]
  }
  if (id === 3) return ['boat', 'floats', 'bird'][t]
  if (id === 4) return ['stall', 'cart', 'awning'][t]
  if (id === 5) return ['jelly', 'turtle', 'ray'][t]
  if (id === 6) return 'kart'
  if (id === 7) return street || (t === 2 ? 'scaffold' : t === 1 ? 'work' : h.bus ? 'bus' : 'car')
  if (id === 8) {
    if (!t) return h.relax ? 'parasol' : 'guest'
    return t === 2 ? 'rescue' : ['castle', 'board', 'cooler', 'tubes'][mod(floor(h.s / 3), 31) % 4]
  }
  if (a === 'gull') return 'bird'
  return a === 'log' ? 'driftwood' : a === 'porpoise' || a === 'planks' ? a : 'surfer'
}
const contactSounds = {
  train: 'train',
  tram: 'train',
  snowman: 'snow',
  snowFir: 'snow',
  snowBank: 'snow',
  snowGate: 'snow',
  sled: 'snow',
  ice: 'ice',
  iceGate: 'ice',
  basalt: 'rock',
  salt: 'rock',
  fir: 'wood',
  pallet: 'wood',
  sleepers: 'wood',
  log: 'wood',
  timber: 'wood',
  stall: 'produce',
  cart: 'produce',
  awning: 'wood',
  plane: 'plane',
  pilot: 'plane',
  bird: 'plane',
  balloon: 'balloon',
  guest: 'sand',
  parasol: 'sand',
  rescue: 'sand',
  castle: 'sand',
  board: 'sand',
  cooler: 'sand',
  tubes: 'sand',
  boat: 'splash',
  pier: 'splash',
  floats: 'splash',
  surfer: 'splash',
  porpoise: 'splash',
  snag: 'splash',
  driftwood: 'splash',
  planks: 'splash',
  jelly: 'underwater',
  turtle: 'underwater',
  ray: 'underwater'
}
export const contactLife = 1.2
const roadContact = new Set(['kart', 'car', 'tram', 'engine', 'bus', 'pursuit', 'stop', 'fire'])
// Each rigid model supplies both its group tags and the matching
// release animation. Only these models need a contact snapshot.
export const propMotion = new Map()
for (const [motion, kinds] of [
  [snowmanDeflection, ['snowman']],
  [beachCargo, ['cart', 'stall', 'castle', 'board', 'cooler', 'tubes']],
  [gateDeflection, ['work', 'scaffold', 'sign', 'gantry', 'awning', 'snowGate', 'timber', 'iceGate']],
  [freightDeflection, ['feeder', 'sleepers', 'reels', 'pallet', 'pipes']],
  [driftDeflection, ['fir', 'snowFir', 'snag', 'planks', 'driftwood']],
  [pressureDeflection, ['well', 'steam', 'pier']],
  [pisteDeflection, ['snowBank', 'sled', 'log']],
  [mineralDeflection, ['ice', 'basalt', 'salt']]
])
  for (const k of kinds) propMotion.set(k, motion)
export function deflect(h, nose, spend) {
  const kind = contactModel(h, nose)
  // The frozen lake has a timber drying rack on the main route and
  // survey instruments on its raised alternate line.
  const sound = kind === 'iceGate' && !stageAt(h.s) ? 'wood' : contactSounds[kind] || 'metal'
  const x = actorX(h, nose)
  // Favour the open shoulder. In a pair, steer clear of the neighbour,
  // including a rival kart staggered just behind this row.
  let side = h.l || Math.sign(x - runner.x) || ((h.variant || 0) % 2 ? 1 : -1)
  if (!h.l && hazardList().some(o => o !== h && !o.hit && o.l === side && abs(obstacleS(o) - nose) < 8)) side = -side
  const q = { kind, sound, side, spend, at: elapsed, d: D, x, nose, h: { ...h } }
  if ([freightDeflection, pisteDeflection, mineralDeflection, snowmanDeflection].includes(propMotion.get(kind))) {
    q.clearance = Infinity
    for (const o of hazardList()) {
      if (o.s > h.s + 0.5) q.clearance = min(q.clearance, o.s - nose)
      if (o === h || o.hit || abs(h.l - o.l) !== 1) continue
      const gap = obstacleS(o) - nose
      if (gap > 4 || gap < -obstacleDepth(o)) continue
      if (o.l < h.l) q.leftBusy = true
      else q.rightBusy = true
    }
  }
  if (kind === 'train') {
    q.burst = railCovered(q)
    if (!q.burst) q.side = side = 1
  }
  if (kind === 'train' || propMotion.has(kind)) q.parts = looseParts(q)
  // Rows may be culled within two frames at race speed. The immutable
  // contact list lives on the run and can be shared by rewind samples.
  line.impacts = line.impacts.filter(o => elapsed - o.at < contactLife).concat(q)
  if (spend) audio.fx('deflect', sound, side, kind, h)
}
// A wipeout pauses the course clock. Finish any earlier reactions
// during the tumble, then wind them back with the recovered pose.
function contactAge(q) {
  return elapsed - q.at + runner.fall * fallDuration
}
export function drawDeflections() {
  railHeat.power = 0
  for (const q of line.impacts) {
    const t = contactAge(q)
    if (t < 0 || t >= contactLife) continue
    if (roadContact.has(q.kind)) trafficDeflection(q, t)
    else if (q.kind === 'balloon') balloonDeflection(q, t)
    else if (q.kind === 'train') railDeflection(q, t)
    else if (q.parts) rigidDeflection(q, t)
    else livingDeflection(q, t)
    if (t < 0.57) impactWake(q, t)
    if (q.spend) impactSpray(q, t)
  }
  if (runner.fall && runner.collision) {
    const q = runner.collision,
      t = runner.fall * fallDuration
    if (q.parts && t < contactLife) rigidDeflection(q, t)
    impactSpray(q, t)
  }
}

// A short compression and release of the chase camera. Evaluate it from
// the impact time so pausing, scrubbing and replaying have the same pose.
export function impactCamera(slope) {
  if (!line.impacts.length) return
  for (const q of line.impacts) {
    const t = contactAge(q)
    if (!q.spend || t < 0 || t > 0.564) continue
    const power =
      q.sound === 'train'
        ? 1
        : q.sound === 'metal' || q.sound === 'rock'
          ? 0.786
          : q.sound === 'underwater'
            ? 0.315
            : q.sound === 'sand' || q.sound === 'splash'
              ? 0.42
              : 0.555
    const strike = step(0, 0.079, t) * step(0.469, 0.086, t) * power
    const recovery = power * step(0.196, 0.386, t) * step(0.564, 0.386, t)
    const back = 0.371 * strike - 0.049 * recovery
    cam.z += back
    cam.y += 0.066 * strike - slope * back
    cam.pitch -= 0.018 * strike - 0.002 * recovery
    cam.fov += 0.059 * strike - 0.007 * recovery
  }
}

// Positive advance moves down the course from the contact point.
// Keep the same height, bank and bend as the current length of track.
export function impactLocal(q, advance, draw) {
  const s = q.nose + advance
  at(q.x, height(s) - trackY, D - s, tilt(s), 0, 0, draw)
}
// Draw the original model at the local origin, cancelling its normal
// course transform without changing its animation or phase seed.
export function impactModel(q, model = q.h) {
  const s = obstacleS(q.h)
  at(0, 0, 0, -tilt(s), 0, 0, () => {
    at(-actorX(model, s), trackY - height(s), s - D, 0, 0, 0, () => hazard(model, s))
  })
}

// A group can span multiple meshes and disjoint calls to a shared
// builder. During ordinary rendering a tag doesn't change batching.
export function modelPart(n) {
  if (fractureFrames) buildingBay = fractureFrames[n] ??= new Map()
}
export function looseParts(q) {
  const prev = fractureFrames
  const cache = buildingBay,
    origin = M,
    prior = [occlusion, layer, laneSubject, animalPass, seed]
  const { x, nose: s } = q,
    angle = tilt(s)
  try {
    fractureFrames = []
    modelPart(0)
    M = identity
    at(0, 0, 0, -angle, 0, 0, () => at(-x, trackY - height(s), s - D, 0, 0, 0, () => hazard(q.h, s)))
    // Rewind shares immutable hits. Give each one a single compact
    // store and free the builders' spare capacity.
    let count = 0
    for (const frame of fractureFrames) if (frame) for (const bucket of frame.values()) count += bucket.i
    const groups = [],
      m = new Float32Array(count)
    let offset = 0
    for (const [slot, frame] of fractureFrames.entries())
      for (const [mesh, { i, u }] of frame || []) {
        m.set(u.subarray(0, i), offset)
        for (let p = 0; p < i; p += mesh.stride) {
          const j = q.kind === 'train' ? railPart(u[p + 3], u[p + 7], u[p + 11]) : slot
          const c =
            (Math.round(255 * u[p + 12]) << 16) | (Math.round(255 * u[p + 13]) << 8) | Math.round(255 * u[p + 14])
          const items = (groups[j] ??= [])
          items.push({ mesh, m, p: offset + p, c })
        }
        offset += i
      }
    return groups
  } finally {
    fractureFrames = prev
    buildingBay = cache
    M = origin
    ;[occlusion, layer, laneSubject, animalPass, seed] = prior
  }
}
export function pieceCenter({ m, p }) {
  return [m[p + 3], m[p + 7], m[p + 11]]
}
export function drawPieces(items, coarse = null, fine = null) {
  const frame = M,
    part = []
  for (const { mesh, m, p, c } of items) {
    for (let j = 0; j <= 8; j += 4) {
      const x = frame[j],
        y = frame[j + 1],
        z = frame[j + 2]
      for (let i = 0; i < 4; i++) part[j + i] = x * m[p + i] + y * m[p + i + 4] + z * m[p + i + 8]
      part[j + 3] += frame[j + 3]
    }
    M = part
    const fade = occlusion,
      mask = m[p + 16],
      u = mesh.stride > 17 ? m[p + 17] : 0
    if (mask > 0 && mask <= 1) occlusion = 1 - (1 - fade) * (1 - mask)
    draw(mesh === coarse ? fine : mesh, 0, 0, 0, 1, 1, 1, c, m[p + 15], u, u, mesh.stride === 19 ? m[p + 18] : 0)
    occlusion = fade
  }
  M = frame
}

// The impulse leaves a pair of broken arcs where the Aura opened.
// Every spark, splinter, bubble and droplet is a solid 3D instance.
// All trajectories are functions of the impact time, even in reverse.
function impactWake(q, t) {
  const { h, side, spend, sound: k } = q,
    travel = D - q.d
  const back = layer,
    mask = occlusion
  const wet = k === 'splash',
    sub = k === 'underwater',
    snow = k === 'snow',
    wood = k === 'wood',
    sand = k === 'sand'
  const spark = k === 'metal' || k === 'train',
    aerial = k === 'plane' || k === 'balloon'
  const low = wet ? 0.13 : sub ? 1.42 : aerial ? 1.56 : h.type === 2 ? 1.91 : h.type === 1 ? 0.527 : spark ? 0.47 : 0.83
  const swell = (x, z) => (h.id === 9 ? boreLevel(x, z) : 0)
  layer = 2
  if (spend && t < 0.29) {
    const f = 1 - exp(-10 * t),
      w = 1.04 + 1.465 * f,
      z = 0.47 - 2.61 * f + travel * (1 - exp(-0.63 * t))
    const cy = height(D - z) - trackY + swell(q.x, z) + clamp(low, 0.76, 1.62)
    const hot = step(0.29, 0.073, t)
    occlusion = 1 - 0.9 * hot
    for (const a of signs) {
      const rim = (j, r = w) => [q.x + a * r * cos(j), cy + r * 0.721 * sin(j), z - 0.322 * sin(1.9 * j)]
      for (let j = -2; j < 4; j++) {
        if (!j) continue
        const u = 0.353 * j - 0.082 - 0.28 * f
        rod(rim(u), rim(u + 0.259), 0.051 * (1 - 0.57 * f), j === 1 ? 0xffe39c : 0x60fff2, 0.56, 6, 8.043)
        if (j % 2) rod(rim(u - 0.123, w + 0.167), rim(u + 0.038, w + 0.167), 0.022, 0xfff8dc, 0.47, 5, 8.042)
      }
    }
  }
  if (spend && spark && t < 0.371) {
    // Glowing scales are peeled off the edge in front of the player.
    // Vary the material between enamel, brass and hot bare metal.
    const rail = k === 'train'
    for (let i = 0; i < (rail ? 24 : 13); i++) {
      const a = i % 2 ? 1 : -1,
        u = mod(0.618 * i + h.s * 0.195, 1),
        v = mod(0.357 * i + 0.173 * h.s, 1)
      const f = (t - 0.049 * u) / (0.21 + 0.106 * v)
      if (f <= 0 || f >= 1) continue
      const x = q.x + a * (0.65 + 0.27 * u + (1.53 + 2.1 * v) * f)
      const z = travel * (1 - exp(-0.75 * t)) - 0.57 - 1.66 * f * (2 - v)
      const y = height(D - z) - trackY + low + (rail ? 1.336 : 1.03) * u + f * (1.36 + v) - f * f * 2.342
      const size = (rail ? 0.188 : 0.124) * (0.53 + 0.91 * v)
      occlusion = 1 - 0.963 * step(1, 0.56, f)
      at(x, y, z, 6.73 * f + i, 7.196 * u + 5.12 * f, a * (1.31 + f * 4.71), () => {
        draw(
          glassScale,
          0,
          0,
          0,
          size * 0.471,
          size,
          0.022,
          i % 3 ? (i % 4 ? alloy : 0xf0ba59) : h.color || 0xe07229,
          6.52
        )
        if (i % 3 === 1) draw(gem, 0, 0, 0.01, size * 0.183, size * 0.85, 0.038, 0x88fff5, 8.041)
      })
    }
  }
  const count = spend ? (spark || snow ? 43 : 34) : 14
  for (let j = 0; j < count; j++) {
    const a = (j % 2 ? 1 : -1) * side,
      u = mod(h.s * 0.057 + j * 0.618, 1),
      v = mod(j * 0.3729 + h.s * 0.113, 1)
    const life = 0.265 + 0.298 * v
    if (t >= life) continue
    const f = t / life,
      glow = step(1, 0.61, f),
      drift = 0.28 + 0.72 * u
    const dx = 0.24 + 0.63 * v + t * (3.46 + 7.52 * u) * (1 - 0.31 * f)
    const x = q.x + a * dx
    const z = travel * (1 - exp(-(0.37 + 1.02 * v) * t)) - (0.49 + 0.59 * v) - t * (2.2 + 11.6 * u)
    if (z > cam.z - 0.39) continue
    const y0 = low + 0.14 * sin(5.35 * j)
    const g = sub ? -1.4 : snow || sand ? 10.1 : 14.9
    const y1 = y0 + (sub ? 2.2 * u : 1.43 + v * 7.34) * t - g * t * t
    if (y1 < 0 && !sub) continue
    const y = y1 + height(D - z) - trackY + swell(x, z)
    occlusion = 1 - glow * (spend ? 0.94 : 0.67) * step(cam.z - 0.39, cam.z - 2.37, z)
    const size = (0.039 + 0.084 * drift) * glow
    const s = sin(j * 19 + q.nose)
    if (j % 6 === 0 || spark || aerial) {
      const amber = (spark && j % 3) || j % 7 === 0
      const c = amber ? (u > 0.58 ? 0xfff2a4 : 0xff8827) : u > 0.61 ? cream : 0x5cfada
      const stretch = 0.21 + 0.62 * (1 - f) * v
      rod(
        [x, y, z],
        [x + a * stretch * 0.63, y + stretch * (0.65 - 1.22 * f), z + stretch],
        size * (spark ? 0.407 : 0.47),
        c,
        0.098,
        5,
        8.045
      )
    } else if (sub) {
      draw(softPuff, x, y, z, size * 1.56, size * 1.65, size * 1.59, 0xcaffff, 8.39)
    } else if ((snow || sand || wet) && j % 3 === 1) {
      const r = size * (2.29 + 4.41 * f)
      occlusion = 1 - (1 - occlusion) * 0.67
      draw(softPuff, x, y, z, r * 1.36, r, r * 1.94, sand ? 0xffcc82 : 0xe8f9ff, 8.31)
    } else {
      at(x, y, z, j + 7 * t, 4.6 * t * s, a * (1.81 * t - 1.02), () => {
        if (wet) draw(gem, 0, 0, 0, size * 0.67, size * 1.65, size, 0xb9ecff, 1.805)
        else if (snow) draw(softPuff, 0, 0, 0, size * 1.4, size, size * 1.32, 0xe9f8ff, 8.352)
        else if (sand) draw(rock, 0, 0, 0, size * 1.4, size, size * 1.81, 0xf2bc69, 7.12)
        else if (wood) box(0, 0, 0, size * 0.577, size * 0.52, size * (s + 3.67), u < 0.32 ? 0x874a28 : 0xf1b671, 3.04)
        else if (k === 'produce')
          draw(fleck, 0, 0, 0, size, size * 1.41, size * 1.23, u > 0.54 ? 0xffca27 : 0xd23b11, 4.17)
        else if (k === 'ice') draw(iceSlab, 0, 0, 0, size * 1.54, size * 2.91, size, 0xb8f7ff, 2.64)
        else
          draw(
            rock,
            0,
            0,
            0,
            size * 1.94,
            size * 1.88,
            size * 1.21,
            q.kind === 'salt' ? 0xffe9c2 : u < 0.32 ? 0xff6421 : 0x4e332c,
            3.45
          )
      })
    }
  }
  occlusion = mask
  layer = back
}
