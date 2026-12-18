const fs=require('fs'),path=require('path'),acorn=require('acorn'),globals=require('globals')

const dist=path.join(__dirname,'dist')
const order=[...fs.readFileSync(path.join(dist,'index.html'),'utf8').matchAll(/<script src="(\w+\.js)"><\/script>/g)].map(m=>m[1])
const names=pattern=>{
 if(!pattern)return[]
 if(pattern.type==='Identifier')return[pattern.name]
 if(pattern.type==='ObjectPattern')return pattern.properties.flatMap(p=>names(p.type==='RestElement'?p.argument:p.value))
 if(pattern.type==='ArrayPattern')return pattern.elements.flatMap(names)
 if(pattern.type==='AssignmentPattern')return names(pattern.left)
 if(pattern.type==='RestElement')return names(pattern.argument)
 return[]
}
// Game files are modules: each may use only what it imports and the names of the scripts that stay
// classic, the OpenGame SDK, the generated stem bank and shared.js.
const classic=['opengame.js','stemBank.js','shared.js'],classicNames={}
for(const file of classic){
 const ast=acorn.parse(fs.readFileSync(path.join(dist,file),'utf8'),{ecmaVersion:'latest',sourceType:'script'})
 for(const node of ast.body){
  if(node.type==='FunctionDeclaration'||node.type==='ClassDeclaration')classicNames[node.id.name]='writable'
  if(node.type==='VariableDeclaration')for(const d of node.declarations)for(const n of names(d.id))classicNames[n]=node.kind==='const'?'readonly':'writable'
 }
}

module.exports=[
 {ignores:classic.map(f=>'dist/'+f)},
 {
  files:order.filter(f=>!classic.includes(f)).map(f=>'dist/'+f),
  languageOptions:{ecmaVersion:'latest',sourceType:'module',globals:{...globals.browser,...classicNames,OpenGame:'readonly'}},
  rules:{'no-undef':'error'}
 }
]
