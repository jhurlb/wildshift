'use strict'
import { PI, TAU, at, cam, clamp, cyl, exp, max, rod, sin, step } from './render.js'
import { acceleration, signs } from './route.js'
import { waveY } from './dynamics.js'
import { boreLevel } from './surf.js'
import { landingSpray } from './livingDeflection.js'
import { impactLocal, pieceCenter } from './deflection.js'
// Start at the measured centre of the broken limb, including the wave
// slope and the yaw it had at contact. Rewind can visit any pose directly.
export function driftDeflection(q, t, cast) {
  if (t > 0.684) return
  const { kind, h, side: a } = q,
    travel = D - q.d,
    tide = h.id === 9
  const arc = (u, span) => (u > 0 && u < span ? (4 * u * (span - u)) / (span * span) : 0)
  const snap = 1 - exp(-12.8 * t),
    out = (b, open, edge) => b * (h.l === b ? edge : open)
  // Water takes the momentum back. Let a banked Boost pass the wood
  // instead of carrying the wreckage into the next row.
  const carry = travel - max(0, travel - t * (speed - 0.5 * acceleration * t)) * step(0.353, 0.548, t)
  // A rider can enter a fir lane beside the trunk. Carry the broken
  // roots out over the front of the snowmobile before they roll away.
  const lead = max(0, q.d - q.nose + (h.id === 8 ? 1.37 : 0.312)) * (1 - exp(-26.53 * t))
  function flight(v, end) {
    const age = max(0, t - end)
    return carry + lead + t * (v - 20 * t) - (carry * age * age) / (max(0.01, t) * (age + 0.029))
  }
  function shade(advance, end, near) {
    const z = D - q.nose - advance
    const shoulder = near ? step(0.207, 0.339, t) * step(-3.486, -2.459, z) : 0
    return max(step(end - 0.014, end + 0.124, t), step(cam.z - 4.07, cam.z - 2.027, z), shoulder)
  }
  // The bank and roots fold under the ski or fan hull, leaving the
  // fracture face clear of the rider. Surface flecks stay in the water.
  if (q.parts[0]) {
    const sink = step(0, 1.873, travel + 3.816 * t)
    const fade = step(cam.z - 4.2, cam.z - 2.29, D - q.nose)
    if (fade < 1) cast(0, { y: tide ? 0 : -1.768 * sink, fade })
  }
  if (kind === 'fir' || kind === 'snowFir') {
    // Keep the needles and snow on the falling trunk. The tip slaps the
    // ground at .35 s and springs back once as the two root spurs part.
    const px = h.variant % 2 ? 0.173 : -0.173,
      fall = step(0.004, 0.35, t)
    const bounce = arc(t - 0.35, 0.176),
      pitch = -1.437 * fall + 0.211 * bounce
    const x = (out(a, 2.616, 0.544) - px) * snap,
      advance = flight(26.533, 0.502)
    cast(1, {
      advance,
      x,
      y: 0.192 * fall + 0.171 * bounce,
      px,
      py: 0.693,
      pz: -0.097,
      rx: pitch,
      ry: -out(a, 0.277, 0.046) * fall,
      rz: -a * 0.138 * sin(PI * fall),
      fade: shade(advance, 0.502, h.l)
    })
    for (const b of signs) {
      const [cx, cy, cz] = pieceCenter(q.parts[b < 0 ? 2 : 3][0]),
        hop = b === a ? 0.415 : 0.356
      const u = arc(t, hop),
        skip = arc(t - hop, 0.184),
        s = flight(b === a ? 14.71 : 17.12, 0.438) - 0.776 * snap
      cast(b < 0 ? 2 : 3, {
        advance: s,
        px: cx,
        py: cy,
        pz: cz,
        x: (out(b, h.l ? 4.22 : 2.68, 0.399) - cx) * snap,
        y: (b === a ? 1.166 : 1.813) * u + 0.439 * skip,
        rx: TAU * step(0.019, hop, t),
        ry: -b * 0.55 * u,
        rz: b * (0.646 * u - 0.237 * skip),
        fade: shade(s, 0.438, b === h.l)
      })
    }
    // Cones break free on the whip, above the separate powder spray.
    if (t > 0.059 && t < 0.537)
      impactLocal(q, flight(17.577, 0.486), () => {
        for (let j = 0; j < 6; j++) {
          const b = j % 2 ? 1 : -1,
            v = sin(16.687 * j + h.s),
            u = (t - 0.061 - 0.026 * j) / (0.316 + 0.038 * v)
          if (u <= 0 || u >= 1) continue
          const x = out(b, 2.741 + 0.94 * v, 0.963 + 0.142 * v) * (1 - exp(-5 * u))
          const y = 2.449 + 0.631 * v + u * (6.365 - 8.481 * u),
            r = step(0, 0.153, u) * step(1, 0.798, u)
          at(
            x,
            y,
            1.317 * v,
            11.219 * u,
            0,
            b * (j + 4.56 * u),
            () => {
              cyl(0, -0.039, 0, 0.11, 0.121, 0x593120, 1.379, 7, 3.03)
              cyl(0, 0.073, 0, 0.154, 0.109, 0xa96a3d, 0.331, 7, 3.04)
              rod([0, 0.12, 0], [0.032, 0.174, 0], 0.037, 0x6d4926, 0.51, 5, 3.03)
            },
            r
          )
        }
      })
    return
  }
  const water = (s, x, z = 0) => (tide ? boreLevel(q.x + x, D - q.nose - s + z) : waveY(q.x + x, q.nose + s - z, time))
  function skip(n, b, edge, free, v, land, lift, rim, twist, splash = 0) {
    const [px, py, pz] = pieceCenter(q.parts[n][0])
    const end = 0.482,
      advance = flight(v, end)
    const fade = shade(advance, end, b === h.l)
    if (fade >= 1) return
    const x = (out(b, free, edge) - px) * snap
    const hop = arc(t, land),
      rebound = arc(t - land, 0.189)
    const turn = step(0.018, land, t)
    // cast() already tracks the lane centre on the bore. Correct the
    // remaining offset to the piece's actual landing point on the face.
    const heave = tide ? water(advance, x) - boreLevel(q.x, q.d - q.nose) : 0
    const drop = water(advance, px + x, pz) - heave + rim - py
    const y = drop * clamp(t / land) + lift * hop + (0.33 + 0.137 * lift) * rebound
    const roll = twist === 0 ? -1.532 : b * PI * twist
    cast(n, {
      advance,
      x,
      y,
      px,
      py,
      pz,
      rx: roll * turn + 0.331 * rebound,
      ry: -b * (0.584 * turn + 0.63 * hop),
      rz: b * (0.511 * hop - 0.283 * rebound),
      fade
    })
    if (splash && t > land - 0.051) {
      const age = max(0, t - land),
        s = advance - (speed * age * age) / (0.106 + age)
      const w = step(cam.z - 1.697, cam.z - 3.846, D - q.nose - s)
      if (w) impactLocal(q, s, () => landingSpray(t, land, px + x, water(s, px + x, pz), pz, splash * w))
    }
  }
  if (kind === 'snag') {
    // The live half keeps its crown. The dry fork and the smaller spray
    // of leaves spin back over the splash of the severed trunk.
    const b = h.l ? -a : h.variant % 2 ? 1 : -1
    skip(1, a, 0.748, 2.87, 18.86, 0.319, 0.794, 0.147, 0, 1.31)
    skip(2, b, 0.134, h.l ? 5.16 : 2.988, 25.91, 0.443, 1.019, 0.481, 0, 0.975)
    skip(3, -b, 0.714, 3.328, 22.63, 0.389, 1.346, 0.139, 2)
    skip(4, -b, 0.694, 2.717, 14.234, 0.482, 1.639, 0.177, -1)
    return
  }
  if (kind === 'planks') {
    // The rope parts first. The three deck boards skip in succession,
    // leaving the two battens with their orange fenders and rope tails.
    const s = flight(16.84, 0.227)
    if (t < 0.226) cast(6, { advance: s, y: 1.521 * arc(t, 0.319), rz: a * 7.5 * t, fade: step(0.117, 0.226, t) })
    skip(1, -a, 0.203, 2.818, 25.712, 0.304, 1.357, 0.061, -1, 0.92)
    skip(2, a, 0.281, 2.534, 20.847, 0.429, 2.177, 0.057, 2, 0.738)
    skip(3, -a, 0.334, 2.088, 15.814, 0.377, 0.974, 0.053, 1)
    for (const b of signs) skip(b < 0 ? 4 : 5, b, 0.716, 3.196, 18.075, 0.237, 0.614, 0.018, 1)
    return
  }
  // The two fresh cuts slap the surface on different beats. Small forks
  // rebound once more above the floating ends.
  for (const b of signs) {
    const first = b === a
    skip(
      b < 0 ? 1 : 2,
      b,
      0.531,
      2.826,
      first ? 17.118 : 20.37,
      first ? 0.23 : 0.36,
      first ? 0.926 : 1.629,
      0.122,
      first ? 1 : -2,
      first ? 0.897 : 1.204
    )
    if (!tide || b < 0) skip(b < 0 ? 3 : 4, b, 0.893, 1.863, 24.753, 0.454, 2.319, 0.086, 2)
  }
}
