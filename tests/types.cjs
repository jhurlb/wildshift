#!/usr/bin/env node
'use strict'
// TypeScript checks the game's JavaScript without strict mode or type annotations. The findings that
// existed when the check was added are recorded in types-baseline.txt, and only new ones fail.
const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process')
const root=path.join(__dirname,'..'),file=path.join(__dirname,'types-baseline.txt')
const r=spawnSync(path.join(root,'node_modules/.bin/tsc'),['-p',root,'--pretty','false'],{cwd:root,encoding:'utf8'})
if(r.error)throw r.error
const found=new Map()
for(const line of r.stdout.split('\n')){
 const m=line.match(/^(.+?)\(\d+,\d+\): error (TS\d+): (.*)$/)
 if(m){const k=m[1]+' '+m[2]+' '+m[3];found.set(k,(found.get(k)||0)+1)}
 else if(line.trim()&&!/^\s/.test(line)){console.error(r.stdout);process.exit(2)}
}
const text=[...found].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,n])=>n+' '+k).join('\n')+'\n'
if(process.argv[2]==='--update'){fs.writeFileSync(file,text);console.log('Recorded '+[...found.values()].reduce((a,b)=>a+b,0)+' findings.');process.exit(0)}
const known=new Map(fs.readFileSync(file,'utf8').split('\n').filter(Boolean).map(l=>{const i=l.indexOf(' ');return [l.slice(i+1),+l.slice(0,i)]}))
let bad=0
for(const [k,n] of found)if(n>(known.get(k)||0)){console.error('new: '+k+(n>1?' ('+n+' times)':''));bad++}
for(const [k,n] of known)if((found.get(k)||0)<n){console.error('gone: '+k+' (run node tests/types.cjs --update)');bad++}
if(bad)process.exit(1)
