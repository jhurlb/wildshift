const fs=require('fs'),path=require('path'),acorn=require('acorn'),globals=require('globals')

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
// Every game script shares one global scope, so each file may use any top-level name declared in another.
for(const file of order){
 const ast=acorn.parse(fs.readFileSync(path.join(dist,file),'utf8'),{ecmaVersion:'latest',sourceType:'script'})
 for(const node of ast.body){
  if(node.type==='FunctionDeclaration'||node.type==='ClassDeclaration')shared[node.id.name]='writable'
  if(node.type==='VariableDeclaration')for(const d of node.declarations)for(const n of names(d.id))shared[n]=node.kind==='const'?'readonly':'writable'
 }
}

module.exports=[
 {
  files:['dist/**/*.js'],
  ignores:['dist/opengame.js','dist/stemBank.js'],
  languageOptions:{
   ecmaVersion:'latest',
   sourceType:'script',
   globals:{...globals.browser,...shared,OpenGame:'readonly'}
  },
  rules:{
   'no-undef':'error'
  }
 }
]
