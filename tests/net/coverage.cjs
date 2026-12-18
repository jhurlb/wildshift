#!/usr/bin/env node
'use strict'
const fs=require('node:fs')
const os=require('node:os')
const path=require('node:path')
const {spawnSync}=require('node:child_process')
const {readBuild}=require('./loader.cjs')
const {sourceLines}=require('./erase.cjs')
const {DEFAULTS}=require('./host.cjs')

const root=path.resolve(__dirname,'../..')
const help=`Function and branch coverage of the game code exercised by the replay corpus.

Usage: node tests/net/coverage.cjs [replays...] [options]

Runs the replays under V8 coverage (NODE_V8_COVERAGE) with "run.cjs record" into a
scratch directory, maps the inline scripts of the build back to dist/*.js in
dist/index.html order, folds the audio worker's copies of game functions back onto
their source, and prints per-file function and branch coverage. With no replays,
every replay is used.

Options
  --build FILE       built game (default: Wildshift.html at the repo root)
  --jobs N           worker threads for the run (default 2)
  --from DIR         reuse raw V8 coverage files from an earlier --keep run
  --keep DIR         keep the raw V8 coverage files in DIR
  --functions N      list the N largest functions that never ran (default 25)
  --file NAME        list every function of one dist file that never ran
  --sort KEY         order files by branch (default), function or name
  --json FILE        also write the full report as JSON

Functions are counted when their body ran at least once. Branches are the arms of
if/else (an absent else counts as an arm), ?:, &&, ||, ??, logical assignments and
switch cases; an arm is covered when V8 block coverage saw it execute.`

function parse(argv){
 const o={_:[]};
 for(let i=0;i<argv.length;i++){
  const a=argv[i];
  if(a==='--help'||a==='-h')o.help=true;
  else if(a.startsWith('--')){const v=argv[++i];if(v===undefined)throw Error('missing value for '+a);o[a.slice(2)]=v}
  else o._.push(a)
 }
 return o
}

// Node bundles acorn; reach it through --expose-internals unless a copy is installed.
function acorn(){
 try{return require('acorn')}catch{}
 return require('internal/deps/acorn/acorn/dist/acorn')
}

function scriptNames(){
 const html=fs.readFileSync(path.join(root,'dist/index.html'),'utf8');
 return [...html.matchAll(/<script src="(\w+\.js)"><\/script>/g)].map(m=>m[1])
}

function collect(o,build){
 const dir=o.from?path.resolve(o.from):o.keep?path.resolve(o.keep):fs.mkdtempSync(path.join(os.tmpdir(),'wildshift-cov-'));
 if(!o.from){
  fs.mkdirSync(dir,{recursive:true});
  for(const f of fs.readdirSync(dir))if(f.startsWith('coverage-'))fs.rmSync(path.join(dir,f));
  // Hashes go to a scratch directory: this run measures, it does not compare.
  const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'wildshift-cov-hashes-'));
  const args=[path.join(__dirname,'run.cjs'),'record',...o._,'--build',build,'--jobs',String(o.jobs||2),'--expected',scratch];
  const t0=Date.now();
  const r=spawnSync(process.execPath,args,{stdio:['ignore','inherit','inherit'],env:{...process.env,NODE_V8_COVERAGE:dir}});
  fs.rmSync(scratch,{recursive:true,force:true});
  console.log('corpus ran under coverage in '+((Date.now()-t0)/1000).toFixed(1)+' s'+(r.status?' (exit '+r.status+')':''));
 }
 const files=fs.readdirSync(dir).filter(f=>f.startsWith('coverage-')&&f.endsWith('.json')).map(f=>path.join(dir,f));
 if(!files.length)throw Error('no V8 coverage files in '+dir);
 return {dir,files,temporary:!o.from&&!o.keep}
}

// Ranges nest, so painting outer before inner leaves each offset with the
// count of its innermost range, which is V8's own reading of block coverage.
function paint(acc,ranges,shift=0){
 ranges.sort((a,b)=>a.startOffset-b.startOffset||b.endOffset-a.endOffset);
 const from=Math.max(0,ranges[0].startOffset+shift),to=Math.min(acc.length,ranges[0].endOffset+shift);
 const here=new Float64Array(to-from);
 for(const r of ranges)here.fill(r.count,Math.max(0,r.startOffset+shift-from),Math.min(r.endOffset+shift,to)-from);
 for(let i=0;i<here.length;i++)acc[from+i]+=here[i]
}
// The audio worker runs functions copied from the game scripts with
// Function.prototype.toString, so each copy maps back by name and length.
function workerRanges(entry,declarations){
 const out=[];
 for(const f of entry.functions){
  const d=declarations.get(f.functionName),r=f.ranges[0];
  if(!d||r.endOffset-r.startOffset!==d.end-d.start)continue;
  const inside=entry.functions.flatMap(g=>g.ranges).filter(q=>q.startOffset>=r.startOffset&&q.endOffset<=r.endOffset);
  out.push({script:d.script,ranges:inside,shift:d.start-r.startOffset})
 }
 return out
}

function parseScript(code,parser){return parser.parse(code,{ecmaVersion:'latest',sourceType:'script',allowHashBang:true,allowReturnOutsideFunction:true})}
function analyse(code,ast,counts){
 const lineStarts=[0];
 for(let i=0;i<code.length;i++)if(code.charCodeAt(i)===10)lineStarts.push(i+1);
 const lineOf=off=>{let lo=0,hi=lineStarts.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(lineStarts[m]<=off)lo=m;else hi=m-1}return lo};
 const at=off=>counts[off]||0;
 const functions=[],branches=[];
 const arm=(node,kind,taken)=>branches.push({kind,line:lineOf(node.start),taken});
 function nameOf(node,parent,key){
  if(node.id?.name)return node.id.name;
  if(parent?.type==='VariableDeclarator'&&parent.id.type==='Identifier')return parent.id.name;
  if(parent?.type==='Property'||parent?.type==='MethodDefinition')return parent.key.name??String(parent.key.value);
  if(parent?.type==='AssignmentExpression')return code.slice(parent.left.start,parent.left.end);
  if(parent?.type==='CallExpression'&&key==='arguments'){
   const callee=code.slice(parent.callee.start,parent.callee.end);
   return '('+(callee.length>40?callee.slice(0,40)+'…':callee)+' callback)'
  }
  return '(anonymous)'
 }
 function visit(node,parent,key,owner){
  if(!node||typeof node.type!=='string')return;
  let scope=owner;
  switch(node.type){
   case 'FunctionDeclaration':case 'FunctionExpression':case 'ArrowFunctionExpression':{
    const name=nameOf(node,parent,key);
    scope=(owner?owner+' > ':'')+name;
    functions.push({name:scope,line:lineOf(node.start),lines:lineOf(node.end)-lineOf(node.start)+1,calls:at(node.body.start)});
    break
   }
   case 'IfStatement':
    arm(node.consequent,'if',at(node.consequent.start)>0);
    if(node.alternate)arm(node.alternate,'else',at(node.alternate.start)>0);
    else arm(node,'else (implicit)',at(node.start)>at(node.consequent.start));
    break;
   case 'ConditionalExpression':
    arm(node.consequent,'?',at(node.consequent.start)>0);
    arm(node.alternate,':',at(node.alternate.start)>0);
    break;
   case 'LogicalExpression':
    arm(node.right,node.operator+' right',at(node.right.start)>0);
    arm(node,node.operator+' short',at(node.start)>at(node.right.start));
    break;
   case 'AssignmentExpression':
    if(['&&=','||=','??='].includes(node.operator)){
     arm(node.right,node.operator+' assign',at(node.right.start)>0);
     arm(node,node.operator+' keep',at(node.start)>at(node.right.start))
    }
    break;
   case 'SwitchCase':
    if(node.consequent.length)arm(node,node.test?'case':'default',at(node.consequent[0].start)>0);
    break
  }
  for(const k of Object.keys(node)){
   if(k==='type'||k==='start'||k==='end')continue;
   const v=node[k];
   if(Array.isArray(v)){for(const c of v)if(c&&typeof c.type==='string')visit(c,node,k,scope)}
   else if(v&&typeof v.type==='string')visit(v,node,k,scope)
  }
 }
 visit(ast,null,null,'');
 return {functions,branches}
}

function report(o){
 const build=path.resolve(o.build||path.join(root,'Wildshift.html'));
 const parser=acorn();
 const {scripts}=readBuild(build);
 const game=scripts.filter(s=>!s.sdk),names=scriptNames().filter(n=>n!=='opengame.js');
 if(game.length!==names.length)throw Error('build has '+game.length+' game scripts, dist/index.html lists '+names.length+'; rebuild with python3 build.py');
 const byLength=new Map();
 game.forEach((s,i)=>{const k=s.source.length;if(!byLength.has(k))byLength.set(k,[]);byLength.get(k).push(i)});
 const asts=game.map(s=>parseScript(s.source,parser)),declarations=new Map();
 asts.forEach((ast,i)=>{for(const n of ast.body)if(n.type==='FunctionDeclaration')declarations.set(n.id.name,{script:i,start:n.start,end:n.end})});
 const counts=game.map(s=>new Float64Array(s.source.length));
 const {dir,files,temporary}=collect(o,build);
 let entries=0;
 for(const file of files){
  const data=JSON.parse(fs.readFileSync(file,'utf8'));
  for(const s of data.result){
   if(!s.functions.length)continue;
   if(/^worker#\d+$/.test(s.url)){
    for(const w of workerRanges(s,declarations)){paint(counts[w.script],w.ranges,w.shift);entries++}
    continue
   }
   if(s.url!==DEFAULTS.url)continue;
   const top=s.functions.find(f=>f.ranges[0].startOffset===0);
   const candidates=top&&byLength.get(top.ranges[0].endOffset);
   if(!candidates)continue;
   // Equal lengths are told apart by the first function's text.
   const pick=candidates.length===1?candidates[0]:candidates.find(i=>s.functions.every(f=>!f.functionName||game[i].source.slice(f.ranges[0].startOffset,f.ranges[0].endOffset).includes(f.functionName)));
   if(pick===undefined)continue;
   paint(counts[pick],s.functions.flatMap(f=>f.ranges));entries++
  }
 }
 if(temporary)fs.rmSync(dir,{recursive:true,force:true});
 if(!entries)throw Error('no coverage entries for '+DEFAULTS.url+' in '+dir);
 const rows=game.map((s,i)=>{
  // The build wraps each file as <script>\n{code}\n</script>, so the leading newline makes line numbers count from 1.
  const {functions,branches}=analyse(s.source,asts[i],counts[i]);
  const line=sourceLines(fs.readFileSync(path.join(root,'dist',names[i]),'utf8'));
  for(const f of functions){f.lines=line[f.line+f.lines-1]-line[f.line]+1;f.line=line[f.line]}
  for(const b of branches)b.line=line[b.line];
  const fnHit=functions.filter(f=>f.calls>0).length,brHit=branches.filter(b=>b.taken).length;
  return {file:names[i],functions:functions.length,functionsHit:fnHit,branches:branches.length,branchesHit:brHit,
   fnPct:functions.length?100*fnHit/functions.length:100,brPct:branches.length?100*brHit/branches.length:100,detail:{functions,branches}}
 });
 const sum=k=>rows.reduce((n,r)=>n+r[k],0);
 const total={functions:sum('functions'),functionsHit:sum('functionsHit'),branches:sum('branches'),branchesHit:sum('branchesHit')};
 const pct=(a,b)=>(b?100*a/b:100).toFixed(1).padStart(5)+'%';
 const key=o.sort==='name'?(a,b)=>a.file.localeCompare(b.file):o.sort==='function'?(a,b)=>a.fnPct-b.fnPct:(a,b)=>a.brPct-b.brPct||a.fnPct-b.fnPct;
 console.log('\n'+'file'.padEnd(26)+'functions'.padStart(17)+'branches'.padStart(19));
 for(const r of [...rows].sort(key))
  console.log(r.file.padEnd(26)+(r.functionsHit+'/'+r.functions).padStart(10)+' '+pct(r.functionsHit,r.functions)+(r.branchesHit+'/'+r.branches).padStart(12)+' '+pct(r.branchesHit,r.branches));
 console.log('ALL'.padEnd(26)+(total.functionsHit+'/'+total.functions).padStart(10)+' '+pct(total.functionsHit,total.functions)+(total.branchesHit+'/'+total.branches).padStart(12)+' '+pct(total.branchesHit,total.branches));
 const missed=rows.flatMap(r=>r.detail.functions.filter(f=>!f.calls).map(f=>({...f,file:r.file})));
 const n=o.functions===undefined?25:+o.functions;
 if(n>0){
  console.log('\nlargest functions that never ran');
  for(const f of missed.sort((a,b)=>b.lines-a.lines).slice(0,n))console.log('  '+(f.file+':'+f.line).padEnd(26)+String(f.lines).padStart(5)+' lines  '+f.name)
 }
 if(o.file){
  const r=rows.find(r=>r.file===o.file||r.file===o.file+'.js');
  if(!r)throw Error('no dist file '+o.file);
  console.log('\nfunctions in '+r.file+' that never ran');
  for(const f of r.detail.functions.filter(f=>!f.calls))console.log('  '+String(f.line).padStart(5)+'  '+f.name+' ('+f.lines+' lines)');
  console.log('\nbranch arms in '+r.file+' that never ran');
  for(const b of r.detail.branches.filter(b=>!b.taken))console.log('  '+String(b.line).padStart(5)+'  '+b.kind)
 }
 if(o.json)fs.writeFileSync(o.json,JSON.stringify({build,total,files:rows.map(({detail,...r})=>({...r,missed:detail.functions.filter(f=>!f.calls).map(f=>({name:f.name,line:f.line,lines:f.lines}))}))},null,1)+'\n');
 return 0
}

function main(){
 const o=parse(process.argv.slice(2));
 if(o.help){console.log(help);return 0}
 try{acorn()}catch{
  if(process.execArgv.includes('--expose-internals'))throw Error('no JavaScript parser: install acorn or use a Node that bundles it');
  return spawnSync(process.execPath,['--expose-internals',...process.execArgv,__filename,...process.argv.slice(2)],{stdio:'inherit'}).status??1
 }
 return report(o)
}

try{process.exitCode=main()}catch(e){console.error(e.message);process.exitCode=2}
