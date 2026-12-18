#!/usr/bin/env node
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const zlib=require('node:zlib')
const crypto=require('node:crypto')
const {fork}=require('node:child_process')
const {erase,sourceLines}=require('./erase.cjs')
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads')

const root=path.resolve(__dirname,'../..')
const KINDS=['num-bit','num-rel','cmp-boundary','cmp-flip','arith','logic','stmt-del','stmt-swap','random','string','negate','index']
const TIER1=['game','lines','route','stages','jumps','boost','landings','motion','rider','deflection','traffic','pickups','records','rewind']
const TIER2=['air','coastAir','frontierAir','handling','ledger','shields','frontier','frontierEvents','derailment','weather','impacts','dynamics','interface','*Deflection','*Falls']
// stemBank.js is 11 MB of sample data and the harness never runs the OpenGame
// SDK, so neither is mutated unless named explicitly.
const NEVER_BY_DEFAULT=['stemBank.js','opengame.js']
const HARNESS=['host','hash','dom','webgl','audio','loader','moved','replay','compare'].map(n=>n+'.cjs')

const help=`Wildshift mutation testing for the no-gameplay-change net.

Makes small deliberate changes to dist/*.js, builds each mutant in memory,
replays the corpus against the recorded baseline and stops at the first
divergence. Survivors show where the net is blind.

Usage: node tests/net/mutate.cjs [run|list|show <id>] [replays...] [options]

Commands
  run (default)  sample, run and report mutants
  list           count candidate mutants by file and kind, show the sample
  show <id>      print one mutant and write <out>/html/<id>.html for
                 node tests/net/run.cjs check --build <that> --against <build>

Options
  --build FILE        unmutated build (default Wildshift.html; run python3 build.py)
  --dist DIR          game sources the build was made from (default dist)
  --replays DIR       replay directory (default tests/net/replays); replay
                      arguments select files or names in it
  --projection FILE   state projection (default tests/net/projection.cjs)
  --files GLOBS       comma-separated globs over dist file names, or the sets
                      "gameplay" (default) and "all"
  --kinds LIST        comma-separated subset of: ${KINDS.join(', ')}
  --sample N          mutants in total (default 100), spread over files by
                      priority (simulation files weigh 3, others 1) and
                      round-robin over kinds within a file
  --per-file N        exactly N per file instead of --sample
  --seed S            sampling seed (default 1)
  --only IDS          comma-separated mutant ids, ignores sampling
  --jobs N            worker threads (default 2)
  --out DIR           report folder (default tests/net/mutants)
  --cache DIR         baseline frames and coverage (default tests/net/mutants/cache)
  --resume            keep results already in <out>/results.jsonl for this
                      build, corpus and sample
  --no-prune          also run mutants whose code no replay executed, and run
                      every replay instead of only those that executed the code
  --verify            check the unmutated build on every replay before starting
  --timeout-factor F  per-replay budget in multiples of the recorded run (default 3,
                      at least 60 s)
  --stall S           seconds without a finished frame before a worker is
                      replaced and its mutant counted as a timeout (default 45)
  --json              print the summary as JSON

Statuses
  killed    a replay diverged from the baseline
  crashed   the mutant failed while loading (counted as killed, listed apart)
  timeout   the mutant exceeded its time budget (counted as killed)
  error     the worker process died, e.g. out of memory (not counted; --resume runs it again)
  survived  every replay that executed the mutated code matched the baseline

The first run of a build and corpus records baseline frames and V8 block
coverage per replay into the cache folder. Survivors are split into executed code
(a blind spot or an equivalent mutant) and unexecuted code (a corpus gap).
`

function sha(s,n=40){return crypto.createHash('sha1').update(s).digest('hex').slice(0,n)}
function rng(seed){let a=seed>>>0;return ()=>{a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
function shuffle(list,rand){for(let i=list.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list}
function clip(s,n=70){s=s.replace(/\s+/g,' ').trim();return s.length>n?s.slice(0,n-1)+'…':s}
function errText(e){return e?.name?e.name+': '+e.message:String(e)}

// Coverage ranges from V8 nest; the innermost range holding an offset
// carries its count.
function flatten(ranges){
 ranges=ranges.filter(r=>r[1]>r[0]).sort((a,b)=>a[0]-b[0]||b[1]-a[1]);
 const pts=[...new Set(ranges.flatMap(r=>[r[0],r[1]]))].sort((a,b)=>a-b),out=[];
 let stack=[],k=0;
 for(let i=0;i<pts.length-1;i++){
  const p=pts[i];
  stack=stack.filter(r=>r[1]>p);
  while(k<ranges.length&&ranges[k][0]===p)stack.push(ranges[k++]);
  const c=stack.length?stack[stack.length-1][2]:0;
  if(!c)continue;
  const last=out[out.length-1];
  if(last&&last[1]===p&&last[2]===c)last[1]=pts[i+1];else out.push([p,pts[i+1],c])
 }
 return out
}
function sumSegments(lists){
 const ev=[];
 for(const l of lists)for(const [s,e,c] of l){ev.push([s,c]);ev.push([e,-c])}
 ev.sort((a,b)=>a[0]-b[0]);
 const out=[];let cur=0;
 for(let i=0;i<ev.length;i++){
  cur+=ev[i][1];
  const p=ev[i][0],q=ev[i+1]?.[0];
  if(q===undefined||q===p||cur<=0)continue;
  const last=out[out.length-1];
  if(last&&last[1]===p&&last[2]===cur)last[1]=q;else out.push([p,q,cur])
 }
 return out
}
function countAt(segs,o){
 if(!segs)return 0;
 let lo=0,hi=segs.length-1,hit=-1;
 while(lo<=hi){const m=lo+hi>>1;if(segs[m][0]<=o){hit=m;lo=m+1}else hi=m-1}
 return hit>=0&&o<segs[hit][1]?segs[hit][2]:0
}

/* ---------- mutant generation ---------- */

function parse(src){return require('acorn').parse(src,{ecmaVersion:'latest',sourceType:'script',locations:true,allowHashBang:true})}
function link(ast){
 const all=[];
 const visit=(n,parent,key)=>{
  Object.defineProperty(n,'parent',{value:parent,enumerable:false,writable:true});
  Object.defineProperty(n,'key',{value:key,enumerable:false,writable:true});
  all.push(n);
  for(const k of Object.keys(n)){
   if(k==='loc')continue;
   const v=n[k];
   if(Array.isArray(v)){for(const c of v)if(c&&typeof c.type==='string')visit(c,n,k)}
   else if(v&&typeof v.type==='string')visit(v,n,k)
  }
 };
 visit(ast,null,null);
 return all
}

const BITWISE=new Set(['|','&','^','<<','>>','>>>','|=','&=','^=','<<=','>>=','>>>='])
const SHIFT=new Set(['<<','>>','>>>','<<=','>>=','>>>='])
const BOUNDARY={'<':'<=','<=':'<','>':'>=','>=':'>'}
const FLIP={'<':'>','>':'<','<=':'>=','>=':'<=','===':'!==','!==':'===','==':'!=','!=':'=='}
const ARITH={'+':'-','-':'+','*':'/','/':'*','%':'*'}
const ARITH_ASSIGN={'+=':'-=','-=':'+=','*=':'/=','/=':'*='}
const EQUALITY=new Set(['===','!==','==','!='])

function flipLsb(v){const f=new Float64Array([v]),u=new BigUint64Array(f.buffer);u[0]^=1n;return f[0]}
function isStringy(n){return n.type==='Literal'&&typeof n.value==='string'||n.type==='TemplateLiteral'||n.type==='BinaryExpression'&&n.operator==='+'&&(isStringy(n.left)||isStringy(n.right))}
function keyName(n){
 if(n.type==='Identifier')return n.name;
 if(n.type==='MemberExpression')return n.computed?(n.property.type==='Literal'?String(n.property.value):null):n.property.name;
 if(n.type==='UnaryExpression'&&n.operator==='typeof')return 'typeof';
 return null
}
function stringLiteral(n){return n&&n.type==='Literal'&&typeof n.value==='string'}
function quote(v,q){return q==='"'?JSON.stringify(v):q+v.replace(/\\/g,'\\\\').replace(new RegExp(q,'g'),'\\'+q)+q}

function discarded(n){
 const p=n.parent;
 if(!p)return false;
 if(p.type==='ExpressionStatement')return true;
 if(p.type==='SequenceExpression')return p.expressions[p.expressions.length-1]!==n||discarded(p);
 if(p.type==='LogicalExpression'&&p.right===n)return discarded(p);
 if(p.type==='ConditionalExpression'&&p.test!==n)return discarded(p);
 if(p.type==='ForStatement'&&(p.update===n||p.init===n))return true;
 return false
}

function effects(node){
 const reads=new Set(),writes=new Set();let opaque=false;
 const target=t=>{
  if(t.type==='Identifier')return 'v:'+t.name;
  if(t.type==='MemberExpression'){visit(t.object);if(t.computed){visit(t.property);return 'p:[]'}return 'p:'+t.property.name}
  opaque=true;return null
 };
 const visit=n=>{
  if(!n||opaque)return;
  switch(n.type){
   case 'CallExpression':case 'NewExpression':case 'TaggedTemplateExpression':case 'AwaitExpression':case 'YieldExpression':case 'ImportExpression':
   case 'FunctionExpression':case 'ArrowFunctionExpression':case 'ClassExpression':opaque=true;return;
   case 'AssignmentExpression':{const k=target(n.left);if(k){writes.add(k);if(n.operator!=='=')reads.add(k)}visit(n.right);return}
   case 'UpdateExpression':{const k=target(n.argument);if(k){writes.add(k);reads.add(k)}return}
   case 'UnaryExpression':if(n.operator==='delete'){opaque=true;return}visit(n.argument);return;
   case 'Identifier':reads.add('v:'+n.name);return;
   case 'MemberExpression':visit(n.object);if(n.computed){visit(n.property);reads.add('p:[]')}else reads.add('p:'+n.property.name);return;
   case 'Property':if(n.computed)visit(n.key);visit(n.value);return
  }
  for(const k of Object.keys(n)){
   if(k==='loc')continue;
   const v=n[k];
   if(Array.isArray(v))v.forEach(c=>c&&typeof c.type==='string'&&visit(c));
   else if(v&&typeof v.type==='string')visit(v)
  }
 };
 visit(node);
 return {reads,writes,opaque}
}
function clash(a,b){return a===b||a.startsWith('p:')&&b.startsWith('p:')&&(a==='p:[]'||b==='p:[]')}
// "Independent" means two self-contained expression statements (or comma
// operands) that can legally trade places. Pairs proven to commute are left
// out because swapping them is an equivalent mutant by construction.
function commute(a,b){
 const x=effects(a),y=effects(b);
 if(x.opaque||y.opaque)return false;
 for(const w of x.writes)for(const r of [...y.reads,...y.writes])if(clash(w,r))return false;
 for(const w of y.writes)for(const r of x.reads)if(clash(w,r))return false;
 return true
}

function stringPools(files){
 const pools=new Map();
 const add=(k,v)=>{if(k===null)return;if(!pools.has(k))pools.set(k,new Set());pools.get(k).add(v)};
 for(const f of files)for(const n of f.nodes){
  if(n.type==='BinaryExpression'&&EQUALITY.has(n.operator)){
   if(stringLiteral(n.right)&&!stringLiteral(n.left))add(keyName(n.left),n.right.value);
   if(stringLiteral(n.left)&&!stringLiteral(n.right))add(keyName(n.right),n.left.value)
  }else if(n.type==='SwitchCase'&&stringLiteral(n.test))add(keyName(n.parent.discriminant),n.test.value)
 }
 return new Map([...pools].map(([k,v])=>[k,[...v].sort()]))
}

function candidates(f,pools){
 const src=f.text,out=[];
 const add=(kind,node,start,end,text,ctx=node,site=start)=>{
  if(src.slice(start,end)===text)return;
  out.push({file:f.name,kind,start,end,text,site,ctxStart:ctx.start,ctxEnd:ctx.end})
 };
 const opAt=(n,a,b)=>{
  const gap=src.slice(a.end,b.start);
  if(gap.includes('/'))return -1;
  const i=gap.indexOf(n.operator);
  return i<0?-1:a.end+i
 };
 const pad=(start,end,text)=>{
  const glue=/^[\w$.]/.test(text)?/[\w$.]/:/[+\-*/=<>!&|]/,before=src[start-1]||'',after=src[end]||'';
  return (glue.test(before)?' ':'')+text+(glue.test(after)?' ':'')
 };
 const own=n=>{const t=src.slice(n.start,n.end);return n.type==='ExpressionStatement'&&!t.endsWith(';')?t+';':t};
 const swapPair=(a,b,ctx)=>add('stmt-swap',a,a.start,b.end,own(b)+src.slice(a.end,b.start)+own(a),ctx);
 const plainStatement=s=>s.type==='ExpressionStatement'&&s.directive===undefined;
 for(const n of f.nodes){
  const p=n.parent;
  if(n.type==='Literal'&&typeof n.value==='number'&&n.bigint===undefined){
   if(p&&(p.type==='Property'||p.type==='MethodDefinition'||p.type==='PropertyDefinition')&&n.key==='key'&&!p.computed)continue;
   if(p&&p.type==='MemberExpression'&&n.key==='property'&&p.computed)continue;
   const op=p&&(p.type==='BinaryExpression'||p.type==='AssignmentExpression')?p.operator:p&&p.type==='UnaryExpression'?p.operator:null;
   const bitwise=BITWISE.has(op)||op==='~',shift=SHIFT.has(op)&&n.key==='right';
   const same=(a,b)=>shift?(a&31)===(b&31):bitwise?(a|0)===(b|0):false;
   const v=n.value,ctx=p&&p.end-p.start<90?p:n;
   const text=x=>{let s=String(x);if(p&&p.type==='MemberExpression'&&n.key==='object')s='('+s+')';return s};
   const bit=flipLsb(v);
   // The last bit of 0 is a denormal that vanishes in any sum or Float32
   // upload; num-rel covers 0 instead.
   if(v!==0&&!same(bit,v))add('num-bit',n,n.start,n.end,text(bit),ctx);
   const rel=bitwise||shift?v+1:v===0?0.01:v*1.01;
   if(!same(rel,v))add('num-rel',n,n.start,n.end,text(rel),ctx)
  }
  if(n.type==='BinaryExpression'){
   const i=opAt(n,n.left,n.right);
   if(i>=0){
    const put=(kind,op)=>add(kind,n,i,i+n.operator.length,pad(i,i+n.operator.length,op),n,n.start);
    if(BOUNDARY[n.operator])put('cmp-boundary',BOUNDARY[n.operator]);
    if(FLIP[n.operator])put('cmp-flip',FLIP[n.operator]);
    if(ARITH[n.operator]&&!(n.operator==='+'&&(isStringy(n.left)||isStringy(n.right))))put('arith',ARITH[n.operator])
   }
   if(EQUALITY.has(n.operator))for(const [lit,other] of [[n.right,n.left],[n.left,n.right]]){
    if(!stringLiteral(lit)||stringLiteral(other))continue;
    stringMutant(lit,keyName(other),n)
   }
  }
  if(n.type==='AssignmentExpression'&&ARITH_ASSIGN[n.operator]&&!(n.operator==='+='&&isStringy(n.right))){
   const i=opAt(n,n.left,n.right);
   if(i>=0)add('arith',n,i,i+2,pad(i,i+2,ARITH_ASSIGN[n.operator]),n,n.start)
  }
  if(n.type==='AssignmentExpression'&&n.operator==='='&&stringLiteral(n.right)){
   const k=keyName(n.left);
   if(k!==null&&pools.has(k))stringMutant(n.right,k,n)
  }
  if(n.type==='SwitchCase'&&stringLiteral(n.test))stringMutant(n.test,keyName(p.discriminant),n.test);
  if(n.type==='LogicalExpression'&&(n.operator==='&&'||n.operator==='||')){
   const i=opAt(n,n.left,n.right);
   if(i>=0)add('logic',n,i,i+2,n.operator==='&&'?'||':'&&',n,n.start)
  }
  if(plainStatement(n)){
   const t=src.slice(n.start,n.end);
   add('stmt-del',n,n.start,n.end,';'+'\n'.repeat((t.match(/\n/g)||[]).length))
  }
  if((n.type==='AssignmentExpression'||n.type==='UpdateExpression')&&!(p&&p.type==='ExpressionStatement')&&discarded(n))
   add('stmt-del',n,n.start,n.end,pad(n.start,n.end,'0'));
  for(const body of [n.type==='Program'||n.type==='BlockStatement'||n.type==='StaticBlock'?n.body:null,n.type==='SwitchCase'?n.consequent:null]){
   if(!body)continue;
   for(let i=0;i+1<body.length;i++)if(plainStatement(body[i])&&plainStatement(body[i+1])&&!commute(body[i].expression,body[i+1].expression))swapPair(body[i],body[i+1],body[i])
  }
  if(n.type==='SequenceExpression'&&p&&(p.type==='ExpressionStatement'||p.type==='ForStatement'&&n.key==='update')){
   const e=n.expressions;
   for(let i=0;i+1<e.length;i++)if(!commute(e[i],e[i+1]))swapPair(e[i],e[i+1],e[i])
  }
  if(n.type==='CallExpression'&&!n.arguments.length&&n.callee.type==='MemberExpression'&&!n.callee.computed&&
   n.callee.object.type==='Identifier'&&n.callee.object.name==='Math'&&n.callee.property.name==='random')
   add('random',n,n.start,n.end,pad(n.start,n.end,'0.5'),p&&p.end-p.start<90?p:n);
  if((n.type==='IfStatement'||n.type==='ConditionalExpression'||n.type==='WhileStatement'||n.type==='DoWhileStatement'||n.type==='ForStatement')&&n.test){
   const t=n.test,ctx=n.type==='ConditionalExpression'&&n.end-n.start<90?n:t;
   if(t.type==='UnaryExpression'&&t.operator==='!')add('negate',t,t.start,t.end,'('+src.slice(t.argument.start,t.argument.end)+')',ctx);
   else add('negate',t,t.start,t.end,'!('+src.slice(t.start,t.end)+')',ctx)
  }
  if(n.type==='MemberExpression'&&n.computed){
   const q=n.property;
   if(q.type==='Literal'&&typeof q.value==='number'&&Number.isInteger(q.value))add('index',q,q.start,q.end,String(q.value===0?1:q.value-1),n);
   else if(!(q.type==='Literal'||q.type==='TemplateLiteral'))add('index',q,q.start,q.end,(q.type==='Identifier'||q.type==='MemberExpression'?src.slice(q.start,q.end):'('+src.slice(q.start,q.end)+')')+'+1',n)
  }
 }
 function stringMutant(lit,key,ctx){
  const pool=(key!==null&&pools.get(key)||[]).filter(v=>v!==lit.value);
  const pick=pool.length?pool[parseInt(sha(f.name+':'+lit.start,8),16)%pool.length]:lit.value+'_';
  add('string',lit,lit.start,lit.end,quote(pick,lit.raw[0]),ctx.end-ctx.start<90?ctx:lit)
 }
 return out
}

function lineIndex(text){const starts=[0];for(let i=0;i<text.length;i++)if(text.charCodeAt(i)===10)starts.push(i+1);return starts}
function position(starts,o){let lo=0,hi=starts.length-1;while(lo<hi){const m=lo+hi+1>>1;if(starts[m]<=o)lo=m;else hi=m-1}return {line:lo+1,col:o-starts[lo]+1}}

function finishMutant(f,m){
 const id=sha(m.file+':'+m.kind+':'+m.start+':'+m.end+':'+m.text,10);
 const {line:at,col}=position(f.lines,m.site),line=f.sourceLine[at];
 const ctxOrig=f.text.slice(m.ctxStart,m.ctxEnd);
 const ctxNew=f.text.slice(m.ctxStart,Math.min(m.start,m.ctxEnd)).concat(m.text,m.end<m.ctxEnd?f.text.slice(m.end,m.ctxEnd):'');
 return {id,file:m.file,line,col,kind:m.kind,start:m.start,end:m.end,site:m.site,text:m.text,from:clip(m.kind==='stmt-swap'?f.text.slice(m.start,m.end):ctxOrig),to:clip(m.kind==='stmt-swap'?m.text:ctxNew)}
}
function mutatedSource(f,m){return f.text.slice(0,m.start)+m.text+f.text.slice(m.end)}
function valid(f,m){try{parse(mutatedSource(f,m));return true}catch{return false}}

/* ---------- selection ---------- */

function globRegex(glob){
 const base=glob.replace(/^.*\//,'');
 let re='';
 for(let i=0;i<base.length;i++){
  const c=base[i];
  if(c==='*')re+='[^/]*';else if(c==='?')re+='.';
  else if(c==='{'){const j=base.indexOf('}',i);re+='('+base.slice(i+1,j).split(',').map(s=>s.replace(/[.+^$()|[\]\\]/g,'\\$&').replace(/\*/g,'[^/]*')).join('|')+')';i=j}
  else re+=c.replace(/[.+^$()|[\]\\]/g,'\\$&')
 }
 return new RegExp('^'+re+'$')
}
function splitGlobs(s){const out=[];let depth=0,cur='';for(const c of s){if(c==='{')depth++;if(c==='}')depth--;if(c===','&&!depth){out.push(cur);cur=''}else cur+=c}if(cur)out.push(cur);return out.map(x=>x.trim()).filter(Boolean)}
function tierOf(name){
 const stem=name.replace(/\.js$/,''),hit=list=>list.some(p=>globRegex(p+'.js').test(name));
 return TIER1.includes(stem)?1:hit(TIER2)?2:3
}
function selectFiles(spec,names){
 const globs=splitGlobs(spec||'gameplay');
 const picked=new Set();
 for(const g of globs){
  if(g==='gameplay'){for(const n of names)if(tierOf(n)<3&&!NEVER_BY_DEFAULT.includes(n))picked.add(n);continue}
  if(g==='all'){for(const n of names)if(!NEVER_BY_DEFAULT.includes(n))picked.add(n);continue}
  const re=globRegex(g),hits=names.filter(n=>re.test(n));
  if(!hits.length)throw Error('--files '+g+' matches no file in dist');
  for(const n of hits)if(!NEVER_BY_DEFAULT.includes(n)||!/[*?{]/.test(g))picked.add(n)
 }
 return names.filter(n=>picked.has(n))
}

function sample(files,cands,o){
 const rand=rng(+(o.seed??1)),buckets=new Map();
 const kinds=o.kinds?o.kinds.split(',').map(s=>s.trim()):KINDS;
 for(const k of kinds)if(!KINDS.includes(k))throw Error('unknown kind '+k+'; known: '+KINDS.join(', '));
 for(const m of cands){
  if(!kinds.includes(m.kind))continue;
  if(!buckets.has(m.file))buckets.set(m.file,new Map());
  const b=buckets.get(m.file);if(!b.has(m.kind))b.set(m.kind,[]);b.get(m.kind).push(m)
 }
 for(const b of buckets.values())for(const l of b.values())shuffle(l,rand);
 const names=[...buckets.keys()],avail=n=>[...buckets.get(n).values()].reduce((s,l)=>s+l.length,0);
 const quota=new Map();
 if(o.perFile!==undefined)for(const n of names)quota.set(n,Math.min(+o.perFile,avail(n)));
 else{
  let left=+(o.sample??100),open=names.filter(n=>avail(n)>0);
  for(const n of names)quota.set(n,0);
  while(left>0&&open.length){
   const w=n=>tierOf(n)===1?3:1,total=open.reduce((s,n)=>s+w(n),0);
   const share=open.map(n=>[n,left*w(n)/total]);
   let given=0;
   for(const [n,s] of share){const q=Math.min(Math.floor(s),avail(n)-quota.get(n));quota.set(n,quota.get(n)+q);given+=q}
   if(!given){
    for(const [n] of shuffle(share,rand).sort((a,b)=>b[1]%1-a[1]%1)){if(given>=left)break;if(quota.get(n)<avail(n)){quota.set(n,quota.get(n)+1);given++}}
   }
   left-=given;open=open.filter(n=>quota.get(n)<avail(n))
  }
 }
 const out=[];let invalid=0;
 for(const n of names){
  const f=files.get(n),order=shuffle([...buckets.get(n).keys()].sort(),rand);
  let need=quota.get(n),i=0;
  while(need>0&&order.some(k=>buckets.get(n).get(k).length)){
   const list=buckets.get(n).get(order[i++%order.length]);
   if(!list.length)continue;
   const m=list.shift();
   if(!valid(f,m)){invalid++;continue}
   out.push(finishMutant(f,m));need--
  }
 }
 return {mutants:shuffle(out,rand),invalid}
}

/* ---------- setup ---------- */

function parseArgs(argv){
 const o={_:[]};
 for(let i=0;i<argv.length;i++){
  const a=argv[i];
  if(a==='--help'||a==='-h')o.help=true;
  else if(a==='--json')o.json=true;
  else if(a==='--resume')o.resume=true;
  else if(a==='--no-prune')o.noPrune=true;
  else if(a==='--verify')o.verify=true;
  else if(a.startsWith('--')){const v=argv[++i];if(v===undefined)throw Error('missing value for '+a);o[a.slice(2).replace(/-([a-z])/g,(m,c)=>c.toUpperCase())]=v}
  else o._.push(a)
 }
 return o
}

function loadSources(o){
 const dist=path.resolve(o.dist||path.join(root,'dist'));
 const names=fs.readdirSync(dist).filter(n=>n.endsWith('.js')).sort();
 const files=new Map();
 for(const name of names){const raw=fs.readFileSync(path.join(dist,name),'utf8');files.set(name,{name,text:erase(raw,name),sourceLine:sourceLines(raw)})}
 return {dist,names,files}
}
function parseFiles(src,names){
 const out=new Map();
 for(const n of names){
  const f=src.files.get(n);
  if(!f.nodes){f.nodes=link(parse(f.text));f.lines=lineIndex(f.text)}
  out.set(n,f)
 }
 return out
}
function generate(src,selected){
 const poolFiles=parseFiles(src,src.names.filter(n=>!NEVER_BY_DEFAULT.includes(n)||selected.includes(n)));
 const pools=stringPools([...poolFiles.values()]);
 const files=parseFiles(src,selected),cands=[];
 for(const n of selected)cands.push(...candidates(files.get(n),pools));
 return {files,cands}
}

function setup(o){
 const {readBuild}=require('./loader.cjs');
 const replays=require('./replay.cjs');
 const buildFile=path.resolve(o.build||path.join(root,'Wildshift.html'));
 if(!fs.existsSync(buildFile))throw Error(buildFile+' not found; run python3 build.py first');
 const src=loadSources(o),build=readBuild(buildFile),scriptOf=new Map();
 for(const [name,f] of src.files){
  const i=build.scripts.findIndex(s=>s.source==='\n'+f.text+'\n');
  if(i<0)throw Error(name+' is not inlined verbatim in '+buildFile+'; rebuild it with python3 build.py');
  scriptOf.set(name,i)
 }
 const dir=path.resolve(o.replays||path.join(__dirname,'replays'));
 const files=o._.length?o._.map(n=>fs.existsSync(n)?path.resolve(n):path.join(dir,n.endsWith('.json')?n:n+'.json')):
  fs.readdirSync(dir).filter(f=>f.endsWith('.json')).sort().map(f=>path.join(dir,f));
 const list=files.map(file=>{const r=replays.load(file);return {name:r.name,file,digest:replays.digest(r)}});
 const seen=new Set();for(const r of list){if(seen.has(r.name))throw Error('two replays are named '+r.name);seen.add(r.name)}
 const projection=o.projection?path.resolve(o.projection):path.join(__dirname,'projection.cjs');
 const harness=sha([...HARNESS.map(n=>fs.readFileSync(path.join(__dirname,n),'utf8')),fs.readFileSync(projection,'utf8'),process.version].join('\0'),12);
 const out=path.resolve(o.out||path.join(__dirname,'mutants'));
 const cache=path.join(path.resolve(o.cache||path.join(__dirname,'mutants','cache')),build.digest+'-'+harness);
 return {o,src,build,buildFile,scriptOf,replays:list,projection,out,cache,jobs:Math.max(1,+(o.jobs??2))}
}

/* ---------- baseline frames and coverage ---------- */

function cachePaths(c,r){const b=path.join(c.cache,r.name+'-'+r.digest);return {frames:b+'.frames.json.gz',cov:b+'.cov.json'}}

async function prepare(c){
 fs.mkdirSync(c.cache,{recursive:true});
 const missing=c.replays.filter(r=>{const p=cachePaths(c,r);return !fs.existsSync(p.frames)||!fs.existsSync(p.cov)});
 if(missing.length){
  const t0=Date.now();
  console.log('recording baseline frames and coverage for '+missing.length+' replay(s) with '+Math.min(c.jobs,missing.length)+' thread(s)...');
  const texts={};for(const [n,f] of c.src.files)if(!NEVER_BY_DEFAULT.includes(n))texts[n]=f.text;
  const scripts=[...c.scriptOf].map(([file,i])=>({file,lineOffset:c.build.scripts[i].lineOffset,length:c.build.scripts[i].source.length}));
  const queue=[...missing];
  await Promise.all(Array.from({length:Math.min(c.jobs,missing.length)},()=>new Promise((resolve,reject)=>{
   const w=new Worker(__filename,{workerData:{role:'coverage',buildFile:c.buildFile,projection:c.projection,scripts,texts}});
   const next=()=>{const r=queue.shift();if(!r){w.terminate();resolve();return}w.postMessage({replay:r,paths:cachePaths(c,r)})};
   w.on('message',m=>{
    if(m.error){w.terminate();reject(Error('coverage run failed: '+m.error));return}
    if(m.ready){next();return}
    console.log('  '+m.name+': '+m.frames+' frames in '+(m.ms/1000).toFixed(1)+' s (with coverage)');
    next()
   });
   w.on('error',reject)
  })));
  console.log('baseline ready in '+((Date.now()-t0)/1000).toFixed(1)+' s')
 }
 c.coverage=new Map();
 for(const r of c.replays)c.coverage.set(r.name,JSON.parse(fs.readFileSync(cachePaths(c,r).cov,'utf8')))
}

function annotate(c,m){
 let hits=0,transplanted=false;const by=[],per=new Map();
 for(const r of c.replays){
  const cov=c.coverage.get(r.name),n=countAt(cov.main[m.file],m.site);
  per.set(r.name,n);
  if(n>0){by.push(r.name);hits+=n}
  if(countAt(cov.transplanted[m.file],m.site)>0)transplanted=true
 }
 m.executed=by.length>0||transplanted;m.executedBy=by;m.hits=hits;
 if(transplanted)m.transplanted=true;
 // Replays that execute the code most often per second of run time go
 // first: they tend to diverge soonest, so killed mutants stop early.
 const rate=name=>(1+Math.log1p(per.get(name)))/c.coverage.get(name).ms;
 const order=transplanted||!m.executed?c.replays.map(r=>r.name):by;
 m.plan=[...order].sort((a,b)=>rate(b)-rate(a))
}

/* ---------- running mutants ---------- */

function execute(c,todo,onResult){
 const factor=+(c.o.timeoutFactor??3);
 const soft=name=>Math.max(60000,factor*c.coverage.get(name).ms);
 // A worker reports at least once a second while it advances frames; a
 // silent worker is stuck inside one frame or load and is replaced.
 const stall=+(c.o.stall??45)*1000;
 const init={type:'init',buildFile:c.buildFile,projection:c.projection,scriptOf:Object.fromEntries(c.scriptOf),
  replays:c.replays.map(r=>({name:r.name,file:r.file,frames:cachePaths(c,r).frames,budget:soft(r.name)}))};
 const shortest=[...c.replays].sort((a,b)=>c.coverage.get(a.name).ms-c.coverage.get(b.name).ms)[0].name;
 const queue=[...todo];
 let failed=null;
 return new Promise((resolve,reject)=>{
  const slots=Array.from({length:Math.min(c.jobs,queue.length)},(x,i)=>({i}));
  if(!slots.length){resolve();return}
  const stop=s=>{s.stopping=true;s.w?.kill('SIGKILL')};
  const fail=e=>{if(failed)return;failed=e;clearInterval(watch);slots.forEach(stop);reject(e)};
  const done=()=>{if(!queue.length&&slots.every(s=>!s.job)){clearInterval(watch);slots.forEach(stop);resolve()}};
  // Mutants run in child processes, not threads: a mutant that exhausts
  // memory then takes down only its own process.
  const start=(s,verify)=>{
   const w=fork(__filename,['--mutant-worker'],{execArgv:['--max-old-space-size=2048','--expose-gc'],serialization:'advanced',stdio:['ignore','inherit','inherit','ipc']});
   Object.assign(s,{w,ready:false,job:null,count:0,stopping:false,error:null,deadline:Date.now()+Math.max(stall,180000)});
   w.send({...init,verify:verify?c.replays.map(r=>r.name):[shortest]});
   w.on('message',m=>{
    if(s.w!==w)return;
    if(m.type==='ready'){
     if(!m.ok){fail(Error('the unmutated build does not reproduce the baseline in a worker: '+m.detail));return}
     s.ready=true;dispatch(s)
    }else if(m.type==='progress'||m.type==='beat')s.deadline=Date.now()+(s.ready?stall:Math.max(stall,180000));
    else if(m.type==='result'){
     const job=s.job;s.job=null;s.count++;
     onResult(job,m.result);
     if(m.rss>2.5e9||s.count>=100){stop(s);start(s)}else dispatch(s)
    }
   });
   w.on('error',e=>{s.error=e});
   w.on('exit',(code,signal)=>{
    if(s.w!==w||s.stopping||failed)return;
    if(!s.ready){fail(Error('worker failed to start: '+errText(s.error||'exit '+(signal||code))));return}
    const job=s.job;s.job=null;
    if(job)onResult(job,{status:'error',reason:'worker died: '+errText(s.error||(signal?'signal '+signal:'exit code '+code))});
    start(s)
   })
  };
  const dispatch=s=>{
   if(failed)return;
   const job=queue.shift();
   if(!job){done();return}
   s.job=job;s.deadline=Date.now()+stall;
   s.w.send({type:'mutant',id:job.id,file:job.file,source:job.source,plan:job.plan})
  };
  const watch=setInterval(()=>{
   for(const s of slots){
    if(!s.w||Date.now()<s.deadline)continue;
    if(!s.ready){fail(Error('worker did not get ready in time'));return}
    if(!s.job)continue;
    const job=s.job;s.job=null;stop(s);
    onResult(job,{status:'timeout',reason:'no frame finished for '+stall/1000+' s; worker restarted'});
    start(s)
   }
  },1000);
  slots.forEach((s,i)=>start(s,c.o.verify&&i===0))
 })
}

/* ---------- reporting ---------- */

const DETECTED=new Set(['killed','crashed','timeout'])
function table(rows,keyName){
 const out=new Map();
 for(const r of rows){
  if(r.status==='error')continue;
  const k=r[keyName];
  if(!out.has(k))out.set(k,{total:0,killed:0,crashed:0,timeout:0,survivedExecuted:0,survivedUnexecuted:0,executed:0,executedDetected:0});
  const t=out.get(k);t.total++;
  if(r.executed)t.executed++;
  if(DETECTED.has(r.status)){t[r.status]++;if(r.executed)t.executedDetected++}
  else if(r.executed)t.survivedExecuted++;else t.survivedUnexecuted++
 }
 for(const t of out.values()){t.killRate=t.total?+((t.killed+t.crashed+t.timeout)/t.total).toFixed(3):0;t.executedKillRate=t.executed?+(t.executedDetected/t.executed).toFixed(3):null}
 return Object.fromEntries([...out].sort((a,b)=>a[0]<b[0]?-1:1))
}
function summarize(c,rows,meta){
 const overall=table(rows.map(r=>({...r,all:'all'})),'all').all||{total:0};
 const streams={};
 for(const r of rows)if(r.status==='killed'){const k=r.state&&!r.streams?.length?'state only':[...(r.state?['state']:[]),...(r.streams||[])].join('+')||'phases';streams[k]=(streams[k]||0)+1}
 const killers={};for(const r of rows)if(DETECTED.has(r.status)&&r.replay)killers[r.replay]=(killers[r.replay]||0)+1;
 const ran=rows.filter(r=>!r.skipped),fresh=rows.filter(r=>meta.fresh.has(r.id)),ranMs=ran.reduce((s,r)=>s+(r.ms||0),0);
 const wall=meta.wallMs/60000,per=(n,m)=>m?+(n/m).toFixed(2):null;
 const throughput={jobs:c.jobs,mutants:fresh.length,run:fresh.filter(r=>!r.skipped).length,resumed:rows.length-fresh.length,wallMinutes:+wall.toFixed(2),
  mutantsPerMinute:per(fresh.length,wall),runMutantsPerMinute:per(fresh.filter(r=>!r.skipped).length,wall),
  meanSecondsKilled:mean(rows.filter(r=>DETECTED.has(r.status)&&r.ms).map(r=>r.ms/1000)),meanSecondsSurvivedRun:mean(ran.filter(r=>r.status==='survived').map(r=>r.ms/1000)),
  workerSeconds:+(ranMs/1000).toFixed(1),runMutantsPerMinuteFromWorkerTime:per(ran.length,ranMs/60000/c.jobs)};
 return {overall,byKind:table(rows,'kind'),byFile:table(rows,'file'),killedBy:{streams,replays:killers},throughput,
  survivors:{executed:rows.filter(r=>r.status==='survived'&&r.executed).length,unexecuted:rows.filter(r=>r.status==='survived'&&!r.executed).length}}
}
function mean(xs){return xs.length?+(xs.reduce((a,b)=>a+b,0)/xs.length).toFixed(1):null}
function secs(x){return x===null?'-':x+' s'}
function pct(x){return x===null||x===undefined?'  -  ':(100*x).toFixed(0).padStart(4)+'%'}
function textReport(c,rows,s,meta){
 const L=[];
 L.push('Wildshift mutation report');
 L.push('build '+path.relative(root,c.buildFile)+' ('+c.build.digest+'), '+c.replays.length+' replays: '+c.replays.map(r=>r.name).join(', '));
 L.push('files '+meta.files+', kinds '+meta.kinds+', seed '+meta.seed+', '+rows.length+' mutants ('+meta.invalid+' invalid candidates skipped), prune '+(meta.prune?'on':'off'));
 L.push('');
 const o=s.overall;
 L.push('kill rate '+pct(o.killRate).trim()+' ('+(o.killed+o.crashed+o.timeout)+'/'+o.total+': killed '+o.killed+', crashed on load '+o.crashed+', timeout '+o.timeout+')');
 L.push('executed by the corpus '+o.executed+'/'+o.total+', kill rate there '+pct(o.executedKillRate).trim());
 L.push('survivors: '+s.survivors.executed+' in executed code (blind spot or equivalent), '+s.survivors.unexecuted+' in unexecuted code (corpus gap)');
 L.push('');
 const head='                        total killed crash tmout  surv(exec) surv(unexec)  rate  exec-rate';
 const line=(k,t)=>k.padEnd(24)+String(t.total).padStart(5)+String(t.killed).padStart(7)+String(t.crashed).padStart(6)+String(t.timeout).padStart(6)+String(t.survivedExecuted).padStart(12)+String(t.survivedUnexecuted).padStart(13)+'  '+pct(t.killRate)+'  '+pct(t.executedKillRate);
 L.push('by kind');L.push(head);for(const [k,t] of Object.entries(s.byKind))L.push(line(k,t));L.push('');
 L.push('by file');L.push(head);for(const [k,t] of Object.entries(s.byFile))L.push(line(k,t));L.push('');
 L.push('first divergence seen in: '+Object.entries(s.killedBy.streams).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+v).join(', '));
 L.push('killing replay: '+Object.entries(s.killedBy.replays).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+v).join(', '));
 const t=s.throughput;
 L.push('throughput: '+t.mutants+' mutants decided in '+t.wallMinutes+' min with '+t.jobs+' jobs = '+t.mutantsPerMinute+'/min ('+t.run+' run = '+t.runMutantsPerMinute+'/min)'+(t.resumed?', '+t.resumed+' resumed':''));
 L.push('  worker time '+t.workerSeconds+' s = '+t.runMutantsPerMinuteFromWorkerTime+' run mutants/min over '+t.jobs+' jobs; mean '+secs(t.meanSecondsKilled)+' per detected, '+secs(t.meanSecondsSurvivedRun)+' per run survivor');
 L.push('');
 const crashed=rows.filter(r=>r.status==='crashed'||r.status==='timeout');
 if(crashed.length){L.push('crashed on load / timeouts');for(const r of crashed)L.push('  '+r.status.padEnd(8)+' '+r.file+':'+r.line+' '+r.kind+'  '+r.from+'  ->  '+r.to+(r.error?'  ['+clip(r.error,60)+']':r.reason?'  ['+r.reason+']':''));L.push('')}
 const surv=rows.filter(r=>r.status==='survived').sort((a,b)=>(b.executed-a.executed)||(a.file<b.file?-1:a.file>b.file?1:a.line-b.line));
 for(const exec of [true,false]){
  const list=surv.filter(r=>r.executed===exec);
  L.push((exec?'survivors in executed code':'survivors in unexecuted code')+' ('+list.length+')');
  for(const r of list)L.push('  '+r.id+' '+(r.file+':'+r.line+':'+r.col).padEnd(26)+' '+r.kind.padEnd(12)+' '+r.from+'  ->  '+r.to+
   (exec?'  [ran '+(r.replaysRun||[]).join(',')+'; hits '+r.hits+(r.transplanted?'; also in worker code':'')+']':''));
  L.push('')
 }
 L.push('reproduce one: node tests/net/mutate.cjs show <id>, then node tests/net/run.cjs check --build '+path.relative(root,path.join(c.out,'html','<id>.html'))+' --against '+path.relative(root,c.buildFile));
 return L.join('\n')+'\n'
}

/* ---------- commands ---------- */

function pickMutants(c,o){
 const selected=selectFiles(o.files,c.src.names);
 const {files,cands}=generate(c.src,selected);
 if(o.only){
  const ids=new Set(o.only.split(','));
  const found=cands.map(m=>finishMutant(files.get(m.file),m)).filter(m=>ids.has(m.id));
  if(found.length!==ids.size)throw Error('ids not found among candidates of --files '+(o.files||'gameplay')+': '+[...ids].filter(i=>!found.some(m=>m.id===i)).join(','));
  return {selected,files,cands,mutants:found,invalid:0}
 }
 return {selected,files,cands,...sample(files,cands,o)}
}

function list(o){
 const src=loadSources(o),selected=selectFiles(o.files,src.names),{files,cands}=generate(src,selected);
 const kinds=o.kinds?o.kinds.split(','):KINDS;
 console.log('file'.padEnd(24)+' tier '+kinds.map(k=>k.slice(0,8).padStart(9)).join('')+'    total');
 for(const n of selected){
  const row=kinds.map(k=>cands.filter(m=>m.file===n&&m.kind===k).length);
  console.log(n.padEnd(24)+'  '+tierOf(n)+'  '+row.map(x=>String(x).padStart(9)).join('')+String(row.reduce((a,b)=>a+b,0)).padStart(9))
 }
 const {mutants,invalid}=sample(files,cands,o);
 console.log('\n'+cands.length+' candidates; sample of '+mutants.length+' ('+invalid+' invalid skipped):');
 for(const m of mutants)console.log('  '+m.id+' '+(m.file+':'+m.line+':'+m.col).padEnd(26)+' '+m.kind.padEnd(12)+' '+m.from+'  ->  '+m.to);
 return 0
}

function show(o,id){
 if(!id)throw Error('show needs a mutant id');
 const src=loadSources(o),names=selectFiles(o.files||'all',src.names),{files,cands}=generate(src,names);
 const m=cands.find(x=>finishMutant(files.get(x.file),x).id===id);
 if(!m)throw Error('no mutant '+id+' in --files '+(o.files||'all'));
 const f=files.get(m.file),fm=finishMutant(f,m),mutated=mutatedSource(f,m);
 console.log(fm.id+' '+fm.kind+' at '+fm.file+':'+fm.line+':'+fm.col);
 const a=f.text.split('\n'),b=mutated.split('\n'),first=position(f.lines,fm.site).line-1;
 let lastA=a.length-1,lastB=b.length-1;
 while(lastA>first&&lastB>first&&a[lastA]===b[lastB]){lastA--;lastB--}
 for(let i=Math.max(0,first-2);i<first;i++)console.log('  '+a[i]);
 for(let i=first;i<=lastA;i++)console.log('- '+a[i]);
 for(let i=first;i<=lastB;i++)console.log('+ '+b[i]);
 for(let i=lastA+1;i<Math.min(a.length,lastA+3);i++)console.log('  '+a[i]);
 const buildFile=path.resolve(o.build||path.join(root,'Wildshift.html'));
 if(fs.existsSync(buildFile)){
  const html=fs.readFileSync(buildFile,'utf8'),block='<script>\n'+f.text+'\n</script>',at=html.indexOf(block);
  if(at<0)throw Error(m.file+' is not inlined verbatim in '+buildFile+'; rebuild it with python3 build.py');
  const out=path.join(path.resolve(o.out||path.join(__dirname,'mutants')),'html');
  fs.mkdirSync(out,{recursive:true});
  const file=path.join(out,id+'.html');
  fs.writeFileSync(file,html.slice(0,at)+'<script>\n'+mutated+'\n</script>'+html.slice(at+block.length));
  console.log('\nwrote '+path.relative(process.cwd(),file)+'\n  node tests/net/run.cjs check --build '+path.relative(process.cwd(),file)+' --against '+path.relative(process.cwd(),buildFile))
 }
 return 0
}

async function run(o){
 const c=setup(o);
 const picked=pickMutants(c,o);
 if(!picked.mutants.length)throw Error('no mutants selected');
 await prepare(c);
 for(const m of picked.mutants)annotate(c,m);
 const runKey=sha(JSON.stringify([c.build.digest,c.replays.map(r=>r.digest),!o.noPrune]),12);
 fs.mkdirSync(c.out,{recursive:true});
 const resultsFile=path.join(c.out,'results.jsonl'),done=new Map();
 if(o.resume&&fs.existsSync(resultsFile))for(const l of fs.readFileSync(resultsFile,'utf8').split('\n'))if(l){const r=JSON.parse(l);if(r.runKey===runKey&&r.status!=='error')done.set(r.id,r)}
 if(!o.resume)fs.writeFileSync(resultsFile,'');
 const rows=[],total=picked.mutants.length,t0=Date.now();
 const record=(m,r)=>{
  const row={...m,...r,runKey};delete row.source;delete row.plan;
  rows.push(row);
  if(!done.has(m.id))fs.appendFileSync(resultsFile,JSON.stringify(row)+'\n')
 };
 const say=(m,r)=>{
  if(o.json)return;
  const where=r.replay?' ('+r.replay+' frame '+r.frame+(r.phase?' '+r.phase:'')+(r.streams?.length||r.state?' '+[...(r.state?['state']:[]),...(r.streams||[])].join('+'):'')+')':'';
  console.log(('['+rows.length+'/'+total+']').padEnd(10)+' '+r.status.padEnd(8)+' '+(m.file+':'+m.line).padEnd(24)+' '+m.kind.padEnd(12)+' '+m.from+' -> '+m.to+where+(r.ms?' '+(r.ms/1000).toFixed(1)+' s':'')+(r.skipped?' (not executed, not run)':''))
 };
 const todo=[];
 for(const m of picked.mutants){
  if(done.has(m.id)){record(m,done.get(m.id));continue}
  if(!m.executed&&!o.noPrune){const r={status:'survived',skipped:true,replaysRun:[]};record(m,r);say(m,r);continue}
  todo.push({...m,source:mutatedSource(picked.files.get(m.file),m)})
 }
 if(done.size)console.log('resumed '+[...picked.mutants].filter(m=>done.has(m.id)).length+' results from '+path.relative(process.cwd(),resultsFile));
 console.log('running '+todo.length+' mutants on '+Math.min(c.jobs,todo.length)+' thread(s); '+(total-todo.length)+' already decided');
 await execute(c,todo,(m,r)=>{record(m,r);say(m,r)});
 const meta={files:o.files||'gameplay',kinds:o.kinds||'all',seed:+(o.seed??1),invalid:picked.invalid,prune:!o.noPrune,wallMs:Date.now()-t0,fresh:new Set(rows.filter(r=>!done.has(r.id)).map(r=>r.id))};
 const order=new Map(picked.mutants.map((m,i)=>[m.id,i]));rows.sort((a,b)=>order.get(a.id)-order.get(b.id));
 const s=summarize(c,rows,meta),txt=textReport(c,rows,s,meta);
 fs.writeFileSync(path.join(c.out,'report.json'),JSON.stringify({meta:{...meta,fresh:undefined,build:c.buildFile,buildDigest:c.build.digest,replays:c.replays.map(r=>r.name),jobs:c.jobs},summary:s,mutants:rows},null,1)+'\n');
 fs.writeFileSync(path.join(c.out,'summary.txt'),txt);
 if(o.json)console.log(JSON.stringify(s,null,1));else console.log('\n'+txt+'\nwrote '+path.relative(process.cwd(),path.join(c.out,'summary.txt'))+' and report.json');
 return 0
}

async function main(argv){
 const o=parseArgs(argv);
 if(o.help){console.log(help);return 0}
 const [cmd]=o._;
 if(cmd==='list'){o._.shift();return list(o)}
 if(cmd==='show'){o._.shift();return show(o,o._.shift())}
 if(cmd==='run')o._.shift();
 return run(o)
}

/* ---------- worker threads ---------- */

async function coverageWorker(wd){
 const inspector=require('node:inspector');
 const replays=require('./replay.cjs');
 const session=new inspector.Session();session.connect();
 const post=(m,p={})=>new Promise((res,rej)=>session.post(m,p,(e,r)=>e?rej(e):res(r)));
 const parsed=new Map(),sources=new Map();
 session.on('Debugger.scriptParsed',({params})=>parsed.set(params.scriptId,params));
 await post('Profiler.enable');await post('Debugger.enable');
 await post('Profiler.startPreciseCoverage',{callCount:true,detailed:true});
 const byPlace=new Map(wd.scripts.map(s=>[s.lineOffset+':'+s.length,s.file]));
 const texts=Object.entries(wd.texts);
 // Game functions can also run as text in a Worker built from their
 // toString(). Those copies are matched back to the dist file by source.
 const transplant=async(sc,out)=>{
  if(!sources.has(sc.scriptId))sources.set(sc.scriptId,(await post('Debugger.getScriptSource',{scriptId:sc.scriptId})).scriptSource);
  const src=sources.get(sc.scriptId),maps=[];
  const fns=sc.functions.filter(f=>!(f.ranges[0].startOffset===0&&f.ranges[0].endOffset>=src.length)).sort((a,b)=>a.ranges[0].startOffset-b.ranges[0].startOffset);
  for(const f of fns){
   const s=f.ranges[0].startOffset,e=f.ranges[0].endOffset;
   let m=maps.find(x=>s>=x.s&&e<=x.e);
   if(!m&&e-s>=40){
    const text=src.slice(s,e),hits=texts.filter(([,t])=>t.includes(text));
    if(hits.length===1&&hits[0][1].indexOf(text)===hits[0][1].lastIndexOf(text)){m={s,e,file:hits[0][0],shift:hits[0][1].indexOf(text)-s,ranges:[]};maps.push(m)}
   }
   if(m)for(const r of f.ranges)m.ranges.push([r.startOffset+m.shift,r.endOffset+m.shift,r.count])
  }
  for(const m of maps)(out[m.file]||(out[m.file]=[])).push(flatten(m.ranges))
 };
 parentPort.on('message',async({replay,paths})=>{
  try{
   const r=replays.load(replay.file),t0=Date.now();
   const runResult=replays.play(wd.buildFile,r,{keepAll:false,projection:wd.projection});
   const ms=Date.now()-t0;
   const {result}=await post('Profiler.takePreciseCoverage');
   const main={},extra={};
   for(const sc of result){
    const p=parsed.get(sc.scriptId);
    if(!p)continue;
    const file=byPlace.get(p.startLine+':'+p.length);
    if(file){(main[file]||(main[file]=[])).push(flatten(sc.functions.flatMap(f=>f.ranges.map(x=>[x.startOffset-1,x.endOffset-1,x.count]))));continue}
    if(/^(node:|file:|evalmachine)/.test(p.url)||!p.url)continue;
    await transplant(sc,extra)
   }
   const merge=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,sumSegments(v)]));
   fs.writeFileSync(paths.frames,zlib.gzipSync(JSON.stringify(runResult.frames.map(f=>f.segments))));
   fs.writeFileSync(paths.cov,JSON.stringify({name:r.name,ms,frames:runResult.frames.length-1,ticks:runResult.stats.ticks,errors:runResult.stats.errors.length,main:merge(main),transplanted:merge(extra)}));
   parentPort.postMessage({name:r.name,ms,frames:runResult.frames.length-1})
  }catch(e){parentPort.postMessage({error:e?.stack||String(e)})}
 });
 parentPort.postMessage({ready:true})
}

function mutantWorker(wd){
 const send=m=>process.send(m);
 const {Game,readBuild,unhandled}=require('./loader.cjs');
 const replays=require('./replay.cjs');
 const {firstDivergence}=require('./compare.cjs');
 const base=readBuild(wd.buildFile),info=new Map(wd.replays.map(r=>[r.name,r])),loaded=new Map();
 const replayOf=name=>{
  let x=loaded.get(name);
  if(!x){
   const r=info.get(name);
   x={replay:replays.load(r.file),frames:JSON.parse(zlib.gunzipSync(fs.readFileSync(r.frames))),budget:r.budget};
   if(loaded.size>=64)loaded.delete(loaded.keys().next().value);
   loaded.set(name,x)
  }
  return x
 };
 const runOne=(build,name,budget=replayOf(name).budget)=>{
  const {replay,frames}=replayOf(name),t0=Date.now();
  const g=new Game(wd.buildFile,replay.env,{projection:wd.projection});
  if(build)g.build=build;
  const firstError=()=>{const e=g.host.errors[0];return e?errText(e):undefined};
  let f,ticks=0,i=0;
  const check=()=>{
   const d=firstDivergence([{frame:i-1,segments:frames[i]}],[f]);
   if(!d.hit){ticks+=d.ticks;i++;return null}
   const h=d.hit;
   return {frame:h.frame,phase:h.phase,tick:h.tick===null||h.tick===undefined?null:h.tick+ticks,streams:h.streams,state:h.state}
  };
  try{f=g.load()}catch(e){return {status:'crashed',replay:name,frame:'load',error:errText(e),ms:Date.now()-t0}}
  let hit=check();
  if(hit)return {status:hit.frame==='load'&&hit.streams.includes('log')?'crashed':'killed',replay:name,...hit,error:firstError(),ms:Date.now()-t0};
  let beat=Date.now();
  for(const step of replays.schedule(replay)){
   if(Date.now()-beat>1000){send({type:'beat'});beat=Date.now()}
   try{f=g.frame(step.interval,step.events)}catch(e){return {status:'killed',replay:name,frame:step.index,phase:'harness',error:errText(e),ms:Date.now()-t0}}
   hit=check();
   if(hit)return {status:'killed',replay:name,...hit,error:firstError(),ms:Date.now()-t0};
   if(Date.now()-t0>budget)return {status:'timeout',replay:name,frame:step.index,reason:'over the '+(budget/1000).toFixed(0)+' s budget',ms:Date.now()-t0}
  }
  return {status:'survived',ms:Date.now()-t0}
 };
 const bad=[];
 for(const name of wd.verify){const r=runOne(null,name,Infinity);if(r.status!=='survived')bad.push(name+': '+r.status+' at frame '+r.frame+' '+(r.phase||'')+' '+(r.streams||[]).join('+')+(r.state?' state':'')+(r.error?' '+r.error:''))}
 send({type:'ready',ok:!bad.length,detail:bad.join('; ')});
 process.on('message',job=>{
  const i=wd.scriptOf[job.file],s=base.scripts[i],source='\n'+job.source+'\n';
  const build={file:base.file,digest:base.digest,scripts:base.scripts.map((x,k)=>k===i?{...s,source,digest:sha(source)}:x)};
  const ran=[];let ms=0,result=null;
  for(const name of job.plan){
   send({type:'progress',replay:name});
   ran.push(name);
   const r=runOne(build,name);ms+=r.ms;
   if(r.status!=='survived'){result=r;break}
  }
  result={...(result||{status:'survived'}),ms,replaysRun:ran};
  unhandled.length=0;
  global.gc?.();
  send({type:'result',result,rss:process.memoryUsage().rss})
 })
}

if(process.argv[2]==='--mutant-worker')process.once('message',mutantWorker);
else if(isMainThread)main(process.argv.slice(2)).then(code=>{process.exitCode=code},e=>{console.error(e?.message||e);process.exitCode=2});
else if(workerData.role==='coverage')coverageWorker(workerData).catch(e=>parentPort.postMessage({error:e?.stack||String(e)}));
else mutantWorker(workerData)
