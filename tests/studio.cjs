// Load the offline viewer in a separate context and exercise its input
// callbacks, including the PNG path. This does not emulate GPU rendering.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const page=fs.readFileSync(require('node:path').join(__dirname,'../Ride-Studio.html'),'utf8')
const controls=new Map(),events={}
let lastDownload,frames=0,serial=0
const gl=new Proxy({
 getShaderParameter:()=>true,getProgramParameter:()=>true,
 getParameter:()=>8192,FRAMEBUFFER_COMPLETE:36053,checkFramebufferStatus:()=>36053,
 clear:()=>frames++,bufferData:(key,buffer)=>assert(buffer.every(Number.isFinite))
},{get:(o,k)=>o[k]||(()=>++serial)})
function element(){
 return {style:{},children:[],classList:{toggle(){}},setAttribute(k,v){this[k]=v},
  getContext:()=>gl,clientWidth:900,clientHeight:600,
  replaceChildren(...children){this.children=children},append(e){this.children.push(e)},appendChild(e){this.append(e)},addEventListener(){},setPointerCapture(){},
  getBoundingClientRect(){return {width:900,height:600,top:0,left:0}},
  toDataURL(mime){assert.equal(mime,'image/png');return 'image/'+this.width+'x'+this.height},
  click(){lastDownload=[this.download,this.href]}}
}
for(const [,id] of page.matchAll(/ id="(\w+)"/g))controls.set(id,element())
const get=id=>controls.get(id)
const context={console,location:{hash:''},localStorage:{getItem:()=>0},innerWidth:1200,innerHeight:800,devicePixelRatio:1,
 document:{getElementById:get,createElement:element,addEventListener(){}},
 addEventListener:(k,f)=>events[k]=f,requestAnimationFrame(){}}
context.window=context
const scope=vm.createContext(context)
for(const [,script] of page.matchAll(/<script>([\s\S]+?)<\/script>/g))vm.runInContext(script,scope)
const buttons=get('rides').children
assert.equal(buttons.length,10)
assert.equal(buttons[0].textContent,'T-pose')
assert(get('kit').disabled&&get('pose').disabled&&get('zoom').disabled)
get('save').onclick()
assert.deepEqual(lastDownload,['Character-T-pose-views.png','image/3072x2048'])
for(const button of buttons.slice(1)){
 button.onclick()
 assert(button['aria-pressed']&&!get('kit').disabled)
 get('kit').onclick()
 assert(get('pose').disabled&&get('phase').disabled)
 get('kit').onclick()
}
buttons[1].onclick()
get('phase').oninput({target:{value:'.75'}})
for(let i=0;i<6;i++){
 get('game').onclick({clientX:150+i%3*300,clientY:i<3?150:450})
 assert.equal(get('angle').value,i)
 assert(!get('zoom').disabled)
 get('game').onclick({})
 assert.equal(get('angle').value,-1)
}
get('angle').onchange({target:{value:'2'}})
get('zoom').oninput({target:{value:'2'}})
get('game').onpointerdown({clientX:300,clientY:300})
get('game').onpointermove({clientX:340,clientY:240})
get('game').onpointerup()
get('game').onclick({})
assert.equal(get('angle').value,2)
for(const value of ['turn','jump','land','tuck','crash'])get('pose').onchange({target:{value}})
get('save').onclick()
assert.deepEqual(lastDownload,['Run-left.png','image/2048x2048'])
get('angle').onchange({target:{value:'-1'}})
const group=get('collection'),pick=get('asset')
const manifest=vm.runInContext('catalog.map(({group,file,period})=>({group,file,period}))',scope)
assert.equal(new Set(manifest.map(x=>x.file)).size,manifest.length)
assert.equal(group.children.length,new Set(manifest.map(x=>x.group)).size)
let inspected=0
for(const option of group.children){
 group.value=option.value
 group.onchange()
 const models=manifest.filter(x=>x.group===option.value)
 assert.equal(pick.children.length,models.length)
 assert(get('rides').hidden&&get('kit').hidden&&!get('pick').hidden)
 get('prev').onclick()
 assert.equal(+pick.value,+pick.children.at(-1).value)
 get('next').onclick()
 assert.equal(+pick.value,+pick.children[0].value)
 for(const [i,model] of models.entries()){
  pick.value=pick.children[i].value
  pick.onchange()
  assert.equal(get('phase').disabled,!model.period)
  if(model.period)get('phase').oninput({target:{value:'.68'}})
  assert.equal(get('count').textContent,(i+1)+' / '+models.length)
  inspected++
 }
}
assert.equal(inspected,manifest.length)
context.location.hash='#Green-turtle'
events.hashchange()
assert.equal(group.value,'Wildlife')
get('save').onclick()
assert.deepEqual(lastDownload,['Green-turtle-views.png','image/3072x2048'])
group.value='';group.onchange()
assert(!get('rides').hidden&&get('pick').hidden&&get('kit').disabled)
console.log('Checked '+inspected+' world entries, motion states, collection navigation and direct export.')
events.resize()
assert(frames>100)
console.log('Studio passed the T-pose, all nine rides, equipment, poses, view navigation, zoom, drag and export controls.')
