'use strict'
import { uiState } from './failsafe.js'
import { frontier, frontierOrder } from './frontier.js'
import { H, at, box, clamp, draw, fade, floor, max, min, round, step } from './render.js'
import { audio } from './sound.js'
import { cream, ink, order, routes, runState, section, signs, speedAt, turq } from './route.js'
import { coin } from './pickups.js'
import { bolt, runner } from './rider.js'
import {
  arrowhead,
  disc,
  fitText,
  fpsBadge,
  hit,
  hot,
  hudInk,
  hudScale,
  midInk,
  plate,
  playButton,
  signal,
  text3,
  textWidth,
  white
} from './interface.js'
import { obstacleS } from './traffic.js'
import { trickTitle } from './air.js'
import { coastLate } from './coastAir.js'
import {
  finishes,
  journal,
  landingWindow,
  launchLane,
  stampCount,
  transferClose,
  transferKey,
  transferOpen,
  unlocked
} from './lines.js'
import { boostGain, boostMeter } from './boost.js'
import { pointsNow, topPoints } from './records.js'
import { shieldButton } from './shields.js'
import { reel, rewindLimit } from './rewind.js'
import { best, distance, hazardList, obstacleDepth } from './game.js'
export const seaGlassUI = 0x77e5d6
export const rideList = () => (runState.expedition ? frontierOrder : order)
// The seven-key sequence is intentionally local to a single title visit.
// A wrong key or an elapsed five seconds requires a new leading D.
export const dev = { prefix: '', first: 0 }
export function devSequence(e) {
  if ((uiState.mode !== 'home' && uiState.mode !== 'dev') || e.repeat) return false
  const name = 'DEVMODE',
    key = (e.key || e.code.replace(/^Key/, '')).toUpperCase()
  const now = e.timeStamp ?? performance.now()
  if (now - dev.first > 5000 || !name.startsWith(dev.prefix + key)) dev.prefix = ''
  if (!dev.prefix) dev.first = now
  if (key.length !== 1 || name[dev.prefix.length] !== key) return false
  dev.prefix += key
  if (dev.prefix === name) {
    dev.prefix = ''
    uiState.mode = uiState.mode === 'dev' ? 'home' : 'dev'
    audio.open()
  }
  return true
}
export function developerPanel(w, h) {
  const scale = min(w / 432, h / 414, 1.29)
  at(
    0,
    0,
    60,
    0,
    0,
    0,
    () => {
      plate(0, 0, 0, 393, 376)
      text3('DEVMODE', 0, 144, 12, 26, white, 0.107)
      text3('SELECT A TOUR AND TEST A RIDE', 0, 109, 12, 11, seaGlassUI)
      for (const a of signs) {
        const wild = a > 0,
          label = wild ? 'FRONTIER' : 'COAST RUN',
          x = a * 88
        const id = wild ? 'frontier' : 'coast',
          q = hit(id, label, x * scale, 54 * scale, 165 * scale, 52 * scale)
        hot.get(id).setAttribute('aria-pressed', String(wild === runState.expedition))
        at(
          x,
          54,
          10,
          0,
          0,
          0,
          () => {
            round(0, 0, 0, 165, 52, 4, 4, wild === runState.expedition ? 0x1b655e : midInk)
            text3(label, 0, 0, 5, 14, white, 0.055)
          },
          q
        )
      }
      const on = hit('frames', 'Toggle frame rate', 0, -74 * scale, 332 * scale, 45 * scale)
      hot.get('frames').setAttribute('aria-pressed', String(uiState.showFPS))
      at(
        0,
        -74,
        10,
        0,
        0,
        0,
        () => {
          round(0, 0, 0, 332, 45, 3, 4, midInk)
          text3('FPS COUNTER', -144, 0, 5, 12, white, 0, -1)
          text3(uiState.showFPS ? 'ON' : 'OFF', 144, 0, 5, 12, seaGlassUI, 0, 1)
        },
        on
      )
      const close = hit('home', 'Exit development mode', 0, -136 * scale, 172 * scale, 47 * scale)
      text3('BACK TO TITLE', 0, -136, 15, 13 * close, cream)
    },
    scale
  )
  playButton('rides', 'BROWSE RIDES', 0, -14 * scale, 0.984 * scale)
}
export function journalPage(W, H) {
  // On short screens keep the jacket swatches and aura controls
  // beside the tour log so both remain easy to tap.
  const wide = W / H > 1.31 && H < 640
  const s = wide ? min(W / 828, H / 398) : min(W / 469, H / 608, 1.32)
  const count = stampCount(),
    open = unlocked(),
    dx = wide ? 192 : 0,
    gear = wide ? 92 : 0
  const top = wide ? 136 : 243,
    rows = wide ? 52 : 170
  function entry(id, label, y, active) {
    const q = hit(id, label, -dx * s, y * s, 362 * s, 58 * s)
    hot.get(id).setAttribute('aria-pressed', String(active))
    at(
      -dx,
      y,
      11,
      0,
      0,
      0,
      () => {
        round(0, 0, 0, 362, 58, 2, 4, active ? 0x1b554f : 0x303b41)
        box(-179, 0, 3, 4, 56, 1, active ? seaGlassUI : 0x647479)
        text3(label, -159, 10, 6, 17, white, 0.07, -1)
        fitText(
          id === 'coast' ? '10 RIDES / START ON FOOT' : '12 RIDES / START ON BMX',
          -159,
          -12,
          6,
          11,
          193,
          active ? seaGlassUI : 0xc8d2cf,
          0,
          -1
        )
        const n = id === 'coast' ? order.length : frontier.length
        for (let j = 0; j < n; j++) {
          const k = id === 'coast' ? (order[j] === 9 ? 21 : order[j]) : frontierOrder[j] + 9
          box(48 + j * 10, 0, 5, 6, 18, 1, (journal.stamps >> k) & 1 ? 0xffba55 : 0x152328)
        }
      },
      q
    )
  }
  at(
    0,
    0,
    56,
    0,
    0,
    0,
    () => {
      plate(0, 0, 0, 420 + 2 * dx, wide ? 370 : 574)
      text3('FIELD LOG', -181 - dx, top, 12, 29, white, 0.09, -1)
      text3(count + ' / 22', 179 + dx, top + 6, 12, 17, 0xffbd5b, 0, 1)
      text3('COMPASSES', 179 + dx, top - 16, 12, 11, cream, 0, 1)
      entry('coast', 'COAST RUN', rows, !runState.expedition)
      entry('frontier', 'FRONTIER', rows - 69, runState.expedition)
      text3('JUMP THROUGH TEAL GATES FOR SIDE ROUTES', -dx, rows - 132, 12, 11.3, seaGlassUI)
      text3('JUMP FOR THE COMPASS TO EARN GEAR', -dx, rows - 153, 12, 11.3, white)
      for (let i = 0; i < finishes.length; i++) {
        const [name, c, price] = finishes[i],
          x = dx + (i - 3) * 52
        if (i < open) hit('dye' + i, name + ' jacket', s * x, (gear - 31) * s, 46 * s, 45 * s)
        if (i === journal.coat) round(x, gear - 31, 9, 46, 44, 1, 4, white)
        round(x, gear - 31, 11, 39, 37, 2, 3, i >= open ? fade(c, ink, 0.59) : c)
        if (i >= open) text3(price, x, gear - 31, 14, 11, white)
      }
      text3(finishes[journal.coat][0] + ' JACKET', dx, gear - 74, 11, 12, white)
      shieldButton(gear - 118, s, dx)
      fitText(
        'BEST CHAIN  ' + journal.flow + '     /     RACE WINS  ' + journal.duels,
        dx,
        gear - 166,
        12,
        12,
        360,
        seaGlassUI
      )
    },
    s
  )
  playButton('close', 'DONE', 0, (wide ? -143 : -227) * s, 0.83 * s)
}
export function ridePicker(W, H) {
  const rides = rideList()
  const columns = (uiState.rideColumns = W > 1.645 * H && H < 716 ? (runState.expedition ? 4 : 5) : 2)
  const rows = rides.length / columns,
    span = columns * 98 + 19,
    tall = rows * 29.5 + 109
  const s = min(W / (2 * span + 29), H / (2 * tall + 26), 1.32)
  at(
    0,
    0,
    55,
    0,
    0,
    0,
    () => {
      plate(0, 0, 0, span * 2, tall * 2)
      text3('TRY A RIDE', 24 - span, tall - 42, 10, 26, white, 0.11, -1)
      text3(runState.expedition ? 'FRONTIER' : 'COAST RUN', span - 24, tall - 42, 10, 12, seaGlassUI, 0.03, 1)
      fitText('PRACTICE RUNS DO NOT COUNT TOWARD RECORDS OR UNLOCKS', 0, tall - 76, 10, 11, span * 2 - 40, cream)
      for (let i = 0; i < rides.length; i++) {
        const o = (runState.expedition ? frontier : routes)[rides[i]]
        const x = ((i % columns) - (columns - 1) * 0.5) * 196,
          y = ((rows - 1) * 0.5 - floor(i / columns)) * 59 - 6
        const q = hit('ride' + i, 'Practice ' + o.name, x * s, y * s, 186 * s, 52 * s)
        const selected = i === uiState.rideCursor
        at(
          x,
          y,
          12,
          0,
          0,
          0,
          () => {
            round(0, 0, 0, 186, 52, 2, 4, selected ? 0x1c5851 : 0x2b3c43)
            box(-90, 0, 3, 4, 44, 1, selected ? seaGlassUI : midInk)
            fitText(o.name, -76, 8, 6, 13.5, 143, white, 0.04, -1)
            fitText(o.ride, -76, -11, 6, 10.6, 142, seaGlassUI, 0, -1)
            draw(arrowhead, 75, 0, 5, 0.58, 0.58, 1, selected ? white : 0xa2b5b0)
          },
          min(q, 1.035)
        )
      }
    },
    s
  )
  playButton('dev', 'BACK', 0, (47 - tall) * s, 0.8 * s)
}
// The running display has three independent columns. No animated notice
// can enter the score, the controls or their two meter tracks. Coordinates
// below are in local units until the hit or drawing boundary.
export function runLayout(w, h) {
  const k = min(hudScale(w, h), w / 470, h / 412)
  const gutter = clamp(12 + (w / k - 470) * 0.04, 12, 24)
  const edge = w / (2 * k) - gutter,
    r = clamp(21 / k, 26, 31),
    controls = 4 * r + 10
  const top = h / (2 * k) - min(gutter, 18),
    y = top - max(r, 29)
  const right = edge - controls - 11,
    left = -edge + 163
  const chip = min(252, right - left),
    mid = clamp(0, left + chip / 2, right - chip / 2)
  const strip = y - 61,
    lower = strip - 43
  const bottom = -top + 21
  return { k, edge, r, chip, mid, y, strip, lower, bottom }
}
export function runHud(w, h) {
  const layout = runLayout(w, h)
  const { k, edge, r, chip, mid, y, strip, lower, bottom } = layout
  const t = section(D),
    route = t.wild || routes[t.id],
    l = line
  at(
    (-edge + 76) * k,
    y * k,
    10,
    0,
    0,
    0,
    () => {
      plate(0, 0, 0, 152, 55)
      const total = pointsNow(),
        target = topPoints(runState.expedition)
      const tint = target && !runState.practice && total > target ? seaGlassUI : white
      fitText(total + ' PTS', -63, 9, 10, 18.6, runner.shield ? 111 : 127, tint, 0.08, -1)
      if (runner.shield) draw(bolt, 56, 9, 13, 14, 17, 2, turq)
      fitText(distance() + ' M', -63, -13, 12, 11.8, 64, 0xcfdee3, 0, -1)
      coin(14, -13, 12, 7, 0.26, true)
      fitText(runState.score, 25, -13, 12, 11.8, 44, 0xffca75, 0, -1)
    },
    k
  )
  if (uiState.mode === 'play') {
    disc('audio', (edge - r) * k, y * k, r * k)
    disc('pause', (edge - 3 * r - 10) * k, y * k, r * k)
  }
  const enter = step(0.36, 0.82, elapsed)
  at(
    mid * k,
    (y + (1 - enter) * 129) * k,
    8,
    0,
    0,
    0,
    () => {
      // The speed shares the ride plate. Reserve fixed columns so another
      // digit or a changing kart position never moves the progress bar.
      const stack = chip < 222,
        height = (stack ? 57 : 43) + (runState.practice ? 14 : 0)
      const baseline = (runState.practice ? -2 : 5) + (stack ? 8 : 0),
        half = chip * 0.5
      plate(0, 0, 0, chip, height)
      if (runState.practice) text3('PRACTICE', 0, height * 0.5 - 11, 10, 9.3, seaGlassUI)
      const f = l.forks.get(t.start),
        split = half - 100
      const labelX = stack ? 0 : -49,
        labelW = stack ? chip - 18 : chip - 121
      if (f?.starters) {
        const pass = step(0.38, 0.021, elapsed - f.passedAt)
        const tint = f.place === 1 ? 0xffcb5a : fade(white, seaGlassUI, pass)
        fitText(
          (labelW > 112 ? 'KART  ' : '') + 'P' + f.place + ' / ' + f.starters,
          labelX,
          baseline,
          12,
          13 + 1.5 * pass,
          labelW,
          tint,
          0.08
        )
      } else fitText(route.ride, labelX, baseline, 12, 13, labelW, white, 0.08)
      if (!stack) box(split, baseline, 10, 1.4, 15, 1, midInk)
      const pace = speed * (1 + boostGain * l.thrust)
      const readout = stack ? 6 : half - 46,
        level = baseline - (stack ? 17 : 0)
      const ink = fade(seaGlassUI, 0xffc465, l.thrust)
      fitText(pace.toFixed(1), readout, level, 12, 12.7, 49, ink, 0.05, 1)
      fitText('M/S', readout + 4, level - 0.9, 12, 9.7, 30, 0xcfdee3, 0, -1)
      const span = chip - 26,
        n = span * max(0.025, t.u / t.len)
      const h = 10.5 - height * 0.5
      round(0, h, 10, span, 4, 1, 1.8, midInk)
      round((n - span) * 0.5, h, 13, n, 4, 1, 1.8, runState.expedition ? seaGlassUI : signal)
    },
    k
  )
  if (elapsed < 0.56 || uiState.mode !== 'play') return
  flowMeter(layout)
  boostMeter(layout)
  if (runState.noteTime > 0) {
    const scale = step(0, 0.16, runState.noteTime) * step(1.7, 1.51, runState.noteTime)
    const width = min(2 * (edge - 162), max(122, 25 + textWidth(runState.note) * 13))
    if (scale > 0.001) badge(runState.note, 0, strip, width, 34, white, 13, k, scale)
  }
  if (l.flash > 0 && l.label) {
    const width = min(228, edge - 7, 26 + 12 * textWidth(l.label))
    badge(l.label, -edge + width / 2, lower, width, 30, seaGlassUI, 12, k)
  }
  lineHud(layout, t)
  if (uiState.showFPS) fpsBadge((edge - 50) * k, bottom * k, k)
}
function flowMeter({ k, edge, strip }) {
  const l = line,
    active = l.flow > 0
  at(
    (-edge + 76) * k,
    strip * k,
    15,
    0,
    0,
    0,
    () => {
      round(0, 0, 0, 152, 35, 2, 4, hudInk)
      fitText(active ? 'FLOW 2X' : 'FLOW', -64, 0, 5, 11, 65, active ? seaGlassUI : cream, 0, -1)
      for (let j = 0; j < 3; j++) {
        const x = 17 + 20 * j
        box(x, 0, 3, 17, 8, 1, midInk)
        const fill = active ? clamp(l.flow / 3 - j) : +(j < l.chain)
        if (fill) box(x - 8.5 * (1 - fill), 0, 4, 17 * fill, 8, 1, seaGlassUI)
      }
      if (l.chain && !active) {
        const w = 130 * clamp((l.until - elapsed) / 4.8)
        if (w > 0.01) box(-65 + w / 2, -11, 4, w, 1.6, 1, seaGlassUI)
      }
    },
    k
  )
}
function badge(label, x, y, width, height, color, size, k, scale = 1) {
  at(
    x * k,
    y * k,
    33,
    0,
    0,
    0,
    () => {
      round(0, 0, 0, width, height, 2, 4, hudInk)
      // A narrow phone can have just enough space for two short words.
      // Split long notices before their capital height becomes unreadable.
      const split = height === 34 && textWidth(label) * 11.8 > width - 18 ? label.indexOf(' ') : -1
      if (split > 0) {
        fitText(label.slice(0, split), 0, 7.6, 5, 11.4, width - 13, color, 0.04)
        fitText(label.slice(split + 1), 0, -7, 5, 11.4, width - 13, color, 0.04)
      } else fitText(label, 0, 0.2, 5, size, width - 18, color, 0.04)
    },
    k * scale
  )
}
// Preview the move, then show the input only while there is time to
// perform it. A jump on course for the gate needs no second Up.
function movePrompt(t) {
  const l = line,
    f = l.forks.get(t.start),
    p = runner
  let cue = '',
    tone = seaGlassUI,
    wait = 0,
    width = 184
  function timing(q, title, key, early, late, lead, jumpGate = false) {
    const left = (q.s - D) / speed,
      dir = ['LEFT', 'CENTRE', 'RIGHT'][q.l + 1]
    if (left < late) return ''
    width = 217
    // A gate can enter the countdown two occupied rows ahead.
    // Reveal its lane only once a fresh lane change will clear the
    // previous vehicle's tail, including moving and staggered traffic.
    // The runner and karts enter the next lane faster than other rides.
    const previous = f.rows[f.rows.indexOf(q) - 1],
      reach = D + speed * (t.id === 0 || t.id === 6 ? 0.08 : 0.13)
    const blocked =
      previous &&
      (reach < previous.s ||
        hazardList().some(
          h =>
            !h.hit &&
            h.s >= previous.s &&
            h.s < q.s &&
            (h.l - previous.l) * (h.l - q.l) <= 0 &&
            obstacleS(h, reach) + obstacleDepth(h) > reach
        ))
    if (left > early || blocked) {
      wait = clamp((left - early) / (lead - early))
      tone = cream
      return blocked ? title + ' AHEAD' : dir + ' / ' + title
    }
    // A wave launch checks lane contact at takeoff, unlike a gate
    // that can still be reached by steering during the jump.
    if (title === 'LAUNCH') {
      if (p.airTime) return ''
      if (!launchLane(q)) return dir + ' LANE'
    }
    if (jumpGate && p.airTime) {
      // A second Up starts a trick until the jump queue opens. Ask only
      // if another takeoff after touchdown could clear this marker.
      const canQueue = !p.crouch && !p.buffer && p.airTime >= landingWindow && left >= 0.865 - p.airTime + late
      if (!canQueue) return p.target === q.l ? '' : dir + ' LANE'
    }
    if (!jumpGate && key === 'DOWN' && p.crouch > 0 && p.target === q.l && p.crouch > left + 0.14) return ''
    return dir + ' / ' + key + ' NOW'
  }
  const timeTo = t.end / speedAt(t.finish)
  if (timeTo < 1.6 && (l.pass || timeTo > transferClose)) {
    const now = timeTo < transferOpen
    wait = l.pass ? 0 : clamp((timeTo - transferOpen) / (1.6 - transferOpen))
    cue = l.pass ? 'TRANSFER LOCKED' : transferKey(t.id).toUpperCase() + (now ? ' NOW' : ' AT LAUNCH')
    if (!now && !l.pass) tone = white
  } else if (l.roll) {
    const queued = p.buffer === 'up' ? 'JUMP QUEUED' : p.buffer ? 'DUCK QUEUED' : 'LOCKED'
    cue = l.roll.abort ? 'TUCK' : l.roll.land ? queued : p.airTime < landingWindow ? 'GET READY' : 'DOWN NOW'
    const zone = l.roll.section
    if (zone && !zone.wild && coastLate[zone.id]) {
      cue = trickTitle(l.roll) + ' / ' + cue
      width = 264
    }
    if (p.airTime < landingWindow && !l.roll.abort) {
      tone = white
      wait = clamp(1 - p.airTime / landingWindow)
    }
  } else if (f) {
    const ahead = (f.gate.s - D) / speed,
      brass = (f.mid.s - D) / speed,
      skill = (f.skill.s - D) / speed
    if (!f.choice && ahead < 1.8) cue = timing(f.gate, 'SIDE ROUTE', 'UP', 0.69, 0.11, 1.8, true)
    else if (f.choice === 1 && !f.stamp && brass < 1.66 && brass > 0) {
      cue = timing(f.mid, 'COMPASS', 'UP', 0.62, 0.14, 1.66, true)
      tone = 0xffca62
    } else if (!f.bonus && skill < 1.45 && skill > -0.08) {
      const lift = f.move === 'LAUNCH'
      cue = timing(f.skill, f.move, lift ? 'UP' : 'DOWN', lift ? 0.34 : 0.48, lift ? -0.08 : 0.052, 1.45)
    } else if (!t.start && elapsed > 10 && elapsed < 13 && !l.peak) cue = 'UP TWICE TO TRICK'
  }
  // Teach one safe lane change as the opening coin trail branches.
  if (
    !cue &&
    !t.start &&
    !runState.usedControls &&
    !runState.practice &&
    reel.left === rewindLimit &&
    !best &&
    !topPoints(false) &&
    !topPoints(true)
  ) {
    const row = f?.rows[0],
      ahead = row && (row.s - D) / speed
    if (ahead > 0.24 && ahead < 1.48 && row.l !== p.target) {
      const dir = row.l > p.target ? 'RIGHT' : 'LEFT'
      cue = globalThis.navigator?.maxTouchPoints > 0 ? 'SWIPE ' + dir : dir + ' ARROW'
      tone = white
    }
  }
  return { cue, tone, wait, width }
}
function lineHud({ k, edge, lower, bottom }, t) {
  const l = line,
    f = l.forks.get(t.start)

  // Race progress and move rewards remain visible even during an input
  // window. A launch or landing takes priority over the tutorial hint.
  if (f?.trial === 1) {
    const lead = l.trialScore >= f.goal
    const progress = lead ? 'AHEAD OF KITE' : 'KITE   ' + floor(l.trialScore) + ' / ' + f.goal
    badge(progress, edge - 76, lower, 152, 30, lead ? 0xffca62 : seaGlassUI, 11.5, k)
  } else if (f?.started && f.idx < f.event.length) {
    badge('GATES   ' + f.won + ' / ' + f.event.length, edge - 76, lower, 152, 30, 0xffb16d, 11.5, k)
  }
  const { cue, tone, wait, width } = movePrompt(t)
  if (cue) {
    // Put the next command below the riding line at a stable size.
    // Reserve the FPS badge's real footprint, even on narrow phones.
    const space = (2 * edge - (uiState.showFPS ? 110 : 0)) * k
    const scale = min(space / width, max(k, min(0.986, H / 407)))
    const x = min(0, space - edge * k - (width * scale) / 2)
    at(
      x,
      bottom * k + 20 * (scale - k),
      33,
      0,
      0,
      0,
      () => {
        round(0, 0, 0, width, 39, 2, 4, hudInk)
        fitText(cue, 0, 0.8, 5, 14, width - 18, tone, 0.04)
        if (wait > 0)
          for (const a of signs) box(a * (width - 8) * wait * 0.25, -15, 5, (width - 8) * wait * 0.5, 2, 1, seaGlassUI)
      },
      scale
    )
  }
}
