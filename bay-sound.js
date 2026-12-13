// Local synthesis keeps the shore and every footfall independent of network timing.
export function baySound(){
  let audio,master,noise,surf
  let muted=false,paused=false
  let tide=0,nextBell=9,nextStep=0
  const nextCue=new Map()

  function fade(){
    if(!audio)return
    const now=audio.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setTargetAtTime(muted||paused ? 0 : .72,now,.025)
  }
  function filteredNoise(hz){
    const source=audio.createBufferSource()
    source.buffer=noise
    const filter=audio.createBiquadFilter()
    filter.type='bandpass'
    filter.frequency.value=hz
    filter.Q.value=.72
    const gain=audio.createGain()
    gain.gain.value=0
    source.connect(filter).connect(gain).connect(master)
    return {source,filter,gain:gain.gain}
  }
  function unlock(){
    if(muted||!window.AudioContext)return
    if(!audio){
      audio=new AudioContext()
      master=audio.createGain()
      master.gain.value=0
      master.connect(audio.destination)
      noise=audio.createBuffer(2,audio.sampleRate*3,audio.sampleRate)
      for(let channel=0;channel<2;channel++){
        const data=noise.getChannelData(channel)
        for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
      }
      surf=filteredNoise(360)
      surf.source.loop=true
      surf.source.start()
      fade()
    }
    if(audio.state!=='running')audio.resume().catch(()=>{})
  }
  function setMuted(value){
    if(value===muted)return
    muted=value
    fade()
    if(!muted)unlock()
  }
  function setPaused(value){
    if(value===paused)return
    paused=value
    fade()
  }
  function envelope(gain,start,duration,volume,attack){
    gain.setValueAtTime(0,start)
    gain.linearRampToValueAtTime(volume,start+attack)
    gain.exponentialRampToValueAtTime(.0001,start+duration)
  }
  function rustle(hz,duration,volume,delay=0){
    const start=audio.currentTime+delay
    const burst=filteredNoise(hz)
    envelope(burst.gain,start,duration,volume,duration*.12)
    burst.source.start(start,Math.random()*2)
    burst.source.stop(start+duration)
  }
  function note(hz,duration,volume,delay=0,endHz=hz){
    const start=audio.currentTime+delay
    const tone=audio.createOscillator()
    const gain=audio.createGain()
    tone.connect(gain).connect(master)
    tone.frequency.setValueAtTime(hz,start)
    tone.frequency.exponentialRampToValueAtTime(endHz,start+duration*.57)
    envelope(gain.gain,start,duration,volume,.009)
    tone.start(start)
    tone.stop(start+duration)
  }
  function bells(notes,volume,spacing){
    notes.forEach((hz,i)=>{
      note(hz,.83,volume,i*spacing)
      note(hz*2.01,.29,volume*.16,i*spacing)
    })
  }
  function update(dt,nearWater,mode){
    if(!audio||muted||paused)return
    // Swells overlap at different rates so the crest doesn't repeat each loop.
    tide+=dt
    const crest=(.5+.32*Math.sin(tide*1.2)+.18*Math.sin(tide*1.73))**2
    const level=(.005+.047*nearWater)*(.2+.8*crest)
    surf.gain.setTargetAtTime(level,audio.currentTime,.24)
    surf.filter.frequency.setTargetAtTime(265+crest*(mode===2?240:520),audio.currentTime,.34)
    if(tide>=nextBell){
      const pitch=[659,523,392][mode]
      bells([pitch,pitch*1.5],.005+nearWater*.005,.62)
      nextBell=tide+18+Math.random()*16
    }
  }
  function step(surface,run){
    if(!audio||paused||muted||audio.currentTime<nextStep)return
    nextStep=audio.currentTime+.09
    const weight=(run?1.2:.83)*(.9+Math.random()*.2)
    const pitch=.92+Math.random()*.16
    if(surface==='water'){
      rustle(1150*pitch,.31,.12*weight)
      note(440*pitch,.134,.016*weight,.056,760)
    }else if(surface==='grass'){
      rustle(1820*pitch,.14,.06*weight)
      rustle(620*pitch,.21,.055*weight,.034)
    }else{
      const wood=surface==='wood'
      note((wood?169:110)*pitch,wood ? .127 : .08,.036*weight,0,88)
      rustle((wood?710:1490)*pitch,.092,.105*weight)
      rustle(440*pitch,.09,.06*weight,.04)
    }
  }
  function effect(name){
    if(!audio||paused||muted||audio.currentTime<(nextCue.get(name)??0))return
    nextCue.set(name,audio.currentTime+.115)
    switch(name){
      case 'jump':
        note(244,.24,.032,0,580)
        rustle(580,.15,.052)
        break
      case 'land':
        nextStep=audio.currentTime+.11
        note(147,.17,.055,0,66)
        rustle(530,.18,.17)
        break
      case 'splash':
        nextStep=audio.currentTime+.3
        rustle(490,.43,.26)
        rustle(1650,.57,.127,.062)
        note(490,.14,.021,.19,780)
        note(648,.17,.018,.29,1140)
        break
      case 'shell':
        bells([784,1175,1568],.045,.069)
        break
      case 'hello':
        bells([523,659,784],.043,.115)
        break
      case 'wave':
        bells([523,784],.029,.13)
        break
      case 'finish':
        bells([523,659,784,988,1046,1568],.049,.147)
        break
      case 'cookie':
        for(let i=0;i<4;i++)rustle(1100+Math.random()*2200,.054,.105,.18+i*.043)
        bells([880,1175],.025,.38)
        break
      case 'photo':
        rustle(1700,.064,.13)
        rustle(1120,.092,.11,.087)
        break
    }
  }
  return {unlock,setMuted,setPaused,update,step,effect}
}
