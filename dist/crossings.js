'use strict'
const concrete = 0xd7cbb7,
  oxide = 0xaf4625,
  graphite = 0x31393d,
  alloy = 0x869297
function girder(a, b, w, d, c = graphite, g = 3.21) {
  beam(a, b, w, c, cube, d, g)
}
const waterfall = surface(28, 19, (i, t) => {
  const u = i / 19,
    z = 3.787 * cos(t),
    lip = 1 - sqrt(1 - u)
  return [0.421 * sin(t) + 0.89 * lip + 0.177 * cos(z * 4.44 + u) + 0.084 * sin(z * 7 - u * 3), 12.61 * u - 0.31, z]
})
function crossings() {
  const current = section(runState.D)
  const next = current.u < 42 && current.start > 0 ? section(current.start - 1) : current
  if (next.finish - runState.D > 156 || runState.D - next.finish > 41) return
  const s = next.finish,
    t = (runState.D - s) / speedAt(s)
  occlusion = step(110, 156, s - runState.D)
  at(0, height(s) - runState.trackY, runState.D - s, 0, 0, 0, () => {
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
