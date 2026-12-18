#!/usr/bin/env node
'use strict'
// Checks that build.py's line-based stripping of import and export removes exactly the module
// syntax a parser sees, so a template literal can never be altered by the build.
const fs=require('fs'),path=require('path'),acorn=require('acorn')
const {erase}=require('./net/erase.cjs')
const dist=path.join(__dirname,'..','dist')
const order=[...fs.readFileSync(path.join(dist,'index.html'),'utf8').matchAll(/<script src="(\w+\.js)"><\/script>/g)].map(m=>m[1])
let bad=0
const fail=m=>{console.error(m);bad++}
for(const file of order){
 const code=fs.readFileSync(path.join(dist,file),'utf8')
 if(!/^(import|export)\b/m.test(code))continue
 let ast
 try{ast=acorn.parse(code,{ecmaVersion:'latest',sourceType:'module'})}catch(e){fail(file+': '+e.message);continue}
 const cuts=[]
 for(const node of ast.body){
  if(node.type==='ImportDeclaration'){
   if(node.specifiers.some(s=>s.type!=='ImportSpecifier'))fail(file+': only named imports are supported')
   cuts.push([node.start,code[node.end]==='\n'?node.end+1:node.end])
  }else if(node.type==='ExportNamedDeclaration'&&node.declaration&&!node.source)cuts.push([node.start,node.declaration.start])
  else if(/^Export/.test(node.type))fail(file+': only export before a declaration is supported')
 }
 let out='',at=0
 for(const [a,b] of cuts){out+=code.slice(at,a);at=b}
 out+=code.slice(at)
 let erased
 try{erased=erase(code,file)}catch(e){fail(e.message);continue}
 if(erased!==out)fail(file+': the build would strip something other than the module syntax')
}
if(bad)process.exit(1)
