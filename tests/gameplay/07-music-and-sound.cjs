// The band has its own gentle climb. Even late boosts need room below 140 BPM.
run(`{
 const themes=new Set,voices=new Set;
 for(const name of Object.keys(scoreLengths))
  if(warningLengths[name]||instrumentLengths[name]||fieldLengths[name])
   throw Error('Music masks an environmental cue '+name);
 for(let p=0;p<scoreParts.length;p++){
  const theme=[],kicks=[];
  for(let j=0;j<256;j++){
   const h=scoreHarmony(p,floor(j/16));
   const play=(t,key,gain,rate=1,side=0,delay=false,gate=0)=>{
    if(!(scoreLengths[key]&&gain>0&&rate>.66&&rate<=1.8&&abs(side)<=1&&gate>=0&&Number.isFinite(t)))
     throw Error('Invalid voice in arrangement '+p+' step '+j+' '+key);
    if(key==='floorKick'){
     if(t!==j*.117||side||rate!==1)throw Error('Shifted downbeat');
     kicks.push(j)
    }
    voices.add(key);theme.push([j,key,rate,side,gate])
   };
   scoreStep(play,j*.117,j,.117,p,h,.91,1,j%19===0)
  }
  if(kicks.length!==64||kicks.some((v,i)=>v!==4*i))throw Error('Lost four-on-the-floor pulse');
  themes.add(JSON.stringify(theme))
 }
 if(themes.size!==22||voices.size!==Object.keys(scoreLengths).length)throw Error('Missing score variations');
 for(const key of voices){
  const b=cueBank.get(key),pcm=b.getChannelData?b.getChannelData(0):b;
  const peak=pcm.reduce((a,x)=>max(a,abs(x)),0);
  if(!(peak>.4&&peak<1&&abs(pcm[0])+abs(pcm.at(-1))<1e-6))throw Error('Bad mix on '+key)
 }
 let last=scoreTempo(startSpeed,0);
 if(last!==110)throw Error('Unexpected opening tempo');
 for(let i=1;i<=220;i++){
  const x=startSpeed+i*3,beat=scoreTempo(x,0),push=scoreTempo(x,1);
  if(!(last<beat&&beat<=130&&beat-last<1&&push<140&&abs(push-beat-8)<1e-8&&
       abs(scoreTempo(x,.5)-beat-4)<1e-8))throw Error('Tempo drift at '+x);
  last=beat
 }
}`)
console.log('Checked 22 synth arrangements, the kick grid, gated voices, cue names, sample peaks, acceleration and boost tempo.')
// Drive the stereo mixer without requiring a media codec in Node.
// Independent waves in each channel expose swaps and timing drift.
run(`{
 const stems=stemBank.map(t=>atob(t.slice(0,160)));
 if(stems.length!==13||stems.some(t=>!t.startsWith('OggS')||!t.includes('OpusHead')))throw Error('Missing recorded part');
 const buffer=(n,rate)=>{const c=[new Float32Array(n),new Float32Array(n)];
  return {getChannelData:i=>c[i],length:n,duration:n/rate,sampleRate:rate}};
 const ctx={createBuffer:(channels,n,rate)=>buffer(n,rate)};
 const b=buffer(max(...recordGrid.map(g=>g.frames))*3,recordRate);
 for(let a=0;a<2;a++){
  const pcm=b.getChannelData(a);
  for(let i=0;i<pcm.length;i++)pcm[i]=.21*sin((a?.019:.041)*i)+.11*cos((a?.097:.25)*i)
 }
 const cache={read:()=>b,load:()=>{},bad:new Set()};
 const tune=[0,1,2,3,4,5,8,9,10,11,12,6,7],seen=new Set(),mixes=new Set();
 if(recordOrder.join()!==tune.join()||introBeats!==8)throw Error('Missing musical bridge');
 const segment=part=>({end:5000,id:part,wild:part>=10,index:part-10});
 // The first beat can be ready at the title. Test both opening tracks
 // against live renders, including the samples carried into beat two.
 const state=[line.thrust,line.boost,line.flow];
 line.thrust=line.boost=line.flow=0;
 for(const part of [0,10]){
  const sec=segment(part),span=60/scoreTempo(startSpeed+acceleration/60,0);
  const first=createPerformance(ctx,cache,part).render(0,sec,span);
  const primed={...cache,starts:{[part]:first}};
  const hot=createPerformance(ctx,primed,part),cold=createPerformance(ctx,cache,part);
  for(let j=0;j<4;j++){
   const duration=60/scoreTempo(startSpeed+acceleration*(1/90+j*span),0);
   const a=hot.render(j*4,sec,duration),b=cold.render(j*4,sec,duration);
   if(!j&&(a===first||a.buffer!==first.buffer))throw Error('Beat reused timing or missed the prepared buffer');
   if(a.span!==b.span||a.carry!==b.carry||a.take!==b.take)throw Error('First beat changed the music clock');
   for(let ch=0;ch<2;ch++){
    const y=b.buffer.getChannelData(ch);
    if(a.buffer.getChannelData(ch).some((v,k)=>v!==y[k]))throw Error('Prepared beat changed stereo samples')
   }
  }
  const quick=createPerformance(ctx,primed,part).render(0,sec,.48);
  if(quick.buffer===first.buffer||quick.span!==.48)throw Error('Wrong tempo used a prepared beat')
 }
 [line.thrust,line.boost,line.flow]=state;
 for(let part=0;part<22;part++){
  const sec=segment(part),music=createPerformance(ctx,cache,part);
  const start=tune.indexOf(recordSet[part][0]);
  let sum=0,expected=0,spot;
  mixes.add(recordSet[part].slice(1).join());
  if(start<0)throw Error('Missing intro');
  for(let phrase=0;phrase<=tune.length;phrase++){
   const take=tune[(start+phrase)%tune.length];seen.add(take);
   for(const k of phrase?[0,9,21,31]:[24,25,31]){
    const bpm=110+(part*27+k*9+phrase*3)%29,i=32*phrase+k-24;
    const time=60/bpm,frame=music.render(i*4,sec,time);
    if(take!==frame.take||!recordChords[frame.chord]||frame.chord!==+recordChanges[take][k>>2])
     throw Error('Recording or harmony changed off the bar');
    const {bpm:original,frames:len}=recordGrid[recordVolume(take)],beat=recordRate*60/original;
    if(recordHead+Math.round(beat*32)+144>len)throw Error('Insufficient guard interval');
    sum+=frame.span;expected+=time;
    if(abs(sum-expected)*recordRate>.501)throw Error('Recording drift');
    for(const side of [0,1]){
     const samples=frame.buffer.getChannelData(side);
     if(samples[0]!==0||abs(samples.at(-1))>.0004||!samples.every(Number.isFinite))throw Error('Bad overlap');
     // Position 241 falls after the two beat edges overlap and before
     // the first stretch operation. Check all four channels separately.
     const j=recordHead+Math.round(k*beat)+241,L=b.getChannelData(0),R=b.getChannelData(1),p=side?R:L;
     const gains=recordTrim[recordPassage(take)];
     const [kit,bass,riff,pad]=frame.faders.map((x,j)=>x*gains[j]);
     const n=Math.round((k+1)*beat)-Math.round(k*beat);
     const fade=i?1:.33+.67*step(0,n*.63,241);
     if(abs(samples[241]-(L[j]*kit+R[j]*bass+fade*(p[j+len]*riff+p[j+2*len]*pad)))>.00001)
      throw Error('Shifted attack or stereo image')
    }
    if(k===9)spot=frame
   }
  }
  music.seek(spot);
  const next=music.render(spot.tick+4,sec,60/138);
  if(next.take!==spot.take||next.tick!==spot.tick+4)throw Error('Lost the restored recording')
 }
 if(mixes.size!==22||seen.size!==13)throw Error('Missing recorded variations');
 // A different ride on every beat must not cut the song. Replaying a
 // change of recording after a rewind must reproduce both channels.
 const live=createPerformance(ctx,cache,0);
 let anchor;
 for(let j=0;j<9;j++){
  const frame=live.render(4*j,segment((j*7)%22),60/118);
  if(frame.take!==(j===8?0:7))throw Error('Transfer skipped the intro');
  if(j===7)anchor=frame;
  if(j===8){
   live.seek(anchor);
   const again=live.render(4*j,segment((j*7)%22),60/118);
   for(const side of [0,1])if(!frame.buffer.getChannelData(side).every((n,k)=>n===again.buffer.getChannelData(side)[k]))
    throw Error('Rewind failed at a phrase change')
  }
 }
 const next=createPerformance(ctx,{...cache,bad:new Set([7,0,2])},0);
 if(next.render(0,segment(0),.5).take!==1||next.render(32,segment(0),.5).take!==3)
  throw Error('Skipping damaged recordings');
}`)
console.log('Verified three volumes, 104 bars, 22 continuous mixes, stereo attacks, timing, intro, rewind and skipped decodes.')
// The synthesized coin strikes must be unique, finite and free of clipped peaks.
assert.equal(rendered.length,10)
assert.equal(new Set(rendered.map(buf=>Buffer.from(buf.buffer).toString('base64'))).size,10)
for(let buf of rendered){
 assert(buf.every(Number.isFinite))
 let peak=buf.reduce((p,x)=>Math.max(p,Math.abs(x)),0)
 assert(peak>.05&&peak<.6&&Math.abs(buf.at(-1))<1e-5)
}
// No bonus below the threshold, then one award for the entire line.
run(`{
 play();entities.hazards=[];entities.tokens=entities.tokens.filter(o=>o.line);
 if(entities.tokens.length!==22)throw Error("Missing handoff trail");
 for(let [i,o] of entities.tokens.entries()){
  runner.x=o.l*LANE;D=o.s;elapsed=timeAt(D);detect();detect();
  if(runState.score!==i+1+(i>=16?10:0))throw Error("Incorrect bonus at "+i)
 }
}`)
expect('runState.score',32)
console.log('Checked all ten pickup sounds and the 17-of-22 transition bonus.')

