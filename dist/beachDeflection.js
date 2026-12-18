'use strict'
import { PI, TAU, abs, cam, clamp, cos, draw, exp, floor, half, max, sin, step } from './render.js'
import { pebble } from './models.js'
import { acceleration, signs } from './route.js'
import { impactLocal } from './deflection.js'
// The numbered groups are the original models in local space. Keep
// pivots on a wheel, hinge or stem so attachments never float away.
export function beachCargo(q, t, cast) {
  if (t > 0.837) return
  const { kind, side: a, h } = q,
    travel = D - q.d
  const arc = (u, span) => (u > 0 && u < span ? (4 * u * (span - u)) / (span * span) : 0)
  const snap = 1 - exp(-11 * t),
    catchUp = max(0, q.d - q.nose + 0.26) * snap
  const out = (b, free, edge) => b * (b === h.l ? edge : free)
  // A banked Boost can fire between the first and second bounce.
  // Retain the impulse at contact while the rider accelerates past.
  const coast = travel - max(0, travel - t * (speed - 0.5 * acceleration * t)) * step(0.462, 0.603, t)
  const floorFade = step(cam.z - 3.91, cam.z - 1.84, D - q.nose)
  // First carry the impulse, then let air drag pull each part back past
  // the shoulder. The second ball bounce gets a longer flight.
  function toss(n, v, end, pose, clear = false) {
    const age = max(0, t - end),
      drag = (coast * age * age) / ((age + 0.025) * max(0.01, t))
    const advance = coast + catchUp + t * (v - 20 * t) - drag
    const limit = clear && t > 0.24 ? -2.27 : cam.z - 3.91
    const fade = max(
      step(end - 0.029, end + 0.129, t),
      step(limit, limit + (clear ? 0.92 : 2.07), D - q.nose - advance)
    )
    if (fade < 1) cast(n, { advance, fade, ...pose })
  }
  if (kind === 'stall' || kind === 'cart') {
    const stall = kind === 'stall',
      barrow = h.chapter === 11
    const hub = barrow ? 0.136 : 0.125,
      radius = barrow ? 0.1415 : 0.125
    const x = out(a, 2.876, 0.463) * snap,
      y = 0.192 * arc(t, 0.247) + 0.059 * arc(t - 0.247, 0.136)
    const roll = { x, y },
      tail = h.l ? 0.448 : 0.514
    toss(0, 15.5, tail, roll, h.l)
    for (const b of signs)
      toss(b < 0 ? 35 : 36, 15.5, tail, { x, y, px: b * (barrow ? 0.741 : 0.787), py: hub, rz: -x / radius }, h.l)
    if (stall) {
      // The back rack folds down like a tailgate, throwing the striped
      // canopy over the cart. Its ridge and battens flip as one piece.
      toss(2, 15.5, tail, { x, y, py: 1.046, pz: -0.178, rx: -1.514 * step(0.035, 0.293, t) }, h.l)
      const lift = arc(t, 0.776)
      toss(1, 22.288, 0.536, {
        x: x * 0.918,
        y: 2.645 * lift + 0.168 * arc(t, 0.226),
        py: 2.506,
        pz: -0.027,
        rx: -TAU * step(0.074, 0.627, t),
        ry: a * 0.336 * lift,
        rz: -a * 0.21 * lift
      })
      // Each bottle spins around its own middle with the cap still on.
      for (let j = 0; j < 14; j++) {
        const col = (j % 7) - 3,
          row = floor(j / 7),
          b = Math.sign(col) || (row ? 1 : -1)
        const wobble = cos(17.19 * j + h.s),
          py = 1.63 + 0.42 * row
        const spread = out(b, 1.414 + 0.364 * abs(col), 0.093 + 0.181 * abs(col)),
          turn = max(0, t - 0.068)
        toss(21 + j, 13.47 + 0.378 * wobble + 0.58 * row, 0.452 + 0.043 * row, {
          px: 0.224 * col,
          py,
          pz: -0.211,
          x: spread * step(0, 0.209, t),
          y: (1.572 + 0.346 * wobble + 0.612 * row) * arc(t, 0.613),
          rx: (8.9 + wobble * 5) * turn,
          rz: b * (9.8 + 6.15 * row) * turn
        })
      }
    }
    if (!barrow)
      for (const b of signs) {
        const py = stall ? 1.193 : 0.491,
          u = arc(t, 0.467)
        toss(
          b < 0 ? 3 : 4,
          32.784,
          0.535,
          {
            px: 0.485 * b,
            py,
            pz: -0.044,
            x: out(b, 2.639, 0.56) * snap,
            y: (0.158 - py) * clamp(t / 0.467) + 1.157 * u + 0.258 * arc(t - 0.467, 0.241),
            rx: -0.542 * u,
            ry: -b * 2.24 * step(0, 0.461, t),
            rz: -b * 0.473 * u
          },
          b === h.l
        )
      }
    // Two fruit rows on the pier, nine stemmed pairs in the night market.
    for (let j = 0; j < (barrow ? 18 : 16); j++) {
      const n = 5 + j,
        i = floor(j / 2),
        front = j % 2
      const px = barrow ? (i - 4) * 0.204 : (i < 4 ? -0.485 : 0.485) + ((i % 4) - 1.5) * 0.214
      const b = Math.sign(px) || (front ? 1 : -1),
        seed = h.s + 13.739 * j
      const scatter = sin(seed),
        hop = 0.418 + 0.089 * front + 0.047 * cos(5.73 * seed)
      const py = barrow ? 0.488 : stall ? 1.345 : 0.643
      const lift = 2.535 + 0.364 * scatter + 0.318 * front
      const lead = (barrow ? 18.285 : 25.967) + 2.114 * (1 - front) + 0.856 * (i % 2) + 0.193 * cos(seed)
      const flip = max(0, t - 0.173)
      toss(
        n,
        lead,
        0.52,
        {
          px,
          py,
          pz: barrow ? (front ? 0.159 : -0.159) : front ? 0.094 : -0.202,
          x: out(b, 1.127 + 1.372 * abs(px) + 0.633 * front, 0.099 + 0.684 * abs(px)) * snap,
          y: ((barrow ? 0.224 : 0.154) - py) * clamp(t / hop) + lift * arc(t, hop) + 0.514 * arc(t - hop, 0.237),
          rx: 17.37 * flip,
          rz: b * (12.52 + 6.144 * scatter) * flip
        },
        h.l === b
      )
    }
    return
  }
  if (kind === 'castle') {
    // Fold the turrets into the moat, leaving the low sand mound behind.
    const sink = step(0, 0.129, t)
    if (floorFade < 1) {
      cast(0, { fade: floorFade })
      for (const b of signs) {
        cast(b < 0 ? 1 : 2, { fade: floorFade, y: -0.263 * sink, pz: 0.339 * b, rx: -0.96 * b * sink })
        cast(b < 0 ? 3 : 4, { fade: floorFade, y: -0.249 * sink, px: 0.547 * b, rz: 0.924 * b * sink })
        for (const c of signs)
          cast((c < 0 ? 5 : 7) + (b > 0), {
            fade: floorFade,
            px: 0.541 * b,
            pz: 0.326 * c,
            x: -b * 0.134 * sink,
            y: -0.362 * sink,
            rx: -c * 0.714 * sink,
            rz: b * 0.414 * sink
          })
      }
      cast(9, { fade: floorFade, y: -0.566 * sink, rz: a * 0.237 * sink })
    }
    toss(10, 21.82, 0.584, { py: 0.586, x: out(a, 1.945, 0.991) * snap, y: 4.117 * arc(t, 0.734), rz: -a * 12.836 * t })
    toss(13, 17.43, 0.49, {
      px: -0.901,
      py: 0.302,
      pz: 0.326,
      x: out(-1, 1.233, 0.339) * snap,
      y: 3.101 * arc(t, 0.614),
      rx: 14.335 * t,
      rz: 9.64 * t
    })
    // Small jets of wet sand follow each tumbling pail.
    const station = coast + catchUp + t * (17.88 - 20 * t)
    const spray = step(cam.z - 2.696, cam.z - 4.387, D - q.nose - station)
    if (spray)
      impactLocal(q, station, () => {
        for (let j = 0; j < 25; j++) {
          const f = sin(2.626 * j + h.s),
            u = (t - 0.009 * (j % 7)) / (0.36 + 0.16 * f)
          if (u <= 0 || u >= 1) continue
          const b = j % 2 ? 1 : -1,
            r = spray * (0.126 + 0.064 * cos(17.37 * j)) * sin(PI * u)
          const dx = out(b, 2.62 + 0.74 * f, 1.089)
          draw(
            pebble,
            dx * (0.244 + 0.75 * u),
            (0.73 + 0.592 * f) * arc(u, 1),
            1.835 * cos(4.242 * j) * u,
            r,
            r * (1.092 + 0.551 * f),
            r,
            j % 3 ? 0xe0ae79 : 0xf3cb95,
            7.12
          )
        }
      })
  }
  if (kind === 'castle' || kind === 'board')
    for (const b of signs) {
      const fort = kind === 'castle'
      if (!fort && b > 0) continue
      const hop = b > 0 ? 0.552 : 0.44
      toss(fort ? (b < 0 ? 11 : 12) : 3, 20.77, 0.515, {
        px: fort ? (b < 0 ? -0.919 : 0.924) : -0.833,
        py: 0.182,
        pz: fort ? (b < 0 ? -0.078 : 0.336) : 0.514,
        x: out(b, 2.211, 0.371) * snap,
        y: (b > 0 ? 2.512 : 1.761) * arc(t, hop) + 0.398 * arc(t - hop, 0.265),
        rx: TAU * step(0.028, hop, t),
        rz: b * 0.667 * arc(t, hop)
      })
    }
  if (kind === 'castle') return
  const tubes = kind === 'tubes',
    box = kind === 'cooler',
    b = tubes ? -1 : 1
  if ((box || tubes) && floorFade < 1) cast(0, { fade: floorFade })
  // The ball answers the two dry pops in the soundtrack. A third, low
  // skip rolls out of frame with enough room beside the quad.
  const px = tubes ? -0.56 : box ? 0.612 : 0.537,
    py = tubes ? 0.214 : box ? 0.342 : 0.274,
    pz = tubes ? -0.46 : box ? -0.069 : 0.484
  const side = out(b, 2.381, 0.667) * snap + out(b, 0.898, 0.17) * t
  toss(2, 15.51, 0.707, {
    px,
    py,
    pz,
    x: side,
    y: 3.179 * arc(t, 0.415) + 1.219 * arc(t - 0.415, 0.3) + 0.577 * arc(t - 0.715, 0.224) - (tubes ? 0.036 * snap : 0),
    rx: -8.82 * t,
    rz: -b * 11.41 * t
  })
  if (tubes) {
    // The top ring is the first to spring loose. Each valve turns with
    // its ring, and the two flippers scissor out of the mat separately.
    for (let j = 0; j < 3; j++) {
      const u = max(0, t - 0.039 * (2 - j)),
        turn = step(0.013, 0.261, u)
      toss(
        4 + j,
        20.88 - 2.988 * j,
        0.534,
        {
          px: 0.462 + 0.029 * sin(j * 2),
          py: 0.144 + 0.211 * j,
          pz: -0.041,
          x: out(1, 2.763 - 0.364 * j, 0.572) * (1 - exp(-10 * u)),
          y: (1.096 + 1.104 * j) * arc(u, 0.721),
          rx: -half * turn,
          ry: 0.327 * sin(8.84 * u + j) * turn,
          rz: -8.832 * u
        },
        h.l > 0
      )
    }
    for (const d of signs)
      toss(
        d < 0 ? 1 : 3,
        17.821 - 3.032 * d,
        0.522,
        {
          px: -0.558 + 0.198 * d,
          py: 0.089,
          pz: 0.122,
          x: out(d, 1.938, 0.564) * step(0.032, 0.224, t),
          y: (1.86 + 0.596 * d) * arc(t, 0.613),
          rx: 14.961 * t,
          rz: d * 6.783 * t
        },
        h.l === d || d > 0
      )
  } else if (box) {
    // The lid takes the handle with it. The box bounces upright.
    const kick = arc(t, 0.553)
    toss(
      1,
      17.33,
      0.557,
      {
        px: -0.292,
        py: 0.296,
        pz: 0.054,
        x: out(-1, 2.346, 0.687) * snap,
        y: 1.353 * kick + 0.251 * arc(t - 0.553, 0.19),
        rx: TAU * step(0.039, 0.547, t),
        rz: 0.677 * kick
      },
      h.l < 0
    )
    toss(
      3,
      21.53,
      0.556,
      {
        px: -0.292,
        py: 0.581,
        pz: 0.054,
        x: out(-1, 2.583, 0.623) * snap,
        y: 4.13 * arc(t, 0.746),
        rx: -14.719 * t,
        rz: 7.381 * t
      },
      h.l < 0
    )
  } else {
    const spin = step(0.008, 0.615, t),
      lift = arc(t, 0.699)
    toss(
      1,
      18.52,
      0.526,
      {
        py: 0.094,
        pz: -0.224,
        x: out(-1, 2.935, 0.411) * snap,
        y: 4.191 * lift * (1.697 - 0.697 * lift),
        rx: TAU * spin,
        ry: -0.724 * spin,
        rz: PI * spin
      },
      h.l < 0
    )
  }
}
