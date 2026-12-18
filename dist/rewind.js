'use strict'
// A short, rolling history of simulation state. The count belongs to the
// run, outside the recording, so winding back over a save cannot refund it.
const rewindLimit = 2,
  rewindSpan = 2,
  rewindDuration = 1.22
const reel = { frames: [], left: rewindLimit, stop: -1, age: 0, queued: [], settle: 0 }
function resetReel() {
  reel.left = rewindLimit
  reel.frames.length = 0
  reel.queued.length = 0
  reel.stop = -1
  reel.settle = reel.age = 0
  reel.hold = false
}
// Positions in the course, the row plan and equipment meshes never change.
// Copy only the live joints, flags, branch decisions and particle state.
function recordFrame(force = false) {
  if (!reel.left) return
  const v = reel.frames,
    last = v.at(-1)
  if (last && runState.elapsed - last.elapsed < 1 / 48 - 1e-6 && !force) return
  const forks = new Map()
  for (const [s, f] of line.forks) {
    const q = { ...f }
    if (f.kickers) q.kickers = f.kickers.map(k => ({ ...k, coins: k.coins.map(c => ({ ...c })) }))
    forks.set(s, q)
  }
  const player = { ...runner, ride: { ...runner.ride }, cloth: { ...runner.cloth } }
  player.cloth.sides = runner.cloth.sides.map(w => ({
    a: w.a,
    web: w.web.map(p => ({ ...p })),
    ribs: w.ribs.map(p => ({ ...p }))
  }))
  const route = { ...line, forks, stream: line.stream.slice() }
  if (line.roll) route.roll = { ...line.roll }
  if (line.flight) route.flight = { ...line.flight }
  // Coins share a counter on each handoff. Store it once, independently
  // of the coins which may be out of view when this sample is restored.
  const collected = [],
    counts = new Map()
  for (const c of tokens) {
    if (c.collected) collected.push(c)
    if (c.line) counts.set(c.line, c.line.count)
  }
  const scene = {
    D: runState.D,
    time: runState.time,
    speed: runState.speed,
    elapsed: runState.elapsed,
    score: runState.score,
    combo: runState.combo,
    lastCoin: runState.lastCoin,
    note: runState.note,
    noteTime: runState.noteTime,
    through: runState.through,
    x: cam.x,
    roll: cam.roll,
    player,
    route,
    usedControls: runState.usedControls,
    stamps: journal.stamps,
    duels: journal.duels,
    hazards: hazards.map(h => ({ ...h })),
    tokens: tokens.slice(),
    collected,
    counts,
    warnings: new Map(warningTimes),
    particles: particles.map(b => ({ ...b })),
    tracks: tracks.slice(),
    jets: jets.map(j => j.slice()),
    vortices: vortices.slice()
  }
  v.push(scene)
  while (v.length > 1 && runState.elapsed - v[0].elapsed > rewindSpan + 0.46) v.shift()
}
function markImpact() {
  const v = reel.frames
  reel.stop = -1
  if (!reel.left || !v.length || runState.elapsed - v[0].elapsed < 0.16) return
  recordFrame(true)
  // Prefer the nearest clear piece of the previous line. Avoid handing
  // control back one frame before a barrier, especially inside a boost.
  let best = Infinity
  for (let i = 0; i < v.length - 1; i++) {
    const f = v[i],
      age = runState.elapsed - f.elapsed,
      p = f.player
    if (age < min(0.65, (runState.elapsed - v[0].elapsed) * 0.9)) continue
    let penalty = abs(rewindSpan - age)
    if (p.shift < 0.94) penalty += 0.087
    if (p.airTime || p.crouch > 0) penalty += 0.047
    if (!p.shield && !p.inv)
      for (const h of f.hazards) {
        if (h.hit || h.s - f.D > f.speed * 0.62 + 2) continue
        const s = obstacleS(h, f.D) - f.D
        if (s < -obstacleDepth(h) || (abs(p.x - LANE * h.l) > hitWidth(h) && h.l !== p.target)) continue
        const dt = (s - 1.4) / max(1, f.speed * (1 + boostGain * f.route.thrust) + (h.drive?.speed || 0))
        penalty += 2.1 * step(0.447, 0.05, dt)
      }
    if (penalty < best) {
      best = penalty
      reel.stop = i
    }
  }
}
function canRewind() {
  return (uiState.mode === 'over' || uiState.mode === 'fall') && reel.left > 0 && reel.stop >= 0
}
function rewindRun() {
  if (!canRewind()) return
  reopenScore()
  const v = reel.frames
  reel.age = reel.settle = 0
  reel.left--
  reel.hold = false
  reel.from = runner.fall
  reel.index = v.length - 1
  reel.queued.length = 0
  uiState.swipe = null
  uiState.mode = 'rewind'
  audio.fx('reverse')
}
function rewindPower() {
  return uiState.mode === 'rewind' ? step(0, 0.22, reel.age) * step(rewindDuration, rewindDuration - 0.23, reel.age) : 0
}
function restoreFrame(f) {
  runState.D = f.D
  runState.time = f.time
  runState.elapsed = f.elapsed
  runState.speed = f.speed
  runState.score = f.score
  runState.combo = f.combo
  runState.lastCoin = f.lastCoin
  runState.through = f.through
  runState.note = f.note
  runState.noteTime = f.noteTime
  runState.usedControls = f.usedControls
  cam.x = f.x
  cam.roll = f.roll
  Object.assign(runner, f.player)
  line = f.route
  hazards = f.hazards
  tokens = f.tokens
  for (const c of tokens) c.collected = false
  for (const c of f.collected) c.collected = true
  for (const [line, n] of f.counts) line.count = n
  particles = f.particles
  tracks = f.tracks.slice()
  vortices = f.vortices.slice()
  for (let j = 0; j < 2; j++) jets[j] = f.jets[j].slice()
}
function rewindTick(dt) {
  if (reel.hold) return
  const v = reel.frames,
    b = v.at(-1),
    a = v[reel.stop]
  reel.age = min(rewindDuration, reel.age + dt)
  const t = step(0.12, rewindDuration, reel.age)
  const clock = mix(b.elapsed, a.elapsed, t)
  while (reel.index > reel.stop && v[reel.index].elapsed > clock) reel.index--
  const f = v[reel.index],
    g = v[reel.index + 1] || f
  restoreFrame(f)
  runner.fall = reel.from * step(0.161, 0, reel.age)
  // The tape starts moving at 120 ms, just before the fall finishes
  // unwinding. Keep its original contact through the last few frames
  // so the snowman reassembles and light debris returns to its source.
  if (runner.fall) runner.collision = b.player.collision
  if (reel.age < rewindDuration) {
    // The camera follows a continuous path even on 144 Hz displays.
    const u = clamp((clock - f.elapsed) / max(1e-7, g.elapsed - f.elapsed))
    runState.time = mix(f.time, g.time, u)
    runState.elapsed = clock
    runState.D = mix(f.D, g.D, u)
    runState.speed = mix(f.speed, g.speed, u)
    // Tilt once from the recorded bank. Render-only frames during a
    // paused rewind must leave the horizon at its last sampled angle.
    cam.roll = mix(f.roll, g.roll, u) + 0.048 * rewindPower() * sin((TAU * reel.age) / rewindDuration)
    cam.x = mix(f.x, g.x, u)
    for (const k of ['x', 'jump', 'low', 'chest', 'bearing', 'roll', 'bank', 'edge', 'pressure', 'land'])
      runner[k] = mix(f.player[k], g.player[k], u)
    runner.stride = f.player.stride + u * mod(g.player.stride - f.player.stride, TAU)
    return
  }
  // Resume from an exact sample. The selected frame leaves the ring too
  // because its live objects are now owned by the simulation again.
  restoreFrame(a)
  resetTraffic()
  for (const [sound, last] of a.warnings) warningTimes.set(sound, last)
  if (!runState.practice && (journal.duels !== a.duels || journal.stamps !== a.stamps)) {
    journal.duels = a.duels
    journal.stamps = a.stamps
    storeJournal()
  }
  v.length = reel.left ? reel.stop : 0
  reel.stop = -1
  runner.fall = 0
  runState.record = false
  reel.settle = 0.42
  uiState.mode = 'play'
  weather(runState.D)
  audio.setLive(true)
  audio.fx('rejoin')
  if (line.surge) audio.fx('surge', boostSeconds - line.surge)
  for (const cmd of reel.queued) action(cmd)
  reel.queued.length = 0
}
// Accept the next move as time locks back in, once per axis.
function queueRecovery(cmd) {
  if (!cmd || reel.age < rewindDuration - 0.32 || reel.hold) return
  const axis = a => a === 'left' || a === 'right'
  if (!['left', 'right', 'up', 'down'].includes(cmd)) return
  const i = reel.queued.findIndex(a => axis(a) === axis(cmd))
  if (i < 0) reel.queued.push(cmd)
  else reel.queued[i] = cmd
}
// Ghosts occupy the recorded poses at the stations just vacated. The
// vertex shader bends them with the road exactly like the solid rider.
function rewindWake() {
  const power = rewindPower()
  if (power < 0.002) return
  const old = layer,
    v = reel.frames,
    phase = reel.age / rewindDuration
  let next = reel.index + 1
  layer = 1
  for (let j = 1; j <= (geomDetail > 0.48 ? 3 : 2); j++) {
    const distance = j * (1.66 + 0.056 * runState.speed) * power
    while (next < v.length && v[next].D < runState.D + distance) next++
    if (next >= v.length) break
    const f = v[next++],
      z = runState.D - f.D
    occlusion = 1 - (0.36 - 0.072 * j) * power
    suitLight = j === 1 ? 64 : 80
    at(0, height(f.D) - runState.trackY, z, tilt(f.D) - tilt(runState.D), 0, 0, () => {
      avatar({ ...f.player, echo: true, shield: false, inv: 0 }, posture(f.D))
    })
  }
  suitLight = occlusion = 0
  // A receding pair of helixes traces the actual path through each turn.
  // Each fleck is a depth-tested 3D shard, never a camera-facing overlay.
  const n = 56 + floor(42 * geomDetail),
    p = runner
  for (let j = 0; j < n; j++) {
    const f = mod(j * 0.618 + 2.36 * phase, 1),
      a = j % 2 ? 1 : -1
    const z = mix(-15, 2.8, f)
    const angle = a * (4.37 * f + 1.1 * phase) + 5.915 * j
    const r = power * (1.75 + 1.81 * (1 - f) + 0.49 * sin(37.8 * j))
    const x = p.x * 0.87 + r * cos(angle) * (1 - 0.046 * z)
    const y = height(runState.D - z) - runState.trackY + 1.55 + r * 0.71 * sin(angle) + p.jump
    const w = 0.052 * power * step(0, 0.18, f) * step(1, 0.864, f)
    if (w > 0.001) {
      const dx = a * 0.22 * sin(angle),
        dy = -a * 0.22 * cos(angle)
      at(x, y, z, dy, dx, 0, () =>
        draw(gem, 0, 0, 0, w, w * 1.36, w * (12 + 24 * f), j % 4 ? 0x65fbef : 0xffbc61, -0.46)
      )
    }
  }
  layer = old
}
function rewindButton(x, y, s) {
  const q = hit('rewind', 'Rewind two seconds, ' + reel.left + ' remaining', x, y, 178 * s, 54 * s)
  const touch = globalThis.navigator?.maxTouchPoints > 0
  at(
    x,
    y,
    122,
    0,
    0,
    0,
    () => {
      round(0, 0, 0, 178, 54, 3, 5, hudInk)
      round(0, 1, 3, 176, 51, 3, 5, seaGlassUI, 0.11)
      for (let j = 0; j < 2; j++) draw(arrowhead, -71 + j * 9, 1, 8, -0.644, 0.644, 2, hudInk)
      fitText(touch ? 'REWIND' : 'R / REWIND', -43, 1.4, 8, touch ? 14 : 12.4, 88, hudInk, 0.092, -1)
      round(65, 1, 7, 29, 29, 3, 5, hudInk)
      text3(reel.left, 65, 1.2, 10, 15, white)
    },
    s * q
  )
}
function rewindHud(w, h) {
  const { k, bottom } = runLayout(w, h)
  const visible = uiState.mode === 'rewind'
  if (!visible) {
    if (canRewind()) rewindButton(0, (bottom + 9) * k, min(k * 1.08, w / 285))
    return
  }
  const label = reel.hold ? 'RESUME' : 'REWIND'
  const t = step(0.12, rewindDuration, reel.age)
  const y = (bottom + 6) * k
  const q = reel.hold ? hit('resume', 'Resume rewind', 0, y, 192 * k, 52 * k) : 1
  at(
    0,
    y,
    120,
    0,
    0,
    0,
    () => {
      round(0, 0, 0, 192, 45, 4, 5, hudInk)
      for (let j = 0; j < 2; j++) draw(arrowhead, -71 + 10 * j, 3, 6, reel.hold ? 0.64 : -0.64, 0.64, 2, seaGlassUI)
      text3(label, -5, 4, 7, 13, white, 0.09)
      text3('X' + reel.left, 62, 4, 7, 13, seaGlassUI)
      const length = 162 * (1 - t)
      box(0, -13, 5, 162, 3, 1, midInk)
      if (length > 0.001) box((length - 162) * 0.5, -13, 7, length, 3, 1, seaGlassUI)
    },
    k * q
  )
}
