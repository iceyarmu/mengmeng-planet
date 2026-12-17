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
    try{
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
    }catch{}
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
    try{
      const start=audio.currentTime+delay
      const burst=filteredNoise(hz)
      envelope(burst.gain,start,duration,volume,duration*.12)
      burst.source.start(start,Math.random()*2)
      burst.source.stop(start+duration)
    }catch{}
  }
  function note(hz,duration,volume,delay=0,endHz=hz){
    try{
      const start=audio.currentTime+delay
      const tone=audio.createOscillator()
      const gain=audio.createGain()
      tone.connect(gain).connect(master)
      tone.frequency.setValueAtTime(hz,start)
      tone.frequency.exponentialRampToValueAtTime(endHz,start+duration*.57)
      envelope(gain.gain,start,duration,volume,.009)
      tone.start(start)
      tone.stop(start+duration)
    }catch{}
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
  function effect(name,pitch=1){
    if(!audio||paused||muted||audio.currentTime<(nextCue.get(name)??0))return
    nextCue.set(name,audio.currentTime+.095)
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
      case 'bell':
        note(587,1.45,.07,0,584)
        note(1175,.95,.035,0,1170)
        note(1760,.55,.018,.02,1750)
        break
      case 'horn':
        note(146,1.15,.085,0,142)
        note(220,1.05,.055,.04,216)
        rustle(320,.8,.045,.05)
        break
      case 'chime':
        bells([659,784,988,1175,1319],.042,.09)
        break
      case 'bounce':
        note(210,.19,.06,0,460)
        break
      case 'bubble':
        note(520,.14,.035,0,890)
        note(710,.13,.03,.08,1160)
        note(880,.15,.028,.16,1420)
        break
      case 'surf':
        rustle(1400,.42,.14)
        note(420,.26,.04,.04,840)
        break
      case 'firework':
        rustle(1900,.45,.16,.12)
        bells([523,659,784,1046,1319,1568],.048,.075)
        break
      case 'crystal':
        bells([880*pitch,1175*pitch,1568*pitch],.044,.055)
        note(2093*pitch,.42,.018,.04,2080*pitch)
        break
      case 'crystalHit':
        note(988*pitch,.28,.055,0,1319*pitch)
        note(1976*pitch,.22,.024,.01,1960*pitch)
        rustle(2600,.06,.09)
        break
      case 'petal':
        bells([659*pitch,880*pitch,1046*pitch],.034,.065)
        rustle(2100,.14,.05)
        break
      case 'rustle':
        rustle(1650,.18,.13)
        rustle(920,.22,.08,.05)
        note(520,.14,.02,.04,740)
        break
      case 'breeze':
        rustle(1350,.52,.11)
        bells([784,988,1175,1568],.028,.07)
        break
      case 'boing':
        note(185,.28,.075,0,590)
        note(370,.22,.038,.05,760)
        break
    }
  }
  return {unlock,setMuted,setPaused,update,step,effect}
}
