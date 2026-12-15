// Dual-world procedural Web Audio synth for Chapter 1: Sydney Night Car x Beijing Midnight Radio.
export function createSydneySound(){
  let ctx=null
  let muted=false

  function ensure(){
    if(muted)return null
    if(!ctx){
      const AC=window.AudioContext||window.webkitAudioContext
      if(AC)ctx=new AC()
    }
    if(ctx&&ctx.state==='suspended')ctx.resume().catch(()=>{})
    return ctx
  }

  function tone(freq,dur=.22,type='sine',vol=.08,delay=0,endFreq=null){
    const ac=ensure()
    if(!ac)return
    const now=ac.currentTime+delay
    const osc=ac.createOscillator()
    const g=ac.createGain()
    osc.type=type
    osc.frequency.setValueAtTime(freq,now)
    if(endFreq!==null)osc.frequency.exponentialRampToValueAtTime(Math.max(25,endFreq),now+dur)
    g.gain.setValueAtTime(.0001,now)
    g.gain.linearRampToValueAtTime(vol,now+.015)
    g.gain.exponentialRampToValueAtTime(.0001,now+dur)
    osc.connect(g)
    g.connect(ac.destination)
    osc.start(now)
    osc.stop(now+dur+.03)
  }

  function noise(dur=.18,vol=.05,bandFreq=1200,delay=0){
    const ac=ensure()
    if(!ac)return
    const len=Math.floor(ac.sampleRate*dur)
    const buf=ac.createBuffer(1,len,ac.sampleRate)
    const data=buf.getChannelData(0)
    for(let i=0;i<len;i++)data[i]=Math.random()*2-1
    const src=ac.createBufferSource()
    src.buffer=buf
    const filter=ac.createBiquadFilter()
    filter.type='bandpass'
    filter.frequency.value=bandFreq
    const g=ac.createGain()
    const now=ac.currentTime+delay
    g.gain.setValueAtTime(.0001,now)
    g.gain.linearRampToValueAtTime(vol,now+.02)
    g.gain.exponentialRampToValueAtTime(.0001,now+dur)
    src.connect(filter).connect(g).connect(ac.destination)
    src.start(now)
    src.stop(now+dur+.02)
  }

  return {
    unlock:ensure,
    setMuted(v){muted=!!v},
    get muted(){return muted},
    blip(pitch=400){tone(pitch,.055,'triangle',.032,0,pitch*1.08)},
    jump(heavy=false){
      if(heavy)tone(210,.2,'sine',.085,0,390)
      else tone(320,.17,'sine',.075,0,580)
    },
    bounce(){
      tone(190,.26,'sine',.1,0,460)
      tone(320,.2,'triangle',.05,.03,640)
    },
    stomp(){
      tone(140,.22,'sine',.13,0,55)
      noise(.12,.06,420)
    },
    ball(on){tone(on?410:250,.15,'triangle',.07,0,on?220:460)},
    ribbon(){
      tone(560,.14,'triangle',.07,0,1040)
      noise(.1,.035,2400,.02)
    },
    latch(){
      tone(320,.08,'square',.045,0,540)
      tone(520,.14,'triangle',.06,.07,740)
    },
    horn(){
      // Authentic dual-tone Australian sedan car horn (F4 + A4 sawtooth/triangle blend)
      tone(349.23,.48,'sawtooth',.065,0)
      tone(440.0,.48,'sawtooth',.065,0)
      tone(349.23,.48,'triangle',.05,0)
    },
    seagull(){
      tone(1180,.18,'triangle',.075,0,1640)
      tone(1520,.22,'triangle',.07,.16,960)
      tone(1280,.15,'triangle',.055,.36,880)
    },
    radioStatic(clarity=0){
      noise(.09,.04*(1-clarity*.82),1800+clarity*1400)
      if(clarity>.65)tone(520+clarity*260,.1,'sine',.04*clarity)
    },
    radioLock(){
      [440,554.37,659.25,880].forEach((f,i)=>tone(f,.45,'sine',.08,i*.09))
    },
    curtain(){
      noise(.42,.06,900)
      tone(340,.35,'sine',.05,.12,620)
    },
    fan(){
      noise(.36,.065,680)
      tone(180,.35,'triangle',.045,0,260)
    },
    windowMotor(){
      tone(155,.95,'sawtooth',.04,0,130)
      tone(310,.95,'triangle',.035,0,260)
    },
    switchWorld(toSydney){
      noise(.16,.04,1600)
      tone(toSydney?580:420,.22,'sine',.07,0,toSydney?380:660)
      tone(toSydney?390:620,.24,'triangle',.05,.08,toSydney?520:840)
    },
    discover(){
      [523.25,659.25,783.99,1046.5].forEach((f,i)=>{
        tone(f,.38,'sine',.085,i*.085)
        tone(f*1.5,.28,'triangle',.035,i*.085+.02)
      })
    },
    wrong(){
      tone(185,.22,'sawtooth',.055,0,140)
      tone(150,.26,'sawtooth',.055,.14,110)
    },
    finaleChord(){
      const notes=[261.63,329.63,392.0,523.25,659.25,783.99,1046.5]
      notes.forEach((f,i)=>{
        tone(f,.95,'sine',.065,i*.11)
        tone(f*.5,1.1,'triangle',.03,i*.11)
      })
    }
  }
}
