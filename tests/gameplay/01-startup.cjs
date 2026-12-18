// A device may be unavailable at load and on the first gesture. Keep the
// run live and make sure the next input restores the mix without a pause.
const openingSources=samples,AudioDevice=global.AudioContext;
global.AudioContext=class {constructor(){throw Error('Audio device not ready')}};
for(let [,s] of fs.readFileSync(require('node:path').join(__dirname,'../Wildshift.html'),'utf8').matchAll(/<script>([\s\S]+?)<\/script>/g))if(!s.includes('OpenGameClient'))run(s)
assert.equal(run('muted'),true)
assert.equal(run("choose('play');audio.update();uiState.mode"),'play')
assert.equal(samples,openingSources)
global.AudioContext=AudioDevice;
run("audio.fx('surge');elapsed=.5;line.surge=boostSeconds-elapsed")
run('audio.prime()')
assert.equal(samples,openingSources,'Preparing audio must leave the title silent')
run('audio.open()')
const openedSources=samples;
run('audio.update()')
assert.equal(samples,openedSources,'Recovery must respect the saved mute setting')
listening=[]
run('muted=false;audio.volume()')
device.state='suspended'
run("for(let i=0;i<11;i++){audio.fx('coin',i);audio.update()}")
assert.equal(listening.length,0,'Sounds queued while the audio clock was suspended')
device.state='running'
run('audio.update()')
const firstKick=run("cueBank.get('floorKick')")
assert(listening.some(s=>s.buffer===firstKick),'The score did not recover')
assert(listening.some(s=>s.buffer?.sampleRate===16000),'The surroundings stayed quiet')
assert.equal(boostVoices.at(-1).offset,.5,'A late device missed an active Boost')
device.state='interrupted'
listening=[]
run("audio.update();audio.fx('ring');elapsed=.75;line.surge=boostSeconds-elapsed;audio.update()")
assert.equal(listening.length,0,'Interruption queued a late pickup')
assert(boostVoices.every(s=>s.stopped))
device.state='running'
run('audio.update()')
assert.equal(boostVoices.at(-1).offset,.75,'An interrupted Boost fell out of sync')
listening=null
run('muted=true;audio.setLive(false);ready()')
assert.equal(run('best'),14)
assert.equal(run('shieldStyle'),4,'Aura should replace pre-update styles')
assert.deepEqual(run('journal'),{stamps:1,coat:1,duels:2,flow:4})
run("choose('frontier')")
assert.equal(run('best'),876)
run("choose('coast');choose('close')")
for(const name of ['best','frontier','mute','log'])assert.equal(storage['wildshift.'+name],storage['skybreak.'+name])
run("choose('audio')")
assert.equal(run("savedValue('mute')"),'0')
assert.equal(storage['skybreak.mute'],'1')
run("Object.assign(journal,{stamps:0,coat:0,duels:0,flow:0});storeJournal()")
assert.equal(JSON.parse(storage['wildshift.log']).stamps,0)
assert.equal(JSON.parse(storage['skybreak.log']).stamps,1)
console.log('Both tour records, audio and Field Log imported. New saves take priority and leave the original intact.')
