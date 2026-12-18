'use strict'
// The same stripping of import and export that build.py applies before it inlines a game script.
const imports=/^import \{[^}]*\} from '\.\/\w+\.js'\n/gm
const exports_=/^export (?=(?:async )?function |const |let |class )/gm
function erase(code,name){
 const out=code.replace(imports,'').replace(exports_,'')
 if(/^(import|export)\b/m.test(out))throw Error('Unsupported import or export form in '+name)
 return out
}
module.exports={erase}
