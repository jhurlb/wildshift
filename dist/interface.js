'use strict'
import { uiState } from './failsafe.js'
import { glyphs } from './meshfont.js'
import {
  H,
  PI,
  W,
  abs,
  at,
  beam,
  box,
  clamp,
  cos,
  cyl,
  displayFPS,
  draw,
  flush,
  half,
  max,
  mesh,
  min,
  prism,
  quad,
  rod,
  round,
  sin,
  step,
  tri
} from './render.js'
import { cream, flag, runState, signs, turq } from './route.js'
import { auraRing, boostPickup, coin } from './pickups.js'
import { masthead, titleLayout, wordmark } from './branding.js'
import { developerPanel, journalPage, ridePicker, runHud, seaGlassUI } from './ledger.js'
import { resultDetails, scorePage, topPoints } from './records.js'
import { shieldButton, shieldPanel } from './shields.js'
import { canRewind, rewindButton, rewindHud } from './rewind.js'
import { best, choose, distance, muted } from './game.js'
// All visible interface components use an orthographic 3D pass.
// Empty semantic buttons supply accessible focus, pointer and touch targets.
export const ui = document.getElementById('ui'),
  icons = {},
  hudInk = 0x172025,
  midInk = 0x3c494c,
  white = 0xf6f4ed
export const hot = new Map()
export function hit(id, label, x, y, w, h) {
  uiState.seen.add(id)
  let b = hot.get(id)
  if (!b) {
    b = document.createElement('button')
    ui.appendChild(b)
    hot.set(id, b)
    b.onclick = e => {
      e.stopPropagation()
      uiState.down = ''
      uiState.hover = ''
      choose(id)
      b.blur?.()
    }
    b.onpointerenter = e => {
      if (e.pointerType === 'mouse') uiState.hover = id
    }
    b.onpointerleave = () => {
      uiState.hover = uiState.down = ''
    }
    b.onpointerdown = () => {
      uiState.down = id
    }
    b.onpointerup = b.onpointercancel = () => {
      uiState.down = ''
    }
  }
  b.setAttribute('aria-label', label)
  Object.assign(b.style, {
    width: w + 'px',
    height: h + 'px',
    left: W / 2 + x - w / 2 + 'px',
    top: H / 2 - y - h / 2 + 'px'
  })
  return uiState.down === id ? 0.944 : uiState.hover === id ? 1.055 : 1
}
function glyph(c) {
  if (!icons[c]) {
    let [w, pts, inds, paths] = glyphs[c],
      o = [],
      A = pts.map(([x, y]) => [x / 714, y / 714 - 0.5, 0.5]),
      B = A.map(([x, y]) => [x, y, -0.5])
    for (let i = 0; i < inds.length; i += 3) {
      let a = inds[i],
        b = inds[i + 1],
        d = inds[i + 2]
      tri(o, A[a], A[b], A[d], [0, 0, 1])
      tri(o, B[d], B[b], B[a], [0, 0, -1])
    }
    for (let path of paths)
      for (let j = 0; j < path.length; j++) {
        let a = path[j],
          b = path[(j + 1) % path.length]
        quad(o, A[a], B[a], B[b], A[b])
      }
    icons[c] = mesh(o)
  }
  return icons[c]
}
// Size labels by their actual mesh advances. Character counts understate a
// wide M, a 2 or the space needed by a sheared final glyph.
export function textWidth(str, tracking = 0.032) {
  let w = 0
  for (const ch of String(str)) w += glyphs[ch][0] / 714 + tracking
  return w
}
export function fitText(str, x, y, z, h, width, color = white, italic = 0, align = 0) {
  return text3(str, x, y, z, min(h, width / (textWidth(str) + abs(italic) + 0.08)), color, italic, align)
}
export function text3(str, x, y, z, h, col = white, italic = 0, align = 0, tint = 0, tracking = 0.032) {
  str = String(str)
  const w = textWidth(str, tracking) * h
  x -= align === 0 ? w / 2 : align === 1 ? w : 0
  let old = M
  if (italic) {
    M = old.slice()
    for (let i = 0; i < 12; i += 4) M[i + 1] += italic * old[i]
    x -= italic * y
  }
  for (let s of str) {
    if (s !== ' ') draw(glyph(s), x, y, z, h, h, max(0.14, h * 0.07), col, tint)
    x += (glyphs[s][0] / 714 + tracking) * h
  }
  M = old
  return w
}
export const signal = 0xe6602b
export function plate(x, y, z, w, h, r = 4) {
  r = min(5, r)
  round(x, y - 1, z, w, h, 3, r, 0x101618)
  round(x, y, z + 3, w, h, 2, r, 0x657071)
  round(x, y, z + 5, w - 2, h - 2, 1, r - 1, hudInk, 0.09)
}
export function disc(id, x, y, r) {
  let q = hit(
    id,
    id === 'audio' ? (muted ? 'Unmute' : 'Mute') : id === 'pause' ? 'Pause' : id === 'close' ? 'Back' : 'How to play',
    x,
    y,
    2 * r,
    2 * r
  )
  at(
    x,
    y,
    10,
    0,
    0,
    0,
    () => {
      plate(0, 0, 0, 52, 52, 17)
      if (id === 'help') text3('?', 0, 0, 8, 25)
      else if (id === 'audio') {
        box(-10, 0, 9, 9, 12, 2, white)
        at(-5, 0, 9, 0, 0, half, () => draw(flag, 0, 0, 0, 28, 15, 2, white))
        if (!muted)
          for (let k = 0; k < 2; k++)
            for (let j = 0; j < 7; j++) {
              let p = i => [cos(i * 0.258 - 0.903) * (8 + k * 6.2) + 0.5, sin(i * 0.258 - 0.903) * (8 + k * 6.2), 10]
              rod(p(j), p(j + 1), 3, white)
            }
        else for (let a of signs) beam([6, a * 5, 10], [16, -a * 5, 10], 3.1, white)
      } else if (id === 'pause') for (let a of signs) round(a * 5.6, 0, 8, 7.1, 21, 2, 2.2, white)
      else for (let a of signs) at(0, 0, 10, 0, 0, a * 0.785, () => round(0, 0, 0, 26, 5.5, 2, 2, white))
    },
    (q * r) / 26
  )
}
const ticket = prism([
  [-115, -0.5],
  [102, -0.5],
  [115, 0.5],
  [-102, 0.5]
])
export const arrowhead = prism(
  [
    [-8, 11],
    [-1, 11],
    [9, 0],
    [-1, -11],
    [-8, -11],
    [2, 0]
  ],
  [
    [0, 1, 5],
    [1, 2, 5],
    [2, 3, 5],
    [3, 4, 5]
  ]
)
export function playButton(id, title, x, y, s) {
  const q = uiState.mode === 'play' ? 1 : hit(id, title, x, y, 230 * s, 62 * s)
  const label = runState.expedition ? hudInk : white,
    play = id === 'play'
  at(
    x,
    y,
    125,
    0,
    0,
    0,
    () => {
      draw(ticket, 0, -3, 0, 1, 62, 4, 0x101a21)
      draw(ticket, 0, 0, 4, 1, 62, 3, runState.expedition ? seaGlassUI : signal, 0.12)
      box(6, 30, 6, 215, 1.4, 1, runState.expedition ? 0xc9ffed : 0xffae77)
      fitText(title, play ? -9 : -13, 0, 8, play ? 25 : 19, play ? 148 : 158, label, 0.16)
      draw(arrowhead, play ? 69 : 83, 0, 8, 1, 1, 2, label)
      if (play) draw(arrowhead, 82, 0, 8, 1, 1, 2, label)
    },
    s * q
  )
}
export function hudScale(w, h) {
  return clamp(min(w / 855, h / 645), w > h ? clamp(h / 489, 0.54, 0.76) : 0.76, 1.32)
}
function homeLayout(w, h, margin, k, title) {
  const stacked = w / h < 1.02 || w < 424
  const size = min((w - 2 * margin) / 529, h / 429, 1.64),
    card = stacked ? min((w - 2 * margin) / 506, h / 465, 1.55) : min(w / 825, h / 533, 1.66)
  const playY = -h / 2 + margin + 35 * size
  const y = stacked
    ? playY + 42 * size + 47 * card
    : clamp(-h * 0.054, playY + 42 * size + 48 * card, h * 0.5 - margin - 52 * k - 54 * card)
  const x = stacked ? 130 * card : min(w * 0.324, w / 2 - margin - 123 * card)
  const scale = stacked
    ? min((w - 2 * margin) / 418, h / 727, 1.14, w / h >= 0.716 ? w / 688 : 1.14)
    : min((w - 2 * margin - 242 * size) / 440, h / 527, 1.37)
  const tips = {
    x: stacked && w / h < 0.716 ? 106 * scale : w / 2 - margin - 101 * scale,
    y: stacked ? title.y - title.scale * 76 - 43 * scale : playY,
    scale
  }
  return { card, size, x, y, playY, stacked, tips }
}
function homeTours(layout, slide) {
  const { x, y, card, size, playY, stacked } = layout
  const drop = stacked ? slide * (H / 2 + y + 69 * card) : 0
  if (slide >= 1) return
  for (const a of signs) {
    const wild = a > 0,
      id = wild ? 'frontier' : 'coast',
      title = wild ? 'FRONTIER' : 'COAST RUN'
    const selected = runState.expedition === wild,
      accent = wild ? seaGlassUI : 0xff8647
    const xx = a * (x + (stacked ? 0 : slide * (W / 2 - x + 165 * card)))
    const yy = y - drop
    const zoom = uiState.mode === 'home' ? hit(id, title, xx, yy, 244 * card, 90 * card) : 1
    if (uiState.mode === 'home') hot.get(id).setAttribute('aria-pressed', String(selected))
    at(
      xx,
      yy,
      18,
      0,
      0,
      0,
      () => {
        round(0, -2, 0, 244, 88, 3, 5, 0x0e1820)
        round(0, 0, 3, 244, 88, 3, 5, selected ? accent : 0x7b898c)
        round(0, 0, 6, selected ? 239 : 242, selected ? 83 : 86, 2, 4, selected ? 0x14232b : 0x202c35)
        const note = selected ? accent : 0xbbcacc
        for (let j = 0; j < (wild ? 12 : 10); j++) box(-97 + 7 * j, 28, 10, 5, 5, 1, note)
        fitText(wild ? '12 RIDES' : '10 RIDES', -9, 28, 10, 11.8, 112, note, 0, -1)
        fitText(title, -101, 2, 12, 22, 181, white, 0.105, -1)
        fitText(wild ? 'START ON BMX' : 'START ON FOOT', -101, -23, 11, 12.6, 197, note, 0.02, -1)
        at(96, 2, 11, half, 0, 0, () => {
          cyl(0, 0, 0, 26, 2, selected ? accent : 0x98adb3, 1, 22)
          cyl(0, 1, 0, 22, 2, hudInk, 1, 22)
          if (selected) cyl(0, 2, 0, 14, 2, accent, 1, 18)
        })
      },
      card * min(zoom, 1.029)
    )
  }
  playButton('play', 'PLAY', 0, playY - (stacked ? drop : slide * (30 + 83 * size)), size)
}
export function menuTools(w, margin, k) {
  return min(249, (w - 2 * margin) / k - 128)
}
function titleTools(x, y, k, width) {
  const accent = runState.expedition ? seaGlassUI : 0xff9658
  const total = topPoints(runState.expedition),
    a = (width - 9) * 0.453,
    b = width - 9 - a
  function tool(id, tag, dx, w, heading, value, color) {
    const mid = x + dx * k,
      q = hit(id, tag, mid, y, w * k, 52 * k)
    at(
      mid,
      y,
      6,
      0,
      0,
      0,
      () => {
        plate(0, 0, 0, w, 52)
        fitText(heading, 0, 9, 10, 12.1, w - 16, white, 0.06)
        fitText(value, 0, -10, 10, 10.5, w - 16, color)
      },
      min(q, 1.031) * k
    )
  }
  tool('log', 'Gear and field log', a / 2, a, 'GEAR + LOG', 'BEST ' + best + ' M', accent)
  tool('scores', 'Best runs', width - b / 2, b, 'BEST RUNS', total ? total + ' PTS' : 'TOP 10', 0xffca75)
}
function startTips(layout, slide) {
  const { x, y, scale } = layout
  if (slide >= 1 || scale <= 0) return
  for (const side of signs) {
    const flow = side < 0
    at(
      side * (x + slide * (W * 0.5 - x + 104 * scale)),
      y,
      27,
      0,
      0,
      0,
      () => {
        round(0, 0, 0, 201, 76, 2, 4, 0x122029)
        const accent = flow ? 0xffc36c : seaGlassUI
        if (flow) {
          for (let j = 0; j < 3; j++) box(-81 + j * 7, 20, 3, 4, 11, 1, accent)
        } else {
          at(-74, 20, 3, 0, 0, PI, () => draw(flag, 0, 0, 0, 14, 12, 1, accent))
        }
        text3(flow ? 'FLOW' : 'KITE', -57, 20, 3, 14, accent, 0.1, -1)
        fitText(flow ? 'CHAIN 3 MOVES' : 'BEAT THE TEAL GHOST', -84, -3, 3, 12, 173, white, 0, -1)
        fitText(flow ? '2X COINS FOR 7S' : 'WITH COINS + TRICKS', -84, -21, 3, 12, 173, white, 0, -1)
      },
      scale
    )
  }
}
// Symmetric margins keep the action centred, including in landscape when
// the camera cutout may be at either edge. Read CSS only after a resize.
window.addEventListener('resize', () => (uiState.measureInsets = true))
export function hud(dt) {
  if (uiState.measureInsets && window.getComputedStyle) {
    const css = getComputedStyle(ui)
    uiState.insetX = max(parseFloat(css.paddingLeft) || 0, parseFloat(css.paddingRight) || 0)
    uiState.insetY = max(parseFloat(css.paddingTop) || 0, parseFloat(css.paddingBottom) || 0)
    uiState.measureInsets = false
  }
  drawHud(W - 2 * min(W * 0.16, uiState.insetX), H - 2 * min(H * 0.16, uiState.insetY))
  flush(true)
}
export function fpsBadge(x, y, k) {
  at(
    x,
    y,
    245,
    0,
    0,
    0,
    () => {
      round(0, 0, 0, 100, 30, 3, 4, hudInk)
      fitText(displayFPS + ' FPS', 0, 0, 5, 13, 88, displayFPS >= 59 ? turq : cream, 0.04)
    },
    k
  )
}
// Use the same 3D pickups as the course. Split the controls and the
// pickup guide on a wide display so short screens can keep large type.
function helpPanel(w, h) {
  const wide = w / h > 1.29,
    dx = wide ? 179 : 0
  const width = wide ? 736 : 376,
    height = wide ? 376 : 566
  const k = min(w / (width + 24), h / (height + 24), 1.4)
  at(
    0,
    0,
    60,
    0,
    0,
    0,
    () => {
      plate(0, 0, 0, width, height)
      text3('HOW TO PLAY', 0, height / 2 - 36, 12, 29, white, 0.124)
      if (wide) box(0, 4, 9, 1.4, 202, 1, midInk)
      const keys = height / 2 - 78,
        items = wide ? keys : -19
      text3('SWIPE OR USE ARROW KEYS', -dx, keys, 12, 12, seaGlassUI)
      const actions = [
        ['LEFT / RIGHT', 'SWITCH LANES'],
        ['UP', 'JUMP / CLIMB'],
        ['DOWN', 'DUCK / DIVE'],
        ['UP TWICE OR X', 'TRICK'],
        ['DOWN ON CUE', 'PERFECT LANDING']
      ]
      for (const [i, [key, label]] of actions.entries()) {
        const y = keys - 36 * (i + 1)
        round(-dx - 88, y, 10, 145, 29, 2, 5, midInk)
        fitText(key, -dx - 88, y, 13, 12, 130)
        fitText(label, -dx, y, 12, 12.4, 166, white, 0, -1)
      }
      text3('PICKUPS', dx, items, 12, 12, seaGlassUI)
      const pickups = [
        ['COIN', '5 PTS + BOOST CHARGE', 0xffcf68],
        ['AURA', 'ABSORBS ONE HIT', seaGlassUI],
        ['BOOST', 'BANKS A FULL BOOST', 0xff9953]
      ]
      for (const [i, [name, info, col]] of pickups.entries()) {
        const x = dx - 146,
          y = items - 36 * (i + 1)
        if (i === 0) coin(x, y, 16, 12, 0.26, true)
        if (i === 1) auraRing(x, y, 16, 13.6, 0, true)
        if (i === 2) boostPickup(x, y, 16, 13.6, 0, true)
        fitText(name, dx - 122, y, 13, 12.7, 66, col, 0.05, -1)
        fitText(info, dx - 45, y, 13, 11.9, 209, white, 0, -1)
      }
      fitText('SHIFT OR TAP FULL METER / 3S BOOST', dx, items - 144, 12, 11.3, 328, 0xffca75)
      fitText('R OR TAP REWIND AFTER A HIT / 2 PER RUN', dx, items - (wide ? 180 : 167), 12, 11.3, 328, seaGlassUI)
    },
    k
  )
  playButton('close', 'GOT IT', 0, (44 - height / 2) * k, 0.88 * k)
}
function drawHud(W, H) {
  uiState.seen.clear()
  let k = (uiState.uiScale = hudScale(W, H)),
    margin = max(9, 24 * k),
    r = 26 * k
  let x = -W * 0.5 + margin,
    y = H * 0.5 - margin - r
  function topButtons(first) {
    disc('audio', -x - r, y, r)
    disc(first, -x - r - 64 * k, y, r)
  }
  // Only dismiss the title once. Retry and early rewind go straight back to play.
  const menu = uiState.mode === 'home',
    enter = uiState.titleVisible && uiState.mode === 'play' && elapsed < 0.56
  uiState.titleVisible = menu || enter
  let fpsY = -H * 0.5 + margin + 15 * k
  if (menu || enter) {
    const start = menu ? 0 : elapsed
    const title = titleLayout(W, H, margin, k)
    const layout = homeLayout(W, H, margin, k, title)
    // Collapse a stacked title into the distance clear of the HUD.
    if (enter && layout.stacked) {
      title.scale *= step(0.32, 0.012, start)
      masthead(title, 0)
    } else masthead(title, step(0, 0.5, start))
    startTips(layout.tips, step(0, 0.329, start))
    homeTours(layout, step(0, 0.4, start))
    fpsY = layout.playY + 41 * layout.tips.scale + 21 * k
  }
  if (menu) {
    titleTools(x, y, k, menuTools(W, margin, k))
    topButtons('help')
  } else if (uiState.mode === 'play' || uiState.mode === 'fall' || uiState.mode === 'rewind') {
    runHud(W, H)
    if (uiState.mode !== 'play') rewindHud(W, H)
  } else if (uiState.mode === 'scores') scorePage(W, H)
  else if (uiState.mode === 'log') journalPage(W, H)
  else if (uiState.mode === 'rides') ridePicker(W, H)
  else if (uiState.mode === 'dev') developerPanel(W, H)
  else if (uiState.mode === 'shields') shieldPanel(W, H)
  else if (uiState.mode === 'help') helpPanel(W, H)
  else {
    const dead = uiState.mode === 'over',
      s = min(W / 434, H / 480, 1.33)
    at(
      0,
      0,
      60,
      0,
      0,
      0,
      () => {
        plate(0, 0, 0, 386, 416, 33)
        at(0, 181, 15, 0, 0, 0, wordmark, 0.245)
        text3(dead ? 'RUN OVER' : 'PAUSED', 0, 141, 10, 30, white, 0.124)
        if (dead) resultDetails()
        else {
          fitText(distance() + ' M', 0, 70, 15, 47, 340, 0xffd234, 0.1)
          text3('LEFT / RIGHT   SWITCH LANES', 0, 16, 13, 12)
          text3('UP TWICE TO TRICK / DOWN TO DUCK', 0, -4, 14, 10.5)
          text3('SHIFT OR TAP FULL METER TO BOOST', 0, -22, 14, 9.6, 0xffca75)
          shieldButton(-55, s)
        }
      },
      s
    )
    if (dead && canRewind()) {
      rewindButton(-91 * s, -118 * s, 0.96 * s)
      playButton('retry', 'TRY AGAIN', 92 * s, -118 * s, 0.739 * s)
    } else playButton(dead ? 'retry' : 'resume', dead ? 'TRY AGAIN' : 'RESUME', 0, -117 * s, 0.88 * s)
    const x = runState.practice || dead ? 88 * s : 0
    const q = hit('home', 'Main menu', x, -176 * s, 156 * s, 41 * s)
    text3('MAIN MENU', x, -176 * s, 125, s * q * 13, 0xd1d9d8)
    if (runState.practice) {
      const v = hit('rides', 'Change practice ride', -x, -176 * s, 167 * s, 41 * s)
      text3('TRY A RIDE', -x, -176 * s, 125, s * v * 13, seaGlassUI)
    } else if (dead) {
      const v = hit('scores', 'Best runs', -x, -176 * s, 164 * s, 41 * s)
      text3('BEST RUNS', -x, -176 * s, 125, s * v * 13, seaGlassUI)
    }
  }
  for (let [id, b] of hot)
    if (!uiState.seen.has(id)) {
      b.remove()
      hot.delete(id)
    }
  if (menu && uiState.showFPS && W / H > 1.29 && fpsY < min(-H * 0.225, y - 68 * k)) fpsBadge(x + 50 * k, fpsY, k)
}
