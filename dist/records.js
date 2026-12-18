'use strict'
import { uiState } from './failsafe.js'
import { at, box, max, min, round } from './render.js'
import { cream, runState, signs } from './route.js'
import { fitText, hit, hot, hudInk, plate, playButton, text3, white } from './interface.js'
import { saveValue, savedValue } from './lines.js'
import { dev, seaGlassUI } from './ledger.js'
import { distance } from './game.js'
// Coins, distance and skill have separate values. Skill
// awards add points to the run without feeding back into Boost or Kite.
const coinPoints = 5
const pointValue = (metres, coins, style) => metres + coinPoints * coins + style
export const pointsNow = () => pointValue(distance(), runState.score, line.style)
const rowPoints = r => pointValue(r.metres, r.coins, r.style)
const runKey = tour => (tour ? 'runs.frontier' : 'runs.coast')
function rankRuns(rows) {
  return rows.sort((a, b) => rowPoints(b) - rowPoints(a) || b.metres - a.metres || b.peak - a.peak).slice(0, 10)
}
function readRuns(tour) {
  try {
    const rows = JSON.parse(savedValue(runKey(tour)))
    if (Array.isArray(rows))
      return rankRuns(
        rows.filter(
          r =>
            r &&
            [r.metres, r.coins, r.style, r.peak].every(n => Number.isSafeInteger(n) && n >= 0 && n <= 1e10) &&
            rowPoints(r)
        )
      )
  } catch {}
  return []
}
const bestRuns = [readRuns(false), readRuns(true)]
const runsFor = tour => bestRuns[Number(tour)]
export const topPoints = tour => (runsFor(tour).length ? rowPoints(runsFor(tour)[0]) : 0)
let viewTour = false,
  boardOrigin = 'home'
function storeRuns(tour, rows) {
  bestRuns[Number(tour)] = rows
  saveValue(runKey(tour), JSON.stringify(rows))
}
export function finishScore() {
  if (runState.practice || runResult) return
  const row = { metres: distance(), coins: runState.score, style: line.style, peak: line.peak }
  if (!rowPoints(row)) return
  const previous = runsFor(runState.expedition),
    rows = rankRuns([...previous, row])
  runResult = { previous, row, rank: rows.indexOf(row) + 1, tour: runState.expedition }
  // Store immediately if the tab closes on the fall. A save restores the
  // whole previous board, including a displaced tenth place.
  if (runResult.rank) storeRuns(runState.expedition, rows)
  postScore(runState.expedition, row)
}
function postScore(tour, row) {
  const og = globalThis.OpenGame?.og
  if (!og) return
  try {
    og.leaderboard(tour ? 'frontier' : 'coast')
      .submit(Math.round(rowPoints(row)), { combo: row.peak })
      .catch?.(() => {})
  } catch {}
}
export function reopenScore() {
  if (runResult?.rank) storeRuns(runResult.tour, runResult.previous)
  runResult = null
}
const chainStepPoints = 25,
  chainStepCap = 5,
  perfectBonus = 100,
  challengeBonus = 150
export function stylePoints(name, n) {
  const move = chainStepPoints * min(n, chainStepCap)
  if (name.startsWith('PERFECT ')) return move + perfectBonus
  if (name === 'KITE BEATEN' || name === 'BRASS COMPASS' || name === 'CLEAN ESCAPE') return move + challengeBonus
  return move
}
export function scoreControl(id) {
  if (id === 'scores' && (uiState.mode === 'home' || uiState.mode === 'over') && !runState.practice) {
    boardOrigin = uiState.mode
    viewTour = runState.expedition
    uiState.mode = 'scores'
    dev.prefix = ''
    return true
  }
  if (uiState.mode !== 'scores') return false
  if (id === 'scoreBack') uiState.mode = boardOrigin
  if (id === 'coastScores' || id === 'frontierScores') viewTour = id === 'frontierScores'
  return true
}
export function scorePage(w, h) {
  const rows = runsFor(viewTour),
    narrow = w / h < 1.46
  // Split the ten ranks into two columns on a short landscape phone.
  const columns = narrow ? 1 : 2,
    half = narrow ? 216 : 426,
    tall = narrow ? 302 : 207
  const s = min(w / (2 * half + 24), h / (2 * tall + 24), 1.4)
  const accent = viewTour ? seaGlassUI : 0xff9c58,
    muted = 0xa8b9c0
  at(
    0,
    0,
    60,
    0,
    0,
    0,
    () => {
      plate(0, 0, 0, 2 * half, 2 * tall)
      fitText('BEST RUNS', -half + 25, tall - 36, 12, 29, 228, white, 0.103, -1)
      fitText('ON THIS DEVICE', half - 25, tall - 36, 12, 11.6, 123, muted, 0, 1)
      for (const a of signs) {
        const wild = a > 0,
          id = wild ? 'frontierScores' : 'coastScores',
          name = wild ? 'FRONTIER' : 'COAST RUN'
        const x = a * 96,
          y = tall - 84
        const q = hit(id, name + ' scores', x * s, y * s, 181 * s, 48 * s)
        hot.get(id).setAttribute('aria-pressed', String(wild === viewTour))
        at(
          x,
          y,
          9,
          0,
          0,
          0,
          () => {
            round(0, 0, 0, 181, 48, 3, 5, viewTour === wild ? accent : 0x303e46)
            text3(name, 0, 0, 5, 14.3, viewTour === wild ? hudInk : white, 0.04)
          },
          min(q, 1.034)
        )
      }
      const gap = narrow ? 33.5 : 29
      if (!rows.length) {
        text3('NO RUNS YET', 0, 18, 13, 22, accent, 0.07)
        fitText(
          'FINISH A ' + (viewTour ? 'FRONTIER' : 'COAST') + ' RUN TO SET THE FIRST SCORE',
          0,
          -18,
          12,
          11,
          372,
          white
        )
      } else
        for (let col = 0; col < columns; col++)
          at(col ? 208 : columns === 1 ? 0 : -208, tall - 132, 11, 0, 0, 0, () => {
            for (const [x, t] of [
              [-154, 'RANK'],
              [-27, 'POINTS'],
              [64, 'DIST'],
              [122, 'COINS'],
              [181, 'CHAIN']
            ])
              text3(t, x, 0, 3, 10.6, muted, 0, 1)
            for (let j = 0; j < 10 / columns; j++) {
              const i = j + 5 * col,
                row = rows[i],
                y = -(j + 1) * gap
              const current = boardOrigin === 'over' && row && row === runResult?.row
              const tint = current ? seaGlassUI : i === 0 ? 0xffca75 : white
              if (current || j % 2 === 0) round(0, y, 0, 381, gap - 2, 2, 3, current ? 0x22534e : 0x233037)
              if (row && (current || i < 3))
                box(-187, y, 3, 4, gap - 5, 2, current ? tint : [0xffca75, 0xb6c5d3, 0xbc8061][i])
              text3(i + 1, -155, y, 4, 12.4, row ? tint : muted, 0.05, 1)
              if (!row) {
                text3('-', -27, y, 4, 13, muted, 0, 1)
                continue
              }
              fitText(rowPoints(row), -27, y, 4, 15.2, 112, tint, 0.035, 1)
              fitText(row.metres + ' M', 64, y, 4, 11.3, 82, white, 0, 1)
              fitText(row.coins, 122, y, 4, 11.5, 50, 0xffca75, 0, 1)
              fitText(row.peak, 181, y, 4, 11.5, 38, seaGlassUI, 0, 1)
            }
          })
      fitText(
        `1 PT PER METRE  /  ${coinPoints} PER COIN  /  LINK MOVES FOR BONUSES`,
        0,
        -tall + 99,
        11,
        12,
        half * 2 - 40,
        cream
      )
      fitText(
        `${chainStepPoints} PTS X CHAIN UP TO ${chainStepCap}  /  PERFECT +${perfectBonus}  /  CHALLENGE +${challengeBonus}`,
        0,
        -tall + 79,
        11,
        11.7,
        half * 2 - 40,
        muted
      )
    },
    s
  )
  playButton('scoreBack', boardOrigin === 'over' ? 'RESULTS' : 'BACK', 0, (39 - tall) * s, 0.83 * s)
}
export function resultDetails() {
  const rank = runResult?.rank,
    reference = runResult?.previous[0]
  let caption = 'FIRST RUN'
  if (runState.practice) caption = 'PRACTICE'
  else if (rank === 1) caption = reference ? 'NEW TOP SCORE    +' + (pointsNow() - rowPoints(reference)) : 'FIRST PLACE'
  else if (rank)
    caption = 'RANK ' + rank + ' / 10    /    ' + (1 + rowPoints(reference) - pointsNow()) + ' TO BEAT BEST'
  else if (runResult?.previous[9])
    caption = 1 + rowPoints(runResult.previous[9]) - pointsNow() + ' PTS TO REACH THE TOP 10'
  fitText(pointsNow() + ' PTS', 0, 86, 15, 42, 342, 0xffca57, 0.097)
  fitText(caption, 0, 50, 12, 13.5, 344, seaGlassUI, 0.035)
  for (const [x, value, label, tint] of [
    [-119, distance() + ' M', runState.record ? 'NEW BEST' : 'DISTANCE', runState.record ? seaGlassUI : white],
    [0, runState.score + ` X ${coinPoints}`, 'COINS', 0xffca75],
    [119, line.style, 'SKILL PTS', seaGlassUI]
  ]) {
    fitText(value, x, 12, 15, 15, 111, tint, 0.034)
    text3(label, x, -10, 12, 9.4, label === 'NEW BEST' ? seaGlassUI : 0xaec3c9)
  }
  // The three coloured segments show where this score came from.
  const unit = 338 / max(1, pointsNow())
  let start = -169
  for (const [part, c] of [
    [distance(), white],
    [runState.score * coinPoints, 0xffca75],
    [line.style, seaGlassUI]
  ]) {
    const len = unit * part
    if (len > 0.05) box(start + len / 2, 31, 12, len, 3, 1, c)
    start += len
  }
  fitText(
    'BEST CHAIN ' + line.peak + '    /    PERFECT ' + line.perfect + '    /    WINS ' + line.wins,
    0,
    -38,
    12,
    11.6,
    353,
    cream
  )
  fitText(runState.failureTip, 0, -66, 13, 11, 356, 0xc5dadb)
}
