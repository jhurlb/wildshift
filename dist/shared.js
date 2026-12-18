'use strict'
// Variables that many files assign live in this classic script, because an ES import is read-only.
// Hot per-frame numbers stay plain variables instead of runState fields. The engine copies
// a number held in an object field on each read in unoptimised code, which made BMX frames
// 10% slower. speed and elapsed in game.js follow the same rule.
let D = 0,
  time = 0,
  trackY = 0
