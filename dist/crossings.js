'use strict'
import { at, beam, cos, cube, sin, sqrt, step } from './render.js'
import { surface } from './models.js'
import { height, section, speedAt } from './route.js'
import { glacierMouth, glacierRunoff } from './glacier.js'
import { cliffGantry } from './falls.js'
import { coastUrbanTransfer } from './coastUrbanTransfers.js'
import { shoreLaunch } from './inlet.js'
import { boreMouth, diveScene } from './reefPassages.js'
export const concrete = 0xd7cbb7,
  oxide = 0xaf4625,
  graphite = 0x31393d,
  alloy = 0x869297
export function girder(a, b, w, d, c = graphite, g = 3.21) {
  beam(a, b, w, c, cube, d, g)
}
export const waterfall = surface(28, 19, (i, t) => {
  const u = i / 19,
    z = 3.787 * cos(t),
    lip = 1 - sqrt(1 - u)
  return [0.421 * sin(t) + 0.89 * lip + 0.177 * cos(z * 4.44 + u) + 0.084 * sin(z * 7 - u * 3), 12.61 * u - 0.31, z]
})
export function crossings() {
  const current = section(D)
  const next = current.u < 42 && current.start > 0 ? section(current.start - 1) : current
  if (next.finish - D > 156 || D - next.finish > 41) return
  const s = next.finish,
    t = (D - s) / speedAt(s)
  occlusion = step(110, 156, s - D)
  at(0, height(s) - trackY, D - s, 0, 0, 0, () => {
    switch (next.id) {
      case 0:
        cliffGantry(t)
        break
      case 1:
        glacierMouth()
        break
      case 2:
        glacierRunoff()
        break
      case 3:
        diveScene(t)
        break
      case 5:
        boreMouth(t)
        break
      case 9:
        shoreLaunch(t)
        break
      default:
        coastUrbanTransfer(next.id, t, s)
        break
    }
  })
  occlusion = 0
}
