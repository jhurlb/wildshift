#!/usr/bin/env node
'use strict'
// Game files use import and export for tooling while the game still ships as classic scripts that
// share one global scope. This checks that the build strips exactly the module syntax a parser sees,
// and that every import names a declaration its file exports.
const fs=require('fs'),path=require('path'),acorn=require('acorn'),escope=require('eslint-scope')
const {erase}=require('./net/erase.cjs')
const dist=path.join(__dirname,'..','dist')
const order=[...fs.readFileSync(path.join(dist,'index.html'),'utf8').matchAll(/<script src="(\w+\.js)"><\/script>/g)].map(m=>m[1])
const classic=['opengame.js','stemBank.js','shared.js']
let bad=0
const fail=m=>{console.error(m);bad++}
const parse=(code,sourceType)=>acorn.parse(code,{ecmaVersion:'latest',sourceType,ranges:true})
const files=new Map()
for(const file of order){
 const code=fs.readFileSync(path.join(dist,file),'utf8'),module=/^(import|export)\b/m.test(code)
 const f={file,code,module,names:new Set(),exported:new Set()}
 let script
 try{script=parse(erase(code,file),'script')}catch(e){fail(e.message);continue}
 for(const v of escope.analyze(script,{ecmaVersion:2024,sourceType:'script'}).globalScope.variables)if(v.defs.length)f.names.add(v.name)
 if(module){
  if(classic.includes(file))fail(file+' stays a classic script')
  try{f.ast=parse(code,'module')}catch(e){fail(file+': '+e.message);continue}
  const cuts=[]
  for(const node of f.ast.body){
   if(node.type==='ImportDeclaration'){
    if(node.specifiers.some(s=>s.type!=='ImportSpecifier'||s.imported.name!==s.local.name))fail(file+': only plain named imports are supported')
    cuts.push([node.start,f.code[node.end]==='\n'?node.end+1:node.end])
   }else if(node.type==='ExportNamedDeclaration'&&node.declaration&&!node.source){
    cuts.push([node.start,node.declaration.start])
    const d=node.declaration
    if(d.id)f.exported.add(d.id.name)
    else for(const x of d.declarations)for(const v of escope.analyze(parse('let '+code.slice(x.id.start,x.id.end)+'=0','script'),{ecmaVersion:2024}).globalScope.variables)f.exported.add(v.name)
   }else if(/^Export/.test(node.type))fail(file+': only export before a declaration is supported')
  }
  let out='',at=0
  for(const [a,b] of cuts){out+=code.slice(at,a);at=b}
  if(erase(code,file)!==out+code.slice(at))fail(file+': the build would strip something other than the module syntax')
 }
 else if(!classic.includes(file))fail(file+' has no import or export, but every game file except '+classic.join(', ')+' is a module')
 files.set(file,f)
}
const owner=new Map()
for(const f of files.values())for(const n of f.names)owner.set(n,f.file)
for(const f of files.values()){
 if(!f.module||!f.ast)continue
 const scope=escope.analyze(f.ast,{ecmaVersion:2024,sourceType:'module'}).scopes.find(s=>s.type==='module')
 for(const node of f.ast.body){
  if(node.type!=='ImportDeclaration')continue
  const from=node.source.value.replace(/^\.\//,''),src=files.get(from)
  if(!src||classic.includes(from)){fail(f.file+': imports from '+node.source.value+', which is not a game module');continue}
  for(const s of node.specifiers){
   const n=s.imported.name
   if(!src.names.has(n))fail(f.file+': '+from+' declares no '+n)
   else if(src.module&&!src.exported.has(n))fail(f.file+': '+from+' does not export '+n)
  }
 }
 for(const v of scope.variables){
  if(!v.defs.some(d=>d.type==='ImportBinding'))continue
  if(!v.references.length)fail(f.file+': '+v.name+' is imported but never used')
  if(v.references.some(r=>r.isWrite()))fail(f.file+': '+v.name+' is imported and assigned, which a module cannot do')
 }
 for(const n of new Set(scope.through.map(r=>r.identifier.name))){
  const o=owner.get(n)
  if(o&&o!==f.file&&!classic.includes(o))fail(f.file+': uses '+n+' from '+o+' without importing it')
 }
}
if(bad)process.exit(1)
