'use strict'
import { uiState } from './failsafe.js'
import { abs, clamp, damp, floor, max, min, sin, step } from './render.js'
import { audio } from './sound.js'
import { LANE, mod, runState, section, skyState, speedAt } from './route.js'
import { runner } from './rider.js'
import { actorX, closingSpeed, occupiesLane } from './traffic.js'
import { releaseTrick, trickTitle } from './air.js'
import { jumpHeight } from './coastAir.js'
import { arrival, flowLift } from './landings.js'
import { stageTick } from './stages.js'
import { chargeBoost } from './boost.js'
import { pointsNow, stylePoints, topPoints } from './records.js'
import { contactLife } from './deflection.js'
import { action, coinGap, spawnParticle } from './game.js'
// Distance and the soundtrack use one uninterrupted clock. All timing
// windows here are measured in seconds, including on much faster laps.
// Import each old save once, leaving the original available to older builds.
export function saveValue(key, value) {
  try {
    localStorage.setItem('wildshift.' + key, String(value))
  } catch {}
}
export function savedValue(key) {
  try {
    const value = localStorage.getItem('wildshift.' + key)
    if (value != null) return value
    const legacy = localStorage.getItem('skybreak.' + key)
    if (legacy != null) saveValue(key, legacy)
    return legacy
  } catch {
    return null
  }
}
export const journal = { stamps: 0, coat: 0, duels: 0, flow: 0 }
try {
  const old = JSON.parse(savedValue('log') || '{}')
  for (const key of Object.keys(journal)) journal[key] = clamp(floor(+old[key] || 0), 0, 2147483647)
} catch {}
export function storeJournal() {
  saveValue('log', JSON.stringify(journal))
}
export const finishes = [
  ['AMBER', 0xd29127, 0],
  ['JADE', 0x17a397, 1],
  ['VERMILION', 0xe14527, 3],
  ['ULTRAMARINE', 0x396cca, 6],
  ['ALPINE', 0xe4f2e9, 10],
  ['ORCHID', 0xbf527f, 15],
  ['TITANIUM', 0x66717b, 21]
]
export const stampCount = () => journal.stamps.toString(2).split('1').length - 1
export const unlocked = () => finishes.filter(f => f[2] <= stampCount()).length
journal.coat = mod(journal.coat, unlocked())
export const moves = [
  'VAULT SPIN',
  'BARREL ROLL',
  'CORK 360',
  'WAKE FLICK',
  'KICKFLIP',
  'CORKSCREW',
  'KERB HOP',
  'SAFETY 360',
  'SAND SCRUB',
  'AIR REVERSE'
]
export function resetLine() {
  line = {
    style: 0,
    personal: false,
    charge: 0,
    reserve: 0,
    surge: 0,
    thrust: 0,
    stream: [],
    impacts: [],
    chain: 0,
    peak: 0,
    until: 0,
    flow: 0,
    boost: 0,
    roll: null,
    lastSpin: 0,
    stamp: 0,
    perfect: 0,
    wins: 0,
    basic: 0,
    lastBasic: -10,
    slidePaid: false,
    label: '',
    flash: 0,
    last: -10,
    cut: -20,
    drift: 0,
    lean: 0,
    transfer: -1,
    accent: 0,
    pass: 0,
    catchAir: 0,
    forks: new Map(),
    trialScore: 0,
    wind: 0,
    traction: 0,
    grind: 0,
    wheelie: 0,
    wheelRate: 0,
    lift: 0
  }
}
export function callout(label, duration = 1.12) {
  line.label = label
  line.flash = duration
}
export function loseLine() {
  line.basic = line.chain = line.flow = line.until = line.drift = 0
  line.roll = null
  line.pass = 0
  line.launch = undefined
}
const chainWindow = 4.8
const plainLinkCharge = 2,
  linkChargeMin = 3,
  linkChargeMax = 7,
  kiteLinkScore = 2
export const flowChain = 3,
  flowSeconds = 7,
  flowMaxSeconds = 9,
  flowExtension = 1.65,
  flowMultiplier = 2
export function link(name, points, plain = false) {
  if (uiState.mode !== 'play' || runner.inv > 0) return
  const l = line,
    active = l.flow > 0
  // Three simple spins can start Flow. Sustain it with a timed landing,
  // an obstacle clear or a change of move. Passive race results and
  // checkpoint bonuses shouldn't re-arm a run of identical spins.
  if (plain) {
    l.lastBasic = elapsed
    if (l.basic >= 3) {
      if (l.basic === 3) callout('LAND WITH DOWN', 0.94)
      l.basic = 4
      return
    }
    l.basic++
  } else if (name !== 'KITE BEATEN' && name !== 'CLEAN ESCAPE' && name !== 'SIDE ROUTE' && name !== 'BRASS COMPASS')
    l.basic = 0
  l.chain++
  l.peak = max(l.chain, l.peak)
  l.until = elapsed + chainWindow
  l.last = elapsed
  if (l.chain >= flowChain) l.flow = active ? min(flowMaxSeconds, l.flow + flowExtension) : flowSeconds
  const award = points * (active ? flowMultiplier : 1)
  runState.score += award
  chargeBoost(plain ? plainLinkCharge : clamp(points, linkChargeMin, linkChargeMax))
  l.trialScore += kiteLinkScore
  l.accent = 1
  const bonus = stylePoints(name, l.chain)
  l.style += bonus
  callout((!active && l.flow ? `FLOW X${flowMultiplier}` : name) + '  +' + bonus + ' PTS')
  audio.fx(!active && l.flow ? 'flow' : 'style', l.chain, runner.target, name)
  if (!active && l.flow) flowLift()
}
function startTrick(dir) {
  const p = runner,
    l = line,
    t = p.airTime
  if (t < 0.008 || t > trickWindow || l.roll || p.crouch || p.inv > 0) return
  const sec = section(D)
  if (min(sec.end, sec.u) < 1.45 * speed || (!runState.expedition && sec.id === 6 && t > kartTrickWindow)) return
  // Take the impulse from the active turn. With a fixed riding stance
  // and no directional input, trade sides on successive aerials.
  const turn = p.shift < 1 ? Math.sign(p.target * LANE - p.from) : 0
  const fixed = sec.wild || (sec.id !== 0 && sec.id !== 7)
  const direction = dir || turn || (fixed ? -l.lastSpin : 0) || p.lead
  l.lastSpin = direction
  l.roll = { start: time, direction, from: t, section: sec, land: false, early: t < earlyTrickWindow }
  audio.fx('spin')
}
const perfectTrickPoints = 6,
  trickPoints = 3,
  trickWindow = 0.44,
  kartTrickWindow = 0.396,
  earlyTrickWindow = 0.31
export function touchdown() {
  const t = line.roll
  line.roll = null
  if (!t) return
  if (t.abort || (!t.early && !t.land)) {
    loseLine()
    callout('MISSED LANDING')
    return
  }
  const title = trickTitle(t)
  if (t.land) {
    line.perfect++
    link('PERFECT ' + title, perfectTrickPoints)
  } else link(title, trickPoints, true)
}
const waveLaunchPoints = 5,
  waveLaunchWindow = 0.36,
  perfectTransferPoints = 10,
  driftPoints = 3,
  driftDistance = 1.51,
  driftCooldown = 0.42
export const landingWindow = 0.559,
  transferOpen = 0.59,
  transferClose = 0.11
export const transferKey = id => (id === 1 || id === 3 || id === 5 ? 'down' : 'up')
export const launchLane = q => abs(runner.x - q.l * LANE) < 1.06
// When a rider catches the wake, carry this row of pickups into the arc.
// Use distance from takeoff so a mid-air Boost cannot outrun the trail.
// The immutable launch record rewinds with the player and the row.
export function pickupY(o) {
  const w = line.wake
  if (!w || o.l !== w.l || o.s < w.at || o.s > w.end) return o.y
  const t = clamp((o.s - w.at) / (0.865 * w.speed))
  const rise = clamp((0.85 * (o.s - w.at)) / w.speed, 0.069, 0.314)
  return o.y + w.height * 4 * t * (1 - t) * step(w.at, w.at + rise * w.speed, D)
}
export function lineInput(a) {
  const p = runner,
    l = line,
    s = section(D),
    dt = s.end / speedAt(s.finish)
  // During the handoff the rider is already airborne. Accent that
  // motion directly instead of stacking a second jump on top of it.
  if (a === transferKey(s.id) && dt > transferClose && dt < transferOpen && l.transfer !== s.finish) {
    l.transfer = s.finish
    l.pass = 1
    l.launch = elapsed
    audio.fx('spin')
    return true
  }
  if (a === 'up' && !p.airTime) {
    const f = l.forks.get(s.start)
    if (f?.move === 'LAUNCH' && launchLane(f.skill) && abs(f.skill.s - D) / speed < waveLaunchWindow && !f.bonus) {
      const { s, l: lane } = f.skill
      l.lift = 0.59
      l.wake = { at: D, l: lane, speed, height: 1.97 + l.lift, end: s + 4 * coinGap(s) + 0.01 }
      f.bonus = true
      link('WAVE LAUNCH', waveLaunchPoints)
    }
  }
  // The first late Down sticks the trick. A fresh input can prepare
  // the next obstacle without cutting this rotation short. One slot
  // per landing lets a last-second correction replace a queued move.
  if (p.airTime >= landingWindow) {
    if (a === 'up') {
      p.buffer = a
      return true
    }
    if (a === 'down' && l.roll && !l.roll.abort) {
      if (l.roll.land) p.buffer = a
      else l.roll.land = true
      return true
    }
  }
  if (a === 'down' && l.roll && !l.roll.abort) releaseTrick(l.roll, p)
  if (p.airTime && (a === 'left' || a === 'right' || a === 'up' || a === 'trick')) {
    startTrick(a === 'left' ? -1 : a === 'right' ? 1 : 0)
    if (a === 'up' && l.roll) return true
  }
  if (a === 'trick') {
    if (!p.airTime) {
      action('up')
      if (p.airTime) {
        p.airTime = 0.008
        startTrick()
      }
    }
    return true
  }
  return false
}
export const hitWidth = h => (h.id === 0 && !h.type ? 1.39 : 1.17)
const slipstreamPoints = 5,
  slipstreamReach = 1.14,
  slipstreamGap = 0.365,
  slipstreamHold = 0.29,
  nearMissPoints = 4,
  clearPassPoints = 2,
  nearMissMargin = 0.64,
  passCooldown = 0.24
export function closePass(h, nose, front, back) {
  if (h.hit || h.paid || runner.inv > 0 || uiState.mode !== 'play') return
  // Hold the wheel in the rival's wake through the approach. A glancing
  // lane crossing, or leaving before the pack closes, earns no draft.
  if (h.race && nose > D) {
    const gap = (nose - D) / max(1, speed + closingSpeed(h, nose))
    if (gap < slipstreamReach && occupiesLane(h) && !runner.airTime) {
      h.tow ??= elapsed
      if (gap < slipstreamGap && elapsed - h.tow >= slipstreamHold) h.pass = 'SLIPSTREAM'
    } else h.tow = undefined
  }
  const z = D - nose,
    x = abs(runner.x - actorX(h, nose)) - hitWidth(h)
  if (z < -front - 0.65 || z > back + 0.99) return
  if (z >= -front && z <= back) {
    if (x <= 0) {
      if ((h.type === 1 && runner.jump > 0.44) || (h.type === 2 && runner.low > 0.48))
        h.pass = h.type === 1 ? 'CLEARANCE' : 'UNDERCUT'
    } else if (x < nearMissMargin && h.pass !== 'SLIPSTREAM') h.pass = 'NEAR MISS'
  }
  // Only settle on the far side. A shield hit on a train's tail
  // cancels the close call even if its nose was dodged successfully.
  if (z > back && h.pass) {
    h.paid = true
    if (elapsed - line.cut > passCooldown) {
      link(
        h.pass,
        h.pass === 'SLIPSTREAM' ? slipstreamPoints : h.pass === 'NEAR MISS' ? nearMissPoints : clearPassPoints
      )
      line.cut = elapsed
    }
  }
}
export function lineTick(dt, o, last) {
  const p = runner,
    l = line,
    s = section(D)
  // Rewind samples keep their own reference to the fragments until
  // they age out. Release this run's copy after the last impact fades.
  if (l.impacts.length && elapsed - l.impacts.at(-1).at >= contactLife) l.impacts = []
  if (!p.airTime) l.lift = 0
  if (l.wake && D > l.wake.end + 4) l.wake = null
  l.flash = max(0, l.flash - dt)
  l.accent = max(0, l.accent - dt * 2.9)
  l.flow = max(0, l.flow - dt)
  if (!l.flow && elapsed >= l.until) l.chain = 0
  if (l.basic && (elapsed - l.lastBasic >= chainWindow || s.start !== last.start)) l.basic = 0
  l.boost = damp(l.boost, l.flow ? 1 : 0, 4.6, dt)
  l.catchAir = l.launch === undefined ? 0 : step(0, 0.31, elapsed - l.launch) * step(1.04, 0.49, elapsed - l.launch)
  if (s.start !== last.start) l.landing = { entry: true, perfect: !!l.pass && l.transfer === s.start }
  if (s.start !== last.start && l.pass && l.transfer === s.start) {
    l.pass = 0
    l.perfect++
    link('PERFECT TRANSFER', perfectTransferPoints)
  }
  if (l.transfer < D) l.pass = 0
  // The grip change is bounded and tapers to zero at the lane centre.
  const slick = o.skate + o.kart + o.inline + o.atv + 0.7 * o.snow + 0.89 * (o.surf || 0)
  const storm = l.forks.get(s.start)?.fx || 0
  l.traction = damp(l.traction, slick * max(skyState.wet || 0, 0.81 * storm), 3, dt)
  l.wind = damp(l.wind, (o.fly + o.swim + storm * 0.41) * (sin(D * 0.059) + 0.42 * sin(D * 0.11)), 2.9, dt)
  const slide = p.low > 0.42 && abs(p.lineV) > 2 && slick > 0.6 && !p.jump
  l.lean = damp(l.lean, slide ? Math.sign(p.lineV) : 0, 10, dt)
  // One continuous slide pays once, even if it crosses multiple lanes.
  if (slide) l.drift += abs(p.lineV) * dt
  else if (p.shift === 1 || p.low < 0.14) {
    if (!l.slidePaid && l.drift > driftDistance && elapsed - l.cut > driftCooldown) {
      l.slidePaid = true
      link(o.surf ? 'RAIL CUT' : o.kart ? 'POWER SLIDE' : o.snow ? 'DEEP CARVE' : 'DRIFT', driftPoints)
      l.cut = elapsed
    }
    l.drift = 0
  }
  if (p.low < 0.14) l.slidePaid = false
  if (l.boost > 0.15 && Math.random() < dt * 24 * l.boost) {
    const a = Math.random() < 0.5 ? -1 : 1
    spawnParticle({
      x: p.x + a * (0.51 + 0.4 * Math.random()),
      y: 0.55 + o.air + p.jump * jumpHeight(o, 1.84),
      s: D - 0.45,
      vx: a * 0.41,
      vy: 1.1,
      vz: speed * 0.24,
      life: 0.24,
      sz: 0.042,
      spark: true,
      c: 0x85ebde
    })
  }
  stageTick(s, dt)
  if (l.landing) arrival(o)
  const target = topPoints(runState.expedition)
  if (target && !runState.practice && !l.personal && pointsNow() > target && l.flash <= 0 && runState.noteTime <= 0) {
    l.personal = true
    callout('NEW TOP SCORE', 1.32)
    audio.fx('style', l.chain, 0, 'PERSONAL BEST')
  }
}
export function saveRecord() {
  journal.flow = max(journal.flow, line.peak)
  storeJournal()
}
