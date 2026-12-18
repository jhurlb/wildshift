'use strict'
// The same stripping of import and export that build.py applies before it inlines a game script.
const imports=/^import \{[^}]*\} from '\.\/\w+\.js'\n/gm
const exports_=/^export (?=(?:async )?function |const |let |class )/gm
function erase(code,name){
 const out=code.replace(imports,'').replace(exports_,'')
 if(/^(import|export)\b/m.test(out))throw Error('Unsupported import or export form in '+name)
 return out
}
// The source line of each line of the erased text, counted from 1, for reports that name a line.
function sourceLines(code){
 const removed=new Set(),lineAt=i=>code.slice(0,i).split('\n').length
 for(const m of code.matchAll(imports)){const first=lineAt(m.index);for(let k=0;k<m[0].split('\n').length-1;k++)removed.add(first+k)}
 const map=[0],total=code.split('\n').length
 for(let l=1;l<=total;l++)if(!removed.has(l))map.push(l)
 return map
}
module.exports={erase,sourceLines}
