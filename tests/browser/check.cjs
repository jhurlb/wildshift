#!/usr/bin/env node
const fs=require('fs'),path=require('path'),crypto=require('crypto')
const {chromium}=require('playwright')
const scenes=require('./scenes.cjs')
const {encode,diff}=require('./png.cjs')
const {bridge,prelude}=require('../net/moved.cjs')

const usage=`Usage: node tests/browser/check.cjs [--baseline <html>] --candidate <html> [options]

Renders every scene in headless Chromium (SwiftShader) and fails on any
console error, page error, failsafe message or WebGL shader/program error.
With --baseline, also requires every frame to match the baseline exactly.

  --out <dir>      where mismatch images go (default tests/browser/output)
  --scene <regex>  only run scenes whose name matches
  --one-browser    render both builds in one browser launch
  --save           also write every candidate frame to <out>/frames
`
function parse(argv){
 const opts={out:path.join(__dirname,'output'),filter:null,oneBrowser:false,save:false}
 for(let i=0;i<argv.length;i++){
  const a=argv[i],value=()=>{if(i+1>=argv.length)throw Error(a+' needs a value');return argv[++i]}
  if(a==='--baseline')opts.baseline=value()
  else if(a==='--candidate')opts.candidate=value()
  else if(a==='--out')opts.out=value()
  else if(a==='--scene')opts.filter=new RegExp(value())
  else if(a==='--one-browser')opts.oneBrowser=true
  else if(a==='--save')opts.save=true
  else if(a==='--help'||a==='-h'){process.stdout.write(usage);process.exit(0)}
  else throw Error('Unknown argument '+a)
 }
 if(!opts.candidate)throw Error('--candidate is required')
 return opts
}

const origin='http://wildshift.test/'
// 640x360 keeps a SwiftShader frame under a second with the HUD legible.
const viewport={width:640,height:360}
// SwiftShader renders on the CPU, so pixels depend on the Chromium build
// and the machine, never on a GPU driver. Both builds are rendered in the
// same job on the same machine, which is why no images are stored.
const launchArgs=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
const launch=()=>chromium.launch({args:launchArgs})
const seconds=ms=>(ms/1000).toFixed(1)+' s'

async function renderBuild(browser,file,label,list){
 const html=fs.readFileSync(file)
 const context=await browser.newContext({viewport,deviceScaleFactor:1})
 const page=await context.newPage()
 const problems=[]
 let scene='load'
 const problem=text=>problems.push(`[${label}] ${scene}: ${text}`)
 page.on('console',m=>{
  const text=m.text()
  if(m.type()==='error')problem('console error: '+text)
  else if(m.type()==='warning'&&/WebGL: |GL_INVALID|GL error/i.test(text))problem('WebGL warning: '+text)
 })
 page.on('pageerror',e=>problem('uncaught error: '+(e.stack||e.message)))
 page.on('crash',()=>problem('page crashed'))
 await page.addInitScript({path:path.join(__dirname,'init.js')})
 await page.route('**/*',route=>{
  const url=route.request().url()
  if(url===origin)return route.fulfill({body:html,contentType:'text/html; charset=utf-8'})
  problem('blocked request to '+url)
  return route.abort()
 })
 const frames=new Map(),start=Date.now()
 await page.goto(origin,{waitUntil:'load',timeout:180000})
 // A build that fails during load never starts its frame loop. Give up a
 // few seconds after the first reported error instead of waiting out the
 // load timeout.
 let failedAt=0
 while(!await page.evaluate(()=>window.__safetyNet.started())){
  if(problems.length)failedAt||=Date.now()
  if(failedAt&&Date.now()-failedAt>3000||Date.now()-start>180000){
   problem(failedAt?'the game did not start':'timed out waiting for the game to start')
   await context.close()
   return {frames,problems}
  }
  await new Promise(r=>setTimeout(r,100))
 }
 const loaded=Date.now()
 console.log(`[${label}] loaded in ${seconds(loaded-start)}`)
 for(const s of list){
  scene=s.name
  const t=Date.now()
  const result=await page.evaluate(async({seed,setup,args,skip,render,bridge,prelude})=>{
   const net=window.__safetyNet
   net.seed(seed)
   const state=(0,eval)(bridge)
   const scoped=code=>(0,eval)('(__state)=>{'+prelude+'return '+code+'}')(state)
   scoped('('+setup+')')(args)
   net.skip(skip)
   const shots=[]
   for(let i=0;i<render;i++)shots.push(net.render(1))
   return {shots,mode:scoped('typeof uiState.mode==="string"?uiState.mode:String(typeof uiState.mode)')}
  },{seed:s.seed,setup:s.setup.toString(),args:s.args,skip:s.skip,render:s.render,bridge,prelude}).catch(e=>({error:e.message}))
  if(result.error){problem('scene failed: '+result.error);continue}
  if(s.expect&&result.mode!==s.expect)problem(`expected mode '${s.expect}', got '${result.mode}'`)
  result.shots.forEach((shot,i)=>{
   const data=Buffer.from(shot.data,'base64')
   frames.set(`${s.name}#${i+1}`,{w:shot.w,h:shot.h,data,hash:crypto.createHash('sha256').update(data).digest('hex')})
  })
  console.log(`[${label}] ${s.name.padEnd(20)} ${result.mode.padEnd(7)} ${seconds(Date.now()-t)}`)
 }
 scene='end'
 await page.evaluate(()=>window.__safetyNet.check()).catch(e=>problem('final check failed: '+e.message))
 await context.close()
 const digest=crypto.createHash('sha256')
 for(const [key,frame] of frames)digest.update(key+frame.hash)
 console.log(`[${label}] ${list.length} scenes rendered in ${seconds(Date.now()-loaded)}, ${seconds(Date.now()-start)} including load`)
 console.log(`[${label}] digest of ${frames.size} frames: ${digest.digest('hex')}`)
 return {frames,problems}
}

function clearOutput(dir){
 if(!fs.existsSync(dir))return
 for(const f of fs.readdirSync(dir))if(/-(baseline|candidate|diff)\.png$/.test(f))fs.rmSync(path.join(dir,f))
}

function compare(base,cand,out){
 const mismatches=[]
 for(const key of new Set([...base.keys(),...cand.keys()])){
  const a=base.get(key),b=cand.get(key)
  if(!a||!b){mismatches.push(`${key}: only rendered by the ${a?'baseline':'candidate'}`);continue}
  if(a.w!==b.w||a.h!==b.h){mismatches.push(`${key}: size ${a.w}x${a.h} vs ${b.w}x${b.h}`);continue}
  if(a.hash===b.hash)continue
  const d=diff(a,b),stem=path.join(out,key.replace('#','-'))
  fs.mkdirSync(out,{recursive:true})
  fs.writeFileSync(stem+'-baseline.png',encode(a))
  fs.writeFileSync(stem+'-candidate.png',encode(b))
  fs.writeFileSync(stem+'-diff.png',encode(d.image))
  mismatches.push(`${key}: ${d.pixels} pixels differ (max channel delta ${d.peak}, box x${d.box[0]}-${d.box[2]} y${d.box[1]}-${d.box[3]}), images at ${stem}-*.png`)
 }
 return mismatches
}

async function main(){
 const opts=parse(process.argv.slice(2))
 const list=opts.filter?scenes.filter(s=>opts.filter.test(s.name)):scenes
 if(!list.length)throw Error('No scene matches '+opts.filter)
 const started=Date.now()
 const builds=[...(opts.baseline?[['baseline',opts.baseline]]:[]),['candidate',opts.candidate]]
 const results={}
 let browser=null
 try{
  for(const [label,file] of builds){
   if(!browser)browser=await launch()
   console.log(`[${label}] ${path.resolve(file)} in ${browser.browserType().name()} ${browser.version()}`)
   results[label]=await renderBuild(browser,file,label,list)
   if(!opts.oneBrowser){await browser.close();browser=null}
  }
 }finally{if(browser)await browser.close()}
 const problems=Object.values(results).flatMap(r=>r.problems)
 let mismatches=[]
 if(results.baseline){
  clearOutput(opts.out)
  mismatches=compare(results.baseline.frames,results.candidate.frames,opts.out)
 }
 if(opts.save){
  const dir=path.join(opts.out,'frames')
  fs.mkdirSync(dir,{recursive:true})
  for(const [key,frame] of results.candidate.frames)fs.writeFileSync(path.join(dir,key.replace('#','-')+'.png'),encode(frame))
  console.log('Saved candidate frames to '+dir)
 }
 const frames=results.candidate.frames.size
 console.log(`\nTotal ${seconds(Date.now()-started)} for ${list.length} scenes, ${frames} frames per build`)
 const shown=25
 for(const p of problems.slice(0,shown))console.log('ERROR '+(p.length>800?p.slice(0,800)+' ...':p))
 if(problems.length>shown)console.log(`... and ${problems.length-shown} more errors`)
 for(const m of mismatches)console.log('MISMATCH '+m)
 if(problems.length||mismatches.length){
  console.log(`FAIL: ${problems.length} errors, ${mismatches.length} mismatched frames`)
  process.exitCode=1
 }else console.log(results.baseline?`PASS: all ${frames} frames are pixel-identical and no errors were reported`:`PASS: no errors were reported (no baseline, pixels not compared)`)
}
main().catch(e=>{console.error(e.stack||e.message);process.exitCode=2})
