#!/usr/bin/env node
const fs=require('fs'),path=require('path'),acorn=require('acorn')
const {execFileSync}=require('child_process')

const args=process.argv.slice(2)
if(!args.length||args[0]==='--help'){
 console.error(`Usage: node tests/same-code.cjs <git ref> [files...]

Compares each game script in dist/ with the same file at <git ref> and fails
unless both parse to the same syntax tree. Positions, comments and the spelling
of literals (quotes, number notation) are ignored; values, template text and
structure are not. With no files, every dist/*.js changed since <ref> is checked.`)
 process.exit(args.length?0:2)
}
const [ref,...only]=args
const root=path.join(__dirname,'..')
const git=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8',maxBuffer:1<<28})
const files=only.length?only:git('diff','--name-only',ref,'--','dist/*.js').split('\n').filter(Boolean)

const {erase}=require('./net/erase.cjs')
const tree=code=>strip(acorn.parse(erase(code,'a game script'),{ecmaVersion:'latest',sourceType:'script'}))
function strip(node){
 // A lone semicolon in a statement list is a no-op; formatting without semicolons adds them before ( and [.
 if(Array.isArray(node))return node.filter(n=>n?.type!=='EmptyStatement').map(strip)
 if(!node||typeof node!=='object')return node
 const out={}
 for(const k of Object.keys(node).sort()){
  if(k==='start'||k==='end'||k==='loc'||k==='range')continue
  if(k==='raw'&&node.type==='Literal')continue
  out[k]=strip(node[k])
 }
 return out
}
let bad=0
for(const file of files){
 let before
 try{before=git('show',ref+':'+file)}catch{console.log('new     '+file);continue}
 if(!fs.existsSync(path.join(root,file))){console.log('removed '+file);bad++;continue}
 const same=JSON.stringify(tree(before))===JSON.stringify(tree(fs.readFileSync(path.join(root,file),'utf8')))
 console.log((same?'same    ':'CHANGED ')+file)
 if(!same)bad++
}
if(bad){console.error(bad+' file(s) differ in syntax from '+ref);process.exit(1)}
console.error(files.length+' file(s) parse to the same syntax tree as '+ref)
