'use strict'
// Match the four sixteenths of one recorded beat at 32 kHz. Move only
// the decays. Start, end and both stereo channels share one clock.
// Output size is the clock's exact frame budget for this beat.
export function stretchBeat(left, right, start, n, outL, outR, work = {}) {
  const m = outL.length,
    diff = n - m,
    radius = 18,
    statesMax = 2 * radius + 1
  if (!diff) {
    for (let j = 0; j < n; j++) {
      outL[j] = left[start + j]
      outR[j] = right[start + j]
    }
    return
  }
  if (!work.mono || work.mono.length < n) {
    work.mono = new Float32Array(n)
    work.cost = new Float64Array(4 * radius + 1)
    work.cut = new Int32Array(4 * radius + 1)
    work.path = new Int16Array(4 * statesMax)
    work.spots = new Int32Array(4 * statesMax)
    work.a = new Float64Array(statesMax)
    work.b = new Float64Array(statesMax)
    work.anchor = new Int32Array(5)
    work.point = new Int32Array(4)
  }
  const { mono, cost, cut, path, spots, anchor, point } = work
  // A lowpassed guide aligns bass and guitar. It never reaches output.
  let low = 0,
    mid = 0,
    power = 0
  for (let j = 0; j < n; j++) {
    const a = left[start + j],
      b = right[start + j],
      pair = a + b
    low += 0.319 * (pair - low)
    mono[j] = low
    mid += pair * pair
    power += a * a + b * b
  }
  // A wide effect can be nearly silent in mono.
  if (mid < 0.055 * power) {
    low = 0
    for (let j = 0; j < n; j++) {
      low += 0.319 * (left[start + j] - right[start + j] - low)
      mono[j] = low
    }
  }
  const room = Math.min(n, m) >> 2
  // At the normal tempo protect 34 ms after every sixteenth.
  // Shorten the protected region only at the highest boost tempos.
  const span = 512,
    front = Math.min(1088, room - 1080)
  for (let j = 0; j <= 4; j++) anchor[j] = Math.round(diff * j * 0.25)
  // Global alignment, then stereo refinement at single-sample resolution.
  for (let fine = 0; fine < 2; fine++) {
    const count = fine ? 5 : radius,
      stride = fine ? 1 : 8,
      states = count * 2 + 1
    let prev = work.a,
      next = work.b
    prev[count] = 0
    for (let i = 0; i < 4; i++) {
      const from = (n * i) >> 2,
        to = (n * (i + 1)) >> 2
      const want = anchor[i + 1] - anchor[i],
        last = i === 3
      const limit = i === 0 || last ? count : 2 * count
      let avg = 0
      for (let j = from; j < to; j += 8) avg += mono[j] * mono[j]
      const ref = 1e-10 + (avg * span) / (to - from)
      for (let k = -limit; k <= limit; k++) {
        const skip = want + k * stride
        const lo = from + front - Math.min(skip, 0)
        const hi = to - span - (last ? 320 : 96) - Math.max(skip, 0)
        let best = Infinity,
          join = lo
        if (fine) {
          const center = Math.max(lo, Math.min(point[i], hi))
          const bound = Math.min(hi, center + 96)
          for (let p = Math.max(lo, center - 96); p <= bound; p += 48) {
            let energy = 0,
              loss = 0
            for (let j = start + p; j < start + p + span; j += 4) {
              const a = left[j],
                b = left[j + skip],
                c = right[j],
                d = right[j + skip]
              energy += a * a + b * b + c * c + d * d
              loss += (a - b) * (a - b) + (c - d) * (c - d)
            }
            const score = loss / (energy + 0.073 * ref)
            if (score < best) {
              best = score
              join = p
            }
          }
        } else {
          let energy = 0,
            loss = 0
          // Running sums let a single search move the edit into the
          // quietest compatible window between the two attacks.
          for (let j = lo; j < lo + span; j += 8) {
            const a = mono[j],
              b = mono[j + skip]
            energy += a * a + b * b
            loss += (a - b) * (a - b)
          }
          for (let p = lo; ; p += 8) {
            if (((p - lo) & 63) === 0) {
              const score = loss / (energy + 0.118 * ref)
              if (score < best) {
                best = score
                join = p
              }
            }
            if (p + 8 > hi) break
            const a = mono[p],
              b = mono[p + skip],
              c = mono[p + span],
              d = mono[p + span + skip]
            energy += c * c + d * d - a * a - b * b
            loss += (c - d) * (c - d) - (a - b) * (a - b)
          }
        }
        cost[k + 2 * count] = best + (fine ? 0.000131 : 0.000024) * k * k
        cut[k + 2 * count] = join
      }
      // Find a low-error path through all four edits. The first and last
      // anchors are fixed. No timing error carries over to the next beat.
      const a = i === 0 ? count : 0,
        b = i === 0 ? count : 2 * count
      for (let j = last ? count : 0; j <= (last ? count : 2 * count); j++) {
        let best = Infinity,
          pick = 0
        for (let v = a; v <= b; v++) {
          const score = prev[v] + cost[j - v + 2 * count]
          if (score < best) {
            best = score
            pick = v
          }
        }
        const off = anchor[i + 1] + (j - count) * stride - Math.round(diff * (i + 1) * 0.25)
        next[j] = best + 0.00000275 * off * off
        path[states * i + j] = pick
        spots[states * i + j] = cut[j - pick + 2 * count]
      }
      const tmp = prev
      prev = next
      next = tmp
    }
    for (let i = 3, j = count; i >= 0; i--) {
      point[i] = spots[states * i + j]
      j = path[states * i + j]
      anchor[i] += (j - count) * stride
    }
  }
  let x = 0,
    y = 0
  for (let i = 0; i < 4; i++) {
    const gap = anchor[i + 1] - anchor[i]
    if (!gap) continue
    while (x < point[i]) {
      outL[y] = left[start + x]
      outR[y] = right[start + x]
      x++
      y++
    }
    let energy = 1e-10,
      loss = 0
    for (let j = start + x; j < start + x + span; j += 4) {
      const a = left[j],
        b = left[j + gap],
        c = right[j],
        d = right[j + gap]
      energy += a * a + b * b + c * c + d * d
      loss += (a - b) * (a - b) + (c - d) * (c - d)
    }
    // Transition from constant amplitude to equal power when the
    // two windows contain unrelated noise instead of a shared tone.
    const blend = 2 * Math.min(1, loss / energy)
    for (let j = 0; j < span; j++) {
      const u = (j + 0.5) / span,
        r = u * u * (3 - 2 * u),
        level = 1 / Math.sqrt(1 - blend * r * (1 - r))
      const at = start + x++
      outL[y] = level * ((1 - r) * left[at] + r * left[at + gap])
      outR[y++] = level * ((1 - r) * right[at] + r * right[at + gap])
    }
    x += gap
  }
  while (y < m) {
    outL[y] = left[start + x]
    outR[y] = right[start + x]
    x++
    y++
  }
}
