// A failure in a game script or the frame loop stops the run. Say so and
// offer a reload instead of leaving a frozen frame or the loading line.
let failureShown=false;
function showFailure(text){
 if(failureShown)return;
 failureShown=true;
 const msg=document.getElementById('msg');
 if(!msg)return;
 msg.textContent=text+' ';
 const again=document.createElement('button');
 again.textContent='Reload';
 again.style.cssText='position:static;margin-top:16px;padding:10px 26px;background:white;color:#10212a;font:inherit';
 again.addEventListener('click',()=>location.reload());
 msg.append(document.createElement('br'),again);
 Object.assign(msg.style,{display:'block',zIndex:9,padding:'22px',borderRadius:'18px',background:'rgba(16,33,42,.92)'});
}
// Errors from browser extensions or other sites' scripts come from another
// origin or name no file, and leave the game running.
const ownScript=file=>{try{return new URL(file).origin===location.origin}catch{return false}};
addEventListener('error',e=>{
 if(!e.filename||!ownScript(e.filename))return;
 console.error(e.error||e.message);
 showFailure('Wildshift hit a problem and stopped.')
});
