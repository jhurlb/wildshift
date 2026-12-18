// An arriving bather's drawing, warning and contact point move together.
// Cross-lane traffic reaches its intended line before the contact window.
run(`{
 runState.expedition=false;ready();play();const sec=section(courseAt(0).beach);
 entities.hazards=[];entities.tokens=[];generate(sec);
 const crossing=entities.hazards.filter(h=>h.cross);
 if(crossing.length<2)throw Error('No arrivals on the sand');
 for(const h of crossing){
  for(let t=0;t<=3.2;t+=.04){
   D=positionAt(timeAt(h.s)-t);
   const x=actorX(h);
   if(abs(x)<LANE-1e-5||abs(x)>4.17||(!t&&abs(x-h.l*LANE)>1e-6))
    throw Error('Beach traffic path escaped');
   runner.x=x; if(!occupiesLane(h))throw Error('Beach contact missed');
   runner.x=0;if(occupiesLane(h))throw Error('Wrong-lane call');
  }
 }
 ready()
}`)
// The high edge of the ATV helmet must pass below the actual board.
{
 const highest=low=>{
  const active=run(`{
   ready();play();D=courseAt(0).beach+208;speed=speedAt(D);time=elapsed=timeAt(D);extend();
   runner.age=1;runner.low=${low};
   for(const o of items)o.i=0;
   avatar(runner,posture(D));items.filter(o=>o.i)
  }`);
  let top=-Infinity;
  for(const o of active){
   const v=meshBuffers.get(o.vertices),u=o.u;
   for(let i=0;i<o.i;i+=o.stride)for(let j=0;j<v.length;j+=6)
    top=Math.max(top,u[i+4]*v[j]+u[i+5]*v[j+1]+u[i+6]*v[j+2]+u[i+7]);
   o.i=0
  }
  return top
 };
 const lip=run('2.169+Math.min(...rescueBoard.grid.map(q=>q[2]))');
 assert(highest(0)>lip+.018&&highest(.48)<lip-.035&&highest(1)<lip-.1)
 run('ready()')
}
console.log('Verified beach arrivals, lane occupancy and measured quad clearance under the rescue board.')
