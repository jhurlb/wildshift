'use strict'
import { uiState } from './failsafe.js'
import { abs, clamp, floor, min, mix, step } from './render.js'
import { scorePart, scoreTempo } from './fallbackMusic.js'
import { stretchBeat } from './stretch.js'
import { acceleration, startSpeed } from './route.js'
// The band plays a 104-bar set. Eight-bar chunks bound decode cost.
// Each file holds the rhythm pair (kit + percussion / bass), then the
// stereo guitar and the stereo synth. Every split has 60 ms of pre-roll.
const recordRate = 32000,
  recordHead = 1920
const recordGrid = [
  { bpm: 113, frames: 547840 }, // Vol. 3, bars 73–88 and 97–112
  { bpm: 110, frames: 562560 }, // Vol. 1, bars 25–40 and 49–64
  { bpm: 108, frames: 572800 } // Vol. 2, bars 25–64
]
const recordVolume = take => min(2, floor(take / 4))
// Let Vol. 1 lead into and out of Vol. 2 on F and C. Vol. 3 and
// Vol. 2 are a semitone apart and never cut directly to one another.
export const introBeats = 8
const recordOrder = [0, 1, 2, 3, 4, 5, 8, 9, 10, 11, 12, 6, 7]
function healthyTake(id, bad) {
  for (let i = 0; i < recordOrder.length && bad.has(id); i++)
    id = recordOrder[(recordOrder.indexOf(id) + 1) % recordOrder.length]
  return id
}
export const recordChords = [
  [47, 54, 59, 62, 66], // B minor
  [43, 50, 55, 59, 62], // G
  [40, 47, 52, 55, 59], // E minor
  [42, 49, 54, 57, 61], // F sharp minor
  [43, 50, 55, 58, 62], // G minor
  [51, 58, 63, 67, 70], // E flat
  [41, 48, 53, 57, 60], // F
  [48, 55, 60, 64, 67], // C
  [48, 55, 60, 63, 67], // C minor
  [41, 48, 53, 55, 60] // F suspended
]
// Anchor pickups to the roots, fifths and shared tones of each passage.
export const recordChanges = [
  '00001111',
  '22110000',
  '00001111',
  '00001111',
  '44444444',
  '55446666',
  '88554444',
  '88554444',
  '99998888',
  '99998888',
  '99998888',
  '99998888',
  '99998888'
]
// One trim per continuous passage. Changes inside a passage are
// already in the recording as a four-bar move across each join.
const recordTrim = [
  [0.78535, 0.91398, 0.96749, 1.30317],
  [0.90149, 0.98172, 1.02294, 1.30317],
  [0.95191, 1.12995, 1.357, 0.93929],
  [0.86505, 1.1252, 1.47911, 0.86188],
  [1.02873, 1.01571, 1.4187, 1.18139]
]
const recordPassage = take => min(4, take >> 1)
// The first column is an opening take for a fresh run or practice.
// A ride change moves the faders without interrupting a guitar line.
export const recordSet = [
  [7, 1, 1, 1.16, 0.85],
  [4, 0.94, 0.92, 0.93, 1.14],
  [2, 1.02, 1, 1.12, 0.91],
  [8, 1, 0.99, 1.03, 1.06],
  [11, 1.06, 1.06, 1.14, 0.78],
  [9, 0.89, 1.07, 0.73, 1.11],
  [0, 1.06, 1.05, 1.17, 0.87],
  [4, 0.98, 1.03, 1.07, 1.06],
  [2, 1.03, 1, 1.08, 0.95],
  [6, 0.98, 1.07, 1.03, 1.05],
  [5, 1.06, 1.03, 1.15, 0.81],
  [4, 0.95, 0.95, 1.04, 1.06],
  [6, 1.03, 1, 1.05, 0.99],
  [4, 0.92, 1.02, 0.87, 1.14],
  [11, 1.04, 0.99, 1.13, 0.95],
  [6, 1.01, 1, 1.01, 1.1],
  [0, 1.04, 1.06, 1.14, 0.92],
  [4, 0.95, 0.93, 0.93, 1.11],
  [0, 1.06, 1, 1.15, 0.88],
  [2, 1.05, 1.01, 1.14, 0.96],
  [6, 0.92, 0.98, 0.86, 1.12],
  [8, 1.01, 1.04, 1.06, 1.02]
]
export const recordings = (() => {
  // At most three decoded takes, usually the playing take, its neighbour
  // and the next one. The compact source works offline, even on file URLs.
  let decoder,
    first,
    failed = false
  const ready = new Map(),
    busy = new Map(),
    bad = new Set(),
    starts = []
  function read(id) {
    const b = ready.get(id)
    if (b) {
      ready.delete(id)
      ready.set(id, b)
    }
    return b
  }
  function load(id) {
    if (failed || bad.has(id) || read(id)) return
    if (busy.has(id)) return busy.get(id)
    let timeout
    const pending = Promise.resolve()
      .then(async () => {
        const data = stemBank[id]
        let bytes
        if (Uint8Array.fromBase64) bytes = Uint8Array.fromBase64(data)
        else {
          const text = atob(data)
          bytes = new Uint8Array(text.length)
          for (let i = 0; i < bytes.length; i++) bytes[i] = text.charCodeAt(i)
        }
        const b = await Promise.race([
          decoder.decodeAudioData(bytes.buffer),
          new Promise((_, reject) => {
            timeout = setTimeout(() => reject(Error('Recording decoder timed out')), 2500)
          })
        ])
        if (
          b.numberOfChannels !== 2 ||
          b.sampleRate !== recordRate ||
          abs(b.length - recordGrid[recordVolume(id)].frames * 3) > 2
        )
          throw Error('Unexpected stem layout')
        ready.set(id, b)
        if (ready.size > 3) ready.delete(ready.keys().next().value)
      })
      .catch(() => {
        bad.add(id)
        // One malformed file cannot disable all the other songs.
        if ((!ready.size && bad.size >= 2) || bad.size === recordOrder.length) failed = true
      })
      .finally(() => {
        clearTimeout(timeout)
        busy.delete(id)
      })
    busy.set(id, pending)
    return pending
  }
  function warm(part) {
    if (uiState.mode !== 'home' || !ready.has(recordSet[part][0])) return
    // Mix the opening beat while the title is visible. Leave the three
    // decoded slots free for the two starts and the next take in play.
    const sec = part ? { wild: true, index: 0 } : { id: 0 }
    const music = createPerformance(decoder, { read, bad, load() {} }, part)
    starts[part] = music.render(0, sec, 60 / scoreTempo(startSpeed + acceleration / 60, 0))
  }
  function prepare() {
    if (first || failed) return first
    try {
      decoder = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, recordRate)
      if (!decoder.decodeAudioData || typeof stemBank === 'undefined') throw Error('No recording decoder')
    } catch (e) {
      failed = true
      return
    }
    first = load(recordSet[0][0])
      .then(() => {
        if (!failed) {
          warm(0)
          return load(recordSet[10][0])
        }
      })
      .then(() => warm(10))
    return first
  }
  return {
    prepare,
    read,
    load,
    bad,
    starts,
    get enabled() {
      return !!decoder && !failed
    }
  }
})()
const stretchWork = {}
export function createPerformance(ctx, cache = recordings, opening) {
  // Size the shared work buffers for the longest source beat (108 BPM).
  const size = Math.ceil((recordRate * 60) / min(...recordGrid.map(q => q.bpm))),
    tail = 144
  const left = new Float32Array(size + tail),
    right = new Float32Array(size + tail)
  let take = -1,
    next = -1,
    faders = null,
    carry = 0,
    clip
  function seek(beat) {
    ;({ take, faders, carry, next } = beat)
    clip = cache.read(take)
    if (next >= 0) cache.load(next)
    if (!clip) cache.load(take)
  }
  function render(i, sec, seconds) {
    // Open on the last two bars of a section. They contain the recorded
    // pickup to the first solo, including its original guitar attack.
    const part = scorePart(sec),
      k = (32 - introBeats + i / 4) % 32
    const start = !i && take < 0 && cache.starts?.[part]
    if (
      start &&
      (opening ?? part) === part &&
      !line.thrust &&
      !line.boost &&
      !line.flow &&
      !cache.bad.has(start.take)
    ) {
      // Reuse PCM only for an exact frame-count match. Carry the true
      // fractional sample into beat two, and give every play its own times.
      const exact = recordRate * seconds,
        n = Math.round(exact)
      if (n + tail === start.buffer.length && cache.read(start.take)) {
        const beat = { ...start, carry: exact - n }
        seek(beat)
        return beat
      }
    }
    if (!k || take < 0) {
      let id = take < 0 ? recordSet[opening ?? part][0] : next
      // Skip a corrupt source and keep the current audio running while
      // its replacement decodes. The mixer never waits for the decoder.
      id = healthyTake(id, cache.bad)
      const b = cache.read(id)
      if (b) {
        take = id
        clip = b
      } else {
        cache.load(id)
        if (!clip) return
      }
      const phrase = recordOrder.indexOf(take)
      next = recordOrder[(phrase + 1) % recordOrder.length]
    }
    // Touch the next take once per beat. A late practice decode can
    // evict it, and a rejection can settle after the first downbeat.
    if (cache.bad.has(next)) next = healthyTake(next, cache.bad)
    cache.load(next)
    if (!clip) {
      clip = cache.read(take)
      if (!clip) {
        cache.load(take)
        return
      }
    }
    const bias = recordSet[part],
      push = clamp(line.thrust + 0.63 * line.boost + 0.19 * line.flow)
    const target = [bias[1], bias[2], bias[3] * (1 + 0.092 * push), bias[4] * (1 + 0.135 * push)]
    const prev = faders || target
    faders = target.map((v, j) => mix(prev[j], v, 0.375))
    const gains = recordTrim[recordPassage(take)]
    const levels = prev.map((v, j) => gains[j] * v)
    const a = clip.getChannelData(0),
      b = clip.getChannelData(1)
    const group = recordVolume(take),
      { bpm, frames: layer } = recordGrid[group]
    const recordBeat = (recordRate * 60) / bpm
    const pos = Math.round(k * recordBeat),
      n = Math.round((k + 1) * recordBeat) - pos
    const from = pos + recordHead
    const [kit, bass, guitar, synth] = levels
    const dk = (gains[0] * faders[0] - kit) / n,
      db = (gains[1] * faders[1] - bass) / n
    const dg = (gains[2] * faders[2] - guitar) / n,
      ds = (gains[3] * faders[3] - synth) / n
    for (let j = 0; j < n + tail; j++) {
      const t = from + j,
        h = min(n, j)
      const centre = a[t] * (kit + dk * h) + b[t] * (bass + db * h),
        g = guitar + dg * h,
        s = synth + ds * h
      left[j] = centre + a[t + layer] * g + a[t + 2 * layer] * s
      right[j] = centre + b[t + layer] * g + b[t + 2 * layer] * s
    }
    // Ease in an already ringing note at the launch. Leave the drum
    // attack and bass in place, including when starting in practice.
    if (!i)
      for (let j = 0; j < n * 0.63; j++) {
        const t = from + j,
          band = a[t] * kit + b[t] * bass,
          e = 0.33 + 0.67 * step(0, n * 0.63, j)
        left[j] = mix(band, left[j], e)
        right[j] = mix(band, right[j], e)
      }
    const exact = recordRate * seconds + carry,
      m = Math.round(exact)
    carry = exact - m
    const buffer = ctx.createBuffer(2, m + tail, recordRate)
    const l = buffer.getChannelData(0),
      r = buffer.getChannelData(1)
    stretchBeat(left, right, 0, n, l.subarray(0, m), r.subarray(0, m), stretchWork)
    // Overlap the unmodified edges for 4.5 ms. This also covers sub-frame
    // start rounding as the device resamples to 44.1 or 48 kHz.
    for (let j = 0; j < tail; j++) {
      const u = step(0, tail, j)
      l[j] *= u
      r[j] *= u
      l[m + j] = left[n + j] * (1 - u)
      r[m + j] = right[n + j] * (1 - u)
    }
    return {
      buffer,
      take,
      part,
      faders,
      carry,
      next,
      span: m / recordRate,
      chord: +recordChanges[take][k >> 2],
      tick: i,
      stereo: true,
      level: 0.644,
      pitch: 1,
      side: 0
    }
  }
  return { render, seek }
}
