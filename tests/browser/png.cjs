const zlib=require('zlib')
const table=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^n>>>1:n>>>1;return n>>>0})
function crc(buf){let c=~0;for(const b of buf)c=table[(c^b)&255]^c>>>8;return ~c>>>0}
function chunk(type,data){
 const head=Buffer.alloc(8);head.writeUInt32BE(data.length);head.write(type,4,'ascii')
 const tail=Buffer.alloc(4);tail.writeUInt32BE(crc(Buffer.concat([head.subarray(4),data])))
 return Buffer.concat([head,data,tail])
}
// readPixels rows run bottom to top; PNG rows run top to bottom.
function encode({w,h,data}){
 const raw=Buffer.alloc((w*4+1)*h)
 for(let y=0;y<h;y++)data.copy(raw,y*(w*4+1)+1,(h-1-y)*w*4,(h-y)*w*4)
 const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(w,0);ihdr.writeUInt32BE(h,4);ihdr.set([8,6,0,0,0],8)
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
}
function diff(a,b){
 const {w,h}=a,data=Buffer.alloc(w*h*4)
 let pixels=0,peak=0,box=[w,h,-1,-1]
 for(let i=0;i<w*h;i++){
  const o=i*4,delta=Math.max(...[0,1,2,3].map(c=>Math.abs(a.data[o+c]-b.data[o+c])))
  if(delta){
   pixels++;peak=Math.max(peak,delta)
   const x=i%w,y=h-1-Math.floor(i/w)
   box=[Math.min(box[0],x),Math.min(box[1],y),Math.max(box[2],x),Math.max(box[3],y)]
   data.set([255,0,255,255],o)
  }else{
   const grey=(a.data[o]+a.data[o+1]+a.data[o+2])/9|0
   data.set([grey,grey,grey,255],o)
  }
 }
 return {image:{w,h,data},pixels,peak,box}
}
module.exports={encode,diff}
