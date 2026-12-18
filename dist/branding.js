'use strict'
import { H, at, box, draw, max, mesh, min, mix, prism, quad, step } from './render.js'
import { runState, signs } from './route.js'
import { girder } from './crossings.js'
import { menuTools, text3, white } from './interface.js'
import { seaGlassUI } from './ledger.js'
// Hand-cut capitals. Coordinates run down from the cap line. The second
// contour of D runs counterclockwise around its opening.
const wildshiftMark = (() => {
  const shapes = {
    W: [
      [
        [0, 0],
        [19, 0],
        [22, 35],
        [35, 0],
        [51, 0],
        [56, 35],
        [67, 0],
        [86, 0],
        [63, 60],
        [44, 60],
        [39, 29],
        [27, 60],
        [7, 60]
      ]
    ],
    I: [
      [
        [0, 0],
        [18, 0],
        [18, 60],
        [0, 60]
      ]
    ],
    L: [
      [
        [0, 0],
        [18, 0],
        [18, 44],
        [48, 44],
        [43, 60],
        [0, 60]
      ]
    ],
    D: [
      [
        [0, 0],
        [41, 0],
        [55, 14],
        [55, 46],
        [41, 60],
        [0, 60]
      ],
      [
        [18, 15],
        [18, 45],
        [32, 45],
        [37, 40],
        [37, 20],
        [32, 15]
      ]
    ],
    S: [
      [
        [12, 0],
        [55, 0],
        [50, 15],
        [20, 15],
        [18, 17],
        [18, 22],
        [20, 24],
        [44, 24],
        [54, 34],
        [54, 48],
        [42, 60],
        [0, 60],
        [5, 45],
        [34, 45],
        [36, 43],
        [36, 38],
        [34, 36],
        [10, 36],
        [0, 26],
        [0, 12]
      ]
    ],
    H: [
      [
        [0, 0],
        [18, 0],
        [18, 22],
        [37, 22],
        [37, 0],
        [55, 0],
        [55, 60],
        [37, 60],
        [37, 38],
        [18, 38],
        [18, 60],
        [0, 60]
      ]
    ],
    F: [
      [
        [0, 0],
        [46, 0],
        [46, 15],
        [18, 15],
        [18, 24],
        [43, 24],
        [39, 39],
        [18, 39],
        [18, 60],
        [0, 60]
      ]
    ],
    T: [
      [
        [0, 0],
        [56, 0],
        [51, 16],
        [34, 16],
        [34, 60],
        [16, 60],
        [16, 16],
        [0, 16]
      ]
    ]
  }
  const groups = [[], []]
  let cursor = 0
  for (const [index, ch] of [...'WILDSHIFT'].entries()) {
    const paths = shapes[ch],
      out = groups[index < 4 ? 0 : 1]
    // The recessed heel and narrow bevel catch different parts of the light.
    const vertex = ([x, y], z) => [cursor + x + (30 - y) * 0.213 + 0.24 * min(0, z), 30 - y + 0.52 * min(0, z), z]
    const front = [],
      back = []
    for (const path of paths) {
      const next = i => path[(i + 1) % path.length]
      const normals = path.map(([x, y], i) => {
        const [u, v] = next(i),
          r = Math.hypot(u - x, v - y)
        return [(y - v) / r, (u - x) / r]
      })
      const face = path.map(([x, y], i) => {
        const [a, b] = normals[(i + path.length - 1) % path.length],
          [c, d] = normals[i]
        const size = 0.92 / (1 + a * c + b * d)
        return [x + size * (a + c), y + size * (b + d)]
      })
      for (let i = 0; i < path.length; i++) {
        const a = path[i],
          b = next(i),
          u = face[i],
          v = face[(i + 1) % path.length]
        quad(out, vertex(u, 1), vertex(v, 1), vertex(b, 0), vertex(a, 0))
        quad(out, vertex(a, 0), vertex(b, 0), vertex(b, -8), vertex(a, -8))
        front.push([u, v])
        back.push([a, b])
      }
    }
    // Fill between successive contour heights, including the counter of D.
    function cap(lines, z) {
      const levels = [...new Set(lines.map(([p]) => p[1]))].sort((a, b) => a - b)
      for (let j = 1; j < levels.length; j++) {
        const top = levels[j - 1],
          bottom = levels[j],
          y = (top + bottom) / 2
        const cuts = lines.filter(([a, b]) => a[1] > y !== b[1] > y)
        const x = ([a, b], h) => mix(a[0], b[0], (h - a[1]) / (b[1] - a[1]))
        cuts.sort((a, b) => x(a, y) - x(b, y))
        const point = (cut, h) => vertex([x(cut, h), h], z)
        for (let k = 0; k < cuts.length; k += 2) {
          const l = cuts[k],
            r = cuts[k + 1]
          const a = point(l, top),
            b = point(l, bottom),
            c = point(r, bottom),
            d = point(r, top)
          if (z > 0) quad(out, a, b, c, d, [0, 0, 1])
          else quad(out, d, c, b, a, [0, 0, -1])
        }
      }
    }
    cap(front, 1)
    cap(back, -8)
    cursor += max(...paths[0].map(p => p[0])) + (ch === 'L' ? 4 : 5)
  }
  const halfWidth = (cursor - 5) / 2
  for (const data of groups) for (let j = 0; j < data.length; j += 6) data[j] -= halfWidth
  const backing = prism([
    [-halfWidth - 2, 39],
    [-halfWidth - 8, -16],
    [-halfWidth - 4, -40],
    [halfWidth - 20, -40],
    [halfWidth + 18, 39]
  ])
  return { wild: mesh(groups[0]), shift: mesh(groups[1]), backing }
})()
export function wordmark() {
  draw(wildshiftMark.wild, 0, 0, 0, 1, 1, 1, 0xfffbee, -4)
  draw(wildshiftMark.shift, 0, 0, 0, 1, 1, 1, runState.expedition ? 0x50efce : 0xff7027, -4)
}
// Fit the 500 by 122 mark between the corner buttons, or below both
// on a narrow display. Leave the rider's face clear in either layout.
export function titleLayout(w, h, margin, k) {
  const inset = margin + menuTools(w, margin, k) * k + 12,
    below = margin + 52 * k + 9
  const across = min((w - 2 * inset) / 500, w / 918, h / 500, 2.5)
  // The camera backs up in portrait, leaving more space above the head.
  const room = h * (0.314 + 0.083 * step(1.16, 0.72, w / h))
  const stacked = min(w / 552, (room - below) / 122, 2.5)
  if (stacked > 0 && (w / h < 1.16 || stacked > across * 1.25)) {
    const top = max(below, min(h * 0.198 - 46 * stacked, room - 122 * stacked))
    return { y: h * 0.5 - top - 46 * stacked, scale: stacked }
  }
  return { y: h * 0.37, scale: max(0, across) }
}
export function masthead({ y, scale }, slide) {
  if (!scale || slide >= 1) return
  // Travel behind the corner controls as the camera pulls back.
  at(
    0,
    y + slide * (H / 2 - y + 96 * scale),
    -82,
    -0.042,
    0,
    0.032,
    () => {
      draw(wildshiftMark.backing, 0, -2, -13, 1, 1, 4, 0x0b1b25)
      wordmark()
      at(-5, -54, -10, 0, 0, 0, () => {
        for (let j = 0; j < 12; j += 4) M[j + 1] += 0.16 * M[j]
        box(0, 0, 0, 365, 30, 4, 0x0b1b25)
        text3('ONE RUN. EVERY RIDE.', 0, 0, 4, 15, white, 0, 0, 0, 0.112)
        // Sleeper ties for the railway, alternating tread blocks for the BMX.
        for (const a of signs)
          for (let i = 0; i < 3; i++) {
            const x = a * (146 + 12 * i),
              c = runState.expedition ? seaGlassUI : 0xff7836
            if (runState.expedition) for (const b of signs) girder([x - 2, 8 * b, 4], [x + 2, 0, 4], 3, 4, c, 0)
            else box(x, 0, 4, 6, 16, 2, c)
          }
      })
    },
    scale * (1 - 0.21 * slide)
  )
}
