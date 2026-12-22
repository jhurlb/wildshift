(()=>{
 // Seeded mulberry32 in place of Math.random. The driver reseeds it at
 // the start of every scene so one scene's particle draws cannot leak
 // into the next.
 let seed=1;
 Math.random=()=>{
  seed=seed+0x6d2b79f5|0;
  let t=Math.imul(seed^seed>>>15,1|seed);
  t=t+Math.imul(t^t>>>7,61|t)^t;
  return((t^t>>>14)>>>0)/4294967296
 };
 // Seed 0 is the original obstacle layout, so both builds draw the same course.
 crypto.getRandomValues=a=>a.fill(0);
 // Own requestAnimationFrame and performance.now instead of page.clock:
 // frames run only when the driver asks, at exact multiples of 1000/60 ms,
 // and the pixels are read back in the same task as the frame that drew
 // them, before the compositor can swap or clear the drawing buffer.
 // Timers stay real, so async audio decoding cannot stall the load.
 const step=1000/60;
 let now=0,count=0,queue=[],nextId=1,gl=null,failed=false;
 const fault=text=>console.error('[safety-net] '+text);
 window.requestAnimationFrame=cb=>{const id=nextId++;queue.push([id,cb]);return id};
 window.cancelAnimationFrame=id=>{queue=queue.filter(e=>e[0]!==id)};
 performance.now=()=>now;

 const getContext=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(kind,...rest){
  const c=getContext.call(this,kind,...rest);
  if(kind==='webgl2'&&c&&!gl){
   gl=c;
   this.addEventListener('webglcontextlost',()=>fault('WebGL context lost'))
  }
  return c
 };
 const proto=WebGL2RenderingContext.prototype;
 const compileShader=proto.compileShader,linkProgram=proto.linkProgram;
 proto.compileShader=function(shader){
  compileShader.call(this,shader);
  if(!this.getShaderParameter(shader,this.COMPILE_STATUS))fault('Shader compile failed: '+this.getShaderInfoLog(shader))
 };
 proto.linkProgram=function(program){
  linkProgram.call(this,program);
  if(!this.getProgramParameter(program,this.LINK_STATUS))fault('Program link failed: '+this.getProgramInfoLog(program))
 };

 function run(n){
  for(let i=0;i<n;i++){
   count++;now=count*step;
   const due=queue;queue=[];
   // Report a throwing callback like an uncaught error from a real frame,
   // so the game's own error handler and the failsafe still see it.
   for(const [,cb] of due)try{cb(now)}catch(e){reportError(e)}
  }
 }
 function glError(){
  const e=gl.getError();
  if(e)fault('WebGL error 0x'+e.toString(16)+' after frame '+count)
 }
 function read(){
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,px=new Uint8Array(w*h*4);
  const fb=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),pack=gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
  gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pack);
  let text='';
  for(let i=0;i<px.length;i+=0x8000)text+=String.fromCharCode.apply(null,px.subarray(i,i+0x8000));
  return {w,h,data:btoa(text)}
 }
 function failsafe(){
  const msg=document.getElementById('msg');
  if(!failed&&msg&&getComputedStyle(msg).display!=='none'){failed=true;fault('Failsafe message shown: '+msg.textContent.trim())}
 }
 window.__safetyNet={
  started:()=>!!gl&&queue.length>0,
  seed(s){seed=s|0},
  // Advance the simulation without drawing. The real animate() still
  // runs, with the game's frame() swapped for a no-op, so these frames
  // cost ticks and audio updates but no GPU work.
  skip(n){
   const draw=window.frame;
   if(typeof draw!=='function')throw Error('Global frame() not found; update the safety net');
   window.frame=()=>{};
   try{run(n)}finally{window.frame=draw}
  },
  render(n){run(n);glError();failsafe();return read()},
  check(){glError();failsafe()}
 }
})();
