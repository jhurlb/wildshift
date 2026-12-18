'use strict'
import {
  PI,
  abs,
  at,
  atan2,
  box,
  cam,
  clamp,
  cos,
  cyl,
  damp,
  draw,
  max,
  mesh,
  min,
  quad,
  sin,
  step,
  transform,
  tri
} from './render.js'
import { audio } from './sound.js'
import {
  LANE,
  cream,
  height,
  orange,
  positionAt,
  runState,
  section,
  signs,
  speedAt,
  tilt,
  timeAt,
  yellow
} from './route.js'
import { coin } from './pickups.js'
import { graphite } from './crossings.js'
import { link } from './lines.js'
import { takeCoin } from './boost.js'
import { comboWindow, hazardList, puff, removeHazard, sightRange } from './game.js'
// A jump shares a row with the mandatory obstacle. Reserve the spare
// lane before finalizing a double obstacle. Pickups and gates stay put.
const kickerStyles = {
  snow: { height: 0.964, surface: 2.69, base: 0xddeafa, edge: 0x1975a3, dust: 0xc8e4ff },
  sand: { height: 0.849, surface: 7.11, base: 0xdba56a, edge: 0xac4a1e, dust: 0xe7bc84 },
  dirt: { height: 0.891, surface: 2.671, base: 0x87583a, edge: 0xe4bd75, dust: 0xbc8356 },
  scoria: { height: 0.926, surface: 2.674, base: 0x845346, edge: 0xe17a3c, dust: 0xb06542 },
  wood: { height: 0.77, surface: 3.04, base: 0xbd864f, edge: 0x197e86, dust: 0xffb95e, deck: true }
}
export function planKickers(sec, f) {
  const kind = sec.wild
    ? { 0: 'wood', 6: 'scoria', 8: 'dirt', 9: 'snow', 11: 'wood' }[sec.index]
    : { 2: 'snow', 4: 'wood', 8: 'sand' }[sec.id]
  if (!kind) return
  const rows = f.rows,
    proposals = [],
    special = [f.gate, f.skill, f.mid, ...f.event]
  const style = kickerStyles[kind]
  for (let i = 1; i < rows.length - 1; i++) {
    const a = rows[i - 1],
      row = rows[i],
      next = rows[i + 1]
    if (special.includes(row) || special.includes(next)) continue
    // The mandatory obstacle always blocks the previous lane, and the
    // normal coin path uses row.l. Only the third lane can host a ramp.
    const l = -a.l - row.l
    const spare = hazardList().find(h => h.s === row.s && h.l === l)
    const t = timeAt(row.s),
      v = speedAt(row.s)
    const exit = hazardList().find(h => h.s === next.s && h.l === l)
    // A landing away from the next line needs time to change lanes
    // before the obstacle's nose. Never require a two-lane return.
    if (exit && abs(l - next.l) > 1) continue
    const lead = exit ? max(0.17, 1.17 + 2.02 / v - (timeAt(next.s) - t)) : l ? 0.166 : -0.042
    if (!l && lead > 0.128) continue // keep a double-shift through centre clear
    const at = t - lead
    const approach = at - timeAt(a.s)
    if (approach < (abs(a.l - l) === 1 ? 0.346 : 0.553)) continue
    const s = positionAt(at),
      len = max(4.92, min(0.203 * v, 17.4) + 0.031 * max(0, v - 86)),
      from = s - len
    if (min(at - timeAt(sec.start), timeAt(sec.finish) - at) < 2.56) continue
    if (special.some(q => timeAt(q.s) > at - 0.563 && timeAt(q.s) < at + 1.366)) continue
    // Account for the complete travel envelope of walking beach traffic,
    // including the length of a carried board, before committing the mesh.
    if (
      hazardList().some(h => h.l === l && h.s < row.s && h.s + (h.drive?.speed > 0 ? h.drive.room : 0) + 2.36 >= from)
    )
      continue
    const h = style.height * clamp(len / (0.203 * v), 0.73, 1)
    const priority = (!exit ? 4 : 0) + (l ? 2 : 0) + (abs(a.l - l) === 1 ? 1 : 0) + min(1, approach)
    proposals.push({
      spare,
      s,
      l,
      at,
      from,
      len,
      h,
      style,
      priority,
      row,
      coins: [0.178, 0.319, 0.46].map(u => ({ u, s: positionAt(at + u) }))
    })
  }
  f.kickers = []
  // Prefer naturally open lanes. On dense laps a kicker can take the
  // optional obstacle's place if there are fewer than two clear sites.
  proposals.sort((a, b) => !!a.spare - !!b.spare || b.priority - a.priority)
  for (const { spare, ...k } of proposals) {
    if (spare && f.kickers.length >= 2) break
    if (f.kickers.some(p => abs(k.at - p.at) < 4.4)) continue
    if (spare) removeHazard(spare)
    f.kickers.push(k)
    if (f.kickers.length === 3) break
  }
  f.kickers.sort((a, b) => a.s - b.s)
}
// The same parabola drives the mesh, contact and release tangent.
const kickProfile = u => u * u
const kickGrade = k => (height(k.s) - height(k.from)) / k.len
const kickBoost = 0.203
const bigAirPoints = 4
function airCoinY(k, c) {
  const u = c.u / 0.865
  return 1.04 + (1.97 + kickBoost) * 4 * u * (1 - u) + k.h * (1 - u)
}
function airCoins(k, p, l, before) {
  for (const c of k.coins) {
    if (c.collected || before > c.s || D < c.s || abs(p.x - k.l * LANE) > 1.08) continue
    const y = airCoinY(k, c)
    if (abs(y - (1.04 + 1.97 * p.jump + l.kickY)) > 1.13) continue
    c.collected = true
    takeCoin()
    runState.combo = elapsed - runState.lastCoin < comboWindow ? runState.combo + 1 : 0
    runState.lastCoin = elapsed
    audio.fx('coin', runState.combo, k.l)
    puff(p.x, y, c.s, yellow, 4, 0.67)
    if (k.coins.every(q => q.collected)) link('BIG AIR', bigAirPoints)
  }
}
export function tickKickers(p, pose, before, dt) {
  const l = line,
    ramps = l.forks.get(section(D).start)?.kickers
  if (!ramps?.length && !l.flight && !l.kickCam) return
  let lift = 0,
    pitch = 0
  if (l.flight && (!p.airTime || (p.airTime < dt + 0.002 && l.flight.phase > 0.7))) {
    // Let the normal landing spring absorb the extra descent.
    p.landVelocity += 1.28
    l.flight = null
  }
  if (!l.flight && ramps)
    for (const k of ramps) {
      const manual = p.airTime > 0 && p.airTime < dt + 0.002 && timeAt(D) > k.at - 0.14
      if ((D < k.from - 1.2 && !manual) || before >= k.s) continue
      const x = abs(p.x - k.l * LANE),
        contact = step(1.323, 0.78, x)
      if (!contact) break
      // Fit a rigid chassis to both wheel contacts. At the foot of the
      // transition the leading axle rises while the rear is still on grade.
      const s = min(D, k.s),
        grade = kickGrade(k),
        datum = height(k.from)
      const span = pose.snow
        ? 0.528
        : pose.skate
          ? pose.wild
            ? 0.55
            : 0.41
          : pose.index === 9
            ? 0.946
            : pose.index === 6
              ? 0.714
              : pose.wild
                ? 0.59
                : 0.668
      const axle = span * cos(tilt(s))
      const top = d =>
        d < k.from ? height(d) : datum + grade * (d - k.from) + 0.004 + k.h * kickProfile((d - k.from) / k.len)
      const front = top(s + axle),
        rear = top(s - axle)
      const surface = max(0, (front + rear) * 0.5 - height(s))
      const angle = atan2(front - rear, 2 * axle) - tilt(s)
      lift = contact * max(0, surface - 1.97 * p.jump)
      pitch = angle * contact * step(0.31, 0, p.jump)
      // A lateral crossing, a tuck and a jump already in progress can all
      // skim the surface without a second impulse or a forced trick.
      if (p.target === k.l && x < 0.799 && !p.crouch && (manual || (D >= k.s && !p.airTime))) {
        if (!manual) {
          p.airTime = max(0.0001, (D - k.s) / speed)
          const t = p.airTime / 0.865
          p.jump = 4 * t * (1 - t)
          p.lead = cos(p.stride) >= 0 ? 1 : -1
          audio.fx('jump')
        }
        const climb = (2 * k.h * speed) / k.len - (4 * (1.97 + kickBoost) - surface) / 0.865
        l.flight = { h: surface, pitch: angle, phase: 0, climb: manual ? 0 : clamp(climb, -1.7, 1.8) }
        puff(p.x, surface + 0.095, D, k.style.dust, 9, 0.72)
      }
      break
    }
  const flight = l.flight
  if (flight) {
    const t = clamp(p.airTime / 0.865)
    flight.phase = t
    // Match the lip velocity, then round into the regular jump arc.
    lift = flight.h * (1 - t) + kickBoost * p.jump + flight.climb * p.airTime * step(0.224, 0, t)
    pitch = flight.pitch * step(0.62, 0, t) - 0.083 * sin(PI * t) * step(0.39, 0.84, t)
  }
  // An aborted trick or side exit can shed support quickly, never in a
  // single frame. This also gives a low, tucked rider a soft ride down.
  l.kickY = max(lift, (l.kickY || 0) - dt * 6.9)
  l.kickPitch = clamp(pitch, (l.kickPitch || 0) - dt * 2.96, (l.kickPitch || 0) + dt * 2.96)
  l.kickCam = damp(l.kickCam || 0, l.kickY + (flight ? 0.47 * p.jump : 0), 14, dt)
  if (l.kickCam < 0.0001) l.kickCam = 0
  if (ramps) for (const k of ramps) if (k.s < D && before < k.coins[2].s) airCoins(k, p, l, before)
}
export function rampFrame(p, pose) {
  if (!line.kickY && !line.kickPitch) return
  const angle = tilt(pose.s),
    y = 1.97 * p.jump * cos(angle),
    z = 1.97 * p.jump * sin(angle)
  M = transform(p.x, y + line.kickY, z, line.kickPitch)
  M = transform(-p.x, -y, -z)
}
export function rampCamera() {
  const u = line?.kickCam
  if (!u) return
  cam.y += 0.63 * u
  cam.z += 0.472 * u
  cam.pitch -= 0.037 * u
}
// Instanced moulds. A planked stunt deck has a vertical skirt; hand-cut
// snow, sand, and earth have packed shoulders tapering into the grade.
function kickerMould(deck) {
  const a = []
  const p = (x, t) => [x, kickProfile(t), 1 - t]
  for (let i = 0; i < 16; i++) {
    const u = i / 16,
      v = (i + 1) / 16
    quad(a, p(-1, u), p(1, u), p(1, v), p(-1, v))
    for (const side of signs) {
      const edge = t => [side * (deck ? 1 : 1.342 + 0.07 * sin(23 * t + side)), -0.132, 1 - t]
      const l = side < 0 ? u : v,
        r = side < 0 ? v : u
      quad(a, p(side, l), p(side, r), edge(r), edge(l))
      if (!deck && i === 15) {
        const foot = [side, -0.132, 0]
        if (side > 0) tri(a, p(side, v), edge(v), foot)
        else tri(a, p(side, v), foot, edge(v))
      }
    }
  }
  quad(a, [-1, -0.132, 0], p(-1, 1), p(1, 1), [1, -0.132, 0])
  return mesh(a)
}
function kickerMarks(edges) {
  const a = []
  const p = (x, u) => [x, kickProfile(u), 1 - u]
  for (const side of signs) {
    if (edges) {
      for (let i = 0; i < 16; i++) {
        const u = i / 16,
          v = (i + 1) / 16
        const x = 0.899 * side
        quad(a, p(x - 0.061, u), p(x + 0.061, u), p(x + 0.061, v), p(x - 0.061, v))
      }
    } else
      for (const t of [0.212, 0.491]) {
        for (let i = 0; i < 4; i++) {
          const u = i / 4,
            v = (i + 1) / 4
          const point = (f, d) => p(side * 0.632 * f, t + 0.126 * (1 - f) + d)
          const l = side < 0 ? v : u,
            r = side < 0 ? u : v
          quad(a, point(l, 0), point(r, 0), point(r, 0.082), point(l, 0.082))
        }
      }
  }
  return mesh(a)
}
const kickDeck = kickerMould(true),
  kickBank = kickerMould(false)
const kickBorder = kickerMarks(true),
  kickArrows = kickerMarks(false)
export function drawKickers(range = sightRange()) {
  const old = occlusion,
    subject = laneSubject
  laneSubject = range > 96 ? 2 : 0
  for (const f of line.forks.values())
    if (f.kickers)
      for (const k of f.kickers) {
        const { s, l, h, len, style, coins } = k,
          x = l * LANE,
          d = s - D
        if (k.from - D >= range + 41 || coins.at(-1).s < D - 2.6) continue
        if (d > -3) {
          occlusion = step(range, range + 41, k.from - D)
          const width = style.deck ? 1.116 : 0.995
          at(x, height(s) - trackY, D - s, 0, 0, 0, () => {
            M[6] = -kickGrade(k)
            draw(style.deck ? kickDeck : kickBank, 0, 0.004, 0, width, h, len, style.base, style.surface)
            draw(kickBorder, 0, 0.017, 0, width, h, len, style.edge, 1.87)
            draw(kickArrows, 0, 0.022, 0, width, h, len, style.edge, 1.87)
            draw(kickArrows, 0, 0.035, -0.022, width * 0.791, h, len, 0x73ffdf, 3.93)
            box(0, h + 0.012, 0.067, 2 * width, 0.04, 0.149, style.edge, 1.86)
            if (style.deck) {
              for (const a of signs) box(a * width, 0.47 * h, 0.092, 0.106, 1.08 * h, 0.147, graphite, 6.29)
              if (d < 64)
                for (let i = 3; i < 16; i++) {
                  const u = i / 16
                  box(0, h * kickProfile(u) + 0.008, len * (1 - u), 1.582 * width, 0.013, 0.021, 0x644327, 3.04)
                }
            } else
              for (const a of signs) {
                const xx = a * 1.163
                cyl(xx, 0.597 * h + 0.107, 0.137, 0.057, h * 1.45 + 0.34, graphite, 1, 7)
                cyl(xx, 1.26 * h + 0.093, 0.137, 0.066, 0.285, orange, 1, 7, 1.86)
                cyl(xx, 1.26 * h + 0.212, 0.137, 0.069, 0.068, cream, 1, 7, 3.93)
              }
          })
        }
        for (const c of coins)
          if (!c.collected && c.s > D - 2.5 && c.s < D + range + 41) {
            occlusion = step(range, range + 41, c.s - D)
            const alt = airCoinY(k, c)
            coin(x, height(c.s) - trackY + alt, D - c.s, 0.306, 1.14 * sin(time * 2.61 + c.u * 3.27))
          }
      }
  occlusion = old
  laneSubject = subject
}
