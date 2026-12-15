// Dual-world procedural Web Audio synth for Chapter 2: Sydney Harbour x Beijing Bathroom.
export function createHarbourSound(){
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

  function tone(freq,dur=.24,type='sine',vol=.08,delay=0,endFreq=null){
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
    osc.connect(g).connect(ac.destination)
    osc.start(now);osc.stop(now+dur+.03)
  }

  function noise(dur=.22,vol=.05,bandFreq=900,delay=0){
    const ac=ensure()
    if(!ac)return
    const len=Math.floor(ac.sampleRate*dur)
    const buf=ac.createBuffer(1,len,ac.sampleRate)
    const d=buf.getChannelData(0)
    for(let i=0;i<len;i++)d[i]=Math.random()*2-1
    const src=ac.createBufferSource()
    src.buffer=buf
    const f=ac.createBiquadFilter()
    f.type='bandpass';f.frequency.value=bandFreq
    const g=ac.createGain()
    const now=ac.currentTime+delay
    g.gain.setValueAtTime(.0001,now)
    g.gain.linearRampToValueAtTime(vol,now+.025)
    g.gain.exponentialRampToValueAtTime(.0001,now+dur)
    src.connect(f).connect(g).connect(ac.destination)
    src.start(now);src.stop(now+dur+.03)
  }

  return {
    unlock:ensure,
    setMuted(v){muted=!!v},
    get muted(){return muted},
    blip(p=400){tone(p,.055,'triangle',.032,0,p*1.08)},
    jump(heavy=false){tone(heavy?205:315,.18,'sine',.078,0,heavy?375:575)},
    stomp(){tone(135,.22,'sine',.12,0,52);noise(.12,.06,420)},
    ball(on){tone(on?410:250,.15,'triangle',.07,0,on?220:460)},
    ribbon(){tone(550,.14,'triangle',.072,0,1040);noise(.1,.035,2300,.02)},
    splash(){noise(.28,.07,750);tone(240,.18,'sine',.065,0,140)},
    shake(){noise(.18,.05,1800);tone(360,.12,'triangle',.05,0,520)},
    quack(){
      tone(540,.1,'sawtooth',.05,0,420)
      tone(580,.12,'sawtooth',.05,.12,380)
    },
    foghorn(){
      tone(130.81,.75,'sawtooth',.065,0,126)
      tone(164.81,.75,'triangle',.06,0,160)
    },
    tideShift(up){
      noise(.55,.065,up?650:480)
      tone(up?220:380,.55,'sine',.075,0,up?460:190)
    },
    dryer(){
      noise(.75,.075,1150)
      tone(220,.7,'triangle',.045,0,340)
    },
    wipe(){noise(.35,.055,1500);tone(480,.22,'sine',.055,.08,760)},
    crane(){
      tone(180,.4,'sawtooth',.04,0,260)
      tone(340,.35,'triangle',.05,.2,480)
    },
    valvePress(){
      tone(160,.2,'triangle',.09,0,90)
      tone(440,.28,'sine',.07,.12,660)
    },
    buoyGate(idx=0){
      const f=[523.25,659.25,783.99][idx%3]
      tone(f,.4,'sine',.09,0)
      tone(f*1.5,.45,'triangle',.05,.07)
    },
    lighthouseBeam(){
      [392,493.88,587.33,783.99,987.77].forEach((f,i)=>tone(f,.6,'sine',.08,i*.09))
    },
    switchWorld(toSydney){
      noise(.16,.04,1400)
      tone(toSydney?540:400,.22,'sine',.07,0,toSydney?360:620)
    },
    discover(){
      [523.25,659.25,783.99,1046.5].forEach((f,i)=>{
        tone(f,.38,'sine',.085,i*.085)
        tone(f*1.5,.28,'triangle',.035,i*.085+.02)
      })
    },
    finaleChord(){
      [261.63,329.63,392.0,523.25,659.25,783.99,1046.5].forEach((f,i)=>{
        tone(f,1.0,'sine',.068,i*.11)
        tone(f*.5,1.15,'triangle',.03,i*.11)
      })
    }
  }
}
