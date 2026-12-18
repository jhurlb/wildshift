// The shared worker mesh must follow the head at every camera tier.
run(`{
 const before=time,tier=geomDetail,drawMesh=draw;
 let face,crown,brim;
 draw=(o,...args)=>{
  if(o===guestFace)face=M;
  if(o===crewCrown)crown=M;
  if(o===crewPeak)brim=M;
 };
 for(geomDetail of [.12,1])for(const z of [-46,-21,-4]){
  for(let j=0;j<32;j++){
   time=j*.21;face=crown=brim=null;
   onlooker(-7,.214,z,j,'crew',j*.31);
   if(!face||!brim||!crown||face.some((x,i)=>x!==brim[i]||x!==crown[i]))throw Error('Detached hardhat')
  }
 }
 // Upper face and tucked hair fit inside the smallest inscribed section
 // at that height. The reinforcing ridge can only increase the clearance.
 for(const head of [guestFace,tuckedHair])for(const [x,y,z] of head.grid){
  if(y<.071)continue;
  const j=crownProfile.findIndex(row=>row[0]>y);
  if(j<1)throw Error('Exposed scalp');
  const a=crownProfile[j-1],b=crownProfile[j],sample=k=>mix(a[k],b[k],(y-a[0])/(b[0]-a[0]));
  if(Math.hypot(x/sample(1),(z-sample(3))/sample(2))>cos(PI/24)-.025)throw Error('Hardhat penetration')
 }
 draw=drawMesh;time=before;geomDetail=tier
}
`)
assert.equal(bakedSize,4096)
assert.equal(mipCount,13)
expectMaterials()
function expectMaterials(){
 // Expand the actual indexed mesh buffers for a triangle-level comparison.
 function expand(o,buffer){
  const source=meshBuffers.get(buffer);
  if(!o.indices)return source;
  const indices=meshBuffers.get(o.indices),out=new Float32Array(o.n*6);
  assert.equal(indices.length,o.n);
  for(let i=0;i<indices.length;i++){
   const offset=indices[i]*6;
   assert(offset+6<=source.length);
   out.set(source.subarray(offset,offset+6),i*6)
  }
  return out
 }
 // Check the actual intersection of every stack profile with sea level.
 // The inner edge of the foam must be inside that contour, the outer
 // edge outside it, including the smallest blocks in the assembly.
 const profiles=run('stacks')
 assert(profiles.length>=3)
 for(const profile of profiles)for(const [level,stack] of profile.stack.entries()){
  const surf=profile.surf[level]
  for(const mesh of [stack,surf]){
   const data=meshBuffers.get(mesh.vertices)
   assert(data.every(Number.isFinite))
   assert(mesh.extentX<.8&&mesh.extentZ<.8&&mesh.extentY<=1.25)
  }
  const sides=surf.grid.length/(2+level)
  for(let k=0;k<sides;k++){
   let j=k
   while(stack.grid[j][1]<0)j+=sides
   const a=stack.grid[j-sides],b=stack.grid[j],t=-a[1]/(b[1]-a[1])
   const x=a[0]+t*(b[0]-a[0]),z=a[2]+t*(b[2]-a[2]),r2=x*x+z*z
   for(let edge=0;edge<2;edge++){
    const [u,,v]=surf.grid[k+(1-edge)*sides*(1+level)]
    const scale=(x*u+z*v)/r2
    assert(Math.abs(x*v-z*u)<1e-6 && (edge?scale>1&&scale<1.4:scale<1&&scale>.8))
   }
  }
 }
 console.log('Verified the surf bands meet all five limestone profiles at sea level.')
 const levels=run('[...ranges,crag,puffs,guestRound,fronds,...firs,...trailFirs.flatMap(t=>[t.green,t.white]),...stacks.flatMap(s=>[s.stack,s.surf])]')
 // Compare the actual uploaded edge vertices, in metres. The two
 // meshes have different widths but share the full 42 m dive channel.
 function waterEdge(mesh,z,width,wall=false){
  const vertices=meshBuffers.get(mesh.vertices)
  const points=new Set()
  for(let k=0;k<vertices.length;k+=6){
   if(vertices[k+1]!==.5||vertices[k+2]!==z)continue
   if(wall?vertices[k+5]!==-1:vertices[k+4]!==1)continue
   const x=Math.round(vertices[k]*width*10000)
   if(Math.abs(x)<=210000)points.add(x)
  }
  return [...points].sort((a,b)=>a-b)
 }
 const [sea,clear]=run('[seaSurface[1],seaGlass]')
 const joint=waterEdge(sea,-.5,42)
 assert.equal(joint.length,61)
 assert.deepEqual(waterEdge(sea,-.5,42,true),joint)
 assert.deepEqual(waterEdge(clear,.5,126),joint)
 console.log("Verified the matching wave grid on the bay, side walls and dive surface.")
 const key=(data,i)=>Array.from(data.subarray(i,i+6)).join(',')
 function triangles(data){
  const out=[]
  for(let i=0;i<data.length;i+=18){
   let a=key(data,i),b=key(data,i+6),c=key(data,i+12)
   if(a!==b&&b!==c&&c!==a)out.push(a+'|'+b+'|'+c)
  }
  return out.sort()
 }
 for(let chain of levels)for(let i=1;i<chain.length;i++){
  const coarse=expand(chain[i-1],chain[i-1].vertices)
  const fine=expand(chain[i],chain[i].vertices)
  const collapsed=expand(chain[i],chain[i].coarse)
  assert(collapsed&&fine&&coarse)
  assert.equal(collapsed.length,fine.length)
  const a=triangles(coarse),b=triangles(collapsed)
  assert.equal(a.length,b.length)
  assert(a.every((t,j)=>t===b[j]),'Collapsed mesh must match its parent')
 }
 console.log("Verified 4096 material allocation and",levels.length,"continuous mesh families.")
}
