'use strict'
import { showFailure, uiState } from './failsafe.js'
import { frontier } from './frontier.js'
import {
  H,
  PI,
  TAU,
  W,
  abs,
  at,
  atan2,
  cam,
  canvas,
  clamp,
  cos,
  damp,
  draw,
  ease,
  floor,
  flush,
  gem,
  max,
  min,
  mix,
  prism,
  qualityControl,
  sealShadows,
  sin,
  step
} from './render.js'
import { softPuff } from './models.js'
import { prepareAmbience } from './ambience.js'
import { fallDuration } from './impacts.js'
import { audio } from './sound.js'
import { transferMarker } from './worldModels.js'
import { airFront } from './updraft.js'
import { yetiTime } from './frostline.js'
import {
  LANE,
  acceleration,
  atmosphere,
  courseAt,
  cream,
  distanceScenery,
  entities,
  hazard,
  height,
  lanes,
  mod,
  positionAt,
  routes,
  runState,
  section,
  skyState,
  speedAt,
  startD,
  startSpeed,
  tilt,
  timeAt,
  twinkle,
  weather,
  world
} from './route.js'
import { auraRing, boostPickup, coin } from './pickups.js'
import { clothStep, drawTrails, newCloth, resetTrails, shieldTrail, trailTick, waterline } from './dynamics.js'
import { newRide, redirect, rideTick } from './handling.js'
import { poseTick, steer } from './motion.js'
import { avatar, posture, runner } from './rider.js'
import { coversCar, planStreet, reserveCurbs, streetLength } from './highStreet.js'
import { crossings } from './crossings.js'
import { hot, hud, hudInk } from './interface.js'
import { actorX, aimLights, obstacleS, occupiesLane, resetTraffic, scheduleActor, trafficTick } from './traffic.js'
import { diveTrick } from './air.js'
import { jumpHeight } from './coastAir.js'
import { drawLanding } from './landings.js'
import {
  closePass,
  journal,
  lineInput,
  lineTick,
  loseLine,
  pickupY,
  resetLine,
  saveRecord,
  saveValue,
  savedValue,
  storeJournal,
  touchdown,
  unlocked
} from './lines.js'
import { featureMove, scoreOvertake, stagePlan, stageScene } from './stages.js'
import { drawKickers, rampCamera, tickKickers } from './jumps.js'
import {
  bankBoost,
  boostCamera,
  boostGain,
  boostStep,
  boostWake,
  cutBoost,
  fireBoost,
  takeCoin,
  traceBoost
} from './boost.js'
import { boreLevel, boreSpray } from './surf.js'
import { dev, devSequence, rideList } from './ledger.js'
import { finishScore, scoreControl } from './records.js'
import { shieldControl } from './shields.js'
import {
  markImpact,
  queueRecovery,
  recordFrame,
  reel,
  resetReel,
  rewindPower,
  rewindRun,
  rewindTick,
  rewindWake
} from './rewind.js'
import { contactModel, deflect, drawDeflections, impactCamera, looseParts } from './deflection.js'
export let muted = false,
  best = 0
const bestKey = () => (runState.expedition ? 'frontier' : 'best')
best = +savedValue(bestKey()) || 0
muted = savedValue('mute') === '1'
export const distance = () => max(0, floor(D - (runState.practice?.start ?? startD)))
function spawnHazard(s, l, type, id, color) {
  entities.hazards.push({ s, l, type, id, color, hit: false })
}
export function hazardList() {
  return entities.hazards
}
export function removeHazard(h) {
  entities.hazards.splice(entities.hazards.indexOf(h), 1)
}
function newestHazard() {
  return entities.hazards.at(-1)
}
function dropPassedHazards() {
  entities.hazards = entities.hazards.filter(h => h.s > D || obstacleS(h) > D - 10 - obstacleDepth(h))
}
function clearHazards() {
  entities.hazards = []
}
export function snapshotHazards() {
  return entities.hazards.map(h => ({ ...h }))
}
export function restoreHazards(list) {
  entities.hazards = list
}
function spawnCoin(s, l, y = 1.04, ring = false, line = null) {
  entities.tokens.push({ s, l, y, ring, line, collected: false })
}
function newestCoin() {
  return entities.tokens.at(-1)
}
function dropPassedCoins() {
  entities.tokens = entities.tokens.filter(c => c.s > D - 10)
}
function clearCoins() {
  entities.tokens = []
}
export function coinList() {
  return entities.tokens
}
export function keepCoins(test) {
  entities.tokens = entities.tokens.filter(test)
}
export function snapshotCoins() {
  return entities.tokens.slice()
}
export function restoreCoins(list) {
  entities.tokens = list
}
export function spawnParticle(b) {
  entities.particles.push(b)
}
function clearParticles() {
  entities.particles = []
}
export function snapshotParticles() {
  return entities.particles.map(b => ({ ...b }))
}
export function restoreParticles(list) {
  entities.particles = list
}
export const transferLineCoins = 17,
  transferLineBonus = 10,
  spareAuraCoins = 15,
  comboWindow = 0.58
export const coinGap = s => max(2.7, speedAt(s) * 0.079)
const plainLayout = { rowSpacing: 27, clearance: 1.6, openingTypes: [], coinHeight: 1.04, arcHeight: 2.66 },
  skimLayout = { ...plainLayout, openingTypes: [1, 0, 2], coinHeight: 1.5, arcHeight: 3.04 }
const rideLayouts = [
  { ...plainLayout, rowSpacing: 30, clearance: 9 },
  skimLayout,
  plainLayout,
  { ...plainLayout, openingTypes: [0] },
  plainLayout,
  skimLayout,
  plainLayout,
  { ...plainLayout, clearance: 9 },
  plainLayout,
  plainLayout
]
export const cruisingHeight = id => (rideLayouts[id] ?? plainLayout).coinHeight
function transitionLine(edge, lane, side) {
  const line = { count: 0 },
    at = timeAt(edge)
  let mid = lane === 0 ? side : 0,
    exit = lane === 0 ? 0 : -lane
  for (let [l, first, n] of [
    [lane, -2.18, 5],
    [mid, -1.38, 5],
    [exit, -0.57, 12]
  ]) {
    for (let j = 0; j < n; j++) {
      let s = positionAt(at + first + j * 0.103),
        p = posture(s)
      spawnCoin(s, l, 1.04 + 0.49 * p.air + 0.13 * p.jet + p.hop, false, line)
    }
  }
}
const flyerDepth = h => (h.activity === 'flock' ? 2.86 : h.activity === 'glider' ? 1.06 : 0)
const sharedDepth = (h, blocker) => flyerDepth(h) || (h.street ? streetLength[h.street] : h.type ? 0.51 : blocker)
const nearFront = () => 0.43
const plainObstacles = { depth: h => sharedDepth(h, 0.6), front: nearFront }
const rideObstacles = [
  { depth: h => sharedDepth(h, h.coach ? 17.53 : 8.99), front: nearFront },
  { depth: h => flyerDepth(h) || (h.type === 2 ? 1.72 : h.type ? 0.6 : 1.17), front: h => airFront(h) },
  plainObstacles,
  { depth: h => (h.type ? sharedDepth(h) : flyerDepth(h) || 2.04), front: h => (!h.type ? 2.05 : 0.43) },
  plainObstacles,
  { depth: h => flyerDepth(h) || (h.type === 2 ? 1.64 : 1), front: () => 1 },
  { depth: h => sharedDepth(h, 1.21), front: h => (!h.type ? 1.38 : 0.43) },
  { depth: h => sharedDepth(h, h.bus ? 7.85 : 4.08), front: nearFront },
  { depth: h => (h.type ? 0.77 : 1.08), front: h => (h.type ? 1.19 : 1.73) },
  {
    depth: h => (h.activity === 'log' ? 0.57 : h.activity === 'planks' ? 0.66 : h.type === 2 ? 0.75 : 1.25),
    front: (h, back) => (h.activity === 'paddler' || !h.type ? 1.25 : min(0.9, back))
  }
]
export function obstacleDepth(h) {
  // Rain Steps has full-size parked cars. Only Azure Coast uses the
  // road family's moving vehicles. Still Fjord has much shorter ice.
  if (h.chapter === 11 && !h.type) return 4.08
  if (h.chapter !== undefined && h.chapter !== 1 && h.id !== 3 && h.id !== 1) return h.type ? 0.65 : 1.12
  return (rideObstacles[h.id] ?? plainObstacles).depth(h)
}
function generate(sec) {
  const { start: base, id, len, finish } = sec
  const layout = rideLayouts[id] ?? plainLayout
  const path = []
  let rng = (((base + 8) * 3511) ^ runState.seed) >>> 0
  const dice = () => {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0
    return rng / 4294967296
  }
  let trail = 0,
    u = max(48, 1.39 * speedAt(base)) + 5 * dice(),
    row = 0,
    wide = false
  if (!base && sec.wild) u = 87
  if (!base && !sec.wild) {
    spawnHazard(38.4, -1, 0, 0, 0xb45522)
    newestHazard().coach = true
    for (let j = 0; j < 5; j++) spawnCoin(36.37 + j * 2.067, 1, 0.719)
    for (let s = 49; s < 84; s += 2.8) spawnCoin(s, 0)
    u = 92
  }
  // Plan the actual obstacle positions, including random spacing, before placing rewards.
  // Keep a lane-change window after the tail of each 9 m train.
  const rows = []
  const margin = speedAt(finish) * 2.72
  const circuit = !sec.wild && id === 6
  if (circuit) {
    // Twenty-four gaps in a field of 31. Work in seconds so a boosted
    // run or a second lap never pushes the lead kart into the finish.
    const first = timeAt(base) + 1.48,
      last = timeAt(finish) - 2.81
    for (let j = 0; j < 24; j++) {
      const t = mix(first, last, j / 23) + (j && j < 23 ? (dice() - 0.5) * 0.206 : 0)
      rows.push(positionAt(t) - base)
    }
  } else
    while (u < len - margin) {
      if (id === 7) {
        // Reserve the zebra crossing and side street for moving traffic. Even
        // the longest bus has room to move between two intersections.
        const fromCrossing = mod(u - 25 + 28, 60) - 28
        if (fromCrossing < 5.5) u += 5.5 - fromCrossing
        if (u >= len - margin) break
      }
      rows.push(u)
      u += max(layout.rowSpacing, 35 - (base + u) / 720, 0.725 * speedAt(base + u) + layout.clearance) + dice() * 3
    }
  const rings = max(2, Math.round(rows.length / 10))
  const ringRows = new Set(Array.from({ length: rings }, (_, j) => floor((rows.length * (j + 0.5)) / rings)))
  const move = featureMove(sec),
    feature = floor(rows.length * 0.434)
  const counts = [0, 0, 0]
  for (; row < rows.length; row++) {
    u = rows[row]
    let next = lanes.filter(a => a !== trail)
    let safe = next[floor(dice() * 2)]
    // Leave one swipe for the takeoff and one for the landing. Keep the
    // random draw so the rest of the obstacle sequence stays in sync.
    if (move === 'LAUNCH' && trail && (row === feature || row === feature + 1)) safe = 0
    if (!base && row === 0) safe = 1
    // Ease new runs in without two full-width shifts in a row.
    if (runState.seed && !base && row < openingRows && wide) safe = 0
    wide = abs(safe - trail) === 2
    let options = lanes.filter(a => a !== safe)
    const pairGrid = circuit && [1, 4, 8, 12, 15, 19, 22].includes(row)
    let pair = circuit ? pairGrid : dice() < min(0.87, 0.42 + (base + u) / 10500)
    let block = options.includes(trail) ? trail : options[0]
    let alt = options.find(a => a !== block)
    let type = floor(dice() * 3)
    if (!base && row < 3) {
      type = [0, 1, 2][row]
      pair = row === 2
    }
    if (row < layout.openingTypes.length) type = layout.openingTypes[row]
    if (id === 8 && row % 4 < (sec.wild ? 2 : 3)) type = 0
    if (circuit) type = 0
    let color = dice() > 0.39 ? 0xf33a25 : 0x0eb6d0
    spawnHazard(base + u, block, type, id, color)
    if (pair) {
      const second = circuit ? 0 : (type + 1 + floor(dice() * 2)) % 3
      const stagger = circuit ? 0.093 * speedAt(base + u) : 0
      spawnHazard(base + u + stagger, alt, !sec.wild && id === 8 && row % 3 === 1 ? 0 : second, id, color)
    }
    const blockRow = hazardList().slice(pair ? -2 : -1)
    if (!sec.wild && id === 7) {
      planStreet(section(base + u), row, blockRow)
      type = blockRow[0].type
    }
    for (const h of blockRow) {
      if (sec.wild) h.chapter = sec.index
      scheduleActor(
        h,
        section(h.s),
        base + (rows[row - 1] ?? 8),
        base + (rows[row + 1] ?? len - 1.6 * speedAt(finish)),
        counts[h.type]++
      )
    }
    const gap = coinGap(base + u)
    const compact = id === 7 && !sec.wild && blockRow.some(h => coversCar(h, trail, safe, gap))
    let special = ringRows.has(row)
    for (let j = -3; j <= 4; j++) {
      let y = cruisingHeight(id)
      if (special && abs(j) < 2) continue
      spawnCoin(base + u + j * gap, safe, y + 0.076 * cos(j * 0.8))
      // Emphasize the first pickups in the safe lane. Leave the trailing
      // coins at normal scale so the previous turn recedes.
      if (j <= 0) newestCoin().guide = j < 0 ? 1 : 0.42
      if (compact && j < -1) newestCoin().compact = true
    }
    if (special) spawnCoin(base + u, safe, 1.47, true)
    // An optional arc this early reads as the main route.
    if (type === 1 && row % 2 && (!runState.seed || base || row >= 3))
      for (let j = -2; j <= 2; j++) {
        spawnCoin(base + u + j * gap * 0.92, block, layout.arcHeight - 0.201 * j * j)
        if (runState.seed) newestCoin().bonus = true
      }
    path.push({ s: base + u, l: safe, ring: special })
    trail = safe
  }
  stagePlan(sec, path, move, path[feature])
  if (runState.seed && !circuit) blockTrail(sec, path, counts, dice)
  if (!sec.wild && id === 7) reserveCurbs(sec)
  if (circuit) Object.assign(line.forks.get(base), { place: counts[0] + 1, starters: counts[0] + 1, passedAt: -10 })
  transitionLine(finish, trail, dice() > 0.5 ? 1 : -1)
}
export const trailShare = 0.4
const trailWarmup = 20,
  openingRows = 7
// Put something to jump or duck in the coin lane on some rows. Rows that already
// ask for a move stay open. A jump lasts longer than the gap between two rows, so
// only ducks follow a two-lane shift, and at most one pair of them per ride runs back
// to back.
// Seed 0 keeps the original open trail.
function blockTrail(sec, path, counts, dice) {
  const plan = line.forks.get(sec.start)
  if (!plan) return
  const cues = [plan.gate, plan.mid, plan.skill].map(r => timeAt(r.s))
  const boost = coinList().find(o => o.boost && o.s >= sec.start && o.s < sec.finish)
  const open = path.filter((row, i) => {
    const t = timeAt(row.s)
    return (
      i &&
      t > trailWarmup &&
      !row.ring &&
      row.s !== boost?.s &&
      !plan.event.includes(row) &&
      cues.every(q => abs(t - q) > 0.6) &&
      !plan.kickers?.some(k => t > k.at - 0.35 && t < k.at + 1.1)
    )
  })
  const street = !sec.wild && sec.id === 7
  const order = open
    .map(row => {
      const i = path.indexOf(row)
      return { i, key: dice(), wide: abs(row.l - path[i - 1].l) === 2, posts: !street || row.l < 0 }
    })
    .sort((a, b) => a.key - b.key)
  const shut = i => path[i]?.blocked
  let left = Math.round(path.length * trailShare),
    pairs = 1
  function fill(count, type, fits) {
    for (const o of order) {
      if (!count || !left) return
      if (shut(o.i) || !fits(o)) continue
      closeTrail(sec, path, o.i, type, counts)
      count--
      left--
    }
  }
  const alone = o => !shut(o.i - 1) && !shut(o.i + 1),
    jump = o => !o.wide && alone(o),
    // Scaffold posts only fit the left curb of the street.
    duck = o => o.posts && alone(o)
  fill(Math.ceil(left / 2), 1, jump)
  fill(left, 2, duck)
  fill(left, 1, jump)
  fill(left, 2, o => {
    const near = [-1, 1].filter(j => shut(o.i + j))
    return o.posts && near.length === 1 && shut(o.i + near[0]) === 2 && !shut(o.i + 2 * near[0]) && pairs-- > 0
  })
}
// The coin lane only ever gets a low or high obstacle. Anything solid here could
// leave no way through beside the two lanes the row may already block.
function closeTrail(sec, path, i, type, counts) {
  const row = path[i],
    gap = coinGap(row.s)
  spawnHazard(row.s, row.l, type, sec.id, 0xf33a25)
  const h = newestHazard()
  h.trail = true
  if (sec.wild) h.chapter = sec.index
  if (!sec.wild && sec.id === 7) h.street = type === 1 ? 'work' : 'scaffold'
  const next = path[i + 1]?.s ?? sec.finish - 1.6 * speedAt(sec.finish)
  scheduleActor(h, section(h.s), path[i - 1].s, next, counts[type]++)
  row.blocked = type
  // Lift the coins over a low obstacle and drop them under a high one.
  const { coinHeight, arcHeight } = rideLayouts[sec.id] ?? plainLayout
  for (const c of coinList()) {
    const j = (c.s - row.s) / gap
    if (c.l !== row.l || c.line || abs(j) > 2.1) continue
    c.y = row.blocked === 1 ? arcHeight - 0.201 * j * j : coinHeight - 0.72 + 0.1 * j * j
  }
}
function extend() {
  // Build through the complete 1.79 s practice approach, including fast late entries.
  while (runState.through < D + max(170, speed * 2.05)) {
    let r = section(runState.through)
    generate(r)
    runState.through = r.finish
  }
  dropPassedHazards()
  dropPassedCoins()
}
// Each run draws a new obstacle layout. The seed stays put through a rewind,
// so the rows ahead are the ones the rider already saw. Seed 0 is the original
// layout, which the test hosts pin.
function drawSeed() {
  return globalThis.crypto?.getRandomValues?.(new Uint32Array(1))[0] ?? 0
}
function resetRunState() {
  dev.prefix = ''
  resetLine()
  resetReel()
  runResult = null
  runState.practice = null
  D = startD
  time = elapsed = runState.score = runState.combo = speed = runState.through = runState.noteTime = 0
  runState.lastCoin = -10
  runState.record = false
  runState.seed = drawSeed()
}
function enterPractice(slot) {
  // Enter on the clear run-up to the actual transfer, using the same clock
  // and row generator as a full run. Never generate the entire tour on a seek.
  const edge = courseAt(0).edges[slot]
  if (slot) {
    time = elapsed = timeAt(edge) - 1.79
    D = positionAt(elapsed)
    runState.through = section(D).start
    speed = speedAt(D)
  }
  runState.practice = { slot, start: D }
}
function clearWorld() {
  clearParticles()
  clearHazards()
  clearCoins()
  runState.usedControls = false
  resetTrails()
  resetTraffic()
}
function resetRider() {
  Object.assign(runner, {
    ride: newRide(),
    cloth: newCloth(),
    x: 0,
    from: 0,
    lineX: 0,
    lineV: 0,
    startV: 0,
    snowV: 0,
    edge: 0,
    pressure: 0,
    bearing: 0,
    target: 0,
    shift: 1,
    roll: 0,
    jump: 0,
    vy: 0,
    low: 0,
    duckPhase: 0,
    crouch: 0,
    age: 0,
    stride: 0,
    lead: 1,
    impulse: 0,
    cut: 0,
    bank: 0,
    bankVelocity: 0,
    land: 0,
    landVelocity: 0,
    lastHop: 0,
    chest: 0,
    inv: 0,
    charged: -10,
    shield: false,
    fall: 0,
    collision: null,
    airTime: 0,
    buffer: null,
    pace: 0
  })
}
function ready(slot = null) {
  resetRunState()
  if (slot !== null) enterPractice(slot)
  clearWorld()
  extend()
  resetRider()
  cam.x = 0
  cam.roll = 0
  uiState.mode = 'home'
  if (runState.practice) {
    runner.age = step(0, 0.42, elapsed)
    weather(D)
  }
}
function play() {
  if (uiState.mode !== 'home') ready(runState.practice?.slot)
  uiState.mode = 'play'
  speed = speedAt(D)
  audio.setLive(true, true)
  audio.fx('begin')
}
function pause() {
  if (uiState.mode === 'play') {
    uiState.mode = 'pause'
    audio.setLive(false)
  }
  if (uiState.mode === 'rewind') {
    reel.hold = true
    audio.setLive(false)
  }
}
function unpause() {
  if (uiState.mode === 'pause') {
    uiState.mode = 'play'
    audio.setLive(true)
  }
  if (uiState.mode === 'rewind' && reel.hold) {
    reel.hold = false
    audio.fx('reverse', reel.age)
  }
}
export function choose(id) {
  audio.open()
  if (id === 'rewind') {
    rewindRun()
    return
  }
  if (scoreControl(id) || shieldControl(id)) return
  if (id === 'audio') {
    muted = !muted
    audio.volume()
    saveValue('mute', muted ? '1' : '0')
    if (!muted) audio.fx('coin')
  } else if (id === 'boost') action('boost')
  else if (id === 'log') uiState.mode = 'log'
  else if (id === 'dev' && uiState.mode === 'rides') uiState.mode = 'dev'
  else if (id === 'frames' && uiState.mode === 'dev') uiState.showFPS = !uiState.showFPS
  else if (id === 'rides' && (uiState.mode === 'dev' || runState.practice)) {
    uiState.rideCursor = runState.practice?.slot ?? 0
    ready()
    uiState.mode = 'rides'
  } else if (uiState.mode === 'rides' && /^ride[0-9]+$/.test(id)) {
    const slot = Number(id.slice(4))
    if (slot < rideList().length) {
      ready(slot)
      play()
    }
  } else if (id === 'coast' || id === 'frontier') {
    const source = uiState.mode,
      clock = time
    runState.expedition = id === 'frontier'
    best = +savedValue(bestKey()) || 0
    ready()
    uiState.mode = source === 'dev' ? 'dev' : source === 'home' ? 'home' : 'log'
    if (uiState.mode === 'home' || uiState.mode === 'dev') time = clock
  } else if (id.startsWith('dye') && +id.slice(3) < unlocked()) {
    journal.coat = +id.slice(3)
    storeJournal()
  } else if (id === 'play' || id === 'retry') play()
  else if (id === 'pause') pause()
  else if (id === 'help') uiState.mode = 'help'
  else if (id === 'home' || id === 'close') {
    audio.setLive(false)
    ready()
  } else if (id === 'resume') unpause()
}
export function action(a) {
  let p = runner
  if (uiState.mode !== 'play') return
  runState.usedControls = true
  if (a === 'boost') {
    fireBoost()
    return
  }
  if (lineInput(a)) return
  if (a === 'left' || a === 'right') {
    let l = clamp(p.target + (a === 'left' ? -1 : 1), -1, 1)
    if (l !== p.target) {
      redirect(p, posture(D), l)
      audio.fx('shift')
    }
  }
  if (a === 'up') {
    if (!p.jump) {
      if (!p.duckPhase) p.lead = cos(p.stride) >= 0 ? 1 : -1
      p.airTime = 0.0001
      p.crouch = 0
      audio.fx('jump')
    }
  }
  if (a === 'down') {
    if (!p.jump && !p.crouch && !p.duckPhase) p.lead = cos(p.stride) >= 0 ? 1 : -1
    p.crouch = 0.67
    p.buffer = null
    audio.fx('dive')
  }
}
export function notifyGame(message) {
  runState.note = message
  runState.noteTime = 1.7
}
export function puff(x, y, s, c, count = 8, k = 1) {
  for (let i = 0; i < count; i++) {
    let a = TAU * Math.random(),
      r = (0.8 + Math.random() * 2.1) * k
    spawnParticle({
      x,
      y,
      s,
      vx: sin(a) * r,
      vy: (Math.random() * 4.8 - 1) * k,
      vz: cos(a) * r - 3,
      life: 0.24 + Math.random() * 0.27,
      sz: (0.06 + Math.random() * 0.095) * k,
      c
    })
  }
}
// Pickups shatter around the rider along the rim. Starting every spark
// at the centre formed an opaque mass between the camera and the board.
function pickupBurst(o, ring) {
  const x = o.l * LANE,
    s = o.s,
    h = pickupY(o) + (section(s).id === 9 ? boreLevel(x, D - s) : 0)
  const n = ring ? 22 : o.boost ? 16 : 5,
    offset = 2.41 * runState.combo + s
  for (let j = 0; j < n; j++) {
    const a = offset + (j * TAU) / n,
      dx = cos(a),
      dy = sin(a),
      v = 0.68 + 0.32 * sin(j * 13.117 + s)
    const r = ring ? 0.908 : o.boost ? 0.558 : 0.193
    spawnParticle({
      x: x + r * dx,
      y: h + r * dy,
      s: s - 0.142 * v,
      vx: dx * (ring ? 5.28 : o.boost ? 3.65 : 1.59) * v,
      vy: dy * (ring ? 4.19 : o.boost ? 3.1 : 1.56) + 0.79,
      vz: -speed * (0.35 + 0.25 * v),
      life: (ring ? 0.282 : o.boost ? 0.239 : 0.174) + 0.078 * v,
      sz: (ring || o.boost ? 0.053 : 0.042) * (0.61 + 0.49 * v),
      spark: true,
      c: ring ? (j % 3 ? 0x52ecd9 : 0xd3fffc) : o.boost ? (j % 3 ? 0xff5e0c : 0xfff4d7) : j % 3 ? 0xffbc27 : 0xffea74
    })
  }
}
function moveParticles(dt) {
  entities.particles = entities.particles.filter(b => {
    if (b.powder || b.landing) b.age += dt
    b.life -= dt
    b.x += b.vx * dt
    b.y += dt * b.vy
    b.vy -= (b.gravity ?? (b.droplet || b.powder ? 15 : 8)) * dt
    b.s -= b.vz * dt
    return b.life > 0 && D - b.s < 9
  })
}
function movingEffects(dt, pose) {
  let p = runner
  moveParticles(dt)
  if (p.shield && uiState.mode === 'play') shieldTrail(p, pose, dt)
  if (p.jump > 0.06 || pose.hop > 0.12 || uiState.mode !== 'play') return
  trailTick(pose, dt)
  if (pose.id === 0 && p.low > 0.66 && Math.random() < dt * 39) {
    const a = p.lead
    spawnParticle({
      x: p.x - a * 0.358,
      y: 0.158,
      s: D - 0.68,
      vx: -a * (0.42 + Math.random()),
      vy: 0.41 + 0.91 * Math.random(),
      vz: 2.4,
      life: 0.217,
      sz: 0.061,
      c: Math.random() < 0.5 ? 0xab8d68 : 0xe2cea2,
      chip: true
    })
  }
}
function finish() {
  markImpact()
  cutBoost()
  finishScore()
  if (!runState.practice) saveRecord()
  uiState.mode = 'fall'
  runner.fall = 0
  runState.record = !runState.practice && distance() > best
  if (runState.record) {
    best = distance()
    saveValue(bestKey(), best)
  }
  audio.setLive(false)
  audio.fx('crash')
}
export const auraSaveGrace = 1.65
function collectCoins(p, pose) {
  for (let o of coinList()) {
    if (o.collected || abs(o.s - D) > 1.06 || abs(p.x - o.l * LANE) > 1.08) continue
    let y = o.line ? o.y : cruisingHeight(section(o.s).id)
    if (!o.ring && abs(pickupY(o) - (y + jumpHeight(pose, 1.8) * p.jump - 0.41 * p.low)) > 1.13) continue
    o.collected = true
    if (o.ring) {
      if (p.shield) {
        runState.score += spareAuraCoins
        notifyGame(`+${spareAuraCoins} COINS`)
      } else {
        p.shield = true
        p.charged = elapsed
        notifyGame('AURA ON')
      }
      pickupBurst(o, true)
      audio.fx('ring')
    } else if (o.boost) {
      bankBoost()
      pickupBurst(o, false)
    } else {
      takeCoin()
      runState.combo = elapsed - runState.lastCoin < comboWindow ? runState.combo + 1 : 0
      runState.lastCoin = elapsed
      if (o.line && ++o.line.count === transferLineCoins) {
        runState.score += transferLineBonus
        notifyGame(`+${transferLineBonus} COINS`)
        audio.fx('finishLine', runState.combo, o.l)
      } else audio.fx('coin', runState.combo, o.l)
      pickupBurst(o, false)
    }
  }
}
function hitHazards(p) {
  for (let h of hazardList()) {
    let back = obstacleDepth(h)
    let front = (rideObstacles[h.id] ?? plainObstacles).front(h, back)
    const nose = obstacleS(h)
    closePass(h, nose, front, back)
    if (h.race && !h.settled && D - nose > back) scoreOvertake(h)
    if (h.hit || D - nose > back || nose - D > front || !occupiesLane(h)) continue
    if ((h.type === 1 && p.jump > 0.44) || (h.type === 2 && p.low > 0.48)) continue
    if (p.shield || p.inv > 0) {
      h.hit = true
      loseLine()
      cutBoost()
      deflect(h, nose, p.inv <= 0)
      if (p.inv <= 0) {
        p.shield = false
        p.inv = auraSaveGrace
        notifyGame('AURA SAVE')
      }
    } else {
      runState.failureTip =
        h.type === 0 ? 'CHANGE LANES TO DODGE' : h.type === 1 ? 'GO UP TO CLEAR IT' : 'GO DOWN TO DUCK'
      // Record the debris with the last live pose so the very first
      // frames of a rewind reassemble the snowman as the rider gets up.
      const kind = contactModel(h, nose)
      p.collision = { kind, h, side: h.l || 1, x: actorX(h, nose), d: D, nose }
      if (kind === 'snowman') p.collision.parts = looseParts(p.collision)
      finish()
      return
    }
  }
}
function detect(pose = posture(D)) {
  let p = runner
  collectCoins(p, pose)
  hitHazards(p)
}
function airTick(p, pose, dt) {
  if (p.airTime) {
    if (line.roll?.abort) diveTrick(line.roll, p, dt)
    else {
      p.airTime += dt * (p.crouch ? 2.48 : 1)
      if (p.crouch && p.airTime < 0.45) p.airTime = 0.88 - p.airTime
    }
    let t = clamp(p.airTime / 0.865)
    p.jump = 4 * t * (1 - t)
    if (t >= 1) {
      const trick = line.roll
      touchdown()
      p.jump = p.airTime = 0
      if (pose.id !== 1 && pose.id !== 5) p.landVelocity = 7.33
      if (!line.landing) line.landing = { entry: false, perfect: !!trick?.land && !trick.abort }
      if (trick || (pose.id !== 1 && pose.id !== 5)) audio.fx('touchdown', pose.id, trick)
      if (p.buffer) {
        const move = p.buffer
        p.buffer = null
        action(move)
      }
    }
  }
}
function cameraTick(p, pose, dt) {
  const r = p.ride
  const lead = p.lineV * (1 - 0.21 * line.thrust)
  const wing = pose.wild ? pose.fly * clamp((1.77 - W / H) * 1.39) : 0
  const follow =
    p.x * (0.763 + 0.034 * pose.jet + 0.046 * pose.kart + 0.091 * pose.fly) + 0.054 * step(0.63, 0.44, W / H) * lead
  const aim = mix(follow, 0.976 * p.x + 0.13 * lead + 0.35 * r.bank, wing)
  cam.x = damp(cam.x, aim, 8.3 + 2 * pose.kart - 1.25 * pose.snow, dt)
  const roll = pose.snow * (0.051 * p.edge - 0.065 * p.bearing) + p.roll * 0.013
  const bank =
    r.bank *
    (0.099 * pose.fly +
      0.051 * pose.swim +
      0.063 * pose.jet +
      0.027 * pose.atv +
      0.018 * pose.kart +
      0.044 * pose.skate +
      0.029 * pose.inline)
  cam.roll = damp(cam.roll, 0.058 * r.camber + roll + bank, 7.8, dt)
}
function tick(dt) {
  if (uiState.mode === 'rewind') {
    rewindTick(dt)
    return
  }
  if (uiState.mode === 'shields') {
    shieldTime += dt
    return
  }
  if (uiState.mode === 'home') {
    time += dt
    return
  }
  if (uiState.mode === 'fall') {
    runner.fall = clamp(runner.fall + dt / fallDuration)
    movingEffects(dt, posture(D))
    if (runner.fall === 1) uiState.mode = 'over'
    return
  }
  if (uiState.mode !== 'play') return
  recordFrame()
  if (reel.settle > 0) {
    reel.settle = max(0, reel.settle - dt)
    dt *= mix(0.39, 1, step(0.42, 0, reel.settle))
  }
  const real = dt
  dt = boostStep(real)
  elapsed += real
  time += dt
  let p = runner,
    last = section(D)
  const before = D
  speed = startSpeed + acceleration * elapsed
  D += dt * (speed - acceleration * real * 0.5)
  extend()
  let pose = posture(D)
  if (before < last.finish - speedAt(last.finish) * 1.24 && D >= last.finish - speedAt(last.finish) * 1.24)
    audio.fx('approach', last.id)
  // At high speed the continuous wheel sound carries the fine texture.
  // Accent real deck joints at most once per frame, even on a late boost.
  if (
    pose.skate > 0.97 &&
    pose.hop < 0.03 &&
    p.jump < 0.02 &&
    line.grind < 0.004 &&
    elapsed >= (line.nextSeam || 0) &&
    floor(D / 5) !== floor(before / 5)
  ) {
    line.nextSeam = max(elapsed - 0.02, line.nextSeam || 0) + 0.1
    audio.fx('seam')
  }
  p.age = step(0, 0.42, elapsed)

  const oldV = p.lineV
  steer(p, pose, dt)
  p.crouch = max(0, p.crouch - dt)
  p.inv = max(0, p.inv - real)
  airTick(p, pose, dt)
  tickKickers(p, pose, before, dt)
  p.duckPhase = clamp(p.duckPhase + dt * (p.crouch > 0 ? 7.85 : -5.1))
  p.low = ease(p.duckPhase)
  poseTick(p, pose, dt)
  rideTick(p, pose, dt, oldV)
  clothStep(p, pose, dt)
  runState.noteTime -= real
  if (pose.id !== last.id || pose.index !== last.index) {
    audio.fx('land')
    notifyGame((pose.wild || routes[pose.id]).name)
  }
  lineTick(real, pose, last)
  trafficTick()
  detect(pose)
  movingEffects(dt, pose)
  traceBoost(pose)
  cameraTick(p, pose, dt)
}
function camera(pose) {
  let wide = W / H,
    portrait = step(1.25, 0.46, wide),
    intro = step(0, 1.35, elapsed),
    fly = pose.fly
  // Use the average grade over a short stretch of travel to keep the
  // horizon stable at crests. Only the camera uses this longer chord.
  const span = 1 + 0.36 * max(0, speedAt(D) - 27)
  const slope = (height(D + span) - height(D - span)) / (2 * span)
  const t = Math.atan(slope),
    hop = pose.hop
  let boundary = section(D),
    v = max(20, speed)
  const visitor = portrait && line.forks.get(boundary.start)?.yeti
  const sight = visitor ? portrait * step(-2.26, -0.73, yetiTime(visitor)) * step(0.76, -0.26, yetiTime(visitor)) : 0
  let reveal = max(step(1.47, 0.12, boundary.end / v), step(1.03, 0, boundary.u / v) * step(2, 3, elapsed))
  let bonus = 0.7 * reveal + 0.3 * step(-30, 0, pose.a) * step(47, 7, pose.a)
  let back =
    mix(3.384, 5.49, intro) + portrait * mix(2.3, 3.05, intro) + 0.8 * reveal + 0.48 * pose.atv - 0.42 * pose.snow
  const follow = (1 - 0.86 * reveal) * (1 - 0.69 * portrait) * intro
  // Keep the next lanes visible above a fully extended skater as the
  // pace rises. Hold the same framing through jumps and boosts, easing
  // back to the shared view at transfers. Portrait already has room.
  const skateView = pose.inline * (1 - reveal) * step(0.68, 1.25, wide) * step(128, 218, speed)
  back += 0.4 * skateView
  // Keep both tour selectors clear of the jacket on compact displays.
  back += (1 - intro) * step(1.45, 0.86, wide) * step(0.39, 0.82, wide) * 2.62
  back -=
    follow *
    (1.41 * fly +
      0.48 * pose.swim +
      0.61 * pose.jet +
      0.89 * pose.atv +
      0.98 * pose.kart +
      0.63 * pose.skate +
      0.56 * pose.inline)
  back += sight * 0.83 + line.boost * 0.47 + line.catchAir * 0.74
  cam.z = back
  const followJump = (runner.jump * jumpHeight(pose, 1.97)) / 1.97
  cam.y =
    mix(1.757, 3.42, intro) +
    portrait * (0.64 + intro * 0.58) -
    slope * back +
    fly * 0.34 +
    0.23 * pose.atv +
    0.37 * reveal -
    0.232 * runner.low * pose.run +
    followJump * 0.45 +
    hop * 0.282 -
    runner.land * 0.158 -
    pose.snow * (0.43 + 0.156 * runner.pressure)
  cam.pitch =
    mix(0.054, 0.196, intro) -
    t -
    0.181 * fly -
    0.092 * pose.swim +
    0.027 * bonus -
    0.022 * followJump -
    0.048 * pose.snow
  cam.y -=
    follow *
    (0.179 * fly +
      0.335 * pose.swim +
      0.657 * pose.jet +
      0.73 * pose.atv +
      0.94 * pose.kart +
      0.49 * pose.skate +
      0.5 * pose.inline)
  cam.y += 0.47 * skateView
  cam.pitch -=
    follow *
    (-0.005 * fly -
      0.002 * pose.swim +
      0.009 * pose.jet +
      0.022 * pose.atv +
      0.039 * pose.kart +
      0.021 * pose.skate +
      0.019 * pose.inline)
  cam.fov =
    mix(0.939, 0.995, intro) +
    0.107 * sight +
    0.083 * portrait +
    fly * 0.068 +
    0.06 * bonus +
    0.068 * line.boost +
    0.018 * line.accent +
    0.039 * line.catchAir +
    clamp((speed - 16) / 164, 0, 0.067)
  if (!pose.wild && pose.a < 56 && pose.a > -25) {
    const rim = step(-25, 4, pose.a) * step(56, 14, pose.a)
    cam.y += 0.85 * rim
    cam.pitch += 0.127 * rim
    cam.z += 0.221 * rim
    cam.fov += 0.047 * rim
  }
  if (pose.surf) {
    const load = pose.surf * (0.58 + 0.42 * follow)
    cam.z -= load * 0.52
    // Follow the central shoulder, leaving rail and stance motion to the board.
    cam.y += load * (0.201 + 0.204 * boreLevel(0, 0) - 0.119 * runner.low)
    cam.pitch -= 0.033 * load
    cam.fov += 0.053 * load
  }
  rampCamera()
  // Keep mastheads, paddles and the outside wingtip below the HUD.
  // Extend the boom parallel to the grade, including the recovery climb.
  const glider = pose.wild ? pose.fly : 0
  const weight = ride => (pose.wild === ride ? 1 - pose.cross : pose.other === ride ? pose.cross : 0)
  const sail = weight(frontier[5]),
    kayak = weight(frontier[3]),
    raft = weight(frontier[4])
  // Leave room for the stern at the trough of a stroke. On narrow screens
  // the outside blade needs extra width during a double lane change.
  const narrow = step(0.61, 0.387, wide)
  const stern = kayak * (0.32 + 0.6 * narrow) + raft * (0.09 + 0.39 * narrow)
  const arc = step(0, 0.95, followJump)
  const cabin = pose.kart + pose.jet,
    room = clamp(cabin + 0.33 * pose.atv)
  const pull =
    glider * (1.34 + 0.24 * arc + 0.29 * portrait + 0.46 * step(0.55, 0.422, wide)) +
    sail * 0.41 +
    stern +
    arc * (0.18 + 0.434 * room + 0.29 * sail)
  cam.y += arc * (0.079 + 0.183 * room + 0.27 * sail) + sail * 0.141 - slope * pull
  cam.z += pull
  cam.fov += narrow * (0.124 * kayak + 0.084 * raft)
  cam.fov += 0.051 * glider + 0.021 * sail + arc * (0.014 + 0.018 * room + 0.022 * sail)
  cam.pitch -= arc * (0.006 + 0.013 * room + 0.026 * sail)
  if (runner.fall) {
    const release = step(0, 0.45, runner.fall)
    cam.z += 0.7 * release
    cam.y -= slope * 0.7 * release
    cam.pitch -= 0.035 * release
  }
  boostCamera(boundary, slope, portrait)
  impactCamera(slope)
  if (uiState.mode === 'rewind') {
    const w = rewindPower()
    cam.z += 1.81 * w
    cam.y += w * (0.847 - 1.81 * slope)
    cam.fov += 0.136 * w
    cam.pitch += 0.031 * w
  }
}
// The second lap can move 260 m in one second. Open the view early
// enough to redirect across two lanes. Use the steadily rising base
// speed so the start and release of a boost cannot move the horizon.
export function sightRange() {
  const x = max(0, speed - 103)
  return 96 + min(186, (0.78 * x * x) / (x + 12))
}
// Only compare pickups to actors currently sharing their stretch of lane.
const rewardTraffic = [[], [], []]
export const animalContact = new Float32Array(6 * 3)
function drawParticles() {
  for (let b of entities.particles) {
    if (b.landing) {
      drawLanding(b)
      continue
    }
    let r = b.sz * clamp(b.life * 5, 0.02, 1.6)
    if (b.powder) {
      if (b.y < 0 && !b.wash) continue
      const y = b.y + height(b.s) - trackY
      if (b.dust) {
        const size = b.sz * (0.47 + b.age * 6.54)
        occlusion = 0.31 + 0.69 * step(0.082, 0.246, b.age)
        draw(softPuff, b.x, y, D - b.s, size * 1.49, size, size * 1.96, b.c, 8.31)
        occlusion = 0
      } else draw(gem, b.x, y, D - b.s, r * 0.6, r * 0.52, r * 1.11, b.c, -0.32)
    } else if (b.spark) {
      draw(gem, b.x, b.y + height(b.s) - trackY, D - b.s, r * 0.73, r, r * 4.15, b.c, -0.46)
    } else if (b.droplet || b.chip) {
      let y = b.y + height(b.s) - trackY
      if (b.y < 0 && !b.wash) continue
      at(b.x, y, D - b.s, 0, 0, -atan2(b.vx, b.vy), () =>
        draw(gem, 0, 0, 0, r, r * (b.droplet ? 2.21 : 0.51), r * 1.42, b.c, b.droplet ? 1.805 : 3.03)
      )
    } else draw(gem, b.x, b.y + height(b.s) - trackY, D - b.s, r, r, r * 1.6, b.c, -0.37)
  }
}
function drawCoins(horizon, oTrack) {
  for (let o of coinList())
    if (!o.collected && o.s > D - 3 && o.s < D + horizon + 41) {
      occlusion = max(step(horizon, horizon + 41, o.s - D), step(0, 0.123, runner.fall) * step(9, 4, o.s - D))
      // A rival may cross a future reward line before we catch it.
      for (const s of rewardTraffic[o.l + 1]) occlusion = max(occlusion, step(2.36, 1.38, abs(s - o.s)))
      if (occlusion >= 1) continue
      let x = o.l * LANE,
        z = D - o.s,
        y = height(o.s) - trackY + pickupY(o) + 0.068 * sin(o.s * 0.29 + time * 2.3)
      if (!runState.expedition && o.s > oTrack.bore && o.s < oTrack.beach) y += boreLevel(x, z)
      if (o.line && o.line.count < transferLineCoins) transferMarker(x, y - 0.54, z)
      if (o.ring) auraRing(x, y, z, 1.04, time * 0.85)
      else if (o.boost) at(x, y, z, tilt(o.s) * 0.92, 0, 0, () => boostPickup(0, 0, 0, 0.91, time * 1.23))
      else {
        let a = 0.25 + time * 2.61 + o.s * 0.123
        const guide = o.guide || (o.line ? 0.73 * step(74, 148, -z) : 0)
        const read = guide * step(52, 126, speed)
        const u = clamp(-z - 14, 0, o.compact ? 35 : 128),
          r = 0.291 * (1 + (0.0187 * read * u * u) / (u + 10))
        const yaw = (1.166 * sin(a) + 0.204) * (1 - 0.593 * read * step(14, 48, -z))
        at(x, y, z, tilt(o.s) * 0.92, 0, 0, () => coin(0, 0, 0, r, yaw, false, o.bonus))
        if (cos(a) > 0.51) {
          let r = 0.22 * step(0.51, 1, cos(a))
          draw(twinkle, x + 0.22, y + 0.286, z + 0.106, r, r * 1.52, 0.064, cream, -0.27)
        }
      }
    }
}
const airborne = h => (h.chapter === undefined ? h.id === 1 : h.chapter === 7)
let arrowMesh = null
const cueArrow = () =>
  (arrowMesh ??= prism(
    [
      [0, 1],
      [1, -0.1],
      [0.42, -0.1],
      [0.42, -1],
      [-0.42, -1],
      [-0.42, -0.1],
      [-1, -0.1]
    ],
    [
      [0, 1, 6],
      [2, 3, 4],
      [2, 4, 5]
    ]
  ))
// An arrow above an obstacle shows which way to clear it. It holds its size on screen
// at a distance so it reads early, and fades just before the rider arrives.
function moveCue(h, s) {
  const z = D - s,
    up = h.type === 1,
    old = occlusion
  occlusion = max(old, step(-0.22 * speed, -0.08 * speed, z))
  const k = clamp(-z / 34, 0.62, 2 + 1.6 * step(60, 180, speed))
  at(
    actorX(h, s),
    height(s) - trackY + 3.05 + k,
    z,
    0,
    0,
    up ? 0 : PI,
    () => {
      draw(cueArrow(), 0, 0, -0.1, 1.24, 1.24, 0.06, hudInk, 3.93)
      draw(cueArrow(), 0, 0, 0, 1, 1, 0.1, up ? 0xa6ff4d : 0xff5cc4, -0.45)
    },
    k
  )
  occlusion = old
}
function drawHazards(horizon) {
  for (const lane of rewardTraffic) lane.length = 0
  let contact = 0
  if (skyState.submerged > 0) animalContact.fill(-200)
  // Overtaken karts close at a fraction of the rider's speed and are
  // already visible well in advance. Keep their existing fade.
  for (let h of hazardList())
    if (!h.hit && (h.race || h.s < D + horizon + 63)) {
      const range = h.race ? 96 : horizon
      let nose = obstacleS(h),
        passed = D - nose
      if (passed <= -range - 41 || passed > 10 + obstacleDepth(h)) continue
      const animal = h.id === 5 && !runState.expedition
      if (passed > -horizon - 41 && (h.race || animal || h.drive?.speed < 0)) rewardTraffic[h.l + 1].push(nose)
      if (animal && passed > -51 && passed < 2 && contact < animalContact.length) {
        animalContact[contact++] = h.l * LANE
        animalContact[contact++] = passed
        animalContact[contact++] = h.type
      }
      // Keep moving through the arch without letting it block the chase camera.
      if (passed > 0.02 && h.type === 2 && h.clearedUnder === undefined)
        h.clearedUnder = abs(h.l * LANE - runner.x) < 1.54
      let hide = h.clearedUnder ? step(0.03, 1.73, passed) : h.id === 1 && !h.type ? step(0.2, 3.4, passed) : 0
      // In a late dodge the rider clears the nose while the chase
      // camera is still in the old lane. Keep the approach opaque, then
      // clear tall objects before the lens crosses the front face.
      if (passed > 0) {
        const gap = abs(actorX(h, nose) - cam.x)
        if (!h.race && h.type !== 1)
          hide = max(hide, step(0.38, min(3.37, cam.z - 1.32), passed) * step(2.05, 1.51, gap))
        // Also cover a cut back into the lane directly behind the tail.
        if (h.drive || h.race || ((h.id === 0 || h.street || h.chapter === 11) && !h.type))
          hide = max(hide, step(-0.25, 2.1, passed - obstacleDepth(h)) * step(2.42, 1.3, gap))
        // The camera can leave the side of a coach before its tail goes
        // by. Never bring the side back into view during the same pass.
        if (h.lens) hide = max(hide, h.lens)
        if (hide && uiState.mode === 'play') h.lens = hide
      }
      if (runner.fall) {
        const hit = runner.collision
        if (hit?.parts && hit.h.l === h.l && hit.h.s === h.s) continue
        hide = max(hide, step(0.002, 0.081, runner.fall) * step(5.2, 2.5, abs(passed)))
      }
      if (hide < 1) {
        occlusion = max(hide, step(range, range + 41, -passed))
        laneSubject = range > 96 ? 2 : 0
        hazard(h, nose)
        if (runState.seed && h.type && (h.trail || airborne(h))) moveCue(h, nose)
        laneSubject = occlusion = 0
      }
    }
}
function frame(dt) {
  let pose = posture(D),
    immersion
  trackY = height(D)
  camera(pose)
  // Switch perspective at the chase camera, a few metres behind the dive.
  if (!runState.expedition && pose.swim > 0) {
    const { dive, bore } = courseAt(D)
    if (D > dive - 8 && D < bore + 8) {
      const eyeDepth = height(dive - 5) - trackY - cam.y
      immersion = step(-1.16, 1.09, eyeDepth)
    }
  }
  weather(D, immersion)
  aimLights()
  world(true)
  const horizon = sightRange()
  drawHazards(horizon)
  drawDeflections()
  if (!runState.expedition) crossings()
  if (pose.surf || (pose.bore > -35 && pose.shore < 14)) boreSpray(pose)
  drawKickers(horizon)
  stageScene()
  avatar(runner, pose)
  if (uiState.mode === 'rewind') rewindWake()
  boostWake(pose)
  sealShadows()
  drawTrails()
  world(false)
  distanceScenery()
  atmosphere(pose)
  const oTrack = courseAt(D)
  // Let the pickup line enter the same atmospheric path as the
  // obstacles it guides us around. A boost never moves this boundary.
  laneSubject = horizon > 96 ? 2 : 0
  drawCoins(horizon, oTrack)
  laneSubject = occlusion = 0
  layer = 2
  drawParticles()
  layer = 1
  if (!runState.expedition) waterline()
  flush()
  hud(dt)
}
canvas.addEventListener('pointerdown', e => {
  if (!e.isPrimary) return
  audio.open()
  uiState.swipe = [e.clientX, e.clientY]
  canvas.setPointerCapture(e.pointerId)
})
canvas.addEventListener('pointermove', e => {
  if (!uiState.swipe || !e.isPrimary || (uiState.mode !== 'play' && uiState.mode !== 'rewind')) return
  let dx = e.clientX - uiState.swipe[0],
    dy = e.clientY - uiState.swipe[1]
  if (max(abs(dx), abs(dy)) > clamp(W * 0.047, 19, 45)) {
    const cmd = abs(dx) > abs(dy) ? (dx > 0 ? 'right' : 'left') : dy < 0 ? 'up' : 'down'
    if (uiState.mode === 'rewind') queueRecovery(cmd)
    else action(cmd)
    uiState.swipe = null
  }
})
window.addEventListener('pointerup', () => (uiState.swipe = null))
window.addEventListener('pointercancel', () => (uiState.swipe = null))
const keyCommands = {
  ShiftLeft: 'boost',
  ShiftRight: 'boost',
  KeyX: 'trick',
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyA: 'left',
  KeyD: 'right',
  KeyW: 'up',
  KeyS: 'down',
  Space: 'up'
}
function sharedKey(e, cmd) {
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (uiState.mode === 'pause') unpause()
    else if (uiState.mode === 'help' || uiState.mode === 'log') ready()
    else pause()
  } else if (uiState.mode === 'play' && cmd) action(cmd)
  else if (e.code === 'Space' || e.code === 'Enter') {
    if (uiState.mode === 'over' || uiState.mode === 'home') play()
    else if (uiState.mode === 'help' || uiState.mode === 'log') ready()
    else unpause()
  }
}
const screenKeys = {
  fall(e, cmd) {
    if ((e.code === 'Enter' || e.code === 'Space') && runner.fall > 0.21) {
      runner.fall = 1
      uiState.mode = 'over'
      audio.setLive(false)
    } else sharedKey(e, cmd)
  },
  rewind(e, cmd) {
    if (e.code === 'Escape' || e.code === 'KeyP') reel.hold ? unpause() : pause()
    else if (reel.hold && (e.code === 'Space' || e.code === 'Enter')) unpause()
    else queueRecovery(cmd)
  },
  home(e, cmd) {
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') choose(e.code === 'ArrowRight' ? 'frontier' : 'coast')
    else sharedKey(e, cmd)
  },
  scores(e, cmd) {
    if (['Escape', 'KeyP', 'Enter', 'Space'].includes(e.code)) choose('scoreBack')
    else if (cmd === 'left' || cmd === 'right') choose(cmd === 'right' ? 'frontierScores' : 'coastScores')
  },
  dev(e, cmd) {
    if (e.code === 'Escape' || e.code === 'KeyP') ready()
    else if (e.code === 'Enter' || e.code === 'Space') choose('rides')
    else if (cmd === 'left' || cmd === 'right') choose(cmd === 'right' ? 'frontier' : 'coast')
  },
  rides(e, cmd) {
    const count = rideList().length
    if (e.code === 'Escape' || e.code === 'KeyP') choose('dev')
    else if (e.code === 'Space' || e.code === 'Enter') choose('ride' + uiState.rideCursor)
    else if (cmd === 'left' || cmd === 'right' || cmd === 'up' || cmd === 'down') {
      const step = cmd === 'left' ? -1 : cmd === 'right' ? 1 : cmd === 'up' ? -uiState.rideColumns : uiState.rideColumns
      uiState.rideCursor = mod(uiState.rideCursor + step, count)
      if (e.target.tagName === 'BUTTON') hot.get('ride' + uiState.rideCursor)?.focus()
    }
  },
  shields(e, cmd) {
    if (e.code === 'Escape' || e.code === 'KeyP') choose('shieldCancel')
    else if (e.code === 'Space' || e.code === 'Enter') choose('shieldApply')
    else if (cmd === 'left' || cmd === 'right') choose(cmd === 'left' ? 'shieldPrev' : 'shieldNext')
  }
}
window.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (devSequence(e)) {
    e.preventDefault()
    return
  }
  const cmd = keyCommands[e.code]
  if (!cmd && !['Enter', 'Escape', 'KeyM', 'KeyP', 'KeyF', 'KeyR'].includes(e.code)) return
  if (e.target.tagName === 'BUTTON' && ['Enter', 'Space'].includes(e.code)) return
  e.preventDefault()
  if (e.repeat) return
  audio.open()
  if (e.code === 'KeyF') uiState.showFPS = !uiState.showFPS
  else if (e.code === 'KeyM') choose('audio')
  else if (e.code === 'KeyR') rewindRun()
  else (screenKeys[uiState.mode] ?? sharedKey)(e, cmd)
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
window.addEventListener('blur', pause)
// Reload once after a lost context; a second loss in the session asks the player instead of looping.
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault()
  pause()
})
canvas.addEventListener('webglcontextrestored', () => {
  let lost = 0
  try {
    lost = +sessionStorage.getItem('wildshift.lost') || 0
    sessionStorage.setItem('wildshift.lost', lost + 1)
  } catch {}
  if (lost) showFailure('The graphics device was reset again. Close other tabs or apps, then reload.')
  else location.reload()
})
let prevTime = 0
function animate(now) {
  qualityControl(now - prevTime)
  let dt = min(0.079, (now - prevTime) / 1000)
  prevTime = now
  if (dt > 0) {
    let n = Math.ceil(dt * max(120, speed / 0.61) * (line.surge ? 1 + boostGain : 1))
    for (let j = 0; j < n; j++) tick(dt / n)
  }
  frame(dt)
  audio.update()
  requestAnimationFrame(animate)
}
try {
  globalThis.OpenGame?.og?.init().catch?.(() => {})
} catch {}
prepareAmbience()
audio.prime()
ready()
document.getElementById('msg').style.display = 'none'
requestAnimationFrame(animate)
requestAnimationFrame(() =>
  requestAnimationFrame(() => {
    try {
      globalThis.OpenGame?.og?.ready()
    } catch {}
  })
)
