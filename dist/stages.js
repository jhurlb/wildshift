'use strict'
import { uiState } from './failsafe.js'
import {
  PI,
  abs,
  at,
  ball,
  beam,
  box,
  clamp,
  cos,
  cyl,
  damp,
  draw,
  floor,
  gem,
  half,
  max,
  min,
  mix,
  rnd,
  rod,
  round,
  sin,
  sqrt,
  step
} from './render.js'
import { crag, softPuff, trailFir } from './models.js'
import { audio } from './sound.js'
import { avalanchePlan, avalancheScene, chooseYeti, drawYeti, yetiClearing } from './frostline.js'
import { lightShow, pierArcade } from './sunset.js'
import {
  LANE,
  bayLevel,
  berry,
  boulder,
  bush,
  cream,
  flag,
  height,
  ice,
  ink,
  mod,
  orange,
  palm,
  plumb,
  runState,
  section,
  signs,
  speedAt,
  startD,
  tilt,
  timeAt,
  turq,
  yellow
} from './route.js'
import { lensPass, runnel } from './terrain.js'
import { stacks } from './shoreline.js'
import { waveY } from './dynamics.js'
import { coastSpring, newRide } from './handling.js'
import { avatar, posture, runner } from './rider.js'
import { vermilion } from './coast.js'
import { duneTrack } from './strand.js'
import { baitBall, lostHull } from './reeflife.js'
import { pitRoad, skyWalk } from './port.js'
import { tower } from './districts.js'
import { alloy, girder, graphite } from './crossings.js'
import { callout, journal, link, storeJournal, unlocked } from './lines.js'
import { planKickers } from './jumps.js'
import { passingExpress } from './cliff.js'
import { estuaryBank } from './estuary.js'
import { boreLevel } from './surf.js'
import { whaleCrossing } from './reefPassages.js'
import { frontierEvent } from './frontierEvents.js'
import { coinGap, coinList, cruisingHeight, keepCoins, notifyGame, puff, sightRange } from './game.js'
// Each stage has an optional line, a challenge and a single stamped
// brass compass. All lanes, including bonus gates, use obstacle row data.
const linesByRide = [
  ['LOW STATION', 'RUSH HOUR'],
  ['THE LENS', null],
  ['CEDAR BOWL', 'AVALANCHE'],
  ['BLUE GROTTO', 'WHALE CROSSING'],
  ['THE ARCADE', 'LIGHT SHOW'],
  ['LOST HULL', 'BAIT BALL'],
  ['PIT ROAD', 'NIGHT GRID'],
  ['SKY WALK', 'BLACKOUT'],
  ['GREEN CUT', null],
  ['OYSTER CUT', 'CROSS SWELL']
]
const sideRoutePoints = 4,
  compassPoints = 20,
  kitePoints = 12,
  escapePoints = 15,
  featureMovePoints = 4
const featureMoves = [
  { contact: 'SLIDE' },
  { jump: 'SKIM' },
  { contact: 'GRIND' },
  { jump: 'LAUNCH' },
  { contact: 'GRIND' },
  { jump: 'SKIM' },
  { contact: 'TUCK' },
  { contact: 'GRIND' },
  { contact: 'TUCK' },
  { jump: 'LAUNCH' }
]
// A handling family can share a jump without sharing a contact surface.
export function featureMove({ id, wild, index }) {
  const moves = featureMoves[id] ?? featureMoves[0]
  if (moves.jump) return moves.jump
  if (wild?.cycle) return index === 1 ? 'TUCK' : 'WHEELIE'
  if (wild && index === 10) return 'GLIDE'
  return moves.contact
}
export function stagePlan(sec, rows, move, skill) {
  const { start, id, len } = sec
  const gate = rows[floor(rows.length * 0.245)],
    mid = rows[floor(rows.length * 0.568)]
  if (!gate || !mid) return
  const from = Math.ceil((gate.s + max(103, 2.22 * speedAt(gate.s))) / 10) * 10
  const to = Math.floor((start + len * 0.69) / 10) * 10
  // The curvature at a crest varies with rise / length². Give the
  // approach a fixed amount of riding time for each rise so the next
  // row stays visible over the lip, including in Boost. Use the design
  // speed so the road never flexes. Green Cut has prebuilt sand banks.
  const rise = sec.wild ? sec.wild.rise : [-5, 9, -5, 0, 4, -3, 2.1, 9, -1.8, 0][id]
  const length = !sec.wild && id === 8 ? 74 : max(74, 0.7 * speedAt(to) * sqrt(abs(rise)))
  const ramp = min(length, (to - from) * 0.38)
  const pulse = rows.filter(r => r.s > start + 0.716 * len && r.s < start + 0.895 * len)
  const event = [0, 0.5, 1]
    .map(x => pulse[Math.round((pulse.length - 1) * x)])
    .filter((a, i, b) => a && b.indexOf(a) === i)
  // Keep all original compass bits stable when inserting the surf stage.
  const item = sec.wild ? 9 + sec.index : id === 9 ? 21 : id
  const title = sec.wild?.path || linesByRide[id][0]
  const incident = sec.wild?.event || linesByRide[id][1]
  const plan = {
    skill,
    move,
    contact: 0,
    start,
    id,
    gate,
    mid,
    rows,
    from,
    to,
    rise,
    ramp,
    item,
    title,
    event,
    incident,
    won: 0,
    stamp: false,
    choice: 0,
    gap: 13,
    trial: 0,
    elapsed: 0,
    idx: 0
  }
  if (!sec.wild && id === 7 && event.length) {
    // A feeder trips at a span of tram wire beyond the elevated return.
    // Keep one complete bay clear of the end tensioner.
    const lead = event[0].s - 0.87 * speedAt(event[0].s)
    plan.feeder = start + 5 + 60 * Math.ceil((max(to + 11, lead - 30) - start - 5) / 60)
  }
  if (!sec.wild && id === 2) {
    plan.yeti = chooseYeti(sec, plan)
    plan.slides = avalanchePlan(sec, event)
  }
  line.forks.set(start, plan)
  planKickers(sec, plan)
  planBoost(sec, plan)
}
// One Boost ring every two or three rides. The cycle shifts by one ride on
// each tour loop. Only replace the centre of an existing safe coin row,
// leaving the steering cues and the seeded obstacle sequence intact.
function planBoost(sec, f) {
  const edges = sec.track.edges,
    slot = sec.round * (edges.length - 1) + edges.indexOf(sec.start)
  if (![0, 2, 5, 8].includes(slot % 11)) return
  const avoid = [
    f.gate,
    f.mid,
    f.skill,
    ...f.event,
    ...(f.kickers || []),
    ...coinList().filter(o => o.ring && o.s >= sec.start && o.s < sec.finish)
  ]
  let best, row
  const aim = 0.36 + 0.27 * mod(slot * 0.618, 1)
  for (const r of f.rows) {
    const u = (r.s - sec.start) / sec.len
    if (u < 0.31 || u > 0.68) continue
    const gap = min(...avoid.map(q => abs(timeAt(q.s) - timeAt(r.s))))
    if (gap < 0.58) continue
    const weight = min(gap, 1.42) - 4 * abs(u - aim)
    if (!row || weight > best) {
      row = r
      best = weight
    }
  }
  if (!row) return
  const cell = coinList().find(o => o.s === row.s && o.l === row.l && !o.line && !o.ring)
  if (!cell) return
  cell.boost = true
  cell.y = cruisingHeight(sec.id) + 0.194
  const gap = coinGap(row.s)
  keepCoins(o => o === cell || o.line || o.ring || o.l !== row.l || abs(o.s - row.s) > 1.5 * gap)
}
export function stageAt(s) {
  const sec = section(s),
    f = line?.forks.get(sec.start)
  return f?.choice === 1 && s >= f.from && s < f.to ? f : null
}
export function branchHeight(s, sec) {
  const f = line?.forks.get(sec.start)
  if (f?.choice !== 1 || s <= f.from || s >= f.to) return 0
  return f.rise * step(f.from, f.from + f.ramp, s) * step(f.to, f.to - f.ramp, s)
}
function checkpoint(s, l, y, kind, ring = false) {
  const z = D - s,
    range = sightRange()
  if (z > 2.2 || z < -range - 41) return
  // The Aura hoop turns through the gate. Keep the arrows outside
  // its rim without moving the pickup, lane or jump window.
  if (ring) y = 1.47
  if (!runState.expedition && section(s).id === 9) y += boreLevel(l * LANE, z)
  const before = occlusion,
    subject = laneSubject
  laneSubject = range > 96 ? 2 : 0
  occlusion = 1 - (1 - step(range, range + 41, -z)) * step(1.04, -0.21, z)
  // Keep the chevrons continuous as their stroke approaches one pixel.
  const reach = step(49, 171, -z),
    stroke = 1 + 1.81 * reach
  at(l * LANE, height(s) - trackY + y, z, tilt(s), 0, 0, () => {
    const brass = kind === 2,
      c = kind === 1 ? 0xff7541 : 0x49dfcf
    if (brass) {
      at(
        0,
        0.1 * sin(time * 3),
        0,
        0.17,
        sin(time * 2) * 0.81,
        0,
        () => {
          for (let i = 0; i < 12; i++) {
            const point = t => [sin((t * PI) / 6) * 0.47, cos((t * PI) / 6) * 0.47, 0]
            rod(point(i), point(i + 1), 0.084, i % 3 ? 0xffbe55 : cream, 1, 6, 6.82)
          }
          at(0, 0, 0, half, 0, 0, () => cyl(0, 0, 0, 0.86, 0.11, 0x12505a, 1, 24, 4.24))
          for (const a of signs)
            at(0, 0, 0.109, 0, 0, 0.43 + half * (a + 1), () => {
              draw(flag, 0, 0.147, 0, 0.244, -0.39, 0.071, a < 0 ? 0x6df9ec : cream, 3.93)
            })
          ball(0, 0, 0.161, 0.151, 0.151, 0.064, orange, 6.82)
        },
        1 + 0.881 * reach
      )
      return
    }
    for (const a of signs) {
      for (let j = 0; j < 2; j++) {
        const x = a * (ring ? 1.37 : 1.16),
          tip = x - a * (ring ? 0.106 : 0.204)
        girder([x, -0.66 + j * 0.56, 0], [tip, -0.31 + j * 0.56, 0], 0.081, 0.092 * stroke, c, 3.93)
        girder([tip, -0.31 + j * 0.56, 0], [x, 0.04 + j * 0.56, 0], 0.081, 0.092 * stroke, c, 3.93)
      }
    }
    if (!kind)
      for (let j = 0; j < 2; j++) {
        const y = (ring ? 1.3 : 0.81) + 0.42 * reach + j * (0.29 + 0.31 * reach)
        for (let a of signs)
          girder(
            [a * (0.44 + 0.661 * reach), y, 0],
            [0, y + 0.26 + 0.39 * reach, 0],
            0.116,
            0.108 * stroke,
            0x51ffe7,
            3.93
          )
      }
  })
  occlusion = before
  laneSubject = subject
}
const overtakePoints = 10
// Count a pass only once our rear bumper is clear. Making contact with
// a rival under Aura costs that place, but keeps the run alive.
export function scoreOvertake(h) {
  const f = line.forks.get(h.race.start)
  if (!f?.starters || f.finished) return
  h.settled = true
  if (h.hit) {
    callout('CONTACT  /  1 PLACE PENALTY')
    return
  }
  f.place--
  f.passedAt = elapsed
  line.style += overtakePoints
}
const raceWinPoints = 250,
  podiumPlaces = 3,
  racePodiumPoints = 120,
  raceFinishPoints = 50
function circuitTick(f, sec) {
  if (!f.green && sec.u >= 0.761) {
    f.green = true
    audio.fx('gridGreen')
  }
  if (!f.finished && sec.end <= 29) {
    f.finished = true
    const points = f.place === 1 ? raceWinPoints : f.place <= podiumPlaces ? racePodiumPoints : raceFinishPoints
    line.style += points
    callout('P' + f.place + ' FINISH  +' + points + ' PTS', 1.54)
    audio.fx('raceFinish', f.place)
  }
}
export function stageTick(sec, dt) {
  const l = line,
    f = l.forks.get(sec.start),
    p = runner
  for (const [key, old] of l.forks) if (key < sec.start && D > sec.start + 170) l.forks.delete(key)
  if (!f) return
  if (f.starters) circuitTick(f, sec)
  rideFeature(f, dt)
  if (!f.choice && D >= f.gate.s) {
    const v = abs(p.x - f.gate.l * LANE) < 1.03 && p.jump > 0.35
    f.choice = v ? 1 : -1
    if (v) {
      link('SIDE ROUTE', sideRoutePoints)
      notifyGame(f.title)
    }
  }
  const ahead = f.mid.s - D
  if (!f.stamp && abs(ahead) < 1.22 && f.choice === 1 && abs(p.x - f.mid.l * LANE) < 1.07 && p.jump > 0.48) {
    const prior = unlocked(),
      newOne = !(journal.stamps & (1 << f.item))
    if (!runState.practice) {
      journal.stamps |= 1 << f.item
      storeJournal()
    }
    l.stamp++
    f.stamp = true
    link('BRASS COMPASS', compassPoints)
    audio.fx('ring')
    notifyGame(
      runState.practice
        ? 'COMPASS BONUS'
        : prior < unlocked()
          ? 'NEW JACKET'
          : newOne
            ? 'COMPASS FOUND'
            : 'COMPASS BONUS'
    )
  }
  // Race a pacing ghost in the first third. Its lead responds to clean
  // pickups and manoeuvres. Ghost geometry has no hitbox.
  const start = sec.start + (sec.start ? 1.8 : 3.35) * speedAt(sec.start || startD)
  const finish = f.gate.s - 1.8 * speedAt(f.gate.s)
  if (!f.trial && D >= start && D < finish) {
    // Follow the actual coin line. Two-lane cuts cost more trailing
    // coins than a single step, especially on the tighter later laps.
    const available = coinList().filter(
      o => !o.ring && !o.boost && !o.line && !o.collected && o.s >= start && o.s < finish && o.y < 1.75
    ).length
    let cuts = 0
    for (let i = 1; i < f.rows.length && f.rows[i].s < finish; i++)
      if (f.rows[i].s > start && abs(f.rows[i - 1].l - f.rows[i].l) === 2) cuts++
    f.goal = max(4, Math.round(0.728 * available - 1.65 * cuts))
    f.trial = 1
    l.trialScore = 0
  }
  if (f.trial === 1) {
    f.elapsed = clamp((D - start) / (finish - start))
    // Keep Kite just ahead until the target is earned. Give the closing
    // push its own follow-through instead of dropping out mid-trial.
    const pace = l.trialScore / f.goal
    const lead = pace >= 1 ? -2 : clamp(13 + 8 * f.elapsed - 17 * pace, 4.6, 18)
    f.gap = damp(f.gap, lead, 4.5, dt)
    if (D >= finish) {
      const win = l.trialScore >= f.goal
      if (win) {
        l.wins++
        if (!runState.practice) {
          journal.duels++
          storeJournal()
        }
        link('KITE BEATEN', kitePoints)
      }
      f.trial = 2
    }
  }
  const first = f.event[0],
    last = f.event.at(-1)
  if (!first) return
  const t = (D - first.s) / speed,
    end = (last.s - D) / speed
  // The beach and wingsuit keep their gates without a storm or airdrop.
  const onset = f.feeder ? step(-0.345, -0.116, timeAt(D) - timeAt(f.feeder)) : step(-2.13, -0.54, t)
  f.fx = f.incident ? onset * step(-1.01, 0, end) : 0
  if (!f.started && t >= -1.86 && end > 0) {
    f.started = true
    if (f.incident) {
      audio.fx('event')
      notifyGame(f.incident)
    }
  }
  if (f.started && f.idx < f.event.length) {
    const mark = f.event[f.idx]
    if (D >= mark.s) {
      f.idx++
      if (abs(p.x - mark.l * LANE) < 1.13 && !p.inv) {
        f.won++
        audio.fx('style', f.won)
        if (f.won === f.event.length) link('CLEAN ESCAPE', escapePoints)
      }
    }
  }
}
function pacedRider(f) {
  if (f.trial !== 1 || f.gap < -1.2) return
  const s = D + f.gap
  let j = 0
  while (f.rows[j + 1] && s > f.rows[j + 1].s) j++
  const a = f.rows[j],
    b = f.rows[j + 1] || a
  const t = clamp((s - a.s) / (b.s - a.s || 1)),
    k = step(0.264, 0.974, t)
  const x = mix(a.l, b.l, k) * LANE
  // As the player passes, fade the pacer before it can fill the chase
  // camera. Give a side-by-side overtake more room than a direct pass.
  const clear = step(1.42, 3.268, abs(x - runner.x))
  const room = step(mix(1.836, -1.2, clear), mix(5.692, 2.381, clear), f.gap)
  const alpha = step(0, 0.12, f.elapsed) * step(1, 0.91, f.elapsed) * room
  if (alpha < 0.01) return
  // Derive the bank, the steering and the load from this rider's own
  // lane change. They stay independent even if the player turns back.
  const change = b.l - a.l,
    drive = clamp(0.726 * change * sin(k * PI), -1, 1)
  const ride = newRide(),
    load = abs(drive)
  ride.stroke = runner.ride.stroke + 1.3
  ride.bank = 0.721 * drive
  ride.steer = 0.684 * drive
  ride.transfer = drive
  ride.yaw = -0.216 * drive
  ride.effort = ride.load = load
  const q = {
    ...runner,
    echo: true,
    x,
    age: 1,
    inv: 0,
    shield: false,
    low: 0,
    land: 0,
    fall: 0,
    ride,
    stride: runner.stride + 1.2,
    airTime: 0,
    jump: 0,
    crouch: 0,
    duckPhase: 0,
    jointJump: 0,
    vaultClock: 0,
    target: b.l,
    from: a.l * LANE,
    lineX: x,
    lineV: 13 * drive,
    shift: k,
    cut: 0.39 * drive,
    roll: drive,
    edge: 0.68 * drive,
    bearing: -0.29 * drive,
    pressure: load,
    bank: ride.bank,
    chest: 0.357 * drive
  }
  const before = occlusion,
    depth = layer,
    subject = laneSubject
  occlusion = 1 - alpha * 0.476
  layer = 1
  laneSubject = 10
  const pose = posture(s)
  at(0, height(s) - trackY, D - s, tilt(s) - tilt(D), 0, 0, () => {
    avatar(q, pose)
    // Keep the marker close to the head. Like mist and sparks it must
    // not write a solid silhouette over lights farther up the road.
    layer = 2
    const top = 2.09 + 0.76 * pose.fly + 0.32 * pose.swim - 0.44 * pose.kart
    at(x, top, 0, 0, 0, PI, () => draw(flag, 0, 0, 0, 0.293, 0.198, 0.055, 0x6ef9ea, 3.93))
  })
  occlusion = before
  layer = depth
  laneSubject = subject
}
export function stageScene() {
  if (uiState.mode === 'home' || uiState.mode === 'help' || uiState.mode === 'log') return
  const sec = section(D),
    f = line.forks.get(sec.start)
  if (!f) return
  if (f.yeti) drawYeti(f.yeti)
  if (f.slides) avalancheScene(f.slides)
  pacedRider(f)
  featureModel(f)
  const y = cruisingHeight(sec.id)
  if (!f.choice) checkpoint(f.gate.s, f.gate.l, y, 0, f.gate.ring)
  if (f.choice === 1 && !f.stamp) checkpoint(f.mid.s, f.mid.l, y + 1.61, 2)
  for (let i = f.idx; i < f.event.length; i++) checkpoint(f.event[i].s, f.event[i].l, y, 1, f.event[i].ring)
  if (f.fx > 0.004 && !f.slides) incidentScene(sec, f)
}
// The fork rises or descends along an eased grade. Keep the same rail,
// piste or channel surface on both sides of the join.
export function sideRoute(s, sec) {
  const { id, u } = sec,
    alt = sec.wild?.branch ?? id
  if (!sec.wild && alt === 1) return lensPass(s, sec)
  if (alt === 9) return estuaryBank(s, sec, step(104, 62, s - D))
  if (alt === 5) return lostHull(s, sec)
  if (!sec.wild && alt === 6) return pitRoad(s, sec)
  if (!sec.wild && alt === 7) return skyWalk(s, sec)
  if (!sec.wild && alt === 8) return duneTrack(s, sec)
  const k = floor(u / 10),
    near = abs(s - D) < 56
  // Carry the mountain under the taller trees outside Cedar Bowl.
  if (alt === 2) box(0, -9, 0, 26, 15.4, 10, 0x83b7d2)
  for (const a of signs) {
    const x = 5.88 * a
    if (alt === 0 || alt === 6) {
      const track = alt === 6
      const body = track ? 0x424f56 : 0xd2c9b2
      box(a * 6.81, 2.1, 0, 1, 11, 10, body, 6.06)
      box(x, 3.24, 0, 0.31, 7.3, 0.31, graphite, 6.29)
      girder([x, 4.47, 0], [x * 0.63, 6.34, 0], 0.375, 0.24, body, 6.29)
      box(x * 0.5, 6.43, 0, 6.02, 0.44, 0.32, graphite, 6.29)
      box(a * 3.4, 6.92, 0, 6.8, 0.53, 10, body, 6.06)
      for (let j = 0; j < 3; j++) {
        box(6.26 * a, 1.8 + 0.191 * j, 0, 0.15, 0.086, 10, j === 1 ? orange : ink, 6.29)
        if (near) box(x * 0.97, 2.2 + j, 0.182, 0.28, 0.089, 0.04, alloy, 6.52)
      }
      box(a * 4.12, 6.17, 0, 0.39, 0.125, 6.43, k % 3 ? 0xfddc8a : turq, 3.94)
      box(x, 0.04, 0, 1.58, 0.79, 10, body, 6.05)
      box(a * 5.19, 0.465, 0, 0.17, 0.051, 10, track ? berry : yellow, 6.19)
      if (k % 2) round(a * 6.25, 3.39, 1, 0.12, 1.54, 3.14, 0.04, track ? berry : 0x174d53, 6.18)
      if (track && near) for (let i = 0; i < 3; i++) cyl(x, 0.63 + i * 0.41, 1.45, 0.91, 0.39, ink, 1, 14, 4.12)
    } else if (alt === 1 || alt === 3) {
      const water = alt === 3
      draw(stacks[mod(k + a, 5)].stack[1], a * 12, -6, 0, 9, 18 + 3 * sin(k), 14, 0x656358, 2.46)
      if (water || k % 3 === 0) {
        boulder(a * 5.1, 11.93, 0, 13, 6, 11, 0x58656b)
        for (let i = 0; i < 5; i++)
          cyl(a * (3 + 1.61 * sin(i + k)), 9.09, -3.77 + i * 1.56, 0.046, 0.99 + 0.43 * cos(i), 0x60e5cb, 0.14, 6, 3.94)
      }
      if (k % 5 === 1) draw(runnel, x, 5, 0, 0.23, 0.52, 0.92, 0x86dfda, 5.71)
    } else if (alt === 2 || alt === 8) {
      const snow = alt === 2
      if (snow && yetiClearing(sec, s, a)) continue
      boulder(a * 10, -0.87, 0, 8, 3.75, 11, snow ? ice : 0x616634)
      for (let i = 0; i < 3; i++) {
        const z = (i - 1) * 3.42
        if (snow) {
          const clear = yetiClearing(sec, s, a, 27)
          const xx = a * (clear ? 10.1 + 2.22 * rnd() : 8.37 + 3.37 * rnd()),
            h = 8.48 + 6 * rnd()
          const id = s * 0.623 + a * 31.01 + i * 11.23
          // Seat the trunk on the grade before straightening its axis.
          at(0, 0, z, 0, 0, 0, () => plumb(() => trailFir(xx, -1.11, 0, h, true, 0.864, id, clear ? 9.05 : 5.76)))
        } else {
          const xx = a * (6.92 + rnd() * 4.37)
          palm(xx, 0, z, 6 + 4 * rnd(), a)
          bush(xx, 0.89, z, 2.72)
        }
      }
      if (snow) {
        // Wind packs a drift against the uphill roots. Both shoulders
        // intersect the bank, leaving the piste markers clear.
        const gust = sin(k * 2.86 + 4.73 * a),
          z = 2.61 * cos(k * 4.37 + a)
        draw(crag[0], a * 8.87, -0.47, z, 6.03, 3.91 + gust, 7.71, 0xc6daec, 2.69)
        if (gust > 0) draw(crag[0], a * 7.51, -0.35, z - 1.62, 3.83, 2.14 + 0.61 * gust, 4.72, 0xe1edf9, 2.69)
      } else if (k % 2 === 0)
        for (let i = 0; i < 4; i++) draw(softPuff, a * (5.9 + i), 1.1 + i * 0.42, i, 1.61, 1.25, 2.3, 0x538335, 3.49)
    } else if (alt === 4) {
      pierArcade(s, sec, a)
    } else {
      box(x, 0.72, 0, 0.21, 1.64, 10, graphite, 6.29)
      box(x, 0.95, 0, 0.241, 0.067, 10, turq, 3.92)
      if (k % 3 === 0) tower(a * (15 + 4 * rnd()), 0, 12, 37 + 45 * rnd(), 19, 0x405669, near ? 1 : 0)
      if (k % 4 === 1) {
        girder([x, 0, 0], [a * 4.9, 9, 0], 0.21, 0.13, alloy, 6.52)
        box(a * 2.65, 8.6, 0, 5.3, 0.24, 0.19, alloy)
      }
    }
  }
}
export const sqJS = x => x * x
function incidentScene(sec, f) {
  if (sec.wild) return frontierEvent.draw(sec, f)
  const k = sec.id
  // Night Grid, Blackout and Cross Swell act directly on the lamps,
  // street signals and wave. Their sources stay anchored to the course.
  if (k === 6 || k === 7 || k === 9) return
  const pivot = f.event[1] || f.event[0]
  const v = f.fx
  const old = occlusion
  occlusion = 1 - v
  if (k === 0) {
    passingExpress(pivot)
  } else if (k === 3) {
    whaleCrossing(f)
  } else if (k === 4) {
    lightShow(sec, f)
  } else if (k === 5) {
    baitBall(f)
  }
  occlusion = old
}
// An optional line within the clear corridor. Rounded ends return to
// grade, so declining a grind never creates a new collision.
function rideFeature(f, dt) {
  const q = f.skill,
    u = (D - q.s) / speedAt(q.s),
    x = abs(runner.x - q.l * LANE)
  const grind = f.move === 'GRIND'
  const height = grind ? grindRise(u) * step(0.98, 0.23, x) : 0
  line.grind = height * (1 - runner.jump)
  if (f.move === 'WHEELIE') {
    const pull = step(-0.32, -0.104, u) * step(0.208, 0.038, u) * step(1.13, 0.206, x)
    const weight = pull * step(0.021, 0.815, runner.low) * step(0.42, 0, runner.jump)
    const before = line.wheelie
    line.wheelie = coastSpring(line, 'wheelie', 'wheelRate', weight, 36, dt)
    if (before > 0.061 && line.wheelie <= 0.061 && f.bonus && !runner.airTime) audio.fx('wheelDown', section(D).index)
  }
  if (
    f.move !== 'LAUNCH' &&
    abs(u) < 0.28 &&
    x < 0.88 &&
    runner.low > 0.49 &&
    !runner.jump &&
    !runner.inv &&
    !f.bonus
  ) {
    f.contact += dt
    if (f.contact > 0.185) {
      link(f.move, featureMovePoints)
      f.bonus = true
    }
  }
  if (grind && line.grind > 0.1 && runner.low > 0.5 && Math.random() < dt * 39)
    puff(runner.x, 0.23, D, 0xffbf5d, 1, 0.74)
}
// Match the rider to the lip of the coping rather than lifting the
// board onto a flat bar. The shoulders return to grade on both ends.
const grindRise = u => 0.17 * step(0.29, 0.108, abs(u))
function featureLane(f, v, range) {
  const { s, l } = f.skill,
    x = l * LANE
  const rail = f.move === 'GRIND',
    slide = f.move === 'SLIDE',
    ice = f.move === 'GLIDE'
  const edge = rail ? 0.29 : slide ? 0.249 : 0.176
  const size = edge * v,
    arm = slide ? 0.42 : rail ? 0.816 : 1.109
  const cap = rail ? 0xfcc666 : ice ? 0xc6ffff : 0x6bf3db
  // Short spans follow curved streets. Share the grade between the
  // backing and trim, even when a rail runs over a side-route crest.
  if (rail || slide || ice) {
    const spans = rail ? max(14, Math.ceil((2 * size) / 3.3)) : max(6, Math.ceil((2 * size) / 3.7))
    const width = (2 * size) / spans
    const level = d => bayLevel(s + d) + (rail ? grindRise(d / v) : 0)
    for (let i = 0; i < spans; i++) {
      const a = i * width - size,
        b = a + width,
        near = s + a - D
      if (near > range + 41 || near + width < -9) continue
      occlusion = step(range, range + 41, near)
      const y = level(a),
        top = level(b)
      at(x, (y + top) * 0.5 - trackY, -near - width * 0.5, 0, 0, 0, () => {
        M[6] = (y - top) / width
        if (rail) {
          box(0, -0.098, 0, 0.516, 0.191, width, 0x145364, 4.21)
          box(0, -0.011, 0, 0.542, 0.026, width, 0xa6bdc6, 6.51)
          for (const side of signs) {
            box(side * 0.256, -0.011, 0, 0.046, 0.042, width, 0xfbd194, 6.82)
            box(side * 0.263, -0.066, 0, 0.021, 0.037, width * 0.93, i % 4 ? turq : cream, 1.831)
          }
        } else if (slide) {
          // Service plates fit inside the rail clips. Leave the outer running
          // faces free so the steel remains continuous through the site.
          box(0, 0.108, 0, 1.104, 0.076, width - 0.017, 0x344a56, 6.29)
          for (const side of signs) box(side * 0.519, 0.146, 0, 0.044, 0.021, width - 0.023, 0xe6ae5b, 6.51)
        } else
          for (const side of signs) {
            const k = 0.181 * side
            box(k, 0.006, 0, 0.037, 0.011, width, 0xb6ecff, 3.94)
            box(k + side * 0.051, 0.005, 0, 0.018, 0.008, width, 0xcce8f8, 2.643)
          }
      })
    }
  }
  // A pair of low, inward-facing tabs on either side of the intended
  // line. The two halves stay outside the riding surface of the rail.
  const width = slide ? 0.105 : 0.175,
    bar = slide ? 0.238 : 0.391
  const stride = 0.578 + 1.16 * step(37, 184, v)
  for (let j = -2; j <= 2; j++) {
    const d = s + j * size * 0.417,
      z = D - d
    if (z > 7 || -z > range + 41) continue
    occlusion = step(range, range + 41, -z)
    at(x, bayLevel(d) - trackY + (slide ? 0.149 : 0.012), z, tilt(d), 0, 0, () => {
      for (const side of signs) {
        const tip = side * (arm - bar),
          c = j ? cap : cream
        const a = [side * arm, 0, stride],
          b = [tip, 0, -stride]
        girder(a, b, width + 0.126, 0.029, 0x153240, 4.12)
        girder([a[0], 0.021, a[2]], [b[0], 0.021, b[2]], width, 0.022, c, 3.93)
        if (!slide) box(side * (arm + 0.11), 0, -stride * 0.49, 0.081, 0.064, stride, rail ? 0xea8245 : 0x276567, 4.12)
      }
    })
  }
}
function featureModel(f) {
  const q = f.skill,
    z = D - q.s,
    v = speedAt(q.s)
  const range = sightRange(),
    length = (f.move === 'LAUNCH' ? 0.362 : 0.29) * v
  if (z > length + 10 || z < -range - 41 - length) return
  const old = occlusion,
    subject = laneSubject
  laneSubject = range > 96 ? 2 : 0
  if (f.move === 'LAUNCH') markedWake(f, v, range)
  else if (f.move === 'SKIM') skimCurrent(f, v, range)
  else featureLane(f, v, range)
  occlusion = old
  laneSubject = subject
}
// The crest belongs to the surface. The two ends can ride different
// parts of the bore, even at the sharp bend beside the oyster sheds.
function markedWake(f, v, range) {
  const { s, l } = f.skill,
    x = l * LANE,
    span = 0.166 * v
  const water = (u, d) => bayLevel(d) - trackY + (f.id === 9 ? boreLevel(u, D - d) : waveY(u, d, time))
  for (const side of signs) {
    const u = x + 1.176 * side
    for (const mark of [s - 2 * span, s]) {
      if (mark - D > range + 41 || D - mark > 7) continue
      occlusion = step(range, range + 41, mark - D)
      at(u, water(u, mark), D - mark, 0.16 * sin(2.86 * time + x), 0, 0.09 * side, () => {
        cyl(0, 0.013, 0, 0.346, 0.219, 0x153e54, 0.79, 10, 4.21)
        cyl(0, 0.149, 0, 0.268, 0.113, vermilion, 0.791, 10, 4.08)
        cyl(0, 0.228, 0, 0.213, 0.068, cream, 0.837, 10, 3.93)
        cyl(0, 0.302, 0, 0.182, 0.087, 0xf6ab27, 0.685, 10, 4.08)
      })
    }
    for (let i = -2; i <= 0; i++) {
      const d = s + i * span
      if (D - d > 6 || d - D > range + 41) continue
      occlusion = step(range, range + 41, d - D)
      let last = [x, water(x, d + 0.794) + 0.041, D - d - 0.794]
      for (let j = 1; j <= 7; j++) {
        const a = j / 7,
          phase = 3.62 * time + j * 2.412 + i * 6.04 + side
        const dx = x + side * (0.98 * a + 0.032 * sin(phase)),
          point = d + 0.794 - 1.88 * a * a + 0.055 * cos(phase)
        const y = water(dx, point),
          r = 0.105 + 0.03 * sin(phase)
        const edge = [dx, y + 0.061 + 0.025 * cos(phase), D - point]
        // A broken, aerated lip caps each trough. The
        // leading shoulder tapers away just inside the buoy.
        const spread = 0.78 + 0.292 * sin(2 * phase)
        beam(last, edge, spread * 0.4, 0x3db1c5, gem, r * 1.21, 5.71)
        rod(last, edge, r * 1.27, 0xe8fdff, 0.83, 6, 1.841)
        draw(gem, dx - side * 0.067, y + 0.061, D - point + 0.156, 0.211, r, 0.672 * spread, 0x94d8de, 5.71)
        last = edge
        // Small flecks blow out from the shoulder of each wake.
        const age = mod(phase * 0.62, 1),
          puff = 0.083 * sin(PI * age)
        draw(
          gem,
          dx + side * 0.184 * age,
          y + 0.113 + puff * 2.36,
          D - point + 0.242 * age,
          puff,
          puff,
          puff * 1.25,
          cream,
          1.85
        )
      }
    }
  }
}
// Split streamers leave the middle clear for the coin trail. Bubbles
// climb through the current in the reef. In air the tips trail off.
function skimCurrent(f, v, range) {
  const { s, l } = f.skill,
    x = l * LANE,
    under = f.id === 5
  const span = clamp(0.247 * v, 8, 36)
  if (s - D > range + 41 + span || D - s > span + 4) return
  const p = (side, t) => {
    const d = s + span * t
    const y = 1.361 - 0.924 * cos(t * half) + 0.068 * sin(3.7 * time + 4 * t)
    return [x + side * (1.053 + 0.159 * t * t + 0.049 * sin(5 * t + time * 3)), bayLevel(d) - trackY + y, D - d]
  }
  for (const side of signs) {
    let a = p(side, -1)
    for (let i = 0; i < 22; i++) {
      const t = (i + 1) / 11 - 1,
        b = p(side, t)
      occlusion = max(step(range, range + 41, -a[2]), step(0.24, 2.511, b[2]))
      if (occlusion < 1) {
        const w = 0.107 * step(1.026, 0.29, abs(t - 0.046))
        const h = mod(i * 0.313 + 0.973 * time + 0.11 * side, 1)
        if (under) {
          const r = 0.176 * sin(h * PI) * (0.691 + 0.309 * cos(9 * i))
          draw(gem, b[0] + 0.138 * side * sin(6 * h), b[1] + 0.89 * h, b[2], r, r * 0.93, r, 0xc2fbff, 3.93)
        }
        const width = w * (under ? 0.85 : 0.512 + 0.243 * h)
        rod(a, b, width, under ? 0x63ebee : 0x9bfff3, t < 0 ? 1.21 : 0.846, 5, 3.93)
        if (i % 5 === 3) {
          const tail = [b[0] + side * 0.204, b[1] + 0.19, b[2] + 0.423]
          girder(tail, b, 0.081, 0.069, cream, 3.93)
        }
      }
      a = b
    }
  }
}
