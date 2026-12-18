'use strict'
// The gameplay suite is one program split into chapters by area. They run in file order as a single
// function, so every chapter shares the game, the mocks and each top-level name exactly as when the
// suite was one file.
const fs=require('fs'),path=require('path'),vm=require('vm')
const dir=path.join(__dirname,'gameplay')
const chapters=fs.readdirSync(dir).filter(f=>/^\d\d-.*\.cjs$/.test(f)).sort().map(f=>({file:path.join(dir,f),text:fs.readFileSync(path.join(dir,f),'utf8')}))
const program=path.join(dir,'program.cjs')
let first=1
for(const c of chapters){c.first=first;first+=c.text.split('\n').length-1}
// Errors name the concatenated program, so map each line back to its chapter file.
const place=(line,column)=>{const c=chapters.findLast(c=>c.first<=line);return c.file+':'+(line-c.first+1)+':'+column}
const relabel=e=>{if(e&&typeof e.stack==='string')e.stack=e.stack.split(program+':').map((p,i)=>i?p.replace(/^(\d+):(\d+)/,(_,l,c)=>place(+l,c)):p).join('');return e}
process.on('uncaughtException',e=>{throw relabel(e)})
const run=vm.compileFunction(chapters.map(c=>c.text).join(''),['exports','require','module','__filename','__dirname'],{filename:program})
try{run.call(module.exports,module.exports,require,module,__filename,__dirname)}catch(e){throw relabel(e)}
