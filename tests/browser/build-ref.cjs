#!/usr/bin/env node
const fs=require('fs'),os=require('os'),path=require('path')
const {execFileSync}=require('child_process')

const [ref,target]=process.argv.slice(2)
if(!ref||ref==='--help'||ref==='-h'){
 console.error(`Usage: node tests/browser/build-ref.cjs <git ref> [<out.html>]

Checks the ref out into a temporary git worktree, runs that ref's own
build.py and prints the path of the built HTML (default: a temp dir).`)
 process.exit(ref?0:2)
}
const git=(...args)=>execFileSync('git',args,{cwd:__dirname,encoding:'utf8',stdio:['ignore','pipe','inherit']}).trim()
let commit
try{commit=git('rev-parse','--verify','--quiet',ref+'^{commit}')}
catch{console.error(`Unknown git ref: ${ref}`);process.exit(2)}
const root=git('rev-parse','--show-toplevel')
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'wildshift-'+ref.replace(/[^\w.-]/g,'_')+'-'))
const tree=path.join(temp,'tree')
const out=path.resolve(target||path.join(temp,'Wildshift.html'))
git('-C',root,'worktree','add','--detach','--quiet',tree,commit)
try{
 execFileSync('python3',['build.py'],{cwd:tree,stdio:['ignore',2,2]})
 fs.copyFileSync(path.join(tree,'Wildshift.html'),out)
}finally{
 git('-C',root,'worktree','remove','--force',tree)
 if(target)fs.rmSync(temp,{recursive:true,force:true})
}
console.error(`Built ${ref} (${commit.slice(0,12)})`)
console.log(out)
