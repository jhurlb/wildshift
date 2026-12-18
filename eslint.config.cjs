const fs=require('fs'),path=require('path'),acorn=require('acorn'),globals=require('globals')
const {erase}=require('./tests/net/erase.cjs')

const dist=path.join(__dirname,'dist')
const order=[...fs.readFileSync(path.join(dist,'index.html'),'utf8').matchAll(/<script src="(\w+\.js)"><\/script>/g)].map(m=>m[1])
const shared={}
const names=pattern=>{
 if(!pattern)return[]
 if(pattern.type==='Identifier')return[pattern.name]
 if(pattern.type==='ObjectPattern')return pattern.properties.flatMap(p=>names(p.type==='RestElement'?p.argument:p.value))
 if(pattern.type==='ArrayPattern')return pattern.elements.flatMap(names)
 if(pattern.type==='AssignmentPattern')return names(pattern.left)
 if(pattern.type==='RestElement')return names(pattern.argument)
 return[]
}
// Every game script shares one global scope at run time. A file without import or export may use any
// top-level name declared in another file. A file with either may use only what it imports and the
// names of the scripts that stay classic: the OpenGame SDK, the generated stem bank and shared.js.
const classic=['opengame.js','stemBank.js','shared.js'],classicNames={},source={}
for(const file of order){
 source[file]=fs.readFileSync(path.join(dist,file),'utf8')
 const ast=acorn.parse(erase(source[file],file),{ecmaVersion:'latest',sourceType:'script'})
 for(const node of ast.body){
  const add=(n,v)=>{shared[n]=v;if(classic.includes(file))classicNames[n]=v}
  if(node.type==='FunctionDeclaration'||node.type==='ClassDeclaration')add(node.id.name,'writable')
  if(node.type==='VariableDeclaration')for(const d of node.declarations)for(const n of names(d.id))add(n,node.kind==='const'?'readonly':'writable')
 }
}
const game=order.filter(f=>!classic.includes(f)).map(f=>'dist/'+f)
const closed=order.filter(f=>/^(import|export)\b/m.test(source[f])).map(f=>'dist/'+f)

const open=game.filter(f=>!closed.includes(f))
const rules={'no-undef':'error'}

module.exports=[
 {ignores:classic.map(f=>'dist/'+f)},
 ...(open.length?[{files:open,languageOptions:{ecmaVersion:'latest',sourceType:'script',globals:{...globals.browser,...shared,OpenGame:'readonly'}},rules}]:[]),
 ...(closed.length?[{files:closed,languageOptions:{ecmaVersion:'latest',sourceType:'module',globals:{...globals.browser,...classicNames,OpenGame:'readonly'}},rules}]:[])
]
