'use strict'
import { PI, TAU, abs, at, box, cos, cyl, draw, gem, half, rod, sin, step } from './render.js'
import { cream, signs } from './route.js'
import { mixPoint } from './motion.js'
import { bolt } from './rider.js'
import { alloy } from './crossings.js'
import { arrowhead, hudInk } from './interface.js'
// Coins on an optional line are silver, so the gold ones always mark the main route.
export function coin(x, y, z, r, angle, ui = false, silver = false) {
  const [rim, face, groove, dish, mark] = silver
    ? [0x6f7f8e, 0xdfe9f2, 0x7d8d9c, 0xb4c3d1, 0xffffff]
    : [0xb07a27, 0xf4ce6f, 0xb88839, 0xdba947, 0xfde1a0]
  at(
    x,
    y,
    z,
    0,
    angle,
    0,
    () => {
      at(0, 0, 0, half, 0, 0, () => {
        cyl(0, 0, 0, 2, 0.194, rim, 1, 32, 6.82)
        cyl(0, 0, 0, 1.87, 0.228, face, 1, 32, 6.82)
        cyl(0, 0, 0, 1.649, 0.246, groove, 1, 32, 6.82)
        cyl(0, 0, 0, 1.53, 0.26, dish, 1, 32, 6.82)
      })
      for (let a of signs) {
        const milled = step(26, 13, abs(M[11]))
        if (!ui && milled)
          for (let j = 0; j < 20; j++) {
            const q = (j * TAU) / 20
            draw(
              gem,
              0.912 * cos(q),
              0.912 * sin(q),
              a * 0.125,
              0.058 * milled,
              0.058 * milled,
              0.027 * milled,
              silver ? 0xffffff : 0xffdf9b,
              6.82
            )
          }
        for (let j = -1; j <= 1; j++)
          at(j * 0.273, j * 0.013, a * 0.151, 0, 0, -0.369, () =>
            box(0, 0, 0, 0.146, j === 0 ? 1.07 : 0.72, 0.059, mark, 6.82)
          )
      }
    },
    r
  )
}
// Run each segment very slightly through its joint to close the mitre.
function pickupHoop(color, width) {
  // At long range a single segment is narrower than a pixel. Thicken
  // the stroke inside the gold anchor radius to keep the hoop connected.
  width *= 1 + 0.67 * step(25, 83, -M[11])
  const point = i => [sin((i * PI) / 8), cos((i * PI) / 8), 0]
  for (let j = 0; j < 16; j++) {
    const a = point(j),
      b = point(j + 1)
    rod(mixPoint(a, b, -0.034), mixPoint(b, a, -0.034), width, j % 4 === 0 ? cream : color, 1, 8, -0.45)
    if (j % 4 === 0) draw(gem, ...a, 0.253, 0.258, 0.246, 0xffbd0a, 6.82)
    if (j % 4 === 2) rod(point(j - 0.19), point(j + 0.19), 0.159, alloy, 1, 10, 6.51)
  }
}
export function auraRing(x, y, z, r, rot = 0, ui = false) {
  at(
    x,
    y,
    z,
    0,
    0.1 * sin(time),
    rot,
    () => {
      pickupHoop(0x03f7ca, ui ? 0.172 : 0.117)
      draw(bolt, 0, 0, 0, 0.76, 0.77, 0.19, 0x00ffbc, -0.45)
    },
    r
  )
}
// Only the outer hoop turns. The pair of forward marks stays legible
// from either side and echoes the smaller mark on the Boost meter.
export function boostPickup(x, y, z, r, rot = 0, ui = false) {
  const fire = 0xff6415
  at(
    x,
    y,
    z,
    0,
    0.17 * sin(rot),
    0,
    () => {
      at(0, 0, 0, 0, 0, -rot, () => pickupHoop(fire, ui ? 0.184 : 0.132))
      const slide = 0.035 * sin(rot * 5)
      for (const a of signs) {
        const dx = a * 0.29 + slide
        draw(arrowhead, dx, 0, 0, 0.041, 0.05, 0.196, 0xb2601b, 6.82)
        for (const b of signs)
          draw(arrowhead, dx + 0.002, 0, b * 0.105, 0.035, 0.044, 0.048, a > 0 ? cream : fire, -0.45)
      }
    },
    r
  )
}
export function boostMark(x, y, z, r, ready = false) {
  for (const a of signs)
    draw(arrowhead, x + a * 0.385 * r, y, z, 0.048 * r, 0.054 * r, 0.13 * r, ready ? hudInk : 0xffb442)
}
