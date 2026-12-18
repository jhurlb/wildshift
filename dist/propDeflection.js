'use strict'
import { at, cam, exp, max, min, step } from './render.js'
import { boreLevel } from './surf.js'
import { passingFruit } from './scatter.js'
import { drawPieces, impactLocal, propMotion } from './deflection.js'
// A cast keeps a group of original instance transforms together, until
// the assembly leaves the chase camera or its last moving part settles.
export function rigidDeflection(q, t) {
  const k = q.kind
  const initial = occlusion,
    pass = layer
  function cast(n, { advance = 0, x = 0, y = 0, rx = 0, ry = 0, rz = 0, px = 0, py = 0, pz = 0, fade = 0 } = {}) {
    const parts = q.parts[n],
      back = D - q.nose - advance
    if (!parts || fade >= 1 || back > cam.z + 2) return
    if (q.spend && (k === 'cart' || k === 'stall') && (n === 8 || n === 18)) {
      passingFruit(q, n, parts, t)
      return
    }
    if (q.h.id === 9) y += boreLevel(q.x + x, back) - boreLevel(q.x, q.d - q.nose)
    const old = occlusion
    occlusion = fade
    impactLocal(q, advance, () => {
      at(px + x, py + y, pz, rx, ry, rz, () => at(-px, -py, -pz, 0, 0, 0, () => drawPieces(parts)))
    })
    occlusion = old
  }
  layer = 2
  propMotion.get(k)(q, t, cast)
  layer = pass
  occlusion = initial
}
// Low debris shares the rider's forward momentum, then sheds it.
// Measure headroom in metres so Boost never carries a piece into
// the next row. Sideways room depends on the adjacent obstacle.
export function projectiles(q, t, cast, offset = q.kind === 'pallet' ? 1.479 : 0.762, margin = 0) {
  const h = q.h
  const travel = D - q.d,
    snap = 1 - exp(-12.6 * t)
  // Start the shove further forward on a late side contact so the
  // trailing edge clears the runner's knee or the bike's front wheel.
  const shove = max(0, q.d - q.nose + offset) * step(0, 0.086, t)
  const flight = (v, drop = 0.48) => {
    const age = max(0, t - drop)
    return travel + shove + t * (v - 19 * t) - (travel * age * age) / ((age + 0.021) * max(0.01, t))
  }
  const fade = (advance, start = 0.46) =>
    max(
      step(start, start + 0.136, t),
      step(6.31, 3.013, (q.clearance ?? Infinity) - advance),
      step(0.104, 0.184, t) * step(-2.937, -1.776, D - q.nose - advance + margin * step(0.2, 0.34, t))
    )
  const hop = (u, d) => (u <= 0 || u >= d ? 0 : (4 * u * (d - u)) / (d * d))
  // Keep long beams and boxes between the adjacent vehicles until
  // they have cleared the row. End their arcs before the next row.
  const blocked = b => (b < 0 ? q.leftBusy : q.rightBusy)
  const span = (b, d) => b * (blocked(b) ? min(d, 0.363) : b === h.l ? min(d, 0.456) : d)
  function toss(n, v, pose, end = 0.478) {
    const advance = flight(v, end)
    cast(n, { advance, fade: fade(advance, end), ...pose })
  }
  return { snap, flight, fade, hop, blocked, span, toss }
}
export function snowmanDeflection(q, t, cast) {
  const a = q.side,
    travel = D - q.d
  // The middle ball takes the blow. Its twig arms cartwheel uphill
  // while the head looks back and the loose hat catches the wind.
  const f = 1 - exp(-6.49 * t),
    fling = t * (13.46 - 15.4 * t)
  const clear = advance => step(5.828, 2.669, (q.clearance ?? Infinity) - advance)
  const drop = max(step(0.362, 0.649, t), clear(travel + fling))
  cast(0, { x: -a * 0.27 * f, y: -0.456 * f, rx: -0.28 * f, fade: step(0.03, 0.182, t) })
  cast(1, {
    advance: travel + fling,
    py: 1.438,
    x: -a * (2.537 * f + 1.51 * t),
    y: t * (6.22 - 13.82 * t),
    rx: -3.15 * t,
    ry: a * 1.218 * t,
    rz: a * 6.27 * t,
    fade: max(drop, step(0.414, 0.562, t))
  })
  cast(2, {
    advance: travel + fling + 0.824 * f,
    py: 2.29,
    x: a * (2.749 * f + 1.744 * t),
    y: t * (4.32 - 10.74 * t),
    rx: -0.364 * f + 0.22 * t,
    ry: -a * 0.276 * f,
    rz: -a * (2.26 * t + 0.62 * f),
    fade: max(drop, clear(travel + fling + 0.824 * f))
  })
  cast(3, {
    advance: travel + fling * 1.34,
    py: 2.622,
    x: -a * (0.657 * f + 7.941 * t * t),
    y: t * (9.579 - 13.77 * t) + 0.491 * step(0, 0.087, t) * step(0.351, 0.137, t),
    rx: 3.1 * t,
    ry: -a * 2.13 * t,
    rz: a * 10.45 * t,
    fade: max(step(0.395, 0.681, t), clear(travel + fling * 1.34))
  })
}
