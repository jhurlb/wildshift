'use strict'
import { PI, at, box, cos, draw, max, rod, sin, step } from './render.js'
import { softPuff } from './models.js'
import { lanes, signs } from './route.js'
import { projectiles } from './propDeflection.js'
import { impactLocal } from './deflection.js'
// The two axle frames keep rolling on the rails. Behind the start
// gate the same impulse reaches a parked pallet or a rack of pipes.
export function freightDeflection(q, t, cast) {
  const { kind: k, side: a } = q
  if (t >= 0.693) return
  const { snap, flight, fade, hop, blocked, span, toss } = projectiles(q, t, cast)
  if (k === 'pallet') {
    const pull = step(0.018, 0.219, t),
      tuck = step(0.047, 0.344, t)
    toss(0, 11.23, { y: 0.067 * hop(t, 0.157), ry: 0.34 * a * snap }, 0.181)
    // Both crates lift intact. The lower one skids as the upper one
    // somersaults forward. Labels and corner rails follow their box.
    toss(
      1,
      22.164,
      {
        py: 0.756,
        x: span(-a, 1.978) * step(0.085, 0.413, t),
        y: 0.446 * hop(t, 0.239) - 0.212 * step(0.077, 0.239, t) + 0.129 * hop(t - 0.239, 0.141),
        rx: -0.105 * hop(t, 0.239),
        ry: a * 1.689 * step(0.053, 0.463, t)
      },
      0.438
    )
    toss(
      2,
      27.69,
      {
        py: 1.742,
        x: span(a, 1.701) * tuck,
        y: 2.709 * hop(t, 0.613),
        rx: -6.381 * step(0.098, 0.648, t),
        rz: -0.827 * a * tuck,
        ry: 1.92 * a * tuck
      },
      0.53
    )
    for (const b of signs) {
      const n = b < 0 ? 3 : 6,
        x = span(b, 2.336) * pull
      for (const c of signs) {
        const twist = step(0.007, 0.297, t)
        toss(
          n + (c > 0),
          c > 0 ? 13.44 : 36.23,
          {
            px: b * 0.623,
            py: 1.216,
            pz: c * 0.893,
            x,
            y: (c > 0 ? 0.682 : 1.352) * hop(t, 0.502),
            rx: c * 1.463 * twist,
            rz: b * 4.81 * tuck
          },
          0.421
        )
      }
      toss(
        n + 2,
        35.712 + b * 1.283,
        {
          px: b * 0.623,
          py: 2.261,
          x: x * 1.152,
          y: 4.338 * hop(t, 0.621),
          rx: -b * 8.639 * step(0.044, 0.611, t),
          ry: b * tuck,
          fade: step(0.356, 0.501, t)
        },
        0.53
      )
    }
    return
  }
  if (k === 'pipes') {
    cast(0, { fade: step(0, 0.091, t), y: -0.117 * snap })
    for (const b of signs)
      toss(
        b < 0 ? 3 : 4,
        6.1,
        {
          px: b * 0.676,
          py: 0.366,
          y: 1.061 * hop(t, 0.377),
          x: span(b, 1.344) * snap,
          rx: 2.37 * t,
          rz: b * 17.31 * t
        },
        0.374
      )
    toss(
      1,
      15.39,
      {
        py: 0.289,
        y: 0.462 * hop(t, 0.179) + 0.207 * hop(t - 0.179, 0.164) - 0.134 * step(0.074, 0.179, t),
        rx: -47.13 * t,
        ry: a * 1.248 * step(0.054, 0.464, t),
        x: span(a, 1.715) * step(0.061, 0.442, t)
      },
      0.437
    )
    toss(
      2,
      20.44,
      {
        py: 0.55,
        y: 2.315 * hop(t, 0.578),
        rx: -32.82 * t,
        ry: -a * 1.167 * step(0.033, 0.49, t),
        rz: a * PI * step(0.088, 0.45, t),
        x: span(-a, 2.052) * step(0.053, 0.412, t)
      },
      0.484
    )
    return
  }
  const rail = flight(12.57, 0.306),
    rock = hop(t, 0.184)
  const base = { advance: rail, fade: fade(rail, 0.267) }
  cast(0, base)
  cast(6, {
    ...base,
    advance: rail - 0.122 * step(0, 0.067, t),
    py: 0.493,
    pz: 0.414,
    rx: 1.186 * step(0, 0.149, t) - 0.462 * step(0.151, 0.325, t)
  })
  for (const b of signs)
    cast(b < 0 ? 4 : 5, {
      ...base,
      px: 1.073 * b,
      py: 0.602,
      y: 0.039 * step(0, 0.197, t) + 0.071 * rock,
      rz: -b * 0.625 * step(0.01, 0.197, t),
      rx: -0.203 * rock
    })
  if (k === 'feeder') {
    // A loose cover breaks the connection at the two copper terminals.
    const advance = flight(19.16),
      mask = fade(advance)
    const x = span(a, 1.898) * step(0.056, 0.457, t),
      y = 1.416 * hop(t, 0.546)
    const rx = -3.2 * step(0.167, 0.561, t),
      rz = -a * 1.353 * step(0.109, 0.438, t)
    cast(1, { advance, fade: mask, x, y, py: 0.757, rx, rz })
    toss(
      2,
      15.932,
      {
        px: 0,
        py: 0.779,
        pz: 0.256,
        x: span(-a, 1.502) * step(0.039, 0.29, t),
        y: 0.631 * hop(t, 0.411),
        rx: 11.83 * t,
        rz: a * 1.216 * t
      },
      0.414
    )
    toss(3, 20.412, { py: 0.952, pz: -0.09, y: 2.934 * hop(t, 0.657), rx: 19.681 * t, rz: 1.22 * t })
    const charge = step(0.024, 0.055, t) * step(0.22, 0.126, t)
    if (charge)
      impactLocal(q, advance, () =>
        at(x, 0.757 + y, 0, rx, 0, rz, () => {
          const p = 0.684 * charge,
            prior = occlusion
          occlusion = 1 - 0.791 * charge
          draw(softPuff, 0, 0.107, 0.51, 0.982, 0.523, 0.471, 0x91f5ff, 8.31)
          occlusion = prior
          for (const b of signs) {
            box(0.425 * b, 0.031, 0.269, 0.077, 0.11, 0.052, 0xe38d2e, 6.52)
            const start = [b * 0.425, 0.031, 0.291]
            let from = start
            for (let j = 1; j <= 9; j++) {
              const u = j / 9,
                g = sin(u * PI)
              const to = [
                b * 0.425 * (1 - u),
                0.031 + g * (0.11 + 0.052 * sin(92 * t + 13.2 * j + b)) * p + u * 0.171 * p,
                0.291 + g * p * (0.49 + 0.144 * cos(94 * t + 8.566 * j + b)) + 0.221 * u * p
              ]
              occlusion = 0.47
              rod(from, to, 0.047 * charge, 0x55dfff, 1, 5, 8.046)
              occlusion = prior
              rod(from, to, 0.019 * charge, 0xffffff, 1, 5, 8.044)
              from = to
            }
          }
        })
      )
    return
  }
  if (k === 'sleepers') {
    const slide = step(0.062, 0.428, t)
    toss(
      1,
      20.438,
      {
        py: 0.67,
        x: span(-a, 1.688) * slide,
        y: 0.838 * hop(t, 0.244) + 0.477 * hop(t - 0.244, 0.211) - 0.248 * slide,
        rx: -13.47 * t,
        ry: a * 1.427 * slide
      },
      0.456
    )
    toss(
      2,
      26.321,
      {
        py: 0.836,
        x: span(a, 2.006) * slide,
        y: 2.229 * hop(t, 0.572),
        rx: 8.19 * t,
        rz: -a * PI * step(0.06, 0.436, t)
      },
      0.501
    )
    for (const b of signs)
      toss(b < 0 ? 7 : 8, 7.012 + 0.338 * b, {
        px: b * 0.676,
        py: 0.772,
        x: span(b, 1.948) * snap,
        y: 2.714 * hop(t, 0.609),
        rx: -15.128 * max(0, t - 0.052),
        rz: b * 8.116 * max(0, t - 0.071)
      })
    return
  }
  // The middle spool pays out a cable above the other two. Its free
  // end lags behind the rim and winds up again as the drum bounces.
  for (const b of lanes) {
    const advance = flight(b ? 16 + b : 20.88),
      mask = fade(advance, 0.467)
    if (mask === 1) continue
    const x = b ? span(b, 1.453) * snap : a * 0.361 * snap
    const y =
      (b ? 1.16 + 0.197 * b : 2.637) * hop(t, b ? 0.327 : 0.552) +
      (b ? 0.573 * hop(t - 0.327, 0.203) - 0.282 * step(0.096, 0.327, t) : 0)
    const spin = (b || -a) * (t * 18.89 - 6.216 * t * t)
    cast(2 + b, { advance, px: 0.683 * b, py: 0.787, pz: -0.031, x, y, rz: spin, fade: mask })
    const feed = step(0.014, 0.169, t) * step(0.531, 0.356, t)
    if (!feed) continue
    impactLocal(q, advance, () => {
      const old = occlusion
      occlusion = mask
      const px = x + b * 0.683,
        py = 0.629 + y
      let last = [px, py, 0.046]
      for (let j = 1; j <= 13; j++) {
        const u = j / 13,
          v = u * feed,
          whip = sin(7.653 * u + 2.77 * b - 21.43 * t)
        const next = [
          px + v * ((b || -a) * (b && blocked(b) ? 0.109 : 0.641) + 0.179 * whip),
          max(0.327, py - v * (0.756 + y * 0.482 + 0.264 * whip)),
          0.046 + v * (2.001 - 0.409 * b)
        ]
        rod(last, next, 0.034, j > 11 ? 0xfa914b : 0x302c2d, 1, 6, 6.26)
        last = next
      }
      occlusion = old
    })
  }
}
