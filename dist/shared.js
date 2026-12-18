'use strict'
// Variables that many files assign live in this classic script, because an ES import is read-only.
// Hot per-frame numbers stay plain variables instead of runState fields. The engine copies
// a number held in an object field on each read in unoptimised code, which made BMX frames
// 10% slower.
let D = 0,
  time = 0,
  trackY = 0,
  speed = 0,
  elapsed = 0
let occlusion = 0,
  layer = 1,
  animalPass = 0,
  suitLight = 0,
  laneSubject = 0
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]
let M = identity
let seed = 77
let used
let buildingBay = null,
  fractureFrames = null
let line
let runResult = null
let shieldTime = 0
